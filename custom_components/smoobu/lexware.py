"""Lexware Office – optionales Modul (BETA, ab v1.20.0, Wunsch Betreiber 22.11.2026, Roadmap #22).

Aktiv nur mit Schalter `lexware_enabled` UND API-Key (Public API ab Tarif XL) oder Testmodus.

Funktionen
- Rechnungsentwurf per Button in den Buchungsdetails nach dem Regelwerk (lexware_regeln.py), mit Vorschau,
  Kontaktsuche (lexware_kontakt.py) und Bestätigung. Lexware bekommt immer nur einen Entwurf.
- Zahlungsstand je Buchung (lexware_zahlung.py): Abgleich per Webhook (Event-Subscription
  `invoice.status.changed`, `payment.changed`) und stündlichem Abruf offener Rechnungen.
  Der Webhook dient nur als Anstoß: HA liest danach immer selbst bei Lexware nach und vertraut dem
  Inhalt des Aufrufs nicht (die RSA-Signatur von Lexware wird deshalb nicht benötigt).
- Haken „bezahlt“/„Anzahlung“ in Smoobu je nach Einstellung „Bedeutung bezahlt“ (nur Lexware → Smoobu).
- Aufgaben für „Wartet auf dich“ (Kategorie „Rechnungen“) und Pushes (Push-Art „lexware“).

Speicher: Store `smoobu_lexware_<entry_id>` {"rechnungen": {Buchungs-ID: {...}}, "aktiv_seit", "artikel", "webhook"}.
"""

from __future__ import annotations

import asyncio
import logging
from datetime import date, datetime, timedelta
from typing import Any, Callable

from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers.aiohttp_client import async_get_clientsession
from homeassistant.helpers.event import async_track_time_interval
from homeassistant.helpers.storage import Store
from homeassistant.util import dt as dt_util

from . import lexware_abgleich as abgleich
from . import lexware_stats
from . import lexware_kontakt as kontakt
from . import lexware_regeln as regeln
from . import lexware_zahlung as zahlung
from .const import DOMAIN
from .lexware_client import LexwareClient, LexwareError, MockLexware, deeplink
from .models import is_blocked

_LOGGER = logging.getLogger(__name__)

CONF_LEX_ENABLED = "lexware_enabled"
CONF_LEX_KEY = "lexware_api_key"
CONF_LEX_MOCK = "lexware_mock"
CONF_LEX_RULES = "lexware_rules"                  # {"direkt": [...], "portal": [...]}
CONF_LEX_TAX_COMPANY = "lexware_tax_company"      # net | gross
CONF_LEX_TAX_PRIVATE = "lexware_tax_private"
CONF_LEX_INVOICE_DATE = "lexware_invoice_date"    # erstellung | anreise
CONF_LEX_PAYMENT_TEXT = "lexware_payment_text"    # {"direkt": "...", "portal": "..."}
CONF_LEX_DEPOSIT_PCT = "lexware_deposit_pct"
CONF_LEX_DEPOSIT_DAYS = "lexware_deposit_days"
CONF_LEX_DRAFT_DAYS = "lexware_draft_days"
CONF_LEX_MISSING_DAYS = "lexware_missing_days"    # „Rechnung fehlt“ ab n Tagen vor Anreise
CONF_LEX_SEARCH = "lexware_contact_search"        # name | email | beide
CONF_LEX_COUNTRY = "lexware_default_country"
CONF_LEX_WEBHOOK = "lexware_webhook"
CONF_LEX_SYNC = "lexware_sync_smoobu"             # Haken in Smoobu schreiben (gemäß Bedeutung)
CONF_PAID_MEANING = "paid_meaning"                # {"direkt": ..., "portal": ...} – gilt auch ohne Lexware

DEFAULTS: dict[str, Any] = {
    CONF_LEX_ENABLED: False, CONF_LEX_MOCK: False, CONF_LEX_TAX_COMPANY: "net", CONF_LEX_TAX_PRIVATE: "gross",
    CONF_LEX_INVOICE_DATE: "erstellung", CONF_LEX_DEPOSIT_PCT: 50.0, CONF_LEX_DEPOSIT_DAYS: 7, CONF_LEX_DRAFT_DAYS: 2,
    CONF_LEX_MISSING_DAYS: 14, CONF_LEX_SEARCH: "name", CONF_LEX_COUNTRY: "DE", CONF_LEX_WEBHOOK: True, CONF_LEX_SYNC: True,
}
POLL_EVERY = timedelta(hours=1)
WEBHOOK_EVENTS = ("invoice.created", "invoice.status.changed", "payment.changed")  # created: v1.22.0b1 (#27)
BACK_DAYS = 60   # „Rechnung fehlt“ höchstens so weit zurück (Abreise)
DISCOVER_DAYS = 400  # v1.22.0b4: Belege aus Lexware auch für ältere Buchungen zuordnen (Statistik), Abreise bis so weit zurück
KEEP_DAYS = 400


def opt(o: dict[str, Any], key: str) -> Any:
    return o.get(key, DEFAULTS.get(key))


def paid_meaning(o: dict[str, Any], group: str) -> str:
    on = bool(opt(o, CONF_LEX_ENABLED)) and (bool(o.get(CONF_LEX_KEY)) or bool(opt(o, CONF_LEX_MOCK)))
    return zahlung.effective_meaning((o.get(CONF_PAID_MEANING) or {}).get(group), group, on)


