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
      // Dezember: Di 01.12. 06:45–18:00 = 2:15 außerhalb − 15 Min. Pause (45 Pflicht, 30 schon drin) = 2:00;
      // Sa 05.12. 08:00–12:00 = 4:00; Wache Mi 02.12. 07:00 – Do 03.12. 07:00 = 15:00 − 0:15 = 14:45
      const r = await p.evaluate(() => {
        DUZ_DIENSTE = [{ id: 'a', start: '2026-12-01T06:45', ende: '2026-12-01T18:00' }, { id: 'b', start: '2026-12-05T08:00', ende: '2026-12-05T12:00' },
          { id: 'c', start: '2026-12-02T07:00', ende: '2026-12-03T07:00' },
          // November: Rufbereitschaft Fr 16:00 – Mo 08:00 (64 Std., 2 Std. Einsatz), Dienstreise Mo 16.11. 05:00–20:00
          { id: 'r', art: 'ruf', einsatz: 120, start: '2026-11-06T16:00', ende: '2026-11-09T08:00' }, { id: 's', art: 'reise', start: '2026-11-16T05:00', ende: '2026-11-16T20:00' },
          // Oktober: 3 Std. am Samstag (unter der 5-Stunden-Grenze); September: 4 Nachtdienste 20–6 Uhr (40 Nachtstunden, Pausen zählen)
          { id: 'o', start: '2026-10-03T08:00', ende: '2026-10-03T11:00' },
          { id: 'n1', start: '2026-09-07T20:00', ende: '2026-09-08T06:00' }, { id: 'n2', start: '2026-09-08T20:00', ende: '2026-09-09T06:00' },
          { id: 'n3', start: '2026-09-09T20:00', ende: '2026-09-10T06:00' }, { id: 'n4', start: '2026-09-10T20:00', ende: '2026-09-11T06:00' }];
        duzSpeichern();
        const m = mhMonate(2026);
        return { a: mhDienst(DUZ_DIENSTE[0], false).ma, b: mhDienst(DUZ_DIENSTE[1], false).ma, c: mhDienst(DUZ_DIENSTE[2], false).ma,
          dez: m[11], nov: m[10], okt: m[9], sep: m[8], duzNov: duzMonatAuswerten('2026-11', 'BY') };
      });
      pruef(r.a === 120 && r.b === 240 && r.c === 885, 'Mehrarbeit mit Pflichtpause 2:00 / 4:00 / 14:45: ' + [r.a, r.b, r.c].join(', '));
      pruef(await p.evaluate(() => mhDienst({ id: 'x', start: '2026-12-07T19:00', ende: '2026-12-07T22:00' }, false).ma) === 180, 'Abenddienst Mo 19–22 Uhr = 3 Std. Mehrarbeit');
      pruef(await p.evaluate(() => mhDienst({ id: 'y', start: '2026-12-07T08:00', ende: '2026-12-07T15:00' }, false).ma) === 0, 'Kürzerer Tag innerhalb der Dienstzeit = 0');
      pruef(r.dez.gesamt === 20.75 && r.dez.frist === '2027-06-01', 'Dezember 20,75 Std., Frist 01.06.2027 (Dienst vom 01.12. + 6 Monate): ' + r.dez.gesamt + ' ' + r.dez.frist);
      pruef(r.nov.erfasst === 2 && r.nov.anrechenbar === 0 && r.nov.rufAusgleich === 6.5 && r.nov.reiseAusgleich === 2 && r.nov.gesamt === 8.5,
        'November: Einsatz 2 Std. unter Grenze, Ruf (62 − 10) / 8 = 6,5, Reise 6 / 3 = 2 → 8,5: ' + JSON.stringify([r.nov.erfasst, r.nov.anrechenbar, r.nov.rufAusgleich, r.nov.reiseAusgleich, r.nov.gesamt]));
      pruef(r.okt.erfasst === 3 && r.okt.gesamt === 0, 'Oktober: 3 Std. nicht über 5 → kein Ausgleich');
      pruef(r.sep.pauseZaehlt && r.sep.gesamt === 40, 'September: 40 Nachtstunden, Pausen zählen → 40 Std.: ' + r.sep.gesamt);
      pruef(r.duzNov.so + r.duzNov.sa + r.duzNov.na === 0, 'Rufbereitschaft und Dienstreise zählen nicht für die DuZ');
      pruef(await p.evaluate(() => mhJahr(2026)) === 69.25, 'Ausgleich 2026 = 20,75 + 8,5 + 40 = 69,25 Std.');
      // Von Hand im Dezember: +2,5 und −0,25
      await p.evaluate(() => { state.duzMonat = '2026-12'; render(); });
      await p.fill('#mh-datum', '2026-12-04'); await p.fill('#mh-std', '2.5'); await p.fill('#mh-notiz', 'Übung'); await p.click('#mh-add');
      await p.fill('#mh-datum', '2026-12-04'); await p.fill('#mh-std', '0.25'); await p.click('#mh-art label:nth-child(2)'); await p.click('#mh-add');
      pruef(await p.evaluate(() => mhJahr(2026)) === 71.5, 'Mit Einträgen von Hand 71,5 Std.');
      const ma = (await p.textContent('#view-duz')).replace(/\s+/g, ' ');
      pruef(/Mehrarbeit 2026/.test(ma) && /71,5 Std\./.test(ma) && /Übung/.test(ma) && /bis 01\.06\.2027/.test(ma) && /SAZV/.test(ma), 'Tabelle, Liste, Frist und Quelle auf der Seite');
      await p.selectOption('#duz-art', 'ruf');
      pruef(await p.isVisible('#duz-einsatz'), 'Formular: bei Rufbereitschaft Feld für die Einsatzzeit');
      await p.locator('#mh-titel').scrollIntoViewIfNeeded(); await p.screenshot({ path: ordner + '/mh-tabelle-hell.png' });
      // Überstundenkonto: 10 Std. im Feld + 71,5 Ausgleich, Übertrag nach 2027
      await p.evaluate(() => { UZ.konten = { 2026: { dza: { neu: 10 } } }; uSpeichern(); uAnsicht.jahr = 2026; });
      await p.goto('http://localhost:8765/#urlaub'); await p.waitForTimeout(300);
      await p.evaluate(() => { uAnsicht.jahr = 2026; renderUrlaub(); });
      const konto = (await p.textContent('#u-konten')).replace(/\s+/g, ' ');
      pruef(/Dazu 71,5 Std\. Ausgleich/.test(konto) && /81,5\s*Std\. übrig/.test(konto), 'Konto 2026: 10 + 71,5 = 81,5 Std. übrig');
      pruef(await p.evaluate(() => kontoWert('dza', 'alt', 2027)) === 81.5, 'Übertrag nach 2027 = 81,5 Std.');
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
    // Rufbereitschaft stempeln: beim Beenden nach der Einsatzzeit fragen
    await p.goto('http://localhost:8765/#duz'); await p.waitForTimeout(200);
    await p.evaluate(() => { DUZ_DIENSTE = []; duzSpeichern(); });
    await p.selectOption('#st-art', 'ruf'); await p.click('#st-start');
    await p.evaluate(() => { const d = new Date(Date.now() - 2 * 3600e3); STEMPEL.start = iso(d) + 'T' + p2(d.getHours()) + ':' + p2(d.getMinutes()); stSpeichern(); stRender(); });
    pruef(/Rufbereitschaft seit/.test(await p.textContent('#st-uhr')), schema + ': Rufbereitschaft läuft');
    await p.click('#st-ende'); await p.fill('#st-einsatz-duz', '0.5'); await p.click('[data-st-einsatz-ok]');
    const ruf = await p.evaluate(() => DUZ_DIENSTE[DUZ_DIENSTE.length - 1]);
    pruef(ruf && ruf.art === 'ruf' && ruf.einsatz === 30, schema + ': Rufbereitschaft mit 30 Min. Einsatz gespeichert');
    await p.selectOption('#st-art', 'dienst');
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
