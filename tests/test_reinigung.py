"""v1.19.0: Rollenkonfigurator, Rolle „Reinigung“ (nur Vorname) und Reinigungsboard mit Zuweisung und Statistik."""
from datetime import date
from types import SimpleNamespace

from pytest_homeassistant_custom_component.common import async_mock_service

from custom_components.smoobu import rechte
from custom_components.smoobu.const import DOMAIN
from custom_components.smoobu.reinigung import build

from .test_smoobu import setup  # noqa: F401  (Fixture)


async def _call(ws, msg_id, **msg):
    await ws.send_json({"id": msg_id, **msg})
    return await ws.receive_json()


def _rec(rid, an, ab, **kw):
    return {"id": rid, "wohnung_id": 1, "anreise": an, "abreise": ab, "blockiert": False, "storniert": False,
            "vorname": f"G{rid}", "personen": 2, "hund": False, "naechte": 2, "check_in": None, "check_out": None, **kw}


def test_build_wechsel_und_naechste():
    recs = [_rec(1, "2026-11-10", "2026-11-12", check_out="10:00"), _rec(2, "2026-11-12", "2026-11-14", hund=True, check_in="15:00"),
            _rec(3, "2026-11-20", "2026-11-22", blockiert=True), _rec(4, "2026-11-13", "2026-11-14", storniert=True)]
    items = build(recs, {"default_checkout": "11:00"}, date(2026, 11, 11))
    assert [x["key"] for x in items] == ["1:2026-11-12", "2:2026-11-14"]  # Sperre und Storno ohne Reinigung
    a, b = items
    assert a["wechsel"] and a["check_out"] == "10:00" and a["naechste"]["check_in"] == "15:00" and a["naechste"]["hund"]
    assert not b["wechsel"] and b["naechste"]["sperre"] and b["naechste"]["vorname"] is None


def test_rollen_konfigurierbar():
    u = SimpleNamespace(id="u", is_admin=False)
    # Standard unverändert; „gaeste“ schließt „belegung_sehen“ ein
    assert rechte.rights_of(u, {"user_roles": {"u": "lesen"}}) == rechte.ROLES["lesen"][1]
    opts = {"user_roles": {"u": "lesen"}, "role_rights": {"lesen": ["gaeste"], "kein": ["finanzen"]}}
    assert rechte.rights_of(u, opts) == {"gaeste", "belegung_sehen"}
    assert rechte.roles(opts)["kein"]["rechte"] == frozenset()  # fest
    # Eigene Rolle; gelöschte/unbekannte Rolle → Standardrolle
    opts = {"user_roles": {"u": "eigen_x"}, "custom_roles": {"eigen_x": {"name": "Hausmeister", "rechte": ["reinigung", "foo"]}}}
    assert rechte.rights_of(u, opts) == {"reinigung"} and rechte.describe(u, opts)["rolle_name"] == "Hausmeister"
    assert rechte.role_of(u, {"user_roles": {"u": "eigen_weg"}}) == "betrieb"
    assert rechte.hints(["preise", "finanzen"]) == [{"recht": "preise", "fehlt": ["belegung_sehen"]}]


def test_strip_nur_vorname():
    item = {"id": 1, "gast": "Anna Beispiel", "vorname": "Anna", "email": "a@b", "telefon": "1", "notiz": "x", "brutto": 9, "hund": True}
    assert rechte.strip(item, rechte.ROLES["reinigung"][1]) == {"id": 1, "gast": "Anna", "vorname": "Anna", "hund": True}


async def test_rollen_speichern(hass, setup, hass_ws_client, hass_read_only_user, hass_read_only_access_token):  # noqa: F811
    entry = hass.config_entries.async_entries(DOMAIN)[0]
    ws = await hass_ws_client(hass)
    meta = (await _call(ws, 1, type="smoobu/settings/get"))["result"]
    werte = meta["werte"]
    assert "reinigung" in werte["role_rights"] and "kein" not in werte["role_rights"]
    # Eigene Rolle anlegen, Standardrolle anpassen, Benutzer zuweisen
    rr = {**werte["role_rights"], "lesen": ["belegung_sehen"], "betrieb": werte["role_rights"]["betrieb"]}
    res = (await _call(ws, 2, type="smoobu/settings/set", changes={
        "role_rights": rr, "custom_roles": {"eigen_abc": {"name": "Hausmeister", "rechte": ["reinigung", "belegung_sehen"]}},
        "user_roles": {hass_read_only_user.id: "eigen_abc"}}))["result"]
    await hass.async_block_till_done()
    assert res["ok"] is True, res
    entry = hass.config_entries.async_entries(DOMAIN)[0]
    assert entry.options["role_rights"] == {"lesen": ["belegung_sehen"]}  # nur Abweichungen gespeichert
    assert entry.options["user_roles"] == {hass_read_only_user.id: "eigen_abc"}
    # Doppelter Name abgelehnt
    res = (await _call(ws, 3, type="smoobu/settings/set", changes={"custom_roles": {"eigen_abc": {"name": "Verwalter", "rechte": []}}}))["result"]
    assert res["fehler"] == {"custom_roles": "duplicate_role_name"}
    # Eigene Rolle ist Standardrolle → Löschen abgelehnt
    await _call(ws, 4, type="smoobu/settings/set", changes={"default_role": "eigen_abc"})
    await hass.async_block_till_done()
    res = (await _call(ws, 5, type="smoobu/settings/set", changes={"custom_roles": {}}))["result"]
    assert res["fehler"] == {"default_role": "role_is_default"}
    # Löschen mit anderer Standardrolle: Benutzer fällt auf die Standardrolle zurück
    res = (await _call(ws, 6, type="smoobu/settings/set", changes={"custom_roles": {}, "default_role": "reinigung"}))["result"]
    await hass.async_block_till_done()
    assert res["ok"] is True
    entry = hass.config_entries.async_entries(DOMAIN)[0]
    assert "custom_roles" not in entry.options and entry.options.get("user_roles") == {}
    # Nicht-Admin (Verwalter) darf Rollen nicht einstellen
    hass.config_entries.async_update_entry(entry, options={**entry.options, "user_roles": {hass_read_only_user.id: "verwalter"}})
    await hass.async_block_till_done()
    guest = await hass_ws_client(hass, hass_read_only_access_token)
    res = (await _call(guest, 1, type="smoobu/settings/set", changes={"role_rights": {**werte["role_rights"], "lesen": []}}))["result"]
    assert res["fehler"] == {"role_rights": "admin_only"}


