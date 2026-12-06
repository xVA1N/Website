/* MeinKamerad – Geländesandkasten: Gelände in 3D formen oder echtes Gelände laden, Wald, Gewässer, Wege und Ortschaften setzen,
   Lage in Phasen mit militärischen Symbolen, Linien, Räumen und Beschriftungen für die Befehlsausgabe,
   Sichtbereich, Sichtlinie, Entfernung, Höhenlinien und Planquadrate für die Ausbildung.
   three.js liegt in vendor/ und wird erst hier geladen. Teil von index.html, Reihenfolge der Skripte beachten. */
'use strict';

var SBX_KEY = 'meinkamerad-sandkasten';
var SBX_N = 96;                 // Kästchen je Seite, (N+1)² Höhenpunkte
var SBX_P = SBX_N + 1;
var SBX_W = 100;                // Kantenlänge in Szene-Einheiten
var SBX_ARTEN = {
  frei: { name: 'Selbst formen', text: 'Wie im echten Sandkasten: Hügel aufschütten, Senken graben, Wald, Wasser, Wege und Ortschaften setzen. Mit Vorlagen zum Start.' },
  echt: { name: 'Echtes Gelände', text: 'Einen Ausschnitt auf der Karte wählen (1, 2 oder 4 km) und das echte Höhenrelief als Sandkasten laden.' }
};
var SBX_VORLAGEN = {
  eben: ['Ebener Sand', 'Leerer Kasten zum Selberformen.'],
  huegel: ['Hügelland', 'Kuppen und Rücken mit Wald, Dorf im Tal.'],
  tal: ['Flusstal', 'Bach im Talgrund, Straße am Hang, bewaldete Höhen.'],
  ort: ['Ortsrand', 'Dorf mit Straßenkreuzung, Waldrand und offenes Feld.']
};
// Flächen, die auf den Sand gemalt werden (je Höhenpunkt)
var SBX_MALEN = { wald: 1, wasser: 2, ort: 3, radieren: 0 };
// Linien, frei mit dem Finger gezogen und aufs Gelände gelegt. lage: gehört zur Phase; zu: geschlossener Raum
var SBX_LINIE = {
  strasse: { name: 'Straße', breite: 1.1, farbe: 0x6E6C66 },
  weg: { name: 'Weg', breite: 0.6, farbe: 0xB48A58 },
  fluss: { name: 'Bach, Fluss', breite: 1.5, farbe: 0x3F78B6 },
  bahn: { name: 'Bahnlinie', breite: 0.6, farbe: 0x222222, strich: [1.2, 1.2] },
  pfeil_eigen: { name: 'Bewegung eigene', breite: 0.9, farbe: 0x1F5FBF, pfeil: true, lage: true },
  pfeil_feind: { name: 'Bewegung Feind', breite: 0.9, farbe: 0xC62828, pfeil: true, lage: true },
  trenn: { name: 'Trennungslinie', breite: 0.45, farbe: 0x111111, strich: [2.2, 1.2], lage: true },
  sicherung: { name: 'Sicherungslinie', breite: 0.5, farbe: 0x1F5FBF, strich: [1.6, 0.9], lage: true },
  sperre: { name: 'Sperre', breite: 0.45, farbe: 0x118833, zack: true, lage: true },
  raum_eigen: { name: 'Raum eigene', breite: 0.55, farbe: 0x1F5FBF, zu: true, lage: true },
  raum_feind: { name: 'Raum Feind', breite: 0.55, farbe: 0xC62828, zu: true, lage: true },
  ziel: { name: 'Angriffsziel', breite: 0.55, farbe: 0x111111, zu: true, strich: [1.6, 0.9], lage: true },
  linie_feind: { name: 'Linie Feind', breite: 0.5, farbe: 0xC62828, strich: [1.6, 0.9], lage: true }
};
// Militärische Symbole nach APP-6D (Land, Einheit); Größen nach Bundeswehr-Brauch: Trupp •, Gruppe ••, Zug •••, Kompanie I
// Größen nach Bundeswehr-Brauch: Trupp • (12), Gruppe •• (13), Zug ••• (14), Kompanie I (15); Waffen und Gerät eigene im Sechseck wie in der Stellungsskizze
var SBX_ZEICHEN = [
  ['Stellung', [['Schütze', '100X1500001101030000'], ['MG', '100X1500001102020000'], ['MG schwer', '100X1500001102030000'], ['Granatwerfer', '100X1500001103010000'],
    ['Panzerfaust', '100X1500001117010000'], ['PzAbw-Lenkflugkörper', '100X1500001112010000'], ['Trupp •', '100X1000121211000000'], ['Gruppe ••', '100X1000131211000000'], ['Beobachtungsposten', '100X2500001601000000']]],
  ['Jäger, Infanterie', [['Jägertrupp', '100X1000121211000000'], ['Jägergruppe', '100X1000131211000000'], ['Jägerzug', '100X1000141211000000'], ['Jägerkompanie', '100X1000151211000000'],
    ['Spähtrupp', '100X1000121213000000'], ['Scharfschützentrupp', '100X1000121215000000'], ['Beobachter', '100X1000121212000000'], ['Gefechtsstand Zug', '100X1002141211000000'], ['Gefechtsstand Kp', '100X1002151211000000']]],
  ['Unterstützung', [['Sanitätstrupp', '100X1000121613000000'], ['Pioniertrupp', '100X1000121407000000'], ['Fernmeldetrupp', '100X1000121110000000'], ['Versorgung', '100X1000131634000000'],
    ['Verwundetennest', '100X2500003205000000'], ['MEDEVAC-Abholpunkt', '100X2500003211000000']]]
];
var SBX_HAEUFIG_KEY = 'meinkamerad-sandkasten-zeichen';
function sbxHaeufigLaden() { try { return JSON.parse(localStorage.getItem(SBX_HAEUFIG_KEY) || '{}') || {}; } catch (e) { return {}; } }
// Zählt je Zeichen (ohne Zugehörigkeit), wie oft es gesetzt wurde
function sbxHaeufigZaehlen(sidc, name, opt) {
  var h = sbxHaeufigLaden(), k = sidc.substr(0, 3) + 'X' + sidc.substr(4) + '|' + JSON.stringify(opt || {});
  h[k] = { n: ((h[k] && h[k].n) || 0) + 1, name: name || (h[k] && h[k].name) || 'Zeichen', t: Date.now() };
  try { localStorage.setItem(SBX_HAEUFIG_KEY, JSON.stringify(h)); } catch (e) { /* egal */ }
}
// Werkzeuge im Dock; Schalter (an/aus) sind mit * markiert
var SBX_DOCK = [
  ['Formen', [['huegel', 'Hügel aufschütten'], ['senke', 'Senke graben'], ['glaetten', 'Glätten'], ['ebnen', 'Einebnen']]],
  ['Gelände', [['wald', 'Wald'], ['wasser', 'Wasser, See'], ['ort', 'Ortschaft'], ['strasse', 'Straße'], ['weg', 'Weg'], ['fluss', 'Bach, Fluss'], ['bahn', 'Bahnlinie'], ['text', 'Beschriftung'], ['radieren', 'Fläche entfernen']]],
  ['Lage', [['zeichen', 'Militärisches Symbol'], ['pfeil_eigen', 'Bewegung eigene'], ['pfeil_feind', 'Bewegung Feind'], ['trenn', 'Trennungslinie'], ['sicherung', 'Sicherungslinie'], ['sperre', 'Sperre'],
    ['raum_eigen', 'Raum eigene'], ['raum_feind', 'Raum Feind'], ['ziel', 'Angriffsziel'], ['linie_feind', 'Linie Feind'], ['bewegen', 'Auswählen, verschieben'], ['entfernen', 'Entfernen'], ['lagekarte', 'Aus Lagekarte übernehmen']]],
  ['Ausbildung', [['beob', 'Beobachter, Sichtbereich'], ['sichtlinie', 'Sichtlinie prüfen'], ['messen', 'Entfernung messen'], ['profil', 'Höhenprofil']]],
  ['Ansicht', [['*raster', 'Planquadrate, Nordpfeil'], ['*hoehenlinien', 'Höhenlinien'], ['*karte', 'Kartenbild'], ['*ueb', 'Überhöhung'], ['*zstil', 'Zeichen'], ['*sperre', 'Zoomen beim Zeichnen sperren']]]
];
var SBX_HILFE = {
  huegel: 'Gedrückt halten und wischen: Sand aufschütten.',
  senke: 'Gedrückt halten und wischen: Sand abtragen.',
  glaetten: 'Über Kanten wischen, um sie weich zu machen.',
  ebnen: 'Beim ersten Antippen wird die Höhe gemerkt, Wischen ebnet auf diese Höhe ein.',
  wald: 'Über den Sand wischen, um Wald zu setzen.', wasser: 'Über den Sand wischen, um Wasser zu setzen.', ort: 'Über den Sand wischen, um Häuser zu setzen.',
  radieren: 'Über Wald, Wasser oder Ortschaft wischen, um sie zu entfernen.',
  strasse: 'Mit dem Finger die Straße ziehen.', bahn: 'Mit dem Finger die Bahnlinie ziehen.', weg: 'Mit dem Finger den Weg ziehen.', fluss: 'Mit dem Finger den Bach ziehen.',
  text: 'Auf den Sand tippen und den Text eingeben, etwa „Kahler Berg“. Das Kärtchen steht auf einer Nadel.',
  pfeil_eigen: 'Die Bewegung mit dem Finger ziehen, die Spitze kommt ans Ende.', pfeil_feind: 'Die Bewegung mit dem Finger ziehen, die Spitze kommt ans Ende.',
  trenn: 'Die Trennungslinie mit dem Finger ziehen.', sicherung: 'Die Sicherungslinie mit dem Finger ziehen.', sperre: 'Die Sperre mit dem Finger ziehen.',
  raum_eigen: 'Den Raum mit dem Finger umfahren, er schließt sich von selbst.', raum_feind: 'Den Raum mit dem Finger umfahren, er schließt sich von selbst.', ziel: 'Das Ziel mit dem Finger umfahren, es schließt sich von selbst.',
  zeichen: 'Zeichen wählen, dann auf den Sand tippen.',
  bewegen: 'Zeichen, Kärtchen, Beobachter oder Linie antippen und ziehen. Gewählte Zeichen bekommen unten einen Namen.',
  entfernen: 'Ein Zeichen, Kärtchen, eine Linie oder einen Beobachter antippen, um es zu entfernen.',
  beob: 'Bis zu vier Beobachter setzen. Rot getönt ist, was keiner sieht (Ziel stehend, 2 m); Wald und Häuser verdecken die Sicht.',
  sichtlinie: 'Erst den Beobachter, dann das Ziel antippen. Grün: Sicht frei, Rot: verdeckt.',
  messen: 'Punkte nacheinander antippen. Angezeigt werden Strecke und Höhenunterschied.',
  profil: 'Punkte nacheinander antippen. Unten erscheint das Höhenprofil entlang der Linie, Wald und Häuser sind markiert.',
  linie_feind: 'Die Linie mit dem Finger ziehen.',
  lagekarte: 'Zeichen, Pfeile, Grenzen, Sperren und Räume einer Lage aus der Lagekarte in die aktuelle Phase übernehmen.'
};
var SBX_FORMEN = { huegel: 1, senke: 1, glaetten: 1, ebnen: 1 };
var SBX_PINSEL = { klein: 3, mittel: 6, gross: 11 };

/* ===== Speicher ===== */
function sbxLaden() {
  try {
    var d = JSON.parse(localStorage.getItem(SBX_KEY) || 'null');
    if (d && Array.isArray(d.liste)) { d.liste.forEach(sbxNormalisieren); return d; }
  } catch (e) { /* neu anlegen */ }
  return { liste: [] };
}
// Ältere Einträge und eingelesene Dateien auf den aktuellen Aufbau bringen
function sbxNormalisieren(s) {
  s.art = SBX_ARTEN[s.art] ? s.art : 'frei';
  s.km = [1, 2, 4].indexOf(s.km) >= 0 ? s.km : 1;
  s.basis = isFinite(s.basis) ? +s.basis : 0;
  s.ueb = [1, 2, 3].indexOf(s.ueb) >= 0 ? s.ueb : 2;
  var alle = Array.isArray(s.linien) ? s.linien.filter(function (l) { return l && SBX_LINIE[l.art] && Array.isArray(l.pts); }) : [];
  if (!Array.isArray(s.phasen) || !s.phasen.length) {
    s.phasen = [{ name: 'Phase 1', zeichen: Array.isArray(s.zeichen) ? s.zeichen : [], linien: alle.filter(function (l) { return SBX_LINIE[l.art].lage; }) }];
  }
  s.phasen.forEach(function (p, i) {
    p.name = typeof p.name === 'string' && p.name ? p.name.slice(0, 40) : 'Phase ' + (i + 1);
    p.zeichen = Array.isArray(p.zeichen) ? p.zeichen.filter(function (z) { return z && /^\d{20}$/.test(z.sidc) && isFinite(z.x) && isFinite(z.z); }) : [];
    p.linien = Array.isArray(p.linien) ? p.linien.filter(function (l) { return l && SBX_LINIE[l.art] && Array.isArray(l.pts) && l.pts.length > 1; }) : [];
  });
  s.linien = alle.filter(function (l) { return !SBX_LINIE[l.art].lage; });
  delete s.zeichen;
  s.gebaeude = Array.isArray(s.gebaeude) ? s.gebaeude.filter(function (g) { return Array.isArray(g) && g.length === 5 && g.every(isFinite); }) : [];
  s.texte = Array.isArray(s.texte) ? s.texte.filter(function (t) { return t && typeof t.text === 'string' && isFinite(t.x) && isFinite(t.z); }) : [];
  s.beob = Array.isArray(s.beob) ? s.beob : (s.beob && isFinite(s.beob.x) ? [s.beob] : []);
  s.beob = s.beob.filter(function (b) { return b && isFinite(b.x) && isFinite(b.z); }).slice(0, 4);
  s.phase = Math.max(0, Math.min(s.phasen.length - 1, s.phase | 0));
  s.raster = s.raster !== false; s.hoehenlinien = !!s.hoehenlinien; s.karte = s.art === 'echt' && s.karte !== false;
  s.name = typeof s.name === 'string' && s.name ? s.name.slice(0, 40) : 'Sandkasten';
  return s;
}
var SBX = sbxLaden();
function sbxSpeichern() {
  try { localStorage.setItem(SBX_KEY, JSON.stringify(SBX)); return true; } catch (e) { return false; }
}
function sbxB64(arr) {
  var b = new Uint8Array(arr.buffer, arr.byteOffset, arr.byteLength), s = '';
  for (var i = 0; i < b.length; i += 8192) s += String.fromCharCode.apply(null, b.subarray(i, i + 8192));
  return btoa(s);
}
function sbxAusB64(s, Typ, n) {
  var out = new Typ(n);
  if (!s) return out;
  try {
    var bin = atob(s), b = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) b[i] = bin.charCodeAt(i);
    out.set(new Typ(b.buffer, 0, Math.min(n, Math.floor(b.length / Typ.BYTES_PER_ELEMENT))));
  } catch (e) { /* leer lassen */ }
  return out;
}
function sbxHoehenAlsDm(h) { var a = new Int16Array(h.length); for (var i = 0; i < h.length; i++) a[i] = Math.max(-32768, Math.min(32767, Math.round(h[i] * 10))); return a; }
function sbxId(p) { return p + Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36); }

/* ===== Gelände-Daten des offenen Sandkastens ===== */
var sbxAkt = null, sbxH = null, sbxF = null, sbxSicht = null;
function sbxIdx(i, j) { return j * SBX_P + i; }
function sbxPh() { return sbxAkt.phasen[sbxAkt.phase]; }
function sbxMeterJe() { return (sbxAkt ? sbxAkt.km : 1) * 10; }           // Meter je Szene-Einheit
function sbxY(m) { return (m - sbxAkt.basis) / sbxMeterJe() * sbxAkt.ueb; }
function sbxHoehe(x, z) {
  var gx = Math.max(0, Math.min(SBX_N - 1e-6, x / SBX_W * SBX_N)), gz = Math.max(0, Math.min(SBX_N - 1e-6, z / SBX_W * SBX_N));
  var i = Math.floor(gx), j = Math.floor(gz), fx = gx - i, fz = gz - j;
  var a = sbxH[sbxIdx(i, j)], b = sbxH[sbxIdx(i + 1, j)], c = sbxH[sbxIdx(i, j + 1)], d = sbxH[sbxIdx(i + 1, j + 1)];
  return (a * (1 - fx) + b * fx) * (1 - fz) + (c * (1 - fx) + d * fx) * fz;
}
function sbxZufall(i, j, k) { var s = Math.sin(i * 127.1 + j * 311.7 + (k || 0) * 74.7) * 43758.5453; return s - Math.floor(s); }
function sbxMeter(e) { var m = e * sbxMeterJe(); return m < 1000 ? Math.round(m / 5) * 5 + ' m' : (Math.round(m / 10) / 100).toLocaleString('de-DE') + ' km'; }
// Hülle für Sicht: Gelände plus Wald (15 m) und Häuser (8 m)
// Bewuchs und Häuser innerhalb von 1,5 Kästchen um Beobachter und Ziel zählen nicht (Standort am Waldrand oder in einer Lichtung)
function sbxHuelle(gx, gz, nahA, nahB) {
  var f = nahA < 1.5 || nahB < 1.5 ? 0 : sbxF[sbxIdx(Math.round(gx), Math.round(gz))];
  return sbxHoehe(gx * SBX_W / SBX_N, gz * SBX_W / SBX_N) + (f === 1 ? 15 : f === 3 ? 8 : 0);
}
// Sichtverbindung von a nach b (Szene-Koordinaten), Augen- und Zielhöhe 2 m; liefert den ersten verdeckten Anteil oder 1
function sbxSichtFrei(ax, az, bx, bz) {
  var ox = ax / SBX_W * SBX_N, oz = az / SBX_W * SBX_N, dx = bx / SBX_W * SBX_N - ox, dz = bz / SBX_W * SBX_N - oz, d = Math.hypot(dx, dz);
  var auge = sbxHoehe(ax, az) + 2, ziel = sbxHoehe(bx, bz) + 2, n = Math.ceil(d * 2);
  for (var s = 1; s < n - 1; s++) {
    var t = s / n;
    if (sbxHuelle(ox + dx * t, oz + dz * t, d * t, d * (1 - t)) > auge + (ziel - auge) * t) return t;
  }
  return 1;
}

/* ===== three.js Szene ===== */
var sbxT = null;
var sbxKam = { theta: 0.6, phi: 0.95, r: 125, ziel: null };
var sbxNeuZeichnen = true;
function ladeThree() { return window.THREE ? Promise.resolve() : ladeSkript('vendor/three.min.js'); }

// Teile zu einer Geometrie mit Farben je Teil verbinden (für InstancedMesh mit einer Materialfarbe)
function sbxVerbinden(T, teile) {
  var pos = [], nor = [], col = [];
  teile.forEach(function (t) {
    var g = t[0].index ? t[0].toNonIndexed() : t[0]; g.computeVertexNormals();
    var c = new T.Color(t[1]), p = g.attributes.position, n = g.attributes.normal;
    for (var i = 0; i < p.count; i++) { pos.push(p.getX(i), p.getY(i), p.getZ(i)); nor.push(n.getX(i), n.getY(i), n.getZ(i)); col.push(c.r, c.g, c.b); }
  });
  var g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
  return g;
}
function sbxNadelbaum(T) {
  var stamm = new T.CylinderGeometry(0.09, 0.12, 0.6, 6); stamm.translate(0, 0.3, 0);
  var k1 = new T.ConeGeometry(0.62, 1.1, 7); k1.translate(0, 0.95, 0);
  var k2 = new T.ConeGeometry(0.48, 0.95, 7); k2.translate(0, 1.45, 0);
  var k3 = new T.ConeGeometry(0.32, 0.75, 7); k3.translate(0, 1.9, 0);
  return sbxVerbinden(T, [[stamm, 0x6B4A2E], [k1, 0x2F5A32], [k2, 0x34633A], [k3, 0x3A6C40]]);
}
function sbxLaubbaum(T) {
  var stamm = new T.CylinderGeometry(0.08, 0.12, 0.8, 6); stamm.translate(0, 0.4, 0);
  var krone = new T.IcosahedronGeometry(0.62, 1); krone.scale(1, 0.9, 1); krone.translate(0, 1.3, 0);
  var k2 = new T.IcosahedronGeometry(0.42, 1); k2.translate(0.32, 1.05, 0.18);
  var k3 = new T.IcosahedronGeometry(0.4, 1); k3.translate(-0.3, 1.1, -0.15);
  return sbxVerbinden(T, [[stamm, 0x6B4A2E], [krone, 0x5E8A3C], [k2, 0x56803A], [k3, 0x638F42]]);
}
function sbxHauskoerper(T) { var g = new T.BoxGeometry(1.4, 0.74, 0.9); g.translate(0, 0.37, 0); return g; }
// Satteldach als Prisma, First entlang der Längsseite, mit kleinem Überstand
function sbxSatteldach(T) {
  var b = 0.55, l = 0.8, h = 0.55, y = 0.72;
  var v = [
    -l, y, -b, l, y, -b, l, y + h, 0,  -l, y, -b, l, y + h, 0, -l, y + h, 0,
    -l, y, b, -l, y + h, 0, l, y + h, 0,  -l, y, b, l, y + h, 0, l, y, b,
    -l, y, -b, -l, y + h, 0, -l, y, b,
    l, y, -b, l, y, b, l, y + h, 0
  ];
  var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.computeVertexNormals();
  return g;
}

