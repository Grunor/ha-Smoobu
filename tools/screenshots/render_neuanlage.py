"""Screenshot Kalender-Maske „＋“ (v1.20.0b6): Sperre mit Titel und Direktbuchung.

Aufruf (aus dem Repo-Stamm):
    python -m pytest tools/screenshots/render_neuanlage.py -p no:cacheprovider
Ergebnis: docs/screenshots/kalender_neu_sperre.png, kalender_neu_buchung.png, kalender_neu_gastvorschlag.png (ab 1.21.0b3), kalender_neu_preis.png (ab 1.21.0b4) – es geht nichts an Smoobu.
"""

from __future__ import annotations

import os
import sys
from pathlib import Path
from unittest.mock import patch

from pytest_homeassistant_custom_component.common import MockConfigEntry

from homeassistant.core import HomeAssistant
from homeassistant.setup import async_setup_component
from homeassistant.util import dt as dt_util
from datetime import date, timedelta

sys.path.insert(0, str(Path(__file__).parent))
from demo_data import DemoClient  # noqa: E402

from custom_components.smoobu.const import DOMAIN  # noqa: E402

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "docs" / "screenshots"
HARNESS = Path(__file__).parent / "harness.html"
SCALE = float(os.environ.get("SMOOBU_SHOT_SCALE", "1.5"))


class Demo(DemoClient):
    async def check_availability(self, customer_id, arrival, departure, apartment_id, guests=None):
        # wie ein Smoobu-Konto mit Aufpreis ab der 2. Person (10 € je Nacht) und Endreinigung 10 €
        nights = (date.fromisoformat(departure) - date.fromisoformat(arrival)).days
        rates = await self.get_rates(apartment_id, arrival, (date.fromisoformat(departure) - timedelta(days=1)).isoformat())
        base = sum((rates.get((date.fromisoformat(arrival) + timedelta(days=i)).isoformat()) or {}).get("price") or 0 for i in range(nights))
        price = base + 10 + 10 * nights * max((guests or 1) - 1, 0)
        return {"availableApartments": [apartment_id], "prices": {str(apartment_id): {"price": float(price), "currency": "EUR"}}}


