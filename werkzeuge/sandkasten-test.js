// Prüft den Geländesandkasten: Vorlagen, Formen, Gelände, Beschriftung, Lage in Phasen, taktische Linien, Auswählen und Verschieben,
// Beobachter, Sichtlinie, Messen, Ansicht-Schalter, Rückgängig, Teilen und Datei öffnen, Übernahme alter Einträge und echtes Gelände
// (Kacheln werden im Test durch werkzeuge/sandkasten-kacheln ersetzt). Seite über python3 -m http.server 8765 im Projektordner.
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const aus = process.argv[2] || '.';
const K = path.join(__dirname, 'sandkasten-kacheln');
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, acceptDownloads: true });
  const p = await ctx.newPage(); const errs = []; let fehler = 0;
  const pruef = (ok, text) => { console.log((ok ? 'OK   ' : 'FEHL ') + text); if (!ok) fehler++; };
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/favicon|ERR_|net::/.test(m.text())) errs.push(m.text()); });
  await p.route(/elevation-tiles-prod/, r => r.fulfill({ path: path.join(K, 'terrarium-berg.png'), contentType: 'image/png', headers: { 'Access-Control-Allow-Origin': '*' } }));
  await p.route(/tile\.openstreetmap\.org|tile\.opentopomap\.org/, r => r.fulfill({ path: path.join(K, 'karte-leer.png'), contentType: 'image/png', headers: { 'Access-Control-Allow-Origin': '*' } }));
  await p.route(/overpass-api|overpass\.private\.coffee/, r => r.fulfill({ path: path.join(K, 'overpass.json'), contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' } }));
  await p.route(/nominatim/, r => r.fulfill({ contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify([{ lat: '52.93', lon: '10.09', display_name: 'Munster, Heidekreis, Niedersachsen' }]) }));

  await p.goto('http://localhost:8765/#sandkasten'); await p.waitForTimeout(300);
  // Alter Eintrag (vor Phasen): Zeichen und Pfeil oben, Beobachter als Objekt
  await p.evaluate(() => {
    const h = new Int16Array(97 * 97).fill(100); const b = new Uint8Array(h.buffer); let s = ''; for (const x of b) s += String.fromCharCode(x);
    localStorage.setItem('meinkamerad-sandkasten', JSON.stringify({ liste: [{ id: 'alt1', name: 'Alt', art: 'frei', h: btoa(s), f: '', zeichen: [{ id: 'z1', sidc: '10031000141211000000', x: 50, z: 50 }], linien: [{ id: 'l1', art: 'strasse', pts: [[0, 0], [50, 50]] }, { id: 'l2', art: 'pfeil_eigen', pts: [[10, 10], [40, 40]] }], beob: { x: 20, z: 20 } }] }));
  });
  await p.reload(); await p.waitForTimeout(400);
  const alt = await p.evaluate(() => { const s = SBX.liste[0]; return { ph: s.phasen.length, z: s.phasen[0].zeichen.length, lagelin: s.phasen[0].linien.length, gel: s.linien.length, beob: s.beob.length }; });
  pruef(alt.ph === 1 && alt.z === 1 && alt.lagelin === 1 && alt.gel === 1 && alt.beob === 1, 'Alter Eintrag übernommen: ' + JSON.stringify(alt));
  await p.evaluate(() => { localStorage.removeItem('meinkamerad-sandkasten'); }); await p.reload(); await p.waitForTimeout(300);

  // Vorlage Hügelland
  await p.click('#sbx-neu'); await p.click('[data-sbx-art="frei"]');
  pruef((await p.$$('[data-sbx-vorlage]')).length === 4, 'Vier Vorlagen zur Auswahl');
  await p.click('[data-sbx-vorlage="huegel"]'); await p.waitForSelector('#sbx-voll:not([hidden])'); await p.waitForTimeout(900);
  const v = await p.evaluate(() => ({ hmax: Math.max(...sbxH), wald: sbxF.filter(x => x === 1).length, ort: sbxF.filter(x => x === 3).length, lin: sbxAkt.linien.length, txt: sbxAkt.texte.length }));
  pruef(v.hmax > 50 && v.wald > 100 && v.ort > 20 && v.lin === 2 && v.txt === 2, 'Hügelland erzeugt: ' + JSON.stringify(v));
  await p.screenshot({ path: aus + '/sbx-vorlage.png' });

  const wz = async (fach, w) => { if (!(await p.isVisible(`[data-sbx-wz="${w}"]`))) await p.click(`[data-sbx-fach="${fach}"]`); await p.click(`[data-sbx-wz="${w}"]`); };
  const schalter = async (k) => { if (!(await p.isVisible(`[data-sbx-schalter="${k}"]`))) await p.click('[data-sbx-fach="4"]'); await p.click(`[data-sbx-schalter="${k}"]`); await p.waitForTimeout(150); };
  const fertig = async () => p.click('[data-sbx-fertig]');
  const wisch = async (pts, halten = 0) => { await p.mouse.move(pts[0][0], pts[0][1]); await p.mouse.down(); for (const q of pts.slice(1)) { await p.mouse.move(q[0], q[1], { steps: 6 }); await p.waitForTimeout(30); } if (halten) await p.waitForTimeout(halten); await p.mouse.up(); await p.waitForTimeout(150); };
  const ansicht = async () => { await p.evaluate(() => { sbxKam = { theta: 0, phi: 0.03, r: 260, ziel: { x: 50, y: 0, z: 88 } }; sbxNeuZeichnen = true; }); await p.waitForTimeout(150); };
  await ansicht();   // von oben: Bildschirm und Gelände lassen sich leicht zuordnen
  const scr = async (x, z) => p.evaluate(([x, z]) => { const v = new THREE.Vector3(x, sbxY(sbxHoehe(x, z)), z).project(sbxT.cam); const r = sbxT.renderer.domElement.getBoundingClientRect(); return [Math.round((v.x + 1) / 2 * r.width + r.left), Math.round((1 - v.y) / 2 * r.height + r.top)]; }, [x, z]);

  // Formen mit Hügel
  const h0 = await p.evaluate(() => sbxHoehe(50, 30));
  await wz(0, 'huegel'); const [hx, hy] = await scr(50, 30); await wisch([[hx, hy], [hx + 3, hy]], 700); await fertig();
  pruef(await p.evaluate(h0 => sbxHoehe(50, 30) > h0 + 5, h0), 'Hügel aufgeschüttet');
  // Beschriftung
  await wz(1, 'text'); const [tx, ty] = await scr(60, 45); await p.mouse.click(tx, ty); await p.fill('#sbx-text-feld', 'Steinbruch'); await p.click('[data-sbx-text-ok]'); await fertig();
  pruef(await p.evaluate(() => sbxAkt.texte.some(t => t.text === 'Steinbruch')), 'Beschriftung „Steinbruch“ gesetzt');
  // Lage Phase 1: Zeichen, Pfeil, Linien, Räume
  await wz(2, 'zeichen'); await p.click('[data-sbx-z="1"]'); const [zx, zy] = await scr(40, 60); await p.mouse.click(zx, zy); await p.waitForTimeout(150); await fertig();
  for (const [art, pts] of [['pfeil_eigen', [[40, 62], [50, 55], [60, 50]]], ['trenn', [[20, 20], [30, 40], [35, 70]]], ['sicherung', [[60, 20], [70, 30], [80, 35]]], ['sperre', [[25, 80], [40, 82], [55, 80]]], ['raum_eigen', [[70, 70], [85, 70], [85, 85], [70, 85]]], ['ziel', [[15, 30], [25, 30], [25, 40], [15, 40]]]]) {
    await wz(2, art); const s = []; for (const q of pts) s.push(await scr(q[0], q[1])); await wisch(s); await fertig();
  }
  const ph1 = await p.evaluate(() => ({ z: sbxPh().zeichen.length, l: sbxPh().linien.map(l => l.art).sort().join(','), mesh: sbxT.linien.children.length }));
  pruef(ph1.z === 1 && ph1.l === 'pfeil_eigen,raum_eigen,sicherung,sperre,trenn,ziel', 'Phase 1 Lage: ' + JSON.stringify(ph1));
  await p.screenshot({ path: aus + '/sbx-phase1.png' });
  // Auswählen: Zeichen benennen
  await wz(2, 'bewegen'); await p.mouse.click(zx, zy - 20); await p.waitForTimeout(150);
  pruef(await p.isVisible('#sbx-name-feld'), 'Zeichen ausgewählt, Namensfeld da');
  await p.fill('#sbx-name-feld', '1./371'); await p.click('[data-sbx-name-ok]'); await p.waitForTimeout(150);
  pruef(await p.evaluate(() => sbxPh().zeichen[0].name === '1./371'), 'Zeichen heißt 1./371');
  await fertig();
  // Neue Phase: übernimmt die Lage; Zeichen verschieben
  await p.click('.sbx-ph-name'); await p.fill('#sbx-ph-name', 'Bereitstellung'); await p.click('[data-sbx-ph-name-ok]'); await p.click('[data-sbx-ph-neu]'); await p.waitForTimeout(150);
  await p.fill('#sbx-ph-name', 'Angriff'); await p.click('[data-sbx-ph-name-ok]'); await p.click('[data-sbx-ph-zu]');
  pruef(await p.evaluate(() => sbxAkt.phasen.length === 2 && sbxAkt.phase === 1 && sbxPh().zeichen.length === 1 && sbxAkt.phasen[0].name === 'Bereitstellung'), 'Zweite Phase „Angriff“ mit übernommener Lage');
  await wz(2, 'bewegen'); const [mx, my] = await scr(40, 60); const [nx, ny] = await scr(62, 40);
  await p.mouse.move(mx, my - 20); await p.mouse.down(); await p.mouse.move(nx, ny - 20, { steps: 12 }); await p.mouse.up(); await p.waitForTimeout(200); await fertig();
  const pos = await p.evaluate(() => ({ p1: [sbxAkt.phasen[0].zeichen[0].x, sbxAkt.phasen[0].zeichen[0].z].map(Math.round), p2: [sbxAkt.phasen[1].zeichen[0].x, sbxAkt.phasen[1].zeichen[0].z].map(Math.round) }));
  pruef(Math.abs(pos.p2[0] - 62) < 4 && Math.abs(pos.p2[1] - 40) < 4 && pos.p1[0] === 40, 'Zeichen in Phase 2 verschoben, Phase 1 unverändert: ' + JSON.stringify(pos));
  await p.click('[data-sbx-ph="-1"]'); await p.waitForTimeout(150);
  pruef(await p.evaluate(() => sbxAkt.phase === 0) && (await p.textContent('.sbx-ph-name')).includes('Bereitstellung'), 'Zurückblättern zu Phase 1');
  await p.click('[data-sbx-ph="1"]');
  // Ausbildung: zwei Beobachter, Sichtlinie, Messen
  await wz(3, 'beob'); for (const q of [[50, 30], [52, 47]]) { const s = await scr(q[0], q[1]); await p.mouse.click(s[0], s[1]); await p.waitForTimeout(250); }
  const m1 = await p.textContent('#sbx-meldung'); await fertig();
  pruef(await p.evaluate(() => sbxAkt.beob.length === 2 && !!sbxSicht) && +(m1.match(/(\d+) %/) || [0, 0])[1] > 15, 'Zwei Beobachter auf freien Kuppen, Sichtbereich: ' + m1);
  await p.screenshot({ path: aus + '/sbx-sicht.png' });
  await wz(3, 'sichtlinie'); for (const q of [[50, 30], [50, 90]]) { const s = await scr(q[0], q[1]); await p.mouse.click(s[0], s[1]); await p.waitForTimeout(150); }
  const sl = await p.textContent('#sbx-meldung'); pruef(/Sicht (frei|verdeckt)/.test(sl), 'Sichtlinie: ' + sl); await fertig();
  await wz(3, 'messen'); for (const q of [[10, 90], [90, 90]]) { const s = await scr(q[0], q[1]); await p.mouse.click(s[0], s[1]); await p.waitForTimeout(150); }
  const ms = await p.textContent('#sbx-meldung'); pruef(/Strecke (7[5-9]\d|8[0-4]\d) m/.test(ms), 'Messen 80 Einheiten ≈ 800 m: ' + ms); await fertig();
  // Höhenprofil über den Kahlen Berg (bewaldet) und den aufgeschütteten Hügel
  await wz(3, 'profil'); for (const q of [[10, 26], [50, 30], [90, 26]]) { const s = await scr(q[0], q[1]); await p.mouse.click(s[0], s[1]); await p.waitForTimeout(150); }
  const pf = await p.evaluate(() => { const sv = document.querySelector('.sbx-profil'); return sv ? { wald: sv.querySelectorAll('rect[fill="#4E7A3A"]').length, text: document.querySelector('.sbx-profil-text').textContent } : null; });
  pruef(pf && pf.wald > 5 && /Höhe \d+–\d+ m · größte Steigung \d+ %/.test(pf.text), 'Höhenprofil mit Wald: ' + JSON.stringify(pf));
  await p.screenshot({ path: aus + '/sbx-profil.png' }); await fertig();
  // Vorführung: blättert nach 6 s von Phase 1 zu Phase 2, Bedienleiste ist ausgeblendet, Antippen beendet
  await p.click('[data-sbx-vor]'); await p.waitForTimeout(300);
  const v0 = await p.evaluate(() => ({ ph: sbxAkt.phase, aus: getComputedStyle(document.getElementById('sbx-dock')).visibility }));
  await p.waitForTimeout(6300);
  const v1 = await p.evaluate(() => sbxAkt.phase);
  await p.screenshot({ path: aus + '/sbx-vorfuehrung.png' });
  await p.mouse.click(200, 300); await p.waitForTimeout(200);
  pruef(v0.ph === 0 && v0.aus === 'hidden' && v1 === 1 && await p.evaluate(() => !sbxVor && document.getElementById('sbx-dock').checkVisibility()), 'Vorführung: Phase 1 → 2 nach 6 s, Antippen beendet ' + JSON.stringify([v0, v1]));
  // Lage aus der Lagekarte: in den selbst geformten Kasten eingepasst
  await p.evaluate(() => {
    LAGE_ALLE.karten.push({ id: 'ktest', name: 'Übung Nord', zeichen: [
      { id: 'za', sidc: '10031000141211000000', opt: { uniqueDesignation: '2./371' }, ebene: 'karte', x: 10.000, y: 52.000 },
      { id: 'zb', sidc: '10061000131211000000', opt: {}, ebene: 'karte', x: 10.010, y: 52.006 }],
      formen: [{ id: 'fa', typ: 'pfeil', farbe: 'blau', ebene: 'karte', punkte: [[52.000, 10.000], [52.004, 10.008]] },
        { id: 'fb', typ: 'raum', farbe: 'rot', ebene: 'karte', punkte: [[52.005, 10.008], [52.007, 10.008], [52.007, 10.012], [52.005, 10.012]] },
        { id: 'fc', typ: 'grenze', farbe: 'schwarz', ebene: 'karte', punkte: [[51.999, 10.005], [52.007, 10.005]] }] });
  });
  const vorLage = await p.evaluate(() => ({ z: sbxPh().zeichen.length, l: sbxPh().linien.length }));
  await wz(2, 'lagekarte'); await p.click('[data-sbx-lage="ktest"]'); await p.waitForTimeout(200);
  const nachLage = await p.evaluate(() => ({ z: sbxPh().zeichen.length, l: sbxPh().linien.map(l => l.art).slice(-3).sort().join(','), name: sbxPh().zeichen.some(z => z.name === '2./371'), alleDrin: sbxPh().zeichen.every(z => z.x >= 0 && z.x <= 100 && z.z >= 0 && z.z <= 100) }));
  pruef(nachLage.z === vorLage.z + 2 && nachLage.l === 'pfeil_eigen,raum_feind,trenn' && nachLage.name && nachLage.alleDrin, 'Lagekarte eingepasst: ' + JSON.stringify(nachLage) + ' · ' + await p.textContent('#sbx-meldung'));
  await p.screenshot({ path: aus + '/sbx-lagekarte.png' });
  // Ansicht-Schalter
  await schalter('hoehenlinien'); pruef(await p.evaluate(() => sbxT.hoehen.children.length > 0), 'Höhenlinien an: ' + await p.textContent('#sbx-meldung'));
  await schalter('ueb'); pruef(await p.evaluate(() => sbxAkt.ueb === 3), 'Überhöhung 3-fach');
  await schalter('raster'); pruef(await p.evaluate(() => !sbxAkt.raster && !sbxT.rahmen.visible), 'Planquadrate aus'); await schalter('raster');
  await schalter('sperre'); pruef(await p.evaluate(() => sbxSperre), 'Zoomen beim Zeichnen gesperrt'); await schalter('sperre');
  pruef(!(await p.isVisible('[data-sbx-schalter="karte"]')), 'Kartenbild-Schalter nur bei echtem Gelände');
  await p.evaluate(() => sbxAnsichtZuruecksetzen(false)); await p.waitForTimeout(200);
  await p.screenshot({ path: aus + '/sbx-ansicht.png' });
  // Rückgängig
  const vorher = await p.evaluate(() => sbxPh().zeichen.length); await p.click('#sbx-zurueck'); await p.waitForTimeout(200);
  pruef(await p.evaluate(v => sbxPh().zeichen.length === v - 2 && sbxAkt.beob.length === 2, vorher), 'Rückgängig nimmt die Übernahme aus der Lagekarte zurück, Beobachter bleiben');
  // Schließen, Teilen, Datei öffnen
  await p.click('#sbx-zu'); await p.waitForTimeout(300);
  await p.click('[data-sbx-teilen]'); await p.waitForSelector('#tl-dialog[open]');
  const [dl] = await Promise.all([p.waitForEvent('download'), p.click('#tl-datei')]);
  await p.click('#tl-zu');
  const datei = path.join(aus, 'test.sandkasten.json'); await dl.saveAs(datei);
  const inhalt = JSON.parse(fs.readFileSync(datei, 'utf8'));
  pruef(inhalt.meinkamerad === 'sandkasten' && inhalt.sandkasten.phasen.length === 2 && !inhalt.sandkasten.bild, 'Datei geteilt: ' + dl.suggestedFilename());
  await p.setInputFiles('#sbx-datei-wahl', datei); await p.waitForTimeout(300);
  pruef(await p.evaluate(() => SBX.liste.length === 2 && SBX.liste[0].phasen[1].name === 'Angriff'), 'Datei geöffnet: ' + await p.textContent('#sbx-meldung-ablage'));
  await p.screenshot({ path: aus + '/sbx-ablage.png' });
  // Echtes Gelände
  await p.click('#sbx-neu'); await p.click('[data-sbx-art="echt"]'); await p.waitForTimeout(800);
  await p.fill('#sbx-echt-ort', 'Munster'); await p.click('#sbx-echt-suche button[type="submit"]'); await p.waitForTimeout(500);
  pruef((await p.textContent('#sbx-echt-meldung')).includes('Munster'), 'Ortssuche: ' + await p.textContent('#sbx-echt-meldung'));
  await p.click('#sbx-echt-km label:nth-child(2)'); await p.waitForTimeout(200);
  await p.screenshot({ path: aus + '/sbx-echt-wahl.png' });
  pruef((await p.$$('.sbx-osm input:checked')).length === 6, 'Abfrage „Was soll übernommen werden?“ mit sechs Haken');
  await p.click('#sbx-echt-laden'); await p.waitForSelector('#sbx-voll:not([hidden])', { timeout: 15000 }); await p.waitForTimeout(1200);
  const e = await p.evaluate(() => ({ name: sbxAkt.name, km: sbxAkt.km, art: sbxAkt.art, lo: Math.round(Math.min(...sbxH)), hi: Math.round(Math.max(...sbxH)), quelle: !document.getElementById('sbx-quelle').hidden }));
  pruef(e.art === 'echt' && e.km === 2 && e.lo >= 299 && e.hi <= 421 && e.hi - e.lo > 20 && e.quelle, 'Echtes Gelände geladen: ' + JSON.stringify(e));
  const o = await p.evaluate(() => ({
    linien: sbxAkt.linien.map(l => l.art).sort().join(','), strasseRand: sbxAkt.linien.filter(l => l.art === 'strasse').map(l => [l.pts[0][0], l.pts[l.pts.length - 1][0]])[0],
    wald: sbxF.filter(x => x === 1).length, wasser: sbxF.filter(x => x === 2).length, geb: sbxAkt.gebaeude, haeuser: sbxT.haeuser.count,
    texte: sbxAkt.texte.map(t => t.text).join(' | '), karte: !!sbxT.gelaende.material.map }));
  pruef(o.linien === 'bahn,fluss,strasse,weg', 'Linien übernommen: ' + o.linien);
  pruef(o.strasseRand && Math.abs(o.strasseRand[0]) < 0.2 && Math.abs(o.strasseRand[1] - 100) < 0.2, 'Straße am Kastenrand abgeschnitten: ' + JSON.stringify(o.strasseRand));
  pruef(o.wald > 900 && o.wald < 1400, 'Waldfläche (35 % × 35 % der Fläche, etwa 1150 Punkte): ' + o.wald);
  pruef(o.wasser > 60 && o.wasser < 160, 'See aus zwei Teilstücken zusammengesetzt (etwa 100 Punkte): ' + o.wasser);
  const g = o.geb[0] || [];
  pruef(o.geb.length === 1 && Math.abs(g[2] - 1) < 0.05 && Math.abs(g[3] - 0.6) < 0.05 && Math.abs(Math.abs(g[4]) - Math.PI / 6) < 0.05 && o.haeuser === 1, 'Gebäude 20 × 12 m, 30° gedreht, als ein Haus: ' + JSON.stringify(o.geb));
  pruef(o.texte === 'Testdorf | Hoher Berg (140)' && !o.karte, 'Namen: ' + o.texte + ', Kartenbild aus');
  // Lage aus der Lagekarte an echter Stelle: ein Zeichen in der Mitte, eines weit außerhalb
  await p.evaluate(() => {
    LAGE_ALLE.karten.push({ id: 'kecht', name: 'Munster Lage', zeichen: [
      { id: 'zm', sidc: '10031000141211000000', opt: {}, ebene: 'karte', x: 10.09, y: 52.93 },
      { id: 'zw', sidc: '10031000141211000000', opt: {}, ebene: 'karte', x: 11.5, y: 52.93 }], formen: [] });
  });
  await p.click('[data-sbx-fach="2"]'); await p.click('[data-sbx-wz="lagekarte"]'); await p.click('[data-sbx-lage="kecht"]'); await p.waitForTimeout(200);
  const le = await p.evaluate(() => sbxPh().zeichen.map(z => [Math.round(z.x), Math.round(z.z)]));
  pruef(le.length === 1 && Math.abs(le[0][0] - 50) <= 1 && Math.abs(le[0][1] - 50) <= 1 && /1 außerhalb/.test(await p.textContent('#sbx-meldung')), 'Lagekarte an echter Stelle: ' + JSON.stringify(le) + ' · ' + await p.textContent('#sbx-meldung'));
  await p.evaluate(() => { sbxKam = { theta: 0.5, phi: 0.9, r: 110, ziel: { x: 50, y: 0, z: 55 } }; sbxNeuZeichnen = true; document.getElementById('sbx-meldung').hidden = true; });
  await p.waitForTimeout(400); await p.screenshot({ path: aus + '/sbx-echt.png' });
  await p.click('#sbx-zu'); await p.reload(); await p.waitForTimeout(300);
  pruef(await p.evaluate(() => SBX.liste.length === 3), 'Nach Neuladen drei Sandkästen gespeichert');
  console.log('Skriptfehler', errs); if (errs.length) fehler++;
  console.log(fehler ? fehler + ' Prüfungen fehlgeschlagen' : 'Alle Prüfungen bestanden');
  await b.close(); process.exit(fehler ? 1 : 0);
})();