function sbxSzeneBauen() {
  var T = window.THREE, buehne = $('sbx-buehne');
  var r = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap;
  buehne.appendChild(r.domElement);
  var scene = new T.Scene();
  scene.background = new T.Color(0xDCD8CD);
  var cam = new T.PerspectiveCamera(40, 1, 0.5, 2000);
  scene.add(new T.HemisphereLight(0xFFFFFF, 0x8A7F6A, 0.65));
  var sonne = new T.DirectionalLight(0xFFF4E0, 0.85);
  sonne.position.set(-60, 120, -30); sonne.target.position.set(SBX_W / 2, 0, SBX_W / 2);
  sonne.castShadow = true; sonne.shadow.mapSize.set(2048, 2048);
  var sc = sonne.shadow.camera; sc.left = -80; sc.right = 80; sc.top = 80; sc.bottom = -80; sc.near = 10; sc.far = 400;
  sonne.shadow.bias = -0.0008; sonne.shadow.normalBias = 0.04;
  scene.add(sonne); scene.add(sonne.target);

  var geo = new T.PlaneGeometry(SBX_W, SBX_W, SBX_N, SBX_N);
  geo.rotateX(-Math.PI / 2); geo.translate(SBX_W / 2, 0, SBX_W / 2);
  geo.setAttribute('color', new T.BufferAttribute(new Float32Array(SBX_P * SBX_P * 3), 3));
  var gelaende = new T.Mesh(geo, new T.MeshLambertMaterial({ vertexColors: true }));
  gelaende.receiveShadow = true; gelaende.castShadow = true;
  scene.add(gelaende);

  // Holzkasten auf dem Tisch
  var holz = new T.MeshLambertMaterial({ color: 0x8B5E34 });
  var dick = 2.4, hoch = 9, unten = -7;
  [[SBX_W / 2, -dick / 2, SBX_W + 2 * dick, dick], [SBX_W / 2, SBX_W + dick / 2, SBX_W + 2 * dick, dick], [-dick / 2, SBX_W / 2, dick, SBX_W], [SBX_W + dick / 2, SBX_W / 2, dick, SBX_W]].forEach(function (b) {
    var m = new T.Mesh(new T.BoxGeometry(b[2], hoch, b[3]), holz);
    m.position.set(b[0], unten + hoch / 2, b[1]); m.castShadow = true; m.receiveShadow = true; scene.add(m);
  });
  var boden = new T.Mesh(new T.BoxGeometry(SBX_W, 1, SBX_W), new T.MeshLambertMaterial({ color: 0xC9B48C }));
  boden.position.set(SBX_W / 2, unten - 0.5, SBX_W / 2); scene.add(boden);
  var tisch = new T.Mesh(new T.PlaneGeometry(1200, 1200), new T.MeshLambertMaterial({ color: 0xB9B3A4 }));
  tisch.rotation.x = -Math.PI / 2; tisch.position.set(SBX_W / 2, unten - 1, SBX_W / 2); tisch.receiveShadow = true; scene.add(tisch);

  // Modellbäume (Nadel- und Laubbaum mit Stamm) und Häuser mit Satteldach; Farben je Stück leicht verschieden
  var max = SBX_P * SBX_P;
  var mitFarben = function () { return new T.MeshLambertMaterial({ vertexColors: true, flatShading: true }); };
  var nadel = new T.InstancedMesh(sbxNadelbaum(T), mitFarben(), max);
  var laub = new T.InstancedMesh(sbxLaubbaum(T), mitFarben(), max);
  var haeuser = new T.InstancedMesh(sbxHauskoerper(T), new T.MeshLambertMaterial({ color: 0xFFFFFF }), max + 4000);
  var daecher = new T.InstancedMesh(sbxSatteldach(T), new T.MeshLambertMaterial({ color: 0xFFFFFF, flatShading: true, side: T.DoubleSide }), max + 4000);
  [nadel, laub, haeuser, daecher].forEach(function (m) { m.setColorAt(0, new T.Color(0xFFFFFF)); m.castShadow = true; m.receiveShadow = true; m.count = 0; scene.add(m); });

  var gruppe = function () { var g = new T.Group(); scene.add(g); return g; };
  sbxT = { T: T, renderer: r, scene: scene, cam: cam, gelaende: gelaende, nadel: nadel, laub: laub, haeuser: haeuser, daecher: daecher, unten: unten,
    linien: gruppe(), zeichen: gruppe(), texte: gruppe(), beob: gruppe(), raster: gruppe(), hoehen: gruppe(), hilfe: gruppe(), auswahl: gruppe(),
    ray: new T.Raycaster(), tex: {} };
  sbxRahmenBauen();
  sbxGroesse();
  window.addEventListener('resize', sbxGroesse);
  sbxEingabe(r.domElement);
  (function schleife() {
    requestAnimationFrame(schleife);
    if ($('sbx-voll').hidden) return;
    sbxPinselSchritt();
    sbxVorSchritt();
    if (sbxNeuZeichnen) { sbxNeuZeichnen = false; sbxKameraSetzen(); r.render(scene, cam); }
  })();
}
// Planquadrat-Beschriftung am Rahmen und Nordpfeil auf dem Tisch (bleiben, nur ein- und ausgeblendet)
function sbxRahmenBauen() {
  var T = sbxT.T, g = new T.Group(), y = sbxT.unten + 9.05;
  for (var i = 0; i < 10; i++) {
    var a = sbxFlachText('ABCDEFGHIJ'.charAt(i), 3.2); a.position.set((i + 0.5) * SBX_W / 10, y, -1.2); g.add(a);
    var b = sbxFlachText(String(i + 1), 3.2); b.position.set(-1.2, y, (i + 0.5) * SBX_W / 10); g.add(b);
  }
  // Nordpfeil: flach auf dem Tisch vor der Nordseite, Spitze zeigt nach Norden (−z)
  var c = document.createElement('canvas'); c.width = 128; c.height = 192;
  var k = c.getContext('2d'); k.fillStyle = '#1A221C';
  k.beginPath(); k.moveTo(64, 6); k.lineTo(112, 112); k.lineTo(64, 88); k.lineTo(16, 112); k.closePath(); k.fill();
  k.font = 'bold 64px Carlito, Calibri, Arial, sans-serif'; k.textAlign = 'center'; k.fillText('N', 64, 180);
  var tex = new T.CanvasTexture(c);
  var pf = new T.Mesh(new T.PlaneGeometry(8, 12), new T.MeshBasicMaterial({ map: tex, transparent: true }));
  pf.rotation.x = -Math.PI / 2; pf.position.set(SBX_W + 10, sbxT.unten - 0.95, -2); g.add(pf);
  sbxT.rahmen = g; sbxT.scene.add(g);
}
function sbxFlachText(t, gr) {
  var T = sbxT.T, c = document.createElement('canvas'); c.width = 64; c.height = 64;
  var k = c.getContext('2d'); k.fillStyle = '#FFF4DC'; k.font = 'bold 46px Carlito, Calibri, Arial, sans-serif'; k.textAlign = 'center'; k.textBaseline = 'middle'; k.fillText(t, 32, 34);
  var m = new T.Mesh(new T.PlaneGeometry(gr, gr), new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: true }));
  m.rotation.x = -Math.PI / 2;
  return m;
}
function sbxGroesse() {
  if (!sbxT) return;
  var b = $('sbx-buehne'), w = b.clientWidth || window.innerWidth, h = b.clientHeight || window.innerHeight;
  sbxT.renderer.setSize(w, h, false);
  sbxT.renderer.domElement.style.width = '100%'; sbxT.renderer.domElement.style.height = '100%';
  sbxT.cam.aspect = w / h; sbxT.cam.updateProjectionMatrix();
  sbxNeuZeichnen = true;
}
function sbxKameraSetzen() {
  var k = sbxKam, z = k.ziel || { x: SBX_W / 2, y: 0, z: SBX_W / 2 };
  k.phi = Math.max(0.03, Math.min(1.45, k.phi)); k.r = Math.max(14, Math.min(260, k.r));
  var c = sbxT.cam;
  c.position.set(z.x + k.r * Math.sin(k.phi) * Math.sin(k.theta), z.y + k.r * Math.cos(k.phi), z.z + k.r * Math.sin(k.phi) * Math.cos(k.theta));
  c.lookAt(z.x, z.y, z.z);
}
function sbxAnsichtZuruecksetzen(vonOben) {
  sbxKam = { theta: vonOben ? 0 : 0.6, phi: vonOben ? 0.03 : 0.95, r: vonOben ? 150 : 125, ziel: { x: SBX_W / 2, y: 0, z: SBX_W / 2 } };
  sbxNeuZeichnen = true;
}

/* ===== Gelände zeichnen ===== */
var SBX_FARBE = { sand: [0.86, 0.75, 0.56], wald: [0.42, 0.55, 0.30], wasser: [0.28, 0.52, 0.78], ort: [0.66, 0.70, 0.50], sicht: [0.86, 0.22, 0.18], karte: [1, 1, 1] };
function sbxGelaendeAktualisieren() {
  var g = sbxT.gelaende.geometry, pos = g.attributes.position, col = g.attributes.color, karte = !!sbxT.gelaende.material.map;
  for (var j = 0; j < SBX_P; j++) for (var i = 0; i < SBX_P; i++) {
    var k = sbxIdx(i, j), h = sbxH[k];
    pos.setY(k, sbxY(h));
    var f = sbxF[k], c = f === 1 ? SBX_FARBE.wald : f === 2 ? SBX_FARBE.wasser : f === 3 ? SBX_FARBE.ort : karte ? SBX_FARBE.karte : SBX_FARBE.sand;
    var korn = karte ? 0 : (sbxZufall(i, j) - 0.5) * 0.07, hell = karte ? 0 : Math.max(-0.05, Math.min(0.06, (h - sbxAkt.basis) / 1500));
    var r = c[0] + korn + hell, gg = c[1] + korn + hell, b = c[2] + korn * 0.8 + hell;
    if (sbxSicht && sbxSicht[k]) { r = r * 0.5 + SBX_FARBE.sicht[0] * 0.5; gg = gg * 0.5 + SBX_FARBE.sicht[1] * 0.5; b = b * 0.5 + SBX_FARBE.sicht[2] * 0.5; }
    col.setXYZ(k, r, gg, b);
  }
  pos.needsUpdate = true; col.needsUpdate = true;
  g.computeVertexNormals(); g.computeBoundingSphere(); g.computeBoundingBox();
  sbxNeuZeichnen = true;
}
var SBX_DACH = [0xA9442C, 0x8E3B27, 0x6E4A3A, 0x4A4D52, 0xB5523A];
function sbxBewuchsAktualisieren() {
  var T = sbxT.T, m = new T.Matrix4(), q = new T.Quaternion(), s = new T.Vector3(), p = new T.Vector3(), achse = new T.Vector3(0, 1, 0), farbe = new T.Color();
  var nn = 0, nl = 0, nh = 0, zelle = SBX_W / SBX_N, belegt = new Uint8Array(SBX_P * SBX_P), hoeheJe = 1 / Math.sqrt(sbxAkt.km);
  // Aus der Karte übernommene Gebäude an ihrer echten Stelle, mit Länge, Breite und Ausrichtung
  sbxAkt.gebaeude.forEach(function (g, n) {
    var gi = Math.round(g[0] / zelle), gj = Math.round(g[1] / zelle);
    for (var a = -1; a <= 1; a++) for (var b = -1; b <= 1; b++) { var ii = gi + a, jj = gj + b; if (ii >= 0 && jj >= 0 && ii <= SBX_N && jj <= SBX_N) belegt[sbxIdx(ii, jj)] = 1; }
    var hy = Math.min(sbxY(sbxHoehe(g[0] - g[2] / 2, g[1])), sbxY(sbxHoehe(g[0] + g[2] / 2, g[1])), sbxY(sbxHoehe(g[0], g[1]))) - 0.05;
    var hoch = Math.max(0.35, Math.min(1.3, (g[2] + g[3]) / 2.6)) * hoeheJe;
    p.set(g[0], hy, g[1]); s.set(g[2] / 1.4, hoch, g[3] / 0.9); q.setFromAxisAngle(achse, -g[4]);
    m.compose(p, q, s); sbxT.haeuser.setMatrixAt(nh, m); sbxT.daecher.setMatrixAt(nh, m);
    var w = 0.93 + sbxZufall(n, 1, 19) * 0.07; sbxT.haeuser.setColorAt(nh, farbe.setRGB(w, w * 0.97, w * 0.9));
    sbxT.daecher.setColorAt(nh, farbe.setHex(SBX_DACH[Math.floor(sbxZufall(n, 2, 20) * SBX_DACH.length)]));
    nh++;
  });
  for (var j = 0; j < SBX_P; j++) for (var i = 0; i < SBX_P; i++) {
    var f = sbxF[sbxIdx(i, j)];
    if (f === 1) {
      // ein Baum je Kästchen, leicht versetzt; Nadel- und Laubbaum in Gruppen gemischt
      var x = (i + (sbxZufall(i, j, 1) - 0.5) * 0.8) * zelle, z = (j + (sbxZufall(j, i, 2) - 0.5) * 0.8) * zelle;
      var gr = (0.75 + sbxZufall(i, j, 3) * 0.55) * hoeheJe, istNadel = sbxZufall(i >> 2, j >> 2, 4) * 0.7 + sbxZufall(i, j, 5) * 0.3 > 0.45;
      p.set(x, sbxY(sbxHoehe(x, z)) - 0.05, z); s.set(gr, gr * (0.9 + sbxZufall(i, j, 6) * 0.3), gr); q.setFromAxisAngle(achse, sbxZufall(i, j, 7) * 6.28);
      m.compose(p, q, s);
      var t = 0.85 + sbxZufall(i, j, 8) * 0.3; farbe.setRGB(t, t, t * (0.9 + sbxZufall(i, j, 9) * 0.15));
      if (istNadel) { sbxT.nadel.setMatrixAt(nn, m); sbxT.nadel.setColorAt(nn++, farbe); } else { sbxT.laub.setMatrixAt(nl, m); sbxT.laub.setColorAt(nl++, farbe); }
    } else if (f === 3 && i % 3 === 0 && j % 3 === 0 && !belegt[sbxIdx(i, j)] && sbxZufall(i, j, 10) > 0.12 && nh < SBX_P * SBX_P) {
      // Häuser locker im Raster von etwa 30 m, mit Gärten dazwischen
      var hx = (i + 0.5 + (sbxZufall(i, j, 11) - 0.5) * 1.2) * zelle, hz = (j + 0.5 + (sbxZufall(j, i, 12) - 0.5) * 1.2) * zelle;
      var hy = Math.min(sbxY(sbxHoehe(hx - 0.7, hz)), sbxY(sbxHoehe(hx + 0.7, hz)), sbxY(sbxHoehe(hx, hz - 0.5)), sbxY(sbxHoehe(hx, hz + 0.5))) - 0.05;
      var gross = sbxZufall(i, j, 13) > 0.85 ? 1.5 : 0.85 + sbxZufall(i, j, 14) * 0.35;
      p.set(hx, hy, hz); s.set(gross, 0.9 + sbxZufall(i, j, 15) * 0.35, gross * (0.9 + sbxZufall(i, j, 16) * 0.2));
      q.setFromAxisAngle(achse, (sbxZufall(i, j, 17) > 0.5 ? Math.PI / 2 : 0) + (sbxZufall(i, j, 18) - 0.5) * 0.25);
      m.compose(p, q, s); sbxT.haeuser.setMatrixAt(nh, m); sbxT.daecher.setMatrixAt(nh, m);
      var w = 0.93 + sbxZufall(i, j, 19) * 0.07; sbxT.haeuser.setColorAt(nh, farbe.setRGB(w, w * 0.97, w * 0.9));
      sbxT.daecher.setColorAt(nh, farbe.setHex(SBX_DACH[Math.floor(sbxZufall(i, j, 20) * SBX_DACH.length)]));
      nh++;
    }
  }
  sbxT.nadel.count = nn; sbxT.laub.count = nl; sbxT.haeuser.count = nh; sbxT.daecher.count = nh;
  [sbxT.nadel, sbxT.laub, sbxT.haeuser, sbxT.daecher].forEach(function (x) { x.instanceMatrix.needsUpdate = true; if (x.instanceColor) x.instanceColor.needsUpdate = true; });
  sbxNeuZeichnen = true;
}
function sbxLeeren(g) {
  while (g.children.length) {
    var c = g.children.pop();
    c.traverse(function (o) { if (o.geometry) o.geometry.dispose(); if (o.material && !o.material.userData.bleibt) { if (o.material.map && !o.material.map.userData.bleibt) o.material.map.dispose(); o.material.dispose(); } });
  }
}
// Polylinie verdichten (Schritt in Szene-Einheiten)
function sbxDicht(pts, schritt) {
  var out = [];
  for (var i = 0; i < pts.length - 1; i++) {
    var a = pts[i], b = pts[i + 1], d = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(d / schritt));
    for (var k = 0; k < n; k++) out.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]);
  }
  out.push(pts[pts.length - 1]);
  return out;
}
// Linie als Band auf dem Gelände: gestrichelt, gezackt (Sperre), geschlossen (Raum) oder mit Pfeilspitze
function sbxBand(l) {
  var T = sbxT.T, art = SBX_LINIE[l.art], pts = l.pts.slice(), i;
  if (pts.length < 2) return null;
  if (art.zu) pts.push(pts[0]);
  if (art.zack) {
    var d1 = sbxDicht(pts, 1.1), z = [];
    for (i = 0; i < d1.length; i++) {
      var p0 = d1[Math.max(0, i - 1)], p1 = d1[Math.min(d1.length - 1, i + 1)], tx = p1[0] - p0[0], tz = p1[1] - p0[1], tl = Math.hypot(tx, tz) || 1, o = (i % 2 ? 1 : -1) * 0.7;
      z.push(i === 0 || i === d1.length - 1 ? d1[i] : [d1[i][0] - tz / tl * o, d1[i][1] + tx / tl * o]);
    }
    pts = z;
  }
  pts = sbxDicht(pts, 0.5);
  var spitze = art.pfeil ? 2.6 : 0, laenge = 0;
  for (i = 1; i < pts.length; i++) laenge += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  if (spitze) { var rest = spitze; while (pts.length > 2 && rest > 0) { var e = pts[pts.length - 1], v = pts[pts.length - 2], dd = Math.hypot(e[0] - v[0], e[1] - v[1]); if (dd > rest) { pts[pts.length - 1] = [e[0] + (v[0] - e[0]) * rest / dd, e[1] + (v[1] - e[1]) * rest / dd]; rest = 0; } else { pts.pop(); rest -= dd; } } }
  var pos = [], idx = [], w = art.breite / 2, heb = art.lage ? 0.35 : 0.14, lauf = 0;
  for (i = 0; i < pts.length; i++) {
    var q0 = pts[Math.max(0, i - 1)], q1 = pts[Math.min(pts.length - 1, i + 1)], qx = q1[0] - q0[0], qz = q1[1] - q0[1], ql = Math.hypot(qx, qz) || 1;
    var nx = -qz / ql * w, nz = qx / ql * w, x = pts[i][0], zz = pts[i][1];
    pos.push(x + nx, sbxY(sbxHoehe(x + nx, zz + nz)) + heb, zz + nz, x - nx, sbxY(sbxHoehe(x - nx, zz - nz)) + heb, zz - nz);
    if (i > 0) {
      var seg = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]), mitte = lauf + seg / 2; lauf += seg;
      if (art.strich && mitte % (art.strich[0] + art.strich[1]) > art.strich[0]) continue;
      var o2 = (i - 1) * 2; idx.push(o2, o2 + 1, o2 + 2, o2 + 1, o2 + 3, o2 + 2);
    }
  }
  if (spitze && laenge > 1) {
    var ende = l.pts[l.pts.length - 1], letzter = pts[pts.length - 1], rx = ende[0] - letzter[0], rz = ende[1] - letzter[1], rl = Math.hypot(rx, rz) || 1;
    var bx = -rz / rl * art.breite * 1.5, bz = rx / rl * art.breite * 1.5, s0 = pos.length / 3;
    pos.push(letzter[0] + bx, sbxY(sbxHoehe(letzter[0] + bx, letzter[1] + bz)) + heb, letzter[1] + bz,
      letzter[0] - bx, sbxY(sbxHoehe(letzter[0] - bx, letzter[1] - bz)) + heb, letzter[1] - bz,
      ende[0], sbxY(sbxHoehe(ende[0], ende[1])) + heb, ende[1]);
    idx.push(s0, s0 + 1, s0 + 2);
  }
  var g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  var mesh = new T.Mesh(g, new T.MeshLambertMaterial({ color: art.farbe, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 }));
  mesh.receiveShadow = true; mesh.userData.id = l.id;
  return mesh;
}
function sbxLinienAktualisieren() {
  var g = sbxT.linien; sbxLeeren(g);
  sbxAkt.linien.concat(sbxPh().linien).forEach(function (l) { var m = sbxBand(l); if (m) g.add(m); });
  sbxNeuZeichnen = true;
}
// Eigene Waffen und Gerät (Symbolsatz 15) stehen wie in der Stellungsskizze im hellblauen Sechseck
function sbxSechseck(sidc) { return sidc.substr(4, 2) === '15' && sidc.charAt(3) === '3'; }
function sbxSymbol(z, gr) {
  var o = Object.assign({ standard: 'APP6' }, z.opt || {});
  if (sbxSechseck(z.sidc)) { o.frame = false; o.fill = false; o.monoColor = '#000000'; }
  return msSymbolAus({ sidc: z.sidc, opt: o }, gr);
}
function sbxZeichenSvg(z, gr) {
  if (!window.ms) return '';
  var sym = sbxSymbol(z, gr);
  if (!sbxSechseck(z.sidc)) return sym.asSVG();
  var sz = sym.getSize(), r = Math.max(sz.width, sz.height) * 0.62, w = r * 1.8, h = r * 2.1;
  return '<svg xmlns="http://www.w3.org/2000/svg" width="' + w.toFixed(1) + '" height="' + h.toFixed(1) + '" viewBox="' + (-w / 2) + ' ' + (-h / 2) + ' ' + w + ' ' + h + '">' +
    '<path d="M0,' + (-r) + ' L' + (r * 0.866) + ',' + (-r / 2) + ' L' + (r * 0.866) + ',' + (r / 2) + ' L0,' + r + ' L' + (-r * 0.866) + ',' + (r / 2) + ' L' + (-r * 0.866) + ',' + (-r / 2) + ' Z" fill="#80E0FF" stroke="#000" stroke-width="' + (r * 0.07) + '"/>' +
    '<g transform="translate(' + (-sz.width / 2) + ',' + (-sz.height / 2) + ')">' + sym.asSVG() + '</g></svg>';
}
function sbxSymbolLeinwand(z) {
  var sym = sbxSymbol(z, 90), sc = sym.asCanvas(2);
  if (!sbxSechseck(z.sidc)) return sc;
  var r = Math.max(sc.width, sc.height) * 0.62, c = document.createElement('canvas'); c.width = Math.ceil(r * 1.85); c.height = Math.ceil(r * 2.1);
  var k = c.getContext('2d'), mx = c.width / 2, my = c.height / 2;
  k.beginPath(); [[0, -r], [r * 0.866, -r / 2], [r * 0.866, r / 2], [0, r], [-r * 0.866, r / 2], [-r * 0.866, -r / 2]].forEach(function (q, i) { k[i ? 'lineTo' : 'moveTo'](mx + q[0], my + q[1]); });
  k.closePath(); k.fillStyle = '#80E0FF'; k.fill(); k.lineWidth = r * 0.07; k.strokeStyle = '#000'; k.stroke();
  k.drawImage(sc, mx - sc.width / 2, my - sc.height / 2);
  return c;
}
// Textur eines Zeichens, optional mit Namen darunter
function sbxZeichenTextur(z) {
  var key = z.sidc + JSON.stringify(z.opt || {}) + '|' + (z.name || '');
  if (sbxT.tex[key]) return sbxT.tex[key];
  var sc = sbxSymbolLeinwand(z), can = sc;
  if (z.name) {
    can = document.createElement('canvas');
    var k = can.getContext('2d'), fh = 44;
    k.font = 'bold ' + fh + 'px Carlito, Calibri, Arial, sans-serif';
    var tw = k.measureText(z.name).width + 24;
    can.width = Math.max(sc.width, tw); can.height = sc.height + fh + 16;
    k.drawImage(sc, (can.width - sc.width) / 2, 0);
    k.fillStyle = 'rgba(255,255,255,.92)'; k.fillRect((can.width - tw) / 2, sc.height + 2, tw, fh + 12);
    k.fillStyle = '#111'; k.font = 'bold ' + fh + 'px Carlito, Calibri, Arial, sans-serif'; k.textAlign = 'center'; k.textBaseline = 'middle';
    k.fillText(z.name, can.width / 2, sc.height + 8 + fh / 2);
  }
  var tex = new sbxT.T.CanvasTexture(can); tex.anisotropy = 4; tex.userData.bleibt = true;
  if ('colorSpace' in tex) tex.colorSpace = sbxT.T.SRGBColorSpace; else tex.encoding = sbxT.T.sRGBEncoding;
  sbxT.tex[key] = { tex: tex, seite: can.width / can.height, breite: (z.name ? can.width / sc.width : 1) * (sbxSechseck(z.sidc) ? 0.72 : 1) };
  return sbxT.tex[key];
}
function sbxKaertchenTextur(text) {
  var key = 'txt|' + text;
  if (sbxT.tex[key]) return sbxT.tex[key];
  var c = document.createElement('canvas'), k = c.getContext('2d'), fh = 48;
  k.font = 'bold ' + fh + 'px Carlito, Calibri, Arial, sans-serif';
  c.width = Math.ceil(k.measureText(text).width) + 36; c.height = fh + 28;
  k.fillStyle = '#FFFDF6'; k.strokeStyle = '#1A221C'; k.lineWidth = 4;
  k.fillRect(2, 2, c.width - 4, c.height - 4); k.strokeRect(2, 2, c.width - 4, c.height - 4);
  k.fillStyle = '#1A221C'; k.font = 'bold ' + fh + 'px Carlito, Calibri, Arial, sans-serif'; k.textAlign = 'center'; k.textBaseline = 'middle';
  k.fillText(text, c.width / 2, c.height / 2 + 2);
  var tex = new sbxT.T.CanvasTexture(c); tex.anisotropy = 4; tex.userData.bleibt = true;
  if ('colorSpace' in tex) tex.colorSpace = sbxT.T.SRGBColorSpace; else tex.encoding = sbxT.T.sRGBEncoding;
  sbxT.tex[key] = { tex: tex, seite: c.width / c.height };
  return sbxT.tex[key];
}
function sbxNadel(hoch) {
  var T = sbxT.T;
  sbxT.nadelMat = sbxT.nadelMat || new T.MeshLambertMaterial({ color: 0x3A3A36 });
  sbxT.nadelMat.userData.bleibt = true;
  var n = new T.Mesh(new T.CylinderGeometry(0.07, 0.07, hoch, 6), sbxT.nadelMat); n.position.y = hoch / 2; n.castShadow = true;
  return n;
}
function sbxSprite(t, breite, hoch) {
  var sp = new sbxT.T.Sprite(new sbxT.T.SpriteMaterial({ map: t.tex, depthTest: true }));
  sp.scale.set(breite, breite / t.seite, 1); sp.center.set(0.5, 0); sp.position.set(0, hoch, 0);
  return sp;
}
// Darstellung der Zeichen: Fähnchen auf Nadel, Spielstein (flach, Zeichen oben) oder Aufsteller (Kärtchen auf Holzfuß)
var SBX_ZSTIL_KEY = 'meinkamerad-sandkasten-stil', SBX_ZSTILE = { fahne: 'Fähnchen', stein: 'Spielstein', aufsteller: 'Aufsteller' };
var sbxZStil = (function () { try { var v = localStorage.getItem(SBX_ZSTIL_KEY); return SBX_ZSTILE[v] ? v : 'fahne'; } catch (e) { return 'fahne'; } })();
function sbxZeichenAktualisieren() {
  var T = sbxT.T, g = sbxT.zeichen; sbxLeeren(g);
  if (!window.ms) return;
  sbxT.holzMat = sbxT.holzMat || new T.MeshLambertMaterial({ color: 0xC9A574 }); sbxT.holzMat.userData.bleibt = true;
  sbxPh().zeichen.forEach(function (z) {
    var t = sbxZeichenTextur(z), grp = new T.Group(), feind = z.sidc.charAt(3) === '6';
    if (sbxZStil === 'stein') {
      // flacher Stein, Zeichen liegt oben auf, Norden oben
      var b = 4.4, tief = b / t.seite + 0.6, stein = new T.Mesh(new T.BoxGeometry(b + 0.5, 0.7, tief), new T.MeshLambertMaterial({ color: feind ? 0xE9C9C4 : 0xF4EEE2 }));
      stein.position.y = 0.35; stein.castShadow = true; stein.receiveShadow = true; grp.add(stein);
      var bild = new T.Mesh(new T.PlaneGeometry(b, b / t.seite), new T.MeshBasicMaterial({ map: t.tex, transparent: true }));
      bild.rotation.x = -Math.PI / 2; bild.position.y = 0.72; grp.add(bild);
    } else if (sbxZStil === 'aufsteller') {
      var fuss = new T.Mesh(new T.BoxGeometry(2.4, 0.4, 1.2), sbxT.holzMat); fuss.position.y = 0.2; fuss.castShadow = true; grp.add(fuss);
      var sp = sbxSprite(t, 4.2 * t.breite, 0.25); sp.center.set(0.5, 0.06); grp.add(sp);
    } else {
      var hoch = 4.2; grp.add(sbxNadel(hoch)); grp.add(sbxSprite(t, 5.2 * t.breite, hoch));
    }
    grp.position.set(z.x, sbxY(sbxHoehe(z.x, z.z)), z.z); grp.userData.id = z.id;
    g.add(grp);
  });
  sbxNeuZeichnen = true;
}
function sbxTexteAktualisieren() {
  var T = sbxT.T, g = sbxT.texte; sbxLeeren(g);
  sbxAkt.texte.forEach(function (t) {
    var tx = sbxKaertchenTextur(t.text), grp = new T.Group(), hoch = 2.8;
    grp.add(sbxNadel(hoch)); grp.add(sbxSprite(tx, Math.min(14, 1.25 * tx.seite), hoch));
    grp.position.set(t.x, sbxY(sbxHoehe(t.x, t.z)), t.z); grp.userData.id = t.id;
    g.add(grp);
  });
  sbxNeuZeichnen = true;
}
function sbxBeobAktualisieren(ohneSicht) {
  var T = sbxT.T, g = sbxT.beob; sbxLeeren(g);
  sbxAkt.beob.forEach(function (b) {
    var grp = new T.Group();
    var kp = new T.Mesh(new T.CylinderGeometry(0.35, 0.55, 2.2, 10), new T.MeshLambertMaterial({ color: 0x1F5FBF })); kp.position.y = 1.1; kp.castShadow = true;
    var kopf = new T.Mesh(new T.SphereGeometry(0.5, 12, 10), new T.MeshLambertMaterial({ color: 0xF1D3B0 })); kopf.position.y = 2.6; kopf.castShadow = true;
    grp.add(kp); grp.add(kopf); grp.position.set(b.x, sbxY(sbxHoehe(b.x, b.z)), b.z);
    g.add(grp);
  });
  sbxNeuZeichnen = true;
  if (!ohneSicht) sbxSichtBerechnen();
}
// Sichtbereich aller Beobachter: rot ist, was keiner sieht
function sbxSichtBerechnen() {
  var bl = sbxAkt && sbxAkt.beob;
  if (!bl || !bl.length) { sbxSicht = null; return; }
  sbxSicht = new Uint8Array(SBX_P * SBX_P).fill(1);
  bl.forEach(function (b) {
    var auge = sbxHoehe(b.x, b.z) + 2, ox = b.x / SBX_W * SBX_N, oz = b.z / SBX_W * SBX_N;
    for (var j = 0; j < SBX_P; j++) for (var i = 0; i < SBX_P; i++) {
      var k = sbxIdx(i, j); if (!sbxSicht[k]) continue;
      var dx = i - ox, dz = j - oz, d = Math.hypot(dx, dz);
      if (d < 1.5) { sbxSicht[k] = 0; continue; }
      var ziel = sbxH[k] + 2, n = Math.ceil(d * 2), frei = true;
      for (var s = 1; s < n - 1; s++) {
        var t = s / n;
        if (sbxHuelle(ox + dx * t, oz + dz * t, d * t, d * (1 - t)) > auge + (ziel - auge) * t) { frei = false; break; }
      }
      if (frei) sbxSicht[k] = 0;
    }
  });
}
// Planquadrate als Linien über das Gelände
function sbxRasterAktualisieren() {
  var T = sbxT.T, g = sbxT.raster; sbxLeeren(g);
  sbxT.rahmen.visible = sbxAkt.raster;
  if (!sbxAkt.raster) { sbxNeuZeichnen = true; return; }
  var pos = [];
  for (var n = 1; n < 10; n++) {
    var c = n * SBX_W / 10;
    for (var s = 0; s < SBX_W; s += 0.5) {
      pos.push(c, sbxY(sbxHoehe(c, s)) + 0.08, s, c, sbxY(sbxHoehe(c, s + 0.5)) + 0.08, s + 0.5);
      pos.push(s, sbxY(sbxHoehe(s, c)) + 0.08, c, s + 0.5, sbxY(sbxHoehe(s + 0.5, c)) + 0.08, c);
    }
  }
  var geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.add(new T.LineSegments(geo, new T.LineBasicMaterial({ color: 0x1A221C, transparent: true, opacity: 0.4 })));
  sbxNeuZeichnen = true;
}
// Höhenlinien (Marching Squares), Abstand je nach Relief; jede fünfte kräftiger
function sbxHoehenAbstand() {
  var lo = Infinity, hi = -Infinity; for (var i = 0; i < sbxH.length; i++) { if (sbxH[i] < lo) lo = sbxH[i]; if (sbxH[i] > hi) hi = sbxH[i]; }
  var r = hi - lo; return r <= 60 ? 5 : r <= 150 ? 10 : r <= 400 ? 20 : 50;
}
function sbxHoehenlinienAktualisieren() {
  var T = sbxT.T, g = sbxT.hoehen; sbxLeeren(g);
  if (!sbxAkt.hoehenlinien) { sbxNeuZeichnen = true; return; }
  var ab = sbxHoehenAbstand(), duenn = [], dick = [], zelle = SBX_W / SBX_N;
  var lo = Infinity, hi = -Infinity; for (var q = 0; q < sbxH.length; q++) { lo = Math.min(lo, sbxH[q]); hi = Math.max(hi, sbxH[q]); }
  for (var lv = Math.ceil(lo / ab) * ab; lv <= hi; lv += ab) {
    var ziel = Math.round(lv / ab) % 5 === 0 ? dick : duenn, y = sbxY(lv) + 0.07;
    for (var j = 0; j < SBX_N; j++) for (var i = 0; i < SBX_N; i++) {
      var a = sbxH[sbxIdx(i, j)], b = sbxH[sbxIdx(i + 1, j)], c = sbxH[sbxIdx(i + 1, j + 1)], d = sbxH[sbxIdx(i, j + 1)];
      var pk = [];
      var kante = function (h1, h2, x1, z1, x2, z2) { if ((h1 < lv) !== (h2 < lv)) { var t = (lv - h1) / (h2 - h1); pk.push([(x1 + (x2 - x1) * t) * zelle, (z1 + (z2 - z1) * t) * zelle]); } };
      kante(a, b, i, j, i + 1, j); kante(b, c, i + 1, j, i + 1, j + 1); kante(c, d, i + 1, j + 1, i, j + 1); kante(d, a, i, j + 1, i, j);
      for (var p = 0; p + 1 < pk.length; p += 2) ziel.push(pk[p][0], y, pk[p][1], pk[p + 1][0], y, pk[p + 1][1]);
    }
  }
  [[duenn, 0.45], [dick, 0.85]].forEach(function (x) {
    if (!x[0].length) return;
    var geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(x[0], 3));
    g.add(new T.LineSegments(geo, new T.LineBasicMaterial({ color: 0x6B3E1E, transparent: true, opacity: x[1] })));
  });
  sbxNeuZeichnen = true;
}
function sbxAllesAktualisieren() {
  sbxSichtBerechnen(); sbxGelaendeAktualisieren(); sbxBewuchsAktualisieren(); sbxLinienAktualisieren(); sbxZeichenAktualisieren();
  sbxTexteAktualisieren(); sbxBeobAktualisieren(); sbxGelaendeAktualisieren(); sbxRasterAktualisieren(); sbxHoehenlinienAktualisieren(); sbxAuswahlZeigen();
}
// Nach dem Formen: alles, was auf dem Gelände liegt, neu auflegen
function sbxNachFormen() {
  sbxSichtBerechnen(); sbxGelaendeAktualisieren(); sbxBewuchsAktualisieren(); sbxLinienAktualisieren(); sbxZeichenAktualisieren();
  sbxTexteAktualisieren(); sbxBeobAktualisieren(); sbxGelaendeAktualisieren(); sbxRasterAktualisieren(); sbxHoehenlinienAktualisieren();
}

