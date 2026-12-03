"""Statistik-Werkbank (stats.py): Baukasten-Abfrage und Pace-Modell ohne HA."""
from datetime import date

import pytest

from custom_components.smoobu.analytics import as_of, build_records
from custom_components.smoobu.stats import gaps, message_counts, pace, query, ranking, response_times, service, storno
from tests.test_analytics import costs, bk

TODAY = date(2026, 11, 16)


def recs(*bookings):
    return build_records(bookings, costs, [], TODAY)


R = recs(
    # 2025: Direkt Fr–So 2 Nächte 200 €, angelegt 01.02.2025
    bk(1, "2025-03-07", "2025-03-09", "Direct booking", 200, **{"created-at": "2025-02-01 10:00"}),
    # 2025: Airbnb, angelegt 01.12.2025 → Nachbuchung nach Stichtag 16.11.2025
    bk(2, "2025-12-20", "2025-12-22", "Airbnb", 300, **{"created-at": "2025-12-01 10:00"}),
    # 2026: Booking 3 Nächte 300 €, angelegt 01.01.2026
    bk(3, "2026-03-06", "2026-03-09", "Booking.com", 300, **{"created-at": "2026-01-01 10:00"}),
    # 2026: storniert
    bk(4, "2026-04-10", "2026-04-12", "Airbnb", 250, type="cancellation", **{"created-at": "2026-02-01 10:00"}),
)


def test_nacht_kennzahl_nach_wochentag():
    res = query(R, "naechte", "wochentag", date(2026, 1, 1), date(2027, 1, 1))
    werte = {z["fach"]: z["werte"]["Gesamt"]["wert"] for z in res["zeilen"]}
    assert werte["Fr"] == 1 and werte["Sa"] == 1 and werte["So"] == 1 and werte["Mo"] == 0
    # feste Reihenfolge Mo … So
    assert [z["fach"] for z in res["zeilen"]][:2] == ["Mo", "Di"]


def test_auslastung_je_monat_und_kanal_anteil():
    res = query(R, "auslastung", "monat", date(2026, 3, 1), date(2026, 4, 1))
    assert res["zeilen"][0]["werte"]["Gesamt"]["wert"] == round(3 / 31 * 100, 1)
    res = query(R, "umsatz", "kanal", date(2025, 1, 1), date(2027, 1, 1))
    werte = {z["fach"]: z["werte"]["Gesamt"] for z in res["zeilen"]}
    assert werte["Booking.com"]["wert"] == 300 and werte["Booking.com"]["wenig_daten"]
    assert "Airbnb" in werte  # Airbnb 2025 zählt, Storno 2026 nicht


def test_buchungs_kennzahlen_und_aufteilung():
    res = query(R, "stornoquote", "jahr", date(2025, 1, 1), date(2027, 1, 1))
    werte = {z["fach"]: z["werte"]["Gesamt"]["wert"] for z in res["zeilen"]}
    assert werte["2026"] == 50.0 and werte["2025"] == 0.0
    res = query(R, "buchungen", "jahr", date(2025, 1, 1), date(2027, 1, 1), split="kanal")
    assert set(res["serien"]) == {"Airbnb", "Booking.com", "Direct booking"}


def test_filter_und_fehler():
    res = query(R, "buchungen", "gesamt", date(2025, 1, 1), date(2027, 1, 1), filters={"min_naechte": 3})
    assert res["zeilen"][0]["werte"]["Gesamt"]["wert"] == 1
    with pytest.raises(ValueError):
        query(R, "gibtsnicht", "monat", date(2026, 1, 1), date(2027, 1, 1))


def test_pace_prognose_mit_nachbuchung():
    res = pace(R, 2026, TODAY, compare_years=1)
    assert res["prognose"]["gebucht"] == 300
    # Vorjahr: Stand 16.11.2025 = 200, Endstand 500 → Nachbuchung 300
    assert res["vergleich"][0]["nachbuchung"] == 300
    assert res["prognose"]["wahrscheinlich"] == 600
    assert res["vorjahr_stichtag"] == 200 and res["veraenderung_prozent"] == 50.0
    kurve = res["kurven"]["2026"]
    assert kurve[-1]["heute"] and kurve[-1]["wert"] == 300
    assert len(res["kurven"]["2025"]) == 24


def test_query_mit_stichtag():
    """Vergleich „Stichtag Vorjahr“ (Teil 2): Buchungsstand am 16.11.2025 kennt Buchung 2 noch nicht."""
    voll = query(R, "umsatz", "gesamt", date(2025, 1, 1), date(2026, 1, 1))
    stand = query(as_of(R, date(2025, 11, 16)), "umsatz", "gesamt", date(2025, 1, 1), date(2026, 1, 1))
    assert voll["zeilen"][0]["werte"]["Gesamt"]["wert"] == 500
    assert stand["zeilen"][0]["werte"]["Gesamt"]["wert"] == 200


