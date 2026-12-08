// Prüft die Markierung „Heute“ in der Urlaubskartei: roter Kreis im Monat, Rand in der Jahresansicht, Knopf „Heute“.
// Seite über python3 -m http.server 8765, Aufruf: node werkzeuge/heute-test.js <Ausgabeordner>
const { chromium } = require('playwright');
const ordner = process.argv[2] || '/tmp';
(async () => {
  const b = await chromium.launch(); let fehler = 0; const errs = [];
  const pruef = (ok, t) => { console.log((ok ? 'OK   ' : 'FEHL ') + t); if (!ok) fehler++; };
  for (const schema of ['light', 'dark']) {
    const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, colorScheme: schema })).newPage();
    p.on('pageerror', e => errs.push(e.message));
    await p.goto('http://localhost:8765/#urlaub'); await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForTimeout(300);
    const r = await p.evaluate(() => {
      const h = iso(new Date()), tag = document.querySelector('#u-kal [data-tag="' + h + '"]'), z = tag && tag.querySelector('.u-heute-z');
      return { heute: tag && tag.classList.contains('heute'), kreis: z && getComputedStyle(z).borderRadius, bg: z && getComputedStyle(z).backgroundColor, label: tag && tag.getAttribute('aria-label'),
        andere: document.querySelectorAll('#u-kal .u-heute-z').length };
    });
    pruef(r.heute && r.kreis === '50%' && r.bg !== 'rgba(0, 0, 0, 0)' && r.andere === 1 && /^Heute, /.test(r.label), schema + ': heutiger Tag mit rotem Kreis (' + r.bg + '), Ansage „' + r.label + '“');
    await p.locator('#u-kal').scrollIntoViewIfNeeded(); await p.screenshot({ path: ordner + '/heute-monat-' + schema + '.png' });
    // Feiertag im Monat: Punkt unter der Zahl (25.12.)
    await p.evaluate(() => { uAnsicht.jahr = new Date().getFullYear(); uAnsicht.monat = 11; renderUrlaub(); });
    const mft = await p.evaluate(() => { const t = document.querySelector('#u-kal [data-tag="' + uAnsicht.jahr + '-12-25"]'), a = getComputedStyle(t, '::after');
      return { klasse: t.classList.contains('ft'), w: a.width, r: a.borderRadius, bg: getComputedStyle(t).backgroundColor }; });
    pruef(mft.klasse && mft.w === '6px' && mft.r === '50%', schema + ': Feiertag im Monat als roter Punkt');
    await p.click('#u-heute');
    // Woanders hinblättern, dann „Heute“
    await p.click('#u-monat-vor'); await p.click('#u-monat-vor');
    pruef(await p.evaluate(() => !document.querySelector('#u-kal .u-heute-z')), schema + ': in anderem Monat kein Heute-Kreis');
    await p.click('#u-heute');
    pruef(await p.evaluate(() => uAnsicht.monat === new Date().getMonth() && uAnsicht.jahr === new Date().getFullYear() && !!document.querySelector('#u-kal .u-heute-z')), schema + ': Knopf „Heute“ springt zurück');
    // Jahresansicht
    await p.click('#u-modus label:nth-child(2)');
    const j = await p.evaluate(() => { const i = document.querySelectorAll('#u-jahresansicht .g i.heute'); return { n: i.length, rand: i[0] && getComputedStyle(i[0]).boxShadow }; });
    pruef(j.n === 1 && /2px/.test(j.rand), schema + ': Jahresansicht markiert genau einen Tag');
    // Feiertage: roter Punkt in Monat und Jahr (1. Januar)
    const ft = await p.evaluate(() => { const jan1 = document.querySelectorAll('#u-jahresansicht .u-mini')[0].querySelectorAll('.g i:not(.x)')[0], cs = getComputedStyle(jan1);
      return { klasse: jan1.classList.contains('ft'), bild: cs.backgroundImage, farbe: cs.backgroundColor, rot: getComputedStyle(document.body).getPropertyValue('--rot').trim() }; });
    pruef(ft.klasse && /radial-gradient/.test(ft.bild) && !/^rgb\(198, 40, 40\)|^rgb\(255, 122, 110\)/.test(ft.farbe), schema + ': Feiertag in der Jahresansicht als Punkt, Feld nicht rot gefüllt (' + ft.farbe + ')');
    await p.locator('#u-jahresansicht').scrollIntoViewIfNeeded(); await p.screenshot({ path: ordner + '/heute-jahr-' + schema + '.png' });
  }
  pruef(!errs.length, 'Keine Skriptfehler' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await b.close();
  console.log(fehler ? fehler + ' Prüfung(en) fehlgeschlagen' : 'Alle Prüfungen bestanden');
  process.exit(fehler ? 1 : 0);
})();
