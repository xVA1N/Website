# MeinKamerad

Besoldungsrechner für Soldaten: vom Dienstgrad zum Bruttobetrag, mit Familienzuschlag, Stellenzulagen und Auslandsverwendungszuschlag. Nicht amtlich, ohne Gewähr.

## Dateien

| Datei | Inhalt |
| --- | --- |
| `daten.js` | **Alle Beträge und Stand-Angaben.** Die Seite übernimmt sie automatisch an jeder Stelle. Nur diese Datei wird bei einer Besoldungsanpassung geändert. |
| `index.html` | Aufbau der Seite (Überschriften, Felder, Knöpfe). |
| `style.css` | Gestaltung: Farben, Abstände, Schrift (Inter in `vendor/inter/`, Carlito für Skizzen und Sandkasten-Beschriftungen in `vendor/carlito/`, Zahlen in IBM Plex Mono in `vendor/plex/`; alle OFL 1.1 und selbst ausgeliefert, keine Verbindung zu Google Fonts), helles und dunkles Design. |
| `js/` | Die Logik, nach Bereichen aufgeteilt und in dieser Reihenfolge geladen: `01-grundlagen`, `02-dienstgrade`, `03-favoriten`, `04-vergleich`, `05-duz`, `06-netto`, `07-rechner`, `08-ereignisse`, `09-urlaubskartei`, `10-profil`, `11-zeitstrahl`, `12-symbole`, `13-koordinaten`, `14-lage`, `15-start`, `16-foto`, dazu `foto-kern` (nur bei Bedarf geladen). |
| `vendor/` | Fremde Bibliotheken: milsymbol 3.0.4 (MIT) für die militärischen Symbolen, Leaflet 1.9.4 (BSD-2) für die Lagekarte, dazu `app6d-katalog.js` mit allen APP-6D-Einträgen, erzeugt aus stanag-app6 0.2.0 (MIT). Sie werden nur auf diesen Seiten geladen. |
| `manifest.webmanifest`, `sw.js`, `icons/` | Installation als App und Offline-Nutzung. Kommt eine neue Datei hinzu, in `sw.js` die Liste `DATEIEN` ergänzen und `VERSION` hochzählen. |

Die Dateien brauchen keinen Build-Schritt. GitHub Pages veröffentlicht sie so, wie sie im Repository liegen.

## Werte ändern (zum Beispiel bei einer Besoldungsanpassung)

Nur `daten.js` bearbeiten, direkt auf GitHub im Browser:

1. Im Repository auf **`daten.js`** klicken.
2. Oben rechts auf das **Stift-Symbol** („Edit this file“) klicken.
3. Werte ändern, etwa `gueltigAb`, die Grundgehalt-Tabellen oder den Familienzuschlag.
4. **„Commit changes…“** klicken und bestätigen.

Fertig. Alle Stellen der Seite, an denen der Wert vorkommt, zeigen danach den neuen Wert.

Regeln:

- Beträge mit Punkt als Dezimalzeichen: `2706.99`, nicht `2.706,99`.
- Texte stehen in Anführungszeichen.
- Nach jedem Eintrag ein Komma, außer nach dem letzten in einer Liste.
- Besoldungsgruppen wie im Gesetz, Bereiche mit Bindestrich: `"A3-A5"`, `"A14, A15, B1"`.

Wenn danach in der Seite der Hinweis „Die Datei daten.js fehlt oder enthält einen Fehler“ erscheint, fehlt meist ein Komma oder ein Anführungszeichen.

Wenn die Zuordnung der Einsatzgebiete zu Stufen geprüft ist, `gebieteBeispiel: false` setzen. Dann verschwinden alle Beispiel-Hinweise auf der Seite.

## Rechner: Auswahl des Dienstgrads

Oben wählt man die Laufbahn (Mannschaften, Unteroffiziere, Offiziere), darunter erscheinen nur deren Dienstgradgruppen als Knöpfe (`LAUFBAHNEN` in `js/01-grundlagen.js`, bei Mannschaften entfällt die Unterauswahl). Danach Dienstgrad und Stufe. `werkzeuge/gruppen-test.js` prüft die Auswahl für alle Teilstreitkräfte.

## Vorläufige Abschläge 2025/2026

Solange das Gesetz zur Besoldungsanpassung 2025/2026 nicht verkündet ist, zahlt der Bund Abschläge unter Vorbehalt: +3 % ab 1. April 2025 und +2,8 % ab 1. Mai 2026 auf Grundgehalt (samt Erhöhungsbeträgen), Familienzuschlag Stufe 1 und Kinderbeträge, Amtszulagen und DuZ-Sätze. Stellen- und Führungszulagen, die Zusatzbeträge im Familienzuschlag für A 3 bis A 5 und der Auslandsverwendungszuschlag bleiben gleich. Quelle: Rundschreiben des BMI vom 3. September 2025 (D3.30200/199), Anlagen 1 und 7.

Im Rechner schaltet „Vorläufige Abschläge einrechnen“ zwischen Abschlag (Voreinstellung) und den gesetzlichen Tabellen vom 1. März 2024 um (gespeichert unter `meinkamerad-abschlag`). Die Seite rechnet die Abschläge beim Laden aus den Tabellen in `daten.js` (`abschlag.schritte`, je Schritt auf volle Cent gerundet) und setzt sie überall ein: Rechner, Netto, Startseite, Vergleich, Zulagen, DuZ. `werkzeuge/abschlag-test.js` prüft die Beträge gegen die Anlagen des Rundschreibens. Kommt das Gesetz, die neuen Tabellen in `daten.js` eintragen, `stand` anpassen und `abschlag.aktiv: false` setzen.

## Text „Über MeinKamerad“

Auf der Seite Mehr steht oben das Feld „Über MeinKamerad“. Den Text trägst du in `daten.js` ganz oben bei `ueber` ein, zum Beispiel:

```js
ueber: "Erster Absatz.\n\nZweiter Absatz.",
```

`\n\n` beginnt einen neuen Absatz. Solange der Text leer ist, steht dort „Text folgt.“

## Eigene Infos zu Dienstgraden

Auf der Seite Dienstgrade klappt ein Dienstgrad beim Antippen auf. Unter „Weitere Infos“ erscheinen die Eckdaten und, falls vorhanden, ein eigener Text. Diesen Text trägst du in `daten.js` unter `dienstgradInfos` ein, zum Beispiel:

```js
dienstgradInfos: {
  hfw: "Häufig als Kompaniefeldwebel (Spieß) eingesetzt.",
},
```

Die Kürzel der Dienstgrade (hfw, ostgefr usw.) stehen als Liste direkt darüber in `daten.js`.

## Startseite