G = recs(
    bk(11, "2026-05-01", "2026-05-04", "Airbnb", 300, **{"created-at": "2026-03-01 10:00"}),
    bk(12, "2026-05-06", "2026-05-10", "Booking.com", 400, **{"created-at": "2026-03-02 10:00"}),
    # Storno 05.–06.05., Änderungsdatum 20.04. → Storno-Vorlauf 15 Tage; Nächte danach nicht wiederbelegt
    bk(13, "2026-05-04", "2026-05-06", "Booking.com", 200, type="cancellation",
       **{"created-at": "2026-03-03 10:00", "modifiedAt": "2026-04-20 08:00:00"}),
)


def test_luecken_tagespreis_und_schaetzung():
    rates = {"2026-05-04": {"price": 90, "min_length_of_stay": 3}, "2026-05-05": {"price": 95, "min_length_of_stay": 3}}
    res = gaps(G, date(2026, 5, 1), date(2026, 6, 1), date(2026, 4, 1), rates_now=rates)
    (g,) = res["luecken"]
    assert g["naechte"] == 2 and g["wert"] == 185 and g["zu_kurz"] and g["quelle"] == "tagespreis"
    assert res["kommend"]["zu_kurz"] == 1 and res["vorschlaege"][0]["mindestaufenthalt"] == 3
    # Rückblick ohne gespeicherte Preise: Ø-Monatspreis Mai = 700 € / 7 Nächte = 100 €
    res = gaps(G, date(2026, 5, 1), date(2026, 6, 1), date(2026, 6, 1))
    (g,) = res["luecken"]
    assert g["vergangen"] and g["quelle"] == "geschaetzt" and g["wert"] == 200 and g["mindestaufenthalt"] is None
    # gespeicherte Historie hat Vorrang vor der Schätzung
    hist = {"2026-05-04": [80, 2], "2026-05-05": [80, 2]}
    (g,) = gaps(G, date(2026, 5, 1), date(2026, 6, 1), date(2026, 6, 1), price_history=hist)["luecken"]
    assert g["wert"] == 160 and not g["zu_kurz"] and g["quelle"] == "tagespreis"


def test_storno_auswertung():
    res = storno(G, date(2026, 5, 1), date(2026, 6, 1))
    assert res["stornos"] == 1 and res["buchungen"] == 3 and res["ausfall"] == 200
    assert res["wiederbelegt_naechte"] == 0 and res["vorlauf_median"] == 14
    booking = next(k for k in res["kanaele"] if k["kanal"] == "Booking.com")
    assert booking["quote"] == 50.0 and booking["wenig_daten"]


def test_antwortzeiten_und_service():
    msgs = [
        {"id": 1, "type": 1, "createdAt": "2026-05-01 10:00:00"},
        {"id": 2, "type": 1, "createdAt": "2026-05-01 10:20:00"},  # zweite Gastnachricht am Stück
        {"id": 3, "type": 2, "createdAt": "2026-05-01 10:45:00"},
        {"id": 4, "type": 2, "createdAt": "2026-05-02 09:00:00"},  # Nachricht ohne Frage
        {"id": 5, "type": "1", "createdAt": "2026-05-03 08:00:00"},
        {"id": 6, "type": 2, "createdAt": "2026-05-03 11:00:00"},
    ]
    assert response_times(msgs) == [45.0, 180.0]
    res = service(G, {"11": {"minuten": [45.0, 180.0]}}, date(2026, 5, 1), date(2026, 6, 1))
    assert res["gesamt"]["median"] == 112.5 and res["gesamt"]["unter_1h"] == 50.0
    assert res["buchungen"] == 3 and res["geladen"] == 1  # Stornos haben auch Nachrichten


