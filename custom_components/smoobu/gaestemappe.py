"""Digitale Gästemappe per Link (v1.21.0b12, BETA „gaestemappe“, Issue #1).

Entscheidungen Betreiber (03.12.2026):
- Je Buchung ein eigener, nicht erratbarer Link (secrets.token_urlsafe) auf eine Seite, die Home Assistant selbst
  ausliefert (ohne Anmeldung). Voraussetzung: HA ist von außen erreichbar (Nabu Casa oder eigene Domain) –
  der Link nutzt die externe URL aus den HA-Netzwerkeinstellungen; ohne sie gibt es keinen Link.
- Inhalt je Wohnung in den Einstellungen (Deutsch, optional Englisch): Anreise, WLAN, Hausregeln, Tipps; dazu
  Zeitraum und Check-in/-out der Buchung und der Türcode – **erst ab seiner Gültigkeit** sichtbar.
- Die Integration **schickt den Link automatisch** `guide_send_days` Tage vor der Anreise per Smoobu-Nachricht
  (Text einstellbar; 0 = nicht automatisch). Platzhalter `{{ gaestemappe }}` in eigenen Antworten.
- Gültig von `guide_send_days` (mind. 14) Tagen vor der Anreise bis 1 Tag nach der Abreise; Storno → ungültig.

Sicherheit: 32 Zeichen Zufall, Sperre nach vielen Fehlversuchen je IP, `noindex`, kein Caching, keine Referrer,
Content-Security-Policy ohne Skripte. Wer den Link hat, sieht während der Gültigkeit den Türcode (wie bei jedem
Zugangslink) – README-Hinweis.
"""

from __future__ import annotations

import html
import logging
import re
import secrets
import time as _time
from datetime import date, datetime, timedelta
from typing import Any, Callable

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
CONF_GUIDE_CONTENT = "guide_content"      # {Wohnungs-ID: {feld: text}}
CONF_GUIDE_SEND_DAYS = "guide_send_days"  # 0 = nicht automatisch senden
CONF_GUIDE_MESSAGE = "guide_message"      # Text (DE), {vorname} und {link}
CONF_GUIDE_MESSAGE_EN = "guide_message_en"
DEFAULT_SEND_DAYS = 3
MIN_VALID_DAYS = 14
FIELDS = ("anreise", "wlan_name", "wlan_passwort", "hausregeln", "tipps", "anreise_en", "hausregeln_en", "tipps_en")
DEFAULT_MESSAGE = "Hallo {vorname},\n\nhier ist eure digitale Gästemappe mit allen Infos zur Anreise, WLAN und Hausregeln:\n{link}\n\nGute Anreise!"
DEFAULT_MESSAGE_EN = "Hello {vorname},\n\nhere is your digital guest guide with everything about arrival, Wi-Fi and house rules:\n{link}\n\nSafe travels!"
PLACEHOLDER_RE = re.compile(r"\{\{\s*g(?:ä|ae|a)stemappe\s*\}\}", re.IGNORECASE)
URL_PATH = "/api/smoobu/mappe/{token}"
TICK = timedelta(minutes=30)
FAIL_LIMIT, FAIL_WINDOW = 20, 600  # Fehlversuche je IP in Sekunden
_FAILS: dict[str, list[float]] = {}


def fill(text: str, link: str | None) -> str:
    """Platzhalter {{ gaestemappe }} lokal ersetzen (ohne Link: Hinweis statt leerer Stelle)."""
    return PLACEHOLDER_RE.sub(link or "(Link folgt)", text or "")


def valid_range(rec: dict[str, Any], send_days: int) -> tuple[date, date]:
    arr, dep = date.fromisoformat(rec["anreise"]), date.fromisoformat(rec["abreise"])
    return arr - timedelta(days=max(send_days, MIN_VALID_DAYS)), dep + timedelta(days=1)


def blocked_ip(ip: str, now: float | None = None) -> bool:
    now = now or _time.monotonic()
    hits = [t for t in _FAILS.get(ip, []) if now - t < FAIL_WINDOW]
    _FAILS[ip] = hits
    return len(hits) >= FAIL_LIMIT


def note_fail(ip: str, now: float | None = None) -> None:
    _FAILS.setdefault(ip, []).append(now or _time.monotonic())


def _p(text: str) -> str:
    """Absätze/Zeilenumbrüche, HTML-sicher; Links klickbar."""
    esc = html.escape(text or "")
    esc = re.sub(r"(https?://[^\s<]+)", r'<a href="\1" rel="noopener noreferrer">\1</a>', esc)
    return "".join(f"<p>{part.replace(chr(10), '<br>')}</p>" for part in esc.split("\n\n") if part.strip())


