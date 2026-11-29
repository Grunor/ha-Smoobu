"""Wöchentlichen Release-Vorschlag als Markdown erzeugen (Ausgabe auf stdout).

Aufgerufen von .github/workflows/release-vorschlag.yml (seit v1.20.1, Entscheidung Betreiber 29.11.2026:
feste Prüfungen laufen als GitHub-Action, Freigabe/Installation/Neustart macht weiterhin der Betreiber).

Prüft:
- Commits auf develop, die nicht auf main sind
- Version in manifest.json auf main und develop, Betas seit dem letzten stabilen Release (Tags)
- Changelog-Abschnitte seit dem letzten stabilen Release (Unveröffentlicht + Betas)
- Vorschlag für die nächste Version nach SemVer (Heuristik, bitte prüfen)
- Doku-Stand: Screenshots älter als die letzte Änderung an der Oberfläche, README seit dem letzten Release geändert?
- Offene BETA-Kennzeichnungen aus docs/BETA.md
"""

from __future__ import annotations

import json
import re
import subprocess


def git(*args: str) -> str:
    """Git-Befehl ausführen und Ausgabe ohne Zeilenende zurückgeben."""
    return subprocess.run(["git", *args], check=True, capture_output=True, text=True).stdout.strip()


def version(ref: str) -> str:
    """Version aus custom_components/smoobu/manifest.json auf einem Branch lesen."""
    return json.loads(git("show", f"{ref}:custom_components/smoobu/manifest.json"))["version"]


def vtuple(v: str) -> tuple[int, int, int]:
    """'1.20.0b3' → (1, 20, 0) – nur der stabile Teil."""
    m = re.match(r"(\d+)\.(\d+)\.(\d+)", v)
    return (int(m[1]), int(m[2]), int(m[3])) if m else (0, 0, 0)


def main() -> None:
    v_main, v_dev = version("origin/main"), version("origin/develop")
    commits = [c for c in git("log", "--format=%h %s", "origin/main..origin/develop").splitlines() if c]

    # Betas seit dem letzten stabilen Release (Tags vX.Y.ZbN mit höherem stabilen Teil als main)
    tags = git("tag", "--list", "v*").split()
    betas = sorted((t for t in tags if re.search(r"(a|b|rc)\d+$", t) and vtuple(t[1:]) > vtuple(v_main)),
                   key=lambda t: [int(x) for x in re.findall(r"\d+", t)])

    # Changelog von develop: alles zwischen „## Unveröffentlicht“ und der Überschrift der Version auf main
    log = git("show", "origin/develop:CHANGELOG.md")
    start = log.find("## Unveröffentlicht")
    stop = re.search(rf"^## {re.escape(v_main)}( |$)", log, re.M)
    sections = log[start:stop.start() if stop else None].strip() if start >= 0 else ""

    # SemVer-Vorschlag (Heuristik): Beta auf develop → deren stabile Version; sonst nach Inhalt
    M, m, p = vtuple(v_main)
    breaking = bool(re.search(r"⚠️|Entitäts-ID|entity ID", sections))
    feature = bool(re.search(r"^- \*\*|neu(e|er|es)? |new ", sections, re.M | re.I))
    if re.search(r"(a|b|rc)\d+$", v_dev):
        proposal, why = ".".join(map(str, vtuple(v_dev))), "laufende Beta auf develop"
    elif breaking:
        proposal, why = f"{M + 1}.0.0", "Hinweis auf geänderte Entitäts-IDs/Breaking Change"
    elif feature:
        proposal, why = f"{M}.{m + 1}.0", "neue Funktion(en)"
    else:
        proposal, why = f"{M}.{m}.{p + 1}", "nur Korrekturen"

    # Doku-Stand seit dem letzten stabilen Release: Oberfläche geändert? Screenshots/README nachgezogen?
    # (Ein Vergleich je Bild wäre unzuverlässig: unveränderte Neu-Renderings erzeugen keinen Commit.)
    base = f"v{v_main}" if f"v{v_main}" in tags else None

    def changed(*paths: str) -> list[str]:
        if not base:
            return []
        return [f for f in git("diff", "--name-only", f"{base}..origin/develop", "--", *paths).splitlines() if f]

    ui_changed = changed("custom_components/smoobu/www", "custom_components/smoobu/translations")
    shots_changed = changed("docs/screenshots")
    readme_changed = bool(changed("README.md")) if base else None
    pngs = [p for p in git("ls-tree", "--name-only", "origin/develop", "docs/screenshots/").split() if p.endswith(".png")]

    beta_md = git("show", "origin/develop:docs/BETA.md")
    beta_rows = [r for r in beta_md.splitlines() if r.startswith("| `")]

    out = [f"## Release-Vorschlag: v{proposal}" if commits else f"## Keine neuen Änderungen seit v{v_main}", ""]
    out += [f"- Version main: **{v_main}**, develop: **{v_dev}**",
            f"- Commits develop → main: **{len(commits)}**",
            f"- Betas seit v{v_main}: {', '.join(betas) if betas else 'keine'}",
            *([f"- Vorschlag: **v{proposal}** ({why}; automatisch – bitte prüfen)"] if commits else [])]
    if breaking:
        out.append("- ⚠️ Changelog erwähnt geänderte Entitäts-IDs bzw. Breaking Changes")
    out += ["", "### Doku-Stand (Regel: Screenshots und Beschreibung immer mit aktualisieren)",
            f"- README seit v{v_main} geändert: " + ({True: "ja", False: "**nein**", None: "unbekannt"}[readme_changed]),
            f"- Oberfläche (Karten/Übersetzungen) seit v{v_main} geändert: " + ("**ja**" if ui_changed else "nein"),
            f"- Screenshots seit v{v_main} neu: **{len(shots_changed)}** von {len(pngs)}"
            + (" – ⚠️ Oberfläche geändert, aber keine neuen Screenshots" if ui_changed and not shots_changed else ""),
            "", f"### Offene BETA-Kennzeichnungen ({len(beta_rows)}) – je Funktion einzeln freigeben", ""]
    if beta_rows:
        out += ["| ID | Funktion | seit | Wo |", "|---|---|---|---|", *beta_rows]
    if commits:
        out += ["", "<details><summary>Commits</summary>", "", *[f"- {c}" for c in commits], "", "</details>",
                "", "<details><summary>Changelog-Abschnitte</summary>", "", sections, "", "</details>"]
    out += ["", "_Automatisch erzeugt von `.github/workflows/release-vorschlag.yml`. Veröffentlicht wird erst nach Freigabe._"]
    print("\n".join(out))


if __name__ == "__main__":
    main()