async def test_rolle_reinigung_und_board(hass, setup, hass_ws_client, hass_read_only_user, hass_read_only_access_token):  # noqa: F811
    pushes = async_mock_service(hass, "notify", "mobile_app_putz")
    entry = hass.config_entries.async_entries(DOMAIN)[0]
    hass.config_entries.async_update_entry(entry, options={**entry.options, "user_roles": {hass_read_only_user.id: "reinigung"},
                                                          "cleaning_phones": {hass_read_only_user.id: "notify.mobile_app_putz"}})
    await hass.async_block_till_done()
    cleaner = await hass_ws_client(hass, hass_read_only_access_token)
    admin = await hass_ws_client(hass)

    # Rolle Reinigung: Kalender/Übersicht mit Vorname, ohne Kontakt und Preise; Finanzen/Nachrichten gesperrt
    b = (await _call(cleaner, 1, type="smoobu/bookings"))["result"]["buchungen"]
    anna = next(x for x in b if x["id"] == 1)
    assert anna["gast"] == "Anna" and "email" not in anna and "brutto" not in anna
    assert (await _call(cleaner, 2, type="smoobu/booking", reservation_id=1))["result"]["smoobu"] == {}
    assert (await _call(cleaner, 3, type="smoobu/analytics"))["error"]["code"] == "unauthorized"
    assert (await _call(cleaner, 4, type="smoobu/message_status", reservation_ids=[1]))["error"]["code"] == "unauthorized"
    assert (await _call(cleaner, 5, type="smoobu/rates"))["success"] is True

    # Board: zwei Reinigungen (Abreise 16.11. und 21.11.), Reinigung darf nicht zuweisen
    r = (await _call(cleaner, 6, type="smoobu/cleaning/get"))["result"]
    keys = [x["key"] for x in r["reinigungen"]]
    assert keys == ["1:2026-11-16", "2:2026-11-21"] and r["darf_uebernehmen"] and not r["darf_zuweisen"] and r["benutzer"] == []
    assert r["reinigungen"][0]["vorname"] == "Anna"
    eid = entry.entry_id
    res = await _call(cleaner, 7, type="smoobu/cleaning/set", entry_id=eid, key=keys[0], aktion="zuweisen", benutzer_id="x")
    assert res["error"]["code"] == "unauthorized"
    # Admin weist zu → Push an das Handy der Reinigungskraft
    # Korrektur 21.11.2026: alle außer Rolle Reinigung sehen den vollen Namen
    full = (await _call(admin, 7, type="smoobu/cleaning/get"))["result"]["reinigungen"][0]
    assert full["vorname"] != "Anna" and full["vorname"].startswith("Anna ") and full["name_voll"]
    assert not r["reinigungen"][0]["name_voll"] and "gast" not in r["reinigungen"][0]
    users = (await _call(admin, 8, type="smoobu/cleaning/get"))["result"]["benutzer"]
    assert hass_read_only_user.id in {u["id"] for u in users}
    res = await _call(admin, 9, type="smoobu/cleaning/set", entry_id=eid, key=keys[0], aktion="zuweisen", benutzer_id=hass_read_only_user.id)
    assert res["success"] is True
    await hass.async_block_till_done()
    assert len(pushes) == 1 and "Reinigung" in pushes[0].data["title"] and pushes[0].data["data"]["tag"] == f"smoobu_reinigung_{keys[0]}"
    # Reinigungskraft übernimmt die zweite selbst (kein Push), hakt die erste ab
    assert (await _call(cleaner, 10, type="smoobu/cleaning/set", entry_id=eid, key=keys[1], aktion="uebernehmen"))["success"]
    assert (await _call(cleaner, 11, type="smoobu/cleaning/set", entry_id=eid, key=keys[0], aktion="erledigt"))["success"]
    await hass.async_block_till_done()
    assert len(pushes) == 1
    r = (await _call(cleaner, 12, type="smoobu/cleaning/get"))["result"]["reinigungen"]
    assert r[0]["status"] == "erledigt" and r[1]["zugewiesen"] == hass_read_only_user.id
    # Ungültige Zuweisung (Benutzer ohne Recht „reinigung“): Admins haben es, unbekannte IDs nicht
    res = await _call(admin, 13, type="smoobu/cleaning/set", entry_id=eid, key=keys[1], aktion="zuweisen", benutzer_id="gibtsnicht")
    assert res["error"]["code"] == "invalid_user"

    # Statistik: Reinigung sieht sie nicht, Admin schon
    assert (await _call(cleaner, 14, type="smoobu/cleaning/stats", start="2026-11-01", end="2026-12-01"))["error"]["code"] == "unauthorized"
    st = (await _call(admin, 15, type="smoobu/cleaning/stats", start="2026-11-01", end="2026-12-01"))["result"]
    assert st["anzahl"] == 1 and st["personen"][0]["anzahl"] == 1 and st["personen"][0]["naechte"] == 3
    assert st["liste"][0]["datum"] == "2026-11-16" and st["monate"][0]["summe"] == 1

    # Vorabend-Erinnerung: offene, zugewiesene Reinigung von morgen → Push
    assert (await _call(admin, 16, type="smoobu/cleaning/set", entry_id=eid, key=keys[0], aktion="offen"))["success"]
    await entry.runtime_data.cleaning._remind(None)
    await hass.async_block_till_done()
    assert len(pushes) == 2 and "Morgen" in pushes[1].data["title"]

    # v1.19.0: Reinigungskosten = Standardzeit × Stundenlohn der Person (Board), sonst Standardlohn
    assert (await _call(cleaner, 17, type="smoobu/cleaning/set", entry_id=eid, key=keys[0], aktion="erledigt"))["success"]
    hass.config_entries.async_update_entry(entry, options={**entry.options, "cleaning_wages": {hass_read_only_user.id: 20.0},
                                                          "cost_cleaning": 17.0, "cost_cleaning_minutes": 90})
    await hass.async_block_till_done()
    c = entry.runtime_data
    await c.async_refresh()
    recs = {r["id"]: r for r in c.records_all()}
    assert recs[1]["reinigung_kosten"] == 30.0          # 90 min × 20 €/h (Person aus dem Board)
    assert recs[2]["reinigung_kosten"] == 30.0          # zugewiesen (noch offen) zählt ebenfalls
    await _call(admin2 := await hass_ws_client(hass), 2, type="smoobu/cleaning/set", entry_id=eid, key=keys[1], aktion="zuweisen", benutzer_id=None)
    await c.async_refresh()
    assert {r["id"]: r for r in c.records_all()}[2]["reinigung_kosten"] == 25.5  # 90 min × 17 €/h (Standard)
    st = (await _call(admin2, 3, type="smoobu/cleaning/stats", start="2026-11-01", end="2026-12-01"))["result"]
    assert st["kosten"] == 30.0 and st["personen"][0]["stundenlohn"] == 20.0

    # v1.19.0: tatsächliche Dauer je Reinigung buchen (statt Standard 90 min) → 75 min × 20 €/h = 25 €
    cleaner2 = await hass_ws_client(hass, hass_read_only_access_token)
    res = await _call(cleaner2, 1, type="smoobu/cleaning/set", entry_id=eid, key=keys[0], aktion="dauer", minuten=75)
    assert res["success"] and res["result"]["zustand"]["minuten"] == 75
    assert (await _call(cleaner2, 2, type="smoobu/cleaning/get"))["result"]["standard_minuten"] == 90
    await c.async_refresh()
    assert {r["id"]: r for r in c.records_all()}[1]["reinigung_kosten"] == 25.0
    st = (await _call(admin2, 4, type="smoobu/cleaning/stats", start="2026-11-01", end="2026-12-01"))["result"]
    assert st["kosten"] == 25.0 and st["minuten_gebucht"] == 1 and st["personen"][0]["minuten"] == 75
    # ungültig und Zurücksetzen auf Standard
    assert (await _call(cleaner2, 3, type="smoobu/cleaning/set", entry_id=eid, key=keys[0], aktion="dauer", minuten=0))["success"] is False
    res = await _call(cleaner2, 4, type="smoobu/cleaning/set", entry_id=eid, key=keys[0], aktion="dauer", minuten=None)
    assert "minuten" not in res["result"]["zustand"]
    # Korrektur 21.11.2026: Stundenlohn 0 €/h (z. B. Inhaber) gilt – nicht der Standardlohn
    hass.config_entries.async_update_entry(entry, options={**entry.options, "cleaning_wages": {hass_read_only_user.id: 0.0}})
    await hass.async_block_till_done()
    c = entry.runtime_data
    await c.async_refresh()
    assert {r["id"]: r for r in c.records_all()}[1]["reinigung_kosten"] == 0.0
    st = (await _call(admin2, 5, type="smoobu/cleaning/stats", start="2026-11-01", end="2026-12-01"))["result"]
    assert st["kosten"] == 0.0
    from custom_components.smoobu import settings as _settings
    assert _settings.current(entry)["cleaning_wages"] == {hass_read_only_user.id: 0.0}  # 0 €/h auch in den Einstellungen


