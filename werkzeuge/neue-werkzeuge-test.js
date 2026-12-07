// Prüft Befehlsausgabe, Gelände-Werkzeuge, Funk-Trainer, BFT sowie Reisekosten und Trennungsgeld.
// Seite über python3 -m http.server 8765, Aufruf: node werkzeuge/neue-werkzeuge-test.js <Ausgabeordner>
const { chromium } = require('playwright');
const fs = require('fs');
const ordner = process.argv[2] || '/tmp';
(async () => {
  const b = await chromium.launch(); let fehler = 0; const errs = [];
  const pruef = (ok, t) => { console.log((ok ? 'OK   ' : 'FEHL ') + t); if (!ok) fehler++; };
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, acceptDownloads: true });
  await ctx.grantPermissions(['clipboard-read', 'clipboard-write']);
  const p = await ctx.newPage();
  p.on('pageerror', e => errs.push(e.message + ' @ ' + (e.stack || '').split('\n').slice(1, 2).join('')));
  const foto = async (name) => {
    await p.screenshot({ path: ordner + '/' + name + '-hell.png', fullPage: true });
    await p.emulateMedia({ colorScheme: 'dark' }); await p.waitForTimeout(100);
    await p.screenshot({ path: ordner + '/' + name + '-dunkel.png', fullPage: true });
    await p.emulateMedia({ colorScheme: 'light' });
  };
  await p.goto('http://localhost:8765/#start'); await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForTimeout(300);
  for (const v of ['befehl', 'gelaende', 'funk', 'bft', 'reise']) pruef(await p.locator('[data-ck="' + v + '"], [data-view-link="' + v + '"], a[href="#' + v + '"]').count() > 0 || await p.evaluate(v => CK_BEREICHE.some(g => g[2].some(k => k[0] === v)), v), 'Kachel auf der Startseite: ' + v);

  // ===== Gelände =====
  await p.goto('http://localhost:8765/#gelaende'); await p.waitForTimeout(200);
  await p.fill('#gl-grad', '90');
  pruef(/16-00 Strich/.test(await p.textContent('#gl-um-erg')) && /48-00/.test(await p.textContent('#gl-um-erg')), '90° = 16-00 Strich, Gegenrichtung 48-00');
  await p.click('[data-gl="strichformel"]'); await p.fill('#gl-sf-b', '2'); await p.fill('#gl-sf-s', '40');
  pruef(/50 m/.test(await p.textContent('#gl-sf-erg')), 'Strichformel: 2 m bei 40 Strich = 50 m');
  await p.click('[data-gl="koordinaten"]'); await p.fill('#gl-ko-ein', '44°13\'36.96" N 69°46\'08.11" W');
  const ko = await p.textContent('#gl-ko-erg');
  pruef(/19T DJ 3858[78] 9736[56]/.test(ko), 'Koordinaten: Prüfwert 19T DJ 38588 97366 (±1 m): ' + (ko.match(/19T[^U]*/) || [''])[0]);
  await p.fill('#gl-ko-ein', '48P UV 77299 83035');
  pruef(/48P UV 77299 83035/.test(await p.textContent('#gl-ko-erg')), 'MGRS hin und zurück ohne Rundungsfehler');
  await p.fill('#gl-ko-ein', '33U 389901 5820156');
  pruef(/52\.520\d+, 13\.377\d+/.test(await p.textContent('#gl-ko-erg')), 'UTM-Text wird erkannt (Berlin)');
  await p.click('[data-gl="strecke"]'); await p.fill('#gl-st-a', '52.5163, 13.3777'); await p.fill('#gl-st-b', '52.5208, 13.4094');
  const st = await p.textContent('#gl-st-erg');
  pruef(/2,2\d km/.test(st) && /Gitternord/.test(st), 'Richtung und Entfernung: ' + st.replace(/\s+/g, ' ').slice(0, 120));
  await p.fill('#gl-st-na', '50'); pruef(/Marschzahl/.test(await p.textContent('#gl-st-erg')), 'Marschzahl mit Nadelabweichung');
  await foto('gelaende');

  // ===== Funk =====
  await p.goto('http://localhost:8765/#funk'); await p.waitForTimeout(200);
  const frage = (await p.textContent('.fk-frage')).trim();
  pruef(/^[A-Z]$/.test(frage), 'Karteikarte zeigt einen Buchstaben: ' + frage);
  await p.click('#fk-karte');
  const antwort = (await p.textContent('.fk-antwort')).trim();
  pruef(await p.evaluate(([f, a]) => D.funk.alphabet.some(x => x[0] === f && x[1] === a), [frage, antwort]), 'Umgedreht: ' + frage + ' = ' + antwort);
  await p.click('#fk-gewusst'); await p.click('#fk-karte'); await p.click('#fk-gewusst');
  pruef(await p.evaluate(() => Object.values(JSON.parse(localStorage.getItem('meinkamerad-funk')).fach).some(f => f === 2)), 'Lernstand wird gespeichert');
  await p.fill('#fk-ein', 'kdo 7');
  pruef((await p.textContent('#fk-aus')).trim() === 'Kilo Delta Oscar 7', 'Buchstabieren: KDO 7 → Kilo Delta Oscar 7');
  await p.click('#fk-m-wort'); pruef(/^[A-Z][a-z-]+/i.test((await p.textContent('.fk-frage')).trim()) && (await p.textContent('.fk-frage')).trim().length > 1, 'Modus Wort → Buchstabe');
  await foto('funk');

  // ===== BFT =====
  await p.goto('http://localhost:8765/#bft'); await p.waitForTimeout(200);
  const eintragen = async (d, s, k, l) => { await p.fill('#bft-datum', d); await p.fill('#bft-sprint', s); await p.fill('#bft-klimmhang', k); await p.fill('#bft-lauf', l); await p.click('#bft-form button[type=submit]'); await p.waitForTimeout(100); };
  await eintragen('10.03.2025', '52,4', '18', '5:10');
  pruef(/bestanden/.test(await p.textContent('#bft-meldung')), 'BFT 1 gespeichert: ' + await p.textContent('#bft-meldung'));
  await eintragen('12.03.2026', '61', '30', '4:30');
  pruef(/Sprint \(unter 60 s\) noch nicht erfüllt/.test(await p.textContent('#bft-meldung')), 'Sprint 61 s nicht bestanden erkannt');
  await eintragen('01.12.2026', '47,9', '40', '3:58');
  const v = await p.evaluate(() => ({ n: BFT.liste.length, lauf: BFT.liste[2].lauf, diagramme: document.querySelectorAll('.bft-diagramm svg').length }));
  pruef(v.n === 3 && v.lauf === 238 && v.diagramme === 3, 'Drei Ergebnisse, 3:58 = 238 s, drei Verlaufsdiagramme: ' + JSON.stringify(v));
  pruef(/nicht bestanden/.test(await p.textContent('#bft-liste')), 'Liste zeigt „nicht bestanden“');
  await foto('bft');

  // ===== Reisekosten =====
  await p.goto('http://localhost:8765/#reise'); await p.waitForTimeout(200);
  const rk = async (e) => p.evaluate(e => rkDienstreise(e), e);
  let r = await rk({ von: '2026-03-02', bis: '2026-03-02', vonZeit: '07:00', bisZeit: '16:30', fahrt: 'kfz', km: 300, hoechst: 130, nacht: 'pauschal', mahl: {} });
  pruef(r.tagegeld === 14 && r.fahrt === 60 && r.summe === 74, 'Eintägig 9,5 h, 300 km: 14 € + 60 € = ' + r.summe);
  r = await rk({ von: '2026-03-02', bis: '2026-03-02', vonZeit: '07:00', bisZeit: '14:00', fahrt: 'kfz', km: 800, hoechst: 130, nacht: 'pauschal', mahl: {} });
  pruef(r.tagegeld === 0 && r.fahrt === 130, 'Eintägig 7 h: kein Tagegeld; 800 km gedeckelt auf 130 €');
  r = await rk({ von: '2026-03-02', bis: '2026-03-05', vonZeit: '07:00', bisZeit: '16:00', fahrt: 'karte', karte: '89,90', nacht: 'pauschal', mahl: { '2026-03-03': 'fma', '2026-03-04': 'f' } });
  pruef(r.tagegeld === 84 && Math.abs(r.kuerzung - 33.6) < 1e-9 && r.uebernachtung === 60 && Math.abs(r.summe - 200.3) < 1e-9, '4 Tage: 14+28+28+14, Einbehalt 28,00 + 5,60, 3 Nächte, Bahn 89,90: ' + r.summe);
  r = await rk({ von: '2026-03-01', bis: '2026-03-20', vonZeit: '07:00', bisZeit: '16:00', fahrt: 'keine', nacht: 'gestellt', mahl: {}, langerAufenthalt: true });
  pruef(r.tagegeld === 14 + 13 * 28 + 5 * 14 + 7, '20 Tage, ab Tag 15 halbes Tagegeld: ' + r.tagegeld);
  r = await rk({ von: '2026-03-02', bis: '2026-03-02', vonZeit: '07:00', bisZeit: '16:00', fahrt: 'kfz', km: 300, erheblich: true, nacht: 'pauschal', mahl: {} });
  pruef(Math.abs(r.fahrt - 90) < 1e-9, 'Erhebliches dienstliches Interesse: 30 Cent je km');
  // Oberfläche Dienstreise
  await p.click('#rk-k-dienstreise');
  await p.fill('#rk-von', '02.03.2026'); await p.fill('#rk-bis', '04.03.2026'); await p.fill('#rk-von-zeit', '07:00'); await p.fill('#rk-bis-zeit', '15:00');
  await p.selectOption('#rk-fahrt', 'kfz'); await p.fill('#rk-km', '420'); await p.waitForTimeout(100);
  const erg = await p.textContent('#rk-d-erg');
  pruef(/180,00\s*€/.test(erg), 'Oberfläche: 3 Tage, 2 Nächte, 420 km → 56 + 40 + 84 = 180 €: ' + (erg.match(/[\d.,]+\s*€/) || [''])[0]);
  await p.locator('[data-rk-mahl="2026-03-03"][data-art="m"]').check(); await p.waitForTimeout(100);
  pruef(/Einbehalt/.test(await p.textContent('#rk-d-erg')), 'Gestellte Mahlzeit wird einbehalten');
  await foto('reise-dienstreise');
  // Trennungsgeld
  const tg = await p.evaluate(() => rkTrennungsgeld({ modus: 'pendeln', abwesend: 10, fahrzeit: 2, tage: 20, km: 40, kmAlt: 10, mittel: 'kfz', tage11: 5 }));
  pruef(Math.abs(tg.summe - (20 * 16 - 20 * 0.8 + 5 * 2.05)) < 1e-6 && tg.zumutbar === true, 'Pendeln 20 Tage, 40 km, alter Weg 10 km: ' + tg.summe);
  const tg2 = await p.evaluate(() => rkTrennungsgeld({ modus: 'verbleib', abwesend: 13, tageReise: 14, tageTage: 10, gv: true, gvKosten: '4,50', unterkunft: 350, heim: 2, heimKm: 200 }));
  pruef(Math.abs(tg2.summe - (14 * 48 + 10 * 4.5 + 350 + 2 * 80)) < 1e-6 && tg2.zumutbar === false, 'Verbleib: 14 Tage Reisegeld, 10 Tage GV, Unterkunft, 2 Heimfahrten: ' + tg2.summe);
  await p.click('#rk-k-trennungsgeld');
  await p.fill('#rk-t-tage', '20'); await p.fill('#rk-t-km', '40'); await p.fill('#rk-t-kmalt', '10'); await p.fill('#rk-t-tage11', '5'); await p.waitForTimeout(100);
  pruef(/314,25\s*€/.test(await p.textContent('#rk-t-erg')), 'Oberfläche Trennungsgeld: 314,25 €');
  await foto('reise-trennungsgeld');

  // ===== Befehlsausgabe =====
  await p.goto('http://localhost:8765/#befehl'); await p.waitForTimeout(200);
  await p.evaluate(() => { const s = skNeu('Geländeskizze Süd', 'gelaende'); SK.liste.push(s); skSpeichern(); });
  await p.click('#be-neu');
  await p.fill('#be-titel', 'Übung Nord Zugbefehl'); await p.fill('#be-karte', 'Übungsplatz Nord');
  await p.click('#be-weiter');
  await p.fill('[data-be-feld="1.0"]', 'Feind in Zugstärke im Raum Waldrand\nAufklärung erkannt');
  await p.fill('[data-be-feld="1.1"]', 'Kompanie verteidigt');
  await p.click('#be-weiter'); await p.fill('[data-be-feld="2.0"]', 'Zug sichert Brücke bis 1800');
  await foto('befehl-schritt');
  for (let i = 0; i < 4; i++) await p.click('#be-weiter');
  await p.locator('[data-be-skizze]').first().check();
  await p.setInputFiles('#be-bild-datei', { name: 'lagekarte.png', mimeType: 'image/png', buffer: fs.readFileSync(__dirname + '/sandkasten-kacheln/karte-leer.png') });
  await p.waitForTimeout(800);
  pruef(await p.evaluate(() => beAktiv().bilder.length === 1 && beAktiv().skizzen.length === 1), 'Skizze und Bild als Anlagen');
  await p.click('#be-weiter');
  const vor = await p.textContent('.be-vorschau');
  pruef(/1\. Lage/.test(vor) && /Zug sichert Brücke/.test(vor) && /entfällt/.test(vor) && /Anlagen/.test(vor), 'Vorschau mit Punkten, „entfällt“ und Anlagen');
  const [dl] = await Promise.all([p.waitForEvent('download', { timeout: 30000 }), p.click('#be-pptx')]);
  const ziel = ordner + '/befehl.pptx'; await dl.saveAs(ziel);
  pruef(fs.readFileSync(ziel).subarray(0, 2).toString() === 'PK' && /Folien gespeichert/.test(await p.textContent('#be-meldung')), 'PowerPoint gespeichert: ' + dl.suggestedFilename() + ', ' + await p.textContent('#be-meldung'));
  await foto('befehl-fertig');
  // Gespeichert nach Neuladen
  await p.reload(); await p.waitForTimeout(300);
  pruef(await p.evaluate(() => beAktiv().felder['2.0'] === 'Zug sichert Brücke bis 1800'), 'Befehl bleibt nach Neuladen erhalten');

  pruef(!errs.length, 'Keine Skriptfehler' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await b.close();
  console.log(fehler ? fehler + ' Prüfung(en) fehlgeschlagen' : 'Alle Prüfungen bestanden');
  process.exit(fehler ? 1 : 0);
})();
