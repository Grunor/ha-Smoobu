"""Datenschutz-Prüfung der Screenshots per Texterkennung (v1.24.0).

Liest alle PNGs (Standard: docs/screenshots/*.png) mit tesseract und meldet:
- Sperrnamen aus der Umgebungsvariable SMOOBU_SPERRNAMEN (eine Zeile oder Komma je Name,
  z. B. als GitHub-Secret – echte Namen gehören nie ins Repo; Treffer werden ohne Wert ausgegeben),
- E-Mail-Adressen außerhalb von example.(com|org|net|de),
- IBANs und Telefonnummern im deutschen Format.

Aufruf: python tools/datenschutz_ocr.py [dateien …]   → Exit 1 bei Fund, 2 ohne tesseract.
"""
from __future__ import annotations

import os
import re
import shutil
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

EMAIL = re.compile(r"[\w.+-]+@([\w-]+\.)+[a-z]{2,}", re.I)
EMAIL_OK = re.compile(r"@(?:[\w-]+\.)*example\.(?:com|org|net|de)$", re.I)
IBAN = re.compile(r"\bDE\d{2}(?: ?\d{4}){4} ?\d{2}\b")
PHONE = re.compile(r"(?:\+49|\b0)\s?1[5-7]\d[\s/-]?\d{3,4}[\s-]?\d{3,5}\b")
PHONE_OK = re.compile(r"(?:\+49|0)\s?1[5-7]\d[\s/-]?(?:0{3,}|1234|123)")  # Demo-Nummern


def sperrnamen() -> list[str]:
    raw = os.environ.get("SMOOBU_SPERRNAMEN", "")
    return [n.strip() for n in re.split(r"[\n,;]", raw) if len(n.strip()) >= 3]


def ocr(png: Path) -> str:
    env = {**os.environ, "OMP_THREAD_LIMIT": "1"}  # parallel über Dateien statt Threads je Bild
    res = subprocess.run(["tesseract", str(png), "-", "-l", "deu"], capture_output=True, text=True, check=False, env=env)
    return res.stdout


def check(text: str, names: list[str]) -> list[str]:
    found = []
    for n in names:
        if re.search(rf"\b{re.escape(n)}\b", text, re.I):
            found.append("Sperrname")  # Wert nicht ausgeben (CI-Log ist öffentlich)
    for m in EMAIL.finditer(text):
        if not EMAIL_OK.search(m.group(0)):
            found.append(f"E-Mail {m.group(0)}")
    if IBAN.search(text):
        found.append("IBAN")
    for m in PHONE.finditer(text):
        if not PHONE_OK.match(m.group(0)):
            found.append("Telefonnummer")
    return found


def main(argv: list[str]) -> int:
    if not shutil.which("tesseract"):
        print("tesseract fehlt", file=sys.stderr)
        return 2
    files = [Path(a) for a in argv] or sorted(Path("docs/screenshots").glob("*.png"))
    names = sperrnamen()
    bad = 0
    with ThreadPoolExecutor(max_workers=os.cpu_count() or 2) as pool:
        texts = list(pool.map(ocr, files))
    for f, text in zip(files, texts, strict=True):
        hits = check(text, names)
        if hits:
            bad += 1
            print(f"✗ {f}: {', '.join(sorted(set(hits)))}")
    print(f"{len(files)} Bilder geprüft, {bad} mit Fund, {len(names)} Sperrnamen")
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
