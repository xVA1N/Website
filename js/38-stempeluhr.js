/* MeinKamerad – Dienstzeit: Stempeluhr und Mehrarbeit (zusätzlich zur DuZ in js/05-duz.js).
   Teil von index.html, nach Urlaubskartei, DuZ und Startseite laden. Daten nur im Browser. */
'use strict';
if (!window.MK_DATEN) throw new Error('daten.js fehlt');

var ST_KEY = 'meinkamerad-stempel', MH_KEY = 'meinkamerad-mehrarbeit', RX_TAG = /^\d{4}-\d{2}-\d{2}$/;
var STEMPEL = (function () { try { var j = JSON.parse(localStorage.getItem(ST_KEY) || 'null'); if (j && RX_DT.test(j.start)) return j; } catch (e) { /* leer */ } return null; })();
var MEHRARBEIT = (function () {
  try {
    var j = JSON.parse(localStorage.getItem(MH_KEY) || 'null');
    if (Array.isArray(j)) return j.filter(function (x) { return x && x.id && RX_TAG.test(x.datum) && typeof x.std === 'number' && isFinite(x.std); });
  } catch (e) { /* leer */ }
  return [];
})();
var stBearbeiten = false, stLetzte = '';
function stSpeichern() { try { if (STEMPEL) localStorage.setItem(ST_KEY, JSON.stringify(STEMPEL)); else localStorage.removeItem(ST_KEY); } catch (e) { /* nicht speicherbar */ } }
function mhSpeichern() { try { localStorage.setItem(MH_KEY, JSON.stringify(MEHRARBEIT)); } catch (e) { /* nicht speicherbar */ } }
function jetztDt() { var d = new Date(); return iso(d) + 'T' + p2(d.getHours()) + ':' + p2(d.getMinutes()); }
function stHm(min) { var n = min < 0; min = Math.abs(Math.round(min)); return (n ? '−' : '') + Math.floor(min / 60) + ':' + p2(min % 60); }
function stdKurz(h) { return zahlDe(Math.round(h * 100) / 100) + ' Std.'; }

/* ===== Mehrarbeit ===== */
// Normale Dienstzeit eines Tages als Zeitfenster [Beginn, Ende] in Minuten ab 0 Uhr; frei = null
function mhFenster(d) {
  if (istFrei(d)) return null;
  var t = DZ_TAGE[d.getDay() - 1]; if (!t) return null;
  var z = dienstzeit(t[1]); if (!z.b || !z.e) return null;
  var b = minuten(z.b), e = minuten(z.e);
  return [b, e <= b ? e + 1440 : e];
}
// Mehrarbeit je Dienst in Minuten: Zeit außerhalb der normalen Dienstzeit (an freien Tagen der ganze Dienst)
function mhDienst(x) {
  if (!wochenStunden()) return 0;
  var t0 = vonIso(x.start.slice(0, 10)), s = minuten(x.start.slice(11)), dauer = duzDauer(x), ende = s + dauer, drin = 0;
  for (var k = -1; k * 1440 < ende; k++) {
    var f = mhFenster(plusTage(t0, k)); if (!f) continue;
    drin += Math.max(0, Math.min(ende, k * 1440 + f[1]) - Math.max(s, k * 1440 + f[0]));
  }
  return Math.max(0, dauer - drin);
}
function mhAuswerten(liste) { var r = {}; liste.forEach(function (x) { r[x.id] = mhDienst(x); }); return r; }
// Mehrarbeit eines Jahres in Stunden: Dienste (nach Beginn) und Einträge von Hand
function mhJahr(j) {
  var r = mhAuswerten(DUZ_DIENSTE), min = 0, hand = 0;
  DUZ_DIENSTE.forEach(function (x) { if (+x.start.slice(0, 4) === j) min += r[x.id]; });
  MEHRARBEIT.forEach(function (e) { if (+e.datum.slice(0, 4) === j) hand += e.std; });
  return Math.round((min / 60 + hand) * 100) / 100;
}

/* ===== Stempeluhr ===== */
function stLaufend() { return STEMPEL ? { id: '_lauf', start: STEMPEL.start, ende: jetztDt() } : null; }
function stLaufInfo() {
  var x = stLaufend(); if (!x) return null;
  var dauer = Math.max(0, duzDauer(x)), r = x.ende > x.start ? mhAuswerten(DUZ_DIENSTE.concat([x])) : { _lauf: 0 };
  return { dauer: dauer, ma: r._lauf || 0 };
}
function stSeitText() {
  return STEMPEL.start.slice(0, 10) === iso(new Date()) ? STEMPEL.start.slice(11) + ' Uhr' : dtKurz(STEMPEL.start) + ' Uhr';
}
function stHeuteText() {
  var d = new Date(), t = DZ_TAGE[d.getDay() - 1];
  if (!wochenStunden()) return 'Dienstzeiten im Profil eintragen, dann rechnet die Seite die Mehrarbeit aus';
  if (!t || istFrei(d)) return 'Heute dienstfrei: der ganze Dienst zählt als Mehrarbeit';
  var z = dienstzeit(t[1]);
  return z.b && z.e ? 'Normal heute: ' + z.b + ' – ' + z.e + ' Uhr' : 'Heute keine Dienstzeit eingetragen';
}
function stMeldung(t, fehler) { var m = $('st-meldung'); if (!m) return; m.className = 'u-meldung' + (fehler ? ' fehler' : ''); m.textContent = t; }

