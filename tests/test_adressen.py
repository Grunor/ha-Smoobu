"""v1.22.0b1: Anschrift aus dem Smoobu-Gast (#26), Autovervollständigung (#30), Lexware-Abgleich (#27),
Preis ändern (#28), eigene Adresse der Gästemappe (#31). Nur Demodaten."""

from datetime import date

import pytest

from custom_components.smoobu import adressen, adresssuche, lexware_abgleich as abgleich, lexware_kontakt as kontakt
from custom_components.smoobu.const import DOMAIN
from custom_components.smoobu.gaestemappe import validate_base_url

from .test_lexware import RULES, _call
from .test_smoobu import BASE, setup  # noqa: F401  (Fixture)

GUEST = {"id": 501, "firstName": "Max", "lastName": "Mustermann",
         "address": {"street": "Musterweg 1", "postalCode": "12345", "city": "Musterstadt", "country": "Deutschland"}}


def test_anschrift_logik():
    a = adressen.from_smoobu(GUEST)
    assert a == {"strasse": "Musterweg 1", "plz": "12345", "ort": "Musterstadt", "land": "Deutschland"}
    assert adressen.from_smoobu({}) == {"strasse": "", "plz": "", "ort": "", "land": ""}
    assert adressen.complete(a) and not adressen.complete({"strasse": "Weg 1"})
    # eigene Anschrift hat ganz Vorrang (keine Mischadressen)
    addr, src = adressen.merge({"ort": "Andere Stadt"}, a)
    assert src == "eigene" and addr["strasse"] == "" and addr["ort"] == "Andere Stadt"
    assert adressen.merge({}, a)[1] == "smoobu" and adressen.merge(None, None)[1] is None


def test_kontakt_nur_land_wird_vervollstaendigt():
    g = {"vorname": "Max", "nachname": "Mustermann", "name": "Max Mustermann", "email": "", "telefon": "",
         "strasse": "Musterweg 1", "plz": "12345", "ort": "Musterstadt", "land": "DE"}
    only_country = {"id": "c1", "version": 1, "person": {"lastName": "Mustermann"}, "addresses": {"billing": [{"countryCode": "DE"}]}}
    upd = kontakt.with_billing_address(only_country, g)
    assert upd["addresses"]["billing"] == [{"street": "Musterweg 1", "zip": "12345", "city": "Musterstadt", "countryCode": "DE"}]
    full = {**only_country, "addresses": {"billing": [{"street": "Alt 2", "city": "X", "countryCode": "DE"}]}}
    assert kontakt.with_billing_address(full, g) is None  # vorhandene Anschrift nie überschreiben
    assert kontakt.with_billing_address(only_country, {**g, "strasse": ""}) is None  # ohne Straße nichts ändern


def test_adresssuche_offline_und_photon():
    table = {"DE": {"12345": ["Musterstadt"], "12346": ["Musterdorf", "Beispielhausen"]}}
    assert adresssuche.offline(table, "DE", plz="12345")["orte"] == ["Musterstadt"]
    assert {x["plz"] for x in adresssuche.offline(table, "DE", plz="123")["vorschlaege"]} == {"12345", "12346"}
    assert adresssuche.offline(table, "de", ort="beisp")["vorschlaege"] == [{"plz": "12346", "ort": "Beispielhausen"}]
    assert adresssuche.offline(table, "AT", plz="12345") == {"orte": [], "vorschlaege": []}
    data = {"features": [
        {"properties": {"osm_key": "highway", "type": "street", "name": "Musterweg", "postcode": "12345", "city": "Musterstadt", "countrycode": "DE"}},
        {"properties": {"osm_key": "highway", "type": "street", "name": "Musterweg", "postcode": "12345", "city": "Musterstadt", "countrycode": "DE"}},
        {"properties": {"street": "Beispielstraße", "housenumber": "7", "postcode": "12346", "village": "Musterdorf", "countrycode": "de"}},
        {"properties": {"osm_key": "amenity", "name": "Café"}},
    ]}
    assert adresssuche.parse_photon(data) == [
        {"strasse": "Musterweg", "plz": "12345", "ort": "Musterstadt", "land": "DE"},
        {"strasse": "Beispielstraße 7", "plz": "12346", "ort": "Musterdorf", "land": "DE"}]


