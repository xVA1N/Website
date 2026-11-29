// Prüft die Steuerklassen V und VI im Rechner: Auswahl, Lohnsteuer höher als in I, Text, Profil. Seite über python3 -m http.server 8765.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 390, height: 844 } }); const errs = []; let fehler = 0;
  const pruef = (ok, t) => { console.log((ok ? 'OK   ' : 'FEHL ') + t); if (!ok) fehler++; };
  p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8765/#rechner'); await p.waitForTimeout(500);
  const lst = async () => p.evaluate(() => parseFloat(document.getElementById('n-lst').textContent.replace(/[^\d,]/g, '').replace(',', '.')));
  await p.selectOption('#r-stkl', '1'); await p.waitForTimeout(100); const l1 = await lst();
  await p.selectOption('#r-stkl', '5'); await p.waitForTimeout(100); const l5 = await lst(); const info5 = await p.textContent('#netto-info');
  await p.selectOption('#r-stkl', '6'); await p.waitForTimeout(100); const l6 = await lst();
  pruef(l5 > l1 && l6 > l5, 'Lohnsteuer I ' + l1 + ' < V ' + l5 + ' < VI ' + l6);
  pruef(info5.startsWith('Steuerklasse V.') && !/V und VI/.test(info5), 'Hinweistext: ' + info5.slice(0, 60));
  await p.goto('http://localhost:8765/#profil'); await p.waitForTimeout(300);
  pruef(await p.$$eval('#p-stkl option', o => o.map(x => x.textContent).join(',')) === 'aus Familie,I,II,III,IV,V,VI', 'Profil bietet V und VI an');
  console.log('Skriptfehler', errs); if (errs.length) fehler++;
  console.log(fehler ? fehler + ' Prüfungen fehlgeschlagen' : 'Alle Prüfungen bestanden'); await b.close(); process.exit(fehler ? 1 : 0);
})();
