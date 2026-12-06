# CLAUDE.md – Anweisungen für die Arbeit an MeinKamerad

MeinKamerad ist eine statische Hilfe-Website für Soldaten der Bundeswehr: Besoldung, Netto, DuZ, Urlaub, Beförderung, Dienstgrade, militärische Symbole, Lagekarte, Skizzen, Geländesandkasten, Lernen, Checklisten und Assessment. Live unter https://xva1n.github.io/Website/. Details zu jedem Bereich stehen in der `README.md`.

## Sprache und Umgang

- Mit dem Nutzer **auf Deutsch** sprechen: kurz, klar, ohne Fachjargon. Er testet meist auf dem **iPhone**.
- Erst bauen, dann zeigen: Bei Gestaltungsfragen (Symbole, Layout) mehrere Vorschläge als Bild zeigen und wählen lassen.
- Ehrlich berichten: Was nicht getestet wurde (z. B. iPhone, Mail-App), auch so sagen.
- Rechtliche und dienstliche Werte (Besoldung, SLV, A-1340/49, EStG, SVG) **nie aus dem Gedächtnis erfinden**. Nur mit Quelle und Fundstelle eintragen; wenn die Quelle nicht erreichbar ist, nachfragen. Angaben des Nutzers übernehmen und als solche kennzeichnen.
- Begriffe: „Militärische Symbole“ (nicht „Taktische Zeichen“), Besoldungsgruppe mit „Z“ bei fester Amtszulage (z. B. „A 7 Z“).

## Inhaltliche Grenzen

- Nur Ausbildung und Übung: **keine echten Lagen, keine VS-NfD-Inhalte**.
- Kein offizielles Angebot der Bundeswehr; nichts so gestalten, dass es amtlich wirkt.
- Persönliche Daten bleiben im Browser (`localStorage`, Schlüssel `meinkamerad-…`). Kein Server, kein Konto, kein Tracking.
- Keine fremden Server beim Laden: Schriften und Bibliotheken liegen in `vendor/` (kein Google Fonts, kein CDN). Externe Dienste nur auf Nutzeraktion (Karten, Ortssuche, Höhendaten) und dann in der **Datenschutzerklärung** (`index.html`, Ansicht `datenschutz`) ergänzen.
- Bilder nur mit passender Lizenz und Quellenangabe (siehe Lexikon).
- Impressum-Angaben stehen in `daten.js` unter `betreiber` und werden nur vom Nutzer gefüllt, nie erfunden.

## Technik

- Reines HTML/CSS/JS ohne Build. Skripte `js/00-…` bis `js/29-…` werden in `index.html` in fester Reihenfolge geladen; alles liegt im globalen Bereich.
- Alle Beträge und Stände nur in `daten.js`.
- **Neue Ansicht anlegen** (`js/01-grundlagen.js`): in `VIEWS` eintragen, in beide Listen in `show()` aufnehmen, `if (v === 'x' && typeof zeigeX === 'function') zeigeX();` ergänzen; am Ende des eigenen Skripts `if (aktuelleAnsicht === 'x') zeigeX();`. In `style.css` bei Bedarf `.tskbox` und `#rechtsstand` für die Ansicht ausblenden. Kachel auf der Startseite in `CK_BEREICHE` (`js/24-cockpit.js`).
- **Service Worker:** Bei jeder Änderung `VERSION` in `sw.js` hochzählen (`meinkamerad-vNN`); neue Dateien in `DATEIEN` aufnehmen.
- Farben nur über die Variablen in `:root` (hell und dunkel gepflegt). Mobil zuerst, unten schwebende Leiste beachten (genug Abstand unten).
- Vollbild-Werkzeuge (Skizze, Sandkasten, Lagekarte) folgen demselben Muster: Übersicht → bildschirmfüllende Ansicht mit Leiste unten und Blättern statt Scrollen.
- Hilfsfunktionen: `esc()`, `$()`, `inlineAbfrage()` (statt prompt/confirm), `msLaden()` (Download), `kalenderAusgeben()` / `kalenderDatei()` (.ics, auf dem iPhone direkt in den Kalender, `js/26-kalender.js`), `datumLesen/datumSetzen/datumWert` (Datum eintippen), `bgMitZ()`, `weitergeben()` (Link, Einbetten, PowerPoint; `js/28-teilen.js`), `pptxBauen()` (`js/29-pptx.js`).
- Dateien mit JavaScript-Inhalt über das Write-Werkzeug anlegen und dann mit Python/Node verarbeiten (lange Heredocs mit JS werden von der Bash-Prüfung teils abgelehnt).

## Tests

- Lokal: `python3 -m http.server 8765` im Projektordner, dann `node werkzeuge/<name>-test.js <Ausgabeordner>` (Playwright, Chromium ist vorinstalliert). Jeder Test endet mit „Alle Prüfungen bestanden“.
- Für neue Funktionen einen Test in `werkzeuge/` anlegen; vor dem Merge die betroffenen und die zentralen Tests laufen lassen (`start-test`, `fuss-test`, ggf. `lage-test`, `befoerderung-test`, `sandkasten-test`).
- Ergebnis immer auch als Bildschirmfoto ansehen (390 × 844), hell und dunkel, bevor es dem Nutzer gezeigt wird.

## Ablauf nach jeder fertigen Änderung (vom Nutzer so gewünscht)

1. Auf dem Arbeitszweig committen und pushen (Zweig wie in der Sitzung vorgegeben, bisher `claude/project-data-transfer-6re6cs`).
2. Pull Request nach `main` anlegen und **selbst mergen** (der Nutzer möchte nicht selbst mergen). GitHub nur über `gh api` (REST), z. B. `gh api repos/xVA1N/Website/pulls …` und `gh api -X PUT …/pulls/<n>/merge -f merge_method=merge -f sha=<40-stelliger sha>`.
3. Deployment „Website veröffentlichen“ (GitHub Pages) abwarten und prüfen.
4. Arbeitszweig auf `origin/main` zurücksetzen und mit `--force-with-lease` pushen.
5. Falls vorhanden: das Artefakt „MeinKamerad“ mit den geänderten Dateien aktualisieren (HTML = `index.html` plus `<meta name="claude:viewport-fit-sides" content="cover">`).
6. Dem Nutzer kurz auf Deutsch berichten: was neu ist, wo er es findet, was getestet wurde und was nicht. Bei iPhone-Problemen an Neuladen bzw. App neu öffnen erinnern.

## Offene Punkte

Stehen in der `README.md` unter „Offene Punkte“ (u. a. Apple Kalender, Dienstzeitende SaZ, Netto-Abgleich mit echter Abrechnung, Lexikon-Bilder, Impressum-Angaben).