function stRender() {
  var o = $('st-uhr'); if (!o || stBearbeiten) return;
  var j = new Date().getFullYear(), monat = iso(new Date()).slice(0, 7), h = duzMonatAuswerten(monat, UZ.land), info = stLaufInfo();
  var kopf = info
    ? '<div class="st-status an"><span class="st-punkt" aria-hidden="true"></span>Im Dienst seit ' + stSeitText() + '</div>' +
      '<div class="st-zeit" aria-label="Bisher ' + stHm(info.dauer) + ' Stunden">' + stHm(info.dauer) + '</div>' +
      '<div class="st-ma' + (info.ma ? ' plus' : '') + '">' + (info.ma ? '+ ' + stHm(info.ma) + ' Std. Mehrarbeit' : esc(stHeuteText())) + '</div>' +
      '<button type="button" class="st-knopf ende" id="st-ende">Dienst beenden</button>' +
      '<div class="st-klein"><button type="button" class="st-link" id="st-beginn">Beginn ändern</button><button type="button" class="st-link" id="st-verwerfen">Verwerfen</button></div>'
    : '<div class="st-status">Nicht im Dienst</div>' +
      '<button type="button" class="st-knopf start" id="st-start">Dienst beginnen</button>' +
      '<div class="st-ma">' + esc(stHeuteText()) + '</div>';
  o.innerHTML = kopf +
    '<div class="st-kacheln">' +
    '<a href="#urlaub" class="st-kachel"><small>Mehrarbeit ' + j + '</small><b>' + stdKurz(mhJahr(j)) + '</b></a>' +
    '<div class="st-kachel"><small>DuZ im ' + MONATE[new Date().getMonth()] + '</small><b>' + stdKurz(h.so + h.sa + h.na) + '</b></div>' +
    '</div>';
}
function stStartRender() {
  var o = $('ck-stempel'); if (!o) return;
  var info = stLaufInfo();
  o.innerHTML = '<button type="button" class="ck-st-knopf' + (info ? ' an' : '') + '" data-st="' + (info ? 'ende' : 'start') + '">' +
    '<span class="ck-st-rund" aria-hidden="true">' + (info ? '<i class="ck-st-stop"></i>' : '<i class="ck-st-play"></i>') + '</span>' +
    '<span><b>' + (info ? 'Dienst beenden' : 'Dienst beginnen') + '</b><small>' +
    esc(info ? 'Im Dienst seit ' + stSeitText() + ' · ' + stHm(info.dauer) + ' Std.' + (info.ma ? ' · +' + stHm(info.ma) + ' Mehrarbeit' : '') : (stLetzte || stHeuteText())) + '</small></span></button>' +
    '<a class="ck-st-mehr" href="#duz" aria-label="Dienstzeit öffnen"><span aria-hidden="true">›</span></a>';
}
function stAlles() {
  stRender(); stStartRender();
  if (typeof aktuelleAnsicht !== 'undefined' && aktuelleAnsicht === 'duz') mhRender();
}

