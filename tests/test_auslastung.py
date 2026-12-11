"""v1.22.0b1 (#29): Auslastungsoptimierer – Logik und Websocket (nur Demodaten)."""

from datetime import date, timedelta

import pytest

from custom_components.smoobu import auslastung
from custom_components.smoobu.const import DOMAIN

from .test_smoobu import BASE, setup  # noqa: F401  (Fixture)

T = date(2027, 3, 1)


def d(n: int) -> str:
    return (T + timedelta(days=n)).isoformat()


def rec(i, apt, a, b, gruppe="Direkt", **kw):
    return {"id": i, "wohnung_id": apt, "anreise": d(a), "abreise": d(b), "gruppe": gruppe, "gast": f"Gast {i}", **kw}


def test_unverkaeufliche_naechte():
    recs = [rec(1, 10, 10, 13), rec(2, 10, 14, 16), rec(3, 10, 20, 22)]
    assert auslastung.lost_nights(recs, T, 180, 2) == 1  # 1 Nacht zwischen 13 und 14
    assert auslastung.lost_nights(recs, T, 180, 5) == 1 + 4
    assert auslastung.lost_nights([rec(1, 10, 3, 5)], T, 180, 2) == 0  # Anfang/Ende zählen nicht


def test_luecke_schliessen():
    # Zimmer 10: 10–13 und 14–16 (1 Nacht Lücke); Zimmer 20: 16–20
    by = {10: [rec(1, 10, 10, 13), rec(2, 10, 14, 16)], 20: [rec(3, 20, 16, 20)]}
    res = auslastung.plan(by, [[10, 20]], T)
    assert res["vorher"] == 1 and res["nachher"] == 0
    assert len(res["schritte"]) == 1 and res["schritte"][0]["nach"] == 20  # eine Verschiebung genügt
    # ignoriert → kein Vorschlag mehr
    assert auslastung.plan(by, [[10, 20]], T, ignored={"1>20", "2>20"})["schritte"] == []


def test_regeln_portal_vorlauf_belegt():
    by = {10: [rec(1, 10, 10, 13, gruppe="Portal"), rec(2, 10, 14, 16, gruppe="Portal")], 20: [rec(3, 20, 16, 20)]}
    assert auslastung.plan(by, [[10, 20]], T)["schritte"] == []  # Portal nicht verschiebbar
    by = {10: [rec(1, 10, 2, 5), rec(2, 10, 6, 8)], 20: [rec(3, 20, 8, 12)]}
    assert auslastung.plan(by, [[10, 20]], T, lead_days=7)["schritte"] == []  # zu kurz vor Anreise
    by = {10: [rec(1, 10, 10, 13), rec(2, 10, 14, 16)], 20: [rec(3, 20, 12, 20)]}
    assert auslastung.plan(by, [[10, 20]], T)["schritte"] == []  # Ziel belegt
    by = {10: [rec(1, 10, 10, 13), rec(2, 10, 14, 16)], 20: [rec(3, 20, 16, 20)]}
    assert auslastung.plan(by, [[10, 99]], T)["schritte"] == []  # Unterkunft außerhalb der Daten/Gruppe


def test_verdichten():
    by = {10: [rec(1, 10, 10, 13)], 20: [rec(2, 20, 20, 23), rec(3, 20, 30, 35)]}
    res = auslastung.plan(by, [[10, 20]], T, goal="verdichten")
    assert {s["buchung_id"] for s in res["schritte"]} == {2, 3} and all(s["nach"] == 10 for s in res["schritte"])
    assert all(s["grund"] == "verdichten" for s in res["schritte"])
    assert auslastung.plan(by, [[10, 20]], T)["schritte"] == []  # Ziel „Lücken“: nichts zu tun
    # nie neue unverkäufliche Nacht: 2 passt nur mit 1-Nacht-Lücke nach 10
    by = {10: [rec(1, 10, 10, 13), rec(4, 10, 14, 18)], 20: [rec(2, 20, 18, 20), rec(5, 20, 30, 33)]}
    res = auslastung.plan(by, [[10, 20]], T, goal="verdichten")
    after = {10: list(by[10]), 20: list(by[20])}
    for s in res["schritte"]:
        r = next(x for x in after[s["von"]] if x["id"] == s["buchung_id"])
        after[s["von"]].remove(r)
        after[s["nach"]].append(r)
    assert auslastung.score(after, T, 180, 2) <= auslastung.score(by, T, 180, 2)


def test_gruppen_pruefen():
    assert auslastung.clean_groups([[1, 2], [3]]) == [[1, 2]]
    with pytest.raises(ValueError):
        auslastung.clean_groups([[1, 2], [2, 3]])
    with pytest.raises(ValueError):
        auslastung.clean_groups([[1, 9]], {1, 2})


