# Tanzkalender Bayreuth und Umgebung

Statische Webseite (GitHub Pages):

- `index.html` – **Kalender** mit Monatsansicht, Filter und Liste der nächsten Termine (inkl. Ablaufplan)
- `angebot.html` – **Angebot**: Salsa Abend, Fiesta Latina, Tanzkurs, Externe Veranstaltungen
- `team.html` – **Über uns**: Sven, Jessica und Jonny
- `team-bereich.html` – **Team-Bereich** mit Termin-Assistent (Link unten in der Fußzeile)

## Termine eintragen – Termin-Assistent

1. Unten auf der Seite auf **Team-Bereich** klicken.
2. Mit Name und Zugangsschlüssel anmelden (einmalig pro Gerät).
3. Der Assistent fragt alles ab: Art, Titel, Datum, Uhrzeit, Ort, Ablaufplan, Beschreibung.
4. Vorschau prüfen → **Speichern & veröffentlichen**. Nach ca. 1–2 Minuten ist der Termin online.

Ändern und Löschen funktioniert genauso über den Assistenten.

### Zugangsschlüssel erstellen (macht der/die Verwalter:in, einmal pro Person)

1. Auf GitHub: **Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token**
2. Name: z. B. `Tanzkalender – Jessica`, Ablaufdatum z. B. 1 Jahr
3. **Repository access:** *Only select repositories* → `Tanzkalender`
4. **Permissions → Repository permissions → Contents:** *Read and write*
5. Token erzeugen und der Person privat schicken (nicht in Gruppen-Chats posten).

Ein Schlüssel kann jederzeit auf derselben GitHub-Seite gelöscht werden – dann kann die Person nichts mehr ändern.

## Technisches

- Alle Termine stehen in `assets/termine.json` (`ablaufStandard` = Standard-Ablaufplan, `termine` = Liste).
- Der Kalender lädt die Datei ohne Browser-Zwischenspeicher, neue Termine sind also sofort nach der Veröffentlichung sichtbar.
- Bei Änderungen an CSS/JS die Versionsnummer `?v=…` in den HTML-Dateien erhöhen, damit Browser die neuen Dateien laden.
