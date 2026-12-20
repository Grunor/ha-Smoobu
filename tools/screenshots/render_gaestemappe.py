"""Screenshots der Gästemappe 2.0 (Handy) und des Editors (v1.21.0b15) – nur Demodaten (frei erfunden).

Aufruf (aus dem Repo-Stamm):
    python -m pytest tools/screenshots/render_gaestemappe.py -p no:cacheprovider
Ergebnis: docs/screenshots/gaestemappe_vor.png, gaestemappe_aufenthalt.png, gaestemappe_abreise.png,
einstellungen_gaestemappe.png
"""

from __future__ import annotations

import os
import sys
from pathlib import Path
from unittest.mock import patch

from pytest_homeassistant_custom_component.common import MockConfigEntry

from homeassistant.core import HomeAssistant
from homeassistant.core_config import async_process_ha_core_config
from homeassistant.setup import async_setup_component
from homeassistant.util import dt as dt_util

sys.path.insert(0, str(Path(__file__).parent))
from demo_data import DemoClient  # noqa: E402

from custom_components.smoobu import gaestemappe as gm  # noqa: E402
from custom_components.smoobu.const import DOMAIN  # noqa: E402

ROOT = Path(__file__).resolve().parents[2]
OUT = Path(os.environ.get("SMOOBU_SHOT_DIR", ROOT / "docs" / "screenshots"))
HARNESS = Path(__file__).parent / "harness.html"
CFG = {
    "farbe": "#2f6b55", "willkommen": "Schön, dass ihr da seid!", "adresse": "Am Demoweg 1, 12345 Beispielstadt",
    "anreise": "Parkplatz direkt vor dem Haus (Stellplatz 3). Der Eingang ist links neben der Garage.",
    "wlan_name": "Ferienwohnung-Demo", "wlan_passwort": "SonneMeer2026", "wetter": "weather.demo",
    "anleitungen": [{"titel": "Sauna", "symbol": "🧖", "text": "Schalter rechts neben der Tür, nach 30 Minuten warm."},
                    {"titel": "Kaffeemaschine", "symbol": "☕", "text": "Bohnen oben einfüllen, Wassertank hinten."},
                    {"titel": "Fernseher", "symbol": "📺", "text": "Fernbedienung im Korb, Quelle HDMI 1 für Streaming."}],
    "hausregeln": "Ruhezeit ab 22 Uhr. Bitte nicht in der Wohnung rauchen. Müll: Gelber Sack im Keller.",
    "orte": [{"name": "Bäckerei Sonnenschein", "kategorie": "einkaufen", "text": "Ab 6 Uhr, 3 Gehminuten"},
             {"name": "Gasthaus Zum Demo", "kategorie": "essen", "text": "Regionale Küche, Di Ruhetag"},
             {"name": "Aussichtsturm", "kategorie": "ausflug", "text": "Schöner Rundweg, 1,5 h", "link": "https://www.example.com/aussichtsturm"}],
    "link_bewertung": "https://example.com/bewertung", "link_instagram": "https://instagram.com/example", "link_webseite": "https://example.com",
    "checkliste": "Geschirr in die Spülmaschine\nFenster schließen\nSchlüssel in den Tresor",
    "kontakt_name": "Rosi Rosenkohl (Gastgeberin)", "kontakt_telefon": "+49 170 0000000", "notfall": "Notruf 112 · Ärztlicher Bereitschaftsdienst 116117",
    "eigene": [{"symbol": "🚲", "titel": "Fahrräder", "text": "Zwei Räder stehen im Schuppen, Schloss-Code 1234."}],
    "verlaengerung": True, "spaet_checkout": True, "spaet_bis": "13:00", "spaet_preis": 20,
    "live": [{"entity": "sensor.demo_innen", "label": "Innen", "symbol": "🌡️"}, {"entity": "sensor.demo_whirlpool", "label": "Whirlpool", "symbol": "🛁"}],
    "steuerung": [{"entity": "climate.demo_heizung", "label": "Heizung Wohnzimmer", "min": 18, "max": 23},
                  {"entity": "light.demo_terrasse", "label": "Terrasse", "symbol": "💡"}],
}