def render(rec: dict[str, Any], apt_name: str, content: dict[str, str], door: dict[str, Any] | None, now: datetime,
           checkin: str, checkout: str) -> str:
    """HTML-Seite der Gästemappe (Deutsch, Englisch wenn die Buchungssprache nicht Deutsch ist)."""
    en = not str(rec.get("sprache") or "de").casefold().startswith("de")
    L = (lambda de, e: e if en else de)  # noqa: E731
    pick = lambda k: (content.get(f"{k}_en") or content.get(k) or "") if en else (content.get(k) or "")  # noqa: E731
    fmt = lambda d: date.fromisoformat(d).strftime("%d/%m/%Y" if en else "%d.%m.%Y")  # noqa: E731
    sec = []
    sec.append(f"<h2>{L('Aufenthalt', 'Your stay')}</h2><p>{L('Anreise', 'Arrival')}: <b>{fmt(rec['anreise'])}</b> "
               f"{L('ab', 'from')} {html.escape(checkin)}<br>{L('Abreise', 'Departure')}: <b>{fmt(rec['abreise'])}</b> "
               f"{L('bis', 'until')} {html.escape(checkout)}</p>")
    if door and door.get("code") and door.get("status") not in ("geloescht", "fehlt"):
        von, bis = datetime.fromisoformat(door["von"]), datetime.fromisoformat(door["bis"])
        if von <= now < bis:
            sec.append(f"<h2>🔑 {L('Türcode', 'Door code')}</h2><p class='code'>{html.escape(door['code'])}</p>"
                       f"<p class='mut'>{L('Gültig bis', 'Valid until')} {dt_util.as_local(bis).strftime('%d.%m. %H:%M')}</p>")
        elif now < von:
            sec.append(f"<h2>🔑 {L('Türcode', 'Door code')}</h2><p class='mut'>{L('Erscheint hier ab', 'Shown here from')} "
                       f"{dt_util.as_local(von).strftime('%d.%m. %H:%M')}</p>")
    if pick("anreise"):
        sec.append(f"<h2>{L('Anreise', 'Getting here')}</h2>{_p(pick('anreise'))}")
    if content.get("wlan_name"):
        pw = f"<br>{L('Passwort', 'Password')}: <b>{html.escape(content.get('wlan_passwort') or '')}</b>" if content.get("wlan_passwort") else ""
        sec.append(f"<h2>📶 WLAN / Wi-Fi</h2><p>{L('Netz', 'Network')}: <b>{html.escape(content['wlan_name'])}</b>{pw}</p>")
    if pick("hausregeln"):
        sec.append(f"<h2>{L('Hausregeln', 'House rules')}</h2>{_p(pick('hausregeln'))}")
    if pick("tipps"):
        sec.append(f"<h2>{L('Tipps', 'Tips')}</h2>{_p(pick('tipps'))}")
    hello = html.escape(rec.get("vorname") or "")
    return f"""<!doctype html><html lang="{'en' if en else 'de'}"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow">
<title>{html.escape(apt_name)}</title><style>
body{{font:16px/1.5 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;margin:0;background:#f4f6f5;color:#1d2b25}}
main{{max-width:640px;margin:0 auto;padding:20px}} h1{{font-size:1.5rem;margin:.2em 0 .6em}} h2{{font-size:1.1rem;margin:1.4em 0 .3em}}
section{{background:#fff;border-radius:14px;padding:4px 18px 14px;margin:12px 0;box-shadow:0 1px 3px rgba(0,0,0,.06)}}
.code{{font-size:2rem;letter-spacing:.2em;font-weight:700}} .mut{{color:#5e6f68;font-size:.9rem}} a{{color:#2f6b55}}
@media (prefers-color-scheme:dark){{body{{background:#121815;color:#e6ece9}} section{{background:#1c2420}} .mut{{color:#9aaba3}} a{{color:#8fd0b5}}}}
</style></head><body><main><h1>{html.escape(apt_name)}</h1>
<p>{L('Hallo', 'Hello')} {hello}, {L('willkommen! Hier findet ihr alles für euren Aufenthalt.', 'welcome! Here is everything for your stay.')}</p>
{''.join(f'<section>{s}</section>' for s in sec)}</main></body></html>"""


