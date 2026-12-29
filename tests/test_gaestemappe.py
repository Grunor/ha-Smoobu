"""v1.21.0b12/b15 (BETA, #1): digitale Gästemappe 2.0. Alle Namen und Texte frei erfunden."""
import json
from datetime import datetime, timedelta

from homeassistant.core_config import async_process_ha_core_config
from pytest_homeassistant_custom_component.common import async_capture_events, async_mock_service

from custom_components.smoobu import gaestemappe as gm
from custom_components.smoobu.const import DOMAIN

from .test_smoobu import BASE, setup  # noqa: F401  (Fixture)

CFG = {"farbe": "#335577", "willkommen": "Schön, dass ihr kommt!", "adresse": "Musterweg 1, 12345 Beispielstadt",
       "anreise": "Parkplatz direkt vor dem Haus.", 
       "anleitungen": [{"titel": "Sauna", "text": "Schalter links <b>"}], "hausregeln": "Ruhe ab 22 Uhr",
       "orte": [{"name": "Bäckerei Demo", "kategorie": "einkaufen", "text": "Ab 6 Uhr"}],
       "checkliste": "Geschirr spülen\nFenster schließen", "kontakt_name": "Petra", "kontakt_telefon": "+49 170 0000000",
       "eigene": [{"titel": "Fahrräder", "text": "Im Schuppen"}],
       "faq": [{"frage": "Gibt es einen Föhn?", "antwort": "Ja, im Bad.", "frage_en": "Is there a hair dryer?", "antwort_en": "Yes, in the bathroom."},
               {"frage": "Ohne Antwort"}], "aus": ["wetter"], "verlaengerung": True,
       "spaet_checkout": True, "spaet_bis": "13:00"}
# früher erlaubt, seit dem HACS-Review nicht mehr auf der öffentlichen Seite
OLD = {"wlan_name": "Demo-WLAN", "wlan_passwort": "geheim123", "live": [{"entity": "sensor.innen", "label": "Innen"}],
       "steuerung": [{"entity": "climate.wohnzimmer", "label": "Heizung", "min": 18, "max": 22}]}


def test_konfiguration_und_seite():
    clean = gm.validate_config({**CFG, **OLD, "unbekannt": 1, "anleitungen": [{"titel": ""}, *CFG["anleitungen"]]})
    assert "unbekannt" not in clean and len(clean["anleitungen"]) == 1 and not set(OLD) & set(clean)
    for bad in ({"farbe": "rot"}, {"wetter": "kein wetter"},
                {"orte": [{"name": "X", "link": "javascript:alert(1)"}]}):
        try:
            gm.validate_config(bad)
            raise AssertionError(bad)
        except ValueError:
            pass
    # Phase: Reihenfolge der Bereiche
    assert gm.section_order(clean, "abreise")[0] == "abreise" and "wetter" not in gm.section_order(clean, "vor")
    start = datetime.fromisoformat("2026-11-18T16:00:00+01:00")
    end = datetime.fromisoformat("2026-11-21T11:00:00+01:00")
    assert gm.phase_of(start, end, start - timedelta(hours=1)) == "vor"
    assert gm.phase_of(start, end, start + timedelta(days=1)) == "waehrend"
    assert gm.phase_of(start, end, end - timedelta(hours=2)) == "abreise"
    rec = {"id": 2, "anreise": "2026-11-18", "abreise": "2026-11-21", "vorname": "Max", "sprache": "de", "personen": 2, "naechte": 3}
    ctx = {"rec": rec, "apt": "Ferienwohnung Demo", "cfg": {**clean, **OLD}, "start": start, "end": end, "base": "/x",
           "can_depart": True, "extend": {"spaet": "13:00", "naechte": 2}}
    before = gm.render({**ctx, "now": start - timedelta(days=2)})
    assert "Noch" in before and "Demo-WLAN" not in before and "geheim123" not in before and "&lt;b&gt;" in before
    assert "Route planen" in before and "kalender.ics" in before
    during = gm.render({**ctx, "now": start + timedelta(days=1)})
    assert "steuern" not in during and "geheim123" not in during and "Aufenthalt verlängern" in during
    leave = gm.render({**ctx, "now": end - timedelta(hours=2)})
    assert leave.index("id='abreise'") < leave.index("id='kontakt'") and "Wir sind abgereist" in leave
    en = gm.render({**ctx, "rec": {**rec, "sprache": "en-GB"}, "now": start + timedelta(days=1)})
    assert "Add to home screen" in en and "Is there a hair dryer?" in en
    assert "Gibt es einen Föhn?" in during and "Ohne Antwort" not in during and "id='faq'" in during
    assert gm.fill("Infos: {{ gaestemappe }}", "https://x/y") == "Infos: https://x/y"
    for _ in range(gm.FAIL_LIMIT):
        gm.note_fail("1.2.3.4", 100.0)
    assert gm.blocked_ip("1.2.3.4", 101.0) and not gm.blocked_ip("1.2.3.4", 100.0 + gm.FAIL_WINDOW + 1)


