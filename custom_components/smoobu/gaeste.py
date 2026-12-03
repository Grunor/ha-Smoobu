"""Stammgast-Vorschlag in der Kalender-Maske „＋ → Buchung“ (ab v1.21.0b3, Wunsch Betreiber 01.12.2026).

Entscheidungen Betreiber (01.12.2026):
- Beim Tippen in Vor- oder Nachname schlägt die Maske bekannte Gäste vor (eigene Liste statt HTML-Datalist,
  wie bei den Entitäten-Vorschlägen in den Einstellungen).
- Gesucht wird in **allen** Buchungen des Kontos (Direkt- und Portalbuchungen, alle Wohnungen).
- Ein Treffer füllt **alle Gastfelder** der Maske: Vorname, Nachname, E-Mail, Telefon, Sprache, Erwachsene,
  Kinder, Ankunftszeit, Hund. Bewusst nicht übernommen: Notiz (enthält z. B. Türcode-Zeilen und Portal-Angaben),
  Preis/Anzahlung/Bezahlt (gelten je Buchung, Preis kommt aus dem Preisvorschlag) und Kanal (immer Direktkanal).
- Recht: „gaeste“ (Gästedaten sehen) – ohne dieses Recht gibt es keine Vorschläge.

Wiedererkennung desselben Gastes wie bei der Stammgast-Statistik (analytics._guest_keys: Smoobu-Gast-ID, E-Mail,
voller Name); Buchungen, die ein Merkmal teilen, werden zu einem Gast zusammengefasst (auch über Ketten, z. B.
Buchung A und B teilen die E-Mail, B und C die Gast-ID → ein Gast).
"""

from __future__ import annotations

from typing import Any

from .analytics import _guest_keys

MIN_QUERY = 2  # erst ab 2 Zeichen suchen (weniger Treffer-Rauschen, keine Liste aller Gäste)
MAX_HITS = 8
# Weiterleitungsadressen der Portale: E-Mails an sie erreichen den Gast oft nur während der Portal-Buchung
_PORTAL_MAIL = ("guest.booking.com", "guest.airbnb.com", "airbnb.com", "messages.homeaway.com", "guest.expedia.com")


def _norm(text: Any) -> str:
    return " ".join(str(text or "").casefold().split())


def last_name(r: dict[str, Any]) -> str:
    """Nachname: Smoobu-Feld, sonst voller Name ohne den Vornamen am Anfang."""
    if r.get("nachname"):
        return str(r["nachname"]).strip()
    full, first = str(r.get("gast") or "").strip(), str(r.get("vorname") or "").strip()
    if first and full.casefold().startswith(first.casefold()):
        return full[len(first):].strip()
    return full if not first else ""


def portal_mail(mail: Any) -> bool:
    """True, wenn die Adresse eine Portal-Weiterleitung ist (Hinweis in der Liste)."""
    domain = str(mail or "").rsplit("@", 1)[-1].casefold()
    return any(domain == d or domain.endswith(f".{d}") for d in _PORTAL_MAIL)


def _groups(records: list[dict[str, Any]]) -> list[list[dict[str, Any]]]:
    """Buchungen je Gast (Union-Find über gemeinsame Merkmale)."""
    parent = list(range(len(records)))

    def find(i: int) -> int:
        while parent[i] != i:
            parent[i] = parent[parent[i]]
            i = parent[i]
        return i

    first_of: dict[str, int] = {}
    for i, r in enumerate(records):
        for k in _guest_keys(r):
            if k in first_of:
                parent[find(i)] = find(first_of[k])
            else:
                first_of[k] = i
    out: dict[int, list[dict[str, Any]]] = {}
    for i, r in enumerate(records):
        out.setdefault(find(i), []).append(r)
    return list(out.values())


def _latest(items: list[dict[str, Any]], key: str) -> Any:
    """Wert aus der jüngsten Buchung, in der das Feld gefüllt ist (z. B. Telefon fehlt bei manchen Portalen)."""
    for r in items:
        val = r.get(key)
        if val not in (None, ""):
            return val
    return None


def _distinct(items: list[dict[str, Any]], key: str) -> list[str]:
    """Alle verschiedenen Werte eines Felds (Groß-/Kleinschreibung egal), Reihenfolge wie items (jüngste zuerst)."""
    seen, out = set(), []
    for r in items:
        val = str(r.get(key) or "").strip()
        if val and val.casefold() not in seen:
            seen.add(val.casefold())
            out.append(val)
    return out


def search(records: list[dict[str, Any]], query: str, limit: int = MAX_HITS) -> list[dict[str, Any]]:
    """Bekannte Gäste, deren Name alle Suchwörter enthält; jüngster Aufenthalt zuerst.

    Sperren zählen nicht. Stornierte Buchungen machen einen Gast bekannt (z. B. bucht er danach direkt),
    zählen aber nicht als Aufenthalt; die Felder kommen bevorzugt aus nicht stornierten Buchungen.
    """
    words = _norm(query).split()
    if len("".join(words)) < MIN_QUERY:
        return []
    guests = [r for r in records if not r.get("blockiert") and (r.get("gast") or r.get("vorname") or r.get("nachname"))]
    hits = []
    for items in _groups(guests):
        # jüngste zuerst; nicht stornierte vor stornierten
        items.sort(key=lambda r: (not r.get("storniert"), r.get("anreise") or "", r.get("id") or 0), reverse=True)
        names = {_norm(r.get("gast")) for r in items} | {_norm(f"{r.get('vorname') or ''} {last_name(r)}") for r in items}
        if not any(all(w in n for w in words) for n in names):
            continue
        top = items[0]
        stays = [r for r in items if not r.get("storniert")]
        mail = _latest(items, "email")
        check_in = _latest(stays or items, "check_in")
        hits.append({
            "vorname": str(top.get("vorname") or "").strip(),
            "nachname": last_name(top),
            "email": mail,
            "email_portal": portal_mail(mail),
            # v1.21.0b4 (Wunsch Betreiber 02.12.2026): alle bekannten Adressen, jüngste zuerst → Auswahl in der Maske
            "emails": _distinct(items, "email"),
            "telefon": _latest(items, "telefon"),
            "sprache": (str(_latest(items, "sprache") or "")[:2].casefold() or None),
            "erwachsene": top.get("erwachsene"),
            "kinder": top.get("kinder"),
            "check_in": str(check_in)[:5] if check_in else None,
            # v1.21.0b9: jüngste bekannte Anschrift
            "adresse": next((r["adresse"] for r in items if r.get("adresse")), None),
            "hund": bool(top.get("hund")),
            "aufenthalte": len(stays),
            "zuletzt_anreise": top.get("anreise"),
            "zuletzt_wohnung": top.get("wohnung"),
            "zuletzt_kanal": top.get("kanal"),
            "zuletzt_storniert": bool(top.get("storniert")),
        })
    hits.sort(key=lambda h: h["zuletzt_anreise"] or "", reverse=True)
    return hits[:limit]