Die Startseite (`js/24-cockpit.js`) zeigt oben Dienstgrad mit Abzeichen und eine Suche über Werkzeuge, Dienstgrade und Lexikon. Darunter stehen das geschätzte Netto des laufenden Monats (wie im Rechner: Grundgehalt, Amtszulage, Familienzuschlag, DuZ des Monats steuerfrei) und vier Karten: nächste Erfahrungsstufe, nächste Beförderung (aus dem Beförderungsrechner, bei Mannschaften aus dem Diensteintritt), Resturlaub laut Urlaubskartei und DuZ im laufenden Monat. Fehlt etwas, zeigt die Karte „… eintragen“ und führt an die richtige Stelle. Solange nicht alles eingetragen ist, steht oben „Richte MeinKamerad ein“ mit den offenen Schritten (Dienstgrad und Stufe, Steuerklasse und Familie, Diensteintritt und „in der Stufe seit“, Urlaubsanspruch, letzte Beförderung, Dienste); mit Profil lässt sich der Hinweis mit „Später“ ausblenden (`meinkamerad-start`). Darunter alle 25 Werkzeuge (darunter „Dienstzeit“ mit Stempeluhr) als Symbole und der Rechtsstand zum Aufklappen. `werkzeuge/start-test.js` prüft leere, teilweise und volle Daten, Netto gegen den Rechner, Suche und dunkle Darstellung.

## Mein Profil

Unter „Mein Profil“ (Personen-Symbol oben rechts) trägt jeder Nutzer einmal Dienstgrad, Besoldungsgruppe, Stufe, Familie, Bundesland und Dienstzeiten ein. Rechner, Dienstzeit und Urlaubskartei übernehmen die Werte. Gespeichert wird nur im Browser, es gibt keinen Login und keinen Server. Diensteintritt, „Aktuelle Stufe seit“ und Dienstzeitende werden eingetippt (TT.MM.JJJJ bzw. MM.JJJJ, Punkte kommen automatisch, zweistellige Jahre gehen auch), ebenso die Ernennungsdaten im Beförderungsrechner; Urlaubskartei und Dienstzeit behalten den Kalender. Die Hilfsfunktionen `datumLesen`, `datumSetzen` und `datumWert` stehen in `js/01-grundlagen.js` (Felder mit `data-datum`), `werkzeuge/datum-test.js` prüft sie. Unter „Zulagen“ stehen Führungsfunktion (z. B. Gruppenführer, Nr. 4 und 4a), Stellenzulage mit Verwendung/Dauer und bei Dienstgraden mit möglicher Amtszulage das Häkchen „Herausgehobene Funktion“. Rechner, Startseite (Netto) und „Aus dem Rechner übernehmen“ bei Dienstzeitende rechnen sie mit denselben Regeln aus Anlage I (`zulagenRechnen()` in `js/07-rechner.js`). Ältere Profile ohne diese Angaben lassen die Zulagen im Rechner unverändert. `werkzeuge/profil-zulagen-test.js` prüft das. Mit „Daten sichern“ und „Daten laden“ lassen sich alle Einträge als Datei auf ein anderes Gerät übertragen.

## Netto und Zeitstrahl

Der Rechner zeigt unter dem Brutto eine Netto-Näherung: Lohnsteuer, Solidaritätszuschlag und Kirchensteuer nach dem Tarif 2026 für die Steuerklassen I bis VI. V und VI rechnen nach § 39b Abs. 2 Satz 7 EStG (Grenzen 2026 in `steuer.stkl56`); in VI entfallen Arbeitnehmer- und Sonderausgaben-Pauschbetrag und der Pflegeversicherungsabzug, in V und VI zählen bei Soli und Kirchensteuer keine Kinderfreibeträge. Soldaten zahlen keine Renten-, Arbeitslosen- und Krankenversicherung, berücksichtigt wird der selbst gezahlte Beitrag zur privaten Pflegeversicherung aus dem Profil. Auslandsverwendungszuschlag (§ 3 Nr. 64 EStG) und DuZ (§ 3b EStG) gelten als steuerfrei. Die Steuerwerte stehen in `daten.js` unter `steuer` und müssen jedes Jahr angepasst werden.

Im Profil zeigt „Mein Zeitstrahl“ die nächsten Erfahrungsstufen (Laufzeiten nach § 27 BBesG, in `daten.js` unter `stufenlaufzeit`) und, bei Mannschaften, ab wann frühestens die nächste Beförderung möglich ist.

## Militärische Symbole

Die Seite „Militärische Symbole“ enthält alle Einzelzeichen aus NATO APP-6D mit originalen Bezeichnungen und Codes: 1.287 Einträge in 13 Symbolsätzen (Landeinheiten, Ausrüstung, Einrichtungen, Luft, See, Unterwasser, Weltraum, Ereignisse und weitere), mit Suche, den Zusatzzeichen der Sektoren 1 und 2, Größe bzw. Beweglichkeit, Zugehörigkeit, Kontext (Übung), Status, Stab, Task Force, Täuschung und den Textfeldern nach APP-6. Häufige Landeinheiten haben eine deutsche Übersetzung, gepflegt in `js/12-symbole.js` unter `MS_ARTEN`. Die Zeichen lassen sich als SVG oder PNG herunterladen. Oft gebrauchte Zeichen lassen sich mit „Zu meinen Zeichen“ speichern (mit Beschriftungen, im Browser wie die übrigen Favoriten). Sie stehen oben auf der Seite, unter Favoriten und auf der Lagekarte, wo ein Tippen das Zeichen in die Kartenmitte setzt.

## Assessment Trainer

Die Seite „Assessment Trainer“ (`js/18-assessment.js`, Abschnitt „Bewerbung und Karriere“ auf Start) übt für Einstellungstest und Auswahlverfahren. Die Aufgaben sind im Stil der bekannten Testarten gebaut und werden zufällig erzeugt, es sind keine Originalaufgaben. Bereiche: **Mathe** (Grundrechnen, Prozent, Dreisatz, Bruchrechnen, Einheiten, Textaufgaben, Kartenmaßstab, Uhrzeiten, Gleichungen, Fläche und Umfang, Durchschnitt), **Logik** (Zahlenreihen, Buchstabenreihen, Zahlenanalogien, Zahlenmatrix, Symbolgleichungen, Wochentage, Schlussfolgern), **Konzentration** (Durchstreichtest, Zahlen- und Adresslisten vergleichen, Zeichen und Buchstaben zählen, Rechenketten) **Englisch** (70 geprüfte Lückensätze mit einem einzusetzenden Wort und deutscher Erklärung, `AT_ENGLISCH`), **Räumliches Denken** (Figur drehen, Spiegelbild, Würfelnetz, Würfel zählen; Figuren als SVG, Würfelnetze per Abrollprüfung `atNetzGueltig`) und **Merkfähigkeit** (Zahlenfolgen, Wortlisten, Positionen, Lagemeldungen; der Inhalt wird einige Sekunden gezeigt und dann verdeckt), jeweils in drei Stufen. **Üben** zeigt nach jeder Antwort die Lösung mit Erklärung, die **Testsimulation** stellt 20 gemischte Aufgaben (5 Mathe, 5 Logik, 3 Konzentration, 3 Englisch, 2 räumliches Denken, 2 Merkfähigkeit) in 15 Minuten und wertet am Ende aus. Stand je Bereich (letzte 30 Antworten) und Verlauf bleiben im Browser (`meinkamerad-assessment`). `werkzeuge/assessment-generatoren-test.js` prüft die Generatoren mit 147.000 Aufgaben, `werkzeuge/assessment-raum-merk-test.js` die neuen Bereiche im Browser. Für Abwechslung zieht `atZiehe` Aufgabentypen, Zahlenreihen-Regeln und Englisch-Sätze aus gemischten Stapeln, die mit dem Stand gespeichert werden.

