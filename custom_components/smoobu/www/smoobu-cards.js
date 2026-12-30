/*
 * Smoobu-Karten für Home Assistant (ab v1.8.0)
 * ============================================
 * Wird von der Integration automatisch geladen (frontend.py). Keine externen
 * Abhängigkeiten, kein Build-Schritt: reine Web Components mit Shadow DOM,
 * Farben aus dem HA-Theme (CSS-Variablen), Diagramme als eigenes SVG.
 *
 * Karten (im Karten-Auswahldialog unter „Smoobu …“):
 *   custom:smoobu-overview-card   Heute: Status, An-/Abreisen, Kennzahlen, Lücken, offene Zahlungen
 *   custom:smoobu-timeline-card   Belegungsplan mit Preisen, Mindestaufenthalt, Lücken; Bereich
 *                                 markieren → sperren oder Preise setzen
 *   custom:smoobu-bookings-card   Buchungsliste: Suche, Filter, Sortierung, Summen, CSV-Export
 *   custom:smoobu-analytics-card  Finanzen & Kanäle: frei filterbar, Vergleich, Diagramm, Prognose
 *   custom:smoobu-stats-card      Statistik-Werkbank: Kennzahlenleiste, Buchungstempo/Prognose, Saison-Matrix
 *   custom:smoobu-inbox-card      Nachrichten der laufenden/kommenden Buchungen, antworten
 * Ein Klick auf eine Buchung öffnet überall dieselbe Detailansicht
 * (Gast, Preis, Kosten, Notiz, Zeiten ändern, Nachrichten, Sperre löschen).
 *
 * Datenquelle: WebSocket-Befehle smoobu/* (websocket_api.py), Aktionen über
 * die Smoobu-Aktionen (smoobu.block_period, set_rates, …).
 * Sicherheit: Alle Texte aus Smoobu (Namen, Nachrichten, Notizen) werden vor
 * der Ausgabe maskiert (esc), damit kein fremdes HTML ausgeführt wird.
 */

const SMOOBU_CARDS_VERSION = "2.0.3";

// ---------------------------------------------------------------------------
// Texte (Deutsch; Englisch für HA-Oberflächen in anderer Sprache)
// ---------------------------------------------------------------------------
const EN = {
  "Endgültig löschen": "Delete permanently", "Meldung und Fotos endgültig löschen?": "Delete report and photos permanently?",
  // v1.22.0b7
  "Nächster automatischer Lauf": "Next automatic run", "Kein automatischer Lauf geplant": "No automatic run scheduled",
  "Automatik ist aus": "automation is off", "KI ist in den Einstellungen gesperrt": "AI is blocked in the settings",
  "keine KI-Entität gewählt": "no AI entity selected",
  "eigene Antworten dürfen laut Datenschutz-Stufe nicht an die KI": "your own replies may not be sent to the AI (privacy level)",
  "neue Antworten": "new replies", "mindestens": "at least", "sonst wird übersprungen": "otherwise skipped",
  "Letzte Prüfung": "Last check",
  // v1.20.0b4: Zugangs-Anleitung
  "Zugangs-Anleitung": "Access guide", "Anleitung erstellen": "Create guide", "Anleitung für": "Guide for", "Text kopieren": "Copy text",
  "Teilen": "Share", "Leer = wer die Anleitung erstellt.": "Empty = whoever creates the guide.", "Passwort ändern": "Change password",
  "Fertiger Text für neue Reinigungskräfte: App installieren, mit Home Assistant verbinden, anmelden, Passwort ändern, Reinigungsboard.":
    "Ready-made text for new cleaners: install the app, connect to Home Assistant, log in, change password, cleaning board.",
  "Noch keine Reinigungskraft ohne Admin-Rechte (Reiter Benutzer & Rechte).": "No cleaner without admin rights yet (Users & permissions tab).",
  "Das Passwort steht bewusst nicht im Text – bitte auf einem anderen Weg schicken (z. B. SMS oder mündlich).":
    "The password is deliberately not in the text – please send it another way (e.g. SMS or in person).",
  "Text markiert – bitte kopieren": "Text selected – please copy",
  "Keine externe Adresse – Nabu Casa oder externe URL in den HA-Netzwerkeinstellungen fehlt.": "No external address – Nabu Casa or an external URL in the HA network settings is missing.",
  "Für Admins gibt es keine Anleitung.": "There is no guide for admins.", "Benutzer nicht gefunden.": "User not found.",
  "Nur Ziffern, Leerzeichen und + ( ) / . -": "Only digits, spaces and + ( ) / . -", "Unbekannte Sprache": "Unknown language",
  // v1.20.0: Umsatzsteuer
  "Umsatzsteuer": "VAT", "inkl. USt": "incl. VAT", "Erlös-RevPAR (Erlös je verfügbarer Nacht)": "RevPAR after commission (per available night)", "ohne USt": "excl. VAT", "Erlös je belegter Nacht": "Revenue after commission per occupied night", "Erlös je verfügbarer Nacht": "Revenue after commission per available night", "Umsatz ohne USt": "Revenue excl. VAT", "Umsatz ohne USt/Nacht": "Revenue excl. VAT/night", "keine im Zeitraum": "none in period",
  "Beträge mit oder ohne Umsatzsteuer": "Amounts with or without VAT", "USt ab": "VAT from", "Erlös (nach Provision und Gebühren) je verfügbarer Nacht": "Revenue after commission and fees per available night",
  // v1.20.0 (BETA): Lexware Office
  "Rechnung": "Invoice", "keine Rechnung": "no invoice", "Entwurf": "Draft", "offen": "open", "Anzahlung unvollständig": "Deposit incomplete",
  "Anzahlung erhalten": "Deposit received", "bezahlt": "paid", "storniert": "cancelled", "Testmodus": "Test mode",
  "Rechnungsentwurf erstellen": "Create draft invoice", "In Lexware öffnen": "Open in Lexware", "Aktualisieren": "Refresh",
  "Betrag": "Amount", "Anzahlung (Soll)": "Deposit (due)", "Gezahlt": "Paid", "gezahlt": "paid", "Fällig": "Due", "Zahlungen": "Payments",
  "Für diese Buchung gibt es noch keine Rechnung in Lexware.": "There is no invoice in Lexware for this booking yet.",
  "Entwurf noch nicht in Lexware finalisiert": "Draft not finalised in Lexware yet", "Anzahlung fehlt – Storno möglich": "Deposit missing – cancellation possible",
  "Restzahlung offen (Anreise erreicht)": "Balance open (arrival reached)", "Rechnung fehlt": "Invoice missing", "Rechnung erstellen": "Create invoice",
  "Vorschau Rechnungsentwurf": "Draft invoice preview", "Vorschau wird berechnet …": "Calculating preview …", "Firma": "Company", "Firmenname": "Company name",
  "Anrede": "Salutation", "Herr": "Mr", "Frau": "Ms", "Hunde": "Dogs", "Gesamtrabatt": "Total discount", "Kontakt": "Contact", "Ansprechpartner": "Contact person",
  "– Kontakt wählen –": "– choose contact –", "Neuen Kontakt anlegen": "Create new contact", "Kundennr.": "Customer no.", "Neuer Kontakt wird angelegt": "A new contact will be created",
  "Position": "Line", "Menge": "Quantity", "brutto": "gross", "USt": "VAT", "Rest aus Buchungspreis": "remainder of booking price",
  "Nettorechnung": "Net invoice", "Bruttorechnung": "Gross invoice", "Rabatt": "Discount", "netto": "net", "Rechnungsdatum": "Invoice date", "fällig": "due",
  "Neu berechnen": "Recalculate", "Entwurf in Lexware anlegen": "Create draft in Lexware", "Rechnungsentwurf in Lexware anlegen?": "Create draft invoice in Lexware?",
  "Entwurf in Lexware angelegt": "Draft created in Lexware", "Aus Lexware aktualisiert": "Refreshed from Lexware",
  "Lexware bekommt nur einen Entwurf – prüfen und finalisieren in Lexware.": "Lexware only receives a draft – review and finalise it in Lexware.",
  "Zahlungsstatus kommt automatisch aus Lexware": "Payment status comes automatically from Lexware",
  "„Bezahlt“ = Rechnung gestellt – kommt automatisch aus Lexware": "\"Paid\" = invoice issued – set automatically from Lexware",
  "Rechnung gestellt": "Invoice issued", "Rechnung nicht gestellt": "Invoice not issued", "Rechnung nicht als gestellt markiert": "Invoice not marked as issued",
  "Hund erkannt – Anzahl eintragen": "Dog detected – enter number", "Firmenname fehlt": "Company name missing",
  "Summe weicht vom Smoobu-Preis ab": "Total differs from the Smoobu price", "Rechnungsdatum liegt in der Zukunft (vordatiert)": "Invoice date is in the future (forward-dated)",
  "Rest-Preis weicht deutlich vom Artikelpreis ab (Rabatt/Saisonpreis?)": "Remainder price differs clearly from the article price (discount/seasonal price?)",
  "Lexware": "Lexware", "Lexware einschalten": "Enable Lexware", "API-Key": "API key", "Verbindung": "Connection",
  "Verbindung testen & Artikel laden": "Test connection & load articles", "Artikel": "Articles", "verbunden": "connected", "Lexware verbunden": "Lexware connected",
  "Abgleich per Webhook": "Sync via webhook", "Haken in Smoobu setzen": "Set ticks in Smoobu", "Positionen – Direktbuchungen": "Lines – direct bookings",
  "Positionen – Portal-Buchungen": "Lines – portal bookings", "Zeile": "Line", "Vorlage übernehmen": "Use template", "Zahlungstext": "Payment text",
  "Bedeutung „bezahlt“": "Meaning of \"paid\"", "Privatgäste": "Private guests", "Firmen": "Companies", "Kontakt suchen über": "Find contact by",
  "Land (Standard)": "Country (default)", "Anzahlung fehlt nach": "Deposit missing after", "Entwurf offen nach": "Draft open after",
  "„Rechnung fehlt“ ab": "\"Invoice missing\" from", "Bedingung": "Condition", "ab Person": "from person", "max.": "max.",
  "Noch keine Regelzeilen.": "No lines yet.", "Vorhandene Zeilen durch die Vorlage ersetzen?": "Replace existing lines with the template?",
  "Rechnungen & Zahlungen (Lexware, Beta)": "Invoices & payments (Lexware, beta)",
  // v1.18.0: Kosten & Preise, Bewertung & Empfehlung
  "Übernehmen …": "Apply …", "Preis anpassen …": "Adjust price …", "Preis anpassen": "Adjust price", "Übernehmen": "Apply", "Vorschau": "Preview",
  "Neuer Basispreis je Nacht": "New base price per night", "Änderung zum bisherigen Tagespreis": "Change to the current daily price",
  "unverändert": "unchanged", "Bis (inklusive)": "To (inclusive)", "Feiertagsnächte auslassen": "Skip holiday nights",
  "Tage mit eigenem Preis nicht überschreiben": "Don't overwrite days with their own price", "Letzte Preisänderungen": "Recent price changes",
  "rückgängig gemacht": "undone", "Benutzer & Rechte": "Users & permissions", "Deine Rolle": "Your role",
  "Rollen der Benutzer": "User roles", "Standardrolle": "Default role", "Was darf welche Rolle?": "What can each role do?",
  "Recht": "Permission", "Verwalter": "Manager", "Betrieb": "Operations", "Mitarbeiter": "Staff", "Nur lesen": "Read only",
  "Kein Zugriff": "No access", "Tage übernommen und in Smoobu geprüft": "days applied and verified in Smoobu",
  "Tage zurückgesetzt": "days reset", "Keine Änderung nötig": "No change needed", "ausgelassen": "skipped",
  "Feiertag": "holiday", "eigener Preis": "own price", "Last-Minute": "Last minute", "Fenster": "Window", "max. Rabatt": "max. discount",
  "kein Rabatt empfohlen": "no discount recommended", "Smoobu liefert": "Smoobu provides", "teilweise": "partly",
  "Wert hier wird genutzt": "value here is used", "Genius-Check": "Genius check", "Gemessenen Anteil übernehmen": "Use measured share",
  "passt zur Einstellung": "matches the setting", "Rechnungen": "Invoices",
  "Erledigt": "Done", "Später": "Later", "Morgen wieder da": "Back tomorrow", "weitere": "more", "erledigt bzw. später – ausgeblendet": "done or later – hidden",
  "Als erledigt ausblenden": "Hide as done", "Morgen wieder zeigen": "Show again tomorrow", "Preis senken": "Lower price", "Preis erhöhen": "Raise price",
  "Aufgaben-Board „Wartet auf dich“": "Task board \"Waiting for you\"", "Anpassen …": "Adjust …", "übernehmen": "apply", "Direktkanal": "direct channel", "keine Buchungen": "no bookings",
  "Provision von Smoobu (24 Monate)": "Commission from Smoobu (24 months)", "Weitere Kanäle mit Buchungen": "Other channels with bookings", "auf die freien Nächte": "on the free nights", "Lücke": "Gap", "Kanalpreise bei": "Channel prices at",
  "Kosten & Preise": "Costs & prices", "Bewertung & Empfehlung": "Assessment & recommendation", "Basispreis heute": "Base price today",
  "Basispreis": "Base price", "Erlös je Nacht (Kanal)": "revenue after commission per night", "Schwach": "Weak", "Normal": "Normal", "Stark": "Strong",
  "Zu wenig Daten": "Not enough data", "↓ Preis senken": "↓ Lower price", "↑ Preis erhöhen": "↑ Raise price", "→ Preis halten": "→ Keep price",
  "auf": "to", "Untergrenze": "Floor", "teuerster Kanal": "most expensive channel", "Untergrenze je Kanal": "Floor per channel",
  "Variable Kosten je Nacht": "Variable costs per night", "Heizung": "Heating", "Warmwasser": "Hot water", "Strom": "Electricity",
  "Wasser": "Water", "je Aufenthalt": "per stay", "Nächte frei": "nights free", "Hinweise": "Notes",
  "Vorjahre": "Previous years", "Vorjahre am gleichen Tag": "Previous years on the same day",   "In den Vorjahren belegt": "Booked in previous years", "so nicht buchbar": "not bookable this way",   "Aufschlag": "Markup", "Erlös je € Basispreis": "Revenue after commission per € base price", "gemessen": "measured",
  "Option": "option", "direkt": "direct", "gleich an allen": "same on all",   "der Nächte werden im selben oder im Vormonat gebucht": "of nights are booked in the same or the previous month",
  "Buchungsstand gegen die Vorjahre am gleichen Tag · Preisuntergrenzen aus den variablen Kosten": "Bookings on hand vs. previous years on the same day · price floors from variable costs",
  "Je Aufenthalt": "Per stay", "Wäsche": "Laundry", "Heizung & Warmwasser": "Heating & hot water",
  "Heizkosten im Abrechnungsjahr": "Heating costs in billing year", "Warmwasser im Abrechnungsjahr": "Hot water in billing year",
  "Abrechnungsjahr": "Billing year", "Wasser & Strom je Nacht": "Water & electricity per night", "Wasser/Abwasser": "Water/sewage",
  "Netzstrompreis": "Grid price", "Wert PV-Strom": "Value of PV power", "Netzanteil je Monat": "Grid share per month",
  "Aufschläge je Kanal": "Markups per channel", "Booking.com Genius-Rabatt": "Booking.com Genius discount",
  "Anteil Genius-Buchungen": "Share of Genius bookings", "Kosten je Nacht relativ zum Januar": "Cost per night relative to January",
  "Datenschutz": "Privacy", "Standard (empfohlen)": "Standard (recommended)", "Streng": "Strict", "Maximal": "Maximum",
  "Individuell": "Custom", "Einbuße": "Loss", "keine": "none", "gering": "small", "mittel": "medium", "hoch": "high",
  "Letzte KI-Anfrage": "Last AI request", "Probelauf nächste Buchung": "Dry run next booking", "Was geht an die KI?": "What goes to the AI?",
  "Eigene Namen": "Own names", "Nachrichten aus dem Verlauf": "Messages from the history",
  "Einstellungen": "Settings", "Benachrichtigungen": "Notifications", "KI-Assistent": "AI assistant",
  "Provisionen & Kanäle": "Commissions & channels", "Preise & Kanäle": "Prices & channels", "Allgemein & Abruf": "General & polling", "Speichern": "Save",
  // v1.18.0: Ruhezeit je Push-Art
  "Hält Ruhezeit ein": "Respects quiet hours", "Wird in der Ruhezeit gesammelt und zum Ende zugestellt.": "Held during quiet hours and delivered when they end.",
  "Kommt auch in der Ruhezeit sofort.": "Arrives immediately, even during quiet hours.", "Ruhezeit ist aus – wirkt erst, wenn sie eingeschaltet ist.": "Quiet hours are off – takes effect once they are on.",
  "Warten in der Ruhezeit": "Held during quiet hours", "keine – alle kommen sofort": "none – all arrive immediately",
  "Einstellbar je Push-Art („Hält Ruhezeit ein“). Dringende Vorschläge und Bestätigungen kommen immer sofort.": "Set per push type (\"Respects quiet hours\"). Urgent suggestions and confirmations always arrive immediately.",
  "Pushes mit „Hält Ruhezeit ein“ werden gesammelt und zum Ende der Ruhezeit zugestellt.": "Pushes with \"Respects quiet hours\" are collected and delivered when quiet hours end.",
  // v1.18.0: Kanal-Dropdown in den Einstellungen
  "Kanal hinzufügen": "Add channel", "＋ Kanal hinzufügen …": "＋ Add channel …", "＋ Weiteren Kanal wählen …": "＋ Choose another channel …",
  "Kanäle mit Buchungen": "Channels with bookings", "In den Einstellungen genutzt": "Used in the settings",
  "Weitere Smoobu-Kanäle": "Other Smoobu channels", "In die Tabelle übernehmen": "Add to the table", "Buchung": "Booking",
  "Verwerfen": "Discard", "Alles gespeichert.": "All saved.", "ungespeicherte Änderung": "unsaved change",
  "ungespeicherte Änderungen": "unsaved changes", "Empfänger": "Recipients", "Uhrzeit": "Time", "Ruhezeit": "Quiet hours",
  "Einstellungen gespeichert.": "Settings saved.", "Bitte die markierten Felder prüfen.": "Please check the marked fields.",
  "Keine Berechtigung für die Smoobu-Einstellungen.": "No permission for the Smoobu settings.",
  "Speichere … die Integration lädt danach neu.": "Saving … the integration reloads afterwards.",
  "Übersicht": "Overview", "Belegt": "Occupied", "Frei": "Vacant", "frei ab": "free from",
  "Anreise heute": "Arrival today", "Abreise heute": "Departure today", "Gästewechsel heute": "Changeover today",
  "Reinigung heute": "Cleaning today", "Buchungsstand Vorjahr": "Previous year booking status",
  "Vergleich": "Comparison", "Monat ggü. Buchungsstand am": "Month vs. booking status on", "Jahr ggü.": "Year vs.",
  "PP = Prozentpunkte": "PP = percentage points",
  "Aktueller Gast": "Current guest", "Nächster Gast": "Next guest", "Nächste Anreisen": "Upcoming arrivals",
  "Lücken": "Gaps", "Offene Zahlungen": "Open payments", "keine": "none", "Nächte": "nights",
  "Nacht": "night", "Personen": "guests", "Umsatz": "Revenue", "Erlös": "Revenue after commission", "Kosten": "Costs",
  "Auslastung": "Occupancy", "Buchungen": "Bookings", "Stornos": "Cancellations", "Stornoquote": "Cancellation rate",
  "Ø Aufenthalt": "Avg. stay", "Ø Vorlauf": "Avg. lead time", "Ø Personen": "Avg. guests", "Direktanteil": "Direct share",
  "Prognose Jahr": "Forecast year", "Erlös/Nacht": "Revenue after commission/night", "Umsatz/Nacht": "Revenue/night", "Tage": "days",
  "Monat": "Month", "Jahr bis heute": "Year to date", "Kanal": "Channel", "Kanäle": "Channels", "Zeitraum": "Period",
  "Vergleich": "Comparison", "Alle": "All", "Direkt": "Direct", "Portale": "Portals", "Suche": "Search",
  "Provisionen": "Commissions", "Provision & Gebühren": "Commission & fees", "Kostenquote": "Cost ratio",
  "Zahlungsgebühren": "Payment fees", "davon Gebühren": "incl. fees",
  "Erlös je verfügbare Nacht": "Revenue per available night", "verfügbar": "available", "Freie Nächte": "Free nights",
  "Potenzial": "Potential", "buchbar": "bookable", "entgangen": "lost", "Storno-Volumen": "Cancelled volume", "überfällig": "overdue",
  "Teuerstes Portal": "Most expensive portal", "günstigstes": "cheapest", "Bester Kanal je Nacht": "Best channel per night",
  "schwächster": "weakest", "Stammgäste": "Returning guests", "Wochenende Fr/Sa": "Weekend Fri/Sat",
  "So–Do": "Sun–Thu", "Mo": "Mo", "Di": "Tu", "Mi": "We", "Do": "Th", "Fr": "Fr", "Sa": "Sa", "So": "Su",
  "Anzahl Vergleichszeiträume": "Number of comparison periods", "Periode": "period", "Perioden": "periods",
  "Jahr": "year", "Jahre": "years", "Mehrfachvergleich": "Multi-period comparison", "Stand": "as of",
  "Keine Daten – Historie in den Integrationsoptionen erhöhen": "No data – increase history in the integration options",
  "Veränderung zum nächstälteren Zeitraum": "Change vs. the next older period",
  "Bearbeiten & senden": "Edit & send", "Vorschlag löschen": "Delete suggestion", "Löschen": "Delete",
  "Anstehend": "Upcoming", "Aktuell": "Current", "Vergangen": "Past",
  "Status": "Status", "kommend": "upcoming", "laufend": "current", "vergangen": "past", "storniert": "cancelled",
  "blockiert": "blocked", "Anreise": "Arrival", "Abreise": "Departure", "Gast": "Guest", "Offen": "Open",
  "Summe": "Total", "Export CSV": "Export CSV", "Belegungsplan": "Occupancy plan", "Kalender & Preise": "Calendar & prices", "Preise": "Prices",
  "Mindestaufenthalt": "Minimum stay", "Sperren": "Block", "Preis setzen": "Set price", "Abbrechen": "Cancel",
  "Speichern": "Save", "Auswahl": "Selection", "Sperre löschen": "Delete block", "Stornieren": "Cancel booking",
  "Nachrichten": "Messages", "Antworten": "Reply", "Senden": "Send", "Notiz": "Note", "Preis": "Price",
  "Provision": "Commission", "Zahlungsgebühr": "Payment fee", "bezahlt": "paid", "Anzahlung": "Prepayment",
  "Kurtaxe": "City tax", "Positionen": "Line items", "Ankunftszeit": "Arrival time", "Abreisezeit": "Departure time",
  "Laden …": "Loading …", "Keine Daten": "No data", "Vorjahr": "Previous year", "Vorperiode": "Previous period",
  "Kein Vergleich": "No comparison", "Laufender Monat": "Current month", "Vormonat": "Previous month",
  "Folgemonat": "Next month", "Laufendes Jahr": "Current year", "Letzte 12 Monate": "Last 12 months",
  "Nächste 12 Monate": "Next 12 months", "Gesamter Zeitraum": "All data", "Benutzerdefiniert": "Custom",
  "von": "from", "bis": "to", "Hund": "Dog", "Posteingang": "Inbox", "Antwort offen": "Reply pending", "warten auf Antwort": "awaiting reply", "Finanzen": "Finance",
  "Erkenntnisse": "Insights", "Anteil": "Share", "nicht buchbar": "not bookable", "Mindestaufenthalt zu hoch": "minimum stay too long",
  "Vorlauf": "Lead time", "Erstellt": "Created", "Sprache": "Language", "Telefon": "Phone", "E-Mail": "Email",
  "Gespeichert": "Saved", "Fehler": "Error", "Wirklich?": "Are you sure?", "Ja": "Yes", "Nein": "No",
  "an den Gast": "to guest", "Gesendet": "Sent", "Aktualisiert": "Updated", "Nachbuchung wie Vorjahr": "Pickup like last year",
  "gebucht": "booked", "Gesperrt": "Blocked", "Monate": "months", "Diagramm": "Chart", "Sperrzeit": "Block",
  "Preis/Nacht": "Price/night", "Ersparnis Direkt": "Direct savings", "Kanaltabelle": "Channel table",
  "Neu laden": "Reload", "morgen": "tomorrow", "Heute abgereist": "Departed today", "Heute": "Today", "Ankunft": "Check-in", "Abfahrt": "Check-out", "Gäste": "Guests",
  "Details": "Details", "In Smoobu öffnen": "Open in Smoobu", "Smoobu öffnen": "Open Smoobu", "Kommunikationsaufwand je Kanal": "Communication effort per channel",
  "Anliegen je Buchung": "Requests per booking", "Gastnachrichten je Buchung": "Guest messages per booking",
  "Buchungen mit Nachricht": "Bookings with message", "Alle Kanäle": "All channels", "Anliegen": "Request",
  "Am meisten Kommunikation": "Most communication", "Ø aller Kanäle": "avg. of all channels",
  "Gastnachrichten bis zur nächsten Antwort, mehrere am Stück zählen einmal": "guest messages until the next reply, several in a row count once",
  "Anliegen je Buchung im Verhältnis zum Ø aller Kanäle (100 = Durchschnitt, 150 = 1,5-fach)": "requests per booking relative to the average of all channels (100 = average, 150 = 1.5×)",
  "ausgewertete Buchungen mit Anreise im Zeitraum": "evaluated bookings arriving in the period",
  "Nur Nachrichten, die über Smoobu laufen; eigene und automatische Nachrichten zählen nicht; Buchungen ganz ohne Verlauf (bei Smoobu oft vor 2024) fehlen": "Only messages that go through Smoobu; own and automatic messages are not counted; bookings without any message history (often before 2024 at Smoobu) are left out", "Zurück zu": "Back to", "Anpassen": "Adjust",
  "Im Belegungsplan Mindestaufenthalt oder Preis setzen": "Set minimum stay or price in the occupancy plan",
  "Smoobu-Anmeldung öffnen – Buchung dort über die ID suchen": "Opens the Smoobu login – search the booking there by ID",
  "in Smoobu speichern": "save in Smoobu", "Nicht als erhalten markiert": "Not marked as received", "DRINGEND": "URGENT",
  "Antwort": "Reply", "Willkommen": "Welcome", "Anreisetag": "Arrival day", "Abreisetag": "Departure day", "Bitte um Bewertung": "Review request",
  "aus dem Verlauf": "from history", "aus Smoobu-Vorlage": "from Smoobu template", "gesendet": "sent", "KI-Vorschlag": "AI suggestion",
  "bearbeitet": "edited", "Wissenslücke": "knowledge gap", "manuell": "manual", "aktiv": "active", "zur Freigabe": "awaiting approval",
  "ausgeschaltet": "off", "ignoriert": "ignored", "keine KI": "no AI",
  "Frage": "Question", "Späte Anreise": "Late arrival", "Früher Check-in": "Early check-in", "Später Check-out": "Late check-out",
  "Problem": "Problem", "Dank": "Thanks", "Buchungsanfrage": "Booking request", "Stornierung": "Cancellation", "Sonstiges": "Other", "Grund (optional)": "Reason (optional)",
  "Tage markieren: erst ersten, dann letzten Tag antippen": "Mark days: tap first day, then last day",
  // v1.14.0
  "Keine Antwort nötig": "No reply needed", "Ohne Antwort erledigt": "Done without reply", "Rückgängig": "Undo",
  "KI gesperrt": "AI locked", "KI in den Integrationsoptionen deaktiviert": "AI disabled in the integration options",
  "Vorschlag": "Suggestion", "Vom Gast": "From guest", "An den Gast": "To guest", "KI denkt …": "AI thinking …",
  // v1.15.0
  "Alle Wohnungen": "All properties", "Wohnung": "Property", "Gästewechsel": "Changeover", "Abreise heute": "Departure today",
  "Belegt bis": "Occupied until", "Frei bis": "Vacant until", "Abreise bis": "Check-out by", "Bezahlt über": "Paid via",
  "Hund dabei": "Dog included", "Person": "guest", "Tagen": "days", "Die nächsten": "Next", "Wochen": "weeks", "brutto": "gross",
  "ggü. Buchungsstand": "vs. booking status", "Nächten": "nights", "netto": "net", "Prognose": "Forecast", "schon gebucht": "already booked",
  "Erlös je Nacht": "Revenue after commission per night", "spart rund": "saves about", "Anteil am Umsatz": "Share of revenue", "Freie Zeiträume": "Free periods",
  "Stilprofil-Vorschlag prüfen": "Review style profile proposal", "Neuer Stilprofil-Vorschlag": "New style profile proposal", "Der Assistent nutzt das Profil erst, wenn ihr es übernehmt.": "The assistant only uses the profile once you apply it.", "Vorschlag anzeigen": "Show proposal", "Übernommen": "Applied", "Verworfen": "Discarded", "Vorschlag verwerfen? Der nächste Lauf erstellt einen neuen.": "Discard proposal? The next run creates a new one.", "Aus = Punkt wird nur abgehakt, ohne Foto": "Off = item is only ticked, no photo", "Prüfpunkte Pflicht vor „Erledigt“": "Checklist mandatory before \"Done\"", "Verbrauchsmaterial leer melden": "Report empty supplies", "Materialien": "Supplies", "Ein Material je Zeile (höchstens 30).": "One item per line (max. 30).", "Optional, Standard aus. Reinigungskräfte tippen im 📸-Dialog an, was fehlt – daraus wird eine Aufgabe in „Wartet auf dich“ (Reinigung) für alle, die Reinigungen zuweisen dürfen.": "Optional, off by default. Cleaners tick what is missing in the 📸 dialog – this creates a task in \"Waiting for you\" (Cleaning) for everyone allowed to assign cleanings.", "Prüfpunkte je Wohnung fotografieren oder abhaken (📷 aus = ohne Foto), optional mit Referenzfoto; je Wohnung wählbar, ob Pflicht vor „Erledigt“.": "Photograph or tick checklist items per property (📷 off = no photo), optionally with a reference photo; per property choose whether mandatory before \"Done\".", "Verbrauchsmaterial leer": "Supplies empty", "Hinweis (optional)": "Note (optional)", "⏳ = schon gemeldet. Wird als Aufgabe in „Wartet auf dich“ angezeigt.": "⏳ = already reported. Shown as a task in \"Waiting for you\".", "Leer melden": "Report empty", "Bitte mindestens ein Material wählen": "Please select at least one item", "ist leer": "is empty", "Nachgefüllt": "Refilled", "Jahresbericht": "Annual report", "CSV für die Steuerberatung: Einnahmen, Provisionen, Kurtaxe, USt und variable Kosten je Monat und Kanal": "CSV for your tax advisor: revenue, commissions, tourist tax, VAT and variable costs per month and channel", "Stornierungen mit Preis": "Cancellations with price", "Je Nacht dem Monat zugeordnet (wie Finanzen); Stornierungen mit Preis im Monat der Anreise. Keine Gastdaten. Ersetzt keine Buchhaltung.": "Each night assigned to its month (as in Finance); cancellations with a price in the month of arrival. No guest data. Does not replace bookkeeping.", "Provision + Gebühren": "Commission + fees", "Bewertung & Social Media": "Review & social media", "Webseite": "Website", "Bewertungs-Link": "Review link", "Z. B. Google-Bewertung: Google Unternehmensprofil → „Nach Rezensionen fragen“ → Link kopieren. Erscheint ab dem Abreisetag als „Jetzt bewerten“ und immer unter Kontakt.": "E.g. Google review: Google Business Profile → \"Ask for reviews\" → copy link. Shown from departure day as \"Write a review\" and always under Contact.", "Alle Links optional, nur https. Erscheinen als Buttons unter Kontakt.": "All links optional, https only. Shown as buttons under Contact.", "Erinnerung FeWo-direkt": "FeWo-direkt reminder", "Gebührenrechnung herunterladen": "Download fee invoice", "Zahlungsanforderung im Portal prüfen": "Check payment request in the portal", "Optional, Standard aus. Je Aufenthalt über FeWo-direkt/Vrbo ab der Anreise zwei Aufgaben unter Rechnungen: „Gebührenrechnung herunterladen“ und „Zahlungsanforderung im Portal prüfen“ – mit „Erledigt“ abhaken.": "Optional, off by default. For each FeWo-direkt/Vrbo stay, two tasks under Invoices from arrival: \"Download fee invoice\" and \"Check payment request in the portal\" – tick off with \"Done\".", "Beobachtungszeit nach Preisänderung": "Observation period after price change", "Nach einer übernommenen Empfehlung gibt es für diese Tage so lange keine neue Empfehlung (Standard 7, 0 = aus) – erst zeigen, wie die Nachfrage reagiert.": "After applying a recommendation, no new recommendation for those days during this period (default 7, 0 = off) – first see how demand reacts.", "zusätzlich berechnet": "charged additionally", "im Buchungspreis": "included in booking price", "Position entfernen": "Remove line", "– Artikel wählen –": "– choose item –", "zusätzlich zum Buchungspreis": "on top of booking price", "Bitte einen Artikel wählen": "Please choose an item", "Name, z. B. Buchungsbestätigung": "Name, e.g. booking confirmation", "um": "at", "alle Kanäle": "all channels", "nur Direktbuchungen": "direct bookings only", "nur Portale": "portals only", "mit und ohne Hund": "with or without dog", "nur mit Hund": "with dog only", "nur ohne Hund": "without dog only", "alle Sprachen": "all languages", "nur Deutsch": "German only", "nur nicht Deutsch": "non-German only", "Nur diese Kanäle (leer = alle) – Strg/⌘ für mehrere": "Only these channels (empty = all) – Ctrl/⌘ for several", "Hallo {vorname}, …": "Hi {vorname}, …", "Englischer Text für Gäste, die nicht Deutsch sprechen (optional)": "English text for guests who don't speak German (optional)", "aktiv seit": "active since", "Automatische Nachrichten": "Automatic messages", "Nachrichten an Gäste nach Auslösern – ergänzt die Automatik von Smoobu. Gesendet wird direkt über Smoobu, je Regel und Buchung höchstens einmal, nur ab Aktivierung (nichts rückwirkend). Steht derselbe Text schon im Verlauf, wird nicht doppelt gesendet.": "Messages to guests by trigger – complements Smoobu's own automation. Sent directly via Smoobu, at most once per rule and booking, only from activation (nothing retroactive). If the same text is already in the conversation, it is not sent twice.", "Noch keine Regeln – Vorlage wählen:": "No rules yet – pick a template:", "Leere Regel": "Empty rule", "Platzhalter": "Placeholders", "Beispiel (keine passende Buchung)": "Example (no matching booking)", "Nächste Buchung": "Next booking", "Rechnung aus Lexware zuordnen": "Assign invoice from Lexware", "Lexware-Rechnung ohne Buchung": "Lexware invoice without booking", "Lexware-Rechnungen ohne Buchung": "Lexware invoices without booking", "Liste in Finanzen → Lexware-Statistik → Abgleich. Zuordnen in den Buchungsdetails der passenden Buchung mit „Rechnung aus Lexware zuordnen“ (z. B. Firmenrechnung) – oder hier abhaken.": "List in Finance → Lexware statistics → reconciliation. Assign it in the booking details of the matching booking with \"Assign invoice from Lexware\" (e.g. company invoice) – or tick it off here.", "Probe an mich": "Test to me", "Sendet den Text als Push an euch – nie an den Gast": "Sends the text as a push to you – never to the guest", "Probe gesendet an": "Test sent to", "Keine Push-Empfänger für „Gästenachricht“ eingestellt": "No push recipients set for guest messages", "Automatische Nachricht nicht gesendet": "Automatic message not sent", "Zahlung offen (X Tage nach Buchung)": "Payment open (X days after booking)", "X Tage vor Anreise": "X days before arrival", "X Tage nach Abreise": "X days after departure", "Buchungsbestätigung mit Gästemappe": "Booking confirmation with guest guide", "Danke nach der Abreise": "Thank you after departure", "alle": "all", "Die Gästemappe ist ausgeschaltet – diese Regel wird so nicht gesendet.": "The guest guide is switched off – this rule will not be sent like this.", "Übersetzt wird nur die Vorlage mit den Platzhaltern – keine Gastdaten. Einmal je Sprache, danach gespeichert; je Sprache etwa 300–800 Tokens (unter 1 Cent bis wenige Cent je nach Modell).": "Only the template with placeholders is translated – no guest data. Once per language, then cached; about 300–800 tokens per language (under 1 cent to a few cents depending on the model).", "Andere Sprachen per KI übersetzen (optional, Standard aus)": "Translate other languages with AI (optional, off by default)", "Andere Sprachen per KI übersetzen": "Translate other languages with AI", "Optional, Standard aus. Für Gäste, die weder Deutsch noch Englisch sprechen, übersetzt die KI die Vorlage in ihre Sprache (Platzhalter bleiben, keine Gastdaten). Einmal je Sprache und Vorlage, danach gespeichert; je Übersetzung etwa 300–800 Tokens (unter 1 Cent bis wenige Cent je nach Modell). Ohne Schalter: englischer Text, sonst deutscher.": "Optional, off by default. For guests who speak neither German nor English, the AI translates the template into their language (placeholders kept, no guest data). Once per language and template, then cached; about 300–800 tokens per translation (under 1 cent to a few cents depending on the model). Without the switch: English text, otherwise German.", "Airbnb-Gebührenrechnung herunterladen": "Download Airbnb fee invoice", "Erinnerung Airbnb": "Airbnb reminder", "Optional, Standard aus. Je Aufenthalt über Airbnb ab der Anreise eine Aufgabe unter Rechnungen: „Airbnb-Gebührenrechnung herunterladen“ (Rechnung über die Servicegebühr, z. B. für die Buchhaltung) – mit „Erledigt“ abhaken.": "Optional, off by default. For each Airbnb stay, a task under Invoices from arrival: \"Download Airbnb fee invoice\" (service fee invoice, e.g. for bookkeeping) – tick off with \"Done\".", "nächste": "next", "Wartet auf dich": "Waiting for you", "wartet auf Antwort": "awaits reply", "Zahlung offen": "Payment open",
  "Buchung öffnen": "Open booking", "Alles erledigt.": "All done.", "Keine Anreisen geplant.": "No arrivals planned.", "Alles belegt.": "Fully booked.", "mindestens bis": "at least until", "frei": "free",
  "Reinigung": "Cleaning", "ab": "from", "Heute keine An- oder Abreise": "No arrival or departure today", "Nachricht": "message",
  "unbeantwortet": "unanswered", "gerade eben": "just now", "Reist heute ab": "Leaves today", "Wohnungen im Vergleich": "Properties compared",
  "Darstellung": "Appearance", "Hell": "Light", "Dunkel": "Dark", "System": "System", "Belegung": "Occupancy", "Kalender": "Calendar", "Assistent": "Assistant",
  "Zurück": "Back", "Weiter": "Next", "Zahl unten = Preis/Nacht": "Number below = price/night",
  "Keine Buchung in den nächsten 6 Monaten.": "No booking in the next 6 months.", "Danach keine Buchung in den nächsten 6 Monaten.": "No booking afterwards in the next 6 months.",
  "gebucht + Nachbuchungen wie im Vorjahr": "booked + pickup like last year", "Nachrichten": "Messages",
  // v1.17.0: Zahlungseingang markieren
  "Zahlung erhalten": "Payment received", "Anzahlung erhalten": "Prepayment received", "Erhalten": "Received",
  "Als offen markieren": "Mark as open", "Anzahlung offen": "Prepayment open", "Restbetrag": "Balance",
  "Zahlung": "Payment", "als erhalten markieren": "mark as received", "wieder als offen markieren": "mark as open again",
  "In Smoobu gespeichert": "Saved in Smoobu", "offen": "open",
  // v1.17.0: Portal-Buchungen als erhalten markieren
  "über": "via", "Portal": "Portal", "Weitere ohne Markierung": "More not yet marked",
  // Statistik-Werkbank (Teilschritt 2)
  "Statistik": "Statistics", "Werkbank": "Workbench", "Einfach": "Simple", "Quartal": "Quarter", "Saison": "Season",
  "Raster": "Grid", "Woche": "Week", "Tag": "Day", "Schnellwahl": "Quick select", "Stichtag Vorjahr": "Same day last year", "Ganzes Vorjahr": "Full previous year",
  "Buchungstempo": "Booking pace", "Saison-Matrix": "Season matrix", "Prognose": "Forecast", "Spanne": "Range",
  "wahrscheinlich": "likely", "wenig Daten": "low data", "Treiber": "Driver", "Größter Hebel": "Biggest lever", "gesperrt": "blocked",
  "Vorlauf": "Lead time", "Umsatz": "Revenue", "Verlauf": "Trend",
  // v1.18.0b7: Endstand neben dem Stichtag-Vergleich
  "Anteil der Buchungen (Anreise im Zeitraum) und der Nächte im Zeitraum": "Share of bookings (arrival in period) and of nights in period",
  // v1.18.0: Was ist neu / Einrichtung
  "NEU": "NEW", "Neu": "New", "Was ist neu": "What's new", "Alle als gelesen markieren": "Mark all as read", "Nur ungelesene": "Unread only",
  "Auch gelesene zeigen": "Show read ones too", "Einstellung": "Setting", "Neue Funktion": "New feature", "Einstellen": "Configure",
  "Ansehen": "View", "Alles gelesen.": "All read.", "Einrichtung": "Setup", "Neue Buchungen": "New bookings", "Gästemappe": "Guest guide", "Gästemappe öffnen": "Open guest guide", "Link kopieren": "Copy link", "an den Gast gesendet": "sent to the guest", "Wird automatisch gesendet ab": "Sent automatically from", "gültig": "valid", "Nicht automatisch gesendet – Platzhalter {{ gaestemappe }} in Antworten nutzen.": "Not sent automatically – use the placeholder {{ gaestemappe }} in replies.", "Keine externe URL in Home Assistant eingestellt (Einstellungen → System → Netzwerk) – ohne sie kann der Gast die Mappe nicht öffnen.": "No external URL set in Home Assistant (Settings → System → Network) – without it the guest cannot open the guide.", "Automatisch senden": "Send automatically", "Nachricht (EN)": "Message (EN)", "Per Smoobu-Nachricht an den Gast. Standard 0 = nicht automatisch (dann Platzhalter {{ gaestemappe }} in eigenen Antworten). Einschalten kann das nur ein Admin.": "As a Smoobu message to the guest. Default 0 = not automatically (then use the placeholder {{ gaestemappe }} in your replies). Only an admin can switch this on.",
  "Sortieren": "Sort", "Neueste zuerst": "Newest first", "Älteste zuerst": "Oldest first", "Name A–Z": "Name A–Z", "Höchster Umsatz": "Highest revenue", "Offene Beträge": "Open amounts",
  "Gast in der Liste auswählen, um den Verlauf zu lesen und zu antworten.": "Select a guest in the list to read the conversation and reply.", "Zahlungseingang, fehlende Anzahlung und offene Restzahlung am Anreisetag.": "Payment received, missing deposit and open balance on arrival day.", "Seiten": "Pages", "Nebenkostenabrechnung": "Utility bill",
  "Fester Code je Person, den ein Admin hier einträgt und selbst weitergibt. Er steht nur während einer Reinigung im Schloss, die ein Admin zugewiesen hat (ab Check-out bis zur nächsten Anreise). Nur bei Schlössern mit Code-Plätzen. Kein Protokoll, wer wann aufgeschlossen hat.": "Fixed code per person, entered here by an admin who also passes it on. It is only in the lock during a cleaning assigned by an admin (from check-out until the next arrival). Only for locks with code slots. No log of who unlocked when.", "4–10 Ziffern": "4–10 digits", "Türcodes: 4–10 Ziffern, je Person ein anderer Code": "Door codes: 4–10 digits, a different code per person",
  "Neuen Link erzeugen": "Create new link", "Der Link wird nur jetzt angezeigt – bei Bedarf einen neuen erzeugen.": "The link is only shown now – create a new one if needed.", "Bereits verschickte Links bleiben gültig.": "Links already sent stay valid.", "Der Code steht in der Notiz dieser Buchung in Smoobu. An den Gast: Platzhalter {{ turcode }}.": "The code is in this booking's note in Smoobu. To the guest: placeholder {{ turcode }}.", "Der Code wird hier nicht angezeigt. An den Gast: Platzhalter {{ turcode }}.": "The code is not shown here. To the guest: placeholder {{ turcode }}.", "Code steht in der Smoobu-Notiz – z. B. für eine Schlüsselbox.": "The code is in the Smoobu note – e.g. for a key box.", "{vorname} und {link} werden ersetzt.": "{vorname} and {link} are replaced.", "Für Gäste, deren Sprache nicht Deutsch ist.": "For guests whose language is not German.", "Hausregeln": "House rules", "Tipps": "Tips", "Anreise (EN)": "Arrival (EN)", "Hausregeln (EN)": "House rules (EN)", "Tipps (EN)": "Tips (EN)", "Netzname": "Network name", "WLAN": "Wi-Fi", "Adresse, Parken, Schlüssel/Türcode, Check-in": "Address, parking, key/door code, check-in", "z. B. Ruhezeiten, Müll, Rauchen": "e.g. quiet hours, waste, smoking", "Bäcker, Restaurants, Ausflüge": "Bakery, restaurants, trips", "Englische Texte (für Gäste mit anderer Sprache; leer = deutscher Text)": "English texts (for guests with another language; empty = German text)", "Je Buchung ein eigener Link auf eine moderne Seite: Aufenthalt, Anreise, Wetter, Anleitungen, Umgebung, Abreise. Home Assistant liefert sie ohne Anmeldung aus – dafür muss HA von außen erreichbar sein (Nabu Casa oder eigene Domain). Türcode und WLAN-Passwort stehen dort nicht: per Smoobu-Nachricht senden, z. B. automatisch mit dem Platzhalter {tuercode}.": "A personal link per booking to a modern page: stay, arrival, weather, how-tos, surroundings, departure. Home Assistant serves it without login – HA must be reachable from outside (Nabu Casa or own domain). Door code and Wi-Fi password are not shown there: send them by Smoobu message, e.g. automatically with the placeholder {tuercode}.",
  "Stammgast-Vorlieben": "Returning guest preferences", "Einwilligung des Gastes liegt vor": "Guest has given consent",
  "Nur lokal in Home Assistant gespeichert; Haken entfernen löscht alle Daten dieses Gastes.": "Stored locally in Home Assistant only; unticking deletes all data of this guest.",
  "Vorlieben (z. B. Babybett, extra Kissen)": "Preferences (e.g. baby cot, extra pillows)", "Wunschtemperatur": "Preferred temperature", "zuletzt gelernt": "last learned",
  "Wird vor der nächsten Anreise am Thermostat eingestellt und während des Aufenthalts automatisch gelernt.": "Set on the thermostat before the next arrival and learned automatically during the stay.",
  "Kein Thermostat für diese Wohnung eingestellt (Einstellungen → Gäste → Stammgäste) – Temperatur nur als Hinweis.": "No thermostat set for this property (Settings → Guests → Returning guests) – temperature is just a note.",
  "Einwilligung entfernen und alle gespeicherten Vorlieben dieses Gastes löschen?": "Remove consent and delete all stored preferences of this guest?", "Gelöscht": "Deleted",
  "Vorbereiten": "Prepare", "Stammgäste": "Returning guests", "Thermostat": "Thermostat", "Vorheizen": "Pre-heat",
  "Wunschtemperatur so viele Stunden vor der Anreise einstellen.": "Set the preferred temperature this many hours before arrival.",
  "Mit Einwilligung des Gastes (Buchungsdetails) merkt sich das Haus Vorlieben und die Wunschtemperatur und stellt sie beim nächsten Aufenthalt bereit. Nur lokal gespeichert, nach 3 Jahren ohne Aufenthalt gelöscht.": "With the guest's consent (booking details) the house remembers preferences and preferred temperature and prepares them for the next stay. Stored locally only, deleted after 3 years without a stay.", "Dein Türcode": "Your door code", "jetzt aktiv": "active now", "Neu erzeugen": "Regenerate", "Neuen Code erzeugen": "Create new code",
  "Gilt nur während deiner zugewiesenen Reinigungen (ab Check-out bis zur nächsten Anreise).": "Only valid during your assigned cleanings (from check-out until the next arrival).",
  "Zurzeit keine Reinigung zugewiesen – der Code ist nicht im Schloss.": "No cleaning assigned right now – the code is not in the lock.",
  "Neuen Türcode erzeugen? Der alte gilt dann nicht mehr.": "Create a new door code? The old one will stop working.", "Türcode je Reinigungskraft": "Door code per cleaner",
  "Anschrift (optional)": "Address (optional)", "Adresse": "Address", "Straße": "Street", "PLZ": "Postcode", "Ort": "City", "Land": "Country", "Adresse bearbeiten": "Edit address", "Smoobu hat die Adresse nicht übernommen – bitte direkt in Smoobu ändern.": "Smoobu did not accept the address – please change it in Smoobu directly.", "wegen Reinigung": "for cleaning", "davon": "of which", "Neue Buchung": "New booking", "Neu in": "New in",
  // v1.18.0: Umbuchen
  "Umbuchen": "Rebook", "Umgebucht": "Rebooked", "Prüfen": "Check", "Prüfe …": "Checking …", "Unterkunft": "Property",
  "Zeitraum oder Unterkunft nur bei": "Dates or property can only be changed at", "änderbar": "",
  "Überschneidung mit": "Overlaps with", "Sperre": "Block", "Mindestaufenthalt am Anreisetag": "Minimum stay on arrival day",
  "Neuer Preis": "New price", "bisher": "before", "alter Preis ± Tagespreise der Nächte": "old price ± daily prices of the nights",
  "anteilig nach Nächten": "pro rata by nights", "Preis bleibt": "Price stays", "Preis nicht gespeichert": "Price not saved",
  "Smoobu hat die Änderung nicht übernommen": "Smoobu did not apply the change", "Stand in Smoobu": "in Smoobu",
  "Bitte direkt in Smoobu umbuchen.": "Please rebook directly in Smoobu.", "Portalbuchung": "Portal booking", "Aufenthalt vorbei": "Stay is over",
  "Abreise muss nach der Anreise liegen": "Departure must be after arrival", "Anreise liegt in der Vergangenheit": "Arrival is in the past",
  "Abreise liegt in der Vergangenheit": "Departure is in the past", "Zeitraum ist belegt": "Period is occupied",
  "Smoobu dokumentiert das Umbuchen per Schnittstelle nicht – nach dem Speichern wird bei Smoobu nachgelesen, ob es angekommen ist.": "Smoobu does not document rebooking via its API – after saving, the booking is read back from Smoobu to confirm the change.",
  // v1.18.0: Kalender-Auswahl Anreise/Abreise
  "Zeitraum markieren: Anreise, dann Abreise antippen (ein Tipp = 1 Nacht)": "Select a period: tap arrival, then departure (one tap = 1 night)",
  // v1.18.0: Saisons
  "Saisons": "Seasons", "Frühling": "Spring", "Sommer": "Summer", "Herbst": "Autumn", "Winter": "Winter", "Entfernen": "Remove", "Name": "Name",
  "Hauptsaison": "Peak season", "Nebensaison": "Off-season", "Zwischensaison": "Shoulder season",
  "Mittelsaison": "Mid season", "Automatische Erkennung": "Automatic detection", "Empfohlen": "Recommended", "erklärt": "explains",
  "der Schwankung": "of the variation", "Standard (Jahreszeiten)": "Default (seasons of the year)", "Index": "index",
  "Einstellbar unter Einstellungen → Allgemein & Abruf → Saisons": "Adjustable under Settings → General & fetching → Seasons",
  "Noch keine Erkennung möglich: es braucht mindestens": "No detection yet: it needs at least", "abgeschlossene Jahre mit Buchungen": "completed years with bookings",
  "vorhanden": "available", "Aus den abgeschlossenen Jahren": "From the completed years",
  "RevPAR je Monat im Verhältnis zum Jahres-Ø (Median über die Jahre). Ähnliche, aneinander grenzende Monate bilden eine Saison.": "RevPAR per month relative to the yearly average (median over the years). Similar adjacent months form a season.",
  "Für Statistik und Finanzen: Zeitraum „Saison“ und Gruppierung „Saison“. Jede Saison läuft bis zum Start der nächsten.": "For statistics and finances: period \"Season\" and grouping \"Season\". Each season runs until the next one starts.",
  "Vorschlag übernommen – mit „Speichern“ übernehmen": "Suggestion applied – confirm with \"Save\"",
  // v1.18.0: Modul Deckungsbeitrag
  "Deckungsbeitrag": "Contribution margin", "DB je belegter Nacht": "CM per occupied night", "Variable Kosten": "Variable costs", "variable Kosten": "variable costs",
  "Belegte Nächte": "Occupied nights", "Preis je Nacht (Erlös)": "Price per night (after commission)", "Weniger Nächte": "Fewer nights",
  "Mehr Nächte": "More nights", "Kosten je Nacht": "Costs per night", "jetzt": "now", "Saisonmix, Preise": "season mix, prices",
  "Höhere Preise je Nacht": "Higher prices per night", "Niedrigere Preise je Nacht": "Lower prices per night", "Ausl.": "Occ.", "die geringere Auslastung kostete": "the lower occupancy cost",
  "die höhere Auslastung brachte": "the higher occupancy brought", "sparte aber": "but saved", "verursachte aber": "but caused",
  "Erlös − variable Kosten": "Revenue after commission − variable costs", "Was hat den DB verändert?": "What changed the CM?", "DB je Monat": "CM per month",
  "Linie = Vergleich": "line = comparison", "Keine variablen Kosten hinterlegt – Einstellungen → Kosten": "No variable costs set – Settings → Costs",
  "Erlös − variable Kosten (Reinigung, Wäsche, Heizung, Warmwasser, Wasser, Strom); Fixkosten nicht enthalten": "Revenue after commission − variable costs (cleaning, laundry, heating, hot water, water, power); fixed costs not included",
  "Fixkosten (Grundsteuer, Versicherung, Internet …) sind nicht enthalten. Variable Kosten aus Einstellungen → Kosten; Heizung/Warmwasser nach Gradtagszahlen je Monat verteilt.": "Fixed costs (property tax, insurance, internet …) are not included. Variable costs from Settings → Costs; heating/hot water distributed by monthly degree days.",
  // v1.18.0: Baukasten – Bearbeiten, Vorschau, Vorlagen
  "Bearbeiten": "Edit", "Modul bearbeiten": "Edit module", "Änderungen speichern": "Save changes", "Als neues Modul": "As new module",
  "mit dem aktuellen Zeitraum und Filter": "with the current period and filter", "Vorlagen": "Templates",
  "zum Einfügen – danach frei anpassbar": "to insert – adjust freely afterwards", "Modul geändert": "Module changed", "Modul gespeichert": "Module saved",
  "Umsatz je Monat nach Kanal": "Revenue per month by channel", "Welcher Kanal trägt in welchem Monat den Umsatz?": "Which channel carries revenue in which month?",
  "Auslastung nach Wochentag": "Occupancy by weekday", "Welche Nächte bleiben am häufigsten leer?": "Which nights stay empty most often?",
  "Preis je Nacht nach Saison und Kanal": "Price per night by season and channel", "Wo ist der Preis je Nacht je Saison am höchsten?": "Where is the price per night highest per season?",
  "Erlös je Nacht nach Aufenthaltsdauer": "Revenue after commission per night by length of stay", "Bringen kurze Aufenthalte mehr je Nacht?": "Do short stays earn more per night?",
  "Vorlauf nach Kanal": "Lead time by channel", "Wie früh buchen Gäste je Kanal (Median)?": "How early do guests book per channel (median)?",
  "Stammgäste und Neukunden": "Returning and new guests", "Erlös je Nacht von Stammgästen im Vergleich": "Revenue after commission per night of returning guests compared",
  "Stornoquote je Kanal": "Cancellation rate by channel", "Welcher Kanal storniert am häufigsten?": "Which channel cancels most often?",
  "Gäste mit Hund je Saison": "Guests with dogs by season", "Wann kommen die meisten Hunde?": "When do most dogs come?",
  "Aufenthaltsdauer im Jahresverlauf": "Length of stay over the year", "Median der Nächte je Anreisemonat": "Median nights per arrival month",
  "Gästesprachen": "Guest languages", "Buchungen nach Sprache des Gastes": "Bookings by guest language",
  "Personen je Buchung nach Saison": "Guests per booking by season", "Familien im Sommer, Paare im Winter?": "Families in summer, couples in winter?",
  "Deckungsbeitrag je Monat": "Contribution margin per month", "Erlös minus variable Kosten je Monat": "Revenue after commission minus variable costs per month",
  "Buchungswert": "Booking value", "Ø Buchungswert (Umsatz) als große Zahl": "Ø booking value (revenue) as a big number",
  // v1.18.0: frühere Aufenthalte des Gastes
  "Stammgast": "Returning guest", "Schon": "Already", "bei uns": "with us", "zuletzt": "last", "Nein – erster Aufenthalt": "No – first stay",
  // v1.18.0: Abweichungs-Indikatoren in der Saison-Matrix
  "ggü.": "vs.", "Ø aller Monate": "Ø of all months", "Ø Jahr": "Ø year", "unter": "below", "grau = noch offen": "grey = still open",
  "ggü. Ø des Monats, Spalte Ø ggü. Ø aller Monate, Jahr ggü. Ø Jahr": "vs. Ø of the month, column Ø vs. Ø of all months, year vs. Ø year",
  "abgeschlossenen Jahren": "completed years", "aus": "from",
  // v1.18.0b7: Ehrentafel
  "Ehrentafel": "Hall of fame",
  "Nur zum Spaß – keine Gästebewertung": "Just for fun – not a guest rating",
  "Die Goldene Fußmatte": "The Golden Doormat",
  "Die Rostige Klobürste": "The Rusty Toilet Brush",
  "Gäste, die man gern wieder sieht": "Guests you'd love to see again",
  "Wanderpokal für besonderen Einsatz": "Challenge trophy for special effort",
    "je Nacht": "per night",
  "Abzug": "deducted",
  "Ruhe": "Calm",
  "Pünktlichkeit": "Punctuality",
  "Extra-Stunden": "Extra hours",
  "Billigpreis": "Bargain price",
  "Gesprächigkeit": "Chattiness",
  "Kurzaufenthalt": "Short stay",
  "Portal-Abzug": "Portal deduction",
  "Zahlt": "Pays",
  "Respekt": "respect",
  "Schweigsam wie ein Mönch: 0 Anliegen": "Silent as a monk: 0 requests",
  "Pflegeleicht": "Low-maintenance",
  "Pünktlich wie ein Schweizer Uhrwerk": "Punctual like Swiss clockwork",
  "Fast pünktlich": "Almost on time",
  "Plant voraus": "Plans ahead",
  "Tage vorher gebucht": "days in advance",
  "Frühaufsteher und Langschläfer": "Early bird and late riser",
  "Frühaufsteher": "Early bird",
  "Langschläfer": "Late riser",
  "Check-in": "Check-in",
  "Check-out": "Check-out",
  "Schnäppchenjäger": "Bargain hunter",
  "Brieffreund": "Pen pal",
  "Eine Nacht, volle Reinigung": "One night, full cleaning",
  "Kurz und schmutzig": "Short and messy",
  "Das Portal isst mit": "The portal eats along",
  "weg": "gone",
  "Stammgast – gehört fast zur Familie": "Regular – practically family",
  "Punkte": "Points",
  "inkl. Stammgast-Bonus": "incl. regular bonus",
  "keine Daten (neutral)": "no data (neutral)",
  "Pkt.": "pts",
  "Keine abgeschlossenen Aufenthalte im Zeitraum": "No completed stays in this period",
  "Gewertet": "Rated",
  "Aufenthalte mit Abreise im Zeitraum": "stays departing in the period",
  "Uhrzeit bekannt": "time known",
  "Nachrichten geladen": "messages loaded",
  "Standard": "Default",
  "Zu wenig Gäste für eine faire Wertung": "Too few guests for a fair ranking",
  "Zeitraum vergrößern": "widen the period",
  "Stand": "as of", "Endstand": "Final", "Endstand Vergleichszeitraum": "Final value of comparison period",
  "Pfeil und Farbe vergleichen mit dem Stand am Stichtag, nicht mit dem Endstand.": "Arrow and colour compare with the status on the reference day, not with the final value.",
  // v1.19.0b12 (Review 21.11.2026): fehlende englische Texte ergänzt
  "(inkl. Name, Adresse, Zählernummern). Gespeichert wird sie nur lokal in Home Assistant.": "(incl. name, address, meter numbers). It is only stored locally in Home Assistant.", "12 Werte zwischen 0 und 100": "12 values between 0 and 100",
  "2 bis 6 Saisons": "2 to 6 seasons", "Ab": "From",
  "Ab hier zählt der Verbrauch zur Buchung, wenn kein Vorheizstart bekannt ist.": "From here on, consumption counts towards the booking if no preheat start is known.", "Ab wann eine Buchung zählt und wohin der Verbrauch ohne Gast geht.": "From when a booking counts and where consumption without a guest goes.",
  "Abfrageintervall": "Polling interval", "Abgeben": "Hand back",
  "Abgehakt": "Ticked off", "Abgehakt nach": "Ticked off after",
  "Abgehakte Reinigungen im Reinigungsboard mit Abreise im Zeitraum": "Cleanings ticked off on the cleaning board with departure in the period", "Abreise und Anreise am selben Tag – enges Zeitfenster": "Departure and arrival on the same day – tight time window",
  "Abreisen": "Departures", "Abreisende Gäste mit Hund – meist mehr Aufwand": "Departing guests with a dog – usually more work",
  "Abruf": "Polling", "Abruf läuft …": "Fetching …",
  "Admin": "Admin", "Admins dürfen immer alles und vergeben die Rollen.": "Admins may always do everything and assign the roles.",
  "Alle offenen": "All open", "Alle übrigen Portale": "All other portals",
  "An die zugewiesene Person: bei Zuweisung/Abgabe und am Vorabend. Hält die Ruhezeit ein.": "To the assigned person: on assignment/hand-back and the evening before. Respects quiet hours.", "An: die geschätzten Warmwasserkosten entfallen bei gemessenen Buchungen.": "On: the estimated hot water costs are dropped for measured bookings.",
  "Analyse-Werkbank: Kennzahlen mit Vergleich, Buchungstempo mit Prognose, Saison-Matrix": "Analysis workbench: KPIs with comparison, booking pace with forecast, season matrix", "Andere Entität…": "Other entity…",
  "Anordnen": "Arrange", "Anreise − Änderungsdatum (Smoobu liefert kein Stornodatum, Näherung)": "Arrival − change date (Smoobu provides no cancellation date, approximation)",
  "Anreisen": "Arrivals", "Ansicht": "View",
  "Anteil Nächte": "Share of nights", "Anteil der Zeile": "Share of row",
  "Antwort unter 1 h": "Reply within 1 h", "Antworten nur mit dem Recht „Antworten“": "Replying only with the \"Reply\" permission",
  "Antwortzeit (Median)": "Response time (median)", "Antwortzeit auf Gästenachrichten": "Response time to guest messages",
  "Antwortzeit auf Gästenachrichten, Buchungen mit Anreise im Zeitraum": "Response time to guest messages, bookings with arrival in the period", "Aufenthalt": "Stay",
  "Aufenthalt (Nächte)": "Stay (nights)", "Aufenthalte": "Stays",
  "Aufenthaltsjahr": "Year of stay", "Aufenthaltsjahres": "year of stay",
  "Aufteilung": "Split", "Ausblenden": "Hide",
  "Ausfall": "Loss", "Ausgeblendet": "Hidden",
  "Ausgeschaltete Module verschwinden aus Dashboard, Einstellungen und Pushes. Gespeicherte Daten bleiben erhalten.": "Modules switched off disappear from the dashboard, settings and pushes. Stored data is kept.", "Ausgewertet": "Analysed",
  "Ausgewertet – bitte Vorschlag prüfen": "Analysed – please check the proposal", "Ausgewählte übernehmen": "Apply selected",
  "Auslastung auf Vergleichsniveau": "Occupancy at comparison level", "Auslastung je Wochentag": "Occupancy by weekday",
  "Auswertungen": "Reports", "Auto": "Auto",
  "Automatisch": "Automatic", "Automatische Antwortvorschläge": "Automatic reply suggestions",
  "Basis": "Base", "Belegung mit Preisen und Mindestaufenthalt; sperren und Preise setzen": "Occupancy with prices and minimum stay; block dates and set prices",
  "Belegung nach Wochentag": "Occupancy by weekday", "Benachrichtigungen, KI-Assistent, Provisionen und Abruf direkt im Dashboard ändern": "Change notifications, AI assistant, commissions and polling directly in the dashboard",
  "Benutzer dieser Rollen sehen in Home Assistant nur Smoobu: keine Seitenleiste, keine Menüs, andere Seiten leiten auf die Startseite um. Eingestellt hier – kein Eingriff am Handy nötig. Admins sind nie betroffen.": "Users of these roles only see Smoobu in Home Assistant: no sidebar, no menus, other pages redirect to the start page. Set here – no access to the phone needed. Admins are never affected.", "Bewertung & Empfehlung, Preis- und Last-Minute-Aufgaben, Aufschläge, Genius und Last-Minute-Einstellungen (Reiter Preise & Kanäle). Preise im Kalender setzen bleibt möglich.": "Rating & recommendation, price and last-minute tasks, markups, Genius and last-minute settings. Setting prices in the calendar stays possible.",
  "Bis": "To", "Bitte Preis oder Preis-Entität angeben": "Please enter a price or a price entity",
  "Bitte eine Datei wählen": "Please choose a file", "Bitte eine KI wählen oder „KI erlauben“ ausschalten": "Please choose an AI or switch off \"Allow AI\"",
  "Bitte einen Stromzähler wählen oder „Konstant“": "Please choose an energy meter or \"Constant\"", "Bitte einen Zähler wählen oder „Konstant“": "Please choose a meter or \"Constant\"",
  "Booking.com-Buchungen der letzten 24 Monate waren Genius-Gäste": "Booking.com bookings of the last 24 months were Genius guests", "Umsatz der stornierten Buchungen": "Revenue of cancelled bookings",
  "Buchungen dieser Kanäle zählen nicht als offene Zahlung.": "Bookings of these channels do not count as open payments.", "Buchungen im Filter (inkl. Stornos)": "Bookings in the filter (incl. cancellations)",
  "Buchungen mit Anreise im Zeitraum": "Bookings with arrival in the period", "Buchungen mit Nachrichten-Verlauf": "Bookings with message history",
  "Buchungen mit Provision von Smoobu": "Bookings with commission from Smoobu", "Buchungsfenster & Aufenthalt": "Booking window & stay",
  "Buchungsliste mit Suche, Filtern, Summen und CSV-Export": "Booking list with search, filters, totals and CSV export", "Buchungsstand Ende": "Bookings on hand at end",
  "Buchungstempo, Verlauf und Saison-Matrix:": "Booking pace, history and season matrix:", "Buchungszeitpunkt": "Booking time",
  "CSV exportieren": "Export CSV", "Code": "Code",
  "Code-Platz": "Code slot", "Code-Platz 1–250, „von“ ≤ „bis“": "Code slot 1–250, \"from\" ≤ \"to\"",
  "Custom": "Custom", "Danach gesperrt ab": "Then blocked from",
  "Danach keine Anreise geplant": "No arrival planned afterwards", "Das ist die Standardrolle – bitte zuerst eine andere Standardrolle wählen.": "This is the default role – please choose another default role first.",
  "Dashboard": "Dashboard", "Dashboard-Pfad für „Bearbeiten“": "Dashboard path for \"Edit\"",
  "Datei": "File", "Datei größer als 15 MB": "File larger than 15 MB",
  "Datei und Auswertung löschen?": "Delete file and analysis?", "Daten abrufen seit": "Fetch data since",
  "Datenschutz-Stufe": "Privacy level", "Datentabelle": "Data table",
  "Deckungsbeitrag je verfügbarer Nacht": "Contribution margin per available night", "Den Rabatt selbst (10/15/20 %) liefert Booking.com nicht – bitte im Extranet unter Genius nachsehen.": "Booking.com does not provide the discount itself (10/15/20 %) – please check the extranet under Genius.",
  "Details für nächste Buchungen": "Details for upcoming bookings", "Die Datei geht vollständig an": "The file is sent in full to",
  "Diese Kombinationen sind erlaubt, im Dashboard aber kaum nutzbar:": "These combinations are allowed but hardly usable in the dashboard:", "Direktkanäle": "Direct channels",
  "Du": "You", "Eigene Rolle": "Custom role",
  "Eigene Zeile „Türcode: … (gültig …)“; der Rest der Notiz bleibt.": "Own line \"Door code: … (valid …)\"; the rest of the note stays.", "Eigenes Modul": "Custom module",
  "Eigenes Modul löschen?": "Delete custom module?", "Einblenden": "Show",
  "Einzelne Nächte zwischen zwei Gästen bucht kaum jemand zum vollen Preis.": "Hardly anyone books single nights between two guests at the full price.", "Endstand bzw. Buchungsstand – für eine Prognose fehlen Vorjahre": "Final value or bookings on hand – previous years are missing for a forecast",
  "Entgangen (vergangen)": "Lost (past)", "Enthalten in „Gästedaten und Buchungen sehen“": "Included in \"View guest data and bookings\"",
  "Entität suchen + Enter": "Search entity + Enter", 
  "Erinnerung am Vorabend": "Reminder the evening before", "Erwartete Nachbuchung": "Expected late bookings",
  "Fertig": "Done", "Fester Code der Wohnung, änderbar in den Einstellungen": "Fixed code of the apartment, changeable in the settings",
  "Fixkosten": "Fixed costs", "Fokus-Modus": "Focus mode",
  "Freie Nächte bis 31.12.": "Free nights until 31 Dec", "Freie Nächte zwischen zwei Belegungen (bis 14 Nächte), Sperrzeiten zählen als belegt": "Free nights between two stays (up to 14 nights), blocked dates count as occupied",
  "Fundstelle": "Source", "Für Benutzer ohne eigene Rolle (bisheriges Verhalten: Betrieb).": "For users without their own role (previous behaviour: Operations).",
  "Für dich": "For you", "Für diesen Zeitraum liegen keine Buchungen vor.": "There are no bookings for this period.",
  "Für mich": "For me", "Gebucht (Stand heute)": "Booked (as of today)",
  "Gebucht im": "Booked in", "Gebuchte Reinigungszeit (sonst Standard) × Stundenlohn der Person (Einstellungen → Reinigung & Zugang)": "Booked cleaning time (otherwise default) × hourly wage of the person (Settings → Cleaning & access)",
  "Gelöschte Rolle ist noch Standardrolle": "Deleted role is still the default role", "Gemessen": "Measured",
  "Genius-Check: keine Booking.com-Buchungen in den letzten 24 Monaten.": "Genius check: no Booking.com bookings in the last 24 months.", "Genius-Gäste zahlen weniger als den Kanalpreis.": "Genius guests pay less than the channel price.",
  "Gerätename in Zigbee2MQTT": "Device name in Zigbee2MQTT", "Gespeichert, Auswertung fehlgeschlagen": "Saved, analysis failed",
  "Gilt für die Smoobu-Seiten und -Aktionen. Normale HA-Entitäten kann HA nicht je Benutzer sperren.": "Applies to the Smoobu pages and actions. HA cannot restrict normal HA entities per user.", "Gilt nur für Buchungen, zu denen Smoobu keine Provision liefert.": "Only applies to bookings for which Smoobu provides no commission.",
  "Gruppierung": "Grouping", "Gäste Ø": "Guests avg.",
  "Gästenachricht": "Guest message", "Gästenächte": "Guest nights",
  "Gültig": "Valid", "Gültig ab": "Valid from",
  "Gültig bis": "Valid until", "HA-Admin: immer alle Rechte": "HA admin: always all permissions",
  "Herleitung": "Derivation", "Heute keine An- oder Abreise.": "No arrival or departure today.",
  "Hinweise der KI": "Notes from the AI", "Hochgeladen": "Uploaded",
  "Hochladen & auswerten": "Upload & analyse", "Häkchen setzen und speichern. Gilt sofort für alle Benutzer mit dieser Rolle.": "Tick and save. Applies immediately to all users with this role.",
  "Hälfte gebucht bis": "Half booked by", "Höchstens 10 eigene Rollen": "At most 10 custom roles",
  "Höchstens 4 Buchstaben/Ziffern, eindeutig über alle Konten.": "At most 4 letters/digits, unique across all accounts.", "Höchster Rabatt": "Maximum discount",
  "Ignorieren": "Ignore", "Im": "In",
  "Im Sommer deckt die Solarthermie – gleiche Verteilung wie die Heizung.": "In summer the solar thermal system covers it – same distribution as heating.", "In Smoobu-Notiz schreiben": "Write to Smoobu note",
  "In welchem Monat wird für welchen Monat gebucht?": "In which month is which month booked?", "Jahre Historie": "Years of history",
  "Jahreskosten aus der Nebenkostenabrechnung. Verteilung nach Gradtagszahlen, skaliert auf die Gästenächte des Abrechnungsjahres.": "Annual costs from the utility bill. Distributed by heating degree days, scaled to the guest nights of the billing year.", "Je Buchung gemessen: Vorheizstart bis Check-out. Ohne Messwert (vor Zählerstart, künftige Buchungen) gelten die konstanten Werte oben.": "Measured per booking: preheat start to check-out. Without a measured value (before the meter started, future bookings) the constant values above apply.",
  "Je Buchung gemessen: Vorheizstart bis Check-out. Ohne Messwert gelten die konstanten Werte oben.": "Measured per booking: preheat start to check-out. Without a measured value the constant values above apply.", "Je Monat": "Per month",
  "Je Person": "Per person", "Je Reinigung im Board oder in den Buchungsdetails änderbar.": "Changeable per cleaning on the board or in the booking details.",
  "Je Wohnung": "Per apartment", "Jede Saison braucht einen Namen": "Every season needs a name",
  "KI erlauben": "Allow AI", "KI ist aus oder nicht gewählt (Reiter KI-Assistent) – Upload möglich, Auswertung nicht.": "AI is off or not chosen (AI assistant tab) – upload possible, analysis not.",
  "KI liest … (bis 2 min)": "AI is reading … (up to 2 min)", "KI-Antwortvorschlag": "AI reply suggestion",
  "KI-Assistent: Wissensdatenbank, Lernbeispiele, Vorschläge": "AI assistant: knowledge base, learning examples, suggestions", "KI-Entität": "AI entity",
  "Kanal-Wirtschaftlichkeit": "Channel profitability", "Kanalpreise am Basispreis-Tag bei": "Channel prices on the base-price day at",
  "Kein Empfänger gewählt – es kommt kein Push.": "No recipient chosen – no push will be sent.", "Kein Handy mit HA-App gefunden (notify.mobile_app_…).": "No phone with the HA app found (notify.mobile_app_…).",
  "Keine Buchungen": "No bookings", "Keine Gastnachrichten im Zeitraum": "No guest messages in the period",
  "Keine Lücken im Zeitraum": "No gaps in the period", "Keine Reinigungen.": "No cleanings.",
  "Keine Spanne – zu wenige Vorjahre": "No range – too few previous years", "Keine Stundenwerte für": "No hourly values for",
  "Keine auffälligen Vorausbuchungen (≥ 2 Monate voraus, mindestens 12 % eines Buchungsmonats).": "No notable advance bookings (≥ 2 months ahead, at least 12 % of a booking month).", "Keine kommende Lücke unter dem Mindestaufenthalt.": "No upcoming gap below the minimum stay.",
  "Keine trivialen Codes (1234, 1111, 1212 …), keine Doppelten bei überschneidender Gültigkeit.": "No trivial codes (1234, 1111, 1212 …), no duplicates with overlapping validity.", "Kennzahl": "KPI",
  "Kennzahl oben anklicken zum Wechseln": "Click a KPI above to switch", "Kennzahlen": "KPIs",
  "Kommagetrennt, werden nie ersetzt (z. B. eure Signatur). Standard: Wörter aus dem Kontonamen.": "Comma-separated, never replaced (e.g. your signature). Default: words from the account name.", "Kommende Lücken × aktueller Tagespreis": "Upcoming gaps × current daily price",
  "Konstant: Strom je Nacht × Mischpreis aus den festen Werten oben.": "Constant: power per night × blended price from the fixed values above.", "Kontext & Links": "Context & links",
  "Kontext-Entitäten": "Context entities", "Kopieren": "Copy",
  "Kopiert": "Copied", "Kosten je Aufenthalt = Reinigungszeit × Stundenlohn der Person (sonst Standard). Fließt in den Deckungsbeitrag.": "Cost per stay = cleaning time × hourly wage of the person (otherwise default). Included in the contribution margin.",
  "Kürzel schon vergeben": "Code already taken", "Last-Minute-Fenster": "Last-minute window",
  "Leer = Standard": "Empty = default", "Leer = Standard. Gilt für Reinigungen, die die Person laut Reinigungsboard erledigt hat oder die ihr zugewiesen sind.": "Empty = default. Applies to cleanings the person completed according to the cleaning board or that are assigned to them.",
  "Leeren": "Clear", "Leerstand": "Vacancy",
  "Letzte Lücken": "Recent gaps", "Letzte Reinigungen": "Recent cleanings",
  "Löschen?": "Delete?", "Lücke kürzer als der Mindestaufenthalt am ersten freien Tag (nur wo der Mindestaufenthalt bekannt ist)": "Gap shorter than the minimum stay on the first free day (only where the minimum stay is known)",
  "Lücken, die der Mindestaufenthalt sperrt – zur festen Uhrzeit.": "Gaps blocked by the minimum stay – at a fixed time.", "Lückenlänge (Nächte)": "Gap length (nights)",
  "Median der Nachbuchung aus": "Median of late bookings from", "Median je Kanal": "Median per channel",
  "Median vor Anreise": "Median before arrival", "Median: Zeit vom Check-out bis zum Abhaken": "Median: time from check-out to ticking off",
  "Messung (alle Zähler)": "Measurement (all meters)", "Messung erscheint nach dem Speichern.": "Measurement appears after saving.",
  "Mindestaufenthalt ab": "Minimum stay from", "Mit Hund": "With dog",
  "Modul": "Module", "Modul „Kosten“ ist aus (Reiter Allgemein & Abruf → Module).": "Module \"Costs\" is off (General & polling tab → Modules).",
  "Modul „Reinigung“ ist aus (Reiter Allgemein & Abruf → Module): kein Reinigungsboard, keine Pushes; Kosten nach Standard.": "Module \"Cleaning\" is off (General & polling tab → Modules): no cleaning board, no pushes; costs by default.", "Module": "Modules",
  "Monat unvollständig": "Month incomplete", "Monate voraus": "Months ahead",
  "Monate × Jahre seit": "Months × years since", "Nachrichten der Gäste lesen und beantworten": "Read and answer guest messages",
  "Nachrichten werden im Hintergrund gedrosselt nachgeladen (einmalig ab 2020, danach stündlich neue)": "Messages are loaded throttled in the background (once from 2020, then new ones hourly)", "Nacht von … auf …, je Kalenderwoche": "Night from … to …, per calendar week",
  "Name 1–30 Zeichen": "Name 1–30 characters", "Nebenkostenabrechnung auswerten (KI)": "Analyse utility bill (AI)",
  "Erlös und Provision/Gebühren (schraffiert) je Kanal": "Revenue after commission and commission/fees (hatched) per channel", "Erlös-RevPAR": "RevPAR after commission",
  "Netzanteil": "Grid share", "Netzanteil stündlich messen": "Measure grid share hourly", "Energie-Dashboard": "Energy dashboard", "Monatswerte": "Monthly values", "Jahreswert": "Annual value",
  "Monatswerte (Rückfall)": "Monthly values (fallback)", "Netzanteil im Jahr": "Grid share for the year", "Netzbezug-Sensor": "Grid import sensor",
  "Gelten vor dem ersten Messwert und für künftige Buchungen.": "Used before the first measured value and for future bookings.",
  "Wirkt nur bei Stromkosten „Aus Zähler“ – bei „Konstant“ gelten die Monatswerte.": "Only applies with power costs “From meter” – with “Constant” the monthly values apply.",
  "Netzbezug-Sensor der Wohnung (kWh) ÷ Stromzähler, je Stunde – z. B. ein Sensor, der den Verbrauch der Wohnung zeitgleich nach Autarkie auf Netz und PV aufteilt.": "Grid import sensor of the apartment (kWh) ÷ power meter, per hour – e.g. a sensor that splits the apartment's consumption into grid and PV by self-sufficiency at the same time.",
  "Netzbezug ÷ Hausverbrauch je Stunde aus dem Energie-Dashboard (ganzes Haus).": "Grid import ÷ house consumption per hour from the energy dashboard (whole house).",
  "12 feste Werte: Netzbezug ÷ Hausverbrauch je Monat.": "12 fixed values: grid import ÷ house consumption per month.",
  "Ein fester Wert für alle Monate des Jahres.": "One fixed value for all months of the year.",
  "Energie-Sensor (kWh) mit dem Netzanteil des Verbrauchs dieser Wohnung.": "Energy sensor (kWh) with the grid part of this apartment's consumption.",
  "Netzbezug ÷ Hausverbrauch je Stunde aus dem Energie-Dashboard. Aus: feste Monatswerte oben.": "Grid import ÷ house consumption per hour from the energy dashboard. Off: fixed monthly values above.", "Netzbezug ÷ Hausverbrauch, z. B. aus dem Energie-Dashboard.": "Grid import ÷ house consumption, e.g. from the energy dashboard.",
  "Neu auswerten": "Analyse again", "Neu erzeugen": "Renew",
  "Neue Buchung": "New booking", "Neue Nachricht eines Gastes. Mit KI-Vorschlag kommt stattdessen der Vorschlag.": "New guest message. With an AI suggestion, the suggestion is sent instead.",
  "Neue Rolle": "New role", "Neuer Türcode erzeugt": "New door code created",
  "Neukunde": "New guest", "Nicht abgehakt": "Not ticked off",
  "Nicht buchbare Lücken": "Unbookable gaps", "Nicht zugewiesen": "Not assigned",
  "Nichts ausgewählt": "Nothing selected", "Noch keine Nachrichten ausgewertet – der Abruf startet etwa 10 Minuten nach dem Start von Home Assistant.": "No messages analysed yet – fetching starts about 10 minutes after Home Assistant starts.",
  "Noch keine abgehakten Reinigungen im Zeitraum – die Auswertung beginnt mit dem Reinigungsboard (Seite Reinigung).": "No ticked-off cleanings in the period yet – the report starts with the cleaning board (Cleaning page).", "Noch keine erledigten Reinigungen.": "No completed cleanings yet.",
  "Noch nicht abgehakt": "Not ticked off yet", "Noch niemand mit Recht „Reinigung übernehmen und abhaken“ (Reiter Benutzer & Rechte).": "Nobody has the permission \"Take over and tick off cleaning\" yet (Users & permissions tab).",
  "Nur": "Only", "Nur Admins können das ändern": "Only admins can change this",
  "Nur Buchstaben und Ziffern": "Letters and digits only", "Nur Smoobu": "Smoobu only",
  "Nächste": "Next", "Nächste Anreise": "Next arrival",
  "Nächte so nicht buchbar": "Nights not bookable like this", "Nächte stornierter Buchungen, die später von einer anderen Buchung belegt sind": "Nights of cancelled bookings later taken by another booking",
  "Nächte: je Nacht im jeweiligen Monat": "Nights: per night in the respective month", "Offen (kommend)": "Open (upcoming)",
  "Offene Zahlung einige Tage vor Anreise (ohne Kanäle mit Zahlung über das Portal).": "Open payment a few days before arrival (without channels paid via the portal).", "PDF oder Foto hochladen – die KI liest Heizung, Warmwasser, Wasser und Strom; du prüfst und übernimmst.": "Upload a PDF or photo – the AI reads heating, hot water, water and power; you check and apply.",
  "Personen je Reinigung (abgereiste Gäste)": "Persons per cleaning (departed guests)", "Platz": "Slot",
  "Preis aus Entität": "Price from entity", "Preis je Nacht": "Price per night",
  "Preis je Nacht auf Vergleichsniveau": "Price per night at comparison level", "Preisänderung": "Price change",
  "Probelauf mit den gespeicherten Einstellungen – nichts wurde gesendet.": "Dry run with the saved settings – nothing was sent.", "Prognose-Spanne": "Forecast range",
  "Provision je Kanal": "Commission per channel", "Quelle": "Source",
  "Reinigung & Zugang": "Cleaning & access", "Reinigung je Aufenthalt": "Cleaning per stay",
  "Reinigung nicht zugewiesen": "Cleaning not assigned", "Reinigungen": "Cleanings",
  "Reinigungsboard, Reinigung in den Buchungsdetails, Reinigungs-Pushes und -Aufgaben, Statistik-Modul. Aus: Reinigungskosten nach Standardlohn.": "Cleaning board, cleaning in the booking details, cleaning pushes and tasks, statistics module. Off: cleaning costs at the default wage.", "Reinigungsboard: Reinigungen je Abreise zuweisen, übernehmen und abhaken": "Cleaning board: assign, take over and tick off cleanings per departure",
  "Reinigungskosten": "Cleaning costs", "Reinigungszeit (Standard)": "Cleaning time (default)",
  "Reinigungszeit (leer = Standard)": "Cleaning time (empty = default)", "Reinigungszeit gespeichert": "Cleaning time saved",
  "Reinigungstag gespeichert": "Cleaning day saved",
  "Arbeitszeiten": "Working hours", "Meine Zeiten": "My hours", "Arbeitszeiten und Abwesenheiten": "Working hours and absences",
  "Arbeitszeiten gespeichert": "Working hours saved", "Abwesenheiten": "Absences", "Abwesenheit": "Absence", "Keine": "None",
  "immer verfügbar": "always available", "alle Tage": "all days",
  "Keine Tage angehakt = immer verfügbar. Offene Reinigungen werden nur angeboten, wenn genug Zeit zwischen Check-out und Check-in ins Zeitfenster fällt.": "No days ticked = always available. Open cleanings are only offered if enough time between check-out and check-in falls into the time window.",
  "Uhrzeit ungültig (von vor bis, HH:MM)": "Invalid time (from before to, HH:MM)", "Abwesenheit: Datum ungültig oder bis vor von": "Absence: invalid date or end before start",
  "Offene Reinigungen anbieten": "Offer open cleanings", "Zeitfenster": "Time window",
  "Push mit Button „Übernehmen“ an alle Reinigungskräfte mit Handy (ohne Admins), sobald eine Reinigung im Zeitfenster niemandem zugewiesen ist – einmal je Reinigung, 3 Tage vorher noch einmal. Wer übernimmt, wird allen mit „Reinigung zuweisen“ gemeldet.": "Push with a \"Take over\" button to all cleaners with a phone (no admins) as soon as a cleaning in the time window is unassigned – once per cleaning, again 3 days before. Whoever takes it is reported to everyone with \"Assign cleaning\".",
  "Sperre oder Buchung eintragen": "Add block or booking", "🔒 Sperre": "🔒 Block", "🛏 Buchung": "🛏 Booking", "Neue Direktbuchung": "New direct booking",
  "Zeitraum sperren": "Block dates", "Titel (optional)": "Title (optional)", "z. B. Eigennutzung, Renovierung": "e.g. own use, renovation",
  "Notiz (optional)": "Note (optional)", "Vorname": "First name", "Nachname": "Last name", "Telefon": "Phone", "Erwachsene": "Adults", "Kinder": "Children",
  "Ankunftszeit (optional)": "Arrival time (optional)", "Beginn (Uhrzeit, optional)": "Start (time, optional)", "Ende (Uhrzeit, optional)": "End (time, optional)", "Sprache": "Language", "Mit Hund": "With dog", "Kanal": "Channel", "Gesamtpreis": "Total price",
  "Anzahlung (optional)": "Deposit (optional)", "Komplett bezahlt": "Fully paid", "Anzahlung bezahlt": "Deposit paid",
  "Ob Smoobu dem Gast eine Buchungsbestätigung schickt, hängt von deiner Smoobu-Einstellung für Direktbuchungen ab.": "Whether Smoobu sends the guest a booking confirmation depends on your Smoobu settings for direct bookings.",
  "Buchung anlegen": "Create booking", "Abreise muss nach der Anreise liegen": "Departure must be after arrival", "Anreise liegt in der Vergangenheit": "Arrival is in the past",
  "Höchstens 365 Nächte": "At most 365 nights", "Zeitraum ist schon belegt": "Dates are already taken", "Frei": "Available", "Preisvorschlag": "Suggested price",
  "Buchungstool": "booking tool", "Tagespreise": "daily rates", "Bitte einen Namen eintragen": "Please enter a name", "Bekannte Gäste": "Known guests", "weitere": "more", "Preisberechnung": "Price calculation", "Positionen änderbar": "items can be edited", "Nächte (Tagespreise)": "Nights (daily rates)", "Endreinigung (Smoobu)": "Final cleaning (Smoobu)", "Aufpreis ab 2. Person": "Extra charge from 2nd guest", "Person × Nacht": "guest × night", "geschätzt": "estimated", "Smoobu hat die Personenzahl abgelehnt – Aufpreis aus dem Preis für 2 Personen hochgerechnet, bitte prüfen.": "Smoobu rejected the number of guests – extra charge extrapolated from the price for 2 guests, please check.", "Aufenthalt (Smoobu)": "Stay (Smoobu)", "Hund × Nacht": "dog × night", "Vorschlag neu berechnen": "Recalculate suggestion", "Gesamtpreis von Hand geändert": "Total changed by hand", "übernimmt die Summe": "uses the total", "Smoobu hat die Personenzahl abgelehnt – Personen-Aufpreis fehlt, bitte prüfen.": "Smoobu rejected the number of guests – extra-guest charge missing, please check.", "Zusatzoptionen Direktbuchung": "Extras for direct bookings", "Kommen beim Anlegen einer Direktbuchung über „＋“ zum Smoobu-Preis dazu (Nächte, Personen und Endreinigung rechnet Smoobu). Hunde-Optionen gelten nach der Hundeanzahl, alle anderen werden in der Maske angehakt.": "Added to the Smoobu price when creating a direct booking via \"＋\" (Smoobu calculates nights, guests and final cleaning). Dog extras follow the number of dogs, all others are ticked in the form.", "Abrechnung": "Charged", "Höchstens": "At most", "je Hund": "per dog", "je Hund und Nacht": "per dog and night", "0 = unbegrenzt": "0 = unlimited", "Keine Zusatzoptionen.": "No extras.", "Zusatzoption": "Extra", "Sonderreinigung Hund": "Extra cleaning dog", "z. B. Sonderreinigung Hund": "e.g. extra cleaning dog", "Aufenthalt": "stay", "Aufenthalte": "stays", "zuletzt": "last", "storniert": "cancelled", "Portal-Adresse": "portal relay address", "Übernimmt Name, Kontakt, Anschrift, Sprache, Personen, Ankunftszeit und Hund": "Fills in name, contact, address, language, guests, arrival time and dog", "Direktbuchung für": "Direct booking for",
  "in Smoobu anlegen?": "create in Smoobu?", "Zeitraum gesperrt": "Dates blocked", "Buchung angelegt": "Booking created",
  "Was der Haken „bezahlt“ je Kanalgruppe bedeutet – beschriftet Buttons und „Wartet auf dich“.": "What the \"paid\" tick means per channel group – labels buttons and \"Waiting for you\".",
  "Lexware Office": "Lexware Office", "API-Key fehlt": "API key missing",
  "Ein- und ausschalten unter Allgemein & Abruf → Module. Ohne API-Key bzw. Testmodus bleibt das Modul inaktiv.": "Switch on and off under General & sync → Modules. Without API key or test mode the module stays inactive.",
  "Rechnungsentwürfe, Zahlungsstand und Hinweise in „Wartet auf dich“ (ab Tarif XL). An: Reiter „Lexware (Beta)“ erscheint – dort API-Key oder Testmodus eintragen.": "Draft invoices, payment status and hints in \"Waiting for you\" (plan XL and up). On: the tab \"Lexware (beta)\" appears – enter API key or test mode there.",
  "nur vor dem Stichtag": "only before the cut-off date", "Ältere ausblenden": "Hide older", "Ältere zeigen": "Show older",
  "Keine Preisbestandteile in Direktbuchungen ab dem Stichtag.": "No price elements in direct bookings since the cut-off date.",
  "Nur Direktbuchungen mit Nächten ab „USt-pflichtig seit“ – Portal-Buchungen nutzen die Zuordnung nicht.": "Only direct bookings with nights since \"VAT liable since\" – portal bookings don't use the mapping.",
  "gültig ab": "valid from", "Nächster Code": "Next code", "optional": "optional", "Erinnerung statischer Code": "Static code reminder",
  "Tage vor Ablauf": "days before expiry", "Kein Türcode": "No door code", "Buchung ohne Türcode": "Booking without door code",
  "Türcode läuft ab": "Door code expires", "Statischer Code gilt bis": "Static code valid until",
  "noch kein nächster Code eingetragen.": "no next code entered yet.", "für diesen Tag ist kein statischer Code eingetragen.": "no static code is entered for this day.",
  "Für den Anreisetag gilt kein statischer Code – nächsten Code in den Einstellungen eintragen.": "No static code applies on the arrival day – enter the next code in the settings.",
  "4–12 Ziffern/Buchstaben. Gilt ganze Tage ab 00:00, leer = unbegrenzt. Jede Buchung bekommt den Code, der an ihrem Anreisetag gilt; ändern hier tauscht ihn bei allen noch kommenden Buchungen (Notiz, Schloss).": "4–12 digits/letters. Valid whole days from 00:00, empty = unlimited. Each booking gets the code valid on its arrival day; changing it here swaps it for all upcoming bookings (note, lock).",
  "Buchungen mit Anreise ab diesem Tag bekommen den nächsten Code. Am Starttag wird er zum aktuellen Code, das Feld ist danach wieder frei.": "Bookings arriving from this day get the next code. On its start day it becomes the current code and this field is free again.",
  "Aufgabe und Push, wenn der statische Code bald abläuft und noch kein nächster eingetragen ist (0 = aus). Buchungen ohne gültigen Code melden sich immer.": "Task and push when the static code expires soon and no next code is entered (0 = off). Bookings without a valid code are always reported.",
  "Türcode": "Door code", "Statischer Türcode läuft bald ab (kein nächster eingetragen) oder eine Buchung hat keinen gültigen Code.": "Static door code expires soon (no next code entered) or a booking has no valid code.", "Reinigungstag": "Cleaning day", "Abreise am": "Departure on",
  "In Smoobu gesperrt bis einschließlich": "Blocked in Smoobu up to and including", "spätestens": "at the latest",
  "Reinigungstag (bis zur nächsten Anreise; später = Nächte dazwischen in Smoobu sperren)": "Cleaning day (up to the next arrival; later = block the nights in between in Smoobu)",
  "Reinigungstag nur von der Abreise bis zur nächsten Anreise möglich": "Cleaning day only possible from departure up to the next arrival",
  "Reinigung ist schon erledigt": "Cleaning is already done", "Ungültiges Datum": "Invalid date",
  "Sperre in Smoobu konnte nicht angepasst werden – Planung unverändert": "Block in Smoobu could not be adjusted – planning unchanged",
  "Rolle löschen": "Delete role", "Rollenname schon vergeben": "Role name already taken",
  "Saisonnamen doppelt": "Duplicate season names", "Schließen": "Close",
  "Schloss": "Lock", "Schloss-Entität bzw. Skript prüfen": "Check the lock entity or script",
  "Seit dem letzten Neustart ging noch keine Anfrage an die KI.": "No request has gone to the AI since the last restart.", "Seite „Reinigung“ fehlt in diesem Dashboard – Ansicht mit Pfad smoobu-reinigung und der Karte custom:smoobu-cleaning-card anlegen (Vorlage: docs/dashboard-vorlage.yaml).": "The \"Cleaning\" page is missing in this dashboard – add a view with path smoobu-reinigung and the card custom:smoobu-cleaning-card (template: docs/dashboard-vorlage.yaml).",
  "Seiten-Navigation, Wohnungsauswahl und Hell/Dunkel/System": "Page navigation, apartment selection and light/dark/system", "Service": "Service",
  "Setzt die Werte im Entwurf – erst „Speichern“ übernimmt sie.": "Sets the values in the draft – only \"Save\" applies them.", "Smoobu Assistent": "Smoobu Assistant",
  "Smoobu Belegungsplan": "Smoobu Occupancy", "Smoobu Buchungen": "Smoobu Bookings",
  "Smoobu Einstellungen": "Smoobu Settings", "Smoobu Finanzen": "Smoobu Finances",
  "Smoobu Kopfleiste": "Smoobu Header", "Smoobu Posteingang": "Smoobu Inbox",
  "Smoobu Reinigung": "Smoobu Cleaning", "Smoobu Statistik": "Smoobu Statistics",
  "Smoobu meldet Änderungen sofort über Nabu Casa.": "Smoobu reports changes immediately via Nabu Casa.", "Smoobu Übersicht": "Smoobu Overview",
  "So viele Tage vor Anreise gilt eine freie Nacht als Last-Minute.": "A free night counts as last-minute this many days before arrival.", "Sobald eine neue Buchung eingeht (keine Sperrzeiten).": "As soon as a new booking arrives (no blocked dates).",
  "Später fällig": "Due later", "Standard: kein Rabatt. Nur Lücken zwischen zwei Gästen oder Nächte in schwach gebuchten Monaten bekommen einen Vorschlag – nie unter der Untergrenze.": "Default: no discount. Only gaps between two guests or nights in weakly booked months get a suggestion – never below the floor.",
  "Standardrechte wiederherstellen": "Restore default permissions", "Standardrollen lassen sich anpassen, aber nicht löschen. „Kein Zugriff“ ist fest.": "Default roles can be adjusted but not deleted. \"No access\" is fixed.",
  "Standardzeit (keine Zeit gebucht)": "Default time (no time booked)", "Standardzeiten": "Default times",
  "Startmonat 1–12": "Start month 1–12", "Startseite": "Start page",
  "Startseite: Pfad wie /dashboard/ansicht": "Start page: path like /dashboard/view", "Statisch (z. B. Schlüsseltresor)": "Static (e.g. key safe)",
  "Statischer Code: 4–12 Ziffern/Buchstaben": "Static code: 4–12 digits/letters", "Status, Gäste, Kennzahlen, Lücken, offene Zahlungen": "Status, guests, KPIs, gaps, open payments",
  "Stellen": "Digits", "Storniert oder geändert (Personen, Ankunft, Preis) – mit Vorher → Nachher.": "Cancelled or changed (persons, arrival, price) – with before → after.",
  "Storno & Änderung": "Cancellation & change", "Storno-Vorlauf": "Cancellation lead time",
  "Storno-Vorlauf (Tage vor Anreise)": "Cancellation lead time (days before arrival)", "Strom im Leerstand (gemessen, Fixkosten – nicht im DB)": "Power during vacancy (measured, fixed costs – not in CM)",
  "Strom im Leerstand ist anteilig in den variablen Kosten enthalten": "Power during vacancy is included proportionally in the variable costs", "Stromkosten": "Power costs",
  "Strompreis aus Entität": "Electricity price from entity", "Stundenlohn": "Hourly wage",
  "Stundenlohn (Standard)": "Hourly wage (default)", "Summe der Nächte der abgereisten Gäste": "Sum of nights of departed guests",
  "Tag wird geändert": "Day is being changed", "Tage Rückblick": "Days back",
  "Tage Vorschau": "Days ahead", "Tage vor Anreise": "Days before arrival",
  "Tage weichen ab – bitte prüfen": "Days differ – please check", "Tage weichen in Smoobu ab – bitte prüfen": "Days differ in Smoobu – please check",
  "Tage werden geändert": "Days are being changed", "Tagesbriefing": "Daily briefing",
  "Titel": "Title", "Tooltip: Anteil am Aufenthaltsmonat": "Tooltip: share of the month of stay",
  "Tresorcode": "Key safe code", "Türcodes": "Door codes",
  "Uhrzeit als HH:MM": "Time as HH:MM", "Umbuchung": "Rebooking",
  "Umsatz brutto": "Gross revenue", "Umsatz der Nächte im Jahr nach Buchungsdatum, gleicher Tag wie in den Vorjahren": "Revenue of the nights in the year by booking date, same day as in previous years",
  "Umsatz, Kosten und Kennzahlen je Kanal, frei filterbar mit Vergleich": "Revenue, costs and KPIs per channel, freely filterable with comparison", "Unbekannte Rolle": "Unknown role",
  "Unbekannter Schloss-Typ": "Unknown lock type", "Unbekanntes Feld": "Unknown field",
  "Unbekanntes Recht": "Unknown permission", "Ungespeicherte Änderungen verwerfen?": "Discard unsaved changes?",
  "Ungültige Entität": "Invalid entity", "Ungültige Liste": "Invalid list",
  "Ungültige Saison": "Invalid season", "Ungültige Zahl oder außerhalb des erlaubten Bereichs": "Invalid number or out of the allowed range",
  "Ungültiger Wert": "Invalid value", "Ungültiges Datum": "Invalid date",
  "Unter Mindestaufenthalt": "Below minimum stay", "Unter der Untergrenze: diese Kanäle bringen bei 2 Nächten keinen Deckungsbeitrag mehr.": "Below the floor: these channels no longer bring a contribution margin for 2 nights.",
  "Variable Kosten, Deckungsbeitrag in Finanzen und Statistik, Zählermessung, Nebenkosten-Upload. Aus: nur Umsatz und Provisionen.": "Variable costs, contribution margin in finances and statistics, meter measurement, utility bill upload. Off: only revenue and commissions.", "Verbrauch im Leerstand": "Consumption during vacancy",
  "Vergangene Abreisen im Zeitraum ohne „Erledigt“, gezählt ab dem ersten Eintrag im Reinigungsboard": "Past departures in the period without \"Done\", counted from the first entry on the cleaning board", "Vergangene freie Nächte zwischen zwei Belegungen × Tagespreis (gespeichert) bzw. Ø-Monatspreis (geschätzt)": "Past free nights between two stays × daily price (stored) or avg. monthly price (estimated)",
  "Verlauf aus dem Recorder; davor gilt der Netzstrompreis oben. Einheit €/kWh oder ct/kWh.": "History from the recorder; before that the grid electricity price above applies. Unit €/kWh or ct/kWh.", "Verlauf aus dem Recorder; davor gilt der feste Preis.": "History from the recorder; before that the fixed price applies.",
  "Verlorene Nächte": "Lost nights", "Verteilung der Antwortzeiten": "Distribution of response times",
  "Vgl.": "Cmp.", "Vom Gast nur der Vorname": "First name of the guest only",
  "Von": "From", "Vorheizen vor Check-in": "Preheat before check-in",
  "Vorheizstart": "Preheat start", "Vorjahr am gleichen Tag": "Previous year on the same day",
  "Vorjahren": "previous years", "Vorjahres": "previous year's",
  "Vorlauf (Tage zwischen Buchung und Anreise)": "Lead time (days between booking and arrival)", "Vorname, Kurtaxe usw. für die laufende + n kommende Buchungen je Wohnung.": "First name, tourist tax etc. for the current + n upcoming bookings per apartment.",
  "Vorschlag aus": "Suggestion from", "Vorschlag mit Buttons Senden / Bearbeiten / Ignorieren.": "Suggestion with buttons Send / Edit / Ignore.",
  "Vorschläge": "Suggestions", "Wann wird für welchen Aufenthaltsmonat gebucht?": "When is which month of stay booked?",
  "Wartezeit nach Check-out": "Wait after check-out", "Was an die KI geht. Nicht garantiert anonym: Die Gästenachricht ist Freitext, nur bekannte Namen und typische Muster werden ersetzt.": "What goes to the AI. Not guaranteed to be anonymous: the guest message is free text, only known names and typical patterns are replaced.",
  "Webhook": "Webhook", "Webhook (Echtzeit)": "Webhook (real time)",
  "Wechsel": "Changeover", "Welche Kategorien in der Übersicht erscheinen. Erledigt/Später gilt für alle Benutzer.": "Which categories appear in the overview. Done/Later applies to all users.",
  "Weniger anzeigen": "Show less", "Wenn die Buchung keine Abreisezeit hat.": "If the booking has no departure time.",
  "Wenn die Buchung keine Ankunftszeit hat.": "If the booking has no arrival time.", "Wer hat wann welche Wohnung gereinigt": "Who cleaned which apartment when",
  "Werkbank öffnen": "Open workbench", "Wert": "Value",
  "Werte übernommen – mit „Speichern“ übernehmen": "Values applied – confirm with \"Save\"", "Wieder offen": "Reopen", "Nachtragen": "Record", "Wer hat gereinigt?": "Who cleaned?", "vergangen, nicht erfasst": "past, not recorded",
  "gereinigt von": "cleaned by", "nachgetragen": "recorded later", "Reinigung nachgetragen": "Cleaning recorded", "Unbekannt": "Unknown", "Reinigungszeit der Person": "Cleaning time of this person", "Stundenlohn / Zeit": "Wage / time",
  "Stundenlohn und Reinigungszeit je Person; leer = Standard. Gilt für Reinigungen, die die Person laut Reinigungsboard erledigt hat oder die ihr zugewiesen sind. Eine je Reinigung gebuchte Dauer hat Vorrang.": "Hourly wage and cleaning time per person; empty = default. Applies to cleanings the person completed or is assigned to on the cleaning board. A duration booked per cleaning takes precedence.", "Person aufbewahren": "Keep person for", "Standard 10 Jahre (steuerliche Aufbewahrungsfrist).": "Default 10 years (tax retention period).",
  "Erledigte Reinigungen speichern, wer gereinigt hat. Nach Ablauf der Frist wird daraus „Unbekannt“; Tag, Wohnung, Dauer und Kosten bleiben für die Statistik.": "Completed cleanings store who cleaned. After the period this becomes \"Unknown\"; date, property, duration and costs stay for the statistics.",
  "Wiederbelegt": "Re-let", "Wird auf diesem Gerät gespeichert und erscheint unten in der Werkbank": "Saved on this device and shown at the bottom of the workbench",
  "Wird ignoriert, wenn „Daten abrufen seit“ gesetzt ist.": "Ignored if \"Fetch data since\" is set.", "Wirkt nur, wenn die KI erlaubt ist.": "Only applies if AI is allowed.",
  "Wohnungskürzel": "Apartment codes", "Zahlung über das Portal": "Payment via the portal",
  "Zahlungserinnerung": "Payment reminder", "Zeit": "Time",
  "Zeit von der ersten Gastnachricht bis zur nächsten Nachricht an den Gast (auch automatische)": "Time from the first guest message to the next message to the guest (including automatic ones)", "Zeit Ø": "Time avg.",
  "Zeiten gebucht, Rest": "Times booked, rest", "Zeitraum oder Unterkunft geändert – Vorher → Nachher mit Nächten.": "Period or apartment changed – before → after with nights.",
  "Zeitstempel-Sensor; nur soweit der Recorder ihn noch kennt (ältere Buchungen: Check-in − Stunden unten).": "Timestamp sensor; only as far as the recorder still knows it (older bookings: check-in − hours below).", "Ziel des Buttons „Bearbeiten“ im Push.": "Target of the \"Edit\" button in the push.",
  "Zieljahr": "Target year", "Ziffern": "Digits",
  "Zufall je Buchung": "Random per booking", "Zufallscode je Buchung (automatisch bei neuer Buchung) oder statischer Code je Wohnung. Antwortvorschläge enthalten nur {{ turcode }} – der Code wird erst beim Senden eingesetzt und geht nie an die KI.": "Random code per booking (automatically for new bookings) or a static code per apartment. Reply suggestions only contain {{ turcode }} – the code is inserted only when sending and never goes to the AI.",
  "Zugang": "Access", "Zugewiesen": "Assigned",
  "Zuletzt": "Last", "Zurückgesetzt, aber": "Reset, but",
  "Zusammenfassung des Tages zur festen Uhrzeit.": "Summary of the day at a fixed time.", "Zustände, die die KI bei Antworten kennen darf (z. B. Heizung, Tür).": "States the AI may know when replying (e.g. heating, door).",
  "Zusätzlicher Abgleich neben dem Webhook.": "Additional sync besides the webhook.", "Zuweisen": "Assign",
  "Zwei Saisons mit gleichem Startmonat": "Two seasons with the same start month", "Zählen als Direktvermarktung (Direkt vs. Portale).": "Count as direct marketing (direct vs. portals).",
  "Zähler misst auch Warmwasser": "Meter also measures hot water", "abgehakt von": "ticked off by",
  "ai_task-Entität, die Vorschläge erzeugt.": "ai_task entity that generates the suggestions.", "als Wasser je Nacht übernehmen": "apply as water per night",
  "als konstanten Wert übernehmen": "apply as constant value", "auf Vorjahresniveau": "at previous year's level",
  "bis dahin gebucht": "booked by then", "der Nächte": "of nights",
  "der Zeile": "of the row", "der dort gebuchten": "of those booked there",
  "einstellbar unter Einstellungen → Preise & Kanäle": "adjustable under Settings → Prices & channels", "erfasst seit": "recorded since",
  "erledigt von": "done by", "feste Monatswerte": "fixed monthly values",
  "freie Nächte im Zeitraum": "free nights in the period", "für": "for",
  "gebucht im": "booked in", "gebucht im Aufenthaltsjahr": "booked in the year of stay",
  "gebucht im Vorjahr": "booked in the previous year", "gebucht wird": "is booked",
  "geschätzt": "estimated", "geschätzt mit Ø-Monatspreis (Smoobu liefert Tagespreise nicht rückwirkend; ab jetzt speichert die Integration sie täglich)": "estimated with avg. monthly price (Smoobu does not provide daily prices retroactively; the integration now stores them daily)",
  "gewählter Zeitraum": "selected period", "ggü. Buchungsstand am": "vs. bookings on hand on",
  "gilt, wenn für die Person kein eigener Lohn hinterlegt ist": "applies if no own wage is set for the person", "gleicher Monat": "same month",
  "h nach Check-out": "h after check-out", "h vor Check-in": "h before check-in",
  "ist abgereist": "has left", "je Aufenthalt (Standard) – Zeit und Stundenlöhne im Reiter „Reinigung & Zugang“.": "per stay (default) – time and hourly wages in the \"Cleaning & access\" tab.",
  "je Gästenacht inkl. Leerstand (12 Monate)": "per guest night incl. vacancy (12 months)", "je Kalenderwoche": "per calendar week",
  "je Monat": "per month", "kein Handy für Pushes hinterlegt (Einstellungen → Reinigung & Zugang)": "no phone set for pushes (Settings → Cleaning & access)",
  "keine Daten": "no data", "keine verfügbar": "none available",
  "mindestens 4 Monate vorher": "at least 4 months before", "nach oben": "up",
  "nach unten": "down", "nicht gefunden": "not found",
  "nicht zugewiesen": "not assigned", "noch keine Umsätze": "no revenue yet",
  "noch keine erfasst": "none recorded yet", "noch nicht abgeschlossen": "not yet complete",
  "noch nicht abgeschlossen – Buchungsstand heute": "not yet complete – bookings on hand today", "nur abgeschlossene Monate": "completed months only",
  "ohne Zuweisung": "unassigned", "optional – sonst Netzstrompreis oben": "optional – otherwise grid electricity price above",
  "optional – sonst fester Preis": "optional – otherwise fixed price", "prüfen": "check",
  "reist ab": "departs", "reist heute ab": "departs today",
  "statisch": "static", "stündlich gemessen": "measured hourly",
  "unplausibel (> 40 %) – ignoriert": "implausible (> 40 %) – ignored", "von allem, was im": "of everything that in",
  "vor allem für": "mainly for", "weniger als 5 Buchungen": "fewer than 5 bookings",
  "werden im selben oder im Vormonat gebucht": "are booked in the same or the previous month", "wird schon für": "is already booked for",
  "zu kurz": "too short", "Übernommen – mit „Speichern“ übernehmen": "Applied – confirm with \"Save\"",
  "Übernommen, aber": "Applied, but", "– kein Push –": "– no push –",
  "– keine –": "– none –", "– niemand –": "– nobody –",
  "Aus = keinerlei KI-Aufruf, keine Daten an KI-Anbieter.": "Off = no AI call at all, no data to AI providers.",
  "Diese Preisänderung rückgängig machen? Die vorherigen Tagespreise werden in Smoobu wieder gesetzt.": "Undo this price change? The previous daily prices are set in Smoobu again.",
  "Kanal-Matrix: Erlös je Nacht × Anteil Nächte, Blase = Buchungen": "Channel matrix: revenue after commission per night × share of nights, bubble = bookings",
  "Leer = automatisch": "Empty = automatic",
  "Neuen Türcode erzeugen? Der alte gilt dann nicht mehr (auch im Schloss).": "Create a new door code? The old one will no longer be valid (also in the lock).",
  "Spalte = Abstand Buchungsmonat → Aufenthaltsmonat": "Column = distance booking month → month of stay",
  "Spalte = Aufenthaltsmonat": "Column = month of stay",
  "Spanne = 10.–90. Perzentil der Nachbuchung (Endstand − Stand am gleichen Tag) der Vorjahre, kein Konfidenzintervall.": "Range = 10th–90th percentile of late bookings (final value − value on the same day) of previous years, not a confidence interval.",
  "Sperrt die Oberfläche, nicht die HA-API: Home Assistant kennt keine Rechte je Benutzer und Gerät. Die Smoobu-Daten prüft weiterhin der Server. Automatisch = Seite Reinigung für reine Reinigungsrollen, sonst die Übersicht.": "Locks the UI, not the HA API: Home Assistant has no permissions per user and device. The server still checks the Smoobu data. Automatic = cleaning page for cleaning-only roles, otherwise the overview.",
  "Strompreis je Monat = Netzanteil × Netzpreis + Rest × Wert des PV-Stroms (entgangene Einspeisevergütung).": "Electricity price per month = grid share × grid price + rest × value of PV power (lost feed-in tariff).",
  "Tage in Smoobu ändern? Smoobu überträgt den Basispreis mit den Aufschlägen an alle Portale.": "Change days in Smoobu? Smoobu transfers the base price with the markups to all portals.",
  "Variable Kosten = Kosten, die nur durch einen Aufenthalt entstehen. Deckungsbeitrag = Erlös − variable Kosten. Fixkosten (Grundsteuer, Versicherung, Internet) gehören nicht hierher.": "Variable costs = costs that only arise from a stay. Contribution margin = net − variable costs. Fixed costs (property tax, insurance, internet) do not belong here.",
  "Verläufe: kräftige Linie = letzte 12 Monate bzw. dieses Jahr, blasse Linie = Vorjahr.": "Trends: bold line = last 12 months or this year, pale line = previous year.",
  "Wie im Smoobu-Preistool: Kanalpreis = Basispreis + Aufschlag. Grundlage für Preisuntergrenzen und Empfehlungen.": "As in the Smoobu price tool: channel price = base price + markup. Basis for price floors and recommendations.",
  "Zahlen oben = Kalenderwoche": "Numbers on top = calendar week",
  "Zeile = Buchungsmonat (100 %)": "Row = booking month (100 %)",
  "aller": "of all",
  "anzeigen": "show",
  "ausgeblendet": "hidden",
  "ausgewertet": "analysed",
  "belegt": "occupied",
  "blass = weniger als 5 Buchungen": "pale = fewer than 5 bookings",
  "der": "of",
  "des": "of",
  "fest": "fixed",
  "gefunden": "found",
  "heute": "today",
  "im": "in",
  "kursiv": "italic",
  "ohne": "without",
  "ok": "ok",
  "optional": "optional",
  "senken": "lower",
  "und": "and",
  "verteilt": "distributed",
  "voraus": "ahead",
  "vorher": "before",
  "Ø Reinigungszeit": "Avg. cleaning time",
  "Ø-Monatspreis, kein gespeicherter Tagespreis": "Avg. monthly price, no stored daily price",
};
let LANG = "de";
const t = (s) => (LANG === "de" ? s : EN[s] || s);
// v1.17.1: Anzeigenamen statt Smoobu-/Programmschlüsseln (nur Anzeige – Filter, Farben und Sensoren
// arbeiten weiter mit den Originalnamen aus Smoobu, z. B. „Direct booking“)
const CH_DE = { "Direct booking": "Direktbuchung", "Blocked channel": "Sperre", "Blocked channel auto": "Sperre (automatisch)" };
const chn = (name) => (LANG === "de" && CH_DE[name]) || name || "";
// Preiselemente: Smoobu liefert Standardnamen englisch; eigene Zusatzleistungen behalten ihren Namen
const PRICE_DE = { basePrice: ["Base price", "Grundpreis"], cleaningFee: ["Cleaning fee", "Endreinigung"],
  longStayDiscount: ["Long stay discount", "Langzeitrabatt"], extraGuestFee: ["Extra guest fee", "Zusatzgast"],
  discount: ["Discount", "Rabatt"], cityTax: ["City tax", "Kurtaxe"] };
const priceName = (p) => { const m = PRICE_DE[p.typ]; return LANG === "de" && m && (!p.name || p.name === m[0]) ? m[1] : p.name || p.typ || ""; };
// v1.17.1: Abkürzungen kurz erklärt – als Legendenzeile unter Kennzahlen/Diagrammen (gloss([...]))
const GLOSSARY = {
  ADR: "Ø Umsatz je belegter Nacht",
  RevPAR: "Umsatz je verfügbarer Nacht = ADR × Auslastung",
  "Erlös-RevPAR": "Erlös (nach Provision) je verfügbarer Nacht",
  DB: "Deckungsbeitrag = Erlös − variable Kosten (Reinigung, Wäsche, Heizung, Warmwasser, Wasser, Strom)",
  "DB-RevPAR": "Deckungsbeitrag je verfügbarer Nacht",
  Untergrenze: "Basispreis, ab dem eine Buchung über diesen Kanal noch einen positiven Deckungsbeitrag bringt",
  PP: "Prozentpunkte – Veränderung einer Quote",
  n: "Anzahl Buchungen, auf denen der Wert beruht",
  "Vgl.": "Vergleichszeitraum",
  "Ø": "Durchschnitt",
  N: "Nächte",
  "Δ": "Veränderung zum Vergleich",
  Pace: "Buchungstempo: Buchungsstand am gleichen Tag vor dem Aufenthalt",
  "P10–P90": "Spanne, in der 80 % der Vorjahres-Nachbuchungen lagen",
  KW: "Kalenderwoche",
};
const GLOSSARY_EN = {
  ADR: "average revenue per occupied night", RevPAR: "revenue per available night = ADR × occupancy",
  "Erlös-RevPAR": "RevPAR after commission", PP: "percentage points – change of a rate",
  n: "number of bookings the value is based on", "Vgl.": "comparison period", "Ø": "average", N: "nights",
  "Δ": "change vs. comparison", Pace: "booking pace: bookings on hand the same day before the stay",
  "P10–P90": "range covering 80 % of prior years' late bookings", KW: "calendar week",
  DB: "contribution margin = revenue after commission − variable costs (cleaning, laundry, heating, hot water, water, power)",
  "DB-RevPAR": "contribution margin per available night",
  Untergrenze: "base price from which a booking via this channel still has a positive contribution margin",
};
const gloss = (keys) => `<div class="legend gloss">${keys.filter((k) => GLOSSARY[k]).map((k) =>
  `<span><b>${esc(k)}</b> = ${esc(LANG === "de" ? GLOSSARY[k] : GLOSSARY_EN[k])}</span>`).join("")}</div>`;
const OCCASION_LABEL = { antwort: "Antwort", willkommen: "Willkommen", anreise: "Anreisetag", abreise: "Abreisetag", bewertung: "Bitte um Bewertung" };
const SOURCE_LABEL = { verlauf: "aus dem Verlauf", smoobu: "aus Smoobu-Vorlage", gesendet: "gesendet", vorschlag: "KI-Vorschlag",
  bearbeitet: "bearbeitet", wissensluecke: "Wissenslücke", manuell: "manuell" };
const KSTATUS_LABEL = { aktiv: "aktiv", vorschlag: "zur Freigabe", aus: "ausgeschaltet" };
const SSTATUS_LABEL = { offen: "offen", gesendet: "gesendet", ignoriert: "ignoriert", bearbeitet: "bearbeitet" };

// ---------------------------------------------------------------------------
// Hilfsfunktionen
// ---------------------------------------------------------------------------
const esc = (v) =>
  String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const locale = () => (LANG === "de" ? "de-DE" : "en-GB");
function money(v, cur = "EUR", digits = 0) {
  if (v === null || v === undefined || isNaN(v)) return "–";
  return new Intl.NumberFormat(locale(), { style: "currency", currency: cur, maximumFractionDigits: digits, minimumFractionDigits: digits }).format(v);
}
function num(v, digits = 0) {
  if (v === null || v === undefined || isNaN(v)) return "–";
  return new Intl.NumberFormat(locale(), { maximumFractionDigits: digits, minimumFractionDigits: digits }).format(v);
}
const pct = (v, d = 1) => (v === null || v === undefined ? "–" : `${num(v, d)} %`);
function delta(v, unit = "%", invert = false) {
  // Veränderung als farbiges Kästchen; invert = höher ist schlecht (Kosten, Stornos)
  if (v === null || v === undefined || isNaN(v)) return "";
  const good = invert ? v < 0 : v > 0;
  const cls = v === 0 ? "flat" : good ? "up" : "down";
  const arrow = v > 0 ? "▲" : v < 0 ? "▼" : "■";
  return `<span class="delta ${cls}">${arrow} ${num(Math.abs(v), 1)}${unit === "pp" ? " PP" : " %"}</span>`;
}
const D = (s) => new Date(`${s}T00:00:00`);
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const addMonths = (d, n) => new Date(d.getFullYear(), d.getMonth() + n, 1);
function fdate(s, opts = { day: "2-digit", month: "2-digit", year: "2-digit" }) {
  if (!s) return "–";
  // Smoobu liefert „YYYY-MM-DD HH:MM:SS“ – Safari/iOS braucht das „T“
  const d = s.length > 10 ? new Date(String(s).replace(" ", "T")) : D(s);
  return d.toLocaleDateString(locale(), opts);
}
// Wochentag + Datum immer mit Jahr (zweistellig), da Listen über den Jahreswechsel reichen – sonst ist
// „17.08.“ nicht von „27.12.“ des Vorjahres zu unterscheiden (Wunsch Betreiber 16.11.2026)
const fdow = (s) => fdate(s, { weekday: "short", day: "2-digit", month: "2-digit", year: "2-digit" });
// Datum + Uhrzeit (Nachrichten, Vorschläge) ebenfalls mit Jahr
const DT_FMT = { day: "2-digit", month: "2-digit", year: "2-digit", hour: "2-digit", minute: "2-digit" };
// v1.22.0b7: „Nächster Lauf“ für Stilprofil und KI-Regelprüfung (oder Grund, warum keiner geplant ist)
const PLAN_GRUND = { aus: "Automatik ist aus", ki_gesperrt: "KI ist in den Einstellungen gesperrt", keine_ki: "keine KI-Entität gewählt",
  datenschutz: "eigene Antworten dürfen laut Datenschutz-Stufe nicht an die KI" };
function planLine(plan, extra = "") {
  if (!plan) return "";
  const head = plan.naechster ? `🕒 ${t("Nächster automatischer Lauf")}: ${fdate(plan.naechster, DT_FMT)}`
    : `⏸ ${t("Kein automatischer Lauf geplant")}: ${t(PLAN_GRUND[plan.grund] || plan.grund || "")}`;
  return `<div class="sub" data-plan>${esc(head)}${esc(extra)}</div>`;
}
const nightsBetween = (a, b) => Math.round((D(b) - D(a)) / 86400000);
const PERIOD_LABEL = {
  monat: "Laufender Monat", vormonat: "Vormonat", folgemonat: "Folgemonat", jahr: "Laufendes Jahr",
  jahr_bis_heute: "Jahr bis heute", vorjahr: "Vorjahr", letzte_12_monate: "Letzte 12 Monate",
  naechste_12_monate: "Nächste 12 Monate", gesamt: "Gesamter Zeitraum",
};
const COMPARE_LABEL = { vorjahr: "Vorjahr", vorjahr_stand: "Buchungsstand Vorjahr", vorperiode: "Vorperiode", kein: "Kein Vergleich" };
const STATUS_ICON = { kommend: "mdi:calendar-arrow-right", laufend: "mdi:home-account", vergangen: "mdi:check",
  storniert: "mdi:cancel", blockiert: "mdi:lock" };

// ---------------------------------------------------------------------------
// Design-System „Moos & Schiefer“ (v1.15.0)
// ---------------------------------------------------------------------------
// Farben sind fest je Modus (hell/dunkel) statt aus dem HA-Theme, damit Kanäle,
// Zustände und Flächen in beiden Modi gleich gut lesbar sind. Der Modus gilt je
// Gerät (localStorage): „hell“, „dunkel“ oder „system“ (= Dunkelmodus von HA).
const THEME_KEY = "smoobu-theme";
const APT_KEY = "smoobu-wohnung";
const ALL = "alle";
const PAL = {
  light: { bg: "#EEF1EF", surf: "#FFFFFF", surf2: "#F5F7F6", ink: "#17211D", mut: "#5B6964", line: "#DCE3E0",
    acc: "#2F6B4F", accInk: "#FFFFFF", good: "#24683F", bad: "#AD322D", warn: "#85540B", block: "#9AA6A1" },
  dark: { bg: "#0F1513", surf: "#18201D", surf2: "#1F2925", ink: "#E5ECE8", mut: "#9DACA6", line: "#2A3530",
    acc: "#74C69D", accInk: "#0F1513", good: "#74C69D", bad: "#F08A80", warn: "#E9B65A", block: "#56625D" },
};
// Kanalfarben: an die Marken angelehnt, aber auf die Palette abgestimmt [hell, dunkel]
const CH_COLORS = {
  "booking.com": ["#2D64B3", "#6E9CE6"], airbnb: ["#E05A5F", "#F07F83"], "direct booking": ["#2F6B4F", "#74C69D"],
  direkt: ["#2F6B4F", "#74C69D"], "fewo-direkt": ["#D69A2D", "#E9B65A"], vrbo: ["#D69A2D", "#E9B65A"],
  website: ["#7A5CC8", "#A58CF0"], hometogo: ["#C8643B", "#E79A73"], "hundeurlaub.de": ["#3F8F86", "#7CCBBE"],
  expedia: ["#8A4FB0", "#C08CE0"],
};
const CH_FALLBACK = [["#3F8F86", "#7CCBBE"], ["#A0527A", "#E58AC0"], ["#6B7A2E", "#B9C66A"], ["#4A62A8", "#8FA5EC"],
  ["#8C6A3F", "#D2AE7E"], ["#2E7D8F", "#73C0D2"]];
const CSS_VARS = (p) => `--sm-bg:${p.bg};--sm-surf:${p.surf};--sm-surf2:${p.surf2};--sm-ink:${p.ink};--sm-muted:${p.mut};
  --sm-line:${p.line};--sm-accent:${p.acc};--sm-acc-ink:${p.accInk};--sm-good:${p.good};--sm-bad:${p.bad};--sm-warn:${p.warn};--sm-on-bad:${p === PAL.dark ? p.accInk : "#fff"};
  --sm-block:${p.block};`;

// v1.17.1: Übergabe Übersicht → Belegungsplan (nur für diesen Tab, wird beim Lesen gelöscht)
// v1.18.0: Beta-Kennzeichnung „Umbuchen“ – nach Bestätigung mit echten Buchungen entfernen (Konstante + Stellen)
// v1.20.0: Lexware Office ist BETA (Wunsch Betreiber 27.11.2026: „unbedingt mit Beta labeln“) – Suche: BETA_LEX
// v1.20.0b6 – Regel Betreiber (29.11.2026): JEDE neue Funktion trägt in der Oberfläche „BETA“, bis der Betreiber sie für
// einen stabilen Release einzeln freigibt. Freigeben = Eintrag hier löschen (Liste der offenen Labels: docs/BETA.md).
// Neue Funktion → hier eintragen und an der Stelle beta("<id>") ausgeben. [Version, Hinweis im Tooltip]
const BETA = {
  lexware_abgleich: ["1.24.0", "Lexware-Rechnungen ohne Buchung als Sammel-Aufgabe in „Wartet auf dich“"],
  jahresbericht: ["1.23.0b1", "Jahresbericht für die Steuerberatung (CSV)"],
  auto_nachrichten: ["1.24.0b1", "Automatische Nachrichten nach Auslösern (Buchung, Storno, Zahlung offen, vor/nach Aufenthalt)"],
  airbnb_erinnerung: ["1.24.0b2", "Erinnerung Airbnb: Gebührenrechnung je Aufenthalt herunterladen"],
  fewo_erinnerung: ["1.23.0b2", "Erinnerung FeWo-direkt: Gebührenrechnung und Zahlungsanforderung je Aufenthalt"],
  verbrauch: ["1.23.0b1", "Verbrauchsmaterial leer melden (Reinigung → Aufgabe in „Wartet auf dich“)"],
  optimierer: ["1.22.0b1", "Auslastungsoptimierer: Direktbuchungen auf gleichwertige Unterkünfte verteilen"],
  anschrift_fehlt: ["1.22.0b1", "Hinweis „Anschrift fehlt“ für Direktbuchungen (Anschrift aus dem Smoobu-Gast)"],
  adresssuche: ["1.22.0b1", "Autovervollständigung für Anschriften (PLZ/Ort offline, Straßen optional online)"],
  preis_aendern: ["1.22.0b1", "Preis einer Direktbuchung in Smoobu ändern"],
  gaestemappe_domain: ["1.22.0b1", "Eigene Adresse (Domain) für die Links der Gästemappe"],
};
const beta = (id) => (BETA[id] ? `<span class="beta" title="${esc(`Beta (seit ${BETA[id][0]}): ${BETA[id][1]}`)}">BETA</span>` : "");
// Für Dialoge mit Inline-Stilen (ohne Karten-CSS)
const betaInline = (id) => (BETA[id] ? `<span title="${esc(`Beta (seit ${BETA[id][0]}): ${BETA[id][1]}`)}" style="display:inline-block;margin-left:6px;padding:1px 6px;border-radius:999px;font-size:11px;font-weight:700;letter-spacing:.06em;vertical-align:2px;color:var(--sm-warn);border:1px solid var(--sm-warn)">BETA</span>` : "");
const BETA_LEX = beta("lexware");
const LEX_STATUS = { keine: ["", "keine Rechnung"], entwurf: ["warn", "Entwurf"], offen: ["bad", "offen"],
  anzahlung_teilweise: ["warn", "Anzahlung unvollständig"], anzahlung: ["good", "Anzahlung erhalten"], bezahlt: ["good", "bezahlt"],
  storniert: ["", "storniert"] };
const LEX_HINT = { entwurf_offen: "Entwurf noch nicht in Lexware finalisiert", anzahlung_fehlt: "Anzahlung fehlt – Storno möglich",
  rest_offen: "Restzahlung offen (Anreise erreicht)", rechnung_fehlt: "Rechnung fehlt", abweichung: "Rechnungen ≠ Smoobu-Preis" };
const LEX_MSG = { hunde_unbekannt: "Hund erkannt – Anzahl eintragen", keine_regeln: "Keine Regelzeilen für diese Kanalgruppe (Einstellungen → Lexware)",
  keine_artikel: "Keinem Regelposten ist ein Lexware-Artikel zugeordnet (Einstellungen → Lexware)", mehrere_rest: "Mehrere Zeilen mit „Rest aus Buchungspreis“",
  artikel_fehlt: "Ein zugeordneter Artikel fehlt in Lexware", rest_negativ: "Rest-Position wäre negativ – Mengen/Preise prüfen",
  keine_positionen: "Keine Positionen", firmenname_fehlt: "Firmenname fehlt", rest_abweichung: "Rest-Preis weicht deutlich vom Artikelpreis ab (Rabatt/Saisonpreis?)",
  summe_abweichung: "Summe weicht vom Smoobu-Preis ab – bei der Übernachtung „Preis: Rest aus Smoobu-Preis“ wählen (Einstellungen → Lexware)",
  adresse_fehlt: "Anschrift fehlt – in den Buchungsdetails beim Gast eintragen, sonst steht nur das Land auf der Rechnung", rechnungsdatum_zukunft: "Rechnungsdatum liegt in der Zukunft (vordatiert)" };
// Bedeutung des Smoobu-Hakens „bezahlt“ (Einstellung je Kanalgruppe): lexware_* = automatisch aus Lexware, von Hand gesperrt
const paidLocked = (m) => String(m || "").startsWith("lexware_");
const paidIsInvoice = (m) => m === "rechnung" || m === "lexware_rechnung";
const BETA_UMBUCHEN = beta("umbuchen");
// v1.18.0 (Entscheidung Betreiber 20.11.2026): Kalender-Auswahl wie eine Buchung – erster Tipp = Anreise,
// zweiter Tipp = Abreise (19. + 20. = 1 Nacht). Nur ein Tipp (oder zweimal derselbe Tag) = 1 Nacht ab diesem Tag.
// Ergebnis [Anreise, Abreise) – Abreise exklusiv wie bei Smoobu-Buchungen. Vorher zählte jeder Tag als Nacht.
function calSel(a, b) {
  if (!a) return [null, null];
  if (!b || b === a) return [a, iso(addDays(D(a), 1))];
  return a < b ? [a, b] : [b, a];
}
const Preselect = {
  set(v) { try { sessionStorage.setItem("smoobu-preselect", JSON.stringify(v)); } catch (e) { /* privat/gesperrt */ } },
  take() {
    try { const v = JSON.parse(sessionStorage.getItem("smoobu-preselect") || "null"); sessionStorage.removeItem("smoobu-preselect"); return v; }
    catch (e) { return null; }
  },
};
function lsGet(k, d) { try { return localStorage.getItem(k) ?? d; } catch (e) { return d; } }
function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* privates Fenster o. Ä. */ } }

const Theme = {
  listeners: new Set(),
  get mode() { const m = lsGet(THEME_KEY, "system"); return ["hell", "dunkel", "system"].includes(m) ? m : "system"; },
  set mode(m) { lsSet(THEME_KEY, m); this.listeners.forEach((l) => l()); },
  dark(hass) {
    const m = this.mode;
    if (m === "dunkel") return true;
    if (m === "hell") return false;
    if (hass?.themes && typeof hass.themes.darkMode === "boolean") return hass.themes.darkMode;
    return !!window.matchMedia?.("(prefers-color-scheme: dark)").matches;
  },
  pal(hass) { return PAL[this.dark(hass) ? "dark" : "light"]; },
};
let DARK = false; // aktueller Modus für Farbfunktionen (wird bei jedem Rendern gesetzt)

function chColor(name, i = 0) {
  const key = String(name || "").toLowerCase();
  const pair = CH_COLORS[key] || CH_FALLBACK[Math.abs([...key].reduce((a, c) => a * 31 + c.charCodeAt(0), 7) + i) % CH_FALLBACK.length];
  return pair[DARK ? 1 : 0];
}
function colorOf(apt, name, blocked = false) {
  if (blocked) return PAL[DARK ? "dark" : "light"].block;
  return chColor(name);
}

// Schrift lokal (Schibsted Grotesk, SIL OFL 1.1) – @font-face muss im Dokument stehen, nicht im Shadow DOM
(function loadFont() {
  if (document.getElementById("smoobu-font")) return;
  const st = document.createElement("style");
  st.id = "smoobu-font";
  // Pfad aus dem eigenen <script> ableiten (Standard: /smoobu_static/, siehe frontend.py)
  const own = [...document.querySelectorAll("script[src]")].find((x) => x.src.includes("smoobu-cards.js"));
  const base = own ? own.src.replace(/smoobu-cards\.js.*$/, "") : "/smoobu_static/";
  st.textContent = `@font-face { font-family: "Smoobu Schibsted"; font-weight: 400 900; font-display: swap;
    src: url("${base}fonts/schibsted-grotesk.woff2") format("woff2"); }`;
  document.head.appendChild(st);
})();
const FONT = `"Smoobu Schibsted", var(--ha-font-family-body, Roboto), system-ui, sans-serif`;
// Für style="…"-Attribute: doppelte Anführungszeichen würden das Attribut beenden (v1.18.0: Dialoge waren ungestylt)
const FONT_ATTR = FONT.replace(/"/g, "'");

// Gewählte Wohnung je Gerät: „alle“ oder apartment_id (nur relevant ab 2 Wohnungen)
const AptSel = {
  listeners: new Set(),
  get value() { const v = lsGet(APT_KEY, ALL); return v === ALL ? ALL : Number(v) || ALL; },
  set value(v) { lsSet(APT_KEY, String(v)); this.listeners.forEach((l) => l()); },
};

// v1.17.1: Zeigt eine Kopfzeile auf dieser Seite schon die Wohnungsauswahl? Dann blendet die
// Statistik ihre eigene (gleiche Einstellung AptSel) aus – keine doppelte Auswahl auf einer Seite
const HeaderApts = {
  n: 0, listeners: new Set(),
  add() { this.n++; this.listeners.forEach((l) => l()); },
  remove() { this.n = Math.max(0, this.n - 1); this.listeners.forEach((l) => l()); },
};
// Virtuelle „Wohnung“ für die Gesamtansicht: Kanäle aller Wohnungen, Währung der ersten
// v1.18.0: Benutzerrollen – Rechte des angemeldeten Benutzers je Wohnung (Backend prüft zusätzlich)
// v1.19.0: + belegung_sehen (nur Vorname), reinigung, reinigung_zuweisen (Reinigungsboard)
const ALL_RIGHTS = ["belegung_sehen", "gaeste", "finanzen", "nachrichten", "antworten", "belegung", "reinigung", "reinigung_zuweisen", "preise", "einstellungen"];
const rightsOf = (apt) => new Set(apt?.zugriff?.rechte ?? ALL_RIGHTS);
// v1.18.0: Kategorien des Aufgaben-Boards (gleiche Schlüssel wie const.TASK_CATEGORIES)
const NEW_BOOKING_DAYS = 3; // v1.21.0b8: „Neue Buchung“ in „Wartet auf dich“ so viele Tage nach Eingang
const TASK_CATS = [["nachrichten", "Nachrichten"], ["buchungen", "Neue Buchungen"], ["reinigung", "Reinigung"], ["rechnungen", "Rechnungen"], ["preise", "Preise"], ["lastminute", "Last-Minute"], ["luecken", "Lücken"],
  ["einrichtung", "Einrichtung"]]; // v1.18.0: neue Optionen der Integration (neuigkeiten.py)
// Seite (Pfad) → nötiges Recht (Liste = eines davon genügt); Seiten ohne Eintrag brauchen „belegung_sehen“
// v1.19.0: Übersicht und Kalender mit „belegung_sehen“ (Rolle Reinigung), Seite Reinigung mit reinigung/-zuweisen
const PAGE_RIGHT = { finanzen: "finanzen", statistik: "finanzen", nachrichten: "nachrichten", assistent: "nachrichten",
  einstellungen: "einstellungen", buchungen: "gaeste", belegung: "belegung_sehen", kalender: "belegung_sehen",
  reinigung: ["reinigung", "reinigung_zuweisen"] };
// Darf der Benutzer `right` für Wohnung aptId (undefined = erste, „alle“ = alle)? Aus dem gecachten smoobu/info
function can(right, aptId) {
  const info = window.__smoobuStore?.info;
  if (!info) return true; // noch keine Info → nicht vorab sperren, das Backend prüft ohnehin
  const apt = aptId === ALL ? allApartment(info) : info.wohnungen.find((w) => w.apartment_id === aptId) || info.wohnungen[0];
  return rightsOf(apt).has(right);
}
// v1.19.0b10: abschaltbare Module (Einstellungen → Allgemein → Module). An, solange ein Konto es an hat
// oder noch keine Info geladen ist (Backend prüft ohnehin).
function modOn(name) {
  const ws = window.__smoobuStore?.info?.wohnungen;
  return !ws || !ws.length || ws.some((w) => w.module?.[name] !== false);
}
// Statistik-Module → Modul, zu dem sie gehören
const STATS_MODULE = { reinigung: "reinigung", deckung: "kosten", empfehlung: "preise" };
// Aufgaben-Kategorien → Modul (gleiche Zuordnung wie websocket_api.TASK_MODULES)
const TASK_MODULE = { reinigung: "reinigung", preise: "preise", lastminute: "preise" };
const pageRight = (path) => Object.entries(PAGE_RIGHT).find(([k]) => String(path).includes(k))?.[1] || "belegung_sehen";
const pageAllowed = (path, rights) => [pageRight(path)].flat().some((r) => rights.has(r));
function allApartment(info) {
  const ws = info.wohnungen;
  const seen = new Map();
  for (const w of ws) for (const k of w.kanaele) if (!seen.has(k.name)) seen.set(k.name, k);
  return { apartment_id: ALL, name: t("Alle Wohnungen"), kuerzel: "", currency: ws[0]?.currency || "EUR",
    kanaele: [...seen.values()], direktkanaele: ws[0]?.direktkanaele, check_in: ws[0]?.check_in, check_out: ws[0]?.check_out,
    erster_tag: ws.map((w) => w.erster_tag).filter(Boolean).sort()[0] || null, alle: true,
    // Rechte über alle Wohnungen: nur, was in jeder Wohnung erlaubt ist
    zugriff: { rechte: ALL_RIGHTS.filter((r) => ws.every((w) => rightsOf(w).has(r))) } };
}
const aptCode = (info, id) => info?.wohnungen.find((w) => w.apartment_id === id)?.kuerzel || "";
const codeTag = (code) => (code ? `<em class="ak">${esc(code)}</em>` : "");

// ---------------------------------------------------------------------------
// Gemeinsamer Datenspeicher: eine Verbindung, ein Abo für alle Karten
// ---------------------------------------------------------------------------
// v1.20.0: Ansicht der Beträge (brutto / ohne USt) – je Browser gemerkt, leer = Standard der Einstellungen.
// Gilt für Finanzen und Statistik (smoobu/analytics, smoobu/stats); Sensoren folgen dem Standard.
const UstView = {
  get() { try { return localStorage.getItem("smoobu-ust") || ""; } catch (e) { return ""; } },
  set(v) { try { if (v) localStorage.setItem("smoobu-ust", v); else localStorage.removeItem("smoobu-ust"); } catch (e) { /* privat */ } },
};
class SmoobuStore {
  constructor(hass) {
    this.hass = hass;
    this.listeners = new Set();
    this.msgListeners = new Set();
    this.info = null;
    this._sub = null;
    this._cache = new Map();
  }
  static get(hass) {
    if (!window.__smoobuStore || window.__smoobuStore.hass.connection !== hass.connection) {
      window.__smoobuStore = new SmoobuStore(hass);
    }
    window.__smoobuStore.hass = hass;
    return window.__smoobuStore;
  }
  async ws(type, params = {}, { cache = true } = {}) {
    // v1.20.0: gewählte USt-Ansicht mitschicken (nur wenn die Umsatzsteuer aktiv ist)
    if ((type === "smoobu/analytics" || type === "smoobu/stats") && params.ust === undefined && UstView.get() && this.info?.ust?.aktiv) {
      params = { ...params, ust: UstView.get() };
    }
    const key = JSON.stringify([type, params]);
    if (cache && this._cache.has(key)) return this._cache.get(key);
    const p = this.hass.callWS({ type, ...params });
    if (cache) this._cache.set(key, p);
    try {
      return await p;
    } catch (e) {
      this._cache.delete(key);
      throw e;
    }
  }
  async getInfo() {
    if (!this.info) {
      this.info = await this.ws("smoobu/info");
      if (Array.isArray(this.info.saisons) && this.info.saisons.length >= 2) setSeasons(this.info.saisons); // v1.18.0
      News.list = Array.isArray(this.info.neuigkeiten) ? this.info.neuigkeiten : []; // v1.18.0
      await News.load(this.hass);
    }
    return this.info;
  }
  subscribe(cb) {
    this.listeners.add(cb);
    if (!this._sub) this._openSub();
    return () => this.listeners.delete(cb);
  }
  // v1.18.0: nach Speichern der Einstellungen lädt die Integration neu – das alte Abo hängt am alten
  // Coordinator und meldet nichts mehr → schließen, neu öffnen und alle Karten neu laden
  resubscribe() {
    const old = this._sub;
    this._sub = null;
    old?.then((unsub) => unsub?.()).catch(() => { /* Verbindung schon zu */ });
    if (this.listeners.size) this._openSub();
    this.invalidate();
  }
  _openSub() {
    this._sub = this.hass.connection.subscribeMessage((ev) => {
      // v1.17.0: nur Antwortstatus geändert (auch von anderem Gerät) → Zähler neu zählen
      if (ev?.art === "nachrichten") { this.messagesChanged(); return; }
      // Neuer Datenstand → alle Zwischenergebnisse verwerfen und Karten neu laden
      this._cache.clear();
      this.info = null;
      this.listeners.forEach((l) => l());
    }, { type: "smoobu/subscribe" });
  }
  invalidate() {
    this._cache.clear();
    this.info = null;
    this.listeners.forEach((l) => l());
  }
  // v1.17.0: Antwortstatus geändert (keine Antwort nötig / rückgängig) → nur Zähler neu zählen,
  // ohne alle Karten neu zu laden (Posteingang behält Auswahl und Entwurf)
  onMessages(cb) {
    this.msgListeners.add(cb);
    return () => this.msgListeners.delete(cb);
  }
  messagesChanged() { this.msgListeners.forEach((l) => l()); }
  async service(service, data, returnResponse = false) {
    const r = await this.hass.callService("smoobu", service, data, undefined, true, returnResponse);
    this.invalidate();
    return r;
  }
}

// ---------------------------------------------------------------------------
// Gemeinsames Aussehen
// ---------------------------------------------------------------------------
const BASE_CSS = `
  /* v1.20.0: BETA-Kennzeichnung für alle Karten (Lexware); im Dialog zusätzlich in DIALOG_CSS */
  .beta { display: inline-block; margin-left: 6px; padding: 1px 6px; border-radius: 999px; font-size: .7rem; font-weight: 700;
    letter-spacing: .06em; vertical-align: 2px; color: var(--sm-warn); border: 1px solid var(--sm-warn);
    background: color-mix(in srgb, var(--sm-warn) 12%, transparent); }
  .lexlist { display: grid; gap: 0; font-size: .88rem; }
  .lexpos { display: grid; gap: 4px; padding: 6px 0; border-bottom: 1px solid var(--sm-line); }
  /* v1.18.0: „NEU“-Markierung + Hervorhebung beim Ansprung */
  .neu { display: inline-block; margin-left: 6px; padding: 1px 6px; border-radius: 999px; font-size: .7rem; font-weight: 700; letter-spacing: .06em;
    vertical-align: 2px; color: var(--sm-acc-ink); background: var(--sm-accent); cursor: pointer; }
  .neu-flash { outline: 2px solid var(--sm-accent) !important; outline-offset: 3px; border-radius: 8px; transition: outline-color .6s; }
  :host([panel]) { padding-left: clamp(8px, 2vw, 28px); padding-right: clamp(8px, 2vw, 28px); }
  :host([panel]:last-child) { padding-bottom: 24px; }
  :host { display: block; --sm-gap: 14px; --sm-r: 14px; --sm-rs: 10px; color: var(--sm-ink);
    font-family: ${FONT}; font-size: 15px; line-height: 1.45; -webkit-font-smoothing: antialiased; }
  * { box-sizing: border-box; }
  ha-card { padding: 18px 20px; overflow: hidden; background: var(--sm-surf); color: var(--sm-ink);
    border: 1px solid var(--sm-line); border-radius: var(--sm-r); box-shadow: none; font-family: ${FONT}; }
  h2 { margin: 0; font-size: 1.05rem; font-weight: 650; display: flex; align-items: center; gap: 8px; letter-spacing: -.005em; }
  h3 { margin: 18px 0 8px; font-size: .95rem; font-weight: 650; color: var(--sm-ink); }
  .sub { color: var(--sm-muted); font-size: .84rem; }
  .row { display: flex; gap: 10px; flex-wrap: wrap; align-items: center; }
  .legend.gloss { margin-top: 6px; font-size: .78rem; color: var(--sm-muted); gap: 4px 14px; }
  .legend.gloss b { color: var(--sm-ink); font-weight: 600; }
  .grow { flex: 1 1 auto; min-width: 0; }
  .head { display: flex; gap: 12px; flex-wrap: wrap; align-items: baseline; margin-bottom: 12px; }
  .head h2 { flex: 1 1 auto; }
  .grid { display: grid; gap: 0; grid-template-columns: repeat(auto-fill, minmax(170px, 1fr));
    border: 1px solid var(--sm-line); border-radius: var(--sm-r); overflow: hidden; }
  .tile { padding: 12px 16px; min-width: 0; border-right: 1px solid var(--sm-line); border-bottom: 1px solid var(--sm-line); margin: 0 -1px -1px 0; }
  .tile .l { font-size: .82rem; color: var(--sm-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .tile .v { font-size: 1.45rem; font-weight: 650; margin-top: 2px; white-space: nowrap; letter-spacing: -.02em;
    display: flex; align-items: baseline; gap: 8px; flex-wrap: wrap; }
  .tile .s { font-size: .8rem; color: var(--sm-muted); margin-top: 2px; }
  .delta { font-size: .74rem; font-weight: 650; padding: 1px 6px; border-radius: 6px; white-space: nowrap; letter-spacing: 0; }
  .delta.up { color: var(--sm-good); background: color-mix(in srgb, var(--sm-good) 14%, transparent); }
  .delta.down { color: var(--sm-bad); background: color-mix(in srgb, var(--sm-bad) 14%, transparent); }
  .delta.flat { color: var(--sm-muted); }
  .chip { display: inline-flex; align-items: center; gap: 6px; padding: 5px 12px; border-radius: 999px;
    border: 1px solid var(--sm-line); background: var(--sm-surf); color: var(--sm-ink); cursor: pointer; font: inherit; font-size: .84rem; }
  .chip:hover { border-color: color-mix(in srgb, var(--sm-ink) 30%, transparent); }
  .chip[aria-pressed="true"] { background: var(--sm-ink); border-color: var(--sm-ink); color: var(--sm-surf); }
  .dot { width: 10px; height: 10px; border-radius: 3px; display: inline-block; flex: none; }
  .badge { display: inline-flex; align-items: center; gap: 5px; font-size: .78rem; font-weight: 600; padding: 2px 9px; border-radius: 999px;
    background: var(--sm-surf2); border: 1px solid var(--sm-line); white-space: nowrap; }
  .badge.good { background: color-mix(in srgb, var(--sm-good) 13%, transparent); color: var(--sm-good); border-color: transparent; }
  .badge.bad { background: color-mix(in srgb, var(--sm-bad) 13%, transparent); color: var(--sm-bad); border-color: transparent; }
  .badge.warn { background: color-mix(in srgb, var(--sm-warn) 16%, transparent); color: var(--sm-warn); border-color: transparent; }
  .ak { display: inline-grid; place-items: center; min-width: 26px; height: 19px; padding: 0 5px; border-radius: 5px; font-size: .7rem;
    font-weight: 700; font-style: normal; background: var(--sm-surf2); border: 1px solid var(--sm-line); color: var(--sm-ink);
    letter-spacing: .02em; margin-left: 7px; vertical-align: 1px; }
  select, input, textarea { font: inherit; font-size: .9rem; color: var(--sm-ink); background: var(--sm-surf);
    border: 1px solid var(--sm-line); border-radius: var(--sm-rs); padding: 7px 10px; }
  select:focus, input:focus, textarea:focus { outline: 2px solid color-mix(in srgb, var(--sm-accent) 45%, transparent); outline-offset: 0; }
  input[type=date], input[type=time] { color-scheme: var(--sm-scheme); }
  textarea { width: 100%; min-height: 76px; resize: vertical; line-height: 1.45; }
  button.btn, a.btn { font: inherit; font-size: .86rem; font-weight: 600; border: 1px solid transparent; border-radius: 999px; padding: 7px 15px;
    cursor: pointer; background: var(--sm-accent); color: var(--sm-acc-ink); display: inline-flex; align-items: center; gap: 6px; }
  button.btn.flat, a.btn.flat { background: none; color: var(--sm-accent); border-color: var(--sm-line); }
  button.btn.flat:hover, a.btn.flat:hover { border-color: var(--sm-accent); }
  button.btn.danger { background: var(--sm-bad); color: var(--sm-on-bad); }
  button.btn:disabled { opacity: .5; cursor: default; }
  button:focus-visible, .chip:focus-visible { outline: 2px solid var(--sm-accent); outline-offset: 2px; }
  table { width: 100%; border-collapse: collapse; font-size: .86rem; }
  th, td { padding: 8px 10px; text-align: left; border-bottom: 1px solid var(--sm-line); white-space: nowrap; }
  th { font-weight: 600; color: var(--sm-muted); font-size: .78rem; cursor: pointer; user-select: none; background: var(--sm-surf2); }
  th:first-child { border-top-left-radius: var(--sm-rs); } th:last-child { border-top-right-radius: var(--sm-rs); }
  td.n, th.n { text-align: right; } /* Schibsted: Tabellenziffern hätten breite Satzzeichen */
  tr.click { cursor: pointer; } tr.click:hover td { background: var(--sm-surf2); }
  tfoot td { font-weight: 650; border-bottom: none; border-top: 2px solid var(--sm-line); }
  .scroll { overflow-x: auto; -webkit-overflow-scrolling: touch; }
  .empty { color: var(--sm-muted); padding: 18px 0; text-align: center; }
  .err { color: var(--sm-bad); padding: 8px 0; }
  .list > div { padding: 10px 0; border-bottom: 1px solid var(--sm-line); display: flex; gap: 12px; align-items: center; }
  .list > div:last-child { border-bottom: none; }
  .list .click { cursor: pointer; } .list .click:hover b { color: var(--sm-accent); }
  .muted { color: var(--sm-muted); }
  a { color: var(--sm-accent); }
  ha-icon { --mdc-icon-size: 18px; }
  .toolbar { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; margin: 4px 0 12px; }
  .seg { display: inline-flex; border: 1px solid var(--sm-line); border-radius: 999px; padding: 3px; background: var(--sm-surf); }
  .seg button { border: none; background: none; padding: 5px 12px; font: inherit; font-size: .84rem; cursor: pointer; color: var(--sm-muted); border-radius: 999px; }
  .seg button[aria-pressed="true"] { background: var(--sm-ink); color: var(--sm-surf); font-weight: 600; }
  .lnk { color: var(--sm-accent); font-size: .86rem; font-weight: 500; cursor: pointer; background: none; border: 0; font-family: inherit; padding: 0; }
  .lnk:hover { text-decoration: underline; }
  :focus-visible { outline: 2px solid var(--sm-accent); outline-offset: 2px; }
  @media (max-width: 700px) {
    ha-card { padding: 16px 14px; }
    .grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .tile { padding: 11px 12px; } .tile .v { font-size: 1.25rem; }
  }
  .legend span { white-space: normal !important; }
  /* Finger statt Maus: größere Tippflächen */
  @media (pointer: coarse) {
    button.btn, a.btn, select, input:not([type=checkbox]):not([type=radio]) { min-height: 40px; }
    .chip, .seg button, .tchips button { min-height: 36px; }
    .step { width: 38px !important; height: 38px !important; }
    .lnk { padding: 8px 4px; }
    .btn.mini { min-height: 34px !important; }
    .sw { overflow: visible; } .sw::before { content: ""; position: absolute; inset: -8px; }
    summary { padding: 8px 0; }
  }
  @media (prefers-reduced-motion: reduce) { * { transition: none !important; animation: none !important; } }
`;

function toast(msg) {
  const el = document.createElement("div");
  const p = PAL[DARK ? "dark" : "light"];
  el.style.cssText = `position:fixed;left:50%;bottom:24px;transform:translateX(-50%);background:${p.ink};color:${p.surf};` +
    `padding:10px 18px;border-radius:999px;z-index:10003;font:500 14px ${FONT};box-shadow:0 6px 24px rgba(0,0,0,.25)`;
  el.textContent = msg;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 3500);
}

// ---------------------------------------------------------------------------
// Basisklasse aller Karten
// ---------------------------------------------------------------------------
// ---------------------------------------------------------------------------
// v1.18.0 (Wunsch Betreiber 20.11.2026): „Was ist neu“ + neue Einstellungen (Backend neuigkeiten.py, smoobu/info)
// Gelesen je HA-Benutzer im Benutzerprofil (frontend/user_data „smoobu_neu_gesehen“), localStorage als
// Zwischenspeicher. Sprungziel über sessionStorage: die Zielseite scrollt zur Stelle (sel) und hebt sie hervor,
// die Einstellungs-Karte öffnet vorher den passenden Reiter (tab).
// ---------------------------------------------------------------------------
const NEWS_KEY = "smoobu_neu_gesehen";
const News = {
  list: [], seen: new Set(), hass: null, sync: null,
  load(hass) {
    try { JSON.parse(lsGet(NEWS_KEY, "[]")).forEach((x) => this.seen.add(x)); } catch (e) { /* egal */ }
    if (this.sync || !hass?.callWS) return this.sync || Promise.resolve();
    this.hass = hass;
    this.sync = hass.callWS({ type: "frontend/get_user_data", key: NEWS_KEY }).then((r) => {
      if (Array.isArray(r?.value)) r.value.forEach((x) => this.seen.add(x));
    }).catch(() => { /* ohne user_data nur lokal */ });
    return this.sync;
  },
  unseen(art) { return this.list.filter((n) => !this.seen.has(n.id) && (!art || n.art === art)); },
  get(id) { return this.list.find((n) => n.id === id); },
  mark(ids) {
    ids.forEach((x) => this.seen.add(x));
    const v = [...this.seen];
    lsSet(NEWS_KEY, JSON.stringify(v));
    this.hass?.callWS({ type: "frontend/set_user_data", key: NEWS_KEY, value: v }).catch(() => {});
    window.dispatchEvent(new CustomEvent("smoobu-news"));
  },
  title(n) { return LANG !== "de" && n.titel_en ? n.titel_en : n.titel; },
  text(n) { return LANG !== "de" && n.text_en ? n.text_en : n.text; },
};
const NewsTarget = {
  set(v) { try { sessionStorage.setItem("smoobu-neu-ziel", JSON.stringify(v)); } catch (e) { /* egal */ } },
  peek() { try { return JSON.parse(sessionStorage.getItem("smoobu-neu-ziel") || "null"); } catch (e) { return null; } },
  clear() { try { sessionStorage.removeItem("smoobu-neu-ziel"); } catch (e) { /* egal */ } },
};
// Zur Stelle einer Neuerung springen: als gelesen merken, Ziel setzen, Ansicht wechseln (HA-Navigation)
function gotoNews(id) {
  const n = News.get(id);
  if (!n) return;
  News.mark([id]);
  NewsTarget.set({ sel: n.sel, tab: n.tab || null, t: Date.now() });
  const parts = location.pathname.split("/").filter(Boolean);
  const path = `/${parts[0] || "lovelace"}/${n.seite}`;
  if (location.pathname !== path) {
    history.pushState(null, "", path);
    window.dispatchEvent(new CustomEvent("location-changed", { detail: { replace: false } }));
  } else window.dispatchEvent(new CustomEvent("smoobu-news"));
}
// Kleine „NEU“-Markierung an der Stelle selbst (verschwindet, sobald gelesen; Klick = gelesen)
function neuBadge(id) {
  const n = News.get(id);
  if (!n || News.seen.has(id)) return "";
  return `<span class="neu" data-news-seen="${esc(id)}" title="${esc(`${News.title(n)}: ${News.text(n)}`)}">${t("NEU")}</span>`;
}
// Nach dem Zeichnen jeder Karte: gemerktes Sprungziel anspringen (max. 20 s alt), Links/Markierungen binden
function applyNews(card, root) {
  root.querySelectorAll("[data-news-go]").forEach((el) => el.addEventListener("click", (e) => { e.stopPropagation(); gotoNews(el.dataset.newsGo); }));
  root.querySelectorAll("[data-news-seen]").forEach((el) => el.addEventListener("click", (e) => { e.stopPropagation(); News.mark([el.dataset.newsSeen]); }));
  const tgt = NewsTarget.peek();
  if (!tgt?.sel || Date.now() - (tgt.t || 0) > 20000) return;
  const el = root.querySelector(tgt.sel);
  if (!el || el.closest?.(".tabs")) return;
  NewsTarget.clear();
  requestAnimationFrame(() => {
    el.scrollIntoView({ behavior: "smooth", block: "center" });
    el.classList.add("neu-flash");
    setTimeout(() => el.classList.remove("neu-flash"), 2600);
  });
}

class SmoobuCard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._state = {};
    this._data = null;
    this._error = null;
    this._loading = false;
  }
  setConfig(config) {
    this._config = { ...(this.constructor.defaults || {}), ...(config || {}) };
    this._state = { ...this._state, ...(this.constructor.initialState?.(this._config) || {}) };
    if (this._hass) this._reload();
  }
  set hass(hass) {
    const first = !this._hass;
    this._hass = hass;
    LANG = (hass.locale?.language || hass.language || "de").startsWith("de") ? "de" : "en";
    this.store = SmoobuStore.get(hass);
    if (first) {
      this._listen();
      this._reload();
    } else {
      // „System“: HA-Dunkelmodus hat gewechselt → neu zeichnen
      if (this._data && Theme.dark(hass) !== this.hasAttribute("dark")) this.render();
      this.onHass?.();
    }
  }
  get hass() { return this._hass; }
  // Daten, Hell/Dunkel und Wohnungsauswahl abonnieren (v1.15.0: Modus + Wohnung je Gerät)
  _listen() {
    const offData = this.store.subscribe(() => this._reload());
    const onTheme = () => this.render();
    const onApt = () => { if (!this._config?.apartment_id) { this._data = null; this._reload(); } };
    Theme.listeners.add(onTheme);
    AptSel.listeners.add(onApt);
    const onNews = () => { if (this._data) this.render(); }; // v1.18.0: NEU-Markierungen/Sprungziel aktualisieren
    window.addEventListener("smoobu-news", onNews);
    this._unsub = () => { offData(); Theme.listeners.delete(onTheme); AptSel.listeners.delete(onApt); window.removeEventListener("smoobu-news", onNews); };
  }
  disconnectedCallback() { this._unsub?.(); this._unsub = null; this._hass && (this._rebind = true); }
  connectedCallback() {
    if (this._rebind && this._hass) { this._rebind = false; this._listen(); this._reload(); }
  }
  // Ziel der Abfragen: feste Wohnung aus der Kartenkonfig, sonst (ab 2 Wohnungen) die Auswahl
  // im Kopf („alle“ oder eine Wohnung), sonst die erste Wohnung (Verhalten bis v1.14).
  get target() {
    const t = {};
    if (this._config?.entry_id) t.entry_id = this._config.entry_id;
    if (this._config?.apartment_id) { t.apartment_id = Number(this._config.apartment_id); return t; }
    const ws = this.store?.info?.wohnungen || [];
    if (ws.length > 1) {
      const v = AptSel.value;
      t.apartment_id = v === ALL || !ws.some((w) => w.apartment_id === v) ? ALL : v;
    }
    return t;
  }
  get multi() { return this.target.apartment_id === ALL; }
  async apartment() {
    const info = await this.store.getInfo();
    const id = this.target.apartment_id;
    if (id === ALL) return allApartment(info);
    return info.wohnungen.find((w) => id === undefined || w.apartment_id === id) || info.wohnungen[0];
  }
  async _reload() {
    if (!this._hass || !this._config) return;
    const token = (this._token = Symbol());
    this._loading = true;
    if (!this._data) this.render();
    try {
      const data = await this.load();
      if (token !== this._token) return;
      this._data = data;
      this._error = null;
    } catch (e) {
      if (token !== this._token) return;
      this._error = e?.message || String(e);
    }
    this._loading = false;
    this.render();
  }
  setState(patch, reload = false) {
    this._state = { ...this._state, ...patch };
    reload ? this._reload() : this.render();
  }
  render() {
    // v1.18.0: Sprungziel mit Reiter (Einstellungs-Karte) – Reiter vor dem Zeichnen setzen
    const nt = this.constructor.newsTabs ? NewsTarget.peek() : null;
    if (nt?.tab && this._state && this._state.tab !== nt.tab && Date.now() - (nt.t || 0) < 20000) this._state.tab = nt.tab;
    const body = this._error
      ? (/Keine Berechtigung/.test(this._error) ? `<div class="empty">🔒 ${esc(t(this._error))}</div>` : `<div class="err">${t("Fehler")}: ${esc(this._error)}</div>`)
      : this._data ? this.body(this._data) : `<div class="empty">${t("Laden …")}</div>`;
    const scroll = this.shadowRoot.querySelector(".scroll")?.scrollLeft;
    DARK = Theme.dark(this._hass);
    this.toggleAttribute("dark", DARK);
    this.toggleAttribute("panel", this.inPanelView());
    const vars = `:host { ${CSS_VARS(PAL[DARK ? "dark" : "light"])} --sm-scheme: ${DARK ? "dark" : "light"}; }`;
    this.shadowRoot.innerHTML = `<style>${vars}${BASE_CSS}${this.constructor.css || ""}</style><ha-card>${body}</ha-card>`;
    if (scroll) { const s = this.shadowRoot.querySelector(".scroll"); if (s) s.scrollLeft = scroll; }
    this.bind?.(this.shadowRoot);
    a11y(this.shadowRoot);
    if (this._data) applyNews(this, this.shadowRoot); // v1.18.0
  }
  // v1.15.1: In Panel-Ansichten liegen die Karten ohne Rand am Fensterrand → Seitenabstand selbst setzen
  inPanelView() {
    if (this._panel !== undefined) return this._panel;
    let n = this;
    for (let i = 0; i < 40 && n; i++) {
      n = n.parentNode || n.host;
      if (n?.localName === "hui-panel-view") return (this._panel = true);
      if (n?.localName === "hui-sections-view" || n?.localName === "hui-masonry-view") return (this._panel = false);
    }
    return false; // noch nicht eingehängt: beim nächsten Rendern erneut prüfen
  }
  $(sel) { return this.shadowRoot.querySelector(sel); }
  $$(sel) { return [...this.shadowRoot.querySelectorAll(sel)]; }
  openBooking(id) { SmoobuBookingDialog.open(this._hass, id, this.target); }
  // Wohnungskürzel nur in der Gesamtansicht zeigen
  code(b) { return this.multi ? codeTag(aptCode(this.store.info, b.wohnung_id)) : ""; }
  getCardSize() { return 6; }
  getGridOptions() { return { columns: 12, min_columns: 6 }; }
}

// Schmales Fenster (Handy) – für Diagramme und Listenlängen, die CSS allein nicht lösen kann
const isNarrow = () => window.matchMedia?.("(max-width: 700px)").matches || false;
// Schriftfarbe auf Akzent-Mischungen (Heatmaps, Saisonleiste): a = Anteil Akzentfarbe 0…1, mindestens gut lesbar
const heatInk = (a) => (a > (DARK ? 0.56 : 0.86) ? `color:${DARK ? "#000" : "#fff"};` : `color:${DARK ? "#fff" : "#000"};`);
// Reiterzeile am Handy: aktiven Reiter sichtbar machen (die Zeile wird bei jedem Zeichnen neu aufgebaut)
function showActiveTab(nav, sel) {
  const on = nav?.querySelector(sel);
  if (on && nav.scrollWidth > nav.clientWidth) nav.scrollLeft = on.offsetLeft - nav.offsetLeft - (nav.clientWidth - on.offsetWidth) / 2;
}
// Bedienung ohne Maus: Felder ohne Beschriftung benennen, anklickbare Zeilen fokussierbar machen (Enter/Leertaste)
const CLICKABLE = "tr.click, .li.click, .ev.click, .item, .guest[data-id], .aptrow, .bar[data-id], .ex.click";
function a11y(root) {
  root.querySelectorAll("input, select, textarea").forEach((el) => {
    if (el.type === "hidden" || el.getAttribute("aria-label") || el.title || el.labels?.length) return;
    const row = el.closest("tr"), fld = el.closest(".fld")?.querySelector("label");
    const name = (row?.cells?.[0]?.textContent || fld?.textContent || el.placeholder || "").trim().replace(/\s+/g, " ").slice(0, 80);
    if (name) el.setAttribute("aria-label", name);
  });
  root.querySelectorAll(CLICKABLE).forEach((el) => { if (!el.hasAttribute("tabindex")) el.tabIndex = 0; });
  if (root._a11y) return;
  root._a11y = true;
  root.addEventListener("keydown", (e) => {
    if ((e.key === "Enter" || e.key === " ") && e.target.matches?.(CLICKABLE)) { e.preventDefault(); e.target.click(); }
  });
}
// Kleine Bausteine
// Richtung einer Nachricht eindeutig beschriften (v1.14.0): typ 1 = vom Gast, 2 = an den Gast
function dirLabel(m) {
  const typ = Number(m.typ);
  return typ === 1 ? `← ${t("Vom Gast")}` : typ === 2 ? `→ ${t("An den Gast")}` : "•";
}
function tile(label, value, sub = "", extra = "") {
  return `<div class="tile">${extra}<div class="l">${esc(label)}</div><div class="v">${value}</div>${sub ? `<div class="s">${sub}</div>` : ""}</div>`;
}
function periodSelect(value, custom = true) {
  const opts = Object.entries(PERIOD_LABEL).map(([k, v]) => `<option value="${k}" ${k === value ? "selected" : ""}>${t(v)}</option>`).join("");
  return `<select data-k="period">${opts}${custom ? `<option value="custom" ${value === "custom" ? "selected" : ""}>${t("Benutzerdefiniert")}</option>` : ""}</select>`;
}
function channelChips(apt, selected, colors = {}) {
  const sel = new Set(selected || []);
  const all = !sel.size;
  const chips = [`<button class="chip" data-ch="" aria-pressed="${all}">${t("Alle")}</button>`,
    `<button class="chip" data-ch="Direkt" aria-pressed="${sel.has("Direkt")}">${t("Direkt")}</button>`,
    `<button class="chip" data-ch="Portale" aria-pressed="${sel.has("Portale")}">${t("Portale")}</button>`];
  for (const ch of apt.kanaele) {
    chips.push(`<button class="chip" data-ch="${esc(ch.name)}" aria-pressed="${sel.has(ch.name)}"><span class="dot" style="background:${chColor(ch.name)}"></span>${esc(chn(ch.name))}</button>`);
  }
  return chips.join("");
}
function toggleChannel(list, ch) {
  if (!ch) return [];
  const s = new Set(list || []);
  s.has(ch) ? s.delete(ch) : s.add(ch);
  return [...s];
}

// Zitierten E-Mail-Verlauf in Gastantworten abschneiden (bleibt per Klick sichtbar)
// Nachrichten neueste zuerst (v1.12.1): Das Backend liefert den Verlauf nach
// Smoobu-Nachrichten-ID aufsteigend (= chronologisch). Sortiert wird nach ID absteigend
// statt nach Zeitstempel, weil Safari/iOS Smoobus Format „JJJJ-MM-TT hh:mm:ss“ nicht
// sicher parst. Ohne ID entscheidet die umgekehrte Lieferreihenfolge (stabil).
const newestFirst = (list) => (list || []).map((m, i) => [m, i])
  .sort((a, b) => ((Number(b[0].id) || 0) - (Number(a[0].id) || 0)) || (b[1] - a[1]))
  .map((x) => x[0]);
const QUOTE_RE = /(\n|^)\s*-{3,}\s*(Ursprüngliche Nachricht|Original Message|Original-Nachricht)|Von meinem(\/meiner)? [^\n]{0,40}gesendet|Sent from my|(\n|^)\s*(Am .{6,60} schrieb |On .{6,80} wrote:)/i;
function msgHtml(text) {
  const s = String(text || "");
  const m = s.match(QUOTE_RE);
  if (!m || m.index < 3) return esc(s.trim());
  return `${esc(s.slice(0, m.index).trim())}<details><summary class="muted">…</summary>${esc(s.slice(m.index).trim())}</details>`;
}

// Freie Lücken zwischen Belegungen (inkl. Sperrzeiten) + Prüfung gegen Mindestaufenthalt
// Alle freien Zeiträume, die in den nächsten `days` Tagen beginnen – auch lange und solche ohne Folgebuchung (offen = true).
// findGaps (unten) liefert dagegen nur kurze Lücken zwischen zwei Belegungen.
function freePeriods(bookings, rates, startIso, days, horizon = 180) { // 180 = so weit lädt die Übersicht Buchungen
  const busy = bookings.filter((b) => !b.storniert && b.abreise > startIso).sort((a, b) => a.anreise.localeCompare(b.anreise));
  const last = iso(addDays(D(startIso), days)), far = iso(addDays(D(startIso), horizon));
  const out = [];
  let from = startIso;
  const add = (bis, offen) => {
    const n = nightsBetween(from, bis), r = rates?.[from] || {}, min = r.min_length_of_stay ?? null;
    if (n > 0 && from < last) out.push({ von: from, bis, naechte: n, offen, min, preis: r.price ?? null, buchbar: offen || min === null || min <= n });
  };
  for (const b of busy) { if (b.anreise > from) add(b.anreise, false); if (b.abreise > from) from = b.abreise; }
  if (from < far) add(far, true);
  return out;
}
function findGaps(bookings, rates, startIso, days, maxLen = 21) {
  const occ = new Set();
  for (const b of bookings) {
    if (b.storniert) continue;
    for (let d = D(b.anreise); d < D(b.abreise); d = addDays(d, 1)) occ.add(iso(d));
  }
  const gaps = [];
  const start = D(startIso);
  let d = start;
  const end = addDays(start, days);
  while (d < end) {
    if (occ.has(iso(d))) { d = addDays(d, 1); continue; }
    const from = d;
    while (d < addDays(end, maxLen) && !occ.has(iso(d))) d = addDays(d, 1);
    const len = Math.round((d - from) / 86400000);
    // Nur echte Lücken: danach folgt wieder eine Belegung, nicht zu lang
    if (occ.has(iso(d)) && len <= maxLen) {
      const r = rates?.[iso(from)] || {};
      const minStay = r.min_length_of_stay ?? null;
      gaps.push({ von: iso(from), bis: iso(d), naechte: len, min: minStay, preis: r.price ?? null,
        buchbar: minStay === null || minStay <= len });
    }
  }
  return gaps;
}

// Uhrzeit „16:00“ → „16 Uhr“, „16:30“ → „16:30 Uhr“
function uhr(s) {
  if (!s) return "";
  const [h, m] = String(s).slice(0, 5).split(":");
  if (LANG !== "de") return `${Number(h)}:${m || "00"}`;
  return m && m !== "00" ? `${Number(h)}:${m} Uhr` : `${Number(h)} Uhr`;
}
// „Sa, 21.11.26“ – deutsche Wochentage ohne Punkt (toLocaleDateString liefert „Sa.,“), Jahr zweistellig
const WD_DE = ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"];
const fdowLong = (s) => {
  if (!s) return "–";
  const d = D(String(s).slice(0, 10));
  return LANG === "de" ? `${WD_DE[d.getDay()]}, ${String(d.getDate()).padStart(2, "0")}.${String(d.getMonth() + 1).padStart(2, "0")}.${String(d.getFullYear()).slice(-2)}`
    : fdate(s, { weekday: "short", day: "2-digit", month: "2-digit", year: "2-digit" });
};
const monthName = (iso10) => D(iso10).toLocaleDateString(locale(), { month: "long" });
const plural = (n, one, many) => `${num(n)} ${n === 1 ? one : many}`;
const daysWord = (n) => (n === 0 ? t("heute") : n === 1 ? t("morgen") : `in ${n} ${t("Tagen")}`);

// Verlauf als kleine Linie (12 Werte); leer bei zu wenig Daten
// Verlauf als kleine Linie (v1.15.2: optional mit blasser Vergleichslinie, z. B. Vorjahr).
// Beide Linien teilen sich Skala und Zeitachse (Länge = längere Reihe), damit die Lage vergleichbar ist.
function sparkline(values, compare = null) {
  const clean = (a) => (a || []).map((x) => (x === null || x === undefined || isNaN(x) ? null : Number(x)));
  const v = clean(values), c = clean(compare);
  const n = Math.max(v.length, c.length);
  const all = [...v, ...c].filter((x) => x !== null);
  if (v.filter((x) => x !== null).length < 2 || n < 2) return `<div class="spark"></div>`;
  const W = 120, H = 30;
  const lo = Math.min(...all), hi = Math.max(...all);
  const pt = (x, i) => [(i / (n - 1)) * W, H - 3 - ((x - lo) / (hi - lo || 1)) * (H - 6)];
  const line = (a) => a.map((x, i) => (x === null ? null : pt(x, i))).filter(Boolean).map((p) => p.map((q) => q.toFixed(1)).join(",")).join(" ");
  const last = v.map((x, i) => [x, i]).filter(([x]) => x !== null).pop();
  const [lx, ly] = pt(last[0], last[1]);
  const cmp = c.filter((x) => x !== null).length >= 2 ? `<polyline class="cmp" points="${line(c)}"/>` : "";
  return `<svg class="spark" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">${cmp}
    <polyline points="${line(v)}"/><circle cx="${lx.toFixed(1)}" cy="${ly.toFixed(1)}" r="2.6"/></svg>`;
}

// „9:00“ / „17:30:00“ → „09:00“ (vergleichbar als Text); leer → Ersatzwert
const hm = (s, dflt) => {
  const [h, m] = String(s || dflt || "00:00").slice(0, 5).split(":");
  return `${String(Number(h) || 0).padStart(2, "0")}:${String(Number(m) || 0).padStart(2, "0")}`;
};
// Aktuelle Uhrzeit „HH:MM“ in der Zeitzone von Home Assistant (nicht der des Browsers – Handy auf Reisen)
function nowHM(hass) {
  try {
    return new Intl.DateTimeFormat("de-DE", { hour: "2-digit", minute: "2-digit", hour12: false,
      timeZone: hass?.config?.time_zone || undefined }).format(new Date());
  } catch (e) { const d = new Date(); return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`; }
}

// Status einer Wohnung heute → kurze, präzise Sätze für den Kopf
// v1.17.1: uhrzeitgenau wie die Sensoren – ab Check-in-Zeit ist der anreisende Gast „aktuell“,
// ab Check-out-Zeit ist der abreisende Gast weg (vorher nur nach Datum: am Anreisetag blieb der Gast
// bis Mitternacht „Nächster Gast, heute“, z. B. bei Anreise 17:30)
function stayStatus(apt, bookings, today, now = "00:00") {
  const guests = bookings.filter((b) => !b.blockiert && !b.storniert).sort((a, b) => a.anreise.localeCompare(b.anreise));
  const staying = guests.find((b) => b.anreise < today && b.abreise > today);
  const arr = guests.find((b) => b.anreise === today);
  const dep = guests.find((b) => b.abreise === today);
  const next = guests.find((b) => b.anreise > today);
  const co = (b) => uhr(b?.check_out || apt.check_out || "11:00");
  const ci = (b) => uhr(b?.check_in || apt.check_in || "16:00");
  const gap = (from, b) => (b ? nightsBetween(from, b.anreise) : null);
  const after = (from, b) => {
    if (!b) return t("Danach keine Buchung in den nächsten 6 Monaten.");
    const n = gap(from, b);
    return n === 0 ? `Direkt danach kommt ${esc(b.gast)}.`
      : `Danach ${plural(n, "Nacht", "Nächte")} frei, nächste Anreise ${fdowLong(b.anreise)} (${esc(b.gast)}).`;
  };
  // Uhrzeit-Grenzen (Standard wie oben: Check-in 16:00, Check-out 11:00)
  const arrived = arr && now >= hm(arr.check_in || apt.check_in, "16:00");
  const departed = dep && now >= hm(dep.check_out || apt.check_out, "11:00");
  const stay = (b) => `${plural(b.naechte, "Nacht", "Nächte")} bis ${fdowLong(b.abreise)}`;
  const ev = { arr, dep, arrived: !!arrived, departed: !!departed }; // für die Kurztexte der Mehr-Wohnungen-Ansicht
  if (arr && dep) return { key: "chg", ev, pill: t("Gästewechsel"), title: t("Gästewechsel heute"),
    current: arrived ? arr : departed ? null : dep, next: arrived ? next : arr,
    text: arrived ? `${esc(dep.gast)} ist abgereist, ${esc(arr.gast)}${arr.hund ? " 🐕" : ""} ist seit ${ci(arr)} da, ${stay(arr)}.`
      : departed ? `${esc(dep.gast)} ist abgereist, ${esc(arr.gast)}${arr.hund ? " 🐕" : ""} kommt um ${ci(arr)}. Reinigung dazwischen.`
      : `${esc(dep.gast)} reist bis ${co(dep)} ab, ${esc(arr.gast)}${arr.hund ? " 🐕" : ""} kommt um ${ci(arr)}. Reinigung dazwischen.` };
  if (dep) return { key: "dep", ev, pill: t("Abreise"), title: t("Abreise heute"), current: departed ? null : dep, next,
    text: `${esc(dep.gast)} ${departed ? "ist abgereist" : `reist bis ${co(dep)} ab`}. ${after(today, next)}` };
  if (arr) return { key: "arr", ev, pill: t("Anreise"), title: t("Anreise heute"), current: arrived ? arr : null, next: arrived ? next : arr,
    text: arrived ? `${esc(arr.gast)}${arr.hund ? " 🐕" : ""} ist seit ${ci(arr)} da, ${stay(arr)}.`
      : `${esc(arr.gast)}${arr.hund ? " 🐕" : ""} kommt um ${ci(arr)}, ${stay(arr)}.` };
  if (staying) return { key: "occ", pill: t("Belegt"), title: `${t("Belegt bis")} ${fdowLong(staying.abreise)}`, current: staying, next,
    text: `${esc(staying.gast)} reist am ${fdowLong(staying.abreise)} bis ${co(staying)} ab. ${after(staying.abreise, next)}` };
  if (next) return { key: "free", pill: t("Frei"), title: `${t("Frei bis")} ${fdowLong(next.anreise)}`, current: null, next,
    text: `${esc(next.gast)}${next.hund ? " 🐕" : ""} kommt ${daysWord(nightsBetween(today, next.anreise))} um ${ci(next)}, ${plural(next.naechte, "Nacht", "Nächte")}. Bis dahin ${plural(gap(today, next), "Nacht", "Nächte")} frei.` };
  return { key: "free", pill: t("Frei"), title: t("Frei"), current: null, next: null, text: t("Keine Buchung in den nächsten 6 Monaten.") };
}

// ===========================================================================
// Übersicht (v1.15.0 neu gestaltet)
// ===========================================================================
class SmoobuOverviewCard extends SmoobuCard {
  // kalender_path (v1.18.0b8, vorher belegung_path ab v1.17.1): Seite mit dem Kalender für „Anpassen“ bei
  // nicht buchbaren Lücken; "" = kein Button. Eine alte Option belegung_path gilt weiter (siehe kalenderPath)
  static defaults = { title: "", entities: [], upcoming: 5, gap_days: 60, band_days: 42 };
  // Pfad der Kalender-Seite: neue Option vor alter; ohne beide Standard „smoobu-kalender“
  get kalenderPath() {
    const c = this._config;
    return c.kalender_path ?? c.belegung_path ?? "smoobu-kalender";
  }
  // v1.17.1: Status hängt jetzt an der Uhrzeit (Check-in/-out). Ohne neue Daten zeichnet die Karte nicht neu –
  // ein offenes Tablet bliebe sonst bis zum nächsten Datenabruf auf „Anreise um 17:30“ stehen. Daher jede
  // Minute prüfen und nur neu zeichnen, wenn sich aktueller/nächster Gast einer Wohnung tatsächlich ändert.
  _statusSig() {
    const d = this._data;
    if (!d?.apts) return "";
    const now = nowHM(this._hass);
    return d.apts.map((w) => {
      const s = stayStatus(w, (d.bookings || []).filter((b) => !d.apts[1] || b.wohnung_id === w.apartment_id), d.today, now);
      return `${s.key}:${s.current?.id || ""}:${s.next?.id || ""}:${!!s.text && s.text.length}`;
    }).join("|");
  }
  _listen() {
    super._listen();
    let last = this._statusSig();
    const timer = setInterval(() => {
      const sig = this._statusSig();
      if (sig && sig !== last) { last = sig; this.render(); }
    }, 60000);
    const base = this._unsub;
    this._unsub = () => { base?.(); clearInterval(timer); };
  }
  static css = `
    /* v1.18.0: Aufgaben-Board „Wartet auf dich“ */
    .tchips { display: flex; gap: 4px; flex-wrap: wrap; margin: 0 0 10px; }
    .tchips button { border: 1px solid var(--sm-line); background: none; font: inherit; font-size: .8rem; padding: 4px 10px; border-radius: 999px; cursor: pointer; color: var(--sm-muted); }
    .tchips button[aria-pressed="true"] { background: var(--sm-accent); border-color: var(--sm-accent); color: var(--sm-acc-ink); }
    .tchips button b { font-weight: 700; margin-left: 2px; }
    .todo .tcat { display: inline-block; font-size: .7rem; font-weight: 650; text-transform: uppercase; letter-spacing: .04em; color: var(--sm-muted); margin-bottom: 2px; }
    .todo .tact { display: inline-flex; gap: 10px; margin-left: auto; font-size: .78rem; }
    .todo .tact .lnk { color: var(--sm-muted); }

    :host { padding-top: 4px; }
    ha-card { background: none; border: 0; padding: 0; overflow: visible; }
    .panel { background: var(--sm-surf); border: 1px solid var(--sm-line); border-radius: var(--sm-r); padding: 18px 20px; min-width: 0; }
    .ph { display: flex; justify-content: space-between; align-items: baseline; gap: 12px; margin-bottom: 10px; flex-wrap: wrap; }
    /* Kopf: Aussage links, Gäste bzw. Wohnungen rechts */
    .hero { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.15fr); gap: 26px; margin-bottom: var(--sm-gap); }
    @media (max-width: 1000px) { .hero { grid-template-columns: 1fr; } }
    .h-state { display: flex; gap: 12px; align-items: center; color: var(--sm-muted); font-size: .92rem; margin-bottom: 8px; }
    .pill { font-weight: 650; font-size: .8rem; padding: 3px 10px; border-radius: 999px; white-space: nowrap; }
    .pill.occ, .pill.dep { background: color-mix(in srgb, var(--sm-warn) 13%, transparent); color: var(--sm-warn); }
    .pill.chg, .pill.arr { background: color-mix(in srgb, var(--sm-bad) 14%, transparent); color: var(--sm-bad); }
    .pill.free { background: color-mix(in srgb, var(--sm-good) 14%, transparent); color: var(--sm-good); }
    .hero h1 { margin: 0; font-size: clamp(30px, 3.4vw, 44px); line-height: 1.06; font-weight: 650; letter-spacing: -.025em; }
    .lead { margin: 12px 0 0; font-size: 1.12rem; line-height: 1.45; max-width: 46ch; }
    .lead2 { margin: 6px 0 0; font-size: .98rem; color: var(--sm-muted); max-width: 52ch; }
    .events { display: flex; gap: 8px; flex-wrap: wrap; margin-top: 16px; }
    .ev { display: inline-flex; gap: 6px; align-items: center; font-size: .84rem; padding: 5px 12px; border-radius: 999px;
      background: var(--sm-surf); border: 1px solid var(--sm-line); cursor: default; }
    .ev.click { cursor: pointer; } .ev.click:hover { border-color: var(--sm-accent); }
    .ev.bad { border-color: color-mix(in srgb, var(--sm-bad) 45%, transparent); color: var(--sm-bad); font-weight: 650; }
    .ev ha-icon { --mdc-icon-size: 16px; color: var(--sm-muted); }
    .guests { display: grid; grid-template-columns: 1fr 1fr; gap: var(--sm-gap); }
    @media (max-width: 640px) { .guests { grid-template-columns: 1fr; } }
    .guest { background: var(--sm-surf); border: 1px solid var(--sm-line); border-radius: var(--sm-r); padding: 16px 18px 14px;
      display: flex; flex-direction: column; position: relative; overflow: hidden; cursor: pointer; min-width: 0; }
    .guest::before { content: ""; position: absolute; left: 0; top: 0; bottom: 0; width: 4px; background: var(--c); }
    .guest:hover { border-color: color-mix(in srgb, var(--c) 60%, var(--sm-line)); }
    .guest.none { cursor: default; color: var(--sm-muted); justify-content: center; }
    .guest.none::before { background: var(--sm-line); }
    .gl { font-size: .8rem; color: var(--sm-muted); }
    .gn { font-size: 1.25rem; font-weight: 650; margin: 3px 0 6px; letter-spacing: -.01em; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .gm { font-size: .86rem; color: var(--sm-muted); flex: 1; }
    .note { font-size: .82rem; margin-top: 8px; }
    .note.bad { color: var(--sm-bad); font-weight: 600; }
    .gf { display: flex; align-items: center; gap: 8px; font-size: .84rem; margin-top: 12px; padding-top: 10px; border-top: 1px solid var(--sm-line); }
    .gf b { margin-left: auto; font-size: .98rem; }
    .apts { padding: 4px 18px; }
    .aptrow { display: flex; gap: 14px; align-items: center; padding: 12px 0; border-bottom: 1px solid var(--sm-line); cursor: pointer; }
    .aptrow:last-child { border-bottom: 0; }
    .aptrow:hover b { color: var(--sm-accent); }
    .aptrow .ak { margin: 0; height: 24px; min-width: 32px; font-size: .74rem; }
    .aptrow .an { flex: 1; min-width: 0; display: flex; flex-direction: column; }
    .aptrow .an span { font-size: .84rem; color: var(--sm-muted); }
    /* Belegungsband: Balken von Tagesmitte (Anreise) bis Tagesmitte (Abreise) */
    .band { margin-bottom: var(--sm-gap); }
    .legend { display: flex; gap: 14px; flex-wrap: wrap; font-size: .8rem; color: var(--sm-muted); }
    .legend span { display: inline-flex; gap: 6px; align-items: center; }
    .hatch { background: repeating-linear-gradient(135deg, var(--sm-block) 0 2px, transparent 2px 5px); outline: 1px solid var(--sm-block); }
    .rib { min-width: 760px; }
    .rrow { display: grid; grid-template-columns: var(--lab, 0px) minmax(0, 1fr); align-items: center; }
    .rlab { display: flex; gap: 8px; align-items: center; font-size: .86rem; font-weight: 600; padding-right: 10px; white-space: nowrap; overflow: hidden; }
    .rlab .ak { margin: 0; }
    .rlab .nm { overflow: hidden; text-overflow: ellipsis; min-width: 0; }
    .cols { display: grid; grid-template-columns: repeat(var(--n), minmax(0, 1fr)); }
    .bars { display: grid; grid-template-columns: repeat(calc(var(--n) * 2), minmax(0, 1fr)); height: 52px; align-items: center; position: relative;
      background: repeating-linear-gradient(90deg, transparent 0 calc(100% / var(--n) - 1px), color-mix(in srgb, var(--sm-line) 75%, transparent) calc(100% / var(--n) - 1px) calc(100% / var(--n))); }
    .multi .bars { height: 44px; border-bottom: 1px solid var(--sm-line); }
    .mon { font-size: .76rem; font-weight: 650; color: var(--sm-muted); border-left: 1px solid var(--sm-line); padding-left: 5px; white-space: nowrap; height: 18px; }
    .day { text-align: center; padding: 4px 0 6px; display: flex; flex-direction: column; font-size: .74rem; line-height: 1.2; border-bottom: 1px solid var(--sm-line); }
    .day .w { color: var(--sm-muted); font-size: .7rem; }
    .day.we { background: var(--sm-surf2); }
    .day.today { color: var(--sm-accent); font-weight: 700; }
    .now { grid-row: 1; grid-column: 2 / 3; width: 2px; height: 100%; background: var(--sm-accent); z-index: 2; justify-self: start; margin-left: -1px; }
    .bar { grid-row: 1; height: 38px; margin: 0 1px; border-radius: var(--sm-rs); background: color-mix(in srgb, var(--c) 15%, var(--sm-surf));
      border: 1px solid color-mix(in srgb, var(--c) 55%, transparent); border-left: 4px solid var(--c); padding: 2px 8px; display: flex;
      flex-direction: column; justify-content: center; overflow: hidden; min-width: 0; cursor: pointer; }
    .multi .bar { height: 32px; }
    .bar:hover { background: color-mix(in srgb, var(--c) 26%, var(--sm-surf)); }
    .bar.cut { border-left-style: dashed; border-top-left-radius: 0; border-bottom-left-radius: 0; margin-left: 0; padding-left: 12px; }
    .bar.cr { border-top-right-radius: 0; border-bottom-right-radius: 0; margin-right: 0; }
    .bar.blk { background: repeating-linear-gradient(135deg, color-mix(in srgb, var(--sm-block) 35%, transparent) 0 3px, transparent 3px 8px);
      border-color: var(--sm-block); align-items: center; }
    .bn { font-size: .8rem; font-weight: 650; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .bs { font-size: .7rem; color: var(--sm-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .pr { font-size: .7rem; color: var(--sm-muted); text-align: center; padding-top: 4px; min-height: 18px; }
    .pr.bad { color: var(--sm-bad); }
    /* Kennzahlen als eine Leiste */
    .kpis { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); background: var(--sm-surf); border: 1px solid var(--sm-line);
      border-radius: var(--sm-r); padding: 6px 0; margin-bottom: var(--sm-gap); }
    @media (max-width: 1100px) { .kpis { grid-template-columns: repeat(3, minmax(0, 1fr)); } .kpi:nth-child(4) { border-left: 0; } }
    @media (max-width: 640px) { .kpis { grid-template-columns: repeat(2, minmax(0, 1fr)); } .kpi:nth-child(odd) { border-left: 0; } .kpi:nth-child(4) { border-left: 1px solid var(--sm-line); } }
    .kpi { padding: 12px 20px; border-left: 1px solid var(--sm-line); min-width: 0; }
    .kpi:first-child { border-left: 0; }
    .kl { font-size: .84rem; color: var(--sm-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .kv { font-size: 1.65rem; font-weight: 650; letter-spacing: -.025em; margin: 3px 0 2px; display: flex; align-items: baseline; gap: 8px; flex-wrap: wrap; }
    .ks { font-size: .8rem; color: var(--sm-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .spark { width: 100%; height: 28px; margin-top: 8px; display: block; }
    .spark polyline { fill: none; stroke: var(--sm-accent); stroke-width: 1.7; vector-effect: non-scaling-stroke; stroke-linejoin: round; }
    .spark circle { fill: var(--sm-accent); }
    .spark polyline.cmp { stroke: var(--sm-muted); stroke-opacity: .45; stroke-width: 1.4; stroke-dasharray: 3 2; }
    /* Aufgaben links (zweispaltig), Anreisen und freie Zeiträume rechts untereinander – keine leeren Kartenflächen */
    .three { display: grid; grid-template-columns: minmax(0, 2fr) minmax(0, 1fr); gap: var(--sm-gap); align-items: start; }
    .three .side { display: grid; gap: var(--sm-gap); min-width: 0; }
    .todos { columns: 2; column-gap: 10px; } .todos .todo { break-inside: avoid; }
    @media (max-width: 1100px) { .three { grid-template-columns: 1fr 1fr; } .todos { columns: 1; } }
    @media (max-width: 700px) {
      .three { grid-template-columns: minmax(0, 1fr); }
      .li .m span { white-space: normal !important; }
      /* Reihenfolge am Handy: Lage, Aufgaben, dann Plan, Zahlen, Listen */
      .ov { display: flex; flex-direction: column; } .ov > * { min-width: 0; }
      .three, .three .side { display: contents; }
      .hero { order: 1; } .tasks { order: 2; margin-bottom: var(--sm-gap); } .band { order: 3; } .kpis { order: 4; }
      .side .panel { order: 5; margin-bottom: var(--sm-gap); } .foot { order: 6; }
    }
    .li { display: flex; gap: 12px; align-items: center; padding: 10px 0; border-bottom: 1px solid var(--sm-line); }
    .li:last-child { border-bottom: 0; }
    .li.click { cursor: pointer; } .li.click:hover b { color: var(--sm-accent); }
    .li .st { width: 4px; height: 34px; border-radius: 2px; background: var(--c); flex: none; }
    .li .m { flex: 1; min-width: 0; display: flex; flex-direction: column; }
    .li .m span, .li .r span { font-size: .82rem; color: var(--sm-muted); }
    .li .m span { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .li .r { text-align: right; display: flex; flex-direction: column; white-space: nowrap; }
    .todo { border-radius: var(--sm-rs); padding: 13px 14px; margin-bottom: 10px; background: var(--sm-surf2); }
    .todo.msg { background: color-mix(in srgb, var(--sm-bad) 7%, var(--sm-surf)); border: 1px solid color-mix(in srgb, var(--sm-bad) 30%, transparent); }
    .todo .tt { font-weight: 650; font-size: .92rem; display: flex; align-items: center; }
    .todo p { margin: 4px 0 10px; font-size: .9rem; color: var(--sm-muted); }
    .todo .ta { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }
    .todo .ago { margin-left: auto; font-size: .78rem; color: var(--sm-muted); }
    .todo .amt { font-size: 1.15rem; font-weight: 650; margin-right: auto; }
    /* v1.17.0 (Portal): Brutto nur zur Orientierung – gedämpft, da beim Portal kein Geld offen ist */
    .todo .amt.muted { color: var(--sm-muted); font-weight: 500; font-size: 1rem; }
    .todo p .dot { width: 8px; height: 8px; vertical-align: 1px; }
    .done { color: var(--sm-muted); padding: 14px 0; }
    .foot { font-size: .76rem; color: var(--sm-muted); margin: 10px 2px 0; }
  `;
  async load() {
    const apt = await this.apartment();
    const info = await this.store.getInfo();
    const today = info.heute;
    const tg = this.target;
    const m0 = D(today.slice(0, 8) + "01");
    const apts = this.multi ? info.wohnungen.filter((w) => !tg.entry_id || w.entry_id === tg.entry_id) : [apt];
    const rateEnd = iso(addDays(D(today), Math.max(this._config.gap_days, this._config.band_days) + 21));
    // v1.17.0 (Portal): eigener Abruf nur für „Wartet auf dich“ – Portal-Buchungen ohne price-paid ab dem Anreisetag.
    // Das normale Fenster (ab gestern) enthält schon abgereiste Gäste nicht mehr; es zu verlängern würde Band,
    // Status-Satz, Lücken und Antwortstatus mitverändern. Daher separat: 60 Tage zurück bis morgen, nur Portale
    // (Backend-Filter „portale“ = Kanalgruppe Portal). 60 Tage = genug Puffer für Rechnungen, ohne Altlasten
    // aus Jahren vor der Einführung der Markierung anzuzeigen.
    // v1.18.0: Finanzen nur mit Recht „finanzen“ (sonst bleibt die Übersicht ohne Umsatz-Kacheln nutzbar)
    const fin = can("finanzen", tg.apartment_id);
    const none = Promise.resolve(null);
    const [month, ytd, last12, prevYear, list, portalList, taskState, emp, cleaning, lexT, doorT, ...rates] = await Promise.all([
      fin ? this.store.ws("smoobu/analytics", { ...tg, period: "monat", compare: "vorjahr_stand" }) : none,
      fin ? this.store.ws("smoobu/analytics", { ...tg, period: "jahr_bis_heute", compare: "vorjahr" }) : none,
      fin ? this.store.ws("smoobu/analytics", { ...tg, start: iso(addMonths(m0, -11)), end: iso(addMonths(m0, 1)), compare: "vorjahr" }) : none,
      fin ? this.store.ws("smoobu/analytics", { ...tg, period: "vorjahr", compare: "kein" }).catch(() => null) : none,
      this.store.ws("smoobu/bookings", { ...tg, start: iso(addDays(D(today), -1)), end: iso(addDays(D(today), 180)) }),
      this.store.ws("smoobu/bookings", { ...tg, start: iso(addDays(D(today), -60)), end: iso(addDays(D(today), 1)), channels: ["portale"] })
        .then((r) => r.buchungen).catch(() => []),
      // v1.18.0: Aufgaben-Board – erledigt/später (Backend) und Preis-/Last-Minute-/Lücken-Aufgaben aus der Empfehlung
      this.store.ws("smoobu/tasks/get", tg, { cache: false }).catch(() => ({ zustand: {}, kategorien: [] })),
      fin ? this.store.ws("smoobu/stats", { ...tg, mode: "empfehlung" }).catch(() => null) : none,
      // v1.19.0: nicht zugewiesene Reinigungen (nur wer zuweisen darf)
      can("reinigung_zuweisen", tg.apartment_id) ? this.store.ws("smoobu/cleaning/get", tg, { cache: false }).catch(() => null) : none,
      // v1.20.0 (BETA): Lexware-Aufgaben (Rechnung fehlt, Entwurf offen, Anzahlung fehlt, Rest offen) + Bedeutung „bezahlt“
      fin ? this.store.ws("smoobu/lexware/tasks", tg, { cache: false }).catch(() => null) : none,
      // v1.20.0: Hinweise zum statischen Türcode (läuft ab / Buchung ohne Code) – nur wer Einstellungen ändern darf
      can("einstellungen", tg.apartment_id) ? this.store.ws("smoobu/doorcode/tasks", tg, { cache: false }).catch(() => null) : none,
      ...apts.map((w) => this.store.ws("smoobu/rates", { ...tg, apartment_id: w.apartment_id, start: today, end: rateEnd })
        .then((r) => r.preise).catch(() => ({}))),
    ]);
    const bookings = list.buchungen.filter((b) => !(b.storniert));
    // Wer wartet auf eine Antwort? (laufende + kommende Gäste, Backend cacht 10 min)
    const ids = bookings.filter((b) => !b.blockiert && (b.status === "laufend" || b.status === "kommend")).slice(0, 60).map((b) => b.id);
    let status = {};
    if (ids.length) {
      try { status = (await this.store.ws("smoobu/message_status", { ...tg, reservation_ids: ids }, { cache: false })).status || {}; }
      catch (e) { status = {}; }
    }
    const ratesBy = Object.fromEntries(apts.map((w, i) => [w.apartment_id, rates[i] || {}]));
    // Anreise ≤ heute, nicht storniert/gesperrt, ohne offenen Betrag (sonst normaler Weg) und noch nicht markiert
    const portalOpen = portalList.filter((b) => !b.storniert && !b.blockiert && portalPay(b) && !b.bezahlt && b.anreise <= today);
    // v1.21.0b11 (BETA): Stammgast-Vorlieben der nächsten Anreisen („Vorbereiten“)
    const prepT = await this.store.ws("smoobu/guestprefs/upcoming", tg, { cache: false }).catch(() => null);
    // v1.22.0b1 (#26): Direktbuchungen ohne Anschrift
    const addrT = can("gaeste", tg.apartment_id) ? await this.store.ws("smoobu/address/missing", tg, { cache: false }).catch(() => null) : null;
    // v1.22.0b1 (#29): Vorschläge des Auslastungsoptimierers
    const optT = can("belegung", tg.apartment_id) ? await this.store.ws("smoobu/optimizer/get", tg, { cache: false }).catch(() => null) : null;
    // v1.22.0b1 (BETA, #5): Auffälligkeiten zur Freigabe + KI-Hinweise zur Reinigung
    const fotoT = (can("reinigung_zuweisen", tg.apartment_id) || can("gaeste", tg.apartment_id)) ? await this.store.ws("smoobu/fotos/get", tg, { cache: false }).catch(() => null) : null;
    // v1.24.0b1: fehlgeschlagene automatische Nachrichten
    const amT = can("antworten", tg.apartment_id) ? await this.store.ws("smoobu/autonachrichten/get", tg, { cache: false }).then((r) => r?.fehler || []).catch(() => []) : [];
    // v1.22.3: unbestätigter Stilprofil-Vorschlag des Assistenten
    const profT = can("antworten", tg.apartment_id) ? await this.store.ws("smoobu/assistant/profil_offen", tg, { cache: false }).then((r) => r?.vorschlag).catch(() => null) : null;
    const entryOf = (aptId) => (this.store.info?.wohnungen || []).find((w) => w.apartment_id === aptId)?.entry_id;
    if (fotoT) for (const m of fotoT.offen || []) m._urls = await photoUrls(this._hass, entryOf(m.wohnung_id), m.fotos);
    return { apt, apts, info, today, month, ytd, last12, prevYear, bookings, status, ratesBy, portalOpen, portalAll: portalList, taskState, emp, fin, cleaning, lexT, doorT, prepT, addrT, optT, fotoT, profT, amT };
  }

  // ---- Kopf ----------------------------------------------------------------
  heroSingle(d) {
    const { apt, today, bookings, month, status } = d;
    const cur = apt.currency;
    const s = stayStatus(apt, bookings, today, nowHM(this._hass));
    const open = bookings.filter((b) => status[b.id]?.offen);
    const dm = month?.veraenderung_prozent?.brutto;
    const lead2 = !month ? "" : `${monthName(today)}: ${money(month.brutto, cur)} gebucht${dm !== null && dm !== undefined ? `, ${dm >= 0 ? "+" : "−"}${num(Math.abs(dm), 0)} % ggü. dem Buchungsstand des Vorjahres` : ""}. Auslastung ${pct(month.auslastung_prozent, 0)}.`;
    const guestCard = (b, label) => {
      if (!b) return `<div class="guest none"><div class="gl">${t(label)}</div><div class="gm">${t("keine")}</div></div>`;
      const portal = b.gruppe === "Portal";
      const note = b.hund ? `<div class="note">🐕 ${esc(b.hund_hinweis || t("Hund dabei"))}</div>`
        : b.offen > 0 && !portal ? `<div class="note bad">${t("Offen")} ${money(b.offen, cur, 2)}</div>`
        : portal ? `<div class="note">${t("Bezahlt über")} ${esc(chn(b.kanal))}</div>` : "";
      const isNext = label === "Nächster Gast";
      const when = isNext ? `, ${daysWord(nightsBetween(today, b.anreise))}` : "";
      return `<div class="guest" data-id="${b.id}" style="--c:${colorOf(apt, b.kanal)}">
        <div class="gl">${t(label)}${when}</div><div class="gn">${esc(b.gast || "–")}${b.hund ? " 🐕" : ""}</div>
        <div class="gm">${fdowLong(b.anreise)} bis ${fdowLong(b.abreise)}<br>${plural(b.naechte, t("Nacht"), t("Nächte"))}, ${plural(b.personen, t("Person"), t("Personen"))}<br>
          ${isNext ? `${t("Ankunft")} ${uhr(b.check_in || apt.check_in) || "–"}` : `${t("Abreise bis")} ${uhr(b.check_out || apt.check_out || "11:00")}`}</div>${note}
        <div class="gf"><span class="dot" style="background:${colorOf(apt, b.kanal)}"></span>${esc(chn(b.kanal))}<b>${money(b.brutto, cur)}</b></div></div>`;
    };
    const curLabel = s.current && s.current.abreise === today ? "Reist heute ab" : "Aktueller Gast";
    return `<section class="hero">
      <div><div class="h-state"><span class="pill ${s.key}">${s.pill}</span><span>${fdate(today, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</span></div>
        <h1>${s.title}</h1><p class="lead">${s.text}</p><p class="lead2">${lead2}</p>
        <div class="events">${this.events(d, open)}</div></div>
      <div class="guests">${guestCard(s.current, curLabel)}${guestCard(s.next, "Nächster Gast")}</div></section>`;
  }
  heroMulti(d) {
    const { apts, today, bookings, status } = d;
    const per = apts.map((w) => ({ w, s: stayStatus(w, bookings.filter((b) => b.wohnung_id === w.apartment_id), today, nowHM(this._hass)) }));
    // „belegt“ = für die kommende Nacht ist ein Gast da (bleibt, reist an oder Wechsel)
    const busy = per.filter((p) => ["occ", "arr", "chg"].includes(p.s.key)).length;
    const arrN = bookings.filter((b) => !b.blockiert && b.anreise === today).length;
    const depN = bookings.filter((b) => !b.blockiert && b.abreise === today).length;
    const open = bookings.filter((b) => status[b.id]?.offen);
    const parts = [];
    if (arrN) parts.push(plural(arrN, "Anreise", "Anreisen"));
    if (depN) parts.push(plural(depN, "Abreise", "Abreisen"));
    const lead = `${parts.length ? `Heute ${parts.join(" und ")}.` : "Heute keine An- oder Abreise."}${open.length ? ` ${plural(open.length, "Nachricht", "Nachrichten")} unbeantwortet.` : ""}`;
    const short = (p) => {
      // v1.17.1: uhrzeitgenau über s.ev (current/next ändern sich mit Check-in/-out, können also leer sein)
      const s = p.s, c = s.current, n = s.next, e = s.ev || {};
      const ci = (b) => uhr(b.check_in || p.w.check_in || "16:00");
      if (s.key === "chg") return e.arrived ? `${esc(e.dep.gast)} abgereist, ${esc(e.arr.gast)} seit ${ci(e.arr)} da`
        : `${esc(e.dep.gast)} ${e.departed ? "abgereist" : "reist ab"}, ${esc(e.arr.gast)} kommt um ${ci(e.arr)}`;
      if (s.key === "dep") return `${esc(e.dep.gast)} ${e.departed ? "abgereist" : "reist heute ab"}${n ? `, nächste Anreise ${fdowLong(n.anreise)}` : ""}`;
      if (s.key === "arr") return e.arrived ? `${esc(e.arr.gast)} seit ${ci(e.arr)} da, bis ${fdowLong(e.arr.abreise)}` : `${esc(e.arr.gast)} kommt um ${ci(e.arr)}`;
      if (s.key === "occ") return `${esc(c.gast)} bis ${fdowLong(c.abreise)}`;
      return n ? `Frei bis ${fdowLong(n.anreise)}, dann ${esc(n.gast)}` : t("Keine Buchung in den nächsten 6 Monaten.");
    };
    return `<section class="hero">
      <div><div class="h-state"><span>${fdate(today, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</span></div>
        <h1>${busy} von ${apts.length} belegt</h1><p class="lead">${lead}</p>
        <div class="events">${this.events(d, open)}</div></div>
      <div class="panel apts">${per.map((p) => `<div class="aptrow" data-apt="${p.w.apartment_id}"><span class="ak">${esc(p.w.kuerzel)}</span>
        <div class="an"><b>${esc(p.w.name)}</b><span>${short(p)}</span></div><span class="pill ${p.s.key}">${p.s.pill}</span></div>`).join("")}</div></section>`;
  }
  events({ apt, today, bookings }, open) {
    const guests = bookings.filter((b) => !b.blockiert);
    const arr = guests.filter((b) => b.anreise === today), dep = guests.filter((b) => b.abreise === today);
    const out = [];
    for (const b of dep) out.push(`<span class="ev click" data-id="${b.id}"><ha-icon icon="mdi:airplane-takeoff"></ha-icon>${t("Abreise")} ${esc(b.gast)} ${t("bis")} ${uhr(b.check_out || apt.check_out || "11:00")}${this.code(b)}</span>`);
    for (const b of arr) out.push(`<span class="ev click" data-id="${b.id}"><ha-icon icon="mdi:airplane-landing"></ha-icon>${t("Anreise")} ${esc(b.gast)}${b.hund ? " 🐕" : ""} ${uhr(b.check_in || apt.check_in || "16:00")}${this.code(b)}</span>`);
    if (!this.multi) {
      const nextDep = guests.find((b) => b.abreise > today);
      if (!dep.length && nextDep) out.push(`<span class="ev"><ha-icon icon="mdi:broom"></ha-icon>${t("Reinigung")} ${fdowLong(nextDep.abreise)} ${t("ab")} ${uhr(nextDep.check_out || apt.check_out || "11:00")}</span>`);
    }
    if (!arr.length && !dep.length) out.unshift(`<span class="ev muted">${t("Heute keine An- oder Abreise")}</span>`);
    if (open.length) out.push(`<span class="ev bad click" data-id="${open[0].id}">💬 ${plural(open.length, t("Nachricht"), t("Nachrichten"))} ${t("unbeantwortet")}</span>`);
    for (const e of this._config.entities || []) {
      const id = typeof e === "string" ? e : e.entity;
      const st = this._hass.states[id];
      if (!st) continue;
      const name = (typeof e === "object" && e.name) || st.attributes.friendly_name || id;
      const val = this._hass.formatEntityState ? this._hass.formatEntityState(st) : st.state;
      out.push(`<span class="ev click" data-entity="${esc(id)}"><ha-icon icon="${esc(st.attributes.icon || "mdi:information-outline")}"></ha-icon>${esc(name)}: <b>${esc(val)}</b></span>`);
    }
    return out.join("");
  }

  // ---- Belegungsband -------------------------------------------------------
  band(d) {
    const { apts, today, bookings, ratesBy } = d;
    const n = Number(this._config.band_days) || 42;
    const start = D(today);
    const end = addDays(start, n);
    let months = "", days = "";
    for (let i = 0; i < n; i++) {
      const day = addDays(start, i);
      if (i === 0 || day.getDate() === 1) months += `<div class="mon" style="grid-column:${i + 1} / span ${Math.min(6, n - i)}">${day.toLocaleDateString(locale(), { month: "short", year: "numeric" })}</div>`;
      days += `<div class="day ${day.getDay() % 6 === 0 ? "we" : ""} ${i === 0 ? "today" : ""}" style="grid-column:${i + 1}"><span>${day.getDate()}</span>
        <span class="w">${day.toLocaleDateString(locale(), { weekday: "narrow" })}</span></div>`;
    }
    const barsFor = (apt, list) => list.filter((b) => b.abreise > today && D(b.anreise) < end).map((b) => {
      const s = Math.max(nightsBetween(today, b.anreise), 0), e = Math.min(nightsBetween(today, b.abreise), n);
      const cut = b.anreise < today, cr = D(b.abreise) > end;
      const cs = cut ? 1 : 2 * s + 2, ce = cr ? 2 * n + 1 : 2 * e + 2;
      if (b.blockiert) return `<div class="bar blk ${cut ? "cut" : ""} ${cr ? "cr" : ""}" data-id="${b.id}" style="grid-column:${cs} / ${ce}" title="${esc(b.sperre_titel || b.notiz || t("Gesperrt"))}"><span class="bn">🔒</span></div>`;
      const sub = this.multi ? "" : `<span class="bs">${plural(b.naechte, t("Nacht"), t("Nächte"))}, ${money(b.brutto, apt.currency)}</span>`;
      return `<div class="bar ${cut ? "cut" : ""} ${cr ? "cr" : ""}" data-id="${b.id}" style="grid-column:${cs} / ${ce};--c:${colorOf(apt, b.kanal)}"
        title="${esc(`${b.gast} · ${chn(b.kanal)} · ${fdate(b.anreise)} – ${fdate(b.abreise)}`)}"><span class="bn">${esc(b.gast)}${b.hund ? " 🐕" : ""}</span>${sub}</div>`;
    }).join("");
    const prices = (apt, list) => {
      const occ = new Set();
      for (const b of list) for (let x = D(b.anreise); x < D(b.abreise); x = addDays(x, 1)) occ.add(iso(x));
      let out = "";
      for (let i = 0; i < n; i++) {
        const ds = iso(addDays(start, i));
        const r = ratesBy[apt.apartment_id]?.[ds];
        if (occ.has(ds) || !r?.price) continue;
        out += `<div class="pr ${r.available === 0 ? "bad" : ""}" style="grid-column:${i + 1}" title="${esc(`${fdate(ds)}: ${money(r.price, apt.currency)}${r.min_length_of_stay > 1 ? ` · min. ${r.min_length_of_stay}` : ""}`)}">${num(r.price)}</div>`;
      }
      return out;
    };
    const legend = (this.multi ? d.info.wohnungen.flatMap((w) => w.kanaele) : apts[0].kanaele)
      .filter((c, i, a) => a.findIndex((x) => x.name === c.name) === i)
      .map((c) => `<span><i class="dot" style="background:${chColor(c.name)}"></i>${esc(chn(c.name))}</span>`).join("")
      + `<span><i class="dot hatch"></i>${t("Gesperrt")}</span>`;
    const rows = apts.map((w) => {
      const list = bookings.filter((b) => !this.multi || b.wohnung_id === w.apartment_id);
      return `<div class="rrow"><div class="rlab" title="${esc(w.name)}">${this.multi ? `<span class="ak">${esc(w.kuerzel)}</span><span class="nm">${esc(w.name)}</span>` : ""}</div>
        <div class="bars" style="--n:${n}"><div class="now"></div>${barsFor(w, list)}</div></div>
        ${this.multi ? "" : `<div class="rrow"><div></div><div class="cols" style="--n:${n}">${prices(w, list)}</div></div>`}`;
    }).join("");
    return `<section class="panel band"><div class="ph"><h2>${t("Die nächsten")} ${Math.round(n / 7)} ${t("Wochen")}</h2><div class="legend">${legend}</div></div>
      <div class="scroll"><div class="rib ${this.multi ? "multi" : ""}" style="--lab:${this.multi ? "170px" : "0px"}">
        <div class="rrow"><div></div><div class="cols" style="--n:${n}">${months}</div></div>
        <div class="rrow"><div></div><div class="cols" style="--n:${n}">${days}</div></div>${rows}</div></div></section>`;
  }

  // ---- Kennzahlen ----------------------------------------------------------
  kpis({ apt, apts, today, month, ytd, last12, prevYear }) {
    const cur = apt.currency;
    const units = apts.length;
    const empty = { labels: [], brutto: [], netto: [], naechte: [], kanaele: {} };
    const dim = (lab) => { const [y, m] = lab.split("-").map(Number); return new Date(y, m, 0).getDate(); };
    const groups = Object.fromEntries([...Object.entries(last12.vergleich?.kanaele || {}), ...Object.entries(last12.kanaele || {})]
      .map(([k, v]) => [k, v.gruppe]));
    // Monatsreihe → Auslastung, Netto je Nacht, Direktanteil (gleiche Rechnung für Ist und Vorjahr)
    const derive = (r) => ({
      brutto: r.brutto,
      occ: r.labels.map((lab, i) => (r.naechte[i] / (dim(lab) * units)) * 100),
      npn: r.labels.map((_, i) => (r.naechte[i] ? r.netto[i] / r.naechte[i] : null)),
      direct: r.labels.map((_, i) => {
        const tot = r.brutto[i];
        if (!tot) return null;
        return (Object.entries(r.kanaele).reduce((a, [k, vals]) => a + (groups[k] === "Direkt" ? vals[i] || 0 : 0), 0) / tot) * 100;
      }),
    });
    const cumul = (a) => { let s = 0; return (a || []).map((v) => (s += v || 0)); };
    const now = derive(last12.reihe || empty);
    const prev = derive(last12.vergleich?.reihe || empty);
    // Jahr bis heute: kumuliert ggü. gleichem Zeitraum Vorjahr; Prognose: ggü. ganzem Vorjahr (wohin es lief)
    const cum = cumul(ytd.reihe?.brutto);
    const cumPrev = cumul(ytd.vergleich?.reihe?.brutto);
    const cumPrevYear = cumul(prevYear?.reihe?.brutto);
    const monthly = (ytd.reihe?.einheit || "monat") === "monat";
    const chans = Object.values(ytd.kanaele || {});
    const portals = chans.filter((v) => v.gruppe === "Portal");
    const pb = portals.reduce((a, v) => a + v.brutto, 0), pk = portals.reduce((a, v) => a + v.kosten, 0);
    const db = chans.filter((v) => v.gruppe === "Direkt").reduce((a, v) => a + v.brutto, 0);
    const saved = pb ? (db * pk) / pb : null;
    const prog = ytd.prognose || {};
    const pyTotal = prevYear?.brutto;
    const progDelta = pyTotal ? ((prog.prognose - pyTotal) / pyTotal) * 100 : null;
    const year = today.slice(0, 4);
    const k = (l, v, dlt, s, sp, cmp) => `<div class="kpi"><div class="kl">${l}</div><div class="kv">${v}${dlt}</div><div class="ks">${s}</div>${sparkline(sp, cmp)}</div>`;
    return `<section class="kpis">
      ${k(`${t("Umsatz")} ${monthName(today)}`, money(month.brutto, cur), delta(month.veraenderung_prozent?.brutto),
        `${t("ggü. Buchungsstand")} ${fdate(month.stichtag_vergleich, { day: "2-digit", month: "2-digit", year: "numeric" })}`, now.brutto, prev.brutto)}
      ${k(`${t("Auslastung")} ${monthName(today)}`, pct(month.auslastung_prozent, 0), delta(month.veraenderung_punkte?.auslastung_prozent, "pp"),
        `${num(month.naechte)} von ${num((month.tage || 30) * units)} ${t("Nächten")}`, now.occ, prev.occ)}
      ${k(t("Jahr bis heute"), money(ytd.brutto, cur), delta(ytd.veraenderung_prozent?.brutto), `${t("Erlös")} ${money(ytd.netto, cur)}`, cum, cumPrev)}
      ${k(`${t("Prognose")} ${year}`, money(prog.prognose, cur), delta(progDelta), `${money(prog.gebucht, cur)} ${t("schon gebucht")}`, cum, monthly ? cumPrevYear : null)}
      ${k(t("Erlös je Nacht"), money(ytd.netto_pro_nacht, cur), delta(ytd.veraenderung_prozent?.netto_pro_nacht),
        `${t("Vorjahr")} ${money(ytd.vergleich?.netto_pro_nacht, cur)}`, now.npn, prev.npn)}
      ${k(t("Direktanteil"), pct(ytd.direktanteil_prozent, 0), delta(ytd.veraenderung_punkte?.direktanteil_prozent, "pp"),
        saved ? `${t("spart rund")} ${money(saved, cur)} ${t("Provision")}` : t("Anteil am Umsatz"), now.direct, prev.direct)}
    </section>`;
  }

  // ---- Listen --------------------------------------------------------------
  lists(d) {
    const { apt, apts, today, bookings, status, ratesBy, portalOpen = [], lexT = null, prepT = null, addrT = null, optT = null, fotoT = null, profT = null, amT = [] } = d;
    // v1.20.0: Bedeutung des Hakens „bezahlt“ je Kanalgruppe (Einstellungen) – automatisch aus Lexware = keine Buttons
    const mean = lexT?.bedeutung || {};
    const lexOn = !!lexT?.aktiv;
    const lockP = lexOn && paidLocked(mean.portal), lockD = lexOn && paidLocked(mean.direkt);
    const cur = apt.currency;
    const guests = bookings.filter((b) => !b.blockiert);
    const next = guests.filter((b) => b.anreise >= today && b.anreise > (this.multi ? "" : today)).slice(0, this._config.upcoming);
    const arrivals = next.map((b) => `<div class="li click" data-id="${b.id}" style="--c:${colorOf(apt, b.kanal)}"><span class="st"></span>
      <div class="m"><b>${esc(b.gast)}${b.hund ? " 🐕" : ""}${this.code(b)}</b><span>${fdowLong(b.anreise)} bis ${fdowLong(b.abreise)}, ${plural(b.naechte, t("Nacht"), t("Nächte"))}, ${plural(b.personen, t("Person"), t("Personen"))}</span></div>
      <div class="r"><b>${money(b.brutto, cur)}</b><span>${daysWord(nightsBetween(today, b.anreise))}</span></div></div>`).join("");
    const gaps = apts.flatMap((w) => freePeriods(bookings.filter((b) => !this.multi || b.wohnung_id === w.apartment_id), ratesBy[w.apartment_id], today, this._config.gap_days)
      .map((g) => ({ ...g, w })))
      .sort((a, b) => a.von.localeCompare(b.von)).slice(0, 6);
    const gapRows = gaps.map((g) => {
      const prices = [];
      const until = g.offen ? iso(addDays(D(g.von), 60)) : g.bis; // offen: Preisspanne der nächsten 60 Tage
      for (let x = D(g.von); iso(x) < until; x = addDays(x, 1)) { const p = ratesBy[g.w.apartment_id]?.[iso(x)]?.price; if (p) prices.push(p); }
      const lo = Math.min(...prices), hi = Math.max(...prices);
      const pr = prices.length ? (lo === hi ? money(lo, cur) : `${num(lo)}–${money(hi, cur)}`) : "";
      return `<div class="li"><div class="m"><b>${g.offen ? `${t("ab")} ${fdowLong(g.von)}` : `${fdowLong(g.von)} bis ${fdowLong(g.bis)}`}${this.multi ? codeTag(g.w.kuerzel) : ""}</b>
        <span>${g.offen ? `${t("mindestens bis")} ${fdowLong(g.bis)} ${t("frei")}` : `${plural(g.naechte, t("Nacht"), t("Nächte"))} frei`}${g.buchbar ? (pr ? `, ${pr}` : "") : `, ${t("Mindestaufenthalt")} ${g.min}`}</span></div>
        ${g.buchbar || !this.kalenderPath ? "" : `<button class="lnk" data-fix="${g.w.apartment_id}|${g.von}|${iso(addDays(D(g.bis), -1))}|${g.naechte}"
          title="${t("Im Belegungsplan Mindestaufenthalt oder Preis setzen")}">${t("Anpassen")}</button>`}
        <span class="badge ${g.buchbar ? "good" : "bad"}">${t(g.buchbar ? "buchbar" : "nicht buchbar")}</span></div>`;
    }).join("");
    const open = guests.filter((b) => status[b.id]?.offen);
    // Offene Zahlungen: laufende und Anreisen der nächsten 30 Tage zuerst (max. 3), Rest als Summe
    const unpaidAll = guests.filter((b) => b.offen > 0 && b.gruppe !== "Portal" && b.status !== "vergangen");
    const soon = iso(addDays(D(today), 30));
    const unpaid = unpaidAll.filter((b) => b.anreise <= soon).slice(0, 3);
    // v1.17.0 (Portal): Portal-Buchungen ohne Markierung ab dem Anreisetag, älteste zuerst (Rechnung am längsten
    // fällig), max. 3 – Rest als Anzahl/Summe-Zeile wie „Später fällig“
    const portalAll = [...portalOpen].sort((a, b) => a.anreise.localeCompare(b.anreise) || a.id - b.id);
    // v1.17.0: für die Buttons „✓ Erhalten“ / „✓ Anzahlung“ (bind sucht die Buchung per ID)
    this._payBookings = new Map([...unpaid, ...portalAll].map((b) => [b.id, b]));
    this._payCur = cur;
    const later = unpaidAll.filter((b) => !unpaid.includes(b));
    const ago = (s) => {
      if (!s) return "";
      const ms = Date.now() - new Date(String(s).replace(" ", "T")).getTime();
      if (isNaN(ms)) return "";
      if (ms < 0) return fdowLong(s);
      const h = Math.round(ms / 3600000);
      const dd = Math.round(h / 24);
      if (LANG !== "de") return h < 1 ? t("gerade eben") : h < 24 ? `${h} h ago` : `${dd} ${dd === 1 ? "day" : "days"} ago`;
      return h < 1 ? t("gerade eben") : h < 24 ? `vor ${h} Std.` : `vor ${dd} ${dd === 1 ? "Tag" : "Tagen"}`;
    };
    // v1.18.0: Aufgaben-Board „Wartet auf dich“ (Wunsch Betreiber 17.11.2026): Reiter mit Zählern je Kategorie,
    // „✓ Erledigt“ / „Später“ je Aufgabe (im Backend gespeichert, für alle Benutzer gleich). Der Schlüssel
    // enthält, was die Aufgabe ausmacht (z. B. Zeitpunkt der letzten Gastnachricht, empfohlener Preis) –
    // ändert sich das, erscheint die Aufgabe wieder. Kategorien sind in den Einstellungen wählbar.
    const tasks = [];
    // v1.23.0b2: Rechnungen/Zahlungen nur für Rollen mit Recht „Finanzen“ (Reinigungskräfte sahen „Nicht als erhalten markiert“)
    const finOk = can("finanzen", apt?.apartment_id);
    const add = (cat, key, html, sort, hint) => { if (cat !== "rechnungen" || finOk) tasks.push({ cat, key, html, sort: sort || "9", hint }); };
    // v1.21.0b8 (Wunsch Betreiber 03.12.2026): neue Buchungen aller Kanäle als Hinweis – verschwindet nach
    // NEW_BOOKING_DAYS Tagen von selbst; ohne Sperren und ohne in HA über „＋“ angelegte.
    // v1.21.0b14 (Wunsch Betreiber): zusätzlich „✓ Erledigt“ (ohne „Später“)
    // v1.21.0b11 (BETA): Stammgast-Vorlieben → „Vorbereiten“ (Schlüssel mit Text: ändert er sich, erscheint es wieder)
    for (const x of prepT?.vorbereiten || []) {
      if (!x.vorlieben) continue;
      const b = { id: x.buchung_id, wohnung_id: x.wohnung_id, anreise: x.anreise };
      add("reinigung", `prep:${x.buchung_id}:${x.vorlieben.length}:${x.vorlieben.slice(0, 20)}`, `<div class="tt">🛏 ${t("Vorbereiten")}${beta("stammgast_vorlieben")}${this.code(b)}
          <button class="lnk" style="margin-left:auto" data-id="${x.buchung_id}">${t("Buchung öffnen")}</button></div>
        <p>${esc(x.vorlieben)}</p><div class="ta"><span class="ago">${t("Anreise")} ${fdowLong(x.anreise)}</span>`, `2${x.anreise}`);
    }
    // v1.22.0b1 (#26, Wunsch Betreiber 11.12.2026): Direktbuchung ohne Anschrift (für die Rechnung)
    for (const x of addrT?.aufgaben || []) {
      const b = { id: x.buchung_id, wohnung_id: x.wohnung_id, anreise: x.anreise };
      add("buchungen", `adresse:${x.buchung_id}`, `<div class="tt">📮 ${t("Anschrift fehlt")}${beta("anschrift_fehlt")}${this.code(b)}
          <button class="lnk" style="margin-left:auto" data-id="${x.buchung_id}">${t("Buchung öffnen")}</button></div>
        <p>${esc(x.gast || "")}, ${fdowLong(x.anreise)} – ${fdowLong(x.abreise)} · <span class="dot" style="background:${colorOf(apt, x.kanal)}"></span> ${esc(chn(x.kanal))}</p>
        <div class="ta"><button class="btn" data-id="${x.buchung_id}">✎ ${t("Anschrift eintragen")}</button>`, `3${x.anreise}`);
    }
    // v1.22.0b1 (#29): Auslastungsoptimierer – Umbuchen / Ignorieren (Kategorie „Lücken“)
    // v1.22.0b1 (BETA, #5): Auffälligkeit aus der Reinigung – Freigabe durch Verwaltung/Betrieb
    for (const m of fotoT?.offen || []) {
      const b = { id: m.buchung_id, wohnung_id: m.wohnung_id };
      add("reinigung", `foto:${m.id}`, `<div class="tt">⚠️ ${esc(t(fotoT.kategorien?.[m.kategorie] || m.kategorie))} ${t("gemeldet")}${beta("fotodoku")}${this.code(b)}
          <button class="lnk" style="margin-left:auto" data-id="${m.buchung_id}">${t("Buchung öffnen")}</button></div>
        <p>${esc(m.text || "")}${m.von ? ` – ${esc(m.von)}` : ""}</p>
        ${m._urls?.length ? `<div style="display:flex;gap:6px;flex-wrap:wrap;margin:4px 0">${thumbs(m._urls)}</div>` : ""}
        ${m.ki?.text ? `<p class="sub">🤖 ${esc(m.ki.text)}${m.ki.schwere ? ` (${esc(m.ki.schwere)})` : ""}</p>` : ""}
        <div class="ta"><span class="ago">${ago(m.zeit)}</span>
          ${fotoT.freigeben ? `<button class="btn flat" data-fotono="${esc(m.id)}">${t("Verwerfen")}</button>
          <button class="btn" data-fotook="${esc(m.id)}" title="${esc(t("Interne Notiz an der Buchung in Smoobu und Vermerk beim Gast"))}">✓ ${t("Freigeben")}</button>` : ""}`, `0${m.zeit}`);
    }
    // v1.23.0b1 (BETA, #5): Verbrauchsmaterial leer → nachfüllen
    for (const m of fotoT?.material || []) {
      const w = (apts || []).find((a) => a.apartment_id === m.wohnung_id);
      add("reinigung", `material:${m.id}`, `<div class="tt">🧻 ${esc(m.name)} ${t("ist leer")}${beta("verbrauch")}</div>
        <p>${w && (apts || []).length > 1 ? `${esc(w.name)} · ` : ""}${m.von ? esc(m.von) : ""}${m.text ? ` – ${esc(m.text)}` : ""}</p>
        <div class="ta"><span class="ago">${ago(m.zeit)}</span><button class="btn" data-matdone="${esc(m.id)}">✓ ${t("Nachgefüllt")}</button>`, `1${m.zeit}`);
    }
    for (const f of fotoT?.ki_auffaellig || []) {
      add("reinigung", `fotoki:${f.reinigung}`, `<div class="tt">🤖 ${t("Reinigung prüfen")}${beta("fotodoku")}</div>
        <p>${f.auffaellig.map((x) => `${esc(x.punkt)}: ${esc(x.hinweis)}`).join("<br>")}</p>
        <div class="ta"><span class="ago">${ago(f.zeit)}</span><button class="btn flat" data-fotokidone="${esc(f.reinigung)}">✓ ${t("Erledigt")}</button>`, `1${f.zeit}`);
    }
    // v1.24.0b1: automatische Nachricht nicht gesendet → selbst senden oder später erneut (Versuch läuft 2 Tage weiter)
    for (const f of amT) add("nachrichten", `automsg:${f.regel}:${f.buchung_id}`, `<div class="tt">✉️ ${t("Automatische Nachricht nicht gesendet")}${beta("auto_nachrichten")}
        <button class="lnk" style="margin-left:auto" data-id="${f.buchung_id}">${t("Buchung öffnen")}</button></div>
      <p>${esc(f.regel_name || "")}${f.fehler ? ` – ${esc(f.fehler)}` : ""}</p>`, `0${f.zeit}`, true);
    // v1.22.3: Stilprofil wartet auf Bestätigung – erst danach nutzt der Assistent es
    if (profT) {
      add("nachrichten", `stilprofil:${profT.zeit || ""}`, `<div class="tt">🧠 ${t(profT.erstes ? "Stilprofil-Vorschlag prüfen" : "Neuer Stilprofil-Vorschlag")}${beta("stilprofil")}</div>
        <p>${t("Der Assistent nutzt das Profil erst, wenn ihr es übernehmt.")}${profT.aenderungen ? ` ${esc(profT.aenderungen)}` : ""}</p>
        <details><summary>${t("Vorschlag anzeigen")}</summary><pre style="white-space:pre-wrap;font:inherit;margin:4px 0">${esc(profT.text)}</pre></details>
        <div class="ta"><span class="ago">${profT.zeit ? ago(profT.zeit) : ""}</span>
          <button class="btn flat" data-profno>${t("Verwerfen")}</button>
          <button class="btn" data-profok>✓ ${t("Übernehmen")}</button>`, `3${profT.zeit || ""}`);
    }
    // v1.22.0b1: KI-Prüfung der Regeln – nur Vorschläge, Übernehmen ändert die Einstellung
    for (const v of optT?.ki || []) {
      add("luecken", `optki:${v.id}`, `<div class="tt">🤖 ${t(v.art === "regel" ? "KI schlägt Regeländerung vor" : "Hinweis der KI zur Auslastung")}${beta("optimierer_ki")}</div>
        <p>${v.art === "regel" ? `<b>${esc(t(v.bezeichnung || v.schluessel))}</b>: ${esc(String(v.alt ?? "–"))} → <b>${esc(String(v.neu))}</b>${v.text ? ` – ${esc(v.text)}` : ""}` : esc(v.text)}</p>
        <div class="ta"><span class="ago">${ago(v.zeit)}</span>
          <button class="btn flat" data-optkino="${esc(v.id)}|${esc(v.entry_id || "")}">${t(v.art === "regel" ? "Ablehnen" : "Erledigt")}</button>
          ${v.art === "regel" && can("einstellungen", apt?.apartment_id) ? `<button class="btn" data-optkiok="${esc(v.id)}|${esc(v.entry_id || "")}">✓ ${t("Übernehmen")}</button>` : ""}`, `4${v.zeit}`);
    }
    for (const x of optT?.schritte || []) {
      const b = { id: x.buchung_id, wohnung_id: x.von, anreise: x.anreise };
      add("luecken", `opt:${x.buchung_id}:${x.nach}`, `<div class="tt">🔀 ${x.spart ? `${t("Umbuchen spart")} ${plural(x.spart, t("Nacht"), t("Nächte"))}` : `${t("Umbuchen hält frei")}: ${esc(x.von_name || "")}`}${beta("optimierer")}${this.code(b)}
          <button class="lnk" style="margin-left:auto" data-id="${x.buchung_id}">${t("Buchung öffnen")}</button></div>
        <p>${esc(x.gast || "")}, ${fdowLong(x.anreise)} – ${fdowLong(x.abreise)}: ${esc(x.von_name || "")} → <b>${esc(x.nach_name || "")}</b>${x.neue_luecke ? ` · ${t("Kompromiss")}: ${plural(x.neue_luecke, t("Nacht"), t("Nächte"))} ${t("Lücke")}` : ""}</p>
        <div class="ta"><button class="btn flat" data-optign="${x.buchung_id}|${x.nach}|${esc(x.entry_id || "")}">${t("Ignorieren")}</button>
          <button class="btn" data-optgo="${x.buchung_id}|${x.nach}|${esc(x.entry_id || "")}">🔀 ${t("Umbuchen")}</button>`, `2${x.anreise}`);
    }
    const newSince = Date.now() - NEW_BOOKING_DAYS * 86400000;
    bookings.filter((b) => !b.blockiert && !b.eigene && b.erstellt && new Date(String(b.erstellt).replace(" ", "T")).getTime() >= newSince)
      .sort((a, b) => String(b.erstellt).localeCompare(String(a.erstellt)))
      .forEach((b) => add("buchungen", `neu:${b.id}`, `<div class="tt">🆕 ${t("Neue Buchung")}${this.code(b)}
          <button class="lnk" style="margin-left:auto" data-id="${b.id}">${t("Buchung öffnen")}</button></div>
        <p>${esc(b.gast || "")}, ${fdowLong(b.anreise)} – ${fdowLong(b.abreise)} · ${plural(b.naechte, t("Nacht"), t("Nächte"))} ·
          <span class="dot" style="background:${colorOf(apt, b.kanal)}"></span> ${esc(chn(b.kanal))}</p>
        <div class="ta">${b.brutto !== undefined ? `<span class="amt muted">${money(b.brutto, cur, 2)}</span>` : ""}<span class="ago">${ago(b.erstellt)}</span>`,
        `05${String(b.erstellt)}`, true));
    open.forEach((b) => add("nachrichten", `msg:${b.id}:${status[b.id].letzte_zeit || ""}`, `<div class="tt">${esc(b.gast)} ${t("wartet auf Antwort")}${this.code(b)}</div>
        ${status[b.id].letzte_text ? `<p>„${esc(status[b.id].letzte_text)}“</p>` : "<p></p>"}
        <div class="ta"><button class="btn" data-id="${b.id}">${t("Antworten")}</button><span class="ago">${ago(status[b.id].letzte_zeit)}</span>`, "0"));
    // v1.23.0b2 (BETA): FeWo-direkt/Vrbo – je Aufenthalt Gebührenrechnung herunterladen und Zahlung im Portal anfordern
    const fewoOn = (this.store.info?.wohnungen || []).some((w) => w.fewo_erinnerung);
    // v1.24.0b2 (BETA): Airbnb – Gebührenrechnung (Servicegebühr) je Aufenthalt herunterladen
    if ((this.store.info?.wohnungen || []).some((w) => w.airbnb_erinnerung)) (d.portalAll || [])
      .filter((b) => /airbnb/i.test(b.kanal || "") && !b.storniert && !b.blockiert && b.anreise <= today)
      .forEach((b) => add("rechnungen", `airbnb:gebuehr:${b.id}`, `<div class="tt">🧾 ${t("Airbnb-Gebührenrechnung herunterladen")}${beta("airbnb_erinnerung")}${this.code(b)}
          <button class="lnk" style="margin-left:auto" data-id="${b.id}">${t("Buchung öffnen")}</button></div>
          <p>${esc(b.gast || "")}, ${t("Anreise")} ${fdowLong(b.anreise)} · ${esc(chn(b.kanal))}</p>`, `5${b.anreise}`, true));
    if (fewoOn) (d.portalAll || []).filter((b) => FEWO_RE.test(b.kanal || "") && !b.storniert && !b.blockiert && b.anreise <= today)
      .forEach((b) => [["gebuehr", "Gebührenrechnung herunterladen"], ["zahlung", "Zahlungsanforderung im Portal prüfen"]].forEach(([k, l]) =>
        add("rechnungen", `fewo:${k}:${b.id}`, `<div class="tt">🧾 ${t(l)}${beta("fewo_erinnerung")}${this.code(b)}
          <button class="lnk" style="margin-left:auto" data-id="${b.id}">${t("Buchung öffnen")}</button></div>
          <p>${esc(b.gast || "")}, ${t("Anreise")} ${fdowLong(b.anreise)} · ${esc(chn(b.kanal))}</p>`, `5${b.anreise}`, true)));
    // Portal-Rechnung noch nicht als erhalten markiert (Anreise erreicht) – älteste zuerst
    // v1.20.0: mit Lexware und „bezahlt = Rechnung gestellt laut Lexware“ setzt HA den Haken selbst → stattdessen Lexware-Aufgaben
    if (!lockP) portalAll.forEach((b) => add("rechnungen", `rechnung:${b.id}`, `<div class="tt">${t(paidIsInvoice(mean.portal) ? "Rechnung nicht als gestellt markiert" : "Nicht als erhalten markiert")}${this.code(b)}
        <button class="lnk" style="margin-left:auto" data-id="${b.id}">${t("Buchung öffnen")}</button></div>
        <p>${esc(b.gast)}, ${t("Anreise")} ${fdowLong(b.anreise)} · <span class="dot" style="background:${colorOf(apt, b.kanal)}"></span> ${esc(chn(b.kanal))}</p>
        <div class="ta"><span class="amt muted">${money(b.brutto, cur, 2)}</span>
          <button class="btn" data-pay="zahlung" data-pid="${b.id}">✓ ${t(paidIsInvoice(mean.portal) ? "Rechnung gestellt" : "Erhalten")}</button>`, `1${b.anreise}`));
    // v1.20.0 (BETA): Aufgaben aus Lexware – älteste Anreise zuerst
    for (const x of lexT?.aufgaben || []) {
      // v1.24.0: Sammel-Aufgabe Lexware-Rechnungen ohne Buchung (Abgleich laufendes Jahr)
      if (x.art === "ohne_buchung") {
        add("rechnungen", `lex:ohne_buchung:${x.anzahl}`, `<div class="tt">🧾 ${x.anzahl} ${t(x.anzahl === 1 ? "Lexware-Rechnung ohne Buchung" : "Lexware-Rechnungen ohne Buchung")}${beta("lexware_abgleich")}</div>
          <p>${t("Liste in Finanzen → Lexware-Statistik → Abgleich. Zuordnen in den Buchungsdetails der passenden Buchung mit „Rechnung aus Lexware zuordnen“ (z. B. Firmenrechnung) – oder hier abhaken.")}</p>`, `4${x.anreise}`, true);
        continue;
      }
      const b = { id: x.buchung_id, wohnung_id: x.wohnung_id, gast: x.gast, anreise: x.anreise, kanal: x.kanal };
      const sum = x.art === "rechnung_fehlt" ? money(x.brutto, cur, 2) : x.art === "abweichung" ? `${x.abweichung > 0 ? "+" : ""}${money(x.abweichung, cur, 2)}` : money(x.offen, cur, 2);
      const extra = x.art === "anzahlung_fehlt" ? ` · ${t("Anzahlung (Soll)")} ${money(x.soll_anzahlung, cur, 2)}, ${t("gezahlt")} ${money(x.gezahlt, cur, 2)}`
        : x.art === "abweichung" ? ` · ${t("Rechnungen")} ${money(x.belege_summe, cur, 2)} (${esc((x.nummern || []).join(", "))}) ${t("statt")} ${money(x.brutto, cur, 2)} ${t("in Smoobu")}` : "";
      add("rechnungen", `lex:${x.art}:${x.buchung_id}${x.art === "abweichung" ? `:${x.belege_summe}:${x.brutto}` : ""}`, `<div class="tt">🧾 ${t(LEX_HINT[x.art] || x.art)}${BETA_LEX}${this.code(b)}
          <button class="lnk" style="margin-left:auto" data-id="${x.buchung_id}">${t("Buchung öffnen")}</button></div>
        <p>${esc(x.gast || "")}, ${t("Anreise")} ${fdowLong(x.anreise)} · <span class="dot" style="background:${colorOf(apt, x.kanal)}"></span> ${esc(chn(x.kanal))}${extra}</p>
        <div class="ta"><span class="amt ${x.art === "rechnung_fehlt" ? "muted" : ""}">${sum}</span>
          ${x.link ? `<a class="btn flat" href="${esc(x.link)}" target="_blank" rel="noopener">${t("In Lexware öffnen")} ↗</a>` : ""}
          ${x.art === "rechnung_fehlt" ? `<button class="btn" data-id="${x.buchung_id}">🧾 ${t("Rechnung erstellen")}</button>` : ""}`,
        `${x.art === "anzahlung_fehlt" || x.art === "rest_offen" ? "1" : "3"}${x.anreise}`);
    }
    unpaid.forEach((b) => { const p = payInfo(b); add("rechnungen", `zahlung:${b.id}`, `<div class="tt">${t("Zahlung offen")}${this.code(b)}
        <button class="lnk" style="margin-left:auto" data-id="${b.id}">${t("Buchung öffnen")}</button></div>
        <p>${esc(b.gast)}, ${t("Anreise")} ${fdowLong(b.anreise)}${p.canPre ? ` · ${t("Anzahlung")} ${money(p.pre, cur, 2)} ${t("offen")}` : ""}</p>
        <div class="ta"><span class="amt">${money(b.offen, cur, 2)}</span>
          ${lockD ? `<span class="sub">🔒 ${t("Zahlungsstatus kommt aus Lexware")}</span>` : `
          ${p.canPre && !paidIsInvoice(mean.direkt) ? `<button class="btn flat" data-pay="anzahlung" data-pid="${b.id}">✓ ${t("Anzahlung")}</button>` : ""}
          <button class="btn" data-pay="zahlung" data-pid="${b.id}">✓ ${t(paidIsInvoice(mean.direkt) ? "Rechnung gestellt" : "Erhalten")}</button>`}`, `2${b.anreise}`); });
    // Preise, Last-Minute, Lücken aus der Empfehlung (nur mit Recht „preise“: ohne lassen sie sich nicht erledigen)
    this._taskApplies = [];
    const applyBtn = (label, cfg, primary = true) => {
      this._taskApplies.push(cfg);
      return `<button class="btn ${primary ? "" : "flat"}" data-tapply="${this._taskApplies.length - 1}">${esc(t(label))}</button>`;
    };
    for (const w of d.emp?.wohnungen || []) {
      if (!w.darf_aendern) continue;
      const ctx = { apt: w.apartment_id, cur, kanaele: w.kanaele, basis: w.basispreis?.heute };
      const tag = this.multi ? codeTag(aptCode(d.info, w.apartment_id)) : "";
      for (const mo of w.monate || []) {
        const e = mo.empfehlung || {};
        if (!e.preis_neu || e.aktion === "halten") continue;
        const label = D(`${mo.monat}-01`).toLocaleDateString(locale(), { month: "long", year: "numeric" });
        const von = mo.monat + "-01" < today ? today : mo.monat + "-01";
        const bis = iso(addDays(new Date(Number(mo.monat.slice(0, 4)), Number(mo.monat.slice(5, 7)), 1), -1));
        const floors = Object.fromEntries(Object.entries(mo.untergrenze || {}).map(([k, f]) => [k, f["2"]]));
        add("preise", `preis:${w.apartment_id}:${mo.monat}:${e.aktion}:${e.preis_neu}`, `<div class="tt">${esc(label)}: ${e.aktion === "senken" ? t("Preis senken") : t("Preis erhöhen")}${tag}</div>
          <p>${esc(t(e.grund || ""))}</p>
          <div class="ta"><span class="amt">${money(mo.basispreis, cur)} → ${money(e.preis_neu, cur)}</span>
            ${applyBtn("Übernehmen …", { ...ctx, title: `${label}: ${e.aktion === "senken" ? t("Preis senken") : t("Preis erhöhen")}`, grund: e.grund, untergrenze: floors,
              vorgabe: { von, bis, preis: e.preis_neu, ohne_feiertage: e.aktion === "senken", nur_basispreis: true, label: `${label}: ${e.aktion}` } })}`, `3${mo.monat}`);
      }
      for (const h of w.hinweise || []) {
        if (h.typ === "feiertag" && h.tage?.length) add("preise", `feiertag:${w.apartment_id}:${h.tage.map((x) => x.datum).join(",")}`,
          `<div class="tt">${esc(t(h.titel))}${tag}</div><p>${h.tage.map((x) => `${fdate(x.datum)} ${esc(t(x.name))}`).join(" · ")}</p>
          <div class="ta">${applyBtn(`+${h.prozent} % ${t("übernehmen")} …`, { ...ctx, title: h.titel, grund: h.text,
            vorgabe: { tage: h.tage.map((x) => x.datum), prozent: h.prozent, label: h.titel } })}`, `4${h.tage[0].datum}`);
        if (h.typ === "wochenende" && h.prozent) add("preise", `wochenende:${w.apartment_id}:${h.prozent}`,
          `<div class="tt">${esc(t(h.titel))}${tag}</div><p>${esc(t(h.text))}</p>
          <div class="ta">${applyBtn(`Fr/Sa +${h.prozent} % …`, { ...ctx, title: h.titel, grund: h.text,
            vorgabe: { von: today, bis: iso(addDays(D(today), 59)), wochentage: h.wochentage, prozent: h.prozent, nur_basispreis: true, label: h.titel } })}`, "5");
        if (h.typ === "lastminute") for (const x of h.naechte || []) {
          if (!x.vorschlag_preis) continue;
          add("lastminute", `lm:${w.apartment_id}:${x.datum}:${x.vorschlag_preis}`, `<div class="tt">${t("Last-Minute")} ${fdowLong(x.datum)}${tag}</div>
            <p>${esc(t(x.grund))} · ${t("Untergrenze")} ${money(x.untergrenze, cur)}</p>
            <div class="ta"><span class="amt">${money(x.preis, cur)} → ${money(x.vorschlag_preis, cur)}</span>
              ${applyBtn("Übernehmen …", { ...ctx, title: `${t("Last-Minute")} ${fdate(x.datum)}`, grund: x.grund,
                untergrenze: Object.fromEntries((w.kanaele || []).map((k) => [k.kanal, x.untergrenze])),
                vorgabe: { tage: [x.datum], preis: x.vorschlag_preis, label: `Last-Minute ${x.datum}` } })}`, `0${x.datum}`);
        }
        if (h.typ === "luecke") for (const x of h.luecken || []) {
          add("luecken", `luecke:${w.apartment_id}:${x.von}:${x.naechte}`, `<div class="tt">${t("Lücke")} ${fdowLong(x.von)} · ${plural(x.naechte, t("Nacht"), t("Nächte"))}${tag}</div>
            <p>${x.buchbar ? t("Einzelne Nächte zwischen zwei Gästen bucht kaum jemand zum vollen Preis.") : `${t("Mindestaufenthalt")} ${x.mindestaufenthalt} – ${t("so nicht buchbar")}`}</p>
            <div class="ta"><span class="amt">${money(x.preis, cur)}${x.vorschlag_preis ? ` → ${money(x.vorschlag_preis, cur)}` : ""}</span>
              ${applyBtn("Anpassen …", { ...ctx, title: `${t("Lücke")} ${fdate(x.von)}`, grund: "",
                untergrenze: Object.fromEntries((w.kanaele || []).map((k) => [k.kanal, x.untergrenze])),
                vorgabe: { tage: x.tage, preis: x.vorschlag_preis, mindestaufenthalt: x.buchbar ? null : x.naechte, label: `Lücke ${x.von}` } })}`, `6${x.von}`);
        }
      }
    }
    // v1.19.0: Reinigungen der nächsten 7 Tage ohne Zuweisung → „Reinigung“ (Button führt zum Reinigungsboard).
    // Schlüssel mit Abreisetag: verschiebt sich die Abreise, erscheint die Aufgabe neu.
    const week = iso(addDays(D(today), 7));
    // v1.20.0: nach dem geplanten Reinigungstag (`tag`)
    for (const x of (d.cleaning?.reinigungen || []).filter((c) => !c.zugewiesen && c.status !== "erledigt" && (c.tag || c.datum) >= today && (c.tag || c.datum) <= week)) {
      add("reinigung", `reinigung:${x.key}`, `<div class="tt">🧹 ${t("Reinigung nicht zugewiesen")}${this.multi && x.kuerzel ? codeTag(x.kuerzel) : ""}</div>
        <p>${x.tag && x.tag !== x.datum ? `📅 ${fdowLong(x.tag)}` : `${fdowLong(x.datum)} ${t("ab")} ${uhr(x.check_out)}`}${x.wechsel ? ` · 🔄 ${t("Gästewechsel")}, ${t("Anreise")} ${uhr(x.naechste?.check_in)}` : ""}${x.hund ? " · 🐕" : ""}</p>
        <div class="ta"><span class="sub">${daysWord(nightsBetween(today, x.tag || x.datum))}</span><button class="btn" data-goclean>${t("Zuweisen")} →</button>`, `0${x.tag || x.datum}`);
    }
    // v1.20.0: statischer Türcode – Buchung ohne gültigen Code (dringend, nach Anreise) bzw. Code läuft bald ab
    for (const x of d.doorT?.aufgaben || []) {
      const fehlt = x.art === "code_fehlt";
      add("einrichtung", x.key, `<div class="tt">🔑 ${t(fehlt ? "Buchung ohne Türcode" : "Türcode läuft ab")}${this.multi && x.kuerzel ? codeTag(x.kuerzel) : ""}
          ${fehlt ? `<button class="lnk" style="margin-left:auto" data-id="${x.buchung_id}">${t("Buchung öffnen")}</button>` : ""}</div>
        <p>${fehlt ? `${esc(x.gast || "")}, ${t("Anreise")} ${fdowLong(x.anreise)} – ${t("für diesen Tag ist kein statischer Code eingetragen.")}`
          : `${t("Statischer Code gilt bis")} ${fdowLong(x.bis)} – ${t("noch kein nächster Code eingetragen.")}`}</p>
        <div class="ta"><span class="sub">${fehlt ? daysWord(nightsBetween(today, x.anreise)) : ""}</span><button class="btn" data-news-go="opt-tuercode-gueltig">${t("Einstellen")} →</button>`,
        `${fehlt ? "0" : "2"}${x.anreise || x.bis}`);
    }
    // v1.18.0: neue Einstellungen der Integration → „Einrichtung“ (nur wer Einstellungen ändern darf)
    if (rightsOf(allApartment(d.info)).has("einstellungen")) News.list.filter((x) => x.art === "einstellung").forEach((n, i) => {
      add("einrichtung", `einrichtung:${n.id}`, `<div class="tt">⚙ ${esc(News.title(n))}</div><p>${esc(News.text(n))}</p>
        <div class="ta"><span class="sub">${t("Neu in")} v${esc(n.version)}</span><button class="btn" data-news-go="${esc(n.id)}">${t("Einstellen")} →</button>`, `8${String(i).padStart(2, "0")}`); // Reihenfolge wie im Register
    });
    const zustand = d.taskState?.zustand || {};
    const cats = (d.taskState?.kategorien?.length ? d.taskState.kategorien : TASK_CATS.map(([k]) => k));
    const visible = tasks.filter((x) => cats.includes(x.cat) && !zustand[x.key]).sort((a, b) => a.sort.localeCompare(b.sort));
    const hidden = tasks.filter((x) => cats.includes(x.cat) && zustand[x.key]).length;
    const sel = cats.includes(this._state.taskTab) ? this._state.taskTab : "alle";
    const count = (c) => visible.filter((x) => x.cat === c).length;
    const chipsHtml = `<div class="tchips"><button data-ttab="alle" aria-pressed="${sel === "alle"}">${t("Alle")} <b>${visible.length}</b></button>${TASK_CATS
      .filter(([k]) => cats.includes(k)).map(([k, l]) => `<button data-ttab="${k}" aria-pressed="${sel === k}">${t(l)}${count(k) ? ` <b>${count(k)}</b>` : ""}</button>`).join("")}</div>`;
    // „Alle“: je Kategorie höchstens 2 (Spalte bleibt kurz), dann Hinweis auf den Reiter
    let shown = visible.filter((x) => sel === "alle" || x.cat === sel);
    const more = [];
    if (sel === "alle") {
      const per = {}, lim = isNarrow() ? 1 : 2; // Handy: je Kategorie eine, Rest über „weitere“
      shown = shown.filter((x) => { per[x.cat] = (per[x.cat] || 0) + 1; return per[x.cat] <= lim; });
      for (const [k, l] of TASK_CATS) if (count(k) > lim) more.push(`<button class="lnk" data-ttab="${k}">${t(l)}: ${t("weitere")} ${count(k) - lim}</button>`);
    }
    const catLabel = Object.fromEntries(TASK_CATS);
    const todo = shown.map((x) => `<div class="todo ${x.cat === "nachrichten" ? "msg" : ""}" data-cat="${x.cat}">${sel === "alle" ? `<span class="tcat">${t(catLabel[x.cat])}</span>` : ""}${x.html}
        ${x.hint ? `<span class="tact"><button class="lnk" data-tdone="${esc(x.key)}" data-tcat="${x.cat}" title="${t("Als erledigt ausblenden")}">✓ ${t("Erledigt")}</button></span>` : `<span class="tact"><button class="lnk" data-tdone="${esc(x.key)}" data-tcat="${x.cat}" title="${t("Als erledigt ausblenden")}">✓ ${t("Erledigt")}</button>
        <button class="lnk" data-tlater="${esc(x.key)}" data-tcat="${x.cat}" title="${t("Morgen wieder zeigen")}">${t("Später")}</button></span>`}</div></div>`).join("");
    const todoFoot = (sel === "alle" || sel === "rechnungen" ? (later.length ? `<div class="sub" style="padding:4px 2px">${t("Später fällig")}: ${plural(later.length, t("Buchung"), t("Buchungen"))}, ${money(later.reduce((a, b) => a + b.offen, 0), cur, 2)}</div>` : "") : "")
      + (more.length ? `<div class="sub" style="padding:4px 2px;display:flex;flex-wrap:wrap;gap:4px 14px">${more.join("")}</div>` : "")
      + (hidden ? `<div class="sub" style="padding:4px 2px">${hidden} ${t("erledigt bzw. später – ausgeblendet")}</div>` : "");
    return `<section class="three">
      <div class="panel tasks"><div class="ph"><h2>${t("Wartet auf dich")}</h2></div>${chipsHtml}${todo ? `<div class="todos">${todo}</div>` : `<div class="done">✓ ${t("Alles erledigt.")}</div>`}${todoFoot}</div>
      <div class="side"><div class="panel"><div class="ph"><h2>${t("Nächste Anreisen")}</h2></div>${arrivals || `<div class="done">${t("Keine Anreisen geplant.")}</div>`}</div>
      <div class="panel"><div class="ph"><h2>${t("Freie Zeiträume")}</h2><span class="sub">${t("nächste")} ${this._config.gap_days} ${t("Tage")}</span></div>${gapRows || `<div class="done">${t("Alles belegt.")}</div>`}</div></div></section>`;
  }

  body(d) {
    const { month, ytd, today } = d;
    if (!d.fin) return `<div class="ov">${this.multi ? this.heroMulti(d) : this.heroSingle(d)}${this.band(d)}${this.lists(d)}</div>`;
    return `<div class="ov">${this.multi ? this.heroMulti(d) : this.heroSingle(d)}${this.band(d)}${this.kpis(d)}${this.lists(d)}
      <p class="foot">${t("Vergleich")}: ${monthName(today)} ${t("ggü. Buchungsstand am")} ${fdate(month.stichtag_vergleich)},
        ${t("Jahr ggü.")} ${fdate(ytd.vergleich?.von)}–${fdate(iso(addDays(D(ytd.vergleich?.bis || today), -1)))}. ${t("PP = Prozentpunkte")}.
        ${t("Prognose")} = ${t("gebucht + Nachbuchungen wie im Vorjahr")}. ${t("Verläufe: kräftige Linie = letzte 12 Monate bzw. dieses Jahr, blasse Linie = Vorjahr.")}</p></div>`;
  }
  bind(root) {
    root.querySelectorAll("[data-id]").forEach((el) => el.addEventListener("click", (e) => { e.stopPropagation(); this.openBooking(Number(el.dataset.id)); }));
    // v1.18.0: Aufgaben-Board – Reiter, Übernehmen, Erledigt/Später (gespeichert im Backend)
    root.querySelectorAll("[data-ttab]").forEach((el) => el.addEventListener("click", () => this.setState({ taskTab: el.dataset.ttab })));
    root.querySelectorAll("[data-tapply]").forEach((el) => el.addEventListener("click", async () => {
      const cfg = this._taskApplies?.[Number(el.dataset.tapply)];
      if (cfg && (await priceDialog(this, cfg))) this._reload();
    }));
    const taskSet = async (el, aktion) => {
      el.disabled = true;
      try {
        await this.store.ws("smoobu/tasks/set", { ...this.target, key: el.dataset.tdone || el.dataset.tlater, kategorie: el.dataset.tcat, aktion }, { cache: false });
        toast(aktion === "erledigt" ? `✓ ${t("Erledigt")}` : t("Morgen wieder da"));
        this._reload();
      } catch (e) { el.disabled = false; toast(`${t("Fehler")}: ${e?.message || e}`); }
    };
    root.querySelectorAll("[data-tdone]").forEach((el) => el.addEventListener("click", (e) => { e.stopPropagation(); taskSet(el, "erledigt"); }));
    root.querySelectorAll("[data-tlater]").forEach((el) => el.addEventListener("click", (e) => { e.stopPropagation(); taskSet(el, "spaeter"); }));
    // v1.17.0: Zahlung/Anzahlung direkt als erhalten markieren (Neuladen übernimmt store.service)
    root.querySelectorAll("[data-pay]").forEach((el) => el.addEventListener("click", async (e) => {
      e.stopPropagation();
      const b = this._payBookings?.get(Number(el.dataset.pid));
      if (!b || el.disabled) return;
      el.disabled = true;
      if (!(await markPayment(this.store, b, el.dataset.pay, true, this._payCur))) el.disabled = false;
    }));
    // v1.22.0b1 (#29): Vorschlag des Auslastungsoptimierers umsetzen / ignorieren
    const optAct = async (el, ignore) => {
      const [rid, apt, entry] = (ignore ? el.dataset.optign : el.dataset.optgo).split("|");
      if (!ignore && !(await confirmDialog(t("Buchung in die andere Unterkunft umbuchen? Zeitraum und Preis bleiben gleich.")))) return;
      el.disabled = true;
      try {
        await this.store.ws("smoobu/optimizer/apply", { ...(entry ? { entry_id: entry } : this.target), reservation_id: Number(rid),
          wohnung_id: Number(apt), ignorieren: ignore }, { cache: false });
        toast(ignore ? t("Ignoriert") : `🔀 ${t("Umgebucht")}`); this.store.invalidate(); this._reload();
      } catch (e) { el.disabled = false; toast(`${t("Fehler")}: ${e?.message || e}`); }
    };
    const optKi = async (el, ok) => {
      const [vid, entry] = (ok ? el.dataset.optkiok : el.dataset.optkino).split("|");
      if (ok && !(await confirmDialog(t("Regel übernehmen? Die Einstellung wird sofort geändert.")))) return;
      el.disabled = true;
      try {
        await this.store.ws("smoobu/optimizer/ai", { ...(entry ? { entry_id: entry } : this.target), aktion: ok ? "uebernehmen" : "ablehnen", vorschlag_id: vid }, { cache: false });
        toast(ok ? t("Übernommen") : t("Erledigt")); this.store.invalidate(); this._reload();
      } catch (e) { el.disabled = false; toast(`${t("Fehler")}: ${e?.message || e}`); }
    };
    const fotoAct = async (el, aktion, extra) => {
      if (aktion === "freigeben" && !(await confirmDialog(t("Freigeben? Es wird eine interne Notiz an der Buchung in Smoobu geschrieben und beim Gast vermerkt.")))) return;
      el.disabled = true;
      try { await this.store.ws("smoobu/fotos/set", { ...this.target, aktion, ...extra }, { cache: false }); toast(t("Gespeichert")); this._reload(); }
      catch (e) { el.disabled = false; toast(`${t("Fehler")}: ${e?.message || e}`); }
    };
    root.querySelectorAll("[data-fotook]").forEach((el) => el.addEventListener("click", (e) => { e.stopPropagation(); fotoAct(el, "freigeben", { meldung_id: el.dataset.fotook }); }));
    root.querySelectorAll("[data-fotono]").forEach((el) => el.addEventListener("click", (e) => { e.stopPropagation(); fotoAct(el, "verwerfen", { meldung_id: el.dataset.fotono }); }));
    root.querySelectorAll("[data-matdone]").forEach((el) => el.addEventListener("click", (e) => { e.stopPropagation(); fotoAct(el, "material_erledigt", { meldung_id: el.dataset.matdone }); }));
    root.querySelectorAll("[data-fotokidone]").forEach((el) => el.addEventListener("click", (e) => { e.stopPropagation(); fotoAct(el, "ki_erledigt", { reinigung: el.dataset.fotokidone }); }));
    const profAct = async (el, ok) => {
      if (!ok && !(await confirmDialog(t("Vorschlag verwerfen? Der nächste Lauf erstellt einen neuen.")))) return;
      el.disabled = true;
      try { await this.store.ws("smoobu/assistant/job", { ...this.target, job: ok ? "profil_ok" : "profil_nein" }, { cache: false }); toast(ok ? t("Übernommen") : t("Verworfen")); this._reload(); }
      catch (e) { el.disabled = false; toast(`${t("Fehler")}: ${e?.message || e}`); }
    };
    root.querySelectorAll("[data-profok]").forEach((el) => el.addEventListener("click", (e) => { e.stopPropagation(); profAct(el, true); }));
    root.querySelectorAll("[data-profno]").forEach((el) => el.addEventListener("click", (e) => { e.stopPropagation(); profAct(el, false); }));
    root.querySelectorAll("[data-optkiok]").forEach((el) => el.addEventListener("click", (e) => { e.stopPropagation(); optKi(el, true); }));
    root.querySelectorAll("[data-optkino]").forEach((el) => el.addEventListener("click", (e) => { e.stopPropagation(); optKi(el, false); }));
    root.querySelectorAll("[data-optgo]").forEach((el) => el.addEventListener("click", (e) => { e.stopPropagation(); optAct(el, false); }));
    root.querySelectorAll("[data-optign]").forEach((el) => el.addEventListener("click", (e) => { e.stopPropagation(); optAct(el, true); }));
    root.querySelectorAll("[data-apt]").forEach((el) => el.addEventListener("click", () => { AptSel.value = Number(el.dataset.apt); }));
    // v1.17.1: nicht buchbare Lücke → Belegungsplan mit markierten Tagen und vorausgefülltem Mindestaufenthalt
    root.querySelectorAll("[data-fix]").forEach((el) => el.addEventListener("click", () => {
      const [apt, von, bis, n] = el.dataset.fix.split("|");
      Preselect.set({ apt: Number(apt), von, bis, min: Number(n) });
      const path = this.kalenderPath;
      const parts = location.pathname.split("/").filter(Boolean);
      history.pushState(null, "", path.startsWith("/") ? path : `/${parts[0] || "lovelace"}/${path}`);
      window.dispatchEvent(new CustomEvent("location-changed", { detail: { replace: false } }));
    }));
    // v1.19.0: Aufgabe „Reinigung nicht zugewiesen“ → Seite Reinigung.
    // Korrektur 21.11.2026: Fehlt die Ansicht im Dashboard, leitete HA auf die erste Ansicht um (z. B. Host-Seite) →
    // stattdessen Hinweis, wie die Seite angelegt wird.
    root.querySelectorAll("[data-goclean]").forEach((el) => el.addEventListener("click", (e) => {
      e.stopPropagation();
      const known = viewPathsOf(this);
      if (known && !known.has("smoobu-reinigung")) {
        toast(t("Seite „Reinigung“ fehlt in diesem Dashboard – Ansicht mit Pfad smoobu-reinigung und der Karte custom:smoobu-cleaning-card anlegen (Vorlage: docs/dashboard-vorlage.yaml)."));
        return;
      }
      const parts = location.pathname.split("/").filter(Boolean);
      history.pushState(null, "", `/${parts[0] || "lovelace"}/smoobu-reinigung`);
      window.dispatchEvent(new CustomEvent("location-changed", { detail: { replace: false } }));
    }));
    root.querySelectorAll("[data-entity]").forEach((el) => el.addEventListener("click", () => {
      this.dispatchEvent(new CustomEvent("hass-more-info", { detail: { entityId: el.dataset.entity }, bubbles: true, composed: true }));
    }));
  }
}

// ===========================================================================
// Belegungsplan mit Preisen
// ===========================================================================
const MONTH_FMT = { month: "short", year: "2-digit" };
class SmoobuTimelineCard extends SmoobuCard {
  static defaults = { title: "", months: 3, show_prices: true, actions: true };
  static initialState = () => ({ offset: 0, selStart: null, selEnd: null, selApt: null, panel: null });
  static css = `
    .months { min-width: 920px; }
    .month { display: grid; grid-template-columns: 78px 1fr; align-items: stretch; border-bottom: 1px solid var(--sm-line); }
    .month:last-child { border-bottom: 0; }
    .ml { font-weight: 650; font-size: .86rem; padding: 8px 8px 0 0; text-transform: capitalize; display: flex; flex-direction: column; gap: 4px; }
    .ml .ak { margin: 0; align-self: flex-start; }
    .arow { display: grid; grid-template-columns: 78px 1fr; }
    .arow + .arow { border-top: 1px dashed var(--sm-line); }
    .days { position: relative; display: grid; grid-template-columns: repeat(31, 1fr); }
    .c { height: 78px; border-left: 1px solid var(--sm-line); font-size: .7rem; padding: 3px 3px 0; cursor: pointer; position: relative;
      color: var(--sm-muted); user-select: none; }
    .multi .c { height: 70px; }
    .c.we { background: var(--sm-surf2); }
    .c.today { box-shadow: inset 0 0 0 2px var(--sm-accent); border-radius: 4px; }
    .c.today .d { color: var(--sm-accent); }
    .c.past .d { color: var(--sm-muted); font-weight: 500; }
    .c.sel { background: color-mix(in srgb, var(--sm-accent) 22%, transparent); }
    .c.dep { box-shadow: inset 3px 0 0 var(--sm-accent); background: color-mix(in srgb, var(--sm-accent) 7%, transparent); } /* Abreisetag */
    .c.badgap { background: repeating-linear-gradient(45deg, color-mix(in srgb, var(--sm-bad) 14%, transparent) 0 4px, transparent 4px 8px); }
    .c.none { cursor: default; background: none; border-left-color: transparent; }
    .c .d { font-weight: 650; color: var(--sm-ink); }
    .c .p { position: absolute; bottom: 3px; left: 2px; right: 2px; text-align: center; }
    .c .ms { position: absolute; bottom: 16px; left: 2px; right: 2px; text-align: center; font-size: .7rem; }
    .bar { position: absolute; top: 22px; height: 24px; border-radius: 7px; font-size: .74rem; font-weight: 650; line-height: 22px;
      padding: 0 8px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; cursor: pointer; color: var(--sm-ink);
      background: color-mix(in srgb, var(--c) 18%, var(--sm-surf)); border: 1px solid color-mix(in srgb, var(--c) 55%, transparent); border-left: 4px solid var(--c); }
    .multi .bar { top: 18px; height: 22px; line-height: 20px; }
    .bar:hover { background: color-mix(in srgb, var(--c) 30%, var(--sm-surf)); }
    .bar.cl { border-top-left-radius: 0; border-bottom-left-radius: 0; border-left-style: dashed; }
    .bar.cr { border-top-right-radius: 0; border-bottom-right-radius: 0; }
    .bar.blocked { background: repeating-linear-gradient(135deg, color-mix(in srgb, var(--sm-block) 35%, transparent) 0 3px, transparent 3px 8px);
      border-color: var(--sm-block); color: var(--sm-muted); }
    @media (max-width: 700px) { .head { gap: 6px; } .head h2 { flex: 1 0 100%; } }
    .legend { display: flex; flex-wrap: wrap; gap: 14px; font-size: .8rem; color: var(--sm-muted); margin-top: 12px; }
    .legend span { display: inline-flex; gap: 6px; align-items: center; }
    .hatch { background: repeating-linear-gradient(135deg, var(--sm-block) 0 2px, transparent 2px 5px); outline: 1px solid var(--sm-block); }
    .panel { margin-top: 14px; padding: 12px 14px; border-radius: var(--sm-rs); border: 1px solid var(--sm-accent);
      background: color-mix(in srgb, var(--sm-accent) 6%, var(--sm-surf)); display: flex; gap: 10px; flex-wrap: wrap; align-items: center; }
    .panel input { width: 110px; }
  `;
  async load() {
    const apt = await this.apartment();
    const info = await this.store.getInfo();
    const today = info.heute;
    const start = addMonths(D(today.slice(0, 8) + "01"), this._state.offset);
    const end = addMonths(start, Number(this._config.months) || 3);
    const tg = this.target;
    const rs = D(today) > start ? D(today) : start;
    const apts = this.multi ? info.wohnungen.filter((w) => !tg.entry_id || w.entry_id === tg.entry_id) : [apt];
    const [list, ...rates] = await Promise.all([
      this.store.ws("smoobu/bookings", { ...tg, start: iso(start), end: iso(end) }),
      ...apts.map((w) => this._config.show_prices && rs < end
        ? this.store.ws("smoobu/rates", { ...tg, apartment_id: w.apartment_id, start: iso(rs), end: iso(addDays(end, 21)) }).then((r) => r.preise).catch(() => ({}))
        : Promise.resolve({})),
    ]);
    return { apt, apts, today, start, end, bookings: list.buchungen.filter((b) => !b.storniert),
      ratesBy: Object.fromEntries(apts.map((w, i) => [w.apartment_id, rates[i] || {}])) };
  }
  body({ apt, apts, today, start, end, bookings, ratesBy }) {
    const cur = apt.currency;
    // v1.17.1: Vorauswahl aus der Übersicht („Anpassen“ bei nicht buchbarer Lücke) einmalig übernehmen
    const pre = this._config.actions ? Preselect.take() : null;
    if (pre && apts.some((w) => w.apartment_id === pre.apt || !this.multi)) {
      Object.assign(this._state, { selStart: pre.von, selEnd: pre.bis, selApt: this.multi ? pre.apt : null, panel: "rate", preMin: pre.min });
      if (pre.von < iso(start) || pre.von >= iso(end)) Preselect.set(pre); // außerhalb der angezeigten Monate: nicht verbrauchen
    }
    const { selStart, selEnd, selApt } = this._state;
    const [lo, dep] = calSel(selStart, selEnd); // Anreise, Abreise (exklusiv)
    const own = (w) => bookings.filter((b) => !this.multi || b.wohnung_id === w.apartment_id);
    // Nächte in Lücken, die wegen Mindestaufenthalt nicht buchbar sind (je Wohnung)
    const bad = {};
    for (const w of apts) {
      bad[w.apartment_id] = new Set();
      for (const g of findGaps(own(w), ratesBy[w.apartment_id], iso(D(today) > start ? D(today) : start), Math.max(nightsBetween(iso(start), iso(end)), 1))) {
        if (!g.buchbar) for (let d = D(g.von); d < D(g.bis); d = addDays(d, 1)) bad[w.apartment_id].add(iso(d));
      }
    }
    const rows = [];
    for (let m = new Date(start); m < end; m = addMonths(m, 1)) {
      const dim = new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate();
      const mStart = iso(m), mEnd = iso(addMonths(m, 1));
      const aptRows = apts.map((w, wi) => {
        const rates = ratesBy[w.apartment_id] || {};
        let cells = "";
        for (let i = 1; i <= 31; i++) {
          if (i > dim) { cells += `<div class="c none"></div>`; continue; }
          const day = new Date(m.getFullYear(), m.getMonth(), i);
          const ds = iso(day);
          const r = rates[ds];
          const isSel = lo && selApt === w.apartment_id && ds >= lo && ds < dep;
          const isDep = lo && selApt === w.apartment_id && ds === dep; // Abreisetag: markiert, aber keine Nacht
          const cls = ["c", day.getDay() % 6 === 0 ? "we" : "", ds === today ? "today" : "", ds < today ? "past" : "",
            isSel ? "sel" : "", isDep ? "dep" : "", bad[w.apartment_id].has(ds) ? "badgap" : ""].join(" ");
          const wd = day.toLocaleDateString(locale(), { weekday: "narrow" });
          cells += `<div class="${cls}" data-day="${ds}" data-apt="${w.apartment_id}"><span class="d">${i}</span> ${wd}
            ${r && r.min_length_of_stay > 1 ? `<div class="ms">☾${r.min_length_of_stay}</div>` : ""}
            ${r && r.price ? `<div class="p">${num(r.price)}</div>` : ""}</div>`;
        }
        let bars = "";
        for (const b of own(w)) {
          if (b.abreise <= mStart || b.anreise >= mEnd) continue;
          const a = D(b.anreise), d = D(b.abreise);
          const cutL = b.anreise < mStart, cutR = b.abreise > mEnd;
          const left = cutL ? 0 : (a.getDate() - 1 + 0.55) / 31;
          const right = cutR ? dim / 31 : Math.min((b.abreise === mEnd ? dim + 0.45 : d.getDate() - 1 + 0.45) / 31, 1);
          const label = b.blockiert ? `🔒 ${b.sperre_titel ? esc(b.sperre_titel) : t("Gesperrt")}${b.notiz ? ", " + esc(b.notiz) : ""}` : `${esc(b.gast || "")}${b.hund ? " 🐕" : ""}`;
          bars += `<div class="bar ${b.blockiert ? "blocked" : ""} ${cutL ? "cl" : ""} ${cutR ? "cr" : ""}" data-id="${b.id}"
            title="${esc(b.blockiert ? (b.sperre_titel ? `${t("Sperrzeit")}: ${b.sperre_titel}` : t("Sperrzeit")) : `${b.gast}, ${b.personen} P., ${chn(b.kanal)}, ${money(b.brutto, cur)}`)}"
            style="left:calc(${(left * 100).toFixed(3)}%);width:calc(${((right - left) * 100).toFixed(3)}%);--c:${colorOf(apt, b.kanal)}">${label}</div>`;
        }
        const lab = `${wi === 0 ? `<span>${m.toLocaleDateString(locale(), MONTH_FMT)}</span>` : ""}${this.multi ? `<span class="ak" title="${esc(w.name)}">${esc(w.kuerzel)}</span>` : ""}`;
        return `<div class="arow"><div class="ml">${lab}</div><div class="days">${cells}${bars}</div></div>`;
      }).join("");
      rows.push(`<div class="month" style="grid-template-columns:1fr">${aptRows}</div>`);
    }
    const nights = lo ? nightsBetween(lo, dep) : 0;
    const p = this._state.panel;
    const selName = this.multi ? apts.find((w) => w.apartment_id === selApt)?.name : "";
    const panel = !this._config.actions ? "" : lo ? `<div class="panel">
        <b>${selName ? `${esc(selName)}: ` : ""}${t("Anreise")} ${fdow(lo)} → ${t("Abreise")} ${fdow(dep)} (${plural(nights, t("Nacht"), t("Nächte"))})</b>
        ${p === "block" ? `<input data-k="notice" placeholder="${t("Grund (optional)")}" style="width:180px">
            <button class="btn" data-act="do-block">${t("Sperren")}</button>`
          : p === "rate" ? `<label>${t("Preis/Nacht")} <input data-k="price" type="number" min="1" step="1"></label>
            <label>${t("Mindestaufenthalt")} <input data-k="min" type="number" min="1" max="90" style="width:70px" value="${this._state.preMin || ""}"></label>
            <button class="btn" data-act="do-rate">${t("Speichern")}</button>`
          : `${can("belegung", this.target.apartment_id) ? `<button class="btn" data-act="block">🔒 ${t("Sperren")}</button>` : ""}${can("preise", this.target.apartment_id) ? `<button class="btn" data-act="rate">€ ${t("Preis setzen")}</button>` : ""}`}
        <button class="btn flat" data-act="clear">${t("Abbrechen")}</button></div>`
      : `<div class="legend">${t("Zeitraum markieren: Anreise, dann Abreise antippen (ein Tipp = 1 Nacht)")}${neuBadge("neu-kalenderauswahl")}</div>`;
    const chans = apts.flatMap((w) => w.kanaele).filter((c, i, a) => a.findIndex((x) => x.name === c.name) === i);
    return `
      <div class="head"><h2>${esc(this._config.title || t("Kalender & Preise"))}</h2>
        ${this._config.actions && can("belegung", this.target.apartment_id) ? `<button class="btn" data-act="new" title="${t("Sperre oder Buchung eintragen")}" aria-label="${t("Sperre oder Buchung eintragen")}">＋</button>${beta("kalender_neu")}` : ""}
        <button class="btn flat" data-act="prev" aria-label="${t("Zurück")}">◀</button><button class="btn flat" data-act="now">${t("Heute")}</button>
        <button class="btn flat" data-act="next" aria-label="${t("Weiter")}">▶</button></div>
      <div class="scroll"><div class="months ${this.multi ? "multi" : ""}">${rows.join("")}</div></div>
      <div class="legend">${chans.map((c) => `<span><span class="dot" style="background:${chColor(c.name)}"></span>${esc(chn(c.name))}</span>`).join("")}
        <span><span class="dot hatch"></span>${t("Gesperrt")}</span>
        <span><span class="dot" style="background:var(--sm-bad)"></span>${t("nicht buchbar")} (${t("Mindestaufenthalt zu hoch")})</span>
        ${this._config.show_prices ? `<span>${t("Zahl unten = Preis/Nacht")}, ☾ = ${t("Mindestaufenthalt")}</span>` : ""}
        ${this.multi ? apts.map((w) => `<span>${codeTag(w.kuerzel)} ${esc(w.name)}</span>`).join("") : ""}</div>
      ${panel}`;
  }
  bind(root) {
    root.querySelectorAll(".bar").forEach((el) => el.addEventListener("click", (e) => { e.stopPropagation(); this.openBooking(Number(el.dataset.id)); }));
    if (this._config.actions) root.querySelectorAll(".c[data-day]").forEach((el) => el.addEventListener("click", () => {
      const d = el.dataset.day, a = Number(el.dataset.apt);
      const { selStart, selEnd, selApt } = this._state;
      if (!selStart || selEnd || selApt !== a) this.setState({ selStart: d, selEnd: null, selApt: a, panel: null });
      else this.setState({ selEnd: d });
    }));
    root.querySelectorAll("[data-act]").forEach((el) => el.addEventListener("click", () => this.act(el.dataset.act)));
  }
  // [Anreise, Abreise) der Auswahl (v1.18.0)
  range() { return calSel(this._state.selStart, this._state.selEnd); }
  async act(a) {
    const off = this._state.offset;
    if (a === "prev") return this.setState({ offset: off - 1 }, true);
    if (a === "next") return this.setState({ offset: off + 1 }, true);
    if (a === "now") return this.setState({ offset: 0 }, true);
    if (a === "clear") return this.setState({ selStart: null, selEnd: null, panel: null, preMin: null });
    // v1.20.0b6: „＋“ bzw. „Sperren“ nach Markierung → Maske (Sperre mit Titel oder Direktbuchung), Auswahl vorbelegt
    if (a === "new" || a === "block") {
      const [lo, dep] = this._state.selStart ? this.range() : [null, null];
      const r = await newEntryDialog(this, lo ? { anreise: lo, abreise: dep, apt: this._state.selApt || undefined } : {});
      if (!r) return;
      this.setState({ selStart: null, selEnd: null, selApt: null, panel: null, preMin: null }, true);
      // Neue Buchung: Buchungsdetails öffnen (dort z. B. gleich die Rechnung erstellen)
      if (r.art === "buchung" && r.id) setTimeout(() => this.openBooking(r.id), 600);
      return;
    }
    if (a === "rate") return this.setState({ panel: a });
    const [lo, dep] = this.range();
    const last = iso(addDays(D(dep), -1)); // letzte Nacht (Preise gelten je Nacht, inklusive)
    // Aktionen gehören immer zu genau einer Wohnung: der markierten Zeile
    const aptId = this._state.selApt || (await this.apartment()).apartment_id;
    try {
      if (a === "do-block") {
        const notice = this.$('[data-k="notice"]')?.value || undefined;
        if (!(await confirmDialog(`${t("Sperren")}: ${t("Anreise")} ${fdate(lo)} → ${t("Abreise")} ${fdate(dep)} (${plural(nightsBetween(lo, dep), t("Nacht"), t("Nächte"))})?`))) return;
        await this.store.service("block_period", { apartment_id: aptId, start_date: lo, end_date: dep, ...(notice ? { notice } : {}) });
      } else if (a === "do-rate") {
        const price = this.$('[data-k="price"]')?.value, min = this.$('[data-k="min"]')?.value;
        if (!price && !min) return;
        if (!(await confirmDialog(`${t("Preis setzen")}: ${t("Nächte")} ${fdate(lo)} – ${fdate(last)}${price ? `, ${price} €` : ""}${min ? `, ☾${min}` : ""}?`))) return;
        await this.store.service("set_rates", { apartment_id: aptId, start_date: lo, end_date: last,
          ...(price ? { price: Number(price) } : {}), ...(min ? { min_stay: Number(min) } : {}) });
      }
      toast(t("Gespeichert"));
      this.setState({ selStart: null, selEnd: null, selApt: null, panel: null, preMin: null }, true);
    } catch (e) {
      toast(`${t("Fehler")}: ${e.message || e}`);
    }
  }
}

// Bestätigungsdialog (eigener, damit er über allen HA-Dialogen liegt)
function confirmDialog(text) {
  return new Promise((resolve) => {
    const wrap = document.createElement("div");
    const p = PAL[DARK ? "dark" : "light"];
    wrap.style.cssText = "position:fixed;inset:0;background:rgba(0,0,0,.45);z-index:10002;display:flex;align-items:center;justify-content:center;padding:16px";
    wrap.innerHTML = `<div style="background:${p.surf};color:${p.ink};padding:22px;border-radius:16px;max-width:380px;font:15px/1.45 ${FONT_ATTR};border:1px solid ${p.line};box-shadow:0 12px 40px rgba(0,0,0,.3)">
      <div style="margin-bottom:18px">${esc(text)}</div><div style="display:flex;gap:8px;justify-content:flex-end">
      <button data-v="0" style="font:600 14px ${FONT_ATTR};padding:8px 16px;border-radius:999px;border:1px solid ${p.line};background:none;color:${p.acc};cursor:pointer">${t("Nein")}</button>
      <button data-v="1" style="font:600 14px ${FONT_ATTR};padding:8px 16px;border-radius:999px;border:none;background:${p.acc};color:${p.accInk};cursor:pointer">${t("Ja")}</button></div></div>`;
    wrap.addEventListener("click", (e) => {
      const v = e.target?.dataset?.v;
      if (v !== undefined || e.target === wrap) { wrap.remove(); resolve(v === "1"); }
    });
    const box = wrap.firstElementChild;
    box.setAttribute("role", "alertdialog"); box.setAttribute("aria-modal", "true"); box.setAttribute("aria-label", text);
    const back = document.activeElement;
    // Escape schließt nur diese Rückfrage, nicht den Dialog darunter
    const onKey = (e) => { if (e.key === "Escape") { e.stopImmediatePropagation(); wrap.remove(); } };
    window.addEventListener("keydown", onKey, true);
    new MutationObserver((_, ob) => {
      if (wrap.isConnected) return;
      ob.disconnect(); window.removeEventListener("keydown", onKey, true); back?.focus?.(); resolve(false);
    }).observe(document.body, { childList: true });
    document.body.appendChild(wrap);
    wrap.querySelector('[data-v="0"]').focus(); // „Nein“: Enter löst nichts versehentlich aus
  });
}

// ---------------------------------------------------------------------------
// v1.18.0: Preis übernehmen (Empfehlung/Hinweis) – Dialog mit änderbaren Werten, Vorschau, Bestätigung
// Entscheidungen Betreiber 17.11.2026: Standard ab heute bis Monatsende; beim Senken Feiertagsnächte
// auslassen und Tage mit eigenem Preis nicht überschreiben (beides Häkchen, vorbelegt); alles
// änderbar („angepasst übernehmen“). Geschrieben wird der Smoobu-Basispreis – Smoobu überträgt ihn
// mit den Aufschlägen an alle Portale. Prüfung der Berechtigung im Backend (Recht „preise“).
// ---------------------------------------------------------------------------
function priceDialog(card, d) {
  return new Promise((resolve) => {
    const p = PAL[DARK ? "dark" : "light"];
    const v = { ...d.vorgabe };
    const mode = v.prozent !== undefined && v.prozent !== null ? "prozent" : v.preis !== undefined && v.preis !== null ? "preis" : "min";
    const wrap = document.createElement("div");
    wrap.style.cssText = "position:fixed;inset:0;background:rgba(0,0,0,.45);z-index:10002;display:flex;align-items:center;justify-content:center;padding:12px";
    const inp = `font:15px ${FONT_ATTR};padding:7px 10px;border-radius:10px;border:1px solid ${p.line};background:${p.surf2};color:${p.ink};box-sizing:border-box`;
    const btn = (primary) => `font:600 14px ${FONT_ATTR};padding:8px 16px;border-radius:999px;cursor:pointer;${primary ? `border:none;background:${p.acc};color:${p.accInk}` : `border:1px solid ${p.line};background:none;color:${p.acc}`}`;
    const days = v.tage ? `<div style="font-size:13px;color:${p.mut}">${v.tage.length} ${t(v.tage.length === 1 ? "Nacht" : "Nächte")}: ${v.tage.slice(0, 8).map((x) => fdate(x)).join(", ")}${v.tage.length > 8 ? " …" : ""}</div>`
      : `<label style="display:grid;gap:4px;font-size:13px">${t("Von")}<input type="date" data-f="von" value="${esc(v.von)}" style="${inp}"></label>
         <label style="display:grid;gap:4px;font-size:13px">${t("Bis (inklusive)")}<input type="date" data-f="bis" value="${esc(v.bis)}" style="${inp}"></label>`;
    const wd = v.wochentage ? `<div style="font-size:13px;color:${p.mut}">${t("Nur")}: ${v.wochentage.map((i) => t(["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"][i])).join(", ")}</div>` : "";
    const priceField = mode === "prozent"
      ? `<label style="display:grid;gap:4px;font-size:13px">${t("Änderung zum bisherigen Tagespreis")}<span style="display:flex;gap:6px;align-items:center"><input type="number" data-f="prozent" step="1" min="-80" max="300" value="${esc(v.prozent)}" style="${inp};width:100px">%</span></label>`
      : `<label style="display:grid;gap:4px;font-size:13px">${t("Neuer Basispreis je Nacht")}<span style="display:flex;gap:6px;align-items:center"><input type="number" data-f="preis" step="1" min="1" value="${esc(v.preis ?? "")}" placeholder="${t("unverändert")}" style="${inp};width:150px">${esc(d.cur === "EUR" ? "€" : d.cur)}</span></label>`;
    const chk = (k, label) => `<label style="display:flex;gap:8px;align-items:center;font-size:14px"><input type="checkbox" data-c="${k}" ${v[k] ? "checked" : ""}>${esc(t(label))}</label>`;
    wrap.innerHTML = `<div style="background:${p.surf};color:${p.ink};padding:20px 22px;border-radius:16px;width:min(460px,100%);max-height:92vh;overflow:auto;font:15px/1.45 ${FONT_ATTR};border:1px solid ${p.line};box-shadow:0 12px 40px rgba(0,0,0,.3);display:grid;gap:12px">
      <div><b style="font-size:17px">${esc(t(d.title))}</b>${d.grund ? `<div style="font-size:13px;color:${p.mut};margin-top:4px">${esc(t(d.grund))}</div>` : ""}</div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">${days}</div>${wd}
      ${priceField}
      <label style="display:grid;gap:4px;font-size:13px">${t("Mindestaufenthalt")}<span style="display:flex;gap:6px;align-items:center"><input type="number" data-f="mindestaufenthalt" step="1" min="1" max="90" value="${esc(v.mindestaufenthalt ?? "")}" placeholder="${t("unverändert")}" style="${inp};width:150px">${t("Nächte")}</span></label>
      ${v.tage ? "" : chk("ohne_feiertage", "Feiertagsnächte auslassen")}
      ${chk("nur_basispreis", "Tage mit eigenem Preis nicht überschreiben")}
      <div data-x="kanal" style="font-size:13px;background:${p.surf2};border-radius:10px;padding:8px 10px"></div>
      <div data-x="vorschau" style="font-size:13px;color:${p.mut}"></div>
      <div style="display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap">
        <button data-a="abbrechen" style="${btn(false)}">${t("Abbrechen")}</button>
        <button data-a="vorschau" style="${btn(false)}">${t("Vorschau")}</button>
        <button data-a="ok" style="${btn(true)}">${t("Übernehmen")}</button></div></div>`;
    const $ = (sel) => wrap.querySelector(sel);
    const read = () => {
      const o = { ...v };
      wrap.querySelectorAll("[data-f]").forEach((el) => {
        const k = el.dataset.f;
        if (k === "von" || k === "bis") o[k] = el.value;
        else o[k] = el.value === "" ? null : Number(el.value);
      });
      wrap.querySelectorAll("[data-c]").forEach((el) => { o[el.dataset.c] = el.checked; });
      return o;
    };
    // Kanalpreise live: Basispreis × (1 + Aufschlag), netto ≈ Basispreis × Netto-Faktor; Warnung unter der Untergrenze
    const channels = () => {
      const o = read();
      const base = o.preis ?? (o.prozent !== null && o.prozent !== undefined && d.basis ? Math.round(d.basis * (1 + o.prozent / 100)) : null);
      if (!base || !d.kanaele?.length) { $('[data-x="kanal"]').style.display = "none"; return; }
      $('[data-x="kanal"]').style.display = "";
      $('[data-x="kanal"]').innerHTML = `<div style="color:${p.mut};margin-bottom:4px">${o.preis ? t("Kanalpreise bei") : t("Kanalpreise am Basispreis-Tag bei")} ${money(base, d.cur)}</div>` + d.kanaele.map((k) => {
        const floor = d.untergrenze?.[k.kanal];
        const low = floor && base < floor;
        return `<div style="display:flex;gap:8px"><span style="flex:1">${esc(chn(k.kanal))}${k.aufschlag ? ` (+${num(k.aufschlag)} %)` : ""}</span>
          <b>${money(base * (1 + (k.aufschlag || 0) / 100), d.cur)}</b><span style="width:110px;text-align:right;color:${low ? p.bad : p.mut}">${t("Erlös")} ≈ ${money(base * k.netto_je_euro, d.cur)}${low ? " ⚠" : ""}</span></div>`;
      }).join("") + (d.kanaele.some((k) => d.untergrenze?.[k.kanal] && base < d.untergrenze[k.kanal]) ? `<div style="color:${p.bad};margin-top:4px">⚠ ${t("Unter der Untergrenze: diese Kanäle bringen bei 2 Nächten keinen Deckungsbeitrag mehr.")}</div>` : "");
    };
    const run = async (dry) => {
      const o = read();
      const body = { ...card.target, apartment_id: d.apt, vorgabe: o, dry_run: dry };
      return card.store.ws("smoobu/rates/apply", body, { cache: false });
    };
    const summary = (r) => {
      const why = {};
      for (const x of r.uebersprungen || []) why[x.grund] = (why[x.grund] || 0) + 1;
      const first = (r.tage || []).slice(0, 4).map((x) => `${fdate(x.datum)} ${x.preis_neu !== null ? `${money(x.preis_alt, d.cur)} → ${money(x.preis_neu, d.cur)}` : ""}${x.min_neu ? ` · ☾${x.min_neu}` : ""}`).join("<br>");
      return `<b>${r.tage.length} ${t(r.tage.length === 1 ? "Tag wird geändert" : "Tage werden geändert")}</b>${Object.keys(why).length ? ` · ${t("ausgelassen")}: ${Object.entries(why).map(([k, n]) => `${n} ${t(k)}`).join(", ")}` : ""}<br>${first}${r.tage.length > 4 ? "<br>…" : ""}`;
    };
    wrap.addEventListener("input", channels);
    wrap.addEventListener("click", async (e) => {
      const a = e.target?.dataset?.a;
      if (e.target === wrap || a === "abbrechen") { wrap.remove(); resolve(null); return; }
      if (a === "vorschau") {
        try { $('[data-x="vorschau"]').innerHTML = summary(await run(true)); }
        catch (err) { $('[data-x="vorschau"]').innerHTML = `<span style="color:${p.bad}">${esc(err?.message || err)}</span>`; }
      }
      if (a === "ok") {
        let prev;
        try { prev = await run(true); } catch (err) { $('[data-x="vorschau"]').innerHTML = `<span style="color:${p.bad}">${esc(err?.message || err)}</span>`; return; }
        if (!prev.tage.length) { $('[data-x="vorschau"]').innerHTML = `${t("Keine Änderung nötig")} – ${summary(prev)}`; return; }
        if (!(await confirmDialog(`${prev.tage.length} ${t("Tage in Smoobu ändern? Smoobu überträgt den Basispreis mit den Aufschlägen an alle Portale.")}`))) return;
        try {
          const r = await run(false);
          wrap.remove();
          toast(r.abweichend?.length ? `${t("Übernommen, aber")} ${r.abweichend.length} ${t("Tage weichen in Smoobu ab – bitte prüfen")}`
            : `✓ ${r.tage.length} ${t("Tage übernommen und in Smoobu geprüft")}`);
          card.store.invalidate();
          resolve(r);
        } catch (err) { $('[data-x="vorschau"]').innerHTML = `<span style="color:${p.bad}">${esc(err?.message || err)}</span>`; }
      }
    });
    document.body.appendChild(wrap);
    channels();
  });
}

// ---------------------------------------------------------------------------
// v1.20.0b6 (Wunsch Betreiber 29.11.2026): „＋“ im Kalender – Sperre oder Direktbuchung über eine Maske anlegen.
// Prüfung, Preisvorschlag und Anlage im Backend (smoobu/booking/create, neuanlage.py): erst prüfen (dry_run), dann anlegen.
// Buchungen nur als Direktbuchung; Recht „Kalender ändern“, für Buchungen zusätzlich „Gästedaten sehen“; Preis nur mit „Finanzen“.
// Bestätigungs-Mail an den Gast: Smoobu entscheidet (Konto-Einstellung) – Hinweis in der Maske.
// v1.21.0b4 (Wunsch Betreiber 02.12.2026): Preis = Smoobu (Nächte + Personen & Endreinigung) + Zusatzoptionen aus den
// Einstellungen (z. B. Hund pauschal/je Nacht); Aufschlüsselung mit änderbaren Positionen, Gesamtpreis bleibt frei
// überschreibbar („↻“ holt den Vorschlag zurück). Hat ein Stammgast mehrere E-Mail-Adressen, sind sie wählbar.
// v1.21.0b3 (Wunsch Betreiber 01.12.2026): Stammgast-Vorschlag beim Tippen in Vor-/Nachname (smoobu/guests/search, gaeste.py).
// Eigene Liste statt <datalist> (wie bei den Entitäten-Vorschlägen); ein Treffer füllt alle Gastfelder – nicht Notiz,
// Preis/Zahlung und Kanal (gelten je Buchung). Nur mit Recht „Gästedaten sehen“ (ohne Recht: keine Buchungsmaske).
// ---------------------------------------------------------------------------
const NEW_WHY = { zeitraum: "Abreise muss nach der Anreise liegen", anreise_vergangen: "Anreise liegt in der Vergangenheit",
  zu_lang: "Höchstens 365 Nächte", belegt: "Zeitraum ist schon belegt" };
const LANGS = [["de", "Deutsch"], ["en", "English"], ["nl", "Nederlands"], ["fr", "Français"], ["it", "Italiano"], ["pl", "Polski"], ["es", "Español"]];
// v1.22.0b1 (#30): Autovervollständigung für Anschriften – PLZ ↔ Ort offline (eingebaute Tabelle DE/AT/CH),
// Straßen nur mit Schalter „Online-Adresssuche“ (OpenStreetMap/Photon, läuft über Home Assistant).
// q(name) liefert das Eingabefeld (strasse, plz, ort, land); target = entry_id/apartment_id.
let ADDR_SEQ = 0;
function addrAssist(root, store, target, q) {
  const f = { strasse: q("strasse"), plz: q("plz"), ort: q("ort"), land: q("land") };
  if (!f.plz || !f.ort) return;
  const id = `sm-addr-${++ADDR_SEQ}`;
  const lists = {};
  for (const k of ["strasse", "plz", "ort"]) {
    if (!f[k]) continue;
    const dl = document.createElement("datalist");
    dl.id = `${id}-${k}`;
    f[k].insertAdjacentElement("afterend", dl);
    f[k].setAttribute("list", dl.id);
    lists[k] = dl;
  }
  let hits = { vorschlaege: [], strassen: [] }, timer = null, seq = 0;
  const fill = (dl, vals) => { dl.innerHTML = [...new Set(vals)].map((x) => `<option value="${esc(x)}"></option>`).join(""); };
  const ask = (field) => {
    clearTimeout(timer);
    timer = setTimeout(async () => {
      const my = ++seq;
      const body = { ...target, land: f.land?.value || "DE", plz: f.plz.value.trim(), ort: field === "strasse" ? f.ort.value.trim() : (field === "ort" ? f.ort.value.trim() : ""),
        ...(field === "strasse" ? { strasse: f.strasse.value.trim() } : {}) };
      if (field === "ort") body.plz = "";
      let r;
      try { r = await store.ws("smoobu/address/suggest", body, { cache: false }); } catch (e) { return; }
      if (my !== seq) return;
      hits = { vorschlaege: r.vorschlaege || [], strassen: r.strassen || [] };
      if (field === "plz") {
        if (r.orte?.length === 1 && !f.ort.value.trim()) f.ort.value = r.orte[0];
        fill(lists.ort, r.orte?.length ? r.orte : hits.vorschlaege.map((x) => x.ort));
        fill(lists.plz, hits.vorschlaege.map((x) => x.plz));
      } else if (field === "ort") {
        fill(lists.ort, hits.vorschlaege.map((x) => x.ort));
      } else if (lists.strasse) {
        fill(lists.strasse, hits.strassen.map((x) => x.strasse));
      }
    }, 250);
  };
  f.plz.addEventListener("input", () => ask("plz"));
  f.ort.addEventListener("input", () => { if (!f.plz.value.trim()) ask("ort"); });
  f.ort.addEventListener("change", () => {
    const m = hits.vorschlaege.filter((x) => x.ort === f.ort.value);
    if (m.length === 1 && !f.plz.value.trim()) f.plz.value = m[0].plz;
  });
  if (f.strasse) {
    f.strasse.addEventListener("input", () => { if (f.strasse.value.trim().length >= 3) ask("strasse"); });
    f.strasse.addEventListener("change", () => {
      const m = hits.strassen.find((x) => x.strasse === f.strasse.value);
      if (!m) return;
      if (m.plz && !f.plz.value.trim()) f.plz.value = m.plz;
      if (m.ort && !f.ort.value.trim()) f.ort.value = m.ort;
      if (m.land && f.land && !f.land.value.trim()) f.land.value = m.land;
    });
  }
}
function newEntryDialog(card, pre = {}) {
  return new Promise((resolve) => {
    const p = PAL[DARK ? "dark" : "light"];
    const info = card.store.info || { wohnungen: [] };
    const apts = (info.wohnungen || []).filter((w) => can("belegung", w.apartment_id));
    const today = info.heute || iso(new Date());
    const v = { art: "sperre", apt: pre.apt || apts[0]?.apartment_id, anreise: pre.anreise || today,
      abreise: pre.abreise || iso(addDays(D(pre.anreise || today), 1)), erwachsene: 2, kinder: 0, sprache: "de", preisVon: null,
      // v1.21.0b4: Hundeanzahl, angehakte Zusatzoptionen, geänderte Positionen {key: {basis, wert}}, Gesamtpreis von Hand
      hunde: 0, extras: [], pover: {}, preisManuell: false, emailOptions: [], land: "DE" };
    const mayBook = () => can("gaeste", v.apt);
    const fin = () => can("finanzen", v.apt);
    const wrap = document.createElement("div");
    wrap.style.cssText = "position:fixed;inset:0;background:rgba(0,0,0,.45);z-index:10002;display:flex;align-items:center;justify-content:center;padding:12px";
    const inp = `font:15px ${FONT_ATTR};padding:7px 10px;border-radius:10px;border:1px solid ${p.line};background:${p.surf2};color:${p.ink};box-sizing:border-box;width:100%`;
    const btn = (primary) => `font:600 14px ${FONT_ATTR};padding:8px 16px;border-radius:999px;cursor:pointer;${primary ? `border:none;background:${p.acc};color:${p.accInk}` : `border:1px solid ${p.line};background:none;color:${p.acc}`}`;
    const lab = (text, html, tag = "") => `<label style="display:grid;gap:4px;font-size:13px"><span>${esc(t(text))}${tag}</span>${html}</label>`;
    const field = (k, type = "text", attrs = "") => `<input type="${type}" data-f="${k}" value="${esc(v[k] ?? "")}" ${attrs} style="${inp}">`;
    let last = null, timer = null;
    let hits = [], hitTimer = null, hitSeq = 0; // Stammgast-Vorschlag: Treffer, Entprellung, Schutz gegen veraltete Antworten
    // Mehrere E-Mail-Adressen eines Stammgasts: Auswahl als Chips unter dem Feld
    const emailPick = () => (v.emailOptions || []).length > 1 ? `<span style="display:flex;gap:4px;flex-wrap:wrap">${v.emailOptions.map((m, i) =>
      `<button data-em="${i}" style="font:12px ${FONT_ATTR};padding:2px 8px;border-radius:999px;cursor:pointer;border:1px solid ${m === v.email ? p.acc : p.line};background:${m === v.email ? p.acc : "none"};color:${m === v.email ? p.accInk : p.ink}">${esc(m)}</button>`).join("")}</span>` : "";
    // Positionen mit Änderungen der Nutzerin/des Nutzers; eine Änderung verfällt, sobald sich die Grundlage der Position ändert
    const lines = () => (last?.preis_positionen || []).map((x) => {
      const o = v.pover[x.key];
      return { ...x, wert: o && o.basis === x.betrag ? o.wert : x.betrag, geaendert: !!(o && o.basis === x.betrag) };
    });
    const lineSum = () => { const l = lines(); return l.length ? Math.round(l.reduce((a, x) => a + (Number(x.wert) || 0), 0) * 100) / 100 : null; };
    const syncPrice = () => {
      if (v.preisManuell) return;
      const sum = lineSum();
      if (sum === null) return;
      v.preis = sum;
      const pf = wrap.querySelector('[data-f="preis"]'); if (pf) pf.value = sum;
    };
    const showPrice = () => {
      const box = wrap.querySelector('[data-x="preis"]');
      if (!box) return;
      const l = lines();
      if (!l.length) { box.innerHTML = ""; return; }
      const sum = lineSum();
      const row = (x) => `<div style="display:grid;grid-template-columns:1fr auto;gap:8px;align-items:center;font-size:13px">
        <span>${esc(t(x.text))}${x.einzel !== undefined ? ` <span style="color:${p.mut}">${num(x.menge)} × ${money(x.einzel, "EUR", 2)}${x.einheit ? ` (${esc(t(x.einheit))})` : ""}</span>`
          : x.key === "naechte" ? ` <span style="color:${p.mut}">${plural(x.menge, t("Nacht"), t("Nächte"))}</span>` : ""}${x.geschaetzt ? ` <span style="color:${p.bad}">(${t("geschätzt")})</span>` : ""}${x.geaendert ? ` <span style="color:${p.acc}">✎</span>` : ""}</span>
        <span style="display:flex;gap:4px;align-items:center"><input type="number" data-pp="${esc(x.key)}" step="0.01" value="${esc(x.wert)}" style="${inp};width:110px;padding:4px 8px;text-align:right">€</span></div>`;
      box.innerHTML = `<div style="border:1px solid ${p.line};border-radius:10px;padding:8px 10px;display:grid;gap:6px;background:${p.surf2}">
        <div style="font-size:12px;color:${p.mut}">${t("Preisberechnung")} – ${t("Positionen änderbar")}</div>${l.map(row).join("")}
        <div style="display:grid;grid-template-columns:1fr auto;font-size:13px;border-top:1px solid ${p.line};padding-top:6px"><b>${t("Summe")}</b><b>${money(sum, "EUR", 2)}</b></div>
        ${last.hinweis_preis === "personen_geschaetzt" ? `<div style="font-size:12px;color:${p.bad}">⚠ ${t("Smoobu hat die Personenzahl abgelehnt – Aufpreis aus dem Preis für 2 Personen hochgerechnet, bitte prüfen.")}</div>` : ""}
        ${last.hinweis_preis === "personen_fehlen" ? `<div style="font-size:12px;color:${p.bad}">⚠ ${t("Smoobu hat die Personenzahl abgelehnt – Personen-Aufpreis fehlt, bitte prüfen.")}</div>` : ""}
        ${v.preisManuell && v.preis !== sum ? `<div style="font-size:12px;color:${p.bad}">${t("Gesamtpreis von Hand geändert")} (${t("Summe")} ${money(sum, "EUR", 2)}) – ↻ ${t("übernimmt die Summe")}</div>` : ""}</div>`;
    };
    const tg = () => { const w = apts.find((x) => x.apartment_id === v.apt); return { ...(w?.entry_id ? { entry_id: w.entry_id } : {}), apartment_id: v.apt }; };
    const draw = () => {
      const book = v.art === "buchung";
      const seg = mayBook() ? `<div style="display:flex;gap:6px">${[["sperre", "🔒 Sperre"], ["buchung", "🛏 Buchung"]].map(([k, l]) =>
        `<button data-art="${k}" style="${btn(v.art === k)};flex:1">${t(l)}</button>`).join("")}</div>` : "";
      const aptSel = apts.length > 1 ? lab("Wohnung", `<select data-f="apt" style="${inp}">${apts.map((w) => `<option value="${w.apartment_id}" ${w.apartment_id === v.apt ? "selected" : ""}>${esc(w.name)}</option>`).join("")}</select>`) : "";
      const chans = (last?.kanaele || []);
      const bookFields = !book ? `${lab("Titel (optional)", field("titel", "text", `maxlength="60" placeholder="${esc(t("z. B. Eigennutzung, Renovierung"))}"`), betaInline("sperre_titel"))}
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">${lab("Beginn (Uhrzeit, optional)", field("check_in", "time"))}${lab("Ende (Uhrzeit, optional)", field("check_out", "time"))}</div>
          ${lab("Notiz (optional)", field("notiz"))}`
        : `<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">${lab("Vorname", field("vorname", "text", 'autocomplete="off"'))}${lab("Nachname", field("nachname", "text", 'autocomplete="off"'))}</div>
          <div data-x="gaeste"></div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">${lab("E-Mail", field("email", "email") + emailPick())}${lab("Telefon", field("telefon", "tel"))}
            ${lab("Erwachsene", field("erwachsene", "number", 'min="0" max="50"'))}${lab("Kinder", field("kinder", "number", 'min="0" max="50"'))}
            ${lab("Ankunftszeit (optional)", field("check_in", "time"))}
            ${lab("Sprache", `<select data-f="sprache" style="${inp}">${LANGS.map(([k, l]) => `<option value="${k}" ${v.sprache === k ? "selected" : ""}>${l}</option>`).join("")}</select>`)}</div>
          <div style="font-size:12px;color:${p.mut}">${t("Anschrift (optional)")}${betaInline("adresse")}</div>
          <div style="display:grid;grid-template-columns:2fr 1fr;gap:10px">${lab("Straße", field("strasse", "text", 'autocomplete="off"'))}${lab("PLZ", field("plz", "text", 'autocomplete="off"'))}
            ${lab("Ort", field("ort", "text", 'autocomplete="off"'))}${lab("Land", field("land", "text", 'maxlength="40"'))}</div>
          <div style="display:flex;gap:14px;flex-wrap:wrap;align-items:center;font-size:14px">
            <label style="display:flex;gap:8px;align-items:center">🐕 ${t("Hunde")} <input type="number" data-f="hunde" min="0" max="20" value="${esc(v.hunde ?? 0)}" style="${inp};width:72px"></label>
            ${(last?.zusatzoptionen || []).map((x, i) => x.abrechnung.startsWith("hund") ? "" : `<label style="display:flex;gap:6px;align-items:center"><input type="checkbox" data-xo="${i}" ${v.extras.includes(i) ? "checked" : ""}>${esc(x.name)}</label>`).join("")}</div>
          ${chans.length > 1 ? lab("Kanal", `<select data-f="kanal_id" style="${inp}">${chans.map((c) => `<option value="${c.id}" ${Number(v.kanal_id) === c.id ? "selected" : ""}>${esc(chn(c.name))}</option>`).join("")}</select>`) : ""}
          ${fin() ? `<div data-x="preis"></div><div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">
            ${lab("Gesamtpreis", `<span style="display:flex;gap:6px;align-items:center">${field("preis", "number", 'min="0" step="0.01"')}<button data-a="neupreis" title="${esc(t("Vorschlag neu berechnen"))}" style="${btn(false)};padding:6px 10px">↻</button></span>`)}${lab("Anzahlung (optional)", field("anzahlung", "number", 'min="0" step="0.01"'))}</div>
            <div style="display:flex;gap:14px;flex-wrap:wrap;font-size:14px"><label style="display:flex;gap:6px;align-items:center"><input type="checkbox" data-c="bezahlt" ${v.bezahlt ? "checked" : ""}>${t("Komplett bezahlt")}</label>
              <label style="display:flex;gap:6px;align-items:center"><input type="checkbox" data-c="anzahlung_bezahlt" ${v.anzahlung_bezahlt ? "checked" : ""}>${t("Anzahlung bezahlt")}</label></div>` : ""}
          ${lab("Notiz (optional)", field("notiz"))}
          <div style="font-size:12px;color:${p.mut}">${t("Ob Smoobu dem Gast eine Buchungsbestätigung schickt, hängt von deiner Smoobu-Einstellung für Direktbuchungen ab.")}</div>`;
      wrap.innerHTML = `<div style="background:${p.surf};color:${p.ink};padding:20px 22px;border-radius:16px;width:min(520px,100%);max-height:92vh;overflow:auto;font:15px/1.45 ${FONT_ATTR};border:1px solid ${p.line};box-shadow:0 12px 40px rgba(0,0,0,.3);display:grid;gap:12px">
        <b style="font-size:17px">${t(book ? "Neue Direktbuchung" : "Zeitraum sperren")}${betaInline("kalender_neu")}</b>${seg}${aptSel}
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">${lab("Anreise", field("anreise", "date", `min="${today}"`))}${lab("Abreise", field("abreise", "date", `min="${today}"`))}</div>
        <div data-x="check" style="font-size:13px;color:${p.mut}"></div>
        ${bookFields}
        <div style="display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap">
          <button data-a="abbrechen" style="${btn(false)}">${t("Abbrechen")}</button>
          <button data-a="ok" style="${btn(true)}">${t(book ? "Buchung anlegen" : "Sperren")}</button></div></div>`;
      showCheck();
      if (book) addrAssist(wrap, card.store, tg(), (k) => wrap.querySelector(`[data-f="${k}"]`)); // v1.22.0b1 (#30)
      showHits();
    };
    const showHits = () => {
      const box = wrap.querySelector('[data-x="gaeste"]');
      if (!box) return;
      if (!hits.length) { box.innerHTML = ""; return; }
      const row = (h, i) => {
        const name = esc([h.vorname, h.nachname].filter(Boolean).join(" "));
        const meta = [h.aufenthalte ? plural(h.aufenthalte, t("Aufenthalt"), t("Aufenthalte")) : null,
          h.zuletzt_anreise ? `${t("zuletzt")} ${fdate(h.zuletzt_anreise)}${h.zuletzt_storniert ? ` (${t("storniert")})` : ""}` : null,
          h.zuletzt_kanal ? esc(chn(h.zuletzt_kanal)) : null].filter(Boolean).join(" · ");
        const more = (h.emails || []).length - 1;
        const contact = [h.email ? `${esc(h.email)}${h.email_portal ? ` <span style="color:${p.bad}">(${t("Portal-Adresse")})</span>` : ""}${more > 0 ? ` <span style="color:${p.acc}">+${more} ${t("weitere")}</span>` : ""}` : null,
          h.telefon ? esc(h.telefon) : null].filter(Boolean).join(" · ");
        return `<button data-g="${i}" style="display:grid;gap:2px;text-align:left;width:100%;padding:7px 10px;border:none;border-top:${i ? `1px solid ${p.line}` : "none"};background:none;color:${p.ink};cursor:pointer;font:14px ${FONT_ATTR}">
          <span data-g="${i}"><b data-g="${i}">${name}</b>${h.hund ? " 🐕" : ""} <span data-g="${i}" style="color:${p.mut};font-size:12px">${meta}</span></span>
          ${contact ? `<span data-g="${i}" style="color:${p.mut};font-size:12px">${contact}</span>` : ""}</button>`;
      };
      box.innerHTML = `<div style="border:1px solid ${p.line};border-radius:10px;background:${p.surf2};overflow:hidden">
        <div style="padding:6px 10px 2px;font-size:12px;color:${p.mut}">${t("Bekannte Gäste")} – ${t("Übernimmt Name, Kontakt, Anschrift, Sprache, Personen, Ankunftszeit und Hund")}</div>
        ${hits.map(row).join("")}</div>`;
    };
    // Suche erst ab 2 Zeichen (Backend prüft ebenso); Antworten älterer Eingaben werden verworfen
    const findGuests = () => {
      clearTimeout(hitTimer);
      const q = [v.vorname, v.nachname].filter(Boolean).join(" ").trim();
      if (q.replace(/\s/g, "").length < 2) { hits = []; showHits(); return; }
      hitTimer = setTimeout(async () => {
        const seq = ++hitSeq;
        try {
          const r = await card.store.ws("smoobu/guests/search", { ...tg(), suche: q }, { cache: false });
          if (seq === hitSeq) { hits = r.treffer || []; showHits(); }
        } catch (e) { hits = []; showHits(); } // z. B. ohne Recht „Gästedaten sehen“: still keine Vorschläge
      }, 250);
    };
    // Treffer übernehmen: alle Gastfelder überschreiben; Sprache nur, wenn die Maske sie anbietet
    const pickGuest = (h) => {
      read();
      Object.assign(v, { vorname: h.vorname || "", nachname: h.nachname || "", email: h.email || "", telefon: h.telefon || "",
        erwachsene: h.erwachsene ?? v.erwachsene, kinder: h.kinder ?? v.kinder, check_in: h.check_in || "", hunde: h.hund ? Math.max(Number(h.hunde) || 1, 1) : 0,
        emailOptions: h.emails || [],
        // v1.21.0b9: jüngste bekannte Anschrift
        strasse: h.adresse?.strasse || "", plz: h.adresse?.plz || "", ort: h.adresse?.ort || "", land: h.adresse?.land || v.land || "DE" });
      if (h.sprache && LANGS.some(([k]) => k === h.sprache)) v.sprache = h.sprache;
      hits = []; hitSeq++; clearTimeout(hitTimer);
      draw();
      later(); // Personenzahl kann sich geändert haben → Preisvorschlag neu prüfen
    };
    const read = () => {
      wrap.querySelectorAll("[data-f]").forEach((el) => {
        const k = el.dataset.f;
        v[k] = ["erwachsene", "kinder", "hunde", "preis", "anzahlung", "apt", "kanal_id"].includes(k) ? (el.value === "" ? null : Number(el.value)) : el.value;
      });
      wrap.querySelectorAll("[data-c]").forEach((el) => { v[el.dataset.c] = el.checked; });
    };
    const payload = (dry) => {
      const o = { ...tg(), art: v.art, anreise: v.anreise, abreise: v.abreise, dry_run: dry };
      const keys = v.art === "sperre" ? ["titel", "notiz", "check_in", "check_out"] : ["vorname", "nachname", "email", "telefon", "erwachsene", "kinder", "check_in", "sprache",
        "strasse", "plz", "ort", "land",
        "hunde", "extras", "notiz", "kanal_id", ...(fin() ? ["preis", "anzahlung", "bezahlt", "anzahlung_bezahlt"] : [])];
      for (const k of keys) if (v[k] !== undefined && v[k] !== null && v[k] !== "") o[k] = v[k];
      return o;
    };
    const showCheck = () => {
      const box = wrap.querySelector('[data-x="check"]');
      if (!box) return;
      if (!last) { box.textContent = "…"; return; }
      const bad = last.gruende?.length;
      const clash = (last.konflikte || []).map((k) => `${k.blockiert ? `🔒 ${esc(k.sperre_titel || t("Sperre"))}` : esc(k.gast || t("Buchung"))} ${fdate(k.anreise)} – ${fdate(k.abreise)}`).join(", ");
      box.innerHTML = bad ? `<span style="color:${p.bad}">⚠ ${last.gruende.map((g) => esc(t(NEW_WHY[g] || g))).join(" · ")}${clash ? `: ${clash}` : ""}</span>`
        : `✓ ${t("Frei")} · ${plural(last.naechte, t("Nacht"), t("Nächte"))}${last.mindestaufenthalt ? ` · <span style="color:${p.bad}">${t("Mindestaufenthalt")} ${last.mindestaufenthalt} ${t("Nächte")}</span>` : ""}`
          + (last.preis_vorschlag !== undefined && last.preis_vorschlag !== null && !(last.preis_positionen || []).length ? ` · ${t("Preisvorschlag")} ${money(last.preis_vorschlag, "EUR")} (${t(last.preis_basis === "buchungstool" ? "Buchungstool" : "Tagespreise")})` : "")
          + (last.hinweis_smoobu ? `<br>${t("Smoobu")}: ${esc(last.hinweis_smoobu)}` : "");
      showPrice();
    };
    const check = async () => {
      read();
      try {
        last = await card.store.ws("smoobu/booking/create", payload(true), { cache: false });
        // Preis = Summe der (ggf. geänderten) Positionen, solange der Gesamtpreis nicht von Hand überschrieben wurde
        if (v.art === "buchung") syncPrice();
        // Zusatzoptionen erst nach der ersten Prüfung bekannt → Maske einmal neu zeichnen
        const xo = JSON.stringify(last.zusatzoptionen || []);
        if (v.art === "buchung" && xo !== v.xoSeen) { v.xoSeen = xo; draw(); return; }
        if (v.art === "buchung" && !v.kanal_id && last.kanaele?.length) v.kanal_id = last.kanaele[0].id;
        if (v.art === "buchung" && last.kanaele?.length > 1 && !wrap.querySelector('[data-f="kanal_id"]')) { draw(); return; }
      } catch (e) { last = { gruende: [e?.message || String(e)] }; }
      showCheck();
    };
    const later = () => { clearTimeout(timer); timer = setTimeout(check, 350); };
    const refreshPriceNote = () => {
      const box = wrap.querySelector('[data-x="preis"]');
      if (!box) return;
      const focus = document.activeElement?.dataset?.pp;
      showPrice();
      if (focus) { const el = box.querySelector(`[data-pp="${focus}"]`); if (el) { el.focus(); const n = el.value.length; try { el.setSelectionRange(n, n); } catch (err) { /* number-Feld */ } } }
    };
    wrap.addEventListener("change", (e) => {
      const k = e.target?.dataset?.f;
      read();
      if (k === "anreise" && v.abreise <= v.anreise) { v.abreise = iso(addDays(D(v.anreise), 1)); wrap.querySelector('[data-f="abreise"]').value = v.abreise; }
      if (["anreise", "abreise", "apt", "erwachsene", "kinder", "hunde"].includes(k)) { if (k === "apt") draw(); later(); }
      const xo = e.target?.dataset?.xo;
      if (xo !== undefined) { const i = Number(xo); v.extras = e.target.checked ? [...new Set([...v.extras, i])] : v.extras.filter((x) => x !== i); later(); }
    });
    wrap.addEventListener("input", (e) => {
      const k = e.target?.dataset?.f, pp = e.target?.dataset?.pp;
      if (pp !== undefined) { // Position geändert → Summe neu, Gesamtpreis folgt (außer von Hand überschrieben)
        const x = (last?.preis_positionen || []).find((y) => y.key === pp);
        if (x) v.pover[pp] = { basis: x.betrag, wert: e.target.value === "" ? 0 : Number(e.target.value) };
        syncPrice(); refreshPriceNote(); return;
      }
      if (k === "preis") { v.preis = e.target.value === "" ? null : Number(e.target.value); v.preisManuell = v.preis !== lineSum(); refreshPriceNote(); return; }
      if (v.art !== "buchung" || (k !== "vorname" && k !== "nachname")) return;
      v[k] = e.target.value;
      findGuests();
    });
    wrap.addEventListener("click", async (e) => {
      const a = e.target?.dataset?.a, art = e.target?.dataset?.art;
      const g = e.target?.closest?.("[data-g]")?.dataset?.g;
      if (g !== undefined && hits[Number(g)]) { pickGuest(hits[Number(g)]); return; }
      const em = e.target?.dataset?.em;
      if (em !== undefined) { read(); v.email = v.emailOptions[Number(em)] || v.email; draw(); return; }
      if (a === "neupreis") { read(); v.pover = {}; v.preisManuell = false; syncPrice(); showPrice(); return; }
      if (e.target === wrap || a === "abbrechen") { wrap.remove(); resolve(null); return; }
      if (art && art !== v.art) { read(); v.art = art; last = null; draw(); check(); return; }
      if (a !== "ok") return;
      read();
      if (v.art === "buchung" && !(v.vorname || v.nachname)) { toast(t("Bitte einen Namen eintragen")); return; }
      await check();
      if (last?.gruende?.length) return;
      const n = plural(last.naechte, t("Nacht"), t("Nächte"));
      const what = v.art === "sperre" ? `${t("Sperren")}${v.titel ? ` („${v.titel}“)` : ""}` : `${t("Direktbuchung für")} ${[v.vorname, v.nachname].filter(Boolean).join(" ")}${fin() && v.preis ? `, ${money(v.preis, "EUR")}` : ""}`;
      if (!(await confirmDialog(`${what}: ${fdate(v.anreise)} → ${fdate(v.abreise)} (${n}) ${t("in Smoobu anlegen?")}`))) return;
      try {
        const r = await card.store.ws("smoobu/booking/create", payload(false), { cache: false });
        wrap.remove();
        toast(`✓ ${t(v.art === "sperre" ? "Zeitraum gesperrt" : "Buchung angelegt")}`);
        card.store.invalidate();
        resolve({ ...r, art: v.art });
      } catch (err) { const box = wrap.querySelector('[data-x="check"]'); if (box) box.innerHTML = `<span style="color:${p.bad}">${esc(t(err?.message || String(err)))}</span>`; }
    });
    document.body.appendChild(wrap);
    draw();
    check();
  });
}

// ---------------------------------------------------------------------------
// v1.21.0b2 (BETA, Wunsch Betreiber 29.11.2026): Arbeitszeiten und Abwesenheiten je Reinigungskraft.
// Wirkt auf „Offene Reinigungen anbieten“ (Push nur an verfügbare Personen). Pflege: Zuweisende für alle (Einstellungen),
// Reinigungskräfte für sich selbst (Reinigungsboard „Meine Zeiten“). Speichert sofort (smoobu/cleaning/times/set).
// ---------------------------------------------------------------------------
const WEEKDAYS = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"];
const timesSummary = (z) => {
  if (!z || (!z.tage && !z.abwesend)) return t("immer verfügbar");
  const days = Object.entries(z.tage || {}).sort(([a], [b]) => a - b).map(([d, [a, b]]) => `${t(WEEKDAYS[d])} ${a}–${b}`).join(", ");
  const today = iso(new Date());
  const off = (z.abwesend || []).filter((x) => x.bis >= today).length;
  return [days || t("alle Tage"), off ? `${off} ${t(off === 1 ? "Abwesenheit" : "Abwesenheiten")}` : ""].filter(Boolean).join(" · ");
};
function timesDialog(store, entryId, uid, name, cur) {
  return new Promise((resolve) => {
    const p = PAL[DARK ? "dark" : "light"];
    const z = { tage: { ...((cur && cur.tage) || {}) }, abwesend: [...((cur && cur.abwesend) || [])] };
    const wrap = document.createElement("div");
    wrap.style.cssText = "position:fixed;inset:0;background:rgba(0,0,0,.45);z-index:10002;display:flex;align-items:center;justify-content:center;padding:12px";
    const inp = `font:15px ${FONT_ATTR};padding:6px 8px;border-radius:10px;border:1px solid ${p.line};background:${p.surf2};color:${p.ink};box-sizing:border-box`;
    const btn = (primary) => `font:600 14px ${FONT_ATTR};padding:8px 16px;border-radius:999px;cursor:pointer;${primary ? `border:none;background:${p.acc};color:${p.accInk}` : `border:1px solid ${p.line};background:none;color:${p.acc}`}`;
    const draw = () => {
      const rows = WEEKDAYS.map((d, i) => {
        const v = z.tage[i];
        return `<div style="display:grid;grid-template-columns:70px 1fr;gap:8px;align-items:center">
          <label style="display:flex;gap:6px;align-items:center;font-size:14px"><input type="checkbox" data-day="${i}" ${v ? "checked" : ""}>${t(d)}</label>
          <span style="display:flex;gap:6px;align-items:center;${v ? "" : "opacity:.35"}"><input type="time" data-from="${i}" value="${esc(v?.[0] || "09:00")}" ${v ? "" : "disabled"} style="${inp}">–
            <input type="time" data-to="${i}" value="${esc(v?.[1] || "14:00")}" ${v ? "" : "disabled"} style="${inp}"></span></div>`;
      }).join("");
      const offs = z.abwesend.map((a, i) => `<div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">
          <input type="date" data-ov="${i}" value="${esc(a.von)}" style="${inp}">–<input type="date" data-ob="${i}" value="${esc(a.bis)}" style="${inp}">
          <input type="text" data-og="${i}" value="${esc(a.grund || "")}" placeholder="${t("Grund (optional)")}" maxlength="40" style="${inp};width:130px">
          <button data-odel="${i}" style="${btn(false)};padding:4px 10px">✕</button></div>`).join("");
      wrap.innerHTML = `<div style="background:${p.surf};color:${p.ink};padding:20px 22px;border-radius:16px;width:min(500px,100%);max-height:92vh;overflow:auto;font:15px/1.45 ${FONT_ATTR};border:1px solid ${p.line};box-shadow:0 12px 40px rgba(0,0,0,.3);display:grid;gap:12px">
        <b style="font-size:17px">🕒 ${esc(t("Arbeitszeiten"))}${name ? ` · ${esc(name)}` : ""}${betaInline("arbeitszeiten")}</b>
        <div style="font-size:13px;color:${p.mut}">${t("Keine Tage angehakt = immer verfügbar. Offene Reinigungen werden nur angeboten, wenn genug Zeit zwischen Check-out und Check-in ins Zeitfenster fällt.")}</div>
        <div style="display:grid;gap:6px">${rows}</div>
        <b style="font-size:15px">${t("Abwesenheiten")}</b>${offs || `<div style="font-size:13px;color:${p.mut}">${t("Keine")}</div>`}
        <div><button data-oadd style="${btn(false)}">＋ ${t("Abwesenheit")}</button></div>
        <div data-x="err" style="font-size:13px;color:${p.bad}"></div>
        <div style="display:flex;gap:8px;justify-content:flex-end"><button data-a="abbrechen" style="${btn(false)}">${t("Abbrechen")}</button>
          <button data-a="ok" style="${btn(true)}">${t("Speichern")}</button></div></div>`;
    };
    const read = () => {
      wrap.querySelectorAll("[data-day]").forEach((el) => {
        const i = el.dataset.day;
        if (el.checked) z.tage[i] = [wrap.querySelector(`[data-from="${i}"]`).value, wrap.querySelector(`[data-to="${i}"]`).value];
        else delete z.tage[i];
      });
      z.abwesend = z.abwesend.map((a, i) => ({ von: wrap.querySelector(`[data-ov="${i}"]`)?.value || a.von, bis: wrap.querySelector(`[data-ob="${i}"]`)?.value || a.bis,
        grund: wrap.querySelector(`[data-og="${i}"]`)?.value || "" }));
    };
    wrap.addEventListener("change", (e) => { if (e.target?.dataset?.day !== undefined) { read(); draw(); } });
    wrap.addEventListener("click", async (e) => {
      const d = e.target?.dataset || {};
      if (e.target === wrap || d.a === "abbrechen") { wrap.remove(); resolve(null); return; }
      if (d.oadd !== undefined) { read(); const today = iso(new Date()); z.abwesend.push({ von: today, bis: today, grund: "" }); draw(); return; }
      if (d.odel !== undefined) { read(); z.abwesend.splice(Number(d.odel), 1); draw(); return; }
      if (d.a !== "ok") return;
      read();
      const zeiten = { ...(Object.keys(z.tage).length ? { tage: z.tage } : {}), ...(z.abwesend.length ? { abwesend: z.abwesend.map((a) => ({ von: a.von, bis: a.bis, ...(a.grund ? { grund: a.grund } : {}) })) } : {}) };
      try {
        const r = await store.ws("smoobu/cleaning/times/set", { entry_id: entryId, ...(uid ? { benutzer_id: uid } : {}), zeiten }, { cache: false });
        wrap.remove();
        toast(t("Arbeitszeiten gespeichert"));
        resolve(r.zeiten);
      } catch (err) { wrap.querySelector('[data-x="err"]').textContent = t(err?.message || String(err)); }
    });
    document.body.appendChild(wrap);
    draw();
  });
}

// ---------------------------------------------------------------------------
// v1.17.0: Zahlungseingang markieren – gemeinsam für Übersicht und Buchungsdetails
// Schreibt den Zahlungsstatus über die vorhandene Aktion smoobu.update_reservation nach Smoobu
// (price_paid → priceStatus, prepayment_paid → prepaymentStatus). Danach lädt store.service()
// alle Karten neu; der offene Betrag kommt wie bisher aus dem Backend (Preis − bezahlte Anzahlung).
// Entscheidung: Bestätigung vor jedem Schreiben (wirkt direkt in Smoobu, auch für Mitbetreiber sichtbar)
// und immer ein Rückweg („Als offen markieren“), falls versehentlich getippt.
// ---------------------------------------------------------------------------
// v1.17.0 (Portal): Portal-Buchungen (Airbnb, Booking.com, HomeToGo, Expedia …) haben im Backend immer
// offen = 0, weil das Portal kassiert (Sensoren „Offene Zahlungen“ bleiben bewusst so). der Betreiber markiert sie
// trotzdem als „erhalten“, sobald er die Rechnung an den Gast geschrieben hat → Status kommt hier allein aus
// Smoobu „price-paid“ (b.bezahlt). portalPay = Portal-Buchung ohne offenen Betrag (Portal-Kanäle mit offenem
// Betrag, z. B. FeWo-direkt ohne Ausnahme in den Optionen, laufen weiter über den normalen Weg mit Betrag).
// v1.24.0b1: automatische Nachrichten – Auslöser, Platzhalter, Vorlagen
const AUTO_TRIGGERS = { buchung: "Neue Buchung", storno: "Stornierung", zahlung_offen: "Zahlung offen (X Tage nach Buchung)",
  vor_anreise: "X Tage vor Anreise", anreisetag: "Anreisetag", abreisetag: "Abreisetag", nach_abreise: "X Tage nach Abreise" };
const AUTO_PLACEHOLDERS = ["vorname", "nachname", "name", "portal", "wohnung", "anreise", "abreise", "naechte", "personen", "erwachsene", "kinder", "hund", "preis", "offen", "gaestemappe", "tuercode"];
const AUTO_TEMPLATES = [
  { name: "Buchungsbestätigung mit Gästemappe", aktiv: true, ausloeser: "buchung", uhrzeit: "10:00", gruppe: "direkt", hund: "egal", sprache: "alle",
    text: "Hallo {vorname},\n\nvielen Dank für eure Buchung vom {anreise} bis {abreise} ({naechte} Nächte, {personen} Personen).\nAlle Infos zur Anreise findet ihr in eurer digitalen Gästemappe:\n{gaestemappe}\n\nWir freuen uns auf euch!",
    text_en: "Hi {vorname},\n\nthank you for your booking from {anreise} to {abreise}.\nEverything for your arrival is in your digital guest guide:\n{gaestemappe}\n\nWe look forward to welcoming you!" },
  { name: "Zahlungserinnerung", aktiv: true, ausloeser: "zahlung_offen", tage: 7, uhrzeit: "10:00", gruppe: "direkt", hund: "egal", sprache: "alle",
    text: "Hallo {vorname},\n\nfür eure Buchung vom {anreise} ist noch ein Betrag von {offen} offen. Bitte überweist ihn in den nächsten Tagen – vielen Dank!" },
  { name: "Danke nach der Abreise", aktiv: true, ausloeser: "nach_abreise", tage: 1, uhrzeit: "11:00", gruppe: "alle", hund: "egal", sprache: "alle",
    text: "Hallo {vorname},\n\ndanke, dass ihr bei uns wart! Wir hoffen, es hat euch gefallen, und freuen uns, wenn ihr wiederkommt.",
    text_en: "Hi {vorname},\n\nthank you for staying with us! We hope you enjoyed it and would be happy to welcome you back." },
];
const FEWO_RE = /fewo|vrbo|homeaway|abritel/i; // v1.23.0b2: FeWo-direkt und Schwesterportale (Expedia-Gruppe)
const portalPay = (b) => !!b && b.gruppe === "Portal" && !(b.offen > 0);
const payInfo = (b) => {
  const live = b && !b.blockiert && !b.storniert;
  const pre = Number(b?.anzahlung) || 0;
  return {
    // Gesamtzahlung offen: Backend meldet einen offenen Betrag – oder Portal-Buchung ohne price-paid
    canPay: live && (b.offen > 0 || (portalPay(b) && !b.bezahlt)),
    portal: portalPay(b),
    // Anzahlung separat nur, solange weder Anzahlung noch Gesamtbetrag bezahlt sind (Portal: keine neue Logik –
    // ohne offenen Betrag gibt es dort auch keinen Anzahlungs-Button, Rückweg canUnpre bleibt wie bisher)
    canPre: live && b.offen > 0 && pre > 0 && !b.anzahlung_bezahlt && !b.bezahlt,
    // Rückwege: in Smoobu als bezahlt markiert → wieder öffnen
    canUnpay: live && !!b.bezahlt,
    canUnpre: live && pre > 0 && !!b.anzahlung_bezahlt && !b.bezahlt,
    pre,
  };
};
async function markPayment(store, b, kind, paid, cur) {
  const pre = Number(b.anzahlung) || 0;
  // Portal-Buchung ohne offenen Betrag: Brutto + Kanal nennen („Zahlung 412,00 € über Airbnb“), damit klar ist,
  // dass hier kein Geld offen war, sondern nur der Status in Smoobu gesetzt wird
  const what = kind === "anzahlung" ? `${t("Anzahlung")} ${money(pre, cur, 2)}`
    : b.offen > 0 ? `${t("Zahlung")} ${money(b.offen, cur, 2)}`
    : portalPay(b) ? `${t("Zahlung")}${b.brutto ? " " + money(b.brutto, cur, 2) : ""} ${t("über")} ${b.kanal || t("Portal")}`
    : t("Zahlung");
  const how = paid ? t("als erhalten markieren") : t("wieder als offen markieren");
  if (!(await confirmDialog(`${b.gast}: ${what} ${how}?`))) return false;
  const data = { reservation_id: b.id };
  if (kind === "anzahlung") data.prepayment_paid = paid;
  else {
    data.price_paid = paid;
    // Gesamtbetrag erhalten schließt die Anzahlung ein → beide auf bezahlt (sonst bliebe Smoobu inkonsistent).
    // Beim Zurücksetzen bleibt der Anzahlungsstatus bewusst unverändert.
    if (paid && pre > 0 && !b.anzahlung_bezahlt) data.prepayment_paid = true;
  }
  try {
    await store.service("update_reservation", data);
    toast(t("In Smoobu gespeichert"));
    return true;
  } catch (e) {
    toast(`${t("Fehler")}: ${e.message || e}`);
    return false;
  }
}

// Zeiträume wie in analytics.py (für Karten ohne Server-Auswertung)
function periodRange(key, todayIso, first) {
  const today = D(todayIso);
  const m = new Date(today.getFullYear(), today.getMonth(), 1);
  const y = today.getFullYear();
  switch (key) {
    case "monat": return [m, addMonths(m, 1)];
    case "vormonat": return [addMonths(m, -1), m];
    case "folgemonat": return [addMonths(m, 1), addMonths(m, 2)];
    case "jahr": return [new Date(y, 0, 1), new Date(y + 1, 0, 1)];
    case "jahr_bis_heute": return [new Date(y, 0, 1), today];
    case "vorjahr": return [new Date(y - 1, 0, 1), new Date(y, 0, 1)];
    case "letzte_12_monate": return [addMonths(m, -12), m];
    case "naechste_12_monate": return [m, addMonths(m, 12)];
    default: return [first ? D(first) : new Date(y - 2, 0, 1), addMonths(m, 13)];
  }
}

function downloadCsv(name, rows) {
  const csv = rows.map((r) => r.map((v) => {
    const s = v === null || v === undefined ? "" : typeof v === "number" ? String(v).replace(".", LANG === "de" ? "," : ".") : String(v);
    return /[;"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  }).join(";")).join("\r\n");
  const blob = new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}

// ===========================================================================
// Buchungsliste
// ===========================================================================
const BOOKING_COLS = [
  ["status", "Status"], ["anreise", "Anreise"], ["abreise", "Abreise"], ["naechte", "Nächte", "n"], ["gast", "Gast"],
  ["personen", "Personen", "n"], ["kanal", "Kanal"], ["brutto", "Umsatz", "n"], ["kosten", "Kosten", "n"],
  ["netto", "Erlös", "n"], ["netto_pro_nacht", "Erlös/Nacht", "n"], ["offen", "Offen", "n"], ["vorlauf_tage", "Vorlauf", "n"],
];
// Datumsspalten starten beim Sortieren immer absteigend (neueste zuerst), alle übrigen aufsteigend
const BOOKING_DATE_COLS = new Set(["anreise", "abreise"]);
// Logische Reihenfolge für die Status-Spalte (statt alphabetisch)
const BOOKING_STATUS_ORDER = { laufend: 0, kommend: 1, vergangen: 2, blockiert: 3, storniert: 4 };
// Zeitliche Gruppen der Buchungsliste. Einteilung nach Datum wie im Backend (analytics.py):
// Abreise ≤ heute → vergangen, Anreise ≤ heute → aktuell, sonst anstehend – gilt auch für Sperren/Stornos
const BOOKING_GROUPS = [["anstehend", "Anstehend", "mdi:calendar-arrow-right"], ["aktuell", "Aktuell", "mdi:home-account"],
  ["vergangen", "Vergangen", "mdi:check"]];
const bookingGroup = (b, today) => (b.abreise <= today ? "vergangen" : b.anreise <= today ? "aktuell" : "anstehend");
// v1.18.0 (Wunsch Betreiber 20.11.2026): frühere Aufenthalte des Gastes (Backend guest_history: Gast-ID, E-Mail oder
// voller Name, alle Wohnungen des Kontos, ohne Stornos/Sperren). Fehlt das Feld (kein Recht „Gäste“), wird nichts gezeigt.
const visitRange = (b) => `${fdate(b.zuletzt_anreise)} – ${fdate(b.zuletzt_abreise)}`;
const visitText = (b) => `${t("Schon")} ${b.besuche_vorher}× ${t("bei uns")}, ${t("zuletzt")} ${visitRange(b)}`;
// Liste: kompaktes Abzeichen „↻ 2× · Mai 25“ hinter dem Namen, Details im Tooltip
function visitBadge(b) {
  if (!(b.besuche_vorher > 0)) return "";
  const last = D(b.zuletzt_anreise).toLocaleDateString(locale(), { month: "short", year: "2-digit" });
  return ` <span class="rep" title="${esc(visitText(b))}">↻ ${b.besuche_vorher}× · ${esc(last)}</span>`;
}
class SmoobuBookingsCard extends SmoobuCard {
  static defaults = { title: "", period: "jahr", status: [] };
  // Standard: nach Anreise, absteigend (dir −1)
  static initialState = (c) => ({ period: c.period || "jahr", from: null, to: null, channels: [], status: c.status || [],
    search: "", sort: "anreise", dir: -1 });
  static css = `.toolbar input[type=search] { min-width: 180px; flex: 1 1 180px; }
    td .dot { margin-right: 6px; } td.st ha-icon { color: var(--sm-muted); } tr.cx td { text-decoration: line-through; color: var(--sm-muted); }
    tr.bl td { color: var(--sm-muted); font-style: italic; }
    tr.grp td { background: var(--sm-surf2); color: var(--sm-ink); font-weight: 600; font-size: .8rem; letter-spacing: .02em;
      border-top: 2px solid var(--sm-line); padding-top: 10px; cursor: default; }
    tr.grp td ha-icon { --mdc-icon-size: 16px; color: var(--sm-accent); margin-right: 6px; vertical-align: -2px; }
    tr.grp td .cnt { color: var(--sm-muted); font-weight: 400; margin-left: 6px; }
    tr.grp td.lbl { white-space: nowrap; }
    .rep { display: inline-block; margin-left: 6px; padding: 0 6px; border-radius: 999px; font-size: .74rem; font-weight: 600; white-space: nowrap;
      color: var(--sm-accent); background: color-mix(in srgb, var(--sm-accent) 12%, transparent); vertical-align: 1px; }
    .msort { display: none; }
    /* Handy: jede Buchung als zweizeiliger Eintrag – Name und Betrag vorn, ohne seitliches Schieben */
    @media (max-width: 700px) {
      .msort { display: block; }
      table, tbody, tfoot { display: block; } thead { display: none; }
      td { border: 0; padding: 0; white-space: normal; }
      tr[data-id] { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 2px 10px; padding: 11px 2px; border-bottom: 1px solid var(--sm-line); }
      tr[data-id] td { display: none; } tr[data-id] td.g, tr[data-id] td.b, tr[data-id] td.when, tr[data-id] td.k { display: block; }
      td.g { order: 1; font-weight: 650; font-size: .95rem; } td.b { order: 2; font-weight: 650; font-size: .95rem; }
      td.when { order: 3; color: var(--sm-muted); } td.k { order: 4; text-align: right; color: var(--sm-muted); }
      tr[data-id] td.o:not(:empty) { display: block; order: 5; grid-column: 1 / -1; text-align: left; }
      tr.grp, tfoot tr { display: flex; justify-content: space-between; gap: 10px; padding: 9px 8px; background: var(--sm-surf2); border-radius: 8px; margin-top: 8px; }
      tr.grp td, tfoot td { display: none; border: 0; padding: 0; } tr.grp td.lbl, tfoot td.lbl, tr.grp td.sb, tfoot td.sb { display: block; }
    }
    @media (min-width: 701px) { td.when { display: none; } }`;
  async load() {
    const apt = await this.apartment();
    const info = await this.store.getInfo();
    const s = this._state;
    let [start, end] = periodRange(s.period, info.heute, apt.erster_tag);
    if (s.period === "custom") { start = s.from ? D(s.from) : start; end = s.to ? addDays(D(s.to), 1) : end; }
    const list = await this.store.ws("smoobu/bookings", { ...this.target, start: iso(start), end: iso(end) });
    return { apt, start, end, bookings: list.buchungen };
  }
  filtered({ apt, bookings }) {
    const s = this._state;
    const q = s.search.trim().toLowerCase();
    const chans = new Set(s.channels);
    let rows = bookings.filter((b) => {
      // Stornierte Sperrzeiten (Smoobu legt viele automatisch an) nur auf ausdrücklichen Wunsch
      if (b.storniert && b.blockiert && !(s.status.includes("storniert") && s.status.includes("blockiert"))) return false;
      if (s.status.length && !s.status.includes(b.status) && !(b.blockiert && s.status.includes("blockiert"))) return false;
      if (chans.size && !(chans.has(b.kanal) || (chans.has("Direkt") && b.gruppe === "Direkt") || (chans.has("Portale") && b.gruppe === "Portal"))) return false;
      if (q && ![b.gast, b.email, b.telefon, b.referenz, b.notiz, b.kanal, b.id].join(" ").toLowerCase().includes(q)) return false;
      return true;
    });
    const k = s.sort;
    rows = rows.map((b) => ({ ...b, kosten: Math.round((b.provision + b.zahlungsgebuehr) * 100) / 100, wohnung: aptCode(this.store.info, b.wohnung_id) }));
    const val = (r) => (k === "status" ? BOOKING_STATUS_ORDER[r.status] ?? 9 : k === "gast" ? (r.blockiert ? r.sperre_titel || r.notiz || "" : r.gast || "") : r[k]);
    rows.sort((a, b) => {
      const x = val(a), y = val(b);
      // Leere Werte immer ans Ende, unabhängig von der Richtung
      const ex = x === null || x === undefined || x === "", ey = y === null || y === undefined || y === "";
      if (ex || ey) return ex === ey ? b.anreise.localeCompare(a.anreise) : ex ? 1 : -1;
      const c = typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y), undefined, { numeric: true });
      // Gleichstand: nach Anreise absteigend als stabiler Zweitschlüssel
      return c * s.dir || b.anreise.localeCompare(a.anreise);
    });
    // Trennung vergangen / aktuell / anstehend. Gruppenreihenfolge folgt der Zeitrichtung:
    // absteigend (Standard) und bei Nicht-Datumsspalten Anstehend → Aktuell → Vergangen, bei Datum aufsteigend umgekehrt
    const today = this.store.info?.heute || iso(new Date());
    const order = BOOKING_DATE_COLS.has(k) && s.dir > 0 ? [...BOOKING_GROUPS].reverse() : BOOKING_GROUPS;
    const groups = order.map(([key, label, icon]) => ({ key, label, icon, rows: rows.filter((r) => bookingGroup(r, today) === key) }))
      .filter((g) => g.rows.length);
    this._groups = groups;
    return groups.flatMap((g) => g.rows);
  }
  body(data) {
    const { apt } = data;
    const cur = apt.currency;
    const s = this._state;
    const rows = this.filtered(data);
    this._rows = rows;
    const valid = rows.filter((b) => !b.storniert && !b.blockiert);
    // v1.18.0 (Wunsch Betreiber 20.11.2026): Summenzellen für Fußzeile UND Trennzeilen (Anstehend/Aktuell/Vergangen),
    // gemeinsamer Code, damit beide nie auseinanderlaufen. Nur gültige Buchungen (ohne Sperren/Stornos).
    // Netto/Nacht = Summe Netto ÷ Summe Nächte (gewichtet, nicht Mittel der Einzelwerte); Vorlauf bleibt leer wie bisher.
    const sumCells = (list, grp = false) => {
      const sm = (k) => list.reduce((a, b) => a + (b[k] || 0), 0);
      const n = sm("naechte");
      return `<td class="n">${num(n)}</td><td></td><td class="n">${num(sm("personen"))}</td><td></td>`
        + `<td class="n sb">${money(sm("brutto"), cur)}</td><td class="n">${money(sm("kosten"), cur)}</td><td class="n">${money(sm("netto"), cur)}</td>`
        + `<td class="n">${n ? money(sm("netto") / n, cur) : ""}</td><td class="n">${grp && !sm("offen") ? "" : money(sm("offen"), cur)}</td><td></td>`; // Trennzeile: „0 €“ offen weglassen
    };
    const nB = (n) => `${n} ${t(n === 1 ? "Buchung" : "Buchungen")}`;
    const statusChips = ["kommend", "laufend", "vergangen", "storniert", "blockiert"].map((st) =>
      `<button class="chip" data-st="${st}" aria-pressed="${s.status.includes(st)}"><ha-icon icon="${STATUS_ICON[st]}"></ha-icon>${t(st)}</button>`).join("");
    const cols = this.multi ? [BOOKING_COLS[0], ["wohnung", "Wohnung"], ...BOOKING_COLS.slice(1)] : BOOKING_COLS;
    const head = cols.map(([k, l, n]) => `<th class="${n || ""}" data-sort="${k}">${t(l)}${s.sort === k ? (s.dir > 0 ? " ▲" : " ▼") : ""}</th>`).join("");
    const row = (b) => `<tr class="click ${b.storniert ? "cx" : ""} ${b.blockiert ? "bl" : ""}" data-id="${b.id}">
      <td class="st"><ha-icon icon="${STATUS_ICON[b.status]}" title="${t(b.status)}"></ha-icon></td>
      ${this.multi ? `<td>${codeTag(b.wohnung)}</td>` : ""}<td>${fdow(b.anreise)}</td><td>${fdow(b.abreise)}</td><td class="n">${b.naechte}</td>
      <td class="when">${fdate(b.anreise)} – ${fdate(b.abreise)} · ${plural(b.naechte, t("Nacht"), t("Nächte"))}</td><td class="g">${b.blockiert ? `🔒 ${esc(b.sperre_titel || b.notiz || t("Gesperrt"))}` : esc(b.gast)}${b.hund ? " 🐕" : ""}${b.storniert ? "" : visitBadge(b)}</td>
      <td class="n">${b.blockiert ? "" : b.personen}</td>
      <td class="k"><span class="dot" style="background:${colorOf(apt, b.kanal, b.blockiert)}"></span>${esc(chn(b.kanal))}</td>
      <td class="n b">${b.blockiert ? "" : money(b.brutto, cur, 2)}</td><td class="n">${b.blockiert ? "" : money(b.kosten, cur, 2)}</td>
      <td class="n">${b.blockiert ? "" : money(b.netto, cur, 2)}</td><td class="n">${b.netto_pro_nacht ? money(b.netto_pro_nacht, cur) : ""}</td>
      <td class="n o">${b.offen > 0 ? `<span class="badge bad">${isNarrow() ? `${t("Offen")} ` : ""}${money(b.offen, cur, 2)}</span>` : ""}</td>
      <td class="n">${b.vorlauf_tage ?? ""}</td></tr>`;
    // Je Gruppe eine Trennzeile: Name + Anzahl gültiger Buchungen, darunter spaltengenau die Summen wie in der Fußzeile
    const body = (this._groups || []).map((g) => {
      const ok = g.rows.filter((b) => !b.storniert && !b.blockiert);
      return `<tr class="grp"><td class="lbl" colspan="${this.multi ? 4 : 3}"><ha-icon icon="${g.icon}"></ha-icon>${t(g.label)}`
        + `<span class="cnt">${nB(ok.length)}</span></td>${sumCells(ok, true)}</tr>${g.rows.map(row).join("")}`;
    }).join("");
    return `
      <div class="head"><h2>${esc(this._config.title || t("Buchungen"))}${neuBadge("neu-stammgast")}${neuBadge("neu-summen")}</h2>
        <button class="btn flat" data-act="csv">⬇ ${t("Export CSV")}</button></div>
      <div class="toolbar">
        <input type="search" data-k="search" placeholder="${t("Suche")} (Name, E-Mail, Telefon, Notiz …)" value="${esc(s.search)}">
        ${periodSelect(s.period)}
        <select class="msort" data-k="msort" aria-label="${t("Sortieren")}">${[["anreise", -1, "Neueste zuerst"], ["anreise", 1, "Älteste zuerst"], ["gast", 1, "Name A–Z"], ["brutto", -1, "Höchster Umsatz"], ["offen", -1, "Offene Beträge"]]
          .map(([k, dir, l]) => `<option value="${k}|${dir}" ${s.sort === k && s.dir === dir ? "selected" : ""}>${t(l)}</option>`).join("")}</select>
        ${s.period === "custom" ? `<input type="date" data-k="from" value="${s.from || ""}"> – <input type="date" data-k="to" value="${s.to || ""}">` : ""}
      </div>
      <div class="toolbar">${channelChips(apt, s.channels)}</div>
      <div class="toolbar">${statusChips}</div>
      <div class="scroll"><table><thead><tr>${head}</tr></thead><tbody>${body || `<tr><td colspan="14" class="empty">${t("Keine Daten")}</td></tr>`}</tbody>
      <tfoot><tr><td class="lbl" colspan="${this.multi ? 4 : 3}">${t("Summe")}: ${nB(valid.length)}</td>${sumCells(valid)}</tr></tfoot></table></div>`;
  }
  bind(root) {
    const s = this._state;
    root.querySelectorAll("tr[data-id]").forEach((el) => el.addEventListener("click", () => this.openBooking(Number(el.dataset.id))));
    root.querySelectorAll("th[data-sort]").forEach((el) => el.addEventListener("click", () => {
      const k = el.dataset.sort;
      // gleiche Spalte: Richtung umkehren; neue Spalte: Datum absteigend, sonst aufsteigend
      this.setState({ sort: k, dir: s.sort === k ? -s.dir : BOOKING_DATE_COLS.has(k) ? -1 : 1 });
    }));
    root.querySelector('[data-k="msort"]')?.addEventListener("change", (e) => { const [k, dir] = e.target.value.split("|"); this.setState({ sort: k, dir: Number(dir) }); });
    root.querySelectorAll("[data-st]").forEach((el) => el.addEventListener("click", () => this.setState({ status: toggleChannel(s.status, el.dataset.st) })));
    root.querySelectorAll("[data-ch]").forEach((el) => el.addEventListener("click", () => this.setState({ channels: toggleChannel(s.channels, el.dataset.ch) })));
    const search = root.querySelector('[data-k="search"]');
    search?.addEventListener("input", () => {
      const pos = search.selectionStart;
      this.setState({ search: search.value });
      const n = this.$('[data-k="search"]');
      n.focus();
      n.setSelectionRange(pos, pos);
    });
    root.querySelector('[data-k="period"]')?.addEventListener("change", (e) => this.setState({ period: e.target.value }, true));
    root.querySelector('[data-k="from"]')?.addEventListener("change", (e) => this.setState({ from: e.target.value }, true));
    root.querySelector('[data-k="to"]')?.addEventListener("change", (e) => this.setState({ to: e.target.value }, true));
    root.querySelector('[data-act="csv"]')?.addEventListener("click", () => {
      const csvCols = ["id", "wohnung", "status", "anreise", "abreise", "naechte", "gast", "email", "telefon", "personen", "erwachsene", "kinder",
        "kanal", "gruppe", "brutto", "provision", "zahlungsgebuehr", "netto", "netto_pro_nacht", "offen", "bezahlt", "vorlauf_tage",
        "erstellt", "hund", "notiz", "besuche_vorher", "zuletzt_anreise", "zuletzt_abreise"];
      downloadCsv(`smoobu-buchungen-${iso(new Date())}.csv`, [csvCols, ...(this._rows || []).map((b) => csvCols.map((c) => b[c]))]);
    });
  }
}

// ---------------------------------------------------------------------------
// Diagramme (SVG, ohne Bibliothek)
// ---------------------------------------------------------------------------
function niceMax(v) {
  if (!v || v <= 0) return 1;
  const p = Math.pow(10, Math.floor(Math.log10(v)));
  return [1, 2, 2.5, 5, 10].map((m) => m * p).find((m) => m >= v);
}
// extra (v1.17.0): weitere Vergleichslinien (ältere Jahre/Perioden), je blasser, je älter
// unit (v1.18.0b8): "tag" | "woche" | "monat" (Raster der Reihe); starts = erster Tag je Woche (Beschriftung)
function barChart({ labels, stacks, line, fmt, unit, daily, extra = [], starts = [] }) {
  daily = daily || unit === "tag";
  const weekly = unit === "woche";
  const W = isNarrow() ? 400 : 800, H = 260, L = 56, R = 8, T = 10, B = 28;
  const n = labels.length || 1;
  const sums = labels.map((_, i) => stacks.reduce((a, s) => a + (s.values[i] || 0), 0));
  const max = niceMax(Math.max(...sums, ...(line?.values || [0]), ...extra.flatMap((e) => e.values || [0])) * 1.05);
  const y = (v) => T + (H - T - B) * (1 - v / max);
  const bw = (W - L - R) / n;
  let svg = "";
  for (let g = 0; g <= 4; g++) {
    const v = (max / 4) * g;
    svg += `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" stroke="currentColor" stroke-opacity=".12"/>
      <text x="${L - 6}" y="${y(v) + 4}" text-anchor="end" font-size="11" fill="currentColor" fill-opacity=".6">${fmt(v)}</text>`;
  }
  const step = daily || weekly ? Math.ceil(n / (W < 800 ? 7 : 15)) : Math.ceil(n / (W < 800 ? 12 : 24));
  labels.forEach((lab, i) => {
    const x = L + i * bw;
    let acc = 0;
    const parts = [];
    for (const s of stacks) {
      const v = s.values[i] || 0;
      if (v <= 0) continue;
      const y1 = y(acc + v), y0 = y(acc);
      svg += `<rect x="${x + bw * 0.16}" y="${y1}" width="${bw * 0.68}" height="${Math.max(y0 - y1, 0)}" fill="${s.color}" rx="3"/>`;
      parts.push(`${chn(s.name)}: ${fmt(v)}`);
      acc += v;
    }
    const lbl = weekly ? `${t("KW")} ${Number(lab.slice(6))}` : daily ? fdate(lab, { day: "2-digit", month: "2-digit" }) : D(`${lab}-01`).toLocaleDateString(locale(), { month: "short" });
    if (i % step === 0) svg += `<text x="${x + bw / 2}" y="${H - 8}" text-anchor="middle" font-size="11" fill="currentColor" fill-opacity=".7">${lbl}</text>`;
    const tip = `${weekly ? `${t("KW")} ${Number(lab.slice(6))} ${lab.slice(0, 4)}${starts[i] ? ` (${t("ab")} ${fdate(starts[i])})` : ""}` : daily ? fdate(lab) : D(`${lab}-01`).toLocaleDateString(locale(), { month: "long", year: "numeric" })}: ${fmt(sums[i])}` +
      (parts.length > 1 ? ` (${parts.join(", ")})` : "") + (line ? ` · ${line.label}: ${fmt(line.values[i] || 0)}` : "")
      + extra.map((e) => ` · ${e.label}: ${fmt(e.values[i] || 0)}`).join("");
    svg += `<rect class="hit" data-tip="${esc(tip)}" x="${x}" y="${T}" width="${bw}" height="${H - T - B}" fill="transparent"><title>${esc(tip)}</title></rect>`;
  });
  // ältere Vergleichslinien zuerst zeichnen, damit die erste Vergleichslinie obenauf liegt
  extra.forEach((e) => {
    const pts = (e.values || []).slice(0, n).map((v, i) => `${L + i * bw + bw / 2},${y(v || 0)}`).join(" ");
    svg += `<polyline points="${pts}" fill="none" stroke="currentColor" stroke-opacity="${e.op}" stroke-width="1.5" stroke-dasharray="${e.dash}"/>`;
  });
  if (line && line.values.length) {
    const pts = line.values.slice(0, n).map((v, i) => `${L + i * bw + bw / 2},${y(v || 0)}`).join(" ");
    svg += `<polyline points="${pts}" fill="none" stroke="currentColor" stroke-opacity=".55" stroke-width="2" stroke-dasharray="5 4"/>`;
    line.values.slice(0, n).forEach((v, i) => { svg += `<circle cx="${L + i * bw + bw / 2}" cy="${y(v || 0)}" r="2.5" fill="currentColor" fill-opacity=".6"/>`; });
  }
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" style="display:block;color:var(--sm-ink);font-family:inherit" role="img">${svg}</svg>`;
}
function donut(parts, center = "") {
  const total = parts.reduce((a, p) => a + p.value, 0) || 1;
  const r = 60, c = 2 * Math.PI * r;
  let off = 0, segs = "";
  for (const p of parts) {
    const len = (p.value / total) * c;
    segs += `<circle r="${r}" cx="80" cy="80" fill="none" stroke="${p.color}" stroke-width="26" stroke-dasharray="${len} ${c - len}"
      stroke-dashoffset="${-off}" transform="rotate(-90 80 80)"><title>${esc(p.name)}: ${num((p.value / total) * 100, 1)} %</title></circle>`;
    off += len;
  }
  return `<svg viewBox="0 0 160 160" width="160" height="160">${segs}<text x="80" y="86" text-anchor="middle" font-size="18" font-weight="600" fill="currentColor">${esc(center)}</text></svg>`;
}

// ===========================================================================
// Finanzen & Kanäle
// ===========================================================================
// Auswahl „Anzahl Vergleichszeiträume“ (v1.17.0)
const COMPARE_COUNTS = [1, 2, 3, 4, 5, 10];
// Kurzname eines Zeitraums [von, bis): ganzes Jahr „2025“, ganze Monate „Nov 2025“ / „Jan–Jun 2025“, sonst Datum–Datum
function periodName(von, bis) {
  const a = D(von), b = addDays(D(bis), -1);
  const wholeMonths = a.getDate() === 1 && D(bis).getDate() === 1;
  if (wholeMonths && a.getMonth() === 0 && b.getMonth() === 11 && a.getFullYear() === b.getFullYear()) return String(a.getFullYear());
  const mon = (d) => d.toLocaleDateString(locale(), { month: "short" });
  if (wholeMonths && a.getFullYear() === b.getFullYear()) {
    return a.getMonth() === b.getMonth() ? `${mon(a)} ${a.getFullYear()}` : `${mon(a)}–${mon(b)} ${a.getFullYear()}`;
  }
  return `${fdate(von)} – ${fdate(iso(b))}`;
}
// Diagramm-Kennzahlen der Finanzen-Karte (v1.17.0: + Provisionen & Gebühren je Portal)
const METRIC_LABEL = { brutto: "Umsatz", netto: "Erlös", naechte: "Nächte", kosten: "Provisionen" };
// ===========================================================================
// Gemeinsame Filterleiste Statistik + Finanzen (v1.18.0b8)
// ===========================================================================
// Wunsch Betreiber 17.11.2026: Finanzen bekommt dieselben Filter und Vergleichsmöglichkeiten wie die
// Statistik. Damit beide nicht auseinanderlaufen, erzeugen filterBarHtml/bindFilterBar die Leiste für
// beide Karten. Kartenzustand: ptype, anchor, from, to, compare, raster, channels (+ quick in Finanzen).
const FBAR_CSS = `
    /* Filterleiste: bleibt beim Scrollen oben (unter der HA-Kopfzeile) */
    .fbar { position: sticky; top: var(--header-height, 0px); z-index: 4; display: flex; flex-wrap: wrap; gap: 8px 10px; align-items: center;
      padding: 10px 12px; margin: 0 0 var(--sm-gap); background: color-mix(in srgb, var(--sm-surf) 94%, transparent);
      border: 1px solid var(--sm-line); border-radius: var(--sm-r); backdrop-filter: blur(6px); }
    .fbar .grp { display: inline-flex; align-items: center; gap: 6px; }
    .fbar .lbl { font-size: .74rem; color: var(--sm-muted); font-weight: 600; text-transform: uppercase; letter-spacing: .05em; }
    .fbar .sep { width: 1px; align-self: stretch; background: var(--sm-line); }
    .fbar .chips { display: flex; flex-wrap: wrap; gap: 6px; }
    .fbar .chip { padding: 4px 10px; font-size: .8rem; }
    .step { border: 1px solid var(--sm-line); background: var(--sm-surf); color: var(--sm-ink); border-radius: 999px; width: 30px; height: 30px;
      cursor: pointer; font: inherit; font-size: 1rem; line-height: 1; }
    .step:hover { border-color: var(--sm-accent); }
    .plabel { font-weight: 650; min-width: 9ch; text-align: center; white-space: nowrap; }
    /* v1.18.0: Saison-Definition unter der Leiste (eigene Zeile) */
    .fbar .sdef { flex: 1 0 100%; display: flex; flex-wrap: wrap; gap: 4px 12px; align-items: center; font-size: .8rem; color: var(--sm-muted);
      border-top: 1px dashed var(--sm-line); padding-top: 7px; }
    .fbar .sdef .sx b { color: var(--sm-ink); font-weight: 600; }
    .fbar .sdef .sx.on { color: var(--sm-ink); background: color-mix(in srgb, var(--sm-accent) 12%, transparent); border-radius: 999px; padding: 1px 8px; }
    @media (max-width: 700px) {
      /* am Handy nicht mitlaufen lassen: die Leiste wäre höher als ein Drittel des Bildschirms */
      .fbar { padding: 8px 10px; gap: 6px 8px; position: static; }
      .fbar .sep { display: none; }
    }
`;
// Finanzen: Vergleich wie Statistik plus „Kein Vergleich“ (gibt es nur hier); Schlüssel → smoobu/analytics
const FIN_COMPARE = [["stichtag", "Stichtag Vorjahr"], ["vorjahr", "Ganzes Vorjahr"], ["vorperiode", "Vorperiode"], ["kein", "Kein Vergleich"]];
const FIN_COMPARE_API = { stichtag: "vorjahr_stand", vorjahr: "vorjahr", vorperiode: "vorperiode", kein: "kein" };
// alte Kartenoption compare: vorjahr_stand (bis v1.18.0b7) = heute „Stichtag Vorjahr“
const FIN_COMPARE_ALIAS = { vorjahr_stand: "stichtag" };
// Finanzen: Raster mit „Tag“ (Statistik: Auto/Woche/Monat); Auto = bis 62 Tage je Tag, sonst je Monat
const FIN_RASTER = [["auto", "Auto"], ["tag", "Tag"], ["woche", "Woche"], ["monat", "Monat"]];
// Schnellwahl (Entscheidung Betreiber 17.11.2026: bisherige Zeiträume der Finanzen bleiben zusätzlich erhalten)
const QUICK_PERIODS = ["vormonat", "folgemonat", "vorjahr", "jahr_bis_heute", "letzte_12_monate", "naechste_12_monate", "gesamt"];
// Schnellwahl → Kartenzustand: Vormonat/Folgemonat/Vorjahr werden echte Monats-/Jahreszeiträume (dann geht ‹ ›),
// die übrigen ein freier Zeitraum mit Merker quick (für die Anzeige im Auswahlfeld)
function quickState(key, todayIso, first) {
  const today = D(todayIso);
  const m = new Date(today.getFullYear(), today.getMonth(), 1);
  if (key === "vormonat") return { ptype: "monat", anchor: iso(addMonths(m, -1)), quick: null };
  if (key === "folgemonat") return { ptype: "monat", anchor: iso(addMonths(m, 1)), quick: null };
  if (key === "vorjahr") return { ptype: "jahr", anchor: iso(new Date(today.getFullYear() - 1, 0, 1)), quick: null };
  const [a, b] = periodRange(key, todayIso, first);
  return { ptype: "frei", from: iso(a), to: iso(addDays(b, -1)), quick: key };
}
// opts: simple (Handy-Ansicht Statistik), compares, rasters, quick (Schnellwahl zeigen), afterCmp (HTML nach dem
// Vergleich, z. B. Anzahl Vergleichsjahre), tools (HTML am rechten Rand)
function filterBarHtml(card, d, { simple = false, compares = STATS_COMPARE, rasters = RASTER, quick = false, afterCmp = "", tools = "" } = {}) {
  const s = card._state;
  const ptypes = PERIOD_TYPES.filter(([k]) => !simple || k !== "frei");
  const period = `<div class="seg" role="group" aria-label="${t("Zeitraum")}">${ptypes.map(([k, l]) =>
    `<button data-ptype="${k}" aria-pressed="${s.ptype === k}">${k === "frei" && LANG !== "de" ? "Custom" : t(l)}</button>`).join("")}</div>`;
  const qsel = quick ? `<select data-k="quick" aria-label="${t("Schnellwahl")}"><option value="">${t("Schnellwahl")} …</option>${QUICK_PERIODS.map((k) =>
    `<option value="${k}" ${s.quick === k ? "selected" : ""}>${t(PERIOD_LABEL[k])}</option>`).join("")}</select>` : "";
  const anchor = s.ptype === "frei"
    ? `<span class="grp"><input type="date" data-k="from" value="${iso(d.range[0])}"> – <input type="date" data-k="to" value="${iso(addDays(d.range[1], -1))}"></span>`
    : `<span class="grp"><button class="step" data-step="-1" aria-label="${t("Zurück")}">‹</button><span class="plabel">${esc(statsLabel(s.ptype, d.range))}</span>
        <button class="step" data-step="1" aria-label="${t("Weiter")}">›</button></span>`;
  const cmp = `<select data-k="compare" aria-label="${t("Vergleich")}">${compares.map(([k, l]) =>
    `<option value="${k}" ${k === s.compare ? "selected" : ""}>${t("Vergleich")}: ${t(l)}</option>`).join("")}</select>`;
  // v1.18.0: bei „Saison“ die Definition zeigen (aktuelle Saison hervorgehoben)
  const cur = s.ptype === "saison" ? seasonOf(d.range[0].getMonth()) : -1;
  const sdef = s.ptype === "saison" ? `<div class="sdef" title="${esc(t("Einstellbar unter Einstellungen → Allgemein & Abruf → Saisons"))}">
      <span class="lbl">${t("Saisons")}${neuBadge("neu-saisonfilter")}</span>${SEASONS.map((_, j) => (j + seasonOf(0)) % SEASONS.length).map((i) =>
        `<span class="sx${i === cur ? " on" : ""}"><b>${esc(t(SEASONS[i].name))}</b> ${seasonSpan(i)}</span>`).join("")}</div>` : ""; // ab der Januar-Saison wie in den Auswertungen
  // v1.20.0: Umschalter Brutto / ohne USt (nur mit Umsatzsteuer, Regelbesteuerung)
  const u = d.info?.ust;
  const uv = UstView.get() || u?.ansicht || "brutto";
  const ustSeg = u?.aktiv ? `<span class="grp"><div class="seg" role="group" aria-label="${t("Umsatzsteuer")}" title="${esc(t("Beträge mit oder ohne Umsatzsteuer"))}${u.seit ? ` · ${esc(t("USt ab"))} ${fdate(u.seit)}` : ""}">
      <button data-ust="brutto" aria-pressed="${uv === "brutto"}">${t("inkl. USt")}</button><button data-ust="ohne" aria-pressed="${uv === "ohne"}">${t("ohne USt")}</button></div>${beta("umsatzsteuer")}</span>` : "";
  if (simple) return `<div class="fbar">${period}${anchor}${cmp}${ustSeg}${sdef}</div>`;
  const ws = d.info.wohnungen;
  const sel = card.target.apartment_id;
  const apts = ws.length > 1 && !card._config.apartment_id && !HeaderApts.n
    ? `<span class="sep"></span><span class="grp"><span class="lbl">${t("Wohnung")}</span><div class="seg">
        <button data-apt="${ALL}" aria-pressed="${sel === ALL}">${t("Alle")}</button>${ws.map((w) =>
        `<button data-apt="${w.apartment_id}" aria-pressed="${sel === w.apartment_id}" title="${esc(w.name)}">${esc(w.kuerzel || w.name)}</button>`).join("")}</div></span>` : "";
  const raster = `<span class="grp"><span class="lbl">${t("Raster")}</span><div class="seg">${rasters.map(([k, l]) =>
    `<button data-raster="${k}" aria-pressed="${s.raster === k}">${t(l)}</button>`).join("")}</div></span>`;
  return `<div class="fbar">${period}${qsel}${anchor}${cmp}${afterCmp}${ustSeg}<span class="sep"></span>${raster}${apts}
    <span class="sep"></span><div class="chips">${channelChips(d.apt, s.channels)}</div>${tools}${sdef}</div>`;
}
// Ereignisse der Leiste; shiftPatch = zusätzlicher Zustand beim Blättern (Statistik: Pace-Jahr zurücksetzen).
// Heute/erster Datentag werden erst beim Klick aus card._data gelesen: bind() läuft auch beim Zeichnen
// des Lade-/Fehlerzustands, dann gibt es noch keine Daten
function bindFilterBar(card, root, shiftPatch = {}) {
  const s = card._state;
  const todayOf = () => card._data?.today;
  root.querySelectorAll("[data-ptype]").forEach((el) => el.addEventListener("click", () => {
    const todayIso = todayOf();
    const [a, b] = statsRange(s, todayIso);
    const p = el.dataset.ptype;
    // Beim Wechsel auf „Frei“ den bisherigen Zeitraum übernehmen; sonst den Zeitraum, der heute bzw. den bisherigen Beginn enthält
    if (p === "frei") card.setState({ ptype: p, from: iso(a), to: iso(addDays(b, -1)), quick: null }, true);
    else card.setState({ ptype: p, anchor: iso(s.anchor ? a : D(todayIso)), quick: null }, true);
  }));
  root.querySelectorAll("[data-step]").forEach((el) => el.addEventListener("click", () => {
    const [a, b] = statsRange(s, todayOf());
    // vor: Beginn des nächsten Zeitraums (= Ende), zurück: Zeitraum, der den Vortag enthält (Saisons verschieden lang)
    const next = Number(el.dataset.step) > 0 ? b : statsStart(s.ptype, addDays(a, -1));
    card.setState({ anchor: iso(next), ...shiftPatch }, true);
  }));
  root.querySelector('[data-k="quick"]')?.addEventListener("change", (e) => {
    if (e.target.value) card.setState(quickState(e.target.value, todayOf(), card._data?.apt?.erster_tag), true);
  });
  root.querySelector('[data-k="compare"]')?.addEventListener("change", (e) => card.setState({ compare: e.target.value }, true));
  // Datum von Hand geändert → keine Schnellwahl mehr
  root.querySelector('[data-k="from"]')?.addEventListener("change", (e) => card.setState({ from: e.target.value, quick: null }, true));
  root.querySelector('[data-k="to"]')?.addEventListener("change", (e) => card.setState({ to: e.target.value, quick: null }, true));
  root.querySelectorAll("[data-raster]").forEach((el) => el.addEventListener("click", () => card.setState({ raster: el.dataset.raster }, true)));
  // v1.20.0: USt-Ansicht – gilt für alle Finanz-/Statistik-Karten dieses Browsers
  root.querySelectorAll("[data-ust]").forEach((el) => el.addEventListener("click", () => {
    const def = card._data?.info?.ust?.ansicht;
    UstView.set(el.dataset.ust === def ? "" : el.dataset.ust);
    card.store.invalidate();
  }));
  root.querySelectorAll("[data-ch]").forEach((el) => el.addEventListener("click", () => card.setState({ channels: toggleChannel(s.channels, el.dataset.ch) }, true)));
  root.querySelectorAll("[data-apt]").forEach((el) => el.addEventListener("click", () => {
    AptSel.value = el.dataset.apt === ALL ? ALL : Number(el.dataset.apt);
  }));
}
// Veränderung als schlichter Text ohne Bewertungsfarbe (Endstand-Hinweis); pp = Prozentpunkte
function chgText(a, b, pp = false) {
  if (a === null || a === undefined || b === null || b === undefined) return "";
  const v = pp ? Math.round((a - b) * 10) / 10 : b ? ((a - b) / Math.abs(b)) * 100 : null;
  if (v === null) return "";
  return `${v > 0 ? "+" : v < 0 ? "−" : "±"}${num(Math.abs(v), 1)}${pp ? " PP" : " %"}`;
}

class SmoobuAnalyticsCard extends SmoobuCard {
  // v1.23.0b1 (BETA, #13): Jahresbericht als CSV – Summen je Monat und Kanal, keine Gastdaten
  async annualReport(year, btn) {
    if (btn) btn.disabled = true;
    try {
      const r = await this.store.ws("smoobu/jahresbericht", { ...this.target, year }, { cache: false });
      const cols = [["naechte", "Belegte Nächte"], ["anreisen", "Anreisen"], ["umsatz", "Umsatz brutto"], ["provision", "Provision + Gebühren"],
        ["erloes", "Erlös"], ["kurtaxe", "Kurtaxe"], ...(r.ust_aktiv ? [["ust", "Umsatzsteuer"]] : []),
        ...(r.kosten ? [["var_kosten", "Variable Kosten"]] : []), ["storno_umsatz", "Stornierungen mit Preis"]];
      const head = (first) => [t(first), ...cols.map(([, l]) => t(l))];
      const row = (label, x) => [label, ...cols.map(([k]) => x[k])];
      const rows = [[`${t("Jahresbericht")} ${year}`], [t("Je Nacht dem Monat zugeordnet (wie Finanzen); Stornierungen mit Preis im Monat der Anreise. Keine Gastdaten. Ersetzt keine Buchhaltung.")], [],
        head("Monat"), ...r.monate.map((m) => row(`${year}-${String(m.monat).padStart(2, "0")}`, m)), row(t("Summe"), r.summe), [],
        head("Kanal"), ...r.kanaele.map((k) => row(k.kanal, k))];
      downloadCsv(`smoobu_jahresbericht_${year}.csv`, rows);
    } catch (e) { toast(`${t("Fehler")}: ${e?.message || e}`); }
    if (btn) btn.disabled = false;
  }
  // compare_count (v1.17.0): Anzahl Vergleichszeiträume, Standard 1 = wie bisher
  // v1.18.0b8: Filterleiste wie Statistik. period: monat|quartal|saison|jahr|custom oder ein Schnellwahl-Schlüssel
  // (vormonat, jahr_bis_heute, letzte_12_monate …, wie bis v1.18.0b7); compare: stichtag (Standard, Entscheidung
  // Betreiber 17.11.2026) | vorjahr | vorperiode | kein (alt: vorjahr_stand = stichtag); raster: auto|tag|woche|monat
  static defaults = { title: "", period: "jahr", compare: "stichtag", compare_count: 1, raster: "auto" };
  static initialState = (c) => {
    const p = c.period === "custom" ? "frei" : c.period;
    const typed = PERIOD_TYPES.some(([k]) => k === p);
    return { ptype: typed ? p : "jahr", anchor: null, from: null, to: null,
      // Schnellwahl aus der Kartenoption wird beim ersten Laden aufgelöst (braucht das heutige Datum)
      quick: null, pendingQuick: typed || !QUICK_PERIODS.includes(p) ? null : p,
      compare: FIN_COMPARE_ALIAS[c.compare] || (FIN_COMPARE_API[c.compare] ? c.compare : "stichtag"),
      compareCount: Number(c.compare_count) || 1, raster: FIN_RASTER.some(([k]) => k === c.raster) ? c.raster : "auto",
      channels: [], metric: "brutto" };
  };
  static css = `
    .split { display: grid; grid-template-columns: minmax(0, 1fr) 200px; gap: 16px; align-items: center; }
    @media (max-width: 700px) { .split { grid-template-columns: 1fr; } }
    .share { display: flex; flex-direction: column; align-items: center; gap: 6px; font-size: .8rem; }
    .bar-in { height: 5px; border-radius: 3px; background: var(--sm-accent); margin: 3px 0 0 auto; }
    .grid { margin-bottom: 4px; }
    .tip { min-height: 1.2em; font-size: .82rem; color: var(--sm-muted); margin-top: 4px; }
    .ins li { margin: 4px 0; } .ins { padding-left: 18px; margin: 4px 0; }
    /* v1.17.0: Legende unter dem Balkendiagramm */
    .legend { display: flex; flex-wrap: wrap; gap: 4px 14px; font-size: .8rem; margin-top: 6px; }
    .legend span { display: inline-flex; align-items: center; gap: 6px; white-space: nowrap; }
    .legend i { width: 10px; height: 10px; border-radius: 3px; display: inline-block; }
    .legend .ln { width: 16px; height: 0; border-top: 2px dashed currentColor; opacity: .55; border-radius: 0; }
    .legend b { font-weight: 600; } .legend em { font-style: normal; color: var(--sm-muted); }
    /* v1.17.0: Mini-Balken Wochentage in der Kachel */
    .wk { display: flex; gap: 3px; align-items: flex-end; height: 26px; margin-top: 6px; }
    .wk div { flex: 1; display: flex; flex-direction: column; align-items: center; gap: 1px; font-size: .7rem; color: var(--sm-muted); }
    .wk div i { display: block; width: 100%; border-radius: 2px; background: var(--sm-accent); opacity: .45; min-height: 2px; }
    .wk div.we i { opacity: 1; }
    td .sub2 { display: block; font-size: .72rem; color: var(--sm-muted); }
    /* v1.18.0b8: Filterleiste wie Statistik; mitlaufen geht nur, wenn die Karte nicht abschneidet
       (breite Tabellen liegen ohnehin in eigenen .scroll-Bereichen) */
    ha-card { overflow: visible; }
    ${FBAR_CSS}
    .fin { display: block; font-size: .74rem; color: var(--sm-muted); margin-top: 2px; }
  `;
  // v1.18.0b8: wie Statistik neu zeichnen, wenn eine Kopfzeile mit Wohnungsauswahl erscheint/verschwindet
  _listen() {
    super._listen();
    const onHdr = () => { if (this._data) this.render(); };
    HeaderApts.listeners.add(onHdr);
    const base = this._unsub;
    this._unsub = () => { base?.(); HeaderApts.listeners.delete(onHdr); };
  }
  async load() {
    const info = await this.store.getInfo();
    const apt = await this.apartment();
    const today = info.heute;
    if (this._state.pendingQuick) this._state = { ...this._state, ...quickState(this._state.pendingQuick, today, apt.erster_tag), pendingQuick: null };
    const s = this._state;
    const range = statsRange(s, today);
    const params = { ...this.target, compare: FIN_COMPARE_API[s.compare] || "vorjahr_stand", start: iso(range[0]), end: iso(range[1]), raster: s.raster };
    if (s.compareCount > 1 && s.compare !== "kein") params.compare_count = s.compareCount;
    if (s.channels.length) params.channels = s.channels;
    const r = await this.store.ws("smoobu/analytics", params);
    // Endstand des Vergleichszeitraums (wie Statistik, v1.18.0b7): nur bei „Stichtag Vorjahr“ und wenn der
    // Vergleichszeitraum am Stichtag noch lief – sonst sind Stand und Endstand gleich. Bewertung (Pfeil/Farbe)
    // bleibt beim Stichtag, der Endstand steht nur als Zusatzzeile daneben.
    let fin = null;
    const st = r.stichtag_vergleich;
    if (s.compare === "stichtag" && st && r.vergleich && D(r.vergleich.bis) > addDays(D(st), 1)) {
      fin = await this.store.ws("smoobu/analytics", { ...params, compare: "vorjahr", compare_count: 1 })
        .then((x) => x.vergleich).catch(() => null);
    }
    // Gesamtansicht: dieselbe Auswertung je Wohnung für den Wohnungsvergleich
    let per = [];
    if (this.multi) {
      per = await Promise.all(info.wohnungen.filter((w) => !params.entry_id || w.entry_id === params.entry_id)
        .map((w) => this.store.ws("smoobu/analytics", { ...params, apartment_id: w.apartment_id }).then((x) => ({ w, x })).catch(() => null)));
      per = per.filter(Boolean);
    }
    // v1.22.0b3 (BETA): Lexware-Statistiken (nur mit aktivem Lexware; sonst Fehler → nichts anzeigen)
    const lex = await this.store.ws("smoobu/lexware/stats", { ...this.target, start: iso(range[0]), end: iso(range[1]) }, { cache: false }).catch(() => null);
    return { info, apt, today, range, r, per, fin, lex };
  }
  // v1.22.0b3 (BETA, Wunsch Betreiber 12.12.2026): Lexware-Statistiken
  lexStats(L, cur) {
    if (!L) return "";
    const m = (v) => money(v, cur, 2);
    const zm = L.zahlungsmoral || {}, op = L.offene_posten || {}, ab = L.abgleich || {}, st = L.stornos || {};
    const zrow = (g, label) => { const z = zm[g] || {}; return z.rechnungen ? `<tr><td>${t(label)}</td><td class="n">${z.rechnungen}</td>
      <td class="n">${z.tage_erste_zahlung_median ?? "–"}</td><td class="n">${z.tage_vollstaendig_median ?? "–"}</td><td class="n">${z.erst_ab_anreise_prozent ?? "–"}${z.erst_ab_anreise_prozent != null ? " %" : ""}</td></tr>` : ""; };
    const list = (xs, f) => xs.length ? `<ul class="ins">${xs.map((x) => `<li>${f(x)}</li>`).join("")}</ul>` : `<div class="sub">${t("keine")}</div>`;
    const ein = L.einnahmen || [];
    const max = Math.max(1, ...ein.map((x) => Math.max(x.eingang, x.umsatz_smoobu)));
    const bars = ein.map((x) => `<div style="display:grid;grid-template-columns:64px 1fr 90px;gap:8px;align-items:center;font-size:.85rem">
        <span>${esc(x.monat)}</span><div style="display:grid;gap:2px"><div style="height:8px;border-radius:4px;background:var(--sm-accent);width:${(100 * x.eingang / max).toFixed(1)}%"></div>
        <div style="height:8px;border-radius:4px;background:var(--sm-line);width:${(100 * x.umsatz_smoobu / max).toFixed(1)}%"></div></div><span class="n">${m(x.eingang)}</span></div>`).join("");
    const vatRows = (L.umsatzsteuer || []).map((v) => `<tr><td>${esc(v.quartal)}</td><td class="n">${num(v.satz)} %</td><td class="n">${m(v.netto)}</td><td class="n">${m(v.steuer)}</td></tr>`).join("");
    return `<h3>🧾 ${t("Lexware")}${beta("lexware_statistik")}</h3>
      ${L.details_fehlen ? `<div class="sub">${t("Rechnungsdetails werden aus Lexware nachgeladen")} (${L.details_fehlen}) – ${t("Positionen und Umsatzsteuer sind gleich vollständig.")}</div>` : ""}
      <div class="grid">
        ${tile(t("Offen"), m(op.offen), `${op.anzahl || 0} ${t("Rechnungen")}`)}
        ${tile(t("Überfällig"), m(op.ueberfaellig), `${op.anzahl_ueberfaellig || 0} ${t("Rechnungen")}`)}
        ${tile(t("Fällig in 30 Tagen"), m(op.faellig_30_tage))}
        ${tile(t("Ohne Rechnung"), num(ab.anzahl_ohne_rechnung || 0), t("Buchungen"))}
      </div>
      ${(op.liste_ueberfaellig || []).length ? `<div class="sub" style="margin-top:6px">${t("Überfällig")}: ${op.liste_ueberfaellig.map((x) => `${esc(x.nummer || "")} ${esc(x.kontakt || "")} ${m(x.offen)} (${fdate(x.faellig)})`).join(" · ")}</div>` : ""}
      <h3>${t("Zahlungsmoral")}</h3>
      <div class="scroll"><table><thead><tr><th></th><th class="n">${t("Rechnungen")}</th><th class="n">${t("Tage bis 1. Zahlung (Median)")}</th><th class="n">${t("Tage bis vollständig (Median)")}</th><th class="n">${t("Erst ab Anreise bezahlt")}</th></tr></thead>
        <tbody>${zrow("direkt", "Direkt") + zrow("portal", "Portal") || `<tr><td colspan="5" class="empty">${t("Keine Daten")}</td></tr>`}</tbody></table></div>
      <h3>${t("Abgleich Smoobu ↔ Lexware")}</h3>
      <div class="sub">${t("Buchungen ohne Rechnung")} (${ab.anzahl_ohne_rechnung || 0})</div>
      ${list(ab.ohne_rechnung || [], (x) => `<button class="lnk" data-bid="${x.buchung_id}">${esc(x.gast || x.buchung_id)}</button> · ${fdate(x.anreise)} · ${esc(chn(x.kanal))} · ${m(x.brutto)}${x.storno ? ` · ${t("storniert – Stornogebühr? bitte prüfen")}` : ""}`)}
      <div class="sub">${t("Rechnungen ohne Buchung")} (${ab.anzahl_ohne_buchung || 0})</div>
      ${list(ab.ohne_buchung || [], (x) => `${esc(x.nummer || "")} · ${esc(x.kontakt || "")} · ${fdate(x.datum)} · ${m(x.summe)}${x.typ === "downpaymentinvoice" ? ` · ${t("Abschlag")}` : ""}`)}
      <div class="sub">${t("Rechnungsbetrag ≠ Smoobu-Preis")} (${ab.anzahl_abweichung || 0})</div>
      ${list(ab.abweichung || [], (x) => `<button class="lnk" data-bid="${x.buchung_id}">${esc(x.gast || x.buchung_id)}</button> · ${esc(x.nummer || "")}: ${m(x.rechnung)} ${t("statt")} ${m(x.smoobu)} (${x.differenz > 0 ? "+" : ""}${m(x.differenz)})`)}
      <h3>${t("Einnahmen je Monat")}</h3>
      <div class="sub">${t("Grün = eingegangene Zahlungen auf Rechnungen, die einer Buchung zugeordnet sind; grau = Umsatz laut Smoobu nach Anreisemonat")}</div>
      <div style="display:grid;gap:6px;margin-top:6px">${bars || `<div class="sub">${t("Keine Daten")}</div>`}</div>
      <h3>${t("Rechnungspositionen")}</h3>
      <div class="scroll"><table><thead><tr><th>${t("Position")}</th><th class="n">${t("Rechnungen")}</th><th class="n">${t("Menge")}</th><th class="n">${t("Betrag")}</th></tr></thead>
        <tbody>${(L.zusatzleistungen || []).map((x) => `<tr><td>${esc(x.position)}</td><td class="n">${x.rechnungen}</td><td class="n">${num(x.menge, 1)}</td><td class="n">${m(x.betrag)}</td></tr>`).join("")
          || `<tr><td colspan="4" class="empty">${t("Keine Daten")}</td></tr>`}</tbody></table></div>
      <h3>${t("Stornos und Gutschriften")}</h3>
      <div class="grid">${tile(t("Stornierte Rechnungen"), num(st.storniert_anzahl || 0), m(st.storniert_betrag))}
        ${tile(t("Gutschriften"), num(st.gutschriften_anzahl || 0), m(st.gutschriften_betrag))}
        ${tile(t("Stornogebühren (bezahlt)"), m(st.einbehalten_betrag), `${st.einbehalten_buchungen || 0} ${t("Buchungen")}`)}</div>
      <h3>${t("Umsatzsteuer laut Lexware")}</h3>
      <div class="scroll"><table><thead><tr><th>${t("Quartal")}</th><th class="n">${t("Satz")}</th><th class="n">${t("Netto")}</th><th class="n">${t("Steuer")}</th></tr></thead>
        <tbody>${vatRows || `<tr><td colspan="4" class="empty">${t("Keine Daten")}</td></tr>`}</tbody></table></div>`;
  }
  insights(apt, r) {
    const cur = apt.currency;
    const out = [];
    const chans = Object.entries(r.kanaele);
    const portals = chans.filter(([, v]) => v.gruppe === "Portal" && v.brutto > 0);
    if (portals.length) {
      const [n, v] = portals.reduce((a, b) => (b[1].kostenquote_prozent > a[1].kostenquote_prozent ? b : a));
      out.push(`Teuerstes Portal: <b>${esc(chn(n))}</b> mit ${pct(v.kostenquote_prozent)} Kosten (${money(v.kosten, cur)}).`);
      const pb = portals.reduce((a, [, v]) => a + v.brutto, 0), pk = portals.reduce((a, [, v]) => a + v.kosten, 0);
      const direct = chans.filter(([, v]) => v.gruppe === "Direkt").reduce((a, [, v]) => a + v.brutto, 0);
      if (direct && pb) out.push(`Direktbuchungen sparten rund <b>${money((direct * pk) / pb, cur)}</b> Portalkosten (Ø ${pct((pk / pb) * 100)}).`);
    }
    const best = chans.filter(([, v]) => v.netto_pro_nacht).sort((a, b) => b[1].netto_pro_nacht - a[1].netto_pro_nacht);
    if (best.length > 1) out.push(`Bester Erlös je Nacht: <b>${esc(chn(best[0][0]))}</b> ${money(best[0][1].netto_pro_nacht, cur)}, schwächster: ${esc(chn(best.at(-1)[0]))} ${money(best.at(-1)[1].netto_pro_nacht, cur)}.`);
    const storno = chans.filter(([, v]) => v.stornos > 0 && v.buchungen + v.stornos >= 3).sort((a, b) => b[1].stornoquote_prozent - a[1].stornoquote_prozent);
    if (storno.length) out.push(`Höchste Stornoquote: <b>${esc(chn(storno[0][0]))}</b> ${pct(storno[0][1].stornoquote_prozent)} (${storno[0][1].stornos} von ${storno[0][1].stornos + storno[0][1].buchungen}, ${money(storno[0][1].storno_volumen, cur)}).`);
    const lead = chans.filter(([, v]) => v.vorlauf_schnitt !== null && v.buchungen >= 2).sort((a, b) => a[1].vorlauf_schnitt - b[1].vorlauf_schnitt);
    if (lead.length > 1) out.push(`Kurzfristigste Gäste: <b>${esc(chn(lead[0][0]))}</b> (Ø ${num(lead[0][1].vorlauf_schnitt)} Tage Vorlauf), langfristigste: ${esc(chn(lead.at(-1)[0]))} (Ø ${num(lead.at(-1)[1].vorlauf_schnitt)} Tage).`);
    if (r.vergleich && r.veraenderung_prozent?.brutto !== null && r.veraenderung_prozent?.brutto !== undefined) {
      const ch = r.veraenderung_prozent.brutto;
      out.push(`Umsatz ${ch >= 0 ? "über" : "unter"} dem Vergleichszeitraum: ${delta(ch)} (${money(r.brutto - r.vergleich.brutto, cur)}).`);
    }
    // v1.20.1: Begriffe wie überall seit 1.20.0 – „Umsatz“ statt „brutto“, Erlös ohne Zusatz „netto“
    if (r.prognose) out.push(`Prognose ${new Date().getFullYear()}: <b>${money(r.prognose.prognose, cur)}</b> Umsatz (gebucht ${money(r.prognose.gebucht, cur)} + ${t("Nachbuchung wie Vorjahr")} ${money(r.prognose.nachbuchung_vorjahr, cur)}).`);
    return out;
  }
  // v1.17.0: Mehrjahres-/Mehrperiodenvergleich als Tabelle (aktueller Zeitraum + alle Vergleiche).
  // Δ je Zeile = Veränderung zum nächstälteren Zeitraum (Wachstumskette), letzte Zeile ohne Δ
  multiTable(apt, r) {
    const list = r.vergleiche || [];
    if (list.length < 2) return "";
    const cur = apt.currency;
    const rows = [{ ...r, aktuell: true }, ...list];
    const chg = (a, b, k) => (b && !b.keine_daten && b[k] ? ((a[k] - b[k]) / b[k]) * 100 : null);
    const body = rows.map((x, i) => {
      const prev = rows[i + 1];
      if (x.keine_daten) return `<tr><td>${esc(periodName(x.von, x.bis))}</td><td colspan="10" class="empty" style="padding:6px 0">${t("Keine Daten – Historie in den Integrationsoptionen erhöhen")}</td></tr>`;
      return `<tr${x.aktuell ? ' style="font-weight:600"' : ""}><td>${esc(periodName(x.von, x.bis))}${x.stichtag ? ` <span class="sub">${t("Stand")} ${fdate(x.stichtag)}</span>` : ""}</td>
        <td class="n">${money(x.brutto, cur)}</td><td class="n">${delta(chg(x, prev, "brutto"))}</td>
        <td class="n">${money(x.netto, cur)}</td><td class="n">${money(x.kosten, cur)}</td><td class="n">${pct(x.kostenquote_prozent)}</td>
        <td class="n">${x.naechte}</td><td class="n">${pct(x.auslastung_prozent, 0)}</td><td class="n">${money(x.netto_pro_nacht, cur)}</td>
        <td class="n">${x.buchungen}</td><td class="n">${pct(x.direktanteil_prozent, 0)}</td></tr>`;
    }).join("");
    return `<h3>${t("Mehrfachvergleich")}</h3>
      <div class="scroll"><table><thead><tr><th>${t("Zeitraum")}</th><th class="n">${t("Umsatz")}</th><th class="n" title="${t("Veränderung zum nächstälteren Zeitraum")}">Δ</th>
        <th class="n">${t("Erlös")}</th><th class="n">${t("Provision & Gebühren")}</th><th class="n">${t("Kostenquote")}</th><th class="n">${t("Nächte")}</th>
        <th class="n">${t("Auslastung")}</th><th class="n">${t("Erlös/Nacht")}</th><th class="n">${t("Buchungen")}</th><th class="n">${t("Direktanteil")}</th></tr></thead>
        <tbody>${body}</tbody></table></div>`;
  }
  // v1.17.0: acht Zusatzkacheln
  extraTiles(apt, r) {
    const cur = apt.currency;
    const c = r.vergleich;
    const dp = r.veraenderung_prozent || {}, dpp = r.veraenderung_punkte || {};
    if (r.frei_naechte === undefined) return ""; // älteres Backend ohne Zusatzkennzahlen
    const chans = Object.entries(r.kanaele);
    const portals = chans.filter(([, v]) => v.gruppe === "Portal" && v.brutto > 0).sort((a, b) => b[1].kostenquote_prozent - a[1].kostenquote_prozent);
    const perNight = chans.filter(([, v]) => v.netto_pro_nacht).sort((a, b) => b[1].netto_pro_nacht - a[1].netto_pro_nacht);
    const days = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"];
    const wmax = Math.max(1, ...(r.wochentage || []).map((w) => w.naechte));
    // Mini-Balken je Wochentag (Nacht von … auf …); Fr/Sa kräftig = Wochenende
    const wk = `<div class="wk">${(r.wochentage || []).map((w, i) => `<div class="${i === 4 || i === 5 ? "we" : ""}"
      title="${t(days[i])}: ${w.naechte} ${t("Nächte")}${w.netto_pro_nacht ? ` · ${money(w.netto_pro_nacht, cur)}/${t("Nacht")}` : ""}">
      <i style="height:${Math.round((w.naechte / wmax) * 18)}px"></i>${t(days[i])}</div>`).join("")}</div>`;
    return [
      tile(t("Erlös je verfügbare Nacht"), money(r.erloes_verfuegbare_nacht, cur),
        `${t("Erlös")} · ${num(r.verfuegbare_naechte)} ${t("verfügbar")} ${delta(dp.erloes_verfuegbare_nacht)}`),
      // Potenzial = noch buchbare freie Nächte × Ø Netto/Nacht; entgangen = vergangene freie Nächte × Ø Netto/Nacht
      tile(t("Freie Nächte"), num(r.frei_naechte),
        `${r.frei_kommend} ${t("buchbar")} · ${t("Potenzial")} ${money(r.frei_potenzial_netto, cur)}`
        + (r.frei_vergangen ? `<br>${r.frei_vergangen} ${t("vergangen")} · ${t("entgangen")} ${money(r.frei_entgangen_netto, cur)}` : "")),
      tile(t("Storno-Volumen"), money(r.storno_volumen, cur),
        `${r.stornos} ${t("Stornos")} ${c ? `· ${t("Vergleich")} ${money(c.storno_volumen, cur)}` : ""} ${delta(dp.storno_volumen, "%", true)}`),
      tile(t("Offene Zahlungen"), money(r.offen_betrag, cur),
        `${r.offen_buchungen} ${t("Buchungen")}${r.offen_ueberfaellig ? ` · <span class="badge bad">${r.offen_ueberfaellig} ${t("überfällig")}</span>` : ""}`),
      // Kanalname in die Unterzeile, damit lange Namen die Kachel nicht sprengen
      tile(t("Teuerstes Portal"), portals.length ? pct(portals[0][1].kostenquote_prozent) : "–",
        portals.length ? `<b>${esc(portals[0][0])}</b>${portals.length > 1 ? `<br>${t("günstigstes")}: ${esc(portals.at(-1)[0])} ${pct(portals.at(-1)[1].kostenquote_prozent)}` : ""}` : ""),
      tile(t("Bester Kanal je Nacht"), perNight.length ? money(perNight[0][1].netto_pro_nacht, cur) : "–",
        perNight.length ? `<b>${esc(perNight[0][0])}</b> ${t("Erlös")}${perNight.length > 1 ? `<br>${t("schwächster")}: ${esc(perNight.at(-1)[0])} ${money(perNight.at(-1)[1].netto_pro_nacht, cur)}` : ""}` : ""),
      tile(t("Stammgäste"), pct(r.stammgaeste_prozent, 0),
        `${r.stammgaeste} / ${r.buchungen} ${t("Buchungen")} ${delta(dpp.stammgaeste_prozent ?? null, "pp")}`),
      tile(t("Wochenende Fr/Sa"), pct(r.wochenende_anteil_prozent, 0),
        `Ø ${money(r.wochenende_netto_pro_nacht, cur)} · ${t("So–Do")} ${money(r.wochentag_netto_pro_nacht, cur)}${wk}`),
    ].join("");
  }
  body(d) {
    const { apt, r, per = [], fin } = d;
    const cur = apt.currency;
    const s = this._state;
    const c = r.vergleich;
    const dp = r.veraenderung_prozent || {}, dpp = r.veraenderung_punkte || {};
    const cmpTxt = (k, f) => (c ? `${t("Vergleich")} ${f(c[k])}` : "");
    // Zusatzzeile „Endstand X (±%)“ ohne Bewertungsfarbe; nur wenn er sich vom Stand am Stichtag unterscheidet
    const endTxt = (k, f, pp = false) => {
      if (!fin || fin[k] === null || fin[k] === undefined) return "";
      const same = c && f(c[k]) === f(fin[k]);
      return `<span class="fin" title="${t("Endstand Vergleichszeitraum")} · ${t("Pfeil und Farbe vergleichen mit dem Stand am Stichtag, nicht mit dem Endstand.")}">${t("Endstand")} ${f(fin[k])}${same ? "" : ` (${chgText(r[k], fin[k], pp)})`}</span>`;
    };
    const cmpLabel = Object.fromEntries(FIN_COMPARE)[s.compare] || "";
    const m = s.metric;
    const reihe = r.reihe;
    const colors = Object.fromEntries(Object.keys(r.farben || {}).map((n) => [n, chColor(n)]));
    // v1.17.0: alle Kennzahlen gestapelt je Kanal (Brutto, Netto, Nächte, Provisionen/Gebühren);
    // ältere Backends ohne Kanalreihe → eine Gesamtreihe in Akzentfarbe
    const SERIES_KEY = { brutto: "kanaele", netto: "kanaele_netto", naechte: "kanaele_naechte", kosten: "kanaele_kosten" };
    const byCh = reihe[SERIES_KEY[m]];
    const stacks = byCh
      ? Object.entries(byCh).map(([name, values]) => ({ name, values, color: colors[name] || colorOf(apt, name) }))
        .filter((st) => st.values.some((v) => v > 0))
        .sort((a, b) => b.values.reduce((x, y) => x + y, 0) - a.values.reduce((x, y) => x + y, 0))
      : [{ name: t(METRIC_LABEL[m]), values: reihe[m] || [], color: PAL[DARK ? "dark" : "light"].acc }];
    const fmt = m === "naechte" ? (v) => num(v) : (v) => money(v, cur);
    // Legende: Farbe, Kanal, Summe im Zeitraum, Anteil; dazu die gestrichelte Vergleichslinie
    const stackTotal = stacks.reduce((a, st) => a + st.values.reduce((x, y) => x + y, 0), 0);
    const legendHtml = `<div class="legend">${stacks.map((st) => {
      const v = st.values.reduce((x, y) => x + y, 0);
      return `<span><i style="background:${st.color}"></i>${esc(chn(st.name))} <b>${fmt(v)}</b><em>${stackTotal ? pct((v / stackTotal) * 100, 0) : ""}</em></span>`;
    }).join("")}</div>`;
    const many = (r.vergleiche || []).length > 1;
    const line = c?.reihe?.[m] ? { values: c.reihe[m], label: many ? periodName(c.von, c.bis) : t(cmpLabel) } : null;
    // Weitere Vergleichszeiträume: nur mit Daten, Deckkraft und Strichmuster nehmen mit dem Alter ab
    const extra = (r.vergleiche || []).slice(1).filter((v) => !v.keine_daten && v.reihe?.[m])
      .map((v, i) => ({ values: v.reihe[m], label: periodName(v.von, v.bis), op: Math.max(0.12, 0.4 - i * 0.08), dash: i % 2 ? "2 3" : "8 4" }));
    const chans = Object.entries(r.kanaele);
    const cmpCh = c?.kanaele || {};
    const table = chans.map(([n, v]) => `<tr><td><span class="dot" style="background:${colors[n] || colorOf(apt, n)}"></span> ${esc(chn(n))}</td>
      <td class="n">${money(v.brutto, cur)}</td><td class="n" style="min-width:90px">${pct(v.anteil_prozent, 0)}
        <div class="bar-in" style="width:${v.anteil_prozent}%;background:${colors[n] || colorOf(apt, n)}"></div></td>
      <td class="n">${cmpCh[n] ? delta(((v.brutto - cmpCh[n].brutto) / (cmpCh[n].brutto || 1)) * 100) : c ? `<span class="badge">neu</span>` : ""}</td>
      <td class="n">${money(v.netto, cur)}</td>
      <td class="n" title="${t("Provision")} ${money(v.provision, cur, 2)} · ${t("Zahlungsgebühren")} ${money(v.zahlungsgebuehren, cur, 2)}">${v.kosten ? money(v.kosten, cur) : "–"}${v.zahlungsgebuehren ? `<span class="sub2">${t("davon Gebühren")} ${money(v.zahlungsgebuehren, cur)}</span>` : ""}</td>
      <td class="n">${pct(v.kostenquote_prozent)}</td><td class="n">${v.naechte}</td>
      <td class="n">${money(v.netto_pro_nacht, cur)}</td><td class="n">${v.buchungen}</td><td class="n">${v.stornos ? pct(v.stornoquote_prozent, 0) : "–"}</td>
      <td class="n">${num(v.aufenthalt_schnitt, 1)}</td><td class="n">${num(v.vorlauf_schnitt)}</td><td class="n">${num(v.personen_schnitt, 1)}</td></tr>`).join("");
    const ins = this.insights(apt, r);
    return `
      <div class="head"><h2>${esc(this._config.title || t("Finanzen"))}${this.multi ? ` <span class="sub">${t("Alle Wohnungen")}</span>` : ""}</h2>
        <button class="btn flat sm" data-act="jb" data-year="${esc(String(r.von).slice(0, 4))}" title="${esc(t("CSV für die Steuerberatung: Einnahmen, Provisionen, Kurtaxe, USt und variable Kosten je Monat und Kanal"))}">🧾 ${t("Jahresbericht")} ${esc(String(r.von).slice(0, 4))}${beta("jahresbericht")}</button>
        <span class="sub">${fdate(r.von)} – ${fdate(iso(addDays(D(r.bis), -1)))}${c ? `, ${t("Vergleich")} ${fdate(c.von)} – ${fdate(iso(addDays(D(c.bis), -1)))}${r.stichtag_vergleich ? ` (${t("Stand")} ${fdate(r.stichtag_vergleich)})` : ""}` : ""}</span></div>
      ${filterBarHtml(this, d, { compares: FIN_COMPARE, rasters: FIN_RASTER, quick: true,
        // Mehrfachvergleich (nur Finanzen): Anzahl Vergleichsjahre bzw. -perioden
        afterCmp: s.compare !== "kein" ? `<select data-k="ccount" title="${t("Anzahl Vergleichszeiträume")}">${COMPARE_COUNTS.map((n) =>
          `<option value="${n}" ${n === s.compareCount ? "selected" : ""}>${n} ${t(s.compare === "vorperiode" ? (n === 1 ? "Periode" : "Perioden") : (n === 1 ? "Jahr" : "Jahre"))}</option>`).join("")}</select>` : "" })}
      <div class="grid">
        ${tile(t(r.umsatzsteuer?.aktiv && r.umsatzsteuer.ansicht === "ohne" ? "Umsatz ohne USt" : "Umsatz"), money(r.brutto, cur), `${cmpTxt("brutto", (v) => money(v, cur))} ${delta(dp.brutto)}${endTxt("brutto", (v) => money(v, cur))}`)}
        ${r.umsatzsteuer?.aktiv ? tile(t("Umsatzsteuer"), money(r.umsatzsteuer.summe, cur), Object.entries(r.umsatzsteuer.je_satz || {}).sort((a, b) => Number(a[0]) - Number(b[0]))
          .map(([p, v]) => `${num(Number(p))} %: ${money(v, cur, 2)}`).join(" · ") || t("keine im Zeitraum")) : ""}
        ${tile(t("Erlös"), money(r.netto, cur), `${cmpTxt("netto", (v) => money(v, cur))} ${delta(dp.netto)}${endTxt("netto", (v) => money(v, cur))}`)}
        ${tile(t("Kosten"), money(r.kosten, cur), `${pct(r.kostenquote_prozent)} ${delta(dpp.kostenquote_prozent, "pp", true)}`)}
        ${tile(t("Auslastung"), pct(r.auslastung_prozent, 0), `${r.naechte} ${t("Nächte")} · ${r.gesperrt_naechte} ${t("Gesperrt")}${r.gesperrt_reinigung_naechte ? ` (${t("davon")} ${r.gesperrt_reinigung_naechte} ${t("wegen Reinigung")})` : ""} ${delta(dpp.auslastung_prozent, "pp")}${endTxt("auslastung_prozent", (v) => pct(v, 0), true)}`)}
        ${tile(t("Erlös/Nacht"), money(r.netto_pro_nacht, cur), `${t(r.umsatzsteuer?.aktiv && r.umsatzsteuer.ansicht === "ohne" ? "Umsatz ohne USt/Nacht" : "Umsatz/Nacht")} ${money(r.brutto_pro_nacht, cur)} ${delta(dp.netto_pro_nacht)}${endTxt("netto_pro_nacht", (v) => money(v, cur))}`)}
        ${tile(t("Buchungen"), num(r.buchungen), `${r.stornos} ${t("Stornos")} (${pct(r.stornoquote_prozent, 0)}) ${delta(dp.buchungen)}${endTxt("buchungen", (v) => num(v))}`)}
        ${tile(t("Ø Aufenthalt"), `${num(r.aufenthalt_schnitt, 1)} N`, `${cmpTxt("aufenthalt_schnitt", (v) => num(v, 1))} ${delta(dp.aufenthalt_schnitt)}`)}
        ${tile(t("Ø Vorlauf"), `${num(r.vorlauf_schnitt)} ${t("Tage")}`, `Median ${num(r.vorlauf_median)} · ${cmpTxt("vorlauf_schnitt", (v) => num(v))}`)}
        ${tile(t("Ø Personen"), num(r.personen_schnitt, 1), `${r.hunde} × 🐕 · ${money(r.preis_pro_buchung, cur)} je Buchung`)}
        ${tile(t("Direktanteil"), pct(r.direktanteil_prozent, 0), delta(dpp.direktanteil_prozent, "pp"))}
        ${r.prognose ? tile(t("Prognose Jahr"), money(r.prognose.prognose, cur), `${t("Erlös")} ${money(r.prognose.prognose_netto, cur)}`) : ""}
        ${this.extraTiles(apt, r)}
      </div>
      <h3>${t("Diagramm")}</h3>
      <div class="row"><div class="seg">${Object.keys(METRIC_LABEL).map((k) => `<button data-metric="${k}" aria-pressed="${m === k}">${t(METRIC_LABEL[k])}</button>`).join("")}</div>
        ${line ? `<span class="sub">┄ ${esc(line.label)}</span>` : ""}</div>
      <div class="split"><div>${barChart({ labels: reihe.labels, stacks, line, fmt, unit: reihe.einheit, daily: reihe.einheit === "tag", extra, starts: reihe.starts })}
          ${legendHtml.replace("</div>", (line ? `<span><i class="ln"></i><em>${esc(line.label)} ${fmt((line.values || []).reduce((x, y) => x + (y || 0), 0))}</em></span>` : "")
            + extra.map((e) => `<span><i class="ln" style="opacity:${e.op};border-top-style:${e.dash === "2 3" ? "dotted" : "dashed"}"></i><em>${esc(e.label)} ${fmt(e.values.reduce((x, y) => x + (y || 0), 0))}</em></span>`).join("") + "</div>")}
          <div class="tip" data-k="tip"></div></div>
        ${m === "kosten"
          // Provisionen: Verteilung der Kosten je Portal, in der Mitte die Kostenquote gesamt
          ? `<div class="share">${donut(chans.filter(([, v]) => v.kosten > 0).map(([n, v]) => ({ name: chn(n), value: v.kosten, color: colors[n] || colorOf(apt, n) })), pct(r.kostenquote_prozent, 1))}
              <span class="sub">${t("Kostenquote")} · ${money(r.kosten, cur)}</span></div>`
          : `<div class="share">${donut(chans.map(([n, v]) => ({ name: chn(n), value: m === "naechte" ? v.naechte : v[m], color: colors[n] || colorOf(apt, n) })).filter((p) => p.value > 0), pct(r.direktanteil_prozent, 0))}
              <span class="sub">${t("Direktanteil")}</span></div>`}</div>
      ${this.multiTable(apt, r)}
      ${per.length > 1 ? `<h3>${t("Wohnungen im Vergleich")}</h3>
      <div class="scroll"><table><thead><tr><th>${t("Wohnung")}</th><th class="n">${t("Umsatz")}</th><th class="n">${t("Anteil")}</th><th class="n">Δ</th>
        <th class="n">${t("Erlös")}</th><th class="n">${t("Auslastung")}</th><th class="n">${t("Nächte")}</th><th class="n">${t("Erlös/Nacht")}</th>
        <th class="n">${t("Buchungen")}</th><th class="n">${t("Direktanteil")}</th></tr></thead><tbody>
        ${per.map(({ w, x }) => `<tr><td>${codeTag(w.kuerzel)} ${esc(w.name)}</td><td class="n">${money(x.brutto, cur)}</td>
          <td class="n">${pct(r.brutto ? (x.brutto / r.brutto) * 100 : null, 0)}</td><td class="n">${delta(x.veraenderung_prozent?.brutto)}</td>
          <td class="n">${money(x.netto, cur)}</td><td class="n">${pct(x.auslastung_prozent, 0)} ${delta(x.veraenderung_punkte?.auslastung_prozent, "pp")}</td>
          <td class="n">${x.naechte}</td><td class="n">${money(x.netto_pro_nacht, cur)}</td><td class="n">${x.buchungen}</td>
          <td class="n">${pct(x.direktanteil_prozent, 0)}</td></tr>`).join("")}</tbody></table></div>` : ""}
      ${ins.length ? `<h3>${t("Erkenntnisse")}</h3><ul class="ins">${ins.map((i) => `<li>${i}</li>`).join("")}</ul>` : ""}
      <h3>${t("Kanaltabelle")}</h3>
      <div class="scroll"><table><thead><tr><th>${t("Kanal")}</th><th class="n">${t("Umsatz")}</th><th class="n">${t("Anteil")}</th><th class="n">Δ</th>
        <th class="n">${t("Erlös")}</th><th class="n">${t("Provision & Gebühren")}</th><th class="n">${t("Kostenquote")}</th><th class="n">${t("Nächte")}</th><th class="n">${t("Erlös/Nacht")}</th>
        <th class="n">${t("Buchungen")}</th><th class="n">${t("Stornoquote")}</th><th class="n">${t("Ø Aufenthalt")}</th><th class="n">${t("Ø Vorlauf")}</th><th class="n">${t("Ø Personen")}</th></tr></thead>
        <tbody>${table || `<tr><td colspan="14" class="empty">${t("Keine Daten")}</td></tr>`}</tbody>
        <tfoot><tr><td>${t("Summe")}</td><td class="n">${money(r.brutto, cur)}</td><td class="n">100 %</td><td class="n">${delta(dp.brutto)}</td>
          <td class="n">${money(r.netto, cur)}</td><td class="n">${money(r.kosten, cur)} ${delta(dp.kosten, "%", true)}</td><td class="n">${pct(r.kostenquote_prozent)}</td><td class="n">${r.naechte}</td>
          <td class="n">${money(r.netto_pro_nacht, cur)}</td><td class="n">${r.buchungen}</td><td class="n">${pct(r.stornoquote_prozent, 0)}</td>
          <td class="n">${num(r.aufenthalt_schnitt, 1)}</td><td class="n">${num(r.vorlauf_schnitt)}</td><td class="n">${num(r.personen_schnitt, 1)}</td></tr></tfoot></table></div>
      ${this.lexStats(d.lex, cur)}
      ${gloss(["PP", "Δ", "Ø", "N"])}`;
  }
  bind(root) {
    // Filterleiste wie Statistik (v1.18.0b8)
    bindFilterBar(this, root);
    root.querySelectorAll("[data-bid]").forEach((el) => el.addEventListener("click", () => this.openBooking(Number(el.dataset.bid)))); // v1.22.0b3
    root.querySelector('[data-act="jb"]')?.addEventListener("click", (e) => this.annualReport(Number(e.currentTarget.dataset.year), e.currentTarget));
    root.querySelector('[data-k="ccount"]')?.addEventListener("change", (e) => this.setState({ compareCount: Number(e.target.value) }, true));
    root.querySelectorAll("[data-metric]").forEach((el) => el.addEventListener("click", () => this.setState({ metric: el.dataset.metric })));
    const tip = root.querySelector('[data-k="tip"]');
    root.querySelectorAll("rect.hit").forEach((el) => {
      const show = () => { if (tip) tip.textContent = el.dataset.tip; };
      el.addEventListener("mouseenter", show);
      el.addEventListener("click", show);
    });
  }
}

// ===========================================================================
// Buchungsdetail (Overlay, von allen Karten geöffnet)
// ===========================================================================
// v1.16.0: Antwortstatus + KI-Vorschlag – gemeinsam für Posteingang und Buchungsdialog
const REPLY_CSS = `
  .pending { display: inline-block; margin-top: 2px; padding: 1px 8px; border-radius: 999px; font-size: .75rem; font-weight: 600;
    background: var(--sm-bad); color: var(--sm-on-bad); }
  .done { display: inline-block; padding: 1px 8px; border-radius: 999px; font-size: .75rem; font-weight: 600;
    background: color-mix(in srgb, var(--sm-good) 18%, transparent); color: var(--sm-good); }
  .noreply { display: flex; gap: 8px; align-items: center; margin: 4px 0 8px; flex-wrap: wrap; }
  .btn[disabled].locked { opacity: .45; cursor: not-allowed; }
  .sugbox { margin-top: 8px; padding: 8px 12px; border-radius: 10px; font-size: .85rem;
    background: color-mix(in srgb, var(--sm-accent) 10%, transparent); border-left: 4px solid var(--sm-accent); }
  .sugbox.urgent { border-left-color: var(--sm-bad); background: color-mix(in srgb, var(--sm-bad) 12%, transparent); }
`;
// Antwortstatus aus dem frischen Verlauf: offen nur, wenn die neueste sichtbare Nachricht VOM Gast ist (typ 1)
// und nicht als „keine Antwort nötig“ markiert wurde (erledigt_id = abgehakte Gastnachricht, v1.14.0)
function threadStatus(d, prev = {}) {
  const last = newestFirst((d?.nachrichten || []).filter((m) => !m.intern))[0];
  const guest = !!last && Number(last.typ) === 1;
  const doneId = prev?.erledigt_id;
  const dismissed = guest && doneId != null && Number(last.id) <= Number(doneId);
  return { ...prev, offen: guest && !dismissed, ohne_antwort: dismissed, letzte_zeit: last?.zeit };
}
// Statuszeile über dem Verlauf (data-noreply / data-undo tragen die Buchungs-ID)
const noReplyHtml = (st, id) => st?.offen ? `<div class="noreply"><span class="pending">💬 ${t("Antwort offen")}</span>
    <button class="btn flat" data-noreply="${id}">✓ ${t("Keine Antwort nötig")}</button></div>`
  : st?.ohne_antwort ? `<div class="noreply"><span class="done">✓ ${t("Ohne Antwort erledigt")}</span>
    <button class="btn flat" data-undo="${id}">↶ ${t("Rückgängig")}</button></div>` : "";
// Hinweisbox zum KI-Vorschlag (Absicht, Hinweise, Wissenslücke, offene Stellen)
const sugHtml = (sug) => sug ? `<div class="sugbox ${sug.dringend ? "urgent" : ""}"><b>✨ ${sug.dringend ? `${t("DRINGEND")} · ` : ""}${esc(t(INTENT_LABEL[sug.absicht] || sug.absicht))}</b>
    ${sug.zusammenfassung ? ` · ${esc(sug.zusammenfassung)}` : ""}
    ${sug.hinweis ? `<div>ℹ️ ${esc(sug.hinweis)}</div>` : ""}
    ${sug.wissensluecke ? `<div>❓ Wissenslücke: ${esc(sug.wissensluecke)}</div>` : ""}
    ${sug.offen ? `<div>✏️ Bitte die Stellen [OFFEN: …] ergänzen.</div>` : ""}</div>` : "";
// Anlass-Auswahl + ✨-Knopf. KI gesperrt → ausgegraut mit Tooltip (eigentliche Sperre liegt im Backend)
const aiCtlHtml = (ai, allowed, reason, thinking) => {
  if (!ai) return "";
  const lock = !allowed;
  const tip = esc(reason || t("KI in den Integrationsoptionen deaktiviert"));
  return `<select data-k="anlass" ${lock ? `disabled title="${tip}"` : ""}>${["antwort", "willkommen", "anreise", "abreise", "bewertung"].map((a) => `<option value="${a}">${esc(t(OCCASION_LABEL[a] || a))}</option>`).join("")}</select>
    <button class="btn flat ${lock ? "locked" : ""}" data-act="ai" ${thinking || lock ? "disabled" : ""} ${lock ? `title="${tip}"` : ""}>${lock ? `🔒 ${t("KI gesperrt")}` : thinking ? `⏳ ${t("KI denkt …")}` : `✨ ${t("Vorschlag")}`}</button>`;
};
const DIALOG_CSS = `
  /* v1.18.0: Umbuchen (+ BETA-Kennzeichnung, später entfernen) */
  .beta { display: inline-block; margin-left: 6px; padding: 1px 6px; border-radius: 999px; font-size: .7rem; font-weight: 700;
    letter-spacing: .06em; vertical-align: 2px; color: var(--sm-warn); border: 1px solid var(--sm-warn);
    background: color-mix(in srgb, var(--sm-warn) 12%, transparent); }
  .mvbox { margin-top: 10px; padding: 10px 12px; border: 1px dashed var(--sm-line); border-radius: var(--sm-rs); display: grid; gap: 8px; }
  .mvbox label { font-size: .84rem; color: var(--sm-muted); display: inline-flex; gap: 6px; align-items: center; }
  .mvres { display: grid; gap: 4px; font-size: .88rem; }
  .back { position: fixed; inset: 0; background: rgba(0,0,0,.5); z-index: 10000; font-family: ${FONT}; display: flex; justify-content: center; align-items: flex-start;
    overflow-y: auto; padding: 24px 8px; box-sizing: border-box; }
  .dlg { background: var(--sm-surf); color: var(--sm-ink); border-radius: 18px; width: min(780px, 100%); border: 1px solid var(--sm-line);
    padding: 22px 24px; box-sizing: border-box; box-shadow: 0 16px 48px rgba(0,0,0,.35); font-family: ${FONT}; }
  .dlg h2 { font-size: 1.4rem; letter-spacing: -.015em; }
  .top { display: flex; gap: 10px; align-items: flex-start; } .top h2 { flex: 1; }
  .x { background: none; border: none; font-size: 1.6rem; cursor: pointer; color: var(--sm-muted); line-height: 1; }
  .kv { display: grid; grid-template-columns: max-content 1fr; gap: 4px 16px; font-size: .9rem; }
  .kv dt { color: var(--sm-muted); } .kv dd { margin: 0; }
  .sec { display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 8px 24px; }
  .msgs { display: flex; flex-direction: column; gap: 8px; max-height: 360px; overflow-y: auto; padding: 4px; }
  .msg { max-width: 85%; padding: 9px 13px; border-radius: 14px; font-size: .9rem; white-space: pre-wrap; word-break: break-word;
    background: var(--sm-surf2); border: 1px solid var(--sm-line); align-self: flex-start; }
  .msg.out { align-self: flex-end; background: color-mix(in srgb, var(--sm-accent) 13%, transparent); }
  @media (pointer: coarse) { .x { min-width: 44px; min-height: 44px; margin: -8px -10px 0 0; } }
  .msg .h { font-size: .72rem; color: var(--sm-muted); margin-bottom: 2px; }
  .acts { display: flex; gap: 8px; flex-wrap: wrap; margin-top: 16px; padding-top: 12px; border-top: 1px solid var(--sm-line); }
  a { color: var(--sm-accent); }
`;
class SmoobuBookingDialog extends HTMLElement {
  static open(hass, id, target = {}) {
    document.querySelector("smoobu-booking-dialog")?.remove();
    const el = document.createElement("smoobu-booking-dialog");
    el.hass = hass;
    el.store = SmoobuStore.get(hass);
    el.target = target;
    el.rid = id;
    document.body.appendChild(el);
    return el;
  }
  // v1.16.0: Antwortstatus (st), KI-Vorschlag (sug), Assistent vorhanden/erlaubt, Entwurf bleibt beim Neuzeichnen erhalten
  constructor() { super(); this.attachShadow({ mode: "open" }); this.data = null; this.err = null;
    this.st = null; this.sug = null; this.ai = false; this.aiAllowed = false; this.aiReason = ""; this.thinking = false; this.draft = null;
    this.addrEdit = false; this.lexPick = null; this.priceEdit = false; } // v1.21.0b9, lexPick/priceEdit v1.22.0b1
  connectedCallback() {
    this._esc = (e) => e.key === "Escape" && this.remove();
    window.addEventListener("keydown", this._esc);
    this.render();
    this.load();
  }
  disconnectedCallback() { window.removeEventListener("keydown", this._esc); }
  async load() {
    try {
      const [info, d, ms, a] = await Promise.all([this.store.getInfo(),
        this.store.ws("smoobu/booking", { ...this.target, reservation_id: this.rid }, { cache: false }),
        // Antwortstatus + Assistent sind optional: schlägt einer fehl, bleibt der Dialog ohne diese Teile nutzbar
        this.store.ws("smoobu/message_status", { ...this.target, reservation_ids: [this.rid] }, { cache: false }).catch(() => null),
        this.store.ws("smoobu/assistant/state", this.target, { cache: false }).catch(() => null)]);
      // v1.20.0 (BETA): Rechnungs-/Zahlungsstand aus Lexware + Bedeutung „bezahlt“ (nur mit Recht „Finanzen“)
      this.lex = await this.store.ws("smoobu/lexware/status", { ...this.target, reservation_id: this.rid }, { cache: false }).catch(() => null);
      // v1.22.0b1 (BETA, #5): Foto-Dokumentation (Meldungen, Reinigungsfotos) und Vermerke früherer Aufenthalte
      this.foto = await this.store.ws("smoobu/fotos/get", { ...this.target, reservation_id: this.rid }, { cache: false }).catch(() => null);
      if (this.foto) {
        const eid = (this.store.info?.wohnungen || []).find((w) => w.apartment_id === this.data?.buchung?.wohnung_id)?.entry_id || this.target.entry_id;
        this.foto._eid = eid;
        for (const m of this.foto.meldungen || []) m._urls = await photoUrls(this.hass, eid, m.fotos);
        this.foto._docs = await Promise.all(Object.values(this.foto.reinigung_docs || {}).map(async (d) =>
          ({ zeit: d.zeit, urls: await photoUrls(this.hass, eid, Object.values(d.fotos || {}).flat()) })));
      }
      // v1.19.0: Türcode dieser Buchung (nur mit Recht „Gästedaten“, sonst ohne)
      this.door = await this.store.ws("smoobu/doorcode/get", { ...this.target, reservation_id: this.rid }, { cache: false }).catch(() => null);
      // v1.21.0b11 (BETA): Stammgast-Vorlieben (Recht „Gästedaten“, sonst ohne)
      this.gp = await this.store.ws("smoobu/guestprefs/get", { ...this.target, reservation_id: this.rid }, { cache: false }).catch(() => null);
      this.gpOn = !!this.gp?.einwilligung;
      // v1.21.0b12 (BETA): Link der Gästemappe (Recht „Gästedaten“)
      this.guide = await this.store.ws("smoobu/guide/get", { ...this.target, reservation_id: this.rid }, { cache: false }).catch(() => null);
      // v1.21.0b22: Fotos vom Gast – nur angemeldet; für <img> signierte Pfade
      if (this.guide?.fotos?.length) {
        this.guide.fotosSigned = await Promise.all(this.guide.fotos.map((p) => this.hass.callWS({ type: "auth/sign_path", path: p, expires: 3600 })
          .then((r) => r.path).catch(() => null)));
      }
      // v1.19.0: Reinigung dieser Buchung (Dauer buchbar) – nur mit Recht „Reinigung“, sonst einfach ohne
      // v1.19.1: nur diese Buchung und ohne Zeitfenster – auch vergangene Aufenthalte (Reinigung nachtragen)
      this.clean = await this.store.ws("smoobu/cleaning/get", { ...this.target, reservation_id: this.rid }, { cache: false })
        .then((r) => ({ ...r, item: r.reinigungen.find((x) => x.buchung_id === this.rid) || null })).catch(() => null);
      this.apt = info.wohnungen.find((w) => w.apartment_id === (d.buchung?.wohnung_id ?? this.target.apartment_id)) || info.wohnungen[0];
      this.data = d;
      // Status aus dem frischen Verlauf ableiten (erledigt_id kommt aus message_status)
      this.st = threadStatus(d, ms?.status?.[String(this.rid)] || {});
      this.ai = !!a; this.aiAllowed = !!a?.ki_erlaubt; this.aiReason = a?.ki_sperre || "";
      // Offenen automatischen Vorschlag übernehmen – nur wenn noch nichts getippt wurde
      if (!this.sug) this.sug = a?.vorschlaege?.find((v) => v.buchung_id === this.rid && v.status === "offen") || null;
      if (this.draft === null) this.draft = this.sug?.antwort || "";
    } catch (e) { this.err = e.message || String(e); }
    this.render();
  }
  render() {
    const d = this.data;
    let inner;
    if (this.err) inner = `<div class="err">${t("Fehler")}: ${esc(this.err)}</div>`;
    else if (!d) inner = `<div class="empty">${t("Laden …")}</div>`;
    else inner = this.content(d);
    DARK = Theme.dark(this.hass);
    const vars = `:host { ${CSS_VARS(PAL[DARK ? "dark" : "light"])} --sm-scheme: ${DARK ? "dark" : "light"}; }`;
    const multi = (this.store.info?.wohnungen || []).length > 1;
    const code = multi && d?.buchung ? codeTag(aptCode(this.store.info, d.buchung.wohnung_id)) : "";
    this.shadowRoot.innerHTML = `<style>${vars}${BASE_CSS}${DIALOG_CSS}${REPLY_CSS}</style><div class="back"><div class="dlg" role="dialog" aria-modal="true" aria-label="${t("Buchung")}">
      <div class="top"><h2>${d?.buchung ? (d.buchung.blockiert ? `🔒 ${t("Sperrzeit")}${d.buchung.sperre_titel ? `: ${esc(d.buchung.sperre_titel)}${beta("sperre_titel")}` : ""}` : esc(d.buchung.gast)) + (d.buchung.hund ? " 🐕" : "") + code : t("Details")}</h2>
      <button class="x" data-act="close" aria-label="close">×</button></div>${inner}</div></div>`;
    this.bind();
  }
  // v1.19.0: Türcode – Code, Gültigkeit, Status; Kopieren und Neu erzeugen (Recht „Kalender ändern“)
  guideHtml() {
    const g = this.guide;
    if (!g?.aktiv) return "";
    const body = !g.externe_url ? `<div class="sub">${t("Keine externe URL in Home Assistant eingestellt (Einstellungen → System → Netzwerk) – ohne sie kann der Gast die Mappe nicht öffnen.")}</div>`
      : !g.link_moeglich ? "" : `<div class="row" style="align-items:center;gap:8px;flex-wrap:wrap">${this.guideLink
          ? `<a href="${esc(this.guideLink)}" target="_blank" rel="noopener">${t("Gästemappe öffnen")} ↗</a>
          <button class="lnk" data-copy="${esc(this.guideLink)}">📋 ${t("Link kopieren")}</button>`
          : `<button class="btn flat" data-act="glink">🔗 ${t("Neuen Link erzeugen")}</button>`}</div>
        <div class="sub">${t(this.guideLink ? "Der Link wird nur jetzt angezeigt – bei Bedarf einen neuen erzeugen." : "Bereits verschickte Links bleiben gültig.")}</div>
        <div class="sub">${g.gesendet ? `✓ ${t("an den Gast gesendet")} ${fdate(g.gesendet)}` : g.senden_ab ? `${t("Wird automatisch gesendet ab")} ${fdate(g.senden_ab)}` : t("Nicht automatisch gesendet – Platzhalter {{ gaestemappe }} in Antworten nutzen.")}
          · ${t("gültig")} ${fdate(g.gueltig_ab)} – ${fdate(g.gueltig_bis)}</div>`;
    const fb = (g.rueckmeldungen || []).slice().reverse().map((x) => `<li>${x.art === "negativ" ? "⚠️" : x.art === "positiv" ? "💚" : "💬"} ${esc(t(x.text))} <span class="muted">${fdate(x.zeit)} ${String(x.zeit).slice(11, 16)}</span></li>`).join("");
    const req = Object.entries(g.anfragen || {}).map(([k, v]) => `<li>🛎️ ${t(k === "spaet" ? "Späterer Check-out angefragt" : k === "neu" ? "Neuer Aufenthalt angefragt" : "Verlängerung angefragt")}${v.naechte ? ` (${v.naechte} ${t(v.naechte === 1 ? "Nacht" : "Nächte")})` : ""}${v.von ? ` (${fdate(v.von)} – ${fdate(v.bis)})` : ""} <span class="muted">${fdate(v.zeit)}</span></li>`).join("")
      + (g.extras || []).map((x) => `<li>🛎️ ${esc(x.name)}${x.kommentar ? ` – „${esc(x.kommentar)}“` : ""} <span class="muted">${fdate(x.zeit)}</span></li>`).join("");
    const pics = (g.fotosSigned || []).filter(Boolean).map((p) => `<a href="${esc(p)}" target="_blank" rel="noopener"><img src="${esc(p)}" alt="" style="width:96px;height:96px;object-fit:cover;border-radius:10px"></a>`).join("");
    const extra = `${g.abgereist ? `<div class="sub">👋 ${t("Gast hat sich abgemeldet")}: ${fdate(g.abgereist)} ${String(g.abgereist).slice(11, 16)}</div>` : ""}
      ${fb || req ? `<ul class="sub" style="margin:6px 0;padding-left:18px">${req}${fb}</ul>` : ""}
      ${pics ? `<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px">${pics}</div>` : ""}`;
    return `<div><h3>📖 ${t("Gästemappe")}${beta("gaestemappe")}</h3>${body}${extra}</div>`;
  }
  doorHtml() {
    // v1.19.0b12 (Review): eigener Abschnitt „Zugang“ statt Zeile unter „Aufenthalt“
    const x = this.door;
    if (!x?.aktiv || !x.stand) return "";
    const c = x.stand; // ohne den Code selbst (HACS-Review)
    // v1.20.0: statischer Modus, aber für den Anreisetag kein Code eingetragen
    if (c.status === "fehlt") return `<div><h3>🔑 ${t("Zugang")}</h3><div class="row" style="align-items:center;gap:8px">
        <span class="badge bad">${t("Kein Türcode")}</span><span class="sub">${t("Für den Anreisetag gilt kein statischer Code – nächsten Code in den Einstellungen eintragen.")}</span></div></div>`;
    const st = { geplant: ["", "geplant"], gesetzt: ["good", "im Schloss"], aktiv: ["good", "aktiv"], abgelaufen: ["", "abgelaufen"],
      geloescht: ["bad", "gelöscht"], fehler: ["bad", "Fehler"] }[c.status] || ["", c.status];
    const f = (v) => `${fdate(v)} ${String(v).slice(11, 16)}`;
    return `<div><h3>🔑 ${t("Zugang")}</h3>
      <div class="row" style="align-items:center;flex-wrap:wrap;gap:8px">
        <span class="badge ${st[0]}" title="${esc(c.fehler || "")}">${t(st[1])}${c.slot ? ` · ${t("Platz")} ${c.slot}` : ""}</span>
        ${x.statisch ? `<span class="badge" title="${esc(t("Fester Code der Wohnung, änderbar in den Einstellungen"))}">${t("statisch")}</span>` : ""}</div>
      <div class="sub" style="margin:6px 0">${t("Gültig")} ${f(c.von)} – ${f(c.bis)}</div>
      <div class="sub">${t(x.in_notiz ? "Der Code steht in der Notiz dieser Buchung in Smoobu. An den Gast: Platzhalter {{ turcode }}." : "Der Code wird hier nicht angezeigt. An den Gast: Platzhalter {{ turcode }}.")}</div>
      ${!x.statisch ? `<div class="row"><button class="btn flat" data-act="drenew">${t("Neu erzeugen")}</button></div>` : ""}</div>`;
  }
  // v1.19.0: Reinigung nach diesem Aufenthalt – Person, Status und gebuchte Dauer (Standard laut Einstellungen).
  // Korrektur 21.11.2026 (Wunsch Betreiber): hier dieselben Aktionen wie auf dem Reinigungsboard –
  // zuweisen (Recht „Reinigung zuweisen“), übernehmen/abgeben, erledigt/wieder offen und Dauer (Recht „Reinigung“).
  cleanHtml() {
    // v1.19.0b12 (Review): eigener Abschnitt „Reinigung“, Bedienung wie auf dem Board (Dauer speichert beim Ändern)
    const c = this.clean, x = c?.item;
    if (!x) return "";
    const me = c.ich, done = x.status === "erledigt";
    // v1.19.1: vergangene, nicht erledigte Reinigung → nachtragen (wer hat gereinigt, Dauer, ein Klick).
    // Nur mit „Reinigung zuweisen“; ohne Push an die Person, Abhak-Zeitpunkt bleibt leer.
    if (!done && c.darf_zuweisen && c.heute && (x.tag || x.datum) < c.heute) {
      const users = c.benutzer || [];
      return `<div><h3>🧹 ${t("Reinigung")}</h3>
        <div class="sub" style="margin-bottom:8px">${fdowLong(x.datum)} ${t("ab")} ${uhr(x.check_out)} · ${t("vergangen, nicht erfasst")}${beta("reinigung_nachtragen")}</div>
        <div class="row" style="align-items:center;flex-wrap:wrap;gap:8px">
          <select data-k="cnach" title="${t("Wer hat gereinigt?")}"><option value="">${t("Wer hat gereinigt?")}</option>${users.map((u) =>
            `<option value="${esc(u.id)}" ${x.zugewiesen === u.id ? "selected" : ""}>${esc(u.name)}</option>`).join("")}
            <option value="unbekannt">${t("Unbekannt")}</option></select>
          <label class="dur" title="${t("Reinigungszeit (leer = Standard)")}"><input type="number" data-k="cnmin" min="1" max="600" step="5"
            value="${x.minuten ?? ""}" placeholder="${x.standard_minuten_person || c.standard_minuten || 60}" style="width:72px"> min</label>
          <button class="btn" data-act="cnach">✓ ${t("Nachtragen")}</button></div></div>`;
    }
    const mine = !x.zugewiesen || x.zugewiesen === me;
    const edit = c.darf_zuweisen || (c.darf_uebernehmen && mine);
    const users = c.benutzer || [];
    const who = c.darf_zuweisen && !done
      ? `<select data-k="cassign" title="${t("Zuweisen")}"><option value="">${t("– niemand –")}</option>${users.map((u) =>
        `<option value="${esc(u.id)}" ${x.zugewiesen === u.id ? "selected" : ""}>${esc(u.name)}${u.handy ? "" : " ⚠"}</option>`).join("")}</select>`
      : `<span class="badge ${x.zugewiesen === me ? "good" : x.zugewiesen ? "" : "warn"}">👤 ${x.zugewiesen ? esc(x.zugewiesen === me ? t("Du") : x.zugewiesen_name || "?") : t("nicht zugewiesen")}</span>`;
    const acts = [];
    if (!done && c.darf_uebernehmen && !x.zugewiesen) acts.push(`<button class="btn flat" data-act="cl-uebernehmen">${t("Übernehmen")}</button>`);
    if (!done && x.zugewiesen === me) acts.push(`<button class="btn flat" data-act="cl-abgeben">${t("Abgeben")}</button>`);
    if (edit) acts.push(done ? `<button class="btn flat" data-act="cl-offen">↺ ${t("Wieder offen")}</button>`
      : `<button class="btn" data-act="cl-erledigt">✓ ${t("Erledigt")}</button>`);
    const dur = edit ? `<label class="dur" title="${t("Reinigungszeit (leer = Standard)")}"><input type="number" data-k="cmin" min="1" max="600" step="5"
        value="${x.minuten ?? ""}" placeholder="${x.standard_minuten_person || c.standard_minuten || 60}" style="width:72px"> min</label>`
      : `<span class="sub">${num(x.minuten || x.standard_minuten_person || c.standard_minuten || 60)} min</span>`;
    // v1.20.0: Reinigungstag planen (Recht „Reinigung zuweisen“), Sperre in Smoobu anzeigen
    const plan = !done && c.darf_zuweisen ? `<label class="dur" title="${t("Reinigungstag (bis zur nächsten Anreise; später = Nächte dazwischen in Smoobu sperren)")}">📅
        <input type="date" data-k="cplan" min="${esc(x.planbar_von)}" max="${esc(x.planbar_bis)}" value="${esc(x.tag || x.datum)}">${beta("reinigung_planen")}</label>` : "";
    const lock = x.gesperrt_bis ? `<div class="sub">🔒 ${t("In Smoobu gesperrt bis einschließlich")} ${fdowLong(iso(addDays(D(x.gesperrt_bis), -1)))}</div>` : "";
    const when = x.tag && x.tag !== x.datum ? `${t("Reinigungstag")} ${fdowLong(x.tag)} · ${t("Abreise am")} ${fdowLong(x.datum)}` : `${fdowLong(x.datum)} ${t("ab")} ${uhr(x.check_out)}`;
    return `<div><h3>🧹 ${t("Reinigung")}</h3>
      <div class="sub" style="margin-bottom:8px">${when}${done ? (x.nachgetragen
        // v1.19.1: nachgetragene Reinigung – wer gereinigt hat + wann nachgetragen
        ? ` · ✓ ${t("gereinigt von")} ${esc(x.gereinigt_name || "?")} · ${t("nachgetragen")} ${fdate(x.nachgetragen)}`
        : ` · ✓ ${t("erledigt von")} ${esc(x.erledigt_von || "?")}${x.erledigt_um ? `, ${fdate(x.erledigt_um)} ${String(x.erledigt_um).slice(11, 16)}` : ""}`) : ""}</div>
      ${lock}<div class="row" style="align-items:center;flex-wrap:wrap;gap:8px">${who}${plan}${dur}${acts.join("")}</div></div>`;
  }
  // Reinigung aus den Buchungsdetails ändern (gleiche Websocket-Aktion wie das Reinigungsboard)
  async cleanSet(aktion, extra = {}) {
    const x = this.clean?.item;
    if (!x) return;
    try {
      await this.store.ws("smoobu/cleaning/set", { entry_id: x.entry_id, key: x.key, aktion, ...extra }, { cache: false });
      toast(aktion === "erledigt" ? `✓ ${t("Erledigt")}` : aktion === "nachtragen" ? `✓ ${t("Reinigung nachgetragen")}` : aktion === "zuweisen" ? t("Zugewiesen")
        : aktion === "dauer" ? t("Reinigungszeit gespeichert") : aktion === "planen" ? t("Reinigungstag gespeichert") : t("Gespeichert"));
      this.load();
    } catch (e) { toast(`${t("Fehler")}: ${t(e?.message || String(e))}`); }
  }
  content(d) {
    const b = d.buchung || {};
    const raw = d.smoobu || {};
    const cur = this.apt?.currency || "EUR";
    const color = colorOf(this.apt, b.kanal, b.blockiert);
    // v1.21.0b9 (BETA): Anschrift nur bei Direktbuchungen änderbar (Portale überschreiben sie)
    // v1.22.0b1 (#26): Anschrift aus dem Smoobu-Gast bzw. in HA eingetragen – bei allen Buchungen (für die Rechnung)
    const A = d.adresse || null, av = A?.adresse || {};
    const addrBtn = !b.blockiert && A && can("gaeste", b.wohnung_id) && can("belegung", b.wohnung_id) && !this.addrEdit
      ? ` <button class="lnk" data-act="addr" title="${t("Adresse bearbeiten")}">✎</button>${beta("adresse")}` : "";
    const addrTxt = [av.strasse, [av.plz, av.ort].filter(Boolean).join(" "), av.land].filter(Boolean).join(", ");
    // v1.22.0b1 (#28): Preis einer Direktbuchung ändern
    const priceBtn = !b.blockiert && !b.storniert && b.gruppe === "Direkt" && can("belegung", b.wohnung_id) && can("finanzen", b.wohnung_id) && !this.priceEdit
      ? ` <button class="lnk" data-act="price" title="${t("Preis ändern")}">✎</button>${beta("preis_aendern")}` : "";
    const addrSrc = A?.quelle === "eigene" ? ` <span class="sub">· ${t("in Home Assistant eingetragen")}</span>` : A?.quelle === "smoobu" ? ` <span class="sub">· ${t("aus Smoobu")}</span>` : "";
    const kv = (rows) => `<dl class="kv">${rows.filter(Boolean).map(([k, v]) => `<dt>${t(k)}</dt><dd>${v}</dd>`).join("")}</dl>`;
    const positions = (b.positionen || []).filter((p) => Number(p.betrag) !== 0 || p.typ === "basePrice").map((p) => `<div class="row"><span class="grow">${esc(priceName(p))}</span><span>${money(p.betrag, cur, 2)}</span></div>`).join("");
    const msgs = newestFirst(d.nachrichten).map((m) => `<div class="msg ${Number(m.typ) === 2 ? "out" : ""}"><div class="h">${dirLabel(m)}${m.zeit ? " · " + esc(fdate(m.zeit, DT_FMT)) : ""}${m.betreff ? " · " + esc(m.betreff) : ""}</div>${msgHtml(m.text)}</div>`).join("");
    const canCancel = !b.blockiert && b.gruppe === "Direkt" && !b.storniert && b.status !== "vergangen";
    return `
      <div class="row" style="margin-bottom:12px"><span class="badge"><span class="dot" style="background:${color}"></span> ${esc(chn(b.kanal))}</span>
        <span class="badge"><ha-icon icon="${STATUS_ICON[b.status] || "mdi:help"}"></ha-icon> ${t(b.status || "")}</span>
        ${b.referenz ? `<span class="badge">#${esc(b.referenz)}</span>` : ""}<span class="badge">ID ${esc(b.id)}</span>
        ${b.offen > 0 ? `<span class="badge bad">${t("Offen")} ${money(b.offen, cur, 2)}</span>` : b.blockiert ? ""
          // v1.17.0 (Portal): ohne Markierung neutral „Bezahlt über <Kanal>“ – Geld ist beim Portal, aber noch nicht
          // als erhalten markiert (kein Rot: nichts überfällig; kein Grün: der Betreiber hat es noch nicht abgehakt)
          : portalPay(b) && !b.bezahlt ? `<span class="badge">${t("Bezahlt über")} ${esc(chn(b.kanal))}</span>`
          : `<span class="badge good">✓ ${t("bezahlt")}</span>`}</div>
      ${d.fehler ? `<div class="err">${esc(d.fehler)}</div>` : ""}
      <div class="sec">
        <div><h3>${t("Aufenthalt")}</h3>${kv([
          ["Anreise", `${fdow(b.anreise)}${b.check_in ? " · " + esc(b.check_in) : ""}`],
          ["Abreise", `${fdow(b.abreise)}${b.check_out ? " · " + esc(b.check_out) : ""}`],
          ["Nächte", b.naechte],
          !b.blockiert && ["Gäste", `${b.erwachsene} + ${b.kinder} (${b.personen})`],
          b.hund_hinweis && ["Hund", esc(b.hund_hinweis)],
          b.vorlauf_tage !== null && b.vorlauf_tage !== undefined && ["Vorlauf", `${b.vorlauf_tage} ${t("Tage")}`],
          b.erstellt && ["Erstellt", fdate(b.erstellt)],
        ])}
        ${!b.blockiert ? `<div class="row" style="margin-top:8px">
          <label>${t("Ankunftszeit")} <input type="time" data-k="ci" value="${esc((b.check_in || "").slice(0, 5))}"></label>
          <label>${t("Abreisezeit")} <input type="time" data-k="co" value="${esc((b.check_out || "").slice(0, 5))}"></label>
          <button class="btn flat" data-act="times">${t("Speichern")}</button></div>
          ${!b.check_in || !b.check_out ? `<div class="sub">${t("Leer = Standard")}: ${t("Ankunft")} ${esc(uhr(this.apt?.check_in || "16:00"))}, ${t("Abreise")} ${esc(uhr(this.apt?.check_out || "11:00"))}</div>` : ""}` : ""}${this.moveHtml(b)}</div>
        ${!b.blockiert ? `<div><h3>${t("Gast")}</h3>${kv([
          ["Gast", esc(b.gast)],
          // v1.18.0: frühere Aufenthalte; Klick öffnet die letzte Buchung (ggf. andere Wohnung des Kontos)
          b.besuche_vorher > 0 && !b.storniert && ["Stammgast", `${b.besuche_vorher}× ${t("bei uns")} · ${t("zuletzt")}
            <button class="lnk" data-prev="${esc(b.zuletzt_id)}" data-prev-apt="${esc(b.zuletzt_wohnung_id ?? "")}" title="${esc(t("Buchung öffnen"))}">${visitRange(b)}</button>`],
          b.besuche_vorher === 0 && !b.storniert && ["Stammgast", `<span class="muted">${t("Nein – erster Aufenthalt")}</span>`],
          b.email && ["E-Mail", `<a href="mailto:${esc(b.email)}">${esc(b.email)}</a>`],
          b.telefon && ["Telefon", `<a href="tel:${esc(b.telefon)}">${esc(b.telefon)}</a>`],
          b.sprache && ["Sprache", esc(b.sprache)],
          A && ["Adresse", `${addrTxt ? esc(addrTxt) : `<span class="muted">${t("fehlt")}</span>`}${addrSrc}${addrBtn}`],
        ])}${this.addrEdit ? this.addrForm(A) : ""}${(this.foto?.gast_vermerke || []).length ? `<div class="err" style="margin-top:8px">⚠️ ${t("Vermerk aus früherem Aufenthalt")}${beta("fotodoku")}:
          ${this.foto.gast_vermerke.slice(0, 3).map((v) => `<div>${fdate(v.datum)} · ${esc(t(this.foto.kategorien?.[v.kategorie] || v.kategorie))}: ${esc(v.text || "")}</div>`).join("")}</div>` : ""}${!b.blockiert && !b.storniert ? this.prefsHtml() : ""}</div>${this.doorHtml()}${this.guideHtml()}${this.cleanHtml()}${this.fotoHtml()}
        <div><h3>${t("Preis")}</h3>${positions}${kv([
          ["Umsatz", `<b>${money(b.brutto, cur, 2)}</b>${b.naechte ? ` · ${money(b.brutto_pro_nacht, cur, 2)}/${t("Nacht")}` : ""}${priceBtn}`],
          ["Provision", `${money(b.provision, cur, 2)}${b.provision_quelle === "konfiguration" ? " (geschätzt)" : ""}`],
          b.zahlungsgebuehr && ["Zahlungsgebühr", money(b.zahlungsgebuehr, cur, 2)],
          ["Erlös", `<b>${money(b.netto, cur, 2)}</b> · ${money(b.netto_pro_nacht, cur, 2)}/${t("Nacht")}`],
          b.anzahlung && ["Anzahlung", `${money(b.anzahlung, cur, 2)} ${b.anzahlung_bezahlt || b.bezahlt ? "✓" : "✗"}`],
          b.offen > 0 && ["Restbetrag", `<b style="color:var(--sm-bad)">${money(b.offen, cur, 2)}</b>`],
          b.kurtaxe && ["Kurtaxe", money(b.kurtaxe, cur, 2)],
        ])}${this.priceEdit ? this.priceForm(b) : ""}${this.payHtml(b)}</div>${this.lexHtml(b)}` : ""}
        <div><h3>${t("Notiz")}</h3><textarea data-k="notice" aria-label="${t("Notiz")}">${esc(b.notiz || "")}</textarea>
          <div class="row"><button class="btn flat" data-act="notice">${t("Speichern")}</button></div>
          ${b.assistent_notiz ? `<div class="sub" style="margin-top:8px;white-space:pre-wrap">${esc(b.assistent_notiz)}</div>` : ""}</div>
      </div>
      ${!b.blockiert ? `<h3>${t("Nachrichten")} (${(d.nachrichten || []).length})</h3>${noReplyHtml(this.st, this.rid)}
        <div class="msgs">${msgs || `<div class="muted">${t("keine")}</div>`}</div>
        ${sugHtml(this.sug)}
        ${can("antworten", b.wohnung_id) ? `<textarea data-k="msg" placeholder="${t("Antworten")} ${t("an den Gast")} …" style="margin-top:8px;min-height:110px">${esc(this.draft || "")}</textarea>
        <div class="row">${aiCtlHtml(this.ai, this.aiAllowed, this.aiReason, this.thinking)}<span class="grow"></span><button class="btn" data-act="send">✉ ${t("Senden")}</button></div>` : ""}` : ""}
      <div class="acts">
        ${b.blockiert && can("belegung", b.wohnung_id) ? `<button class="btn danger" data-act="unblock">🔓 ${t("Sperre löschen")}</button>` : ""}
        ${canCancel && can("belegung", b.wohnung_id) ? `<button class="btn danger" data-act="cancel">${t("Stornieren")}</button>` : ""}
        <span class="grow"></span>
        <a class="btn flat" href="https://login.smoobu.com/" target="_blank" rel="noopener" style="text-decoration:none"
          title="${esc(`${t("Smoobu-Anmeldung öffnen – Buchung dort über die ID suchen")}: ${b.id}`)}">${t("Smoobu öffnen")} ↗</a>
      </div>`;
  }
  // v1.18.0 (Wunsch Betreiber 20.11.2026): Umbuchen – Zeitraum und/oder Unterkunft einer Direktbuchung ändern.
  // Backend smoobu/booking/move: erst Probelauf (Belegung, Mindestaufenthalt, Preisvorschlag), dann ausführen und
  // bei Smoobu nachlesen, ob die (nicht dokumentierte) Änderung angekommen ist. Portalbuchungen: nur Hinweis.
  moveHtml(b) {
    if (b.blockiert || b.storniert || b.status === "vergangen") return "";
    if (b.gruppe !== "Direkt") return `<div class="sub" style="margin-top:8px">📅 ${t("Zeitraum oder Unterkunft nur bei")} ${esc(chn(b.kanal))} ${t("änderbar")}</div>`;
    if (!can("belegung", b.wohnung_id)) return "";
    const m = this.move;
    // BETA-Kennzeichnung (Entscheidung Betreiber 20.11.2026): entfernen, sobald Umbuchen mit echten Smoobu-Buchungen
    // bestätigt ist (Smoobu dokumentiert Zeitraum/Unterkunft beim Ändern nicht) – Suche: BETA_UMBUCHEN
    if (!m) return `<div class="row" style="margin-top:8px"><button class="btn flat" data-act="move">📅 ${t("Umbuchen")}${BETA_UMBUCHEN}${neuBadge("neu-umbuchen")}</button></div>`;
    const info = this.store.info || { wohnungen: [] };
    const entry = info.wohnungen.find((w) => w.apartment_id === b.wohnung_id)?.entry_id;
    const apts = info.wohnungen.filter((w) => w.entry_id === entry);
    const aptSel = apts.length > 1 ? `<label>${t("Unterkunft")} <select data-mv="apt">${apts.map((w) =>
      `<option value="${w.apartment_id}" ${w.apartment_id === m.apt ? "selected" : ""}>${esc(w.name)}</option>`).join("")}</select></label>` : "";
    const ck = m.check;
    const cur = this.apt?.currency || "EUR";
    const why = { portal: "Portalbuchung", storniert: "Storniert", sperrzeit: "Sperrzeit", vergangen: "Aufenthalt vorbei",
      zeitraum: "Abreise muss nach der Anreise liegen", anreise_vergangen: "Anreise liegt in der Vergangenheit",
      abreise_vergangen: "Abreise liegt in der Vergangenheit", belegt: "Zeitraum ist belegt" };
    let res = "";
    if (m.busy) res = `<div class="muted">${t("Prüfe …")}</div>`;
    else if (m.fail) res = `<div class="err">${m.fail}</div>`;
    else if (ck) {
      const lines = [`${t("Nächte")}: ${ck.naechte_alt} → <b>${ck.naechte}</b>`];
      if (ck.konflikte?.length) lines.push(`<span style="color:var(--sm-bad)">${t("Überschneidung mit")}: ${ck.konflikte.map((k) =>
        `${k.blockiert ? `🔒 ${k.sperre_titel ? esc(k.sperre_titel) : t("Sperre")}` : esc(k.gast || t("Buchung"))} ${fdate(k.anreise)} – ${fdate(k.abreise)}`).join(", ")}</span>`);
      if (ck.gruende?.length) lines.push(`<span style="color:var(--sm-bad)">${ck.gruende.filter((g) => g !== "belegt").map((g) => esc(t(why[g] || g))).join(" · ")}</span>`);
      if (ck.mindestaufenthalt) lines.push(`<span style="color:var(--sm-warn)">⚠ ${t("Mindestaufenthalt am Anreisetag")}: ${ck.mindestaufenthalt} ${t("Nächte")}</span>`);
      const priceRow = ck.preis_alt !== undefined && ck.preis_vorschlag !== null && ck.preis_vorschlag !== undefined
        ? `<label>${t("Neuer Preis")} <input type="number" data-mv="preis" min="0" step="1" style="width:110px" value="${esc(m.preis ?? ck.preis_vorschlag)}"> €</label>
           <span class="sub">${t("bisher")} ${money(ck.preis_alt, cur, 2)} · ${t("Vorschlag")} ${money(ck.preis_vorschlag, cur, 2)}
             (${t(ck.basis === "tagespreise" ? "alter Preis ± Tagespreise der Nächte" : "anteilig nach Nächten")})</span>`
        : ck.preis_alt !== undefined ? `<span class="sub">${t("Preis bleibt")} ${money(ck.preis_alt, cur, 2)}</span>` : "";
      res = `<div class="mvres">${lines.map((l) => `<div>${l}</div>`).join("")}${priceRow ? `<div class="row" style="gap:8px;flex-wrap:wrap">${priceRow}</div>` : ""}</div>`;
    }
    return `<div class="mvbox"><b>📅 ${t("Umbuchen")}${BETA_UMBUCHEN}</b>
      <div class="row" style="gap:8px;flex-wrap:wrap">
        <label>${t("Anreise")} <input type="date" data-mv="an" value="${esc(m.an)}"></label>
        <label>${t("Abreise")} <input type="date" data-mv="ab" value="${esc(m.ab)}"></label>${aptSel}</div>
      ${res}
      <div class="row" style="gap:8px"><button class="btn flat" data-act="mvcheck">${t("Prüfen")}</button>
        <button class="btn" data-act="mvdo" ${ck?.moeglich && !m.busy && (m.an !== b.anreise || m.ab !== b.abreise || m.apt !== b.wohnung_id) ? "" : "disabled"}>${t("Umbuchen")}</button>
        <button class="btn flat" data-act="mvcancel">${t("Abbrechen")}</button></div>
      <div class="sub">${t("Smoobu dokumentiert das Umbuchen per Schnittstelle nicht – nach dem Speichern wird bei Smoobu nachgelesen, ob es angekommen ist.")}</div></div>`;
  }
  prefsHtml() {
    const g = this.gp;
    if (!g) return "";
    const learned = g.temperatur_gelernt ? ` <span class="muted">(${t("zuletzt gelernt")} ${fdate(g.temperatur_gelernt)})</span>` : "";
    const form = this.gpOn ? `<div style="display:grid;gap:6px;margin-top:6px">
        <label style="display:grid;gap:2px;font-size:12px">${t("Vorlieben (z. B. Babybett, extra Kissen)")}<textarea data-k="gp_txt" rows="2" maxlength="500">${esc(g.vorlieben || "")}</textarea></label>
        <label style="display:flex;gap:6px;align-items:center;font-size:12px">${t("Wunschtemperatur")}<input type="number" data-k="gp_temp" min="5" max="30" step="0.5" value="${esc(g.temperatur ?? "")}" style="width:80px"> °C${learned}</label>
        ${g.thermostat ? `<div class="sub">${t("Wird vor der nächsten Anreise am Thermostat eingestellt und während des Aufenthalts automatisch gelernt.")}</div>`
          : `<div class="sub">${t("Kein Thermostat für diese Wohnung eingestellt (Einstellungen → Gäste → Stammgäste) – Temperatur nur als Hinweis.")}</div>`}
        <div><button class="btn" data-act="gpsave">${t("Speichern")}</button></div></div>` : "";
    return `<div style="margin-top:10px"><h3>⭐ ${t("Stammgast-Vorlieben")}${beta("stammgast_vorlieben")}</h3>
      <label style="display:flex;gap:6px;align-items:center"><input type="checkbox" data-gp-consent ${this.gpOn ? "checked" : ""}> ${t("Einwilligung des Gastes liegt vor")}</label>
      <div class="sub">${t("Nur lokal in Home Assistant gespeichert; Haken entfernen löscht alle Daten dieses Gastes.")}</div>${form}</div>`;
  }
  fotoHtml() {
    const F = this.foto;
    if (!F || (!(F.meldungen || []).length && !(F._docs || []).some((d) => d.urls.length))) return "";
    const st = { neu: "offen", freigegeben: "freigegeben", verworfen: "verworfen", erledigt: "erledigt" };
    return `<div><h3>📸 ${t("Dokumentation Reinigung")}${beta("fotodoku")}</h3>
      ${(F.meldungen || []).map((m) => `<div style="margin-bottom:8px"><b>⚠️ ${esc(t(F.kategorien?.[m.kategorie] || m.kategorie))}</b> · <span class="badge">${t(st[m.status] || m.status)}</span>
        <div class="sub">${fdate(m.zeit)}${m.von ? ` · ${esc(m.von)}` : ""}</div><div>${esc(m.text_freigabe || m.text || "")}</div>
        ${m.ki?.text ? `<div class="sub">🤖 ${esc(m.ki.text)}</div>` : ""}<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:4px">${thumbs(m._urls || [])}</div>
        ${m.status === "verworfen" && F.loeschen ? `<div style="margin-top:4px"><button class="btn flat" data-act="fotodel:${esc(m.id)}">🗑 ${t("Endgültig löschen")}</button></div>` : ""}</div>`).join("")}
      ${(F._docs || []).filter((d) => d.urls.length).map((d) => `<div class="sub">${t("Reinigungsfotos")} ${fdate(d.zeit)}</div><div style="display:flex;gap:6px;flex-wrap:wrap">${thumbs(d.urls)}</div>`).join("")}</div>`;
  }
  priceForm(b) {
    const f = (k, l, val) => `<label style="display:grid;gap:2px;font-size:12px">${t(l)}<input type="number" min="0" step="0.01" data-k="${k}" value="${esc(val ?? "")}" style="width:110px"></label>`;
    return `<div class="mvbox"><div class="row" style="flex-wrap:wrap;gap:8px;align-items:end">
      ${f("p_preis", "Gesamtpreis", b.brutto)}${f("p_anz", "Anzahlung", b.anzahlung || "")}
      <button class="btn" data-act="pricesave">${t("In Smoobu speichern")}</button><button class="btn flat" data-act="pricecancel">${t("Abbrechen")}</button></div>
      <div class="sub">${t("Ändert den Preis der Buchung in Smoobu. Eine schon gestellte Lexware-Rechnung ändert sich dadurch nicht.")}</div></div>`;
  }
  addrForm(A) {
    // v1.22.0b1 (#26): gespeichert wird in Home Assistant – Smoobu lässt das Ändern über die Schnittstelle nicht zu
    const a = A?.adresse || {};
    const f = (k, l, val, w, extra = "") => `<label style="display:grid;gap:2px;font-size:12px">${t(l)}<input data-k="${k}" value="${esc(val || "")}" style="width:${w}" ${extra}></label>`;
    return `<div style="margin-top:8px"><div class="row" style="flex-wrap:wrap;gap:8px;align-items:end">
      ${f("a_str", "Straße", a.strasse, "200px", `autocomplete="off"`)}${f("a_plz", "PLZ", a.plz, "80px", `autocomplete="off"`)}
      ${f("a_ort", "Ort", a.ort, "150px", `autocomplete="off"`)}${f("a_land", "Land", a.land || "DE", "80px")}
      <button class="btn" data-act="addrsave">${t("Speichern")}</button>
      ${A?.quelle === "eigene" ? `<button class="btn flat" data-act="addrreset" title="${esc(t("Eigene Anschrift löschen – wieder die aus Smoobu"))}">${t("Smoobu-Anschrift verwenden")}</button>` : ""}
      <button class="btn flat" data-act="addrcancel">${t("Abbrechen")}</button></div>
      <div class="sub">${t("Wird in Home Assistant gespeichert und für Lexware-Rechnungen genutzt – nicht in Smoobu (Smoobu lässt das Ändern über die Schnittstelle nicht zu).")}</div></div>`;
  }
  moveTarget(aptId) {
    const w = (this.store.info?.wohnungen || []).find((x) => x.apartment_id === aptId);
    return { ...(w?.entry_id ? { entry_id: w.entry_id } : {}), apartment_id: aptId };
  }
  async moveAct(a) {
    const b = this.data?.buchung || {};
    if (a === "move") { this.move = { an: b.anreise, ab: b.abreise, apt: b.wohnung_id, check: null }; return this.render(); }
    if (a === "mvcancel") { this.move = null; return this.render(); }
    const m = this.move;
    if (!m) return;
    const call = (dry, extra = {}) => this.store.ws("smoobu/booking/move", { ...this.moveTarget(b.wohnung_id), reservation_id: this.rid,
      anreise: m.an, abreise: m.ab, wohnung_id: m.apt, dry_run: dry, ...extra }, { cache: false });
    if (a === "mvcheck") {
      Object.assign(m, { busy: true, fail: null, check: null, preis: null }); this.render();
      try { m.check = await call(true); } catch (e) { m.fail = esc(e.message || String(e)); }
      m.busy = false; return this.render();
    }
    if (a === "mvdo") {
      const ck = m.check;
      if (!ck?.moeglich) return;
      const pIn = this.shadowRoot.querySelector('[data-mv="preis"]');
      const preis = pIn && pIn.value !== "" ? Number(pIn.value) : null;
      const aptName = (this.store.info?.wohnungen || []).find((w) => w.apartment_id === m.apt)?.name;
      const txt = `${b.gast || ""}: ${fdate(m.an)} – ${fdate(m.ab)} (${plural(ck.naechte, t("Nacht"), t("Nächte"))})`
        + (m.apt !== b.wohnung_id ? `, ${aptName}` : "") + (preis !== null && preis !== ck.preis_alt ? `, ${money(preis, this.apt?.currency || "EUR", 2)}` : "");
      if (!(await confirmDialog(`${t("Umbuchen")} – ${txt} ${t("in Smoobu speichern")}?`))) return;
      m.busy = true; this.render();
      try {
        const r = await call(false, preis !== null ? { preis } : {});
        if (r.gespeichert) {
          toast(`✓ ${t("Umgebucht")}${r.preis_fehler ? ` – ${t("Preis nicht gespeichert")}: ${r.preis_fehler}` : ""}`);
          this.move = null; this.store.invalidate();
          if (m.apt !== b.wohnung_id) this.target = this.moveTarget(m.apt); // Buchung liegt jetzt in der anderen Wohnung
          return this.load();
        }
        m.fail = r.nicht_uebernommen
          ? `${t("Smoobu hat die Änderung nicht übernommen")} (${t("Stand in Smoobu")}: ${fdate(r.smoobu?.anreise)} – ${fdate(r.smoobu?.abreise)}). ${t("Bitte direkt in Smoobu umbuchen.")}`
          : esc((r.gruende || []).join(", "));
      } catch (e) { m.fail = esc(e.message || String(e)); }
      m.busy = false; m.check = null; return this.render();
    }
  }
  // v1.17.0: Zahlungseingang markieren (Logik gemeinsam mit der Übersicht: payInfo/markPayment)
  // v1.20.0 (BETA): Abschnitt „Rechnung“ – Stand aus Lexware, Entwurf mit Vorschau erstellen, in Lexware öffnen
  lexHtml(b) {
    const x = this.lex;
    if (!x?.aktiv || b.blockiert || !x.stand) return "";
    const st = x.stand, cur = this.apt?.currency || "EUR";
    const [cls, label] = LEX_STATUS[st.status] || ["", st.status];
    const kv = (rows) => `<dl class="kv">${rows.filter(Boolean).map(([k, v]) => `<dt>${t(k)}</dt><dd>${v}</dd>`).join("")}</dl>`;
    const hints = (st.hinweise || []).map((h) => `<div class="sub" style="color:var(--sm-warn)">⚠ ${esc(t(LEX_HINT[h] || h))}</div>`).join("");
    const pays = (st.zahlungen || []).map((z) => `${fdate(z.datum)} ${money(z.betrag, cur, 2)}`).join(" · ");
    const has = st.status !== "keine";
    const canNew = x.darf_erstellen && (st.status === "keine" || st.status === "storniert") && !b.storniert;
    const btns = [
      canNew && !this.lexPrev && `<button class="btn" data-act="lexnew">🧾 ${t("Rechnungsentwurf erstellen")}</button>`,
      // v1.22.0b1 (#27): in Lexware selbst geschriebene Rechnung zuordnen / Zuordnung lösen
      canNew && !this.lexPrev && !this.lexPick && `<button class="btn flat" data-act="lexpick">🔗 ${t("Rechnung aus Lexware zuordnen")}</button>`,
      x.darf_erstellen && has && st.zuordnung && `<button class="btn flat" data-act="lexunlink" title="${esc(t("Die Rechnung bleibt in Lexware – nur die Verbindung zur Buchung wird gelöst."))}">${t("Zuordnung lösen")}</button>`,
      st.link && `<a class="btn flat" href="${esc(st.link)}" target="_blank" rel="noopener">${t("In Lexware öffnen")} ↗</a>`,
      has && `<button class="btn flat" data-act="lexref">↻ ${t("Aktualisieren")}</button>`,
    ].filter(Boolean);
    return `<div><h3>🧾 ${t("Rechnung")}${BETA_LEX}${x.testmodus ? ` <span class="badge warn">${t("Testmodus")}</span>` : ""}</h3>
      <div class="row" style="margin-bottom:6px"><span class="badge ${cls}">${t(label)}</span>${st.nummer ? `<span class="badge">${esc(st.nummer)}</span>` : ""}
        ${st.firma ? `<span class="badge">🏢 ${esc(st.firma)}</span>` : ""}</div>
      ${has ? kv([
        ["Betrag", `<b>${money(st.summe, cur, 2)}</b>`],
        st.gruppe === "direkt" && ["Anzahlung (Soll)", money(st.soll_anzahlung, cur, 2)],
        st.gruppe === "direkt" && ["Gezahlt", money(st.gezahlt, cur, 2)],
        st.gruppe === "direkt" && st.offen > 0 && ["Offen", `<b style="color:var(--sm-bad)">${money(st.offen, cur, 2)}</b>`],
        st.faellig && ["Fällig", fdow(st.faellig)],
        st.erstellt && ["Erstellt", fdate(st.erstellt)],
        pays && ["Zahlungen", pays],
        // v1.22.0b5: alle Belege zur Buchung – weitere Rechnungen und Gutschriften
        (st.weitere || []).length && ["Weitere Belege", st.weitere.map((a) => `${a.typ === "creditnote" ? `${t("Gutschrift")} ` : ""}${esc(a.nummer || t("Entwurf"))} · ${a.typ === "creditnote" ? "−" : ""}${money(a.summe, cur, 2)}${a.typ !== "creditnote" ? ` · ${a.offen > 0.005 ? `${t("offen")} ${money(a.offen, cur, 2)}` : `✓ ${t("bezahlt")}`}` : ""}`).join("<br>")],
        st.belege_summe !== undefined && ((st.weitere || []).length || st.abweichung) && ["Summe Belege", `${money(st.belege_summe, cur, 2)}${st.abweichung ? ` <span style="color:var(--sm-warn)">(${st.abweichung > 0 ? "+" : ""}${money(st.abweichung, cur, 2)} ${t("zu Smoobu")})</span>` : ` ✓ ${t("wie Smoobu")}`}`],
        // v1.22.0b2: Abschlagsrechnungen (Abschlag + Schlussrechnung)
        (st.abschlaege || []).length && ["Abschläge", st.abschlaege.map((a) => `${esc(a.nummer || t("Entwurf"))} · ${money(a.summe, cur, 2)} · ${a.offen > 0.005 ? `${t("offen")} ${money(a.offen, cur, 2)}` : `✓ ${t("bezahlt")}`}`).join("<br>")],
      ]) : `<div class="sub">${t("Für diese Buchung gibt es noch keine Rechnung in Lexware.")}</div>`}
      ${st.nur_abschlag ? `<div class="sub">${t("Bisher nur Abschlagsrechnung(en) – die Schlussrechnung wird erkannt, sobald sie in Lexware steht.")}</div>` : ""}
      ${st.zuordnung ? `<div class="sub">${t(st.zuordnung === "automatisch" ? "In Lexware geschrieben, automatisch erkannt" : "In Lexware geschrieben, von Hand zugeordnet")}</div>` : ""}
      ${has && st.abweichung ? `<div class="sub" style="color:var(--sm-warn)">⚠ ${t("Belege weichen vom Smoobu-Preis ab")}: ${money(st.belege_summe, cur, 2)} ≠ ${money(b.brutto, cur, 2)}</div>` : ""}
      ${hints}${this.lexPickHtml()}${this.lexPrevHtml(b)}
      ${btns.length ? `<div class="row" style="margin-top:8px;flex-wrap:wrap;gap:8px">${btns.join("")}</div>` : ""}</div>`;
  }
  lexPickHtml() {
    const P = this.lexPick, cur = this.apt?.currency || "EUR";
    if (!P) return "";
    if (P.busy) return `<div class="mvbox"><div class="sub">${t("Rechnungen werden aus Lexware geladen …")}</div></div>`;
    if (P.err) return `<div class="mvbox"><div class="err">${esc(P.err)}</div><button class="btn flat" data-act="lexpickcancel">${t("Abbrechen")}</button></div>`;
    const opts = (P.list || []).map((r) => `<option value="${esc(r.id)}">${r.betrag_passt ? "✓ " : ""}${r.typ === "downpaymentinvoice" ? `${t("Abschlag")} ` : ""}${esc(r.nummer || t("Entwurf"))} · ${esc(r.kontakt || "")} · ${fdate(r.datum)} · ${money(r.summe, cur, 2)} · ${t(LEX_STATUS[{ draft: "entwurf", open: "offen", overdue: "offen", paid: "bezahlt", paidoff: "bezahlt", voided: "storniert" }[r.status]]?.[1] || r.status)}</option>`).join("");
    return `<div class="mvbox"><b>🔗 ${t("Rechnung aus Lexware zuordnen")}</b>
      ${opts ? `<select data-k="lexpicksel" style="width:100%">${opts}</select>` : `<div class="sub">${t("Keine freie Rechnung in Lexware gefunden.")}</div>`}
      <div class="sub">${t("✓ = Name und Betrag passen. Danach verfolgt die Integration den Stand der Rechnung.")}</div>
      <div class="row" style="gap:8px">${opts ? `<button class="btn" data-act="lexpickok">${t("Zuordnen")}</button>` : ""}<button class="btn flat" data-act="lexpickcancel">${t("Abbrechen")}</button></div></div>`;
  }
  lexPrevHtml(b) {
    const P = this.lexPrev;
    if (!P) return "";
    if (P.busy && !P.res) return `<div class="mvbox"><div class="sub">${t("Vorschau wird berechnet …")}</div></div>`;
    const r = P.res, ov = P.ov, cur = this.apt?.currency || "EUR";
    if (!r) return `<div class="mvbox"><div class="err">${esc(P.err || t("Fehler"))}</div><div class="row"><button class="btn flat" data-act="lexcancel">${t("Abbrechen")}</button></div></div>`;
    // Positionen gestapelt statt Tabelle: die Spalte im Dialog ist schmal (~400 px), Eingaben bleiben sichtbar
    // v1.23.0b3: ✕ entfernt eine Position, „＋ Position“ fügt einen Lexware-Artikel hinzu
    const rows = r.positionen.map((p) => `<div class="lexpos"><div style="display:flex;gap:8px;align-items:center"><b style="flex:1">${esc(p.name)}</b>${p.preisquelle === "rest" ? ` <span class="sub">· ${t("Rest aus Buchungspreis")}</span>` : ""}${p.preisquelle === "extra" ? ` <span class="sub">· ${t(p.zusaetzlich ? "zusätzlich berechnet" : "im Buchungspreis")}</span>` : ""}
        <button class="lnk" data-lexdel="${esc(String(p.regel))}" title="${esc(t("Position entfernen"))}">✕</button></div>
      <div class="row" style="gap:6px 12px;flex-wrap:wrap;align-items:center">
        <label><input type="number" step="1" min="0" data-lexq="${p.regel}" value="${p.menge}" style="width:64px"> ${esc(p.einheit)}</label>
        <span>× ${p.preisquelle === "rest" ? `<b>${money(r.steuerart === "net" ? p.einzel_netto : p.einzel_brutto, cur, 2)}</b>`
          : `<input type="number" step="0.01" data-lexp="${p.regel}" value="${p.einzel_brutto}" style="width:84px"> €`}</span>
        <span class="sub">${r.steuerart === "net" ? t("netto") : t("brutto")} · ${p.steuersatz} % ${t("USt")}</span></div></div>`).join("");
    const k = r.kontakt || {};
    const contact = k.modus === "auswahl"
      ? `<select data-lex="kontakt"><option value="">${t("– Kontakt wählen –")}</option>${k.treffer.map((c) => `<option value="${esc(c.id)}" ${P.contact === c.id ? "selected" : ""}>${esc(c.name)}${c.kundennummer ? ` · ${c.kundennummer}` : ""}${c.adresse ? ` · ${esc(c.adresse)}` : ""}</option>`).join("")}
         <option value="__neu" ${P.contact === "__neu" ? "selected" : ""}>${t("Neuen Kontakt anlegen")}</option></select>`
      : k.modus === "vorhanden" ? `✓ ${esc(k.treffer[0].name)}${k.treffer[0].kundennummer ? ` · ${t("Kundennr.")} ${k.treffer[0].kundennummer}` : ""}`
      : k.modus === "fehler" ? `<span style="color:var(--sm-bad)">${esc(k.fehler || "")}</span>` : t("Neuer Kontakt wird angelegt");
    const msgs = [...(r.fehler || []).map((f) => `<div class="err">${esc(t(LEX_MSG[f] || f))}</div>`),
      ...(r.warnungen || []).map((w) => `<div class="sub" style="color:var(--sm-warn)">⚠ ${esc(t(LEX_MSG[w] || w))}</div>`)].join("");
    const hund = r.fakten?.hunde_quelle === "hinweis" || ov.hunde !== undefined || (r.fehler || []).includes("hunde_unbekannt");
    const blocked = (r.fehler || []).length || (k.modus === "auswahl" && !P.contact) || P.busy;
    return `<div class="mvbox"><b>🧾 ${t("Vorschau Rechnungsentwurf")}${BETA_LEX}</b>
      <div class="row" style="flex-wrap:wrap;gap:10px;align-items:center">
        <label><input type="checkbox" data-lex="ist_firma" ${ov.ist_firma ? "checked" : ""}> ${t("Firma")}</label>
        ${ov.ist_firma ? `<label>${t("Firmenname")} <input data-lex="firma" value="${esc(ov.firma || "")}" style="width:180px"></label>` : ""}
        <label>${t("Anrede")} <select data-lex="anrede">${[["", "–"], ["herr", "Herr"], ["frau", "Frau"]].map(([v, l]) => `<option value="${v}" ${ov.anrede === v ? "selected" : ""}>${t(l)}</option>`).join("")}</select></label>
        ${hund ? `<label>🐕 ${t("Hunde")} <input type="number" min="0" max="5" data-lex="hunde" value="${ov.hunde ?? ""}" style="width:56px"></label>` : ""}
        <label>${t("Gesamtrabatt")} <input type="number" min="0" max="99" step="0.5" data-lex="rabatt" value="${ov.rabatt || ""}" style="width:64px"> %</label></div>
      <div class="sub">${t("Kontakt")}: ${contact}${ov.ist_firma && esc(b.gast) ? ` · ${t("Ansprechpartner")}: ${esc(b.gast)}` : ""}</div>
      <div class="sub">${t("Anschrift")}: ${(() => { const g = r.gast || {}; const x = [g.strasse, [g.plz, g.ort].filter(Boolean).join(" "), g.land].filter(Boolean).join(", ");
        return x ? `${esc(x)}${r.adresse_quelle === "eigene" ? ` · ${t("in Home Assistant eingetragen")}` : r.adresse_quelle === "smoobu" ? ` · ${t("aus Smoobu")}` : ""}` : `<span style="color:var(--sm-warn)">${t("fehlt")}</span>`; })()}</div>
      <div class="lexlist">${rows}</div>
      ${(r.artikel_liste || []).length ? `<div class="row" style="gap:8px;flex-wrap:wrap;align-items:center">
        <select data-lex="neu_artikel" style="max-width:240px"><option value="">${t("– Artikel wählen –")}</option>${r.artikel_liste.map((a) => `<option value="${esc(a.id)}">${esc(a.name)} · ${money(a.brutto, cur, 2)}</option>`).join("")}</select>
        <label><input type="checkbox" data-lex="neu_zus"> ${t("zusätzlich zum Buchungspreis")}</label>
        <button class="btn flat sm" data-act="lexadd">＋ ${t("Position")}</button></div>` : ""}
      <div class="mvres"><div>${t(r.steuerart === "net" ? "Nettorechnung" : "Bruttorechnung")}${r.rabatt ? ` · ${t("Rabatt")} ${r.rabatt} %` : ""}:
        <b>${money(r.summen.brutto, cur, 2)}</b> (${t("netto")} ${money(r.summen.netto, cur, 2)}, ${t("USt")} ${money(r.summen.steuer, cur, 2)}) · ${t("Smoobu")} ${money(r.soll, cur, 2)}
        ${Math.abs(r.differenz || 0) >= 0.01 ? `<b style="color:var(--sm-bad)"> · ${t("Abweichung")} ${r.differenz > 0 ? "+" : ""}${money(r.differenz, cur, 2)}</b>` : ""}</div>
        <div class="sub">${t("Rechnungsdatum")} ${fdate(r.rechnungsdatum)} · ${t("fällig")} ${fdate(r.faellig)} · „${esc(r.zahlungstext)}“</div>
        ${r.gruppe === "direkt" ? `<div class="sub">${t("Anzahlung (Soll)")} ${money(r.soll_anzahlung, cur, 2)}</div>` : ""}</div>
      ${msgs}
      <div class="row" style="flex-wrap:wrap;gap:8px"><button class="btn flat" data-act="lexcalc">↻ ${t("Neu berechnen")}</button>
        <button class="btn" data-act="lexcreate" ${blocked ? "disabled" : ""}>✓ ${t("Entwurf in Lexware anlegen")}</button>
        <button class="btn flat" data-act="lexcancel">${t("Abbrechen")}</button></div>
      <div class="sub">${t("Lexware bekommt nur einen Entwurf – prüfen und finalisieren in Lexware.")}</div></div>`;
  }
  // Eingaben der Vorschau einsammeln (Mengen/Preise je Regelzeile, Firma, Hunde, Rabatt, Kontakt)
  lexInputs() {
    const r = this.shadowRoot, P = this.lexPrev;
    if (!P) return;
    const g = (k) => r.querySelector(`[data-lex="${k}"]`);
    const ov = { ...P.ov };
    if (g("ist_firma")) ov.ist_firma = g("ist_firma").checked;
    if (g("firma")) ov.firma = g("firma").value.trim();
    if (!ov.ist_firma) delete ov.firma;
    if (g("anrede")) ov.anrede = g("anrede").value;
    if (g("hunde")) { if (g("hunde").value === "") delete ov.hunde; else ov.hunde = Number(g("hunde").value); }
    if (g("rabatt")) { const v = Number(g("rabatt").value || 0); if (v) ov.rabatt = v; else delete ov.rabatt; }
    const zeilen = {};
    r.querySelectorAll("[data-lexq]").forEach((el) => { zeilen[el.dataset.lexq] = { ...(zeilen[el.dataset.lexq] || {}), menge: Number(el.value) }; });
    r.querySelectorAll("[data-lexp]").forEach((el) => { zeilen[el.dataset.lexp] = { ...(zeilen[el.dataset.lexp] || {}), einzel: Number(el.value) }; });
    // nur echte Änderungen gegenüber der Berechnung mitschicken
    for (const p of P.res?.positionen || []) {
      const z = zeilen[p.regel];
      if (!z) continue;
      if (z.menge === p.menge) delete z.menge;
      if (z.einzel === p.einzel_brutto || p.preisquelle === "rest") delete z.einzel;
      if (!Object.keys(z).length) delete zeilen[p.regel];
    }
    // v1.23.0b3: Eingaben zusätzlicher Positionen (Schlüssel „x<n>“) gehören in ov.extra
    for (const key of Object.keys(zeilen).filter((x) => x.startsWith("x"))) {
      const ex = ov.extra?.[Number(key.slice(1))];
      if (ex) { if (zeilen[key].menge !== undefined) ex.menge = zeilen[key].menge; if (zeilen[key].einzel !== undefined) ex.einzel = zeilen[key].einzel; }
      delete zeilen[key];
    }
    ov.zeilen = { ...(P.ov.zeilen || {}), ...zeilen };
    if (!Object.keys(ov.zeilen).length) delete ov.zeilen;
    P.ov = ov;
    if (g("kontakt")) P.contact = g("kontakt").value;
  }
  async lexAct(a) {
    if (a === "lexcancel") { this.lexPrev = null; return this.render(); }
    if (a === "lexpick") {
      this.lexPick = { busy: true }; this.render();
      try { this.lexPick = { list: (await this.store.ws("smoobu/lexware/candidates", { ...this.target, reservation_id: this.rid }, { cache: false })).rechnungen || [] }; }
      catch (e) { this.lexPick = { err: e?.message || String(e) }; }
      return this.render();
    }
    if (a === "lexpickcancel") { this.lexPick = null; return this.render(); }
    if (a === "lexpickok" || a === "lexunlink") {
      const inv = a === "lexunlink" ? null : this.shadowRoot.querySelector('[data-k="lexpicksel"]')?.value;
      if (a === "lexpickok" && !inv) return;
      if (a === "lexunlink" && !(await confirmDialog(t("Zuordnung lösen? Die Rechnung bleibt in Lexware.")))) return;
      try {
        const stand = await this.store.ws("smoobu/lexware/link", { ...this.target, reservation_id: this.rid, rechnung_id: inv }, { cache: false });
        this.lex = { ...this.lex, stand }; this.lexPick = null; this.store.invalidate(); toast(t("Gespeichert"));
      } catch (e) { toast(`${t("Fehler")}: ${e?.message || e}`); }
      return this.render();
    }
    if (a === "lexref") {
      try { const res = await this.store.ws("smoobu/lexware/refresh", { ...this.target, reservation_id: this.rid }, { cache: false });
        this.lex = { ...this.lex, stand: res.stand }; toast(t("Aus Lexware aktualisiert")); }
      catch (e) { toast(`${t("Fehler")}: ${e?.message || e}`); }
      return this.render();
    }
    if (a === "lexnew") this.lexPrev = { ov: {}, res: null, busy: true, contact: "" };
    else this.lexInputs();
    if (a === "lexadd") {
      const P0 = this.lexPrev, sel = this.shadowRoot.querySelector('[data-lex="neu_artikel"]');
      if (!sel?.value) { toast(t("Bitte einen Artikel wählen")); return; }
      P0.ov.extra = [...(P0.ov.extra || []), { artikel: sel.value, menge: 1, zusaetzlich: !!this.shadowRoot.querySelector('[data-lex="neu_zus"]')?.checked }].slice(0, 10);
    }
    if (a.startsWith("lexdel:")) {
      const P0 = this.lexPrev, key = a.slice(7);
      if (key.startsWith("x")) { const ex = [...(P0.ov.extra || [])]; ex.splice(Number(key.slice(1)), 1); P0.ov.extra = ex; if (!ex.length) delete P0.ov.extra; }
      else P0.ov.entfernen = [...new Set([...(P0.ov.entfernen || []), Number(key)])];
    }
    const P = this.lexPrev;
    if (a === "lexcreate") {
      if (!(await confirmDialog(t("Rechnungsentwurf in Lexware anlegen?")))) return;
      P.busy = true; this.render();
      try {
        const contact = P.contact && P.contact !== "__neu" ? P.contact : null;
        const res = await this.store.ws("smoobu/lexware/create", { ...this.target, reservation_id: this.rid, overrides: P.ov, contact_id: contact }, { cache: false });
        toast(`✓ ${t("Entwurf in Lexware angelegt")}${res.hinweis ? ` – ${t(res.hinweis)}` : ""}`);
        this.lexPrev = null;
        if (res.link) window.open(res.link, "_blank", "noopener");
        return this.load();
      } catch (e) { P.busy = false; toast(`${t("Fehler")}: ${e?.message || e}`); return this.render(); }
    }
    P.busy = true; this.render();
    try {
      P.res = await this.store.ws("smoobu/lexware/preview", { ...this.target, reservation_id: this.rid, overrides: P.ov }, { cache: false });
      P.err = null;
      // Hund erkannt, Anzahl unbekannt → Feld zeigen (leer = Pflichteingabe)
    } catch (e) { P.res = null; P.err = e?.message || String(e); }
    P.busy = false;
    this.render();
  }
  payHtml(b) {
    const p = payInfo(b);
    // v1.20.0: Bedeutung des Hakens – automatisch aus Lexware → keine Buttons; „Rechnung gestellt“ → andere Beschriftung
    const m = this.lex?.bedeutung;
    if (paidLocked(m) && this.lex?.aktiv) {
      return `<div class="sub" style="margin-top:8px">🔒 ${t(paidIsInvoice(m) ? "„Bezahlt“ = Rechnung gestellt – kommt automatisch aus Lexware" : "Zahlungsstatus kommt automatisch aus Lexware")}${BETA_LEX}</div>`;
    }
    if (paidIsInvoice(m)) {
      const inv = [
        p.canPay && `<button class="btn" data-act="paid">✓ ${t("Rechnung gestellt")}</button>`,
        p.canUnpay && `<button class="btn flat" data-act="unpaid">↶ ${t("Rechnung nicht gestellt")}</button>`,
      ].filter(Boolean);
      return inv.length ? `<div class="row" style="margin-top:8px;flex-wrap:wrap;gap:8px">${inv.join("")}</div>` : "";
    }
    const btns = [
      p.canPre && `<button class="btn flat" data-act="pre">✓ ${t("Anzahlung erhalten")}</button>`,
      p.canPay && `<button class="btn" data-act="paid">✓ ${t("Zahlung erhalten")}</button>`,
      p.canUnpre && `<button class="btn flat" data-act="unpre">↶ ${t("Anzahlung offen")}</button>`,
      p.canUnpay && `<button class="btn flat" data-act="unpaid">↶ ${t("Als offen markieren")}</button>`,
    ].filter(Boolean);
    return btns.length ? `<div class="row" style="margin-top:8px;flex-wrap:wrap;gap:8px">${btns.join("")}</div>` : "";
  }
  bind() {
    const r = this.shadowRoot;
    r.querySelector(".back")?.addEventListener("click", (e) => { if (e.target.classList.contains("back")) this.remove(); });
    r.querySelectorAll("[data-act]").forEach((el) => el.addEventListener("click", () => this.act(el.dataset.act)));
    r.querySelectorAll("[data-lexdel]").forEach((el) => el.addEventListener("click", () => this.lexAct(`lexdel:${el.dataset.lexdel}`)));  // v1.23.0b3
    r.querySelectorAll("[data-copy]").forEach((el) => el.addEventListener("click", async () => {
      try { await navigator.clipboard.writeText(el.dataset.copy); toast(t("Kopiert")); } catch (e) { toast(el.dataset.copy); }
    }));
    // v1.21.0b11: Einwilligung an → Formular; aus → nach Rückfrage alles löschen
    r.querySelector("[data-gp-consent]")?.addEventListener("change", async (e) => {
      if (e.target.checked) { this.gpOn = true; return this.render(); }
      if (!this.gp?.einwilligung) { this.gpOn = false; return this.render(); }
      if (!(await confirmDialog(t("Einwilligung entfernen und alle gespeicherten Vorlieben dieses Gastes löschen?")))) { e.target.checked = true; return; }
      try {
        this.gp = await this.store.ws("smoobu/guestprefs/set", { ...this.target, reservation_id: this.rid, einwilligung: false }, { cache: false });
        this.gpOn = false; toast(t("Gelöscht")); this.render();
      } catch (err) { toast(`${t("Fehler")}: ${err.message || err}`); }
    });
    // Entwurf mitschreiben, damit er beim Neuzeichnen (z. B. nach „Keine Antwort nötig“) nicht verloren geht
    r.querySelector('[data-k="msg"]')?.addEventListener("input", (e) => { this.draft = e.target.value; });
    r.querySelector("[data-noreply]")?.addEventListener("click", () => this.noReply(true));
    // v1.20.0: Firma an/aus in der Rechnungsvorschau → Feld Firmenname ein-/ausblenden (Neuberechnung erst per Button)
    r.querySelector('[data-lex="ist_firma"]')?.addEventListener("change", () => { this.lexInputs(); this.render(); });
    // Reinigung zuweisen direkt in den Buchungsdetails
    r.querySelector('[data-k="cassign"]')?.addEventListener("change", (e) => this.cleanSet("zuweisen", { benutzer_id: e.target.value || null }));
    // v1.19.0b12: Reinigungszeit speichert beim Ändern (wie auf dem Reinigungsboard)
    r.querySelector('[data-k="cplan"]')?.addEventListener("change", (e) => this.cleanSet("planen", { datum: e.target.value || null }));  // v1.20.0
    r.querySelector('[data-k="cmin"]')?.addEventListener("change", (e) => this.cleanSet("dauer", { minuten: e.target.value === "" ? null : Number(e.target.value) }));
    // v1.18.0: Umbuchen – Datum/Unterkunft geändert → altes Prüfergebnis gilt nicht mehr; Preis nur merken
    r.querySelectorAll("[data-mv]").forEach((el) => el.addEventListener("change", () => {
      if (!this.move) return;
      const k = el.dataset.mv;
      if (k === "preis") { this.move.preis = el.value === "" ? null : Number(el.value); return; }
      this.move[k] = k === "apt" ? Number(el.value) : el.value;
      this.move.check = null; this.move.fail = null; this.render();
    }));
    r.querySelector("[data-prev]")?.addEventListener("click", (e) => {
      const el = e.currentTarget;
      const apt = Number(el.dataset.prevApt);
      SmoobuBookingDialog.open(this.hass, Number(el.dataset.prev), apt ? { ...this.target, apartment_id: apt } : this.target);
    });
    r.querySelector("[data-undo]")?.addEventListener("click", () => this.noReply(false));
  }
  // v1.16.0: „Keine Antwort nötig“ / Rückgängig – gleicher Backend-Aufruf wie im Posteingang
  async noReply(done) {
    try {
      const r = await this.store.ws("smoobu/message_done", { ...this.target, reservation_id: this.rid, done }, { cache: false });
      this.st = threadStatus(this.data, r.status || {});
      if (done) {                         // offener KI-Vorschlag gilt im Backend als „ignoriert“
        if (this.sug && this.draft === this.sug.antwort) this.draft = "";   // unveränderten Entwurf mit entfernen
        this.sug = null;
      }
      this.store.invalidate();            // Zähler in Kopfleiste/Übersicht/Posteingang neu laden
      toast(t(done ? "Ohne Antwort erledigt" : "Gespeichert"));
      this.render();
    } catch (e) { toast(`${t("Fehler")}: ${e.message || e}`); }
  }
  // v1.16.0: KI-Antwortvorschlag – füllt das Eingabefeld, gesendet wird erst nach Klick auf „Senden“
  async aiSuggest() {
    if (!this.aiAllowed) { toast(this.aiReason || t("KI in den Integrationsoptionen deaktiviert")); return; }
    const anlass = this.shadowRoot.querySelector('[data-k="anlass"]')?.value || "antwort";
    this.thinking = true; this.render();
    try {
      this.sug = await this.store.ws("smoobu/assistant/suggest", { ...this.target, reservation_id: this.rid, anlass }, { cache: false });
      this.draft = this.sug.antwort || "";
    } catch (e) { toast(`${t("Fehler")}: ${e.message || e}`); }
    this.thinking = false; this.render();
  }
  async act(a) {
    if (a === "close") return this.remove();
    if (a === "ai") return this.aiSuggest();
    if (["move", "mvcancel", "mvcheck", "mvdo"].includes(a)) return this.moveAct(a); // v1.18.0: Umbuchen
    if (a.startsWith("lex")) return this.lexAct(a); // v1.20.0 (BETA): Lexware
    if (a === "glink") { // Link gibt es nur einmal (gespeichert wird nur sein Hash)
      try { this.guideLink = (await this.store.ws("smoobu/guide/link", { ...this.target, reservation_id: this.rid }, { cache: false })).link; this.render(); }
      catch (e) { toast(`${t("Fehler")}: ${e?.message || e}`); }
      return;
    }
    if (a === "drenew") {
      if (!(await confirmDialog(t("Neuen Türcode erzeugen? Der alte gilt dann nicht mehr (auch im Schloss).")))) return;
      try { await this.store.ws("smoobu/doorcode/renew", { ...this.target, reservation_id: this.rid }, { cache: false }); toast(t("Neuer Türcode erzeugt")); this.load(); }
      catch (e) { toast(`${t("Fehler")}: ${e?.message || e}`); }
      return;
    }
    if (a === "cmin") { // v1.19.0: Reinigungszeit dieser Buchung (nur in HA, nicht in Smoobu)
      const val = this.shadowRoot.querySelector('[data-k="cmin"]')?.value;
      return this.cleanSet("dauer", { minuten: val === "" ? null : Number(val) });
    }
    if (a === "cnach") { // v1.19.1: vergangene Reinigung nachtragen
      const who = this.shadowRoot.querySelector('[data-k="cnach"]')?.value;
      if (!who) { toast(t("Wer hat gereinigt?")); return; }
      const val = this.shadowRoot.querySelector('[data-k="cnmin"]')?.value;
      return this.cleanSet("nachtragen", { benutzer_id: who, ...(val ? { minuten: Number(val) } : {}) });
    }
    if (a.startsWith("cl-")) return this.cleanSet(a.slice(3)); // übernehmen, abgeben, erledigt, offen
    const v = (k) => this.shadowRoot.querySelector(`[data-k="${k}"]`)?.value;
    const id = this.rid;
    // v1.21.0b9 (BETA „adresse“): Anschrift einer Direktbuchung ändern – Backend prüft, ob Smoobu sie übernimmt
    if (a === "gpsave") {
      const temp = v("gp_temp");
      try {
        this.gp = await this.store.ws("smoobu/guestprefs/set", { ...this.target, reservation_id: id, einwilligung: true,
          vorlieben: v("gp_txt") || "", temperatur: temp === "" || temp === undefined ? null : Number(temp) }, { cache: false });
        this.gpOn = true; toast(t("Gespeichert")); return this.render();
      } catch (e) { toast(`${t("Fehler")}: ${e.message || e}`); return; }
    }
    if (a === "addr") {
      this.addrEdit = true; this.render();
      const b = this.data?.buchung || {}, m = { strasse: "a_str", plz: "a_plz", ort: "a_ort", land: "a_land" };
      addrAssist(this.shadowRoot, this.store, this.moveTarget(b.wohnung_id), (k) => this.shadowRoot.querySelector(`[data-k="${m[k]}"]`)); // v1.22.0b1 (#30)
      return;
    }
    if (a === "addrcancel") { this.addrEdit = false; return this.render(); }
    if (a === "price") { this.priceEdit = true; return this.render(); }
    if (a === "pricecancel") { this.priceEdit = false; return this.render(); }
    if (a.startsWith("fotodel:")) { // v1.22.2: verworfene Meldung samt Fotos löschen (Recht „Einstellungen“)
      if (!(await confirmDialog(t("Meldung und Fotos endgültig löschen?")))) return;
      try {
        await this.store.ws("smoobu/fotos/set", { ...this.target, entry_id: this.foto?._eid || this.target.entry_id, aktion: "loeschen", meldung_id: a.slice(8) }, { cache: false });
        toast(t("Gelöscht")); return this.load();
      } catch (e) { toast(`${t("Fehler")}: ${e.message || e}`); return; }
    }
    if (a === "pricesave") {
      const b = this.data?.buchung || {}, cur = this.apt?.currency || "EUR";
      const preis = Number(v("p_preis")), anz = v("p_anz");
      if (!(preis >= 0) || v("p_preis") === "") return;
      if (!(await confirmDialog(`${t("Preis in Smoobu ändern")}: ${money(b.brutto, cur, 2)} → ${money(preis, cur, 2)}?`))) return;
      try {
        const r = await this.store.ws("smoobu/booking/price", { ...this.moveTarget(b.wohnung_id), reservation_id: id, preis,
          ...(anz !== "" && anz !== undefined ? { anzahlung: Number(anz) } : {}) }, { cache: false });
        if (r.nicht_uebernommen) { toast(t("Smoobu hat den Preis nicht übernommen – bitte direkt in Smoobu ändern.")); return; }
        this.priceEdit = false; this.store.invalidate(); toast(t("Gespeichert")); return this.load();
      } catch (e) { toast(`${t("Fehler")}: ${e.message || e}`); return; }
    }
    if (a === "addrreset") {
      const b = this.data?.buchung || {};
      try {
        await this.store.ws("smoobu/booking/address", { ...this.moveTarget(b.wohnung_id), reservation_id: id }, { cache: false });
        this.addrEdit = false; this.store.invalidate(); toast(t("Gespeichert")); return this.load();
      } catch (e) { toast(`${t("Fehler")}: ${e.message || e}`); return; }
    }
    if (a === "addrsave") {
      const b = this.data?.buchung || {};
      const data = { strasse: v("a_str") || "", plz: v("a_plz") || "", ort: v("a_ort") || "", land: v("a_land") || "" };
      if (!Object.values(data).some((x) => x.trim())) return;
      try {
        await this.store.ws("smoobu/booking/address", { ...this.moveTarget(b.wohnung_id), reservation_id: id, ...data }, { cache: false });
        this.addrEdit = false; this.store.invalidate(); toast(t("Gespeichert"));
        return this.load();
      } catch (e) { toast(`${t("Fehler")}: ${e.message || e}`); return; }
    }
    // v1.17.0: Zahlungsstatus – markPayment fragt nach, schreibt und meldet selbst
    const pay = { paid: ["zahlung", true], unpaid: ["zahlung", false], pre: ["anzahlung", true], unpre: ["anzahlung", false] }[a];
    if (pay) {
      if (await markPayment(this.store, this.data?.buchung || {}, pay[0], pay[1], this.apt?.currency || "EUR")) this.load();
      return;
    }
    try {
      if (a === "times") {
        // v1.17.1: wie alle Schreibaktionen erst nach Bestätigung (wirkt direkt in Smoobu)
        const data = { reservation_id: id };
        if (v("ci")) data.arrival_time = v("ci");
        if (v("co")) data.departure_time = v("co");
        if (!data.arrival_time && !data.departure_time) return;
        const what = [data.arrival_time && `${t("Ankunftszeit")} ${data.arrival_time}`, data.departure_time && `${t("Abreisezeit")} ${data.departure_time}`].filter(Boolean).join(", ");
        if (!(await confirmDialog(`${this.data?.buchung?.gast || ""}: ${what} ${t("in Smoobu speichern")}?`))) return;
        await this.store.service("update_reservation", data);
      } else if (a === "notice") {
        if (!(await confirmDialog(`${t("Notiz")} ${t("in Smoobu speichern")}?`))) return;
        await this.store.service("update_reservation", { reservation_id: id, notice: v("notice") || "" });
      } else if (a === "send") {
        const text = (v("msg") || "").trim();
        if (!text) return;
        if (/\[OFFEN/i.test(text)) { toast("Bitte zuerst die Stellen [OFFEN: …] ergänzen"); return; }
        if (!(await confirmDialog(`${t("Senden")} ${t("an den Gast")}?`))) return;
        // Über den Assistenten senden → Antwort wird als Lernbeispiel gespeichert
        await this.store.ws("smoobu/assistant/send", { ...this.target, reservation_id: id, text }, { cache: false });
        this.store.invalidate();
        this.draft = ""; this.sug = null;
        toast(t("Gesendet"));
        return this.load();
      } else if (a === "unblock") {
        if (!(await confirmDialog(`${t("Sperre löschen")}?`))) return;
        await this.store.service("delete_reservation", { reservation_id: id });
        toast(t("Gespeichert"));
        return this.remove();
      } else if (a === "cancel") {
        if (!(await confirmDialog(`${t("Stornieren")}: ${this.data?.buchung?.gast}? ${t("Wirklich?")}`))) return;
        await this.store.service("delete_reservation", { reservation_id: id, allow_booking: true });
        toast(t("Gespeichert"));
        return this.remove();
      }
      toast(t("Gespeichert"));
      this.load();
    } catch (e) {
      toast(`${t("Fehler")}: ${e.message || e}`);
    }
  }
}

// ===========================================================================
// Posteingang
// ===========================================================================
class SmoobuInboxCard extends SmoobuCard {
  static defaults = { title: "", days_back: 14, days_ahead: 60, message_entity: "" };
  // ai = Assistent vorhanden (✨ anzeigen), aiAllowed = KI erlaubt (sonst ausgegraut), aiReason = Tooltip (v1.14.0)
  static initialState = () => ({ sel: null, thread: null, loadingThread: false, draft: "", sug: null, thinking: false,
    ai: false, aiAllowed: false, aiReason: "" });
  static css = `
    .wrap { display: grid; grid-template-columns: 280px minmax(0, 1fr); gap: 16px; }
    @media (max-width: 700px) { .wrap { grid-template-columns: 1fr; } }
    .item { padding: 10px 12px; border-radius: var(--sm-rs); cursor: pointer; display: flex; gap: 10px; align-items: center; margin-bottom: 2px; }
    .item:hover, .item.on { background: color-mix(in srgb, var(--sm-accent) 12%, transparent); }
    /* v1.13.0: Gast wartet auf Antwort → roter Rand links, rote Tönung, Badge */
    .item.open { border-left: 4px solid var(--sm-bad); padding-left: 6px;
      background: color-mix(in srgb, var(--sm-bad) 10%, transparent); }
    .item.open.on, .item.open:hover { background: color-mix(in srgb, var(--sm-bad) 18%, transparent); }
    .item.open b { color: var(--sm-bad); }
    /* v1.14.0: „Keine Antwort nötig“ – klein in der Liste, normal im Verlauf (gemeinsam: REPLY_CSS) */
    .btn.mini { padding: 3px 10px; font-size: .75rem; min-height: 28px; }
    .iact { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; margin-top: 5px; }
    @media (max-width: 700px) { .wrap.nosel > .right { display: none; } }
    .pick { display: grid; place-items: center; min-height: 260px; text-align: center; color: var(--sm-muted); border: 1px dashed var(--sm-line); border-radius: var(--sm-r); padding: 20px; }
    ${REPLY_CSS}
    .opencount { padding: 2px 10px; border-radius: 999px; font-size: .85rem; font-weight: 600; background: var(--sm-bad); color: var(--sm-on-bad); }
    .last { padding: 12px 14px; border-radius: var(--sm-rs); border-left: 4px solid var(--sm-accent); margin-bottom: 14px;
      background: var(--sm-surf2); cursor: pointer; white-space: pre-wrap; }
    ${DIALOG_CSS.replace(/\.back[^}]+}|\.dlg[^}]+}/g, "")}
  `;
  async load() {
    const apt = await this.apartment();
    const info = await this.store.getInfo();
    const list = await this.store.ws("smoobu/bookings", { ...this.target,
      start: iso(addDays(D(info.heute), -this._config.days_back)), end: iso(addDays(D(info.heute), this._config.days_ahead)) });
    const guests = list.buchungen.filter((b) => !b.blockiert && !b.storniert);
    // Laufende zuerst, dann kommende, dann vergangene
    const order = { laufend: 0, kommend: 1, vergangen: 2 };
    guests.sort((a, b) => order[a.status] - order[b.status] || (a.status === "vergangen" ? b.anreise.localeCompare(a.anreise) : a.anreise.localeCompare(b.anreise)));
    // v1.13.0: Antwortstatus je Gast (Backend cacht 10 min). Schlägt der Abruf fehl,
    // bleibt die Liste ohne Markierung nutzbar.
    let status = {};
    try {
      status = (await this.store.ws("smoobu/message_status", { ...this.target, reservation_ids: guests.slice(0, 60).map((b) => b.id) }, { cache: false })).status || {};
    } catch (e) { status = {}; }
    // Offene Gäste nach oben (stabil: innerhalb bleibt die Reihenfolge laufend/kommend/vergangen)
    guests.sort((a, b) => (status[b.id]?.offen ? 1 : 0) - (status[a.id]?.offen ? 1 : 0));
    return { apt, guests, status };
  }
  async select(id) {
    this.setState({ sel: id, thread: null, loadingThread: true, draft: "", sug: null });
    try {
      const [d, a] = await Promise.all([
        this.store.ws("smoobu/booking", { ...this.target, reservation_id: id }, { cache: false }),
        this.store.ws("smoobu/assistant/state", this.target, { cache: false }).catch(() => null),
      ]);
      const sug = a?.vorschlaege?.find((v) => v.buchung_id === id && v.status === "offen") || null;
      // Status aus dem frischen Verlauf übernehmen: offen nur, wenn die neueste sichtbare Nachricht
      // VOM Gast ist (typ 1) und nicht als „keine Antwort nötig“ markiert wurde (erledigt_id, v1.14.0)
      if (this._data?.status) this._data.status[id] = threadStatus(d, this._data.status[id]);
      if (this._state.sel === id) this.setState({ thread: d, loadingThread: false, sug, draft: sug?.antwort || "",
        ai: !!a, aiAllowed: !!a?.ki_erlaubt, aiReason: a?.ki_sperre || "" });
    } catch (e) { this.setState({ thread: { fehler: e.message || String(e), nachrichten: [] }, loadingThread: false }); }
  }
  async noReply(id, done = true) {
    try {
      const r = await this.store.ws("smoobu/message_done", { ...this.target, reservation_id: id, done }, { cache: false });
      if (this._data?.status) this._data.status[id] = r.status;
      this.store.messagesChanged(); // Zähler am Reiter „Nachrichten“ sofort mitziehen
      if (this._state.sel === id && done) this.setState({ sug: null });
      toast(t(done ? "Ohne Antwort erledigt" : "Gespeichert"));
      this.render();
    } catch (e) { toast(`${t("Fehler")}: ${e.message || e}`); }
  }
  async aiSuggest() {
    if (!this._state.aiAllowed) { toast(this._state.aiReason || t("KI in den Integrationsoptionen deaktiviert")); return; }
    const anlass = this.$('[data-k="anlass"]')?.value || "antwort";
    this.setState({ thinking: true });
    try {
      const sug = await this.store.ws("smoobu/assistant/suggest", { ...this.target, reservation_id: this._state.sel, anlass }, { cache: false });
      this.setState({ sug, draft: sug.antwort, thinking: false });
    } catch (e) { this.setState({ thinking: false }); toast(`${t("Fehler")}: ${e.message || e}`); }
  }
  body({ apt, guests, status = {} }) {
    const s = this._state;
    const entityId = this._config.message_entity || Object.keys(this._hass.states).find((e) => e.startsWith("sensor.") && e.endsWith("letzte_gastenachricht"));
    const last = entityId ? this._hass.states[entityId] : null;
    // Ohne Leerraum zwischen den Tags: .last nutzt white-space: pre-wrap
    // Nur echte Gästenachrichten zeigen (alte Stände mit absender „host“ ausblenden, v1.14.0)
    const lastHtml = last && last.attributes.text && last.attributes.absender !== "host" ? `<div class="last" data-rid="${esc(last.attributes.buchungs_id || "")}">` +
      `<div class="sub">${t("Nachrichten")} · ${esc(last.attributes.gast || "")} · ${fdate(last.attributes.empfangen, DT_FMT)}</div>` +
      `${msgHtml(String(last.attributes.text).slice(0, 2000))}</div>` : "";
    const openCount = guests.filter((b) => status[b.id]?.offen).length;
    const items = guests.map((b) => { const op = !!status[b.id]?.offen;
      return `<div class="item ${s.sel === b.id ? "on" : ""} ${op ? "open" : ""}" data-rid="${b.id}">
      <span class="dot" style="background:${colorOf(apt, b.kanal)}"></span><div class="grow"><b>${esc(b.gast)}</b>${b.hund ? " 🐕" : ""}${this.code(b)}
      <div class="sub">${fdate(b.anreise)} – ${fdate(b.abreise)} · ${t(b.status)}</div>
      ${op ? `<div class="iact"><span class="pending" style="margin:0">💬 ${t("Antwort offen")}</span><button class="btn flat mini" data-noreply="${b.id}" title="${t("Keine Antwort nötig")}">✓ ${t("Keine Antwort nötig")}</button></div>` : ""}</div></div>`; }).join("");
    const th = s.thread;
    const msgs = th ? newestFirst(th.nachrichten).map((m) => `<div class="msg ${Number(m.typ) === 2 ? "out" : ""}"><div class="h">${dirLabel(m)} ${m.zeit ? esc(fdate(m.zeit, DT_FMT)) : ""} ${m.betreff ? "· " + esc(m.betreff) : ""}</div>${msgHtml(m.text)}</div>`).join("") : "";
    const right = !s.sel ? `<div class="pick">💬<br>${t("Gast in der Liste auswählen, um den Verlauf zu lesen und zu antworten.")}</div>`
      : s.loadingThread ? `<div class="empty">${t("Laden …")}</div>`
      : `${th?.fehler ? `<div class="err">${esc(th.fehler)}</div>` : ""}
        <div class="row"><b class="grow">${esc(th?.buchung?.gast || "")}</b><button class="btn flat" data-act="detail">${t("Details")}</button></div>
        ${noReplyHtml(status[s.sel], s.sel)}
        <div class="msgs">${msgs || `<div class="muted">${t("keine")}</div>`}</div>
        ${sugHtml(s.sug)}
        ${can("antworten", this.target.apartment_id) ? `<textarea data-k="msg" placeholder="${t("Antworten")} …" style="margin-top:8px;min-height:140px">${esc(s.draft || "")}</textarea>
        <div class="row">${aiCtlHtml(s.ai, s.aiAllowed, s.aiReason, s.thinking)}
          <span class="grow"></span><button class="btn" data-act="send">✉ ${t("Senden")}</button></div>` : `<div class="sub">🔒 ${t("Antworten nur mit dem Recht „Antworten“")}</div>`}`;
    return `<div class="head"><h2>${esc(this._config.title || t("Posteingang"))}</h2>${openCount ? `<span class="opencount">💬 ${openCount} ${t("warten auf Antwort")}</span>` : ""}</div>${lastHtml}
      <div class="wrap ${s.sel ? "" : "nosel"}"><div>${items || `<div class="empty">${t("Keine Daten")}</div>`}</div><div class="right">${right}</div></div>`;
  }
  bind(root) {
    root.querySelectorAll("[data-rid]").forEach((el) => el.addEventListener("click", () => el.dataset.rid && this.select(Number(el.dataset.rid))));
    // „Keine Antwort nötig“ / Rückgängig – stopPropagation, damit der Klick nicht zusätzlich den Gast auswählt
    root.querySelectorAll("[data-noreply]").forEach((el) => el.addEventListener("click", (e) => { e.stopPropagation(); this.noReply(Number(el.dataset.noreply), true); }));
    root.querySelectorAll("[data-undo]").forEach((el) => el.addEventListener("click", (e) => { e.stopPropagation(); this.noReply(Number(el.dataset.undo), false); }));
    root.querySelector('[data-act="detail"]')?.addEventListener("click", () => this.openBooking(this._state.sel));
    root.querySelector('[data-act="ai"]')?.addEventListener("click", () => this.aiSuggest());
    root.querySelector('[data-k="msg"]')?.addEventListener("input", (e) => { this._state.draft = e.target.value; });
    root.querySelector('[data-act="send"]')?.addEventListener("click", async () => {
      const text = (this.$('[data-k="msg"]')?.value || "").trim();
      if (!text) return;
      if (/\[OFFEN/i.test(text)) { toast("Bitte zuerst die Stellen [OFFEN: …] ergänzen"); return; }
      if (!(await confirmDialog(`${t("Senden")} ${t("an den Gast")}?`))) return;
      try {
        // Über den Assistenten senden → Antwort wird als Lernbeispiel gespeichert
        await this.store.ws("smoobu/assistant/send", { ...this.target, reservation_id: this._state.sel, text }, { cache: false });
        this.store.invalidate();
        toast(t("Gesendet"));
        this.select(this._state.sel);
      } catch (e) { toast(`${t("Fehler")}: ${e.message || e}`); }
    });
  }
  onHass() {
    // Neue Gästenachricht (Sensor) → Anzeige oben aktualisieren, ohne Neuladen der Liste
    const id = this._config.message_entity || "";
    const st = id ? this._hass.states[id] : null;
    const stamp = st?.last_changed;
    if (stamp && stamp !== this._lastMsg) { this._lastMsg = stamp; if (this._data) this.render(); }
  }
}


// ===========================================================================
// KI-Assistent: Wissensdatenbank, Lernbeispiele, offene Vorschläge
// ===========================================================================
const INTENT_LABEL = { frage: "Frage", spaete_anreise: "Späte Anreise", frueher_checkin: "Früher Check-in",
  spaeter_checkout: "Später Check-out", problem_dringend: "Problem", dank: "Dank", buchungsanfrage: "Buchungsanfrage",
  stornierung: "Stornierung", sonstiges: "Sonstiges" };
class SmoobuAssistantCard extends SmoobuCard {
  static defaults = { title: "" };
  static initialState = () => ({ tab: "wissen", edit: null, filter: "", editSug: null });
  static css = `
    .tabs { display: flex; gap: 6px; flex-wrap: wrap; margin: 8px 0 12px; }
    .kn { border: 1px solid var(--sm-line); border-radius: var(--sm-rs); padding: 12px 14px; margin-bottom: 8px; }
    .kn.vorschlag { border-color: var(--sm-warn); background: color-mix(in srgb, var(--sm-warn) 8%, transparent); }
    .kn.aus { opacity: .75; }
    .kn .row { gap: 8px; } @media (max-width: 700px) { .grid { grid-template-columns: repeat(3, minmax(0, 1fr)); } .kn .btn.flat { padding: 7px 11px; } }
    .kn .t { font-weight: 600; } .kn .x { white-space: pre-wrap; font-size: .88rem; margin-top: 4px; }
    .kn input[data-f="thema"] { width: 100%; box-sizing: border-box; margin-bottom: 6px; }
    .ex { border-bottom: 1px solid var(--sm-line); padding: 8px 0; font-size: .85rem; }
    .ex .g { color: var(--sm-muted); white-space: pre-wrap; } .ex .a { white-space: pre-wrap; margin-top: 4px; }
    .prog { height: 6px; border-radius: 3px; background: var(--sm-line); overflow: hidden; margin-top: 6px; }
    .prog > div { height: 100%; background: var(--sm-accent); }
    .btn[disabled].locked { opacity: .45; cursor: not-allowed; }
    .lockinfo { margin-top: 8px; padding: 10px 14px; border-radius: var(--sm-rs); font-size: .86rem;
      background: var(--sm-surf2); border-left: 4px solid var(--sm-muted); }
  `;
  async load() {
    const st = await this.store.ws("smoobu/assistant/state", this.target, { cache: false });
    // Import läuft im Hintergrund → Fortschritt alle 3 s nachladen
    clearTimeout(this._poll);
    if (st.import?.laeuft) this._poll = setTimeout(() => this._reload(), 3000);
    return { st };
  }
  disconnectedCallback() { clearTimeout(this._poll); super.disconnectedCallback(); }
  knowledge(st) {
    const f = this._state.filter.toLowerCase();
    const order = { vorschlag: 0, aktiv: 1, aus: 2 };
    const items = st.wissen.filter((w) => !f || `${w.thema} ${w.text}`.toLowerCase().includes(f))
      .sort((a, b) => order[a.status] - order[b.status] || a.thema.localeCompare(b.thema));
    const ed = this._state.edit;
    const row = (w) => ed === w.id ? `<div class="kn" data-id="${w.id}">
        <input data-f="thema" value="${esc(w.thema)}" placeholder="Thema">
        <textarea data-f="text" placeholder="Fakt / Antwortbaustein">${esc(w.text)}</textarea>
        <div class="row"><label><input type="checkbox" data-f="vertraulich" ${w.vertraulich ? "checked" : ""}> vertraulich (nicht an die KI)</label>
          <select data-f="status">${["aktiv", "vorschlag", "aus"].map((x) => `<option value="${x}" ${x === w.status ? "selected" : ""}>${t(KSTATUS_LABEL[x])}</option>`).join("")}</select>
          <span class="grow"></span><button class="btn flat" data-a="cancel">${t("Abbrechen")}</button><button class="btn" data-a="save">${t("Speichern")}</button></div></div>`
      : `<div class="kn ${w.status}" data-id="${w.id}"><div class="row"><span class="t grow">${esc(w.thema)}${w.vertraulich ? " 🔒" : ""}</span>
          ${w.status === "vorschlag" ? `<span class="badge warn">${t("Vorschlag")} · ${esc(t(SOURCE_LABEL[w.quelle] || w.quelle))}</span><button class="btn" data-a="ok">✓ Freigeben</button>` : `<span class="badge">${t(KSTATUS_LABEL[w.status] || w.status)}</span>`}
          <button class="btn flat" data-a="edit" title="${t("Bearbeiten")}" aria-label="${t("Bearbeiten")}: ${esc(w.thema)}">✎</button><button class="btn flat" data-a="del" title="${t("Löschen")}" aria-label="${t("Löschen")}: ${esc(w.thema)}">🗑</button></div>
          <div class="x">${esc(w.text) || '<span class="muted">(noch kein Text – bitte ergänzen)</span>'}</div></div>`;
    return `<div class="toolbar"><input type="search" data-k="filter" placeholder="${t("Suche")}" value="${esc(this._state.filter)}" style="flex:1">
      <button class="btn" data-a="new">+ Eintrag</button></div>${ed === "neu" ? row({ id: "neu", thema: "", text: "", status: "aktiv" }) : ""}
      ${items.map(row).join("") || `<div class="empty">${t("Keine Daten")}</div>`}`;
  }
  body({ st }) {
    const tab = this._state.tab;
    const imp = st.import || {};
    const pct = imp.buchungen ? Math.round((imp.fertig / imp.buchungen) * 100) : 0;
    const head = `<div class="head"><h2>${esc(this._config.title || "Assistent")}</h2>
        ${st.ki_erlaubt === false ? `<span class="badge bad" title="${esc(st.ki_sperre || "")}">🔒 ${t("KI gesperrt")}</span>`
          : `<span class="badge ${st.aktiv ? "good" : "bad"}" title="Automatische Antwortvorschläge">${st.aktiv ? "aktiv" : "aus"}</span>`}
        <span class="badge" title="${esc(st.ki || "")}">${esc((st.ki && this._hass?.states[st.ki]?.attributes?.friendly_name) || st.ki || t("keine KI"))}</span></div>
      ${st.ki_erlaubt === false ? `<div class="lockinfo">🔒 ${esc(st.ki_sperre || t("KI in den Integrationsoptionen deaktiviert"))}.
        Wissensdatenbank, Lernen, Import und Tagesbriefing funktionieren weiter – es gehen keine Daten an einen KI-Anbieter.</div>` : ""}
      ${st.fehler && st.ki_erlaubt !== false ? `<div class="err">Letzter Fehler: ${esc(st.fehler)}</div>` : ""}
      <div class="grid" style="margin-top:8px">
        ${tile("Offene Vorschläge", num(st.offen.length))}
        ${tile("Wissen", num(st.wissen.filter((w) => w.status === "aktiv").length), `${st.wissen.filter((w) => w.status === "vorschlag").length} zur Freigabe`)}
        ${tile("Lernbeispiele", num(st.beispiele_anzahl))}
      </div>
      <div class="tabs">${[["wissen", "📚 Wissen"], ["vorschlaege", "✨ Vorschläge"], ["beispiele", "🎓 Gelernt"], ["profil", `🧠 Profil${st.profil?.vorschlag ? " •" : ""}`], ["import", "⬇ Import"]]
        .map(([k, l]) => `<button class="chip" data-tab="${k}" aria-pressed="${tab === k}">${l}</button>`).join("")}</div>`;
    let body = "";
    if (tab === "wissen") body = this.knowledge(st);
    if (tab === "vorschlaege") body = st.vorschlaege.map((v) => `<div class="ex click" data-bid="${v.buchung_id}">
        <div class="row"><b class="grow">${esc(v.gast || v.buchung_id)}</b>${v.dringend ? '<span class="badge bad">dringend</span>' : ""}
        <span class="badge">${esc(INTENT_LABEL[v.absicht] || v.absicht)}</span><span class="badge ${v.status === "offen" ? "warn" : ""}">${esc(t(SSTATUS_LABEL[v.status] || v.status))}</span>
        <span class="sub">${fdate(v.erstellt, DT_FMT)}</span></div>
        ${v.gastnachricht ? `<div class="g">„${esc(v.gastnachricht.slice(0, 300))}“</div>` : ""}
        ${this._state.editSug === v.buchung_id
          // v1.17.0: Vorschlag direkt hier bearbeiten und senden
          ? `<textarea data-k="sugtext" rows="8" style="width:100%;box-sizing:border-box">${esc(v.antwort)}</textarea>
             <div class="row" style="margin-top:6px"><button class="btn" data-sa="send" data-rid="${v.buchung_id}">📤 ${t("Senden")}</button>
             <button class="btn flat" data-sa="cancel" data-rid="${v.buchung_id}">${t("Abbrechen")}</button></div>`
          : `<div class="a">➜ ${esc(v.antwort)}</div>`}
        <div class="row" style="margin-top:6px;gap:6px">
          ${v.status === "offen" && this._state.editSug !== v.buchung_id ? `<button class="btn" data-sa="edit" data-rid="${v.buchung_id}">✏️ ${t("Bearbeiten & senden")}</button>
            <button class="btn flat" data-sa="ignore" data-rid="${v.buchung_id}">${t("Ignorieren")}</button>` : ""}
          <span class="grow"></span><button class="btn flat" data-sa="delete" data-rid="${v.buchung_id}" title="${t("Löschen")}">🗑</button></div></div>`).join("")
      || `<div class="empty">${t("Keine Daten")}</div>`;
    if (tab === "beispiele") body = st.beispiele.slice(0, 60).map((b) => `<div class="ex"><div class="row"><span class="badge">${esc(t(SOURCE_LABEL[b.quelle] || b.quelle))}</span>
        <span class="sub grow">${esc(chn(b.kanal))} · ${esc(b.sprache || "")}</span><button class="btn flat" data-del-ex="${b.id}">🗑</button></div>
        ${b.gast ? `<div class="g">Gast: ${esc(b.gast.slice(0, 300))}</div>` : ""}<div class="a">Ihr: ${esc(b.antwort.slice(0, 500))}</div></div>`).join("")
      || `<div class="empty">Noch nichts gelernt – Verlauf importieren oder Antworten senden.</div>`;
    if (tab === "luecken") body = st.luecken.map((g) => `<div class="ex"><b>${fdow(g.von)} – ${fdow(g.bis)}</b> · ${g.naechte} N. frei,
        Mindestaufenthalt ${g.mindestaufenthalt} → nicht buchbar${g.preis_vorschlag ? ` · Last-Minute-Vorschlag ${g.preis} → ${g.preis_vorschlag} €` : ""}
        <div class="sub">Im Belegungsplan markieren und „Preis setzen“ (Mindestaufenthalt ${g.naechte}).</div></div>`).join("")
      || `<div class="empty">Keine nicht buchbaren Lücken in den nächsten 30 Tagen.</div>`;
    // v1.22.0b1: Stil- und Entscheidungsprofil (wöchentlich aus euren Antworten, erst nach Bestätigung genutzt)
    if (tab === "profil") {
      const P = st.profil || {}, V = P.vorschlag, runs = (P.laeufe || []).slice().reverse();
      const tok = (r) => `≈ ${num(Math.round((r.zeichen_ein || 0) / 4))} + ${num(Math.round((r.zeichen_aus || 0) / 4))} Tokens`;
      body = `<p class="sub">${t("Auf Knopfdruck – oder, wenn eingeschaltet, alle 3 Monate – wertet die KI eure neuen Antworten aus und überarbeitet dieses Profil: Stil (Anrede, Ton, Länge, Gruß), Entscheidungen (wann ihr ja oder nein sagt) und Zusammenhänge. Neue Fakten landen als Vorschlag im Wissen. Ein neues Profil nutzt der Assistent erst, wenn ihr es übernehmt.")}
          ${P.an === false ? ` <b>${t("Automatische Auswertung alle 3 Monate ist aus (Einstellungen → KI-Assistent).")}</b>` : ""}</p>
        ${planLine(P.plan, P.plan?.grund ? "" : ` · ${num(P.plan?.neue_antworten || 0)} ${t("neue Antworten")}${(P.plan?.neue_antworten || 0) < (P.plan?.mindestens || 3) ? ` (${t("mindestens")} ${P.plan?.mindestens || 3} – ${t("sonst wird übersprungen")})` : ""}`)}
        ${V ? `<div class="ex" style="border-color:var(--sm-warn)"><div class="row"><b class="grow">${t("Neuer Vorschlag")} · ${fdate(V.zeit, DT_FMT)}</b></div>
          ${V.aenderungen ? `<div class="sub">${esc(V.aenderungen)}</div>` : ""}<div class="a" style="white-space:pre-wrap">${esc(V.text)}</div>
          <div class="row" style="gap:6px;margin-top:6px"><button class="btn" data-pa="ok">✓ ${t("Übernehmen")}</button><button class="btn flat" data-pa="nein">${t("Verwerfen")}</button></div></div>` : ""}
        <h3>${t("Aktives Profil")}</h3>
        <textarea data-k="profiltext" rows="12" style="width:100%;box-sizing:border-box" placeholder="${esc(t("Noch kein Profil – „Jetzt auswerten“ oder selbst schreiben."))}">${esc(P.aktiv || "")}</textarea>
        <div class="row" style="gap:6px;margin-top:6px"><button class="btn flat" data-pa="text">${t("Speichern")}</button><span class="grow"></span>
          ${st.ki_erlaubt === false ? "" : `<button class="btn" data-pa="run" ${this._state.busy ? "disabled" : ""}>${this._state.busy ? "⏳ KI arbeitet …" : `🧠 ${t("Jetzt auswerten")}`}</button>`}</div>
        ${runs.length ? `<h3>${t("Letzte Läufe")}</h3>${runs.slice(0, 8).map((r) => `<div class="sub">${fdate(r.zeit, DT_FMT)} · ${r.uebersprungen ? t("übersprungen (zu wenig neue Antworten)") : `${r.beispiele} ${t("Antworten")} · ${r.fakten || 0} ${t("neue Fakten")} · ${tok(r)}`}</div>`).join("")}` : ""}`;
    }
    if (tab === "import") body = `<p class="sub">1. Verlauf importieren: lädt die Nachrichten eurer Gästebuchungen (2 Jahre) und speichert jede eurer Antworten
        mit der Gästenachricht davor als Lernbeispiel. 2. Wissen erzeugen: die KI liest eure Vorlagen und Antworten und schlägt
        Wissenseinträge vor (Status „Vorschlag“, ihr gebt sie frei). Zugangscodes werden dabei nicht übernommen.</p>
      <div class="row"><button class="btn" data-a="import" ${imp.laeuft ? "disabled" : ""}>⬇ Verlauf importieren</button>
        ${st.ki_erlaubt === false
          ? `<button class="btn locked" disabled title="${esc(st.ki_sperre || t("KI in den Integrationsoptionen deaktiviert"))}">🔒 📚 Wissen erzeugen</button>`
          : `<button class="btn" data-a="wissen" ${this._state.busy ? "disabled" : ""}>${this._state.busy ? "⏳ KI arbeitet …" : "📚 Wissen erzeugen"}</button>`}</div>
      ${imp.buchungen ? `<div class="sub" style="margin-top:8px">${imp.laeuft ? "Läuft" : "Fertig"}: ${imp.fertig}/${imp.buchungen} Buchungen ·
        ${imp.beispiele} neue Beispiele${imp.fehler ? ` · ${imp.fehler} Fehler` : ""}${st.vorlagen?.length ? ` · ${st.vorlagen.length} Vorlagen erkannt` : ""}</div>
        <div class="prog"><div style="width:${pct}%"></div></div>` : ""}`;
    return head + body;
  }
  bind(root) {
    root.querySelectorAll("[data-tab]").forEach((el) => el.addEventListener("click", () => this.setState({ tab: el.dataset.tab, edit: null })));
    root.querySelectorAll("[data-pa]").forEach((el) => el.addEventListener("click", async () => {
      const a = el.dataset.pa;
      try {
        if (a === "run") {
          this.setState({ busy: true });
          const r = await this.store.ws("smoobu/assistant/job", { ...this.target, job: "profil" }, { cache: false });
          this._state.busy = false;
          toast(r.lauf?.uebersprungen ? t("Keine neuen Antworten") : t("Neuer Profil-Vorschlag erstellt"));
        } else {
          const arg = a === "text" ? (this.$('[data-k="profiltext"]')?.value || "") : undefined;
          await this.store.ws("smoobu/assistant/job", { ...this.target, job: `profil_${a}`, ...(arg !== undefined ? { arg } : {}) }, { cache: false });
          toast(t(a === "nein" ? "Verworfen" : "Gespeichert"));
        }
        this._reload();
      } catch (e) { this._state.busy = false; toast(`${t("Fehler")}: ${e.message || e}`); this.render(); }
    }));
    const f = root.querySelector('[data-k="filter"]');
    f?.addEventListener("input", () => { const p = f.selectionStart; this.setState({ filter: f.value }); const n = this.$('[data-k="filter"]'); n.focus(); n.setSelectionRange(p, p); });
    root.querySelectorAll("[data-bid]").forEach((el) => el.addEventListener("click", (e) => {
      // Klicks auf Buttons/Textfeld im Vorschlag öffnen nicht die Buchung
      if (e.target.closest("button, textarea")) return;
      this.openBooking(Number(el.dataset.bid));
    }));
    // v1.17.0: Vorschläge bearbeiten & senden, ignorieren, löschen
    root.querySelectorAll("[data-sa]").forEach((el) => el.addEventListener("click", async (e) => {
      e.stopPropagation();
      const rid = Number(el.dataset.rid), act = el.dataset.sa;
      try {
        if (act === "edit") return this.setState({ editSug: rid });
        if (act === "cancel") return this.setState({ editSug: null });
        if (act === "send") {
          const text = (this.$('[data-k="sugtext"]')?.value || "").trim();
          if (!text) return;
          if (/\[OFFEN/i.test(text)) { toast("Bitte zuerst die Stellen [OFFEN: …] ergänzen"); return; }
          if (!(await confirmDialog(`${t("Senden")} ${t("an den Gast")}?`))) return;
          await this.store.ws("smoobu/assistant/send", { ...this.target, reservation_id: rid, text }, { cache: false });
          toast(t("Gesendet"));
        } else if (act === "ignore") {
          await this.store.ws("smoobu/assistant/delete", { ...this.target, kind: "ignorieren", item_id: String(rid) }, { cache: false });
        } else if (act === "delete") {
          if (!(await confirmDialog(`${t("Vorschlag löschen")}?`))) return;
          await this.store.ws("smoobu/assistant/delete", { ...this.target, kind: "vorschlag", item_id: String(rid) }, { cache: false });
        }
        this._state.editSug = null;
        this.store.messagesChanged();
        this._reload();
      } catch (err) { toast(`${t("Fehler")}: ${err.message || err}`); }
    }));
    root.querySelectorAll("[data-del-ex]").forEach((el) => el.addEventListener("click", async () => {
      await this.store.ws("smoobu/assistant/delete", { ...this.target, kind: "beispiel", item_id: el.dataset.delEx }, { cache: false });
      this._reload();
    }));
    root.querySelectorAll("[data-a]").forEach((el) => el.addEventListener("click", () => this.act(el.dataset.a, el.closest("[data-id]"))));
  }
  async act(a, box) {
    const id = box?.dataset.id;
    const save = (item) => this.store.ws("smoobu/assistant/knowledge", { ...this.target, item }, { cache: false });
    try {
      if (a === "new") return this.setState({ edit: "neu" });
      if (a === "edit") return this.setState({ edit: id });
      if (a === "cancel") return this.setState({ edit: null });
      if (a === "save") {
        const v = (k) => box.querySelector(`[data-f="${k}"]`);
        const item = { thema: v("thema").value.trim(), text: v("text").value.trim(), status: v("status").value, vertraulich: v("vertraulich").checked };
        if (!item.thema) return toast("Thema fehlt");
        await save(id === "neu" ? item : { ...item, id });
        this._state.edit = null;
      } else if (a === "ok") await save({ id, status: "aktiv" });
      else if (a === "del") {
        if (!(await confirmDialog("Eintrag löschen?"))) return;
        await this.store.ws("smoobu/assistant/delete", { ...this.target, kind: "wissen", item_id: id }, { cache: false });
      } else if (a === "import") {
        await this.store.ws("smoobu/assistant/job", { ...this.target, job: "import" }, { cache: false });
        toast("Import gestartet");
      } else if (a === "wissen") {
        this.setState({ busy: true });
        const r = await this.store.ws("smoobu/assistant/job", { ...this.target, job: "wissen" }, { cache: false });
        this._state.busy = false;
        toast(`${r.neu} Wissensvorschläge erzeugt`);
        this._state.tab = "wissen";
      }
      this._reload();
    } catch (e) { this._state.busy = false; toast(`${t("Fehler")}: ${e.message || e}`); this.render(); }
  }
}

// ===========================================================================
// Statistik-Werkbank (Teilschritt 2): custom:smoobu-stats-card
// ===========================================================================
// Eine Karte für die Seite „smoobu-statistik“. Daten aus smoobu/stats (Baukasten-
// Abfrage + Pace-Modell, stats.py) und für freie Nächte aus smoobu/analytics.
// Aufbau: Aussage-Satz → Filterleiste (sticky) → Modul 1 Kennzahlenleiste (+ Fokus-
// Verlauf) → Modul 2 Buchungstempo/Prognose → Modul 3 Saison-Matrix.
// Weitere Module (4–11, Baukasten) folgen in den Teilschritten 3 und 4.
//
// Statistik-Regeln (Konzept 16.11.2026): Median für Vorlauf, n bei jeder Zahl,
// n < 5 blass („wenig Daten“), Prognose als Spanne, eine y-Achse je Diagramm,
// immer Legende oder Direktbeschriftung.
//
// Entscheidungen:
// - Eigene SVG-Grafiken statt ApexCharts (wie alle Smoobu-Karten: kein Build, keine
//   Abhängigkeit, Farben aus dem Design A).
// - Werkbank/Einfach je Gerät (localStorage), Standard nach Fensterbreite: < 700 px Einfach.
// - Vergleich „Stichtag Vorjahr“ rechnet mit dem Buchungsstand vor genau einem Jahr
//   (smoobu/stats `as_of`), sonst wäre ein laufender Zeitraum gegen ein fertiges Vorjahr
//   immer schlechter.
// - Die Pace-Kurve arbeitet mit Umsatz brutto (Pace-Modell im Backend). Die Fokus-Kennzahl
//   aus der Kennzahlenleiste steuert den großen Verlauf direkt unter der Leiste und – wo
//   möglich – die Saison-Matrix.
const STATS_MODE_KEY = "smoobu-statistik-modus";
// Kennzahlenleiste: id = Kennzahl aus stats.MEASURES; pp = Veränderung in Prozentpunkten;
// invert = höher ist schlecht
const STATS_KPIS = [
  { id: "umsatz", label: "Umsatz", hint: "Umsatz, anteilig nach Nächten" },
  { id: "auslastung", label: "Auslastung", pp: true, hint: "Belegte Nächte ÷ verfügbare Nächte (gesperrte Nächte zählen nicht als verfügbar)" },
  { id: "adr", label: "ADR", hint: "Ø Umsatz je belegter Nacht" },
  { id: "revpar", label: "RevPAR", hint: "Umsatz je verfügbarer Nacht = ADR × Auslastung" },
  { id: "netto_revpar", label: "Erlös-RevPAR", hint: "Erlös (nach Provision und Gebühren) je verfügbarer Nacht" },
  { id: "vorlauf", label: "Vorlauf", hint: "Median der Tage zwischen Buchung und Anreise (Anreisen im Zeitraum)" },
  { id: "stornoquote", label: "Stornoquote", pp: true, invert: true, hint: "Stornos ÷ alle Buchungen mit Anreise im Zeitraum" },
];
const STATS_EINFACH = ["umsatz", "auslastung", "adr", "stornoquote"];
const MATRIX_MEASURES = [["auslastung", "Auslastung"], ["umsatz", "Umsatz"], ["adr", "ADR"], ["revpar", "RevPAR"], ["netto", "Erlös"], ["db", "DB"]];
const PERIOD_TYPES = [["monat", "Monat"], ["quartal", "Quartal"], ["saison", "Saison"], ["jahr", "Jahr"], ["frei", "Frei"]];
const PERIOD_MONTHS = { monat: 1, quartal: 3, saison: 3, jahr: 12 };
const STATS_COMPARE = [["stichtag", "Stichtag Vorjahr"], ["vorjahr", "Ganzes Vorjahr"], ["vorperiode", "Vorperiode"]];
const RASTER = [["auto", "Auto"], ["woche", "Woche"], ["monat", "Monat"]];
const MONTHS_SHORT = ["Jan", "Feb", "Mär", "Apr", "Mai", "Jun", "Jul", "Aug", "Sep", "Okt", "Nov", "Dez"];
// v1.18.0 (Wunsch Betreiber 20.11.2026): Saisons einstellbar (Einstellungen → Allgemein, Backend seasons.py).
// SEASONS = [{ name, start (1–12) }] nach Startmonat sortiert; jede Saison läuft bis vor den Start der nächsten,
// die letzte über den Jahreswechsel. Standard = bisher (Winter Dez–Feb, Frühling Mär–Mai, Sommer Jun–Aug, Herbst Sep–Nov).
const DEFAULT_SEASONS = [{ name: "Frühling", start: 3 }, { name: "Sommer", start: 6 }, { name: "Herbst", start: 9 }, { name: "Winter", start: 12 }];
let SEASONS = DEFAULT_SEASONS;
function setSeasons(list) { SEASONS = [...list].map((x) => ({ name: String(x.name), start: Number(x.start) })).sort((a, b) => a.start - b.start); }
// Saison zu einem Monat (0-basiert): Index in SEASONS und Länge in Monaten
function seasonOf(m0) {
  const m = m0 + 1;
  let i = SEASONS.length - 1;
  for (let j = 0; j < SEASONS.length; j++) if (SEASONS[j].start <= m) i = j;
  return i;
}
const seasonLen = (i) => ((SEASONS[(i + 1) % SEASONS.length].start - SEASONS[i].start + 12) % 12) || 12;
// „Dez–Feb“ bzw. „Jun“ (eine Saison über einen Monat)
function seasonSpan(i) {
  const a = SEASONS[i].start - 1, n = seasonLen(i), b = (a + n - 1) % 12;
  return n === 1 ? t(MONTHS_SHORT[a]) : `${t(MONTHS_SHORT[a])}–${t(MONTHS_SHORT[b])}`;
}

// Beginn des Zeitraums, der `d` enthält (Saison: einstellbare SEASONS, ggf. im Vorjahr begonnen)
function statsStart(type, d) {
  const y = d.getFullYear(), m = d.getMonth();
  if (type === "monat") return new Date(y, m, 1);
  if (type === "quartal") return new Date(y, m - (m % 3), 1);
  if (type === "saison") { const st = SEASONS[seasonOf(m)].start - 1; return new Date(st > m ? y - 1 : y, st, 1); }
  return new Date(y, 0, 1);
}
// Länge eines Zeitraums ab Beginn `a` in Monaten (Saisons sind unterschiedlich lang)
const periodMonths = (type, a) => (type === "saison" ? seasonLen(seasonOf(a.getMonth())) : PERIOD_MONTHS[type]);
// Zeitraum [start, ende) aus dem Kartenzustand
function statsRange(s, todayIso) {
  if (s.ptype === "frei") {
    const a = s.from ? D(s.from) : new Date(D(todayIso).getFullYear(), 0, 1);
    const b = s.to ? addDays(D(s.to), 1) : addDays(D(todayIso), 1);
    return b > a ? [a, b] : [a, addDays(a, 1)];
  }
  const a = statsStart(s.ptype, D(s.anchor || todayIso));
  return [a, addMonths(a, periodMonths(s.ptype, a))];
}
// Vergleichszeitraum + Stichtag (nur „Stichtag Vorjahr“)
function statsCompare(s, [a, b], todayIso) {
  const yearBack = (d) => new Date(d.getFullYear() - 1, d.getMonth(), d.getDate());
  if (s.compare === "vorperiode") {
    if (s.ptype === "frei") { const n = Math.round((b - a) / 86400000); return { range: [addDays(a, -n), a], asOf: null }; }
    // Vorperiode = der unmittelbar vorangehende Zeitraum (bei Saisons die vorige Saison, eigene Länge)
    const p = statsStart(s.ptype, addDays(a, -1));
    return { range: [p, a], asOf: null };
  }
  return { range: [yearBack(a), yearBack(b)], asOf: s.compare === "stichtag" ? iso(yearBack(D(todayIso))) : null };
}
// Kurzname: „November 2026“, „Q4 2026“, „Winter 2025/26“, „2026“, „01.03.26 – 31.03.26“
function statsLabel(type, [a, b]) {
  const y = a.getFullYear();
  if (type === "monat") return a.toLocaleDateString(locale(), { month: "long", year: "numeric" });
  if (type === "quartal") return `Q${Math.floor(a.getMonth() / 3) + 1} ${y}`;
  if (type === "saison") {
    const i = seasonOf(a.getMonth());
    const cross = a.getMonth() + seasonLen(i) > 12; // über den Jahreswechsel → „Winter 2025/26“
    return `${t(SEASONS[i].name)} ${y}${cross ? `/${String(y + 1).slice(-2)}` : ""}`;
  }
  if (type === "jahr") return String(y);
  return `${fdate(iso(a))} – ${fdate(iso(addDays(b, -1)))}`;
}
// Wert einer Zelle aus einer stats-Abfrage (eine Zeile „Gesamt“)
const statCell = (res, row = 0) => res?.zeilen?.[row]?.werte?.Gesamt || { wert: null, n: 0 };
const statSeries = (res) => (res?.zeilen || []).map((z) => ({ fach: z.fach, ...(z.werte?.Gesamt || { wert: null, n: 0 }) }));
// Fach-Beschriftung einer Zeit-Dimension: „2026-03“ → „Mär 26“, „2026-W45“ → „KW 45“
function binLabel(fach, long = false) {
  if (/^\d{4}-W\d{2}$/.test(fach)) return `${t("KW")} ${Number(fach.slice(6))}${long ? ` ${fach.slice(0, 4)}` : ""}`;
  if (/^\d{4}-\d{2}$/.test(fach)) return long ? D(`${fach}-01`).toLocaleDateString(locale(), { month: "long", year: "numeric" })
    : `${t(MONTHS_SHORT[Number(fach.slice(5)) - 1])} ${fach.slice(2, 4)}`;
  return fach;
}

// ---- Teilschritte 3/4: Module 4–11, Baukasten, Anordnung je Gerät -------------------------
// Anordnung (Reihenfolge, ausgeblendete Module, eigene Baukasten-Module) je Gerät in localStorage –
// Entscheidung Betreiber: „speichern je Gerät“ (kein Server-Speicher, kein Abgleich zwischen Geräten).
const STATS_LAYOUT_KEY = "smoobu-statistik-layout";
const STATS_BUILTIN = ["kennzahlen", "empfehlung", "deckung", "tempo", "saison", "belegung", "kanaele", "fenster", "buchungszeit", "luecken", "stornos", "gaeste", "ehrentafel", "service", "reinigung", "tabelle"];
const STATS_TITLES = {
  kennzahlen: "Kennzahlen", empfehlung: "Bewertung & Empfehlung", deckung: "Deckungsbeitrag", tempo: "Buchungstempo & Prognose", saison: "Saison-Matrix", belegung: "Belegung nach Wochentag",
  kanaele: "Kanal-Wirtschaftlichkeit", fenster: "Buchungsfenster & Aufenthalt", buchungszeit: "Buchungszeitpunkt", luecken: "Verlorene Nächte", stornos: "Stornos",
  gaeste: "Gäste", ehrentafel: "Ehrentafel", service: "Service", reinigung: "Reinigung", tabelle: "Datentabelle",
};
// Dimensionen des Baukastens (stats.DIMENSIONS) mit Anzeigenamen
const DIM_LABEL = {
  gesamt: "Gesamt", jahr: "Jahr", monat: "Monat", monat_im_jahr: "Monat im Jahr", woche: "Kalenderwoche", wochentag: "Wochentag",
  saison: "Saison", kanal: "Kanal", gruppe: "Direkt/Portal", wohnung: "Wohnung", aufenthalt: "Aufenthalt (Nächte)",
  vorlauf: "Vorlauf (Tage)", personen: "Personen", hund: "Hund", sprache: "Sprache", stammgast: "Stammgast", buchungsmonat: "Buchungsmonat",
  vorlauf_monate: "Vorlauf (Monate)", buchungsmonat_im_jahr: "Buchungsmonat im Jahr",
};
// Summierbare Kennzahlen (Legende zeigt die Summe; bei Quoten/Medianen/Durchschnitten wäre sie sinnlos)
const ADDITIVE = new Set(["umsatz", "netto", "kosten", "naechte", "buchungen", "stornos"]);
const VIEWS = [["balken", "Balken"], ["linie", "Linie"], ["heatmap", "Heatmap"], ["tabelle", "Tabelle"], ["kennzahl", "Kennzahl"]];
// Farben für Aufteilungen ohne feste Kanalfarbe: Akzent + Ersatzpalette (fest je Name)
const seriesColor = (name, dim, i) => (dim === "kanal" ? chColor(name) : i === 0 && dim !== "gruppe"
  ? PAL[DARK ? "dark" : "light"].acc : name === "Direkt" ? chColor("direkt") : name === "Portal" ? chColor("booking.com")
    : CH_FALLBACK[i % CH_FALLBACK.length][DARK ? 1 : 0]);

function statsLayout() {
  let l = {};
  try { l = JSON.parse(lsGet(STATS_LAYOUT_KEY, "{}")) || {}; } catch (e) { l = {}; }
  const custom = Array.isArray(l.custom) ? l.custom.filter((c) => c && c.id && c.measure && c.dimension) : [];
  const known = [...STATS_BUILTIN, ...custom.map((c) => c.id)];
  const order = (Array.isArray(l.order) ? l.order : []).filter((id) => known.includes(id));
  // v1.18.0: „Bewertung & Empfehlung“ direkt nach den Kennzahlen einfügen (statt hinten), auch in gespeicherten Layouts
  if (order.length && !order.includes("empfehlung")) order.splice(order.indexOf("kennzahlen") + 1, 0, "empfehlung");
  // v1.18.0: „Deckungsbeitrag“ direkt nach „Bewertung & Empfehlung“ (bzw. Kennzahlen) einfügen, auch in gespeicherten Layouts
  if (order.length && !order.includes("deckung")) {
    const after = order.includes("empfehlung") ? "empfehlung" : "kennzahlen";
    order.splice(order.indexOf(after) + 1, 0, "deckung");
  }
  // v1.18.0b7: „Ehrentafel“ direkt nach „Gäste“ einfügen, auch in gespeicherten Layouts
  if (order.length && !order.includes("ehrentafel") && order.includes("gaeste")) order.splice(order.indexOf("gaeste") + 1, 0, "ehrentafel");
  // v1.19.0: „Reinigung“ direkt nach „Service“ einfügen, auch in gespeicherten Layouts
  if (order.length && !order.includes("reinigung") && order.includes("service")) order.splice(order.indexOf("service") + 1, 0, "reinigung");
  for (const id of known) if (!order.includes(id)) order.push(id); // neue Module hinten anhängen
  const hidden = (Array.isArray(l.hidden) ? l.hidden : []).filter((id) => known.includes(id));
  // v1.17.1: Datentabelle doppelt die Seite „Buchungen“ (inkl. CSV) → einmalig ausblenden; über ↺ wieder einblendbar
  if ((l.defaults || 0) < 2) {
    if (!hidden.includes("tabelle")) hidden.push("tabelle");
    saveLayout({ ...l, order, hidden, custom, defaults: 2 });
  }
  // defaults mitgeben, sonst blendet ein späteres saveLayout() die bewusst eingeblendete Tabelle wieder aus
  // v1.19.0b10: Module ausgeschalteter Bereiche nicht anzeigen (Reihenfolge bleibt gespeichert)
  const modOk = (id) => !STATS_MODULE[id] || modOn(STATS_MODULE[id]);
  return { order: order.filter(modOk), hidden, custom, defaults: 2 };
}
// v1.18.0 (Rückmeldung Betreiber 20.11.2026: Ehrentafel nach Update wieder verschoben): Anordnung + eigene Module
// liegen jetzt serverseitig im HA-Benutzerprofil (frontend/user_data, je HA-Benutzer). Grund: localStorage gehört nur
// einem Browser/einer App und wird z. B. von der iOS-App gelegentlich geleert → Standard-Anordnung kam zurück.
// localStorage bleibt Zwischenspeicher (statsLayout() bleibt synchron). Ablauf: beim ersten Laden der Karte einmal
// vom Server holen; ist dort noch nichts, die lokale Anordnung einmalig hochladen. Jede Änderung → beide Speicher.
// Alternative verworfen: eigener Store in der Integration (mehr Code, gleiche Wirkung; user_data ist HA-Standard).
const LAYOUT_UD_KEY = "smoobu_statistik_layout";
let layoutHass = null;
let layoutSync = null;
const pushLayout = (l) => layoutHass?.callWS({ type: "frontend/set_user_data", key: LAYOUT_UD_KEY, value: l }).catch(() => {});
function syncStatsLayout(hass) {
  if (layoutSync || !hass?.callWS) return layoutSync || Promise.resolve();
  layoutHass = hass;
  layoutSync = hass.callWS({ type: "frontend/get_user_data", key: LAYOUT_UD_KEY }).then((r) => {
    const v = r?.value;
    if (v && typeof v === "object" && Array.isArray(v.order)) lsSet(STATS_LAYOUT_KEY, JSON.stringify(v));
    else {
      let local = null;
      try { local = JSON.parse(lsGet(STATS_LAYOUT_KEY, "null")); } catch (e) { local = null; }
      if (local && Array.isArray(local.order)) pushLayout(local);
    }
  }).catch(() => { /* ohne frontend/user_data: weiter nur lokal */ });
  return layoutSync;
}
const saveLayout = (l) => { lsSet(STATS_LAYOUT_KEY, JSON.stringify(l)); pushLayout(l); };

// Wert je Einheit eines stats-Ergebnisses formatieren (Baukasten)
function fmtUnit(unit, v, cur, long = false) {
  if (v === null || v === undefined) return "–";
  if (unit === "€") return money(v, cur, long && Math.abs(v) < 1000 ? 2 : 0);
  if (unit === "%") return pct(v, long ? 1 : 0);
  if (unit === "T") return `${num(v)} ${t("Tage")}`;
  if (unit === "N") return `${num(v, v % 1 ? 1 : 0)} ${t("N.")}`;
  return num(v, v % 1 ? 1 : 0);
}

// Waagerechte Balkenliste (HTML): Beschriftung, Balken, Wert, n; n < 5 blass
function hbars(items, { fmt, max = null, note = "" } = {}) {
  const top = max ?? Math.max(1e-9, ...items.map((i) => Math.abs(i.value || 0)));
  return `<div class="hb">${items.map((i) => {
    const w = Math.max(0, Math.min(100, ((i.value || 0) / top) * 100));
    const low = i.n !== undefined && i.n < 5;
    return `<div class="hr${low ? " low" : ""}" data-tip="${esc(i.tip || `${i.label}: ${fmt(i.value)}${i.n !== undefined ? ` · n = ${i.n}` : ""}${low ? ` (${t("wenig Daten")})` : ""}`)}">
      <span class="hl">${i.dot ? `<span class="dot" style="background:${i.dot}"></span>` : ""}${esc(i.label)}</span>
      <span class="ht"><i style="width:${w.toFixed(1)}%;background:${i.color || "var(--sm-accent)"}${i.hatch ? `;background-image:repeating-linear-gradient(135deg, transparent 0 3px, var(--sm-surf) 3px 5px)` : ""}"></i></span>
      <span class="hv">${fmt(i.value)}${i.n !== undefined ? `<em>n = ${i.n}</em>` : ""}</span></div>`;
  }).join("")}${note ? `<div class="sub" style="margin-top:6px">${note}</div>` : ""}</div>`;
}

// Senkrechtes Histogramm (SVG) mit Anzahl über dem Balken, eine y-Achse
function vbars(items, { W = 420, H = 190, fmt = (v) => num(v), color = "var(--sm-accent)", unit = "" } = {}) {
  const L = 34, R = 6, T = 18, B = 26;
  const max = niceMax(Math.max(1, ...items.map((i) => i.value || 0)) * 1.1);
  const n = Math.max(items.length, 1);
  const bw = (W - L - R) / n;
  const y = (v) => T + (H - T - B) * (1 - (v || 0) / max);
  let svg = "";
  for (let g = 0; g <= 2; g++) {
    const v = (max / 2) * g;
    svg += `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" stroke="currentColor" stroke-opacity=".1"/>
      <text x="${L - 5}" y="${y(v) + 4}" text-anchor="end" font-size="10.5" fill="currentColor" fill-opacity=".55">${fmt(v)}</text>`;
  }
  items.forEach((it, i) => {
    const x = L + i * bw;
    const h = Math.max(y(0) - y(it.value), 0);
    svg += `<rect x="${x + bw * 0.14}" y="${y(it.value)}" width="${bw * 0.72}" height="${h}" rx="3" fill="${it.color || color}" fill-opacity="${it.faint ? 0.4 : 0.9}"/>
      <text x="${x + bw / 2}" y="${y(it.value) - 5}" text-anchor="middle" font-size="10.5" font-weight="600" fill="currentColor">${it.value ? fmt(it.value) : ""}</text>
      <text x="${x + bw / 2}" y="${H - 8}" text-anchor="middle" font-size="10.5" fill="currentColor" fill-opacity=".7">${esc(it.label)}</text>
      <rect data-tip="${esc(it.tip || `${it.label}${unit}: ${fmt(it.value)}`)}" x="${x}" y="${T}" width="${bw}" height="${H - T - B}" fill="transparent"/>`;
  });
  return `<svg class="ch" viewBox="0 0 ${W} ${H}" role="img">${svg}</svg>`;
}

// Mehrreihen-Diagramm für den Baukasten: Balken (gestapelt bei Aufteilung) oder Linien, eine y-Achse
function seriesChart({ labels, series, kind, fmt, W = isNarrow() ? 400 : 800, H = 240 }) {
  const L = 60, R = 10, T = 12, B = 28;
  const n = Math.max(labels.length, 1);
  const stacked = kind === "balken";
  const sums = labels.map((_, i) => series.reduce((a, s) => a + Math.max(s.values[i] || 0, 0), 0));
  const max = niceMax(Math.max(1e-9, ...(stacked ? sums : series.flatMap((s) => s.values.map((v) => v || 0)))) * 1.08);
  const y = (v) => T + (H - T - B) * (1 - (v || 0) / max);
  const bw = (W - L - R) / n;
  let svg = "";
  for (let g = 0; g <= 4; g++) {
    const v = (max / 4) * g;
    svg += `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" stroke="currentColor" stroke-opacity=".1"/>
      <text x="${L - 6}" y="${y(v) + 4}" text-anchor="end" font-size="11" fill="currentColor" fill-opacity=".6">${fmt(v)}</text>`;
  }
  const step = Math.ceil(n / Math.max(4, Math.floor(W / 60)));
  const binN = labels.map((_, i) => series.reduce((a, s) => a + (s.n?.[i] ?? 9), 0));
  labels.forEach((lab, i) => {
    const x = L + i * bw;
    if (stacked) {
      let acc = 0;
      for (const s of series) {
        const v = Math.max(s.values[i] || 0, 0);
        if (!v) continue;
        // blass nur, wenn das ganze Fach weniger als 5 Buchungen hat (sonst wären bei Aufteilung fast alle Teile blass)
        svg += `<rect x="${x + bw * 0.16}" y="${y(acc + v)}" width="${bw * 0.68}" height="${Math.max(y(acc) - y(acc + v), 0)}" rx="2"
          fill="${s.color}" fill-opacity="${binN[i] < 5 ? 0.4 : 0.92}"/>`;
        acc += v;
      }
    }
    if (i % step === 0) svg += `<text x="${x + bw / 2}" y="${H - 8}" text-anchor="middle" font-size="11" fill="currentColor" fill-opacity=".7">${esc(lab)}</text>`;
    const tip = `${lab}\n${series.map((s) => `${s.name}: ${fmt(s.values[i])}${s.n ? ` · n = ${s.n[i] ?? 0}` : ""}`).join("\n")}`;
    svg += `<rect data-tip="${esc(tip)}" x="${x}" y="${T}" width="${bw}" height="${H - T - B}" fill="transparent"/>`;
  });
  if (!stacked) {
    for (const s of series) {
      const pts = s.values.map((v, i) => (v === null || v === undefined ? null : `${L + i * bw + bw / 2},${y(v)}`)).filter(Boolean);
      svg += `<polyline points="${pts.join(" ")}" fill="none" stroke="${s.color}" stroke-width="2.2" stroke-linejoin="round" pointer-events="none"/>`;
      s.values.forEach((v, i) => { if (v !== null && v !== undefined) svg += `<circle cx="${L + i * bw + bw / 2}" cy="${y(v)}" r="2.6" fill="${s.color}" pointer-events="none"/>`; });
    }
  }
  svg += `<line x1="${L}" x2="${W - R}" y1="${y(0)}" y2="${y(0)}" stroke="currentColor" stroke-opacity=".3"/>`;
  return `<svg class="ch" viewBox="0 0 ${W} ${H}" role="img">${svg}</svg>`;
}
const legendOf = (series, fmtTotal) => `<div class="legend">${series.map((s) =>
  `<span><i style="background:${s.color}"></i><b>${esc(s.name)}</b>${fmtTotal ? ` ${fmtTotal(s)}` : ""}</span>`).join("")}</div>`;
const tilesRow = (items) => `<div class="mt">${items.map(([l, v, s, tip, low]) =>
  `<div class="mtile${low ? " low" : ""}"${tip ? ` data-tip="${esc(tip)}"` : ""}><div class="kl">${l}</div><div class="kv">${v}</div>${s ? `<div class="ks">${s}</div>` : ""}</div>`).join("")}</div>`;
const panel = (title, sub, inner, extra = "") => `<div class="panel"><div class="ph"><h2>${title}</h2>${sub ? `<span class="sub">${sub}</span>` : ""}${extra}</div>${inner}</div>`;

// Buchungszeitpunkt, Ansicht „Gebucht im → für“: Zeile = Monat, in dem gebucht wurde; Spalte = Monat des Aufenthalts.
// Zelle = Anteil an allem, was in diesem Monat gebucht wurde (Zeile = 100 %); Tooltip zusätzlich mit dem Anteil am
// Aufenthaltsmonat (Spalte). Diagonale (gleicher Monat) umrandet; Hinweise listen auffällige Vorausbuchungen
// (mindestens 2 Monate voraus, ≥ 12 % der Zeile), z. B. „Im Oktober wird schon für August gebucht“.
function bookingCalendar(card, d, m, controls) {
  const cur = d.apt.currency;
  const unitWord = { naechte: "Nächte", buchungen: "Buchungen", umsatz: "Umsatz" }[m.measure];
  const fmtV = (v) => (m.measure === "umsatz" ? money(v, cur) : num(v));
  const months = Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, "0"));
  const MON_LONG = ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"];
  const byRow = new Map((m.cal.zeilen || []).map((z) => [z.fach, z.werte]));
  const val = (r, c) => byRow.get(r)?.[c]?.wert || 0;
  const nOf = (r, c) => byRow.get(r)?.[c]?.n || 0;
  const rowSum = Object.fromEntries(months.map((r) => [r, months.reduce((a, c) => a + val(r, c), 0)]));
  const colSum = Object.fromEntries(months.map((c) => [c, months.reduce((a, r) => a + val(r, c), 0)]));
  const all = months.reduce((a, r) => a + rowSum[r], 0);
  const ahead = (r, c) => (Number(c) - Number(r) + 12) % 12; // Monate voraus (über den Jahreswechsel)
  let html = `<div class="h" style="text-align:left">${t("gebucht im")} ↓ / ${t("für")} →</div>${months.map((c, i) => `<div class="h">${t(MONTHS_SHORT[i])}</div>`).join("")}
    <div class="h">Σ ${esc(t(unitWord))}</div><div class="h">${t("vor allem für")}</div>`;
  const hints = [];
  months.forEach((r, ri) => {
    html += `<div class="rl">${t(MONTHS_SHORT[ri])}</div>`;
    months.forEach((c, ci) => {
      const v = val(r, c);
      const share = rowSum[r] ? (v / rowSum[r]) * 100 : null;
      const colShare = colSum[c] ? (v / colSum[c]) * 100 : null;
      const diag = r === c ? " sel" : "";
      if (!v) { html += `<div class="c none${diag}">–</div>`; return; }
      const a = 0.06 + 0.84 * Math.min(1, share / 50);
      const dist = ahead(r, c);
      if (dist >= 2 && share >= 12 && nOf(r, c) >= 2) hints.push({ r: ri, c: ci, share, dist, colShare });
      html += `<div class="c${nOf(r, c) < 5 ? " low" : ""}${diag}" style="background:color-mix(in srgb, var(--sm-accent) ${Math.round(a * 100)}%, var(--sm-surf));${heatInk(a)}"
        data-tip="${esc(`${t("Gebucht im")} ${t(MON_LONG[ri])} ${t("für")} ${t(MON_LONG[ci])}${dist ? ` (${dist} ${dist === 1 ? t("Monat") : t("Monate")} ${t("voraus")})` : ` (${t("gleicher Monat")})`}\n${fmtV(v)} ${t(unitWord)} · n = ${nOf(r, c)}\n= ${pct(share, 0)} ${t("von allem, was im")} ${t(MON_LONG[ri])} ${t("gebucht wird")}\n= ${pct(colShare, 0)} ${t("aller")} ${t(unitWord)} ${t("im")} ${t(MON_LONG[ci])}`)}">${pct(share, 0)}</div>`;
    });
    const top = months.map((c, ci) => [ci, val(r, c)]).filter(([, v]) => v).sort((x, y) => y[1] - x[1]).slice(0, 3)
      .map(([ci, v]) => `${t(MONTHS_SHORT[ci])} ${pct((v / rowSum[r]) * 100, 0)}`).join(", ");
    html += `<div class="c avg">${fmtV(rowSum[r])}</div><div class="c avg" style="font-weight:500;white-space:normal">${top || "–"}</div>`;
  });
  html += `<div class="gap"></div><div class="rl" style="color:var(--sm-ink)">Σ</div>${months.map((c) => `<div class="c avg tot">${fmtV(colSum[c])}</div>`).join("")}
    <div class="c avg tot">${fmtV(all)}</div><div></div>`;
  hints.sort((x, y) => y.share - x.share);
  const lede = hints.length
    ? `<ul class="ins">${hints.slice(0, 4).map((h) => `<li>${t("Im")} <b>${t(MON_LONG[h.r])}</b> ${t("wird schon für")} <b>${t(MON_LONG[h.c])}</b> ${t("gebucht")}: ${pct(h.share, 0)} ${t("der dort gebuchten")} ${t(unitWord)} (${h.dist} ${t("Monate voraus")}, ${pct(h.colShare, 0)} ${t("aller")} ${t(MON_LONG[h.c])}-${t(unitWord)})</li>`).join("")}</ul>`
    : `<p class="sub" style="margin:0 0 8px">${t("Keine auffälligen Vorausbuchungen (≥ 2 Monate voraus, mindestens 12 % eines Buchungsmonats).")}</p>`;
  const grid = `grid-template-columns: 96px repeat(12, minmax(46px, 1fr)) minmax(70px, 1fr) minmax(150px, 1.6fr)`;
  return panel(t("Buchungszeitpunkt"), `${t("In welchem Monat wird für welchen Monat gebucht?")} · ${t("Aufenthalte")} ${fdate(iso(m.range[0]))} – ${fdate(iso(addDays(m.range[1], -1)))}`,
    `${lede}<div class="scroll"><div class="mx" style="${grid};min-width:900px">${html}</div></div>
      <div class="legend"><span>${t("Zeile = Buchungsmonat (100 %)")}</span><span>${t("Spalte = Aufenthaltsmonat")}</span>
      <span><i style="box-shadow:inset 0 0 0 1.5px var(--sm-ink);background:none"></i>${t("gleicher Monat")}</span>
      <span>${t("Tooltip: Anteil am Aufenthaltsmonat")}</span>
      <span><i style="background:var(--sm-warn);width:6px;height:6px;border-radius:50%"></i><em>${t("kursiv")}</em> = ${t("weniger als 5 Buchungen")}</span></div>`,
    controls);
}

// Module 4–11: load(ctx) holt die Daten (parallel), render(card, d, data) baut das HTML
const RATING = { schwach: ["bad", "Schwach"], normal: ["", "Normal"], stark: ["good", "Stark"], unbekannt: ["", "Zu wenig Daten"] };
const ACTION = { senken: ["warn", "↓ Preis senken"], erhoehen: ["good", "↑ Preis erhöhen"], "erhöhen": ["good", "↑ Preis erhöhen"], halten: ["", "→ Preis halten"] };
const STATS_MODULES = {
  // v1.18.0 (Wunsch Betreiber 20.11.2026): Deckungsbeitrag mit Vergleich und Brücke. Anlass: 2026 höhere Preise,
  // geringere Auslastung, trotzdem höherer RevPAR – steigt auch der DB, weil weniger Nächte weniger Kosten machen?
  // Brücke (exakt, Summe = ΔDB): mit N = Nächte, p = Netto/Nacht, c = variable Kosten/Nacht (0 = Vergleich, 1 = jetzt)
  //   Preis je Nacht   = N1 × (p1 − p0)
  //   Nächte (Menge)   = (N1 − N0) × (p0 − c0)   → Umsatz (N1 − N0) × p0, Kosten −(N1 − N0) × c0
  //   Kosten je Nacht  = −N1 × (c1 − c0)          (Saisonmix: Winternächte kosten mehr Heizung)
  // Gleicher Zeitraum, Vergleich und Kanalfilter wie die Kennzahlen; Fixkosten sind nicht enthalten.
  deckung: {
    load: async (c) => {
      const ids = ["netto", "var_kosten", "db", "naechte", "db_pro_nacht", "db_revpar", "auslastung", "revpar"];
      const one = (id, r, ex) => c.q(id, "gesamt", r, ex).then(statCell);
      const [cur, cmp, ser, serC, fin] = await Promise.all([
        Promise.all(ids.map((id) => one(id, c.range))),
        Promise.all(ids.map((id) => one(id, c.cmp.range, c.cmpExtra))),
        c.q("db", "monat", c.range).then(statSeries),
        c.q("db", "monat", c.cmp.range, c.cmpExtra).then(statSeries),
        c.withFinal ? one("db", c.cmp.range) : null]);
      const obj = (arr) => Object.fromEntries(ids.map((id, i) => [id, arr[i]]));
      // v1.19.0: gemessener Leerstand-Strom (Modus „separat“ = Fixkosten, nicht im DB) als Hinweis
      const vac = await c.card.store.ws("smoobu/energie/leerstand", { ...c.target, start: iso(c.range[0]), end: iso(c.range[1]) }).catch(() => null);
      return { cur: obj(cur), cmp: obj(cmp), ser, serC, fin, vac };
    },
    render: (card, d, m) => {
      const cur = d.apt.currency;
      const a = m.cur, b = m.cmp;
      const v = (x, k) => x[k]?.wert ?? null;
      const N1 = v(a, "naechte") || 0, N0 = v(b, "naechte") || 0;
      const NE1 = v(a, "netto") || 0, NE0 = v(b, "netto") || 0, V1 = v(a, "var_kosten") || 0, V0 = v(b, "var_kosten") || 0;
      const DB1 = NE1 - V1, DB0 = NE0 - V0;
      const cmpName = card.cmpName(d);
      const rel = (x, y) => (x === null || y === null || !y ? null : ((x - y) / Math.abs(y)) * 100);
      const n = a.naechte?.n || 0;
      if (!V1 && !V0) return panel(t("Deckungsbeitrag"), "", `<div class="empty">${t("Keine variablen Kosten hinterlegt – Einstellungen → Kosten")}</div>`);
      const vg = (k, f) => `${t("Vgl.")} ${f(v(b, k))}`;
      const m0 = (x) => money(x, cur), m2 = (x) => money(x, cur, 2);
      const tiles = tilesRow([
        [t("Deckungsbeitrag"), `${m0(DB1)} ${delta(rel(DB1, DB0))}`, `${vg("db", () => m0(DB0))}${m.fin ? ` · ${t("Endstand")} ${m0(m.fin.wert)}` : ""}`,
          t("Erlös − variable Kosten (Reinigung, Wäsche, Heizung, Warmwasser, Wasser, Strom); Fixkosten nicht enthalten"), n < 5],
        [t("DB je belegter Nacht"), `${m2(v(a, "db_pro_nacht"))} ${delta(rel(v(a, "db_pro_nacht"), v(b, "db_pro_nacht")))}`, vg("db_pro_nacht", m2)],
        ["DB-RevPAR", `${m2(v(a, "db_revpar"))} ${delta(rel(v(a, "db_revpar"), v(b, "db_revpar")))}`, vg("db_revpar", m2), t("Deckungsbeitrag je verfügbarer Nacht")],
        [t("Variable Kosten"), `${m0(V1)} ${delta(rel(V1, V0), "%", true)}`, `${vg("var_kosten", m0)} · ${N1 ? m2(V1 / N1) : "–"}/${t("Nacht")}`],
        [t("Erlös"), `${m0(NE1)} ${delta(rel(NE1, NE0))}`, `${vg("netto", m0)} · ${N1 ? m2(NE1 / N1) : "–"}/${t("Nacht")}`],
        [t("Belegte Nächte"), `${num(N1)} ${delta(rel(N1, N0))}`, `${t("Vgl.")} ${num(N0)} · ${t("Ausl.")} ${pct(v(a, "auslastung"), 0)} (${pct(v(b, "auslastung"), 0)})`,
          `${t("Auslastung")} ${pct(v(a, "auslastung"), 1)}, ${t("Vergleich")} ${pct(v(b, "auslastung"), 1)}`],
      ]);
      // Brücke
      let bridge = "", lead = "";
      if (N0 && N1) {
        const p0 = NE0 / N0, p1 = NE1 / N1, c0 = V0 / N0, c1 = V1 / N1;
        const ePreis = N1 * (p1 - p0), eUms = (N1 - N0) * p0, eKost = -(N1 - N0) * c0, eMenge = eUms + eKost, eKn = -N1 * (c1 - c0);
        const steps = [
          { l: `${t("DB")} ${cmpName}`, tot: DB0 },
          { l: t("Preis je Nacht (Erlös)"), d: ePreis, s: `${m2(p0)} → ${m2(p1)} ${t("je Nacht")} × ${num(N1)} ${t("Nächte")}` },
          { l: N1 < N0 ? t("Weniger Nächte") : t("Mehr Nächte"), d: eMenge,
            s: `${num(N1 - N0)} ${t("Nächte")}: ${t("Umsatz")} ${eUms >= 0 ? "+" : "−"}${m0(Math.abs(eUms))}, ${t("variable Kosten")} ${eKost >= 0 ? "+" : "−"}${m0(Math.abs(eKost))}` },
          { l: t("Kosten je Nacht"), d: eKn, s: `${m2(c0)} → ${m2(c1)} ${t("je Nacht")} (${t("Saisonmix, Preise")})` },
          { l: `${t("DB")} ${t("jetzt")}`, tot: DB1 },
        ];
        // Treppen-Balken: Gesamtsäulen ab 0, Effekte schwebend ab dem laufenden Stand
        let run = 0;
        const segs = steps.map((st) => {
          if (st.tot !== undefined) { run = st.tot; return { ...st, from: 0, to: st.tot }; }
          const from = run; run += st.d; return { ...st, from, to: run };
        });
        const lo = Math.min(0, ...segs.map((x) => Math.min(x.from, x.to))), hi = Math.max(...segs.map((x) => Math.max(x.from, x.to)), 1);
        const X = (val) => ((val - lo) / (hi - lo || 1)) * 100;
        bridge = `<div class="wf">${segs.map((x) => {
          const l = X(Math.min(x.from, x.to)), w = Math.max(Math.abs(X(x.to) - X(x.from)), 0.4);
          const cls = x.tot !== undefined ? "tot" : x.d >= 0 ? "pos" : "neg";
          const val = x.tot !== undefined ? m0(x.tot) : `${x.d >= 0 ? "+" : "−"}${m0(Math.abs(x.d))}`;
          return `<div class="wr" data-tip="${esc(`${x.l}: ${val}${x.s ? `\n${x.s}` : ""}`)}"><div class="wl">${esc(x.l)}${x.s ? `<span class="sub2">${esc(x.s)}</span>` : ""}</div>
            <div class="wt"><i class="${cls}" style="left:${l}%;width:${w}%"></i></div><div class="wv ${cls}">${val}</div></div>`;
        }).join("")}</div>`;
        const dDB = DB1 - DB0;
        lead = `<p class="sub" style="margin:2px 0 10px">${t("Deckungsbeitrag")} <b>${dDB >= 0 ? "+" : "−"}${m0(Math.abs(dDB))}</b> ${t("ggü.")} ${esc(cmpName)}.
          ${p1 >= p0 ? t("Höhere Preise je Nacht") : t("Niedrigere Preise je Nacht")}: <b>${ePreis >= 0 ? "+" : "−"}${m0(Math.abs(ePreis))}</b>;
          ${N1 < N0 ? t("die geringere Auslastung kostete") : t("die höhere Auslastung brachte")} ${m0(Math.abs(eUms))} ${t("Umsatz")},
          ${N1 < N0 ? t("sparte aber") : t("verursachte aber")} ${m0(Math.abs(eKost))} ${t("variable Kosten")} → ${t("Erlös")} <b>${eMenge >= 0 ? "+" : "−"}${m0(Math.abs(eMenge))}</b>.</p>`;
      }
      const labels = m.ser.map((x) => x.fach);
      const chart = labels.length ? barChart({ labels, unit: "monat", fmt: (x) => money(x, cur),
        stacks: [{ name: t("DB"), color: "var(--sm-accent)", values: m.ser.map((x) => x.wert || 0) }],
        line: { label: cmpName, values: labels.map((_, i) => m.serC[i]?.wert || 0) } }) : "";
      return panel(`${t("Deckungsbeitrag")}${neuBadge("neu-deckung")}`, `${t("Erlös − variable Kosten")} · ${t("Vergleich")}: ${esc(cmpName)}`,
        `${lead}${tiles}<div class="split2"><div><div class="kl">${t("Was hat den DB verändert?")}</div>${bridge || `<div class="empty">${t("Keine Daten")}</div>`}</div>
          <div><div class="kl">${t("DB je Monat")} <span class="sub" style="margin-left:6px;font-weight:400">${t("Linie = Vergleich")}</span></div>${chart}</div></div>
        ${gloss(["DB", "DB-RevPAR", "Vgl."])}
        ${m.vac?.gemessen && m.vac.kosten ? `<div class="note" style="margin-top:8px">⚡ ${m.vac.modus === "separat"
          ? `${t("Strom im Leerstand (gemessen, Fixkosten – nicht im DB)")}: ${num(m.vac.kwh, 0)} kWh · ${money(m.vac.kosten, cur, 2)}`
          : `${t("Strom im Leerstand ist anteilig in den variablen Kosten enthalten")}: ${num(m.vac.kwh, 0)} kWh · ${money(m.vac.kosten, cur, 2)}`}</div>` : ""}
        <div class="sub" style="margin-top:8px;font-size:.8rem">${t("Fixkosten (Grundsteuer, Versicherung, Internet …) sind nicht enthalten. Variable Kosten aus Einstellungen → Kosten; Heizung/Warmwasser nach Gradtagszahlen je Monat verteilt.")}</div>`);
    },
  },
  // v1.18.0: Bewertung & Empfehlung – Pace je Monat, Preisuntergrenzen, Hinweise (Backend: empfehlung.py)
  empfehlung: {
    load: (c) => c.card.store.ws("smoobu/stats", { ...c.target, mode: "empfehlung" }),
    render: (card, d, m) => {
      const cur = d.apt.currency;
      card._applies = []; // Dialog-Vorgaben der Übernehmen-Buttons (Index = data-apply)
      const blocks = (m.wohnungen || []).map((w) => {
        const bp = w.basispreis || {};
        // Übernehmen-Button: Vorgabe + Kontext (Kanäle, Untergrenzen) für priceDialog
        const floors2 = (mo) => Object.fromEntries(Object.entries(mo?.untergrenze || {}).map(([k, f]) => [k, f["2"]]));
        const applyBtn = (label, cfg, primary = true) => {
          if (!w.darf_aendern) return "";
          card._applies.push({ apt: w.apartment_id, cur, kanaele: w.kanaele, basis: bp.heute, ...cfg });
          return `<button class="btn ${primary ? "" : "flat"} sm" data-apply="${card._applies.length - 1}">${esc(t(label))}</button>`;
        };
        const monthEnd = (key) => iso(addDays(new Date(Number(key.slice(0, 4)), Number(key.slice(5, 7)), 1), -1));
        const head = `<div class="emp-head"><div><div class="kl">${t("Basispreis heute")}</div><div class="kv">${money(bp.heute, cur)}</div>
            <div class="ks">${bp.einheitlich ? t("gleich an allen") + ` ${num(bp.tage)} ` + t("Tagen") : `${money(bp.min, cur)} – ${money(bp.max, cur)}`}</div></div>
          ${(w.kanaele || []).map((k) => `<div data-tip="${esc(`${k.kanal}: ${t("Aufschlag")} ${num(k.aufschlag)} %${k.genius ? ` · Genius` : ""} · ${t("Kostenquote")} ${pct(k.kostenquote, 1)} (${t(k.kostenquote_quelle)})
${t("Erlös je € Basispreis")}: ${num(k.netto_je_euro, 2)}`)}">
            <div class="kl"><span class="dot" style="background:${chColor(k.kanal)}"></span> ${esc(chn(k.kanal))}</div><div class="kv sm">${money(k.netto_je_nacht, cur)}</div>
            <div class="ks">${t("Erlös je Nacht (Kanal)")}${k.aufschlag ? ` · +${num(k.aufschlag)} %` : ""}${k.genius ? " · Genius" : ""}</div></div>`).join("")}</div>`;
        const months = (w.monate || []).map((mo) => {
          const [rc, rl] = RATING[mo.bewertung] || ["", mo.bewertung];
          const e = mo.empfehlung || {};
          const [ac, al] = ACTION[e.aktion] || ["", e.aktion];
          const v = mo.vergleich || {};
          // Spanne P25–P75 der Vorjahre als Band, Punkt = Stand heute, Strich = Median
          const band = v.n ? `<div class="band" data-tip="${esc(`${t("Vorjahre am gleichen Tag")}: ${(v.jahre || []).map((j) => `${j.jahr} ${pct(j.stand, 0)} → ${pct(j.ende, 0)}`).join(" · ")}`)}">
              <span class="b" style="left:${v.p25}%;width:${Math.max(v.p75 - v.p25, 1)}%"></span><span class="md" style="left:${v.median}%"></span>
              <span class="pt ${rc}" style="left:${Math.min(mo.auslastung_stand, 100)}%"></span></div>
            <div class="ks">${t("Stand")} ${pct(mo.auslastung_stand, 0)} · ${t("Vorjahre")} P25–P75 ${pct(v.p25, 0)}–${pct(v.p75, 0)} (Median ${pct(v.median, 0)}, n = ${v.n} ${t("Jahre")})</div>` : "";
          const floors = Object.entries(mo.untergrenze || {});
          const ftab = floors.length ? `<details><summary>${t("Untergrenze je Kanal")} (${t("Basispreis")})</summary><table class="mini"><thead><tr><th>${t("Kanal")}</th><th class="n">1 N.</th><th class="n">2 N.</th><th class="n">3 N.</th></tr></thead>
            <tbody>${floors.map(([k, f]) => `<tr><td>${esc(chn(k))}</td>${["1", "2", "3"].map((n) => `<td class="n${mo.basispreis && f[n] > mo.basispreis ? " neg" : ""}">${money(f[n], cur)}</td>`).join("")}</tr>`).join("")}</tbody></table>
            <div class="ks">${t("Variable Kosten je Nacht")}: ${money(mo.kosten_je_nacht?.summe, cur, 2)} (${t("Heizung")} ${money(mo.kosten_je_nacht?.heizung, cur, 2)}, ${t("Warmwasser")} ${money(mo.kosten_je_nacht?.warmwasser, cur, 2)}, ${t("Strom")} ${money(mo.kosten_je_nacht?.strom, cur, 2)}, ${t("Wasser")} ${money(mo.kosten_je_nacht?.wasser, cur, 2)}) + ${money(w.je_aufenthalt, cur)} ${t("je Aufenthalt")}</div></details>` : "";
          const label = D(`${mo.monat}-01`).toLocaleDateString(locale(), { month: "long", year: "numeric" });
          return `<div class="emp-m"><div class="row"><b class="grow">${esc(label)}</b><span class="badge ${rc}">${t(rl)}</span></div>
            ${band}
            <div class="ks">${t("Erlös-RevPAR")} ${money(mo.netto_revpar_stand, cur, 2)} · DB-RevPAR ${money(mo.db_revpar_stand, cur, 2)} · ${num(mo.frei_ab_heute)} ${t("Nächte frei")}${mo.gesperrt ? ` · ${num(mo.gesperrt)} ${t("gesperrt")}` : ""}
              ${mo.prognose_auslastung !== null && mo.prognose_auslastung !== undefined ? ` · ${t("Prognose")} ${pct(mo.prognose_auslastung, 0)}` : ""}</div>
            <div class="emp-r ${ac}"><b>${t(al)}${e.preis_neu ? ` ${t("auf")} ${money(e.preis_neu, cur)} (${e.prozent > 0 ? "+" : ""}${num(e.prozent)} %)` : ""}</b><span>${esc(t(e.grund || ""))}</span>
              ${mo.untergrenze_massgeblich ? `<span class="ks">${t("Untergrenze")} (2 N., ${t("teuerster Kanal")}): ${money(mo.untergrenze_massgeblich, cur)}</span>` : ""}
              ${(() => {
                const von = mo.monat + "-01" < d.today ? d.today : mo.monat + "-01";
                const base = { von, bis: monthEnd(mo.monat), nur_basispreis: true, label: `${label}: ${t(al)}` };
                const cfg = (vorgabe, title) => ({ title, grund: e.grund, untergrenze: floors2(mo), vorgabe: { ...base, ...vorgabe } });
                const acts = e.preis_neu
                  ? applyBtn("Übernehmen …", cfg({ preis: e.preis_neu, ohne_feiertage: e.aktion === "senken" }, `${label}: ${t(al)}`))
                  : "";
                return `<div class="row" style="gap:6px;margin-top:4px">${acts}${applyBtn("Preis anpassen …", cfg({ preis: mo.basispreis || bp.heute, ohne_feiertage: false }, `${label}: ${t("Preis anpassen")}`), !acts)}</div>`;
              })()}</div>
            ${ftab}</div>`;
        }).join("");
        const hints = (w.hinweise || []).map((h) => {
          let extra = "";
          const end60 = iso(addDays(D(d.today), 59));
          if (h.typ === "wochenende" && h.prozent) extra += `<div class="row" style="margin-top:5px">${applyBtn(`Fr/Sa +${h.prozent} % übernehmen …`, {
            title: h.titel, grund: h.text, vorgabe: { von: d.today, bis: end60, wochentage: h.wochentage, prozent: h.prozent, nur_basispreis: true, label: h.titel } })}</div>`;
          if (h.typ === "feiertag" && h.tage?.length) extra += `<div class="row" style="margin-top:5px">${applyBtn(`Feiertagsnächte +${h.prozent} % …`, {
            title: h.titel, grund: h.text, vorgabe: { tage: h.tage.map((x) => x.datum), prozent: h.prozent, label: h.titel } })}</div>`;
          // v1.18.0: Last-Minute – freie Nächte im Fenster; Rabatt nur gezielt (Lücke/schwacher Monat), Aufschlag nur bei belegter Prämie
          if (h.typ === "lastminute") {
            const st = h.statistik || {};
            extra += `<div class="chips">${(h.naechte || []).map((x) => {
              const tip = `${t("Preis")} ${money(x.preis, cur)} · ${t("Untergrenze")} ${money(x.untergrenze, cur)}${x.grund ? ` · ${t(x.grund)}` : ` · ${t("kein Rabatt empfohlen")}`}`;
              const b = x.vorschlag_preis ? applyBtn(`${fdate(x.datum)} → ${money(x.vorschlag_preis, cur)}`, {
                title: `${t("Last-Minute")} ${fdate(x.datum)}`, grund: tip,
                untergrenze: Object.fromEntries((w.kanaele || []).map((k) => [k.kanal, x.untergrenze])),
                vorgabe: { tage: [x.datum], preis: x.vorschlag_preis, label: `Last-Minute ${x.datum}` } }, false) : "";
              return b || `<span class="chip" data-tip="${esc(tip)}">${fdate(x.datum)} · ${money(x.preis, cur)}</span>`;
            }).join("")}</div>`;
            const free = (h.naechte || []).map((x) => x.datum);
            if (h.aufschlag_prozent && free.length) extra += `<div class="row" style="margin-top:5px">${applyBtn(`+${h.aufschlag_prozent} % ${t("auf die freien Nächte")} …`, {
              title: h.titel, grund: h.text, vorgabe: { tage: free, prozent: h.aufschlag_prozent, label: `Last-Minute +${h.aufschlag_prozent} %` } }, false)}</div>`;
            extra += `<div class="ks" style="white-space:normal">${t("Fenster")}: ${num(h.tage_fenster)} ${t("Tage")} · ${t("max. Rabatt")} ${num(h.rabatt_max)} % · ${t("einstellbar unter Einstellungen → Preise & Kanäle")}${st.buchungen ? ` · n = ${num(st.buchungen)}` : ""}</div>`;
          }
          if (h.typ === "einzelnacht" && h.mindestaufenthalt) extra += `<div class="row" style="margin-top:5px">${applyBtn(`Mindestaufenthalt ${h.mindestaufenthalt} setzen …`, {
            title: h.titel, grund: h.text, vorgabe: { von: d.today, bis: iso(addDays(D(d.today), 29)), mindestaufenthalt: h.mindestaufenthalt, label: `Mindestaufenthalt ${h.mindestaufenthalt}` } }, false)}</div>`;
          if (h.typ === "feiertag") extra = extra + `<div class="chips">${h.tage.map((x) => `<span class="chip" data-tip="${esc(`${t("In den Vorjahren belegt")}: ${x.vorjahre_belegt} ${t("von")} ${x.vorjahre}`)}">${fdate(x.datum)} · ${esc(t(x.name))}</span>`).join("")}</div>`;
          if (h.typ === "luecke") extra += `<div class="chips">${h.luecken.map((x) => {
            const tip = `${t("Preis")} ${money(x.preis, cur)} · ${t("Untergrenze")} ${money(x.untergrenze, cur)}${x.buchbar ? "" : ` · ${t("Mindestaufenthalt")} ${x.mindestaufenthalt} – ${t("so nicht buchbar")}`}`;
            const btn = applyBtn(`${fdate(x.von)} · ${num(x.naechte)} N.${x.vorschlag_preis ? ` → ${money(x.vorschlag_preis, cur)}` : ""}`, {
              title: `${t("Lücke")} ${fdate(x.von)} (${num(x.naechte)} N.)`, grund: tip,
              untergrenze: Object.fromEntries((w.kanaele || []).map((k) => [k.kanal, x.untergrenze])),
              vorgabe: { tage: x.tage, preis: x.vorschlag_preis, mindestaufenthalt: x.buchbar ? null : x.naechte, label: `Lücke ${x.von}` } }, false);
            return btn || `<span class="chip ${x.buchbar ? "" : "warn"}" data-tip="${esc(tip)}">${fdate(x.von)} · ${num(x.naechte)} N.</span>`;
          }).join("")}</div>`;
          return `<li><b>${esc(t(h.titel))}</b>${h.wert_eur ? ` <span class="badge good">≈ +${money(h.wert_eur, cur)}/${t("Jahr")}</span>` : ""}<div class="sub">${esc(t(h.text))}</div>${extra}</li>`;
        }).join("");
        // Letzte Preisänderungen aus der Karte mit „Rückgängig“
        const changes = (w.aenderungen || []).map((c) => `<li><span class="grow">${esc(c.label || t("Preisänderung"))} · ${num(c.tage.length)} ${t("Tage")}
            <span class="sub">${new Date(c.zeit).toLocaleString(locale(), { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}${c.benutzer ? ` · ${esc(c.benutzer)}` : ""}</span></span>
          ${c.rueckgaengig ? `<span class="badge">${t("rückgängig gemacht")}</span>` : w.darf_aendern ? `<button class="btn flat sm" data-undo="${esc(c.id)}" data-apt="${w.apartment_id}">↶ ${t("Rückgängig")}</button>` : ""}</li>`).join("");
        const title = w.wohnung ? `<h3 class="emp-apt">${esc(w.wohnung_name || w.wohnung)}</h3>` : "";
        return `${title}${head}<div class="emp-grid">${months}</div>
          ${hints ? `<div class="kl" style="margin:14px 0 6px">${t("Hinweise")}</div><ul class="emp-h">${hints}</ul>` : ""}
          ${changes ? `<div class="kl" style="margin:14px 0 6px">${t("Letzte Preisänderungen")}</div><ul class="emp-c">${changes}</ul>` : ""}
          <div class="ks emp-foot" style="margin-top:10px">${(w.annahmen || []).map((a) => esc(t(a))).join(" · ")}${w.kurzfristig_prozent !== null && w.kurzfristig_prozent !== undefined ? ` · ${num(w.kurzfristig_prozent)} % ${t("der Nächte werden im selben oder im Vormonat gebucht")}` : ""}</div>`;
      }).join("") || `<div class="empty">${t("Keine Daten")}</div>`;
      return panel(t("Bewertung & Empfehlung"), t("Buchungsstand gegen die Vorjahre am gleichen Tag · Preisuntergrenzen aus den variablen Kosten"),
        `${blocks}${gloss(["Erlös-RevPAR", "DB-RevPAR", "Untergrenze", "Pace", "n"])}`);
    },
  },
  // 4: Belegungs-Heatmap Wochentag × KW + Auslastung/ADR je Wochentag
  belegung: {
    load: async (c) => {
      const [grid, wd, adr] = await Promise.all([c.q("auslastung", "woche", c.range, { split: "wochentag" }),
        c.q("auslastung", "wochentag", c.range), c.q("adr", "wochentag", c.range)]);
      return { grid, wd, adr };
    },
    render: (card, d, m) => {
      const days = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"];
      const weeks = m.grid.zeilen || [];
      const cols = `grid-template-columns: 30px repeat(${weeks.length}, minmax(${weeks.length > 30 ? 14 : 22}px, 1fr))`;
      let html = `<div></div>${weeks.map((w, i) => `<div class="h">${i % (weeks.length > 30 ? 4 : 1) === 0 ? Number(w.fach.slice(6)) : ""}</div>`).join("")}`;
      for (const day of days) {
        html += `<div class="rl">${t(day)}</div>`;
        for (const w of weeks) {
          const c = w.werte[day];
          if (!c || c.wert === null || c.wert === undefined) { html += `<div class="hc none"></div>`; continue; }
          const a = 0.06 + 0.86 * (c.wert / 100);
          html += `<div class="hc" style="background:color-mix(in srgb, var(--sm-accent) ${Math.round(a * 100)}%, var(--sm-surf2))"
            data-tip="${esc(`${t(day)}, ${binLabel(w.fach, true)}: ${pct(c.wert, 0)} ${t("belegt")}`)}"></div>`;
        }
      }
      const wdRows = statSeries(m.wd), adrRows = new Map(statSeries(m.adr).map((x) => [x.fach, x]));
      const bars = hbars(wdRows.map((x) => ({ label: t(x.fach), value: x.wert, n: x.n,
        tip: `${t(x.fach)}: ${pct(x.wert, 1)} ${t("Auslastung")} · ADR ${money(adrRows.get(x.fach)?.wert, d.apt.currency)} · n = ${x.n}` })),
      { fmt: (v) => pct(v, 0), max: 100 });
      return panel(t("Belegung nach Wochentag"), `${t("Nacht von … auf …, je Kalenderwoche")}`,
        `<div class="split2"><div class="scroll"><div class="hm" style="${cols}">${html}</div>
          <div class="legend"><span class="scale"><i style="background:linear-gradient(90deg, color-mix(in srgb, var(--sm-accent) 6%, var(--sm-surf2)), var(--sm-accent))"></i>0 – 100 %</span>
          <span>${t("Zahlen oben = Kalenderwoche")}</span></div>${gloss(["ADR", "n"])}</div>
          <div><div class="kl" style="margin-bottom:6px">${t("Auslastung je Wochentag")}</div>${bars}</div></div>`);
    },
  },
  // 5: Kanal-Wirtschaftlichkeit (Netto + schraffierte Kosten) + Kanal-Matrix (Netto/Nacht × Anteil Nächte, Blase = Buchungen)
  kanaele: {
    load: async (c) => {
      const ms = ["netto", "kosten", "naechte", "buchungen", "netto_pro_nacht"];
      const res = await Promise.all(ms.map((m) => c.q(m, "kanal", c.range)));
      return Object.fromEntries(ms.map((m, i) => [m, new Map(statSeries(res[i]).map((x) => [x.fach, x]))]));
    },
    render: (card, d, m) => {
      const cur = d.apt.currency;
      const names = [...m.netto.keys()].filter((k) => (m.naechte.get(k)?.wert || 0) > 0 || (m.netto.get(k)?.wert || 0) > 0)
        .sort((a, b) => ((m.netto.get(b)?.wert || 0) + (m.kosten.get(b)?.wert || 0)) - ((m.netto.get(a)?.wert || 0) + (m.kosten.get(a)?.wert || 0)));
      if (!names.length) return panel(t("Kanal-Wirtschaftlichkeit"), "", `<div class="empty">${t("Keine Daten")}</div>`);
      const max = Math.max(...names.map((k) => (m.netto.get(k)?.wert || 0) + (m.kosten.get(k)?.wert || 0)), 1);
      const rows = names.map((k) => {
        const net = m.netto.get(k)?.wert || 0, cost = m.kosten.get(k)?.wert || 0, n = m.buchungen.get(k)?.wert || 0;
        const col = chColor(k);
        const tip = `${chn(k)}\n${t("Erlös")} ${money(net, cur)} · ${t("Provision & Gebühren")} ${money(cost, cur)} (${pct(net + cost ? (cost / (net + cost)) * 100 : null, 1)})\n${t("Erlös/Nacht")} ${money(m.netto_pro_nacht.get(k)?.wert, cur)} · ${num(m.naechte.get(k)?.wert)} ${t("Nächte")} · n = ${n}`;
        return `<div class="hr${n < 5 ? " low" : ""}" data-tip="${esc(tip)}"><span class="hl"><span class="dot" style="background:${col}"></span>${esc(chn(k))}</span>
          <span class="ht"><i style="width:${((net / max) * 100).toFixed(1)}%;background:${col}"></i><i style="width:${((cost / max) * 100).toFixed(1)}%;background:${col};opacity:.5;
            background-image:repeating-linear-gradient(135deg, transparent 0 3px, var(--sm-surf) 3px 5px)"></i></span>
          <span class="hv">${money(net, cur)}<em>+ ${money(cost, cur)}</em></span></div>`;
      }).join("");
      // Kanal-Matrix
      const W = card.chartW(0.42, 360), H = 250, L = 52, R = 14, T = 14, B = 34;
      const total = names.reduce((a, k) => a + (m.naechte.get(k)?.wert || 0), 0) || 1;
      const pts = names.map((k) => ({ k, x: ((m.naechte.get(k)?.wert || 0) / total) * 100, y: m.netto_pro_nacht.get(k)?.wert || 0, n: m.buchungen.get(k)?.wert || 0 }));
      const xmax = niceMax(Math.max(10, ...pts.map((p) => p.x)) * 1.1), ymax = niceMax(Math.max(10, ...pts.map((p) => p.y)) * 1.15);
      const nmax = Math.max(...pts.map((p) => p.n), 1);
      const X = (v) => L + (W - L - R) * (v / xmax), Y = (v) => T + (H - T - B) * (1 - v / ymax);
      let svg = "";
      for (let g = 0; g <= 4; g++) {
        svg += `<line x1="${L}" x2="${W - R}" y1="${Y((ymax / 4) * g)}" y2="${Y((ymax / 4) * g)}" stroke="currentColor" stroke-opacity=".1"/>
          <text x="${L - 6}" y="${Y((ymax / 4) * g) + 4}" text-anchor="end" font-size="10.5" fill="currentColor" fill-opacity=".55">${money((ymax / 4) * g, cur)}</text>
          <text x="${X((xmax / 4) * g)}" y="${H - 16}" text-anchor="middle" font-size="10.5" fill="currentColor" fill-opacity=".55">${num((xmax / 4) * g)} %</text>`;
      }
      svg += `<text x="${(L + W - R) / 2}" y="${H - 2}" text-anchor="middle" font-size="10.5" font-weight="600" fill="currentColor" fill-opacity=".6">${t("Anteil Nächte")}</text>`;
      // Blasen groß → klein (kleine liegen oben); Beschriftung mit einfacher Kollisionsvermeidung
      const placed = [];
      let labels = "";
      for (const p of pts.sort((a, b) => b.n - a.n)) {
        const r = 6 + 16 * Math.sqrt(p.n / nmax);
        svg += `<circle cx="${X(p.x)}" cy="${Y(p.y)}" r="${r}" fill="${chColor(p.k)}" fill-opacity="${p.n < 5 ? 0.25 : 0.55}" stroke="${chColor(p.k)}" stroke-width="1.5"
          data-tip="${esc(`${chn(p.k)}: ${money(p.y, cur)} ${t("Erlös je Nacht (Kanal)")} · ${pct(p.x, 0)} ${t("der Nächte")} · n = ${p.n}`)}"/>`;
        const w = chn(p.k).length * 6.2;
        let lx = X(p.x) + r + 4;
        if (lx + w > W - 2) lx = X(p.x) - r - 4 - w;
        let ly = Y(p.y) + 4;
        for (const off of [0, -14, 14, -28, 28, -42, 42]) {
          const yy = Y(p.y) + 4 + off;
          if (!placed.some((q) => lx < q.x + q.w && lx + w > q.x && Math.abs(yy - q.y) < 13)) { ly = yy; break; }
        }
        placed.push({ x: lx, y: ly, w });
        labels += `<text x="${lx}" y="${ly}" font-size="10.5" font-weight="600" fill="currentColor" pointer-events="none">${esc(chn(p.k))}</text>`;
      }
      svg += labels;
      return panel(t("Kanal-Wirtschaftlichkeit"), t("Erlös und Provision/Gebühren (schraffiert) je Kanal"),
        `<div class="split2"><div><div class="hb">${rows}</div>
          <div class="legend"><span><i style="background:var(--sm-ink)"></i>${t("Erlös")}</span>
          <span><i style="background:var(--sm-ink);opacity:.5;background-image:repeating-linear-gradient(135deg, transparent 0 3px, var(--sm-surf) 3px 5px)"></i>${t("Provision & Gebühren")}</span>
          <span>${t("blass = weniger als 5 Buchungen")}</span></div></div>
          <div><div class="kl">${t("Kanal-Matrix: Erlös je Nacht × Anteil Nächte, Blase = Buchungen")}</div>
          <svg class="ch" viewBox="0 0 ${W} ${H}" role="img">${svg}</svg></div></div>`);
    },
  },
  // 6: Buchungsfenster- und Aufenthalts-Histogramme
  fenster: {
    load: async (c) => {
      const [lead, stay, leadM, stayM] = await Promise.all([c.q("buchungen", "vorlauf", c.range), c.q("buchungen", "aufenthalt", c.range),
        c.q("vorlauf", "gesamt", c.range), c.q("aufenthalt", "gesamt", c.range)]);
      return { lead, stay, leadM: statCell(leadM), stayM: statCell(stayM) };
    },
    render: (card, d, m) => {
      const W = card.chartW(0.48, 340);
      const lead = statSeries(m.lead).filter((x) => x.fach !== "unbekannt");
      const stay = statSeries(m.stay);
      const nl = lead.reduce((a, x) => a + (x.wert || 0), 0), ns = stay.reduce((a, x) => a + (x.wert || 0), 0);
      const items = (rows, n, unit) => rows.map((x) => ({ label: x.fach, value: x.wert || 0,
        tip: `${x.fach} ${unit}: ${num(x.wert || 0)} ${t("Buchungen")} (${pct(n ? ((x.wert || 0) / n) * 100 : null, 0)})` }));
      return panel(t("Buchungsfenster & Aufenthalt"), t("Buchungen mit Anreise im Zeitraum"),
        `<div class="split2 even"><div><div class="kl">${t("Vorlauf (Tage zwischen Buchung und Anreise)")} · Median <b>${num(m.leadM.wert)} ${t("Tage")}</b> · n = ${nl}${nl < 5 ? ` · <span class="lowtag">${t("wenig Daten")}</span>` : ""}</div>
          ${vbars(items(lead, nl, t("Tage")), { W })}</div>
          <div><div class="kl">${t("Aufenthalt (Nächte)")} · Median <b>${num(m.stayM.wert, 1)} ${t("N.")}</b> · n = ${ns}${ns < 5 ? ` · <span class="lowtag">${t("wenig Daten")}</span>` : ""}</div>
          ${vbars(items(stay, ns, t("Nächte")), { W })}</div></div>`);
    },
  },
  // Buchungszeitpunkt (Wunsch Betreiber 16.11.2026): Aufenthaltsmonat × „wie viele Monate vorher gebucht“.
  // Zeile = Monat des Aufenthalts (Jan–Dez über mehrere Jahre), Spalte = Abstand Buchungsmonat → Aufenthaltsmonat,
  // Zelle = Anteil der Zeile; Tooltip mit Anzahl und kumuliertem Anteil („bis dahin gebucht“).
  // Basis standardmäßig alle abgeschlossenen Monate ab dem ersten nicht ausgenommenen Jahr (ohne 2020), weil
  // laufende/künftige Monate noch Kurzfrist-Buchungen fehlen und das Bild Richtung „früh gebucht“ verzerren würden.
  buchungszeit: {
    load: async (c) => {
      const s = c.s;
      const ty = D(c.today).getFullYear();
      const ex = (c.card._config.matrix_exclude_years || []).map(Number);
      let from = Math.max(Number((c.apt.erster_tag || c.today).slice(0, 4)), ty - 6);
      while (ex.includes(from) && from < ty) from += 1;
      const range = s.bzBasis === "filter" ? c.range : [new Date(from, 0, 1), new Date(D(c.today).getFullYear(), D(c.today).getMonth(), 1)];
      const m = s.bzMeasure || "naechte";
      if (s.bzView === "kalender") {
        // Ansicht „Buchungsmonat → Aufenthaltsmonat“ (Wunsch Betreiber: „im Oktober wird für August gebucht“)
        const cal = await c.q(m, "buchungsmonat_im_jahr", range, { split: "monat_im_jahr" });
        return { cal, range, measure: m, view: "kalender" };
      }
      const [rows, total] = await Promise.all([c.q(m, "monat_im_jahr", range, { split: "vorlauf_monate" }), c.q(m, "gesamt", range, { split: "vorlauf_monate" })]);
      return { rows, total, range, measure: m, view: "vorlauf" };
    },
    render: (card, d, m) => {
      const s = card._state;
      const cur = d.apt.currency;
      const seg = (key, opts, val) => `<div class="seg">${opts.map(([k, l]) => `<button data-bz="${key}:${k}" aria-pressed="${val === k}">${t(l)}</button>`).join("")}</div>`;
      const controls = `${seg("v", [["kalender", "Gebucht im → für"], ["vorlauf", "Monate vorher"]], m.view)}
        ${seg("m", [["naechte", "Nächte"], ["buchungen", "Buchungen"], ["umsatz", "Umsatz"]], s.bzMeasure || "naechte")}
        ${seg("b", [["alle", "Alle Jahre"], ["filter", "Zeitraum"]], s.bzBasis || "alle")}`;
      if (m.view === "kalender") return bookingCalendar(card, d, m, controls);
      // früh → kurzfristig, damit die Zeile von links nach rechts „bis dahin gebucht“ liest
      const order = ["> 12 Monate", "7–12 Monate", "4–6 Monate", "3 Monate", "2 Monate", "1 Monat", "gleicher Monat", "unbekannt"];
      const cols = order.filter((k) => (m.total.serien || []).includes(k) && (k !== "unbekannt" || m.total.zeilen?.[0]?.werte?.[k]?.wert));
      const fmtV = (v) => (m.measure === "umsatz" ? money(v, cur) : num(v));
      const unitWord = { naechte: "Nächte", buchungen: "Buchungen", umsatz: "Umsatz" }[m.measure];
      const line = (label, werte, bold = false) => {
        const vals = cols.map((k) => werte?.[k]?.wert || 0);
        const sum = vals.reduce((a, b) => a + b, 0);
        const n = cols.reduce((a, k) => a + (werte?.[k]?.n || 0), 0);
        let cum = 0, half = null;
        const cells = cols.map((k, i) => {
          const share = sum ? (vals[i] / sum) * 100 : null;
          cum += vals[i];
          const cumShare = sum ? (cum / sum) * 100 : null;
          if (half === null && cumShare !== null && cumShare >= 50) half = k;
          if (share === null) return `<div class="c none">–</div>`;
          const a = 0.06 + 0.84 * Math.min(1, share / 60);
          return `<div class="c${n < 5 ? " low" : ""}${bold ? " tot" : ""}" style="background:color-mix(in srgb, var(--sm-accent) ${Math.round(a * 100)}%, var(--sm-surf));${heatInk(a)}"
            data-tip="${esc(`${label} · ${t(k)} ${k === "gleicher Monat" || k === "unbekannt" ? "" : t("vorher")}\n${fmtV(vals[i])} ${t(unitWord)} = ${pct(share, 1)} ${t("der Zeile")}\n${t("bis dahin gebucht")}: ${pct(cumShare, 0)}`)}">${pct(share, 0)}</div>`;
        }).join("");
        return `<div class="rl"${bold ? ' style="color:var(--sm-ink)"' : ""}>${esc(label)}</div>${cells}
          <div class="c avg${bold ? " tot" : ""}" data-tip="${esc(`${label}: ${fmtV(sum)} ${t(unitWord)} · n = ${n} ${t("Buchungen")}`)}">${fmtV(sum)}</div>
          <div class="c avg${bold ? " tot" : ""}">${half ? esc(t(half)) : "–"}</div>`;
      };
      const byMonth = new Map((m.rows.zeilen || []).map((z) => [z.fach, z.werte]));
      let html = `<div></div>${cols.map((k) => `<div class="h">${esc(t(k))}</div>`).join("")}<div class="h">Σ ${esc(t(unitWord))}</div><div class="h">${t("Hälfte gebucht bis")}</div>`;
      for (let mo = 1; mo <= 12; mo++) html += line(t(MONTHS_SHORT[mo - 1]), byMonth.get(String(mo).padStart(2, "0")));
      html += `<div class="gap"></div>${line(t("Alle"), m.total.zeilen?.[0]?.werte, true)}`;
      // Kernaussage: Anteil kurzfristig (gleicher Monat + 1 Monat vorher)
      const tw = m.total.zeilen?.[0]?.werte || {};
      const all = cols.reduce((a, k) => a + (tw[k]?.wert || 0), 0);
      const short = (tw["gleicher Monat"]?.wert || 0) + (tw["1 Monat"]?.wert || 0);
      const early = (tw["> 12 Monate"]?.wert || 0) + (tw["7–12 Monate"]?.wert || 0) + (tw["4–6 Monate"]?.wert || 0);
      const lede = all ? `<b>${pct((short / all) * 100, 0)}</b> ${t("der")} ${t(unitWord)} ${t("werden im selben oder im Vormonat gebucht")}, <b>${pct((early / all) * 100, 0)}</b> ${t("mindestens 4 Monate vorher")}.` : "";
      const grid = `grid-template-columns: 44px repeat(${cols.length}, minmax(58px, 1fr)) minmax(80px, 1fr) minmax(96px, 1fr)`;
      return panel(t("Buchungszeitpunkt"), `${t("Wann wird für welchen Aufenthaltsmonat gebucht?")} · ${fdate(iso(m.range[0]))} – ${fdate(iso(addDays(m.range[1], -1)))}`,
        `${lede ? `<p style="margin:0 0 10px">${lede}</p>` : ""}<div class="scroll"><div class="mx" style="${grid}">${html}</div></div>
          <div class="legend"><span class="scale"><i style="background:linear-gradient(90deg, color-mix(in srgb, var(--sm-accent) 6%, var(--sm-surf)), var(--sm-accent))"></i>${t("Anteil der Zeile")} 0 – 60 %+</span>
          <span>${t("Spalte = Abstand Buchungsmonat → Aufenthaltsmonat")}</span><span>${t("Nächte: je Nacht im jeweiligen Monat")}</span>
          <span><i style="background:var(--sm-warn);width:6px;height:6px;border-radius:50%"></i><em>${t("kursiv")}</em> = ${t("weniger als 5 Buchungen")}</span></div>`,
        controls);
    },
  },
  // 7: Verlorene Nächte (Lücken zwischen Buchungen) + Vorschläge
  luecken: {
    load: (c) => c.ws("gaps"),
    render: (card, d, m) => {
      const cur = d.apt.currency;
      const p = m.vergangen, f = m.kommend;
      const tiles = tilesRow([
        [t("Entgangen (vergangen)"), money(p.wert, cur), `${num(p.naechte)} ${t("Nächte")} in ${p.luecken} ${t("Lücken")}${p.geschaetzt ? ` · ${p.geschaetzt} ${t("geschätzt")}` : ""}`,
          t("Vergangene freie Nächte zwischen zwei Belegungen × Tagespreis (gespeichert) bzw. Ø-Monatspreis (geschätzt)")],
        [t("Offen (kommend)"), money(f.wert, cur), `${num(f.naechte)} ${t("Nächte")} in ${f.luecken} ${t("Lücken")}`, t("Kommende Lücken × aktueller Tagespreis")],
        [t("Unter Mindestaufenthalt"), num(f.zu_kurz + p.zu_kurz), `${num(f.zu_kurz_naechte + p.zu_kurz_naechte)} ${t("Nächte so nicht buchbar")}`,
          t("Lücke kürzer als der Mindestaufenthalt am ersten freien Tag (nur wo der Mindestaufenthalt bekannt ist)")],
      ]);
      const hist = vbars(m.laengen.map((x) => ({ label: x.fach, value: x.anzahl, tip: `${x.fach} ${t("Nächte")}: ${x.anzahl} ${t("Lücken")}` })), { W: card.chartW(0.36, 300), H: 170 });
      const list = m.luecken.slice().sort((a, b) => b.von.localeCompare(a.von)).slice(0, 14).map((g) => `<tr>
        <td>${fdowLong(g.von)}${g.wohnung ? codeTag(g.wohnung) : ""}</td><td class="n">${g.naechte}</td>
        <td class="n">${money(g.wert, cur)}${g.quelle === "geschaetzt" ? ` <span class="badge" title="${t("Ø-Monatspreis, kein gespeicherter Tagespreis")}">≈</span>` : ""}</td>
        <td class="n">${g.mindestaufenthalt ?? "–"}</td>
        <td>${g.zu_kurz ? `<span class="badge bad">${t("zu kurz")}</span>` : g.vergangen ? `<span class="badge">${t("vergangen")}</span>` : `<span class="badge good">${t("buchbar")}</span>`}</td></tr>`).join("");
      const hints = m.vorschlaege.length ? `<ul class="ins">${m.vorschlaege.slice(0, 6).map((h) =>
        `<li>${h.wohnung ? codeTag(h.wohnung) + " " : ""}${t("Mindestaufenthalt ab")} <b>${fdowLong(h.von)}</b> ${t("von")} ${h.mindestaufenthalt} ${t("auf")} <b>${h.naechte}</b> ${t("senken")} – ${money(h.wert, cur)} ${t("möglich")}</li>`).join("")}</ul>`
        : `<div class="sub">${t("Keine kommende Lücke unter dem Mindestaufenthalt.")}</div>`;
      return panel(t("Verlorene Nächte"), t("Freie Nächte zwischen zwei Belegungen (bis 14 Nächte), Sperrzeiten zählen als belegt"),
        `${tiles}<div class="split2"><div><div class="kl">${t("Letzte Lücken")}</div><div class="scroll"><table><thead><tr><th>${t("Ab")}</th><th class="n">${t("Nächte")}</th>
          <th class="n">${t("Wert")}</th><th class="n">${t("Mindestaufenthalt")}</th><th>${t("Status")}</th></tr></thead><tbody>${list || `<tr><td colspan="5" class="empty">${t("Keine Lücken im Zeitraum")}</td></tr>`}</tbody></table></div></div>
          <div><div class="kl">${t("Lückenlänge (Nächte)")}</div>${hist}<div class="kl" style="margin-top:10px">${t("Vorschlag")}</div>${hints}</div></div>
          <div class="sub" style="margin-top:8px">≈ = ${t("geschätzt mit Ø-Monatspreis (Smoobu liefert Tagespreise nicht rückwirkend; ab jetzt speichert die Integration sie täglich)")}</div>`);
    },
  },
  // 8: Stornos
  stornos: {
    load: (c) => c.ws("storno"),
    render: (card, d, m) => {
      const cur = d.apt.currency;
      const low = m.buchungen < 5;
      const tiles = tilesRow([
        [t("Stornoquote"), pct(m.quote, 1), `${m.stornos} ${t("von")} ${m.buchungen} ${t("Buchungen")}`, "", low],
        [t("Ausfall"), money(m.ausfall, cur), `${num(m.naechte)} ${t("Nächte")}`, t("Umsatz der stornierten Buchungen")],
        [t("Wiederbelegt"), pct(m.wiederbelegt_prozent, 0), `${num(m.wiederbelegt_naechte)} ${t("von")} ${num(m.naechte)} ${t("Nächten")}`,
          t("Nächte stornierter Buchungen, die später von einer anderen Buchung belegt sind")],
        [t("Storno-Vorlauf"), m.vorlauf_median === null ? "–" : `${num(m.vorlauf_median)} ${t("Tage")}`, t("Median vor Anreise"),
          t("Anreise − Änderungsdatum (Smoobu liefert kein Stornodatum, Näherung)")],
      ]);
      const ch = hbars(m.kanaele.filter((k) => k.buchungen + k.stornos > 0).map((k) => ({ label: chn(k.kanal), dot: chColor(k.kanal), color: chColor(k.kanal),
        value: k.quote || 0, n: k.buchungen + k.stornos, tip: `${chn(k.kanal)}: ${pct(k.quote, 1)} (${k.stornos} ${t("von")} ${k.buchungen + k.stornos}) · ${t("Ausfall")} ${money(k.ausfall, cur)}` })),
      { fmt: (v) => pct(v, 0), max: 100 });
      const hist = vbars(m.vorlauf.map((x) => ({ label: x.fach, value: x.anzahl, color: "var(--sm-bad)", tip: `${x.fach} ${t("Tage vor Anreise")}: ${x.anzahl} ${t("Stornos")}` })),
        { W: card.chartW(0.4, 300), H: 170 });
      return panel(t("Stornos"), t("Buchungen mit Anreise im Zeitraum"),
        `${tiles}<div class="split2"><div><div class="kl">${t("Stornoquote je Kanal")}</div>${ch}</div>
          <div><div class="kl">${t("Storno-Vorlauf (Tage vor Anreise)")}</div>${hist}</div></div>`);
    },
  },
  // 9: Gäste (Personen, Hund, Stammgäste, Sprache)
  gaeste: {
    load: async (c) => {
      // v1.18.0b7: je Merkmal Buchungen UND Nächte (Wunsch Betreiber 17.11.2026). Bezug wie überall:
      // Buchungen nach Anreise im Zeitraum, Nächte = belegte Nächte, die in den Zeitraum fallen.
      // Alternative verworfen: Umschalter Buchungen/Nächte – dann sieht man den Unterschied nie gleichzeitig
      // (z. B. Hundegäste: wenige Buchungen, aber lange Aufenthalte).
      const dims = ["personen", "hund", "stammgast", "sprache"];
      const [res, resN, npn] = await Promise.all([Promise.all(dims.map((x) => c.q("buchungen", x, c.range))),
        Promise.all(dims.map((x) => c.q("naechte", x, c.range))), c.q("netto_pro_nacht", "stammgast", c.range)]);
      return { ...Object.fromEntries(dims.map((x, i) => [x, { b: statSeries(res[i]), n: statSeries(resN[i]) }])), npn: statSeries(npn) };
    },
    render: (card, d, m) => {
      const LANGS = { de: "Deutsch", en: "Englisch", nl: "Niederländisch", fr: "Französisch", it: "Italienisch", pl: "Polnisch", cs: "Tschechisch", es: "Spanisch", da: "Dänisch" };
      // Doppelbalken je Ausprägung: oben Anteil Buchungen (kräftig), darunter Anteil Nächte (hell)
      const block = (title, data, label = (x) => x) => {
        const nb = data.b.reduce((a, x) => a + (x.wert || 0), 0);
        const nn = data.n.reduce((a, x) => a + (x.wert || 0), 0);
        const byN = new Map(data.n.map((x) => [x.fach, x.wert || 0]));
        const byB = new Map(data.b.map((x) => [x.fach, x.wert || 0]));
        // Ausprägungen aus beiden Abfragen (eine Buchung mit Anreise vor dem Zeitraum hat nur Nächte darin)
        const keys = [...new Set([...byB.keys(), ...byN.keys()])].filter((k) => byB.get(k) || byN.get(k))
          .sort((a, b) => (byB.get(b) || 0) - (byB.get(a) || 0) || (byN.get(b) || 0) - (byN.get(a) || 0)).slice(0, 7);
        const share = (v, tot) => (tot ? (v / tot) * 100 : 0);
        const rows = keys.map((k) => {
          const b = byB.get(k) || 0, nt = byN.get(k) || 0, pb = share(b, nb), pn = share(nt, nn);
          const tip = `${label(k)}: ${num(b)} ${t("Buchungen")} (${pct(pb, 0)}) · ${num(nt)} ${t("Nächte")} (${pct(pn, 0)})`;
          return `<div class="hr" data-tip="${esc(tip)}"><span class="hl">${esc(label(k))}</span>
            <span class="ht dual"><i style="width:${pb.toFixed(1)}%"></i><i class="n" style="width:${pn.toFixed(1)}%"></i></span>
            <span class="hv">${pct(pb, 0)}<em>${pct(pn, 0)}</em></span></div>`;
        }).join("");
        return `<div><div class="kl">${title} · n = ${num(nb)} ${t("Buchungen")} · ${num(nn)} ${t("Nächte")}${nb < 5 ? ` · <span class="lowtag">${t("wenig Daten")}</span>` : ""}</div><div class="hb">${rows}</div></div>`;
      };
      const npn = new Map(m.npn.map((x) => [x.fach, x]));
      const sg = npn.get("Stammgast"), nk = npn.get("Neukunde");
      return panel(t("Gäste"), t("Anteil der Buchungen (Anreise im Zeitraum) und der Nächte im Zeitraum"),
        `<div class="quad">${block(t("Personen"), m.personen, (f) => `${f} ${f === "1" ? t("Person") : t("Personen")}`)}
          ${block(t("Hund"), m.hund, (f) => t(f))}
          ${block(t("Stammgäste"), m.stammgast, (f) => t(f))}
          ${block(t("Sprache"), m.sprache, (f) => t(LANGS[f] || f))}</div>
          <div class="legend" style="margin-top:8px"><span><i style="background:var(--sm-accent)"></i>${t("Buchungen")}</span>
            <span><i style="background:color-mix(in srgb, var(--sm-accent) 40%, var(--sm-surf2))"></i>${t("Nächte")}</span></div>
          ${sg?.wert && nk?.wert ? `<div class="sub" style="margin-top:8px">${t("Erlös je Nacht")}: ${t("Stammgast")} ${money(sg.wert, d.apt.currency)} (n = ${sg.n}) · ${t("Neukunde")} ${money(nk.wert, d.apt.currency)} (n = ${nk.n})</div>` : ""}`);
    },
  },
  // v1.18.0b7: Ehrentafel (Fun-Statistik) – Backend stats.ranking. Zwei Spalten mit je Top 3:
  // „Die Goldene Fußmatte“ (Lieblingsgäste) und „Die Rostige Klobürste“ (sarkastischer Wanderpokal).
  // Je Platz die zwei stärksten Kriterien als Spruch; Tooltip zeigt alle Kriterien mit Rohwert und Punkten.
  ehrentafel: {
    load: (c) => c.ws("ranking"),
    render: (card, d, m) => {
      const cur = d.apt.currency;
      const std = m.standard || { check_in: 16, check_out: 11 };
      const hrs = (v) => `${num(v, v % 1 ? 1 : 0)} h`;
      const hm = (v) => { const h = Math.floor(v), mi = Math.round((v - h) * 60); return `${h}:${String(mi).padStart(2, "0")}`; };
      const hOf = (s) => { if (!s) return null; const [h, mi] = String(s).split(":").map(Number); return isNaN(h) ? null : h + (mi || 0) / 60; };
      const nights = (n) => `${num(n)} ${n === 1 ? t("Nacht") : t("Nächte")}`;
      // Rohwert je Kriterium (für Tooltip) – null = fehlt (zählt neutral 50)
      const raw = {
        preis: (g) => `${money(g.netto_pro_nacht, cur)} ${t("Erlös/Nacht")}`,
        billig: (g) => `${money(g.netto_pro_nacht, cur)} ${t("Erlös/Nacht")}`,
        ruhe: (g) => (g.anliegen === null ? null : `${num(g.anliegen)} ${t("Anliegen")}`),
        gespraechig: (g) => (g.nachrichten === null ? null : `${num(g.nachrichten)} ${t("Nachrichten")} (${num(g.nachrichten_je_nacht, 1)} ${t("je Nacht")})`),
        puenktlich: (g) => (g.extra_stunden === null ? null : `+${hrs(g.extra_stunden)}`),
        extra: (g) => (g.extra_stunden === null ? null : `+${hrs(g.extra_stunden)}`),
        vorlauf: (g) => (g.vorlauf_tage === null || g.vorlauf_tage === undefined ? null : `${num(g.vorlauf_tage)} ${t("Tage")}`),
        kurz: (g) => nights(g.naechte),
        portal: (g) => (g.netto_quote === null ? null : `${pct(100 - g.netto_quote * 100, 0)} ${t("Abzug")}`),
      };
      const NAMES = { preis: "Preis", ruhe: "Ruhe", puenktlich: "Pünktlichkeit", vorlauf: "Vorlauf", extra: "Extra-Stunden",
        billig: "Billigpreis", gespraechig: "Gesprächigkeit", kurz: "Kurzaufenthalt", portal: "Portal-Abzug" };
      // Sprüche: nur für Kriterien mit echtem Wert (ein neutrales 50 ist keine Begründung)
      const quip = {
        preis: (g) => `💶 ${t("Zahlt")} ${money(g.netto_pro_nacht, cur)}/${t("Nacht")} – ${t("Respekt")}`,
        ruhe: (g) => (g.anliegen === 0 ? `🤫 ${t("Schweigsam wie ein Mönch: 0 Anliegen")}` : `🧘 ${t("Pflegeleicht")}: ${num(g.anliegen)} ${t("Anliegen")}`),
        puenktlich: (g) => (g.extra_stunden === 0 ? `⏰ ${t("Pünktlich wie ein Schweizer Uhrwerk")}` : `⏰ ${t("Fast pünktlich")}: +${hrs(g.extra_stunden)}`),
        vorlauf: (g) => `🗓️ ${t("Plant voraus")}: ${num(g.vorlauf_tage)} ${t("Tage vorher gebucht")}`,
        extra: (g) => {
          const ci = hOf(g.check_in), co = hOf(g.check_out);
          const early = ci !== null ? Math.max(0, std.check_in - ci) : 0, late = co !== null ? Math.max(0, co - std.check_out) : 0;
          if (early && late) return `🛏️ ${t("Frühaufsteher und Langschläfer")}: ${hm(ci)} – ${hm(co)} (+${hrs(g.extra_stunden)})`;
          return early ? `🐓 ${t("Frühaufsteher")}: ${t("Check-in")} ${hm(ci)} (+${hrs(early)})` : `😴 ${t("Langschläfer")}: ${t("Check-out")} ${hm(co)} (+${hrs(late)})`;
        },
        billig: (g) => `🏷️ ${t("Schnäppchenjäger")}: ${money(g.netto_pro_nacht, cur)}/${t("Nacht")}`,
        gespraechig: (g) => `✉️ ${t("Brieffreund")}: ${num(g.nachrichten)} ${t("Nachrichten")}`,
        kurz: (g) => (g.naechte === 1 ? `🧽 ${t("Eine Nacht, volle Reinigung")}` : `🧽 ${t("Kurz und schmutzig")}: ${nights(g.naechte)}`),
        portal: (g) => `🍽️ ${t("Das Portal isst mit")}: ${pct(100 - g.netto_quote * 100, 0)} ${t("weg")}`,
      };
      const MEDALS = ["🥇", "🥈", "🥉"];
      const place = (g, i, key) => {
        const sc = g[key];
        const crit = Object.entries(sc.kriterien).filter(([c]) => raw[c](g) !== null).sort((a, b) => b[1] - a[1]);
        const lines = crit.slice(0, 2).map(([c]) => quip[c](g));
        if (key === "gold" && g.stammgast) lines.push(`🏠 ${t("Stammgast – gehört fast zur Familie")}`);
        const tip = `${g.name} · ${fdate(g.anreise)} – ${fdate(g.abreise)} · ${chn(g.kanal)}\n${t("Punkte")}: ${num(sc.punkte, 1)}${key === "gold" && g.stammgast ? ` (${t("inkl. Stammgast-Bonus")})` : ""}\n`
          + Object.entries(sc.kriterien).map(([c, p]) => `${t(NAMES[c])}: ${raw[c](g) ?? t("keine Daten (neutral)")} → ${num(p)}`).join("\n");
        return `<div class="rk click" data-open="${g.id}" data-tip="${esc(tip)}">
          <div class="rm">${MEDALS[i]}</div>
          <div class="rb"><div class="rn"><b>${esc(g.name)}</b><span class="dot" style="background:${chColor(g.kanal)}"></span><span class="sub">${fdate(g.anreise)} – ${fdate(g.abreise)}</span></div>
            ${lines.map((l) => `<div class="rq">${esc(l)}</div>`).join("")}</div>
          <div class="rp">${num(sc.punkte)}<em>${t("Pkt.")}</em></div></div>`;
      };
      const col = (title, sub, list, key) => `<div class="rcol ${key}"><div class="rh">${title}</div><div class="sub">${sub}</div>
        ${list.length ? list.map((g, i) => place(g, i, key)).join("") : `<div class="empty">${t("Keine abgeschlossenen Aufenthalte im Zeitraum")}</div>`}</div>`;
      const cov = m.abdeckung || {};
      const note = `${t("Gewertet")}: ${num(m.gaeste)} ${t("Aufenthalte mit Abreise im Zeitraum")} · ${t("Uhrzeit bekannt")}: ${num(cov.uhrzeit)} · ${t("Nachrichten geladen")}: ${num(cov.nachrichten)}`
        + ` · ${t("Standard")} ${hm(std.check_in)} / ${hm(std.check_out)}`;
      return panel(`🏆 ${t("Ehrentafel")}`, t("Nur zum Spaß – keine Gästebewertung"),
        `${m.zu_wenig ? `<div class="hint">${t("Zu wenig Gäste für eine faire Wertung")} (n = ${num(m.gaeste)} < ${m.min_n}) – ${t("Zeitraum vergrößern")}.</div>` : ""}
        <div class="split2 even">${col(`🏆 ${t("Die Goldene Fußmatte")}`, t("Gäste, die man gern wieder sieht"), m.goldene_fussmatte || [], "gold")}
          ${col(`🪠 ${t("Die Rostige Klobürste")}`, t("Wanderpokal für besonderen Einsatz"), m.rostige_kloburste || [], "buerste")}</div>
        <div class="sub" style="margin-top:10px">${note}</div>`);
    },
  },
  // 10: Service (Antwortzeit)
  // v1.19.0 (Wunsch Betreiber 20.11.2026): Reinigung – wer hat wann welche Wohnung gereinigt (Reinigungsboard,
  // Backend reinigung.stats). Zeitraum wie die übrigen Module (Tag der Abreise); ohne Kanalfilter (Reinigung hängt
  // nicht am Kanal). Aufwand je Person über Gästewechsel, Hunde, Personen und Nächte der abgereisten Gäste.
  reinigung: {
    load: (c) => c.card.store.ws("smoobu/cleaning/stats", { ...c.target, start: iso(c.range[0]), end: iso(c.range[1]) }),
    render: (card, d, m) => {
      const dur = (v) => (v === null || v === undefined ? "–" : Math.abs(v) < 60 ? `${num(v)} min` : `${num(v / 60, 1)} h`);
      const tiles = tilesRow([
        [t("Reinigungen"), num(m.anzahl), m.seit ? `${t("erfasst seit")} ${fdate(m.seit)}` : t("noch keine erfasst"),
          t("Abgehakte Reinigungen im Reinigungsboard mit Abreise im Zeitraum")],
        [t("Kosten"), money(m.kosten || 0, d.apt.currency), `${num((m.minuten_summe || 0) / 60, 1)} h · ${num(m.minuten_gebucht || 0)} ${t("Zeiten gebucht, Rest")} ${num(m.minuten || 60)} min`,
          t("Gebuchte Reinigungszeit (sonst Standard) × Stundenlohn der Person (Einstellungen → Reinigung & Zugang)")],
        [t("Gästewechsel"), num(m.wechsel), m.anzahl ? pct((m.wechsel / m.anzahl) * 100, 0) : "", t("Abreise und Anreise am selben Tag – enges Zeitfenster")],
        [t("Mit Hund"), num(m.hund), m.anzahl ? pct((m.hund / m.anzahl) * 100, 0) : "", t("Abreisende Gäste mit Hund – meist mehr Aufwand")],
        [t("Nicht abgehakt"), num(m.nicht_abgehakt), m.nicht_abgehakt_ohne_zuweisung ? `${num(m.nicht_abgehakt_ohne_zuweisung)} ${t("ohne Zuweisung")}` : "",
          t("Vergangene Abreisen im Zeitraum ohne „Erledigt“, gezählt ab dem ersten Eintrag im Reinigungsboard")],
      ]);
      if (!m.anzahl) return panel(`🧹 ${t("Reinigung")}`, t("Wer hat wann welche Wohnung gereinigt"),
        `${tiles}<div class="empty">${t("Noch keine abgehakten Reinigungen im Zeitraum – die Auswertung beginnt mit dem Reinigungsboard (Seite Reinigung).")}</div>`);
      const people = m.personen.map((p) => p.person);
      const per = `<div class="scroll"><table><thead><tr><th>${t("Person")}</th><th class="n">${t("Reinigungen")}</th><th class="n">${t("Anteil")}</th><th class="n">${t("Kosten")}</th><th class="n" title="${t("Ø Reinigungszeit")}">${t("Zeit Ø")}</th>
          <th class="n">${t("Gästewechsel")}</th><th class="n">🐕</th><th class="n" title="${t("Personen je Reinigung (abgereiste Gäste)")}">${t("Gäste Ø")}</th>
          <th class="n" title="${t("Summe der Nächte der abgereisten Gäste")}">${t("Nächte")}</th>
          <th class="n" title="${t("Median: Zeit vom Check-out bis zum Abhaken")}">${t("Abgehakt nach")}</th><th>${t("Zuletzt")}</th></tr></thead><tbody>
        ${m.personen.map((p) => `<tr><td><b>${esc(p.person)}</b></td><td class="n">${num(p.anzahl)}</td><td class="n">${pct(p.anteil_prozent, 0)}</td>
          <td class="n" title="${p.stundenlohn ? `${num(p.stundenlohn, 2)} €/h` : ""}">${money(p.kosten || 0, d.apt.currency)}</td>
          <td class="n">${p.minuten_je_reinigung ? `${num(p.minuten_je_reinigung)} min` : "–"}</td>
          <td class="n">${num(p.wechsel)}</td><td class="n">${num(p.hund)}</td><td class="n">${p.personen_je_reinigung === null ? "–" : num(p.personen_je_reinigung, 1)}</td>
          <td class="n">${num(p.naechte)}</td><td class="n">${dur(p.verzug_median_min)}</td><td>${fdate(p.letzte)}</td></tr>`).join("")}</tbody></table></div>`;
      const cross = (rows, key, label) => `<div class="scroll"><table><thead><tr><th>${t(label)}</th>${people.map((p) => `<th class="n">${esc(p)}</th>`).join("")}<th class="n">Σ</th></tr></thead><tbody>
        ${rows.map((r) => `<tr><td>${key === "monat" ? esc(D(`${r.monat}-01`).toLocaleDateString(locale(), { month: "short", year: "numeric" })) : esc(r.wohnung)}</td>
          ${people.map((p) => `<td class="n">${r.je_person[p] ? num(r.je_person[p]) : "–"}</td>`).join("")}<td class="n"><b>${num(r.summe)}</b></td></tr>`).join("")}</tbody></table></div>`;
      const shown = card._state.cleanAll ? m.liste : m.liste.slice(0, 15);
      const list = `<div class="scroll"><table><thead><tr><th>${t("Abreise")}</th>${d.info.wohnungen.length > 1 ? `<th>${t("Wohnung")}</th>` : ""}<th>${t("Person")}</th>
          <th>${t("Abgehakt")}</th><th class="n">${t("Zeit")}</th><th class="n">${t("Personen")}</th><th class="n">${t("Nächte")}</th><th></th></tr></thead><tbody>
        ${shown.map((x) => `<tr><td>${fdowLong(x.datum)} ${uhr(x.check_out)}</td>${d.info.wohnungen.length > 1 ? `<td>${codeTag(x.kuerzel)}</td>` : ""}
          <td>${esc(x.person)}${x.abgehakt_von && x.abgehakt_von !== x.person ? ` <span class="sub">(${t("abgehakt von")} ${esc(x.abgehakt_von)})</span>` : ""}</td>
          <td>${x.erledigt_um ? `${fdate(x.erledigt_um)} ${String(x.erledigt_um).slice(11, 16)}` : x.nachgetragen ? t("nachgetragen") : "–"}</td>
          <td class="n">${num(x.minuten || 0)} min${x.minuten_gebucht ? "" : " *"}</td><td class="n">${x.personen ?? "–"}</td><td class="n">${x.naechte ?? "–"}</td>
          <td>${x.wechsel ? `<span class="badge warn">🔄 ${t("Wechsel")}</span>` : ""}${x.hund ? " 🐕" : ""}</td></tr>`).join("")}</tbody></table></div>
        <div class="sub">* ${t("Standardzeit (keine Zeit gebucht)")}</div>
        ${m.liste.length > 15 ? `<button class="lnk" data-k="cleanall">${card._state.cleanAll ? t("Weniger anzeigen") : `${t("Alle")} ${m.liste.length} ${t("anzeigen")}`}</button>` : ""}`;
      return panel(`🧹 ${t("Reinigung")}${neuBadge("neu-reinigung-statistik")}`, t("Wer hat wann welche Wohnung gereinigt"),
        `${tiles}<div class="kl" style="margin-top:12px">${t("Je Person")}</div>${per}
        <div class="split2 even" style="margin-top:12px"><div><div class="kl">${t("Je Monat")}</div>${cross(m.monate, "monat", "Monat")}</div>
          ${m.wohnungen.length > 1 ? `<div><div class="kl">${t("Je Wohnung")}</div>${cross(m.wohnungen, "wohnung", "Wohnung")}</div>` : "<div></div>"}</div>
        <div class="kl" style="margin-top:12px">${t("Letzte Reinigungen")}</div>${list}`);
    },
  },
  service: {
    load: (c) => c.ws("service"),
    render: (card, d, m) => {
      const g = m.gesamt;
      const dur = (v) => (v === null || v === undefined ? "–" : v < 60 ? `${num(v)} min` : v < 1440 ? `${num(v / 60, 1)} h` : `${num(v / 1440, 1)} ${t("Tage")}`);
      const tiles = tilesRow([
        [t("Antwortzeit (Median)"), dur(g.median), `n = ${g.n} ${t("Antworten")}`, t("Zeit von der ersten Gastnachricht bis zur nächsten Nachricht an den Gast (auch automatische)"), g.wenig_daten],
        [t("Antwort unter 1 h"), pct(g.unter_1h, 0), "", "", g.wenig_daten],
        [t("Ausgewertet"), `${num(m.geladen)} / ${num(m.buchungen)}`, m.abruf_laeuft ? t("Abruf läuft …") : t("Buchungen mit Nachrichten-Verlauf"),
          t("Nachrichten werden im Hintergrund gedrosselt nachgeladen (einmalig ab 2020, danach stündlich neue)")],
      ]);
      if (!g.n) return panel(t("Service"), t("Antwortzeit auf Gästenachrichten"), `${tiles}${effortHtml(m.aufwand)}<div class="empty">${m.geladen ? t("Keine Gastnachrichten im Zeitraum") : t("Noch keine Nachrichten ausgewertet – der Abruf startet etwa 10 Minuten nach dem Start von Home Assistant.")}</div>`);
      const hist = vbars(m.verteilung.map((x) => ({ label: x.fach, value: x.anzahl })), { W: card.chartW(0.48, 340), H: 180 });
      const ch = hbars(m.kanaele.map((k) => ({ label: chn(k.kanal), dot: chColor(k.kanal), color: chColor(k.kanal), value: k.median, n: k.n,
        tip: `${chn(k.kanal)}: Median ${dur(k.median)} · ${pct(k.unter_1h, 0)} < 1 h · n = ${k.n}` })), { fmt: dur });
      return panel(t("Service"), t("Antwortzeit auf Gästenachrichten, Buchungen mit Anreise im Zeitraum"),
        `${tiles}<div class="split2 even"><div><div class="kl">${t("Verteilung der Antwortzeiten")}</div>${hist}</div>
          <div><div class="kl">${t("Median je Kanal")}</div>${ch}</div></div>${effortHtml(m.aufwand)}`);
    },
  },
  // 11: Datentabelle aller Buchungen im Filter + CSV
  tabelle: {
    load: (c) => c.card.store.ws("smoobu/bookings", { ...c.target, start: iso(c.range[0]), end: iso(c.range[1]), ...(c.channels.length ? { channels: c.channels } : {}) }),
    render: (card, d, m) => {
      const cur = d.apt.currency;
      const rows = (m.buchungen || []).filter((b) => !b.blockiert).sort((a, b) => b.anreise.localeCompare(a.anreise));
      const shown = card._state.tableAll ? rows : rows.slice(0, 25);
      const body = shown.map((b) => `<tr class="click${b.storniert ? " muted" : ""}" data-open="${b.id}"><td>${fdate(b.anreise)}</td><td>${fdate(b.abreise)}</td>
        <td>${esc(b.gast || "–")}${card.code(b)}${b.hund ? " 🐕" : ""}</td><td><span class="dot" style="background:${chColor(b.kanal)}"></span> ${esc(chn(b.kanal))}</td>
        <td class="n">${b.naechte}</td><td class="n">${b.personen ?? "–"}</td><td class="n">${money(b.brutto, cur)}</td><td class="n">${money(b.netto, cur)}</td>
        <td class="n">${b.vorlauf_tage ?? "–"}</td><td>${b.storniert ? `<span class="badge bad">${t("storniert")}</span>` : esc(t(b.status || ""))}</td></tr>`).join("");
      const more = rows.length > 25 ? `<button class="lnk" data-k="tableall">${card._state.tableAll ? t("Weniger anzeigen") : `${t("Alle")} ${rows.length} ${t("anzeigen")}`}</button>` : "";
      return panel(t("Datentabelle"), `${rows.length} ${t("Buchungen im Filter (inkl. Stornos)")}`,
        `<div class="scroll"><table><thead><tr><th>${t("Anreise")}</th><th>${t("Abreise")}</th><th>${t("Gast")}</th><th>${t("Kanal")}</th><th class="n">${t("Nächte")}</th>
          <th class="n">${t("Personen")}</th><th class="n">${t("Umsatz")}</th><th class="n">${t("Erlös")}</th><th class="n">${t("Vorlauf")}</th><th>${t("Status")}</th></tr></thead>
          <tbody>${body || `<tr><td colspan="10" class="empty">${t("Keine Buchungen")}</td></tr>`}</tbody></table></div>
          <div class="row" style="margin-top:8px">${more}<span class="grow"></span></div>`,
        `<button class="btn flat" data-k="csv">${t("CSV exportieren")}</button>`);
    },
  },
};
// v1.17.1: Kommunikationsaufwand je Kanal (Wunsch Betreiber 16.11.2026): Welche Portal-Gäste brauchen generell
// die meiste Kommunikation? Je Kanal, nicht je Gast. Hauptwert = Anliegen je Buchung (Folge von
// Gastnachrichten bis zur Antwort), dazu Gastnachrichten je Buchung, Anteil mit Nachricht, Index (Ø = 100).
// Eigene Nachrichten zählen nicht (automatische Smoobu-Vorlagen sind nicht erkennbar).
function effortHtml(a) {
  if (!a || !a.kanaele?.length) return "";
  const g = a.gesamt;
  const max = Math.max(...a.kanaele.map((k) => k.anliegen_je_buchung || 0), 0.01);
  const rows = a.kanaele.map((k) => {
    const w = ((k.anliegen_je_buchung || 0) / max) * 100;
    const idx = k.index === null || k.index === undefined ? "–" : num(k.index);
    const cls = k.index > 115 ? "bad" : k.index < 85 ? "good" : "";
    return `<tr class="${k.wenig_daten ? "low" : ""}"><td><span class="dot" style="background:${chColor(k.kanal)}"></span> ${esc(chn(k.kanal))}</td>
      <td class="n" style="min-width:140px"><b>${num(k.anliegen_je_buchung, 2)}</b>
        <div class="bar-in" style="width:${w}%;background:${chColor(k.kanal)}"></div></td>
      <td class="n">${num(k.gast_je_buchung, 1)}</td><td class="n">${pct(k.anteil_mit_nachricht, 0)}</td>
      <td class="n"><span class="badge ${cls}">${idx}</span></td><td class="n">${num(k.buchungen)}${k.wenig_daten ? ` <span class="lowtag">${t("wenig Daten")}</span>` : ""}</td></tr>`;
  }).join("");
  const top = a.kanaele.find((k) => !k.wenig_daten && k.index > 100);
  const lead = top ? `<p class="sub" style="margin:4px 0 8px">${t("Am meisten Kommunikation")}: <b>${esc(chn(top.kanal))}</b> –
      ${num(top.anliegen_je_buchung, 1)} ${t("Anliegen je Buchung")} (${t("Ø aller Kanäle")} ${num(g.anliegen_je_buchung, 1)}, Index ${num(top.index)}).</p>` : "";
  return `<div class="kl" style="margin-top:18px">${t("Kommunikationsaufwand je Kanal")}</div>${lead}
    <div class="scroll"><table><thead><tr><th>${t("Kanal")}</th><th class="n">${t("Anliegen je Buchung")}</th><th class="n">${t("Gastnachrichten je Buchung")}</th>
      <th class="n">${t("Buchungen mit Nachricht")}</th><th class="n">Index</th><th class="n">n</th></tr></thead><tbody>${rows}</tbody>
      <tfoot><tr><td>${t("Alle Kanäle")}</td><td class="n">${num(g.anliegen_je_buchung, 2)}</td><td class="n">${num(g.gast_je_buchung, 1)}</td>
        <td class="n">${pct(g.anteil_mit_nachricht, 0)}</td><td class="n">100</td><td class="n">${num(g.buchungen)}</td></tr></tfoot></table></div>
    <div class="legend gloss"><span><b>${t("Anliegen")}</b> = ${t("Gastnachrichten bis zur nächsten Antwort, mehrere am Stück zählen einmal")}</span>
      <span><b>Index</b> = ${t("Anliegen je Buchung im Verhältnis zum Ø aller Kanäle (100 = Durchschnitt, 150 = 1,5-fach)")}</span>
      <span><b>n</b> = ${t("ausgewertete Buchungen mit Anreise im Zeitraum")}</span>
      <span>${t("Nur Nachrichten, die über Smoobu laufen; eigene und automatische Nachrichten zählen nicht; Buchungen ganz ohne Verlauf (bei Smoobu oft vor 2024) fehlen")}</span></div>`;
}
// v1.18.0 (Wunsch Betreiber 20.11.2026): Vorlagen für den Baukasten – füllen nur den Entwurf, gespeichert wird erst
// mit „Speichern“. Gruppierungen bewusst ohne „Jahr“: der Baukasten rechnet im gewählten Zeitraum (meist ein Jahr),
// eine Jahres-Gruppierung hätte dort nur einen Balken. Kennzahlen, die die Installation nicht kennt (z. B.
// Deckungsbeitrag ohne Kostenangaben), werden ausgeblendet (Abgleich mit meta.kennzahlen).
const MODULE_PRESETS = [
  { title: "Umsatz je Monat nach Kanal", measure: "umsatz", dimension: "monat", split: "kanal", view: "balken",
    tip: "Welcher Kanal trägt in welchem Monat den Umsatz?" },
  { title: "Auslastung nach Wochentag", measure: "auslastung", dimension: "wochentag", split: "", view: "balken",
    tip: "Welche Nächte bleiben am häufigsten leer?" },
  { title: "Preis je Nacht nach Saison und Kanal", measure: "adr", dimension: "saison", split: "kanal", view: "heatmap",
    tip: "Wo ist der Preis je Nacht je Saison am höchsten?" },
  { title: "Erlös je Nacht nach Aufenthaltsdauer", measure: "netto_pro_nacht", dimension: "aufenthalt", split: "", view: "balken",
    tip: "Bringen kurze Aufenthalte mehr je Nacht?" },
  { title: "Vorlauf nach Kanal", measure: "vorlauf", dimension: "kanal", split: "", view: "balken",
    tip: "Wie früh buchen Gäste je Kanal (Median)?" },
  { title: "Stammgäste und Neukunden", measure: "netto_pro_nacht", dimension: "stammgast", split: "", view: "tabelle",
    tip: "Erlös je Nacht von Stammgästen im Vergleich" },
  { title: "Stornoquote je Kanal", measure: "stornoquote", dimension: "kanal", split: "", view: "tabelle",
    tip: "Welcher Kanal storniert am häufigsten?" },
  { title: "Gäste mit Hund je Saison", measure: "hund_anteil", dimension: "saison", split: "", view: "balken",
    tip: "Wann kommen die meisten Hunde?" },
  { title: "Aufenthaltsdauer im Jahresverlauf", measure: "aufenthalt", dimension: "monat_im_jahr", split: "", view: "linie",
    tip: "Median der Nächte je Anreisemonat" },
  { title: "Gästesprachen", measure: "buchungen", dimension: "sprache", split: "", view: "balken",
    tip: "Buchungen nach Sprache des Gastes" },
  { title: "Personen je Buchung nach Saison", measure: "personen", dimension: "saison", split: "", view: "balken",
    tip: "Familien im Sommer, Paare im Winter?" },
  { title: "Deckungsbeitrag je Monat", measure: "db", dimension: "monat", split: "", view: "balken",
    tip: "Erlös minus variable Kosten je Monat" },
  { title: "Buchungswert", measure: "buchungswert", dimension: "monat", split: "", view: "kennzahl",
    tip: "Ø Buchungswert (Umsatz) als große Zahl" },
];
// Pfade der Ansichten des Dashboards, in dem `node` steckt (über hui-root/hui-view); null = unbekannt.
// v1.19.0 (Korrektur 21.11.2026): auch für Sprung-Buttons genutzt, damit ein fehlender Reiter nicht auf die Startansicht umleitet.
function viewPathsOf(node) {
  let n = node;
  for (let i = 0; i < 80 && n; i++) {
    n = n.parentNode || n.host;
    const views = n?.lovelace?.config?.views;
    if (Array.isArray(views)) return new Set(views.map((v, j) => String(v.path ?? j)));
  }
  return null;
}
const draftKey = (dr) => JSON.stringify([dr.measure, dr.dimension, dr.split || "", dr.view]);
// Baukasten-Modul: Kennzahl × Gruppierung (× Aufteilung) in der gewählten Darstellung
const CUSTOM_MODULE = {
  load: (c, def) => c.q(def.measure, def.view === "kennzahl" ? "gesamt" : def.dimension, c.range, def.split && def.view !== "kennzahl" ? { split: def.split } : {}),
  // extra (v1.18.0): Kopf-Aktionen (Darstellungs-Umschalter, Bearbeiten); in der Baukasten-Vorschau leer
  render: (card, d, res, def, extra = "") => {
    const cur = d.apt.currency;
    const unit = res.einheit;
    const f = (v, long) => fmtUnit(unit, v, cur, long);
    const sub = `${esc(res.bezeichnung)} × ${t(DIM_LABEL[def.dimension] || def.dimension)}${def.split ? ` × ${t(DIM_LABEL[def.split] || def.split)}` : ""}`;
    const title = esc(def.title || res.bezeichnung);
    if (def.view === "kennzahl") {
      const c = statCell(res);
      return panel(title, sub, `<div class="mtile big${c.n < 5 ? " low" : ""}"><div class="kv">${f(c.wert)}</div><div class="ks">n = ${c.n}${c.n < 5 ? ` · ${t("wenig Daten")}` : ""}</div></div>`, extra);
    }
    const rows = res.zeilen || [];
    // v1.18.0: Kanalnamen wie überall in der Karte anzeigen (chn: „Direct booking“ → „Direktbuchung“), sonst übersetzen
    const nm = (dim, v) => (dim === "kanal" ? chn(v) : t(v));
    const labels = rows.map((z) => (["monat", "woche", "buchungsmonat"].includes(def.dimension) ? binLabel(z.fach) : nm(def.dimension, z.fach)));
    const series = (res.serien || []).map((name, i) => ({ name: name === "Gesamt" ? res.bezeichnung : nm(def.split, name), color: seriesColor(name, def.split, i),
      values: rows.map((z) => z.werte[name]?.wert ?? null), n: rows.map((z) => z.werte[name]?.n ?? 0) }));
    if (!rows.length) return panel(title, sub, `<div class="empty">${t("Keine Daten")}</div>`, extra);
    if (def.view === "tabelle") {
      return panel(title, sub, `<div class="scroll"><table><thead><tr><th>${t(DIM_LABEL[def.dimension])}</th>${series.map((s) => `<th class="n">${esc(s.name)}</th>`).join("")}</tr></thead>
        <tbody>${rows.map((z, i) => `<tr><td>${esc(labels[i])}</td>${series.map((s) => `<td class="n${s.n[i] < 5 ? " muted" : ""}" title="n = ${s.n[i]}">${f(s.values[i])}<span class="sub2">n = ${s.n[i]}</span></td>`).join("")}</tr>`).join("")}</tbody></table></div>`, extra);
    }
    if (def.view === "heatmap") {
      const vals = series.flatMap((s) => s.values).filter((v) => v !== null);
      const lo = Math.min(...vals, 0), hi = Math.max(...vals, 1e-9);
      const cols = `grid-template-columns: minmax(70px, auto) repeat(${series.length}, minmax(56px, 1fr))`;
      let html = `<div></div>${series.map((s) => `<div class="h">${esc(s.name)}</div>`).join("")}`;
      rows.forEach((z, i) => {
        html += `<div class="rl">${esc(labels[i])}</div>`;
        for (const s of series) {
          const v = s.values[i];
          const a = v === null ? 0 : 0.08 + 0.8 * ((v - lo) / (hi - lo || 1));
          html += `<div class="c${s.n[i] < 5 ? " low" : ""}${v === null ? " none" : ""}" style="${v === null ? "" : `background:color-mix(in srgb, var(--sm-accent) ${Math.round(a * 100)}%, var(--sm-surf));${heatInk(a)}`}"
            data-tip="${esc(`${labels[i]} · ${s.name}: ${f(v, true)} · n = ${s.n[i]}`)}">${f(v)}</div>`;
        }
      });
      return panel(title, sub, `<div class="scroll"><div class="mx" style="${cols};min-width:0">${html}</div></div>`, extra);
    }
    return panel(title, sub, `${seriesChart({ labels, series, kind: def.view, fmt: (v) => f(v), W: card.chartW(1, 360) })}
      ${legendOf(series, (s) => (ADDITIVE.has(def.measure) ? f(s.values.reduce((a, v) => a + (v || 0), 0)) : ""))}`, extra);
  },
};

class SmoobuStatsCard extends SmoobuCard {
  // Optionen: period (monat|quartal|saison|jahr), compare (stichtag|vorjahr|vorperiode),
  // matrix_exclude_years (aus dem Ø der Saison-Matrix ausgenommene Jahre, Standard 2020 = Lockdown),
  // matrix_since (erstes Jahr der Matrix, Standard = erste Anreise in den Daten)
  static defaults = { title: "", period: "jahr", compare: "stichtag", matrix_exclude_years: [2020], matrix_since: null, simple_users: [] };
  static initialState = (c) => ({ ptype: c.period, anchor: null, from: null, to: null, compare: c.compare, channels: [],
    raster: "auto", focus: "umsatz", matrix: "auslastung", paceYear: null, edit: false, builder: false, tableAll: false,
    bzMeasure: "naechte", bzBasis: "alle", bzView: "kalender", // Standard „Gebucht im → für“ (Wunsch Betreiber 16.11.2026)
    draft: { title: "", measure: "umsatz", dimension: "monat", split: "", view: "balken" },
    editId: null /* v1.18.0: id des eigenen Moduls, das im Baukasten bearbeitet wird (null = neues Modul) */ });
  static css = `
    ha-card { background: none; border: 0; padding: 0; overflow: visible; position: relative; }
    .panel { background: var(--sm-surf); border: 1px solid var(--sm-line); border-radius: var(--sm-r); padding: 18px 20px; min-width: 0; }
    .panel + .panel, .two { margin-top: var(--sm-gap); }
    .ph { display: flex; justify-content: space-between; align-items: baseline; gap: 10px 14px; margin-bottom: 10px; flex-wrap: wrap; }
    .ph h2 { font-size: 1rem; }
    .ph .sub { flex: 1 1 auto; }
    .ph .seg { max-width: 100%; overflow-x: auto; scrollbar-width: none; }
    /* Kopf: Aussage-Satz */
    .lede { display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; flex-wrap: wrap; margin: 4px 2px 14px; }
    .lede h1 { margin: 0; font-size: clamp(24px, 2.6vw, 34px); line-height: 1.12; font-weight: 650; letter-spacing: -.022em; max-width: 30ch; }
    .lede p { margin: 8px 0 0; font-size: 1.02rem; line-height: 1.5; max-width: 72ch; color: var(--sm-ink); }
    .lede p.m { color: var(--sm-muted); font-size: .92rem; margin-top: 4px; }
    .kick { font-size: .8rem; font-weight: 650; letter-spacing: .06em; text-transform: uppercase; color: var(--sm-accent); margin-bottom: 6px; }
    /* Filterleiste: gemeinsam mit Finanzen (FBAR_CSS, v1.18.0b8) */
    ${FBAR_CSS}
    .seg button { white-space: nowrap; }
    /* Modul 1: Kennzahlenleiste */
    .kpis { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); background: var(--sm-surf); border: 1px solid var(--sm-line);
      border-radius: var(--sm-r); overflow: hidden; }
    @media (max-width: 1250px) { .kpis { grid-template-columns: repeat(4, minmax(0, 1fr)); } }
    @media (max-width: 700px) { .kpis { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
    .kpi { padding: 12px 16px 10px; border-right: 1px solid var(--sm-line); border-bottom: 1px solid var(--sm-line); margin: 0 -1px -1px 0;
      min-width: 0; cursor: pointer; background: none; text-align: left; font: inherit; color: inherit; border-top: 0; border-left: 0;
      position: relative; }
    .kpi:hover { background: var(--sm-surf2); }
    .kpi[aria-pressed="true"] { background: color-mix(in srgb, var(--sm-accent) 9%, var(--sm-surf)); }
    .kpi[aria-pressed="true"]::before { content: ""; position: absolute; left: 0; right: 0; top: 0; height: 3px; background: var(--sm-accent); }
    .kpi.low .kv, .kpi.low .spark { opacity: .45; }
    .kl { font-size: .82rem; color: var(--sm-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .kv { font-size: 1.5rem; font-weight: 650; letter-spacing: -.025em; margin: 3px 0 1px; display: flex; align-items: baseline; gap: 6px 8px; flex-wrap: wrap; }
    .ks { font-size: .76rem; color: var(--sm-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .spark { width: 100%; height: 28px; margin-top: 6px; display: block; }
    .spark polyline { fill: none; stroke: var(--sm-accent); stroke-width: 1.7; vector-effect: non-scaling-stroke; stroke-linejoin: round; }
    .spark circle { fill: var(--sm-accent); }
    .spark polyline.cmp { stroke: var(--sm-muted); stroke-opacity: .5; stroke-width: 1.4; stroke-dasharray: 3 2; }
    .lowtag { font-size: .7rem; font-weight: 650; color: var(--sm-warn); }
    .bar-in { height: 5px; border-radius: 3px; background: var(--sm-accent); margin: 3px 0 0 auto; max-width: 100%; }
    tr.low td { opacity: .72; }
    .focus { margin-top: var(--sm-gap); }
    /* Diagramme */
    svg.ch { display: block; width: 100%; height: auto; color: var(--sm-ink); font-family: inherit; overflow: visible; }
    .legend { display: flex; flex-wrap: wrap; gap: 4px 16px; font-size: .8rem; margin-top: 8px; color: var(--sm-muted); }
    .legend span { display: inline-flex; align-items: center; gap: 6px; white-space: nowrap; }
    .legend i { width: 12px; height: 10px; border-radius: 3px; display: inline-block; }
    .legend i.ln { height: 0; border-top: 2px dashed currentColor; border-radius: 0; width: 18px; }
    .legend i.ln.solid { border-top-style: solid; border-top-width: 3px; }
    .legend b { color: var(--sm-ink); font-weight: 600; }
    /* Modul 2: Pace + Prognose */
    .two { display: grid; grid-template-columns: minmax(0, 2fr) minmax(260px, 1fr); gap: var(--sm-gap); }
    @media (max-width: 1000px) { .two { grid-template-columns: 1fr; } }
    .two > .panel { margin-top: 0; }
    .fc .big { font-size: 2.1rem; font-weight: 650; letter-spacing: -.03em; margin: 4px 0 0; }
    .fc .range { font-size: .92rem; color: var(--sm-muted); margin-bottom: 12px; }
    .fc .bandbar { position: relative; height: 10px; border-radius: 5px; background: var(--sm-surf2); margin: 6px 0 16px; border: 1px solid var(--sm-line); }
    .fc .bandbar .b { position: absolute; top: -1px; bottom: -1px; border-radius: 5px; background: color-mix(in srgb, var(--sm-accent) 30%, transparent); }
    .fc .bandbar .g { position: absolute; top: -1px; bottom: -1px; left: 0; border-radius: 5px 0 0 5px; background: var(--sm-accent); }
    .fc .bandbar .m { position: absolute; top: -5px; width: 3px; height: 18px; border-radius: 2px; background: var(--sm-ink); transform: translateX(-1px); }
    .fc dl { display: grid; grid-template-columns: 1fr auto; gap: 7px 12px; margin: 0; font-size: .9rem; }
    .fc dt { color: var(--sm-muted); } .fc dd { margin: 0; text-align: right; font-weight: 600; white-space: nowrap; }
    .fc .note { font-size: .78rem; color: var(--sm-muted); margin-top: 12px; line-height: 1.4; }
    .fc.low .big { opacity: .5; }
    /* v1.18.0: Bewertung & Empfehlung */
    .emp-head { display: flex; flex-wrap: wrap; gap: 10px 26px; margin-bottom: 14px; }
    .emp-head .kv.sm { font-size: 1.15rem; }
    .emp-head .dot { display: inline-block; width: 8px; height: 8px; border-radius: 50%; }
    .emp-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(270px, 1fr)); gap: var(--sm-gap); }
    .emp-m { border: 1px solid var(--sm-line); border-radius: var(--sm-r); padding: 12px 14px; display: grid; gap: 8px; align-content: start; }
    .emp-m .ks, .emp-r .ks, .emp-foot { white-space: normal; overflow: visible; }
    .emp-m .row { display: flex; gap: 8px; align-items: center; }
    .band { position: relative; height: 10px; border-radius: 5px; background: var(--sm-surf2); border: 1px solid var(--sm-line); margin-top: 4px; }
    .band .b { position: absolute; top: -1px; bottom: -1px; border-radius: 5px; background: color-mix(in srgb, var(--sm-accent) 28%, transparent); }
    .band .md { position: absolute; top: -4px; width: 2px; height: 16px; background: var(--sm-muted); transform: translateX(-1px); }
    .band .pt { position: absolute; top: -4px; width: 14px; height: 14px; border-radius: 50%; background: var(--sm-ink); border: 2px solid var(--sm-surf); transform: translateX(-7px); }
    .band .pt.bad { background: var(--sm-bad); } .band .pt.good { background: var(--sm-good); }
    .emp-r { display: grid; gap: 3px; padding: 9px 11px; border-radius: var(--sm-rs); background: var(--sm-surf2); border-left: 4px solid var(--sm-line); font-size: .88rem; }
    .emp-r.warn { border-left-color: var(--sm-warn); } .emp-r.good { border-left-color: var(--sm-good); }
    .emp-m details summary { cursor: pointer; font-size: .84rem; color: var(--sm-muted); }
    table.mini { width: 100%; font-size: .84rem; margin: 6px 0; } table.mini td.neg { color: var(--sm-bad); font-weight: 600; }
    ul.emp-h { margin: 0; padding-left: 18px; display: grid; gap: 10px; font-size: .9rem; }
    ul.emp-h .chips { margin-top: 5px; } .chip.warn { border-color: var(--sm-warn); }
    .emp-apt { margin: 16px 0 8px; font-size: 1rem; }
    ul.emp-c { margin: 0; padding: 0; list-style: none; display: grid; gap: 6px; font-size: .88rem; }
    ul.emp-c li { display: flex; gap: 8px; align-items: center; } ul.emp-c .sub { display: block; }
    .emp-r .row .btn.sm, ul.emp-h .btn.sm { padding: 5px 12px; font-size: .84rem; }
    /* Modul 3: Saison-Matrix */
    .mx { display: grid; gap: 3px; font-size: .8rem; min-width: 560px; }
    .mx .h { color: var(--sm-muted); font-weight: 600; text-align: center; padding: 2px 0 4px; font-size: .76rem; }
    .mx .rl { color: var(--sm-muted); font-weight: 600; display: flex; align-items: center; font-size: .78rem; }
    .mx .c { border-radius: 6px; padding: 7px 4px; text-align: center; white-space: nowrap; cursor: default;
      border: 1px solid transparent; }
    /* wenig Daten: Farbe bleibt lesbar (sonst wäre die Matrix bei ~4 Buchungen/Monat fast ganz blass), Zahl kursiv + Punkt */
    .mx .c.low { font-style: italic; position: relative; }
    .mx .c.low::after { content: ""; position: absolute; top: 4px; right: 4px; width: 5px; height: 5px; border-radius: 50%; background: var(--sm-warn); }
    .mx .c.open { border: 1px dashed color-mix(in srgb, var(--sm-ink) 45%, transparent); }
    .mx .c.sel { box-shadow: inset 0 0 0 1.5px var(--sm-ink); }
    .mx .c.none { color: var(--sm-muted); background: var(--sm-surf2); }
    .mx .avg { background: var(--sm-surf2); font-weight: 650; }
    .mx .tot { font-weight: 650; }
    .mx .gap { grid-column: 1 / -1; height: 4px; }
    /* v1.18.0 (Wunsch Betreiber 20.11.2026): kleiner Abweichungs-Indikator unter dem Wert. Eigener heller Grund,
       damit Grün/Rot auch auf dunkel eingefärbten Zellen lesbar bleibt */
    .dv { display: block; width: fit-content; margin: 2px auto 0; padding: 0 4px; border-radius: 4px; font-size: .7rem; font-weight: 650;
      font-style: normal; line-height: 1.35; background: var(--sm-surf); color: var(--sm-muted); }
    .dv.dv-up { color: var(--sm-good); } .dv.dv-dn { color: var(--sm-bad); }
    .dv.dv-mu { color: var(--sm-muted); } /* offener Monat/laufendes Jahr: nur Buchungsstand, keine Bewertungsfarbe */
    .legend .dv { display: inline-block; margin: 0; }
    .scale { display: inline-flex; align-items: center; gap: 6px; }
    .scale i { width: 84px; height: 10px; border-radius: 3px; display: inline-block; }
    /* Tooltip */
    .tt { position: absolute; z-index: 9; pointer-events: none; background: var(--sm-ink); color: var(--sm-surf); font-size: .8rem; line-height: 1.4;
      padding: 7px 10px; border-radius: 8px; white-space: pre-line; max-width: 300px; box-shadow: 0 6px 20px rgba(0,0,0,.22); }
    .tt[hidden] { display: none; }
    .hint { margin-top: var(--sm-gap); text-align: center; font-size: .86rem; color: var(--sm-muted); }
    /* Teilschritte 3/4: Module, Anordnen, Baukasten */
    .mod + .mod { margin-top: var(--sm-gap); }
    .mod > .panel + .panel, .mod > .panel.focus { margin-top: var(--sm-gap); }
    .mbar { display: flex; align-items: center; gap: 8px; padding: 6px 10px; margin-bottom: 6px; border: 1px dashed var(--sm-accent);
      border-radius: var(--sm-rs); background: color-mix(in srgb, var(--sm-accent) 6%, transparent); font-size: .86rem; }
    .mbar.off { opacity: .6; }
    .step:disabled { opacity: .35; cursor: default; }
    .btn.sm { padding: 4px 11px; font-size: .8rem; }
    .btn[aria-pressed="true"] { background: var(--sm-accent); color: var(--sm-acc-ink); }
    .grow { flex: 1 1 auto; }
    .builder .bform { display: flex; flex-wrap: wrap; gap: 10px 16px; align-items: flex-end; }
    .builder label { display: flex; flex-direction: column; gap: 4px; font-size: .76rem; color: var(--sm-muted); font-weight: 600; }
    /* v1.18.0: Vorlagen + Vorschau im Baukasten */
    .builder { scroll-margin-top: 150px; } /* Sprung über „Bearbeiten“: Kopf nicht unter der mitlaufenden Filterleiste */
    .builder .kl .sub { font-weight: 400; margin-left: 6px; }
    .builder .presets { display: flex; flex-wrap: wrap; gap: 6px; margin: 6px 0 14px; }
    .builder .chip.on { border-color: var(--sm-accent); background: color-mix(in srgb, var(--sm-accent) 12%, transparent); }
    .builder .pview { margin-top: 6px; border: 1px dashed var(--sm-line); border-radius: var(--sm-r); padding: 4px; }
    .builder .pview > .panel { border: 0; }
    .split2 { display: grid; grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr); gap: 20px; align-items: start; }
    .split2.even { grid-template-columns: 1fr 1fr; }
    .quad { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 18px; }
    @media (max-width: 1250px) { .quad { grid-template-columns: 1fr 1fr; } }
    @media (max-width: 1000px) { .split2, .split2.even { grid-template-columns: minmax(0, 1fr); } }
    @media (max-width: 700px) { .quad { grid-template-columns: 1fr; } }
    .hb { display: flex; flex-direction: column; gap: 6px; }
    .hr { display: grid; grid-template-columns: minmax(70px, 34%) 1fr auto; gap: 10px; align-items: center; font-size: .84rem; }
    .hr.low { opacity: .5; }
    .hl { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; display: flex; align-items: center; gap: 6px; }
    .ht { height: 12px; background: var(--sm-surf2); border-radius: 4px; display: flex; overflow: hidden; }
    .ht i { display: block; height: 100%; }
    /* Doppelbalken (Gäste): oben Buchungen, darunter Nächte */
    .ht.dual { height: 14px; flex-direction: column; gap: 2px; background: none; }
    .ht.dual i { height: 6px; border-radius: 3px; background: var(--sm-accent); min-width: 0; }
    .ht.dual i.n { background: color-mix(in srgb, var(--sm-accent) 40%, var(--sm-surf2)); }
    .hv { white-space: nowrap; font-weight: 600; text-align: right; }
    .hv em { font-style: normal; font-weight: 400; color: var(--sm-muted); margin-left: 6px; font-size: .76rem; }
    .hm { display: grid; gap: 2px; font-size: .7rem; min-width: 0; }
    .hm .h { color: var(--sm-muted); text-align: center; font-size: .7rem; }
    .hm .rl { color: var(--sm-muted); font-weight: 600; font-size: .74rem; display: flex; align-items: center; }
    .hc { height: 18px; border-radius: 3px; }
    .hc.none { background: transparent; }
    .mt { display: grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); gap: 10px; margin-bottom: 14px; }
    /* Ehrentafel (v1.18.0b7) */
    .rcol { display: flex; flex-direction: column; gap: 8px; min-width: 0; }
    .rcol .rh { font-weight: 700; font-size: 1rem; }
    .rk { display: grid; grid-template-columns: 34px 1fr auto; gap: 10px; align-items: center; padding: 8px 10px; border-radius: 10px;
      background: var(--sm-surf2); cursor: pointer; }
    .rk:hover { outline: 1px solid var(--sm-line); }
    .rcol.gold .rk { border-left: 4px solid #C9A227; }
    .rcol.buerste .rk { border-left: 4px solid #8B5A2B; }
    .rm { font-size: 1.6rem; text-align: center; }
    .rn { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
    .rq { font-size: .82rem; color: var(--sm-muted); margin-top: 2px; }
    .rp { font-weight: 700; font-size: 1.1rem; text-align: right; white-space: nowrap; }
    .rp em { font-style: normal; font-weight: 400; font-size: .72rem; color: var(--sm-muted); margin-left: 3px; }
    .mtile { background: var(--sm-surf2); border-radius: var(--sm-rs); padding: 10px 14px; }
    .mtile.low .kv { opacity: .5; }
    .mtile .kv { font-size: 1.35rem; }
    .mtile.big .kv { font-size: 2.2rem; }
    .ins { padding-left: 18px; margin: 4px 0; font-size: .86rem; } .ins li { margin: 4px 0; }
    /* v1.18.0: DB-Brücke (Wasserfall, waagerecht) */
    .wf { display: flex; flex-direction: column; gap: 8px; margin-top: 6px; }
    .wr { display: grid; grid-template-columns: minmax(120px, 38%) 1fr auto; gap: 10px; align-items: center; font-size: .84rem; }
    .wl .sub2 { display: block; font-size: .7rem; color: var(--sm-muted); }
    .wt { position: relative; height: 18px; background: var(--sm-surf2); border-radius: 4px; }
    .wt i { position: absolute; top: 2px; bottom: 2px; border-radius: 3px; }
    .wt i.tot { background: var(--sm-accent); } .wt i.pos { background: var(--sm-good); } .wt i.neg { background: var(--sm-bad); }
    .wv { font-weight: 650; min-width: 72px; text-align: right; }
    .wv.pos { color: var(--sm-good); } .wv.neg { color: var(--sm-bad); }
    td .sub2 { display: block; font-size: .7rem; color: var(--sm-muted); }
    @media (max-width: 700px) {
      .panel { padding: 14px 14px; }
      .kpi { padding: 10px 12px 8px; }
      .kv { font-size: 1.3rem; }
      .fc .big { font-size: 1.8rem; }
    }
  `;
  // Werkbank oder Einfach (je Gerät; ohne gespeicherte Wahl: Nutzer aus simple_users oder schmale Fenster = Einfach)
  // v1.17.1: simple_users = Liste von HA-Benutzernamen oder -IDs, die ohne eigene Wahl mit „Einfach“ starten
  get mode() {
    const m = lsGet(STATS_MODE_KEY, "");
    if (m === "werkbank" || m === "einfach") return m;
    const u = this._hass?.user || {};
    const su = (this._config.simple_users || []).map((x) => String(x).toLowerCase());
    if (su.includes(String(u.name || "").toLowerCase()) || su.includes(String(u.id || "").toLowerCase())) return "einfach";
    return (window.innerWidth || 1200) < 700 ? "einfach" : "werkbank";
  }
  // v1.17.1: neu zeichnen, wenn eine Kopfzeile mit Wohnungsauswahl erscheint/verschwindet
  _listen() {
    super._listen();
    const onHdr = () => { if (this._data) this.render(); };
    HeaderApts.listeners.add(onHdr);
    const base = this._unsub;
    this._unsub = () => { base?.(); HeaderApts.listeners.delete(onHdr); };
  }
  async load() {
    await syncStatsLayout(this._hass); // v1.18.0: Anordnung aus dem HA-Benutzerprofil (einmal je Seitenaufruf)
    const info = await this.store.getInfo();
    const apt = await this.apartment();
    const s = this._state;
    const today = info.heute;
    const range = statsRange(s, today);
    const cmp = statsCompare(s, range, today);
    const simple = this.mode === "einfach";
    const base = { ...this.target, mode: "query" };
    if (s.channels.length) base.channels = s.channels;
    const q = (measure, dimension, [a, b], extra = {}) =>
      this.store.ws("smoobu/stats", { ...base, measure, dimension, start: iso(a), end: iso(b), ...extra });
    const days = Math.round((range[1] - range[0]) / 86400000);
    const raster = s.raster === "auto" ? (days <= 100 ? "woche" : "monat") : s.raster;
    const cmpExtra = cmp.asOf ? { as_of: cmp.asOf } : {};
    // Modul 1: je Kennzahl Gesamtwert (Zeitraum + Vergleich) und Verlauf im Raster (Zeitraum + Vergleich)
    const kpiIds = simple ? STATS_EINFACH : STATS_KPIS.map((k) => k.id);
    // v1.18.0b7: Bei „Stichtag Vorjahr“ zusätzlich den Endstand des Vergleichszeitraums laden – aber nur,
    // wenn der Vergleichszeitraum am Stichtag noch nicht vorbei war (sonst sind Stand und Endstand gleich).
    // Grund: Die Bewertung (Pfeil/Farbe) misst gegen den Stand am Stichtag; ohne den Endstand daneben
    // wirkt z. B. RevPAR 49 € „▲ 0,6 %“ falsch, wenn das fertige Vorjahr 50 € hatte (Rückmeldung Betreiber 17.11.2026).
    // Die Bewertung selbst bleibt beim Stichtag: ein laufender Zeitraum gegen ein fertiges Vorjahr sähe immer schlechter aus.
    const withFinal = !!cmp.asOf && cmp.range[1] > addDays(D(cmp.asOf), 1);
    const kpis = Object.fromEntries(await Promise.all(kpiIds.map(async (id) => {
      const [tot, totC, ser, serC, fin] = await Promise.all([q(id, "gesamt", range), q(id, "gesamt", cmp.range, cmpExtra),
        q(id, raster, range), q(id, raster, cmp.range, cmpExtra), withFinal ? q(id, "gesamt", cmp.range) : null]);
      return [id, { tot: statCell(tot), cmp: statCell(totC), fin: fin ? statCell(fin) : null,
        ser: statSeries(ser), serC: statSeries(serC), unit: tot.einheit }];
    })));
    // Modul 2: Pace für das Jahr des Zeitraums (zwischen erstem Vergleichsjahr und nächstem Jahr)
    const ty = D(today).getFullYear();
    const firstYear = Number((apt.erster_tag || today).slice(0, 4));
    const paceYear = s.paceYear || Math.min(Math.max(range[0].getFullYear(), firstYear + 1), ty + 1);
    const pace = await this.store.ws("smoobu/stats", { ...this.target, mode: "pace", year: paceYear,
      ...(s.channels.length ? { channels: s.channels } : {}) });
    // Freie Nächte von heute bis Jahresende (Zieljahr) – smoobu/analytics zieht Sperrzeiten ab
    let free = null;
    const yEnd = new Date(paceYear + 1, 0, 1);
    const fStart = new Date(Math.max(D(today), new Date(paceYear, 0, 1)));
    if (yEnd > fStart) {
      free = await this.store.ws("smoobu/analytics", { ...this.target, start: iso(fStart), end: iso(yEnd), compare: "kein",
        ...(s.channels.length ? { channels: s.channels } : {}) }).catch(() => null);
    }
    // Offene Nächte im gewählten Zeitraum (für den „größten Hebel“ im Aussage-Satz)
    let freePeriod = null;
    if (range[1] > D(today)) {
      const a = new Date(Math.max(D(today), range[0]));
      freePeriod = await this.store.ws("smoobu/analytics", { ...this.target, start: iso(a), end: iso(range[1]), compare: "kein",
        ...(s.channels.length ? { channels: s.channels } : {}) }).catch(() => null);
    }
    // Modul 3: Saison-Matrix Monate × Jahre (nur Werkbank)
    const layout = statsLayout();
    // v1.18.0: „Bewertung & Empfehlung“ auch in „Einfach“ (am Handy die wichtigste Handlungsanweisung)
    const visible = simple ? (layout.hidden.includes("empfehlung") || !modOn("preise") ? [] : ["empfehlung"]) : layout.order.filter((id) => !layout.hidden.includes(id));
    let matrix = null;
    if (visible.includes("saison")) {
      const since = Math.max(Number(this._config.matrix_since) || firstYear, ty - 10);
      const mRange = [new Date(since, 0, 1), new Date(ty + 2, 0, 1)];
      const [months, years] = await Promise.all([q(s.matrix, "monat", mRange), q(s.matrix, "jahr", mRange)]);
      matrix = { since, months, years };
    }
    // Module 4–11 und eigene Baukasten-Module: parallel laden, Fehler je Modul statt für die ganze Karte
    // v1.18.0: ctx für die Baukasten-Vorschau merken (gleicher Zeitraum/Filter wie die Werkbank)
    const ctx = this._ctx = { card: this, s, info, apt, today, range, q, target: this.target, channels: s.channels, cmp, cmpExtra, withFinal,
      ws: (mode) => this.store.ws("smoobu/stats", { ...this.target, mode, start: iso(range[0]), end: iso(range[1]),
        ...(s.channels.length ? { channels: s.channels } : {}) }) };
    const mods = {};
    await Promise.all(visible.filter((id) => STATS_MODULES[id] || id.startsWith("c_")).map(async (id) => {
      const def = layout.custom.find((c) => c.id === id);
      try { mods[id] = def ? await CUSTOM_MODULE.load(ctx, def) : await STATS_MODULES[id].load(ctx); }
      catch (e) { mods[id] = { __error: e?.message || String(e) }; }
    }));
    const meta = s.builder || layout.custom.length ? await this.store.ws("smoobu/stats", { mode: "meta" }).catch(() => null) : null;
    return { info, apt, today, range, cmp, raster, kpis, pace, paceYear, firstYear, free, freePeriod, matrix, simple, layout, mods, meta };
  }

  // Breite der Diagramme in SVG-Einheiten = tatsächliche Pixelbreite (Handy-Feinschliff): so bleiben
  // Schriftgrößen in allen Breiten gleich lesbar, statt am Handy auf 5 px zu schrumpfen.
  // frac = Anteil an der Kartenbreite in zweispaltigen Bereichen (ab 1000 px Fensterbreite)
  chartW(frac = 1, min = 320) {
    const narrow = (window.innerWidth || 1200) <= 700;
    const w = (this._cw || 1100) - (narrow ? 30 : 44); // Innenabstand der Module (am Handy kleiner)
    const two = (window.innerWidth || 1200) > 1000;
    return Math.round(Math.max(narrow ? Math.min(min, w) : min, Math.min(1200, two ? w * frac : w)));
  }

  // ---- Formatierung je Kennzahl ----
  fmt(id, v, cur, long = false) {
    if (v === null || v === undefined) return "–";
    if (["auslastung", "stornoquote", "kostenquote", "hund_anteil"].includes(id)) return pct(v, long ? 1 : 0);
    if (id === "vorlauf") return `${num(v)} ${t("Tage")}`;
    if (id === "naechte") return `${num(v)} ${t("N.")}`;
    return money(v, cur, long && v < 1000 ? 2 : 0);
  }
  // Veränderung als schlichter Text ohne Bewertungsfarbe (für den Endstand-Hinweis)
  dltText(k, a, b) {
    if (a === null || a === undefined || b === null || b === undefined) return "";
    const v = k.pp ? Math.round((a - b) * 10) / 10 : b ? ((a - b) / Math.abs(b)) * 100 : null;
    if (v === null) return "";
    return `${v > 0 ? "+" : v < 0 ? "−" : "±"}${num(Math.abs(v), 1)}${k.pp ? " PP" : " %"}`;
  }
  dlt(k, a, b) {
    if (a === null || a === undefined || b === null || b === undefined) return "";
    if (k.pp) return delta(Math.round((a - b) * 10) / 10, "pp", !!k.invert);
    if (!b) return "";
    return delta(((a - b) / Math.abs(b)) * 100, "%", !!k.invert);
  }

  // ---- Kopf: Aussage-Satz (Ergebnis + Treiber + größter Hebel) ----
  sentence(d) {
    const cur = d.apt.currency;
    const k = d.kpis;
    const plabel = statsLabel(this._state.ptype, d.range);
    const cmpName = this.cmpName(d);
    const u = k.umsatz?.tot.wert, uc = k.umsatz?.cmp.wert;
    if (!u && !uc) return { h: `${plabel}: ${t("noch keine Umsätze")}`, p: t("Für diesen Zeitraum liegen keine Buchungen vor."), m: "" };
    const ch = uc ? ((u - uc) / uc) * 100 : null;
    const dir = ch === null ? "" : Math.abs(ch) < 1 ? t("auf Vorjahresniveau") : ch > 0 ? `${num(ch, 0)} % ${LANG === "de" ? "über" : "above"}` : `${num(-ch, 0)} % ${LANG === "de" ? "unter" : "below"}`;
    const h = `${plabel}: ${money(u, cur)} ${t("Umsatz")}${dir ? `, ${dir}${Math.abs(ch) < 1 ? "" : ` ${cmpName}`}` : ""}.`;
    const parts = [];
    // Treiber: RevPAR = ADR × Auslastung → welcher Faktor hat sich relativ stärker verändert?
    const occ = k.auslastung?.tot.wert, occC = k.auslastung?.cmp.wert, adr = k.adr?.tot.wert, adrC = k.adr?.cmp.wert;
    if (occ !== null && occC && adr && adrC) {
      const rOcc = occ / occC - 1, rAdr = adr / adrC - 1;
      const main = Math.abs(rOcc) >= Math.abs(rAdr)
        ? `${t("Auslastung")} ${pct(occ, 0)} (${t("Vergleich")} ${pct(occC, 0)})`
        : `${t("Preis je Nacht")} ${money(adr, cur)} (${t("Vergleich")} ${money(adrC, cur)})`;
      const other = Math.abs(rOcc) >= Math.abs(rAdr)
        ? `${t("Preis je Nacht")} ${rAdr >= 0 ? "+" : "−"}${num(Math.abs(rAdr) * 100, 0)} %`
        : `${t("Auslastung")} ${occ - occC >= 0 ? "+" : "−"}${num(Math.abs(occ - occC), 0)} PP`;
      parts.push(`${t("Treiber")}: <b>${main}</b>; ${other}.`);
    }
    // Größter Hebel in Euro: verlorene Auslastung × ADR, verlorener Preis × Nächte, offene Nächte im Zeitraum
    const levers = [];
    const rev = k.revpar?.tot.wert;
    const avail = rev ? u / rev : null;
    if (occ !== null && occC && occ < occC && avail && adr) levers.push([((occC - occ) / 100) * avail * adr,
      `${t("Auslastung auf Vergleichsniveau")} ≈ +${money(((occC - occ) / 100) * avail * adr, cur)}`]);
    if (adr && adrC && adr < adrC) levers.push([(adrC - adr) * (u / adr),
      `${t("Preis je Nacht auf Vergleichsniveau")} ≈ +${money((adrC - adr) * (u / adr), cur)}`]);
    const fp = d.freePeriod;
    if (fp && fp.frei_kommend > 0 && fp.frei_potenzial_netto > 0) levers.push([fp.frei_potenzial_netto,
      `${num(fp.frei_kommend)} ${t("freie Nächte im Zeitraum")} ≈ ${money(fp.frei_potenzial_netto, cur)} ${t("Erlös")}`]);
    if (levers.length) parts.push(`${t("Größter Hebel")}: <b>${levers.sort((a, b) => b[0] - a[0])[0][1]}</b>.`);
    const n = k.umsatz?.tot.n || 0;
    return { h, p: parts.join(" "), m: `${t("Basis")}: ${num(n)} ${t("Buchungen")}${n < 5 ? ` · ${t("wenig Daten")}` : ""}` };
  }
  cmpName(d) {
    const s = this._state;
    if (s.compare === "stichtag") return `${t("Buchungsstand Vorjahr")} (${fdate(d.cmp.asOf)})`;
    if (s.compare === "vorjahr") return `${t("Vorjahr")} ${statsLabel(s.ptype, d.cmp.range)}`;
    return `${t("Vorperiode")} ${statsLabel(s.ptype, d.cmp.range)}`;
  }

  // ---- Filterleiste (v1.18.0b8: gemeinsam mit Finanzen, filterBarHtml) ----
  filterBar(d) {
    const s = this._state;
    const tools = `<span class="grow"></span><button class="btn flat sm" data-k="builder" aria-pressed="${s.builder}">＋ ${t("Modul")}${neuBadge("neu-baukasten")}</button>
      <button class="btn flat sm" data-k="edit" aria-pressed="${s.edit}">${s.edit ? t("Fertig") : t("Anordnen")}</button>`;
    return filterBarHtml(this, d, { simple: d.simple, tools });
  }

  // ---- Modul 1: Kennzahlenleiste ----
  kpiBar(d) {
    const cur = d.apt.currency;
    const list = STATS_KPIS.filter((k) => d.kpis[k.id]);
    return `<section class="kpis" aria-label="${t("Kennzahlen")}">${list.map((k) => {
      const x = d.kpis[k.id];
      const v = x.tot.wert, c = x.cmp.wert;
      const n = x.tot.n || 0;
      const low = n < 5;
      // Endstand des Vergleichszeitraums (nur „Stichtag Vorjahr“ mit damals noch offenem Zeitraum, s. Loader)
      const fin = x.fin ? x.fin.wert : null;
      const asOf = d.cmp.asOf ? fdate(d.cmp.asOf) : "";
      const tip = `${t(k.label)}: ${this.fmt(k.id, v, cur, true)} · n = ${n}\n${t("Vergleich")}${asOf ? ` (${t("Stand")} ${asOf})` : ""}: ${this.fmt(k.id, c, cur, true)} · n = ${x.cmp.n || 0}`
        + (x.fin ? `\n${t("Endstand Vergleichszeitraum")}: ${this.fmt(k.id, fin, cur, true)} · n = ${x.fin.n || 0}`
          + `\n${t("Pfeil und Farbe vergleichen mit dem Stand am Stichtag, nicht mit dem Endstand.")}` : "")
        + `\n${t(k.hint)}`;
      // v1.18.0 (Wunsch Betreiber 20.11.2026): kein „(Stand Datum)“ mehr in der Kachel – der Stichtag steht in der
      // Vergleichsauswahl/Kopfzeile; im Tooltip bleibt er als Detail
      return `<button class="kpi${low ? " low" : ""}" data-focus="${k.id}" aria-pressed="${this._state.focus === k.id}" data-tip="${esc(tip)}">
        <div class="kl">${esc(t(k.label))}</div><div class="kv">${this.fmt(k.id, v, cur)}${this.dlt(k, v, c)}</div>
        <div class="ks">${t("Vgl.")} ${this.fmt(k.id, c, cur)} · n = ${num(n)}${low ? ` · <span class="lowtag">${t("wenig Daten")}</span>` : ""}</div>
        ${x.fin ? `<div class="ks">${t("Endstand")} ${this.fmt(k.id, fin, cur)}${fin !== null && c !== null && this.fmt(k.id, fin, cur) !== this.fmt(k.id, c, cur) ? ` (${this.dltText(k, v, fin)})` : ""}</div>` : ""}
        ${k.id === "auslastung" && x.tot.gesperrt ? `<div class="ks">${num(x.tot.verfuegbar)} ${t("verfügbar")} · ${num(x.tot.gesperrt)} ${t("gesperrt")}</div>` : ""}
        ${sparkline(x.ser.map((p) => p.wert), x.serC.map((p) => p.wert))}</button>`;
    }).join("")}</section>${gloss([...list.map((k) => k.label).filter((l) => GLOSSARY[l]), ...(list.some((k) => k.pp) ? ["PP"] : []), "Vgl.", "n"])}`;
  }
  // Großer Verlauf der Fokus-Kennzahl: Balken = Zeitraum, gestrichelte Linie = Vergleich (gleiche Achse)
  focusChart(d) {
    const s = this._state;
    const k = STATS_KPIS.find((x) => x.id === s.focus) || STATS_KPIS[0];
    const x = d.kpis[k.id];
    if (!x) return "";
    const cur = d.apt.currency;
    const cur_ = x.ser, cmp = x.serC;
    const n = Math.max(cur_.length, 1);
    const W = this.chartW(1), H = 230, L = 58, R = 10, T = 12, B = 26;
    const vals = [...cur_.map((p) => p.wert), ...cmp.map((p) => p.wert)].filter((v) => v !== null && v !== undefined);
    const max = niceMax(Math.max(0, ...vals) * 1.08);
    const y = (v) => T + (H - T - B) * (1 - (v || 0) / max);
    const bw = (W - L - R) / n;
    let svg = "";
    for (let g = 0; g <= 4; g++) {
      const v = (max / 4) * g;
      svg += `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" stroke="currentColor" stroke-opacity=".1"/>
        <text x="${L - 6}" y="${y(v) + 4}" text-anchor="end" font-size="11" fill="currentColor" fill-opacity=".6">${this.fmt(k.id, v, cur)}</text>`;
    }
    const step = Math.ceil(n / Math.max(4, Math.floor(W / 60)));
    cur_.forEach((p, i) => {
      const x0 = L + i * bw;
      const low = (p.n || 0) < 5;
      if (p.wert) svg += `<rect x="${x0 + bw * 0.18}" y="${y(p.wert)}" width="${bw * 0.64}" height="${Math.max(y(0) - y(p.wert), 0)}" rx="3"
        fill="var(--sm-accent)" fill-opacity="${low ? 0.38 : 0.9}"/>`;
      if (i % step === 0) svg += `<text x="${x0 + bw / 2}" y="${H - 8}" text-anchor="middle" font-size="11" fill="currentColor" fill-opacity=".7">${esc(binLabel(p.fach))}</text>`;
      const c = cmp[i];
      const tip = `${binLabel(p.fach, true)}: ${this.fmt(k.id, p.wert, cur, true)} · n = ${p.n || 0}${low ? ` (${t("wenig Daten")})` : ""}` +
        (c ? `\n${t("Vergleich")} ${binLabel(c.fach, true)}: ${this.fmt(k.id, c.wert, cur, true)} · n = ${c.n || 0}` : "");
      svg += `<rect data-tip="${esc(tip)}" x="${x0}" y="${T}" width="${bw}" height="${H - T - B}" fill="transparent"/>`;
    });
    const pts = cmp.slice(0, n).map((p, i) => (p.wert === null || p.wert === undefined ? null : `${L + i * bw + bw / 2},${y(p.wert)}`)).filter(Boolean);
    if (pts.length > 1) svg += `<polyline points="${pts.join(" ")}" fill="none" stroke="currentColor" stroke-opacity=".55" stroke-width="2" stroke-dasharray="5 4" pointer-events="none"/>`;
    svg += `<line x1="${L}" x2="${W - R}" y1="${y(0)}" y2="${y(0)}" stroke="currentColor" stroke-opacity=".3"/>`;
    const rLabel = d.raster === "woche" ? t("je Kalenderwoche") : t("je Monat");
    return `<div class="panel focus"><div class="ph"><h2>${t("Verlauf")}: ${esc(t(k.label))}</h2><span class="sub">${rLabel} · ${t("Kennzahl oben anklicken zum Wechseln")}</span></div>
      <svg class="ch" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(t(k.label))}">${svg}</svg>
      <div class="legend"><span><i style="background:var(--sm-accent)"></i><b>${esc(statsLabel(this._state.ptype, d.range))}</b> ${this.fmt(k.id, x.tot.wert, cur)}</span>
        <span><i class="ln"></i>${esc(this.cmpName(d))} ${this.fmt(k.id, x.cmp.wert, cur)}</span>
        <span><i style="background:var(--sm-accent);opacity:.38"></i>${t("blass = weniger als 5 Buchungen")}</span></div>
      ${GLOSSARY[k.label] ? gloss([k.label]) : ""}</div>`;
  }

  // ---- Modul 2: Buchungstempo (Pace) ----
  paceChart(d) {
    const p = d.pace;
    const cur = d.apt.currency;
    const target = String(p.zieljahr);
    const years = Object.keys(p.kurven).sort().reverse(); // Zieljahr zuerst
    const W = this.chartW(0.64, 340), H = 290, L = 62, R = 74, T = 14, B = 34;
    const all = years.flatMap((y) => p.kurven[y].map((q) => q.wert));
    if (p.prognose) all.push(p.prognose.oben);
    const max = niceMax(Math.max(1, ...all) * 1.05);
    const x = (i) => L + (i / 23) * (W - L - R);
    const y = (v) => T + (H - T - B) * (1 - v / max);
    let svg = "";
    for (let g = 0; g <= 4; g++) {
      const v = (max / 4) * g;
      svg += `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" stroke="currentColor" stroke-opacity=".1"/>
        <text x="${L - 6}" y="${y(v) + 4}" text-anchor="end" font-size="11" fill="currentColor" fill-opacity=".6">${money(v, cur)}</text>`;
    }
    // x-Achse: Buchungsdatum, Jan Vorjahr … Dez Zieljahr; Jahreswechsel markiert
    for (let i = 0; i < 24; i += W < 560 ? 4 : 2) svg += `<text x="${x(i)}" y="${H - 16}" text-anchor="middle" font-size="11" fill="currentColor" fill-opacity=".65">${t(MONTHS_SHORT[i % 12])}</text>`;
    svg += `<line x1="${x(11.5)}" x2="${x(11.5)}" y1="${T}" y2="${H - B}" stroke="currentColor" stroke-opacity=".25" stroke-dasharray="2 3"/>
      <text x="${x(5.5)}" y="${H - 2}" text-anchor="middle" font-size="11" font-weight="600" fill="currentColor" fill-opacity=".55">${W < 560 ? t("Vorjahr") : t("gebucht im Vorjahr")}</text>
      <text x="${x(17.5)}" y="${H - 2}" text-anchor="middle" font-size="11" font-weight="600" fill="currentColor" fill-opacity=".55">${W < 560 ? t("Aufenthaltsjahr") : t("gebucht im Aufenthaltsjahr")}</text>`;
    // Linien: Zieljahr kräftig (Akzent), Vorjahr mittel, ältere Jahre blasser
    const style = (yr, idx) => (yr === target ? { c: "var(--sm-accent)", w: 3, o: 1, dash: "" }
      : idx === 1 ? { c: "currentColor", w: 2, o: 0.6, dash: "" } : { c: "currentColor", w: 1.4, o: Math.max(0.14, 0.38 - (idx - 2) * 0.06), dash: "4 3" });
    const labels = [];
    [...years].reverse().forEach((yr) => {
      const idx = years.indexOf(yr);
      const st = style(yr, idx);
      const pts = p.kurven[yr];
      if (!pts.length) return;
      svg += `<polyline points="${pts.map((q) => `${x(q.index)},${y(q.wert)}`).join(" ")}" fill="none" stroke="${st.c}" stroke-opacity="${st.o}"
        stroke-width="${st.w}" stroke-dasharray="${st.dash}" stroke-linejoin="round" pointer-events="none"/>`;
      const last = pts[pts.length - 1];
      if (idx <= 1) labels.push({ yr, x: x(last.index), y: y(last.wert), c: st.c, o: st.o, heute: !!last.heute, wert: last.wert });
    });
    // Prognose-Spanne am Jahresende des Zieljahres
    if (p.prognose) {
      const f = p.prognose;
      const px = x(23);
      svg += `<line x1="${px}" x2="${px}" y1="${y(f.oben)}" y2="${y(f.unten)}" stroke="var(--sm-accent)" stroke-width="10" stroke-opacity=".25" stroke-linecap="round"/>
        <circle cx="${px}" cy="${y(f.wahrscheinlich)}" r="5" fill="var(--sm-surf)" stroke="var(--sm-accent)" stroke-width="2.5"/>`;
      const today = p.kurven[target]?.at(-1);
      if (today && today.heute) svg += `<line x1="${x(today.index)}" x2="${px}" y1="${y(today.wert)}" y2="${y(f.wahrscheinlich)}" stroke="var(--sm-accent)"
        stroke-width="2" stroke-dasharray="3 3" stroke-opacity=".8"/>`;
      labels.push({ yr: t("Prognose"), x: px, y: y(f.wahrscheinlich), c: "var(--sm-accent)", o: 1, prog: true, wert: f.wahrscheinlich });
    }
    // „heute“-Markierung
    const tp = p.kurven[target]?.find((q) => q.heute);
    if (tp) svg += `<circle cx="${x(tp.index)}" cy="${y(tp.wert)}" r="4.5" fill="var(--sm-accent)"/>
      <text x="${x(tp.index)}" y="${y(tp.wert) + 18}" text-anchor="middle" font-size="11" font-weight="650" fill="var(--sm-accent)">${t("heute")}</text>`;
    // Direktbeschriftung rechts (Zieljahr, Vorjahr, Prognose), gegen Überlappung gestaffelt
    labels.sort((a, b) => a.y - b.y);
    let lastY = -99;
    for (const l of labels) {
      const ly = Math.max(l.y, lastY + 26);
      lastY = ly;
      svg += `<text x="${W - R + 8}" y="${ly}" font-size="11.5" font-weight="650" fill="${l.c}" fill-opacity="${Math.max(l.o, 0.75)}">${esc(l.yr)}</text>
        <text x="${W - R + 8}" y="${ly + 12}" font-size="10.5" fill="currentColor" fill-opacity=".6">${money(l.wert, cur)}</text>`;
    }
    // Hover je Monat: Stand aller Jahre
    for (let i = 0; i < 24; i++) {
      const rows = years.map((yr) => {
        const q = p.kurven[yr].find((z) => z.index === i);
        return q ? `${yr}: ${money(q.wert, cur)}${q.heute ? ` (${t("heute")})` : ""}` : null;
      }).filter(Boolean);
      const tip = `${t("Buchungsstand Ende")} ${t(MONTHS_SHORT[i % 12])} ${t("des")} ${i < 12 ? t("Vorjahres") : t("Aufenthaltsjahres")}\n${rows.join("\n")}`;
      svg += `<rect data-tip="${esc(tip)}" x="${x(i) - (W - L - R) / 46}" y="${T}" width="${(W - L - R) / 23}" height="${H - T - B}" fill="transparent"/>`;
    }
    const older = years.slice(2);
    return `<div class="panel"><div class="ph"><h2>${t("Buchungstempo")} ${esc(target)}</h2>
        <span class="sub">${t("Umsatz der Nächte im Jahr nach Buchungsdatum, gleicher Tag wie in den Vorjahren")}</span>
        ${this.paceYearSel(d)}</div>
      <svg class="ch" viewBox="0 0 ${W} ${H}" role="img" aria-label="${t("Buchungstempo")}">${svg}</svg>
      <div class="legend"><span><i class="ln solid" style="color:var(--sm-accent)"></i><b>${esc(target)}</b></span>
        ${years[1] ? `<span><i class="ln solid" style="opacity:.6"></i>${esc(years[1])}</span>` : ""}
        ${older.length ? `<span><i class="ln" style="opacity:.4"></i>${esc(older.join(", "))}</span>` : ""}
        ${p.prognose ? `<span><i style="background:var(--sm-accent);opacity:.3"></i>${t("Prognose-Spanne")} P10–P90</span>` : ""}</div>
      ${gloss(p.prognose ? ["Pace", "P10–P90"] : ["Pace"])}</div>`;
  }
  paceYearSel(d) {
    const ty = D(d.today).getFullYear();
    const ys = [];
    for (let y = ty + 1; y >= Math.max(d.firstYear + 1, ty - 8); y--) ys.push(y);
    return `<select data-k="paceyear" aria-label="${t("Zieljahr")}">${ys.map((y) => `<option value="${y}" ${y === d.paceYear ? "selected" : ""}>${y}</option>`).join("")}</select>`;
  }
  forecastCard(d) {
    const p = d.pace;
    const cur = d.apt.currency;
    const f = p.prognose;
    const fr = d.free;
    const freeRow = fr ? `<dt>${t("Freie Nächte bis 31.12.")}</dt><dd>${num(fr.frei_kommend ?? fr.frei_naechte)}</dd>` : "";
    const vj = p.vorjahr_stichtag !== null && p.vorjahr_stichtag !== undefined
      ? `<dt>${t("Vorjahr am gleichen Tag")}</dt><dd>${money(p.vorjahr_stichtag, cur)} ${delta(p.veraenderung_prozent)}</dd>` : "";
    if (!f) {
      const last = p.kurven[String(p.zieljahr)]?.at(-1);
      return `<div class="panel fc"><div class="ph"><h2>${t("Prognose")} ${p.zieljahr}</h2></div>
        <div class="big">${money(last?.wert, cur)}</div><div class="range">${t("Endstand bzw. Buchungsstand – für eine Prognose fehlen Vorjahre")}</div>
        <dl>${vj}${freeRow}</dl></div>`;
    }
    const low = f.jahre_basis < 5;
    const span = Math.max(f.oben, 1);
    const pos = (v) => `${Math.min(100, Math.max(0, (v / span) * 100)).toFixed(1)}%`;
    return `<div class="panel fc${low ? " low" : ""}"><div class="ph"><h2>${t("Prognose")} ${p.zieljahr}</h2><span class="sub">${t("Umsatz")}</span></div>
      <div class="kl">${t("wahrscheinlich")}</div>
      <div class="big" data-tip="${esc(`${t("Median der Nachbuchung aus")} ${f.jahre_basis} ${t("Vorjahren")}`)}">${money(f.wahrscheinlich, cur)}</div>
      <div class="range">${f.oben > f.unten ? `${t("Spanne")} ${money(f.unten, cur)} – ${money(f.oben, cur)}` : t("Keine Spanne – zu wenige Vorjahre")}</div>
      <div class="bandbar" data-tip="${esc(`${t("gebucht")} ${money(f.gebucht, cur)}\n${t("Spanne")} ${money(f.unten, cur)} – ${money(f.oben, cur)}\n${t("wahrscheinlich")} ${money(f.wahrscheinlich, cur)}`)}">
        <div class="b" style="left:${pos(f.unten)};width:calc(${pos(f.oben)} - ${pos(f.unten)})"></div>
        <div class="g" style="width:${pos(f.gebucht)}"></div><div class="m" style="left:${pos(f.wahrscheinlich)}"></div></div>
      <dl><dt>${t("Gebucht (Stand heute)")}</dt><dd>${money(f.gebucht, cur)}</dd>
        <dt>${t("Erwartete Nachbuchung")}</dt><dd>+${money(f.erwartete_nachbuchung, cur)}</dd>
        ${vj}${freeRow}
        <dt>${t("Basis")}</dt><dd>${f.jahre_basis} ${t(f.jahre_basis === 1 ? "Vorjahr" : "Vorjahre")}${low ? ` · <span class="lowtag">${t("wenig Daten")}</span>` : ""}</dd></dl>
      <div class="note">${t("Spanne = 10.–90. Perzentil der Nachbuchung (Endstand − Stand am gleichen Tag) der Vorjahre, kein Konfidenzintervall.")}</div></div>`;
  }

  // ---- Modul 3: Saison-Matrix ----
  seasonMatrix(d) {
    const m = d.matrix;
    if (!m) return "";
    const s = this._state;
    const cur = d.apt.currency;
    const id = s.matrix;
    const today = D(d.today);
    const ty = today.getFullYear();
    const cells = new Map(statSeries(m.months).map((c) => [c.fach, c]));
    const yearCells = new Map(statSeries(m.years).map((c) => [c.fach, c]));
    // Jahre: ab erstem Jahr bis laufendes Jahr, nächstes Jahr nur mit Buchungen
    const years = [];
    for (let y = m.since; y <= ty + 1; y++) {
      if (y === ty + 1 && !(yearCells.get(String(y))?.n > 0)) continue;
      years.push(y);
    }
    // Aus dem Ø ausgenommene Jahre (Standard 2020 = Lockdown); Hinweis nur, wenn das Jahr in der Matrix steht
    const exclude = new Set((this._config.matrix_exclude_years || []).map(Number).filter((y) => years.includes(y)));
    const exShown = [...exclude];
    const done = (y, mo) => new Date(y, mo, 1) <= today; // Monat abgeschlossen (Monatsende vor heute)
    const vals = [...cells.values()].filter((c) => Number(c.fach.slice(0, 4)) >= m.since && c.wert !== null).map((c) => c.wert);
    const lo = Math.min(...vals, 0), hi = Math.max(...vals, 1);
    const [selA, selB] = d.range;
    const shade = (v) => {
      if (v === null || v === undefined) return "";
      const a = 0.08 + 0.8 * ((v - lo) / (hi - lo || 1));
      return `background:color-mix(in srgb, var(--sm-accent) ${Math.round(a * 100)}%, var(--sm-surf));${heatInk(a)}`;
    };
    // v1.18.0 (Wunsch Betreiber 20.11.2026): Abweichungs-Indikatoren
    //   Monatszelle → Ø desselben Monats (linke Spalte), Ø-Spalte → Gesamt-Ø (Mittel der 12 Monats-Ø, jeder Monat gleich
    //   gewichtet), Jahreszeile → Ø Jahr. Auslastung in Prozentpunkten (relative % wären bei 20 → 30 % irreführend „+50 %“),
    //   alles andere relativ. Kleine Abweichungen gelten als „≈“, damit nicht jede Zelle grün/rot flackert.
    //   Offene Monate/laufendes Jahr: Indikator grau (Buchungsstand heute gegen Endstände – keine Bewertung);
    //   offene Monate ohne Buchung (Wert 0) ganz ohne Indikator – sonst steht in jedem künftigen Monat ein graues ▼.
    const pp = id === "auslastung";
    const NEUTRAL = pp ? 3 : 5;
    const dev = (v, ref) => (v === null || v === undefined || ref === null || ref === undefined ? null
      : pp ? v - ref : ref ? ((v - ref) / Math.abs(ref)) * 100 : null);
    const ind = (v, ref, muted = false) => {
      const x = dev(v, ref);
      if (x === null) return "";
      const k = Math.abs(x) < NEUTRAL ? "eq" : x > 0 ? "up" : "dn";
      const a = Math.round(Math.abs(x));
      const txt = k === "eq" ? "≈" : `${k === "up" ? "▲" : "▼"} ${a > 999 ? ">999" : num(a, 0)}${pp ? " PP" : " %"}`;
      return `<span class="dv dv-${k}${muted ? " dv-mu" : ""}">${txt}</span>`;
    };
    const tipDev = (v, ref, label) => (dev(v, ref) === null ? "" : `\n${chgText(v, ref, pp)} ${t("ggü.")} ${label} (${this.fmt(id, ref, cur, true)})`);
    // Ø je Monat vorab (vorher erst nach der Zeile berechnet – der Indikator braucht ihn schon in der Zelle)
    const monthAvg = [];
    const monthN = [];
    for (let mo = 0; mo < 12; mo++) {
      const v = [];
      for (const y of years) {
        const c = cells.get(`${y}-${String(mo + 1).padStart(2, "0")}`);
        if (!exclude.has(y) && done(y, mo + 1) && c && c.wert !== null) v.push(c.wert);
      }
      monthAvg.push(v.length ? v.reduce((a, b) => a + b, 0) / v.length : null);
      monthN.push(v.length);
    }
    const avgList = monthAvg.filter((v) => v !== null);
    const totalAvg = avgList.length ? avgList.reduce((a, b) => a + b, 0) / avgList.length : null;
    const cell = (c, y, mo) => {
      const key = `${y}-${String(mo + 1).padStart(2, "0")}`;
      const open = !done(y, mo + 1);
      const inSel = new Date(y, mo, 1) >= selA && new Date(y, mo, 1) < selB;
      if (!c || (c.wert === null && !c.n)) return `<div class="c none${inSel ? " sel" : ""}" data-tip="${esc(`${binLabel(key, true)}: ${t("keine Daten")}`)}">–</div>`;
      const low = (c.n || 0) < 5;
      const ref = monthAvg[mo];
      const tip = `${binLabel(key, true)}: ${this.fmt(id, c.wert, cur, true)} · n = ${c.n || 0}${low ? ` (${t("wenig Daten")})` : ""}${tipDev(c.wert, ref, `Ø ${t(MONTHS_SHORT[mo])}`)}${open ? `\n${t("noch nicht abgeschlossen – Buchungsstand heute")}` : ""}`;
      return `<div class="c${low ? " low" : ""}${open ? " open" : ""}${inSel ? " sel" : ""}" style="${shade(c.wert)}" data-tip="${esc(tip)}">${this.fmt(id, c.wert, cur)}${open && !c.wert ? "" : ind(c.wert, ref, open)}</div>`;
    };
    // v1.17.1: Ø ganz links, danach die Jahre absteigend (aktuelles/kommendes Jahr vorne) – Wunsch Betreiber 16.11.2026;
    // am Handy ist so das Wichtigste ohne Wischen sichtbar
    const yearsDesc = [...years].reverse();
    const cols = `grid-template-columns: 44px minmax(62px, 1fr) repeat(${years.length}, minmax(52px, 1fr))`;
    let html = `<div></div><div class="h">Ø${exclude.size ? "*" : ""}</div>${yearsDesc.map((y) => `<div class="h">${y}${exclude.has(y) ? "*" : ""}</div>`).join("")}`;
    for (let mo = 0; mo < 12; mo++) {
      html += `<div class="rl">${t(MONTHS_SHORT[mo])}</div>`;
      let row = "";
      for (const y of yearsDesc) row += cell(cells.get(`${y}-${String(mo + 1).padStart(2, "0")}`), y, mo);
      const avg = monthAvg[mo];
      html += `<div class="c avg" data-tip="${esc(`Ø ${t(MONTHS_SHORT[mo])}: ${this.fmt(id, avg, cur, true)}\n${t("aus")} ${monthN[mo]} ${t("abgeschlossenen Jahren")}${exclude.size ? ` (${t("ohne")} ${[...exclude].join(", ")})` : ""}${tipDev(avg, totalAvg, t("Ø aller Monate"))}`)}">${this.fmt(id, avg, cur)}${ind(avg, totalAvg)}</div>${row}`;
    }
    // Jahreszeile (eigene Abfrage je Jahr: Auslastung/ADR sind keine Summe der Monate)
    html += `<div class="gap"></div><div class="rl">${t("Jahr")}</div>`;
    // Ø Jahr zuerst (Bezug für die Indikatoren der Jahreszeile)
    const yAvg = [];
    for (const y of yearsDesc) {
      const c = yearCells.get(String(y));
      if (!exclude.has(y) && y < ty && c?.wert !== null && c?.wert !== undefined) yAvg.push(c.wert);
    }
    const yRef = yAvg.length ? yAvg.reduce((a, b) => a + b, 0) / yAvg.length : null;
    let yRow = "";
    for (const y of yearsDesc) {
      const c = yearCells.get(String(y));
      const open = y >= ty;
      yRow += `<div class="c tot${open ? " open" : ""}${(c?.n || 0) < 5 ? " low" : ""}" data-tip="${esc(`${y}: ${this.fmt(id, c?.wert, cur, true)} · n = ${c?.n || 0}${tipDev(c?.wert, yRef, t("Ø Jahr"))}${open ? `\n${t("noch nicht abgeschlossen – Buchungsstand heute")}` : ""}`)}">${this.fmt(id, c?.wert, cur)}${ind(c?.wert, yRef, open)}</div>`;
    }
    html += `<div class="c avg tot">${this.fmt(id, yRef, cur)}</div>${yRow}`;
    const seg = `<div class="seg" role="group" aria-label="${t("Kennzahl")}">${MATRIX_MEASURES.map(([k, l]) =>
      `<button data-matrix="${k}" aria-pressed="${id === k}">${t(l)}</button>`).join("")}</div>`;
    return `<div class="panel"><div class="ph"><h2>${t("Saison-Matrix")}${neuBadge("neu-saisonmatrix")}</h2><span class="sub">${t("Monate × Jahre seit")} ${m.since}</span>${seg}</div>
      <div class="scroll"><div class="mx" style="${cols}">${html}</div></div>
      <div class="legend"><span class="scale"><i style="background:linear-gradient(90deg, color-mix(in srgb, var(--sm-accent) 8%, var(--sm-surf)), var(--sm-accent))"></i>
          ${this.fmt(id, lo, cur)} – ${this.fmt(id, hi, cur)}</span>
        <span><i style="border:1px dashed currentColor;background:none"></i>${t("noch nicht abgeschlossen")}</span>
        <span><i style="box-shadow:inset 0 0 0 2px var(--sm-ink);background:none"></i>${t("gewählter Zeitraum")}</span>
        <span><i style="background:var(--sm-warn);width:6px;height:6px;border-radius:50%"></i><em>${t("kursiv")}</em> = ${t("weniger als 5 Buchungen")}</span>
        <span>${exShown.length ? `* Ø ${t("ohne")} ${exShown.join(", ")}, ` : "Ø "}${t("nur abgeschlossene Monate")}</span>
        <span><span class="dv dv-up">▲</span><span class="dv dv-dn">▼</span> ${t("ggü. Ø des Monats, Spalte Ø ggü. Ø aller Monate, Jahr ggü. Ø Jahr")};
          ≈ ${t("unter")} ±${NEUTRAL}${pp ? " PP" : " %"}; ${t("grau = noch offen")}</span></div>
      ${gloss(["ADR", "RevPAR", "Ø"])}</div>`; /* immer alle: die Umschalter oben nennen ADR/RevPAR auch, wenn sie nicht gewählt sind */
  }

  body(d) {
    this._cw = this.getBoundingClientRect().width || this._cw || 1100;
    const s = this._state;
    const simple = d.simple;
    const sen = this.sentence(d);
    const modeSeg = `<div class="seg" role="group" aria-label="${t("Ansicht")}">${[["werkbank", "Werkbank"], ["einfach", "Einfach"]].map(([k, l]) =>
      `<button data-mode="${k}" aria-pressed="${d.simple === (k === "einfach")}">${t(l)}</button>`).join("")}</div>`;
    const head = `<div class="lede"><div><div class="kick">${esc(this._config.title || t("Statistik"))}${this.multi ? ` · ${t("Alle Wohnungen")}` : ""}</div>
      <h1>${esc(sen.h)}</h1>${sen.p ? `<p>${sen.p}</p>` : ""}<p class="m">${esc(sen.m)} · ${t("Vergleich")}: ${esc(this.cmpName(d))}</p></div>${modeSeg}</div>`;
    const tt = `<div class="tt" hidden></div>`;
    if (simple) {
      return `${head}${this.filterBar(d)}${this.kpiBar(d)}${d.mods.empfehlung ? `<section class="mod">${this.module("empfehlung", d)}</section>` : ""}<div class="two">${this.forecastCard(d)}</div>
        <div class="hint">${t("Buchungstempo, Verlauf und Saison-Matrix:")} <button class="lnk" data-mode="werkbank">${t("Werkbank öffnen")}</button></div>${tt}`;
    }
    const L = d.layout;
    const parts = L.order.filter((id) => s.edit || !L.hidden.includes(id)).map((id, i, arr) => {
      const def = L.custom.find((c) => c.id === id);
      const hidden = L.hidden.includes(id);
      const name = def ? def.title || t("Eigenes Modul") : t(STATS_TITLES[id]);
      const bar = s.edit ? `<div class="mbar${hidden ? " off" : ""}"><b>${esc(name)}</b>${hidden ? `<span class="sub">${t("ausgeblendet")}</span>` : ""}<span class="grow"></span>
        <button class="step" data-mv="${id}" data-dir="-1" ${i === 0 ? "disabled" : ""} aria-label="${t("nach oben")}">↑</button>
        <button class="step" data-mv="${id}" data-dir="1" ${i === arr.length - 1 ? "disabled" : ""} aria-label="${t("nach unten")}">↓</button>
        <button class="btn flat sm" data-hide="${id}">${hidden ? t("Einblenden") : t("Ausblenden")}</button>
        ${def ? `<button class="btn flat sm" data-cedit="${id}">✎ ${t("Bearbeiten")}</button><button class="btn flat sm" data-del="${id}">${t("Löschen")}</button>` : ""}</div>` : "";
      if (hidden) return `<section class="mod">${bar}</section>`;
      return `<section class="mod" data-neu-mod="${esc(id)}">${bar}${this.module(id, d, def)}</section>`;
    }).join("");
    return `${head}${this.filterBar(d)}${s.builder ? this.builder(d) : ""}${parts}${tt}`;
  }
  // Ein Modul der Werkbank (1–3 eingebaut, 4–11 aus STATS_MODULES, sonst Baukasten)
  module(id, d, def) {
    if (id === "kennzahlen") return `${this.kpiBar(d)}${this.focusChart(d)}`;
    if (id === "tempo") return `<div class="two">${this.paceChart(d)}${this.forecastCard(d)}</div>`;
    if (id === "saison") return this.seasonMatrix(d);
    const data = d.mods[id];
    if (!data) return "";
    if (data.__error) return panel(esc(def?.title || t(STATS_TITLES[id] || "Modul")), "", `<div class="err">${t("Fehler")}: ${esc(data.__error)}</div>`);
    // v1.18.0: eigene Module nachträglich einstellbar – Darstellung direkt im Kopf (wie die Umschalter der
    // eingebauten Module), alles Weitere über „Bearbeiten“ im Baukasten
    const ctl = def ? `<div class="seg" role="group" aria-label="${t("Darstellung")}">${VIEWS.map(([k, l]) =>
      `<button data-cview="${id}:${k}" aria-pressed="${def.view === k}">${t(l)}</button>`).join("")}</div>
      <button class="btn flat sm" data-cedit="${id}">✎ ${t("Bearbeiten")}</button>` : "";
    try { return def ? CUSTOM_MODULE.render(this, d, data, def, ctl) : STATS_MODULES[id].render(this, d, data); }
    catch (e) { return panel(esc(t(STATS_TITLES[id] || "Modul")), "", `<div class="err">${t("Fehler")}: ${esc(e.message)}</div>`); }
  }
  // v1.18.0: Daten der Baukasten-Vorschau laden (gleiche Abfrage wie das gespeicherte Modul)
  async loadPreview() {
    const dr = this._state.draft;
    const key = draftKey(dr);
    if (!this._ctx || (this._pv && this._pv.key === key)) return;
    this._pv = { key, loading: true };
    try { this._pv = { key, data: await CUSTOM_MODULE.load(this._ctx, { ...dr, split: dr.split || null }) }; }
    catch (e) { this._pv = { key, error: e?.message || String(e) }; }
    // nur neu zeichnen, wenn der Entwurf inzwischen nicht schon wieder geändert wurde
    if (draftKey(this._state.draft) === key && this._state.builder) this.render();
  }
  // Baukasten: neues Modul zusammenstellen (Kennzahl × Gruppierung × Aufteilung × Darstellung)
  builder(d) {
    const s = this._state;
    const dr = s.draft;
    const ms = d.meta?.kennzahlen || [];
    const dims = (d.meta?.dimensionen || Object.keys(DIM_LABEL)).filter((x) => x !== "gesamt");
    const opt = (list, val) => list.map(([k, l]) => `<option value="${k}" ${k === val ? "selected" : ""}>${esc(l)}</option>`).join("");
    const hidden = d.layout.hidden;
    const editing = s.editId && d.layout.custom.find((c) => c.id === s.editId);
    // Vorlagen nur mit Kennzahlen, die diese Installation liefert
    const have = new Set(ms.map((m) => m.id));
    const presets = MODULE_PRESETS.filter((p) => !have.size || have.has(p.measure));
    const pre = presets.map((p, i) => `<button class="chip${draftKey(p) === draftKey(dr) ? " on" : ""}" data-preset="${i}" title="${esc(t(p.tip))}">✦ ${esc(t(p.title))}</button>`).join("");
    // Vorschau: Daten je Entwurf (Kennzahl/Gruppierung/Aufteilung/Darstellung) einmal laden, dann aus dem Speicher
    const key = draftKey(dr);
    const pv = this._pv && this._pv.key === key ? this._pv : null;
    if (!pv) queueMicrotask(() => this.loadPreview());
    let preview;
    if (!pv || pv.loading) preview = `<div class="empty">${t("Laden …")}</div>`;
    else if (pv.error) preview = `<div class="err">${t("Fehler")}: ${esc(pv.error)}</div>`;
    else {
      try { preview = CUSTOM_MODULE.render(this, d, pv.data, { ...dr, split: dr.split || null }); }
      catch (e) { preview = `<div class="err">${t("Fehler")}: ${esc(e.message)}</div>`; }
    }
    return `<div class="panel builder"><div class="ph"><h2>${editing ? `✎ ${t("Modul bearbeiten")}: ${esc(editing.title || t("Eigenes Modul"))}` : `＋ ${t("Eigenes Modul")}`}</h2>
        <span class="sub">${t("Wird auf diesem Gerät gespeichert und erscheint unten in der Werkbank")}</span></div>
      <div class="kl">${t("Vorlagen")} <span class="sub">${t("zum Einfügen – danach frei anpassbar")}</span></div>
      <div class="chips presets">${pre}</div>
      <div class="bform">
        <label>${t("Kennzahl")}<select data-b="measure">${opt(ms.map((m) => [m.id, m.name]), dr.measure)}</select></label>
        <label>${t("Gruppierung")}<select data-b="dimension">${opt(dims.map((k) => [k, t(DIM_LABEL[k] || k)]), dr.dimension)}</select></label>
        <label>${t("Aufteilung")}<select data-b="split"><option value="">${t("keine")}</option>${opt(dims.filter((k) => k !== dr.dimension).map((k) => [k, t(DIM_LABEL[k] || k)]), dr.split)}</select></label>
        <label>${t("Darstellung")}<div class="seg">${VIEWS.map(([k, l]) => `<button data-bview="${k}" aria-pressed="${dr.view === k}">${t(l)}</button>`).join("")}</div></label>
        <label>${t("Titel")}<input data-b="title" value="${esc(dr.title)}" placeholder="${t("optional")}"></label>
        <div class="row"><button class="btn" data-k="bsave">${editing ? t("Änderungen speichern") : t("Speichern")}</button>
          ${editing ? `<button class="btn flat" data-k="bsavenew">${t("Als neues Modul")}</button>` : ""}
          <button class="btn flat" data-k="builder">${t("Abbrechen")}</button></div>
      </div>
      <div class="kl" style="margin-top:16px">${t("Vorschau")} <span class="sub">${t("mit dem aktuellen Zeitraum und Filter")}</span></div>
      <div class="pview">${preview}</div>
      ${hidden.length ? `<div class="sub" style="margin-top:10px">${t("Ausgeblendet")}: ${hidden.map((id) => {
        const def = d.layout.custom.find((c) => c.id === id);
        return `<button class="chip" data-hide="${id}">↺ ${esc(def ? def.title || t("Eigenes Modul") : t(STATS_TITLES[id]))}</button>`;
      }).join(" ")}</div>` : ""}</div>`;
  }
  bind(root) {
    const s = this._state;
    // v1.18.0: Empfehlung/Hinweis übernehmen bzw. Preisänderung rückgängig machen
    root.querySelectorAll("[data-apply]").forEach((el) => el.addEventListener("click", async () => {
      const cfg = this._applies?.[Number(el.dataset.apply)];
      if (cfg && (await priceDialog(this, cfg))) this._reload();
    }));
    root.querySelectorAll("[data-undo]").forEach((el) => el.addEventListener("click", async () => {
      if (!(await confirmDialog(t("Diese Preisänderung rückgängig machen? Die vorherigen Tagespreise werden in Smoobu wieder gesetzt.")))) return;
      try {
        const r = await this.store.ws("smoobu/rates/undo", { ...this.target, apartment_id: Number(el.dataset.apt), aenderung_id: el.dataset.undo }, { cache: false });
        toast(r.abweichend?.length ? `${t("Zurückgesetzt, aber")} ${r.abweichend.length} ${t("Tage weichen ab – bitte prüfen")}` : `✓ ${r.tage} ${t("Tage zurückgesetzt")}`);
        this.store.invalidate();
        this._reload();
      } catch (e) { toast(`${t("Fehler")}: ${e?.message || e}`); }
    }));
    // Filterleiste (gemeinsam mit Finanzen); Blättern setzt das Pace-Jahr zurück auf „folgt dem Zeitraum“
    bindFilterBar(this, root, { paceYear: null });
    root.querySelector('[data-k="paceyear"]')?.addEventListener("change", (e) => this.setState({ paceYear: Number(e.target.value) }, true));
    root.querySelectorAll("[data-matrix]").forEach((el) => el.addEventListener("click", () => this.setState({ matrix: el.dataset.matrix }, true)));
    // Fokus-Kennzahl: Verlauf darunter; Matrix folgt, wenn sie die Kennzahl kennt
    root.querySelectorAll("[data-focus]").forEach((el) => el.addEventListener("click", () => {
      const f = el.dataset.focus;
      const mx = MATRIX_MEASURES.some(([k]) => k === f) ? f : s.matrix;
      if (this._data.simple) { this.setState({ focus: f }); return; }
      this.setState({ focus: f, matrix: mx }, mx !== s.matrix);
    }));
    root.querySelectorAll("[data-mode]").forEach((el) => el.addEventListener("click", () => {
      lsSet(STATS_MODE_KEY, el.dataset.mode);
      this._data = null; // anderes Datenpaket (Einfach lädt weniger)
      this._reload();
    }));
    // Teilschritte 3/4: Tabelle, CSV, Anordnen, Baukasten
    root.querySelectorAll("[data-open]").forEach((el) => el.addEventListener("click", () => this.openBooking(Number(el.dataset.open))));
    root.querySelectorAll("[data-bz]").forEach((el) => el.addEventListener("click", () => {
      const [key, val] = el.dataset.bz.split(":");
      this.setState(key === "m" ? { bzMeasure: val } : key === "v" ? { bzView: val } : { bzBasis: val }, true);
    }));
    root.querySelector('[data-k="tableall"]')?.addEventListener("click", () => this.setState({ tableAll: !s.tableAll }));
    root.querySelector('[data-k="cleanall"]')?.addEventListener("click", () => this.setState({ cleanAll: !s.cleanAll })); // v1.19.0
    root.querySelector('[data-k="csv"]')?.addEventListener("click", () => this.exportCsv());
    root.querySelectorAll('[data-k="edit"]').forEach((el) => el.addEventListener("click", () => this.setState({ edit: !s.edit }, true)));
    // „＋ Modul“/„Abbrechen“: schließt bzw. öffnet den Baukasten für ein NEUES Modul (Bearbeiten-Modus zurücksetzen)
    root.querySelectorAll('[data-k="builder"]').forEach((el) => el.addEventListener("click", () => {
      const open = !s.builder;
      this.setState({ builder: open, editId: null, ...(s.editId ? { draft: { title: "", measure: "umsatz", dimension: "monat", split: "", view: "balken" } } : {}) }, true);
    }));
    // v1.18.0: Vorlage in den Entwurf übernehmen (noch nicht gespeichert)
    root.querySelectorAll("[data-preset]").forEach((el) => el.addEventListener("click", () => {
      const p = MODULE_PRESETS[Number(el.dataset.preset)];
      if (!p) return;
      this._state.draft = { title: t(p.title), measure: p.measure, dimension: p.dimension, split: p.split || "", view: p.view };
      this.render();
    }));
    // v1.18.0: eigenes Modul bearbeiten → Baukasten mit dessen Einstellungen öffnen und nach oben scrollen
    root.querySelectorAll("[data-cedit]").forEach((el) => el.addEventListener("click", () => {
      const def = statsLayout().custom.find((c) => c.id === el.dataset.cedit);
      if (!def) return;
      this._state.draft = { title: def.title || "", measure: def.measure, dimension: def.dimension, split: def.split || "", view: def.view };
      this.setState({ builder: true, editId: def.id }, !this._data?.meta);
      requestAnimationFrame(() => this.shadowRoot.querySelector(".builder")?.scrollIntoView({ behavior: "smooth", block: "start" }));
    }));
    // v1.18.0: Darstellung eines eigenen Moduls direkt im Modulkopf umschalten (sofort gespeichert, keine neue Abfrage)
    root.querySelectorAll("[data-cview]").forEach((el) => el.addEventListener("click", () => {
      const [id, view] = el.dataset.cview.split(":");
      const l = statsLayout();
      const def = l.custom.find((c) => c.id === id);
      if (!def || def.view === view) return;
      // Wechsel von/zu „Kennzahl“ ändert die Abfrage (gesamt statt Gruppierung) → neu laden, sonst nur neu zeichnen
      const reload = (def.view === "kennzahl") !== (view === "kennzahl");
      def.view = view;
      saveLayout(l);
      if (reload) this._reload();
      else { const c = this._data?.layout?.custom.find((x) => x.id === id); if (c) c.view = view; this.render(); }
    }));
    const layoutChange = (fn) => { const l = statsLayout(); fn(l); saveLayout(l); this._reload(); };
    root.querySelectorAll("[data-mv]").forEach((el) => el.addEventListener("click", () => layoutChange((l) => {
      const i = l.order.indexOf(el.dataset.mv), j = i + Number(el.dataset.dir);
      if (i < 0 || j < 0 || j >= l.order.length) return;
      [l.order[i], l.order[j]] = [l.order[j], l.order[i]];
    })));
    root.querySelectorAll("[data-hide]").forEach((el) => el.addEventListener("click", () => layoutChange((l) => {
      const id = el.dataset.hide;
      l.hidden = l.hidden.includes(id) ? l.hidden.filter((x) => x !== id) : [...l.hidden, id];
    })));
    root.querySelectorAll("[data-del]").forEach((el) => el.addEventListener("click", async () => {
      if (!(await confirmDialog(t("Eigenes Modul löschen?")))) return;
      layoutChange((l) => { const id = el.dataset.del; l.custom = l.custom.filter((c) => c.id !== id); l.order = l.order.filter((x) => x !== id); l.hidden = l.hidden.filter((x) => x !== id); });
    }));
    root.querySelectorAll("[data-b]").forEach((el) => el.addEventListener("change", () => {
      const draft = { ...s.draft, [el.dataset.b]: el.value };
      if (draft.split === draft.dimension) draft.split = "";
      this._state.draft = draft;
      this.render(); // v1.18.0: auch beim Titel neu zeichnen (Vorschau zeigt ihn); „change“ kommt erst beim Verlassen des Feldes
    }));
    root.querySelectorAll("[data-bview]").forEach((el) => el.addEventListener("click", () => { this._state.draft = { ...s.draft, view: el.dataset.bview }; this.render(); }));
    // Speichern: neues Modul anhängen bzw. beim Bearbeiten das bestehende ersetzen (id und Position bleiben)
    const saveDraft = (asNew) => {
      const title = root.querySelector('[data-b="title"]')?.value || "";
      const l = statsLayout();
      const old = !asNew && s.editId ? l.custom.find((c) => c.id === s.editId) : null;
      const def = { ...s.draft, title, id: old ? old.id : `c_${Date.now().toString(36)}`, split: s.draft.split || null };
      if (old) l.custom = l.custom.map((c) => (c.id === old.id ? def : c));
      else { l.custom.push(def); l.order.push(def.id); }
      saveLayout(l);
      this._state.builder = false;
      this._state.editId = null;
      this._reload();
      toast(old ? t("Modul geändert") : t("Modul gespeichert"));
    };
    root.querySelector('[data-k="bsave"]')?.addEventListener("click", () => saveDraft(false));
    root.querySelector('[data-k="bsavenew"]')?.addEventListener("click", () => saveDraft(true));
    // Breite merken und bei deutlicher Größenänderung neu zeichnen (Diagramme passen sich an)
    if (!this._ro && window.ResizeObserver) {
      this._ro = new ResizeObserver(() => {
        const w = this.getBoundingClientRect().width;
        if (this._data && w && Math.abs(w - (this._cw || 0)) > 40) this.render();
      });
      this._ro.observe(this);
    }
    // Tooltips: ein schwebendes Kästchen für alle Elemente mit data-tip (Maus: Hover, Touch: Tippen)
    const card = root.querySelector("ha-card");
    const tt = root.querySelector(".tt");
    if (!card || !tt) return;
    const show = (e) => {
      const el = e.target.closest?.("[data-tip]");
      if (!el) { tt.hidden = true; return; }
      tt.textContent = el.dataset.tip;
      tt.hidden = false;
      const r = card.getBoundingClientRect();
      const w = tt.offsetWidth, h = tt.offsetHeight;
      let x = e.clientX - r.left + 14, y = e.clientY - r.top + 14;
      if (x + w > r.width) x = Math.max(0, e.clientX - r.left - w - 14);
      if (y + h > r.height) y = Math.max(0, e.clientY - r.top - h - 14);
      tt.style.left = `${x}px`;
      tt.style.top = `${y}px`;
    };
    card.addEventListener("pointermove", show);
    card.addEventListener("pointerdown", show);
    card.addEventListener("pointerleave", () => { tt.hidden = true; });
  }
  // CSV der Datentabelle (alle Buchungen im Filter, gleiche Spalten wie die Buchungsliste)
  exportCsv() {
    const m = this._data?.mods?.tabelle;
    if (!m?.buchungen) return;
    const cols = BOOKING_COLS;
    const rows = m.buchungen.filter((b) => !b.blockiert).sort((a, b) => b.anreise.localeCompare(a.anreise));
    const [a, b] = this._data.range;
    downloadCsv(`smoobu_statistik_${iso(a)}_${iso(addDays(b, -1))}.csv`,
      [cols.map((c) => t(c[1])), ...rows.map((r) => cols.map((c) => r[c[0]] ?? ""))]);
  }
  getCardSize() { return 14; }
}

// ===========================================================================
// Kopfleiste (v1.15.0): Seiten-Navigation, Wohnungsauswahl, Hell/Dunkel/System
// ===========================================================================
// Eine Karte oben auf jeder Smoobu-Seite. Die Seitenpfade sind relativ zum
// aktuellen Dashboard (z. B. „smoobu-belegung“ → /dashboard-x/smoobu-belegung).
// Zusätzlich färbt sie den Seitenhintergrund passend zum gewählten Modus,
// damit zwischen den Karten keine helle HA-Fläche im Dunkelmodus bleibt.
const DEFAULT_PAGES = [
  // v1.18.0b8: Seite „Belegung“ heißt jetzt „Kalender“, auch im Pfad (Wunsch Betreiber 17.11.2026).
  // legacy: hat das Dashboard noch die alte Ansicht „smoobu-belegung“ (und keine neue), zeigt der Reiter
  // dorthin – so bleiben bestehende Dashboards anderer Nutzer ohne Anpassung funktionsfähig
  { name: "Übersicht", path: "smoobu" }, { name: "Kalender", path: "smoobu-kalender", legacy: "smoobu-belegung" },
  // v1.19.0: Reinigungsboard – nur sichtbar, wenn das Dashboard eine Ansicht „smoobu-reinigung“ hat
  { name: "Reinigung", path: "smoobu-reinigung", optional: true, module: "reinigung" },
  { name: "Buchungen", path: "smoobu-buchungen" }, { name: "Finanzen", path: "smoobu-finanzen" },
  // Statistik-Werkbank (Teilschritt 2): optional = Reiter erscheint nur, wenn das Dashboard eine Ansicht
  // mit diesem Pfad hat (die Seite selbst kommt in Teilschritt 5) – so entsteht vorher kein toter Link
  { name: "Statistik", path: "smoobu-statistik", optional: true },
  { name: "Nachrichten", path: "smoobu-nachrichten", badge: "nachrichten" }, { name: "Assistent", path: "smoobu-assistent" },
  // v1.18.0: nur sichtbar, wenn das Dashboard eine Ansicht „smoobu-einstellungen“ hat; Zahnrad statt Text am Handy
  { name: "Einstellungen", path: "smoobu-einstellungen", optional: true, icon: "gear" },
];
const ICON_SVG = {
  hell: `<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>`,
  dunkel: `<svg viewBox="0 0 24 24"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/></svg>`,
  system: `<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/></svg>`,
  gear: `<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>`,
};
class SmoobuHeaderCard extends SmoobuCard {
  // home (v1.17.1): optionaler Rücksprung vor den Reitern, z. B. { name: "Host", path: "/dashboard-ferienwohnung/host" }
  static defaults = { pages: DEFAULT_PAGES, show_apartments: true, page_background: true, home: null };
  static css = `
    ha-card { background: none; border: 0; padding: 14px 0 2px; overflow: visible; } /* Abstand zur HA-Kopfzeile */
    .bar { display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; }
    .tabs { display: flex; gap: 4px; flex-wrap: wrap; }
    .tabs a { padding: 8px 15px; border-radius: 999px; color: var(--sm-muted); font-weight: 500; text-decoration: none; cursor: pointer;
      display: inline-flex; align-items: center; gap: 6px; white-space: nowrap; }
    .tabs a:hover { color: var(--sm-ink); background: color-mix(in srgb, var(--sm-ink) 6%, transparent); }
    .tabs a.on { background: var(--sm-accent); color: var(--sm-acc-ink); font-weight: 600; }
    .tabs a.home { color: var(--sm-ink); font-weight: 600; }
    .tabs .hsep { width: 1px; align-self: stretch; margin: 6px 4px; background: var(--sm-line); }
    .tabs i { font-style: normal; font-size: .7rem; font-weight: 700; background: var(--sm-bad); color: var(--sm-on-bad); border-radius: 9px; padding: 0 6px; line-height: 1.5; }
    .right { display: flex; gap: 10px; flex-wrap: wrap; align-items: center; }
    .seg button { display: inline-flex; gap: 6px; align-items: center; }
    .seg.theme button[aria-pressed="true"] { background: var(--sm-accent); color: var(--sm-acc-ink); }
    .tabs svg { width: 16px; height: 16px; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
    @media (max-width: 700px) { .tabs .lbl { display: none; } }
    .seg svg { width: 15px; height: 15px; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
    .seg .n { opacity: .7; margin-left: 2px; }
    @media (max-width: 700px) { .seg .lbl { display: none; }
      /* eine Zeile zum Wischen statt drei Zeilen */
      .bar { gap: 8px; }
      .tabs { flex-wrap: nowrap; overflow-x: auto; width: 100%; scrollbar-width: none; margin: 0 -4px; padding: 3px 4px;
        -webkit-mask-image: linear-gradient(90deg, transparent, #000 14px calc(100% - 28px), transparent); mask-image: linear-gradient(90deg, transparent, #000 14px calc(100% - 28px), transparent); }
      .tabs::-webkit-scrollbar { display: none; }
      .tabs a { flex: none; padding: 9px 13px; }
      .right { width: 100%; justify-content: space-between; } }
    /* v1.18.0: Was ist neu */
    .newsbtn i { font-style: normal; font-size: .7rem; font-weight: 700; background: var(--sm-accent); color: var(--sm-acc-ink); border-radius: 9px; padding: 0 6px; margin-left: 4px; }
    .news { margin-top: 10px; background: var(--sm-surf); border: 1px solid var(--sm-line); border-radius: var(--sm-r); padding: 12px 16px; display: grid; gap: 10px; }
    .news .nh { display: flex; gap: 12px; align-items: center; flex-wrap: wrap; }
    .news .ni { display: flex; gap: 12px; align-items: center; justify-content: space-between; border-top: 1px solid var(--sm-line); padding-top: 10px; }
    .news .ni.seen { opacity: .8; }
    .news .ni .sub { display: block; margin-top: 2px; }
    .btn.sm { padding: 4px 11px; font-size: .8rem; }
    .grow { flex: 1 1 auto; }
  `;
  async load() {
    const info = await this.store.getInfo();
    return { info, open: await this.countOpen(info) };
  }
  // Offene Gästenachrichten zählen. v1.17.0: Antwortstatus immer frisch (cache: false) – vorher kam er
  // aus dem Seiten-Cache und blieb bis zum Neuladen der Seite stehen (das Backend cacht selbst 10 min
  // und verwirft den Eintrag bei neuer Nachricht, eigenem Senden und „keine Antwort nötig“)
  async countOpen(info) {
    if (!(this._config.pages || []).some((p) => p.badge === "nachrichten")) return 0;
    if (!rightsOf(allApartment(info)).has("nachrichten")) return 0; // v1.18.0: ohne Recht kein Abruf
    try {
      const list = await this.store.ws("smoobu/bookings", { ...this.target, start: iso(addDays(D(info.heute), -14)), end: iso(addDays(D(info.heute), 60)) });
      // Gleiche Auswahl wie der Posteingang (Standard 14 Tage zurück / 60 voraus, inkl. abgereister Gäste,
      // Reihenfolge laufend → kommend → vergangen, höchstens 60), damit Badge und Posteingang dieselbe Zahl zeigen
      const order = { laufend: 0, kommend: 1, vergangen: 2 };
      const ids = list.buchungen.filter((b) => !b.blockiert && !b.storniert)
        .sort((a, b) => order[a.status] - order[b.status] || (a.status === "vergangen" ? b.anreise.localeCompare(a.anreise) : a.anreise.localeCompare(b.anreise)))
        .slice(0, 60).map((b) => b.id);
      if (!ids.length) return 0;
      const st = (await this.store.ws("smoobu/message_status", { ...this.target, reservation_ids: ids }, { cache: false })).status || {};
      return Object.values(st).filter((x) => x.offen).length;
    } catch (e) { return this._data?.open || 0; } // Fehler → letzten Stand behalten statt Badge zu verlieren
  }
  async recount() {
    if (!this._data) return;
    const open = await this.countOpen(this._data.info);
    if (this._data && open !== this._data.open) { this._data.open = open; this.render(); }
  }
  // Zusätzlich zum Datenabo: Statusänderungen aus Posteingang/Buchungsdialog und Rückkehr in die App
  _listen() {
    super._listen();
    const offMsg = this.store.onMessages(() => this.recount());
    const onVis = () => { if (document.visibilityState === "visible") this.recount(); };
    document.addEventListener("visibilitychange", onVis);
    const base = this._unsub;
    this._unsub = () => { base?.(); offMsg(); document.removeEventListener("visibilitychange", onVis); };
  }
  href(path) {
    if (path.startsWith("/")) return path;
    const parts = location.pathname.split("/").filter(Boolean);
    return `/${parts[0] || "lovelace"}/${path}`;
  }
  // Pfade der Ansichten des aktuellen Dashboards (aus hui-root/hui-view); null = unbekannt (dann alle Reiter zeigen)
  viewPaths() { return viewPathsOf(this); }
  body({ info, open }) {
    const here = location.pathname.split("/").filter(Boolean).pop();
    const known = this.viewPaths();
    // v1.18.0: Seiten ohne Recht ausblenden (Rechte über alle Wohnungen des Kontos)
    const rights = rightsOf(allApartment(info));
    // Alte Pfade auflösen (z. B. smoobu-belegung → smoobu-kalender, v1.18.0b8), nur wenn das Dashboard
    // die neue Ansicht nicht kennt, die alte aber schon
    const pages = (this._config.pages || []).map((p) => (p.legacy && known && !known.has(p.path) && known.has(p.legacy) ? { ...p, path: p.legacy } : p)).filter((p) => !p.module || modOn(p.module)).filter((p) => (!p.optional || !known || known.has(p.path))
      && (p.path === "smoobu" ? rights.has("belegung_sehen") : pageAllowed(p.path, rights)));
    const home = this._config.home?.path && !window.__smoobuFocus ? `<a class="home" href="${esc(this.href(this._config.home.path))}" data-href="${esc(this.href(this._config.home.path))}" title="${esc(t("Zurück zu"))} ${esc(this._config.home.name || "")}">← ${esc(t(this._config.home.name || "Zurück"))}</a><span class="hsep"></span>` : "";
    const tabs = home + pages.map((p) => `<a class="${p.path === here ? "on" : ""}" ${p.path === here ? `aria-current="page"` : ""} href="${esc(this.href(p.path))}" ${p.icon && ICON_SVG[p.icon] ? `aria-label="${esc(t(p.name))}" title="${esc(t(p.name))}"` : ""} data-href="${esc(this.href(p.path))}">${p.icon && ICON_SVG[p.icon] ? `${ICON_SVG[p.icon]}<span class="lbl">${esc(t(p.name))}</span>` : esc(t(p.name))}${p.badge === "nachrichten" && open ? `<i>${open}</i>` : ""}</a>`).join("");
    const ws = info.wohnungen;
    const sel = this.target.apartment_id;
    const showApts = this._config.show_apartments && ws.length > 1 && !this._config.apartment_id;
    if (showApts !== !!this._aptReg) { this._aptReg = showApts; showApts ? HeaderApts.add() : HeaderApts.remove(); }
    const apts = showApts
      ? `<div class="seg" role="group" aria-label="${t("Wohnung")}"><button data-apt="${ALL}" aria-pressed="${sel === ALL}">${t("Alle")}<span class="n">${ws.length}</span></button>
        ${ws.map((w) => `<button data-apt="${w.apartment_id}" aria-pressed="${sel === w.apartment_id}" title="${esc(w.name)}">${esc(w.name)}</button>`).join("")}</div>` : "";
    const mode = Theme.mode;
    const theme = `<div class="seg theme" role="group" aria-label="${t("Darstellung")}">${[["hell", "Hell"], ["dunkel", "Dunkel"], ["system", "System"]]
      .map(([k, l]) => `<button data-theme="${k}" aria-pressed="${mode === k}" aria-label="${t(l)}" title="${t(l)}">${ICON_SVG[k]}<span class="lbl">${t(l)}</span></button>`).join("")}</div>`;
    // v1.18.0: „✨ Neu“ – ungelesene Neuerungen (Funktionen + Einstellungen) mit Link zur Stelle
    const unseen = News.unseen();
    const all = this._newsAll ? News.list : unseen;
    const newsBtn = News.list.length ? `<button class="btn flat sm newsbtn" data-news-toggle aria-pressed="${!!this._newsOpen}" title="${t("Was ist neu")}">✨ ${t("Neu")}${unseen.length ? ` <i>${unseen.length}</i>` : ""}</button>` : "";
    const panel = this._newsOpen ? `<div class="news"><div class="nh"><b>${t("Was ist neu")}</b><span class="grow"></span>
        ${unseen.length ? `<button class="lnk" data-news-all>${t("Alle als gelesen markieren")}</button>` : ""}
        <button class="lnk" data-news-more>${this._newsAll ? t("Nur ungelesene") : t("Auch gelesene zeigen")}</button></div>
      ${all.length ? all.map((n) => `<div class="ni${News.seen.has(n.id) ? " seen" : ""}"><div><b>${n.art === "einstellung" ? "⚙ " : "✨ "}${esc(News.title(n))}</b>
          <span class="sub">${n.art === "einstellung" ? t("Einstellung") : t("Neue Funktion")} · v${esc(n.version)}</span>
          <div class="sub">${esc(News.text(n))}</div></div><button class="btn flat sm" data-news-go="${esc(n.id)}">${n.art === "einstellung" ? t("Einstellen") : t("Ansehen")} →</button></div>`).join("")
        : `<div class="sub">✓ ${t("Alles gelesen.")}</div>`}</div>` : "";
    return `<div class="bar"><nav class="tabs" aria-label="${t("Seiten")}">${tabs}</nav><div class="right">${newsBtn}${apts}${theme}</div></div>${panel}`;
  }
  render() {
    super.render();
    this.pageBackground();
  }
  // Hintergrund der Dashboard-Ansicht an den Modus anpassen (beim Verlassen wiederherstellen)
  pageBackground() {
    if (!this._config?.page_background) return;
    let n = this, view = null;
    for (let i = 0; i < 60 && n; i++) {
      n = n.parentNode || n.host;
      if (n?.localName === "hui-view" || n?.localName === "hui-panel-view" || n?.localName === "hui-sections-view") view = n;
    }
    if (!view) return;
    if (this._view !== view) { this._restoreBg(); this._view = view; this._prevBg = view.style.background; }
    view.style.background = PAL[DARK ? "dark" : "light"].bg;
  }
  _restoreBg() { if (this._view) { this._view.style.background = this._prevBg || ""; this._view = null; } }
  disconnectedCallback() {
    if (this._aptReg) { this._aptReg = false; HeaderApts.remove(); }
    this._restoreBg(); super.disconnectedCallback();
  }
  // v1.18.0: Liste „Was ist neu“
  bindNews(root) {
    root.querySelector("[data-news-toggle]")?.addEventListener("click", () => { this._newsOpen = !this._newsOpen; this.render(); });
    root.querySelector("[data-news-all]")?.addEventListener("click", () => News.mark(News.unseen().map((n) => n.id)));
    root.querySelector("[data-news-more]")?.addEventListener("click", () => { this._newsAll = !this._newsAll; this.render(); });
  }
  bind(root) {
    this.bindNews(root);
    showActiveTab(root.querySelector(".tabs"), "a.on");
    root.querySelectorAll("[data-href]").forEach((el) => el.addEventListener("click", (e) => {
      if (e.ctrlKey || e.metaKey || e.shiftKey) return; // neuer Tab: normaler Link
      e.preventDefault();
      history.pushState(null, "", el.dataset.href);
      window.dispatchEvent(new CustomEvent("location-changed", { detail: { replace: false } }));
    }));
    root.querySelectorAll("[data-theme]").forEach((el) => el.addEventListener("click", () => { Theme.mode = el.dataset.theme; }));
    root.querySelectorAll("[data-apt]").forEach((el) => el.addEventListener("click", () => {
      AptSel.value = el.dataset.apt === ALL ? ALL : Number(el.dataset.apt);
    }));
  }
  getCardSize() { return 1; }
}

// ===========================================================================
// v1.18.0: Einstellungen im Dashboard (custom:smoobu-settings-card)
// Liest/schreibt dieselben Optionen wie der Options-Dialog über smoobu/settings/get|set.
// Berechtigung prüft das Backend (Admins + Option „Einstellungen im Dashboard erlauben für“).
// Entwurf (draft) bleibt lokal, bis „Speichern“ gedrückt wird; Eingaben in Textfeldern
// zeichnen die Karte bewusst NICHT neu (Fokus/Cursor bleiben), nur Schalter/Chips/Reiter.
// ===========================================================================
const SET_TABS = [
  ["benachrichtigungen", "Benachrichtigungen"], ["assistent", "KI-Assistent"],
  // v1.19.1 (Wunsch Betreiber 22.11.2026): Aufschläge, Genius und Last-Minute aus „Kosten & Preise“ nach „Preise & Kanäle“
  // (vorher „Provisionen & Kanäle“) – alles je Kanal und zur Preisfindung an einer Stelle; „Kosten“ nur noch Kosten.
  // Reiter-Schlüssel unverändert („provisionen“, „kosten“), damit Sprungziele und gespeicherte Reiter weiter passen.
  ["provisionen", "Preise & Kanäle"], ["kosten", "Kosten"],
  // v1.19.0b12 (Review 21.11.2026): alles zur Reinigung und die Türcodes an einer Stelle (vorher auf 4 Reiter verteilt)
  ["reinigung", "Reinigung & Zugang"],
  // v1.21.0b13 (Wunsch Betreiber 03.12.2026): alles für den Gast – Gästemappe und Stammgäste – in eigenem Reiter
  ["gaeste", "Gäste"],
  ["rechte", "Benutzer & Rechte"], ["allgemein", "Allgemein & Abruf"],
  // v1.20.0: Umsatzsteuer (optional) – Grundschalter, „USt-pflichtig seit“, Sätze, Zuordnung, Kosten
  ["umsatzsteuer", "Umsatzsteuer"],
  // v1.20.0 (BETA): Lexware Office – Rechnungsentwürfe, Zahlungsstand, Bedeutung „bezahlt“
  ["lexware", "Lexware"],
];
// v1.20.0: Regelzeilen – Mengenarten und Bedingungen (Schlüssel wie lexware_regeln.py)
const LEX_QTY = { pauschal: "pauschal (1)", nacht: "je Nacht", person: "je Person", person_nacht: "je Person und Nacht",
  zusatzperson: "je Zusatzperson", zusatzperson_nacht: "je Zusatzperson und Nacht", kind: "je Kind", kind_nacht: "je Kind und Nacht",
  hund: "je Hund", hund_nacht: "je Hund und Nacht", fest: "feste Menge" };
const LEX_COND = { "": "immer", naechte_max: "Nächte höchstens", naechte_min: "Nächte mindestens", hund: "nur mit Hund", kein_hund: "nur ohne Hund",
  personen_min: "Personen mindestens", kinder: "nur mit Kindern" };
const LEX_MEANING = { zahlung: "Zahlung erhalten (von Hand)", rechnung: "Rechnung gestellt, Zahlung woanders (von Hand)",
  lexware_zahlung: "Zahlung laut Lexware (automatisch)", lexware_rechnung: "Rechnung gestellt laut Lexware (automatisch)" };
const PUSH_INFO = {
  buchung: ["Neue Buchung", "Sobald eine neue Buchung eingeht (keine Sperrzeiten)."],
  storno: ["Storno & Änderung", "Storniert oder geändert (Personen, Ankunft, Preis) – mit Vorher → Nachher."],
  // v1.18.0: eigene Push-Art für Zeitraum/Unterkunft (ohne eigene Einstellung wie „Storno & Änderung“)
  umbuchung: ["Umbuchung", "Zeitraum oder Unterkunft geändert – Vorher → Nachher mit Nächten."],
  nachricht: ["Gästenachricht", "Neue Nachricht eines Gastes. Mit KI-Vorschlag kommt stattdessen der Vorschlag."],
  vorschlag: ["KI-Antwortvorschlag", "Vorschlag mit Buttons Senden / Bearbeiten / Ignorieren."],
  zahlung: ["Zahlungserinnerung", "Offene Zahlung einige Tage vor Anreise (ohne Kanäle mit Zahlung über das Portal)."],
  briefing: ["Tagesbriefing", "Zusammenfassung des Tages zur festen Uhrzeit."],
  luecken: ["Nicht buchbare Lücken", "Lücken, die der Mindestaufenthalt sperrt – zur festen Uhrzeit."],
  lexware: ["Lexware", "Zahlungseingang, fehlende Anzahlung und offene Restzahlung am Anreisetag."],
  // v1.20.0 (BETA)
  tuercode: ["Türcode", "Statischer Türcode läuft bald ab (kein nächster eingetragen) oder eine Buchung hat keinen gültigen Code."],
};
const PUSH_TIME = { zahlung: "notify_zahlung_time", briefing: "assist_briefing_time", luecken: "notify_luecken_time" };
// Feld → Reiter (für Fehler: der Reiter mit dem ersten Fehler wird geöffnet)
const SET_FIELD_TAB = (key) => {
  if (key.startsWith("notify_") || key === "assist_briefing_time") return "benachrichtigungen";
  if (["ai_enabled", "assistant", "ai_entity", "assist_status", "assist_path"].includes(key) || key.startsWith("ai_")) return "assistent";
  if (["commissions", "commission_other", "direct_channels", "payment_excluded_channels", "channel_markups", "genius_discount", "genius_share"].includes(key)
    || key.startsWith("lastminute_")) return "provisionen";
  if (key.startsWith("guide_") || key.startsWith("guest_")) return "gaeste"; // v1.21.0b13
  if (key.startsWith("cleaning_") || key.startsWith("door_") || ["cost_cleaning", "cost_cleaning_minutes"].includes(key)) return "reinigung";
  if (key.startsWith("cost_")) return "kosten";
  if (["user_roles", "default_role", "settings_users", "role_rights", "custom_roles", "focus_roles"].includes(key)) return "rechte";
  if (key === "lexware_enabled") return "allgemein"; // v1.20.0b3: Modul-Schalter
  if (key.startsWith("lexware_") || key === "paid_meaning") return "lexware"; // v1.20.0
  if (key.startsWith("ust_")) return "umsatzsteuer"; // v1.20.0
  return "allgemein";
};
// v1.20.0b4: Sprachen der Zugangs-Anleitung (wie die Gastsprachen) und Fehlertexte von smoobu/guide
const GUIDE_LANGS = [["de", "Deutsch"], ["en", "English"], ["pl", "Polski"], ["nl", "Nederlands"], ["fr", "Français"]];
const GUIDE_ERR = {
  no_external_url: "Keine externe Adresse – Nabu Casa oder externe URL in den HA-Netzwerkeinstellungen fehlt.",
  is_admin: "Für Admins gibt es keine Anleitung.", user_not_found: "Benutzer nicht gefunden.",
  unauthorized: "Keine Berechtigung für die Smoobu-Einstellungen",
};
const SET_ERR = {
  invalid: "Ungültiger Wert", invalid_url: "Adresse mit https:// ohne ? und #, z. B. https://gaeste.meine-ferienwohnung.de", invalid_time: "Uhrzeit als HH:MM", invalid_percent: "0–50 %", invalid_date: "Ungültiges Datum",
  invalid_entity: "Ungültige Entität", invalid_list: "Ungültige Liste", invalid_code: "Nur Buchstaben und Ziffern",
  duplicate_code: "Kürzel schon vergeben", ai_entity_required: "Bitte eine KI wählen oder „KI erlauben“ ausschalten",
  admin_only: "Nur Admins können das ändern", invalid_staff_code: "Türcodes: 4–10 Ziffern, je Person ein anderer Code", unknown_field: "Unbekanntes Feld",
  invalid_number: "Ungültige Zahl oder außerhalb des erlaubten Bereichs", invalid_role: "Unbekannte Rolle", invalid_phone: "Nur Ziffern, Leerzeichen und + ( ) / . -", invalid_lang: "Unbekannte Sprache",
  // v1.19.0: Rollenkonfigurator
  invalid_right: "Unbekanntes Recht", invalid_role_name: "Name 1–30 Zeichen", duplicate_role_name: "Rollenname schon vergeben",
  invalid_role_count: "Höchstens 10 eigene Rollen", invalid_lock: "Unbekannter Schloss-Typ", invalid_lock_entity: "Schloss-Entität bzw. Skript prüfen",
  invalid_lock_slot: "Code-Platz 1–250, „von“ ≤ „bis“", invalid_static_code: "Statischer Code: 4–12 Ziffern/Buchstaben",
  invalid_static_dates: "Statischer Code: „bis“ nicht vor „ab“; nächster Code braucht „gültig ab“ nach dem aktuellen Zeitraum", invalid_focus_path: "Startseite: Pfad wie /dashboard/ansicht", power_entity_required: "Bitte einen Stromzähler wählen oder „Konstant“", grid_share_entity_required: "Bitte je Wohnung einen Netzbezug-Sensor wählen oder einen anderen Netzanteil",
  meter_entity_required: "Bitte einen Zähler wählen oder „Konstant“", price_required: "Bitte Preis oder Preis-Entität angeben", role_is_default: "Gelöschte Rolle ist noch Standardrolle", invalid_grid_share: "12 Werte zwischen 0 und 100",
  // v1.20.0: Lexware
  lexware_key_required: "API-Key fehlt – oder Testmodus einschalten", invalid_ust_rates: "Sätze: Datum und 0–50 % je Zeile", invalid_rules: "Regelzeilen ungültig", invalid_rule: "Eine Regelzeile ist unvollständig",
  invalid_multiple_rest: "Nur eine Zeile je Gruppe darf den Rest aus dem Buchungspreis bekommen",
  // v1.18.0: Saisons
  invalid_season_count: "2 bis 6 Saisons", invalid_season: "Ungültige Saison", invalid_season_name: "Jede Saison braucht einen Namen",
  invalid_season_start: "Startmonat 1–12", invalid_season_duplicate_name: "Saisonnamen doppelt", invalid_season_duplicate_start: "Zwei Saisons mit gleichem Startmonat",
};
// v1.18.0: Saisons in den Einstellungen – Monat (0–11) → Index in der (nach Start sortierten) Liste, Farben je Saison
const seasonIdx = (list, m0) => { let i = list.length - 1; list.forEach((x, j) => { if (Number(x.start) <= m0 + 1) i = j; }); return i; };
const SEASON_SHADES = [82, 50, 28, 66, 38, 16];
// Gradtagszahlen (Promille je Monat) – gleiche Tabelle wie deckungsbeitrag.HEAT_PROMILLE (nur für die Vorschau)
const HEAT_PROMILLE = [170, 150, 130, 80, 40, 13.33, 13.33, 13.34, 30, 80, 120, 160];
const clone = (v) => JSON.parse(JSON.stringify(v));
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const phoneName = (svc) => svc.replace(/^notify\.mobile_app_/, "").replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

// v1.18.0b6: Datenschutz für die KI – Stufen und Einzelschalter mit Einbuße (Texte wie im Options-Dialog)
const PRIVACY_LEVELS = [
  ["standard", "Standard (empfohlen)", "Gastnamen → Platzhalter (vor dem Senden wieder eingesetzt), Adresse/Kennzeichen/Geburtsdatum/Ausweis geschwärzt, Daten relativ. Einbuße: praktisch keine."],
  ["streng", "Streng", "Wie Standard, dazu nur 2 Nachrichten Verlauf und ohne Kanal/Bezahlstatus. Einbuße: gering – Rückbezüge und Zahlungsfragen bleiben eher offen."],
  ["maximal", "Maximal", "Nur Gästenachricht (geschützt) und Wissensdatenbank. Keine Buchungsdaten, kein Verlauf, keine Beispiele, keine Status-Entitäten. Einbuße: hoch – Antworten allgemeiner, Ton nicht mehr eurer, Zeiten und Probleme bleiben offen."],
  ["individuell", "Individuell", "Jeder Schalter einzeln (unten)."],
];
const PRIVACY_FLAGS = [
  ["ai_pseudonym", "Gastnamen durch Platzhalter ersetzen", "keine", "Die KI schreibt [GAST_VORNAME], die Integration setzt den Namen ein. Aus = Name geht an die KI."],
  ["ai_redact_extended", "Erweitert schwärzen", "gering", "Adresse, PLZ/Ort, Kennzeichen, Geburtsdatum, Ausweisnummer. Musterbasiert, kein Garant."],
  ["ai_dates_relative", "Daten relativ", "gering", "„Fr., in 3 Tagen“ statt Kalenderdatum; im Entwurf wird das Datum eingesetzt."],
  ["ai_send_dates", "Reisedaten und Belegung senden", "mittel", "Aus: kein früher Check-in/später Check-out, keine Antworten zu Zeiten."],
  ["ai_send_guests", "Personen, Kinder, Hund senden", "gering", "Aus: Fragen zu Kinderbett, Hund, Personenzahl bleiben offen."],
  ["ai_send_payment", "Kanal und Bezahlstatus senden", "gering", "Aus: Fragen zu Zahlung und Portal bleiben offen."],
  ["ai_examples", "Frühere Antworten als Stilvorlage", "hoch", "Aus: Anrede, Ton und Gruß sind nicht mehr eure."],
  ["ai_status", "Status-Entitäten senden", "mittel", "Aus: keine Hinweise bei Problemen (Heizung, Tür)."],
];
// Vorschau-Fenster: zeigt den Text genau so, wie er an die KI geht (bzw. gehen würde)
function promptDialog(title, res) {
  const p = PAL[DARK ? "dark" : "light"];
  const wrap = document.createElement("div");
  wrap.style.cssText = "position:fixed;inset:0;background:rgba(0,0,0,.45);z-index:10002;display:flex;align-items:center;justify-content:center;padding:16px";
  const when = res.zeit ? new Date(res.zeit).toLocaleString(locale()) : "";
  const body = res.text ? `<pre style="white-space:pre-wrap;word-break:break-word;font:12.5px/1.45 ui-monospace,Menlo,monospace;margin:0;max-height:60vh;overflow:auto;background:${p.surf2};padding:12px;border-radius:10px">${esc(res.text)}</pre>`
    : `<div>${t("Seit dem letzten Neustart ging noch keine Anfrage an die KI.")}</div>`;
  wrap.innerHTML = `<div style="background:${p.surf};color:${p.ink};padding:20px;border-radius:16px;width:min(760px,100%);font:14px/1.45 ${FONT_ATTR};border:1px solid ${p.line};box-shadow:0 12px 40px rgba(0,0,0,.3)">
    <div style="font-weight:650;font-size:16px;margin-bottom:4px">${esc(t(title))}</div>
    <div style="color:${p.mut};font-size:12.5px;margin-bottom:12px">${esc(t("Datenschutz-Stufe"))}: ${esc(t((PRIVACY_LEVELS.find((l) => l[0] === res.stufe) || [0, res.stufe])[1]))}${when ? ` · ${esc(when)}` : ""}${res.ki ? ` · ${esc(res.ki)}` : ""}
      ${res.quelle === "vorschau" ? ` · ${t("Probelauf mit den gespeicherten Einstellungen – nichts wurde gesendet.")}` : ""}</div>
    ${body}<div style="display:flex;justify-content:flex-end;margin-top:14px"><button data-v="1" style="font:600 14px ${FONT_ATTR};padding:8px 16px;border-radius:999px;border:none;background:${p.acc};color:${p.accInk};cursor:pointer">${t("Schließen")}</button></div></div>`;
  wrap.addEventListener("click", (e) => { if (e.target?.dataset?.v || e.target === wrap) wrap.remove(); });
  document.body.appendChild(wrap);
}

class SmoobuSettingsCard extends SmoobuCard {
  // tab: Start-Reiter (benachrichtigungen | assistent | provisionen | kosten | allgemein)
  static defaults = { title: "Einstellungen", entry_id: null, tab: "benachrichtigungen" };
  static newsTabs = true; // v1.18.0: Sprungziel „Einstellen →“ öffnet den passenden Reiter
  static initialState = (c) => ({ tab: c.tab || "benachrichtigungen", errors: {}, saving: false });
  static css = `
    /* v1.18.0: Saisons */
    .sbar { display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); gap: 2px; margin: 4px 0 10px; }
    .sbar > div { border-radius: 4px; padding: 5px 4px; font-size: .7rem; min-height: 38px; overflow: hidden; }
    .sbar > div span { display: block; } .sbar > div b { display: block; font-size: .72rem; white-space: nowrap; }
    .srow { display: flex; flex-wrap: wrap; gap: 8px 12px; align-items: center; padding: 4px 0; }
    .srow input[type=text] { width: 180px; }
    .sprop { border: 1px dashed var(--sm-line); border-radius: var(--sm-rs); padding: 10px 12px; margin-top: 8px; }
    .sprop .gh { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; margin-bottom: 6px; }
    .sprof { display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); gap: 2px; height: 70px; align-items: end; margin: 8px 0 2px; }
    .sprof > div { height: 100%; display: flex; flex-direction: column; justify-content: flex-end; align-items: center; font-size: .7rem; color: var(--sm-muted); }
    .sprof i { display: block; width: 70%; background: var(--sm-accent); border-radius: 3px 3px 0 0; min-height: 2px; }
    .stabs { display: flex; gap: 4px; flex-wrap: wrap; margin: 4px 0 16px; border-bottom: 1px solid var(--sm-line); padding-bottom: 10px; }
    .stabs button { border: 0; background: none; font: inherit; font-size: .9rem; padding: 7px 14px; border-radius: 999px; cursor: pointer; color: var(--sm-muted); }
    .stabs button[aria-pressed="true"] { background: var(--sm-accent); color: var(--sm-acc-ink); font-weight: 600; }
    .stabs button .e { display: inline-block; width: 7px; height: 7px; border-radius: 50%; background: var(--sm-bad); margin-left: 6px; vertical-align: 1px; }
    .grp { border: 1px solid var(--sm-line); border-radius: var(--sm-r); margin-bottom: 12px; overflow: hidden; }
    .grp > .gh { display: flex; gap: 12px; align-items: flex-start; padding: 14px 16px; }
    .grp > .gh .grow b { display: block; font-weight: 650; }
    .grp > .gb { padding: 0 16px 14px; display: grid; gap: 12px; }
    .grp.off > .gb { display: none; }
    .fld { display: grid; grid-template-columns: minmax(150px, 230px) 1fr; gap: 6px 14px; align-items: center; }
    .fld > label { font-size: .88rem; font-weight: 550; }
    .fld .hint { grid-column: 2; font-size: .78rem; color: var(--sm-muted); margin-top: -2px; }
    .fld .ferr, .ferr { grid-column: 2; font-size: .8rem; color: var(--sm-bad); font-weight: 600; }
    .fld input[type=number] { width: 110px; } .fld input[type=text] { width: min(100%, 360px); }
    .fld select { max-width: 360px; } select.chadd { max-width: 300px; }
    .inline { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }
    .unit { color: var(--sm-muted); font-size: .84rem; }
    .chips { display: flex; gap: 6px; flex-wrap: wrap; align-items: center; }
    .chip .x { opacity: .6; margin-left: 2px; }
    .sw { flex: none; width: 44px; height: 26px; border-radius: 999px; border: 0; background: var(--sm-line); position: relative; cursor: pointer; padding: 0; transition: background .15s; }
    .sw::after { content: ""; position: absolute; top: 3px; left: 3px; width: 20px; height: 20px; border-radius: 50%; background: var(--sm-surf); box-shadow: 0 1px 3px rgba(0,0,0,.25); transition: left .15s; }
    .sw[aria-checked="true"] { background: var(--sm-accent); } .sw[aria-checked="true"]::after { left: 21px; }
    .sw:focus-visible { outline: 2px solid var(--sm-accent); outline-offset: 2px; }
    table.prov td { white-space: normal; } table.prov td.n { white-space: nowrap; } table.prov input { width: 90px; } table.prov input.name { width: 180px; }
    .foot { position: var(--sm-foot-pos, sticky); bottom: 0; margin: 16px -20px -18px; padding: 12px 20px; background: var(--sm-surf2); border-top: 1px solid var(--sm-line);
      display: flex; gap: 10px; align-items: center; flex-wrap: wrap; }
    .foot .grow { font-size: .86rem; color: var(--sm-muted); }
    .foot .grow.dirty { color: var(--sm-warn); font-weight: 600; }
    .note { padding: 10px 14px; border-radius: var(--sm-rs); background: var(--sm-surf2); border-left: 4px solid var(--sm-accent); font-size: .86rem; margin-bottom: 12px; }
    /* nicht abschneiden: sonst klebt die Speichern-Leiste nicht am Fensterrand und verdeckt den letzten Block */
    ha-card { overflow: visible; }
    .foot { z-index: 3; border-radius: 0 0 var(--sm-r) var(--sm-r); }
    @media (max-width: 700px) {
      .fld { grid-template-columns: minmax(0, 1fr); } .fld .hint, .fld .ferr { grid-column: 1; }
      .fld .inline { min-width: 0; } .fld select { max-width: 100%; }
      /* Schalter neben die Beschriftung statt darunter */
      .fld:has(> .inline > .sw:first-child) { grid-template-columns: minmax(0, 1fr) auto; } .fld:has(> .inline > .sw:first-child) .hint { grid-column: 1 / -1; }
      .stabs { flex-wrap: nowrap; overflow-x: auto; scrollbar-width: none; margin: 4px -14px 14px; padding: 2px 14px 10px; }
      .stabs::-webkit-scrollbar { display: none; } .stabs button { flex: none; min-height: 38px; }
      .foot { flex-wrap: nowrap; margin: 16px -14px -16px; padding: 10px 14px; } .foot .grow { min-width: 0; }
      .grp > .gh, .grp > .gb { padding-left: 13px; padding-right: 13px; }
    }
  `;
  async load() {
    const res = await this.store.ws("smoobu/settings/get", this._config.entry_id ? { entry_id: this._config.entry_id } : {}, { cache: false });
    // Ungespeicherten Entwurf behalten, solange er zum selben Konto gehört
    if (!this._draft || !this.dirty || this._draftEntry !== res.entry_id) {
      this._draft = res.erlaubt ? clone(res.werte) : null;
      this._draftEntry = res.entry_id;
    }
    return res;
  }
  // Neuer Datenstand (alle 10 min / Webhook) darf einen offenen Entwurf nicht überschreiben
  _reload() { if (this.dirty && this._data) return; return super._reload(); }
  get dirty() { return !!this._data?.werte && !!this._draft && !same(this._data.werte, this._draft); }
  changes() {
    const out = {};
    for (const [k, v] of Object.entries(this._draft || {})) if (!same(v, this._data.werte[k])) out[k] = v;
    return out;
  }
  // --- kleine Bausteine -----------------------------------------------------
  sw(key, label) {
    return `<button class="sw" role="switch" aria-checked="${!!this._draft[key]}" aria-label="${esc(t(label))}" data-sw="${esc(key)}"></button>`;
  }
  err(key) { const e = this._state.errors[key]; return e ? `<div class="ferr">${esc(t(SET_ERR[e] || e))}</div>` : ""; }
  fld(label, control, hint = "", key = "") {
    return `<div class="fld"><label>${esc(t(label))}</label><div class="inline">${control}</div>${hint ? `<div class="hint">${esc(t(hint))}</div>` : ""}${key ? this.err(key) : ""}</div>`;
  }
  numIn(key, min, max, step = 1, unit = "") {
    return `<input type="number" data-num="${esc(key)}" min="${min}" max="${max}" step="${step}" value="${esc(this._draft[key])}">${unit ? `<span class="unit">${esc(t(unit))}</span>` : ""}`;
  }
  timeIn(key) { return `<input type="time" data-txt="${esc(key)}" value="${esc(this._draft[key] || "")}">`; }
  // Mehrfachauswahl als Chips: options = bekannte Werte; gewählte, unbekannte Werte erscheinen zusätzlich
  pick(key, options, label = (v) => v, custom = false) {
    const sel = this._draft[key] || [];
    const all = [...options, ...sel.filter((v) => !options.includes(v))];
    const chips = all.map((v) => `<button class="chip" data-pick="${esc(key)}" data-v="${esc(v)}" aria-pressed="${sel.includes(v)}">${esc(label(v))}</button>`).join("");
    // v1.18.0: weitere Kanäle per Dropdown (Smoobu-Kanäle) statt Freitext
    const add = custom ? this.chanSelect(key, all, "＋ Weiteren Kanal wählen …") : "";
    return `<div class="chips">${chips || `<span class="muted">${t("keine verfügbar")}</span>`}${add}</div>`;
  }
  // v1.18.0: Kanal-Dropdown in drei Gruppen (Backend meta.kanal_auswahl): mit Buchungen (Anzahl),
  // in den Einstellungen genutzt, übrige Smoobu-Kanäle. Bereits gewählte Kanäle (exclude) fehlen.
  // Smoobu hat keinen Endpunkt „angebundene Kanäle“ – daher Buchungen + Katalog aus der API-Doku.
  chanSelect(target, exclude, placeholder = "＋ Kanal hinzufügen …") {
    const a = this._data?.meta?.kanal_auswahl || { buchungen: [], eingestellt: [], katalog: [] };
    const skip = new Set((exclude || []).map((x) => String(x).toLowerCase()));
    const opt = (name, text) => skip.has(name.toLowerCase()) ? "" : `<option value="${esc(name)}">${esc(text)}</option>`;
    const grp = (label, html) => html ? `<optgroup label="${esc(t(label))}">${html}</optgroup>` : "";
    const booked = a.buchungen.map((c) => opt(c.name, `${chn(c.name)} · ${c.buchungen} ${t(c.buchungen === 1 ? "Buchung" : "Buchungen")}`)).join("");
    const used = a.eingestellt.map((n) => opt(n, chn(n))).join("");
    const cat = a.katalog.map((n) => opt(n, chn(n))).join("");
    if (!booked && !used && !cat) return "";
    return `<select class="chadd" data-chadd="${esc(target)}" aria-label="${esc(t("Kanal hinzufügen"))}">
      <option value="">${esc(t(placeholder))}</option>${grp("Kanäle mit Buchungen", booked)}${grp("In den Einstellungen genutzt", used)}${grp("Weitere Smoobu-Kanäle", cat)}</select>`;
  }
  // --- Reiter -----------------------------------------------------------------
  tabPush(meta) {
    const d = this._draft;
    const groups = meta.push_arten.filter((kind) => kind !== "lexware" || d.lexware_enabled).map((kind) => {
      const [name, desc] = PUSH_INFO[kind] || [kind, ""];
      const on = d[`notify_${kind}`];
      let extra = "";
      if (kind === "zahlung") extra += this.fld("Tage vor Anreise", this.numIn("notify_zahlung_days", 1, 60, 1, "Tage"), "", "notify_zahlung_days");
      if (PUSH_TIME[kind]) extra += this.fld("Uhrzeit", this.timeIn(PUSH_TIME[kind]), "", PUSH_TIME[kind]);
      // v1.18.0: je Push-Art, ob sie in der Ruhezeit wartet (an) oder immer sofort kommt (aus)
      extra += this.fld("Hält Ruhezeit ein", this.sw(`notify_${kind}_quiet`, "Hält Ruhezeit ein"),
        d.notify_quiet ? (d[`notify_${kind}_quiet`] ? "Wird in der Ruhezeit gesammelt und zum Ende zugestellt." : "Kommt auch in der Ruhezeit sofort.")
          : "Ruhezeit ist aus – wirkt erst, wenn sie eingeschaltet ist.", `notify_${kind}_quiet`);
      const to = d[`notify_${kind}_to`] || [];
      return `<div class="grp ${on ? "" : "off"}" data-neu="push-${kind}"><div class="gh"><div class="grow"><b>${esc(t(name))}${kind === "umbuchung" ? neuBadge("opt-umbuchung") : ""}</b><span class="sub">${esc(t(desc))}</span>
          ${on && !to.length ? `<div class="ferr">${t("Kein Empfänger gewählt – es kommt kein Push.")}</div>` : ""}</div>${this.sw(`notify_${kind}`, name)}</div>
        <div class="gb">${this.fld("Empfänger", this.pick(`notify_${kind}_to`, meta.handys, phoneName), "", `notify_${kind}_to`)}${extra}</div></div>`;
    }).join("");
    const waits = meta.push_arten.filter((k) => d[`notify_${k}`] && d[`notify_${k}_quiet`]);
    const quiet = `<div class="grp ${d.notify_quiet ? "" : "off"}" data-neu="ruhezeit"><div class="gh"><div class="grow"><b>${t("Ruhezeit")}${neuBadge("opt-ruhezeit")}</b>
        <span class="sub">${t("Pushes mit „Hält Ruhezeit ein“ werden gesammelt und zum Ende der Ruhezeit zugestellt.")}</span></div>${this.sw("notify_quiet", "Ruhezeit")}</div>
      <div class="gb">${this.fld("Von", this.timeIn("notify_quiet_from"), "", "notify_quiet_from")}${this.fld("Bis", this.timeIn("notify_quiet_to"), "", "notify_quiet_to")}
        ${this.fld("Warten in der Ruhezeit", waits.length ? waits.map((k) => `<span class="chip" aria-pressed="true">${esc(t((PUSH_INFO[k] || [k])[0]))}</span>`).join(" ") : `<span class="muted">${t("keine – alle kommen sofort")}</span>`,
          "Einstellbar je Push-Art („Hält Ruhezeit ein“). Dringende Vorschläge und Bestätigungen kommen immer sofort.")}</div></div>`;
    const none = meta.handys.length ? "" : `<div class="note">${t("Kein Handy mit HA-App gefunden (notify.mobile_app_…).")}</div>`;
    return none + groups + quiet;
  }
  // v1.19.0: Reinigungsboard – Push an die zugewiesene Person (bei Zuweisung + Vorabend), Handy je HA-Benutzer
  cleaningPush(meta) {
    const d = this._draft;
    const people = meta.reinigungskraefte || [];
    const phones = d.cleaning_phones || {};
    const rows = people.length ? people.map((u) => this.fld(u.name, `<select data-cphone="${esc(u.id)}"><option value="">${t("– kein Push –")}</option>
        ${meta.handys.map((h) => `<option value="${esc(h)}" ${phones[u.id] === h ? "selected" : ""}>${esc(phoneName(h))}</option>`).join("")}</select>`, "", "cleaning_phones")).join("")
      : `<div class="muted">${t("Noch niemand mit Recht „Reinigung übernehmen und abhaken“ (Reiter Benutzer & Rechte).")}</div>`;
    return `<div class="grp ${d.cleaning_notify ? "" : "off"}" data-neu="push-reinigung"><div class="gh"><div class="grow"><b>${t("Reinigung")}${neuBadge("opt-reinigung")}</b>
        <span class="sub">${t("An die zugewiesene Person: bei Zuweisung/Abgabe und am Vorabend. Hält die Ruhezeit ein.")}</span></div>${this.sw("cleaning_notify", "Reinigung")}</div>
      <div class="gb">${this.fld("Erinnerung am Vorabend", this.timeIn("cleaning_remind_time"), "", "cleaning_remind_time")}
        ${/* v1.20.0b7 (BETA): offene Reinigungen anbieten – Push mit Button „Übernehmen“ an alle Reinigungskräfte */ ""}
        ${this.fld("Offene Reinigungen anbieten", this.sw("cleaning_offer", "Offene Reinigungen anbieten") + beta("reinigung_anbieten"),
          "Push mit Button „Übernehmen“ an alle Reinigungskräfte mit Handy (ohne Admins), sobald eine Reinigung im Zeitfenster niemandem zugewiesen ist – einmal je Reinigung, 3 Tage vorher noch einmal. Wer übernimmt, wird allen mit „Reinigung zuweisen“ gemeldet.", "cleaning_offer")}
        ${d.cleaning_offer ? this.fld("Zeitfenster", this.numIn("cleaning_offer_days", 1, 60, 1, "Tage"), "", "cleaning_offer_days") : ""}
        ${rows}</div></div>`;
  }
  // v1.20.0b4 (Wunsch Betreiber 28.11.2026): Zugangs-Anleitung je Reinigungskraft als Text zum Kopieren/Teilen
  // (WhatsApp, Signal, SMS). Text kommt vom Backend (zugang.py, smoobu/guide) mit Nabu-Casa-Adresse und
  // Anmeldename; Sprache und Ansprechpartner aus dem Entwurf, damit der Text auch vor dem Speichern stimmt.
  // Das Passwort steht nie im Text.
  guideBlock(meta) {
    const d = this._draft;
    const people = (meta.reinigungskraefte || []).filter((u) => !u.admin);
    const langs = d.zugang_sprachen || {};
    const g = this._guide;
    const rows = people.length ? people.map((u) => this.fld(u.name, `<select data-glang="${esc(u.id)}">${GUIDE_LANGS.map(([k, n]) =>
        `<option value="${k}" ${(langs[u.id] || "de") === k ? "selected" : ""}>${esc(n)}</option>`).join("")}</select>
        <button class="btn" data-guide="${esc(u.id)}">${t("Anleitung erstellen")}</button>`)).join("")
      : `<div class="muted">${t("Noch keine Reinigungskraft ohne Admin-Rechte (Reiter Benutzer & Rechte).")}</div>`;
    const out = g ? `<div class="sprop"><div class="gh"><b>${t("Anleitung für")} ${esc(g.name || "")}</b><span class="grow"></span>
        <button class="btn" data-gact="copy">📋 ${t("Text kopieren")}</button>
        ${navigator.share ? `<button class="btn" data-gact="share">↗ ${t("Teilen")}</button>` : ""}
        <button class="btn" data-gact="wa">💬 WhatsApp</button><button class="lnk" data-gact="close">${t("Schließen")}</button></div>
        <textarea readonly rows="16" style="width:100%;box-sizing:border-box;font:inherit;font-size:.85rem">${esc(g.text)}</textarea>
        <div class="hint">${t("Das Passwort steht bewusst nicht im Text – bitte auf einem anderen Weg schicken (z. B. SMS oder mündlich).")}</div></div>` : "";
    return `<div class="grp" data-neu="zugang"><div class="gh"><div class="grow"><b>${t("Zugangs-Anleitung")}${neuBadge("opt-zugang")}${beta("zugang")}</b>
        <span class="sub">${t("Fertiger Text für neue Reinigungskräfte: App installieren, mit Home Assistant verbinden, anmelden, Passwort ändern, Reinigungsboard.")}</span></div></div>
      <div class="gb">${this.fld("Ansprechpartner", `<input type="text" data-txt="zugang_kontakt_name" maxlength="60" value="${esc(d.zugang_kontakt_name || "")}" placeholder="${esc(this._hass?.user?.name || "")}">`,
          "Leer = wer die Anleitung erstellt.", "zugang_kontakt_name")}
        ${this.fld("Telefon", `<input type="text" data-txt="zugang_kontakt_telefon" maxlength="40" value="${esc(d.zugang_kontakt_telefon || "")}" placeholder="0170 …">`, "", "zugang_kontakt_telefon")}
        ${rows}${out}</div></div>`;
  }
  tabAssist(meta) {
    const d = this._draft;
    const ai = `<select data-sel="ai_entity"><option value="">${t("– keine –")}</option>${meta.ki_entitaeten.map((e) =>
      `<option value="${esc(e.entity_id)}" ${d.ai_entity === e.entity_id ? "selected" : ""}>${esc(e.name)}</option>`).join("")}
      ${d.ai_entity && !meta.ki_entitaeten.some((e) => e.entity_id === d.ai_entity) ? `<option value="${esc(d.ai_entity)}" selected>${esc(d.ai_entity)} (${t("nicht gefunden")})</option>` : ""}</select>`;
    const states = Object.keys(this._hass.states || {}).sort();
    const status = `<div class="chips">${(d.assist_status || []).map((id) => `<button class="chip" data-rm="assist_status" data-v="${esc(id)}" aria-pressed="true"
        title="${esc(t("Entfernen"))}">${esc(this._hass.states[id]?.attributes?.friendly_name || id)}<span class="x">✕</span></button>`).join("")}
      <input type="text" class="add" data-addto="assist_status" list="sm-ents" placeholder="${esc(t("Entität suchen + Enter"))}" style="width:240px">
      <datalist id="sm-ents">${states.map((s) => `<option value="${esc(s)}">${esc(this._hass.states[s]?.attributes?.friendly_name || "")}</option>`).join("")}</datalist></div>`;
    return `<div class="grp"><div class="gh"><div class="grow"><b>${t("KI erlauben")}</b><span class="sub">${t("Aus = keinerlei KI-Aufruf, keine Daten an KI-Anbieter.")}</span></div>${this.sw("ai_enabled", "KI erlauben")}</div>
        <div class="gb">${this.fld("KI-Entität", ai, "ai_task-Entität, die Vorschläge erzeugt.", "ai_entity")}
          ${this.fld("Automatische Antwortvorschläge", this.sw("assistant", "Automatische Antwortvorschläge"), "Wirkt nur, wenn die KI erlaubt ist.")}
          ${this.fld("Stilprofil alle 3 Monate", this.sw("ai_profile_auto", "Stilprofil alle 3 Monate") + beta("stilprofil"), "Optional, Standard aus. Alle 3 Monate wertet die KI eure neuen Antworten aus (Stil, Entscheidungen, Zusammenhänge) und schlägt ein Profil vor, das ihr bestätigt. Jederzeit auch per Button im Assistenten unter „Profil“. Kosten je Lauf je nach Modell etwa 1 bis 40 Cent; die Tokens stehen unter „Profil“.", "ai_profile_auto")}</div></div>
      <div class="grp"><div class="gh"><div class="grow"><b>${t("Kontext & Links")}</b></div></div>
        <div class="gb">${this.fld("Kontext-Entitäten", status, "Zustände, die die KI bei Antworten kennen darf (z. B. Heizung, Tür).", "assist_status")}
          ${this.fld("Dashboard-Pfad für „Bearbeiten“", `<input type="text" data-txt="assist_path" value="${esc(d.assist_path)}">`, "Ziel des Buttons „Bearbeiten“ im Push.", "assist_path")}</div></div>
      ${this.autoMsgBlock(meta)}
      ${this.privacyGroup()}`;
  }
  // v1.24.0b1 (BETA): automatische Nachrichten – Regeln mit Auslöser, Zeit, Filtern, Text mit Platzhaltern
  autoMsgBlock(meta) {
    const d = this._draft, R = d.auto_nachrichten || [];
    const trig = AUTO_TRIGGERS, timed = (x) => x !== "buchung" && x !== "storno", days = (x) => ["zahlung_offen", "vor_anreise", "nach_abreise"].includes(x);
    const sel = (i, f, opts) => `<select data-am="${i}|${f}">${opts.map(([v, l]) => `<option value="${v}" ${(R[i][f] ?? "") === v ? "selected" : ""}>${t(l)}</option>`).join("")}</select>`;
    const rows = R.map((r, i) => `<div class="grp" style="margin:8px 0;padding:10px"><div class="row" style="gap:8px;flex-wrap:wrap;align-items:center">
        <label><input type="checkbox" data-amon="${i}" ${r.aktiv !== false ? "checked" : ""}> ${t("aktiv")}</label>
        <input data-am="${i}|name" value="${esc(r.name || "")}" placeholder="${esc(t("Name, z. B. Buchungsbestätigung"))}" style="width:min(100%,220px)">
        ${sel(i, "ausloeser", Object.entries(trig))}
        ${days(r.ausloeser) ? `<label><input type="number" min="0" max="90" data-am="${i}|tage" value="${r.tage ?? 0}" style="width:60px"> ${t("Tage")}</label>` : ""}
        ${timed(r.ausloeser) ? `<label>${t("um")} <input type="time" data-am="${i}|uhrzeit" value="${esc(r.uhrzeit || "10:00")}"></label>` : ""}
        <button class="lnk" data-amdel="${i}" title="${t("Entfernen")}">✕</button></div>
      <div class="row" style="gap:8px;flex-wrap:wrap;margin-top:6px">
        ${sel(i, "gruppe", [["alle", "alle Kanäle"], ["direkt", "nur Direktbuchungen"], ["portal", "nur Portale"]])}
        ${sel(i, "hund", [["egal", "mit und ohne Hund"], ["ja", "nur mit Hund"], ["nein", "nur ohne Hund"]])}
        ${sel(i, "sprache", [["alle", "alle Sprachen"], ["de", "nur Deutsch"], ["nicht_de", "nur nicht Deutsch"]])}
        <details><summary class="sub" style="cursor:pointer;padding:6px 0">${t("Kanäle")}: ${(r.kanaele || []).length ? esc((r.kanaele || []).map(chn).join(", ")) : t("alle")}</summary>
          <div class="row" style="gap:4px 12px;flex-wrap:wrap;margin-top:4px">${(meta.kanaele || []).map((k) =>
          `<label><input type="checkbox" data-amkan="${i}" value="${esc(k)}" ${(r.kanaele || []).includes(k) ? "checked" : ""}> ${esc(chn(k))}</label>`).join("")}</div></details></div>
      <textarea data-am="${i}|text" rows="5" style="width:100%;box-sizing:border-box;margin-top:6px" placeholder="${esc(t("Hallo {vorname}, …"))}">${esc(r.text || "")}</textarea>
      <details><summary class="sub">${t("Englischer Text für Gäste, die nicht Deutsch sprechen (optional)")}</summary>
        <textarea data-am="${i}|text_en" rows="4" style="width:100%;box-sizing:border-box">${esc(r.text_en || "")}</textarea></details>
      <div class="row" style="gap:8px;align-items:center;margin-top:4px"><button class="btn flat sm" data-amprev="${i}">👁 ${t("Vorschau")}</button><button class="btn flat sm" data-amprobe="${i}" title="${t("Sendet den Text als Push an euch – nie an den Gast")}">📲 ${t("Probe an mich")}</button>
        ${r.aktiv_seit ? `<span class="sub">${t("aktiv seit")} ${fdate(r.aktiv_seit.slice(0, 10))}</span>` : ""}</div>
      ${this._amPrev?.[i] ? `<div class="note" style="white-space:pre-wrap">${esc(this._amPrev[i])}</div>` : ""}</div>`).join("");
    const tpl = AUTO_TEMPLATES.map((x, i) => `<button class="btn flat sm" data-amtpl="${i}">＋ ${t(x.name)}</button>`).join("");
    return `<div class="grp"><div class="gh"><div class="grow"><b>✉️ ${t("Automatische Nachrichten")}${beta("auto_nachrichten")}</b>
        <span class="sub">${t("Nachrichten an Gäste nach Auslösern – ergänzt die Automatik von Smoobu. Gesendet wird direkt über Smoobu, je Regel und Buchung höchstens einmal, nur ab Aktivierung (nichts rückwirkend). Steht derselbe Text schon im Verlauf, wird nicht doppelt gesendet.")}</span></div>
        ${this.sw("auto_nachrichten_an", "Automatische Nachrichten")}</div>
      <div class="gb">${rows || `<div class="sub">${t("Noch keine Regeln – Vorlage wählen:")}</div>`}
        <div class="row" style="gap:8px;flex-wrap:wrap">${tpl}<button class="btn flat sm" data-amadd>＋ ${t("Leere Regel")}</button></div>
        ${this.fld("Andere Sprachen per KI übersetzen", this.sw("auto_nachrichten_ki", "Andere Sprachen per KI übersetzen") + beta("auto_nachrichten"), "Optional, Standard aus. Für Gäste, die weder Deutsch noch Englisch sprechen, übersetzt die KI die Vorlage in ihre Sprache (Platzhalter bleiben, keine Gastdaten). Einmal je Sprache und Vorlage, danach gespeichert; je Übersetzung etwa 300–800 Tokens (unter 1 Cent bis wenige Cent je nach Modell). Ohne Schalter: englischer Text, sonst deutscher.", "auto_nachrichten_ki")}
        <div class="sub">${t("Platzhalter")}: ${AUTO_PLACEHOLDERS.map((p) => `<code>{${p}}</code>`).join(" ")}</div>${this.err("auto_nachrichten")}</div></div>`;
  }
  // v1.18.0b6: Datenschutz-Stufe, Einzelschalter (nur bei „Individuell“), eigene Namen, Vorschau
  privacyGroup() {
    const d = this._draft;
    const lvl = d.ai_privacy || "standard";
    const levels = PRIVACY_LEVELS.map(([k, l]) => `<button class="chip" data-privacy="${k}" aria-pressed="${lvl === k}">${esc(t(l))}</button>`).join("");
    const desc = (PRIVACY_LEVELS.find((x) => x[0] === lvl) || PRIVACY_LEVELS[0])[2];
    const flags = lvl !== "individuell" ? "" : PRIVACY_FLAGS.map(([k, l, loss, hint]) =>
      this.fld(l, this.sw(k, l), `${t("Einbuße")} ${t(loss)}: ${hint}`, k)).join("")
      + this.fld("Nachrichten aus dem Verlauf", this.numIn("ai_history", 0, 6, 1), "0–6. Weniger = Rückbezüge („wie besprochen“) gehen verloren.", "ai_history");
    const names = `<input type="text" data-names="ai_host_names" value="${esc((d.ai_host_names || []).join(", "))}">`;
    const changed = this.dirty && Object.keys(this.changes()).some((k) => k.startsWith("ai_"));
    return `<div class="grp"><div class="gh"><div class="grow"><b>${t("Datenschutz")}</b>
        <span class="sub">${t("Was an die KI geht. Nicht garantiert anonym: Die Gästenachricht ist Freitext, nur bekannte Namen und typische Muster werden ersetzt.")}</span></div></div>
      <div class="gb">${this.fld("Datenschutz-Stufe", `<div class="chips">${levels}</div>`, desc, "ai_privacy")}
        ${flags}
        ${this.fld("Eigene Namen", names, "Kommagetrennt, werden nie ersetzt (z. B. eure Signatur). Standard: Wörter aus dem Kontonamen.", "ai_host_names")}
        ${this.fld("Was geht an die KI?", `<button class="btn flat" data-prompt="letzte">${t("Letzte KI-Anfrage")}</button>
          <button class="btn flat" data-prompt="probe">${t("Probelauf nächste Buchung")}</button>`,
          changed ? "Probelauf nutzt die gespeicherten Einstellungen – erst speichern." : "Zeigt den exakten Text. Der Probelauf ruft die KI nicht auf.")}</div></div>`;
  }
  // v1.19.1: Preisfindung (Aufschläge je Kanal, Booking.com Genius, Last-Minute) – Reiter „Preise & Kanäle“, nur mit Modul Preise
  priceBlocks(meta) {
    const d = this._draft;
    const mk = Object.entries(d.channel_markups || {}).map(([ch, pct]) => `<tr><td>${esc(chn(ch))}</td>
      <td class="n"><span class="inline" style="justify-content:flex-end"><input type="number" data-mk="${esc(ch)}" min="-50" max="300" step="1" value="${esc(pct)}"><span class="unit">%</span></span></td>
      <td><button class="lnk" data-mdel="${esc(ch)}">${t("Entfernen")}</button></td></tr>`).join("");
    return `
      <div class="grp"><div class="gh"><div class="grow"><b>${t("Aufschläge je Kanal")}</b>
        <span class="sub">${t("Wie im Smoobu-Preistool: Kanalpreis = Basispreis + Aufschlag. Grundlage für Preisuntergrenzen und Empfehlungen.")}</span></div></div>
      <div class="gb"><div class="scroll"><table class="prov"><thead><tr><th>${t("Kanal")}</th><th class="n">${t("Aufschlag")}</th><th></th></tr></thead><tbody>${mk}</tbody></table></div>
        <div class="inline">${this.chanSelect("channel_markups", Object.keys(d.channel_markups || {}))}</div>${this.err("channel_markups")}
        ${this.fld("Booking.com Genius-Rabatt", this.numIn("genius_discount", 0, 50, 1, "%"), "Genius-Gäste zahlen weniger als den Kanalpreis.", "genius_discount")}
        ${this.fld("Anteil Genius-Buchungen", this.numIn("genius_share", 0, 100, 1, "%"), "Unbekannt? 100 % lassen – vorsichtige Annahme (siehe Booking.com-Extranet).", "genius_share")}
        ${(() => {
          // v1.18.0: Checkup aus den eigenen Buchungen (Booking.com markiert Genius-Gäste in der Notiz)
          const g = meta.genius_check;
          if (!g || !g.buchungen) return `<div class="sub">${t("Genius-Check: keine Booking.com-Buchungen in den letzten 24 Monaten.")}</div>`;
          const same = Number(d.genius_share) === g.anteil;
          return `<div class="note">${t("Genius-Check")}: <b>${num(g.genius)} ${t("von")} ${num(g.buchungen)}</b> ${t("Booking.com-Buchungen der letzten 24 Monate waren Genius-Gäste")} (${num(g.anteil)} %).
            ${same ? `✓ ${t("passt zur Einstellung")}` : `<button class="btn flat sm" data-genius="${g.anteil}">${t("Gemessenen Anteil übernehmen")} (${num(g.anteil)} %)</button>`}
            <div class="sub">${t("Den Rabatt selbst (10/15/20 %) liefert Booking.com nicht – bitte im Extranet unter Genius nachsehen.")}</div></div>`;
        })()}</div></div>
      <div class="grp"><div class="gh"><div class="grow"><b>${t("Last-Minute")}</b>
        <span class="sub">${t("Standard: kein Rabatt. Nur Lücken zwischen zwei Gästen oder Nächte in schwach gebuchten Monaten bekommen einen Vorschlag – nie unter der Untergrenze.")}</span></div></div><div class="gb">
        ${this.fld("Beobachtungszeit nach Preisänderung", this.numIn("preis_beobachtung_tage", 0, 30, 1, "Tage"), "Nach einer übernommenen Empfehlung gibt es für diese Tage so lange keine neue Empfehlung (Standard 7, 0 = aus) – erst zeigen, wie die Nachfrage reagiert.", "preis_beobachtung_tage")}
        ${this.fld("Last-Minute-Fenster", this.numIn("lastminute_days", 1, 14, 1, "Tage"), "So viele Tage vor Anreise gilt eine freie Nacht als Last-Minute.", "lastminute_days")}
        ${this.fld("Höchster Rabatt", this.numIn("lastminute_max_discount", 0, 30, 1, "%"), "", "lastminute_max_discount")}</div></div>`;
  }
  tabProv(meta) {
    const d = this._draft;
    const fixed = meta.feste_provisionen;
    // v1.18.0: liefert Smoobu zu diesem Kanal eine gültige Provision? (letzte 24 Monate) → dann greift der %-Wert nur als Rückfall
    const src = meta.provision_herkunft || {};
    const srcBadge = (ch) => {
      const x = src[ch];
      if ((d.direct_channels || []).includes(ch)) return `<span class="muted">${t("Direktkanal")}</span>`;
      if (!x) return `<span class="muted">${t("keine Buchungen")}</span>`;
      const tip = `${x.mit_provision} ${t("von")} ${x.buchungen} ${t("Buchungen mit Provision von Smoobu")}${x.prozent_schnitt !== null ? ` · Ø ${num(x.prozent_schnitt, 1)} %` : ""}${x.ungueltig ? ` · ${x.ungueltig} ${t("unplausibel (> 40 %) – ignoriert")}` : ""}`;
      if (x.status === "smoobu") return `<span class="badge good" data-tip="${esc(tip)}" title="${esc(tip)}">✓ ${t("Smoobu liefert")}${x.prozent_schnitt !== null ? ` · Ø ${num(x.prozent_schnitt, 1)} %` : ""}</span>`;
      if (x.status === "teilweise") return `<span class="badge warn" title="${esc(tip)}">◐ ${t("teilweise")} (${x.mit_provision}/${x.buchungen})</span>`;
      return `<span class="badge" title="${esc(tip)}">${t("Wert hier wird genutzt")}</span>`;
    };
    const rows = Object.entries(d.commissions).map(([ch, pct]) => `<tr><td>${esc(chn(ch))}</td>
      <td class="n"><span class="inline" style="justify-content:flex-end"><input type="number" data-comm="${esc(ch)}" min="0" max="50" step="0.1" value="${esc(pct)}"><span class="unit">%</span></span></td>
      <td>${srcBadge(ch)}</td>
      <td>${fixed.includes(ch) ? "" : `<button class="lnk" data-cdel="${esc(ch)}">${t("Entfernen")}</button>`}</td></tr>`).join("");
    // Kanäle mit Buchungen, aber ohne eigene Zeile (laufen über „Alle übrigen Portale“)
    const others = Object.keys(src).filter((ch) => !(ch in d.commissions) && !(d.direct_channels || []).includes(ch));
    const otherNote = others.length ? `<div class="sub" style="margin-top:6px">${t("Weitere Kanäle mit Buchungen")}: ${others.map((ch) => `<button class="lnk" data-cuse="${esc(ch)}" title="${esc(t("In die Tabelle übernehmen"))}">＋ ${esc(chn(ch))}</button> ${srcBadge(ch)}`).join(" · ")}</div>` : "";
    return `<div class="grp"><div class="gh"><div class="grow"><b>${t("Provision je Kanal")}</b>
        <span class="sub">${t("Gilt nur für Buchungen, zu denen Smoobu keine Provision liefert.")}</span></div></div>
      <div class="gb"><div class="scroll"><table class="prov"><thead><tr><th>${t("Kanal")}</th><th class="n">${t("Provision")}</th><th>${t("Provision von Smoobu (24 Monate)")}</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>
        ${otherNote}
        <div class="inline">${this.chanSelect("commissions", Object.keys(d.commissions))}</div>${this.err("commissions")}
        ${this.fld("Alle übrigen Portale", this.numIn("commission_other", 0, 50, 0.1, "%"), "", "commission_other")}</div></div>
      <div class="grp"><div class="gh"><div class="grow"><b>${t("Direktkanäle")}</b><span class="sub">${t("Zählen als Direktvermarktung (Direkt vs. Portale).")}</span></div></div>
        <div class="gb">${this.pick("direct_channels", meta.kanaele, chn, true)}${this.err("direct_channels")}</div></div>
      <div class="grp"><div class="gh"><div class="grow"><b>${t("Zahlung über das Portal")}</b><span class="sub">${t("Buchungen dieser Kanäle zählen nicht als offene Zahlung.")}</span></div></div>
        <div class="gb">${this.pick("payment_excluded_channels", meta.kanaele, chn, true)}${this.err("payment_excluded_channels")}</div></div>
      ${this.extrasBlock()}
      ${d.lexware_enabled ? "" : this.paidMeaningBlock()}
      ${d.module_preise !== false ? this.priceBlocks(meta) : ""}`;
  }
  // v1.21.0b4 (Wunsch Betreiber 02.12.2026): Zusatzoptionen für Direktbuchungen über „＋“ im Kalender.
  // Personen und Endreinigung kommen weiter aus Smoobu (Buchungstool); hier nur, was Smoobu nicht kennt (z. B. Hund).
  // Hund: pauschal je Hund oder je Hund und Nacht, mit Höchstzahl (0 = unbegrenzt) – Wunsch Betreiber.
  extrasBlock() {
    const list = this._draft.direct_extras || [];
    const modes = [["pauschal", "pauschal"], ["nacht", "je Nacht"], ["hund", "je Hund"], ["hund_nacht", "je Hund und Nacht"]];
    const rows = list.map((e, i) => `<tr>
      <td><input type="text" data-ex="${i}:name" maxlength="60" value="${esc(e.name || "")}" placeholder="${esc(t("z. B. Sonderreinigung Hund"))}" style="width:100%;min-width:200px;box-sizing:border-box"></td>
      <td class="n"><span class="inline" style="justify-content:flex-end"><input type="number" data-ex="${i}:betrag" min="0" max="10000" step="0.01" value="${esc(e.betrag ?? "")}" style="width:90px"><span class="unit">€</span></span></td>
      <td><select data-ex="${i}:abrechnung">${modes.map(([k, l]) => `<option value="${k}" ${e.abrechnung === k ? "selected" : ""}>${t(l)}</option>`).join("")}</select></td>
      <td class="n">${String(e.abrechnung || "").startsWith("hund") ? `<input type="number" data-ex="${i}:max" min="0" max="20" step="1" value="${esc(e.max ?? 0)}" style="width:64px" title="${esc(t("0 = unbegrenzt"))}">` : ""}</td>
      <td><button class="lnk" data-exdel="${i}">${t("Entfernen")}</button></td></tr>`).join("");
    return `<div class="grp"><div class="gh"><div class="grow"><b>${t("Zusatzoptionen Direktbuchung")}</b>
        <span class="sub">${t("Kommen beim Anlegen einer Direktbuchung über „＋“ zum Smoobu-Preis dazu (Nächte, Personen und Endreinigung rechnet Smoobu). Hunde-Optionen gelten nach der Hundeanzahl, alle anderen werden in der Maske angehakt.")}</span></div></div>
      <div class="gb">${rows ? `<div class="scroll"><table class="prov"><thead><tr><th>${t("Name")}</th><th class="n">${t("Betrag")}</th><th>${t("Abrechnung")}</th><th class="n">${t("Höchstens")}</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>` : `<div class="sub">${t("Keine Zusatzoptionen.")}</div>`}
        <div class="inline"><button class="btn flat sm" data-exadd="hund">＋ ${t("Hund")}</button><button class="btn flat sm" data-exadd="pauschal">＋ ${t("Zusatzoption")}</button></div>${this.err("direct_extras")}</div></div>`;
  }
  // v1.20.0b3: „Bedeutung bezahlt“ ohne Modul Lexware (der Reiter Lexware ist dann ausgeblendet) – nur die Varianten
  // von Hand; mit Lexware steht die Einstellung je Kanalgruppe im Reiter Lexware (dort auch „automatisch“).
  paidMeaningBlock() {
    const d = this._draft;
    const own = { zahlung: LEX_MEANING.zahlung, rechnung: LEX_MEANING.rechnung };
    const cur = (g) => String(d.paid_meaning?.[g] || (g === "direkt" ? "zahlung" : "rechnung")).replace(/^lexware_/, "");
    const sel = (g) => `<select data-lxmean="${g}">${Object.entries(own).map(([k, l]) => `<option value="${k}" ${cur(g) === k ? "selected" : ""}>${esc(t(l))}</option>`).join("")}</select>`;
    return `<div class="grp"><div class="gh"><div class="grow"><b>${t("Bedeutung „bezahlt“")}${beta("bedeutung_bezahlt")}</b><span class="sub">${t("Was der Haken „bezahlt“ je Kanalgruppe bedeutet – beschriftet Buttons und „Wartet auf dich“.")}</span></div></div>
      <div class="gb">${this.fld("Direktbuchungen", sel("direkt"), "", "paid_meaning")}${this.fld("Portal-Buchungen", sel("portal"))}</div></div>`;
  }
  // v1.18.0: variable Kosten (Deckungsbeitrag) und Preisaufschläge aus dem Smoobu-Preistool
  // v1.19.0 (Wunsch Betreiber 20.11.2026): Strom, Wasser und Heizung jeweils konstant (wie bisher, Standard) oder aus
  // Zähler-Entitäten. Gemessen: Verbrauch je Buchung ab Vorheizstart bis Check-out aus der stündlichen HA-Statistik,
  // Leerstand separat (Fixkosten) oder anteilig, Preis fest oder aus einer Entität; Strom zusätzlich mit Netzanteil
  // stündlich aus dem Energie-Dashboard. Gemeinsame Einstellungen (Vorheizen, Leerstand) in einem eigenen Block.
  // Korrektur 21.11.2026 (Wunsch Betreiber): Entitäten per Dropdown mit vorgefilterten Vorschlägen wählen.
  // Grund: eine <datalist> zeigt auf iOS nur drei Treffer über der Tastatur. Das Textfeld bleibt für
  // „Andere Entität…“ und für Werte, die nicht in der Vorschlagsliste stehen (versteckt, wenn ein Vorschlag passt).
  entPick(attr, list, value, placeholder, width = 320) {
    const items = list || [];
    const hit = !value || items.some((e) => e.entity_id === value);
    const opt = (e) => `<option value="${esc(e.entity_id)}" ${e.entity_id === value ? "selected" : ""}>${esc(e.name)}${e.unit ? ` (${esc(e.unit)})` : ""} · ${esc(e.entity_id)}</option>`;
    return `<span class="entpick" style="display:inline-flex;flex-direction:column;gap:6px;max-width:100%">
      <select class="entsel" style="width:${width}px;max-width:100%"><option value="" ${value ? "" : "selected"}>${t(items.length ? "– keine –" : "– keine Vorschläge –")}</option>
        ${(() => { // passende Entitäten (Wohnung/Zweck) zuerst als eigene Gruppe
          const top = items.filter((e) => e.passend), rest = items.filter((e) => !e.passend);
          return top.length ? `<optgroup label="${t("Vorschläge")}">${top.map(opt).join("")}</optgroup><optgroup label="${t("Alle")} (${rest.length})">${rest.map(opt).join("")}</optgroup>`
            : items.map(opt).join("");
        })()}<option value="__x" ${hit ? "" : "selected"}>${t("Andere Entität…")}</option></select>
      <input ${attr} value="${esc(value || "")}" placeholder="${esc(placeholder)}" autocomplete="off" spellcheck="false"
        style="width:${width}px;max-width:100%;${hit ? "display:none" : ""}"></span>`;
  }
  meterInputs(kind, meta) {
    const d = this._draft;
    const key = { strom: "cost_power_entities", wasser: "cost_water_entities", heizung: "cost_heat_entities" }[kind];
    const list = { strom: meta.energie_zaehler, wasser: meta.zaehler_wasser, heizung: meta.zaehler_heizung }[kind];
    const label = { strom: "Stromzähler", wasser: "Wasserzähler", heizung: "Heizungszähler" }[kind];
    const hint = { strom: "Gesamtzähler der Wohnung (Energie, kWh oder Wh) – wie im Energie-Dashboard.",
      wasser: "Volumen (m³ oder L), Frischwasser der Wohnung.", heizung: "Wärmemengenzähler (kWh) oder Gas/Öl (m³, L) der Wohnung." }[kind];
    const apts = meta.wohnungen || [];
    return apts.map((a) => this.fld(`${t(label)}${apts.length > 1 ? ` · ${a.name}` : ""}`,
      this.entPick(`data-ment="${key}|${esc(a.id)}"`, list, d[key]?.[a.id] || "", "sensor.…"),
      apts.length === 1 ? hint : "", key)).join("");
  }
  // v1.19.1b5: Netzanteil – Sensor je Wohnung, Energie-Dashboard, 12 Monatswerte oder ein Jahreswert
  gridShareBlock(meta, months) {
    const d = this._draft;
    const mode = d.cost_grid_share_mode || "energie_dashboard";
    const measured = d.cost_power_source === "zaehler";
    const seg = `<div class="seg" role="group">${[["sensor", "Sensor"], ["energie_dashboard", "Energie-Dashboard"], ["monatswerte", "Monatswerte"], ["jahreswert", "Jahreswert"]]
      .map(([k, l]) => `<button data-msrc="cost_grid_share_mode" data-v="${k}" aria-pressed="${mode === k}">${t(l)}</button>`).join("")}</div>`;
    const hint = {
      sensor: "Netzbezug-Sensor der Wohnung (kWh) ÷ Stromzähler, je Stunde – z. B. ein Sensor, der den Verbrauch der Wohnung zeitgleich nach Autarkie auf Netz und PV aufteilt.",
      energie_dashboard: "Netzbezug ÷ Hausverbrauch je Stunde aus dem Energie-Dashboard (ganzes Haus).",
      monatswerte: "12 feste Werte: Netzbezug ÷ Hausverbrauch je Monat.",
      jahreswert: "Ein fester Wert für alle Monate des Jahres.",
    }[mode];
    const apts = meta.wohnungen || [];
    const needMeter = (mode === "sensor" || mode === "energie_dashboard") && !measured
      ? `<div class="note">${t("Wirkt nur bei Stromkosten „Aus Zähler“ – bei „Konstant“ gelten die Monatswerte.")}</div>` : "";
    const sensors = mode !== "sensor" ? "" : apts.map((a) => this.fld(`${t("Netzbezug-Sensor")}${apts.length > 1 ? ` · ${a.name}` : ""}`,
      this.entPick(`data-ment="cost_grid_share_entities|${esc(a.id)}"`, meta.energie_zaehler, d.cost_grid_share_entities?.[a.id] || "", "sensor.…"),
      apts.length === 1 ? "Energie-Sensor (kWh) mit dem Netzanteil des Verbrauchs dieser Wohnung." : "", "cost_grid_share_entities")).join("");
    const fixed = mode === "jahreswert"
      ? this.fld("Netzanteil im Jahr", this.numIn("cost_grid_share_year", 0, 100, 1, "%"), "", "cost_grid_share_year")
      : this.fld(mode === "monatswerte" ? "Netzanteil je Monat" : "Monatswerte (Rückfall)", `<div class="chips">${months}</div>`,
          mode === "monatswerte" ? "" : "Gelten vor dem ersten Messwert und für künftige Buchungen.", "cost_grid_share");
    return `<div data-neu="netzanteil">${this.fld("Netzanteil", `${seg}${neuBadge("opt-netzanteil")}${beta("netzanteil")}`, hint, "cost_grid_share_mode")}${needMeter}${sensors}${fixed}</div>`;
  }
  srcSeg(key) {
    const d = this._draft;
    return `<div class="seg" role="group">${[["konstant", "Konstant"], ["zaehler", "Aus Zähler (gemessen)"]]
      .map(([k, l]) => `<button data-msrc="${key}" data-v="${k}" aria-pressed="${d[key] === k}">${t(l)}</button>`).join("")}</div>`;
  }
  datalists(meta) {
    const dl = (id, list) => `<datalist id="${id}">${(list || []).map((e) => `<option value="${esc(e.entity_id)}">${esc(e.name)}${e.unit ? ` (${esc(e.unit)})` : ""}</option>`).join("")}</datalist>`;
    return dl("sm-zaehler", meta.energie_zaehler) + dl("sm-zwasser", meta.zaehler_wasser) + dl("sm-zheizung", meta.zaehler_heizung)
      + dl("sm-stempel", meta.energie_zeitstempel) + dl("sm-preise", meta.energie_preise) + dl("sm-epreise", meta.preise_einheit);
  }
  powerBlock(meta) {
    const d = this._draft;
    const on = d.cost_power_source === "zaehler";
    const apts = meta.wohnungen || [];
    const body = !on ? "" : `${this.meterInputs("strom", meta)}
        ${this.fld("Strompreis aus Entität", this.entPick('data-ent="cost_price_entity"', meta.energie_preise, d.cost_price_entity || "", t("optional – sonst Netzstrompreis oben")),
          "Verlauf aus dem Recorder; davor gilt der Netzstrompreis oben. Einheit €/kWh oder ct/kWh.", "cost_price_entity")}
        ${apts.map((a) => this.powerResult(meta, a, apts.length > 1, "strom")).join("")}`;
    return `<div class="grp" data-neu="strom"><div class="gh"><div class="grow"><b>${t("Stromkosten")}${neuBadge("opt-strom")}</b>
        <span class="sub">${on ? t("Je Buchung gemessen: Vorheizstart bis Check-out. Ohne Messwert (vor Zählerstart, künftige Buchungen) gelten die konstanten Werte oben.")
          : t("Konstant: Strom je Nacht × Mischpreis aus den festen Werten oben.")}</span></div></div>
      <div class="gb">${this.fld("Quelle", this.srcSeg("cost_power_source"), "", "cost_power_source")}${body}</div></div>`;
  }
  meterBlock(meta, kind) {
    const d = this._draft;
    const src = kind === "wasser" ? "cost_water_source" : "cost_heat_source";
    const price = kind === "wasser" ? "cost_water_price" : "cost_heat_price";
    const pent = kind === "wasser" ? "cost_water_price_entity" : "cost_heat_price_entity";
    const on = d[src] === "zaehler";
    const apts = meta.wohnungen || [];
    const unit = kind === "wasser" ? "€/m³" : "€/Einheit";
    const body = !on ? "" : `${this.meterInputs(kind, meta)}
        ${this.fld(kind === "wasser" ? "Preis Frisch- + Abwasser" : "Preis je Einheit des Zählers", this.numIn(price, 0, 100, 0.0001, unit),
          kind === "wasser" ? "Summe aus Frisch- und Abwasser je m³ (laut Abrechnung des Versorgers)." : "z. B. €/kWh Wärme, €/m³ Gas oder €/L Heizöl – passend zur Einheit des Zählers.", price)}
        ${this.fld("Preis aus Entität", this.entPick(`data-ent="${pent}"`, meta.preise_einheit, d[pent] || "", t("optional – sonst fester Preis")),
          "Verlauf aus dem Recorder; davor gilt der feste Preis.", pent)}
        ${kind === "heizung" ? this.fld("Zähler misst auch Warmwasser", this.sw("cost_heat_incl_hot_water", "Zähler misst auch Warmwasser"),
          "An: die geschätzten Warmwasserkosten entfallen bei gemessenen Buchungen.", "cost_heat_incl_hot_water") : ""}
        ${apts.map((a) => this.powerResult(meta, a, apts.length > 1, kind)).join("")}`;
    const title = kind === "wasser" ? "Wasserkosten" : "Heizkosten";
    return `<div class="grp" data-neu="${kind}"><div class="gh"><div class="grow"><b>${t(title)}</b>
        <span class="sub">${on ? t("Je Buchung gemessen: Vorheizstart bis Check-out. Ohne Messwert gelten die konstanten Werte oben.")
          : t(kind === "wasser" ? "Konstant: Wasser/Abwasser je Nacht (oben)." : "Konstant: Jahreskosten aus der Abrechnung, nach Gradtagszahlen verteilt (oben).")}</span></div></div>
      <div class="gb">${this.fld("Quelle", this.srcSeg(src), "", src)}${body}</div></div>`;
  }
  // Gemeinsam für alle Zähler: Beginn der Buchung (Vorheizen) und Umgang mit dem Leerstand
  measureBlock(meta) {
    const d = this._draft;
    if (![d.cost_power_source, d.cost_water_source, d.cost_heat_source].includes("zaehler")) return "";
    const apts = meta.wohnungen || [];
    return `<div class="grp"><div class="gh"><div class="grow"><b>${t("Messung (alle Zähler)")}</b>
        <span class="sub">${t("Ab wann eine Buchung zählt und wohin der Verbrauch ohne Gast geht.")}</span></div></div><div class="gb">
      ${apts.map((a) => this.fld(`${t("Vorheizstart")}${apts.length > 1 ? ` · ${a.name}` : ""}`,
        this.entPick(`data-preh="${esc(a.id)}"`, meta.energie_zeitstempel, d.cost_preheat_entities?.[a.id] || "", t("optional")),
        "Zeitstempel-Sensor; nur soweit der Recorder ihn noch kennt (ältere Buchungen: Check-in − Stunden unten).", "cost_preheat_entities")).join("")}
      ${this.fld("Vorheizen vor Check-in", this.numIn("cost_preheat_hours", 0, 24, 0.5, "h"), "Ab hier zählt der Verbrauch zur Buchung, wenn kein Vorheizstart bekannt ist.", "cost_preheat_hours")}
      ${this.fld("Verbrauch im Leerstand", `<div class="seg" role="group">${[["separat", "Separat (Fixkosten)"], ["anteilig", "Anteilig auf Buchungen"]]
        .map(([k, l]) => `<button data-vmode="${k}" aria-pressed="${d.cost_vacancy_mode === k}">${t(l)}</button>`).join("")}</div>`,
        d.cost_vacancy_mode === "anteilig" ? "Leerstand des Monats nach Gästenächten auf die Buchungen verteilt – der DB enthält alle Kosten."
          : "Frostschutz, Kühlschrank, Router ohne Gast: eigene Zeile (Statistik → Deckungsbeitrag), nicht im DB der Buchungen.", "cost_vacancy_mode")}
      ${this.datalists(meta)}</div></div>`;
  }

  // v1.19.0 (Wunsch Betreiber 20.11.2026): Nebenkostenabrechnung hochladen → KI liest die Werte → Vorschlag mit
  // Herleitung, Fundstelle und Prüfung → ausgewählte Werte in den Entwurf übernehmen (gespeichert erst mit „Speichern“).
  billsBlock(meta) {
    const d = this._draft;
    if (this._bills === undefined && !this._billsLoading) {
      this._billsLoading = true;
      this.store.ws("smoobu/nebenkosten/list", { entry_id: this._data.entry_id }, { cache: false })
        .then((r) => { this._bills = r.belege; }).catch(() => { this._bills = []; })
        .finally(() => { this._billsLoading = false; this.render(); });
    }
    const ai = d.ai_enabled && d.ai_entity;
    const aiName = (d.ai_entity && this._hass?.states[d.ai_entity]?.attributes?.friendly_name) || d.ai_entity || "";
    const list = this._bills || [];
    const sel = list.find((b) => b.id === this._billSel) || list.find((b) => b.auswertung) || null;
    const rows = list.map((b) => `<tr class="${sel && b.id === sel.id ? "on" : ""}"><td>${esc(b.name)}</td><td>${fdate(b.zeit)}</td><td>${b.jahr || "–"}</td>
      <td>${b.fehler ? `<span class="badge bad" title="${esc(b.fehler)}">${t("Fehler")}</span>` : b.auswertung ? `<span class="badge good">${t("ausgewertet")}</span>` : "–"}</td>
      <td class="n"><button class="lnk" data-bill-show="${esc(b.id)}">${t("Vorschlag")}</button> · <button class="lnk" data-bill-re="${esc(b.id)}" ${ai ? "" : "disabled"}>${t("Neu auswerten")}</button>
        · <button class="lnk" data-bill-del="${esc(b.id)}">🗑</button></td></tr>`).join("");
    let prop = "";
    const v = sel?.auswertung?.vorschlag;
    if (sel && v) {
      const fmt = (x, unit) => (x === null || x === undefined ? "–" : unit === "" ? String(x) : `${num(Number(x), 2)} ${unit}`);
      prop = `<div class="kl" style="margin-top:12px">${t("Vorschlag aus")} „${esc(sel.name)}“${v.zeitraum ? ` · ${esc(v.zeitraum)}` : ""}${v.naechte ? ` · ${num(v.naechte)} ${t("Gästenächte")} (${t(v.naechte_quelle === "smoobu" ? "aus Smoobu" : "laut Dokument")})` : ""}</div>
        <div class="scroll"><table><thead><tr><th></th><th>${t("Wert")}</th><th class="n">${t("Aktuell")}</th><th class="n">${t("Neu")}</th><th>${t("Herleitung")}</th><th>${t("Fundstelle")}</th><th></th></tr></thead><tbody>
        ${v.werte.map((w) => `<tr><td><input type="checkbox" data-bill-pick="${esc(w.key)}" ${w.status === "ok" && !w.gleich ? "checked" : ""} ${w.gleich ? "disabled" : ""}></td>
          <td>${esc(t(w.label))}</td><td class="n">${fmt(w.alt, w.einheit)}</td><td class="n"><b>${fmt(w.neu, w.einheit)}</b></td>
          <td class="sub">${esc(w.herleitung)}</td><td class="sub">${esc(w.fundstelle || "–")}</td>
          <td>${w.gleich ? `<span class="muted">${t("unverändert")}</span>` : w.status === "ok" ? `<span class="badge good">${t("ok")}</span>` : `<span class="badge warn" title="${esc(w.hinweis)}">${t("prüfen")}</span> <span class="sub">${esc(w.hinweis)}</span>`}</td></tr>`).join("")}
        </tbody></table></div>
        ${v.pruefungen?.length ? `<ul class="sub" style="margin:6px 0 0 18px;padding:0">${v.pruefungen.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>` : ""}
        ${v.hinweise_ki ? `<div class="note" style="border-left-color:var(--sm-warn);white-space:pre-wrap">🤖 ${t("Hinweise der KI")}: ${esc(v.hinweise_ki)}</div>` : ""}
        <div class="row" style="margin-top:8px"><button class="btn" data-bill-apply="${esc(sel.id)}">${t("Ausgewählte übernehmen")}</button>
          <span class="sub">${t("Setzt die Werte im Entwurf – erst „Speichern“ übernimmt sie.")}</span></div>`;
    } else if (sel?.fehler) {
      prop = `<div class="ferr" style="margin-top:8px">${esc(sel.fehler)}</div>`;
    }
    return `<div class="grp" data-neu="nebenkosten"><div class="gh"><div class="grow"><b>${t("Nebenkostenabrechnung auswerten (KI)")}${neuBadge("opt-nebenkosten")}</b>
        <span class="sub">${t("PDF oder Foto hochladen – die KI liest Heizung, Warmwasser, Wasser und Strom; du prüfst und übernimmst.")}</span></div></div>
      <div class="gb">${ai ? `<div class="note">🔒 ${t("Die Datei geht vollständig an")} ${esc(aiName)} ${t("(inkl. Name, Adresse, Zählernummern). Gespeichert wird sie nur lokal in Home Assistant.")}</div>` :
        `<div class="note">${t("KI ist aus oder nicht gewählt (Reiter KI-Assistent) – Upload möglich, Auswertung nicht.")}</div>`}
        <div class="row"><input type="file" accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/*" aria-label="${t("Nebenkostenabrechnung")}" data-bill-file>
          <button class="btn" data-bill-up ${this._billBusy ? "disabled" : ""}>${this._billBusy ? t("KI liest … (bis 2 min)") : t("Hochladen & auswerten")}</button></div>
        ${rows ? `<div class="scroll" style="margin-top:8px"><table><thead><tr><th>${t("Datei")}</th><th>${t("Hochgeladen")}</th><th>${t("Jahr")}</th><th>${t("Status")}</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>` : ""}
        ${prop}</div></div>`;
  }
  async billUpload(file) {
    if (!file) { toast(t("Bitte eine Datei wählen")); return; }
    if (file.size > 15 * 1024 * 1024) { toast(t("Datei größer als 15 MB")); return; }
    this._billBusy = true; this.render();
    try {
      const fd = new FormData();
      fd.append("datei", file, file.name);
      const resp = await this._hass.fetchWithAuth(`/api/smoobu/nebenkosten/${this._data.entry_id}`, { method: "POST", body: fd });
      const r = await resp.json();
      if (!resp.ok) throw new Error(r.message || resp.statusText);
      this._bills = [r, ...(this._bills || []).filter((b) => b.id !== r.id)];
      this._billSel = r.id;
      toast(r.fehler ? `${t("Gespeichert, Auswertung fehlgeschlagen")}: ${r.fehler}` : t("Ausgewertet – bitte Vorschlag prüfen"));
    } catch (e) { toast(`${t("Fehler")}: ${e?.message || e}`); }
    this._billBusy = false; this.render();
  }
  // Messergebnis einer Wohnung (nach dem Speichern berechnet): letzte 13 Monate + Vorschlag für „konstant“
  // Messergebnis einer Wohnung und Art (nach dem Speichern berechnet): letzte 13 Monate + Vorschlag für „konstant“
  powerResult(meta, a, named, kind = "strom") {
    const src = { strom: meta.energie_messung, wasser: meta.messung_wasser, heizung: meta.messung_heizung }[kind] || {};
    const m = src[a.id];
    if (!m) return `<div class="note">${t("Messung erscheint nach dem Speichern.")}</div>`;
    if (!m.monate?.length) return `<div class="note">${t("Keine Stundenwerte für")} ${esc(m.entitaet || "")} ${t("gefunden")}${m.fehler ? ` (${esc(m.fehler)})` : ""}.</div>`;
    const u = m.einheit || "kWh";
    const dg = u === "m³" ? 2 : 1;
    const power = kind === "strom";
    const rows = m.monate.slice().reverse().map((x) => `<tr><td>${esc(D(`${x.monat}-01`).toLocaleDateString(locale(), { month: "short", year: "numeric" }))}${x.vollstaendig ? "" : " *"}</td>
      <td class="n">${num(x.kwh, dg)}</td><td class="n">${num(x.kwh_aufenthalt, dg)}</td><td class="n">${num(x.kwh_leerstand, dg)}</td>
      ${power ? `<td class="n">${x.netzanteil_prozent === null ? "–" : pct(x.netzanteil_prozent, 0)}</td>` : ""}<td class="n">${money(x.kosten, "EUR", 2)}</td>
      <td class="n">${num(x.naechte)}</td><td>${x.leerstand_verteilt ? t("verteilt") : `<span class="muted">${t("Fixkosten")} ${money(x.kosten_leerstand, "EUR", 2)}</span>`}</td></tr>`).join("");
    const avg = m.kwh_je_nacht;
    const d = this._draft;
    const sugg = !avg ? "" : power ? `<button class="lnk" data-pavg="cost_power_kwh|${avg}">${t("als konstanten Wert übernehmen")}</button>`
      : kind === "wasser" && d.cost_water_price ? `<button class="lnk" data-pavg="cost_water_night|${Math.round(avg * d.cost_water_price * 100) / 100}">${t("als Wasser je Nacht übernehmen")} (${money(avg * d.cost_water_price, "EUR", 2)})</button>` : "";
    return `<div class="kl" style="margin-top:10px">${t("Gemessen")}${named ? ` · ${esc(a.name)}` : ""}: ${num(m.buchungen_gemessen)} ${t("Buchungen")}
        ${power ? `· ${t("Netzanteil")} ${m.netzanteil_gemessen ? (m.netzanteil_entitaet ? `${t("aus")} ${esc(m.netzanteil_entitaet)}` : t("stündlich gemessen")) : (m.netzanteil_modus === "jahreswert" ? t("Jahreswert") : t("feste Monatswerte"))} ` : ""}· ${t("Preis")} ${m.preis_entitaet ? esc(m.preis_entitaet) : t("fest")}</div>
      <div class="scroll"><table><thead><tr><th>${t("Monat")}</th><th class="n">${esc(u)}</th><th class="n">${t("Aufenthalte")}</th><th class="n">${t("Leerstand")}</th>
        ${power ? `<th class="n">${t("Netzanteil")}</th>` : ""}<th class="n">${t("Kosten")}</th><th class="n">${t("Nächte")}</th><th>${t("Leerstand")}</th></tr></thead><tbody>${rows}</tbody></table></div>
      <div class="sub">* ${t("Monat unvollständig")}${avg ? ` · Ø ${num(avg, dg)} ${esc(u)} ${t("je Gästenacht inkl. Leerstand (12 Monate)")} ${sugg}` : ""}</div>`;
  }

  tabCost(meta) {
    const d = this._draft;
    const share = d.cost_grid_share || [];
    const months = MONTHS_SHORT.map((m, i) => `<label class="inline" style="gap:4px"><span class="unit" style="width:28px">${esc(t(m))}</span>
      <input type="number" data-share="${i}" min="0" max="100" step="1" value="${esc(share[i] ?? "")}" style="width:64px"><span class="unit">%</span></label>`).join("");
    // Vorschau Heizkosten-Verteilung: Anteil je Monat relativ zum Januar (je Nacht)
    const days = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    const wJan = HEAT_PROMILLE[0] / 31;
    const dist = MONTHS_SHORT.map((m, i) => `${t(m)} ${num((HEAT_PROMILLE[i] / days[i]) / wJan * 100, 0)} %`).join(" · ");
    // v1.19.0b10: Module – Kosten-Teil nur mit Modul Kosten, Aufschläge/Genius/Last-Minute nur mit Modul Preise,
    // Stundenlöhne nur mit Modul Reinigung (Entwurf, damit das Umschalten sofort wirkt)
    const ko = d.module_kosten !== false, rn = d.module_reinigung !== false;
    const costHtml = !ko ? `<div class="note">${t("Modul „Kosten“ ist aus (Reiter Allgemein & Abruf → Module).")}</div>` : `<div class="note">${t("Variable Kosten = Kosten, die nur durch einen Aufenthalt entstehen. Deckungsbeitrag = Erlös − variable Kosten. Fixkosten (Grundsteuer, Versicherung, Internet) gehören nicht hierher.")}</div>
      ${this.billsBlock(meta)}
      <div class="grp"><div class="gh"><div class="grow"><b>${t("Je Aufenthalt")}</b>
        <span class="sub">${t("Reinigung")}: ${num((Number(d.cost_cleaning_minutes) || 0) / 60 * (Number(d.cost_cleaning) || 0), 2)} € ${t("je Aufenthalt (Standard) – Zeit und Stundenlöhne im Reiter „Reinigung & Zugang“.")}</span></div></div><div class="gb">
        ${this.fld("Wäsche", this.numIn("cost_laundry", 0, 1000, 0.5, "€"), "", "cost_laundry")}</div></div>
      <div class="grp"><div class="gh"><div class="grow"><b>${t("Heizung & Warmwasser")}</b>
        <span class="sub">${t("Jahreskosten aus der Nebenkostenabrechnung. Verteilung nach Gradtagszahlen, skaliert auf die Gästenächte des Abrechnungsjahres.")}</span></div></div><div class="gb">
        ${this.fld("Heizkosten im Abrechnungsjahr", this.numIn("cost_heating_year", 0, 100000, 0.01, "€"), "", "cost_heating_year")}
        ${this.fld("Warmwasser im Abrechnungsjahr", this.numIn("cost_hot_water_year", 0, 100000, 0.01, "€"), "Im Sommer deckt die Solarthermie – gleiche Verteilung wie die Heizung.", "cost_hot_water_year")}
        ${this.fld("Abrechnungsjahr", this.numIn("cost_ref_year", 2015, 2100, 1), "", "cost_ref_year")}
        <div class="sub">${t("Kosten je Nacht relativ zum Januar")}: ${esc(dist)}</div></div></div>
      <div class="grp"><div class="gh"><div class="grow"><b>${t("Wasser & Strom je Nacht")}</b>
        <span class="sub">${t("Strompreis je Monat = Netzanteil × Netzpreis + Rest × Wert des PV-Stroms (entgangene Einspeisevergütung).")}</span></div></div><div class="gb">
        ${this.fld("Wasser/Abwasser", this.numIn("cost_water_night", 0, 100, 0.01, "€"), "", "cost_water_night")}
        ${this.fld("Strom", this.numIn("cost_power_kwh", 0, 200, 0.1, "kWh"), "", "cost_power_kwh")}
        ${this.fld("Netzstrompreis", this.numIn("cost_grid_price", 0, 200, 0.01, "ct/kWh"), "", "cost_grid_price")}
        ${this.fld("Wert PV-Strom", this.numIn("cost_pv_value", 0, 200, 0.01, "ct/kWh"), "", "cost_pv_value")}
        ${this.gridShareBlock(meta, months)}</div></div>
      ${this.powerBlock(meta)}${this.meterBlock(meta, "wasser")}${this.meterBlock(meta, "heizung")}${this.measureBlock(meta)}`;
    return costHtml;
  }
  // v1.18.0: Benutzerrollen – nur Admins vergeben Rollen; alle sehen die Übersicht Rolle × Recht
  // v1.19.0 (Wunsch Betreiber 20.11.2026): Rollenkonfigurator – Admins setzen die Rechte je Rolle per Häkchen,
  // legen eigene Rollen an (Name, löschen) und setzen Standardrollen zurück. „Kein Zugriff“ bleibt fest.
  // Abhängigkeiten nur als Warnhinweis (Entscheidung Betreiber: keine Automatik). Entwurf wie alles andere bis „Speichern“.
  roleList(meta) {
    const d = this._draft;
    const m = meta.rollen || { rollen: [], rechte: [] };
    const fixed = m.rollen.filter((r) => r.art === "standard").map((r) => ({ ...r,
      rechte: r.fest ? r.rechte : (d.role_rights?.[r.id] || r.rechte) }));
    const own = Object.entries(d.custom_roles || {}).map(([id, r]) => ({ id, name: r.name, rechte: r.rechte || [], art: "eigen" }));
    return [...fixed, ...own];
  }
  tabRights(meta) {
    const d = this._draft;
    const m = meta.rollen || { rollen: [], rechte: [], abhaengig: {} };
    const roles = this.roleList(meta);
    const rname = (id) => roles.find((r) => r.id === id)?.name || id;
    const has = (r, x) => r.rechte.includes(x) || (x === "belegung_sehen" && r.rechte.includes("gaeste"));
    const edit = meta.admin;
    const head = `<tr><th>${t("Recht")}</th>${roles.map((r) => {
      const changed = r.art === "standard" && !r.fest && r.standard && !same([...r.rechte].sort(), [...r.standard].sort());
      const ctl = !edit ? "" : r.art === "eigen"
        ? `<div><input class="name" data-crname="${esc(r.id)}" value="${esc(r.name)}" maxlength="${m.max_name || 30}" style="width:110px"></div>
           <button class="lnk" data-crdel="${esc(r.id)}" title="${t("Rolle löschen")}">🗑 ${t("Löschen")}</button>`
        : changed ? `<div><button class="lnk" data-rreset="${esc(r.id)}" title="${t("Standardrechte wiederherstellen")}">↺ ${t("Standard")}</button></div>` : "";
      return `<th class="n">${r.art === "eigen" && edit ? "" : esc(t(r.name))}${ctl}${this.err(`custom_roles.${r.id}`)}</th>`;
    }).join("")}</tr>`;
    const rows = m.rechte.map((x) => `<tr><td>${esc(t(x.name))}</td>${roles.map((r) => {
      const implied = x.id === "belegung_sehen" && r.rechte.includes("gaeste");
      if (!edit || r.fest) return `<td class="n">${has(r, x.id) ? "✓" : "–"}</td>`;
      // „Gästedaten sehen“ schließt „Kalender sehen“ ein → Häkchen gesetzt, aber nicht abwählbar
      if (implied) return `<td class="n"><input type="checkbox" checked disabled title="${t("Enthalten in „Gästedaten und Buchungen sehen“")}"></td>`;
      return `<td class="n"><input type="checkbox" data-rr="${esc(r.id)}" data-rv="${esc(x.id)}" ${has(r, x.id) ? "checked" : ""} aria-label="${esc(t(x.name))} – ${esc(t(r.name))}"></td>`;
    }).join("")}</tr>`).join("");
    // Warnhinweise: Recht ohne die Rechte, die es im Dashboard braucht (rechte.DEPENDS)
    const rightName = (id) => t(m.rechte.find((x) => x.id === id)?.name || id);
    const warns = roles.flatMap((r) => Object.entries(m.abhaengig || {}).filter(([k, deps]) => has(r, k) && deps.some((dd) => !has(r, dd)))
      .map(([k, deps]) => `<li><b>${esc(t(r.name))}</b>: „${esc(rightName(k))}“ ${t("ohne")} ${deps.filter((dd) => !has(r, dd)).map((dd) => `„${esc(rightName(dd))}“`).join(` ${t("und")} `)}</li>`));
    const warnHtml = warns.length ? `<div class="note" style="border-left-color:var(--sm-warn)">⚠ ${t("Diese Kombinationen sind erlaubt, im Dashboard aber kaum nutzbar:")}<ul style="margin:6px 0 0 18px;padding:0">${warns.join("")}</ul></div>` : "";
    const opts = (val, withDefault) => `${withDefault ? `<option value="" ${!val ? "selected" : ""}>${t("Standard")} (${esc(t(rname(d.default_role)))})</option>` : ""}
      ${roles.map((r) => `<option value="${r.id}" ${val === r.id ? "selected" : ""}>${esc(t(r.name))}</option>`).join("")}`;
    const own = meta.zugriff ? `<div class="note">${t("Deine Rolle")}: <b>${esc(t(meta.zugriff.rolle_name))}</b>${meta.zugriff.admin ? ` – ${t("Admins dürfen immer alles und vergeben die Rollen.")}` : ""}</div>` : "";
    const users = edit ? meta.benutzer.map((u) => u.admin
      ? this.fld(u.name, `<span class="badge good">${t("Admin")}</span>`, t("HA-Admin: immer alle Rechte"))
      : this.fld(u.name, `<select data-role="${esc(u.id)}">${opts(d.user_roles?.[u.id] || "", true)}</select>`, "", `user_roles`)).join("") : "";
    const nOwn = Object.keys(d.custom_roles || {}).length;
    const add = edit ? `<div class="row" style="margin-top:8px"><button class="btn flat" data-cradd ${nOwn >= (m.max_eigene || 10) ? "disabled" : ""}>＋ ${t("Eigene Rolle")}</button>
      <span class="sub">${t("Standardrollen lassen sich anpassen, aber nicht löschen. „Kein Zugriff“ ist fest.")}</span></div>` : "";
    return `${own}
      ${edit ? `<div class="grp"><div class="gh"><div class="grow"><b>${t("Rollen der Benutzer")}</b>
        <span class="sub">${t("Gilt für die Smoobu-Seiten und -Aktionen. Normale HA-Entitäten kann HA nicht je Benutzer sperren.")}</span></div></div>
        <div class="gb">${users}${this.fld("Standardrolle", `<select data-sel="default_role">${opts(d.default_role, false)}</select>`, "Für Benutzer ohne eigene Rolle (bisheriges Verhalten: Betrieb).", "default_role")}</div></div>` : ""}
      ${/* v1.20.0b5 (Wunsch Betreiber 28.11.2026): Zugangs-Anleitung hier statt unter „Reinigung & Zugang“ – Benutzer anlegen,
         Rolle vergeben, Zugang schicken an einer Stelle. Eigener Block mit meta.reinigungskraefte (nicht der Admin-Benutzerliste),
         damit auch Verwalter (Recht „Einstellungen“) Anleitungen erstellen können. */ ""}
      ${d.module_reinigung !== false ? this.guideBlock(meta) : ""}
      <div class="grp" data-neu="rollen"><div class="gh"><div class="grow"><b>${t("Was darf welche Rolle?")}${neuBadge("opt-rollen")}</b>
        ${edit ? `<span class="sub">${t("Häkchen setzen und speichern. Gilt sofort für alle Benutzer mit dieser Rolle.")}</span>` : ""}</div></div>
        <div class="gb"><div class="scroll"><table class="prov rr">${head}${rows}</table></div>${this.err("role_rights")}${this.err("custom_roles")}${warnHtml}${add}</div></div>
      ${this.focusBlock(meta, roles)}`;
  }
  // v1.19.0b7 (Wunsch Betreiber 21.11.2026): Fokus-Modus je Rolle – Benutzer der Rolle sehen in HA nur Smoobu
  // (ohne Seitenleiste und Menüs, andere Seiten leiten auf die Startseite um). Nur Admins ändern.
  focusBlock(meta, roles) {
    const d = this._draft;
    const f = d.focus_roles || {};
    const fm = meta.fokus || { dashboard: "/lovelace", seiten: [] };
    const edit = meta.admin;
    const pageName = { smoobu: "Übersicht", "smoobu-kalender": "Kalender", "smoobu-reinigung": "Reinigung", "smoobu-buchungen": "Buchungen",
      "smoobu-nachrichten": "Nachrichten", "smoobu-assistent": "Assistent", "smoobu-finanzen": "Finanzen", "smoobu-statistik": "Statistik",
      "smoobu-einstellungen": "Einstellungen" };
    const rows = roles.filter((r) => r.id !== "kein").map((r) => {
      const on = r.id in f;
      const val = f[r.id] || "";
      const known = !val || fm.seiten.some((p) => `${fm.dashboard}/${p}` === val);
      const sel = `<select data-fstart="${esc(r.id)}" ${!edit || !on ? "disabled" : ""}>
          <option value="" ${val ? "" : "selected"}>${t("Automatisch")}</option>
          ${fm.seiten.map((p) => `<option value="${esc(`${fm.dashboard}/${p}`)}" ${val === `${fm.dashboard}/${p}` ? "selected" : ""}>${esc(t(pageName[p] || p))}</option>`).join("")}
          ${known ? "" : `<option value="${esc(val)}" selected>${esc(val)}</option>`}</select>`;
      return this.fld(t(r.name), `<label style="display:inline-flex;align-items:center;gap:6px"><input type="checkbox" data-focus="${esc(r.id)}" ${on ? "checked" : ""} ${edit ? "" : "disabled"}>
        <span>${t("Nur Smoobu")}</span></label> <span class="unit">${t("Startseite")}</span> ${sel}`, "", "focus_roles");
    }).join("");
    return `<div class="grp" data-neu="fokus"><div class="gh"><div class="grow"><b>${t("Fokus-Modus")}${neuBadge("opt-fokus")}</b>
        <span class="sub">${t("Benutzer dieser Rollen sehen in Home Assistant nur Smoobu: keine Seitenleiste, keine Menüs, andere Seiten leiten auf die Startseite um. Eingestellt hier – kein Eingriff am Handy nötig. Admins sind nie betroffen.")}</span></div></div>
      <div class="gb">${rows}${this.err("focus_roles")}
        <div class="note">${t("Sperrt die Oberfläche, nicht die HA-API: Home Assistant kennt keine Rechte je Benutzer und Gerät. Die Smoobu-Daten prüft weiterhin der Server. Automatisch = Seite Reinigung für reine Reinigungsrollen, sonst die Übersicht.")}
          ${t("Dashboard")}: <code>${esc(fm.dashboard)}</code></div></div></div>`;
  }
  // v1.18.0 (Wunsch Betreiber 20.11.2026): Saisons frei definieren (Name + Startmonat, 2–6) und automatische
  // Erkennung aus der Vergangenheit (Backend seasons.detect: RevPAR-Profil je Monat, beste Aufteilung in 2/3/4 Saisons).
  // „Übernehmen“ setzt nur den Entwurf – gespeichert wird wie alles andere mit „Speichern“.
  seasonBlock(meta) {
    const d = this._draft;
    const list = (d.saisons || []).slice().sort((a, b) => a.start - b.start);
    d.saisons = list;
    const opts = (v) => MONTHS_SHORT.map((m, i) => `<option value="${i + 1}" ${Number(v) === i + 1 ? "selected" : ""}>${t(m)}</option>`).join("");
    const span = (l, i) => { const a = l[i].start - 1, n = ((l[(i + 1) % l.length].start - l[i].start + 12) % 12) || 12;
      return `${t(MONTHS_SHORT[a])}–${t(MONTHS_SHORT[(a + n - 1) % 12])} · ${n} ${t(n === 1 ? "Monat" : "Monate")}`; };
    // 12-Monats-Leiste: jede Saison eine Farbstufe, Name im ersten Monat
    const bar = (l, shade = (i) => SEASON_SHADES[i % SEASON_SHADES.length]) => `<div class="sbar">${MONTHS_SHORT.map((m, m0) => {
      const i = seasonIdx(l, m0);
      const first = Number(l[i].start) === m0 + 1;
      const pc = shade(i);
      return `<div style="background:color-mix(in srgb, var(--sm-accent) ${pc}%, var(--sm-surf));${heatInk(pc / 100)}"
        title="${esc(`${t(m)}: ${l[i].name}`)}"><span>${t(m)}</span>${first ? `<b>${esc(l[i].name)}</b>` : ""}</div>`;
    }).join("")}</div>`;
    const rows = list.map((x, i) => `<div class="srow"><input type="text" data-sn="${i}" maxlength="30" value="${esc(x.name)}" placeholder="${t("Name")}">
        <label class="sub">${t("ab")} <select data-ss="${i}">${opts(x.start)}</select></label><span class="sub">${span(list, i)}</span>
        ${list.length > 2 ? `<button class="lnk" data-sdel="${i}">${t("Entfernen")}</button>` : ""}</div>`).join("");
    // Erkennung
    const det = meta.saison_erkennung || {};
    let auto;
    if (!det.vorschlaege?.length) auto = `<div class="hint">${t("Noch keine Erkennung möglich: es braucht mindestens")} ${det.min_jahre || 2} ${t("abgeschlossene Jahre mit Buchungen")}${det.jahre?.length ? ` (${t("vorhanden")}: ${det.jahre.join(", ")})` : ""}.</div>`;
    else {
      const pmax = Math.max(...(det.profil || [1]), 1);
      const prof = det.profil ? `<div class="sprof">${det.profil.map((v, i) => `<div title="${esc(`${t(MONTHS_SHORT[i])}: RevPAR-Index ${v} · ${t("Auslastung")} ${num(det.auslastung[i], 0)} %`)}">
          <i style="height:${(v / pmax) * 78}%"></i><span>${t(MONTHS_SHORT[i])}</span></div>`).join("")}</div>` : "";
      auto = `<div class="hint">${t("Aus den abgeschlossenen Jahren")} ${det.jahre.join(", ")}: ${t("RevPAR je Monat im Verhältnis zum Jahres-Ø (Median über die Jahre). Ähnliche, aneinander grenzende Monate bilden eine Saison.")}</div>
        ${prof}${det.vorschlaege.map((v) => {
          const l = v.saisons.map((x) => ({ name: x.name, start: x.start }));
          const rank = [...v.saisons].sort((a, b) => b.index - a.index).map((x) => x.start);
          const shade = (i) => [82, 50, 28, 14][rank.indexOf(l[i].start)] ?? 30;
          return `<div class="sprop"><div class="gh"><b>${v.anzahl} ${t("Saisons")}</b>${v.anzahl === det.empfohlen ? ` <span class="badge good">${t("Empfohlen")}</span>` : ""}
              <span class="sub">${t("erklärt")} ${v.erklaert} % ${t("der Schwankung")}</span><span class="grow"></span>
              <button class="btn flat sm" data-sapply="${v.anzahl}">${t("Übernehmen")}</button></div>
            ${bar(l, shade)}<div class="sub">${v.saisons.map((x) => `<b>${esc(t(x.name))}</b> ${t(MONTHS_SHORT[x.monate[0] - 1])}–${t(MONTHS_SHORT[x.monate[x.monate.length - 1] - 1])} (${t("Index")} ${x.index}, ${t("Auslastung")} ${num(x.auslastung, 0)} %)`).join(" · ")}</div></div>`;
        }).join("")}`;
    }
    return `<div class="grp" data-neu="saisons"><div class="gh"><div class="grow"><b>${t("Saisons")}${neuBadge("opt-saisons")}</b>
        <span class="sub">${t("Für Statistik und Finanzen: Zeitraum „Saison“ und Gruppierung „Saison“. Jede Saison läuft bis zum Start der nächsten.")}</span></div></div>
      <div class="gb">${bar(list)}${rows}
        <div class="row" style="margin-top:6px;gap:8px">${list.length < 6 ? `<button class="btn flat sm" data-sadd>＋ ${t("Saison")}</button>` : ""}
          <button class="btn flat sm" data-sdef>${t("Standard (Jahreszeiten)")}</button></div>${this.err("saisons")}
        <div class="kl" style="margin-top:14px">${t("Automatische Erkennung")}</div>${auto}</div></div>`;
  }
  // v1.19.0 (Wunsch Betreiber 21.11.2026): Türcodes – Zufallscode je Buchung, Stellenzahl, Gültigkeit, Smoobu-Notiz,
  // Schloss-Adapter je Wohnung (kein Schloss, Matter, Z-Wave JS, ZHA, Zigbee2MQTT, eigenes Skript).
  // v1.21.0b13: Reiter „Gäste“ – Gästemappe und Stammgäste
  tabGuests(meta) {
    return `${this.guestGuideBlock(meta)}${this.guestBlock(meta)}`;
  }
  // v1.21.0b12/b15 (BETA): Gästemappe 2.0 – Schalter, Versand, Gestaltung je Wohnung, Testansicht
  guestGuideBlock(meta) { // v1.21.0b22: eigener Name – „guideBlock“ ist die Zugangs-Anleitung (Benutzer & Rechte)
    const d = this._draft;
    const on = d.guide_enabled;
    const all = d.guide_content || {};
    const SEC = [["aufenthalt", "🗓️ Aufenthalt"], ["anreise", "🧭 Anreise"], ["wetter", "⛅ Wetter"],
      ["anleitungen", "📘 Unterkunft & Anleitungen"], ["hausregeln", "📋 Hausregeln"],
      ["umgebung", "📍 Umgebung"], ["eigene", "✨ Eigene Bereiche"], ["zahlung", "💳 Bezahlen (PayPal)"], ["extras", "🛎️ Extras"], ["wiederkommen", "💚 Wiederkommen"], ["faq", "❓ Häufige Fragen"], ["rueckmeldung", "💬 Kurz an uns (Rückmeldungen)"], ["abreise", "🧳 Abreise"], ["kontakt", "☎️ Kontakt"]];
    const CATS = [["essen", "Essen & Trinken"], ["einkaufen", "Einkaufen"], ["ausflug", "Ausflüge"], ["kinder", "Mit Kindern"], ["hund", "Mit Hund"], ["sonstiges", "Tipps"]];
    const dl = (id, list) => `<datalist id="${id}">${(list || []).map((e) => `<option value="${esc(e.entity_id)}">${esc(e.name)}</option>`).join("")}</datalist>`;
    const apts = meta.wohnungen || [];
    const editor = (w) => {
      const c = all[w.id] || {};
      const k = (path) => `${esc(w.id)}|${path}`;
      const val = (path) => path.split(".").reduce((o, p) => (o == null ? o : o[p]), c);
      const inp = (path, ph = "", type = "text", w2 = "100%") => `<input type="${type}" data-gx="${k(path)}" value="${esc(val(path) ?? "")}" placeholder="${esc(t(ph))}" style="width:${w2}">`;
      const ta = (path, ph = "", rows = 3) => `<textarea data-gx="${k(path)}" rows="${rows}" style="width:100%" placeholder="${esc(t(ph))}">${esc(val(path) || "")}</textarea>`;
      const chk = (path, label) => `<label style="display:inline-flex;gap:6px;align-items:center"><input type="checkbox" data-gx="${k(path)}" ${val(path) ? "checked" : ""}> ${t(label)}</label>`;
      const img = (path) => {
        const v = val(path);
        return `${v ? `<span class="badge good">🖼 ${t("Bild")} ✓</span> <button class="lnk" data-gimgdel="${k(path)}">${t("Entfernen")}</button>` : ""}
          <button class="btn flat" data-gimg="${k(path)}" data-entry="${esc(w.entry_id || this._data?.entry_id || "")}">⬆ ${t(v ? "Ersetzen" : "Bild hochladen")}</button>`;
      };
      const pair = (path, ph) => `${ta(path, ph)}<details><summary class="sub">${t("Englisch (leer = Deutsch)")}</summary>${ta(path + "_en", ph)}</details>`;
      const list = (name, fields, empty) => {
        const rows = (c[name] || []).map((row, i) => `<div class="srow" style="align-items:flex-start;border-top:1px dashed var(--sm-line);padding-top:8px">
            ${fields(i)}<span class="grow"></span>
            <button class="lnk" data-glist="${k(name)}|up|${i}" title="${t("Nach oben")}">↑</button>
            <button class="lnk" data-glist="${k(name)}|del|${i}" title="${t("Entfernen")}">✕</button></div>`).join("");
        return `${rows || `<div class="sub">${t(empty)}</div>`}<div style="margin-top:6px"><button class="btn flat" data-glist="${k(name)}|add|0">＋ ${t("Hinzufügen")}</button></div>`;
      };
      const order = [...(c.bereiche || []).filter((x) => SEC.some(([s]) => s === x)), ...SEC.map(([s]) => s).filter((s) => !(c.bereiche || []).includes(s))];
      const off = new Set(c.aus || []);
      const secRows = order.map((s, i) => `<div class="srow" style="padding:2px 0"><label style="display:inline-flex;gap:6px;align-items:center;min-width:240px">
          <input type="checkbox" data-gsec="${k(s)}|on" ${off.has(s) ? "" : "checked"}> ${t(SEC.find(([x]) => x === s)[1])}</label>
          <button class="lnk" data-gsec="${k(s)}|up" ${i ? "" : "disabled"}>↑</button><button class="lnk" data-gsec="${k(s)}|down" ${i < order.length - 1 ? "" : "disabled"}>↓</button></div>`).join("");
      const sub = (title, body) => `<details class="sprop" style="margin-top:8px"><summary><b>${t(title)}</b></summary><div style="margin-top:8px">${body}</div></details>`;
      return `<div class="sprop"><div class="gh"><b>${esc(w.name)}</b><span class="grow"></span>
          <select data-gphase="${esc(w.id)}"><option value="">${t("Phase: aktuell")}</option><option value="vor">${t("vor Anreise")}</option><option value="waehrend">${t("während des Aufenthalts")}</option><option value="abreise">${t("Abreisetag")}</option></select>
          <a class="btn" data-gpreview="${esc(w.id)}" data-entry="${esc(w.entry_id || this._data?.entry_id || "")}" target="_blank" rel="noopener"
            ${(this._guidePrev || {})[w.id] ? `href="${esc(this._guidePrev[w.id])}"` : ""}>👁 ${t("Testansicht öffnen")}</a></div>
        <div class="sub">${t("Testansicht mit Beispielgast und den gespeicherten Einstellungen – vorher speichern. Buttons haben dort keine Wirkung.")}</div>
        ${sub("Gestaltung", `${this.fld("Akzentfarbe", `<input type="color" data-gx="${k("farbe")}" value="${esc(c.farbe || "#2f6b55")}" style="width:56px;height:36px;padding:2px;border-radius:10px;cursor:pointer">`, "", "guide_content")}
          ${this.fld("Titelbild", img("titelbild"), "Großes Foto oben (JPG/PNG/WebP, max. 6 MB) – auch App-Symbol.", "guide_content")}
          ${this.fld("Begrüßung", pair("willkommen", "z. B. Schön, dass ihr da seid!"), "", "guide_content")}`)}
        ${sub("Bereiche & Reihenfolge", `${secRows}<div class="sub">${t("Je nach Phase rücken passende Bereiche automatisch nach oben (z. B. am Abreisetag die Abreise).")}</div>`)}
        ${sub("Aufenthalt & Anreise", `${this.fld("Adresse", inp("adresse", "Straße, PLZ Ort"), "Für „Route planen“ und Kartenlinks.", "guide_content")}
          ${this.fld("Anreise", pair("anreise", "Parken, Eingang, Schlüssel/Tresor, Check-in"), "", "guide_content")}
          ${this.fld("Fotos zur Anreise", `${(c.anreise_bilder || []).map((b, i) => `<span class="badge">🖼 ${i + 1}</span> <button class="lnk" data-gimgdel="${k("anreise_bilder." + i)}">✕</button>`).join(" ")}
            <button class="btn flat" data-gimg="${k("anreise_bilder.+")}" data-entry="${esc(w.entry_id || this._data?.entry_id || "")}">⬆ ${t("Foto hinzufügen")}</button>`, "Bis zu 8 Fotos (z. B. Parkplatz, Eingang, Schlüsseltresor).", "guide_content")}`)}
        ${sub("Wetter", `${this.fld("Wetter", `<input list="sm-wetter" data-gx="${k("wetter")}" value="${esc(c.wetter || "")}" placeholder="weather.…" style="width:260px">`, "Vorhersage für die Aufenthaltstage.", "guide_content")}`)}
        ${sub("Unterkunft & Anleitungen", list("anleitungen", (i) => `<div style="display:grid;gap:6px;flex:1">${inp(`anleitungen.${i}.titel`, "Titel (z. B. Sauna)")}${ta(`anleitungen.${i}.text`, "Anleitung")}
            <details><summary class="sub">${t("Englisch")}</summary>${inp(`anleitungen.${i}.titel_en`, "Title")}${ta(`anleitungen.${i}.text_en`, "How-to")}</details>${img(`anleitungen.${i}.bild`)}</div>`, "Noch keine Anleitungen."))}
        ${sub("Hausregeln & Abreise", `${this.fld("Hausregeln", pair("hausregeln", "Ruhezeiten, Müll, Rauchen …"), "", "guide_content")}
          ${this.fld("Checkliste Abreise", pair("checkliste", "Eine Zeile je Punkt"), "Erscheint am Abreisetag mit dem Button „Wir sind abgereist“ (setzt die Abreisezeit in Smoobu, Push an die Reinigung).", "guide_content")}
          ${this.fld("Verlängern / später auschecken", `${chk("verlaengerung", "Verlängerung anbieten")} ${chk("spaet_checkout", "Späteren Check-out anbieten")}
            ${inp("spaet_bis", "14:00", "time", "110px")} ${inp("spaet_preis", "Aufpreis €", "number", "110px")}`, "Nur wenn die Wohnung danach frei ist. Der Gast stellt eine Anfrage – du bestätigst selbst.", "guide_content")}`)}
        ${sub("Umgebung", `${this.fld("Allgemeine Tipps", pair("tipps", "z. B. Anfahrt Supermarkt, Bus"), "", "guide_content")}
          ${list("orte", (i) => `${inp(`orte.${i}.name`, "Name", "text", "180px")}
            <select data-gx="${k(`orte.${i}.kategorie`)}">${CATS.map(([v, l]) => `<option value="${v}" ${(c.orte[i].kategorie || "sonstiges") === v ? "selected" : ""}>${t(l)}</option>`).join("")}</select>
            ${inp(`orte.${i}.text`, "Kurzbeschreibung", "text", "220px")}${inp(`orte.${i}.link`, "Link (optional)", "url", "200px")}`, "Noch keine Orte.")}`)}
        ${sub("Eigene Bereiche", list("eigene", (i) => `<div style="display:grid;gap:6px;flex:1"><div class="srow">${inp(`eigene.${i}.symbol`, "✨", "text", "60px")}${inp(`eigene.${i}.titel`, "Titel", "text", "260px")}</div>
            ${ta(`eigene.${i}.text`, "Text")}<details><summary class="sub">${t("Englisch")}</summary>${inp(`eigene.${i}.titel_en`, "Title")}${ta(`eigene.${i}.text_en`, "Text")}</details></div>`, "Keine eigenen Bereiche."))}
        ${sub("Extras (z. B. Wallbox laden)", `<div class="sub">${t("Zusatzleistungen, die der Gast mit einem Kommentar anfragen kann – kommt als interne Smoobu-Nachricht und Push. Preise nur nennen, wenn ihr das wollt.")}</div>
          ${list("extras", (i) => `<div style="display:grid;gap:6px;flex:1"><div class="srow">${inp(`extras.${i}.symbol`, "🔌", "text", "60px")}${inp(`extras.${i}.name`, "Name (z. B. Wallbox laden)", "text", "260px")}${inp(`extras.${i}.name_en`, "English", "text", "200px")}</div>
            ${inp(`extras.${i}.text`, "Hinweis (z. B. Ladezeit angeben)")}${inp(`extras.${i}.text_en`, "Note (English)")}</div>`, "Keine Extras.")}`)}
        ${sub("Bezahlen & Wiederkommen", `${this.fld("PayPal.me-Name", inp("paypal_me", "z. B. HausBeispiel", "text", "220px"), "Bei offenem Betrag einer Direktbuchung erscheint „Mit PayPal bezahlen“ (paypal.me/Name/Betrag).", "guide_content")}
          ${this.fld("Wiederkommen", chk("wiederkommen", "Nächste freie Termine anbieten (ohne Preise, als Anfrage)"), "", "guide_content")}
          ${this.fld("Direktbuchungs-Link", inp("buchungslink", "https://…", "url", "320px"), "Optional – Button „Direkt buchen“.", "guide_content")}`)}
        ${sub("Häufige Fragen", list("faq", (i) => `<div style="display:grid;gap:6px;flex:1">${inp(`faq.${i}.frage`, "Frage (z. B. Ab wann können wir einchecken?)")}${ta(`faq.${i}.antwort`, "Antwort")}
            <details><summary class="sub">${t("Englisch")}</summary>${inp(`faq.${i}.frage_en`, "Question")}${ta(`faq.${i}.antwort_en`, "Answer")}</details></div>`, "Noch keine Fragen."))}
        ${sub("Rückmeldungen (Kurz an uns)", `<div class="sub">${t("Buttons, mit denen der Gast euch mit einem Tipp etwas mitteilt – kommt als Push und als interne Nachricht im Smoobu-Verlauf der Buchung (für den Gast unsichtbar). Leer = Voreinstellung (u. a. „Mir gefällt es hier! 😍“, „Danke für die Gastfreundschaft! 🙏“, „Etwas funktioniert nicht 🔧“).")}</div>
          ${list("rueckmeldungen", (i) => `${inp(`rueckmeldungen.${i}.symbol`, "😍", "text", "60px")}${inp(`rueckmeldungen.${i}.text`, "Text", "text", "260px")}${inp(`rueckmeldungen.${i}.text_en`, "English", "text", "220px")}
            <select data-gx="${k(`rueckmeldungen.${i}.art`)}">${[["positiv", "positiv"], ["neutral", "neutral"], ["negativ", "kritisch (dringender Push)"]].map(([v, l]) => `<option value="${v}" ${(c.rueckmeldungen[i].art || "neutral") === v ? "selected" : ""}>${t(l)}</option>`).join("")}</select>`, "Voreinstellung aktiv.")}`)}
        ${sub("Kontakt & Notfall", `${this.fld("Ansprechpartner", `${inp("kontakt_name", "Name", "text", "200px")} ${inp("kontakt_telefon", "+49 …", "tel", "200px")}`, "Mit Anruf- und WhatsApp-Button.", "guide_content")}
          ${this.fld("Notfall", pair("notfall", "Notruf 112, Arzt, Apotheke …"), "", "guide_content")}`)}
        ${sub("Bewertung & Social Media", `${this.fld("Bewertungs-Link", inp("link_bewertung", "https://g.page/r/…/review", "url", "320px"), "Z. B. Google-Bewertung: Google Unternehmensprofil → „Nach Rezensionen fragen“ → Link kopieren. Erscheint ab dem Abreisetag als „Jetzt bewerten“ und immer unter Kontakt.", "guide_content")}
          ${this.fld("Instagram", inp("link_instagram", "https://instagram.com/…", "url", "320px"), "", "guide_content")}
          ${this.fld("Facebook", inp("link_facebook", "https://facebook.com/…", "url", "320px"), "", "guide_content")}
          ${this.fld("Webseite", inp("link_webseite", "https://…", "url", "320px"), "Alle Links optional, nur https. Erscheinen als Buttons unter Kontakt.", "guide_content")}`)}</div>`;
    };
    return `<div class="grp ${on ? "" : "off"}"><div class="gh"><div class="grow"><b>📖 ${t("Gästemappe")}${betaInline("gaestemappe")}</b>
        <span class="sub">${t("Je Buchung ein eigener Link auf eine moderne Seite: Aufenthalt, Anreise, Wetter, Anleitungen, Umgebung, Abreise. Home Assistant liefert sie ohne Anmeldung aus – dafür muss HA von außen erreichbar sein (Nabu Casa oder eigene Domain). Türcode und WLAN-Passwort stehen dort nicht: per Smoobu-Nachricht senden, z. B. automatisch mit dem Platzhalter {tuercode}.")}</span>
        ${meta.externe_url === false ? `<span class="sub" style="color:var(--sm-bad)">⚠ ${t("Keine externe URL in Home Assistant eingestellt (Einstellungen → System → Netzwerk) – ohne sie kann der Gast die Mappe nicht öffnen.")}</span>` : ""}</div>
        ${this.sw("guide_enabled", "Gästemappe")}</div>
      <div class="gb">${this.fld("Eigene Adresse", `${beta("gaestemappe_domain")} <input type="url" data-txt="guide_base_url" value="${esc(this._draft.guide_base_url || "")}" placeholder="https://gaeste.meine-ferienwohnung.de" style="width:min(100%,360px)">`,
          "Optional: Links zur Gästemappe zeigen diese Adresse statt der Home-Assistant-Adresse. Die Domain muss auf Home Assistant zeigen – Anleitung in der README (Nabu Casa: eigene Domain per CNAME beim Domain-Anbieter, z. B. Hetzner). Leer = externe URL von Home Assistant.", "guide_base_url")}
        ${this.fld("Automatisch senden", this.numIn("guide_send_days", 0, 30, 1, "Tage vor Anreise"), "Per Smoobu-Nachricht an den Gast. Standard 0 = nicht automatisch (dann Platzhalter {{ gaestemappe }} in eigenen Antworten). Einschalten kann das nur ein Admin.", "guide_send_days")}
        ${this.fld("Nachricht", `<textarea data-txt="guide_message" rows="4" style="width:100%">${esc(d.guide_message || "")}</textarea>`, "{vorname} und {link} werden ersetzt.", "guide_message")}
        ${this.fld("Nachricht (EN)", `<textarea data-txt="guide_message_en" rows="4" style="width:100%">${esc(d.guide_message_en || "")}</textarea>`, "Für Gäste, deren Sprache nicht Deutsch ist.", "guide_message_en")}
        ${apts.map(editor).join("")}${dl("sm-wetter", meta.wetter_entitaeten)}</div></div>`;
  }
  guidePatch(apt, fn) {
    const d = this._draft;
    const all = JSON.parse(JSON.stringify(d.guide_content || {}));
    all[apt] = all[apt] || {};
    fn(all[apt]);
    d.guide_content = all;
  }
  async guideUpload(entryId, apt, path) {
    const inp = document.createElement("input");
    inp.type = "file"; inp.accept = "image/jpeg,image/png,image/webp";
    inp.addEventListener("change", async () => {
      const f = inp.files?.[0];
      if (!f) return;
      if (f.size > 6 * 1024 * 1024) { toast(t("Bild größer als 6 MB")); return; }
      try {
        const fd = new FormData(); fd.append("datei", f, f.name);
        const resp = await this._hass.fetchWithAuth(`/api/smoobu/mappe_bild/${entryId}`, { method: "POST", body: fd });
        const r = await resp.json();
        if (!resp.ok) throw new Error(r.message || resp.statusText);
        this.guidePatch(apt, (c) => {
          if (path === "anreise_bilder.+") c.anreise_bilder = [...(c.anreise_bilder || []), r.bild].slice(0, 8);
          else { const ps = path.split("."); let o = c; ps.slice(0, -1).forEach((p) => { o = o[p] = o[p] ?? {}; }); o[ps[ps.length - 1]] = r.bild; }
        });
        toast(t("Bild hochgeladen – bitte speichern")); this.render();
      } catch (e) { toast(`${t("Fehler")}: ${e?.message || e}`); }
    });
    inp.click();
  }
  // v1.21.0b11 (BETA): Stammgast-Wunschtemperatur – Thermostat je Wohnung und Vorlauf
  guestBlock(meta) {
    const d = this._draft;
    const m = d.guest_climate || {};
    const rows = (meta.wohnungen || []).map((w) => this.fld(`${t("Thermostat")}${(meta.wohnungen || []).length > 1 ? ` · ${w.name}` : ""}`,
      this.entPick(`data-gclim="${esc(w.id)}"`, meta.thermostate, m[w.id] || "", "climate.…", 240), "", "guest_climate")).join("");
    return `<div class="grp"><div class="gh"><div class="grow"><b>⭐ ${t("Stammgäste")}${betaInline("stammgast_vorlieben")}</b>
        <span class="sub">${t("Mit Einwilligung des Gastes (Buchungsdetails) merkt sich das Haus Vorlieben und die Wunschtemperatur und stellt sie beim nächsten Aufenthalt bereit. Nur lokal gespeichert, nach 3 Jahren ohne Aufenthalt gelöscht.")}</span></div></div>
      <div class="gb">${rows}${this.fld("Vorheizen", this.numIn("guest_preheat_h", 0, 24, 0.5, "h vor Check-in"), "Wunschtemperatur so viele Stunden vor der Anreise einstellen.", "guest_preheat_h")}</div></div>
      <div class="grp"><div class="gh"><div class="grow"><b>📮 ${t("Anschrift")}${betaInline("adresssuche")}</b>
        <span class="sub">${t("PLZ und Ort werden beim Tippen vervollständigt (eingebaute Liste für Deutschland, Österreich, Schweiz – ohne Internet).")} ${t("Daten")}: <a href="https://www.geonames.org/" target="_blank" rel="noopener">GeoNames</a> (CC BY 4.0)</span></div></div>
      <div class="gb">${this.fld("Online-Adresssuche", this.sw("address_lookup_online", "Online-Adresssuche"),
        "Schlägt zusätzlich Straßen vor (© OpenStreetMap-Mitwirkende, über den Dienst Photon von komoot). Dafür gehen die getippten Adressteile – ohne Namen – von Home Assistant an photon.komoot.io.", "address_lookup_online")}</div></div>`;
  }
  doorBlock(meta) {
    const d = this._draft;
    const on = d.door_code_enabled;
    const types = [["kein", "Kein Schloss (nur Code)"], ["matter", "Matter"], ["zwave_js", "Z-Wave JS"], ["zha", "ZHA (Zigbee)"],
      ["z2m", "Zigbee2MQTT"], ["skript", "Eigenes Skript"]];
    const locks = d.door_locks || {};
    const rows = (meta.wohnungen || []).map((w) => {
      const l = locks[w.id] || { typ: "kein" };
      const ent = l.typ === "kein" ? "" : `${l.typ === "z2m"
          ? `<input data-lock="${esc(w.id)}|entitaet" value="${esc(l.entitaet || "")}" placeholder="${t("Gerätename in Zigbee2MQTT")}" style="width:240px">`
          : this.entPick(`data-lock="${esc(w.id)}|entitaet"`, l.typ === "skript" ? meta.skripte : meta.schloesser, l.entitaet || "", l.typ === "skript" ? "script.…" : "lock.…", 240)}
        <span class="unit">${t("Code-Platz")}</span><input type="number" data-lock="${esc(w.id)}|slot_von" min="1" max="250" value="${esc(l.slot_von ?? 10)}" style="width:64px">
        <span class="unit">–</span><input type="number" data-lock="${esc(w.id)}|slot_bis" min="1" max="250" value="${esc(l.slot_bis ?? 19)}" style="width:64px">`;
      // v1.19.0b2: Code-Modus je Wohnung – Zufall je Buchung oder statischer Code (z. B. Schlüsseltresor)
      const multi = (meta.wohnungen || []).length > 1;
      const stat = l.modus === "statisch";
      const mode = this.fld(`${t("Code")}${multi ? ` · ${w.name}` : ""}`,
        `<select data-lock="${esc(w.id)}|modus"><option value="zufall" ${stat ? "" : "selected"}>${t("Zufall je Buchung")}</option>
          <option value="statisch" ${stat ? "selected" : ""}>${t("Statisch (z. B. Schlüsseltresor)")}</option></select>
        ${stat ? `<input type="text" data-lock="${esc(w.id)}|code" value="${esc(l.code || "")}" maxlength="12" autocomplete="off"
          spellcheck="false" placeholder="${t("Tresorcode")}" style="width:140px;font-family:monospace">
          <span class="unit">${t("gültig ab")}</span><input type="date" data-lock="${esc(w.id)}|ab" value="${esc(l.ab || "")}" style="width:150px">
          <span class="unit">${t("bis")}</span><input type="date" data-lock="${esc(w.id)}|bis" value="${esc(l.bis || "")}" style="width:150px">${beta("tuercode_gueltig")}` : ""}`,
        stat ? "4–12 Ziffern/Buchstaben. Gilt ganze Tage ab 00:00, leer = unbegrenzt. Jede Buchung bekommt den Code, der an ihrem Anreisetag gilt; ändern hier tauscht ihn bei allen noch kommenden Buchungen (Notiz, Schloss)." : "", "door_locks")
        // v1.20.0 (Wunsch Betreiber 27.11.2026): nächster statischer Code mit eigenem Zeitraum – rückt am Starttag nach
        + (stat ? this.fld(`${t("Nächster Code")}${multi ? ` · ${w.name}` : ""}`,
          `<input type="text" data-lock="${esc(w.id)}|naechster_code" value="${esc(l.naechster_code || "")}" maxlength="12" autocomplete="off"
            spellcheck="false" placeholder="${t("optional")}" style="width:140px;font-family:monospace">
          <span class="unit">${t("gültig ab")}</span><input type="date" data-lock="${esc(w.id)}|naechster_ab" value="${esc(l.naechster_ab || "")}" style="width:150px">
          <span class="unit">${t("bis")}</span><input type="date" data-lock="${esc(w.id)}|naechster_bis" value="${esc(l.naechster_bis || "")}" style="width:150px">${beta("tuercode_gueltig")}`,
          "Buchungen mit Anreise ab diesem Tag bekommen den nächsten Code. Am Starttag wird er zum aktuellen Code, das Feld ist danach wieder frei.", "door_locks") : "");
      return mode + this.fld(`${t("Schloss")}${multi ? ` · ${w.name}` : ""}`,
        `<select data-lock="${esc(w.id)}|typ">${types.map(([k, lab]) => `<option value="${k}" ${l.typ === k ? "selected" : ""}>${t(lab)}</option>`).join("")}</select>${ent}`,
        l.typ === "skript" ? "Skript bekommt aktion (setzen/loeschen), code, slot, gueltig_von, gueltig_bis, buchung_id, wohnung_id."
          : l.typ === "matter" ? "Ab HA 2026.4 (matter.set_lock_credential); nicht jedes Matter-Schloss unterstützt PINs."
          : l.typ === "kein" ? "Code steht in der Smoobu-Notiz – z. B. für eine Schlüsselbox." : "", "door_locks");
    }).join("");
    const dl = (id, list) => `<datalist id="${id}">${(list || []).map((e) => `<option value="${esc(e.entity_id)}">${esc(e.name)}</option>`).join("")}</datalist>`;
    return `<div class="grp ${on ? "" : "off"}" data-neu="tuercode"><div class="gh"><div class="grow"><b>${t("Türcodes")}${neuBadge("opt-tuercode")}</b>
        <span class="sub">${t("Zufallscode je Buchung (automatisch bei neuer Buchung) oder statischer Code je Wohnung. Antwortvorschläge enthalten nur {{ turcode }} – der Code wird erst beim Senden eingesetzt und geht nie an die KI.")}</span></div>
        ${this.sw("door_code_enabled", "Türcodes")}</div>
      <div class="gb">${this.fld("Stellen", this.numIn("door_code_digits", 4, 10, 1, "Ziffern"), "Keine trivialen Codes (1234, 1111, 1212 …), keine Doppelten bei überschneidender Gültigkeit.", "door_code_digits")}
        ${this.fld("Gültig ab", this.numIn("door_code_before_h", 0, 48, 0.5, "h vor Check-in"), "", "door_code_before_h")}
        ${this.fld("Gültig bis", this.numIn("door_code_after_h", 0, 48, 0.5, "h nach Check-out"), "", "door_code_after_h")}
        ${this.fld("In Smoobu-Notiz schreiben", this.sw("door_code_note", "In Smoobu-Notiz schreiben"), "Eigene Zeile „Türcode: … (gültig …)“; der Rest der Notiz bleibt.", "door_code_note")}
        ${this.fld("Türcode je Reinigungskraft", this.sw("door_code_staff", "Türcode je Reinigungskraft") + betaInline("tuercode_person"), "Fester Code je Person, den ein Admin hier einträgt und selbst weitergibt. Er steht nur während einer Reinigung im Schloss, die ein Admin zugewiesen hat (ab Check-out bis zur nächsten Anreise). Nur bei Schlössern mit Code-Plätzen. Kein Protokoll, wer wann aufgeschlossen hat.", "door_code_staff")}
        ${d.door_code_staff && meta.admin ? (meta.reinigungskraefte || []).map((u) => this.fld(`${t("Türcode")} · ${u.name}`, `<input type="text" inputmode="numeric" data-staffcode="${esc(u.id)}" value="${esc((d.door_code_staff_codes || {})[u.id] || "")}"
          maxlength="10" autocomplete="off" placeholder="${t("4–10 Ziffern")}" style="width:140px;font-family:monospace">`, "", "")).join("") + this.err("door_code_staff_codes") : ""}
        ${Object.values(locks).some((l) => l.modus === "statisch") ? this.fld("Erinnerung statischer Code", this.numIn("door_code_static_remind_days", 0, 90, 1, "Tage vor Ablauf"),
          "Aufgabe und Push, wenn der statische Code bald abläuft und noch kein nächster eingetragen ist (0 = aus). Buchungen ohne gültigen Code melden sich immer.", "door_code_static_remind_days") : ""}
        ${rows}${dl("sm-schloesser", meta.schloesser)}${dl("sm-skripte", meta.skripte)}</div></div>`;
  }
  // v1.19.0b12: Reiter „Reinigung & Zugang“ – Reinigungskosten (Standardzeit, Stundenlöhne), Pushes an die
  // Reinigungskräfte und Türcodes. Reinigungskosten bleiben auch ohne Modul Reinigung sichtbar (Deckungsbeitrag).
  tabCleaning(meta) {
    const d = this._draft;
    const rn = d.module_reinigung !== false;
    const wages = (rn ? meta.reinigungskraefte || [] : []).map((u, i, all) => this.fld(`${t("Stundenlohn / Zeit")} · ${u.name}`,
      `<input type="number" data-wage="${esc(u.id)}" min="0" max="500" step="0.5" value="${esc(d.cleaning_wages?.[u.id] ?? "")}" placeholder="${esc(num(Number(d.cost_cleaning) || 0, 2))}"><span class="unit">€/h</span>
       <input type="number" data-umin="${esc(u.id)}" min="1" max="600" step="5" value="${esc(d.cleaning_minutes_by_user?.[u.id] ?? "")}" placeholder="${esc(num(Number(d.cost_cleaning_minutes) || 0))}" title="${t("Reinigungszeit der Person")}" style="margin-left:8px"><span class="unit">min</span>${beta("reinigungszeit_person")}
       <button class="btn flat sm" data-utimes="${esc(u.id)}" style="margin-left:8px" title="${esc(t("Arbeitszeiten und Abwesenheiten"))}">🕒 ${esc(timesSummary(u.zeiten))}</button>${beta("arbeitszeiten")}`,
      i === all.length - 1 ? "Stundenlohn und Reinigungszeit je Person; leer = Standard. Gilt für Reinigungen, die die Person laut Reinigungsboard erledigt hat oder die ihr zugewiesen sind. Eine je Reinigung gebuchte Dauer hat Vorrang." : "",
      i === all.length - 1 ? "cleaning_wages" : "")).join("");
    const cost = `<div class="grp" data-neu="reinigungslohn"><div class="gh"><div class="grow"><b>${t("Reinigungskosten")}${neuBadge("opt-reinigungslohn")}</b>
        <span class="sub">${t("Kosten je Aufenthalt = Reinigungszeit × Stundenlohn der Person (sonst Standard). Fließt in den Deckungsbeitrag.")}</span></div></div><div class="gb">
        ${this.fld("Reinigungszeit (Standard)", this.numIn("cost_cleaning_minutes", 0, 600, 5, "min"), rn ? "Je Reinigung im Board oder in den Buchungsdetails änderbar." : "", "cost_cleaning_minutes")}
        ${this.fld("Stundenlohn (Standard)", this.numIn("cost_cleaning", 0, 1000, 0.5, "€/h"),
          `${t("Reinigung je Aufenthalt")} = ${num((Number(d.cost_cleaning_minutes) || 0) / 60 * (Number(d.cost_cleaning) || 0), 2)} € · ${t("gilt, wenn für die Person kein eigener Lohn hinterlegt ist")}`, "cost_cleaning")}
        ${wages}</div></div>`;
    const off = rn ? "" : `<div class="note">${t("Modul „Reinigung“ ist aus (Reiter Allgemein & Abruf → Module): kein Reinigungsboard, keine Pushes; Kosten nach Standard.")}</div>`;
    // v1.19.1b3: Datenschutz – Person in erledigten Reinigungen nach N Jahren anonymisieren (Statistik bleibt)
    const keep = rn ? `<div class="grp"><div class="gh"><div class="grow"><b>${t("Datenschutz")}</b>
        <span class="sub">${t("Erledigte Reinigungen speichern, wer gereinigt hat. Nach Ablauf der Frist wird daraus „Unbekannt“; Tag, Wohnung, Dauer und Kosten bleiben für die Statistik.")}</span></div></div><div class="gb">
        ${this.fld("Person aufbewahren", this.numIn("cleaning_keep_years", 1, 30, 1, "Jahre") + beta("person_aufbewahren"), "Standard 10 Jahre (steuerliche Aufbewahrungsfrist).", "cleaning_keep_years")}</div></div>` : "";
    return `${off}${cost}${keep}${rn ? this.cleaningPush(meta) + this.fotoBlock(meta) : ""}${this.doorBlock(meta)}`;
  }
  // v1.22.0b1 (BETA, #5): Foto-Dokumentation – A Auffälligkeiten, B Prüfpunkte je Wohnung, KI optional
  fotoBlock(meta) {
    const d = this._draft, P = d.foto_pruefpunkte || {};
    const apts = meta.wohnungen || [];
    const pts = d.foto_reinigung ? apts.map((w) => {
      const c = P[w.id] || { pflicht: false, punkte: [] };
      const rows = (c.punkte || []).map((p, i) => `<div class="row" style="gap:6px;align-items:center">
          <input data-fpn="${esc(w.id)}|${i}" value="${esc(p.name)}" maxlength="80" style="width:min(100%,260px)" placeholder="${esc(t("z. B. Bad komplett"))}">
          <label title="${esc(t("Aus = Punkt wird nur abgehakt, ohne Foto"))}"><input type="checkbox" data-fpfoto="${esc(w.id)}|${i}" ${p.foto === false ? "" : "checked"}> 📷</label>
          <button class="btn flat sm" data-fpref="${esc(w.id)}|${i}" title="${esc(t("Referenzfoto: so soll es aussehen"))}">${p.bild ? "🖼 ✓" : "🖼 ＋"}</button>
          ${p.bild ? `<button class="lnk" data-fpshow="${esc(p.bild)}">${t("ansehen")}</button><button class="lnk" data-fprefdel="${esc(w.id)}|${i}">${t("Foto entfernen")}</button>` : ""}
          <button class="lnk" data-fpdel="${esc(w.id)}|${i}" title="${t("Entfernen")}">✕</button></div>`).join("");
      return this.fld(`${t("Prüfpunkte")}${apts.length > 1 ? ` · ${w.name}` : ""}`, `<div style="display:grid;gap:6px">${rows || `<div class="sub">${t("Noch keine Prüfpunkte.")}</div>`}
        <div class="row" style="gap:10px"><button class="btn flat sm" data-fpadd="${esc(w.id)}">＋ ${t("Prüfpunkt")}</button>
        <label><input type="checkbox" data-fppfl="${esc(w.id)}" ${c.pflicht ? "checked" : ""}> ${t("Prüfpunkte Pflicht vor „Erledigt“")}</label></div></div>`, "", "foto_pruefpunkte");
    }).join("") : "";
    return `<div class="grp"><div class="gh"><div class="grow"><b>📸 ${t("Foto-Dokumentation")}${beta("fotodoku")}</b>
        <span class="sub">${t("Fotos bleiben nur in Home Assistant. Sehen dürfen sie, wer Reinigungen zuweisen darf, und wer sie gemacht hat.")}</span></div></div><div class="gb">
      ${this.fld("Auffälligkeiten melden", this.sw("foto_auffaelligkeiten", "Auffälligkeiten melden"), "Reinigungskräfte melden Schäden, Verschmutzung, Fehlendes oder Defektes mit Fotos. Verwaltung/Betrieb geben frei: dann interne Notiz an der Buchung in Smoobu und Vermerk beim Gast (erscheint bei künftigen Buchungen).", "foto_auffaelligkeiten")}
      ${this.fld("Reinigung dokumentieren", this.sw("foto_reinigung", "Reinigung dokumentieren"), "Prüfpunkte je Wohnung fotografieren oder abhaken (📷 aus = ohne Foto), optional mit Referenzfoto; je Wohnung wählbar, ob Pflicht vor „Erledigt“.", "foto_reinigung")}
      ${pts}
      ${this.fld("Verbrauchsmaterial leer melden", this.sw("verbrauch_melden", "Verbrauchsmaterial leer melden") + beta("verbrauch"), "Optional, Standard aus. Reinigungskräfte tippen im 📸-Dialog an, was fehlt – daraus wird eine Aufgabe in „Wartet auf dich“ (Reinigung) für alle, die Reinigungen zuweisen dürfen.", "verbrauch_melden")}
      ${d.verbrauch_melden ? this.fld("Materialien", `<textarea data-vlist rows="5" style="width:min(100%,320px)">${esc((d.verbrauch_liste || []).join("\n"))}</textarea>`, "Ein Material je Zeile (höchstens 30).", "verbrauch_liste") : ""}
      ${d.foto_auffaelligkeiten || d.foto_reinigung ? `
      ${this.fld("Aufbewahrung Auffälligkeiten", this.numIn("foto_keep_a_monate", 1, 60, 1, "Monate"), "Nach Abschluss (erledigt/verworfen). Danach werden Fotos und Meldung gelöscht; der Vermerk beim Gast bleibt als Text.", "foto_keep_a_monate")}
      ${this.fld("Aufbewahrung Reinigungsfotos", this.numIn("foto_keep_b_tage", 1, 365, 1, "Tage"), "", "foto_keep_b_tage")}
      ${this.fld("KI wertet Fotos aus", this.sw("foto_ki", "KI wertet Fotos aus") + beta("fotodoku"), "Optional, Standard aus. Auffälligkeiten: kurze Einschätzung zur Freigabe. Reinigung: Vergleich mit dem Referenzfoto, Abweichungen als Aufgabe. Die Fotos gehen dafür an euren KI-Anbieter; je Foto etwa 1.000–1.600 Tokens (je nach Modell unter 0,1 bis etwa 3 Cent).", "foto_ki")}` : ""}
      </div></div>`;
  }
  tabGeneral(meta) {
    const d = this._draft;
    const codes = meta.wohnungen.map((w) => this.fld(w.name, `<input type="text" data-code="${esc(w.id)}" maxlength="4" style="width:90px"
      value="${esc(d.apartment_codes[w.id] || "")}" placeholder="${esc(w.auto)}">`, `${t("Leer = automatisch")} (${w.auto})`, `apartment_codes.${w.id}`)).join("");
    const board = `<div class="grp"><div class="gh"><div class="grow"><b>${t("Aufgaben-Board „Wartet auf dich“")}</b>
        <span class="sub">${t("Welche Kategorien in der Übersicht erscheinen. Erledigt/Später gilt für alle Benutzer.")}</span></div></div>
      <div class="gb">${this.pick("task_categories", TASK_CATS.map(([k]) => k).filter((k) => !TASK_MODULE[k] || d[`module_${TASK_MODULE[k]}`] !== false),
        (k) => t(Object.fromEntries(TASK_CATS)[k] || k))}${this.err("task_categories")}
        ${this.fld("Erinnerung Airbnb", this.sw("airbnb_erinnerung", "Erinnerung Airbnb") + beta("airbnb_erinnerung"), "Optional, Standard aus. Je Aufenthalt über Airbnb ab der Anreise eine Aufgabe unter Rechnungen: „Airbnb-Gebührenrechnung herunterladen“ (Rechnung über die Servicegebühr, z. B. für die Buchhaltung) – mit „Erledigt“ abhaken.", "airbnb_erinnerung")}
        ${this.fld("Erinnerung FeWo-direkt", this.sw("fewo_erinnerung", "Erinnerung FeWo-direkt") + beta("fewo_erinnerung"), "Optional, Standard aus. Je Aufenthalt über FeWo-direkt/Vrbo ab der Anreise zwei Aufgaben unter Rechnungen: „Gebührenrechnung herunterladen“ und „Zahlungsanforderung im Portal prüfen“ – mit „Erledigt“ abhaken.", "fewo_erinnerung")}</div></div>`;
    // v1.19.0b10 (Wunsch Betreiber 21.11.2026): Module abschaltbar – aus = Seiten, Blöcke, Pushes und Aufgaben weg,
    // Hintergrund-Abläufe stoppen, gespeicherte Daten bleiben. KI-Assistent und Türcodes haben eigene Schalter.
    const mods = `<div class="grp" data-neu="module"><div class="gh"><div class="grow"><b>${t("Module")}${neuBadge("opt-module")}</b>
        <span class="sub">${t("Ausgeschaltete Module verschwinden aus Dashboard, Einstellungen und Pushes. Gespeicherte Daten bleiben erhalten.")}</span></div></div>
      <div class="gb">${this.fld("Reinigung", this.sw("module_reinigung", "Reinigung"), "Reinigungsboard, Reinigung in den Buchungsdetails, Reinigungs-Pushes und -Aufgaben, Statistik-Modul. Aus: Reinigungskosten nach Standardlohn.", "module_reinigung")}
        ${this.fld("Kosten", this.sw("module_kosten", "Kosten"), "Variable Kosten, Deckungsbeitrag in Finanzen und Statistik, Zählermessung, Nebenkosten-Upload. Aus: nur Umsatz und Provisionen.", "module_kosten")}
        ${this.fld("Preise", this.sw("module_preise", "Preise"), "Bewertung & Empfehlung, Preis- und Last-Minute-Aufgaben, Aufschläge, Genius und Last-Minute-Einstellungen (Reiter Preise & Kanäle). Preise im Kalender setzen bleibt möglich.", "module_preise")}
        ${/* v1.20.0b3 (Wunsch Betreiber 28.11.2026): Lexware als Modul – gleiche Option wie bisher (lexware_enabled), Standard aus */ ""}
        ${this.fld("Lexware Office", this.sw("lexware_enabled", "Lexware Office"), "Rechnungsentwürfe, Zahlungsstand und Hinweise in „Wartet auf dich“ (ab Tarif XL). An: Reiter „Lexware (Beta)“ erscheint – dort API-Key oder Testmodus eintragen.", "lexware_enabled")}</div></div>`;
    return `${mods}${board}${this.optimizerBlock(meta)}<div class="grp"><div class="gh"><div class="grow"><b>${t("Abruf")}</b></div></div><div class="gb">
        ${this.fld("Webhook (Echtzeit)", this.sw("use_webhook", "Webhook"), "Smoobu meldet Änderungen sofort über Nabu Casa.")}
        ${this.fld("Abfrageintervall", this.numIn("scan_interval", 1, 120, 1, "min"), "Zusätzlicher Abgleich neben dem Webhook.", "scan_interval")}
        ${this.fld("Tage Rückblick", this.numIn("days_back", 0, 365, 1, "Tage"), "", "days_back")}
        ${this.fld("Tage Vorschau", this.numIn("days_ahead", 30, 730, 1, "Tage"), "", "days_ahead")}
        ${this.fld("Details für nächste Buchungen", this.numIn("enrich_count", 0, 20, 1), "Vorname, Kurtaxe usw. für die laufende + n kommende Buchungen je Wohnung.", "enrich_count")}</div></div>
      <div class="grp"><div class="gh"><div class="grow"><b>${t("Standardzeiten")}</b></div></div><div class="gb">
        ${this.fld("Check-in", this.timeIn("default_checkin"), "Wenn die Buchung keine Ankunftszeit hat.", "default_checkin")}
        ${this.fld("Check-out", this.timeIn("default_checkout"), "Wenn die Buchung keine Abreisezeit hat.", "default_checkout")}
        ${this.fld("Wartezeit nach Check-out", this.numIn("checkout_buffer", 0, 240, 5, "min"), "Freigabe = Abreisezeit + Wartezeit (z. B. bis Reinigungsbeginn).", "checkout_buffer")}</div></div>
      <div class="grp"><div class="gh"><div class="grow"><b>${t("Auswertungen")}</b></div></div><div class="gb">
        ${this.fld("Jahre Historie", this.numIn("history_years", 1, 5, 1, "Jahre"), "Wird ignoriert, wenn „Daten abrufen seit“ gesetzt ist.", "history_years")}
        ${this.fld("Daten abrufen seit", `<input type="date" data-txt="history_since" value="${esc(d.history_since || "")}">${d.history_since ? `<button class="lnk" data-clear="history_since">${t("Leeren")}</button>` : ""}`,
          "Leer = „Jahre Historie“ gilt. Mindestens ab 01.01. des Vorjahres.", "history_since")}</div></div>
      ${this.seasonBlock(meta)}
      ${codes ? `<div class="grp"><div class="gh"><div class="grow"><b>${t("Wohnungskürzel")}</b><span class="sub">${t("Höchstens 4 Buchstaben/Ziffern, eindeutig über alle Konten.")}</span></div></div><div class="gb">${codes}</div></div>` : ""}`;
  }
  // v1.22.0b1 (BETA, #29): Auslastungsoptimierer – Gruppen gleichwertiger Unterkünfte, Modus, Vorlauf, Gast-Nachricht
  optimizerBlock(meta) {
    const d = this._draft, apts = meta.wohnungen || [];
    const groups = d.optimizer_groups || [];
    const used = (gi) => new Set(groups.flatMap((g, j) => (j === gi ? [] : g)).map(String));
    const rows = groups.map((g, gi) => `<div class="sprop"><div class="gh"><b>${t("Gruppe")} ${gi + 1}</b>
        <button class="lnk" data-optgdel="${gi}" title="${t("Entfernen")}">✕</button></div>
      <div class="row" style="flex-wrap:wrap;gap:6px 14px">${apts.map((w) => `<label style="${used(gi).has(String(w.id)) ? "opacity:.45" : ""}">
        <input type="checkbox" data-optg="${gi}|${esc(w.id)}" ${g.map(String).includes(String(w.id)) ? "checked" : ""} ${used(gi).has(String(w.id)) ? "disabled" : ""}> ${esc(w.name)}</label>`).join("")}</div>
      ${g.length >= 2 && d.optimizer_goal === "verdichten" ? `<label class="sub">${t("Zuerst füllen")} <select data-optfirst="${gi}">${g.map((id) =>
        `<option value="${esc(id)}" ${String(id) === String(g[0]) ? "selected" : ""}>${esc(apts.find((w) => String(w.id) === String(id))?.name || id)}</option>`).join("")}</select></label>` : ""}
      ${g.length < 2 ? `<div class="sub" style="color:var(--sm-warn)">${t("Mindestens 2 Unterkünfte wählen.")}</div>` : ""}</div>`).join("");
    const MODE = { aus: "Aus", vorschlag: "Vorschläge in „Wartet auf dich“", automatisch: "Automatisch umbuchen (mit Push)" };
    const opt = Object.entries(MODE).map(([k, l]) => `<option value="${k}" ${k === (d.optimizer_mode || "aus") ? "selected" : ""}>${esc(t(l))}</option>`).join("");
    return `<div class="grp"><div class="gh"><div class="grow"><b>🔀 ${t("Auslastungsoptimierer")}${beta("optimierer")}</b>
        <span class="sub">${t("Verteilt Direktbuchungen auf gleichwertige Unterkünfte, damit keine unverkäuflichen Lücken entstehen (z. B. eine einzelne Nacht zwischen zwei Buchungen). Gleicher Zeitraum, gleicher Preis; nur Direktbuchungen – Portalbuchungen lassen sich nicht verschieben. Umbuchen von Hand geht weiter in den Buchungsdetails.")}</span>
        ${apts.length < 2 ? `<div class="sub">${t("Erst ab 2 Unterkünften sinnvoll.")}</div>` : ""}</div></div>
      <div class="gb">${this.fld("Modus", `<select data-sel="optimizer_mode">${opt}</select>`, "Automatisch: täglich und nach neuen Buchungen; jede Umbuchung kommt als Push „Umbuchung“.", "optimizer_mode")}
        ${this.fld("Ziel", `<select data-sel="optimizer_goal">${Object.entries({ luecken: "Lücken vermeiden", verdichten: "Verdichten: ein Zimmer zuerst füllen, die anderen frei halten" })
          .map(([k, l]) => `<option value="${k}" ${k === (d.optimizer_goal || "luecken") ? "selected" : ""}>${esc(t(l))}</option>`).join("")}</select>`,
          "Verdichten hält die übrigen Unterkünfte möglichst lange frei – für lange Aufenthalte, Last-Minute oder Eigennutzung, weniger Heizen und Reinigen. Unverkäufliche Lücken entstehen dabei höchstens bis zur Länge „Lücke als Kompromiss bis“.", "optimizer_goal")}
        ${this.fld("Gleichwertige Unterkünfte", `${rows || `<div class="sub">${t("Noch keine Gruppe.")}</div>`}<button class="btn flat" data-optgadd ${apts.length < 2 ? "disabled" : ""}>＋ ${t("Gruppe")}</button>`,
          "Nur innerhalb einer Gruppe wird umgebucht – nur Unterkünfte mit gleichem Preis, gleicher Größe und Ausstattung zusammenfassen.", "optimizer_groups")}
        ${this.fld("Nicht umbuchen ab", this.numIn("optimizer_lead_days", 1, 90, 1, "Tage vor Anreise"), "Kurz vor der Anreise bleibt alles, wie es ist.", "optimizer_lead_days")}
        ${d.optimizer_goal === "verdichten" ? this.fld("Lücke als Kompromiss bis", this.numIn("optimizer_gap_tolerance", 0, 7, 1, "Nächte"),
          "Beim Verdichten werden kurze Lücken bis zu dieser Länge in Kauf genommen (0 = nie). Längere unverkäufliche Lücken entstehen nie.", "optimizer_gap_tolerance") : ""}
        ${this.fld("Wochentage berücksichtigen", this.sw("optimizer_weekdays", "Wochentage berücksichtigen"),
          "Eine freie Nacht zählt nach eurer Belegung je Wochentag (letzte 12 Monate): eine Lücke am schwach gebuchten Dienstag wiegt weniger als am Samstag.", "optimizer_weekdays")}
        ${this.fld("Lücke unverkäuflich unter", this.numIn("optimizer_min_nights", 2, 14, 1, "Nächten"), "Meist euer Mindestaufenthalt.", "optimizer_min_nights")}
        ${this.fld("Gast benachrichtigen", this.sw("optimizer_notify_guest", "Gast benachrichtigen"), "Smoobu-Nachricht an den Gast nach dem Umbuchen.", "optimizer_notify_guest")}
        ${this.fld("Regeln von der KI prüfen lassen", this.sw("optimizer_ai_review", "Regeln von der KI prüfen lassen") + beta("optimierer_ki"),
          "Optional, Standard aus. Die KI greift nicht ein: Sie prüft die Regeln anhand eurer Belegung (nur Zahlen, keine Gastdaten) und legt Vorschläge in „Wartet auf dich“ – geändert wird nur, was ihr übernehmt.", "optimizer_ai_review")}
        ${d.optimizer_ai_review ? this.fld("Prüfen", `<select data-sel="optimizer_ai_interval">${[["quartal", "alle 3 Monate"], ["monat", "jeden Monat"]].map(([k, l]) =>
          `<option value="${k}" ${k === (d.optimizer_ai_interval || "quartal") ? "selected" : ""}>${esc(t(l))}</option>`).join("")}</select>
          <button class="btn flat" data-optai>${t("Jetzt prüfen")}</button>${planLine(meta?.optimierer_ki, meta?.optimierer_ki?.letzter ? ` · ${t("Letzte Prüfung")}: ${fdate(meta.optimierer_ki.letzter, DT_FMT)}` : "")}`, "Jetzt prüfen: nach dem Speichern verfügbar.", "optimizer_ai_interval") : ""}
        ${d.optimizer_notify_guest ? this.fld("Nachricht", `<textarea data-txt="optimizer_guest_text" rows="4" style="width:100%">${esc(d.optimizer_guest_text || "")}</textarea>`, "{vorname}, {unterkunft} und {anreise} werden ersetzt.", "optimizer_guest_text") : ""}</div></div>`;
  }
  // v1.20.0: Reiter „Umsatzsteuer“ (Entscheidungen Betreiber 27.11.2026, siehe ust.py)
  tabUst(meta) {
    const d = this._draft, U = meta.ust || { bestandteile: [], kostenarten: [] };
    const KIND = { ermaessigt: "ermäßigt", regel: "regulär", frei: "steuerfrei" };
    const opt = (map, cur) => Object.entries(map).map(([k, l]) => `<option value="${esc(k)}" ${k === cur ? "selected" : ""}>${esc(t(l))}</option>`).join("");
    const on = d.ust_mode === "regel";
    const rates = (d.ust_rates || []).map((r, i) => `<div class="srow"><input type="date" data-ustrate="${i}|ab" value="${esc(r.ab)}">
        <span class="unit">${t("ermäßigt")}</span><input type="number" min="0" max="50" step="0.5" data-ustrate="${i}|ermaessigt" value="${esc(r.ermaessigt)}" style="width:70px"><span class="unit">%</span>
        <span class="unit">${t("regulär")}</span><input type="number" min="0" max="50" step="0.5" data-ustrate="${i}|regel" value="${esc(r.regel)}" style="width:70px"><span class="unit">%</span>
        <button class="lnk" data-ustratedel="${i}" ${(d.ust_rates || []).length > 1 ? "" : "disabled"}>✕</button></div>`).join("");
    // v1.20.0b2 (Wunsch Betreiber 28.11.2026, es waren hunderte): nur Bestandteile aus Direktbuchungen mit Nächten ab
    // „USt-pflichtig seit“; ältere (alt) ausgeblendet – außer schon zugeordnet oder „ältere zeigen“ angeklickt
    const all = U.bestandteile || [];
    const mapped = (b) => !!(d.ust_map || {})[b.name];
    const showOld = !!this._state.ustAlt;
    const hiddenOld = all.filter((b) => b.alt && !mapped(b)).length;
    const items = all.filter((b) => !b.alt || mapped(b) || showOld).map((b) => this.fld(b.name, `<select data-ustmap="${esc(b.name)}">${opt({ "": `Standard (${KIND[d.ust_default || "ermaessigt"]})`, ...KIND }, (d.ust_map || {})[b.name] || "")}</select>
        <span class="unit">${b.anzahl} ${t(b.anzahl === 1 ? "Buchung" : "Buchungen")}${b.alt ? ` · ${t("nur vor dem Stichtag")}` : ""}</span>`)).join("")
      || `<div class="sub">${t(all.length ? "Keine Preisbestandteile in Direktbuchungen ab dem Stichtag." : "Noch keine Preisbestandteile in den Buchungen.")}</div>`;
    const oldBtn = hiddenOld || showOld ? `<div class="row"><button class="lnk" data-ustold>${showOld ? t("Ältere ausblenden")
      : `${t("Ältere zeigen")} (${hiddenOld})`}</button><span class="sub">${t("Nur Direktbuchungen mit Nächten ab „USt-pflichtig seit“ – Portal-Buchungen nutzen die Zuordnung nicht.")}</span></div>` : "";
    const COST = { strom: "Strom", heizung: "Heizung", warmwasser: "Warmwasser", wasser: "Wasser", reinigung: "Reinigung (Lohn)", waesche: "Wäsche" };
    const costs = (U.kostenarten || Object.keys(COST)).map((k) => this.fld(COST[k] || k, `<select data-ustcost="${esc(k)}">${opt(KIND, (d.ust_costs || {})[k] || "regel")}</select>`)).join("");
    return `<div class="note">🧾 ${t("Optional: Beträge ohne Umsatzsteuer in Finanzen, Statistik und Umsatz-Sensoren. Die Smoobu-Preise bleiben unverändert – die Umsatzsteuer wird bei der Auswertung herausgerechnet.")}
        <div class="sub">${t("Steuerliche Einordnung bitte mit dem Steuerberater klären – die Integration rechnet nur mit diesen Einstellungen.")}</div></div>
      <div class="grp" data-neu="umsatzsteuer"><div class="gh"><div class="grow"><b>${t("Umsatzsteuer")}${beta("umsatzsteuer")}</b></div></div><div class="gb">
        ${this.fld("Besteuerung", `<select data-sel="ust_mode">${opt({ aus: "Aus (wie bisher, alles brutto)", kleinunternehmer: "Kleinunternehmer (keine USt)", regel: "Regelbesteuerung" }, d.ust_mode || "aus")}</select>`, "", "ust_mode")}
        ${on ? this.fld("USt-pflichtig seit", `<input type="date" data-txt="ust_since" value="${esc(d.ust_since || "")}">${d.ust_since ? `<button class="lnk" data-clear="ust_since">${t("Leeren")}</button>` : ""}`,
          "Nächte vor diesem Datum ohne USt (leer = immer). Maßgeblich ist das Datum der Übernachtung.", "ust_since") : ""}
        ${on ? this.fld("Standardansicht", `<select data-sel="ust_view">${opt({ ohne: "ohne USt", brutto: "brutto" }, d.ust_view || "ohne")}</select>`,
          "Gilt für Umsatz-Sensoren und als Voreinstellung in Finanzen/Statistik (dort umschaltbar).", "ust_view") : ""}</div></div>
      ${on ? `<div class="grp"><div class="gh"><div class="grow"><b>${t("Steuerart je Preisbestandteil")}</b><span class="sub">${t("Bestandteile aus deinen Smoobu-Buchungen. Nicht zugeordnet = Standard.")}</span></div></div><div class="gb">
        ${this.fld("Standard", `<select data-sel="ust_default">${opt(KIND, d.ust_default || "ermaessigt")}</select>`, "Beherbergung ist in Deutschland ermäßigt.")}
        ${this.fld("Portal-Buchungen", `<select data-sel="ust_portal">${opt(KIND, d.ust_portal || "ermaessigt")}</select>`, "Portalpreis komplett mit dieser Steuerart (wie die Portal-Rechnung).")}
        ${items}${oldBtn}
        ${this.fld("Nettobetrag aus Lexware", this.sw("ust_lexware", "Nettobetrag aus Lexware"), "Gibt es zur Buchung eine Lexware-Rechnung, gilt deren Nettobetrag (Rechnung und Statistik rechnen gleich).")}</div></div>
      <div class="grp"><div class="gh"><div class="grow"><b>${t("Kosten ohne Vorsteuer")}</b><span class="sub">${t("Kostenwerte gelten als brutto; je Kostenart wird die Vorsteuer herausgerechnet. Provisionen der Portale: Reverse Charge – zählen wie berechnet.")}</span></div></div><div class="gb">${costs}</div></div>
      <div class="grp"><div class="gh"><div class="grow"><b>${t("Steuersätze")}</b><span class="sub">${t("Mit Gültigkeit ab Datum – deutsche Sätze voreingetragen (u. a. 2. Halbjahr 2020).")}</span></div></div><div class="gb">
        ${rates}${this.err("ust_rates")}<div class="row" style="gap:8px"><button class="btn flat" data-ustrateadd>＋ ${t("Zeile")}</button>
        <button class="btn flat" data-ustratereset>${t("Standard wiederherstellen")}</button></div></div></div>` : ""}`;
  }
  // v1.20.0 (BETA): Reiter „Lexware“ – Verbindung, Regelzeilen je Kanalgruppe, Steuer/Datum/Texte, Zahlungen, Bedeutung „bezahlt“
  tabLexware(meta) {
    const d = this._draft, L = meta.lexware || { artikel: [], vorlage: {}, status: {} };
    const arts = L.artikel || [];
    const st = L.status || {};
    const opt = (map, cur) => Object.entries(map).map(([k, l]) => `<option value="${esc(k)}" ${k === (cur ?? "") ? "selected" : ""}>${esc(t(l))}</option>`).join("");
    const rows = (g) => (d.lexware_rules?.[g] || []).map((r, i) => {
      const artSel = `<select data-lxr="${g}|${i}|artikel" style="max-width:260px"><option value="">${t(r.hinweis ? `– ${r.hinweis}: Artikel wählen –` : "– Artikel wählen –")}</option>${arts.map((a) =>
        `<option value="${esc(a.id)}" ${a.id === r.artikel ? "selected" : ""}>${esc(a.name)} · ${money(a.brutto, "EUR", 2)} / ${esc(a.einheit)} · ${a.steuersatz} %</option>`).join("")}
        ${r.artikel && !arts.some((a) => a.id === r.artikel) ? `<option value="${esc(r.artikel)}" selected>${t("(nicht in Lexware gefunden)")}</option>` : ""}</select>`;
      const qty = `<select data-lxr="${g}|${i}|menge">${opt(LEX_QTY, r.menge)}</select>`
        + (["zusatzperson", "zusatzperson_nacht"].includes(r.menge) ? ` ${t("ab Person")} <input type="number" min="1" max="20" data-lxr="${g}|${i}|ab" value="${esc(r.ab ?? 2)}" style="width:56px">` : "")
        + (["hund", "hund_nacht"].includes(r.menge) ? ` ${t("max.")} <input type="number" min="0" max="10" data-lxr="${g}|${i}|max" value="${esc(r.max ?? "")}" style="width:56px">` : "")
        + (r.menge === "fest" ? ` <input type="number" min="0" step="0.5" data-lxr="${g}|${i}|anzahl" value="${esc(r.anzahl ?? 1)}" style="width:64px">` : "");
      const cond = `<select data-lxr="${g}|${i}|bedingung">${opt(LEX_COND, r.bedingung || "")}</select>`
        + (["naechte_max", "naechte_min", "personen_min"].includes(r.bedingung) ? ` <input type="number" min="0" max="365" data-lxr="${g}|${i}|wert" value="${esc(r.wert ?? "")}" style="width:64px">` : "");
      const price = `<select data-lxr="${g}|${i}|preis">${opt({ artikel: "Artikelpreis (fest aus Lexware)", rest: "Rest aus Smoobu-Preis" }, r.preis || "artikel")}</select>`;
      return `<div class="sprop"><div class="gh"><b>${i + 1}.</b>${artSel}
          <button class="lnk" data-lxmove="${g}|${i}|-1" ${i ? "" : "disabled"} title="${t("nach oben")}">↑</button>
          <button class="lnk" data-lxdel="${g}|${i}" title="${t("Entfernen")}">✕</button></div>
        <div class="srow"><span class="unit">${t("Menge")}</span>${qty}<span class="unit">${t("Bedingung")}</span>${cond}<span class="unit">${t("Preis")}</span>${price}</div></div>`;
    }).join("") || `<div class="sub">${t("Noch keine Regelzeilen.")}</div>`;
    // v1.22.0b1 (#27): ohne Zeile „Rest aus Smoobu-Preis“ kann die Rechnung vom Buchungspreis abweichen
    const noRest = (g) => (d.lexware_rules?.[g] || []).length && !(d.lexware_rules[g] || []).some((r) => r.preis === "rest")
      ? `<div class="sub" style="color:var(--sm-warn)">⚠ ${t("Keine Zeile mit „Rest aus Smoobu-Preis“ – die Rechnungssumme kann vom Buchungspreis in Smoobu abweichen (z. B. bei Rabatt, Saison- oder Tagespreis).")}</div>` : "";
    const grp = (g, title, desc) => `<div class="grp"><div class="gh"><div class="grow"><b>${t(title)}</b><span class="sub">${t(desc)}</span></div></div><div class="gb">
        <div class="sub">${t("Preis je Zeile: „Artikelpreis“ nimmt immer den Preis des Lexware-Artikels – egal, was die Buchung in Smoobu kostet. „Rest aus Smoobu-Preis“ nimmt den Buchungspreis aus Smoobu minus alle anderen Zeilen und verteilt ihn auf die Menge. Beispiel: Smoobu 131 € für 2 Nächte, Endreinigung 15 € (Artikelpreis) → Übernachtung 2 × 58 €. So stimmt die Summe immer mit Smoobu, auch bei Rabatt oder Saisonpreis.")}</div>
        ${rows(g)}${noRest(g)}${this.err(`lexware_rules`)}
        <div class="row" style="gap:8px;flex-wrap:wrap"><button class="btn flat" data-lxadd="${g}">＋ ${t("Zeile")}</button>
          <button class="btn flat" data-lxtpl="${g}">${t("Vorlage übernehmen")}</button></div>
        ${this.fld("Zahlungstext", `<textarea data-lxtxt="${g}" rows="2" style="width:min(100%,460px)">${esc(d.lexware_payment_text?.[g] || "")}</textarea>`,
          "Platzhalter: [Fällig] [Portal] [Betrag] [Anzahlung] [n] [Nächte]. Steht auf der Rechnung als Zahlungsbedingung.")}
        ${this.fld("Bedeutung „bezahlt“", `<select data-lxmean="${g}">${opt(LEX_MEANING, d.paid_meaning?.[g])}</select>${beta("bedeutung_bezahlt")}`,
          g === "direkt" ? "Automatisch: Haken und Anzahlung in Smoobu kommen aus Lexware, von Hand gesperrt." : "Automatisch: Haken, sobald die Rechnung in Lexware finalisiert ist.", "paid_meaning")}</div></div>`;
    const conn = st.verbunden === true ? `<span class="badge good">✓ ${t("verbunden")}</span>` : st.verbunden === false ? `<span class="badge bad" title="${esc(st.fehler || "")}">${t("Fehler")}: ${esc(st.fehler || "")}</span>` : "";
    return `<div class="note">🧾 ${t("Lexware Office (Public API, ab Tarif XL): Rechnungsentwürfe per Button in den Buchungsdetails, Zahlungsstand und Hinweise in „Wartet auf dich“.")}${BETA_LEX}
        <div class="sub">${t("Lexware bekommt immer nur einen Entwurf – prüfen und finalisieren in Lexware. Rechnungsdatum = heute, fällig am Anreisetag.")}</div></div>
      <details class="grp" ${arts.length ? "" : "open"}><summary class="gh" style="cursor:pointer"><div class="grow"><b>🧭 ${t("Einrichtung in 5 Schritten")}</b>
        <span class="sub">${t("Einmalig – danach erstellt ein Klick in den Buchungsdetails den Rechnungsentwurf.")}</span></div></summary><div class="gb"><ol style="margin:0;padding-left:20px;display:grid;gap:6px">
        <li>${t("In Lexware den API-Key erzeugen: Erweiterungen → Public API (ab Tarif XL) und unten eintragen. Modul einschalten unter Allgemein & Abruf → Module.")}</li>
        <li>${t("In Lexware die Artikel anlegen (Artikel → Neuer Artikel, Typ Dienstleistung, Preis als Brutto oder Netto, Steuersatz laut Steuerberater):")}
          <ul style="margin:4px 0 0;padding-left:18px">
            <li>${t("Übernachtung – Einheit „Nacht“; Preis egal, wenn die Zeile „Rest aus Smoobu-Preis“ bekommt")}</li>
            <li>${t("Endreinigung – Einheit „Pauschal“ (ggf. Kurz-/Langzeit getrennt)")}</li>
            <li>${t("Optional: Aufpreis Zusatzperson (je Nacht), Kind, Sonderreinigung Hund, Wallbox-Strom (kWh)")}</li>
            <li>${t("Für Portal-Buchungen: eine Pauschale, z. B. „Übernachtung [n] Person(en) über [Portal]“ – Platzhalter [n], [Nächte] und [Portal] im Artikelnamen werden ersetzt")}</li></ul></li>
        <li>${t("„Verbindung testen & Artikel laden“ klicken – die Artikel erscheinen dann in den Auswahllisten.")}</li>
        <li>${t("Positionen zuordnen: „Vorlage übernehmen“ und je Zeile den passenden Artikel wählen. Genau eine Zeile (meist die Übernachtung) auf „Rest aus Smoobu-Preis“.")}</li>
        <li>${t("„Bedeutung bezahlt“ auf eine Option „… laut Lexware (automatisch)“ stellen – dann kommt der Haken in Smoobu aus Lexware und nichts muss mehr von Hand abgehakt werden.")}</li></ol></div></details>
      <div class="grp" data-neu="lexware"><div class="gh"><div class="grow"><b>${t("Verbindung")}${BETA_LEX}</b>
        <span class="sub">${t("Ein- und ausschalten unter Allgemein & Abruf → Module. Ohne API-Key bzw. Testmodus bleibt das Modul inaktiv.")}</span>
        ${conn ? `<div>${conn}</div>` : !d.lexware_api_key_gesetzt && !d.lexware_mock ? `<div><span class="badge warn">${t("API-Key fehlt")}</span></div>` : ""}</div></div>
        <div class="gb">
          ${this.fld("API-Key", `<input type="password" data-txt="lexware_api_key" autocomplete="off" placeholder="${esc(t(d.lexware_api_key_gesetzt ? "gespeichert – leer lassen zum Behalten" : "In Lexware: Erweiterungen → Public API"))}" style="width:min(100%,360px)">
            ${d.lexware_api_key_gesetzt ? `<button class="lnk" data-lxkeydel>${t(d.lexware_api_key_loeschen ? "wird entfernt" : "Entfernen")}</button>` : ""}`, "", "lexware_api_key")}
          ${this.fld("Testmodus", this.sw("lexware_mock", "Testmodus"), "Beispiel-Lexware mit Demo-Artikeln, nichts wird gesendet – zum Ausprobieren ohne XL-Tarif.")}
          ${this.fld("Verbindung", `<button class="btn flat" data-lxtest ${L.aktiv ? "" : "disabled"}>${t("Verbindung testen & Artikel laden")}</button><span class="unit">${arts.length} ${t("Artikel")}</span>`,
            L.aktiv ? "" : "Erst einschalten und speichern.")}
          ${this.fld("Abgleich per Webhook", this.sw("lexware_webhook", "Abgleich per Webhook"), "Sonst nur stündlich. Braucht eine öffentliche HTTPS-Adresse (z. B. Nabu Casa).")}
          ${this.fld("Haken in Smoobu setzen", this.sw("lexware_sync_smoobu", "Haken in Smoobu setzen"), "Gemäß „Bedeutung bezahlt“ (nur Lexware → Smoobu).")}</div></div>
      ${grp("direkt", "Positionen – Direktbuchungen", "Je Zeile ein Lexware-Artikel. Genau eine Zeile bekommt den Rest aus dem Buchungspreis (meist die Übernachtung), damit die Summe zu Smoobu passt.")}
      ${grp("portal", "Positionen – Portal-Buchungen", "Meist eine Pauschale (Rest) – Platzhalter [Portal] und [n] im Artikeltext werden ersetzt.")}
      <div class="grp"><div class="gh"><div class="grow"><b>${t("Rechnung")}</b></div></div><div class="gb">
        ${this.fld("Privatgäste", `<select data-sel="lexware_tax_private">${opt({ gross: "Bruttorechnung (USt enthalten)", net: "Nettorechnung (zzgl. USt)" }, d.lexware_tax_private)}</select>`)}
        ${this.fld("Firmen", `<select data-sel="lexware_tax_company">${opt({ net: "Nettorechnung (zzgl. USt)", gross: "Bruttorechnung (USt enthalten)" }, d.lexware_tax_company)}</select>`,
          "Firma wird in der Vorschau angegeben; der Gast wird Ansprechpartner.")}
        ${this.fld("Rechnungsdatum", `<select data-sel="lexware_invoice_date">${opt({ erstellung: "Erstellungsdatum, fällig am Anreisetag (empfohlen)", anreise: "Anreisedatum (vordatiert – nicht empfohlen)" }, d.lexware_invoice_date)}</select>`,
          "Mit Fälligkeit am Anreisetag zeigt Lexware die Rechnung bis zur Anreise als offen, nicht als überfällig.")}
        ${this.fld("Kontakt suchen über", `<select data-sel="lexware_contact_search">${opt({ name: "Name (bei Firmen: Firmenname)", email: "E-Mail", beide: "Name und E-Mail" }, d.lexware_contact_search)}</select>`,
          "Nur exakte Treffer; bei mehreren wählst du in der Vorschau.")}
        ${this.fld("Land (Standard)", `<input type="text" data-txt="lexware_default_country" value="${esc(d.lexware_default_country || "DE")}" maxlength="2" style="width:56px">`, "Für neue Kontakte ohne Land.", "lexware_default_country")}</div></div>
      <div class="grp"><div class="gh"><div class="grow"><b>${t("Zahlungen")}</b><span class="sub">${t("Hinweise und Pushes nur für Direktbuchungen – bei Portalen kassiert das Portal.")}</span></div></div><div class="gb">
        ${this.fld("Anzahlung", this.numIn("lexware_deposit_pct", 0, 100, 1, "%"), "Gilt, wenn in Smoobu keine Anzahlung angegeben ist.", "lexware_deposit_pct")}
        ${this.fld("Anzahlung fehlt nach", this.numIn("lexware_deposit_days", 1, 60, 1, "Tage"), "Ab Erstellung der Rechnung; dann Hinweis und Push „Storno möglich“. Home Assistant storniert nie selbst.", "lexware_deposit_days")}
        ${this.fld("Entwurf offen nach", this.numIn("lexware_draft_days", 0, 30, 1, "Tage"), "Hinweis, wenn ein Entwurf nicht finalisiert wurde.", "lexware_draft_days")}
        ${this.fld("„Rechnung fehlt“ ab", this.numIn("lexware_missing_days", 0, 365, 1, "Tage vor Anreise"), "Nur Buchungen mit Anreise nach dem Einschalten (keine Altlasten).", "lexware_missing_days")}</div></div>`;
  }
  body(res) {
    if (!res.erlaubt) return `<div class="head"><h2>${esc(t(this._config.title))}</h2></div><div class="empty">${t("Keine Berechtigung für die Smoobu-Einstellungen.")}</div>`;
    const { meta } = res;
    const tab = this._state.tab;
    const errTabs = new Set(Object.keys(this._state.errors).map((k) => SET_FIELD_TAB(k.split(".")[0])));
    // v1.19.0b10: Reiter „Kosten“ nur mit Modul Kosten (v1.19.1: Preise liegen jetzt unter „Preise & Kanäle“)
    const hideCost = this._draft.module_kosten === false;
    const hideLex = !this._draft.lexware_enabled;  // v1.20.0b3: Reiter „Lexware“ nur mit Modul Lexware
    const tabs = SET_TABS.filter(([k]) => (k !== "kosten" || !hideCost) && (k !== "lexware" || !hideLex)).map(([k, l]) => `<button data-tab="${k}" aria-pressed="${tab === k}">${esc(t(l))}${errTabs.has(k) ? `<span class="e"></span>` : ""}</button>`).join("");
    const konten = res.konten.length > 1 ? `<select data-entry>${res.konten.map((k) => `<option value="${esc(k.entry_id)}" ${k.entry_id === res.entry_id ? "selected" : ""}>${esc(k.title)}</option>`).join("")}</select>` : "";
    const content = tab === "assistent" ? this.tabAssist(meta) : tab === "provisionen" ? this.tabProv(meta) : tab === "kosten" && !hideCost ? this.tabCost(meta)
      : tab === "rechte" ? this.tabRights(meta) : tab === "reinigung" ? this.tabCleaning(meta) : tab === "gaeste" ? this.tabGuests(meta) : tab === "lexware" && !hideLex ? this.tabLexware(meta) : tab === "umsatzsteuer" ? this.tabUst(meta)
      : tab === "allgemein" || tab === "kosten" ? this.tabGeneral(meta) : this.tabPush(meta);
    const n = this.dirty ? Object.keys(this.changes()).length : 0;
    const status = this._state.saving ? t("Speichere … die Integration lädt danach neu.")
      : n ? `${n} ${t(n === 1 ? "ungespeicherte Änderung" : "ungespeicherte Änderungen")}` : t("Alles gespeichert.");
    return `<div class="head"><h2>${esc(t(this._config.title))}</h2>${konten}</div><nav class="stabs">${tabs}</nav>${content}
      <div class="foot"><span class="grow ${n ? "dirty" : ""}">${esc(status)}</span>
        <button class="btn flat" data-reset ${!n || this._state.saving ? "disabled" : ""}>${t("Verwerfen")}</button>
        <button class="btn" data-save ${!n || this._state.saving ? "disabled" : ""}>${t("Speichern")}</button></div>`;
  }
  // Nur Fußzeile aktualisieren (bei Texteingaben – ohne die Felder neu zu zeichnen)
  refreshFoot() {
    const n = this.dirty ? Object.keys(this.changes()).length : 0;
    const g = this.$(".foot .grow");
    if (!g) return;
    g.textContent = n ? `${n} ${t(n === 1 ? "ungespeicherte Änderung" : "ungespeicherte Änderungen")}` : t("Alles gespeichert.");
    g.classList.toggle("dirty", !!n);
    this.$$(".foot button").forEach((b) => { b.disabled = !n || this._state.saving; });
  }
  bind(root) {
    showActiveTab(root.querySelector(".stabs"), '[aria-pressed="true"]');
    if (!this._draft) return;
    const d = this._draft;
    const redraw = () => this.render();
    root.querySelectorAll("[data-tab]").forEach((b) => b.addEventListener("click", () => this.setState({ tab: b.dataset.tab })));
    // v1.20.0: Umsatzsteuer-Reiter
    root.querySelector("[data-ustold]")?.addEventListener("click", () => this.setState({ ustAlt: !this._state.ustAlt }));  // v1.20.0b2
    root.querySelectorAll("[data-ustmap]").forEach((el) => el.addEventListener("change", () => {
      const m = { ...(d.ust_map || {}) };
      if (el.value) m[el.dataset.ustmap] = el.value; else delete m[el.dataset.ustmap];
      d.ust_map = m; this.refreshFoot();
    }));
    root.querySelectorAll("[data-ustcost]").forEach((el) => el.addEventListener("change", () => {
      d.ust_costs = { ...(d.ust_costs || {}), [el.dataset.ustcost]: el.value }; this.refreshFoot();
    }));
    root.querySelectorAll("[data-ustrate]").forEach((el) => el.addEventListener("change", () => {
      const [i, k] = el.dataset.ustrate.split("|"); const list = clone(d.ust_rates || []);
      list[Number(i)][k] = k === "ab" ? el.value : Number(el.value); d.ust_rates = list; this.refreshFoot();
    }));
    root.querySelectorAll("[data-ustratedel]").forEach((el) => el.addEventListener("click", () => {
      const list = clone(d.ust_rates || []); list.splice(Number(el.dataset.ustratedel), 1); d.ust_rates = list; redraw();
    }));
    root.querySelector("[data-ustrateadd]")?.addEventListener("click", () => {
      d.ust_rates = [...clone(d.ust_rates || []), { ab: this._data?.today || new Date().toISOString().slice(0, 10), ermaessigt: 7, regel: 19 }]; redraw();
    });
    root.querySelector("[data-ustratereset]")?.addEventListener("click", () => {
      d.ust_rates = clone(this._data?.meta?.ust?.standard_saetze || []); redraw();
    });
    // v1.20.0 (BETA): Lexware-Reiter
    const lxRules = () => { d.lexware_rules = clone(d.lexware_rules || { direkt: [], portal: [] }); return d.lexware_rules; };
    root.querySelectorAll("[data-lxr]").forEach((el) => el.addEventListener("change", () => {
      const [g, i, k] = el.dataset.lxr.split("|"), rules = lxRules(), row = rules[g][Number(i)];
      const v = el.type === "number" ? (el.value === "" ? null : Number(el.value)) : el.value;
      if (v === null || v === "") delete row[k]; else row[k] = v;
      if (k === "preis" && v === "rest") rules[g].forEach((r, j) => { if (j !== Number(i) && r.preis === "rest") r.preis = "artikel"; });
      redraw();
    }));
    root.querySelectorAll("[data-lxadd]").forEach((b) => b.addEventListener("click", () => {
      const rules = lxRules(); (rules[b.dataset.lxadd] ||= []).push({ menge: "pauschal", preis: "artikel" }); redraw();
    }));
    root.querySelectorAll("[data-lxdel]").forEach((b) => b.addEventListener("click", () => {
      const [g, i] = b.dataset.lxdel.split("|"), rules = lxRules(); rules[g].splice(Number(i), 1); redraw();
    }));
    root.querySelectorAll("[data-lxmove]").forEach((b) => b.addEventListener("click", () => {
      const [g, i, dir] = b.dataset.lxmove.split("|"), rules = lxRules(), a = Number(i), z = a + Number(dir);
      if (z < 0 || z >= rules[g].length) return;
      [rules[g][a], rules[g][z]] = [rules[g][z], rules[g][a]]; redraw();
    }));
    // Vorlage: Zeilen wie die Rechnung des Betreibers; Artikel per Namensähnlichkeit vorbelegt (bitte prüfen)
    root.querySelectorAll("[data-lxtpl]").forEach((b) => b.addEventListener("click", async () => {
      const g = b.dataset.lxtpl, L = this._data?.meta?.lexware || {}, rules = lxRules();
      if ((rules[g] || []).length && !(await confirmDialog(t("Vorhandene Zeilen durch die Vorlage ersetzen?")))) return;
      const norm = (x) => String(x || "").toLowerCase().replace(/\[.*?\]/g, "").replace(/[^a-zäöüß0-9 ]/g, " ");
      rules[g] = (L.vorlage?.[g] || []).map((r) => {
        const words = norm(r.hinweis).split(/\s+/).filter((w) => w.length > 3);
        // Portal: Artikel mit Platzhalter ([n]/[Portal]) bevorzugen, Direkt: ohne Platzhalter
        const pool = [...(L.artikel || [])].sort((a, b) => (g === "portal" ? -1 : 1) * (Number(a.name.includes("[")) - Number(b.name.includes("["))));
        const hit = pool.find((a) => words.length && words.every((w) => norm(a.name).includes(w)));
        return { ...r, artikel: hit?.id || null };
      });
      redraw();
    }));
    root.querySelectorAll("[data-lxtxt]").forEach((el) => el.addEventListener("input", () => {
      d.lexware_payment_text = { ...(d.lexware_payment_text || {}), [el.dataset.lxtxt]: el.value }; this.refreshFoot();
    }));
    root.querySelectorAll("[data-lxmean]").forEach((el) => el.addEventListener("change", () => {
      d.paid_meaning = { ...(d.paid_meaning || {}), [el.dataset.lxmean]: el.value }; redraw();
    }));
    root.querySelector("[data-lxkeydel]")?.addEventListener("click", () => {
      if (d.lexware_api_key_loeschen) delete d.lexware_api_key_loeschen; else d.lexware_api_key_loeschen = true; redraw();
    });
    root.querySelector("[data-lxtest]")?.addEventListener("click", async (e) => {
      e.target.disabled = true;
      try {
        const r = await this.store.ws("smoobu/lexware/test", { entry_id: this._data.entry_id }, { cache: false });
        toast(r.ok ? `✓ ${t("Lexware verbunden")}${r.firma ? `: ${r.firma}` : ""} · ${r.artikel.length} ${t("Artikel")}` : `${t("Fehler")}: ${r.fehler}`);
        this._reload();
      } catch (err) { toast(`${t("Fehler")}: ${err?.message || err}`); }
      e.target.disabled = false;
    });
    root.querySelectorAll("[data-sw]").forEach((b) => b.addEventListener("click", () => { d[b.dataset.sw] = !d[b.dataset.sw]; redraw(); }));
    root.querySelectorAll("[data-pick]").forEach((b) => b.addEventListener("click", () => {
      const k = b.dataset.pick, v = b.dataset.v, list = d[k] || [];
      d[k] = list.includes(v) ? list.filter((x) => x !== v) : [...list, v];
      redraw();
    }));
    root.querySelectorAll("[data-rm]").forEach((b) => b.addEventListener("click", () => {
      d[b.dataset.rm] = (d[b.dataset.rm] || []).filter((x) => x !== b.dataset.v); redraw();
    }));
    root.querySelectorAll("[data-addto]").forEach((inp) => inp.addEventListener("keydown", (e) => {
      if (e.key !== "Enter") return;
      const v = inp.value.trim(), k = inp.dataset.addto;
      if (v && !(d[k] || []).includes(v)) d[k] = [...(d[k] || []), v];
      redraw();
      this.$(`[data-addto="${k}"]`)?.focus();
    }));
    root.querySelectorAll("[data-num]").forEach((inp) => inp.addEventListener("input", () => {
      d[inp.dataset.num] = inp.value === "" ? inp.value : Number(inp.value); this.refreshFoot();
    }));
    root.querySelectorAll("[data-txt]").forEach((inp) => inp.addEventListener("input", () => {
      d[inp.dataset.txt] = ["history_since", "ust_since"].includes(inp.dataset.txt) ? inp.value || null : inp.value; this.refreshFoot();
    }));
    root.querySelectorAll("[data-sel]").forEach((s) => s.addEventListener("change", () => { d[s.dataset.sel] = s.value || null; redraw(); }));
    root.querySelectorAll("[data-clear]").forEach((b) => b.addEventListener("click", () => { d[b.dataset.clear] = null; redraw(); }));
    root.querySelectorAll("[data-code]").forEach((inp) => inp.addEventListener("input", () => {
      d.apartment_codes = { ...d.apartment_codes, [inp.dataset.code]: inp.value }; this.refreshFoot();
    }));
    // Provisionen: Prozent, entfernen; hinzufügen über das Kanal-Dropdown (data-chadd)
    root.querySelectorAll("[data-comm]").forEach((inp) => inp.addEventListener("input", () => {
      d.commissions = { ...d.commissions, [inp.dataset.comm]: inp.value === "" ? "" : Number(inp.value) }; this.refreshFoot();
    }));
    root.querySelectorAll("[data-cdel]").forEach((b) => b.addEventListener("click", () => {
      const c = { ...d.commissions }; delete c[b.dataset.cdel]; d.commissions = c; redraw();
    }));
    // v1.18.0: Kanal aus dem Dropdown übernehmen. Provision startet mit „Alle übrigen Portale“
    // (bisher gerechneter Satz, Ergebnis ändert sich erst beim Anpassen), Aufschlag mit 0 %, Listen hängen an.
    const addChannel = (target, name) => {
      if (!name) return;
      if (target === "commissions") { if (!(name in d.commissions)) d.commissions = { ...d.commissions, [name]: d.commission_other }; }
      else if (target === "channel_markups") { if (!(name in (d.channel_markups || {}))) d.channel_markups = { ...d.channel_markups, [name]: 0 }; }
      else if (!(d[target] || []).includes(name)) d[target] = [...(d[target] || []), name];
      redraw();
    };
    root.querySelectorAll("[data-chadd]").forEach((sel) => sel.addEventListener("change", () => addChannel(sel.dataset.chadd, sel.value)));
    root.querySelectorAll("[data-cuse]").forEach((b) => b.addEventListener("click", () => addChannel("commissions", b.dataset.cuse)));
    root.querySelector("[data-genius]")?.addEventListener("click", (e) => { d.genius_share = Number(e.target.dataset.genius); redraw(); });
    // v1.19.0: Rollenkonfigurator – Häkchen, Zurücksetzen, eigene Rollen (anlegen, benennen, löschen)
    const roleMeta = this._data?.meta?.rollen || { rollen: [] };
    root.querySelectorAll("[data-rr]").forEach((cb) => cb.addEventListener("change", () => {
      const rid = cb.dataset.rr, right = cb.dataset.rv;
      const toggle = (list) => (cb.checked ? [...new Set([...list, right])] : list.filter((x) => x !== right)).sort();
      if (rid.startsWith(roleMeta.eigen_praefix || "eigen_")) {
        const r = d.custom_roles[rid];
        d.custom_roles = { ...d.custom_roles, [rid]: { ...r, rechte: toggle(r.rechte || []) } };
      } else {
        d.role_rights = { ...d.role_rights, [rid]: toggle(d.role_rights?.[rid] || []) };
      }
      redraw();
    }));
    root.querySelectorAll("[data-rreset]").forEach((b) => b.addEventListener("click", () => {
      const r = roleMeta.rollen.find((x) => x.id === b.dataset.rreset);
      if (r?.standard) { d.role_rights = { ...d.role_rights, [r.id]: [...r.standard].sort() }; redraw(); }
    }));
    root.querySelector("[data-cradd]")?.addEventListener("click", () => {
      const id = `${roleMeta.eigen_praefix || "eigen_"}${Math.random().toString(36).slice(2, 10)}`;
      const taken = new Set(this.roleList(this._data.meta).map((r) => r.name));
      let n = 1; while (taken.has(`${t("Neue Rolle")} ${n}`)) n++;
      d.custom_roles = { ...(d.custom_roles || {}), [id]: { name: `${t("Neue Rolle")} ${n}`, rechte: ["belegung_sehen"] } };
      redraw();
    });
    root.querySelectorAll("[data-crname]").forEach((inp) => inp.addEventListener("input", () => {
      const rid = inp.dataset.crname;
      d.custom_roles = { ...d.custom_roles, [rid]: { ...d.custom_roles[rid], name: inp.value } }; this.refreshFoot();
    }));
    root.querySelectorAll("[data-crdel]").forEach((b) => b.addEventListener("click", async () => {
      const rid = b.dataset.crdel;
      if (d.default_role === rid) { toast(t("Das ist die Standardrolle – bitte zuerst eine andere Standardrolle wählen.")); return; }
      const users = Object.entries(d.user_roles || {}).filter(([, r]) => r === rid).length;
      if (users && !(await confirmDialog(`${users} ${t(users === 1 ? "Benutzer hat diese Rolle und bekommt danach die Standardrolle." : "Benutzer haben diese Rolle und bekommen danach die Standardrolle.")} ${t("Löschen?")}`))) return;
      const c = { ...d.custom_roles }; delete c[rid]; d.custom_roles = c;
      d.user_roles = Object.fromEntries(Object.entries(d.user_roles || {}).filter(([, r]) => r !== rid));
      redraw();
    }));
    // v1.19.0b7: Fokus-Modus je Rolle (an/aus + Startseite)
    root.querySelectorAll("[data-focus]").forEach((cb) => cb.addEventListener("change", () => {
      const f = { ...(d.focus_roles || {}) };
      if (cb.checked) f[cb.dataset.focus] = f[cb.dataset.focus] || ""; else delete f[cb.dataset.focus];
      d.focus_roles = f; redraw();
    }));
    root.querySelectorAll("[data-fstart]").forEach((sel) => sel.addEventListener("change", () => {
      d.focus_roles = { ...(d.focus_roles || {}), [sel.dataset.fstart]: sel.value }; this.refreshFoot();
    }));
    // v1.21.0b22: Gästemappe-Editor (Pfad „apt|a.b.c“), Listen, Bereiche, Bilder, Testansicht
    root.querySelectorAll("[data-gx]").forEach((el) => {
      const [apt, path] = el.dataset.gx.split("|");
      const store = () => {
        const v = el.type === "checkbox" ? el.checked : el.value;
        this.guidePatch(apt, (c) => { const ps = path.split("."); let o = c; ps.slice(0, -1).forEach((p) => { o = o[p] = o[p] ?? {}; }); o[ps[ps.length - 1]] = v; });
      };
      // v1.21.0b22: Text sofort merken, neu zeichnen (z. B. Min/Max bei Heizung) erst beim Verlassen des Feldes –
      // vorher verlor das Entitätsfeld nach jedem Zeichen den Fokus
      el.addEventListener("input", () => { store(); this.refreshFoot(); });
      el.addEventListener("change", () => { store(); path.endsWith(".entity") || el.type === "checkbox" ? redraw() : this.refreshFoot(); });
    });
    root.querySelectorAll("[data-glist]").forEach((b) => b.addEventListener("click", () => {
      const [apt, name, op, i] = b.dataset.glist.split("|");
      this.guidePatch(apt, (c) => {
        const l = [...(c[name] || [])]; const n = Number(i);
        if (op === "add") l.push(name === "orte" ? { kategorie: "essen" } : {});
        if (op === "del") l.splice(n, 1);
        if (op === "up" && n > 0) [l[n - 1], l[n]] = [l[n], l[n - 1]];
        c[name] = l;
      });
      redraw();
    }));
    root.querySelectorAll("[data-gsec]").forEach((el) => el.addEventListener(el.type === "checkbox" ? "change" : "click", () => {
      const [apt, sec, op] = el.dataset.gsec.split("|");
      const KEYS = ["aufenthalt", "zugang", "anreise", "wetter", "wlan", "steuerung", "live", "anleitungen", "hausregeln", "umgebung", "eigene", "zahlung", "extras", "wiederkommen", "faq", "rueckmeldung", "abreise", "kontakt"];
      this.guidePatch(apt, (c) => {
        const order = [...(c.bereiche || []).filter((x) => KEYS.includes(x)), ...KEYS.filter((x) => !(c.bereiche || []).includes(x))];
        const i = order.indexOf(sec);
        if (op === "up" && i > 0) [order[i - 1], order[i]] = [order[i], order[i - 1]];
        if (op === "down" && i < order.length - 1) [order[i + 1], order[i]] = [order[i], order[i + 1]];
        c.bereiche = order;
        if (op === "on") { const off = new Set(c.aus || []); el.checked ? off.delete(sec) : off.add(sec); c.aus = [...off]; }
      });
      redraw();
    }));
    root.querySelectorAll("[data-gimg]").forEach((b) => b.addEventListener("click", () => {
      const [apt, path] = b.dataset.gimg.split("|");
      this.guideUpload(b.dataset.entry, apt, path);
    }));
    root.querySelectorAll("[data-gimgdel]").forEach((b) => b.addEventListener("click", () => {
      const [apt, path] = b.dataset.gimgdel.split("|");
      this.guidePatch(apt, (c) => {
        const ps = path.split("."); const last = ps.pop(); let o = c; ps.forEach((p) => { o = o?.[p]; });
        if (Array.isArray(o)) o.splice(Number(last), 1); else if (o) delete o[last];
      });
      redraw();
    }));
    // v1.21.0b22: Testansicht als echter Link (window.open nach await blockieren HA-App und Popup-Blocker)
    this._guidePrev = this._guidePrev || {};
    const prevHref = (apt) => {
      const base = this._guidePrev[apt];
      const ph = root.querySelector(`[data-gphase="${apt}"]`)?.value || "";
      return base ? base + (ph ? `?phase=${ph}` : "") : null;
    };
    root.querySelectorAll("[data-gpreview]").forEach((a) => {
      const apt = a.dataset.gpreview;
      const set = () => { const h = prevHref(apt); if (h) a.setAttribute("href", h); };
      root.querySelector(`[data-gphase="${apt}"]`)?.addEventListener("change", set);
      if (this._guidePrev[apt]) { set(); }
      else if (d.guide_enabled) {
        this._hass.callWS({ type: "smoobu/guide/preview", entry_id: a.dataset.entry, apartment_id: Number(apt) })
          .then((r) => { if (r.link) { this._guidePrev[apt] = r.link; set(); } else a.dataset.grund = r.grund || ""; })
          .catch((e) => { a.dataset.grund = e?.message || "fehler"; });
      }
      a.addEventListener("click", (e) => {
        if (a.getAttribute("href")) return; // normaler Link – öffnet direkt
        e.preventDefault();
        toast(t(!d.guide_enabled || a.dataset.grund === "aus" ? "Gästemappe ist aus – einschalten und speichern."
          : a.dataset.grund === "keine_url" ? "Keine URL für Home Assistant gefunden." : "Link wird geladen – bitte gleich noch einmal tippen."));
      });
    });
    // v1.22.0b1 (#5): Prüfpunkte der Foto-Dokumentation
    // v1.24.0b1: automatische Nachrichten (Regel-Editor)
    const amList = () => (d.auto_nachrichten = (d.auto_nachrichten || []).map((r) => ({ ...r })));
    root.querySelectorAll("[data-am]").forEach((el) => el.addEventListener(el.tagName === "SELECT" ? "change" : "input", () => {
      const [i, f] = el.dataset.am.split("|"), L = amList();
      L[Number(i)][f] = f === "tage" ? Number(el.value || 0) : el.value;
      if (el.tagName === "SELECT") redraw(); else this.refreshFoot(); }));
    root.querySelectorAll("[data-amon]").forEach((el) => el.addEventListener("change", () => { amList()[Number(el.dataset.amon)].aktiv = el.checked; this.refreshFoot(); }));
    root.querySelectorAll("[data-amkan]").forEach((el) => el.addEventListener("change", () => {
      const i = Number(el.dataset.amkan);
      amList()[i].kanaele = [...root.querySelectorAll(`[data-amkan="${i}"]:checked`)].map((x) => x.value); this.refreshFoot(); }));
    root.querySelectorAll("[data-amdel]").forEach((el) => el.addEventListener("click", () => { amList().splice(Number(el.dataset.amdel), 1); this._amPrev = {}; redraw(); }));
    root.querySelector("[data-amadd]")?.addEventListener("click", () => { amList().push({ aktiv: true, ausloeser: "buchung", uhrzeit: "10:00", gruppe: "alle", hund: "egal", sprache: "alle", text: "" }); redraw(); });
    root.querySelectorAll("[data-amtpl]").forEach((el) => el.addEventListener("click", () => { amList().push({ ...AUTO_TEMPLATES[Number(el.dataset.amtpl)], name: t(AUTO_TEMPLATES[Number(el.dataset.amtpl)].name) }); redraw(); }));
    root.querySelectorAll("[data-amprev]").forEach((el) => el.addEventListener("click", async () => {
      const i = Number(el.dataset.amprev);
      try {
        const r = await this.store.ws("smoobu/autonachrichten/vorschau", { ...this.target, regel: d.auto_nachrichten[i] }, { cache: false });
        this._amPrev = { ...(this._amPrev || {}), [i]: `${r.beispiel ? t("Beispiel (keine passende Buchung)") : `${t("Nächste Buchung")} · ${t("fällig")} ${fdate(r.faellig.slice(0, 10))} ${r.faellig.slice(11, 16)}`}${r.hinweis ? `\n⚠ ${t(r.hinweis)}` : ""}\n\n${r.text}` };
      } catch (e) { this._amPrev = { ...(this._amPrev || {}), [i]: `${t("Fehler")}: ${e?.message || e}` }; }
      redraw(); }));
    // v1.24.0: Probe-Versand als Push an die Gastgeber (nie an den Gast)
    root.querySelectorAll("[data-amprobe]").forEach((el) => el.addEventListener("click", async () => {
      const i = Number(el.dataset.amprobe);
      try {
        const r = await this.store.ws("smoobu/autonachrichten/probe", { ...this.target, regel: d.auto_nachrichten[i] }, { cache: false });
        this._amPrev = { ...(this._amPrev || {}), [i]: `📲 ${t("Probe gesendet an")} ${r.empfaenger} ${t("Empfänger")}${r.hinweis ? `\n⚠ ${t(r.hinweis)}` : ""}\n\n${r.text}` };
      } catch (e) { this._amPrev = { ...(this._amPrev || {}), [i]: `${t("Fehler")}: ${t(e?.message || String(e))}` }; }
      redraw(); }));
    const fpGet = (apt) => { const P = { ...(d.foto_pruefpunkte || {}) }; P[apt] = { pflicht: false, punkte: [], ...(P[apt] || {}) };
      P[apt] = { ...P[apt], punkte: [...P[apt].punkte].map((x) => ({ ...x })) }; return P; };
    root.querySelectorAll("[data-fpadd]").forEach((b) => b.addEventListener("click", () => {
      const P = fpGet(b.dataset.fpadd); P[b.dataset.fpadd].punkte.push({ id: Math.random().toString(16).slice(2, 10), name: "" }); d.foto_pruefpunkte = P; redraw(); }));
    root.querySelectorAll("[data-fpdel]").forEach((b) => b.addEventListener("click", () => {
      const [apt, i] = b.dataset.fpdel.split("|"), P = fpGet(apt); P[apt].punkte.splice(Number(i), 1); d.foto_pruefpunkte = P; redraw(); }));
    root.querySelectorAll("[data-fprefdel]").forEach((b) => b.addEventListener("click", () => {
      const [apt, i] = b.dataset.fprefdel.split("|"), P = fpGet(apt); delete P[apt].punkte[Number(i)].bild; d.foto_pruefpunkte = P; redraw(); }));
    root.querySelectorAll("[data-fpn]").forEach((el) => el.addEventListener("input", () => {
      const [apt, i] = el.dataset.fpn.split("|"), P = fpGet(apt); P[apt].punkte[Number(i)].name = el.value; d.foto_pruefpunkte = P; this.refreshFoot(); }));
    root.querySelectorAll("[data-fppfl]").forEach((el) => el.addEventListener("change", () => {
      const P = fpGet(el.dataset.fppfl); P[el.dataset.fppfl].pflicht = el.checked; d.foto_pruefpunkte = P; this.refreshFoot(); }));
    // v1.23.0b1 (#5): Prüfpunkt ohne Foto, Liste Verbrauchsmaterial
    root.querySelectorAll("[data-fpfoto]").forEach((el) => el.addEventListener("change", () => {
      const [apt, i] = el.dataset.fpfoto.split("|"), P = fpGet(apt), pt = P[apt].punkte[Number(i)];
      if (el.checked) delete pt.foto; else pt.foto = false;
      d.foto_pruefpunkte = P; this.refreshFoot(); }));
    root.querySelector("[data-vlist]")?.addEventListener("input", (e) => {
      d.verbrauch_liste = e.target.value.split("\n").map((x) => x.trim()).filter(Boolean).slice(0, 30); this.refreshFoot(); });
    root.querySelectorAll("[data-fpref]").forEach((b) => b.addEventListener("click", async () => {
      const [apt, i] = b.dataset.fpref.split("|");
      const files = await pickPhotos(false);
      if (!files.length) return;
      try { const [name] = await uploadPhotos(this._hass, this._data.entry_id, files);
        const P = fpGet(apt); P[apt].punkte[Number(i)].bild = name; d.foto_pruefpunkte = P; toast(t("Bild hochgeladen – bitte speichern")); redraw(); }
      catch (e) { toast(`${t("Fehler")}: ${e?.message || e}`); }
    }));
    root.querySelectorAll("[data-fpshow]").forEach((b) => b.addEventListener("click", async () => {
      const [u] = await photoUrls(this._hass, this._data.entry_id, [b.dataset.fpshow]); if (u) window.open(u, "_blank", "noopener");
    }));
    // v1.22.0b1: Gruppen des Auslastungsoptimierers
    root.querySelectorAll("[data-optg]").forEach((el) => el.addEventListener("change", () => {
      const [gi, apt] = el.dataset.optg.split("|");
      const groups = (d.optimizer_groups || []).map((g) => [...g]);
      const id = Number(apt);
      groups[Number(gi)] = el.checked ? [...new Set([...groups[Number(gi)], id])] : groups[Number(gi)].filter((x) => Number(x) !== id);
      d.optimizer_groups = groups; redraw();
    }));
    root.querySelectorAll("[data-optfirst]").forEach((el) => el.addEventListener("change", () => {
      const gi = Number(el.dataset.optfirst), groups = (d.optimizer_groups || []).map((g) => [...g]);
      groups[gi] = [Number(el.value), ...groups[gi].filter((x) => String(x) !== el.value)];
      d.optimizer_groups = groups; redraw();
    }));
    root.querySelectorAll("[data-optai]").forEach((b) => b.addEventListener("click", async () => {
      b.disabled = true;
      try { const r = await this.store.ws("smoobu/optimizer/ai", { entry_id: this._data.entry_id, aktion: "pruefen" }, { cache: false });
        toast(`${r.neu} ${t("Vorschläge – siehe „Wartet auf dich“")}`); }
      catch (e) { toast(`${t("Fehler")}: ${e?.message || e}`); }
      b.disabled = false;
    }));
    root.querySelectorAll("[data-optgadd]").forEach((b) => b.addEventListener("click", () => { d.optimizer_groups = [...(d.optimizer_groups || []), []]; redraw(); }));
    root.querySelectorAll("[data-optgdel]").forEach((b) => b.addEventListener("click", () => {
      d.optimizer_groups = (d.optimizer_groups || []).filter((_g, i) => i !== Number(b.dataset.optgdel)); redraw(); }));
    // v1.21.0b11: Thermostat je Wohnung (Stammgäste)
    root.querySelectorAll("[data-gclim]").forEach((el) => el.addEventListener("input", () => {
      d.guest_climate = { ...(d.guest_climate || {}), [el.dataset.gclim]: el.value.trim() }; this.refreshFoot();
    }));
    // v1.19.0: Schloss je Wohnung (Typ wechselt → neu zeichnen, Texte nur Fußzeile)
    root.querySelectorAll("[data-lock]").forEach((el) => el.addEventListener(el.tagName === "SELECT" ? "change" : "input", () => {
      const [apt, field] = el.dataset.lock.split("|");
      const locks = { ...(d.door_locks || {}) };
      const cur = { typ: "kein", ...(locks[apt] || {}) };
      cur[field] = field.startsWith("slot") ? (el.value === "" ? "" : Number(el.value)) : el.value;
      if (field === "typ" && el.value !== "kein") { cur.slot_von = cur.slot_von ?? 10; cur.slot_bis = cur.slot_bis ?? 19; }
      locks[apt] = cur; d.door_locks = locks;
      if (field === "modus" && el.value === "zufall") delete cur.code;
      field === "typ" || field === "modus" ? redraw() : this.refreshFoot();
    }));
    root.querySelectorAll("[data-staffcode]").forEach((el) => el.addEventListener("input", () => {
      const codes = { ...(d.door_code_staff_codes || {}) };
      if (el.value.trim()) codes[el.dataset.staffcode] = el.value.trim(); else delete codes[el.dataset.staffcode];
      d.door_code_staff_codes = codes; this.refreshFoot();
    }));
    // v1.19.0: Stundenlohn je Reinigungskraft (leer = Standard)
    root.querySelectorAll("[data-wage]").forEach((inp) => inp.addEventListener("input", () => {
      const w = { ...(d.cleaning_wages || {}) };
      if (inp.value === "") delete w[inp.dataset.wage]; else w[inp.dataset.wage] = Number(inp.value);
      d.cleaning_wages = w; this.refreshFoot();
    }));
    // v1.21.0b2 (BETA): Arbeitszeiten/Abwesenheiten je Reinigungskraft – Dialog, speichert sofort (nicht über „Speichern“)
    root.querySelectorAll("[data-utimes]").forEach((b) => b.addEventListener("click", async () => {
      const u = (this._data.meta.reinigungskraefte || []).find((x) => x.id === b.dataset.utimes);
      if (!u) return;
      const z = await timesDialog(this.store, this._data.entry_id, u.id, u.name, u.zeiten);
      if (z !== null) { u.zeiten = Object.keys(z).length ? z : null; b.textContent = `🕒 ${timesSummary(u.zeiten)}`; }
    }));
    // v1.19.1b4: Reinigungszeit je Person (leer = Standard)
    root.querySelectorAll("[data-umin]").forEach((inp) => inp.addEventListener("input", () => {
      const m = { ...(d.cleaning_minutes_by_user || {}) };
      if (inp.value === "") delete m[inp.dataset.umin]; else m[inp.dataset.umin] = Number(inp.value);
      d.cleaning_minutes_by_user = m; this.refreshFoot();
    }));
    // v1.19.0: Nebenkostenabrechnung (Upload, Auswertung, Vorschlag übernehmen)
    root.querySelector("[data-bill-up]")?.addEventListener("click", () => this.billUpload(root.querySelector("[data-bill-file]")?.files?.[0]));
    root.querySelectorAll("[data-bill-show]").forEach((b) => b.addEventListener("click", () => { this._billSel = b.dataset.billShow; this.render(); }));
    root.querySelectorAll("[data-bill-re]").forEach((b) => b.addEventListener("click", async () => {
      this._billBusy = true; this.render();
      try {
        const r = await this.store.ws("smoobu/nebenkosten/analyse", { entry_id: this._data.entry_id, beleg_id: b.dataset.billRe }, { cache: false });
        this._bills = this._bills.map((x) => (x.id === r.beleg.id ? r.beleg : x)); this._billSel = r.beleg.id;
      } catch (e) { toast(`${t("Fehler")}: ${e?.message || e}`); }
      this._billBusy = false; this.render();
    }));
    root.querySelectorAll("[data-bill-del]").forEach((b) => b.addEventListener("click", async () => {
      if (!(await confirmDialog(t("Datei und Auswertung löschen?")))) return;
      const r = await this.store.ws("smoobu/nebenkosten/delete", { entry_id: this._data.entry_id, beleg_id: b.dataset.billDel }, { cache: false });
      this._bills = r.belege; this.render();
    }));
    root.querySelector("[data-bill-apply]")?.addEventListener("click", (e) => {
      const bill = (this._bills || []).find((x) => x.id === e.target.dataset.billApply);
      const picks = new Set([...root.querySelectorAll("[data-bill-pick]:checked")].map((x) => x.dataset.billPick));
      let n = 0;
      for (const w of bill?.auswertung?.vorschlag?.werte || []) if (picks.has(w.key)) { d[w.key] = w.neu; n++; }
      toast(n ? `${n} ${t("Werte übernommen – mit „Speichern“ übernehmen")}` : t("Nichts ausgewählt"));
      redraw();
    });
    // v1.19.0: Stromkosten konstant/gemessen
    root.querySelectorAll("[data-msrc]").forEach((b) => b.addEventListener("click", () => { d[b.dataset.msrc] = b.dataset.v; redraw(); }));
    root.querySelectorAll("[data-vmode]").forEach((b) => b.addEventListener("click", () => { d.cost_vacancy_mode = b.dataset.vmode; redraw(); }));
    const mapIn = (attr, key) => root.querySelectorAll(`[${attr}]`).forEach((inp) => inp.addEventListener("input", () => {
      const m = { ...(d[key] || {}) }; const id = inp.getAttribute(attr);
      if (inp.value.trim()) m[id] = inp.value.trim(); else delete m[id];
      d[key] = m; this.refreshFoot();
    }));
    root.querySelectorAll("[data-ment]").forEach((inp) => inp.addEventListener("input", () => {
      const [key, id] = inp.dataset.ment.split("|");
      const m = { ...(d[key] || {}) };
      if (inp.value.trim()) m[id] = inp.value.trim(); else delete m[id];
      d[key] = m; this.refreshFoot();
    }));
    mapIn("data-preh", "cost_preheat_entities");
    // Dropdown-Vorschläge → zugehöriges Textfeld setzen (löst dessen Listener aus); „Andere…“ zeigt das Feld
    root.querySelectorAll("select.entsel").forEach((sel) => sel.addEventListener("change", () => {
      const inp = sel.nextElementSibling;
      if (sel.value === "__x") { inp.style.display = ""; inp.focus(); return; }
      inp.style.display = "none"; inp.value = sel.value;
      inp.dispatchEvent(new Event("input"));
    }));
    root.querySelectorAll("[data-ent]").forEach((inp) => inp.addEventListener("input", () => { d[inp.dataset.ent] = inp.value.trim() || null; this.refreshFoot(); }));
    root.querySelectorAll("[data-pavg]").forEach((b) => b.addEventListener("click", () => {
      const [key, val] = b.dataset.pavg.split("|"); d[key] = Number(val); toast(t("Übernommen – mit „Speichern“ übernehmen")); redraw();
    }));
    // v1.19.0: Handy je Reinigungskraft
    root.querySelectorAll("[data-cphone]").forEach((sel) => sel.addEventListener("change", () => {
      const ph = { ...(d.cleaning_phones || {}) };
      if (sel.value) ph[sel.dataset.cphone] = sel.value; else delete ph[sel.dataset.cphone];
      d.cleaning_phones = ph; this.refreshFoot();
    }));
    // v1.20.0b4: Zugangs-Anleitung – Sprache je Person, Text erzeugen, kopieren/teilen
    root.querySelectorAll("[data-glang]").forEach((sel) => sel.addEventListener("change", () => {
      const m = { ...(d.zugang_sprachen || {}) };
      if (sel.value && sel.value !== "de") m[sel.dataset.glang] = sel.value; else delete m[sel.dataset.glang];
      d.zugang_sprachen = m; this.refreshFoot();
    }));
    root.querySelectorAll("[data-guide]").forEach((b) => b.addEventListener("click", async () => {
      const uid = b.dataset.guide;
      b.disabled = true;
      try {
        this._guide = await this.store.ws("smoobu/guide", { entry_id: this._data.entry_id, user_id: uid,
          sprache: (d.zugang_sprachen || {})[uid] || "de", kontakt_name: d.zugang_kontakt_name || "",
          kontakt_telefon: d.zugang_kontakt_telefon || "" }, { cache: false });
        redraw();
      } catch (err) {
        toast(`${t("Fehler")}: ${t(GUIDE_ERR[err?.code] || err?.message || String(err))}`);
        b.disabled = false;
      }
    }));
    root.querySelectorAll("[data-gact]").forEach((b) => b.addEventListener("click", async () => {
      const text = this._guide?.text || "";
      const a = b.dataset.gact;
      if (a === "close") { this._guide = null; return redraw(); }
      if (a === "copy") {
        try { await navigator.clipboard.writeText(text); toast(t("Kopiert")); }
        catch (e) { const ta = root.querySelector(".sprop textarea"); ta?.select(); toast(t("Text markiert – bitte kopieren")); }
      } else if (a === "share") {
        try { await navigator.share({ text }); } catch (e) { /* abgebrochen */ }
      } else if (a === "wa") {
        window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener");
      }
    }));
    // Benutzerrollen (nur Admins sehen die Auswahl); leer = Standardrolle
    root.querySelectorAll("[data-role]").forEach((sel) => sel.addEventListener("change", () => {
      const roles = { ...(d.user_roles || {}) };
      if (sel.value) roles[sel.dataset.role] = sel.value; else delete roles[sel.dataset.role];
      d.user_roles = roles; this.refreshFoot();
    }));
    // Kosten & Preise: Netzanteil je Monat, Aufschläge (entfernen; hinzufügen über das Kanal-Dropdown)
    root.querySelectorAll("[data-share]").forEach((inp) => inp.addEventListener("input", () => {
      const list = [...(d.cost_grid_share || [])];
      list[Number(inp.dataset.share)] = inp.value === "" ? "" : Number(inp.value);
      d.cost_grid_share = list; this.refreshFoot();
    }));
    root.querySelectorAll("[data-mk]").forEach((inp) => inp.addEventListener("input", () => {
      d.channel_markups = { ...d.channel_markups, [inp.dataset.mk]: inp.value === "" ? "" : Number(inp.value) }; this.refreshFoot();
    }));
    // v1.21.0b4: Zusatzoptionen Direktbuchung
    root.querySelectorAll("[data-ex]").forEach((el) => el.addEventListener(el.tagName === "SELECT" ? "change" : "input", () => {
      const [i, k] = el.dataset.ex.split(":");
      const list = (d.direct_extras || []).map((x) => ({ ...x }));
      list[Number(i)][k] = ["betrag", "max"].includes(k) ? (el.value === "" ? "" : Number(el.value)) : el.value;
      d.direct_extras = list;
      if (k === "abrechnung") redraw(); else this.refreshFoot();
    }));
    root.querySelectorAll("[data-exadd]").forEach((b) => b.addEventListener("click", () => {
      const dog = b.dataset.exadd === "hund";
      d.direct_extras = [...(d.direct_extras || []), dog ? { name: t("Sonderreinigung Hund"), betrag: 10, abrechnung: "hund", max: 2 }
        : { name: "", betrag: 0, abrechnung: "pauschal", max: 0 }];
      redraw();
    }));
    root.querySelectorAll("[data-exdel]").forEach((b) => b.addEventListener("click", () => {
      d.direct_extras = (d.direct_extras || []).filter((_, j) => j !== Number(b.dataset.exdel)); redraw();
    }));
    root.querySelectorAll("[data-mdel]").forEach((b) => b.addEventListener("click", () => {
      const c = { ...d.channel_markups }; delete c[b.dataset.mdel]; d.channel_markups = c; redraw();
    }));
    root.querySelector("[data-entry]")?.addEventListener("change", async (e) => {
      if (this.dirty && !(await confirmDialog(t("Ungespeicherte Änderungen verwerfen?")))) { e.target.value = this._data.entry_id; return; }
      this._config = { ...this._config, entry_id: e.target.value };
      this._draft = null; this._data = null; this._state.errors = {};
      super._reload();
    });
    root.querySelector("[data-reset]")?.addEventListener("click", () => {
      this._draft = clone(this._data.werte); this.setState({ errors: {} });
    });
    root.querySelector("[data-save]")?.addEventListener("click", () => this.save());
    // v1.18.0: Saisons
    root.querySelectorAll("[data-sn]").forEach((inp) => inp.addEventListener("input", () => {
      d.saisons = d.saisons.map((x, i) => (i === Number(inp.dataset.sn) ? { ...x, name: inp.value } : x)); this.refreshFoot();
    }));
    root.querySelectorAll("[data-ss]").forEach((sel) => sel.addEventListener("change", () => {
      d.saisons = d.saisons.map((x, i) => (i === Number(sel.dataset.ss) ? { ...x, start: Number(sel.value) } : x)); redraw();
    }));
    root.querySelectorAll("[data-sdel]").forEach((b) => b.addEventListener("click", () => {
      d.saisons = d.saisons.filter((_, i) => i !== Number(b.dataset.sdel)); redraw();
    }));
    root.querySelector("[data-sadd]")?.addEventListener("click", () => {
      const used = new Set(d.saisons.map((x) => Number(x.start)));
      const free = [1, 4, 7, 10, 2, 5, 8, 11, 3, 6, 9, 12].find((m) => !used.has(m));
      d.saisons = [...d.saisons, { name: `${t("Saison")} ${d.saisons.length + 1}`, start: free }]; redraw();
    });
    root.querySelector("[data-sdef]")?.addEventListener("click", () => {
      d.saisons = clone(this._data?.meta?.saison_standard || DEFAULT_SEASONS); redraw();
    });
    root.querySelectorAll("[data-sapply]").forEach((b) => b.addEventListener("click", () => {
      const v = this._data?.meta?.saison_erkennung?.vorschlaege?.find((x) => x.anzahl === Number(b.dataset.sapply));
      if (!v) return;
      d.saisons = v.saisons.map((x) => ({ name: t(x.name), start: x.start }));
      toast(t("Vorschlag übernommen – mit „Speichern“ übernehmen"));
      redraw();
    }));
    // Datenschutz-Stufe: feste Stufe setzt die Einzelschalter auf deren Voreinstellung, damit
    // „Individuell“ danach mit der zuletzt gewählten Stufe beginnt
    root.querySelectorAll("[data-privacy]").forEach((b) => b.addEventListener("click", () => {
      const lvl = b.dataset.privacy;
      const preset = this._data?.meta?.datenschutz_stufen?.[lvl];
      if (preset) Object.assign(d, preset);
      d.ai_privacy = lvl; redraw();
    }));
    root.querySelectorAll("[data-names]").forEach((inp) => inp.addEventListener("input", () => {
      d[inp.dataset.names] = inp.value.split(/[,;]/).map((x) => x.trim()).filter(Boolean); this.refreshFoot();
    }));
    root.querySelectorAll("[data-prompt]").forEach((b) => b.addEventListener("click", async () => {
      const probe = b.dataset.prompt === "probe";
      b.disabled = true;
      try {
        const res = await this.store.ws("smoobu/assistant/preview", { entry_id: this._data.entry_id, ...(probe ? { probelauf: true } : {}) }, { cache: false });
        promptDialog(probe ? "Probelauf: so ginge es jetzt an die KI" : "Zuletzt an die KI gesendet", res);
      } catch (e) {
        toast(`${t("Fehler")}: ${e?.message || e}`);
      } finally { b.disabled = false; }
    }));
  }
  async save() {
    const changes = this.changes();
    if (!Object.keys(changes).length) return;
    this.setState({ saving: true, errors: {} });
    try {
      const r = await this.store.ws("smoobu/settings/set", { entry_id: this._data.entry_id, changes }, { cache: false });
      if (!r.ok) {
        const first = Object.keys(r.fehler)[0];
        this.setState({ saving: false, errors: r.fehler, tab: first ? SET_FIELD_TAB(first.split(".")[0]) : this._state.tab });
        toast(t("Bitte die markierten Felder prüfen."));
        return;
      }
      this._data.werte = r.werte;
      this._draft = clone(r.werte);
      this.setState({ saving: false });
      toast(t("Einstellungen gespeichert."));
      // Integration wurde neu geladen → Datenabo erneuern, alle Karten laden neu
      this.store.resubscribe();
    } catch (e) {
      this.setState({ saving: false });
      toast(`${t("Fehler")}: ${e?.message || e}`);
    }
  }
  getCardSize() { return 10; }
}


// ===========================================================================
// v1.19.0 (Wunsch Betreiber 20.11.2026): Reinigungsboard – eigene Seite „smoobu-reinigung“.
// Je Abreise eine Reinigung mit Check-out, nächster Anreise (Check-in, Personen, Hund) und Gästewechsel.
// Zuweisen (Recht „reinigung_zuweisen“) per Auswahl, selbst übernehmen/abgeben und abhaken (Recht „reinigung“).
// Logik und Rechteprüfung im Backend (reinigung.py); die Karte zeigt nur, was erlaubt ist.
// ===========================================================================
const CLEAN_FILTERS = [["fuer_mich", "Für mich"], ["offen", "Nicht zugewiesen"], ["alle", "Alle offenen"], ["erledigt", "Erledigt"]];
// v1.22.0b1 (BETA, #5): Foto-Dokumentation Reinigung – Fotos verkleinern (max. 1920 px, JPEG), hochladen, signiert anzeigen
async function shrinkImage(file, max = 1920) {
  try {
    const bmp = await createImageBitmap(file);
    const f = Math.min(1, max / Math.max(bmp.width, bmp.height));
    const c = document.createElement("canvas");
    c.width = Math.round(bmp.width * f); c.height = Math.round(bmp.height * f);
    c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
    return await new Promise((res) => c.toBlob((b) => res(b || file), "image/jpeg", 0.85));
  } catch (e) { return file; }
}
async function uploadPhotos(hass, entryId, files) {
  const out = [];
  for (const f of files) {
    const fd = new FormData();
    fd.append("file", await shrinkImage(f), "foto.jpg");
    const resp = await hass.fetchWithAuth(`/api/smoobu/foto/${entryId}`, { method: "POST", body: fd });
    const r = await resp.json();
    if (!resp.ok) throw new Error(r.message || resp.statusText);
    out.push(r.foto);
  }
  return out;
}
async function photoUrls(hass, entryId, names) {
  return Promise.all((names || []).map((n) => hass.callWS({ type: "auth/sign_path", path: `/api/smoobu/foto/${entryId}/${n}`, expires: 3600 })
    .then((r) => r.path).catch(() => "")));
}
function pickPhotos(multiple = true) {
  return new Promise((resolve) => {
    const inp = document.createElement("input");
    inp.type = "file"; inp.accept = "image/*"; inp.multiple = multiple; inp.setAttribute("capture", "environment");
    inp.addEventListener("change", () => resolve([...(inp.files || [])].slice(0, 10)));
    inp.click();
  });
}
const thumbs = (urls) => urls.filter(Boolean).map((u) => `<a href="${esc(u)}" target="_blank" rel="noopener"><img src="${esc(u)}" alt="" style="width:64px;height:64px;object-fit:cover;border-radius:8px"></a>`).join("");
async function photoDialog(card, entryId, key, title = "") {
  const hass = card._hass;
  const p = PAL[DARK ? "dark" : "light"];
  const wrap = document.createElement("div");
  wrap.style.cssText = "position:fixed;inset:0;background:rgba(0,0,0,.45);z-index:10002;display:flex;align-items:center;justify-content:center;padding:12px";
  const btn = (primary) => `font:600 14px ${FONT_ATTR};padding:8px 16px;border-radius:999px;cursor:pointer;${primary ? `border:none;background:${p.acc};color:${p.accInk}` : `border:1px solid ${p.line};background:none;color:${p.acc}`}`;
  const inp = `font:15px ${FONT_ATTR};padding:7px 10px;border-radius:10px;border:1px solid ${p.line};background:${p.surf2};color:${p.ink};box-sizing:border-box;width:100%`;
  const st = { fotosA: [], busy: false };
  const load = async () => card.store.ws("smoobu/fotos/get", { entry_id: entryId, reinigung: key }, { cache: false });
  const draw = async () => {
    const d = await load();
    const pts = d.b ? (d.punkte?.punkte || []) : [];
    const ptHtml = await Promise.all(pts.map(async (pt) => {
      if (pt.foto === false) {  // v1.23.0b1 (#5): nur abhaken
        const h = d.haken?.[pt.id];
        return `<label style="border:1px solid ${p.line};border-radius:12px;padding:10px;display:flex;gap:10px;align-items:center;cursor:pointer">
          <input type="checkbox" data-tick="${esc(pt.id)}" ${h ? "checked" : ""} style="width:22px;height:22px">
          <b style="flex:1">${esc(pt.name)}</b>${h ? "✅" : (d.fehlen || []).includes(pt.name) ? `<span style="color:${p.warn}">${t("Pflicht")}</span>` : ""}</label>`;
      }
      const [ref] = pt.bild ? await photoUrls(hass, entryId, [pt.bild]) : [""];
      const have = await photoUrls(hass, entryId, d.dokumentiert?.[pt.id] || []);
      return `<div style="border:1px solid ${p.line};border-radius:12px;padding:10px;display:grid;gap:6px">
        <div style="display:flex;gap:8px;align-items:center"><b style="flex:1">${esc(pt.name)}</b>${have.length ? "✅" : (d.fehlen || []).includes(pt.name) ? `<span style="color:${p.warn}">${t("Pflicht")}</span>` : ""}
          <button data-pt="${esc(pt.id)}" style="${btn(!have.length)}">📷 ${t("Foto")}</button></div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">${ref ? `<span style="font-size:12px;color:${p.mut}">${t("Soll")}:</span>${thumbs([ref])}<span style="width:8px"></span>` : ""}${thumbs(have)}</div></div>`;
    }));
    const reported = (d.meldungen || []).map((m) => `<div style="font-size:13px">⚠️ ${esc(d.kategorien?.[m.kategorie] || m.kategorie)} · ${esc(m.text || "")} · ${t({ neu: "zur Freigabe", freigegeben: "freigegeben", verworfen: "verworfen", erledigt: "erledigt" }[m.status] || m.status)}</div>`).join("");
    const aUrls = await photoUrls(hass, entryId, st.fotosA);
    wrap.innerHTML = `<div style="background:${p.surf};color:${p.ink};padding:20px 22px;border-radius:16px;width:min(520px,100%);max-height:92vh;overflow:auto;font:15px/1.45 ${FONT_ATTR};border:1px solid ${p.line};box-shadow:0 12px 40px rgba(0,0,0,.3);display:grid;gap:12px">
      <b style="font-size:17px">📸 ${t("Foto-Dokumentation")}${betaInline("fotodoku")}</b>${title ? `<div style="font-size:13px;color:${p.mut}">${esc(title)}</div>` : ""}
      ${pts.length ? `<div style="display:grid;gap:8px"><div style="font-weight:650">${t("Prüfpunkte")}${d.punkte?.pflicht ? ` · ${t("Pflicht vor „Erledigt“")}` : ""}</div>${ptHtml.join("")}</div>` : ""}
      ${d.a ? `<div style="display:grid;gap:8px;border-top:1px solid ${p.line};padding-top:10px"><div style="font-weight:650">⚠️ ${t("Auffälligkeit melden")}</div>
        <select data-k="kat" style="${inp}">${Object.entries(d.kategorien || {}).map(([k, l]) => `<option value="${k}">${esc(t(l))}</option>`).join("")}</select>
        <textarea data-k="txt" rows="3" maxlength="1000" placeholder="${esc(t("Was ist aufgefallen? Wo?"))}" style="${inp}"></textarea>
        <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">${thumbs(aUrls)}<button data-a="afoto" style="${btn(false)}">📷 ${t("Foto hinzufügen")}</button></div>
        <div style="font-size:12px;color:${p.mut}">${t("Geht an Verwaltung/Betrieb zur Freigabe – erst dann wird es beim Gast vermerkt.")}</div>
        <button data-a="melden" style="${btn(true)}">${t("Melden")}</button>${reported}</div>` : ""}
      ${d.v ? `<div style="display:grid;gap:8px;border-top:1px solid ${p.line};padding-top:10px"><div style="font-weight:650">🧻 ${t("Verbrauchsmaterial leer")}${betaInline("verbrauch")}</div>
        <div style="display:flex;gap:6px;flex-wrap:wrap">${(d.material_liste || []).map((n) => `<label style="border:1px solid ${p.line};border-radius:999px;padding:4px 10px;display:flex;gap:6px;align-items:center;cursor:pointer">
          <input type="checkbox" data-mat="${esc(n)}">${esc(n)}${(d.material_offen || []).includes(n) ? " ⏳" : ""}</label>`).join("")}</div>
        <input data-k="mattxt" maxlength="200" placeholder="${esc(t("Hinweis (optional)"))}" style="${inp}">
        <div style="font-size:12px;color:${p.mut}">${t("⏳ = schon gemeldet. Wird als Aufgabe in „Wartet auf dich“ angezeigt.")}</div>
        <button data-a="material" style="${btn(true)}">${t("Leer melden")}</button></div>` : ""}
      ${!pts.length && !d.a && !d.v ? `<div>${t("Für diese Wohnung sind keine Prüfpunkte eingerichtet.")}</div>` : ""}
      <div style="display:flex;justify-content:flex-end"><button data-a="zu" style="${btn(false)}">${t("Schließen")}</button></div></div>`;
    wrap.querySelectorAll("[data-pt]").forEach((b) => b.addEventListener("click", async () => {
      const files = await pickPhotos(true);
      if (!files.length) return;
      b.disabled = true; b.textContent = "⏳";
      try {
        const names = await uploadPhotos(hass, entryId, files);
        await card.store.ws("smoobu/fotos/set", { entry_id: entryId, aktion: "punkt", reinigung: key, punkt: b.dataset.pt, fotos: names }, { cache: false });
        toast(t("Gespeichert")); draw();
      } catch (e) { toast(`${t("Fehler")}: ${e?.message || e}`); b.disabled = false; }
    }));
    wrap.querySelectorAll("[data-tick]").forEach((cb) => cb.addEventListener("change", async () => {
      cb.disabled = true;
      try { await card.store.ws("smoobu/fotos/set", { entry_id: entryId, aktion: "haken", reinigung: key, punkt: cb.dataset.tick, erledigt: cb.checked }, { cache: false }); draw(); }
      catch (e) { cb.checked = !cb.checked; cb.disabled = false; toast(`${t("Fehler")}: ${e?.message || e}`); }
    }));
    wrap.querySelector('[data-a="material"]')?.addEventListener("click", async (ev) => {
      const material = [...wrap.querySelectorAll("[data-mat]:checked")].map((x) => x.dataset.mat);
      if (!material.length) { toast(t("Bitte mindestens ein Material wählen")); return; }
      ev.target.disabled = true;
      try {
        await card.store.ws("smoobu/fotos/set", { entry_id: entryId, aktion: "material", reinigung: key, material, text: wrap.querySelector('[data-k="mattxt"]')?.value || "" }, { cache: false });
        toast(t("Gemeldet – danke!")); draw();
      } catch (e) { ev.target.disabled = false; toast(`${t("Fehler")}: ${e?.message || e}`); }
    });
    wrap.querySelector('[data-a="afoto"]')?.addEventListener("click", async () => {
      const files = await pickPhotos(true);
      if (!files.length) return;
      const txt = wrap.querySelector('[data-k="txt"]')?.value || "", kat = wrap.querySelector('[data-k="kat"]')?.value;
      try { st.fotosA = [...st.fotosA, ...(await uploadPhotos(hass, entryId, files))].slice(0, 10); } catch (e) { toast(`${t("Fehler")}: ${e?.message || e}`); }
      await draw();
      wrap.querySelector('[data-k="txt"]').value = txt; if (kat) wrap.querySelector('[data-k="kat"]').value = kat;
    });
    wrap.querySelector('[data-a="melden"]')?.addEventListener("click", async (ev) => {
      const text = wrap.querySelector('[data-k="txt"]').value.trim(), kategorie = wrap.querySelector('[data-k="kat"]').value;
      if (!text && !st.fotosA.length) { toast(t("Bitte Text oder Foto angeben")); return; }
      ev.target.disabled = true;
      try {
        await card.store.ws("smoobu/fotos/set", { entry_id: entryId, aktion: "melden", reinigung: key, kategorie, text, fotos: st.fotosA }, { cache: false });
        st.fotosA = []; toast(t("Gemeldet – danke!")); draw();
      } catch (e) { ev.target.disabled = false; toast(`${t("Fehler")}: ${e?.message || e}`); }
    });
    wrap.querySelector('[data-a="zu"]').addEventListener("click", () => { wrap.remove(); card._reload?.(); });
  };
  document.body.appendChild(wrap);
  wrap.innerHTML = `<div style="background:${p.surf};padding:20px;border-radius:16px">…</div>`;
  try { await draw(); } catch (e) { wrap.remove(); toast(`${t("Fehler")}: ${e?.message || e}`); }
}
class SmoobuCleaningCard extends SmoobuCard {
  static defaults = { title: "Reinigung", days: 30 };
  static initialState = () => ({ filter: null });
  static css = `
    .day { margin: 14px 0 6px; font-size: .8rem; font-weight: 700; letter-spacing: .04em; text-transform: uppercase; color: var(--sm-muted);
      display: flex; gap: 8px; align-items: center; }
    .day.today { color: var(--sm-accent); }
    .cl { display: grid; grid-template-columns: 4px minmax(0, 1fr) auto; gap: 12px; align-items: center; padding: 10px 12px 10px 0;
      border: 1px solid var(--sm-line); border-radius: var(--sm-rs); margin-bottom: 6px; background: var(--sm-surf); }
    .cl .bar { align-self: stretch; border-radius: var(--sm-rs) 0 0 var(--sm-rs); background: var(--sm-line); }
    .cl.mine .bar { background: var(--sm-accent); } .cl.free .bar { background: var(--sm-warn); }
    .cl.done { opacity: .8; } .cl.done .bar { background: var(--sm-good); }
    .cl.late:not(.done) { border-color: var(--sm-bad); } .cl.late:not(.done) .bar { background: var(--sm-bad); }
    .cl .t { font-weight: 650; display: flex; gap: 8px; flex-wrap: wrap; align-items: baseline; }
    .cl .s { font-size: .86rem; color: var(--sm-muted); margin-top: 2px; }
    .cl .s.wx { color: var(--sm-warn); font-weight: 600; }
    .cl .a { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; justify-content: flex-end; }
    .cl .dur { display: inline-flex; align-items: center; gap: 4px; } .cl .dur input { width: 68px; font: inherit; font-size: .85rem; padding: 4px 6px;
      border-radius: 8px; border: 1px solid var(--sm-line); background: var(--sm-surf); color: var(--sm-ink); }
    .cl select { font: inherit; font-size: .85rem; padding: 4px 8px; border-radius: 999px; border: 1px solid var(--sm-line);
      background: var(--sm-surf); color: var(--sm-ink); max-width: 170px; }
    @media (max-width: 620px) { .cl { grid-template-columns: 4px minmax(0, 1fr); } .cl .a { grid-column: 2; justify-content: flex-start; } }
  `;
  async load() {
    const r = await this.store.ws("smoobu/cleaning/get", this.target, { cache: false });
    // v1.22.0b1 (BETA): Foto-Dokumentation an? (je Konto; die Reinigungsliste kann mehrere Konten enthalten)
    const entries = [...new Set((r.reinigungen || []).map((x) => x.entry_id))];
    r._fotos = Object.fromEntries(await Promise.all(entries.map(async (e) => [e, await this.store.ws("smoobu/fotos/get", { entry_id: e }, { cache: false }).catch(() => null)])));
    return r;
  }
  body(r) {
    const s = this._state;
    const me = r.ich;
    const filter = s.filter || (r.darf_zuweisen ? "alle" : "fuer_mich");
    const limit = iso(addDays(D(r.heute), this._config.days));
    // Vergangene nur, solange nicht erledigt (vergessen?) – außer im Filter „Erledigt“
    const base = r.reinigungen.filter((x) => x.tag <= limit && (filter === "erledigt" ? x.status === "erledigt" : x.status !== "erledigt"));
    const pick = {
      fuer_mich: (x) => x.zugewiesen === me || (!x.zugewiesen && r.darf_uebernehmen),
      offen: (x) => !x.zugewiesen,
      alle: () => true,
      erledigt: () => true,
    }[filter];
    const list = base.filter(pick);
    if (filter === "erledigt") list.reverse();
    const open = r.reinigungen.filter((x) => x.status !== "erledigt" && x.tag <= limit);
    const free = open.filter((x) => !x.zugewiesen).length;
    const mine = open.filter((x) => x.zugewiesen === me).length;
    const users = r.benutzer || [];
    const userOpts = (x) => `<option value="">${t("– niemand –")}</option>${users.map((u) =>
      `<option value="${esc(u.id)}" ${x.zugewiesen === u.id ? "selected" : ""}>${esc(u.name)}${u.handy ? "" : " ⚠"}</option>`).join("")}`;
    const pers = (n) => (n ? plural(n, t("Person"), t("Personen")) : "");
    const guest = (name, n, dog, nights) => [name ? esc(name) : "", pers(n), nights ? plural(nights, t("Nacht"), t("Nächte")) : ""].filter(Boolean).join(", ") + (dog ? " 🐕" : "");
    const row = (x) => {
      const n = x.naechste;
      // v1.20.0: geplanter Reinigungstag (`tag`); `datum` bleibt der Abreisetag
      const late = x.tag < r.heute;
      const later = x.tag !== x.datum;
      const cls = ["cl", x.status === "erledigt" ? "done" : "", x.zugewiesen === me ? "mine" : "", !x.zugewiesen ? "free" : "", late ? "late" : ""].join(" ");
      const next = x.wechsel ? `<div class="s wx">🔄 ${t("Gästewechsel")}: ${t("Anreise")} ${uhr(n.check_in)} · ${guest(n.vorname, n.personen, n.hund)}</div>`
        : n ? `<div class="s">${n.sperre ? `${t("Danach gesperrt ab")} ${fdowLong(n.datum)}` : `${t("Nächste Anreise")} ${fdowLong(n.datum)} ${uhr(n.check_in)} · ${guest(n.vorname, n.personen, n.hund)}`}</div>`
          : `<div class="s">${t("Danach keine Anreise geplant")}</div>`;
      const prep = n?.vorbereiten ? `<div class="s">🛏 ${t("Vorbereiten")}: ${esc(n.vorbereiten)}${beta("stammgast_vorlieben")}</div>` : "";
      const who = x.zugewiesen ? `<span class="badge ${x.zugewiesen === me ? "good" : ""}">👤 ${esc(x.zugewiesen === me ? t("Du") : x.zugewiesen_name || "?")}</span>`
        : `<span class="badge warn">${t("nicht zugewiesen")}</span>`;
      const done = x.status === "erledigt";
      const acts = [];
      if (!done && r.darf_zuweisen) acts.push(`<select data-assign="${esc(x.key)}" data-entry="${esc(x.entry_id)}" title="${t("Zuweisen")}">${userOpts(x)}</select>`);
      else acts.push(who);
      if (!done && r.darf_uebernehmen && !x.zugewiesen) acts.push(`<button class="btn flat" data-cl="uebernehmen" data-key="${esc(x.key)}" data-entry="${esc(x.entry_id)}">${t("Übernehmen")}</button>`);
      if (!done && x.zugewiesen === me) acts.push(`<button class="lnk" data-cl="abgeben" data-key="${esc(x.key)}" data-entry="${esc(x.entry_id)}">${t("Abgeben")}</button>`);
      const mayDone = r.darf_zuweisen || !x.zugewiesen || x.zugewiesen === me;
      // v1.20.0: Reinigungstag planen (nur „Reinigung zuweisen“) – Grenzen kommen aus dem Backend
      if (!done && r.darf_zuweisen) acts.push(`<label class="dur" title="${t("Reinigungstag (bis zur nächsten Anreise; später = Nächte dazwischen in Smoobu sperren)")}">📅<input type="date"
        data-plan="${esc(x.key)}" data-entry="${esc(x.entry_id)}" data-abreise="${esc(x.datum)}" min="${esc(x.planbar_von)}" max="${esc(x.planbar_bis)}" value="${esc(x.tag)}" style="width:140px">${beta("reinigung_planen")}</label>`);
      // v1.19.0: tatsächliche Reinigungszeit je Reinigung buchen (leer = Standard)
      if (mayDone) acts.push(`<label class="dur" title="${t("Reinigungszeit (leer = Standard)")}"><input type="number" data-cmin="${esc(x.key)}" data-entry="${esc(x.entry_id)}"
        min="1" max="600" step="5" value="${x.minuten ?? ""}" placeholder="${x.standard_minuten_person || r.standard_minuten || 60}"><span class="unit">min</span></label>`);
      const fo = r._fotos?.[x.entry_id];
      if ((mayDone || r.darf_zuweisen) && fo && (fo.a || fo.b || fo.v)) acts.push(`<button class="btn flat" data-foto="${esc(x.key)}" data-entry="${esc(x.entry_id)}" data-title="${esc(fdowLong(x.datum))}" title="${esc(t("Foto-Dokumentation"))}">📸</button>`);
      if (mayDone) acts.push(done
        ? `<button class="lnk" data-cl="offen" data-key="${esc(x.key)}" data-entry="${esc(x.entry_id)}">↺ ${t("Wieder offen")}</button>`
        : `<button class="btn" data-cl="erledigt" data-key="${esc(x.key)}" data-entry="${esc(x.entry_id)}">✓ ${t("Erledigt")}</button>`);
      return `<div class="${cls}"><span class="bar"></span><div>
          <div class="t">${later ? `📅 ${t("Abreise am")} ${fdowLong(x.datum)}` : `${t("ab")} ${uhr(x.check_out)}`}${x.kuerzel && this.multi ? codeTag(x.kuerzel) : ""}
            <span class="sub">${t("Abreise")}: ${guest(x.vorname, x.personen, x.hund, x.naechte)}</span></div>
          ${next}${prep}
          ${x.gesperrt_bis ? `<div class="s">🔒 ${t("In Smoobu gesperrt bis einschließlich")} ${fdowLong(iso(addDays(D(x.gesperrt_bis), -1)))}</div>` : ""}
          ${done ? `<div class="s">✓ ${t("erledigt von")} ${esc(x.erledigt_von || "?")}${x.erledigt_um ? `, ${fdate(x.erledigt_um)} ${String(x.erledigt_um).slice(11, 16)}` : ""} · ${num(x.minuten || x.standard_minuten_person || r.standard_minuten || 60)} min${x.minuten ? "" : ` (${t("Standard")})`}</div>` : ""}
          ${late && !done ? `<div class="s" style="color:var(--sm-bad)">${t("Noch nicht abgehakt")}</div>` : ""}
        </div><div class="a">${acts.join("")}</div></div>`;
    };
    let html = "", day = null;
    for (const x of list) {
      if (x.tag !== day) {
        day = x.tag;
        const rel = nightsBetween(r.heute, day);
        html += `<div class="day ${rel === 0 ? "today" : ""}">${fdowLong(day)}${rel >= 0 && rel <= 1 ? ` · ${daysWord(rel)}` : ""}</div>`;
      }
      html += row(x);
    }
    const noPhone = r.darf_zuweisen && users.some((u) => !u.handy)
      ? `<div class="sub" style="margin-top:10px">⚠ = ${t("kein Handy für Pushes hinterlegt (Einstellungen → Reinigung & Zugang)")}</div>` : "";
    // v1.21.0b2 (BETA): eigene Arbeitszeiten/Abwesenheiten pflegen (wirkt auf das Anbieten offener Reinigungen)
    const myTimes = r.darf_uebernehmen ? `<button class="btn flat" data-mytimes title="${esc(t("Arbeitszeiten und Abwesenheiten"))}">🕒 ${t("Meine Zeiten")}</button>${beta("arbeitszeiten")}` : "";
    return `<div class="head"><h2>🧹 ${esc(t(this._config.title || "Reinigung"))}${neuBadge("neu-reinigung")}</h2>${myTimes}
        ${mine ? `<span class="badge good">${t("Für dich")}: ${num(mine)}</span>` : ""}
        ${free ? `<span class="badge warn">${t("Nicht zugewiesen")}: ${num(free)}</span>` : ""}
        ${/* v1.20.0b4: Fokus-Benutzer (Reinigung) kommen sonst nicht ins Profil – Passwort selbst ändern (HA erzwingt das nicht) */ ""}
        ${window.__smoobuFocus?.aktiv ? `<span class="grow"></span><button class="btn" data-pw title="${esc(t("Passwort ändern"))}">🔑 ${t("Passwort ändern")}</button>` : ""}</div>
      <div class="seg" role="group">${CLEAN_FILTERS.filter(([k]) => k !== "fuer_mich" || r.darf_uebernehmen)
        .map(([k, l]) => `<button data-cf="${k}" aria-pressed="${filter === k}">${t(l)}</button>`).join("")}</div>
      ${html || `<div class="done" style="margin-top:14px">✓ ${t(filter === "erledigt" ? "Noch keine erledigten Reinigungen." : "Keine Reinigungen.")}</div>`}
      ${noPhone}
      <div class="sub" style="margin-top:10px">${t("Nächste")} ${this._config.days} ${t("Tage")}${list.some((x) => !x.name_voll) ? ` · ${t("Vom Gast nur der Vorname")}` : ""}</div>`;
  }
  bind(root) {
    root.querySelectorAll("[data-cf]").forEach((b) => b.addEventListener("click", () => this.setState({ filter: b.dataset.cf })));
    root.querySelector("[data-mytimes]")?.addEventListener("click", async () => {
      const entryId = this._data?.reinigungen?.[0]?.entry_id || this.store.info?.wohnungen?.[0]?.entry_id;
      if (!entryId) return;
      try {
        const r = await this.store.ws("smoobu/cleaning/times/get", { entry_id: entryId }, { cache: false });
        await timesDialog(this.store, entryId, null, "", r.zeiten?.[r.ich]);
      } catch (e) { toast(`${t("Fehler")}: ${t(e?.message || String(e))}`); }
    });
    root.querySelector("[data-pw]")?.addEventListener("click", () => {
      history.pushState(null, "", "/profile/security");
      window.dispatchEvent(new CustomEvent("location-changed", { detail: { replace: false } }));
    });
    const send = async (el, aktion, extra = {}) => {
      el.disabled = true;
      try {
        await this.store.ws("smoobu/cleaning/set", { entry_id: el.dataset.entry, key: el.dataset.key || el.dataset.assign, aktion, ...extra }, { cache: false });
        toast(aktion === "erledigt" ? `✓ ${t("Erledigt")}` : aktion === "zuweisen" ? t("Zugewiesen") : aktion === "dauer" ? t("Reinigungszeit gespeichert")
          : aktion === "planen" ? t("Reinigungstag gespeichert") : t("Gespeichert"));
        this._reload();
      } catch (e) {
        el.disabled = false;
        // v1.22.0b1: Pflicht-Fotos fehlen → gleich den Foto-Dialog öffnen
        if (e?.code === "fotos_fehlen") { toast(t("Erst die Pflicht-Fotos der Prüfpunkte machen")); photoDialog(this, el.dataset.entry, el.dataset.key); return; }
        toast(`${t("Fehler")}: ${t(e?.message || String(e))}`);
      }
    };
    root.querySelectorAll("[data-foto]").forEach((b) => b.addEventListener("click", () => photoDialog(this, b.dataset.entry, b.dataset.foto, b.dataset.title)));
    root.querySelectorAll("[data-cl]").forEach((b) => b.addEventListener("click", () => send(b, b.dataset.cl)));
    root.querySelectorAll("[data-assign]").forEach((sel) => sel.addEventListener("change", () => send(sel, "zuweisen", { benutzer_id: sel.value || null })));
    // v1.20.0: Reinigungstag – leer = zurück auf den Abreisetag
    root.querySelectorAll("[data-plan]").forEach((inp) => inp.addEventListener("change", () => {
      inp.dataset.key = inp.dataset.plan;
      send(inp, "planen", { datum: inp.value || null });
    }));
    root.querySelectorAll("[data-cmin]").forEach((inp) => inp.addEventListener("change", () => {
      inp.dataset.key = inp.dataset.cmin;
      send(inp, "dauer", { minuten: inp.value === "" ? null : Number(inp.value) });
    }));
  }
  getCardSize() { return 8; }
}

// ===========================================================================
// Fokus-Modus (v1.19.0b7, Wunsch Betreiber 21.11.2026)
// Benutzer einer Fokus-Rolle (Einstellungen → Benutzer & Rechte) sehen in HA nur Smoobu: Seitenleiste und
// Menüs (Suche, Assist, Drei-Punkte) werden ausgeblendet, jede andere Seite (andere Dashboards, Verlauf,
// Energie …) leitet auf die Startseite der Rolle um. Zentral eingestellt – kein Eingriff am Gerät nötig.
// Läuft auf jeder HA-Seite, weil die Integration diese Datei global lädt (frontend.add_extra_js_url).
// Grenze: reine Oberflächen-Sperre. Über die HA-API bleibt ein Benutzer technisch Benutzer; die Smoobu-Daten
// prüft weiterhin der Server. Admins sind nie betroffen.
// ===========================================================================
const FOCUS_DOCK_KEY = "smoobu_focus_dock"; // merkt, dass wir die Seitenleiste ausgeblendet haben (zum Zurücksetzen)
const FOCUS_CSS = {
  main: "ha-sidebar{display:none!important}",
  root: "ha-menu-button,.action-items,ha-button-menu{display:none!important}",
};
const Focus = {
  state: null, started: false,
  wait(fn, ms = 30000) {
    return new Promise((res) => {
      const t0 = Date.now();
      const tick = () => { const v = fn(); if (v) return res(v); if (Date.now() - t0 > ms) return res(null); setTimeout(tick, 250); };
      tick();
    });
  },
  async start() {
    if (this.started) return;
    this.started = true;
    const ha = await this.wait(() => document.querySelector("home-assistant"));
    const hass = ha && await this.wait(() => (ha.hass?.connection && ha.hass?.user ? ha.hass : null));
    if (!hass) return;
    let r = null;
    if (!hass.user.is_admin) {
      try { r = await hass.connection.sendMessagePromise({ type: "smoobu/focus" }); } catch (e) { r = null; }
    }
    if (!r?.aktiv) return this.release(ha);
    this.state = r;
    window.__smoobuFocus = r;
    // Seitenleiste dauerhaft ausblenden (HA-eigene Einstellung „always_hidden“, merkt sich das Gerät)
    try { localStorage.setItem(FOCUS_DOCK_KEY, "1"); } catch (e) { /* ohne Speicher: nur CSS */ }
    ha.dispatchEvent(new CustomEvent("hass-dock-sidebar", { detail: { dock: "always_hidden" }, bubbles: true, composed: true }));
    const guard = () => setTimeout(() => this.guard(), 0);
    window.addEventListener("location-changed", guard);
    window.addEventListener("popstate", guard);
    setInterval(() => { this.guard(); this.style(ha); }, 700);
    this.guard();
    this.style(ha);
  },
  // Nicht (mehr) im Fokus: von uns ausgeblendete Seitenleiste wieder zeigen
  release(ha) {
    let mine = false;
    try { mine = localStorage.getItem(FOCUS_DOCK_KEY) === "1"; localStorage.removeItem(FOCUS_DOCK_KEY); } catch (e) { mine = false; }
    if (mine && ha) ha.dispatchEvent(new CustomEvent("hass-dock-sidebar", { detail: { dock: "docked" }, bubbles: true, composed: true }));
  },
  allowed(path) { return (this.state?.erlaubt || []).some((p) => path === p || path.startsWith(p)); },
  guard() {
    if (!this.state || this.allowed(location.pathname)) return;
    history.replaceState(null, "", this.state.start);
    window.dispatchEvent(new CustomEvent("location-changed", { detail: { replace: true } }));
  },
  inject(root, id, css) {
    if (!root || root.getElementById?.(id)) return;
    const st = document.createElement("style");
    st.id = id; st.textContent = css;
    root.appendChild(st);
  },
  // CSS in die Shadow-Roots von HA (Hauptlayout und Lovelace-Kopfzeile) setzen – idempotent, alle 0,7 s
  style(ha) {
    const main = ha.shadowRoot?.querySelector("home-assistant-main");
    this.inject(main?.shadowRoot, "smoobu-focus-main", FOCUS_CSS.main);
    const panel = main?.shadowRoot?.querySelector("partial-panel-resolver")?.querySelector("ha-panel-lovelace");
    this.inject(panel?.shadowRoot?.querySelector("hui-root")?.shadowRoot, "smoobu-focus-root", FOCUS_CSS.root);
  },
};
Focus.start();

// ===========================================================================
// Registrierung
// ===========================================================================
const CARDS = [
  ["smoobu-header-card", SmoobuHeaderCard, "Smoobu Kopfleiste", "Seiten-Navigation, Wohnungsauswahl und Hell/Dunkel/System"],
  ["smoobu-overview-card", SmoobuOverviewCard, "Smoobu Übersicht", "Status, Gäste, Kennzahlen, Lücken, offene Zahlungen"],
  ["smoobu-timeline-card", SmoobuTimelineCard, "Smoobu Belegungsplan", "Belegung mit Preisen und Mindestaufenthalt; sperren und Preise setzen"],
  ["smoobu-bookings-card", SmoobuBookingsCard, "Smoobu Buchungen", "Buchungsliste mit Suche, Filtern, Summen und CSV-Export"],
  ["smoobu-analytics-card", SmoobuAnalyticsCard, "Smoobu Finanzen", "Umsatz, Kosten und Kennzahlen je Kanal, frei filterbar mit Vergleich"],
  ["smoobu-stats-card", SmoobuStatsCard, "Smoobu Statistik", "Analyse-Werkbank: Kennzahlen mit Vergleich, Buchungstempo mit Prognose, Saison-Matrix"],
  ["smoobu-inbox-card", SmoobuInboxCard, "Smoobu Posteingang", "Nachrichten der Gäste lesen und beantworten"],
  ["smoobu-assistant-card", SmoobuAssistantCard, "Smoobu Assistent", "KI-Assistent: Wissensdatenbank, Lernbeispiele, Vorschläge"],
  ["smoobu-cleaning-card", SmoobuCleaningCard, "Smoobu Reinigung", "Reinigungsboard: Reinigungen je Abreise zuweisen, übernehmen und abhaken"],
  ["smoobu-settings-card", SmoobuSettingsCard, "Smoobu Einstellungen", "Benachrichtigungen, KI-Assistent, Provisionen und Abruf direkt im Dashboard ändern"],
];
for (const [tag, cls] of CARDS) if (!customElements.get(tag)) customElements.define(tag, cls);
if (!customElements.get("smoobu-booking-dialog")) customElements.define("smoobu-booking-dialog", SmoobuBookingDialog);
window.customCards = window.customCards || [];
for (const [type, , name, description] of CARDS) {
  if (!window.customCards.some((c) => c.type === type)) window.customCards.push({ type, name, description, preview: false });
}
console.info(`%c SMOOBU-CARDS %c ${SMOOBU_CARDS_VERSION} `, "background:#17211D;color:#fff;padding:2px 4px;border-radius:3px 0 0 3px",
  "background:#2F6B4F;color:#fff;padding:2px 4px;border-radius:0 3px 3px 0");
