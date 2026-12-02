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
Ab v1.21.0b4 mit Anzahl („🐕 Mit 2 Hunden“), damit die Lexware-Vorschau die Anzahl nicht erneut abfragt.

Preisberechnung (v1.21.0b4, Entscheidungen Betreiber 02.12.2026):
- Grundlage bleibt Smoobu (wie auf der eigenen Website): Nächte = Summe der Tagespreise (Saisonpreise),
  „Personen & Endreinigung“ = Buchungstool-Preis − Tagespreise (enthält auch Smoobu-Rabatte; kann negativ sein).
  Verworfen: eigene Preisregeln in HA für Personen/Reinigung (Werte müssten doppelt gepflegt werden).
- **Zusatzoptionen** in HA (Einstellungen → Preise & Kanäle): Name, Betrag, Abrechnung
  pauschal · je Nacht · je Hund · je Hund und Nacht (Hund: pauschal oder je Nacht einstellbar), bei Hunden Höchstzahl.
  Hunde-Optionen gelten automatisch nach der Hundeanzahl der Maske, die anderen nur, wenn angehakt.
- In der Maske ist jede Position änderbar, die Summe rechnet mit; der Gesamtpreis bleibt frei überschreibbar.
- Smoobu lehnt die Personenzahl ab (z. B. „zu viele Gäste“) → Buchungstool ohne Personenzahl (Endreinigung ist
  dann drin) und Hinweis, dass der Personen-Aufpreis fehlt – statt still nur die Tagespreise zu nehmen.
"""

from __future__ import annotations

from datetime import date, timedelta
from typing import Any

from .channel_catalog import SMOOBU_CHANNEL_CATALOG

DOG_NOTE = "🐕 Mit Hund"
EXTRA_MODES = ("pauschal", "nacht", "hund", "hund_nacht")
MAX_EXTRAS = 12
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


def dog_note(dogs: int) -> str:
    return DOG_NOTE if dogs <= 1 else f"🐕 Mit {dogs} Hunden"


def validate_extras(value: Any) -> list[dict[str, Any]]:
    """Zusatzoptionen aus den Einstellungen prüfen; Fehler als ValueError (Schlüssel für die Karte)."""
    if not isinstance(value, list) or len(value) > MAX_EXTRAS:
        raise ValueError("invalid_list")
    out = []
    for e in value:
        if not isinstance(e, dict):
            raise ValueError("invalid_list")
        name = " ".join(str(e.get("name") or "").split())[:60]
        if not name:
            raise ValueError("name_missing")
        try:
            amount = round(float(e.get("betrag")), 2)
            cap = int(e.get("max") or 0)
        except (TypeError, ValueError) as err:
            raise ValueError("invalid_number") from err
        mode = e.get("abrechnung") or "pauschal"
        if mode not in EXTRA_MODES or not 0 <= amount <= 10000 or not 0 <= cap <= 20:
            raise ValueError("invalid_number")
        out.append({"name": name, "betrag": amount, "abrechnung": mode, "max": cap if mode.startswith("hund") else 0})
    return out


def extras_from_options(options: dict[str, Any]) -> list[dict[str, Any]]:
    try:
        return validate_extras(options.get("direct_extras") or [])
    except ValueError:
        return []


def price_lines(nights_count: int, rates_total: float | None, tool_total: float | None, extras: list[dict[str, Any]],
                dogs: int, chosen: list[int]) -> dict[str, Any]:
    """Aufschlüsselung des Preisvorschlags. Ergebnis {positionen: [...], summe: float | None}.

    Position: key, text, betrag (änderbar in der Maske); Zusatzoptionen zusätzlich menge, einzel, einheit."""
    lines: list[dict[str, Any]] = []
    if rates_total is not None:
        lines.append({"key": "naechte", "text": "Nächte (Tagespreise)", "menge": nights_count, "betrag": round(rates_total, 2)})
        if tool_total is not None and abs(tool_total - rates_total) >= 0.005:
            lines.append({"key": "smoobu", "text": "Personen & Endreinigung (Smoobu)", "betrag": round(tool_total - rates_total, 2)})
    elif tool_total is not None:
        lines.append({"key": "smoobu", "text": "Aufenthalt (Smoobu)", "betrag": round(tool_total, 2)})
    if not lines:
        return {"positionen": [], "summe": None}
    for i, e in enumerate(extras):
        mode = e["abrechnung"]
        if mode.startswith("hund"):
            qty = min(dogs, e["max"]) if e["max"] else dogs
            if qty <= 0:
                continue
            unit = "Hund" if mode == "hund" else "Hund × Nacht"
            qty = qty if mode == "hund" else qty * nights_count
        else:
            if i not in chosen:
                continue
            qty, unit = (1, "pauschal") if mode == "pauschal" else (nights_count, "Nacht")
        lines.append({"key": f"extra{i}", "text": e["name"], "menge": qty, "einzel": e["betrag"], "einheit": unit,
                      "betrag": round(qty * e["betrag"], 2)})
    return {"positionen": lines, "summe": round(sum(x["betrag"] for x in lines), 2)}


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
    dogs = int(g.get("hunde") or 0) or (1 if g.get("hund") else 0)
    if dogs and "hund" not in notice.casefold():
        notice = f"{dog_note(dogs)}\n{notice}".strip()
    if notice:
        body["notice"] = notice
    if g.get("preis") is not None:
        body["price"] = round(float(g["preis"]), 2)
        body["priceStatus"] = 1 if g.get("bezahlt") else 0
    if g.get("anzahlung"):
        body["prepayment"] = round(float(g["anzahlung"]), 2)
        body["prepaymentStatus"] = 1 if g.get("anzahlung_bezahlt") else 0
    return body