async def test_link_seite_aktionen(hass, setup, aioclient_mock, hass_client_no_auth, hass_ws_client, freezer):  # noqa: F811
    await async_process_ha_core_config(hass, {"external_url": "https://ha.example.org"})
    entry = hass.config_entries.async_entries(DOMAIN)[0]
    ws = await hass_ws_client(hass)
    hass.config_entries.async_update_entry(entry, options={**entry.options, "guide_enabled": True, "guide_send_days": 3,
                                                          "guide_content": {"123": {**gm.validate_config(CFG), **OLD}}})
    await hass.async_block_till_done()
    # alte Angaben werden beim Laden aus den Optionen gelöscht
    assert not set(OLD) & set(entry.options["guide_content"]["123"])
    guide = hass.config_entries.async_entries(DOMAIN)[0].runtime_data.guide
    hass.states.async_set("sensor.innen", "21.34", {"unit_of_measurement": "°C"})
    hass.states.async_set("climate.wohnzimmer", "heat", {"temperature": 21.5, "current_temperature": 20.8})
    hass.states.async_set("light.terrasse", "off")
    aioclient_mock.get(f"{BASE}/api/rates", json={"data": {"123": {}}})
    set_temp = async_mock_service(hass, "climate", "set_temperature")
    turn_on = async_mock_service(hass, "homeassistant", "turn_on")
    departed = async_capture_events(hass, gm.EVENT_DEPARTED)

    await ws.send_json({"id": 1, "type": "smoobu/guide/link", "reservation_id": 1})
    r = (await ws.receive_json())["result"]
    path = r["link"].removeprefix("https://ha.example.org")
    client = await hass_client_no_auth()
    # Buchung 1 läuft (Abreise 16.11. 11:00) → Seite mit Steuerung und Live-Wert
    body = await (await client.get(path)).text()
    assert "Demo-WLAN" not in body and "21.3 °C" not in body and "Heizung" not in body and "Anna" in body
    # gespeichert ist nur der Hash
    token = path.rsplit("/", 1)[-1]
    assert token not in str(guide.links) and guide.links["1"]["hashes"] == [gm.digest(token)]
    assert (await client.get(path + "/kalender.ics")).status == 200
    assert "standalone" in await (await client.get(path + "/manifest.webmanifest")).text()
    assert (await client.get(path + "/icon.png")).headers["Content-Type"] == "image/png"
    assert "beforeinstallprompt" in await (await client.get(path + "/app.js")).text()
    # keine Steuerung mehr
    assert (await client.post(path + "/steuern", data={"i": "0", "a": "plus"}, allow_redirects=False)).status == 404
    assert not set_temp and not turn_on
    # Schnell-Rückmeldung (Phase „während“: Index in der gefilterten Liste = Index der Voreinstellung)
    fb = async_capture_events(hass, gm.EVENT_FEEDBACK)
    aioclient_mock.put(f"{BASE}/api/reservations/1", json={})
    aioclient_mock.post(f"{BASE}/api/reservations/1/messages/send-message-to-host", json={})
    idx = next(i for i, f in enumerate(gm.feedback_list({})) if f["text"] == "Mir gefällt es hier!")
    await client.post(path + "/rueckmeldung", data={"i": str(idx), "kommentar": "Super Aussicht"}, allow_redirects=False)
    assert len(fb) == 1 and fb[0].data["art"] == "positiv" and fb[0].data["kommentar"] == "Super Aussicht"
    host = [c for c in aioclient_mock.mock_calls if c[0] == "POST" and "send-message-to-host" in str(c[1])]
    body = json.loads(host[-1][2])
    assert body["internal"] is True and "Mir gefällt es hier!" in body["messageBody"] and "Super Aussicht" in body["messageBody"]
    assert not [c for c in aioclient_mock.mock_calls if c[0] == "PUT" and "notice" in str(c[2])]  # keine Notiz mehr
    assert "Eure Nachricht ist bei uns angekommen" in await (await client.get(path)).text()
    # Anfrage späterer Check-out (keine Anreise am 16.11.) → Smoobu-Notiz an den Host
    aioclient_mock.post(f"{BASE}/api/reservations/1/messages/send-message-to-host", json={})
    await client.post(path + "/anfrage", data={"art": "spaet"}, allow_redirects=False)
    assert guide.links["1"]["anfragen"]["spaet"]
    # Abreise melden am Abreisetag → Ereignis + Abreisezeit in Smoobu
    freezer.move_to("2026-11-16T08:40:00+00:00")  # 9:40 lokal
    resp = await client.post(path + "/abreise", allow_redirects=False)
    assert resp.status == 303 and len(departed) == 1 and guide.links["1"]["abgereist"]
    puts = [c for c in aioclient_mock.mock_calls if c[0] == "PUT" and "reservations/1" in str(c[1])]
    assert b'"departureTime": "09:40"' in puts[-1][2] or b'"departureTime":"09:40"' in puts[-1][2]
    # Testansicht: fester Link, Phase wählbar, Buttons ohne Wirkung
    await ws.send_json({"id": 2, "type": "smoobu/guide/preview", "entry_id": entry.entry_id, "apartment_id": 123})
    pv = (await ws.receive_json())["result"]["link"].removeprefix("https://ha.example.org")
    page = await (await client.get(pv + "?phase=abreise")).text()
    assert "Testansicht" in page and "123456" not in page and "Max" in page
    await client.post(pv + "/abreise", allow_redirects=False)
    assert len(departed) == 1
    assert (await client.get("/api/smoobu/mappe/falsch-falsch-falsch-falsch")).status == 404


