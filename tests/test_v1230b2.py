"""v1.23.0b2: kleine Punkte aus der Planung 18.12.2026. Nur Demodaten."""

import re

from custom_components.smoobu import empfehlung, gaestemappe, neuanlage


def test_lexware_email_ergaenzen():
    """v1.23.0b2 (A6): E-Mail in freie Kategorie, vorhandene bleiben, Firmen/Mehrfacheinträge unverändert."""
    from custom_components.smoobu import lexware_kontakt as k

    g = {"email": "gast@example.com"}
    assert k.with_email({"version": 1}, g)["emailAddresses"] == {"private": ["gast@example.com"]}
    u = k.with_email({"version": 1, "emailAddresses": {"private": ["alt@example.com"]}}, g)
    assert u["emailAddresses"] == {"private": ["alt@example.com"], "other": ["gast@example.com"]}
    assert k.with_email({"emailAddresses": {"private": ["GAST@example.com"]}}, g) is None
    assert k.with_email({"emailAddresses": {"private": ["a@example.com", "b@example.com"]}}, g) is None
    assert k.with_email({}, g, company=True) is None



def test_beobachtungszeit():
    m = {"monat": "2026-12", "empfehlung": {"aktion": "senken", "prozent": -5, "preis_neu": 95, "grund": "schwach"}}
    empfehlung.observe(m, {"2026-12-20": "2026-12-16T10:00:00+01:00"}, 7)
    assert m["empfehlung"]["aktion"] == "halten" and m["empfehlung"]["preis_neu"] is None
    assert m["beobachtung"] == {"seit": "2026-12-16", "bis": "2026-12-23"}
    other = {"monat": "2027-01", "empfehlung": {"aktion": "senken", "prozent": -5, "preis_neu": 95, "grund": ""}}
    empfehlung.observe(other, {"2026-12-20": "2026-12-16T10:00:00+01:00"}, 7)
    assert other["empfehlung"]["aktion"] == "senken" and "beobachtung" not in other


def test_du_form_vollstaendig():
    """Jeder eigene Ihr-Text der Gästemappe hat eine Du-Form."""
    src = open(gaestemappe.__file__, encoding="utf-8").read()
    plural = re.compile(r"\b([Ii]hr|[Ee]uch|[Ee]ur(e|en|es|em|er)|seid|könnt|habt|[Ll]egt|fragt)\b")
    texts = [m.group(1) for m in re.finditer(r"L\('([^']*)'", src)] + [m.group(1) for m in re.finditer(r'L\("([^"]*)"', src)]
    missing = [x for x in texts if plural.search(x) and x not in gaestemappe.DU_FORM]
    assert missing == []


def test_karte_oder_webseite():
    assert gaestemappe._is_map("https://maps.app.goo.gl/abc") and gaestemappe._is_map("https://www.google.com/maps/place/x")
    assert not gaestemappe._is_map("https://www.beispiel-museum.de")
    assert gaestemappe._safe_url("javascript:alert(1)") == ""


def test_social_links_validierung():
    out = gaestemappe.validate_config({"link_bewertung": "https://g.page/r/x/review"})
    assert out["link_bewertung"].startswith("https://")
    try:
        gaestemappe.validate_config({"link_instagram": "http://instagram.com/x"})
        raise AssertionError("http erlaubt")
    except ValueError:
        pass


def test_ankunftszeit_standard():
    b = neuanlage.with_default_arrival({"arrivalDate": "2027-01-01", "notice": "Hund"}, "16:00")
    assert b["arrivalTime"] == "16:00" and b["notice"].startswith("Ankunftszeit noch offen") and b["notice"].endswith("Hund")
    assert neuanlage.with_default_arrival(b, "16:00")["notice"] == b["notice"]
