/* MeinKamerad – Lernen: Lernkarten und Quiz zu Dienstgraden mit Abzeichen, militärischen Symbolen (Truppengattung, Größe)
   und Fahrzeugen und Waffen aus dem Lexikon. Quiz: 10 Fragen mit vier Antworten; Lernkarten: umdrehen und selbst bewerten,
   nicht Gewusstes kommt wieder. Stand je Thema im Browser. Teil von index.html, Reihenfolge der Skripte beachten. */
'use strict';

var LN_KEY = 'meinkamerad-lernen';
// Truppengattungen nach APP-6D (Land, Einheit): [Code, Name]
var LN_TRUPPE = [
  ['121100', 'Infanterie (Jäger)'], ['121102', 'Panzergrenadiere'], ['120500', 'Panzertruppe'], ['121300', 'Aufklärung'], ['140700', 'Pioniere'],
  ['130300', 'Artillerie'], ['130100', 'Flugabwehr'], ['130800', 'Mörser'], ['120600', 'Heeresflieger'], ['111000', 'Fernmelder'],
  ['161300', 'Sanitätsdienst'], ['163400', 'Versorgung'], ['161100', 'Instandsetzung'], ['163600', 'Transport'], ['140100', 'ABC-Abwehr'],
  ['141200', 'Feldjäger'], ['150500', 'Elektronische Kampfführung'], ['121700', 'Spezialkräfte'], ['121500', 'Scharfschützen']
];
// Größen (Echelon): [Code, Name]
var LN_GROESSE = [['11', 'Trupp (Team)'], ['12', 'Trupp •'], ['13', 'Gruppe ••'], ['14', 'Zug •••'], ['15', 'Kompanie I'], ['16', 'Bataillon II'], ['18', 'Brigade X'], ['21', 'Division XX']];
var LN_THEMEN = {
  dienstgrade: { name: 'Dienstgrade', text: 'Abzeichen erkennen, je Teilstreitkraft' },
  zeichen: { name: 'Militärische Symbole', text: 'Truppengattung und Größe nach APP-6' },
  lexikon: { name: 'Fahrzeuge und Waffen', text: 'An den technischen Daten aus dem Lexikon erkennen' }
};

