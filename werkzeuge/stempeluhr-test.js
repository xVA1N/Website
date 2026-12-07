// Prüft „Dienstzeit“: Stempeluhr (beginnen, Beginn ändern, beenden), Mehrarbeit je Dienst, Einträge von Hand,
// Übernahme ins Überstundenkonto der Urlaubskartei und die Kachel auf der Startseite.
// Seite über python3 -m http.server 8765, Aufruf: node werkzeuge/stempeluhr-test.js <Ausgabeordner>
const { chromium } = require('playwright');
const ordner = process.argv[2] || '/tmp';
(async () => {
  const b = await chromium.launch(); let fehler = 0; const errs = [];
  const pruef = (ok, t) => { console.log((ok ? 'OK   ' : 'FEHL ') + t); if (!ok) fehler++; };
  for (const schema of ['light', 'dark']) {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, colorScheme: schema });
    const p = await ctx.newPage();
    p.on('pageerror', e => errs.push(e.message));
    await p.goto('http://localhost:8765/#duz'); await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForTimeout(300);
    if (schema === 'light') {
      pruef(await p.evaluate(() => VIEWS.duz === 'Dienstzeit') && /Dienstzeit/.test(await p.textContent('#ck-werkzeuge')), 'Umbenannt in „Dienstzeit“');
      pruef(/Stempeluhr/.test(await p.textContent('#view-duz')), 'Stempeluhr steht oben auf der Seite');
      // Dienstzeiten Mo–Fr 07:00–16:00 mit 30 Min. Pause, Land Bayern
      await p.evaluate(() => {
        UZ.land = 'BY';
        ['mo', 'di', 'mi', 'do', 'fr'].forEach(k => { UZ.dienstzeiten = UZ.dienstzeiten || {}; UZ.dienstzeiten[k] = { b: '07:00', e: '16:00', p: 30 }; });
        uSpeichern();
      });
      // Mehrarbeit je Dienst: Mo 01.12.2026 06:45–18:00 = 11:15 − 9:00 = 2:15; Sa 05.12. 08:00–12:00 = 4:00;
      // 24-Std.-Wache Mi 02.12. 07:00 – Do 03.12. 07:00 = 24 − 9 (Mi 07–16 Uhr) = 15:00
      const r = await p.evaluate(() => {
        DUZ_DIENSTE = [{ id: 'a', start: '2026-12-01T06:45', ende: '2026-12-01T18:00' }, { id: 'b', start: '2026-12-05T08:00', ende: '2026-12-05T12:00' },
          { id: 'c', start: '2026-12-02T07:00', ende: '2026-12-03T07:00' }];
        duzSpeichern();
        const m = mhAuswerten(DUZ_DIENSTE); return { a: m.a, b: m.b, c: m.c, jahr: mhJahr(2026) };
      });
      pruef(r.a === 135 && r.b === 240 && r.c === 900, 'Mehrarbeit je Dienst 2:15 / 4:00 / 15:00: ' + [r.a, r.b, r.c].join(', '));
      pruef(await p.evaluate(() => mhDienst({ id: 'x', start: '2026-12-07T19:00', ende: '2026-12-07T22:00' })) === 180, 'Abenddienst Mo 19–22 Uhr = 3 Std. Mehrarbeit');
      pruef(await p.evaluate(() => mhDienst({ id: 'y', start: '2026-12-07T08:00', ende: '2026-12-07T15:00' })) === 0, 'Kürzerer Tag innerhalb der Dienstzeit = 0');
      pruef(r.jahr === 21.25, 'Mehrarbeit 2026 = 21,25 Std.: ' + r.jahr);
      // Von Hand: +2,5 und −0,25
      await p.evaluate(() => { state.duzMonat = '2026-12'; render(); });
      await p.fill('#mh-datum', '2026-12-04'); await p.fill('#mh-std', '2.5'); await p.fill('#mh-notiz', 'Übung'); await p.click('#mh-add');
      await p.fill('#mh-datum', '2026-12-04'); await p.fill('#mh-std', '0.25'); await p.click('#mh-art label:nth-child(2)'); await p.click('#mh-add');
      pruef(await p.evaluate(() => mhJahr(2026)) === 23.5, 'Mit Einträgen von Hand 23,5 Std.');
      const ma = (await p.textContent('#view-duz')).replace(/\s+/g, ' ');
      pruef(/Mehrarbeit 2026/.test(ma) && /23,5 Std\./.test(ma) && /Übung/.test(ma), 'Liste und Summe auf der Seite');
      await p.locator('#mh-titel').scrollIntoViewIfNeeded(); await p.screenshot({ path: ordner + '/ma-liste-hell.png' });
      // Überstundenkonto: 10 Std. von Hand im Feld + 23,5 Mehrarbeit, Übertrag nach 2027
      await p.evaluate(() => { UZ.konten = { 2026: { dza: { neu: 10 } } }; uSpeichern(); uAnsicht.jahr = 2026; });
      await p.goto('http://localhost:8765/#urlaub'); await p.waitForTimeout(300);
      await p.evaluate(() => { uAnsicht.jahr = 2026; renderUrlaub(); });
      const konto = (await p.textContent('#u-konten')).replace(/\s+/g, ' ');
      pruef(/Dazu 23,5 Std\. Mehrarbeit/.test(konto) && /33,5\s*Std\. übrig/.test(konto), 'Konto 2026: 10 + 23,5 = 33,5 Std. übrig');
      pruef(await p.evaluate(() => kontoWert('dza', 'alt', 2027)) === 33.5, 'Übertrag nach 2027 = 33,5 Std.');
      await p.locator('#u-konten').scrollIntoViewIfNeeded(); await p.screenshot({ path: ordner + '/ma-konto-hell.png' });
    }
    // Stempeluhr: beginnen, Beginn auf 3 Std. früher setzen, beenden
    await p.goto('http://localhost:8765/#duz'); await p.waitForTimeout(300);
    await p.click('#st-start');
    pruef(await p.evaluate(() => !!JSON.parse(localStorage.getItem('meinkamerad-stempel')).start), schema + ': Beginn gespeichert');
    await p.reload(); await p.waitForTimeout(300);
    pruef(/Im Dienst seit/.test(await p.textContent('#st-uhr')), schema + ': läuft nach Neuladen weiter');
    const frueher = await p.evaluate(() => { const d = new Date(Date.now() - 3 * 3600e3); return { t: iso(d), z: p2(d.getHours()) + ':' + p2(d.getMinutes()) }; });
    await p.click('#st-beginn'); await p.fill('#st-b-tag', frueher.t); await p.fill('#st-b-zeit', frueher.z); await p.click('#st-b-ok');
    pruef(/^3:0[01]$/.test((await p.textContent('.st-zeit')).trim()), schema + ': Uhr zeigt 3:00 nach Beginn ändern: ' + (await p.textContent('.st-zeit')));
    await p.screenshot({ path: ordner + '/stempeluhr-' + schema + '.png' });
    const vorher = await p.evaluate(() => DUZ_DIENSTE.length);
    await p.click('#st-ende');
    const nach = await p.evaluate(() => ({ n: DUZ_DIENSTE.length, st: localStorage.getItem('meinkamerad-stempel') }));
    pruef(nach.n === vorher + 1 && !nach.st, schema + ': Beenden speichert einen Dienst');
    pruef(/Gespeichert: 3:0[01] Std\./.test(await p.textContent('#st-meldung')), schema + ': Meldung nach dem Beenden: ' + await p.textContent('#st-meldung'));
    // Startseite: Kachel beginnt und beendet
    await p.goto('http://localhost:8765/#start'); await p.waitForTimeout(300);
    pruef(/Dienst beginnen/.test(await p.textContent('#ck-stempel')), schema + ': Startseite zeigt „Dienst beginnen“');
    await p.click('#ck-stempel [data-st]');
    pruef(/Dienst beenden/.test(await p.textContent('#ck-stempel')) && /Im Dienst seit/.test(await p.textContent('#ck-stempel')), schema + ': Startseite: Dienst läuft');
    await p.screenshot({ path: ordner + '/start-stempel-' + schema + '.png' });
    await p.evaluate(() => { STEMPEL.start = iso(new Date(Date.now() - 600e3)) + 'T' + p2(new Date(Date.now() - 600e3).getHours()) + ':' + p2(new Date(Date.now() - 600e3).getMinutes()); stSpeichern(); DUZ_DIENSTE = []; duzSpeichern(); });
    const n0 = await p.evaluate(() => DUZ_DIENSTE.length);
    await p.click('#ck-stempel [data-st]');
    pruef(await p.evaluate(() => DUZ_DIENSTE.length) === n0 + 1 && /Gespeichert/.test(await p.textContent('#ck-stempel')), schema + ': Startseite: Beenden speichert');
    // Verwerfen
    await p.goto('http://localhost:8765/#duz'); await p.waitForTimeout(200);
    await p.click('#st-start'); await p.click('#st-verwerfen'); await p.click('.inline-abfrage [data-ok]');
    pruef(await p.evaluate(() => !STEMPEL && !localStorage.getItem('meinkamerad-stempel')) && /Dienst beginnen/.test(await p.textContent('#st-uhr')), schema + ': Verwerfen');
    await ctx.close();
  }
  pruef(!errs.length, 'Keine Skriptfehler' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await b.close();
  console.log(fehler ? fehler + ' Prüfung(en) fehlgeschlagen' : 'Alle Prüfungen bestanden');
  process.exit(fehler ? 1 : 0);
})();
