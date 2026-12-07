// Prüft, dass jede Seite mit Kachel auf der Startseite als Favorit angeheftet werden kann und in den Favoriten erscheint.
// Seite über python3 -m http.server 8765, Aufruf: node werkzeuge/favoriten-seiten-test.js <Ausgabeordner>
const { chromium } = require('playwright');
const ordner = process.argv[2] || '/tmp';
(async () => {
  const b = await chromium.launch(); let fehler = 0; const errs = [];
  const pruef = (ok, t) => { console.log((ok ? 'OK   ' : 'FEHL ') + t); if (!ok) fehler++; };
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage();
  p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8765/#start'); await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForTimeout(300);
  const seiten = await p.evaluate(() => [].concat.apply([], CK_BEREICHE.map(g => g[2].map(k => k[0]))));
  const ohne = [];
  for (const k of seiten) {
    await p.evaluate(k => { location.hash = '#' + k; }, k); await p.waitForTimeout(120);
    // Vollbild-Werkzeuge zeigen zuerst die Übersicht; dort muss der Stern sichtbar sein
    if (!(await p.isVisible('#seite-fav'))) { ohne.push(k); continue; }
    await p.click('#seite-fav');
  }
  pruef(!ohne.length, seiten.length + ' Seiten, Stern sichtbar überall' + (ohne.length ? ' außer: ' + ohne.join(', ') : ''));
  const fav = await p.evaluate(() => FAV.seiten);
  pruef(seiten.every(k => fav.indexOf(k) >= 0), 'Alle Seiten in den Favoriten gespeichert (' + fav.length + ')');
  // Nach Neuladen direkt auf den Favoriten: alle Kacheln da (auch die erst in js/24 bekannten)
  await p.goto('http://localhost:8765/#favoriten'); await p.reload(); await p.waitForTimeout(400);
  const n = await p.locator('#fav-seiten a.tile').count();
  pruef(n === seiten.length, 'Favoriten zeigen ' + n + ' von ' + seiten.length + ' Seiten nach dem Neuladen');
  await p.click('#fav-seiten a[href="#reise"]'); await p.waitForTimeout(200);
  pruef(await p.evaluate(() => aktuelleAnsicht) === 'reise' && await p.getAttribute('#seite-fav', 'aria-pressed') === 'true', 'Favorit öffnet die Seite, Stern ist aktiv');
  await p.goto('http://localhost:8765/#favoriten'); await p.waitForTimeout(200);
  await p.screenshot({ path: ordner + '/favoriten-seiten.png', fullPage: true });
  pruef(!errs.length, 'Keine Skriptfehler' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await b.close();
  console.log(fehler ? fehler + ' Prüfung(en) fehlgeschlagen' : 'Alle Prüfungen bestanden');
  process.exit(fehler ? 1 : 0);
})();
