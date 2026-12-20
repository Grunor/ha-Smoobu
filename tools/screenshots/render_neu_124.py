"""Screenshots der Neuerungen 1.22.3–1.24.0b1 mit Demodaten (automatische Nachrichten, Jahresbericht, neue Aufgaben).

Aufruf (aus dem Repo-Stamm):
    python -m pytest tools/screenshots/render_neu_124.py -p no:cacheprovider
Ergebnis: docs/screenshots/{automatische_nachrichten,finanzen_jahresbericht,wartet_nachrichten,wartet_rechnungen}.png (bzw. SMOOBU_SHOT_DIR).
"""

from __future__ import annotations

import os
import sys
from datetime import timedelta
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

RULES = [
    {"name": "Buchungsbestätigung mit Gästemappe", "aktiv": True, "ausloeser": "buchung", "gruppe": "direkt",
     "text": "Hallo {vorname},\n\nvielen Dank für eure Buchung vom {anreise} bis {abreise} ({naechte} Nächte, {personen} Personen).\n"
             "Alle Infos zur Anreise findet ihr in eurer digitalen Gästemappe:\n{gaestemappe}\n\nWir freuen uns auf euch!"},
    {"name": "Danke nach der Abreise", "aktiv": True, "ausloeser": "nach_abreise", "tage": 1, "uhrzeit": "11:00",
     "text": "Hallo {vorname},\n\ndanke, dass ihr bei uns wart! Wir freuen uns, wenn ihr wiederkommt."},
]


def _shots(base: str, token: str) -> list[str]:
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

        # 1) Einstellungen → KI-Assistent → Automatische Nachrichten (mit Vorschau der ersten Regel)
        page.evaluate("([t, c, w]) => showCard(t, c, w)", ["smoobu-settings-card", {"tab": "assistent"}, 1180])
        wait_card("smoobu-settings-card")
        page.wait_for_timeout(500)
        page.evaluate("() => document.querySelector('smoobu-settings-card').shadowRoot.querySelector('[data-amprev=\"0\"]').click()")
        page.wait_for_function("() => document.querySelector('smoobu-settings-card').shadowRoot.textContent.includes('fällig')"
                               " || document.querySelector('smoobu-settings-card').shadowRoot.textContent.includes('Beispiel')", timeout=15000)
        page.wait_for_timeout(400)
        page.locator("smoobu-settings-card").locator(".grp", has_text="Automatische Nachrichten").first.screenshot(path=str(OUT / "automatische_nachrichten.png"))
        done.append("automatische_nachrichten.png")
        # 2) Finanzen: Kopf mit „Jahresbericht“
        page.evaluate("([t, c, w]) => showCard(t, c, w)", ["smoobu-analytics-card", {}, 1180])
        wait_card("smoobu-analytics-card")
        page.wait_for_timeout(600)
        page.locator("smoobu-analytics-card").locator(".head").first.screenshot(path=str(OUT / "finanzen_jahresbericht.png"))
        done.append("finanzen_jahresbericht.png")
        # 3) Übersicht: „Wartet auf dich“ mit den neuen Aufgaben (höheres Fenster, sonst fehlt die letzte Karte)
        page.set_viewport_size({"width": 1212, "height": 2600})
        page.evaluate("([t, c, w]) => showCard(t, c, w)", ["smoobu-overview-card", {}, 1400])
        wait_card("smoobu-overview-card")
        page.wait_for_timeout(900)
        panel = page.locator("smoobu-overview-card").locator(".panel", has_text="Wartet auf dich").first
        for cat, file in (("nachrichten", "wartet_nachrichten.png"), ("rechnungen", "wartet_rechnungen.png")):
            page.evaluate("c => document.querySelector('smoobu-overview-card').shadowRoot.querySelector(`[data-ttab=\"${c}\"]`).click()", cat)
            page.wait_for_timeout(500)
            if os.environ.get("SMOOBU_SHOT_DEBUG"):
                print(cat, page.evaluate("() => [...document.querySelector('smoobu-overview-card').shadowRoot.querySelectorAll('.todo')].map((e) => [e.offsetHeight, e.textContent.trim().slice(0, 60)])"))
            # nur die neuen Aufgaben (BETA) – einzeln aufnehmen und untereinander setzen
            cards = page.locator("smoobu-overview-card").locator(".todo", has_text="BETA")
            parts = []
            for n in range(cards.count()):
                f = OUT / f"_tmp_{cat}_{n}.png"
                cards.nth(n).screenshot(path=str(f))
                parts.append(f)
            from PIL import Image

            imgs = [Image.open(f) for f in parts]
            gap = int(12 * SCALE)
            canvas = Image.new("RGB", (max(i.width for i in imgs), sum(i.height for i in imgs) + gap * (len(imgs) - 1)), "white")
            y = 0
            for im in imgs:
                canvas.paste(im, (0, y))
                y += im.height + gap
            canvas.save(OUT / file)
            for f in parts:
                f.unlink()
            done.append(file)
        browser.close()
        assert not errors, errors
    return done