async def test_bild_upload(hass, setup, hass_client):  # noqa: F811
    entry = hass.config_entries.async_entries(DOMAIN)[0]
    hass.config_entries.async_update_entry(entry, options={**entry.options, "guide_enabled": True})
    await hass.async_block_till_done()
    client = await hass_client()
    png = b"\\x89PNG\\r\\n\\x1a\\n".decode("unicode_escape").encode("latin-1") + b"0" * 50
    import aiohttp
    form = aiohttp.FormData()
    form.add_field("file", png, filename="a.png", content_type="image/png")
    res = await client.post(f"/api/smoobu/mappe_bild/{entry.entry_id}", data=form)
    name = (await res.json())["bild"]
    assert gm.IMG_RE.fullmatch(name)
    form = aiohttp.FormData()
    form.add_field("file", b"<script>", filename="a.png", content_type="image/png")
    assert (await client.post(f"/api/smoobu/mappe_bild/{entry.entry_id}", data=form)).status == 400


async def test_foto_vom_gast(hass, setup, aioclient_mock, hass_client_no_auth, hass_client, hass_ws_client):  # noqa: F811
    """v1.21.0b15: Foto mit „Senden“ – nicht öffentlich, nur angemeldet abrufbar, Push mit Bild."""
    await async_process_ha_core_config(hass, {"external_url": "https://ha.example.org"})
    entry = hass.config_entries.async_entries(DOMAIN)[0]
    ws = await hass_ws_client(hass)
    hass.config_entries.async_update_entry(entry, options={**entry.options, "guide_enabled": True})
    await hass.async_block_till_done()
    guide = hass.config_entries.async_entries(DOMAIN)[0].runtime_data.guide
    aioclient_mock.post(f"{BASE}/api/reservations/1/messages/send-message-to-host", json={})
    fb = async_capture_events(hass, gm.EVENT_FEEDBACK)
    await ws.send_json({"id": 1, "type": "smoobu/guide/link", "reservation_id": 1})
    path = (await ws.receive_json())["result"]["link"].removeprefix("https://ha.example.org")
    import aiohttp
    form = aiohttp.FormData()
    form.add_field("i", "frei")
    form.add_field("kommentar", "Wasserhahn tropft")
    form.add_field("foto", b"\xff\xd8\xff\xe0" + b"0" * 100, filename="x.jpg", content_type="image/jpeg")
    anon = await hass_client_no_auth()
    resp = await anon.post(path + "/rueckmeldung", data=form, allow_redirects=False)
    assert resp.status == 303 and len(fb) == 1 and fb[0].data["kommentar"] == "Wasserhahn tropft"
    info = guide.info(1)
    assert len(info["fotos"]) == 1
    assert (await anon.get(info["fotos"][0])).status == 401  # nicht öffentlich
    assert (await (await hass_client()).get(info["fotos"][0])).status == 200
    # ohne Kommentar und Foto: nichts
    await anon.post(path + "/rueckmeldung", data={"i": "frei"}, allow_redirects=False)
    assert len(fb) == 1


