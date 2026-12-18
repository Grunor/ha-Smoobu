"""v1.23.0b1 (#13): Jahresbericht für die Steuerberatung – Einnahmen, Provisionen, Kurtaxe, USt, variable Kosten.

Zuordnung wie in Finanzen/Statistik: je Nacht auf den Monat der Nacht verteilt (Aufenthalt über den
Jahreswechsel zählt anteilig). Stornierungen mit Preis (Stornogebühr) zählen im Monat der geplanten Anreise.
Nur Summen je Monat und Kanal – keine Gastnamen. Ersetzt keine Buchhaltung (Zahlungsdatum ≠ Aufenthalt).
"""

from __future__ import annotations

from datetime import date, timedelta
from typing import Any

FIELDS = ("naechte", "anreisen", "umsatz", "provision", "erloes", "kurtaxe", "ust", "var_kosten", "storno_umsatz")


def _num(v: Any) -> float:
    try:
        return float(v or 0)
    except (TypeError, ValueError):
        return 0.0


def _empty() -> dict[str, float]:
    return dict.fromkeys(FIELDS, 0.0)


def report(records: list[dict[str, Any]], year: int) -> dict[str, Any]:
    start, end = date(year, 1, 1), date(year + 1, 1, 1)
    months = {m: _empty() for m in range(1, 13)}
    channels: dict[str, dict[str, float]] = {}
    for r in records:
        if r.get("blockiert") or not r.get("anreise") or not r.get("abreise"):
            continue
        arrival, departure = date.fromisoformat(r["anreise"]), date.fromisoformat(r["abreise"])
        brutto, netto = _num(r.get("brutto")), _num(r.get("netto"))
        kanal = r.get("kanal") or "–"
        if r.get("storniert"):
            if brutto and start <= arrival < end:
                months[arrival.month]["storno_umsatz"] += brutto
                channels.setdefault(kanal, _empty())["storno_umsatz"] += brutto
            continue
        n = int(r.get("naechte") or 0)
        if not n:
            continue
        if start <= arrival < end:
            months[arrival.month]["anreisen"] += 1
            channels.setdefault(kanal, _empty())["anreisen"] += 1
        share = {"umsatz": brutto / n, "provision": (brutto - netto) / n, "erloes": netto / n,
                 "kurtaxe": _num(r.get("kurtaxe")) / n, "ust": _num(r.get("ust")) / n}
        var_n = r.get("var_naechte") or []
        day = max(arrival, start)
        while day < min(departure, end):
            i = (day - arrival).days
            for acc in (months[day.month], channels.setdefault(kanal, _empty())):
                acc["naechte"] += 1
                for k, v in share.items():
                    acc[k] += v
                acc["var_kosten"] += _num(var_n[i]) if i < len(var_n) else 0.0
            day += timedelta(days=1)

    def rnd(a: dict[str, float]) -> dict[str, Any]:
        return {k: (int(v) if k in ("naechte", "anreisen") else round(v, 2)) for k, v in a.items()}

    total = _empty()
    for a in months.values():
        for k in FIELDS:
            total[k] += a[k]
    return {"jahr": year, "monate": [{"monat": m, **rnd(a)} for m, a in months.items()],
            "summe": rnd(total),
            "kanaele": sorted(({"kanal": k, **rnd(a)} for k, a in channels.items()), key=lambda x: -x["umsatz"])}
