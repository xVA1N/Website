// Prüft die aufgeräumte Urlaubskartei (Vorschlag C): Kurzübersicht, ein Kalender mit Umschalter Monat/Jahr,
// Jahresansicht mit Wochentagen und grauem Wochenende, Brückentage (Liste mit Jahr-Knöpfen, Schalter im Kalender),
// zugeklappte Abschnitte. Seite über python3 -m http.server 8765, Aufruf: node werkzeuge/jahresuebersicht-test.js <Ausgabeordner>
const { chromium } = require('playwright');
const ordner = process.argv[2] || '/tmp';
(async () => {
  const b = await chromium.launch(); let fehler = 0; const errs = [];
  const pruef = (ok, t) => { console.log((ok ? 'OK   ' : 'FEHL ') + t); if (!ok) fehler++; };
  for (const schema of ['light', 'dark']) {
    const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, colorScheme: schema })).newPage();
    p.on('pageerror', e => errs.push(e.message));
    await p.goto('http://localhost:8765/#urlaub');
    await p.evaluate(() => { localStorage.clear(); localStorage.setItem('meinkamerad-urlaub', JSON.stringify({ land: 'BY', konten: { 2026: { urlaub: { neu: 30 } } },
      eintraege: [{ id: 'e1', art: 'urlaub', status: 'genehmigt', von: '2026-02-09', bis: '2026-02-13' }] })); });
    await p.reload(); await p.waitForTimeout(300);
    await p.evaluate(() => { uAnsicht.jahr = 2026; uAnsicht.monat = 4; renderUrlaub(); });
    // Kurzübersicht und zugeklappte Abschnitte
    const kurz = (await p.textContent('#u-kurz')).replace(/\s+/g, ' ');
    pruef(/25 Tage Urlaub übrig/.test(kurz) && /0 Std\. Ausgleich/.test(kurz), schema + ': Kurzübersicht in einer Zeile: ' + kurz);
    pruef(await p.evaluate(() => !$('u-konten-klapp').open && document.querySelectorAll('#view-urlaub details.u-klapp').length === 1 && !$('u-mehr').open && $('u-form-klapp').hidden && !$('u-form-auf').hidden), schema + ': Konto zu, ein einziger zugeklappter Block, Knopf „Zeitraum eintragen“ statt Formular');
    await p.click('#u-kal [data-tag="2026-05-12"]');
    pruef(await p.evaluate(() => !$('u-form-klapp').hidden && $('u-form-auf').hidden && $('u-form-anz').textContent === '12.05.'), schema + ': Tag antippen öffnet das Formular');
    await p.click('#u-form-zu');
    await p.evaluate(() => { $('u-von').value = ''; $('u-bis').value = ''; uAnsicht.auswahlStart = ''; renderUrlaub(); });
    pruef(await p.evaluate(() => $('u-form-klapp').hidden && !$('u-form-auf').hidden), schema + ': ✕ schließt das Formular');
    pruef(/1 Eintrag/.test(await p.textContent('#u-eintraege-anz')) && /Bayern/.test(await p.textContent('#u-land-anz')), schema + ': Zähler in den Überschriften');
    await p.screenshot({ path: ordner + '/urlaub-c-monat-' + schema + '.png' });
    // Umschalten auf Jahr: Pfeile wechseln das Jahr
    await p.click('#u-modus label:nth-child(2)');
    const jahr = await p.evaluate(() => ({ monatAus: $('u-ansicht-monat').hidden, jahrAn: !$('u-ansicht-jahr').hidden, titel: $('u-monat').textContent, gespeichert: JSON.parse(localStorage.getItem('meinkamerad-urlaub')).kalModus }));
    pruef(jahr.monatAus && jahr.jahrAn && jahr.titel === '2026' && jahr.gespeichert === 'jahr', schema + ': Umschalter Jahr zeigt Jahresansicht, Titel 2026, gespeichert');
    const r = await p.evaluate(() => {
      const m = document.querySelectorAll('#u-jahresansicht .u-mini');
      const kopf = [...m[0].querySelectorAll('.wt b')].map(x => x.textContent).join('');
      const jan = m[0].querySelectorAll('.g i:not(.x)');
      return { n: m.length, kopf, weKlasse: jan[2].classList.contains('we'), we: getComputedStyle(jan[2]).backgroundColor, wt: getComputedStyle(jan[4]).backgroundColor, tage: jan.length };
    });
    pruef(r.n === 12 && r.kopf === 'MDMDFSS' && r.tage === 31 && r.weKlasse, schema + ': 12 Monate mit M D M D F S S, Januar 31 Tage');
    pruef(r.we !== 'rgba(0, 0, 0, 0)' && r.we !== r.wt, schema + ': Wochenende grau (' + r.we + ' / ' + r.wt + ')');
    // Brückentage-Schalter direkt am Kalender
    pruef(await p.evaluate(() => !document.querySelector('.bruecke') && /Brückentage 2026 zeigen/.test($('u-bruecken-kal-t').textContent)), schema + ': Schalter „Brückentage 2026 zeigen“, aus');
    await p.check('#u-bruecken-kal');
    const k = await p.evaluate(() => {
      const tage = new Set(); brueckentage(2026).forEach(x => { for (let d = vonIso(x.von); iso(d) <= x.bis; d = plusTage(d, 1)) if (!eintragAm(iso(d))) tage.add(iso(d)); });
      return { tage: tage.size, mini: document.querySelectorAll('#u-jahresansicht .g i.bruecke').length, leg: !$('u-leg-bruecke').hidden, gesp: JSON.parse(localStorage.getItem('meinkamerad-urlaub')).brueckenZeigen };
    });
    pruef(k.tage > 0 && k.mini === k.tage && k.leg && k.gesp['2026'], schema + ': ' + k.tage + ' Brückentage schraffiert, Legende, gespeichert');
    await p.locator('#u-monat').scrollIntoViewIfNeeded(); await p.screenshot({ path: ordner + '/urlaub-c-jahr-' + schema + '.png' });
    // Weiter ins Jahr 2027: Schalter gilt je Jahr
    await p.click('#u-monat-vor');
    pruef(await p.evaluate(() => uAnsicht.jahr === 2027 && $('u-monat').textContent === '2027' && !$('u-bruecken-kal').checked && !document.querySelector('#u-jahresansicht .bruecke')), schema + ': Pfeil → 2027, Schalter für 2027 eigener (aus)');
    await p.click('#u-monat-zurueck');
    // Tippen auf einen Monat → Monatsansicht
    await p.click('#u-jahresansicht .u-mini >> nth=4');
    pruef(await p.evaluate(() => UZ.kalModus === 'monat' && uAnsicht.monat === 4 && !$('u-ansicht-monat').hidden && document.querySelectorAll('#u-kal .u-tag.bruecke').length > 0), schema + ': Tipp auf Mai öffnet Monatsansicht mit Brückentagen');
    // Brückentage-Liste mit Jahr-Knöpfen
    await p.evaluate(() => { $('u-mehr').open = true; });
    pruef(await p.evaluate(() => $('u-bruecken-jahr').textContent === '2026' && $('u-bruecken2-jahr').textContent === '2027' && /2026/.test($('u-bruecken-anz').textContent)), schema + ': Liste zeigt 2026, Knöpfe 2026 / 2027');
    await p.click('#u-br-jahre label:nth-child(2)');
    const l = await p.evaluate(() => ({ anz: $('u-bruecken-anz').textContent, erste: document.querySelector('#u-bruecken [data-u-bruecke]').getAttribute('data-u-bruecke') }));
    pruef(/2027/.test(l.anz) && l.erste.startsWith('2027'), schema + ': Knopf 2027 zeigt Vorschläge 2027: ' + l.anz);
    await p.click('#u-bruecken [data-u-bruecke]');
    const nach = await p.evaluate(() => ({ jahr: uAnsicht.jahr, von: $('u-von').value }));
    pruef(nach.jahr === 2027 && nach.von === l.erste.split('|')[0], schema + ': Vorschlag 2027 übernommen, Kalender springt nach 2027');
    // Bundesland ändern aus dem Kalender-Hinweis
    await p.evaluate(() => { $('u-mehr').open = false; });
    await p.click('[data-u-land-auf]');
    pruef(await p.evaluate(() => $('u-mehr').open), schema + ': „Bundesland ändern“ klappt den Block auf');
    // Nichts ragt über den rechten Rand (Dezember: langer Monatsname, Umschalter, Schalter)
    await p.evaluate(() => { UZ.kalModus = 'monat'; uAnsicht.jahr = 2026; uAnsicht.monat = 11; renderUrlaub(); });
    const rand = await p.evaluate(() => { const pan = document.querySelector('.u-kal-panel'), innen = pan.getBoundingClientRect().right - 16;
      return { titel: $('u-monat').textContent, zuBreit: [$('u-modus'), $('u-kal'), $('u-dienste-zeigen'), $('u-monat-vor')].filter(el => el.getBoundingClientRect().right > innen + 1).map(el => el.id), scroll: pan.scrollWidth <= pan.clientWidth }; });
    pruef(rand.titel === 'Dez. 2026' && !rand.zuBreit.length && rand.scroll, schema + ': Dezember passt in die Breite (' + rand.titel + (rand.zuBreit.length ? ', zu breit: ' + rand.zuBreit.join(', ') : '') + ')');
    // Eigene Farbe für Erholungsurlaub
    await p.evaluate(() => { UZ.eintraege = [{ id: 'e9', art: 'urlaub', status: 'genehmigt', von: '2026-12-21', bis: '2026-12-23' }]; uSpeichern(); renderUrlaub(); $('u-mehr').open = true;
      const i = $('u-farbe-urlaub'); i.value = '#d64545'; i.dispatchEvent(new Event('change', { bubbles: true })); });
    const f = await p.evaluate(() => ({ tag: getComputedStyle(document.querySelector('#u-kal .u-tag.art-urlaub')).backgroundColor, leg: getComputedStyle(document.querySelector('.u-legende .l-ug'), '::before').backgroundColor,
      gesp: JSON.parse(localStorage.getItem('meinkamerad-urlaub')).farben.urlaub, std: !document.querySelector('[data-u-farbe-weg="urlaub"]').hidden }));
    pruef(f.tag === 'rgb(214, 69, 69)' && f.leg === 'rgb(214, 69, 69)' && f.gesp === '#d64545' && f.std, schema + ': eigene Farbe in Kalender und Legende, gespeichert');
    await p.locator('#u-kal').scrollIntoViewIfNeeded(); await p.screenshot({ path: ordner + '/urlaub-farbe-' + schema + '.png' });
    await p.click('[data-u-farbe-weg="urlaub"]');
    pruef(await p.evaluate(() => !(JSON.parse(localStorage.getItem('meinkamerad-urlaub')).farben || {}).urlaub && !$('view-urlaub').classList.contains('uf-urlaub')), schema + ': „Standard“ setzt die Farbe zurück');
  }
  pruef(!errs.length, 'Keine Skriptfehler' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await b.close();
  console.log(fehler ? fehler + ' Prüfung(en) fehlgeschlagen' : 'Alle Prüfungen bestanden');
  process.exit(fehler ? 1 : 0);
})();