async def test_sprache_des_gastes(hass, setup, aioclient_mock, hass_client_no_auth, hass_ws_client):  # noqa: F811
    """v1.21.0b19: Gastsprache außer de/en per KI übersetzt (einmal, gespeichert); Passwort/Code gehen nie an die KI."""
    import re as _re

    from homeassistant.core import SupportsResponse

    await async_process_ha_core_config(hass, {"external_url": "https://ha.example.org"})
    calls = []

    async def fake_ai(call):
        calls.append(call.data["instructions"])
        src = json.loads(call.data["instructions"].rsplit("\n", 1)[1])
        return {"data": json.dumps({k: "NL:" + v for k, v in src.items()})}

    hass.services.async_register("ai_task", "generate_data", fake_ai, supports_response=SupportsResponse.ONLY)
    entry = hass.config_entries.async_entries(DOMAIN)[0]
    hass.config_entries.async_update_entry(entry, options={**entry.options, "guide_enabled": True, "ai_enabled": True, "ai_entity": "ai_task.test",
                                                          "guide_content": {"123": gm.validate_config(CFG)}})
    await hass.async_block_till_done()
    guide = hass.config_entries.async_entries(DOMAIN)[0].runtime_data.guide
    hass.states.async_set("climate.wohnzimmer", "heat", {"temperature": 21.5, "current_temperature": 20.8})
    aioclient_mock.get(f"{BASE}/api/rates", json={"data": {"123": {}}})
    ws = await hass_ws_client(hass)
    await ws.send_json({"id": 1, "type": "smoobu/guide/preview", "entry_id": entry.entry_id, "apartment_id": 123})
    pv = (await ws.receive_json())["result"]["link"].removeprefix("https://ha.example.org")
    client = await hass_client_no_auth()
    page = await (await client.get(pv + "?phase=waehrend&lang=nl")).text()
    assert 'lang="nl"' in page and "NL:Ruhe ab 22 Uhr" in page and "NL:Sauna" in page
    assert calls
    n = len(calls)
    await client.get(pv + "?phase=waehrend&lang=nl")
    assert len(calls) == n  # aus dem Speicher
    assert "NL:" not in await (await client.get(pv + "?phase=waehrend&lang=de")).text()


