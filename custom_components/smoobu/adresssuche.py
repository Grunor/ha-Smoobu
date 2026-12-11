"""Autovervollständigung für Anschriften (v1.22.0b1, Issue #30).

- **Offline (immer):** PLZ → Ort und Ort → PLZ aus einer eingebauten Tabelle für DE, AT, CH
  (`data/plz.json.gz`, aus den Postleitzahl-Daten von GeoNames, www.geonames.org, Lizenz CC BY 4.0).
- **Online (nur mit Schalter `address_lookup_online`, Standard aus):** Straßenvorschläge über Photon
  (photon.komoot.io, Daten © OpenStreetMap-Mitwirkende, ODbL). Die getippten Adressteile gehen dabei an den Dienst –
  deshalb abschaltbar und in der Oberfläche/README genannt. Abfrage läuft über Home Assistant (nicht den Browser).

Entscheidung Betreiber 11.12.2026: beides, Online-Suche nur zum Einschalten.
"""

from __future__ import annotations

import gzip
import json
import logging
from pathlib import Path
from typing import Any

from homeassistant.core import HomeAssistant
from homeassistant.helpers.aiohttp_client import async_get_clientsession

from .const import DOMAIN

_LOGGER = logging.getLogger(__name__)

CONF_ADDRESS_ONLINE = "address_lookup_online"
DATA_FILE = Path(__file__).parent / "data" / "plz.json.gz"
COUNTRIES = ("DE", "AT", "CH")
PHOTON_URL = "https://photon.komoot.io/api/"
LIMIT = 8
_KEY = f"{DOMAIN}_plz"


def _load() -> dict[str, dict[str, list[str]]]:
    with gzip.open(DATA_FILE, "rt", encoding="utf-8") as fh:
        return json.load(fh)


async def async_table(hass: HomeAssistant) -> dict[str, dict[str, list[str]]]:
    """Tabelle einmal je HA-Start laden (im Executor, ~300 kB)."""
    if _KEY not in hass.data:
        hass.data[_KEY] = await hass.async_add_executor_job(_load)
    return hass.data[_KEY]


def _fold(text: str) -> str:
    return " ".join(str(text or "").casefold().replace("ß", "ss").split())


def offline(table: dict[str, dict[str, list[str]]], land: str, plz: str = "", ort: str = "") -> dict[str, Any]:
    """Orte zur PLZ (exakt) bzw. PLZ-Vorschläge zum PLZ-Anfang oder Ortsnamen (Anfang)."""
    land = (land or "DE").strip().upper()
    codes = table.get(land) or {}
    plz, ort = str(plz or "").strip(), _fold(ort)
    out: dict[str, Any] = {"orte": [], "vorschlaege": []}
    if plz and plz in codes:
        out["orte"] = list(codes[plz])
    if len(plz) >= 2 and not out["orte"]:
        out["vorschlaege"] = [{"plz": p, "ort": o} for p, names in codes.items() if p.startswith(plz) for o in names][:LIMIT]
    elif len(ort) >= 3 and not plz:
        hits = [{"plz": p, "ort": o} for p, names in codes.items() for o in names if _fold(o).startswith(ort)]
        out["vorschlaege"] = hits[:LIMIT]
    return out


def parse_photon(data: dict[str, Any]) -> list[dict[str, str]]:
    """Photon-GeoJSON → Straßenvorschläge (ohne Dubletten)."""
    out, seen = [], set()
    for f in (data or {}).get("features") or []:
        p = f.get("properties") or {}
        street = p.get("street") if p.get("housenumber") else (p.get("name") if p.get("osm_key") == "highway" or p.get("type") == "street" else p.get("street"))
        if not street:
            continue
        if p.get("housenumber"):
            street = f"{street} {p['housenumber']}"
        item = {"strasse": street, "plz": str(p.get("postcode") or ""), "ort": str(p.get("city") or p.get("town") or p.get("village") or p.get("locality") or ""),
                "land": str(p.get("countrycode") or "").upper()}
        key = tuple(item.values())
        if key not in seen:
            seen.add(key)
            out.append(item)
    return out[:LIMIT]


async def async_online(hass: HomeAssistant, strasse: str, plz: str = "", ort: str = "", land: str = "") -> list[dict[str, str]]:
    """Straßenvorschläge über Photon. Fehler → leere Liste (die Eingabe funktioniert auch ohne)."""
    q = " ".join(filter(None, [strasse.strip(), plz.strip(), ort.strip()]))
    if len(strasse.strip()) < 3:
        return []
    params: list[tuple[str, Any]] = [("q", q), ("limit", LIMIT), ("lang", "de"), ("layer", "street"), ("layer", "house")]
    if (land or "").upper() in COUNTRIES:
        params.append(("countrycode", land.upper()))  # neuere Photon-Versionen; ältere ignorieren den Parameter
    try:
        session = async_get_clientsession(hass)
        async with session.get(PHOTON_URL, params=params, timeout=8,
                               headers={"User-Agent": "Home Assistant Smoobu integration"}) as resp:
            if resp.status != 200:
                return []
            return parse_photon(await resp.json(content_type=None))
    except Exception as err:  # noqa: BLE001
        _LOGGER.debug("Adresssuche (Photon) fehlgeschlagen: %s", err)
        return []