## Lernkarten und Quiz

Die Seite „Lernkarten und Quiz“ (`js/23-lernen.js`, Abschnitt „Ausbildung und Taktik“) übt drei Themen: Dienstgrade an den Abzeichen (je Teilstreitkraft), militärische Symbole (Truppengattung und Größe nach APP-6D, `LN_TRUPPE`, `LN_GROESSE`, über milsymbol) und Fahrzeuge und Waffen an ihren Daten aus dem Lexikon. Quiz: 10 Fragen mit vier Antworten und Lösung; Lernkarten: umdrehen und selbst bewerten, nicht Gewusstes kommt in der Runde wieder. Falsche Antworten landen in „Fehler üben“. Stand im Browser (`meinkamerad-lernen`). `werkzeuge/lernen-test.js` prüft die Seite.

## Checklisten

Die Seite „Checklisten“ (`js/22-checklisten.js`, Abschnitt „Ausbildung und Taktik“) bietet Packlisten zum Abhaken: Vorlagen für Übung (Truppenübungsplatz), Lehrgang, Auslandseinsatz und Wache/Bereitschaft (`CL_VORLAGEN`) oder eine leere Liste. Punkte lassen sich je Abschnitt ergänzen und entfernen, Listen umbenennen, Haken zurücksetzen und als Text teilen. Gespeichert im Browser (`meinkamerad-checklisten`). Die Vorlagen sind allgemeine Erfahrungswerte; maßgeblich ist der Befehl der Einheit. `werkzeuge/checklisten-test.js` prüft die Seite.

## Beförderungsrechner

Die Seite „Beförderungsrechner“ (`js/21-befoerderung.js`, Abschnitt „Bewerbung und Karriere“) zeigt die frühestmöglichen Beförderungstermine. Er rechnet mit zwei Quellen und nimmt den späteren Termin: Soldatenlaufbahnverordnung 2021 (§§ 7, 11, 14, 18, 20, 24, 26, 46) und Zentrale Dienstvorschrift A-1340/49 „Beförderung, Einstellung, Übernahme und Zulassung von Soldatinnen und Soldaten“ (Stand Januar 2017, über FragDenStaat öffentlich; Nrn. 222, 227, 231, 232, 236, 237), nach der die Bundeswehr tatsächlich befördert – etwa Oberfeldwebel nach 5 Jahren Dienstzeit statt ein Jahr nach dem Feldwebel, Oberleutnant 2½ Jahre nach dem Leutnant. Die feste 16-Jahres-Frist zum Stabsfeldwebel ist seit 2026 entfallen (Hinweis statt Frist). Zum Hauptfeldwebel gilt zusätzlich zu 8 Jahren Dienstzeit eine Mindestzeit von 3 Jahren als Oberfeldwebel. Diese Frist stammt aus der aktuellen Praxis (Angabe eines Nutzers) und steht weder in der SLV noch in der A-1340/49 von 2017. Die Fundstelle wird nachgetragen. Laufbahnen: Mannschaften, Fachunteroffiziere, Feldwebel, Offiziere des Truppendienstes, militärfachlicher Dienst, Sanitätsoffiziere (§ 31 SLV, Nr. 228), Militärmusik (§ 36, Nr. 229) und Geoinformationsdienst (§ 41, Nr. 230); Reservisten mit den Wehrdiensttagen je Beförderung (Nrn. 317–326, `BF_RES_TAGE`); verkürzte Fristen für fliegendes Personal, Kampfschwimmer und KSK. Fristen mit Fundstelle in `BF_LAUFBAHNEN`. Vorschlag aus dem Profil, gespeichert im Browser (`meinkamerad-befoerderung`). „In den Kalender“ speichert die kommenden Termine als `.ics` mit Erinnerung eine Woche vorher (`kalenderDatei`); dieselbe Funktion nutzt der Zeitstrahl im Profil für Stufenaufstieg, nächste Beförderung (aus dem Beförderungsrechner) und Dienstzeitende (neues Profilfeld). `werkzeuge/befoerderung-test.js` und `werkzeuge/zeitstrahl-test.js` prüfen das.

## Dienstzeitende SaZ

Die Seite „Dienstzeitende SaZ“ (`js/27-dienstzeitende.js`, Abschnitt „Dienst und Geld“) rechnet für Soldaten auf Zeit Berufsförderung (§ 7 SVG), Übergangsgebührnisse (§ 16 SVG) und Übergangsbeihilfe (§ 19 SVG) nach dem Soldatenversorgungsgesetz in der Fassung ab 1. Januar 2026 (neu gefasst zum 1.1.2025; die früheren §§ 5, 11, 12 heißen jetzt §§ 7, 16, 19). Eingaben: Diensteintritt und Dienstzeitende (Vorschlag aus dem Profil), Grund des Ausscheidens, Dienstbezüge des letzten Monats (Knopf „Aus dem Rechner übernehmen“: Grundgehalt, Amts-, Führungs- und Stellenzulage, Familienzuschlag getrennt nach Stufe 1 und Kindern, ohne DuZ und Auslandsverwendungszuschlag), Minderungen nach § 7 Abs. 7 bis 9, Freistellung vom Dienst und Bildungszuschuss. Ab 20 Jahren: Minderung halbiert, Freistellung verkürzt nicht, Förderung 8 statt 7 Jahre nutzbar. Bei der Übergangsbeihilfe wird der volle Familienzuschlag genommen, weil § 19 Abs. 2 Satz 2 nur auf § 16 Abs. 3 Satz 1 verweist (eigene Auslegung). Nicht gerechnet: Studium auf Kosten des Bundes (§ 7 Abs. 10, Nummernverweis auf buzer.de nach der Änderung 2026 unklar), Eingliederungs-/Zulassungsschein, Verlängerung nach § 7 Abs. 13, § 16 Abs. 4, Steuern. Werte in `daten.js` unter `dienstzeitende`, gespeichert im Browser (`meinkamerad-dienstzeitende`). `werkzeuge/dienstzeitende-test.js` prüft die Staffeln und die Oberfläche.

## Kalender

