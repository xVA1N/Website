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
    // Schalter: Brückentage 2026 im Kalender (Monatsansicht und Jahresübersicht), 2027 getrennt
    pruef(await p.evaluate(() => !document.querySelector('.bruecke')), schema + ': ohne Schalter keine Brückentage im Kalender');
    await p.evaluate(() => { document.querySelectorAll('details.u-klapp').forEach(d => d.open = true); });
    await p.check('#u-bruecken-kal');
    const k = await p.evaluate(() => {
      const v = brueckentage(2026), tage = []; v.forEach(x => { for (let d = vonIso(x.von); iso(d) <= x.bis; d = plusTage(d, 1)) tage.push(iso(d)); });
      const mini = document.querySelectorAll('#u-jahresansicht .g i.bruecke').length;
      uAnsicht.monat = +tage[0].slice(5, 7) - 1; renderUrlaub();
      const imMonat = tage.filter(t => t.slice(0, 7) === tage[0].slice(0, 7)).length;
      return { tage: tage.length, mini, monat: document.querySelectorAll('#u-kal .u-tag.bruecke').length, imMonat, gespeichert: JSON.parse(localStorage.getItem('meinkamerad-urlaub')).brueckenZeigen, leg: !$('u-leg-bruecke').hidden };
    });
    pruef(k.tage > 0 && k.mini === k.tage && k.monat === k.imMonat && k.gespeichert['2026'] && !k.gespeichert['2027'] && k.leg,
      schema + ': Schalter 2026 zeigt ' + k.tage + ' Tage schraffiert, Monat ' + k.monat + ', gespeichert, Legende');
    const farbe = await p.evaluate(() => getComputedStyle(document.querySelector('#u-kal .u-tag.bruecke')).backgroundImage);
    pruef(/repeating-linear-gradient/.test(farbe), schema + ': schraffiert');
    await p.locator('#u-kal').scrollIntoViewIfNeeded(); await p.screenshot({ path: ordner + '/bruecke-monat-' + schema + '.png' });
    await p.check('#u-bruecken2-kal');
    pruef(await p.evaluate(() => JSON.parse(localStorage.getItem('meinkamerad-urlaub')).brueckenZeigen['2027'] === true), schema + ': Schalter 2027 getrennt gespeichert');
    await p.uncheck('#u-bruecken-kal');
    pruef(await p.evaluate(() => !document.querySelector('#u-jahresansicht .bruecke')), schema + ': Schalter 2026 aus');
    await p.check('#u-bruecken-kal');
    await p.locator('#u-jahresansicht').scrollIntoViewIfNeeded(); await p.screenshot({ path: ordner + '/jahresuebersicht-' + schema + '.png' });
  }
  pruef(!errs.length, 'Keine Skriptfehler' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await b.close();
  console.log(fehler ? fehler + ' Prüfung(en) fehlgeschlagen' : 'Alle Prüfungen bestanden');
  process.exit(fehler ? 1 : 0);
})();