def test_kommunikationsaufwand_je_kanal():
    """v1.17.1 (Wunsch Betreiber): welche Portal-Gäste brauchen die meiste Kommunikation – je Kanal, nicht je Gast."""
    msgs = [
        {"id": 1, "type": 1}, {"id": 2, "type": 1},  # zwei Gastnachrichten am Stück = ein Anliegen
        {"id": 3, "type": 2},
        {"id": 4, "type": 2},  # eigene Nachricht ohne Anlass zählt nicht
        {"id": 5, "type": "1"},  # zweites Anliegen (type als Text)
    ]
    assert message_counts(msgs) == {"gast": 3, "anliegen": 2, "alle": 5}
    assert message_counts([{"id": 1, "type": 2}]) == {"gast": 0, "anliegen": 0, "alle": 1}
    resp = {"11": {"minuten": [], "gast": 3, "anliegen": 2, "alle": 5},
            "12": {"minuten": [], "gast": 0, "anliegen": 0, "alle": 1},  # nur Willkommensnachricht → zählt (0 Anliegen)
            "13": {"minuten": []}}  # ohne Zähler (noch nicht nachgeladen) → nicht im Aufwand
    # Buchung ganz ohne Verlauf (Smoobu-Historie fehlt) zählt nicht als „0 Anliegen“
    ohne = service(G, {**resp, "12": {"minuten": [], "gast": 0, "anliegen": 0, "alle": 0}}, date(2026, 5, 1), date(2026, 6, 1))
    assert ohne["aufwand"]["gesamt"]["buchungen"] == 1
    res = service(G, resp, date(2026, 5, 1), date(2026, 6, 1))
    auf = res["aufwand"]
    assert auf["gesamt"]["buchungen"] == 2 and auf["gesamt"]["anliegen_je_buchung"] == 1.0
    assert sum(k["buchungen"] for k in auf["kanaele"]) == 2
    airbnb, booking = auf["kanaele"]  # absteigend nach Anliegen je Buchung
    assert airbnb["kanal"] == "Airbnb" and airbnb["anliegen_je_buchung"] == 2.0 and airbnb["index"] == 200
    assert airbnb["gast_je_buchung"] == 3.0 and airbnb["anteil_mit_nachricht"] == 100.0 and airbnb["wenig_daten"]
    assert booking["kanal"] == "Booking.com" and booking["anliegen_je_buchung"] == 0.0 and booking["index"] == 0


def test_buchungszeitpunkt_matrix():
    """Aufenthaltsmonat × Monate vorher (Wunsch Betreiber): Nächte im März 2026, gebucht im Januar → „2 Monate“."""
    res = query(R, "naechte", "monat_im_jahr", date(2026, 1, 1), date(2027, 1, 1), split="vorlauf_monate")
    maerz = next(z for z in res["zeilen"] if z["fach"] == "03")
    assert maerz["werte"]["2 Monate"]["wert"] == 3
    res = query(R, "buchungen", "buchungsmonat_im_jahr", date(2025, 1, 1), date(2027, 1, 1))
    werte = {z["fach"]: z["werte"]["Gesamt"]["wert"] for z in res["zeilen"]}
    assert werte["02"] == 1 and werte["12"] == 1 and werte["01"] == 1


def test_gesperrte_naechte_nicht_verfuegbar():
    """Entscheidung 17.11.2026: gesperrte Nächte werden von den verfügbaren abgezogen und gesondert ausgewiesen."""
    r = recs(
        bk(10, "2026-03-06", "2026-03-09", "Booking.com", 300),
        # Sperre 10 Nächte im März (Eigennutzung), stornierte Sperre zählt nicht
        {"id": 11, "arrival": "2026-03-20", "departure": "2026-03-30", "channel": {"id": 9, "name": "Blocked"},
         "apartment": {"id": 1}, "is-blocked-booking": True},
        {"id": 12, "arrival": "2026-03-01", "departure": "2026-03-05", "channel": {"id": 9, "name": "Blocked"},
         "apartment": {"id": 1}, "is-blocked-booking": True, "type": "cancellation"},
    )
    res = query(r, "auslastung", "monat", date(2026, 3, 1), date(2026, 4, 1))
    zelle = res["zeilen"][0]["werte"]["Gesamt"]
    assert zelle["verfuegbar"] == 21 and zelle["gesperrt"] == 10
    assert zelle["wert"] == round(3 / 21 * 100, 1)
    res = query(r, "revpar", "gesamt", date(2026, 3, 1), date(2026, 4, 1))
    assert res["zeilen"][0]["werte"]["Gesamt"]["wert"] == round(300 / 21, 2)
    # Kanalfilter ändert die Sperre nicht (sie gehört der Wohnung)
    res = query(r, "revpar", "gesamt", date(2026, 3, 1), date(2026, 4, 1), channels=["Booking.com"])
    assert res["zeilen"][0]["werte"]["Gesamt"]["gesperrt"] == 10


def test_naechte_nach_gaeste_merkmalen():
    """Modul Gäste (v1.18.0b7): Nächte je Personen/Hund/Stammgast/Sprache – Summe = alle Nächte im Zeitraum."""
    s, e = date(2026, 1, 1), date(2027, 1, 1)
    total = query(R, "naechte", "gesamt", s, e)["zeilen"][0]["werte"]["Gesamt"]["wert"]
    for dim in ("personen", "hund", "stammgast", "sprache"):
        res = query(R, "naechte", dim, s, e)
        assert sum(z["werte"]["Gesamt"]["wert"] or 0 for z in res["zeilen"]) == total == 3


