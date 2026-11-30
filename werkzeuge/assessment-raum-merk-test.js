// Prüft im Browser die Bereiche Räumliches Denken (Figuren als Bild, vier Buchstaben) und Merkfähigkeit (erst zeigen, dann verdecken, dann fragen).
// Seite über python3 -m http.server 8765.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 }); const errs = []; let fehler = 0;
  const pruef = (ok, t) => { console.log((ok ? 'OK   ' : 'FEHL ') + t); if (!ok) fehler++; };
  p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8765/#assessment'); await p.waitForTimeout(400);
  // Räumliches Denken üben
  await p.click('input[name="at-bereich"][value="raum"]', { force: true }); await p.click('#at-ueben'); await p.waitForTimeout(200);
  const typen = new Set();
  for (let i = 0; i < 10; i++) {
    const t = await p.textContent('#at-bereich'); typen.add(t.split('·')[1].trim());
    const svg = await p.$('#at-frage svg.at-raum');
    if (i < 4) await p.screenshot({ path: process.argv[2] + '/raum-' + i + '.png' });
    pruef(!!svg && (await p.$$('.at-option')).length === 4, 'Aufgabe ' + (i + 1) + ': ' + t);
    await p.evaluate(() => { const a = atLauf.aufgaben[atLauf.nr]; document.querySelector('[data-at-i="' + a.richtig + '"]').click(); });
    await p.click('#at-weiter');
  }
  pruef(typen.size === 4, 'Alle vier Aufgabentypen kamen vor: ' + [...typen].join(', '));
  await p.waitForTimeout(200);
  pruef(/10 \/ 10|10 von 10/.test(await p.textContent('#at-ergebnis')), 'Auswertung 10 von 10');
  // Merkfähigkeit: Phase zeigen, dann Frage
  await p.reload(); await p.waitForTimeout(400);
  await p.click('input[name="at-bereich"][value="merk"]', { force: true }); await p.click('input[name="at-stufe"][value="0"]', { force: true }); await p.click('#at-ueben'); await p.waitForTimeout(300);
  pruef(await p.isVisible('#at-merk-rest') && (await p.$$('.at-option')).length === 0, 'Merkphase: Inhalt sichtbar, noch keine Antworten');
  await p.screenshot({ path: process.argv[2] + '/merk-zeigen.png' });
  const sek = await p.evaluate(() => atLauf.aufgaben[0].merken.sek);
  await p.waitForTimeout(sek * 1000 + 600);
  pruef(!(await p.isVisible('#at-merk-rest')) && (await p.$$('.at-option')).length === 4, 'Nach ' + sek + ' s verdeckt, vier Antworten');
  await p.screenshot({ path: process.argv[2] + '/merk-frage.png' });
  console.log('Skriptfehler', errs); if (errs.length) fehler++;
  console.log(fehler ? fehler + ' Prüfungen fehlgeschlagen' : 'Alle Prüfungen bestanden'); await b.close(); process.exit(fehler ? 1 : 0);
})();
