"""v1.24.0b1 (BETA): Automatische Nachrichten an Gäste nach Auslösern – ergänzt die Automatik von Smoobu.

Regeln (Option `auto_nachrichten`, Liste): Auslöser (Buchung, Storno, Zahlung offen, X Tage vor Anreise, Anreisetag,
Abreisetag, X Tage nach Abreise), Uhrzeit, Filter (Kanalgruppe, Kanäle, Hund, Sprache) und Text mit Platzhaltern.
Hauptschalter `auto_nachrichten_an` (Standard aus). Nachrichten gehen direkt per Smoobu an den Gast.

Schutz vor Fehlversand („ein Auge darauf“):
- je Regel und Buchung höchstens einmal (Speicher .storage/smoobu_auto_nachrichten_<Eintrag>),
- nur Fälligkeiten ab Aktivierung der Regel und höchstens 2 Tage alt (kein Nachsenden alter Buchungen),
- vor dem Senden wird der Smoobu-Verlauf geprüft: steht derselbe Text schon drin (z. B. von Smoobus eigener
  Automatik), wird nicht erneut gesendet („schon vorhanden“),
- Fehler landen im Protokoll, im Sensor „Warnungen“ und als Aufgabe in „Wartet auf dich“.
"""

from __future__ import annotations

import logging
import re
import uuid
from datetime import date, datetime, time, timedelta
from typing import Any, Callable

from homeassistant.core import HomeAssistant
from homeassistant.helpers.event import async_track_time_interval
from homeassistant.helpers.storage import Store
from homeassistant.util import dt as dt_util

from .const import DOMAIN
from .tuercode import insert_code

_LOGGER = logging.getLogger(__name__)

CONF_ON = "auto_nachrichten_an"
CONF_RULES = "auto_nachrichten"
CONF_AI = "auto_nachrichten_ki"  # v1.24.0b2: zentral – andere Sprachen per KI übersetzen (Standard aus)
TRIGGERS = {
    "buchung": "Neue Buchung", "storno": "Stornierung", "zahlung_offen": "Zahlung offen (X Tage nach Buchung)",
    "vor_anreise": "X Tage vor Anreise", "anreisetag": "Anreisetag", "abreisetag": "Abreisetag",
    "nach_abreise": "X Tage nach Abreise",
}
TIMED = ("zahlung_offen", "vor_anreise", "anreisetag", "abreisetag", "nach_abreise")
PLACEHOLDERS = ("vorname", "nachname", "name", "portal", "wohnung", "anreise", "abreise", "naechte", "personen",
                "erwachsene", "kinder", "hund", "preis", "offen", "gaestemappe", "tuercode")
CODE_RE = re.compile(r"\{tuercode\}")
SECRET = ("{gaestemappe}", "{tuercode}")  # Regeln damit darf nur ein Admin ändern (settings.validate)
LINK_SAMPLE, CODE_SAMPLE = "[Link zur Gästemappe]", "[Türcode]"
GRACE = timedelta(days=2)
EVERY = timedelta(minutes=10)
MAX_RULES = 20
MAX_TEXT = 2000
LOG_MAX = 100
TIME_RE = re.compile(r"\d{2}:\d{2}")


def validate_rules(value: Any, now: str | None = None, old: list[dict[str, Any]] | None = None) -> list[dict[str, Any]]:
    """Regeln prüfen/normalisieren. `aktiv_seit` bleibt erhalten, neu aktivierte Regeln bekommen `now`."""
    if not isinstance(value, list):
        raise ValueError("invalid")
    prev = {r.get("id"): r for r in old or [] if isinstance(r, dict)}
    out = []
    for raw in value[:MAX_RULES]:
        if not isinstance(raw, dict):
            raise ValueError("invalid")
        trig = raw.get("ausloeser")
        if trig not in TRIGGERS:
            raise ValueError("invalid_trigger")
        text = str(raw.get("text") or "").strip()[:MAX_TEXT]
        if not text:
            raise ValueError("text_missing")
        clock = str(raw.get("uhrzeit") or "10:00")
        if not TIME_RE.fullmatch(clock) or int(clock[:2]) > 23 or int(clock[3:]) > 59:
            raise ValueError("invalid_time")
        rid = str(raw.get("id") or uuid.uuid4().hex[:8])[:16]
        active = bool(raw.get("aktiv", True))
        before = prev.get(rid) or {}
        since = before.get("aktiv_seit") if active and before.get("aktiv") and before.get("aktiv_seit") else (now if active else None)
        out.append({
            "id": rid, "name": " ".join(str(raw.get("name") or TRIGGERS[trig]).split())[:80], "aktiv": active,
            "ausloeser": trig, "tage": max(0, min(int(raw.get("tage") or 0), 90)), "uhrzeit": clock,
            "gruppe": raw.get("gruppe") if raw.get("gruppe") in ("alle", "direkt", "portal") else "alle",
            "kanaele": [str(k)[:60] for k in (raw.get("kanaele") or [])][:20],
            "hund": raw.get("hund") if raw.get("hund") in ("egal", "ja", "nein") else "egal",
            "sprache": raw.get("sprache") if raw.get("sprache") in ("alle", "de", "nicht_de") else "alle",
            "text": text, "text_en": str(raw.get("text_en") or "").strip()[:MAX_TEXT], "aktiv_seit": since,
        })
    return out


