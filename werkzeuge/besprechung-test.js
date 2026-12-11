// Prüft die Besprechung: Beginn/Ende als DTG, Punkte abhaken mit DTG, Haken zurücknehmen bleibt im Ablauf,
// „Alle erledigt“, Speichern im Browser, Druckblatt, Neue Besprechung. Zusätzlich Bildschirmfotos (iPhone und Tablet).
// Seite über python3 -m http.server 8765, Aufruf: node werkzeuge/besprechung-test.js <Ausgabeordner>
const { chromium } = require('playwright');
const ordner = process.argv[2] || '/tmp';
(async () => {
  const b = await chromium.launch(); let fehler = 0; const errs = [];
  const pruef = (ok, t) => { console.log((ok ? 'OK   ' : 'FEHL ') + t); if (!ok) fehler++; };
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, timezoneId: 'Europe/Berlin', locale: 'de-DE' });
  const p = await ctx.newPage();
  p.on('pageerror', e => errs.push(e.message));
  const foto = async (name) => {
    await p.screenshot({ path: ordner + '/' + name + '-hell.png', fullPage: true });
    await p.emulateMedia({ colorScheme: 'dark' }); await p.waitForTimeout(100);
    await p.screenshot({ path: ordner + '/' + name + '-dunkel.png', fullPage: true });
    await p.emulateMedia({ colorScheme: 'light' });
  };
  await p.goto('http://localhost:8765/#start'); await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForTimeout(300);
  pruef(await p.locator('#ck-werkzeuge a.ck-app[href="#besprechung"]').count() === 1, 'Kachel Besprechung auf der Startseite');

  // Feste Uhrzeit: 11.12.2026 14:00 MEZ = 111400A DEC 26
  await p.clock.install({ time: new Date('2026-12-11T13:00:00Z') });
  await p.goto('http://localhost:8765/#besprechung'); await p.waitForTimeout(300);
  pruef(await p.isVisible('#view-besprechung'), 'Ansicht Besprechung sichtbar');
  pruef((await p.textContent('#bs-beginn')).trim() === '—', 'Vor dem Start kein Beginn');
  await p.fill('#bs-thema', 'Wochenbesprechung 2. Zug');
  for (const t of ['Dienstplan KW 51', 'Ausgabe Winterbekleidung', 'Schießen Januar']) { await p.fill('#bs-neu', t); await p.press('#bs-neu', 'Enter'); }
  pruef(await p.locator('#bs-liste li').count() === 3, 'Drei Punkte angelegt');

  // Abschluss bis
  await p.click('[data-bs-frist="3"]');
  await p.fill('#bs-frist-ein', '2026-12-18T16:00');
  pruef((await p.textContent('#bs-frist-vorschau')).trim() === 'DTG: 181600A DEC 26', 'Vorschau der Frist als DTG');
  pruef((await p.textContent('[data-bs-frist="1"]')).trim() === 'T: festlegen', 'Beschriftung „T: festlegen“');
  await p.click('[data-bs-frist-ok="3"]');
  pruef((await p.locator('#bs-liste li').nth(2).locator('.bs-frist-wert').textContent()).trim() === '181600A DEC 26', 'Abschluss bis 181600A DEC 26 am Punkt');
  await p.click('[data-bs-frist="2"]'); await p.click('[data-bs-frist-abbr]');
  pruef(await p.locator('#bs-liste li').nth(1).locator('.bs-frist-wert').count() === 0 && await p.locator('#bs-frist-ein').count() === 0, 'Abbrechen setzt keine Frist');
  pruef(!(await p.evaluate(() => $('bs-ablauf').open)) && !(await p.isVisible('#bs-verlauf-leer')), 'Ablauf am Anfang zugeklappt');
  await p.click('#bs-ablauf > summary'); await p.waitForTimeout(100);
  pruef(await p.evaluate(() => $('bs-ablauf').open && localStorage.getItem('meinkamerad-besprechung-ablauf') === 'offen'), 'Ablauf aufgeklappt und gemerkt');
  await p.click('#bs-zeit');
  pruef((await p.textContent('#bs-beginn')).trim() === '111400A DEC 26', 'Beginn automatisch: ' + (await p.textContent('#bs-beginn')));
  pruef((await p.textContent('#bs-ende')).trim() === 'läuft' && (await p.textContent('#bs-zeit')).includes('beenden'), 'Während der Besprechung: Ende „läuft“, Knopf „beenden“');

  await p.clock.fastForward('06:00');
  await p.locator('[data-bs-haken="1"]').check();
  pruef((await p.locator('#bs-liste li').nth(0).locator('.bs-stempel').textContent()).trim() === '111406A', 'Punkt 1 mit DTG 111406A');
  pruef(await p.locator('[data-bs-weg="1"]').count() === 0, 'Abgehakter Punkt kann nicht gelöscht werden');
  await p.clock.fastForward('01:00');
  await p.locator('[data-bs-haken="1"]').uncheck();
  const v1 = await p.textContent('#bs-verlauf');
  pruef(/Haken zurückgenommen: Dienstplan KW 51 \(war 111406A\)/.test(v1), 'Zurückgenommener Haken steht im Ablauf');
  await p.clock.fastForward('04:00');
  await p.locator('[data-bs-haken="1"]').check();
  await p.clock.fastForward('05:00');
  await p.click('#bs-alle');
  const stempel = await p.locator('.bs-stempel').allTextContents();
  pruef(JSON.stringify(stempel) === JSON.stringify(['111411A', '111416A', '111416A']), 'Alle erledigt: ' + stempel.join(', '));
  pruef((await p.locator('#bs-liste li').nth(2).locator('.bs-frist').textContent()).includes('181600A DEC 26') && await p.locator('[data-bs-frist]').count() === 0, 'Frist bleibt beim erledigten Punkt sichtbar, nicht mehr änderbar');
  pruef((await p.textContent('#bs-zaehler')).trim() === '3 von 3 erledigt', 'Zähler „3 von 3 erledigt“');
  pruef((await p.textContent('#bs-verlauf')).includes('Erledigt: Ausgabe Winterbekleidung') && !/bekanntgegeben/i.test(await p.textContent('#view-besprechung')), 'Überall „erledigt“ statt „bekanntgegeben“');
  pruef(!(await p.isVisible('#bs-alle')), 'Knopf „Alle erledigt“ verschwindet');
  await p.clock.fastForward('09:00');
  await p.click('#bs-zeit');
  pruef((await p.textContent('#bs-ende')).trim() === '111425A DEC 26' && !(await p.isVisible('#bs-zeit')), 'Ende automatisch 111425A DEC 26');
  const zeilen = await p.locator('#bs-verlauf li').count();
  pruef(zeilen === 8, 'Ablauf mit 8 Einträgen (' + zeilen + ')');

  // Nachtrag nach dem Ende
  pruef(await p.isVisible('#bs-nachtrag-hinweis'), 'Hinweis auf Nachtrag nach dem Ende');
  await p.clock.fastForward('05:00');
  await p.fill('#bs-neu', 'Fahrzeugabstellung'); await p.press('#bs-neu', 'Enter');
  const neu = p.locator('#bs-liste li').nth(3);
  pruef((await neu.locator('.bs-nachtrag').count()) === 1, 'Nachträglicher Punkt ist als Nachtrag gekennzeichnet');
  await p.locator('[data-bs-haken="4"]').check();
  pruef((await neu.locator('.bs-stempel.nach').textContent()).trim() === 'N 111430A', 'Stempel des Nachtrags: N 111430A');
  const nachZeilen = await p.locator('#bs-verlauf li.bs-nach').allTextContents();
  pruef(nachZeilen.length === 2 && /Nachtrag.*Punkt hinzugefügt: Fahrzeugabstellung/.test(nachZeilen[0]) && /Nachtrag.*Erledigt: Fahrzeugabstellung/.test(nachZeilen[1]), 'Ablauf: zwei Nachtrag-Einträge');
  pruef(await p.locator('#bs-verlauf li.bs-ende.bs-nach').count() === 0 && await p.locator('#bs-verlauf li.bs-nach').count() === 2, 'Alte Einträge und Ende nicht als Nachtrag markiert');
  pruef((await p.textContent('#bs-ende')).trim() === '111425A DEC 26', 'Ende bleibt 111425A DEC 26');
  await p.locator('[data-bs-haken="4"]').uncheck();
  pruef(await p.locator('[data-bs-weg="4"]').count() === 1, 'Nachtrag-Punkt kann wieder entfernt werden');
  await p.locator('[data-bs-haken="4"]').check();

  // Punkt war vor dem Ende schon abgehakt: abwählen und wieder abhaken ist kein Nachtrag
  const nachVorher = await p.locator('#bs-verlauf li.bs-nach').count();
  await p.clock.fastForward('02:00');
  await p.locator('[data-bs-haken="2"]').uncheck();
  pruef(await p.locator('[data-bs-weg="2"]').count() === 0, 'Bei Ende vorhandener Punkt bleibt unlöschbar');
  await p.locator('[data-bs-haken="2"]').check();
  const p2 = p.locator('#bs-liste li').nth(1);
  pruef((await p2.locator('.bs-stempel').textContent()).trim() === '111432A' && await p2.locator('.bs-stempel.nach, .bs-nachtrag').count() === 0, 'Schon einmal abgehakt: neuer Stempel 111432A ohne Nachtrag');
  const letzte = await p.locator('#bs-verlauf li').evaluateAll(l => l.slice(-2).map(x => [x.className, x.textContent]));
  pruef(await p.locator('#bs-verlauf li.bs-nach').count() === nachVorher && letzte.every(x => !/bs-nach/.test(x[0]) && !/Nachtrag/.test(x[1])), 'Ablauf: Abwählen und Abhaken ohne Nachtrag');

  // Gespeichert, auch nach Neuladen
  await p.reload(); await p.waitForTimeout(300);
  pruef((await p.inputValue('#bs-thema')) === 'Wochenbesprechung 2. Zug' && await p.locator('.bs-stempel').count() === 4 && await p.locator('.bs-stempel.nach').count() === 1, 'Nach Neuladen alles noch da');
  pruef(await p.evaluate(() => !!JSON.parse(localStorage.getItem('meinkamerad-besprechung')).beginn), 'Gespeichert unter meinkamerad-besprechung');
  const lageHandy = await p.evaluate(() => { const li = document.querySelectorAll('#bs-liste li')[2]; const t = li.querySelector('.bs-punkt').getBoundingClientRect(), f = li.querySelector('.bs-frist').getBoundingClientRect(); return f.top >= t.bottom - 2 && Math.abs(f.right - li.getBoundingClientRect().right) < 4; });
  pruef(lageHandy, 'iPhone: T rechtsbündig unter dem Punkt');
  pruef(await p.evaluate(() => { const li = document.querySelector('#bs-verlauf li'); return /^T für Schießen Januar/.test(li.children[1].textContent) && getComputedStyle(li).textAlign !== 'right'; }), 'Ablauf-Eintrag zum T normal ausgerichtet');
  await foto('besprechung');
  pruef((await p.textContent('#bs-ablauf-anz')).trim() === '14 Einträge', 'Anzahl im zugeklappten Kopf: ' + (await p.textContent('#bs-ablauf-anz')));
  await p.click('#bs-ablauf > summary'); await p.waitForTimeout(100);
  pruef(!(await p.isVisible('#bs-verlauf')), 'Ablauf zugeklappt');
  await p.reload(); await p.waitForTimeout(300);
  pruef(!(await p.evaluate(() => $('bs-ablauf').open)), 'Zugeklappt bleibt nach Neuladen zu');
  await p.setViewportSize({ width: 390, height: 844 }); await foto('besprechung-zu');

  // Druckblatt
  await p.evaluate(() => { window.print = () => {}; });
  await p.click('#bs-drucken'); await p.waitForTimeout(150);
  const druck = await p.textContent('#bs-druck');
  pruef(/Wochenbesprechung 2\. Zug/.test(druck) && /111400A DEC 26/.test(druck) && /Haken zurückgenommen/.test(druck) && /Fahrzeugabstellung \(Nachtrag\)/.test(druck) && /Nachtrag: Erledigt: Fahrzeugabstellung/.test(druck) && /T: 181600A DEC 26/.test(druck), 'Druckblatt mit Thema, DTG, Ablauf und Nachtrag');

  // Tablet quer
  await p.setViewportSize({ width: 1180, height: 820 }); await p.waitForTimeout(150);
  const lage = await p.evaluate(() => { const li = document.querySelectorAll('#bs-liste li')[2]; const t = li.querySelector('.bs-punkt').getBoundingClientRect(), f = li.querySelector('.bs-frist').getBoundingClientRect(), s = li.querySelector('.bs-stempel').getBoundingClientRect(); return { gleicheZeile: Math.abs((f.top + f.bottom) / 2 - (t.top + t.bottom) / 2) < 6, rechts: f.left > t.left + 200 && f.right <= s.left }; });
  pruef(lage.gleicheZeile && lage.rechts, 'Tablet: T rechts in derselben Zeile vor dem Stempel');
  await foto('besprechung-tablet');
  await p.setViewportSize({ width: 390, height: 844 });

  // Neue Besprechung
  await p.click('#bs-loeschen'); await p.click('.inline-abfrage [data-ok]'); await p.waitForTimeout(100);
  pruef(await p.locator('#bs-liste li').count() === 0 && (await p.textContent('#bs-beginn')).trim() === '—', 'Neue Besprechung: alles leer');

  pruef(errs.length === 0, 'Keine Skriptfehler' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await b.close();
  console.log(fehler ? fehler + ' Prüfung(en) fehlgeschlagen' : 'Alle Prüfungen bestanden');
  process.exit(fehler ? 1 : 0);
})();
