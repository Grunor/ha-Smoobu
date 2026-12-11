"""Anschrift der Gäste (v1.22.0b1, Issue #26).

Smoobu liefert die Anschrift **nicht in der Buchung**, sondern nur im Gast-Datensatz
(`GET /api/guests/{guestId}` → `address: {street, postalCode, city, country}`). Ändern lässt sie sich per API
weder an der Buchung (`PUT /api/reservations/{id}` kennt keine Adresse) noch am Gast (Gäste-API nur lesend).
Beim Anlegen einer Buchung (`POST /api/reservations`) nimmt Smoobu sie dagegen an.

Deshalb:
- Gelesen wird die Anschrift aus dem Gast-Datensatz (Cache je Gast, `MAX_AGE`), im Hintergrund vorab für
  anstehende Direktbuchungen (höchstens `PREFETCH_PER_RUN` Abrufe je Lauf, schont das Smoobu-Limit).
- In den Buchungsdetails eingetragene Anschriften speichert die Integration **lokal** je Buchung. Sie haben
  Vorrang (auch für Lexware) und gehen nicht nach Smoobu zurück – die Oberfläche sagt das.
- „Anschrift fehlt“: Direktbuchungen ab heute bis `MISSING_DAYS` Tage voraus ohne Straße oder Ort.

Speicher: Store `smoobu_adressen_<entry_id>` {"gaeste": {guestId: {"adresse", "stand"}}, "buchungen": {id: {...}}}.
"""

from __future__ import annotations

import logging
from datetime import date, datetime, timedelta
from typing import Any, Callable

from homeassistant.core import HomeAssistant
from homeassistant.helpers.event import async_track_time_interval
from homeassistant.helpers.storage import Store
from homeassistant.util import dt as dt_util

from .const import DOMAIN

_LOGGER = logging.getLogger(__name__)

FIELDS = ("strasse", "plz", "ort", "land")
MAX_AGE = timedelta(hours=12)
PREFETCH_EVERY = timedelta(minutes=30)
PREFETCH_PER_RUN = 5
PREFETCH_DAYS = 60
MISSING_DAYS = 30
KEEP_DAYS = 800
MAX_LEN = 120


def from_smoobu(obj: dict[str, Any] | None) -> dict[str, str]:
    """Anschrift aus einem Smoobu-Gast (oder einer Buchung, falls Smoobu sie dort doch liefert)."""
    obj = obj or {}
    a = obj.get("address") if isinstance(obj.get("address"), dict) else {}
    pick = lambda *keys: next((str(src.get(k)).strip() for src in (a, obj) for k in keys if src.get(k)), "")  # noqa: E731
    return {"strasse": pick("street"), "plz": pick("postalCode", "zip"), "ort": pick("city", "location"),
            "land": pick("country", "countryCode")}


def clean(addr: dict[str, Any] | None) -> dict[str, str]:
    return {k: " ".join(str((addr or {}).get(k) or "").split())[:MAX_LEN] for k in FIELDS}


def complete(addr: dict[str, Any] | None) -> bool:
    """Reicht für eine Rechnung: Straße und Ort (PLZ fehlt im Ausland manchmal)."""
    a = addr or {}
    return bool(str(a.get("strasse") or "").strip() and str(a.get("ort") or "").strip())


def empty(addr: dict[str, Any] | None) -> bool:
    return not any(str((addr or {}).get(k) or "").strip() for k in FIELDS)


def merge(own: dict[str, Any] | None, smoobu: dict[str, Any] | None) -> tuple[dict[str, str], str | None]:
    """Eigene Anschrift hat Vorrang (ganz, nicht feldweise – sonst entstehen Mischadressen)."""
    if own and not empty(own):
        return clean(own), "eigene"
    if smoobu and not empty(smoobu):
        return clean(smoobu), "smoobu"
    return clean({}), None


