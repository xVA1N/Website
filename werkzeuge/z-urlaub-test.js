// Prüft „Z“ hinter der Besoldungsgruppe bei Amtszulage (Startseite, Rechner, Dienstgrade) und das Bestätigen
// des vorgegebenen Urlaubsanspruchs in der Urlaubskartei. Seite über python3 -m http.server 8765 im Projektordner.
const { chromium } = require('playwright');
const aus = process.argv[2] || '.';
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 }); const errs = []; let fehler = 0;
  const pruef = (ok, t) => { console.log((ok ? 'OK   ' : 'FEHL ') + t); if (!ok) fehler++; };
  p.on('pageerror', e => errs.push(e.message));
  const profil = async (dg, bg) => {
    await p.evaluate(([dg, bg]) => { localStorage.clear(); localStorage.setItem('meinkamerad-profil', JSON.stringify({ tsk: 'heer', dienstgrad: dg, bg: bg, stufe: 4, stkl: 4 })); }, [dg, bg]);
    await p.goto('http://localhost:8765/#start'); await p.reload(); await p.waitForTimeout(400);
  };
  await p.goto('http://localhost:8765/');
  await profil('ofw', 'A7'); pruef((await p.textContent('#ck-name')) === 'Oberfeldwebel · A 7 Z', 'Startseite OFw: ' + await p.textContent('#ck-name'));
  await profil('hfw', 'A8'); pruef(/A 8 Z$/.test(await p.textContent('#ck-name')), 'Startseite HFw: ' + await p.textContent('#ck-name'));
  await profil('fw', 'A7'); pruef(/· A 7$/.test(await p.textContent('#ck-name')), 'Startseite Fw ohne Z: ' + await p.textContent('#ck-name'));
  await profil('ostfw', 'A9'); pruef(/· A 9$/.test(await p.textContent('#ck-name')), 'OStFw: Amtszulage nur möglich, ohne Z: ' + await p.textContent('#ck-name'));
  await profil('ofw', 'A7');
  await p.screenshot({ path: aus + '/z-start.png', clip: { x: 0, y: 0, width: 390, height: 120 } });
  await p.goto('http://localhost:8765/#rechner'); await p.waitForTimeout(300);
  await p.evaluate(() => { profilAnwenden(); fuelleDienstgrade(); render(); });
  pruef(/A 7 Z/.test(await p.textContent('#kette')), 'Rechner: ' + await p.textContent('#kette'));
  await p.evaluate(() => { state.dienstgrad = 'ostfw'; state.gruppe = 'uffz_mit'; state.amtHerausgehoben = true; render(); });
  pruef(/A 9 Z/.test(await p.textContent('#kette')), 'Rechner OStFw mit herausgehobener Funktion: ' + await p.textContent('#kette'));
  await p.goto('http://localhost:8765/#dienstgrade'); await p.waitForTimeout(300);
  const zeile = await p.textContent('[data-dg="ofw"] .r');
  pruef(zeile.trim() === 'A 7 Z' && (await p.textContent('[data-dg="fw"] .r')).trim() === 'A 7', 'Dienstgrade-Liste: OFw „' + zeile.trim() + '“, Fw ohne Z');
  // Urlaubsanspruch bestätigen
  await p.goto('http://localhost:8765/#urlaub'); await p.waitForTimeout(400);
  pruef(await p.isVisible('[data-u-bestaetigen]'), 'Urlaubskartei: Bestätigen angeboten');
  await p.evaluate(() => document.querySelector('.u-bestaetigen').scrollIntoView({ block: 'center' }));
  await p.screenshot({ path: aus + '/urlaub-bestaetigen.png' });
  await p.click('[data-u-bestaetigen]'); await p.waitForTimeout(200);
  const j = new Date().getFullYear();
  pruef(!(await p.isVisible('[data-u-bestaetigen]')) && await p.evaluate(j => UZ.konten[j].urlaub.neu === 30, j), 'Nach „Passt so“: 30 Tage gespeichert, Hinweis weg');
  await p.goto('http://localhost:8765/#start'); await p.waitForTimeout(300);
  pruef(!/Urlaubsanspruch/.test(await p.textContent('#view-start')) || !(await p.isVisible('#ck-einrichten')), 'Startseite: Schritt Urlaubsanspruch erledigt');
  console.log('Skriptfehler', errs); if (errs.length) fehler++;
  console.log(fehler ? fehler + ' Prüfungen fehlgeschlagen' : 'Alle Prüfungen bestanden'); await b.close(); process.exit(fehler ? 1 : 0);
})();
