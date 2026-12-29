"""Foto-Dokumentation für die Reinigung (v1.22.0b1, Wunsch Betreiber 11.12.2026, Roadmap #5).

Zwei Schalter, beide Standard aus:
- **A – Auffälligkeiten** (`foto_auffaelligkeiten`): Reinigungskraft (Recht „reinigung“) meldet Schaden, starke
  Verschmutzung, Fehlendes/Diebstahl, Defekt oder Sonstiges mit Fotos und Text. Die Meldung hängt an der Reinigung
  und damit am Aufenthalt des abgereisten Gastes. Push + Aufgabe „Wartet auf dich“. **Freigabe** durch Verwalter/
  Betrieb (Rechte „gaeste“ + „reinigung_zuweisen“): dann interne Smoobu-Nachricht an der Buchung (für den Gast
  unsichtbar, ohne Fotos) und Vermerk in den lokalen Gast-Stammdaten – Smoobu-Gäste sind per API nur lesbar
  (Issue #26), deshalb wie bei den Stammgästen lokal, wiedererkannt über analytics._guest_keys. Der Vermerk
  erscheint bei jeder künftigen Buchung des Gastes.
- **B – Reinigungs-Dokumentation** (`foto_reinigung`): Prüfpunkte je Wohnung (Name, optional Referenzfoto);
  je Wohnung einstellbar, ob die Fotos **Pflicht** vor „Erledigt“ sind.
- **KI** (`foto_ki`, Standard aus): A → kurze Einschätzung für die Freigabe; B → Vergleich mit dem Referenzfoto,
  Auffälliges als Aufgabe. Fotos gehen dann an den KI-Anbieter (über die Medienquelle „smoobu“).

Fotos nur lokal (`/config/smoobu_fotos/<entry_id>/`), Zugriff angemeldet mit Recht „reinigung_zuweisen“ oder für die
Person, die das Foto gemacht hat. Aufbewahrung einstellbar: A `foto_keep_a_monate` (Standard 12) nach Abschluss,
B `foto_keep_b_tage` (Standard 30).
"""

from __future__ import annotations

import logging
import re
import uuid
from datetime import timedelta
from pathlib import Path
from typing import Any, Callable

from homeassistant.core import HomeAssistant
from homeassistant.helpers.event import async_track_time_interval
from homeassistant.helpers.storage import Store
from homeassistant.util import dt as dt_util

from .analytics import _guest_keys
from .const import DOMAIN

_LOGGER = logging.getLogger(__name__)

CONF_A = "foto_auffaelligkeiten"
CONF_B = "foto_reinigung"
CONF_POINTS = "foto_pruefpunkte"       # {Wohnungs-ID: {"pflicht": bool, "punkte": [{"id", "name", "bild"}]}}
CONF_KEEP_A = "foto_keep_a_monate"
CONF_KEEP_B = "foto_keep_b_tage"
CONF_AI = "foto_ki"
# v1.23.0b1 (#5): „Verbrauchsmaterial leer“ melden – Schalter (Standard aus) und Liste der Materialien
CONF_SUPPLY = "verbrauch_melden"
CONF_SUPPLY_LIST = "verbrauch_liste"
SUPPLY_DEFAULT = ["Toilettenpapier", "Spülmittel", "Müllbeutel", "Kaffee", "Seife", "Spülmaschinentabs"]
SUPPLY_MAX = 30
SUPPLY_KEEP = timedelta(days=30)
KATEGORIEN = {"schaden": "Schaden", "verschmutzung": "Starke Verschmutzung", "fehlt": "Fehlt / Diebstahl",
              "defekt": "Defekt", "sonstiges": "Sonstiges"}
IMG_TYPES = {"image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp"}
IMG_MAX = 8 * 1024 * 1024
IMG_RE = re.compile(r"[0-9a-f]{32}\.(jpg|png|webp)")
MAX_FOTOS = 10
MAX_TEXT = 1000
CLEAN_EVERY = timedelta(hours=6)