Alle Kalender-Knöpfe (Urlaubskartei, DuZ, Beförderung, Dienstzeitende, Profil) laufen über `kalenderAusgeben()` in `js/26-kalender.js`. Auf iPhone und iPad legt die Seite die `.ics` in den Browser-Speicher (Cache `mk-kalender`), der Service Worker liefert sie unter `kalender/<name>.ics` als `text/calendar` aus, und Safari zeigt direkt das Kalender-Fenster mit „Alle hinzufügen“. Die Knöpfe heißen dort „In Apple Kalender übernehmen“. Ohne Service Worker (erster Besuch, andere Geräte) wird die Datei wie bisher heruntergeladen. Im Profil übernimmt „Alle meine Termine in den Kalender“ alle kommenden Termine auf einmal: Zeitstrahl, Urlaub und Markierungen, Dienste. Jeder Termin hat eine feste UID (`dienstzeitende@meinkamerad`, `stufe-5@meinkamerad`, Urlaubs- und Dienst-IDs). Ein Kalender-Abo, das sich selbst aktualisiert, ginge nur mit Server.

## Dienstzeitausgleich: Übertrag aus dem Vorjahr

In der Urlaubskartei übernimmt das Überstundenkonto den Rest des Vorjahres automatisch (`dzaUebertrag()` in `js/09-urlaubskartei.js`: Stunden des Vorjahres + Übertrag des Vorjahres − dort verbrauchter Dienstzeitausgleich), solange „Aus Vorjahr“ nicht selbst eingetragen ist; Leeren des Feldes stellt den Übertrag wieder her. Jeder DZA-Eintrag zeigt Tage und abgezogene Stunden (nach den Dienstzeiten im Profil). `werkzeuge/dza-uebertrag-test.js` prüft das.

## DTG, Marschplaner, Taschenkarten, Countdown, Datensicherung

- **DTG und Zeit** (`js/35-dtg.js`, Ansicht `dtg`): laufende Uhr in J (Ortszeit), Z und frei wählbaren Zonen, aktuelle DTG zum Kopieren, Umrechnen (Datum, Uhrzeit, Zone → DTG in der Zone und in Z) und DTG lesen (auch mit deutschen Monatsnamen). Zonen nach bundeswehr.de (Luftwaffe, 15.08.2022), Schreibweise TTHHMM Zone MON JJ nach NATO-/US-Unterlagen; Monate englisch. Werte in `daten.js` unter `dtg`.
- **Marschplaner** (`js/36-marsch.js`, Ansicht `marsch`): Teilstrecken mit km, Höhenmetern und Pausen, Marschtabelle mit Uhrzeiten. Faustregel des Deutschen Alpenvereins (300 Hm/h auf, 500 Hm/h ab, 4 km/h; kleineren Wert halbieren und addieren; auf Wunsch alle 2 Stunden 15 Minuten Pause), eigenes Tempo möglich. Als Text oder PowerPoint. Speicher `meinkamerad-marsch`.
- **Taschenkarten** (`js/37-taschenkarten.js`, Ansicht `taschenkarten`): eigene Karten (Titel, Inhalt), Druck über `window.print()` mit Druck-CSS (`html.druck-tk`, `#tk-druck`): 8 Karten A7 je A4, zu lange Karten kleiner. Speicher `meinkamerad-taschenkarten`.
- **Countdown** (Startseite, `ckCountdown()` in `js/24-cockpit.js`): nächster Termin groß (Urlaub, Stufe, Beförderung, Dienstzeitende), die übrigen darunter.
- **Datensicherung** (Profil, `js/10-profil.js`): Übersicht des Inhalts, Dateiname mit Datum, auf iPhone/iPad Teilen-Fenster (Dateien, AirDrop), Vorschau mit Bestätigung vor dem Laden. Erinnerung auf der Startseite, wenn mit Profil noch nie oder vor mehr als 30 Tagen gesichert („Später“ = 14 Tage Ruhe; `meinkamerad-sicherung`).
`werkzeuge/dtg-marsch-tk-test.js` prüft alles davon.

## Favoriten für alle Seiten

Jede Seite mit Kachel auf der Startseite lässt sich über den Stern oben rechts als Favorit anheften: `js/24-cockpit.js` ergänzt `SEITEN_FAV` (aus `js/03-favoriten.js`) um alle Einträge aus `CK_BEREICHE`. Neue Kacheln sind damit automatisch favorisierbar. `werkzeuge/favoriten-seiten-test.js` prüft alle Seiten.

## Befehlsausgabe, Gelände, Funk, BFT, Reisekosten

- **Befehlsausgabe** (`js/30-befehl.js`, Ansicht `befehl`): Assistent Schritt für Schritt (Kopf, 1 Lage, 2 Auftrag, 3 Durchführung, 4 Logistik, 5 Führung und Fernmeldewesen, Anlagen, Fertig). Gliederung aus `daten.js` unter `befehl`, Quelle: Grundmuster Operationsbefehl nach J. Schnell (GenLt a. D.), Lehrunterlage UniBw München. Anlagen: Skizzen aus MeinKamerad und eigene Bilder (verkleinert auf 1600 px, höchstens 8). Ausgabe als PowerPoint (Textfolien über `pxTextFolie()` in `js/29-pptx.js`) oder als Text. Leere Punkte erscheinen als „entfällt“. Speicher: `meinkamerad-befehle`.
- **Gelände-Werkzeuge** (`js/31-gelaende.js`, Ansicht `gelaende`): Grad ↔ Strich (6400) mit Gegenrichtung, Strichformel (zwei von drei Werten), Koordinaten (MGRS, UTM-Text, Dezimalgrad, Grad/Minuten/Sekunden; Umrechnung über `js/13-koordinaten.js`, dort Rundung auf mm vor dem Abschneiden ergänzt), Richtung und Entfernung zwischen zwei Punkten mit Gitterrichtung und Marschzahl bei eingegebener Nadelabweichung. Geprüft gegen veröffentlichte Werte (19TDJ3858897366, 48PUV7729983035).
- **Funk-Trainer** (`js/32-funk.js`, Ansicht `funk`): NATO-Alphabet als Karteikarten (Buchstabe → Wort, Wort → Buchstabe, Kennungen), Karteikasten mit 5 Fächern, Buchstabier-Feld. Quelle bundeswehr.de (06.02.2026). Zahlen und Betriebsworte fehlen noch (keine Bundeswehr-Quelle gefunden). Speicher: `meinkamerad-funk`.
- **BFT** (`js/33-bft.js`, Ansicht `bft`): Ergebnisse eintragen, Mindestanforderungen prüfen (Sprint < 60 s, Klimmhang > 5 s, 1000 m < 6:30 min; bundeswehr.de „Soldatengrundfitness“), Verlauf je Disziplin. Keine Punktetabelle (nicht öffentlich gefunden). Speicher: `meinkamerad-bft`.
- **Reisekosten und Trennungsgeld** (`js/34-reise.js`, Ansicht `reise`): zwei Kacheln. Dienstreise: Tagegeld 14/28 € (EStG § 9 Abs. 4a über BRKG § 6), Einbehalt 20/40/40 % je gestellter Mahlzeit, Übernachtung 20 € pauschal oder Belege, km 0,20 € bis 130 € (wählbar 150 €) bzw. 0,30 €, ab Tag 15 am selben Ort 50 % (BRKG § 8). Trennungsgeld: Pendeln (§ 6 TGV: Fahrtkosten, Abzug 0,08 €/km des alten Wegs ab 5 km, Verpflegungszuschuss 2,05 € über 11 Std.) oder Verbleib (§ 3 TGV: Trennungsreisegeld 14 Tage, dann Trennungstagegeld 14 €, Unterkunft nach Belegen, Heimfahrten). Zumutbarkeit nach § 3 Abs. 1 Satz 2 TGV. Grobe Schätzung. Werte in `daten.js` unter `reise`.
`werkzeuge/neue-werkzeuge-test.js` prüft alle fünf.