async def test_reinigung_nachtragen(hass, setup, hass_ws_client, hass_read_only_user, hass_read_only_access_token, freezer):  # noqa: F811
    """v1.19.1: vergangene Reinigung nachtragen – auch außerhalb des Board-Fensters, ohne Push, nur Zuweisende."""
    pushes = async_mock_service(hass, "notify", "mobile_app_putz")
    entry = hass.config_entries.async_entries(DOMAIN)[0]
    hass.config_entries.async_update_entry(entry, options={**entry.options, "user_roles": {hass_read_only_user.id: "reinigung"},
                                                          "cleaning_phones": {hass_read_only_user.id: "notify.mobile_app_putz"}})
    await hass.async_block_till_done()
    eid, key = entry.entry_id, "1:2026-11-16"
    admin = await hass_ws_client(hass)  # vor dem Zeitsprung anmelden (Token läuft sonst ab)
    cleaner = await hass_ws_client(hass, hass_read_only_access_token)
    freezer.move_to("2026-12-15T11:00:00+00:00")  # Abreise 16.11. liegt jetzt außerhalb der 7 Tage

    # Board ohne die alte Reinigung, Buchungsdetails (reservation_id) mit ihr
    assert key not in [x["key"] for x in (await _call(admin, 1, type="smoobu/cleaning/get"))["result"]["reinigungen"]]
    one = (await _call(admin, 2, type="smoobu/cleaning/get", reservation_id=1))["result"]["reinigungen"]
    assert [x["key"] for x in one] == [key] and one[0]["status"] == "offen"
    # Normale Aktionen gehen außerhalb des Fensters nicht; Reinigung darf nicht nachtragen
    assert (await _call(admin, 3, type="smoobu/cleaning/set", entry_id=eid, key=key, aktion="erledigt"))["error"]["code"] == "not_found"
    res = await _call(cleaner, 4, type="smoobu/cleaning/set", entry_id=eid, key=key, aktion="nachtragen", benutzer_id=hass_read_only_user.id)
    assert res["error"]["code"] == "not_found"
    # Ungültige Person
    res = await _call(admin, 5, type="smoobu/cleaning/set", entry_id=eid, key=key, aktion="nachtragen", benutzer_id="gibtsnicht")
    assert res["error"]["code"] == "invalid_user"
    # Nachtragen: gereinigt von der Reinigungskraft, erledigt, ohne Abhak-Zeitpunkt, ohne Push
    res = await _call(admin, 6, type="smoobu/cleaning/set", entry_id=eid, key=key, aktion="nachtragen",
                      benutzer_id=hass_read_only_user.id, minuten=120)
    z = res["result"]["zustand"]
    assert z["status"] == "erledigt" and z["gereinigt_von"] == hass_read_only_user.id and z["erledigt_um"] is None
    assert z["nachgetragen"] and z["minuten"] == 120 and z["snapshot"]["datum"] == "2026-11-16"
    await hass.async_block_till_done()
    assert pushes == []
    one = (await _call(admin, 7, type="smoobu/cleaning/get", reservation_id=1))["result"]["reinigungen"][0]
    assert one["status"] == "erledigt" and one["nachgetragen"] and one["gereinigt_name"]
    # Statistik zählt sie (Verzug unbekannt), Liste markiert „nachgetragen“
    st = (await _call(admin, 8, type="smoobu/cleaning/stats", start="2026-11-01", end="2026-12-01"))["result"]
    assert st["anzahl"] == 1 and st["liste"][0]["nachgetragen"] and st["liste"][0]["verzug_min"] is None
    assert st["personen"][0]["minuten"] == 120
    # Korrigieren: wieder offen geht auch außerhalb des Fensters
    res = await _call(admin, 9, type="smoobu/cleaning/set", entry_id=eid, key=key, aktion="offen")
    assert res["success"] and "nachgetragen" not in res["result"]["zustand"]
    # Zukünftige Abreise lässt sich nicht nachtragen
    future = (await _call(admin, 10, type="smoobu/cleaning/get"))["result"]["reinigungen"]
    if future:
        f = next((x for x in future if x["datum"] > "2026-12-15"), None)
        if f:
            res = await _call(admin, 11, type="smoobu/cleaning/set", entry_id=eid, key=f["key"], aktion="nachtragen",
                              benutzer_id=hass_read_only_user.id)
            assert res["error"]["code"] == "not_past"


