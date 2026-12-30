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


def test_codes_in_nachrichten_unkenntlich():
    from custom_components.smoobu.tuercode import mask_codes

    msgs = [{"id": 2027, "message": "<p>Code: <b>2027</b>, Anreise 03.02.2027</p>", "createdAt": "2027-02-03 10:00"}, {"message": "Ab12 und AB123"}]
    out = mask_codes(msgs, {"2027", "ab12"})
    assert out[0] == {"id": 2027, "message": "<p>Code: <b>••••</b>, Anreise 03.02.2027</p>", "createdAt": "2027-02-03 10:00"}
    assert out[1]["message"] == "•••• und AB123" and mask_codes(msgs, set()) == msgs


def test_eingesetzter_code_immer_unkenntlich():
    """HACS-Review Runde 3: Zeichen direkt am Platzhalter heben die Unkenntlichmachung nicht auf."""
    from custom_components.smoobu import nachrichten_auto as na
    from custom_components.smoobu.models import strip_html
    from custom_components.smoobu.tuercode import fill, mask_codes

    around = ("", "x", "1", "1.", "03.02.", "-", "-02-03", "_", "ä", "<b></b>", "x<b></b>", "&#120;", "\u200b", "\n", "{{ turcode }}")
    for code in ("482913", "2027", "ab12"):
        for a in around:
            for b in around:
                for sent in (fill(f"{a}{{{{ turcode }}}}{b}", code), na.render(f"{a}{{tuercode}}{b}", {}, None, code)):
                    assert code in sent
                    for shown in (sent, strip_html(sent)):
                        assert code not in mask_codes(shown, {code}), (a, b, code)
    assert fill("Code: {{ turcode }}, bis bald ({{ turcode }}).", "4829") == "Code: 4829, bis bald (4829)."
    # schon gesendete Nachrichten; Datumsangaben bleiben lesbar
    assert mask_codes("x482913 1.482913 482913-02-03", {"482913"}) == "x•••• 1.•••• ••••-02-03"
    assert mask_codes("12345 1234567", {"482913"}) == "12345 1234567"  # andere Längen bleiben
    assert mask_codes("03.02.2027 / 2027-02-03 / x2027", {"2027"}) == "03.02.2027 / 2027-02-03 / x••••"


def test_fehlertext_im_buchungsdialog_escaped():
    from pathlib import Path

    js = (Path(__file__).parents[1] / "custom_components/smoobu/www/smoobu-cards.js").read_text(encoding="utf-8")
    assert "last.gruende.map((g) => esc(t(NEW_WHY[g] || g)))" in js and "=> t(NEW_WHY" not in js


def test_api_key_als_passwortfeld():
    from custom_components.smoobu.config_flow import CREDENTIALS_SCHEMA

    assert all(sel.config["type"] == "password" for sel in CREDENTIALS_SCHEMA.schema.values())


async def test_codes_fuer_nicht_admins(hass, setup, aioclient_mock, hass_ws_client, hass_admin_user,  # noqa: F811
                                       hass_read_only_user, hass_read_only_access_token):
    """HACS-Review Runde 2: Aktionen, Buchungsdetails, Suche und Einstellungen verraten der Rolle „betrieb“ keinen Code."""
    import re

    from homeassistant.core import Context

    from .test_smoobu import BASE

    entry = hass.config_entries.async_entries(DOMAIN)[0]
    aioclient_mock.put(re.compile(rf"{BASE}/api/reservations/.*"), json={})
    hass.config_entries.async_update_entry(entry, options={**entry.options, "user_roles": {hass_read_only_user.id: "betrieb"},
                                                          "door_code_enabled": True, "door_code_staff": True,
                                                          "door_code_staff_codes": {"putz-1": "735194"},
                                                          "door_locks": {"123": {"typ": "kein", "modus": "statisch", "code": "4711"}}})
    await hass.async_block_till_done()
    c = entry.runtime_data
    await c.doorcodes.async_sync()
    note = "Türcode: 4711 (gültig 13.11. 14:00 – 16.11. 12:00)\nGast mag Tee"
    next(r for r in c.records_all() if r["id"] == 1)["notiz"] = note

    async def reservation(*_a, **_k):
        return {"id": 1, "notice": note}

    async def reservations(*_a, **_k):
        return [{"id": 1, "notice": note}]

    async def messages(*_a, **_k):
        return [{"id": 5, "type": 2, "message": "Euer Code: 4711"}]

    c.client.get_reservation, c.client.get_reservations, c.client.get_messages = reservation, reservations, messages
    c.assistant.data["beispiele"].append({"id": "x", "gast": "Code?", "antwort": "Euer Code: 4711"})
    for user, admin in ((hass_admin_user, True), (hass_read_only_user, False)):
        async def call(name, data, user=user):
            return await hass.services.async_call(DOMAIN, name, data, blocking=True, return_response=True, context=Context(user_id=user.id))

        assert "4711" not in str(await call("get_reservation", {"reservation_id": 1}))
        got = await call("get_reservations", {})
        assert "4711" not in str(got) and "Gast mag Tee" in str(got)
        assert ("4711" in str(await call("get_messages", {"reservation_id": 1}))) is admin
        ws = await (hass_ws_client(hass) if admin else hass_ws_client(hass, hass_read_only_access_token))
        n = 0

        async def ask(typ, ws=ws, **data):
            nonlocal n
            n += 1
            await ws.send_json({"id": n, "type": f"smoobu/{typ}", **data})
            return await ws.receive_json()

        assert ("4711" in str(await ask("booking", reservation_id=1))) is admin
        assert ("4711" in str(await ask("assistant/state"))) is admin
        for q, hits in (("4711", 0), ("471", 0), ("mag tee", 1)):
            assert (await ask("bookings", search=q))["result"]["anzahl"] == hits, q
        if admin:
            assert (await ask("settings/get"))["result"]["werte"]["door_code_staff_codes"] == {"putz-1": "735194"}


