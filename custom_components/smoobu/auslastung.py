"""Auslastungsoptimierer (v1.22.0b1, Issue #29, Wunsch Betreiber 11.12.2026). Reine Logik ohne Home Assistant.

Ziel: Bei mehreren gleichwertigen Unterkünften Direktbuchungen so verteilen, dass möglichst wenige Nächte in
unverkäuflichen Lücken landen (z. B. eine einzelne Nacht zwischen zwei Buchungen bei Mindestaufenthalt 2).

Regeln (Entscheidungen Betreiber):
- Tauschbar sind nur Unterkünfte, die in den Einstellungen in **einer Gruppe** stehen (gleichwertig: Preis,
  Größe, Ausstattung). Umgebucht wird nur innerhalb einer Gruppe, **gleicher Zeitraum, gleicher Preis**.
- Nur **Direktbuchungen**: Portalbuchungen gehören dem Portal (per API nicht verschiebbar, Doppelbuchungsgefahr).
- Nie kurz vor der Anreise (`lead_days`), nie laufende oder vergangene Aufenthalte, nie Sperren.
- Nur **einzelne Verschiebungen in eine freie Unterkunft** – kein Tausch zweier Buchungen (dabei wäre kurz eine
  Doppelbelegung in Smoobu nötig). Mehrere Verschiebungen werden nacheinander gesucht, jede gilt auf dem Stand
  nach der vorherigen.
- Eine Verschiebung muss mindestens `min_gain` unverkäufliche Nächte einsparen.

Ziele (Einstellung „Ziel“):
- „luecken“ (Standard): nur unverkäufliche Lücken vermeiden.
- „verdichten“ (Wunsch Betreiber 11.12.2026): Buchungen möglichst in die **zuerst genannte** Unterkunft der
  Gruppe schieben, damit die anderen lange frei bleiben (lange Aufenthalte, Eigennutzung, weniger Heizen und
  Reinigen). Vorrang hat immer: keine zusätzlichen unverkäuflichen Nächte.

Ergänzungen Betreiber 11.12.2026:
- **Kompromiss beim Verdichten** (`tol`, Standard 1): Lücken bis zu dieser Länge nimmt das Verdichten in Kauf;
  längere (noch unter dem Mindestaufenthalt) bleiben verboten. Beim Ziel „Lücken vermeiden“ gilt keine Toleranz.
- **Wochentage** (`weights`, zuschaltbar): eine freie Nacht zählt mit der Belegungsquote ihres Wochentags der
  letzten 12 Monate – eine Lücke am schwachen Dienstag wiegt weniger als am Samstag.

Bewertung je Unterkunft im Zeitraum [heute, heute + horizon): jede freie Strecke **zwischen zwei Belegungen**
(Buchung oder Sperre), die kürzer als `min_nights` ist, zählt mit ihrer Länge als unverkäuflich. Freie Zeit am
Anfang (ab heute) oder am Ende des Zeitraums zählt nicht – dort kann noch gebucht werden.
"""

from __future__ import annotations

from datetime import date, timedelta
from typing import Any

MODES = ("aus", "vorschlag", "automatisch")
GOALS = ("luecken", "verdichten")
DEFAULTS = {"mode": "aus", "lead_days": 7, "min_nights": 2, "min_gain": 1, "horizon": 180, "max_moves": 10}


def _d(s: str) -> date:
    return date.fromisoformat(str(s)[:10])


def _occupied(records: list[dict[str, Any]]) -> list[tuple[date, date]]:
    """Belegte Intervalle [Anreise, Abreise) ohne Stornos, sortiert."""
    return sorted((_d(r["anreise"]), _d(r["abreise"])) for r in records
                  if not r.get("storniert") and r.get("anreise") and r.get("abreise") and r["abreise"] > r["anreise"])


def lost_nights(records: list[dict[str, Any]], today: date, horizon: int, min_nights: int, *, tol: int = 0,
                weights: dict[int, float] | None = None) -> float:
    """Unverkäufliche Nächte einer Unterkunft: freie Strecken zwischen zwei Belegungen, kürzer als min_nights.

    tol: Lücken bis zu dieser Länge zählen nicht (Kompromiss beim Verdichten). weights: Gewicht je Wochentag
    (0 = Montag; Belegungsquote des Wochentags) – eine freie Nacht an einem schwachen Tag kostet weniger."""
    end = today + timedelta(days=horizon)
    occ = [(a, b) for a, b in _occupied(records) if b > today and a < end]
    lost = 0.0
    for (_a1, b1), (a2, _b2) in zip(occ, occ[1:]):
        gap = (a2 - max(b1, today)).days
        if tol < gap < min_nights and b1 >= today:
            lost += sum((weights or {}).get((b1 + timedelta(days=i)).weekday(), 1.0) for i in range(gap))
    return round(lost, 4)