def validate_points(value: Any) -> dict[str, dict[str, Any]]:
    """Prüfpunkte je Wohnung prüfen (für settings.py)."""
    if not isinstance(value, dict):
        raise ValueError("invalid")
    out: dict[str, dict[str, Any]] = {}
    for apt, cfg in value.items():
        if not isinstance(cfg, dict):
            raise ValueError("invalid")
        points = []
        for p in (cfg.get("punkte") or [])[:30]:
            name = " ".join(str((p or {}).get("name") or "").split())[:80]
            if not name:
                continue
            bild = str((p or {}).get("bild") or "")
            points.append({"id": str((p or {}).get("id") or uuid.uuid4().hex[:8])[:16], "name": name,
                           **({"bild": bild} if IMG_RE.fullmatch(bild) else {}),
                           # v1.23.0b1 (#5): Punkt ohne Foto – wird nur abgehakt
                           **({"foto": False} if (p or {}).get("foto") is False else {})})
        out[str(apt)] = {"pflicht": bool(cfg.get("pflicht")), "punkte": points}
    return out


def validate_supplies(value: Any) -> list[str]:
    """v1.23.0b1: Liste der Verbrauchsmaterialien (Namen, ohne Dubletten)."""
    if not isinstance(value, list):
        raise ValueError("invalid")
    out: list[str] = []
    for v in value:
        name = " ".join(str(v or "").split())[:60]
        if name and name.lower() not in {o.lower() for o in out}:
            out.append(name)
    return out[:SUPPLY_MAX]


def image_ok(data: bytes, content_type: str) -> str:
    ext = IMG_TYPES.get(content_type)
    sig = data[:12]
    if not ext or not data or len(data) > IMG_MAX or not (
            sig.startswith(b"\xff\xd8\xff") or sig.startswith(b"\x89PNG") or (sig[:4] == b"RIFF" and sig[8:12] == b"WEBP")):
        raise ValueError("invalid_image")
    return ext


