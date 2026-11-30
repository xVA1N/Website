// Prüft die Entfernungsskizze: Standort, Entfernungsbögen je Maßstab, Geländepunkt mit selbst gerechneter Entfernung. Seite über python3 -m http.server 8765.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2 }); const errs = []; let fehler = 0;
  const pruef = (ok, t) => { console.log((ok ? 'OK   ' : 'FEHL ') + t); if (!ok) fehler++; };
  p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8765/#skizze'); await p.waitForTimeout(300);
  await p.evaluate(() => localStorage.removeItem('meinkamerad-skizzen')); await p.reload(); await p.waitForTimeout(300);
  await p.click('#sk-neu');
  pruef(!(await p.isDisabled('[data-sk-art="entfernung"]')), 'Entfernungsskizze ist wählbar');
  await p.click('[data-sk-art="entfernung"]'); await p.waitForTimeout(500);
  pruef(await p.evaluate(() => skAktiv().massstab === 10000 && skArt(skAktiv()) === 'entfernung'), 'Neue Entfernungsskizze mit 1:10.000');
  // Elemente direkt setzen (Koordinaten in mm auf dem Blatt): Standort unten Mitte, Geländepunkt 45 mm darüber = 450 m
  await p.evaluate(() => {
    const s = skAktiv();
    s.elemente.push({ id: 'st', art: 'standort', pts: [[110, 150]], winkel: 0 });
    s.elemente.push({ id: 'ep', art: 'epunkt', pts: [[110, 105]], winkel: 0, name: 'Spitzbaum', nameVersatz: [-3.6, -15] });
    skSpeichern(); skRendern();
  });
  await p.waitForTimeout(200);
  const r = await p.evaluate(() => ({ text: document.getElementById('sk-blatt').textContent, boegen: document.querySelectorAll('#sk-blatt path[stroke-dasharray="1.2 1"]').length }));
  pruef(/Spitzbaum 450 m/.test(r.text), 'Geländepunkt mit Entfernung: Spitzbaum 450 m');
  pruef(r.boegen >= 8 && /100/.test(r.text) && /500/.test(r.text), 'Entfernungsbögen alle 100 m beschriftet (' + r.boegen + ' gestrichelt)');
  await p.screenshot({ path: process.argv[2] + '/entfernungsskizze.png' });
  // Maßstab 1:25.000: Bögen alle 250 m, Punkt jetzt 1125 m
  await p.evaluate(() => { skAktiv().massstab = 25000; skSpeichern(); skRendern(); });
  const r2 = await p.evaluate(() => document.getElementById('sk-blatt').textContent);
  pruef(/Spitzbaum 1\.12\d m|Spitzbaum 1\.1\d\d m/.test(r2) && /250/.test(r2), 'Maßstab 1:25.000: Entfernung und Bögen angepasst');
  // Nur ein Standort: erneutes Setzen verschiebt ihn
  await p.evaluate(() => { skWerkzeug = 'standort'; skSetzen([100, 140]); });
  pruef(await p.evaluate(() => skAktiv().elemente.filter(e => e.art === 'standort').length === 1), 'Nur ein Standort');
  console.log('Skriptfehler', errs); if (errs.length) fehler++;
  console.log(fehler ? fehler + ' Prüfungen fehlgeschlagen' : 'Alle Prüfungen bestanden'); await b.close(); process.exit(fehler ? 1 : 0);
})();
