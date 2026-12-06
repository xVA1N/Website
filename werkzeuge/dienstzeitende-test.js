// Prüft den Rechner Dienstzeitende SaZ (§§ 7, 16, 19 SVG ab 1.1.2026) und die Kalender-Ausgabe.
// Seite über python3 -m http.server 8765, Aufruf: node werkzeuge/dienstzeitende-test.js <Ausgabeordner>
const { chromium } = require('playwright');
const ordner = process.argv[2] || '/tmp';
(async () => {
  const b = await chromium.launch(); let fehler = 0; const errs = [];
  const pruef = (ok, t) => { console.log((ok ? 'OK   ' : 'FEHL ') + t); if (!ok) fehler++; };
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, acceptDownloads: true });
  const p = await ctx.newPage();
  p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8765/#dienstzeitende'); await p.waitForTimeout(300);
  await p.evaluate(() => { localStorage.clear(); }); await p.reload(); await p.waitForTimeout(400);
  const rechne = e => p.evaluate(e => { const r = dzeRechnen(e); return JSON.parse(JSON.stringify(r)); }, e);

  // 12 Jahre, Ablauf: 60 Monate, 75 %, Beihilfe 8-fach
  let r = await rechne({ eintritt: '2018-04-01', ende: '2030-03-31', grund: 'ablauf', bezuege: 4000, famStufe1: 170, famKinder: 300 });
  pruef(r.jahre === 12 && r.dauer.monate === 144 && r.dauer.tage === 0, '12 Jahre Wehrdienstzeit: ' + r.dauer.monate + ' Monate ' + r.dauer.tage + ' Tage');
  pruef(r.foerderung === 60 && r.uegMonate === 60, 'Förderung und ÜGN 60 Monate: ' + r.foerderung + '/' + r.uegMonate);
  pruef(r.uegMonat === 3127.5, 'ÜGN 75 % von 4170 € (Familienzuschlag nur Stufe 1): ' + r.uegMonat);
  pruef(r.uebFaktor === 8 && r.ueb === 35760, 'Übergangsbeihilfe 8-fach von 4470 €: ' + r.ueb);
  pruef(r.uegBis.slice(0, 10) === '2035-03-30' || /2035-03-3/.test(r.uegBis), 'ÜGN bis Ende März 2035: ' + r.uegBis);
  // 4 Jahre: 12 Monate, Faktor 4; Berufsabschluss −9
  r = await rechne({ eintritt: '2022-01-01', ende: '2025-12-31', grund: 'ablauf', bezuege: 3000, beruf: true });
  pruef(r.jahre === 4 && r.foerderung === 3 && r.uegMonate === 3 && r.uebFaktor === 4, '4 Jahre mit Berufsabschluss: Förderung 12−9=' + r.foerderung + ', ÜGN ' + r.uegMonate + ', Faktor ' + r.uebFaktor);
  r = await rechne({ eintritt: '2022-01-01', ende: '2025-12-31', grund: 'ablauf', bezuege: 3000, beruf: true, berufKurz: true, freistellung: 2 });
  pruef(r.foerderung === 9 && r.uegMonate === 7, 'Kurze Ausbildung −3, Freistellung 2 Monate: Förderung ' + r.foerderung + ', ÜGN ' + r.uegMonate);
  // Neu ab 2026: 2 Jahre → 2 Monate, Beihilfe 2-fach
  r = await rechne({ eintritt: '2024-07-01', ende: '2026-06-30', grund: 'ablauf', bezuege: 2500 });
  pruef(r.foerderung === 2 && r.uegMonate === 2 && r.uebFaktor === 2, '2 Jahre: 2 Monate, Faktor 2: ' + r.foerderung + '/' + r.uegMonate + '/' + r.uebFaktor);
  // 7 Monate: nur Beihilfe 1,5; genau 6 Monate: nichts
  r = await rechne({ eintritt: '2026-01-01', ende: '2026-07-31', grund: 'ablauf', bezuege: 2500 });
  pruef(r.uebFaktor === 1.5 && !r.foerderung && r.uegMonate === undefined, '7 Monate: Faktor 1,5, keine Förderung: ' + r.uebFaktor);
  r = await rechne({ eintritt: '2026-01-01', ende: '2026-06-30', grund: 'ablauf', bezuege: 2500 });
  pruef(!r.uebFaktor, 'Genau 6 Monate: keine Übergangsbeihilfe');
  // 20 Jahre: Minderung halbiert, Freistellung zählt nicht, 8 Jahre nutzbar, Faktor 12
  r = await rechne({ eintritt: '2006-01-01', ende: '2025-12-31', grund: 'ablauf', bezuege: 4000, beruf: true, fortbildung: true, freistellung: 6 });
  pruef(r.ab20 && r.minderung === 7.5 && r.foerderung === 52.5 && r.uegMonate === 52.5 && r.uebFaktor === 12 && r.nutzbarBis.slice(0, 4) === '2033', '20 Jahre: Minderung (9+6)/2=' + r.minderung + ', ÜGN ' + r.uegMonate + ', Faktor ' + r.uebFaktor + ', nutzbar bis ' + r.nutzbarBis);
  // 25 Jahre: Faktor 15
  r = await rechne({ eintritt: '2000-01-01', ende: '2024-12-31', grund: 'du', bezuege: 1000 });
  pruef(r.uebFaktor === 15 && r.ueb === 15000, '25 Jahre, Dienstunfähigkeit: Faktor 15');
  // Eigener Antrag: nur auf Antrag, keine Beihilfe
  r = await rechne({ eintritt: '2018-01-01', ende: '2025-12-31', grund: 'antrag', bezuege: 3000 });
  pruef(r.uegAntrag && r.foerderungAntrag && !r.uebFaktor, 'Entlassung auf eigenen Antrag');

  // Oberfläche: Profil-Daten werden übernommen, Rechner-Übernahme, Ergebnis-Karten
  await p.evaluate(() => { localStorage.setItem('meinkamerad-profil', JSON.stringify({ tsk: 'heer', dienstgrad: 'ofw', bg: 'A7', stufe: 4, verheiratet: true, kinder: 1, eintritt: '2018-04-01', dzEnde: '2030-03-31' })); });
  await p.reload(); await p.waitForTimeout(400);
  pruef(await p.inputValue('#dze-eintritt') === '01.04.2018' && await p.inputValue('#dze-ende') === '31.03.2030', 'Daten aus dem Profil übernommen');
  await p.click('#dze-aus-rechner'); await p.waitForTimeout(200);
  const bez = await p.inputValue('#dze-bezuege'), f1 = await p.inputValue('#dze-fam1'), fk = await p.inputValue('#dze-famk');
  pruef(+bez > 2000 && +f1 > 0 && +fk > 0, 'Aus dem Rechner übernommen: ' + bez + ' / ' + f1 + ' / ' + fk);
  const txt = await p.textContent('#dze-ergebnis');
  pruef(/60 Monate/.test(txt) && /im Monat/.test(txt) && /einmalig/.test(txt) && /8-Fache/.test(txt), 'Ergebniskarten zeigen Monate, Monatsbetrag und Einmalbetrag');
  await p.check('[data-dze="beruf"]'); await p.waitForTimeout(150);
  pruef(!(await p.isHidden('#dze-beruf-kurz-wrap')) && /51 Monate/.test(await p.textContent('#dze-ergebnis')), 'Minderung in der Oberfläche: 51 Monate');
  // Kalender auf dem Computer: Download mit festen UIDs
  const [dl] = await Promise.all([p.waitForEvent('download'), p.click('#dze-kalender')]);
  const ics = require('fs').readFileSync(await dl.path(), 'utf8');
  pruef(dl.suggestedFilename() === 'dienstzeitende.ics' && /UID:dienstzeitende@meinkamerad/.test(ics) && /UID:uegn-ende@meinkamerad/.test(ics), 'Kalenderdatei mit festen UIDs');
  await p.screenshot({ path: ordner + '/dienstzeitende-hell.png', fullPage: true });
  await p.emulateMedia({ colorScheme: 'dark' }); await p.waitForTimeout(150);
  await p.screenshot({ path: ordner + '/dienstzeitende-dunkel.png', fullPage: true });
  await p.emulateMedia({ colorScheme: 'light' });

  // Profil: „Alle meine Termine“ sammelt Zeitstrahl, Urlaub und Dienste
  await p.evaluate(() => {
    const j = new Date().getFullYear() + 1;
    localStorage.setItem('meinkamerad-urlaub', JSON.stringify(Object.assign(JSON.parse(localStorage.getItem('meinkamerad-urlaub') || '{}'), { eintraege: [{ id: 'u1', art: 'urlaub', von: j + '-05-04', bis: j + '-05-08', status: 'genehmigt' }] })));
  });
  await p.goto('http://localhost:8765/#profil'); await p.reload(); await p.waitForTimeout(400);
  const [dl2] = await Promise.all([p.waitForEvent('download'), p.click('#p-kalender')]);
  const ics2 = require('fs').readFileSync(await dl2.path(), 'utf8');
  const uids = (ics2.match(/^UID:.*$/mg) || []);
  pruef(/UID:dienstzeitende@meinkamerad/.test(ics2) && /UID:u1@meinkamerad/.test(ics2) && new Set(uids).size === uids.length, 'Alle meine Termine: ' + uids.length + ' Termine, UIDs eindeutig: ' + uids.join(' '));
  pruef(/Enthalten:/.test(await p.textContent('#p-kalender-meldung')), 'Meldung nennt die Bestandteile: ' + await p.textContent('#p-kalender-meldung'));

  // iPhone: über den Service Worker als text/calendar ausgeliefert, kein Download
  const ip = await b.newContext({ viewport: { width: 390, height: 844 }, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1' });
  const q = await ip.newPage(); q.on('pageerror', e => errs.push(e.message));
  await q.goto('http://localhost:8765/#urlaub'); await q.waitForTimeout(500);
  await q.evaluate(() => navigator.serviceWorker.ready); await q.reload(); await q.waitForTimeout(500);
  pruef(await q.evaluate(() => kalenderDirektMoeglich()), 'iPhone mit Service Worker: Kalender direkt möglich');
  pruef(/Apple Kalender/.test(await q.textContent('#u-export-jahr')), 'Knopf heißt „In Apple Kalender übernehmen“: ' + await q.textContent('#u-export-jahr'));
  const ics3 = 'BEGIN:VCALENDAR\r\nVERSION:2.0\r\nEND:VCALENDAR\r\n';
  const antwort = q.waitForResponse(r => /kalender\/test\.ics/.test(r.url()));
  await q.evaluate(t => { kalenderAusgeben(t, 'test.ics'); }, ics3);
  const res = await antwort;
  pruef(res.status() === 200 && /text\/calendar/.test(res.headers()['content-type'] || ''), 'Service Worker liefert text/calendar: ' + res.status() + ' ' + res.headers()['content-type']);

  pruef(!errs.length, 'Keine Skriptfehler' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await b.close();
  console.log(fehler ? fehler + ' Prüfung(en) fehlgeschlagen' : 'Alle Prüfungen bestanden');
  process.exit(fehler ? 1 : 0);
})();
