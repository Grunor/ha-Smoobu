"""v1.22.0b3: Lexware-Statistiken (Demodaten)."""

from datetime import date

from custom_components.smoobu import lexware_stats as ls
from custom_components.smoobu.const import DOMAIN

from .test_lexware import RULES, _call
from .test_smoobu import setup  # noqa: F401  (Fixture)

T = date(2027, 3, 15)
S, E = date(2027, 1, 1), date(2027, 12, 31)
RECS = [
    {"id": 1, "gast": "Max Mustermann", "anreise": "2027-02-10", "abreise": "2027-02-12", "brutto": 200.0, "kanal": "Website"},
    {"id": 2, "gast": "Erika Beispiel", "anreise": "2027-02-20", "abreise": "2027-02-22", "brutto": 150.0, "kanal": "Airbnb"},
    {"id": 3, "gast": "Storno Gast", "anreise": "2027-04-01", "abreise": "2027-04-03", "brutto": 0.0, "storniert": True},
    {"id": 4, "gast": "Gebühr Gast", "anreise": "2027-05-01", "abreise": "2027-05-03", "brutto": 80.0, "storniert": True},
]
RECH = {
    "1": {"rechnung_id": "a", "status": "paid", "erstellt": "2027-01-20", "summe": 215.0, "gruppe": "direkt", "nummer": "RE-1",
          "zahlung_status": "paid", "bezahlt_seit": "2027-02-10",
          "zahlungen": [{"betrag": 100, "datum": "2027-01-22"}, {"betrag": 115, "datum": "2027-02-10"}]},
    "3": {"rechnung_id": "c", "status": "open", "erstellt": "2027-01-05", "summe": 300.0, "gruppe": "direkt",
          "zahlungen": [{"betrag": 150, "datum": "2027-01-06"}]},
}
VOUCHERS = [
    {"id": "a", "voucherType": "invoice", "voucherStatus": "paid", "voucherDate": "2027-01-20", "totalAmount": 215, "openAmount": 0},
    {"id": "b", "voucherType": "invoice", "voucherStatus": "open", "voucherDate": "2027-03-01", "dueDate": "2027-03-05",
     "totalAmount": 99, "openAmount": 99, "contactName": "Unbekannt", "voucherNumber": "RE-9"},
    {"id": "v", "voucherType": "invoice", "voucherStatus": "voided", "voucherDate": "2027-02-01", "totalAmount": 50},
    {"id": "g", "voucherType": "creditnote", "voucherStatus": "open", "voucherDate": "2027-02-05", "totalAmount": 15},
]
DETAILS = {"a": {"lineItems": [{"type": "custom", "name": "Übernachtung", "quantity": 2, "lineItemAmount": 200},
                               {"type": "custom", "name": "Sonderreinigung Hund", "quantity": 1, "lineItemAmount": 15}],
                 "taxAmounts": [{"taxRatePercentage": 7, "netAmount": 200.93, "taxAmount": 14.07}]},
           "g": {"taxAmounts": [{"taxRatePercentage": 7, "netAmount": 14.02, "taxAmount": 0.98}]}}


def test_statistiken():
    out = ls.build(vouchers=VOUCHERS, details=DETAILS, rechnungen=RECH, records=RECS, start=S, end=E, today=T, active_since=date(2027, 1, 1))
    z = out["zahlungsmoral"]["direkt"]
    assert z["rechnungen"] == 2 and z["tage_erste_zahlung_median"] == 1.5 and z["tage_vollstaendig_median"] == 21 and z["erst_ab_anreise_prozent"] == 100
    op = out["offene_posten"]
    assert op["offen"] == 99 and op["ueberfaellig"] == 99 and op["liste_ueberfaellig"][0]["nummer"] == "RE-9"
    ab = out["abgleich"]
    assert [x["buchung_id"] for x in ab["ohne_rechnung"]] == [2]  # Stornos nicht (Smoobu lässt den Preis stehen)
    assert [x["id"] for x in ab["ohne_buchung"]] == ["b"]
    assert ab["abweichung"][0]["differenz"] == 15.0 and len(ab["abweichung"]) == 1  # Storno (Buchung 3) nicht
    assert {x["monat"]: x["eingang"] for x in out["einnahmen"]} == {"2027-01": 250.0, "2027-02": 115.0}

    assert out["zusatzleistungen"][1] == {"position": "Sonderreinigung Hund", "betrag": 15.0, "menge": 1.0, "rechnungen": 1}
    st = out["stornos"]
    assert st["storniert_anzahl"] == 1 and st["gutschriften_betrag"] == 15 and st["einbehalten_betrag"] == 150
    assert st["stornogebuehren_betrag"] == 80 and st["stornogebuehren_buchungen"] == 1
    assert out["umsatzsteuer"] == [{"quartal": "2027-Q1", "satz": 7.0, "netto": 186.91, "steuer": 13.09}]


async def test_statistik_websocket(hass, setup, hass_ws_client):  # noqa: F811
    entry = hass.config_entries.async_entries(DOMAIN)[0]
    ws = await hass_ws_client(hass)
    r = await _call(ws, 1, type="smoobu/lexware/stats", start="2026-01-01", end="2026-12-31")
    assert r["error"]["code"] == "disabled"
    await _call(ws, 2, type="smoobu/settings/set", entry_id=entry.entry_id,
                changes={"lexware_enabled": True, "lexware_mock": True, "lexware_rules": RULES})
    await hass.async_block_till_done()
    lex = hass.config_entries.async_entries(DOMAIN)[0].runtime_data.lexware
    res = await lex.create(2)
    lex.client.finalize(res["id"], res["summe"])
    r = await _call(ws, 3, type="smoobu/lexware/stats", start="2020-01-01", end="2030-12-31")
    assert r["success"], r
    assert r["result"]["offene_posten"]["anzahl"] == 1 and "zahlungsmoral" in r["result"]
