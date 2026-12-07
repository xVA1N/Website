/* MeinKamerad – Marschplaner: Teilstrecken mit km und Höhenmetern, Marschzeit nach der Faustregel des
   Deutschen Alpenvereins (daten.js unter marsch), Marschtabelle mit Uhrzeiten, als Text oder PowerPoint.
   Gespeichert im Browser (meinkamerad-marsch). Teil von index.html. */
'use strict';

var MA_D = D.marsch, MA_KEY = 'meinkamerad-marsch';
var MA = (function () { try { var x = JSON.parse(localStorage.getItem(MA_KEY) || '{}'); return x && typeof x === 'object' ? x : {}; } catch (e) { return {}; } })();
if (!Array.isArray(MA.etappen) || !MA.etappen.length) MA.etappen = [{ id: 'e1', ziel: '', km: '', auf: '', ab: '', pause: '' }];
if (!MA.abmarsch) MA.abmarsch = '06:00';
if (MA.autoPause === undefined) MA.autoPause = true;
function maSpeichern() { try { localStorage.setItem(MA_KEY, JSON.stringify(MA)); } catch (e) { /* nicht speicherbar */ } }
function maZahl(v) { var x = parseFloat(String(v == null ? '' : v).replace(',', '.')); return isFinite(x) && x >= 0 ? x : 0; }
// Gehzeit einer Teilstrecke in Stunden: Zeit für Höhe und Strecke getrennt, kleineren Wert halbieren und addieren
function maGehzeit(km, auf, ab, tempo) {
  var ts = km / tempo.km, th = auf / tempo.auf + ab / tempo.ab;
  return Math.max(ts, th) + Math.min(ts, th) / 2;
}
function maTempo() {
  if (MA.eigen) return { km: maZahl(MA.eKm) || MA_D.kmProStunde, auf: maZahl(MA.eAuf) || MA_D.aufProStunde, ab: maZahl(MA.eAb) || MA_D.abProStunde };
  return { km: MA_D.kmProStunde, auf: MA_D.aufProStunde, ab: MA_D.abProStunde };
}
// Marschtabelle: Uhrzeiten je Teilstrecke, Pausen (eigene und, wenn gewünscht, alle 2 Stunden Gehzeit 15 Minuten)
function maRechnen() {
  var t = maTempo(), start = /^(\d{1,2}):(\d{2})$/.exec(MA.abmarsch || ''), min = start ? +start[1] * 60 + +start[2] : 360;
  var geh = 0, naechstePause = MA_D.pauseAlleStunden * 60, zeilen = [], summeKm = 0, summeAuf = 0, summeAb = 0, pausen = 0;
  MA.etappen.forEach(function (e, i) {
    var km = maZahl(e.km), auf = maZahl(e.auf), ab = maZahl(e.ab), dauer = Math.round(maGehzeit(km, auf, ab, t) * 60);
    var von = min; min += dauer; geh += dauer;
    var p = Math.round(maZahl(e.pause)), auto = 0;
    if (MA.autoPause) while (geh >= naechstePause) { auto += MA_D.pauseMinuten; naechstePause += MA_D.pauseAlleStunden * 60; }
    if (i === MA.etappen.length - 1) auto = 0;   // am Ziel keine Pause mehr
    zeilen.push({ nr: i + 1, ziel: e.ziel || 'Teilstrecke ' + (i + 1), km: km, auf: auf, ab: ab, dauer: dauer, von: von, an: min, pause: p + auto, auto: auto });
    min += p + auto; pausen += p + auto; summeKm += km; summeAuf += auf; summeAb += ab;
  });
  var letzte = zeilen[zeilen.length - 1];
  return { zeilen: zeilen, km: summeKm, auf: summeAuf, ab: summeAb, geh: geh, pausen: pausen, ende: letzte ? letzte.an : min, tempo: t };
}
function maUhr(min) { var t = ((Math.round(min) % 1440) + 1440) % 1440; return p2(Math.floor(t / 60)) + ':' + p2(t % 60) + (min >= 1440 ? ' (+' + Math.floor(min / 1440) + ' T)' : ''); }
function maDauer(min) { return Math.floor(min / 60) + ':' + p2(Math.round(min % 60)) + ' h'; }
function maZahlText(v) { return String(Math.round(v * 10) / 10).replace('.', ','); }
function zeigeMarsch(nurErgebnis) {
  if (document.activeElement !== $('ma-abmarsch')) $('ma-abmarsch').value = MA.abmarsch;
  $('ma-auto').checked = !!MA.autoPause; $('ma-eigen').checked = !!MA.eigen; $('ma-eigen-wrap').hidden = !MA.eigen;
  ['eKm', 'eAuf', 'eAb'].forEach(function (k) { var el = $('ma-' + k); if (document.activeElement !== el) el.value = MA[k] || ''; });
  if (!nurErgebnis) $('ma-etappen').innerHTML = MA.etappen.map(function (e, i) {
    return '<div class="ma-etappe"><div class="ma-e-kopf"><b>' + (i + 1) + '</b><input type="text" data-ma="ziel" data-ma-id="' + e.id + '" maxlength="40" placeholder="Ziel, z. B. Waldrand" aria-label="Ziel der Teilstrecke ' + (i + 1) + '" value="' + esc(e.ziel) + '">' +
      (MA.etappen.length > 1 ? '<button type="button" class="link-knopf" data-ma-weg="' + e.id + '" aria-label="Teilstrecke ' + (i + 1) + ' entfernen">×</button>' : '') + '</div>' +
      '<div class="ma-e-felder">' + [['km', 'km'], ['auf', '↑ Hm'], ['ab', '↓ Hm'], ['pause', 'Pause min']].map(function (f) {
        return '<label><span>' + f[1] + '</span><input type="text" inputmode="decimal" data-ma="' + f[0] + '" data-ma-id="' + e.id + '" value="' + esc(e[f[0]]) + '"></label>';
      }).join('') + '</div></div>';
  }).join('');
  var r = maRechnen();
  $('ma-erg').innerHTML = '<div class="dze-karte"><div class="dze-kopf"><span>Marschzeit</span><small>' + maZahlText(r.km) + ' km · ↑ ' + Math.round(r.auf) + ' · ↓ ' + Math.round(r.ab) + ' Hm</small></div>' +
    '<b class="dze-zahl">' + maDauer(r.geh + r.pausen) + '</b><small>' + maDauer(r.geh) + ' Gehzeit' + (r.pausen ? ' + ' + r.pausen + ' min Pausen' : '') + ' · Abmarsch ' + maUhr(maMin(MA.abmarsch)) + ', Ziel ' + maUhr(r.ende) + '</small></div>' +
    '<div class="ma-tabelle" role="table" aria-label="Marschtabelle"><div class="ma-z ma-k" role="row"><span role="columnheader">#</span><span role="columnheader">Ziel</span><span role="columnheader">ab</span><span role="columnheader">an</span></div>' +
    r.zeilen.map(function (z) {
      return '<div class="ma-z" role="row"><span role="cell">' + z.nr + '</span><span role="cell">' + esc(z.ziel) + '<small>' + maZahlText(z.km) + ' km · ' + maDauer(z.dauer) + (z.pause ? ' · dann ' + z.pause + ' min Pause' + (z.auto ? ' (davon ' + z.auto + ' nach Regel)' : '') : '') + '</small></span>' +
        '<span role="cell">' + maUhr(z.von) + '</span><span role="cell">' + maUhr(z.an) + '</span></div>';
    }).join('') + '</div>';
}
function maMin(t) { var m = /^(\d{1,2}):(\d{2})$/.exec(t || ''); return m ? +m[1] * 60 + +m[2] : 360; }
function maText() {
  var r = maRechnen(), t = ['Marschtabelle', 'Abmarsch ' + maUhr(maMin(MA.abmarsch)) + ' · ' + maZahlText(r.km) + ' km · ↑ ' + Math.round(r.auf) + ' Hm · ↓ ' + Math.round(r.ab) + ' Hm · ' + maDauer(r.geh + r.pausen), ''];
  r.zeilen.forEach(function (z) { t.push(z.nr + '. ' + z.ziel + ': ab ' + maUhr(z.von) + ', an ' + maUhr(z.an) + ' (' + maZahlText(z.km) + ' km, ↑ ' + z.auf + ', ↓ ' + z.ab + ')' + (z.pause ? ', ' + z.pause + ' min Pause' : '')); });
  t.push('', 'Marschzeit nach der Faustregel des Deutschen Alpenvereins (' + r.tempo.km + ' km/h, ' + r.tempo.auf + ' Hm/h auf, ' + r.tempo.ab + ' Hm/h ab). Schätzung.');
  return t.join('\n');
}
function maMeldung(t, f) { var m = $('ma-meldung'); m.className = 'u-meldung' + (f ? ' fehler' : ''); m.textContent = t; }
function maEingabe(ev) {
  var t = ev.target, k = t.getAttribute('data-ma');
  if (k) { var e = MA.etappen.filter(function (x) { return x.id === t.getAttribute('data-ma-id'); })[0]; if (e) e[k] = t.value.slice(0, k === 'ziel' ? 40 : 8); }
  else if (t.id === 'ma-abmarsch') MA.abmarsch = t.value;
  else if (t.id === 'ma-auto') MA.autoPause = t.checked;
  else if (t.id === 'ma-eigen') MA.eigen = t.checked;
  else if (/^ma-e(Km|Auf|Ab)$/.test(t.id)) MA[t.id.slice(3)] = t.value.slice(0, 6);
  else return;
  maSpeichern(); zeigeMarsch(!!k || t.type === 'text' || t.type === 'time');
}
$('view-marsch').addEventListener('input', maEingabe);
$('view-marsch').addEventListener('change', function (ev) { if (ev.target.type === 'checkbox' || ev.target.type === 'time') maEingabe(ev); });
$('view-marsch').addEventListener('click', function (ev) {
  var w = ev.target.closest('[data-ma-weg]');
  if (w) { MA.etappen = MA.etappen.filter(function (x) { return x.id !== w.getAttribute('data-ma-weg'); }); maSpeichern(); zeigeMarsch(); return; }
  var id = ev.target.id;
  if (id === 'ma-plus') { MA.etappen.push({ id: 'e' + Date.now(), ziel: '', km: '', auf: '', ab: '', pause: '' }); maSpeichern(); zeigeMarsch(); var f = document.querySelectorAll('#ma-etappen [data-ma="ziel"]'); f[f.length - 1].focus(); }
  else if (id === 'ma-kopieren') {
    var text = maText();
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(function () { maMeldung('Marschtabelle kopiert.'); }, function () { maMeldung('Kopieren wurde vom Browser verhindert.', true); });
  } else if (id === 'ma-pptx') {
    var r = maRechnen(), z = [{ t: 'Abmarsch ' + maUhr(maMin(MA.abmarsch)) + ' · ' + maZahlText(r.km) + ' km · ↑ ' + Math.round(r.auf) + ' / ↓ ' + Math.round(r.ab) + ' Hm · ' + maDauer(r.geh + r.pausen), fett: true }];
    r.zeilen.forEach(function (x) { z.push({ t: x.nr + '. ' + x.ziel + ': ab ' + maUhr(x.von) + ' · an ' + maUhr(x.an) + ' · ' + maZahlText(x.km) + ' km' + (x.pause ? ' · ' + x.pause + ' min Pause' : '') }); });
    msLaden(pptxBauen([{ titel: 'Marschtabelle', zeilen: z, fuss: 'Erstellt mit MeinKamerad am ' + new Date().toLocaleDateString('de-DE') + ' · Marschzeit nach DAV-Faustregel, Schätzung · Übungslage' }], 'Marschtabelle'), 'marschtabelle.pptx');
    maMeldung('PowerPoint gespeichert.');
  } else if (id === 'ma-leeren') {
    inlineAbfrage(ev.target.parentNode, { text: 'Alle Teilstrecken löschen?', ok: 'Löschen', gefahr: true, fertig: function () { MA.etappen = [{ id: 'e' + Date.now(), ziel: '', km: '', auf: '', ab: '', pause: '' }]; maSpeichern(); zeigeMarsch(); } });
  }
});
if (aktuelleAnsicht === 'marsch') zeigeMarsch();