def free(records: list[dict[str, Any]], arrival: str, departure: str, ignore_id: Any = None) -> bool:
    return not any(r["id"] != ignore_id and not r.get("storniert") and r["anreise"] < departure and r["abreise"] > arrival
                   for r in records)


def movable(r: dict[str, Any], today: date, lead_days: int) -> bool:
    return (r.get("gruppe") == "Direkt" and not r.get("blockiert") and not r.get("storniert")
            and bool(r.get("anreise")) and _d(r["anreise"]) >= today + timedelta(days=lead_days))


def score(by_apt: dict[int, list[dict[str, Any]]], today: date, horizon: int, min_nights: int, *, tol: int = 0,
          weights: dict[int, float] | None = None) -> float:
    return round(sum(lost_nights(recs, today, horizon, min_nights, tol=tol, weights=weights) for recs in by_apt.values()), 4)


def weekday_weights(records: list[dict[str, Any]], today: date, days: int = 365) -> dict[int, float]:
    """Belegungsquote je Wochentag der letzten `days` Tage (alle Unterkünfte), mindestens 0.1 – ohne Daten 1.0."""
    start = today - timedelta(days=days)
    nights = [0] * 7
    for a, b in _occupied([r for r in records if not r.get("blockiert")]):
        d = max(a, start)
        while d < min(b, today):
            nights[d.weekday()] += 1
            d += timedelta(days=1)
    top = max(nights)
    return {i: (max(n / top, 0.1) if top else 1.0) for i, n in enumerate(nights)}


def _nights_in(records: list[dict[str, Any]], today: date, horizon: int) -> int:
    end = today + timedelta(days=horizon)
    return sum(max((min(b, end) - max(a, today)).days, 0) for a, b in _occupied(records))


def _value(state: dict[int, list[dict[str, Any]]], g: list[int], today: date, horizon: int, min_nights: int,
           goal: str, tol: int, weights: dict[int, float] | None) -> tuple[float, int, float]:
    """(unverkäufliche Nächte gewichtet, belegte Nächte gewichtet nach Rang, unverkäufliche Nächte ungewichtet)
    – kleiner ist besser; Rang 0 = zuerst füllen. Toleranz nur beim Verdichten."""
    grp = {a: state[a] for a in g}
    lost = score(grp, today, horizon, min_nights, tol=tol if goal == "verdichten" else 0, weights=weights)
    spread = sum(rank * _nights_in(state[a], today, horizon) for rank, a in enumerate(g)) if goal == "verdichten" else 0
    return lost, spread, score(grp, today, horizon, min_nights)


def plan(by_apt: dict[int, list[dict[str, Any]]], groups: list[list[int]], today: date, *, lead_days: int = 7,
         min_nights: int = 2, min_gain: int = 1, horizon: int = 180, max_moves: int = 10,
         ignored: set[str] | None = None, goal: str = "luecken", tol: int = 1,
         weights: dict[int, float] | None = None) -> dict[str, Any]:
    """Verschiebungen (gierig, jeweils die beste), die unverkäufliche Nächte einsparen.

    by_apt: {Wohnungs-ID: Datensätze}. Rückgabe {"vorher", "nachher", "schritte": [{buchung_id, von, nach, anreise,
    abreise, gast, spart}]}. `ignored`: Schlüssel „buchung_id>ziel“, die der Betreiber abgelehnt hat.
    """
    ignored = ignored or set()
    state = {apt: [dict(r) for r in recs] for apt, recs in by_apt.items()}
    groups = [[a for a in g if a in state] for g in groups]
    groups = [g for g in groups if len(g) >= 2]
    before = int(round(sum(score({a: state[a] for a in g}, today, horizon, min_nights) for g in groups)))
    steps: list[dict[str, Any]] = []
    moved: set[Any] = set()
    while len(steps) < max_moves:
        best: tuple[int, dict[str, Any]] | None = None
        for g in groups:
            cur = _value(state, g, today, horizon, min_nights, goal, tol, weights)
            for src in g:
                for r in state[src]:
                    if r["id"] in moved or not movable(r, today, lead_days) or _d(r["anreise"]) >= today + timedelta(days=horizon):
                        continue
                    for dst in g:
                        if dst == src or f"{r['id']}>{dst}" in ignored or not free(state[dst], r["anreise"], r["abreise"]):
                            continue
                        trial = {a: state[a] for a in g}
                        trial[src] = [x for x in state[src] if x["id"] != r["id"]]
                        trial[dst] = [*state[dst], {**r, "wohnung_id": dst}]
                        new = _value(trial, g, today, horizon, min_nights, goal, tol, weights)
                        saved_w, plain = round(cur[0] - new[0], 4), int(round(cur[2] - new[2]))
                        if saved_w < 0:
                            continue  # nie mehr (über die Toleranz hinaus) unverkäufliche Nächte
                        if goal == "verdichten":
                            if not (saved_w > 0 or new[1] < cur[1]):
                                continue
                        elif not (plain >= min_gain or (weights and saved_w >= 0.25)):
                            continue
                        key = (saved_w, cur[1] - new[1])
                        if best is None or key > best[0] or (key == best[0] and r["anreise"] < best[1]["anreise"]):
                            best = (key, {"buchung_id": r["id"], "von": src, "nach": dst, "anreise": r["anreise"],
                                          "abreise": r["abreise"], "gast": r.get("gast"), "spart": max(plain, 0),
                                          "neue_luecke": max(-plain, 0),
                                          "grund": "luecke" if plain > 0 or (goal != "verdichten") else "verdichten"})
        if best is None:
            break
        step = best[1]
        rec = next(x for x in state[step["von"]] if x["id"] == step["buchung_id"])
        state[step["von"]] = [x for x in state[step["von"]] if x["id"] != step["buchung_id"]]
        state[step["nach"]] = [*state[step["nach"]], {**rec, "wohnung_id": step["nach"]}]
        moved.add(step["buchung_id"])
        steps.append(step)
    after = int(round(sum(score({a: state[a] for a in g}, today, horizon, min_nights) for g in groups)))
    return {"vorher": before, "nachher": after, "schritte": steps}


