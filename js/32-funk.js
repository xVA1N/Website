/* MeinKamerad – Funk-Trainer: NATO-Alphabet als Karteikarten (Buchstabe → Wort oder Wort → Buchstabe, Kennungen buchstabieren).
   Lernstand nach Karteikasten (Fach 1 bis 5) im Browser. Werte in daten.js unter funk. Teil von index.html. */
'use strict';

var FK_D = D.funk, FK_KEY = 'meinkamerad-funk';
var FK = (function () { try { return JSON.parse(localStorage.getItem(FK_KEY) || '{}') || {}; } catch (e) { return {}; } })();
if (!FK.fach) FK.fach = {};
if (!FK.modus) FK.modus = 'buchstabe';
var FK_KARTE = null, FK_OFFEN = false;
function fkSpeichern() { try { localStorage.setItem(FK_KEY, JSON.stringify(FK)); } catch (e) { /* nicht speicherbar */ } }
function fkWort(b) { var x = FK_D.alphabet.filter(function (a) { return a[0] === b; })[0]; return x ? x[1] : b; }
// Kennung buchstabieren: Buchstaben als Wort, Ziffern bleiben (Ziffern-Sprechweise folgt, wenn eine Quelle vorliegt)
function fkBuchstabieren(t) { return String(t).toUpperCase().split('').filter(function (c) { return /[A-Z0-9]/.test(c); }).map(function (c) { return /[A-Z]/.test(c) ? fkWort(c) : c; }).join(' '); }
function fkKennung() {
  var b = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', z = '';
  for (var i = 0; i < 3; i++) z += b.charAt(Math.floor(Math.random() * 26));
  return z + ' ' + Math.floor(Math.random() * 90 + 10);
}
// Nächste Karte: bevorzugt niedrige Fächer, nicht dieselbe wie eben
function fkNaechste() {
  if (FK.modus === 'kennung') { var k = fkKennung(); FK_KARTE = { frage: k, antwort: fkBuchstabieren(k) }; FK_OFFEN = false; return; }
  var liste = FK_D.alphabet.map(function (a) { return { b: a[0], w: a[1], f: FK.fach[a[0]] || 1 }; });
  var min = Math.min.apply(null, liste.map(function (x) { return x.f; }));
  var pool = liste.filter(function (x) { return x.f <= min + 1 && (!FK_KARTE || x.b !== FK_KARTE.b); });
  pool = pool.concat(pool.filter(function (x) { return x.f === min; }));   // schwache Karten doppelt gewichten
  var x = pool[Math.floor(Math.random() * pool.length)];
  FK_KARTE = FK.modus === 'wort' ? { b: x.b, frage: x.w, antwort: x.b } : { b: x.b, frage: x.b, antwort: x.w };
  FK_OFFEN = false;
}
function zeigeFunk() {
  if (!FK_KARTE) fkNaechste();
  [['buchstabe', 'Buchstabe → Wort'], ['wort', 'Wort → Buchstabe'], ['kennung', 'Kennungen']].forEach(function (m) {
    var b = $('fk-m-' + m[0]); b.classList.toggle('aktiv', FK.modus === m[0]); b.setAttribute('aria-pressed', FK.modus === m[0]);
  });
  var k = $('fk-karte');
  k.classList.toggle('offen', FK_OFFEN);
  k.innerHTML = '<span class="fk-frage">' + esc(FK_KARTE.frage) + '</span>' + (FK_OFFEN ? '<span class="fk-antwort">' + esc(FK_KARTE.antwort) + '</span>' : '<span class="fk-tipp">Tippen zum Umdrehen</span>');
  k.setAttribute('aria-label', FK_OFFEN ? FK_KARTE.frage + ': ' + FK_KARTE.antwort : FK_KARTE.frage + ', tippen zum Umdrehen');
  $('fk-bewerten').hidden = !FK_OFFEN;
  $('fk-weiter').hidden = !FK_OFFEN || FK.modus !== 'kennung';
  $('fk-nochmal').hidden = $('fk-gewusst').hidden = FK.modus === 'kennung';
  // Lernstand: Karten in Fach 4 oder 5 gelten als sicher
  var sicher = FK_D.alphabet.filter(function (a) { return (FK.fach[a[0]] || 1) >= 4; }).length;
  $('fk-stand').innerHTML = '<div class="fk-balken"><i style="width:' + Math.round(sicher / 26 * 100) + '%"></i></div><span>' + sicher + ' von 26 Buchstaben sicher</span>';
  $('fk-tafel').innerHTML = FK_D.alphabet.map(function (a) {
    var f = FK.fach[a[0]] || 1;
    return '<div class="fk-z' + (f >= 4 ? ' sicher' : '') + '"><b>' + a[0] + '</b><span>' + a[1] + '</span></div>';
  }).join('');
}
$('fk-karte').addEventListener('click', function () { FK_OFFEN = !FK_OFFEN; zeigeFunk(); });
$('fk-karte').addEventListener('keydown', function (ev) { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); FK_OFFEN = !FK_OFFEN; zeigeFunk(); } });
$('view-funk').addEventListener('click', function (ev) {
  var id = ev.target.closest('button') ? ev.target.closest('button').id : '';
  if (/^fk-m-/.test(id)) { FK.modus = id.slice(5); fkSpeichern(); FK_KARTE = null; fkNaechste(); zeigeFunk(); }
  else if (id === 'fk-gewusst' || id === 'fk-nochmal') {
    var b = FK_KARTE.b, f = FK.fach[b] || 1;
    FK.fach[b] = id === 'fk-gewusst' ? Math.min(5, f + 1) : 1;
    fkSpeichern(); fkNaechste(); zeigeFunk();
  } else if (id === 'fk-weiter') { fkNaechste(); zeigeFunk(); }
  else if (id === 'fk-zuruecksetzen') {
    inlineAbfrage(ev.target.parentNode, { text: 'Lernstand wirklich zurücksetzen?', ok: 'Zurücksetzen', gefahr: true, fertig: function () { FK.fach = {}; fkSpeichern(); FK_KARTE = null; fkNaechste(); zeigeFunk(); } });
  }
});
$('fk-ein').addEventListener('input', function () { $('fk-aus').textContent = fkBuchstabieren(this.value) || ''; });
if (aktuelleAnsicht === 'funk') zeigeFunk();
