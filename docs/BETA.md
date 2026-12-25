# Offene BETA-Kennzeichnungen / open BETA labels

Regel (Betreiber, 29.11.2026): Jede neue Funktion trägt in der Oberfläche das Label **BETA**. Entfernt wird es erst mit
einem **stabilen Release** – und nur nach **einzelner Freigabe** je Funktion durch den Betreiber.
Technisch: Liste `BETA` am Anfang von `custom_components/smoobu/www/smoobu-cards.js`; Freigabe = Eintrag löschen.

Rule (maintainer, 29 Nov 2026): every new feature carries a **BETA** label in the UI. It is only removed with a
**stable release**, after individual approval per feature.

| ID | Funktion / Feature | seit / since | Wo / where |
|---|---|---|---|
| `verbrauch` | Verbrauchsmaterial leer melden (#5) / report empty supplies | 1.23.0b1 | 📸-Dialog im Reinigungsboard, „Wartet auf dich“, Einstellungen → Reinigung & Zugang |
| `lexware_abgleich` | Lexware-Rechnungen ohne Buchung in „Wartet auf dich“ / invoices without booking task | 1.24.0 | „Wartet auf dich“ → Rechnungen |
| `jahresbericht` | Jahresbericht für die Steuer als CSV (#13) / annual tax report | 1.23.0b1 | Finanzen |
| `fewo_erinnerung` | Erinnerung FeWo-direkt: Gebührenrechnung und Zahlungsanforderung je Aufenthalt / FeWo-direkt reminder | 1.23.0b2 | Einstellungen → Allgemein & Abruf, „Wartet auf dich“ |
| `auto_nachrichten` | Automatische Nachrichten nach Auslösern / automatic messages | 1.24.0b1 | Einstellungen → KI-Assistent, „Wartet auf dich“ |
| `airbnb_erinnerung` | Erinnerung Airbnb: Gebührenrechnung je Aufenthalt / Airbnb fee invoice reminder | 1.24.0b2 | Einstellungen → Allgemein & Abruf, „Wartet auf dich“ |
| `optimierer` | Auslastungsoptimierer (#29) / occupancy optimizer | 1.22.0b1 | Einstellungen → Allgemein & Abruf, „Wartet auf dich“ |
| `anschrift_fehlt` | Hinweis „Anschrift fehlt“ (#26) / "address missing" task | 1.22.0b1 | „Wartet auf dich“ |
| `adresssuche` | Autovervollständigung der Anschrift (#30) / address autocomplete | 1.22.0b1 | Kalender-Maske, Buchungsdetails, Einstellungen → Gäste |
| `preis_aendern` | Preis einer Direktbuchung ändern (#28) / change booking price | 1.22.0b1 | Buchungsdetails → Preis |
| `gaestemappe_domain` | Eigene Adresse für die Gästemappe (#31) / own domain for the guest guide | 1.22.0b1 | Einstellungen → Gäste |

Freigegeben (Betreiber, 03.12.2026) / approved: `umbuchen`, `reinigung_nachtragen`, `person_aufbewahren`, `reinigungszeit_person`, `netzanteil` (alle bis einschließlich 1.19 / all up to and including 1.19).

Freigegeben (Betreiber, 25.12.2026, mit 1.24.0) / approved: `reinigung_anbieten`, `arbeitszeiten`, `adresse`, `tuercode_person`, `stammgast_vorlieben`, `gaestemappe`, `lexware_statistik`, `fotodoku`, `stilprofil`, `optimierer_ki`.

Freigegeben (Betreiber, 12.12.2026, mit 1.22.0) / approved: `umsatzsteuer`, `lexware`, `bedeutung_bezahlt`, `reinigung_planen`, `tuercode_gueltig`, `zugang`, `sperre_titel`, `kalender_neu`.
