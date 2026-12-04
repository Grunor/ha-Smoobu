"""Das Haus erinnert sich an Stammgäste (v1.21.0b11, BETA „stammgast_vorlieben“, Issue #18).

Entscheidungen Betreiber (03.12.2026):
- Nur mit **Einwilligung** des Gastes (Schalter je Gast in den Buchungsdetails). Ohne Einwilligung wird nichts
  gespeichert; Einwilligung aus → alle Daten des Gastes sofort gelöscht.
- Gemerkt werden **Vorlieben** (freier Text, z. B. „Babybett, extra Kissen“) und die **Wunschtemperatur**: der
  Sollwert am Thermostat der Wohnung, solange der Gast da ist (automatisch gelernt, von Hand änderbar). Nicht
  gelernt werden Sollwerte, die eine Automation/ein Skript gesetzt hat (Kontext mit parent_id, v1.21.0b21).
- Beim nächsten Aufenthalt: Vorlieben in den Buchungsdetails, im Reinigungsboard („Vorbereiten“) und in
  „Wartet auf dich“; die Wunschtemperatur wird `guest_preheat_h` Stunden vor dem Check-in gesetzt.
- Daten nur lokal (Store), je Gast löschbar; nach RETENTION_YEARS ohne Aufenthalt automatisch gelöscht.

Wiedererkennung wie bei der Stammgast-Statistik (analytics._guest_keys: Gast-ID, E-Mail, voller Name). Ein Eintrag
merkt sich alle Merkmale, unter denen der Gast bisher auftrat.
"""

from __future__ import annotations

import logging
import uuid
from datetime import date, datetime, time, timedelta
from typing import Any, Callable

from homeassistant.core import HomeAssistant
from homeassistant.helpers.event import async_track_time_interval
from homeassistant.helpers.storage import Store
from homeassistant.util import dt as dt_util

from .analytics import _guest_keys
from .const import DOMAIN

_LOGGER = logging.getLogger(__name__)

CONF_GUEST_CLIMATE = "guest_climate"      # {Wohnungs-ID: climate.*}
CONF_GUEST_PREHEAT_H = "guest_preheat_h"  # Stunden vor Check-in
DEFAULT_PREHEAT_H = 3.0
RETENTION_YEARS = 3
TICK = timedelta(minutes=15)
MIN_TEMP, MAX_TEMP = 5.0, 30.0
MAX_TEXT = 500


def find(prefs: dict[str, dict[str, Any]], record: dict[str, Any]) -> str | None:
    """ID des Eintrags, dessen Merkmale zu dieser Buchung passen (None = unbekannt)."""
    keys = _guest_keys(record)
    return next((pid for pid, p in prefs.items() if keys & set(p.get("merkmale") or [])), None)


def _t(value: Any, fallback: time) -> time:
    try:
        hh, mm = str(value)[:5].split(":")
        return time(int(hh), int(mm))
    except (TypeError, ValueError):
        return fallback


