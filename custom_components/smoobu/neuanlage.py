"""Sperre oder Direktbuchung über die Kalender-Maske „＋“ anlegen (ab v1.20.0b6, Wunsch Betreiber 29.11.2026).

Entscheidungen Betreiber (29.11.2026):
- „＋“ auf der Kalender-Seite öffnet eine Maske; Umschalter Sperre / Buchung.
- Buchungen nur als **Direktbuchung** (Kanal aus den Direktkanälen der Einstellungen) – Portalbuchungen kommen
  über Smoobu ohnehin automatisch.
- Preis: **Vorschlag aus Smoobu** (Buchungstool-Preis des Zeitraums, sonst Summe der Tagespreise), änderbar.
- Recht: wie Sperren („belegung“), für Buchungen zusätzlich „gaeste“ (Gastdaten werden eingegeben).
- Bestätigungs-Mail an den Gast: **Smoobu entscheidet** (Konto-Einstellung) – die API kennt dafür keinen Schalter.

Sperren mit Titel: Smoobu zeigt den Namen einer Sperre aus `guest-name` (= Vor- + Nachname) – der Titel geht deshalb
in `firstName`. Verlangt das Konto weitere Pflichtfelder, ergänzt `SmoobuClient.create_block` Platzhalter (der
Nachname „Home Assistant“ wird beim Anzeigen wieder entfernt, siehe models.block_title).

Hund: Smoobu hat kein Feld dafür; ein Hinweis „🐕 Mit Hund“ in der Notiz wird wie bisher erkannt (models.pet_hint).
"""

from __future__ import annotations

from datetime import date, timedelta
from typing import Any

from .channel_catalog import SMOOBU_CHANNEL_CATALOG

DOG_NOTE = "🐕 Mit Hund"
DIRECT_BOOKING_ID = 13  # Smoobu-Kanal „Direct booking“ (Katalog), Rückfall ohne Treffer in den Buchungen


def nights(arrival: str, departure: str) -> list[str]:
    d, end = date.fromisoformat(arrival), date.fromisoformat(departure)
    out = []
    while d < end:
        out.append(d.isoformat())
        d += timedelta(days=1)
    return out


def check(arrival: str, departure: str, today: date) -> list[str]:
    """Gründe gegen die Anlage (Codes für die Karte); leer = möglich. Anreise heute ist erlaubt."""
    errs = []
    if departure <= arrival:
        errs.append("zeitraum")
    if arrival < today.isoformat():
        errs.append("anreise_vergangen")
    if len(nights(arrival, departure)) > 365:
        errs.append("zu_lang")
    return errs


def conflicts(records: list[dict[str, Any]], arrival: str, departure: str) -> list[dict[str, Any]]:
    """Buchungen/Sperren der Wohnung, die sich mit [arrival, departure) überschneiden."""
    out = []
    for r in records:
        if r.get("storniert"):
            continue
        if r["anreise"] < departure and r["abreise"] > arrival:
            out.append({"id": r["id"], "anreise": r["anreise"], "abreise": r["abreise"], "blockiert": bool(r.get("blockiert")),
                        "gast": None if r.get("blockiert") else r.get("gast"), "sperre_titel": r.get("sperre_titel")})
    return out


def rates_price(rates: dict[str, Any], arrival: str, departure: str) -> dict[str, Any]:
    """Summe der Tagespreise (Nächte ohne Preis → None) und Mindestaufenthalt am Anreisetag."""
    vals = [(rates.get(d) or {}).get("price") for d in nights(arrival, departure)]
    total = round(sum(v for v in vals if v is not None), 2) if vals and all(v is not None for v in vals) else None
    min_stay = (rates.get(arrival) or {}).get("min_length_of_stay")
    return {"preis": total, "mindestaufenthalt": int(min_stay) if min_stay else None}


def direct_channels(records: list[dict[str, Any]], configured: list[str]) -> list[dict[str, Any]]:
    """Auswahl der Direktkanäle mit Smoobu-ID: ID aus den Buchungen, sonst aus dem Katalog; ohne Treffer
    „Direct booking“ (13). Reihenfolge wie in den Einstellungen."""
    by_name: dict[str, Any] = {}
    for r in records:
        if r.get("kanal") and r.get("kanal_id") and not r.get("blockiert"):
            by_name.setdefault(str(r["kanal"]).casefold(), r["kanal_id"])
    catalog = {name.casefold(): cid for cid, name in SMOOBU_CHANNEL_CATALOG.items()}
    out = []
    for name in configured:
        cid = by_name.get(name.casefold()) or catalog.get(name.casefold())
        if cid and all(x["id"] != cid for x in out):
            out.append({"id": cid, "name": name})
    return out or [{"id": DIRECT_BOOKING_ID, "name": "Direct booking"}]


def block_body(apartment_id: int, channel_id: Any, arrival: str, departure: str, title: str | None,
               notice: str | None) -> dict[str, Any]:
    body: dict[str, Any] = {"arrivalDate": arrival, "departureDate": departure, "apartmentId": apartment_id, "channelId": channel_id}
    if title:
        body["firstName"] = title.strip()[:60]
    if notice:
        body["notice"] = notice.strip()
    return body


def booking_body(apartment_id: int, channel_id: int, arrival: str, departure: str, g: dict[str, Any]) -> dict[str, Any]:
    """Direktbuchung (Smoobu POST /api/reservations). Nur gesetzte Felder senden – Pflichtfelder bestimmt das Konto."""
    body: dict[str, Any] = {"arrivalDate": arrival, "departureDate": departure, "apartmentId": apartment_id, "channelId": channel_id}
    simple = {"vorname": "firstName", "nachname": "lastName", "email": "email", "telefon": "phone", "sprache": "language",
              "check_in": "arrivalTime", "check_out": "departureTime"}
    for key, api in simple.items():
        if g.get(key) not in (None, ""):
            body[api] = str(g[key]).strip()
    for key, api in (("erwachsene", "adults"), ("kinder", "children")):
        if g.get(key) is not None:
            body[api] = int(g[key])
    notice = str(g.get("notiz") or "").strip()
    if g.get("hund") and "hund" not in notice.casefold():
        notice = f"{DOG_NOTE}\n{notice}".strip()
    if notice:
        body["notice"] = notice
    if g.get("preis") is not None:
        body["price"] = round(float(g["preis"]), 2)
        body["priceStatus"] = 1 if g.get("bezahlt") else 0
    if g.get("anzahlung"):
        body["prepayment"] = round(float(g["anzahlung"]), 2)
        body["prepaymentStatus"] = 1 if g.get("anzahlung_bezahlt") else 0
    return body