async def test_render_neu_124(socket_enabled, hass: HomeAssistant, aiohttp_client, hass_access_token) -> None:
    today = dt_util.now().date()
    await hass.config.async_set_time_zone("Europe/Berlin")
    hass.config.language = "de"
    await async_setup_component(hass, "http", {})
    demo = DemoClient(today)
    # eine kürzliche Portalbuchung als FeWo-direkt (für die FeWo-Erinnerung)
    recent = next(b for b in sorted(demo.bookings, key=lambda b: b["arrival"], reverse=True)
                  if b["arrival"] <= today.isoformat() and b["arrival"] >= (today - timedelta(days=30)).isoformat()
                  and (b.get("channel") or {}).get("name") in ("Airbnb", "Booking.com") and b.get("type") != "cancellation")
    recent["channel"] = {"id": 105, "name": "FeWo-direkt"}
    with patch("custom_components.smoobu.SmoobuClient", lambda *a, **k: demo):
        entry = MockConfigEntry(domain=DOMAIN, unique_id="1000", title="Demo",
                                data={"api_key": "demo", "api_secret": "demo", "user_id": 1000},
                                options={"use_webhook": False, "fewo_erinnerung": True, "airbnb_erinnerung": True, "auto_nachrichten_an": True})
        entry.add_to_hass(hass)
        assert await hass.config_entries.async_setup(entry.entry_id)
        await hass.async_block_till_done()
        from custom_components.smoobu.nachrichten_auto import validate_rules

        now = dt_util.now()
        hass.config_entries.async_update_entry(entry, options={**entry.options, "auto_nachrichten": validate_rules(RULES, now.isoformat(timespec="minutes"))})
        await hass.async_block_till_done()
        c = entry.runtime_data
        # Stilprofil-Vorschlag offen, eine fehlgeschlagene automatische Nachricht
        c.assistant.data.setdefault("profil", {})["vorschlag"] = {
            "text": "STIL\n- Anrede du\n- kurz und herzlich", "zeit": (now - timedelta(days=2)).isoformat(timespec="minutes"),
            "aenderungen": "Erstes Profil aus den Antworten erstellt."}
        rec = next(r for r in c.records_all() if not r.get("blockiert") and not r.get("storniert"))
        rule = c.automsg.rules()[0]
        c.automsg.data["protokoll"] = [{"zeit": now.isoformat(timespec="minutes"), "regel": rule["id"], "regel_name": rule["name"],
                                        "buchung_id": rec["id"], "wohnung_id": rec.get("wohnung_id"), "status": "fehler",
                                        "fehler": "Smoobu nicht erreichbar (Zeitüberschreitung)"}]
        client = await aiohttp_client(hass.http.app)
        base = f"http://127.0.0.1:{client.server.port}"
        files = await hass.async_add_executor_job(_shots, base, hass_access_token)
        print("Screenshots:", ", ".join(files))
        await hass.config_entries.async_unload(entry.entry_id)
        await hass.async_block_till_done()
