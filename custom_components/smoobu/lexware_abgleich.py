"""Lexware: Rechnungen finden, die direkt in Lexware angelegt wurden (v1.22.0b1, Issue #27). Reine Logik.

Wunsch Betreiber 11.12.2026: Wer die Rechnung in Lexware selbst schreibt, soll in der Integration nichts mehr von
Hand abhaken müssen – die Integration erkennt die Rechnung, ordnet sie der Buchung zu und verfolgt ihren Stand.

Quelle: `GET /v1/voucherlist?voucherType=invoice` (contactName, totalAmount, voucherDate, voucherStatus).
Zuordnung nur, wenn sie eindeutig ist:
- Name des Kontakts = Gastname (normalisiert, auch „Nachname, Vorname“), Rechnung nicht schon zugeordnet,
- Rechnungsdatum zwischen Buchungseingang − 7 Tage und Abreise + 60 Tage,
- genau ein solcher Treffer – oder bei mehreren genau einer mit dem Smoobu-Betrag (± 1 Cent).
Firmenrechnungen (Kontakt = Firma) werden so nicht gefunden → in den Buchungsdetails von Hand zuordnen.

v1.22.0b2 (Fall Betreiber 11.12.2026: Abschlag + Schlussrechnung): Abschlagsrechnungen (`downpaymentinvoice`) werden
der Buchung zusätzlich zugeordnet. Hauptbeleg ist die (Schluss-)Rechnung; gibt es noch keine, die Abschlagsrechnung.

v1.22.0b2 (Wunsch Betreiber 11.12.2026): Stammgäste über den Lexware-Kontakt wiedererkennen – hatte der Gast schon
eine zugeordnete Rechnung, passt jeder Beleg an denselben Kontakt (`contactId`), egal wie der Kontakt heißt
(Firma, „Familie …“, andere Schreibweise).
"""

from __future__ import annotations

from datetime import date, timedelta
from typing import Any

from .lexware_kontakt import norm

BEFORE_DAYS = 7
AFTER_DAYS = 60
NEAR_BEFORE_DAYS = 45   # v1.22.0b3: „passt zum Aufenthalt“ = 45 Tage vor Anreise bis 60 Tage nach Abreise
STATUSES = ("draft", "open", "overdue", "paid", "paidoff", "voided")


def _day(value: Any) -> date | None:
    try:
        return date.fromisoformat(str(value or "")[:10])
    except ValueError:
        return None


def name_keys(record: dict[str, Any]) -> set[str]:
    """Vergleichsformen des Gastnamens: „Vorname Nachname“ und „Nachname Vorname“."""
    full = norm(record.get("gast") or " ".join(filter(None, [record.get("vorname"), record.get("nachname")])))
    if not full:
        return set()
    parts = full.split()
    return {full, " ".join([parts[-1], *parts[:-1]])} if len(parts) > 1 else {full}


def candidates(record: dict[str, Any], vouchers: list[dict[str, Any]], linked: set[str],
               kinds: tuple[str, ...] = ("invoice", "downpaymentinvoice"), contacts: set[str] | None = None) -> list[dict[str, Any]]:
    """Rechnungen in Lexware, die zu dieser Buchung passen könnten (Name + Zeitfenster), beste zuerst."""
    keys = name_keys(record)
    start = _day(record.get("erstellt")) or _day(record.get("anreise"))
    end = _day(record.get("abreise")) or start
    contacts = {c for c in contacts or set() if c}
    if not (keys or contacts) or not start or not end:
        return []
    lo, hi = start - timedelta(days=BEFORE_DAYS), end + timedelta(days=AFTER_DAYS)
    price = float(record.get("brutto") or 0)
    out = []
    for v in vouchers:
        if v.get("id") in linked or v.get("voucherType", "invoice") not in kinds or v.get("archived"):
            continue
        d = _day(v.get("voucherDate"))
        if d is None or not lo <= d <= hi:
            continue
        if norm(v.get("contactName")) not in keys and v.get("contactId") not in contacts:
            continue
        same = price > 0 and abs(float(v.get("totalAmount") or 0) - price) < 0.015
        out.append({**v, "_betrag_passt": same})
    return sorted(out, key=lambda v: (not v["_betrag_passt"], v.get("voucherStatus") == "voided", str(v.get("voucherDate") or "")))


def match(record: dict[str, Any], vouchers: list[dict[str, Any]], linked: set[str],
          kinds: tuple[str, ...] = ("invoice",), contacts: set[str] | None = None) -> dict[str, Any] | None:
    """Eindeutige Rechnung zur Buchung oder None (nichts oder mehrdeutig → nicht raten)."""
    cands = [c for c in candidates(record, vouchers, linked, kinds, contacts) if c.get("voucherStatus") != "voided"]
    if len(cands) == 1:
        return cands[0]
    same = [c for c in cands if c["_betrag_passt"]]
    if len(same) == 1:
        return same[0]
    # v1.22.0b3 (Fall Betreiber: Stammgast mit Rechnung zu einem früheren Aufenthalt): genau eine Rechnung, deren
    # Datum zum Aufenthalt passt (Schlussrechnungen weichen oft vom Smoobu-Preis ab, z. B. Hund, Kurtaxe)
    arr, dep = _day(record.get("anreise")), _day(record.get("abreise"))
    if arr and dep:
        near = [c for c in cands if arr - timedelta(days=NEAR_BEFORE_DAYS) <= (_day(c.get("voucherDate")) or arr) <= dep + timedelta(days=AFTER_DAYS)]
        if len(near) == 1:
            return near[0]
    return None


def downpayments(record: dict[str, Any], vouchers: list[dict[str, Any]], linked: set[str],
                 contacts: set[str] | None = None) -> list[dict[str, Any]]:
    """Abschlagsrechnungen zur Buchung (Name/Kontakt + Zeitfenster, nicht storniert) – mehrere sind normal."""
    return [c for c in candidates(record, vouchers, linked, ("downpaymentinvoice",), contacts) if c.get("voucherStatus") != "voided"]


def near_stay(record: dict[str, Any], day: date | None) -> bool:
    arr, dep = _day(record.get("anreise")), _day(record.get("abreise"))
    return bool(arr and dep and day and arr - timedelta(days=NEAR_BEFORE_DAYS) <= day <= dep + timedelta(days=AFTER_DAYS))


def extras(record: dict[str, Any], vouchers: list[dict[str, Any]], linked: set[str], contacts: set[str] | None,
           other_stays: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """v1.22.0b5 (Wunsch Betreiber 12.12.2026): weitere Rechnungen und Gutschriften zur Buchung – Name/Kontakt passt,
    Datum passt zum Aufenthalt und zu keinem anderen Aufenthalt desselben Gastes (sonst nicht raten)."""
    out = []
    for c in candidates(record, vouchers, linked, ("invoice", "creditnote"), contacts):
        d = _day(c.get("voucherDate"))
        if c.get("voucherStatus") == "voided" or not near_stay(record, d):
            continue
        if any(near_stay(o, d) for o in other_stays):
            continue
        out.append(c)
    return out


def summary(v: dict[str, Any]) -> dict[str, Any]:
    """Kurzform für die Auswahl in den Buchungsdetails."""
    return {"id": v.get("id"), "nummer": v.get("voucherNumber"), "datum": str(v.get("voucherDate") or "")[:10],
            "kontakt": v.get("contactName"), "summe": v.get("totalAmount"), "offen": v.get("openAmount"),
            "status": v.get("voucherStatus"), "betrag_passt": bool(v.get("_betrag_passt")),
            "typ": v.get("voucherType") or "invoice"}
