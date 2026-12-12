# Offene BETA-Kennzeichnungen / open BETA labels

Regel (Betreiber, 29.11.2026): Jede neue Funktion trägt in der Oberfläche das Label **BETA**. Entfernt wird es erst mit
einem **stabilen Release** – und nur nach **einzelner Freigabe** je Funktion durch den Betreiber.
Technisch: Liste `BETA` am Anfang von `custom_components/smoobu/www/smoobu-cards.js`; Freigabe = Eintrag löschen.

Rule (maintainer, 29 Nov 2026): every new feature carries a **BETA** label in the UI. It is only removed with a
**stable release**, after individual approval per feature.

| ID | Funktion / Feature | seit / since | Wo / where |
|---|---|---|---|
| `umsatzsteuer` | Umsatzsteuer (optional) / VAT | 1.20.0b1 | Einstellungen → Umsatzsteuer, Umschalter Finanzen/Statistik |
| `lexware` | Lexware Office | 1.20.0b1 | Modul, Reiter Lexware, Buchungsdetails, Aufgaben |
| `bedeutung_bezahlt` | Bedeutung „bezahlt“ je Kanalgruppe / meaning of "paid" | 1.20.0b1 | Reiter Lexware bzw. Preise & Kanäle |
| `reinigung_planen` | Reinigung später planen mit Sperre / plan cleaning later | 1.20.0b1 | Reinigungsboard, Buchungsdetails |
| `tuercode_gueltig` | Statischer Türcode mit Gültigkeit und nächstem Code / static door code validity | 1.20.0b1 | Einstellungen → Türcodes |
| `zugang` | Zugangs-Anleitung für Reinigungskräfte / access guide | 1.20.0b4 | Einstellungen → Benutzer & Rechte |
| `sperre_titel` | Titel von Sperrzeiten / block titles | 1.20.0b6 | Kalender-Maske, Buchungsdetails |
| `kalender_neu` | Sperre/Direktbuchung über „＋“ anlegen / add block or booking | 1.20.0b6 | Kalender |
| `reinigung_anbieten` | Offene Reinigungen per Push anbieten (Button „Übernehmen“) / offer open cleanings | 1.21.0b1 | Einstellungen → Reinigung & Zugang |
| `arbeitszeiten` | Arbeitszeiten und Abwesenheiten je Reinigungskraft / working hours and absences per cleaner | 1.21.0b2 | Einstellungen → Reinigung & Zugang, Reinigungsboard „Meine Zeiten“ |
| `adresse` | Anschrift beim Anlegen („＋“) und in den Buchungsdetails (ab 1.22.0b1 aus dem Smoobu-Gast, Änderungen lokal) / guest address | 1.21.0b9 | Kalender-Maske, Buchungsdetails → Gast |
| `tuercode_person` | Türcode je Reinigungskraft (#21) / door code per cleaner | 1.21.0b10 | Einstellungen → Türcodes, Reinigungsboard |
| `stammgast_vorlieben` | Das Haus erinnert sich an Stammgäste (#18): Vorlieben + Wunschtemperatur mit Einwilligung / returning guest preferences | 1.21.0b11 | Buchungsdetails, Reinigungsboard, „Wartet auf dich“, Einstellungen → Gäste |
| `gaestemappe` | Digitale Gästemappe per Link (#1) / digital guest guide | 1.21.0b12 | Einstellungen → Gäste, Buchungsdetails |
| `lexware_statistik` | Lexware-Statistiken in Finanzen / Lexware statistics | 1.22.0b3 | Finanzen |
| `fotodoku` | Foto-Dokumentation Reinigung (#5) / photo documentation for cleaning | 1.22.0b1 | Reinigungsboard, „Wartet auf dich“, Buchungsdetails, Einstellungen → Reinigung & Zugang |
| `stilprofil` | Stil- und Entscheidungsprofil des Assistenten / assistant style profile | 1.22.0b1 | Einstellungen → KI-Assistent, Assistent → Profil |
| `optimierer_ki` | KI prüft die Regeln des Optimierers (Vorschläge) / AI reviews optimizer rules | 1.22.0b1 | Einstellungen → Allgemein & Abruf, „Wartet auf dich“ |
| `optimierer` | Auslastungsoptimierer (#29) / occupancy optimizer | 1.22.0b1 | Einstellungen → Allgemein & Abruf, „Wartet auf dich“ |
| `anschrift_fehlt` | Hinweis „Anschrift fehlt“ (#26) / "address missing" task | 1.22.0b1 | „Wartet auf dich“ |
| `adresssuche` | Autovervollständigung der Anschrift (#30) / address autocomplete | 1.22.0b1 | Kalender-Maske, Buchungsdetails, Einstellungen → Gäste |
| `preis_aendern` | Preis einer Direktbuchung ändern (#28) / change booking price | 1.22.0b1 | Buchungsdetails → Preis |
| `gaestemappe_domain` | Eigene Adresse für die Gästemappe (#31) / own domain for the guest guide | 1.22.0b1 | Einstellungen → Gäste |

Freigegeben (Betreiber, 03.12.2026) / approved: `umbuchen`, `reinigung_nachtragen`, `person_aufbewahren`, `reinigungszeit_person`, `netzanteil` (alle bis einschließlich 1.19 / all up to and including 1.19).
