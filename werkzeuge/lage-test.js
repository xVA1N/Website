// Prüft die Lagekarte: Übersicht, Öffnen im Vollbild, Blätter der Leiste, Zeichnen ohne Scrollen, Liste,
// Symbol aus dem Baukasten (Lagekarte öffnet sich wieder), neue Lagekarte, Schließen. Kartenbilder werden ersetzt.
// Aufruf: node werkzeuge/lage-test.js <Ausgabeordner>; Seite über python3 -m http.server 8765 im Projektordner.
const { chromium } = require('playwright');
const path = require('path');
const aus = process.argv[2] || '.';
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 }); const errs = []; let fehler = 0;
  const pruef = (ok, t) => { console.log((ok ? 'OK   ' : 'FEHL ') + t); if (!ok) fehler++; };
  p.on('pageerror', e => errs.push(e.message));
  await p.route(/tile\.openstreetmap\.org|opentopomap/, r => r.fulfill({ path: path.join(__dirname, 'sandkasten-kacheln', 'karte-leer.png'), contentType: 'image/png' }));
  await p.goto('http://localhost:8765/'); await p.evaluate(() => localStorage.clear());
  await p.goto('http://localhost:8765/#lage'); await p.reload(); await p.waitForTimeout(500);
  pruef((await p.$$('[data-lage-oeffnen]')).length === 1 && !(await p.isVisible('#lage-voll')), 'Übersicht: eine Lagekarte, Vollbild noch zu');
  await p.screenshot({ path: aus + '/lage-uebersicht.png' });
  await p.click('[data-lage-oeffnen]'); await p.waitForTimeout(1200);
  const groesse = await p.evaluate(() => { const r = document.getElementById('lage-karte').getBoundingClientRect(); return [r.width, r.height]; });
  pruef(await p.isVisible('#lage-voll') && groesse[0] === 390 && groesse[1] === 844, 'Vollbild: Karte füllt den Bildschirm ' + groesse.join('×'));
  pruef(await p.evaluate(() => window.scrollY === 0 && document.documentElement.classList.contains('lage-offen')), 'Seite scrollt nicht mehr');
  await p.screenshot({ path: aus + '/lage-vollbild.png' });
  // Zeichnen: Blatt öffnen, Linie wählen, Blatt schließt sich, Punkte setzen
  await p.click('[data-lage-blatt="zeichnen"]'); await p.waitForTimeout(150);
  pruef(await p.isVisible('#lage-werkzeug') && await p.isVisible('#lage-fz'), 'Blatt „Zeichnen“ offen');
  await p.screenshot({ path: aus + '/lage-blatt-zeichnen.png' });
  await p.fill('#lage-text', 'ALPHA');
  await p.click('[data-lage-typ="linie"]'); await p.waitForTimeout(150);
  pruef(!(await p.isVisible('#lage-blatt')) && await p.isVisible('#lage-leiste'), 'Beim Zeichnen: Blatt zu, Hinweisleiste sichtbar');
  for (const [x, y] of [[100, 300], [200, 360], [290, 300]]) { await p.mouse.click(x, y); await p.waitForTimeout(120); }
  await p.screenshot({ path: aus + '/lage-zeichnet.png' });
  await p.click('#lage-leiste-fertig'); await p.waitForTimeout(200);
  pruef(await p.evaluate(() => LAGE.formen.length === 1 && LAGE.formen[0].text === 'ALPHA'), 'Linie gespeichert');
  pruef((await p.textContent('#lage-anz')) === '1', 'Zähler in der Leiste: 1');
  await p.click('[data-lage-blatt="liste"]'); await p.waitForTimeout(150);
  pruef((await p.$$('#lage-liste [data-lage-zeige]')).length === 1, 'Blatt „Liste“ zeigt den Eintrag');
  await p.click('#lage-liste [data-lage-zeige]'); await p.waitForTimeout(200);
  pruef(!(await p.isVisible('#lage-blatt')), 'Eintrag antippen schließt das Blatt und zeigt ihn auf der Karte');
  // Symbol aus dem Baukasten: Lagekarte öffnet sich wieder mit dem Symbol in der Mitte
  await p.click('[data-lage-blatt="symbole"]'); await p.click('#lage-zum-baukasten'); await p.waitForTimeout(1200);
  pruef(await p.evaluate(() => location.hash === '#symbole') && !(await p.isVisible('#lage-voll')), 'Zum Baukasten gewechselt');
  await p.click('#ms-auf-karte'); await p.waitForTimeout(1200);
  pruef(await p.evaluate(() => location.hash === '#lage') && await p.isVisible('#lage-voll') && await p.evaluate(() => LAGE.zeichen.length === 1), 'Zurück in der geöffneten Lagekarte, Symbol gesetzt');
  await p.screenshot({ path: aus + '/lage-symbol.png' });
  // Meine Zeichen im Blatt
  await p.evaluate(() => { FAV.zeichen.unshift({ id: 'mtest', sidc: '10061000141211000000', opt: { fill: true, colorMode: 'Medium', standard: 'APP6' }, name: 'Infanterie Feind' }); favSpeichern(); });
  await p.click('[data-lage-blatt="symbole"]'); await p.waitForTimeout(400);
  await p.screenshot({ path: aus + '/lage-blatt-symbole.png' });
  await p.click('#lage-fav [data-msfav="mtest"]'); await p.waitForTimeout(300);
  pruef(await p.evaluate(() => LAGE.zeichen.length === 2) && !(await p.isVisible('#lage-blatt')), 'Eigenes Symbol aus dem Blatt gesetzt, Blatt zu');
  // Schließen, neue Lagekarte
  await p.click('#lage-zu'); await p.waitForTimeout(200);
  pruef(!(await p.isVisible('#lage-voll')) && /1 Form/.test(await p.textContent('#lage-ablage')), 'Geschlossen, Übersicht zeigt Inhalt: ' + (await p.textContent('#lage-ablage')).replace(/\s+/g, ' '));
  await p.click('#lage-karte-neu'); await p.waitForTimeout(1000);
  pruef(await p.isVisible('#lage-voll') && await p.isVisible('#lage-ziel') && /Lage 2/.test(await p.textContent('#lage-v-titel')), 'Neue Lagekarte öffnet sich mit dem Blatt „Karte“');
  await p.screenshot({ path: aus + '/lage-neu.png' });
  await p.keyboard.press('Escape'); await p.keyboard.press('Escape'); await p.waitForTimeout(200);
  pruef(!(await p.isVisible('#lage-voll')) && (await p.$$('[data-lage-oeffnen]')).length === 2, 'Escape schließt Blatt und Lagekarte, zwei Karten in der Übersicht');
  await p.screenshot({ path: aus + '/lage-uebersicht-2.png' });
  // Seite verlassen schließt
  await p.click('[data-lage-oeffnen]'); await p.waitForTimeout(500);
  await p.evaluate(() => { location.hash = '#start'; }); await p.waitForTimeout(300);
  pruef(!(await p.isVisible('#lage-voll')) && await p.evaluate(() => !document.documentElement.classList.contains('lage-offen')), 'Seitenwechsel schließt die Lagekarte');
  console.log('Skriptfehler', errs); if (errs.length) fehler++;
  console.log(fehler ? fehler + ' Prüfungen fehlgeschlagen' : 'Alle Prüfungen bestanden'); await b.close(); process.exit(fehler ? 1 : 0);
})();