async def test_optimizer_websocket(hass, setup, hass_ws_client):  # noqa: F811
    entry = hass.config_entries.async_entries(DOMAIN)[0]
    ws = await hass_ws_client(hass)
    await ws.send_json({"id": 1, "type": "smoobu/optimizer/get"})
    r = await ws.receive_json()
    assert r["success"] and r["result"]["schritte"] == []  # aus
    await ws.send_json({"id": 2, "type": "smoobu/settings/set", "entry_id": entry.entry_id,
                        "changes": {"optimizer_mode": "vorschlag", "optimizer_goal": "verdichten", "optimizer_groups": [[123, 456]]}})
    r = await ws.receive_json()
    assert r["result"]["ok"], r
    await ws.send_json({"id": 3, "type": "smoobu/settings/set", "entry_id": entry.entry_id,
                        "changes": {"optimizer_groups": [[123, 123]]}})
    assert (await ws.receive_json())["result"]["ok"] is False
    await hass.async_block_till_done()
    opt = hass.config_entries.async_entries(DOMAIN)[0].runtime_data.optimizer
    assert opt.mode == "vorschlag" and opt.groups() == [[123, 456]]
    await ws.send_json({"id": 4, "type": "smoobu/optimizer/apply", "reservation_id": 2, "wohnung_id": 999})
    assert (await ws.receive_json())["error"]["code"] == "invalid"  # nicht in der Gruppe
    await ws.send_json({"id": 5, "type": "smoobu/optimizer/apply", "reservation_id": 2, "wohnung_id": 456, "ignorieren": True})
    assert (await ws.receive_json())["result"]["ignoriert"] is True
    assert "2>456" in opt.ignored


def test_kompromiss_und_wochentage():
    # Verdichten: 2 (20–23) nach 10 schieben würde in 10 eine 1-Nacht-Lücke (13→14? nein: 13–20 frei) …
    # Aufbau: 10 hat 10–13 und 24–30; 2 (14–24) aus 20 passt nach 10 und lässt 1 Nacht (13–14) frei.
    by = {10: [rec(1, 10, 10, 13), rec(3, 10, 24, 30)], 20: [rec(2, 20, 14, 24)]}
    res = auslastung.plan(by, [[10, 20]], T, goal="verdichten", tol=1)
    assert [(s["buchung_id"], s["neue_luecke"]) for s in res["schritte"]] == [(2, 1)]
    assert auslastung.plan(by, [[10, 20]], T, goal="verdichten", tol=0)["schritte"] == []
    # Wochentage: Lücke am schwachen Tag zählt weniger
    w = auslastung.weekday_weights([rec(9, 10, -14, -7)], T)  # eine Woche belegt → alle Tage gleich
    assert set(w.values()) == {1.0}
    w = {i: 1.0 for i in range(7)}
    w[(T + timedelta(days=3)).weekday()] = 0.2
    assert auslastung.lost_nights([rec(1, 10, 1, 3), rec(2, 10, 4, 6)], T, 180, 2, weights=w) == 0.2
    assert auslastung.lost_nights([rec(1, 10, 1, 3), rec(2, 10, 4, 6)], T, 180, 2) == 1


async def test_ki_prueft_regeln(hass, setup, hass_ws_client):  # noqa: F811
    """KI greift nicht ein: Vorschläge landen offen, übernommen wird nur per Klick (Recht „einstellungen“)."""
    from homeassistant.core import SupportsResponse

    prompts = []

    async def fake_ai(call):
        prompts.append(call.data["instructions"])
        return {"data": {"vorschlaege": "optimizer_min_nights | 3 | Aufenthalte meist ≥ 3 Nächte\nunbekannt | 5 | x\noptimizer_lead_days | abc | x",
                         "hinweise": "Mindestaufenthalt dienstags senken"}}

    hass.services.async_register("ai_task", "generate_data", fake_ai, supports_response=SupportsResponse.ONLY)
    entry = hass.config_entries.async_entries(DOMAIN)[0]
    hass.config_entries.async_update_entry(entry, options={**entry.options, "ai_entity": "ai_task.fake"})
    await hass.async_block_till_done()
    opt = hass.config_entries.async_entries(DOMAIN)[0].runtime_data.optimizer
    # Standard aus: geplanter Lauf tut nichts
    await opt._ai_tick(dt_now())
    assert prompts == []
    ws = await hass_ws_client(hass)
    await ws.send_json({"id": 1, "type": "smoobu/optimizer/ai", "aktion": "pruefen"})
    r = await ws.receive_json()
    assert r["success"] and r["result"]["neu"] == 2, r
    assert "Max" not in prompts[0] and "Mustermann" not in prompts[0] and "KENNZAHLEN" in prompts[0]  # keine Gastdaten
    await ws.send_json({"id": 2, "type": "smoobu/optimizer/get"})
    ki = (await ws.receive_json())["result"]["ki"]
    regel = next(v for v in ki if v["art"] == "regel")
    assert regel["schluessel"] == "optimizer_min_nights" and regel["neu"] == 3
    assert hass.config_entries.async_entries(DOMAIN)[0].options.get("optimizer_min_nights") in (None, 2)  # nichts geändert
    await ws.send_json({"id": 3, "type": "smoobu/optimizer/ai", "aktion": "uebernehmen", "vorschlag_id": regel["id"]})
    assert (await ws.receive_json())["success"]
    await hass.async_block_till_done()
    assert hass.config_entries.async_entries(DOMAIN)[0].options["optimizer_min_nights"] == 3


def dt_now():
    from homeassistant.util import dt as dt_util
    return dt_util.now()


def test_kennzahlen_ohne_gastdaten():
    by = {10: [rec(1, 10, -30, -27, vorlauf_tage=10, naechte=3), rec(2, 10, -26, -24, vorlauf_tage=2, naechte=2),
               rec(3, 10, 5, 8)]}
    st = auslastung.stats(by, T, {10: "Zimmer A"})
    z = st["unterkuenfte"]["Zimmer A"]
    assert z["aufenthalte"] == 2 and z["luecken_vergangen"] == {"≤1": 1} and z["anteil_direkt_prozent"] == 100
    assert "Gast" not in str(st)
