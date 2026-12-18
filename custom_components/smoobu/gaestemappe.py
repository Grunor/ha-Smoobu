"""Digitale Gästemappe per Link (v1.21.0b12, „2.0“ ab v1.21.0b15, BETA „gaestemappe“, Issue #1).

Entscheidungen Betreiber (03.12.2026):
- Je Buchung ein eigener, nicht erratbarer Link (secrets.token_urlsafe) auf eine Seite, die Home Assistant selbst
  ausliefert (ohne Anmeldung). Voraussetzung: HA ist von außen erreichbar (externe URL, z. B. Nabu Casa).
- Die Integration schickt den Link automatisch `guide_send_days` Tage vor der Anreise per Smoobu-Nachricht
  (Text einstellbar; 0 = nicht automatisch). Platzhalter `{{ gaestemappe }}` in eigenen Antworten.
- Gültig ab Buchung bis 7 Tage nach der Abreise (bis v1.21.0b20: ab 14 Tage vorher bis 1 Tag danach); Storno → ungültig.

„Gästemappe 2.0“ (v1.21.0b15, Wunsch Betreiber 03.12.2026: „etwas Überwältigendes“):
- Modernes, mobiles Design (Titelbild, Karten, Akzentfarbe, Hell/Dunkel), Deutsch/Englisch nach Buchungssprache.
- Passt sich der **Phase** an: vor der Anreise (Countdown, Anreise, Zugang oben), während des Aufenthalts
  (WLAN, Live-Werte, Anleitungen oben), am Abreisetag (Checkliste und „Wir sind abgereist“ oben).
- Bereiche je Wohnung ein-/ausschaltbar und sortierbar (`bereiche`, `aus`); eigene Bereiche.
- Aufenthalt (Countdown, „In Kalender eintragen“ .ics, Route), Türcode erst ab Gültigkeit, Anreise mit Fotos,
  WLAN mit QR-Code, Anleitungen zum Aufklappen, Hausregeln, **Wetter** für die Aufenthaltstage (weather.*),
  **Live aus dem Haus** (nur ausdrücklich freigegebene Entitäten, nur lesend), **Umgebung** nach Kategorien mit
  Kartenlink, Kontakt/Notfall, **Abreise**: Checkliste + Button „Wir sind abgereist“ → sofort Push an die
  zugewiesene Reinigungskraft (sonst an alle mit „Reinigung zuweisen“), Ereignis `smoobu_gast_abgereist`.
- „Wir sind abgereist“ ist mit der Belegung verknüpft: die tatsächliche Abreisezeit wird in Smoobu gesetzt
  (departureTime), damit gelten Wohnung, Reinigungsfenster und Türcode ab dann als frei.
- **Verlängerung / späterer Check-out** (je Wohnung einschaltbar): nur angeboten, wenn die Wohnung danach frei ist
  (keine Anreise am Abreisetag bzw. freie Folgenächte, höchstens 7). Der Gast stellt eine **Anfrage** – sie geht
  als interne Smoobu-Nachricht und Push an den Betreiber, der selbst bestätigt (nichts wird automatisch gebucht).
- **Haus steuern** (Wunsch Betreiber 03.12.2026): Heizung (Solltemperatur in ±0,5-°C-Schritten, nur im eingestellten
  Bereich, Standard 16–24 °C) und Licht/Schalter ein/aus – nur für je Wohnung **ausdrücklich freigegebene**
  Entitäten (climate, light, switch, input_boolean), nur **während des Aufenthalts** (Check-in bis Check-out),
  höchstens CONTROL_LIMIT Schaltungen je Stunde und Buchung; jede Aktion als Ereignis `smoobu_gast_steuerung`.
- **Schnell-Rückmeldungen** (Wunsch Betreiber 03.12.2026): Buttons wie „Mir gefällt es hier! 😍“, „Wir sind gut
  angekommen“, „Etwas funktioniert nicht 🔧“ (positiv/neutral/kritisch, je Wohnung anpassbar, optional mit Kommentar)
  → sofort Push an den Betreiber (kritische dringend) und als interne Nachricht im Smoobu-Verlauf der Buchung
  (ab v1.21.0b17, vorher Notiz; der Gast sieht sie nicht); höchstens
  FEEDBACK_LIMIT je Tag und Buchung, Ereignis `smoobu_gast_rueckmeldung`.
- **Fotos vom Gast** (Wunsch Betreiber 03.12.2026): bei „Kurz an uns“ ein Foto anhängen (auch nur mit Kommentar über
  „Senden“). Gespeichert in .storage/smoobu_gaestemappe/<Eintrag>/gast – **nicht öffentlich**, nur für angemeldete
  Benutzer mit „Gästedaten“ (Push-Bild, Buchungsdetails), nach GUEST_PHOTO_DAYS Tagen automatisch gelöscht.
- **Sprache des Gastes** (v1.21.0b19, Wunsch Betreiber): Deutsch und Englisch aus den eigenen Texten; jede andere
  Sprache der Buchung (nl, fr, pl …) übersetzt die KI des Assistenten (ai_task) einmal je Sprache – Oberfläche und Inhalte,
  gespeichert und nur für geänderte Texte erneuert. Nie an die KI: WLAN-Passwort, Türcode, Gastnamen. Ohne KI: Englisch.
  Testansicht: ?lang=xx.
- **Wiederkommen** (v1.21.0b19, Wunsch Betreiber): die nächsten freien Zeiträume (aus der Belegung, ohne Preise) mit
  „Anfragen“ (Smoobu-Nachricht intern + Push) und optional dem eigenen Direktbuchungs-Link.
- **Bezahlen mit PayPal** (v1.21.0b19): bei offenem Betrag einer Direktbuchung Button auf paypal.me/<Name>/<Betrag>.
- **Extras** (v1.21.0b19, z. B. „Wallbox laden“): frei definierbare Zusatzleistungen, der Gast fragt mit Kommentar an
  (Smoobu-Nachricht intern + Push); höchstens 10 Anfragen je Tag und Buchung.
- **Häufige Fragen** (v1.21.0b19, Wunsch Betreiber): Frage/Antwort-Liste je Wohnung (DE/EN), aufklappbar.
- „Zum Startbildschirm hinzufügen“ (Web-App-Manifest; Android: Installationsabfrage, iPhone: Anleitung).
- **Testansicht** je Wohnung (Einstellungen): fester Vorschau-Link mit Beispielgast, Phase wählbar (?phase=),
  Buttons ohne Wirkung.
- Bilder (Titelbild, Anreise-Fotos, Anleitungen) werden in HA hochgeladen (.storage/smoobu_gaestemappe) und nur
  über einen gültigen Link ausgeliefert.

Sicherheit: 32 Zeichen Zufall, Sperre nach vielen Fehlversuchen je IP (gültige Links nie), `noindex`, kein Caching,
keine Referrer; Skripte nur aus derselben Quelle (CSP 'self'). Der Gast kann nur ausdrücklich freigegebene Geräte
während seines Aufenthalts bedienen und Anfragen/Rückmeldungen senden (je Art begrenzt); „abgereist“ nur am letzten
Tag. Wer den Link hat, sieht den Türcode, solange er gilt, und das WLAN-Passwort (README-Hinweis).
Link gültig ab Buchung bis VALID_AFTER_DAYS nach Abreise (v1.21.0b21).
"""

from __future__ import annotations

import asyncio
import html
import io
import json
import logging
import mimetypes
import re
import secrets
import time as _time
import uuid
from datetime import date, datetime, time, timedelta
from pathlib import Path
from typing import Any, Callable
from urllib.parse import quote

from aiohttp import web
from homeassistant.components.http import HomeAssistantView
from homeassistant.core import HomeAssistant
from homeassistant.helpers.event import async_track_time_interval
from homeassistant.helpers.network import NoURLAvailableError, get_url
from homeassistant.helpers.storage import Store
from homeassistant.util import dt as dt_util

from .const import DOMAIN

_LOGGER = logging.getLogger(__name__)

CONF_GUIDE_ENABLED = "guide_enabled"
CONF_GUIDE_CONTENT = "guide_content"      # {Wohnungs-ID: Konfiguration (siehe validate_config)}
CONF_GUIDE_SEND_DAYS = "guide_send_days"  # 0 = nicht automatisch senden
CONF_GUIDE_BASE_URL = "guide_base_url"    # v1.22.0b1 (#31): eigene Adresse für Links, z. B. https://gaeste.example.de
CONF_GUIDE_MESSAGE = "guide_message"      # Text (DE), {vorname} und {link}
CONF_GUIDE_MESSAGE_EN = "guide_message_en"
DEFAULT_SEND_DAYS = 3
MIN_VALID_DAYS = 14  # nur noch Untergrenze (Kompatibilität)
VALID_AFTER_DAYS = 7
# v1.23.0b2: Links zu Bewertung und Social Media (Schlüssel → Symbol, DE, EN)
SOCIAL = {"link_bewertung": ("⭐", "Bewerten", "Leave a review"), "link_instagram": ("📸", "Instagram", "Instagram"),
          "link_facebook": ("👍", "Facebook", "Facebook"), "link_webseite": ("🌐", "Webseite", "Website")}

# v1.23.0b2: Texte der Gästemappe in der Du-Form (eine Person); Schlüssel = Ihr-Form wie in render()
DU_FORM = {
    "Ihr seid hier": "Du bist hier",
    "Danke für euren Besuch": "Danke für deinen Besuch",
    "Hier findet ihr alles für euren Aufenthalt.": "Hier findest du alles für deinen Aufenthalt.",
    "Die Vorhersage für euren Aufenthalt erscheint hier ein paar Tage vor der Anreise.":
        "Die Vorhersage für deinen Aufenthalt erscheint hier ein paar Tage vor der Anreise.",
    "Während eures Aufenthalts könnt ihr hier Heizung und Licht bedienen.":
        "Während deines Aufenthalts kannst du hier Heizung und Licht bedienen.",
    "Danke! Eure Nachricht ist bei uns angekommen.": "Danke! Deine Nachricht ist bei uns angekommen.",
    "Es hat euch gefallen? Hier sind die nächsten freien Termine – fragt einfach an.":
        "Es hat dir gefallen? Hier sind die nächsten freien Termine – frag einfach an.",
    "Bevor ihr geht": "Bevor du gehst",
    "Hat es euch gefallen? Über eine Bewertung freuen wir uns sehr.": "Hat es dir gefallen? Über eine Bewertung freuen wir uns sehr.",
    "Danke! Wir wissen Bescheid, dass ihr abgereist seid. Gute Heimreise!":
        "Danke! Wir wissen Bescheid, dass du abgereist bist. Gute Heimreise!",
    "Eure Ansprechperson": "Deine Ansprechperson",
    "Legt die Gästemappe auf euren Startbildschirm – dann ist alles mit einem Tipp da, auch ohne Suchen im Chat.":
        "Leg die Gästemappe auf deinen Startbildschirm – dann ist alles mit einem Tipp da, auch ohne Suchen im Chat.",
}

DEFAULT_MESSAGE = "Hallo {vorname},\n\nhier ist eure digitale Gästemappe mit allen Infos zur Anreise, WLAN und Hausregeln:\n{link}\n\nGute Anreise!"
DEFAULT_MESSAGE_EN = "Hello {vorname},\n\nhere is your digital guest guide with everything about arrival, Wi-Fi and house rules:\n{link}\n\nSafe travels!"
PLACEHOLDER_RE = re.compile(r"\{\{\s*g(?:ä|ae|a)stemappe\s*\}\}", re.IGNORECASE)
URL_PATH = "/api/smoobu/mappe/{token}"
TICK = timedelta(minutes=30)
FAIL_LIMIT, FAIL_WINDOW = 20, 600  # Fehlversuche je IP in Sekunden
_FAILS: dict[str, list[float]] = {}
IMG_DIR = "smoobu_gaestemappe"
IMG_MAX = 6 * 1024 * 1024
IMG_TYPES = {"image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp"}
IMG_RE = re.compile(r"^[0-9a-f]{32}\.(jpg|png|webp)$")
ENTITY_RE = re.compile(r"^[a-z_]+\.[a-z0-9_]+$")
COLOR_RE = re.compile(r"^#[0-9a-fA-F]{6}$")
EVENT_DEPARTED = "smoobu_gast_abgereist"
EVENT_CONTROL = "smoobu_gast_steuerung"
CONTROL_DOMAINS = ("climate", "light", "switch", "input_boolean")
CONTROL_LIMIT = 30
EVENT_FEEDBACK = "smoobu_gast_rueckmeldung"
FEEDBACK_LIMIT = 10
# Voreinstellung der Schnell-Rückmeldungen: (Art, Symbol, Deutsch, Englisch, Phasen)
DEFAULT_FEEDBACK = [
    ("neutral", "🚗", "Wir sind unterwegs!", "We are on our way!", "vor"),
    ("neutral", "🕗", "Wir kommen später an", "We will arrive later", "vor"),
    ("positiv", "🏡", "Wir sind gut angekommen", "We have arrived safely", "waehrend"),
    ("positiv", "😍", "Mir gefällt es hier!", "We love it here!", "waehrend"),
    ("positiv", "🙏", "Danke für die Gastfreundschaft!", "Thank you for your hospitality!", "waehrend,abreise,danach"),
    ("positiv", "✨", "Alles perfekt – gerne wieder!", "Everything perfect – we'll be back!", "abreise,danach"),
    ("neutral", "💬", "Kurze Frage – bitte meldet euch", "Quick question – please get in touch", "vor,waehrend"),
    ("negativ", "🔧", "Etwas funktioniert nicht", "Something isn't working", "waehrend"),
    ("negativ", "🌡️", "Es ist zu kalt / zu warm", "It's too cold / too warm", "waehrend"),
    ("negativ", "🧻", "Es fehlt etwas (z. B. Handtücher, Klopapier)", "Something is missing (e.g. towels, toilet paper)", "waehrend"),
    ("negativ", "🔊", "Es ist zu laut", "It's too noisy", "waehrend"),
]
FEEDBACK_KINDS = ("positiv", "neutral", "negativ")
GUEST_PHOTO_DAYS = 90
GUEST_PHOTO_MAX = 20  # je Buchung

# Bereiche: Schlüssel → (Deutsch, Englisch, Symbol); Reihenfolge = Standard
SECTIONS: dict[str, tuple[str, str, str]] = {
    "aufenthalt": ("Aufenthalt", "Your stay", "🗓️"),
    "zugang": ("Zugang", "Access", "🔑"),
    "anreise": ("Anreise", "Getting here", "🧭"),
    "wetter": ("Wetter", "Weather", "⛅"),
    "wlan": ("WLAN", "Wi-Fi", "📶"),
    "steuerung": ("Haus steuern", "Control the house", "🎛️"),
    "live": ("Live aus dem Haus", "Live from the house", "🏠"),
    "anleitungen": ("Unterkunft & Anleitungen", "The house & how-tos", "📘"),
    "hausregeln": ("Hausregeln", "House rules", "📋"),
    "umgebung": ("Umgebung", "Around here", "📍"),
    "eigene": ("Eigene Bereiche", "More", "✨"),
    "zahlung": ("Bezahlen", "Payment", "💳"),
    "extras": ("Extras", "Extras", "🛎️"),
    "wiederkommen": ("Wiederkommen", "Come back", "💚"),
    "faq": ("Häufige Fragen", "FAQ", "❓"),
    "rueckmeldung": ("Kurz an uns", "Quick message to us", "💬"),
    "abreise": ("Abreise", "Departure", "🧳"),
    "kontakt": ("Kontakt", "Contact", "☎️"),
}
# Phase → Bereiche, die nach oben rücken (in dieser Reihenfolge), der Rest folgt in der eingestellten Reihenfolge
PHASE_FIRST = {"vor": ["aufenthalt", "anreise", "zugang", "wetter"],
               "waehrend": ["zugang", "steuerung", "rueckmeldung", "wlan", "live", "wetter"],
               "abreise": ["abreise", "zahlung", "wiederkommen", "zugang"],
               "danach": ["wiederkommen", "abreise", "kontakt"]}