/* ===== Eingabe: Werkzeug, Drehen, Zoomen ===== */
var sbxWerkzeug = null, sbxZeichenWahl = null, sbxFeind = false, sbxPinsel = 'mittel', sbxSperre = false;
var sbxZeiger = {}, sbxStrich = null, sbxGeste = null, sbxAuswahl = null, sbxTextNeu = null, sbxPunkte = [];
function sbxTreffer(cx, cy) {
  var el = sbxT.renderer.domElement, r = el.getBoundingClientRect(), T = sbxT.T;
  sbxT.ray.setFromCamera(new T.Vector2((cx - r.left) / r.width * 2 - 1, -((cy - r.top) / r.height) * 2 + 1), sbxT.cam);
  var hit = sbxT.ray.intersectObject(sbxT.gelaende, false)[0];
  return hit ? { x: hit.point.x, z: hit.point.z, y: hit.point.y } : null;
}
function sbxEingabe(el) {
  el.addEventListener('pointerdown', function (ev) {
    if (sbxVor) { sbxVorStopp(); sbxMeldung('Vorführung beendet.'); return; }
    el.setPointerCapture(ev.pointerId);
    var ids = Object.keys(sbxZeiger);
    // Zweiter Finger während eines Strichs: bei gesperrtem Zoom oder nach einer Weile als versehentlich ignorieren
    if (ids.length === 1 && sbxStrich && (sbxSperre || performance.now() - sbxStrich.start > 350)) return;
    sbxZeiger[ev.pointerId] = { x: ev.clientX, y: ev.clientY };
    ids = Object.keys(sbxZeiger);
    if (ids.length === 2) { sbxStrichAbbrechen(); sbxGeste = null; return; }
    if (ids.length > 2) return;
    if (ev.button === 2 || !sbxWerkzeug) { sbxGeste = { art: 'drehen' }; return; }
    sbxStrichStart(ev.clientX, ev.clientY);
  });
  el.addEventListener('pointermove', function (ev) {
    var z = sbxZeiger[ev.pointerId]; if (!z) return;
    var ids = Object.keys(sbxZeiger);
    if (ids.length === 2) {
      var a = sbxZeiger[ids[0]], b = sbxZeiger[ids[1]];
      var vorD = Math.hypot(a.x - b.x, a.y - b.y), vorM = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, vorW = Math.atan2(b.y - a.y, b.x - a.x);
      z.x = ev.clientX; z.y = ev.clientY;
      var d = Math.hypot(a.x - b.x, a.y - b.y), m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, w = Math.atan2(b.y - a.y, b.x - a.x);
      if (vorD > 0 && d > 0) sbxKam.r *= vorD / d;
      var dw = w - vorW; if (dw > Math.PI) dw -= 2 * Math.PI; if (dw < -Math.PI) dw += 2 * Math.PI;
      sbxKam.theta -= dw; sbxKam.phi -= (m.y - vorM.y) * 0.006;
      sbxVerschieben(m.x - vorM.x, 0);
      sbxNeuZeichnen = true; return;
    }
    var dx = ev.clientX - z.x, dy = ev.clientY - z.y;
    z.x = ev.clientX; z.y = ev.clientY;
    if (sbxGeste && sbxGeste.art === 'drehen') { sbxKam.theta -= dx * 0.008; sbxKam.phi -= dy * 0.006; sbxNeuZeichnen = true; return; }
    if (sbxStrich) sbxStrichWeiter(ev.clientX, ev.clientY);
  });
  var ende = function (ev) {
    if (!sbxZeiger[ev.pointerId]) return;
    delete sbxZeiger[ev.pointerId];
    if (!Object.keys(sbxZeiger).length) { if (sbxStrich) sbxStrichEnde(); sbxGeste = null; }
  };
  el.addEventListener('pointerup', ende); el.addEventListener('pointercancel', ende);
  el.addEventListener('contextmenu', function (ev) { ev.preventDefault(); });
  el.addEventListener('wheel', function (ev) { ev.preventDefault(); sbxKam.r *= Math.exp(ev.deltaY * 0.0012); sbxNeuZeichnen = true; }, { passive: false });
}
function sbxVerschieben(dx, dy) {
  var k = sbxKam, f = k.r * 0.0016;
  k.ziel = k.ziel || { x: SBX_W / 2, y: 0, z: SBX_W / 2 };
  k.ziel.x -= (Math.cos(k.theta) * dx - Math.sin(k.theta) * dy) * f;
  k.ziel.z -= (-Math.sin(k.theta) * dx - Math.cos(k.theta) * dy) * f;
  k.ziel.x = Math.max(-20, Math.min(SBX_W + 20, k.ziel.x)); k.ziel.z = Math.max(-20, Math.min(SBX_W + 20, k.ziel.z));
}

/* Rückgängig: Zustand vor jedem Schritt */
var sbxVerlauf = [];
function sbxZustand() {
  return { h: sbxH.slice(), f: sbxF.slice(), s: JSON.stringify({ linien: sbxAkt.linien, phasen: sbxAkt.phasen, phase: sbxAkt.phase, texte: sbxAkt.texte, beob: sbxAkt.beob, gebaeude: sbxAkt.gebaeude }) };
}
function sbxMerken() {
  sbxVerlauf.push(sbxZustand());
  if (sbxVerlauf.length > 25) sbxVerlauf.shift();
  $('sbx-zurueck').disabled = false;
}
function sbxRueckgaengig() {
  var v = sbxVerlauf.pop(); if (!v) return;
  sbxH.set(v.h); sbxF.set(v.f);
  var s = JSON.parse(v.s); ['linien', 'phasen', 'phase', 'texte', 'beob', 'gebaeude'].forEach(function (k) { sbxAkt[k] = s[k] || []; });
  $('sbx-zurueck').disabled = !sbxVerlauf.length;
  sbxAuswahl = null;
  sbxAllesAktualisieren(); sbxPhaseZeigen(); sbxUntenZeigen(); sbxSichern();
}

