"""WebSocket-Schnittstelle für die Smoobu-Karten im Dashboard (ab v1.8.0).

Die Karten (www/smoobu-cards.js) holen ihre Daten hierüber statt aus
Entitäts-Attributen. Vorteil: frei wählbare Zeiträume und Kanäle, Buchungslisten
ohne Größenbegrenzung der Attribute und keine Last auf der HA-Datenbank.

Befehle (alle nur für angemeldete HA-Benutzer):
- smoobu/info              Wohnungen, Kanäle (mit Farbe/Gruppe), Zeiträume, Optionen
- smoobu/analytics         Kennzahlen + Reihe + Vergleich + Prognose für Zeitraum/Kanäle
- smoobu/bookings          Buchungsliste mit Filtern (Zeitraum, Kanal, Status, Suche)
- smoobu/booking           Einzelbuchung frisch von Smoobu inkl. Nachrichtenverlauf
- smoobu/message_status   Antwortstatus je Buchung (letzte Nachricht vom Gast = offen, v1.13.0)
- smoobu/message_done     „Keine Antwort erforderlich“ setzen/aufheben (v1.14.0)
- smoobu/rates             Tagespreise, Mindestaufenthalt, Verfügbarkeit für einen Zeitraum
- smoobu/stats             Statistik-Werkbank: Baukasten-Abfrage und Pace-Modell (v1.18.0)
- smoobu/subscribe         Meldung bei jedem neuen Datenstand (Karten laden dann neu)
- smoobu/settings/get      Optionen + Auswahllisten für die Einstellungskarte (v1.18.0)
- smoobu/settings/set      geänderte Optionen prüfen und speichern (v1.18.0)
- smoobu/rates/apply       Preise/Mindestaufenthalt übernehmen (Vorschau mit dry_run), v1.18.0
- smoobu/rates/undo        gespeicherte Preisänderung rückgängig machen (v1.18.0)
- smoobu/rates/changes     letzte Preisänderungen (v1.18.0)
- smoobu/tasks/get         Aufgaben-Board: erledigte/verschobene Aufgaben + sichtbare Kategorien (v1.18.0)
- smoobu/tasks/set         Aufgabe erledigen / später / zurücksetzen (v1.18.0)

Ab v1.18.0 prüfen alle Befehle die Benutzerrolle (rechte.py): Finanzen/Statistik nur mit
„finanzen“, Buchungen mit „gaeste“ (Preisfelder nur mit „finanzen“), Nachrichten mit
„nachrichten“/„antworten“, Preise übernehmen mit „preise“.

Die beiden settings-Befehle prüfen die Berechtigung selbst: HA-Admins oder die in
der Option „Einstellungen im Dashboard erlauben für“ gewählten Benutzer.

Ab v1.15.0 akzeptieren bookings, analytics, booking, message_status,
message_done und der Assistent `apartment_id: "alle"` (Ansicht „Alle
Wohnungen“): Datensätze aller Wohnungen aller geladenen Smoobu-Konten,
Auslastung über die Summe der verfügbaren Nächte. rates bleibt je Wohnung,
weil Preise immer zu genau einer Wohnung gehören.
"""

from __future__ import annotations


from datetime import date, timedelta
from typing import Any

import voluptuous as vol

from homeassistant.components import websocket_api
from homeassistant.config_entries import ConfigEntryState
from homeassistant.core import HomeAssistant, callback
from homeassistant.util import dt as dt_util

from .codes import all_codes, short_codes  # noqa: F401  (short_codes: Rückwärtskompatibilität)
from .analytics import (
    COMPARES,
    RASTERS,
    PERIODS,
    analyze_with_compare,
    as_of as stats_as_of,
    block_channel_id,
    channels_of,
    forecast_year,
    guest_history,
    period_range,
)
from .api import SmoobuError, block_missing_fields
from .seasons import from_options as seasons_from_options
from . import gaeste, neuanlage, neuigkeiten, umbuchung, zugang
from .channels import GROUP_DIRECT
from .reinigung import ACTIONS as CLEANING_ACTIONS, CleaningError
from .stats import DIMENSIONS, MEASURES, gaps as stats_gaps, pace as stats_pace, query as stats_query
from .stats import ranking as stats_ranking, service as stats_service, storno as stats_storno
from .empfehlung import recommend as stats_recommend
from .const import CONF_TASK_CATEGORIES, CONF_USER_ID, DEFAULT_TASK_CATEGORIES, DOMAIN, MODULES, TASK_CATEGORIES, TASK_RIGHTS

# v1.19.0b10: Aufgaben-Kategorien, die zu einem abschaltbaren Modul gehören
TASK_MODULES = {"reinigung": "reinigung", "preise": "preise", "lastminute": "preise"}
from .coordinator import SmoobuCoordinator
from .models import public_note, strip_html
from . import settings as smoobu_settings
from . import rechte, ust

# Feste, gut unterscheidbare Farben je Kanal (Portalfarben angelehnt an die Marken,
# Direktkanäle in Grüntönen). Unbekannte Kanäle bekommen Farben aus PALETTE.
CHANNEL_COLORS = {
    "airbnb": "#FF5A5F",
    "booking.com": "#1E5BB8",
    "fewo-direkt": "#F2A900",
    "vrbo": "#F2A900",
    "expedia": "#7B3FBF",
    "hometogo": "#E4572E",
    "direct booking": "#2E9E5B",
    "website": "#61C08A",
}
PALETTE = ["#00A6A6", "#B05FB5", "#8D6E63", "#5C6BC0", "#C0CA33", "#26A69A"]
BLOCKED_COLOR = "#9E9E9E"


def _coordinators(hass: HomeAssistant) -> list[SmoobuCoordinator]:
    return [
        e.runtime_data
        for e in hass.config_entries.async_entries(DOMAIN)
        if e.state is ConfigEntryState.LOADED
    ]


ALL = "alle"  # apartment_id für die Ansicht „Alle Wohnungen“ (v1.15.0)


def _targets(hass: HomeAssistant, msg: dict[str, Any]) -> list[tuple[SmoobuCoordinator, int]]:
    """Alle (Coordinator, Wohnung)-Paare, die eine Anfrage betrifft.

    apartment_id = Zahl → genau diese Wohnung; „alle“ → jede Wohnung jedes
    geladenen Kontos (optional auf entry_id begrenzt); fehlt sie → die erste
    Wohnung (Verhalten bis v1.14, damit bestehende Karten unverändert bleiben).
    """
    coords = _coordinators(hass)
    if entry_id := msg.get("entry_id"):
        coords = [c for c in coords if c.config_entry.entry_id == entry_id]
    if not coords:
        raise vol.Invalid("Keine geladene Smoobu-Integration")
    apt = msg.get("apartment_id")
    pairs = [(c, a) for c in coords for a in (list(c.data.apartments) if c.data else [])]
    if apt == ALL:
        if not pairs:
            raise vol.Invalid("Keine Wohnung gefunden")
        return pairs
    if apt is None:
        if pairs:
            return pairs[:1]
        raise vol.Invalid("Keine Wohnung gefunden")
    for c, a in pairs:
        if a == apt:
            return [(c, a)]
    raise vol.Invalid(f"Wohnung {apt} nicht gefunden")


def _resolve(hass: HomeAssistant, msg: dict[str, Any]) -> tuple[SmoobuCoordinator, int]:
    """Coordinator + Wohnung; bei „alle“ die Wohnung der Buchung (reservation_id), sonst die erste."""
    pairs = _targets(hass, msg)
    rid = msg.get("reservation_id")
    if len(pairs) > 1 and rid is not None:
        for c, a in pairs:
            if any(r["id"] == rid for r in c.records(a)):
                return c, a
    return pairs[0]


def _apt_id(value: Any) -> Any:
    """apartment_id aus der Anfrage: „alle“ bleibt Text, sonst ganze Zahl."""
    if value == ALL:
        return ALL
    return vol.Coerce(int)(value)


def channel_colors(names: list[str]) -> dict[str, str]:
    out, i = {}, 0
    for name in names:
        color = CHANNEL_COLORS.get(name.casefold())
        if color is None:
            color = PALETTE[i % len(PALETTE)]
            i += 1
        out[name] = color
    return out


def _date(value: str | None, default: date | None = None) -> date | None:
    return date.fromisoformat(value[:10]) if value else default


@callback
def async_register(hass: HomeAssistant) -> None:
    websocket_api.async_register_command(hass, ws_info)
    websocket_api.async_register_command(hass, ws_analytics)
    websocket_api.async_register_command(hass, ws_stats)
    websocket_api.async_register_command(hass, ws_bookings)
    websocket_api.async_register_command(hass, ws_booking)
    websocket_api.async_register_command(hass, ws_rates)
    websocket_api.async_register_command(hass, ws_message_status)
    websocket_api.async_register_command(hass, ws_message_done)
    websocket_api.async_register_command(hass, ws_subscribe)
    websocket_api.async_register_command(hass, ws_assistant_state)
    websocket_api.async_register_command(hass, ws_assistant_knowledge)
    websocket_api.async_register_command(hass, ws_assistant_delete)
    websocket_api.async_register_command(hass, ws_assistant_suggest)
    websocket_api.async_register_command(hass, ws_assistant_send)
    websocket_api.async_register_command(hass, ws_assistant_job)
    websocket_api.async_register_command(hass, ws_assistant_profile_pending)
    websocket_api.async_register_command(hass, ws_annual_report)
    websocket_api.async_register_command(hass, ws_automsg_get)
    websocket_api.async_register_command(hass, ws_automsg_preview)
    websocket_api.async_register_command(hass, ws_automsg_probe)
    websocket_api.async_register_command(hass, ws_assistant_preview)
    websocket_api.async_register_command(hass, ws_settings_get)
    websocket_api.async_register_command(hass, ws_settings_set)
    websocket_api.async_register_command(hass, ws_rates_apply)
    websocket_api.async_register_command(hass, ws_rates_undo)
    websocket_api.async_register_command(hass, ws_rates_changes)
    websocket_api.async_register_command(hass, ws_tasks_get)
    websocket_api.async_register_command(hass, ws_tasks_set)
    websocket_api.async_register_command(hass, ws_booking_move)
    websocket_api.async_register_command(hass, ws_booking_address)
    websocket_api.async_register_command(hass, ws_booking_create)
    websocket_api.async_register_command(hass, ws_guests_search)
    websocket_api.async_register_command(hass, ws_cleaning_get)
    websocket_api.async_register_command(hass, ws_cleaning_set)
    websocket_api.async_register_command(hass, ws_cleaning_bulk)
    websocket_api.async_register_command(hass, ws_cleaning_times_get)
    websocket_api.async_register_command(hass, ws_cleaning_times_set)
    websocket_api.async_register_command(hass, ws_cleaning_stats)
    websocket_api.async_register_command(hass, ws_energy_vacancy)
    websocket_api.async_register_command(hass, ws_focus)
    websocket_api.async_register_command(hass, ws_guide)
    websocket_api.async_register_command(hass, ws_doorcode_get)
    websocket_api.async_register_command(hass, ws_doorcode_tasks)
    websocket_api.async_register_command(hass, ws_guestprefs_get)
    websocket_api.async_register_command(hass, ws_guestprefs_set)
    websocket_api.async_register_command(hass, ws_guestprefs_upcoming)
    websocket_api.async_register_command(hass, ws_guide_get)
    websocket_api.async_register_command(hass, ws_guide_link)
    websocket_api.async_register_command(hass, ws_guide_preview)
    websocket_api.async_register_command(hass, ws_doorcode_renew)
    websocket_api.async_register_command(hass, ws_bills_list)
    websocket_api.async_register_command(hass, ws_bills_analyse)
    websocket_api.async_register_command(hass, ws_bills_delete)
    # v1.20.0 (BETA): Lexware Office
    websocket_api.async_register_command(hass, ws_lexware_status)
    websocket_api.async_register_command(hass, ws_lexware_preview)
    websocket_api.async_register_command(hass, ws_lexware_create)
    websocket_api.async_register_command(hass, ws_lexware_tasks)
    websocket_api.async_register_command(hass, ws_lexware_candidates)
    websocket_api.async_register_command(hass, ws_lexware_stats)
    websocket_api.async_register_command(hass, ws_lexware_link)
    websocket_api.async_register_command(hass, ws_address_missing)
    websocket_api.async_register_command(hass, ws_address_suggest)
    websocket_api.async_register_command(hass, ws_booking_price)
    websocket_api.async_register_command(hass, ws_optimizer_get)
    websocket_api.async_register_command(hass, ws_optimizer_apply)
    websocket_api.async_register_command(hass, ws_optimizer_ai)
    websocket_api.async_register_command(hass, ws_fotos_get)
    websocket_api.async_register_command(hass, ws_fotos_set)
    websocket_api.async_register_command(hass, ws_lexware_test)
    websocket_api.async_register_command(hass, ws_lexware_refresh)


_TARGET = {vol.Optional("entry_id"): str, vol.Optional("apartment_id"): _apt_id}


def _guard(connection: websocket_api.ActiveConnection, msg: dict[str, Any], coords, right: str) -> bool:
    """v1.18.0: Benutzerrolle prüfen; ohne Recht Fehler „unauthorized“ senden und False liefern."""
    for c in dict.fromkeys(coords):
        if not rechte.allowed(connection.user, c.config_entry.options, right):
            connection.send_error(msg["id"], "unauthorized", f"Keine Berechtigung: {rechte.RIGHTS[right]}")
            return False
    return True


def _rights(connection: websocket_api.ActiveConnection, coords) -> frozenset[str]:
    """Schnittmenge der Rechte über alle beteiligten Konten (für das Ausdünnen von Daten)."""
    out = frozenset(rechte.RIGHTS)
    for c in dict.fromkeys(coords):
        out &= rechte.rights_of(connection.user, c.config_entry.options)
    return out