## Weitergeben: Link, Einbetten, PowerPoint

Lagekarte (Knopf oben rechts), Skizze (⚙ → „Weitergeben“) und Geländesandkasten (Knopf oben bzw. „Teilen“ in der Liste) öffnen das Fenster „Weitergeben“ (`js/28-teilen.js`):
- **Link:** Der Inhalt steckt komprimiert (deflate-raw) im Link hinter `#t=`, kein Server. Mit Passwort verschlüsselt (PBKDF2 mit 200 000 Runden, AES-GCM 256). Der Empfänger sieht die Ansicht „geteilt“ und übernimmt eine Kopie in seine Ablage. Gemeinsames gleichzeitiges Bearbeiten ginge nur mit Server und ist deshalb nicht eingebaut; Änderungen gehen als neuer Link zurück. Ab 8 000 Zeichen erscheint ein Hinweis (Messenger und PowerPoint kürzen lange Links), dann besser die Datei. Lagekarten mit eigenem Bild und Sandkästen werden schnell lang.
- **Einbetten:** `<iframe>`-Code mit `#e=`. `js/00-einbetten.js` läuft vor allen Skripten und ersetzt `localStorage` durch einen Speicher im Arbeitsspeicher, damit beim Besucher nichts gespeichert wird. Kopf, Fuß und Leiste sind ausgeblendet, oben links führt ↗ zu MeinKamerad.
- **PowerPoint:** `pptxBauen()` in `js/29-pptx.js` schreibt die .pptx selbst (ZIP ohne Kompression, 16:9, eine Folie je Bild mit Titel, Unterzeile, Quellenangabe), keine fremde Bibliothek. Lagekarte und Sandkasten werden dafür im Querformat 1600 × 900 aufgenommen. Die Lagekarte setzt Kacheln, Linien und Symbole aus der Leaflet-Darstellung zusammen (`lageAlsBild()`); Kacheln ohne CORS-Freigabe fehlen dann (Hinweis). Der Sandkasten hat zusätzlich „Als PowerPoint“ im Phasen-Fenster.
`werkzeuge/teilen-test.js` prüft Link, Passwort, Einbetten (eigene Daten bleiben unberührt) und die drei PowerPoint-Dateien; die Dateien bestehen die Schema-Prüfung und öffnen in LibreOffice.

## Geländesandkasten

Die Seite „Geländesandkasten“ (`js/20-sandkasten.js`, Abschnitt „Ausbildung und Taktik“) zeigt einen Sandkasten in 3D (three.js in `vendor/three.min.js`, MIT, wird erst auf dieser Seite geladen). **Selbst formen:** 1 × 1 km, ebener Sand oder Vorlage (Hügelland, Flusstal, Ortsrand). **Echtes Gelände:** Ausschnitt von 1, 2 oder 4 km auf der Karte wählen (Ortssuche über Nominatim, eigener Standort); die Höhen kommen aus den Terrarium-Kacheln (Mapzen Terrain Tiles auf AWS, u. a. SRTM und Copernicus EU-DEM), auf Wunsch übernimmt die Seite Straßen, Wege, Bahnlinien, Wald, Gewässer, Gebäude (an echter Stelle, mit Größe und Ausrichtung) sowie Orts- und Bergnamen aus OpenStreetMap über die Overpass-API und setzt sie als Sandkasten-Elemente; ohne Übernahme lässt sich das Kartenbild von OpenStreetMap darüberlegen. Werkzeuge: Formen (Hügel, Senke, Glätten, Einebnen), Gelände (Wald, Wasser, Ortschaft wischen; Straße, Weg, Bach ziehen; Beschriftungen als Kärtchen), Lage (militärische Symbole nach APP-6D als Fähnchen, eigene, Feind und „Meine Zeichen“; Bewegungspfeile, Trennungslinie, Sicherungslinie, Sperre, Räume, Angriffsziel; Auswählen, Verschieben und Benennen), Ausbildung (bis zu vier Beobachter mit gemeinsamem Sichtbereich, Sichtlinie von Punkt zu Punkt, Entfernung und Höhenunterschied messen, Höhenprofil entlang einer Linie mit Bewuchs und größter Steigung), Ansicht (Planquadrate A–J/1–10 mit Nordpfeil, Höhenlinien, Kartenbild, Überhöhung 1- bis 3-fach, Zoomen beim Zeichnen sperren). Die Lage liegt in **Phasen**; eine neue Phase übernimmt die Lage der vorigen, ▶ führt die Phasen nacheinander vor. **Befehlsausgabe als PDF** (in der Phasenkarte): je Phase eine Seite mit dem Bild in der gerade eingestellten Ansicht und dem Namen der Phase, ohne fremde Bibliothek erzeugt (`sbxPdfBauen`, JPEG und Helvetica); `werkzeuge/sandkasten-pdf-test.js` prüft Seitenzahl und Text mit pdfinfo und pdftotext. „Aus Lagekarte übernehmen“ holt eine Lage aus `LAGE_ALLE` (Lagekarte) in die aktuelle Phase, bei echtem Gelände georeferenziert, sonst eingepasst. Sichtberechnung: Auge und Ziel 2 m über Grund, Wald verdeckt wie 15 m, Häuser wie 8 m, Bewuchs im Umkreis von 1,5 Kästchen um Beobachter und Ziel zählt nicht. Ablage mit Vorschaubild, Umbenennen, Löschen, Teilen als Datei (`*.sandkasten.json`, auf dem Handy über das Teilen-Menü) und „Datei öffnen“; gespeichert wird im Browser (`meinkamerad-sandkasten`). `werkzeuge/sandkasten-test.js` prüft alle Funktionen im Browser, echte Kacheln werden dabei durch `werkzeuge/sandkasten-kacheln/` ersetzt.

## Skizzen

Die Seite „Skizzen“ (`js/17-skizze.js`) ist eine Ablage: gespeicherte Skizzen mit Vorschaubild, Umbenennen und Löschen, dazu „Neue Skizze“. Bei einer neuen Skizze wählt man die Art; jede Art bringt nur ihre Werkzeuge mit (`SK_ARTEN`). Fertig sind die **Gelände- und Wegeskizze** und die **Stellungsskizze** (Schützen und Waffen als NATO-Zeichen nach APP-6D über milsymbol, eigene Waffen im Sechseck wie auf den Spielsteinen der Ausbildung, Feind als Raute; Hauptschussrichtung, Feuerbereich, Zielpunkte mit Entfernung; Draht, Minensperre, Graben); die **Panoramaskizze** (Ansicht von der eigenen Stellung, ohne Maßstab: Horizont und Geländelinien weich geschwungen, Wald- und Heckensilhouetten, Feuerbereichsgrenzen, Haus und Kirche in der Ansicht, Geländepunkte mit Name und Entfernung an einem Strich); die **Entfernungsskizze** (eigener Standort mit Entfernungsbögen je Maßstab alle 100, 250 oder 500 m, ausgerichtet auf Feuerbereich oder Hauptschussrichtung; Geländepunkte mit selbst gerechneter Entfernung zum Standort; Test `werkzeuge/skizze-entfernung-test.js`). Größenangaben nach Bundeswehr-Brauch: Trupp •, Gruppe ••, Zug •••.

