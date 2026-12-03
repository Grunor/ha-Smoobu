"""v1.21.0b12 (BETA, #1): digitale Gästemappe per Link. Alle Namen und Texte frei erfunden."""
from datetime import datetime

from homeassistant.core_config import async_process_ha_core_config

from custom_components.smoobu import gaestemappe as gm
from custom_components.smoobu.const import DOMAIN

from .test_smoobu import BASE, setup  # noqa: F401  (Fixture)


def test_seite_und_platzhalter():
    rec = {"anreise": "2026-11-18", "abreise": "2026-11-21", "vorname": "Max", "sprache": "de"}
    door = {"code": "482913", "status": "gesetzt", "von": "2026-11-18T18:00:00+01:00", "bis": "2026-11-21T11:00:00+01:00"}
    content = {"wlan_name": "Demo-WLAN", "wlan_passwort": "geheim123", "hausregeln": "Ruhe ab 22 Uhr <b>", "tipps_en": "Bakery"}
    before = gm.render(rec, "Ferienwohnung Demo", content, door, datetime.fromisoformat("2026-11-17T12:00:00+01:00"), "20:00", "10:00")
    assert "482913" not in before and "Erscheint hier ab" in before and "Demo-WLAN" in before
    assert "&lt;b&gt;" in before and "Bakery" not in before  # HTML-sicher; deutsch ohne EN-Text
    during = gm.render(rec, "Ferienwohnung Demo", content, door, datetime.fromisoformat("2026-11-19T12:00:00+01:00"), "20:00", "10:00")
    assert "482913" in during
    en = gm.render({**rec, "sprache": "en-GB"}, "Demo", content, door, datetime.fromisoformat("2026-11-19T12:00:00+01:00"), "20:00", "10:00")
    assert "Door code" in en and "Bakery" in en
    assert gm.fill("Infos: {{ gaestemappe }}", "https://x/y") == "Infos: https://x/y"
    assert gm.fill("Infos: {{ Gästemappe }}", None) == "Infos: (Link folgt)"
    for _ in range(gm.FAIL_LIMIT):
        gm.note_fail("1.2.3.4", 100.0)
    assert gm.blocked_ip("1.2.3.4", 101.0) and not gm.blocked_ip("1.2.3.4", 100.0 + gm.FAIL_WINDOW + 1)


async def test_link_seite_versand(hass, setup, aioclient_mock, hass_client_no_auth, hass_ws_client):  # noqa: F811
    await async_process_ha_core_config(hass, {"external_url": "https://ha.example.org"})
    entry = hass.config_entries.async_entries(DOMAIN)[0]
    ws = await hass_ws_client(hass)
    hass.config_entries.async_update_entry(entry, options={**entry.options, "guide_enabled": True, "guide_send_days": 3,
                                                          "guide_content": {"123": {"wlan_name": "Demo-WLAN"}}})
    await hass.async_block_till_done()
    guide = hass.config_entries.async_entries(DOMAIN)[0].runtime_data.guide
    await ws.send_json({"id": 1, "type": "smoobu/guide/get", "reservation_id": 2})
    r = (await ws.receive_json())["result"]
    assert r["aktiv"] and r["link"].startswith("https://ha.example.org/api/smoobu/mappe/") and r["gesendet"] is None
    path = r["link"].removeprefix("https://ha.example.org")
    client = await hass_client_no_auth()
    resp = await client.get(path)
    body = await resp.text()
    assert resp.status == 200 and "Demo-WLAN" in body and "Max" in body
    assert resp.headers["X-Robots-Tag"].startswith("noindex") and resp.headers["Cache-Control"] == "no-store"
    assert (await client.get("/api/smoobu/mappe/falsch-falsch-falsch-falsch")).status == 404
    # automatisch senden: Anreise in 3 Tagen (18.11.) → am 15.11. fällig, nur einmal
    aioclient_mock.post(f"{BASE}/api/reservations/2/messages/send-message-to-guest", json={})
    aioclient_mock.post(f"{BASE}/api/reservations/1/messages/send-message-to-guest", json={})
    sent = await guide.async_send_due(datetime.fromisoformat("2026-11-15T12:00:00+01:00"))
    assert sent >= 1 and guide.links["2"]["gesendet"]
    posts = [c for c in aioclient_mock.mock_calls if c[0] == "POST" and "reservations/2/messages" in str(c[1])]
    assert r["link"] in str(posts[-1][2])
    assert await guide.async_send_due(datetime.fromisoformat("2026-11-15T13:00:00+01:00")) == 0