class GuestPrefs:
    """Vorlieben und Wunschtemperatur je Gast (mit Einwilligung)."""

    def __init__(self, hass: HomeAssistant, coordinator: Any) -> None:
        self.hass = hass
        self.c = coordinator
        self.store: Store = Store(hass, 1, f"{DOMAIN}_stammgaeste_{coordinator.config_entry.entry_id}")
        self.prefs: dict[str, dict[str, Any]] = {}
        self.preset: list[int] = []  # Buchungen, für die die Wunschtemperatur schon gesetzt wurde
        self._unsubs: list[Callable[[], None]] = []

    @property
    def opts(self) -> dict[str, Any]:
        return dict(self.c.config_entry.options)

    async def async_setup(self) -> None:
        data = await self.store.async_load() or {}
        self.prefs, self.preset = dict(data.get("gaeste") or {}), list(data.get("gesetzt") or [])
        if self._expire(dt_util.now().date()):
            await self._save()
        self._unsubs.append(async_track_time_interval(self.hass, self._tick, TICK))

    async def async_unload(self) -> None:
        for u in self._unsubs:
            u()
        self._unsubs.clear()

    async def _save(self) -> None:
        await self.store.async_save({"gaeste": self.prefs, "gesetzt": self.preset[-500:]})

    def _expire(self, today: date) -> bool:
        cutoff = (today - timedelta(days=365 * RETENTION_YEARS)).isoformat()
        old = [pid for pid, p in self.prefs.items() if (p.get("zuletzt") or p.get("einwilligung") or "") < cutoff]
        for pid in old:
            self.prefs.pop(pid, None)
        return bool(old)

    def climate_of(self, apt: Any) -> str | None:
        m = self.opts.get(CONF_GUEST_CLIMATE) or {}
        ent = m.get(str(apt)) or m.get(apt)
        return ent or None

    def _record(self, booking_id: int) -> dict[str, Any] | None:
        return next((r for r in self.c.records_all() if r["id"] == booking_id), None)

    # --- Lesen/Schreiben (Websocket) ----------------------------------------
    def for_record(self, record: dict[str, Any]) -> dict[str, Any] | None:
        pid = find(self.prefs, record)
        return dict(self.prefs[pid]) if pid else None

    def get(self, booking_id: int) -> dict[str, Any]:
        r = self._record(booking_id)
        if r is None:
            raise KeyError(booking_id)
        p = self.for_record(r) or {}
        return {"einwilligung": bool(p.get("einwilligung")), "einwilligung_seit": p.get("einwilligung"),
                "vorlieben": p.get("vorlieben") or "", "temperatur": p.get("temperatur"),
                "temperatur_gelernt": p.get("temperatur_gelernt"), "thermostat": self.climate_of(r["wohnung_id"])}

    async def set(self, booking_id: int, consent: bool, prefs_text: str | None, temperature: float | None) -> dict[str, Any]:
        r = self._record(booking_id)
        if r is None or r.get("blockiert"):
            raise KeyError(booking_id)
        pid = find(self.prefs, r)
        if not consent:  # Einwilligung aus → alles löschen
            if pid:
                self.prefs.pop(pid, None)
                await self._save()
            return self.get(booking_id)
        if temperature is not None and not MIN_TEMP <= float(temperature) <= MAX_TEMP:
            raise ValueError("temperatur")
        today = dt_util.now().date().isoformat()
        p = self.prefs.setdefault(pid or uuid.uuid4().hex[:12], {"einwilligung": today})
        p["merkmale"] = sorted(set(p.get("merkmale") or []) | _guest_keys(r))
        p["vorlieben"] = str(prefs_text or "").strip()[:MAX_TEXT]
        p["temperatur"] = None if temperature is None else round(float(temperature), 1)
        p["zuletzt"] = max(p.get("zuletzt") or "", r["anreise"])
        p["aktualisiert"] = dt_util.now().isoformat(timespec="seconds")
        await self._save()
        self.c.async_update_listeners()
        return self.get(booking_id)

    def upcoming(self, today: date, days: int = 7) -> list[dict[str, Any]]:
        """Anreisen der nächsten Tage von Gästen mit Vorlieben (für Board und „Wartet auf dich“)."""
        end = (today + timedelta(days=days)).isoformat()
        out = []
        for r in self.c.records_all():
            if r.get("blockiert") or r.get("storniert") or not (today.isoformat() <= r["anreise"] <= end):
                continue
            p = self.for_record(r)
            if p and p.get("einwilligung") and (p.get("vorlieben") or p.get("temperatur") is not None):
                out.append({"buchung_id": r["id"], "wohnung_id": r["wohnung_id"], "anreise": r["anreise"],
                            "vorlieben": p.get("vorlieben") or "", "temperatur": p.get("temperatur")})
        return sorted(out, key=lambda x: (x["anreise"], x["buchung_id"]))

    # --- Lernen und Vorheizen ------------------------------------------------
    async def _tick(self, _now: Any = None) -> None:
        await self.async_run(dt_util.now())

    async def async_run(self, now: datetime) -> None:
        if not self.prefs or not self.c.data:
            return
        tz = dt_util.get_default_time_zone()
        ci_def, co_def = self.c.default_checkin, self.c.default_checkout
        lead = timedelta(hours=float(self.opts.get(CONF_GUEST_PREHEAT_H, DEFAULT_PREHEAT_H)))
        changed = False
        for r in self.c.records_all():
            if r.get("blockiert") or r.get("storniert"):
                continue
            ent = self.climate_of(r["wohnung_id"])
            if not ent:
                continue
            pid = find(self.prefs, r)
            p = self.prefs.get(pid) if pid else None
            if not p or not p.get("einwilligung"):
                continue
            start = datetime.combine(date.fromisoformat(r["anreise"]), _t(r.get("check_in"), ci_def), tz)
            end = datetime.combine(date.fromisoformat(r["abreise"]), _t(r.get("check_out"), co_def), tz)
            # Lernen: Sollwert, solange der Gast da ist (bis 1 h vor Check-out)
            if start <= now < end - timedelta(hours=1):
                st = self.hass.states.get(ent)
                try:
                    target = float(st.attributes.get("temperature")) if st and st.state not in ("off", "unavailable") else None
                except (TypeError, ValueError):
                    target = None
                # v1.21.0b21: Sollwerte aus Automationen/Skripten (Nachtabsenkung, Vorheizen, Sperren) sind keine
                # Gast-Vorliebe – deren Kontext hat eine parent_id; Gerät (Drehrad) oder App haben keine.
                if st is not None and st.context is not None and st.context.parent_id:
                    target = None
                if target is not None and MIN_TEMP <= target <= MAX_TEMP and target != p.get("temperatur"):
                    p.update({"temperatur": round(target, 1), "temperatur_gelernt": now.isoformat(timespec="minutes")})
                    changed = True
                if r["anreise"] > (p.get("zuletzt") or ""):
                    p["zuletzt"] = r["anreise"]
                    changed = True
            # Vorheizen: einmal, lead Stunden vor Check-in
            elif p.get("temperatur") is not None and start - lead <= now < start and r["id"] not in self.preset:
                try:
                    await self.hass.services.async_call("climate", "set_temperature",
                                                        {"entity_id": ent, "temperature": p["temperatur"]}, blocking=True)
                    self.preset.append(r["id"])
                    changed = True
                except Exception as err:  # noqa: BLE001
                    _LOGGER.warning("Smoobu: Wunschtemperatur für Buchung %s nicht gesetzt: %s", r["id"], err)
        if changed:
            await self._save()
