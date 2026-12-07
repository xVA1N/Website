/* MeinKamerad – Gelände-Werkzeuge: Grad und Strich, Gegenrichtung, Strichformel, Koordinaten (Dezimalgrad, UTM, MGRS)
   sowie Richtung und Entfernung zwischen zwei Punkten. Alles wird im Browser gerechnet, offline nutzbar.
   Umrechnung WGS84/UTM/MGRS über js/13-koordinaten.js. Teil von index.html. */
'use strict';

var GL_STRICH = 6400;   // Vollkreis in Strich (NATO-Strich)
// Umrechnung WGS84 ↔ UTM ↔ MGRS aus js/13-koordinaten.js (nachUtm, ausUtm, nachMgrs, ausMgrs, mgrsBand)
function glAusMgrs(t) { var p = ausMgrs(t); return p ? { lat: p[0], lon: p[1] } : null; }
// UTM-Text „32U 512345 5678901“ oder „32 N 512345 5678901“
function glAusUtmText(t) {
  var m = String(t).toUpperCase().trim().match(/^(\d{1,2})\s*([C-HJ-NP-X])?\s+(\d{5,7}(?:[.,]\d+)?)\s*(?:E|O)?\s+(\d{6,8}(?:[.,]\d+)?)\s*N?$/);
  if (!m) return null;
  var zone = +m[1], b = m[2] || 'N';
  if (zone < 1 || zone > 60) return null;
  var p = ausUtm(zone, b >= 'N', parseFloat(m[3].replace(',', '.')), parseFloat(m[4].replace(',', '.')));
  return isFinite(p[0]) && isFinite(p[1]) ? { lat: p[0], lon: p[1] } : null;
}
// Dezimalgrad „52.5163, 13.3777“ oder Grad-Minuten-Sekunden „52°30'58" N 13°22'40" O“
function glAusGrad(t) {
  var s = String(t).trim().replace(/,(\d)/g, '.$1');
  var m = s.match(/^(-?\d{1,2}(?:\.\d+)?)\s*[;,\s]\s*(-?\d{1,3}(?:\.\d+)?)$/);
  if (m) { var la = +m[1], lo = +m[2]; return Math.abs(la) <= 90 && Math.abs(lo) <= 180 ? { lat: la, lon: lo } : null; }
  var teile = s.toUpperCase().match(/(\d{1,3})\s*°\s*(?:(\d{1,2}(?:\.\d+)?)\s*['′]\s*)?(?:(\d{1,2}(?:\.\d+)?)\s*(?:["″]|'')\s*)?([NSOEW])/g);
  if (!teile || teile.length !== 2) return null;
  var wert = function (x) {
    var q = x.match(/(\d{1,3})\s*°\s*(?:(\d{1,2}(?:\.\d+)?)\s*['′]\s*)?(?:(\d{1,2}(?:\.\d+)?)\s*(?:["″]|'')\s*)?([NSOEW])/);
    var v = +q[1] + (+q[2] || 0) / 60 + (+q[3] || 0) / 3600; return { v: q[4] === 'S' || q[4] === 'W' ? -v : v, nord: q[4] === 'N' || q[4] === 'S' };
  };
  var a = wert(teile[0]), b = wert(teile[1]);
  var lat = a.nord ? a.v : b.v, lon = a.nord ? b.v : a.v;
  return Math.abs(lat) <= 90 && Math.abs(lon) <= 180 ? { lat: lat, lon: lon } : null;
}
// Beliebige Eingabe → { lat, lon, art }
function glLesen(t) {
  t = String(t || '').trim(); if (!t) return null;
  var p = glAusMgrs(t); if (p) { p.art = 'MGRS'; return p; }
  p = glAusUtmText(t); if (p) { p.art = 'UTM'; return p; }
  p = glAusGrad(t); if (p) { p.art = 'Grad'; return p; }
  return null;
}
function glGradText(p) {
  var f = function (v, pos, neg) {
    var a = Math.abs(v), g = Math.floor(a), mi = Math.floor((a - g) * 60), se = ((a - g) * 60 - mi) * 60;
    if (se >= 59.95) { se = 0; mi++; } if (mi >= 60) { mi = 0; g++; }
    return g + '° ' + (mi < 10 ? '0' : '') + mi + '′ ' + (se < 10 ? '0' : '') + se.toFixed(1).replace('.', ',') + '″ ' + (v >= 0 ? pos : neg);
  };
  return f(p.lat, 'N', 'S') + '  ' + f(p.lon, 'O', 'W');
}

/* ===== Richtung, Entfernung, Strich ===== */
function glNorm(v, voll) { v = v % voll; return v < 0 ? v + voll : v; }
function glGradZuStrich(g) { return g * GL_STRICH / 360; }
function glStrichZuGrad(s) { return s * 360 / GL_STRICH; }
// Entfernung (m) und geografische Richtung (Grad) auf der Kugel; für Marschentfernungen genau genug
function glStrecke(a, b) {
  var r = Math.PI / 180, R = 6371008.8, p1 = a.lat * r, p2 = b.lat * r, dl = (b.lon - a.lon) * r;
  var h = Math.sin((p2 - p1) / 2) * Math.sin((p2 - p1) / 2) + Math.cos(p1) * Math.cos(p2) * Math.sin(dl / 2) * Math.sin(dl / 2);
  var d = 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
  var az = Math.atan2(Math.sin(dl) * Math.cos(p2), Math.cos(p1) * Math.sin(p2) - Math.sin(p1) * Math.cos(p2) * Math.cos(dl)) / r;
  // Gitterrichtung (UTM), wenn beide Punkte in derselben Zone liegen
  var ua = nachUtm(a.lat, a.lon), ub = nachUtm(b.lat, b.lon, ua.zone), gitter = null;
  if (Math.abs(b.lon - ((ua.zone - 1) * 6 - 177)) < 9) gitter = glNorm(Math.atan2(ub.ost - ua.ost, ub.nordwert - ua.nordwert) / r, 360);
  return { m: d, grad: glNorm(az, 360), gitter: gitter };
}
function glZahl(v, nk) { return v.toLocaleString('de-DE', { minimumFractionDigits: nk || 0, maximumFractionDigits: nk || 0 }); }
function glStrichText(s) { var v = Math.round(glNorm(s, GL_STRICH)); if (v === GL_STRICH) v = 0; var t = String(v); while (t.length < 4) t = '0' + t; return t.slice(0, 2) + '-' + t.slice(2); }
function glZahlLesen(v) { var x = parseFloat(String(v).replace(/\s/g, '').replace(',', '.')); return isFinite(x) ? x : null; }

/* ===== Oberfläche ===== */
var GL_WERKZEUGE = [
  ['umrechnen', 'Grad und Strich', 'Umrechnen, Gegenrichtung'],
  ['strichformel', 'Strichformel', 'Entfernung, Breite oder Strich'],
  ['koordinaten', 'Koordinaten', 'MGRS, UTM, Grad'],
  ['strecke', 'Richtung und Entfernung', 'Zwischen zwei Punkten']
];
var GL_AKT = 'umrechnen';
function zeigeGelaende() {
  $('gl-kacheln').innerHTML = GL_WERKZEUGE.map(function (w) {
    return '<button type="button" class="wz-kachel' + (w[0] === GL_AKT ? ' aktiv' : '') + '" data-gl="' + w[0] + '" aria-pressed="' + (w[0] === GL_AKT) + '"><b>' + w[1] + '</b><small>' + w[2] + '</small></button>';
  }).join('');
  GL_WERKZEUGE.forEach(function (w) { $('gl-' + w[0]).hidden = w[0] !== GL_AKT; });
  glRechnen();
}
function glRechnen() {
  // Grad und Strich
  var g = glZahlLesen($('gl-grad').value), s = glZahlLesen($('gl-strich').value), o = $('gl-um-erg');
  if (document.activeElement === $('gl-grad') && g !== null) s = glGradZuStrich(g);
  else if (document.activeElement === $('gl-strich') && s !== null) g = glStrichZuGrad(s);
  else if (g !== null) s = glGradZuStrich(g); else if (s !== null) g = glStrichZuGrad(s);
  if (g === null || s === null) o.innerHTML = '<p class="hint">Trag Grad oder Strich ein.</p>';
  else o.innerHTML = '<div class="wz-erg"><span>' + glZahl(glNorm(g, 360), 1) + '°</span><b>' + glStrichText(s) + ' Strich</b></div>' +
    '<div class="wz-erg"><span>Gegenrichtung</span><b>' + glZahl(glNorm(g + 180, 360), 1) + '° · ' + glStrichText(s + GL_STRICH / 2) + '</b></div>';
  // Strichformel: E = B · 1000 / S
  var B = glZahlLesen($('gl-sf-b').value), S = glZahlLesen($('gl-sf-s').value), E = glZahlLesen($('gl-sf-e').value), so = $('gl-sf-erg');
  var leer = [B, S, E].filter(function (v) { return v === null; }).length;
  if (leer !== 1) so.innerHTML = '<p class="hint">Trag genau zwei der drei Werte ein, der dritte wird berechnet.</p>';
  else if (E === null) so.innerHTML = S > 0 ? '<div class="wz-erg"><span>Entfernung</span><b>' + glZahl(B * 1000 / S) + ' m</b></div>' : '<p class="hint">Strich muss größer als 0 sein.</p>';
  else if (B === null) so.innerHTML = '<div class="wz-erg"><span>Breite bzw. Höhe</span><b>' + glZahl(E * S / 1000, 1) + ' m</b></div>';
  else so.innerHTML = E > 0 ? '<div class="wz-erg"><span>Winkel</span><b>' + glZahl(B * 1000 / E, 1) + ' Strich</b></div>' : '<p class="hint">Entfernung muss größer als 0 sein.</p>';
  // Koordinaten
  var p = glLesen($('gl-ko-ein').value), ko = $('gl-ko-erg');
  if (!$('gl-ko-ein').value.trim()) ko.innerHTML = '<p class="hint">Beispiele: „32U MV 12345 67890“, „32U 512345 5678901“ oder „52.5163, 13.3777“.</p>';
  else if (!p) ko.innerHTML = '<p class="hint fehler">Das Format wurde nicht erkannt.</p>';
  else {
    try {
      if (p.lat < -80 || p.lat > 84) throw new Error('UTM und MGRS gelten nur zwischen 80° Süd und 84° Nord.');
      var ut = nachUtm(p.lat, p.lon);
      ko.innerHTML = '<p class="hint">Erkannt als ' + p.art + (p.art === 'MGRS' ? ' (Mitte des Quadrats)' : '') + '.</p>' +
        glZeile('MGRS', nachMgrs(p.lat, p.lon)) + glZeile('UTM', ut.zone + mgrsBand(p.lat) + ' ' + Math.floor(Math.round(ut.ost * 1000) / 1000) + ' ' + Math.floor(Math.round(ut.nordwert * 1000) / 1000)) +
        glZeile('Dezimalgrad', p.lat.toFixed(6) + ', ' + p.lon.toFixed(6)) + glZeile('Grad, Minuten, Sekunden', glGradText(p));
    } catch (e) { ko.innerHTML = '<p class="hint fehler">' + esc(e.message) + '</p>'; }
  }
  // Richtung und Entfernung
  var a = glLesen($('gl-st-a').value), b = glLesen($('gl-st-b').value), na = glZahlLesen($('gl-st-na').value), st = $('gl-st-erg');
  if (!a || !b) st.innerHTML = '<p class="hint">' + ($('gl-st-a').value.trim() && !a || $('gl-st-b').value.trim() && !b ? 'Ein Punkt wurde nicht erkannt. ' : '') + 'Trag Start und Ziel ein (MGRS, UTM oder Grad).</p>';
  else {
    var r = glStrecke(a, b);
    var h = '<div class="wz-erg"><span>Entfernung</span><b>' + (r.m >= 1000 ? glZahl(r.m / 1000, 2) + ' km' : glZahl(r.m) + ' m') + '</b></div>' +
      '<div class="wz-erg"><span>Richtung (geografisch Nord)</span><b>' + glZahl(r.grad, 1) + '° · ' + glStrichText(glGradZuStrich(r.grad)) + '</b></div>';
    if (r.gitter !== null) {
      h += '<div class="wz-erg"><span>Richtung (Gitternord)</span><b>' + glZahl(r.gitter, 1) + '° · ' + glStrichText(glGradZuStrich(r.gitter)) + '</b></div>';
      if (na !== null) h += '<div class="wz-erg"><span>Marschzahl (Kompass)</span><b>' + glStrichText(glGradZuStrich(r.gitter) - na) + '</b></div><p class="hint">Gitterrichtung minus Nadelabweichung (' + glZahl(na) + ' Strich, östlich positiv). Prüf die Nadelabweichung am Kartenrand.</p>';
    } else h += '<p class="hint">Die Punkte liegen in verschiedenen UTM-Zonen, deshalb ohne Gitterrichtung.</p>';
    st.innerHTML = h;
  }
}
function glZeile(t, w) { return '<div class="wz-erg"><span>' + t + '</span><b class="wz-mono">' + esc(w) + '</b></div>'; }
$('gl-kacheln').addEventListener('click', function (ev) { var b = ev.target.closest('[data-gl]'); if (!b) return; GL_AKT = b.getAttribute('data-gl'); zeigeGelaende(); });
$('view-gelaende').addEventListener('input', function (ev) {
  if (ev.target.id === 'gl-grad') $('gl-strich').value = ''; if (ev.target.id === 'gl-strich') $('gl-grad').value = '';
  glRechnen();
});
$('view-gelaende').addEventListener('click', function (ev) {
  var id = ev.target && ev.target.id;
  if (id === 'gl-ko-hier' || id === 'gl-st-hier') {
    var ziel = id === 'gl-ko-hier' ? $('gl-ko-ein') : $('gl-st-a'), m = $(id === 'gl-ko-hier' ? 'gl-ko-erg' : 'gl-st-erg');
    if (!navigator.geolocation) { m.innerHTML = '<p class="hint fehler">Der Standort ist in diesem Browser nicht verfügbar.</p>'; return; }
    navigator.geolocation.getCurrentPosition(function (p) { ziel.value = nachMgrs(p.coords.latitude, p.coords.longitude); glRechnen(); },
      function () { m.innerHTML = '<p class="hint fehler">Der Standort konnte nicht ermittelt werden.</p>'; }, { timeout: 10000, enableHighAccuracy: true });
  }
  if (id === 'gl-sf-leeren') { ['gl-sf-b', 'gl-sf-s', 'gl-sf-e'].forEach(function (k) { $(k).value = ''; }); glRechnen(); }
});
if (aktuelleAnsicht === 'gelaende') zeigeGelaende();
