"""v1.24.0: Mustererkennung der Screenshot-Datenschutzprüfung (ohne tesseract)."""
import importlib.util
from pathlib import Path

spec = importlib.util.spec_from_file_location("datenschutz_ocr", Path(__file__).parents[1] / "tools" / "datenschutz_ocr.py")
mod = importlib.util.module_from_spec(spec)
spec.loader.exec_module(mod)


def test_check():
    assert mod.check("Kalle Kaffeebohne · kalle@example.com · +49 151 0000000", []) == []
    hits = mod.check("Frieda Fernweh frieda@mailbox.test DE12 3456 7890 1234 5678 90 0151 98765432", ["Fernweh"])
    assert "Sperrname" in hits and "IBAN" in hits and "Telefonnummer" in hits
    assert any(h.startswith("E-Mail") for h in hits)
    assert "Fernweh" not in " ".join(hits)  # Sperrnamen nie ausgeben