function stBeginnen() {
  if (STEMPEL) return;
  STEMPEL = { start: jetztDt() }; stLetzte = '';
  stSpeichern(); stMeldung('Dienst begonnen um ' + STEMPEL.start.slice(11) + ' Uhr. Du kannst die App schließen, die Zeit läuft weiter.');
  stAlles();
}
function stBeenden() {
  if (!STEMPEL) return;
  var neu = { id: 'd' + Date.now(), start: STEMPEL.start, ende: jetztDt() };
  if (neu.ende <= neu.start) { STEMPEL = null; stSpeichern(); stMeldung('Kürzer als eine Minute, nicht gespeichert.'); stAlles(); return; }
  if (duzDauer(neu) > DUZ_MAX_TAGE * 1440) { stMeldung('Der Dienst läuft länger als ' + DUZ_MAX_TAGE + ' Tage. Bitte den Beginn ändern oder verwerfen und von Hand eintragen.', true); return; }
  var konflikt = DUZ_DIENSTE.filter(function (x) { return x.start < neu.ende && neu.start < x.ende; })[0];
  if (konflikt) { stMeldung('Überschneidet sich mit dem Dienst ' + dtKurz(konflikt.start) + ' bis ' + dtKurz(konflikt.ende) + '. Bitte den Beginn ändern.', true); return; }
  var ma = mhAuswerten(DUZ_DIENSTE.concat([neu]))[neu.id], r = duzDienstAuswerten(neu, '', UZ.land);
  DUZ_DIENSTE.push(neu);
  DUZ_DIENSTE.sort(function (a, b) { return a.start < b.start ? -1 : 1; });
  duzSpeichern();
  STEMPEL = null; stSpeichern();
  var duz = r.so + r.sa + r.na;
  stLetzte = 'Gespeichert: ' + stHm(r.dauer) + ' Std.' + (ma ? ', davon ' + stHm(ma) + ' Mehrarbeit' : '') + (duz ? ', ' + stHm(duz) + ' DuZ' : '');
  stMeldung(stLetzte + '.');
  if (typeof render === 'function') render();
  stAlles();
  if (typeof aktuelleAnsicht !== 'undefined' && aktuelleAnsicht === 'start' && typeof renderCockpit === 'function') renderCockpit();
}
function stBeginnForm() {
  var o = $('st-uhr'); if (!o || !STEMPEL) return;
  stBearbeiten = true;
  o.innerHTML = '<p class="hint" style="margin-top:0">Wann hast du den Dienst begonnen?</p>' +
    '<div class="u-felder"><div><label class="label" for="st-b-tag" style="display:block">Tag</label><input type="date" id="st-b-tag" value="' + STEMPEL.start.slice(0, 10) + '"></div>' +
    '<div><label class="label" for="st-b-zeit" style="display:block">Uhrzeit</label><input type="time" id="st-b-zeit" step="60" value="' + STEMPEL.start.slice(11) + '"></div></div>' +
    '<div class="dg-aktionen"><button type="button" class="knopf primaer" id="st-b-ok">Übernehmen</button><button type="button" class="knopf sekundaer" id="st-b-abbr">Abbrechen</button></div>';
  $('st-b-zeit').focus();
}
function stBeginnUebernehmen() {
  var t = $('st-b-tag').value, z = $('st-b-zeit').value, neu = t + 'T' + z;
  if (!RX_DT.test(neu)) { stMeldung('Bitte Tag und Uhrzeit eintragen.', true); return; }
  if (neu > jetztDt()) { stMeldung('Der Beginn liegt in der Zukunft.', true); return; }
  if (duzDauer({ start: neu, ende: jetztDt() }) > DUZ_MAX_TAGE * 1440) { stMeldung('Der Beginn liegt mehr als ' + DUZ_MAX_TAGE + ' Tage zurück.', true); return; }
  STEMPEL.start = neu; stSpeichern(); stBearbeiten = false;
  stMeldung('Beginn geändert auf ' + dtKurz(neu) + ' Uhr.');
  stAlles();
}

$('st-uhr').addEventListener('click', function (e) {
  var b = e.target.closest('button'); if (!b) return;
  if (b.id === 'st-start') stBeginnen();
  else if (b.id === 'st-ende') stBeenden();
  else if (b.id === 'st-beginn') stBeginnForm();
  else if (b.id === 'st-b-ok') stBeginnUebernehmen();
  else if (b.id === 'st-b-abbr') { stBearbeiten = false; stMeldung(''); stAlles(); }
  else if (b.id === 'st-verwerfen') {
    inlineAbfrage(b.parentNode, { text: 'Laufenden Dienst verwerfen? Er wird nicht gespeichert.', ok: 'Verwerfen', gefahr: true, fertig: function () {
      STEMPEL = null; stSpeichern(); stMeldung('Dienst verworfen.'); stAlles();
    } });
  }
});
$('ck-stempel').addEventListener('click', function (e) {
  var b = e.target.closest('[data-st]'); if (!b) return;
  if (b.getAttribute('data-st') === 'start') stBeginnen(); else stBeenden();
  stStartRender();
});