TIP_CATS: dict[str, tuple[str, str, str]] = {
    "essen": ("Essen & Trinken", "Food & drink", "🍽️"), "einkaufen": ("Einkaufen", "Shopping", "🛒"),
    "ausflug": ("Ausflüge", "Day trips", "🥾"), "kinder": ("Mit Kindern", "With kids", "🧸"),
    "hund": ("Mit Hund", "With dogs", "🐕"), "sonstiges": ("Tipps", "Tips", "⭐"),
}
TEXT_MAX, LIST_MAX = 4000, 40


# ---------------------------------------------------------------------------
# Konfiguration
# ---------------------------------------------------------------------------
def _txt(v: Any, n: int = TEXT_MAX) -> str:
    return str(v or "").strip()[:n]


def _img(v: Any) -> str | None:
    v = str(v or "").strip()
    return v if IMG_RE.fullmatch(v) else None


def validate_config(cfg: Any) -> dict[str, Any]:
    """Eine Wohnung prüfen/normalisieren; ValueError bei ungültigen Werten. Leere Felder fallen weg."""
    if not isinstance(cfg, dict):
        raise ValueError("invalid_list")
    out: dict[str, Any] = {}
    for k in ("willkommen", "willkommen_en", "adresse", "anreise", "anreise_en", "wlan_name", "wlan_passwort",
              "hausregeln", "hausregeln_en", "kontakt_name", "kontakt_telefon", "notfall", "notfall_en",
              "checkliste", "checkliste_en", "tipps", "tipps_en"):
        if _txt(cfg.get(k)):
            out[k] = _txt(cfg.get(k))
    for k in ("verlaengerung", "spaet_checkout"):
        if cfg.get(k):
            out[k] = True
    if cfg.get("spaet_bis"):
        if not re.fullmatch(r"\d{2}:\d{2}", str(cfg["spaet_bis"])):
            raise ValueError("invalid_time")
        out["spaet_bis"] = str(cfg["spaet_bis"])
    if cfg.get("spaet_preis") not in (None, ""):
        try:
            out["spaet_preis"] = round(max(float(cfg["spaet_preis"]), 0), 2)
        except (TypeError, ValueError) as err:
            raise ValueError("invalid_number") from err
    if cfg.get("farbe"):
        if not COLOR_RE.fullmatch(str(cfg["farbe"])):
            raise ValueError("invalid_color")
        out["farbe"] = str(cfg["farbe"]).lower()
    if cfg.get("wetter"):
        if not re.fullmatch(r"weather\.[a-z0-9_]+", str(cfg["wetter"])):
            raise ValueError("invalid_entity")
        out["wetter"] = str(cfg["wetter"])
    if _img(cfg.get("titelbild")):
        out["titelbild"] = _img(cfg["titelbild"])
    imgs = [i for i in (_img(x) for x in (cfg.get("anreise_bilder") or [])[:8]) if i]
    if imgs:
        out["anreise_bilder"] = imgs
    order = [s for s in (cfg.get("bereiche") or []) if s in SECTIONS]
    if order:
        out["bereiche"] = list(dict.fromkeys(order))
    off = [s for s in (cfg.get("aus") or []) if s in SECTIONS]
    if off:
        out["aus"] = list(dict.fromkeys(off))

    def items(key: str, fields: tuple[str, ...], need: str) -> None:
        rows = []
        for row in (cfg.get(key) or [])[:LIST_MAX]:
            if not isinstance(row, dict):
                raise ValueError("invalid_list")
            r = {f: _txt(row.get(f), 300 if f in ("titel", "titel_en", "name", "label", "label_en") else TEXT_MAX)
                 for f in fields if _txt(row.get(f))}
            if _img(row.get("bild")):
                r["bild"] = _img(row["bild"])
            if r.get(need):
                rows.append(r)
        if rows:
            out[key] = rows

    items("anleitungen", ("titel", "titel_en", "text", "text_en", "symbol"), "titel")
    items("eigene", ("titel", "titel_en", "text", "text_en", "symbol"), "titel")
    items("faq", ("frage", "frage_en", "antwort", "antwort_en"), "frage")  # v1.21.0b19
    items("extras", ("name", "name_en", "symbol", "text", "text_en"), "name")  # v1.21.0b19
    if cfg.get("wiederkommen"):
        out["wiederkommen"] = True
    if cfg.get("buchungslink"):
        if not re.match(r"^https://", str(cfg["buchungslink"])):
            raise ValueError("invalid_link")
        out["buchungslink"] = _txt(cfg["buchungslink"], 300)
    # v1.23.0b2: Bewertung und Social Media (nur https)
    for k in SOCIAL:
        if cfg.get(k):
            if not re.match(r"^https://", str(cfg[k])):
                raise ValueError("invalid_link")
            out[k] = _txt(cfg[k], 300)
    if cfg.get("paypal_me"):
        name = str(cfg["paypal_me"]).strip().removeprefix("https://").removeprefix("paypal.me/").removeprefix("www.paypal.me/").strip("/")
        if not re.fullmatch(r"[A-Za-z0-9._-]{2,40}", name):
            raise ValueError("invalid_paypal")
        out["paypal_me"] = name
    items("orte", ("name", "kategorie", "text", "text_en", "link", "adresse"), "name")
    for r in out.get("orte", []):
        if r.get("kategorie") not in TIP_CATS:
            r["kategorie"] = "sonstiges"
        if r.get("link") and not re.match(r"^https?://", r["link"]):
            raise ValueError("invalid_link")
    live = []
    for row in (cfg.get("live") or [])[:12]:
        if isinstance(row, dict) and not str(row.get("entity") or "").strip():
            continue  # leere Zeile aus dem Editor
        if not isinstance(row, dict) or not ENTITY_RE.fullmatch(str(row.get("entity") or "")):
            raise ValueError("invalid_entity")
        live.append({"entity": str(row["entity"]), **{f: _txt(row.get(f), 80) for f in ("label", "label_en", "symbol") if _txt(row.get(f))}})
    if live:
        out["live"] = live
    ctrl = []
    for row in (cfg.get("steuerung") or [])[:12]:
        ent = str((row or {}).get("entity") or "").strip()
        if not ent:
            continue  # leere Zeile aus dem Editor
        if not ENTITY_RE.fullmatch(ent) or ent.split(".")[0] not in CONTROL_DOMAINS:
            raise ValueError("invalid_entity")
        r = {"entity": ent, **{f: _txt(row.get(f), 80) for f in ("label", "label_en", "symbol") if _txt(row.get(f))}}
        if ent.startswith("climate."):
            try:
                lo, hi = float(row.get("min") or 16), float(row.get("max") or 24)
            except (TypeError, ValueError) as err:
                raise ValueError("invalid_number") from err
            if not 5 <= lo < hi <= 30:
                raise ValueError("invalid_number")
            r.update(min=lo, max=hi)
        ctrl.append(r)
    if ctrl:
        out["steuerung"] = ctrl
    fb = []
    for row in (cfg.get("rueckmeldungen") or [])[:20]:
        if not isinstance(row, dict) or not _txt(row.get("text"), 120):
            continue
        fb.append({"text": _txt(row.get("text"), 120), "art": row.get("art") if row.get("art") in FEEDBACK_KINDS else "neutral",
                   **{f: _txt(row.get(f), 120 if f == "text_en" else 8) for f in ("text_en", "symbol") if _txt(row.get(f))}})
    if fb:
        out["rueckmeldungen"] = fb
    return out


def feedback_list(cfg: dict[str, Any]) -> list[dict[str, Any]]:
    """Eigene Schnell-Rückmeldungen der Wohnung, sonst die Voreinstellung (mit Phasen)."""
    own = cfg.get("rueckmeldungen")
    if own:
        return [{**r, "phasen": "vor,waehrend,abreise,danach"} for r in own]
    return [{"art": a, "symbol": sym, "text": de, "text_en": en, "phasen": ph} for a, sym, de, en, ph in DEFAULT_FEEDBACK]


def section_order(cfg: dict[str, Any], phase: str) -> list[str]:
    base = [s for s in (cfg.get("bereiche") or []) if s in SECTIONS] + [s for s in SECTIONS if s not in (cfg.get("bereiche") or [])]
    off = set(cfg.get("aus") or [])
    first = [s for s in PHASE_FIRST.get(phase, []) if s in base]
    return [s for s in dict.fromkeys(first + base) if s not in off]


def phase_of(start: datetime, end: datetime, now: datetime) -> str:
    """vor | waehrend | abreise (Abreisetag) | danach."""
    if now < start:
        return "vor"
    if now.date() == end.date() and now < end + timedelta(hours=6):
        return "abreise"
    if now < end:
        return "waehrend"
    return "danach"


def guest_lang(rec: dict[str, Any]) -> str:
    """Sprache des Gastes (ISO 639-1) aus der Smoobu-Buchung, Standard Deutsch."""
    v = str(rec.get("sprache") or "de").strip().casefold()[:2]
    return v if re.fullmatch(r"[a-z]{2}", v) else "de"


def fill(text: str, link: str | None) -> str:
    """Platzhalter {{ gaestemappe }} lokal ersetzen (ohne Link: Hinweis statt leerer Stelle)."""
    return PLACEHOLDER_RE.sub(link or "(Link folgt)", text or "")


def valid_range(rec: dict[str, Any], send_days: int) -> tuple[date, date]:
    """v1.21.0b21: gültig ab Buchung (bis 1 Jahr vor Anreise) bis VALID_AFTER_DAYS nach Abreise – vorher war ein
    früh geteilter Link (z. B. Platzhalter in der Buchungsbestätigung) bis 14 Tage vor Anreise „nicht gefunden“,
    und „Wiederkommen“/Bewertung waren schon am Tag nach der Abreise weg. Der Türcode ist ohnehin zeitgesteuert."""
    arr, dep = date.fromisoformat(rec["anreise"]), date.fromisoformat(rec["abreise"])
    return arr - timedelta(days=max(send_days, 366)), dep + timedelta(days=VALID_AFTER_DAYS)


def blocked_ip(ip: str, now: float | None = None) -> bool:
    now = now or _time.monotonic()
    hits = [t for t in _FAILS.get(ip, []) if now - t < FAIL_WINDOW]
    if hits:
        _FAILS[ip] = hits
    else:
        _FAILS.pop(ip, None)
    if len(_FAILS) > 5000:  # Schutz vor wachsender Liste
        _FAILS.clear()
    return len(hits) >= FAIL_LIMIT


def note_fail(ip: str, now: float | None = None) -> None:
    _FAILS.setdefault(ip, []).append(now or _time.monotonic())


def wifi_qr_svg(ssid: str, password: str) -> str:
    """WLAN-QR-Code (Standard „WIFI:“) als SVG; leer, wenn segno fehlt."""
    try:
        import segno  # noqa: PLC0415
    except ImportError:
        return ""
    esc = lambda s: re.sub(r'([\\;,:"])', r"\\\1", s)  # noqa: E731
    payload = f"WIFI:T:{'WPA' if password else 'nopass'};S:{esc(ssid)};" + (f"P:{esc(password)};" if password else "") + ";"
    buf = io.BytesIO()
    segno.make(payload, error="m").save(buf, kind="svg", scale=5, border=2, xmldecl=False, svgns=True,
                                        dark="#111", light="#fff")
    return buf.getvalue().decode()


def ics(rec: dict[str, Any], apt: str, start: datetime, end: datetime, address: str) -> str:
    fmt = lambda d: dt_util.as_utc(d).strftime("%Y%m%dT%H%M%SZ")  # noqa: E731
    esc = lambda s: str(s).replace("\\", "\\\\").replace(",", "\\,").replace(";", "\\;").replace("\n", "\\n")  # noqa: E731
    return "\r\n".join(["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Smoobu HA//Gaestemappe//DE", "BEGIN:VEVENT",
                        f"UID:smoobu-{rec['id']}@gaestemappe", f"DTSTAMP:{fmt(dt_util.now())}", f"DTSTART:{fmt(start)}",
                        f"DTEND:{fmt(end)}", f"SUMMARY:{esc(apt)}", *( [f"LOCATION:{esc(address)}"] if address else []),
                        "END:VEVENT", "END:VCALENDAR", ""])


def _p(text: str) -> str:
    """Absätze/Zeilenumbrüche, HTML-sicher; Links klickbar."""
    esc = html.escape(text or "")
    esc = re.sub(r"(https?://[^\s<]+)", r'<a href="\1" rel="noopener noreferrer" target="_blank">\1</a>', esc)
    return "".join(f"<p>{part.replace(chr(10), '<br>')}</p>" for part in esc.split("\n\n") if part.strip())


MAP_HOSTS = ("google.com/maps", "google.de/maps", "maps.google.", "goo.gl/maps", "maps.app.goo.gl", "openstreetmap.org",
             "maps.apple.com", "bing.com/maps", "komoot.", "here.com")


def _is_map(url: str) -> bool:
    """v1.23.0b2: Karten-Link (Google Maps, OSM, Apple, komoot …) statt Homepage."""
    u = url.lower()
    return any(h in u for h in MAP_HOSTS)


def _safe_url(url: Any) -> str:
    """Nur http(s)-Links (kein javascript: o. Ä.)."""
    u = str(url or "").strip()
    return u if u.lower().startswith(("https://", "http://")) else ""


def _maps(q: str) -> str:
    return f"https://www.google.com/maps/search/?api=1&query={quote(q)}"


