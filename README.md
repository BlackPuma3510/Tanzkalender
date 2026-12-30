# Latin-Tanzkalender Bayreuth und Umgebung

Statische Webseite (GitHub Pages):

- `index.html` – **Kalender** mit Monatsansicht, Filter und Liste der nächsten Termine (inkl. Ablaufplan)
- `angebot.html` – **Angebot**: Salsa Abend, Fiesta Latina, Tanzkurs (mit allen kommenden Kursen und Kontakt zu Jessica), Externe Veranstaltungen
- `team.html` – **Über uns**: Sven, Jessica und Jonny
- `neu.html` – **Neu hier?**: Fragen und Antworten für alle, die zum ersten Mal kommen (Ort, Eintritt, Auffordern, Alter …)
- `kontakt.html` – **Kontakt**: Kontaktformular (über Form.taxi, Nachrichten kommen in tanzkalender@outlook.de an). Der Formular-Code steht im `action`-Link des Formulars.
- `404.html` – **Fehlerseite** für falsche Adressen (GitHub Pages zeigt sie automatisch). Wichtig beim Umzug auf eine eigene Domain: im `<base href="/Tanzkalender/">` den Pfad auf `/` ändern.
- `team-bereich.html` – **Team-Bereich** mit Termin-Assistent (Link unten in der Fußzeile)

## Termine eintragen – Termin-Assistent

1. Unten auf der Seite auf **Team-Bereich** klicken.
2. Mit E-Mail und Passwort anmelden (bleibt auf dem Gerät gespeichert).
3. Der Assistent fragt alles ab: Art, Titel, Datum, Uhrzeit, Ort, Ablaufplan, Beschreibung.
4. Vorschau prüfen → **Speichern & veröffentlichen**. Der Termin ist sofort online.

Ändern und Löschen funktioniert genauso über den Assistenten.

Alternativ gibt es oben den Reiter **📝 Formular**: alles auf einer Seite ausfüllen, mit Live-Vorschau.
Im Reiter **👥 Wer kommt?** seht ihr, wie viele Leute bei den nächsten Terminen „Bin dabei“ oder „Interessiert“ getippt haben.

