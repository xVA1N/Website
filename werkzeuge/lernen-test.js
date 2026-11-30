// Prüft Lernkarten und Quiz: drei Themen, Quizrunde mit Auswertung, Lernkarten mit Wiederholung, Fehler üben, Marine-Dienstgrade. Seite über python3 -m http.server 8765.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 390, height: 844 } }); const errs = []; let fehler = 0;
  const pruef = (ok, t) => { console.log((ok ? 'OK   ' : 'FEHL ') + t); if (!ok) fehler++; };
  p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8765/#lernen'); await p.waitForTimeout(300);
  await p.evaluate(() => localStorage.setItem('meinkamerad-lernen', '{}')); await p.reload(); await p.waitForTimeout(1200);
  pruef((await p.$$('.ln-thema')).length === 3, 'Drei Themen');
  // Kartenzahl und eindeutige Antworten je Thema
  const k = await p.evaluate(() => ['dienstgrade', 'zeichen', 'lexikon'].map(t => { const c = lnKarten(t); return [t, c.length, new Set(c.map(x => x.antwort)).size]; }));
  pruef(k.every(x => x[1] >= 10), 'Karten je Thema: ' + JSON.stringify(k));
  // Quiz Taktische Zeichen: immer die richtige Antwort wählen
  await p.click('[data-ln="zeichen"][data-modus="quiz"]');
  for (let i = 0; i < 10; i++) {
    const n = await p.$$eval('.ln-option', o => o.length);
    if (i === 0) pruef(n === 4, 'Vier Antwortmöglichkeiten');
    await p.evaluate(() => { const k = lnLauf.karten[lnLauf.i]; const i = k.optionen.indexOf(k.antwort); document.querySelector('[data-ln-o="' + i + '"]').click(); });
    if (i === 0) await p.screenshot({ path: process.argv[2] + '/quiz.png' });
    await p.click('[data-ln-weiter]');
  }
  pruef(/10 von 10/.test(await p.textContent('.ln-ende')), 'Quiz 10 von 10');
  await p.click('[data-ln-ende]');
  // Quiz Dienstgrade: eine falsch, Rest richtig → 1 zum Wiederholen
  await p.click('[data-ln="dienstgrade"][data-modus="quiz"]');
  for (let i = 0; i < 10; i++) {
    await p.evaluate(i => { const k = lnLauf.karten[lnLauf.i]; const j = i === 0 ? k.optionen.findIndex(o => o !== k.antwort) : k.optionen.indexOf(k.antwort); document.querySelector('[data-ln-o="' + j + '"]').click(); }, i);
    if (i === 0) pruef(/Richtig wäre/.test(await p.textContent('.ln-rueck')), 'Falsche Antwort mit Lösung');
    await p.click('[data-ln-weiter]');
  }
  pruef(/9 von 10/.test(await p.textContent('.ln-ende')), 'Dienstgrade 9 von 10');
  await p.click('[data-ln-ende]');
  pruef(await p.isVisible('[data-ln="dienstgrade"][data-modus="fehler"]') && /1 zum Wiederholen/.test(await p.textContent('#ln-themen')), 'Fehler üben angeboten');
  // Lernkarten Lexikon: erste Karte „Nochmal“, kommt am Ende wieder
  await p.click('[data-ln="lexikon"][data-modus="karten"]');
  const vorher = await p.evaluate(() => lnLauf.karten.length);
  await p.click('[data-ln-karte="umdrehen"]');
  pruef(await p.isVisible('.ln-antwort'), 'Karte umgedreht: ' + await p.textContent('.ln-antwort'));
  await p.click('[data-ln-karte="nochmal"]');
  pruef(await p.evaluate(v => lnLauf.karten.length === v + 1, vorher), 'Nicht gewusste Karte kommt wieder');
  await p.click('#ln-abbrechen');
  // Marine-Dienstgrade
  await p.click('#tsk input[value="marine"]', { force: true }); await p.waitForTimeout(200);
  pruef(await p.evaluate(() => lnKarten('dienstgrade').some(k => k.antwort === 'Kapitänleutnant')), 'Marine-Dienstgrade im Quiz');
  console.log('Skriptfehler', errs); if (errs.length) fehler++;
  console.log(fehler ? fehler + ' Prüfungen fehlgeschlagen' : 'Alle Prüfungen bestanden'); await b.close(); process.exit(fehler ? 1 : 0);
})();