async def test_reinigung_sammeln_unbekannt(hass, setup, hass_ws_client, hass_read_only_user, freezer):  # noqa: F811
    """v1.19.1b2: Sammel-Nachtragen als „Unbekannt“ (0 €/h), Ersetzen einer Person, erledigte bleiben dauerhaft."""
    from custom_components.smoobu.reinigung import UNKNOWN, wage_of
    entry = hass.config_entries.async_entries(DOMAIN)[0]
    hass.config_entries.async_update_entry(entry, options={**entry.options, "user_roles": {hass_read_only_user.id: "reinigung"}})
    await hass.async_block_till_done()
    eid = entry.entry_id
    admin = await hass_ws_client(hass)
    freezer.move_to("2030-12-15T11:00:00+00:00")  # > 3 Jahre nach den Testabreisen
    # Erste Abreise einzeln der Reinigungskraft, dann Sammelaktion für den Rest als „Unbekannt“
    r = await _call(admin, 1, type="smoobu/cleaning/set", entry_id=eid, key="1:2026-11-16", aktion="nachtragen",
                    benutzer_id=hass_read_only_user.id)
    assert r["success"]
    r = (await _call(admin, 2, type="smoobu/cleaning/bulk", entry_id=eid, benutzer_id=UNKNOWN, bis="2030-12-31"))["result"]
    assert r["nachgetragen"] >= 1 and r["ersetzt"] == 0
    one = (await _call(admin, 3, type="smoobu/cleaning/get", reservation_id=2))["result"]["reinigungen"][0]
    assert one["status"] == "erledigt" and one["gereinigt_name"] == "Unbekannt" and one["zugewiesen"] is None
    # Ersetzen: die Reinigungskraft-Einträge ebenfalls auf „Unbekannt“
    r = (await _call(admin, 4, type="smoobu/cleaning/bulk", entry_id=eid, benutzer_id=UNKNOWN, bis="2030-12-31",
                     ersetzen=hass_read_only_user.id))["result"]
    assert r == {"nachgetragen": 0, "ersetzt": 1}
    # Statistik: nur „Unbekannt“, Kosten 0 €
    st = (await _call(admin, 5, type="smoobu/cleaning/stats", start="2026-01-01", end="2027-01-01"))["result"]
    assert [p["person"] for p in st["personen"]] == ["Unbekannt"] and st["kosten"] == 0.0
    # Erledigte laufen nicht mehr ab (Store neu laden)
    board = entry.runtime_data.cleaning
    board.state = None
    assert any(v.get("status") == "erledigt" for v in (await board._load()).values())
    # Lohn: „Unbekannt“ 0 €/h, sofern nicht eigens eingetragen
    assert wage_of({}, UNKNOWN, 17.0) == 0.0 and wage_of({UNKNOWN: 12.0}, UNKNOWN, 17.0) == 12.0 and wage_of({}, "x", 17.0) == 17.0
    # Ungültige Person, Reinigungsrecht reicht nicht
    assert (await _call(admin, 6, type="smoobu/cleaning/bulk", entry_id=eid, benutzer_id="nix", bis="2030-12-31"))["error"]["code"] == "invalid_user"


