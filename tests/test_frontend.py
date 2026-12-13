"""v1.19.0b11: Karten komprimiert (gzip) und mit Cache-Header ausliefern."""
import gzip
from pathlib import Path

from homeassistant.setup import async_setup_component

from custom_components.smoobu import frontend


def test_gzip_fassung(tmp_path: Path):
    src = tmp_path / "smoobu-cards.js"
    src.write_text("console.log('x');" * 500)
    frontend._write_gzip(src)  # noqa: SLF001
    gz = tmp_path / "smoobu-cards.js.gz"
    assert gz.exists() and gzip.decompress(gz.read_bytes()) == src.read_bytes() and gz.stat().st_size < src.stat().st_size / 5
    before = gz.stat().st_mtime_ns
    frontend._write_gzip(src)  # aktuell → nicht neu schreiben  # noqa: SLF001
    assert gz.stat().st_mtime_ns == before


async def test_auslieferung(hass, hass_client):
    assert await async_setup_component(hass, "http", {})
    hass.data.pop("smoobu_frontend", None)
    await frontend.async_register_frontend(hass)
    client = await hass_client()
    resp = await client.get(f"{frontend.URL_BASE}/{frontend.CARDS_FILE}", headers={"Accept-Encoding": "gzip"})
    assert resp.status == 200
    assert resp.headers.get("Content-Encoding") == "gzip"
    assert "max-age" in resp.headers.get("Cache-Control", "")
    assert "SMOOBU-CARDS" in await resp.text()


def test_beta_nicht_im_feldtitel():
    """v1.22.0b1: Feldtitel werden escaped – ein BETA-Label im Titel erschiene als Rohtext."""
    import re
    from pathlib import Path

    js = (Path(__file__).parents[1] / "custom_components" / "smoobu" / "www" / "smoobu-cards.js").read_text(encoding="utf-8")
    assert not re.findall(r"this\.fld\(`[^`]*\$\{beta\(", js)


def test_keine_doppelten_methoden_in_klassen():
    """v1.21.0: zwei gleichnamige Methoden in einer Klasse überschreiben sich still (guideBlock-Fehler)."""
    import re
    from collections import Counter
    from pathlib import Path

    js = (Path(__file__).parents[1] / "custom_components" / "smoobu" / "www" / "smoobu-cards.js").read_text(encoding="utf-8")
    for body in re.split(r"\nclass \w+", js)[1:]:
        body = body.split("\n}\n")[0]
        names = Counter(re.findall(r"\n  (?:async )?([a-zA-Z_]\w*)\([^)]*\) \{", body))
        assert not [n for n, c in names.items() if c > 1 and n not in ("if", "for", "while", "switch")], names


def test_buchungsdialog_nutzt_hass_nicht__hass():
    """1.22.1: Der Buchungsdialog bekommt `el.hass` – `this._hass` ist dort leer (Fehler bei Buchungen mit Fotos)."""
    js = (Path(__file__).parents[1] / "custom_components/smoobu/www/smoobu-cards.js").read_text()
    start = js.index("class SmoobuBookingDialog")
    end = js.index("\nclass ", start + 10)
    assert "this._hass" not in js[start:end]


def test_beta_label_nicht_im_feldtitel():
    """1.22.1: fld() escaped den Titel – BETA-Abzeichen gehören in den Inhalt, sonst erscheint rohes HTML."""
    import re

    js = (Path(__file__).parents[1] / "custom_components/smoobu/www/smoobu-cards.js").read_text()
    assert not re.search(r"this\.fld\(`[^`]*betaInline", js)
