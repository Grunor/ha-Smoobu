# Changelog

Format je Version: deutsch, dann englisch. Versionierung nach [SemVer](https://semver.org/lang/de/): MAJOR = inkompatible Änderung (z. B. Entitäts-IDs), MINOR = neue Funktion, PATCH = Korrektur.
Format per version: German, then English. Versioning follows [SemVer](https://semver.org/): MAJOR = breaking change (e.g. entity IDs), MINOR = new feature, PATCH = fix.

Änderungen werden auf dem Branch `develop` unter „Unveröffentlicht“ gesammelt. Ein Release entsteht, sobald die Version in `custom_components/smoobu/manifest.json` erhöht und nach `main` übernommen wird. Beta-Versionen (z. B. `1.17.0b1`) werden direkt von `develop` als Pre-Release veröffentlicht.
Changes are collected on the `develop` branch under "Unreleased". A release is created as soon as the version in `custom_components/smoobu/manifest.json` is increased and merged into `main`. Beta versions (e.g. `1.17.0b1`) are published from `develop` as pre-releases.

## Unveröffentlicht / Unreleased

## 2.0.4 – 2026-12-30

Sicherheit (vierte Runde HACS-Review):

- **Türcodes in allen Nachrichtentexten verdeckt:** auch in der Vorschau „Was geht an die KI“, in Wissensdatenbank und Stilprofil, im Anfang offener Nachrichten in der Übersicht und im Hinweis „Hund“. Verdeckt wird direkt nach dem Laden, bevor Texte gekürzt werden.
- **Kein Erraten mehr:** Nicht-Admins sehen statt **jeder** Zahl mit der Länge eines Türcodes „••••“. Vollständige Datumsangaben bleiben lesbar. In Übersicht, Sensoren, Lernbeispielen, KI-Vorschlägen und Pushes gilt das für alle; den vollen Text sehen Admins in den Buchungsdetails.
- **Speichern und Senden:** Nicht-Admins können in Wissensdatenbank und Stilprofil keine Zahlen in der Länge eines Türcodes speichern. Verdeckte Texte überschreiben nie das Original, und „••••“ geht nicht an Gäste.

Security (fourth round of the HACS review):

- **Door codes masked in all message texts:** now also in the "what is sent to the AI" preview, the knowledge base and style profile, the beginning of open messages in the overview and the "dog" hint. Masking happens right after loading, before texts are shortened.
- **No more guessing:** non-admins see "••••" instead of **every** number that has the length of a door code. Full dates stay readable. In the overview, sensors, learning examples, AI suggestions and push messages this applies to everyone; admins see the full text in the booking details.
- **Saving and sending:** non-admins cannot save numbers with the length of a door code in the knowledge base or style profile. Masked texts never overwrite the original, and "••••" is never sent to guests.

## 2.0.3 – 2026-12-30

Sicherheit (dritte Runde HACS-Review):

- **Türcodes in Nachrichten:** Ein eingesetzter Code steht jetzt immer frei. Bisher ließ sich die Unkenntlichmachung für Nicht-Admins umgehen, wenn direkt vor oder hinter dem Platzhalter ein Zeichen stand (`x{{ turcode }}`). Zifferncodes werden auch in bereits gesendeten Nachrichten erkannt, wenn sie an Buchstaben hängen.
- **Neue Buchung:** Fehlermeldungen des Servers werden im Dialog als Text statt als HTML angezeigt.

Security (third round of the HACS review):

- **Door codes in messages:** a filled-in code now always stands on its own. Until now, the masking for non-admins could be bypassed by putting a character right next to the placeholder (`x{{ turcode }}`). Numeric codes attached to letters are now also recognised in messages that were already sent.
- **New booking:** server error messages are shown as text instead of HTML in the dialog.

## 2.0.2 – 2026-12-29

Sicherheit (zweite Runde HACS-Review):

- **Türcodes nur noch für Admins lesbar:** Die Aktionen `get_reservation(s)` liefern die Notiz ohne Türcode-Zeile. In Nachrichten (`get_messages`, Buchungsdetails, Posteingang, Lernbeispiele, Vorschläge) steht für alle anderen „••••“, ebenso im Sensor „Letzte Gästenachricht“. Die Suche in den Buchungen findet keine Codes mehr.
- **Türcode je Reinigungskraft (inkompatibel):** Ein Admin trägt den Code je Person in den Einstellungen ein (Reinigung & Zugang → Türcodes) und gibt ihn selbst weiter. Die Anzeige „Dein Türcode“ im Reinigungsboard entfällt. Codes kommen nur ins Schloss, wenn ein **Admin** die Reinigung zugewiesen hat – bestehende Zuweisungen bitte einmal neu vornehmen. Früher erzeugte Codes gelten weiter.
- **Einrichtung:** Der API-Schlüssel wird beim Eintippen verdeckt.
- **Behoben:** „Freie Zeiträume“ in der Übersicht zeigte nur Lücken bis 21 Nächte und sonst „Keine Lücken“. Jetzt erscheinen auch lange Zeiträume und die Zeit nach der letzten Buchung.

Security (second round of the HACS review):

- **Door codes readable by admins only:** the actions `get_reservation(s)` return the note without the door code line. In messages (`get_messages`, booking details, inbox, learning examples, suggestions) everyone else sees "••••", also in the "last guest message" sensor. The booking search no longer finds codes.
- **Door code per cleaner (breaking):** an admin enters the code per person in the settings (Cleaning & access → Door codes) and passes it on. "Your door code" on the cleaning board is gone. Codes only go into the lock if an **admin** assigned the cleaning – please reassign existing ones once. Codes created earlier stay valid.
- **Setup:** the API key is masked while typing.
- **Fixed:** "Free periods" in the overview only showed gaps of up to 21 nights and otherwise "No gaps". Long periods and the time after the last booking are now shown too.

## 2.0.1 – 2026-12-29

- **Behoben:** Nach dem Speichern zeigte die Einstellungskarte statische Türcodes leer an (gespeichert blieben sie). Wer danach das Schloss geändert hat, musste den Code neu eintragen.
- **Datenschutz:** Der persönliche Link zur Smoobu-Gäste-App ist aus Sensor und Attributen entfernt (`gaeste_app`). Der Hinweis „Hund“ enthält keine Teile der Türcode-Zeile mehr. Der Diagnose-Download schwärzt auch englische Nachrichtentexte und die Begleitnachricht der Gästemappe.

- **Fixed:** after saving, the settings card showed static door codes as empty (they stayed stored). Anyone changing the lock afterwards had to enter the code again.
- **Privacy:** the personal link to the Smoobu guest app is removed from sensor and attributes (`gaeste_app`). The "dog" hint no longer contains parts of the door code line. The diagnostics download also redacts English message texts and the guest guide's cover message.

## 2.0.0 – 2026-12-29

**Inkompatible Änderungen – bitte vor dem Update lesen.** Neue Hauptversion wegen entfernter Sensoren und Funktionen (Review für die Aufnahme in HACS). Neustart von Home Assistant nötig.

Sicherheit und Datenschutz (Rückmeldung aus dem HACS-Review):

- **Entfernt (inkompatibel):** Sensoren „Türcode aktueller/nächster Gast“, „E-Mail“ und „Telefon“ sowie die Attribute `email`, `telefon` und `smoobu_rohdaten`. Alte Einträge werden beim Start entfernt. Kalender ohne Telefon und E-Mail.
- **Gästemappe (inkompatibel):** Türcode, WLAN, Live-Werte und „Haus steuern“ sind von der öffentlichen Seite entfernt, das Ereignis `smoobu_gast_steuerung` entfällt. Diese Angaben werden beim Update aus den Einstellungen gelöscht – **WLAN-Zugang vorher notieren**.
- **Gästemappe:** Vom Link wird nur noch ein Hash gespeichert; bereits verschickte Links bleiben gültig. Neue Links und die Testansicht erzeugt nur ein Admin. Automatischer Versand bleibt möglich, Standard ist jetzt aus, einschalten kann ihn nur ein Admin.
- **Türcodes:** Stand und „Neu erzeugen“ nur für Admins; der Code wird in den Buchungsdetails nicht mehr angezeigt (er steht in der Smoobu-Notiz). Statische Codes sehen und ändern nur Admins.
- **Neu:** Platzhalter `{tuercode}` in automatischen Nachrichten.
- **Behoben:** Links aus automatischen Nachrichten gingen nach einem Neustart verloren; die Gästemappe wurde trotz `{gaestemappe}` in einer Regel zusätzlich verschickt.
- Die Türcode-Zeile der Smoobu-Notiz erscheint nicht mehr in Sensoren, Attributen, Kalender und Karten.
- Diagnose-Download schwärzt jetzt auch die Optionen (Lexware-Schlüssel, WLAN-Passwort, Türcodes, Benutzer).
- Dateiprüfungen für Fotos und Belege blockieren Home Assistant nicht mehr.

Oberfläche (komplett durchgesehen – Handy, Tablet, PC, hell und dunkel):

- **Übersicht:** „Wartet auf dich“ steht vorn (PC zweispaltig, Handy direkt nach den Gästen), keine leeren Kartenflächen mehr.
- **Handy:** Seiten- und Einstellungsreiter in einer Zeile zum Wischen; Buchungen als Liste mit Name und Betrag statt breiter Tabelle, mit Sortierung; Kennzahlen zweispaltig; lesbare Diagramme; nichts läuft mehr seitlich über; größere Tippflächen.
- **Einstellungen:** Die Leiste „Speichern“ bleibt sichtbar und verdeckt keinen Block mehr.
- **Lesbarkeit und Bedienung:** kräftigere Farben, keine Schrift unter 11 px, alle Felder beschriftet, Zeilen und Dialoge per Tastatur bedienbar.
- **Texte:** falsche Verweise und nicht übersetzte Stellen korrigiert (z. B. „Erlös-RevPAR“, „Direktbuchung“, Pfad zu den Last-Minute-Einstellungen).

**Breaking changes – please read before updating.** New major version because sensors and features were removed (review for inclusion in HACS). Restart of Home Assistant required.

Security and privacy (feedback from the HACS review):

- **Removed (breaking):** sensors "door code current/next guest", "email" and "phone", and the attributes `email`, `telefon` and `smoobu_rohdaten`. Old registry entries are removed on start. Calendar without phone and email.
- **Guest guide (breaking):** door code, Wi-Fi, live values and home control are removed from the public page, the event `smoobu_gast_steuerung` is gone. The update deletes these entries from the settings – **note your Wi-Fi details first**.
- **Guest guide:** only a hash of the link is stored; links already sent stay valid. Only an admin can create new links and the preview. Automatic sending is still possible, is now off by default and can only be switched on by an admin.
- **Door codes:** status and "renew" for admins only; the code is no longer shown in the booking details (it is in the Smoobu note). Only admins see and change static codes.
- **New:** placeholder `{tuercode}` (door code) in automatic messages.
- **Fixed:** links from automatic messages were lost after a restart; the guest guide was sent additionally despite `{gaestemappe}` in a rule.
- The door code line of the Smoobu note no longer appears in sensors, attributes, calendar and cards.
- The diagnostics download now redacts the options as well (Lexware key, Wi-Fi password, door codes, users).
- File checks for photos and bills no longer block Home Assistant.

Interface (complete review – phone, tablet, desktop, light and dark):

- **Overview:** "Waiting for you" comes first (two columns on desktop, right after the guests on the phone), no more empty card areas.
- **Phone:** page and settings tabs in one swipeable row; bookings as a list with name and amount instead of a wide table, with sorting; key figures in two columns; readable charts; nothing overflows sideways any more; larger touch targets.
- **Settings:** the "Save" bar stays visible and no longer covers a block.
- **Readability and operation:** stronger colours, no text below 11 px, all fields labelled, rows and dialogs usable by keyboard.
- **Texts:** wrong references and untranslated labels corrected.

## 1.24.0 – 2026-12-25

Stabiles Release – fasst die Betas 1.23.0b1–b3 und 1.24.0b1–b2 zusammen.

- **Automatische Nachrichten (BETA, Standard aus):** Regeln mit Auslöser, Uhrzeit, Filtern und Platzhaltern, Versand direkt über Smoobu, Vorlagen, Doppelt-Schutz, optionale KI-Übersetzung. Neu: **„📲 Probe an mich“** schickt den Text als Push an euch – nie an den Gast.
- **Lexware:** Rechnungsentwurf mit Positionen entfernen/hinzufügen; fehlende E-Mail im Kontakt ergänzen. Neu (BETA): **Rechnungen ohne Buchung** als Sammel-Aufgabe in „Wartet auf dich“ (täglicher Abgleich des laufenden Jahres).
- **Reinigung:** Prüfpunkte ohne Foto zum Abhaken, Verbrauchsmaterial leer melden (BETA).
- **Finanzen:** Jahresbericht für die Steuer als CSV (BETA); Rechnungen in „Wartet auf dich“ nur mit Recht Finanzen; Erinnerungen FeWo-direkt und Airbnb (BETA, Standard aus).
- **Gästemappe:** Du-Anrede bei einer Person, Abreise-Checkliste zum Abhaken, Webseite/Karte bei Ausflügen, Bewertungs- und Social-Media-Links.
- **Preise und Buchungen:** Beobachtungszeit nach übernommener Preisempfehlung (Standard 7 Tage); Buchung ohne Ankunftszeit.
- **BETA-Label entfernt** (Freigabe Betreiber): Offene Reinigungen anbieten, Arbeitszeiten, Anschrift, Türcode je Reinigungskraft, Stammgäste, Gästemappe, Lexware-Statistik, Foto-Dokumentation, Stilprofil, KI-Regelprüfung Optimierer.
- **Doku und Prüfung:** README (DE + EN) ergänzt, alle Screenshots neu mit Fantasienamen, neue CI-Prüfung „Datenschutz Screenshots“ (Texterkennung: E-Mail, IBAN, Telefon, Sperrnamen aus einem Secret).

Kein Neustart-Sonderfall, keine geänderten Entitäts-IDs, keine neuen Abhängigkeiten.

- **Automatic messages (BETA, off by default):** rules with trigger, time, filters and placeholders, sent directly via Smoobu, templates, duplicate protection, optional AI translation. New: **"📲 Test to me"** sends the text as a push to you – never to the guest.
- **Lexware:** draft invoice with removable/addable lines; missing e-mail added to the contact. New (BETA): **invoices without booking** as a single task in "Waiting for you" (daily reconciliation of the current year).
- **Cleaning:** checklist items without photo, report empty supplies (BETA).
- **Finance:** annual tax report as CSV (BETA); invoices in "Waiting for you" only with the Finance right; FeWo-direkt and Airbnb reminders (BETA, off by default).
- **Guest guide:** informal address for one guest, departure checklist, website/map for trips, review and social media links.
- **Prices and bookings:** observation period after an applied price recommendation (default 7 days); booking without arrival time.
- **BETA label removed** (maintainer approval): offer open cleanings, working hours, address, door code per cleaner, returning guests, guest guide, Lexware statistics, photo documentation, style profile, AI optimizer review.
- **Docs and checks:** README (DE + EN) updated, all screenshots re-rendered with made-up names, new CI check "privacy of screenshots" (OCR: e-mail, IBAN, phone, blocked names from a secret).

No special restart, no changed entity IDs, no new dependencies.

## 1.24.0b2 – 2026-12-20 (Beta)

- **Automatische Nachrichten:** zentraler Schalter „Andere Sprachen per KI übersetzen“ (Standard aus, nur die Vorlage, keine Gastdaten); Kanalauswahl als Häkchen; mit `{gaestemappe}` bei ausgeschalteter Gästemappe wird nicht gesendet (Hinweis in der Vorschau, Aufgabe).
- **Erinnerung Airbnb (BETA, Standard aus):** je Aufenthalt „Airbnb-Gebührenrechnung herunterladen“ unter Rechnungen.
- **Screenshots** der neuen Funktionen (automatische Nachrichten, Jahresbericht, Aufgaben, Foto-Dokumentation, Rechnungspositionen, Gästemappe); Demodaten mit Fantasienamen.

- **Automatic messages:** central switch "Translate other languages with AI" (off by default, template only, no guest data); channel selection as checkboxes; with `{gaestemappe}` and the guest guide switched off nothing is sent (hint in preview, task).
- **Airbnb reminder (BETA, off by default):** per stay "Download Airbnb fee invoice" under Invoices.
- **Screenshots** of the new features; demo data with made-up names.

## 1.24.0b1 – 2026-12-18 (Beta)

- **Automatische Nachrichten (BETA, Standard aus):** Regeln mit Auslöser (Buchung, Storno, Zahlung offen, vor/an/nach dem Aufenthalt), Uhrzeit, Filtern (Kanal, Hund, Sprache) und Platzhaltern inkl. Gästemappe-Link; direkt über Smoobu, je Regel und Buchung einmal, nichts rückwirkend, Doppelt-Erkennung im Verlauf, Fehler als Aufgabe. Vorlagen und Vorschau in den Einstellungen.

- **Automatic messages (BETA, off by default):** rules with trigger (booking, cancellation, payment open, before/on/after the stay), time, filters (channel, dog, language) and placeholders incl. guest guide link; sent directly via Smoobu, once per rule and booking, nothing retroactive, duplicate detection in the conversation, failures as tasks. Templates and preview in the settings.

## 1.23.0b3 – 2026-12-18 (Beta)

- **Lexware-Rechnungsentwurf:** Positionen in der Vorschau entfernen (✕) und Lexware-Artikel hinzufügen („＋ Position“) – im Buchungspreis enthalten oder zusätzlich berechnet.

- **Lexware draft invoice:** remove lines in the preview (✕) and add Lexware items ("＋ Line") – included in the booking price or charged on top.

## 1.23.0b2 – 2026-12-18 (Beta)

- **Rechnungen in „Wartet auf dich“** nur noch mit Recht „Finanzen“ (Reinigungskräfte sahen „Nicht als erhalten markiert“).
- **Buchung ohne Ankunftszeit:** verlangt Smoobu eine, wird die Standard-Check-in-Zeit eingetragen und „Ankunftszeit noch offen“ notiert.
- **Preisempfehlung:** Beobachtungszeit nach übernommener Änderung (Standard 7 Tage, einstellbar) – keine sofortige neue Empfehlung.
- **Erinnerung FeWo-direkt (BETA, Standard aus):** je Aufenthalt „Gebührenrechnung herunterladen“ und „Zahlungsanforderung im Portal prüfen“.
- **Lexware:** fehlende E-Mail aus Smoobu im Gastkontakt ergänzen (zusätzlich, in freier Kategorie).
- **Gästemappe:** Du-Anrede bei einer Person, Abreise-Checkliste zum Abhaken, Ausflüge mit „Webseite“ und „Karte“, Links zu Bewertung und Social Media.

- **Invoices in "Waiting for you"** only with the "Finance" right (cleaners saw "Not marked as received").
- **Booking without arrival time:** if Smoobu requires one, the default check-in time is entered and "arrival time still open" noted.
- **Price recommendation:** observation period after an applied change (default 7 days, adjustable) – no immediate new recommendation.
- **FeWo-direkt reminder (BETA, off by default):** per stay "Download fee invoice" and "Check payment request in the portal".
- **Lexware:** add missing e-mail from Smoobu to the guest contact (additionally, in a free category).
- **Guest guide:** singular address for one guest, checkable departure checklist, day trips with "Website" and "Map", review and social media links.

## 1.23.0b1 – 2026-12-18 (Beta)

- **Reinigung – Checkliste ohne Fotos (#5):** Prüfpunkte können ohne Foto sein (📷 aus) und werden im 📸-Dialog nur abgehakt; zählen bei „Pflicht vor ‚Erledigt‘“ mit.
- **Verbrauchsmaterial leer (#5, BETA):** neuer Schalter (Standard aus) mit Materialliste; Reinigungskräfte melden im 📸-Dialog, was leer ist → Aufgabe „… ist leer“ in „Wartet auf dich“ mit „Nachgefüllt“.
- **Jahresbericht für die Steuer (#13, BETA):** Finanzen → „🧾 Jahresbericht“ lädt eine CSV mit Nächten, Anreisen, Umsatz, Provision, Erlös, Kurtaxe, ggf. USt und variablen Kosten je Monat und Kanal (keine Gastdaten).

- **Cleaning – checklist without photos (#5):** checklist items can be photo-less (📷 off) and are just ticked in the 📸 dialog; they count for "mandatory before 'Done'".
- **Supplies empty (#5, BETA):** new switch (off by default) with a supplies list; cleaners report empty items in the 📸 dialog → task "… is empty" in "Waiting for you" with "Refilled".
- **Annual tax report (#13, BETA):** Finance → "🧾 Annual report" downloads a CSV with nights, arrivals, revenue, commission, net revenue, tourist tax, VAT and variable costs if applicable, per month and channel (no guest data).

## 1.22.3 – 2026-12-18

- **Stilprofil:** Ein offener Vorschlag erscheint jetzt in „Wartet auf dich“ (Nachrichten) mit Vorschau, „Übernehmen“ und „Verwerfen“ – bisher sah man ihn nur im Assistenten unter „Profil“. Recht „Antworten und KI-Vorschläge“.
- **Warnungen-Sensor:** Das Protokoll (`.storage/smoobu_protokoll`) wird beim Start angelegt; neues Attribut `aktiv_seit`. So ist „0 Warnungen“ von „Protokoll läuft nicht“ unterscheidbar.
- Doku: ROADMAP – Lexware (#22) unter „Schon umgesetzt“.

- **Style profile:** an open suggestion now shows up in "Waiting for you" (Messages) with preview, "Apply" and "Discard" – previously only visible in the assistant under "Profile". Requires the right "Replies and AI suggestions".
- **Warnings sensor:** the log (`.storage/smoobu_protokoll`) is created at start-up; new attribute `aktiv_seit`, so "0 warnings" can be told apart from "log not running".
- Docs: ROADMAP – Lexware (#22) moved to "Already done".

## 1.22.2 – 2026-12-13

**Deutsch**
- Foto-Dokumentation: verworfene Auffälligkeiten lassen sich in den Buchungsdetails „Endgültig löschen“ (Meldung und Fotos sofort, Recht „Einstellungen“) – z. B. nach einem Test. Freigegebene Meldungen bleiben nachvollziehbar.

**English**
- Photo documentation: discarded issue reports can be "Deleted permanently" in the booking details (report and photos immediately, "Settings" right) – e.g. after a test. Approved reports stay traceable.

## 1.22.1 – 2026-12-13

**Deutsch**
- Buchungsdetails: Fehler „undefined is not an object (hass.callWS)“ bei Buchungen mit Fotos (Foto-Dokumentation, Fotos vom Gast) behoben.
- Einstellungen: BETA-Abzeichen bei „Türcode je Reinigungskraft“ wird wieder als Label statt als HTML-Text angezeigt.

**English**
- Booking details: fixed error "undefined is not an object (hass.callWS)" for bookings with photos (photo documentation, guest photos).
- Settings: BETA badge for "Door code per cleaner" is shown as a label again instead of HTML text.

## 1.22.0 – 2026-12-13

**Deutsch**
- Stabiler Release mit allen Änderungen der Betas 1.22.0b1–1.22.0b7. Die wichtigsten Neuerungen:
  - **Foto-Dokumentation der Reinigung (BETA, #5, optional, Standard aus):** Auffälligkeiten mit Fotos melden und freigeben, Prüfpunkte fotografieren, optionale KI-Auswertung
  - **Auslastungsoptimierer (BETA, #29)** und optionale **KI-Regelprüfung**; **Stil- und Entscheidungsprofil** des Assistenten (BETA, optional)
  - **Anschrift (#26, #30, BETA):** korrekt aus dem Smoobu-Gast, Hinweis „Anschrift fehlt“, Autovervollständigung (PLZ/Ort offline, Straßen optional online); **Preis ändern (#28, BETA)**; **Gästemappe unter eigener Domain (#31, BETA)**
  - **Lexware:** Rechnungen aus Lexware automatisch zuordnen (#27), Abschlags-/Schluss- und weitere Rechnungen sowie Gutschriften je Buchung, ältere Buchungen, Abweichungs-Aufgabe, **Lexware-Statistiken** in Finanzen (BETA)
  - **Diagnose-Sensor „Warnungen (7 Tage)“**; nächster automatischer Lauf für Stilprofil und KI-Regelprüfung sichtbar
  - BETA-Kennzeichnung entfernt für Umsatzsteuer, Lexware Office, Bedeutung „bezahlt“, Reinigung später planen, Türcode mit Gültigkeit, Zugangs-Anleitung, Titel von Sperrzeiten und „＋“ im Kalender
  - README: Einrichtung für alle neuen Funktionen (DE + EN)
- **Hinweise beim Umstieg von 1.21.x:** keine geänderten Entitäts-IDs; neuer Diagnose-Sensor; nach dem Update Home Assistant neu starten; neue Funktionen sind standardmäßig aus

**English**
- Stable release with all changes of betas 1.22.0b1–1.22.0b7. Main changes:
  - **Photo documentation for cleaning (BETA, #5, optional, off by default):** report issues with photos and approve them, photograph checklist items, optional AI review
  - **Occupancy optimizer (BETA, #29)** and optional **AI rule check**; **style and decision profile** of the assistant (BETA, optional)
  - **Address (#26, #30, BETA):** correctly taken from the Smoobu guest, "address missing" hint, autocomplete (postal code/place offline, streets optionally online); **change price (#28, BETA)**; **guest guide on your own domain (#31, BETA)**
  - **Lexware:** match invoices written in Lexware automatically (#27), down-payment/closing/further invoices and credit notes per booking, older bookings, deviation task, **Lexware statistics** in Finances (BETA)
  - **Diagnostic sensor "Warnings (7 days)"**; next automatic run of style profile and AI rule check shown
  - BETA label removed for VAT, Lexware Office, meaning of "paid", plan cleaning later, door code validity, access guide, block titles and "＋" in the calendar
  - README: setup for all new features (DE + EN)
- **Upgrading from 1.21.x:** no entity ID changes; new diagnostic sensor; restart Home Assistant after the update; new features are off by default

## 1.22.0b7 – 2026-12-12

**Deutsch**
- Neuer Diagnose-Sensor „Warnungen (7 Tage)“: Warnungen und Fehler der Integration mit Zeit, Modul und Meldung (nur Textvorlage, keine Gastdaten), 14 Tage gespeichert, auch im Diagnose-Download. Hilft unter Home Assistant OS, wo keine Log-Datei im config-Ordner liegt.
- Stilprofil und KI-Regelprüfung des Optimierers zeigen den nächsten automatischen Lauf – oder warum keiner geplant ist (Automatik aus, KI gesperrt, keine KI-Entität, Datenschutz).
- README: Einrichtung ergänzt (Stilprofil, Adresssuche, Preis ändern, Firmenrechnungen, mehrere Belege je Buchung, Bedeutung „bezahlt“).

**English**
- New diagnostic sensor "Warnings (7 days)": warnings and errors of the integration with time, module and message (template only, no guest data), kept 14 days, also in the diagnostics download. Helps on Home Assistant OS, where there is no log file in the config folder.
- Style profile and the optimizer's AI rule check show the next automatic run – or why none is scheduled (automation off, AI blocked, no AI entity, privacy).
- README: setup extended (style profile, address search, change price, company invoices, several documents per booking, meaning of "paid").

## 1.22.0b6 – 2026-12-12

**Deutsch**
- Lexware-Statistik: zugeordnete weitere Rechnungen stehen nicht mehr unter „Rechnungen ohne Buchung“; stornierte Buchungen (Rechnung = Stornogebühr, Smoobu behält den Originalpreis) nicht mehr unter „Abweichung“.

**English**
- Lexware statistics: linked further invoices no longer listed as "without booking"; cancelled bookings no longer listed as price difference.

## 1.22.0b5 – 2026-12-12

**Deutsch**
- **Lexware: alle Belege je Buchung** – neben Hauptrechnung und Abschlägen werden weitere Rechnungen (z. B. Wallbox-Strom, Stornogebühr) und Gutschriften zugeordnet, wenn Name/Kontakt und Datum zum Aufenthalt passen und zu keinem anderen Aufenthalt des Gastes. Buchungsdetails zeigen alle Belegnummern, die Summe aller Belege und die Abweichung zum Smoobu-Preis; offene weitere Rechnungen zählen zum offenen Betrag.
- **„Wartet auf dich“: Rechnungen ≠ Smoobu-Preis** – Aufgabe mit Summe der Belege, Belegnummern und Differenz (erscheint erneut, wenn sich die Beträge ändern). Statistik-Abgleich rechnet ebenfalls mit der Summe aller Belege.

**English**
- **Lexware: all vouchers per booking** – besides the main invoice and down payments, further invoices and credit notes are linked when name/contact and date fit the stay (and no other stay of the guest). Booking details list all voucher numbers, the total and the difference to the Smoobu price.
- **"Waiting for you": invoices ≠ Smoobu price** – task with the voucher total, numbers and difference.

## 1.22.0b4 – 2026-12-12

**Deutsch**
- Lexware: Belege werden auch älteren Buchungen zugeordnet (Abreise bis 400 Tage zurück) – für vollständige Statistiken; „Rechnung fehlt“ gilt weiter erst ab dem Einschalten.
- Statistik: Kachel „Preis stornierter Buchungen“ entfernt und Stornos nicht mehr unter „ohne Rechnung“ – Smoobu lässt bei Stornos meist den Originalpreis stehen. Stornogebühren zählen nur, wenn sie auf einer Rechnung bezahlt wurden.

**English**
- Lexware: vouchers are linked to older bookings too (departure up to 400 days back) for complete statistics.
- Statistics: removed the "price of cancelled bookings" tile and cancelled bookings from "without invoice" – Smoobu usually keeps the original price; cancellation fees count only when paid on an invoice.

## 1.22.0b3 – 2026-12-12

**Deutsch**
- **Lexware-Statistiken (BETA)** in Finanzen, nur mit aktivem Lexware: offene Posten (offen, überfällig, fällig in 30 Tagen), Zahlungsmoral (Tage bis Zahlung, Anteil erst ab Anreise), Abgleich Smoobu ↔ Lexware (Buchungen ohne Rechnung, Rechnungen ohne Buchung, Betrag ≠ Smoobu-Preis), Einnahmen je Monat neben dem Smoobu-Umsatz, Rechnungspositionen (z. B. Hund, Endreinigung), Stornos und Gutschriften, Umsatzsteuer laut Lexware je Quartal. Rechnungsdetails werden einmal nachgeladen und zwischengespeichert.
- **Lexware-Zuordnung:** passen mehrere Rechnungen (Stammgast mit Rechnung zu einem früheren Aufenthalt) und keine hat genau den Smoobu-Betrag, gilt die Rechnung, deren Datum zum Aufenthalt passt (z. B. Schlussrechnung mit Hund/Kurtaxe).
- **Stornierte Buchungen mit Preis** (Stornogebühr oder in Smoobu stehen gebliebener Preis) werden ebenfalls mit Lexware abgeglichen und im Abgleich zum Prüfen gelistet.

**English**
- **Lexware statistics (beta)** in Finances, only with Lexware enabled: open items, payment behaviour, reconciliation Smoobu ↔ Lexware, cash in per month vs. Smoobu revenue, invoice line items, cancellations and credit notes, VAT per quarter from Lexware.
- **Lexware matching:** with several invoices and none matching the Smoobu amount, the one dated around the stay is used.
- **Cancelled bookings with a price** (fee or leftover price) are reconciled with Lexware too and listed for checking.

## 1.22.0b2 – 2026-12-11

**Deutsch**
- **Lexware: Rechnungen aus Lexware wurden nicht erkannt** – die Belegliste wurde mit dem Statusfilter „overdue“ abgefragt, den Lexware nur allein zulässt; die Abfrage schlug deshalb immer fehl. Behoben.
- **Lexware: Abschlags- und Schlussrechnungen** werden erkannt und der Buchung zugeordnet. Mit nur einer Abschlagsrechnung zeigt die Buchung „Anzahlung“ (Rest offen), mit der Schlussrechnung deren Stand; die Abschläge stehen in den Buchungsdetails. Bei „Rechnung gestellt laut Lexware“ setzt erst die Schlussrechnung den Haken in Smoobu. Die Suche reicht bis zum Buchungseingang zurück (Abschläge entstehen oft früh).
- **Lexware: Stammgäste über den Kontakt wiedererkennen** – hatte ein Gast schon eine zugeordnete Rechnung, werden weitere Belege an denselben Lexware-Kontakt erkannt, auch wenn der Kontakt anders heißt (Firma, „Familie …“, andere Schreibweise).

**English**
- **Lexware: invoices written in Lexware were not detected** – the voucher list was queried with the status filter "overdue", which Lexware only accepts on its own, so the request always failed. Fixed.
- **Lexware: down-payment and closing invoices** are detected and linked. With only a down-payment invoice the booking shows "deposit" (rest open), with the closing invoice its status; down payments are listed in the booking details. With "invoice issued according to Lexware" only the closing invoice ticks Smoobu. The search reaches back to the booking date.
- **Lexware: recognise returning guests by contact** – once a guest had a linked invoice, further vouchers for the same Lexware contact are detected even if the contact is named differently (company, family name, spelling).

## 1.22.0b1 – 2026-12-11

**Deutsch**
- **Anschrift aus Smoobu korrigiert (#26):** Smoobu liefert die Anschrift nicht in der Buchung, sondern nur im Gast-Datensatz – die Integration hat sie bisher an der falschen Stelle gesucht, Lexware-Rechnungen bekamen deshalb nur das Land. Jetzt: Anschrift aus dem Smoobu-Gast (im Hintergrund vorab geladen), in den Buchungsdetails eingetragene Anschriften werden **in Home Assistant gespeichert** (Smoobu lässt das Ändern über die Schnittstelle nicht zu) und haben Vorrang – auch bei Portalbuchungen. Lexware-Kontakte, die nur ein Land als Rechnungsadresse haben, werden vervollständigt.
- **„Anschrift fehlt“** in „Wartet auf dich“ (Kategorie „Neue Buchungen“) für laufende und kommende Direktbuchungen (BETA)
- **Autovervollständigung der Anschrift (#30, BETA):** PLZ ↔ Ort offline aus einer eingebauten Liste (DE/AT/CH, GeoNames CC BY 4.0); Straßenvorschläge optional über OpenStreetMap/Photon (Schalter „Online-Adresssuche“ im Reiter „Gäste“, Standard aus)
- **Lexware (#27):** Rechnungen, die direkt in Lexware geschrieben werden, ordnet die Integration selbst der Buchung zu und verfolgt ihren Stand (auch per Webhook „invoice.created“); sonst „Rechnung aus Lexware zuordnen“ bzw. „Zuordnung lösen“ in den Buchungsdetails. Vorschau zeigt Anschrift (mit Herkunft) und eine Abweichung vom Smoobu-Preis rot; Hinweis, wenn der Rechnungsbetrag vom Smoobu-Preis abweicht. Einstellungen: Preisquelle „Artikelpreis“ / „Rest aus Smoobu-Preis“ mit Beispiel erklärt, Warnung ohne Rest-Zeile, **Einrichtung in 5 Schritten** inkl. der nötigen Lexware-Artikel
- **Preis ändern (#28, BETA):** Gesamtpreis und Anzahlung einer Direktbuchung in den Buchungsdetails ändern (wird in Smoobu nachgelesen)
- **Auslastungsoptimierer (#29, BETA):** bei mehreren gleichwertigen Unterkünften (Gruppen in Allgemein & Abruf) Direktbuchungen so verteilen, dass keine unverkäuflichen Lücken entstehen – oder „Verdichten“: eine Unterkunft zuerst füllen, die anderen frei halten (kurze Lücken als einstellbarer Kompromiss, Standard höchstens 1 Nacht); optional Lücken nach Belegung je Wochentag gewichten. Gleicher Zeitraum, gleicher Preis, nie kurz vor Anreise, nie Portalbuchungen. Modus „Vorschläge“ (in „Wartet auf dich“: Umbuchen/Ignorieren) oder „Automatisch“ (täglich und nach neuen Buchungen, mit Push); optional Nachricht an den Gast; optional prüft die KI die Regeln monatlich oder quartalsweise anhand anonymer Kennzahlen und schlägt Änderungen in „Wartet auf dich“ vor (greift nicht selbst ein)
- **Stil- und Entscheidungsprofil des Assistenten (BETA, optional):** die KI wertet eure eigenen Antworten aus (Anrede, Ton, Länge, Gruß; wann ihr ja oder nein sagt; Zusammenhänge) und schlägt ein Profil vor – genutzt wird es erst nach eurer Bestätigung; neue Fakten als Wissens-Vorschläge. Per Button im Assistenten (Reiter „Profil“) oder zuschaltbar alle 3 Monate (Standard aus); Tokens je Lauf werden angezeigt
- **Foto-Dokumentation der Reinigung (#5, BETA, beide Teile optional, Standard aus):** A) Auffälligkeiten (Schaden, Verschmutzung, Fehlendes/Diebstahl, Defekt) mit Fotos aus dem Reinigungsboard melden → Push und Freigabe in „Wartet auf dich“ durch Verwaltung/Betrieb → interne Notiz an der Buchung in Smoobu und Vermerk beim Gast, der bei künftigen Buchungen erscheint. B) Prüfpunkte je Wohnung (optional mit Referenzfoto) fotografieren, je Wohnung wählbar als Pflicht vor „Erledigt“. Fotos nur in Home Assistant (verkleinert), Aufbewahrung einstellbar, optional KI-Einschätzung bzw. Vergleich mit dem Referenzfoto
- **Gästemappe unter eigener Domain (#31, BETA):** Option „Eigene Adresse“; Anleitung für Nabu Casa (eigene Domain per CNAME, z. B. bei Hetzner) und Reverse-Proxy
- README: Hinweis „nicht offiziell“ auch auf Deutsch und für Lexware, Fremdlizenzen

**English**
- **Address from Smoobu fixed (#26):** Smoobu returns the address only in the guest record, not in the booking – the integration looked in the wrong place, so Lexware invoices only got the country. Now: address from the Smoobu guest (prefetched), addresses entered in the booking details are **stored in Home Assistant** (Smoobu does not allow changing them via the API) and take precedence – also for portal bookings. Lexware contacts whose billing address only has a country are completed.
- **"Address missing"** in "Waiting for you" for current and upcoming direct bookings (beta)
- **Address autocomplete (#30, beta):** postal code ↔ place offline (DE/AT/CH, GeoNames CC BY 4.0); street suggestions optionally via OpenStreetMap/Photon (switch "Online address search", off by default)
- **Lexware (#27):** invoices written directly in Lexware are matched to the booking and tracked (also via webhook "invoice.created"); otherwise "Link invoice from Lexware" / "Unlink" in the booking details. Preview shows the address (with source) and a difference to the Smoobu price in red. Settings explain the price source with an example, warn without a remainder line and include a **5-step setup** with the required Lexware articles
- **Change price (#28, beta):** total and prepayment of a direct booking in the booking details
- **Occupancy optimizer (#29, beta):** with several equivalent units (groups in General & polling) redistribute direct bookings to avoid unsellable gaps – or "compact": fill one unit first and keep the others free (short gaps as adjustable compromise, default max. 1 night); optionally weight gaps by occupancy per weekday. Same dates, same price, never shortly before arrival, never portal bookings. Mode "suggestions" (in "Waiting for you": rebook/ignore) or "automatic" (daily and after new bookings, with push); optional message to the guest; optionally the AI reviews the rules monthly or quarterly from anonymous figures and suggests changes in "Waiting for you" (never changes anything itself)
- **Style and decision profile of the assistant (beta, optional):** the AI analyses your own replies (form of address, tone, length, sign-off; when you say yes or no; patterns) and proposes a profile – used only after you confirm it; new facts as knowledge suggestions. Via button in the assistant ("Profile" tab) or switchable every 3 months (off by default); tokens per run are shown
- **Photo documentation for cleaning (#5, beta, both parts optional, off by default):** A) report issues (damage, dirt, missing/theft, defect) with photos from the cleaning board → push and approval in "Waiting for you" by management → internal note on the Smoobu booking and a note on the guest shown at future bookings. B) checkpoints per unit (optionally with reference photo), per unit optionally mandatory before "done". Photos stay in Home Assistant (downsized), retention adjustable, optional AI assessment / comparison with the reference photo
- **Guest guide on your own domain (#31, beta):** option "Own address"; guide for Nabu Casa custom domain and reverse proxy
- README: "unofficial" notice in German and for Lexware, third-party licenses

## 1.21.0 – 2026-12-04

**Deutsch**
- Stabiler Release mit allen Änderungen der Betas 1.21.0b1–1.21.0b21 (Einzelheiten in den Abschnitten unten). Die wichtigsten Neuerungen:
  - **Digitale Gästemappe (BETA, #1):** je Buchung ein persönlicher Link auf eine moderne, mobile Seite – Aufenthalt, Türcode (erst ab Gültigkeit), Anreise mit Fotos, WLAN mit QR-Code, Wetter, Live-Werte, **Haus steuern** (freigegebene Heizung/Licht), Anleitungen, Umgebung, **Häufige Fragen**, **Rückmeldungen mit Foto**, **„Wir sind abgereist“** (setzt die Abreisezeit in Smoobu), Verlängerung/später Check-out, **Extras** (z. B. Wallbox), **Wiederkommen**, **PayPal**; passt sich der Phase an; in der **Sprache des Gastes** (andere Sprachen per KI); als App auf dem Startbildschirm; Editor mit Testansicht im neuen Reiter **„Gäste“**
  - **Stammgäste (BETA, #18):** mit Einwilligung Vorlieben und Wunschtemperatur merken, „Vorbereiten“ auf dem Reinigungsboard, Vorheizen vor der Anreise
  - **Türcode je Reinigungskraft (BETA, #21):** fester persönlicher Code, nur im Fenster der zugewiesenen Reinigung im Schloss
  - **Reinigung:** offene Reinigungen per Push anbieten („Übernehmen“), Arbeitszeiten und Abwesenheiten je Reinigungskraft (BETA)
  - **Direktbuchung über „＋“:** Preisberechnung (Nächte, Endreinigung, Aufpreis ab 2. Person, Zusatzoptionen), Stammgast-Vorschlag, Hundeanzahl, **Anschrift** (auch nachträglich in den Buchungsdetails)
  - **Sperrzeiten** ohne Uhrzeit (optional angebbar), Reinigungs-Sperren mit Titel; Auswertung zeigt Sperrnächte wegen Reinigung gesondert
  - **„Wartet auf dich“:** neue Buchungen als Hinweis (3 Tage, abhakbar)
  - **Lexware:** Rechnungsentwurf auch für Kontakte ohne Rechnungsadresse (#25)
  - BETA-Kennzeichnung entfernt für Umbuchen, Reinigung nachtragen, Person nach Frist anonymisieren, Reinigungszeit je Person, Netzanteil der Stromkosten
  - Button „Im Marketplace öffnen“ in der README, Manifest-Kategorien
- **Korrektur gegenüber b21:** der Reiter „Benutzer & Rechte“ zeigte seit b12 statt der Zugangs-Anleitung den Gästemappe-Editor (zwei Funktionen gleichen Namens) – behoben
- **Hinweise beim Umstieg von 1.20.x**
  - Keine geänderten Entitäts-IDs
  - Neue Abhängigkeit `segno` (QR-Code, wird automatisch installiert); nach dem Update Home Assistant neu starten
  - Gästemappe, Türcode je Reinigungskraft und Stammgäste sind standardmäßig aus; die Gästemappe braucht eine externe URL

**English**
- Stable release with all changes of betas 1.21.0b1–1.21.0b21 (details below). Main changes:
  - **Digital guest guide (BETA, #1):** personal link per booking to a modern mobile page – stay, door code (once valid), arrival photos, Wi-Fi QR code, weather, live values, **home control** (approved heating/lights), how-tos, surroundings, **FAQ**, **feedback with photos**, **"we have left"** (sets departure time in Smoobu), extension/late check-out, **extras**, **come back**, **PayPal**; adapts to the stay phase; in the **guest's language** (AI for other languages); installable as an app; editor with preview in the new **"Guests"** tab
  - **Returning guests (BETA, #18):** with consent remember preferences and preferred temperature, "prepare" hint, pre-heating
  - **Door code per cleaner (BETA, #21)**
  - **Cleaning:** offer open cleanings via push, working hours and absences per cleaner (BETA)
  - **Direct booking via "＋":** price calculation, extras, returning-guest suggestion, number of dogs, **address** (also editable later)
  - **Blocks** without times (optional), cleaning blocks with a title; blocked nights for cleaning shown separately
  - **"Waiting for you":** new bookings as a hint
  - **Lexware:** invoice draft also for contacts without billing address (#25)
  - BETA labels removed for features up to 1.19; "Open in Marketplace" button; manifest categories
- **Fix compared to b21:** the "Users & rights" tab showed the guest guide editor instead of the access guide since b12 – fixed
- **Upgrading from 1.20.x:** no entity ID changes; new dependency `segno` (installed automatically); restart Home Assistant; new features are off by default; the guest guide needs an external URL

- Wartung: Kategorien im Manifest (Kalender & To-dos, Chat-Apps) für Integrationsseite und Marketplace; GitHub-Actions auf Node 24 (checkout v5, setup-python v6) / maintenance: manifest categories; GitHub Actions on Node 24
- BETA-Kennzeichnung entfernt (freigegeben): Umbuchen, Reinigung nachtragen, Person nach Frist anonymisieren, Reinigungszeit je Person, Netzanteil der Stromkosten / BETA label removed (approved): rebooking, record past cleaning, anonymise cleaner after retention, cleaning time per person, grid share of power costs
- Doku: Button „Im Marketplace öffnen“ (My Home Assistant) oben in der README und bei der Installation – öffnet Smoobu direkt im Marketplace der eigenen Instanz / docs: "Open in Marketplace" button (My Home Assistant) at the top of the README and in the installation section
- Doku: deutlicher Hinweis oben in der README, im Screenshot-Abschnitt und in `docs/screenshots/README.md`, dass alle Namen, Buchungen, Beträge und Nachrichten in Bildern, Beispielen und Tests frei erfunden sind / docs: clear notice that all names, bookings, amounts and messages in images, examples and tests are made up

## 1.21.0b21

Korrekturen aus einer gründlichen Prüfung der Betas / fixes from a thorough review of the betas:
- Gästemappe: gültige Links werden nie mehr durch die Sperre nach Fehlversuchen blockiert – hinter Nabu Casa/Proxy teilen sich alle Aufrufe eine IP, ein Bot hätte die Mappe für alle Gäste sperren können
- Gästemappe: Link gültig **ab Buchung bis 7 Tage nach Abreise** (vorher erst 14 Tage vor Anreise – ein früh geteilter Link war „nicht gefunden“ – und nur bis 1 Tag danach, „Wiederkommen“/Bewertung waren zu schnell weg)
- Gästemappe: App-Symbol in den Größen, die das Manifest angibt (512/192 px) – vorher 64 px als 512 deklariert, Android verweigerte ggf. das Installieren
- Gästemappe: andere Sprachen zeigen ohne (fertige) Übersetzung die **englischen** Inhalte statt der deutschen
- Gästemappe: „Wir sind abgereist“ informiert jetzt immer euch **und** die zugewiesene Reinigungskraft (vorher nur sie)
- Gästemappe: Kopfzeile am Abreisetag „Abreise heute“ statt „Nacht 3 von 3“; kein „Noch 0 Tage“ am Anreisetag
- Gästemappe-Editor: leere Zeilen bei „Live-Werte“/„Haus steuern“ blockieren das Speichern nicht mehr; Entitätsfelder verlieren beim Tippen nicht mehr den Fokus
- Stammgäste: Sollwerte aus **Automationen/Skripten** (Nachtabsenkung, Vorheizen) werden nicht mehr als Wunschtemperatur gelernt
- Rechte: Adresse ändern und Stammgast-Vorlieben speichern brauchen zusätzlich „Belegung ändern“ – die Rolle „Lesen“ konnte bisher schreiben
- Doku/Kommentare an den Stand angepasst
- / guest guide: valid links never rate-limited, valid from booking until 7 days after departure, correct app icon sizes, English fallback for untranslated languages, departure push to host and cleaner, header fixes; editor fixes; returning guests ignore automation setpoints; write rights for address/preferences require "belegung"

## 1.21.0b20

- Gästemappe-Übersetzung: kleinere Portionen (die KI brach bei vielen Texten mit „output token limit“ ab), fehlgeschlagene Portionen blockieren die übrigen nicht; die Seite wartet höchstens 20 s und zeigt Fehlendes so lange auf Englisch, die Übersetzung läuft im Hintergrund fertig / guest guide translation: smaller chunks, background completion

## 1.21.0b19

- Gästemappe: neuer Bereich **„Häufige Fragen“** (Frage/Antwort, Deutsch/Englisch, aufklappbar), im Editor pflegbar und in der Reihenfolge verschiebbar / guest guide: new **FAQ** section
- Gästemappe in der **Sprache des Gastes**: Deutsch/Englisch aus den eigenen Texten, jede andere Buchungssprache (nl, fr, pl …) per KI des Assistenten übersetzt – Oberfläche, Inhalte und der Begleittext der Link-Nachricht; einmal je Sprache gespeichert, nie an die KI: WLAN-Passwort, Türcode, Gastnamen; ohne KI Englisch; Testansicht mit `?lang=xx` / guest guide in the **guest's language** (AI translation for other languages, cached)
- Gästemappe **Wiederkommen**: nächste freie Termine (aus der Belegung, ohne Preise) mit „Anfragen“ und optional Direktbuchungs-Link / **come back**: next free dates with request button
- Gästemappe **Bezahlen mit PayPal**: bei offenem Betrag einer Direktbuchung Button auf paypal.me/Name/Betrag / **PayPal** payment link for open balances
- Gästemappe **Extras** (z. B. „Wallbox laden“): Zusatzleistungen mit Kommentar anfragen → interne Smoobu-Nachricht + Push / **extras** (e.g. EV charging) as requests

## 1.21.0b18

- Gästemappe: „Testansicht öffnen“ ist jetzt ein echter Link – öffnete sich in der HA-App bzw. bei Popup-Blockern nicht / guest guide: "open preview" is now a real link (did not open in the HA app or with popup blockers)

## 1.21.0b17

- Gästemappe „Kurz an uns“: Rückmeldungen (mit Kommentar/Foto-Hinweis) kommen jetzt als **interne Nachricht in den Smoobu-Nachrichtenverlauf** der Buchung statt in die Notiz – sichtbar bei den übrigen Gastgesprächen und im HA-Posteingang, nicht für den Gast; Push wie bisher / guest guide feedback now arrives as an internal message in the Smoobu conversation instead of the booking note

## 1.21.0b16

- Gästemappe: Wetter-Karten – Datum und Symbol ohne eigene Kästchen (Darstellungsfehler) / guest guide: weather cards layout fix

## 1.21.0b15

- **Gästemappe 2.0** (BETA, #1) – komplett neu gestaltet, wie eine kleine App: Vollbild-Titelbild mit Aufenthaltskarte, Countdown bzw. Fortschritt („Nacht 2 von 3“), Schnellzugriff (Türcode, Route, WLAN, Haus, Anrufen), Tab-Leiste unten, Hell/Dunkel, Akzentfarbe, sanfte Animationen. Die Seite **passt sich der Phase an** (vor Anreise / Aufenthalt / Abreisetag)
  - **Haus steuern**: Heizung (Ring-Anzeige, ±0,5 °C, nur im eingestellten Bereich) und Licht/Schalter – nur freigegebene Geräte, nur während des Aufenthalts, begrenzt, Ereignis `smoobu_gast_steuerung`
  - **Live aus dem Haus** (nur lesend, frei wählbar), **Wetter** für die Aufenthaltstage, **WLAN mit QR-Code** und „Kopieren“, Türcode als Zifferntasten (erst ab Gültigkeit), Anreise mit Fotos, Anleitungen zum Aufklappen, **Umgebung** nach Kategorien mit Karte, eigene Bereiche, Kontakt mit Anruf/WhatsApp, „In Kalender“ (.ics), „Route planen“
  - **Kurz an uns**: Schnell-Rückmeldungen („Mir gefällt es hier! 😍“, „Danke für die Gastfreundschaft! 🙏“, „Etwas funktioniert nicht 🔧“ …, je Wohnung anpassbar) mit Kommentar und **Foto** → Push an euch (kritische dringend, mit Bild) und Zeile in der Smoobu-Notiz; Fotos nicht öffentlich, nach 90 Tagen gelöscht
  - **„Wir sind abgereist“** am Abreisetag → setzt die tatsächliche Abreisezeit in Smoobu (Belegung, Reinigung, Türcode), Push an die zugewiesene Reinigungskraft, Ereignis `smoobu_gast_abgereist`
  - **Verlängern / später auschecken** als Anfrage – nur wenn die Wohnung danach frei ist (mit Preis ab/Nacht aus Smoobu); kommt als Smoobu-Notiz und Push, ihr bestätigt selbst
  - **Zum Startbildschirm hinzufügen** (Web-App; Android Installationsabfrage, iPhone Anleitung)
  - Editor in Einstellungen → Gäste: Gestaltung (Farbe, Titelbild), Bereiche ein/aus und Reihenfolge, Fotos hochladen, Listen für Anleitungen, Orte, Live-Werte, Geräte, Rückmeldungen; **Testansicht** je Wohnung mit Beispielgast und wählbarer Phase
  - Buchungsdetails zeigen Rückmeldungen, Anfragen, Abmeldung und Fotos des Gastes
  - Neue Abhängigkeit `segno` (QR-Code)
- / **Guest guide 2.0** (BETA): redesigned app-like page adapting to the stay phase; guest controls for heating/lights (approved devices only, during the stay), live values, weather, Wi-Fi QR, quick feedback with photos (push + Smoobu note), "we have left" (sets departure time in Smoobu, notifies cleaner), extension/late check-out requests, add to home screen, editor with preview link

## 1.21.0b14

- „Wartet auf dich“ → Neue Buchungen: Hinweis lässt sich jetzt auch mit „✓ Erledigt“ ausblenden (verschwindet sonst weiterhin nach 3 Tagen von selbst) / new-booking hints can now also be dismissed with "✓ Done"

## 1.21.0b13

- Einstellungen: neuer Reiter **„Gäste“** mit Gästemappe und Stammgästen (vorher unter „Reinigung & Zugang“) / settings: new tab **"Guests"** with guest guide and returning guests

## 1.21.0b12

- **Digitale Gästemappe per Link** (BETA, #1, Einstellungen → Gäste → Gästemappe, Standard aus): Je Buchung ein eigener, nicht erratbarer Link auf eine Seite, die Home Assistant selbst ausliefert (ohne Anmeldung) – mit Aufenthalt (An-/Abreise, Uhrzeiten), **Türcode erst ab seiner Gültigkeit**, WLAN, Anreise-Infos, Hausregeln und Tipps (Texte je Wohnung, optional Englisch für Gäste mit anderer Sprache). Die Integration **schickt den Link automatisch** per Smoobu-Nachricht (Standard 3 Tage vor Anreise, Text einstellbar, 0 = aus); Platzhalter `{{ gaestemappe }}` für eigene Antworten. Gültig ab 14 Tage vor Anreise bis 1 Tag nach Abreise, Storno → ungültig. In den Buchungsdetails: Link öffnen/kopieren und Versandstatus. **Voraussetzung:** HA ist von außen erreichbar (externe URL, z. B. Nabu Casa). Sicherheit: 32 Zeichen Zufall, Sperre nach vielen Fehlversuchen, `noindex`, kein Caching, keine Skripte; wer den Link hat, sieht den Türcode, solange er gilt / **digital guest guide via link** (BETA, #1): per-booking unguessable link to a page served by HA (stay, door code once valid, Wi-Fi, house rules, tips), sent automatically via Smoobu message; requires an external HA URL

## 1.21.0b11

- **Das Haus erinnert sich an Stammgäste** (BETA, #18): In den Buchungsdetails „⭐ Stammgast-Vorlieben“ – nur mit Haken **„Einwilligung des Gastes liegt vor“**; ohne Einwilligung wird nichts gespeichert, Haken entfernen löscht alle Daten des Gastes. Gemerkt werden **Vorlieben** (freier Text, z. B. Babybett) und die **Wunschtemperatur**: während des Aufenthalts automatisch vom Thermostat der Wohnung gelernt, von Hand änderbar. Beim nächsten Aufenthalt (Wiedererkennung wie bei der Stammgast-Statistik): Hinweis „🛏 Vorbereiten“ auf dem Reinigungsboard und in „Wartet auf dich“, Wunschtemperatur wird vor dem Check-in eingestellt (Einstellungen → Gäste → Stammgäste: Thermostat je Wohnung, Vorheizen Standard 3 h). Daten nur lokal, nach 3 Jahren ohne Aufenthalt automatisch gelöscht. Neue Befehle `smoobu/guestprefs/get|set|upcoming` / **the house remembers returning guests** (BETA, #18): with the guest's consent, preferences and preferred temperature (learned from the thermostat) are stored locally and prepared for the next stay

## 1.21.0b10

- **Türcode je Reinigungskraft** (BETA, #21, Einstellungen → Reinigung & Zugang → Türcodes, Standard aus): Jede Reinigungskraft bekommt einen **festen persönlichen Code** (gleiche Stellenzahl und Regeln wie Gästecodes, nie gleich einem Gästecode). Er wird nur im Zeitfenster einer ihr **zugewiesenen** Reinigung ins Schloss geschrieben – Reinigungstag ab Check-out (30 min Vorlauf) bzw. ab 0 Uhr bei später geplanter Reinigung, bis zur nächsten Anreise am selben Tag, sonst bis 23:59. Erledigt, abgegeben oder neu zugewiesen → sofort aus dem Schloss. Sichtbar nur für die Person selbst auf dem Reinigungsboard („🔑 Dein Türcode“, mit „Neu erzeugen“). Nur bei Schlössern mit Code-Plätzen (teilt sich den Bereich mit den Gästecodes). Bewusst **kein Protokoll**, wer wann aufgeschlossen hat (Beschäftigtendatenschutz). Neuer Befehl `smoobu/doorcode/mine` / **door code per cleaner** (BETA, #21): fixed personal code, only in the lock during the cleaner's assigned cleaning window, removed when done/unassigned, only visible to the cleaner; no usage log

## 1.21.0b9

- **Anschrift bei Direktbuchungen** (BETA): In der Maske „＋ → Buchung“ optional Straße, PLZ, Ort und Land (vorbelegt DE); der Stammgast-Vorschlag übernimmt die jüngste bekannte Anschrift. In den Buchungsdetails lässt sich die Anschrift einer Direktbuchung mit „✎“ ändern – Smoobu dokumentiert das Ändern der Adresse nicht ausdrücklich, deshalb wird nach dem Speichern nachgelesen und gemeldet, falls Smoobu sie nicht übernimmt. Portalbuchungen bleiben unverändert (das Portal würde überschreiben). Neuer Befehl `smoobu/booking/address`, Recht „Gästedaten sehen“. Hilft auch bei Lexware-Rechnungen (vollständige Anschrift statt nur Land) / **guest address for direct bookings** (BETA): optional street, postcode, city and country in the "＋ → booking" form, filled from the known-guest suggestion; editable in the booking details for direct bookings, verified after saving

## 1.21.0b8

- **„Wartet auf dich“: neue Buchungen** als eigene Kategorie „Neue Buchungen“ – jede neu eingegangene Buchung aller Kanäle (ohne Sperren und ohne in HA über „＋“ angelegte) erscheint 3 Tage lang als Hinweis mit Gast, Zeitraum, Kanal und Preis und verschwindet dann von selbst (kein Abhaken). Bereits gespeicherte Kategorie-Auswahlen zeigen die neue Kategorie, bis die Auswahl erneut gespeichert wird / **"Waiting for you": new bookings** as a new category – every new booking of all channels (without blocks and bookings created in HA) shows for 3 days as a hint and then disappears by itself
- **Auswertung: Sperren wegen Reinigung** – die Kachel „Auslastung“ weist bei den gesperrten Nächten aus, wie viele davon auf Sperren für eine später geplante Reinigung entfallen (auch ältere Sperren ohne Titel, erkannt an der Notiz) / **statistics: blocks for cleaning** – the occupancy tile shows how many blocked nights are due to blocks for a later cleaning

## 1.21.0b7

- **Sperrzeiten ohne Uhrzeit:** Smoobu liefert für Sperren die Standard-Check-in/-out-Zeiten der Wohnung mit – die werden nicht mehr angezeigt. In der Maske „＋ → Sperre“ lassen sich Beginn und Ende optional als Uhrzeit angeben; nur dann stehen sie an der Sperre / **blocked periods without times:** the apartment's default check-in/out times Smoobu returns for blocks are no longer shown; start and end time can optionally be entered in the "＋ → block" form
- **Sperre für spätere Reinigung mit Titel** „Reinigung geplant“ (in Smoobu und in den Karten), gilt für neu angelegte Sperren / **block for a later cleaning gets the title** "Reinigung geplant" (for newly created blocks)

## 1.21.0b6

- **Lexware: Rechnungsentwurf scheiterte mit „Referenced contact needs to have exactly one billing address“** (#25), wenn die Buchung keine Anschrift hat (z. B. Website-Buchungen). Neue Kontakte bekommen jetzt immer eine Rechnungsadresse (mindestens das Land), vorhandene Kontakte ohne Rechnungsadresse werden ergänzt; lässt Lexware das nicht zu (mehrere Adressen), steht die Anschrift direkt auf der Rechnung und die Vorschau weist darauf hin / **Lexware: invoice draft failed with "Referenced contact needs to have exactly one billing address"** (#25) for bookings without an address. New contacts always get a billing address (at least the country), existing contacts without one are completed; if Lexware does not allow that, the address is put directly on the invoice

## 1.21.0b5

- Preisberechnung im Buchungsfenster: **Endreinigung und Personen getrennt**. Endreinigung = Smoobu-Buchungstool für 1 Person − Tagespreise; **Aufpreis ab 2. Person** = Buchungstool für alle Gäste − Buchungstool für 1 Person, angezeigt als Personen × Nächte × Betrag (z. B. 3 × 10 €)
- Lehnt Smoobu die Personenzahl ab, wird der Aufpreis aus dem Preis für 2 Personen hochgerechnet und als „geschätzt“ markiert
- / Price calculation: **final cleaning and extra guests are separate items**; extra-guest charge shown as guests × nights × amount. If Smoobu rejects the number of guests, the charge is extrapolated from the price for 2 guests and marked as estimated

## 1.21.0b4

- **Preisberechnung beim Anlegen einer Direktbuchung** (BETA „＋“ im Kalender): Aufschlüsselung im Buchungsfenster – Nächte (Summe der Smoobu-Tagespreise), Personen & Endreinigung laut Smoobu-Buchungstool und **Zusatzoptionen**. Jede Position ist änderbar, die Summe rechnet mit; der Gesamtpreis bleibt frei überschreibbar, „↻“ holt den Vorschlag zurück. Ohne Recht „Finanzen“ wird der berechnete Vorschlag gespeichert
- **Zusatzoptionen Direktbuchung** (Einstellungen → Preise & Kanäle): Name, Betrag, Abrechnung pauschal · je Nacht · je Hund · je Hund und Nacht, bei Hunden eine Höchstzahl. Hunde-Optionen gelten nach der Hundeanzahl, alle anderen werden in der Maske angehakt
- **Hundeanzahl** statt „Mit Hund“: Notiz in Smoobu „🐕 Mit 2 Hunden“
- Lehnt Smoobu die Personenzahl ab (z. B. „zu viele Gäste“), fragt die Integration das Buchungstool ohne Personenzahl (Endreinigung bleibt drin) und weist auf den fehlenden Personen-Aufpreis hin – bisher wurden still nur die Tagespreise genommen
- Stammgast-Vorschlag: hat ein Gast **mehrere E-Mail-Adressen**, sind sie im Buchungsfenster wählbar
- / **Price calculation when creating a direct booking**: breakdown of nights (Smoobu daily rates), guests & final cleaning (Smoobu booking tool) and **extras** from the settings (flat, per night, per dog, per dog and night, dog limit); every item and the total can be edited. Number of dogs instead of a checkbox. If Smoobu rejects the number of guests, the booking tool is asked without it and a hint shows. Known guests with several e-mail addresses: pick one in the form

## 1.21.0b3

- **Bekannte Gäste beim Anlegen einer Direktbuchung vorschlagen** (Teil der BETA „＋“ im Kalender): ab 2 Zeichen in Vor- oder Nachname erscheint eine Liste bekannter Gäste aus allen Buchungen des Kontos (Direkt und Portale, alle Wohnungen) mit Anzahl der Aufenthalte, letztem Aufenthalt, Kanal und Kontakt. Ein Tipp füllt Vorname, Nachname, E-Mail, Telefon, Sprache, Erwachsene, Kinder, Ankunftszeit und Hund aus dem letzten Aufenthalt (Telefon/E-Mail aus der jüngsten Buchung, in der sie stehen); alles bleibt änderbar. Nicht übernommen: Notiz, Preis/Zahlung, Kanal. Portal-Weiterleitungsadressen (z. B. Booking.com) werden markiert. Wiedererkennung wie bei der Stammgast-Statistik (Gast-ID, E-Mail, voller Name). Neuer Befehl `smoobu/guests/search`, Recht „Gästedaten sehen“; Buchungsdatensätze enthalten jetzt `nachname` / **suggest known guests when creating a direct booking**: typing 2+ characters in first or last name lists known guests from all bookings of the account; picking one fills name, e-mail, phone, language, adults, children, arrival time and dog from their last stay (not note, price/payment, channel); portal relay addresses are flagged. New command `smoobu/guests/search`, right "see guest data"

## 1.21.0b2

- **Arbeitszeiten und Abwesenheiten je Reinigungskraft** (BETA): je Wochentag ein Zeitfenster und Abwesenheiten (Urlaub, krank) mit Datum von–bis. Pflege durch Zuweisende in Einstellungen → Reinigung & Zugang (Button 🕒 je Person) und durch jede Reinigungskraft selbst auf dem Reinigungsboard („🕒 Meine Zeiten“). Ohne Eintrag = immer verfügbar. Wirkt auf **„Offene Reinigungen anbieten“**: der Push geht nur an Personen, die am Reinigungstag nicht abwesend sind und deren Zeitfenster sich mit Check-out bis Check-in um mindestens ihre Reinigungszeit überschneidet. Neue Befehle `smoobu/cleaning/times/get|set` / **working hours and absences per cleaner** (BETA): weekday time windows and absences, maintained by assigners or the cleaners themselves; open cleanings are only offered to available cleaners

## 1.21.0b1

- **Offene Reinigungen anbieten** (BETA, Einstellungen → Reinigung & Zugang → „Offene Reinigungen anbieten“, Standard aus, Zeitfenster Standard 14 Tage): Ist eine Reinigung im Zeitfenster niemandem zugewiesen, bekommen alle Reinigungskräfte mit Handy (ohne Admins) **einmal** einen Push mit Button **„Übernehmen“**, 3 Tage vorher noch einmal. Wer übernimmt, bekommt die Reinigung zugewiesen; bei den anderen verschwindet der Push, alle mit „Reinigung zuweisen“ erfahren es per Push. Wer zu spät ist, bekommt „Schon vergeben“. Hält die Ruhezeit ein / **offer open cleanings** (BETA): push with a "Take over" button to all cleaners when a cleaning in the window is unassigned; the push disappears for the others, assigners are informed
- Wartung: neue GitHub-Action „Release-Vorschlag“ (sonntags) – fasst develop vs. main, Changelog, Versionsvorschlag, Doku-Stand und offene BETA-Kennzeichnungen in einem Issue zusammen / maintenance: weekly "release proposal" GitHub Action

## 1.20.1 – 2026-11-29

**Deutsch**
- **Begriffe vollständig auf Umsatz/Erlös umgestellt:** Finanzen → Erkenntnisse („Bester Erlös je Nacht“ ohne „netto“, „Prognose … Umsatz“), Übersicht („Umsatz <Monat>“ statt „<Monat> brutto“), Statistik (Erlös je Nacht in Empfehlung und Deckungsbeitrags-Brücke, ADR = „Ø Umsatz je belegter Nacht“, Buchungstempo), Last-Minute-Hinweis, „Was ist neu“ und Optionstexte. „brutto/netto“ steht nur noch für inkl./ohne USt (Umsatzsteuer, Lexware)
- Doku: README und alle Screenshots auf Stand 1.20.x; Beispielnamen in Test und Screenshot-Renderer anonymisiert
- Nach dem Update Home Assistant neu starten; keine geänderten Entitäts-IDs oder Optionen

**English**
- **Terms fully switched to revenue / revenue after commission:** finances insights, overview month tile, statistics (recommendation, contribution margin bridge, ADR, booking pace), last-minute notice, "What's new" and option texts. "gross/net" now only means incl./excl. VAT (VAT, Lexware)
- Docs: README and all screenshots updated to 1.20.x; sample names in tests and screenshot renderer anonymised
- Restart Home Assistant after the update; no changed entity IDs or options

## 1.20.0 – 2026-11-29

**Deutsch**
- Stabiler Release mit allen Änderungen der Betas 1.19.1b1–1.19.1b6 und 1.20.0b1–1.20.0b6 (Einzelheiten in den Abschnitten unten). Die wichtigsten Neuerungen:
  - **Umsatzsteuer (optional):** neuer Reiter, „USt-pflichtig seit“, Steuersätze mit Gültigkeit, Steuerart je Preisbestandteil, Kosten ohne Vorsteuer, Umschalter Brutto / ohne USt, Kachel „Umsatzsteuer“
  - **Lexware Office (BETA, optional, Modul):** Rechnungsentwurf aus den Buchungsdetails, Zahlungsstand per Webhook, Hinweise in „Wartet auf dich“, Push-Art „Rechnungen & Zahlungen“, Recht „Rechnungen erstellen (Lexware)“
  - **Neue Begriffe** „Umsatz“ (bisher Brutto) und „Erlös“ (bisher Netto); Einstellung **Bedeutung „bezahlt“** je Kanalgruppe
  - **Reinigung:** später planen mit automatischer Sperre in Smoobu, nachtragen (auch „Unbekannt“ und als Sammel-Nachtragen), Reinigungszeit je Person, Person nach Frist anonymisieren (Standard 10 Jahre)
  - **Türcodes:** statischer Code mit Gültigkeit und nächstem Code, Erinnerung vor Ablauf, Push-Art „Türcode“
  - **Kalender:** Sperre oder Direktbuchung über „＋“ anlegen (BETA), Titel von Sperrzeiten ([#23](https://github.com/Grunor/ha-Smoobu/issues/23))
  - **Zugangs-Anleitung** für Reinigungskräfte (5 Sprachen) unter Benutzer & Rechte; Passwort ändern im Fokus-Modus
  - **Netzanteil der Stromkosten** wählbar (Sensor, Energie-Dashboard, Monatswerte, Jahreswert); Einstellungen neu geordnet („Preise & Kanäle“, „Kosten“)
  - Neue Funktionen tragen das Label **BETA** (Liste in `docs/BETA.md`)
- **Hinweise beim Umstieg von 1.19.0**
  - ⚠️ **Geänderte Entitäts-IDs:** `…_nettoumsatz_monat/_jahr` → `…_erlos_monat/_jahr`, `…_aktueller_gast_nettopreis` / `…_nachster_gast_nettopreis` → `…_aktueller_gast_erlos` / `…_nachster_gast_erlos`, `…_auswertung_brutto` → `…_auswertung_umsatz`, `…_auswertung_netto` → `…_auswertung_erlos`, `…_auswertung_netto_pro_nacht` → `…_auswertung_erlos_pro_nacht`. Die Umbenennung erfolgt automatisch (Historie bleibt) – **Automationen, Skripte und Dashboards mit den alten IDs bitte anpassen**
  - Nach dem Update Home Assistant neu starten
  - Umsatzsteuer und Lexware sind standardmäßig aus; Lexware-Entwürfe immer in Lexware prüfen

**English**
- Stable release with all changes of betas 1.19.1b1–1.19.1b6 and 1.20.0b1–1.20.0b6 (details in the sections below). Main changes:
  - **VAT (optional):** new tab, "VAT liable since", rates with validity, tax type per price element, costs without input VAT, toggle gross / excl. VAT, tile "VAT"
  - **Lexware Office (BETA, optional, module):** draft invoice from the booking details, payment status via webhook, notices in "Waiting for you", push type "Invoices & payments", permission "Create invoices (Lexware)"
  - **New terms** "revenue" (formerly gross) and "revenue after commission" (formerly net); setting **meaning of "paid"** per channel group
  - **Cleaning:** plan later with automatic block in Smoobu, record past cleanings (also "Unknown" and in bulk), cleaning time per person, anonymise person after retention period (default 10 years)
  - **Door codes:** static code with validity and next code, reminder before expiry, push type "door code"
  - **Calendar:** add block or direct booking via "＋" (BETA), block titles (#23)
  - **Access guide** for cleaners (5 languages) under Users & permissions; password change in focus mode
  - **Grid share of power costs** selectable (sensor, energy dashboard, monthly values, annual value); settings reorganised ("Prices & channels", "Costs")
  - New features carry the label **BETA** (list in `docs/BETA.md`)
- **Notes when upgrading from 1.19.0**
  - ⚠️ **Changed entity IDs** (see German list above, English: `…_revenue_after_commission…`, `…_analysis_revenue`). Renamed automatically (history kept) – **please update automations, scripts and dashboards using the old IDs**
  - Restart Home Assistant after the update
  - VAT and Lexware are off by default; always review Lexware drafts in Lexware

## 1.20.0b6

- **Kalender: „＋“ – Sperre oder Direktbuchung anlegen** (BETA): Maske mit Umschalter Sperre/Buchung. Sperre mit **Titel** (erscheint als „Blockiert: <Titel>“) und Notiz. Direktbuchung mit Gastdaten, Personen, Hund, Ankunftszeit, Sprache, Direktkanal, **Preisvorschlag aus Smoobu** (Buchungstool, sonst Summe der Tagespreise; änderbar), Anzahlung und Bezahlt-Status; danach öffnen sich die Buchungsdetails. Vorher Prüfung auf Überschneidungen. Recht „Kalender ändern“, für Buchungen zusätzlich „Gästedaten sehen“; Preis nur mit „Finanzen“. Ob Smoobu dem Gast eine Bestätigung schickt, entscheidet die Smoobu-Einstellung. „🔒 Sperren“ nach Markierung im Kalender öffnet dieselbe Maske. Neuer Befehl `smoobu/booking/create` (mit `dry_run`) / **calendar "＋" – add block or direct booking** (BETA): block with title and note, direct booking with guest data, price suggestion from Smoobu, deposit and paid status
- **BETA-Kennzeichnung für alle neuen Funktionen:** zentrale Liste in der Kartendatei, offene Labels in `docs/BETA.md`. Das Label verschwindet erst mit einem stabilen Release nach einzelner Freigabe / **BETA label for all new features**, open labels listed in `docs/BETA.md`

- **Titel von Sperrzeiten** ([#23](https://github.com/Grunor/ha-Smoobu/issues/23)): Den Namen, den man einer Sperre in Smoobu gibt (z. B. „Eigennutzung“, „Familie Müller“), zeigt die Integration jetzt an – im Belegungskalender als „Blockiert: <Titel>“, in Kalender-, Buchungs- und Übersichtskarten und in den Buchungsdetails (neues Feld `sperre_titel`; sichtbar mit Recht „Gästedaten sehen“). Ohne Titel wie bisher „Blockiert“ / **block titles** (#23): the name given to a block in Smoobu is now shown – calendar "Blockiert: <title>", cards and booking details (new field `sperre_titel`, visible with permission "see guest data")

## 1.20.0b5

- **Zugangs-Anleitung umgezogen:** jetzt unter Einstellungen → Benutzer & Rechte (unter „Rollen der Benutzer“), damit Benutzer anlegen, Rolle vergeben und Zugang schicken an einer Stelle liegen. Verwalter sehen den Block weiterhin. Einträge (Ansprechpartner, Sprachen) bleiben erhalten / **Access guide moved** to Settings → Users & permissions

## 1.20.0b4

- **Zugangs-Anleitung für Reinigungskräfte:** Einstellungen → Reinigung & Zugang → „Zugangs-Anleitung“ (ab 1.20.0b5 unter Benutzer & Rechte). Je Reinigungskraft (ohne Admins) Sprache wählen (Deutsch, English, Polski, Nederlands, Français) und „Anleitung erstellen“: fertiger Text mit App-Links (iPhone/Android), externer Adresse (Nabu Casa bevorzugt), Benutzername, Link „Passwort ändern“ und Kurzanleitung Reinigungsboard – zum Kopieren, Teilen oder direkt per WhatsApp. Das Passwort steht nie im Text. Ansprechpartner (Name, Telefon) einstellbar, leer = wer die Anleitung erstellt. Nur mit Recht „Einstellungen“ / **Access guide for cleaners:** ready-made text per cleaner and language with app links, external address, username, change-password link and a short board guide – copy, share or WhatsApp; never contains the password
- **Fokus-Modus:** Die Profilseite „Sicherheit“ (`/profile/security`) ist jetzt erlaubt, damit Reinigungskräfte ihr Passwort selbst ändern können (Home Assistant kann einen Wechsel beim ersten Login nicht erzwingen). Auf der Reinigungsseite gibt es dafür den Button 🔑 „Passwort ändern“ / **Focus mode:** the profile security page is allowed so cleaners can change their own password; 🔑 button on the cleaning page

## 1.20.0b3

- **Lexware ist jetzt ein Modul:** Ein-/Ausschalten unter Allgemein & Abruf → Module („Lexware Office (Beta)“, gleiche Einstellung wie bisher). Der Reiter „Lexware (Beta)“ erscheint nur mit eingeschaltetem Modul; einschalten geht auch ohne API-Key (Hinweis „API-Key fehlt“, Modul bleibt bis Key/Testmodus inaktiv). „Bedeutung bezahlt“ steht ohne Lexware im Reiter Preise & Kanäle / **Lexware is now a module:** switch it on/off under General & sync → Modules; the Lexware tab only shows with the module on; "meaning of paid" moves to Prices & channels without Lexware

## 1.20.0b2

- Umsatzsteuer → „Steuerart je Preisbestandteil“: Liste nur noch aus **Direktbuchungen mit Nächten ab „USt-pflichtig seit“** (Portal-Buchungen nutzen die Zuordnung nicht); ältere Bestandteile ausgeblendet, außer schon zugeordnet – per „Ältere zeigen“ einblendbar / VAT → tax type per price element: list only from **direct bookings with nights since "VAT liable since"**; older elements hidden unless already mapped ("show older")

## 1.20.0b1

⚠️ **Vor dem Update lesen:** Entitäts-IDs mit „nettoumsatz/nettopreis/auswertung_brutto/netto“ werden automatisch auf „erlos/umsatz“ umbenannt (Historie bleibt) – Automationen, Skripte und Dashboards mit den alten IDs bitte anpassen. Lexware ist **BETA**: jeden Entwurf in Lexware prüfen / **read before updating:** entity IDs are renamed automatically (history kept) – update automations, scripts and dashboards using the old IDs. Lexware is **BETA**: review every draft in Lexware.

- **Statischer Türcode mit Gültigkeit:** Je Wohnung „gültig ab/bis“ (ganze Tage) und ein **nächster Code** mit eigenem Zeitraum (Einstellungen → Reinigung & Zugang → Türcodes). Jede Buchung bekommt den Code, der an ihrem **Anreisetag** gilt; Gäste, die schon da sind, behalten ihren. Am Starttag rückt der nächste Code automatisch nach. Gilt für eine Buchung kein Code, bekommt sie keinen (Platzhalter „Code folgt“), dazu Aufgabe in „Wartet auf dich“ und Push (neue Push-Art „Türcode“); Erinnerung 14 Tage vor Ablauf, solange kein nächster Code eingetragen ist (einstellbar) / **static door code with validity:** "valid from/until" per property plus a **next code** with its own period; each booking gets the code valid on its arrival day, the next code moves up automatically; bookings without a valid code and an expiring code without successor create a task and a push (new push type "door code")
- **Reinigung später planen:** Im Reinigungsboard und in den Buchungsdetails lässt sich der Reinigungstag wählen (Recht „Reinigung zuweisen“) – vom Abreisetag bis höchstens zur nächsten Belegung (Gast oder Sperre). Liegt er nach der Abreise, sperrt die Integration die Nächte bis zum Vortag der Reinigung automatisch in Smoobu (Hinweis „Reinigung geplant (HA)“); am Reinigungstag bleibt eine Anreise möglich. Verschieben passt die Sperre an, zurück auf den Abreisetag gibt sie frei, früher erledigt gibt den Rest ab dem Folgetag frei. Storno oder geänderte Abreise räumt die Sperre automatisch weg. Board, Aufgaben, Push und Vorabend-Erinnerung richten sich nach dem geplanten Tag / **plan cleaning later:** choose the cleaning day (permission "assign cleaning") from departure up to the next occupancy; a later day automatically blocks the nights in between in Smoobu, moving adjusts it, resetting or finishing early releases it; cancellations clean it up automatically
- **Begriffe neu (⚠️ geänderte Entitäts-IDs):** „Umsatz“ = was der Gast zahlt (bisher „Brutto“), „Erlös“ = nach Provision und Gebühren (bisher „Netto“), Deckungsbeitrag unverändert; Umsatzsteuer als eigene Achse **inkl. USt / ohne USt**; ADR und RevPAR bleiben („Erlös-RevPAR“ statt „Netto-RevPAR“). Die Entitäts-IDs werden beim Update **automatisch umbenannt**, sofern sie noch der Standard-ID entsprechen (Historie bleibt erhalten): `…_nettoumsatz_monat/_jahr` → `…_erlos_monat/_jahr`, `…_aktueller_gast_nettopreis` / `…_nachster_gast_nettopreis` → `…_aktueller_gast_erlos` / `…_nachster_gast_erlos`, `…_auswertung_brutto` → `…_auswertung_umsatz`, `…_auswertung_netto` → `…_auswertung_erlos`, `…_auswertung_netto_pro_nacht` → `…_auswertung_erlos_pro_nacht` (englisch: `…_revenue_after_commission…`, `…_analysis_revenue`). **Automationen, Skripte und Dashboards mit den alten IDs bitte anpassen.** Attribut-Schlüssel (`brutto`, `netto`) bleiben unverändert / **new terms (⚠️ changed entity IDs):** "revenue" = what the guest pays (formerly "gross"), "revenue after commission" (formerly "net"); VAT as its own axis **incl./excl. VAT**; ADR and RevPAR stay. Entity IDs are **renamed automatically** on update if they still match the default ID (history kept) – **please update automations, scripts and dashboards using the old IDs.** Attribute keys (`brutto`, `netto`) unchanged
- **Umsatzsteuer (optional)** – neuer Reiter „Umsatzsteuer“: Besteuerung (aus / Kleinunternehmer / Regelbesteuerung), **„USt-pflichtig seit“** (Nächte davor ohne USt), Steuersätze mit Gültigkeit (deutsche Sätze inkl. 2. Halbjahr 2020 voreingetragen), Steuerart je Smoobu-Preisbestandteil (Standard ermäßigt, Portale komplett), optional Nettobetrag aus der Lexware-Rechnung, Kosten ohne Vorsteuer je Kostenart; Provisionen per Reverse Charge wie berechnet. Wirkt in Finanzen, Statistik und Umsatz-Sensoren; Umschalter **Brutto / ohne USt** in der Filterleiste, Kachel „Umsatzsteuer“ je Satz. Bisheriges „Netto“ heißt jetzt **„Erlös“** / **VAT (optional)** – new tab "VAT": taxation (off / small business / standard), **"VAT liable since"** (nights before without VAT), rates with validity (German rates incl. H2 2020 prefilled), tax type per Smoobu price element (default reduced, portals as a whole), optionally the net amount from the Lexware invoice, costs without input VAT per cost type; commissions under reverse charge as charged. Applies to finances, statistics and revenue sensors; toggle **gross / excl. VAT** in the filter bar, tile "VAT" per rate. Former "Net" is now called **"revenue after commission"**
- **Lexware Office (BETA, optional)** – neuer Reiter „Lexware (Beta)“ und Options-Schritt: Rechnungsentwurf per Button in den Buchungsdetails nach Regelzeilen aus Lexware-Artikeln (Mengen je Nacht/Person/Zusatzperson/Kind/Hund, Bedingungen, Rest aus dem Buchungspreis, Gesamtrabatt, Platzhalter `[Portal]`/`[n]`), Vorschau mit Kontaktsuche über den Namen (Firmen: Firmenname, Gast als Ansprechpartner), Privat brutto / Firma netto, Rechnungsdatum heute mit Fälligkeit am Anreisetag; Zahlungsstand per Webhook + stündlich, Hinweise „Rechnung fehlt“, „Entwurf offen“, „Anzahlung fehlt – Storno möglich“, „Rest offen“ in „Wartet auf dich“ und neue Push-Art „Rechnungen & Zahlungen“; neues Recht „Rechnungen erstellen (Lexware)“; Testmodus mit Beispiel-Lexware / **Lexware Office (BETA, optional)** – new tab "Lexware (beta)" and options step: draft invoice by button in the booking details from rules based on Lexware articles (quantities per night/person/extra person/child/dog, conditions, remainder of the booking price, total discount, placeholders), preview with contact lookup by name (companies: company name, guest as contact person), private gross / company net, invoice date today due on arrival day; payment status via webhook + hourly, notices in "Waiting for you" and new push type "Invoices & payments"; new permission "Create invoices (Lexware)"; test mode with sample Lexware
- Neue Einstellung **Bedeutung „bezahlt“** je Kanalgruppe (Direkt/Portal), auch ohne Lexware: „Zahlung erhalten“ oder „Rechnung gestellt“ – Buttons und „Wartet auf dich“ beschriften sich passend; mit Lexware automatisch aus Lexware / new setting **meaning of "paid"** per channel group, also without Lexware: "payment received" or "invoice issued" – buttons and "Waiting for you" are labelled accordingly; with Lexware set automatically

- Roadmap: `ROADMAP.md` mit geplanten Funktionen (je ein Issue mit Label `roadmap`) / roadmap file with planned features (one issue each, label `roadmap`) und öffentliches [Roadmap-Board](https://github.com/users/Grunor/projects/1) / and public roadmap board

## 1.19.1b6

- Einstellungen neu geordnet: **Aufschläge je Kanal, Booking.com Genius und Last-Minute** liegen jetzt im Reiter **„Preise & Kanäle“** (vorher „Provisionen & Kanäle“) bei Provisionen, Direktkanälen und Portal-Zahlung; der Reiter **„Kosten“** (vorher „Kosten & Preise“) enthält nur noch die Kosten und ist nur mit Modul Kosten sichtbar. Werte und Berechnung unverändert / settings reorganised: **channel markups, Booking.com Genius and last-minute** moved to the tab **"Prices & channels"** (formerly "Commissions & channels"); the tab **"Costs"** (formerly "Costs & prices") only holds costs and is only shown with the costs module. Values and calculation unchanged
- Einstellungen → Stromkosten, Messergebnis: zeigt jetzt die Quelle des Netzanteils und den Sensor („Netzanteil aus sensor.…“); in 1.19.1b5 fehlten diese Angaben in der Karte / settings → power costs, measured result: now shows the grid share source and sensor (missing in the card in 1.19.1b5)

## 1.19.1b5

- **Netzanteil der Stromkosten wählbar** (Einstellungen → Kosten & Preise → „Netzanteil“, auch im Options-Dialog): **Sensor** je Wohnung (Netzbezug in kWh, z. B. Verbrauch der Wohnung zeitgleich nach Autarkie auf Netz/PV aufgeteilt; Anteil je Stunde = Sensor ÷ Stromzähler, Lücken im Sensor wie importierte Monats- oder Tageswerte werden über die Lücke gemittelt), **Energie-Dashboard** (ganzes Haus, wie bisher), **feste Monatswerte** oder **Jahreswert** (ein Wert für alle Monate, wirkt auch bei Strom „Konstant“). Der bisherige Schalter „Netzanteil stündlich messen“ wird übernommen; ohne Messwert gelten die Monatswerte. Messergebnis zeigt Quelle und Sensor / **grid share of power costs selectable**: **sensor** per property (grid import in kWh; share per hour = sensor ÷ power meter, gaps such as imported monthly/daily values are averaged over the gap), **energy dashboard** (whole house, as before), **fixed monthly values** or **annual value** (one value for all months, also with power "Constant"). The previous switch "Measure grid share hourly" is taken over; without a measured value the monthly values apply

## 1.19.1b4

- Reinigungszeit je Person: in Einstellungen → Reinigung & Zugang neben dem Stundenlohn eine eigene Standardzeit (Minuten) je Reinigungskraft. Reihenfolge: je Reinigung gebuchte Dauer > Zeit der Person > allgemeiner Standard. Gilt für Kosten/Deckungsbeitrag, Statistik und als Vorschlag im Board und in den Buchungsdetails / cleaning time per person next to the hourly wage; order: booked duration > person's time > general default; used for costs, statistics and as placeholder on the board and in booking details

## 1.19.1b3

- Datenschutz: neue Einstellung **„Person aufbewahren“** (Reinigung & Zugang → Datenschutz, Standard 10 Jahre). Danach wird in erledigten Reinigungen die Person zu „Unbekannt“ und „abgehakt von“ entfernt; Tag, Wohnung, Dauer und Kosten bleiben für die Statistik. Geprüft beim Start und täglich / privacy: new setting **"Keep person for"** (default 10 years); afterwards the person in completed cleanings becomes "Unknown" and "checked off by" is removed; date, property, duration and costs stay
- README: Datenschutz-Hinweis zu Reinigungsdaten (Beschäftigtendaten, Informationspflicht) und zur Verantwortlichkeit / README: privacy note on cleaning data (staff data, duty to inform) and controller role

## 1.19.1b2

- Reinigung nachtragen mit Person „Unbekannt“ – für Altfälle, bei denen niemand mehr weiß, wer gereinigt hat; Stundenlohn 0 €/h (eigener Wert über `cleaning_wages` → `unbekannt` möglich) / record cleanings with person "Unknown" for old stays; wage 0 €/h (own value via `cleaning_wages` → `unbekannt`)
- Sammel-Nachtragen: `smoobu/cleaning/bulk` hakt alle offenen vergangenen Reinigungen bis zu einem Datum (optional ab einem Datum) ohne Push ab; `ersetzen` schreibt bereits nachgetragene einer Person um / bulk recording: `smoobu/cleaning/bulk` marks all open past cleanings up to a date as done without push; `ersetzen` reassigns ones already recorded for a person
- Erledigte Reinigungen bleiben dauerhaft gespeichert (vorher 3 Jahre), damit die Statistik auch für nachgetragene Jahre ab 2020 stimmt / completed cleanings are kept permanently (previously 3 years)

## 1.19.1b1

**Reinigung nachtragen.** Vergangene Reinigungen lassen sich jetzt nachträglich erfassen – auch Monate zurück, z. B. für die Zeit vor v1.19.0 oder wenn im Urlaub jemand anderes gereinigt hat.
**Record past cleanings.** Past cleanings can now be recorded afterwards – even months back, e.g. for the time before v1.19.0 or when someone else cleaned during your holiday.

- Buchungsdetails: Bei einer vergangenen, noch nicht erfassten Reinigung erscheint im Abschnitt „Reinigung“ die Auswahl „Wer hat gereinigt?“, optional die Dauer und der Knopf „✓ Nachtragen“ (Recht „Reinigung zuweisen“) / booking details: for a past cleaning that was not recorded, the "Cleaning" section shows "Who cleaned?", an optional duration and a "✓ Record" button (right "Assign cleaning")
- Nachtragen setzt „gereinigt von“ und „erledigt“ in einem Schritt – ohne Push an die Person und ohne Abhak-Zeitpunkt, damit „Ø Minuten bis zum Abhaken“ nicht verfälscht wird; Kosten und Reinigungsstatistik zählen sie normal mit (Liste: „nachgetragen“) / recording sets "cleaned by" and "done" in one step – no push to the person and no check-off time, so "avg. minutes until checked off" stays correct; costs and cleaning statistics include it as usual (list: "recorded later")
- Nachgetragene Reinigungen lassen sich in den Buchungsdetails wieder öffnen oder in der Dauer korrigieren / recorded cleanings can be reopened or their duration corrected in the booking details
- Schnittstelle: `smoobu/cleaning/set` mit `aktion: nachtragen`; `smoobu/cleaning/get` mit `reservation_id` liefert die Reinigung einer Buchung ohne Zeitfenster / API: `smoobu/cleaning/set` with `aktion: nachtragen`; `smoobu/cleaning/get` with `reservation_id` returns one booking's cleaning without a time window

## 1.19.0 – 2026-11-21

**Deutsch**
- Stabiler Release mit allen Änderungen der Betas 1.19.0b1–1.19.0b12 (Einzelheiten in den Abschnitten unten). Die wichtigsten Neuerungen:
  - **Reinigung:** Reinigungsboard (neue Seite `smoobu-reinigung`, Karte `custom:smoobu-cleaning-card`) mit Zuweisen, Übernehmen, Abhaken und gebuchter Reinigungszeit; Pushes an die Reinigungskraft (bei Zuweisung und am Vorabend); Reinigung auch in den Buchungsdetails; Statistik-Modul „Reinigung“ (wer hat wann welche Wohnung gereinigt); Kosten = Zeit × Stundenlohn je Person
  - **Rollen & Rechte:** Rechte je Rolle einstellbar, eigene Rollen, neue Rolle **„Reinigung“** (nur Vorname des Gastes), neue Rechte „Kalender sehen“, „Reinigung übernehmen und abhaken“, „Reinigung zuweisen“
  - **Fokus-Modus je Rolle:** Benutzer der Rolle sehen in Home Assistant nur Smoobu – ohne Seitenleiste und Menüs, andere Seiten leiten auf die Startseite um (zentral eingestellt, Standard für „Reinigung“)
  - **Neue HA-Benutzer werden gemeldet** (HA-Meldung + Push), damit Rechte nicht vergessen werden
  - **Türcodes:** Zufallscode je Buchung oder statischer Code je Wohnung (z. B. Schlüsseltresor), Gültigkeit, Smoobu-Notiz, Entitäten, Schloss-Adapter (Matter, Z-Wave JS, ZHA, Zigbee2MQTT, eigenes Skript); der Code geht nie an die KI
  - **Strom, Wasser, Heizung** konstant oder gemessen aus Zählern (je Buchung ab Vorheizstart, Leerstand separat oder anteilig); **Nebenkostenabrechnung** hochladen und von der KI auswerten lassen
  - **Module abschaltbar:** Reinigung, Kosten, Preise
  - **Einstellungen neu sortiert:** neuer Reiter „Reinigung & Zugang“, Entitäten per Dropdown mit vorgefilterten Vorschlägen
  - **Schnelleres Laden** (Kartendatei komprimiert und zwischenspeicherbar), rund 530 englische Texte ergänzt
- **Hinweise beim Umstieg von 1.18.0**
  - **Standardrechte geändert:** „Betrieb“ ohne „Preise ändern“; „Mitarbeiter“ ohne „Kalender ändern“, dafür mit „Reinigung zuweisen“. Wer diese Rollen nutzt, bitte unter Einstellungen → Benutzer & Rechte prüfen (in der Rolle angepasste Rechte bleiben unverändert)
  - Für das Reinigungsboard eine Ansicht mit Pfad `smoobu-reinigung` und der Karte `custom:smoobu-cleaning-card` anlegen (siehe `docs/dashboard-vorlage.yaml`); der Reiter erscheint dann automatisch
  - Die Option „Reinigung je Aufenthalt“ ist jetzt der **Standard-Stundenlohn** (bei 60 min bleibt der Betrag gleich)
  - Türcodes sind standardmäßig aus; Strom/Wasser/Heizung bleiben „Konstant“, bis ein Zähler gewählt wird
  - Beim ersten Start werden vorhandene HA-Benutzer still übernommen – gemeldet werden nur neue

![Reinigungsboard](https://raw.githubusercontent.com/Grunor/ha-Smoobu/main/docs/screenshots/reinigung.png)
![Buchungsdetails mit Zugang und Reinigung](https://raw.githubusercontent.com/Grunor/ha-Smoobu/main/docs/screenshots/buchungsdetails.png)
![Rollen und Rechte](https://raw.githubusercontent.com/Grunor/ha-Smoobu/main/docs/screenshots/einstellungen_rollen.png)
![Fokus-Modus](https://raw.githubusercontent.com/Grunor/ha-Smoobu/main/docs/screenshots/einstellungen_fokus.png)
![Module](https://raw.githubusercontent.com/Grunor/ha-Smoobu/main/docs/screenshots/einstellungen_module.png)
![Türcodes](https://raw.githubusercontent.com/Grunor/ha-Smoobu/main/docs/screenshots/einstellungen_tuercode.png)
![Stromkosten aus Zähler](https://raw.githubusercontent.com/Grunor/ha-Smoobu/main/docs/screenshots/einstellungen_strom.png)
![Statistik Reinigung](https://raw.githubusercontent.com/Grunor/ha-Smoobu/main/docs/screenshots/statistik_reinigung.png)

**English**
- Stable release with all changes of betas 1.19.0b1–1.19.0b12 (details in the sections below). Main changes:
  - **Cleaning:** cleaning board (new page `smoobu-reinigung`, card `custom:smoobu-cleaning-card`) to assign, take over and tick off cleanings with booked cleaning time; pushes to the cleaner (on assignment and the evening before); cleaning also in the booking details; statistics module "Cleaning" (who cleaned which property when); costs = time × hourly wage per person
  - **Roles & permissions:** permissions per role configurable, custom roles, new role **"Cleaning"** (guest first name only), new permissions "View calendar", "Take over and tick off cleaning", "Assign cleaning"
  - **Focus mode per role:** users of the role only see Smoobu in Home Assistant – no sidebar and menus, other pages redirect to the start page (configured centrally, default for "Cleaning")
  - **New HA users are reported** (HA notification + push) so permissions are not forgotten
  - **Door codes:** random code per booking or a static code per property (e.g. key safe), validity, Smoobu note, entities, lock adapters (Matter, Z-Wave JS, ZHA, Zigbee2MQTT, own script); the code never goes to the AI
  - **Electricity, water, heating** constant or measured from meters (per booking from pre-heating start, vacancy separate or distributed); **upload the utility bill** and let the AI read it
  - **Switchable modules:** cleaning, costs, prices
  - **Settings reorganised:** new tab "Cleaning & access", entities via dropdown with pre-filtered suggestions
  - **Faster loading** (card file compressed and cacheable), about 530 English texts added
- **Notes when upgrading from 1.18.0**
  - **Default permissions changed:** "Operations" without "Change prices"; "Staff" without "Change calendar" but with "Assign cleaning". If you use these roles, please check under Settings → Users & permissions (permissions customised in a role stay as they are)
  - For the cleaning board create a view with path `smoobu-reinigung` and the card `custom:smoobu-cleaning-card` (see `docs/dashboard-vorlage.yaml`); the tab then appears automatically
  - The option "cleaning per stay" is now the **standard hourly wage** (at 60 min the amount stays the same)
  - Door codes are off by default; electricity/water/heating stay "Constant" until a meter is chosen
  - On the first start existing HA users are taken over silently – only new ones are reported

## 1.19.0b12 – 2026-11-21

### Geändert / Changed
- **Neuer Einstellungs-Reiter „Reinigung & Zugang“:** Reinigungszeit und Stundenlöhne (vorher „Kosten & Preise“), Pushes an Reinigungskräfte (vorher „Benachrichtigungen“) und Türcodes (vorher „Allgemein & Abruf“) an einer Stelle. „Kosten & Preise“ zeigt die Reinigung nur noch als Summe je Aufenthalt.
- **Buchungsdetails:** eigene Abschnitte „Zugang“ (Türcode) und „Reinigung“ statt Zeilen unter „Aufenthalt“; die Reinigungszeit speichert beim Ändern wie auf dem Reinigungsboard. Hinweis auf die Standardzeiten, wenn Ankunft/Abreise leer sind.
- **Einheitliche Begriffe:** Rechte „Kalender sehen“ / „Kalender ändern“ (wie die Seite „Kalender“), Module kurz „Reinigung“, „Kosten“, „Preise“. Gespeicherte Rechte bleiben gültig.
- **Englisch:** rund 530 fehlende englische Texte der Karten ergänzt (u. a. alles aus 1.19).
- README-Bilder neu erzeugt.
- **New settings tab "Cleaning & access":** cleaning time and hourly wages (previously "Costs & prices"), pushes to cleaners (previously "Notifications") and door codes (previously "General & polling") in one place.
- **Booking details:** own sections "Access" (door code) and "Cleaning"; cleaning time saves on change like on the cleaning board. Hint on default times if arrival/departure are empty.
- **Consistent terms:** permissions "View calendar" / "Change calendar", modules "Cleaning", "Costs", "Prices". Stored permissions stay valid.
- **English:** about 530 missing English card texts added (incl. everything from 1.19).
- README images regenerated.

## 1.19.0b11 – 2026-11-21

### Geändert / Changed
- **Schnelleres Laden der Karten:** Die Kartendatei wird komprimiert ausgeliefert (gzip, ca. 170 statt 570 KB; wird beim Start einmalig erzeugt) und darf im Browser zwischengespeichert werden (Adresse enthält die Version, nach Updates lädt die neue Datei trotzdem). Spürbar vor allem am Handy und über Nabu Casa.
- **Faster card loading:** the card file is served compressed (gzip, about 170 instead of 570 KB; created once at startup) and may be cached by the browser (the URL contains the version, so updates still load the new file). Noticeable mainly on phones and via Nabu Casa.

## 1.19.0b10 – 2026-11-21

### Neu / New
- **Module abschaltbar** (Einstellungen → Allgemein & Abruf → Module, Standard alle an): **Reinigung** (Reinigungsboard, Reinigung in den Buchungsdetails, Pushes, Aufgaben, Statistik-Modul; aus = Reinigungskosten nach Standardlohn), **Kosten & Deckungsbeitrag** (variable Kosten, Deckungsbeitrag in Finanzen/Statistik, Zählermessung ohne Recorder-Abfragen, Nebenkosten-Upload) und **Preise & Empfehlungen** (Bewertung & Empfehlung, Preis-/Last-Minute-Aufgaben, Aufschläge, Genius, Last-Minute). Ausgeschaltet verschwinden Seiten, Blöcke, Pushes und Aufgaben; gespeicherte Daten bleiben. Sind Kosten und Preise aus, entfällt der Reiter „Kosten & Preise“.
- **Switchable modules** (Settings → General & polling → Modules, all on by default): **Cleaning**, **Costs & contribution margin** and **Prices & recommendations**. When off, pages, blocks, pushes and tasks disappear; stored data is kept. With costs and prices off, the "Costs & prices" tab is hidden.

## 1.19.0b9 – 2026-11-21

### Geändert / Changed
- **Reinigungsboard:** Wer „Gästedaten sehen“ darf (alle Standardrollen außer „Reinigung“), sieht den vollen Gastnamen; die Rolle „Reinigung“ weiterhin nur den Vornamen.
- **Cleaning board:** users with "View guest data" (all default roles except "Cleaning") see the full guest name; the "Cleaning" role still only sees the first name.

## 1.19.0b8 – 2026-11-21

### Neu / New
- **Neue HA-Benutzer werden gemeldet:** Wird in Home Assistant ein Benutzer angelegt (auch während die Integration nicht lief), erscheint eine HA-Meldung und ein sofortiger Push an alle Smoobu-Empfänger mit dem Hinweis, Rolle und Fokus-Modus dringend zu prüfen (Link zu den Smoobu-Einstellungen). Beim ersten Start werden vorhandene Benutzer still übernommen; Systembenutzer werden ignoriert.
- **New HA users are reported:** when a user is created in Home Assistant (also while the integration was not running), an HA notification and an immediate push to all Smoobu recipients ask to check role and focus mode urgently (link to the Smoobu settings). Existing users are taken over silently on the first start; system users are ignored.

## 1.19.0b7 – 2026-11-21

### Neu / New
- **Fokus-Modus je Rolle** (Einstellungen → Benutzer & Rechte → Fokus-Modus, nur Admins): Benutzer ausgewählter Rollen sehen in Home Assistant nur noch Smoobu – Seitenleiste und Menüs (Suche, Assist, Drei-Punkte) sind ausgeblendet, jede andere Seite (andere Dashboards, Verlauf, Energie …) leitet auf die Startseite der Rolle um. Startseite je Rolle wählbar (Automatisch = Reinigung für reine Reinigungsrollen, sonst Übersicht). Standard: an für „Reinigung“. Zentral eingestellt, ohne Eingriff am Gerät; Admins sind nie betroffen. Hinweis: Sperre der Oberfläche, nicht der HA-API – Smoobu-Daten prüft weiterhin der Server.
- **Focus mode per role** (Settings → Users & permissions → Focus mode, admins only): users of selected roles only see Smoobu in Home Assistant – sidebar and menus (search, Assist, three dots) are hidden and every other page (other dashboards, history, energy …) redirects to the role's start page. Start page selectable per role (automatic = cleaning page for cleaning-only roles, otherwise overview). Default: on for "Cleaning". Configured centrally, no access to the device needed; admins are never affected. Note: this locks the UI, not the HA API – Smoobu data is still checked by the server.

## 1.19.0b6 – 2026-11-21

### Korrigiert / Fixed
- Stundenlohn 0 €/h wurde in den Einstellungen als leer angezeigt (und beim nächsten Speichern entfernt).
- An hourly wage of 0 €/h was shown as empty in the settings (and removed on the next save).

## 1.19.0b5 – 2026-11-21

### Geändert / Changed
- **Standardrechte der Rollen:** „Betrieb“ ohne „Preise ändern“; „Mitarbeiter“ ohne „Belegung ändern“, dafür mit „Reinigung zuweisen“. Angepasste Rollen in den Einstellungen bleiben unverändert.
- **Default role rights:** "Operations" without "Change prices"; "Staff" without "Change occupancy" but with "Assign cleaning". Roles customised in the settings stay as they are.

### Korrigiert / Fixed
- Stundenlohn 0 €/h je Reinigungskraft (z. B. Inhaber) wurde ignoriert und durch den Standardlohn ersetzt.
- An hourly wage of 0 €/h per cleaner (e.g. owner) was ignored and replaced by the default wage.

## 1.19.0b4 – 2026-11-21

### Neu / New
- **Entitäten per Dropdown wählen** (Strom-/Wasser-/Heizungszähler, Preis-Entitäten, Vorheizstart, Schloss/Skript): Auswahlliste mit vorgefilterten Vorschlägen – passend zur Ferienwohnung (Name, Kürzel, Bereich, „FeWo“) bzw. zum Zweck (z. B. „Vorheiz“, „Strompreis“) oben unter „Vorschläge“, alle übrigen darunter; „Andere Entität…“ für freie Eingabe. Preis-Vorschläge nur noch mit Währung (kein CO₂ je kWh).
- **Pick entities from a dropdown** (power/water/heat meters, price entities, preheat start, lock/script): list with pre-filtered suggestions – matching the holiday apartment (name, code, area, "FeWo") or the purpose (e.g. "preheat", "electricity price") on top under "Suggestions", all others below; "Other entity…" for free input. Price suggestions only with a currency (no CO₂ per kWh).

## 1.19.0b3 – 2026-11-21

### Neu / New
- **Reinigung in den Buchungsdetails bearbeiten:** dieselben Aktionen wie auf dem Reinigungsboard – zuweisen (Recht „Reinigung zuweisen“), übernehmen/abgeben, erledigt/wieder offen und Reinigungszeit (Recht „Reinigung“). Gilt für Reinigungen im Zeitraum des Boards (7 Tage zurück bis 60 Tage voraus).
- **Edit the cleaning in the booking details:** the same actions as on the cleaning board – assign ("Assign cleaning" right), take over/hand back, done/reopen and cleaning time ("Cleaning" right). Applies to cleanings within the board's range (7 days back to 60 days ahead).

### Korrigiert / Fixed
- „Zuweisen →“ bei „Reinigung nicht zugewiesen“ leitete auf die erste Dashboard-Ansicht um, wenn die Ansicht `smoobu-reinigung` fehlte – jetzt Hinweis, wie die Seite angelegt wird.
- "Assign →" on "Cleaning not assigned" redirected to the first dashboard view when the `smoobu-reinigung` view was missing – now shows how to add the page.

## 1.19.0b2 – 2026-11-21

### Neu / New
- **Statischer Türcode je Wohnung** (Einstellungen → Allgemein & Abruf → Türcodes → „Code“): Modus „Zufall je Buchung“ (Standard) oder „Statisch“ mit festem Code (4–12 Ziffern/Buchstaben), z. B. für einen Schlüsseltresor. Jede Buchung bekommt diesen Code – in der Smoobu-Notiz, in den Buchungsdetails (Kennzeichen „statisch“, kein „Neu erzeugen“), in den Türcode-Entitäten (Attribut `art`) und über den Platzhalter `{{ turcode }}`. Wird der Code geändert oder der Modus gewechselt, bekommen alle laufenden und kommenden Buchungen den neuen Code (Notiz ersetzt, ein eingestelltes Schloss neu programmiert). Statische Codes werden wie alle Türcodes vor jeder KI-Anfrage durch den Platzhalter ersetzt.
- **Static door code per apartment** (Settings → General & polling → Door codes → "Code"): mode "random per booking" (default) or "static" with a fixed code (4–12 digits/letters), e.g. for a key safe. Every booking gets this code – in the Smoobu note, in the booking details (marked "static", no "renew"), in the door code entities (attribute `art`) and via the `{{ turcode }}` placeholder. Changing the code or the mode updates all current and upcoming bookings (note replaced, a configured lock reprogrammed). Static codes are replaced by the placeholder before every AI request like all door codes.

## 1.19.0b1 – 2026-11-21

> Beta / Pre-release

**Deutsch**
- **Rollenkonfigurator** (Einstellungen → Benutzer & Rechte, nur Admins): Rechte je Rolle per Häkchen einstellbar, „↺ Standard“ je Rolle, **eigene Rollen** anlegen, umbenennen, löschen (max. 10). „Kein Zugriff“ bleibt fest. Gespeichert werden nur Abweichungen vom Standard (neue Optionen `role_rights`, `custom_roles`). Kombinationen wie „Preise ändern“ ohne „Finanzen sehen“ sind erlaubt, die Karte zeigt dazu einen Hinweis. Gelöschte eigene Rolle → betroffene Benutzer bekommen die Standardrolle; ist sie selbst Standardrolle, wird das Speichern abgelehnt
- Neue Rechte **„Belegung sehen (nur Vorname des Gastes)“**, **„Reinigung übernehmen und abhaken“**, **„Reinigung zuweisen“**. „Gästedaten und Buchungen sehen“ schließt „Belegung sehen“ ein. Übersicht und Kalender brauchen jetzt nur noch „Belegung sehen“; ohne „Gästedaten“ liefert das Backend vom Gast nur den Vornamen (keine Kontaktdaten, Notizen, Smoobu-Rohdaten; Suche nur im Vornamen)
- Neue Standardrolle **„Reinigung“**: Belegung sehen + Reinigung übernehmen und abhaken. Verwalter und Betrieb bekommen alle neuen Rechte, Mitarbeiter „Reinigung übernehmen und abhaken“
- **Reinigungsboard** – neue Karte `custom:smoobu-cleaning-card` und Seite `smoobu-reinigung` (Reiter erscheint, sobald die Ansicht existiert): Reinigung je Abreise mit Check-out, nächster Anreise (Uhrzeit, Personen, Hund) und Gästewechsel; zuweisen, selbst übernehmen/abgeben, abhaken. Nicht zugewiesene sind für alle mit Recht „Reinigung“ sichtbar; wer zuweisen darf, sieht sie zusätzlich im Aufgaben-Board unter dem neuen Reiter **„Reinigung“** (nächste 7 Tage)
- **Push für Reinigungen** an die zugewiesene Person (bei Zuweisung/Abgabe und am Vorabend, Uhrzeit einstellbar, Standard 18:00, hält die Ruhezeit ein). Handy je Person unter Einstellungen → Benachrichtigungen → Reinigung (Optionen `cleaning_phones`, `cleaning_notify`, `cleaning_remind_time`)
- **Statistik-Modul „Reinigung“**: wer hat wann welche Wohnung gereinigt – je Person (Anteil, Gästewechsel, Hunde, Gäste Ø, Nächte, Median Zeit vom Check-out bis zum Abhaken), je Monat, je Wohnung, Liste; dazu nicht abgehakte Reinigungen. Erfasst ab dem Update (beim Abhaken wird ein Schnappschuss gespeichert, erledigte Einträge bleiben 3 Jahre)
- Neue WebSocket-Befehle `smoobu/cleaning/get`, `smoobu/cleaning/set`, `smoobu/cleaning/stats`
- **Stromkosten konstant oder gemessen** (Einstellungen → Kosten & Preise → Stromkosten): „Konstant“ bleibt Standard (wie bisher). „Aus Zähler“: Verbrauch je Buchung aus der stündlichen HA-Langzeitstatistik eines Stromzählers je Wohnung, ab Vorheizstart (optionaler Zeitstempel-Sensor, sonst Check-in − 4 h, einstellbar) bis Check-out; Strompreis optional aus einer Entität (Verlauf, davor fester Preis); Netzanteil optional **stündlich** aus dem Energie-Dashboard (Netzbezug ÷ Hausverbrauch). **Strom im Leerstand** wahlweise **separat als Fixkosten** (Standard, Hinweis im Statistik-Modul Deckungsbeitrag) oder **anteilig** nach Gästenächten auf die Buchungen. Buchungen ohne Messwert (vor Zählerstart, Zukunft) bleiben geschätzt; Feld `strom_quelle` je Buchung. Monatstabelle mit kWh, Aufenthalte, Leerstand, Netzanteil, Kosten und Vorschlag „Ø kWh je Gästenacht“ für den konstanten Wert
- **Nebenkostenabrechnung von der KI auswerten** (Kosten & Preise): PDF/JPG/PNG hochladen (max. 15 MB, nur lokal gespeichert in `smoobu_belege/`, eigene nicht durchsuchbare Medienquelle `smoobu` für den KI-Anhang). Die KI des Assistenten liest Heizung, Warmwasser, Wasser, Strom und Preis; Vorschlag je Wert mit alt/neu, Herleitung (z. B. ÷ Gästenächte aus Smoobu), Fundstelle und Prüfung (Plausibilität, Abgleich Gästenächte und gemessener Zähler). Übernommen wird nur nach Auswahl und „Speichern“. Die KI-Sperre gilt auch hier; die Datei geht vollständig an die gewählte KI (Hinweis in der Karte)
- **Wasser und Heizung ebenfalls konstant oder aus Zähler** (Kosten & Preise → Wasserkosten / Heizkosten): Wasserzähler (m³ oder L) × Preis je m³ Frisch- + Abwasser, Heizungszähler (Wärme kWh, Gas m³, Öl L) × Preis je Einheit, jeweils fest oder aus einer Entität; Option „Zähler misst auch Warmwasser“. Standard bleibt „Konstant“. Vorheizen und Leerstand gelten gemeinsam für alle Zähler (Block „Messung“); `wasser_quelle`/`heizung_quelle` je Buchung
- **Reinigung = Zeit × Stundenlohn**: Standard-Reinigungszeit (60 min) und Standard-Stundenlohn; je Reinigungskraft ein eigener Lohn (gilt für Reinigungen, die die Person laut Reinigungsboard erledigt hat oder die ihr zugewiesen sind). Die bisherige Option „Reinigung je Aufenthalt“ ist jetzt der Standard-Stundenlohn – bei 60 min bleibt der Betrag gleich. Statistik „Reinigung“ zeigt Kosten gesamt und je Person; Feld `reinigung_kosten` je Buchung
- **Reinigungszeit je Reinigung buchbar** (Reinigungsboard und Buchungsdetails, Feld „Dauer“ in Minuten; leer = Standardzeit, Standard 60 min). Kosten = gebuchte Dauer × Stundenlohn der Person; Statistik „Reinigung“ mit Ø Zeit je Person, Zeit je Reinigung (* = Standard) und Anzahl gebuchter Zeiten
- **Türcodes** (Einstellungen → Allgemein & Abruf → Türcodes, Standard aus): Zufallscode je Buchung, automatisch bei neuer Buchung (keine für Sperrzeiten), Stellen einstellbar (4–10, Standard 6) aus kryptografischem Zufall, ohne triviale Codes (1234, 1111, 1212 …) und ohne Doppelte bei überschneidender Gültigkeit. Gültig ab Check-in − 2 h bis Check-out + 1 h (einstellbar); bei geänderten Zeiten wandert die Gültigkeit mit, der Code bleibt. Eigene Zeile „Türcode: … (gültig …)“ in der Smoobu-Notiz (abschaltbar, Rest der Notiz bleibt), Anzeige in den Buchungsdetails mit „Kopieren“ und „Neu erzeugen“ (Recht „Belegung ändern“), Sehen nur mit „Gästedaten sehen“. **Schloss-Adapter je Wohnung:** kein Schloss, Matter (`matter.set_lock_credential`, ab HA 2026.4), Z-Wave JS, ZHA, Zigbee2MQTT oder eigenes Skript – Code wird 10 min vor Gültigkeitsbeginn in einen freien Code-Platz geschrieben und nach Ende bzw. bei Storno gelöscht; Fehler als HA-Meldung. Neue Entitäten „Türcode aktueller Gast“ / „Türcode nächster Gast“ je Wohnung. Antwortvorschläge nutzen den Platzhalter `{{ turcode }}`, der erst beim Senden lokal ersetzt wird – der Code geht nie an die KI
- Neue WebSocket-Befehle `smoobu/doorcode/get|renew`, `smoobu/energie/leerstand`, `smoobu/nebenkosten/list|analyse|delete`, HTTP `POST /api/smoobu/nebenkosten/<entry_id>`
- Karte `custom:smoobu-timeline-card`: Standardtitel jetzt „Kalender & Preise“ (vorher „Belegungsplan“), passend zur Seite **Kalender**
- README und Screenshots auf den Stand von 1.18.0 gebracht (Funktionsliste, neue Bilder zu Was ist neu, Einrichtung, Deckungsbeitrag, Saison-Matrix, Saisons, Kalender-Auswahl, Buchungen, Umbuchen; Optionen Saisons und Push „Umbuchung“)
- GitHub: Formulare für Fehlerberichte und Funktionswünsche (Fragen → Discussions), PR-Vorlage, `CONTRIBUTING.md`, `SECURITY.md` (private Meldung über GitHub), Verhaltenskodex; neue Prüfung `validate.yml` (hassfest, HACS, pytest) und `requirements_test.txt`

**English**
- **Role configurator** (Settings → Users & permissions, admins only): permissions per role via checkboxes, "↺ Default" per role, **custom roles** (create, rename, delete, max. 10). "No access" stays fixed. Only deviations from the defaults are stored (new options `role_rights`, `custom_roles`). Combinations such as "Change prices" without "View finances" are allowed; the card shows a hint. Deleting a custom role → affected users get the default role; if it is the default role itself, saving is refused
- New permissions **"View occupancy (guest first name only)"**, **"Take over and tick off cleaning"**, **"Assign cleaning"**. "View guest data and bookings" includes "View occupancy". Overview and calendar now only need "View occupancy"; without "guest data" the backend only delivers the guest's first name (no contact data, notes, raw Smoobu data; search only in the first name)
- New default role **"Cleaning"**: view occupancy + take over and tick off cleaning. Manager and operations get all new permissions, staff gets "Take over and tick off cleaning"
- **Cleaning board** – new card `custom:smoobu-cleaning-card` and page `smoobu-reinigung` (tab appears once the view exists): one cleaning per departure with check-out, next arrival (time, guests, dog) and same-day changeover; assign, take over/hand back, tick off. Unassigned cleanings are visible to everybody with the cleaning permission; those allowed to assign also see them on the task board under the new tab **"Cleaning"** (next 7 days)
- **Cleaning push** to the assigned person (on assignment/hand-back and the evening before, time configurable, default 18:00, respects quiet hours). Phone per person under Settings → Notifications → Cleaning (options `cleaning_phones`, `cleaning_notify`, `cleaning_remind_time`)
- **Statistics module "Cleaning"**: who cleaned which property when – per person (share, changeovers, dogs, average guests, nights, median time from check-out to tick-off), per month, per property, list; plus cleanings not ticked off. Recorded from the update on (a snapshot is stored when ticking off, done entries are kept for 3 years)
- New WebSocket commands `smoobu/cleaning/get`, `smoobu/cleaning/set`, `smoobu/cleaning/stats`
- **Electricity costs constant or measured** (Settings → Costs & prices → Electricity): "Constant" stays the default (as before). "From meter": consumption per booking from the hourly HA long-term statistics of an energy meter per property, from pre-heating start (optional timestamp sensor, otherwise check-in − 4 h, configurable) to check-out; price optionally from an entity (history, before that the fixed price); grid share optionally **hourly** from the energy dashboard (grid import ÷ house consumption). **Vacancy electricity** either **separately as fixed costs** (default, note in the statistics module contribution margin) or **distributed** to bookings by guest nights. Bookings without measurement (before the meter, future) stay estimated; field `strom_quelle` per booking. Monthly table with kWh, stays, vacancy, grid share, costs and suggestion "avg. kWh per guest night" for the constant value
- **Let the AI read your utility bill** (Costs & prices): upload PDF/JPG/PNG (max. 15 MB, stored locally only in `smoobu_belege/`, own non-browsable media source `smoobu` for the AI attachment). The assistant's AI reads heating, hot water, water, electricity and price; suggestion per value with old/new, derivation (e.g. ÷ guest nights from Smoobu), source location and checks (plausibility, guest nights and measured meter). Applied only after selection and "Save". The AI lock applies; the file is sent completely to the chosen AI (note in the card)
- **Water and heating also constant or from a meter** (Costs & prices → Water costs / Heating costs): water meter (m³ or L) × price per m³ fresh + waste water, heating meter (heat kWh, gas m³, oil L) × price per unit, each fixed or from an entity; option "meter also measures hot water". Default stays "Constant". Pre-heating and vacancy apply to all meters (block "Measurement"); `wasser_quelle`/`heizung_quelle` per booking
- **Cleaning = time × hourly wage**: standard cleaning time (60 min) and standard hourly wage; an own wage per cleaner (applies to cleanings the person did according to the cleaning board or that are assigned to them). The previous option "cleaning per stay" is now the standard hourly wage – at 60 min the amount stays the same. Statistics "Cleaning" shows costs in total and per person; field `reinigung_kosten` per booking
- **Cleaning time bookable per cleaning** (cleaning board and booking details, field "Duration" in minutes; empty = standard time, default 60 min). Costs = booked duration × the person's hourly wage; statistics "Cleaning" with average time per person, time per cleaning (* = standard) and number of booked times
- **Door codes** (Settings → General & polling → Door codes, default off): random code per booking, created automatically for new bookings (none for blocks), digits configurable (4–10, default 6) from cryptographic randomness, without trivial codes (1234, 1111, 1212 …) and without duplicates for overlapping validity. Valid from check-in − 2 h to check-out + 1 h (configurable); when times change the validity follows, the code stays. Own line "Türcode: … (gültig …)" in the Smoobu note (can be switched off, rest of the note stays), shown in the booking details with "Copy" and "Renew" (permission "Change occupancy"), visible only with "View guest data". **Lock adapter per property:** no lock, Matter (`matter.set_lock_credential`, HA 2026.4+), Z-Wave JS, ZHA, Zigbee2MQTT or own script – the code is written to a free code slot 10 min before validity starts and removed after the end or on cancellation; errors as HA notification. New entities "Door code current guest" / "Door code next guest" per property. Reply suggestions use the placeholder `{{ turcode }}`, replaced locally only when sending – the code never goes to the AI
- New WebSocket commands `smoobu/doorcode/get|renew`, `smoobu/energie/leerstand`, `smoobu/nebenkosten/list|analyse|delete`, HTTP `POST /api/smoobu/nebenkosten/<entry_id>`
- Card `custom:smoobu-timeline-card`: default title is now "Calendar & prices" (previously "Occupancy plan"), matching the **Calendar** page
- README and screenshots updated to 1.18.0 (feature list, new images for what's new, setup, contribution margin, season matrix, seasons, calendar selection, bookings, rebooking; options seasons and push "Rebooking")
- GitHub: forms for bug reports and feature requests (questions → Discussions), PR template, `CONTRIBUTING.md`, `SECURITY.md` (private reporting via GitHub), code of conduct; new check `validate.yml` (hassfest, HACS, pytest) and `requirements_test.txt`

## 1.18.0 – 2026-11-20

**Deutsch**
- Stabiler Release mit allen Änderungen der Betas 1.17.1b1–1.17.1b4 und 1.18.0b1–1.18.0b9 (Einzelheiten in den Abschnitten unten). Die wichtigsten Neuerungen:
  - **Einstellungen im Dashboard** (neue Karte `custom:smoobu-settings-card`) mit **Benutzerrollen** und Rechten je Seite/Aktion
  - **Bewertung & Empfehlung**, Preise per Button übernehmen und rückgängig machen, Last-Minute- und Lücken-Hinweise, Aufgaben-Board **„Wartet auf dich“**
  - **Kosten & Preise**: variable Kosten, Deckungsbeitrag, Preisuntergrenzen je Kanal; neues Statistik-Modul **Deckungsbeitrag** mit Brücke
  - **Statistik**: Ehrentafel, Saison-Matrix mit Abweichungen, eigene Module mit Vorlagen/Vorschau/Bearbeiten, Anordnung im HA-Benutzerprofil
  - **Saisons** frei einstellbar, mit automatischer Erkennung aus den bisherigen Jahren
  - **Finanzen** mit Filter und Vergleich wie die Statistik; Seite **Kalender** (vorher „Belegung“)
  - **Buchungen**: Summen je Gruppe, Stammgäste, **Umbuchen** (Beta) in den Details
  - **Benachrichtigungen**: Ruhezeit je Push-Art, neue Push-Art **Umbuchung**
  - **„Was ist neu“** in der Kopfzeile und neue Einstellungen im Reiter „Einrichtung“
  - Korrekturen: Preise für einzelne Nächte, Sperren bei Smoobu-Konten mit Pflichtfeldern im Buchungsformular
- **Hinweise beim Umstieg von 1.17.0**
  - Benutzerrollen: Admins haben alle Rechte. Alle anderen HA-Benutzer bekommen die Standardrolle **„Betrieb“** (alles außer Einstellungen ändern) – bitte unter Einstellungen → Benutzer & Rechte prüfen
  - Neue Einstellungen (Saisons, variable Kosten, Push „Umbuchung“, Ruhezeit je Push-Art, Rollen) erscheinen in der Übersicht unter „Wartet auf dich“ → **Einrichtung**
  - Die Seite „Belegung“ heißt jetzt „Kalender“ (Pfad `smoobu-kalender`). Bestehende Dashboards mit `smoobu-belegung` funktionieren weiter; zum Umbenennen den Pfad der Ansicht ändern
  - Für die Seite Einstellungen eine Ansicht mit Pfad `smoobu-einstellungen` und der Karte `custom:smoobu-settings-card` anlegen (siehe README / `docs/dashboard-vorlage.yaml`)

**English**
- Stable release with all changes of betas 1.17.1b1–1.17.1b4 and 1.18.0b1–1.18.0b9 (details in the sections below). Main changes:
  - **Settings in the dashboard** (new card `custom:smoobu-settings-card`) with **user roles** and rights per page/action
  - **Rating & recommendation**, apply prices with one click and undo, last-minute and gap hints, task board **"Waiting for you"**
  - **Costs & prices**: variable costs, contribution margin, price floors per channel; new statistics module **contribution margin** with bridge
  - **Statistics**: hall of fame, season matrix with deviations, custom modules with templates/preview/edit, arrangement in the HA user profile
  - **Seasons** freely adjustable, with automatic detection from past years
  - **Finances** with filters and comparison like the statistics; page **Calendar** (formerly "Occupancy")
  - **Bookings**: totals per group, returning guests, **rebooking** (beta) in the details
  - **Notifications**: quiet hours per push type, new push type **Rebooking**
  - **"What's new"** in the header and new settings in the "Setup" tab
  - Fixes: prices for single nights, blocking for Smoobu accounts with required fields in the booking form
- **Notes when upgrading from 1.17.0**
  - User roles: admins have all rights. All other HA users get the default role **"Operations"** (everything except changing settings) – please check under Settings → Users & rights
  - New settings (seasons, variable costs, "Rebooking" push, quiet hours per push type, roles) appear in the overview under "Waiting for you" → **Setup**
  - The page "Occupancy" is now called "Calendar" (path `smoobu-kalender`). Existing dashboards with `smoobu-belegung` keep working; to rename, change the path of the view
  - For the settings page create a view with path `smoobu-einstellungen` and the card `custom:smoobu-settings-card` (see README / `docs/dashboard-vorlage.yaml`)

## 1.18.0b9 – 2026-11-20

> Beta / Pre-release

**Deutsch**
- **Einstellungen: Kanäle per Dropdown statt Freitext.** Provisionen, Aufschläge je Kanal, Direktkanäle und „Zahlung über das Portal“ wählen Kanäle aus einer Liste in drei Gruppen: **Kanäle mit Buchungen** (alle geladenen Buchungen ab „Daten abrufen seit“, inkl. Stornos und künftiger, mit Anzahl), **in den Einstellungen genutzt** und **weitere Smoobu-Kanäle** (Kanaltabelle der Smoobu-API-Doku, z. B. HomeToGo, Hundeurlaub.de, HRS). Bereits eingetragene Kanäle und Sperr-Kanäle fehlen in der Liste. Ein neuer Provisions-Kanal startet mit dem Satz von „Alle übrigen Portale“, ein neuer Aufschlag mit 0 %. Kanalnamen in den Tabellen lassen sich nicht mehr per Freitext umbenennen. „Weitere Kanäle mit Buchungen“ unter der Provisionstabelle übernimmt einen Kanal per Klick
- Hintergrund: Smoobu hat **keinen API-Endpunkt für angebundene Kanäle**. Ein angebundenes Portal ohne bisherige Buchung erscheint deshalb in der Katalog-Gruppe. Sobald eine Buchung kommt, steht es unter „Kanäle mit Buchungen“
- Options-Dialog: Direktkanäle und „Zahlung über das Portal“ bieten dieselbe Kanalliste (eigene Namen weiter möglich)
- **Ruhezeit je Push-Art einstellbar.** Jede Push-Art (Buchung, Storno/Änderung, Gästenachricht, KI-Vorschlag, Zahlung, Briefing, Lücken) hat den Schalter **„Hält Ruhezeit ein“**: an = wird in der Ruhezeit gesammelt und zum Ende zugestellt, aus = kommt immer sofort. In der Einstellungs-Karte zeigt der Block Ruhezeit, welche Arten warten. Standard wie bisher (Buchung, Storno, Vorschlag warten; Zahlung, Briefing, Lücken sofort). Der Schalter „Gästenachrichten trotzdem sofort“ entfällt, sein Wert wird übernommen. Dringende Vorschläge und Bestätigungen/Fehler kommen weiter immer sofort. Neue Optionen `notify_<art>_quiet`, `notify_quiet_messages` wird für Downgrades mitgeführt
- **„Was ist neu“ und neue Einstellungen.** Neues Register `neuigkeiten.py` (je Neuerung Titel, Kurztext DE/EN, Zielseite, Stelle, nötiges Recht):
  - Kopfzeile aller Smoobu-Seiten: **„✨ Neu“** mit Anzahl ungelesener Neuerungen; die Liste zeigt Titel, Kurzbeschreibung und „Ansehen →“ bzw. „Einstellen →“. Der Link öffnet die Seite, springt zur Stelle und hebt sie kurz hervor (bei Einstellungen mit dem passenden Reiter). „Alle als gelesen markieren“, gelesene einblendbar
  - **„NEU“-Markierung an der Stelle selbst** (z. B. Modul Deckungsbeitrag, Saison-Matrix, „＋ Modul“, Block Saisons, Push „Umbuchung“, Ruhezeit, Buchungen, Umbuchen, Kalender-Hinweis); verschwindet, sobald gelesen (Klick auf die Markierung genügt)
  - Gelesen je HA-Benutzer im Benutzerprofil (`frontend/user_data`, Schlüssel `smoobu_neu_gesehen`) – auf allen Geräten gleich
  - **„Wartet auf dich“ → neuer Reiter „Einrichtung“**: neue Optionen, die für die eigene Ferienwohnung einzustellen sind (Saisons, Push „Umbuchung“, Ruhezeit je Push-Art, variable Kosten, Benutzerrollen), mit „Einstellen →“ und Erledigt/Später wie die übrigen Aufgaben. Nur mit Recht „Einstellungen“. Die neue Kategorie erscheint auch bei bereits gespeicherter Kategorienauswahl, bis diese erneut gespeichert wird
  - `smoobu/info` liefert `neuigkeiten` (nach Rechten gefiltert)
- **Buchungsdetails: Umbuchen (Zeitraum / Unterkunft).** Bei Direktbuchungen „📅 Umbuchen“: neue Anreise, Abreise und ggf. Unterkunft (Wohnungen desselben Kontos), „Prüfen“ zeigt Nächte vorher → nachher, Überschneidungen mit Buchungen/Sperren, Hinweis auf Mindestaufenthalt und einen **Preisvorschlag** (alter Preis ± Tagespreise der alten/neuen Nächte, damit Reinigung/Rabatte erhalten bleiben; ohne alte Tagespreise anteilig), im Feld änderbar. Laufende Aufenthalte lassen sich verlängern/verkürzen. Smoobu dokumentiert das Ändern von Zeitraum/Unterkunft per API nicht: die Integration sendet die Änderung, liest die Buchung danach bei Smoobu nach und meldet klar, falls Smoobu sie nicht übernommen hat; der Preis wird erst danach in einem zweiten Schritt gespeichert. Portalbuchungen zeigen nur den Hinweis, dass sie im Portal geändert werden müssen. Rechte: Umbuchen „Belegung“, Preis „Finanzen“. Neuer Websocket `smoobu/booking/move` (mit `dry_run`), Backend `umbuchung.py`
- Umbuchen ist in der Oberfläche als **BETA** gekennzeichnet, bis es mit echten Smoobu-Buchungen bestätigt ist
- Screenshot-Werkzeug: `SMOOBU_KLICK_DIALOG` (Klicks im Buchungsdialog)
- **Neue Push-Art „Umbuchung“ (Zeitraum / Unterkunft).** Ändert sich Anreise, Abreise oder die Unterkunft einer Buchung, kommt „📅 Umgebucht: Gast“ bzw. „🏠 Unterkunft gewechselt: Gast“ mit Vorher → Nachher (Zeitraum mit Nächten, Wohnungsname); weitere gleichzeitige Änderungen (Personen, Ankunft, Preis) stehen darunter. Eigene Einstellungen (an/aus, Empfänger, Ruhezeit) in der Einstellungs-Karte und im Options-Dialog; ohne eigene Einstellung gilt „Storno & Änderung“. Ist die Umbuchung ausgeschaltet, kommt die Änderung wie bisher unter „Storno & Änderung“. Unterkunftswechsel wurden bisher gar nicht gemeldet
- **Fehlerbehebung: Preise für eine einzelne Nacht.** Smoobu lehnte `"T:T"` mit 422 „Date range … is invalid“ ab; ein einzelner Tag geht jetzt als `"JJJJ-MM-TT"` (laut Smoobu-Doku). Betrifft Kalender „Preis setzen“, Last-Minute/Empfehlung „Übernehmen“, Lücken-Vorschläge und „Rückgängig“ (dort bei unterschiedlichen alten Preisen je Tag)
- **Fehlerbehebung: Sperren im Kalender.** Verlangt das Smoobu-Konto im Buchungsformular Pflichtfelder (Vorname, Nachname, E-Mail, Telefon, Adresse …), lehnte Smoobu die Sperre mit 400 ab. Die Integration sendet die Sperre zuerst ohne Gastdaten und ergänzt bei diesem Fehler genau die verlangten Felder mit neutralen Platzhaltern („Sperre Home Assistant“, `sperre@example.com` – reservierte, nie zustellbare Domain) und sendet einmal erneut
- **Kalender: Auswahl wie eine Buchung.** Erster Tipp = Anreise, zweiter Tipp = Abreise (19. + 20. = 1 Nacht); ein einzelner Tipp = 1 Nacht ab diesem Tag. Der Abreisetag ist markiert, die Leiste zeigt „Anreise … → Abreise … (n Nächte)“. Bisher zählte jeder angetippte Tag als Nacht. Dadurch auch korrigiert: „Anpassen“ einer nicht buchbaren Lücke markierte eine Nacht zu viel
- **Saisons einstellbar und automatisch erkannt.** Einstellungen → Allgemein & Abruf → **Saisons**: 2–6 Saisons mit eigenem Namen und Startmonat, jede läuft bis zum Start der nächsten (auch über den Jahreswechsel); Monatsleiste zur Kontrolle, „Standard (Jahreszeiten)“ stellt Winter/Frühling/Sommer/Herbst wieder her. **Automatische Erkennung** aus den abgeschlossenen Jahren: RevPAR je Monat im Verhältnis zum Jahres-Ø (Median über die Jahre), daraus die beste Aufteilung in 2, 3 und 4 zusammenhängende Saisons (je ≥ 2 Monate) mit Index, Auslastung und erklärter Schwankung, Empfehlung markiert; „Übernehmen“ füllt die Saisons, gespeichert wird mit „Speichern“. Ab 2 abgeschlossenen Jahren
- Die Saisons gelten überall in Statistik und Finanzen: Zeitraum „Saison“ (Blättern, Vorperiode, Vorjahr mit unterschiedlich langen Saisons), Gruppierung „Saison“ im Baukasten und in den Modulen. Bei Zeitraum „Saison“ zeigt die Filterleiste die Definition aller Saisons, die gewählte hervorgehoben
- Neue Option `saisons` (Liste aus `name`, `start`), Backend `seasons.py` (`validate`, `from_options`, `month_map`, `order`, `detect`); `smoobu/info` liefert `saisons`, Einstellungs-Meta `saison_erkennung` und `saison_standard`; `stats.query(..., seasons=)`
- **Statistik: Anordnung und eigene Module bleiben erhalten.** Sie werden jetzt im HA-Benutzerprofil gespeichert (`frontend/user_data`, Schlüssel `smoobu_statistik_layout`) statt nur im Browser-Speicher des Geräts. Sie überstehen damit Updates, App-Neuinstallationen und geleerte Caches und gelten auf allen Geräten desselben HA-Benutzers. Eine bisher nur lokal gespeicherte Anordnung wird beim ersten Laden einmalig übernommen. Werkbank/Einfach bleibt je Gerät
- **Statistik: neues Modul „Deckungsbeitrag“** (direkt nach den Kennzahlen, auch in gespeicherten Anordnungen). Gleicher Zeitraum, Vergleich und Kanalfilter wie die Kennzahlen. Kacheln DB, DB je belegter Nacht, DB-RevPAR, variable Kosten, Netto, belegte Nächte mit Vergleich (bei „Stichtag Vorjahr“ zusätzlich Endstand des DB). **Brücke „Was hat den DB verändert?“**: DB Vergleich → Preis je Nacht → weniger/mehr Nächte (Umsatz minus eingesparte bzw. zusätzliche variable Kosten) → Kosten je Nacht → DB jetzt; Summe exakt = Veränderung. Dazu ein Satz mit dem Ergebnis und DB je Monat mit Vergleichslinie. Fixkosten sind nicht enthalten
- Saison-Matrix: zusätzliche Kennzahl **DB**
- **Statistik → eigene Module: nachträglich einstellbar, Vorschau, Vorlagen.** Jedes eigene Modul hat im Kopf einen Darstellungs-Umschalter (Balken, Linie, Heatmap, Tabelle, Kennzahl – sofort gespeichert) und **✎ Bearbeiten** (auch unter „Anordnen“): öffnet den Baukasten mit allen Einstellungen; „Änderungen speichern“ überschreibt das Modul an seiner Stelle, „Als neues Modul“ legt eine Kopie an. Der Baukasten zeigt eine **Vorschau** mit aktuellem Zeitraum und Filter, die bei jeder Änderung neu lädt. **Vorlagen** zum Einfügen (z. B. Umsatz je Monat nach Kanal, Auslastung nach Wochentag, Preis je Nacht nach Saison und Kanal, Netto je Nacht nach Aufenthaltsdauer, Vorlauf/Stornoquote je Kanal, Stammgäste, Hunde je Saison, Gästesprachen, Deckungsbeitrag je Monat); Vorlagen mit Kennzahlen, die die Installation nicht liefert, werden ausgeblendet
- Eigene Module: Kanalnamen in Legende, Achse, Tabellen- und Heatmap-Kopf wie im Rest der Karte (z. B. „Direktbuchung“ statt „Direct booking“)
- Screenshot-Werkzeug: `SMOOBU_KLICK_VOLL=1` (ganze Seite nach Klick), `SMOOBU_KLICK_WARTEN` (ms)
- **Statistik: Kennzahl-Kacheln ohne Datum.** „Vgl. X“ ohne „(Stand TT.MM.JJ)“; der Stichtag steht weiter in der Vergleichsauswahl und im Tooltip
- **Stammgäste in Buchungsliste und Details.** Die Buchungsliste zeigt hinter dem Namen ein Abzeichen „↻ 2× · Mai 25“ (frühere Aufenthalte und Monat des letzten), Tooltip mit genauem Zeitraum. In den Buchungsdetails steht im Block Gast die Zeile **Stammgast**: „2× bei uns · zuletzt 01.05.25 – 04.05.25“, ein Klick auf den Zeitraum öffnet die frühere Buchung, bei Neukunden „Nein – erster Aufenthalt“. Wiedererkennung wie in der Statistik (Smoobu-Gast-ID, E-Mail oder voller Name), über alle Wohnungen des Kontos, nur echte Aufenthalte (ohne Stornos/Sperren) mit Anreise vor dieser Buchung. CSV-Export mit `besuche_vorher`, `zuletzt_anreise`, `zuletzt_abreise`
- `smoobu/bookings` und `smoobu/booking` liefern je Buchung `besuche_vorher` und ggf. `zuletzt_id`, `zuletzt_anreise`, `zuletzt_abreise`, `zuletzt_wohnung_id` (nur mit Recht „Gäste“). Backend `analytics.guest_history`
- **Buchungen: Summen in den Trennzeilen.** Die Trennzeilen Anstehend / Aktuell / Vergangen zeigen spaltengenau dieselben Summen wie die Fußzeile: Nächte, Personen, Brutto, Kosten, Netto, Netto/Nacht (Summe Netto ÷ Summe Nächte) und Offen (bei 0 leer). Wie bisher ohne Sperren und Stornos. Fußzeile und Trennzeilen nutzen denselben Code. „1 Buchungen“ heißt jetzt „1 Buchung“
- **Statistik → Saison-Matrix: Abweichungs-Indikatoren.** Jede Zelle zeigt klein unter dem Wert, wie sie zum Durchschnitt liegt: Monatszellen gegen das Ø desselben Monats, die Ø-Spalte gegen das Ø aller Monate (Saisonstärke), die Jahreszeile gegen Ø Jahr. ▲/▼ mit Abweichung, Auslastung in Prozentpunkten, sonst in %; unter ±3 PP bzw. ±5 % „≈“. Noch offene Monate und das laufende Jahr grau (Buchungsstand, keine Bewertung), offene Monate ohne Buchung ohne Indikator. Tooltip mit genauer Abweichung und Bezugswert, Legende erklärt die Indikatoren
- `smoobu/settings/get` → `meta.kanal_auswahl` (`buchungen` mit `name`, `buchungen`, `letzte`; `eingestellt`; `katalog`; `alle`). `meta.kanaele` enthält jetzt nur noch genutzte Kanäle (Buchungen + Einstellungen) statt einer festen Grundliste

**English**
- **Settings: channels from a dropdown instead of free text.** Commissions, markups per channel, direct channels and "payment via the portal" pick channels from a list in three groups: **channels with bookings** (all loaded bookings since "Fetch data since", incl. cancellations and future ones, with count), **used in the settings** and **other Smoobu channels** (channel table of the Smoobu API docs, e.g. HomeToGo, Hundeurlaub.de, HRS). Channels already entered and block channels are left out. A new commission channel starts with the rate of "All other portals", a new markup with 0 %. Channel names in the tables can no longer be renamed as free text. "Other channels with bookings" below the commission table adds a channel with one click
- Background: Smoobu has **no API endpoint for connected channels**. A connected portal without any booking yet therefore appears in the catalogue group. As soon as a booking arrives, it is listed under "Channels with bookings"
- Options dialog: direct channels and "payment via the portal" offer the same channel list (custom names still possible)
- **Quiet hours per push type.** Every push type (booking, cancellation/change, guest message, AI suggestion, payment, briefing, gaps) has the switch **"Respects quiet hours"**: on = collected during quiet hours and delivered when they end, off = always immediately. In the settings card the quiet hours block lists which types wait. Defaults as before (booking, cancellation, suggestion wait; payment, briefing, gaps immediately). The switch "Guest messages immediately anyway" is gone, its value is carried over. Urgent suggestions and confirmations/errors still always arrive immediately. New options `notify_<type>_quiet`, `notify_quiet_messages` is kept for downgrades
- **"What's new" and new settings.** New registry `neuigkeiten.py` (per change title, short text DE/EN, target page, location, required right):
  - Header of all Smoobu pages: **"✨ New"** with the number of unread changes; the list shows title, short description and "View →" or "Configure →". The link opens the page, jumps to the location and highlights it briefly (for settings with the matching tab). "Mark all as read", read ones can be shown
  - **"NEW" badge at the location itself** (e.g. contribution margin module, season matrix, "＋ Module", seasons block, "Rebooking" push, quiet hours, bookings, rebook, calendar hint); disappears once read (clicking the badge is enough)
  - Read state per HA user in the user profile (`frontend/user_data`, key `smoobu_neu_gesehen`) – the same on all devices
  - **"Waiting for you" → new tab "Setup"**: new options to configure for your own holiday rental (seasons, "Rebooking" push, quiet hours per push type, variable costs, user roles), with "Configure →" and done/later like the other tasks. Only with the "settings" right. The new category also appears with an already saved category selection until it is saved again
  - `smoobu/info` returns `neuigkeiten` (filtered by rights)
- **Booking details: rebook (dates / property).** For direct bookings "📅 Rebook": new arrival, departure and optionally property (properties of the same account), "Check" shows nights before → after, overlaps with bookings/blocks, a minimum stay hint and a **price suggestion** (old price ± daily prices of old/new nights, so cleaning/discounts are kept; without old daily prices pro rata), editable. Current stays can be extended/shortened. Smoobu does not document changing dates/property via API: the integration sends the change, reads the booking back from Smoobu and reports clearly if Smoobu did not apply it; the price is only saved afterwards in a second step. Portal bookings only show a hint that they must be changed in the portal. Rights: rebooking "occupancy", price "finances". New websocket `smoobu/booking/move` (with `dry_run`), backend `umbuchung.py`
- Rebooking is marked **BETA** in the UI until it is confirmed with real Smoobu bookings
- Screenshot tool: `SMOOBU_KLICK_DIALOG` (clicks inside the booking dialog)
- **New push type "Rebooking" (dates / property).** If arrival, departure or the property of a booking changes, "📅 Rebooked: guest" or "🏠 Property changed: guest" arrives with before → after (dates with nights, property name); other simultaneous changes (guests, arrival time, price) are listed below. Own settings (on/off, recipients, quiet hours) in the settings card and the options dialog; without own setting "Cancellation / change" applies. If rebooking is switched off, the change arrives as before under "Cancellation / change". Property changes were not reported at all before
- **Fix: prices for a single night.** Smoobu rejected `"D:D"` with 422 "Date range … is invalid"; a single day is now sent as `"YYYY-MM-DD"` (as documented by Smoobu). Affects calendar "Set price", last-minute/recommendation "Apply", gap suggestions and "Undo" (there with different old prices per day)
- **Fix: blocking in the calendar.** If the Smoobu account requires fields in the booking form (first name, last name, e-mail, phone, address …), Smoobu rejected the block with 400. The integration first sends the block without guest data and, on this error, adds exactly the requested fields with neutral placeholders ("Sperre Home Assistant", `sperre@example.com` – reserved, never deliverable domain) and retries once
- **Calendar: selection like a booking.** First tap = arrival, second tap = departure (19th + 20th = 1 night); a single tap = 1 night from that day. The departure day is marked, the bar shows "Arrival … → Departure … (n nights)". Previously every tapped day counted as a night. This also fixes: "Adjust" for an unbookable gap selected one night too many
- **Seasons adjustable and detected automatically.** Settings → General & fetching → **Seasons**: 2–6 seasons with their own name and start month, each runs until the next one starts (also across the turn of the year); month bar for checking, "Default (seasons of the year)" restores winter/spring/summer/autumn. **Automatic detection** from the completed years: RevPAR per month relative to the yearly average (median over the years), from that the best split into 2, 3 and 4 contiguous seasons (≥ 2 months each) with index, occupancy and explained variation, recommendation marked; "Apply" fills in the seasons, saved with "Save". From 2 completed years
- The seasons apply everywhere in statistics and finances: period "Season" (paging, previous period, previous year with seasons of different length), grouping "Season" in the builder and in the modules. With period "Season" the filter bar shows the definition of all seasons, the selected one highlighted
- New option `saisons` (list of `name`, `start`), backend `seasons.py` (`validate`, `from_options`, `month_map`, `order`, `detect`); `smoobu/info` returns `saisons`, settings meta `saison_erkennung` and `saison_standard`; `stats.query(..., seasons=)`
- **Statistics: arrangement and custom modules are kept.** They are now stored in the HA user profile (`frontend/user_data`, key `smoobu_statistik_layout`) instead of only in the browser storage of the device. They therefore survive updates, app reinstalls and cleared caches and apply to all devices of the same HA user. An arrangement so far stored only locally is taken over once on the first load. Workbench/simple stays per device
- **Statistics: new module "Contribution margin"** (right after the KPIs, also in saved layouts). Same period, comparison and channel filter as the KPIs. Tiles CM, CM per occupied night, CM-RevPAR, variable costs, net, occupied nights with comparison (with "same day last year" also the final CM). **Bridge "What changed the CM?"**: CM comparison → price per night → fewer/more nights (revenue minus saved or additional variable costs) → costs per night → CM now; the sum equals the change exactly. Plus a sentence with the result and CM per month with comparison line. Fixed costs are not included
- Season matrix: additional measure **CM**
- **Statistics → custom modules: adjustable afterwards, preview, templates.** Every custom module has a view switch in its header (bars, line, heatmap, table, KPI – saved immediately) and **✎ Edit** (also under "Arrange"): opens the builder with all settings; "Save changes" overwrites the module in place, "As new module" creates a copy. The builder shows a **preview** with the current period and filter that reloads on every change. **Templates** to insert (e.g. revenue per month by channel, occupancy by weekday, price per night by season and channel, net per night by length of stay, lead time/cancellation rate by channel, returning guests, dogs by season, guest languages, contribution margin per month); templates with measures the installation does not provide are hidden
- Custom modules: channel names in legend, axis, table and heatmap headers as in the rest of the card (e.g. "Direktbuchung" instead of "Direct booking" in German)
- Screenshot tool: `SMOOBU_KLICK_VOLL=1` (full page after click), `SMOOBU_KLICK_WARTEN` (ms)
- **Statistics: KPI tiles without date.** "Comp. X" without "(as of DD.MM.YY)"; the reference day is still shown in the comparison selector and the tooltip
- **Returning guests in the booking list and details.** The booking list shows a badge "↻ 2× · May 25" after the name (earlier stays and month of the last one), tooltip with the exact dates. The booking details show the row **Returning guest** in the guest block: "2× with us · last 01.05.25 – 04.05.25", clicking the dates opens the earlier booking, new guests show "No – first stay". Recognition as in the statistics (Smoobu guest ID, e-mail or full name), across all properties of the account, only real stays (no cancellations/blocks) arriving before this booking. CSV export with `besuche_vorher`, `zuletzt_anreise`, `zuletzt_abreise`
- `smoobu/bookings` and `smoobu/booking` return `besuche_vorher` per booking and, if any, `zuletzt_id`, `zuletzt_anreise`, `zuletzt_abreise`, `zuletzt_wohnung_id` (only with the "guests" right). Backend `analytics.guest_history`
- **Bookings: totals in the group rows.** The group rows Upcoming / Current / Past show the same column-aligned totals as the footer: nights, guests, gross, costs, net, net/night (total net ÷ total nights) and open (empty when 0). As before without blocks and cancellations. Footer and group rows share the same code. "1 Bookings" now reads "1 Booking"
- **Statistics → season matrix: deviation indicators.** Every cell shows a small indicator below the value: month cells vs. the Ø of the same month, the Ø column vs. the Ø of all months (seasonal strength), the year row vs. Ø year. ▲/▼ with deviation, occupancy in percentage points, otherwise in %; below ±3 pp or ±5 % "≈". Months still open and the current year in grey (booking status, no rating), open months without bookings without indicator. Tooltip with exact deviation and reference value, legend explains the indicators
- `smoobu/settings/get` → `meta.kanal_auswahl` (`buchungen` with `name`, `buchungen`, `letzte`; `eingestellt`; `katalog`; `alle`). `meta.kanaele` now only contains channels in use (bookings + settings) instead of a fixed base list

## 1.18.0b8 – 2026-11-17

> Beta / Pre-release

**Deutsch**
- **Finanzen: Filter und Vergleich wie in der Statistik.** Gleiche Filterleiste (gemeinsamer Code): Zeitraum Monat/Quartal/Saison/Jahr/Frei mit ‹ › blättern, Vergleich **Stichtag Vorjahr** (neuer Standard) / Ganzes Vorjahr / Vorperiode, Raster, Wohnungsauswahl (ohne Kopfzeilen-Auswahl), Kanal-Chips; die Leiste läuft beim Scrollen mit (am Handy nicht). Was es nur in den Finanzen gibt, bleibt: „Kein Vergleich“, Mehrfachvergleich (1–10 Jahre/Perioden) und die bisherigen Zeiträume als **Schnellwahl** (Vormonat, Folgemonat, Vorjahr, Jahr bis heute, letzte/nächste 12 Monate, gesamter Zeitraum)
- Finanzen: Bei „Stichtag Vorjahr“ zeigen Brutto, Netto, Auslastung, Netto/Nacht und Buchungen zusätzlich den **Endstand** des Vergleichszeitraums (wie Statistik, nur wenn der Zeitraum am Stichtag noch lief); Kopfzeile nennt das Stichtag-Datum
- Finanzen: **Raster** Auto/Tag/Woche/Monat für das Diagramm (Wochen = ISO-Kalenderwochen, Randwochen auf den Zeitraum gekürzt). `smoobu/analytics` hat dafür den neuen Parameter `raster` (`auto` = bisheriges Verhalten: bis 62 Tage je Tag, sonst je Monat; „Tag“ über 400 Tage → Wochen)
- Kartenoptionen Finanzen: `period` versteht weiter alle bisherigen Werte (`jahr_bis_heute` … werden zur Schnellwahl, `custom` = Frei), `compare: vorjahr_stand` = `stichtag`; neu `raster`
- Seite **„Belegung“ heißt jetzt „Kalender“** – Reiter, Dashboard-Vorlage und Pfad (`smoobu-kalender` statt `smoobu-belegung`). Bestehende Dashboards funktionieren ohne Änderung weiter: Hat ein Dashboard nur die alte Ansicht `smoobu-belegung`, zeigt der Reiter dorthin. Übersicht: Option `kalender_path` (Standard `smoobu-kalender`) ersetzt `belegung_path`, die alte Option gilt weiter

**English**
- **Finance: filters and comparison as in the statistics.** Same filter bar (shared code): period month/quarter/season/year/custom with ‹ › paging, comparison **same day last year** (new default) / full previous year / previous period, grid, property selection (unless the header shows one), channel chips; the bar stays visible while scrolling (not on phones). Finance-only features remain: "no comparison", multi-period comparison (1–10 years/periods) and the previous periods as **quick select** (previous month, next month, previous year, year to date, last/next 12 months, whole period)
- Finance: with "Same day last year", gross, net, occupancy, net/night and bookings also show the **final value** of the comparison period (as in the statistics, only if the period was still running on the reference day); the header names the reference date
- Finance: chart **grid** auto/day/week/month (weeks = ISO calendar weeks, edge weeks trimmed to the period). `smoobu/analytics` has a new parameter `raster` (`auto` = previous behaviour: daily up to 62 days, otherwise monthly; "day" over 400 days → weeks)
- Finance card options: `period` still accepts all previous values (`jahr_bis_heute` … become quick select, `custom` = custom), `compare: vorjahr_stand` = `stichtag`; new `raster`
- Page **"Occupancy" is now "Calendar"** – tab, dashboard template and path (`smoobu-kalender` instead of `smoobu-belegung`). Existing dashboards keep working unchanged: if a dashboard only has the old view `smoobu-belegung`, the tab points there. Overview: option `kalender_path` (default `smoobu-kalender`) replaces `belegung_path`, the old option still works

## 1.18.0b7 – 2026-11-17

> Beta / Pre-release

**Deutsch**
- **Ehrentafel** (Statistik, neues Modul nach „Gäste“, nur Werkbank): Fun-Statistik mit zwei Ranglisten der abgeschlossenen Aufenthalte (Abreise im Zeitraum) – 🏆 **Die Goldene Fußmatte** (hoher Preis je Nacht netto, wenig Anliegen, pünktlich, früh gebucht, Stammgast-Bonus +25) und 🪠 **Die Rostige Klobürste** (Extra-Stunden durch früheren Check-in/späteren Check-out gegenüber den Standardzeiten, Billigpreis, viele Gastnachrichten je Nacht, kurzer Aufenthalt, hoher Portal-Abzug). Je Kriterium Perzentil-Rang 0–100, gleich gewichtet; fehlende Werte zählen neutral. Je Platz Medaille, Vorname + Initial, zwei Sprüche, Tooltip mit allen Kriterien, Klick öffnet die Buchung; Hinweis unter 5 Gästen. Niemand steht auf beiden Listen. Neuer Websocket-Modus `smoobu/stats` → `mode: ranking` (Recht „Finanzen“). Nur Anzeige, nichts wird gespeichert oder verschickt
- Statistik, Modul Gäste: je Merkmal (Personen, Hund, Stammgäste, Sprache) neben dem Anteil der **Buchungen** auch der Anteil der **Nächte** (Doppelbalken, Tooltip mit Anzahl). Buchungen nach Anreise im Zeitraum, Nächte = belegte Nächte im Zeitraum
- Statistik, Kennzahlenleiste: Bei „Stichtag Vorjahr“ zeigt jede Kachel zusätzlich den **Endstand** des Vergleichszeitraums (mit Abstand in % bzw. PP) und das Stichtag-Datum. Pfeil und Farbe bewerten weiter gegen den Stand am Stichtag. Nur wenn der Vergleichszeitraum am Stichtag noch lief (sonst sind beide gleich)
- Statistik: Zeitraum „Saison“ zeigte bei Frühling, Sommer und Herbst „undefined“ statt des Namens (Monatsschlüssel 1-basiert statt 0-basiert)

**English**
- **Hall of fame** (statistics, new module after "Guests", workbench only): fun statistics with two rankings of completed stays (departure in the period) – 🏆 **The Golden Doormat** (high net price per night, few requests, punctual, booked early, regular bonus +25) and 🪠 **The Rusty Toilet Brush** (extra hours from earlier check-in/later check-out compared with the default times, bargain price, many guest messages per night, short stay, high portal deduction). Percentile rank 0–100 per criterion, equally weighted; missing values count as neutral. Per place medal, first name + initial, two quips, tooltip with all criteria, click opens the booking; notice below 5 guests. Nobody appears on both lists. New websocket mode `smoobu/stats` → `mode: ranking` (permission "finances"). Display only, nothing is stored or sent
- Statistics, Guests module: for each attribute (people, dog, repeat guests, language) the share of **nights** is shown next to the share of **bookings** (double bar, tooltip with counts). Bookings by arrival in the period, nights = occupied nights within the period
- Statistics, KPI bar: with "Same day last year" every tile also shows the **final value** of the comparison period (with difference in % or PP) and the reference date. Arrow and colour still rate against the status on the reference day. Only when the comparison period was still running on the reference day (otherwise both are equal)
- Statistics: period "Season" showed "undefined" instead of the name for spring, summer and autumn (month keys 1-based instead of 0-based)

## 1.18.0b6 – 2026-11-17

> Beta / Pre-release

**Deutsch**
- **Datenschutz-Stufe für die KI** (Optionen → KI-Assistent und Einstellungskarte → KI-Assistent → Datenschutz): Standard (Voreinstellung, auch für bestehende Installationen), Streng, Maximal, Individuell. Standard ersetzt bekannte Gastnamen durch Platzhalter (`[GAST_VORNAME]`, `[GAST_NAME]`, `[GAST_NACHNAME]`) und setzt sie nach der Antwort lokal wieder ein, schwärzt zusätzlich Adresse, PLZ/Ort, Kennzeichen, Geburtsdatum und Ausweisnummer und gibt Daten relativ an (`[ANREISE]`/`[ABREISE]` im Entwurf, lokal ersetzt). Gilt für Gästenachricht, Verlauf, Lernbeispiele (Name des Gastes der jeweiligen Buchung), Status-Entitäten (laufende und nahe Gäste) und „Wissen erzeugen“ (Vorlagen mit Buchungsbezug ab dem nächsten Import). Streng: nur 2 Nachrichten Verlauf, ohne Kanal/Bezahlstatus. Maximal: nur Gästenachricht + Wissensdatenbank. Individuell: neun Einzelschalter mit Beschreibung der Einbuße. Neue Optionen `ai_privacy`, `ai_pseudonym`, `ai_redact_extended`, `ai_dates_relative`, `ai_send_dates`, `ai_send_guests`, `ai_send_payment`, `ai_history`, `ai_examples`, `ai_status`, `ai_host_names`
- **Eigene Namen** (`ai_host_names`, Standard: Wörter aus dem Kontonamen) werden nie ersetzt – sonst würde z. B. eure Signatur bei einem gleichnamigen Gast zum Platzhalter
- **„Was geht an die KI?“** in der Einstellungskarte: letzte KI-Anfrage (exakter Text, nur im Speicher) und Probelauf mit der laufenden/nächsten Buchung ohne KI-Aufruf (auch bei gesperrter KI). Neuer Websocket-Befehl `smoobu/assistant/preview` (Recht „Antworten“); Assistent-Zustand mit `datenschutz` und `letzte_ki_anfrage`
- Grenzen: nur bekannte Namen und typische Muster; die Gästenachricht bleibt Freitext. Details in der README unter „Datenschutz-Stufe für die KI“

**English**
- **Privacy level for the AI** (options → AI assistant and settings card → AI assistant → privacy): Standard (default, also for existing installations), Strict, Maximum, Custom. Standard replaces known guest names with placeholders (`[GAST_VORNAME]`, `[GAST_NAME]`, `[GAST_NACHNAME]`) and restores them locally after the reply, additionally redacts address, postcode/town, licence plate, date of birth and ID number, and uses relative dates (`[ANREISE]`/`[ABREISE]` in the draft, replaced locally). Applies to guest message, history, learning examples (name of the guest of that booking), status entities (current and upcoming guests) and "build knowledge" (templates with booking reference from the next import). Strict: only 2 messages of history, no channel/payment status. Maximum: guest message + knowledge base only. Custom: nine individual switches with a description of the loss. New options `ai_privacy`, `ai_pseudonym`, `ai_redact_extended`, `ai_dates_relative`, `ai_send_dates`, `ai_send_guests`, `ai_send_payment`, `ai_history`, `ai_examples`, `ai_status`, `ai_host_names`
- **Own names** (`ai_host_names`, default: words of the account name) are never replaced – otherwise e.g. your signature would become a placeholder for a guest with the same name
- **"What goes to the AI?"** in the settings card: last AI request (exact text, memory only) and a dry run with the current/next booking without calling the AI (works with AI locked too). New websocket command `smoobu/assistant/preview` (permission "reply"); assistant state with `datenschutz` and `letzte_ki_anfrage`
- Limits: only known names and typical patterns; the guest message stays free text. Details in the README under "Privacy level for the AI"

## 1.18.0b5 – 2026-11-17

> Beta / Pre-release

**Deutsch**
- **Übersicht → „Wartet auf dich“ als Aufgaben-Board:** Reiter mit Zählern (Alle · Nachrichten · Rechnungen · Preise · Last-Minute · Lücken). Neu dabei: Preisempfehlungen der Monate (senken/erhöhen), Feiertagsnächte und Wochenend-Aufschlag, Last-Minute-Nächte mit Vorschlag und kurze Lücken – jeweils mit „Übernehmen …“ bzw. „Anpassen …“ (gleicher Dialog wie in der Statistik). Jede Aufgabe hat „✓ Erledigt“ (ausblenden) und „Später“ (morgen wieder), gespeichert im Backend und damit für alle Benutzer gleich; ändert sich der Inhalt (neue Gastnachricht, anderer Preisvorschlag), erscheint sie wieder. „Alle“ zeigt je Kategorie höchstens 2 mit Link „weitere“. Welche Kategorien erscheinen, steht in den Einstellungen unter Allgemein & Abruf (Option `task_categories`). Neue Websocket-Befehle `smoobu/tasks/get` und `smoobu/tasks/set` (Recht je Kategorie: Nachrichten = Antworten, Rechnungen = Belegung, Preise/Last-Minute/Lücken = Preise)
- **Übersicht ohne Recht „Finanzen“:** Umsatz-Kacheln und Fußzeile entfallen, Rest bleibt nutzbar (vorher Fehler)

**English**
- **Overview → "Waiting for you" as a task board:** tabs with counts (all · messages · invoices · prices · last minute · gaps). New: monthly price recommendations (lower/raise), holiday nights and weekend markup, last-minute nights with a suggestion and short gaps – each with "Apply …" or "Adjust …" (same dialog as in statistics). Every task has "✓ Done" (hide) and "Later" (back tomorrow), stored in the backend and therefore the same for all users; if the content changes (new guest message, different price suggestion) it reappears. "All" shows at most 2 per category with a "more" link. Which categories appear is set under settings → general & polling (option `task_categories`). New websocket commands `smoobu/tasks/get` and `smoobu/tasks/set` (permission per category: messages = reply, invoices = occupancy, prices/last minute/gaps = prices)
- **Overview without the "finances" permission:** revenue tiles and footer are omitted, the rest stays usable (previously an error)

## 1.18.0b4 – 2026-11-17

> Beta / Pre-release

**Deutsch**
- **Genius-Check (Einstellungen → Kosten & Preise):** zählt die Booking.com-Buchungen der letzten 24 Monate mit Genius-Gast (Booking.com schreibt „booker_is_genius“ in die Notiz) und zeigt den Anteil neben der Option „Anteil Genius-Buchungen“, mit Button „Gemessenen Anteil übernehmen“. Den Rabatt selbst liefert Booking.com nicht. Buchungsdatensätze haben dafür das neue Feld `genius`

**English**
- **Genius check (settings → costs & prices):** counts the Booking.com bookings of the last 24 months with a Genius guest (Booking.com writes "booker_is_genius" into the note) and shows the share next to the option "share of Genius bookings", with a "use measured share" button. Booking.com does not provide the discount itself. Booking records get the new field `genius` for this

## 1.18.0b3 – 2026-11-17

> Beta / Pre-release

**Deutsch**
- **Empfehlungen übernehmen (Statistik → Bewertung & Empfehlung):** Button „Übernehmen …“ an jeder Monatsempfehlung, „Preis anpassen …“ immer, dazu Buttons an den Hinweisen (Fr/Sa-Aufschlag, Feiertagsnächte, Mindestaufenthalt, je kurze Lücke). Dialog mit änderbarem Preis bzw. Prozent, Zeitraum (Standard: ab heute bis Monatsende), Mindestaufenthalt sowie den Häkchen „Feiertagsnächte auslassen“ (beim Senken vorbelegt) und „Tage mit eigenem Preis nicht überschreiben“ (vorbelegt; eigener Preis = abweichend vom häufigsten Preis im Zeitraum). Live-Vorschau der Kanalpreise mit Aufschlägen und Netto, Warnung unter der Untergrenze, „Vorschau“ zeigt je Tag alt → neu und was ausgelassen wird, vor dem Schreiben eine Bestätigung. Danach liest die Integration die Preise in Smoobu nach und meldet Abweichungen. Ereignis `smoobu_event` mit `typ: preise_geaendert` bzw. `preise_zurueckgesetzt`
- **Rückgängig:** die letzten Preisänderungen stehen im Modul; „Rückgängig“ setzt die vorher gespeicherten Tageswerte wieder (nur künftige Tage, übersteht Neustarts, je Konto die letzten 30 Änderungen)
- **Benutzerrollen:** Verwalter (alles inkl. Einstellungen), Betrieb (alles außer Einstellungen – Standard, entspricht dem bisherigen Verhalten), Mitarbeiter (Belegung, Gäste, Nachrichten und Antworten, keine Finanzen/Preise), Nur lesen (Belegung, Gäste, Nachrichten), Kein Zugriff. Rollen vergeben nur HA-Admins (Einstellungskarte → „Benutzer & Rechte“, mit Übersicht Rolle × Recht); Admins haben immer alle Rechte. Geprüft im Backend bei allen Websocket-Befehlen der Karten und bei den Aktionen `smoobu.*` (Automationen ohne Benutzer dürfen weiterhin alles). Ohne Recht fehlen Seiten und Buttons, Preise/Umsätze werden aus Buchungsdaten entfernt, Tagespreise ohne Preis ausgeliefert. Bisherige Option „Einstellungen im Dashboard erlauben für“ gilt als Rolle Verwalter. Grenze: normale HA-Entitäten (z. B. Umsatz-Sensoren) kann HA nicht je Benutzer sperren
- **Last-Minute (Hinweis im Modul „Bewertung & Empfehlung“):** freie Nächte im Last-Minute-Fenster mit Auswertung der eigenen Buchungen (Anteil, Netto je Nacht Last-Minute gegen früher gebucht, Ø Aufenthalt) und einem bereinigten Vergleich innerhalb desselben Kanals und Monats (sonst verfälschen Kanal-Aufschläge und Saison das Bild). Standard: kein Rabatt. Ein Rabatt bis zum eingestellten Höchstwert (Standard 10 %, nie unter der Untergrenze) wird nur für Nächte vorgeschlagen, die eine Lücke zwischen zwei Gästen sind oder in einem schwach gebuchten Monat liegen – je Nacht per Button übernehmbar. Zeigt der bereinigte Vergleich eine Prämie ≥ 5 % (mind. 10 Nächte), gibt es stattdessen einen Button „+5 % auf die freien Nächte“. Neue Optionen „Last-Minute-Fenster“ (1–14 Tage, Standard 3) und „Höchster Last-Minute-Rabatt“ (Standard 10 %) unter Kosten & Preise
- **Neue Websocket-Befehle:** `smoobu/rates/apply` (mit `dry_run` für die Vorschau), `smoobu/rates/undo`, `smoobu/rates/changes`
- **Einstellungen → Provisionen & Kanäle:** neue Spalte „Provision von Smoobu (24 Monate)“ je Kanal – ✓ Smoobu liefert (mit Ø %, der %-Wert ist dann nur Rückfall), ◐ teilweise (x/y Buchungen) oder „Wert hier wird genutzt“; Direktkanäle gekennzeichnet; Kanäle mit Buchungen ohne eigene Zeile darunter. Gültig = 1–40 % des Preises (darüber als unplausibel ignoriert)
- **Fix:** Bestätigungsdialoge waren ungestylt (der Schriftname mit Anführungszeichen beendete das style-Attribut)

**English**
- **Apply recommendations (statistics → assessment & recommendation):** "Apply …" button on every monthly recommendation, "Adjust price …" always, plus buttons on the notes (Fri/Sat markup, holiday nights, minimum stay, per short gap). Dialog with editable price or percentage, range (default: today until month end), minimum stay and the checkboxes "skip holiday nights" (preset when lowering) and "don't overwrite days with their own price" (preset; own price = different from the most common price in the range). Live preview of channel prices with markups and net, warning below the floor, "Preview" lists old → new per day and what is skipped, confirmation before writing. Afterwards the integration reads the prices back from Smoobu and reports deviations. Event `smoobu_event` with `typ: preise_geaendert` or `preise_zurueckgesetzt`
- **Undo:** recent price changes are listed in the module; "Undo" restores the previously stored daily values (future days only, survives restarts, last 30 changes per account)
- **User roles:** manager (everything incl. settings), operations (everything except settings – default, matches previous behaviour), staff (occupancy, guests, messages and replies, no finances/prices), read only (occupancy, guests, messages), no access. Only HA admins assign roles (settings card → "Users & permissions", with a role × permission overview); admins always have all permissions. Checked in the backend for all card websocket commands and the `smoobu.*` actions (automations without a user may still do everything). Without permission pages and buttons are hidden, prices/revenue are removed from booking data, daily rates come without price. The existing option "Allow dashboard settings for" counts as manager. Limitation: regular HA entities (e.g. revenue sensors) cannot be restricted per user by HA
- **Last minute (note in the assessment & recommendation module):** free nights in the last-minute window with an analysis of the property's own bookings (share, net per night last minute vs. booked earlier, average stay) and an adjusted comparison within the same channel and month (otherwise channel markups and season distort the picture). Default: no discount. A discount up to the configured maximum (default 10 %, never below the floor) is only suggested for nights that are a gap between two guests or fall in a weakly booked month – applicable per night via button. If the adjusted comparison shows a premium ≥ 5 % (at least 10 nights), a "+5 % on the free nights" button is offered instead. New options "last-minute window" (1–14 days, default 3) and "maximum last-minute discount" (default 10 %) under costs & prices
- **New websocket commands:** `smoobu/rates/apply` (with `dry_run` for the preview), `smoobu/rates/undo`, `smoobu/rates/changes`
- **Settings → commissions & channels:** new column "commission from Smoobu (24 months)" per channel – ✓ Smoobu provides (with average %, the % value is then only a fallback), ◐ partly (x/y bookings) or "value here is used"; direct channels marked; channels with bookings but no own row listed below. Valid = 1–40 % of the price (above is ignored as implausible)
- **Fix:** confirmation dialogs were unstyled (the quoted font name ended the style attribute)

## 1.18.0b2 – 2026-11-17

> Beta / Pre-release

**Deutsch**
- **Gesperrte Nächte sind nicht verfügbar:** Auslastung, RevPAR, Netto-RevPAR (Statistik) und die Auslastung der Finanzen/Auswertungs-Sensoren rechnen jetzt mit verfügbaren Nächten = Tage × Wohnungen − gesperrte Nächte. Bisher zählte die Statistik gesperrte Nächte als verfügbar, die Finanzen nicht – jetzt einheitlich. Gesperrte Nächte werden gesondert ausgewiesen (Kennzahl „Auslastung“: „… verfügbar · … gesperrt“, je Zelle `verfuegbar`/`gesperrt`). Die bisherigen Monats-Sensoren (`…_auslastung_monat` usw.) bleiben unverändert
- **Kosten & Preise (neuer Options-Schritt und Reiter in der Einstellungskarte):** variable Kosten je Aufenthalt (Reinigung, Wäsche) und je Nacht (Heizung, Warmwasser, Wasser, Strom). Heizung und Warmwasser als Jahreskosten aus der Nebenkostenabrechnung, verteilt nach Gradtagszahlen (Januar ≈ 12× Juli, Oktober dazwischen) und skaliert auf die Gästenächte des Abrechnungsjahres. Strom mit Netzanteil je Monat: Netzstrom zum Netzpreis, PV-Strom zur Einspeisevergütung. Dazu Aufschläge je Kanal aus dem Smoobu-Preistool sowie Booking.com-Genius (Rabatt und Anteil; ohne Angabe 100 % = vorsichtig). Die Smoobu-API liefert diese Aufschläge nicht – deshalb als Option
- **Deckungsbeitrag:** je Buchung Netto − variable Kosten; neue Statistik-Kennzahlen `var_kosten`, `db`, `db_pro_nacht`, `db_revpar` (auch im Baukasten)
- **Statistik → Bewertung & Empfehlung (neues Modul, direkt nach den Kennzahlen, auch in „Einfach“):** je Monat (laufender + 2) Buchungsstand gegen den Stand der Vorjahre am gleichen Tag (P25–P75, Median), Bewertung schwach/normal/stark (mind. 10 PP Abstand zum Median), Netto- und DB-RevPAR, Prognose. Empfehlung Preis senken (−10 %, deutlich unter allen Vorjahren −15 %) / halten / erhöhen (+10 %) – nur für Monate, die innerhalb von 31 Tagen beginnen, und nie unter der Preisuntergrenze. Preisuntergrenze je Kanal und 1/2/3 Nächte = Basispreis, ab dem der Deckungsbeitrag positiv ist (Aufschlag, Genius und gemessene Kostenquote des Kanals eingerechnet). Hinweise: einheitlicher Preis, Wochenend-Aufschlag (Belegung Fr/Sa gegen So–Do, mit € je Jahr), Einzelnächte (Deckungsbeitrag 1 vs. 2 Nächte), Feiertagsnächte zum Normalpreis (Bayern + Heiligabend/Silvester, mit Belegung der Vorjahre), kurze Lücken mit Untergrenze. Bewusst kein „optimaler Preis“: die Preiselastizität ist ohne Preis-Historie nicht schätzbar

**English**
- **Blocked nights are not available:** occupancy, RevPAR, net RevPAR (statistics) and the occupancy of the finance/analysis sensors now use available nights = days × properties − blocked nights. Previously statistics counted blocked nights as available and finances did not – now consistent. Blocked nights are shown separately (KPI "occupancy": "… available · … blocked", per cell `verfuegbar`/`gesperrt`). The existing monthly sensors (`…_auslastung_monat` etc.) are unchanged
- **Costs & prices (new options step and settings card tab):** variable costs per stay (cleaning, laundry) and per night (heating, hot water, water, electricity). Heating and hot water as annual costs from the utility bill, spread by heating degree days (January ≈ 12× July, October in between) and scaled to the guest nights of the billing year. Electricity with a grid share per month: grid power at the grid price, PV power at the feed-in tariff. Plus markups per channel from the Smoobu pricing tool and Booking.com Genius (discount and share; default 100 % = cautious). The Smoobu API does not provide these markups – hence an option
- **Contribution margin:** per booking net − variable costs; new statistics measures `var_kosten`, `db`, `db_pro_nacht`, `db_revpar` (also in the builder)
- **Statistics → assessment & recommendation (new module, right after the KPIs, also in Simple):** per month (current + 2) bookings on hand vs. previous years on the same day (P25–P75, median), rating weak/normal/strong (at least 10 pp from the median), net and margin RevPAR, forecast. Recommendation lower price (−10 %, clearly below all previous years −15 %) / keep / raise (+10 %) – only for months starting within 31 days and never below the price floor. Price floor per channel and 1/2/3 nights = base price from which the margin is positive (markup, Genius and measured channel cost ratio included). Notes: uniform price, weekend markup (occupancy Fri/Sat vs. Sun–Thu, with € per year), single nights (margin 1 vs. 2 nights), holiday nights at the normal price (Bavaria + Christmas Eve/New Year's Eve, with previous years' occupancy), short gaps with floor. Deliberately no "optimal price": price elasticity can't be estimated without price history

## 1.18.0b1 – 2026-11-17

> Beta / Pre-release

**Deutsch**
- **Einstellungen im Dashboard:** neue Karte `custom:smoobu-settings-card` mit vier Reitern – Benachrichtigungen (je Push-Art an/aus, Empfänger als Handy-Chips, Uhrzeiten, Ruhezeit; Warnung „kein Empfänger“), KI-Assistent (KI erlauben, KI-Entität, Antwortvorschläge, Kontext-Entitäten, Dashboard-Pfad), Provisionen & Kanäle (Provision je Kanal inkl. eigener Kanäle, übrige Portale, Direktkanäle, Kanäle mit Portalzahlung) und Allgemein & Abruf (Webhook, Intervall, Zeiträume, Standardzeiten, Wartezeit, Historie, Wohnungskürzel). Entwurf bleibt bis „Speichern“ lokal, „Verwerfen“ setzt zurück, Fehler erscheinen am Feld und am Reiter. Nach dem Speichern lädt die Integration neu, alle Karten holen danach frische Daten (neues Datenabo)
- **Berechtigung:** neue Option „Einstellungen im Dashboard erlauben für“ (HA-Benutzer). Admins dürfen immer, die gewählten Benutzer zusätzlich; geprüft im Backend (`smoobu/settings/get|set`), andere sehen „Keine Berechtigung“. Die Liste selbst ändern nur Admins
- **Kopfzeile:** optionaler Reiter „Einstellungen“ mit Zahnrad (erscheint, sobald das Dashboard eine Ansicht `smoobu-einstellungen` hat; am Handy nur das Zahnrad)
- **Optionen → Benachrichtigungen:** Abschnitte jetzt optional ohne eigenen Standardwert (Fix aus 1.17.1b4 vervollständigt) – fehlende Abschnitte übernehmen beim Speichern die bisherigen Werte statt abgelehnt zu werden

**English**
- **Settings in the dashboard:** new card `custom:smoobu-settings-card` with four tabs – notifications (on/off per push type, recipients as phone chips, times, quiet hours; "no recipient" warning), AI assistant (allow AI, AI entity, reply suggestions, context entities, dashboard path), commissions & channels (commission per channel incl. custom channels, other portals, direct channels, channels paid via portal) and general & polling (webhook, interval, ranges, default times, waiting time, history, apartment codes). The draft stays local until "Save", "Discard" resets, errors are shown at the field and the tab. After saving the integration reloads and all cards fetch fresh data (new subscription)
- **Permission:** new option "Allow dashboard settings for" (HA users). Admins always may, the selected users additionally; checked in the backend (`smoobu/settings/get|set`), others see "No permission". Only admins can change the list itself
- **Header:** optional "Settings" tab with a gear icon (shown once the dashboard has a view `smoobu-einstellungen`; gear only on phones)
- **Options → notifications:** sections are now optional without their own default (completes the 1.17.1b4 fix) – missing sections keep the previous values on save instead of being rejected

## 1.17.1b4 – 2026-11-17

> Beta / Pre-release

**Deutsch**
- **Fix Optionen → Benachrichtigungen:** OK-Button war gesperrt, weil die Abschnitte einen leeren Standardwert hatten und damit die Vorbelegung der Pflichtfelder (z. B. „aktiv“) im Formular überschrieben

**English**
- **Fix options → notifications:** the OK button was disabled because the sections had an empty default that overrode the pre-filled required fields (e.g. "active") in the form

## 1.17.1b3 – 2026-11-16

> Beta / Pre-release

**Deutsch**
- **Kommunikationsaufwand je Kanal (Statistik → Service):** welche Portal-Gäste generell die meiste Kommunikation brauchen – je Kanal Anliegen je Buchung (Gastnachrichten bis zur nächsten Antwort, mehrere am Stück zählen einmal), Gastnachrichten je Buchung, Anteil Buchungen mit Nachricht und Index (Ø aller Kanäle = 100), mit Hinweis auf den aufwendigsten Kanal. Eigene und automatische Nachrichten zählen nicht (Smoobu kennzeichnet Vorlagen nicht). Die Zähler entstehen beim gedrosselten Nachrichtenabruf; bereits ausgewertete Buchungen werden dafür einmalig im Hintergrund nachgeladen. Buchungen ganz ohne Nachrichtenverlauf (Smoobu liefert für ältere Buchungen oft keinen) zählen nicht als „0 Anliegen“
- **Saison-Matrix:** Spalte Ø jetzt ganz links, danach die Jahre absteigend (aktuelles bzw. kommendes Jahr vorne) – am Handy ist das Wichtigste ohne Wischen sichtbar; gilt auch für die Jahreszeile; Legende erklärt ADR, RevPAR und Ø immer (nicht nur bei gewählter Kennzahl)

**English**
- **Communication effort per channel (statistics → service):** which portals' guests generally need the most communication – per channel requests per booking (guest messages until the next reply, several in a row count once), guest messages per booking, share of bookings with a message and an index (average of all channels = 100), naming the most demanding channel. Own and automatic messages are not counted (Smoobu does not mark templates). Counts are collected by the throttled message fetch; already evaluated bookings are reloaded once in the background. Bookings without any message history (Smoobu often has none for older bookings) do not count as "0 requests"
- **Season matrix:** Ø column now first, followed by the years in descending order (current or next year first) – on phones the most relevant columns are visible without scrolling; also applies to the year row; legend always explains ADR, RevPAR and Ø (not only for the selected measure)

## 1.17.1b2 – 2026-11-16

> Beta / Pre-release

**Deutsch**
- **Abkürzungen erklärt:** kurze Legendenzeile mit ADR (Ø Preis je belegter Nacht), RevPAR (Umsatz je verfügbarer Nacht = ADR × Auslastung), Netto-RevPAR, PP (Prozentpunkte), n, Vgl., Ø, N, Δ, Pace, P10–P90 und KW – unter der Kennzahlenleiste und dem Verlauf der Statistik, in Saison-Matrix, Wochentag-Belegung, Buchungstempo und unter der Kanaltabelle der Finanzen
- **Lücken an einer Stelle bearbeiten:** in der Übersicht bei „nicht buchbar“ neuer Button „Anpassen“ → öffnet den Belegungsplan mit markierten Tagen und vorausgefülltem Mindestaufenthalt (Option `belegung_path`, Standard `smoobu-belegung`, leer = ohne Button); Reiter und Kachel „Lücken“ im Assistenten entfallen (Auswertung bleibt in Statistik → Verlorene Nächte)
- **Keine doppelte Wohnungsauswahl:** die Statistik blendet ihre eigene Auswahl aus, sobald die Kopfzeile eine zeigt (gleiche Einstellung)
- **Statistik:** Modul „Datentabelle“ standardmäßig ausgeblendet (doppelt die Seite Buchungen inkl. CSV), über ↺ wieder einblendbar; neue Option `simple_users` (Benutzername oder -ID) – diese Nutzer starten ohne eigene Wahl in „Einfach“
- **Kopfzeile:** optionaler Rücksprung vor den Reitern (`home: {name, path}`), z. B. „← Host“

**English**
- **Abbreviations explained:** short legend line for ADR, RevPAR, net RevPAR, PP, n, Vgl., Ø, N, Δ, pace, P10–P90 and KW – below the statistics KPI bar and trend, in season matrix, weekday occupancy, booking pace and below the finance channel table
- **Fix gaps in one place:** in the overview "not bookable" gaps get an "Adjust" button → opens the occupancy plan with the days selected and minimum stay prefilled (option `belegung_path`, default `smoobu-belegung`, empty = no button); the assistant's "Gaps" tab and tile are gone (analysis stays in statistics → lost nights)
- **No duplicate apartment picker:** statistics hides its own picker when the header shows one (same setting)
- **Statistics:** "Data table" module hidden by default (duplicates the bookings page incl. CSV), can be restored via ↺; new option `simple_users` (user name or ID) – these users start in "Simple" without a stored choice
- **Header:** optional back link before the tabs (`home: {name, path}`), e.g. "← Host"


## 1.17.1b1 – 2026-11-16

> Beta / Pre-release

**Deutsch**
- **Korrektur Übersicht – aktueller Gast am Anreisetag:** Status, Gästekarten und die Zeilen der Mehr-Wohnungen-Ansicht rechnen jetzt mit Uhrzeit (wie die Sensoren). Ab der Check-in-Zeit ist der anreisende Gast „Aktueller Gast“, ab der Check-out-Zeit ist der abreisende Gast weg. Vorher blieb der Gast am Anreisetag bis Mitternacht „Nächster Gast, heute“ und „Aktueller Gast“ zeigte „keine“. Gilt auch für Gästewechsel und Abreise; Uhrzeit in der Zeitzone von Home Assistant. Die Übersicht prüft jede Minute und zeichnet bei Statuswechsel neu (offenes Tablet)
- **Anzeigenamen statt Schlüsseln:** Kanäle „Direct booking“ → „Direktbuchung“, „Blocked channel“ → „Sperre“; Preiselemente „Base price“ → „Grundpreis“, „Cleaning fee“ → „Endreinigung“ u. a. (0-€-Rabattzeilen ausgeblendet); Assistent: Anlass-Auswahl, Absicht im KI-Vorschlag („Späte Anreise“ statt `spaete_anreise`), Quelle und Status der Wissenseinträge und Vorschläge, KI-Name statt Entitäts-ID. Nur Anzeige – Filter, Farben und Sensoren nutzen weiter die Smoobu-Namen
- **Buchungsdetails:** Ankunfts-/Abreisezeit und Notiz werden wie alle Schreibaktionen erst nach Bestätigung in Smoobu gespeichert; „In Smoobu öffnen“ heißt jetzt „Smoobu öffnen“ (führt zur Smoobu-Anmeldung, Tooltip mit Buchungs-ID)
- **„Wartet auf dich“:** Portal-Buchungen ohne Markierung heißen „Nicht als erhalten markiert“ statt „Zahlung offen“ – es ist kein Geld offen, nur die Markierung fehlt
- Englische Oberfläche: relative Zeitangaben („vor 2 Std.“) übersetzt
- Dashboard-Vorlage: Statistik-Seite ergänzt, Geräte-Chips der Übersicht nur noch als auskommentiertes Beispiel; Screenshots neu erzeugt

**English**
- **Fix overview – current guest on arrival day:** status, guest cards and the rows of the multi-property view now use the time of day (like the sensors). From the check-in time the arriving guest is the "Current guest", from the check-out time the departing guest is gone. Previously the guest stayed "Next guest, today" until midnight and "Current guest" showed "none". Also applies to changeover and departure days; time in Home Assistant's time zone. The overview checks every minute and re-renders when the status changes (open tablet)
- **Display names instead of keys:** German UI shows "Direktbuchung"/"Sperre" for Smoobu's "Direct booking"/"Blocked channel" and German price element names; assistant: occasion picker, intent of the AI suggestion, source and status of knowledge entries and suggestions, AI name instead of the entity ID. Display only – filters, colours and sensors keep Smoobu's names
- **Booking details:** arrival/departure time and note are saved in Smoobu only after confirmation, like every other write action; "Open in Smoobu" is now "Open Smoobu" (opens the Smoobu login, tooltip with booking ID)
- **"Waiting for you":** unmarked portal bookings are labelled "Not marked as received" instead of "Payment open" – no money is outstanding, only the mark is missing
- English UI: relative times translated
- Dashboard template: statistics page added, overview device chips only as a commented example; screenshots regenerated

## 1.17.0 – 2026-11-16

**Deutsch**
- Stabiler Release mit allen Änderungen der Betas 1.17.0b1–1.17.0b6 (Einzelheiten in den Abschnitten unten): u. a. Statistik-Werkbank (neue Karte `custom:smoobu-stats-card` mit 12 Modulen, Baukasten und Prognose nach Buchungstempo), Zahlungseingang im Dashboard markieren (auch Portal-Buchungen), Benachrichtigungen mit Ruhezeit, Wohnungskürzel, Option „Daten abrufen seit“, Datumsanzeige mit Jahr
- **Buchungszeitpunkt:** Ansicht „Gebucht im → für“ ist jetzt Standard, „Monate vorher“ per Umschalter

**English**
- Stable release with all changes of betas 1.17.0b1–1.17.0b6 (details in the sections below): including the statistics workbench (new card `custom:smoobu-stats-card` with 12 modules, builder and pace-based forecast), marking payments as received in the dashboard (portal bookings too), notifications with quiet hours, apartment codes, option "load data since", dates with year
- **Booking timing:** view "Booked in → for" is now the default, "Months before" via the switch

## 1.17.0b6 – 2026-11-16

> Beta / Pre-release

**Deutsch**
- **Buchungszeitpunkt – Ansicht „Gebucht im → für“:** zusätzliche Matrix Buchungsmonat × Aufenthaltsmonat (Zeile = 100 %), Diagonale = gleicher Monat umrandet, Spalte „vor allem für“ (Top 3) und Hinweise auf auffällige Vorausbuchungen (z. B. „Im Juni wird schon für August gebucht“); Tooltip zusätzlich mit Anteil am Aufenthaltsmonat

**English**
- **Booking timing – view "Booked in → for":** additional matrix booking month × stay month (row = 100 %), diagonal (same month) outlined, column "mainly for" (top 3) and hints on notable advance bookings (e.g. "In June bookings are already made for August"); tooltip also shows the share of the stay month


## 1.17.0b5 – 2026-11-16

> Beta / Pre-release

**Deutsch**
- **Statistik: neues Modul „Buchungszeitpunkt“:** Matrix Aufenthaltsmonat (Jan–Dez) × Abstand zum Buchungsmonat (> 12, 7–12, 4–6, 3, 2, 1 Monat vorher, gleicher Monat) als Anteil je Zeile, umschaltbar Nächte/Buchungen/Umsatz und Basis „alle Jahre“ (abgeschlossene Monate, ohne ausgenommene Jahre wie 2020) oder gewählter Zeitraum; Spalte „Hälfte gebucht bis“ und Kernaussage (Anteil kurzfristig/langfristig gebucht). Neue Baukasten-Dimensionen `vorlauf_monate` und `buchungsmonat_im_jahr`

**English**
- **Statistics: new module "Booking timing":** matrix stay month (Jan–Dec) × distance to the booking month (> 12, 7–12, 4–6, 3, 2, 1 month before, same month) as share per row, switchable nights/bookings/revenue and basis "all years" (completed months, excluding years such as 2020) or the selected period; column "half booked by" and key statement (share booked short-term/long-term). New builder dimensions `vorlauf_monate` and `buchungsmonat_im_jahr`


## 1.17.0b4 – 2026-11-16

> Beta / Pre-release

**Deutsch**
- **Zahlungseingang im Dashboard markieren:** In „Wartet auf dich“ (Übersicht) stehen bei offenen Zahlungen jetzt die Buttons „✓ Erhalten“ und – bei offener Anzahlung – „✓ Anzahlung“ (Betrag der Anzahlung in der Zeile); „Buchung öffnen“ ist dort ein Textlink. In den Buchungsdetails zeigt der Preisbereich den Restbetrag und die Buttons „✓ Anzahlung erhalten“ / „✓ Zahlung erhalten“ sowie als Rückweg „↶ Anzahlung offen“ / „↶ Als offen markieren“. Jede Änderung wird vorher bestätigt und über `smoobu.update_reservation` direkt in Smoobu gespeichert; „Zahlung erhalten“ setzt eine offene Anzahlung mit auf bezahlt
- **Portal-Buchungen als erhalten markieren:** Auch Buchungen über Portale (Airbnb, Booking.com, HomeToGo, Expedia …) lassen sich jetzt als „erhalten“ markieren (z. B. sobald die Rechnung an den Gast geschrieben ist); maßgeblich ist der Smoobu-Status „bezahlt“. Buchungsdetails: „✓ Zahlung erhalten“ bzw. „↶ Als offen markieren“; der Kopf zeigt ohne Markierung neutral „Bezahlt über <Kanal>“, danach „✓ bezahlt“. „Wartet auf dich“: Portal-Buchungen ohne Markierung erscheinen ab dem Anreisetag (bis 60 Tage zurück) als „Zahlung offen“ mit Kanalname, Bruttobetrag gedämpft und „✓ Erhalten“; höchstens drei, der Rest als Zeile „Weitere ohne Markierung“. Sensoren und offene Zahlungen im Backend bleiben unverändert (Portal kassiert)
- **Statistik-Werkbank, Teil 1 (Backend):** neuer WebSocket-Befehl `smoobu/stats` als Grundlage der kommenden Statistikseite. `mode: "query"` = Baukasten-Abfrage Kennzahl × Gruppierung × Aufteilung (18 Kennzahlen inkl. ADR, RevPAR, Netto-RevPAR, Stornoquote, Median-Vorlauf/-Aufenthalt; 17 Dimensionen inkl. Wochentag, Saison, Kanal, Vorlauf-/Aufenthaltsklassen, Hund, Sprache, Stammgast, Buchungsmonat; Filter Nächte/Hund/Sprache). Jede Zelle mit Anzahl Buchungen `n` und Kennzeichen „wenig Daten“ (n < 5). `mode: "pace"` = Buchungstempo des Zieljahres gegen die Vorjahre am gleichen Tag und Prognose aus der Nachbuchung aller verfügbaren Vorjahre (Median, Spanne P10–P90). `mode: "meta"` = Liste der Kennzahlen und Dimensionen
- **Statistik-Werkbank, Teil 2 (neue Karte `custom:smoobu-stats-card`):** Kopf mit Aussage-Satz (Ergebnis ggü. Vergleich, Treiber Auslastung oder Preis je Nacht, größter Hebel in €); Filterleiste bleibt beim Scrollen stehen (Zeitraum Monat/Quartal/Saison/Jahr/frei mit ‹ ›, Vergleich Stichtag Vorjahr/ganzes Vorjahr/Vorperiode, Raster, Wohnung, Kanäle); Umschalter **Werkbank / Einfach** je Gerät (am Handy Standard Einfach). Modul 1 Kennzahlenleiste: Umsatz, Auslastung, ADR, RevPAR, Netto-RevPAR, Vorlauf (Median), Stornoquote mit Δ, Sparkline samt blasser Vergleichslinie und Anzahl Buchungen n; ein Klick macht die Kennzahl zur Fokus-Kennzahl mit großem Verlauf. Modul 2 Buchungstempo: Buchungsstand nach Buchungsdatum gegen die Vorjahre, Prognosekarte (wahrscheinlich, Spanne P10–P90, gebucht, erwartete Nachbuchung, Vorjahr am gleichen Tag, freie Nächte). Modul 3 Saison-Matrix Monate × Jahre (Auslastung/Umsatz/ADR/RevPAR/Netto) mit Ø nur abgeschlossener Monate, ohne 2020 (Option `matrix_exclude_years`). Werte mit weniger als 5 Buchungen werden als „wenig Daten“ gekennzeichnet; Tooltips beim Überfahren. Kopfleiste: Reiter „Statistik“ (`smoobu-statistik`) erscheint, sobald das Dashboard eine Ansicht mit diesem Pfad hat
- **`smoobu/stats`:** neuer Parameter `as_of` (Buchungsstand an einem Stichtag, für den Vergleich „Stichtag Vorjahr“)
- **Statistik-Werkbank, Teil 3–4:** sieben weitere Module – Belegung nach Wochentag (Heatmap Wochentag × Kalenderwoche, Auslastung je Wochentag), Kanal-Wirtschaftlichkeit (Netto + schraffierte Provision/Gebühren je Kanal, Kanal-Matrix Netto je Nacht × Anteil Nächte, Blase = Buchungen), Buchungsfenster & Aufenthalt (Histogramme mit Median), **verlorene Nächte** (freie Lücken zwischen zwei Belegungen bis 14 Nächte, bewertet mit Tagespreis bzw. – wo keiner gespeichert ist – Ø-Monatspreis „≈ geschätzt“, Hinweis bei Lücken unter dem Mindestaufenthalt mit Vorschlag zum Senken), Stornos (Quote je Kanal, Ausfall, Wiederbelegung, Storno-Vorlauf), Gäste (Personen, Hund, Stammgäste, Sprache), **Service** (Antwortzeit Median, Anteil unter 1 h, je Kanal, Verteilung) und Datentabelle aller Buchungen im Filter mit CSV-Export. **Baukasten „＋ Modul“:** eigene Module aus Kennzahl × Gruppierung × Aufteilung, Darstellung Balken/Linie/Heatmap/Tabelle/Kennzahl. **„Anordnen“:** Module verschieben, aus- und einblenden, eigene löschen – gespeichert je Gerät. Diagramme passen sich der tatsächlichen Breite an (am Handy lesbare Schrift)
- **Preis-Historie:** Die Integration merkt sich bei jedem Preisabruf Tagespreis und Mindestaufenthalt für heute und die kommenden Tage (Smoobu liefert sie nicht rückwirkend); Grundlage für die Bewertung verlorener Nächte
- **Antwortzeiten:** einmaliger, gedrosselter Hintergrundabruf der Nachrichten aller Buchungen ab „Daten abrufen seit“ (frühestens 10 Minuten nach dem Start, eine Anfrage je 1,5 s), danach stündlich nur neue und laufende Buchungen; Ergebnis dauerhaft gespeichert. Automatische Smoobu-Nachrichten an den Gast zählen als Antwort (Smoobu kennzeichnet sie nicht)
- **`smoobu/stats`:** neue Modi `gaps` (verlorene Nächte), `storno` und `service`

**English**
- **Mark payments as received in the dashboard:** "Waiting for you" (overview) now offers "✓ Received" for open payments and, if the prepayment is still open, "✓ Prepayment" (prepayment amount shown in the line); "Open booking" is a text link there. In the booking details the price section shows the balance and the buttons "✓ Prepayment received" / "✓ Payment received", plus "↶ Prepayment open" / "↶ Mark as open" to undo. Every change is confirmed first and saved straight to Smoobu via `smoobu.update_reservation`; "Payment received" also marks an open prepayment as paid
- **Mark portal bookings as received:** bookings via portals (Airbnb, Booking.com, HomeToGo, Expedia …) can now be marked as "received" too (e.g. once the invoice has been sent to the guest); the Smoobu "paid" status is used. Booking details: "✓ Payment received" or "↶ Mark as open"; without the mark the header shows a neutral "Paid via <channel>", afterwards "✓ paid". "Waiting for you": unmarked portal bookings appear from the arrival day on (up to 60 days back) as "Payment open" with the channel name, the gross amount muted and "✓ Received"; at most three, the rest as a "More not yet marked" line. Sensors and open payments in the backend are unchanged (collected by the portal)
- **Statistics workbench, part 1 (backend):** new WebSocket command `smoobu/stats` as the basis of the upcoming statistics page. `mode: "query"` = builder query measure × grouping × split (18 measures incl. ADR, RevPAR, net RevPAR, cancellation rate, median lead time/stay; 17 dimensions incl. weekday, season, channel, lead-time/stay classes, dog, language, repeat guest, booking month; filters nights/dog/language). Every cell carries the booking count `n` and a "low data" flag (n < 5). `mode: "pace"` = booking pace of the target year versus previous years on the same day, plus a forecast from the pick-up of all available previous years (median, P10–P90 range). `mode: "meta"` = list of measures and dimensions
- **Statistics workbench, part 2 (new card `custom:smoobu-stats-card`):** header sentence (result vs. comparison, driver occupancy or price per night, biggest lever in €); sticky filter bar (period month/quarter/season/year/custom with ‹ ›, comparison same day last year/full previous year/previous period, grid, apartment, channels); **Workbench / Simple** switch per device (simple by default on phones). Module 1 KPI bar: revenue, occupancy, ADR, RevPAR, net RevPAR, lead time (median), cancellation rate with Δ, sparkline with faded comparison line and booking count n; a click makes it the focus KPI with a large trend chart. Module 2 booking pace: booked revenue by booking date versus previous years, forecast card (likely, P10–P90 range, booked, expected pick-up, previous year on the same day, free nights). Module 3 season matrix months × years (occupancy/revenue/ADR/RevPAR/net) with an average over completed months only, excluding 2020 (option `matrix_exclude_years`). Values based on fewer than 5 bookings are flagged as "low data"; hover tooltips. Header card: tab "Statistik" (`smoobu-statistik`) appears as soon as the dashboard has a view with that path
- **`smoobu/stats`:** new parameter `as_of` (booking status on a given day, for the "same day last year" comparison)
- **Statistics workbench, parts 3–4:** seven more modules – occupancy by weekday (heatmap weekday × calendar week, occupancy per weekday), channel economics (net + hatched commission/fees per channel, channel matrix net per night × share of nights, bubble = bookings), booking window & length of stay (histograms with median), **lost nights** (free gaps between two stays up to 14 nights, valued at the daily rate or – where none was stored – the monthly average rate "≈ estimated", flag for gaps below the minimum stay with a suggestion to lower it), cancellations (rate per channel, lost revenue, re-booking, cancellation lead time), guests (party size, dog, repeat guests, language), **service** (median response time, share under 1 h, per channel, distribution) and a data table of all bookings in the filter with CSV export. **Builder "＋ Module":** custom modules from measure × grouping × split, shown as bars/line/heatmap/table/KPI. **"Arrange":** move, hide and show modules, delete custom ones – stored per device. Charts adapt to the actual width (readable text on phones)
- **Rate history:** on every rate fetch the integration stores the daily rate and minimum stay for today and the coming days (Smoobu does not provide them retroactively); basis for valuing lost nights
- **Response times:** one-off, throttled background fetch of the messages of all bookings since "load data since" (at the earliest 10 minutes after start-up, one request every 1.5 s), afterwards hourly only new and current bookings; result stored permanently. Automatic Smoobu messages to the guest count as a reply (Smoobu does not flag them)
- **`smoobu/stats`:** new modes `gaps` (lost nights), `storno` and `service`

## 1.17.0b3 – 2026-11-16

> Beta / Pre-release

**Deutsch**
- **Option „Auswertung: Daten abrufen seit“:** fester Startpunkt für Auswertungen und Vergleiche als Alternative zu „Jahre Historie“ (hat Vorrang; leer = Jahre gelten). Wird höchstens auf den 01.01. des Vorjahres gesetzt, damit Vorjahresvergleiche immer Daten haben
- **Absicherung Buchungsabruf:** Seitenlimit von 2.000 auf 10.000 Einträge je Abfrage angehoben; wird es trotzdem erreicht, steht eine Warnung im Log statt stillem Abschneiden
- **Datumsanzeige mit Jahr:** Buchungsliste (Anreise/Abreise), Buchungsdetails, Belegungsplan-Auswahl, freie Zeiträume und Status-Satz der Übersicht zeigen das Jahr jetzt zweistellig (z. B. „Di., 17.08.27“); Kopfzeile der Übersicht mit vollem Jahr; Zeitstempel von Nachrichten und Antwortvorschlägen ebenfalls mit Jahr. Achsenbeschriftungen der Tagesdiagramme bleiben kurz (Jahr im Tooltip)

**English**
- **Option "Analysis: load data since":** fixed start date for analyses and comparisons as an alternative to "Years of history" (takes precedence; empty = years apply). Never later than 1 January of the previous year, so year-on-year comparisons always have data
- **Booking fetch safeguard:** page limit raised from 2,000 to 10,000 entries per query; if it is still reached, a warning is logged instead of silently truncating
- **Dates with year:** booking list (arrival/departure), booking details, occupancy plan selection, free periods and the overview status sentence now show a two-digit year (e.g. "Tue, 17/08/27"); overview header with full year; message and reply suggestion timestamps include the year as well. Daily chart axis labels stay short (year in tooltip)

## 1.17.0b2 – 2026-11-16

> Beta / Pre-release

**Deutsch**
- **Aktion `smoobu.update_reservation`:** neue Felder `price_paid`, `prepayment_paid`, `deposit_paid` – Zahlungsstatus in Smoobu als bezahlt/offen setzen (Smoobu `priceStatus`/`prepaymentStatus`/`depositStatus`)

**English**
- **Action `smoobu.update_reservation`:** new fields `price_paid`, `prepayment_paid`, `deposit_paid` – set the payment status in Smoobu to paid/open

## 1.17.0b1 – 2026-11-16

> Beta / Pre-release

**Deutsch**
- Release-Ablauf: Änderungen werden auf `develop` gesammelt; Beta-Versionen als Pre-Release
- **Buchungsliste:** Standard-Sortierung jetzt Anreise **absteigend** (neueste zuerst); Datumsspalten starten beim Anklicken immer absteigend, übrige Spalten aufsteigend. Sortierbar nach jeder Spalte; Status in logischer Reihenfolge (laufend, kommend, vergangen, gesperrt, storniert), leere Werte immer am Ende, Gleichstand nach Anreise
- **Buchungsliste:** Trennung in **Anstehend / Aktuell / Vergangen** mit Trennzeile je Gruppe (Anzahl Buchungen und Nächte); Reihenfolge der Gruppen folgt der Datumsrichtung. CSV-Export übernimmt die angezeigte Reihenfolge
- **Finanzen – 8 neue Kacheln:** Erlös je verfügbare Nacht (netto ÷ nicht gesperrte Nächte), Freie Nächte (buchbar + Potenzial, vergangen + entgangen, je × Ø Netto/Nacht), Storno-Volumen, Offene Zahlungen (inkl. überfällig), Teuerstes/günstigstes Portal, Bester/schwächster Kanal je Nacht, Stammgäste (wiedererkannt an Smoobu-Gast-ID, E-Mail oder vollem Namen), Wochenende Fr/Sa mit Verteilung je Wochentag
- **Finanzen – Diagramm:** Legende mit Farbe, Kanal, Summe und Anteil (plus Vergleichslinie); Netto und Nächte jetzt ebenfalls je Kanal gestapelt; neue Ansicht **Provisionen** (Provision + Zahlungsgebühren je Portal und Monat, Ring mit Kostenverteilung und Kostenquote); Ring folgt der gewählten Kennzahl
- **Finanzen – Kanaltabelle:** neue Spalte **Provision & Gebühren** (€, Gebühren separat ausgewiesen, Aufteilung im Tooltip), bisherige Spalte „Kosten“ heißt jetzt „Kostenquote“
- **Finanzen – Mehrfachvergleich:** neben „Vergleich“ lässt sich die Anzahl der Vergleichszeiträume wählen (1–5 oder 10 Jahre bzw. Perioden; Standard 1 = wie bisher, Karten-Option `compare_count`). Ab 2 zeigt das Diagramm zusätzliche, mit dem Alter blasser werdende Vergleichslinien samt Legende, und die Tabelle „Mehrfachvergleich“ listet je Zeitraum Brutto, Δ zum nächstälteren Zeitraum, Netto, Provision & Gebühren, Kostenquote, Nächte, Auslastung, Netto/Nacht, Buchungen und Direktanteil. Kacheln und Veränderungen beziehen sich weiter auf den ersten Vergleichszeitraum; Zeiträume vor dem ältesten geladenen Datensatz erscheinen als „Keine Daten“ (Option „Historie (Jahre)“). WebSocket `smoobu/analytics`: neuer Parameter `compare_count`, Ergebnis `vergleiche`
- **Zähler „Nachrichten“ im Reiter aktualisiert sich sofort:** bei neuer Gastnachricht (Webhook), eigener Antwort, „Keine Antwort nötig“/Rückgängig – auch wenn die Änderung auf einem anderen Gerät passiert – und bei Rückkehr in die App. Vorher kam der Antwortstatus aus dem Seiten-Cache und blieb bis zum Neuladen stehen. Der Zähler zählt jetzt dieselben Gäste wie der Posteingang (inkl. kürzlich abgereister), beide zeigen dieselbe Zahl. Intern: `smoobu/subscribe` sendet bei geändertem Antwortstatus ein leichtes Ereignis `art: "nachrichten"` (kein Neuladen aller Karten)
- **Einstellungen – Benachrichtigungen (neuer Schritt):** je Push-Art an/aus und eigene Empfänger: Neue Buchung, Storno/Änderung (Vorher → Nachher), Neue Gästenachricht (wenn kein KI-Vorschlag kommt), KI-Antwortvorschlag, Zahlungserinnerung (X Tage vor und am Anreisetag, Uhrzeit), Tagesbriefing (Uhrzeit), Nicht buchbare Lücken (Uhrzeit, vorher fest 09:05). **Ruhezeit** (z. B. 21:00–07:00): nicht dringende Pushes werden gesammelt und zum Ende zugestellt (je Buchung nur der neueste Stand, übersteht Neustarts); dringende KI-Vorschläge, Bestätigungen und – wählbar – Gästenachrichten kommen sofort. Neue Buchungen/Stornos/Änderungen werden aus dem Datenabgleich erkannt (Webhook oder Abfrage), nur echte Neuanlagen der letzten 2 Tage. Bisherige Einstellungen gelten weiter (Empfänger, Tagesbriefing, Lücken); die Felder sind aus dem Schritt „KI-Assistent“ hierher umgezogen
- **Einstellungen – Wohnungskürzel (neuer Schritt):** eigenes Kürzel je Wohnung (bis 4 Zeichen, Prüfung auf Eindeutigkeit über alle Konten), leer = automatisch; wirkt im Dashboard und in Pushes ([Kürzel] bei mehreren Wohnungen)
- **Assistent – Vorschläge verwalten:** im Reiter „✨ Vorschläge“ lassen sich offene Vorschläge jetzt direkt bearbeiten und senden oder ignorieren, und jeder Vorschlag kann gelöscht werden (vorher nur Anzeige – ein Vorschlag ohne offene Gästenachricht, z. B. ein Testvorschlag, blieb hängen). WebSocket `smoobu/assistant/delete`: neue Arten `vorschlag` und `ignorieren`
- **Automatische Antwortvorschläge standardmäßig an:** Option ist neu vorausgewählt und gilt als an, solange sie nie gespeichert wurde – wirksam nur, wenn die KI erlaubt ist. Wer sie bewusst ausgeschaltet hat, behält „aus“. Hinweis: Installationen mit erlaubter KI, die die Option nie gespeichert haben, schicken neue Gästenachrichten damit automatisch an den KI-Anbieter
- **Wartezeit nach Check-out:** Standard jetzt **30 min** (vorher 0). Wer die Option nie gespeichert hat, bekommt die Freigabe dadurch 30 min später; eigene Einstellungen bleiben unverändert
- Intern: WebSocket `smoobu/analytics` liefert zusätzlich Reihen je Kanal für Netto/Nächte/Kosten und die neuen Kennzahlen; Sensor-Attribute bleiben unverändert

**English**
- Release process: changes are collected on `develop`; beta versions as pre-releases
- **Booking list:** default sort is now arrival **descending** (newest first); date columns always start descending when clicked, other columns ascending. Sortable by every column; status in logical order, empty values always last, ties by arrival
- **Booking list:** split into **Upcoming / Current / Past** with a separator row per group (bookings and nights); group order follows the date direction. CSV export keeps the displayed order
- **Finance – 8 new tiles:** revenue per available night, free nights (bookable + potential, past + lost), cancelled volume, open payments (incl. overdue), most expensive/cheapest portal, best/weakest channel per night, returning guests (guest ID, e-mail or full name), weekend Fri/Sat with per-weekday distribution
- **Finance – chart:** legend with colour, channel, total and share (plus comparison line); net and nights now stacked per channel too; new **Commissions** view (commission + payment fees per portal and month, donut with cost split and cost ratio)
- **Finance – channel table:** new **Commission & fees** column (€, fees shown separately); former "Costs" column is now "Cost ratio"
- **Finance – multi-period comparison:** next to "Comparison" you can choose the number of comparison periods (1–5 or 10 years/periods; default 1 = as before, card option `compare_count`). From 2 on the chart shows extra, increasingly faded comparison lines with legend and a "Multi-period comparison" table. Tiles and changes still refer to the first comparison period; periods before the oldest loaded record show "No data". WebSocket `smoobu/analytics`: new `compare_count` parameter, result `vergleiche`
- **"Messages" tab counter updates immediately:** on a new guest message (webhook), own reply, "No reply needed"/undo – also when done on another device – and when returning to the app. Previously the reply status came from the page cache until reload. The counter now counts the same guests as the inbox (incl. recently departed), so both show the same number. Internal: `smoobu/subscribe` sends a light `art: "nachrichten"` event when a reply status changes
- **Settings – notifications (new step):** per push type on/off and own recipients: new booking, cancellation/change (before → after), new guest message (when no AI suggestion is sent), AI reply suggestion, payment reminder (X days before and on arrival day, time), daily briefing (time), unbookable gaps (time, previously fixed 09:05). **Quiet hours**: non-urgent pushes are collected and delivered at the end (latest state per booking, survives restarts); urgent AI suggestions, confirmations and – optionally – guest messages arrive immediately. Existing settings keep working; the fields moved here from the "AI assistant" step
- **Settings – property codes (new step):** own code per property (up to 4 characters, unique across accounts), empty = automatic; used in dashboard and pushes
- **Assistant – manage suggestions:** in the "✨ Suggestions" tab open suggestions can now be edited and sent or ignored directly, and any suggestion can be deleted (previously display only – a suggestion without an open guest message, e.g. a test suggestion, got stuck). WebSocket `smoobu/assistant/delete`: new kinds `vorschlag` and `ignorieren`
- **Automatic reply suggestions on by default:** preselected and treated as on as long as never saved – only effective when AI is allowed. A saved "off" is kept. Note: installations with AI allowed that never saved the option will now send new guest messages to the AI provider automatically
- **Waiting time after check-out:** default is now **30 min** (was 0). Installations that never saved this option get the release 30 min later; saved settings are kept
- Internal: `smoobu/analytics` additionally returns per-channel series for net/nights/costs and the new figures; sensor attributes unchanged

## 1.16.0 – 2026-11-16

**Deutsch**
- **Buchungsdetails:** Im Nachrichtenbereich gibt es jetzt wie im Posteingang **„✨ Vorschlag“** (KI-Antwortvorschlag mit Anlass-Auswahl, offener automatischer Vorschlag wird vorbefüllt) und **„✓ Keine Antwort nötig“** inkl. Status „Antwort offen“ / „Ohne Antwort erledigt“ und Rückgängig. Bei gesperrter KI ausgegraut (🔒)
- Senden aus den Buchungsdetails prüft wie der Posteingang auf nicht ergänzte Stellen `[OFFEN: …]`; der Entwurf bleibt beim Neuzeichnen erhalten
- Intern: Antwortstatus- und KI-Bausteine von Posteingang und Buchungsdetails gemeinsam genutzt

**English**
- **Booking details:** the messages section now offers, like the inbox, **"✨ Suggestion"** (AI reply suggestion with occasion selector, an open automatic suggestion is prefilled) and **"✓ No reply needed"** incl. status "Reply pending" / "Done without reply" and undo. Greyed out (🔒) when AI is locked
- Sending from booking details checks for unfilled `[OFFEN: …]` placeholders like the inbox; the draft survives re-rendering
- Internal: reply-status and AI building blocks shared between inbox and booking details

## 1.15.3 – 2026-11-15

**Deutsch**
- **Hunde-Erkennung verbessert:** Airbnb liefert die Haustiergebühr als `PASS_THROUGH_PET_FEE` – das wurde bisher nicht erkannt (Unterstrich galt als Teil des Wortes). Jetzt zählen Preiselemente mit Betrag ≠ 0, die Preisdetails der Portale, Notizen und **Nachrichten des Gastes** (nur Nachrichten VOM Gast; laufende und kommende Buchungen der nächsten 180 Tage, höchstens 12 Abrufe je Aktualisierung, 12 h zwischengespeichert, neue Nachricht per Webhook prüft neu). Verneinungen („ohne Hund“, „no pets“) zählen nicht; zusätzliche Wörter: Hundes, Welpen, petfee, hond, cane, perro
- Fundstelle bleibt im Attribut `hund_hinweis` sichtbar (z. B. „Zusatzleistung: Pass Through Pet Fee“, „Gastnachricht: …“)

**English**
- **Better dog detection:** Airbnb sends the pet fee as `PASS_THROUGH_PET_FEE`, which was not recognised. Price elements with an amount ≠ 0, portal price details, notes and **guest messages** (only messages FROM the guest; current and upcoming bookings within 180 days, at most 12 requests per update, cached 12 h, re-checked on a new-message webhook) now count. Negations ("without dog", "no pets") are ignored

## 1.15.2 – 2026-11-15

**Deutsch**
- Übersicht: Jede Kennzahl-Grafik zeigt zusätzlich eine **blasse Vergleichslinie** (Vorjahr): Monat brutto, Auslastung, Netto je Nacht und Direktanteil je Monat der letzten 12 Monate gegen dieselben Monate im Vorjahr; „Jahr bis heute“ kumuliert gegen den gleichen Zeitraum im Vorjahr; „Prognose“ gegen den kumulierten Verlauf des ganzen Vorjahres. Gemeinsame Skala, Erklärung in der Fußzeile

**English**
- Overview: every key-figure chart now shows a **faint comparison line** (previous year) on a shared scale; "year to date" against the same period last year, "forecast" against the whole previous year

## 1.15.1 – 2026-11-15

**Deutsch**
- Karten in Panel-Ansichten bekommen einen eigenen Seitenrand (vorher lagen Text und Rahmen direkt am Fensterrand)

**English**
- Cards in panel views get their own side margin (text and borders previously touched the window edge)

## 1.15.0 – 2026-11-15

**Deutsch**
- **Neues Design der Dashboard-Karten** („Moos & Schiefer“): eigene, aufeinander abgestimmte Farben für hell und dunkel (Kanäle, Zustände, Flächen), Schrift *Schibsted Grotesk* (SIL OFL 1.1, lokal unter `www/fonts/`, kein externer Server), ruhigere Tabellen, Knöpfe und Chips
- **Hell / Dunkel / System** je Gerät (gespeichert im Browser); „System“ folgt dem Dunkelmodus von Home Assistant. Gilt für alle Karten, die Buchungsdetails, Bestätigungen und Meldungen
- Neue Karte **`custom:smoobu-header-card`**: Seiten-Navigation (Zähler offener Nachrichten), Wohnungsauswahl, Hell/Dunkel/System; färbt den Seitenhintergrund passend zum Modus
- **Übersicht neu aufgebaut:** Status heute als kurzer, präziser Satz (Belegt bis / Abreise / Anreise / Gästewechsel / Frei bis) plus Monatsstand; aktueller und nächster Gast; Belegungsband der nächsten 6 Wochen (Balken von Tagesmitte zu Tagesmitte, Preise unter freien Nächten); Kennzahlenleiste mit 12-Monats-Verlauf (Monat, Auslastung, Jahr bis heute, Prognose ggü. Vorjahr gesamt, Netto je Nacht, Direktanteil mit gesparter Provision); nächste Anreisen, freie Zeiträume mit Preisspanne, **„Wartet auf dich“** (offene Gastnachrichten mit Textanfang, offene Zahlungen der nächsten 30 Tage)
- **Mehrere Wohnungen:** Auswahl „Alle / Wohnung …“ (ab 2 Wohnungen, je Gerät). „Alle“: Kennzahlen summiert, Auslastung über alle verfügbaren Nächte, Status je Wohnung, Belegung mit einer Zeile je Wohnung, Buchungsliste mit Spalte Wohnung, Finanzen mit Wohnungsvergleich, Posteingang gemischt. Automatische Wohnungskürzel (`kuerzel` in `smoobu/info`). Karten mit `apartment_id` bleiben fest
- WebSocket: `apartment_id: "alle"` für `bookings`, `analytics`, `booking`, `message_status`, `message_done` und den Assistenten; `analytics` liefert `einheiten`; `rates` lehnt „alle“ ab (Preise gehören zu einer Wohnung); `message_status` liefert `letzte_text` (Anfang der offenen Gastnachricht)
- Dashboard-Vorlage auf die Kopfleiste umgestellt; Seiten-Screenshots hell/dunkel und mit 3 Wohnungen (`tools/screenshots/render_pages.py`)

**English**
- **New card design** ("Moss & Slate"): dedicated, matched colours for light and dark (channels, states, surfaces), *Schibsted Grotesk* typeface (SIL OFL 1.1, local in `www/fonts/`, no external server), calmer tables, buttons and chips
- **Light / Dark / System** per device (stored in the browser); "System" follows Home Assistant's dark mode. Applies to all cards, booking details, confirmations and toasts
- New card **`custom:smoobu-header-card`**: page navigation (open-message counter), property selector, light/dark/system; colours the page background to match
- **Overview rebuilt:** today's status as a short, precise sentence plus month status; current and next guest; occupancy band for the next 6 weeks with prices; key-figure strip with 12-month trend; upcoming arrivals, free periods with price range, **"Waiting for you"** (open guest messages with text preview, open payments of the next 30 days)
- **Several properties:** selector "All / property …" (from 2 properties, per device). "All": figures summed, occupancy over all available nights, status per property, one occupancy row per property, booking list with property column, finance with property comparison, combined inbox. Automatic property codes (`kuerzel` in `smoobu/info`). Cards with `apartment_id` stay fixed
- WebSocket: `apartment_id: "alle"` for `bookings`, `analytics`, `booking`, `message_status`, `message_done` and the assistant; `analytics` returns `einheiten`; `rates` rejects "alle"; `message_status` returns `letzte_text`
- Dashboard template switched to the header card; page screenshots light/dark and with 3 properties

## 1.14.0 – 2026-11-15

**Deutsch**
- Neue Option **„KI-Funktionen erlauben“** (Optionen → KI-Assistent): Hauptschalter für alle KI-Funktionen. Aus = KI **explizit gesperrt** – jeder Aufruf von `ai_task` wird zentral abgelehnt (Karten, Aktionen `assistant_suggest`/`assistant_build_knowledge`, WebSocket, Push-Buttons, Webhook), es gehen keine Daten an einen KI-Anbieter. Die Karten grauen ✨ Vorschlag, Anlass-Auswahl und 📚 Wissen erzeugen aus und zeigen „🔒 KI gesperrt“. Wissensdatenbank, Lernen, Import, Tagesbriefing und Lücken-Meldung funktionieren weiter
- Standard: bestehende Installationen mit gewählter KI-Entität bleiben erlaubt (keine Verhaltensänderung), neue Installationen starten ohne KI. „KI erlauben“ ohne KI-Entität wird im Formular abgelehnt
- „Assistent aktivieren“ heißt jetzt **„Automatische Antwortvorschläge“** und wirkt nur bei erlaubter KI; ✨ Vorschlag auf Abruf geht auch ohne diese Option
- Posteingang: neuer Button **„Keine Antwort nötig“** (in der Liste und im Verlauf) – hakt die offene Gastnachricht ohne Antwort ab, bis der Gast erneut schreibt; rückgängig machbar; ein offener KI-Vorschlag wird dabei verworfen. Neuer WebSocket-Befehl `smoobu/message_done`, Status `ohne_antwort`/`erledigt_id` in `smoobu/message_status`
- Korrektur: **„Antwort offen“ nur bei Nachrichten VOM Gast.** Der Status wurde mit `onlyRelatedToGuest=true` ermittelt – dabei fehlten automatische Nachrichten an den Gast (z. B. Willkommensnachricht), die Buchung erschien fälschlich offen. Jetzt werden alle Nachrichten (ohne interne Notizen) ausgewertet; `type` wird auch als Text erkannt
- Korrektur: Sensor **„Letzte Gästenachricht“** zeigt nur noch Nachrichten vom Gast; eigene Nachrichten an den Gast überschreiben ihn nicht mehr (auch ein so gespeicherter alter Stand wird nach dem Neustart nicht übernommen)
- Nachrichtenverlauf: Richtung eindeutig beschriftet („← Vom Gast“ / „→ An den Gast“)
- README: **Screenshots** aller Karten mit erfundenen Demodaten, **Dashboard-Vorlage** `docs/dashboard-vorlage.yaml`, Optionen des KI-Assistenten dokumentiert. Screenshots reproduzierbar über `tools/screenshots/render_screenshots.py` (echte Integration + Demodaten + Chrome headless)

**English**
- New option **"Allow AI features"** (Options → AI assistant): master switch for all AI features. Off = AI **explicitly locked** – every `ai_task` call is rejected centrally (cards, actions `assistant_suggest`/`assistant_build_knowledge`, WebSocket, push buttons, webhook), no data is sent to an AI provider. The cards grey out ✨ Suggestion, occasion selector and 📚 Build knowledge and show "🔒 AI locked". Knowledge base, learning, import, daily briefing and gap report keep working
- Default: existing installations with an AI entity stay allowed (no behaviour change), new installations start without AI. "Allow AI" without an AI entity is rejected in the form
- "Enable assistant" is now **"Automatic reply suggestions"** and only works with AI allowed; on-demand ✨ suggestions work without it
- Inbox: new **"No reply needed"** button (list and thread) – marks the open guest message as done without replying until the guest writes again; can be undone; an open AI suggestion is discarded. New WebSocket command `smoobu/message_done`, status `ohne_antwort`/`erledigt_id` in `smoobu/message_status`
- Fix: **"Reply pending" only for messages FROM the guest.** The status used `onlyRelatedToGuest=true`, which left out automatic messages to the guest (e.g. welcome message), so bookings wrongly showed as open. All messages (without internal notes) are now evaluated; `type` is also recognised as text
- Fix: sensor **"Last guest message"** only shows messages from the guest; your own messages to the guest no longer overwrite it (an old state stored that way is not restored after a restart)
- Message thread: direction clearly labelled ("← From guest" / "→ To guest")
- README: **screenshots** of all cards with fictional demo data, **dashboard template** `docs/dashboard-vorlage.yaml`, AI assistant options documented. Screenshots reproducible via `tools/screenshots/render_screenshots.py` (real integration + demo data + headless Chrome)

## 1.13.0 – 2026-11-15

**Deutsch**
- Posteingang: Gäste mit **offener Nachricht** (neueste Nachricht vom Gast, noch nicht beantwortet) werden deutlich markiert – roter Rand, rote Tönung, Badge „💬 Antwort offen“ – und stehen oben in der Liste; in der Kopfzeile steht die Anzahl
- Neuer WebSocket-Befehl `smoobu/message_status` (Antwortstatus je Buchung, 10 min Cache; neue Nachricht per Webhook und eigenes Senden aktualisieren sofort). Interne Notizen zählen nicht als Antwort

**English**
- Inbox: guests with an **open message** (latest message from the guest, not yet answered) are clearly highlighted – red edge, red tint, "💬 Reply pending" badge – and listed first; the header shows the count
- New WebSocket command `smoobu/message_status` (reply status per booking, 10 min cache; new messages via webhook and own replies refresh immediately). Internal notes do not count as a reply

## 1.12.1 – 2026-11-15

**Deutsch**
- Nachrichtenverlauf (Posteingang und Buchungsdetails) zeigt die neueste Nachricht jetzt oben

**English**
- Message history (inbox and booking details) now shows the newest message on top

## 1.12.0 – 2026-11-15

**Deutsch**
- Neuer Binärsensor „Anreise morgen“ (`binary_sensor.…_anreise_morgen`): an, wenn morgen ein Gast anreist; Attribute wie „Anreise heute“ (u. a. `gastname`, `anreise`, `hund`, `hund_hinweis`). Ermöglicht Vorabend-Automationen ohne Datums-Templates

**English**
- New binary sensor "Arrival tomorrow" (`binary_sensor.…_anreise_morgen`): on when a guest arrives tomorrow; same attributes as "Arrival today" (incl. `gastname`, `anreise`, `hund`, `hund_hinweis`). Enables evening-before automations without date templates

## 1.11.0 – 2026-11-15

**Deutsch**
- Option „Puffer nach Smoobu-Abreisezeit“ heißt jetzt „Wartezeit nach Check-out“ und gilt **immer**: Freigabe (tatsächlicher Check-out, „Belegt“ aus, Sensor „Nächste Abreise“, Attribut `freigabe`) = Abreisezeit aus Smoobu bzw. Standard-Check-out + Wartezeit, z. B. 11:00 + 30 min = 11:30
- Standard-Check-out ist damit die offizielle Check-out-Zeit für Gäste (Attribut `abreise`, Kalender, Assistent)
- Achtung: Wer bisher einen Puffer > 0 und einen späteren Standard-Check-out eingestellt hatte, sollte den Standard-Check-out auf die echte Gästezeit zurücksetzen

**English**
- Option "Buffer after Smoobu departure time" is now "Waiting time after check-out" and **always** applies: release (actual check-out, "Occupied" off, "Next departure" sensor, `freigabe` attribute) = departure time from Smoobu or default check-out + waiting time, e.g. 11:00 + 30 min = 11:30
- The default check-out is now the official guest check-out time (attribute `abreise`, calendar, assistant)
- Note: if you used a buffer > 0 with a later default check-out, set the default check-out back to the real guest time

## 1.10.3 – 2026-11-15

**Deutsch**
- Assistent: Vorlagenerkennung zusätzlich über den Text ohne Anrede (gleicher Text ≥ 3-mal in ≥ 2 Buchungen) und über Betreffe ohne Nummern („Rechnung RE2026-045 …“)
- Automatische Portal-Antworten („Request approved“, „Confirm for free“) werden nicht gelernt
- Airbnb-Zitate („Reply to: …“) und Mail-Köpfe („Gesendet: …“) werden abgeschnitten

**English**
- Assistant: template detection also by text without greeting (same text ≥ 3 times in ≥ 2 bookings) and by subjects without numbers
- Automatic portal replies ("Request approved", "Confirm for free") are not learned
- Airbnb quotes ("Reply to: …") and mail headers ("Gesendet: …") are cut off

## 1.10.2 – 2026-11-15

**Deutsch**
- Übersicht: Abstand nach oben (Panel-Ansicht), Chip-Zeile zeigt nur noch Ereignisse von heute (Anreise mit 🐕/Ankunftszeit, Abreise, 🧹 Reinigung heute, Gästewechsel); Hunde-Chips künftiger Gäste entfernt (🐕 steht am Namen)
- Neuer Vergleich „Buchungsstand Vorjahr“ (`vorjahr_stand`): Vorjahreszeitraum nur mit Buchungen, die am gleichen Kalendertag schon bestanden (Stornos über Änderungsdatum angenähert); auch in der Auswahl „Auswertung Vergleich“
- Übersicht: Monatskacheln vergleichen mit dem Buchungsstand Vorjahr; Hinweiszeile erklärt Vergleichszeiträume und PP (Prozentpunkte)

**English**
- Overview: top spacing (panel view), chip row shows only today's events (arrival with 🐕/check-in time, departure, 🧹 cleaning today, changeover); dog chips for future guests removed (🐕 shown at the name)
- New comparison "previous year booking status" (`vorjahr_stand`): previous-year period limited to bookings that existed on the same calendar day (cancellations approximated via modification date); also in the "Analysis comparison" select
- Overview: month tiles compare against the previous year's booking status; note line explains comparison periods and PP (percentage points)

## 1.10.1 – 2026-11-15

**Deutsch**
- Assistent: Vorlagen (automatische Smoobu-Nachrichten, gleicher Betreff in ≥ 3 Buchungen) werden erkannt und nicht mehr als Antwort auf die Gästenachricht davor gelernt
- Bereinigung aller Lerntexte und KI-Eingaben: HTML/Entities, Zitate, Mail-Köpfe, Signaturen („Gesendet von Outlook …“), Airbnb-Reaktionen
- Schwärzung vor dem Speichern und vor dem Senden an die KI: IBAN, E-Mail, Telefonnummern, Zugangs-Codes, persönliche Links
- Erneuter Import ersetzt frühere Import-Beispiele

**English**
- Assistant: templates (automatic Smoobu messages, same subject in ≥ 3 bookings) are detected and no longer learned as reply to the preceding guest message
- Cleaning of all learning texts and AI input: HTML/entities, quotes, mail headers, signatures, Airbnb reactions
- Redaction before storing and before sending to the AI: IBAN, e-mail, phone numbers, access codes, personal links
- Re-import replaces earlier import examples

## 1.10.0 – 2026-11-15

**Deutsch**
- KI-Assistent: Antwortvorschläge bei neuen Gästenachrichten per `ai_task` (Anbieter wählbar), Push mit Senden/Bearbeiten/Ignorieren und „Ankunft übernehmen“; keine Erfindungen ([OFFEN: …] + Wissenslücke)
- Wissensdatenbank (aktiv/Vorschlag/aus, vertraulich), Lernen aus allen gesendeten Antworten, Import des Verlaufs, Wissensvorschläge aus Vorlagen
- Dringende Probleme mit HA-Status, Tagesbriefing, nicht buchbare Lücken mit Button
- Neuer Optionsschritt „KI-Assistent“, Sensor „Assistent offene Vorschläge“, Aktionen `assistant_suggest`, `assistant_import`, `assistant_build_knowledge`, Karte `smoobu-assistant-card`, ✨ Vorschlag im Posteingang
- Senden aus Karten läuft über den Assistenten (Lernbeispiel); Signaturen „Von meinem … gesendet“ werden erkannt

**English**
- AI assistant: reply suggestions for new guest messages via `ai_task` (any provider), push with send/edit/ignore and "apply arrival"; no invention ([OFFEN: …] + knowledge gap)
- Knowledge base (active/suggestion/off, confidential), learning from all sent replies, history import, knowledge suggestions from templates
- Urgent problems with HA state, daily briefing, unbookable gaps with button
- New options step "AI assistant", sensor "Assistant open suggestions", actions `assistant_suggest`, `assistant_import`, `assistant_build_knowledge`, card `smoobu-assistant-card`, ✨ suggestion in the inbox
- Sending from cards goes through the assistant (learning example); "Sent from my …" signatures are detected

## 1.9.2 – 2026-11-15

**Deutsch**
- €/Nacht nur aus Nächten mit Preis (Buchungen ohne Preis zählen weiter zur Auslastung)
- Übersicht: „Heute abgereist“ statt „Aktueller Gast“ nach der Freigabe, „morgen“ statt „in 1 Tage“; Erkenntnis „Höchste Stornoquote“ erst ab 3 Buchungen
- Sperren: `block_period` nutzt gezielt den Kanal „Blocked channel“ (nicht „Blocked channel auto“)
- Buchungsliste: stornierte (automatische) Sperrzeiten ausgeblendet, außer „storniert“ + „blockiert“ sind gewählt; Posteingang: letzte Nachricht ohne Leerraum, Zitat eingeklappt

**English**
- €/night only from nights with a price (bookings without price still count for occupancy)
- Overview: "Departed today" instead of "Current guest" after release, "tomorrow"; insight "highest cancellation rate" only from 3 bookings
- Blocking: `block_period` uses the "Blocked channel" (not "Blocked channel auto")
- Booking list: cancelled (automatic) blocks hidden unless "cancelled" + "blocked" are selected; inbox: last message without extra whitespace, quote collapsed

## 1.9.1 – 2026-11-15

**Deutsch**
- Stornierte Sperrzeiten zählen nicht mehr als gesperrte Nächte in der Auswertung
- Karten: Datumsangaben aus Smoobu auch in Safari/iOS lesbar; zitierter E-Mail-Verlauf in Gastantworten wird eingeklappt

**English**
- Cancelled blocks no longer count as blocked nights in the analysis
- Cards: Smoobu timestamps readable in Safari/iOS; quoted e-mail history in guest replies is collapsed

## 1.9.0 – 2026-11-15

Enthält / includes 1.7.0 (Daten), 1.8.0 (Karten), 1.9.0 (Aktionen).

**Deutsch**
- Kanal-Sensoren: ein Sensor je Kanal (Portale und Direktkanäle), automatisch für neue Kanäle; Umsatz, Netto, Kosten, Nächte, Auslastung, Buchungen, Stornos/Stornoquote, Ø Aufenthalt, Ø Personen, Ø Vorlaufzeit für Monat, Jahr, bis heute, Vorjahr u. a., Monatswerte
- Filter ohne Templates: Auswahl-Entitäten Kanal, Zeitraum, Vergleich + 13 Auswertungs-Sensoren mit Vergleichswert und Veränderung
- Prognose Jahresende (gebucht + Nachbuchungen wie im Vorjahr)
- Stornos werden geladen (nur für Stornoquote, nie im Umsatz); neue Option „Auswertung: Jahre Historie“ (Standard 2)
- Eigene Dashboard-Karten (automatisch geladen): Übersicht, Belegungsplan mit Preisen, Buchungsliste mit CSV-Export, Finanzen mit Filtern und Vergleich, Posteingang; gemeinsame Buchungs-Detailansicht
- WebSocket-Befehle `smoobu/info`, `analytics`, `bookings`, `booking`, `rates`, `subscribe`
- Neue Aktionen: `block_period`, `delete_reservation` (Portalbuchungen geschützt), `set_rates`, `update_reservation`

**English**
- Channel sensors: one per channel (portals and direct channels), created automatically for new channels; revenue, net, costs, nights, occupancy, bookings, cancellations/rate, avg. stay, avg. guests, avg. lead time for month, year, year to date, previous year and more, monthly values
- Filters without templates: select entities channel, period, comparison + 13 analysis sensors with comparison value and change
- Year-end forecast (booked + pickup like last year)
- Cancellations are loaded (only for the cancellation rate, never as revenue); new option "Analysis: years of history" (default 2)
- Own dashboard cards (loaded automatically): overview, occupancy plan with prices, booking list with CSV export, finance with filters and comparison, inbox; shared booking detail view
- WebSocket commands `smoobu/info`, `analytics`, `bookings`, `booking`, `rates`, `subscribe`
- New actions: `block_period`, `delete_reservation` (portal bookings protected), `set_rates`, `update_reservation`

## 1.6.0 – 2026-11-15

**Deutsch**
- Direktvermarktung vs. Portale: Umsatz Direkt/Portale Jahr, Direktanteil (inkl. Ersparnis), Vergleich Vorjahr gesamt und bis heute, Aufschlüsselung je Kanal
- Nettoumsatz Monat/Jahr und „Provision & Gebühren Jahr“: echte Provision aus Smoobu, sonst konfigurierter %-Satz; Booking.com-Zahlungsgebühr wird aus der Buchung gelesen
- Neuer Optionsschritt „Provisionen“ mit Standardwerten je Kanal und Direktkanälen
- Je Gast: Kanalgruppe, Provision, Nettopreis

**English**
- Direct marketing vs. portals: direct/portal revenue, direct share (incl. savings), comparison with previous year (total and year-to-date), per-channel breakdown
- Net revenue month/year and "Commission & fees year": actual commission from Smoobu, otherwise configured percentage; Booking.com payment charge read from the booking
- New options step "Commissions" with defaults per channel and direct channels
- Per guest: channel group, commission, net price

## 1.5.0 – 2026-11-15

**Deutsch**
- Alle Buchungsfelder des aktuellen und nächsten Gastes als eigene Entitäten (29 je Gast: Kanal, Sprache, E-Mail, Telefon, Personen, Zeiten, Beträge, Zahlungsstatus, Notizen, IDs …); selten genutzte sind deaktiviert
- Preise & Verfügbarkeit über `/api/rates` (60 Tage): Preis heute/morgen, Mindestaufenthalt, nächster freier Tag, freie Nächte 30 Tage, nächste Lücke zwischen Belegungen
- Sensor „Letzte Gästenachricht“: Text wird bei Webhook `newMessage` geladen, übersteht Neustarts

**English**
- All booking fields of the current and next guest as individual entities (29 per guest: channel, language, email, phone, guests, times, amounts, payment status, notes, IDs …); rarely used ones are disabled
- Prices & availability via `/api/rates` (60 days): price today/tomorrow, minimum stay, next free day, free nights 30 days, next gap between stays
- Sensor "Last guest message": text is loaded on webhook `newMessage`, survives restarts

## 1.4.0 – 2026-11-15

**Deutsch**
- Neue Sensoren „Umsatz Vormonat“ und „Umsatz Folgemonat“ mit Vorjahresvergleich (absolut und in %), Auslastung und Nächten
- Neuer Sensor „Auslastung Monat“ (nur Gäste-Nächte) mit Monatswerten für Jahr und Vorjahr
- Neuer Sensor „Gesperrte Nächte Monat“ – Sperrzeiten separat, mit Monatswerten (Nächte und %)
- „Umsatz Monat“: zusätzlich Folgemonat und Veränderung zu Vormonat/Vorjahresmonat in %
- Umsatzdaten reichen bis Januar des Folgejahres (für den Folgemonat im Dezember)

**English**
- New sensors "Revenue previous month" and "Revenue next month" with year-over-year comparison (absolute and %), occupancy and nights
- New sensor "Occupancy rate month" (guest nights only) with monthly values for current and previous year
- New sensor "Blocked nights month" – blocked periods separately, with monthly values (nights and %)
- "Revenue month": additionally next month and change vs. previous month/previous year in %
- Revenue data now extends to January of the next year (for the next month in December)

## 1.3.0 – 2026-11-15

**Deutsch**
- Neue Sensoren „Preis aktueller Gast“ / „Preis nächster Gast“ mit Aufschlüsselung (Preiselemente), Preis pro Nacht, Anzahlung, offenem Betrag, Kurtaxe
- Neue Sensoren „Umsatz Monat“, „Umsatz Jahr“, „Umsatz Vorjahr“: Buchungspreis anteilig nach Nächten auf die Monate verteilt (Vorjahr + laufendes Jahr, stündlich bzw. nach Webhook neu geladen); Attribute mit Monatswerten und „davon bis heute“

**English**
- New sensors "Price current guest" / "Price next guest" with breakdown (price elements), price per night, prepayment, open amount, city tax
- New sensors "Revenue month", "Revenue year", "Revenue previous year": booking price split by nights across months (previous + current year, reloaded hourly or after webhook); attributes with monthly values and "so far"

## 1.2.0 – 2026-11-15

**Deutsch**
- Hunde-/Haustier-Erkennung aus Zusatzleistungen (z. B. „Endreinigung 1 Hund“) und Notizen: neue Binärsensoren „Hund aktueller Gast“ und „Hund nächster Gast“, Attribute `hund`/`hund_hinweis`, 🐕 im Kalendertitel und in der Beschreibung
- „Offene Zahlungen“ korrigiert: offener Betrag = Preis − bezahlte Anzahlung; neue Option „Kanäle mit Zahlung über das Portal“ (Standard Airbnb, Booking.com) – diese zählen nicht als offen

**English**
- Dog/pet detection from add-ons (e.g. "final cleaning 1 dog") and notes: new binary sensors "Dog current guest" and "Dog next guest", attributes `hund`/`hund_hinweis`, 🐕 in calendar title and description
- "Unpaid bookings" fixed: open amount = price − paid prepayment; new option "Channels paid via the portal" (default Airbnb, Booking.com) – these do not count as unpaid

## 1.1.0 – 2026-11-15

**Deutsch**
- Neue Option „Puffer nach Smoobu-Abreisezeit“: Steht in der Buchung eine Abreisezeit, gilt die Wohnung erst nach dieser Zeit + Puffer als frei; ohne Abreisezeit gilt der Standard-Check-out
- „Belegt“, „Aktueller Gast“ und „Nächste Abreise“ nutzen diese Freigabezeit; neues Attribut `freigabe`
- Kalender und Attribut `abreise` zeigen weiter die echte Abreisezeit

**English**
- New option "Buffer after Smoobu departure time": if the booking has a departure time, the apartment counts as vacant only after that time + buffer; without one the default check-out applies
- "Occupied", "Current guest" and "Next departure" use this release time; new attribute `freigabe`
- Calendar and attribute `abreise` still show the real departure time

## 1.0.2 – 2026-11-15

**Deutsch**
- Einrichtung und README: Zuordnung der Smoobu-Felder klargestellt (API-Schlüssel = Spalte „Schlüssel“ in der Liste, nicht das Label; Secret aus dem Fenster nach dem Erstellen)

**English**
- Setup and README: clarified mapping of Smoobu fields (API key = "Key" column in the list, not the label; secret from the window after creation)

## 1.0.1 – 2026-11-15

**Deutsch**
- Eigenes Integrations-Symbol (`brand/icon.png`, `brand/icon@2x.png`), wird ab Home Assistant 2026.3 in der Oberfläche angezeigt

**English**
- Own integration icon (`brand/icon.png`, `brand/icon@2x.png`), shown in the UI from Home Assistant 2026.3

## 1.0.0 – 2026-11-15

**Deutsch**
- Erstveröffentlichung
- HMAC-SHA256-signierter API-Client nach aktueller Smoobu-Spezifikation
- Einrichtung über die Oberfläche mit Neu-Anmeldung und Optionen (Abfrageintervall, Webhook, Standard-Check-in/-out, Zeitfenster, Detaildaten)
- Belegungskalender je Wohnung mit vollem Gastnamen
- 12 Sensoren und 4 Binärsensoren je Wohnung, Diagnose-Entitäten fürs Konto
- Entitäts-IDs mit Präfix `smoobu_` (`<domain>.smoobu_<wohnung>_<entität>`)
- Echtzeit-Webhook (Nabu Casa oder externe HTTPS-URL) mit automatischer Registrierung bei Smoobu
- Event `smoobu_event`, Aktionen `refresh`, `get_reservations`, `get_reservation`, `get_messages`, `send_message`
- Diagnose-Download mit geschwärzten Gästedaten, Übersetzungen Deutsch/Englisch

**English**
- Initial release
- HMAC-SHA256 signed API client according to the current Smoobu specification
- UI setup with re-authentication and options (polling interval, webhook, default check-in/-out, time window, details)
- Occupancy calendar per apartment with full guest name
- 12 sensors and 4 binary sensors per apartment, diagnostic entities for the account
- Entity IDs prefixed with `smoobu_` (`<domain>.smoobu_<apartment>_<entity>`)
- Real-time webhook (Nabu Casa or external HTTPS URL) with automatic registration at Smoobu
- Event `smoobu_event`, actions `refresh`, `get_reservations`, `get_reservation`, `get_messages`, `send_message`
- Diagnostics download with redacted guest data, German/English translations