class PhotoDocs:
    def __init__(self, hass: HomeAssistant, coordinator: Any) -> None:
        self.hass = hass
        self.c = coordinator
        self.entry_id = coordinator.config_entry.entry_id
        self.store: Store = Store(hass, 1, f"{DOMAIN}_fotos_{self.entry_id}")
        self.data: dict[str, Any] = {"meldungen": {}, "reinigung": {}, "gaeste": {}, "besitzer": {}, "ki": [],
                                 "material": {}}
        self._unsubs: list[Callable[[], None]] = []

    @property
    def opts(self) -> dict[str, Any]:
        return dict(self.c.config_entry.options)

    @property
    def on_a(self) -> bool:
        return bool(self.opts.get(CONF_A))

    @property
    def on_b(self) -> bool:
        return bool(self.opts.get(CONF_B))

    @property
    def on_supply(self) -> bool:
        return bool(self.opts.get(CONF_SUPPLY))

    def supplies(self) -> list[str]:
        v = self.opts.get(CONF_SUPPLY_LIST)
        return list(v) if isinstance(v, list) and v else list(SUPPLY_DEFAULT)

    def dir(self) -> Path:
        return Path(self.hass.config.path("smoobu_fotos", self.entry_id))

    async def path(self, name: str) -> Path | None:
        if not IMG_RE.fullmatch(name or ""):
            return None
        p = self.dir() / name
        return p if await self.hass.async_add_executor_job(p.is_file) else None

    async def async_setup(self) -> None:
        stored = await self.store.async_load() or {}
        self.data.update({k: stored.get(k, v) for k, v in self.data.items()})
        self._unsubs.append(async_track_time_interval(self.hass, self._cleanup, CLEAN_EVERY))

    async def async_unload(self) -> None:
        for u in self._unsubs:
            u()
        self._unsubs.clear()

    async def _save(self) -> None:
        await self.store.async_save(self.data)

    # --- Fotos ------------------------------------------------------------
    async def save_image(self, data: bytes, content_type: str, user_id: str | None) -> str:
        name = uuid.uuid4().hex + image_ok(data, content_type)

        def write() -> None:
            self.dir().mkdir(parents=True, exist_ok=True)
            (self.dir() / name).write_bytes(data)

        await self.hass.async_add_executor_job(write)
        self.data["besitzer"][name] = {"user": user_id, "zeit": dt_util.now().isoformat(timespec="seconds")}
        await self._save()
        return name

    def may_view(self, name: str, user: Any, rights: set[str]) -> bool:
        if "reinigung_zuweisen" in rights or "einstellungen" in rights:
            return True
        return bool(user) and (self.data["besitzer"].get(name) or {}).get("user") == getattr(user, "id", None)

    async def read(self, name: str) -> tuple[bytes, str] | None:
        p = await self.path(name)
        if p is None:
            return None
        data = await self.hass.async_add_executor_job(p.read_bytes)
        return data, {".jpg": "image/jpeg", ".png": "image/png", ".webp": "image/webp"}[p.suffix]

    async def _own(self, names: list[str], user: Any) -> list[str]:
        """Nur eigene, existierende Fotos verknüpfen (nicht fremde Dateinamen „ausleihen“)."""
        uid = getattr(user, "id", None)
        own = [n for n in dict.fromkeys(names) if (self.data["besitzer"].get(n) or {}).get("user") == uid]
        return [n for n in own if await self.path(n)][:MAX_FOTOS]

    # --- A: Auffälligkeiten ----------------------------------------------
    def _cleaning(self, key: str) -> dict[str, Any] | None:
        bid = int(str(key).split(":")[0])
        return next((r for r in self.c.records_all() if r["id"] == bid), None)

    async def report(self, key: str, kategorie: str, text: str, fotos: list[str], user: Any) -> dict[str, Any]:
        if not self.on_a:
            raise ValueError("disabled")
        if kategorie not in KATEGORIEN:
            raise ValueError("invalid_category")
        r = self._cleaning(key)
        if r is None:
            raise ValueError("not_found")
        m = {"id": uuid.uuid4().hex[:10], "reinigung": key, "buchung_id": r["id"], "wohnung_id": r.get("wohnung_id"),
             "kategorie": kategorie, "text": str(text or "").strip()[:MAX_TEXT], "fotos": await self._own(fotos, user),
             "von": getattr(user, "name", None), "von_id": getattr(user, "id", None),
             "zeit": dt_util.now().isoformat(timespec="minutes"), "status": "neu"}
        self.data["meldungen"][m["id"]] = m
        await self._save()
        n = getattr(self.c, "notifier", None)
        if n:
            await n.send("reinigung", f"📸 {KATEGORIEN[kategorie]} gemeldet",
                         f"{r.get('wohnung') or ''}, Abreise {r.get('abreise')}: {m['text'][:150] or '(ohne Text)'} "
                         f"({len(m['fotos'])} Foto(s)) – bitte prüfen und freigeben.", {"tag": f"smoobu_foto_{m['id']}", "group": "smoobu_fotos"})
        if self.opts.get(CONF_AI) and m["fotos"]:
            self.hass.async_create_task(self._ai_report(m["id"]))
        self.c.async_update_listeners()
        return m

    async def decide(self, mid: str, action: str, user: Any, note: str | None = None) -> dict[str, Any]:
        """freigeben → interne Smoobu-Nachricht + Gast-Vermerk; verwerfen; erledigt (Fall abgeschlossen)."""
        m = self.data["meldungen"].get(mid)
        if m is None:
            raise ValueError("not_found")
        if action not in ("freigeben", "verwerfen", "erledigt"):
            raise ValueError("invalid_action")
        if action == "freigeben" and m["status"] != "neu":
            raise ValueError("already_decided")
        text = str(note).strip()[:MAX_TEXT] if note else m["text"]
        if action == "freigeben":
            r = next((x for x in self.c.records_all() if x["id"] == m["buchung_id"]), None)
            msg = (f"[Reinigung] {KATEGORIEN[m['kategorie']]} festgestellt am {m['zeit'][:10]} (gemeldet von "
                   f"{m.get('von') or 'Reinigung'}): {text or '–'}. {len(m['fotos'])} Foto(s) in Home Assistant.")
            try:
                await self.c.client.send_message(m["buchung_id"], msg, internal=True)
                m["smoobu_notiz"] = True
            except Exception as err:  # noqa: BLE001
                m["smoobu_notiz"] = False
                _LOGGER.warning("Fotodoku: interne Notiz an Buchung %s nicht gesendet: %s", m["buchung_id"], err)
            if r is not None and not r.get("blockiert"):
                keys = _guest_keys(r)
                pid = next((k for k, g in self.data["gaeste"].items() if keys & set(g.get("merkmale") or [])), None) \
                    or uuid.uuid4().hex[:10]
                g = self.data["gaeste"].setdefault(pid, {"merkmale": [], "eintraege": []})
                g["merkmale"] = sorted(set(g["merkmale"]) | keys)
                g["eintraege"].append({"meldung": mid, "datum": m["zeit"][:10], "kategorie": m["kategorie"], "text": text,
                                       "buchung_id": m["buchung_id"]})
        m.update({"status": {"freigeben": "freigegeben", "verwerfen": "verworfen", "erledigt": "erledigt"}[action],
                  "entschieden_von": getattr(user, "name", None), "entschieden": dt_util.now().isoformat(timespec="minutes"),
                  **({"text_freigabe": text} if action == "freigeben" else {})})
        await self._save()
        self.c.async_update_listeners()
        return m

    async def delete_report(self, mid: str) -> None:
        """v1.22.2: verworfene Meldung samt Fotos sofort löschen (z. B. Test). Nur „verworfen“ – freigegebene
        Meldungen haben einen Vermerk beim Gast und eine Notiz in Smoobu und bleiben nachvollziehbar."""
        m = self.data["meldungen"].get(mid)
        if m is None:
            raise ValueError("not_found")
        if m["status"] != "verworfen":
            raise ValueError("only_discarded")
        self.data["meldungen"].pop(mid)
        used = {n for x in self.data["meldungen"].values() for n in x["fotos"]} | \
               {n for d in self.data["reinigung"].values() for v in (d.get("fotos") or {}).values() for n in v}
        drop = {n for n in m["fotos"] if n not in used}
        for name in drop:
            self.data["besitzer"].pop(name, None)

        def unlink() -> None:
            for name in drop:
                p = self.dir() / name
                if IMG_RE.fullmatch(name) and p.is_file():
                    p.unlink(missing_ok=True)

        await self.hass.async_add_executor_job(unlink)
        await self._save()
        self.c.async_update_listeners()

    def guest_notes(self, record: dict[str, Any]) -> list[dict[str, Any]]:
        keys = _guest_keys(record)
        out = []
        for g in self.data["gaeste"].values():
            if keys & set(g.get("merkmale") or []):
                out += [e for e in g["eintraege"] if e.get("buchung_id") != record.get("id")]
        return sorted(out, key=lambda e: e["datum"], reverse=True)

    def open_reports(self) -> list[dict[str, Any]]:
        return sorted((m for m in self.data["meldungen"].values() if m["status"] == "neu"), key=lambda m: m["zeit"])

    def for_booking(self, booking_id: int) -> list[dict[str, Any]]:
        return sorted((m for m in self.data["meldungen"].values() if m["buchung_id"] == booking_id), key=lambda m: m["zeit"])

    # --- B: Reinigungs-Dokumentation ---------------------------------------
    def points(self, apt: Any) -> dict[str, Any]:
        cfg = (self.opts.get(CONF_POINTS) or {}).get(str(apt)) or {}
        return {"pflicht": bool(cfg.get("pflicht")), "punkte": list(cfg.get("punkte") or [])}

    def cleaning_docs(self, key: str) -> dict[str, list[str]]:
        return dict((self.data["reinigung"].get(key) or {}).get("fotos") or {})

    def missing(self, key: str, apt: Any) -> list[str]:
        """Pflicht-Prüfpunkte ohne Foto (leer = alles da oder keine Pflicht/aus)."""
        if not self.on_b:
            return []
        cfg = self.points(apt)
        if not cfg["pflicht"]:
            return []
        have, ticks = self.cleaning_docs(key), self.cleaning_ticks(key)
        return [p["name"] for p in cfg["punkte"] if not (ticks.get(p["id"]) if p.get("foto") is False else have.get(p["id"]))]

    def cleaning_ticks(self, key: str) -> dict[str, Any]:
        """v1.23.0b1: abgehakte Prüfpunkte ohne Foto {Punkt-ID: {zeit, von}}."""
        return dict((self.data["reinigung"].get(key) or {}).get("haken") or {})

    async def tick(self, key: str, point_id: str, done: bool, user: Any) -> dict[str, Any]:
        """v1.23.0b1 (#5): Prüfpunkt ohne Foto abhaken bzw. Haken entfernen."""
        if not self.on_b:
            raise ValueError("disabled")
        r = self._cleaning(key)
        if r is None:
            raise ValueError("not_found")
        if point_id not in {p["id"] for p in self.points(r.get("wohnung_id"))["punkte"] if p.get("foto") is False}:
            raise ValueError("unknown_point")
        doc = self.data["reinigung"].setdefault(key, {"fotos": {}, "zeit": None, "wohnung_id": r.get("wohnung_id")})
        haken = doc.setdefault("haken", {})
        if done:
            haken[point_id] = {"zeit": dt_util.now().isoformat(timespec="minutes"), "von": getattr(user, "name", None)}
        else:
            haken.pop(point_id, None)
        doc["zeit"] = dt_util.now().isoformat(timespec="minutes")
        await self._save()
        return haken

    # --- Verbrauchsmaterial (v1.23.0b1, #5) ----------------------------------
    async def report_supplies(self, key: str, names: list[str], text: str, user: Any) -> list[dict[str, Any]]:
        """„Leer“ melden – je Material und Wohnung höchstens eine offene Aufgabe (erneute Meldung aktualisiert sie)."""
        if not self.on_supply:
            raise ValueError("disabled")
        r = self._cleaning(key)
        if r is None:
            raise ValueError("not_found")
        allowed = {s.lower(): s for s in self.supplies()}
        picked = [allowed[n.lower()] for n in names if n.lower() in allowed]
        if not picked:
            raise ValueError("unknown_supply")
        now = dt_util.now().isoformat(timespec="minutes")
        apt, out = r.get("wohnung_id"), []
        for name in picked:
            m = next((x for x in self.data["material"].values()
                      if x["status"] == "offen" and x["wohnung_id"] == apt and x["name"] == name), None)
            if m is None:
                mid = uuid.uuid4().hex[:10]
                m = self.data["material"][mid] = {"id": mid, "name": name, "wohnung_id": apt, "status": "offen"}
            m.update({"reinigung": key, "text": " ".join(str(text or "").split())[:200], "zeit": now,
                      "von": getattr(user, "name", None), "von_id": getattr(user, "id", None)})
            out.append(m)
        await self._save()
        return out

    def open_supplies(self) -> list[dict[str, Any]]:
        return sorted((m for m in self.data["material"].values() if m["status"] == "offen"), key=lambda m: m["zeit"])

    async def supply_done(self, mid: str, user: Any) -> dict[str, Any]:
        m = self.data["material"].get(mid)
        if m is None:
            raise ValueError("not_found")
        m.update({"status": "erledigt", "erledigt": dt_util.now().isoformat(timespec="minutes"),
                  "erledigt_von": getattr(user, "name", None)})
        await self._save()
        return m

    async def add_cleaning_photos(self, key: str, point_id: str, fotos: list[str], user: Any) -> dict[str, list[str]]:
        if not self.on_b:
            raise ValueError("disabled")
        r = self._cleaning(key)
        if r is None:
            raise ValueError("not_found")
        if point_id not in {p["id"] for p in self.points(r.get("wohnung_id"))["punkte"]}:
            raise ValueError("unknown_point")
        own = await self._own(fotos, user)
        doc = self.data["reinigung"].setdefault(key, {"fotos": {}, "zeit": None, "wohnung_id": r.get("wohnung_id")})
        doc["fotos"][point_id] = [*doc["fotos"].get(point_id, []), *own][-MAX_FOTOS:]
        doc["zeit"] = dt_util.now().isoformat(timespec="minutes")
        await self._save()
        return doc["fotos"]

    async def on_done(self, key: str, apt: Any) -> None:
        """Nach „Erledigt“: optional KI-Vergleich mit den Referenzfotos (im Hintergrund)."""
        if self.on_b and self.opts.get(CONF_AI) and self.cleaning_docs(key):
            self.hass.async_create_task(self._ai_cleaning(key, apt))

    # --- KI (optional) ------------------------------------------------------
    def _media(self, name: str) -> dict[str, str]:
        return {"media_content_id": f"media-source://{DOMAIN}/{self.entry_id}/foto/{name}"}

    async def _ai_report(self, mid: str) -> None:
        a = getattr(self.c, "assistant", None)
        m = self.data["meldungen"].get(mid)
        if a is None or m is None:
            return
        try:
            res = await a._ai(
                f"Fotos aus einer Ferienwohnung nach der Abreise der Gäste. Gemeldet: {KATEGORIEN[m['kategorie']]}. "
                f"Notiz der Reinigungskraft: {m['text'] or '(keine)'}. Beschreibe sachlich in 1–3 Sätzen, was zu sehen "
                "ist, schätze die Schwere (gering/mittel/hoch) und ob ein Nachweis gegenüber Gast oder Portal sinnvoll "
                "ist. Keine Vermutungen über Personen.",
                {"einschaetzung": {"description": "1–3 Sätze", "required": True, "selector": {"text": {"multiline": True}}},
                 "schwere": {"description": "gering, mittel oder hoch", "required": True, "selector": {"text": None}}},
                "smoobu_foto_meldung", attachments=[self._media(n) for n in m["fotos"][:4]])
        except Exception as err:  # noqa: BLE001
            _LOGGER.info("Fotodoku: KI-Einschätzung nicht möglich: %s", err)
            return
        m["ki"] = {"text": str(res.get("einschaetzung") or "")[:600], "schwere": str(res.get("schwere") or "")[:20]}
        self.data["ki"].append({"zeit": dt_util.now().isoformat(timespec="minutes"), "art": "meldung", "fotos": len(m["fotos"][:4])})
        await self._save()
        self.c.async_update_listeners()

    async def _ai_cleaning(self, key: str, apt: Any) -> None:
        a = getattr(self.c, "assistant", None)
        if a is None:
            return
        doc = self.data["reinigung"].get(key) or {}
        findings = []
        used = 0
        for p in self.points(apt)["punkte"]:
            shots = (doc.get("fotos") or {}).get(p["id"]) or []
            if not shots or not p.get("bild"):
                continue
            try:
                res = await a._ai(
                    f"Prüfpunkt „{p['name']}“ einer Ferienwohnungs-Reinigung. Das ERSTE Bild ist die Referenz (so soll es "
                    "aussehen), die weiteren sind nach der Reinigung. Ist der Zustand in Ordnung? Antworte knapp.",
                    {"ok": {"description": "true, wenn in Ordnung", "required": True, "selector": {"boolean": None}},
                     "hinweis": {"description": "was abweicht (sonst leer)", "required": False, "selector": {"text": None}}},
                    "smoobu_foto_reinigung", attachments=[self._media(p["bild"]), *[self._media(n) for n in shots[:2]]])
            except Exception as err:  # noqa: BLE001
                _LOGGER.info("Fotodoku: KI-Vergleich nicht möglich: %s", err)
                return
            used += 1 + len(shots[:2])
            if not res.get("ok"):
                findings.append({"punkt": p["name"], "hinweis": str(res.get("hinweis") or "")[:300]})
        doc["ki"] = {"zeit": dt_util.now().isoformat(timespec="minutes"), "auffaellig": findings, "status": "offen" if findings else "ok"}
        self.data["ki"].append({"zeit": doc["ki"]["zeit"], "art": "reinigung", "fotos": used})
        self.data["ki"] = self.data["ki"][-200:]
        await self._save()
        if findings:
            n = getattr(self.c, "notifier", None)
            if n:
                await n.send("reinigung", "🧹 KI: Reinigung prüfen",
                             "; ".join(f"{f['punkt']}: {f['hinweis']}" for f in findings)[:300], {"tag": f"smoobu_foto_ki_{key}"})
        self.c.async_update_listeners()

    def ai_findings(self) -> list[dict[str, Any]]:
        out = []
        for key, doc in self.data["reinigung"].items():
            ki = doc.get("ki") or {}
            if ki.get("status") == "offen":
                out.append({"reinigung": key, "wohnung_id": doc.get("wohnung_id"), "zeit": ki["zeit"], "auffaellig": ki["auffaellig"]})
        return out

    async def ai_finding_done(self, key: str) -> None:
        doc = self.data["reinigung"].get(key) or {}
        if doc.get("ki"):
            doc["ki"]["status"] = "erledigt"
            await self._save()
            self.c.async_update_listeners()

    # --- Aufräumen ----------------------------------------------------------
    async def _cleanup(self, _now: Any = None) -> None:
        o = self.opts
        now = dt_util.now()
        keep_a = now - timedelta(days=30 * int(o.get(CONF_KEEP_A, 12)))
        keep_b = now - timedelta(days=int(o.get(CONF_KEEP_B, 30)))
        drop: set[str] = set()
        for mid, m in list(self.data["meldungen"].items()):
            done = m.get("entschieden") if m["status"] in ("erledigt", "verworfen") else None
            if done and dt_util.parse_datetime(done) and dt_util.parse_datetime(done) < keep_a:
                drop |= set(m["fotos"])
                self.data["meldungen"].pop(mid)
        for key, doc in list(self.data["reinigung"].items()):
            t = dt_util.parse_datetime(doc.get("zeit") or "")
            if t and t < keep_b:
                drop |= {n for v in (doc.get("fotos") or {}).values() for n in v}
                self.data["reinigung"].pop(key)
        # v1.23.0b1: erledigte Material-Meldungen nach 30 Tagen entfernen
        old_m = [mid for mid, m in self.data["material"].items() if m["status"] == "erledigt"
                 and (t := dt_util.parse_datetime(m.get("erledigt") or "")) and t < now - SUPPLY_KEEP]
        for mid in old_m:
            self.data["material"].pop(mid)
        # Fotos ohne Verwendung (Upload abgebrochen) nach 2 Tagen; Referenzfotos der Prüfpunkte bleiben
        refs = {p.get("bild") for cfg in (o.get(CONF_POINTS) or {}).values() for p in cfg.get("punkte") or []}
        used = {n for m in self.data["meldungen"].values() for n in m["fotos"]} | \
               {n for d in self.data["reinigung"].values() for v in (d.get("fotos") or {}).values() for n in v} | refs
        cutoff = (now - timedelta(days=2)).isoformat()
        for name, info in list(self.data["besitzer"].items()):
            if name not in used and (info.get("zeit") or "") < cutoff:
                drop.add(name)
        drop -= refs
        for name in drop:
            self.data["besitzer"].pop(name, None)

        def unlink() -> None:
            for name in drop:
                p = self.dir() / name
                if IMG_RE.fullmatch(name) and p.is_file():
                    p.unlink(missing_ok=True)

        if drop:
            await self.hass.async_add_executor_job(unlink)
        if drop or old_m:
            await self._save()