/* ===== Werkzeuge ===== */
function sbxStrichStart(cx, cy) {
  var p = sbxTreffer(cx, cy), w = sbxWerkzeug;
  if (w === 'bewegen') { sbxGreifen(cx, cy, p); return; }
  if (!p) { sbxGeste = { art: 'drehen' }; return; }
  if (SBX_FORMEN[w] || w in SBX_MALEN) {
    sbxMerken();
    sbxStrich = { art: w, p: p, ebene: sbxHoehe(p.x, p.z), zuletzt: 0, start: performance.now() };
    if (w in SBX_MALEN) sbxMalen(p);
    return;
  }
  if (SBX_LINIE[w]) { sbxStrich = { art: w, pts: [[p.x, p.z]], start: performance.now() }; return; }
  if (w === 'zeichen') {
    if (!sbxZeichenWahl) { sbxMeldung('Zuerst unten ein Zeichen wählen.'); return; }
    sbxMerken();
    sbxPh().zeichen.push({ id: sbxId('z'), sidc: sbxZeichenWahl.sidc, opt: sbxZeichenWahl.opt || {}, x: p.x, z: p.z });
    sbxHaeufigZaehlen(sbxZeichenWahl.sidc, sbxZeichenWahl.name, sbxZeichenWahl.opt);
    sbxZeichenAktualisieren(); sbxSichern(); return;
  }
  if (w === 'text') { sbxTextNeu = { x: p.x, z: p.z }; sbxUntenZeigen(); var f = $('sbx-text-feld'); if (f) f.focus(); return; }
  if (w === 'entfernen') { sbxEntfernen(cx, cy, p); return; }
  if (w === 'beob') {
    if (sbxAkt.beob.length >= 4) { sbxMeldung('Höchstens vier Beobachter. Einen mit „Entfernen“ wegnehmen.'); return; }
    sbxMerken(); sbxAkt.beob.push({ x: p.x, z: p.z });
    sbxBeobAktualisieren(); sbxGelaendeAktualisieren(); sbxSichern(); sbxUntenZeigen();
    var anteil = 0; for (var i = 0; i < sbxSicht.length; i++) anteil += sbxSicht[i];
    sbxMeldung('Einsehbar: etwa ' + Math.round(100 - anteil / sbxSicht.length * 100) + ' % der Fläche.');
    return;
  }
  if (w === 'sichtlinie' || w === 'messen' || w === 'profil') { sbxPunktSetzen(p); }
}
function sbxStrichWeiter(cx, cy) {
  if (sbxStrich.greif) { sbxZiehen(cx, cy); return; }
  var p = sbxTreffer(cx, cy); if (!p) return;
  if (sbxStrich.pts) {
    var l = sbxStrich.pts[sbxStrich.pts.length - 1];
    if (Math.hypot(p.x - l[0], p.z - l[1]) > 0.9) { sbxStrich.pts.push([p.x, p.z]); sbxStrichVorschau(); }
    return;
  }
  sbxStrich.p = p;
  if (sbxStrich.art in SBX_MALEN) sbxMalen(p);
}
function sbxStrichVorschau() {
  var alt = sbxT.vorschau; if (alt) { sbxT.scene.remove(alt); alt.geometry.dispose(); alt.material.dispose(); }
  sbxT.vorschau = sbxStrich && sbxStrich.pts && sbxStrich.pts.length > 1 ? sbxBand({ art: sbxStrich.art, pts: sbxStrich.pts }) : null;
  if (sbxT.vorschau) sbxT.scene.add(sbxT.vorschau);
  sbxNeuZeichnen = true;
}
function sbxStrichEnde() {
  var s = sbxStrich; sbxStrich = null;
  if (s.greif) { if (s.bewegt) { if (s.greif.art === 'beob') { sbxSichtBerechnen(); sbxGelaendeAktualisieren(); } sbxSichern(); } else if (s.gemerkt) sbxVerlauf.pop(); sbxUntenZeigen(); return; }
  if (s.pts) {
    var v = sbxT.vorschau; sbxT.vorschau = null; if (v) { sbxT.scene.remove(v); v.geometry.dispose(); v.material.dispose(); }
    var lang = 0; for (var i = 1; i < s.pts.length; i++) lang += Math.hypot(s.pts[i][0] - s.pts[i - 1][0], s.pts[i][1] - s.pts[i - 1][1]);
    if (lang < 2) { sbxMeldung('Etwas länger ziehen.'); return; }
    sbxMerken();
    var l = { id: sbxId('l'), art: s.art, pts: s.pts.map(function (p) { return [Math.round(p[0] * 10) / 10, Math.round(p[1] * 10) / 10]; }) };
    (SBX_LINIE[s.art].lage ? sbxPh().linien : sbxAkt.linien).push(l);
    sbxLinienAktualisieren(); sbxSichern(); return;
  }
  sbxNachFormen(); sbxSichern();
}
function sbxStrichAbbrechen() {
  if (!sbxStrich) return;
  var s = sbxStrich; sbxStrich = null;
  if (s.pts) { sbxStrichVorschau(); return; }
  if (s.greif) { if (s.gemerkt) sbxRueckgaengig(); return; }
  sbxRueckgaengig();
}
function sbxPinselSchritt() {
  var s = sbxStrich; if (!s || !SBX_FORMEN[s.art]) return;
  var jetzt = performance.now(); if (jetzt - s.zuletzt < 30) return; s.zuletzt = jetzt;
  var rad = SBX_PINSEL[sbxPinsel] / SBX_W * SBX_N, cx = s.p.x / SBX_W * SBX_N, cz = s.p.z / SBX_W * SBX_N;
  var i0 = Math.max(0, Math.floor(cx - rad)), i1 = Math.min(SBX_N, Math.ceil(cx + rad)), j0 = Math.max(0, Math.floor(cz - rad)), j1 = Math.min(SBX_N, Math.ceil(cz + rad));
  var alt = s.art === 'glaetten' ? sbxH.slice() : null, schritt = 1.6 * sbxAkt.km;
  var lo = sbxAkt.basis - 30 * sbxAkt.km, hi = sbxAkt.basis + 400 * sbxAkt.km;
  for (var j = j0; j <= j1; j++) for (var i = i0; i <= i1; i++) {
    var d = Math.hypot(i - cx, j - cz) / rad; if (d >= 1) continue;
    var w = 0.5 + 0.5 * Math.cos(d * Math.PI), k = sbxIdx(i, j);
    if (s.art === 'huegel') sbxH[k] += schritt * w;
    else if (s.art === 'senke') sbxH[k] -= schritt * w;
    else if (s.art === 'ebnen') sbxH[k] += (s.ebene - sbxH[k]) * 0.25 * w;
    else if (s.art === 'glaetten' && i > 0 && j > 0 && i < SBX_N && j < SBX_N) {
      var m = (alt[k - 1] + alt[k + 1] + alt[k - SBX_P] + alt[k + SBX_P]) / 4; sbxH[k] += (m - sbxH[k]) * 0.5 * w;
    }
    sbxH[k] = Math.max(lo, Math.min(hi, sbxH[k]));
  }
  sbxGelaendeAktualisieren();
}
function sbxMalen(p) {
  var wert = SBX_MALEN[sbxStrich.art], rad = SBX_PINSEL[sbxPinsel] * 0.6 / SBX_W * SBX_N, cx = p.x / SBX_W * SBX_N, cz = p.z / SBX_W * SBX_N;
  for (var j = Math.max(0, Math.floor(cz - rad)); j <= Math.min(SBX_N, Math.ceil(cz + rad)); j++)
    for (var i = Math.max(0, Math.floor(cx - rad)); i <= Math.min(SBX_N, Math.ceil(cx + rad)); i++)
      if (Math.hypot(i - cx, j - cz) <= rad) sbxF[sbxIdx(i, j)] = wert;
  if (wert === 0 && sbxAkt.gebaeude.length) {
    var r2 = rad * SBX_W / SBX_N, vor = sbxAkt.gebaeude.length;
    sbxAkt.gebaeude = sbxAkt.gebaeude.filter(function (g) { return Math.hypot(g[0] - p.x, g[1] - p.z) > r2; });
    if (sbxAkt.gebaeude.length !== vor) sbxStrich.bewuchs = 0;
  }
  sbxGelaendeAktualisieren();
  var jetzt = performance.now();
  if (!sbxStrich.bewuchs || jetzt - sbxStrich.bewuchs > 120) { sbxStrich.bewuchs = jetzt; sbxBewuchsAktualisieren(); }
}
// Objekt unter dem Finger suchen: Zeichen, Kärtchen, Beobachter (am Bildschirm), sonst Linien (im Gelände)
function sbxSuchen(cx, cy, p) {
  var T = sbxT.T, el = sbxT.renderer.domElement, r = el.getBoundingClientRect(), best = null, bestD = 30;
  var pruef = function (art, o, hoehen) {
    hoehen.forEach(function (h) {
      var v = new T.Vector3(o.x, sbxY(sbxHoehe(o.x, o.z)) + h, o.z).project(sbxT.cam);
      var d = Math.hypot((v.x + 1) / 2 * r.width + r.left - cx, (1 - v.y) / 2 * r.height + r.top - cy);
      if (d < bestD) { bestD = d; best = { art: art, id: o.id, o: o }; }
    });
  };
  sbxPh().zeichen.forEach(function (z) { pruef('zeichen', z, [0, 2, 4.2, 5.5, 6.8]); });
  sbxAkt.texte.forEach(function (t) { pruef('text', t, [0, 1.5, 2.8, 3.6]); });
  sbxAkt.beob.forEach(function (b) { pruef('beob', b, [0, 1.5, 2.6]); });
  if (!best && p) {
    var grenz = 2.2;
    sbxPh().linien.concat(sbxAkt.linien).forEach(function (l) {
      var pts = SBX_LINIE[l.art].zu ? l.pts.concat([l.pts[0]]) : l.pts;
      for (var i = 0; i < pts.length - 1; i++) {
        var a = pts[i], b = pts[i + 1], vx = b[0] - a[0], vz = b[1] - a[1], ll = vx * vx + vz * vz || 1;
        var t = Math.max(0, Math.min(1, ((p.x - a[0]) * vx + (p.z - a[1]) * vz) / ll)), d = Math.hypot(a[0] + vx * t - p.x, a[1] + vz * t - p.z);
        if (d < grenz) { grenz = d; best = { art: 'linie', id: l.id, o: l }; }
      }
    });
  }
  return best;
}
function sbxEntfernen(cx, cy, p) {
  var best = sbxSuchen(cx, cy, p);
  if (!best) { sbxMeldung('Hier ist nichts zum Entfernen.'); return; }
  sbxMerken(); sbxLoeschen(best);
}
function sbxLoeschen(best) {
  var ph = sbxPh(), weg = function (a) { return a.filter(function (x) { return x !== best.o; }); };
  if (best.art === 'zeichen') { ph.zeichen = weg(ph.zeichen); sbxZeichenAktualisieren(); }
  else if (best.art === 'text') { sbxAkt.texte = weg(sbxAkt.texte); sbxTexteAktualisieren(); }
  else if (best.art === 'beob') { sbxAkt.beob = weg(sbxAkt.beob); sbxBeobAktualisieren(); sbxGelaendeAktualisieren(); }
  else { ph.linien = weg(ph.linien); sbxAkt.linien = weg(sbxAkt.linien); sbxLinienAktualisieren(); }
  sbxAuswahl = null; sbxAuswahlZeigen(); sbxSichern(); sbxUntenZeigen();
}
// Auswählen und verschieben
function sbxGreifen(cx, cy, p) {
  var best = sbxSuchen(cx, cy, p);
  sbxAuswahl = best; sbxAuswahlZeigen(); sbxUntenZeigen();
  if (!best) { if (!p) sbxGeste = { art: 'drehen' }; return; }
  sbxMerken();
  sbxStrich = { greif: best, letzter: p, start: performance.now(), gemerkt: true };
}
function sbxZiehen(cx, cy) {
  var s = sbxStrich, p = sbxTreffer(cx, cy); if (!p || !s.letzter) { s.letzter = p; return; }
  var dx = p.x - s.letzter.x, dz = p.z - s.letzter.z; s.letzter = p;
  if (Math.abs(dx) + Math.abs(dz) < 1e-4) return;
  s.bewegt = true;
  var o = s.greif.o, klemm = function (v) { return Math.max(0.2, Math.min(SBX_W - 0.2, v)); };
  if (s.greif.art === 'linie') { o.pts = o.pts.map(function (q) { return [klemm(q[0] + dx), klemm(q[1] + dz)]; }); sbxLinienAktualisieren(); }
  else {
    o.x = klemm(o.x + dx); o.z = klemm(o.z + dz);
    if (s.greif.art === 'zeichen') sbxZeichenAktualisieren(); else if (s.greif.art === 'text') sbxTexteAktualisieren(); else sbxBeobAktualisieren(true);
  }
  sbxAuswahlZeigen();
}
function sbxAuswahlZeigen() {
  var T = sbxT.T, g = sbxT.auswahl; sbxLeeren(g);
  var a = sbxAuswahl;
  if (a && a.art !== 'linie') {
    var ring = new T.Mesh(new T.TorusGeometry(1.6, 0.18, 8, 32), new T.MeshBasicMaterial({ color: 0xFFC400 }));
    ring.rotation.x = -Math.PI / 2; ring.position.set(a.o.x, sbxY(sbxHoehe(a.o.x, a.o.z)) + 0.3, a.o.z); g.add(ring);
  } else if (a) {
    var m = sbxBand({ art: a.o.art, pts: a.o.pts });
    if (m) { m.material.color.set(0xFFC400); m.position.y = 0.05; g.add(m); }
  }
  sbxNeuZeichnen = true;
}
// Sichtlinie und Messen: Punkte setzen, Hilfslinien zeichnen
function sbxPunktSetzen(p) {
  if (sbxWerkzeug === 'sichtlinie' && sbxPunkte.length >= 2) sbxPunkte = [];
  sbxPunkte.push([p.x, p.z]);
  sbxHilfeZeichnen(); sbxUntenZeigen();
}
function sbxHilfeZeichnen() {
  var T = sbxT.T, g = sbxT.hilfe; sbxLeeren(g);
  var pts = sbxPunkte; if (!pts.length) { sbxNeuZeichnen = true; return; }
  var y = function (q, h) { return sbxY(sbxHoehe(q[0], q[1]) + (h || 0)); };
  pts.forEach(function (q) {
    var k = new T.Mesh(new T.SphereGeometry(0.55, 12, 10), new T.MeshLambertMaterial({ color: 0xFFC400 }));
    k.position.set(q[0], y(q, sbxWerkzeug === 'sichtlinie' ? 2 : 0) + 0.4, q[1]); g.add(k);
  });
  var linie = function (a, b, farbe, ha, hb) {
    var geo = new T.BufferGeometry().setFromPoints([new T.Vector3(a[0], y(a, ha) + 0.4, a[1]), new T.Vector3(b[0], y(b, hb) + 0.4, b[1])]);
    g.add(new T.Line(geo, new T.LineBasicMaterial({ color: farbe })));
  };
  if (sbxWerkzeug === 'sichtlinie' && pts.length === 2) {
    var a = pts[0], b = pts[1], t = sbxSichtFrei(a[0], a[1], b[0], b[1]), dist = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (t >= 1) { linie(a, b, 0x1E9E3A, 2, 2); sbxMeldung('Sicht frei · ' + sbxMeter(dist)); }
    else {
      var aug = sbxHoehe(a[0], a[1]) + 2, zie = sbxHoehe(b[0], b[1]) + 2, m = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
      var mh = aug + (zie - aug) * t - sbxHoehe(m[0], m[1]);
      linie(a, m, 0x1E9E3A, 2, mh); linie(m, b, 0xC62828, mh, 2);
      var gi = Math.round(m[0] / SBX_W * SBX_N), gj = Math.round(m[1] / SBX_W * SBX_N), fl = sbxF[sbxIdx(gi, gj)];
      sbxMeldung('Sicht verdeckt nach ' + sbxMeter(dist * t) + (fl === 1 ? ' (Wald)' : fl === 3 ? ' (Häuser)' : ' (Gelände)') + ' · Ziel in ' + sbxMeter(dist));
    }
  } else if ((sbxWerkzeug === 'messen' || sbxWerkzeug === 'profil') && pts.length > 1) {
    var sum = 0;
    for (var i = 1; i < pts.length; i++) {
      var s = sbxDicht([pts[i - 1], pts[i]], 0.5), geo = new T.BufferGeometry().setFromPoints(s.map(function (q) { return new T.Vector3(q[0], y(q) + 0.4, q[1]); }));
      g.add(new T.Line(geo, new T.LineBasicMaterial({ color: 0xFFC400 })));
      sum += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    }
    var dh = Math.round(sbxHoehe(pts[pts.length - 1][0], pts[pts.length - 1][1]) - sbxHoehe(pts[0][0], pts[0][1]));
    sbxMeldung('Strecke ' + sbxMeter(sum) + ' · Höhenunterschied ' + (dh > 0 ? '+' : '') + dh + ' m');
  } else sbxMeldung(sbxWerkzeug === 'sichtlinie' ? 'Jetzt das Ziel antippen.' : 'Nächsten Punkt antippen.');
  sbxNeuZeichnen = true;
}

/* ===== Höhenprofil ===== */
function sbxProfilDaten(pts) {
  var d = [], lauf = 0;
  for (var i = 1; i < pts.length; i++) {
    var s = sbxDicht([pts[i - 1], pts[i]], 0.25);
    for (var k = i === 1 ? 0 : 1; k < s.length; k++) {
      if (k > 0) lauf += Math.hypot(s[k][0] - s[k - 1][0], s[k][1] - s[k - 1][1]);
      var gi = Math.round(s[k][0] / SBX_W * SBX_N), gj = Math.round(s[k][1] / SBX_W * SBX_N);
      d.push({ m: lauf * sbxMeterJe(), h: sbxHoehe(s[k][0], s[k][1]), f: sbxF[sbxIdx(Math.max(0, Math.min(SBX_N, gi)), Math.max(0, Math.min(SBX_N, gj)))] });
    }
  }
  return d;
}
function sbxProfilSvg() {
  var d = sbxProfilDaten(sbxPunkte); if (d.length < 2) return '';
  var W = 320, H = 130, l = 34, r = 8, o = 10, u = 22, lang = d[d.length - 1].m || 1;
  var lo = Infinity, hi = -Infinity, steil = 0;
  d.forEach(function (q, i) { lo = Math.min(lo, q.h); hi = Math.max(hi, q.h); if (i && q.m - d[i - 1].m > 0) steil = Math.max(steil, Math.abs(q.h - d[i - 1].h) / (q.m - d[i - 1].m)); });
  var spanne = Math.max(10, hi - lo), unten = lo - spanne * 0.1, oben = hi + spanne * 0.25;
  var X = function (m) { return l + (W - l - r) * m / lang; }, Y = function (h) { return o + (H - o - u) * (1 - (h - unten) / (oben - unten)); };
  var linie = d.map(function (q) { return X(q.m).toFixed(1) + ',' + Y(q.h).toFixed(1); }).join(' ');
  var h = '<svg class="sbx-profil" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Höhenprofil, ' + Math.round(lang) + ' m lang, von ' + Math.round(lo) + ' bis ' + Math.round(hi) + ' m">';
  h += '<polygon points="' + X(0) + ',' + Y(unten) + ' ' + linie + ' ' + X(lang) + ',' + Y(unten) + '" fill="#E9DCC0"/>';
  // Bewuchs als Band über dem Gelände: Wald grün (15 m), Häuser rot (8 m), Wasser blau
  d.forEach(function (q, i) {
    if (!q.f || i === 0) return;
    var x0 = X(d[i - 1].m), x1 = X(q.m), farbe = q.f === 1 ? '#4E7A3A' : q.f === 3 ? '#A9442C' : '#3F78B6', hoch = q.f === 1 ? 15 : q.f === 3 ? 8 : 0;
    h += hoch ? '<rect x="' + x0.toFixed(1) + '" y="' + Y(q.h + hoch).toFixed(1) + '" width="' + Math.max(0.6, x1 - x0).toFixed(1) + '" height="' + (Y(q.h) - Y(q.h + hoch)).toFixed(1) + '" fill="' + farbe + '" opacity=".75"/>'
      : '<rect x="' + x0.toFixed(1) + '" y="' + (Y(q.h) - 1.5).toFixed(1) + '" width="' + Math.max(0.6, x1 - x0).toFixed(1) + '" height="3" fill="' + farbe + '"/>';
  });
  h += '<polyline points="' + linie + '" fill="none" stroke="#7A6440" stroke-width="1.6" stroke-linejoin="round"/>';
  h += '<path d="M' + l + ' ' + o + ' V' + (H - u) + ' H' + (W - r) + '" fill="none" stroke="#58635B" stroke-width="1"/>';
  h += '<g font-size="10" fill="#58635B" font-family="Carlito, Calibri, Arial, sans-serif">' +
    '<text x="' + (l - 4) + '" y="' + (Y(hi) + 3).toFixed(1) + '" text-anchor="end">' + Math.round(hi) + '</text>' +
    '<text x="' + (l - 4) + '" y="' + (Y(lo) + 3).toFixed(1) + '" text-anchor="end">' + Math.round(lo) + '</text>' +
    '<text x="' + l + '" y="' + (H - 7) + '">0</text><text x="' + X(lang / 2) + '" y="' + (H - 7) + '" text-anchor="middle">' + Math.round(lang / 2) + ' m</text>' +
    '<text x="' + (W - r) + '" y="' + (H - 7) + '" text-anchor="end">' + Math.round(lang) + ' m</text></g></svg>';
  h += '<p class="sbx-profil-text">Höhe ' + Math.round(lo) + '–' + Math.round(hi) + ' m · größte Steigung ' + Math.round(steil * 100) + ' % · <span class="sbx-pf-w">■</span> Wald <span class="sbx-pf-h">■</span> Häuser <span class="sbx-pf-s">■</span> Wasser</p>';
  return h;
}

/* ===== Phasen vorführen ===== */
var sbxVor = null;
function sbxVorStart() {
  if (!sbxAkt) return;
  sbxWerkzeug = null; sbxFach = null; sbxPhasenOffen = false; sbxAuswahl = null; sbxPunkte = []; sbxAuswahlZeigen(); sbxLeeren(sbxT.hilfe);
  sbxVor = { seit: performance.now() };
  $('sbx-voll').classList.add('sbx-vorfuehrung');
  if (sbxAkt.phase !== 0) sbxPhaseWechseln(0); else sbxPhaseZeigen();
  sbxKam.phi = Math.min(sbxKam.phi, 0.95);
  sbxMeldung('Vorführung: alle 6 Sekunden die nächste Phase. Antippen beendet.');
}
function sbxVorStopp() {
  if (!sbxVor) return;
  sbxVor = null; $('sbx-voll').classList.remove('sbx-vorfuehrung');
  sbxPhaseZeigen(); sbxUntenZeigen();
}
// in jedem Bild: langsam um den Kasten drehen, nach 6 Sekunden weiterblättern, nach der letzten Phase enden
function sbxVorSchritt() {
  if (!sbxVor) return;
  sbxKam.theta += 0.0016; sbxNeuZeichnen = true;
  if (performance.now() - sbxVor.seit < 6000) return;
  sbxVor.seit = performance.now();
  if (sbxAkt.phase < sbxAkt.phasen.length - 1) sbxPhaseWechseln(sbxAkt.phase + 1);
  else { sbxVorStopp(); sbxMeldung('Vorführung beendet.'); }
}

