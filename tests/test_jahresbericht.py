"""v1.23.0b1 (#13): Jahresbericht – Zuordnung je Nacht, Jahreswechsel, Stornos mit Preis. Nur Demodaten."""

from custom_components.smoobu import jahresbericht


def _r(**kw):
    base = {"blockiert": False, "storniert": False, "kanal": "Direkt", "brutto": 0.0, "netto": 0.0, "kurtaxe": 0, "naechte": 0}
    return {**base, **kw}


def test_report():
    recs = [
        # 2 Nächte im Dezember, 2 im Januar des Folgejahres
        _r(anreise="2026-12-30", abreise="2027-01-03", naechte=4, brutto=400.0, netto=360.0, kurtaxe=8, ust=26.17,
           var_naechte=[10, 10, 10, 10], kanal="Portal A"),
        _r(anreise="2026-03-01", abreise="2026-03-03", naechte=2, brutto=200.0, netto=200.0),
        _r(anreise="2026-05-01", abreise="2026-05-03", naechte=2, brutto=50.0, netto=50.0, storniert=True),
        _r(anreise="2026-06-01", abreise="2026-06-05", naechte=4, blockiert=True, brutto=999.0),
    ]
    r = jahresbericht.report(recs, 2026)
    dez, mrz, mai = r["monate"][11], r["monate"][2], r["monate"][4]
    assert dez["naechte"] == 2 and dez["umsatz"] == 200.0 and dez["provision"] == 20.0 and dez["kurtaxe"] == 4.0
    assert dez["var_kosten"] == 20.0 and dez["anreisen"] == 1
    assert mrz["erloes"] == 200.0 and mai["storno_umsatz"] == 50.0 and mai["naechte"] == 0
    assert r["summe"]["umsatz"] == 400.0 and r["summe"]["naechte"] == 4
    assert {k["kanal"] for k in r["kanaele"]} == {"Direkt", "Portal A"}
    # Folgejahr: Rest des Aufenthalts, keine Anreise
    nxt = jahresbericht.report(recs, 2027)
    assert nxt["monate"][0]["naechte"] == 2 and nxt["monate"][0]["anreisen"] == 0 and nxt["summe"]["umsatz"] == 200.0

