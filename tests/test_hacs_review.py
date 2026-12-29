"""HACS-Review 12/2026: keine Türcodes, Kontaktdaten oder Zugangsdaten nach außen."""

from homeassistant.components.diagnostics import REDACTED, async_redact_data

from custom_components.smoobu import rechte
from custom_components.smoobu.const import DOMAIN, REDACT_KEYS
from custom_components.smoobu.models import booking_attributes, public_note, parse_time

from .test_smoobu import setup  # noqa: E402,F401  (Fixture)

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


def test_hundehinweis_und_gaeste_app():
    b = {"id": 1, "arrival": "2026-11-13", "departure": "2026-11-16", "notice": "Türcode: 482913 (gültig 13.11. 14:00 – 16.11. 12:00)\n🐕 Mit Hund",
         "guest-app-url": "https://guest.example.com/?t=geheim"}
    a = booking_attributes(b, parse_time("16:00", None), parse_time("11:00", None))
    assert a["hund"] and "ltig" not in a["hund_hinweis"] and "geheim" not in str(a)
    o = async_redact_data({"auto_nachrichten": [{"text": "geheim", "text_en": "geheim"}], "guide_message_en": "geheim"}, REDACT_KEYS)
    assert "geheim" not in str(o)


async def test_speichern_liefert_admins_die_codes(hass, setup, hass_ws_client, hass_read_only_user, hass_read_only_access_token):  # noqa: F811
    """2.0.1: Antwort von settings/set enthält für Admins die statischen Codes, für andere nicht."""
    entry = hass.config_entries.async_entries(DOMAIN)[0]
    hass.config_entries.async_update_entry(entry, options={**entry.options, "user_roles": {hass_read_only_user.id: "verwalter"},
                                                          "door_locks": {"123": {"typ": "kein", "modus": "statisch", "code": "4711"}}})
    await hass.async_block_till_done()
    for token, sichtbar in ((None, True), (hass_read_only_access_token, False)):
        ws = await (hass_ws_client(hass, token) if token else hass_ws_client(hass))
        await ws.send_json({"id": 1, "type": "smoobu/settings/set", "entry_id": entry.entry_id, "changes": {"days_back": 31 if sichtbar else 32}})
        locks = (await ws.receive_json())["result"]["werte"]["door_locks"]["123"]
        assert (locks.get("code") == "4711") is sichtbar
    assert entry.options["door_locks"]["123"]["code"] == "4711"