def _shots(base: str, token: str, free: tuple[str, str]) -> list[str]:
    from playwright.sync_api import sync_playwright

    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.environ.get("CHROME_PATH") or None, args=["--no-sandbox", "--lang=de-DE"])
        page = browser.new_page(viewport={"width": 1100, "height": 1300}, device_scale_factor=SCALE, locale="de-DE", timezone_id="Europe/Berlin")
        errors: list[str] = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.goto(HARNESS.as_uri())
        page.evaluate("([b, t]) => setup(b, t)", [base, token])
        page.evaluate("([t, c, w]) => showCard(t, c, w)", ["smoobu-timeline-card", {}, 1000])
        page.wait_for_function("() => { const e = document.querySelector('smoobu-timeline-card'); const r = e && e.shadowRoot;"
                               " return r && r.querySelector('[data-act=new]'); }", timeout=20000)
        page.locator("smoobu-timeline-card").locator('[data-act="new"]').click()
        page.wait_for_function("() => [...document.body.children].some((e) => e.textContent.includes('Zeitraum sperren'))", timeout=10000)
        dlg = page.locator("body > div").filter(has_text="Zeitraum sperren").last
        dlg.locator('[data-f="anreise"]').fill(free[0])
        dlg.locator('[data-f="abreise"]').fill(free[1])
        dlg.locator('[data-f="titel"]').fill("Eigennutzung")
        page.wait_for_timeout(900)
        dlg.locator("div").first.screenshot(path=str(OUT / "kalender_neu_sperre.png"))
        dlg.locator('[data-art="buchung"]').click()
        try:
            page.wait_for_function("() => [...document.body.children].some((e) => e.textContent.includes('Preisberechnung'))", timeout=10000)
        except Exception:
            print("DEBUG", page.evaluate("() => [...document.body.children].filter((e) => e.tagName === 'DIV' && e.id !== 'stage').map((e) => e.innerText).join('|').slice(-1500)"))
            raise
        dlg = page.locator("body > div").filter(has_text="Neue Direktbuchung").last
        dlg.locator('[data-f="vorname"]').fill("Paula")
        dlg.locator('[data-f="nachname"]').fill("Pfannkuchen")
        page.wait_for_timeout(500)
        dlg.locator("div").first.screenshot(path=str(OUT / "kalender_neu_buchung.png"))
        # v1.21.0b3: Stammgast-Vorschlag – bekannter Demo-Gast, Liste zeigen, Treffer übernehmen
        dlg.locator('[data-f="vorname"]').fill("")
        dlg.locator('[data-f="nachname"]').fill("")
        dlg.locator('[data-f="nachname"]').press_sequentially("Kaffe", delay=40)
        page.wait_for_function("() => [...document.querySelectorAll('[data-g]')].length > 0", timeout=10000)
        page.wait_for_timeout(300)
        dlg.locator("div").first.screenshot(path=str(OUT / "kalender_neu_gastvorschlag.png"))
        dlg.locator("button[data-g]").first.click()
        page.wait_for_timeout(500)
        dlg = page.locator("body > div").filter(has_text="Neue Direktbuchung").last
        assert dlg.locator('[data-f="vorname"]').input_value() == "Kalle"
        assert dlg.locator('[data-f="email"]').input_value().endswith("@example.com")
        assert page.locator("[data-g]").count() == 0
        # v1.21.0b4: Preisberechnung mit Zusatzoptionen – 1 Hund, Babybett angehakt, eine Position geändert
        dlg.locator('[data-f="hunde"]').fill("1")
        dlg.locator('[data-f="hunde"]').dispatch_event("change")
        page.wait_for_function("() => [...document.querySelectorAll('[data-pp]')].some((e) => e.dataset.pp === 'extra0')", timeout=10000)
        dlg = page.locator("body > div").filter(has_text="Neue Direktbuchung").last
        dlg.locator('[data-xo="1"]').check()
        page.wait_for_function("() => [...document.querySelectorAll('[data-pp]')].some((e) => e.dataset.pp === 'extra1')", timeout=10000)
        page.wait_for_timeout(300)
        dlg = page.locator("body > div").filter(has_text="Neue Direktbuchung").last
        total = float(dlg.locator('[data-f="preis"]').input_value())
        pp = dlg.locator('[data-pp="extra1"]')
        pp.fill("10")
        page.wait_for_timeout(200)
        assert abs(float(dlg.locator('[data-f="preis"]').input_value()) - (total - 5)) < 0.01
        dlg.locator("div").first.screenshot(path=str(OUT / "kalender_neu_preis.png"))
        dlg.locator('[data-a="abbrechen"]').click()
        # Einstellungen → Preise & Kanäle → Zusatzoptionen (Abrechnung umstellen, Zeile hinzufügen)
        page.evaluate("([t, c, w]) => showCard(t, c, w)", ["smoobu-settings-card", {"tab": "provisionen"}, 1000])
        page.wait_for_function("() => { const e = document.querySelector('smoobu-settings-card'); const r = e && e.shadowRoot;"
                               " return r && r.querySelector('[data-exadd]'); }", timeout=20000)
        card = page.locator("smoobu-settings-card")
        card.locator('[data-ex="0:abrechnung"]').select_option("hund_nacht")
        page.wait_for_timeout(200)
        card.locator('[data-exadd="pauschal"]').click()
        page.wait_for_timeout(300)
        assert card.locator('[data-ex="2:name"]').count() == 1 and card.locator('[data-ex="0:max"]').count() == 1
        card.locator('[data-ex="2:name"]').fill("Frühstück")
        card.locator('[data-ex="2:abrechnung"]').select_option("nacht")
        page.wait_for_timeout(300)
        card.locator(".grp", has_text="Zusatzoptionen Direktbuchung").screenshot(path=str(OUT / "einstellungen_zusatzoptionen.png"))
        browser.close()
        assert not errors, errors
    return ["kalender_neu_sperre.png", "kalender_neu_buchung.png", "kalender_neu_gastvorschlag.png", "kalender_neu_preis.png", "einstellungen_zusatzoptionen.png"]


async def test_render_neuanlage(socket_enabled, hass: HomeAssistant, aiohttp_client, hass_access_token) -> None:
    today = dt_util.now().date()
    await hass.config.async_set_time_zone("Europe/Berlin")
    hass.config.language = "de"
    await async_setup_component(hass, "http", {})
    demo = Demo(today)
    with patch("custom_components.smoobu.SmoobuClient", lambda *a, **k: demo):
        entry = MockConfigEntry(domain=DOMAIN, unique_id="1000", title="Demo",
                                data={"api_key": "demo", "api_secret": "demo", "user_id": 1000},
                                options={"default_checkin": "16:00", "default_checkout": "11:00", "use_webhook": False,
                                         "direct_extras": [{"name": "Sonderreinigung Hund", "betrag": 10, "abrechnung": "hund", "max": 2},
                                                           {"name": "Babybett", "betrag": 15, "abrechnung": "pauschal", "max": 0}]})
        entry.add_to_hass(hass)
        assert await hass.config_entries.async_setup(entry.entry_id)
        await hass.async_block_till_done()
        # erste freie Lücke von 3 Nächten ab übermorgen
        from datetime import timedelta  # noqa: PLC0415

        recs = [r for r in entry.runtime_data.records_all() if not r.get("storniert")]
        d = today + timedelta(days=2)
        while any(r["anreise"] < (d + timedelta(days=3)).isoformat() and r["abreise"] > d.isoformat() for r in recs):
            d += timedelta(days=1)
        client = await aiohttp_client(hass.http.app)
        files = await hass.async_add_executor_job(_shots, f"http://127.0.0.1:{client.server.port}", hass_access_token,
                                                  (d.isoformat(), (d + timedelta(days=3)).isoformat()))
        print("Screenshots:", ", ".join(files))
        await hass.config_entries.async_unload(entry.entry_id)
        await hass.async_block_till_done()