def test_eingebaute_plz_tabelle():
    t = adresssuche._load()
    assert set(t) == {"DE", "AT", "CH"} and len(t["DE"]) > 8000 and "Berlin" in t["DE"]["10115"]


def test_abgleich_eindeutig():
    rec = {"id": 2, "gast": "Max Mustermann", "erstellt": "2026-11-20", "anreise": "2026-12-01", "abreise": "2026-12-04", "brutto": 180.0}
    v = lambda i, name, total, day, st="open": {"id": i, "contactName": name, "totalAmount": total, "voucherDate": day,  # noqa: E731
                                              "voucherStatus": st, "voucherType": "invoice"}
    one = [v("a", "Mustermann, Max", 180.0, "2026-11-25T00:00:00.000+01:00"), v("b", "Erika Beispiel", 180.0, "2026-11-25")]
    assert abgleich.match(rec, one, set())["id"] == "a"  # „Nachname, Vorname“ zählt
    assert abgleich.match(rec, one, {"a"}) is None  # schon zugeordnet
    two = [v("a", "Max Mustermann", 150.0, "2026-11-25"), v("c", "Max Mustermann", 180.0, "2026-12-04")]
    assert abgleich.match(rec, two, set())["id"] == "c"  # mehrere → der mit passendem Betrag
    two_same = [v("a", "Max Mustermann", 180.0, "2026-11-25"), v("c", "Max Mustermann", 180.0, "2026-12-04")]
    assert abgleich.match(rec, two_same, set()) is None  # mehrdeutig → nicht raten
    assert abgleich.match(rec, [v("x", "Max Mustermann", 180.0, "2027-03-01")], set()) is None  # außerhalb des Zeitfensters
    assert abgleich.match(rec, [v("y", "Max Mustermann", 180.0, "2026-11-25", "voided")], set()) is None


def test_eigene_adresse_gaestemappe():
    assert validate_base_url("") == ""
    assert validate_base_url(" https://gaeste.example.de/ ") == "https://gaeste.example.de"
    assert validate_base_url("https://example.de/mappe") == "https://example.de/mappe"
    for bad in ("http://example.de", "https://example.de/?a=1", "ftp://x", "https://user@example.de", "example.de"):
        with pytest.raises(ValueError):
            validate_base_url(bad)