Gezeichnet wird auf einem Nachbau der Skizzenseite des Meldeblocks: Raster 16 × 12 cm, Maßstäbe 1:10.000, 1:25.000 und 1:50.000 (die nicht benutzten werden durchgestrichen) oder „ohne Maßstab“, Erläuterungen, Datum und Unterschrift. Die Skizze öffnet sich bildschirmfüllend: zwei Finger zoomen und verschieben, unten ein Dock (Linien, Flächen, Zeichen, Marschweg), oben Schließen, Rückgängig, Ganzes Blatt und ⚙ für Name, Maßstab, Kopfangaben und „Als Bild speichern“ (PNG). Werkzeuge: Straße (Doppellinie), Weg, Bahnlinie, Fluss (Uferlinien), Böschung, Hochspannungsleitung, Zaun, Ortschaft, Nadel-, Laub- und Mischwald, See, Sumpf, Kirche, Einzelgebäude, Brücke, Einzelbaum, Nadel- und Laubbaum, Kuppe, Trigonometrischer Punkt, Gehöft, Friedhof, Wegkreuz, Turm, Sendemast, Windrad, Hochsitz, Strommast, Fabrik, Gebüsch, Text und Nordpfeil; in der Panoramaskizze zusätzlich die Brücke in der Ansicht. Der Marschweg trägt an jedem Wegpunkt die über den Maßstab berechnete Entfernung (je Teilstrecke oder gesamt), ohne Maßstab von Hand eingetragen. Elemente lassen sich benennen (verschobene Namen hängen an einem Strich), verschieben, drehen, vergrößern oder verkleinern (Zeichen 50–300 %), sperren und löschen. Alles bleibt im Browser (`meinkamerad-skizzen`). Testskripte unter `werkzeuge/skizze-*.js`.

## Zeichen aus Foto erkennen (Testphase)

Auf der Seite „Militärische Symbole“ lässt sich ein gezeichnetes oder gedrucktes Zeichen fotografieren. Nach dem Eingrenzen mit dem Finger erkennt ein kleines Netz im Browser Rahmen (eigene, Feind, neutral, unbekannt), Größe und 45 häufige Landeinheiten und schlägt drei Zeichen vor. Beschriftungen links (Bezeichnung) und rechts (übergeordnete Einheit) liest zuerst ein eigenes Ziffernnetz für Handschrift und Druck (`vendor/foto-ziffern.js`, trainiert mit MNIST), bei Buchstaben die Texterkennung Tesseract.js (`vendor/tesseract/`, Apache-2.0, offline). Ein „+“ oder „−“ oben rechts wird als Stärke übernommen. Das Foto verlässt das Gerät nicht. Bildaufbereitung und Netz stehen in `js/foto-kern.js` und `vendor/foto-netz.js`, die Bedienung in `js/16-foto.js`, die Trainingswerkzeuge in `werkzeuge/foto-training/`.

## Lagekarte

Es gibt beliebig viele Lagekarten (anlegen, umbenennen, löschen), jede mit eigener Grundlage. Auf der Lagekarte setzt man Zeichen aus dem Baukasten („Auf Lagekarte setzen“) auf eine Online-Karte (OpenTopoMap oder OpenStreetMap) oder auf ein eigenes Bild, zum Beispiel ein Foto einer Übungskarte. Dazu kommen 36 Führungszeichen aus APP-6D mit originalen Namen und Codes (Grenzen und Linien wie PL, LD, LOA, FSCL; Richtungen und Achsen für Haupt- und Nebenangriff, geplant und Feind; Räume wie AA, ATK, OBJ, EA, NAI, LZ, DZ; Sperrlinie vereinfacht), gepflegt in `js/14-lage.js` unter `LAGE_FZ_GRUPPEN`, sowie freie Linien, Pfeile und Räume in Blau, Rot, Schwarz oder Grün. Eigene Kräfte, Feind und Sonstiges lassen sich ein- und ausblenden. Jede Lagekarte lässt sich samt Bild als Datei speichern und wieder einlesen. Zeichen und Formen lassen sich verschieben, sperren (Schloss, dann nicht mehr änderbar), nachträglich bearbeiten und löschen. Auf Online-Karten zeigt ein Fadenkreuz die Kartenmitte in MGRS (UTMREF), „Gehe zu Koordinate“ springt zu einer MGRS-Angabe oder zu Breite und Länge. Die Umrechnung steht in `js/13-koordinaten.js`. Alles bleibt im Browser, das Bild wird auf höchstens 2000 Pixel verkleinert. Die Seite ist nur für Ausbildung und Übung gedacht: keine echten Lagen und keine eingestuften Inhalte. Bei Online-Karten erfährt der Kartenanbieter den angesehenen Ausschnitt.

**Aufbau:** Die Seite zeigt zuerst die Übersicht „Meine Lagekarten“ (Öffnen, Neue Lagekarte, Datei einlesen). Antippen öffnet die Lagekarte bildschirmfüllend (`#lage-voll`). Oben stehen Schließen, der Name (antippen zum Umbenennen) und „Als Datei speichern“, unten eine Leiste mit vier Blättern: **Symbole** (Meine Zeichen in die Kartenmitte, Weg zum Baukasten), **Zeichnen** (Führungszeichen und freie Formen), **Karte** (Grundlage, eigenes Bild, Gehe zu Koordinate, Umbenennen, Löschen) und **Liste** (Anzeigen, alle Einträge). Beim Zeichnen schließt sich das Blatt, damit die Karte frei ist. Aus dem Baukasten („Auf Lagekarte setzen“, Bearbeiten) öffnet sich die Lagekarte wieder. Escape oder Seitenwechsel schließt sie. `werkzeuge/lage-test.js` prüft den Ablauf.

## Urlaubskartei

Die Feiertage aller Bundesländer stehen in `daten.js` unter `urlaub.feiertage` als Regeln (festes Datum, Abstand zu Ostern oder Buß- und Bettag), sodass sie für jedes Jahr automatisch berechnet werden. Dort steht auch der vorgeschlagene Jahresanspruch (`standardAnspruch`). Die Übersicht führt vier Konten (Erholungsurlaub, Überstunden, ATB = Ausnahmetatbestand, Sonderurlaub), jeweils mit dem Anspruch dieses Jahres und dem Rest aus dem Vorjahr. Überstunden werden in Stunden geführt. Ein Tag Dienstzeitausgleich zieht die Stunden dieses Wochentags ab. Der Vorschlag für die Dienstzeiten (Beginn, Ende, Pause je Wochentag) steht in `daten.js` unter `urlaub.dienstzeiten`, jeder Nutzer kann ihn in der Urlaubskartei ändern. Eigene Markierungen (Name und Farbe, z. B. „Lehrgang“) legt jeder Nutzer in der Urlaubskartei über das Plus selbst an. Die Einträge der Nutzer werden nur in ihrem Browser gespeichert.

