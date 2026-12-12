"""Lexware-Statistiken (v1.22.0b3, Wunsch Betreiber 12.12.2026: „alle“). Reine Logik ohne Home Assistant.

Nur mit aktivem Lexware-Modul. Quellen:
- `vouchers`: Belegliste aus Lexware (Rechnungen, Abschlagsrechnungen, Gutschriften) im Zeitraum
- `details`: Rechnungsdetails je Beleg-ID (Positionen, Steuer) – nur finalisierte, dauerhaft zwischengespeichert
- `rechnungen`: Zuordnung Buchung → Beleg der Integration (inkl. Zahlungen je Beleg)
- `records`: Buchungsdatensätze der Integration (Smoobu)

Auswertungen
1. Zahlungsmoral – Tage von Rechnung bis erster/vollständiger Zahlung, Anteil erst ab Anreise bezahlt (je Kanalgruppe)
2. Offene Posten – offen gesamt, davon überfällig, fällig in den nächsten 30 Tagen
3. Abgleich – Buchungen ohne Rechnung, Rechnungen ohne Buchung, Betrag Rechnung ≠ Smoobu
4. Einnahmen – eingegangene Zahlungen je Monat (zugeordnete Rechnungen) neben dem Smoobu-Umsatz je Anreisemonat
5. Zusatzleistungen – Summe je Rechnungsposition (Artikelname) aus den Rechnungsdetails
6. Stornos und Gutschriften – stornierte Rechnungen, Gutschriften, einbehaltene Zahlungen stornierter Buchungen
7. Umsatzsteuer aus Lexware – Netto/Steuer je Steuersatz und Quartal
"""

from __future__ import annotations

from datetime import date, timedelta
from typing import Any

INVOICE_TYPES = ("invoice", "downpaymentinvoice")


def _d(v: Any) -> date | None:
    try:
        return date.fromisoformat(str(v or "")[:10])
    except ValueError:
        return None


def _r(x: float) -> float:
    return round(float(x or 0), 2)


def _median(vals: list[float]) -> float | None:
    if not vals:
        return None
    s = sorted(vals)
    m = len(s) // 2
    return s[m] if len(s) % 2 else round((s[m - 1] + s[m]) / 2, 1)


def belege_summe(rec: dict[str, Any]) -> float:
    """v1.22.0b5: Summe aller Belege einer Buchung = Hauptrechnung + weitere Rechnungen − Gutschriften
    (Abschläge sind in der Schlussrechnung enthalten)."""
    total = float(rec.get("summe") or 0)
    for a in rec.get("weitere") or []:
        if a.get("status") == "voided":
            continue
        total += -float(a.get("summe") or 0) if a.get("typ") == "creditnote" else float(a.get("summe") or 0)
    return round(total, 2)


def payment_behaviour(rechnungen: dict[str, dict[str, Any]], records: dict[int, dict[str, Any]], start: date, end: date) -> dict[str, Any]:
    out: dict[str, Any] = {}
    for group in ("direkt", "portal"):
        first, full, late, n = [], [], 0, 0
        for key, rec in rechnungen.items():
            r = records.get(int(key))
            created = _d(rec.get("erstellt"))
            if not r or not created or not start <= created <= end or (rec.get("gruppe") or "portal") != group:
                continue
            pays = sorted(d for d in (_d(p.get("datum")) for p in rec.get("zahlungen") or []) if d)
            if not pays:
                continue
            n += 1
            first.append(max((pays[0] - created).days, 0))
            paid = _d(rec.get("bezahlt_seit")) if rec.get("zahlung_status") in ("paid", "paidoff") else None
            if paid:
                full.append(max((pays[-1] - created).days, 0))
                arr = _d(r.get("anreise"))
                if arr and pays[-1] >= arr:
                    late += 1
        out[group] = {"rechnungen": n, "tage_erste_zahlung_median": _median(first), "tage_vollstaendig_median": _median(full),
                      "erst_ab_anreise_prozent": round(100 * late / len(full)) if full else None}
    return out


def open_items(vouchers: list[dict[str, Any]], today: date) -> dict[str, Any]:
    open_v = [v for v in vouchers if v.get("voucherType") in INVOICE_TYPES and v.get("voucherStatus") in ("open", "overdue")
              and float(v.get("openAmount") or 0) > 0.005]
    overdue = [v for v in open_v if (_d(v.get("dueDate")) or today) < today or v.get("voucherStatus") == "overdue"]
    soon = [v for v in open_v if v not in overdue and (_d(v.get("dueDate")) or today) <= today + timedelta(days=30)]
    pick = lambda vs: [{"id": v.get("id"), "nummer": v.get("voucherNumber"), "kontakt": v.get("contactName"),  # noqa: E731
                        "offen": _r(v.get("openAmount")), "faellig": str(v.get("dueDate") or "")[:10]}
                       for v in sorted(vs, key=lambda x: str(x.get("dueDate") or ""))[:15]]
    return {"offen": _r(sum(float(v.get("openAmount") or 0) for v in open_v)), "anzahl": len(open_v),
            "ueberfaellig": _r(sum(float(v.get("openAmount") or 0) for v in overdue)), "anzahl_ueberfaellig": len(overdue),
            "faellig_30_tage": _r(sum(float(v.get("openAmount") or 0) for v in soon)),
            "liste_ueberfaellig": pick(overdue), "liste_bald": pick(soon)}


