/* MeinKamerad – Basis-Fitness-Test: Ergebnisse eintragen, Mindestanforderungen prüfen, Verlauf je Disziplin.
   Mindestwerte in daten.js unter bft (Quelle bundeswehr.de). Punkte nach Alter/Geschlecht sind nicht enthalten.
   Teil von index.html, Reihenfolge der Skripte beachten. */
'use strict';

var BFT_D = D.bft, BFT_KEY = 'meinkamerad-bft';
var BFT = (function () { try { var x = JSON.parse(localStorage.getItem(BFT_KEY) || '{}'); return x && Array.isArray(x.liste) ? x : { liste: [] }; } catch (e) { return { liste: [] }; } })();
function bftSpeichern() { try { localStorage.setItem(BFT_KEY, JSON.stringify(BFT)); return true; } catch (e) { return false; } }
var BFT_DISZ = [
  { id: 'sprint', name: '11 × 10 m Sprint', kurz: 'Sprint', besser: -1, ok: function (v) { return v < BFT_D.sprintUnter; }, regel: 'unter ' + BFT_D.sprintUnter + ' s' },
  { id: 'klimmhang', name: 'Klimmhang', kurz: 'Klimmhang', besser: 1, ok: function (v) { return v > BFT_D.klimmhangUeber; }, regel: 'länger als ' + BFT_D.klimmhangUeber + ' s' },
  { id: 'lauf', name: '1000 m Lauf', kurz: '1000 m', besser: -1, ok: function (v) { return v < BFT_D.laufUnter; }, regel: 'unter ' + bftZeit(BFT_D.laufUnter) + ' min' }
];
// „4:05“ oder „245“ → Sekunden; „48,2“ → 48.2
function bftLesen(t, minuten) {
  t = String(t || '').trim().replace(',', '.'); if (!t) return null;
  var m = t.match(/^(\d{1,2}):(\d{1,2}(?:\.\d+)?)$/);
  if (m) return +m[1] * 60 + +m[2];
  var v = parseFloat(t); if (!isFinite(v) || v < 0) return NaN;
  return minuten && v < 15 ? v * 60 : v;   // „4.5“ beim Lauf als Minuten lesen
}
function bftZeit(s) { var m = Math.floor(s / 60), r = Math.round((s - m * 60) * 10) / 10; if (r >= 60) { m++; r -= 60; } return m + ':' + (r < 10 ? '0' : '') + String(r).replace('.', ','); }
function bftText(d, v) { return d.id === 'lauf' ? bftZeit(v) + ' min' : String(Math.round(v * 10) / 10).replace('.', ',') + ' s'; }
function bftBestanden(e) { return BFT_DISZ.every(function (d) { return typeof e[d.id] === 'number' && d.ok(e[d.id]); }); }
function zeigeBft() {
  if (document.activeElement !== $('bft-datum') && !$('bft-datum').value) datumSetzen($('bft-datum'), iso(new Date()));
  var liste = BFT.liste.slice().sort(function (a, b) { return a.datum < b.datum ? 1 : -1; }), o = $('bft-liste');
  if (!liste.length) { o.innerHTML = '<p class="hint">Noch keine Ergebnisse. Trag oben deinen letzten BFT ein.</p>'; $('bft-verlauf').innerHTML = ''; return; }
  o.innerHTML = liste.map(function (e) {
    var ok = bftBestanden(e);
    return '<div class="bft-eintrag"><div class="bft-kopf"><b>' + esc(datumText(vonIso(e.datum))) + '</b><span class="bft-marke ' + (ok ? 'gut' : 'schlecht') + '">' + (ok ? 'bestanden' : 'nicht bestanden') + '</span>' +
      '<button type="button" class="link-knopf" data-bft-weg="' + e.id + '" aria-label="Ergebnis vom ' + esc(datumText(vonIso(e.datum))) + ' löschen">Löschen</button></div>' +
      BFT_DISZ.map(function (d) { var v = e[d.id], g = typeof v === 'number' && d.ok(v); return '<div class="bft-zeile"><span>' + d.kurz + '</span><b>' + (typeof v === 'number' ? bftText(d, v) : '–') + '</b><i class="' + (g ? 'gut' : 'schlecht') + '" aria-label="' + (g ? 'erfüllt' : 'nicht erfüllt') + '">' + (g ? '✓' : '✗') + '</i></div>'; }).join('') + '</div>';
  }).join('');
  // Verlauf: je Disziplin eine kleine Linie, Mindestwert gestrichelt
  var alt = liste.slice().reverse();
  $('bft-verlauf').innerHTML = alt.length < 2 ? '<p class="hint">Ab zwei Ergebnissen siehst du hier deinen Verlauf.</p>' : BFT_DISZ.map(function (d) {
    var pts = alt.filter(function (e) { return typeof e[d.id] === 'number'; });
    if (pts.length < 2) return '';
    var werte = pts.map(function (e) { return e[d.id]; }), grenze = d.id === 'sprint' ? BFT_D.sprintUnter : d.id === 'klimmhang' ? BFT_D.klimmhangUeber : BFT_D.laufUnter;
    var lo = Math.min.apply(null, werte.concat([grenze])), hi = Math.max.apply(null, werte.concat([grenze])), sp = hi - lo || 1;
    var W = 300, H = 90, P = 8, x = function (i) { return P + i * (W - 2 * P) / (pts.length - 1); }, y = function (v) { return P + (hi - v) / sp * (H - 2 * P); };
    var letzter = werte[werte.length - 1], erster = werte[0], besser = (letzter - erster) * d.besser > 0;
    return '<div class="bft-diagramm"><div class="bft-kopf"><b>' + d.name + '</b><span>' + (letzter === erster ? 'unverändert' : (besser ? 'besser' : 'schlechter') + ' seit ' + esc(datumText(vonIso(pts[0].datum)))) + '</span></div>' +
      '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Verlauf ' + d.name + '"><line x1="' + P + '" x2="' + (W - P) + '" y1="' + y(grenze) + '" y2="' + y(grenze) + '" class="bft-grenze"/>' +
      '<polyline points="' + werte.map(function (v, i) { return x(i) + ',' + y(v); }).join(' ') + '" class="bft-linie"/>' +
      werte.map(function (v, i) { return '<circle cx="' + x(i) + '" cy="' + y(v) + '" r="3.5" class="bft-punkt"><title>' + esc(datumText(vonIso(pts[i].datum))) + ': ' + bftText(d, v) + '</title></circle>'; }).join('') + '</svg>' +
      '<small>Gestrichelt: Mindestanforderung (' + d.regel + ')</small></div>';
  }).join('');
}
$('bft-form').addEventListener('submit', function (ev) {
  ev.preventDefault();
  var m = $('bft-meldung'), datum = datumWert($('bft-datum'), '');
  var e = { id: 'b' + Date.now(), datum: datum, sprint: bftLesen($('bft-sprint').value), klimmhang: bftLesen($('bft-klimmhang').value), lauf: bftLesen($('bft-lauf').value, true) };
  m.className = 'u-meldung fehler';
  if (!datum) { m.textContent = 'Trag das Datum ein (TT.MM.JJJJ).'; return; }
  if ([e.sprint, e.klimmhang, e.lauf].some(function (v) { return v !== null && isNaN(v); })) { m.textContent = 'Eine Zeit ist nicht lesbar. Beispiele: 48,2 · 32 · 4:05'; return; }
  if (e.sprint === null && e.klimmhang === null && e.lauf === null) { m.textContent = 'Trag mindestens eine Disziplin ein.'; return; }
  BFT_DISZ.forEach(function (d) { if (e[d.id] === null) delete e[d.id]; });
  BFT.liste.push(e);
  if (!bftSpeichern()) { BFT.liste.pop(); m.textContent = 'Speicher voll.'; return; }
  m.className = 'u-meldung';
  m.textContent = bftBestanden(e) ? 'Gespeichert: bestanden.' : 'Gespeichert. ' + BFT_DISZ.filter(function (d) { return !(typeof e[d.id] === 'number' && d.ok(e[d.id])); }).map(function (d) { return d.kurz + ' (' + d.regel + ')'; }).join(', ') + ' noch nicht erfüllt.';
  ['bft-sprint', 'bft-klimmhang', 'bft-lauf'].forEach(function (k) { $(k).value = ''; });
  zeigeBft();
});
$('bft-liste').addEventListener('click', function (ev) {
  var b = ev.target.closest('[data-bft-weg]'); if (!b) return;
  var id = b.getAttribute('data-bft-weg');
  inlineAbfrage(b.parentNode, { text: 'Ergebnis löschen?', ok: 'Löschen', gefahr: true, fertig: function () { BFT.liste = BFT.liste.filter(function (x) { return x.id !== id; }); bftSpeichern(); zeigeBft(); } });
});
$('bft-datum').addEventListener('input', function () { if (datumKomplett(this)) $('bft-meldung').textContent = ''; });
if (aktuelleAnsicht === 'bft') zeigeBft();