# --- HTTP: Upload und Anzeige -------------------------------------------------------------------------------------
from aiohttp import web  # noqa: E402
from homeassistant.components.http import HomeAssistantView  # noqa: E402


def _docs(hass: HomeAssistant, entry_id: str) -> tuple[Any, Any]:
    entry = hass.config_entries.async_get_entry(entry_id)
    if entry is None or entry.domain != DOMAIN or not getattr(entry, "runtime_data", None):
        return None, None
    return entry, getattr(entry.runtime_data, "fotos", None)


class PhotoUploadView(HomeAssistantView):
    """Foto hochladen (angemeldet; Recht „reinigung“, „reinigung_zuweisen“ oder „einstellungen“ für Referenzfotos)."""

    url = "/api/smoobu/foto/{entry_id}"
    name = "api:smoobu:foto_upload"
    requires_auth = True

    async def post(self, request: web.Request, entry_id: str) -> web.Response:
        from . import rechte  # noqa: PLC0415

        hass: HomeAssistant = request.app["hass"]
        user = request["hass_user"]
        entry, docs = _docs(hass, entry_id)
        if docs is None:
            return self.json_message("not_found", 404)
        rights = rechte.rights_of(user, entry.options)
        if not rights & {"reinigung", "reinigung_zuweisen", "einstellungen"}:
            return self.json_message("unauthorized", 403)
        try:
            reader = await request.multipart()
            field = await reader.next()
        except (AssertionError, ValueError):
            return self.json_message("no_file", 400)
        if field is None:
            return self.json_message("no_file", 400)
        data = await field.read(decode=False)
        try:
            name = await docs.save_image(bytes(data), field.headers.get("Content-Type", ""), user.id)
        except ValueError:
            return self.json_message("invalid_image", 400)
        return self.json({"foto": name})


class PhotoView(HomeAssistantView):
    """Foto anzeigen – Recht „reinigung_zuweisen“/„einstellungen“ oder eigenes Foto (signierter Pfad im Frontend)."""

    url = "/api/smoobu/foto/{entry_id}/{name}"
    name = "api:smoobu:foto"
    requires_auth = True

    async def get(self, request: web.Request, entry_id: str, name: str) -> web.Response:
        from . import rechte  # noqa: PLC0415

        hass: HomeAssistant = request.app["hass"]
        entry, docs = _docs(hass, entry_id)
        if docs is None:
            return web.Response(status=404)
        user = request["hass_user"]
        if not docs.may_view(name, user, rechte.rights_of(user, entry.options)):
            return web.Response(status=403)
        img = await docs.read(name)
        if not img:
            return web.Response(status=404)
        return web.Response(body=img[0], content_type=img[1], headers={"Cache-Control": "private, max-age=3600"})
