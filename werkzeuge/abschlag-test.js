// Prüft die vorläufigen Abschläge 2025/2026: Beträge gegen die Anlagen 1 und 7 des BMI-Rundschreibens vom 3.9.2025,
// Schalter im Rechner (an/aus, gespeichert), Texte zum Stand, hell und dunkel. Seite über python3 -m http.server 8765.
// Aufruf: node werkzeuge/abschlag-test.js <Ausgabeordner für Bildschirmfotos>
const { chromium } = require('playwright');
const aus = process.argv[2] || '/tmp';
(async () => {
  const b = await chromium.launch(); let fehler = 0; const errs = [];
  const pruef = (ok, t) => { console.log((ok ? 'OK   ' : 'FEHL ') + t); if (!ok) fehler++; };
  const p = await b.newPage({ viewport: { width: 390, height: 844 } });
  p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8765/#rechner'); await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForTimeout(600);

  // Voreinstellung: Abschlag an. Werte laut Anlage 7 (ab 1. Mai 2026) des Rundschreibens
  const w = await p.evaluate(() => ({
    a5: D.grundgehaltA.A5, a7: D.grundgehaltA.A7, a9: D.grundgehaltA.A9, a13: D.grundgehaltA.A13, a15: D.grundgehaltA.A15,
    b2: D.grundgehaltB.B2, b6: D.grundgehaltB.B6, b10: D.grundgehaltB.B10, b11: D.grundgehaltB.B11,
    erh: D.erhoehungsbetraege.map(e => e.betrag), fz: D.familienzuschlag,
    az: ['gefr', 'hgefr', 'ostgefr', 'stkorp', 'ofw', 'hfw', 'ostfw', 'sthptm'].map(k => D.amtszulagen[k].betrag),
    duz: D.duz.saetze, fue: D.fuehrungszulagen[0].betrag, avz: D.auslandsverwendung.tagessatzJeStufe[6],
    cyber: D.stellenzulagen.filter(z => z.id === 'cyber')[0].staffel[0].betrag,
    eins: abschlagSchritte(new Date(2025, 5, 1)).length, null0: abschlagSchritte(new Date(2025, 0, 1)).length
  }));
  const gleich = (a, e) => JSON.stringify(a) === JSON.stringify(e);
  pruef(gleich(w.a5, [2941.92, 3030.68, 3101.97, 3171.84, 3241.72, 3313.02, 3382.83, 3451.24]), 'A 5 wie Anlage 7');
  pruef(gleich(w.a7, [3138.37, 3230.07, 3350.86, 3474.5, 3595.28, 3717.53, 3809.21, 3900.87]), 'A 7 wie Anlage 7');
  pruef(gleich(w.a9, [3551.63, 3660.77, 3832.5, 4007.09, 4178.78, 4295.5, 4416.92, 4535.33]), 'A 9 wie Anlage 7');
  pruef(gleich(w.a13, [5343.23, 5598.03, 5851.33, 6106.15, 6281.51, 6458.41, 6633.75, 6806.11]), 'A 13 wie Anlage 7');
  pruef(gleich(w.a15, [6659.23, 6956.02, 7182.35, 7408.7, 7635.02, 7859.85, 8084.7, 8308]), 'A 15 wie Anlage 7');
  pruef(w.b2 === 9615.07 && w.b6 === 12041.8 && w.b10 === 16530.96, 'B 2, B 6, B 10 wie Anlage 7');
  pruef(gleich(w.erh, [26.63, 11.62]), 'Erhöhungsbeträge 26,63 und 11,62');
  pruef(w.fz.verheiratet === 181.36 && w.fz.erstesKind === 154.99 && w.fz.zweitesKind === 154.99 && w.fz.jedesWeitereKind === 482.89, 'Familienzuschlag wie Anlage 7');
  pruef(w.fz.plusErstesKind['A3-A5'] === 5.37 && w.fz.plusWeiteresKind.A3 === 26.84, 'Zusatzbeträge A 3 bis A 5 unverändert');
  pruef(gleich(w.az, [49.04, 10.58, 52.65, 52.65, 65.39, 84.24, 392.01, 398.38]), 'Amtszulagen wie Anlage 7');
  pruef(w.duz.sonnFeiertag === 6.68 && w.duz.samstag === 1.57 && w.duz.nacht === 3.15, 'DuZ 6,68 / 1,57 / 3,15');
  pruef(w.fue === 150 && w.cyber === 150 && w.avz === 153, 'Führungs-, Stellenzulage und AVZ unverändert');
  pruef(w.eins === 1 && w.null0 === 0, 'Schritte nach Datum (Juni 2025: einer, Januar 2025: keiner)');

  pruef(await p.isVisible('#abschlag-wrap') && await p.isChecked('#abschlag-check'), 'Schalter sichtbar und an');
  pruef(/vorläufiger Abschlag/.test(await p.textContent('.result .tag')), 'Stand-Etikett: ' + await p.textContent('.result .tag'));
  pruef(/\+3 % ab 1\. April 2025 und \+2,8 % ab 1\. Mai 2026/.test(await p.textContent('#abschlag-sub')), 'Erklärung am Schalter');
  const bruttoAn = await p.textContent('#brutto');
  await p.evaluate(() => document.querySelector('.result').scrollIntoView());
  await p.waitForTimeout(200); await p.screenshot({ path: aus + '/abschlag-hell.png' });
  await p.emulateMedia({ colorScheme: 'dark' }); await p.waitForTimeout(200);
  await p.screenshot({ path: aus + '/abschlag-dunkel.png' });
  await p.emulateMedia({ colorScheme: 'light' });

  // Ausschalten: Seite lädt neu, gesetzliche Tabellen 2024
  await Promise.all([p.waitForNavigation(), p.click('#abschlag-check')]); await p.waitForTimeout(600);
  const g = await p.evaluate(() => ({ a5: D.grundgehaltA.A5[0], ofw: D.amtszulagen.ofw.betrag, nacht: D.duz.saetze.nacht, ls: localStorage.getItem('meinkamerad-abschlag'), stand: D.stand.gueltigAb }));
  pruef(g.a5 === 2778.44 && g.ofw === 61.76 && g.nacht === 2.97 && g.stand === '1. März 2024', 'Aus: Tabellen vom 1. März 2024');
  pruef(g.ls === 'aus' && !(await p.isChecked('#abschlag-check')), 'Aus bleibt gespeichert');
  const bruttoAus = await p.textContent('#brutto');
  const zahl = t => parseFloat(t.replace(/[^\d,]/g, '').replace(',', '.'));
  pruef(zahl(bruttoAn) > zahl(bruttoAus), 'Brutto mit Abschlag höher: ' + bruttoAn + ' gegen ' + bruttoAus);
  pruef(/1\. März 2024/.test(await p.textContent('#rechtsstand')), 'Rechtsstand-Hinweis nennt 1. März 2024');

  // Wieder einschalten
  await Promise.all([p.waitForNavigation(), p.click('#abschlag-check')]); await p.waitForTimeout(600);
  pruef(await p.evaluate(() => D.grundgehaltA.A5[0]) === 2941.92, 'Wieder an: Abschlag eingerechnet');

  console.log('Skriptfehler', errs); if (errs.length) fehler++;
  console.log(fehler ? fehler + ' Prüfungen fehlgeschlagen' : 'Alle Prüfungen bestanden'); await b.close(); process.exit(fehler ? 1 : 0);
})();