**Tanzkurse:** Als Art „Tanzkurs“ eintragen. Dann gibt es zusätzlich (freiwillig) **Niveau** (z. B. Einsteiger) und **Anzahl Abende**; der Preis heißt dann „Kurspreis“. Mehrere Kursabende am besten als **Serie** eintragen (z. B. jede Woche) – auf der Seite „Angebot“ erscheint der Kurs dann als **eine** Karte mit Start, Niveau, Abenden, Preis, allen Terminen und den Knöpfen „Interessiert“ / „Bin dabei“ (gezählt beim ersten Abend). Ohne Angabe bei „Anzahl Abende“ zählt die Seite die Termine der Serie. Ist kein Kurs eingetragen, steht dort ein Hinweis „Der nächste Kurs ist in Planung“. Der Knopf „Kontakt zu Jessica“ führt zur Kontaktseite ihrer Tanzschule (https://www.dance-with-jessi.de/kontakt/) – die Adresse steht in `angebot.html` und für die Kurs-Termine im Kalender in `assets/kalender.js` (`KURS_KONTAKT`).

**Wiederholungen:** Einmalig, jede Woche, alle 2 Wochen oder jeden Monat am gleichen Wochentag (z. B. „jeden 2. Freitag“), bis zu einem Enddatum (max. 60 Termine). Jeder Termin einer Serie ist ein eigener Eintrag mit gemeinsamer `serie`-ID. Beim Ändern oder Löschen kann man wählen: nur diesen Termin oder diesen und alle folgenden.

## Firebase (Anmeldung + Datenbank)

Projekt: `tanzkalender-163d7` – https://console.firebase.google.com/project/tanzkalender-163d7

- **Authentication:** Anmeldung per E-Mail/Passwort. Konten werden in der Konsole unter *Authentication → Nutzer* angelegt.
- **Firestore:** Sammlung `termine` (alle Termine), `teilnahme` (anonyme Zähler „Interessiert“ / „Bin dabei“) und `team` (wer Termine bearbeiten darf).
- **Sicherheitsregeln:** stehen in `firestore.rules` und werden in der Konsole unter *Firestore → Regeln* eingefügt.

### Neues Teammitglied freischalten

1. *Authentication → Nutzer → Nutzer hinzufügen* (E-Mail + Start-Passwort).
2. Die **Nutzer-UID** kopieren (meldet sich die Person an, zeigt der Team-Bereich die UID auch an).
3. *Firestore → Daten → Sammlung `team` → Dokument hinzufügen*: Dokument-ID = UID, Feld `name` (string) = Vorname.

Zugang entziehen: Dokument in `team` löschen (oder Konto in Authentication deaktivieren).

## „Interessiert“ und „Bin dabei“

- Bei **Salsa Abend, Fiesta Latina und Tanzkurs** (nicht bei externen Veranstaltungen) gibt es im Termin-Fenster und bei „Nächster Termin“ zwei Knöpfe. Nach Beginn des Termins verschwinden sie.
- **Anonym:** In Firestore steht pro Termin nur ein Dokument in `teilnahme` (Dokument-ID = Termin-ID) mit zwei Zahlen: `interessiert` und `dabei`. Die Regeln erlauben nur Änderungen um ±1 und nie unter 0.
- Welche Wahl ein Gerät getroffen hat, merkt sich nur der Browser (`tk-teilnahme` im localStorage).
- **Mindestzahl:** Besucher sehen die Zahlen erst ab 10 × „Bin dabei“. Ändern in `assets/teilnahme.js` (`MINDESTZAHL`, je Art einstellbar).
- Code: Daten in `assets/teilnahme.js`, Knöpfe, Zahlen und Texte in `assets/teilnahme-knoepfe.js` (gemeinsam für Kalender und „Angebot“).
- **Team-Übersicht „Wer kommt?“:** dritter Reiter im Team-Bereich. Zeigt alle kommenden eigenen Termine mit „dabei“ und „interessiert“ – immer, auch unter der Mindestzahl. Die Zahlen aktualisieren sich live (Firestore `onSnapshot`), neue Termine erscheinen von selbst. Pro Termin steht dabei, ob Besucher die Zahl schon sehen; der Strich im Balken markiert die Mindestzahl. Code: `assets/wer-kommt.js`.
- Wichtig: Nach Änderungen an `firestore.rules` die Regeln in der Firebase-Konsole neu einfügen und veröffentlichen.

## Sprachen (Deutsch, Englisch, Spanisch)

- Oben rechts im Menü: **DE · EN · ES**. Die Wahl wird gemerkt; ohne Wahl gilt die Sprache des Geräts.
- Link direkt in einer Sprache: `?lang=en` bzw. `?lang=es` anhängen, z. B. `index.html?lang=es`.
- Texte stehen in den HTML-Dateien nebeneinander: `<span data-lang="de">…</span><span data-lang="en">…</span><span data-lang="es">…</span>` – bei Textänderungen bitte alle drei anpassen.
- Kalender-Texte (Monate, Knöpfe, Standard-Ablauf) stehen in `assets/kalender.js` unter `TEXTE` und `UEBERSETZUNG`, die Texte der Tanzkurse auf „Angebot“ in `assets/kurse.js`, die Texte der Knöpfe „Interessiert“ / „Bin dabei“ in `assets/teilnahme-knoepfe.js`.
- Die Niveau-Vorschläge (Einsteiger, Mittelstufe, Fortgeschrittene, Alle Niveaus) werden auf der Seite automatisch übersetzt; frei eingegebene Niveaus erscheinen so, wie das Team sie schreibt.
- Frei eingegebene Termintexte (Titel, Beschreibung) erscheinen so, wie das Team sie schreibt.
- Impressum und Datenschutz sind rechtlich auf Deutsch; in EN/ES steht ein Hinweis dazu. Der Team-Bereich bleibt auf Deutsch.

## Technisches

- Die Termine kommen aus Firestore. `assets/termine.json` ist nur eine Sicherung, die angezeigt wird, falls Firebase nicht erreichbar ist. Sie wird nicht automatisch aktualisiert (Stand: 30.12.2026) und sollte nach größeren Terminänderungen erneuert werden.
- Der Standard-Ablaufplan steht in `assets/admin.js` (`ABLAUF_STANDARD`).
- Beim Ort eines Termins am besten Name + Straße + Stadt eintragen (z. B. „Glashaus, Universitätsstraße, 95447 Bayreuth“). Der Ort wird auf der Seite automatisch zum Karten-Link.
- Der nächste Termin steht nur oben in der großen Karte, nicht noch einmal in der Liste „Weitere Termine“.
- Die Liste zeigt nur den laufenden Monat offen. Jeder spätere Monat ist eine Zeile zum Aufklappen, z. B. „Januar 2027 (2)“.
- Überschriften: Schrift „Bricolage Grotesque“, liegt lokal in `assets/schrift/` (Lizenz: `OFL.txt`). Keine Schriften von fremden Servern laden.
- Im Kalender und in der Legende hat jede Art einen Buchstaben (z. B. S = Salsa Abend). Er steht je Sprache in `assets/kalender.js` unter `kuerzel`.
- Bei Änderungen an CSS/JS die Versionsnummer `?v=…` in den HTML-Dateien erhöhen, damit Browser die neuen Dateien laden.