/* ===== Lage aus der Lagekarte übernehmen ===== */
function sbxLagekarten() {
  var alle = window.LAGE_ALLE && Array.isArray(LAGE_ALLE.karten) ? LAGE_ALLE.karten : [];
  return alle.filter(function (k) { return (k.zeichen || []).some(function (z) { return z.ebene === 'karte'; }) || (k.formen || []).some(function (f) { return f.ebene === 'karte'; }); });
}
function sbxLageArt(f) {
  var rot = f.farbe === 'rot';
  if (f.typ === 'pfeil' || f.typ === 'richtung' || f.typ === 'achse') return rot ? 'pfeil_feind' : 'pfeil_eigen';
  if (f.typ === 'raum') return rot ? 'raum_feind' : f.farbe === 'schwarz' ? 'ziel' : 'raum_eigen';
  if (f.typ === 'sperre' || f.farbe === 'gruen') return 'sperre';
  if (f.typ === 'grenze') return 'trenn';
  return rot ? 'linie_feind' : f.farbe === 'blau' ? 'sicherung' : 'trenn';
}
// Liefert die Umrechnung Länge/Breite → Kasten: bei echtem Gelände an echter Stelle, sonst die Lage in den Kasten eingepasst
function sbxLageUmrechnung(k) {
  if (sbxAkt.art === 'echt' && sbxAkt.geo) {
    var b = sbxBox(sbxAkt.geo.lat, sbxAkt.geo.lon, sbxAkt.km);
    return { echt: true, f: function (lat, lon) { return [(lon - b.w) / (b.o - b.w) * SBX_W, (b.n - lat) / (b.n - b.s) * SBX_W]; } };
  }
  var pts = [];
  (k.zeichen || []).forEach(function (z) { if (z.ebene === 'karte') pts.push([z.y, z.x]); });
  (k.formen || []).forEach(function (f) { if (f.ebene === 'karte') f.punkte.forEach(function (q) { pts.push(q); }); });
  var n = -Infinity, s = Infinity, w = Infinity, o = -Infinity;
  pts.forEach(function (q) { n = Math.max(n, q[0]); s = Math.min(s, q[0]); w = Math.min(w, q[1]); o = Math.max(o, q[1]); });
  var mLat = (n + s) / 2, kx = Math.cos(mLat * Math.PI / 180);
  var breite = Math.max((o - w) * kx, n - s, 1e-5), mass = SBX_W * 0.8 / breite, mx = (w + o) / 2;
  return { echt: false, f: function (lat, lon) { return [SBX_W / 2 + (lon - mx) * kx * mass, SBX_W / 2 - (lat - mLat) * mass]; } };
}
function sbxLageUebernehmen(id) {
  var k = sbxLagekarten().filter(function (x) { return x.id === id; })[0]; if (!k) return;
  var u = sbxLageUmrechnung(k), drin = function (q) { return q[0] >= 0 && q[1] >= 0 && q[0] <= SBX_W && q[1] <= SBX_W; }, nz = 0, nl = 0, aussen = 0;
  var rund = function (q) { return [Math.round(q[0] * 10) / 10, Math.round(q[1] * 10) / 10]; };
  sbxMerken();
  var ph = sbxPh();
  (k.zeichen || []).forEach(function (z) {
    if (z.ebene !== 'karte') return;
    var q = u.f(z.y, z.x); if (!drin(q)) { aussen++; return; }
    var neu = { id: sbxId('z'), sidc: z.sidc, opt: z.opt || {}, x: rund(q)[0], z: rund(q)[1] };
    if (z.opt && z.opt.uniqueDesignation) neu.name = String(z.opt.uniqueDesignation).slice(0, 30);
    ph.zeichen.push(neu); nz++;
  });
  (k.formen || []).forEach(function (f) {
    if (f.ebene !== 'karte') return;
    var art = sbxLageArt(f), roh = f.punkte.map(function (q) { return u.f(q[0], q[1]); });
    var teile = SBX_LINIE[art].zu ? (roh.every(drin) ? [roh] : []) : sbxKappen(roh);
    if (!teile.length) { aussen++; return; }
    teile.forEach(function (t) { ph.linien.push({ id: sbxId('l'), art: art, pts: t.map(rund) }); }); nl++;
  });
  sbxLinienAktualisieren(); sbxZeichenAktualisieren(); sbxSichern();
  sbxWerkzeug = null; sbxUntenZeigen();
  sbxMeldung('Aus „' + k.name + '“: ' + nz + ' Zeichen, ' + nl + ' Linien und Räume' + (u.echt ? (aussen ? ', ' + aussen + ' außerhalb des Kastens' : '') : ', in den Kasten eingepasst') + '.');
}
function sbxLagekarteKarte() {
  var liste = sbxLagekarten();
  if (!liste.length) return '<p class="sk-v-fach-hinweis">In der Lagekarte ist noch keine Lage auf der Karte eingezeichnet.</p>';
  var hinweis = sbxAkt.art === 'echt' ? 'Zeichen und Linien kommen an ihre echte Stelle; was außerhalb des Kastens liegt, entfällt.' : 'Die Lage wird in diesen Sandkasten eingepasst, weil er kein echtes Gelände hat.';
  return '<p class="sk-v-fach-hinweis">' + esc(hinweis) + '</p><div class="sbx-ph-liste">' + liste.map(function (k) {
    var nz = (k.zeichen || []).filter(function (z) { return z.ebene === 'karte'; }).length, nf = (k.formen || []).filter(function (f) { return f.ebene === 'karte'; }).length;
    return '<button type="button" class="sk-v-wahl" data-sbx-lage="' + esc(k.id) + '"><span>' + esc(k.name) + '</span><small>' + nz + ' Zeichen · ' + nf + ' Linien</small></button>';
  }).join('') + '</div>';
}

/* ===== Phasen ===== */
function sbxPhaseZeigen() {
  var el = $('sbx-phase'), n = sbxAkt.phasen.length, p = sbxPh();
  el.innerHTML = '<button type="button" class="sbx-ph-knopf" data-sbx-ph="-1" aria-label="Vorherige Phase"' + (sbxAkt.phase ? '' : ' disabled') + '>‹</button>' +
    '<button type="button" class="sbx-ph-name" data-sbx-ph-auf aria-label="Phasen bearbeiten"><small>Phase ' + (sbxAkt.phase + 1) + '/' + n + '</small> ' + esc(p.name) + '</button>' +
    '<button type="button" class="sbx-ph-knopf" data-sbx-ph="1" aria-label="Nächste Phase"' + (sbxAkt.phase < n - 1 ? '' : ' disabled') + '>›</button>' +
    (sbxVor ? '<button type="button" class="sbx-ph-knopf sbx-ph-vor" data-sbx-vor-stopp aria-label="Vorführung beenden">■</button>'
      : '<button type="button" class="sbx-ph-knopf sbx-ph-vor" data-sbx-vor aria-label="Phasen vorführen">▶</button>');
}
function sbxPhaseWechseln(i) {
  i = Math.max(0, Math.min(sbxAkt.phasen.length - 1, i));
  if (i === sbxAkt.phase) return;
  sbxAkt.phase = i; sbxAuswahl = null;
  sbxLinienAktualisieren(); sbxZeichenAktualisieren(); sbxAuswahlZeigen(); sbxPhaseZeigen(); sbxSichern();
  sbxMeldung('Phase ' + (i + 1) + ': ' + sbxPh().name);
}

/* ===== Ansicht-Schalter ===== */
function sbxSchalter(k) {
  if (k === 'raster') { sbxAkt.raster = !sbxAkt.raster; sbxRasterAktualisieren(); sbxMeldung(sbxAkt.raster ? 'Planquadrate an: je ' + sbxMeter(SBX_W / 10) : 'Planquadrate aus'); }
  else if (k === 'hoehenlinien') { sbxAkt.hoehenlinien = !sbxAkt.hoehenlinien; sbxHoehenlinienAktualisieren(); sbxMeldung(sbxAkt.hoehenlinien ? 'Höhenlinien alle ' + sbxHoehenAbstand() + ' m, jede fünfte kräftiger' : 'Höhenlinien aus'); }
  else if (k === 'zstil') {
    var st = Object.keys(SBX_ZSTILE); sbxZStil = st[(st.indexOf(sbxZStil) + 1) % st.length];
    try { localStorage.setItem(SBX_ZSTIL_KEY, sbxZStil); } catch (e) { /* egal */ }
    sbxZeichenAktualisieren(); sbxMeldung('Zeichen als ' + SBX_ZSTILE[sbxZStil]);
  }
  else if (k === 'ueb') { sbxAkt.ueb = sbxAkt.ueb % 3 + 1; sbxNachFormen(); sbxAuswahlZeigen(); sbxHilfeZeichnen(); sbxMeldung('Überhöhung ' + sbxAkt.ueb + '-fach'); }
  else if (k === 'sperre') { sbxSperre = !sbxSperre; sbxMeldung(sbxSperre ? 'Zoomen beim Zeichnen gesperrt: zwei Finger brechen keinen Strich ab' : 'Zoomen beim Zeichnen wieder frei'); }
  else if (k === 'karte') {
    if (sbxAkt.art !== 'echt') { sbxMeldung('Das Kartenbild gibt es nur bei echtem Gelände.'); return; }
    sbxAkt.karte = !sbxAkt.karte; sbxKarteAnwenden();
  }
  sbxSichern(); sbxUntenZeigen();
}
function sbxSchalterAn(k) { return k === 'raster' ? sbxAkt.raster : k === 'hoehenlinien' ? sbxAkt.hoehenlinien : k === 'sperre' ? sbxSperre : k === 'karte' ? sbxAkt.art === 'echt' && sbxAkt.karte : false; }

/* ===== Bedienleiste ===== */
var sbxFach = null, sbxMeldungUhr = null;
function sbxMeldung(t) {
  var m = $('sbx-meldung'); m.textContent = t; m.hidden = !t;
  clearTimeout(sbxMeldungUhr); if (t) sbxMeldungUhr = setTimeout(function () { m.hidden = true; }, 4500);
}
var SBX_BILD = {
  huegel: '<path d="M2 24 C10 24 12 8 20 8 S30 24 38 24" fill="#E9DCC0" stroke="#7A6440"/>',
  senke: '<path d="M2 8 C10 8 12 22 20 22 S30 8 38 8 V26 H2 Z" fill="#E9DCC0" stroke="none"/><path d="M2 8 C10 8 12 22 20 22 S30 8 38 8" fill="none" stroke="#7A6440"/>',
  glaetten: '<path d="M2 20 L8 14 L12 19 L18 11 L22 18 L28 12 L32 18 L38 15" fill="none" stroke="#B9A57E"/><path d="M2 20 C12 15 26 15 38 17" fill="none" stroke="#7A6440"/>',
  ebnen: '<path d="M2 22 L10 12 L16 18 L22 9 L30 22" fill="none" stroke="#B9A57E" stroke-dasharray="2 2"/><path d="M2 17 H38" stroke="#7A6440"/>',
  wald: '<g fill="#4E7A3A"><circle cx="10" cy="14" r="5"/><circle cx="20" cy="11" r="6"/><circle cx="30" cy="15" r="5"/><circle cx="16" cy="19" r="5"/><circle cx="25" cy="20" r="5"/></g>',
  wasser: '<ellipse cx="20" cy="14" rx="15" ry="8" fill="#5D8FC6"/><path d="M12 13 q2-2 4 0 t4 0 M20 17 q2-2 4 0 t4 0" fill="none" stroke="#fff" stroke-width="1.2"/>',
  ort: '<path d="M6 22 V14 L11 9 L16 14 V22 Z M20 22 V12 L26 6 L32 12 V22 Z" fill="#E8DCC4" stroke="#7A6440"/><path d="M5 14 L11 8 L17 14 M19 12 L26 5 L33 12" fill="none" stroke="#A6452E" stroke-width="2"/>',
  strasse: '<path d="M3 22 C14 22 20 8 37 6" fill="none" stroke="#6E6C66" stroke-width="5" stroke-linecap="round"/>',
  weg: '<path d="M3 22 C14 22 20 8 37 6" fill="none" stroke="#B48A58" stroke-width="3" stroke-linecap="round"/>',
  fluss: '<path d="M3 8 C12 8 14 20 22 20 S32 10 37 12" fill="none" stroke="#3F78B6" stroke-width="4.5" stroke-linecap="round"/>',
  text: '<path d="M20 26 V14" stroke="#3A3A36"/><rect x="5" y="4" width="30" height="11" fill="#FFFDF6" stroke="#1A221C"/><path d="M9 9.5 H31" stroke="#1A221C" stroke-width="2"/>',
  bahn: '<path d="M3 22 C14 22 20 8 37 6" fill="none" stroke="#222" stroke-width="3.5"/><path d="M3 22 C14 22 20 8 37 6" fill="none" stroke="#fff" stroke-width="1.6" stroke-dasharray="4 4"/>',
  radieren: '<path d="M8 20 L20 8 L30 18 L22 24 H12 Z" fill="#F4C7C3" stroke="#B3261E"/><path d="M14 14 L24 22" stroke="#B3261E"/>',
  zeichen: '<path d="M12 25 V6" stroke="#3A3A36"/><rect x="12" y="4" width="18" height="12" fill="#80E0FF" stroke="#000"/><path d="M12 4 L30 16 M30 4 L12 16" stroke="#000"/>',
  pfeil_eigen: '<path d="M4 20 C14 20 20 12 28 10" fill="none" stroke="#1F5FBF" stroke-width="3.5" stroke-linecap="round"/><path d="M26 4 L36 9 L28 16 Z" fill="#1F5FBF"/>',
  pfeil_feind: '<path d="M4 20 C14 20 20 12 28 10" fill="none" stroke="#C62828" stroke-width="3.5" stroke-linecap="round"/><path d="M26 4 L36 9 L28 16 Z" fill="#C62828"/>',
  trenn: '<path d="M3 20 C14 18 24 10 37 8" fill="none" stroke="#111" stroke-width="2.4" stroke-dasharray="6 3"/>',
  sicherung: '<path d="M3 20 C14 18 24 10 37 8" fill="none" stroke="#1F5FBF" stroke-width="2.4" stroke-dasharray="5 3"/>',
  sperre: '<path d="M3 18 L7 12 L11 18 L15 12 L19 18 L23 12 L27 18 L31 12 L35 18" fill="none" stroke="#118833" stroke-width="2.2"/>',
  raum_eigen: '<path d="M6 8 C14 2 30 4 34 12 C37 20 24 25 12 22 C4 20 2 12 6 8 Z" fill="rgba(31,95,191,.12)" stroke="#1F5FBF" stroke-width="2.2"/>',
  raum_feind: '<path d="M6 8 C14 2 30 4 34 12 C37 20 24 25 12 22 C4 20 2 12 6 8 Z" fill="rgba(198,40,40,.12)" stroke="#C62828" stroke-width="2.2"/>',
  ziel: '<path d="M6 8 C14 2 30 4 34 12 C37 20 24 25 12 22 C4 20 2 12 6 8 Z" fill="none" stroke="#111" stroke-width="2.2" stroke-dasharray="5 3"/>',
  bewegen: '<path d="M20 3 V24 M9 13.5 H31" stroke="#1A221C" stroke-width="1.8"/><path d="M16 7 L20 3 L24 7 M16 20 L20 24 L24 20 M13 9.5 L9 13.5 L13 17.5 M27 9.5 L31 13.5 L27 17.5" fill="none" stroke="#1A221C" stroke-width="1.8"/>',
  entfernen: '<path d="M12 6 L28 22 M28 6 L12 22" stroke="#B3261E" stroke-width="3" stroke-linecap="round"/>',
  beob: '<path d="M8 22 L38 4 M8 22 L38 24" stroke="#B3261E" stroke-dasharray="2 2"/><circle cx="8" cy="18" r="3" fill="#F1D3B0" stroke="#000"/><path d="M8 21 V26" stroke="#1F5FBF" stroke-width="3"/>',
  sichtlinie: '<path d="M6 20 L22 10" stroke="#1E9E3A" stroke-width="2.4"/><path d="M22 10 L36 2" stroke="#C62828" stroke-width="2.4" stroke-dasharray="3 2"/><path d="M14 24 C18 14 26 14 30 24 Z" fill="#E9DCC0" stroke="#7A6440"/><circle cx="6" cy="20" r="2.5" fill="#FFC400" stroke="#000"/>',
  profil: '<path d="M3 24 V4 M3 24 H37" stroke="#58635B" stroke-width="1.2"/><path d="M4 21 C9 20 11 12 15 11 S21 17 25 15 S31 6 36 7 V23 H4 Z" fill="#E9DCC0" stroke="#7A6440"/>',
  linie_feind: '<path d="M3 20 C14 18 24 10 37 8" fill="none" stroke="#C62828" stroke-width="2.4" stroke-dasharray="5 3"/>',
  lagekarte: '<path d="M3 6 L13 3 L27 7 L37 4 V22 L27 25 L13 21 L3 24 Z" fill="#F4F0E6" stroke="#58635B"/><rect x="14" y="8" width="12" height="8" fill="#80E0FF" stroke="#000"/><path d="M14 8 L26 16 M26 8 L14 16" stroke="#000"/>',
  vor: '<path d="M14 6 L30 13.5 L14 21 Z" fill="#1A221C"/>',
  zstil: '<path d="M20 25 V8" stroke="#3A3A36"/><rect x="12" y="2" width="16" height="10" fill="#80E0FF" stroke="#000"/><rect x="6" y="19" width="28" height="5" fill="#F4EEE2" stroke="#7A6440"/>',
  messen: '<path d="M4 20 L36 8" stroke="#1A221C" stroke-width="1.8"/><path d="M8 18.5 l-1-3 M14 16.3 l-1-3 M20 14 l-1-3 M26 11.7 l-1-3 M32 9.4 l-1-3" stroke="#1A221C" stroke-width="1.4"/><circle cx="4" cy="20" r="2.5" fill="#FFC400" stroke="#000"/><circle cx="36" cy="8" r="2.5" fill="#FFC400" stroke="#000"/>',
  raster: '<path d="M4 4 H36 V24 H4 Z M14.7 4 V24 M25.3 4 V24 M4 10.7 H36 M4 17.3 H36" fill="#F4F0E6" stroke="#58635B" stroke-width="1.2"/><path d="M33 2 L36 8 L30 8 Z" fill="#1A221C"/>',
  hoehenlinien: '<path d="M4 22 C8 12 16 6 22 6 S34 12 36 22" fill="none" stroke="#6B3E1E" stroke-width="1.5"/><path d="M10 22 C12 15 17 11 21 11 S30 15 31 22" fill="none" stroke="#6B3E1E" stroke-width="1"/><path d="M16 22 C17 18 19 16 21 16 S25 18 26 22" fill="none" stroke="#6B3E1E" stroke-width="1"/>',
  karte: '<path d="M3 6 L13 3 L27 7 L37 4 V22 L27 25 L13 21 L3 24 Z" fill="#F4F0E6" stroke="#58635B"/><path d="M8 18 C14 10 22 18 32 9" fill="none" stroke="#7A6440"/>',
  ueb: '<path d="M4 24 C12 24 14 14 20 14 S28 24 36 24" fill="none" stroke="#B9A57E"/><path d="M4 24 C12 24 14 4 20 4 S28 24 36 24" fill="#E9DCC0" stroke="#7A6440"/><path d="M20 22 V8 M17 11 L20 8 L23 11" stroke="#1A221C" stroke-width="1.4"/>',
  sperre_k: '<rect x="11" y="11" width="18" height="13" rx="2" fill="#F4F0E6" stroke="#1A221C"/><path d="M15 11 V8 a5 5 0 0 1 10 0 V11" fill="none" stroke="#1A221C" stroke-width="1.8"/>',
  echt: '<path d="M3 6 L13 3 L27 7 L37 4 V22 L27 25 L13 21 L3 24 Z" fill="#F4F0E6" stroke="#58635B"/><path d="M6 20 C10 14 14 12 18 14 S26 8 34 10" fill="none" stroke="#6B3E1E"/><path d="M9 21 C13 17 16 16 19 17 S26 13 32 14" fill="none" stroke="#6B3E1E" stroke-width="1"/>'
};
function sbxIc(name) { return '<svg class="sk-ic" viewBox="0 0 40 27" aria-hidden="true" fill="none" stroke-width="1.6" stroke-linejoin="round">' + (SBX_BILD[name] || '') + '</svg>'; }
function sbxWzName(w) { var n = ''; SBX_DOCK.forEach(function (g) { g[1].forEach(function (x) { if (x[0] === w) n = x[1]; }); }); return n; }
function sbxUntenZeigen() {
  var u = $('sbx-unten-karte'), w = sbxWerkzeug, h;
  if (sbxPhasenOffen) { u.innerHTML = sbxPhasenKarte(); u.hidden = false; $('sbx-dock').hidden = true; $('sbx-fach').hidden = true; return; }
  if (w) {
    h = '<div class="sk-v-kopf">' + sbxIc(w) + '<div><b>' + esc(sbxWzName(w)) + '</b><small>' + esc(SBX_HILFE[w] || '') + '</small></div><button type="button" class="sk-v-x" data-sbx-fertig aria-label="Werkzeug schließen">✕</button></div>';
    if (SBX_FORMEN[w] || w in SBX_MALEN) {
      h += '<div class="seg sbx-seg">' + ['klein', 'mittel', 'gross'].map(function (k) {
        return '<label><input type="radio" name="sbx-pinsel" value="' + k + '"' + (k === sbxPinsel ? ' checked' : '') + '><span>' + { klein: 'Klein', mittel: 'Mittel', gross: 'Groß' }[k] + '</span></label>';
      }).join('') + '</div>';
    }
    if (w === 'zeichen') h += sbxZeichenFach();
    if (w === 'text' && sbxTextNeu) h += '<input type="text" class="sk-v-name" id="sbx-text-feld" maxlength="30" autocomplete="off" enterkeyhint="done" placeholder="z. B. Kahler Berg"><div class="sk-v-knoepfe"><button type="button" class="sk-v-knopf" data-sbx-text-abbr>Abbrechen</button><button type="button" class="sk-v-knopf primaer" data-sbx-text-ok>Setzen</button></div>';
    if (w === 'bewegen' && sbxAuswahl) {
      var a = sbxAuswahl, nm = a.art === 'zeichen' ? a.o.name || '' : a.art === 'text' ? a.o.text : '';
      if (a.art === 'zeichen' || a.art === 'text') h += '<input type="text" class="sk-v-name" id="sbx-name-feld" maxlength="30" autocomplete="off" enterkeyhint="done" placeholder="' + (a.art === 'zeichen' ? 'Name, z. B. 1./371' : 'Text') + '" value="' + esc(nm) + '">';
      else h += '<p class="sk-v-fach-hinweis">' + esc(a.art === 'linie' ? SBX_LINIE[a.o.art].name + ' gewählt. Ziehen verschiebt die ganze Linie.' : 'Beobachter gewählt. Ziehen verschiebt ihn.') + '</p>';
      h += '<div class="sk-v-knoepfe"><button type="button" class="sk-v-knopf gefahr" data-sbx-auswahl-weg>Löschen</button>' + (a.art === 'zeichen' || a.art === 'text' ? '<button type="button" class="sk-v-knopf primaer" data-sbx-name-ok>Name übernehmen</button>' : '') + '</div>';
    }
    if (w === 'lagekarte') h += sbxLagekarteKarte();
    if (w === 'beob' && sbxAkt.beob.length) h += '<div class="sk-v-knoepfe"><button type="button" class="sk-v-knopf" data-sbx-beob-weg>Alle Beobachter entfernen</button></div>';
    if (w === 'profil' && sbxPunkte.length > 1) h += sbxProfilSvg();
    if ((w === 'messen' || w === 'sichtlinie' || w === 'profil') && sbxPunkte.length) h += '<div class="sk-v-knoepfe"><button type="button" class="sk-v-knopf" data-sbx-punkte-weg>Neu beginnen</button></div>';
    u.innerHTML = h; u.hidden = false; $('sbx-dock').hidden = true; $('sbx-fach').hidden = true;
    return;
  }
  u.hidden = true; $('sbx-dock').hidden = false;
  $('sbx-dock').innerHTML = SBX_DOCK.map(function (g, i) {
    var bild = g[1][0][0].replace('*', '');
    return '<button type="button" class="sk-v-wahl" data-sbx-fach="' + i + '" aria-pressed="' + (sbxFach === i) + '">' + sbxIc(bild) + '<span>' + esc(g[0]) + '</span></button>';
  }).join('');
  var f = $('sbx-fach');
  if (sbxFach === null) { f.hidden = true; return; }
  f.hidden = false;
  f.innerHTML = SBX_DOCK[sbxFach][1].filter(function (x) { return x[0] !== '*karte' || sbxAkt.art === 'echt'; }).map(function (x) {
    var schalter = x[0].charAt(0) === '*', k = x[0].replace('*', ''), name = x[1];
    if (k === 'ueb') name += ' ' + sbxAkt.ueb + '×';
    if (k === 'zstil') name += ': ' + SBX_ZSTILE[sbxZStil];
    return '<button type="button" class="sk-v-wahl' + (schalter ? ' sbx-schalter' : '') + '" ' + (schalter ? 'data-sbx-schalter="' + k + '" aria-pressed="' + sbxSchalterAn(k) + '"' : 'data-sbx-wz="' + k + '"') + '>' + sbxIc(schalter && k === 'sperre' ? 'sperre_k' : k) + '<span>' + esc(name) + '</span></button>';
  }).join('');
}
function sbxZeichenFach() {
  var id = sbxFeind ? '6' : '3', setze = function (c) { return c.replace('X', id); };
  var gruppen = [], h0 = sbxHaeufigLaden();
  var oft = Object.keys(h0).sort(function (a, b) { return h0[b].n - h0[a].n || h0[b].t - h0[a].t; }).slice(0, 6).map(function (k) {
    var t = k.split('|'); return { name: h0[k].name, sidc: setze(t[0]), opt: JSON.parse(t[1] || '{}') };
  });
  if (oft.length) gruppen.push(['Häufig benutzt', oft]);
  SBX_ZEICHEN.forEach(function (g) { gruppen.push([g[0], g[1].map(function (z) { return { name: z[0], sidc: setze(z[1]), opt: {} }; })]); });
  var meine = (FAV.zeichen || []).map(function (z) { return { name: z.name, sidc: z.sidc, opt: z.opt || {}, meine: true }; });
  if (meine.length) gruppen.push(['Meine Zeichen', meine]);
  var alle = [];
  gruppen.forEach(function (g) { g[1].forEach(function (z) { z.gruppe = g[0]; alle.push(z); }); });
  sbxT.zeichenListe = alle;
  var h = '<div class="seg sbx-seg"><label><input type="radio" name="sbx-feind" value="0"' + (sbxFeind ? '' : ' checked') + '><span>Eigene</span></label><label><input type="radio" name="sbx-feind" value="1"' + (sbxFeind ? ' checked' : '') + '><span>Feind</span></label></div>';
  var vorher = '';
  h += '<div class="sk-v-fach sbx-zeichen-fach">' + alle.map(function (z, i) {
    var sel = sbxZeichenWahl && sbxZeichenWahl.sidc === z.sidc && JSON.stringify(sbxZeichenWahl.opt || {}) === JSON.stringify(z.opt);
    var kopf = z.gruppe !== vorher ? '<p class="sk-v-fach-hinweis sbx-z-gruppe">' + esc(z.gruppe) + '</p>' : ''; vorher = z.gruppe;
    return kopf + '<button type="button" class="sk-v-wahl" data-sbx-z="' + i + '" aria-pressed="' + !!sel + '"><span class="sk-v-bild">' + sbxZeichenSvg(z, 22) + '</span><span>' + esc(z.name) + '</span></button>';
  }).join('') + (meine.length ? '' : '<p class="sk-v-fach-hinweis">Unter „Militärische Symbole“ gespeicherte „Meine Zeichen“ erscheinen hier ebenfalls.</p>') + '</div>';
  return h;
}
var sbxPhasenOffen = false;
function sbxPhasenKarte() {
  var h = '<div class="sk-v-kopf"><div><b>Phasen</b><small>Jede Phase hat ihre eigenen Zeichen, Pfeile, Linien und Räume. Gelände und Beschriftungen gelten für alle.</small></div><button type="button" class="sk-v-x" data-sbx-ph-zu aria-label="Phasen schließen">✕</button></div>';
  h += '<div class="sbx-ph-liste">' + sbxAkt.phasen.map(function (p, i) {
    return '<button type="button" class="sk-v-wahl" data-sbx-ph-geh="' + i + '" aria-pressed="' + (i === sbxAkt.phase) + '"><span>' + (i + 1) + '. ' + esc(p.name) + '</span><small>' + p.zeichen.length + ' Zeichen · ' + p.linien.length + ' Linien</small></button>';
  }).join('') + '</div>';
  h += '<input type="text" class="sk-v-name" id="sbx-ph-name" maxlength="40" autocomplete="off" enterkeyhint="done" aria-label="Name der Phase" value="' + esc(sbxPh().name) + '">';
  h += '<div class="sk-v-knoepfe"><button type="button" class="sk-v-knopf gefahr" data-sbx-ph-weg' + (sbxAkt.phasen.length > 1 ? '' : ' disabled') + '>Phase löschen</button><button type="button" class="sk-v-knopf" data-sbx-ph-name-ok>Umbenennen</button><button type="button" class="sk-v-knopf primaer" data-sbx-ph-neu>+ Neue Phase</button></div>';
  h += '<div class="sk-v-knoepfe"><button type="button" class="sk-v-knopf sbx-pdf-knopf" data-sbx-pdf>Befehlsausgabe als PDF (' + sbxAkt.phasen.length + (sbxAkt.phasen.length === 1 ? ' Seite' : ' Seiten') + ')</button>' +
    '<button type="button" class="sk-v-knopf sbx-pdf-knopf" data-sbx-pptx>Als PowerPoint</button></div>';
  return h;
}