@websocket_api.websocket_command({vol.Required("type"): "smoobu/info"})
@callback
def ws_info(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    result = []
    for c in _coordinators(hass):
        for apt_id, apt in (c.data.apartments if c.data else {}).items():
            chans = channels_of(c.records(apt_id))
            colors = channel_colors([ch["name"] for ch in chans])
            blocked = block_channel_id(c.records(apt_id))
            result.append(
                {
                    "entry_id": c.config_entry.entry_id,
                    "title": c.config_entry.title,
                    "apartment_id": apt_id,
                    "name": apt.get("name"),
                    "currency": apt.get("currency") or "EUR",
                    "max_personen": (apt.get("rooms") or {}).get("maxOccupancy"),
                    "kanaele": [{**ch, "farbe": colors[ch["name"]]} for ch in chans],
                    "sperr_kanal_id": blocked,
                    "direktkanaele": c.direct_channels,
                    "check_in": c.config_entry.options.get("default_checkin"),
                    "check_out": c.config_entry.options.get("default_checkout"),
                    "erster_tag": min((r["anreise"] for r in c.records(apt_id)), default=None),
                    "aktualisiert": c.data.last_update.isoformat() if c.data and c.data.last_update else None,
                    # v1.18.0: Rolle und Rechte des angemeldeten Benutzers (Karten blenden danach aus)
                    "zugriff": rechte.describe(connection.user, c.config_entry.options),
                    # v1.19.0b10: abschaltbare Module (Karten blenden Seiten/Blöcke aus)
                    "module": {m: rechte.module_on(c.config_entry.options, m) for m in MODULES},
                    # v1.23.0b2: Erinnerung FeWo-direkt (Gebührenrechnung, Zahlungsanforderung) je Aufenthalt
                    "fewo_erinnerung": bool(c.config_entry.options.get("fewo_erinnerung", False)),
                    "airbnb_erinnerung": bool(c.config_entry.options.get("airbnb_erinnerung", False)),  # v1.24.0b2
                }
            )
    # v1.17.0: eigene Kürzel aus den Optionen, sonst automatisch (eindeutig über alle Konten)
    codes = all_codes(hass)
    for apt in result:
        apt["kuerzel"] = codes.get((apt["entry_id"], apt["apartment_id"]), "?")
    connection.send_result(
        msg["id"],
        # v1.18.0: Saisons (Zeitraum-Filter „Saison“, Anzeige der Definition) – bei mehreren Konten die des ersten
        # v1.18.0: „Was ist neu“ / neue Einstellungen – nur Einträge, deren Recht der Benutzer in einem Konto hat
        {"neuigkeiten": neuigkeiten.for_user(frozenset().union(*[rechte.rights_of(connection.user, c.config_entry.options)
                                                                  for c in _coordinators(hass)])),
         "wohnungen": result, "zeitraeume": PERIODS, "vergleiche": COMPARES, "sperr_farbe": BLOCKED_COLOR,
         "saisons": seasons_from_options(next(iter(_coordinators(hass)), None).config_entry.options) if _coordinators(hass) else seasons_from_options({}),
         "heute": dt_util.now().date().isoformat(),
         # v1.20.0: Umsatzsteuer – Umschalter brutto / ohne USt in Finanzen und Statistik (erstes Konto mit USt)
         "ust": next(({"aktiv": True, "ansicht": x["ansicht"], "seit": x["seit"].isoformat() if x["seit"] else None}
                      for x in (ust.opts_of(c.config_entry.options) for c in _coordinators(hass)) if x["modus"] == "regel"),
                     {"aktiv": False, "ansicht": "brutto"})},
    )


@websocket_api.websocket_command(
    {
        vol.Required("type"): "smoobu/analytics",
        **_TARGET,
        vol.Optional("period"): vol.In(PERIODS),
        vol.Optional("start"): str,
        vol.Optional("end"): str,  # exklusiv
        vol.Optional("channels"): [str],
        vol.Optional("compare", default="vorjahr"): vol.In(COMPARES),
        # v1.17.0: Anzahl Vergleichszeiträume (1 = wie bisher)
        vol.Optional("compare_count", default=1): vol.All(vol.Coerce(int), vol.Range(min=1, max=10)),
        # v1.18.0b8: Raster der Reihe (Filterleiste der Finanzen wie in der Statistik)
        vol.Optional("raster", default="auto"): vol.In(RASTERS),
        # v1.20.0: Ansicht brutto / ohne USt (leer = Standard der Einstellungen)
        vol.Optional("ust"): vol.In(("brutto", "ohne")),
    }
)
@callback
def ws_analytics(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    try:
        pairs = _targets(hass, msg)
    except vol.Invalid as err:
        connection.send_error(msg["id"], "not_found", str(err))
        return
    if not _guard(connection, msg, [c for c, _ in pairs], "finanzen"):
        return
    # v1.20.0: Ansicht brutto / ohne USt (Parameter „ust“, sonst Standard der Einstellungen)
    recs = [r for c, a in pairs for r in c.records_view(a, msg.get("ust"))]
    today = dt_util.now().date()
    if msg.get("period"):
        first = min((date.fromisoformat(r["anreise"]) for r in recs), default=None)
        start, end = period_range(msg["period"], today, first)
    else:
        start = _date(msg.get("start"), date(today.year, 1, 1))
        end = _date(msg.get("end"), date(today.year + 1, 1, 1))
    if end <= start:
        connection.send_error(msg["id"], "invalid_range", "Ende muss nach dem Start liegen")
        return
    channels = msg.get("channels") or None
    result = analyze_with_compare(recs, start, end, channels, msg["compare"], today=today, units=len(pairs),
                                  count=msg["compare_count"], raster=msg["raster"])
    result["prognose"] = forecast_year(recs, today, channels)
    result["farben"] = channel_colors([ch["name"] for ch in channels_of(recs)])
    # v1.20.0: Umsatzsteuer im Zeitraum (Leistungsdatum) je Satz + Ansicht
    cfgs = [ust.opts_of(c.config_entry.options) for c, _a in pairs]
    if any(x["modus"] == "regel" for x in cfgs):
        months = {}
        for c, a in pairs:
            for k, v in ust.vat_by_month(c.records(a), ust.opts_of(c.config_entry.options)).items():
                if start.strftime("%Y-%m") <= k < end.strftime("%Y-%m") or k == start.strftime("%Y-%m"):
                    for p, x in v.items():
                        months.setdefault(k, {})[p] = round(months.get(k, {}).get(p, 0.0) + x, 2)
        total = {}
        for v in months.values():
            for p, x in v.items():
                total[p] = round(total.get(p, 0.0) + x, 2)
        result["umsatzsteuer"] = {"aktiv": True, "ansicht": msg.get("ust") or cfgs[0]["ansicht"], "je_satz": total,
                                  "summe": round(sum(total.values()), 2), "monate": months}
    else:
        result["umsatzsteuer"] = {"aktiv": False, "ansicht": "brutto"}
    connection.send_result(msg["id"], result)


@websocket_api.websocket_command(
    {
        vol.Required("type"): "smoobu/stats",
        **_TARGET,
        # "query" = Baukasten (Kennzahl × Gruppierung × Aufteilung), "pace" = Buchungstempo + Prognose,
        # "meta" = verfügbare Kennzahlen/Dimensionen für die Auswahlfelder der Karte
        # Teilschritte 3/4: "gaps" = verlorene Nächte, "storno" = Storno-Auswertung, "service" = Antwortzeiten
        # v1.18.0: "empfehlung" = Bewertung (Pace je Monat), Preisuntergrenzen und Preis-Hinweise
        # v1.18.0b7: "ranking" = Ehrentafel (Goldene Fußmatte / Rostige Klobürste, Fun-Statistik)
        vol.Required("mode"): vol.In(("query", "pace", "meta", "gaps", "storno", "service", "empfehlung", "ranking")),
        vol.Optional("measure"): vol.In(tuple(MEASURES)),
        vol.Optional("dimension", default="monat"): vol.In(DIMENSIONS),
        vol.Optional("split"): vol.Any(None, vol.In(DIMENSIONS)),
        vol.Optional("start"): str,
        vol.Optional("end"): str,  # exklusiv
        vol.Optional("channels"): [str],
        vol.Optional("filters"): dict,
        vol.Optional("year"): vol.Coerce(int),
        # Teil 2 (Karte): Buchungsstand an diesem Tag statt heute – für den Vergleich
        # „Stichtag Vorjahr“ (gleiche Rechnung wie analytics.as_of: später angelegte
        # Buchungen fallen weg, Stornos über das Änderungsdatum angenähert)
        vol.Optional("as_of"): str,
        vol.Optional("ust"): vol.In(("brutto", "ohne")),  # v1.20.0
    }
)
@websocket_api.async_response
async def ws_stats(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    if msg["mode"] == "meta":
        connection.send_result(msg["id"], {
            "kennzahlen": [{"id": k, "art": v[0], "name": v[1], "einheit": v[2]} for k, v in MEASURES.items()
                           # v1.19.0b10: ohne Modul Kosten keine Deckungsbeitrags-Kennzahlen
                           if k not in ("var_kosten", "db", "db_pro_nacht", "db_revpar")
                           or any(rechte.module_on(c.config_entry.options, "kosten") for c in _coordinators(hass))],
            "dimensionen": list(DIMENSIONS),
        })
        return
    try:
        pairs = _targets(hass, msg)
    except vol.Invalid as err:
        connection.send_error(msg["id"], "not_found", str(err))
        return
    if not _guard(connection, msg, [c for c, _ in pairs], "finanzen"):
        return
    # v1.20.0: Ansicht brutto / ohne USt (Parameter „ust“, sonst Standard der Einstellungen)
    recs = [r for c, a in pairs for r in c.records_view(a, msg.get("ust"))]
    today = dt_util.now().date()
    channels = msg.get("channels") or None
    if msg["mode"] == "pace":
        # Vorjahre nur, soweit die Historie reicht (frühester history_start der beteiligten Konten)
        first = min((c.history_start for c, _ in pairs), default=None)
        result = stats_pace(recs, msg.get("year") or today.year, today, channels=channels, first=first)
        connection.send_result(msg["id"], result)
        return
    if msg["mode"] == "empfehlung":
        # Preise und Kosten gehören zu genau einer Wohnung → je Wohnung rechnen, bei „Alle
        # Wohnungen“ eine Liste (die Karte zeigt dann je Wohnung einen Block)
        out = []
        for c, apt in pairs:
            table = c.data.cost_tables.get(apt) if c.data else None
            if table is None:
                continue
            # v1.23.0b2: letzte übernommene Änderung je Tag (nicht rückgängig gemacht) → Beobachtungszeit
            changes = [ch for ch in await c.async_price_changes() if ch["wohnung_id"] == apt]
            changed: dict[str, str] = {}
            for ch in reversed(changes):  # älteste zuerst, neuere überschreiben
                if not ch.get("rueckgaengig"):
                    changed.update({d["datum"]: ch["zeit"] for d in ch.get("tage") or [] if d.get("datum")})
            res = stats_recommend(c.records(apt), c.rates_now(apt), table, c.price_config, today, first=c.history_start,
                                  changed=changed)
            res["wohnung"] = c.apartment_code(apt) if len(pairs) > 1 else ""
            res["apartment_id"] = apt
            # v1.18.0: Übernehmen-Buttons nur mit „preise“; letzte Änderungen für „Rückgängig“
            res["darf_aendern"] = rechte.allowed(connection.user, c.config_entry.options, "preise")
            res["aenderungen"] = [ch for ch in await c.async_price_changes() if ch["wohnung_id"] == apt][:5]
            res["wohnung_name"] = (c.data.apartments.get(apt) or {}).get("name")
            out.append(res)
        connection.send_result(msg["id"], {"wohnungen": out})
        return
    if msg["mode"] in ("gaps", "storno", "service", "ranking"):
        start = _date(msg.get("start"), date(today.year, 1, 1))
        end = _date(msg.get("end"), date(today.year + 1, 1, 1))
        if end <= start or (end - start).days > 3700:
            connection.send_error(msg["id"], "invalid_range", "Zeitraum ungültig (max. ~10 Jahre)")
            return
        if msg["mode"] == "storno":
            connection.send_result(msg["id"], stats_storno(recs, start, end, channels=channels))
        elif msg["mode"] == "ranking":
            # Standardzeiten der ersten beteiligten Integration (bei mehreren Konten in der Regel gleich)
            c0 = pairs[0][0] if pairs else None
            hours = lambda tm, fb: (tm.hour + tm.minute / 60) if tm else fb  # noqa: E731
            responses = {k: v for c, _ in pairs for k, v in c.responses.items()}
            connection.send_result(msg["id"], stats_ranking(
                recs, responses, start, end, today, channels=channels,
                checkin=hours(c0.default_checkin if c0 else None, 16.0),
                checkout=hours(c0.default_checkout if c0 else None, 11.0)))
        elif msg["mode"] == "service":
            responses = {k: v for c, _ in pairs for k, v in c.responses.items()}
            result = stats_service(recs, responses, start, end, channels=channels)
            result["abruf_laeuft"] = any(c._resp_task is not None and not c._resp_task.done() for c, _ in pairs)
            connection.send_result(msg["id"], result)
        else:
            connection.send_result(msg["id"], _gaps_all(pairs, start, end, today))
        return
    if not msg.get("measure"):
        connection.send_error(msg["id"], "invalid_format", "measure fehlt")
        return
    if msg.get("as_of"):
        try:
            stichtag = date.fromisoformat(msg["as_of"][:10])
        except ValueError:
            connection.send_error(msg["id"], "invalid_format", "as_of ungültig")
            return
        recs = stats_as_of(recs, stichtag)
    start = _date(msg.get("start"), date(today.year, 1, 1))
    end = _date(msg.get("end"), date(today.year + 1, 1, 1))
    if end <= start or (end - start).days > 3700:
        connection.send_error(msg["id"], "invalid_range", "Zeitraum ungültig (max. ~10 Jahre)")
        return
    try:
        result = stats_query(recs, msg["measure"], msg["dimension"], start, end, split=msg.get("split"),
                             channels=channels, units=len(pairs), filters=msg.get("filters"),
                             seasons=seasons_from_options(pairs[0][0].config_entry.options) if pairs else None)
    except ValueError as err:
        connection.send_error(msg["id"], "invalid_format", str(err))
        return
    connection.send_result(msg["id"], result)


def _gaps_all(pairs: list[tuple[SmoobuCoordinator, int]], start: date, end: date, today: date) -> dict[str, Any]:
    """Verlorene Nächte je Wohnung berechnen und zusammenführen (Lücken gibt es nur je Wohnung)."""
    items, hints = [], []
    lengths: dict[str, int] = {}
    for c, apt in pairs:
        res = stats_gaps(c.records(apt), start, end, today, rates_now=c.rates_now(apt), price_history=c.price_history(apt))
        code = c.apartment_code(apt) if len(pairs) > 1 else ""
        items += [{**g, "wohnung": code} for g in res["luecken"]]
        hints += [{**h, "wohnung": code} for h in res["vorschlaege"]]
        for x in res["laengen"]:
            lengths[x["fach"]] = lengths.get(x["fach"], 0) + x["anzahl"]

    def summary(sel: list[dict[str, Any]]) -> dict[str, Any]:
        return {"luecken": len(sel), "naechte": sum(g["naechte"] for g in sel), "wert": round(sum(g["wert"] for g in sel), 2),
                "zu_kurz": sum(1 for g in sel if g["zu_kurz"]), "zu_kurz_naechte": sum(g["naechte"] for g in sel if g["zu_kurz"]),
                "geschaetzt": sum(1 for g in sel if g["quelle"] == "geschaetzt")}

    items.sort(key=lambda g: g["von"])
    return {"luecken": items, "vergangen": summary([g for g in items if g["vergangen"]]),
            "kommend": summary([g for g in items if not g["vergangen"]]), "vorschlaege": hints,
            "laengen": [{"fach": k, "anzahl": lengths.get(k, 0)} for k in ["1", "2", "3", "4", "5", "6", "7+"]]}


@websocket_api.websocket_command(
    {
        vol.Required("type"): "smoobu/bookings",
        **_TARGET,
        vol.Optional("start"): str,
        vol.Optional("end"): str,
        vol.Optional("channels"): [str],
        vol.Optional("status"): [str],
        vol.Optional("search"): str,
    }
)
@callback
def ws_bookings(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    try:
        pairs = _targets(hass, msg)
    except vol.Invalid as err:
        connection.send_error(msg["id"], "not_found", str(err))
        return
    # v1.19.0: Übersicht/Kalender auch mit „belegung_sehen“ (Felder dünnt rechte.strip aus)
    if not _guard(connection, msg, [c for c, _ in pairs], "belegung_sehen"):
        return
    allowed = _rights(connection, [c for c, _ in pairs])
    start, end = _date(msg.get("start")), _date(msg.get("end"))
    names = {n.casefold() for n in msg.get("channels") or []}
    status = set(msg.get("status") or [])
    needle = (msg.get("search") or "").casefold().strip()
    out = []
    # v1.18.0: frühere Aufenthalte je Gast – über alle Wohnungen des Kontos („bei uns“), nicht nur die gewählte
    hist: dict[Any, dict[str, Any]] = {}
    for c in dict.fromkeys(c for c, _ in pairs):
        hist.update(guest_history(c.records_all()))
    recs = [r for c, a in pairs for r in c.records(a)]
    if len(pairs) > 1:  # gemischt → nach Anreise sortieren wie bei einer Wohnung
        recs.sort(key=lambda r: (r["anreise"], r["id"]))
    for r in recs:
        if start and r["abreise"] <= start.isoformat():
            continue
        if end and r["anreise"] >= end.isoformat():
            continue
        if names and (r["kanal"] or "").casefold() not in names and not (
            ("direkt" in names and r["gruppe"] == "Direkt") or ("portale" in names and r["gruppe"] == "Portal")
        ):
            continue
        if status and r["status"] not in status:
            continue
        if needle:
            # v1.19.0: ohne „gaeste“ nur in sichtbaren Feldern suchen (sonst verriete ein Treffer z. B. die E-Mail)
            fields = ("gast", "email", "telefon", "referenz", "notiz", "kanal", "id") if "gaeste" in allowed else ("vorname", "kanal", "id")
            # Notiz ohne Türcode-Zeile, sonst ließe sich der Code Ziffer für Ziffer erraten (HACS-Review)
            hay = " ".join(str((public_note(r.get(k)) if k == "notiz" else r.get(k)) or "") for k in fields).casefold()
            if needle not in hay:
                continue
        out.append(rechte.strip({**r, **hist.get(r["id"], {})}, allowed))
    connection.send_result(msg["id"], {"buchungen": out, "anzahl": len(out)})


@websocket_api.websocket_command(
    {vol.Required("type"): "smoobu/booking", **_TARGET, vol.Required("reservation_id"): vol.Coerce(int)}
)
@websocket_api.async_response
async def ws_booking(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    try:
        c, apt = _resolve(hass, msg)
    except vol.Invalid as err:
        connection.send_error(msg["id"], "not_found", str(err))
        return
    if not _guard(connection, msg, [c], "belegung_sehen"):
        return
    allowed = _rights(connection, [c])
    rid = msg["reservation_id"]
    record = next((r for r in c.records(apt) if r["id"] == rid), None)
    raw: dict[str, Any] = {}
    messages: list[dict[str, Any]] = []
    error = None
    try:
        raw = await c.client.get_reservation(rid)
        if (record is None or not record["blockiert"]) and "nachrichten" in allowed:
            messages = await c.client.get_messages(rid, False)
    except SmoobuError as err:
        error = str(err)
    msgs = [
        {
            "id": m.get("id"),
            "betreff": m.get("subject"),
            "text": strip_html(m.get("message") or m.get("messageHtml") or m.get("htmlMessage") or ""),
            # type 1 = Gast → Gastgeber, 2 = Gastgeber → Gast (laut Smoobu); sonst unbekannt
            "typ": m.get("type"),
            "zeit": m.get("createdAt") or m.get("created-at") or m.get("created_at"),
            "intern": bool(m.get("internal") or m.get("isInternal")),
        }
        for m in sorted(messages, key=lambda m: int(m.get("id") or 0))
    ]
    if not connection.user.is_admin and getattr(c, "doorcodes", None):  # HACS-Review: echte Codes nur für Admins
        msgs = c.doorcodes.mask(msgs)
    if record:  # v1.18.0: frühere Aufenthalte des Gastes (alle Wohnungen des Kontos)
        record = {**record, **guest_history(c.records_all()).get(record["id"], {})}
    # v1.22.0b1 (#26): Anschrift aus dem Smoobu-Gast bzw. die in der Integration eingetragene (nur mit „gaeste“)
    address = None
    if "gaeste" in allowed and getattr(c, "addresses", None) is not None and not (record or {}).get("blockiert"):
        address = await c.addresses.async_for_booking({**(raw or {}), "id": rid,
                                                       "guestId": (raw or {}).get("guestId") or (record or {}).get("gast_id")})
    connection.send_result(msg["id"], {"buchung": rechte.strip(record, allowed) if record else None,
                                       "adresse": address,
                                       # v1.19.0: Smoobu-Rohdaten (Adresse u. a.) nur mit „gaeste“
                                       "smoobu": rechte.strip(raw or {}, allowed) if "gaeste" in allowed else {},
                                       "nachrichten": msgs, "fehler": error})


@websocket_api.websocket_command(
    {
        vol.Required("type"): "smoobu/message_status",
        **_TARGET,
        # Begrenzung schützt vor zu vielen Smoobu-Abrufen auf einmal
        vol.Required("reservation_ids"): vol.All([vol.Coerce(int)], vol.Length(max=60)),
    }
)
@websocket_api.async_response
async def ws_message_status(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """Posteingang: welche Gäste warten auf eine Antwort? (Schlüssel = Buchungs-ID als Text)"""
    try:
        pairs = _targets(hass, msg)
    except vol.Invalid as err:
        connection.send_error(msg["id"], "not_found", str(err))
        return
    if not _guard(connection, msg, [c for c, _ in pairs], "nachrichten"):
        return
    # Je Konto nur dessen Buchungen abfragen (Buchungs-IDs gelten je Smoobu-Konto)
    ids = msg["reservation_ids"]
    status: dict[Any, Any] = {}
    coords = list(dict.fromkeys(c for c, _a in pairs))
    for c in coords:
        own = {r["id"] for r in c.records_all()}
        mine = ids if len(coords) == 1 else [i for i in ids if i in own]
        if mine:
            status.update(await c.async_message_status(mine))
    connection.send_result(msg["id"], {"status": {str(k): v for k, v in status.items()}})


@websocket_api.websocket_command(
    {
        vol.Required("type"): "smoobu/message_done",
        **_TARGET,
        vol.Required("reservation_id"): vol.Coerce(int),
        # True = keine Antwort nötig (neueste Gastnachricht gilt als erledigt), False = wieder offen
        vol.Optional("done", default=True): bool,
    }
)
@websocket_api.async_response
async def ws_message_done(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """Posteingang: Gastnachricht bewusst ohne Antwort abhaken (Status der Buchung zurück)."""
    try:
        c, _apt = _resolve(hass, msg)
        if not _guard(connection, msg, [c], "antworten"):
            return
        status = await c.async_set_no_reply(msg["reservation_id"], msg["done"])
    except vol.Invalid as err:
        connection.send_error(msg["id"], "not_found", str(err))
        return
    except SmoobuError as err:
        connection.send_error(msg["id"], "smoobu_error", str(err))
        return
    connection.send_result(msg["id"], {"status": status})


@websocket_api.websocket_command(
    {vol.Required("type"): "smoobu/rates", **_TARGET, vol.Optional("start"): str, vol.Optional("end"): str}
)
@websocket_api.async_response
async def ws_rates(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    if msg.get("apartment_id") == ALL:  # Preise gehören immer zu genau einer Wohnung
        connection.send_error(msg["id"], "invalid_target", "Preise nur je Wohnung abrufbar")
        return
    try:
        c, apt = _resolve(hass, msg)
    except vol.Invalid as err:
        connection.send_error(msg["id"], "not_found", str(err))
        return
    if not _guard(connection, msg, [c], "belegung_sehen"):  # v1.19.0: Kalender auch für die Rolle Reinigung
        return
    today = dt_util.now().date()
    start = _date(msg.get("start"), today)
    end = _date(msg.get("end"), start + timedelta(days=90))
    if (end - start).days > 400:
        connection.send_error(msg["id"], "invalid_range", "Maximal 400 Tage")
        return
    try:
        rates = await c.client.get_rates(apt, start.isoformat(), end.isoformat())
    except SmoobuError as err:
        connection.send_error(msg["id"], "smoobu_error", str(err))
        return
    if not rechte.allowed(connection.user, c.config_entry.options, "finanzen"):
        # Ohne „finanzen“ nur Verfügbarkeit und Mindestaufenthalt (Belegungsplan bleibt nutzbar)
        rates = {d: {k: v for k, v in (x or {}).items() if k != "price"} for d, x in rates.items()}
    connection.send_result(msg["id"], {"preise": rates})


@websocket_api.websocket_command({vol.Required("type"): "smoobu/subscribe"})
@callback
def ws_subscribe(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """Bei jedem neuen Datenstand ein Ereignis senden (Karten laden neu)."""
    removers = []

    @callback
    def changed() -> None:
        connection.send_message(
            websocket_api.event_message(msg["id"], {"zeit": dt_util.now().isoformat()})
        )

    @callback
    def messages() -> None:
        # v1.17.0: nur Antwortstatus geändert → Karten zählen neu, ohne alles neu zu laden
        connection.send_message(
            websocket_api.event_message(msg["id"], {"zeit": dt_util.now().isoformat(), "art": "nachrichten"})
        )

    for c in _coordinators(hass):
        removers.append(c.async_add_listener(changed))
        removers.append(c.add_message_listener(messages))
        if c.assistant is not None:  # Wissensdatenbank/Vorschläge geändert
            removers.append(c.assistant.add_listener(changed))

    @callback
    def unsub() -> None:
        for r in removers:
            r()

    connection.subscriptions[msg["id"]] = unsub
    connection.send_result(msg["id"])


# ---------------------------------------------------------------------------
# KI-Assistent (v1.10.0)
# ---------------------------------------------------------------------------
def _assistant(hass: HomeAssistant, msg: dict[str, Any], connection=None, right: str = "nachrichten"):
    c, _apt = _resolve(hass, msg)
    # v1.18.0: Lesen = „nachrichten“, Ändern/Senden = „antworten“
    if connection is not None and not rechte.allowed(connection.user, c.config_entry.options, right):
        raise vol.Invalid(f"Keine Berechtigung: {rechte.RIGHTS[right]}")
    if c.assistant is None:
        raise vol.Invalid("Assistent nicht geladen")
    return c.assistant


def _for_user(connection: websocket_api.ActiveConnection, c: Any, value: Any) -> Any:
    """Antwort für diesen Benutzer: Türcodes sehen nur Admins (HACS-Review)."""
    doors = getattr(c, "doorcodes", None)
    return value if connection.user.is_admin or not doors else doors.mask(value)


def _typed(connection: websocket_api.ActiveConnection, c: Any, new: str, *old: str | None) -> str:
    """Eingegebener Text, der gespeichert und wieder angezeigt wird (siehe DoorCodes.input_allowed)."""
    doors = getattr(c, "doorcodes", None)
    if connection.user.is_admin or not doors:
        return new
    try:
        return doors.input_allowed(new, *old)
    except ValueError as err:
        raise vol.Invalid(str(err)) from err


@websocket_api.websocket_command({vol.Required("type"): "smoobu/assistant/state", **_TARGET})
@callback
def ws_assistant_state(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    try:
        a = _assistant(hass, msg, connection, "nachrichten")
        state = a.state()  # Lernbeispiele aus dem Verlauf können gesendete Türcodes enthalten
        if not connection.user.is_admin and getattr(a.c, "doorcodes", None):
            state = {**state, **{k: a.c.doorcodes.mask(state[k]) for k in ("wissen", "beispiele", "vorschlaege", "offen", "profil", "fehler")}}
        connection.send_result(msg["id"], state)
    except vol.Invalid as err:
        connection.send_error(msg["id"], "not_found", str(err))


@websocket_api.websocket_command(
    {
        vol.Required("type"): "smoobu/assistant/knowledge",
        **_TARGET,
        vol.Required("item"): {
            vol.Optional("id"): str,
            vol.Optional("thema"): str,
            vol.Optional("text"): str,
            vol.Optional("status"): vol.In(["aktiv", "vorschlag", "aus"]),
            vol.Optional("vertraulich"): bool,
        },
    }
)
@callback
def ws_assistant_knowledge(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    try:
        a = _assistant(hass, msg, connection, "antworten")
        item = msg["item"]
        old = next((w for w in a.data["wissen"] if w["id"] == item.get("id")), {})
        item = {**item, **{k: _typed(connection, a.c, item[k], old.get(k)) for k in ("thema", "text") if k in item}}
        connection.send_result(msg["id"], _for_user(connection, a.c, a.save_knowledge(item)))
    except vol.Invalid as err:
        connection.send_error(msg["id"], "not_found", str(err))


@websocket_api.websocket_command(
    {vol.Required("type"): "smoobu/assistant/delete", **_TARGET,
     vol.Required("kind"): vol.In(["wissen", "beispiel", "vorschlag", "ignorieren"]), vol.Required("item_id"): str}
)
@websocket_api.async_response
async def ws_assistant_delete(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """Wissen/Beispiel löschen; v1.17.0: Vorschlag löschen bzw. ignorieren (item_id = Buchungs-ID)."""
    try:
        a = _assistant(hass, msg, connection, "antworten")
    except vol.Invalid as err:
        connection.send_error(msg["id"], "not_found", str(err))
        return
    kind = msg["kind"]
    if kind == "wissen":
        a.delete_knowledge(msg["item_id"])
    elif kind == "beispiel":
        a.delete_example(msg["item_id"])
    else:
        try:
            rid = int(msg["item_id"])
        except ValueError:
            connection.send_error(msg["id"], "invalid_format", "Buchungs-ID erwartet")
            return
        await (a.delete_suggestion(rid) if kind == "vorschlag" else a.dismiss(rid))
    connection.send_result(msg["id"])


@websocket_api.websocket_command(
    {vol.Required("type"): "smoobu/assistant/suggest", **_TARGET, vol.Required("reservation_id"): vol.Coerce(int),
     vol.Optional("anlass", default="antwort"): str, vol.Optional("text"): str}
)
@websocket_api.async_response
async def ws_assistant_suggest(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    try:
        a = _assistant(hass, msg, connection, "antworten")
        sug = await a.suggest(msg["reservation_id"], msg["anlass"], _for_user(connection, a.c, msg.get("text")))
        connection.send_result(msg["id"], _for_user(connection, a.c, sug))  # Gastnachricht kann den Code zitieren
    except (vol.Invalid, SmoobuError) as err:
        connection.send_error(msg["id"], "assistant_error", str(err))


@websocket_api.websocket_command(
    {vol.Required("type"): "smoobu/assistant/send", **_TARGET, vol.Required("reservation_id"): vol.Coerce(int),
     vol.Required("text"): str}
)
@websocket_api.async_response
async def ws_assistant_send(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    try:
        await _assistant(hass, msg, connection, "antworten").send(msg["reservation_id"], msg["text"], may_link=connection.user.is_admin)
        connection.send_result(msg["id"])
    except (vol.Invalid, SmoobuError) as err:
        connection.send_error(msg["id"], "assistant_error", str(err))


def _automsg(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any], right: str) -> Any:
    try:
        c, _apt = _resolve(hass, msg)
    except vol.Invalid as err:
        connection.send_error(msg["id"], "not_found", str(err))
        return None
    if not _guard(connection, msg, [c], right):
        return None
    if getattr(c, "automsg", None) is None:
        connection.send_error(msg["id"], "disabled", "Automatische Nachrichten nicht geladen")
        return None
    return c


@websocket_api.websocket_command({vol.Required("type"): "smoobu/autonachrichten/get", **_TARGET})
@callback
def ws_automsg_get(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """v1.24.0b1: Auslöser, Platzhalter, Protokoll und Fehler der automatischen Nachrichten (Recht „Nachrichten lesen“)."""
    from .nachrichten_auto import PLACEHOLDERS, TRIGGERS  # noqa: PLC0415

    if (c := _automsg(hass, connection, msg, "nachrichten")) is None:
        return
    a = c.automsg
    connection.send_result(msg["id"], {"an": a.enabled, "ausloeser": TRIGGERS, "platzhalter": list(PLACEHOLDERS),
                                       "protokoll": a.data["protokoll"][:30], "fehler": a.errors(),
                                       "regeln": [{"id": r["id"], "name": r["name"]} for r in a.rules()]})


@websocket_api.websocket_command({vol.Required("type"): "smoobu/autonachrichten/vorschau", **_TARGET, vol.Required("regel"): dict})
@callback
def ws_automsg_preview(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """v1.24.0b1: Text einer (noch ungespeicherten) Regel für die nächste passende Buchung – ohne Senden."""
    from .nachrichten_auto import validate_rules  # noqa: PLC0415

    if (c := _automsg(hass, connection, msg, "einstellungen")) is None:
        return
    try:
        rule = validate_rules([msg["regel"]], "x")[0]
    except (TypeError, ValueError) as err:
        connection.send_error(msg["id"], "invalid", str(err))
        return
    connection.send_result(msg["id"], c.automsg.preview(rule))


@websocket_api.websocket_command({vol.Required("type"): "smoobu/autonachrichten/probe", **_TARGET, vol.Required("regel"): dict})
@websocket_api.async_response
async def ws_automsg_probe(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """v1.24.0: Probe-Versand – Text der Regel (wie Vorschau) als Push an die Gastgeber-Empfänger, nie an den Gast."""
    from .nachrichten_auto import validate_rules  # noqa: PLC0415
    from .notifications import opt_recipients  # noqa: PLC0415

    if (c := _automsg(hass, connection, msg, "einstellungen")) is None:
        return
    try:
        rule = validate_rules([msg["regel"]], "x")[0]
    except (TypeError, ValueError) as err:
        connection.send_error(msg["id"], "invalid", str(err))
        return
    notifier = getattr(c, "notifier", None)
    to = opt_recipients(dict(c.config_entry.options), "nachricht") if notifier else []
    if not to:
        connection.send_error(msg["id"], "no_recipients", "Keine Push-Empfänger für „Gästenachricht“ eingestellt")
        return
    prev = c.automsg.preview(rule)
    await notifier.send("nachricht", f"Probe: {rule.get('name') or 'Automatische Nachricht'}", prev["text"],
                        {"tag": f"smoobu_probe_{rule['id']}"}, urgent=True, check_enabled=False, to=to)
    connection.send_result(msg["id"], {**prev, "empfaenger": len(to)})


@websocket_api.websocket_command({vol.Required("type"): "smoobu/jahresbericht", **_TARGET,
                                  vol.Required("year"): vol.All(vol.Coerce(int), vol.Range(min=2000, max=2100))})
@callback
def ws_annual_report(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """v1.23.0b1 (#13): Jahresbericht für die Steuer (Summen je Monat und Kanal, keine Gastdaten). Recht „Finanzen“."""
    from . import jahresbericht  # noqa: PLC0415

    try:
        pairs = _targets(hass, msg)
    except vol.Invalid as err:
        connection.send_error(msg["id"], "not_found", str(err))
        return
    if not _guard(connection, msg, [c for c, _ in pairs], "finanzen"):
        return
    recs = [r for c, a in pairs for r in c.records_view(a, "brutto")]
    res = jahresbericht.report(recs, msg["year"])
    res["kosten"] = any(rechte.module_on(c.config_entry.options, "kosten") for c, _ in pairs)
    res["ust_aktiv"] = any(ust.opts_of(c.config_entry.options)["modus"] == "regel" for c, _ in pairs)
    connection.send_result(msg["id"], res)


@websocket_api.websocket_command({vol.Required("type"): "smoobu/assistant/profil_offen", **_TARGET})
@callback
def ws_assistant_profile_pending(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """v1.22.3: unbestätigter Stilprofil-Vorschlag für „Wartet auf dich“ (Recht „antworten“ wie beim Bestätigen)."""
    try:
        a = _assistant(hass, msg, connection, "antworten")
        connection.send_result(msg["id"], {"vorschlag": _for_user(connection, a.c, a.profile_pending())})
    except vol.Invalid as err:
        connection.send_error(msg["id"], "not_found", str(err))


@websocket_api.websocket_command(
    {vol.Required("type"): "smoobu/assistant/job", **_TARGET,
     vol.Required("job"): vol.In(["import", "wissen", "luecke", "profil", "profil_ok", "profil_nein", "profil_text"]),
     vol.Optional("arg"): vol.All(str, vol.Length(max=6000))}
)
@websocket_api.async_response
async def ws_assistant_job(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    try:
        a = _assistant(hass, msg, connection, "antworten")
        if msg["job"] == "import":
            # Läuft länger (je Buchung eine Abfrage) → im Hintergrund, Fortschritt über state()
            hass.async_create_background_task(a.import_history(), "smoobu_assistant_import")
            connection.send_result(msg["id"], {"gestartet": True})
        elif msg["job"] == "wissen":
            connection.send_result(msg["id"], {"neu": await a.build_knowledge()})
        elif msg["job"] == "profil":  # v1.22.0b1: Stilprofil jetzt auswerten
            connection.send_result(msg["id"], _for_user(connection, a.c, {"lauf": await a.build_profile(force=True),
                                                                          "profil": a.profile_public()}))
        elif msg["job"] in ("profil_ok", "profil_nein", "profil_text"):
            text = msg.get("arg") if msg["job"] == "profil_text" else None
            if text is not None:
                text = _typed(connection, a.c, text, (a.profile.get("vorschlag") or {}).get("text"), a.profile.get("aktiv"))
            connection.send_result(msg["id"], _for_user(connection, a.c, {"profil": a.profile_decide(msg["job"] == "profil_ok", text)}))
        else:
            await a.apply_gap(msg.get("arg") or "")
            connection.send_result(msg["id"])
    except (vol.Invalid, SmoobuError) as err:
        connection.send_error(msg["id"], "assistant_error", str(err))


@websocket_api.websocket_command(
    {vol.Required("type"): "smoobu/assistant/preview", **_TARGET, vol.Optional("reservation_id"): vol.Coerce(int),
     vol.Optional("probelauf", default=False): bool,
     vol.Optional("anlass", default="antwort"): vol.In(["antwort", "willkommen", "anreise", "abreise", "bewertung"])}
)
@websocket_api.async_response
async def ws_assistant_preview(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """v1.18.0b6: Was geht an die KI? Ohne Buchung = zuletzt gesendeter Text, mit Buchung = Probelauf.

    Recht „antworten“ wie bei den Vorschlägen – der Text enthält die (geschützte) Gästenachricht.
    """
    try:
        a = _assistant(hass, msg, connection, "antworten")
        connection.send_result(msg["id"], _for_user(connection, a.c, await a.preview(msg.get("reservation_id"), msg["anlass"], msg["probelauf"])))
    except (vol.Invalid, SmoobuError) as err:
        connection.send_error(msg["id"], "assistant_error", str(err))


# ---------------------------------------------------------------------------
# Einstellungen im Dashboard (v1.18.0)
# ---------------------------------------------------------------------------
def _settings_entry(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]):
    """Smoobu-Konto, das der Benutzer ändern darf (entry_id oder das erste erlaubte)."""
    entries = smoobu_settings.editable_entries(hass, connection.user)
    if entry_id := msg.get("entry_id"):
        entries = [e for e in entries if e.entry_id == entry_id]
    return entries[0] if entries else None


@websocket_api.websocket_command({vol.Required("type"): "smoobu/settings/get", vol.Optional("entry_id"): str})
@websocket_api.async_response
async def ws_settings_get(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    entry = _settings_entry(hass, connection, msg)
    if entry is None:
        # Kein Fehler, sondern Hinweis in der Karte („keine Berechtigung“)
        connection.send_result(msg["id"], {"erlaubt": False})
        return
    connection.send_result(
        msg["id"],
        {
            "erlaubt": True,
            "entry_id": entry.entry_id,
            "konten": [{"entry_id": e.entry_id, "title": e.title}
                       for e in smoobu_settings.editable_entries(hass, connection.user)],
            "werte": smoobu_settings.public(smoobu_settings.current(entry), connection.user),
            "meta": await smoobu_settings.meta(hass, entry, connection.user),
        },
    )


@websocket_api.websocket_command(
    {vol.Required("type"): "smoobu/settings/set", vol.Optional("entry_id"): str, vol.Required("changes"): dict}
)
@websocket_api.async_response
async def ws_settings_set(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    entry = _settings_entry(hass, connection, msg)
    if entry is None:
        connection.send_error(msg["id"], "unauthorized", "Keine Berechtigung für die Smoobu-Einstellungen")
        return
    options, errors = smoobu_settings.validate(hass, entry, msg["changes"], connection.user)
    if errors:
        connection.send_result(msg["id"], {"ok": False, "fehler": errors})
        return
    changed = await smoobu_settings.save(hass, entry, options)
    connection.send_result(msg["id"], {"ok": True, "geaendert": changed, "werte": smoobu_settings.public(smoobu_settings.current(entry), connection.user)})


# ---------------------------------------------------------------------------
# Preise übernehmen / rückgängig (v1.18.0)
# ---------------------------------------------------------------------------
_SPEC = vol.Schema({
    vol.Optional("von"): str,
    vol.Optional("bis"): str,  # inklusive
    vol.Optional("tage"): vol.All([str], vol.Length(max=400)),
    vol.Optional("wochentage"): [vol.All(vol.Coerce(int), vol.Range(min=0, max=6))],
    vol.Optional("preis"): vol.Any(None, vol.All(vol.Coerce(float), vol.Range(min=1, max=100000))),
    vol.Optional("prozent"): vol.Any(None, vol.All(vol.Coerce(float), vol.Range(min=-80, max=300))),
    vol.Optional("mindestaufenthalt"): vol.Any(None, vol.All(vol.Coerce(int), vol.Range(min=1, max=90))),
    vol.Optional("ohne_feiertage", default=False): bool,
    vol.Optional("nur_basispreis", default=False): bool,
    vol.Optional("label"): vol.All(str, vol.Length(max=200)),
})


@websocket_api.websocket_command(
    {vol.Required("type"): "smoobu/rates/apply", **_TARGET, vol.Required("vorgabe"): _SPEC,
     vol.Optional("dry_run", default=False): bool}
)
@websocket_api.async_response
async def ws_rates_apply(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """Empfehlung bzw. Hinweis übernehmen. dry_run=True liefert nur die Vorschau (je Tag alt → neu)."""
    if msg.get("apartment_id") == ALL:
        connection.send_error(msg["id"], "invalid_target", "Preise nur je Wohnung")
        return
    try:
        c, apt = _resolve(hass, msg)
    except vol.Invalid as err:
        connection.send_error(msg["id"], "not_found", str(err))
        return
    if not _guard(connection, msg, [c], "preise"):
        return
    spec = msg["vorgabe"]
    if not spec.get("tage") and not (spec.get("von") and spec.get("bis")):
        connection.send_error(msg["id"], "invalid_format", "Zeitraum (von/bis) oder Tage angeben")
        return
    user = connection.user.name if connection.user else None
    try:
        result = await c.async_apply_prices(apt, spec, user=user, dry_run=msg["dry_run"])
    except ValueError as err:
        connection.send_error(msg["id"], "invalid_format", str(err))
        return
    except SmoobuError as err:
        connection.send_error(msg["id"], "smoobu_error", str(err))
        return
    connection.send_result(msg["id"], result)


@websocket_api.websocket_command(
    {vol.Required("type"): "smoobu/rates/undo", **_TARGET, vol.Required("aenderung_id"): str}
)
@websocket_api.async_response
async def ws_rates_undo(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    try:
        c, _apt = _resolve(hass, msg)
    except vol.Invalid as err:
        connection.send_error(msg["id"], "not_found", str(err))
        return
    if not _guard(connection, msg, [c], "preise"):
        return
    try:
        result = await c.async_undo_prices(msg["aenderung_id"], user=connection.user.name if connection.user else None)
    except ValueError as err:
        connection.send_error(msg["id"], "invalid_format", str(err))
        return
    except SmoobuError as err:
        connection.send_error(msg["id"], "smoobu_error", str(err))
        return
    connection.send_result(msg["id"], result)


@websocket_api.websocket_command({vol.Required("type"): "smoobu/rates/changes", **_TARGET})
@websocket_api.async_response
async def ws_rates_changes(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    try:
        c, apt = _resolve(hass, msg)
    except vol.Invalid as err:
        connection.send_error(msg["id"], "not_found", str(err))
        return
    if not _guard(connection, msg, [c], "finanzen"):
        return
    changes = [ch for ch in await c.async_price_changes() if ch["wohnung_id"] == apt]
    connection.send_result(msg["id"], {"aenderungen": changes[:10],
                                       "darf_aendern": rechte.allowed(connection.user, c.config_entry.options, "preise")})


# ---------------------------------------------------------------------------
# Aufgaben-Board „Wartet auf dich“ (v1.18.0)
# ---------------------------------------------------------------------------
@websocket_api.websocket_command({vol.Required("type"): "smoobu/tasks/get", **_TARGET})
@websocket_api.async_response
async def ws_tasks_get(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """Zustand je Konto (bei „Alle Wohnungen“ zusammengeführt). Die Aufgaben selbst baut die Karte."""
    try:
        pairs = _targets(hass, msg)
    except vol.Invalid as err:
        connection.send_error(msg["id"], "not_found", str(err))
        return
    if not _guard(connection, msg, [c for c, _ in pairs], "belegung_sehen"):  # v1.19.0: Übersicht
        return
    state: dict[str, Any] = {}
    cats: list[str] = []
    for c in dict.fromkeys(c for c, _ in pairs):
        state.update(await c.async_task_state())
        opts = c.config_entry.options
        own = list(opts.get(CONF_TASK_CATEGORIES, DEFAULT_TASK_CATEGORIES))
        # v1.18.0: neue Kategorie „einrichtung“ auch in bereits gespeicherten Auswahlen zeigen, bis die
        # Auswahl danach bewusst gespeichert wurde (Marker task_categories_rev ≥ 2)
        if "einrichtung" not in own and int(opts.get("task_categories_rev", 0)) < 2:
            own.append("einrichtung")
        # v1.19.0: neue Kategorie „reinigung“ ebenso bis zur nächsten bewusst gespeicherten Auswahl (rev ≥ 3)
        if "reinigung" not in own and int(opts.get("task_categories_rev", 0)) < 3:
            own.insert(1 if own and own[0] == "nachrichten" else 0, "reinigung")
        # v1.21.0b8: neue Kategorie „buchungen“ (Hinweis auf neue Buchungen) ebenso (rev ≥ 4)
        if "buchungen" not in own and int(opts.get("task_categories_rev", 0)) < 4:
            own.insert(1 if own and own[0] == "nachrichten" else 0, "buchungen")
        for cat in own:
            if cat in TASK_MODULES and not rechte.module_on(opts, TASK_MODULES[cat]):
                continue  # v1.19.0b10: Modul aus → keine Aufgaben dieser Kategorie
            if cat not in cats:
                cats.append(cat)
    connection.send_result(msg["id"], {"zustand": state, "kategorien": cats})


@websocket_api.websocket_command(
    {vol.Required("type"): "smoobu/tasks/set", **_TARGET, vol.Required("key"): vol.All(str, vol.Length(max=200)),
     vol.Required("kategorie"): vol.In(TASK_CATEGORIES),
     vol.Required("aktion"): vol.In(["erledigt", "spaeter", "zuruecksetzen"]),
     vol.Optional("tage", default=1): vol.All(vol.Coerce(int), vol.Range(min=1, max=30))}
)
@websocket_api.async_response
async def ws_tasks_set(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    try:
        c, _apt = _resolve(hass, msg) if msg.get("apartment_id") != ALL else (_targets(hass, msg)[0][0], None)
    except vol.Invalid as err:
        connection.send_error(msg["id"], "not_found", str(err))
        return
    if not _guard(connection, msg, [c], TASK_RIGHTS[msg["kategorie"]]):
        return
    state = await c.async_set_task(msg["key"], msg["aktion"], connection.user.name if connection.user else None, msg["tage"])
    connection.send_result(msg["id"], {"zustand": state})


# Feldnamen aus Smoobu-Pflichtfeld-Fehlern → Beschriftung der Maske
_FIELD_LABELS = {"firstName": "Vorname", "lastName": "Nachname", "email": "E-Mail", "phone": "Telefon", "address": "Adresse",
                 "street": "Straße", "postalCode": "PLZ", "location": "Ort", "country": "Land", "arrivalTime": "Ankunftszeit",
                 "notice": "Notiz", "adults": "Erwachsene"}
_TEXT = vol.Any(None, vol.All(str, vol.Length(max=200)))


@websocket_api.websocket_command(
    {
        vol.Required("type"): "smoobu/booking/create",
        **_TARGET,
        vol.Required("art"): vol.In(["sperre", "buchung"]),
        vol.Required("anreise"): str,
        vol.Required("abreise"): str,  # exklusiv (Abreisetag)
        vol.Optional("titel"): _TEXT, vol.Optional("notiz"): vol.Any(None, vol.All(str, vol.Length(max=2000))),
        vol.Optional("vorname"): _TEXT, vol.Optional("nachname"): _TEXT, vol.Optional("email"): _TEXT,
        vol.Optional("telefon"): _TEXT, vol.Optional("sprache"): vol.Any(None, vol.All(str, vol.Length(max=5))),
        vol.Optional("check_in"): vol.Any(None, vol.Match(r"^\d{2}:\d{2}$")),
        vol.Optional("check_out"): vol.Any(None, vol.Match(r"^\d{2}:\d{2}$")),  # v1.21.0b7: nur Sperre (optional)
        # v1.21.0b9: Anschrift (optional)
        vol.Optional("strasse"): _TEXT, vol.Optional("plz"): _TEXT, vol.Optional("ort"): _TEXT, vol.Optional("land"): _TEXT,
        vol.Optional("erwachsene"): vol.Any(None, vol.All(vol.Coerce(int), vol.Range(min=0, max=50))),
        vol.Optional("kinder"): vol.Any(None, vol.All(vol.Coerce(int), vol.Range(min=0, max=50))),
        vol.Optional("hund", default=False): bool,
        # v1.21.0b4: Hundeanzahl (ersetzt „hund“, das für ältere Karten bleibt) und angehakte Zusatzoptionen (Index)
        vol.Optional("hunde"): vol.Any(None, vol.All(vol.Coerce(int), vol.Range(min=0, max=20))),
        vol.Optional("extras", default=[]): vol.All([vol.All(vol.Coerce(int), vol.Range(min=0, max=50))], vol.Length(max=50)),
        vol.Optional("kanal_id"): vol.Any(None, vol.Coerce(int)),
        vol.Optional("preis"): vol.Any(None, vol.All(vol.Coerce(float), vol.Range(min=0, max=100000))),
        vol.Optional("bezahlt", default=False): bool,
        vol.Optional("anzahlung"): vol.Any(None, vol.All(vol.Coerce(float), vol.Range(min=0, max=100000))),
        vol.Optional("anzahlung_bezahlt", default=False): bool,
        vol.Optional("dry_run", default=True): bool,
    }
)
@websocket_api.async_response
async def ws_booking_create(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """v1.20.0b6: Sperre oder Direktbuchung über die Kalender-Maske anlegen (siehe neuanlage.py).

    dry_run = nur prüfen (Überschneidungen, Zeitraum) + Preisvorschlag und Kanalauswahl. Rechte: „belegung“,
    für Buchungen zusätzlich „gaeste“; Preis nur mit „finanzen“ sichtbar/änderbar (ohne: Vorschlag wird übernommen)."""
    try:
        c, apt = _resolve(hass, msg)
    except vol.Invalid as err:
        connection.send_error(msg["id"], "not_found", str(err))
        return
    booking = msg["art"] == "buchung"
    if not _guard(connection, msg, [c], "belegung") or (booking and not _guard(connection, msg, [c], "gaeste")):
        return
    finance = rechte.allowed(connection.user, c.config_entry.options, "finanzen")
    try:
        arrival, departure = date.fromisoformat(msg["anreise"][:10]).isoformat(), date.fromisoformat(msg["abreise"][:10]).isoformat()
    except ValueError:
        connection.send_error(msg["id"], "invalid_format", "Datum ungültig")
        return
    today = dt_util.now().date()
    records = c.records(apt)
    errors = neuanlage.check(arrival, departure, today)
    clash = neuanlage.conflicts(records, arrival, departure) if not errors else []
    if clash:
        errors.append("belegt")
    result: dict[str, Any] = {"moeglich": not errors, "gruende": errors, "konflikte": clash,
                              "naechte": max((date.fromisoformat(departure) - date.fromisoformat(arrival)).days, 0)}
    channels = neuanlage.direct_channels(c.records_all(), c.direct_channels)
    suggestion: dict[str, Any] = {"preis": None, "basis": None, "mindestaufenthalt": None}
    dogs = msg["hunde"] if msg.get("hunde") is not None else (1 if msg.get("hund") else 0)
    if booking and not errors:
        result["kanaele"] = channels
        extras = neuanlage.extras_from_options(c.config_entry.options)
        # Zusatzoptionen für die Maske (Beträge nur mit Recht „finanzen“)
        result["zusatzoptionen"] = [{"name": e["name"], "abrechnung": e["abrechnung"], "max": e["max"],
                                     **({"betrag": e["betrag"]} if finance else {})} for e in extras]
        guests = (msg.get("erwachsene") or 0) + (msg.get("kinder") or 0) or None
        user_id = int(c.config_entry.data.get(CONF_USER_ID) or 0)

        async def tool_price(count: int | None) -> tuple[float | None, str | None]:
            """Buchungstool-Preis (inkl. Smoobu-Regeln wie Endreinigung/Personen) und ggf. Smoobu-Hinweis."""
            try:
                avail = await c.client.check_availability(user_id, arrival, departure, apt, count)
            except (SmoobuError, TypeError, ValueError, AttributeError):
                return None, None
            prices, errs = avail.get("prices") or {}, avail.get("errorMessages") or {}
            price = (prices.get(str(apt)) or prices.get(apt) or {}).get("price")
            err = errs.get(str(apt)) or errs.get(apt)
            try:
                return (round(float(price), 2) if price is not None else None), (err or {}).get("message")
            except (TypeError, ValueError):
                return None, (err or {}).get("message")

        # v1.21.0b5: Buchungstool für 1 Person (Basis inkl. Endreinigung) und für alle Gäste → Personen-Aufpreis getrennt
        tool_one, hint_one = await tool_price(1)
        tool_all, hint = (tool_one, hint_one) if not guests or guests <= 1 else await tool_price(guests)
        if hint:
            result["hinweis_smoobu"] = hint
        estimated = False
        if tool_all is None and guests and guests > 1:
            two = (await tool_price(2))[0] if guests > 2 else None
            tool_all = neuanlage.estimate_guests(tool_one, two, guests)
            estimated = tool_all is not None
            result["hinweis_preis"] = "personen_geschaetzt" if estimated else "personen_fehlen"
        tool = tool_all if tool_all is not None else tool_one
        rates_total = None
        try:
            rp = neuanlage.rates_price(await c.client.get_rates(apt, arrival, (date.fromisoformat(departure) - timedelta(days=1)).isoformat()),
                                       arrival, departure)
            suggestion["mindestaufenthalt"] = rp["mindestaufenthalt"] if rp["mindestaufenthalt"] and rp["mindestaufenthalt"] > result["naechte"] else None
            rates_total = rp["preis"]
        except SmoobuError:
            pass
        calc = neuanlage.price_lines(result["naechte"], rates_total, tool_one, tool_all, max((guests or 1) - 1, 0), extras, dogs,
                                     msg.get("extras") or [], estimated)
        suggestion.update(preis=calc["summe"], basis="buchungstool" if tool is not None else ("tagespreise" if calc["summe"] is not None else None))
        result["mindestaufenthalt"] = suggestion["mindestaufenthalt"]
        if finance:
            result.update(preis_vorschlag=suggestion["preis"], preis_basis=suggestion["basis"], preis_positionen=calc["positionen"])
    if msg["dry_run"] or errors:
        connection.send_result(msg["id"], {**result, "gespeichert": False})
        return
    try:
        if booking:
            chan = msg.get("kanal_id") or channels[0]["id"]
            if chan not in {x["id"] for x in channels}:
                connection.send_error(msg["id"], "invalid_channel", "Nur Direktkanäle")
                return
            data = {k: msg.get(k) for k in ("vorname", "nachname", "email", "telefon", "sprache", "check_in", "erwachsene",
                                            "kinder", "hund", "notiz", "bezahlt", "anzahlung", "anzahlung_bezahlt",
                                            "strasse", "plz", "ort", "land")}
            data["hunde"] = dogs
            data["preis"] = msg.get("preis") if finance and msg.get("preis") is not None else suggestion["preis"]
            if not finance:
                data.update(anzahlung=None, bezahlt=False)
            body = neuanlage.booking_body(apt, chan, arrival, departure, data)
            try:
                res = await c.client.create_reservation(body)
            except SmoobuError as err:
                # v1.23.0b2: Buchung ohne konkrete Ankunftszeit – verlangt das Smoobu-Konto eine, Standard-Check-in
                # eintragen und in der Notiz vermerken, dass die Zeit noch offen ist
                if body.get("arrivalTime") or not any(m.split(".")[-1] == "arrivalTime" for m in block_missing_fields(err)):
                    raise
                body = neuanlage.with_default_arrival(body, c.default_checkin.strftime("%H:%M"))
                res = await c.client.create_reservation(body)
            await c.async_mark_own_booking((res or {}).get("id"))
            # v1.22.0b1 (#26): Anschrift zusätzlich lokal – ob Smoobu sie am Gast speichert, hängt vom Konto ab
            if (res or {}).get("id") and getattr(c, "addresses", None) is not None:
                await c.addresses.async_set_own(res["id"], {k: data.get(k) for k in ("strasse", "plz", "ort", "land")})
        else:
            chan = block_channel_id(c.records(apt)) or block_channel_id(c.records_all())
            if chan is None:
                connection.send_error(msg["id"], "no_block_channel", "Keine Sperrzeit in Smoobu gefunden, aus der die ID des Sperr-Kanals "
                                      "gelesen werden kann. Bitte einmal in Smoobu einen Zeitraum sperren.")
                return
            res = await c.client.create_block(neuanlage.block_body(apt, chan, arrival, departure, msg.get("titel"), msg.get("notiz"),
                                                                   msg.get("check_in"), msg.get("check_out")))
            await c.async_set_block_times((res or {}).get("id"), msg.get("check_in"), msg.get("check_out"))
    except SmoobuError as err:
        missing = block_missing_fields(err)
        if missing:
            names = ", ".join(_FIELD_LABELS.get(m.split(".")[-1], m) for m in missing)
            connection.send_error(msg["id"], "pflichtfelder", f"Smoobu verlangt: {names}")
        else:
            connection.send_error(msg["id"], "smoobu_error", str(err))
        return
    c.force_revenue_refresh = True
    await c.async_request_refresh()
    connection.send_result(msg["id"], {**result, "gespeichert": True, "id": (res or {}).get("id")})


@websocket_api.websocket_command(
    {vol.Required("type"): "smoobu/guests/search", **_TARGET, vol.Required("suche"): vol.All(str, vol.Length(max=100))}
)
@callback
def ws_guests_search(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """v1.21.0b3: Stammgast-Vorschlag für die Maske „＋ → Buchung“ (siehe gaeste.py).

    Sucht in allen Buchungen des Kontos der gewählten Wohnung (alle Wohnungen, Direkt + Portal). Recht „gaeste“."""
    try:
        c, _apt = _resolve(hass, msg)
    except vol.Invalid as err:
        connection.send_error(msg["id"], "not_found", str(err))
        return
    if not _guard(connection, msg, [c], "gaeste"):
        return
    records = c.records_all()
    if getattr(c, "addresses", None) is not None:  # v1.22.0b1 (#26): Anschrift aus Smoobu-Gast/eigener Eingabe
        records = [{**r, "adresse": c.addresses.known(r)["adresse"] if c.addresses.known(r)["quelle"] else None} for r in records]
    connection.send_result(msg["id"], {"treffer": gaeste.search(records, msg["suche"])})


@websocket_api.websocket_command(
    {
        vol.Required("type"): "smoobu/booking/move",
        **_TARGET,
        vol.Required("reservation_id"): vol.Coerce(int),
        vol.Required("anreise"): str,
        vol.Required("abreise"): str,  # exklusiv (Abreisetag)
        vol.Optional("wohnung_id"): vol.Coerce(int),  # Ziel-Unterkunft (Standard: bisherige)
        vol.Optional("preis"): vol.Any(None, vol.All(vol.Coerce(float), vol.Range(min=0, max=100000))),
        vol.Optional("dry_run", default=True): bool,
    }
)
@websocket_api.async_response
async def ws_booking_move(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """v1.18.0: Direktbuchung umbuchen (Zeitraum/Unterkunft), siehe umbuchung.py. dry_run = nur prüfen + Preisvorschlag."""
    try:
        c, _apt = _resolve(hass, msg)
    except vol.Invalid as err:
        connection.send_error(msg["id"], "not_found", str(err))
        return
    if not _guard(connection, msg, [c], "belegung"):
        return
    finance = rechte.allowed(connection.user, c.config_entry.options, "finanzen")
    rid = msg["reservation_id"]
    record = next((r for r in c.records_all() if r["id"] == rid), None)
    if record is None:
        connection.send_error(msg["id"], "not_found", f"Buchung {rid} nicht gefunden")
        return
    try:
        arrival, departure = date.fromisoformat(msg["anreise"][:10]).isoformat(), date.fromisoformat(msg["abreise"][:10]).isoformat()
    except ValueError:
        connection.send_error(msg["id"], "invalid_format", "Datum ungültig")
        return
    target = msg.get("wohnung_id") or record.get("wohnung_id")
    if not c.data or target not in c.data.apartments:
        connection.send_error(msg["id"], "not_found", f"Unterkunft {target} unbekannt")
        return
    today = dt_util.now().date()
    errors = umbuchung.check(record, c.records(target), arrival, departure, target, today)
    clash = umbuchung.conflicts(record, c.records(target), arrival, departure)
    if clash:
        errors.append("belegt")
    # Tagespreise für den Vorschlag (alte Nächte ggf. ohne Preis → anteilig)
    rates_new: dict[str, Any] = {}
    rates_old: dict[str, Any] = {}
    try:
        last_new = (date.fromisoformat(departure) - timedelta(days=1)).isoformat()
        last_old = (date.fromisoformat(record["abreise"]) - timedelta(days=1)).isoformat()
        if departure > arrival:
            rates_new = await c.client.get_rates(target, arrival, last_new)
        rates_old = await c.client.get_rates(record["wohnung_id"], record["anreise"], last_old)
    except SmoobuError:
        pass  # Vorschlag dann anteilig; Prüfung der Belegung läuft über die Buchungsdaten
    result: dict[str, Any] = {
        "moeglich": not errors, "gruende": errors, "konflikte": clash,
        "naechte": max((date.fromisoformat(departure) - date.fromisoformat(arrival)).days, 0),
        "naechte_alt": record["naechte"], "mindestaufenthalt": umbuchung.min_stay_hint(rates_new, arrival, departure),
        **(umbuchung.price_suggestion(record, arrival, departure, target, rates_old, rates_new) if finance else {}),
    }
    if msg["dry_run"] or errors:
        connection.send_result(msg["id"], {**result, "gespeichert": False})
        return
    if msg.get("preis") is not None and not finance:
        connection.send_error(msg["id"], "unauthorized", f"Keine Berechtigung: {rechte.RIGHTS['finanzen']}")
        return
    body: dict[str, Any] = {"arrivalDate": arrival, "departureDate": departure}
    if target != record.get("wohnung_id"):
        body["apartmentId"] = target
    try:
        await c.client.update_reservation(rid, body)
        raw = await c.client.get_reservation(rid)
    except SmoobuError as err:
        connection.send_error(msg["id"], "smoobu_error", str(err))
        return
    check = umbuchung.verify(raw or {}, arrival, departure, target)
    if not check["ok"]:
        # Smoobu hat die (nicht dokumentierte) Änderung nicht übernommen → nichts weiter ändern, klar melden
        connection.send_result(msg["id"], {**result, "gespeichert": False, "nicht_uebernommen": True, "smoobu": check["smoobu"]})
        return
    price_saved = False
    if msg.get("preis") is not None and msg["preis"] != record.get("brutto"):
        try:
            await c.client.update_reservation(rid, {"price": msg["preis"]})
            price_saved = True
        except SmoobuError as err:
            result["preis_fehler"] = str(err)
    c.force_revenue_refresh = True
    await c.async_request_refresh()
    connection.send_result(msg["id"], {**result, "gespeichert": True, "preis_gespeichert": price_saved})


@websocket_api.websocket_command(
    {
        vol.Required("type"): "smoobu/booking/address",
        **_TARGET,
        vol.Required("reservation_id"): vol.Coerce(int),
        vol.Optional("strasse"): _TEXT, vol.Optional("plz"): _TEXT, vol.Optional("ort"): _TEXT, vol.Optional("land"): _TEXT,
    }
)
@websocket_api.async_response
async def ws_booking_address(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """Anschrift einer Buchung eintragen (v1.21.0b9, ab v1.22.0b1 lokal – Issue #26).

    Smoobu nimmt beim Ändern einer Buchung keine Anschrift an und Gäste sind per API nur lesbar. Die Anschrift
    wird deshalb in der Integration gespeichert (Vorrang vor Smoobu, auch für Lexware) und geht nicht nach Smoobu
    zurück. Alle Felder leer = eigene Anschrift löschen (wieder die aus Smoobu). Auch bei Portalbuchungen
    (für die Rechnung), nicht bei Sperren."""
    try:
        c, _apt = _resolve(hass, msg)
    except vol.Invalid as err:
        connection.send_error(msg["id"], "not_found", str(err))
        return
    # v1.21.0b21: Ändern braucht zusätzlich „belegung“ (Rolle „Lesen“ hat nur „gaeste“)
    if not _guard(connection, msg, [c], "gaeste") or not _guard(connection, msg, [c], "belegung"):
        return
    rid = msg["reservation_id"]
    record = next((r for r in c.records_all() if r["id"] == rid), None)
    if record is None:
        connection.send_error(msg["id"], "not_found", f"Buchung {rid} nicht gefunden")
        return
    if record.get("blockiert"):
        connection.send_error(msg["id"], "not_supported", "Sperrzeiten haben keine Anschrift")
        return
    wanted = {k: str(msg.get(k) or "").strip() for k in ("strasse", "plz", "ort", "land")}
    user = await hass.auth.async_get_user(connection.user.id) if connection.user else None
    await c.addresses.async_set_own(rid, wanted, user.name if user else None)
    info = await c.addresses.async_for_booking({"id": rid, "guestId": record.get("gast_id")})
    connection.send_result(msg["id"], {"gespeichert": True, "adresse": info["adresse"], "quelle": info["quelle"]})


# ---------------------------------------------------------------------------
# Reinigungsboard (v1.19.0, Wunsch Betreiber 20.11.2026) – Logik und Rechte in reinigung.py
# v1.20.0: lesbare Meldungen für „Reinigung planen“ (die Karte übersetzt sie ins Englische)
CLEANING_MESSAGES = {
    "fotos_fehlen": "Erst die Pflicht-Fotos der Prüfpunkte machen",
    "out_of_range": "Reinigungstag nur von der Abreise bis zur nächsten Anreise möglich",
    "already_done": "Reinigung ist schon erledigt",
    "invalid_date": "Ungültiges Datum",
    "block_failed": "Sperre in Smoobu konnte nicht angepasst werden – Planung unverändert",
    "no_block_channel": "Keine Sperrzeit in Smoobu gefunden, aus der die ID des Sperr-Kanals gelesen werden kann. Bitte einmal in Smoobu einen Zeitraum sperren.",
}
# ---------------------------------------------------------------------------
def _cleaning_guard(connection, msg, coords, *rights: str) -> bool:
    """Mindestens eines der Rechte in jedem beteiligten Konto (sonst „unauthorized“)."""
    for c in dict.fromkeys(coords):
        have = rechte.rights_of(connection.user, c.config_entry.options)
        if not any(r in have for r in rights):
            connection.send_error(msg["id"], "unauthorized", f"Keine Berechtigung: {rechte.RIGHTS[rights[0]]}")
            return False
        if c.cleaning is None:
            connection.send_error(msg["id"], "not_loaded", "Reinigungsboard nicht geladen")
            return False
        if not rechte.module_on(c.config_entry.options, "reinigung"):  # v1.19.0b10
            connection.send_error(msg["id"], "module_off", "Modul Reinigung ist ausgeschaltet")
            return False
    return True


def _apartments_by_coord(pairs) -> dict[Any, list[int]]:
    out: dict[Any, list[int]] = {}
    for c, a in pairs:
        out.setdefault(c, []).append(a)
    return out


@websocket_api.websocket_command({vol.Required("type"): "smoobu/cleaning/get", **_TARGET,
                                  # v1.19.1: nur die Reinigung nach dieser Buchung, ohne Zeitfenster (Buchungsdetails)
                                  vol.Optional("reservation_id"): vol.Coerce(int)})
@websocket_api.async_response
async def ws_cleaning_get(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """Reinigungen (−7 bis +60 Tage) mit Zuweisung/Status; Benutzerliste nur für „reinigung_zuweisen“."""
    try:
        pairs = _targets(hass, msg)
    except vol.Invalid as err:
        connection.send_error(msg["id"], "not_found", str(err))
        return
    if not _cleaning_guard(connection, msg, [c for c, _ in pairs], "reinigung", "reinigung_zuweisen"):
        return
    codes = all_codes(hass)
    items: list[dict[str, Any]] = []
    users: dict[str, dict[str, Any]] = {}
    can_assign = can_take = True
    for c, apts in _apartments_by_coord(pairs).items():
        eid = c.config_entry.entry_id
        for x in await c.cleaning.items(apts, connection.user, msg.get("reservation_id")):
            items.append({**x, "entry_id": eid, "kuerzel": codes.get((eid, x["wohnung_id"]), "")})
        have = rechte.rights_of(connection.user, c.config_entry.options)
        can_assign &= "reinigung_zuweisen" in have
        can_take &= "reinigung" in have
        if "reinigung_zuweisen" in have:
            for u in await c.cleaning.cleaners():
                users.setdefault(u["id"], u)
    items.sort(key=lambda x: (x["datum"], x["check_out"] or "", x["key"]))
    connection.send_result(msg["id"], {
        "reinigungen": items, "benutzer": list(users.values()), "ich": connection.user.id if connection.user else None,
        "darf_zuweisen": can_assign, "darf_uebernehmen": can_take, "heute": dt_util.now().date().isoformat(),
        # v1.19.0: Standard-Reinigungszeit (Platzhalter für die gebuchte Dauer)
        "standard_minuten": int(float(next(iter(_apartments_by_coord(pairs))).config_entry.options.get("cost_cleaning_minutes", 60)))})


@websocket_api.websocket_command(
    {vol.Required("type"): "smoobu/cleaning/set", vol.Required("entry_id"): str,
     vol.Required("key"): vol.All(str, vol.Length(max=60)), vol.Required("aktion"): vol.In(CLEANING_ACTIONS),
     vol.Optional("benutzer_id"): vol.Any(None, vol.All(str, vol.Length(max=64))),
     # v1.19.0: Aktion „dauer“ – gebuchte Reinigungszeit in Minuten (None = Standard)
     vol.Optional("minuten"): vol.Any(None, vol.All(vol.Coerce(int), vol.Range(min=1, max=600))),
     # v1.20.0: Aktion „planen“ – Reinigungstag (JJJJ-MM-TT; leer = Abreisetag)
     vol.Optional("datum"): vol.Any(None, vol.All(str, vol.Length(max=10)))}
)
@websocket_api.async_response
async def ws_cleaning_set(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    try:
        c = next(cc for cc, _ in _targets(hass, {"entry_id": msg["entry_id"], "apartment_id": ALL}))
    except (vol.Invalid, StopIteration):
        connection.send_error(msg["id"], "not_found", "Konto nicht gefunden")
        return
    if not _cleaning_guard(connection, msg, [c], "reinigung", "reinigung_zuweisen"):
        return
    try:
        state = await c.cleaning.async_set(msg["key"], msg["aktion"], connection.user, msg.get("benutzer_id"), msg.get("minuten"),
                                             msg.get("datum"))
    except CleaningError as err:
        connection.send_error(msg["id"], "unauthorized" if err.code in ("unauthorized", "not_yours", "already_assigned") else err.code,
                              CLEANING_MESSAGES.get(err.code, err.code))
        return
    connection.send_result(msg["id"], {"zustand": state})


@websocket_api.websocket_command(
    {vol.Required("type"): "smoobu/cleaning/bulk", vol.Required("entry_id"): str,
     vol.Required("benutzer_id"): vol.All(str, vol.Length(max=64)), vol.Required("bis"): str,
     vol.Optional("von"): str, vol.Optional("ersetzen"): vol.Any(None, vol.All(str, vol.Length(max=64)))}
)
@websocket_api.async_response
async def ws_cleaning_bulk(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """v1.19.1b2: alle offenen vergangenen Reinigungen bis „bis“ (ab „von“) gesammelt nachtragen (ohne Push).

    „ersetzen“: bereits erledigte dieser Person mit umschreiben. Person auch „unbekannt“."""
    try:
        c = next(cc for cc, _ in _targets(hass, {"entry_id": msg["entry_id"], "apartment_id": ALL}))
        bis = _date(msg["bis"]).isoformat()
        von = _date(msg["von"]).isoformat() if msg.get("von") else None
    except (vol.Invalid, StopIteration, ValueError):
        connection.send_error(msg["id"], "not_found", "Konto oder Datum ungültig")
        return
    if not _cleaning_guard(connection, msg, [c], "reinigung_zuweisen"):
        return
    try:
        res = await c.cleaning.async_bulk(connection.user, msg["benutzer_id"], bis, von, msg.get("ersetzen"))
    except CleaningError as err:
        connection.send_error(msg["id"], "unauthorized" if err.code == "unauthorized" else err.code, err.code)
        return
    connection.send_result(msg["id"], res)


# v1.21.0b2 (BETA): Arbeitszeiten und Abwesenheiten je Reinigungskraft – eigene für alle mit Recht „reinigung“,
# alle für „reinigung_zuweisen“ (Logik und Prüfung in reinigung.py)
CLEANING_TIME_MESSAGES = {"invalid_time": "Uhrzeit ungültig (von vor bis, HH:MM)", "invalid_day": "Wochentag ungültig",
                          "invalid_absence": "Abwesenheit: Datum ungültig oder bis vor von", "invalid": "Ungültige Angaben",
                          "invalid_user": "Person hat kein Recht „Reinigung übernehmen“"}


@websocket_api.websocket_command({vol.Required("type"): "smoobu/cleaning/times/get", vol.Required("entry_id"): str})
@websocket_api.async_response
async def ws_cleaning_times_get(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    try:
        c = next(cc for cc, _ in _targets(hass, {"entry_id": msg["entry_id"], "apartment_id": ALL}))
    except (vol.Invalid, StopIteration):
        connection.send_error(msg["id"], "not_found", "Konto nicht gefunden")
        return
    if not _cleaning_guard(connection, msg, [c], "reinigung", "reinigung_zuweisen"):
        return
    connection.send_result(msg["id"], {"zeiten": c.cleaning.availability(connection.user), "ich": connection.user.id if connection.user else None})


@websocket_api.websocket_command(
    {vol.Required("type"): "smoobu/cleaning/times/set", vol.Required("entry_id"): str,
     vol.Optional("benutzer_id"): vol.Any(None, vol.All(str, vol.Length(max=64))), vol.Required("zeiten"): dict}
)
@websocket_api.async_response
async def ws_cleaning_times_set(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    try:
        c = next(cc for cc, _ in _targets(hass, {"entry_id": msg["entry_id"], "apartment_id": ALL}))
    except (vol.Invalid, StopIteration):
        connection.send_error(msg["id"], "not_found", "Konto nicht gefunden")
        return
    if not _cleaning_guard(connection, msg, [c], "reinigung", "reinigung_zuweisen"):
        return
    try:
        res = await c.cleaning.async_set_availability(connection.user, msg.get("benutzer_id"), msg["zeiten"])
    except CleaningError as err:
        connection.send_error(msg["id"], err.code, CLEANING_TIME_MESSAGES.get(err.code, err.code))
        return
    connection.send_result(msg["id"], {"zeiten": res})


@websocket_api.websocket_command(
    {vol.Required("type"): "smoobu/cleaning/stats", **_TARGET, vol.Required("start"): str, vol.Required("end"): str}
)
@websocket_api.async_response
async def ws_cleaning_stats(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """Statistik-Modul „Reinigung“: wer hat wann welche Wohnung gereinigt (Statistik-Seite bzw. Zuweisende)."""
    try:
        pairs = _targets(hass, msg)
        start, end = _date(msg["start"]).isoformat(), _date(msg["end"]).isoformat()
    except (vol.Invalid, ValueError) as err:
        connection.send_error(msg["id"], "not_found", str(err))
        return
    if not _cleaning_guard(connection, msg, [c for c, _ in pairs], "finanzen", "reinigung_zuweisen"):
        return
    codes = all_codes(hass)
    parts = []
    for c, apts in _apartments_by_coord(pairs).items():
        eid = c.config_entry.entry_id
        parts.append(await c.cleaning.async_stats(apts, start, end, {a: codes.get((eid, a), "") for a in apts}))
    if len(parts) == 1:
        connection.send_result(msg["id"], parts[0])
        return
    # Mehrere Konten: zusammenführen (selten; Personen gleichen Namens werden addiert)
    from .reinigung import merge_stats
    connection.send_result(msg["id"], merge_stats(parts))


# ---------------------------------------------------------------------------
# Nebenkostenabrechnung (v1.19.0) – Upload per HTTP (Datei), Rest per WebSocket; Logik in nebenkosten.py
# ---------------------------------------------------------------------------
from aiohttp import web  # noqa: E402

from homeassistant.components.http import HomeAssistantView  # noqa: E402
from homeassistant.helpers.http import KEY_HASS  # noqa: E402


def _bills(hass: HomeAssistant, entry_id: str, user: Any):
    """Belege eines Kontos, nur mit Recht „einstellungen“ (sonst None)."""
    entry = hass.config_entries.async_get_entry(entry_id)
    c = getattr(entry, "runtime_data", None) if entry and entry.domain == DOMAIN else None
    if c is None or getattr(c, "bills", None) is None or not rechte.allowed(user, entry.options, "einstellungen") or user is None:
        return None
    if not rechte.module_on(entry.options, "kosten"):  # v1.19.0b10: Modul Kosten aus
        return None
    return c.bills


class NebenkostenUploadView(HomeAssistantView):
    """POST multipart (Feld „datei“) → speichern und sofort auswerten. Antwort: Beleg mit Auswertung/Fehler."""

    url = "/api/smoobu/nebenkosten/{entry_id}"
    name = "api:smoobu:nebenkosten"
    requires_auth = True

    async def post(self, request: web.Request, entry_id: str) -> web.Response:
        hass = request.app[KEY_HASS]
        user = request.get("hass_user")
        bills = _bills(hass, entry_id, user)
        if bills is None:
            return self.json_message("Keine Berechtigung: Einstellungen ändern", 403)
        reader = await request.multipart()
        field = await reader.next()
        if field is None or field.name != "datei":
            return self.json_message("Feld „datei“ fehlt", 400)
        chunks, size = [], 0
        from .nebenkosten import MAX_BYTES
        while chunk := await field.read_chunk(256 * 1024):
            size += len(chunk)
            if size > MAX_BYTES:
                return self.json_message("Datei größer als 15 MB", 413)
            chunks.append(chunk)
        try:
            from urllib.parse import unquote  # Browser/aiohttp kodieren Leerzeichen und Umlaute im Dateinamen
            item = await bills.add(unquote(field.filename or "beleg.pdf"), b"".join(chunks), user.name)
        except ValueError as err:
            return self.json_message({"invalid_type": "Nur PDF, JPG oder PNG", "invalid_size": "Datei leer oder zu groß"}.get(str(err), str(err)), 400)
        try:
            item = await bills.analyse(item["id"])
        except Exception as err:  # noqa: BLE001 – Beleg bleibt gespeichert, Auswertung kann wiederholt werden
            item = {**item, "fehler": str(err)}
        return self.json(item)


@websocket_api.websocket_command({vol.Required("type"): "smoobu/nebenkosten/list", vol.Required("entry_id"): str})
@websocket_api.async_response
async def ws_bills_list(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    bills = _bills(hass, msg["entry_id"], connection.user)
    if bills is None:
        connection.send_error(msg["id"], "unauthorized", f"Keine Berechtigung: {rechte.RIGHTS['einstellungen']}")
        return
    connection.send_result(msg["id"], {"belege": await bills.list()})


@websocket_api.websocket_command({vol.Required("type"): "smoobu/nebenkosten/analyse", vol.Required("entry_id"): str,
                                  vol.Required("beleg_id"): vol.All(str, vol.Length(max=60))})
@websocket_api.async_response
async def ws_bills_analyse(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    bills = _bills(hass, msg["entry_id"], connection.user)
    if bills is None:
        connection.send_error(msg["id"], "unauthorized", f"Keine Berechtigung: {rechte.RIGHTS['einstellungen']}")
        return
    try:
        connection.send_result(msg["id"], {"beleg": await bills.analyse(msg["beleg_id"])})
    except Exception as err:  # noqa: BLE001
        connection.send_error(msg["id"], "analyse_failed", str(err))


@websocket_api.websocket_command({vol.Required("type"): "smoobu/nebenkosten/delete", vol.Required("entry_id"): str,
                                  vol.Required("beleg_id"): vol.All(str, vol.Length(max=60))})
@websocket_api.async_response
async def ws_bills_delete(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    bills = _bills(hass, msg["entry_id"], connection.user)
    if bills is None:
        connection.send_error(msg["id"], "unauthorized", f"Keine Berechtigung: {rechte.RIGHTS['einstellungen']}")
        return
    await bills.delete(msg["beleg_id"])
    connection.send_result(msg["id"], {"belege": await bills.list()})


@websocket_api.websocket_command({vol.Required("type"): "smoobu/energie/leerstand", **_TARGET,
                                  vol.Required("start"): str, vol.Required("end"): str})
@callback
def ws_energy_vacancy(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """v1.19.0: gemessener Leerstand-Strom im Zeitraum (Fixkosten, nicht im Deckungsbeitrag – Modus „separat“)."""
    from .energie import vacancy_costs

    try:
        pairs = _targets(hass, msg)
        start, end = _date(msg["start"]), _date(msg["end"])
    except (vol.Invalid, ValueError) as err:
        connection.send_error(msg["id"], "not_found", str(err))
        return
    if not _guard(connection, msg, [c for c, _ in pairs], "finanzen"):
        return
    if not any(rechte.module_on(c.config_entry.options, "kosten") for c, _ in pairs):  # v1.19.0b10
        connection.send_error(msg["id"], "module_off", "Modul Kosten ist ausgeschaltet")
        return
    out: dict[str, dict[str, Any]] = {}
    modes = set()
    for c, apt in pairs:
        for kind, res in ((c.data.energy if c.data else {}).get(apt) or {}).items():
            modes.add(res.get("leerstand_modus") or "separat")
            v = vacancy_costs(res, start, end)
            o = out.setdefault(kind, {"menge": 0.0, "kosten": 0.0, "einheit": res.get("einheit") or ""})
            o["menge"] = round(o["menge"] + v["kwh"], 2)
            o["kosten"] = round(o["kosten"] + v["kosten"], 2)
    total = round(sum(o["kosten"] for o in out.values()), 2)
    connection.send_result(msg["id"], {"gemessen": bool(out), "arten": out, "kosten": total,
                                       "kwh": (out.get("strom") or {}).get("menge", 0.0),
                                       "modus": "anteilig" if modes == {"anteilig"} else "separat"})


# ---------------------------------------------------------------------------
# Türcodes (v1.19.0) – Logik in tuercode.py
# ---------------------------------------------------------------------------
def _door_state(item: dict[str, Any] | None) -> dict[str, Any] | None:
    """Türcode-Eintrag ohne den Code (HACS-Review: Codes nie an die Oberfläche)."""
    return {k: v for k, v in item.items() if k != "code"} if item else None


@websocket_api.websocket_command({vol.Required("type"): "smoobu/doorcode/get", **_TARGET, vol.Required("reservation_id"): vol.Coerce(int)})
@websocket_api.require_admin
@callback
def ws_doorcode_get(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """Stand des Türcodes einer Buchung, ohne den Code selbst (nur Admins); `aktiv` = Türcodes eingeschaltet."""
    try:
        c, _apt = _resolve(hass, msg)
    except vol.Invalid as err:
        connection.send_error(msg["id"], "not_found", str(err))
        return
    if not _guard(connection, msg, [c], "gaeste"):
        return
    doors = getattr(c, "doorcodes", None)
    lock = doors._lock_cfg(_apt) if doors else {"typ": "kein"}  # noqa: SLF001
    connection.send_result(msg["id"], {"aktiv": bool(doors and doors.enabled), "stand": _door_state(doors.for_booking(msg["reservation_id"])) if doors else None,
                                       "schloss": lock.get("typ", "kein"),
                                       "statisch": bool(doors and doors.static_mode(_apt)),
                                       "in_notiz": bool(c.config_entry.options.get("door_code_note", True))})


@websocket_api.websocket_command({vol.Required("type"): "smoobu/doorcode/tasks", **_TARGET})
@callback
def ws_doorcode_tasks(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """v1.20.0: Hinweise zum statischen Türcode für „Wartet auf dich“ (Recht „einstellungen“ – dort wird er gepflegt)."""
    try:
        pairs = _targets(hass, msg)
    except vol.Invalid as err:
        connection.send_error(msg["id"], "not_found", str(err))
        return
    if not _guard(connection, msg, [c for c, _ in pairs], "einstellungen"):
        return
    out = []
    by_coord: dict[Any, set[Any]] = {}
    for c, apt in pairs:
        by_coord.setdefault(c, set()).add(apt)
    for c, apts in by_coord.items():
        doors = getattr(c, "doorcodes", None)
        for h in doors.hints() if doors else []:
            if h["wohnung_id"] not in apts:
                continue
            rec = next((r for r in c.records_all() if r["id"] == h.get("buchung_id")), {}) if h.get("buchung_id") else {}
            out.append({**h, "entry_id": c.config_entry.entry_id, "gast": rec.get("gast"), "kuerzel": c.apartment_code(h["wohnung_id"])})
    connection.send_result(msg["id"], {"aufgaben": out})


@websocket_api.websocket_command({vol.Required("type"): "smoobu/guestprefs/get", **_TARGET, vol.Required("reservation_id"): vol.Coerce(int)})
@callback
def ws_guestprefs_get(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """v1.21.0b11 (BETA „stammgast_vorlieben“, #18): Einwilligung, Vorlieben, Wunschtemperatur des Gastes einer Buchung."""
    try:
        c, _apt = _resolve(hass, msg)
    except vol.Invalid as err:
        connection.send_error(msg["id"], "not_found", str(err))
        return
    if not _guard(connection, msg, [c], "gaeste"):
        return
    try:
        connection.send_result(msg["id"], c.guestprefs.get(msg["reservation_id"]))
    except (KeyError, AttributeError):
        connection.send_error(msg["id"], "not_found", f"Buchung {msg['reservation_id']} nicht gefunden")


@websocket_api.websocket_command(
    {
        vol.Required("type"): "smoobu/guestprefs/set",
        **_TARGET,
        vol.Required("reservation_id"): vol.Coerce(int),
        vol.Required("einwilligung"): bool,
        vol.Optional("vorlieben"): vol.Any(None, vol.All(str, vol.Length(max=500))),
        vol.Optional("temperatur"): vol.Any(None, vol.All(vol.Coerce(float), vol.Range(min=5, max=30))),
    }
)
@websocket_api.async_response
async def ws_guestprefs_set(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """v1.21.0b11: speichern (nur mit Einwilligung); einwilligung=False löscht alle Daten dieses Gastes.
    v1.21.0b21: Schreiben zusätzlich mit „belegung“ (Rolle „Lesen“ darf nur sehen)."""
    try:
        c, _apt = _resolve(hass, msg)
    except vol.Invalid as err:
        connection.send_error(msg["id"], "not_found", str(err))
        return
    if not _guard(connection, msg, [c], "gaeste") or not _guard(connection, msg, [c], "belegung"):
        return
    try:
        res = await c.guestprefs.set(msg["reservation_id"], msg["einwilligung"], msg.get("vorlieben"), msg.get("temperatur"))
    except (KeyError, AttributeError):
        connection.send_error(msg["id"], "not_found", f"Buchung {msg['reservation_id']} nicht gefunden")
        return
    except ValueError:
        connection.send_error(msg["id"], "invalid_format", "Temperatur außerhalb 5–30 °C")
        return
    connection.send_result(msg["id"], res)


@websocket_api.websocket_command({vol.Required("type"): "smoobu/guestprefs/upcoming", **_TARGET})
@callback
def ws_guestprefs_upcoming(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """v1.21.0b11: Anreisen der nächsten 7 Tage mit Vorlieben („Vorbereiten“) – ohne Namen, Recht „belegung_sehen“."""
    try:
        pairs = _targets(hass, msg)
    except vol.Invalid as err:
        connection.send_error(msg["id"], "not_found", str(err))
        return
    if not _guard(connection, msg, [c for c, _ in pairs], "belegung_sehen"):
        return
    today = dt_util.now().date()
    out = []
    seen: set[Any] = set()
    for c, apt in pairs:
        gp = getattr(c, "guestprefs", None)
        if gp is None or c in seen:
            continue
        seen.add(c)
        apts = {a for cc, a in pairs if cc is c}
        out += [{**x, "entry_id": c.config_entry.entry_id, "kuerzel": c.apartment_code(x["wohnung_id"])}
                for x in gp.upcoming(today) if x["wohnung_id"] in apts]
    connection.send_result(msg["id"], {"vorbereiten": sorted(out, key=lambda x: x["anreise"])})


@websocket_api.websocket_command({vol.Required("type"): "smoobu/guide/get", **_TARGET, vol.Required("reservation_id"): vol.Coerce(int)})
@websocket_api.require_admin
@callback
def ws_guide_get(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """v1.21.0b12 (#1): Stand der Gästemappe einer Buchung (nur Admins), ohne Link – der ist nur beim Erzeugen bekannt."""
    try:
        c, _apt = _resolve(hass, msg)
    except vol.Invalid as err:
        connection.send_error(msg["id"], "not_found", str(err))
        return
    guide = getattr(c, "guide", None)
    try:
        connection.send_result(msg["id"], guide.info(msg["reservation_id"]) if guide else {"aktiv": False})
    except KeyError:
        connection.send_error(msg["id"], "not_found", f"Buchung {msg['reservation_id']} nicht gefunden")


@websocket_api.websocket_command({vol.Required("type"): "smoobu/guide/link", **_TARGET, vol.Required("reservation_id"): vol.Coerce(int)})
@websocket_api.require_admin
@websocket_api.async_response
async def ws_guide_link(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """HACS-Review: neuen Link zur Gästemappe erzeugen (nur Admins). Er wird genau einmal ausgeliefert."""
    try:
        c, _apt = _resolve(hass, msg)
    except vol.Invalid as err:
        connection.send_error(msg["id"], "not_found", str(err))
        return
    guide = getattr(c, "guide", None)
    try:
        possible = bool(guide and guide.info(msg["reservation_id"]).get("link_moeglich"))
    except KeyError:
        possible = False
    if not possible:
        connection.send_error(msg["id"], "not_available", "Für diese Buchung ist kein Link möglich")
        return
    connection.send_result(msg["id"], {"link": await guide.issue_link(msg["reservation_id"])})


@websocket_api.websocket_command({vol.Required("type"): "smoobu/guide/preview", vol.Required("entry_id"): str,
                                  vol.Required("apartment_id"): vol.Coerce(int)})
@websocket_api.require_admin
@websocket_api.async_response
async def ws_guide_preview(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """v1.21.0b15: Testansicht der Gästemappe je Wohnung (nur Admins) – neuer Vorschau-Link mit Beispielgast."""
    entry = hass.config_entries.async_get_entry(msg["entry_id"])
    c = getattr(entry, "runtime_data", None) if entry and entry.domain == DOMAIN else None
    if c is None:
        connection.send_error(msg["id"], "not_found", "Konto nicht gefunden")
        return
    guide = getattr(c, "guide", None)
    if guide is None or not guide.enabled:
        connection.send_result(msg["id"], {"link": None, "grund": "aus"})
        return
    link = await guide.preview_link(msg["apartment_id"])
    connection.send_result(msg["id"], {"link": link, "grund": None if link else "keine_url"})


@websocket_api.websocket_command({vol.Required("type"): "smoobu/doorcode/renew", **_TARGET, vol.Required("reservation_id"): vol.Coerce(int)})
@websocket_api.require_admin
@websocket_api.async_response
async def ws_doorcode_renew(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    try:
        c, _apt = _resolve(hass, msg)
    except vol.Invalid as err:
        connection.send_error(msg["id"], "not_found", str(err))
        return
    if not _guard(connection, msg, [c], "belegung"):
        return
    doors = getattr(c, "doorcodes", None)
    if not doors or not doors.enabled:
        connection.send_error(msg["id"], "disabled", "Türcodes sind in den Einstellungen aus")
        return
    try:
        connection.send_result(msg["id"], {"stand": _door_state(await doors.renew(msg["reservation_id"]))})
    except ValueError as err:
        # v1.19.0b2: statischer Code (Schlüsseltresor) wird nur in den Einstellungen geändert
        connection.send_error(msg["id"], "static_code" if str(err) == "statisch" else "not_found", str(err))


@websocket_api.websocket_command({vol.Required("type"): "smoobu/focus"})
@callback
def ws_focus(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """v1.19.0b7: Fokus-Modus des angemeldeten Benutzers (für jeden Benutzer abrufbar, verrät nur den eigenen
    Zustand). Erstes Konto mit Fokus-Rolle gewinnt; ohne Fokus: {"aktiv": false}."""
    for entry in hass.config_entries.async_entries(DOMAIN):
        focus = rechte.focus_of(connection.user, entry.options)
        if focus:
            connection.send_result(msg["id"], {"aktiv": True, **focus})
            return
    connection.send_result(msg["id"], {"aktiv": False})


@websocket_api.websocket_command({
    vol.Required("type"): "smoobu/guide",
    vol.Optional("entry_id"): str,
    vol.Required("user_id"): str,
    vol.Optional("sprache"): vol.In(zugang.LANGS),
    vol.Optional("kontakt_name"): vol.All(str, vol.Length(max=60)),
    vol.Optional("kontakt_telefon"): vol.All(str, vol.Length(max=40)),
})
@websocket_api.async_response
async def ws_guide(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """v1.20.0b4: Zugangs-Anleitung als Text (zugang.py). Nur wer die Smoobu-Einstellungen ändern darf; Sprache
    und Ansprechpartner aus der Karte (Entwurf) haben Vorrang vor den gespeicherten Optionen."""
    entry = _settings_entry(hass, connection, msg)
    if entry is None:
        connection.send_error(msg["id"], "unauthorized", "Keine Berechtigung für die Smoobu-Einstellungen")
        return
    try:
        result = await zugang.async_guide(hass, entry, msg["user_id"], connection.user, msg.get("sprache"),
                                          msg.get("kontakt_name"), msg.get("kontakt_telefon"))
    except zugang.GuideError as err:
        connection.send_error(msg["id"], str(err), str(err))
        return
    connection.send_result(msg["id"], result)


# ---------------------------------------------------------------------------
# Lexware Office (v1.20.0, BETA) – Logik in lexware*.py
# ---------------------------------------------------------------------------
_LEX_OV = vol.Schema({
    vol.Optional("hunde"): vol.Any(None, vol.All(vol.Coerce(int), vol.Range(min=0, max=20))),
    vol.Optional("rabatt"): vol.All(vol.Coerce(float), vol.Range(min=0, max=99)),
    vol.Optional("ist_firma"): bool,
    vol.Optional("firma"): vol.All(str, vol.Length(max=120)),
    vol.Optional("anrede"): vol.In(("", "herr", "frau")),
    vol.Optional("gruppe"): vol.In(("direkt", "portal")),
    vol.Optional("neu"): bool,
    # v1.23.0b3: Positionen entfernen (Regel-Index) und hinzufügen (Lexware-Artikel)
    vol.Optional("entfernen"): vol.All([vol.Coerce(int)], vol.Length(max=50)),
    vol.Optional("extra"): vol.All([{vol.Required("artikel"): vol.All(str, vol.Length(max=60)),
                                     vol.Optional("menge"): vol.All(vol.Coerce(float), vol.Range(min=0, max=1000)),
                                     vol.Optional("einzel"): vol.Any(None, vol.All(vol.Coerce(float), vol.Range(min=-100000, max=100000))),
                                     vol.Optional("zusaetzlich"): bool}], vol.Length(max=10)),
    vol.Optional("zeilen"): {vol.Coerce(str): {vol.Optional("menge"): vol.Any(None, vol.Coerce(float)),
                                                vol.Optional("einzel"): vol.Any(None, vol.Coerce(float))}},
})


def _lex(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any], right: str):
    """Coordinator + Lexware-Modul oder Fehler senden (None)."""
    try:
        c, _apt = _resolve(hass, msg)
    except vol.Invalid as err:
        connection.send_error(msg["id"], "not_found", str(err))
        return None, None
    if not _guard(connection, msg, [c], right):
        return None, None
    return c, getattr(c, "lexware", None)


@websocket_api.websocket_command({vol.Required("type"): "smoobu/lexware/status", **_TARGET, vol.Required("reservation_id"): vol.Coerce(int)})
@callback
def ws_lexware_status(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """Rechnungs-/Zahlungsstand einer Buchung (Recht „finanzen“). `aktiv` = Modul an."""
    c, lex = _lex(hass, connection, msg, "finanzen")
    if c is None:
        return
    on = bool(lex and lex.enabled)
    from .lexware import paid_meaning  # noqa: PLC0415

    rec = next((r for r in c.records_all() if r.get("id") == msg["reservation_id"]), {}) or {}
    group = "direkt" if rec.get("gruppe") == "Direkt" else "portal"
    connection.send_result(msg["id"], {
        "aktiv": on, "testmodus": bool(lex and lex.mock),
        # Bedeutung des Smoobu-Hakens „bezahlt“ (gilt auch ohne Lexware: Beschriftung der Buttons)
        "gruppe": group, "bedeutung": paid_meaning(c.config_entry.options, group),
        "stand": lex.evaluate(msg["reservation_id"]) if on else None,
        "darf_erstellen": rechte.allowed(connection.user, c.config_entry.options, "rechnungen"),
    })


@websocket_api.websocket_command({vol.Required("type"): "smoobu/lexware/preview", **_TARGET, vol.Required("reservation_id"): vol.Coerce(int),
                                  vol.Optional("overrides", default={}): _LEX_OV})
@websocket_api.async_response
async def ws_lexware_preview(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    c, lex = _lex(hass, connection, msg, "rechnungen")
    if c is None:
        return
    if not lex or not lex.enabled:
        connection.send_error(msg["id"], "disabled", "Lexware ist in den Einstellungen aus")
        return
    try:
        connection.send_result(msg["id"], await lex.preview(msg["reservation_id"], msg["overrides"]))
    except ValueError as err:
        connection.send_error(msg["id"], "invalid", str(err))


@websocket_api.websocket_command({vol.Required("type"): "smoobu/lexware/create", **_TARGET, vol.Required("reservation_id"): vol.Coerce(int),
                                  vol.Optional("overrides", default={}): _LEX_OV, vol.Optional("contact_id"): vol.Any(None, str)})
@websocket_api.async_response
async def ws_lexware_create(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    c, lex = _lex(hass, connection, msg, "rechnungen")
    if c is None:
        return
    if not lex or not lex.enabled:
        connection.send_error(msg["id"], "disabled", "Lexware ist in den Einstellungen aus")
        return
    try:
        connection.send_result(msg["id"], await lex.create(msg["reservation_id"], msg["overrides"], msg.get("contact_id")))
    except ValueError as err:
        connection.send_error(msg["id"], "invalid", str(err))


@websocket_api.websocket_command({vol.Required("type"): "smoobu/lexware/candidates", **_TARGET, vol.Required("reservation_id"): vol.Coerce(int)})
@websocket_api.async_response
async def ws_lexware_candidates(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """v1.22.0b1 (#27): Rechnungen aus Lexware zur Auswahl (passende zuerst)."""
    c, lex = _lex(hass, connection, msg, "rechnungen")
    if c is None:
        return
    if not lex or not lex.enabled:
        connection.send_error(msg["id"], "disabled", "Lexware ist in den Einstellungen aus")
        return
    try:
        connection.send_result(msg["id"], {"rechnungen": await lex.candidates(msg["reservation_id"])})
    except ValueError as err:
        connection.send_error(msg["id"], "invalid", str(err))


@websocket_api.websocket_command({vol.Required("type"): "smoobu/lexware/stats", **_TARGET,
                                  vol.Required("start"): str, vol.Required("end"): str})
@websocket_api.async_response
async def ws_lexware_stats(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """v1.22.0b3: Lexware-Statistiken (Zahlungsmoral, offene Posten, Abgleich, Einnahmen, Positionen, Stornos, USt)."""
    c, lex = _lex(hass, connection, msg, "finanzen")
    if c is None:
        return
    if not lex or not lex.enabled:
        connection.send_error(msg["id"], "disabled", "Lexware ist in den Einstellungen aus")
        return
    try:
        start, end = date.fromisoformat(msg["start"][:10]), date.fromisoformat(msg["end"][:10])
        connection.send_result(msg["id"], await lex.stats(start, end))
    except ValueError as err:
        connection.send_error(msg["id"], "invalid", str(err))


@websocket_api.websocket_command({vol.Required("type"): "smoobu/lexware/link", **_TARGET, vol.Required("reservation_id"): vol.Coerce(int),
                                  vol.Required("rechnung_id"): vol.Any(None, vol.All(str, vol.Length(min=1, max=64)))})
@websocket_api.async_response
async def ws_lexware_link(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """v1.22.0b1 (#27): Rechnung aus Lexware von Hand zuordnen bzw. Zuordnung lösen (None)."""
    c, lex = _lex(hass, connection, msg, "rechnungen")
    if c is None:
        return
    if not lex or not lex.enabled:
        connection.send_error(msg["id"], "disabled", "Lexware ist in den Einstellungen aus")
        return
    try:
        connection.send_result(msg["id"], await lex.link(msg["reservation_id"], msg["rechnung_id"]))
    except ValueError as err:
        connection.send_error(msg["id"], "invalid", str(err))


@websocket_api.websocket_command({vol.Required("type"): "smoobu/lexware/tasks", **_TARGET})
@callback
def ws_lexware_tasks(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """Aufgaben für „Wartet auf dich“ (Kategorie „Rechnungen“) über alle gewählten Konten/Wohnungen."""
    try:
        pairs = _targets(hass, msg)
    except vol.Invalid as err:
        connection.send_error(msg["id"], "not_found", str(err))
        return
    coords = [c for c, _a in pairs]
    if not _guard(connection, msg, coords, "finanzen"):
        return
    out: list[dict[str, Any]] = []
    for c in dict.fromkeys(coords):
        lex = getattr(c, "lexware", None)
        if lex and lex.enabled:
            apts = {a for cc, a in pairs if cc is c}
            out += [{**t, "entry_id": c.config_entry.entry_id} for t in lex.tasks(apartment_ids=apts)]
    from .lexware import paid_meaning  # noqa: PLC0415

    first = coords[0].config_entry.options if coords else {}
    connection.send_result(msg["id"], {"aufgaben": out, "aktiv": any(getattr(c, "lexware", None) and c.lexware.enabled for c in coords),
                                       "bedeutung": {g: paid_meaning(first, g) for g in ("direkt", "portal")}})


@websocket_api.websocket_command({vol.Required("type"): "smoobu/lexware/test", **_TARGET})
@websocket_api.async_response
async def ws_lexware_test(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """Verbindung prüfen und Artikel neu laden (Recht „einstellungen“)."""
    c, lex = _lex(hass, connection, msg, "einstellungen")
    if c is None:
        return
    if not lex or not lex.enabled:
        connection.send_result(msg["id"], {"ok": False, "fehler": "Lexware ist aus oder es fehlt der API-Key"})
        return
    res = await lex.test_connection()
    if res.get("ok"):
        await lex.refresh_articles()
    connection.send_result(msg["id"], {**res, "artikel": lex.articles_choice()})


@websocket_api.websocket_command({vol.Required("type"): "smoobu/lexware/refresh", **_TARGET, vol.Optional("reservation_id"): vol.Coerce(int)})
@websocket_api.async_response
async def ws_lexware_refresh(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """Zahlungsstand sofort bei Lexware nachlesen (Button „Aktualisieren“)."""
    c, lex = _lex(hass, connection, msg, "finanzen")
    if c is None:
        return
    if not lex or not lex.enabled:
        connection.send_error(msg["id"], "disabled", "Lexware ist in den Einstellungen aus")
        return
    await lex.async_poll(only=str(msg["reservation_id"]) if msg.get("reservation_id") else None)
    connection.send_result(msg["id"], {"stand": lex.evaluate(msg["reservation_id"]) if msg.get("reservation_id") else None,
                                       "status": dict(lex.status)})


@websocket_api.websocket_command({vol.Required("type"): "smoobu/address/missing", **_TARGET})
@callback
def ws_address_missing(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """v1.22.0b1 (#26): Direktbuchungen ohne Anschrift (laufend oder Anreise in den nächsten 30 Tagen) für „Wartet auf dich“."""
    try:
        pairs = _targets(hass, msg)
    except vol.Invalid as err:
        connection.send_error(msg["id"], "not_found", str(err))
        return
    coords = [c for c, _a in pairs]
    if not _guard(connection, msg, coords, "gaeste"):
        return
    today = dt_util.now().date()
    out: list[dict[str, Any]] = []
    for c in dict.fromkeys(coords):
        if getattr(c, "addresses", None) is None:
            continue
        apts = {a for cc, a in pairs if cc is c}
        out += [{**x, "entry_id": c.config_entry.entry_id} for x in c.addresses.missing(today)
                if not apts or x["wohnung_id"] in apts]
    connection.send_result(msg["id"], {"aufgaben": out})


@websocket_api.websocket_command(
    {
        vol.Required("type"): "smoobu/address/suggest",
        **_TARGET,
        vol.Optional("land", default="DE"): vol.All(str, vol.Length(max=40)),
        vol.Optional("plz", default=""): vol.All(str, vol.Length(max=12)),
        vol.Optional("ort", default=""): vol.All(str, vol.Length(max=80)),
        vol.Optional("strasse", default=""): vol.All(str, vol.Length(max=120)),
    }
)
@websocket_api.async_response
async def ws_address_suggest(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """v1.22.0b1 (#30): Autovervollständigung – PLZ/Ort offline, Straßen nur mit Schalter über OpenStreetMap (Photon)."""
    from . import adresssuche  # noqa: PLC0415

    try:
        pairs = _targets(hass, msg)
    except vol.Invalid as err:
        connection.send_error(msg["id"], "not_found", str(err))
        return
    coords = [c for c, _a in pairs]
    if not _guard(connection, msg, coords, "gaeste"):
        return
    from .lexware_kontakt import country_code  # noqa: PLC0415

    land = country_code(msg["land"], "DE")
    table = await adresssuche.async_table(hass)
    out = adresssuche.offline(table, land, msg["plz"], msg["ort"] if not msg["strasse"] else "")
    online = bool(coords and coords[0].config_entry.options.get(adresssuche.CONF_ADDRESS_ONLINE))
    out["strassen"] = await adresssuche.async_online(hass, msg["strasse"], msg["plz"], msg["ort"], land) if online and msg["strasse"] else []
    out["online"] = online
    connection.send_result(msg["id"], out)


@websocket_api.websocket_command(
    {
        vol.Required("type"): "smoobu/booking/price",
        **_TARGET,
        vol.Required("reservation_id"): vol.Coerce(int),
        vol.Required("preis"): vol.All(vol.Coerce(float), vol.Range(min=0, max=100000)),
        vol.Optional("anzahlung"): vol.Any(None, vol.All(vol.Coerce(float), vol.Range(min=0, max=100000))),
    }
)
@websocket_api.async_response
async def ws_booking_price(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """v1.22.0b1 (#28): Gesamtpreis (und Anzahlung) einer Direktbuchung in Smoobu ändern, danach nachlesen.
    Portalbuchungen nicht – der Preis gehört dem Portal und würde beim nächsten Abgleich überschrieben."""
    try:
        c, _apt = _resolve(hass, msg)
    except vol.Invalid as err:
        connection.send_error(msg["id"], "not_found", str(err))
        return
    if not _guard(connection, msg, [c], "belegung") or not _guard(connection, msg, [c], "finanzen"):
        return
    rid = msg["reservation_id"]
    record = next((r for r in c.records_all() if r["id"] == rid), None)
    if record is None:
        connection.send_error(msg["id"], "not_found", f"Buchung {rid} nicht gefunden")
        return
    if record.get("blockiert") or record.get("storniert") or record.get("gruppe") != GROUP_DIRECT:
        connection.send_error(msg["id"], "not_supported", "Nur bei Direktbuchungen (Portale überschreiben den Preis)")
        return
    price = round(float(msg["preis"]), 2)
    body: dict[str, Any] = {"price": price}
    if msg.get("anzahlung") is not None:
        if float(msg["anzahlung"]) > price:
            connection.send_error(msg["id"], "invalid_format", "Anzahlung ist höher als der Preis")
            return
        body["prepayment"] = round(float(msg["anzahlung"]), 2)
    try:
        await c.client.update_reservation(rid, body)
        raw = await c.client.get_reservation(rid)
    except SmoobuError as err:
        connection.send_error(msg["id"], "smoobu_error", str(err))
        return
    have = float((raw or {}).get("price") or 0)
    if abs(have - price) >= 0.01:
        connection.send_result(msg["id"], {"gespeichert": False, "nicht_uebernommen": True, "preis": have})
        return
    c.force_revenue_refresh = True
    await c.async_request_refresh()
    connection.send_result(msg["id"], {"gespeichert": True, "preis": have, "anzahlung": (raw or {}).get("prepayment")})


@websocket_api.websocket_command({vol.Required("type"): "smoobu/optimizer/get", **_TARGET})
@callback
def ws_optimizer_get(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """v1.22.0b1 (#29): Vorschläge des Auslastungsoptimierers (alle Konten der Auswahl)."""
    try:
        pairs = _targets(hass, msg)
    except vol.Invalid as err:
        connection.send_error(msg["id"], "not_found", str(err))
        return
    coords = [c for c, _a in pairs]
    if not _guard(connection, msg, coords, "belegung"):
        return
    out: list[dict[str, Any]] = []
    ki: list[dict[str, Any]] = []
    modes = set()
    for c in dict.fromkeys(coords):
        opt = getattr(c, "optimizer", None)
        if opt is not None:  # v1.22.0b1: Vorschläge der KI-Regelprüfung (auch ohne Gruppen/Modus)
            ki += [{**v, "entry_id": c.config_entry.entry_id} for v in opt.ai_open()]
        if opt is None or opt.mode == "aus" or not opt.groups():
            continue
        modes.add(opt.mode)
        res = opt.proposal()
        out += [{**s, "entry_id": c.config_entry.entry_id} for s in res["schritte"]]
    connection.send_result(msg["id"], {"schritte": out, "modus": sorted(modes), "ki": ki})


@websocket_api.websocket_command({vol.Required("type"): "smoobu/optimizer/apply", **_TARGET,
                                  vol.Required("reservation_id"): vol.Coerce(int), vol.Required("wohnung_id"): vol.Coerce(int),
                                  vol.Optional("ignorieren", default=False): bool})
@websocket_api.async_response
async def ws_optimizer_apply(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """v1.22.0b1 (#29): Vorschlag umsetzen (umbuchen) oder ignorieren."""
    try:
        c, _apt = _resolve(hass, msg)
    except vol.Invalid as err:
        connection.send_error(msg["id"], "not_found", str(err))
        return
    if not _guard(connection, msg, [c], "belegung"):
        return
    opt = getattr(c, "optimizer", None)
    if opt is None:
        connection.send_error(msg["id"], "disabled", "Auslastungsoptimierer nicht verfügbar")
        return
    if msg["ignorieren"]:
        await opt.ignore(msg["reservation_id"], msg["wohnung_id"])
        connection.send_result(msg["id"], {"ignoriert": True})
        return
    user = await hass.auth.async_get_user(connection.user.id) if connection.user else None
    try:
        res = await opt.apply(msg["reservation_id"], msg["wohnung_id"], user.name if user else None)
    except (ValueError, SmoobuError) as err:
        connection.send_error(msg["id"], "invalid", str(err))
        return
    connection.send_result(msg["id"], {"gespeichert": True, **res})


@websocket_api.websocket_command({vol.Required("type"): "smoobu/optimizer/ai", **_TARGET,
                                  vol.Required("aktion"): vol.In(["pruefen", "uebernehmen", "ablehnen"]),
                                  vol.Optional("vorschlag_id"): vol.All(str, vol.Length(max=20))})
@websocket_api.async_response
async def ws_optimizer_ai(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """v1.22.0b1: KI prüft die Regeln des Optimierers (nur Vorschläge); Übernehmen ändert Einstellungen → Recht „einstellungen“."""
    try:
        c, _apt = _resolve(hass, msg)
    except vol.Invalid as err:
        connection.send_error(msg["id"], "not_found", str(err))
        return
    if not _guard(connection, msg, [c], "einstellungen"):
        return
    opt = getattr(c, "optimizer", None)
    if opt is None:
        connection.send_error(msg["id"], "disabled", "Auslastungsoptimierer nicht verfügbar")
        return
    try:
        if msg["aktion"] == "pruefen":
            connection.send_result(msg["id"], await opt.async_ai_review())
        else:
            connection.send_result(msg["id"], await opt.ai_decide(msg.get("vorschlag_id") or "", msg["aktion"] == "uebernehmen"))
    except (ValueError, SmoobuError) as err:
        connection.send_error(msg["id"], "invalid", str(err))


def _fotos_ctx(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> tuple[Any, Any, set[str]]:
    try:
        c, _apt = _resolve(hass, msg)
    except vol.Invalid as err:
        connection.send_error(msg["id"], "not_found", str(err))
        return None, None, set()
    docs = getattr(c, "fotos", None)
    if docs is None:
        connection.send_error(msg["id"], "disabled", "Foto-Dokumentation nicht verfügbar")
        return None, None, set()
    return c, docs, rechte.rights_of(connection.user, c.config_entry.options)


@websocket_api.websocket_command({vol.Required("type"): "smoobu/fotos/get", **_TARGET,
                                  vol.Optional("reinigung"): vol.All(str, vol.Length(max=40)),
                                  vol.Optional("reservation_id"): vol.Coerce(int)})
@callback
def ws_fotos_get(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """v1.22.0b1 (#5): Stand der Foto-Dokumentation – zur Reinigung, zur Buchung oder offene Aufgaben (ohne Angabe)."""
    c, docs, rights = _fotos_ctx(hass, connection, msg)
    if c is None:
        return
    if not rights & {"reinigung", "reinigung_zuweisen", "einstellungen", "gaeste"}:
        connection.send_error(msg["id"], "unauthorized", "Keine Berechtigung")
        return
    approver = {"gaeste", "reinigung_zuweisen"} <= rights
    from .fotodoku import KATEGORIEN  # noqa: PLC0415

    out: dict[str, Any] = {"a": docs.on_a, "b": docs.on_b, "ki": bool(c.config_entry.options.get("foto_ki")),
                           "kategorien": KATEGORIEN, "freigeben": approver,
                           "loeschen": "einstellungen" in rights,  # v1.22.2
                           "v": docs.on_supply, "material_liste": docs.supplies() if docs.on_supply else []}  # v1.23.0b1
    see_all = bool(rights & {"reinigung_zuweisen", "einstellungen"})
    uid = getattr(connection.user, "id", None)
    vis = lambda m: see_all or m.get("von_id") == uid  # noqa: E731
    if msg.get("reinigung"):
        key = msg["reinigung"]
        r = docs._cleaning(key) if ":" in key else None
        apt = (r or {}).get("wohnung_id")
        out.update({"punkte": docs.points(apt), "dokumentiert": docs.cleaning_docs(key), "haken": docs.cleaning_ticks(key),
                    "material_offen": [m["name"] for m in docs.open_supplies() if m["wohnung_id"] == apt],
                    "fehlen": docs.missing(key, apt), "meldungen": [m for m in docs.data["meldungen"].values()
                                                                  if m["reinigung"] == key and vis(m)]})
    elif msg.get("reservation_id") is not None:
        rid = msg["reservation_id"]
        rec = next((r for r in c.records_all() if r["id"] == rid), None)
        out["meldungen"] = [m for m in docs.for_booking(rid) if vis(m)]
        out["reinigung_docs"] = {k: d for k, d in docs.data["reinigung"].items() if k.startswith(f"{rid}:")} if see_all else {}
        out["gast_vermerke"] = docs.guest_notes(rec) if rec and "gaeste" in rights else []
    else:
        out["offen"] = docs.open_reports() if approver else []
        out["ki_auffaellig"] = docs.ai_findings() if see_all else []
        out["material"] = docs.open_supplies() if "reinigung_zuweisen" in rights else []
    connection.send_result(msg["id"], out)


@websocket_api.websocket_command({vol.Required("type"): "smoobu/fotos/set", **_TARGET,
                                  vol.Required("aktion"): vol.In(["melden", "freigeben", "verwerfen", "erledigt", "punkt", "ki_erledigt", "loeschen",
                                                                      "haken", "material", "material_erledigt"]),
                                  vol.Optional("erledigt"): bool,
                                  vol.Optional("material"): vol.All([vol.All(str, vol.Length(max=60))], vol.Length(max=30)),
                                  vol.Optional("reinigung"): vol.All(str, vol.Length(max=40)),
                                  vol.Optional("meldung_id"): vol.All(str, vol.Length(max=20)),
                                  vol.Optional("kategorie"): vol.All(str, vol.Length(max=20)),
                                  vol.Optional("punkt"): vol.All(str, vol.Length(max=16)),
                                  vol.Optional("text"): vol.All(str, vol.Length(max=1000)),
                                  vol.Optional("fotos", default=[]): vol.All([vol.All(str, vol.Length(max=40))], vol.Length(max=10))})
@websocket_api.async_response
async def ws_fotos_set(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """v1.22.0b1 (#5): Auffälligkeit melden (Reinigung), freigeben/verwerfen/erledigt (Verwalter/Betrieb),
    Fotos zu einem Prüfpunkt (Reinigung), KI-Hinweis erledigt."""
    c, docs, rights = _fotos_ctx(hass, connection, msg)
    if c is None:
        return
    a = msg["aktion"]
    need = {"melden": {"reinigung"}, "punkt": {"reinigung"}, "freigeben": {"gaeste", "reinigung_zuweisen"},
            "verwerfen": {"gaeste", "reinigung_zuweisen"}, "erledigt": {"gaeste", "reinigung_zuweisen"},
            "ki_erledigt": {"reinigung_zuweisen"}, "loeschen": {"einstellungen"},  # v1.22.2: löschen nur mit „Einstellungen“
            # v1.23.0b1 (#5): Punkt ohne Foto abhaken, Verbrauchsmaterial leer melden / nachgefüllt
            "haken": {"reinigung"}, "material": {"reinigung"}, "material_erledigt": {"reinigung_zuweisen"}}[a]
    ok = need <= rights or (a in ("melden", "punkt", "haken", "material") and "reinigung_zuweisen" in rights)
    if not ok:
        connection.send_error(msg["id"], "unauthorized", "Keine Berechtigung")
        return
    user = await hass.auth.async_get_user(connection.user.id) if connection.user else None
    try:
        if a == "melden":
            res: Any = await docs.report(msg.get("reinigung") or "", msg.get("kategorie") or "", msg.get("text") or "", msg["fotos"], user)
        elif a == "punkt":
            res = {"dokumentiert": await docs.add_cleaning_photos(msg.get("reinigung") or "", msg.get("punkt") or "", msg["fotos"], user)}
        elif a == "haken":
            res = {"haken": await docs.tick(msg.get("reinigung") or "", msg.get("punkt") or "", bool(msg.get("erledigt", True)), user)}
        elif a == "material":
            res = {"material": await docs.report_supplies(msg.get("reinigung") or "", msg.get("material") or [], msg.get("text") or "", user)}
        elif a == "material_erledigt":
            res = await docs.supply_done(msg.get("meldung_id") or "", user)
        elif a == "ki_erledigt":
            await docs.ai_finding_done(msg.get("reinigung") or "")
            res = {"ok": True}
        elif a == "loeschen":
            await docs.delete_report(msg.get("meldung_id") or "")
            res = {"ok": True}
        else:
            res = await docs.decide(msg.get("meldung_id") or "", {"freigeben": "freigeben", "verwerfen": "verwerfen",
                                                                  "erledigt": "erledigt"}[a], user, msg.get("text"))
    except (ValueError, KeyError) as err:
        connection.send_error(msg["id"], "invalid", str(err))
        return
    connection.send_result(msg["id"], res)
