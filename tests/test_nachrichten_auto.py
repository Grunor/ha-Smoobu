"""v1.24.0b1: automatische Nachrichten – Fälligkeit, Filter, Platzhalter, einmal senden, kein Rückwirken. Nur Demodaten."""

from datetime import datetime, timedelta
from types import SimpleNamespace

from homeassistant.util import dt as dt_util

from custom_components.smoobu import nachrichten_auto as na

from .test_smoobu import setup  # noqa: F401  (Fixture)

TZ = dt_util.get_default_time_zone()


def _rec(**kw):
    r = {"id": 1, "blockiert": False, "storniert": False, "gruppe": "Direkt", "kanal": "Direct booking", "hund": False,
         "sprache": "de", "vorname": "Kalle", "gast": "Kalle Kaffeebohne", "anreise": "2027-05-10", "abreise": "2027-05-13",
         "naechte": 3, "personen": 2, "brutto": 300.0, "offen": 0.0, "bezahlt": True, "erstellt": "2027-05-01T09:00:00+02:00",
         "wohnung_id": 7}
    r.update(kw)
    return r


def _rule(**kw):
    base = {"ausloeser": "vor_anreise", "tage": 3, "uhrzeit": "10:00", "text": "Hallo {vorname}, Anreise {anreise} {unbekannt}"}
    base.update(kw)
    return na.validate_rules([base], "2027-05-01T00:00")[0]


def test_validate_und_aktiv_seit():
    r = _rule()
    assert r["aktiv_seit"] == "2027-05-01T00:00" and r["gruppe"] == "alle"
    again = na.validate_rules([{**r}], "2027-06-01T00:00", [r])[0]
    assert again["aktiv_seit"] == "2027-05-01T00:00"  # bleibt erhalten
    off = na.validate_rules([{**r, "aktiv": False}], "2027-06-01T00:00", [r])[0]
    assert off["aktiv_seit"] is None
    for bad in ({"ausloeser": "x", "text": "a"}, {"ausloeser": "buchung", "text": ""}, {"ausloeser": "buchung", "text": "a", "uhrzeit": "25:00"}):
        try:
            na.validate_rules([bad])
            raise AssertionError(bad)
        except ValueError:
            pass


def test_faelligkeit_filter_platzhalter():
    assert na.due_at(_rule(), _rec(), TZ) == datetime(2027, 5, 7, 10, 0, tzinfo=TZ)
    assert na.due_at(_rule(ausloeser="nach_abreise", tage=1), _rec(), TZ).date().isoformat() == "2027-05-14"
    assert na.due_at(_rule(ausloeser="zahlung_offen", tage=7), _rec(), TZ) is None  # bezahlt
    assert na.due_at(_rule(ausloeser="zahlung_offen", tage=7), _rec(offen=50.0, bezahlt=False), TZ).date().isoformat() == "2027-05-08"
    assert na.due_at(_rule(ausloeser="storno"), _rec(), TZ) is None
    assert na.matches(_rule(gruppe="portal"), _rec()) is False and na.matches(_rule(hund="ja"), _rec()) is False
    assert na.matches(_rule(sprache="nicht_de"), _rec(sprache="en")) is True
    assert na.render("Hallo {vorname}, {anreise}, {preis} {x}", _rec()) == "Hallo Kalle, 10.05.2027, 300,00 € {x}"


