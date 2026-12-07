// Prüft die Startseite (Cockpit): ohne Daten Einrichtungshinweis und Platzhalter, mit Profil, Urlaub und Diensten
// Netto, Stufe, Beförderung, Urlaub und DuZ; Suche über Werkzeuge, Dienstgrade und Lexikon; dunkle Darstellung.
// Aufruf: node werkzeuge/start-test.js <Ausgabeordner>; Seite über python3 -m http.server 8765 im Projektordner.
const { chromium } = require('playwright');
const aus = process.argv[2] || '.';
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 }); const errs = []; let fehler = 0;
  const pruef = (ok, t) => { console.log((ok ? 'OK   ' : 'FEHL ') + t); if (!ok) fehler++; };
  p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8765/'); await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForTimeout(500);
  // Ohne Daten
  pruef(await p.isVisible('#ck-einrichten') && /0 von 6/.test(await p.textContent('#ck-einrichten')), 'Ohne Daten: Einrichtung 0 von 6');
  pruef(!(await p.isVisible('[data-ck-zu]')), 'Ohne Profil lässt sich der Hinweis nicht ausblenden');
  pruef(await p.isVisible('.ck-hero.leer') && (await p.$$('.ck-stat.offen')).length === 4, 'Netto-Platzhalter und vier offene Karten');
  pruef(!(await p.isVisible('#rechtsstand')) && !(await p.isVisible('.kopfzeile')), 'Großer Rechtsstand-Kasten und Kopfzeile ausgeblendet');
  pruef((await p.$$('.ck-app')).length === 25, '25 Werkzeuge');
  await p.screenshot({ path: aus + '/start-leer.png' });
  await p.screenshot({ path: aus + '/start-leer-voll.png', fullPage: true });
  // Mit Daten: Profil, Urlaub, ein Dienst im laufenden Monat
  await p.evaluate(() => {
    const h = new Date(), m = h.getFullYear() + '-' + String(h.getMonth() + 1).padStart(2, '0'), j = h.getFullYear();
    localStorage.setItem('meinkamerad-profil', JSON.stringify({ tsk: 'heer', dienstgrad: 'ofw', bg: 'A7', stufe: 4, verheiratet: false, partner: false, kinder: 0, kgBei: 'ich', stkl: 1, kirche: false, pvMonat: 0, eintritt: '2019-07-01', stufeSeit: (j - 1) + '-04', dzEnde: '' }));
    const u = { land: 'NW', anspruch: {}, rest: {}, zusatz: {}, konten: {}, eintraege: [], tags: [], markierungen: [] };
    u.konten[j] = { urlaub: { neu: 30, alt: 4 } };
    u.eintraege.push({ id: 'e1', art: 'urlaub', status: 'genehmigt', von: j + '-03-02', bis: j + '-03-06' });
    localStorage.setItem('meinkamerad-urlaub', JSON.stringify(u));
    localStorage.setItem('meinkamerad-befoerderung', JSON.stringify({ laufbahn: 'fw', dg: 'ofw', eintritt: '2019-07-01', seit: '2024-10-01', bezug: { fw: '2022-10-01' } }));
    localStorage.setItem('meinkamerad-duz', JSON.stringify([{ id: 'd1', start: m + '-06T18:00', ende: m + '-07T08:00' }, { id: 'd2', start: m + '-13T18:00', ende: m + '-14T08:00' }]));
  });
  await p.reload(); await p.waitForTimeout(500);
  const txt = await p.textContent('#view-start');
  pruef(/Oberfeldwebel · A 7/.test(txt), 'Kopf mit Dienstgrad');
  pruef(!(await p.isVisible('#ck-einrichten')), 'Alles eingetragen: kein Einrichtungshinweis');
  const netto = await p.textContent('.ck-zahl'); pruef(/\d\.\d{3}/.test(netto), 'Netto angezeigt: ' + netto);
  const stats = await p.$$eval('.ck-stat', a => a.map(x => x.innerText.replace(/\n/g, ' ')));
  console.log('     Karten: ' + JSON.stringify(stats));
  pruef(stats.length === 4 && (await p.$$('.ck-stat.offen')).length === 0, 'Vier Karten mit Werten');
  pruef(/29 Tage/.test(stats[2]), 'Urlaub: 30 + 4 − 5 = 29 Tage');
  // Netto stimmt mit dem Rechner überein
  await p.click('[data-ck-rechner]'); await p.waitForTimeout(300);
  const rn = await p.evaluate(() => { state.frageDuz = true; render(); return document.getElementById('netto').textContent; });
  pruef(rn.replace(/\s/g, '') === netto.replace(/\s/g, ''), 'Netto wie im Rechner mit DuZ: ' + rn);
  await p.goto('http://localhost:8765/#start'); await p.waitForTimeout(300);
  await p.screenshot({ path: aus + '/start-daten.png' });
  await p.screenshot({ path: aus + '/start-daten-voll.png', fullPage: true });
  // Teilweise eingetragen: Hinweis mit Ausblenden
  await p.evaluate(() => localStorage.removeItem('meinkamerad-duz')); await p.reload(); await p.waitForTimeout(400);
  pruef(/5 von 6/.test(await p.textContent('#ck-einrichten')), 'Ohne Dienste: 5 von 6');
  await p.screenshot({ path: aus + '/start-teil.png' });
  await p.click('[data-ck-zu]'); await p.waitForTimeout(200);
  pruef(!(await p.isVisible('#ck-einrichten')) && await p.isVisible('.ck-stat.offen'), 'Ausgeblendet, Karte DuZ bleibt mit „Eintragen“');
  // Suche
  await p.fill('#ck-suche', 'puma'); await p.waitForTimeout(100);
  pruef(/Puma/.test(await p.textContent('#ck-treffer')) && !(await p.isVisible('#ck-inhalt')), 'Suche findet Lexikon-Eintrag');
  await p.fill('#ck-suche', 'oberfeld'); await p.waitForTimeout(100);
  pruef(/Oberfeldwebel/.test(await p.textContent('#ck-treffer')), 'Suche findet Dienstgrad');
  await p.fill('#ck-suche', 'urlaub'); await p.waitForTimeout(100);
  await p.screenshot({ path: aus + '/start-suche.png' });
  await p.press('#ck-suche', 'Enter'); await p.waitForTimeout(300);
  pruef(await p.evaluate(() => location.hash === '#urlaub'), 'Enter öffnet ersten Treffer');
  // Dunkel
  await p.emulateMedia({ colorScheme: 'dark' }); await p.goto('http://localhost:8765/#start'); await p.waitForTimeout(400);
  await p.screenshot({ path: aus + '/start-dunkel.png' });
  console.log('Skriptfehler', errs); if (errs.length) fehler++;
  console.log(fehler ? fehler + ' Prüfungen fehlgeschlagen' : 'Alle Prüfungen bestanden'); await b.close(); process.exit(fehler ? 1 : 0);
})();