async def test_reinigung_anonymisieren(hass, setup, hass_ws_client, hass_read_only_user, freezer):  # noqa: F811
    """v1.19.1b3: nach cleaning_keep_years wird die Person zu „Unbekannt“; Statistik bleibt."""
    entry = hass.config_entries.async_entries(DOMAIN)[0]
    hass.config_entries.async_update_entry(entry, options={**entry.options, "user_roles": {hass_read_only_user.id: "reinigung"}})
    await hass.async_block_till_done()
    eid = entry.entry_id
    admin = await hass_ws_client(hass)
    freezer.move_to("2026-12-15T11:00:00+00:00")
    assert (await _call(admin, 1, type="smoobu/cleaning/set", entry_id=eid, key="1:2026-11-16", aktion="nachtragen",
                        benutzer_id=hass_read_only_user.id))["success"]
    # Einstellung: Standard 10, Grenzen 1–30
    meta = (await _call(admin, 2, type="smoobu/settings/get"))["result"]
    assert meta["werte"]["cleaning_keep_years"] == 10
    from custom_components.smoobu import settings as _settings
    _v, err = _settings.validate(hass, entry, {"cleaning_keep_years": 0}, None)
    assert err.get("cleaning_keep_years")
    board = entry.runtime_data.cleaning
    # 9 Jahre später: noch mit Person; 10 Jahre + 1 Tag: anonymisiert
    freezer.move_to("2035-12-15T11:00:00+00:00")
    board.state = None
    assert (await board._load())["1:2026-11-16"]["gereinigt_von"] == hass_read_only_user.id
    freezer.move_to("2036-11-17T11:00:00+00:00")
    await board._remind(None)
    v = board.state["1:2026-11-16"]
    assert v["gereinigt_von"] == "unbekannt" and v["gereinigt_name"] == "Unbekannt" and v["erledigt_von"] is None
    assert v["anonymisiert"] and v["status"] == "erledigt" and v["snapshot"]["datum"] == "2026-11-16"
    assert board._anonymize(board.state) == 0  # nur einmal


async def test_reinigungszeit_je_person(hass, setup, hass_ws_client, hass_read_only_user, freezer):  # noqa: F811
    """v1.19.1b4: Standard-Reinigungszeit je Person – gebucht > Person > allgemein (Kosten, Statistik, Board)."""
    entry = hass.config_entries.async_entries(DOMAIN)[0]
    uid = hass_read_only_user.id
    hass.config_entries.async_update_entry(entry, options={**entry.options, "user_roles": {uid: "reinigung"},
                                                          "cleaning_wages": {uid: 20.0}, "cost_cleaning_minutes": 45,
                                                          "cleaning_minutes_by_user": {uid: 90}})
    await hass.async_block_till_done()
    eid = entry.entry_id
    admin = await hass_ws_client(hass)
    keys = [x["key"] for x in (await _call(admin, 1, type="smoobu/cleaning/get"))["result"]["reinigungen"]]
    assert (await _call(admin, 2, type="smoobu/cleaning/set", entry_id=eid, key=keys[0], aktion="zuweisen", benutzer_id=uid))["success"]
    item = (await _call(admin, 3, type="smoobu/cleaning/get"))["result"]["reinigungen"][0]
    assert item["standard_minuten_person"] == 90
    c = entry.runtime_data
    await c.async_refresh()
    assert {r["id"]: r for r in c.records_all()}[1]["reinigung_kosten"] == 30.0  # 90 min × 20 €/h
    assert (await _call(admin, 4, type="smoobu/cleaning/set", entry_id=eid, key=keys[0], aktion="erledigt"))["success"]
    st = (await _call(admin, 5, type="smoobu/cleaning/stats", start="2026-11-01", end="2026-12-01"))["result"]
    assert st["liste"][0]["minuten"] == 90 and st["kosten"] == 30.0
    # gebuchte Dauer hat Vorrang
    assert (await _call(admin, 6, type="smoobu/cleaning/set", entry_id=eid, key=keys[0], aktion="dauer", minuten=60))["success"]
    st = (await _call(admin, 7, type="smoobu/cleaning/stats", start="2026-11-01", end="2026-12-01"))["result"]
    assert st["liste"][0]["minuten"] == 60 and st["kosten"] == 20.0
    # Einstellungen: Grenzen
    from custom_components.smoobu import settings as _settings
    _v, err = _settings.validate(hass, entry, {"cleaning_minutes_by_user": {uid: 0}}, None)
    assert err.get("cleaning_minutes_by_user")
    vals, err = _settings.validate(hass, entry, {"cleaning_minutes_by_user": {uid: 75, "x": ""}}, None)
    assert not err and vals["cleaning_minutes_by_user"] == {uid: 75}