async def test_personencodes_nur_durch_admins(hass, setup, hass_admin_user, hass_read_only_user):  # noqa: F811
    from custom_components.smoobu import settings

    entry = hass.config_entries.async_entries(DOMAIN)[0]
    for change in ({"door_code_staff": True}, {"door_code_staff_codes": {"putz-1": "735194"}}):
        key = next(iter(change))
        assert settings.validate(hass, entry, change, hass_read_only_user)[1] == {key: "admin_only"}
        assert not settings.validate(hass, entry, change, hass_admin_user)[1]
    for bad in ({"a": "12"}, {"a": "abcd"}, {"a": "735194", "b": "735194"}):
        assert settings.validate(hass, entry, {"door_code_staff_codes": bad}, hass_admin_user)[1] == {"door_code_staff_codes": "invalid_staff_code"}
    assert settings.public({"door_code_staff_codes": {"a": "735194"}, "door_locks": {}}, hass_read_only_user)["door_code_staff_codes"] == {}


async def test_zuweisung_durch_admin_merken(hass, setup, hass_admin_user, hass_read_only_user):  # noqa: F811
    """Selbst übernommene Reinigungen schalten keinen Türcode frei, von Admins zugewiesene schon."""
    entry = hass.config_entries.async_entries(DOMAIN)[0]
    hass.config_entries.async_update_entry(entry, options={**entry.options, "user_roles": {hass_read_only_user.id: "betrieb"}})
    await hass.async_block_till_done()
    board = entry.runtime_data.cleaning
    from homeassistant.util import dt as dt_util

    await board._load()
    key = next(x["key"] for x in board._build(dt_util.now().date()))
    me = hass_read_only_user

    async def flag(action, user, target=None):
        await board.async_set(key, action, user, target)
        return (await board._load())[key].get("zugewiesen_admin")

    assert not await flag("uebernehmen", me)
    assert await flag("zuweisen", hass_admin_user, me.id) is True
    assert await flag("uebernehmen", me) is True  # schon vom Admin zugewiesen → bleibt
    assert not await flag("abgeben", me)
    assert not await flag("zuweisen", me, me.id)  # Betrieb darf zuweisen, aber ohne Code
    assert await flag("zuweisen", hass_admin_user, me.id) is True


def test_maskierung_verraet_keine_codes():
    """HACS-Review Runde 4: Das Ergebnis hängt nur von Länge und Art der Codes ab, nie vom Wert."""
    from custom_components.smoobu.tuercode import mask_codes

    text = {"id": "482913", "text": " ".join(f"{n:04d}" for n in range(0, 10000, 7)) + " ab12 cd34 x482913 111111 03.02.2027 2027-02-03 1.2027 2027"}
    a = mask_codes(text, {"4711", "482913", "ab12"})
    assert a == mask_codes(text, {"2027", "111111", "zz99"}) and a["id"] == "482913"
    assert set(a["text"].split()) == {"••••", "x••••", "03.02.2027", "2027-02-03", "1.••••"}


