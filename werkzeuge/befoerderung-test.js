// Prüft den Beförderungsrechner gegen die Fristen der SLV 2021. Seite über python3 -m http.server 8765.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, acceptDownloads: true })).newPage(); const errs = []; let fehler = 0;
  const pruef = (ok, t) => { console.log((ok ? 'OK   ' : 'FEHL ') + t); if (!ok) fehler++; };
  p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8765/#befoerderung'); await p.waitForTimeout(300);
  await p.evaluate(() => { localStorage.removeItem('meinkamerad-befoerderung'); localStorage.removeItem('meinkamerad-profil'); }); await p.reload(); await p.waitForTimeout(300);
  const rechne = e => p.evaluate(e => { const r = bfRechnen(e); return r.fehler ? r : { liste: r.liste.map(x => [x.id, bfIso(x.termin)]) }; }, e);
  // Mannschaften: alle Fristen ab Diensteintritt
  let r = await rechne({ laufbahn: 'mannschaft', dg: 'soldat', eintritt: '2025-01-01' });
  pruef(JSON.stringify(r.liste) === JSON.stringify([['gefr', '2025-04-01'], ['ogefr', '2025-07-01'], ['hgefr', '2026-01-01'], ['stgefr', '2028-01-01'], ['ostgefr', '2029-01-01'], ['korp', '2032-01-01'], ['stkorp', '2035-01-01']]), 'Mannschaften § 11: ' + JSON.stringify(r.liste));
  // Monatsende: 31.08. + 6 Monate = 28.02.
  r = await rechne({ laufbahn: 'mannschaft', dg: 'gefr', eintritt: '2025-08-31', seit: '2025-11-30' });
  pruef(r.liste[0][1] === '2026-02-28', 'Monatsende 31.08. + 6 Monate: ' + r.liste[0][1]);
  // Fachunteroffizier: Uffz nach 12 Monaten, aber 9 Monate nach Gefreiter (UA)
  r = await rechne({ laufbahn: 'uffz', dg: 'ogefr_ua', eintritt: '2025-01-01', seit: '2025-07-01', bezug: { gefr_ua: '2025-06-01' } });
  pruef(r.liste[0][0] === 'uffz' && r.liste[0][1] === '2026-03-01' && r.liste[1][1] === '2027-03-01', 'Fachunteroffizier § 14: 9 Monate nach Gefreiter bindet: ' + JSON.stringify(r.liste));
  // Feldwebel: Hauptfeldwebel nach 8 Jahren, mit fliegendem Personal 6 Jahre
  r = await rechne({ laufbahn: 'fw', dg: 'ofw', eintritt: '2020-01-01', seit: '2024-01-01', bezug: { fw: '2023-01-01' } });
  pruef(r.liste[0][0] === 'hfw' && r.liste[0][1] === '2028-01-01', 'Hauptfeldwebel nach 8 Jahren Dienstzeit: ' + r.liste[0][1]);
  r = await rechne({ laufbahn: 'fw', dg: 'ofw', eintritt: '2020-01-01', seit: '2024-01-01', bezug: { fw: '2023-01-01' }, flieg: true });
  pruef(r.liste[0][1] === '2027-01-01', 'Hauptfeldwebel fliegendes Personal: 6 Jahre, aber 3 Jahre als Oberfeldwebel binden: ' + r.liste[0][1]);
  // Hauptfeldwebel frühestens 3 Jahre nach dem Oberfeldwebel
  r = await rechne({ laufbahn: 'fw', dg: 'ofw', eintritt: '2017-05-01', seit: '2024-09-01', bezug: { fw: '2020-05-01' } });
  pruef(r.liste[0][0] === 'hfw' && r.liste[0][1] === '2027-09-01', 'Hauptfeldwebel 3 Jahre nach Oberfeldwebel: ' + r.liste[0][1]);
  // Oberfeldwebel: 5 Jahre Dienstzeit (A-1340/49), nicht schon ein Jahr nach dem Feldwebel
  r = await rechne({ laufbahn: 'fw', dg: 'fw', eintritt: '2020-01-01', seit: '2023-01-01' });
  pruef(r.liste[0][0] === 'ofw' && r.liste[0][1] === '2025-01-01' && /A-1340\/49/.test(await p.evaluate(() => bfRechnen({ laufbahn: 'fw', dg: 'fw', eintritt: '2020-01-01', seit: '2023-01-01' }).liste[0].grund)), 'Oberfeldwebel nach 5 Jahren Dienstzeit: ' + r.liste[0][1]);
  r = await rechne({ laufbahn: 'fw', dg: 'fw', eintritt: '2020-01-01', seit: '2023-01-01', flieg: true });
  pruef(r.liste[0][1] === '2024-07-01', 'Oberfeldwebel fliegendes Personal nach 4½ Jahren: ' + r.liste[0][1]);
  // Oberstabsfeldwebel: 19 Jahre nach Fw und 6 nach Hfw
  r = await rechne({ laufbahn: 'fw', dg: 'stfw', eintritt: '2005-01-01', seit: '2019-01-01', bezug: { fw: '2008-01-01', hfw: '2017-06-01' } });
  pruef(r.liste[0][0] === 'ostfw' && r.liste[0][1] === '2027-01-01', 'Oberstabsfeldwebel 19 Jahre nach Feldwebel (A-1340/49): ' + r.liste[0][1]);
  // Offiziere: Leutnant nach 36 Monaten, Hauptmann 5 Jahre nach Leutnant, Oberst 15 Jahre
  r = await rechne({ laufbahn: 'offz', dg: 'soldat', eintritt: '2024-07-01' });
  const o = Object.fromEntries(r.liste);
  pruef(o.fj === '2025-07-01' && o.faehnrich === '2026-04-01' && o.ofaehnrich === '2027-01-01' && o.lt === '2027-07-01' && o.olt === '2030-01-01' && o.hptm === '2033-01-01' && o.maj === '2037-07-01' && o.oberstlt === '2040-07-01' && o.oberst === '2044-07-01', 'Offiziere § 24 SLV und Nr. 227 A-1340/49: ' + JSON.stringify(o));
  // Militärfachlicher Dienst: Stabshauptmann 15 Jahre nach Lt und 6 nach Hptm
  r = await rechne({ laufbahn: 'milfd', dg: 'hptm', eintritt: '2000-01-01', seit: '2015-01-01', bezug: { lt: '2010-01-01' } });
  pruef(r.liste[0][0] === 'sthptm' && r.liste[0][1] === '2025-01-01', 'Stabshauptmann § 46: ' + r.liste[0][1]);
  // Sanitätsoffiziere: Oberstabsarzt 2, Oberfeldarzt 5, Oberstarzt 10 Jahre seit Stabsarzt
  r = await rechne({ laufbahn: 'san', dg: 'sa13', eintritt: '2012-10-01', seit: '2019-04-01' });
  pruef(JSON.stringify(r.liste) === JSON.stringify([['sa14', '2021-04-01'], ['sa15', '2024-04-01'], ['sa16', '2029-04-01']]), 'Sanitätsoffiziere § 31 SLV, Nr. 228: ' + JSON.stringify(r.liste));
  // Militärmusik: Major 3, Oberstleutnant 6, Oberst 13 Jahre seit Hauptmann
  r = await rechne({ laufbahn: 'milmus', dg: 'hptm', eintritt: '2010-01-01', seit: '2018-01-01' });
  pruef(JSON.stringify(r.liste) === JSON.stringify([['maj', '2021-01-01'], ['oberstlt', '2024-01-01'], ['oberst', '2031-01-01']]), 'Militärmusik § 36 SLV, Nr. 229: ' + JSON.stringify(r.liste));
  // Geoinformationsdienst: Hauptmann 4½, Major 9 (2½ seit Hptm), Oberstleutnant 12, Oberst 16 (10 seit Hptm) Jahre seit Oberleutnant
  r = await rechne({ laufbahn: 'geo', dg: 'olt', eintritt: '2015-01-01', seit: '2020-01-01' });
  pruef(JSON.stringify(r.liste) === JSON.stringify([['hptm', '2024-07-01'], ['maj', '2029-01-01'], ['oberstlt', '2032-01-01'], ['oberst', '2036-01-01']]), 'Geoinformationsdienst Nr. 230: ' + JSON.stringify(r.liste));
  // Reservist: Tage im bisherigen Dienstgrad, keine SaZ-Hinweise
  const res = await p.evaluate(() => bfRechnen({ laufbahn: 'fw', dg: 'fw', eintritt: '2015-01-01', seit: '2018-01-01', reserve: true }).liste[0]);
  pruef(res.id === 'ofw' && res.tage[0] === 24 && /24 Tage Wehrdienst/.test(res.hinweis) && !/Soldat auf Zeit/.test(res.hinweis), 'Reservist Oberfeldwebel d. R.: ' + res.hinweis);
  // Fehlende Angaben
  r = await rechne({ laufbahn: 'fw', dg: 'stfw', eintritt: '2005-01-01', seit: '2019-01-01' });
  pruef(/Feldwebel/.test(r.fehler || ''), 'Fehlendes Ernennungsdatum wird verlangt: ' + r.fehler);
  // Oberfläche: Offizier, Leutnant, Marine-Namen
  await p.click('#bf-laufbahn input[value="offz"]', { force: true }); await p.selectOption('#bf-dg', 'lt');
  await p.fill('#bf-eintritt', '2020-07-01'); await p.dispatchEvent('#bf-eintritt', 'change');
  await p.fill('#bf-seit', '2023-07-01'); await p.dispatchEvent('#bf-seit', 'change');
  const kopf = await p.textContent('.bf-naechste');
  pruef(/Oberleutnant/.test(kopf) && /01\.01\.2026/.test(kopf), 'Anzeige nächste Beförderung (2½ Jahre nach Leutnant): ' + kopf.replace(/\s+/g, ' '));
  await p.screenshot({ path: process.argv[2] + '/befoerderung.png', fullPage: true });
  // Abstand in Worten: 02.12.2026 bis 01.09.2027 sind 8 volle Monate und 30 Tage, nicht nur „8 Monate“
  const abst = await p.evaluate(() => [bfAbstand(new Date(2026, 11, 2), new Date(2027, 8, 1)), bfAbstand(new Date(2026, 11, 2), new Date(2026, 11, 20)), bfAbstand(new Date(2026, 11, 2), new Date(2028, 2, 1))]);
  pruef(abst[0] === 'in 8 Monaten und 30 Tagen' && abst[1] === 'in 18 Tagen' && abst[2] === 'in 1 Jahr und 2 Monaten', 'Abstand in Worten: ' + abst.join(' | '));
  // Kalender: Datei mit den kommenden Terminen
  const [dl] = await Promise.all([p.waitForEvent('download'), p.click('#bf-kalender')]);
  const ics = require('fs').readFileSync(await dl.path(), 'utf8');
  const ereignisse = (ics.match(/BEGIN:VEVENT/g) || []).length;
  pruef(dl.suggestedFilename() === 'befoerderung.ics' && ereignisse >= 3 && /SUMMARY:Frühestmögliche Beförderung: Hauptmann/.test(ics) && /TRIGGER:-P7D/.test(ics), 'Kalenderdatei mit ' + ereignisse + ' Terminen und Erinnerung');
  // Reservisten-Schalter in der Oberfläche
  await p.check('#bf-reserve'); await p.fill('#bf-tage', '10'); await p.dispatchEvent('#bf-tage', 'change'); await p.waitForTimeout(100);
  pruef(/10 von 24 Tagen · es fehlen noch 14 Tage/.test(await p.textContent('.bf-naechste')), 'Reservist: fehlende Wehrdiensttage: ' + (await p.textContent('.bf-naechste')).replace(/\s+/g, ' '));
  await p.uncheck('#bf-reserve');
  await p.click('#tsk input[value="marine"]', { force: true }); await p.waitForTimeout(200);
  pruef(/Oberleutnant zur See/.test(await p.textContent('.bf-naechste')) && /Kapitänleutnant/.test(await p.textContent('.bf-liste')), 'Marine-Dienstgrade');
  console.log('Skriptfehler', errs); if (errs.length) fehler++;
  console.log(fehler ? fehler + ' Prüfungen fehlgeschlagen' : 'Alle Prüfungen bestanden'); await b.close(); process.exit(fehler ? 1 : 0);
})();
