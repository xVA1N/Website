/* MeinKamerad – Dienstzeit: Stempeluhr und Mehrarbeit (zusätzlich zur DuZ in js/05-duz.js).
   Regeln aus der Soldatenarbeitszeitverordnung und § 30c SG, Werte in daten.js unter „arbeitszeit“.
   Teil von index.html, nach Urlaubskartei, DuZ und Startseite laden. Daten nur im Browser. */
'use strict';
if (!window.MK_DATEN) throw new Error('daten.js fehlt');

var AZ = D.arbeitszeit;
var ST_KEY = 'meinkamerad-stempel', ST_ART_KEY = 'meinkamerad-stempel-art', MH_KEY = 'meinkamerad-mehrarbeit', RX_TAG = /^\d{4}-\d{2}-\d{2}$/;
var STEMPEL = (function () { try { var j = JSON.parse(localStorage.getItem(ST_KEY) || 'null'); if (j && RX_DT.test(j.start)) return j; } catch (e) { /* leer */ } return null; })();
var MEHRARBEIT = (function () {
  try {
    var j = JSON.parse(localStorage.getItem(MH_KEY) || 'null');
    if (Array.isArray(j)) return j.filter(function (x) { return x && x.id && RX_TAG.test(x.datum) && typeof x.std === 'number' && isFinite(x.std); });
  } catch (e) { /* leer */ }
  return [];
})();
var stArt = (function () { try { var a = localStorage.getItem(ST_ART_KEY); return DIENST_ARTEN[a] ? a : 'dienst'; } catch (e) { return 'dienst'; } })();
var stBearbeiten = false, stLetzte = '';
function stSpeichern() { try { if (STEMPEL) localStorage.setItem(ST_KEY, JSON.stringify(STEMPEL)); else localStorage.removeItem(ST_KEY); } catch (e) { /* nicht speicherbar */ } }
function mhSpeichern() { try { localStorage.setItem(MH_KEY, JSON.stringify(MEHRARBEIT)); } catch (e) { /* nicht speicherbar */ } }
function jetztDt() { var d = new Date(); return iso(d) + 'T' + p2(d.getHours()) + ':' + p2(d.getMinutes()); }
function stHm(min) { var n = min < 0; min = Math.abs(Math.round(min)); return (n ? '−' : '') + Math.floor(min / 60) + ':' + p2(min % 60); }
function stdKurz(h) { return zahlDe(Math.round(h * 100) / 100) + ' Std.'; }