/* ===== Vorlagen ===== */
function sbxBuckel(h, cx, cz, hoch, br) {
  for (var j = 0; j < SBX_P; j++) for (var i = 0; i < SBX_P; i++) { var d = ((i - cx) * (i - cx) + (j - cz) * (j - cz)) / (br * br); h[sbxIdx(i, j)] += hoch * Math.exp(-d); }
}
function sbxFuellen(f, wert, test) { for (var j = 0; j < SBX_P; j++) for (var i = 0; i < SBX_P; i++) if (test(i, j)) f[sbxIdx(i, j)] = wert; }
function sbxG(i) { return i * SBX_W / SBX_N; }   // Gitter → Szene
function sbxVorlage(s, v, h, f) {
  var i, j;
  for (j = 0; j < SBX_P; j++) for (i = 0; i < SBX_P; i++) h[sbxIdx(i, j)] = 10 + Math.sin(i * 0.11) * 0.3 + Math.cos(j * 0.09 + 1) * 0.3;
  if (v === 'huegel') {
    sbxBuckel(h, 28, 26, 48, 13); sbxBuckel(h, 66, 20, 34, 11); sbxBuckel(h, 74, 66, 52, 15); sbxBuckel(h, 30, 74, 26, 12); sbxBuckel(h, 50, 46, 12, 9);
    sbxFuellen(f, 1, function (a, b) { return h[sbxIdx(a, b)] > 36 && sbxZufall(a >> 2, b >> 2, 5) > 0.15; });
    sbxFuellen(f, 3, function (a, b) { var d = Math.hypot(a - 50, b - 82); return d < 7 && sbxZufall(a, b, 2) > 0.2; });
    s.linien.push({ id: sbxId('l'), art: 'strasse', pts: [[0, sbxG(80)], [sbxG(30), sbxG(86)], [sbxG(50), sbxG(82)], [sbxG(70), sbxG(90)], [SBX_W, sbxG(92)]] });
    s.linien.push({ id: sbxId('l'), art: 'weg', pts: [[sbxG(50), sbxG(80)], [sbxG(48), sbxG(60)], [sbxG(52), sbxG(44)], [sbxG(46), sbxG(20)], [sbxG(44), 0]] });
    s.texte.push({ id: sbxId('t'), x: sbxG(28), z: sbxG(26), text: 'Kahler Berg' }, { id: sbxId('t'), x: sbxG(74), z: sbxG(66), text: 'Ostwald' });
  } else if (v === 'tal') {
    var mitte = function (b) { return 48 + 12 * Math.sin(b / 16); };
    for (j = 0; j < SBX_P; j++) for (i = 0; i < SBX_P; i++) { var d = (i - mitte(j)) / 24; h[sbxIdx(i, j)] = 10 + 55 * (1 - Math.exp(-d * d)) + 6 * Math.sin(j / 9) * Math.min(1, Math.abs(d)); }
    sbxFuellen(f, 1, function (a, b) { var d = Math.abs(a - mitte(b)); return d > 16 && sbxZufall(a >> 3, b >> 3, 1) > 0.3; });
    sbxFuellen(f, 3, function (a, b) { return Math.hypot(a - (mitte(b) + 7), b - 60) < 6 && sbxZufall(a, b, 4) > 0.25; });
    var fl = [], st = [];
    for (j = 0; j <= SBX_N; j += 4) { fl.push([sbxG(mitte(j)), sbxG(j)]); st.push([sbxG(mitte(j) + 7), sbxG(j)]); }
    s.linien.push({ id: sbxId('l'), art: 'fluss', pts: fl }, { id: sbxId('l'), art: 'strasse', pts: st });
    for (j = 0; j < SBX_P; j++) for (i = 0; i < SBX_P; i++) if (Math.abs(i - mitte(j)) < 1.5) h[sbxIdx(i, j)] -= 1.5;
    s.texte.push({ id: sbxId('t'), x: sbxG(mitte(60) + 9), z: sbxG(66), text: 'Talheim' }, { id: sbxId('t'), x: sbxG(mitte(20) - 30), z: sbxG(20), text: 'Westhang' });
  } else if (v === 'ort') {
    for (j = 0; j < SBX_P; j++) for (i = 0; i < SBX_P; i++) h[sbxIdx(i, j)] += (SBX_N - j) * 0.18;
    sbxBuckel(h, 78, 30, 22, 14);
    sbxFuellen(f, 3, function (a, b) { return a > 34 && a < 62 && b > 46 && b < 72 && !(Math.abs(a - 48) < 1.5 || Math.abs(b - 58) < 1.5) && sbxZufall(a, b, 3) > 0.15; });
    sbxFuellen(f, 1, function (a, b) { return b < 18 + 4 * Math.sin(a / 7) || (a > 70 && b < 40 && sbxZufall(a >> 2, b >> 2, 6) > 0.2); });
    sbxFuellen(f, 2, function (a, b) { return Math.hypot((a - 20) / 1.6, b - 78) < 5; });
    s.linien.push({ id: sbxId('l'), art: 'strasse', pts: [[sbxG(48), SBX_W], [sbxG(48), sbxG(58)], [sbxG(50), sbxG(30)], [sbxG(46), 0]] });
    s.linien.push({ id: sbxId('l'), art: 'strasse', pts: [[0, sbxG(60)], [sbxG(48), sbxG(58)], [SBX_W, sbxG(54)]] });
    s.linien.push({ id: sbxId('l'), art: 'weg', pts: [[sbxG(62), sbxG(66)], [sbxG(80), sbxG(70)], [sbxG(92), sbxG(84)]] });
    s.texte.push({ id: sbxId('t'), x: sbxG(48), z: sbxG(76), text: 'Neudorf' }, { id: sbxId('t'), x: sbxG(78), z: sbxG(30), text: 'Windkuppe' });
  }
}

/* ===== Ablage, Öffnen, Schließen ===== */
function sbxNeu(art, vorlage, daten) {
  var h = new Float32Array(SBX_P * SBX_P), f = new Uint8Array(SBX_P * SBX_P);
  var s = { id: sbxId('sbx'), name: '', art: art, datum: new Date().toISOString(), km: 1, basis: 0, ueb: 2, linien: [], texte: [], beob: [], phasen: [{ name: 'Phase 1', zeichen: [], linien: [] }], phase: 0, raster: true, hoehenlinien: false };
  if (daten) {
    h = daten.h; s.km = daten.km; s.basis = daten.basis; s.geo = daten.geo; s.karte = true; s.hoehenlinien = true; s.name = daten.name;
    if (daten.osm) { f = daten.osm.f; s.linien = daten.osm.linien; s.gebaeude = daten.osm.gebaeude; s.texte = daten.osm.texte; s.karte = false; }
  }
  else sbxVorlage(s, vorlage || 'eben', h, f);
  s.name = s.name || (vorlage && vorlage !== 'eben' ? SBX_VORLAGEN[vorlage][0] : 'Sandkasten ' + (SBX.liste.length + 1));
  s.h = sbxB64(sbxHoehenAlsDm(h)); s.f = sbxB64(f);
  sbxNormalisieren(s);
  SBX.liste.unshift(s); sbxSpeichern();
  return s;
}
function sbxSichern() {
  if (!sbxAkt) return;
  sbxAkt.h = sbxB64(sbxHoehenAlsDm(sbxH)); sbxAkt.f = sbxB64(sbxF); sbxAkt.datum = new Date().toISOString();
  if (!sbxSpeichern()) sbxMeldung('Speicher voll: Der Sandkasten konnte nicht gesichert werden.');
}
function sbxOeffnen(id) {
  var s = SBX.liste.filter(function (x) { return x.id === id; })[0]; if (!s) return;
  $('sbx-laden').hidden = false; $('sbx-meldung-ablage').textContent = '';
  Promise.all([ladeThree(), ladeMilsymbol().catch(function () {})]).then(function () {
    $('sbx-laden').hidden = true;
    sbxAkt = sbxNormalisieren(s);
    var dm = sbxAusB64(s.h, Int16Array, SBX_P * SBX_P); sbxH = new Float32Array(dm.length); for (var i = 0; i < dm.length; i++) sbxH[i] = dm[i] / 10;
    sbxF = sbxAusB64(s.f, Uint8Array, SBX_P * SBX_P);
    sbxVerlauf = []; $('sbx-zurueck').disabled = true;
    sbxWerkzeug = null; sbxFach = null; sbxAuswahl = null; sbxPunkte = []; sbxPhasenOffen = false; sbxTextNeu = null;
    $('sbx-voll').hidden = false; document.documentElement.classList.add('sk-voll');
    $('sbx-titel').textContent = s.name + ' · ' + s.km + ' × ' + s.km + ' km';
    $('sbx-quelle').hidden = s.art !== 'echt';
    if (!sbxT) sbxSzeneBauen(); else sbxGroesse();
    sbxT.gelaende.material.map = null; sbxT.gelaende.material.needsUpdate = true;
    sbxAnsichtZuruecksetzen(false);
    sbxAllesAktualisieren(); sbxLeeren(sbxT.hilfe); sbxPhaseZeigen(); sbxUntenZeigen();
    if (s.art === 'echt') sbxKarteAnwenden();
    if (location.hash !== '#sandkasten') history.replaceState(null, '', '#sandkasten');
    sbxMeldung('Ein Finger dreht, zwei Finger zoomen und verschieben.');
  }, function () {
    $('sbx-laden').hidden = true;
    $('sbx-meldung-ablage').textContent = '3D-Darstellung konnte nicht geladen werden. Bitte die Verbindung prüfen.';
  });
}
function sbxVorschaubild() {
  try {
    sbxKameraSetzen(); sbxT.renderer.render(sbxT.scene, sbxT.cam);
    var q = sbxT.renderer.domElement, c = document.createElement('canvas'), w = 240, h = Math.round(w * 0.62);
    c.width = w; c.height = h;
    var s = Math.max(w / q.width, h / q.height), sw = w / s, sh = h / s;
    c.getContext('2d').drawImage(q, (q.width - sw) / 2, (q.height - sh) / 2, sw, sh, 0, 0, w, h);
    return c.toDataURL('image/jpeg', 0.72);
  } catch (e) { return ''; }
}
function sbxSchliessen() {
  if ($('sbx-voll').hidden) return;
  sbxVorStopp();
  if (sbxAkt) { sbxStrich = null; sbxAkt.bild = sbxVorschaubild(); sbxSichern(); }
  $('sbx-voll').hidden = true; document.documentElement.classList.remove('sk-voll');
  sbxAkt = null; sbxSicht = null;
  sbxAblageZeigen();
}
function sbxDatum(iso) { try { return new Date(iso).toLocaleDateString('de-DE'); } catch (e) { return ''; } }
function sbxAblageZeigen() {
  $('sbx-ablage').hidden = false; $('sbx-arten').hidden = true; $('sbx-echt').hidden = true;
  $('sbx-anz').textContent = SBX.liste.length ? '(' + SBX.liste.length + ')' : '';
  $('sbx-leer').hidden = SBX.liste.length > 0;
  $('sbx-liste').innerHTML = SBX.liste.map(function (s) {
    var n = s.phasen.reduce(function (a, p) { return a + p.zeichen.length; }, 0);
    return '<div class="sk-eintrag"><button type="button" class="sk-oeffnen" data-sbx-auf="' + s.id + '" aria-label="Sandkasten öffnen: ' + esc(s.name) + '">' +
      (s.bild ? '<img class="sk-mini sbx-mini" src="' + s.bild + '" alt="">' : '<span class="sk-mini sbx-mini sbx-mini-leer" aria-hidden="true"></span>') +
      '<span class="sk-eintrag-text"><b>' + esc(s.name) + '</b><small>' + esc(SBX_ARTEN[s.art].name) + ' · ' + s.km + ' × ' + s.km + ' km</small><small>' +
      esc(sbxDatum(s.datum)) + ' · ' + s.phasen.length + (s.phasen.length === 1 ? ' Phase' : ' Phasen') + ' · ' + n + ' Zeichen</small></span></button>' +
      '<div class="sk-eintrag-knoepfe"><button type="button" class="knopf sekundaer" data-sbx-name="' + s.id + '">Umbenennen</button><button type="button" class="knopf sekundaer" data-sbx-teilen="' + s.id + '">Teilen</button><button type="button" class="knopf sekundaer" data-sbx-weg="' + s.id + '">Löschen</button></div></div>';
  }).join('');
}
var sbxArtSchritt = null;
function sbxArtenZeigen(art) {
  sbxArtSchritt = art || null;
  $('sbx-ablage').hidden = true; $('sbx-arten').hidden = false; $('sbx-echt').hidden = true;
  if (art === 'frei') {
    $('sbx-arten-titel').textContent = 'Womit möchtest du anfangen?';
    $('sbx-arten-liste').innerHTML = Object.keys(SBX_VORLAGEN).map(function (k) {
      return '<button type="button" class="sk-art" data-sbx-vorlage="' + k + '">' + sbxIc({ eben: 'ebnen', huegel: 'huegel', tal: 'fluss', ort: 'ort' }[k]) + '<span><b>' + esc(SBX_VORLAGEN[k][0]) + '</b><small>' + esc(SBX_VORLAGEN[k][1]) + '</small></span></button>';
    }).join('');
    return;
  }
  $('sbx-arten-titel').textContent = 'Wie soll das Gelände entstehen?';
  $('sbx-arten-liste').innerHTML = Object.keys(SBX_ARTEN).map(function (k) {
    var a = SBX_ARTEN[k];
    return '<button type="button" class="sk-art" data-sbx-art="' + k + '">' + sbxIc(k === 'frei' ? 'huegel' : 'echt') + '<span><b>' + esc(a.name) + '</b><small>' + esc(a.text) + '</small></span></button>';
  }).join('');
}
function zeigeSandkasten() { if ($('sbx-voll').hidden && $('sbx-echt').hidden) sbxAblageZeigen(); }

/* ===== Teilen als Datei, Datei öffnen ===== */
function sbxDateiname(s) {
  return (s.name || 'sandkasten').toLowerCase().replace(/[äöüß]/g, function (c) { return { 'ä': 'ae', 'ö': 'oe', 'ü': 'ue', 'ß': 'ss' }[c]; }).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'sandkasten';
}
function sbxTeilen(s) {
  var daten = JSON.parse(JSON.stringify(s)); delete daten.bild;
  var text = JSON.stringify({ meinkamerad: 'sandkasten', version: 1, sandkasten: daten });
  var name = sbxDateiname(s) + '.sandkasten.json', blob = new Blob([text], { type: 'application/json' });
  var datei = null;
  try { datei = new File([blob], name, { type: 'application/json' }); } catch (e) { /* ältere Browser */ }
  if (datei && navigator.canShare && navigator.canShare({ files: [datei] })) {
    navigator.share({ files: [datei], title: s.name }).catch(function () { /* abgebrochen */ });
  } else msLaden(blob, name);
}
// Sandkasten aus Datei oder geteiltem Link übernehmen (als neuer Eintrag), gibt ihn zurück
function sbxUebernehmen(d) {
  if (!d || typeof d.h !== 'string') throw new Error('kein Sandkasten');
  var s = JSON.parse(JSON.stringify(d));
  s.id = sbxId('sbx'); s.datum = new Date().toISOString(); delete s.bild;
  sbxNormalisieren(s);
  SBX.liste.unshift(s);
  if (!sbxSpeichern()) { SBX.liste.shift(); throw Object.assign(new Error('Speicher voll: Der Sandkasten konnte nicht übernommen werden.'), { nutzer: true }); }
  return s;
}
function sbxTeilenDaten(s) { var d = JSON.parse(JSON.stringify(s)); delete d.bild; return d; }
// Weitergeben: Link, Einbetten, Datei; PowerPoint nur im geöffneten Sandkasten (braucht die 3D-Ansicht)
function sbxWeitergeben(s) {
  var offen = sbxAkt && sbxAkt.id === s.id && sbxT;
  if (offen) sbxSichern();
  weitergeben({
    typ: 'sandkasten', name: s.name,
    daten: function () { return sbxTeilenDaten(s); },
    datei: function () { sbxTeilen(s); },
    pptx: offen ? function () { return { dateiname: sbxDateiname(s) + '-befehlsausgabe', seiten: sbxSeiten(true) }; } : null,
    pptxHinweis: offen ? 'Eine Folie je Phase in der aktuellen Ansicht, wie bei der Befehlsausgabe als PDF.' : 'Öffne den Sandkasten und tippe oben auf „Weitergeben“, dann kannst du ihn als PowerPoint speichern (eine Folie je Phase).'
  });
}
function sbxEinlesen(datei) {
  var r = new FileReader();
  r.onload = function () {
    var m = $('sbx-meldung-ablage');
    try {
      var d = JSON.parse(r.result), s = sbxUebernehmen(d && d.meinkamerad === 'sandkasten' ? d.sandkasten : null);
      sbxAblageZeigen(); m.textContent = '„' + s.name + '“ übernommen.';
    } catch (e) { m.textContent = e && e.nutzer ? e.message : 'Diese Datei ist kein Sandkasten von MeinKamerad.'; }
  };
  r.readAsText(datei);
}