async def test_reinigung_planen_sperren(hass, setup, hass_ws_client, hass_read_only_user, hass_read_only_access_token,  # noqa: F811
                                        aioclient_mock, freezer):
    """v1.20.0: Reinigungstag planen → Nächte bis zum Vortag sperren; Grenze nächste Belegung; nur „zuweisen“;
    verschieben = löschen + neu; früher erledigt → Rest ab Folgetag frei; Aufräumen bei Storno/von Hand gelöscht."""
    from .test_smoobu import BASE

    aioclient_mock.post(f"{BASE}/api/reservations", json={"id": 50})
    aioclient_mock.delete(f"{BASE}/api/reservations/50", status=204, text="")
    aioclient_mock.delete(f"{BASE}/api/reservations/3", status=204, text="")
    entry = hass.config_entries.async_entries(DOMAIN)[0]
    hass.config_entries.async_update_entry(entry, options={**entry.options, "user_roles": {hass_read_only_user.id: "reinigung"}})
    await hass.async_block_till_done()
    eid, key = entry.entry_id, "2:2026-11-21"  # Abreise 21.11., danach Sperre ab 25.11.
    admin = await hass_ws_client(hass)
    cleaner = await hass_ws_client(hass, hass_read_only_access_token)

    import json

    def body_of(call):
        raw = call[2]
        return json.loads(raw) if isinstance(raw, (bytes, str)) else raw

    def calls(method):
        return [c for c in aioclient_mock.mock_calls if c[0] == method and "/api/reservations" in str(c[1])
                and not str(c[1]).endswith("/messages")]

    item = next(x for x in (await _call(admin, 1, type="smoobu/cleaning/get"))["result"]["reinigungen"] if x["key"] == key)
    assert item["tag"] == "2026-11-21" and item["planbar_von"] == "2026-11-21" and item["planbar_bis"] == "2026-11-25"
    # Nur „Reinigung zuweisen“; Grenze = nächste Belegung (auch eine Sperre)
    assert (await _call(cleaner, 2, type="smoobu/cleaning/set", entry_id=eid, key=key, aktion="planen", datum="2026-11-24"))["error"]["code"] == "unauthorized"
    assert (await _call(admin, 3, type="smoobu/cleaning/set", entry_id=eid, key=key, aktion="planen", datum="2026-11-26"))["error"]["code"] == "out_of_range"
    assert (await _call(admin, 4, type="smoobu/cleaning/set", entry_id=eid, key=key, aktion="planen", datum="2026-11-20"))["error"]["code"] == "out_of_range"
    assert calls("POST") == []
    # Planen 25.11. (= Anreise der Folgebelegung erlaubt) → Sperre 21.–25.11. (Nächte bis Vortag)
    z = (await _call(admin, 5, type="smoobu/cleaning/set", entry_id=eid, key=key, aktion="planen", datum="2026-11-25"))["result"]["zustand"]
    assert z["geplant"] == "2026-11-25" and z["sperre_id"] == 50 and (z["sperre_von"], z["sperre_bis"]) == ("2026-11-21", "2026-11-25")
    body = body_of(calls("POST")[-1])
    assert (body["arrivalDate"], body["departureDate"], body["channelId"], body["apartmentId"]) == ("2026-11-21", "2026-11-25", 3, 123)
    assert body["notice"].startswith("Reinigung geplant (HA)")
    assert body["firstName"] == "Reinigung geplant"  # v1.21.0b7: Titel der Sperre
    item = next(x for x in (await _call(admin, 6, type="smoobu/cleaning/get"))["result"]["reinigungen"] if x["key"] == key)
    assert item["tag"] == "2026-11-25" and item["gesperrt_bis"] == "2026-11-25" and item["planbar_bis"] == "2026-11-25"
    # Verschieben → alte löschen, neue anlegen
    z = (await _call(admin, 7, type="smoobu/cleaning/set", entry_id=eid, key=key, aktion="planen", datum="2026-11-23"))["result"]["zustand"]
    assert len(calls("DELETE")) == 1 and body_of(calls("POST")[-1])["departureDate"] == "2026-11-23" and z["sperre_bis"] == "2026-11-23"
    # Zurück auf Abreise → Sperre frei
    z = (await _call(admin, 8, type="smoobu/cleaning/set", entry_id=eid, key=key, aktion="planen", datum=None))["result"]["zustand"]
    assert "geplant" not in z and "sperre_id" not in z and len(calls("DELETE")) == 2
    # Früher erledigt: Sperre 21.–25.11., am 22.11. abgehakt → Rest ab 23.11. frei (neu 21.–23.11.)
    await _call(admin, 9, type="smoobu/cleaning/set", entry_id=eid, key=key, aktion="planen", datum="2026-11-25")
    # Smoobu liefert die Sperre jetzt mit aus (sonst gälte sie nach der Karenzzeit als von Hand gelöscht)
    from .test_smoobu import BOOKINGS, mock_api

    aioclient_mock.clear_requests()
    blk = {**BOOKINGS[2], "id": 50, "arrival": "2026-11-21", "departure": "2026-11-25"}
    aioclient_mock.get(f"{BASE}/api/reservations", json={"page_count": 1, "page": 1, "bookings": [*BOOKINGS, blk]})
    mock_api(aioclient_mock)
    aioclient_mock.post(f"{BASE}/api/reservations", json={"id": 50})
    aioclient_mock.delete(f"{BASE}/api/reservations/50", status=204, text="")
    aioclient_mock.delete(f"{BASE}/api/reservations/3", status=204, text="")
    await entry.runtime_data.async_refresh()
    item = next(x for x in (await _call(admin, 91, type="smoobu/cleaning/get"))["result"]["reinigungen"] if x["key"] == key)
    assert item["naechste"]["datum"] == "2026-11-25"  # eigene Sperre zählt nicht als nächste Belegung
    freezer.move_to("2026-11-22T10:00:00+00:00")
    z = (await _call(admin, 92, type="smoobu/cleaning/set", entry_id=eid, key=key, aktion="erledigt"))["result"]["zustand"]
    assert z["status"] == "erledigt" and z["sperre_bis"] == "2026-11-23" and body_of(calls("POST")[-1])["departureDate"] == "2026-11-23"
    assert z["snapshot"]["geplant"] == "2026-11-25"
    assert (await _call(admin, 93, type="smoobu/cleaning/set", entry_id=eid, key=key, aktion="planen", datum="2026-11-24"))["error"]["code"] == "already_done"

    # Aufräumen: Reinigung gibt es nicht mehr → eigene Sperre löschen; Sperre fehlt in Smoobu → Planung zurück
    board = entry.runtime_data.cleaning
    board.state["99:2026-11-30"] = {"geplant": "2026-12-02", "sperre_id": 3, "sperre_von": "2026-11-30", "sperre_bis": "2026-12-02",
                                    "sperre_seit": "2026-11-01T00:00:00+00:00"}
    board.state[key].update({"status": "offen", "sperre_id": 77, "sperre_seit": "2026-11-01T00:00:00+00:00", "sperre_bis": "2026-11-25"})
    assert await board.async_reconcile() == 2
    assert str(calls("DELETE")[-1][1]).endswith("/api/reservations/3")
    assert "sperre_id" not in board.state["99:2026-11-30"] and "geplant" not in board.state[key]
    assert await board.async_reconcile() == 0


