# Roadmap

Geplante Funktionen der Smoobu-Integration. Jede Funktion hat ein eigenes Issue mit Beschreibung (Deutsch/Englisch) – Feedback und Ideen gerne dort als Kommentar. Die Reihenfolge kann sich ändern; es gibt keine festen Termine.

Planned features of the Smoobu integration. Each feature has its own issue with a description (German/English) – feedback and ideas welcome as comments there. The order may change; there are no fixed dates.

Aufwand / effort: **S** klein / small · **M** mittel / medium · **L** groß / large

📋 **Board:** [Smoobu Roadmap (GitHub Project)](https://github.com/users/Grunor/projects/1) – Spalten Später / Als Nächstes / In Arbeit / Erledigt · columns Later / Next / In progress / Done

Alle Roadmap-Issues / all roadmap issues: [Label `roadmap`](https://github.com/Grunor/ha-Smoobu/issues?q=label%3Aroadmap)

## In Arbeit / In progress

| Issue | Funktion / Feature | Stand / Status | Aufwand / Effort |
|---|---|---|---|
| [#34](https://github.com/Grunor/ha-Smoobu/issues/34) | Automatische Nachrichten nach Auslösern / automatic messages by trigger | **Beta** seit 1.24.0b1, im Release 1.24.0 (mit „Probe an mich“): ergänzt die Smoobu-Automatik; offen: Smoobu-Regeln später ganz ersetzen / complements Smoobu's automation; open: replace Smoobu rules later | L |
| [#5](https://github.com/Grunor/ha-Smoobu/issues/5) | Reinigungs-App mit Checkliste und Fotos / Cleaning app with checklist and photos | **Beta** im Release 1.24.0: Foto-Doku (stabil seit 1.24.0) + Checkliste ohne Fotos + „Verbrauchsmaterial leer“ → alle Teile umgesetzt; offen: Erfahrungen im Betrieb / all parts implemented, open: field experience | M |
| [#13](https://github.com/Grunor/ha-Smoobu/issues/13) | Jahresbericht für die Steuer / Annual tax report | **Beta** im Release 1.24.0: CSV je Monat und Kanal in Finanzen; offen: PDF, Abgleich mit Lexware-Zahlungen / CSV per month and channel; open: PDF, reconciliation with Lexware payments | S |

## Als Nächstes / Next

| Issue | Funktion / Feature | Bereich / Area | Aufwand / Effort |
|---|---|---|---|
| [#4](https://github.com/Grunor/ha-Smoobu/issues/4) | Haus-Automatik je Buchungsphase / Home automation per booking phase | Betrieb | M |

## Später / Later

| Issue | Funktion / Feature | Bereich / Area | Aufwand / Effort |
|---|---|---|---|
| [#2](https://github.com/Grunor/ha-Smoobu/issues/2) | Online-Check-in mit Meldeschein und Kurtaxe / Online check-in with registration form and tourist tax | Gäste | L |
| [#3](https://github.com/Grunor/ha-Smoobu/issues/3) | Früher Check-in / später Check-out gegen Aufpreis / Early check-in / late check-out for a fee | Gäste | S |
| [#6](https://github.com/Grunor/ha-Smoobu/issues/6) | Wäsche- und Verbrauchsmaterial-Planung / Laundry and supplies planning | Betrieb | S |
| [#7](https://github.com/Grunor/ha-Smoobu/issues/7) | Stundenzettel für Reinigungskräfte / Timesheets for cleaners | Betrieb | S |
| [#8](https://github.com/Grunor/ha-Smoobu/issues/8) | Preis-Autopilot mit Leitplanken / Price autopilot with guardrails | Umsatz | L |
| [#9](https://github.com/Grunor/ha-Smoobu/issues/9) | Direktbuchungen fördern / Boost direct bookings | Umsatz | M |
| [#10](https://github.com/Grunor/ha-Smoobu/issues/10) | Was-wäre-wenn-Rechner / What-if calculator | Umsatz | S |
| [#11](https://github.com/Grunor/ha-Smoobu/issues/11) | KI beantwortet eindeutige Gastfragen selbst / AI answers clear guest questions on its own | KI | M |
| [#12](https://github.com/Grunor/ha-Smoobu/issues/12) | Sprachassistent (Assist) / Voice assistant (Assist) | KI | S |
| [#14](https://github.com/Grunor/ha-Smoobu/issues/14) | Nachhaltigkeitsbericht / Sustainability report | Auswertung | S |

## Ideen – Haus und Buchung verbinden / Ideas – connecting house and booking

Was diese Integration einzigartig macht: Buchungsdaten aus Smoobu treffen auf echte Sensordaten aus Home Assistant. Diese Ideen sind noch nicht eingeplant.

What makes this integration unique: booking data from Smoobu meets real sensor data from Home Assistant. These ideas are not scheduled yet.

| Issue | Funktion / Feature | Bereich / Area | Aufwand / Effort |
|---|---|---|---|
| [#15](https://github.com/Grunor/ha-Smoobu/issues/15) | „Gast ist wirklich weg“ – Reinigung früher / "Guest has really left" – earlier cleaning | Betrieb | S |
| [#16](https://github.com/Grunor/ha-Smoobu/issues/16) | Automatisches Übergabeprotokoll beim Check-out / Automatic handover report at check-out | Betrieb | M |
| [#17](https://github.com/Grunor/ha-Smoobu/issues/17) | Was kostet welcher Gast wirklich? – datenbasierte Gebühren / What does each guest really cost? – data-based fees | Auswertung | M |
| [#19](https://github.com/Grunor/ha-Smoobu/issues/19) | Vorheizen zum günstigsten Zeitpunkt / Pre-heating at the cheapest time | Betrieb | M |
| [#20](https://github.com/Grunor/ha-Smoobu/issues/20) | Wartung automatisch in Belegungslücken / Maintenance automatically in occupancy gaps | Betrieb | S |

## Schon umgesetzt / Already done

Siehe / see [CHANGELOG.md](CHANGELOG.md).

**2.0.0 (2026-12-29):**
- Sicherheit und Datenschutz nach HACS-Review: Gästemappe ohne Türcode/WLAN/Steuerung, Links nur als Hash, Türcodes nur für Admins, keine Kontaktdaten in Sensoren; Platzhalter `{tuercode}`; Oberfläche überarbeitet (Handy, Kontrast, Tastatur) / security and privacy after the HACS review, interface overhaul

**1.24.0 (2026-12-25):**
- Stabil ohne BETA: Digitale Gästemappe (#1), Stammgäste (#18), Türcode je Reinigungskraft (#21), Foto-Dokumentation, Stilprofil, Lexware-Statistik, Anschrift, Offene Reinigungen anbieten, Arbeitszeiten / now stable without BETA: guest guide, returning guests, door code per cleaner, photo documentation, style profile, Lexware statistics, address, offer open cleanings, working hours
- Neu in Beta: automatische Nachrichten (#34, mit „Probe an mich“), Jahresbericht (#13), Verbrauchsmaterial (#5), Erinnerungen FeWo-direkt/Airbnb, Lexware-Rechnungen ohne Buchung als Aufgabe / new in beta: automatic messages, annual report, supplies, FeWo-direkt/Airbnb reminders, Lexware invoices without booking task

**1.22.3 (2026-12-18):**
- Erinnerung „Stilprofil prüfen“ in „Wartet auf dich“, Warnungen-Sensor mit `aktiv_seit`; Lexware (#22) aus „In Arbeit“ entfernt (stabil seit 1.22.0, offen nur Test mit echtem XL-Konto) / style profile reminder in "Waiting for you", warnings sensor with `aktiv_seit`; Lexware (#22) moved out of "In progress" (stable since 1.22.0)

**1.22.0 (2026-12-13):**
- Foto-Dokumentation Reinigung (Beta, #5), Auslastungsoptimierer (Beta, #29), Stilprofil und KI-Regelprüfung (Beta) / photo documentation, occupancy optimizer, style profile, AI rule check (beta)
- Anschrift aus dem Smoobu-Gast, „Anschrift fehlt“, Adress-Autovervollständigung (Beta, #26, #30), Preis ändern (Beta, #28), Gästemappe unter eigener Domain (Beta, #31) / address, autocomplete, change price, own domain (beta)
- Lexware: Zuordnung aus Lexware (#27), weitere Belege, Statistiken (Beta); BETA-Label entfernt für Lexware (#22), Umsatzsteuer, Bedeutung „bezahlt“ u. a. / Lexware matching, statistics (beta); BETA removed for Lexware (#22), VAT, meaning of "paid" etc.
- Diagnose-Sensor „Warnungen (7 Tage)“ / diagnostic sensor "Warnings (7 days)"

**1.21.0 (2026-12-04):**
- Digitale Gästemappe (Beta, #1) mit neuem Reiter „Gäste“ / digital guest guide (beta) with new "Guests" tab
- Stammgäste: Vorlieben und Wunschtemperatur (Beta, #18) / returning guests (beta)
- Türcode je Reinigungskraft (Beta, #21) / door code per cleaner (beta)
- Offene Reinigungen anbieten, Arbeitszeiten und Abwesenheiten (Beta) / offer open cleanings, working hours (beta)
- Direktbuchung über „＋“: Preisberechnung, Zusatzoptionen, Stammgast-Vorschlag, Anschrift / direct booking: price calculation, extras, known guests, address
- Sperrzeiten ohne Uhrzeit, „Neue Buchungen“ in „Wartet auf dich“, Auswertung Sperren wegen Reinigung / blocks without times, new bookings hint, cleaning blocks in statistics
- Lexware: Kontakte ohne Rechnungsadresse (#25) / Lexware: contacts without billing address

**1.20.0 (2026-11-29):**
- Umsatzsteuer optional (Regelbesteuerung/Kleinunternehmer, „USt-pflichtig seit“, Steuerart je Preisbestandteil, Kosten ohne Vorsteuer, Umschalter inkl./ohne USt) / optional VAT
- Neue Begriffe Umsatz / Erlös / Deckungsbeitrag (Entitäts-IDs automatisch umbenannt) / new terms revenue / revenue after commission
- Lexware Office (Beta, siehe oben) und „Bedeutung bezahlt“ je Kanalgruppe / Lexware Office (beta) and meaning of "paid" per channel group
- Reinigung später planen mit automatischer Sperre in Smoobu / plan cleaning later with automatic block in Smoobu
- Statischer Türcode mit Gültigkeit und nächstem Code / static door code with validity and next code
- Zugangs-Anleitung für Reinigungskräfte (mehrsprachig), Passwort ändern im Fokus-Modus / access guide for cleaners, password change in focus mode
- Kalender: Sperre/Direktbuchung über „＋“ (Beta), Titel von Sperrzeiten (#23) / calendar: add block or booking via "＋" (beta), block titles (#23)

**1.19.0:** Reinigungsboard, Rollen & Rechte, Fokus-Modus, Türcodes, Zählermessung, Nebenkosten per KI, abschaltbare Module / cleaning board, roles & permissions, focus mode, door codes, meter readings, utility bills via AI, optional modules
