"""v1.21.0b11 (BETA, #18): Das Haus erinnert sich an Stammgäste – nur mit Einwilligung. Alle Namen frei erfunden."""
from datetime import datetime

from pytest_homeassistant_custom_component.common import async_mock_service

from custom_components.smoobu.const import DOMAIN

from .test_smoobu import setup  # noqa: F401  (Fixture)


async def _call(ws, msg_id, **msg):
    await ws.send_json({"id": msg_id, **msg})
    return await ws.receive_json()


async def test_vorlieben_lernen_vorheizen(hass, setup, hass_ws_client, freezer):  # noqa: F811
    entry = hass.config_entries.async_entries(DOMAIN)[0]
    ws = await hass_ws_client(hass)
    hass.config_entries.async_update_entry(entry, options={**entry.options, "guest_climate": {"123": "climate.wohnzimmer"}})
    await hass.async_block_till_done()
    gp = hass.config_entries.async_entries(DOMAIN)[0].runtime_data.guestprefs
    calls = async_mock_service(hass, "climate", "set_temperature")

    # ohne Einwilligung: nichts gespeichert
    r = (await _call(ws, 1, type="smoobu/guestprefs/get", reservation_id=1))["result"]
    assert r["einwilligung"] is False and r["thermostat"] == "climate.wohnzimmer" and gp.prefs == {}
    # Einwilligung + Vorlieben für Buchung 1 (Gast läuft gerade)
    r = (await _call(ws, 2, type="smoobu/guestprefs/set", reservation_id=1, einwilligung=True, vorlieben="Babybett"))["result"]
    assert r["einwilligung"] and r["vorlieben"] == "Babybett" and r["temperatur"] is None
    # Lernen: Sollwert am Thermostat, solange der Gast da ist
    hass.states.async_set("climate.wohnzimmer", "heat", {"temperature": 22.5})
    await gp.async_run(datetime.fromisoformat("2026-11-15T12:00:00+01:00"))
    assert gp.get(1)["temperatur"] == 22.5 and gp.get(1)["temperatur_gelernt"]
    assert not calls  # laufender Aufenthalt: nicht vorheizen

    # derselbe Gast bucht wieder (Buchung 2 bekommt Annas Merkmal) → Vorbereiten + Vorheizen 3 h vor Check-in (20:00)
    pid = next(iter(gp.prefs))
    gp.prefs[pid]["merkmale"].append("name:max mustermann")
    up = gp.upcoming(datetime.fromisoformat("2026-11-15T12:00:00+01:00").date())
    assert [(x["buchung_id"], x["vorlieben"]) for x in up] == [(2, "Babybett")]
    await gp.async_run(datetime.fromisoformat("2026-11-18T16:30:00+01:00"))
    assert not calls  # noch zu früh
    await gp.async_run(datetime.fromisoformat("2026-11-18T17:30:00+01:00"))
    assert len(calls) == 1 and calls[0].data == {"entity_id": "climate.wohnzimmer", "temperature": 22.5}
    await gp.async_run(datetime.fromisoformat("2026-11-18T18:00:00+01:00"))
    assert len(calls) == 1  # nur einmal

    # Reinigungsboard: nach Buchung 1 kommt Buchung 2 → „Vorbereiten“
    items = await hass.config_entries.async_entries(DOMAIN)[0].runtime_data.cleaning.items(None, None)
    it = next(x for x in items if x["buchung_id"] == 1)
    assert it["naechste"]["vorbereiten"] == "Babybett"
    r = (await _call(ws, 3, type="smoobu/guestprefs/upcoming"))["result"]
    assert r["vorbereiten"][0]["vorlieben"] == "Babybett" and "gast" not in r["vorbereiten"][0]

    # Einwilligung entfernen → alles gelöscht
    r = (await _call(ws, 4, type="smoobu/guestprefs/set", reservation_id=1, einwilligung=False))["result"]
    assert r["einwilligung"] is False and gp.prefs == {}


async def test_automation_sollwert_wird_nicht_gelernt(hass, setup, hass_ws_client):  # noqa: F811
    """v1.21.0b21: Sollwerte aus Automationen (Kontext mit parent_id, z. B. Nachtabsenkung) sind keine Gast-Vorliebe."""
    from homeassistant.core import Context

    entry = hass.config_entries.async_entries(DOMAIN)[0]
    ws = await hass_ws_client(hass)
    hass.config_entries.async_update_entry(entry, options={**entry.options, "guest_climate": {"123": "climate.wohnzimmer"}})
    await hass.async_block_till_done()
    gp = hass.config_entries.async_entries(DOMAIN)[0].runtime_data.guestprefs
    await _call(ws, 1, type="smoobu/guestprefs/set", reservation_id=1, einwilligung=True, vorlieben="", temperatur=21.0)
    hass.states.async_set("climate.wohnzimmer", "heat", {"temperature": 17.0}, context=Context(parent_id="automation-run"))
    await gp.async_run(datetime.fromisoformat("2026-11-15T12:00:00+01:00"))
    assert gp.get(1)["temperatur"] == 21.0
    hass.states.async_set("climate.wohnzimmer", "heat", {"temperature": 22.5}, context=Context())
    await gp.async_run(datetime.fromisoformat("2026-11-15T12:15:00+01:00"))
    assert gp.get(1)["temperatur"] == 22.5
