"""v1.20.0b6 (Issue #23): Titel von Sperrzeiten aus Smoobu (guest-name) in Kalender und Datensätzen."""
from datetime import date

from custom_components.smoobu import rechte
from custom_components.smoobu.analytics import booking_record
from custom_components.smoobu.channels import booking_costs
from custom_components.smoobu.models import block_title

BLOCK = {"id": 9, "arrival": "2026-12-01", "departure": "2026-12-03", "apartment": {"id": 1, "name": "FW"},
         "channel": {"id": 11, "name": "Blocked channel"}, "guest-name": "Familie Müller", "firstname": "Familie",
         "lastname": "Müller", "is-blocked-booking": True}


def test_block_title():
    assert block_title(BLOCK) == "Familie Müller"
    assert block_title({**BLOCK, "guest-name": "", "firstname": "Eigennutzung", "lastname": ""}) == "Eigennutzung"
    assert block_title({**BLOCK, "guest-name": "", "firstname": None, "lastname": None}) == ""
    assert block_title({**BLOCK, "guest-name": "Sperre Home Assistant"}) == ""  # eigener Platzhalter der Integration


def test_record_und_rechte():
    def rec_of(b):
        return booking_record(b, lambda b: booking_costs(b, {}, 0.0, ["Direct booking"]), [], date(2026, 11, 29))

    rec = rec_of(BLOCK)
    assert rec["blockiert"] and rec["gast"] is None and rec["sperre_titel"] == "Familie Müller"
    assert rec_of({**BLOCK, "guest-name": "", "firstname": "", "lastname": ""})["sperre_titel"] is None
    assert rec_of({**BLOCK, "is-blocked-booking": False, "channel": {"id": 2, "name": "Direct booking"}})["sperre_titel"] is None
    # Titel kann ein Name sein → nur mit Recht „Gästedaten sehen“
    assert "sperre_titel" not in rechte.strip(rec, rechte.ROLES["reinigung"][1])
    assert rechte.strip(rec, rechte.ROLES["verwalter"][1])["sperre_titel"] == "Familie Müller"