def _shots(base: str, token: str, preview: str) -> list[str]:
    from playwright.sync_api import sync_playwright

    OUT.mkdir(parents=True, exist_ok=True)
    files = []
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.environ.get("CHROME_PATH") or None, args=["--no-sandbox", "--lang=de-DE"])
        phone = browser.new_page(viewport={"width": 390, "height": 844}, device_scale_factor=2, locale="de-DE", timezone_id="Europe/Berlin")
        for phase, name in (("vor", "gaestemappe_vor.png"), ("waehrend", "gaestemappe_aufenthalt.png"), ("abreise", "gaestemappe_abreise.png")):
            phone.goto(f"{base}{preview}?phase={phase}")
            phone.wait_for_timeout(300)
            phone.screenshot(path=str(OUT / name), full_page=True)
            files.append(name)
        page = browser.new_page(viewport={"width": 1212, "height": 1400}, device_scale_factor=1.5, locale="de-DE", timezone_id="Europe/Berlin")
        errors: list[str] = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.goto(HARNESS.as_uri())
        page.evaluate("([b, t]) => setup(b, t)", [base, token])
        page.evaluate("([t, c, w]) => showCard(t, c, w)", ["smoobu-settings-card", {"tab": "gaeste"}, 1100])
        page.wait_for_function("() => { const e = document.querySelector('smoobu-settings-card'); const r = e && e.shadowRoot;"
                               " return r && r.textContent.includes('Testansicht öffnen'); }", timeout=20000)
        card = page.locator("smoobu-settings-card")
        # v1.21.0b18: „Testansicht öffnen“ ist ein echter Link mit nachgeladener Adresse
        page.wait_for_function("() => { const r = document.querySelector('smoobu-settings-card').shadowRoot;"
                               " const a = r.querySelector('[data-gpreview]'); return a && (a.getAttribute('href') || '').includes('/api/smoobu/mappe/'); }", timeout=10000)
        assert card.locator("a[data-gpreview]").get_attribute("target") == "_blank"
        for title in ("Gestaltung", "Haus steuern", "Rückmeldungen (Kurz an uns)"):
            card.locator("summary", has_text=title).first.click()
        page.wait_for_timeout(400)
        page.locator("#stage").screenshot(path=str(OUT / "einstellungen_gaestemappe.png"))
        files.append("einstellungen_gaestemappe.png")
        browser.close()
        assert not errors, errors
    return files


async def test_render_gaestemappe(socket_enabled, hass: HomeAssistant, aiohttp_client, hass_access_token) -> None:
    today = dt_util.now().date()
    await hass.config.async_set_time_zone("Europe/Berlin")
    hass.config.language = "de"
    await async_setup_component(hass, "http", {})
    hass.states.async_set("sensor.demo_innen", "21.6", {"unit_of_measurement": "°C", "friendly_name": "Innen"})
    hass.states.async_set("sensor.demo_whirlpool", "37.5", {"unit_of_measurement": "°C"})
    hass.states.async_set("climate.demo_heizung", "heat", {"temperature": 21.5, "current_temperature": 20.9})
    hass.states.async_set("light.demo_terrasse", "off")
    demo = DemoClient(today)
    with patch("custom_components.smoobu.SmoobuClient", lambda *a, **k: demo):
        apt = next(iter(demo.apartments)) if isinstance(getattr(demo, "apartments", None), dict) else None
        entry = MockConfigEntry(domain=DOMAIN, unique_id="1000", title="Demo",
                                data={"api_key": "demo", "api_secret": "demo", "user_id": 1000},
                                options={"default_checkin": "16:00", "default_checkout": "11:00", "use_webhook": False, "guide_enabled": True})
        entry.add_to_hass(hass)
        assert await hass.config_entries.async_setup(entry.entry_id)
        await hass.async_block_till_done()
        apt = apt or next(iter(entry.runtime_data.data.apartments))
        hass.config_entries.async_update_entry(entry, options={**entry.options, "guide_content": {str(apt): gm.validate_config(CFG)}})
        await hass.async_block_till_done()
        client = await aiohttp_client(hass.http.app)
        base = f"http://127.0.0.1:{client.server.port}"
        await async_process_ha_core_config(hass, {"internal_url": base})
        guide = hass.config_entries.async_entries(DOMAIN)[0].runtime_data.guide
        preview = guide.preview_link(apt).removeprefix(base)
        files = await hass.async_add_executor_job(_shots, base, hass_access_token, preview)
        print("Screenshots:", ", ".join(files))
        await hass.config_entries.async_unload(entry.entry_id)
        await hass.async_block_till_done()