async def test_senden_einmal_doppelt_fehler(hass):
    tz = dt_util.get_default_time_zone()
    sent, history = [], []

    async def send(bid, text):
        if text == "FAIL":
            raise RuntimeError("down")
        sent.append((bid, text))

    async def msgs(bid):
        return history

    rules = [_rule(), _rule(id="r2", ausloeser="buchung", text="Danke {vorname}")]
    opts = {"auto_nachrichten_an": True, "auto_nachrichten": rules}
    c = SimpleNamespace(config_entry=SimpleNamespace(entry_id="e1", options=opts), data=True,
                        client=SimpleNamespace(send_message=send, get_messages=msgs), records_all=lambda: [_rec()], guide=None)
    a = na.AutoMessages(hass, c)
    now = datetime(2027, 5, 7, 10, 5, tzinfo=tz)
    assert await a.async_run(now) == 1  # vor_anreise fällig; Buchung (01.05.) älter als 2 Tage → nicht nachsenden
    assert sent == [(1, "Hallo Kalle, Anreise 10.05.2027 {unbekannt}")]
    assert await a.async_run(now + timedelta(minutes=10)) == 0  # nur einmal
    # Doppelt: derselbe Text steht schon im Verlauf → nicht senden, aber als erledigt merken
    a.data["gesendet"].clear()
    history.append({"message": "<p>Hallo Kalle, Anreise 10.05.2027 {unbekannt}</p>"})
    assert await a.async_run(now) == 0 and a.data["protokoll"][0]["status"] == "vorhanden"
    # Fehler → Protokoll + Aufgabe, nicht als gesendet markiert
    history.clear()
    c.config_entry.options = {**opts, "auto_nachrichten": [_rule(id="r3", text="FAIL")]}
    assert await a.async_run(now) == 0
    assert a.errors() and a.errors()[0]["regel"] == "r3"
    # vor Aktivierung fällig → nichts
    c.config_entry.options = {**opts, "auto_nachrichten": [{**_rule(id="r4"), "aktiv_seit": "2027-05-08T00:00"}]}
    a.data["gesendet"].clear()
    assert await a.async_run(now) == 0


async def test_einstellungen_speichern(hass, setup, hass_ws_client):  # noqa: F811
    """Speichern über die Einstellungskarte: Hauptschalter an → jede Regel bekommt „aktiv seit“ = jetzt."""
    from custom_components.smoobu.const import DOMAIN

    entry = hass.config_entries.async_entries(DOMAIN)[0]
    ws = await hass_ws_client(hass)
    await ws.send_json({"id": 1, "type": "smoobu/settings/set", "entry_id": entry.entry_id, "changes": {
        "auto_nachrichten_an": True, "auto_nachrichten": [{"ausloeser": "buchung", "text": "Danke {vorname}"}]}})
    assert (await ws.receive_json())["result"]["ok"]
    rules = hass.config_entries.async_entries(DOMAIN)[0].options["auto_nachrichten"]
    assert rules[0]["aktiv_seit"] and rules[0]["id"]
    await ws.send_json({"id": 2, "type": "smoobu/autonachrichten/vorschau", "entry_id": entry.entry_id,
                        "regel": {"ausloeser": "buchung", "text": "Hallo {vorname}"}})
    assert (await ws.receive_json())["result"]["text"].startswith("Hallo")
    await ws.send_json({"id": 3, "type": "smoobu/autonachrichten/get", "entry_id": entry.entry_id})
    assert (await ws.receive_json())["result"]["an"] is True
    # v1.24.0: Probe an mich – ohne Empfänger Fehler, mit Empfänger Push (nie an den Gast)
    from pytest_homeassistant_custom_component.common import async_mock_service

    await ws.send_json({"id": 4, "type": "smoobu/autonachrichten/probe", "entry_id": entry.entry_id,
                        "regel": {"ausloeser": "buchung", "text": "Hallo {vorname}"}})
    assert (await ws.receive_json())["error"]["code"] == "no_recipients"
    calls = async_mock_service(hass, "notify", "handy_test")
    hass.config_entries.async_update_entry(entry, options={**entry.options, "notify_nachricht_to": ["notify.handy_test"]})
    await hass.async_block_till_done()
    await ws.send_json({"id": 5, "type": "smoobu/autonachrichten/probe", "entry_id": entry.entry_id,
                        "regel": {"ausloeser": "buchung", "name": "Test", "text": "Hallo {vorname}"}})
    res = (await ws.receive_json())["result"]
    await hass.async_block_till_done()
    assert res["empfaenger"] == 1 and calls and calls[0].data["message"].startswith("Hallo")
    assert calls[0].data["title"] == "Probe: Test"
    assert not hass.config_entries.async_entries(DOMAIN)[0].runtime_data.automsg.data["gesendet"]


