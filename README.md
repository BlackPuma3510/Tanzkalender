# Tanzkalender Bayreuth und Umgebung

Statische Webseite (GitHub Pages):

- `index.html` – **Kalender** mit Monatsansicht, Filter und Liste der nächsten Termine (inkl. Ablaufplan)
- `angebot.html` – **Angebot**: Salsa Abend, Fiesta Latina, Tanzkurs, Externe Veranstaltungen
- `team.html` – **Über uns**: Sven, Jessica und Jonny
- `team-bereich.html` – **Team-Bereich** mit Termin-Assistent (Link unten in der Fußzeile)

## Termine eintragen – Termin-Assistent

1. Unten auf der Seite auf **Team-Bereich** klicken.
2. Mit E-Mail und Passwort anmelden (bleibt auf dem Gerät gespeichert).
3. Der Assistent fragt alles ab: Art, Titel, Datum, Uhrzeit, Ort, Ablaufplan, Beschreibung.
4. Vorschau prüfen → **Speichern & veröffentlichen**. Der Termin ist sofort online.

Ändern und Löschen funktioniert genauso über den Assistenten.

Alternativ gibt es oben den Reiter **📝 Formular**: alles auf einer Seite ausfüllen, mit Live-Vorschau.

**Wiederholungen:** Einmalig, jede Woche, alle 2 Wochen oder jeden Monat am gleichen Wochentag (z. B. „jeden 2. Freitag“), bis zu einem Enddatum (max. 60 Termine). Jeder Termin einer Serie ist ein eigener Eintrag mit gemeinsamer `serie`-ID. Beim Ändern oder Löschen kann man wählen: nur diesen Termin oder diesen und alle folgenden.

## Firebase (Anmeldung + Datenbank)

Projekt: `tanzkalender-163d7` – https://console.firebase.google.com/project/tanzkalender-163d7

- **Authentication:** Anmeldung per E-Mail/Passwort. Konten werden in der Konsole unter *Authentication → Nutzer* angelegt.
- **Firestore:** Sammlung `termine` (alle Termine) und `team` (wer Termine bearbeiten darf).
- **Sicherheitsregeln:** stehen in `firestore.rules` und werden in der Konsole unter *Firestore → Regeln* eingefügt.

### Neues Teammitglied freischalten

1. *Authentication → Nutzer → Nutzer hinzufügen* (E-Mail + Start-Passwort).
2. Die **Nutzer-UID** kopieren (meldet sich die Person an, zeigt der Team-Bereich die UID auch an).
3. *Firestore → Daten → Sammlung `team` → Dokument hinzufügen*: Dokument-ID = UID, Feld `name` (string) = Vorname.

Zugang entziehen: Dokument in `team` löschen (oder Konto in Authentication deaktivieren).

## Technisches

- Die Termine kommen aus Firestore. `assets/termine.json` ist nur noch eine Sicherung, die angezeigt wird, falls Firebase nicht erreichbar ist.
- Der Standard-Ablaufplan steht in `assets/admin.js` (`ABLAUF_STANDARD`).
- Bei Änderungen an CSS/JS die Versionsnummer `?v=…` in den HTML-Dateien erhöhen, damit Browser die neuen Dateien laden.