def reconciliation(vouchers: list[dict[str, Any]], rechnungen: dict[str, dict[str, Any]], records: dict[int, dict[str, Any]],
                   start: date, end: date, active_since: date | None) -> dict[str, Any]:
    linked: set[str] = set()
    for rec in rechnungen.values():
        linked.add(rec.get("rechnung_id"))
        linked |= {a.get("id") for a in rec.get("abschlaege") or []}
        linked |= {a.get("id") for a in rec.get("weitere") or []}  # v1.22.0b6
    missing = []
    for r in records.values():
        dep = _d(r.get("abreise"))
        arr = _d(r.get("anreise"))
        # Stornos nicht listen: Smoobu lässt bei Stornos meist den Originalpreis stehen (Echtdaten Betreiber 12.12.2026);
        # eine Gebührenrechnung wird trotzdem zugeordnet, wenn es sie gibt
        fee = False
        if r.get("storniert") or r.get("blockiert") or not dep or not start <= dep <= end:
            continue
        if active_since and arr and arr < active_since:
            continue
        if str(r["id"]) not in rechnungen:
            missing.append({"buchung_id": r["id"], "gast": r.get("gast"), "anreise": r.get("anreise"), "kanal": r.get("kanal"),
                            "brutto": _r(r.get("brutto")), "storno": fee})
    orphan = [{"id": v.get("id"), "nummer": v.get("voucherNumber"), "kontakt": v.get("contactName"), "summe": _r(v.get("totalAmount")),
               "datum": str(v.get("voucherDate") or "")[:10], "typ": v.get("voucherType")}
              for v in vouchers if v.get("voucherType") in INVOICE_TYPES and v.get("id") not in linked
              and v.get("voucherStatus") not in ("voided", "draft") and start <= (_d(v.get("voucherDate")) or start) <= end]
    diff = []
    for key, rec in rechnungen.items():
        r = records.get(int(key))
        # Stornos nicht: Smoobu lässt den Originalpreis stehen, die Rechnung ist die Stornogebühr (v1.22.0b6)
        if not r or r.get("storniert") or rec.get("status") in ("voided", "draft") or rec.get("nur_abschlag"):
            continue
        d = _r(belege_summe(rec) - float(r.get("brutto") or 0))
        if abs(d) >= 0.01 and start <= (_d(r.get("abreise")) or start) <= end:
            diff.append({"buchung_id": r["id"], "gast": r.get("gast"), "rechnung": _r(belege_summe(rec)), "smoobu": _r(r.get("brutto")),
                         "differenz": d, "nummer": rec.get("nummer")})
    return {"ohne_rechnung": sorted(missing, key=lambda x: x["anreise"] or "")[:30], "anzahl_ohne_rechnung": len(missing),
            "ohne_buchung": orphan[:30], "anzahl_ohne_buchung": len(orphan),
            "abweichung": sorted(diff, key=lambda x: -abs(x["differenz"]))[:30], "anzahl_abweichung": len(diff)}


def cash_in(rechnungen: dict[str, dict[str, Any]], records: dict[int, dict[str, Any]], start: date, end: date) -> list[dict[str, Any]]:
    months: dict[str, dict[str, float]] = {}

    def m(d: date) -> dict[str, float]:
        return months.setdefault(d.strftime("%Y-%m"), {"eingang": 0.0, "umsatz_smoobu": 0.0})

    for rec in rechnungen.values():
        for p in rec.get("zahlungen") or []:
            d = _d(p.get("datum"))
            if d and start <= d <= end and p.get("art") != "partPaymentCreditNote":
                m(d)["eingang"] += float(p.get("betrag") or 0)
    for r in records.values():
        d = _d(r.get("anreise"))
        if d and start <= d <= end and not r.get("storniert") and not r.get("blockiert"):
            m(d)["umsatz_smoobu"] += float(r.get("brutto") or 0)
    return [{"monat": k, "eingang": _r(v["eingang"]), "umsatz_smoobu": _r(v["umsatz_smoobu"])} for k, v in sorted(months.items())]