async def test_gaestemappe_aus_nicht_senden(hass):
    """v1.24.0b2: {gaestemappe} ohne Link (Gästemappe aus) → nicht mit Lücke senden, Fehler melden (einmal)."""
    tz = dt_util.get_default_time_zone()
    sent = []

    async def send(bid, text):
        sent.append(text)

    async def msgs(bid):
        return []

    rule = _rule(text="Hallo {vorname}: {gaestemappe}")
    c = SimpleNamespace(config_entry=SimpleNamespace(entry_id="e2", options={"auto_nachrichten_an": True, "auto_nachrichten": [rule]}),
                        data=True, client=SimpleNamespace(send_message=send, get_messages=msgs), records_all=lambda: [_rec()], guide=None)
    a = na.AutoMessages(hass, c)
    now = datetime(2027, 5, 7, 10, 5, tzinfo=tz)
    assert await a.async_run(now) == 0 and await a.async_run(now) == 0
    assert sent == [] and len(a.errors()) == 1 and "ausgeschaltet" in a.errors()[0]["fehler"]
    assert "hinweis" in a.preview(rule)


async def test_ki_uebersetzung(hass):
    """v1.24.0b2: Vorlage per KI in die Gastsprache – nur mit Häkchen, Platzhalter müssen erhalten bleiben."""
    sent = []

    async def send(bid, text):
        sent.append(text)

    async def msgs(bid):
        return []

    class Guide:
        enabled = False

        async def translations(self, lang, sources, wait=None):
            return {s: s.replace("Hallo", "Ciao") for s in sources}

    tz = dt_util.get_default_time_zone()
    rule = _rule(text="Hallo {vorname}")
    opts = {"auto_nachrichten_an": True, "auto_nachrichten_ki": True, "auto_nachrichten": [rule]}
    c = SimpleNamespace(config_entry=SimpleNamespace(entry_id="e3", options=opts),
                        data=True, client=SimpleNamespace(send_message=send, get_messages=msgs),
                        records_all=lambda: [_rec(sprache="it")], guide=Guide())
    a = na.AutoMessages(hass, c)
    assert await a.async_run(datetime(2027, 5, 7, 10, 5, tzinfo=tz)) == 1 and sent == ["Ciao Kalle"]
    c.config_entry.options = {**opts, "auto_nachrichten_ki": False}
    assert await a._translated(rule, _rec(sprache="it")) == "Hallo {vorname}"


async def test_link_und_tuercode(hass):
    """HACS-Review: Link je Versand neu und als gesendet vermerkt; Türcode als Platzhalter; Vorschau ohne beides."""
    sent, history, marked, tries = [], [], [], []

    async def send(bid, text):
        tries.append(text)
        if len(tries) == 1:
            raise RuntimeError("down")
        sent.append(text)

    async def msgs(bid):
        return history

    class Guide:
        enabled, n = True, 0

        def base_url(self):
            return "https://ha.example.org"

        async def issue_link(self, bid):
            self.n += 1
            return f"https://ha.example.org/x{self.n}"

        async def mark_sent(self, bid, stamp):
            marked.append(bid)

    doors = SimpleNamespace(enabled=True, code_for_send=lambda bid: "482913")
    rule = _rule(text="Hallo {vorname}, Mappe {gaestemappe} und Code {tuercode} für eure Anreise am {anreise}")
    c = SimpleNamespace(config_entry=SimpleNamespace(entry_id="e4", options={"auto_nachrichten_an": True, "auto_nachrichten": [rule]}),
                        data=True, client=SimpleNamespace(send_message=send, get_messages=msgs), records_all=lambda: [_rec()],
                        guide=Guide(), doorcodes=doors)
    a = na.AutoMessages(hass, c)
    now = datetime(2027, 5, 7, 10, 5, tzinfo=dt_util.get_default_time_zone())
    assert await a.async_run(now) == 0 and not marked
    assert await a.async_run(now) == 1 and marked == [1]
    assert sent == ["Hallo Kalle, Mappe https://ha.example.org/x2 und Code 482913 für eure Anreise am 10.05.2027"]
    assert "482913" not in str(a.data)
    # schon im Verlauf (mit anderem Link) → nicht doppelt
    a.data["gesendet"].clear()
    history.append({"message": sent[0]})
    assert await a.async_run(now) == 0 and a.data["protokoll"][0]["status"] == "vorhanden"
    # ohne Code nicht mit Lücke senden
    history.clear()
    a.data["gesendet"].clear()
    a.data["protokoll"].clear()
    doors.code_for_send = lambda bid: None
    assert await a.async_run(now) == 0 and "Türcode" in a.errors()[0]["fehler"]