def due_at(rule: dict[str, Any], r: dict[str, Any], tz: Any) -> datetime | None:
    """Fälligkeit einer Regel für eine Buchung (None = nicht fällig/kein Auslöser)."""
    trig = rule["ausloeser"]
    if trig == "storno":
        return dt_util.parse_datetime(str(r.get("geaendert") or "")) if r.get("storniert") else None
    if r.get("storniert"):
        return None
    if trig == "buchung":
        t = dt_util.parse_datetime(str(r.get("erstellt") or ""))
        return t.replace(tzinfo=t.tzinfo or tz) if t else None
    hh, mm = int(rule["uhrzeit"][:2]), int(rule["uhrzeit"][3:])
    if trig == "zahlung_offen":
        t = dt_util.parse_datetime(str(r.get("erstellt") or ""))
        if not t or not (float(r.get("offen") or 0) > 0) or r.get("bezahlt"):
            return None
        day = t.date() + timedelta(days=rule["tage"])
    elif trig == "vor_anreise":
        day = date.fromisoformat(r["anreise"]) - timedelta(days=rule["tage"])
    elif trig == "anreisetag":
        day = date.fromisoformat(r["anreise"])
    elif trig == "abreisetag":
        day = date.fromisoformat(r["abreise"])
    else:
        day = date.fromisoformat(r["abreise"]) + timedelta(days=rule["tage"])
    return datetime.combine(day, time(hh, mm), tzinfo=tz)


def matches(rule: dict[str, Any], r: dict[str, Any]) -> bool:
    if r.get("blockiert"):
        return False
    g = str(r.get("gruppe") or "").lower()
    if rule["gruppe"] == "direkt" and g != "direkt":
        return False
    if rule["gruppe"] == "portal" and g != "portal":
        return False
    if rule["kanaele"] and (r.get("kanal") or "") not in rule["kanaele"]:
        return False
    if rule["hund"] != "egal" and bool(r.get("hund")) != (rule["hund"] == "ja"):
        return False
    lang = str(r.get("sprache") or "de")[:2].lower()
    if rule["sprache"] == "de" and lang != "de":
        return False
    return not (rule["sprache"] == "nicht_de" and lang == "de")


def _d(iso: Any) -> str:
    try:
        return date.fromisoformat(str(iso)[:10]).strftime("%d.%m.%Y")
    except ValueError:
        return ""


def render(text: str, r: dict[str, Any], link: str | None = None, code: str | None = None) -> str:
    """Platzhalter {name} ersetzen; unbekannte bleiben stehen."""
    vals = {
        "vorname": r.get("vorname") or (r.get("gast") or "").split(" ")[0], "nachname": r.get("nachname") or "",
        "name": r.get("gast") or "", "portal": r.get("kanal") or "", "wohnung": r.get("wohnung") or "",
        "anreise": _d(r.get("anreise")), "abreise": _d(r.get("abreise")), "naechte": str(r.get("naechte") or ""),
        "personen": str(r.get("personen") or ""), "erwachsene": str(r.get("erwachsene") or ""),
        "kinder": str(r.get("kinder") or 0), "hund": "ja" if r.get("hund") else "nein",
        "preis": f"{float(r.get('brutto') or 0):.2f} €".replace(".", ","),
        "offen": f"{float(r.get('offen') or 0):.2f} €".replace(".", ","), "gaestemappe": link or "", "tuercode": "",
    }
    if code:  # freistehend, damit der Code für Nicht-Admins immer maskiert wird
        text = insert_code(text, CODE_RE, code)
    return re.sub(r"\{(\w+)\}", lambda m: vals.get(m.group(1), m.group(0)), text)


def _norm(s: str) -> str:
    return re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", s or "")).strip().lower()