/* ===== Mehrarbeit-Liste auf der Seite Dienstzeit ===== */
function mhMeldung(t, fehler) { $('mh-meldung').className = 'u-meldung' + (fehler ? ' fehler' : ''); $('mh-meldung').textContent = t; }
function mhRender() {
  var j = +(state.duzMonat || iso(new Date())).slice(0, 4), r = mhAuswerten(DUZ_DIENSTE), zeilen = [], ausDiensten = 0, vonHand = 0;
  DUZ_DIENSTE.forEach(function (x) {
    if (+x.start.slice(0, 4) !== j) return;
    ausDiensten += r[x.id];
    if (r[x.id]) zeilen.push({ k: x.start, html: '<div class="fav-item"><div class="zeile" style="cursor:default"><span class="n">' + dtKurz(x.start) + ' bis ' + (x.ende.slice(0, 10) === x.start.slice(0, 10) ? x.ende.slice(11) : dtKurz(x.ende)) + '</span>' +
      '<span class="r">+' + stdKurz(r[x.id] / 60) + '</span><span class="s">Dienst · ' + stHm(duzDauer(x)) + ' Std. insgesamt</span></div></div>' });
  });
  MEHRARBEIT.forEach(function (e) {
    if (+e.datum.slice(0, 4) !== j) return;
    vonHand += e.std;
    zeilen.push({ k: e.datum + 'T99', html: '<div class="fav-item"><div class="zeile" style="cursor:default"><span class="n">' + datumKurz(e.datum).slice(0, -5) + '</span>' +
      '<span class="r">' + (e.std > 0 ? '+' : '−') + stdKurz(Math.abs(e.std)) + '</span><span class="s">Von Hand' + (e.notiz ? ' · ' + esc(e.notiz) : '') + '</span></div>' +
      '<span class="u-eintrag-akt"><button type="button" data-mh-weg="' + esc(e.id) + '" aria-label="Mehrarbeit vom ' + datumKurz(e.datum) + ' löschen">Löschen</button></span></div>' });
  });
  zeilen.sort(function (a, b) { return a.k < b.k ? 1 : -1; });
  $('mh-titel').textContent = 'Mehrarbeit ' + j;
  $('mh-summe').innerHTML = '<p class="mh-gesamt"><strong>' + stdKurz(mhJahr(j)) + '</strong>' +
    (zeilen.length ? '<small>' + stdKurz(ausDiensten / 60) + ' aus Diensten · ' + stdKurz(vonHand) + ' von Hand</small>' : '') + '</p>' +
    (!wochenStunden() ? '<p class="hint">Trag zuerst deine Dienstzeiten im <a href="#profil">Profil</a> ein. Ohne sie zählt die Seite bei Diensten keine Mehrarbeit.</p>' : '');
  $('mh-liste').hidden = !zeilen.length;
  $('mh-liste').innerHTML = zeilen.map(function (z) { return z.html; }).join('');
  if (!$('mh-datum').value) $('mh-datum').value = iso(new Date());
}
$('mh-add').addEventListener('click', function () {
  var t = $('mh-datum').value, s = parseFloat(String($('mh-std').value).replace(',', '.'));
  var art = document.querySelector('input[name="mh-art"]:checked');
  if (!RX_TAG.test(t)) { mhMeldung('Bitte einen Tag wählen.', true); return; }
  if (!isFinite(s) || s <= 0 || s > 100) { mhMeldung('Bitte Stunden zwischen 0 und 100 eintragen, z. B. 2,5.', true); return; }
  if (art && art.value === '-1') s = -s;
  MEHRARBEIT.push({ id: 'm' + Date.now(), datum: t, std: Math.round(s * 100) / 100, notiz: $('mh-notiz').value.trim().slice(0, 60) });
  mhSpeichern();
  if (+t.slice(0, 4) !== +(state.duzMonat || '').slice(0, 4)) state.duzMonat = t.slice(0, 7);
  mhMeldung('Eingetragen: ' + (s > 0 ? '+' : '') + stdKurz(s) + ' am ' + datumKurz(t) + '.');
  $('mh-std').value = ''; $('mh-notiz').value = '';
  Array.prototype.forEach.call(document.querySelectorAll('input[name="mh-art"]'), function (r) { r.checked = r.value === '1'; });
  if (typeof render === 'function') render(); else stAlles();
});
$('mh-liste').addEventListener('click', function (e) {
  var b = e.target.closest('button[data-mh-weg]'); if (!b) return;
  MEHRARBEIT = MEHRARBEIT.filter(function (x) { return x.id !== b.getAttribute('data-mh-weg'); });
  mhSpeichern(); mhMeldung('Eintrag gelöscht.');
  stAlles();
});

// In bestehende Darstellung einhängen: Seite Dienstzeit und Startseite
var stRenderDuzAlt = renderDuzSeite;
renderDuzSeite = function (d, land) { stRenderDuzAlt(d, land); stRender(); mhRender(); };
var stRenderCockpitAlt = renderCockpit;
renderCockpit = function () { stRenderCockpitAlt(); stStartRender(); };
// Uhr weiterlaufen lassen und nach dem Zurückkehren in die App sofort aktualisieren
setInterval(function () { if (STEMPEL && (aktuelleAnsicht === 'duz' || aktuelleAnsicht === 'start')) { stRender(); stStartRender(); } }, 15000);
document.addEventListener('visibilitychange', function () { if (!document.hidden && STEMPEL) { stRender(); stStartRender(); } });
stStartRender();
if (aktuelleAnsicht === 'duz') { stRender(); mhRender(); }