/* ===== Echtes Gelände ===== */
var SBX_HOEHEN_URL = 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png';
var SBX_KARTE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
var sbxEchtKarte = null, sbxEchtRahmen = null, sbxEchtKm = 1;
function sbxKachelXY(lat, lon, z) {
  var n = Math.pow(2, z), x = (lon + 180) / 360 * n, r = lat * Math.PI / 180;
  return { x: x, y: (1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * n };
}
function sbxBox(lat, lon, km) {
  var dLat = km * 500 / 111320, dLon = km * 500 / (111320 * Math.cos(lat * Math.PI / 180));
  return { n: lat + dLat, s: lat - dLat, w: lon - dLon, o: lon + dLon };
}
function sbxBildLaden(url) {
  return new Promise(function (ok, fehler) {
    var im = new Image(); im.crossOrigin = 'anonymous';
    im.onload = function () { ok(im); }; im.onerror = function () { fehler(new Error(url)); };
    im.src = url;
  });
}
// Kacheln für den Ausschnitt in ein Bild zusammensetzen: liefert Leinwand und Umrechnung lat/lon → Pixel
function sbxKachelnLaden(vorlage, box, z) {
  var a = sbxKachelXY(box.n, box.w, z), b = sbxKachelXY(box.s, box.o, z);
  var x0 = Math.floor(a.x), x1 = Math.floor(b.x), y0 = Math.floor(a.y), y1 = Math.floor(b.y), jobs = [];
  var c = document.createElement('canvas'); c.width = (x1 - x0 + 1) * 256; c.height = (y1 - y0 + 1) * 256;
  var k = c.getContext('2d');
  for (var x = x0; x <= x1; x++) for (var y = y0; y <= y1; y++) (function (x, y) {
    jobs.push(sbxBildLaden(vorlage.replace('{z}', z).replace('{x}', x).replace('{y}', y)).then(function (im) { k.drawImage(im, (x - x0) * 256, (y - y0) * 256); }));
  })(x, y);
  return Promise.all(jobs).then(function () {
    return { canvas: c, px: function (lat, lon) { var p = sbxKachelXY(lat, lon, z); return { x: (p.x - x0) * 256, y: (p.y - y0) * 256 }; } };
  });
}
function sbxHoehenZoom(km) { return km === 1 ? 14 : km === 2 ? 13 : 12; }
function sbxEchtLaden(lat, lon, km) {
  var box = sbxBox(lat, lon, km), z = sbxHoehenZoom(km);
  return sbxKachelnLaden(SBX_HOEHEN_URL, box, z).then(function (t) {
    var w = t.canvas.width, d = t.canvas.getContext('2d').getImageData(0, 0, w, t.canvas.height).data;
    var hoehe = function (px, py) {
      px = Math.max(0, Math.min(w - 1, px)); py = Math.max(0, Math.min(t.canvas.height - 1, py));
      var o = (Math.round(py) * w + Math.round(px)) * 4; return d[o] * 256 + d[o + 1] + d[o + 2] / 256 - 32768;
    };
    var h = new Float32Array(SBX_P * SBX_P), lo = Infinity;
    for (var j = 0; j < SBX_P; j++) for (var i = 0; i < SBX_P; i++) {
      var la = box.n + (box.s - box.n) * j / SBX_N, lo2 = box.w + (box.o - box.w) * i / SBX_N, p = t.px(la, lo2);
      var fx = p.x - Math.floor(p.x), fy = p.y - Math.floor(p.y), x = Math.floor(p.x), y = Math.floor(p.y);
      var v = (hoehe(x, y) * (1 - fx) + hoehe(x + 1, y) * fx) * (1 - fy) + (hoehe(x, y + 1) * (1 - fx) + hoehe(x + 1, y + 1) * fx) * fy;
      if (!isFinite(v) || v < -500) v = 0;
      h[sbxIdx(i, j)] = v; lo = Math.min(lo, v);
    }
    return { h: h, basis: Math.floor(lo) - 5 * km };
  });
}
function sbxKarteAnwenden() {
  var mat = sbxT.gelaende.material, s = sbxAkt;
  if (!s.karte || !s.geo) { if (mat.map) { mat.map = null; mat.needsUpdate = true; } sbxGelaendeAktualisieren(); return; }
  var box = sbxBox(s.geo.lat, s.geo.lon, s.km), z = sbxHoehenZoom(s.km) + 2;
  sbxMeldung('Kartenbild wird geladen …');
  sbxKachelnLaden(SBX_KARTE_URL, box, z).then(function (t) {
    if (sbxAkt !== s || !s.karte) return;
    var a = t.px(box.n, box.w), b = t.px(box.s, box.o), c = document.createElement('canvas'); c.width = 1024; c.height = 1024;
    c.getContext('2d').drawImage(t.canvas, a.x, a.y, b.x - a.x, b.y - a.y, 0, 0, 1024, 1024);
    var tex = new sbxT.T.CanvasTexture(c); tex.anisotropy = 8;
    if ('colorSpace' in tex) tex.colorSpace = sbxT.T.SRGBColorSpace; else tex.encoding = sbxT.T.sRGBEncoding;
    if (mat.map) mat.map.dispose();
    mat.map = tex; mat.needsUpdate = true; sbxGelaendeAktualisieren();
    sbxMeldung('Kartenbild: © OpenStreetMap-Mitwirkende');
  }, function () { sbxMeldung('Kartenbild konnte nicht geladen werden. Bitte die Verbindung prüfen.'); });
}
/* ===== Karteninhalte aus OpenStreetMap (Overpass) übernehmen ===== */
// Erst private.coffee (ohne Rate-Limit), dann der Hauptserver von FOSSGIS. Jede Teilabfrage wird einzeln geholt,
// damit eine überlastete Teilabfrage (z. B. Gebäude) nicht Straßen und Wald mitreißt.
var SBX_OVERPASS = ['https://overpass.private.coffee/api/interpreter', 'https://overpass-api.de/api/interpreter'];
var SBX_OVERPASS_WARTEN = 45000;   // ms je Server, danach den nächsten versuchen
var SBX_STRASSE = /^(motorway|trunk|primary|secondary|tertiary|unclassified|residential|living_street|motorway_link|trunk_link|primary_link|secondary_link|tertiary_link|service)$/;
var SBX_WEG = /^(track|path|footway|bridleway|cycleway)$/;
// Teilabfragen: [Name für Meldungen, Overpass-QL]
function sbxOsmAbfrage(b, opt) {
  var bb = '(' + [b.s, b.w, b.n, b.o].map(function (v) { return v.toFixed(5); }).join(',') + ')', kopf = '[out:json][timeout:60];', teile = [];
  var linien = [];
  if (opt.strassen) linien.push('way["highway"]' + bb + ';');
  if (opt.bahn) linien.push('way["railway"~"^(rail|light_rail|narrow_gauge)$"]' + bb + ';');
  if (opt.wasser) linien.push('way["waterway"~"^(river|stream|canal|ditch|drain)$"]' + bb + ';');
  if (linien.length) teile.push([opt.strassen ? 'Straßen und Wege' : opt.bahn ? 'Bahnlinien' : 'Bäche und Flüsse', kopf + '(' + linien.join('') + ');out geom;']);
  if (opt.wald) teile.push(['Wald', kopf + '(way["landuse"="forest"]' + bb + ';way["natural"="wood"]' + bb + ';relation["landuse"="forest"]' + bb + ';relation["natural"="wood"]' + bb + ';);out geom;']);
  if (opt.wasser) teile.push(['Seen und Teiche', kopf + '(way["natural"="water"]' + bb + ';relation["natural"="water"]' + bb + ';way["landuse"="reservoir"]' + bb + ';);out geom;']);
  if (opt.gebaeude) teile.push(['Gebäude', kopf + 'way["building"]' + bb + ';out geom 4000;']);
  if (opt.namen) teile.push(['Ortsnamen', kopf + '(node["place"~"^(city|town|village|hamlet|suburb|isolated_dwelling|locality)$"]["name"]' + bb + ';node["natural"="peak"]["name"]' + bb + ';);out;']);
  return teile;
}
// Eine Abfrage, bei Fehler, Zeitüberschreitung oder „Query timed out“ (kommt mit Status 200!) der nächste Server
function sbxOverpass(q) {
  var i = 0;
  var versuch = function () {
    var ctrl = window.AbortController ? new AbortController() : null, uhr = ctrl ? setTimeout(function () { ctrl.abort(); }, SBX_OVERPASS_WARTEN) : null;
    return fetch(SBX_OVERPASS[i], { method: 'POST', body: 'data=' + encodeURIComponent(q), headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, signal: ctrl ? ctrl.signal : undefined })
      .then(function (r) { if (!r.ok) throw new Error('Overpass ' + r.status); return r.json(); })
      .then(function (d) {
        clearTimeout(uhr);
        if (d && d.remark && /error|timed out|out of memory/i.test(d.remark)) throw new Error('Overpass: ' + d.remark);
        return (d && d.elements) || [];
      })
      .catch(function (e) { clearTimeout(uhr); i++; if (i < SBX_OVERPASS.length) return versuch(); throw e; });
  };
  return versuch();
}
// Alle Teile nacheinander laden; Ergebnis { osm, fehlt: [Namen] }. Schlägt alles fehl: Fehler
function sbxOsmLaden(box, km, opt, fortschritt) {
  var teile = sbxOsmAbfrage(box, opt), alle = [], fehlt = [], gesehen = {}, kette = Promise.resolve();
  teile.forEach(function (t, n) {
    kette = kette.then(function () {
      if (fortschritt) fortschritt(t[0], n + 1, teile.length);
      return sbxOverpass(t[1]).then(function (el) {
        el.forEach(function (e) { var k = e.type + e.id; if (!gesehen[k]) { gesehen[k] = 1; alle.push(e); } });   // doppelte Treffer nur einmal
      }, function () { fehlt.push(t[0]); });
    });
  });
  return kette.then(function () {
    if (teile.length && fehlt.length === teile.length) throw new Error('Overpass nicht erreichbar');
    return { osm: sbxOsmUmsetzen(alle, box, km), fehlt: fehlt };
  });
}
// Liniensegment am Kasten abschneiden (Liang-Barsky), Ergebnis in Teilstücken
function sbxKappen(pts) {
  var teile = [], akt = [];
  var rein = function (a, b) {
    var t0 = 0, t1 = 1, dx = b[0] - a[0], dz = b[1] - a[1], pq = [[-dx, a[0]], [dx, SBX_W - a[0]], [-dz, a[1]], [dz, SBX_W - a[1]]];
    for (var i = 0; i < 4; i++) {
      var pp = pq[i][0], qq = pq[i][1];
      if (pp === 0) { if (qq < 0) return null; continue; }
      var r = qq / pp;
      if (pp < 0) { if (r > t1) return null; if (r > t0) t0 = r; } else { if (r < t0) return null; if (r < t1) t1 = r; }
    }
    return [[a[0] + dx * t0, a[1] + dz * t0], [a[0] + dx * t1, a[1] + dz * t1], t1 < 1];
  };
  for (var i = 0; i < pts.length - 1; i++) {
    var c = rein(pts[i], pts[i + 1]);
    if (!c) { if (akt.length > 1) teile.push(akt); akt = []; continue; }
    if (!akt.length) akt.push(c[0]);
    akt.push(c[1]);
    if (c[2]) { teile.push(akt); akt = []; }
  }
  if (akt.length > 1) teile.push(akt);
  // Punkte ausdünnen: Abstand mindestens 0,4 Einheiten
  return teile.map(function (t) {
    var o = [t[0]];
    for (var k = 1; k < t.length; k++) { var l = o[o.length - 1]; if (k === t.length - 1 || Math.hypot(t[k][0] - l[0], t[k][1] - l[1]) > 0.4) o.push(t[k]); }
    return o.map(function (q) { return [Math.round(q[0] * 10) / 10, Math.round(q[1] * 10) / 10]; });
  }).filter(function (t) { return t.length > 1; });
}
// Wege einer Relation zu geschlossenen Ringen zusammensetzen
function sbxRinge(wege) {
  var ringe = [], offen = wege.map(function (w) { return w.slice(); }).filter(function (w) { return w.length > 1; });
  var gleich = function (a, b) { return Math.abs(a[0] - b[0]) < 1e-6 && Math.abs(a[1] - b[1]) < 1e-6; };
  while (offen.length) {
    var r = offen.shift(), weiter = true;
    while (!gleich(r[0], r[r.length - 1]) && weiter) {
      weiter = false;
      for (var i = 0; i < offen.length; i++) {
        var w = offen[i], ende = r[r.length - 1];
        if (gleich(w[0], ende)) r = r.concat(w.slice(1));
        else if (gleich(w[w.length - 1], ende)) r = r.concat(w.slice(0, -1).reverse());
        else continue;
        offen.splice(i, 1); weiter = true; break;
      }
    }
    if (r.length > 3) ringe.push(r);
  }
  return ringe;
}
function sbxInPoly(x, z, poly) {
  var drin = false;
  for (var i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    var a = poly[i], b = poly[j];
    if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) drin = !drin;
  }
  return drin;
}
// Fläche auf die Höhenpunkte malen (Löcher werden wieder freigestellt)
function sbxPolyMalen(f, aussen, innen, wert) {
  aussen.forEach(function (poly) {
    var x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    poly.forEach(function (q) { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); z0 = Math.min(z0, q[1]); z1 = Math.max(z1, q[1]); });
    var zelle = SBX_W / SBX_N;
    for (var j = Math.max(0, Math.floor(z0 / zelle)); j <= Math.min(SBX_N, Math.ceil(z1 / zelle)); j++)
      for (var i = Math.max(0, Math.floor(x0 / zelle)); i <= Math.min(SBX_N, Math.ceil(x1 / zelle)); i++) {
        var x = i * zelle, z = j * zelle;
        if (sbxInPoly(x, z, poly) && !innen.some(function (h) { return sbxInPoly(x, z, h); })) f[sbxIdx(i, j)] = wert;
      }
  });
}
function sbxOsmUmsetzen(el, box, km) {
  var f = new Uint8Array(SBX_P * SBX_P), linien = [], gebaeude = [], texte = [];
  var xy = function (g) { return [(g.lon - box.w) / (box.o - box.w) * SBX_W, (box.n - g.lat) / (box.n - box.s) * SBX_W]; };
  var flaechen = { 1: [], 2: [] };
  var flaecheArt = function (t) { return t.landuse === 'forest' || t.natural === 'wood' ? 1 : t.natural === 'water' || t.landuse === 'reservoir' ? 2 : 0; };
  el.forEach(function (e) {
    var t = e.tags || {};
    if (e.type === 'way' && e.geometry) {
      var pts = e.geometry.map(xy), art = flaecheArt(t);
      if (t.building) {
        if (pts.length < 4) return;
        // Ausrichtung an der längsten Kante, Länge und Breite über die Projektion der Eckpunkte
        var lang = 0, wnk = 0, cx = 0, cz = 0;
        for (var i = 0; i < pts.length - 1; i++) {
          var dx = pts[i + 1][0] - pts[i][0], dz = pts[i + 1][1] - pts[i][1], l = Math.hypot(dx, dz);
          if (l > lang) { lang = l; wnk = Math.atan2(dz, dx); }
          cx += pts[i][0]; cz += pts[i][1];
        }
        cx /= pts.length - 1; cz /= pts.length - 1;
        if (cx < 0 || cz < 0 || cx > SBX_W || cz > SBX_W) return;
        var ux = Math.cos(wnk), uz = Math.sin(wnk), lo = Infinity, hi = -Infinity, lo2 = Infinity, hi2 = -Infinity;
        pts.forEach(function (q) { var a = (q[0] - cx) * ux + (q[1] - cz) * uz, b = -(q[0] - cx) * uz + (q[1] - cz) * ux; lo = Math.min(lo, a); hi = Math.max(hi, a); lo2 = Math.min(lo2, b); hi2 = Math.max(hi2, b); });
        var L = hi - lo, B = hi2 - lo2;
        if (L * B * km * km * 100 < 25) return;   // kleiner als 25 m²: Schuppen, Garage
        gebaeude.push([cx, cz, L, B, wnk].map(function (v) { return Math.round(v * 100) / 100; }));
        return;
      }
      if (art && pts.length > 3 && pts[0][0] === pts[pts.length - 1][0] && pts[0][1] === pts[pts.length - 1][1]) { flaechen[art].push({ aussen: [pts], innen: [] }); return; }
      var lart = t.highway ? (SBX_STRASSE.test(t.highway) ? 'strasse' : SBX_WEG.test(t.highway) && (km < 4 || t.highway === 'track') ? 'weg' : null)
        : t.railway ? 'bahn' : t.waterway ? 'fluss' : null;
      if (!lart || (t.highway === 'service' && km > 1)) return;
      sbxKappen(pts).forEach(function (teil) { linien.push({ id: sbxId('l'), art: lart, pts: teil }); });
    } else if (e.type === 'relation' && e.members) {
      var a2 = flaecheArt(t); if (!a2) return;
      var aus = e.members.filter(function (m) { return m.role !== 'inner' && m.geometry; }).map(function (m) { return m.geometry.map(xy); });
      var inn = e.members.filter(function (m) { return m.role === 'inner' && m.geometry; }).map(function (m) { return m.geometry.map(xy); });
      flaechen[a2].push({ aussen: sbxRinge(aus), innen: sbxRinge(inn) });
    } else if (e.type === 'node' && t.name) {
      var q = xy(e); if (q[0] < 2 || q[1] < 2 || q[0] > SBX_W - 2 || q[1] > SBX_W - 2) return;
      var text = t.natural === 'peak' ? t.name + (t.ele ? ' (' + Math.round(parseFloat(t.ele)) + ')' : '') : t.name;
      texte.push({ id: sbxId('t'), x: Math.round(q[0] * 10) / 10, z: Math.round(q[1] * 10) / 10, text: text.slice(0, 30), rang: t.place === 'city' || t.place === 'town' ? 0 : t.place === 'village' ? 1 : t.natural === 'peak' ? 2 : 3 });
    }
  });
  flaechen[1].forEach(function (x) { sbxPolyMalen(f, x.aussen, x.innen, 1); });
  flaechen[2].forEach(function (x) { sbxPolyMalen(f, x.aussen, x.innen, 2); });
  // Gebäude verdecken beim Sichtbereich wie Häuser
  gebaeude.forEach(function (g) { var i = Math.round(g[0] / SBX_W * SBX_N), j = Math.round(g[1] / SBX_W * SBX_N); if (f[sbxIdx(i, j)] !== 2) f[sbxIdx(i, j)] = 3; });
  texte.sort(function (a, b) { return a.rang - b.rang; });
  texte = texte.slice(0, 14).map(function (t) { delete t.rang; return t; });
  return { f: f, linien: linien.slice(0, 1500), gebaeude: gebaeude.slice(0, 4000), texte: texte };
}
function sbxEchtZeigen() {
  $('sbx-ablage').hidden = true; $('sbx-arten').hidden = true; $('sbx-echt').hidden = false; $('sbx-echt-meldung').textContent = '';
  ladeLeaflet().then(function () {
    if (!sbxEchtKarte) {
      sbxEchtKarte = L.map('sbx-echt-karte', { zoomControl: true, attributionControl: true });
      sbxEchtKarte.attributionControl.setPrefix('');
      L.tileLayer(LAGE_KARTEN.topo.url, { maxZoom: LAGE_KARTEN.topo.max, subdomains: 'abc', attribution: LAGE_KARTEN.topo.quelle }).addTo(sbxEchtKarte);
      sbxEchtKarte.setView([50.3, 7.6], 12);
      sbxEchtKarte.on('move', sbxEchtRahmenSetzen);
    } else sbxEchtKarte.invalidateSize();
    sbxEchtRahmenSetzen();
  }, function () { $('sbx-echt-meldung').textContent = 'Die Karte konnte nicht geladen werden. Bitte die Verbindung prüfen.'; });
}
function sbxEchtRahmenSetzen() {
  if (!sbxEchtKarte) return;
  var c = sbxEchtKarte.getCenter(), b = sbxBox(c.lat, c.lng, sbxEchtKm), gr = [[b.s, b.w], [b.n, b.o]];
  if (!sbxEchtRahmen) sbxEchtRahmen = L.rectangle(gr, { color: '#B3261E', weight: 3, fill: true, fillOpacity: 0.08, interactive: false }).addTo(sbxEchtKarte);
  else sbxEchtRahmen.setBounds(gr);
}

