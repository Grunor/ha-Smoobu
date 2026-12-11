"""v1.20.0b6: Sperre/Direktbuchung über die Kalender-Maske „＋“ (smoobu/booking/create)."""
import json

from custom_components.smoobu import neuanlage
from custom_components.smoobu.const import DOMAIN

from .test_smoobu import BASE, setup  # noqa: F401  (Fixture)


async def _call(ws, msg_id, **msg):
    await ws.send_json({"id": msg_id, **msg})
    return await ws.receive_json()


def _body(call):
    raw = call[2]
    return json.loads(raw) if isinstance(raw, (bytes, str)) else raw


def test_logik():
    recs = [{"id": 1, "anreise": "2026-12-01", "abreise": "2026-12-04", "blockiert": False, "gast": "A", "kanal": "Website", "kanal_id": 5},
            {"id": 2, "anreise": "2026-12-04", "abreise": "2026-12-06", "storniert": True, "blockiert": False}]
    assert [x["id"] for x in neuanlage.conflicts(recs, "2026-12-03", "2026-12-05")] == [1]
    assert neuanlage.conflicts(recs, "2026-12-04", "2026-12-06") == []  # Abreisetag = Anreisetag ist frei, Storno zählt nicht
    assert neuanlage.direct_channels(recs, ["Direct booking", "Website"]) == [{"id": 13, "name": "Direct booking"}, {"id": 5, "name": "Website"}]
    assert neuanlage.rates_price({"2026-12-01": {"price": 80, "min_length_of_stay": 3}, "2026-12-02": {"price": 90}},
                                 "2026-12-01", "2026-12-03") == {"preis": 170, "mindestaufenthalt": 3}
    b = neuanlage.booking_body(123, 13, "2026-12-01", "2026-12-03", {"vorname": "Max", "nachname": "Muster", "erwachsene": 2,
                                                                      "kinder": 0, "hund": True, "preis": 200, "anzahlung": 100})
    assert b["notice"] == "🐕 Mit Hund" and b["price"] == 200 and b["priceStatus"] == 0 and b["prepayment"] == 100 and b["children"] == 0


async def test_sperre_und_buchung(hass, setup, aioclient_mock, hass_ws_client, hass_read_only_user, hass_read_only_access_token):  # noqa: F811
    entry = hass.config_entries.async_entries(DOMAIN)[0]
    hass.config_entries.async_update_entry(entry, options={**entry.options, "user_roles": {hass_read_only_user.id: "reinigung"}})
    await hass.async_block_till_done()
    aioclient_mock.post(f"{BASE}/api/reservations", json={"id": 77})
    aioclient_mock.post(f"{BASE}/booking/checkApartmentAvailability", json={"availableApartments": [123], "prices": {"123": {"price": 412.5}}})
    ws = await hass_ws_client(hass)
    cleaner = await hass_ws_client(hass, hass_read_only_access_token)
    # Reinigung darf nicht anlegen
    res = await _call(cleaner, 1, type="smoobu/booking/create", art="sperre", anreise="2026-11-22", abreise="2026-11-24")
    assert res["error"]["code"] == "unauthorized"
    # Prüfen: Überschneidung mit Buchung 2 (18.–21.11.), Vergangenheit, Zeitraum
    r = (await _call(ws, 2, type="smoobu/booking/create", art="sperre", anreise="2026-11-20", abreise="2026-11-23"))["result"]
    assert r["gruende"] == ["belegt"] and r["konflikte"][0]["id"] == 2
    r = (await _call(ws, 3, type="smoobu/booking/create", art="sperre", anreise="2026-11-10", abreise="2026-11-12"))["result"]
    assert r["gruende"] == ["anreise_vergangen"]
    # Sperre mit Titel anlegen → firstName = Titel, Sperr-Kanal aus vorhandener Sperre (ID 3)
    r = (await _call(ws, 4, type="smoobu/booking/create", art="sperre", anreise="2026-11-21", abreise="2026-11-24",
                     titel="Eigennutzung", notiz="Handwerker", dry_run=False))["result"]
    assert r["gespeichert"] and r["id"] == 77
    body = _body([c for c in aioclient_mock.mock_calls if c[0] == "POST" and str(c[1]).endswith("/api/reservations")][-1])
    assert body == {"arrivalDate": "2026-11-21", "departureDate": "2026-11-24", "apartmentId": 123, "channelId": 3,
                    "firstName": "Eigennutzung", "notice": "Handwerker"}
    # Buchung: Vorschlag aus dem Buchungstool, Kanal aus den Direktkanälen
    r = (await _call(ws, 5, type="smoobu/booking/create", art="buchung", anreise="2026-11-28", abreise="2026-12-01", erwachsene=2))["result"]
    assert r["moeglich"] and r["preis_vorschlag"] == 412.5 and r["preis_basis"] == "buchungstool"
    assert r["kanaele"][0]["name"] == "Direct booking"
    r = (await _call(ws, 6, type="smoobu/booking/create", art="buchung", anreise="2026-11-28", abreise="2026-12-01", vorname="Max",
                     nachname="Muster", email="m@x.de", erwachsene=2, hund=True, preis=400, anzahlung=200, dry_run=False))["result"]
    assert r["gespeichert"]
    body = _body([c for c in aioclient_mock.mock_calls if c[0] == "POST" and str(c[1]).endswith("/api/reservations")][-1])
    assert body["channelId"] == r["kanaele"][0]["id"] and body["price"] == 400 and body["prepayment"] == 200
    assert body["firstName"] == "Max" and body["notice"] == "🐕 Mit Hund" and body["adults"] == 2
    # Kein Portal-Kanal
    res = await _call(ws, 7, type="smoobu/booking/create", art="buchung", anreise="2026-11-28", abreise="2026-12-01", kanal_id=1, dry_run=False)
    assert res["error"]["code"] == "invalid_channel"
    # v1.21.0b7: Sperren ohne Uhrzeit (Smoobu-Standardzeiten ignoriert) – optional angegebene werden gesendet und gemerkt
    coord = hass.config_entries.async_entries(DOMAIN)[0].runtime_data
    blk = next(x for x in coord.records(123) if x["blockiert"])
    assert blk["check_in"] is None and blk["check_out"] is None
    r = (await _call(ws, 900, type="smoobu/booking/create", art="sperre", anreise="2026-11-21", abreise="2026-11-24",
                     check_in="14:00", check_out="10:00", dry_run=False))["result"]
    body = _body([c for c in aioclient_mock.mock_calls if c[0] == "POST" and str(c[1]).endswith("/api/reservations")][-1])
    assert (body["arrivalTime"], body["departureTime"]) == ("14:00", "10:00") and "firstName" not in body
    coord._apply_block_times(recs := [{"id": 77, "blockiert": True, "check_in": "16:00", "check_out": "11:00"},
                                      {"id": 78, "blockiert": True, "check_in": "16:00", "check_out": "11:00"}])
    assert [(x["check_in"], x["check_out"]) for x in recs] == [("14:00", "10:00"), (None, None)]
    assert 77 in coord._own  # v1.21.0b8: in HA angelegte Buchung → nicht als „Neue Buchung“ in „Wartet auf dich“


