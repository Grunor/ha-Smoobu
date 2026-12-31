<p align="center"><img src="custom_components/smoobu/brand/icon@2x.png" width="128" alt="Smoobu for Home Assistant"></p>

# Smoobu für Home Assistant / Smoobu for Home Assistant

> 🎭 **Beispieldaten / sample data:** Alle Namen, Buchungen, Beträge und Nachrichten in Bildern, Beispielen und Tests sind frei erfunden; Ähnlichkeiten mit echten Personen oder Unterkünften sind zufällig. / All names, bookings, amounts and messages in images, examples and tests are made up; any resemblance to real people or properties is coincidental.

> 🗺️ **Roadmap:** geplante Funktionen im [Roadmap-Board](https://github.com/users/Grunor/projects/1) und in [ROADMAP.md](ROADMAP.md) / planned features on the [roadmap board](https://github.com/users/Grunor/projects/1) and in [ROADMAP.md](ROADMAP.md)

[![Release](https://img.shields.io/github/v/release/Grunor/ha-Smoobu)](https://github.com/Grunor/ha-Smoobu/releases)
[![Validate](https://github.com/Grunor/ha-Smoobu/actions/workflows/validate.yml/badge.svg)](https://github.com/Grunor/ha-Smoobu/actions/workflows/validate.yml)
[![HACS](https://img.shields.io/badge/HACS-Default-41BDF5.svg)](https://hacs.xyz/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

[![Im Marketplace öffnen / Open in Marketplace](https://my.home-assistant.io/badges/marketplace_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=Grunor&repository=ha-Smoobu&category=integration)

**[🇩🇪 Deutsch](#deutsch) · [🇬🇧 English](#english)**

---

## Deutsch

Custom-Integration für [Smoobu](https://www.smoobu.com/), den Channel Manager für Ferienwohnungen.
Sie verbindet Home Assistant direkt mit der Smoobu-API und stellt Buchungen, Gästedaten, Belegung und Statistik als Entitäten bereit. Über einen Webhook kommen Änderungen in Echtzeit an.

> Nicht offiziell. Dieses Projekt steht in keiner Verbindung zu den Anbietern von Smoobu oder Lexware Office. „Smoobu“ und „Lexware“ sind Marken ihrer Inhaber und werden nur zur Beschreibung der Kompatibilität genannt.

---

### Inhalt

- [Warum diese Integration?](#warum-diese-integration)
- [Wie diese Integration entsteht](#wie-diese-integration-entsteht)
- [Funktionen](#funktionen)
- [Screenshots](#screenshots)
- [Voraussetzungen](#voraussetzungen)
- [Smoobu-API-Schlüssel erstellen](#smoobu-api-schlüssel-erstellen)
- [Installation](#installation)
- [Einrichtung](#einrichtung)
- [Optionen](#optionen)
- [Entitäten](#entitäten)
- [Aktionen](#aktionen)
- [Dashboard-Karten](#dashboard-karten-ab-180)
- [Dashboard-Vorlage](#dashboard-vorlage)
- [KI-Assistent und KI-Sperre](#ki-assistent-ab-1100)
- [Lexware Office](#lexware-office-ab-1200)
- [Foto-Dokumentation Reinigung](#foto-dokumentation-reinigung-ab-1220)
- [Jahresbericht für die Steuer](#jahresbericht-für-die-steuer-beta-ab-1230b1)
- [Automatische Nachrichten](#automatische-nachrichten-beta-ab-1240b1)
- [Auslastungsoptimierer](#auslastungsoptimierer-beta-ab-1220)
- [Gästemappe](#gästemappe-ab-1210)
- [Events](#events)
- [Beispiele](#beispiele)
- [Webhook](#webhook)
- [Datenschutz und Sicherheit](#datenschutz-und-sicherheit)
- [Fehlerbehebung](#fehlerbehebung)
- [Technische Details](#technische-details)
- [Changelog](#changelog)

---

### Warum diese Integration?

- **Der iCal-Export von Smoobu enthält keine vollständigen Gastnamen mehr.** Wer den Smoobu-Kalender per iCal (oder über einen Google-Kalender-Import) einbindet, sieht nur noch Platzhalter.
- **Die alte API-Anmeldung per `Api-Key`-Header wurde von Smoobu zum 31.10.2026 abgeschaltet.** Seitdem muss jede Anfrage einzeln per HMAC-SHA256 signiert werden. Mit der `rest:`-Integration von Home Assistant ist das nicht möglich, weil Jinja-Templates keine HMAC-Signatur berechnen können.

Diese Integration übernimmt die Signatur und stellt alle Daten nativ in Home Assistant bereit.

---

### Wie diese Integration entsteht

Ich bin kein Programmierer. Die Integration ist komplett in Zusammenarbeit mit [Claude](https://claude.ai) (KI von Anthropic) entstanden: Anforderungen, Entscheidungen und der Test im echten Betrieb mit einer Ferienwohnung kommen von mir, Code, Tests und Dokumentation schreibt Claude.

Damit das trotzdem verlässlich bleibt:
- ✅ **Automatische Tests:** über 280 Tests (pytest) laufen bei jedem Push und Pull Request sowie wöchentlich, zusammen mit `hassfest` und der HACS-Prüfung ([Validate](https://github.com/Grunor/ha-Smoobu/actions/workflows/validate.yml)).
- 🧪 **Erst Beta, dann Release:** Neue Funktionen kommen zuerst als Pre-Release, laufen im eigenen Betrieb und tragen in der Oberfläche das Label **BETA**, bis sie einzeln freigegeben sind ([docs/BETA.md](docs/BETA.md)).
- 🖥️ **Testsysteme:** Neue Funktionen laufen zuerst in einer separaten Home-Assistant-Testinstanz mit erfundenen Demodaten und – wo möglich – mit Testzugängen (z. B. Testmodus für Lexware), bevor sie als Beta in den echten Betrieb gehen.
- 🤖 **KI komplett abschaltbar:** Bei Neuinstallationen ist die KI aus. Ausgeschaltet geht kein einziger Aufruf an einen KI-Anbieter – zentral gesperrt, auch für Aktionen, WebSocket, Push-Buttons und Webhook ([KI-Sperre](#ki-assistent-ab-1100)).
- 👀 **Review willkommen:** Wer programmiert, darf gern kritisch in den Code schauen. Hinweise als [Issue](https://github.com/Grunor/ha-Smoobu/issues), Sicherheitslücken bitte privat melden ([SECURITY.md](SECURITY.md)).

---

### Funktionen

**Daten in Home Assistant**
- 📅 **Belegungskalender je Wohnung** mit vollem Gastnamen, Kanal, Personen und Preis
- 👤 **Sensoren für aktuelle und nächste Buchung** (Gastname, Vorname, Personen, Anreise, Abreise) und **Binärsensoren** (belegt, Anreise/Abreise/Gästewechsel heute, Hund beim aktuellen/nächsten Gast)
- 📊 **Kennzahlen-Sensoren:** Buchungen, Auslastung, Umsatz (was der Gast zahlt) und Erlös (nach Provision und Gebühren) je Monat/Jahr/Vorjahr, anteilig nach Nächten, offene Zahlungen, Prognose Jahresende, ein Sensor je Kanal
- ⚡ **Echtzeit-Webhook** (Nabu Casa oder eigene HTTPS-URL, automatisch bei Smoobu registriert) und Event **`smoobu_event`** bei neuer, geänderter oder stornierter Buchung und neuer Gastnachricht
- 🛠️ **Aktionen:** Buchungen abfragen, Nachrichten lesen und senden, Zeiträume sperren, Preise und Mindestaufenthalt setzen, Ankunfts-/Abreisezeit, Notiz und Zahlungsstatus ändern

**Smoobu-Dashboard** (eigene Karten, automatisch geladen, fertige [Dashboard-Vorlage](docs/dashboard-vorlage.yaml) mit 9 Seiten)
- 🏠 **Übersicht:** Status heute in einem Satz, aktueller und nächster Gast, Belegung der nächsten Wochen, Kennzahlen mit Verlauf, freie Zeiträume gegen den Mindestaufenthalt geprüft, Aufgaben-Board **„Wartet auf dich“** (Nachrichten, Rechnungen, Preise, Last-Minute, Lücken, **Einrichtung**) mit Erledigt/Später
- 🗓️ **Kalender & Preise:** Kanalfarben, Tagespreis, Mindestaufenthalt, nicht buchbare Lücken; Anreise und Abreise antippen → **sperren** oder **Preis setzen**; über **„＋“ Sperre mit Titel oder Direktbuchung anlegen** (mit Preisvorschlag aus Smoobu und Prüfung auf Überschneidungen); Titel von Sperrzeiten aus Smoobu werden angezeigt („Blockiert: Eigennutzung“)
- 📋 **Buchungen:** Suche, Filter, Summen je Gruppe (anstehend/aktuell/vergangen), **Stammgäste** („↻ 2× · Mai 25“), CSV-Export; Details mit Zahlungsstatus, Zeiten, Notiz, Nachrichten und **Umbuchen** (Zeitraum/Unterkunft)
- 💶 **Finanzen:** Zeitraum, Vergleich (Stichtag Vorjahr, ganzes Vorjahr, Vorperiode, mehrere Jahre), Kanäle, Raster; Umsatz und Erlös, optional **inkl./ohne USt**; Diagramm je Kanal, Kanaltabelle, Erkenntnisse
- 📈 **Statistik-Werkbank:** Bewertung & Empfehlung (Preise per Button übernehmen und rückgängig machen), **Deckungsbeitrag** mit Brücke, Buchungstempo mit Prognose, Saison-Matrix mit Abweichung zum Ø, Wochentage, Kanäle, Buchungsfenster und -zeitpunkt, verlorene Nächte, Stornos, Gäste, Ehrentafel, Service, **Reinigung** (wer hat wann welche Wohnung gereinigt); **eigene Module** mit Vorlagen, Vorschau und Bearbeiten; Anordnung im HA-Benutzerprofil
- 🌦️ **Saisons** frei einstellbar (Name + Startmonat) mit **automatischer Erkennung** aus den bisherigen Jahren
- 💬 **Posteingang:** offene Gastnachrichten, „Keine Antwort nötig“, KI-Vorschlag
- 🧾 **Umsatzsteuer (optional):** Beträge ohne USt in Finanzen, Statistik und Umsatz-Sensoren – mit „USt-pflichtig seit“, Sätzen mit Gültigkeit, Steuerart je Smoobu-Preisbestandteil und Kosten ohne Vorsteuer; Umschalter Brutto / ohne USt
- 🧾 **Lexware Office (optional, ab Lexware-Tarif XL):** Rechnungsentwurf per Button aus den Buchungsdetails nach deinen Lexware-Artikeln (je Nacht, Zusatzperson, Kind, Hund, Endreinigung bis/ab n Nächte, Rest aus dem Buchungspreis), Firmen netto mit Gast als Ansprechpartner, Zahlungsstand (Anzahlung/komplett) und Hinweise in „Wartet auf dich“
- 🔑 **Türcodes:** Zufallscode je Buchung (Stellen einstellbar, keine trivialen Codes) oder statischer Code je Wohnung, z. B. für einen Schlüsseltresor (ab 1.20.0 mit „gültig ab/bis“ und nächstem Code, der am Starttag nachrückt; maßgeblich ist der Anreisetag, Erinnerung vor Ablauf), Gültigkeit Check-in − 2 h bis Check-out + 1 h (einstellbar), in der Smoobu-Notiz und optional direkt im Schloss (Matter, Z-Wave JS, ZHA, Zigbee2MQTT oder eigenes Skript); in Antworten als Platzhalter `{{ turcode }}`, der erst beim Senden lokal ersetzt wird
- 🧹 **Reinigungsboard:** Reinigung je Abreise mit Check-out, nächster Anreise und Gästewechsel; **zuweisen**, selbst übernehmen und abhaken, Push an die zugewiesene Person (bei Zuweisung und am Vorabend); **Reinigung später planen** mit automatischer Sperre in Smoobu, **Reinigung nachtragen** (auch „Unbekannt“ und gesammelt), Reinigungszeit je Person, Person nach Frist anonymisieren
- ⚙️ **Einstellungen im Dashboard** mit **Rollenkonfigurator** (Rechte je Rolle per Häkchen, eigene Rollen, Rolle **Reinigung** – sieht vom Gast nur den Vornamen), **Fokus-Modus** je Rolle und **Zugangs-Anleitung** für Reinigungskräfte (fertiger Text in 5 Sprachen mit App-Links, Adresse und Benutzername – nie mit Passwort – zum Kopieren oder per WhatsApp); neue Optionen erscheinen unter „Wartet auf dich“ → Einrichtung, Neuerungen unter **„✨ Neu“** in der Kopfzeile
- 📖 **Digitale Gästemappe (ab 1.21.0):** je Buchung ein eigener Link auf eine moderne, mobile Seite – Aufenthalt, Anreise mit Fotos, Wetter, Anleitungen, Umgebung, Häufige Fragen, **Rückmeldungen mit Foto**, **„Wir sind abgereist“**, Verlängerung/später Check-out, Extras (z. B. Wallbox), Wiederkommen, PayPal; in der **Sprache des Gastes** (andere Sprachen per KI), als App auf dem Startbildschirm – [Details](#gästemappe-ab-1210)
- ⭐ **Stammgäste:** mit Einwilligung merkt sich das Haus Vorlieben und Wunschtemperatur und bereitet den nächsten Aufenthalt vor (Hinweis „Vorbereiten“, Vorheizen)
- 🔑 **Türcode je Reinigungskraft (Standard aus):** fester persönlicher Code, den ein Admin unter Einstellungen → Reinigung & Zugang → Türcodes je Person einträgt (4–10 Ziffern) und selbst weitergibt; nur im Zeitfenster einer **von einem Admin zugewiesenen** Reinigung im Schloss
- 🧹 **Offene Reinigungen anbieten** per Push mit „Übernehmen“ und **Arbeitszeiten/Abwesenheiten** je Reinigungskraft
- ➕ **Direktbuchung über „＋“:** Preisberechnung (Nächte, Endreinigung, Aufpreis ab 2. Person, Zusatzoptionen), Stammgast-Vorschlag, **Anschrift** mit Autovervollständigung (PLZ/Ort offline, Straßen optional online; auch nachträglich in den Details); Sperren ohne Uhrzeit (optional angebbar); **Preis ändern** in den Buchungsdetails (ab 1.22.0b1)
- 🆕 **„Wartet auf dich“:** neue Buchungen als Hinweis (3 Tage, abhakbar); Auswertung zeigt Sperrnächte **wegen Reinigung** gesondert
- 🏷️ Neue Funktionen tragen in der Oberfläche das Label **BETA**, bis sie einzeln freigegeben sind (Liste: [docs/BETA.md](docs/BETA.md))
- 🎨 Hell/Dunkel/System, mehrere Wohnungen mit Gesamtansicht, Handy-Ansicht

**Benachrichtigungen und KI**
- 🔔 **Pushes** je Art an/aus mit eigenen Empfängern und Ruhezeit: neue Buchung, Storno/Änderung, **Umbuchung** (Zeitraum/Unterkunft), Gastnachricht, KI-Vorschlag, Zahlungserinnerung, Tagesbriefing, Lücken
- 🤖 **KI-Assistent (optional):** Antwortvorschläge mit Wissensdatenbank und Datenschutz-Stufen; **komplett abschaltbar** (keine Daten an KI-Anbieter)

**Technik**
- 🔐 **HMAC-SHA256-Signatur** nach aktueller Smoobu-Spezifikation
- 🌍 Deutsch und Englisch, Einrichtung komplett über die Oberfläche, Diagnose-Download mit geschwärzten Gästedaten

---

### Screenshots

Alle Bilder zeigen eine **erfundene Demo-Ferienwohnung**. Die Bilder stammen aus der echten Integration (Stand 2.0), aber mit Demodaten (`tools/screenshots/`). Echte Gäste- oder Umsatzdaten kommen darin nicht vor: **Alle Namen, Buchungen, Beträge und Nachrichten sind frei erfunden**, Ähnlichkeiten mit echten Personen oder Unterkünften sind zufällig.

**Übersicht, hell und dunkel:** Status heute in einem Satz, aktueller und nächster Gast, Belegung der nächsten 6 Wochen mit Preisen, Kennzahlen mit 12-Monats-Verlauf, nächste Anreisen, freie Zeiträume und das Aufgaben-Board „Wartet auf dich“ mit Reitern und Zählern (Antworten, Zahlungen als erhalten markieren, Preise übernehmen, Lücken anpassen, Einrichtung)
![Übersicht hell](https://raw.githubusercontent.com/Grunor/ha-Smoobu/main/docs/screenshots/seite_uebersicht_hell.png)
![Übersicht dunkel](https://raw.githubusercontent.com/Grunor/ha-Smoobu/main/docs/screenshots/seite_uebersicht_dunkel.png)

**Was ist neu und Einrichtung:** „✨ Neu“ in der Kopfzeile listet Neuerungen mit Link zur Stelle; neue Optionen stehen unter „Wartet auf dich“ → Einrichtung mit „Einstellen →“
![Was ist neu](https://raw.githubusercontent.com/Grunor/ha-Smoobu/main/docs/screenshots/was_ist_neu.png)
![Einrichtung](https://raw.githubusercontent.com/Grunor/ha-Smoobu/main/docs/screenshots/wartet_einrichtung.png)

**Statistik-Werkbank:** Aussage-Satz, Kennzahlen mit Vergleich und Endstand, Bewertung & Empfehlung, Buchungstempo, Saison-Matrix und weitere Module (Werkbank am PC, Einfach am Handy)
![Statistik](https://raw.githubusercontent.com/Grunor/ha-Smoobu/main/docs/screenshots/seite_statistik_hell.png)

**Reinigungsboard (ab 1.19.0):** Reinigung je Abreise mit Check-out, nächster Anreise (Uhrzeit, Personen, Hund) und Gästewechsel; zuweisen per Auswahl, selbst übernehmen, abhaken; am Handy gut bedienbar. **Ab 1.20.0 Reinigung später planen:** 📅 Reinigungstag wählbar vom Abreisetag bis zur nächsten Belegung; liegt er später, sperrt die Integration die Nächte dazwischen automatisch in Smoobu (Anreise am Reinigungstag bleibt möglich), verschieben/zurücksetzen/früher erledigt passt die Sperre an

![Reinigung später planen](https://raw.githubusercontent.com/Grunor/ha-Smoobu/main/docs/screenshots/reinigung_planen.png)

![Reinigung](https://raw.githubusercontent.com/Grunor/ha-Smoobu/main/docs/screenshots/reinigung.png)
![Reinigung am Handy](https://raw.githubusercontent.com/Grunor/ha-Smoobu/main/docs/screenshots/reinigung_handy.png)

**Statistik „Reinigung“:** wer hat wann welche Wohnung gereinigt – je Person (Anteil, Gästewechsel, Hunde, Gäste Ø, Nächte, Zeit bis zum Abhaken), je Monat, je Wohnung und als Liste
![Statistik Reinigung](https://raw.githubusercontent.com/Grunor/ha-Smoobu/main/docs/screenshots/statistik_reinigung.png)

**Türcodes (ab 1.19.0):** Stellen, Gültigkeit, Smoobu-Notiz und Schloss je Wohnung
![Türcodes](https://raw.githubusercontent.com/Grunor/ha-Smoobu/main/docs/screenshots/einstellungen_tuercode.png)

**Statischer Türcode mit Gültigkeit (ab 1.20.0):** „gültig ab/bis“ je Wohnung und ein nächster Code, der am Starttag automatisch nachrückt; maßgeblich ist der Anreisetag, Erinnerung vor Ablauf
![Statischer Türcode](https://raw.githubusercontent.com/Grunor/ha-Smoobu/main/docs/screenshots/einstellungen_tuercode_statisch.png)

**Zugangs-Anleitung für Reinigungskräfte (ab 1.20.0):** je Person Sprache wählen und „Anleitung erstellen“ – Text mit App-Links, externer Adresse, Benutzername und Link „Passwort ändern“; im Fokus-Modus ändert die Reinigungskraft ihr Passwort selbst (🔑)
![Zugangs-Anleitung](https://raw.githubusercontent.com/Grunor/ha-Smoobu/main/docs/screenshots/einstellungen_zugang.png)
![Passwort ändern](https://raw.githubusercontent.com/Grunor/ha-Smoobu/main/docs/screenshots/reinigung_passwort.png)

**Stromkosten (ab 1.19.0):** konstant wie bisher oder gemessen aus dem Stromzähler der Wohnung – Vorheizstart bis Check-out, Leerstand separat oder anteilig, Netzanteil stündlich aus dem Energie-Dashboard. **Netzanteil (ab 1.19.1b5)** wahlweise aus einem Netzbezug-Sensor der Wohnung (z. B. ein Sensor, der den Wohnungsverbrauch zeitgleich nach Autarkie auf Netz/PV aufteilt; Lücken wie importierte Monatswerte werden gemittelt), stündlich aus dem Energie-Dashboard (ganzes Haus), aus 12 festen Monatswerten oder als ein Jahreswert
![Stromkosten](https://raw.githubusercontent.com/Grunor/ha-Smoobu/main/docs/screenshots/einstellungen_strom.png)

**Nebenkostenabrechnung (ab 1.19.0):** PDF hochladen, die KI liest die Werte, Vorschlag mit Herleitung, Fundstelle und Prüfung – übernommen erst nach Bestätigung
![Nebenkosten](https://raw.githubusercontent.com/Grunor/ha-Smoobu/main/docs/screenshots/einstellungen_nebenkosten.png)

**Rollenkonfigurator (ab 1.19.0):** Rechte je Rolle per Häkchen, eigene Rollen anlegen; Hinweis bei Kombinationen, die im Dashboard kaum nutzbar sind
![Rollen](https://raw.githubusercontent.com/Grunor/ha-Smoobu/main/docs/screenshots/einstellungen_rollen.png)

**Deckungsbeitrag:** Erlös minus variable Kosten mit Vergleich; die Brücke zeigt, was Preis je Nacht, Anzahl der Nächte (Umsatz minus eingesparte Kosten) und Kosten je Nacht am Ergebnis geändert haben
![Deckungsbeitrag](https://raw.githubusercontent.com/Grunor/ha-Smoobu/main/docs/screenshots/statistik_deckungsbeitrag.png)

**Saison-Matrix:** Monate × Jahre mit Abweichung zum Ø des Monats (▲/▼, Auslastung in Prozentpunkten); Kennzahlen Auslastung, Umsatz, ADR, RevPAR, Erlös, DB
![Saison-Matrix](https://raw.githubusercontent.com/Grunor/ha-Smoobu/main/docs/screenshots/statistik_saisonmatrix.png)

**Saisons mit automatischer Erkennung:** eigene Saisons mit Namen und Startmonat; Vorschläge für 2, 3 und 4 Saisons aus den bisherigen Jahren
![Saisons](https://raw.githubusercontent.com/Grunor/ha-Smoobu/main/docs/screenshots/einstellungen_saisons.png)

**Kalender & Preise:** Anreise und Abreise antippen → sperren oder Preis setzen; Kanalfarben, Tagespreis, Mindestaufenthalt, nicht buchbare Lücken
![Kalender](https://raw.githubusercontent.com/Grunor/ha-Smoobu/main/docs/screenshots/kalender_auswahl.png)

**Sperre oder Direktbuchung anlegen (ab 1.20.0):** „＋“ im Kalender öffnet eine Maske mit Umschalter – Sperre mit Titel und Notiz oder Direktbuchung mit Gastdaten, Preisvorschlag aus Smoobu, Anzahlung und Bezahlt-Status. Ab 1.21.0 schlägt die Maske beim Tippen des Namens **bekannte Gäste** aus allen bisherigen Buchungen vor; ein Tipp übernimmt Name, E-Mail, Telefon, Sprache, Personen, Ankunftszeit und Hund aus dem letzten Aufenthalt (mehrere E-Mail-Adressen sind wählbar). Ab 1.21.0 rechnet die Maske den Preis aus Smoobu (Nächte, Personen, Endreinigung) plus **Zusatzoptionen** aus den Einstellungen (z. B. Hund pauschal oder je Nacht); jede Position und der Gesamtpreis sind änderbar
![Neue Sperre](https://raw.githubusercontent.com/Grunor/ha-Smoobu/main/docs/screenshots/kalender_neu_sperre.png)
![Neue Direktbuchung](https://raw.githubusercontent.com/Grunor/ha-Smoobu/main/docs/screenshots/kalender_neu_buchung.png)

**Umsatzsteuer (ab 1.20.0, optional):** Besteuerung, „USt-pflichtig seit“, Sätze mit Gültigkeit, Steuerart je Preisbestandteil; Umschalter Brutto / ohne USt in Finanzen und Statistik
![Umsatzsteuer](https://raw.githubusercontent.com/Grunor/ha-Smoobu/main/docs/screenshots/einstellungen_umsatzsteuer.png)
![Umschalter USt](https://raw.githubusercontent.com/Grunor/ha-Smoobu/main/docs/screenshots/finanzen_ust_umschalter.png)

**Buchungen:** Summen je Gruppe, Stammgäste mit Anzahl früherer Aufenthalte und letztem Besuch, Filter und CSV-Export
![Buchungen](https://raw.githubusercontent.com/Grunor/ha-Smoobu/main/docs/screenshots/seite_buchungen_hell.png)

**Umbuchen:** Zeitraum oder Unterkunft einer Direktbuchung ändern – mit Belegungsprüfung und Preisvorschlag
![Umbuchen](https://raw.githubusercontent.com/Grunor/ha-Smoobu/main/docs/screenshots/umbuchen.png)

**Mehrere Wohnungen:** Auswahl „Alle“ oder eine Wohnung oben rechts; Gesamtansicht mit Status je Wohnung und einer Kalenderzeile je Wohnung
![Alle Wohnungen](https://raw.githubusercontent.com/Grunor/ha-Smoobu/main/docs/screenshots/seite_uebersicht_alle_hell.png)
![Kalender alle Wohnungen dunkel](https://raw.githubusercontent.com/Grunor/ha-Smoobu/main/docs/screenshots/seite_kalender_alle_dunkel.png)

<details><summary>Weitere Bilder: Finanzen, Posteingang, Buchungsdetails, Einstellungen, Assistent, KI gesperrt, Handy</summary>

![Finanzen](https://raw.githubusercontent.com/Grunor/ha-Smoobu/main/docs/screenshots/seite_finanzen_hell.png)
![Posteingang](https://raw.githubusercontent.com/Grunor/ha-Smoobu/main/docs/screenshots/posteingang.png)
![Buchungsdetails](https://raw.githubusercontent.com/Grunor/ha-Smoobu/main/docs/screenshots/buchungsdetails.png)
![Buchungsdetails mit offener Zahlung](https://raw.githubusercontent.com/Grunor/ha-Smoobu/main/docs/screenshots/buchungsdetails_zahlung.png)
![Einstellungen Kosten](https://raw.githubusercontent.com/Grunor/ha-Smoobu/main/docs/screenshots/seite_einstellungen_kosten_hell.png)
![Einstellungen Datenschutz](https://raw.githubusercontent.com/Grunor/ha-Smoobu/main/docs/screenshots/einstellungen_datenschutz.png)
![Assistent](https://raw.githubusercontent.com/Grunor/ha-Smoobu/main/docs/screenshots/assistent.png)
![Posteingang mit gesperrter KI](https://raw.githubusercontent.com/Grunor/ha-Smoobu/main/docs/screenshots/ki_gesperrt_posteingang.png)
![Statistik am Handy](https://raw.githubusercontent.com/Grunor/ha-Smoobu/main/docs/screenshots/seite_statistik_handy_dunkel.png)

</details>

---

### Voraussetzungen

- Home Assistant **2025.2** oder neuer (lokal getestet mit 2026.2)
- Smoobu-Konto mit API-Zugang
- Für den Echtzeit-Webhook entweder **Home Assistant Cloud (Nabu Casa)** oder eine **externe HTTPS-URL** (Smoobu akzeptiert nur HTTPS). Ohne beides arbeitet die Integration nur per Abfrageintervall.

---

### Smoobu-API-Schlüssel erstellen

1. In Smoobu anmelden.
2. **Erweitert → API-Schlüssel** öffnen und oben rechts **Neu erstellen** klicken.
3. Optional ein **Label** vergeben (nur ein Name zum Wiedererkennen, z. B. „Home Assistant“) und bestätigen.
4. Im folgenden Fenster das **Secret** kopieren (in der deutschen Oberfläche teils als „Verschlüsselung“ beschriftet). **Es wird nur einmal angezeigt.**
5. Den **API-Schlüssel** aus der Spalte **„Schlüssel“ (Key)** in der Liste kopieren. Das Label ist **nicht** der Schlüssel.

| Feld in Home Assistant | Wert aus Smoobu |
|---|---|
| API-Schlüssel | Spalte „Schlüssel“ (Key) in der Liste |
| Secret | Secret aus dem Fenster nach dem Erstellen |

> Für Gastnamen, E-Mail und Telefon muss der Schlüssel Zugriff auf Gästedaten haben. Bietet Smoobu beim Schlüssel eine Option für Gästedaten („Guest Data (PII)“) an, diese aktivieren. Zeigt `binary_sensor.smoobu_gastdaten_fehlen` „an“, fehlt diese Berechtigung.

---

### Installation

#### Über den Marketplace (HACS) – empfohlen

**Mit einem Klick:** [![Im Marketplace öffnen](https://my.home-assistant.io/badges/marketplace_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=Grunor&repository=ha-Smoobu&category=integration)

Der Button öffnet Smoobu direkt im Marketplace deiner Home-Assistant-Instanz – dort **Herunterladen** wählen und Home Assistant **neu starten**. Bei Home Assistant vor 2026.11 (HACS) diesen [Link](https://my.home-assistant.io/redirect/hacs_repository/?owner=Grunor&repository=ha-Smoobu&category=integration) nutzen.

**Oder von Hand:**

1. In Home Assistant **Marketplace** (bzw. HACS) öffnen.
2. **Smoobu** suchen und **Herunterladen** wählen.
3. Home Assistant **neu starten**.

Smoobu gehört seit dem 31.12.2026 zum HACS-Katalog, ein benutzerdefiniertes Repository ist nicht mehr nötig. Wer es früher so hinzugefügt hat, muss nichts ändern. Findet die Suche Smoobu noch nicht, ist der Katalog in deiner Installation noch nicht aktualisiert (das dauert einige Stunden) – der Button oben funktioniert auch dann.

Updates erscheinen danach automatisch als normales Update in Home Assistant.

#### Manuell

1. Beim neuesten [Release](https://github.com/Grunor/ha-Smoobu/releases) die Datei `smoobu.zip` herunterladen und entpacken.
2. Den Inhalt nach `/config/custom_components/smoobu` kopieren, z. B. per Samba oder Studio Code Server.
3. Home Assistant **neu starten**.

---

### Einrichtung

1. **Einstellungen → Geräte & Dienste → Integration hinzufügen**.
2. **Smoobu** auswählen.
3. **API-Schlüssel** und **Secret** eintragen.

Die Integration prüft den Schlüssel, legt für jede Smoobu-Wohnung ein Gerät an und registriert, falls möglich, den Webhook bei Smoobu.

Wird der Schlüssel später ungültig (gelöscht, Secret neu erzeugt), meldet Home Assistant eine **Neu-Anmeldung**. Dort neuen Schlüssel und neues Secret eintragen, eine Neueinrichtung ist nicht nötig.

---

### Optionen

Unter **Einstellungen → Geräte & Dienste → Smoobu → Konfigurieren**:

| Option | Standard | Bedeutung |
|---|---|---|
| Abfrageintervall | 10 min | Regelmäßige Abfrage als Rückfall zum Webhook |
| Echtzeit-Webhook verwenden | an | Webhook anlegen und bei Smoobu registrieren. Abschalten entfernt die Registrierung. |
| Standard-Check-in | 16:00 | Gilt, wenn in der Buchung keine Ankunftszeit steht |
| Standard-Check-out | 11:00 | Gilt, wenn in der Buchung keine Abreisezeit steht (offizielle Check-out-Zeit) |
| Kanäle mit Zahlung über das Portal | Airbnb, Booking.com | Buchungen dieser Kanäle zählen nicht als offene Zahlung |
| Wartezeit nach Check-out | 30 min | Zeit bis zur tatsächlichen Freigabe (z. B. Reinigungsstart): Freigabe = Abreisezeit bzw. Standard-Check-out + Wartezeit, z. B. 11:00 + 30 min = 11:30 |
| Rückblick | 30 Tage | Wie weit zurück Buchungen geladen werden |
| Vorschau | 365 Tage | Wie weit voraus Buchungen geladen werden |
| Detaildaten für die nächsten n Buchungen | 3 | Laufende und nächste n Buchungen je Wohnung werden zusätzlich einzeln abgerufen (Vor-/Nachname, Kurtaxe, Preisdetails) |

Schritt **Provisionen**: Provision je Kanal in %, Direktkanäle. Schritt **KI-Assistent**:

| Option | Standard | Bedeutung |
|---|---|---|
| **KI-Funktionen erlauben** | aus (bei Installationen vor 1.14.0 mit gewählter KI: an) | Hauptschalter. Aus = KI **gesperrt**: kein Aufruf von `ai_task`, keine Daten an einen KI-Anbieter, KI-Buttons in den Karten ausgegraut. Gilt für Karten, Aktionen, WebSocket, Push-Buttons und Webhook |
| Automatische Antwortvorschläge | an (wirkt nur mit erlaubter KI) | Bei jeder neuen Gästenachricht einen Vorschlag erzeugen und per Push senden (nur mit erlaubter KI) |
| KI (KI-Aufgabe) | – | `ai_task`-Entität, z. B. Google Gemini; Pflicht, wenn die KI erlaubt ist |
| HA-Entitäten als Kontext | – | z. B. Heizung, Tür, Außentemperatur |
| Dashboard-Seite für „Bearbeiten“ | `/lovelace` | z. B. `/dashboard-ferienwohnung/smoobu-nachrichten` |

Schritt **Benachrichtigungen** (ab 1.17.0) – je Push-Art an/aus und eigene Empfänger (`notify.mobile_app_*`; leer = bisherige Empfänger des Assistenten):

| Push-Art | Standard | Wann |
|---|---|---|
| Neue Buchung | aus | sofort (Ruhezeit beachtet) |
| Storno / Änderung | aus | sofort, mit Vorher → Nachher (Personen, Ankunftszeit, Preis) |
| Umbuchung (ab 1.18.0) | wie „Storno / Änderung“ | sofort, wenn sich Zeitraum oder Unterkunft ändert: Vorher → Nachher mit Nächten bzw. Wohnungsnamen; ausgeschaltet kommt die Änderung unter „Storno / Änderung“ |
| Neue Gästenachricht | aus | sofort, wenn kein KI-Vorschlag kommt; verschwindet nach Antwort/Abhaken |
| KI-Antwortvorschlag | an | sofort, nicht dringende in der Ruhezeit gesammelt |
| Zahlungserinnerung | aus, 7 Tage, 09:00 | täglich zur Uhrzeit: offener Betrag X Tage vor und am Anreisetag |
| Tagesbriefing | aus, 07:30 | täglich zur Uhrzeit, funktioniert ohne KI |
| Nicht buchbare Lücken | aus, 09:05 | täglich zur Uhrzeit, funktioniert ohne KI |
| **Ruhezeit** | aus, 21:00–07:00 | Je Push-Art einstellbar („Hält Ruhezeit ein“): solche Pushes werden gesammelt und zum Ende zugestellt (je Thema der neueste Stand). Standard: Buchung, Storno/Änderung und KI-Vorschlag warten; Gästenachricht, Zahlung, Briefing und Lücken kommen sofort. Dringende Vorschläge und Bestätigungen kommen immer sofort |

Schritt **Wohnungskürzel** (ab 1.17.0): eigenes Kürzel je Wohnung (bis 4 Zeichen, Buchstaben/Ziffern, eindeutig über alle Konten); leer = automatisch. Gilt für Dashboard und Pushes.

**Nur in der Einstellungs-Karte** (`custom:smoobu-settings-card`, ab 1.18.0): **Kosten** (variable Kosten je Aufenthalt und Nacht, ab 1.19.0 **Strom, Wasser und Heizung konstant oder aus Zähler**, **Nebenkostenabrechnung per KI**), **Preise & Kanäle** (Provisionen, Direktkanäle, Zahlung über das Portal sowie – ab 1.19.1 hierher verschoben – Aufschläge je Kanal, Genius, Last-Minute), **Reinigung & Zugang** (ab 1.19.0: Reinigung = Zeit × Stundenlohn je Reinigungskraft, Pushes an Reinigungskräfte, Türcodes), **Benutzer & Rechte** (Rollen, nur Admins), **Saisons** (2–6 Saisons mit Namen und Startmonat, automatische Erkennung aus den bisherigen Jahren) und die Kategorien des Aufgaben-Boards. Neue Optionen nach einem Update erscheinen in der Übersicht unter **„Wartet auf dich“ → Einrichtung** mit Link zur Stelle.

Nach dem Speichern wird die Integration automatisch neu geladen.

---

### Entitäten

Je Smoobu-Wohnung entsteht ein Gerät **„Smoobu &lt;Wohnungsname&gt;“**, zusätzlich ein Gerät **„Smoobu“** für das Konto.

**Benennung:** `<domain>.smoobu_<wohnungsname>_<entität>`. Der Wohnungsname kommt aus Smoobu, der Entitätsteil aus der Systemsprache von Home Assistant. Bei mehreren Wohnungen bekommt jede ihren eigenen Satz Entitäten. Die Beispiele unten gelten für eine Wohnung namens „Ferienwohnung“ bei deutscher Systemsprache. Bei englischer Systemsprache heißen die Entitäten englisch (siehe [English](#english)).

#### Je Wohnung

| Entität | Beispiel-ID | Inhalt |
|---|---|---|
| Kalender | `calendar.smoobu_ferienwohnung_belegung` | Alle Buchungen. Titel = Gastname, mit 🐕 bei Hund (blockierte Zeiträume: „Blockiert“ bzw. ab 1.20.0b6 „Blockiert: <Titel aus Smoobu>“). Beginn = Anreise + Check-in-Zeit, Ende = Abreise + Check-out-Zeit. |
| Belegt | `binary_sensor.smoobu_ferienwohnung_belegt` | An von der Check-in-Zeit bis zur Freigabe (Abreisezeit bzw. Standard-Check-out + Wartezeit) |
| Anreise heute | `binary_sensor.smoobu_ferienwohnung_anreise_heute` | Heute reist ein Gast an |
| Anreise morgen | `binary_sensor.smoobu_ferienwohnung_anreise_morgen` | Morgen reist ein Gast an (Attribute wie „Anreise heute“, u. a. `hund`) |
| Abreise heute | `binary_sensor.smoobu_ferienwohnung_abreise_heute` | Heute reist ein Gast ab |
| Gästewechsel heute | `binary_sensor.smoobu_ferienwohnung_gastewechsel_heute` | Abreise und Anreise am selben Tag |
| Hund aktueller Gast | `binary_sensor.smoobu_ferienwohnung_hund_aktueller_gast` | Laufende Buchung erwähnt einen Hund/ein Haustier (Zusatzleistung oder Notiz). Attribut `hund_hinweis` = Fundstelle |
| Hund nächster Gast | `binary_sensor.smoobu_ferienwohnung_hund_naechster_gast` | Wie oben für die nächste Buchung |
| Aktueller Gast | `sensor.smoobu_ferienwohnung_aktueller_gast` | Voller Name des aktuellen Gastes |
| Aktueller Vorname | `sensor.smoobu_ferienwohnung_aktueller_vorname` | Vorname des aktuellen Gastes |
| Aktuelle Personen | `sensor.smoobu_ferienwohnung_aktuelle_personen` | Erwachsene + Kinder, 0 wenn frei |
| Nächster Gast | `sensor.smoobu_ferienwohnung_nachster_gast` | Voller Name des nächsten Gastes |
| Nächster Vorname | `sensor.smoobu_ferienwohnung_nachster_vorname` | Vorname des nächsten Gastes |
| Nächste Personen | `sensor.smoobu_ferienwohnung_nachste_personen` | Personenzahl der nächsten Buchung |
| Nächste Anreise | `sensor.smoobu_ferienwohnung_nachste_anreise` | Zeitstempel der nächsten Anreise |
| Nächste Abreise | `sensor.smoobu_ferienwohnung_nachste_abreise` | Freigabe der laufenden Buchung, sonst der nächsten |
| Buchungen 30 Tage | `sensor.smoobu_ferienwohnung_buchungen_30_tage` | Anzahl Anreisen in den nächsten 30 Tagen, Liste im Attribut `buchungen` |
| Auslastung 30 Tage | `sensor.smoobu_ferienwohnung_auslastung_30_tage` | Belegte Nächte in % (inkl. Blockierungen) |
| Umsatz 30 Tage | `sensor.smoobu_ferienwohnung_umsatz_30_tage` | Summe der Buchungspreise der Anreisen in den nächsten 30 Tagen |
| Preis aktueller Gast | `sensor.smoobu_ferienwohnung_preis_aktueller_gast` | Buchungspreis der laufenden Buchung. Attribute: `aufschluesselung` (Preiselemente), `preis_pro_nacht`, `anzahlung`, `offen`, `kurtaxe` … |
| Preis nächster Gast | `sensor.smoobu_ferienwohnung_preis_nachster_gast` | Wie oben für die nächste Buchung |
| Umsatz Monat | `sensor.smoobu_ferienwohnung_umsatz_monat` | Umsatz des laufenden Monats, Buchungspreis **anteilig nach Nächten**. Attribute: `davon_bis_heute`, `vormonat`, `vorjahresmonat` |
| Umsatz Jahr | `sensor.smoobu_ferienwohnung_umsatz_jahr` | Umsatz des laufenden Jahres (gebucht). Attribute: `davon_bis_heute`, `gebucht_ab_heute`, `monate`, `monate_vorjahr`, `vorjahr_gesamt` |
| Umsatz Vormonat / Folgemonat | `sensor.smoobu_ferienwohnung_umsatz_vormonat` / `…_umsatz_folgemonat` | Umsatz des Vor- bzw. Folgemonats. Attribute: `vorjahresmonat`, `veraenderung_vorjahr_prozent`, `auslastung`, `auslastung_vorjahr`, `gaeste_naechte`, `gesperrt_naechte` |
| Auslastung Monat | `sensor.smoobu_ferienwohnung_auslastung_monat` | Auslastung des laufenden Monats in %, **nur Gäste-Nächte**. Attribute: `vormonat`, `folgemonat`, `vorjahresmonat`, `monate`, `monate_vorjahr` |
| Gesperrte Nächte Monat | `sensor.smoobu_ferienwohnung_gesperrte_nachte_monat` | Vom Gastgeber gesperrte Nächte im laufenden Monat (separat von der Auslastung). Attribute: `monate`, `monate_vorjahr`, `monate_prozent`, `jahr_gesamt`, `vorjahr_gesamt` |
| Umsatz Vorjahr | `sensor.smoobu_ferienwohnung_umsatz_vorjahr` | Umsatz des Vorjahres |
| Offene Zahlungen | `sensor.smoobu_ferienwohnung_offene_zahlungen` | Laufende/kommende Buchungen mit offenem Betrag (Preis − bezahlte Anzahlung). Portal-Kanäle aus den Optionen (Standard Airbnb, Booking.com) zählen nicht. Attribute: `buchungen` (mit `offen`), `offener_betrag` |

#### Konto (Diagnose)

| Entität | Beispiel-ID | Inhalt |
|---|---|---|
| Letzte Aktualisierung | `sensor.smoobu_letzte_aktualisierung` | Zeitpunkt der letzten erfolgreichen Abfrage |
| Letztes Ereignis | `sensor.smoobu_letztes_ereignis` | Letzte Webhook-Aktion (z. B. `newReservation`) mit Buchungs-ID und Gast |
| Webhook | `sensor.smoobu_webhook` | `registriert`, `manuell` (URL muss in Smoobu eingetragen werden) oder `aus`. Attribut `url`. |
| Gastdaten fehlen | `binary_sensor.smoobu_gastdaten_fehlen` | An, wenn Smoobu keine Gastnamen liefert (PII-Berechtigung fehlt) |
| Warnungen (7 Tage) | `sensor.smoobu_warnungen_7_tage` | Anzahl Warnungen/Fehler der Integration (ab 1.22.0b7). Attribute `fehler`, `letzte` (Zeit, Modul, Meldung) und `aktiv_seit` (Start des Protokolls – ist es gesetzt und `0`, gab es wirklich keine Warnungen; ab 1.22.3). Gespeichert wird nur der Meldungstext ohne eingesetzte Werte – keine Gastnamen oder Beträge. Hilfreich unter Home Assistant OS, wo es keine Log-Datei im config-Ordner gibt; steht auch im Diagnose-Download. |

#### Einzelne Buchungsfelder (aktueller und nächster Gast)

Jedes Feld der laufenden bzw. nächsten Buchung gibt es zusätzlich als eigene Entität, z. B. `sensor.smoobu_ferienwohnung_aktueller_gast_kanal` oder `binary_sensor.smoobu_ferienwohnung_nachster_gast_preis_bezahlt`.

| Feld | aktiv | Feld | aktiv |
|---|---|---|---|
| Kanal, Sprache | ✅ | Buchungs-ID, Referenz-ID, Gast-ID, Buchungstyp | ⬜ |
| Erwachsene, Kinder, Nächte | ✅ | Personen | ⬜ |
| Check-in-Zeit, Check-out-Zeit | ✅ | | |
| Anreise (nur aktueller Gast), Abreise | ✅ | Freigabe | ⬜ |
| Anzahlung, offener Betrag | ✅ | Kaution, Kurtaxe | ⬜ |
| Notiz, Assistent-Notiz (voller Text im Attribut `text`) | ✅ | Erstellt, Geändert | ⬜ |
| Preis bezahlt, Anzahlung bezahlt (Binärsensoren) | ✅ | Kaution bezahlt | ⬜ |

⬜ = angelegt, aber deaktiviert (in HA unter Entität → Einstellungen aktivierbar). **Hinweis:** Notizen landen als Entitäten in der Historie von Home Assistant. E-Mail und Telefon gibt es seit 2.0.0 nicht mehr als Entität oder Attribut; sie stehen nur in den Buchungsdetails im Dashboard (Recht „Gästedaten“). Die Türcode-Zeile wird aus der Notiz entfernt.

#### Preise & Verfügbarkeit (Smoobu-Tagespreise, 60 Tage)

| Entität | Beispiel-ID | Inhalt |
|---|---|---|
| Preis heute / morgen | `sensor.smoobu_ferienwohnung_preis_heute` / `…_preis_morgen` | Tagespreis laut Smoobu. Attribute: `preise_60_tage`, `mindestaufenthalt_60_tage`, `verfuegbar` |
| Mindestaufenthalt heute | `sensor.smoobu_ferienwohnung_mindestaufenthalt_heute` | Nächte |
| Nächster freier Tag | `sensor.smoobu_ferienwohnung_nachster_freier_tag` | Erster buchbarer Tag ab heute |
| Freie Nächte 30 Tage | `sensor.smoobu_ferienwohnung_freie_nachte_30_tage` | Anzahl buchbarer Nächte |
| Nächste Lücke | `sensor.smoobu_ferienwohnung_nachste_lucke` | Beginn der nächsten freien Lücke zwischen zwei Belegungen. Attribute: `bis`, `naechte`, `mindestaufenthalt`, `buchbar`, `alle_luecken_60_tage` |

#### Nachrichten

| Entität | Beispiel-ID | Inhalt |
|---|---|---|
| Letzte Gästenachricht | `sensor.smoobu_letzte_gastenachricht` | Text der letzten Nachricht **vom Gast** (per Webhook `newMessage` geladen, übersteht Neustarts; eigene Nachrichten an den Gast ändern ihn ab 1.14.0 nicht). Attribute: `text`, `betreff`, `absender`, `gast`, `buchungs_id`, `empfangen` |

#### Direktvermarktung vs. Portale, Erlös

Umsatz (bis 1.19: Brutto) = Buchungspreis laut Smoobu. Provision = Wert, den Smoobu zur Buchung liefert (`commission-included`, bei Airbnb und Booking.com meist vorhanden), sonst der in den Optionen eingestellte %-Satz des Kanals. Die Booking.com-Zahlungsgebühr („Payment charge“) wird aus der Buchung gelesen. Erlös (bis 1.19: Netto) = Umsatz − Provision − Zahlungsgebühr, anteilig nach Nächten. Attribut-Schlüssel (`brutto`, `netto`) bleiben unverändert.

| Entität | Beispiel-ID | Inhalt |
|---|---|---|
| Erlös Monat / Jahr (bis 1.19: Nettoumsatz) | `sensor.smoobu_ferienwohnung_erlos_monat` / `…_jahr` | Erlös (Umsatz − Provision/Gebühren); Attribute `brutto`, `provision`, `zahlungsgebuehren`, `kostenquote_prozent`, `davon_bis_heute`, `vorjahr_gesamt`, `vorjahr_bis_heute`, `veraenderung_vorjahr_bis_heute_prozent`, `monate`, `monate_vorjahr`, `kanaele` |
| Provision & Gebühren Jahr | `sensor.smoobu_ferienwohnung_provision_gebuhren_jahr` | Summe Provision + Zahlungsgebühren; `je_kanal`, `vorjahr`, `vorjahr_bis_heute`, Kostenquote |
| Umsatz Direkt / Portale Jahr | `sensor.smoobu_ferienwohnung_umsatz_direkt_jahr` / `…_umsatz_portale_jahr` | Umsatz der Gruppe; `netto` (Erlös), `buchungen`, `naechte`, `netto_pro_nacht`, `anteil_prozent`, `bis_heute`, `vorjahr`, `vorjahr_bis_heute`, Veränderung, `monate`, `monate_vorjahr` |
| Direktanteil Jahr | `sensor.smoobu_ferienwohnung_direktanteil_jahr` | % am Umsatz; `anteil_naechte_prozent`, `vorjahr_prozent`, `veraenderung_prozentpunkte`, `ersparnis_direkt` (Direktumsatz × Kostenquote der Portale), `kanaele` / `kanaele_vorjahr` / `…_bis_heute` je Kanal (Umsatz, Erlös, Kosten, Buchungen, Nächte, Erlös/Nacht, Anteil) |

Je Gast zusätzlich: `…_aktueller_gast_kanalgruppe` (Direkt/Portal), `…_provision`, `…_erlos` (bis 1.19: `…_nettopreis`); die Preis-Sensoren haben die Attribute `kanal_gruppe`, `provision`, `provision_quelle`, `zahlungsgebuehr`, `netto`, `kostenquote_prozent`.

**Optionen → Schritt „Provisionen“:** % je Kanal (Standard Airbnb 15,5 · Booking.com 15 · FeWo-direkt 8 · Website 0 · Direktbuchung 0), sonstige Portale (15), weitere Kanäle als `Kanal=Prozent; …`, Direktkanäle (Standard: Direct booking, Website). In der Einstellungs-Karte wählst du Kanäle per Dropdown: zuerst Kanäle mit Buchungen (mit Anzahl), dann in den Einstellungen genutzte, dann alle übrigen Smoobu-Kanäle. Smoobu hat keinen API-Endpunkt für angebundene Kanäle. Ein angebundenes Portal ohne Buchung (z. B. HomeToGo) findest du deshalb in der Katalog-Gruppe.

**Optionen → Schritt „Kosten & Preise“ (ab 1.18.0):** variable Kosten für den Deckungsbeitrag (Erlös − variable Kosten) und die Aufschläge aus dem Smoobu-Preistool für die Empfehlungen. Je Aufenthalt Reinigung und Wäsche; Heiz- und Warmwasserkosten des Abrechnungsjahres (aus der Nebenkostenabrechnung), verteilt nach Gradtagszahlen (Januar 170 ‰ … Juli 13 ‰ – je Nacht im Januar ≈ 12× so teuer wie im Juli) und skaliert auf die Gästenächte des Abrechnungsjahres; Wasser je Nacht; Strom in kWh je Nacht mit Netzanteil je Monat (Netzstrom zum Netzpreis, PV-Strom zur Einspeisevergütung). Aufschläge je Kanal (`Kanal=Prozent; …`), Booking.com-Genius-Rabatt und Anteil Genius-Buchungen (unbekannt → 100 %, vorsichtige Annahme). Fixkosten gehören nicht hierher. Neue Kennzahlen in der Statistik: `var_kosten`, `db`, `db_pro_nacht`, `db_revpar`.

#### Kanäle, Auswertung mit Filtern, Prognose (ab 1.7.0)

**Ein Sensor je Kanal** entsteht automatisch, sobald ein Kanal in den Buchungen vorkommt (z. B. `sensor.smoobu_apartment_kanal_booking_com`). Zustand = Umsatz laufendes Jahr. Attribute flach für Kacheln: `netto`, `kosten`, `kostenquote_prozent`, `naechte`, `auslastung_prozent`, `buchungen`, `stornos`, `stornoquote_prozent`, `netto_pro_nacht`, `aufenthalt_schnitt`, `personen_schnitt`, `vorlauf_schnitt`, `bis_heute_brutto`, `veraenderung_vorjahr_bis_heute_prozent`, `prognose_jahr`. Dazu alle Kennzahlen je Zeitraum (`jahr`, `bis_heute`, `vorjahr`, `vorjahr_bis_heute`, `monat`, `vormonat`, `folgemonat`, `vorjahresmonat`, `letzte_12_monate`) und Monatswerte (`monate`, `monate_netto`, `monate_vorjahr`, `monate_vorjahr_netto`).

**Filter:** Drei Auswahl-Entitäten je Wohnung – `select.…_auswertung_kanal` (Alle Kanäle, Direkt, Portale, jeder Kanal), `select.…_auswertung_zeitraum` (laufender Monat, Vormonat, Folgemonat, laufendes Jahr, Jahr bis heute, Vorjahr, letzte/nächste 12 Monate, gesamt) und `select.…_auswertung_vergleich` (Vorjahr, Vorperiode, kein). Die Sensoren `sensor.…_auswertung_*` (Umsatz, Erlös, Kosten, Kostenquote, Nächte, Auslastung, Buchungen, Stornoquote, Erlös pro Nacht, Aufenthaltsdauer, Vorlaufzeit, Personen je Buchung, Direktanteil) zeigen sofort die Werte der Auswahl, jeweils mit `vergleichswert` und `veraenderung_prozent` bzw. `veraenderung_punkte`. Die Auswahl übersteht Neustarts.

**Prognose:** `sensor.…_prognose_jahr` = gebuchter Jahresumsatz + Umsatz, der im Vorjahr ab dem gleichen Stichtag noch nachgebucht wurde (aus dem Erstellungsdatum der Buchungen).

Bezugsgrößen: Umsatz und Nächte werden anteilig nach Nächten gezählt. Buchungen, Stornos, Ø Aufenthalt, Ø Personen und Ø Vorlaufzeit gehören zur Buchung und zählen im Zeitraum der **Anreise**. Stornos zählen nie zum Umsatz. Option **„Auswertung: Jahre Historie“** (Standard 2) legt fest, wie weit zurück geladen wird.

#### Attribute der Buchungs-Entitäten

`Aktueller Gast`, `Nächster Gast`, `Belegt`, `Anreise heute` und `Abreise heute` tragen die komplette Buchung als Attribute:

| Attribut | Bedeutung |
|---|---|
| `buchungs_id`, `referenz_id`, `typ` | Smoobu-ID, Buchungsnummer des Kanals, Buchungstyp |
| `gastname`, `vorname`, `nachname`, `gast_id` | Gastdaten |
| `sprache` | Sprache |
| `kanal`, `kanal_id` | Buchungskanal (Airbnb, Booking.com, Direkt …) |
| `wohnung`, `wohnung_id` | Wohnung |
| `anreise`, `abreise` | ISO-Zeitstempel inkl. Check-in-/Check-out-Zeit |
| `freigabe` | Ab hier gilt die Wohnung als frei (Abreisezeit bzw. Standard-Check-out + Wartezeit) |
| `check_in_zeit`, `check_out_zeit` | Zeiten laut Smoobu (leer = Standard aus den Optionen) |
| `naechte`, `erwachsene`, `kinder`, `personen` | Aufenthalt |
| `preis`, `preis_bezahlt` | Gesamtpreis und Zahlungsstatus |
| `anzahlung`, `anzahlung_bezahlt`, `kaution`, `kaution_bezahlt` | Anzahlung und Kaution |
| `kurtaxe`, `provision_enthalten` | nur bei Buchungen mit Detaildaten |
| `notiz`, `assistent_notiz` | Notizen aus Smoobu |
| `erstellt`, `geaendert` | Zeitstempel aus Smoobu |
| `blockiert` | blockierter Zeitraum (keine Gästebuchung) |
| `hund`, `hund_hinweis` | Hund/Haustier erwähnt (Preiselement oder Notiz) und Fundstelle |

Zeitabhängige Entitäten werden jede Minute neu ausgewertet. „Belegt“ wechselt dadurch pünktlich zur Check-in-Zeit, auch ohne neue API-Abfrage. In die Historie schreibt Home Assistant nur echte Änderungen.

---

### Aktionen

Alle Aktionen haben das optionale Feld `config_entry_id`. Ohne Angabe wird das einzige eingerichtete Smoobu-Konto verwendet.

#### `smoobu.refresh`

Ruft die Daten sofort ab.

#### `smoobu.get_reservations`

Buchungen nach Filter. Gibt Antwortdaten zurück (`count`, `reservations`).

| Feld | Typ | Beschreibung |
|---|---|---|
| `arrival_from` / `arrival_to` | Datum | Anreise von/bis |
| `departure_from` / `departure_to` | Datum | Abreise von/bis |
| `apartment_id` | Zahl | nur diese Wohnung |
| `show_cancellation` | bool | Stornos einschließen (Standard: nein) |

#### `smoobu.get_reservation`

Eine Buchung mit allen Details. Pflichtfeld: `reservation_id`. Antwort: `reservation`. Die Notiz enthält hier und bei `get_reservations` keine Türcode-Zeile (seit 2.0.2).

#### `smoobu.get_messages`

Nachrichten einer Buchung. Pflichtfeld: `reservation_id`, optional `only_related_to_guest`. Antwort: `count`, `messages`. Nicht-Admins sehen statt Türcodes und Zahlen gleicher Länge „••••“ (seit 2.0.4); Automationen ohne Benutzer bekommen den Originaltext.

#### `smoobu.send_message`

Nachricht an den Gast oder als Gastgeber-Notiz.

| Feld | Pflicht | Beschreibung |
|---|---|---|
| `reservation_id` | ja | Buchungs-ID |
| `message` | ja | Text oder HTML |
| `subject` | nein | Betreff |
| `recipient` | nein | `guest` (Standard) oder `host` |
| `internal` | nein | nur bei `host`: Notiz vor dem Gast verbergen |


#### `smoobu.block_period` (ab 1.9.0)

Sperrt einen Zeitraum (über den Sperr-Kanal von Smoobu, wird an alle Portale übertragen). Felder: `start_date` (erste Nacht), `end_date` (Tag nach der letzten Nacht), `notice`, `apartment_id` (nur bei mehreren Wohnungen). Die ID des Sperr-Kanals wird aus vorhandenen Sperrzeiten gelesen.

#### `smoobu.delete_reservation` (ab 1.9.0)

Löscht eine Sperrzeit. Eine **Direktbuchung** wird nur mit `allow_booking: true` storniert. **Portalbuchungen** (Airbnb, Booking.com …) werden nie storniert – das muss im Portal passieren.

#### `smoobu.set_rates` (ab 1.9.0)

Setzt `price` (pro Nacht) und/oder `min_stay` (Nächte) für `start_date` bis `end_date` (beide inklusive).

#### `smoobu.update_reservation` (ab 1.9.0)

Ändert `arrival_time`, `departure_time`, `notice` und/oder den Zahlungsstatus (`price_paid`, `prepayment_paid`, `deposit_paid`) einer Buchung (`reservation_id`).

#### `smoobu.assistant_suggest`, `smoobu.assistant_import`, `smoobu.assistant_build_knowledge` (ab 1.10.0)

Antwortvorschlag erzeugen, Verlauf einlesen und Wissenseinträge vorschlagen – siehe [KI-Assistent](#ki-assistent-ab-1100).

---

### Dashboard-Karten (ab 1.8.0)

Die Integration bringt eigene Karten mit. Sie werden automatisch geladen (keine Ressource eintragen) und erscheinen im Kartendialog unter „Smoobu …“. Ein Klick auf eine Buchung öffnet überall dieselbe Detailansicht: Gast und Kontakt mit **Stammgast-Hinweis** (frühere Aufenthalte, letzter Besuch), Preis mit Positionen, Provision, Gebühr und Erlös, Zahlung/Anzahlung als erhalten markieren, Notiz bearbeiten, Ankunfts-/Abreisezeit ändern, **Umbuchen** (Zeitraum/Unterkunft einer Direktbuchung), Nachrichtenverlauf und Antwort, Sperre löschen bzw. Direktbuchung stornieren.

| Karte | Inhalt | Optionen |
|---|---|---|
| `custom:smoobu-header-card` (ab 1.15.0) | Kopfleiste: Seiten-Navigation (mit Zähler offener Nachrichten), **„✨ Neu“** (ungelesene Neuerungen mit Link zur Stelle, gelesen je HA-Benutzer), **Wohnungsauswahl** „Alle / Wohnung …“ (ab 2 Wohnungen), **Hell / Dunkel / System**. Färbt auch den Seitenhintergrund passend | `pages` (Liste `name`, `path`, optional `badge: nachrichten`, `optional: true` = nur zeigen, wenn die Ansicht existiert; Pfade relativ zum Dashboard), `show_apartments`, `page_background` |
| `custom:smoobu-overview-card` | Status heute als kurzer Satz, aktueller und nächster Gast, Belegung der nächsten Wochen mit Preisen, Kennzahlen mit 12-Monats-Verlauf und Vorjahr, Prognose, nächste Anreisen, **freie Zeiträume mit Prüfung gegen den Mindestaufenthalt**, Aufgaben-Board „Wartet auf dich“ (Reiter Nachrichten, Rechnungen, Preise, Last-Minute, Lücken, Einrichtung; Erledigt/Später für alle Benutzer) | `title`, `entities` (eigene HA-Entitäten als Chips), `upcoming`, `gap_days`, `band_days` (42), `apartment_id` |
| `custom:smoobu-timeline-card` | Kalender & Preise je Monat mit Kanalfarben, Sperrzeiten, Tagespreis, Mindestaufenthalt, nicht buchbaren Lücken. **Anreise und Abreise antippen** (ein Tipp = 1 Nacht) → **sperren** oder **Preis/Mindestaufenthalt setzen** | `title`, `months` (3), `show_prices`, `actions`, `apartment_id` |
| `custom:smoobu-bookings-card` | Buchungsliste: Suche, Zeitraum, Kanal- und Statusfilter (inkl. Stornos, Sperrzeiten), Sortierung, Trennzeilen Anstehend/Aktuell/Vergangen mit Summen, **Stammgast-Abzeichen**, CSV-Export | `title`, `period`, `status`, `apartment_id` |
| `custom:smoobu-analytics-card` | Finanzen: dieselbe Filterleiste wie die Statistik (Monat/Quartal/Saison/Jahr/Frei mit ‹ › blättern, Vergleich Stichtag Vorjahr/Ganzes Vorjahr/Vorperiode/Kein, Raster Auto/Tag/Woche/Monat, Wohnung, Kanäle mehrfach), dazu Schnellwahl (Vormonat, Folgemonat, Vorjahr, Jahr bis heute, letzte/nächste 12 Monate, gesamter Zeitraum) und Mehrfachvergleich über mehrere Jahre bzw. Perioden (Tabelle und zusätzliche Linien). Bei „Stichtag Vorjahr“ zusätzlich der **Endstand** des Vergleichszeitraums in den Kacheln. Kennzahlen mit Veränderung, gestapeltes Diagramm je Kanal mit Vergleichslinie, Anteile, Erkenntnisse, Kanaltabelle | `title`, `period` (`monat`/`quartal`/`saison`/`jahr`/`custom` oder ein Schnellwahl-Schlüssel), `compare` (`stichtag` Standard, `vorjahr`, `vorperiode`, `kein`), `compare_count` (Standard 1), `raster` (`auto`), `apartment_id` |
| `custom:smoobu-stats-card` | Statistik-Werkbank: Aussage-Satz, Filterleiste (Monat/Quartal/Saison/Jahr/frei, Vergleich Stichtag Vorjahr/Vorjahr/Vorperiode, Kanäle, Wohnung, Raster), Ansicht Werkbank/Einfach je Gerät; 14 Module (Kennzahlen mit Fokus-Verlauf, **Deckungsbeitrag** (Erlös − variable Kosten mit Brücke Preis/Nächte/Kosten je Nacht), **Bewertung & Empfehlung** (Buchungsstand je Monat gegen die Vorjahre am gleichen Tag, Preis senken/halten/erhöhen in Schritten, Preisuntergrenze je Kanal aus den variablen Kosten, Hinweise zu Wochenende, Einzelnächten, Feiertagen und kurzen Lücken – auch in „Einfach“; Empfehlungen und Hinweise per Button übernehmen, änderbar, mit Vorschau und Rückgängig), Buchungstempo mit Prognose-Spanne, Saison-Matrix (mit Abweichung zum Ø, auch DB), Belegung nach Wochentag, Kanal-Wirtschaftlichkeit, Buchungsfenster, verlorene Nächte, Stornos, Gäste (Anteil Buchungen und Nächte), **Ehrentafel** (Fun-Statistik: „Die Goldene Fußmatte“ und „Die Rostige Klobürste“ – je Top 3 der abgeschlossenen Aufenthalte nach Preis je Nacht, Kommunikation, Extra-Stunden durch frühen Check-in/späten Check-out, Vorlauf, Aufenthaltsdauer und Portal-Abzug; Perzentil-Rang je Kriterium, fehlende Werte neutral; Vorname + Initial; nur Anzeige, nichts wird gespeichert), Service/Antwortzeit, Datentabelle mit CSV) plus Baukasten für eigene Module (Vorlagen, Live-Vorschau, nachträglich bearbeiten, Darstellung im Modulkopf umschalten); Anordnung und eigene Module im HA-Benutzerprofil (alle Geräte, übersteht Updates). Zeitraum „Saison“ nach den eingestellten Saisons. Werte mit n < 5 als „wenig Daten“ markiert | `title`, `period`, `compare`, `matrix_exclude_years` (Standard `[2020]`), `matrix_since`, `apartment_id` |
| `custom:smoobu-inbox-card` | Posteingang: laufende, kommende und kürzliche Buchungen, Nachrichtenverlauf, antworten, ✨ KI-Vorschlag. **Antwort offen** = neueste Nachricht kommt vom Gast (Nachrichten an den Gast, auch automatische, schließen); Button **„Keine Antwort nötig“** hakt sie ohne Antwort ab, bis der Gast erneut schreibt (rückgängig machbar) | `title`, `days_back`, `days_ahead`, `message_entity` |
| `custom:smoobu-cleaning-card` (ab 1.19.0) | Reinigungsboard: Reinigungen je Abreise (Check-out, nächste Anreise mit Uhrzeit/Personen/Hund, Gästewechsel), Filter Für mich / Nicht zugewiesen / Alle offenen / Erledigt; **zuweisen** und **Reinigungstag planen** mit automatischer Sperre (Recht „Reinigung zuweisen“), **übernehmen/abgeben** und **abhaken** (Recht „Reinigung übernehmen und abhaken“); vom Gast nur der Vorname. Push an die zugewiesene Person über das in den Einstellungen gewählte Handy | `title`, `days` (30), `apartment_id` |
| `custom:smoobu-assistant-card` | KI-Assistent: Wissensdatenbank (freigeben, bearbeiten, vertraulich), Vorschläge, Gelerntes, Lücken, Import | `title` |
| `custom:smoobu-settings-card` | Einstellungen im Dashboard: Benachrichtigungen (Push-Arten, Empfänger, Uhrzeiten, Ruhezeit), KI-Assistent, Preise & Kanäle (Provisionen, Direktkanäle, Aufschläge, Genius, Last-Minute), Kosten, Reinigung & Zugang (Reinigungskosten, Pushes an Reinigungskräfte, Türcodes), Benutzer & Rechte (Rollen Verwalter/Betrieb/Mitarbeiter/Reinigung/Nur lesen/Kein Zugriff und eigene Rollen; ab 1.19.0 **Rechte je Rolle einstellbar**, **abschaltbare Module** (Reinigung, Kosten, Preise) und **Fokus-Modus** – Benutzer ausgewählter Rollen sehen in HA nur Smoobu, ohne Seitenleiste und Menüs (Oberflächen-Sperre, nicht der HA-API); nur Admins vergeben und stellen Rollen ein; Prüfung im Backend für Karten und `smoobu.*`-Aktionen), Allgemein & Abruf inkl. Wohnungskürzel und **Saisons** (mit automatischer Erkennung) – dieselben Werte wie der Options-Dialog, dazu Optionen, die es nur hier gibt. Ändern dürfen HA-Admins und die in der Option „Einstellungen im Dashboard erlauben für“ gewählten Benutzer (Prüfung im Backend); nach dem Speichern lädt die Integration neu | `title`, `tab`, `entry_id` |

**Design (ab 1.15.0):** Eigene, aufeinander abgestimmte Farben für hell und dunkel (Kanäle, Zustände, Flächen) und die Schrift *Schibsted Grotesk* (SIL OFL, wird mit der Integration ausgeliefert, kein externer Server). Der Modus wird **je Gerät** gespeichert; „System“ folgt dem Dunkelmodus von Home Assistant.

**Mehrere Wohnungen (ab 1.15.0):** Ohne `apartment_id` folgen alle Karten der Wohnungsauswahl der Kopfleiste (je Gerät gespeichert). „Alle“ zeigt Daten aller Wohnungen zusammen: Umsätze summiert, Auslastung über alle verfügbaren Nächte, Listen mit Wohnungskürzel (automatisch aus dem Namen, z. B. „Haus Seeblick“ → „HS“), Kalender mit einer Zeile je Wohnung, Finanzen mit Wohnungsvergleich. Sperren und Preise gelten immer für die markierte Wohnung. Eine Karte mit `apartment_id` bleibt fest bei dieser Wohnung. Bei nur einer Wohnung gibt es keine Auswahl.

```yaml
# Beispiel: eigene Seite „Smoobu“ mit Kopfleiste, Übersicht und Kalender
type: custom:smoobu-header-card
---
type: custom:smoobu-overview-card
entities:
  - climate.ferienwohnung
---
type: custom:smoobu-timeline-card
months: 4
```

Datenquelle der Karten sind WebSocket-Befehle (u. a. `smoobu/info`, `smoobu/analytics`, `smoobu/stats`, `smoobu/bookings`, `smoobu/booking`, `smoobu/booking/move`, `smoobu/rates`, `smoobu/rates/apply`, `smoobu/tasks/get`, `smoobu/cleaning/get`, `smoobu/cleaning/set`, `smoobu/cleaning/stats`, `smoobu/settings/get`, `smoobu/message_status`, `smoobu/subscribe`). Sie aktualisieren sich bei jedem neuen Datenstand von selbst. Alle Texte aus Smoobu werden als Text angezeigt, nie als HTML ausgeführt.

---

### Dashboard-Vorlage

[`docs/dashboard-vorlage.yaml`](docs/dashboard-vorlage.yaml) ist ein komplettes Dashboard mit 9 Seiten (Übersicht, Kalender, Reinigung, Buchungen, Finanzen, Statistik, Nachrichten, Assistent, Einstellungen) und Kopfleiste – so wie auf den [Screenshots](#screenshots).

1. **Einstellungen → Dashboards → Dashboard hinzufügen → Neues Dashboard von Grund auf**, URL z. B. `dashboard-ferienwohnung`
2. Dashboard öffnen → ✎ → ⋮ → **Raw-Konfigurationseditor** → Inhalt der Vorlage einfügen → Speichern
3. Andere URL gewählt? `/dashboard-ferienwohnung/` in der Vorlage ersetzen. Bei der Übersicht eigene Entitäten unter `entities` eintragen.

---

### KI-Assistent (ab 1.10.0)

Antwortvorschläge für Gästenachrichten auf Basis einer Wissensdatenbank, die aus euren eigenen Antworten lernt. **Nichts wird ohne Bestätigung an Gäste gesendet.**

- **KI-Sperre (ab 1.14.0):** Option **„KI-Funktionen erlauben“** (Optionen → KI-Assistent). Aus = jeder KI-Aufruf wird abgelehnt – zentral in der Integration, also auch über Aktionen, WebSocket, Push-Buttons und Webhook. Die Karten grauen ✨ Vorschlag und 📚 Wissen erzeugen aus und zeigen „🔒 KI gesperrt“. **Ohne KI weiter nutzbar:** Wissensdatenbank pflegen, Lernen aus gesendeten Antworten, Verlauf importieren, Tagesbriefing, Lücken-Meldung, Nachrichten senden.

- **Ablauf:** Neue Gästenachricht (Webhook) → Entwurf per `ai_task.generate_data` (Anbieter frei wählbar, z. B. Google Gemini) → Push an die gewählten Handys mit **Senden / Bearbeiten / Ignorieren**; erkennt der Assistent eine neue Ankunftszeit, gibt es zusätzlich **„Ankunft HH:MM übernehmen“**.
- **Keine Erfindungen:** Die Anweisung erlaubt nur Fakten aus Wissen, Buchung, Belegung und HA-Status. Unbekanntes wird als `[OFFEN: …]` markiert, als Wissenslücke gemeldet und blockiert das Senden per Push.
- **Wissensdatenbank** (in HA gespeichert, Karte `custom:smoobu-assistant-card`): Einträge Thema + Text, Status aktiv/Vorschlag/aus, **vertraulich** = geht nie an die KI.
- **Lernen:** Jede gesendete Antwort (Karte, Push, direkt in Smoobu) wird mit der Gästenachricht davor gespeichert; neue Vorschläge orientieren sich an den ähnlichsten Beispielen (lokale BM25-Suche). Aktion `smoobu.assistant_import` übernimmt den bisherigen Verlauf, `smoobu.assistant_build_knowledge` schlägt daraus Wissenseinträge vor.
- **Kontext:** Buchung, Belegung davor/danach (früher Check-in / später Check-out), frei wählbare HA-Entitäten (z. B. Heizung, Tür, Außentemperatur) – bei Problemen („kalt“, „kein Wasser“) Push als **dringend** mit Hinweis.
- **Zusatzaufgaben (Optionen):** Tagesbriefing per Push, tägliche Meldung nicht buchbarer Lücken (Mindestaufenthalt) mit Button zum Anpassen.
- **Entitäten/Aktionen:** `sensor.smoobu_assistent_offene_vorschlage`, `smoobu.assistant_suggest` (Anlass: antwort, willkommen, anreise, abreise, bewertung), WebSocket `smoobu/assistant/*`.
- **Stilprofil (ab 1.22.0b1):** Im Assistenten unter **„Profil“** fasst die KI zusammen, wie ihr schreibt und entscheidet (Ton, Länge, wann ja/nein). Per **„Jetzt auswerten“** oder – Schalter **„Stilprofil alle 3 Monate“**, Standard aus – automatisch sonntags um 03:47, frühestens 3 Monate nach dem letzten Lauf und nur mit mindestens 3 neuen eigenen Antworten (sonst übersprungen, keine Kosten). Das Ergebnis ist ein **Vorschlag**; der Assistent nutzt es erst, wenn ihr es übernehmt. Solange ein Vorschlag offen ist, erinnert **„Wartet auf dich“** (Kategorie Nachrichten, für alle mit dem Recht „Antworten und KI-Vorschläge“) daran – mit Vorschau, **„Übernehmen“** und **„Verwerfen“** (ab 1.22.3). Unter „Profil“ stehen der **nächste automatische Lauf** (bzw. warum keiner geplant ist) und die Tokens je Lauf.
- **Datenschutz:** Nur bei erlaubter KI gehen Gästenachrichten und Buchungsdaten an den gewählten KI-Anbieter (vertrauliche Wissenseinträge nie). Was genau, legt die **Datenschutz-Stufe** fest (ab 1.18.0b6, siehe unten).

#### Datenschutz-Stufe für die KI (ab 1.18.0b6)

Option **„Datenschutz-Stufe“** (Optionen → KI-Assistent bzw. Einstellungskarte → KI-Assistent → Datenschutz). Fehlt die Option (bestehende Installation), gilt **Standard**.

| Stufe | Was an die KI geht | Einbuße |
|---|---|---|
| **Standard** (empfohlen) | Gastnamen als Platzhalter (`[GAST_VORNAME]`, `[GAST_NAME]` …), die Integration setzt sie nach der Antwort lokal wieder ein. Adresse, PLZ/Ort, Kennzeichen, Geburtsdatum und Ausweisnummer geschwärzt. Daten relativ („Fr., in 3 Tagen“, im Entwurf als `[ANREISE]` und lokal ersetzt). Namen in Lernbeispielen (über die Buchung des Beispiels), im Verlauf und in Status-Entitäten (laufende und nahe Gäste) ebenfalls ersetzt. | praktisch keine |
| **Streng** | wie Standard, dazu nur 2 Nachrichten Verlauf, ohne Kanal und Bezahlstatus | gering |
| **Maximal** | nur die geschützte Gästenachricht und die Wissensdatenbank – keine Buchungsdaten, kein Verlauf, keine Beispiele, keine Status-Entitäten | hoch: Antworten allgemeiner, Ton nicht mehr eurer, Zeiten und Probleme bleiben `[OFFEN]` |
| **Individuell** | jeder Schalter einzeln, mit Beschreibung der Einbuße | je nach Wahl |

- **Eigene Namen** (Standard: Wörter aus dem Kontonamen) werden nie ersetzt, z. B. eure Signatur.
- **„Was geht an die KI?“** in der Einstellungskarte: „Letzte KI-Anfrage“ zeigt den exakt gesendeten Text (nur im Speicher, nach Neustart leer), „Probelauf nächste Buchung“ baut den Text für die laufende bzw. nächste Buchung, ohne die KI aufzurufen (geht auch bei gesperrter KI). WebSocket `smoobu/assistant/preview`.
- **Grenzen:** Ersetzt werden nur **bekannte** Namen aus den Smoobu-Buchungen. Andere Namen im Freitext (Begleitpersonen, Kinder) und alles, was keinem Muster folgt (z. B. „mein Sohn hat eine Nussallergie“), bleiben stehen. Die Gästenachricht selbst muss die KI lesen, um zu antworten. **Vollständig anonym ist das nicht.** Pseudonymisierte Daten gelten nach DSGVO weiter als personenbezogen; für einen Cloud-Anbieter braucht ihr einen Auftragsverarbeitungsvertrag. Nichts verlässt das Haus nur mit einer lokalen KI (z. B. Ollama als `ai_task`-Entität).

![Datenschutz-Stufe](https://raw.githubusercontent.com/Grunor/ha-Smoobu/main/docs/screenshots/einstellungen_datenschutz.png)
![Probelauf: was an die KI ginge](https://raw.githubusercontent.com/Grunor/ha-Smoobu/main/docs/screenshots/datenschutz_probelauf.png)

---

### Lexware Office (ab 1.20.0)

Optionales Modul für die [Lexware Office Public API](https://developers.lexware.io/docs/) (laut Lexware ab Tarif **XL**). Einschalten unter Einstellungen → Reiter **„Lexware“** (oder Options-Dialog, letzter Schritt) mit dem API-Key aus Lexware (Erweiterungen → Public API). Ohne XL lässt sich alles im **Testmodus** mit Beispielartikeln ausprobieren – dabei wird nichts gesendet.

- **Positionen:** je Kanalgruppe (Direkt/Portal) eine Liste von Regelzeilen. Jede Zeile = ein Lexware-Artikel (Bezeichnung, Einheit, Steuersatz aus Lexware) mit Menge (pauschal, je Nacht, je Person/Zusatzperson, je Kind, je Hund mit Obergrenze …), optionaler Bedingung (z. B. nur bis 14 Nächte) und Preis aus dem Artikel oder **Rest aus dem Buchungspreis** – so stimmt die Summe immer mit Smoobu. „Vorlage übernehmen“ legt eine typische Ferienwohnungs-Rechnung an. Platzhalter `[Portal]`, `[n]`, `[Nächte]`, `[Fällig]`, `[Betrag]`, `[Anzahlung]` ersetzt die Integration.
- **Rechnung:** Button „Rechnungsentwurf erstellen“ in den Buchungsdetails → Vorschau (Mengen, Preise, Hunde, Gesamtrabatt, Firma, Kontakt) → Lexware bekommt einen **Entwurf**; finalisiert wird in Lexware. Rechnungsdatum = heute, **fällig am Anreisetag** (so zeigt Lexware die Rechnung bis zur Anreise als offen, nicht als überfällig). Privatgäste brutto, Firmen netto (einstellbar); bei Firmen wird der Gast Ansprechpartner.
- **Positionen anpassen (ab 1.23.0b3):** In der Vorschau entfernt **✕** eine Position. Unter der Liste einen Lexware-Artikel wählen und **„＋ Position“** tippen – Menge und Preis danach in der Zeile ändern. Standard: die Position ist **im Buchungspreis enthalten** (der Rest-Posten, z. B. Übernachtung, wird kleiner, die Summe bleibt der Smoobu-Preis). Mit Häkchen **„zusätzlich zum Buchungspreis“** erhöht sie den Rechnungsbetrag (Beispiel: Endreinigung Langzeit 30 € nachträglich berechnen). Nur für den Entwurf – die Regeln in den Einstellungen bleiben unverändert.
- **Kontakt:** Suche über den Namen (bei Firmen Firmenname), nur exakte Treffer; mehrere Treffer → Auswahl in der Vorschau; sonst neuer Kunde.
- **Zahlungen:** Abgleich per Webhook (öffentliche HTTPS-URL, z. B. Nabu Casa) und stündlich. Soll-Anzahlung = Anzahlung aus Smoobu, sonst 50 % (einstellbar). Hinweise in „Wartet auf dich“ und Push „Rechnungen & Zahlungen“: Anzahlung nach n Tagen nicht da (Storno möglich – die Integration storniert nie selbst), Rest am Anreisetag offen, Entwurf nicht finalisiert, Rechnung fehlt.
- **Bedeutung „bezahlt“** (auch ohne Lexware): je Kanalgruppe „Zahlung erhalten“ oder „Rechnung gestellt“ von Hand – mit Lexware automatisch „Zahlung laut Lexware“ bzw. „Rechnung gestellt laut Lexware“ (nur Lexware → Smoobu).
- **Recht:** „Rechnungen erstellen (Lexware)“; den Zahlungsstand sieht, wer „Finanzen“ sehen darf.
- **Rechnungen aus Lexware (ab 1.22.0b1):** Rechnungen, die ihr direkt in Lexware schreibt, ordnet die Integration selbst der Buchung zu (Kontaktname = Gastname, Rechnungsdatum passt zum Aufenthalt, bei mehreren der mit dem Smoobu-Betrag) und verfolgt ihren Stand wie bei eigenen Entwürfen. Ist die Zuordnung nicht eindeutig (z. B. Firmenrechnung), in den Buchungsdetails **„Rechnung aus Lexware zuordnen“**.
- **Anschrift (ab 1.22.0b1):** kommt aus dem Gast-Datensatz in Smoobu (die Buchung selbst enthält keine). Fehlt sie, in den Buchungsdetails beim Gast eintragen – sie wird in Home Assistant gespeichert (Smoobu lässt das Ändern über die Schnittstelle nicht zu). Kontakte, die nur ein Land als Rechnungsadresse haben, werden vervollständigt; vorhandene Anschriften in Lexware werden nie überschrieben.
  **Adresssuche** (ab 1.22.0b1): PLZ und Ort werden beim Tippen ergänzt (offline); Straßen nur mit dem Schalter **„Online-Adresssuche“** (OpenStreetMap, Standard aus).
- **Firmenrechnungen (ab 1.22.0b2):** Lautet die Rechnung auf eine Firma statt auf den Gast, findet die Integration sie nicht selbst. Einmal je Firma in den Buchungsdetails **„Rechnung aus Lexware zuordnen“** – danach erkennt sie den Lexware-Kontakt wieder, auch für Stammgäste.
- **Mehrere Belege je Buchung (ab 1.22.0b5):** Abschlags- und Schlussrechnung, weitere Rechnungen (z. B. Zusatzleistungen) und Gutschriften werden der Buchung zugeordnet und zusammengerechnet. Weicht die Summe vom Smoobu-Preis ab, erscheint eine Aufgabe in **„Wartet auf dich“**. Stornos mit Gutschrift zählen nicht als Abweichung.
- **Preis ändern (ab 1.22.0b1):** In den Buchungsdetails ✎ neben dem Preis – nur bei Direktbuchungen (Portalpreise würde das Portal wieder überschreiben).

- **Statistiken (ab 1.22.0b3):** in Finanzen unter der Kanaltabelle – offene Posten, Zahlungsmoral, Abgleich Smoobu ↔ Lexware (Buchungen ohne Rechnung, Rechnungen ohne Buchung, Betrag ≠ Smoobu-Preis), Einnahmen je Monat, Rechnungspositionen, Stornos/Gutschriften und Umsatzsteuer laut Lexware.
- **Rechnungen ohne Buchung in „Wartet auf dich“ (Beta, ab 1.24.0):** Einmal am Tag gleicht die Integration das laufende Jahr ab. Gibt es Lexware-Rechnungen ohne zugeordnete Buchung (z. B. Firmenrechnungen), erscheint unter **Rechnungen** eine Sammel-Aufgabe mit der Anzahl (Recht Finanzen). Die Liste steht in Finanzen → Lexware-Statistik → Abgleich; zuordnen in den Buchungsdetails der passenden Buchung mit **„Rechnung aus Lexware zuordnen“**. Die Aufgabe lässt sich abhaken und kommt erst wieder, wenn sich die Anzahl ändert. Keine eigene Einstellung – an, sobald Lexware an ist.

#### Einrichtung Schritt für Schritt
1. **API-Key:** in Lexware unter Erweiterungen → Public API erzeugen (Tarif XL), in den Einstellungen eintragen, Modul einschalten (Allgemein & Abruf → Module).
2. **Artikel in Lexware anlegen** (Artikel → Neuer Artikel, Typ Dienstleistung; Steuersätze mit eurer Steuerberatung klären):
   - **Übernachtung** – Einheit „Nacht“. Der Preis ist egal, wenn die Zeile „Rest aus Smoobu-Preis“ bekommt.
   - **Endreinigung** – Einheit „Pauschal“ (ggf. Kurz- und Langzeit getrennt, per Bedingung „bis/ab n Nächte“).
   - Optional: **Aufpreis Zusatzperson** (je Nacht), **Kind**, **Sonderreinigung Hund**, **Ladestrom Wallbox** (kWh).
   - Für **Portal-Buchungen** eine Pauschale, z. B. „Übernachtung [n] Person(en) über [Portal]“ – Platzhalter im Artikelnamen werden ersetzt.
3. **„Verbindung testen & Artikel laden“.**
4. **Positionen zuordnen:** „Vorlage übernehmen“, je Zeile den Artikel wählen. **Preis je Zeile:** „Artikelpreis“ nimmt immer den Preis aus Lexware, egal was die Buchung in Smoobu kostet. „Rest aus Smoobu-Preis“ nimmt den Buchungspreis minus alle anderen Zeilen – Beispiel: Smoobu 131 € für 2 Nächte, Endreinigung 15 € → Übernachtung 2 × 58 €. Genau eine Zeile (meist die Übernachtung) sollte „Rest“ sein, sonst kann die Summe von Smoobu abweichen; die Vorschau zeigt die Abweichung rot.
5. **„Bedeutung bezahlt“** auf „… laut Lexware (automatisch)“ stellen – dann kommt der Haken in Smoobu aus Lexware. **„Zahlung laut Lexware“** setzt den Haken erst, wenn Lexware die Rechnung als bezahlt führt (empfohlen, wenn ihr Zahlungen in Lexware abgleicht). **„Rechnung gestellt laut Lexware“** setzt ihn schon beim Finalisieren (z. B. wenn ein Portal kassiert).
6. **Bestehende Rechnungen:** Die Integration ordnet Rechnungen ab dem Einschalten zu; ältere Buchungen werden nachträglich zugeordnet, Firmenrechnungen einmal von Hand (siehe oben).

![Lexware: Rechnung in den Buchungsdetails](https://raw.githubusercontent.com/Grunor/ha-Smoobu/main/docs/screenshots/lexware_rechnung.png) ![Lexware: Vorschau](https://raw.githubusercontent.com/Grunor/ha-Smoobu/main/docs/screenshots/lexware_vorschau.png)

![Rechnungsentwurf – Positionen hinzufügen/entfernen](https://raw.githubusercontent.com/Grunor/ha-Smoobu/main/docs/screenshots/lexware_positionen.png)


### Foto-Dokumentation Reinigung (ab 1.22.0)

Einstellungen → Reinigung & Zugang → Foto-Dokumentation. Beide Teile sind einzeln einschaltbar (Standard aus).

- **Auffälligkeiten:** Im Reinigungsboard über 📸 Schaden, starke Verschmutzung, Fehlendes/Diebstahl, Defekt oder Sonstiges mit Fotos und Text melden. Verwaltung/Betrieb bekommen einen Push und geben in „Wartet auf dich“ frei oder verwerfen. Freigegeben → interne Notiz an der Buchung in Smoobu (für den Gast unsichtbar, ohne Fotos) und Vermerk beim Gast in der Integration, der bei künftigen Buchungen in den Buchungsdetails erscheint. (Smoobu-Gäste lassen sich per API nicht ändern, deshalb lokal.)
- **Reinigung dokumentieren:** Prüfpunkte je Wohnung (z. B. „Bad komplett“), optional mit Referenzfoto „so soll es aussehen“; je Wohnung wählbar, ob die Prüfpunkte Pflicht vor „Erledigt“ sind.
- **Checkliste ohne Fotos (ab 1.23.0b1):** Beim Prüfpunkt das Häkchen **📷** ausschalten (Standard an = mit Foto). Solche Punkte (z. B. „Fenster zu“, „Heizung auf 17 °C“) hakt die Reinigungskraft im 📸-Dialog nur ab. Mit „Prüfpunkte Pflicht vor ‚Erledigt‘“ müssen auch sie abgehakt sein.
- **Verbrauchsmaterial leer (Beta, ab 1.23.0b1):** Schalter **„Verbrauchsmaterial leer melden“** (Standard aus), darunter die Liste **„Materialien“** (ein Eintrag je Zeile, vorbelegt mit Toilettenpapier, Spülmittel, Müllbeutel, Kaffee, Seife, Spülmaschinentabs; höchstens 30). Die Reinigungskraft wählt im 📸-Dialog z. B. „Kaffee“ und tippt **„Leer melden“** → in „Wartet auf dich“ (Kategorie Reinigung) erscheint „🧻 Kaffee ist leer“ für alle mit dem Recht „Reinigung zuweisen“; **„Nachgefüllt“** schließt die Aufgabe. Je Material und Wohnung gibt es höchstens eine offene Aufgabe; erledigte werden nach 30 Tagen gelöscht. Voraussetzung: Modul Reinigung. Funktioniert auch ohne die beiden Foto-Schalter.
- **Fotos** werden am Handy verkleinert und nur in Home Assistant gespeichert (`/config/smoobu_fotos/`). Sehen dürfen sie, wer Reinigungen zuweisen darf, und die Person, die sie gemacht hat. Aufbewahrung einstellbar (Standard: Auffälligkeiten 12 Monate nach Abschluss, Reinigungsfotos 30 Tage). Verworfene Meldungen (z. B. ein Test) lassen sich in den Buchungsdetails sofort **„Endgültig löschen“** (Recht „Einstellungen“, ab 1.22.2).
- **KI (optional, Standard aus):** kurze Einschätzung zu gemeldeten Auffälligkeiten; Vergleich der Reinigungsfotos mit dem Referenzfoto, Abweichungen als Aufgabe. Die Fotos gehen dafür an euren KI-Anbieter.

![Foto-Dokumentation – Prüfpunkte, Checkliste, Verbrauchsmaterial](https://raw.githubusercontent.com/Grunor/ha-Smoobu/main/docs/screenshots/fotodoku_dialog.png) ![Foto-Dokumentation – Freigabe](https://raw.githubusercontent.com/Grunor/ha-Smoobu/main/docs/screenshots/fotodoku_freigabe.png)


### Jahresbericht für die Steuer (Beta, ab 1.23.0b1)

Seite **Finanzen** → Knopf **„🧾 Jahresbericht <Jahr>“** oben rechts. Das Jahr kommt aus dem gewählten Zeitraum (z. B. Filter „Jahr“ auf 2026 stellen). Es wird sofort eine CSV-Datei heruntergeladen (Excel-tauglich, Semikolon, deutsche Dezimalzeichen) – nichts einzuschalten, nichts wird gespeichert oder verschickt.

- **Inhalt:** je Monat und je Kanal belegte Nächte, Anreisen, Umsatz brutto, Provision + Gebühren, Erlös, Kurtaxe, Stornierungen mit Preis; **Umsatzsteuer** nur, wenn unter Umsatzsteuer die Regelbesteuerung eingestellt ist, **variable Kosten** nur mit Modul Kosten. Darunter eine Summenzeile.
- **Zuordnung:** wie in Finanzen je Nacht auf den Monat (ein Aufenthalt vom 30.12. bis 03.01. zählt zur Hälfte in jedes Jahr), Stornierungen mit Preis im Monat der geplanten Anreise. Keine Gastnamen.
- **Recht:** „Finanzen, Statistik und Preise sehen“. Mit „Alle Wohnungen“ in der Kopfleiste enthält der Bericht alle Wohnungen.
- **Hinweis:** Grundlage sind die Smoobu-Buchungen, nicht der Zahlungseingang – der Bericht ersetzt keine Buchhaltung (z. B. Lexware), hilft aber beim Abgleich.

![Finanzen – Jahresbericht](https://raw.githubusercontent.com/Grunor/ha-Smoobu/main/docs/screenshots/finanzen_jahresbericht.png)


### Kleine Erweiterungen 1.23.0b2 – Einrichtung

- **Erinnerung Airbnb (Beta, ab 1.24.0b2):** gleicher Ort, Schalter **„Erinnerung Airbnb“** (Standard aus). Je Aufenthalt über Airbnb ab der Anreise unter **Rechnungen**: „Airbnb-Gebührenrechnung herunterladen“ (Rechnung über die Servicegebühr, z. B. für die Buchhaltung) – mit **„Erledigt“** abhaken.
- **Erinnerung FeWo-direkt (Beta):** Einstellungen → Allgemein & Abruf → Aufgaben-Board → Schalter **„Erinnerung FeWo-direkt“** (Standard aus). Für jeden Aufenthalt über FeWo-direkt/Vrbo/HomeAway erscheinen ab der Anreise in „Wartet auf dich“ unter **Rechnungen** zwei Aufgaben: „Gebührenrechnung herunterladen“ und „Zahlungsanforderung im Portal prüfen“ – je mit **„Erledigt“** abhaken (gilt für alle Benutzer). Voraussetzung: Recht „Finanzen, Statistik und Preise sehen“.
- **Rechnungs-Aufgaben nur mit Finanzrecht:** Die Kategorie **Rechnungen** in „Wartet auf dich“ (z. B. „Nicht als erhalten markiert“, Lexware-Hinweise, offene Zahlungen) sehen nur noch Benutzer mit dem Recht „Finanzen, Statistik und Preise sehen“ – Reinigungskräfte nicht mehr. Nichts einzustellen.
- **Beobachtungszeit nach Preisänderung:** Einstellungen → Preise & Kanäle → Last-Minute → **„Beobachtungszeit nach Preisänderung“** (Standard **7 Tage**, 0 = aus). Nach einer übernommenen Empfehlung (oder Last-Minute-Preis) gibt es für die geänderten Tage so lange keine neue Empfehlung; der Monat zeigt „halten – Beobachtungszeit bis …“. Rückgängig gemachte Änderungen zählen nicht. Hinweis: Last-Minute schaut bereits auf ein gleitendes Fenster der nächsten Tage („Last-Minute-Fenster“), die Monatsbewertung auf den ganzen Monat.
- **Buchung ohne Ankunftszeit:** Im Kalender „＋“ → Buchung das Feld „Ankunftszeit (optional)“ einfach leer lassen. Verlangt euer Smoobu-Konto eine Zeit, trägt die Integration die **Standard-Check-in-Zeit** (Einstellungen → Allgemein & Abruf) ein und schreibt in die Notiz „Ankunftszeit noch offen (eingetragen: 16:00)“. Die echte Zeit später in den Buchungsdetails ändern.
- **Lexware – E-Mail ergänzen:** Beim Erstellen eines Rechnungsentwurfs für einen bestehenden **Gast**kontakt wird die E-Mail aus Smoobu ergänzt, wenn sie dort noch fehlt – als **zusätzliche** Adresse in einer freien Kategorie (privat, sonstige, geschäftlich, Büro); vorhandene E-Mails bleiben. Zwei Adressen in einer Kategorie vermeidet die Integration, weil Lexware solche Kontakte per Schnittstelle sperrt. Firmenkontakte werden nicht geändert. Nichts einzustellen.
- **Gästemappe – Anrede:** Bei genau **einer** Person spricht die Mappe den Gast mit „du/dein“ an, sonst mit „ihr/euer“ (nur die festen Texte der Integration; eure eigenen Texte bleiben, wie ihr sie schreibt).
- **Gästemappe – „Bevor ihr geht“ zum Abhaken:** Die Abreise-Checkliste (Editor → Abreise → Checkliste, ein Punkt je Zeile) kann der Gast jetzt antippen und abhaken. Gespeichert wird nur auf seinem Handy, nichts geht an euch.
- **Gästemappe – Ausflüge:** Ist beim Ort ein Link zu einer **Homepage** eingetragen, erscheint „Webseite“ und zusätzlich „Karte“ (aus Adresse bzw. Name). Karten-Links (Google Maps, Apple, OSM, komoot …) bleiben „Karte“.
- **Gästemappe – Bewertung & Social Media:** Editor → **„Bewertung & Social Media“**: Bewertungs-Link (z. B. Google Unternehmensprofil → „Nach Rezensionen fragen“ → Link kopieren), Instagram, Facebook, Webseite – alle optional, nur `https://`. Die Links erscheinen als Buttons unter **Kontakt**; der Bewertungs-Link zusätzlich ab dem Abreisetag als „⭐ Jetzt bewerten“ im Abschnitt Abreise.

![Wartet auf dich – Erinnerungen Airbnb und FeWo-direkt](https://raw.githubusercontent.com/Grunor/ha-Smoobu/main/docs/screenshots/wartet_rechnungen.png)


### Automatische Nachrichten (Beta, ab 1.24.0b1)

Einstellungen → Reiter **„KI-Assistent“** → **„✉️ Automatische Nachrichten“**: Hauptschalter (Standard **aus**), darunter Regeln. Ergänzt die Automatik von Smoobu. Ohne KI und ohne Kosten – außer ihr schaltet unten die KI-Übersetzung zu. **Voraussetzung:** Der Smoobu-API-Schlüssel der Integration darf Nachrichten senden (wie beim Antworten im Assistenten); für `{gaestemappe}` muss die Gästemappe eingeschaltet sein.

- **Regel anlegen:** Vorlage wählen (**Buchungsbestätigung mit Gästemappe**, **Zahlungserinnerung**, **Danke nach der Abreise**) oder „Leere Regel“. Je Regel: Name, **Auslöser** (Neue Buchung, Stornierung, Zahlung offen X Tage nach Buchung, X Tage vor Anreise, Anreisetag, Abreisetag, X Tage nach Abreise), **Tage** und **Uhrzeit** (bei Terminauslösern), Filter **Kanalgruppe** (alle/Direkt/Portale), **Kanäle** (leer = alle), **Hund** (egal/nur mit/nur ohne), **Sprache** (alle/nur Deutsch/nur nicht Deutsch), **Text** und optional ein englischer Text für Gäste, die nicht Deutsch sprechen.
- **Platzhalter:** `{vorname}` `{nachname}` `{name}` `{portal}` `{wohnung}` `{anreise}` `{abreise}` `{naechte}` `{personen}` `{erwachsene}` `{kinder}` `{hund}` `{preis}` `{offen}` `{gaestemappe}` (persönlicher Link zur Gästemappe, wenn sie eingeschaltet ist – die Gästemappe wird dann nicht zusätzlich automatisch geschickt), `{tuercode}` (Türcode der Buchung). Regeln mit `{gaestemappe}` oder `{tuercode}` kann nur ein Admin ändern.
- **👁 Vorschau** zeigt den Text für die nächste passende Buchung (ohne zu senden), sonst ein Beispiel.
- **📲 Probe an mich (ab 1.24.0):** schickt genau diesen Text als Push an die Empfänger der Push-Art **„Gästenachricht“** (Einstellungen → Benachrichtigungen) – **nie an den Gast**, nichts wird als gesendet vermerkt. Ohne eingestellte Empfänger erscheint ein Hinweis. Recht: Einstellungen.
- **Was passiert:** Alle 10 Minuten prüft die Integration fällige Nachrichten und sendet sie **direkt** über Smoobu an den Gast – je Regel und Buchung **höchstens einmal**, nur Fälligkeiten **ab Aktivierung** der Regel und höchstens 2 Tage alt (nichts rückwirkend an alte Buchungen).
- **Ein Auge darauf:** Steht derselbe Text schon im Smoobu-Verlauf (z. B. von Smoobus eigener Automatik), wird nicht doppelt gesendet (Protokoll: „vorhanden“). Schlägt das Senden fehl, versucht die Integration es weiter (2 Tage), meldet es im Sensor „Warnungen“ und als Aufgabe **„Automatische Nachricht nicht gesendet“** in „Wartet auf dich“ (Nachrichten).
- **Beispiel:** Auslöser „X Tage vor Anreise“, 3 Tage, 10:00, nur Direktbuchungen, Text „Hallo {vorname}, in drei Tagen geht's los – alle Infos: {gaestemappe}“.
- **Andere Sprachen per KI (Schalter, Standard aus, ab 1.24.0b2):** unter den Regeln. Für Gäste, die weder Deutsch noch Englisch sprechen, übersetzt die KI die **Vorlage** (nur Text mit Platzhaltern, keine Gastdaten) einmal je Sprache und speichert sie; etwa 300–800 Tokens je Übersetzung. Aus: englischer Text, sonst deutscher. Voraussetzung: KI im Reiter „KI-Assistent“ eingerichtet.
- **Gästemappe aus:** Enthält eine Regel `{gaestemappe}`, die Gästemappe ist aber ausgeschaltet, wird die Nachricht **nicht** gesendet (kein leerer Link) – Hinweis in der Vorschau und Aufgabe in „Wartet auf dich“.
- **Tipp:** Gleiche Nachrichten nicht in Smoobu **und** hier einrichten; später können die Smoobu-Regeln nach und nach hierher umziehen.

![Automatische Nachrichten – Regeln und Vorschau](https://raw.githubusercontent.com/Grunor/ha-Smoobu/main/docs/screenshots/automatische_nachrichten.png) ![Wartet auf dich – Fehlversand und Stilprofil](https://raw.githubusercontent.com/Grunor/ha-Smoobu/main/docs/screenshots/wartet_nachrichten.png)


### Auslastungsoptimierer (Beta, ab 1.22.0)

Für mehrere **gleichwertige** Unterkünfte (gleicher Preis, gleiche Größe und Ausstattung). Einstellungen → Allgemein & Abruf → Auslastungsoptimierer: Gruppen bilden, Ziel und Modus wählen.

- **Ziel „Lücken vermeiden“:** verschiebt Direktbuchungen so, dass keine unverkäuflichen Nächte zwischen zwei Buchungen bleiben (kürzer als „Lücke unverkäuflich unter“, meist der Mindestaufenthalt).
- **Ziel „Verdichten“:** füllt die gewählte Unterkunft zuerst, die anderen bleiben möglichst lange frei (lange Aufenthalte, Last-Minute, Eigennutzung, weniger Heizen/Reinigen). Kurze Lücken nimmt es nur bis „Lücke als Kompromiss bis“ (Standard 1 Nacht) in Kauf.
- **Wochentage berücksichtigen** (zuschaltbar): eine freie Nacht zählt nach eurer Belegung je Wochentag der letzten 12 Monate – eine Lücke am schwach gebuchten Dienstag wiegt weniger als am Samstag.
- **Regeln:** gleicher Zeitraum, gleicher Preis, nur Direktbuchungen (Portalbuchungen lassen sich per API nicht verschieben), nie innerhalb von „Nicht umbuchen ab … Tagen vor Anreise“. Smoobu dokumentiert das Ändern der Unterkunft nicht – die Integration liest nach und meldet, wenn Smoobu nicht übernimmt.
- **Modus:** „Vorschläge“ in „Wartet auf dich“ (Umbuchen/Ignorieren) oder „Automatisch“ (täglich und nach neuen Buchungen, jede Umbuchung als Push). Optional Nachricht an den Gast.
- **KI prüft die Regeln** (optional, Standard aus; jeden Monat oder alle 3 Monate, oder „Jetzt prüfen“): Die KI greift nicht ein. Sie bekommt nur Zahlen (Belegung je Wochentag, Aufenthaltslängen, Vorlauf, Lücken nach Länge – keine Gastdaten) und legt Regel-Vorschläge und Hinweise in „Wartet auf dich“. Geändert wird nur, was ihr dort übernehmt. Unter dem Schalter stehen der nächste automatische Lauf und die letzte Prüfung (ab 1.22.0b7).
- Umbuchen von Hand (Zeitraum/Unterkunft) weiter in den Buchungsdetails.

### Gästemappe (ab 1.21.0)

> Einschalten unter Einstellungen → Reiter **„Gäste“** → Gästemappe. Voraussetzung: Home Assistant ist **von außen erreichbar** (externe URL, z. B. Nabu Casa) – die Seite liefert HA selbst aus, ohne Anmeldung, nur mit dem persönlichen Link.

- **Link je Buchung** (32 Zeichen Zufall), gültig ab Buchung bis 7 Tage nach Abreise; automatisch per Smoobu-Nachricht X Tage vor Anreise (Standard 0 = aus) oder Platzhalter `{{ gaestemappe }}` in eigenen Antworten. **Nur Admins** können den Versand einschalten und in den Buchungsdetails einen Link erzeugen. Gespeichert wird nur ein Hash: Der Link ist einmal sichtbar, danach hilft nur ein neuer; bereits verschickte Links bleiben gültig.
- **Türcode und WLAN** stehen bewusst nicht auf der Seite, weil sie ohne Anmeldung erreichbar ist. Per Smoobu-Nachricht senden: automatische Nachricht mit `{tuercode}` (Regel „X Tage vor Anreise“) und dem WLAN-Zugang im Text, oder `{{ turcode }}` in einer Antwort.
- **Inhalte je Wohnung** im Editor: Farbe, Titelbild, Begrüßung, Bereiche ein/aus und Reihenfolge, Anreise mit Fotos, Wetter-Entität, Anleitungen, Hausregeln, Umgebung nach Kategorien, eigene Bereiche, Häufige Fragen, Extras, PayPal.me-Name, Direktbuchungs-Link, Kontakt/Notfall. **Testansicht** je Wohnung mit Beispielgast und wählbarer Phase.
- **Phasen:** vor der Anreise (Countdown, Anreise), während des Aufenthalts (Rückmeldungen, Anleitungen), am Abreisetag (Checkliste, „Wir sind abgereist“, Bezahlen, Wiederkommen).
- **Was beim Gast-Tipp passiert:** Rückmeldungen und Anfragen kommen als **interne Nachricht** in den Smoobu-Verlauf (für den Gast unsichtbar) und als Push; Fotos nur in HA. „Wir sind abgereist“ setzt die Abreisezeit in Smoobu und informiert euch und die Reinigung. Nichts wird automatisch gebucht.
- **Sprache:** Deutsch/Englisch aus euren Texten, jede andere Buchungssprache übersetzt eure KI (einmal, gespeichert).
- **Eigene Domain (ab 1.22.0b1):** Unter „Eigene Adresse“ z. B. `https://gaeste.meine-ferienwohnung.de` eintragen – alle Links zeigen dann diese Adresse statt der Home-Assistant-URL. Die Domain muss auf Home Assistant zeigen:
  - **Mit Nabu Casa (Home Assistant Cloud):** Einstellungen → Home Assistant Cloud → Fernzugriff → **Eigene Domain** hinzufügen. HA nennt die DNS-Einträge (ein `CNAME` und ein `TXT`); diese beim Domain-Anbieter anlegen (z. B. Hetzner: DNS-Konsole → Zone → Eintrag hinzufügen). Nach der Prüfung ist Home Assistant auch unter der Domain erreichbar (Anmeldung bleibt geschützt).
  - **Mit eigenem Reverse-Proxy:** nur den Pfad `/api/smoobu/mappe/` an Home Assistant weiterleiten.
  - Hinweis: Mit der Nabu-Casa-Domain ist das ganze Home Assistant (Anmeldeseite) unter der Domain erreichbar, nur die Adresse ist eine andere. Wer nur die Gästemappe freigeben will, nimmt den Reverse-Proxy.

![Gästemappe vor der Anreise](https://raw.githubusercontent.com/Grunor/ha-Smoobu/main/docs/screenshots/gaestemappe_vor.png) ![Gästemappe während des Aufenthalts](https://raw.githubusercontent.com/Grunor/ha-Smoobu/main/docs/screenshots/gaestemappe_aufenthalt.png) ![Gästemappe am Abreisetag](https://raw.githubusercontent.com/Grunor/ha-Smoobu/main/docs/screenshots/gaestemappe_abreise.png)
![Editor der Gästemappe](https://raw.githubusercontent.com/Grunor/ha-Smoobu/main/docs/screenshots/einstellungen_gaestemappe.png)

### Events

Jedes Webhook-Ereignis wird als Event **`smoobu_event`** auf den Home-Assistant-Eventbus gelegt.

| Feld | Inhalt |
|---|---|
| `action` | `newReservation`, `updateReservation`, `cancelReservation`, `deleteReservation`, `newMessage`, `onlineCheckInUpdate`, `updateRates` |
| `reservation_id` | Buchungs-ID (bei `newMessage` die ID der zugehörigen Buchung) |
| `apartment_id`, `apartment` | Wohnung |
| `guest_name` | Gastname |
| `arrival`, `departure` | Anreise- und Abreisedatum |
| `channel` | Buchungskanal |
| `data` | Nutzdaten von Smoobu, Notiz ohne Türcode-Zeile. Enthält bei Buchungen auch Kontaktdaten des Gastes |
| `config_entry_id` | Smoobu-Konto in Home Assistant |

Nach jedem Ereignis (außer `updateRates`) aktualisiert die Integration sofort alle Entitäten.

**Gästemappe (ab 1.21.0):** `smoobu_gast_abgereist` (`buchung_id`, `wohnung_id`, `zeit`), `smoobu_gast_rueckmeldung` (`buchung_id`, `wohnung_id`, `art`, `text`, `kommentar`) – z. B. um bei „abgereist“ die Heizung abzusenken.

---

### Beispiele

#### Push bei neuer Buchung

```yaml
# Zweck: Sofortige Push-Benachrichtigung, sobald Smoobu eine neue Buchung meldet.
# Auslöser ist das Webhook-Event der Smoobu-Integration (Echtzeit, kein Polling).
alias: fewo_buchung_neu_push
description: "Changelog:\nV1.0: Push bei neuer Smoobu-Buchung"
mode: queued  # mehrere Buchungen kurz hintereinander nacheinander abarbeiten
triggers:
  - alias: "Auslöser: Smoobu meldet neue Buchung"
    trigger: event
    event_type: smoobu_event
    event_data:
      action: newReservation
actions:
  - alias: "Aktion: Push mit Gast, Zeitraum und Kanal"
    action: notify.mobile_app_dein_handy
    data:
      title: "Neue Buchung"
      message: >-
        {{ trigger.event.data.guest_name }}:
        {{ trigger.event.data.arrival }} – {{ trigger.event.data.departure }}
        ({{ trigger.event.data.channel }})
      data:
        tag: smoobu_buchung  # neue Meldung ersetzt die vorherige am Handy
```

#### Push bei Stornierung

```yaml
# Zweck: Hinweis bei Stornierung, z. B. um geplantes Vorheizen zu prüfen.
alias: fewo_buchung_storno_push
description: "Changelog:\nV1.0: Push bei Smoobu-Stornierung"
mode: queued
triggers:
  - alias: "Auslöser: Smoobu meldet Stornierung"
    trigger: event
    event_type: smoobu_event
    event_data:
      action: cancelReservation
actions:
  - alias: "Aktion: Push mit Gast und Zeitraum"
    action: notify.mobile_app_dein_handy
    data:
      title: "Buchung storniert"
      message: >-
        {{ trigger.event.data.guest_name }}
        ({{ trigger.event.data.arrival }} – {{ trigger.event.data.departure }})
```

#### Willkommensnachricht am Anreisetag

```yaml
# Zweck: Am Anreisetag um 10:00 eine persönliche Nachricht an den Gast senden.
# Buchungs-ID und Vorname kommen aus den Attributen des Binärsensors „Anreise heute“.
alias: fewo_gast_willkommen_nachricht
description: "Changelog:\nV1.0: Willkommensnachricht am Anreisetag"
mode: single
triggers:
  - alias: "Auslöser: täglich 10:00"
    trigger: time
    at: "10:00:00"
conditions:
  - alias: "Prüfung: Reist heute ein Gast an?"
    condition: state
    entity_id: binary_sensor.smoobu_ferienwohnung_anreise_heute
    state: "on"
actions:
  - alias: "Aktion: Nachricht über Smoobu an den Gast senden"
    action: smoobu.send_message
    data:
      reservation_id: "{{ state_attr('binary_sensor.smoobu_ferienwohnung_anreise_heute', 'buchungs_id') }}"
      subject: "Willkommen"
      message: >-
        Hallo {{ state_attr('binary_sensor.smoobu_ferienwohnung_anreise_heute', 'vorname') }},
        wir freuen uns auf euch! Die Wohnung ist ab 16 Uhr bereit.
```

#### Buchungen eines Monats in einem Skript abfragen

```yaml
# Zweck: Alle Anreisen im Dezember abrufen und die Anzahl melden.
# get_reservations liefert Antwortdaten → in response_variable ablegen.
alias: skript_smoobu_buchungen_dezember
sequence:
  - alias: "Aktion: Buchungen mit Anreise im Dezember abrufen"
    action: smoobu.get_reservations
    data:
      arrival_from: "2026-12-01"
      arrival_to: "2026-12-31"
    response_variable: ergebnis
  - alias: "Aktion: Anzahl per Push melden"
    action: notify.mobile_app_dein_handy
    data:
      message: "Dezember: {{ ergebnis.count }} Buchungen"
```

#### Gästewechsel als Reinigungs-Erinnerung

```yaml
# Zweck: Am Morgen eines Wechseltags an die Reinigung zwischen Check-out und Check-in erinnern.
alias: fewo_reinigung_gaestewechsel_erinnerung
description: "Changelog:\nV1.0: Erinnerung bei Gästewechsel"
mode: single
triggers:
  - alias: "Auslöser: täglich 08:00"
    trigger: time
    at: "08:00:00"
conditions:
  - alias: "Prüfung: Ist heute Gästewechsel?"
    condition: state
    entity_id: binary_sensor.smoobu_ferienwohnung_gastewechsel_heute
    state: "on"
actions:
  - alias: "Aktion: Push an die Reinigung"
    action: notify.mobile_app_dein_handy
    data:
      title: "Gästewechsel heute"
      message: "Reinigung zwischen 11 und 16 Uhr einplanen."
```

---

### Webhook

Die Integration richtet den Webhook beim Start selbst ein:

1. Sie registriert einen Home-Assistant-Webhook mit zufälliger ID (nur `POST`).
2. Ist Home Assistant Cloud aktiv, erzeugt sie einen **Nabu Casa Cloudhook**. Sonst verwendet sie die **externe HTTPS-URL** von Home Assistant.
3. Sie trägt die URL über die Smoobu-API (`/api/users/webhooks`) ein. Eine bereits eingetragene gleiche URL wird erkannt und nicht doppelt angelegt.

**Wenn die automatische Registrierung nicht klappt,** erscheint eine Benachrichtigung in Home Assistant mit der URL. Diese in Smoobu unter **Einstellungen → API** als Webhook-URL eintragen. Die URL steht auch im Attribut `url` von `sensor.smoobu_webhook`.

Wird der Webhook in den Optionen abgeschaltet oder die Integration gelöscht, entfernt sie die Registrierung bei Smoobu und den Cloudhook wieder.

---

### Datenschutz und Sicherheit

- API-Schlüssel und Secret liegen im Config-Entry von Home Assistant, nicht in YAML-Dateien.
- Gästedaten (Name, Notizen) stehen in Entitäts-Attributen und damit auch in der **Historie** von Home Assistant. Wer das nicht möchte, schließt die betroffenen Entitäten im Recorder aus. E-Mail und Telefon stehen seit 2.0.0 nicht mehr in Entitäten oder Attributen.
- **Türcodes (seit 2.0):** Codes sehen nur Admins; Sensoren dafür gibt es nicht mehr. In Nachrichtentexten steht für alle anderen statt jeder Zahl mit der Länge eines Türcodes „••••“ (auch Jahreszahlen und Preise, vollständige Datumsangaben bleiben lesbar). In Übersicht, Sensoren, Lernbeispielen, KI-Vorschlägen und Pushes gilt das auch für Admins; den vollen Text sehen sie in den Buchungsdetails. Tipp: Mit einem 6-stelligen Code werden kaum andere Zahlen verdeckt.
- Der **Diagnose-Download** schwärzt Zugangsdaten, Webhook-URL und alle Gästedaten.
- **Reinigungsdaten (Beschäftigte):** Das Reinigungsboard speichert je erledigter Reinigung, **wer** gereinigt hat und wer abgehakt hat, dazu Tag, Wohnung und Dauer – keine Gastnamen. Bei angestellten Reinigungskräften sind das Beschäftigtendaten: Informiert die Personen, dass und wofür (Einsatzplanung, Abrechnung, Kosten je Aufenthalt) das erfasst wird (Art. 13 DSGVO). Nach der Frist **„Person aufbewahren“** (Einstellungen → Reinigung & Zugang → Datenschutz, Standard **10 Jahre** = steuerliche Aufbewahrung) wird die Person automatisch zu **„Unbekannt“**; die Statistik bleibt. Offene, nicht erledigte Einträge verfallen nach 60 Tagen.
- **Verantwortlich** für die Verarbeitung (DSGVO) bist du als Betreiber der Home-Assistant-Installation. Die Integration speichert alles lokal in Home Assistant; an Dritte gehen Daten nur an Smoobu selbst und – wenn eingeschaltet – an den gewählten KI-Anbieter (siehe Datenschutz-Stufe).
- **Lexware:** Für Rechnungen gehen Name, Adresse, E-Mail, Telefon, Zeitraum und Preis des Gastes an Lexware Office – nur auf Knopfdruck. Rechnungsdaten gehen nie an die KI. Der API-Key liegt in den Optionen und wird nie an die Dashboard-Karten geschickt.
- **Gästemappe:** Die Seite ist ohne Anmeldung über den persönlichen Link erreichbar. Sie enthält weder Türcode noch WLAN-Passwort oder Gerätezustände und steuert nichts; vom Link wird nur ein Hash gespeichert. Sie zeigt aber Vorname, Reisezeitraum und eure Texte – keine Codes in Anreise- oder eigene Texte schreiben. Fotos vom Gast liegen nur in HA (Zugriff mit Recht „Gästedaten“) und werden nach 90 Tagen gelöscht. Für andere Sprachen gehen **eure Texte** (nicht Gastnamen) an die KI.
- **Stammgäste:** Vorlieben/Wunschtemperatur nur mit Einwilligung des Gastes, nur lokal, löschbar, nach 3 Jahren ohne Aufenthalt automatisch gelöscht.
- **Foto-Dokumentation (ab 1.22.0b1):** Fotos und Meldungen nur lokal in Home Assistant, Zugriff mit Rechteprüfung, Löschung nach der eingestellten Frist. Bei Beschäftigten gilt auch hier die Informationspflicht (Art. 13 DSGVO). Fotos gehen nur mit eingeschalteter KI-Auswertung an den KI-Anbieter.
- **Anschriften (ab 1.22.0b1):** Die Integration liest die Anschrift aus dem Smoobu-Gast und speichert selbst eingetragene Anschriften lokal in Home Assistant. Die **Online-Adresssuche** ist standardmäßig aus; eingeschaltet gehen die getippten Adressteile (ohne Namen) von Home Assistant an photon.komoot.io (OpenStreetMap).
- Smoobu signiert Webhooks nicht. Die Integration schützt sich deshalb über die geheime, zufällige Webhook-URL und nimmt nur Ereignisse an, deren Smoobu-Benutzer-ID zum eingerichteten Konto passt. Bei abweichender ID wird mit `403` abgelehnt.
- Die Webhook-URL nicht weitergeben. Bei Verdacht: Webhook in den Optionen aus- und wieder einschalten, dann wird eine neue URL erzeugt.

---

### Fehlerbehebung

| Problem | Ursache / Lösung |
|---|---|
| Einrichtung meldet „Schlüssel oder Secret ungültig“ | Schlüssel/Secret falsch kopiert, Secret neu erzeugt, oder Schlüssel gelöscht. Neuen Schlüssel erstellen. Die Signatur hängt von der Uhrzeit ab: die Systemzeit von Home Assistant muss stimmen (max. 5 min Abweichung). |
| Gastnamen leer, `binary_sensor.smoobu_gastdaten_fehlen` ist an | Beim API-Schlüssel fehlt die Option „Guest Data (PII)“. In Smoobu aktivieren oder neuen Schlüssel mit dieser Option anlegen. |
| `sensor.smoobu_webhook` = `manuell` | Automatische Registrierung abgelehnt. URL aus dem Attribut `url` in Smoobu eintragen. |
| `sensor.smoobu_webhook` = `aus` | Webhook in den Optionen deaktiviert oder keine HTTPS-URL verfügbar (Nabu Casa nicht angemeldet, keine externe URL gesetzt). |
| Änderungen kommen verzögert | Ohne Webhook greift nur das Abfrageintervall (Standard 10 min). |
| Fehler `429` im Protokoll | Ratenlimit von Smoobu (700 Anfragen/Minute) erreicht. Abfrageintervall erhöhen oder „Detaildaten für die nächsten n Buchungen“ verringern. |

**Debug-Protokoll:** Einstellungen → Geräte & Dienste → Smoobu → **Debug-Protokollierung aktivieren**, Vorgang wiederholen, Protokoll herunterladen. Alternativ in `configuration.yaml`:

```yaml
# Ausführliches Protokoll nur für die Smoobu-Integration
logger:
  logs:
    custom_components.smoobu: debug
```

---

### Technische Details

**Signatur** nach [docs.smoobu.com](https://docs.smoobu.com/):

```
canonical = METHOD \n PFAD \n QUERY \n TIMESTAMP \n NONCE \n SHA256_HEX(Body) \n API_KEY
X-Signature = Base64( HMAC-SHA256(Secret, canonical) )
```

- `QUERY`: Parameter alphabetisch sortiert, Schlüssel und Werte RFC-3986-kodiert, ohne `?`
- `TIMESTAMP`: ISO 8601 UTC, z. B. `2026-04-01T12:00:00Z`
- `NONCE`: neue UUID v4 je Anfrage
- Header: `X-API-Key`, `X-Timestamp`, `X-Nonce`, `X-Signature`

**Verwendete Endpunkte:** `GET /api/me`, `GET/POST /api/rates`, `GET /api/apartments`, `GET /api/apartments/{id}`, `GET/POST /api/reservations`, `GET/PUT/DELETE /api/reservations/{id}`, `GET /api/guests/{id}`, `POST /booking/checkApartmentAvailability`, `GET /api/reservations/{id}/messages`, `POST /api/reservations/{id}/messages/send-message-to-guest`, `POST /api/reservations/{id}/messages/send-message-to-host`, `GET/POST /api/users/webhooks`, `DELETE /api/users/webhooks/{id}`.

**Datenabruf:** Ein Coordinator je Konto lädt alle Buchungen im Zeitfenster [heute − Rückblick, heute + Vorschau], Stornos ausgenommen. Wohnungsdetails werden alle 24 h aktualisiert. Detaildaten der laufenden und nächsten Buchungen werden zwischengespeichert und nur neu abgerufen, wenn sich `modifiedAt` ändert. Blättert eine Kalenderkarte über das Zeitfenster hinaus, fragt der Kalender direkt bei Smoobu nach.

**Typ:** `iot_class: cloud_push`, `integration_type: service`, Abhängigkeiten `http`, `webhook`, `websocket_api` (Pflicht), `cloud`, `ai_task`, `recorder`, `energy` u. a. (optional). Keine zusätzlichen Python-Pakete.

---

### Changelog

Alle Änderungen stehen in [CHANGELOG.md](CHANGELOG.md) und bei den [Releases](https://github.com/Grunor/ha-Smoobu/releases).

---

## English

Custom integration for [Smoobu](https://www.smoobu.com/), the channel manager for vacation rentals.
It connects Home Assistant directly to the Smoobu API and provides bookings, guest data, occupancy and statistics as entities. A webhook delivers changes in real time.

> Unofficial. This project is not affiliated with the providers of Smoobu or Lexware Office. "Smoobu" and "Lexware" are trademarks of their respective owners and are only used to describe compatibility.

---

### Contents

- [Why this integration?](#why-this-integration)
- [How this integration is built](#how-this-integration-is-built)
- [Features](#features)
- [Screenshots](#screenshots-1)
- [Requirements](#requirements)
- [Create a Smoobu API key](#create-a-smoobu-api-key)
- [Installation](#installation-1)
- [Setup](#setup)
- [Options](#options)
- [Entities](#entities)
- [Actions](#actions)
- [Dashboard cards](#dashboard-cards-since-180)
- [Dashboard template](#dashboard-template)
- [AI assistant and AI lock](#ai-assistant-since-1100)
- [Lexware Office](#lexware-office-since-1200)
- [Photo documentation for cleaning](#photo-documentation-for-cleaning-since-1220)
- [Annual tax report](#annual-tax-report-beta-since-1230b1)
- [Automatic messages](#automatic-messages-beta-since-1240b1)
- [Occupancy optimizer](#occupancy-optimizer-beta-since-1220)
- [Guest guide](#guest-guide-since-1210)
- [Events](#events-1)
- [Examples](#examples)
- [Webhook](#webhook-1)
- [Privacy and security](#privacy-and-security)
- [Troubleshooting](#troubleshooting)
- [Technical details](#technical-details)
- [Changelog](#changelog-1)

---

### Why this integration?

- **Smoobu's iCal export no longer contains full guest names.** If you include the Smoobu calendar via iCal (or via a Google Calendar import), you only see placeholders.
- **Smoobu switched off the old `Api-Key` header authentication on 31 Oct 2026.** Every request now has to be signed individually with HMAC-SHA256. Home Assistant's `rest:` integration cannot do this, because Jinja templates cannot compute an HMAC signature.

This integration handles the signing and exposes all data natively in Home Assistant.

---

### How this integration is built

I am not a programmer. This integration was built entirely together with [Claude](https://claude.ai) (AI by Anthropic): requirements, decisions and real-world testing with a holiday apartment come from me; Claude writes the code, tests and documentation.

To keep it reliable anyway:
- ✅ **Automated tests:** more than 280 tests (pytest) run on every push and pull request and weekly, together with `hassfest` and the HACS check ([Validate](https://github.com/Grunor/ha-Smoobu/actions/workflows/validate.yml)).
- 🧪 **Beta first, then release:** new features ship as a pre-release first, run in my own setup and carry a **BETA** label in the UI until they are approved one by one ([docs/BETA.md](docs/BETA.md)).
- 🖥️ **Test systems:** new features run first on a separate Home Assistant test instance with invented demo data and – where possible – test accounts (e.g. test mode for Lexware) before going into real use as a beta.
- 🤖 **AI can be switched off completely:** AI is off on new installations. When off, not a single request goes to an AI provider – blocked centrally, including actions, WebSocket, push buttons and webhook ([AI lock](#ai-assistant-since-1100)).
- 👀 **Reviews welcome:** if you write code, feel free to take a critical look. Feedback as an [issue](https://github.com/Grunor/ha-Smoobu/issues), security issues please report privately ([SECURITY.md](SECURITY.md)).

---

### Features

**Data in Home Assistant**
- 📅 **Occupancy calendar per property** with full guest name, channel, guests and price
- 👤 **Sensors for the current and next booking** (guest name, first name, guests, arrival, departure) and **binary sensors** (occupied, arrival/departure/changeover today, dog with current/next guest)
- 📊 **KPI sensors:** bookings, occupancy, revenue (what the guest pays) and revenue after commission and fees per month/year/previous year, split by nights, unpaid bookings, year-end forecast, one sensor per channel
- ⚡ **Real-time webhook** (Nabu Casa or your own HTTPS URL, registered with Smoobu automatically) and event **`smoobu_event`** for new, changed or cancelled bookings and new guest messages
- 🛠️ **Actions:** query bookings, read and send messages, block periods, set prices and minimum stay, change arrival/departure time, note and payment status

**Smoobu dashboard** (own cards, loaded automatically, ready-made [dashboard template](docs/dashboard-vorlage.yaml) with 9 pages)
- 🏠 **Overview:** today's status in one sentence, current and next guest, occupancy of the next weeks, KPIs with trend, free periods checked against the minimum stay, task board **"Waiting for you"** (messages, invoices, prices, last-minute, gaps, **setup**) with done/later
- 🗓️ **Calendar & prices:** channel colours, daily price, minimum stay, unbookable gaps; tap arrival and departure → **block** or **set price**; **"＋" adds a block with title or a direct booking** (with price suggestion from Smoobu and overlap check); block titles from Smoobu are shown ("Blockiert: own use")
- 📋 **Bookings:** search, filters, totals per group (upcoming/current/past), **returning guests** ("↻ 2× · May 25"), CSV export; details with payment status, times, note, messages and **rebooking** (dates/property)
- 💶 **Finances:** period, comparison (same day last year, full previous year, previous period, several years), channels, grid; revenue and revenue after commission, optionally **incl./excl. VAT**; chart per channel, channel table, insights
- 📈 **Statistics workbench:** rating & recommendation (apply prices with one click and undo), **contribution margin** with bridge, booking pace with forecast, season matrix with deviation from the average, weekdays, channels, booking window and timing, lost nights, cancellations, guests, hall of fame, service, **cleaning** (who cleaned which property when); **custom modules** with templates, preview and editing; arrangement stored in the HA user profile
- 🌦️ **Seasons** freely adjustable (name + start month) with **automatic detection** from past years
- 💬 **Inbox:** open guest messages, "No reply needed", AI suggestion
- 🧾 **VAT (optional):** amounts excluding VAT in finances, statistics and revenue sensors – with "VAT liable since", rates with validity, tax type per Smoobu price element and costs without input VAT; toggle gross / excl. VAT
- 🧾 **Lexware Office (optional, Lexware plan XL and up):** draft invoice by button from the booking details based on your Lexware articles (per night, extra person, child, dog, final cleaning up to/from n nights, remainder of the booking price), companies net with the guest as contact person, payment status (deposit/full) and notices in "Waiting for you"
- 🔑 **Door codes:** random code per booking (digits configurable, no trivial codes) or a static code per property, e.g. for a key safe (since 1.20.0 with "valid from/until" and a next code that moves up on its start day; the arrival day decides, reminder before expiry), valid from check-in − 2 h to check-out + 1 h (configurable), in the Smoobu note and optionally written to the lock (Matter, Z-Wave JS, ZHA, Zigbee2MQTT or own script); in replies as placeholder `{{ turcode }}`, replaced locally only when sending
- 🧹 **Cleaning board:** one cleaning per departure with check-out, next arrival and same-day changeover; **assign**, take over and tick off, push to the assigned person (on assignment and the evening before); **plan cleaning later** with automatic block in Smoobu, **record past cleanings** (also "Unknown" and in bulk), cleaning time per person, anonymise person after a retention period
- ⚙️ **Settings in the dashboard** with a **role configurator** (permissions per role via checkboxes, custom roles, role **Cleaning** – sees only the guest's first name), **focus mode** per role and an **access guide** for cleaners (ready-made text in 5 languages with app links, address and username – never the password – to copy or send via WhatsApp); new options appear under "Waiting for you" → Setup, changes under **"✨ New"** in the header
- 📖 **Digital guest guide (since 1.21.0):** a personal link per booking to a modern mobile page – stay, arrival with photos, weather, how-tos, surroundings, FAQ, **feedback with photos**, **"we have left"**, extension/late check-out, extras (e.g. EV charging), come back, PayPal; in the **guest's language** (other languages via AI), installable on the home screen – [details](#guest-guide-since-1210)
- ⭐ **Returning guests:** with consent the house remembers preferences and preferred temperature and prepares the next stay
- 🔑 **Door code per cleaner (off by default):** fixed personal code that an admin enters per person under Settings → Cleaning & access → Door codes (4–10 digits) and passes on; only in the lock during a cleaning **assigned by an admin**
- 🧹 **Offer open cleanings** via push with "Take over" and **working hours/absences** per cleaner
- ➕ **Direct booking via "＋":** price calculation (nights, final cleaning, extra guests, extras), returning-guest suggestion, **address** with autocomplete (postal code/place offline, streets optionally online; also editable later); blocks without times (optional); **change price** in the booking details (since 1.22.0b1)
- 🆕 **"Waiting for you":** new bookings as a hint (3 days, can be ticked off); statistics show blocked nights **for cleaning** separately
- 🏷️ New features carry a **BETA** label in the UI until they are approved individually (list: [docs/BETA.md](docs/BETA.md))
- 🎨 Light/dark/system, several properties with a combined view, mobile view

**Notifications and AI**
- 🔔 **Pushes** per type on/off with own recipients and quiet hours: new booking, cancellation/change, **rebooking** (dates/property), guest message, AI suggestion, payment reminder, daily briefing, gaps
- 🤖 **AI assistant (optional):** reply suggestions with a knowledge base and privacy levels; **can be switched off completely** (no data sent to an AI provider)

**Technical**
- 🔐 **HMAC-SHA256 signing** according to the current Smoobu specification
- 🌍 German and English, set up entirely in the UI, diagnostics download with redacted guest data

---

### Screenshots

All images show a **fictional demo apartment**. They come from the real integration (version 2.0), but with demo data (`tools/screenshots/`). No real guest or revenue data appears in them: **all names, bookings, amounts and messages are made up**, any resemblance to real people or properties is coincidental. The screenshots show the German interface; the cards follow the Home Assistant language.

**Overview, light and dark:** today's status in one sentence, current and next guest, occupancy of the next 6 weeks with prices, KPIs with 12-month trend, upcoming arrivals, free periods and the task board "Waiting for you" with tabs and counters (reply, mark payments as received, apply prices, adjust gaps, setup)
![Overview light](https://raw.githubusercontent.com/Grunor/ha-Smoobu/main/docs/screenshots/seite_uebersicht_hell.png)
![Overview dark](https://raw.githubusercontent.com/Grunor/ha-Smoobu/main/docs/screenshots/seite_uebersicht_dunkel.png)

**What's new and setup:** "✨ New" in the header lists changes with a link to the location; new options appear under "Waiting for you" → Setup with "Configure →"
![What's new](https://raw.githubusercontent.com/Grunor/ha-Smoobu/main/docs/screenshots/was_ist_neu.png)
![Setup](https://raw.githubusercontent.com/Grunor/ha-Smoobu/main/docs/screenshots/wartet_einrichtung.png)

**Statistics workbench:** summary sentence, KPIs with comparison and final value, rating & recommendation, booking pace, season matrix and more modules (workbench on the PC, simple view on the phone)
![Statistics](https://raw.githubusercontent.com/Grunor/ha-Smoobu/main/docs/screenshots/seite_statistik_hell.png)

**Cleaning board (from 1.19.0):** one cleaning per departure with check-out, next arrival (time, guests, dog) and same-day changeover; assign via dropdown, take over, tick off; works well on the phone
![Cleaning](https://raw.githubusercontent.com/Grunor/ha-Smoobu/main/docs/screenshots/reinigung.png)
![Cleaning on the phone](https://raw.githubusercontent.com/Grunor/ha-Smoobu/main/docs/screenshots/reinigung_handy.png)
![Plan cleaning later](https://raw.githubusercontent.com/Grunor/ha-Smoobu/main/docs/screenshots/reinigung_planen.png)

**Statistics "Cleaning":** who cleaned which property when – per person (share, changeovers, dogs, average guests, nights, time to tick off), per month, per property and as a list
![Statistics cleaning](https://raw.githubusercontent.com/Grunor/ha-Smoobu/main/docs/screenshots/statistik_reinigung.png)

**Door codes (from 1.19.0):** digits, validity, Smoobu note and lock per property
![Door codes](https://raw.githubusercontent.com/Grunor/ha-Smoobu/main/docs/screenshots/einstellungen_tuercode.png)

**Static door code with validity (since 1.20.0):** "valid from/until" per property and a next code that moves up automatically on its start day; the arrival day decides, reminder before expiry
![Static door code](https://raw.githubusercontent.com/Grunor/ha-Smoobu/main/docs/screenshots/einstellungen_tuercode_statisch.png)

**Access guide for cleaners (since 1.20.0):** choose a language per person and "create guide" – text with app links, external address, username and a "change password" link; in focus mode cleaners change their password themselves (🔑)
![Access guide](https://raw.githubusercontent.com/Grunor/ha-Smoobu/main/docs/screenshots/einstellungen_zugang.png)
![Change password](https://raw.githubusercontent.com/Grunor/ha-Smoobu/main/docs/screenshots/reinigung_passwort.png)

**Electricity costs (from 1.19.0):** constant as before or measured from the property's meter – pre-heating start to check-out, vacancy separately or distributed, grid share hourly from the energy dashboard. **Grid share (from 1.19.1b5)** either from a grid import sensor of the property (e.g. a sensor that splits the property's consumption into grid/PV by self-sufficiency at the same time; gaps such as imported monthly values are averaged), hourly from the energy dashboard (whole house), from 12 fixed monthly values or as one annual value
![Electricity costs](https://raw.githubusercontent.com/Grunor/ha-Smoobu/main/docs/screenshots/einstellungen_strom.png)

**Utility bill (from 1.19.0):** upload a PDF, the AI reads the values, suggestion with derivation, source location and checks – applied only after confirmation
![Utility bill](https://raw.githubusercontent.com/Grunor/ha-Smoobu/main/docs/screenshots/einstellungen_nebenkosten.png)

**Role configurator (from 1.19.0):** permissions per role via checkboxes, custom roles; hint for combinations that are hardly usable in the dashboard
![Roles](https://raw.githubusercontent.com/Grunor/ha-Smoobu/main/docs/screenshots/einstellungen_rollen.png)

**Contribution margin:** revenue after commission minus variable costs with comparison; the bridge shows what price per night, number of nights (revenue minus saved costs) and costs per night changed
![Contribution margin](https://raw.githubusercontent.com/Grunor/ha-Smoobu/main/docs/screenshots/statistik_deckungsbeitrag.png)

**Season matrix:** months × years with deviation from the month's average (▲/▼, occupancy in percentage points); measures occupancy, revenue, ADR, RevPAR, revenue after commission, CM
![Season matrix](https://raw.githubusercontent.com/Grunor/ha-Smoobu/main/docs/screenshots/statistik_saisonmatrix.png)

**Seasons with automatic detection:** own seasons with name and start month; suggestions for 2, 3 and 4 seasons from past years
![Seasons](https://raw.githubusercontent.com/Grunor/ha-Smoobu/main/docs/screenshots/einstellungen_saisons.png)

**Calendar & prices:** tap arrival and departure → block or set price; channel colours, daily price, minimum stay, unbookable gaps
![Calendar](https://raw.githubusercontent.com/Grunor/ha-Smoobu/main/docs/screenshots/kalender_auswahl.png)

**Add block or direct booking (since 1.20.0):** "＋" in the calendar opens a form with a switch – block with title and note, or direct booking with guest data, price suggestion from Smoobu, deposit and paid status. Since 1.21.0 the form suggests **known guests** from all previous bookings while you type the name; picking one fills name, e-mail, phone, language, guests, arrival time and dog from their last stay (several e-mail addresses can be picked). Since 1.21.0 the form calculates the price from Smoobu (nights, guests, final cleaning) plus **extras** from the settings (e.g. dog flat or per night); every item and the total can be edited
![New block](https://raw.githubusercontent.com/Grunor/ha-Smoobu/main/docs/screenshots/kalender_neu_sperre.png)
![New direct booking](https://raw.githubusercontent.com/Grunor/ha-Smoobu/main/docs/screenshots/kalender_neu_buchung.png)

**VAT (since 1.20.0, optional):** taxation, "VAT liable since", rates with validity, tax type per price element; toggle gross / excl. VAT in finances and statistics
![VAT](https://raw.githubusercontent.com/Grunor/ha-Smoobu/main/docs/screenshots/einstellungen_umsatzsteuer.png)
![VAT toggle](https://raw.githubusercontent.com/Grunor/ha-Smoobu/main/docs/screenshots/finanzen_ust_umschalter.png)

**Bookings:** totals per group, returning guests with number of earlier stays and last visit, filters and CSV export
![Bookings](https://raw.githubusercontent.com/Grunor/ha-Smoobu/main/docs/screenshots/seite_buchungen_hell.png)

**Rebooking:** change the dates or property of a direct booking – with availability check and price suggestion
![Rebooking](https://raw.githubusercontent.com/Grunor/ha-Smoobu/main/docs/screenshots/umbuchen.png)

**Several properties:** select "All" or one property at the top right; combined view with status per property and one calendar row per property
![All properties](https://raw.githubusercontent.com/Grunor/ha-Smoobu/main/docs/screenshots/seite_uebersicht_alle_hell.png)
![Calendar all properties dark](https://raw.githubusercontent.com/Grunor/ha-Smoobu/main/docs/screenshots/seite_kalender_alle_dunkel.png)

<details><summary>More: finances, inbox, booking details, settings, assistant, AI locked, mobile</summary>

![Finances](https://raw.githubusercontent.com/Grunor/ha-Smoobu/main/docs/screenshots/seite_finanzen_hell.png)
![Inbox](https://raw.githubusercontent.com/Grunor/ha-Smoobu/main/docs/screenshots/posteingang.png)
![Booking details](https://raw.githubusercontent.com/Grunor/ha-Smoobu/main/docs/screenshots/buchungsdetails.png)
![Booking details with open payment](https://raw.githubusercontent.com/Grunor/ha-Smoobu/main/docs/screenshots/buchungsdetails_zahlung.png)
![Settings costs](https://raw.githubusercontent.com/Grunor/ha-Smoobu/main/docs/screenshots/seite_einstellungen_kosten_hell.png)
![Settings privacy](https://raw.githubusercontent.com/Grunor/ha-Smoobu/main/docs/screenshots/einstellungen_datenschutz.png)
![Assistant](https://raw.githubusercontent.com/Grunor/ha-Smoobu/main/docs/screenshots/assistent.png)
![Inbox with AI locked](https://raw.githubusercontent.com/Grunor/ha-Smoobu/main/docs/screenshots/ki_gesperrt_posteingang.png)
![Statistics on the phone](https://raw.githubusercontent.com/Grunor/ha-Smoobu/main/docs/screenshots/seite_statistik_handy_dunkel.png)

</details>

---

### Requirements

- Home Assistant **2025.2** or newer (tested locally with 2026.2)
- Smoobu account with API access
- For the real-time webhook either **Home Assistant Cloud (Nabu Casa)** or an **external HTTPS URL** (Smoobu only accepts HTTPS). Without either, the integration works by polling only.

---

### Create a Smoobu API key

1. Log in to Smoobu.
2. Open **Advanced → API Keys** and click **Create New** in the top-right corner.
3. Optionally enter a **Label** (just a name to recognise the key, e.g. "Home Assistant") and submit.
4. In the following window copy the **Secret**. **It is shown only once.**
5. Copy the **API key** from the **Key** column in the list. The label is **not** the key.

| Field in Home Assistant | Value from Smoobu |
|---|---|
| API key | "Key" column in the list |
| Secret | Secret from the window after creating the key |

> For guest names, email and phone the key needs access to guest data. If Smoobu offers a guest data option ("Guest Data (PII)") for the key, enable it. If `binary_sensor.smoobu_guest_data_missing` is on, this permission is missing.

---

### Installation

#### Via Marketplace (HACS) – recommended

**One click:** [![Open in Marketplace](https://my.home-assistant.io/badges/marketplace_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=Grunor&repository=ha-Smoobu&category=integration)

The button opens Smoobu directly in the Marketplace of your Home Assistant instance – choose **Download** and **restart** Home Assistant. For Home Assistant before 2026.11 (HACS) use this [link](https://my.home-assistant.io/redirect/hacs_repository/?owner=Grunor&repository=ha-Smoobu&category=integration).

**Or manually:**

1. Open **Marketplace** (or HACS) in Home Assistant.
2. Search for **Smoobu** and choose **Download**.
3. **Restart** Home Assistant.

Smoobu has been part of the HACS catalogue since 31 Dec 2026, so a custom repository is no longer needed. If you added it that way earlier, you don't have to change anything. If the search does not find Smoobu yet, the catalogue in your installation has not been refreshed (this takes a few hours) – the button above works anyway.

Updates then show up as regular updates in Home Assistant.

#### Manual

1. Download `smoobu.zip` from the latest [release](https://github.com/Grunor/ha-Smoobu/releases) and unpack it.
2. Copy the contents to `/config/custom_components/smoobu`, e.g. via Samba or Studio Code Server.
3. **Restart** Home Assistant.

---

### Setup

1. **Settings → Devices & services → Add integration**.
2. Select **Smoobu**.
3. Enter the **API key** and **secret**.

The integration validates the key, creates one device per Smoobu apartment and, if possible, registers the webhook with Smoobu.

If the key becomes invalid later (deleted, secret regenerated), Home Assistant asks you to **re-authenticate**. Enter the new key and secret there; no new setup is needed.

---

### Options

Under **Settings → Devices & services → Smoobu → Configure**:

| Option | Default | Meaning |
|---|---|---|
| Polling interval | 10 min | Regular polling as a fallback to the webhook |
| Use real-time webhook | on | Create the webhook and register it with Smoobu. Turning it off removes the registration. |
| Default check-in | 16:00 | Used when the booking has no arrival time |
| Default check-out | 11:00 | Used when the booking has no departure time (official check-out time) |
| Channels paid via the portal | Airbnb, Booking.com | Bookings from these channels do not count as unpaid |
| Waiting time after check-out | 30 min | Time until the actual release (e.g. cleaning start): release = departure time or default check-out + waiting time, e.g. 11:00 + 30 min = 11:30 |
| Days back | 30 days | How far back bookings are loaded |
| Days ahead | 365 days | How far ahead bookings are loaded |
| Fetch details for next n bookings | 3 | The current and next n bookings per apartment are additionally fetched one by one (first/last name, city tax, price details) |

Step **Commissions**: commission per channel in %, direct channels. Step **AI assistant**:

| Option | Default | Meaning |
|---|---|---|
| **Allow AI features** | off (installations before 1.14.0 with an AI selected: on) | Master switch. Off = AI **locked**: no `ai_task` call, no data sent to an AI provider, AI buttons in the cards greyed out. Applies to cards, actions, WebSocket, push buttons and webhook |
| Automatic reply suggestions | on (only effective with AI allowed) | Create a suggestion for every new guest message and push it (only with AI allowed) |
| AI (AI task) | – | `ai_task` entity, e.g. Google Gemini; required when AI is allowed |
| HA entities as context | – | e.g. heating, door, outdoor temperature |
| Dashboard page for "Edit" | `/lovelace` | e.g. `/dashboard-ferienwohnung/smoobu-nachrichten` |

Step **Notifications** (since 1.17.0) – per push type on/off and own recipients (`notify.mobile_app_*`; empty = previous assistant recipients):

| Push type | Default | When |
|---|---|---|
| New booking | off | immediately (quiet hours respected) |
| Cancellation / change | off | immediately, before → after (guests, arrival time, price) |
| Rebooking (since 1.18.0) | like "Cancellation / change" | immediately when dates or property change: before → after with nights or property names; when switched off the change arrives under "Cancellation / change" |
| New guest message | off | immediately when no AI suggestion is sent; removed after reply/mark done |
| AI reply suggestion | on | immediately, non-urgent ones collected during quiet hours |
| Payment reminder | off, 7 days, 09:00 | daily at the time: open amount X days before and on the arrival day |
| Daily briefing | off, 07:30 | daily at the time, works without AI |
| Unbookable gaps | off, 09:05 | daily at the time, works without AI |
| **Quiet hours** | off, 21:00–07:00 | Set per push type ("Respects quiet hours"): those pushes are collected and delivered at the end (latest state per topic). Default: booking, cancellation/change and AI suggestion wait; guest message, payment, briefing and gaps arrive immediately. Urgent suggestions and confirmations always arrive immediately |

Step **Property codes** (since 1.17.0): own code per property (up to 4 characters, letters/digits, unique across accounts); empty = automatic. Used in dashboard and pushes.

The integration reloads automatically after saving.

---

### Entities

Each Smoobu apartment becomes a device **"Smoobu &lt;apartment name&gt;"**, plus one device **"Smoobu"** for the account.

**Naming:** `<domain>.smoobu_<apartment_name>_<entity>`. The apartment name comes from Smoobu, the entity part from the Home Assistant system language. With several apartments, each gets its own set of entities. The examples below are for an apartment named "Apartment" with English system language. With German system language the entity IDs are German (see [Deutsch](#deutsch)).

#### Per apartment

| Entity | Example ID | Content |
|---|---|---|
| Calendar | `calendar.smoobu_apartment_occupancy` | All bookings. Title = guest name, with 🐕 for dogs (blocked periods: "Blockiert", from 1.20.0b6 "Blockiert: <title from Smoobu>"). Start = arrival + check-in time, end = departure + check-out time. |
| Occupied | `binary_sensor.smoobu_apartment_occupied` | On from check-in time until release (departure time or default check-out + waiting time) |
| Arrival today | `binary_sensor.smoobu_apartment_arrival_today` | A guest arrives today |
| Arrival tomorrow | `binary_sensor.smoobu_apartment_arrival_tomorrow` | A guest arrives tomorrow (same attributes as "Arrival today", incl. `hund`) |
| Departure today | `binary_sensor.smoobu_apartment_departure_today` | A guest leaves today |
| Changeover today | `binary_sensor.smoobu_apartment_changeover_today` | Departure and arrival on the same day |
| Dog current guest | `binary_sensor.smoobu_apartment_dog_current_guest` | Current booking mentions a dog/pet (add-on or note). Attribute `hund_hinweis` = where it was found |
| Dog next guest | `binary_sensor.smoobu_apartment_dog_next_guest` | Same for the next booking |
| Current guest | `sensor.smoobu_apartment_current_guest` | Full name of the current guest |
| Current first name | `sensor.smoobu_apartment_current_first_name` | First name of the current guest |
| Current guests count | `sensor.smoobu_apartment_current_guests_count` | Adults + children, 0 if vacant |
| Next guest | `sensor.smoobu_apartment_next_guest` | Full name of the next guest |
| Next first name | `sensor.smoobu_apartment_next_first_name` | First name of the next guest |
| Next guests count | `sensor.smoobu_apartment_next_guests_count` | Number of guests of the next booking |
| Next arrival | `sensor.smoobu_apartment_next_arrival` | Timestamp of the next arrival |
| Next departure | `sensor.smoobu_apartment_next_departure` | Release time of the current booking, otherwise of the next one |
| Bookings 30 days | `sensor.smoobu_apartment_bookings_30_days` | Number of arrivals in the next 30 days, list in attribute `buchungen` |
| Occupancy rate 30 days | `sensor.smoobu_apartment_occupancy_rate_30_days` | Booked nights in % (incl. blocked periods) |
| Revenue 30 days | `sensor.smoobu_apartment_revenue_30_days` | Sum of booking prices of arrivals in the next 30 days |
| Price current guest | `sensor.smoobu_apartment_price_current_guest` | Booking price of the current booking. Attributes: `aufschluesselung` (price elements), `preis_pro_nacht`, `anzahlung`, `offen`, `kurtaxe` … |
| Price next guest | `sensor.smoobu_apartment_price_next_guest` | Same for the next booking |
| Revenue month | `sensor.smoobu_apartment_revenue_month` | Revenue of the current month, booking price **split by nights**. Attributes: `davon_bis_heute`, `vormonat`, `vorjahresmonat` |
| Revenue year | `sensor.smoobu_apartment_revenue_year` | Revenue of the current year (booked). Attributes: `davon_bis_heute`, `gebucht_ab_heute`, `monate`, `monate_vorjahr`, `vorjahr_gesamt` |
| Revenue previous / next month | `sensor.smoobu_apartment_revenue_previous_month` / `…_revenue_next_month` | Revenue of the previous/next month. Attributes: `vorjahresmonat`, `veraenderung_vorjahr_prozent`, `auslastung`, `auslastung_vorjahr`, `gaeste_naechte`, `gesperrt_naechte` |
| Occupancy rate month | `sensor.smoobu_apartment_occupancy_rate_month` | Occupancy of the current month in %, **guest nights only**. Attributes: `vormonat`, `folgemonat`, `vorjahresmonat`, `monate`, `monate_vorjahr` |
| Blocked nights month | `sensor.smoobu_apartment_blocked_nights_month` | Nights blocked by the host this month (separate from occupancy). Attributes: `monate`, `monate_vorjahr`, `monate_prozent`, `jahr_gesamt`, `vorjahr_gesamt` |
| Revenue previous year | `sensor.smoobu_apartment_revenue_previous_year` | Revenue of the previous year |
| Unpaid bookings | `sensor.smoobu_apartment_unpaid_bookings` | Current/upcoming bookings with an open amount (price − paid prepayment). Portal channels from the options (default Airbnb, Booking.com) are excluded. Attributes: `buchungen` (with `offen`), `offener_betrag` |

#### Account (diagnostic)

| Entity | Example ID | Content |
|---|---|---|
| Last update | `sensor.smoobu_last_update` | Time of the last successful poll |
| Last event | `sensor.smoobu_last_event` | Last webhook action (e.g. `newReservation`) with booking ID and guest |
| Webhook | `sensor.smoobu_webhook` | `registriert` (registered), `manuell` (URL must be entered in Smoobu) or `aus` (off). Attribute `url`. |
| Guest data missing | `binary_sensor.smoobu_guest_data_missing` | On if Smoobu returns no guest names (PII permission missing) |
| Warnings (7 days) | `sensor.smoobu_warnings_7_days` | Number of warnings/errors of the integration (since 1.22.0b7). Attributes `fehler` (errors), `letzte` (time, module, message) and `aktiv_seit` (start of the log – if set and the value is `0`, there really were no warnings; since 1.22.3). Only the message template is stored, without the inserted values – no guest names or amounts. Useful on Home Assistant OS, where there is no log file in the config folder; also part of the diagnostics download. |

#### Individual booking fields (current and next guest)

Every field of the current/next booking is also available as its own entity, e.g. `sensor.smoobu_apartment_current_guest_channel` or `binary_sensor.smoobu_apartment_next_guest_price_paid`.

| Field | enabled | Field | enabled |
|---|---|---|---|
| Channel, language | ✅ | Booking ID, reference ID, guest ID, booking type | ⬜ |
| Adults, children, nights | ✅ | Guests | ⬜ |
| Check-in time, check-out time | ✅ | | |
| Arrival (current guest only), departure | ✅ | Release | ⬜ |
| Prepayment, open amount | ✅ | Deposit, city tax | ⬜ |
| Note, assistant note (full text in attribute `text`) | ✅ | Created, modified | ⬜ |
| Price paid, prepayment paid (binary sensors) | ✅ | Deposit paid | ⬜ |

⬜ = created but disabled (enable in HA under entity → settings). **Note:** notes are stored in the Home Assistant history as entities. Since 2.0.0, email and phone are no longer available as entities or attributes; they are only shown in the booking details in the dashboard (permission "see guest data"). The door code line is removed from the note.

#### Prices & availability (Smoobu daily rates, 60 days)

| Entity | Example ID | Content |
|---|---|---|
| Price today / tomorrow | `sensor.smoobu_apartment_price_today` / `…_price_tomorrow` | Daily rate from Smoobu. Attributes: `preise_60_tage`, `mindestaufenthalt_60_tage`, `verfuegbar` |
| Minimum stay today | `sensor.smoobu_apartment_minimum_stay_today` | Nights |
| Next free day | `sensor.smoobu_apartment_next_free_day` | First bookable day from today |
| Free nights 30 days | `sensor.smoobu_apartment_free_nights_30_days` | Number of bookable nights |
| Next gap | `sensor.smoobu_apartment_next_gap` | Start of the next free gap between two stays. Attributes: `bis`, `naechte`, `mindestaufenthalt`, `buchbar`, `alle_luecken_60_tage` |

#### Messages

| Entity | Example ID | Content |
|---|---|---|
| Last guest message | `sensor.smoobu_last_guest_message` | Text of the latest message **from the guest** (loaded via webhook `newMessage`, survives restarts; since 1.14.0 your own messages to the guest do not change it). Attributes: `text`, `betreff`, `absender`, `gast`, `buchungs_id`, `empfangen` |

#### Direct marketing vs. portals, revenue after commission

Revenue (until 1.19: gross) = booking price from Smoobu. Commission = the value Smoobu sends with the booking (`commission-included`, usually present for Airbnb and Booking.com), otherwise the channel percentage from the options. Booking.com payment charges are read from the booking. Revenue after commission (until 1.19: net) = revenue − commission − payment charge, prorated by nights. Attribute keys (`brutto`, `netto`) are unchanged.

| Entity | Example ID | Content |
|---|---|---|
| Revenue after commission month / year (until 1.19: net revenue) | `sensor.smoobu_apartment_revenue_after_commission_month` / `…_year` | Revenue after commission/fees; attributes `brutto`, `provision`, `zahlungsgebuehren`, `kostenquote_prozent`, `davon_bis_heute`, `vorjahr_gesamt`, `vorjahr_bis_heute`, change, `monate`, `monate_vorjahr`, `kanaele` |
| Commission & fees year | `sensor.smoobu_apartment_commission_fees_year` | Commission + payment fees; `je_kanal`, previous year, cost ratio |
| Direct / portal revenue year | `sensor.smoobu_apartment_direct_revenue_year` / `…_portal_revenue_year` | Revenue of the group; revenue after commission, bookings, nights, net per night, share, year-to-date, previous year, monthly values |
| Direct share year | `sensor.smoobu_apartment_direct_share_year` | % of revenue; share of nights, previous year, change in points, `ersparnis_direkt` (direct revenue × portal cost ratio), per-channel tables |

Per guest additionally: channel group (direct/portal), commission and revenue after commission; price sensors carry `kanal_gruppe`, `provision`, `provision_quelle`, `zahlungsgebuehr`, `netto`.

**Options → step "Commissions":** % per channel (defaults Airbnb 15.5 · Booking.com 15 · FeWo-direkt 8 · Website 0 · Direct booking 0), other portals (15), further channels as `Channel=percent; …`, direct channels (default: Direct booking, Website). In the settings card you pick channels from a dropdown: channels with bookings first (with count), then those used in the settings, then all other Smoobu channels. Smoobu has no API endpoint for connected channels, so a connected portal without bookings (e.g. HomeToGo) is in the catalogue group.

**Options → step "Costs & prices" (from 1.18.0):** variable costs for the contribution margin (revenue after commission − variable costs) and the markups from the Smoobu pricing tool for recommendations. Cleaning and laundry per stay; heating and hot water costs of the billing year (from the utility bill), spread by heating degree days (January 170 ‰ … July 13 ‰ – a January night costs ≈ 12× a July night) and scaled to the guest nights of the billing year; water per night; electricity in kWh per night with a grid share per month (grid power at the grid price, PV power at the feed-in tariff). Markups per channel (`Channel=percent; …`), Booking.com Genius discount and share of Genius bookings (unknown → 100 %, cautious assumption). Fixed costs don't belong here. New statistics measures: `var_kosten`, `db`, `db_pro_nacht`, `db_revpar`.

#### Channels, filtered analysis, forecast (since 1.7.0)

**One sensor per channel** is created automatically as soon as a channel appears in the bookings (e.g. `sensor.smoobu_apartment_channel_booking_com`). State = gross current year. Flat attributes for tiles: `netto`, `kosten`, `kostenquote_prozent`, `naechte`, `auslastung_prozent`, `buchungen`, `stornos`, `stornoquote_prozent`, `netto_pro_nacht`, `aufenthalt_schnitt`, `personen_schnitt`, `vorlauf_schnitt`, `bis_heute_brutto`, `veraenderung_vorjahr_bis_heute_prozent`, `prognose_jahr`. Plus all key figures per period (`jahr`, `bis_heute`, `vorjahr`, `vorjahr_bis_heute`, `monat`, `vormonat`, `folgemonat`, `vorjahresmonat`, `letzte_12_monate`) and monthly values (`monate`, `monate_netto`, `monate_vorjahr`, `monate_vorjahr_netto`).

**Filters:** three select entities per apartment – channel (all, direct, portals, each channel), period (current/previous/next month, current year, year to date, previous year, last/next 12 months, all) and comparison (previous year, previous period, none). The `sensor.…_analysis_*` sensors (revenue, revenue after commission, costs, cost ratio, nights, occupancy, bookings, cancellation rate, revenue after commission per night, stay, lead time, guests per booking, direct share) follow the selection immediately, each with `vergleichswert` and `veraenderung_prozent` / `veraenderung_punkte`. The selection survives restarts.

**Forecast:** `sensor.…_forecast_year` = booked revenue of the year + revenue that was still booked last year after the same date (from the booking creation date).

Revenue and nights are prorated by night. Bookings, cancellations, avg. stay, avg. guests and avg. lead time belong to the booking and count in the period of **arrival**. Cancellations never count as revenue. Option **"Analysis: years of history"** (default 2) sets how far back data is loaded.

#### Attributes of the booking entities

`Current guest`, `Next guest`, `Occupied`, `Arrival today` and `Departure today` carry the complete booking as attributes. **The attribute keys are German** (independent of the system language):

| Attribute | Meaning |
|---|---|
| `buchungs_id`, `referenz_id`, `typ` | Smoobu ID, channel booking number, booking type |
| `gastname`, `vorname`, `nachname`, `gast_id` | Guest name, first name, last name, guest ID |
| `sprache` | Language |
| `kanal`, `kanal_id` | Booking channel (Airbnb, Booking.com, direct …) |
| `wohnung`, `wohnung_id` | Apartment |
| `anreise`, `abreise` | Arrival/departure as ISO timestamp incl. check-in/check-out time |
| `freigabe` | Release: apartment counts as vacant from here (departure time or default check-out + waiting time) |
| `check_in_zeit`, `check_out_zeit` | Times from Smoobu (empty = default from options) |
| `naechte`, `erwachsene`, `kinder`, `personen` | Nights, adults, children, total guests |
| `preis`, `preis_bezahlt` | Total price and payment status |
| `anzahlung`, `anzahlung_bezahlt`, `kaution`, `kaution_bezahlt` | Prepayment and deposit |
| `kurtaxe`, `provision_enthalten` | City tax, commission included (only for bookings with details) |
| `notiz`, `assistent_notiz` | Notes from Smoobu |
| `erstellt`, `geaendert` | Created/modified timestamps from Smoobu |
| `blockiert` | Blocked period (no guest booking) |
| `hund`, `hund_hinweis` | Dog/pet mentioned (price element or note) and where |

Time-dependent entities are re-evaluated every minute, so "Occupied" switches exactly at check-in time even without a new API poll. Home Assistant only writes real changes to the history.

---

### Actions

All actions have the optional field `config_entry_id`. If omitted, the only configured Smoobu account is used.

#### `smoobu.refresh`

Fetches the data immediately.

#### `smoobu.get_reservations`

Bookings by filter. Returns response data (`count`, `reservations`).

| Field | Type | Description |
|---|---|---|
| `arrival_from` / `arrival_to` | date | Arrival from/to |
| `departure_from` / `departure_to` | date | Departure from/to |
| `apartment_id` | number | Only this apartment |
| `show_cancellation` | bool | Include cancellations (default: no) |

#### `smoobu.get_reservation`

One booking with all details. Required: `reservation_id`. Response: `reservation`. Here and in `get_reservations`, the note does not contain the door code line (since 2.0.2).

#### `smoobu.get_messages`

Messages of a booking. Required: `reservation_id`, optional `only_related_to_guest`. Response: `count`, `messages`. Non-admins see "••••" instead of door codes and numbers of the same length (since 2.0.4); automations without a user get the original text.

#### `smoobu.send_message`

Message to the guest or as a host note.

| Field | Required | Description |
|---|---|---|
| `reservation_id` | yes | Booking ID |
| `message` | yes | Text or HTML |
| `subject` | no | Subject |
| `recipient` | no | `guest` (default) or `host` |
| `internal` | no | only with `host`: hide the note from the guest |


#### `smoobu.block_period` (since 1.9.0)

Blocks a period (through Smoobu's block channel, pushed to all portals). Fields: `start_date` (first night), `end_date` (day after the last night), `notice`, `apartment_id` (only with several apartments). The block channel ID is read from existing blocks.

#### `smoobu.delete_reservation` (since 1.9.0)

Deletes a block. A **direct booking** is only cancelled with `allow_booking: true`. **Portal bookings** (Airbnb, Booking.com …) are never cancelled – do that in the portal.

#### `smoobu.set_rates` (since 1.9.0)

Sets `price` (per night) and/or `min_stay` (nights) for `start_date` to `end_date` (both inclusive).

#### `smoobu.update_reservation` (since 1.9.0)

Changes `arrival_time`, `departure_time`, `notice` and/or the payment status (`price_paid`, `prepayment_paid`, `deposit_paid`) of a booking (`reservation_id`).

#### `smoobu.assistant_suggest`, `smoobu.assistant_import`, `smoobu.assistant_build_knowledge` (since 1.10.0)

Create a reply suggestion, import the message history and suggest knowledge entries – see [AI assistant](#ai-assistant-since-1100).

---

### Dashboard cards (since 1.8.0)

The integration ships its own cards. They are loaded automatically (no resource needed) and appear in the card picker as "Smoobu …". Clicking a booking opens the same detail view everywhere: guest and contact with a **returning-guest note** (earlier stays, last visit), price with line items, commission, fee and revenue after commission, mark payment/prepayment as received, edit note, change arrival/departure time, **rebooking** (dates/property of a direct booking), message thread and reply, delete a block or cancel a direct booking.

| Card | Content | Options |
|---|---|---|
| `custom:smoobu-header-card` (since 1.15.0) | Header: page navigation (with open-message counter), **"✨ New"** (unread changes with a link to the location, read state per HA user), **property selector** "All / property …" (from 2 properties), **Light / Dark / System**. Also colours the page background | `pages` (list of `name`, `path`, optional `badge: nachrichten`, `optional: true` = only shown if the view exists; paths relative to the dashboard), `show_apartments`, `page_background` |
| `custom:smoobu-overview-card` | Today's status as a short sentence, current and next guest, occupancy of the next weeks with prices, key figures with 12-month trend and previous year, forecast, upcoming arrivals, **free periods checked against the minimum stay**, task board "Waiting for you" (tabs messages, invoices, prices, last-minute, gaps, setup; done/later for all users) | `title`, `entities`, `upcoming`, `gap_days`, `band_days` (42), `apartment_id` |
| `custom:smoobu-timeline-card` | Calendar & prices per month with channel colours, blocks, daily price, minimum stay, unbookable gaps. **Tap arrival and departure** (one tap = 1 night) → **block** or **set price/minimum stay** | `title`, `months` (3), `show_prices`, `actions`, `apartment_id` |
| `custom:smoobu-bookings-card` | Booking list: search, period, channel and status filters (incl. cancellations, blocks), sorting, group rows upcoming/current/past with totals, **returning-guest badge**, CSV export | `title`, `period`, `status`, `apartment_id` |
| `custom:smoobu-analytics-card` | Finance: the same filter bar as the statistics (month/quarter/season/year/custom with ‹ › paging, comparison same day last year/full previous year/previous period/none, grid auto/day/week/month, property, multiple channels), plus quick select (previous month, next month, previous year, year to date, last/next 12 months, whole period) and multi-period comparison across several years or periods (table and extra lines). With "Same day last year" the tiles also show the **final value** of the comparison period. Key figures with change, stacked chart per channel with comparison line, shares, insights, channel table | `title`, `period` (`monat`/`quartal`/`saison`/`jahr`/`custom` or a quick-select key), `compare` (`stichtag` default, `vorjahr`, `vorperiode`, `kein`), `compare_count` (default 1), `raster` (`auto`), `apartment_id` |
| `custom:smoobu-stats-card` | Statistics workbench: summary sentence, filter bar (month/quarter/season/year/custom, comparison same day last year/previous year/previous period, channels, property, grid), Workbench/Simple view per device; 14 modules (KPIs with focus trend, **contribution margin** (revenue after commission − variable costs with bridge price/nights/costs per night), **assessment & recommendation** (bookings on hand per month vs. previous years on the same day, lower/keep/raise price in steps, price floor per channel from variable costs, notes on weekends, single nights, holidays and short gaps – also in Simple; apply recommendations and notes via button, editable, with preview and undo), booking pace with forecast range, season matrix (with deviation from the average, also CM), occupancy by weekday, channel economics, booking window, lost nights, cancellations, guests (share of bookings and nights), **hall of fame** (fun statistics: "The Golden Doormat" and "The Rusty Toilet Brush" – top 3 completed stays each by price per night, communication, extra hours from early check-in/late check-out, lead time, length of stay and portal deduction; percentile rank per criterion, missing values neutral; first name + initial; display only, nothing is stored), service/response time, data table with CSV) plus a builder for custom modules (templates, live preview, edit afterwards, switch the view in the module header); arrangement and custom modules stored in the HA user profile (all devices, survives updates). Period "Season" follows the configured seasons. Values with n < 5 flagged as "low data" | `title`, `period`, `compare`, `matrix_exclude_years` (default `[2020]`), `matrix_since`, `apartment_id` |
| `custom:smoobu-inbox-card` | Inbox: current, upcoming and recent bookings, message thread, reply, ✨ AI suggestion. **Reply pending** = latest message is from the guest (messages to the guest, including automatic ones, close it); **"No reply needed"** marks it done without replying until the guest writes again (can be undone) | `title`, `days_back`, `days_ahead`, `message_entity` |
| `custom:smoobu-cleaning-card` (from 1.19.0) | Cleaning board: cleanings per departure (check-out, next arrival with time/guests/dog, same-day changeover), filters For me / Unassigned / All open / Done; **assign** (permission "Assign cleaning"), **take over/hand back** and **tick off** (permission "Take over and tick off cleaning"); only the guest's first name. Push to the assigned person via the phone chosen in the settings | `title`, `days` (30), `apartment_id` |
| `custom:smoobu-assistant-card` | AI assistant: knowledge base (approve, edit, confidential), suggestions, learned examples, gaps, import | `title` |
| `custom:smoobu-settings-card` | Settings in the dashboard: notifications (push types, recipients, times, quiet hours), AI assistant, commissions & channels, costs & prices, users & permissions (roles manager/operations/staff/cleaning/read only/no access and custom roles; from 1.19.0 **permissions per role are configurable**; only admins assign and configure roles; checked in the backend for cards and `smoobu.*` actions), general & polling incl. apartment codes – the same values as the options dialog. Editable by HA admins and the users selected in the option "Allow dashboard settings for" (checked in the backend); the integration reloads after saving | `title`, `tab`, `entry_id` |

**Design (since 1.15.0):** dedicated, matched colours for light and dark (channels, states, surfaces) and the *Schibsted Grotesk* typeface (SIL OFL, shipped with the integration, no external server). The mode is stored **per device**; "System" follows Home Assistant's dark mode.

**Several properties (since 1.15.0):** cards without `apartment_id` follow the property selector of the header (stored per device). "All" combines all properties: revenue summed, occupancy over all available nights, lists with a property code (derived from the name automatically), calendar with one row per property, finance with a property comparison. Blocks and prices always apply to the marked property. A card with `apartment_id` stays on that property. With a single property there is no selector.

The cards read data through WebSocket commands (including `smoobu/info`, `smoobu/analytics`, `smoobu/stats`, `smoobu/bookings`, `smoobu/booking`, `smoobu/booking/move`, `smoobu/rates`, `smoobu/rates/apply`, `smoobu/tasks/get`, `smoobu/cleaning/get`, `smoobu/cleaning/set`, `smoobu/cleaning/stats`, `smoobu/settings/get`, `smoobu/message_status`, `smoobu/subscribe`) and refresh themselves on every data update. All texts from Smoobu are escaped before display.

---

### Dashboard template

[`docs/dashboard-vorlage.yaml`](docs/dashboard-vorlage.yaml) is a complete dashboard with 9 pages (overview, calendar, cleaning, bookings, finances, statistics, messages, assistant, settings) and a header card – as shown in the [screenshots](#screenshots-1).

1. **Settings → Dashboards → Add dashboard → New dashboard from scratch**, URL e.g. `dashboard-ferienwohnung`
2. Open it → ✎ → ⋮ → **Raw configuration editor** → paste the template → Save
3. Different URL? Replace `/dashboard-ferienwohnung/` in the template. Add your own entities under `entities` on the overview. Page titles are German – rename as you like.

---

### AI assistant (since 1.10.0)

Reply suggestions for guest messages based on a knowledge base that learns from your own replies. **Nothing is sent to guests without confirmation.**

- **AI lock (since 1.14.0):** option **"Allow AI features"** (Options → AI assistant). Off = every AI call is rejected – centrally in the integration, so also via actions, WebSocket, push buttons and webhook. The cards grey out ✨ Suggestion and 📚 Build knowledge and show "🔒 AI locked". **Still usable without AI:** knowledge base, learning from sent replies, history import, daily briefing, gap report, sending messages.

- **Flow:** new guest message (webhook) → draft via `ai_task.generate_data` (any provider, e.g. Google Gemini) → push to the chosen phones with **Send / Edit / Ignore**; if a new arrival time is detected, also **"Apply arrival HH:MM"**.
- **No invention:** only facts from knowledge, booking, occupancy and HA state are allowed. Unknown items are marked `[OFFEN: …]`, reported as knowledge gaps and block sending via push.
- **Knowledge base** (stored in HA, card `custom:smoobu-assistant-card`): topic + text, status active/suggestion/off, **confidential** = never sent to the AI.
- **Learning:** every sent reply (card, push, directly in Smoobu) is stored with the guest message before it; new suggestions follow the most similar examples (local BM25 search). `smoobu.assistant_import` imports the history, `smoobu.assistant_build_knowledge` suggests knowledge entries from it.
- **Context:** booking, occupancy before/after (early check-in / late check-out), selectable HA entities (heating, door, outdoor temperature) – problem reports are pushed as **urgent** with a hint.
- **Extra tasks (options):** daily briefing push, daily report of unbookable gaps (minimum stay) with a button to adjust.
- **Entities/actions:** `sensor.smoobu_assistant_open_suggestions`, `smoobu.assistant_suggest`, WebSocket `smoobu/assistant/*`.
- **Style profile (since 1.22.0b1):** in the assistant under **"Profile"** the AI summarises how you write and decide (tone, length, when you say yes/no). Via **"Evaluate now"** or – switch **"Style profile every 3 months"**, off by default – automatically on Sundays at 03:47, at the earliest 3 months after the last run and only with at least 3 new replies of your own (otherwise skipped, no cost). The result is a **suggestion**; the assistant only uses it after you accept it. While a suggestion is open, **"Waiting for you"** (category Messages, for everyone with the right "Replies and AI suggestions") reminds you of it – with preview, **"Apply"** and **"Discard"** (since 1.22.3). "Profile" shows the **next automatic run** (or why none is scheduled) and the tokens per run.
- **Privacy:** only when AI is allowed are guest messages and booking data sent to the chosen AI provider (confidential knowledge entries never). What exactly is set by the **privacy level** (since 1.18.0b6, see below).

#### Privacy level for the AI (since 1.18.0b6)

Option **"Privacy level"** (Options → AI assistant, or settings card → AI assistant → Privacy). If the option is missing (existing installation), **Standard** applies.

| Level | What goes to the AI | Loss |
|---|---|---|
| **Standard** (recommended) | Guest names as placeholders (`[GAST_VORNAME]`, `[GAST_NAME]` …), restored locally after the reply. Address, postcode/town, licence plate, date of birth and ID number redacted. Relative dates ("Fri, in 3 days", `[ANREISE]` in the draft, replaced locally). Names in learning examples (via the example's booking), the history and status entities (current and upcoming guests) are replaced too. | practically none |
| **Strict** | like Standard, plus only 2 messages of history, no channel and payment status | small |
| **Maximum** | only the protected guest message and the knowledge base – no booking data, no history, no examples, no status entities | high: more generic replies, tone no longer yours, times and problems stay `[OFFEN]` |
| **Custom** | every switch individually, with a description of the loss | depends |

- **Own names** (default: words of the account name) are never replaced, e.g. your signature.
- **"What goes to the AI?"** in the settings card: "Last AI request" shows the exact text sent (memory only, empty after a restart), "Dry run next booking" builds the text for the current/next booking without calling the AI (works with AI locked too). WebSocket `smoobu/assistant/preview`.
- **Limits:** only **known** names from the Smoobu bookings are replaced. Other names in free text (companions, children) and anything without a pattern (e.g. "my son has a nut allergy") remain. The AI has to read the guest message to reply. **This is not fully anonymous.** Pseudonymised data is still personal data under GDPR; a cloud provider needs a data processing agreement. Only a local AI (e.g. Ollama as an `ai_task` entity) keeps everything in the house.
![Dry run: what would go to the AI](https://raw.githubusercontent.com/Grunor/ha-Smoobu/main/docs/screenshots/datenschutz_probelauf.png)

---

### Lexware Office (since 1.20.0)

Optional module for the [Lexware Office Public API](https://developers.lexware.io/docs/) (according to Lexware plan **XL** and up). Enable it in the settings tab **"Lexware"** (or the last step of the options dialog) with the API key from Lexware (Add-ons → Public API). Without XL everything can be tried in **test mode** with sample articles – nothing is sent.

- **Lines:** per channel group (direct/portal) a list of rules. Each rule = one Lexware article (name, unit, tax rate from Lexware) with quantity (flat, per night, per person/extra person, per child, per dog with cap …), optional condition (e.g. only up to 14 nights) and price from the article or the **remainder of the booking price** – so the total always matches Smoobu. "Use template" creates a typical holiday-rental invoice. Placeholders `[Portal]`, `[n]`, `[Nächte]`, `[Fällig]`, `[Betrag]`, `[Anzahlung]` are replaced by the integration.
- **Invoice:** button "Create draft invoice" in the booking details → preview (quantities, prices, dogs, total discount, company, contact) → Lexware receives a **draft**; finalising happens in Lexware. Invoice date = today, **due on arrival day** (Lexware shows it as open, not overdue, until arrival). Private guests gross, companies net (configurable); for companies the guest becomes the contact person.
- **Adjust line items (since 1.23.0b3):** in the preview **✕** removes a line. Pick a Lexware item below the list and tap **"＋ Line"** – then change quantity and price in its row. Default: the line is **included in the booking price** (the remainder line, e.g. accommodation, shrinks, the total stays the Smoobu price). With the tick **"on top of booking price"** it increases the invoice amount (example: charge a 30 € long-stay final cleaning afterwards). Only for this draft – the rules in the settings stay unchanged.
- **Contact:** looked up by name (company name for companies), exact matches only; several → choice in the preview; otherwise a new customer.
- **Payments:** sync via webhook (public HTTPS URL, e.g. Nabu Casa) and hourly. Due deposit = deposit from Smoobu, otherwise 50 % (configurable). Notices in "Waiting for you" and push "Invoices & payments": deposit missing after n days (cancellation possible – the integration never cancels on its own), balance open on arrival day, draft not finalised, invoice missing.
- **Meaning of "paid"** (also without Lexware): per channel group "payment received" or "invoice issued" by hand – with Lexware automatically "payment according to Lexware" or "invoice issued according to Lexware" (Lexware → Smoobu only).
- **Permission:** "Create invoices (Lexware)"; the payment status is visible to everyone who may see "Finances".
- **Invoices written in Lexware (since 1.22.0b1):** invoices you write directly in Lexware are matched to the booking automatically (contact name = guest name, invoice date fits the stay, with several candidates the one with the Smoobu amount) and tracked like your own drafts. If the match is not unique (e.g. company invoice), use **"Link invoice from Lexware"** in the booking details.
- **Address (since 1.22.0b1):** taken from the guest record in Smoobu (the booking itself has none). If missing, enter it in the booking details – it is stored in Home Assistant (Smoobu does not allow changing it via the API). Contacts whose billing address only has a country are completed; existing addresses in Lexware are never overwritten.
  **Address search** (since 1.22.0b1): postcode and town are completed while typing (offline); streets only with the switch **"Online address search"** (OpenStreetMap, off by default).
- **Company invoices (since 1.22.0b2):** if the invoice is addressed to a company instead of the guest, the integration cannot find it on its own. Once per company use **"Assign invoice from Lexware"** in the booking details – after that it recognises the Lexware contact, also for returning guests.
- **Several documents per booking (since 1.22.0b5):** down-payment and final invoice, further invoices (e.g. extras) and credit notes are assigned to the booking and added up. If the total differs from the Smoobu price, a task appears in **"Waiting for you"**. Cancellations with a credit note do not count as a difference.
- **Change price (since 1.22.0b1):** ✎ next to the price in the booking details – direct bookings only (the portal would overwrite portal prices).
- **Statistics (since 1.22.0b3):** in Finance below the channel table – open items, payment behaviour, reconciliation Smoobu ↔ Lexware (bookings without invoice, invoices without booking, amount ≠ Smoobu price), income per month, invoice lines, cancellations/credit notes and VAT according to Lexware.
- **Invoices without booking in "Waiting for you" (beta, since 1.24.0):** once a day the integration reconciles the current year. If there are Lexware invoices without an assigned booking (e.g. company invoices), a single task with the count appears under **Invoices** (right Finance). The list is in Finance → Lexware statistics → reconciliation; assign in the booking details of the matching booking with **"Assign invoice from Lexware"**. The task can be ticked off and only returns when the count changes. No setting of its own – on as soon as Lexware is on.

#### Setup step by step
1. **API key:** create it in Lexware under Extensions → Public API (XL plan), enter it in the settings, switch the module on (General & polling → Modules).
2. **Create articles in Lexware** (Articles → New article, type service; clarify tax rates with your tax advisor):
   - **Overnight stay** – unit "night". The price does not matter if the line gets "remainder of Smoobu price".
   - **Final cleaning** – unit "flat rate" (short/long stay separately via condition "up to/from n nights" if needed).
   - Optional: **extra person** (per night), **child**, **dog cleaning**, **wall box charging** (kWh).
   - For **portal bookings** a flat rate, e.g. "Overnight stay [n] person(s) via [Portal]" – placeholders in the article name are replaced.
3. **"Test connection & load articles".**
4. **Assign lines:** "Apply template", pick the article per line. **Price per line:** "article price" always uses the Lexware price, whatever the booking costs in Smoobu. "Remainder of Smoobu price" uses the booking price minus all other lines – example: Smoobu €131 for 2 nights, cleaning €15 → stay 2 × €58. Exactly one line (usually the stay) should be "remainder", otherwise the total may differ from Smoobu; the preview shows the difference in red.
5. Set **"Meaning of paid"** to "… according to Lexware (automatic)" – the tick in Smoobu then comes from Lexware. **"Payment according to Lexware"** sets it only once Lexware marks the invoice as paid (recommended if you reconcile payments in Lexware). **"Invoice issued according to Lexware"** sets it when the invoice is finalised (e.g. when a portal collects the money).
6. **Existing invoices:** the integration assigns invoices from the moment it is switched on; older bookings are assigned afterwards, company invoices once by hand (see above).

![Lexware: invoice in the booking details](https://raw.githubusercontent.com/Grunor/ha-Smoobu/main/docs/screenshots/lexware_rechnung.png) ![Lexware: preview](https://raw.githubusercontent.com/Grunor/ha-Smoobu/main/docs/screenshots/lexware_vorschau.png)

![Draft invoice – add/remove lines](https://raw.githubusercontent.com/Grunor/ha-Smoobu/main/docs/screenshots/lexware_positionen.png)


### Photo documentation for cleaning (since 1.22.0)

Settings → Cleaning & access → Photo documentation; both parts can be switched on separately (off by default). **Issues:** report damage, dirt, missing items/theft, defects with photos from the cleaning board; management approves in "Waiting for you" → internal note on the Smoobu booking and a note on the guest shown at future bookings. **Cleaning checkpoints** per unit, optionally with a reference photo and optionally mandatory before "done". Photos are downsized and stored only in Home Assistant, visible to those who may assign cleanings and to the person who took them; retention adjustable. Discarded reports (e.g. a test) can be **"Deleted permanently"** in the booking details ("Settings" right, since 1.22.2). Optional AI assessment / comparison with the reference photo (off by default).

**Checklist without photos (since 1.23.0b1):** untick **📷** on a checklist item (default on = with photo). Such items (e.g. "Windows closed", "Heating at 17 °C") are only ticked in the 📸 dialog; with "Checklist mandatory before 'Done'" they must be ticked too.

**Supplies empty (beta, since 1.23.0b1):** switch **"Report empty supplies"** (off by default) and the list **"Supplies"** below it (one per line, prefilled with toilet paper, washing-up liquid, bin bags, coffee, soap, dishwasher tabs; max. 30). The cleaner picks e.g. "Coffee" in the 📸 dialog and taps **"Report empty"** → "Waiting for you" (category Cleaning) shows "🧻 Coffee is empty" to everyone with the right "Assign cleaning"; **"Refilled"** closes it. At most one open task per item and property; completed ones are deleted after 30 days. Requires the Cleaning module; works without the two photo switches.

![Photo documentation – checklist and supplies](https://raw.githubusercontent.com/Grunor/ha-Smoobu/main/docs/screenshots/fotodoku_dialog.png) ![Photo documentation – approval](https://raw.githubusercontent.com/Grunor/ha-Smoobu/main/docs/screenshots/fotodoku_freigabe.png)


### Annual tax report (beta, since 1.23.0b1)

**Finance** page → button **"🧾 Annual report <year>"** at the top right. The year comes from the selected period (e.g. set the filter "Year" to 2026). A CSV file is downloaded right away (semicolon-separated, opens in Excel) – nothing to switch on, nothing is stored or sent.

- **Content:** per month and per channel: occupied nights, arrivals, gross revenue, commission + fees, net revenue, tourist tax, cancellations with a price; **VAT** only if VAT is set up (standard taxation), **variable costs** only with the Costs module; plus a total row.
- **Assignment:** as in Finance, per night to its month (a stay from 30 Dec to 3 Jan counts half in each year); cancellations with a price in the month of the planned arrival. No guest names.
- **Right:** "View finance, statistics and prices". With "All properties" in the header bar the report covers all properties.
- **Note:** based on Smoobu bookings, not on payments received – it does not replace bookkeeping (e.g. Lexware) but helps reconcile it.

![Finance – annual report](https://raw.githubusercontent.com/Grunor/ha-Smoobu/main/docs/screenshots/finanzen_jahresbericht.png)


### Small additions 1.23.0b2 – setup

- **Airbnb reminder (beta, since 1.24.0b2):** same place, switch **"Airbnb reminder"** (off by default). For each Airbnb stay from arrival under **Invoices**: "Download Airbnb fee invoice" (service fee invoice, e.g. for bookkeeping) – tick off with **"Done"**.
- **FeWo-direkt reminder (beta):** Settings → General & polling → task board → switch **"FeWo-direkt reminder"** (off by default). For every stay via FeWo-direkt/Vrbo/HomeAway, two tasks appear under **Invoices** in "Waiting for you" from arrival: "Download fee invoice" and "Check payment request in the portal" – tick each off with **"Done"** (applies to all users). Requires the right "View finance, statistics and prices".
- **Invoice tasks only with finance right:** the **Invoices** category in "Waiting for you" (e.g. "Not marked as received", Lexware hints, open payments) is now only shown to users with the right "View finance, statistics and prices" – no longer to cleaners. Nothing to set up.
- **Observation period after a price change:** Settings → Prices & channels → Last-minute → **"Observation period after price change"** (default **7 days**, 0 = off). After applying a recommendation (or a last-minute price) there is no new recommendation for the changed days during this period; the month shows "hold – observation period until …". Undone changes don't count. Note: last-minute already looks at a rolling window of the next days ("last-minute window"), the month rating at the whole month.
- **Booking without arrival time:** in the calendar "＋" → booking, just leave "Arrival time (optional)" empty. If your Smoobu account requires a time, the integration enters the **default check-in time** (Settings → General & polling) and writes "Ankunftszeit noch offen (eingetragen: 16:00)" into the notice. Change the real time later in the booking details.
- **Lexware – add e-mail:** when creating a draft invoice for an existing **guest** contact, the e-mail from Smoobu is added if missing – as an **additional** address in a free category (private, other, business, office); existing e-mails stay. The integration avoids two addresses in one category because Lexware locks such contacts for API updates. Company contacts are not changed. Nothing to set up.
- **Guest guide – form of address:** with exactly **one** guest the guide uses the singular German "du/dein", otherwise "ihr/euer" (only the integration's fixed texts; your own texts stay as written).
- **Guest guide – checkable "Before you leave":** guests can now tap and tick the departure checklist (editor → departure → checklist, one item per line). Stored only on their phone, nothing is sent to you.
- **Guest guide – day trips:** if a place has a link to a **homepage**, "Website" is shown plus "Map" (from address or name). Map links (Google Maps, Apple, OSM, komoot …) stay "Map".
- **Guest guide – review & social media:** editor → **"Review & social media"**: review link (e.g. Google Business Profile → "Ask for reviews" → copy link), Instagram, Facebook, website – all optional, `https://` only. Shown as buttons under **Contact**; the review link additionally from departure day as "⭐ Write a review" in the departure section.

![Waiting for you – Airbnb and FeWo-direkt reminders](https://raw.githubusercontent.com/Grunor/ha-Smoobu/main/docs/screenshots/wartet_rechnungen.png)


### Automatic messages (beta, since 1.24.0b1)

Settings → tab **"AI assistant"** → **"✉️ Automatic messages"**: main switch (default **off**), rules below. Complements Smoobu's own automation. No AI and no cost – unless you switch on the AI translation below. **Requirement:** the integration's Smoobu API key may send messages (as when replying in the assistant); `{gaestemappe}` needs the guest guide switched on.

- **Create a rule:** pick a template (**booking confirmation with guest guide**, **payment reminder**, **thank you after departure**) or "Empty rule". Per rule: name, **trigger** (new booking, cancellation, payment open X days after booking, X days before arrival, arrival day, departure day, X days after departure), **days** and **time** (for date triggers), filters **channel group** (all/direct/portals), **channels** (empty = all), **dog** (any/with/without), **language** (all/German only/non-German only), **text** and optionally an English text for non-German guests.
- **Placeholders:** `{vorname}` (first name) `{nachname}` `{name}` `{portal}` `{wohnung}` (property) `{anreise}` `{abreise}` `{naechte}` (nights) `{personen}` `{erwachsene}` `{kinder}` `{hund}` `{preis}` `{offen}` (open amount) `{gaestemappe}` (personal guest guide link if enabled – the guide is then not sent automatically in addition), `{tuercode}` (door code of the booking). Only an admin can change rules with `{gaestemappe}` or `{tuercode}`.
- **👁 Preview** shows the text for the next matching booking (without sending), otherwise an example.
- **📲 Test to me (since 1.24.0):** sends exactly this text as a push to the recipients of the push type **"Guest message"** (Settings → Notifications) – **never to the guest**, nothing is marked as sent. Without recipients you get a hint. Right: Settings.
- **What happens:** every 10 minutes the integration checks due messages and sends them **directly** via Smoobu – **at most once** per rule and booking, only for due times **after the rule was activated** and at most 2 days old (nothing retroactive).
- **Keeping an eye on it:** if the same text is already in the Smoobu conversation (e.g. from Smoobu's own automation), it is not sent twice (log: "vorhanden"). If sending fails, the integration keeps trying (2 days), reports it in the "Warnings" sensor and as task **"Automatic message not sent"** in "Waiting for you" (Messages).
- **Example:** trigger "X days before arrival", 3 days, 10:00, direct bookings only, text "Hi {vorname}, three days to go – all info: {gaestemappe}".
- **Other languages via AI (switch, off by default, since 1.24.0b2):** below the rules. For guests who speak neither German nor English, the AI translates the **template** (text with placeholders only, no guest data) once per language and caches it; about 300–800 tokens per translation. Off: English text, otherwise German. Requires AI set up in the "AI assistant" tab.
- **Guest guide off:** if a rule contains `{gaestemappe}` but the guest guide is switched off, the message is **not** sent (no empty link) – hint in the preview and a task in "Waiting for you".
- **Tip:** don't set up the same message in Smoobu **and** here; Smoobu rules can move here step by step later.

![Automatic messages – rules and preview](https://raw.githubusercontent.com/Grunor/ha-Smoobu/main/docs/screenshots/automatische_nachrichten.png) ![Waiting for you – failed message and style profile](https://raw.githubusercontent.com/Grunor/ha-Smoobu/main/docs/screenshots/wartet_nachrichten.png)


### Occupancy optimizer (beta, since 1.22.0)

For several **equivalent** units. Settings → General & polling → Occupancy optimizer: build groups, pick goal and mode. Goal "avoid gaps" moves direct bookings so no unsellable nights remain between bookings; goal "compact" fills the chosen unit first and keeps the others free as long as possible (accepting short gaps only up to "gap as compromise up to", default 1 night); optionally gaps are weighted by your occupancy per weekday (last 12 months). Same dates, same price, direct bookings only, never shortly before arrival; the integration re-reads Smoobu to verify. Mode "suggestions" (in "Waiting for you") or "automatic" (daily and after new bookings, push per move), optional guest message. Optionally the AI **reviews the rules** monthly or quarterly from figures only (no guest data) and puts suggestions into "Waiting for you" – nothing changes unless you accept it. Below the switch you see the next automatic run and the last check (since 1.22.0b7).

### Guest guide (since 1.21.0)

> Enable under Settings → tab **"Guests"** → guest guide. Requirement: Home Assistant must be **reachable from outside** (external URL, e.g. Nabu Casa) – HA serves the page itself, without login, only via the personal link.

- **Link per booking** (32 random characters), valid from booking until 7 days after departure; sent automatically via Smoobu message X days before arrival (default 0 = off) or placeholder `{{ gaestemappe }}` in your replies. **Only admins** can switch on sending and create a link in the booking details. Only a hash is stored: the link is visible once, after that you need a new one; links already sent stay valid.
- **Door code and Wi-Fi** are deliberately not on the page because it is reachable without login. Send them by Smoobu message: automatic message with `{tuercode}` (rule "X days before arrival") and the Wi-Fi details in the text, or `{{ turcode }}` in a reply.
- **Content per property** in the editor: colour, cover photo, welcome, sections on/off and order, arrival with photos, weather entity, how-tos, house rules, surroundings by category, custom sections, FAQ, extras, PayPal.me name, direct booking link, contact/emergency. **Preview** per property with a sample guest and selectable phase.
- **Phases:** before arrival (countdown, arrival), during the stay (feedback, how-tos), departure day (checklist, "we have left", payment, come back).
- **When the guest taps:** feedback and requests arrive as an **internal message** in the Smoobu conversation (invisible to the guest) plus a push; photos stay in HA. "We have left" sets the departure time in Smoobu and notifies you and the cleaner. Nothing is booked automatically.
- **Language:** German/English from your texts, every other booking language is translated by your AI (once, cached).
- **Own domain (since 1.22.0b1):** enter e.g. `https://guests.my-holiday-flat.com` under "Own address" – all links then show it instead of the Home Assistant URL. The domain must point to Home Assistant: with **Nabu Casa** add a **custom domain** (Settings → Home Assistant Cloud → Remote access) and create the `CNAME`/`TXT` records it shows at your domain provider; with your own **reverse proxy** forward only `/api/smoobu/mappe/`. Note: with the Nabu Casa domain the whole Home Assistant (login page) is reachable under it – use a reverse proxy to expose only the guest guide.

![Guest guide before arrival](https://raw.githubusercontent.com/Grunor/ha-Smoobu/main/docs/screenshots/gaestemappe_vor.png) ![Guest guide during the stay](https://raw.githubusercontent.com/Grunor/ha-Smoobu/main/docs/screenshots/gaestemappe_aufenthalt.png) ![Guest guide on departure day](https://raw.githubusercontent.com/Grunor/ha-Smoobu/main/docs/screenshots/gaestemappe_abreise.png)
![Guest guide editor](https://raw.githubusercontent.com/Grunor/ha-Smoobu/main/docs/screenshots/einstellungen_gaestemappe.png)

### Events

Every webhook event is fired on the Home Assistant event bus as **`smoobu_event`**.

| Field | Content |
|---|---|
| `action` | `newReservation`, `updateReservation`, `cancelReservation`, `deleteReservation`, `newMessage`, `onlineCheckInUpdate`, `updateRates` |
| `reservation_id` | Booking ID (for `newMessage` the ID of the related booking) |
| `apartment_id`, `apartment` | Apartment |
| `guest_name` | Guest name |
| `arrival`, `departure` | Arrival and departure date |
| `channel` | Booking channel |
| `data` | Payload from Smoobu, note without the door code line. For bookings it also contains the guest's contact details |
| `config_entry_id` | Smoobu account in Home Assistant |

After every event (except `updateRates`) the integration refreshes all entities immediately.

**Guest guide (since 1.21.0):** `smoobu_gast_abgereist` (`buchung_id`, `wohnung_id`, `zeit`), `smoobu_gast_rueckmeldung` (`buchung_id`, `wohnung_id`, `art`, `text`, `kommentar`) – e.g. to lower the heating when guests have left.

---

### Examples

#### Push notification for a new booking

```yaml
# Purpose: Instant push notification as soon as Smoobu reports a new booking.
# Triggered by the webhook event of the Smoobu integration (real time, no polling).
alias: rental_booking_new_push
description: "Changelog:\nV1.0: Push for new Smoobu booking"
mode: queued  # process several bookings arriving shortly after each other one by one
triggers:
  - alias: "Trigger: Smoobu reports a new booking"
    trigger: event
    event_type: smoobu_event
    event_data:
      action: newReservation
actions:
  - alias: "Action: push with guest, period and channel"
    action: notify.mobile_app_your_phone
    data:
      title: "New booking"
      message: >-
        {{ trigger.event.data.guest_name }}:
        {{ trigger.event.data.arrival }} – {{ trigger.event.data.departure }}
        ({{ trigger.event.data.channel }})
      data:
        tag: smoobu_booking  # a new notification replaces the previous one on the phone
```

#### Push notification for a cancellation

```yaml
# Purpose: Notice on cancellation, e.g. to check planned pre-heating.
alias: rental_booking_cancel_push
description: "Changelog:\nV1.0: Push for Smoobu cancellation"
mode: queued
triggers:
  - alias: "Trigger: Smoobu reports a cancellation"
    trigger: event
    event_type: smoobu_event
    event_data:
      action: cancelReservation
actions:
  - alias: "Action: push with guest and period"
    action: notify.mobile_app_your_phone
    data:
      title: "Booking cancelled"
      message: >-
        {{ trigger.event.data.guest_name }}
        ({{ trigger.event.data.arrival }} – {{ trigger.event.data.departure }})
```

#### Welcome message on arrival day

```yaml
# Purpose: Send a personal message to the guest at 10:00 on arrival day.
# Booking ID and first name come from the attributes of the "Arrival today" binary sensor.
alias: rental_guest_welcome_message
description: "Changelog:\nV1.0: Welcome message on arrival day"
mode: single
triggers:
  - alias: "Trigger: daily at 10:00"
    trigger: time
    at: "10:00:00"
conditions:
  - alias: "Check: Is a guest arriving today?"
    condition: state
    entity_id: binary_sensor.smoobu_apartment_arrival_today
    state: "on"
actions:
  - alias: "Action: send message to the guest via Smoobu"
    action: smoobu.send_message
    data:
      reservation_id: "{{ state_attr('binary_sensor.smoobu_apartment_arrival_today', 'buchungs_id') }}"
      subject: "Welcome"
      message: >-
        Hi {{ state_attr('binary_sensor.smoobu_apartment_arrival_today', 'vorname') }},
        we are looking forward to your stay! The apartment is ready from 4 pm.
```

#### Query the bookings of a month in a script

```yaml
# Purpose: Get all arrivals in December and report the count.
# get_reservations returns response data → store it in response_variable.
alias: script_smoobu_bookings_december
sequence:
  - alias: "Action: get bookings with arrival in December"
    action: smoobu.get_reservations
    data:
      arrival_from: "2026-12-01"
      arrival_to: "2026-12-31"
    response_variable: result
  - alias: "Action: report the count via push"
    action: notify.mobile_app_your_phone
    data:
      message: "December: {{ result.count }} bookings"
```

#### Changeover as cleaning reminder

```yaml
# Purpose: On the morning of a changeover day, remind about cleaning between check-out and check-in.
alias: rental_cleaning_changeover_reminder
description: "Changelog:\nV1.0: Reminder on changeover"
mode: single
triggers:
  - alias: "Trigger: daily at 08:00"
    trigger: time
    at: "08:00:00"
conditions:
  - alias: "Check: Is today a changeover day?"
    condition: state
    entity_id: binary_sensor.smoobu_apartment_changeover_today
    state: "on"
actions:
  - alias: "Action: push to the cleaning team"
    action: notify.mobile_app_your_phone
    data:
      title: "Changeover today"
      message: "Schedule cleaning between 11 am and 4 pm."
```

---

### Webhook

The integration sets up the webhook itself on startup:

1. It registers a Home Assistant webhook with a random ID (`POST` only).
2. If Home Assistant Cloud is active, it creates a **Nabu Casa cloudhook**. Otherwise it uses the **external HTTPS URL** of Home Assistant.
3. It registers the URL via the Smoobu API (`/api/users/webhooks`). An identical URL that is already registered is detected and not added twice.

**If automatic registration fails,** a notification with the URL appears in Home Assistant. Enter this URL in Smoobu under **Settings → API** as webhook URL. The URL is also available in the `url` attribute of `sensor.smoobu_webhook`.

If the webhook is turned off in the options or the integration is deleted, the registration at Smoobu and the cloudhook are removed again.

---

### Privacy and security

- API key and secret are stored in the Home Assistant config entry, not in YAML files.
- Guest data (name, notes) is stored in entity attributes and therefore also in the Home Assistant **history**. If you don't want that, exclude the affected entities from the recorder. Since 2.0.0, email and phone are no longer in entities or attributes.
- **Door codes (since 2.0):** only admins can see codes, and there are no sensors for them any more. In message texts everyone else sees "••••" instead of every number that has the length of a door code (including years and prices; full dates stay readable). In the overview, sensors, learning examples, AI suggestions and push messages this applies to admins too; they see the full text in the booking details. Tip: with a 6-digit code, hardly any other numbers are masked.
- The **diagnostics download** redacts credentials, the webhook URL and all guest data.
- **Cleaning data (staff):** for each completed cleaning the cleaning board stores **who** cleaned and who checked it off, plus date, property and duration – no guest names. For employed cleaners this is employee data: tell them that and why it is recorded (scheduling, payroll, cost per stay; Art. 13 GDPR). After the **"Keep person for"** period (Settings → Cleaning & access → Privacy, default **10 years** = tax retention), the person automatically becomes **"Unknown"**; statistics stay. Open, unfinished entries expire after 60 days.
- You, as operator of the Home Assistant installation, are the **controller** under GDPR. The integration stores everything locally in Home Assistant; data only goes to Smoobu itself and – if enabled – to the chosen AI provider (see privacy level).
- **Lexware:** for invoices the guest's name, address, e-mail, phone, period and price are sent to Lexware Office – only on button press. Invoice data never goes to the AI. The API key is stored in the options and never sent to the dashboard cards.
- **Guest guide:** the page is reachable without login via the personal link. It contains no door code, Wi-Fi password or device states and controls nothing; only a hash of the link is stored. It does show the first name, travel dates and your texts – do not put codes into arrival or custom texts. Guest photos stay in HA (access with "see guest data") and are deleted after 90 days. For other languages **your texts** (not guest names) are sent to the AI.
- **Returning guests:** preferences/preferred temperature only with the guest's consent, stored locally, deletable, deleted automatically after 3 years without a stay.
- **Photo documentation (since 1.22.0b1):** photos and reports stay in Home Assistant, access is checked against permissions, and they are deleted after the configured period. For employed cleaners the duty to inform applies here too (Art. 13 GDPR). Photos only go to the AI provider if AI evaluation is switched on.
- **Addresses (since 1.22.0b1):** the integration reads the address from the Smoobu guest record and stores addresses you enter locally in Home Assistant. The **online address search** is off by default; when on, the typed address parts (no names) are sent from Home Assistant to photon.komoot.io (OpenStreetMap).
- Smoobu does not sign webhooks. The integration therefore relies on the secret, random webhook URL and only accepts events whose Smoobu user ID matches the configured account. Other IDs are rejected with `403`.
- Do not share the webhook URL. If in doubt: turn the webhook off and on again in the options, which creates a new URL.

---

### Troubleshooting

| Problem | Cause / solution |
|---|---|
| Setup reports "Invalid key/secret" | Key/secret copied incorrectly, secret regenerated, or key deleted. Create a new key. The signature depends on the time: the Home Assistant system clock must be correct (max. 5 min deviation). |
| Guest names empty, `binary_sensor.smoobu_guest_data_missing` is on | The API key lacks the "Guest Data (PII)" option. Enable it in Smoobu or create a new key with this option. |
| `sensor.smoobu_webhook` = `manuell` | Automatic registration was rejected. Enter the URL from the `url` attribute in Smoobu. |
| `sensor.smoobu_webhook` = `aus` | Webhook disabled in the options, or no HTTPS URL available (Nabu Casa not logged in, no external URL set). |
| Changes arrive late | Without the webhook only the polling interval applies (default 10 min). |
| Error `429` in the log | Smoobu rate limit (700 requests/minute) reached. Increase the polling interval or reduce "Fetch details for next n bookings". |

**Debug log:** Settings → Devices & services → Smoobu → **Enable debug logging**, repeat the action, download the log. Alternatively in `configuration.yaml`:

```yaml
# Verbose logging for the Smoobu integration only
logger:
  logs:
    custom_components.smoobu: debug
```

---

### Technical details

**Signature** according to [docs.smoobu.com](https://docs.smoobu.com/):

```
canonical = METHOD \n PATH \n QUERY \n TIMESTAMP \n NONCE \n SHA256_HEX(body) \n API_KEY
X-Signature = Base64( HMAC-SHA256(secret, canonical) )
```

- `QUERY`: parameters sorted alphabetically, keys and values RFC 3986 encoded, without `?`
- `TIMESTAMP`: ISO 8601 UTC, e.g. `2026-04-01T12:00:00Z`
- `NONCE`: new UUID v4 per request
- Headers: `X-API-Key`, `X-Timestamp`, `X-Nonce`, `X-Signature`

**Endpoints used:** `GET /api/me`, `GET/POST /api/rates`, `GET /api/apartments`, `GET /api/apartments/{id}`, `GET/POST /api/reservations`, `GET/PUT/DELETE /api/reservations/{id}`, `GET /api/guests/{id}`, `POST /booking/checkApartmentAvailability`, `GET /api/reservations/{id}/messages`, `POST /api/reservations/{id}/messages/send-message-to-guest`, `POST /api/reservations/{id}/messages/send-message-to-host`, `GET/POST /api/users/webhooks`, `DELETE /api/users/webhooks/{id}`.

**Data retrieval:** One coordinator per account loads all bookings in the window [today − days back, today + days ahead], excluding cancellations. Apartment details are refreshed every 24 h. Details of the current and next bookings are cached and only fetched again when `modifiedAt` changes. If a calendar card scrolls beyond the window, the calendar queries Smoobu directly.

**Type:** `iot_class: cloud_push`, `integration_type: service`, dependencies `http`, `webhook`, `websocket_api` (required), `cloud`, `ai_task`, `recorder`, `energy` and others (optional). No additional Python packages.

---

### Changelog

All changes are listed in [CHANGELOG.md](CHANGELOG.md) and under [Releases](https://github.com/Grunor/ha-Smoobu/releases).

---

## Hilfe & Mitmachen / Support & contributing

- **Fragen / Questions:** [Discussions](https://github.com/Grunor/ha-Smoobu/discussions)
- **Fehler, Wünsche / Bugs, ideas:** [Issue anlegen / open an issue](https://github.com/Grunor/ha-Smoobu/issues/new/choose) – bitte keine Schlüssel oder echten Gästedaten / no keys or real guest data
- **Sicherheitslücken / Vulnerabilities:** privat melden / report privately, see [SECURITY.md](SECURITY.md)
- **Mitentwickeln / Contributing:** [CONTRIBUTING.md](CONTRIBUTING.md) · [Verhaltenskodex / Code of conduct](CODE_OF_CONDUCT.md)

---

## Lizenz / License

MIT – siehe / see [LICENSE](LICENSE).

**Fremde Bestandteile / Third-party components**
- Schrift / font [Schibsted Grotesk](https://github.com/schibsted/schibsted-grotesk) (`www/fonts/`) – SIL Open Font License 1.1, Lizenztext / license text: `www/fonts/OFL.txt`
- Postleitzahlen / postal codes (`custom_components/smoobu/data/plz.json.gz`): [GeoNames](https://www.geonames.org/), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) – gekürzt auf PLZ und Ort / reduced to postal code and place
- Optionale Straßensuche / optional street search: [Photon](https://photon.komoot.io/) von / by komoot, Daten / data © [OpenStreetMap](https://www.openstreetmap.org/copyright)-Mitwirkende / contributors (ODbL) – nur abgefragt, nicht mitgeliefert / queried only, not bundled
