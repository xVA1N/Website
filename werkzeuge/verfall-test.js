// Prüft den Verfall von Überstunden: Tag der Leistung + 6 Monate, Abbau älteste zuerst,
// Anzeige oben in der Urlaubskartei und auf der Seite „Dienstzeit“.
// Seite über python3 -m http.server 8765, Aufruf: node werkzeuge/verfall-test.js <Ausgabeordner>
const { chromium } = require('playwright');
const ordner = process.argv[2] || '/tmp';
(async () => {
  const b = await chromium.launch(); let fehler = 0; const errs = [];
  const pruef = (ok, t) => { console.log((ok ? 'OK   ' : 'FEHL ') + t); if (!ok) fehler++; };
  for (const schema of ['light', 'dark']) {
    const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, colorScheme: schema })).newPage();
    p.on('pageerror', e => errs.push(e.message));
    await p.goto('http://localhost:8765/#urlaub'); await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForTimeout(300);
    if (schema === 'light') {
      const f = await p.evaluate(() => [mhFrist('2026-07-04'), mhFrist('2026-08-31'), mhFrist('2027-08-31')]);
      pruef(f.join() === '2027-01-04,2027-02-28,2028-02-29', 'Frist = Tag + 6 Monate, am Monatsende gekappt: ' + f.join());
    }
    // A: vor 5 Monaten 6 Std.; B: vor 3 Monaten 8 Std. und danach 2 Std. abgebaut → älteste zuerst: A noch 4 Std.
    const r = await p.evaluate(() => {
      const h = new Date(), t = (m, d) => iso(new Date(h.getFullYear(), h.getMonth() - m, d));
      const A = t(5, 10), B = t(3, 10), B2 = t(3, 20);
      MEHRARBEIT = [{ id: 'a', datum: A, std: 6, notiz: '' }, { id: 'b', datum: B, std: 8, notiz: '' }, { id: 'c', datum: B2, std: -2, notiz: '' }]; mhSpeichern();
      DUZ_DIENSTE = []; duzSpeichern(); UZ.eintraege = []; uSpeichern(); renderUrlaub();
      return { v: mhVerfall(), A, fA: mhFrist(A), text: $('u-kurz').textContent };
    });
    pruef(r.v.naechst && r.v.naechst.frist === r.fA && r.v.naechst.std === 4, schema + ': nächster Verfall 4 Std. am ' + r.fA + ': ' + JSON.stringify(r.v.naechst));
    pruef(/4 Std\. verfallen \d\d\.\d\d\.\d\d$/.test(r.text), schema + ': oben rechts angezeigt: ' + r.text.replace(/\s+/g, ' '));
    // Dienstzeitausgleich in der Urlaubskartei baut weiter ab: 1 Tag (Dienstzeit des Wochentags) nach B
    const r2 = await p.evaluate(() => {
      const h = new Date(); let d = new Date(h.getFullYear(), h.getMonth() - 2, 10); while (istFrei(d) || !stundenAm(DZ_TAGE[d.getDay() - 1][1])) d = plusTage(d, 1);
      const std = stundenAm(DZ_TAGE[d.getDay() - 1][1]);
      UZ.eintraege = [{ id: 'z', art: 'dza', status: 'genehmigt', von: iso(d), bis: iso(d) }]; uSpeichern(); renderUrlaub();
      return { std, v: mhVerfall() };
    });
    // 4 (Rest A) + 6 (Rest B) = 10 Std.; ein Ausgleichstag mit std Stunden nimmt zuerst A
    const restA = Math.max(0, 4 - r2.std);
    pruef(restA > 0 ? r2.v.naechst.std === Math.round(restA * 100) / 100 : r2.v.naechst.frist !== r.fA, schema + ': Ausgleichstag (' + r2.std + ' Std.) baut die ältesten Stunden zuerst ab: ' + JSON.stringify(r2.v.naechst));
    await p.screenshot({ path: ordner + '/verfall-' + schema + '.png' });
    await p.goto('http://localhost:8765/#duz'); await p.waitForTimeout(300);
    pruef(/Als Nächstes verfallen/.test(await p.textContent('#mh-summe')), schema + ': auch auf der Seite „Dienstzeit“');
    // Ohne Stunden mit Datum: keine Zeile
    await p.goto('http://localhost:8765/#urlaub');
    await p.evaluate(() => { MEHRARBEIT = []; mhSpeichern(); UZ.eintraege = []; UZ.konten = { [new Date().getFullYear()]: { dza: { neu: 16 } } }; uSpeichern(); renderUrlaub(); });
    pruef(!/verfallen/.test(await p.textContent('#u-kurz')), schema + ': Stunden ohne Datum (von Hand im Konto) → keine Verfallszeile');
  }
  pruef(!errs.length, 'Keine Skriptfehler' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await b.close();
  console.log(fehler ? fehler + ' Prüfung(en) fehlgeschlagen' : 'Alle Prüfungen bestanden');
  process.exit(fehler ? 1 : 0);
})();
