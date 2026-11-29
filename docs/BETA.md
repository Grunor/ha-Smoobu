# Offene BETA-Kennzeichnungen / open BETA labels

Regel (Betreiber, 29.11.2026): Jede neue Funktion trägt in der Oberfläche das Label **BETA**. Entfernt wird es erst mit
einem **stabilen Release** – und nur nach **einzelner Freigabe** je Funktion durch den Betreiber.
Technisch: Liste `BETA` am Anfang von `custom_components/smoobu/www/smoobu-cards.js`; Freigabe = Eintrag löschen.

Rule (maintainer, 29 Nov 2026): every new feature carries a **BETA** label in the UI. It is only removed with a
**stable release**, after individual approval per feature.

| ID | Funktion / Feature | seit / since | Wo / where |
|---|---|---|---|
| `umbuchen` | Umbuchen (Zeitraum/Unterkunft) / rebooking | 1.18.0 | Buchungsdetails |
| `reinigung_nachtragen` | Reinigung nachtragen (auch „Unbekannt“) / record past cleaning | 1.19.1b1 | Buchungsdetails → Reinigung |
| `person_aufbewahren` | Person nach Frist anonymisieren / anonymise cleaner after retention | 1.19.1b3 | Einstellungen → Reinigung & Zugang |
| `reinigungszeit_person` | Reinigungszeit je Person / cleaning time per person | 1.19.1b4 | Einstellungen → Reinigung & Zugang |
| `netzanteil` | Netzanteil der Stromkosten / grid share of power costs | 1.19.1b5 | Einstellungen → Kosten |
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