def test_plan_und_sperrbereich():
    from custom_components.smoobu.reinigung import block_range, plan_range

    item = {"datum": "2026-11-21", "naechste": None}
    assert plan_range(item, date(2026, 11, 15)) == ("2026-11-21", "2027-01-20")  # ohne Folgebelegung 60 Tage
    assert plan_range(item, date(2026, 11, 23)) == ("2026-11-23", "2027-01-20")  # Abreise vorbei → ab heute
    assert block_range(item, None, date(2026, 11, 15)) is None
    assert block_range(item, "2026-11-23", date(2026, 11, 15)) == ("2026-11-21", "2026-11-23")
    assert block_range(item, "2026-11-23", date(2026, 11, 22)) == ("2026-11-22", "2026-11-23")  # nicht rückwirkend
    assert block_range(item, "2026-11-23", date(2026, 11, 23)) is None


async def test_reinigung_anbieten(hass, setup, hass_read_only_user, hass_admin_user):  # noqa: F811
    """v1.20.0b7: offene Reinigungen einmal anbieten (Button „Übernehmen“), Übernahme per Push-Aktion,
    Angebot bei anderen entfernen, Meldung an Zuweisende, „schon vergeben“ für Nachzügler."""
    from homeassistant.core import Context

    p1 = async_mock_service(hass, "notify", "mobile_app_putz")
    p2 = async_mock_service(hass, "notify", "mobile_app_putz2")
    pa = async_mock_service(hass, "notify", "mobile_app_chef")
    other = await hass.auth.async_create_user("Putz 2")
    entry = hass.config_entries.async_entries(DOMAIN)[0]
    hass.config_entries.async_update_entry(entry, options={
        **entry.options, "cleaning_offer": True, "cleaning_offer_days": 14,
        "user_roles": {hass_read_only_user.id: "reinigung", other.id: "reinigung"},
        "cleaning_phones": {hass_read_only_user.id: "notify.mobile_app_putz", other.id: "notify.mobile_app_putz2",
                            hass_admin_user.id: "notify.mobile_app_chef"}})
    await hass.async_block_till_done()
    board = entry.runtime_data.cleaning
    await board.async_offers()
    await hass.async_block_till_done()
    # Zwei offene Reinigungen (16.11., 21.11.) → je ein Push an beide Reinigungskräfte, nicht an den Admin
    assert len(p1) == 2 and len(p2) == 2 and pa == []
    key = "1:2026-11-16"
    action = next(c.data["data"]["actions"][0]["action"] for c in p1 if c.data["data"]["tag"].endswith(key))
    assert action == f"SMOOBU_REINIGUNG_UEBERNEHMEN|{entry.entry_id}|{key}" and "wer übernimmt" in p1[0].data["title"]
    assert await board.async_offers() == 0  # einmal je Reinigung (16.11. ist schon als Erinnerung vermerkt)
    # Putz 1 übernimmt per Button → zugewiesen, Angebot bei Putz 2 entfernt, Admin informiert
    hass.bus.async_fire("mobile_app_notification_action", {"action": action}, context=Context(user_id=hass_read_only_user.id))
    await hass.async_block_till_done()
    assert board.state[key]["zugewiesen"] == hass_read_only_user.id
    assert p2[-1].data["message"] == "clear_notification" and p2[-1].data["data"]["tag"] == f"smoobu_reinigung_angebot_{key}"
    assert len(pa) == 1 and "übernommen" in pa[0].data["message"]
    # Putz 2 ist zu spät → „schon vergeben“
    hass.bus.async_fire("mobile_app_notification_action", {"action": action}, context=Context(user_id=other.id))
    await hass.async_block_till_done()
    assert board.state[key]["zugewiesen"] == hass_read_only_user.id and p2[-1].data["title"] == "🧹 Schon vergeben"


