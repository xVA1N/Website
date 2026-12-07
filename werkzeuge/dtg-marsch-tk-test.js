// Prüft DTG und Zeit, Marschplaner, Taschenkarten (mit Druckvorlage), Countdown auf der Startseite und die Datensicherung.
// Seite über python3 -m http.server 8765, Aufruf: node werkzeuge/dtg-marsch-tk-test.js <Ausgabeordner>
const { chromium } = require('playwright');
const fs = require('fs');
const ordner = process.argv[2] || '/tmp';
(async () => {
  const b = await chromium.launch(); let fehler = 0; const errs = [];
  const pruef = (ok, t) => { console.log((ok ? 'OK   ' : 'FEHL ') + t); if (!ok) fehler++; };
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, acceptDownloads: true, timezoneId: 'Europe/Berlin', locale: 'de-DE' });
  await ctx.grantPermissions(['clipboard-read', 'clipboard-write']);
  const p = await ctx.newPage();
  p.on('pageerror', e => errs.push(e.message + ' @ ' + (e.stack || '').split('\n').slice(1, 2).join('')));
  const foto = async (name) => {
    await p.screenshot({ path: ordner + '/' + name + '-hell.png', fullPage: true });
    await p.emulateMedia({ colorScheme: 'dark' }); await p.waitForTimeout(100);
    await p.screenshot({ path: ordner + '/' + name + '-dunkel.png', fullPage: true });
    await p.emulateMedia({ colorScheme: 'light' });
  };
  await p.goto('http://localhost:8765/#start'); await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForTimeout(300);

  // ===== DTG =====
  const t = await p.evaluate(() => {
    const ms = Date.UTC(2026, 11, 7, 19, 55);
    return { z: dtgText(ms, 'Z'), a: dtgText(ms, 'A'), y: dtgText(ms, 'Y'), m: dtgText(ms, 'M'), lesen: dtgLesen('072055A DEC 26').ms === ms, de: !!dtgLesen('071955ZDEZ26'), falsch: dtgLesen('321955Z DEC 26'),
      winter: dtgOrtsZone(new Date('2026-12-07T12:00:00')), sommer: dtgOrtsZone(new Date('2026-07-07T12:00:00')) };
  });
  pruef(t.z === '071955Z DEC 26' && t.a === '072055A DEC 26', 'DTG Zulu und Alfa: ' + t.z + ' / ' + t.a);
  pruef(t.y === '070755Y DEC 26' && t.m === '080755M DEC 26', 'Datumsgrenze: Y ' + t.y + ', M ' + t.m);
  pruef(t.lesen && t.de && t.falsch === null, 'DTG lesen (auch DEZ), ungültiger Tag abgelehnt');
  pruef(t.winter === 'A' && t.sommer === 'B', 'Ortszeit-Zone: Winter A, Sommer B');
  await p.goto('http://localhost:8765/#dtg'); await p.waitForTimeout(300);
  pruef((await p.locator('.dtg-zeile').count()) === 2, 'Uhren: J und Z');
  await p.selectOption('#dtg-plus', 'D'); await p.waitForTimeout(100);
  pruef((await p.locator('.dtg-zeile').count()) === 3 && await p.evaluate(() => JSON.parse(localStorage.getItem('meinkamerad-dtg')).zonen[0] === 'D'), 'Zone D hinzugefügt und gespeichert');
  await p.fill('#dtg-u-datum', '15.06.2026'); await p.fill('#dtg-u-zeit', '23:45'); await p.selectOption('#dtg-u-zone', 'B'); await p.waitForTimeout(100);
  const um = await p.textContent('#dtg-u-erg');
  pruef(/152345B JUN 26/.test(um) && /152145Z JUN 26/.test(um), 'Umrechnen 15.06.2026 23:45 B → 152145Z JUN 26');
  await p.fill('#dtg-l-ein', '071955Z DEC 26'); await p.waitForTimeout(100);
  pruef(/07\.12\.2026.*20:55/.test(await p.textContent('#dtg-l-erg')), 'DTG lesen → Ortszeit 20:55');
  await foto('dtg');

  // ===== Marsch =====
  await p.goto('http://localhost:8765/#marsch'); await p.waitForTimeout(200);
  const g = await p.evaluate(() => [maGehzeit(10, 1200, 0, { km: 4, auf: 300, ab: 500 }), maGehzeit(8, 900, 0, { km: 4, auf: 300, ab: 500 }), maGehzeit(12, 0, 0, { km: 4, auf: 300, ab: 500 })]);
  pruef(Math.abs(g[0] - 5.25) < 1e-9 && Math.abs(g[1] - 4) < 1e-9 && g[2] === 3, 'Faustregel: 10 km/1200 Hm = 5:15 h, 8 km/900 Hm = 4 h, 12 km eben = 3 h');
  await p.fill('#ma-abmarsch', '06:00');
  const feld = (n, k) => p.locator('#ma-etappen .ma-etappe').nth(n).locator('[data-ma="' + k + '"]');
  await feld(0, 'ziel').fill('Waldrand'); await feld(0, 'km').fill('4'); await feld(0, 'auf').fill('150');
  await p.click('#ma-plus'); await feld(1, 'ziel').fill('Höhe 312'); await feld(1, 'km').fill('5'); await feld(1, 'auf').fill('300'); await feld(1, 'ab').fill('100'); await feld(1, 'pause').fill('10');
  await p.click('#ma-plus'); await feld(2, 'ziel').fill('Ziel'); await feld(2, 'km').fill('3'); await feld(2, 'ab').fill('200');
  await p.waitForTimeout(100);
  const r = await p.evaluate(() => maRechnen());
  // 1: ts 1 h, th 0,5 h → 1:15 (06:00–07:15). 2: ts 1,25, th 1,2 → 1,85 h = 1:51 (07:15–09:06), Gehzeit 3:06 ≥ 2 h → +15 Regel +10 eigene. 3: ts 0,75, th 0,4 → 0,95 h = 0:57 (09:31–10:28)
  pruef(r.zeilen[0].an === 435 && r.zeilen[1].an === 546 && r.zeilen[1].pause === 25 && r.zeilen[2].von === 571 && r.ende === 628, 'Marschtabelle: an 07:15, 09:06, Pause 25 min, Ziel 10:28: ' + r.zeilen.map(z => z.von + '-' + z.an).join(' '));
  pruef(/10:28/.test(await p.textContent('#ma-erg')) && /Höhe 312/.test(await p.textContent('#ma-erg')), 'Oberfläche zeigt Ziel 10:28');
  pruef(await p.evaluate(() => document.activeElement && document.activeElement.getAttribute('data-ma') === 'ab'), 'Eingabefeld behält beim Tippen den Fokus');
  const [dl] = await Promise.all([p.waitForEvent('download'), p.click('#ma-pptx')]);
  await dl.saveAs(ordner + '/marschtabelle.pptx');
  pruef(fs.readFileSync(ordner + '/marschtabelle.pptx').subarray(0, 2).toString() === 'PK', 'Marschtabelle als PowerPoint');
  await foto('marsch');

  // ===== Taschenkarten =====
  await p.goto('http://localhost:8765/#taschenkarten'); await p.waitForTimeout(200);
  for (let i = 1; i <= 9; i++) {
    await p.click('#tk-neu');
    await p.fill('#tk-liste [data-tk-feld="titel"]', 'Karte ' + i);
    await p.fill('#tk-liste [data-tk-feld="text"]', '1. Erster Punkt\n2. Zweiter Punkt\n3. Dritter Punkt' + (i === 9 ? '\n' + 'Sehr lange Zeile '.repeat(60) : ''));
  }
  pruef(await p.evaluate(() => TK.liste.length === 9 && TK.liste[8].titel === 'Karte 9'), '9 Karten angelegt und gespeichert');
  pruef(/Etwas zu lang/.test(await p.textContent('#tk-liste')), 'Hinweis bei zu langem Text');
  await p.locator('[data-tk-druck]').nth(0).uncheck(); await p.waitForTimeout(100);
  pruef(/8 Karten/.test(await p.textContent('#tk-druck-knopf')), 'Druckauswahl: 8 Karten');
  await foto('taschenkarten');
  await p.evaluate(() => { window.print = () => { window.__gedruckt = (window.__gedruckt || 0) + 1; }; });
  await p.click('#tk-druck-knopf'); await p.waitForTimeout(200);
  const druck = await p.evaluate(() => ({ n: window.__gedruckt, blaetter: document.querySelectorAll('#tk-druck .tk-blatt').length, karten: document.querySelectorAll('#tk-druck .tk-karte').length, klein: document.querySelectorAll('#tk-druck .tk-karte.klein').length }));
  pruef(druck.n === 1 && druck.blaetter === 1 && druck.karten === 8 && druck.klein === 1, 'Druck: 1 Blatt mit 8 Karten, lange Karte kleiner: ' + JSON.stringify(druck));
  await p.evaluate(() => document.documentElement.classList.add('druck-tk'));
  await p.emulateMedia({ media: 'print' });
  await p.pdf({ path: ordner + '/taschenkarten.pdf', format: 'A4', printBackground: true });
  await p.emulateMedia({ media: 'screen' });
  await p.evaluate(() => document.documentElement.classList.remove('druck-tk'));
  pruef(fs.statSync(ordner + '/taschenkarten.pdf').size > 1000, 'Druckvorlage als PDF erzeugt');

  // ===== Countdown und Sicherung =====
  await p.evaluate(() => {
    const in_ = (t) => { const d = new Date(); d.setDate(d.getDate() + t); return iso(d); };
    localStorage.setItem('meinkamerad-profil', JSON.stringify({ tsk: 'heer', dienstgrad: 'ofw', bg: 'A7', stufe: 4, stkl: 1, eintritt: '2018-04-01', dzEnde: in_(400) }));
    const u = JSON.parse(localStorage.getItem('meinkamerad-urlaub') || '{}'); u.eintraege = [{ id: 'u1', art: 'urlaub', von: in_(12), bis: in_(16), status: 'genehmigt' }];
    localStorage.setItem('meinkamerad-urlaub', JSON.stringify(u));
  });
  await p.goto('http://localhost:8765/#start'); await p.reload(); await p.waitForTimeout(400);
  const cd = await p.textContent('#ck-countdown');
  pruef(!(await p.isHidden('#ck-countdown')) && /12\s*Tage bis Urlaub/.test(cd) && /Dienstzeitende/.test(cd) && /in 400 Tagen/.test(cd), 'Countdown: 12 Tage bis Urlaub, Dienstzeitende in 400 Tagen');
  pruef(!(await p.isHidden('#ck-sicherung')) && /Noch keine Datensicherung/.test(await p.textContent('#ck-sicherung')), 'Erinnerung an die Datensicherung');
  await p.screenshot({ path: ordner + '/start-countdown-hell.png' });
  await p.emulateMedia({ colorScheme: 'dark' }); await p.screenshot({ path: ordner + '/start-countdown-dunkel.png' }); await p.emulateMedia({ colorScheme: 'light' });
  await p.click('[data-ck-sich-spaeter]'); await p.waitForTimeout(100);
  pruef(await p.isHidden('#ck-sicherung'), '„Später“ blendet die Erinnerung aus');
  await p.goto('http://localhost:8765/#profil'); await p.waitForTimeout(300);
  const inh = await p.textContent('#p-sich-inhalt');
  pruef(/Taschenkarten \(9 Karten\)/.test(inh) && /Marschplaner \(3 Teilstrecken\)/.test(inh) && /Urlaubskartei \(1 Eintrag\)/.test(inh) && /Noch nie gesichert/.test(inh), 'Übersicht der Sicherung: ' + inh.replace(/\s+/g, ' ').slice(0, 140));
  const [s1] = await Promise.all([p.waitForEvent('download'), p.click('#p-export')]);
  const ziel = ordner + '/sicherung.json'; await s1.saveAs(ziel);
  pruef(/^meinkamerad-daten-\d{4}-\d{2}-\d{2}\.json$/.test(s1.suggestedFilename()) && /Zuletzt gesichert am/.test(await p.textContent('#p-sich-inhalt')), 'Sicherung mit Datum im Namen: ' + s1.suggestedFilename());
  // Auf einem „neuen Gerät“ laden: Vorschau, dann ersetzen
  const q = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage();
  q.on('pageerror', e => errs.push(e.message));
  await q.goto('http://localhost:8765/#profil'); await q.waitForTimeout(300);
  await q.setInputFiles('#p-import', ziel); await q.waitForTimeout(300);
  pruef(/Sicherung vom .* laden\? Enthalten: .*Taschenkarten \(9 Karten\)/.test(await q.textContent('.inline-abfrage')), 'Vorschau vor dem Laden');
  await q.click('.inline-abfrage [data-ok]'); await q.waitForTimeout(1500);
  pruef(await q.evaluate(() => TK.liste.length === 9 && !!PROF && MA.etappen.length === 3), 'Nach dem Laden: Taschenkarten, Profil und Marsch da');
  await q.goto('http://localhost:8765/#start'); await q.waitForTimeout(300);
  pruef(await q.isHidden('#ck-sicherung'), 'Nach dem Laden keine Erinnerung (Sicherung ist frisch)');

  pruef(!errs.length, 'Keine Skriptfehler' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await b.close();
  console.log(fehler ? fehler + ' Prüfung(en) fehlgeschlagen' : 'Alle Prüfungen bestanden');
  process.exit(fehler ? 1 : 0);
})();
