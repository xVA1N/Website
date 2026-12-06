// Prüft das Laden der Karteninhalte (Overpass) im Sandkasten: Teilabfragen, Ersatzserver, „Query timed out“ mit Status 200.
// Seite über python3 -m http.server 8765, Aufruf: node werkzeuge/sandkasten-osm-test.js
const { chromium } = require('playwright');
const path = require('path');
const K = path.join(__dirname, 'sandkasten-kacheln');
(async () => {
  const b = await chromium.launch(); let fehler = 0; const errs = [];
  const pruef = (ok, t) => { console.log((ok ? 'OK   ' : 'FEHL ') + t); if (!ok) fehler++; };
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage();
  p.on('pageerror', e => errs.push(e.message));
  const aufrufe = [];
  const cors = { 'Access-Control-Allow-Origin': '*' };
  // private.coffee: meldet „Query timed out“ mit Status 200 (wie Overpass bei Überlastung) bzw. 429
  await p.route(/overpass\.private\.coffee/, r => {
    const q = decodeURIComponent((r.request().postData() || '').replace(/^data=/, ''));
    aufrufe.push('coffee:' + (/building/.test(q) ? 'gebaeude' : /forest/.test(q) ? 'wald' : /highway/.test(q) ? 'strassen' : 'sonst'));
    if (/highway/.test(q)) return r.fulfill({ status: 200, contentType: 'application/json', headers: cors, body: JSON.stringify({ elements: [], remark: 'runtime error: Query timed out in "query" at line 1 after 61 seconds.' }) });
    return r.fulfill({ status: 429, headers: cors, body: 'Too Many Requests' });
  });
  // overpass-api.de: Wald überlastet (504), sonst Daten
  await p.route(/overpass-api\.de/, r => {
    const q = decodeURIComponent((r.request().postData() || '').replace(/^data=/, ''));
    aufrufe.push('fossgis:' + (/building/.test(q) ? 'gebaeude' : /forest/.test(q) ? 'wald' : /highway/.test(q) ? 'strassen' : 'sonst'));
    if (/forest/.test(q)) return r.fulfill({ status: 504, headers: cors, body: 'Gateway Timeout' });
    return r.fulfill({ path: path.join(K, 'overpass.json'), contentType: 'application/json', headers: cors });
  });
  await p.goto('http://localhost:8765/#sandkasten'); await p.waitForTimeout(400);
  const r = await p.evaluate(() => sbxOsmLaden(sbxBox(52.93, 10.09, 1), 1, { strassen: true, wald: true, gebaeude: true }, () => {})
    .then(x => ({ fehlt: x.fehlt, linien: x.osm.linien.length, gebaeude: x.osm.gebaeude.length }), e => ({ fehler: e.message })));
  pruef(JSON.stringify(r.fehlt) === '["Wald"]', 'Nur der überlastete Teil fehlt: ' + JSON.stringify(r));
  pruef(r.linien > 0, 'Straßen trotz „Query timed out“ beim ersten Server geladen: ' + r.linien + ' Linien');
  pruef(aufrufe[0] === 'coffee:strassen' && aufrufe[1] === 'fossgis:strassen', 'Erst private.coffee, dann overpass-api.de: ' + aufrufe.join(', '));
  pruef(aufrufe.length === 6, 'Teilabfragen nacheinander, je Server einmal: ' + aufrufe.length);
  // Alles fehlgeschlagen: Fehler, damit nur das Höhenrelief geladen und ein Hinweis gezeigt wird
  await p.unroute(/overpass-api\.de/);
  await p.route(/overpass-api\.de/, rr => rr.fulfill({ status: 503, headers: cors, body: '' }));
  const r2 = await p.evaluate(() => sbxOsmLaden(sbxBox(52.93, 10.09, 1), 1, { strassen: true }, () => {}).then(() => 'ok', e => 'fehler'));
  pruef(r2 === 'fehler', 'Alle Server ausgefallen: Fehler statt leerer Karte');
  pruef(!errs.length, 'Keine Skriptfehler' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await b.close();
  console.log(fehler ? fehler + ' Prüfung(en) fehlgeschlagen' : 'Alle Prüfungen bestanden');
  process.exit(fehler ? 1 : 0);
})();