# ---------------------------------------------------------------------------
# Seite
# ---------------------------------------------------------------------------
CSS = """
:root{--acc:%(acc)s;--acc-ink:#fff;--acc-soft:color-mix(in oklab,var(--acc) 12%%,var(--card));--acc-line:color-mix(in oklab,var(--acc) 28%%,transparent);
 --bg:#f4f3ef;--card:#ffffff;--card2:#f7f6f2;--ink:#14171a;--ink2:#3b4249;--mut:#6b737b;--line:rgba(20,23,26,.08);
 --bad:#c2410c;--good:#15803d;--r-xl:28px;--r-l:22px;--r-m:16px;--r-s:12px;
 --sh-1:0 1px 1px rgba(16,24,40,.04),0 2px 6px rgba(16,24,40,.04);--sh-2:0 1px 2px rgba(16,24,40,.05),0 12px 32px -8px rgba(16,24,40,.12);
 --ease:cubic-bezier(.2,.8,.2,1);--safe-b:env(safe-area-inset-bottom,0px)}
@media (prefers-color-scheme:dark){:root{--bg:#0b0d0f;--card:#15181b;--card2:#1c2024;--ink:#eef1f3;--ink2:#c8ced4;--mut:#8b949c;--line:rgba(255,255,255,.07);
 --acc-soft:color-mix(in oklab,var(--acc) 22%%,var(--card));--sh-1:0 0 0 1px rgba(255,255,255,.04);--sh-2:0 0 0 1px rgba(255,255,255,.05),0 16px 40px -12px rgba(0,0,0,.6)}}
*{box-sizing:border-box;-webkit-tap-highlight-color:transparent}html{scroll-behavior:smooth;-webkit-text-size-adjust:100%%}
body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.55 -apple-system,BlinkMacSystemFont,"SF Pro Text","Inter","Segoe UI",Roboto,system-ui,sans-serif;
 font-feature-settings:"ss01","cv11";-webkit-font-smoothing:antialiased;padding-bottom:calc(92px + var(--safe-b))}
a{color:var(--acc);text-decoration:none}p{margin:.35em 0}h1,h2,h3{font-family:-apple-system,BlinkMacSystemFont,"SF Pro Display","Inter",system-ui,sans-serif}
.num{font-variant-numeric:tabular-nums}.mut{color:var(--mut);font-size:.92rem}.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}
img{max-width:100%%;display:block;border-radius:var(--r-m)}
/* Kopf */
.hero{position:relative;min-height:min(78vh,640px);display:flex;align-items:flex-end;color:#fff;isolation:isolate;overflow:hidden}
.hero::before{content:"";position:absolute;inset:0;z-index:-2;background:
 radial-gradient(120%% 80%% at 85%% 10%%,color-mix(in oklab,var(--acc) 70%%,#fff 30%%) 0,transparent 55%%),
 radial-gradient(90%% 70%% at 0%% 100%%,color-mix(in oklab,var(--acc) 80%%,#000 20%%) 0,transparent 60%%),
 linear-gradient(160deg,color-mix(in oklab,var(--acc) 85%%,#fff 15%%),color-mix(in oklab,var(--acc) 40%%,#05080a 60%%))}
.hero.img::before{background:url("%(hero)s") center/cover no-repeat;transform:scale(1.04);animation:kb 18s var(--ease) both}
.hero::after{content:"";position:absolute;inset:0;z-index:-1;background:linear-gradient(to top,rgba(5,8,10,.82) 0,rgba(5,8,10,.35) 45%%,rgba(5,8,10,.05) 75%%)}
@keyframes kb{to{transform:scale(1)}}
.hero:not(.img){min-height:min(60vh,520px)}
.hero:not(.img)::before{background:
 radial-gradient(60%% 50%% at 90%% 0%%,color-mix(in oklab,var(--acc) 35%%,#ffe8b0 65%%) 0,transparent 70%%),
 radial-gradient(70%% 60%% at 10%% 30%%,color-mix(in oklab,var(--acc) 55%%,#ffffff 45%%) 0,transparent 65%%),
 radial-gradient(90%% 80%% at 60%% 110%%,color-mix(in oklab,var(--acc) 85%%,#000 15%%) 0,transparent 70%%),
 linear-gradient(170deg,color-mix(in oklab,var(--acc) 70%%,#fff 30%%),color-mix(in oklab,var(--acc) 55%%,#06100c 45%%))}
.wrap{max-width:720px;margin:0 auto;padding:0 18px}
.hero .wrap{width:100%%;padding-top:72px;padding-bottom:26px}
.brand{position:absolute;top:0;left:0;right:0;padding:16px 20px;display:flex;justify-content:space-between;align-items:center;font-weight:600;letter-spacing:.01em;font-size:.95rem}
.pill{display:inline-flex;align-items:center;gap:8px;padding:7px 13px;border-radius:999px;background:rgba(255,255,255,.16);border:1px solid rgba(255,255,255,.22);
 backdrop-filter:blur(14px) saturate(140%%);-webkit-backdrop-filter:blur(14px) saturate(140%%);font-size:.84rem;font-weight:600;letter-spacing:.01em}
.pill i{width:8px;height:8px;border-radius:50%%;background:#4ade80;box-shadow:0 0 0 4px rgba(74,222,128,.25);font-style:normal}
.hero h1{font-size:clamp(2.3rem,9vw,3.6rem);line-height:1.02;letter-spacing:-.035em;margin:14px 0 8px;font-weight:750}
.hero .lead{font-size:1.08rem;opacity:.9;max-width:34ch;margin:0 0 20px}
.glass{background:rgba(255,255,255,.13);border:1px solid rgba(255,255,255,.2);backdrop-filter:blur(18px) saturate(150%%);-webkit-backdrop-filter:blur(18px) saturate(150%%);
 border-radius:var(--r-l);padding:14px 16px;display:grid;grid-template-columns:1fr auto 1fr;gap:10px;align-items:center}
.glass .k{font-size:.72rem;text-transform:uppercase;letter-spacing:.09em;opacity:.75}.glass b{font-size:1.06rem;font-weight:650}.glass .arr{opacity:.6;font-size:1.2rem}
.glass .r{text-align:right}
.count{display:flex;align-items:baseline;gap:8px;margin-top:14px}.count b{font-size:3.2rem;line-height:1;font-weight:800;letter-spacing:-.04em}
.prog{margin-top:14px}.prog .bar{height:6px;border-radius:99px;background:rgba(255,255,255,.2);overflow:hidden}
.prog .bar i{display:block;height:100%%;border-radius:99px;background:#fff;width:var(--p)}.prog .t{display:flex;justify-content:space-between;font-size:.8rem;opacity:.8;margin-top:6px}
/* Schnellzugriff */
.quick{display:grid;grid-template-columns:repeat(var(--n,4),1fr);gap:8px;margin:-22px auto 4px;position:relative;z-index:2}
.quick a{background:var(--card);border-radius:var(--r-m);box-shadow:var(--sh-2);padding:12px 4px 10px;display:grid;justify-items:center;gap:4px;color:var(--ink);
 font-size:.74rem;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;transition:transform .2s var(--ease)}.quick a:active{transform:scale(.96)}
.quick .q{width:40px;height:40px;border-radius:12px;display:grid;place-items:center;font-size:1.25rem;background:var(--acc-soft)}
/* Karten */
section{background:var(--card);border-radius:var(--r-xl);padding:22px 20px;margin:16px 0;box-shadow:var(--sh-1);scroll-margin-top:16px;
 animation:up .6s var(--ease) both}
section:nth-of-type(2){animation-delay:.04s}section:nth-of-type(3){animation-delay:.08s}section:nth-of-type(4){animation-delay:.12s}
@keyframes up{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}
@media (prefers-reduced-motion:reduce){section,.hero.img::before{animation:none}html{scroll-behavior:auto}}
section>h2{display:flex;align-items:center;gap:12px;margin:0 0 14px;font-size:1.22rem;letter-spacing:-.02em;font-weight:700}
.ico{width:38px;height:38px;flex:0 0 38px;border-radius:12px;display:grid;place-items:center;background:var(--acc-soft);font-size:1.15rem}
h3{font-size:1rem;margin:18px 0 6px}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px}
.tile{background:var(--card2);border-radius:var(--r-m);padding:14px;position:relative}.tile .k{color:var(--mut);font-size:.8rem;font-weight:600}
.tile b{display:block;font-size:1.25rem;letter-spacing:-.01em;margin-top:2px}.tile small{color:var(--mut)}
.btns{display:flex;flex-wrap:wrap;gap:10px;margin-top:14px}
.btn{appearance:none;border:0;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:46px;padding:0 18px;border-radius:999px;
 background:var(--acc);color:var(--acc-ink);font:600 .95rem/1 inherit;font-family:inherit;letter-spacing:.005em;box-shadow:0 6px 16px -6px var(--acc);
 transition:transform .15s var(--ease),box-shadow .2s var(--ease),background .2s}.btn:active{transform:scale(.97)}
.btn.ghost{background:transparent;color:var(--acc);box-shadow:inset 0 0 0 1.5px var(--acc-line)}
.btn.soft{background:var(--acc-soft);color:var(--ink);box-shadow:none}
.btn.warn{background:transparent;color:var(--bad);box-shadow:inset 0 0 0 1.5px color-mix(in oklab,var(--bad) 35%%,transparent)}
.btn.sm{min-height:38px;padding:0 14px;font-size:.88rem}
/* Zugang */
.pin{display:flex;gap:8px;margin:8px 0 10px}.pin span{flex:1;max-width:56px;aspect-ratio:3/4;border-radius:14px;background:var(--card2);display:grid;place-items:center;
 font-size:clamp(1.6rem,7vw,2.2rem);font-weight:750;font-variant-numeric:tabular-nums;box-shadow:inset 0 -2px 0 var(--line)}
.lock{display:flex;gap:12px;align-items:center;background:var(--card2);border-radius:var(--r-m);padding:14px}
/* WLAN */
.wifi{display:grid;grid-template-columns:auto 1fr;gap:18px;align-items:center}.wifi svg{width:132px;height:132px;border-radius:16px;background:#fff;padding:6px;box-shadow:var(--sh-1)}
.big{font-size:1.25rem;font-weight:700;letter-spacing:-.01em;word-break:break-all}
@media (max-width:420px){.wifi{grid-template-columns:1fr}.wifi svg{width:160px;height:160px}}
/* Wetter */
.wx{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(96px,1fr);gap:10px;overflow-x:auto;scroll-snap-type:x mandatory;padding-bottom:2px}
.wx>div{scroll-snap-align:start;border-radius:var(--r-m);padding:14px 10px;text-align:center;background:linear-gradient(180deg,var(--card2),var(--card))}
.wx>.sunny,.wx>.partlycloudy{background:linear-gradient(180deg,color-mix(in oklab,#fbbf24 22%%,var(--card)),var(--card2))}
.wx>.rainy,.wx>.pouring,.wx>.lightning-rainy{background:linear-gradient(180deg,color-mix(in oklab,#60a5fa 22%%,var(--card)),var(--card2))}
.wx>.snowy,.wx>.snowy-rainy{background:linear-gradient(180deg,color-mix(in oklab,#e0f2fe 40%%,var(--card)),var(--card2))}
.wx .i{font-size:2rem;margin:4px 0}.wx b{font-size:1.15rem}
/* Steuerung */
.ctl{display:grid;grid-template-columns:repeat(auto-fit,minmax(158px,1fr));gap:12px}
.dev{background:var(--card2);border-radius:var(--r-l);padding:16px;display:grid;gap:10px;justify-items:center;text-align:center}
.dev .k{font-weight:650}.ring{--v:50%%;width:120px;height:120px;border-radius:50%%;display:grid;place-items:center;
 background:conic-gradient(from 225deg,var(--acc) calc(var(--v) * .75),color-mix(in oklab,var(--ink) 10%%,transparent) 0 75%%,transparent 0)}
.ring>div{width:96px;height:96px;border-radius:50%%;background:var(--card2);display:grid;place-items:center;align-content:center}
.ring b{font-size:1.7rem;letter-spacing:-.03em;line-height:1}.ring small{color:var(--mut);font-size:.75rem}
.pm{display:flex;gap:14px}.pm .btn{width:52px;height:52px;padding:0;font-size:1.5rem;min-height:0}
.sw{width:64px;height:38px;border-radius:99px;background:color-mix(in oklab,var(--ink) 14%%,transparent);position:relative;border:0;cursor:pointer;transition:background .25s}
.sw::after{content:"";position:absolute;top:4px;left:4px;width:30px;height:30px;border-radius:50%%;background:#fff;box-shadow:0 2px 6px rgba(0,0,0,.25);transition:transform .25s var(--ease)}
.sw.on{background:var(--acc)}.sw.on::after{transform:translateX(26px)}
/* Listen */
details{border-top:1px solid var(--line);padding:4px 0}details:first-of-type{border-top:0}
summary{cursor:pointer;list-style:none;display:flex;align-items:center;justify-content:space-between;gap:10px;padding:12px 0;font-weight:650}
summary::-webkit-details-marker{display:none}summary::after{content:"";width:9px;height:9px;border-right:2px solid var(--mut);border-bottom:2px solid var(--mut);transform:rotate(45deg);transition:transform .2s var(--ease);margin-right:4px}
details[open] summary::after{transform:rotate(-135deg)}details>div{padding:0 0 12px}
.cat{display:flex;align-items:center;gap:8px;margin:18px 0 6px;font-weight:700;font-size:.95rem}.cat:first-child{margin-top:0}
.place{display:grid;grid-template-columns:1fr auto;gap:12px;align-items:center;background:var(--card2);border-radius:var(--r-m);padding:12px 14px;margin:8px 0}
.place b{display:block}.place p{color:var(--mut);font-size:.9rem;margin:2px 0 0}
.photos{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;margin-top:12px}.photos img{aspect-ratio:4/3;object-fit:cover;width:100%%}
ul.check{list-style:none;padding:0;margin:4px 0}ul.check li{display:flex;gap:12px;align-items:center;padding:10px 0;border-top:1px solid var(--line)}ul.check li:first-child{border-top:0}
ul.check li::before{content:"";flex:0 0 22px;height:22px;border-radius:7px;box-shadow:inset 0 0 0 2px var(--acc-line)}
ul.check[data-cklist] li{cursor:pointer;user-select:none}ul.check li.done{opacity:.6;text-decoration:line-through}
ul.check li.done::before{content:"\\2713";display:grid;place-items:center;color:#fff;background:var(--acc);box-shadow:none;font-weight:700}
.done{display:flex;gap:10px;align-items:center;background:var(--acc-soft);border-radius:var(--r-m);padding:14px 16px;font-weight:600;margin:10px 0}
.chips{display:flex;flex-wrap:wrap;gap:8px}
.chips .btn{min-height:40px;font-size:.9rem;padding:0 14px;box-shadow:none;background:var(--card2);color:var(--ink)}
.chips .btn.pos{background:var(--acc-soft)}.chips .btn.neg{background:color-mix(in oklab,var(--bad) 10%%,var(--card));color:var(--bad)}
.field{width:100%%;font:inherit;padding:13px 16px;border-radius:var(--r-m);border:1px solid var(--line);background:var(--card2);color:var(--ink);margin-top:12px}
.file{position:relative;overflow:hidden}.file input{position:absolute;inset:0;opacity:0;cursor:pointer}
.test{position:sticky;top:0;z-index:50;background:#fde68a;color:#713f12;text-align:center;padding:8px 12px;font-size:.85rem;font-weight:650}
#a2hs-help{display:none}
footer{text-align:center;color:var(--mut);font-size:.8rem;padding:18px 0 8px}
/* Tab-Leiste */
.tabbar{position:fixed;left:50%%;bottom:calc(10px + var(--safe-b));transform:translateX(-50%%);z-index:40;display:flex;gap:2px;padding:6px;border-radius:22px;
 background:color-mix(in oklab,var(--card) 78%%,transparent);backdrop-filter:blur(20px) saturate(160%%);-webkit-backdrop-filter:blur(20px) saturate(160%%);
 box-shadow:0 10px 30px -10px rgba(0,0,0,.35),0 0 0 1px var(--line);max-width:calc(100vw - 20px)}
.tabbar a{display:grid;justify-items:center;gap:1px;min-width:62px;padding:6px 8px;border-radius:16px;color:var(--mut);font-size:.68rem;font-weight:650}
.tabbar a span{font-size:1.2rem;line-height:1.2}.tabbar a.on{background:var(--acc-soft);color:var(--ink)}
"""

WX_ICON = {"sunny": "☀️", "clear-night": "🌙", "partlycloudy": "⛅", "cloudy": "☁️", "rainy": "🌧️", "pouring": "🌧️",
           "lightning": "🌩️", "lightning-rainy": "⛈️", "snowy": "🌨️", "snowy-rainy": "🌨️", "fog": "🌫️", "hail": "🌨️",
           "windy": "💨", "windy-variant": "💨", "exceptional": "⚠️"}