def line_items(details: dict[str, dict[str, Any]], vouchers: list[dict[str, Any]], start: date, end: date) -> list[dict[str, Any]]:
    by: dict[str, dict[str, float]] = {}
    ids = {v.get("id") for v in vouchers if v.get("voucherType") == "invoice" and v.get("voucherStatus") not in ("voided", "draft")
           and start <= (_d(v.get("voucherDate")) or start) <= end}
    for vid in ids:
        for li in (details.get(vid) or {}).get("lineItems") or []:
            if li.get("type") == "text":
                continue
            name = " ".join(str(li.get("name") or "?").split())[:60]
            up = li.get("unitPrice") or {}
            gross = up.get("grossAmount")
            if gross is None and up.get("netAmount") is not None:
                gross = float(up["netAmount"]) * (1 + float(up.get("taxRatePercentage") or 0) / 100)
            amount = float(li.get("lineItemAmount") or 0) or float(gross or 0) * float(li.get("quantity") or 0)
            b = by.setdefault(name, {"betrag": 0.0, "menge": 0.0, "rechnungen": 0})
            b["betrag"] += amount
            b["menge"] += float(li.get("quantity") or 0)
            b["rechnungen"] += 1
    return sorted(({"position": k, "betrag": _r(v["betrag"]), "menge": round(v["menge"], 1), "rechnungen": int(v["rechnungen"])}
                   for k, v in by.items()), key=lambda x: -x["betrag"])[:25]


def cancellations(vouchers: list[dict[str, Any]], rechnungen: dict[str, dict[str, Any]], records: dict[int, dict[str, Any]],
                  start: date, end: date) -> dict[str, Any]:
    inside = lambda v: start <= (_d(v.get("voucherDate")) or start) <= end  # noqa: E731
    voided = [v for v in vouchers if v.get("voucherType") in INVOICE_TYPES and v.get("voucherStatus") == "voided" and inside(v)]
    credits = [v for v in vouchers if v.get("voucherType") == "creditnote" and v.get("voucherStatus") != "voided" and inside(v)]
    kept, n_kept, fees, n_fees = 0.0, 0, 0.0, 0
    for key, rec in rechnungen.items():
        r = records.get(int(key))
        if not r or not r.get("storniert"):
            continue
        paid = sum(float(p.get("betrag") or 0) for p in rec.get("zahlungen") or [] if p.get("art") != "partPaymentCreditNote")
        if paid > 0.005:
            kept += paid
            n_kept += 1
    # Preis stornierter Buchungen laut Smoobu (Stornogebühr oder stehen gebliebener Originalpreis)
    for r in records.values():
        if r.get("storniert") and float(r.get("brutto") or 0) > 0 and start <= (_d(r.get("anreise")) or start) <= end:
            fees += float(r["brutto"])
            n_fees += 1
    return {"storniert_anzahl": len(voided), "storniert_betrag": _r(sum(float(v.get("totalAmount") or 0) for v in voided)),
            "gutschriften_anzahl": len(credits), "gutschriften_betrag": _r(sum(float(v.get("totalAmount") or 0) for v in credits)),
            "einbehalten_buchungen": n_kept, "einbehalten_betrag": _r(kept),
            "stornogebuehren_buchungen": n_fees, "stornogebuehren_betrag": _r(fees)}


def vat(details: dict[str, dict[str, Any]], vouchers: list[dict[str, Any]], start: date, end: date) -> list[dict[str, Any]]:
    rows: dict[tuple[str, float], dict[str, float]] = {}
    for v in vouchers:
        d = _d(v.get("voucherDate"))
        if v.get("voucherType") not in ("invoice", "creditnote") or v.get("voucherStatus") in ("voided", "draft") or not d or not start <= d <= end:
            continue
        sign = -1 if v.get("voucherType") == "creditnote" else 1
        q = f"{d.year}-Q{(d.month - 1) // 3 + 1}"
        for t in (details.get(v.get("id")) or {}).get("taxAmounts") or []:
            rate = float(t.get("taxRatePercentage") or 0)
            row = rows.setdefault((q, rate), {"netto": 0.0, "steuer": 0.0})
            row["netto"] += sign * float(t.get("netAmount") or 0)
            row["steuer"] += sign * float(t.get("taxAmount") or 0)
    return [{"quartal": q, "satz": rate, "netto": _r(v["netto"]), "steuer": _r(v["steuer"])} for (q, rate), v in sorted(rows.items())]


def build(*, vouchers: list[dict[str, Any]], details: dict[str, dict[str, Any]], rechnungen: dict[str, dict[str, Any]],
          records: list[dict[str, Any]], start: date, end: date, today: date, active_since: date | None) -> dict[str, Any]:
    by_id = {r["id"]: r for r in records}
    return {
        "zeitraum": {"von": start.isoformat(), "bis": end.isoformat()},
        "zahlungsmoral": payment_behaviour(rechnungen, by_id, start, end),
        "offene_posten": open_items(vouchers, today),
        "abgleich": reconciliation(vouchers, rechnungen, by_id, start, end, active_since),
        "einnahmen": cash_in(rechnungen, by_id, start, end),
        "zusatzleistungen": line_items(details, vouchers, start, end),
        "stornos": cancellations(vouchers, rechnungen, by_id, start, end),
        "umsatzsteuer": vat(details, vouchers, start, end),
    }
