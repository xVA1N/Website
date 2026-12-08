// Prüft die Jahresübersicht der Urlaubskartei: Wochentage über jedem Monat, Wochenende grau hinterlegt.
// Seite über python3 -m http.server 8765, Aufruf: node werkzeuge/jahresuebersicht-test.js <Ausgabeordner>
const { chromium } = require('playwright');
const ordner = process.argv[2] || '/tmp';
(async () => {
  const b = await chromium.launch(); let fehler = 0; const errs = [];
  const pruef = (ok, t) => { console.log((ok ? 'OK   ' : 'FEHL ') + t); if (!ok) fehler++; };
  for (const schema of ['light', 'dark']) {
    const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, colorScheme: schema })).newPage();
    p.on('pageerror', e => errs.push(e.message));
    await p.goto('http://localhost:8765/#urlaub'); await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForTimeout(300);
    await p.evaluate(() => { uAnsicht.jahr = 2026; renderUrlaub(); });
    const r = await p.evaluate(() => {
      const m = document.querySelectorAll('#u-jahresansicht .u-mini');
      const kopf = [...m[0].querySelectorAll('.wt b')].map(x => x.textContent).join('');
      const jan = m[0].querySelectorAll('.g i:not(.x)');
      // 1.1.2026 ist Donnerstag: 3. Januar = Samstag, 5. Januar = Montag
      const we = getComputedStyle(jan[2]).backgroundColor, wt = getComputedStyle(jan[4]).backgroundColor;
      return { n: m.length, kopf, alleKopf: [...m].every(x => x.querySelectorAll('.wt b').length === 7), weKlasse: jan[2].classList.contains('we'), we, wt, tage: jan.length };
    });
    pruef(r.n === 12 && r.alleKopf && r.kopf === 'MDMDFSS', schema + ': 12 Monate mit Kopfzeile M D M D F S S');
    pruef(r.tage === 31 && r.weKlasse, schema + ': Januar hat 31 Tage, Samstag als Wochenende markiert');
    pruef(r.we !== 'rgba(0, 0, 0, 0)' && r.we !== r.wt, schema + ': Wochenende grau und anders als Werktage (' + r.we + ' / ' + r.wt + ')');
    // Brückentage für das gezeigte und das nächste Jahr; Tippen auf 2027 wechselt ins Jahr 2027
    const br = await p.evaluate(() => ({ j1: $('u-bruecken-jahr').textContent, j2: $('u-bruecken2-jahr').textContent, n2: document.querySelectorAll('#u-bruecken2 [data-u-bruecke]').length }));
    pruef(br.j1 === '2026' && br.j2 === '2027' && br.n2 > 0, schema + ': Brückentage 2026 und 2027 (' + br.n2 + ' Vorschläge 2027)');
    if (schema === 'light') {
      await p.evaluate(() => { document.querySelectorAll('details.u-klapp').forEach(d => { if (d.querySelector('#u-bruecken2')) d.open = true; }); });
      const ziel = await p.getAttribute('#u-bruecken2 [data-u-bruecke]', 'data-u-bruecke');
      await p.click('#u-bruecken2 [data-u-bruecke]');
      const nach = await p.evaluate(() => ({ jahr: uAnsicht.jahr, von: $('u-von').value, j2: $('u-bruecken2-jahr').textContent }));
      pruef(nach.jahr === 2027 && nach.von === ziel.split('|')[0] && nach.j2 === '2028', 'Vorschlag 2027 übernommen, Ansicht 2027, darunter 2028');
      await p.evaluate(() => { uAnsicht.jahr = 2026; renderUrlaub(); });
    }
    await p.locator('#u-jahresansicht').scrollIntoViewIfNeeded(); await p.screenshot({ path: ordner + '/jahresuebersicht-' + schema + '.png' });
  }
  pruef(!errs.length, 'Keine Skriptfehler' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await b.close();
  console.log(fehler ? fehler + ' Prüfung(en) fehlgeschlagen' : 'Alle Prüfungen bestanden');
  process.exit(fehler ? 1 : 0);
})();