function lnLaden() { try { var d = JSON.parse(localStorage.getItem(LN_KEY) || 'null'); if (d && typeof d === 'object') return d; } catch (e) { /* neu */ } return {}; }
var LN = lnLaden();
function lnSpeichern() { try { localStorage.setItem(LN_KEY, JSON.stringify(LN)); } catch (e) { /* voll */ } }
function lnMischen(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

// Karten je Thema: { id, frage (HTML), antwort (Text), gruppe (für falsche Antworten aus derselben Art) }
function lnKarten(thema) {
  if (thema === 'dienstgrade') {
    var tsk = state.tsk;
    return DIENSTGRADE.filter(function (d) { return d.n[tsk] && RANG[d.id] && !/_ua$|_fa$/.test(d.id); }).map(function (d) {
      return { id: 'dg/' + tsk + '/' + d.id, bild: '<span class="ln-abzeichen">' + rangBild(d.id) + '</span>', frage: 'Welcher Dienstgrad ist das?', antwort: d.n[tsk].replace(/ \(z\. B\..*\)$/, ''), gruppe: 'dg' };
    });
  }
  if (thema === 'zeichen') {
    if (!window.ms) return [];
    var k = [];
    LN_TRUPPE.forEach(function (t) {
      k.push({ id: 'tg/' + t[0], sidc: '10031000' + '14' + t[0] + '0000', frage: 'Welche Truppengattung zeigt das Zeichen?', antwort: t[1], gruppe: 'tg' });
    });
    LN_GROESSE.forEach(function (g) {
      k.push({ id: 'gr/' + g[0], sidc: '10031000' + g[0] + '1211000000', frage: 'Welche Größe zeigt das Zeichen über dem Rahmen?', antwort: g[1], gruppe: 'gr' });
    });
    k.forEach(function (x) { x.bild = '<span class="ln-zeichen">' + msSymbolAus({ sidc: x.sidc, opt: { standard: 'APP6' } }, 70).asSVG() + '</span>'; });
    return k;
  }
  if (thema === 'lexikon') {
    return LEXIKON.map(function (e) {
      var daten = e.daten.filter(function (d) { return !/^Maße/.test(d[0]); }).slice(0, 4);
      return { id: 'lx/' + e.id, bild: '<dl class="ln-daten">' + daten.map(function (d) { return '<dt>' + esc(d[0]) + '</dt><dd>' + esc(d[1]) + '</dd>'; }).join('') + '</dl>',
        frage: e.art + ': Was ist das?', antwort: e.name, gruppe: 'lx' };
    });
  }
  return [];
}
function lnStand(thema) { var s = LN[thema] || {}; return { richtig: s.richtig || 0, gesamt: s.gesamt || 0, offen: s.offen || [] }; }

var lnLauf = null;   // { thema, modus, karten, i, richtig, falsch: [] }
function zeigeLernen() {
  if (lnLauf) { lnFrageZeigen(); return; }
  $('ln-start').hidden = false; $('ln-lauf').hidden = true;
  var lade = !window.ms ? ladeMilsymbol().then(function () { if (!lnLauf && aktuelleAnsicht === 'lernen') zeigeLernen(); }, function () {}) : null;
  $('ln-themen').innerHTML = Object.keys(LN_THEMEN).map(function (k) {
    var t = LN_THEMEN[k], st = lnStand(k), quote = st.gesamt ? Math.round(st.richtig / st.gesamt * 100) + ' % richtig' : 'noch nicht geübt';
    return '<div class="ln-thema"><div><b>' + esc(t.name) + '</b><small>' + esc(t.text) + ' · ' + quote + (st.offen.length ? ' · ' + st.offen.length + ' zum Wiederholen' : '') + '</small></div>' +
      '<div class="ln-knoepfe"><button type="button" class="knopf primaer" data-ln="' + k + '" data-modus="quiz">Quiz</button><button type="button" class="knopf sekundaer" data-ln="' + k + '" data-modus="karten">Lernkarten</button>' +
      (st.offen.length ? '<button type="button" class="knopf sekundaer" data-ln="' + k + '" data-modus="fehler">Fehler üben</button>' : '') + '</div></div>';
  }).join('');
  return lade;
}
function lnStarten(thema, modus) {
  var alle = lnKarten(thema);
  if (!alle.length) { $('ln-meldung').textContent = 'Die Zeichen-Bibliothek lädt noch, bitte gleich noch einmal tippen.'; return; }
  var auswahl = modus === 'fehler' ? alle.filter(function (k) { return lnStand(thema).offen.indexOf(k.id) >= 0; }) : lnMischen(alle);
  if (modus !== 'karten') auswahl = auswahl.slice(0, 10);
  lnLauf = { thema: thema, modus: modus === 'fehler' ? 'quiz' : modus, alle: alle, karten: lnMischen(auswahl), i: 0, richtig: 0, falsch: [], offen: false };
  $('ln-meldung').textContent = '';
  zeigeLernen(); window.scrollTo(0, 0);
}
function lnFrageZeigen() {
  var L = lnLauf, k = L.karten[L.i];
  $('ln-start').hidden = true; $('ln-lauf').hidden = false;
  $('ln-kopf').textContent = LN_THEMEN[L.thema].name + ' · ' + (L.modus === 'karten' ? 'Lernkarte' : 'Frage') + ' ' + (L.i + 1) + ' von ' + L.karten.length;
  $('ln-balken').style.width = Math.round(L.i / L.karten.length * 100) + '%';
  var h = '<p class="ln-frage">' + esc(k.frage) + '</p><div class="ln-bild">' + k.bild + '</div>';
  if (L.modus === 'karten') {
    h += L.offen ? '<p class="ln-antwort">' + esc(k.antwort) + '</p><div class="ln-knoepfe ln-mitte"><button type="button" class="knopf sekundaer" data-ln-karte="nochmal">Nochmal</button><button type="button" class="knopf primaer" data-ln-karte="gewusst">Gewusst</button></div>'
      : '<div class="ln-knoepfe ln-mitte"><button type="button" class="knopf primaer" data-ln-karte="umdrehen">Umdrehen</button></div>';
  } else {
    if (!k.optionen) {
      var andere = lnMischen(L.alle.filter(function (x) { return x.gruppe === k.gruppe && x.antwort !== k.antwort; }).map(function (x) { return x.antwort; }))
        .filter(function (a, i, arr) { return arr.indexOf(a) === i; }).slice(0, 3);
      k.optionen = lnMischen(andere.concat([k.antwort]));
    }
    h += '<div class="ln-optionen">' + k.optionen.map(function (o, i) {
      var cls = k.gewaehlt === undefined ? '' : o === k.antwort ? ' richtig' : o === k.gewaehlt ? ' falsch' : '';
      return '<button type="button" class="ln-option' + cls + '" data-ln-o="' + i + '"' + (k.gewaehlt !== undefined ? ' disabled' : '') + '>' + esc(o) + '</button>';
    }).join('') + '</div>';
    if (k.gewaehlt !== undefined) h += '<p class="ln-rueck ' + (k.gewaehlt === k.antwort ? 'gut' : 'schlecht') + '">' + (k.gewaehlt === k.antwort ? 'Richtig.' : 'Richtig wäre: ' + esc(k.antwort)) + '</p>' +
      '<div class="ln-knoepfe ln-mitte"><button type="button" class="knopf primaer" data-ln-weiter>' + (L.i + 1 < L.karten.length ? 'Weiter' : 'Auswertung') + '</button></div>';
  }
  $('ln-karte').innerHTML = h;
}
// Ergebnis merken: falsch Beantwortetes kommt in „Fehler üben“, richtig Beantwortetes fällt dort heraus
function lnMerken(k, richtig) {
  var st = LN[lnLauf.thema] = LN[lnLauf.thema] || { richtig: 0, gesamt: 0, offen: [] };
  st.gesamt++; if (richtig) st.richtig++;
  st.offen = (st.offen || []).filter(function (id) { return id !== k.id; });
  if (!richtig) st.offen.push(k.id);
  lnSpeichern();
}
function lnWeiter() {
  var L = lnLauf;
  if (L.i + 1 < L.karten.length) { L.i++; L.offen = false; lnFrageZeigen(); return; }
  $('ln-balken').style.width = '100%';
  $('ln-karte').innerHTML = '<div class="ln-ende"><b>' + L.richtig + ' von ' + L.karten.length + '</b><span>' + (L.modus === 'karten' ? 'gewusst' : 'richtig') + '</span></div>' +
    (L.falsch.length ? '<p class="hint">Zum Wiederholen gemerkt: ' + L.falsch.map(function (k) { return esc(k.antwort); }).join(', ') + '.</p>' : '<p class="hint">Alles gewusst.</p>') +
    '<div class="ln-knoepfe ln-mitte"><button type="button" class="knopf sekundaer" data-ln-ende>Zur Übersicht</button><button type="button" class="knopf primaer" data-ln-nochmal>Noch eine Runde</button></div>';
}
$('ln-themen').addEventListener('click', function (ev) { var b = ev.target.closest('[data-ln]'); if (b) lnStarten(b.getAttribute('data-ln'), b.getAttribute('data-modus')); });
$('ln-karte').addEventListener('click', function (ev) {
  var b = ev.target.closest('button'), L = lnLauf; if (!b || !L) return;
  var k = L.karten[L.i];
  if (b.hasAttribute('data-ln-o')) {
    k.gewaehlt = k.optionen[+b.getAttribute('data-ln-o')];
    var ok = k.gewaehlt === k.antwort; if (ok) L.richtig++; else L.falsch.push(k);
    lnMerken(k, ok); lnFrageZeigen(); return;
  }
  if (b.hasAttribute('data-ln-weiter')) { lnWeiter(); return; }
  var kt = b.getAttribute('data-ln-karte');
  if (kt === 'umdrehen') { L.offen = true; lnFrageZeigen(); return; }
  if (kt) { var gut = kt === 'gewusst'; if (gut) L.richtig++; else { L.falsch.push(k); L.karten.push(k); } lnMerken(k, gut); lnWeiter(); return; }
  if (b.hasAttribute('data-ln-nochmal')) { lnStarten(L.thema, L.modus); return; }
  if (b.hasAttribute('data-ln-ende')) { lnLauf = null; zeigeLernen(); }
});
$('ln-abbrechen').addEventListener('click', function () { lnLauf = null; zeigeLernen(); });
$('tsk').addEventListener('change', function () { if (aktuelleAnsicht === 'lernen' && !lnLauf) setTimeout(zeigeLernen, 0); });
window.addEventListener('hashchange', function () { if (location.hash !== '#lernen') lnLauf = null; });
if (aktuelleAnsicht === 'lernen') zeigeLernen();