/* ===== Ereignisse ===== */
$('sbx-neu').addEventListener('click', function () { sbxArtenZeigen(); });
$('sbx-arten-zurueck').addEventListener('click', function () { if (sbxArtSchritt) sbxArtenZeigen(); else sbxAblageZeigen(); });
$('sbx-arten-liste').addEventListener('click', function (ev) {
  var b = ev.target.closest('button'); if (!b) return;
  if (b.hasAttribute('data-sbx-art')) { var a = b.getAttribute('data-sbx-art'); if (a === 'frei') sbxArtenZeigen('frei'); else sbxEchtZeigen(); return; }
  if (b.hasAttribute('data-sbx-vorlage')) { var s = sbxNeu('frei', b.getAttribute('data-sbx-vorlage')); sbxAblageZeigen(); sbxOeffnen(s.id); }
});
$('sbx-datei').addEventListener('click', function () { $('sbx-datei-wahl').click(); });
$('sbx-datei-wahl').addEventListener('change', function () { var d = this.files && this.files[0]; if (d) sbxEinlesen(d); this.value = ''; });
$('sbx-liste').addEventListener('click', function (ev) {
  var b = ev.target.closest('button'); if (!b) return;
  if (b.hasAttribute('data-sbx-auf')) { sbxOeffnen(b.getAttribute('data-sbx-auf')); return; }
  var id = b.getAttribute('data-sbx-name') || b.getAttribute('data-sbx-weg') || b.getAttribute('data-sbx-teilen'), s = SBX.liste.filter(function (x) { return x.id === id; })[0];
  if (!s) return;
  if (b.hasAttribute('data-sbx-teilen')) { sbxWeitergeben(s); return; }
  if (b.hasAttribute('data-sbx-name')) {
    inlineAbfrage(b.parentNode, { text: 'Neuer Name', wert: s.name, ok: 'Speichern', fertig: function (t) { t = (t || '').trim(); if (t) { s.name = t.slice(0, 40); sbxSpeichern(); } sbxAblageZeigen(); } });
  } else {
    inlineAbfrage(b.parentNode, { text: '„' + s.name + '“ wirklich löschen?', ok: 'Löschen', gefahr: true, fertig: function () { SBX.liste = SBX.liste.filter(function (x) { return x.id !== id; }); sbxSpeichern(); sbxAblageZeigen(); } });
  }
});
$('sbx-echt-km').addEventListener('change', function (ev) { sbxEchtKm = +ev.target.value; sbxEchtRahmenSetzen(); });
$('sbx-echt-zurueck').addEventListener('click', function () { sbxArtenZeigen(); });
$('sbx-echt-hier').addEventListener('click', function () {
  if (!navigator.geolocation) { $('sbx-echt-meldung').textContent = 'Der Standort ist in diesem Browser nicht verfügbar.'; return; }
  navigator.geolocation.getCurrentPosition(function (p) { sbxEchtKarte.setView([p.coords.latitude, p.coords.longitude], 14); },
    function () { $('sbx-echt-meldung').textContent = 'Der Standort konnte nicht ermittelt werden.'; }, { timeout: 10000 });
});
$('sbx-echt-suche').addEventListener('submit', function (ev) {
  ev.preventDefault();
  var q = $('sbx-echt-ort').value.trim(), m = $('sbx-echt-meldung'); if (!q || !sbxEchtKarte) return;
  m.textContent = 'Suche …';
  fetch('https://nominatim.openstreetmap.org/search?format=json&limit=1&accept-language=de&q=' + encodeURIComponent(q)).then(function (r) { return r.json(); }).then(function (d) {
    if (!d || !d.length) { m.textContent = 'Kein Ort gefunden.'; return; }
    m.textContent = d[0].display_name.split(',').slice(0, 3).join(','); sbxEchtKarte.setView([+d[0].lat, +d[0].lon], 14);
  }, function () { m.textContent = 'Die Suche ist gerade nicht erreichbar.'; });
});
$('sbx-echt-laden').addEventListener('click', function () {
  var c = sbxEchtKarte && sbxEchtKarte.getCenter(), m = $('sbx-echt-meldung'), knopf = this; if (!c) return;
  knopf.disabled = true; m.textContent = 'Höhendaten werden geladen …';
  var opt = {}, irgendwas = false;
  ['strassen', 'bahn', 'wald', 'wasser', 'gebaeude', 'namen'].forEach(function (k) { opt[k] = $('sbx-osm-' + k).checked; irgendwas = irgendwas || opt[k]; });
  var km = sbxEchtKm, box = sbxBox(c.lat, c.lng, km), hinweis = '';
  sbxEchtLaden(c.lat, c.lng, km).then(function (e) {
    if (!irgendwas) return { e: e, osm: null };
    m.textContent = 'Karteninhalte werden übernommen …';
    return sbxOsmLaden(box, km, opt, function (name, n, von) { m.textContent = name + ' werden übernommen (' + n + ' von ' + von + ') …'; }).then(function (r) {
      if (r.fehlt.length) hinweis = 'Nicht geladen: ' + r.fehlt.join(', ') + '. Der Kartendienst war gerade ausgelastet. Lege den Sandkasten später noch einmal an, dann klappt es meist.';
      return { e: e, osm: r.osm };
    }, function () {
      hinweis = 'Karteninhalte waren gerade nicht erreichbar, geladen wurde nur das Höhenrelief. Bitte später noch einmal versuchen.'; return { e: e, osm: null };
    });
  }).then(function (r) {
    knopf.disabled = false; m.textContent = hinweis;
    var ort = $('sbx-echt-ort').value.trim();
    var s = sbxNeu('echt', null, { h: r.e.h, basis: r.e.basis, km: km, geo: { lat: Math.round(c.lat * 1e5) / 1e5, lon: Math.round(c.lng * 1e5) / 1e5 }, name: ort ? ort.slice(0, 36) : 'Echtes Gelände', osm: r.osm });
    sbxAblageZeigen(); if (hinweis) $('sbx-meldung-ablage').textContent = hinweis; sbxOeffnen(s.id);
  }, function () { knopf.disabled = false; m.textContent = 'Die Höhendaten konnten nicht geladen werden. Bitte die Verbindung prüfen.'; });
});
$('sbx-zu').addEventListener('click', function () { sbxSchliessen(); if (location.hash !== '#sandkasten') location.hash = '#sandkasten'; });
$('sbx-zurueck').addEventListener('click', sbxRueckgaengig);
$('sbx-ansicht').addEventListener('click', function () {
  var oben = sbxKam.phi > 0.3; sbxAnsichtZuruecksetzen(oben);
  sbxMeldung(oben ? 'Ansicht von oben' : 'Schräge Ansicht');
});
$('sbx-teilen').addEventListener('click', function () { if (sbxAkt) sbxWeitergeben(sbxAkt); });
$('sbx-bild').addEventListener('click', function () {
  if (!sbxT) return;
  sbxKameraSetzen(); sbxT.renderer.render(sbxT.scene, sbxT.cam);
  sbxT.renderer.domElement.toBlob(function (blob) {
    if (!blob) return;
    msLaden(blob, sbxDateiname(sbxAkt || {}) + '-phase-' + (sbxAkt ? sbxAkt.phase + 1 : 1) + '.png');
    sbxMeldung('Bild gespeichert');
  }, 'image/png');
});
$('sbx-phase').addEventListener('click', function (ev) {
  var b = ev.target.closest('button'); if (!b) return;
  if (b.hasAttribute('data-sbx-vor')) { sbxVorStart(); return; }
  if (b.hasAttribute('data-sbx-vor-stopp')) { sbxVorStopp(); return; }
  if (sbxVor) sbxVorStopp();
  if (b.hasAttribute('data-sbx-ph')) sbxPhaseWechseln(sbxAkt.phase + +b.getAttribute('data-sbx-ph'));
  else { sbxPhasenOffen = !sbxPhasenOffen; sbxUntenZeigen(); }
});
$('sbx-dock').addEventListener('click', function (ev) {
  var b = ev.target.closest('[data-sbx-fach]'); if (!b) return;
  var i = +b.getAttribute('data-sbx-fach'); sbxFach = sbxFach === i ? null : i; sbxUntenZeigen();
});
$('sbx-fach').addEventListener('click', function (ev) {
  var s = ev.target.closest('[data-sbx-schalter]'); if (s) { sbxSchalter(s.getAttribute('data-sbx-schalter')); return; }
  var b = ev.target.closest('[data-sbx-wz]'); if (!b) return;
  sbxWerkzeug = b.getAttribute('data-sbx-wz'); sbxAuswahl = null; sbxPunkte = []; sbxTextNeu = null;
  sbxAuswahlZeigen(); sbxLeeren(sbxT.hilfe); sbxNeuZeichnen = true;
  sbxUntenZeigen();
});
function sbxTextSetzen() {
  var f = $('sbx-text-feld'), t = f ? f.value.trim().slice(0, 30) : '';
  if (!t || !sbxTextNeu) { if (f) f.focus(); return; }
  sbxMerken(); sbxAkt.texte.push({ id: sbxId('t'), x: sbxTextNeu.x, z: sbxTextNeu.z, text: t });
  sbxTextNeu = null; sbxTexteAktualisieren(); sbxSichern(); sbxUntenZeigen();
}
function sbxNameSetzen() {
  var a = sbxAuswahl, f = $('sbx-name-feld'); if (!a || !f) return;
  var t = f.value.trim().slice(0, 30);
  if (a.art === 'text' && !t) { f.focus(); return; }
  sbxMerken();
  if (a.art === 'text') { a.o.text = t; sbxTexteAktualisieren(); } else { if (t) a.o.name = t; else delete a.o.name; sbxZeichenAktualisieren(); }
  sbxSichern(); sbxMeldung('Übernommen');
}
function sbxPhaseName() {
  var f = $('sbx-ph-name'), t = f ? f.value.trim().slice(0, 40) : '';
  if (!t) return;
  sbxMerken(); sbxPh().name = t; sbxPhaseZeigen(); sbxSichern(); sbxUntenZeigen();
}
$('sbx-unten-karte').addEventListener('click', function (ev) {
  var b = ev.target.closest('button'); if (!b) return;
  if (b.hasAttribute('data-sbx-fertig')) { sbxWerkzeug = null; sbxStrich = null; sbxAuswahl = null; sbxPunkte = []; sbxTextNeu = null; sbxAuswahlZeigen(); sbxLeeren(sbxT.hilfe); sbxNeuZeichnen = true; sbxUntenZeigen(); return; }
  if (b.hasAttribute('data-sbx-beob-weg')) { sbxMerken(); sbxAkt.beob = []; sbxBeobAktualisieren(); sbxGelaendeAktualisieren(); sbxSichern(); sbxUntenZeigen(); return; }
  if (b.hasAttribute('data-sbx-punkte-weg')) { sbxPunkte = []; sbxHilfeZeichnen(); sbxUntenZeigen(); return; }
  if (b.hasAttribute('data-sbx-text-ok')) { sbxTextSetzen(); return; }
  if (b.hasAttribute('data-sbx-text-abbr')) { sbxTextNeu = null; sbxUntenZeigen(); return; }
  if (b.hasAttribute('data-sbx-name-ok')) { sbxNameSetzen(); return; }
  if (b.hasAttribute('data-sbx-auswahl-weg')) { if (sbxAuswahl) { sbxMerken(); sbxLoeschen(sbxAuswahl); } return; }
  if (b.hasAttribute('data-sbx-ph-zu')) { sbxPhasenOffen = false; sbxUntenZeigen(); return; }
  if (b.hasAttribute('data-sbx-ph-geh')) { sbxPhaseWechseln(+b.getAttribute('data-sbx-ph-geh')); sbxUntenZeigen(); return; }
  if (b.hasAttribute('data-sbx-ph-name-ok')) { sbxPhaseName(); return; }
  if (b.hasAttribute('data-sbx-pdf')) { sbxPdfSpeichern(); return; }
  if (b.hasAttribute('data-sbx-pptx')) {
    try { var sp = sbxSeiten(true); msLaden(pptxBauen(sp, sbxAkt.name), sbxDateiname(sbxAkt) + '-befehlsausgabe.pptx'); sbxMeldung('PowerPoint mit ' + sp.length + (sp.length === 1 ? ' Folie' : ' Folien') + ' gespeichert'); }
    catch (e) { sbxMeldung('Die PowerPoint-Datei konnte nicht erstellt werden.'); }
    return;
  }
  if (b.hasAttribute('data-sbx-ph-neu')) {
    sbxMerken();
    var neu = JSON.parse(JSON.stringify(sbxPh())); neu.name = 'Phase ' + (sbxAkt.phasen.length + 1);
    neu.zeichen.forEach(function (z) { z.id = sbxId('z'); }); neu.linien.forEach(function (l) { l.id = sbxId('l'); });
    sbxAkt.phasen.splice(sbxAkt.phase + 1, 0, neu); sbxAkt.phase++;
    sbxLinienAktualisieren(); sbxZeichenAktualisieren(); sbxPhaseZeigen(); sbxSichern(); sbxUntenZeigen();
    sbxMeldung('Neue Phase mit der Lage aus der vorigen. Jetzt Zeichen verschieben oder ergänzen.');
    return;
  }
  if (b.hasAttribute('data-sbx-ph-weg')) {
    if (sbxAkt.phasen.length < 2) return;
    sbxMerken(); sbxAkt.phasen.splice(sbxAkt.phase, 1); sbxAkt.phase = Math.max(0, sbxAkt.phase - 1);
    sbxLinienAktualisieren(); sbxZeichenAktualisieren(); sbxPhaseZeigen(); sbxSichern(); sbxUntenZeigen();
    return;
  }
  if (b.hasAttribute('data-sbx-lage')) { sbxLageUebernehmen(b.getAttribute('data-sbx-lage')); return; }
  var z = b.closest('[data-sbx-z]');
  if (z) { sbxZeichenWahl = sbxT.zeichenListe[+z.getAttribute('data-sbx-z')]; sbxUntenZeigen(); sbxMeldung('Jetzt auf den Sand tippen.'); }
});
$('sbx-unten-karte').addEventListener('keydown', function (ev) {
  if (ev.key !== 'Enter') return;
  if (ev.target.id === 'sbx-text-feld') { ev.preventDefault(); sbxTextSetzen(); }
  else if (ev.target.id === 'sbx-name-feld') { ev.preventDefault(); sbxNameSetzen(); }
  else if (ev.target.id === 'sbx-ph-name') { ev.preventDefault(); sbxPhaseName(); }
});
$('sbx-unten-karte').addEventListener('change', function (ev) {
  if (ev.target.name === 'sbx-pinsel') sbxPinsel = ev.target.value;
  if (ev.target.name === 'sbx-feind') {
    sbxFeind = ev.target.value === '1';
    if (sbxZeichenWahl) { var c = sbxZeichenWahl.sidc; if (/[36]/.test(c.charAt(3))) sbxZeichenWahl = { name: sbxZeichenWahl.name, sidc: c.substr(0, 3) + (sbxFeind ? '6' : '3') + c.substr(4), opt: sbxZeichenWahl.opt }; }
    sbxUntenZeigen();
  }
});
// Seite verlassen: Sandkasten schließen und sichern
window.addEventListener('hashchange', function () { if (location.hash !== '#sandkasten') sbxSchliessen(); });
window.addEventListener('pagehide', function () { if (sbxAkt) sbxSichern(); });

/* ===== Befehlsausgabe als PDF: je Phase eine Seite mit Bild und Namen der Phase ===== */
// Kleiner PDF-Schreiber ohne fremde Bibliothek: JPEG-Bilder (DCTDecode) und Text in Helvetica (WinAnsi)
var SBX_WINANSI = { '€': 0x80, '‚': 0x82, '„': 0x84, '…': 0x85, '‘': 0x91, '’': 0x92, '“': 0x93, '”': 0x94, '•': 0x95, '–': 0x96, '—': 0x97 };
function sbxPdfText(t) {
  var r = '';
  for (var i = 0; i < t.length; i++) {
    var ch = t.charAt(i), c = SBX_WINANSI[ch] || t.charCodeAt(i);
    if (c > 255 || (c < 32 && c !== 9)) c = 63;
    if (c === 40 || c === 41 || c === 92) r += '\\';
    r += String.fromCharCode(c);
  }
  return '(' + r + ')';
}
// Breite von Helvetica grob schätzen (für Kürzen langer Titel)
function sbxPdfKuerzen(t, groesse, max) {
  var w = function (x) { return x.length * groesse * 0.53; };
  if (w(t) <= max) return t;
  while (t.length > 1 && w(t + '…') > max) t = t.slice(0, -1);
  return t + '…';
}
function sbxPdfBauen(seiten) {
  var teile = [], laenge = 0, xref = [];
  function bytes(s) { var u = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) u[i] = s.charCodeAt(i) & 255; return u; }
  function dazu(x) { var u = typeof x === 'string' ? bytes(x) : x; teile.push(u); laenge += u.length; }
  function obj(nr, kopf, strom) {
    xref[nr] = laenge;
    if (strom) { dazu(nr + ' 0 obj\n' + kopf.replace('>>', ' /Length ' + strom.length + ' >>') + '\nstream\n'); dazu(strom); dazu('\nendstream\nendobj\n'); }
    else dazu(nr + ' 0 obj\n' + kopf + '\nendobj\n');
  }
  dazu('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
  var n = seiten.length, kinder = [];
  for (var i = 0; i < n; i++) kinder.push((5 + i * 3) + ' 0 R');
  obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
  obj(2, '<< /Type /Pages /Kids [' + kinder.join(' ') + '] /Count ' + n + ' >>');
  obj(3, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
  obj(4, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
  seiten.forEach(function (s, i) {
    var p = 5 + i * 3, quer = s.w >= s.h, PW = quer ? 842 : 595, PH = quer ? 595 : 842, rand = 36;
    // Bildfläche zwischen Kopf (Titel, Unterzeile) und Fuß
    var oben = PH - 92, unten = 46, bw = PW - 2 * rand, bh = oben - unten, f = Math.min(bw / s.w, bh / s.h);
    var w = s.w * f, h = s.h * f, x = (PW - w) / 2, y = unten + (bh - h) / 2;
    var inhalt = 'q ' + w.toFixed(2) + ' 0 0 ' + h.toFixed(2) + ' ' + x.toFixed(2) + ' ' + y.toFixed(2) + ' cm /Im0 Do Q\n' +
      '0.6 w ' + x.toFixed(2) + ' ' + y.toFixed(2) + ' ' + w.toFixed(2) + ' ' + h.toFixed(2) + ' re S\n' +
      'BT /F1 18 Tf ' + rand + ' ' + (PH - 52) + ' Td ' + sbxPdfText(sbxPdfKuerzen(s.titel, 18, PW - 2 * rand)) + ' Tj ET\n' +
      'BT /F2 10 Tf 0.35 g ' + rand + ' ' + (PH - 70) + ' Td ' + sbxPdfText(sbxPdfKuerzen(s.unter, 10, PW - 2 * rand)) + ' Tj ET\n' +
      'BT /F2 8 Tf 0.45 g ' + rand + ' 26 Td ' + sbxPdfText(sbxPdfKuerzen(s.fuss, 8, PW - 2 * rand - 60)) + ' Tj ET\n' +
      'BT /F2 8 Tf 0.45 g ' + (PW - rand - 40) + ' 26 Td ' + sbxPdfText((i + 1) + ' / ' + n) + ' Tj ET\n';
    obj(p, '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + PW + ' ' + PH + '] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> /XObject << /Im0 ' + (p + 2) + ' 0 R >> >> /Contents ' + (p + 1) + ' 0 R >>');
    obj(p + 1, '<< >>', bytes(inhalt));
    obj(p + 2, '<< /Type /XObject /Subtype /Image /Width ' + s.w + ' /Height ' + s.h + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode >>', s.jpeg);
  });
  var start = laenge, anzahl = 5 + n * 3, x = 'xref\n0 ' + anzahl + '\n0000000000 65535 f \n';
  for (var k = 1; k < anzahl; k++) x += ('0000000000' + xref[k]).slice(-10) + ' 00000 n \n';
  dazu(x + 'trailer\n<< /Size ' + anzahl + ' /Root 1 0 R >>\nstartxref\n' + start + '\n%%EOF\n');
  return new Blob(teile, { type: 'application/pdf' });
}
// Jede Phase in der aktuellen Ansicht aufnehmen (weißer Hintergrund unter dem Bild, weil JPEG keine Transparenz kennt)
function sbxPhasenBilder(quer) {
  var alt = sbxAkt.phase, q = sbxT.renderer.domElement, bilder = [];
  // Für PowerPoint im Querformat 16:9 aufnehmen, auch wenn das Handy hochkant gehalten wird
  if (quer) { sbxT.renderer.setSize(1600, 900, false); sbxT.cam.aspect = 16 / 9; sbxT.cam.updateProjectionMatrix(); }
  sbxKameraSetzen();
  sbxAkt.phasen.forEach(function (p, i) {
    sbxAkt.phase = i; sbxLinienAktualisieren(); sbxZeichenAktualisieren();
    sbxT.renderer.render(sbxT.scene, sbxT.cam);
    var c = document.createElement('canvas'); c.width = q.width; c.height = q.height;
    var k = c.getContext('2d'); k.fillStyle = '#FFFFFF'; k.fillRect(0, 0, c.width, c.height); k.drawImage(q, 0, 0);
    var d = atob(c.toDataURL('image/jpeg', 0.86).split(',')[1]), u = new Uint8Array(d.length);
    for (var j = 0; j < d.length; j++) u[j] = d.charCodeAt(j);
    bilder.push({ jpeg: u, w: c.width, h: c.height, name: p.name });
  });
  sbxAkt.phase = alt; sbxLinienAktualisieren(); sbxZeichenAktualisieren();
  if (quer) sbxGroesse();
  sbxT.renderer.render(sbxT.scene, sbxT.cam);
  return bilder;
}
// Seiten für PDF und PowerPoint: je Phase ein Bild mit Titel, Unterzeile und Quellenangabe
function sbxSeiten(quer) {
  var s = sbxAkt, n = s.phasen.length, name = s.name || 'Sandkasten';
  var quelle = s.art === 'echt' ? ' · Höhen: Mapzen/AWS Terrain Tiles · Karte © OpenStreetMap-Mitwirkende' : '';
  var heute = new Date().toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' });
  return sbxPhasenBilder(quer).map(function (b, i) {
    return { jpeg: b.jpeg, w: b.w, h: b.h, titel: 'Phase ' + (i + 1) + ': ' + b.name,
      unter: name + ' · Befehlsausgabe · ' + n + (n === 1 ? ' Phase' : ' Phasen'), fuss: 'Erstellt mit MeinKamerad am ' + heute + ' · Übungslage, keine echten Daten' + quelle };
  });
}
function sbxPdfSpeichern() {
  if (!sbxT || !sbxAkt) return;
  var s = sbxAkt, n = s.phasen.length;
  try {
    var seiten = sbxSeiten();
    msLaden(sbxPdfBauen(seiten), sbxDateiname(s) + '-befehlsausgabe.pdf');
    sbxMeldung('PDF mit ' + n + (n === 1 ? ' Seite' : ' Seiten') + ' gespeichert');
  } catch (e) { sbxMeldung('Das PDF konnte nicht erstellt werden.'); }
}

if (aktuelleAnsicht === 'sandkasten') zeigeSandkasten();
