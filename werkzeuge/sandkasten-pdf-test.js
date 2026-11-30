// Prüft die Befehlsausgabe als PDF im Sandkasten: Vorlage laden, drei Phasen mit Zeichen, PDF speichern.
// Prüft Seitenzahl, Phasennamen im PDF, dass die aktuelle Phase erhalten bleibt, und rendert die Seiten mit pdftoppm.
// Aufruf: node werkzeuge/sandkasten-pdf-test.js <Ausgabeordner>; Seite über python3 -m http.server 8765 im Projektordner.
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs');
const aus = process.argv[2] || '.';
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, acceptDownloads: true });
  const p = await ctx.newPage(); const errs = []; let fehler = 0;
  const pruef = (ok, text) => { console.log((ok ? 'OK   ' : 'FEHL ') + text); if (!ok) fehler++; };
  p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8765/#sandkasten'); await p.waitForTimeout(300);
  await p.click('#sbx-neu'); await p.click('[data-sbx-art="frei"]');
  await p.click('[data-sbx-vorlage="huegel"]'); await p.waitForSelector('#sbx-voll:not([hidden])'); await p.waitForTimeout(1200);
  // Drei Phasen mit unterschiedlicher Lage, Namen mit Umlauten und Klammern
  await p.evaluate(() => {
    const namen = ['Bereitstellung (Wald)', 'Angriff über die Höhe', 'Sicherung – Ziel'];
    sbxAkt.phasen = namen.map((n, i) => ({ name: n, linien: [], zeichen: [{ id: 'z' + i, sidc: '10031000141211000000', x: 20 + i * 25, z: 30 + i * 15 }, { id: 'f' + i, sidc: '10061000141211000000', x: 80, z: 70 - i * 10 }] }));
    sbxAkt.phase = 1; sbxLinienAktualisieren(); sbxZeichenAktualisieren(); sbxPhaseZeigen();
  });
  await p.click('[data-sbx-ph-auf]'); await p.waitForTimeout(200);
  pruef(/3 Seiten/.test(await p.textContent('[data-sbx-pdf]')), 'Knopf in der Phasenkarte: ' + await p.textContent('[data-sbx-pdf]'));
  await p.screenshot({ path: aus + '/sbx-pdf-knopf.png' });
  const [dl] = await Promise.all([p.waitForEvent('download'), p.click('[data-sbx-pdf]')]);
  const datei = aus + '/' + dl.suggestedFilename(); await dl.saveAs(datei);
  pruef(/befehlsausgabe\.pdf$/.test(datei), 'Dateiname ' + dl.suggestedFilename());
  pruef(await p.evaluate(() => sbxAkt.phase === 1 && sbxT.zeichen.children.length === 2), 'Aktuelle Phase bleibt erhalten');
  const info = execFileSync('pdfinfo', [datei]).toString();
  pruef(/Pages:\s+3/.test(info), 'PDF hat 3 Seiten');
  const txt = execFileSync('pdftotext', ['-layout', datei, '-']).toString();
  pruef(['Phase 1: Bereitstellung (Wald)', 'Phase 2: Angriff über die Höhe', 'Phase 3: Sicherung – Ziel', 'Befehlsausgabe'].every(t => txt.includes(t)), 'Phasennamen im PDF lesbar');
  execFileSync('pdftoppm', ['-r', '50', '-png', datei, aus + '/sbx-pdf-seite']);
  pruef(fs.readdirSync(aus).filter(f => f.startsWith('sbx-pdf-seite')).length === 3, 'Alle Seiten lassen sich darstellen');
  console.log('Skriptfehler', errs); if (errs.length) fehler++;
  console.log(fehler ? fehler + ' Prüfungen fehlgeschlagen' : 'Alle Prüfungen bestanden'); await b.close(); process.exit(fehler ? 1 : 0);
})();
