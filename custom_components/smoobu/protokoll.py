"""v1.22.0b7: Fehlerprotokoll der Integration (Warnungen/Fehler der letzten 14 Tage).

Hintergrund: Unter Home Assistant OS liegt kein home-assistant.log im config-Ordner – Fehler der Integration sind
nur im Systemprotokoll sichtbar. Dieses Protokoll sammelt Warnungen und Fehler der Integration selbst und zeigt sie
als Diagnose-Sensor („Warnungen (7 Tage)“) und im Diagnose-Download.

Datenschutz: gespeichert werden nur Zeit, Stufe, Modul und die **Textvorlage** der Meldung (record.msg, ohne die
eingesetzten Werte) bzw. bei Ausnahmen nur deren Typ – also keine Gastnamen, Beträge oder IDs. Gleiche Meldungen
werden je Tag zusammengefasst (Anzahl). Speicher: .storage/smoobu_protokoll, höchstens 300 Einträge, 14 Tage.
"""

from __future__ import annotations

import logging
import threading
import traceback
from datetime import timedelta
from typing import Any

from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers.storage import Store
from homeassistant.util import dt as dt_util

from .const import DOMAIN

PACKAGE = __name__.rsplit(".", 1)[0]  # custom_components.smoobu
KEEP_DAYS = 14
MAX_ENTRIES = 300
MAX_TEXT = 200
_KEY = f"{DOMAIN}_protokoll"


def _module(record: logging.LogRecord) -> str | None:
    """Modul der Integration, aus dem die Meldung stammt (oder None, wenn fremd)."""
    if record.name == PACKAGE or record.name.startswith(PACKAGE + "."):
        return record.name[len(PACKAGE) + 1:] or "__init__"
    # Unbehandelte Ausnahmen in Aufgaben der Integration loggt HA unter eigenem Namen
    if record.exc_info and record.exc_info[2] is not None:
        for frame in reversed(traceback.extract_tb(record.exc_info[2])):
            path = frame.filename.replace("\\", "/")
            if "/custom_components/smoobu/" in path:
                return path.rsplit("/", 1)[-1].removesuffix(".py")
    return None


def entry_of(record: logging.LogRecord, now: str) -> dict[str, Any] | None:
    """Eintrag ohne Daten: Vorlage statt fertiger Meldung, bei Ausnahmen nur der Typ."""
    mod = _module(record)
    if mod is None:
        return None
    text = str(record.msg) if isinstance(record.msg, str) else type(record.msg).__name__
    if record.exc_info and record.exc_info[0] is not None:
        text = f"{text} [{record.exc_info[0].__name__}]"
    return {"zeit": now, "stufe": record.levelname.lower(), "modul": mod, "text": text[:MAX_TEXT], "anzahl": 1}


def merge(entries: list[dict[str, Any]], new: dict[str, Any], now: Any) -> list[dict[str, Any]]:
    """Gleiche Meldung am selben Tag zusammenfassen, Alte (> KEEP_DAYS) und Überzähliges verwerfen."""
    day = new["zeit"][:10]
    for e in reversed(entries):
        if e["zeit"][:10] != day:
            break
        if (e["modul"], e["stufe"], e["text"]) == (new["modul"], new["stufe"], new["text"]):
            e["anzahl"] = int(e.get("anzahl") or 1) + 1
            e["zeit"] = new["zeit"]
            entries.remove(e)
            entries.append(e)
            return entries
    entries.append(new)
    cut = (now - timedelta(days=KEEP_DAYS)).isoformat()
    return [e for e in entries if e["zeit"] >= cut][-MAX_ENTRIES:]


def summary(entries: list[dict[str, Any]], now: Any, days: int = 7) -> dict[str, Any]:
    cut = (now - timedelta(days=days)).isoformat()
    recent = [e for e in entries if e["zeit"] >= cut]
    return {
        "anzahl": sum(int(e.get("anzahl") or 1) for e in recent),
        "fehler": sum(int(e.get("anzahl") or 1) for e in recent if e["stufe"] in ("error", "critical")),
        "letzte": list(reversed(recent))[:10],
    }


class _Handler(logging.Handler):
    def __init__(self, proto: Protokoll) -> None:
        super().__init__(logging.WARNING)
        self.proto = proto

    def emit(self, record: logging.LogRecord) -> None:
        try:
            e = entry_of(record, dt_util.now().isoformat(timespec="seconds"))
            if e is not None:
                self.proto.add_threadsafe(e)
        except Exception:  # noqa: BLE001 – Protokoll darf nie selbst stören
            pass


class Protokoll:
    """Einmal je HA-Instanz (hass.data[DOMAIN_protokoll])."""

    def __init__(self, hass: HomeAssistant) -> None:
        self.hass = hass
        self.store: Store = Store(hass, 1, _KEY)
        self.entries: list[dict[str, Any]] = []
        self._lock = threading.Lock()
        self._listeners: list[Any] = []
        self.handler = _Handler(self)
        self.aktiv_seit: str | None = None

    def _data(self) -> dict[str, Any]:
        return {"eintraege": self.entries, "aktiv_seit": self.aktiv_seit}

    async def async_load(self) -> None:
        data = await self.store.async_load() or {}
        with self._lock:
            self.entries = [e for e in data.get("eintraege") or [] if isinstance(e, dict) and "zeit" in e] + self.entries
        logging.getLogger().addHandler(self.handler)  # root: fängt auch unbehandelte Ausnahmen der Integration
        # v1.22.3: Start vermerken und Datei sofort anlegen – so ist „0 Warnungen“ von „Protokoll läuft nicht“ unterscheidbar.
        self.aktiv_seit = dt_util.now().isoformat(timespec="seconds")
        self.store.async_delay_save(self._data, 5)

    def async_stop(self) -> None:
        logging.getLogger().removeHandler(self.handler)

    def add_threadsafe(self, e: dict[str, Any]) -> None:
        if self.hass.loop.is_closed():
            return
        self.hass.loop.call_soon_threadsafe(self._add, e)

    @callback
    def _add(self, e: dict[str, Any]) -> None:
        with self._lock:
            self.entries = merge(self.entries, e, dt_util.now())
        self.store.async_delay_save(self._data, 30)
        for cb in list(self._listeners):
            cb()

    @callback
    def async_listen(self, cb: Any) -> Any:
        self._listeners.append(cb)
        return lambda: self._listeners.remove(cb) if cb in self._listeners else None

    def summary(self, days: int = 7) -> dict[str, Any]:
        with self._lock:
            return {**summary(list(self.entries), dt_util.now(), days), "aktiv_seit": self.aktiv_seit}


async def async_setup(hass: HomeAssistant) -> Protokoll:
    if (p := hass.data.get(_KEY)) is not None:
        return p
    p = hass.data[_KEY] = Protokoll(hass)
    await p.async_load()
    return p


def get(hass: HomeAssistant) -> Protokoll | None:
    return hass.data.get(_KEY)