class LexwareModule:
    """Lexware-Anbindung eines Smoobu-Kontos."""

    def __init__(self, hass: HomeAssistant, coordinator: Any) -> None:
        self.hass = hass
        self.c = coordinator
        self.store: Store = Store(hass, 1, f"{DOMAIN}_lexware_{coordinator.config_entry.entry_id}")
        self.data: dict[str, Any] = {"rechnungen": {}, "aktiv_seit": None, "artikel": [], "webhook": {}, "details": {}}
        self._stats_cache: dict[str, tuple[Any, list[dict[str, Any]]]] = {}
        self._details_task: Any = None
        self.client: Any = None
        self.status: dict[str, Any] = {"verbunden": None, "fehler": None, "stand": None}
        self._unsubs: list[Callable[[], None]] = []
        self._lock = asyncio.Lock()
        self._loaded = False
        self._mock: MockLexware | None = None

    # --- Grundlagen -------------------------------------------------------
    @property
    def opts(self) -> dict[str, Any]:
        return dict(self.c.config_entry.options)

    @property
    def enabled(self) -> bool:
        o = self.opts
        return bool(opt(o, CONF_LEX_ENABLED)) and (bool(o.get(CONF_LEX_KEY)) or bool(opt(o, CONF_LEX_MOCK)))

    @property
    def mock(self) -> bool:
        return bool(opt(self.opts, CONF_LEX_MOCK))

    def _make_client(self) -> Any:
        if self.mock:
            # Testmodus: ein Beispiel-Lexware je Konto, bleibt bis zum Neustart erhalten
            self._mock = self._mock or MockLexware()
            return self._mock
        return LexwareClient(async_get_clientsession(self.hass), str(self.opts.get(CONF_LEX_KEY) or ""))

    async def async_setup(self) -> None:
        stored = await self.store.async_load() or {}
        self.data.update({k: stored.get(k, v) for k, v in self.data.items()})
        self._loaded = True
        if not self.enabled:
            return
        self.client = self._make_client()
        if not self.data.get("aktiv_seit"):
            self.data["aktiv_seit"] = dt_util.now().date().isoformat()
            await self._save()
        self._unsubs.append(async_track_time_interval(self.hass, self._tick, POLL_EVERY))
        self.hass.async_create_task(self._start())

    async def _start(self) -> None:
        await self.refresh_articles()
        await self.async_poll()
        if opt(self.opts, CONF_LEX_WEBHOOK) and not self.mock:
            await self._setup_webhook()

    async def async_unload(self) -> None:
        for u in self._unsubs:
            u()
        self._unsubs.clear()
        if (wid := (self.data.get("webhook") or {}).get("id")):
            from homeassistant.components import webhook  # noqa: PLC0415

            webhook.async_unregister(self.hass, wid)
        if self._loaded:
            await self._save()

    async def _save(self) -> None:
        await self.store.async_save(self.data)

    async def _tick(self, _now: Any) -> None:
        await self.async_poll()

    def _err(self, err: Exception) -> None:
        self.status.update({"verbunden": False, "fehler": str(err), "stand": dt_util.now().isoformat()})

    async def test_connection(self) -> dict[str, Any]:
        if not self.client:
            return {"ok": False, "fehler": "Lexware ist aus oder es fehlt der API-Key"}
        try:
            p = await self.client.profile()
        except LexwareError as err:
            self._err(err)
            return {"ok": False, "fehler": err.message, "status": err.status}
        self.status.update({"verbunden": True, "fehler": None, "stand": dt_util.now().isoformat()})
        return {"ok": True, "firma": (p or {}).get("companyName"), "testmodus": self.mock}

    async def refresh_articles(self) -> list[dict[str, Any]]:
        if not self.client:
            return self.data.get("artikel") or []
        try:
            arts = await self.client.articles()
        except LexwareError as err:
            self._err(err)
            _LOGGER.warning("Lexware: Artikel konnten nicht geladen werden: %s", err)
            return self.data.get("artikel") or []
        self.data["artikel"] = [a for a in arts if not a.get("archived")]
        self.status.update({"verbunden": True, "fehler": None, "stand": dt_util.now().isoformat()})
        await self._save()
        return self.data["artikel"]

    @property
    def articles(self) -> dict[str, dict[str, Any]]:
        return {a["id"]: a for a in self.data.get("artikel") or [] if a.get("id")}

    def articles_choice(self) -> list[dict[str, Any]]:
        """Auswahl für die Einstellungskarte (Bezeichnung, Einheit, Preis, Steuersatz)."""
        out = []
        for a in self.data.get("artikel") or []:
            i = regeln.article_info(a)
            out.append({"id": i["id"], "name": i["name"], "einheit": i["einheit"], "brutto": i["brutto"], "steuersatz": i["steuersatz"]})
        return sorted(out, key=lambda x: x["name"].casefold())

    # --- Buchungen --------------------------------------------------------
    def _booking(self, booking_id: int) -> dict[str, Any] | None:
        data = self.c.data
        for items in (data.bookings.values() if data else []):
            for b in items:
                if b.get("id") == booking_id:
                    return b
        return None

    async def _booking_raw(self, booking_id: int) -> dict[str, Any]:
        b = self._booking(booking_id)
        if b:
            return b
        try:
            return await self.c.client.get_reservation(booking_id)
        except Exception as err:  # noqa: BLE001 – Smoobu-Fehler als ValueError weiterreichen
            raise ValueError(f"Buchung {booking_id} nicht gefunden: {err}") from err

    def _group(self, booking: dict[str, Any]) -> str:
        return "direkt" if self.c.costs(booking).get("kanal_gruppe") == "Direkt" else "portal"

    def _record(self, booking_id: int) -> dict[str, Any] | None:
        for r in self.c.records_all():
            if r.get("id") == booking_id:
                return r
        return None

    # --- Vorschau und Erstellen ------------------------------------------
    async def preview(self, booking_id: int, overrides: dict[str, Any] | None = None) -> dict[str, Any]:
        if not self.enabled or not self.client:
            raise ValueError("Lexware ist aus")
        ov = dict(overrides or {})
        b = await self._booking_raw(booking_id)
        if is_blocked(b):
            raise ValueError("Sperrzeiten bekommen keine Rechnung")
        o = self.opts
        if not self.articles:
            await self.refresh_articles()
        ov.setdefault("gruppe", self._group(b))
        company = str(ov.get("firma") or "").strip()
        total = float(b.get("price") or 0)
        deposit = zahlung.soll_anzahlung(total, float(b.get("prepayment") or 0), float(opt(o, CONF_LEX_DEPOSIT_PCT)))
        out = regeln.build(
            b, o.get(CONF_LEX_RULES) or {}, self.articles, today=dt_util.now().date(), portal_channels=[],
            company=bool(company), tax_company=opt(o, CONF_LEX_TAX_COMPANY), tax_private=opt(o, CONF_LEX_TAX_PRIVATE),
            invoice_date=opt(o, CONF_LEX_INVOICE_DATE), payment_text=o.get(CONF_LEX_PAYMENT_TEXT), deposit=deposit,
            overrides=ov, tz_suffix=dt_util.now().strftime("%z")[:3] + ":" + dt_util.now().strftime("%z")[3:],
        )
        g, addr = await self._guest_data(b)
        out["gast"] = {k: g[k] for k in ("vorname", "nachname", "name", "strasse", "plz", "ort", "land")}
        out["adresse_quelle"] = addr.get("quelle")  # v1.22.0b1: eigene | smoobu | None
        if not addr.get("vollstaendig"):
            out["warnungen"] = sorted({*out.get("warnungen", []), "adresse_fehlt"})
        out["anrede"] = ov.get("anrede") or ""
        out["kontakt"] = await self._contact_candidates(g, company)
        if ov.get("ist_firma") and not company:  # Firma gewählt, aber ohne Namen (Pflicht, Entscheidung Betreiber 27.11.2026)
            out["fehler"] = sorted({*out["fehler"], "firmenname_fehlt"})
        out["vorhanden"] = self.data["rechnungen"].get(str(booking_id))
        out["soll_anzahlung"] = deposit
        out["testmodus"] = self.mock
        # v1.23.0b3: Artikel zum Hinzufügen (Vorschau „＋ Position“)
        out["artikel_liste"] = sorted(({"id": a["id"], "name": a["name"], "brutto": a["brutto"], "einheit": a["einheit"]}
                                       for a in (regeln.article_info(x) for x in self.articles.values()) if a.get("id")),
                                      key=lambda a: a["name"].lower())
        out.pop("payload", None)
        return out

    async def _guest_data(self, b: dict[str, Any]) -> tuple[dict[str, str], dict[str, Any]]:
        """Gastdaten für Kontakt/Rechnung. v1.22.0b1 (#26): Anschrift aus dem Smoobu-Gast bzw. der in den
        Buchungsdetails eingetragenen – die Buchung selbst enthält keine."""
        g = kontakt.guest(b)
        ad = getattr(self.c, "addresses", None)
        if ad is None:
            return g, {"quelle": None, "vollstaendig": bool(g["strasse"] and g["ort"])}
        info = await ad.async_for_booking(b)
        if info.get("quelle"):
            g.update({k: info["adresse"].get(k, "") for k in ("strasse", "plz", "ort", "land")})
        return g, info

    async def _contact_candidates(self, g: dict[str, str], company: str) -> dict[str, Any]:
        mode = opt(self.opts, CONF_LEX_SEARCH)
        name = company or g["name"]
        if len(name) < 3 and mode == "name":
            return {"modus": "neu", "treffer": []}
        try:
            found = await self.client.contacts(name=name if mode in ("name", "beide") and len(name) >= 3 else None,
                                               email=g["email"] if mode in ("email", "beide") and g["email"] else None)
        except LexwareError as err:
            return {"modus": "fehler", "treffer": [], "fehler": err.message}
        hits = kontakt.matches(found, name=name, email=g["email"], mode=mode, company=bool(company))
        return {"modus": "vorhanden" if len(hits) == 1 else ("auswahl" if hits else "neu"),
                "treffer": [kontakt.summary(c) for c in hits[:10]]}

    async def create(self, booking_id: int, overrides: dict[str, Any] | None = None, contact_id: str | None = None) -> dict[str, Any]:
        """Rechnungsentwurf in Lexware anlegen. Fehler als ValueError (Text für die Karte)."""
        async with self._lock:
            key = str(booking_id)
            old = self.data["rechnungen"].get(key)
            if old and old.get("status") != "voided" and not (overrides or {}).get("neu"):
                raise ValueError("Für diese Buchung gibt es schon eine Rechnung")
            ov = dict(overrides or {})
            b = await self._booking_raw(booking_id)
            ov.setdefault("gruppe", self._group(b))
            company = str(ov.get("firma") or "").strip()
            if ov.get("ist_firma") and not company:
                raise ValueError("Firmenname fehlt")
            o = self.opts
            total = float(b.get("price") or 0)
            deposit = zahlung.soll_anzahlung(total, float(b.get("prepayment") or 0), float(opt(o, CONF_LEX_DEPOSIT_PCT)))
            now = dt_util.now()
            out = regeln.build(
                b, o.get(CONF_LEX_RULES) or {}, self.articles, today=now.date(), portal_channels=[], company=bool(company),
                tax_company=opt(o, CONF_LEX_TAX_COMPANY), tax_private=opt(o, CONF_LEX_TAX_PRIVATE),
                invoice_date=opt(o, CONF_LEX_INVOICE_DATE), payment_text=o.get(CONF_LEX_PAYMENT_TEXT), deposit=deposit,
                overrides=ov, tz_suffix=now.strftime("%z")[:3] + ":" + now.strftime("%z")[3:],
            )
            if out["fehler"]:
                raise ValueError("Rechnung nicht möglich: " + ", ".join(out["fehler"]))
            g, _addr = await self._guest_data(b)
            salutation = str(ov.get("anrede") or "")
            try:
                cid, note, linkable = await self._ensure_contact(g, company, contact_id, salutation)
                address = kontakt.invoice_address(cid if linkable else None, None, g, company=bool(company), salutation=salutation,
                                                  company_name=company, default_country=str(opt(self.opts, CONF_LEX_COUNTRY)))
                payload = {**out["payload"], "address": address}
                res = await self.client.create_invoice_draft(payload)
            except LexwareError as err:
                self._err(err)
                raise ValueError(f"Lexware: {err.message}") from err
            iid = res["id"]
            if self.mock:
                self._mock.invoices_data[iid]["_total"] = out["summen"]["brutto"]  # type: ignore[union-attr]
            self.data["rechnungen"][key] = {
                "rechnung_id": iid, "status": "draft", "erstellt": now.date().isoformat(), "summe": out["summen"]["brutto"],
                "faellig": out["faellig"], "gruppe": out["gruppe"], "kontakt_id": cid, "firma": company or None,
                "netto": out["summen"]["netto"],  # v1.20.0: für die Umsatzsteuer-Auswertung (ust.py)
                "nummer": None, "gemeldet": [],
            }
            await self._save()
            self.c.async_update_listeners()
            return {"id": iid, "link": deeplink("invoices", iid, "edit"), "hinweis": note, "summe": out["summen"]["brutto"]}

    async def _ensure_contact(self, g: dict[str, str], company: str, contact_id: str | None,
                              salutation: str) -> tuple[str, str | None, bool]:
        """Kontakt-ID für die Rechnung; legt bei Bedarf an, ergänzt eine fehlende Rechnungsadresse bzw. trägt
        den Gast als Ansprechpartner nach. Drittes Feld: Kontakt auf der Rechnung verknüpfbar (Lexware verlangt
        genau eine Rechnungsadresse am Kontakt, Issue #25) – sonst steht die Anschrift direkt auf der Rechnung."""
        country = str(opt(self.opts, CONF_LEX_COUNTRY))
        if not contact_id:
            cand = await self._contact_candidates(g, company)
            if cand["modus"] == "auswahl":
                raise ValueError("Mehrere passende Kontakte – bitte in der Vorschau auswählen")
            if cand["modus"] == "vorhanden":
                contact_id = cand["treffer"][0]["id"]
        if not contact_id:
            res = await self.client.create_contact(kontakt.new_contact(g, company=company, salutation=salutation,
                                                                       default_country=country))
            return res["id"], None, True
        c = await self.client.contact(contact_id)
        notes: list[str] = []
        linkable = kontakt.billing_count(c) == 1
        upd = kontakt.with_billing_address(c, g, country)
        if upd is not None:
            try:
                res = await self.client.update_contact(contact_id, upd)
                c = {**c, **upd, "version": res.get("version", c.get("version"))}
                linkable = True
            except LexwareError as err:
                _LOGGER.debug("Lexware: Rechnungsadresse nicht ergänzt: %s", err.message)
        # v1.23.0b2: fehlende E-Mail aus Smoobu im Gastkontakt ergänzen (nicht bei Firmenkontakten)
        upd = kontakt.with_email(c, g, company)
        if upd is not None:
            try:
                res = await self.client.update_contact(contact_id, upd)
                c = {**c, **upd, "version": res.get("version", c.get("version"))}
            except LexwareError as err:
                _LOGGER.debug("Lexware: E-Mail nicht ergänzt: %s", err.message)
        if not linkable:
            notes.append("Kontakt hat keine eindeutige Rechnungsadresse – Anschrift steht direkt auf der Rechnung")
        if company:
            upd = kontakt.with_contact_person(c, g, salutation)
            if upd is None and kontakt.multi_entries(c):
                notes.append("Ansprechpartner nicht im Kontakt ergänzt (Lexware erlaubt keine Änderung) – steht nur auf der Rechnung")
            elif upd is not None:
                try:
                    await self.client.update_contact(contact_id, upd)
                except LexwareError as err:
                    notes.append(f"Ansprechpartner nicht ergänzt: {err.message} – steht nur auf der Rechnung")
        return contact_id, " · ".join(notes) or None, linkable

    # --- Zahlungsstand ----------------------------------------------------
    async def async_poll(self, only: str | None = None) -> None:
        """Rechnungsstand und Zahlungen offener Rechnungen nachlesen (ohne bezahlte/stornierte, außer `only`)."""
        if not self.enabled or not self.client:
            return
        changed = False
        today = dt_util.now().date()
        if not only:
            changed = await self.async_discover(today) or changed
        for key, rec in list(self.data["rechnungen"].items()):
            ab_ids = {a.get("id") for a in rec.get("abschlaege") or []}
            if only and rec.get("rechnung_id") != only and key != only and only not in ab_ids:
                continue
            if not only and rec.get("status") in ("voided",) or (not only and rec.get("bezahlt_seit")
                                                                   and rec["bezahlt_seit"] < (today - timedelta(days=3)).isoformat()):
                continue
            kind = rec.get("typ") or "invoice"
            try:
                inv = await self.client.invoice(rec["rechnung_id"], kind)
                pay = await self.client.payments(rec["rechnung_id"]) if inv.get("voucherStatus") != "draft" else None
                deps = [await self._downpayment(a) for a in rec.get("abschlaege") or []]
                more = [await self._downpayment(a) for a in rec.get("weitere") or []]
            except LexwareError as err:
                if err.status == 404:  # in Lexware gelöscht (nur Entwürfe lassen sich löschen)
                    self.data["rechnungen"].pop(key, None)
                    changed = True
                    continue
                self._err(err)
                return
            before = (rec.get("status"), rec.get("offen"))
            rec["status"] = str(inv.get("voucherStatus") or rec.get("status"))
            rec["nummer"] = inv.get("voucherNumber") or rec.get("nummer")
            gross = ((inv.get("totalPrice") or {}).get("totalGrossAmount"))
            if gross is not None:
                rec["summe"] = float(gross)
            net = ((inv.get("totalPrice") or {}).get("totalNetAmount"))
            if net is not None:
                rec["netto"] = float(net)
            if pay is not None:
                rec["offen"] = round(float(pay.get("openAmount") or 0), 2)
                rec["zahlung_status"] = pay.get("voucherStatus")
                rec["zahlungen"] = [{"betrag": p.get("amount"), "datum": str(p.get("postingDate") or "")[:10], "art": p.get("paymentItemType")}
                                    for p in pay.get("paymentItems") or []]
            # v1.22.0b2: Abschläge (Abschlagsrechnungen) – Stand je Beleg; Gesamtbetrag = Buchung
            if deps:
                rec["abschlaege"] = deps
            if more:
                rec["weitere"] = more
            total = float((self._record(int(key)) or {}).get("brutto") or 0)
            if kind == "downpaymentinvoice":
                # Nur Abschlag(e), noch keine Schlussrechnung: offen = Buchung − bezahlte Abschläge
                paid = sum(a["summe"] - a["offen"] for a in [self._dep_view(rec, inv, pay), *deps] if a)
                rec["nur_abschlag"] = True
                if total:
                    rec["summe"], rec["netto"] = total, None
                    rec["offen"] = round(max(total - paid, 0), 2)
                    rec["zahlung_status"] = "paid" if rec["offen"] <= 0.005 else "open"
            else:
                rec.pop("nur_abschlag", None)
                if deps and total:
                    rec["summe"] = max(float(rec.get("summe") or 0), total)  # Schlussrechnung: Abschläge sind abgezogen
            if rec.get("zahlung_status") in ("paid", "paidoff") and not rec.get("bezahlt_seit"):
                rec["bezahlt_seit"] = today.isoformat()
            if (rec.get("status"), rec.get("offen")) != before:
                changed = True
                await self._after_change(int(key), rec, before)
        await self.async_check(today)
        if (self.data.get("abgleich") or {}).get("stand") != today.isoformat():
            try:  # v1.24.0: einmal am Tag den Abgleich auffrischen (2 Abrufe, zwischengespeichert)
                await self.stats(date(today.year, 1, 1), today)
            except ValueError as err:
                _LOGGER.debug("Lexware-Abgleich: %s", err)
        self.status.update({"verbunden": True, "fehler": None, "stand": dt_util.now().isoformat()})
        if changed:
            await self._save()
            self.c.async_update_listeners()

    @staticmethod
    def _dep_view(rec: dict[str, Any], inv: dict[str, Any], pay: dict[str, Any] | None) -> dict[str, Any] | None:
        """Hauptbeleg = Abschlagsrechnung → als Abschlag mitzählen."""
        if (rec.get("typ") or "invoice") != "downpaymentinvoice":
            return None
        total = float(((inv.get("totalPrice") or {}).get("totalGrossAmount")) or 0)
        st = (pay or {}).get("voucherStatus") or inv.get("voucherStatus")
        open_ = 0.0 if st in ("paid", "paidoff") else float((pay or {}).get("openAmount", total) or 0)
        return {"summe": total, "offen": open_}

    async def _downpayment(self, a: dict[str, Any]) -> dict[str, Any]:
        """Stand einer zusätzlichen Abschlagsrechnung (v1.22.0b2)."""
        inv = await self.client.invoice(a["id"], a.get("typ") or "downpaymentinvoice")
        pay = await self.client.payments(a["id"]) if inv.get("voucherStatus") != "draft" else None
        total = float(((inv.get("totalPrice") or {}).get("totalGrossAmount")) or a.get("summe") or 0)
        st = str((pay or {}).get("voucherStatus") or inv.get("voucherStatus") or "")
        return {"id": a["id"], "nummer": inv.get("voucherNumber") or a.get("nummer"), "summe": total, "status": st,
                "offen": 0.0 if st in ("paid", "paidoff", "voided") else round(float((pay or {}).get("openAmount", total) or 0), 2),
                "datum": str(inv.get("voucherDate") or a.get("datum") or "")[:10], "typ": a.get("typ") or "downpaymentinvoice"}

    # --- In Lexware angelegte Rechnungen (v1.22.0b1, #27) -----------------
    def _open_records(self, today: date) -> list[dict[str, Any]]:
        """Buchungen, zu denen (weitere) Belege in Lexware stehen könnten – auch mit Rechnung (Abschläge)."""
        since = today - timedelta(days=DISCOVER_DAYS)
        # v1.22.0b3 (Hinweis Betreiber): stornierte Buchungen mit Preis = Stornogebühr → auch dafür gibt es Rechnungen
        return [r for r in self.c.records_all()
                if (not r.get("storniert") or float(r.get("brutto") or 0) > 0) and not r.get("blockiert") and r.get("anreise")
                and r.get("abreise", "") >= since.isoformat()
                and (self.data["rechnungen"].get(str(r["id"])) or {}).get("zuordnung") != "von_hand"
                and (self.data["rechnungen"].get(str(r["id"])) or {}).get("status") != "voided"]

    async def _vouchers(self, today: date, records: list[dict[str, Any]] | None = None) -> list[dict[str, Any]]:
        """Belegliste ab dem ältesten Buchungseingang der betrachteten Buchungen (Abschläge entstehen oft früh)."""
        since = today - timedelta(days=DISCOVER_DAYS)
        for r in records or []:
            d = str(r.get("erstellt") or r.get("anreise") or "")[:10]
            if d and d < since.isoformat():
                since = date.fromisoformat(d) - timedelta(days=abgleich.BEFORE_DAYS)
        since = max(since, today - timedelta(days=730))
        inv = await self.client.vouchers(since=since)
        try:  # v1.22.0b5: Gutschriften (eigene Statusliste bei Lexware)
            cn = await self.client.vouchers(since=since, statuses="draft,open,paidoff,voided", kinds="creditnote")
        except LexwareError as err:
            _LOGGER.debug("Lexware: Gutschriften nicht abrufbar: %s", err.message)
            cn = []
        return [*inv, *cn]

    def _known_contacts(self, record: dict[str, Any]) -> set[str]:
        """Lexware-Kontakte, die bei früheren Buchungen desselben Gastes verwendet wurden (Stammgast)."""
        from .analytics import _guest_keys  # noqa: PLC0415

        keys = _guest_keys(record)
        if not keys:
            return set()
        by_id = {str(r["id"]): r for r in self.c.records_all()}
        out = set()
        for k, rec in self.data["rechnungen"].items():
            other = by_id.get(k)
            if k != str(record.get("id")) and rec.get("kontakt_id") and other and keys & _guest_keys(other):
                out.add(rec["kontakt_id"])
        return out

    def _linked(self) -> set[str]:
        out: set[str] = set()
        for rec in self.data["rechnungen"].values():
            out.add(rec.get("rechnung_id"))
            out |= {a.get("id") for a in rec.get("abschlaege") or []}
            out |= {a.get("id") for a in rec.get("weitere") or []}
        return out

    def _link(self, booking_id: int, v: dict[str, Any], how: str, deps: list[dict[str, Any]] | None = None) -> dict[str, Any]:
        r = self._record(booking_id) or {}
        rec = {"rechnung_id": v["id"], "typ": v.get("voucherType") or "invoice", "status": str(v.get("voucherStatus") or "open"),
               "erstellt": str(v.get("voucherDate") or "")[:10], "summe": float(v.get("totalAmount") or 0), "faellig": None,
               "gruppe": "direkt" if r.get("gruppe") == "Direkt" else "portal", "kontakt_id": v.get("contactId"),
               "firma": None, "netto": None, "nummer": v.get("voucherNumber"), "gemeldet": [], "zuordnung": how,
               "abschlaege": [self._dep_stub(d) for d in deps or []]}
        self.data["rechnungen"][str(booking_id)] = rec
        return rec

    @staticmethod
    def _dep_stub(d: dict[str, Any]) -> dict[str, Any]:
        return {"id": d["id"], "nummer": d.get("voucherNumber"), "summe": float(d.get("totalAmount") or 0),
                "offen": float(d.get("openAmount") or 0), "status": d.get("voucherStatus"), "datum": str(d.get("voucherDate") or "")[:10],
                "typ": d.get("voucherType") or "downpaymentinvoice"}

    def _other_stays(self, record: dict[str, Any]) -> list[dict[str, Any]]:
        from .analytics import _guest_keys  # noqa: PLC0415

        keys = _guest_keys(record)
        return [r for r in self.c.records_all() if r["id"] != record["id"] and not r.get("blockiert") and keys & _guest_keys(r)]

    async def async_discover(self, today: date) -> bool:
        """Belege aus Lexware eindeutig zuordnen: (Schluss-)Rechnung + Abschlagsrechnungen. True = etwas geändert."""
        todo = self._open_records(today)
        if not todo:
            return False
        try:
            vouchers = await self._vouchers(today, todo)
        except LexwareError as err:
            _LOGGER.warning("Lexware: Belegliste nicht abrufbar: %s", err.message)
            return False
        linked = self._linked()
        found = False
        for r in sorted(todo, key=lambda x: x["anreise"]):
            key = str(r["id"])
            rec = self.data["rechnungen"].get(key)
            known = self._known_contacts(r)
            final = abgleich.match(r, vouchers, linked, ("invoice",), known)
            deps = abgleich.downpayments(r, vouchers, linked, known)
            changed_here = False
            if rec is None:
                if final:
                    rec = self._link(r["id"], final, "automatisch", deps)
                    changed_here = True
                elif deps:
                    main = sorted(deps, key=lambda d: str(d.get("voucherDate") or ""))[-1]
                    rec = self._link(r["id"], main, "automatisch", [d for d in deps if d is not main])
                    changed_here = True
            else:
                if final and (rec.get("typ") or "invoice") == "downpaymentinvoice":
                    # Schlussrechnung kam nach dem Abschlag → Hauptbeleg wechseln, Abschlag bleibt sichtbar
                    old = {"id": rec["rechnung_id"], "voucherNumber": rec.get("nummer"), "totalAmount": 0,
                           "voucherStatus": rec.get("status"), "voucherDate": rec.get("erstellt"), "voucherType": "downpaymentinvoice"}
                    keep, more = rec.get("abschlaege") or [], rec.get("weitere") or []
                    rec = self._link(r["id"], final, rec.get("zuordnung") or "automatisch", deps)
                    rec["abschlaege"] = [*keep, self._dep_stub(old), *rec["abschlaege"]]
                    rec["weitere"] = more
                    changed_here = True
                elif deps:
                    rec["abschlaege"] = [*(rec.get("abschlaege") or []), *(self._dep_stub(d) for d in deps)]
                    changed_here = True
            if rec is not None:  # v1.22.0b5: weitere Rechnungen und Gutschriften zur Buchung
                more = abgleich.extras(r, vouchers, self._linked(), known, self._other_stays(r))
                if more:
                    rec["weitere"] = [*(rec.get("weitere") or []), *(self._dep_stub(v) for v in more)]
                    changed_here = True
            if changed_here:
                linked = self._linked()
                found = True
                _LOGGER.info("Lexware: Belege der Buchung %s zugeordnet", r["id"])
        return found

    async def candidates(self, booking_id: int) -> list[dict[str, Any]]:
        """Auswahl für „Rechnung aus Lexware zuordnen“: erst passende (Name), dann alle offenen im Zeitfenster."""
        if not self.enabled or not self.client:
            raise ValueError("Lexware ist aus")
        r = self._record(booking_id)
        if r is None:
            raise ValueError(f"Buchung {booking_id} nicht gefunden")
        today = dt_util.now().date()
        try:
            vouchers = await self._vouchers(today, [r])
        except LexwareError as err:
            raise ValueError(f"Lexware: {err.message}") from err
        linked = self._linked() - {(self.data["rechnungen"].get(str(booking_id)) or {}).get("rechnung_id")}
        best = abgleich.candidates(r, vouchers, linked, contacts=self._known_contacts(r))
        ids = {v["id"] for v in best}
        rest = [v for v in vouchers if v.get("id") not in linked and v.get("id") not in ids][:40]
        return [abgleich.summary(v) for v in best] + [abgleich.summary(v) for v in rest]

    async def link(self, booking_id: int, invoice_id: str | None) -> dict[str, Any]:
        """Rechnung von Hand zuordnen (invoice_id) oder Zuordnung lösen (None, Rechnung bleibt in Lexware)."""
        async with self._lock:
            key = str(booking_id)
            if invoice_id is None:
                self.data["rechnungen"].pop(key, None)
            else:
                if any(invoice_id == rec.get("rechnung_id") or invoice_id in {a.get("id") for a in rec.get("abschlaege") or []}
                   for k, rec in self.data["rechnungen"].items() if k != key):
                    raise ValueError("Diese Rechnung gehört schon zu einer anderen Buchung")
                kind = "invoice"
                try:
                    try:
                        inv = await self.client.invoice(invoice_id)
                    except LexwareError as err:
                        if err.status != 404:
                            raise
                        kind = "downpaymentinvoice"
                        inv = await self.client.invoice(invoice_id, kind)
                except LexwareError as err:
                    raise ValueError(f"Lexware: {err.message}") from err
                total = (inv.get("totalPrice") or {}).get("totalGrossAmount")
                self._link(booking_id, {"id": invoice_id, "voucherType": kind, "voucherStatus": inv.get("voucherStatus"), "voucherNumber": inv.get("voucherNumber"),
                                        "voucherDate": inv.get("voucherDate"), "totalAmount": total,
                                        "contactId": (inv.get("address") or {}).get("contactId")}, "von_hand")
            await self._save()
        if invoice_id:
            await self.async_poll(only=invoice_id)
        self.c.async_update_listeners()
        return self.evaluate(booking_id)

    # --- Statistiken (v1.22.0b3) -------------------------------------------
    STATS_TTL = timedelta(minutes=15)
    DETAILS_PER_RUN = 60

    async def _stats_vouchers(self, start: date) -> list[dict[str, Any]]:
        key = start.isoformat()
        hit = self._stats_cache.get(key)
        if hit and dt_util.now() - hit[0] < self.STATS_TTL:
            return hit[1]
        inv = await self.client.vouchers(since=start)
        cn = await self.client.vouchers(since=start, statuses="draft,open,paidoff,voided", kinds="creditnote")
        self._stats_cache = {key: (dt_util.now(), [*inv, *cn])}
        return self._stats_cache[key][1]

    async def _fill_details(self, todo: list[dict[str, Any]]) -> None:
        """Positionen/Steuer finalisierter Belege nachladen (dauerhaft zwischengespeichert, Lexware ändert sie nicht mehr)."""
        det = self.data.setdefault("details", {})
        for v in todo[: self.DETAILS_PER_RUN]:
            try:
                d = await self.client.invoice(v["id"], v.get("voucherType") or "invoice")
            except LexwareError as err:
                _LOGGER.debug("Lexware: Beleg %s nicht lesbar: %s", v.get("id"), err.message)
                continue
            det[v["id"]] = {"lineItems": [{k: li.get(k) for k in ("type", "name", "quantity", "unitPrice", "lineItemAmount")}
                                          for li in d.get("lineItems") or []],
                            "taxAmounts": d.get("taxAmounts") or [], "totalPrice": d.get("totalPrice") or {}}
        await self._save()

    async def stats(self, start: date, end: date) -> dict[str, Any]:
        if not self.enabled or not self.client:
            raise ValueError("Lexware ist aus")
        today = dt_util.now().date()
        try:
            vouchers = await self._stats_vouchers(start)
        except LexwareError as err:
            raise ValueError(f"Lexware: {err.message}") from err
        det = self.data.setdefault("details", {})
        todo = [v for v in vouchers if v.get("voucherType") in ("invoice", "creditnote") and v.get("id") not in det
                and v.get("voucherStatus") not in ("draft", "voided") and start.isoformat() <= str(v.get("voucherDate") or "")[:10] <= end.isoformat()]
        if todo and (self._details_task is None or self._details_task.done()):
            self._details_task = self.hass.async_create_task(self._fill_details(todo))
        since = date.fromisoformat(self.data["aktiv_seit"]) if self.data.get("aktiv_seit") else None
        out = lexware_stats.build(vouchers=vouchers, details=det, rechnungen=self.data["rechnungen"], records=self.c.records_all(),
                                  start=start, end=end, today=today, active_since=since)
        out["details_fehlen"] = len(todo)
        # v1.24.0: Anzahl „Rechnung ohne Buchung“ für die Aufgabe in „Wartet auf dich“ merken (laufendes Jahr)
        if start == date(today.year, 1, 1):
            ab = {"ohne_buchung": int(out.get("anzahl_ohne_buchung") or 0), "stand": today.isoformat()}
            if self.data.get("abgleich") != ab:
                self.data["abgleich"] = ab
                await self._save()
        return out

    def invoice_nets(self) -> dict[int, float]:
        """v1.20.0: Nettobetrag je Buchung aus (nicht stornierten) Lexware-Rechnungen – für ust.py."""
        if not self.enabled:
            return {}
        return {int(k): float(r["netto"]) for k, r in self.data["rechnungen"].items()
                if r.get("netto") is not None and r.get("status") != "voided"}

    def evaluate(self, booking_id: int, today: date | None = None) -> dict[str, Any]:
        rec = self.data["rechnungen"].get(str(booking_id))
        r = self._record(booking_id) or {}
        group = (rec or {}).get("gruppe") or ("direkt" if r.get("gruppe") == "Direkt" else "portal")
        pay = None
        if rec and rec.get("zahlung_status"):
            pay = {"openAmount": rec.get("offen", rec.get("summe")), "voucherStatus": rec.get("zahlung_status")}
        arrival = date.fromisoformat(r["anreise"]) if r.get("anreise") else None
        o = self.opts
        ev = zahlung.evaluate(rec, pay, group=group, total=float(r.get("brutto") or 0),
                              smoobu_prepayment=float(r.get("anzahlung") or 0), arrival=arrival,
                              today=today or dt_util.now().date(), deposit_pct=float(opt(o, CONF_LEX_DEPOSIT_PCT)),
                              deposit_days=int(opt(o, CONF_LEX_DEPOSIT_DAYS)), draft_days=int(opt(o, CONF_LEX_DRAFT_DAYS)))
        ev["gruppe"] = group
        ev["bedeutung"] = paid_meaning(o, group)
        if rec:
            ev["link"] = deeplink("invoices", rec["rechnung_id"], "edit" if rec.get("status") == "draft" else "view")
            ev["rechnung_id"] = rec["rechnung_id"]
            ev["erstellt"] = rec.get("erstellt")
            ev["firma"] = rec.get("firma")
            ev["zuordnung"] = rec.get("zuordnung")
            ev["abschlaege"] = rec.get("abschlaege") or []  # v1.22.0b2
            ev["nur_abschlag"] = bool(rec.get("nur_abschlag"))
            # v1.22.0b5: weitere Rechnungen und Gutschriften, Summe aller Belege und Abweichung zum Smoobu-Preis
            more = [a for a in rec.get("weitere") or [] if a.get("status") != "voided"]
            ev["weitere"] = more
            extra_open = sum(float(a.get("offen") or 0) for a in more if a.get("typ") != "creditnote")
            if extra_open > 0.005:
                ev["offen"] = round(float(ev.get("offen") or 0) + extra_open, 2)
                if ev["status"] == "bezahlt":
                    ev["status"] = "anzahlung"
            if rec.get("status") not in ("draft", "voided") and not rec.get("nur_abschlag"):
                ev["belege_summe"] = lexware_stats.belege_summe(rec)
                if not r.get("storniert") and r.get("brutto") is not None:
                    ev["abweichung"] = round(ev["belege_summe"] - float(r.get("brutto") or 0), 2)  # v1.22.0b1 (#27): automatisch | von_hand | None (per Button erstellt)
            ev["zahlungen"] = rec.get("zahlungen") or []
        return ev

    async def _after_change(self, booking_id: int, rec: dict[str, Any], before: tuple[Any, Any]) -> None:
        """Smoobu-Haken nachziehen und Zahlungseingang melden."""
        ev = self.evaluate(booking_id)
        if opt(self.opts, CONF_LEX_SYNC):
            await self._sync_smoobu(booking_id, ev)
        old_open = before[1]
        if rec.get("offen") is not None and old_open is not None and rec["offen"] < old_open - 0.005:
            got = round(old_open - rec["offen"], 2)
            what = "komplett bezahlt" if ev["status"] == "bezahlt" else ("Anzahlung eingegangen" if ev["status"] == "anzahlung" else "Teilzahlung eingegangen")
            await self._push(booking_id, f"💶 {what}: {self._guest(booking_id)}",
                             f"{regeln.euro(got)} eingegangen, offen {regeln.euro(rec['offen'])}.", tag=f"lexware_{booking_id}")

    async def _sync_smoobu(self, booking_id: int, ev: dict[str, Any]) -> None:
        want = zahlung.smoobu_flags(ev["bedeutung"], ev)
        if ev.get("nur_abschlag") and ev["bedeutung"] == "lexware_rechnung":
            want = {}  # v1.22.0b2: Abschlagsrechnung ist noch keine (Schluss-)Rechnung
        if not want:
            return
        r = self._record(booking_id) or {}
        body = {}
        if "price_paid" in want and bool(r.get("bezahlt")) != want["price_paid"]:
            body["priceStatus"] = 1 if want["price_paid"] else 0
        if "prepayment_paid" in want and bool(r.get("anzahlung_bezahlt")) != want["prepayment_paid"] and float(r.get("anzahlung") or 0) > 0:
            body["prepaymentStatus"] = 1 if want["prepayment_paid"] else 0
        if not body:
            return
        try:
            await self.c.client.update_reservation(booking_id, body)
            self.c.force_revenue_refresh = True
            await self.c.async_request_refresh()
        except Exception as err:  # noqa: BLE001
            _LOGGER.warning("Lexware → Smoobu: Zahlungsstatus von Buchung %s nicht gesetzt: %s", booking_id, err)

    def _guest(self, booking_id: int) -> str:
        r = self._record(booking_id) or {}
        return str(r.get("gast") or r.get("gastname") or f"Buchung {booking_id}")

    async def _push(self, booking_id: int, title: str, text: str, tag: str) -> None:
        notifier = getattr(self.c, "notifier", None)
        if notifier:
            await notifier.send("lexware", title, text, {"tag": tag, "group": "smoobu_lexware"})

    async def async_check(self, today: date) -> None:
        """Hinweise (Anzahlung fehlt, Rest offen) je Rechnung einmal melden."""
        for key, rec in self.data["rechnungen"].items():
            ev = self.evaluate(int(key), today)
            done = set(rec.get("gemeldet") or [])
            for h in ev["hinweise"]:
                if h in done or h == "entwurf_offen":
                    continue
                if h == "anzahlung_fehlt":
                    await self._push(int(key), f"⚠️ Anzahlung fehlt: {self._guest(int(key))}",
                                     f"Seit {opt(self.opts, CONF_LEX_DEPOSIT_DAYS)} Tagen keine (vollständige) Anzahlung "
                                     f"({regeln.euro(ev['soll_anzahlung'])}) – Storno möglich.", tag=f"lexware_{key}")
                elif h == "rest_offen":
                    await self._push(int(key), f"💶 Restzahlung offen: {self._guest(int(key))}",
                                     f"Heute Anreise, offen {regeln.euro(ev['offen'])}.", tag=f"lexware_{key}")
                done.add(h)
            if done != set(rec.get("gemeldet") or []):
                rec["gemeldet"] = sorted(done)
                await self._save()

    # --- Aufgaben für „Wartet auf dich“ -----------------------------------
    def tasks(self, today: date | None = None, apartment_ids: set[int] | None = None) -> list[dict[str, Any]]:
        if not self.enabled:
            return []
        today = today or dt_util.now().date()
        since = date.fromisoformat(self.data.get("aktiv_seit") or today.isoformat())
        ahead = int(opt(self.opts, CONF_LEX_MISSING_DAYS))
        out = []
        for r in self.c.records_all():
            # Stornos: keine Aufgabe – Smoobu lässt bei Stornos oft den ursprünglichen Preis stehen (nicht sicher eine
            # Gebühr); sie stehen als „prüfen“ im Abgleich der Lexware-Statistik (v1.22.0b3)
            if r.get("storniert") or r.get("blockiert") or not r.get("anreise"):
                continue
            if apartment_ids and r.get("wohnung_id") not in apartment_ids:
                continue
            arr, dep = date.fromisoformat(r["anreise"]), date.fromisoformat(r["abreise"])
            if dep < today - timedelta(days=BACK_DAYS):
                continue
            base = {"buchung_id": r["id"], "gast": r.get("gast"), "anreise": r["anreise"], "kanal": r.get("kanal"),
                    "wohnung_id": r.get("wohnung_id"), "brutto": r.get("brutto"), "storno": bool(r.get("storniert"))}
            rec = self.data["rechnungen"].get(str(r["id"]))
            if not rec:
                if arr >= since and arr <= today + timedelta(days=ahead):
                    out.append({**base, "art": "rechnung_fehlt"})
                continue
            ev = self.evaluate(r["id"], today)
            for h in ev["hinweise"]:
                out.append({**base, "art": h, "offen": ev["offen"], "soll_anzahlung": ev["soll_anzahlung"],
                            "gezahlt": ev["gezahlt"], "link": ev.get("link")})
            # v1.22.0b5 (Wunsch Betreiber 12.12.2026): Rechnungen ≠ Smoobu-Preis als Aufgabe
            if abs(float(ev.get("abweichung") or 0)) >= 0.01:
                out.append({**base, "art": "abweichung", "belege_summe": ev["belege_summe"], "abweichung": ev["abweichung"],
                            "nummern": [n for n in [ev.get("nummer"), *(a.get("nummer") for a in ev.get("weitere") or [])] if n],
                            "link": ev.get("link")})
        # v1.24.0: Rechnungen ohne Buchung (Abgleich laufendes Jahr) als eine Sammel-Aufgabe → Finanzen
        ab = self.data.get("abgleich") or {}
        if int(ab.get("ohne_buchung") or 0) > 0:
            out.append({"art": "ohne_buchung", "anzahl": int(ab["ohne_buchung"]), "anreise": ab.get("stand") or today.isoformat(),
                        "buchung_id": None})
        return sorted(out, key=lambda x: x["anreise"])

    # --- Webhook ----------------------------------------------------------
    async def _setup_webhook(self) -> None:
        from homeassistant.components import webhook  # noqa: PLC0415

        hook = self.data.setdefault("webhook", {})
        wid = hook.get("id") or webhook.async_generate_id()
        try:
            webhook.async_register(self.hass, DOMAIN, f"Smoobu Lexware ({self.c.config_entry.title})", wid,
                                   self._handle_webhook, allowed_methods=["POST"])
        except ValueError:
            pass  # schon registriert (Neuladen)
        hook["id"] = wid
        if not hook.get("url"):
            from . import _async_public_url  # noqa: PLC0415

            hook["url"] = await _async_public_url(self.hass, wid)
        if not hook.get("url"):
            _LOGGER.info("Lexware: keine öffentliche HTTPS-URL – nur stündlicher Abruf")
            await self._save()
            return
        try:
            subs = await self.client.subscriptions()
            have = {(s.get("eventType"), s.get("callbackUrl")) for s in subs}
            for ev in WEBHOOK_EVENTS:
                if (ev, hook["url"]) not in have:
                    await self.client.subscribe(ev, hook["url"])
        except LexwareError as err:
            _LOGGER.warning("Lexware-Webhook konnte nicht eingerichtet werden (nur stündlicher Abruf): %s", err)
        await self._save()

    async def _handle_webhook(self, hass: HomeAssistant, webhook_id: str, request: Any) -> Any:
        """Lexware meldet eine Änderung → kurz quittieren, dann selbst nachlesen (Inhalt wird nicht vertraut)."""
        from aiohttp import web  # noqa: PLC0415

        try:
            body = await request.json()
        except ValueError:
            body = {}
        rid = str((body or {}).get("resourceId") or "")
        known = self._linked()
        if rid and rid in known:
            hass.async_create_task(self.async_poll(only=rid))
        elif rid:  # v1.22.0b1 (#27): unbekannte Rechnung – vielleicht in Lexware selbst angelegt → zuordnen und nachlesen
            hass.async_create_task(self.async_poll())
        return web.Response(status=200)