class GuestGuide:
    """Links je Buchung, automatischer Versand, Seite."""

    def __init__(self, hass: HomeAssistant, coordinator: Any) -> None:
        self.hass = hass
        self.c = coordinator
        self.store: Store = Store(hass, 1, f"{DOMAIN}_gaestemappe_{coordinator.config_entry.entry_id}")
        self.links: dict[str, dict[str, Any]] = {}  # {buchung_id: {"token", "erstellt", "gesendet"}}
        self._unsubs: list[Callable[[], None]] = []

    @property
    def opts(self) -> dict[str, Any]:
        return dict(self.c.config_entry.options)

    @property
    def enabled(self) -> bool:
        return bool(self.opts.get(CONF_GUIDE_ENABLED))

    @property
    def send_days(self) -> int:
        return int(self.opts.get(CONF_GUIDE_SEND_DAYS, DEFAULT_SEND_DAYS))

    async def async_setup(self) -> None:
        self.links = dict((await self.store.async_load() or {}).get("links") or {})
        if self.enabled:
            self._unsubs.append(async_track_time_interval(self.hass, self._tick, TICK))

    async def async_unload(self) -> None:
        for u in self._unsubs:
            u()
        self._unsubs.clear()

    async def _save(self) -> None:
        await self.store.async_save({"links": self.links})

    def base_url(self) -> str | None:
        try:
            return get_url(self.hass, allow_internal=False, prefer_external=True)
        except NoURLAvailableError:
            return None

    def _record(self, booking_id: Any) -> dict[str, Any] | None:
        return next((r for r in self.c.records_all() if r["id"] == int(booking_id)), None)

    def token_for(self, booking_id: int, create: bool = True) -> str | None:
        cur = self.links.get(str(booking_id))
        if cur:
            return cur["token"]
        if not create:
            return None
        tok = secrets.token_urlsafe(24)
        self.links[str(booking_id)] = {"token": tok, "erstellt": dt_util.now().isoformat(timespec="seconds"), "gesendet": None}
        return tok

    def link_for(self, booking_id: int, create: bool = True) -> str | None:
        base = self.base_url()
        tok = self.token_for(booking_id, create)
        return f"{base.rstrip('/')}{URL_PATH.format(token=tok)}" if base and tok else None

    def info(self, booking_id: int) -> dict[str, Any]:
        r = self._record(booking_id)
        if r is None:
            raise KeyError(booking_id)
        out: dict[str, Any] = {"aktiv": self.enabled, "externe_url": bool(self.base_url())}
        if not self.enabled or r.get("blockiert") or r.get("storniert"):
            return {**out, "link": None}
        link = self.link_for(booking_id)
        frm, until = valid_range(r, self.send_days)
        return {**out, "link": link, "gueltig_ab": frm.isoformat(), "gueltig_bis": until.isoformat(),
                "gesendet": (self.links.get(str(booking_id)) or {}).get("gesendet"),
                "senden_ab": (date.fromisoformat(r["anreise"]) - timedelta(days=self.send_days)).isoformat() if self.send_days else None}

    async def ensure_saved(self) -> None:
        await self._save()

    def resolve(self, token: str, now: datetime) -> tuple[dict[str, Any], str] | None:
        """Buchung zu einem Token, wenn gültig (Zeitraum, nicht storniert) – sonst None."""
        bid = next((b for b, v in self.links.items() if secrets.compare_digest(v.get("token", ""), token)), None)
        if bid is None:
            return None
        r = self._record(bid)
        if r is None or r.get("storniert") or r.get("blockiert"):
            return None
        frm, until = valid_range(r, self.send_days)
        if not frm <= now.date() <= until:
            return None
        content = dict((self.opts.get(CONF_GUIDE_CONTENT) or {}).get(str(r["wohnung_id"])) or {})
        apt = ((self.c.data.apartments.get(r["wohnung_id"]) if self.c.data else None) or {}).get("name") or ""
        doors = getattr(self.c, "doorcodes", None)
        door = doors.for_booking(r["id"]) if doors and doors.enabled else None
        ci = str(r.get("check_in") or self.c.default_checkin.strftime("%H:%M"))[:5]
        co = str(r.get("check_out") or self.c.default_checkout.strftime("%H:%M"))[:5]
        return r, render(r, apt, content, door, now, ci, co)

    # --- Automatischer Versand ------------------------------------------------
    async def _tick(self, _now: Any = None) -> None:
        await self.async_send_due(dt_util.now())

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
            en = not str(r.get("sprache") or "de").casefold().startswith("de")
            tpl = (self.opts.get(CONF_GUIDE_MESSAGE_EN) or DEFAULT_MESSAGE_EN) if en else (self.opts.get(CONF_GUIDE_MESSAGE) or DEFAULT_MESSAGE)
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


class GuestGuideView(HomeAssistantView):
    """Öffentliche Seite der Gästemappe (ohne Anmeldung, nur mit gültigem Token)."""

    url = URL_PATH
    name = "api:smoobu:gaestemappe"
    requires_auth = False

    def __init__(self, hass: HomeAssistant) -> None:
        self.hass = hass

    async def get(self, request: web.Request, token: str) -> web.Response:
        ip = request.remote or "?"
        headers = {"X-Robots-Tag": "noindex, nofollow", "Cache-Control": "no-store", "Referrer-Policy": "no-referrer",
                   "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; img-src 'self'"}
        if blocked_ip(ip):
            return web.Response(status=429, text="Too many requests", headers=headers)
        now = dt_util.now()
        if len(token) >= 20:
            for entry in self.hass.config_entries.async_entries(DOMAIN):
                guide = getattr(getattr(entry, "runtime_data", None), "guide", None)
                found = guide.resolve(token, now) if guide and guide.enabled else None
                if found:
                    return web.Response(text=found[1], content_type="text/html", charset="utf-8", headers=headers)
        note_fail(ip)
        return web.Response(status=404, text="Not found", headers=headers)
