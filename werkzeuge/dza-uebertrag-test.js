// Prüft den Dienstzeitausgleich: Übertrag des Rests aus dem Vorjahr und Anzeige von Tagen und Stunden je Eintrag.
// Seite über python3 -m http.server 8765, Aufruf: node werkzeuge/dza-uebertrag-test.js <Ausgabeordner>
const { chromium } = require('playwright');
const ordner = process.argv[2] || '/tmp';
(async () => {
  const b = await chromium.launch(); let fehler = 0; const errs = [];
  const pruef = (ok, t) => { console.log((ok ? 'OK   ' : 'FEHL ') + t); if (!ok) fehler++; };
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, colorScheme: 'dark' })).newPage();
  p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8765/#urlaub'); await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForTimeout(300);
  // Dienstzeiten Mo–Do 8 Std., Fr 5 Std.; 2026: 40 Std. erwirtschaftet, 2 DZA-Tage (Mo + Fr) verbraucht = 13 Std.
  await p.evaluate(() => {
    UZ.dienstzeiten = { mo: { b: '07:00', e: '15:30', p: 30 }, di: { b: '07:00', e: '15:30', p: 30 }, mi: { b: '07:00', e: '15:30', p: 30 }, do: { b: '07:00', e: '15:30', p: 30 }, fr: { b: '07:00', e: '12:00', p: 0 } };
    UZ.konten = { 2026: { dza: { neu: 40 } } };
    UZ.eintraege = [{ id: 'a', art: 'dza', von: '2026-11-02', bis: '2026-11-02', status: 'genehmigt' }, { id: 'b', art: 'dza', von: '2026-11-06', bis: '2026-11-06', status: 'genehmigt' },
      { id: 'c', art: 'dza', von: '2027-01-08', bis: '2027-01-08', status: 'genehmigt' }];
    uSpeichern();
  });
  const w = await p.evaluate(() => ({ alt2027: kontoWert('dza', 'alt', 2027), auto: dzaUebertragAuto(2027), alt2028: kontoWert('dza', 'alt', 2028), alt2026: kontoWert('dza', 'alt', 2026) }));
  pruef(w.alt2027 === 27 && w.auto, '2027 übernimmt 40 − 8 − 5 = 27 Std. aus 2026: ' + w.alt2027);
  pruef(w.alt2028 === 22 && w.alt2026 === 0, '2028 übernimmt 27 − 5 (Fr 08.01.2027) = 22 Std., 2025 ohne Daten = 0');
  await p.evaluate(() => { uAnsicht.jahr = 2027; renderUrlaub(); });
  const konto = await p.textContent('#u-konten');
  pruef(/27 Std\. automatisch aus 2026 übernommen/.test(konto) && await p.inputValue('#u-k-dza-alt') === '27', 'Hinweis und Feld „Aus 2026“ = 27');
  const liste = await p.textContent('#u-liste');
  pruef(/1 Tag\s*5 Std\./.test(liste), 'Eintrag zeigt Tage und Stunden: ' + liste.replace(/\s+/g, ' ').slice(0, 80));
  // Selbst eintragen überschreibt, Leeren stellt den Übertrag wieder her
  await p.fill('#u-k-dza-alt', '10'); await p.press('#u-k-dza-alt', 'Tab'); await p.waitForTimeout(150);
  pruef(await p.evaluate(() => kontoWert('dza', 'alt', 2027) === 10 && !dzaUebertragAuto(2027)), 'Eigener Wert 10 Std. gilt');
  await p.fill('#u-k-dza-alt', ''); await p.press('#u-k-dza-alt', 'Tab'); await p.waitForTimeout(150);
  pruef(await p.evaluate(() => kontoWert('dza', 'alt', 2027) === 27), 'Feld geleert: wieder 27 Std. aus dem Vorjahr');
  await p.locator('#u-konten').scrollIntoViewIfNeeded(); await p.screenshot({ path: ordner + '/dza-konto-dunkel.png' });
  await p.locator('#u-liste').scrollIntoViewIfNeeded(); await p.screenshot({ path: ordner + '/dza-liste-dunkel.png' });
  pruef(!errs.length, 'Keine Skriptfehler' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await b.close();
  console.log(fehler ? fehler + ' Prüfung(en) fehlgeschlagen' : 'Alle Prüfungen bestanden');
  process.exit(fehler ? 1 : 0);
})();