/* ===== Mehrarbeit nach SAZV ===== */
// Normale Dienstzeit eines Tages: Zeitfenster [Beginn, Ende] in Minuten ab 0 Uhr und Pause; frei = null
function mhFenster(d) {
  if (istFrei(d)) return null;
  var t = DZ_TAGE[d.getDay() - 1]; if (!t) return null;
  var z = dienstzeit(t[1]); if (!z.b || !z.e) return null;
  var b = minuten(z.b), e = minuten(z.e);
  return [b, e <= b ? e + 1440 : e, z.p];
}
// Pflichtpause nach § 7 SAZV für eine Dienstdauer in Minuten
function mhPflichtpause(min) { var p = 0; AZ.pausen.forEach(function (x) { if (min > x[0]) p = x[1]; }); return p; }
// Ein Dienst: Minuten außerhalb der normalen Dienstzeit und die darin schon enthaltene Pause
function mhAussen(x) {
  var t0 = vonIso(x.start.slice(0, 10)), s = minuten(x.start.slice(11)), dauer = duzDauer(x), ende = s + dauer, drin = 0, pause = 0;
  for (var k = -1; k * 1440 < ende; k++) {
    var f = mhFenster(plusTage(t0, k)); if (!f) continue;
    var ueber = Math.max(0, Math.min(ende, k * 1440 + f[1]) - Math.max(s, k * 1440 + f[0]));
    drin += ueber; if (ueber) pause += f[2];
  }
  return { dauer: dauer, aussen: Math.max(0, dauer - drin), pauseDrin: pause };
}
// Ergebnis je Dienst in Minuten: ma = Mehrarbeit, ruf = Rufbereitschaft ohne Einsatz, reise = nicht anrechenbare Reisezeit
// pauseZaehlt: Pausen sind Arbeitszeit (ab 35 Nachtdienststunden im Monat, § 7 SAZV i. V. m. § 17a EZulV)
function mhDienst(x, pauseZaehlt) {
  var art = dienstArt(x), r = { ma: 0, ruf: 0, reise: 0 }, mitZeiten = wochenStunden() > 0;
  if (art === 'ruf') {
    var ein = Math.max(0, Math.min(x.einsatz || 0, duzDauer(x)));
    r.ma = ein; r.ruf = duzDauer(x) - ein;
    return r;
  }
  if (!mitZeiten) return r;
  var a = mhAussen(x);
  if (art === 'reise') { r.reise = a.aussen; return r; }
  var extra = pauseZaehlt ? 0 : Math.max(0, mhPflichtpause(a.dauer) - a.pauseDrin);
  r.ma = Math.max(0, a.aussen - extra);
  return r;
}
// Auswertung je Monat (1–12) eines Jahres; Dienste zählen im Monat ihres Beginns
function mhMonate(j) {
  var heute = iso(new Date()), monate = [];
  for (var m = 1; m <= 12; m++) {
    var mm = j + '-' + p2(m), pauseZaehlt = duzMonatAuswerten(mm, UZ.land).na >= AZ.pauseNachtStunden;
    var o = { monat: mm, ma: 0, ruf: 0, reise: 0, hand: 0, pauseZaehlt: pauseZaehlt, dienste: [] };
    DUZ_DIENSTE.forEach(function (x) {
      if (x.start.slice(0, 7) !== mm) return;
      var r = mhDienst(x, pauseZaehlt);
      o.ma += r.ma; o.ruf += r.ruf; o.reise += r.reise;
      if (r.ma || r.ruf || r.reise) o.dienste.push({ x: x, r: r });
    });
    MEHRARBEIT.forEach(function (e) { if (e.datum.slice(0, 7) === mm) o.hand += e.std; });
    o.erfasst = Math.round((o.ma / 60 + o.hand) * 100) / 100;
    // § 30c Abs. 2 SG: Dienstbefreiung erst bei mehr als 5 Stunden im Monat, dann für diese Mehrarbeit
    o.anrechenbar = o.erfasst > AZ.mehrarbeitGrenze ? o.erfasst : 0;
    o.rufAusgleich = Math.max(0, o.ruf / 60 - AZ.rufFreiStunden) * AZ.rufAnteil;
    o.reiseAusgleich = o.reise / 60 * AZ.reiseAnteil;
    o.gesamt = Math.round((o.anrechenbar + o.rufAusgleich + o.reiseAusgleich) * 100) / 100;
    // Frist je Monat: die früheste Frist der darin geleisteten Stunden (Tag der Leistung + 6 Monate)
    o.frist = o.dienste.length ? mhFrist(o.dienste[0].x.start.slice(0, 10)) : mhFrist(mm + '-01');
    MEHRARBEIT.forEach(function (e) { if (e.datum.slice(0, 7) === mm && e.std > 0 && mhFrist(e.datum) < o.frist) o.frist = mhFrist(e.datum); });
    o.fristVorbei = o.frist < heute;
    monate.push(o);
  }
  return monate;
}
// Frist: Tag der Leistung + 6 Monate (am Monatsende gekappt, z. B. 31.08. → 28./29.02.)
function mhFrist(tag) {
  var d = vonIso(tag), z = new Date(d.getFullYear(), d.getMonth() + AZ.fristMonate, 1);
  z.setDate(Math.min(d.getDate(), new Date(z.getFullYear(), z.getMonth() + 1, 0).getDate()));
  return iso(z);
}
// Verfall: alle Stunden mit Datum (Dienste und Einträge von Hand in ausgleichsfähigen Monaten, Ruf- und Reiseausgleich),
// abgebaut durch Dienstzeitausgleich in der Urlaubskartei, älteste zuerst. Liefert die nächste Frist ab heute.
function mhVerfall() {
  var jahre = {}, posten = [], heute = iso(new Date());
  DUZ_DIENSTE.forEach(function (x) { jahre[+x.start.slice(0, 4)] = 1; });
  MEHRARBEIT.forEach(function (e) { jahre[+e.datum.slice(0, 4)] = 1; });
  Object.keys(jahre).forEach(function (j) {
    mhMonate(+j).forEach(function (o) {
      var ende = iso(new Date(+o.monat.slice(0, 4), +o.monat.slice(5), 0));
      if (o.anrechenbar) {
        o.dienste.forEach(function (d) { if (d.r.ma) posten.push({ tag: d.x.start.slice(0, 10), h: d.r.ma / 60 }); });
        MEHRARBEIT.forEach(function (e) { if (e.datum.slice(0, 7) === o.monat) posten.push({ tag: e.datum, h: e.std }); });
      }
      o.dienste.forEach(function (d) { if (d.r.reise) posten.push({ tag: d.x.start.slice(0, 10), h: d.r.reise / 60 * AZ.reiseAnteil }); });
      if (o.rufAusgleich) posten.push({ tag: ende, h: o.rufAusgleich });
    });
  });
  // Abzüge: negative Einträge von Hand und jeder Tag Dienstzeitausgleich (Stunden nach Dienstzeit)
  var abzug = posten.filter(function (p) { return p.h < 0; }).map(function (p) { return { tag: p.tag, h: -p.h }; });
  posten = posten.filter(function (p) { return p.h > 0; }).map(function (p) { return { tag: p.tag, h: p.h, frist: mhFrist(p.tag) }; });
  UZ.eintraege.forEach(function (e) {
    if (e.art !== 'dza') return;
    for (var d = vonIso(e.von); iso(d) <= e.bis; d = plusTage(d, 1)) {
      if (istFrei(d)) continue;
      var t = DZ_TAGE[d.getDay() - 1], h = t ? stundenAm(t[1]) : 0;
      if (h) abzug.push({ tag: iso(d), h: h });
    }
  });
  posten.sort(function (a, b) { return a.tag < b.tag ? -1 : 1; });
  abzug.sort(function (a, b) { return a.tag < b.tag ? -1 : 1; });
  abzug.forEach(function (a) {
    posten.forEach(function (p) {
      if (!a.h || !p.h || p.tag > a.tag || p.frist < a.tag) return;
      var x = Math.min(a.h, p.h); p.h -= x; a.h -= x;
    });
  });
  var offen = posten.filter(function (p) { return p.h > 0.004 && p.frist >= heute; });
  if (!offen.length) return { naechst: null, mitDatum: posten.length > 0 };
  var f = offen.reduce(function (m, p) { return p.frist < m ? p.frist : m; }, offen[0].frist);
  var h = offen.filter(function (p) { return p.frist === f; }).reduce(function (s, p) { return s + p.h; }, 0);
  return { naechst: { frist: f, std: Math.round(h * 100) / 100 }, mitDatum: true };
}
// Ausgleich eines Jahres in Stunden für das Überstundenkonto der Urlaubskartei
function mhJahr(j) {
  if (!DUZ_DIENSTE.some(function (x) { return +x.start.slice(0, 4) === j; }) && !MEHRARBEIT.some(function (e) { return +e.datum.slice(0, 4) === j; })) return 0;
  return Math.round(mhMonate(j).reduce(function (a, o) { return a + o.gesamt; }, 0) * 100) / 100;
}