async def test_wiederkommen_paypal_extras(hass, setup, aioclient_mock, hass_client_no_auth, hass_ws_client):  # noqa: F811
    """v1.21.0b19: freie Termine anfragen, PayPal bei offenem Betrag (Direktbuchung), Extras (z. B. Wallbox)."""
    await async_process_ha_core_config(hass, {"external_url": "https://ha.example.org"})
    entry = hass.config_entries.async_entries(DOMAIN)[0]
    cfg = gm.validate_config({**CFG, "wiederkommen": True, "buchungslink": "https://example.org/buchen", "paypal_me": "paypal.me/DemoHaus",
                              "extras": [{"symbol": "🔌", "name": "Wallbox laden", "text": "Bitte Ladezeit angeben"}]})
    assert cfg["paypal_me"] == "DemoHaus"
    hass.config_entries.async_update_entry(entry, options={**entry.options, "guide_enabled": True, "guide_content": {"123": cfg}})
    await hass.async_block_till_done()
    guide = hass.config_entries.async_entries(DOMAIN)[0].runtime_data.guide
    aioclient_mock.get(f"{BASE}/api/rates", json={"data": {"123": {}}})
    aioclient_mock.post(f"{BASE}/api/reservations/2/messages/send-message-to-host", json={})
    ws = await hass_ws_client(hass)
    await ws.send_json({"id": 1, "type": "smoobu/guide/link", "reservation_id": 2})
    path = (await ws.receive_json())["result"]["link"].removeprefix("https://ha.example.org")
    client = await hass_client_no_auth()
    # Buchung 2 (Direkt, 450,50 €, 100 € Anzahlung bezahlt) – vor Anreise: Extras und PayPal, Wiederkommen erst ab Aufenthalt
    page = await (await client.get(path)).text()
    assert "Wallbox laden" in page and "paypal.me/DemoHaus/350.50EUR" in page and "id='wiederkommen'" not in page
    # freie Zeiträume nach Abreise (21.11.), Sperre 3 liegt davor
    rec = next(x for x in entry.runtime_data.records_all() if x["id"] == 2)
    free = guide.free_periods(rec, rec["anreise"] and __import__("datetime").date(2026, 11, 15))
    assert free[0]["von"] == "2026-11-21"
    # Extra anfragen → interne Smoobu-Nachricht
    await client.post(path + "/anfrage", data={"art": "extra", "i": "0", "kommentar": "Sa 10–14 Uhr"}, allow_redirects=False)
    host = [c for c in aioclient_mock.mock_calls if c[0] == "POST" and "send-message-to-host" in str(c[1])]
    assert "Wallbox laden" in json.loads(host[-1][2])["messageBody"] and "Sa 10–14 Uhr" in json.loads(host[-1][2])["messageBody"]
    assert guide.info(2)["extras"][0]["name"] == "Wallbox laden"
    # neuer Aufenthalt: nur innerhalb eines freien Zeitraums
    await client.post(path + "/anfrage", data={"art": "neu", "von": "2026-11-21", "bis": "2026-11-23"}, allow_redirects=False)
    assert guide.links["2"]["anfragen"]["neu"]["von"] == "2026-11-21"
    n = len([c for c in aioclient_mock.mock_calls if "send-message-to-host" in str(c[1])])
    await client.post(path + "/anfrage", data={"art": "neu", "von": "2026-11-10", "bis": "2026-11-12"}, allow_redirects=False)
    assert len([c for c in aioclient_mock.mock_calls if "send-message-to-host" in str(c[1])]) == n  # belegt → abgelehnt