def test_anschrift_helfer():
    """v1.21.0b9: Anschrift im Smoobu-Format, Rückweg und Vergleich."""
    g = {"strasse": " Musterweg 3 ", "plz": "12345", "ort": "Beispielstadt", "land": "DE"}
    assert neuanlage.address_body(g) == {"address": {"street": "Musterweg 3", "postalCode": "12345", "location": "Beispielstadt"},
                                         "country": "DE"}
    assert neuanlage.address_body({"land": ""}) == {}
    raw = {"address": {"street": "Musterweg  3", "postalCode": "12345", "location": "beispielstadt"}, "country": "DE"}
    assert neuanlage.address_of(raw) == {"strasse": "Musterweg  3", "plz": "12345", "ort": "beispielstadt", "land": "DE"}
    assert neuanlage.address_matches(raw, g)
    assert not neuanlage.address_matches({"address": {}}, g)
    body = neuanlage.booking_body(123, 2, "2026-12-01", "2026-12-03", {"vorname": "Max", **g})
    assert body["address"]["street"] == "Musterweg 3" and body["country"] == "DE"


async def test_anschrift_aendern(hass, setup, aioclient_mock, hass_ws_client):  # noqa: F811
    """v1.22.0b1 (#26): smoobu/booking/address speichert lokal (Smoobu nimmt beim Ändern keine Anschrift an) –
    auch bei Portalbuchungen (für die Rechnung), nicht bei Sperren; leer = wieder die aus Smoobu."""
    ws = await hass_ws_client(hass)
    aioclient_mock.clear_requests()
    r = (await _call(ws, 1, type="smoobu/booking/address", reservation_id=2, strasse="Weg 1", plz="12345", ort="Ort"))["result"]
    assert r["gespeichert"] is True and r["quelle"] == "eigene" and r["adresse"]["ort"] == "Ort"
    assert not [c for c in aioclient_mock.mock_calls if c[0] == "PUT"]  # nichts an Smoobu
    r = (await _call(ws, 2, type="smoobu/booking/address", reservation_id=1, strasse="Gasse 2", ort="Stadt"))["result"]
    assert r["gespeichert"] is True  # Portalbuchung: lokal erlaubt
    r = await _call(ws, 3, type="smoobu/booking/address", reservation_id=3, strasse="X")
    assert r["error"]["code"] == "not_supported"  # Sperre
    aioclient_mock.get(f"{BASE}/api/reservations/2", json={"id": 2, "guest-name": "Max Mustermann"})
    aioclient_mock.get(f"{BASE}/api/reservations/2/messages", json={"messages": [], "page_count": 1})
    d = (await _call(ws, 4, type="smoobu/booking", reservation_id=2))["result"]
    assert d["adresse"]["quelle"] == "eigene" and d["adresse"]["adresse"]["strasse"] == "Weg 1" and d["adresse"]["vollstaendig"]
    r = (await _call(ws, 5, type="smoobu/booking/address", reservation_id=2))["result"]
    assert r["quelle"] is None and not any(r["adresse"].values())