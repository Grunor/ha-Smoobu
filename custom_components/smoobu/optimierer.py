"""Auslastungsoptimierer in Home Assistant (v1.22.0b1, Issue #29). Logik: auslastung.py.

- Modus „aus“ (Standard), „vorschlag“ (Vorschläge in „Wartet auf dich“, Umbuchen per Button) oder „automatisch“
  (täglich um RUN_AT und nach jeder neuen Buchung höchstens einmal je Stunde; jede Umbuchung per Push gemeldet).
- Umbuchen = gleicher Zeitraum, andere Unterkunft der Gruppe, Preis unverändert. Smoobu dokumentiert das Ändern der
  Unterkunft nicht → senden, neu lesen, prüfen (wie beim Umbuchen von Hand, umbuchung.verify). Übernimmt Smoobu
  die Änderung nicht, stoppt der Automatik-Lauf und meldet das.
- Optional Nachricht an den Gast (Vorlage mit {vorname}, {unterkunft}, {anreise}), Standard aus.
- Abgelehnte Vorschläge („Ignorieren“) werden je Buchung + Ziel gemerkt.
"""

from __future__ import annotations

import asyncio
import logging
import uuid
from datetime import timedelta
from typing import Any, Callable

from homeassistant.core import HomeAssistant
from homeassistant.helpers.event import async_track_time_change
from homeassistant.helpers.storage import Store
from homeassistant.util import dt as dt_util

from . import auslastung, umbuchung
from .const import DOMAIN

_LOGGER = logging.getLogger(__name__)

CONF_OPT_MODE = "optimizer_mode"
CONF_OPT_GROUPS = "optimizer_groups"
CONF_OPT_LEAD = "optimizer_lead_days"
CONF_OPT_MIN_NIGHTS = "optimizer_min_nights"
CONF_OPT_TOL = "optimizer_gap_tolerance"     # Verdichten: Lücken bis n Nächte in Kauf nehmen (Standard 1)
CONF_OPT_WEEKDAYS = "optimizer_weekdays"     # Lücken nach Belegung je Wochentag gewichten (Standard aus)
CONF_OPT_GOAL = "optimizer_goal"  # luecken | verdichten (erste Unterkunft der Gruppe zuerst füllen)
CONF_OPT_NOTIFY_GUEST = "optimizer_notify_guest"
CONF_OPT_GUEST_TEXT = "optimizer_guest_text"
DEFAULT_GUEST_TEXT = ("Hallo {vorname},\n\nkleine Änderung zu eurem Aufenthalt ab {anreise}: ihr wohnt in "
                      "„{unterkunft}“ – gleiche Ausstattung, gleicher Preis. Bei Fragen meldet euch gern!")
RUN_AT = (4, 17)
# v1.22.0b1 (Wunsch Betreiber 11.12.2026): KI greift nicht ein, sondern prüft die Regeln regelmäßig und schlägt
# Änderungen in „Wartet auf dich“ vor – übernommen wird nur per Klick. Optional, Standard aus.
CONF_OPT_AI = "optimizer_ai_review"
CONF_OPT_AI_EVERY = "optimizer_ai_interval"   # monat | quartal
AI_EVERY_DAYS = {"monat": 30, "quartal": 90}
AI_RUN_AT = (4, 37)
# Regeln, die die KI vorschlagen darf (Schlüssel → (Prüfung, Bezeichnung))
AI_KEYS: dict[str, tuple[Callable[[Any], Any], str]] = {
    CONF_OPT_LEAD: (lambda v: max(1, min(90, int(v))), "Nicht umbuchen ab (Tage vor Anreise)"),
    CONF_OPT_MIN_NIGHTS: (lambda v: max(2, min(14, int(v))), "Lücke unverkäuflich unter (Nächte)"),
    "optimizer_gap_tolerance": (lambda v: max(0, min(7, int(v))), "Lücke als Kompromiss bis (Nächte)"),
    "optimizer_weekdays": (lambda v: str(v).strip().lower() in ("1", "true", "ja", "an", "yes"), "Wochentage berücksichtigen"),
    "optimizer_goal": (lambda v: v if v in auslastung.GOALS else (_ for _ in ()).throw(ValueError(v)), "Ziel (luecken/verdichten)"),
}