def render(ctx: dict[str, Any]) -> str:
    """HTML der Gästemappe. ctx: rec, apt, cfg, door, now, start, end, base (Link-Pfad), weather, live, controls,
    extend, test, phase, abgereist, can_depart, feedback_sent."""
    rec, cfg, now = ctx["rec"], ctx["cfg"], ctx["now"]
    start, end = ctx["start"], ctx["end"]
    lang = guest_lang(rec)
    en = lang != "de"
    tr: dict[str, str] = ctx.get("tr") or {}
    collect: set[str] | None = ctx.get("collect")

    def X(src: str, raw: bool = False, fallback: str | None = None) -> str:
        """v1.21.0b19: Übersetzung in die Gastsprache (nicht de/en) – Quelle sammeln bzw. aus dem Cache nehmen.
        v1.21.0b21: ohne Übersetzung `fallback` (englische Fassung des Inhalts), sonst die Quelle."""
        if lang in ("de", "en") or not src:
            return src
        if collect is not None:
            collect.add(src)
        out = tr.get(src)
        if out is None:
            return fallback or src
        if raw:
            return out
        return re.sub(r"&lt;(/?b)&gt;", r"<\1>", html.escape(out))  # nur <b> zulassen

    # v1.23.0b2: Anrede – bei genau einer Person „du/dein“, sonst „ihr/euer“ (nur eigene Texte, nicht die des Gastgebers)
    du = lang == "de" and int(rec.get("personen") or 0) == 1
    L = (lambda de, e: (DU_FORM.get(de, de) if du else de) if lang == "de" else (e if lang == "en" else X(e)))  # noqa: E731
    T = (lambda k: (cfg.get(k) or "") if lang == "de" else ((cfg.get(f"{k}_en") or cfg.get(k) or "") if lang == "en"
         else X(cfg.get(k) or "", raw=True, fallback=cfg.get(f"{k}_en"))))  # noqa: E731
    pick = (lambda row, k: (row.get(k) or "") if lang == "de" else ((row.get(f"{k}_en") or row.get(k) or "") if lang == "en"
            else X(row.get(k) or "", raw=True, fallback=row.get(f"{k}_en"))))  # noqa: E731
    esc = html.escape
    loc = dt_util.as_local
    wd = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"]
    dfmt = lambda d: (f"{wd[d.weekday()]}, {d:%d.%m.}" if lang == "de" else (d.strftime("%a, %d %b") if lang == "en" else d.strftime("%d.%m.")))  # noqa: E731
    phase = ctx.get("phase") or phase_of(start, end, now)
    base = ctx["base"]
    img = lambda i: f"{base}/bild/{i}"  # noqa: E731
    acc = cfg.get("farbe") or "#2f6b55"
    hero_img = cfg.get("titelbild")
    first = esc(rec.get("vorname") or "")
    apt = esc(ctx["apt"] or "")
    ico = lambda sym: f"<span class='ico'>{sym}</span>"  # noqa: E731
    ci, co = loc(start), loc(end)
    nights = rec.get("naechte") or (end.date() - start.date()).days

    # --- Kopf -------------------------------------------------------------------
    days = (start.date() - now.date()).days
    pill = {"vor": L("Bald geht's los", "Coming up soon"), "waehrend": L("Ihr seid hier", "You're here"),
            "abreise": L("Abreisetag", "Departure day"), "danach": L("Danke für euren Besuch", "Thanks for staying")}[phase]
    extra = ""
    if phase == "vor":
        extra = (f"<div class='count num'><b>{days}</b><span>{L('Tage bis zur Anreise' if days != 1 else 'Tag bis zur Anreise', 'days to go' if days != 1 else 'day to go')}</span></div>"
                 if days > 0 else f"<div class='count'><b>{L('Heute', 'Today')}</b><span>{L('ist Anreise', 'is arrival day')}</span></div>")
        if days > 0:
            extra = extra.replace("<b>", f"<b aria-label='{L('Noch', 'Only')} {days}'>", 1)
    elif phase in ("waehrend", "abreise"):
        total = max(nights, 1)
        day = min(max((now.date() - start.date()).days + 1, 1), total)
        pct = min(max((now - start) / (end - start), 0), 1) if end > start else 1
        left = L("Abreise heute", "Departure today") if phase == "abreise" else f"{L('Nacht', 'Night')} {day} {L('von', 'of')} {total}"
        extra = (f"<div class='prog'><div class='bar'><i style='--p:{pct * 100:.0f}%'></i></div>"
                 f"<div class='t num'><span>{left}</span><span>{L('Check-out', 'Check-out')} {co:%H:%M}</span></div></div>")
    welcome = T("willkommen") or L("Hier findet ihr alles für euren Aufenthalt.", "Everything you need for your stay.")
    hero = (f"<header class='hero{' img' if hero_img else ''}' id='top'><div class='brand'><span>{apt}</span>"
            f"<span class='pill'><i></i>{pill}</span></div><div class='wrap'>"
            f"<h1>{L('Hallo', 'Hello')} {first}{'!' if first else ''}</h1><p class='lead'>{esc(welcome)}</p>"
            f"<div class='glass num'><div><div class='k'>{L('Anreise', 'Check-in')}</div><b>{dfmt(ci)}</b><div class='k'>{L('ab', 'from')} {ci:%H:%M}</div></div>"
            f"<div class='arr'>→</div><div class='r'><div class='k'>{L('Abreise', 'Check-out')}</div><b>{dfmt(co)}</b><div class='k'>{L('bis', 'until')} {co:%H:%M}</div></div></div>"
            f"{extra}</div></header>")

    out: dict[str, str] = {}
    quick: list[tuple[str, str, str]] = []  # (href, symbol, label)
    addr = cfg.get("adresse") or ""
    tel = re.sub(r"[^\d+]", "", cfg.get("kontakt_telefon") or "")

    # --- Aufenthalt ------------------------------------------------------------
    guests = rec.get("personen")
    tiles = (f"<div class='tile'><div class='k'>{L('Nächte', 'Nights')}</div><b class='num'>{nights}</b></div>"
             + (f"<div class='tile'><div class='k'>{L('Gäste', 'Guests')}</div><b class='num'>{guests}</b></div>" if guests else ""))
    btns = ""
    if addr:
        btns += f"<a class='btn' href='{esc(_maps(addr))}' target='_blank' rel='noopener'>🧭 {L('Route planen', 'Directions')}</a>"
        quick.append((_maps(addr), "🧭", L("Route", "Route")))
    btns += f"<a class='btn ghost' href='{base}/kalender.ics'>📅 {L('In Kalender', 'Add to calendar')}</a>"
    out["aufenthalt"] = (f"<div class='grid'>{tiles}</div>" + (f"<p class='mut' style='margin-top:12px'>📍 {esc(addr)}</p>" if addr else "")
                         + f"<div class='btns'>{btns}</div>")
    # --- Zugang ----------------------------------------------------------------
    door = ctx.get("door")
    if door and door.get("code") and door.get("status") not in ("geloescht", "fehlt"):
        von, bis = datetime.fromisoformat(door["von"]), datetime.fromisoformat(door["bis"])
        code = str(door["code"])
        if von <= now < bis:
            out["zugang"] = (f"<div class='mut'>{L('Euer Türcode', 'Your door code')}</div>"
                             f"<div class='pin' role='img' aria-label='{esc(code)}'>{''.join(f'<span>{esc(ch)}</span>' for ch in code)}</div><span class='sr'>{esc(code)}</span>"
                             f"<div class='mut num'>{L('Gültig bis', 'Valid until')} {dfmt(loc(bis))}, {loc(bis):%H:%M}</div>")
        elif now < von:
            out["zugang"] = (f"<div class='lock'><span style='font-size:1.6rem'>🔒</span><div>{L('Euer Türcode erscheint hier ab', 'Your door code will appear here from')}"
                             f"<br><b class='num'>{dfmt(loc(von))}, {loc(von):%H:%M}</b></div></div>")
        if "zugang" in out:
            quick.insert(0, ("#zugang", "🔑", L("Türcode", "Door code")))
    # --- Anreise ---------------------------------------------------------------
    if T("anreise") or cfg.get("anreise_bilder"):
        photos = "".join(f"<img src='{img(i)}' alt='' loading='lazy'>" for i in cfg.get("anreise_bilder") or [])
        out["anreise"] = _p(T("anreise")) + (f"<div class='photos'>{photos}</div>" if photos else "")
    # --- Wetter ----------------------------------------------------------------
    wx = ctx.get("weather") or []
    if wx:
        cells = "".join(
            f"<div class='{esc(str(w.get('zustand') or ''))}'><div class='mut'>{dfmt(w['tag'])}</div><div class='i'>{WX_ICON.get(w.get('zustand'), '🌡️')}</div>"
            f"<b class='num'>{w['max']:.0f}°</b> <span class='mut num'>{w['min']:.0f}°</span>"
            + (f"<div class='mut num'>☔ {float(w['regen']):.0f} %</div>" if w.get("regen") is not None else "") + "</div>" for w in wx)
        out["wetter"] = f"<div class='wx'>{cells}</div>"
    elif cfg.get("wetter") and phase == "vor":
        out["wetter"] = f"<p class='mut'>{L('Die Vorhersage für euren Aufenthalt erscheint hier ein paar Tage vor der Anreise.', 'The forecast for your stay appears here a few days before arrival.')}</p>"
    # --- WLAN ------------------------------------------------------------------
    if cfg.get("wlan_name"):
        qr = wifi_qr_svg(cfg["wlan_name"], cfg.get("wlan_passwort") or "")
        pw = cfg.get("wlan_passwort") or ""
        out["wlan"] = (f"<div class='wifi'>{qr}<div><div class='mut'>{L('Netz', 'Network')}</div><div class='big'>{esc(cfg['wlan_name'])}</div>"
                       + (f"<div class='mut' style='margin-top:8px'>{L('Passwort', 'Password')}</div><div class='big num'>{esc(pw)}</div>"
                          f"<div class='btns' style='margin-top:10px'><button class='btn soft sm' type='button' data-copy='{esc(pw)}'>📋 {L('Kopieren', 'Copy')}</button></div>" if pw else "")
                       + f"<p class='mut'>{L('QR-Code mit der Handykamera scannen', 'Scan the QR code with your phone camera')}</p></div></div>")
        quick.append(("#wlan", "📶", "WLAN" if not en else "Wi-Fi"))
    # --- Haus steuern ----------------------------------------------------------
    ctrl = ctx.get("controls") or []
    if ctrl and not ctx.get("abgereist"):
        if phase in ("waehrend", "abreise") and now < end:
            devs = []
            for i, c in enumerate(ctrl):
                name = f"{esc(c.get('symbol') or '')} {esc(c['label'])}".strip()
                if c["art"] == "klima":
                    lo, hi = float(c.get("min", 16)), float(c.get("max", 24))
                    v = min(max((c["soll"] - lo) / (hi - lo), 0), 1) if hi > lo else .5
                    devs.append(f"<div class='dev'><div class='k'>{name}</div><div class='ring' style='--v:{v * 100:.0f}%'><div><b class='num'>{c['soll']:.1f}°</b>"
                                f"<small>{L('Ist', 'Now')} {esc(c['ist'])}</small></div></div>"
                                f"<form method='post' action='{base}/steuern' class='pm'><input type='hidden' name='i' value='{i}'>"
                                f"<button class='btn soft' name='a' value='minus' type='submit' aria-label='−'>−</button>"
                                f"<button class='btn' name='a' value='plus' type='submit' aria-label='+'>+</button></form>"
                                f"<small class='mut num'>{lo:.0f}–{hi:.0f} °C</small></div>")
                else:
                    on = c["an"]
                    devs.append(f"<div class='dev'><div class='k'>{name}</div><div class='mut'>{L('an', 'on') if on else L('aus', 'off')}</div>"
                                f"<form method='post' action='{base}/steuern'><input type='hidden' name='i' value='{i}'>"
                                f"<button class='sw{' on' if on else ''}' name='a' value='{'aus' if on else 'an'}' type='submit' "
                                f"aria-label='{L('Ausschalten', 'Turn off') if on else L('Einschalten', 'Turn on')}'></button></form></div>")
            out["steuerung"] = f"<div class='ctl'>{''.join(devs)}</div>"
            quick.append(("#steuerung", "🎛️", L("Haus", "Home")))
        elif phase == "vor":
            out["steuerung"] = f"<p class='mut'>{L('Während eures Aufenthalts könnt ihr hier Heizung und Licht bedienen.', 'During your stay you can control heating and lights here.')}</p>"
    # --- Schnell-Rückmeldungen ---------------------------------------------------
    fbs = [(i, f) for i, f in enumerate(feedback_list(cfg)) if phase in f["phasen"].split(",")]
    if fbs:
        cls = {"positiv": "pos", "negativ": "neg", "neutral": ""}
        chips = "".join(f"<button class='btn {cls[f['art']]}' name='i' value='{i}' type='submit'>{esc(f.get('symbol') or '')} {esc(pick(f, 'text'))}</button>" for i, f in fbs)
        out["rueckmeldung"] = ((f"<div class='done'>✓ {L('Danke! Eure Nachricht ist bei uns angekommen.', 'Thanks! Your message has reached us.')}</div>" if ctx.get("feedback_sent") else "")
                               + f"<form method='post' action='{base}/rueckmeldung' enctype='multipart/form-data'><div class='chips'>{chips}</div>"
                               f"<input class='field' name='kommentar' maxlength='300' placeholder='{L('Optional: ein paar Worte dazu …', 'Optional: a few words …')}'>"
                               f"<div class='btns'><label class='btn ghost sm file'>📷 <span data-file>{L('Foto anhängen', 'Attach photo')}</span>"
                               f"<input type='file' name='foto' accept='image/jpeg,image/png,image/webp'></label>"
                               f"<button class='btn sm' name='i' value='frei' type='submit'>✉️ {L('Senden', 'Send')}</button></div></form>"
                               f"<p class='mut'>{L('Geht direkt an uns – bei Problemen melden wir uns schnell.', 'Goes straight to us – if something is wrong we will get back quickly.')}</p>")
    # --- Live ------------------------------------------------------------------
    live = ctx.get("live") or []
    if live:
        out["live"] = "<div class='grid'>" + "".join(f"<div class='tile'><div class='k'>{esc(x['symbol'] or '')} {esc(x['label'])}</div><b class='num'>{esc(x['wert'])}</b></div>" for x in live) + "</div>"
    # --- Anleitungen, Hausregeln -----------------------------------------------
    guides = cfg.get("anleitungen") or []
    if guides:
        out["anleitungen"] = "".join(
            f"<details><summary><span>{esc(g.get('symbol') or '')} {esc(pick(g, 'titel'))}</span></summary><div>{_p(pick(g, 'text'))}"
            + (f"<img src='{img(g['bild'])}' alt='' loading='lazy'>" if g.get("bild") else "") + "</div></details>" for g in guides)
    if T("hausregeln"):
        out["hausregeln"] = _p(T("hausregeln"))
    # --- Bezahlen (PayPal) --------------------------------------------------------
    pay = ctx.get("payment") or {}
    if pay.get("offen") and cfg.get("paypal_me"):
        amount = f"{pay['offen']:.2f}"
        out["zahlung"] = (f"<div class='tile'><div class='k'>{L('Noch offen', 'Amount due')}</div><b class='num'>{amount.replace('.', ',') if lang == 'de' else amount} €</b></div>"
                          f"<div class='btns'><a class='btn' href='https://paypal.me/{esc(cfg['paypal_me'])}/{amount}EUR' target='_blank' rel='noopener'>"
                          f"💳 {L('Mit PayPal bezahlen', 'Pay with PayPal')}</a></div>"
                          f"<p class='mut'>{L('Bar oder mit Karte vor Ort geht natürlich auch.', 'Cash or card on site is fine too.')}</p>")
    # --- Extras ---------------------------------------------------------------------
    extras = cfg.get("extras") or []
    if extras and phase in ("vor", "waehrend", "abreise"):
        asked = ctx.get("extras_sent")
        rows = []
        for i, x in enumerate(extras):
            rows.append(f"<form method='post' action='{base}/anfrage' class='place' style='grid-template-columns:1fr'><input type='hidden' name='art' value='extra'>"
                        f"<input type='hidden' name='i' value='{i}'><div><b>{esc(x.get('symbol') or '🛎️')} {esc(pick(x, 'name'))}</b>"
                        + (f"<p>{esc(pick(x, 'text'))}</p>" if pick(x, "text") else "")
                        + f"</div><div style='display:flex;gap:8px;flex-wrap:wrap'><input class='field' name='kommentar' maxlength='200' style='margin:0;flex:1;min-width:160px' "
                        f"placeholder='{L('Wann / wie viel? (optional)', 'When / how much? (optional)')}'>"
                        f"<button class='btn sm' type='submit'>{L('Anfragen', 'Request')}</button></div></form>")
        out["extras"] = ((f"<div class='done'>✓ {L('Anfrage gesendet – wir melden uns.', 'Request sent – we will get back to you.')}</div>" if asked else "") + "".join(rows))
    # --- Wiederkommen ------------------------------------------------------------------
    gaps = ctx.get("free") or []
    if cfg.get("wiederkommen") and phase in ("waehrend", "abreise", "danach") and (gaps or cfg.get("buchungslink")):
        asked_new = (ctx.get("extend") or {}).get("angefragt", {}).get("neu")
        rows = []
        for g in gaps[:4]:
            a, b = date.fromisoformat(g["von"]), date.fromisoformat(g["bis"])
            n = (b - a).days
            rows.append(f"<form method='post' action='{base}/anfrage' class='place'><input type='hidden' name='art' value='neu'>"
                        f"<input type='hidden' name='von' value='{g['von']}'><input type='hidden' name='bis' value='{g['bis']}'>"
                        f"<div><b class='num'>{dfmt(a)} – {dfmt(b)}</b><p>{n} {L('Nächte frei' if n != 1 else 'Nacht frei', 'nights free' if n != 1 else 'night free')}</p></div>"
                        f"<button class='btn ghost sm' type='submit'>{L('Anfragen', 'Request')}</button></form>")
        link = (f"<div class='btns'><a class='btn' href='{esc(cfg['buchungslink'])}' target='_blank' rel='noopener'>📅 {L('Direkt buchen', 'Book direct')}</a></div>"
                if cfg.get("buchungslink") else "")
        out["wiederkommen"] = (f"<p class='mut'>{L('Es hat euch gefallen? Hier sind die nächsten freien Termine – fragt einfach an.', 'Enjoyed your stay? Here are the next free dates – just ask.')}</p>"
                               + (f"<div class='done'>✓ {L('Anfrage gesendet – wir melden uns.', 'Request sent – we will get back to you.')}</div>" if asked_new else "")
                               + "".join(rows) + link)
    # --- Häufige Fragen (v1.21.0b19) --------------------------------------------
    faq = [f for f in cfg.get("faq") or [] if pick(f, "antwort")]
    if faq:
        out["faq"] = "".join(f"<details><summary><span>{esc(pick(f, 'frage'))}</span></summary><div>{_p(pick(f, 'antwort'))}</div></details>" for f in faq)
    # --- Umgebung --------------------------------------------------------------
    places = cfg.get("orte") or []
    if places or T("tipps"):
        parts = [_p(T("tipps"))] if T("tipps") else []
        for cat, (de, e, sym) in TIP_CATS.items():
            rows = [p for p in places if p.get("kategorie") == cat]
            if not rows:
                continue
            parts.append(f"<div class='cat'>{sym} {L(de, e)}</div>")
            for pl in rows:
                # v1.23.0b2: Link kann Karte oder Homepage sein – Homepage als „Webseite“, Karte dann aus Adresse/Name
                link = _safe_url(pl.get("link"))
                web = link if link and not _is_map(link) else ""
                maps = link if link and _is_map(link) else _maps(pl.get("adresse") or (pl["name"] + (" " + addr if addr else "")))
                desc = pick(pl, "text")
                btns = (f"<a class='btn ghost sm' href='{esc(web)}' target='_blank' rel='noopener'>{L('Webseite', 'Website')}</a>" if web else "") + \
                       f"<a class='btn ghost sm' href='{esc(maps)}' target='_blank' rel='noopener'>{L('Karte', 'Map')}</a>"
                parts.append(f"<div class='place'><div><b>{esc(pl['name'])}</b>{f'<p>{esc(desc)}</p>' if desc else ''}</div>"
                             f"<div style='display:flex;gap:6px;flex-wrap:wrap'>{btns}</div></div>")
        out["umgebung"] = "".join(parts)
    # --- Abreise ---------------------------------------------------------------
    checklist = [x.strip("-• ").strip() for x in T("checkliste").splitlines() if x.strip()]
    ab = ""
    ext = ctx.get("extend") or {}
    if phase in ("vor", "waehrend", "abreise") and not ctx.get("abgereist") and (ext.get("spaet") or ext.get("naechte")):
        sent = ext.get("angefragt") or {}
        rows = []
        if ext.get("spaet"):
            price = (" · " + f"{ext['spaet_preis']:.2f} €".replace(".", ",")) if ext.get("spaet_preis") else ""
            rows.append(f"<div class='done'>✓ {L('Anfrage für späteren Check-out gesendet – wir melden uns.', 'Late check-out requested – we will get back to you.')}</div>" if sent.get("spaet")
                        else f"<form method='post' action='{base}/anfrage'><input type='hidden' name='art' value='spaet'>"
                             f"<button class='btn soft' type='submit'>🕐 {L('Später auschecken bis', 'Late check-out until')} {esc(ext['spaet'])}{price}</button></form>")
        if ext.get("naechte"):
            per = f" · {L('ab', 'from')} {ext['preis_nacht']:.0f} € / {L('Nacht', 'night')}" if ext.get("preis_nacht") else ""
            if sent.get("verlaengern"):
                rows.append(f"<div class='done'>✓ {L('Anfrage zur Verlängerung gesendet – wir melden uns.', 'Extension requested – we will get back to you.')}</div>")
            else:
                opts = "".join(f"<option value='{n}'>{n} {L('Nacht' if n == 1 else 'Nächte', 'night' if n == 1 else 'nights')}</option>" for n in range(1, ext["naechte"] + 1))
                rows.append(f"<form method='post' action='{base}/anfrage' style='display:flex;gap:10px;flex-wrap:wrap'><input type='hidden' name='art' value='verlaengern'>"
                            f"<select class='field' name='naechte' style='width:auto;margin:0'>{opts}</select>"
                            f"<button class='btn soft' type='submit'>➕ {L('Aufenthalt verlängern', 'Extend your stay')}{per}</button></form>")
        ab += f"<p class='mut'>{L('Noch nicht genug? Die Wohnung ist danach frei.', 'Not enough yet? The apartment is free afterwards.')}</p><div style='display:grid;gap:10px'>{''.join(rows)}</div>"
    if checklist:
        ab += f"<h3>{L('Bevor ihr geht', 'Before you leave')}</h3><ul class='check' data-cklist>{''.join(f'<li role="checkbox" aria-checked="false" tabindex="0">{esc(x)}</li>' for x in checklist)}</ul>"
    if ctx.get("abgereist"):
        ab += f"<div class='done'>✓ {L('Danke! Wir wissen Bescheid, dass ihr abgereist seid. Gute Heimreise!', 'Thank you! We know you have left. Safe travels home!')}</div>"
    elif ctx.get("can_depart") and (phase == "abreise" or (phase == "waehrend" and now.date() >= end.date() - timedelta(days=1))):
        ab += (f"<form method='post' action='{base}/abreise' class='btns'><button class='btn' type='submit' style='width:100%'>👋 {L('Wir sind abgereist', 'We have left')}</button></form>"
               f"<p class='mut' style='text-align:center'>{L('Ein Tipp genügt – so kann die Reinigung früher starten.', 'One tap is enough – so cleaning can start earlier.')}</p>")
    # v1.23.0b2: Bewertung ab dem Abreisetag hervorheben
    if cfg.get("link_bewertung") and phase in ("abreise", "danach"):
        ab += (f"<p class='mut'>{L('Hat es euch gefallen? Über eine Bewertung freuen wir uns sehr.', 'Did you enjoy your stay? We would love a review.')}</p>"
               f"<div class='btns'><a class='btn' href='{esc(cfg['link_bewertung'])}' target='_blank' rel='noopener'>⭐ {L('Jetzt bewerten', 'Write a review')}</a></div>")
    if ab:
        out["abreise"] = ab
    # --- Kontakt ---------------------------------------------------------------
    social = "".join(f"<a class='btn ghost sm' href='{esc(cfg[k])}' target='_blank' rel='noopener'>{sym} {L(de, e)}</a>"
                     for k, (sym, de, e) in SOCIAL.items() if cfg.get(k))
    if tel or cfg.get("kontakt_name") or T("notfall") or social:
        kb = ""
        if tel:
            kb = (f"<div class='btns'><a class='btn' href='tel:{tel}'>📞 {L('Anrufen', 'Call')}</a>"
                  f"<a class='btn ghost' href='https://wa.me/{tel.lstrip('+')}' target='_blank' rel='noopener'>💬 WhatsApp</a></div>")
            quick.append((f"tel:{tel}", "📞", L("Anrufen", "Call")))
        name = f"<div class='tile'><div class='k'>{L('Eure Ansprechperson', 'Your host')}</div><b>{esc(cfg['kontakt_name'])}</b></div>" if cfg.get("kontakt_name") else ""
        notf = f"<h3>🚨 {L('Notfall', 'Emergency')}</h3>{_p(T('notfall'))}" if T("notfall") else ""
        out["kontakt"] = name + kb + notf + (f"<div class='btns' style='flex-wrap:wrap'>{social}</div>" if social else "")

    # --- Zusammenbauen ---------------------------------------------------------
    sections, tabs = [], []
    own = cfg.get("eigene") or []
    for key in section_order(cfg, phase):
        de, e, sym = SECTIONS[key]
        if key == "eigene":
            for i, o in enumerate(own):
                sections.append(f"<section id='e{i}'><h2>{ico(esc(o.get('symbol') or '✨'))}{esc(pick(o, 'titel'))}</h2>{_p(pick(o, 'text'))}</section>")
            continue
        if key in out:
            sections.append(f"<section id='{key}'><h2>{ico(sym)}{L(de, e)}</h2>{out[key]}</section>")
    # Tab-Leiste: Start + bis zu 4 wichtige vorhandene Bereiche
    tab_pref = [("zugang", "🔑", L("Zugang", "Access")), ("steuerung", "🎛️", L("Haus", "Home")), ("anleitungen", "📘", L("Infos", "Info")),
                ("umgebung", "📍", L("Umgebung", "Explore")), ("faq", "❓", L("Fragen", "FAQ")), ("rueckmeldung", "💬", L("Kontakt", "Message")), ("kontakt", "☎️", L("Kontakt", "Contact"))]
    tabs.append(f"<a href='#top' class='on'><span>🏠</span>{L('Start', 'Home')}</a>")
    seen_labels = set()
    for key, sym, lab in tab_pref:
        if key in out and lab not in seen_labels and len(tabs) < 5:
            tabs.append(f"<a href='#{key}'><span>{sym}</span>{lab}</a>")
            seen_labels.add(lab)
    quick_html = (f"<div class='wrap'><div class='quick' style='--n:{min(len(quick), 5)}'>" + "".join(
        f"<a href='{esc(h)}'{' target=_blank rel=noopener' if h.startswith('http') else ''}><span class='q'>{s}</span>{esc(lbl)}</a>" for h, s, lbl in quick[:5])
        + "</div></div>") if quick else ""
    a2hs = (f"<section id='app'><h2>{ico('📲')}{L('Als App speichern', 'Save as app')}</h2>"
            f"<p class='mut'>{L('Legt die Gästemappe auf euren Startbildschirm – dann ist alles mit einem Tipp da, auch ohne Suchen im Chat.', 'Put the guest guide on your home screen – everything one tap away.')}</p>"
            f"<div class='btns'><button class='btn' id='a2hs' type='button'>➕ {L('Zum Startbildschirm hinzufügen', 'Add to home screen')}</button></div>"
            f"<p class='mut' id='a2hs-help'>{L('iPhone/iPad: unten auf <b>Teilen</b> ⬆️ tippen, dann <b>Zum Home-Bildschirm</b>. Android: Menü ⋮ → <b>Zum Startbildschirm hinzufügen</b>.', 'iPhone/iPad: tap <b>Share</b> ⬆️, then <b>Add to Home Screen</b>. Android: menu ⋮ → <b>Add to Home screen</b>.')}</p></section>")
    phase_name = {"vor": L("vor Anreise", "before arrival"), "waehrend": L("während des Aufenthalts", "during the stay"),
                  "abreise": L("Abreisetag", "departure day"), "danach": L("nach der Abreise", "after departure")}[phase]
    test = f"<div class='test'>👁 {L('Testansicht mit Beispieldaten – Buttons ohne Wirkung', 'Preview with sample data – buttons have no effect')} · {phase_name}</div>" if ctx.get("test") else ""
    css = CSS % {"acc": acc, "hero": img(hero_img) if hero_img else ""}
    return f"""<!doctype html><html lang="{esc(lang)}"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="robots" content="noindex,nofollow">
<meta name="theme-color" content="{acc}"><meta name="color-scheme" content="light dark"><meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<meta name="apple-mobile-web-app-title" content="{apt}"><link rel="manifest" href="{base}/manifest.webmanifest">
<link rel="apple-touch-icon" href="{base}/icon.png"><title>{apt}</title><style>{css}</style></head><body>{test}
{hero}{quick_html}<main class="wrap">{''.join(sections)}{a2hs}<footer>{apt}</footer></main>
<nav class="tabbar">{''.join(tabs)}</nav><script src="{base}/app.js" defer></script></body></html>"""


