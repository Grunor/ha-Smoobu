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
- Grundlage bleibt Smoobu (wie auf der eigenen Website): Nächte = Summe der Tagespreise (Saisonpreise).
  Ab v1.21.0b5 getrennt (Wunsch Betreiber): Endreinigung = Buchungstool für 1 Person − Tagespreise,
  Aufpreis ab 2. Person = Buchungstool für alle Gäste − Buchungstool für 1 Person, als Personen × Nächte × Betrag.
  Verworfen: eigene Preisregeln in HA für Personen/Reinigung (Werte müssten doppelt gepflegt werden).
- **Zusatzoptionen** in HA (Einstellungen → Preise & Kanäle): Name, Betrag, Abrechnung
  pauschal · je Nacht · je Hund · je Hund und Nacht (Hund: pauschal oder je Nacht einstellbar), bei Hunden Höchstzahl.
  Hunde-Optionen gelten automatisch nach der Hundeanzahl der Maske, die anderen nur, wenn angehakt.
- In der Maske ist jede Position änderbar, die Summe rechnet mit; der Gesamtpreis bleibt frei überschreibbar.
- Smoobu lehnt die Personenzahl ab (z. B. „zu viele Gäste“) → Aufpreis aus dem Preis für 2 Personen hochgerechnet
  und als „geschätzt“ markiert; geht auch das nicht, fehlt der Aufpreis mit Hinweis (statt still nur Tagespreise).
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


def price_lines(nights_count: int, rates_total: float | None, tool_base: float | None, tool_guests: float | None,
                extra_guests: int, extras: list[dict[str, Any]], dogs: int, chosen: list[int],
                estimated: bool = False) -> dict[str, Any]:
    """Aufschlüsselung des Preisvorschlags. Ergebnis {positionen: [...], summe: float | None}.

    v1.21.0b5 (Wunsch Betreiber 02.12.2026): Endreinigung und Personen getrennt, Personen als Nachtpreis.
    - tool_base   = Smoobu-Buchungstool für 1 Person (Nächte + Endreinigung + sonstige Smoobu-Regeln)
    - tool_guests = Buchungstool für alle Gäste (bzw. geschätzt, siehe websocket_api) – Differenz = Aufpreis Personen
    Position: key, text, betrag (änderbar in der Maske); mit Menge zusätzlich menge, einzel, einheit."""
    lines: list[dict[str, Any]] = []
    base = tool_base if tool_base is not None else (tool_guests if not extra_guests else None)
    if rates_total is not None:
        lines.append({"key": "naechte", "text": "Nächte (Tagespreise)", "menge": nights_count, "betrag": round(rates_total, 2)})
        if base is not None and abs(base - rates_total) >= 0.005:
            lines.append({"key": "reinigung", "text": "Endreinigung (Smoobu)", "betrag": round(base - rates_total, 2)})
    elif base is not None:
        lines.append({"key": "reinigung", "text": "Aufenthalt (Smoobu)", "betrag": round(base, 2)})
    elif tool_guests is not None:
        lines.append({"key": "personen", "text": "Aufenthalt (Smoobu)", "betrag": round(tool_guests, 2)})
    if base is not None and tool_guests is not None and extra_guests > 0 and abs(tool_guests - base) >= 0.005:
        qty = extra_guests * max(nights_count, 1)
        diff = round(tool_guests - base, 2)
        lines.append({"key": "personen", "text": "Aufpreis ab 2. Person", "menge": qty, "einzel": round(diff / qty, 2),
                      "einheit": "Person × Nacht", "betrag": diff, **({"geschaetzt": True} if estimated else {})})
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


def estimate_guests(tool_one: float | None, tool_two: float | None, guests: int) -> float | None:
    """Smoobu lehnt die Personenzahl ab: Aufpreis je weitere Person aus dem Preis für 2 Personen hochrechnen."""
    if tool_one is None or tool_two is None or guests < 2:
        return None
    return round(tool_one + (tool_two - tool_one) * (guests - 1), 2)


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
               notice: str | None, check_in: str | None = None, check_out: str | None = None) -> dict[str, Any]:
    """Sperre: Uhrzeiten nur, wenn angegeben (v1.21.0b7 – Standard: keine)."""
    body: dict[str, Any] = {"arrivalDate": arrival, "departureDate": departure, "apartmentId": apartment_id, "channelId": channel_id}
    if title:
        body["firstName"] = title.strip()[:60]
    if check_in:
        body["arrivalTime"] = check_in
    if check_out:
        body["departureTime"] = check_out
    if notice:
        body["notice"] = notice.strip()
    return body


ARRIVAL_OPEN = "Ankunftszeit noch offen"


def with_default_arrival(body: dict[str, Any], default: str) -> dict[str, Any]:
    """v1.23.0b2: Standard-Ankunftszeit eintragen (Smoobu verlangt eine) und den Vermerk in die Notiz schreiben."""
    notice = str(body.get("notice") or "").strip()
    return {**body, "arrivalTime": default,
            "notice": notice if ARRIVAL_OPEN in notice else f"{ARRIVAL_OPEN} (eingetragen: {default})\n{notice}".strip()}


ADDRESS_KEYS = (("strasse", "street"), ("plz", "postalCode"), ("ort", "location"))


def address_body(g: dict[str, Any]) -> dict[str, Any]:
    """v1.21.0b9: Anschrift im Smoobu-Format ({address: {street, postalCode, location}, country}) – nur gesetzte Felder."""
    addr = {api: str(g[k]).strip() for k, api in ADDRESS_KEYS if str(g.get(k) or "").strip()}
    body: dict[str, Any] = {"address": addr} if addr else {}
    if str(g.get("land") or "").strip():
        body["country"] = str(g["land"]).strip()
    return body


def address_of(raw: dict[str, Any]) -> dict[str, str]:
    """Anschrift aus einer Smoobu-Buchung (Rohdaten) in Feldern der Integration."""
    a = raw.get("address") if isinstance(raw.get("address"), dict) else {}
    pick = lambda *keys: next((str(src.get(k)).strip() for src in (a, raw) for k in keys if src.get(k)), "")  # noqa: E731
    return {"strasse": pick("street"), "plz": pick("postalCode", "zip"), "ort": pick("location", "city"),
            "land": pick("country", "countryCode")}


def address_matches(raw: dict[str, Any], wanted: dict[str, Any]) -> bool:
    """Hat Smoobu die Anschrift übernommen? Nur die gesendeten Felder vergleichen (ohne Groß/Klein, Leerraum)."""
    have = address_of(raw)
    norm = lambda v: " ".join(str(v or "").split()).casefold()  # noqa: E731
    return all(norm(have[k]) == norm(wanted.get(k)) for k in ("strasse", "plz", "ort", "land") if str(wanted.get(k) or "").strip())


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
    body.update(address_body(g))  # v1.21.0b9 (BETA „adresse“)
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
