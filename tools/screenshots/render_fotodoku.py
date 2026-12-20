"""Screenshots Foto-Dokumentation Reinigung (BETA, v1.22.0b1) mit Demodaten.

Aufruf (aus dem Repo-Stamm):
    python -m pytest tools/screenshots/render_fotodoku.py -p no:cacheprovider
Ergebnis: docs/screenshots/fotodoku_*.png (bzw. SMOOBU_SHOT_DIR). Fotos sind erzeugte Farbflächen, keine echten Bilder.
"""

from __future__ import annotations

import io
import os
import sys
from pathlib import Path
from unittest.mock import patch

from pytest_homeassistant_custom_component.common import MockConfigEntry

from homeassistant.core import HomeAssistant
from homeassistant.setup import async_setup_component
from homeassistant.util import dt as dt_util

sys.path.insert(0, str(Path(__file__).parent))
from demo_data import DemoClient  # noqa: E402

from custom_components.smoobu.const import DOMAIN  # noqa: E402

ROOT = Path(__file__).resolve().parents[2]
OUT = Path(os.environ.get("SMOOBU_SHOT_DIR") or ROOT / "docs" / "screenshots")
HARNESS = Path(__file__).parent / "harness.html"
SCALE = float(os.environ.get("SMOOBU_SHOT_SCALE", "1.5"))


def _jpg(color: tuple[int, int, int]) -> bytes:
    from PIL import Image

    buf = io.BytesIO()
    Image.new("RGB", (480, 360), color).save(buf, "JPEG")
    return buf.getvalue()


def _shots(base: str, token: str, entry_id: str, key: str) -> list[str]:
    from playwright.sync_api import sync_playwright

    OUT.mkdir(parents=True, exist_ok=True)
    done: list[str] = []
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.environ.get("CHROME_PATH") or None, args=["--no-sandbox", "--lang=de-DE"])
        page = browser.new_page(viewport={"width": 1212, "height": 1400}, device_scale_factor=SCALE, locale="de-DE", timezone_id="Europe/Berlin")
        errors: list[str] = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.goto(HARNESS.as_uri())
        page.evaluate("([b, t]) => setup(b, t)", [base, token])

        def wait_card(type_: str) -> None:
            page.wait_for_function("t => { const e = document.querySelector(t); const r = e && e.shadowRoot;"
                                   " return r && r.querySelector('ha-card') && !r.textContent.includes('Laden …'); }", arg=type_, timeout=20000)

        page.evaluate("([t, c, w]) => showCard(t, c, w)", ["smoobu-settings-card", {"tab": "reinigung"}, 1180])
        wait_card("smoobu-settings-card")
        page.wait_for_timeout(500)
        page.locator("smoobu-settings-card").locator(".grp", has_text="Foto-Dokumentation").first.screenshot(path=str(OUT / "fotodoku_einstellungen.png"))
        done.append("fotodoku_einstellungen.png")
        page.evaluate("([t, c, w]) => showCard(t, c, w)", ["smoobu-cleaning-card", {"days": 14}, 1180])
        wait_card("smoobu-cleaning-card")
        page.wait_for_timeout(500)
        page.evaluate("k => [...document.querySelector('smoobu-cleaning-card').shadowRoot.querySelectorAll('[data-foto]')].find((b) => b.dataset.foto === k).click()", key)
        page.wait_for_function("() => [...document.querySelectorAll('body > div')].some((d) => d.textContent.includes('Prüfpunkte'))", timeout=15000)
        page.wait_for_timeout(800)
        page.locator("body > div", has_text="Prüfpunkte").last.locator("> div").screenshot(path=str(OUT / "fotodoku_dialog.png"))
        done.append("fotodoku_dialog.png")
        page.evaluate("() => [...document.querySelectorAll('body > div')].filter((d) => d.textContent.includes('Prüfpunkte')).forEach((d) => d.remove())")
        page.evaluate("([t, c, w]) => showCard(t, c, w)", ["smoobu-overview-card", {}, 1400])
        wait_card("smoobu-overview-card")
        page.wait_for_timeout(900)
        page.locator("smoobu-overview-card").locator(".panel", has_text="gemeldet").last.screenshot(path=str(OUT / "fotodoku_freigabe.png"))
        done.append("fotodoku_freigabe.png")
        browser.close()
        assert not errors, errors
    return done


async def test_render_fotodoku(socket_enabled, hass: HomeAssistant, aiohttp_client, hass_access_token) -> None:
    today = dt_util.now().date()
    await hass.config.async_set_time_zone("Europe/Berlin")
    hass.config.language = "de"
    await async_setup_component(hass, "http", {})
    demo = DemoClient(today)
    with patch("custom_components.smoobu.SmoobuClient", lambda *a, **k: demo):
        entry = MockConfigEntry(domain=DOMAIN, unique_id="1000", title="Demo",
                                data={"api_key": "demo", "api_secret": "demo", "user_id": 1000},
                                options={"use_webhook": False, "foto_auffaelligkeiten": True, "foto_reinigung": True,
                                         "verbrauch_melden": True})
        entry.add_to_hass(hass)
        assert await hass.config_entries.async_setup(entry.entry_id)
        await hass.async_block_till_done()
        c = entry.runtime_data
        apt = next(iter(c.data.apartments))
        user = await hass.auth.async_get_owner() or (await hass.auth.async_get_users())[0]
        ref = await c.fotos.save_image(_jpg((200, 215, 230)), "image/jpeg", user.id)
        hass.config_entries.async_update_entry(entry, options={**entry.options, "foto_pruefpunkte": {str(apt): {"pflicht": True, "punkte": [
            {"id": "bad", "name": "Bad komplett", "bild": ref}, {"id": "kueche", "name": "Küche und Herd"}, {"id": "betten", "name": "Betten"},
            {"id": "fenster", "name": "Fenster geschlossen", "foto": False}, {"id": "heizung", "name": "Heizung auf 17 °C", "foto": False}]}}})
        await hass.async_block_till_done()
        c = entry.runtime_data
        items = await c.cleaning.items(None, user)
        key = items[0]["key"]
        shot = await c.fotos.save_image(_jpg((190, 205, 220)), "image/jpeg", user.id)
        await c.fotos.add_cleaning_photos(key, "bad", [shot], user)
        dmg = await c.fotos.save_image(_jpg((150, 110, 90)), "image/jpeg", user.id)
        await c.fotos.report(key, "schaden", "Kratzer in der Tischplatte (Esstisch, vorne links)", [dmg], user)
        await c.fotos.tick(key, "fenster", True, user)  # v1.23.0b1: Punkt ohne Foto abgehakt
        await c.fotos.report_supplies(key, ["Kaffee"], "", user)  # v1.23.0b1: Verbrauchsmaterial leer
        client = await aiohttp_client(hass.http.app)
        base = f"http://127.0.0.1:{client.server.port}"
        files = await hass.async_add_executor_job(_shots, base, hass_access_token, entry.entry_id, key)
        print("Screenshots:", ", ".join(files))
        await hass.config_entries.async_unload(entry.entry_id)
        await hass.async_block_till_done()