def clean_groups(value: Any, apartments: set[int] | None = None) -> list[list[int]]:
    """Gruppen validieren: Listen von Wohnungs-IDs, je Gruppe ≥ 2, jede Wohnung höchstens in einer Gruppe."""
    if not isinstance(value, list):
        raise ValueError("invalid_list")
    seen: set[int] = set()
    out = []
    for g in value:
        if not isinstance(g, list):
            raise ValueError("invalid_list")
        ids = []
        for x in g:
            i = int(x)
            if apartments is not None and i not in apartments:
                raise ValueError("unknown_apartment")
            if i in seen:
                raise ValueError("duplicate_apartment")
            seen.add(i)
            ids.append(i)
        if len(ids) >= 2:
            out.append(ids)
    return out


# --- Kennzahlen für die KI-Prüfung der Regeln (v1.22.0b1, Wunsch Betreiber 11.12.2026) -----------------------------
# Nur Zahlen, keine Gastdaten: Belegung je Wochentag, Aufenthaltslängen, Vorlauf, Lücken nach Länge (Vergangenheit
# und Zukunft), Anteil Direktbuchungen. Die KI schlägt daraus Regeländerungen vor; geändert wird nur per Klick.
WEEKDAYS = ("Mo", "Di", "Mi", "Do", "Fr", "Sa", "So")


def _hist(values: list[int], bins: tuple[int, ...]) -> dict[str, int]:
    out: dict[str, int] = {}
    for v in values:
        label = next((f"≤{b}" for b in bins if v <= b), f">{bins[-1]}")
        out[label] = out.get(label, 0) + 1
    return out


def gaps_by_length(records: list[dict[str, Any]], start: date, end: date) -> dict[str, int]:
    """Freie Strecken zwischen zwei Belegungen im Zeitraum, nach Länge in Nächten."""
    occ = [(a, b) for a, b in _occupied(records) if b > start and a < end]
    lens = [(a2 - b1).days for (_a1, b1), (a2, _b2) in zip(occ, occ[1:]) if (a2 - b1).days > 0]
    return _hist(lens, (1, 2, 3, 6, 13))


def stats(by_apt: dict[int, list[dict[str, Any]]], today: date, names: dict[int, str] | None = None,
          days: int = 365) -> dict[str, Any]:
    names = names or {}
    start = today - timedelta(days=days)
    out: dict[str, Any] = {"zeitraum_tage": days, "unterkuenfte": {}}
    for apt, recs in by_apt.items():
        real = [r for r in recs if not r.get("storniert") and not r.get("blockiert") and r.get("anreise")]
        past = [r for r in real if start.isoformat() <= r["anreise"] < today.isoformat()]
        wd = [0] * 7
        for a, b in _occupied(past):
            d = a
            while d < min(b, today):
                wd[d.weekday()] += 1
                d += timedelta(days=1)
        weeks = max(days / 7, 1)
        out["unterkuenfte"][names.get(apt, str(apt))] = {
            "belegung_je_wochentag_prozent": {WEEKDAYS[i]: round(100 * n / weeks) for i, n in enumerate(wd)},
            "aufenthalte": len(past),
            "naechte_je_aufenthalt": _hist([int(r.get("naechte") or (_d(r["abreise"]) - _d(r["anreise"])).days) for r in past], (1, 2, 3, 5, 7, 14)),
            "vorlauf_tage": _hist([int(r["vorlauf_tage"]) for r in past if r.get("vorlauf_tage") is not None], (1, 3, 7, 14, 30, 90)),
            "anteil_direkt_prozent": round(100 * sum(1 for r in past if r.get("gruppe") == "Direkt") / len(past)) if past else None,
            "luecken_vergangen": gaps_by_length(recs, start, today),
            "luecken_kommend_180_tage": gaps_by_length(recs, today, today + timedelta(days=180)),
        }
    return out