class AutoMessages:
    def __init__(self, hass: HomeAssistant, coordinator: Any) -> None:
        self.hass = hass
        self.c = coordinator
        self.store: Store = Store(hass, 1, f"{DOMAIN}_auto_nachrichten_{coordinator.config_entry.entry_id}")
        self.data: dict[str, Any] = {"gesendet": {}, "protokoll": []}
        self._unsubs: list[Callable[[], None]] = []
        self._busy = False

    @property
    def opts(self) -> dict[str, Any]:
        return dict(self.c.config_entry.options)

    @property
    def enabled(self) -> bool:
        return bool(self.opts.get(CONF_ON))

    def rules(self) -> list[dict[str, Any]]:
        return [r for r in self.opts.get(CONF_RULES) or [] if isinstance(r, dict)]

    async def async_setup(self) -> None:
        stored = await self.store.async_load() or {}
        self.data.update({k: stored.get(k, v) for k, v in self.data.items()})
        self._unsubs.append(async_track_time_interval(self.hass, self._tick, EVERY))

    async def async_unload(self) -> None:
        for u in self._unsubs:
            u()
        self._unsubs.clear()

    async def _tick(self, _now: Any = None) -> None:
        await self.async_run(dt_util.now())

    def _log(self, entry: dict[str, Any]) -> None:
        self.data["protokoll"] = [entry, *self.data["protokoll"]][:LOG_MAX]

    def _tpl(self, rule: dict[str, Any], r: dict[str, Any]) -> str:
        lang = str(r.get("sprache") or "de")[:2].lower()
        return rule["text_en"] if lang != "de" and rule.get("text_en") else rule["text"]

    async def _translated(self, rule: dict[str, Any], r: dict[str, Any]) -> str:
        """Vorlage in der Sprache des Gastes: DE/EN aus der Regel, sonst optional per KI (einmal je Sprache, gespeichert
        im Übersetzungsspeicher der Gästemappe). Fehlen danach Platzhalter, bleibt es bei der englischen/deutschen Vorlage."""
        tpl = self._tpl(rule, r)
        lang = str(r.get("sprache") or "de")[:2].lower()
        guide = getattr(self.c, "guide", None)
        if not self.opts.get(CONF_AI) or lang in ("de", "en") or guide is None or not re.fullmatch(r"[a-z]{2}", lang):
            return tpl
        try:
            tr = (await guide.translations(lang, {tpl}, wait=120)).get(tpl)
        except Exception:  # noqa: BLE001 – Übersetzung ist optional
            return tpl
        if not tr or set(re.findall(r"\{\w+\}", tr)) != set(re.findall(r"\{\w+\}", tpl)):
            return tpl
        return tr

    def guide_on(self) -> bool:
        guide = getattr(self.c, "guide", None)
        return bool(guide is not None and getattr(guide, "enabled", False))

    def _code(self, r: dict[str, Any]) -> str | None:
        doors = getattr(self.c, "doorcodes", None)
        return doors.code_for_send(r["id"]) if doors is not None and doors.enabled else None

    def _missing(self, tpl: str, r: dict[str, Any]) -> str | None:
        """Grund, warum ein Platzhalter nicht gefüllt werden kann (dann nicht mit Lücke senden)."""
        if "{gaestemappe}" in tpl:
            if not self.guide_on():
                return "Gästemappe ist ausgeschaltet"
            if not self.c.guide.base_url():
                return "Link zur Gästemappe nicht verfügbar (externe Adresse fehlt)"
        if "{tuercode}" in tpl and not self._code(r):
            return "Kein Türcode für diese Buchung vorhanden"
        return None

    async def async_run(self, now: datetime) -> int:
        """Fällige Nachrichten senden. Rückgabe: Anzahl gesendet."""
        if not self.enabled or self._busy or not self.c.data:
            return 0
        self._busy = True
        sent = 0
        try:
            tz = dt_util.get_default_time_zone()
            for rule in self.rules():
                if not rule.get("aktiv") or not rule.get("aktiv_seit"):
                    continue
                since = dt_util.parse_datetime(rule["aktiv_seit"])
                if since is not None and since.tzinfo is None:
                    since = since.replace(tzinfo=tz)
                for r in self.c.records_all():
                    key = f"{rule['id']}:{r['id']}"
                    if key in self.data["gesendet"] or not matches(rule, r):
                        continue
                    due = due_at(rule, r, tz)
                    if due is None or due > now or due < now - GRACE or (since and due < since):
                        continue
                    sent += await self._send(rule, r, key, now)
        finally:
            self._busy = False
        return sent

    async def _send(self, rule: dict[str, Any], r: dict[str, Any], key: str, now: datetime) -> int:
        stamp = now.isoformat(timespec="minutes")
        base = {"zeit": stamp, "regel": rule["id"], "regel_name": rule["name"], "buchung_id": r["id"],
                "wohnung_id": r.get("wohnung_id")}
        # v1.24.0b2: Platzhalter ohne Wert → nicht mit Lücke senden, sondern als Fehler melden
        if reason := self._missing(self._tpl(rule, r), r):
            if not any(p["status"] == "fehler" and p["regel"] == rule["id"] and p["buchung_id"] == r["id"] for p in self.data["protokoll"][:20]):
                _LOGGER.warning("Automatische Nachricht nicht gesendet: Platzhalter ohne Wert")
                self._log({**base, "status": "fehler", "fehler": reason})
                await self.store.async_save(self.data)
            return 0
        tpl = await self._translated(rule, r)
        link = None
        try:
            # „Ein Auge darauf“: derselbe Text schon im Verlauf (z. B. Smoobu-Automatik) → nicht doppelt senden
            history = await self.c.client.get_messages(r["id"])
            # Link und Türcode ändern sich je Versand → mit dem längsten festen Textstück vergleichen
            probe = max((_norm(x) for x in render(tpl, r, "\0", "\0").split("\0")), key=len)[:80]
            if probe and any(probe in _norm(str(m.get("message") or m.get("messageHtml") or m.get("htmlMessage") or "")) for m in history):
                self.data["gesendet"][key] = stamp
                self._log({**base, "status": "vorhanden"})
                await self.store.async_save(self.data)
                return 0
            if "{gaestemappe}" in tpl:
                link = await self.c.guide.issue_link(r["id"])
            await self.c.client.send_message(r["id"], render(tpl, r, link, self._code(r)))
        except Exception as err:  # noqa: BLE001
            _LOGGER.warning("Automatische Nachricht nicht gesendet (%s)", type(err).__name__)
            # Link nicht widerrufen: Bei einer Zeitüberschreitung kann die Nachricht trotzdem angekommen sein
            self._log({**base, "status": "fehler", "fehler": str(err)[:200]})
            # nicht als gesendet markieren → nächster Lauf versucht es erneut (innerhalb der 2 Tage)
            await self.store.async_save(self.data)
            return 0
        self.data["gesendet"][key] = stamp
        self._log({**base, "status": "gesendet"})
        if link:
            await self.c.guide.mark_sent(r["id"], stamp)  # Gästemappe nicht zusätzlich automatisch senden
        await self.store.async_save(self.data)
        return 1

    def errors(self) -> list[dict[str, Any]]:
        """Fehler der letzten 7 Tage, für die noch nichts gesendet wurde (Aufgaben in „Wartet auf dich“)."""
        cut = (dt_util.now() - timedelta(days=7)).isoformat()
        return [p for p in self.data["protokoll"] if p["status"] == "fehler" and p["zeit"] >= cut[:16]
                and f"{p['regel']}:{p['buchung_id']}" not in self.data["gesendet"]]

    def preview(self, rule: dict[str, Any]) -> dict[str, Any]:
        """Text für die nächste passende Buchung (ohne Senden) + Fälligkeit."""
        tz = dt_util.get_default_time_zone()
        now = dt_util.now()
        cand = []
        for r in self.c.records_all():
            if not matches(rule, r):
                continue
            due = due_at(rule, r, tz)
            if due is not None and due >= now - GRACE:
                cand.append((due, r))
        if not cand:
            sample = {"vorname": "Kalle", "gast": "Kalle Kaffeebohne", "kanal": "Direct booking", "anreise": "2027-05-01",
                      "abreise": "2027-05-04", "naechte": 3, "personen": 2, "brutto": 240, "offen": 0, "sprache": "de",
                      "id": 0}
            out = {"text": render(rule["text"], sample, LINK_SAMPLE, CODE_SAMPLE), "faellig": None, "beispiel": True}
            if "{gaestemappe}" in rule["text"] and not self.guide_on():
                out["hinweis"] = "Die Gästemappe ist ausgeschaltet – diese Regel wird so nicht gesendet."
            return out
        due, r = min(cand, key=lambda x: x[0])
        tpl = self._tpl(rule, r)
        out = {"text": render(tpl, r, LINK_SAMPLE if self.guide_on() else None, CODE_SAMPLE), "faellig": due.isoformat(timespec="minutes"), "buchung_id": r["id"], "beispiel": False}
        if "{gaestemappe}" in tpl and not self.guide_on():
            out["hinweis"] = "Die Gästemappe ist ausgeschaltet – diese Regel wird so nicht gesendet."
        return out