def test_review_korrekturen_logik():
    """v1.21.0b21 (Prüfung): leere Editor-Zeilen, Gültigkeit, Fallback Englisch, Kopfzeile am Abreisetag."""
    rec = {"anreise": "2026-12-20", "abreise": "2026-12-23"}
    frm, until = gm.valid_range(rec, 3)
    assert frm.isoformat() <= "2026-11-20" and until.isoformat() == "2026-12-30"  # 30 Tage vorher gültig, 7 Tage danach
    start = datetime.fromisoformat("2026-11-18T16:00:00+01:00")
    end = datetime.fromisoformat("2026-11-21T11:00:00+01:00")
    cfg = gm.validate_config({"hausregeln": "Ruhe ab 22 Uhr", "hausregeln_en": "Quiet after 10 pm"})
    base = {"rec": {"id": 1, "anreise": "2026-11-18", "abreise": "2026-11-21", "naechte": 3}, "apt": "Demo", "cfg": cfg,
            "start": start, "end": end, "base": "/x"}
    nl = gm.render({**base, "rec": {**base["rec"], "sprache": "nl"}, "now": start + timedelta(days=1)})
    assert "Quiet after 10 pm" in nl and "Ruhe ab 22 Uhr" not in nl  # ohne Übersetzung Englisch statt Deutsch
    leave = gm.render({**base, "now": end - timedelta(hours=2)})
    assert "Abreise heute" in leave and "Nacht 3 von 3" not in leave
    today = gm.render({**base, "now": datetime.fromisoformat("2026-11-18T10:00:00+01:00")})
    assert "Noch 0" not in today and "Heute" in today
    png = gm._icon_png("#336699", 192)
    import struct as _s
    assert png[:8] == b"\x89PNG\r\n\x1a\n" and _s.unpack(">II", png[16:24]) == (192, 192)


async def test_review_sperre_trifft_keine_gueltigen_links(hass, setup, hass_client_no_auth, hass_ws_client):  # noqa: F811
    """v1.21.0b21: viele Fehlversuche derselben IP (z. B. alle über Nabu Casa) sperren gültige Links nicht."""
    await async_process_ha_core_config(hass, {"external_url": "https://ha.example.org"})
    entry = hass.config_entries.async_entries(DOMAIN)[0]
    hass.config_entries.async_update_entry(entry, options={**entry.options, "guide_enabled": True})
    await hass.async_block_till_done()
    ws = await hass_ws_client(hass)
    await ws.send_json({"id": 1, "type": "smoobu/guide/link", "reservation_id": 2})
    path = (await ws.receive_json())["result"]["link"].removeprefix("https://ha.example.org")
    client = await hass_client_no_auth()
    gm._FAILS.clear()
    for i in range(gm.FAIL_LIMIT + 2):
        await client.get(f"/api/smoobu/mappe/falsch-{i:030d}")
    assert (await client.get("/api/smoobu/mappe/nochmal-falsch-000000000000000")).status == 429
    assert (await client.get(path)).status == 200  # gültiger Link trotzdem
    assert (await client.get(path + "/icon-512.png")).status == 200
    gm._FAILS.clear()


async def test_review_lesen_darf_nicht_schreiben(hass, setup, hass_ws_client, hass_read_only_user, hass_read_only_access_token):  # noqa: F811
    """v1.21.0b21: Rolle „Lesen“ (gaeste ohne belegung) darf Adresse und Vorlieben nicht ändern."""
    entry = hass.config_entries.async_entries(DOMAIN)[0]
    hass.config_entries.async_update_entry(entry, options={**entry.options, "user_roles": {hass_read_only_user.id: "lesen"}})
    await hass.async_block_till_done()
    ws = await hass_ws_client(hass, hass_read_only_access_token)
    await ws.send_json({"id": 1, "type": "smoobu/guestprefs/get", "reservation_id": 1})
    assert (await ws.receive_json())["success"]  # sehen ja
    await ws.send_json({"id": 2, "type": "smoobu/guestprefs/set", "reservation_id": 1, "einwilligung": True, "vorlieben": "x"})
    assert (await ws.receive_json())["error"]["code"] == "unauthorized"
    await ws.send_json({"id": 3, "type": "smoobu/booking/address", "reservation_id": 2, "strasse": "Weg 1"})
    assert (await ws.receive_json())["error"]["code"] == "unauthorized"