async def test_anschrift_aus_smoobu_gast_und_lexware(hass, setup, aioclient_mock, hass_ws_client):  # noqa: F811
    """Ende zu Ende: Anschrift kommt aus dem Smoobu-Gast in die Vorschau und in den Lexware-Kontakt;
    in Lexware selbst geschriebene Rechnung wird automatisch zugeordnet; Zuordnung lösen/von Hand."""
    entry = hass.config_entries.async_entries(DOMAIN)[0]
    aioclient_mock.get(f"{BASE}/api/guests/501", json=GUEST)
    ws = await hass_ws_client(hass)
    res = await _call(ws, 1, type="smoobu/settings/set", entry_id=entry.entry_id,
                      changes={"lexware_enabled": True, "lexware_mock": True, "lexware_rules": RULES})
    assert res["result"]["ok"], res
    await hass.async_block_till_done()
    c = hass.config_entries.async_entries(DOMAIN)[0].runtime_data
    for items in c.data.records.values():  # Gast-ID wie bei echten Smoobu-Buchungen
        for r in items:
            if r["id"] == 2:
                r["gast_id"] = 501
    for items in c.data.bookings.values():
        for b in items:
            if b["id"] == 2:
                b["guestId"] = 501
    lex = c.lexware

    # „Anschrift fehlt“ erst nach dem Abruf; mit Gast-Anschrift keine Aufgabe
    assert await c.addresses.async_prefetch(date.today()) == 1
    assert not [x for x in c.addresses.missing(date.today()) if x["buchung_id"] == 2]

    # Vorschau: Anschrift aus dem Smoobu-Gast
    p = (await _call(ws, 2, type="smoobu/lexware/preview", entry_id=entry.entry_id, reservation_id=2))["result"]
    assert p["gast"]["strasse"] == "Musterweg 1" and p["adresse_quelle"] == "smoobu" and "adresse_fehlt" not in p["warnungen"]
    res = await _call(ws, 3, type="smoobu/lexware/create", entry_id=entry.entry_id, reservation_id=2)
    assert res["success"], res
    inv = lex.client.invoices_data[res["result"]["id"]]
    billing = lex.client.contacts_data[inv["address"]["contactId"]]["addresses"]["billing"][0]
    assert billing == {"street": "Musterweg 1", "zip": "12345", "city": "Musterstadt", "countryCode": "DE"}

    # Zuordnung lösen (Rechnung bleibt in Lexware) und wieder von Hand zuordnen
    st = (await _call(ws, 4, type="smoobu/lexware/link", entry_id=entry.entry_id, reservation_id=2, rechnung_id=None))["result"]
    assert st["status"] == "keine"
    cands = (await _call(ws, 5, type="smoobu/lexware/candidates", entry_id=entry.entry_id, reservation_id=2))["result"]["rechnungen"]
    assert cands and cands[0]["id"] == res["result"]["id"]
    st = (await _call(ws, 6, type="smoobu/lexware/link", entry_id=entry.entry_id, reservation_id=2, rechnung_id=cands[0]["id"]))["result"]
    assert st["zuordnung"] == "von_hand" and st["status"] == "entwurf"

    # In Lexware selbst geschriebene Rechnung (Portalbuchung 1) → automatisch zugeordnet, Stand verfolgt
    lex.data["aktiv_seit"] = "2026-11-01"
    iid = lex.client.add_invoice("Anna Beispiel", 300.0, date.today())
    await lex.async_poll()
    rec = lex.data["rechnungen"]["1"]
    assert rec["rechnung_id"] == iid and rec["zuordnung"] == "automatisch" and rec["status"] == "open"
    lex.client.pay(iid, 300.0)
    await lex.async_poll()
    assert lex.evaluate(1)["status"] == "bezahlt"


async def test_preis_aendern(hass, setup, aioclient_mock, hass_ws_client):  # noqa: F811
    ws = await hass_ws_client(hass)
    r = await _call(ws, 1, type="smoobu/booking/price", reservation_id=1, preis=10)
    assert r["error"]["code"] == "not_supported"  # Portal
    aioclient_mock.clear_requests()
    aioclient_mock.put(f"{BASE}/api/reservations/2", json={})
    aioclient_mock.get(f"{BASE}/api/reservations/2", json={"id": 2, "price": 400.0, "prepayment": 100})
    r = (await _call(ws, 2, type="smoobu/booking/price", reservation_id=2, preis=400, anzahlung=100))["result"]
    assert r["gespeichert"] is True and r["preis"] == 400.0
    r = await _call(ws, 3, type="smoobu/booking/price", reservation_id=2, preis=50, anzahlung=60)
    assert r["error"]["code"] == "invalid_format"


async def test_abschlag_und_schlussrechnung(hass, setup, hass_ws_client):  # noqa: F811
    """v1.22.0b2: Abschlagsrechnung zuerst (nur Anzahlung), dann Schlussrechnung → bezahlt; Abschlag bleibt sichtbar."""
    entry = hass.config_entries.async_entries(DOMAIN)[0]
    ws = await hass_ws_client(hass)
    res = await _call(ws, 1, type="smoobu/settings/set", entry_id=entry.entry_id,
                      changes={"lexware_enabled": True, "lexware_mock": True, "lexware_rules": RULES})
    assert res["result"]["ok"], res
    await hass.async_block_till_done()
    lex = hass.config_entries.async_entries(DOMAIN)[0].runtime_data.lexware
    m = lex.client
    lex.data["aktiv_seit"] = "2026-11-01"
    dp = m.add_invoice("Max Mustermann", 100.0, date.today(), kind="downpaymentinvoice")
    m.pay(dp, 100.0)
    await lex.async_poll()
    ev = lex.evaluate(2)
    assert ev["rechnung_id"] == dp and ev["nur_abschlag"] and ev["status"] == "anzahlung" and ev["offen"] == 350.5
    fin = m.add_invoice("Max Mustermann", 450.5, date.today())
    m.pay(fin, 450.5)
    await lex.async_poll()
    ev = lex.evaluate(2)
    assert ev["rechnung_id"] == fin and not ev["nur_abschlag"] and ev["status"] == "bezahlt"
    assert [a["id"] for a in ev["abschlaege"]] == [dp]


