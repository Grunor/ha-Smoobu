"""HACS-Review 12/2026: keine Türcodes, Kontaktdaten oder Zugangsdaten nach außen."""

from homeassistant.components.diagnostics import REDACTED, async_redact_data

from custom_components.smoobu import rechte
from custom_components.smoobu.const import REDACT_KEYS
from custom_components.smoobu.models import booking_attributes, public_note, parse_time

NOTE = "Türcode: 482913 (gültig 13.11. 14:00 – 16.11. 12:00)\nKalle Kaffeebohne kommt spät"


def test_notiz_ohne_tuercode():
    assert public_note(NOTE) == "Kalle Kaffeebohne kommt spät"
    assert public_note("Türcode: 482913") is None and public_note(None) is None
    b = {"id": 1, "arrival": "2026-11-13", "departure": "2026-11-16", "notice": NOTE, "email": "k@example.com", "phone": "0123"}
    a = booking_attributes(b, parse_time("16:00", None), parse_time("11:00", None))
    assert "482913" not in str(a) and "k@example.com" not in str(a) and "0123" not in str(a)


def test_karten_ohne_tuercode_auch_mit_gaeste_recht():
    out = rechte.strip({"id": 1, "notiz": NOTE}, frozenset({"gaeste", "finanzen", "belegung_sehen"}))
    assert out == {"id": 1, "notiz": "Kalle Kaffeebohne kommt spät"}


def test_diagnose_optionen_geschwaerzt():
    o = async_redact_data({"lexware_api_key": "geheim", "guide_content": {"123": {"wlan_passwort": "geheim"}},
                           "door_locks": {"123": {"code": "geheim", "naechster_code": "geheim", "modus": "statisch"}},
                           "liste": [{"user_id": "geheim", "nachname": "geheim"}]}, REDACT_KEYS)
    assert "geheim" not in str(o) and o["door_locks"]["123"] == {"code": REDACTED, "naechster_code": REDACTED, "modus": "statisch"}