def test_arbeitszeiten_logik():
    """v1.21.0b2: Verfügbarkeit nach Wochentag/Zeitfenster und Abwesenheit; Fenster Check-out bis Check-in."""
    from custom_components.smoobu.reinigung import available, validate_availability, window_of

    item = {"datum": "2026-11-16", "check_out": "10:00", "naechste": {"datum": "2026-11-16", "check_in": "15:00", "sperre": False}}
    assert window_of(item, "2026-11-16") == (600, 900)
    assert window_of(item, "2026-11-17") == (0, 1439)  # später geplant: ganzer Tag
    av = validate_availability({"tage": {"0": ["09:00", "11:00"], "1": ["08:00", "12:00"]},
                                "abwesend": [{"von": "2026-11-23", "bis": "2026-11-29", "grund": "Urlaub"}]})
    assert available(None, "2026-11-16", (600, 900), 60)  # ohne Eintrag immer
    assert available(av, "2026-11-16", (600, 900), 60)  # Mo 10–11 = 60 min
    assert not available(av, "2026-11-16", (600, 900), 90)
    assert not available(av, "2026-11-18", (0, 1439), 60)  # Mittwoch nicht eingetragen
    assert not available(av, "2026-11-24", (0, 1439), 60)  # Urlaub
    assert available({"abwesend": av["abwesend"]}, "2026-11-18", (0, 1439), 60)  # nur Abwesenheit gepflegt
    for bad in ({"tage": {"7": ["09:00", "10:00"]}}, {"tage": {"0": ["11:00", "10:00"]}}, {"abwesend": [{"von": "2026-12-02", "bis": "2026-12-01"}]}):
        try:
            validate_availability(bad)
            raise AssertionError(bad)
        except ValueError:
            pass


async def test_arbeitszeiten_angebot(hass, setup, hass_ws_client, hass_read_only_user, hass_read_only_access_token):  # noqa: F811
    """Angebot nur an verfügbare Reinigungskräfte; eigene Zeiten pflegen, fremde nur mit „Reinigung zuweisen“."""
    p1 = async_mock_service(hass, "notify", "mobile_app_putz")
    p2 = async_mock_service(hass, "notify", "mobile_app_putz2")
    other = await hass.auth.async_create_user("Putz 2")
    entry = hass.config_entries.async_entries(DOMAIN)[0]
    hass.config_entries.async_update_entry(entry, options={
        **entry.options, "user_roles": {hass_read_only_user.id: "reinigung", other.id: "reinigung"},
        "cleaning_phones": {hass_read_only_user.id: "notify.mobile_app_putz", other.id: "notify.mobile_app_putz2"}})
    await hass.async_block_till_done()
    eid = entry.entry_id
    cleaner = await hass_ws_client(hass, hass_read_only_access_token)
    admin = await hass_ws_client(hass)
    # Putz 1 trägt sich nur dienstags ein (16.11. = Montag, 21.11. = Samstag) → bekommt kein Angebot
    r = await _call(cleaner, 1, type="smoobu/cleaning/times/set", entry_id=eid, zeiten={"tage": {"1": ["08:00", "12:00"]}})
    assert r["success"], r
    assert (await _call(cleaner, 2, type="smoobu/cleaning/times/set", entry_id=eid, benutzer_id=other.id,
                        zeiten={}))["error"]["code"] == "unauthorized"
    assert (await _call(cleaner, 3, type="smoobu/cleaning/times/set", entry_id=eid,
                        zeiten={"tage": {"1": ["12:00", "08:00"]}}))["error"]["code"] == "invalid_time"
    # Admin trägt bei Putz 2 Urlaub über den 21.11. ein
    assert (await _call(admin, 4, type="smoobu/cleaning/times/set", entry_id=eid, benutzer_id=other.id,
                        zeiten={"abwesend": [{"von": "2026-11-20", "bis": "2026-11-22"}]}))["success"]
    zeiten = (await _call(admin, 5, type="smoobu/cleaning/times/get", entry_id=eid))["result"]["zeiten"]
    assert set(zeiten) == {hass_read_only_user.id, other.id}
    assert set((await _call(cleaner, 6, type="smoobu/cleaning/times/get", entry_id=eid))["result"]["zeiten"]) == {hass_read_only_user.id}
    # Jetzt anbieten einschalten (lädt neu, Zeiten kommen aus dem eigenen Speicher)
    hass.config_entries.async_update_entry(entry, options={**entry.options, "cleaning_offer": True})
    await hass.async_block_till_done()
    await entry.runtime_data.cleaning.async_offers()
    await hass.async_block_till_done()
    assert p1 == [] and [c.data["data"]["tag"] for c in p2] == ["smoobu_reinigung_angebot_1:2026-11-16"]
