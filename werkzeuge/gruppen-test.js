// Prüft die Auswahl im Rechner: erst Laufbahn (Mannschaften, Unteroffiziere, Offiziere), darunter deren Dienstgradgruppen.
// Seite über python3 -m http.server 8765. Aufruf: node werkzeuge/gruppen-test.js <Ausgabeordner>
const { chromium } = require('playwright');
const aus = process.argv[2] || '/tmp';
(async () => {
  const b = await chromium.launch(); let fehler = 0; const errs = [];
  const pruef = (ok, t) => { console.log((ok ? 'OK   ' : 'FEHL ') + t); if (!ok) fehler++; };
  const p = await b.newPage({ viewport: { width: 390, height: 844 } });
  p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8765/#rechner'); await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForTimeout(600);

  const sicht = () => p.$$eval('#gruppen label', l => l.filter(x => !x.hidden).map(x => x.textContent));
  const zustand = () => p.evaluate(() => ({ lb: (document.querySelector('input[name="laufbahn"]:checked') || {}).value, gruppe: state.gruppe,
    chips: !document.getElementById('gruppen').hidden, dg: document.getElementById('dienstgrad').options.length, brutto: document.getElementById('brutto').textContent }));

  pruef(await p.$$eval('#laufbahnen span', s => s.map(x => x.textContent).join('|')) === 'Mannschaften|Unteroffiziere|Offiziere', 'Drei Laufbahnen');
  let z = await zustand();
  pruef(z.lb === 'u' && z.gruppe === 'uffz_mit', 'Start: Unteroffiziere, mit Portepee (' + z.gruppe + ')');
  pruef((await sicht()).join('|') === 'Unteroffizieranwärter|ohne Portepee|Feldwebelanwärter|mit Portepee', 'Unteroffiziere zeigen vier Gruppen');

  await p.click('#laufbahnen label:nth-child(1)'); await p.waitForTimeout(150); z = await zustand();
  pruef(z.lb === 'm' && z.gruppe === 'mannschaft' && !z.chips && z.dg > 0, 'Mannschaften: keine Unterauswahl, Dienstgrade da');
  await p.click('#laufbahnen label:nth-child(3)'); await p.waitForTimeout(150); z = await zustand();
  pruef(z.lb === 'o' && z.gruppe === 'leutnant' && z.chips, 'Offiziere: Leutnante vorgewählt');
  pruef((await sicht()).join('|') === 'Offizieranwärter|Leutnante|Hauptleute|Stabsoffiziere|Generale', 'Offiziere zeigen fünf Gruppen');
  await p.click('#gruppen label:has-text("Hauptleute")'); await p.waitForTimeout(150); z = await zustand();
  pruef(z.gruppe === 'hauptmann' && /A 1[123]/.test(await p.textContent('#kette')), 'Hauptleute wählbar: ' + await p.textContent('#kette'));

  // Alle Teilstreitkräfte, alle Gruppen: jeweils Dienstgrade vorhanden, kein Fehler
  for (const tsk of ['heer', 'luft', 'marine', 'san']) {
    const da = await p.$('#tsk input[value="' + tsk + '"]'); if (!da) continue;
    await p.click('#tsk label:has(input[value="' + tsk + '"])'); await p.waitForTimeout(100);
    let leer = [];
    for (const lb of ['m', 'u', 'o']) {
      await p.click('#laufbahnen label:has(input[value="' + lb + '"])'); await p.waitForTimeout(80);
      const offen = await p.isVisible('#gruppen');
      for (const g of await p.$$eval('#gruppen label:not([hidden]) input', i => i.map(x => x.value))) {
        if (offen) { await p.click('#gruppen label:has(input[value="' + g + '"])'); await p.waitForTimeout(60); }
        const s = await zustand(); if (!s.dg || s.gruppe !== g || s.lb !== lb) leer.push(g);
      }
    }
    pruef(!leer.length, tsk + ': alle Gruppen wählbar' + (leer.length ? ' – Probleme: ' + leer : ''));
  }

  // Gespeicherter Favorit / Profil mit Gruppe aus anderer Laufbahn wird richtig markiert
  await p.evaluate(() => { state.gruppe = 'mannschaft'; state.dienstgrad = 'ogefr'; render(); }); z = await zustand();
  pruef(z.lb === 'm' && !z.chips, 'Von außen gesetzte Gruppe markiert die Laufbahn');

  await p.click('#laufbahnen label:nth-child(2)'); await p.waitForTimeout(150);
  await p.evaluate(() => document.getElementById('laufbahnen').closest('fieldset').scrollIntoView());
  await p.screenshot({ path: aus + '/gruppen-hell.png' });
  await p.emulateMedia({ colorScheme: 'dark' }); await p.waitForTimeout(150);
  await p.screenshot({ path: aus + '/gruppen-dunkel.png' });

  console.log('Skriptfehler', errs); if (errs.length) fehler++;
  console.log(fehler ? fehler + ' Prüfungen fehlgeschlagen' : 'Alle Prüfungen bestanden'); await b.close(); process.exit(fehler ? 1 : 0);
})();