## Fußbereich: Kontakt, Feedback, Impressum, Datenschutz

Unter jeder Seite steht eine Fußzeile mit „Feedback geben“, Kontakt, Impressum und Datenschutz (`js/25-fuss.js`). **Eigene Angaben eintragen:** in `daten.js` unter `betreiber` Name, ladungsfähige Anschrift (Zeilen mit `\n` trennen), E-Mail und freiwillig Telefon. Solange Name, Anschrift oder E-Mail fehlen, zeigen Impressum und Datenschutz „Die Angaben zum Anbieter werden gerade ergänzt“, und im Feedback ist nur „Text kopieren“ möglich.

**Feedback:** Formular mit Art (Fehler, Idee, Lob, Frage), betroffener Seite (vorbelegt mit der Seite, von der man kommt), Nachricht (bis 1500 Zeichen, Entwurf bleibt im Browser unter `meinkamerad-feedback`) und auf Wunsch technischen Angaben (Version, Gerät, Browser, App oder Browser, Bildschirm). „Per E-Mail senden“ öffnet das Mail-Programm mit fertiger Nachricht an die Adresse aus `betreiber.email`; es läuft kein fremder Dienst dazwischen. Auf der Startseite gibt es zusätzlich eine Karte „Feedback geben“.

**Datenschutzerklärung:** beschreibt Hosting über GitHub Pages, Speicherung nur im Browser, die Dienste, die erst bei bestimmten Funktionen angesprochen werden (OpenStreetMap, OpenTopoMap, Nominatim, Terrain Tiles bei AWS, Overpass API), Feedback per E-Mail und die Rechte nach DSGVO. Bei neuen externen Diensten bitte dort ergänzen. Die Texte sind keine Rechtsberatung und sollten vor dem Veröffentlichen geprüft werden. `werkzeuge/fuss-test.js` prüft alles, auch dass beim Laden keine fremden Server angefragt werden.

Die Seite „Dienstzeit“ (früher DuZ-Rechner, Ansicht `duz`, `js/38-stempeluhr.js`) hat oben eine Stempeluhr: „Dienst beginnen“ speichert die Uhrzeit (`meinkamerad-stempel`), die Uhr läuft auch nach dem Schließen der App weiter, „Beginn ändern“ korrigiert die Startzeit, „Dienst beenden“ legt einen normalen Dienst an (gleiche Prüfungen wie beim Eintragen von Hand: höchstens 7 Tage, keine Überschneidung). Dieselbe Uhr steht als Kachel auf der Startseite. Jeder Dienst hat eine Art (`art`: Dienst, Bereitschaftsdienst, Rufbereitschaft mit `einsatz` in Minuten, Dienstreise, Dienstreise selbst gefahren); für die DuZ zählen nur Dienst und Bereitschaftsdienst. Unter den Diensten steht „Mehrarbeit“ nach der Soldatenarbeitszeitverordnung (Werte in `daten.js` unter `arbeitszeit`, Quelle dort): je Dienst die Zeit außerhalb der normalen Dienstzeit (an freien Tagen der ganze Dienst) abzüglich der Pflichtpause nach § 7 SAZV, soweit sie nicht schon in der normalen Dienstzeit steckt; Pausen zählen in Monaten mit mindestens 35 Nachtstunden (20–6 Uhr, aus der DuZ-Rechnung) mit. Ausgleich je Monat (Dienste zählen im Monat ihres Beginns): Mehrarbeit nur, wenn sie mehr als 5 Std. beträgt (§ 30c Abs. 2 SG), dann voll; Rufbereitschaft: Einsatzzeit als Mehrarbeit, dazu 1/8 der übrigen Rufbereitschaft über 10 Std. (§ 12 SAZV); Dienstreise: 1/3 der Reisezeit außerhalb der Dienstzeit (§ 11 SAZV). Frist für den Ausgleich: 6 Monate ab dem Tag, an dem die Stunden geleistet wurden (Angabe des Nutzers; das Gesetz nennt 1 Jahr, für die Streitkräfte auf 6 Monate verkürzbar). `mhVerfall()` rechnet den nächsten Verfall: alle Stunden mit Datum (Dienste und Einträge von Hand in ausgleichsfähigen Monaten, Ruf- und Reiseausgleich), abgebaut durch Dienstzeitausgleich und Abzüge von Hand, älteste zuerst; Stunden ohne Datum (von Hand im Konto) zählen dafür nicht. Anzeige oben rechts in der Urlaubskartei und bei „Mehrarbeit“, geprüft von `werkzeuge/verfall-test.js`. Dazu kommen Einträge von Hand (dazu oder abziehen, `meinkamerad-mehrarbeit`). Die Summe eines Jahres (`mhJahr()`) fließt zusätzlich zum Feld des Jahres ins Überstundenkonto der Urlaubskartei und damit auch in den Übertrag ins Folgejahr. Ohne Dienstzeiten zählt keine Mehrarbeit (außer Einsatzzeit bei Rufbereitschaft). `werkzeuge/stempeluhr-test.js` prüft Rechnung, Konto, Uhr und Startseite.

Aufbau der Urlaubskartei (wie Entwurf C): oben eine Zeile „X Tage Urlaub übrig · Y Std. Ausgleich“ mit „Konto bearbeiten“ zum Aufklappen; darunter ein Kalender, Kopfzeile mit Pfeilen und Umschalter Monat/Jahr (`UZ.kalModus`; im Jahr 3 Monate nebeneinander, Pfeile wechseln das Jahr, Tipp auf einen Monat öffnet ihn), Schiebeschalter „Brückentage <Jahr> zeigen“ (`UZ.brueckenZeigen`, je Jahr, schraffiert) und „Dienste zeigen“; der grüne Knopf „Zeitraum eintragen“ öffnet das Formular (öffnet sich auch bei Auswahl im Kalender, ✕ schließt). Der heutige Tag hat im Monat einen roten Kreis und in der Jahresansicht einen roten Rand; der Knopf „Heute“ springt zum aktuellen Monat (`werkzeuge/heute-test.js`). Unter „Farben“ (Link „Farben ändern“ unter der Legende) wählt man je Art eine eigene Farbe (`UZ.farben`, als CSS-Variablen `--uf-<art>` an `#view-urlaub`, Schrift hell oder dunkel nach Helligkeit). Alles Weitere steht in einem zugeklappten Block „Einträge, Brückentage, Markierungen, Farben, Export“ (Brückentage mit Knöpfen für dieses und nächstes Jahr). `werkzeuge/jahresuebersicht-test.js` prüft das.