/* ===== Stempeluhr ===== */
function stLaufInfo() {
  if (!STEMPEL) return null;
  var x = { id: '_lauf', start: STEMPEL.start, ende: jetztDt(), art: STEMPEL.art };
  var dauer = Math.max(0, duzDauer(x)), r = x.ende > x.start ? mhDienst(x, duzMonatAuswerten(x.start.slice(0, 7), UZ.land).na >= AZ.pauseNachtStunden) : { ma: 0, reise: 0 };
  return { dauer: dauer, ma: r.ma, reise: r.reise, art: dienstArt(x) };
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
function stArtOptionen(wert) { return Object.keys(DIENST_ARTEN).map(function (k) { return '<option value="' + k + '"' + (k === wert ? ' selected' : '') + '>' + DIENST_ARTEN[k] + '</option>'; }).join(''); }
function stMeldung(t, fehler) { var m = $('st-meldung'); if (!m) return; m.className = 'u-meldung' + (fehler ? ' fehler' : ''); m.textContent = t; }
function stLaufZeile(info) {
  if (info.art === 'ruf') return 'Rufbereitschaft: nur die Zeit im Einsatz zählt';
  if (info.art === 'reise') return info.reise ? '+ ' + stHm(info.reise * AZ.reiseAnteil) + ' Std. Freizeitausgleich (1/3 der Reisezeit)' : stHeuteText();
  return info.ma ? '+ ' + stHm(info.ma) + ' Std. Mehrarbeit' : stHeuteText();
}

function stRender() {
  var o = $('st-uhr'); if (!o || stBearbeiten) return;
  var j = new Date().getFullYear(), monat = iso(new Date()).slice(0, 7), h = duzMonatAuswerten(monat, UZ.land), info = stLaufInfo();
  var kopf = info
    ? '<div class="st-status an"><span class="st-punkt" aria-hidden="true"></span>' + (info.art === 'dienst' ? 'Im Dienst' : esc(DIENST_ARTEN[info.art])) + ' seit ' + stSeitText() + '</div>' +
      '<div class="st-zeit" aria-label="Bisher ' + stHm(info.dauer) + ' Stunden">' + stHm(info.dauer) + '</div>' +
      '<div class="st-ma' + (info.ma || info.reise ? ' plus' : '') + '">' + esc(stLaufZeile(info)) + '</div>' +
      '<button type="button" class="st-knopf ende" id="st-ende">' + (info.art === 'ruf' ? 'Rufbereitschaft beenden' : info.art.indexOf('reise') === 0 ? 'Reise beenden' : 'Dienst beenden') + '</button>' +
      '<div class="st-klein"><button type="button" class="st-link" id="st-beginn">Beginn ändern</button><button type="button" class="st-link" id="st-verwerfen">Verwerfen</button></div>'
    : '<div class="st-status">Nicht im Dienst</div>' +
      '<label class="st-art"><span>Art</span><select id="st-art">' + stArtOptionen(stArt) + '</select></label>' +
      '<button type="button" class="st-knopf start" id="st-start">' + (stArt === 'ruf' ? 'Rufbereitschaft beginnen' : stArt.indexOf('reise') === 0 ? 'Reise beginnen' : 'Dienst beginnen') + '</button>' +
      '<div class="st-ma">' + esc(stHeuteText()) + '</div>';
  o.innerHTML = kopf +
    '<div class="st-kacheln">' +
    '<button type="button" class="st-kachel" data-st-zu-mh><small>Ausgleich ' + j + '</small><b>' + stdKurz(mhJahr(j)) + '</b></button>' +
    '<div class="st-kachel"><small>DuZ im ' + MONATE[new Date().getMonth()] + '</small><b>' + stdKurz(h.so + h.sa + h.na) + '</b></div>' +
    '</div>';
}
function stStartRender() {
  var o = $('ck-stempel'); if (!o) return;
  var info = stLaufInfo(), titel = info ? (info.art === 'ruf' ? 'Rufbereitschaft beenden' : info.art.indexOf('reise') === 0 ? 'Reise beenden' : 'Dienst beenden')
    : (stArt === 'ruf' ? 'Rufbereitschaft beginnen' : stArt.indexOf('reise') === 0 ? 'Reise beginnen' : 'Dienst beginnen');
  var unter = info ? (info.art === 'dienst' ? 'Im Dienst' : DIENST_ARTEN[info.art]) + ' seit ' + stSeitText() + ' · ' + stHm(info.dauer) + ' Std.' + (info.ma && info.art !== 'ruf' ? ' · +' + stHm(info.ma) + ' Mehrarbeit' : '')
    : (stLetzte || (stArt !== 'dienst' ? DIENST_ARTEN[stArt] + ' · ' : '') + stHeuteText());
  o.innerHTML = '<button type="button" class="ck-st-knopf' + (info ? ' an' : '') + '" data-st="' + (info ? 'ende' : 'start') + '">' +
    '<span class="ck-st-rund" aria-hidden="true">' + (info ? '<i class="ck-st-stop"></i>' : '<i class="ck-st-play"></i>') + '</span>' +
    '<span><b>' + titel + '</b><small>' + esc(unter) + '</small></span></button>' +
    '<a class="ck-st-mehr" href="#duz" aria-label="Dienstzeit öffnen"><span aria-hidden="true">›</span></a>';
}
function stAlles() {
  stRender(); stStartRender();
  if (typeof aktuelleAnsicht !== 'undefined' && aktuelleAnsicht === 'duz') mhRender();
}

function stBeginnen() {
  if (STEMPEL) return;
  STEMPEL = { start: jetztDt() }; if (stArt !== 'dienst') STEMPEL.art = stArt;
  stLetzte = '';
  stSpeichern(); stMeldung(DIENST_ARTEN[stArt] + ' begonnen um ' + STEMPEL.start.slice(11) + ' Uhr. Du kannst die App schließen, die Zeit läuft weiter.');
  stAlles();
}
// Rufbereitschaft: vor dem Speichern nach der Zeit im Einsatz fragen
function stEinsatzForm(ort) {
  var o = ort === 'start' ? $('ck-stempel') : $('st-uhr'); if (!o) return;
  if (ort !== 'start') stBearbeiten = true;
  var div = document.createElement('div');
  div.className = 'st-einsatz';
  div.innerHTML = '<label class="label" for="st-einsatz-' + ort + '" style="display:block">Wie lange warst du im Einsatz? (Std.)</label>' +
    '<input type="number" id="st-einsatz-' + ort + '" min="0" step="0.25" inputmode="decimal" placeholder="0">' +
    '<div class="dg-aktionen"><button type="button" class="knopf primaer" data-st-einsatz-ok>Speichern</button><button type="button" class="knopf sekundaer" data-st-einsatz-abbr>Abbrechen</button></div>';
  var alt = o.querySelector('.st-einsatz'); if (alt) alt.remove();
  if (ort === 'start') o.insertAdjacentElement('afterend', div); else { o.innerHTML = ''; o.appendChild(div); }
  div.addEventListener('click', function (e) {
    if (e.target.closest('[data-st-einsatz-abbr]')) { div.remove(); stBearbeiten = false; stAlles(); }
    if (e.target.closest('[data-st-einsatz-ok]')) {
      var h = parseFloat(String(div.querySelector('input').value || '0').replace(',', '.'));
      if (!isFinite(h) || h < 0) { div.querySelector('input').focus(); return; }
      div.remove(); stBearbeiten = false; stBeenden(Math.round(h * 60));
    }
  });
  div.querySelector('input').focus();
}
function stBeenden(einsatz) {
  if (!STEMPEL) return;
  var neu = { id: 'd' + Date.now(), start: STEMPEL.start, ende: jetztDt() };
  if (STEMPEL.art) neu.art = STEMPEL.art;
  if (neu.ende <= neu.start) { STEMPEL = null; stSpeichern(); stMeldung('Kürzer als eine Minute, nicht gespeichert.'); stAlles(); return; }
  if (duzDauer(neu) > DUZ_MAX_TAGE * 1440) { stMeldung('Läuft länger als ' + DUZ_MAX_TAGE + ' Tage. Bitte den Beginn ändern oder verwerfen und von Hand eintragen.', true); return; }
  var konflikt = DUZ_DIENSTE.filter(function (x) { return x.start < neu.ende && neu.start < x.ende; })[0];
  if (konflikt) { stMeldung('Überschneidet sich mit dem Dienst ' + dtKurz(konflikt.start) + ' bis ' + dtKurz(konflikt.ende) + '. Bitte den Beginn ändern.', true); return; }
  if (neu.art === 'ruf') {
    if (typeof einsatz !== 'number') { stEinsatzForm(aktuelleAnsicht === 'start' ? 'start' : 'duz'); return; }
    neu.einsatz = Math.min(einsatz, duzDauer(neu));
  }
  var pz = duzMonatAuswerten(neu.start.slice(0, 7), UZ.land).na >= AZ.pauseNachtStunden;
  var m = mhDienst(neu, pz), r = duzDienstAuswerten(neu, '', UZ.land);
  DUZ_DIENSTE.push(neu);
  DUZ_DIENSTE.sort(function (a, b) { return a.start < b.start ? -1 : 1; });
  duzSpeichern();
  STEMPEL = null; stSpeichern();
  var duz = r.so + r.sa + r.na;
  stLetzte = 'Gespeichert: ' + stHm(r.dauer) + ' Std.' + (m.ma ? ', davon ' + stHm(m.ma) + ' Mehrarbeit' : '') +
    (m.reise ? ', ' + stHm(m.reise * AZ.reiseAnteil) + ' Freizeitausgleich' : '') + (duz ? ', ' + stHm(duz) + ' DuZ' : '');
  stMeldung(stLetzte + '.');
  if (typeof render === 'function') render();
  stAlles();
  if (typeof aktuelleAnsicht !== 'undefined' && aktuelleAnsicht === 'start' && typeof renderCockpit === 'function') renderCockpit();
}
function stBeginnForm() {
  var o = $('st-uhr'); if (!o || !STEMPEL) return;
  stBearbeiten = true;
  o.innerHTML = '<p class="hint" style="margin-top:0">Wann hast du begonnen?</p>' +
    '<div class="u-felder"><div><label class="label" for="st-b-tag" style="display:block">Tag</label><input type="date" id="st-b-tag" value="' + STEMPEL.start.slice(0, 10) + '"></div>' +
    '<div><label class="label" for="st-b-zeit" style="display:block">Uhrzeit</label><input type="time" id="st-b-zeit" step="60" value="' + STEMPEL.start.slice(11) + '"></div></div>' +
    '<div class="u-felder einspaltig" style="margin-top:12px"><div><label class="label" for="st-b-art" style="display:block">Art</label><select id="st-b-art">' + stArtOptionen(dienstArt(STEMPEL)) + '</select></div></div>' +
    '<div class="dg-aktionen"><button type="button" class="knopf primaer" id="st-b-ok">Übernehmen</button><button type="button" class="knopf sekundaer" id="st-b-abbr">Abbrechen</button></div>';
  $('st-b-zeit').focus();
}
function stBeginnUebernehmen() {
  var t = $('st-b-tag').value, z = $('st-b-zeit').value, neu = t + 'T' + z, art = $('st-b-art').value;
  if (!RX_DT.test(neu)) { stMeldung('Bitte Tag und Uhrzeit eintragen.', true); return; }
  if (neu > jetztDt()) { stMeldung('Der Beginn liegt in der Zukunft.', true); return; }
  if (duzDauer({ start: neu, ende: jetztDt() }) > DUZ_MAX_TAGE * 1440) { stMeldung('Der Beginn liegt mehr als ' + DUZ_MAX_TAGE + ' Tage zurück.', true); return; }
  STEMPEL.start = neu;
  if (art !== 'dienst' && DIENST_ARTEN[art]) STEMPEL.art = art; else delete STEMPEL.art;
  stSpeichern(); stBearbeiten = false;
  stMeldung('Geändert: ' + DIENST_ARTEN[dienstArt(STEMPEL)] + ' ab ' + dtKurz(neu) + ' Uhr.');
  stAlles();
}

$('st-uhr').addEventListener('click', function (e) {
  var b = e.target.closest('button'); if (!b) return;
  if (b.hasAttribute('data-st-zu-mh')) { $('mh-titel').scrollIntoView({ block: 'start', behavior: 'smooth' }); return; }
  if (b.id === 'st-start') stBeginnen();
  else if (b.id === 'st-ende') stBeenden();
  else if (b.id === 'st-beginn') stBeginnForm();
  else if (b.id === 'st-b-ok') stBeginnUebernehmen();
  else if (b.id === 'st-b-abbr') { stBearbeiten = false; stMeldung(''); stAlles(); }
  else if (b.id === 'st-verwerfen') {
    inlineAbfrage(b.parentNode, { text: 'Laufende Zeit verwerfen? Sie wird nicht gespeichert.', ok: 'Verwerfen', gefahr: true, fertig: function () {
      STEMPEL = null; stSpeichern(); stMeldung('Verworfen.'); stAlles();
    } });
  }
});
$('st-uhr').addEventListener('change', function (e) {
  if (e.target.id !== 'st-art') return;
  stArt = DIENST_ARTEN[e.target.value] ? e.target.value : 'dienst';
  try { localStorage.setItem(ST_ART_KEY, stArt); } catch (err) { /* nicht speicherbar */ }
  stAlles();
});
$('ck-stempel').addEventListener('click', function (e) {
  var b = e.target.closest('[data-st]'); if (!b) return;
  if (b.getAttribute('data-st') === 'start') stBeginnen(); else stBeenden();
  stStartRender();
});

/* ===== Mehrarbeit auf der Seite Dienstzeit ===== */
function mhMeldung(t, fehler) { $('mh-meldung').className = 'u-meldung' + (fehler ? ' fehler' : ''); $('mh-meldung').textContent = t; }
function mhRender() {
  var j = +(state.duzMonat || iso(new Date())).slice(0, 4), monate = mhMonate(j), zeilen = [];
  var aktiv = monate.filter(function (o) { return o.erfasst || o.ruf || o.reise; });
  monate.forEach(function (o) {
    o.dienste.forEach(function (d) {
      var x = d.x, art = dienstArt(x), wert = art === 'ruf' ? (d.r.ma ? '+' + stdKurz(d.r.ma / 60) : '') : art === 'reise' ? '' : '+' + stdKurz(d.r.ma / 60);
      var text = art === 'ruf' ? 'Rufbereitschaft · ' + stHm(d.r.ruf) + ' Std. Bereitschaft, ' + stHm(d.r.ma) + ' Std. Einsatz'
        : art === 'reise' ? 'Dienstreise · ' + stHm(d.r.reise) + ' Std. außerhalb der Dienstzeit, davon 1/3 Ausgleich'
        : DIENST_ARTEN[art] + ' · ' + stHm(duzDauer(x)) + ' Std. insgesamt';
      zeilen.push({ k: x.start, html: '<div class="fav-item"><div class="zeile" style="cursor:default"><span class="n">' + dtKurz(x.start) + ' bis ' + (x.ende.slice(0, 10) === x.start.slice(0, 10) ? x.ende.slice(11) : dtKurz(x.ende)) + '</span>' +
        '<span class="r">' + (art === 'reise' ? '+' + stdKurz(d.r.reise / 60 * AZ.reiseAnteil) : wert) + '</span><span class="s">' + text + '</span></div></div>' });
    });
  });
  MEHRARBEIT.forEach(function (e) {
    if (+e.datum.slice(0, 4) !== j) return;
    zeilen.push({ k: e.datum + 'T99', html: '<div class="fav-item"><div class="zeile" style="cursor:default"><span class="n">' + datumKurz(e.datum).slice(0, -5) + '</span>' +
      '<span class="r">' + (e.std > 0 ? '+' : '−') + stdKurz(Math.abs(e.std)) + '</span><span class="s">Von Hand' + (e.notiz ? ' · ' + esc(e.notiz) : '') + '</span></div>' +
      '<span class="u-eintrag-akt"><button type="button" data-mh-weg="' + esc(e.id) + '" aria-label="Mehrarbeit vom ' + datumKurz(e.datum) + ' löschen">Löschen</button></span></div>' });
  });
  zeilen.sort(function (a, b) { return a.k < b.k ? 1 : -1; });
  $('mh-titel').textContent = 'Mehrarbeit ' + j;
  var summe = monate.reduce(function (a, o) { return a + o.gesamt; }, 0);
  $('mh-summe').innerHTML = '<p class="mh-gesamt"><strong>' + stdKurz(summe) + '</strong><small>Ausgleich ' + j + ', geht ins Überstundenkonto</small>' +
    (function () { var v = mhVerfall(); return v.naechst ? '<small class="mh-verfall">Als Nächstes verfallen ' + stdKurz(v.naechst.std) + ' am ' + datumKurz(v.naechst.frist).slice(3) + '</small>' : ''; })() + '</p>' +
    (!wochenStunden() ? '<p class="hint">Trag zuerst deine Dienstzeiten im <a href="#profil">Profil</a> ein. Ohne sie zählt die Seite bei Diensten keine Mehrarbeit.</p>' : '') +
    (aktiv.length ? '<div class="vgl-scroll"><table class="vgl duz-tab mh-tab"><thead><tr><th scope="col">Monat</th><th scope="col">Erfasst (Std.)</th><th scope="col">Ausgleich (Std.)</th></tr></thead><tbody>' +
      aktiv.map(function (o) {
        var teile = [];
        if (o.erfasst && !o.anrechenbar) teile.push('Mehrarbeit nicht über ' + AZ.mehrarbeitGrenze + ' Std.');
        if (o.rufAusgleich) teile.push('Ruf ' + stdKurz(o.rufAusgleich));
        else if (o.ruf) teile.push('Ruf bis ' + AZ.rufFreiStunden + ' Std. ohne Ausgleich');
        if (o.reiseAusgleich) teile.push('Reise ' + stdKurz(o.reiseAusgleich));
        if (o.pauseZaehlt) teile.push('Pausen zählen');
        return '<tr><th scope="row">' + MONATE[+o.monat.slice(5) - 1] + '</th><td class="zahl">' + zahlDe(o.erfasst) + (o.ruf ? '<span class="klein">+ ' + stdKurz(o.ruf / 60) + ' Ruf</span>' : '') + '</td>' +
          '<td class="zahl">' + zahlDe(o.gesamt) + (teile.length ? '<span class="klein">' + teile.join(' · ') + '</span>' : '') +
          (o.gesamt ? '<span class="klein' + (o.fristVorbei ? ' mh-vorbei' : '') + '">bis ' + datumKurz(o.frist).slice(3) + (o.fristVorbei ? ' (vorbei)' : '') + '</span>' : '') + '</td></tr>';
      }).join('') + '</tbody></table></div>' : '');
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
  mhMeldung('Eingetragen: ' + (s > 0 ? '+' : '−') + stdKurz(Math.abs(s)) + ' am ' + datumKurz(t) + '.');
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

// Art beim Eintragen von Hand (Formular „Dienst eintragen“)
$('duz-art').innerHTML = stArtOptionen('dienst');
$('duz-art').addEventListener('change', function () { $('duz-einsatz-wrap').hidden = this.value !== 'ruf'; });
$('mh-quelle').textContent = 'Regeln: ' + AZ.quelle + ', abgerufen ' + AZ.abgerufen + '. Frist ' + AZ.fristMonate + ' Monate: ' + AZ.fristHerkunft + ' (§ 30c Abs. 2 SG: 1 Jahr, für die Streitkräfte auf 6 Monate verkürzbar), gerechnet ab dem Tag, an dem die Stunden geleistet wurden (deine Angabe).';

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
