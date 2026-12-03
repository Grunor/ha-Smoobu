"""v1.21.0b3: Stammgast-Vorschlag in der Maske „＋ → Buchung“ (gaeste.py, smoobu/guests/search).

Alle Namen und Kontaktdaten sind frei erfunden.
"""
from custom_components.smoobu import gaeste
from custom_components.smoobu.const import DOMAIN

from .test_smoobu import setup  # noqa: F401  (Fixture)


def _r(i, gast, anreise, **kw):
    first = gast.split()[0]
    return {"id": i, "gast": gast, "vorname": first, "anreise": anreise, "blockiert": False, "storniert": False, **kw}


def test_suche_und_zusammenfassung():
    recs = [
        _r(1, "Erika Probe", "2025-05-01", email="erika@example.org", telefon="+49 1", sprache="de", erwachsene=2, kinder=1,
           kanal="Booking.com", check_in="16:00:00"),
        # gleiche E-Mail, neuer: liefert Personen/Hund; Telefon fehlt → aus älterer Buchung
        _r(2, "Erika Probe", "2026-08-10", email="erika@example.org", erwachsene=3, kinder=0, hund=True, kanal="Direct booking",
           nachname="Probe"),
        # gleiche Gast-ID wie 2? nein – eigener Gast mit ähnlichem Vornamen
        _r(3, "Erik Test", "2026-01-03", email="erik@guest.booking.com", sprache="en-GB"),
        # Storno: macht bekannt, zählt nicht als Aufenthalt
        _r(4, "Paula Storno", "2026-03-01", storniert=True, telefon="+49 9"),
        {"id": 5, "gast": None, "blockiert": True, "storniert": False, "anreise": "2026-02-01"},  # Sperre
    ]
    assert gaeste.search(recs, "e") == []  # unter 2 Zeichen
    hits = gaeste.search(recs, "eri")
    assert [h["vorname"] for h in hits] == ["Erika", "Erik"]  # jüngster Aufenthalt zuerst
    erika = hits[0]
    assert erika["aufenthalte"] == 2 and erika["nachname"] == "Probe" and erika["telefon"] == "+49 1"
    assert erika["erwachsene"] == 3 and erika["kinder"] == 0 and erika["hund"] is True and erika["sprache"] == "de"
    assert erika["check_in"] == "16:00" and erika["zuletzt_kanal"] == "Direct booking" and not erika["email_portal"]
    erik = hits[1]
    assert erik["email_portal"] and erik["sprache"] == "en" and erik["nachname"] == "Test"
    # alle Wörter müssen passen, Reihenfolge egal, Groß-/Kleinschreibung egal
    assert [h["vorname"] for h in gaeste.search(recs, "PROBE erika")] == ["Erika"]
    assert gaeste.search(recs, "erika test") == []
    storno = gaeste.search(recs, "paula")[0]
    assert storno["aufenthalte"] == 0 and storno["zuletzt_storniert"] and storno["telefon"] == "+49 9"


def test_kette_ueber_merkmale():
    # A–B teilen die E-Mail, B–C die Gast-ID → ein Gast mit 3 Aufenthalten
    recs = [_r(1, "Lars Kette", "2024-01-01", email="lk@example.org"),
            _r(2, "Lars Kette", "2025-01-01", email="lk@example.org", gast_id=7),
            _r(3, "L. Kette", "2026-01-01", gast_id=7)]
    hits = gaeste.search(recs, "kette")
    assert len(hits) == 1 and hits[0]["aufenthalte"] == 3


def test_nachname_aus_vollem_namen():
    assert gaeste.last_name({"gast": "Anna Maria Beispiel", "vorname": "Anna Maria"}) == "Beispiel"
    assert gaeste.last_name({"gast": "Beispiel", "vorname": ""}) == "Beispiel"


async def test_websocket(hass, setup, hass_ws_client, hass_read_only_user, hass_read_only_access_token):  # noqa: F811
    entry = hass.config_entries.async_entries(DOMAIN)[0]
    hass.config_entries.async_update_entry(entry, options={**entry.options, "user_roles": {hass_read_only_user.id: "reinigung"}})
    await hass.async_block_till_done()
    ws = await hass_ws_client(hass)
    await ws.send_json({"id": 1, "type": "smoobu/guests/search", "suche": "anna"})
    res = (await ws.receive_json())["result"]["treffer"]
    assert res[0]["vorname"] == "Anna" and res[0]["nachname"] == "Beispiel" and res[0]["email"] == "a@b.de"
    # Reinigung ohne Recht „Gästedaten sehen“
    cleaner = await hass_ws_client(hass, hass_read_only_access_token)
    await cleaner.send_json({"id": 2, "type": "smoobu/guests/search", "suche": "anna"})
    assert (await cleaner.receive_json())["error"]["code"] == "unauthorized"


def test_vorschlag_mit_anschrift():
    """v1.21.0b9: jüngste bekannte Anschrift wird mit vorgeschlagen."""
    adr_alt = {"strasse": "Alter Weg 1", "plz": "11111", "ort": "Altstadt", "land": "DE"}
    adr_neu = {"strasse": "Neuer Weg 2", "plz": "22222", "ort": "Neustadt", "land": "AT"}
    recs = [_r(1, "Erika Probe", "2025-05-01", email="erika@example.org", adresse=adr_alt),
            _r(2, "Erika Probe", "2026-08-10", email="erika@example.org", adresse=adr_neu),
            _r(3, "Erika Probe", "2026-09-10", email="erika@example.org")]  # ohne Anschrift
    assert gaeste.search(recs, "erika")[0]["adresse"] == adr_neu
