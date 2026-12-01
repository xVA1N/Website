// Prüft den Fußbereich: Fußzeile, Impressum und Datenschutz ohne und mit Betreiberangaben, Feedback-Formular
// (Seite vorbelegt, Entwurf bleibt, Kopieren, Mail-Link mit Betreff und technischen Angaben), keine Google Fonts.
// Aufruf: node werkzeuge/fuss-test.js <Ausgabeordner>; Seite über python3 -m http.server 8765 im Projektordner.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const aus = process.argv[2] || '.';
(async () => {
  const b = await chromium.launch();
  const lauf = async (betreiber) => {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, permissions: ['clipboard-read', 'clipboard-write'] });
    const p = await ctx.newPage(); const errs = [], fremd = [];
    p.on('pageerror', e => errs.push(e.message));
    p.on('request', r => { if (!/^http:\/\/localhost:8765\//.test(r.url()) && !/^data:|^blob:/.test(r.url())) fremd.push(r.url()); });
    if (betreiber) await p.route(/daten\.js$/, async r => {
      const t = fs.readFileSync(path.join(__dirname, '..', 'daten.js'), 'utf8').replace(/betreiber: \{[\s\S]*?\n  \},/, 'betreiber: ' + JSON.stringify(betreiber) + ',');
      await r.fulfill({ body: t, contentType: 'application/javascript' });
    });
    await p.goto('http://localhost:8765/'); await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForTimeout(500);
    return { ctx, p, errs, fremd };
  };
  let fehler = 0; const pruef = (ok, t) => { console.log((ok ? 'OK   ' : 'FEHL ') + t); if (!ok) fehler++; };

  // Ohne Betreiberangaben
  let { ctx, p, errs, fremd } = await lauf(null);
  pruef(await p.isVisible('#fuss') && (await p.textContent('#fuss')).includes('Impressum'), 'Fußzeile auf der Startseite');
  pruef(await p.isVisible('.ck-feedback'), 'Feedback-Karte auf der Startseite');
  pruef(fremd.length === 0, 'Keine fremden Server beim Laden (auch keine Google Fonts): ' + fremd.join(', '));
  await p.goto('http://localhost:8765/#impressum'); await p.waitForTimeout(200);
  pruef(/werden gerade ergänzt/.test(await p.textContent('#view-impressum')) && /kein offizielles Angebot der Bundeswehr/.test(await p.textContent('#view-impressum')), 'Impressum ohne Angaben: Hinweis statt erfundener Daten');
  await p.screenshot({ path: aus + '/impressum-leer.png' });
  await p.goto('http://localhost:8765/#rechner'); await p.waitForTimeout(200);
  await p.click('#fuss .fuss-feedback'); await p.waitForTimeout(200);
  pruef(await p.evaluate(() => location.hash) === '#feedback' && await p.inputValue('#fb-seite') === 'rechner', 'Feedback aus dem Rechner: Seite vorbelegt');
  pruef(await p.isDisabled('#fb-senden') && /gerade ergänzt/.test(await p.textContent('#kontakt-box')), 'Ohne E-Mail: Senden aus, Hinweis');
  await p.fill('#fb-text', 'Netto in Steuerklasse III weicht ab.'); await p.waitForTimeout(100);
  await p.click('#fb-kopieren'); await p.waitForTimeout(200);
  const kopiert = await p.evaluate(() => navigator.clipboard.readText());
  pruef(/MeinKamerad – Fehler: Rechner/.test(kopiert) && /Steuerklasse III/.test(kopiert) && /Bildschirm 390×844/.test(kopiert), 'Kopierter Text mit Betreff, Nachricht und Technik');
  await p.screenshot({ path: aus + '/feedback-leer.png', fullPage: true });
  await p.reload(); await p.waitForTimeout(400);
  pruef(await p.inputValue('#fb-text') === 'Netto in Steuerklasse III weicht ab.', 'Entwurf bleibt nach Neuladen');
  console.log('Skriptfehler', errs); if (errs.length) fehler++;
  await ctx.close();

  // Mit Betreiberangaben
  ({ ctx, p, errs } = await lauf({ name: 'Max Muster', anschrift: 'Musterstraße 1\n12345 Musterstadt', email: 'kontakt@example.org', telefon: '' }));
  await p.goto('http://localhost:8765/#impressum'); await p.waitForTimeout(200);
  const imp = await p.textContent('#view-impressum');
  pruef(/Max Muster/.test(imp) && /12345 Musterstadt/.test(imp) && /kontakt@example\.org/.test(imp) && /§ 18 Abs\. 2 MStV/.test(imp), 'Impressum mit Angaben');
  await p.screenshot({ path: aus + '/impressum.png', fullPage: true });
  await p.goto('http://localhost:8765/#datenschutz'); await p.waitForTimeout(200);
  pruef(/Max Muster/.test(await p.textContent('#ds-verantwortlich')) && /GitHub Pages/.test(await p.textContent('#view-datenschutz')), 'Datenschutz mit Verantwortlichem');
  await p.screenshot({ path: aus + '/datenschutz.png' });
  await p.goto('http://localhost:8765/#feedback'); await p.waitForTimeout(300);
  await p.check('input[name="fb-art"][value="idee"]', { force: true }); await p.selectOption('#fb-seite', 'sandkasten');
  await p.fill('#fb-text', 'Bitte Brücken als Zeichen.\nDanke!');
  pruef(!(await p.isDisabled('#fb-senden')), 'Mit E-Mail: Senden möglich');
  const m = await p.evaluate(() => fbMailto());
  const dec = decodeURIComponent(m);
  pruef(m.startsWith('mailto:kontakt@example.org?subject=') && /MeinKamerad – Idee: Geländesandkasten/.test(dec) && /Brücken als Zeichen\.\r\nDanke!/.test(dec) && /Bildschirm/.test(dec), 'Mail-Link: Adresse, Betreff, Text, Technik');
  await p.uncheck('#fb-technik');
  pruef(!/Bildschirm/.test(decodeURIComponent(await p.evaluate(() => fbMailto()))), 'Ohne Häkchen keine technischen Angaben');
  await p.screenshot({ path: aus + '/feedback.png' });
  await p.emulateMedia({ colorScheme: 'dark' }); await p.waitForTimeout(100);
  await p.screenshot({ path: aus + '/feedback-dunkel.png' });
  console.log('Skriptfehler', errs); if (errs.length) fehler++;
  console.log(fehler ? fehler + ' Prüfungen fehlgeschlagen' : 'Alle Prüfungen bestanden'); await b.close(); process.exit(fehler ? 1 : 0);
})();