APP_JS = """(function(){var d=null,b=document.getElementById('a2hs'),h=document.getElementById('a2hs-help');
window.addEventListener('beforeinstallprompt',function(e){e.preventDefault();d=e;});
if(window.matchMedia('(display-mode: standalone)').matches&&b){b.closest('section').style.display='none';}
if(b)b.addEventListener('click',function(){if(d){d.prompt();d=null;}else if(h){h.style.display='block';}});
document.querySelectorAll('[data-copy]').forEach(function(x){x.addEventListener('click',function(){
 var t=x.getAttribute('data-copy'),o=x.innerHTML;(navigator.clipboard?navigator.clipboard.writeText(t):Promise.reject()).then(function(){
 x.innerHTML='\\u2713';setTimeout(function(){x.innerHTML=o;},1400);}).catch(function(){});});});
document.querySelectorAll('input[type=file]').forEach(function(f){f.addEventListener('change',function(){
 var s=f.parentNode.querySelector('[data-file]');if(s&&f.files&&f.files[0])s.textContent=f.files[0].name.slice(0,22);});});
document.querySelectorAll('[data-cklist]').forEach(function(ul){var k='ck:'+location.pathname,st={};
 try{st=JSON.parse(localStorage.getItem(k)||'{}');}catch(e){}
 [].forEach.call(ul.querySelectorAll('li'),function(li,i){var set=function(v){li.classList.toggle('done',v);li.setAttribute('aria-checked',v?'true':'false');};
  set(!!st[i]);var tg=function(){st[i]=!st[i];set(st[i]);try{localStorage.setItem(k,JSON.stringify(st));}catch(e){}};
  li.addEventListener('click',tg);li.addEventListener('keydown',function(e){if(e.key===' '||e.key==='Enter'){e.preventDefault();tg();}});});});
var tabs=[].slice.call(document.querySelectorAll('.tabbar a'));if('IntersectionObserver' in window&&tabs.length){
 var io=new IntersectionObserver(function(es){es.forEach(function(e){if(!e.isIntersecting)return;var id='#'+e.target.id;
 tabs.forEach(function(a){a.classList.toggle('on',a.getAttribute('href')===id);});});},{rootMargin:'-45% 0px -50% 0px'});
 tabs.forEach(function(a){var t=document.querySelector(a.getAttribute('href'));if(t)io.observe(t);});}
document.querySelectorAll('form').forEach(function(fm){fm.addEventListener('submit',function(){
 setTimeout(function(){fm.querySelectorAll('button').forEach(function(x){x.disabled=true;});},0);});});})();"""


