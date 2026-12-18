"""v1.22.0b1 (#5): Foto-Dokumentation Reinigung – Auffälligkeiten (A), Prüfpunkte (B). Nur Demodaten."""

import io

import pytest

from custom_components.smoobu import fotodoku
from custom_components.smoobu.const import DOMAIN

from .test_smoobu import BASE, setup  # noqa: F401  (Fixture)

JPG = b"\xff\xd8\xff\xe0" + b"0" * 100


def test_pruefpunkte_validieren():
    v = fotodoku.validate_points({"123": {"pflicht": 1, "punkte": [{"name": " Bad  komplett "}, {"name": ""}, {"name": "Küche", "bild": "../x"}]}})
    assert v["123"]["pflicht"] is True and [p["name"] for p in v["123"]["punkte"]] == ["Bad komplett", "Küche"]
    assert "bild" not in v["123"]["punkte"][1]
    with pytest.raises(ValueError):
        fotodoku.image_ok(b"GIF89a", "image/gif")


async def test_ablauf(hass, setup, hass_ws_client, hass_client, aioclient_mock):  # noqa: F811
    entry = hass.config_entries.async_entries(DOMAIN)[0]
    ws = await hass_ws_client(hass)
    await ws.send_json({"id": 1, "type": "smoobu/settings/set", "entry_id": entry.entry_id, "changes": {
        "foto_auffaelligkeiten": True, "foto_reinigung": True,
        "foto_pruefpunkte": {"123": {"pflicht": True, "punkte": [{"id": "bad", "name": "Bad"}]}}}})
    assert (await ws.receive_json())["result"]["ok"]
    await hass.async_block_till_done()
    docs = hass.config_entries.async_entries(DOMAIN)[0].runtime_data.fotos
    client = await hass_client()
    # Upload
    from aiohttp import FormData

    data = FormData()
    data.add_field("file", io.BytesIO(JPG), filename="a.jpg", content_type="image/jpeg")
    resp = await client.post(f"/api/smoobu/foto/{entry.entry_id}", data=data)
    assert resp.status == 200, await resp.text()
    name = (await resp.json())["foto"]
    resp = await client.get(f"/api/smoobu/foto/{entry.entry_id}/{name}")
    assert resp.status == 200 and (await resp.read()) == JPG
    del data
    key = next(k for k in [f"1:{r['abreise']}" for r in docs.c.records_all() if r["id"] == 1])
    # B: Pflicht fehlt → „Erledigt“ abgelehnt
    assert docs.missing(key, 123) == ["Bad"]
    await ws.send_json({"id": 2, "type": "smoobu/cleaning/set", "entry_id": entry.entry_id, "key": key, "aktion": "erledigt"})
    assert (await ws.receive_json())["error"]["code"] == "fotos_fehlen"
    await ws.send_json({"id": 12, "type": "smoobu/fotos/set", "aktion": "punkt", "reinigung": key, "punkt": "bad", "fotos": [name]})
    r = await ws.receive_json()
    assert r["success"] and r["result"]["dokumentiert"]["bad"] == [name], r
    assert docs.missing(key, 123) == []
    # A: melden → offen → freigeben (interne Notiz + Gast-Vermerk)
    aioclient_mock.post(f"{BASE}/api/reservations/1/messages/send-message-to-host", json={})
    aioclient_mock.post(f"{BASE}/api/reservations/1/messages/send-message-to-guest", json={})
    await ws.send_json({"id": 13, "type": "smoobu/fotos/set", "aktion": "melden", "reinigung": key, "kategorie": "schaden",
                        "text": "Glas gesprungen", "fotos": [name, "f" * 32 + ".jpg"]})
    m = (await ws.receive_json())["result"]
    assert m["status"] == "neu" and m["fotos"] == [name]  # fremde/unbekannte Dateien nicht verknüpft
    await ws.send_json({"id": 14, "type": "smoobu/fotos/get"})
    assert [x["id"] for x in (await ws.receive_json())["result"]["offen"]] == [m["id"]]
    await ws.send_json({"id": 15, "type": "smoobu/fotos/set", "aktion": "freigeben", "meldung_id": m["id"]})
    res = (await ws.receive_json())["result"]
    assert res["status"] == "freigegeben"
    rec = next(r for r in docs.c.records_all() if r["id"] == 1)
    assert docs.guest_notes({**rec, "id": 999})[0]["text"] == "Glas gesprungen"
    await ws.send_json({"id": 16, "type": "smoobu/fotos/get", "reservation_id": 1})
    assert len((await ws.receive_json())["result"]["meldungen"]) == 1
    # v1.22.2: löschen nur „verworfen“; freigegebene bleiben
    await ws.send_json({"id": 17, "type": "smoobu/fotos/set", "aktion": "loeschen", "meldung_id": m["id"]})
    assert (await ws.receive_json())["error"]["message"] == "only_discarded"
    await ws.send_json({"id": 18, "type": "smoobu/fotos/set", "aktion": "melden", "reinigung": key, "kategorie": "schaden",
                        "text": "Test", "fotos": [name]})
    m2 = (await ws.receive_json())["result"]
    await ws.send_json({"id": 19, "type": "smoobu/fotos/set", "aktion": "verwerfen", "meldung_id": m2["id"]})
    assert (await ws.receive_json())["result"]["status"] == "verworfen"
    await ws.send_json({"id": 20, "type": "smoobu/fotos/get", "reservation_id": 1})
    assert (await ws.receive_json())["result"]["loeschen"] is True
    await ws.send_json({"id": 21, "type": "smoobu/fotos/set", "aktion": "loeschen", "meldung_id": m2["id"]})
    assert (await ws.receive_json())["success"]
    assert m2["id"] not in docs.data["meldungen"]
    assert (docs.dir() / name).is_file()  # Foto wird noch von Reinigung/anderer Meldung genutzt → bleibt


