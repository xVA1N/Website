// Prüft die Leiste unten: die geöffnete Seite ist nur durch die helle Fläche markiert, ohne Punkt unter dem Text.
// Seite über python3 -m http.server 8765. Aufruf: node werkzeuge/navigation-test.js <Ausgabeordner>
const { chromium } = require('playwright');
const aus = process.argv[2] || '/tmp';
(async () => {
  const b = await chromium.launch(); let fehler = 0; const errs = [];
  const pruef = (ok, t) => { console.log((ok ? 'OK   ' : 'FEHL ') + t); if (!ok) fehler++; };
  for (const schema of ['light', 'dark']) {
    const p = await b.newPage({ viewport: { width: 390, height: 844 }, colorScheme: schema });
    p.on('pageerror', e => errs.push(e.message));
    for (const [seite, tab] of [['start', 'start'], ['rechner', 'start'], ['favoriten', 'favoriten'], ['mehr', 'mehr']]) {
      await p.goto('http://localhost:8765/#' + seite); await p.waitForTimeout(400);
      const r = await p.evaluate(t => {
        const a = document.querySelector('.tabbar a[data-tab="' + t + '"]');
        const nach = getComputedStyle(a, '::after').content;
        return { aktiv: a.getAttribute('aria-current') === 'page', punkt: nach && nach !== 'none' && nach !== 'normal', flaeche: getComputedStyle(a).backgroundColor };
      }, tab);
      pruef(r.aktiv && !r.punkt && r.flaeche !== 'rgba(0, 0, 0, 0)', schema + ' #' + seite + ': ' + tab + ' markiert, kein Punkt');
    }
    await p.goto('http://localhost:8765/#rechner'); await p.waitForTimeout(400);
    await p.screenshot({ path: aus + '/navigation-' + schema + '.png' });
    await p.close();
  }
  console.log('Skriptfehler', errs); if (errs.length) fehler++;
  console.log(fehler ? fehler + ' Prüfungen fehlgeschlagen' : 'Alle Prüfungen bestanden'); await b.close(); process.exit(fehler ? 1 : 0);
})();