# ---------------------------------------------------------------------------
# Modul
# ---------------------------------------------------------------------------
class GuestGuide:
    """Links je Buchung, Testansicht, automatischer Versand, Abreise-Meldung, Bilder."""

    def __init__(self, hass: HomeAssistant, coordinator: Any) -> None:
        self.hass = hass
        self.c = coordinator
        self.entry_id = coordinator.config_entry.entry_id
        self.store: Store = Store(hass, 1, f"{DOMAIN}_gaestemappe_{self.entry_id}")
        self.links: dict[str, dict[str, Any]] = {}  # {buchung_id | "vorschau:<apt>": {"token", "erstellt", "gesendet", "abgereist"}}
        self._unsubs: list[Callable[[], None]] = []
        self._wx: dict[str, tuple[float, list[dict[str, Any]]]] = {}
        # v1.21.0b19: Übersetzungen {Sprache: {Quelltext: Übersetzung}} (KI, gespeichert)
        self.tr: dict[str, dict[str, str]] = {}
        self._tr_lock = asyncio.Lock()
        self._tr_tasks: dict[str, asyncio.Task] = {}

    @property
    def opts(self) -> dict[str, Any]:
        return dict(self.c.config_entry.options)

    @property
    def enabled(self) -> bool:
        return bool(self.opts.get(CONF_GUIDE_ENABLED))

    @property
    def send_days(self) -> int:
        return int(self.opts.get(CONF_GUIDE_SEND_DAYS, DEFAULT_SEND_DAYS))

    def cfg(self, apt: Any) -> dict[str, Any]:
        return dict((self.opts.get(CONF_GUIDE_CONTENT) or {}).get(str(apt)) or {})

    def img_dir(self) -> Path:
        return Path(self.hass.config.path(".storage", IMG_DIR, self.entry_id))

    async def async_setup(self) -> None:
        data = await self.store.async_load() or {}
        self.links = dict(data.get("links") or {})
        self.tr = dict(data.get("uebersetzungen") or {})
        if self.enabled:
            self._unsubs.append(async_track_time_interval(self.hass, self._tick, TICK))

    async def async_unload(self) -> None:
        for u in self._unsubs:
            u()
        self._unsubs.clear()

    async def _save(self) -> None:
        await self.store.async_save({"links": self.links, "uebersetzungen": self.tr})

    async def ensure_saved(self) -> None:
        await self._save()

    def base_url(self, internal_ok: bool = False) -> str | None:
        # v1.22.0b1 (#31): eigene Domain (Nabu-Casa-Custom-Domain oder Reverse-Proxy) hat Vorrang
        own = str(self.c.config_entry.options.get(CONF_GUIDE_BASE_URL) or "").strip()
        if own:
            return own
        try:
            return get_url(self.hass, allow_internal=internal_ok, prefer_external=True)
        except NoURLAvailableError:
            return None

    def _record(self, booking_id: Any) -> dict[str, Any] | None:
        return next((r for r in self.c.records_all() if r["id"] == int(booking_id)), None)

    def token_for(self, key: Any, create: bool = True) -> str | None:
        cur = self.links.get(str(key))
        if cur:
            return cur["token"]
        if not create:
            return None
        tok = secrets.token_urlsafe(24)
        self.links[str(key)] = {"token": tok, "erstellt": dt_util.now().isoformat(timespec="seconds"), "gesendet": None}
        return tok

    def link_for(self, booking_id: int, create: bool = True) -> str | None:
        base = self.base_url()
        tok = self.token_for(booking_id, create)
        return f"{base.rstrip('/')}{URL_PATH.format(token=tok)}" if base and tok else None

    def preview_link(self, apt: Any) -> str | None:
        """Testansicht je Wohnung – auch über die interne URL (zum Testen zu Hause)."""
        base = self.base_url(internal_ok=True)
        tok = self.token_for(f"vorschau:{apt}")
        return f"{base.rstrip('/')}{URL_PATH.format(token=tok)}" if base and tok else None

    def info(self, booking_id: int) -> dict[str, Any]:
        r = self._record(booking_id)
        if r is None:
            raise KeyError(booking_id)
        out: dict[str, Any] = {"aktiv": self.enabled, "externe_url": bool(self.base_url())}
        if not self.enabled or r.get("blockiert") or r.get("storniert"):
            return {**out, "link": None}
        entry = self.links.get(str(booking_id)) or {}
        frm, until = valid_range(r, self.send_days)
        return {**out, "link": self.link_for(booking_id), "gueltig_ab": frm.isoformat(), "gueltig_bis": until.isoformat(),
                "gesendet": entry.get("gesendet"), "abgereist": entry.get("abgereist"),
                "rueckmeldungen": (entry.get("rueckmeldungen") or [])[-10:], "anfragen": entry.get("anfragen") or {},
                "extras": (entry.get("extras") or [])[-10:],
                "fotos": [f"/api/smoobu/mappe_gastbild/{self.entry_id}/{x['name']}" for x in (entry.get("fotos") or [])][-20:],
                "senden_ab": (date.fromisoformat(r["anreise"]) - timedelta(days=self.send_days)).isoformat() if self.send_days else None}

    async def translations(self, lang: str, sources: set[str], wait: float | None = 20) -> dict[str, str]:
        """Quelltexte per KI (ai_task des Assistenten) in `lang` übersetzen; gespeichert, nur Fehlendes wird angefragt.

        Portionen nach Textlänge (die KI hat ein Antwortlimit); wartet höchstens `wait` Sekunden – der Rest läuft im
        Hintergrund weiter und ist beim nächsten Aufruf da (bis dahin Englisch)."""
        cache = self.tr.setdefault(lang, {})
        missing = [x for x in sources if x and x not in cache]
        if not missing or not self.opts.get("ai_entity") or not self.opts.get("ai_enabled", True):
            return cache
        task = self._tr_tasks.get(lang)
        if task is None or task.done():
            task = self._tr_tasks[lang] = self.hass.async_create_background_task(
                self._translate_missing(lang, missing), f"smoobu_gaestemappe_uebersetzen_{lang}")
        if wait:
            try:
                await asyncio.wait_for(asyncio.shield(task), timeout=wait)
            except (asyncio.TimeoutError, Exception):  # noqa: BLE001 – Seite trotzdem ausliefern
                pass
        return cache

    async def _translate_missing(self, lang: str, missing: list[str]) -> None:
        cache = self.tr.setdefault(lang, {})
        ai = self.opts.get("ai_entity")
        chunks: list[list[str]] = [[]]
        size = 0
        for txt in sorted(set(missing), key=len):
            if chunks[-1] and (size + len(txt) > 1800 or len(chunks[-1]) >= 40):
                chunks.append([])
                size = 0
            chunks[-1].append(txt)
            size += len(txt)
        async with self._tr_lock:
            for chunk in chunks:
                chunk = [x for x in chunk if x not in cache]
                if not chunk:
                    continue
                payload = json.dumps({str(n): txt for n, txt in enumerate(chunk)}, ensure_ascii=False)
                instructions = (
                    f"Übersetze die folgenden Texte aus einer digitalen Gästemappe einer Ferienwohnung in die Sprache "
                    f"mit dem ISO-639-1-Code '{lang}'. Freundlich und informell (Du/ihr-Form der Zielsprache). "
                    "Lass Emojis, Zahlen, Uhrzeiten, Preise, Namen von Orten und Personen, Adressen, URLs, Telefonnummern, "
                    "Platzhalter in geschweiften Klammern wie {vorname} und {link} sowie Zeilenumbrüche und HTML-Tags <b> unverändert. "
                    "Antworte ausschließlich mit einem JSON-Objekt mit denselben Schlüsseln und den Übersetzungen als Werte.\n" + payload)
                try:
                    res = await self.hass.services.async_call("ai_task", "generate_data", {
                        "task_name": f"Gästemappe übersetzen ({lang})", "instructions": instructions, "entity_id": ai},
                        blocking=True, return_response=True)
                    raw = (res or {}).get("data")
                    if isinstance(raw, str):
                        m = re.search(r"\{.*\}", raw, re.S)
                        raw = json.loads(m.group(0)) if m else {}
                    for n, txt in enumerate(chunk):
                        val = (raw or {}).get(str(n))
                        if isinstance(val, str) and val.strip():
                            cache[txt] = val.strip()[:TEXT_MAX]
                except Exception as err:  # noqa: BLE001 – nächste Portion trotzdem versuchen
                    _LOGGER.warning("Smoobu Gästemappe: Übersetzung nach %s (Teil) fehlgeschlagen: %s", lang, err)
            if len(cache) > 2000:
                for k in list(cache)[: len(cache) - 2000]:
                    cache.pop(k, None)
            await self._save()

    def _window(self, r: dict[str, Any]) -> tuple[datetime, datetime]:
        tz = dt_util.get_default_time_zone()

        def t(v: Any, fb: time) -> time:
            try:
                hh, mm = str(v)[:5].split(":")
                return time(int(hh), int(mm))
            except (TypeError, ValueError):
                return fb

        return (datetime.combine(date.fromisoformat(r["anreise"]), t(r.get("check_in"), self.c.default_checkin), tz),
                datetime.combine(date.fromisoformat(r["abreise"]), t(r.get("check_out"), self.c.default_checkout), tz))

    def lookup(self, token: str, now: datetime) -> tuple[str, dict[str, Any], bool] | None:
        """(Schlüssel, Buchung, Testansicht?) zu einem gültigen Token – sonst None."""
        key = next((k for k, v in self.links.items() if secrets.compare_digest(v.get("token", ""), token)), None)
        if key is None:
            return None
        if key.startswith("vorschau:"):
            apt = key.split(":", 1)[1]
            try:
                apt_id: Any = int(apt)
            except ValueError:
                apt_id = apt
            today = now.date()
            return key, {"id": 0, "wohnung_id": apt_id, "anreise": (today + timedelta(days=3)).isoformat(),
                         "abreise": (today + timedelta(days=6)).isoformat(), "vorname": "Max", "gast": "Max Mustermann",
                         "personen": 2, "naechte": 3, "sprache": "de"}, True
        r = self._record(key)
        if r is None or r.get("storniert") or r.get("blockiert"):
            return None
        frm, until = valid_range(r, self.send_days)
        if not frm <= now.date() <= until:
            return None
        return key, r, False

    async def weather(self, entity: str, start: date, end: date) -> list[dict[str, Any]]:
        """Tagesvorhersage für die Aufenthaltstage (30 min gecacht)."""
        cached = self._wx.get(entity)
        if cached and _time.monotonic() - cached[0] < 1800:
            days = cached[1]
        else:
            try:
                res = await self.hass.services.async_call("weather", "get_forecasts", {"entity_id": entity, "type": "daily"},
                                                          blocking=True, return_response=True)
                fc = ((res or {}).get(entity) or {}).get("forecast") or []
            except Exception as err:  # noqa: BLE001
                _LOGGER.debug("Smoobu Gästemappe: Wetter %s nicht lesbar: %s", entity, err)
                fc = []
            days = []
            for f in fc:
                try:
                    d = dt_util.as_local(dt_util.parse_datetime(f["datetime"])).date()
                    days.append({"tag": d, "zustand": f.get("condition"), "max": float(f.get("temperature")),
                                 "min": float(f.get("templow", f.get("temperature"))),
                                 "regen": f.get("precipitation_probability")})
                except (KeyError, TypeError, ValueError, AttributeError):
                    continue
            self._wx[entity] = (_time.monotonic(), days)
        return [d for d in days if start <= d["tag"] <= end][:10]

    def live(self, cfg: dict[str, Any], en: bool) -> list[dict[str, str]]:
        out = []
        for row in cfg.get("live") or []:
            st = self.hass.states.get(row["entity"])
            if st is None or st.state in ("unknown", "unavailable"):
                continue
            unit = st.attributes.get("unit_of_measurement") or ""
            val = st.state
            if st.domain in ("binary_sensor", "switch", "input_boolean", "light"):
                val = ("on" if en else "an") if st.state == "on" else ("off" if en else "aus")
            elif st.domain == "climate":
                cur = st.attributes.get("current_temperature")
                val, unit = (str(cur), "°C") if cur is not None else (st.state, "")
            else:
                try:
                    val = f"{float(st.state):.1f}".rstrip("0").rstrip(".")
                except ValueError:
                    pass
            label = (row.get("label_en") or row.get("label")) if en else row.get("label")
            out.append({"label": label or str(st.attributes.get("friendly_name") or row["entity"]), "symbol": row.get("symbol") or "",
                        "wert": f"{val} {unit}".strip()})
        return out

    def controls(self, cfg: dict[str, Any], en: bool) -> list[dict[str, Any]]:
        out = []
        for row in cfg.get("steuerung") or []:
            st = self.hass.states.get(row["entity"])
            if st is None or st.state in ("unknown", "unavailable"):
                continue
            label = ((row.get("label_en") or row.get("label")) if en else row.get("label")) or str(st.attributes.get("friendly_name") or row["entity"])
            if st.domain == "climate":
                try:
                    soll = float(st.attributes.get("temperature"))
                except (TypeError, ValueError):
                    continue
                cur = st.attributes.get("current_temperature")
                out.append({"art": "klima", "label": label, "symbol": row.get("symbol") or "🌡️", "soll": soll,
                            "min": row.get("min", 16), "max": row.get("max", 24),
                            "ist": f"{float(cur):.1f} °C" if cur is not None else "–"})
            else:
                out.append({"art": "schalter", "label": label, "symbol": row.get("symbol") or "💡", "an": st.state == "on"})
        return out

    async def control(self, token: str, idx: int, action: str, now: datetime) -> bool:
        """Gast schaltet: nur freigegebene Entität, nur während des Aufenthalts, begrenzt; Testansicht ohne Wirkung."""
        found = self.lookup(token, now)
        if not found:
            return False
        key, r, test = found
        if test:
            return True
        cfg = self.cfg(r["wohnung_id"])
        rows = cfg.get("steuerung") or []
        if not 0 <= idx < len(rows):
            return False
        start, end = self._window(r)
        entry = self.links.setdefault(key, {"token": token})
        if not start <= now < end or entry.get("abgereist"):  # nach „Wir sind abgereist“ keine Steuerung mehr
            return False
        recent = [t for t in entry.get("schaltungen", []) if t > (now - timedelta(hours=1)).isoformat()]
        if len(recent) >= CONTROL_LIMIT:
            return False
        row = rows[idx]
        ent = row["entity"]
        st = self.hass.states.get(ent)
        if st is None:
            return False
        dom = ent.split(".")[0]
        if dom == "climate":
            if action not in ("plus", "minus"):
                return False
            try:
                cur = float(st.attributes.get("temperature"))
            except (TypeError, ValueError):
                return False
            new = min(max(cur + (0.5 if action == "plus" else -0.5), row.get("min", 16)), row.get("max", 24))
            if new == cur:
                return True
            await self.hass.services.async_call("climate", "set_temperature", {"entity_id": ent, "temperature": new}, blocking=True)
            detail: Any = new
        else:
            if action not in ("an", "aus"):
                return False
            await self.hass.services.async_call("homeassistant", "turn_on" if action == "an" else "turn_off", {"entity_id": ent}, blocking=True)
            detail = action
        entry["schaltungen"] = [*recent, now.isoformat(timespec="seconds")]
        await self._save()
        self.hass.bus.async_fire(EVENT_CONTROL, {"buchung_id": r["id"], "wohnung_id": r["wohnung_id"], "entity_id": ent, "wert": detail})
        return True

    async def page(self, token: str, now: datetime, phase: str | None = None, lang: str | None = None) -> str | None:
        found = self.lookup(token, now)
        if not found:
            return None
        key, r, test = found
        if test and lang and re.fullmatch(r"[a-z]{2}", lang):  # Testansicht: Sprache wählbar (?lang=nl)
            r = {**r, "sprache": lang}
        cfg = self.cfg(r["wohnung_id"])
        start, end = self._window(r)
        en = not str(r.get("sprache") or "de").casefold().startswith("de")
        apt = ((self.c.data.apartments.get(r["wohnung_id"]) if self.c.data else None) or {}).get("name") or ""
        doors = getattr(self.c, "doorcodes", None)
        if test:
            door = {"code": "123456", "status": "gesetzt", "von": (start - timedelta(hours=2)).isoformat(),
                    "bis": (end + timedelta(hours=1)).isoformat()}
        else:
            door = doors.for_booking(r["id"]) if doors and doors.enabled else None
        ph = phase if (test and phase in PHASE_FIRST) else None
        fake_now = now
        if test and ph:  # Testansicht: Zeitpunkt passend zur gewählten Phase
            fake_now = {"vor": start - timedelta(days=2), "waehrend": start + timedelta(days=1),
                        "abreise": end - timedelta(hours=2), "danach": end + timedelta(hours=8)}[ph]
        wx = await self.weather(cfg["wetter"], start.date(), end.date()) if cfg.get("wetter") else []
        if test and not wx and cfg.get("wetter"):  # Testansicht: Vorhersage der nächsten Tage zeigen
            wx = await self.weather(cfg["wetter"], now.date(), now.date() + timedelta(days=4))
        entry = self.links.get(key) or {}
        extend = await self.extend_options(r, cfg, start, end, test)
        extend["angefragt"] = entry.get("anfragen") or {}
        fb_recent = entry.get("rueckmeldung_zuletzt") and entry["rueckmeldung_zuletzt"] >= (now - timedelta(minutes=10)).isoformat()
        free = self.free_periods(r, now.date()) if cfg.get("wiederkommen") else []
        offen = 0.0 if test else float(r.get("offen") or 0)
        if test and cfg.get("paypal_me"):
            offen = 120.0  # Testansicht: Beispielbetrag
        payment = {"offen": offen} if offen > 0 and (test or r.get("gruppe") == "Direkt") else {}
        extras_recent = entry.get("extra_zuletzt") and entry["extra_zuletzt"] >= (now - timedelta(minutes=10)).isoformat()
        ctx = {"free": free, "payment": payment, "extras_sent": bool(extras_recent), "extend": extend, "rec": r, "apt": apt, "cfg": cfg, "door": door, "now": fake_now, "start": start, "end": end,
               "base": URL_PATH.format(token=token), "weather": wx, "live": self.live(cfg, en), "test": test,
               "controls": self.controls(cfg, en), "feedback_sent": bool(fb_recent),
               "phase": ph, "abgereist": entry.get("abgereist"), "can_depart": True}
        gl = guest_lang(r)
        if gl not in ("de", "en"):  # v1.21.0b19: andere Sprachen per KI – erst Texte sammeln, dann übersetzt rendern
            sources: set[str] = set()
            render({**ctx, "collect": sources})
            ctx["tr"] = await self.translations(gl, sources)
        return render(ctx)

    async def calendar(self, token: str, now: datetime) -> str | None:
        found = self.lookup(token, now)
        if not found:
            return None
        _key, r, _test = found
        start, end = self._window(r)
        apt = ((self.c.data.apartments.get(r["wohnung_id"]) if self.c.data else None) or {}).get("name") or "Ferienwohnung"
        return ics(r, apt, start, end, self.cfg(r["wohnung_id"]).get("adresse") or "")

    def manifest(self, token: str, now: datetime) -> dict[str, Any] | None:
        found = self.lookup(token, now)
        if not found:
            return None
        _key, r, _test = found
        cfg = self.cfg(r["wohnung_id"])
        apt = ((self.c.data.apartments.get(r["wohnung_id"]) if self.c.data else None) or {}).get("name") or "Gästemappe"
        base = URL_PATH.format(token=token)
        return {"name": apt, "short_name": apt[:12], "start_url": base, "scope": base + "/", "display": "standalone",
                "background_color": "#f3f5f4", "theme_color": cfg.get("farbe") or "#2f6b55",
                "icons": [{"src": f"{base}/icon-512.png", "sizes": "512x512", "type": "image/png", "purpose": "any"},
                          {"src": f"{base}/icon-192.png", "sizes": "192x192", "type": "image/png", "purpose": "any"}]}

    async def extend_options(self, r: dict[str, Any], cfg: dict[str, Any], start: datetime, end: datetime, test: bool) -> dict[str, Any]:
        """Späterer Check-out / Verlängerung, nur wenn die Wohnung danach frei ist."""
        out: dict[str, Any] = {}
        if not (cfg.get("spaet_checkout") or cfg.get("verlaengerung")):
            return out
        dep = r["abreise"]
        nxt = sorted((x for x in self.c.records(r["wohnung_id"]) if not x.get("storniert") and x["id"] != r["id"] and x["anreise"] >= dep),
                     key=lambda x: x["anreise"]) if not test else []
        board = getattr(self.c, "cleaning", None)
        own = board.own_blocks() if board else set()
        nxt = [x for x in nxt if x["id"] not in own]  # eigene Reinigungs-Sperren zählen nicht
        first = nxt[0]["anreise"] if nxt else None
        if cfg.get("spaet_checkout") and first != dep:
            out["spaet"] = cfg.get("spaet_bis") or "14:00"
            out["spaet_preis"] = cfg.get("spaet_preis")
        if cfg.get("verlaengerung"):
            free = 7 if first is None else (date.fromisoformat(first) - date.fromisoformat(dep)).days
            if free > 0:
                out["naechte"] = min(free, 7)
                try:
                    rates = await self.c.client.get_rates(r["wohnung_id"], dep, (date.fromisoformat(dep) + timedelta(days=out["naechte"] - 1)).isoformat())
                    # Smoobu: {Datum: {price, available}} – nur zusammenhängend verfügbare Nächte ab Abreisetag
                    n, prices = 0, []
                    for i in range(out["naechte"]):
                        v = (rates or {}).get((date.fromisoformat(dep) + timedelta(days=i)).isoformat()) or {}
                        if v.get("available") in (0, "0", False):
                            break
                        n += 1
                        if v.get("price"):
                            prices.append(float(v["price"]))
                    if rates:
                        out["naechte"] = n
                    out["preis_nacht"] = min(prices) if prices else None
                except Exception:  # noqa: BLE001
                    out["preis_nacht"] = None
                if not out.get("naechte"):
                    out.pop("naechte", None)
        return out

    def free_periods(self, r: dict[str, Any], today: date, days: int = 180, min_nights: int = 2) -> list[dict[str, str]]:
        """Freie Zeiträume der Wohnung ab Abreise bzw. heute (Belegung inkl. Sperren, ohne eigene Reinigungs-Sperren)."""
        board = getattr(self.c, "cleaning", None)
        own = board.own_blocks() if board else set()
        start = max(date.fromisoformat(r["abreise"]), today)
        end = start + timedelta(days=days)
        occ = sorted(((date.fromisoformat(x["anreise"]), date.fromisoformat(x["abreise"])) for x in self.c.records(r["wohnung_id"])
                      if not x.get("storniert") and x["id"] not in own and x["abreise"] > start.isoformat() and x["anreise"] < end.isoformat()))
        out, cur = [], start
        for a, b in occ:
            if a > cur and (a - cur).days >= min_nights:
                out.append({"von": cur.isoformat(), "bis": a.isoformat()})
            cur = max(cur, b)
        if (end - cur).days >= min_nights:
            out.append({"von": cur.isoformat(), "bis": min(end, cur + timedelta(days=14)).isoformat()})
        return out

    async def request_other(self, token: str, art: str, form: dict[str, Any], now: datetime) -> bool:
        """v1.21.0b19: Anfrage „neu buchen“ (freier Zeitraum) bzw. „Extra“ → Smoobu-Nachricht intern + Push."""
        found = self.lookup(token, now)
        if not found:
            return False
        key, r, test = found
        if test:
            return True
        entry = self.links.setdefault(key, {"token": token})
        today_n = [t for t in entry.get("extra_anfragen", []) if t[:10] == now.date().isoformat()]
        if len(today_n) >= 10:
            return False
        cfg = self.cfg(r["wohnung_id"])
        comment = " ".join(str(form.get("kommentar") or "").split())[:200]
        if art == "neu":
            von, bis = str(form.get("von") or ""), str(form.get("bis") or "")
            free = self.free_periods(r, now.date())
            if not any(f["von"] <= von < bis <= f["bis"] for f in free):
                return False
            fmt = lambda d: date.fromisoformat(d).strftime("%d.%m.%Y")  # noqa: E731
            what = f"einen neuen Aufenthalt vom {fmt(von)} bis {fmt(bis)}"
            entry.setdefault("anfragen", {})["neu"] = {"zeit": now.isoformat(timespec="minutes"), "von": von, "bis": bis}
        elif art == "extra":
            try:
                x = (cfg.get("extras") or [])[int(form.get("i") or -1)]
            except (ValueError, IndexError):
                return False
            what = f"das Extra „{x['name']}“" + (f" – „{comment}“" if comment else "")
            entry.setdefault("extras", []).append({"zeit": now.isoformat(timespec="minutes"), "name": x["name"], "kommentar": comment})
        else:
            return False
        entry["extra_anfragen"] = [*today_n, now.isoformat(timespec="minutes")]
        entry["extra_zuletzt"] = now.isoformat(timespec="minutes")
        await self._save()
        text = f"Anfrage über die Gästemappe: {r.get('gast') or 'Gast'} wünscht {what}. Bitte bestätigen oder ablehnen."
        try:
            await self.c.client.send_message(r["id"], text, to_host=True, internal=True)
        except Exception as err:  # noqa: BLE001
            _LOGGER.warning("Smoobu Gästemappe: Anfrage nicht in Smoobu notiert: %s", err)
        notifier = getattr(self.c, "notifier", None)
        if notifier is not None:
            try:
                await notifier.send("nachricht", "🛎️ Anfrage aus der Gästemappe", text, {"tag": f"smoobu_anfrage_{r['id']}_{art}_{now:%H%M}"},
                                    check_enabled=False, urgent=True)
            except Exception as err:  # noqa: BLE001
                _LOGGER.warning("Smoobu Gästemappe: Anfrage-Push fehlgeschlagen: %s", err)
        return True

    async def request_extension(self, token: str, art: str, nights: int, now: datetime) -> bool:
        """Anfrage des Gastes → interne Smoobu-Nachricht + Push; je Art einmal. Testansicht ohne Wirkung."""
        found = self.lookup(token, now)
        if not found or art not in ("spaet", "verlaengern"):
            return False
        key, r, test = found
        if test:
            return True
        entry = self.links.setdefault(key, {"token": token})
        asked = entry.setdefault("anfragen", {})
        if asked.get(art):
            return True
        cfg = self.cfg(r["wohnung_id"])
        start, end = self._window(r)
        ext = await self.extend_options(r, cfg, start, end, False)
        if art == "spaet" and not ext.get("spaet"):
            return False
        if art == "verlaengern" and not (ext.get("naechte") and 1 <= nights <= ext["naechte"]):
            return False
        asked[art] = {"zeit": now.isoformat(timespec="minutes"), **({"naechte": nights} if art == "verlaengern" else {})}
        await self._save()
        what = (f"späteren Check-out bis {ext['spaet']} Uhr" if art == "spaet"
                else f"Verlängerung um {nights} {'Nacht' if nights == 1 else 'Nächte'} (bis {(date.fromisoformat(r['abreise']) + timedelta(days=nights)).strftime('%d.%m.%Y')})")
        text = f"Anfrage über die Gästemappe: {r.get('gast') or 'Gast'} wünscht {what}. Bitte bestätigen oder ablehnen."
        try:
            await self.c.client.send_message(r["id"], text, to_host=True, internal=True)
        except Exception as err:  # noqa: BLE001
            _LOGGER.warning("Smoobu Gästemappe: Anfrage nicht in Smoobu notiert: %s", err)
        notifier = getattr(self.c, "notifier", None)
        if notifier is not None:
            try:
                await notifier.send("nachricht", "🛎️ Anfrage aus der Gästemappe", text, {"tag": f"smoobu_anfrage_{r['id']}_{art}"},
                                    check_enabled=False, urgent=True)
            except Exception as err:  # noqa: BLE001
                _LOGGER.warning("Smoobu Gästemappe: Anfrage-Push fehlgeschlagen: %s", err)
        return True

    async def feedback(self, token: str, idx: int | None, comment: str, now: datetime,
                       photo: tuple[bytes, str] | None = None) -> bool:
        """Schnell-Rückmeldung (idx=None: freie Nachricht mit Kommentar/Foto) → Push an den Betreiber + interne
        Nachricht im Smoobu-Verlauf. Testansicht ohne Wirkung."""
        found = self.lookup(token, now)
        if not found:
            return False
        key, r, test = found
        items = feedback_list(self.cfg(r["wohnung_id"]))
        if idx is None:
            if not (str(comment or "").strip() or photo):
                return False
        elif not 0 <= idx < len(items):
            return False
        if test:
            return True
        entry = self.links.setdefault(key, {"token": token})
        today = [t for t in entry.get("rueckmeldungen", []) if t["zeit"][:10] == now.date().isoformat()]
        if len(today) >= FEEDBACK_LIMIT:
            return False
        f = items[idx] if idx is not None else {"art": "neutral", "symbol": "✉️", "text": "Nachricht"}
        comment = " ".join(str(comment or "").split())[:300]
        photo_name = None
        if photo and len(entry.get("fotos", [])) < GUEST_PHOTO_MAX:
            try:
                photo_name = await self.save_image(photo[0], photo[1], guest=True)
                entry["fotos"] = [*entry.get("fotos", []), {"name": photo_name, "zeit": now.isoformat(timespec="minutes")}]
            except ValueError:
                photo_name = None
        local = dt_util.as_local(now)
        entry["rueckmeldungen"] = [*entry.get("rueckmeldungen", [])[-50:], {"zeit": now.isoformat(timespec="minutes"), "text": f["text"], "art": f["art"]}]
        entry["rueckmeldung_zuletzt"] = now.isoformat(timespec="minutes")
        await self._save()
        line = (f"💬 Gast {local:%d.%m. %H:%M}: {f.get('symbol') or ''} {f['text']}".replace("  ", " ") + (f" – „{comment}“" if comment else "")
                + (" (📷 Foto in Home Assistant)" if photo_name else ""))
        self.hass.bus.async_fire(EVENT_FEEDBACK, {"buchung_id": r["id"], "wohnung_id": r["wohnung_id"], "art": f["art"], "text": f["text"], "kommentar": comment})
        try:  # v1.21.0b17 (Wunsch Betreiber): interne Nachricht im Smoobu-Verlauf statt Notiz – Gast sieht sie nicht
            await self.c.client.send_message(r["id"], f"Rückmeldung über die Gästemappe:\n{line}", to_host=True, internal=True)
        except Exception as err:  # noqa: BLE001
            _LOGGER.warning("Smoobu Gästemappe: Rückmeldung nicht im Nachrichtenverlauf abgelegt: %s", err)
        notifier = getattr(self.c, "notifier", None)
        if notifier is not None:
            apt = ((self.c.data.apartments.get(r["wohnung_id"]) if self.c.data else None) or {}).get("name") or ""
            title = {"positiv": "💚 Rückmeldung vom Gast", "neutral": "💬 Rückmeldung vom Gast", "negativ": "⚠️ Gast meldet ein Problem"}[f["art"]]
            try:
                data = {"tag": f"smoobu_rueckmeldung_{r['id']}_{len(entry['rueckmeldungen'])}"}
                if photo_name:  # Companion-App lädt relative HA-Pfade mit Anmeldung
                    data["image"] = f"/api/smoobu/mappe_gastbild/{self.entry_id}/{photo_name}"
                await notifier.send("nachricht", title, f"{r.get('gast') or 'Gast'} ({apt}): {f['text']}" + (f" – „{comment}“" if comment else "")
                                    + (" 📷" if photo_name else ""), data,
                                    check_enabled=False, urgent=f["art"] == "negativ")
            except Exception as err:  # noqa: BLE001
                _LOGGER.warning("Smoobu Gästemappe: Rückmeldungs-Push fehlgeschlagen: %s", err)
        return True

    async def report_departure(self, token: str, now: datetime) -> bool:
        """„Wir sind abgereist“ – nur am Abreisetag (bzw. letzten Aufenthaltstag), einmal; Testansicht ohne Wirkung."""
        found = self.lookup(token, now)
        if not found:
            return False
        key, r, test = found
        if test:
            return True
        start, end = self._window(r)
        if not (end.date() - timedelta(days=1) <= now.date() <= end.date()) or now < start:
            return False
        entry = self.links.setdefault(key, {"token": token})
        if entry.get("abgereist"):
            return True
        entry["abgereist"] = now.isoformat(timespec="minutes")
        await self._save()
        self.hass.bus.async_fire(EVENT_DEPARTED, {"buchung_id": r["id"], "wohnung_id": r["wohnung_id"], "zeit": entry["abgereist"]})
        # Mit der Belegung verknüpft: tatsächliche Abreisezeit in Smoobu (nur am Abreisetag und wenn früher als geplant)
        if now.date() == end.date() and now < end:
            try:
                await self.c.client.update_reservation(r["id"], {"departureTime": dt_util.as_local(now).strftime("%H:%M")})
                await self.c.async_request_refresh()
            except Exception as err:  # noqa: BLE001
                _LOGGER.warning("Smoobu Gästemappe: Abreisezeit nicht in Smoobu gesetzt: %s", err)
        await self._notify_departed(r, now)
        return True

    async def _notify_departed(self, r: dict[str, Any], now: datetime) -> None:
        notifier = getattr(self.c, "notifier", None)
        board = getattr(self.c, "cleaning", None)
        if notifier is None:
            return
        apt = ((self.c.data.apartments.get(r["wohnung_id"]) if self.c.data else None) or {}).get("name") or ""
        text = f"{apt}: Gast hat sich um {dt_util.as_local(now):%H:%M} abgemeldet – Wohnung ist frei."
        phones: list[str] = []
        if board is not None and board.state is not None:
            st = board.state.get(f"{r['id']}:{r['abreise']}") or {}
            uid = st.get("zugewiesen")
            phone = board._phone(uid) if uid else None  # noqa: SLF001
            if phone:
                phones.append(phone)
        data = {"tag": f"smoobu_abgereist_{r['id']}"}
        try:  # v1.21.0b21: Gastgeber/Zuweisende immer, die zugewiesene Reinigungskraft zusätzlich
            await notifier.send("reinigung", "🧳 Gast ist abgereist", text, data, check_enabled=False, urgent=True)
            if phones:
                await notifier.send("reinigung", "🧳 Gast ist abgereist", text, data, check_enabled=False, urgent=True, to=phones)
        except Exception as err:  # noqa: BLE001
            _LOGGER.warning("Smoobu Gästemappe: Abreise-Push fehlgeschlagen: %s", err)

    # --- Bilder ---------------------------------------------------------------
    async def save_image(self, data: bytes, content_type: str, guest: bool = False) -> str:
        ext = IMG_TYPES.get(content_type)
        if not ext or not data or len(data) > IMG_MAX:
            raise ValueError("invalid_image")
        sig = data[:12]
        if not (sig.startswith(b"\xff\xd8\xff") or sig.startswith(b"\x89PNG") or (sig[:4] == b"RIFF" and sig[8:12] == b"WEBP")):
            raise ValueError("invalid_image")
        name = uuid.uuid4().hex + ext

        def write() -> None:
            d = self.img_dir() / "gast" if guest else self.img_dir()
            d.mkdir(parents=True, exist_ok=True)
            (d / name).write_bytes(data)

        await self.hass.async_add_executor_job(write)
        return name

    async def read_image(self, name: str, guest: bool = False) -> tuple[bytes, str] | None:
        if not IMG_RE.fullmatch(name):
            return None
        p = (self.img_dir() / "gast" if guest else self.img_dir()) / name

        def read() -> bytes | None:
            return p.read_bytes() if p.is_file() else None

        data = await self.hass.async_add_executor_job(read)
        return (data, mimetypes.guess_type(name)[0] or "application/octet-stream") if data else None

    # --- Automatischer Versand ------------------------------------------------
    async def _tick(self, _now: Any = None) -> None:
        await self.async_send_due(dt_util.now())
        await self.hass.async_add_executor_job(self._cleanup_guest_photos)

    def _cleanup_guest_photos(self) -> int:
        d = self.img_dir() / "gast"
        if not d.is_dir():
            return 0
        cutoff = _time.time() - GUEST_PHOTO_DAYS * 86400
        n = 0
        for f in d.iterdir():
            if f.is_file() and f.stat().st_mtime < cutoff:
                f.unlink(missing_ok=True)
                n += 1
        return n

    async def async_send_due(self, now: datetime) -> int:
        if not self.enabled or not self.send_days or not self.c.data or not self.base_url():
            return 0
        today = now.date()
        sent = 0
        for r in self.c.records_all():
            if r.get("blockiert") or r.get("storniert"):
                continue
            arr = date.fromisoformat(r["anreise"])
            if not (arr - timedelta(days=self.send_days) <= today <= arr):
                continue
            entry = self.links.get(str(r["id"])) or {}
            if entry.get("gesendet"):
                continue
            link = self.link_for(r["id"])
            gl = guest_lang(r)
            tpl = (self.opts.get(CONF_GUIDE_MESSAGE) or DEFAULT_MESSAGE) if gl == "de" else (self.opts.get(CONF_GUIDE_MESSAGE_EN) or DEFAULT_MESSAGE_EN)
            if gl not in ("de", "en"):  # v1.21.0b19: Begleittext in der Sprache des Gastes
                tpl = (await self.translations(gl, {tpl}, wait=120)).get(tpl, tpl)
            text = tpl.replace("{vorname}", r.get("vorname") or "").replace("{link}", link or "")
            try:
                await self.c.client.send_message(r["id"], text)
            except Exception as err:  # noqa: BLE001
                _LOGGER.warning("Smoobu: Gästemappe für Buchung %s nicht gesendet: %s", r["id"], err)
                continue
            self.links[str(r["id"])]["gesendet"] = now.isoformat(timespec="minutes")
            sent += 1
        if sent:
            await self._save()
        return sent


