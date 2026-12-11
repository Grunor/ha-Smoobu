"""v1.22.0b1: Stil- und Entscheidungsprofil des Assistenten (manuell oder alle 3 Monate, Standard aus; Demodaten)."""

from datetime import datetime

from homeassistant.core import SupportsResponse

from .test_smoobu import setup  # noqa: F401  (Fixture)


async def test_stilprofil(hass, setup):  # noqa: F811
    prompts = []

    async def fake_ai(call):
        prompts.append(call.data["instructions"])
        if "profil" in call.data["structure"]:
            return {"data": {"profil": "STIL: du, kurz, „Liebe Grüße“\nENTSCHEIDUNGEN: später Check-out bis 13 Uhr, wenn frei",
                             "fakten": "Fahrräder | in der Garage", "aenderungen": "Check-out-Regel ergänzt"}}
        return {"data": {"antwort": "Hallo, gern! Liebe Grüße", "absicht": "sonstiges", "dringend": False}}

    hass.services.async_register("ai_task", "generate_data", fake_ai, supports_response=SupportsResponse.ONLY)
    hass.config_entries.async_update_entry(setup, options={**setup.options, "ai_entity": "ai_task.fake"})
    await hass.async_block_till_done()
    a = hass.config_entries.async_get_entry(setup.entry_id).runtime_data.assistant
    for i in range(4):
        a.learn(2, f"Können wir länger bleiben? {i}", f"Hallo Max, bis 13 Uhr geht das gern. Liebe Grüße {i}", "smoobu")

    # Standard aus: der Sonntagslauf tut nichts
    sunday = datetime(2026, 12, 13, 3, 47)
    await a._profile_tick(sunday)
    assert prompts == [] and a.profile["vorschlag"] is None

    hass.config_entries.async_update_entry(setup, options={**setup.options, "ai_entity": "ai_task.fake", "ai_profile_auto": True})
    await hass.async_block_till_done()
    a = hass.config_entries.async_get_entry(setup.entry_id).runtime_data.assistant
    await a._profile_tick(datetime(2026, 12, 14, 3, 47))  # Montag: nichts
    assert prompts == []
    await a._profile_tick(sunday)
    assert len(prompts) == 1 and "Mustermann" not in prompts[0]  # pseudonymisiert (Kontoname „Max Host“ bleibt)
    prof = a.profile
    assert prof["vorschlag"]["text"].startswith("STIL") and prof["aktiv"] == ""
    assert prof["laeufe"][-1]["beispiele"] == 4 and prof["laeufe"][-1]["zeichen_ein"] > 0
    assert any(w["thema"] == "Fahrräder" and w["status"] == "vorschlag" for w in a.data["wissen"])
    # erst nach Bestätigung im Antwort-Prompt
    assert "PROFIL DER GASTGEBER" not in a._profile_text()
    a.profile_decide(True)
    assert a.profile["aktiv"].startswith("STIL") and a.profile["vorschlag"] is None
    # vor Ablauf von 3 Monaten kein automatischer Lauf, auch mit neuen Antworten
    a.learn(2, "Hund erlaubt?", "Ja, sehr gern. Liebe Grüße", "smoobu")
    a.learn(2, "Parken?", "Rechts nach dem Tor. Liebe Grüße", "smoobu")
    a.learn(2, "WLAN?", "Steht in der Mappe. Liebe Grüße", "smoobu")
    await a._profile_tick(sunday)
    assert len(prompts) == 1
    # manuell jederzeit; ohne neue Antworten kein KI-Aufruf
    run = await a.build_profile(force=True)
    assert len(prompts) == 2 and run["beispiele"] == 3
    run = await a.build_profile(force=True)
    assert len(prompts) == 2 and run.get("uebersprungen")
    # selbst bearbeiten
    a.profile_decide(False, "STIL: Sie")
    assert a.profile["aktiv"] == "STIL: Sie"