def test_stammgast_ueber_lexware_kontakt():
    rec = {"id": 2, "gast": "Max Mustermann", "erstellt": "2026-11-20", "anreise": "2026-12-01", "abreise": "2026-12-04", "brutto": 180.0}
    v = {"id": "x", "contactName": "Muster GmbH", "contactId": "c-7", "totalAmount": 180.0, "voucherDate": "2026-11-25",
         "voucherStatus": "open", "voucherType": "invoice"}
    assert abgleich.match(rec, [v], set()) is None  # Firmenname passt nicht zum Gastnamen
    assert abgleich.match(rec, [v], set(), contacts={"c-7"})["id"] == "x"  # früher schon dieser Kontakt


def test_rechnung_zum_aufenthalt_bei_stammgast():
    """v1.22.0b3: zwei Rechnungen an denselben Gast, keine mit Smoobu-Betrag → die zum Aufenthalt passende."""
    rec = {"id": 5, "gast": "Erika Beispiel", "erstellt": "2026-01-01", "anreise": "2026-12-27", "abreise": "2027-01-06", "brutto": 552.6}
    old = {"id": "alt", "contactName": "Erika Beispiel", "totalAmount": 205, "voucherDate": "2026-01-01", "voucherStatus": "paid", "voucherType": "invoice"}
    fin = {"id": "neu", "contactName": "Erika Beispiel", "totalAmount": 580.5, "voucherDate": "2026-12-27", "voucherStatus": "paid", "voucherType": "invoice"}
    assert abgleich.match(rec, [old, fin], set())["id"] == "neu"


async def test_alle_belege_und_abweichung(hass, setup, hass_ws_client):  # noqa: F811
    """v1.22.0b5: weitere Rechnung + Gutschrift zur Buchung; Summe aller Belege; Abweichung als Aufgabe."""
    entry = hass.config_entries.async_entries(DOMAIN)[0]
    ws = await hass_ws_client(hass)
    res = await _call(ws, 1, type="smoobu/settings/set", entry_id=entry.entry_id,
                      changes={"lexware_enabled": True, "lexware_mock": True, "lexware_rules": RULES})
    assert res["result"]["ok"], res
    await hass.async_block_till_done()
    lex = hass.config_entries.async_entries(DOMAIN)[0].runtime_data.lexware
    m = lex.client
    lex.data["aktiv_seit"] = "2026-11-01"
    main = m.add_invoice("Max Mustermann", 450.5, date.today())
    m.pay(main, 450.5)
    extra = m.add_invoice("Max Mustermann", 20.0, date.today())   # z. B. Wallbox-Strom nachträglich
    cn = m.add_invoice("Max Mustermann", 5.0, date.today(), kind="creditnote")
    await lex.async_poll()
    ev = lex.evaluate(2)
    ids = {a["id"] for a in ev["weitere"]}
    assert ev["rechnung_id"] in (main, extra) and len(ids) == 1 + 1 and cn in ids
    assert ev["belege_summe"] == 465.5 and ev["abweichung"] == 15.0
    tasks = (await _call(ws, 2, type="smoobu/lexware/tasks"))["result"]["aufgaben"]
    t = next(x for x in tasks if x["art"] == "abweichung" and x["buchung_id"] == 2)
    assert t["belege_summe"] == 465.5 and len(t["nummern"]) >= 2
