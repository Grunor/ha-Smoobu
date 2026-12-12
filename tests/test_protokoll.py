"""v1.22.0b7: Fehlerprotokoll und „nächster Lauf“."""

import logging
from datetime import datetime, timezone

from custom_components.smoobu import protokoll
from custom_components.smoobu.assistant import next_weekly_run

NOW = datetime(2026, 12, 12, 19, 0, tzinfo=timezone.utc)  # Samstag


def _rec(name, msg, args=(), level=logging.WARNING, exc=None):
    return logging.LogRecord(name, level, __file__, 1, msg, args, exc)


def test_nur_vorlage_ohne_daten():
    e = protokoll.entry_of(_rec("custom_components.smoobu.lexware", "Rechnung für %s fehlt", ("Max Muster",)), NOW.isoformat())
    assert e["modul"] == "lexware" and e["text"] == "Rechnung für %s fehlt" and "Muster" not in str(e)
    assert protokoll.entry_of(_rec("homeassistant.core", "fremd"), NOW.isoformat()) is None


def test_ausnahme_nur_typ():
    try:
        raise ValueError("geheime Daten")
    except ValueError:
        import sys
        exc = sys.exc_info()
    e = protokoll.entry_of(_rec("custom_components.smoobu", "Fehler", exc=exc, level=logging.ERROR), NOW.isoformat())
    assert e["text"] == "Fehler [ValueError]" and "geheim" not in str(e)


def test_zusammenfassen_und_aufraeumen():
    old = {"zeit": "2026-11-01T10:00:00+00:00", "stufe": "warning", "modul": "x", "text": "alt", "anzahl": 1}
    a = {"zeit": NOW.isoformat(), "stufe": "warning", "modul": "x", "text": "t", "anzahl": 1}
    entries = protokoll.merge([old], dict(a), NOW)
    entries = protokoll.merge(entries, dict(a), NOW)
    assert len(entries) == 1 and entries[0]["anzahl"] == 2
    s = protokoll.summary(entries + [{**a, "stufe": "error", "text": "e"}], NOW)
    assert s["anzahl"] == 3 and s["fehler"] == 1


def test_naechster_lauf():
    # Stilprofil: sonntags 03:47, nie gelaufen → morgen (Sonntag)
    assert next_weekly_run(NOW, 6, (3, 47), None, 90).isoformat()[:16] == "2026-12-13T03:47"
    # letzter Lauf 01.12. → frühestens 01.03., nächster Sonntag danach
    assert next_weekly_run(NOW, 6, (3, 47), "2026-12-01T03:47", 90).isoformat()[:16] == "2027-03-07T03:47"
    # Optimierer täglich: letzter Lauf heute 04:37, Quartal → 12.03.
    assert next_weekly_run(NOW, None, (4, 37), "2026-12-12T04:37+01:00", 90).isoformat()[:16] == "2027-03-12T04:37"
    # nie gelaufen, Uhrzeit heute vorbei → morgen
    assert next_weekly_run(NOW, None, (4, 37), None, 90).isoformat()[:16] == "2026-12-13T04:37"