## Besprechung

Kachel „Besprechung“ unter „Dienst und Geld“ (`js/39-besprechung.js`, Ansicht `besprechung`). Für Tablet und Laptop gedacht, läuft auch auf dem iPhone. „Besprechung beginnen“ und „beenden“ setzen Beginn und Ende automatisch als Datum-Zeit-Gruppe in der Ortszeit-Zone (Winter A, Sommer B; Schreibweise wie unter „DTG und Zeit“, z. B. `111400A DEC 26`). Punkte lassen sich anlegen und abhaken; beim Abhaken wird die DTG festgehalten, wann der Punkt erledigt wurde; „Alle erledigt“ hakt alle offenen Punkte mit derselben Zeit ab. Der Ablauf hält jeden Schritt fest, auch zurückgenommene Haken; er ist zuklappbar (am Anfang zu, Zustand unter `meinkamerad-besprechung-ablauf` gemerkt). Jeder offene Punkt kann mit „T:“ (Termin, Abschluss bis) eine Frist bekommen – auf dem iPhone rechtsbündig unter dem Punkt, ab Tablet rechts in derselben Zeile (Datum und Uhrzeit wählen, angezeigt als DTG; nur Anzeige, keine Warnung); Setzen und Entfernen stehen im Ablauf und die Frist auf dem Druckblatt. Abgehakte Punkte lassen sich nicht löschen. Nach „Besprechung beenden“ kann man weiter Punkte hinzufügen und abhaken; das ist dann als „Nachtrag“ gekennzeichnet (Punkt, Stempel mit „N“, Ablauf, Druckblatt). Punkte, die bei Ende noch offen waren, lassen sich danach nicht mehr entfernen. War ein Punkt vor dem Ende schon einmal abgehakt, gilt erneutes Abwählen oder Abhaken danach nicht als Nachtrag. Wird ein Punkt abgehakt, bevor die Besprechung begonnen hat, beginnt sie automatisch. „Drucken oder als PDF“ gibt ein Protokollblatt aus. Gespeichert unter `meinkamerad-besprechung` (mit in der Datensicherung). Test: `werkzeuge/besprechung-test.js`.

## Offene Punkte

- **Apple Kalender auf dem iPhone testen:** Öffnet sich das Fenster „Alle hinzufügen“ (in Safari und als App vom Home-Bildschirm)? Erkennt der Kalender beim zweiten Übernehmen dieselben Termine wieder, oder entstehen doppelte?
- **BFT-Punkte:** Punktetabelle nach Alter und Geschlecht mit Quelle eintragen, sobald vorhanden.
- **Funk:** Zahlen und Betriebsworte der Bundeswehr mit Quelle ergänzen.
- **Trennungsgeld:** Monatlicher Höchstbetrag für Unterkunft am Dienstort und amtliche TGV-Fassung prüfen.
- **Weitergeben in PowerPoint (Microsoft) öffnen:** Die .pptx ist nur mit LibreOffice und Schema-Prüfung getestet, nicht in Microsoft PowerPoint oder Keynote. Kartenkacheln von OpenTopoMap im PowerPoint-Bild auf dem iPhone prüfen (CORS).
- **Dienstzeitende SaZ:** Werte mit amtlicher Fassung (gesetze-im-internet.de, war beim Bau nicht erreichbar) gegenprüfen; Studium auf Kosten des Bundes (§ 7 Abs. 10) ergänzen.
- **Mehrarbeit:** SAZV und § 30c SG nur über Zusammenfassungen der Seiten gelesen, Wortlaut der §§ 7, 11, 12 SAZV noch gegenprüfen. Offen: ob Übungen unter § 30c Abs. 4 SG fallen (eigene Regeln, §§ 20–23 SAZV), ob die Frist ab Monatsende läuft, ob Einsatzzeit in der Rufbereitschaft für die DuZ zählt. Stempeluhr auf dem iPhone (App vom Home-Bildschirm) testen.
- **Netto:** Abweichung zur echten Gehaltsabrechnung prüfen (Zahlen der Abrechnung nötig).
- **Lexikon:** Bilder für die übrigen Einträge.
- **Über MeinKamerad:** Text folgt.
- **Impressum:** Name, Anschrift und E-Mail in `daten.js` unter `betreiber` eintragen.

## Quellen

- Dienstzeitende SaZ: §§ 7, 16, 19 Soldatenversorgungsgesetz in der Fassung ab 1. Januar 2026 (Art. 4 G. v. 20.08.2021, BGBl. I S. 3932; zuletzt geändert durch Art. 7 G. v. 22.12.2025, BGBl. 2025 I Nr. 370). Abgelesen auf buzer.de (konsolidiert, nicht amtlich) am 3. und 4. Dezember 2026.

- Grundgehalt (Anlage IV), Familienzuschlag (Anlage V) und Stellenzulagen (Anlage IX) des Bundesbesoldungsgesetzes, gültig ab 1. März 2024, BGBl. 2023 I Nr. 414.
- Vorläufige Abschläge ab 1. April 2025 und 1. Mai 2026: Rundschreiben des BMI vom 3. September 2025, D3.30200/199, Anlagen 1 und 7 (öffentlich über oeffentlicher-dienst.info).
- Stellenzulage Combat Controller (Nr. 5b): BGBl. 2025 I Nr. 72.
- Stellenzulagen fliegerische Verwendung (Nr. 6), Prüfpersonal (Nr. 6a), maritimer Bereich (Nr. 9a), Feuerwehr (Nr. 10), Rettungsmediziner/Gebietsärzte (Nr. 11): Voraussetzungen aus Anlage I, Beträge aus Anlage IX, gültig ab 1. März 2024.
- Zulagen für Führungsfunktionen (Nr. 4 und 4a, Kompaniechef bis Kompaniefeldwebel): Anlage IX, gültig ab 1. März 2024, BGBl. 2023 I Nr. 414.
- Amtszulagen, Voraussetzungen der Zulagen und Regeln für ihr Zusammentreffen: Anlage I BBesG (Vorbemerkungen und Fußnoten), Stand 22. November 2026.
- Auslandsverwendungszuschlag: Tagessätze nach § 3 AuslVZV, gültig ab 6. März 2025, BGBl. 2025 I Nr. 78. Die Zuordnung der Einsatzgebiete zu Stufen ist ein Beispiel.
- Dienst zu ungünstigen Zeiten: §§ 3 bis 5 Erschwerniszulagenverordnung, Beträge gültig ab 1. März 2024, BGBl. 2023 I Nr. 414.
- Kindergeld: § 6 BKGG, gültig ab 1. Januar 2026, BGBl. 2024 I Nr. 449.
- Lohnsteuer: Einkommensteuertarif § 32a EStG 2026, Grundfreibetrag 12.348 €, Soli-Freigrenze 20.350 €, Kinderfreibeträge 9.756 € je Kind. Werte aus Sekundärquellen, an den Zonengrenzen nachgerechnet. Die Mindestvorsorgepauschale ist ab 2026 entfallen.
