"""Diagnose-Download (Einstellungen → Geräte & Dienste → Smoobu → Diagnose).

Gästedaten und Zugangsdaten werden geschwärzt.
"""

from __future__ import annotations

from dataclasses import asdict
from typing import Any

from homeassistant.components.diagnostics import async_redact_data
from homeassistant.core import HomeAssistant

from . import SmoobuConfigEntry, protokoll
from .const import REDACT_KEYS


async def async_get_config_entry_diagnostics(
    hass: HomeAssistant, entry: SmoobuConfigEntry
) -> dict[str, Any]:
    coordinator = entry.runtime_data
    data = asdict(coordinator.data) if coordinator.data else {}
    return {
        "entry_data": async_redact_data(dict(entry.data), REDACT_KEYS),
        "options": async_redact_data(dict(entry.options), REDACT_KEYS),
        "window": [str(d) for d in coordinator.window],
        "data": async_redact_data(data, REDACT_KEYS),
        # v1.22.0b7: Warnungen/Fehler der Integration (14 Tage, nur Textvorlagen ohne Daten)
        "protokoll": (p.summary(14) if (p := protokoll.get(hass)) else None),
    }
