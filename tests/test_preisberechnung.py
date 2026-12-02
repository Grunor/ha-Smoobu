"""v1.21.0b4: Preisberechnung in der Maske „＋ → Buchung“ (Smoobu + Zusatzoptionen, Hundeanzahl, Rückfall)."""
from unittest.mock import patch

import pytest

from custom_components.smoobu import gaeste, neuanlage
from custom_components.smoobu.const import DOMAIN

from .test_neuanlage import _body, _call
from .test_smoobu import BASE, setup  # noqa: F401  (Fixture)

HUND = {"name": "Sonderreinigung Hund", "betrag": 10, "abrechnung": "hund", "max": 2}
HUND_NACHT = {"name": "Hund", "betrag": 5, "abrechnung": "hund_nacht", "max": 0}
FRUEH = {"name": "Frühstück", "betrag": 8, "abrechnung": "nacht", "max": 0}
BETT = {"name": "Babybett", "betrag": 15, "abrechnung": "pauschal", "max": 0}


def test_positionen():
    extras = neuanlage.validate_extras([HUND, HUND_NACHT, FRUEH, BETT])
    # Rechnung des Betreibers: 3 × 62 + Aufpreis 2. Person 3 × 10 + Endreinigung 10 = 226; dazu 1 Hund
    r = neuanlage.price_lines(3, 186.0, 226.0, extras, dogs=1, chosen=[3])
    assert [x["key"] for x in r["positionen"]] == ["naechte", "smoobu", "extra0", "extra1", "extra3"]
    assert r["positionen"][1]["betrag"] == 40.0
    assert r["positionen"][3]["menge"] == 3 and r["positionen"][3]["betrag"] == 15.0  # 1 Hund × 3 Nächte × 5 €
    assert r["summe"] == 226 + 10 + 15 + 15
    # Höchstzahl 2 Hunde (pauschal), je Nacht ohne Grenze
    r = neuanlage.price_lines(2, 100.0, 110.0, extras, dogs=3, chosen=[2])
    by = {x["key"]: x for x in r["positionen"]}
    assert by["extra0"]["menge"] == 2 and by["extra1"]["menge"] == 6 and by["extra2"]["betrag"] == 16.0
    # ohne Hund, nichts angehakt: nur Smoobu; Smoobu = Tagespreise → keine Differenzzeile
    r = neuanlage.price_lines(2, 100.0, 100.0, extras, dogs=0, chosen=[])
    assert [x["key"] for x in r["positionen"]] == ["naechte"] and r["summe"] == 100.0
    # nur Buchungstool bekannt / gar nichts bekannt
    assert neuanlage.price_lines(2, None, 120.0, [], 0, [])["positionen"][0]["text"] == "Aufenthalt (Smoobu)"
    assert neuanlage.price_lines(2, None, None, extras, 1, [0])["summe"] is None


def test_validierung_und_hundenotiz():
    assert neuanlage.validate_extras([{**FRUEH, "max": 5}])[0]["max"] == 0  # Höchstzahl nur bei Hunden
    for bad in ([{"name": "", "betrag": 1}], [{"name": "x", "betrag": -1}], [{"name": "x", "betrag": 1, "abrechnung": "woche"}], "x"):
        with pytest.raises(ValueError):
            neuanlage.validate_extras(bad)
    assert neuanlage.extras_from_options({"direct_extras": "kaputt"}) == []
    body = neuanlage.booking_body(1, 2, "2027-01-01", "2027-01-03", {"hunde": 2, "notiz": "Spät"})
    assert body["notice"] == "🐕 Mit 2 Hunden\nSpät"
    assert neuanlage.booking_body(1, 2, "2027-01-01", "2027-01-03", {"hund": True})["notice"] == "🐕 Mit Hund"


def test_mehrere_emails():
    recs = [{"id": 1, "gast": "Eva Neu", "vorname": "Eva", "anreise": "2025-01-01", "email": "eva@alt.example", "gast_id": 5},
            {"id": 2, "gast": "Eva Neu", "vorname": "Eva", "anreise": "2026-01-01", "email": "eva@neu.example", "gast_id": 5},
            {"id": 3, "gast": "Eva Neu", "vorname": "Eva", "anreise": "2026-06-01", "email": "EVA@neu.example", "gast_id": 5}]
    hit = gaeste.search(recs, "eva")[0]
    assert hit["email"] == "EVA@neu.example" and hit["emails"] == ["EVA@neu.example", "eva@alt.example"]


async def test_websocket(hass, setup, aioclient_mock, hass_ws_client):  # noqa: F811
    entry = hass.config_entries.async_entries(DOMAIN)[0]
    ws = await hass_ws_client(hass)
    res = await _call(ws, 1, type="smoobu/settings/set", entry_id=entry.entry_id, changes={"direct_extras": [HUND, BETT]})
    assert res["success"], res
    await hass.async_block_till_done()
    res = await _call(ws, 2, type="smoobu/settings/set", entry_id=entry.entry_id, changes={"direct_extras": [{"name": "", "betrag": 1}]})
    assert not res["success"] or res["result"].get("fehler")
    aioclient_mock.post(f"{BASE}/api/reservations", json={"id": 78})
    aioclient_mock.post(f"{BASE}/booking/checkApartmentAvailability", json={"availableApartments": [123], "prices": {"123": {"price": 412.5}}})
    q = {"type": "smoobu/booking/create", "art": "buchung", "anreise": "2026-11-28", "abreise": "2026-12-01", "erwachsene": 2}
    r = (await _call(ws, 3, **q, hunde=1, extras=[1]))["result"]
    assert [z["name"] for z in r["zusatzoptionen"]] == ["Sonderreinigung Hund", "Babybett"]
    keys = [x["key"] for x in r["preis_positionen"]]
    assert keys[-2:] == ["extra0", "extra1"] and r["preis_vorschlag"] == 412.5 + 10 + 15
    # Rückfall: Smoobu lehnt die Personenzahl ab → zweiter Abruf ohne Personen, Hinweis
    client = entry.runtime_data.client
    calls = []

    async def fake(user, arr, dep, apt, guests=None):
        calls.append(guests)
        if guests:
            return {"availableApartments": [], "errorMessages": {str(apt): {"message": "The number of guests exceeds the limit of the apartment."}}}
        return {"availableApartments": [apt], "prices": {str(apt): {"price": 300.0}}}

    with patch.object(client, "check_availability", side_effect=fake):
        r = (await _call(ws, 4, **{**q, "kinder": 3}))["result"]
    assert calls == [5, None] and r["hinweis_preis"] == "personen_fehlen" and r["preis_basis"] == "buchungstool"
    assert r["preis_vorschlag"] == 300.0 and r["hinweis_smoobu"].startswith("The number")
    # Speichern ohne Preisangabe übernimmt den Vorschlag inkl. Zusatzoptionen; Notiz mit Hundeanzahl
    r = (await _call(ws, 5, **q, vorname="Max", hunde=2, extras=[1], dry_run=False))["result"]
    body = _body([c for c in aioclient_mock.mock_calls if c[0] == "POST" and str(c[1]).endswith("/api/reservations")][-1])
    assert body["price"] == 412.5 + 20 + 15 and body["notice"] == "🐕 Mit 2 Hunden"
