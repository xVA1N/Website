// Prüft Zulagen im Profil (Führungsfunktion, Stellenzulage, Amtszulage) und die Übernahme in Rechner und Startseite.
// Seite über python3 -m http.server 8765, Aufruf: node werkzeuge/profil-zulagen-test.js <Ausgabeordner>
const { chromium } = require('playwright');
const ordner = process.argv[2] || '/tmp';
(async () => {
  const b = await chromium.launch(); let fehler = 0; const errs = [];
  const pruef = (ok, t) => { console.log((ok ? 'OK   ' : 'FEHL ') + t); if (!ok) fehler++; };
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage();
  p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8765/#profil'); await p.waitForTimeout(300);
  await p.evaluate(() => { localStorage.clear(); localStorage.setItem('meinkamerad-profil', JSON.stringify({ tsk: 'heer', dienstgrad: 'ofw', bg: 'A7', stufe: 4 })); });
  await p.reload(); await p.waitForTimeout(400);
  pruef(await p.inputValue('#p-fue') === 'keine' && await p.inputValue('#p-stelle') === 'keine', 'Älteres Profil: keine Zulagen vorausgewählt');

  // Gruppenführer wählen
  await p.selectOption('#p-fue', 'gruppenfuehrer'); await p.waitForTimeout(200);
  const prof = await p.evaluate(() => JSON.parse(localStorage.getItem('meinkamerad-profil')));
  pruef(prof.fuehrung === 'gruppenfuehrer', 'Im Profil gespeichert: ' + prof.fuehrung);
  pruef(/A 7 Z: .*Führungszulage 100,00/.test(await p.textContent('#p-zul-info')), 'Hinweis zeigt den Betrag (A 7 Z): ' + await p.textContent('#p-zul-info'));
  pruef(await p.evaluate(() => state.frageFue && state.fuehrung === 'gruppenfuehrer'), 'Rechner übernimmt die Führungsfunktion');
  const zRechner = await p.evaluate(() => { render(); return RECHNER_LETZT.fue; });
  pruef(zRechner === 100, 'Rechner rechnet 100 € Führungszulage: ' + zRechner);

  // Startseite: Brutto enthält die Zulage und entspricht dem Rechner (ohne DuZ)
  const ck = await p.evaluate(() => { const pr = ckProfil(); return ckGeld(pr).brutto; });
  const rb = await p.evaluate(() => { render(); const w = RECHNER_LETZT; return Math.round((w.grund + w.amt + w.fue + w.stelle + w.fam) * 100) / 100; });
  pruef(Math.abs(ck - rb) < 0.01, 'Startseite und Rechner gleich: ' + ck + ' / ' + rb);

  // Stellenzulage mit Staffel nach Dauer: Auswahl erscheint
  const mitDauer = await p.evaluate(() => (STELLENZULAGEN.filter(z => z.dauer)[0] || {}).id);
  if (mitDauer) {
    await p.selectOption('#p-stelle', mitDauer); await p.waitForTimeout(200);
    pruef(!(await p.isHidden('#p-dauer-wrap')), 'Bei ' + mitDauer + ' erscheint die Auswahl der Verwendung/Dauer');
    await p.selectOption('#p-stelle', 'keine'); await p.waitForTimeout(200);
  }
  // Dienstgrad mit möglicher Amtszulage: Häkchen erscheint
  const moeglich = await p.evaluate(() => Object.keys(D.amtszulagen).filter(k => D.amtszulagen[k].art === 'moeglich' && dgById(k) && dgById(k).n.heer)[0]);
  if (moeglich) {
    await p.selectOption('#p-dg', moeglich); await p.waitForTimeout(200);
    pruef(!(await p.isHidden('#p-amt-wrap')), 'Bei ' + moeglich + ' erscheint „Herausgehobene Funktion“');
    await p.check('#p-amt'); await p.waitForTimeout(200);
    pruef(await p.evaluate(() => state.amtHerausgehoben === true), 'Amtszulage wird in den Rechner übernommen');
    await p.selectOption('#p-dg', 'ofw'); await p.waitForTimeout(200);
  }
  await p.locator('#p-fue').scrollIntoViewIfNeeded();
  await p.screenshot({ path: ordner + '/profil-zulagen-hell.png' });
  await p.emulateMedia({ colorScheme: 'dark' }); await p.waitForTimeout(150);
  await p.screenshot({ path: ordner + '/profil-zulagen-dunkel.png' });
  pruef(!errs.length, 'Keine Skriptfehler' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await b.close();
  console.log(fehler ? fehler + ' Prüfung(en) fehlgeschlagen' : 'Alle Prüfungen bestanden');
  process.exit(fehler ? 1 : 0);
})();
