// Prüft „Weitergeben“: Teilen-Link mit und ohne Passwort, Einbetten (nichts wird beim Besucher gespeichert),
// PowerPoint für Skizze, Lagekarte und Sandkasten. Seite über python3 -m http.server 8765.
// Aufruf: node werkzeuge/teilen-test.js <Ausgabeordner>
const { chromium } = require('playwright');
const fs = require('fs');
const ordner = process.argv[2] || '/tmp';
const URL0 = 'http://localhost:8765/';
(async () => {
  const b = await chromium.launch(); let fehler = 0; const errs = [];
  const pruef = (ok, t) => { console.log((ok ? 'OK   ' : 'FEHL ') + t); if (!ok) fehler++; };
  const neueSeite = async (opt) => { const c = await b.newContext(Object.assign({ viewport: { width: 390, height: 844 }, acceptDownloads: true }, opt || {})); await c.grantPermissions(['clipboard-read', 'clipboard-write']); const p = await c.newPage(); p.on('pageerror', e => errs.push(e.message + ' @ ' + (e.stack || '').split('\n').slice(1, 3).join(' '))); return p; };
  const linkErstellen = async (p, pw, einbetten) => {
    if (pw) { await p.check('#tl-pw-an'); await p.fill('#tl-pw', pw); } else if (await p.isChecked('#tl-pw-an')) await p.uncheck('#tl-pw-an');
    await p.click(einbetten ? '#tl-einbetten' : '#tl-link'); await p.waitForSelector('#tl-erg:not([hidden])');
    return p.inputValue('#tl-text');
  };
  const pptxPruefen = async (p, name, erwartet) => {
    const [dl] = await Promise.all([p.waitForEvent('download', { timeout: 30000 }), p.click('#tl-pptx')]);
    const ziel = ordner + '/' + name + '.pptx'; await dl.saveAs(ziel);
    const kopf = fs.readFileSync(ziel).subarray(0, 4).toString('hex');
    pruef(kopf === '504b0304' && /\.pptx$/.test(dl.suggestedFilename()), name + ': PowerPoint gespeichert (' + dl.suggestedFilename() + ', ' + fs.statSync(ziel).size + ' Bytes)');
    return ziel;
  };

  // ===== Skizze =====
  let p = await neueSeite();
  await p.goto(URL0 + '#skizze'); await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForTimeout(300);
  await p.evaluate(() => { const s = skNeu('Übung Süd', 'gelaende'); s.elemente.push({ id: 'e2', art: 'text', pts: [[60, 60]], text: 'Kahler Berg', winkel: 0 }); SK.liste.push(s); skSpeichern(); skOeffnen(s.id); });
  await p.click('#sk-v-blatt-auf'); await p.click('#sk-teilen');
  pruef(await p.isVisible('#tl-dialog'), 'Skizze: Fenster „Weitergeben“ offen');
  await p.screenshot({ path: ordner + '/teilen-dialog-hell.png' });
  await p.emulateMedia({ colorScheme: 'dark' }); await p.screenshot({ path: ordner + '/teilen-dialog-dunkel.png' }); await p.emulateMedia({ colorScheme: 'light' });
  const link = await linkErstellen(p, '');
  pruef(/^http:\/\/localhost:8765\/#t=[A-Za-z0-9_-]+$/.test(link), 'Skizze: Link ohne Passwort (' + link.length + ' Zeichen)');
  const linkPw = await linkErstellen(p, 'geheim123');
  const einb = await linkErstellen(p, '', true);
  pruef(/^<iframe src="http:\/\/localhost:8765\/#e=/.test(einb), 'Code zum Einbetten: ' + einb.slice(0, 60) + '…');
  await pptxPruefen(p, 'skizze', 1);
  await p.context().close();

  // Link öffnen in einem anderen Browser (leerer Speicher)
  p = await neueSeite();
  await p.goto(link); await p.waitForTimeout(600);
  pruef(/Skizze „Übung Süd“/.test(await p.textContent('#tl-e-titel')), 'Empfang zeigt Art und Name: ' + await p.textContent('#tl-e-titel'));
  await p.screenshot({ path: ordner + '/teilen-empfang-hell.png' });
  await p.click('#tl-e-auf'); await p.waitForTimeout(400);
  const sk = await p.evaluate(() => ({ n: SK.liste.length, name: SK.liste[0] && SK.liste[0].name, voll: skVoll, hash: location.hash, text: SK.liste[0] && SK.liste[0].elemente.some(e => e.text === 'Kahler Berg') }));
  pruef(sk.n === 1 && sk.name === 'Übung Süd' && sk.voll && sk.hash === '#skizze' && sk.text, 'Skizze als Kopie übernommen und geöffnet: ' + JSON.stringify(sk));
  pruef(JSON.parse(await p.evaluate(() => localStorage.getItem('meinkamerad-skizzen'))).liste.length === 1, 'Kopie im Speicher des Empfängers');
  await p.context().close();

  // Mit Passwort
  p = await neueSeite();
  await p.goto(linkPw); await p.waitForTimeout(400);
  pruef(!(await p.isHidden('#tl-e-pw-wrap')), 'Passwort wird abgefragt');
  await p.fill('#tl-e-pw', 'falsch99'); await p.click('#tl-e-auf'); await p.waitForTimeout(1500);
  pruef(/stimmt nicht/.test(await p.textContent('#tl-e-meldung')), 'Falsches Passwort abgelehnt');
  await p.fill('#tl-e-pw', 'geheim123'); await p.click('#tl-e-auf'); await p.waitForTimeout(1500);
  pruef(await p.evaluate(() => SK.liste.length === 1 && skVoll), 'Richtiges Passwort öffnet die Skizze');
  pruef(!/geheim123/.test(linkPw) && !/Kahler/.test(Buffer.from(linkPw.split('#t=')[1].replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('latin1')), 'Inhalt im Passwort-Link ist nicht lesbar');
  await p.context().close();

  // Eingebettet: nichts im Speicher des Besuchers, kein Kopf und keine Leiste
  p = await neueSeite();
  await p.goto(URL0 + '#start'); await p.evaluate(() => { localStorage.clear(); localStorage.setItem('meinkamerad-skizzen', JSON.stringify({ aktiv: 'x', liste: [{ id: 'x', name: 'Eigene', art: 'gelaende', elemente: [] }] })); });
  await p.setContent('<iframe id="f" src="' + einb.match(/src="([^"]+)"/)[1] + '" width="390" height="700" style="border:0"></iframe>');
  await p.waitForTimeout(1200);
  const fr = p.frames().find(f => /#|localhost/.test(f.url()) && f !== p.mainFrame());
  const im = await fr.evaluate(() => ({ klasse: document.documentElement.classList.contains('mk-eingebettet'), n: SK.liste.length, voll: skVoll, kopf: getComputedStyle(document.querySelector('.kopfzeile')).display, leiste: !!document.getElementById('tl-einb-leiste') }));
  pruef(im.klasse && im.n === 1 && im.voll && im.kopf === 'none' && im.leiste, 'Eingebettet: Skizze offen, ohne Kopfzeile, mit Hinweis-Leiste: ' + JSON.stringify(im));
  await p.screenshot({ path: ordner + '/teilen-eingebettet.png' });
  const q = await p.context().newPage(); await q.goto(URL0 + '#skizze'); await q.waitForTimeout(300);
  const eigen = await q.evaluate(() => JSON.parse(localStorage.getItem('meinkamerad-skizzen')).liste.map(s => s.name));
  pruef(eigen.length === 1 && eigen[0] === 'Eigene', 'Eigene Daten des Besuchers unverändert: ' + JSON.stringify(eigen));
  await p.context().close();

  // ===== Lagekarte mit eigenem Bild =====
  p = await neueSeite();
  await p.goto(URL0 + '#lage'); await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForTimeout(300);
  await p.evaluate(() => {
    const c = document.createElement('canvas'); c.width = 600; c.height = 400; const k = c.getContext('2d');
    k.fillStyle = '#d9e6cf'; k.fillRect(0, 0, 600, 400); k.strokeStyle = '#555'; k.lineWidth = 3; k.beginPath(); k.moveTo(0, 300); k.bezierCurveTo(200, 200, 400, 350, 600, 150); k.stroke();
    localStorage.setItem('meinkamerad-lage-bild-' + LAGE.id, c.toDataURL('image/jpeg', 0.8));
    LAGE.modus = 'bild'; LAGE.name = 'Übung Nord';
    LAGE.zeichen.push({ id: 'z1', sidc: '10031000001211000000', x: 300, y: -200, ebene: 'bild', name: 'Zug', opt: { fill: true, colorMode: 'Light' } });
    LAGE.formen.push({ id: 'f1', typ: 'pfeil', farbe: 'blau', ebene: 'bild', punkte: [[-300, 150], [-150, 400]] });
    lageSpeichern(); lageVollAuf();
  });
  await p.waitForTimeout(1500);
  await p.click('#lage-export');
  const lageLink = await linkErstellen(p, '');
  pruef(lageLink.length > 1000, 'Lagekarte mit Bild: Link ' + lageLink.length + ' Zeichen, Hinweis: ' + (await p.textContent('#tl-info')).slice(0, 80));
  await pptxPruefen(p, 'lagekarte', 1);
  await p.context().close();
  p = await neueSeite(); await p.goto(lageLink); await p.waitForTimeout(500); await p.click('#tl-e-auf'); await p.waitForTimeout(1500);
  const lg = await p.evaluate(() => ({ name: LAGE.name, modus: LAGE.modus, z: LAGE.zeichen.length, f: LAGE.formen.length, offen: lageVollOffen, bild: !!lageBild() }));
  pruef(lg.name === 'Übung Nord' && lg.modus === 'bild' && lg.z === 1 && lg.f === 1 && lg.offen && lg.bild, 'Lagekarte übernommen und geöffnet: ' + JSON.stringify(lg));
  await p.screenshot({ path: ordner + '/teilen-lage-empfangen.png' });
  await p.context().close();

  // ===== Sandkasten =====
  p = await neueSeite();
  await p.goto(URL0 + '#sandkasten'); await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForTimeout(300);
  const sid = await p.evaluate(() => { const s = sbxNeu('frei', 'huegel'); s.name = 'Sandkasten Test'; s.phasen.push({ name: 'Angriff', zeichen: [], linien: [] }); sbxSpeichern(); sbxAblageZeigen(); return s.id; });
  await p.click('[data-sbx-teilen="' + sid + '"]');
  pruef(await p.isHidden('#tl-pptx') && /Öffne den Sandkasten/.test(await p.textContent('#tl-pptx-text')), 'Sandkasten aus der Liste: PowerPoint erst nach dem Öffnen');
  const sbxLink = await linkErstellen(p, 'sandkasten1');
  await p.click('#tl-zu');
  await p.evaluate(id => sbxOeffnen(id), sid); await p.waitForTimeout(2500);
  await p.click('#sbx-teilen');
  const ziel = await pptxPruefen(p, 'sandkasten', 2);
  await p.context().close();
  p = await neueSeite(); await p.goto(sbxLink); await p.waitForTimeout(400);
  await p.fill('#tl-e-pw', 'sandkasten1'); await p.click('#tl-e-auf'); await p.waitForTimeout(3000);
  const sb = await p.evaluate(() => ({ n: SBX.liste.length, name: sbxAkt && sbxAkt.name, phasen: sbxAkt && sbxAkt.phasen.length, offen: !document.getElementById('sbx-voll').hidden }));
  pruef(sb.n === 1 && sb.name === 'Sandkasten Test' && sb.phasen === 2 && sb.offen, 'Sandkasten mit Passwort übernommen und geöffnet: ' + JSON.stringify(sb));
  await p.context().close();

  pruef(!errs.length, 'Keine Skriptfehler' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await b.close();
  console.log(fehler ? fehler + ' Prüfung(en) fehlgeschlagen' : 'Alle Prüfungen bestanden');
  process.exit(fehler ? 1 : 0);
})();