# ---------------------------------------------------------------------------
# HTTP
# ---------------------------------------------------------------------------
HEADERS = {"X-Robots-Tag": "noindex, nofollow", "Cache-Control": "no-store", "Referrer-Policy": "no-referrer",
           "X-Content-Type-Options": "nosniff",
           "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; img-src 'self' data:; script-src 'self'; "
                                      "manifest-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'"}


def _guides(hass: HomeAssistant) -> list[GuestGuide]:
    out = []
    for entry in hass.config_entries.async_entries(DOMAIN):
        g = getattr(getattr(entry, "runtime_data", None), "guide", None)
        if g is not None and g.enabled:
            out.append(g)
    return out


def _icon_png(color: str, size: int = 512) -> bytes:
    """Einfaches App-Symbol (einfarbig, size×size PNG) ohne Zusatzbibliothek – Größe wie im Manifest angegeben."""
    import struct  # noqa: PLC0415
    import zlib  # noqa: PLC0415

    r, g, b = (int(color[i:i + 2], 16) for i in (1, 3, 5))
    raw = b"".join(b"\x00" + bytes((r, g, b)) * size for _ in range(size))

    def chunk(t: bytes, d: bytes) -> bytes:
        return struct.pack(">I", len(d)) + t + d + struct.pack(">I", zlib.crc32(t + d) & 0xFFFFFFFF)

    return (b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", size, size, 8, 2, 0, 0, 0))
            + chunk(b"IDAT", zlib.compress(raw, 9)) + chunk(b"IEND", b""))


