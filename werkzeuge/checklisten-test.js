// Prüft die Checklisten: Vorlage wählen, abhaken, Punkt hinzufügen und entfernen, Haken entfernen, Speichern. Seite über python3 -m http.server 8765.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 390, height: 844 } }); const errs = []; let fehler = 0;
  const pruef = (ok, t) => { console.log((ok ? 'OK   ' : 'FEHL ') + t); if (!ok) fehler++; };
  p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8765/#checklisten'); await p.waitForTimeout(300);
  await p.evaluate(() => localStorage.setItem('meinkamerad-checklisten', JSON.stringify({ listen: [] }))); await p.reload(); await p.waitForTimeout(300);
  await p.click('#cl-neu');
  pruef((await p.$$('[data-cl-vorlage]')).length === 5, 'Fünf Vorlagen');
  await p.click('[data-cl-vorlage="uebung"]'); await p.waitForTimeout(150);
  const n = await p.$$eval('[data-cl-p]', x => x.length);
  pruef(n > 30 && /Übung/.test(await p.textContent('#cl-titel')), 'Übungsliste mit ' + n + ' Punkten');
  await p.check('[data-cl-p] >> nth=0'); await p.check('[data-cl-p] >> nth=1'); await p.waitForTimeout(100);
  pruef((await p.textContent('#cl-stand')).startsWith('2 von ' + n), 'Abhaken: ' + await p.textContent('#cl-stand'));
  await p.fill('.cl-neu input >> nth=0', 'Ersatzschnürsenkel'); await p.press('.cl-neu input >> nth=0', 'Enter'); await p.waitForTimeout(100);
  pruef(/Ersatzschnürsenkel/.test(await p.textContent('#cl-abschnitte')) && (await p.$$('[data-cl-p]')).length === n + 1, 'Punkt hinzugefügt');
  await p.click('[data-cl-weg] >> nth=2'); await p.waitForTimeout(100);
  pruef((await p.$$('[data-cl-p]')).length === n, 'Punkt entfernt');
  await p.reload(); await p.waitForTimeout(300);
  pruef(/2\/\d+/.test(await p.textContent('#cl-uebersicht')), 'Gespeichert, Übersicht zeigt Fortschritt: ' + await p.textContent('#cl-uebersicht'));
  await p.click('[data-cl-auf]'); await p.click('#cl-zuruecksetzen'); await p.click('.inline-abfrage [data-ok]'); await p.waitForTimeout(100);
  pruef((await p.textContent('#cl-stand')).startsWith('0 von'), 'Haken entfernt');
  await p.screenshot({ path: process.argv[2] + '/checklisten.png' });
  console.log('Skriptfehler', errs); if (errs.length) fehler++;
  console.log(fehler ? fehler + ' Prüfungen fehlgeschlagen' : 'Alle Prüfungen bestanden'); await b.close(); process.exit(fehler ? 1 : 0);
})();
