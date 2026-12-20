# Offene BETA-Kennzeichnungen / open BETA labels

Regel (Betreiber, 29.11.2026): Jede neue Funktion trägt in der Oberfläche das Label **BETA**. Entfernt wird es erst mit
einem **stabilen Release** – und nur nach **einzelner Freigabe** je Funktion durch den Betreiber.
Technisch: Liste `BETA` am Anfang von `custom_components/smoobu/www/smoobu-cards.js`; Freigabe = Eintrag löschen.

Rule (maintainer, 29 Nov 2026): every new feature carries a **BETA** label in the UI. It is only removed with a
**stable release**, after individual approval per feature.

| ID | Funktion / Feature | seit / since | Wo / where |
|---|---|---|---|
| `reinigung_anbieten` | Offene Reinigungen per Push anbieten (Button „Übernehmen“) / offer open cleanings | 1.21.0b1 | Einstellungen → Reinigung & Zugang |
| `arbeitszeiten` | Arbeitszeiten und Abwesenheiten je Reinigungskraft / working hours and absences per cleaner | 1.21.0b2 | Einstellungen → Reinigung & Zugang, Reinigungsboard „Meine Zeiten“ |
| `adresse` | Anschrift beim Anlegen („＋“) und in den Buchungsdetails (ab 1.22.0b1 aus dem Smoobu-Gast, Änderungen lokal) / guest address | 1.21.0b9 | Kalender-Maske, Buchungsdetails → Gast |
| `tuercode_person` | Türcode je Reinigungskraft (#21) / door code per cleaner | 1.21.0b10 | Einstellungen → Türcodes, Reinigungsboard |
| `stammgast_vorlieben` | Das Haus erinnert sich an Stammgäste (#18): Vorlieben + Wunschtemperatur mit Einwilligung / returning guest preferences | 1.21.0b11 | Buchungsdetails, Reinigungsboard, „Wartet auf dich“, Einstellungen → Gäste |
| `gaestemappe` | Digitale Gästemappe per Link (#1) / digital guest guide | 1.21.0b12 | Einstellungen → Gäste, Buchungsdetails |
| `lexware_statistik` | Lexware-Statistiken in Finanzen / Lexware statistics | 1.22.0b3 | Finanzen |
| `fotodoku` | Foto-Dokumentation Reinigung (#5) / photo documentation for cleaning | 1.22.0b1 | Reinigungsboard, „Wartet auf dich“, Buchungsdetails, Einstellungen → Reinigung & Zugang |
| `stilprofil` | Stil- und Entscheidungsprofil des Assistenten / assistant style profile | 1.22.0b1 | Einstellungen → KI-Assistent, Assistent → Profil |
| `verbrauch` | Verbrauchsmaterial leer melden (#5) / report empty supplies | 1.23.0b1 | 📸-Dialog im Reinigungsboard, „Wartet auf dich“, Einstellungen → Reinigung & Zugang |
| `jahresbericht` | Jahresbericht für die Steuer als CSV (#13) / annual tax report | 1.23.0b1 | Finanzen |
| `fewo_erinnerung` | Erinnerung FeWo-direkt: Gebührenrechnung und Zahlungsanforderung je Aufenthalt / FeWo-direkt reminder | 1.23.0b2 | Einstellungen → Allgemein & Abruf, „Wartet auf dich“ |
| `auto_nachrichten` | Automatische Nachrichten nach Auslösern / automatic messages | 1.24.0b1 | Einstellungen → KI-Assistent, „Wartet auf dich“ |
| `airbnb_erinnerung` | Erinnerung Airbnb: Gebührenrechnung je Aufenthalt / Airbnb fee invoice reminder | 1.24.0b2 | Einstellungen → Allgemein & Abruf, „Wartet auf dich“ |
| `optimierer_ki` | KI prüft die Regeln des Optimierers (Vorschläge) / AI reviews optimizer rules | 1.22.0b1 | Einstellungen → Allgemein & Abruf, „Wartet auf dich“ |
| `optimierer` | Auslastungsoptimierer (#29) / occupancy optimizer | 1.22.0b1 | Einstellungen → Allgemein & Abruf, „Wartet auf dich“ |
| `anschrift_fehlt` | Hinweis „Anschrift fehlt“ (#26) / "address missing" task | 1.22.0b1 | „Wartet auf dich“ |
| `adresssuche` | Autovervollständigung der Anschrift (#30) / address autocomplete | 1.22.0b1 | Kalender-Maske, Buchungsdetails, Einstellungen → Gäste |
| `preis_aendern` | Preis einer Direktbuchung ändern (#28) / change booking price | 1.22.0b1 | Buchungsdetails → Preis |
| `gaestemappe_domain` | Eigene Adresse für die Gästemappe (#31) / own domain for the guest guide | 1.22.0b1 | Einstellungen → Gäste |

Freigegeben (Betreiber, 03.12.2026) / approved: `umbuchen`, `reinigung_nachtragen`, `person_aufbewahren`, `reinigungszeit_person`, `netzanteil` (alle bis einschließlich 1.19 / all up to and including 1.19).

Freigegeben (Betreiber, 12.12.2026, mit 1.22.0) / approved: `umsatzsteuer`, `lexware`, `bedeutung_bezahlt`, `reinigung_planen`, `tuercode_gueltig`, `zugang`, `sperre_titel`, `kalender_neu`.