async def test_links_nur_als_hash_und_durch_admins(hass, setup, aioclient_mock, hass_client_no_auth, hass_ws_client,  # noqa: F811
                                                   hass_storage, hass_read_only_user, hass_read_only_access_token):
    """HACS-Review: Alt-Token wird zum Hash (Link gilt weiter), Versand nur nach Einschalten durch einen Admin."""
    import pytest
    from homeassistant.core import Context
    from homeassistant.exceptions import Unauthorized

    await async_process_ha_core_config(hass, {"external_url": "https://ha.example.org"})
    entry = hass.config_entries.async_entries(DOMAIN)[0]
    old = "alter-token-0123456789-abcdefghi"
    hass_storage[f"smoobu_gaestemappe_{entry.entry_id}"] = {"version": 1, "minor_version": 1, "key": "x", "data": {
        "links": {"1": {"token": old, "gesendet": "2026-11-10T10:00", "schaltungen": ["x"]}}}}
    hass.config_entries.async_update_entry(entry, options={**entry.options, "guide_enabled": True,
                                                          "user_roles": {hass_read_only_user.id: "verwalter"}})
    await hass.async_block_till_done()
    guide = entry.runtime_data.guide
    assert guide.links["1"] == {"hashes": [gm.digest(old)], "gesendet": "2026-11-10T10:00"}
    assert old not in str(hass_storage[f"smoobu_gaestemappe_{entry.entry_id}"])
    client = await hass_client_no_auth()
    assert (await client.get(f"/api/smoobu/mappe/{old}")).status == 200
    # Standard: kein automatischer Versand
    assert guide.send_days == 0 and await guide.async_send_due(datetime.fromisoformat("2026-11-16T10:00:00+01:00")) == 0
    # Verwalter darf ihn nicht einschalten, Admin schon
    change = {"type": "smoobu/settings/set", "entry_id": entry.entry_id, "changes": {"guide_send_days": 3}}
    ro = await hass_ws_client(hass, hass_read_only_access_token)
    await ro.send_json({"id": 1, **change})
    assert "admin_only" in str(await ro.receive_json()) and entry.options.get("guide_send_days", 0) == 0
    await ro.send_json({"id": 2, "type": "smoobu/settings/set", "entry_id": entry.entry_id, "changes": {
        "auto_nachrichten": [{"ausloeser": "buchung", "text": "Hier: {gaestemappe}"}]}})
    assert "admin_only" in str(await ro.receive_json())
    # Platzhalter in eigener Antwort: nur Admins
    with pytest.raises(Unauthorized):
        await hass.services.async_call(DOMAIN, "send_message", {"reservation_id": 2, "message": "{{ gaestemappe }}"},
                                       blocking=True, context=Context(user_id=hass_read_only_user.id))
    ws = await hass_ws_client(hass)
    await ws.send_json({"id": 1, **change})
    assert (await ws.receive_json())["result"]["ok"]
    guide = entry.runtime_data.guide
    aioclient_mock.post(f"{BASE}/api/reservations/2/messages/send-message-to-guest", json={})
    assert await guide.async_send_due(datetime.fromisoformat("2026-11-16T10:00:00+01:00")) == 1
    sent = json.loads([c for c in aioclient_mock.mock_calls if "send-message-to-guest" in str(c[1])][-1][2])["messageBody"]
    token = sent.split("/api/smoobu/mappe/")[1].split()[0]
    assert guide.links["2"]["hashes"] == [gm.digest(token)] and guide.links["2"]["gesendet"]


async def test_fehlversand_link_bleibt_gueltig(hass, setup, monkeypatch):  # noqa: F811
    await async_process_ha_core_config(hass, {"external_url": "https://ha.example.org"})
    entry = hass.config_entries.async_entries(DOMAIN)[0]
    hass.config_entries.async_update_entry(entry, options={**entry.options, "guide_enabled": True, "guide_send_days": 3})
    await hass.async_block_till_done()
    guide = entry.runtime_data.guide

    async def fail(*_a, **_k):
        raise RuntimeError("down")

    monkeypatch.setattr(entry.runtime_data.client, "send_message", fail)
    assert await guide.async_send_due(datetime.fromisoformat("2026-11-16T10:00:00+01:00")) == 0
    assert len(guide.links["2"]["hashes"]) == 1 and not guide.links["2"]["gesendet"]