class Addresses:
    """Anschriften je Gast (aus Smoobu) und je Buchung (lokal eingetragen)."""

    def __init__(self, hass: HomeAssistant, coordinator: Any) -> None:
        self.hass = hass
        self.c = coordinator
        self.store: Store = Store(hass, 1, f"{DOMAIN}_adressen_{coordinator.config_entry.entry_id}")
        self.guests: dict[str, dict[str, Any]] = {}
        self.own: dict[str, dict[str, Any]] = {}
        self._unsubs: list[Callable[[], None]] = []

    async def async_setup(self) -> None:
        data = await self.store.async_load() or {}
        self.guests, self.own = dict(data.get("gaeste") or {}), dict(data.get("buchungen") or {})
        self._unsubs.append(async_track_time_interval(self.hass, self._tick, PREFETCH_EVERY))

    async def async_unload(self) -> None:
        for u in self._unsubs:
            u()
        self._unsubs.clear()

    async def _save(self) -> None:
        await self.store.async_save({"gaeste": self.guests, "buchungen": self.own})

    # --- Lesen ------------------------------------------------------------
    def known(self, record: dict[str, Any]) -> dict[str, Any]:
        """Ohne Abruf: was die Integration zu dieser Buchung weiß. {"adresse", "quelle", "stand"}."""
        own = (self.own.get(str(record.get("id"))) or {}).get("adresse")
        gid = record.get("gast_id") or record.get("guestId")
        g = self.guests.get(str(gid)) if gid else None
        addr, src = merge(own, (g or {}).get("adresse"))
        return {"adresse": addr, "quelle": src, "stand": (g or {}).get("stand"), "gast_id": gid}

    async def async_guest(self, guest_id: Any, force: bool = False) -> dict[str, str] | None:
        """Anschrift aus dem Smoobu-Gast (Cache MAX_AGE). None = nicht abrufbar."""
        if not guest_id:
            return None
        key = str(guest_id)
        hit = self.guests.get(key)
        now = dt_util.now()
        if hit and not force:
            try:
                if now - datetime.fromisoformat(hit["stand"]) < MAX_AGE:
                    return hit["adresse"]
            except (KeyError, TypeError, ValueError):
                pass
        try:
            raw = await self.c.client.get_guest(guest_id)
        except Exception as err:  # noqa: BLE001 – Smoobu-Fehler: alten Stand weiter nutzen
            _LOGGER.debug("Smoobu: Gast %s nicht abrufbar: %s", guest_id, err)
            return (hit or {}).get("adresse")
        addr = clean(from_smoobu(raw))
        self.guests[key] = {"adresse": addr, "stand": now.isoformat(timespec="seconds")}
        await self._save()
        return addr

    async def async_for_booking(self, booking: dict[str, Any], force: bool = False) -> dict[str, Any]:
        """Anschrift für eine Buchung (Rohdaten oder Datensatz): eigene → Smoobu-Gast → Buchung selbst."""
        bid = booking.get("id")
        own = (self.own.get(str(bid)) or {}).get("adresse")
        gid = booking.get("guestId") or booking.get("gast_id")
        guest = await self.async_guest(gid, force) if not (own and not empty(own)) else None
        if not guest or empty(guest):
            guest = from_smoobu(booking) if not empty(from_smoobu(booking)) else guest
        addr, src = merge(own, guest)
        return {"adresse": addr, "quelle": src, "vollstaendig": complete(addr), "gast_id": gid}

    # --- Schreiben --------------------------------------------------------
    async def async_set_own(self, booking_id: int, addr: dict[str, Any] | None, user: str | None = None) -> None:
        """Eigene Anschrift speichern (leer = löschen → wieder die aus Smoobu)."""
        key = str(booking_id)
        if addr is None or empty(addr):
            if self.own.pop(key, None) is not None:
                await self._save()
        else:
            self.own[key] = {"adresse": clean(addr), "stand": dt_util.now().isoformat(timespec="seconds"),
                             **({"von": user} if user else {})}
            await self._save()
        self.c.async_update_listeners()

    # --- Hintergrund ------------------------------------------------------
    def _direct_upcoming(self, today: date, days: int) -> list[dict[str, Any]]:
        end = (today + timedelta(days=days)).isoformat()
        return [r for r in self.c.records_all()
                if r.get("gruppe") == "Direkt" and not r.get("blockiert") and not r.get("storniert")
                and r.get("abreise") and r["abreise"] >= today.isoformat() and (r.get("anreise") or "") <= end]

    async def _tick(self, _now: Any = None) -> None:
        await self.async_prefetch(dt_util.now().date())

    async def async_prefetch(self, today: date) -> int:
        """Gäste anstehender Direktbuchungen vorab laden (für „Anschrift fehlt“ und Lexware)."""
        n = 0
        for r in sorted(self._direct_upcoming(today, PREFETCH_DAYS), key=lambda x: x["anreise"]):
            if n >= PREFETCH_PER_RUN:
                break
            gid = r.get("gast_id")
            if not gid or str(r["id"]) in self.own:
                continue
            hit = self.guests.get(str(gid))
            try:
                fresh = hit and dt_util.now() - datetime.fromisoformat(hit["stand"]) < MAX_AGE
            except (KeyError, TypeError, ValueError):
                fresh = False
            if fresh:
                continue
            await self.async_guest(gid)
            n += 1
        self._expire(today)
        if n:
            self.c.async_update_listeners()
        return n

    def _expire(self, today: date) -> None:
        ids = {str(r["id"]) for r in self.c.records_all()}
        cutoff = (dt_util.now() - timedelta(days=KEEP_DAYS)).isoformat()
        for key in [k for k, v in self.own.items() if k not in ids and (v.get("stand") or "") < cutoff]:
            self.own.pop(key, None)

    def missing(self, today: date, days: int = MISSING_DAYS) -> list[dict[str, Any]]:
        """Direktbuchungen (laufend oder Anreise in den nächsten `days` Tagen) ohne Straße/Ort."""
        out = []
        for r in self._direct_upcoming(today, days):
            k = self.known(r)
            if complete(k["adresse"]):
                continue
            # Noch nie bei Smoobu nachgesehen → nicht melden (der Hintergrundabruf holt das nach)
            if k["quelle"] is None and r.get("gast_id") and str(r["gast_id"]) not in self.guests:
                continue
            out.append({"buchung_id": r["id"], "wohnung_id": r.get("wohnung_id"), "gast": r.get("gast"),
                        "anreise": r["anreise"], "abreise": r.get("abreise"), "kanal": r.get("kanal"),
                        "adresse": k["adresse"]})
        return sorted(out, key=lambda x: (x["anreise"], x["buchung_id"]))
