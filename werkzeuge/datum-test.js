// Prüft das Eintippen von Daten im Profil und im Beförderungsrechner (TT.MM.JJJJ, MM.JJJJ):
// Punkte beim Tippen, Speichern als ISO, ungültige Eingaben, zweistellige Jahre; Urlaub behält den Kalender.
// Aufruf: node werkzeuge/datum-test.js <Ausgabeordner>; Seite über python3 -m http.server 8765 im Projektordner.
const { chromium } = require('playwright');
const aus = process.argv[2] || '.';
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 }); const errs = []; let fehler = 0;
  const pruef = (ok, t) => { console.log((ok ? 'OK   ' : 'FEHL ') + t); if (!ok) fehler++; };
  p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8765/'); await p.evaluate(() => localStorage.clear()); await p.goto('http://localhost:8765/#profil'); await p.waitForTimeout(400);
  const tippe = async (sel, text) => { await p.click(sel); await p.fill(sel, ''); await p.keyboard.type(text, { delay: 15 }); };
  const raus = async () => { await p.click('#p-zeitstrahl', { position: { x: 5, y: 5 } }).catch(() => {}); await p.keyboard.press('Tab'); await p.waitForTimeout(150); };
  pruef(await p.getAttribute('#p-eintritt', 'type') === 'text' && await p.getAttribute('#p-eintritt', 'inputmode') === 'numeric', 'Diensteintritt ist ein Tippfeld mit Zahlentastatur');
  await tippe('#p-eintritt', '01052017');
  pruef(await p.inputValue('#p-eintritt') === '01.05.2017', 'Punkte beim Tippen: ' + await p.inputValue('#p-eintritt'));
  await raus();
  pruef(await p.evaluate(() => PROF && PROF.eintritt) === '2017-05-01', 'Gespeichert als 2017-05-01');
  await tippe('#p-stufe-seit', '052025'); await raus();
  pruef(await p.inputValue('#p-stufe-seit') === '05.2025' && await p.evaluate(() => PROF.stufeSeit) === '2025-05', 'Stufe seit: 05.2025 → 2025-05');
  await tippe('#p-dzende', '30.4.37'); await raus();
  pruef(await p.evaluate(() => PROF.dzEnde) === '2037-04-30' && await p.inputValue('#p-dzende') === '30.04.2037', 'Kurzform 30.4.37 → 30.04.2037');
  await tippe('#p-eintritt', '31022020'); await raus();
  pruef(await p.getAttribute('#p-eintritt', 'aria-invalid') === 'true' && await p.evaluate(() => PROF.eintritt) === '2017-05-01', '31.02.2020 ungültig markiert, alter Wert bleibt');
  await p.screenshot({ path: aus + '/datum-ungueltig.png', clip: { x: 0, y: 0, width: 390, height: 844 } });
  await tippe('#p-eintritt', '01052017'); await raus();
  pruef(await p.getAttribute('#p-eintritt', 'aria-invalid') === null, 'Nach Korrektur nicht mehr markiert');
  await p.reload(); await p.waitForTimeout(400);
  pruef(await p.inputValue('#p-eintritt') === '01.05.2017' && await p.inputValue('#p-stufe-seit') === '05.2025', 'Nach Neuladen deutsch angezeigt');
  await p.evaluate(() => document.getElementById('p-eintritt').scrollIntoView({ block: 'center' }));
  await p.screenshot({ path: aus + '/datum-profil.png' });
  // Beförderungsrechner: Übernahme aus dem Profil, Ernennungsdaten tippen
  await p.goto('http://localhost:8765/#befoerderung'); await p.waitForTimeout(400);
  await p.check('input[name="bf-laufbahn"][value="fw"]', { force: true }); await p.waitForTimeout(150);
  await p.selectOption('#bf-dg', 'ofw'); await p.waitForTimeout(150);
  pruef(await p.inputValue('#bf-eintritt') === '01.05.2017', 'Beförderung: Diensteintritt aus dem Profil');
  await p.click('#bf-seit'); await p.keyboard.type('01092024'); await p.keyboard.press('Tab'); await p.waitForTimeout(200);
  pruef(await p.isVisible('#bf-b-fw'), 'Feld für Ernennung zum Feldwebel erscheint');
  await p.click('#bf-b-fw'); await p.keyboard.type('01052020'); await p.keyboard.press('Tab'); await p.waitForTimeout(200);
  const bf = await p.evaluate(() => [BF.seit, BF.bezug && BF.bezug.fw, document.getElementById('bf-b-fw').value]);
  pruef(bf[0] === '2024-09-01' && bf[1] === '2020-05-01' && bf[2] === '01.05.2020', 'Ernennungsdaten gespeichert: ' + JSON.stringify(bf));
  pruef(/01\.09\.2027/.test(await p.textContent('#bf-ergebnis')), 'Hauptfeldwebel frühestens 01.09.2027');
  await p.screenshot({ path: aus + '/datum-befoerderung.png' });
  // Urlaub und DuZ behalten den Kalender
  pruef(await p.getAttribute('#u-von', 'type') === 'date' && await p.getAttribute('#duz-start-tag', 'type') === 'date', 'Urlaub und DuZ: weiter Kalender');
  console.log('Skriptfehler', errs); if (errs.length) fehler++;
  console.log(fehler ? fehler + ' Prüfungen fehlgeschlagen' : 'Alle Prüfungen bestanden'); await b.close(); process.exit(fehler ? 1 : 0);
})();