async def test_alle_nachrichtenwege_verdeckt(hass, setup, hass_ws_client, hass_read_only_user, hass_read_only_access_token):  # noqa: F811
    """HACS-Review Runde 4: Vorschau, Wissen, Profil, Nachrichtenstatus, Hunde-Hinweis, Lernbeispiele."""
    import pytest

    from custom_components.smoobu.api import SmoobuError

    entry = hass.config_entries.async_entries(DOMAIN)[0]
    hass.config_entries.async_update_entry(entry, options={**entry.options, "user_roles": {hass_read_only_user.id: "betrieb"},
                                                          "door_locks": {"123": {"typ": "kein", "modus": "statisch", "code": "482913"}}})
    await hass.async_block_till_done()
    c = entry.runtime_data
    a = c.assistant
    sent = []

    async def messages(*_a, **_k):
        # Code genau an den Kürzungsgrenzen und im Umfeld des Hundes
        return [{"id": 5, "type": 1, "message": "Türcode: 482913 " + "w " * 291 + "482913 Ende"},
                {"id": 6, "type": 1, "message": "Der Hund mag 482913. " + "a" * 190 + " 482913 und mehr"}]

    async def send(rid, text, **_k):
        sent.append(text)

    c.client.get_messages, c.client.send_message = messages, send
    c.invalidate_message_status(1)
    a.data["wissen"].append({"id": "w1", "thema": "Tresor", "text": "Tresor 482913", "status": "aktiv"})
    a.profile["aktiv"] = "Code ist 482913"
    a.profile["vorschlag"] = {"text": "Neu 482913", "zeit": "2026-12-30T10:00", "aenderungen": "482913"}
    ws = await hass_ws_client(hass, hass_read_only_access_token)
    n = 0

    async def ask(typ, **data):
        nonlocal n
        n += 1
        await ws.send_json({"id": n, "type": f"smoobu/{typ}", **data})
        return await ws.receive_json()

    for typ, data in (("assistant/preview", {"reservation_id": 1}), ("message_status", {"reservation_ids": [1]}),
                      ("assistant/knowledge", {"item": {"id": "w1"}}), ("assistant/profil_offen", {}), ("assistant/state", {}),
                      ("assistant/job", {"job": "profil_ok"}), ("booking", {"reservation_id": 1})):
        got = await ask(typ, **data)
        assert got["success"], got
        assert "4829" not in str(got) and "••••" in str(got), typ
    assert a.profile["aktiv"] == "Neu 482913"
    assert "4829" not in str(c._pet_msg) and "4829" not in str(c._msg_status)
    # Zahlenlisten speichern geht nicht; verdeckte Anzeige zurückspeichern ändert das Original nicht
    for item in ({"thema": "Liste", "text": "482912 482913 482914"}, {"id": "w1", "text": "Tresor •••• neu"}):
        assert not (await ask("assistant/knowledge", item=item))["success"]
    assert (await ask("assistant/knowledge", item={"id": "w1", "thema": "Tresor", "text": "Tresor ••••", "status": "aus"}))["success"]
    w = next(x for x in a.data["wissen"] if x["id"] == "w1")
    assert w["text"] == "Tresor 482913" and w["status"] == "aus"
    assert not (await ask("assistant/job", job="profil_text", arg="482912 482913"))["success"]
    # Punkte gehen nie an den Gast, ein unveränderter Vorschlag im Original
    a.data["vorschlaege"]["1"] = {"id": "s", "buchung_id": 1, "status": "offen", "antwort": "Nummer 123456", "gastnachricht": "?", "erstellt": "x", "gast": "Kalle"}
    with pytest.raises(SmoobuError):
        await a.send(1, "Nummer •••• neu")
    await a.send(1, "Nummer ••••")
    assert sent == ["Nummer 123456"] and "123456" not in str(a.data["beispiele"])
    # Lernbeispiel: vor dem Kürzen verdeckt
    a.learn(1, "g " * 748 + "482913 g", "a " * 1248 + "482913 a", "smoobu")
    assert "48" not in a.data["beispiele"][-1]["gast"] + a.data["beispiele"][-1]["antwort"]


async def test_codes_schon_vor_der_ersten_abfrage_bekannt(hass, setup):  # noqa: F811
    from unittest.mock import patch

    from custom_components.smoobu.coordinator import SmoobuCoordinator

    entry = hass.config_entries.async_entries(DOMAIN)[0]
    seen = []
    orig = SmoobuCoordinator._async_update_data

    async def update(self):
        seen.append(self.doorcodes is not None and self.doorcodes._loaded)
        return await orig(self)

    with patch.object(SmoobuCoordinator, "_async_update_data", update):
        assert await hass.config_entries.async_reload(entry.entry_id)
        await hass.async_block_till_done()
    assert seen and all(seen)