class Optimizer:
    def __init__(self, hass: HomeAssistant, coordinator: Any) -> None:
        self.hass = hass
        self.c = coordinator
        self.store: Store = Store(hass, 1, f"{DOMAIN}_optimierer_{coordinator.config_entry.entry_id}")
        self.ignored: set[str] = set()
        self.log: list[dict[str, Any]] = []
        self._unsubs: list[Callable[[], None]] = []
        self._lock = asyncio.Lock()
        self._last_auto: Any = None

    @property
    def opts(self) -> dict[str, Any]:
        return dict(self.c.config_entry.options)

    @property
    def mode(self) -> str:
        m = self.opts.get(CONF_OPT_MODE, "aus")
        return m if m in auslastung.MODES else "aus"

    def groups(self) -> list[list[int]]:
        try:
            return auslastung.clean_groups(self.opts.get(CONF_OPT_GROUPS) or [])
        except (TypeError, ValueError):
            return []

    async def async_setup(self) -> None:
        data = await self.store.async_load() or {}
        self.ignored, self.log = set(data.get("ignoriert") or []), list(data.get("protokoll") or [])
        self.ki: dict[str, Any] = dict(data.get("ki") or {"vorschlaege": [], "laeufe": []})
        self._unsubs.append(async_track_time_change(self.hass, self._daily, hour=RUN_AT[0], minute=RUN_AT[1], second=0))
        self._unsubs.append(async_track_time_change(self.hass, self._ai_tick, hour=AI_RUN_AT[0], minute=AI_RUN_AT[1], second=0))
        self._unsubs.append(self.c.async_add_listener(self._on_update))

    async def async_unload(self) -> None:
        for u in self._unsubs:
            u()
        self._unsubs.clear()

    async def _save(self) -> None:
        await self.store.async_save({"ignoriert": sorted(self.ignored)[-500:], "protokoll": self.log[-100:],
                                     "ki": {"vorschlaege": self.ki.get("vorschlaege", [])[-50:], "laeufe": self.ki.get("laeufe", [])[-24:]}})

    # --- Vorschläge ---------------------------------------------------------
    def proposal(self) -> dict[str, Any]:
        o = self.opts
        today = dt_util.now().date()
        groups = self.groups()
        by_apt = {a: self.c.records(a) for g in groups for a in g}
        weights = None
        if o.get(CONF_OPT_WEEKDAYS):
            weights = auslastung.weekday_weights([r for recs in by_apt.values() for r in recs], today)
        res = auslastung.plan(by_apt, groups, today, lead_days=int(o.get(CONF_OPT_LEAD, auslastung.DEFAULTS["lead_days"])),
                              min_nights=int(o.get(CONF_OPT_MIN_NIGHTS, auslastung.DEFAULTS["min_nights"])),
                              ignored=self.ignored, goal=o.get(CONF_OPT_GOAL) if o.get(CONF_OPT_GOAL) in auslastung.GOALS else "luecken",
                              tol=int(o.get(CONF_OPT_TOL, 1)), weights=weights)
        names = {a: (self.c.data.apartments.get(a) or {}).get("name", str(a)) for a in by_apt} if self.c.data else {}
        for s in res["schritte"]:
            s.update({"von_name": names.get(s["von"]), "nach_name": names.get(s["nach"])})
        return {**res, "gewichte": weights, "modus": self.mode, "gruppen": groups, "protokoll": self.log[-20:]}

    async def ignore(self, booking_id: int, target: int) -> None:
        self.ignored.add(f"{booking_id}>{target}")
        await self._save()
        self.c.async_update_listeners()

    # --- Umbuchen -----------------------------------------------------------
    async def apply(self, booking_id: int, target: int, who: str | None = None) -> dict[str, Any]:
        """Eine Buchung in eine andere Unterkunft der Gruppe verschieben (gleicher Zeitraum, gleicher Preis)."""
        async with self._lock:
            r = next((x for x in self.c.records_all() if x["id"] == booking_id), None)
            if r is None:
                raise ValueError(f"Buchung {booking_id} nicht gefunden")
            group = next((g for g in self.groups() if r.get("wohnung_id") in g), [])
            if target not in group or target == r.get("wohnung_id"):
                raise ValueError("Ziel-Unterkunft ist nicht in derselben Gruppe")
            today = dt_util.now().date()
            errs = umbuchung.check(r, self.c.records(target), r["anreise"], r["abreise"], target, today)
            if umbuchung.conflicts(r, self.c.records(target), r["anreise"], r["abreise"]):
                errs.append("belegt")
            if errs:
                raise ValueError("Umbuchen nicht möglich: " + ", ".join(errs))
            await self.c.client.update_reservation(booking_id, {"arrivalDate": r["anreise"], "departureDate": r["abreise"],
                                                                "apartmentId": target})
            raw = await self.c.client.get_reservation(booking_id)
            chk = umbuchung.verify(raw or {}, r["anreise"], r["abreise"], target)
            if not chk["ok"]:
                raise ValueError("Smoobu hat die Umbuchung nicht übernommen – bitte direkt in Smoobu umbuchen")
            entry = {"zeit": dt_util.now().isoformat(timespec="minutes"), "buchung_id": booking_id, "von": r.get("wohnung_id"),
                     "nach": target, "anreise": r["anreise"], "abreise": r["abreise"], "von_wem": who or "Optimierer"}
            self.log.append(entry)
            await self._save()
        if self.opts.get(CONF_OPT_NOTIFY_GUEST):
            name = (self.c.data.apartments.get(target) or {}).get("name", "") if self.c.data else ""
            text = str(self.opts.get(CONF_OPT_GUEST_TEXT) or DEFAULT_GUEST_TEXT)
            first = str(r.get("vorname") or (r.get("gast") or "").split(" ")[0] or "")
            try:
                await self.c.client.send_message(booking_id, text.replace("{vorname}", first).replace("{unterkunft}", name)
                                                 .replace("{anreise}", dt_util.parse_date(r["anreise"]).strftime("%d.%m.%Y")))
            except Exception as err:  # noqa: BLE001
                _LOGGER.warning("Optimierer: Nachricht an Gast (Buchung %s) nicht gesendet: %s", booking_id, err)
        self.c.force_revenue_refresh = True
        await self.c.async_request_refresh()
        return entry

    # --- Automatik ----------------------------------------------------------
    def _on_update(self) -> None:
        if self.mode != "automatisch":
            return
        now = dt_util.now()
        if self._last_auto and now - self._last_auto < timedelta(hours=1):
            return
        self._last_auto = now
        self.hass.async_create_task(self.async_auto())

    async def _daily(self, _now: Any) -> None:
        if self.mode == "automatisch":
            self._last_auto = dt_util.now()
            await self.async_auto()

    async def async_auto(self) -> int:
        """Alle Vorschläge nacheinander umsetzen; bei einem Fehler stoppen und melden."""
        done = 0
        for step in self.proposal()["schritte"]:
            try:
                await self.apply(step["buchung_id"], step["nach"])
            except Exception as err:  # noqa: BLE001
                await self._push("⚠️ Auslastungsoptimierer gestoppt", f"{step.get('gast') or step['buchung_id']}: {err}")
                break
            done += 1
            why = f"spart {step['spart']} unverkäufliche Nacht/Nächte" if step["spart"] else f"hält {step.get('von_name')} frei"
            if step.get("neue_luecke"):
                why += f", nimmt {step['neue_luecke']} Nacht Lücke in Kauf"
            await self._push("🔀 Automatisch umgebucht",
                             f"{step.get('gast') or ''}, {step['anreise']} – {step['abreise']}: {step.get('von_name')} → "
                             f"{step.get('nach_name')} ({why}). Gast informieren, falls nötig.")
        return done

    async def _push(self, title: str, text: str) -> None:
        n = getattr(self.c, "notifier", None)
        if n:
            await n.send("umbuchung", title, text, {"tag": "smoobu_optimierer", "group": "smoobu_umbuchung"})

    # --- KI prüft die Regeln (nur Vorschläge) --------------------------------
    def ai_open(self) -> list[dict[str, Any]]:
        return [v for v in self.ki.get("vorschlaege", []) if v.get("status") == "offen"]

    def ai_next(self, now: Any = None) -> dict[str, Any]:
        """v1.22.0b7: nächste automatische KI-Regelprüfung (täglich geprüft um AI_RUN_AT, Abstand je Intervall)."""
        from .assistant import next_weekly_run  # noqa: PLC0415

        o = self.opts
        last = next((r["zeit"] for r in reversed(self.ki.get("laeufe") or [])), None)
        if not o.get(CONF_OPT_AI):
            return {"naechster": None, "letzter": last, "grund": "aus"}
        if getattr(self.c, "assistant", None) is None:
            return {"naechster": None, "letzter": last, "grund": "keine_ki"}
        every = AI_EVERY_DAYS.get(str(o.get(CONF_OPT_AI_EVERY) or "quartal"), 90)
        nxt = next_weekly_run(now or dt_util.now(), None, AI_RUN_AT, last, every)
        return {"naechster": nxt.isoformat(timespec="minutes"), "letzter": last, "grund": None}

    async def _ai_tick(self, now: Any) -> None:
        o = self.opts
        if not o.get(CONF_OPT_AI):
            return
        every = AI_EVERY_DAYS.get(str(o.get(CONF_OPT_AI_EVERY) or "quartal"), 90)
        last = next((r["zeit"] for r in reversed(self.ki.get("laeufe") or [])), None)
        if last and (now.date() - dt_util.parse_datetime(last).date()).days < every:
            return
        try:
            await self.async_ai_review()
        except Exception as err:  # noqa: BLE001
            _LOGGER.info("Auslastungsoptimierer: KI-Prüfung nicht möglich: %s", err)

    async def async_ai_review(self) -> dict[str, Any]:
        """Regeln anhand anonymer Kennzahlen prüfen lassen. Ergebnis: neue Vorschläge (Status „offen“)."""
        import json  # noqa: PLC0415

        a = getattr(self.c, "assistant", None)
        if a is None:
            raise ValueError("KI-Assistent nicht verfügbar")
        o = self.opts
        today = dt_util.now().date()
        apts = list(self.c.data.apartments) if self.c.data else []
        names = {x: (self.c.data.apartments.get(x) or {}).get("name", str(x)) for x in apts}
        facts = auslastung.stats({x: self.c.records(x) for x in apts}, today, names)
        rules = {k: o.get(k) for k in AI_KEYS} | {"modus": self.mode, "gruppen": [[names.get(x, x) for x in g] for g in self.groups()]}
        moves = {"umgebucht": len(self.log), "ignoriert": len(self.ignored),
                 "offene_vorschlaege": len(self.proposal()["schritte"]) if self.groups() else 0}
        prompt = (
            "Du prüfst die Regeln des Auslastungsoptimierers einer Ferienvermietung. Er verschiebt Direktbuchungen "
            "zwischen gleichwertigen Unterkünften, um unverkäufliche Lücken zu vermeiden oder eine Unterkunft zu "
            "verdichten. Prüfe anhand der KENNZAHLEN, ob die REGELN passen (z. B. Mindestaufenthalt/Lückengrenze zu "
            "den tatsächlichen Aufenthaltslängen, Vorlauf zu den Buchungsvorläufen, Wochentage berücksichtigen bei "
            "deutlichen Unterschieden, Kompromiss-Lücken). Schlage nur Änderungen vor, die die Zahlen klar stützen. "
            "Erlaubte Schlüssel: " + ", ".join(f"{k} ({v[1]})" for k, v in AI_KEYS.items()) + ". Zusätzlich kurze "
            "Hinweise, die keine Regel betreffen (z. B. Mindestaufenthalt in Smoobu an schwachen Tagen senken, "
            "Gruppen prüfen). Deutsch, sachlich, je Punkt eine Zeile. Keine Preise erfinden.\n\n"
            f"REGELN: {json.dumps(rules, ensure_ascii=False)}\nUMBUCHUNGEN: {json.dumps(moves)}\n"
            f"KENNZAHLEN: {json.dumps(facts, ensure_ascii=False)}"
        )
        res = await a._ai(prompt, {
            "vorschlaege": {"description": "je Zeile: schluessel | neuer Wert | Begründung (leer, wenn alles passt)",
                            "required": False, "selector": {"text": {"multiline": True}}},
            "hinweise": {"description": "je Zeile ein Hinweis ohne Regeländerung (sonst leer)",
                         "required": False, "selector": {"text": {"multiline": True}}},
        }, "smoobu_optimierer_pruefung")
        now = dt_util.now().isoformat(timespec="minutes")
        new: list[dict[str, Any]] = []
        for line in str(res.get("vorschlaege") or "").splitlines():
            parts = [x.strip() for x in line.strip(" -•").split("|")]
            if len(parts) < 2 or parts[0] not in AI_KEYS:
                continue
            try:
                val = AI_KEYS[parts[0]][0](parts[1])
            except (TypeError, ValueError):
                continue
            if val == o.get(parts[0]):
                continue
            new.append({"id": uuid.uuid4().hex[:8], "art": "regel", "schluessel": parts[0], "bezeichnung": AI_KEYS[parts[0]][1],
                        "alt": o.get(parts[0]), "neu": val, "text": (parts[2] if len(parts) > 2 else "")[:400],
                        "zeit": now, "status": "offen"})
        for line in str(res.get("hinweise") or "").splitlines():
            if line.strip(" -•"):
                new.append({"id": uuid.uuid4().hex[:8], "art": "hinweis", "text": line.strip(" -•")[:400], "zeit": now, "status": "offen"})
        # ältere offene Vorschläge werden durch die neue Prüfung ersetzt
        for v in self.ki.get("vorschlaege", []):
            if v.get("status") == "offen":
                v["status"] = "ersetzt"
        self.ki.setdefault("vorschlaege", []).extend(new[:12])
        self.ki.setdefault("laeufe", []).append({"zeit": now, "vorschlaege": len(new), "zeichen_ein": len(prompt),
                                                 "zeichen_aus": sum(len(str(v or "")) for v in res.values())})
        await self._save()
        self.c.async_update_listeners()
        return {"neu": len(new), "lauf": self.ki["laeufe"][-1]}

    async def ai_decide(self, suggestion_id: str, accept: bool) -> dict[str, Any]:
        """Vorschlag übernehmen (nur Regel-Vorschläge ändern Einstellungen) oder ablehnen/erledigen."""
        v = next((x for x in self.ki.get("vorschlaege", []) if x["id"] == suggestion_id and x.get("status") == "offen"), None)
        if v is None:
            raise ValueError("Vorschlag nicht gefunden oder schon erledigt")
        v["status"] = "uebernommen" if accept else "abgelehnt"
        v["entschieden"] = dt_util.now().isoformat(timespec="minutes")
        await self._save()
        if accept and v["art"] == "regel":
            from . import settings as smoobu_settings  # noqa: PLC0415

            entry = self.c.config_entry
            options, errors = smoobu_settings.validate(self.hass, entry, {v["schluessel"]: v["neu"]}, None)
            if errors:
                v["status"] = "offen"
                await self._save()
                raise ValueError(f"Wert ungültig: {errors}")
            await smoobu_settings.save(self.hass, entry, options)
        else:
            self.c.async_update_listeners()
        return v