class GuestGuideView(HomeAssistantView):
    """Öffentliche Seite der Gästemappe und Unterseiten (nur mit gültigem Token)."""

    url = URL_PATH
    extra_urls = [URL_PATH + "/{part}", URL_PATH + "/bild/{bild}"]
    name = "api:smoobu:gaestemappe"
    requires_auth = False

    def __init__(self, hass: HomeAssistant) -> None:
        self.hass = hass

    async def get(self, request: web.Request, token: str, part: str | None = None, bild: str | None = None) -> web.Response:
        ip = request.remote or "?"
        now = dt_util.now()
        # v1.21.0b21: gültige Links nie sperren – hinter Nabu Casa/Proxy teilen sich alle Aufrufe oft eine IP
        if blocked_ip(ip) and not any(g.lookup(token, now) for g in _guides(self.hass)):
            return web.Response(status=429, text="Too many requests", headers=HEADERS)
        if len(token) >= 20:
            for guide in _guides(self.hass):
                if not guide.lookup(token, now):
                    continue
                if bild:
                    img = await guide.read_image(bild)
                    if img:
                        return web.Response(body=img[0], content_type=img[1], headers={**HEADERS, "Cache-Control": "private, max-age=86400"})
                    break
                if part == "kalender.ics":
                    body = await guide.calendar(token, now)
                    return web.Response(text=body or "", content_type="text/calendar", charset="utf-8",
                                        headers={**HEADERS, "Content-Disposition": "attachment; filename=aufenthalt.ics"})
                if part == "manifest.webmanifest":
                    return web.Response(text=json.dumps(guide.manifest(token, now)), content_type="application/manifest+json", headers=HEADERS)
                if part == "app.js":
                    return web.Response(text=APP_JS, content_type="application/javascript", headers=HEADERS)
                if part in ("icon.png", "icon-512.png", "icon-192.png"):
                    found = guide.lookup(token, now)
                    cfg = guide.cfg(found[1]["wohnung_id"]) if found else {}
                    if part == "icon.png" and cfg.get("titelbild"):  # Apple-Symbol: gern das Titelbild
                        img = await guide.read_image(cfg["titelbild"])
                        if img:
                            return web.Response(body=img[0], content_type=img[1], headers=HEADERS)
                    size = 192 if part == "icon-192.png" else 512
                    return web.Response(body=_icon_png(cfg.get("farbe") or "#2f6b55", size), content_type="image/png", headers=HEADERS)
                if part:
                    break
                page = await guide.page(token, now, request.query.get("phase"), request.query.get("lang"))
                if page:
                    return web.Response(text=page, content_type="text/html", charset="utf-8", headers=HEADERS)
        note_fail(ip)
        return web.Response(status=404, text="Not found", headers=HEADERS)

    async def post(self, request: web.Request, token: str, part: str | None = None, bild: str | None = None) -> web.Response:
        ip = request.remote or "?"
        now = dt_util.now()
        valid = any(g.lookup(token, now) for g in _guides(self.hass))
        if (blocked_ip(ip) and not valid) or part not in ("abreise", "anfrage", "steuern", "rueckmeldung"):
            return web.Response(status=429 if blocked_ip(ip) else 404, text="", headers=HEADERS)
        for guide in _guides(self.hass):
            if guide.lookup(token, now):
                if part == "abreise":
                    await guide.report_departure(token, now)
                elif part == "rueckmeldung":
                    if request.content_length and request.content_length > IMG_MAX + 100_000:
                        raise web.HTTPSeeOther(location=URL_PATH.format(token=token) + "#rueckmeldung", headers=HEADERS)
                    form = await request.post()
                    photo = None
                    up = form.get("foto")
                    if getattr(up, "file", None) is not None:
                        data = up.file.read(IMG_MAX + 1)
                        if data and len(data) <= IMG_MAX:
                            photo = (data, up.content_type or "")
                    i = str(form.get("i") or "")
                    try:
                        await guide.feedback(token, None if i == "frei" else int(i or -1), str(form.get("kommentar") or ""), now, photo)
                    except Exception as err:  # noqa: BLE001
                        _LOGGER.warning("Smoobu Gästemappe: Rückmeldung fehlgeschlagen: %s", err)
                    raise web.HTTPSeeOther(location=URL_PATH.format(token=token) + "#rueckmeldung", headers=HEADERS)
                elif part == "steuern":
                    form = await request.post()
                    try:
                        await guide.control(token, int(form.get("i") or -1), str(form.get("a") or ""), now)
                    except Exception as err:  # noqa: BLE001 – Gast bekommt die Seite zurück, Fehler nur im Log
                        _LOGGER.warning("Smoobu Gästemappe: Steuerung fehlgeschlagen: %s", err)
                    raise web.HTTPSeeOther(location=URL_PATH.format(token=token) + "#steuerung", headers=HEADERS)
                else:
                    form = await request.post()
                    art = str(form.get("art") or "")
                    if art in ("neu", "extra"):
                        await guide.request_other(token, art, dict(form), now)
                        raise web.HTTPSeeOther(location=URL_PATH.format(token=token) + ("#wiederkommen" if art == "neu" else "#extras"), headers=HEADERS)
                    try:
                        nights = int(form.get("naechte") or 0)
                    except ValueError:
                        nights = 0
                    await guide.request_extension(token, art, nights, now)
                raise web.HTTPSeeOther(location=URL_PATH.format(token=token) + "#abreise", headers=HEADERS)
        note_fail(ip)
        return web.Response(status=404, text="Not found", headers=HEADERS)


class GuestGuideImageView(HomeAssistantView):
    """Bild-Upload für die Gästemappe (angemeldet, Recht „einstellungen“)."""

    url = "/api/smoobu/mappe_bild/{entry_id}"
    name = "api:smoobu:gaestemappe_bild"
    requires_auth = True

    async def post(self, request: web.Request, entry_id: str) -> web.Response:
        from . import rechte  # noqa: PLC0415

        hass: HomeAssistant = request.app["hass"]
        user = request["hass_user"]
        entry = hass.config_entries.async_get_entry(entry_id)
        if entry is None or entry.domain != DOMAIN or not getattr(entry, "runtime_data", None):
            return self.json_message("not_found", 404)
        if not rechte.allowed(user, entry.options, "einstellungen"):
            return self.json_message("unauthorized", 403)
        reader = await request.multipart()
        field = await reader.next()
        if field is None:
            return self.json_message("no_file", 400)
        data = await field.read(decode=False)
        try:
            name = await entry.runtime_data.guide.save_image(bytes(data), field.headers.get("Content-Type", ""))
        except ValueError:
            return self.json_message("invalid_image", 400)
        return self.json({"bild": name})


class GuestPhotoView(HomeAssistantView):
    """Fotos vom Gast – nur angemeldet und mit Recht „Gästedaten“ (Push-Bild, Buchungsdetails)."""

    url = "/api/smoobu/mappe_gastbild/{entry_id}/{name}"
    name = "api:smoobu:gaestemappe_gastbild"
    requires_auth = True

    async def get(self, request: web.Request, entry_id: str, name: str) -> web.Response:
        from . import rechte  # noqa: PLC0415

        hass: HomeAssistant = request.app["hass"]
        entry = hass.config_entries.async_get_entry(entry_id)
        guide = getattr(getattr(entry, "runtime_data", None), "guide", None) if entry and entry.domain == DOMAIN else None
        if guide is None:
            return web.Response(status=404)
        if not rechte.allowed(request["hass_user"], entry.options, "gaeste"):
            return web.Response(status=403)
        img = await guide.read_image(name, guest=True)
        if not img:
            return web.Response(status=404)
        return web.Response(body=img[0], content_type=img[1], headers={"Cache-Control": "private, max-age=3600"})


def validate_base_url(value: Any) -> str:
    """v1.22.0b1 (#31): leer oder https://host[:port][/pfad] – ohne Abfrage/Anker, ohne Schrägstrich am Ende."""
    import re  # noqa: PLC0415
    from urllib.parse import urlsplit  # noqa: PLC0415

    v = str(value or "").strip().rstrip("/")
    if not v:
        return ""
    u = urlsplit(v)
    if u.scheme != "https" or not u.hostname or u.query or u.fragment or u.username or len(v) > 200 \
            or not re.fullmatch(r"[a-z0-9.-]+", u.hostname or ""):
        raise ValueError("invalid_url")
    return v