async def test_reinigungskraft_rechte(hass, setup, hass_ws_client, hass_read_only_user, hass_read_only_access_token):  # noqa: F811
    entry = hass.config_entries.async_entries(DOMAIN)[0]
    hass.config_entries.async_update_entry(entry, options={**entry.options, "foto_auffaelligkeiten": True,
                                                           "user_roles": {hass_read_only_user.id: "reinigung"}})
    await hass.async_block_till_done()
    ws = await hass_ws_client(hass, hass_read_only_access_token)
    await ws.send_json({"id": 1, "type": "smoobu/fotos/set", "aktion": "freigeben", "meldung_id": "x"})
    assert (await ws.receive_json())["error"]["code"] == "unauthorized"
    await ws.send_json({"id": 2, "type": "smoobu/fotos/get"})
    r = (await ws.receive_json())["result"]
    assert r["freigeben"] is False and r["offen"] == []
    await ws.send_json({"id": 3, "type": "smoobu/fotos/set", "aktion": "loeschen", "meldung_id": "x"})
    assert (await ws.receive_json())["error"]["code"] == "unauthorized"


def test_pruefpunkt_ohne_foto_und_materialliste_validieren():
    """v1.23.0b1 (#5)."""
    v = fotodoku.validate_points({"1": {"punkte": [{"name": "Fenster zu", "foto": False}, {"name": "Bad", "foto": True}]}})
    assert v["1"]["punkte"][0]["foto"] is False and "foto" not in v["1"]["punkte"][1]
    assert fotodoku.validate_supplies([" Seife ", "seife", "", "Kaffee"]) == ["Seife", "Kaffee"]
    with pytest.raises(ValueError):
        fotodoku.validate_supplies("Seife")


async def test_haken_und_material(hass, setup, hass_ws_client):  # noqa: F811
    """v1.23.0b1 (#5): Prüfpunkt ohne Foto abhaken (Pflicht), Verbrauchsmaterial leer → Aufgabe → nachgefüllt."""
    entry = hass.config_entries.async_entries(DOMAIN)[0]
    ws = await hass_ws_client(hass)
    await ws.send_json({"id": 1, "type": "smoobu/settings/set", "entry_id": entry.entry_id, "changes": {
        "foto_reinigung": True, "verbrauch_melden": True, "verbrauch_liste": ["Seife", "Kaffee"],
        "foto_pruefpunkte": {"123": {"pflicht": True, "punkte": [{"id": "fenster", "name": "Fenster zu", "foto": False}]}}}})
    assert (await ws.receive_json())["result"]["ok"]
    await hass.async_block_till_done()
    docs = hass.config_entries.async_entries(DOMAIN)[0].runtime_data.fotos
    key = next(f"1:{r['abreise']}" for r in docs.c.records_all() if r["id"] == 1)
    assert docs.missing(key, 123) == ["Fenster zu"]
    await ws.send_json({"id": 2, "type": "smoobu/fotos/set", "aktion": "haken", "reinigung": key, "punkt": "fenster", "erledigt": True})
    assert "fenster" in (await ws.receive_json())["result"]["haken"]
    assert docs.missing(key, 123) == []
    await ws.send_json({"id": 3, "type": "smoobu/fotos/set", "aktion": "haken", "reinigung": key, "punkt": "fenster", "erledigt": False})
    assert (await ws.receive_json())["result"]["haken"] == {}
    # Material: unbekanntes abgelehnt, doppelte Meldung = eine Aufgabe
    await ws.send_json({"id": 4, "type": "smoobu/fotos/set", "aktion": "material", "reinigung": key, "material": ["Gold"]})
    assert (await ws.receive_json())["error"]["message"] == "unknown_supply"
    for i in (5, 6):
        await ws.send_json({"id": i, "type": "smoobu/fotos/set", "aktion": "material", "reinigung": key, "material": ["seife"]})
        assert (await ws.receive_json())["success"]
    await ws.send_json({"id": 7, "type": "smoobu/fotos/get"})
    res = (await ws.receive_json())["result"]
    assert res["v"] is True and res["material_liste"] == ["Seife", "Kaffee"]
    assert [m["name"] for m in res["material"]] == ["Seife"]
    await ws.send_json({"id": 8, "type": "smoobu/fotos/set", "aktion": "material_erledigt", "meldung_id": res["material"][0]["id"]})
    assert (await ws.receive_json())["result"]["status"] == "erledigt"
    assert docs.open_supplies() == []
