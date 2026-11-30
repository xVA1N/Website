// Prüft den Zeitstrahl im Profil: Beförderung aus dem Beförderungsrechner, Dienstzeitende und Kalenderdatei. Seite über python3 -m http.server 8765.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, acceptDownloads: true })).newPage(); const errs = []; let fehler = 0;
  const pruef = (ok, t) => { console.log((ok ? 'OK   ' : 'FEHL ') + t); if (!ok) fehler++; };
  p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8765/#profil'); await p.waitForTimeout(300);
  await p.evaluate(() => {
    localStorage.setItem('meinkamerad-profil', JSON.stringify({ tsk: 'heer', dienstgrad: 'fw', bg: 'A7', stufe: 3, eintritt: '2022-01-01', stufeSeit: '2025-01', dzEnde: '2034-12-31' }));
    localStorage.setItem('meinkamerad-befoerderung', JSON.stringify({ laufbahn: 'fw', dg: 'fw', eintritt: '2022-01-01', seit: '2025-01-01' }));
  });
  await p.reload(); await p.waitForTimeout(400);
  const zs = await p.textContent('#p-zeitstrahl');
  pruef(/Beförderung: Oberfeldwebel/.test(zs) && /01\.01\.2027/.test(zs), 'Oberfeldwebel 5 Jahre nach Eintritt im Zeitstrahl');
  pruef(/Dienstzeitende/.test(zs) && /31\.12\.2034/.test(zs), 'Dienstzeitende im Zeitstrahl');
  const [dl] = await Promise.all([p.waitForEvent('download'), p.click('#p-kalender')]);
  const ics = require('fs').readFileSync(await dl.path(), 'utf8');
  pruef(/SUMMARY:Dienstzeitende/.test(ics) && /SUMMARY:Beförderung: Oberfeldwebel/.test(ics) && /SUMMARY:Stufenaufstieg/.test(ics), 'Kalenderdatei mit Stufe, Beförderung und Dienstzeitende');
  console.log('Skriptfehler', errs); if (errs.length) fehler++;
  console.log(fehler ? fehler + ' Prüfungen fehlgeschlagen' : 'Alle Prüfungen bestanden'); await b.close(); process.exit(fehler ? 1 : 0);
})();