# ---- v1.18.0b7: Ehrentafel ----
def _rank_recs():
    """6 abgeschlossene Aufenthalte im Okt. 2026 mit klaren Profilen (Beispielnamen)."""
    return recs(
        # Traumgast: teuer, pünktlich, früh gebucht, keine Nachrichten
        bk(11, "2026-10-01", "2026-10-04", "Direct booking", 450, **{"guest-name": "Anna Muster", "check-in": "16:00",
           "check-out": "11:00", "created-at": "2026-06-01 10:00"}),
        # Albtraum: billig, 1 Nacht, 13 Uhr Check-in, 14 Uhr Check-out, viele Nachrichten, Portal
        bk(12, "2026-10-05", "2026-10-06", "Booking.com", 50, **{"guest-name": "Bert Beispiel", "check-in": "13:00",
           "check-out": "14:00", "created-at": "2026-10-04 22:00"}),
        bk(13, "2026-10-07", "2026-10-09", "Airbnb", 180, **{"guest-name": "Carla Test", "created-at": "2026-09-01 10:00"}),
        bk(14, "2026-10-10", "2026-10-13", "Direct booking", 240, **{"guest-name": "Dora Probe", "created-at": "2026-09-20 10:00"}),
        bk(15, "2026-10-14", "2026-10-16", "Booking.com", 160, **{"guest-name": "Emil Platz", "created-at": "2026-10-01 10:00"}),
        bk(16, "2026-10-20", "2026-10-22", "Direct booking", 200, **{"guest-name": "Fritz Halter", "created-at": "2026-09-10 10:00"}),
        # storniert und noch nicht abgereist: zählen nicht
        bk(17, "2026-10-23", "2026-10-25", "Airbnb", 999, type="cancellation", **{"guest-name": "Gina Storno"}),
        bk(18, "2026-11-20", "2026-11-22", "Direct booking", 999, **{"guest-name": "Hugo Zukunft"}),
    )


RESP = {"11": {"gast": 0, "anliegen": 0, "alle": 3}, "12": {"gast": 9, "anliegen": 5, "alle": 14},
        "13": {"gast": 2, "anliegen": 1, "alle": 4}}


def test_ehrentafel_reihenfolge_und_filter():
    res = ranking(_rank_recs(), RESP, date(2026, 10, 1), date(2026, 11, 1), date(2026, 11, 16))
    assert res["gaeste"] == 6 and not res["zu_wenig"]
    assert res["goldene_fussmatte"][0]["id"] == 11
    assert res["rostige_kloburste"][0]["id"] == 12
    bert = res["rostige_kloburste"][0]
    assert bert["extra_stunden"] == 6.0  # 3 h früher + 3 h später
    assert bert["name"] == "Bert B."
    ids = {g["id"] for g in res["goldene_fussmatte"] + res["rostige_kloburste"]}
    assert not ids & {17, 18}
    # niemand steht auf beiden Listen
    assert not {g["id"] for g in res["goldene_fussmatte"]} & {g["id"] for g in res["rostige_kloburste"]}
    assert res["abdeckung"] == {"uhrzeit": 2, "nachrichten": 3}


def test_ehrentafel_fehlende_werte_neutral_und_zu_wenig():
    res = ranking(_rank_recs(), {}, date(2026, 10, 1), date(2026, 10, 10), date(2026, 11, 16))
    assert res["gaeste"] == 3 and res["zu_wenig"]
    carla = next(g for g in res["goldene_fussmatte"] + res["rostige_kloburste"] if g["id"] == 13)
    crit = carla["gold"]["kriterien"]
    assert crit["ruhe"] == 50.0 and crit["puenktlich"] == 50.0


def test_sperre_wegen_reinigung():
    """v1.21.0b8: Sperrnächte wegen später geplanter Reinigung gesondert (Titel oder Notiz der Integration)."""
    from datetime import date as _d

    from custom_components.smoobu.analytics import analyze, is_cleaning_block

    def blk(i, a, b, titel=None, notiz=None):
        return {"id": i, "blockiert": True, "storniert": False, "anreise": a, "abreise": b, "sperre_titel": titel, "notiz": notiz}

    recs = [blk(1, "2026-11-02", "2026-11-04", titel="Reinigung geplant"),
            blk(2, "2026-11-10", "2026-11-11", notiz="Reinigung geplant (HA) · 2:2026-11-10"),
            blk(3, "2026-11-20", "2026-11-25", titel="Eigennutzung")]
    assert [is_cleaning_block(r) for r in recs] == [True, True, False]
    res = analyze(recs, _d(2026, 11, 1), _d(2026, 12, 1))
    assert res["gesperrt_naechte"] == 8 and res["gesperrt_reinigung_naechte"] == 3
