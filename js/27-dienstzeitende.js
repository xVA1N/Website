/* MeinKamerad – Dienstzeitende SaZ: Berufsförderung, Übergangsgebührnisse und Übergangsbeihilfe nach dem
   Soldatenversorgungsgesetz (§§ 7, 16, 19 SVG, Fassung ab 1.1.2026). Alle Werte in daten.js unter dienstzeitende.
   Teil von index.html, Reihenfolge der Skripte beachten. */
'use strict';
if (!window.MK_DATEN) throw new Error('daten.js fehlt');

var DZE_D = D.dienstzeitende;
var DZE_KEY = 'meinkamerad-dienstzeitende';
var DZE = (function () { try { return JSON.parse(localStorage.getItem(DZE_KEY) || '{}') || {}; } catch (e) { return {}; } })();
function dzeSpeichern() { try { localStorage.setItem(DZE_KEY, JSON.stringify(DZE)); } catch (e) { /* nicht speicherbar */ } }
var DZE_GRUENDE = [
  { id: 'ablauf', name: 'Ablauf der festgesetzten Dienstzeit' },
  { id: 'du', name: 'Dienstunfähigkeit' },
  { id: 'laufbahn', name: 'Laufbahnprüfung nach Aufstieg nicht bestanden (§ 55 Abs. 4 Satz 2 SG)' },
  { id: 'antrag', name: 'Entlassung auf eigenen Antrag' },
  { id: 'andere', name: 'Anderer Grund' }
];

// Wehrdienstzeit vom ersten bis zum letzten Diensttag: { monate, tage }
function dzeDauer(vonIsoS, bisIsoS) {
  var a = vonIso(vonIsoS), b = plusTage(vonIso(bisIsoS), 1);
  if (b <= a) return null;
  var m = (b.getFullYear() - a.getFullYear()) * 12 + b.getMonth() - a.getMonth();
  if (b.getDate() < a.getDate()) m--;
  var stand = new Date(a.getFullYear(), a.getMonth() + m, a.getDate());
  return { monate: m, tage: Math.round((b - stand) / 864e5) };
}
function dzeGeld(n) { return Math.round(n * 100) / 100; }

// Reine Berechnung (auch für Tests): e = { eintritt, ende, grund, bezuege, famStufe1, famKinder, beruf, berufKurz, fortbildung, fahrlehrer, freistellung, bildung }
function dzeRechnen(e) {
  if (!e.eintritt || !e.ende) return { fehler: 'Trag Diensteintritt und Dienstzeitende ein.' };
  var dauer = dzeDauer(e.eintritt, e.ende);
  if (!dauer) return { fehler: 'Das Dienstzeitende liegt vor dem Diensteintritt.' };
  var jahre = Math.floor(dauer.monate / 12), ab20 = jahre >= 20, r = { dauer: dauer, jahre: jahre, ab20: ab20, hinweise: [] };
  var grund = e.grund || 'ablauf', regulaer = grund === 'ablauf' || grund === 'du' || grund === 'laufbahn';
  var basis = Math.min(jahre, 12), grundMonate = jahre >= 1 ? DZE_D.monateNachJahren[basis] : 0;

  // Minderung nach § 7 Abs. 7 bis 9, ab 20 Jahren Gesamtdienstzeit halbiert (§ 7 Abs. 6 Satz 2)
  var minderung = 0, mText = [];
  DZE_D.minderungen.forEach(function (m) {
    if (!e[m.id]) return;
    var mon = m.id === 'beruf' && e.berufKurz && m.kurz ? m.kurz.monate : m.monate;
    minderung += mon; mText.push(mon + ' Monate (' + m.fundstelle + ')');
  });
  if (ab20 && minderung) minderung = minderung / 2;
  r.minderung = minderung; r.minderungText = mText;

  // Berufsförderung (§ 7)
  if (regulaer) r.foerderung = Math.max(0, grundMonate - minderung);
  else if (grund === 'antrag' && jahre >= 4) r.foerderungAntrag = true;
  r.foerderungGrund = grundMonate;
  var endeD = vonIso(e.ende);
  r.nutzbarBis = new Date(endeD.getFullYear() + (ab20 ? DZE_D.nutzungJahre20 : DZE_D.nutzungJahre), endeD.getMonth(), endeD.getDate());

  // Übergangsgebührnisse (§ 16): 75 % der Dienstbezüge, Familienzuschlag nur bis Stufe 1
  var bez = Math.max(0, +e.bezuege || 0), f1 = Math.max(0, +e.famStufe1 || 0), fk = Math.max(0, +e.famKinder || 0);
  var freist = ab20 ? 0 : Math.max(0, Math.round(+e.freistellung || 0));
  if (regulaer && grundMonate) {
    r.uegMonate = Math.max(0, grundMonate - minderung - freist);
    r.uegFreistellung = freist;
    r.uegBasis = dzeGeld(bez + f1);
    r.uegMonat = dzeGeld(r.uegBasis * DZE_D.uegProzent / 100);
    r.bildung = e.bildung ? dzeGeld(r.uegBasis * DZE_D.bildungszuschussProzent / 100) : 0;
    r.uegGesamt = dzeGeld(r.uegMonat * r.uegMonate);
    var start = plusTage(endeD, 1);
    r.uegVon = start; r.uegBis = plusTage(new Date(start.getFullYear(), start.getMonth() + Math.ceil(r.uegMonate), start.getDate()), -1);
  } else if (grund === 'antrag' && jahre >= 4) {
    r.uegAntrag = true;
  }

  // Übergangsbeihilfe (§ 19): über 6 Monate Wehrdienstzeit, nur bei den Gründen aus Abs. 1
  var ueberSechs = dauer.monate > 6 || (dauer.monate === 6 && dauer.tage > 0);
  if (regulaer && ueberSechs) {
    var faktor = 0;
    DZE_D.uebFaktoren.forEach(function (f) { if (dauer.monate >= f[0]) faktor = f[1]; });
    r.uebFaktor = faktor;
    r.uebBasis = dzeGeld(bez + f1 + fk);
    r.ueb = dzeGeld(r.uebBasis * faktor);
  }
  r.regulaer = regulaer; r.grund = grund;
  return r;
}

function dzeEingaben() {
  var p = PROF || {};
  return {
    eintritt: DZE.eintritt || p.eintritt || '', ende: DZE.ende || p.dzEnde || '', grund: DZE.grund || 'ablauf',
    bezuege: DZE.bezuege, famStufe1: DZE.famStufe1, famKinder: DZE.famKinder,
    beruf: !!DZE.beruf, berufKurz: !!DZE.berufKurz, fortbildung: !!DZE.fortbildung, fahrlehrer: !!DZE.fahrlehrer,
    freistellung: DZE.freistellung || 0, bildung: !!DZE.bildung
  };
}
var DZE_LETZT = null;
function zeigeDienstzeitende() {
  var e = dzeEingaben();
  if (!$('dze-grund').options.length) $('dze-grund').innerHTML = DZE_GRUENDE.map(function (g) { return '<option value="' + g.id + '">' + esc(g.name) + '</option>'; }).join('');
  if (!$('dze-minderungen').innerHTML) {
    $('dze-minderungen').innerHTML = DZE_D.minderungen.map(function (m) {
      return '<label class="check"><input type="checkbox" data-dze="' + m.id + '"><span class="t">' + esc(m.text) + ' <small>(' + m.fundstelle + ', −' + m.monate + ' Monate)</small></span></label>' +
        (m.kurz ? '<label class="check dze-unter" id="dze-' + m.id + '-kurz-wrap"><input type="checkbox" data-dze="' + m.id + 'Kurz"><span class="t">' + esc(m.kurz.text) + ' <small>(nur −' + m.kurz.monate + ' Monate)</small></span></label>' : '');
    }).join('');
  }
  if (document.activeElement !== $('dze-eintritt')) datumSetzen($('dze-eintritt'), e.eintritt);
  if (document.activeElement !== $('dze-ende')) datumSetzen($('dze-ende'), e.ende);
  $('dze-grund').value = e.grund;
  ['bezuege', 'famStufe1', 'famKinder', 'freistellung'].forEach(function (k) {
    var el = document.querySelector('[data-dze="' + k + '"]');
    if (el && document.activeElement !== el) el.value = e[k] ? String(e[k]) : '';
  });
  ['beruf', 'berufKurz', 'fortbildung', 'fahrlehrer', 'bildung'].forEach(function (k) { var el = document.querySelector('[data-dze="' + k + '"]'); if (el) el.checked = e[k]; });
  $('dze-beruf-kurz-wrap').hidden = !e.beruf;
  $('dze-profil-hinweis').hidden = !!(DZE.eintritt || DZE.ende) || !(PROF && (PROF.eintritt || PROF.dzEnde));

  var r = dzeRechnen(e), o = $('dze-ergebnis');
  DZE_LETZT = r.fehler ? null : { r: r, e: e };
  if (r.fehler) { o.innerHTML = '<p class="hint">' + esc(r.fehler) + '</p>'; return; }
  $('dze-freistellung-wrap').hidden = r.ab20;
  var h = [], ohneGeld = !(+e.bezuege);
  h.push('<p class="dze-dauer">Wehrdienstzeit: <b>' + dauerText(r.dauer.monate) + (r.dauer.tage ? ' und ' + r.dauer.tage + (r.dauer.tage === 1 ? ' Tag' : ' Tage') : '') + '</b>' +
    (r.ab20 ? '<small>Ab 20 Jahren gelten Sonderregeln: Minderungen nur zur Hälfte, Freistellung verkürzt die Übergangsgebührnisse nicht, Förderung 8 statt 7 Jahre nutzbar.</small>' : '') + '</p>');

  // Berufsförderung
  var bf = '';
  if (r.foerderung !== undefined) {
    bf = '<b class="dze-zahl">' + (r.foerderung ? 'bis zu ' + zahlDe(r.foerderung) + ' Monate' : 'kein Anspruch') + '</b>' +
      (r.minderung ? '<small>' + r.foerderungGrund + ' Monate, gemindert um ' + zahlDe(r.minderung) + (r.ab20 ? ' (halbiert)' : '') + ': ' + r.minderungText.join(', ') + '.</small>' : '') +
      (r.foerderung ? '<small>Nutzbar bis ' + datumText(r.nutzbarBis) + ' (§ 7 Abs. 6 Satz 3 SVG). Sie soll direkt an das Dienstzeitende anschließen.</small>' : '');
  } else if (r.foerderungAntrag) {
    bf = '<b class="dze-zahl">nur mit Übergangsgebührnissen</b><small>Bei Entlassung auf eigenen Antrag kann gefördert werden, solange Übergangsgebührnisse bewilligt sind (§ 7 Abs. 4 Satz 2 SVG).</small>';
  } else {
    bf = '<b class="dze-zahl">kein Anspruch</b><small>' + (r.jahre < 1 ? 'Die Wehrdienstzeit muss mindestens ein Jahr betragen (§ 7 Abs. 1 SVG).' : 'Nur bei Ende durch Zeitablauf, Dienstunfähigkeit oder nicht bestandene Laufbahnprüfung nach Aufstieg (§ 7 Abs. 4 SVG).') + '</small>';
  }
  h.push(dzeKarte('Berufsförderung', '§ 7 SVG', bf));

  // Übergangsgebührnisse
  var ug = '';
  if (r.uegMonate !== undefined) {
    ug = (ohneGeld ? '<b class="dze-zahl">' + zahlDe(r.uegMonate) + ' Monate</b><small>Trag unten deine Dienstbezüge ein, dann siehst du den Betrag.</small>'
      : '<b class="dze-zahl">' + eur.format(r.uegMonat) + ' im Monat</b><small>' + zahlDe(r.uegMonate) + ' Monate, zusammen ' + eur.format(r.uegGesamt) + ' brutto. 75 % von ' + eur.format(r.uegBasis) + '.</small>' +
        (r.bildung ? '<small>Dazu Bildungszuschuss ' + eur.format(r.bildung) + ' im Monat, solange eine geförderte Vollzeitmaßnahme läuft (§ 16 Abs. 3 Satz 3).</small>' : '')) +
      (r.uegMonate ? '<small>Zeitraum: ' + datumText(r.uegVon) + ' bis ' + datumText(r.uegBis) + '. Aufschub oder Unterbrechung auf Antrag höchstens zweimal, zusammen längstens ' + DZE_D.aufschubMonate + ' Monate (§ 16 Abs. 6).</small>' : '') +
      (r.uegFreistellung ? '<small>Um ' + r.uegFreistellung + ' Monate Freistellung vom Dienst verkürzt (§ 16 Abs. 2 Satz 3 Nr. 2).</small>' : '') +
      (r.minderung ? '<small>Um die Minderung der Förderung verkürzt (§ 16 Abs. 2 Satz 4).</small>' : '');
  } else if (r.uegAntrag) {
    ug = '<b class="dze-zahl">nur auf Antrag</b><small>Bei Entlassung auf eigenen Antrag nach mindestens vier Jahren können sie bewilligt werden, soweit sie zur Sicherung des Lebensunterhalts nötig sind (§ 16 Abs. 5 SVG).</small>';
  } else {
    ug = '<b class="dze-zahl">kein Anspruch</b><small>' + (r.jahre < 1 ? 'Erst ab einem Jahr Wehrdienstzeit (§ 16 Abs. 2 SVG).' : 'Nur bei Ende durch Zeitablauf, Dienstunfähigkeit oder nicht bestandene Laufbahnprüfung nach Aufstieg (§ 16 Abs. 1 SVG).') + '</small>';
  }
  h.push(dzeKarte('Übergangsgebührnisse', '§ 16 SVG', ug));

  // Übergangsbeihilfe
  var ub = '';
  if (r.uebFaktor) {
    ub = (ohneGeld ? '<b class="dze-zahl">das ' + zahlDe(r.uebFaktor) + '-Fache</b><small>der Dienstbezüge des letzten Monats. Trag unten deine Dienstbezüge ein, dann siehst du den Betrag.</small>'
      : '<b class="dze-zahl">' + eur.format(r.ueb) + ' einmalig</b><small>Das ' + zahlDe(r.uebFaktor) + '-Fache von ' + eur.format(r.uebBasis) + ', brutto, in einer Summe am Tag des Ausscheidens (§ 19 Abs. 1 Satz 2).</small>');
  } else {
    ub = '<b class="dze-zahl">kein Anspruch</b><small>' + (r.regulaer ? 'Erst bei mehr als 6 Monaten Wehrdienstzeit (§ 19 Abs. 1 SVG).' : 'Nur bei Ende durch Zeitablauf, Dienstunfähigkeit oder nicht bestandene Laufbahnprüfung nach Aufstieg (§ 19 Abs. 1 SVG).') + '</small>';
  }
  h.push(dzeKarte('Übergangsbeihilfe', '§ 19 SVG', ub));
  var termine = dzeTermine(r, e);
  if (termine.length) h.push('<div class="dg-aktionen"><button type="button" class="knopf sekundaer" id="dze-kalender">' + kalenderLabel('Termine in den Kalender') + '</button></div><p class="u-meldung" id="dze-kalender-meldung" aria-live="polite"></p>');
  o.innerHTML = h.join('');
}
function dzeKarte(titel, fund, inhalt) {
  return '<div class="dze-karte"><div class="dze-kopf"><span>' + titel + '</span><small>' + fund + '</small></div>' + inhalt + '</div>';
}
function dzeTermine(r, e) {
  var t = [], heute = new Date(); heute.setHours(0, 0, 0, 0);
  var ende = vonIso(e.ende);
  if (ende >= heute) t.push({ d: ende, uid: 'dienstzeitende', titel: 'Dienstzeitende', text: 'Letzter Diensttag als Soldat auf Zeit – berechnet mit MeinKamerad, ohne Gewähr.' });
  if (r.uegMonate && r.uegBis >= heute) t.push({ d: r.uegBis, uid: 'uegn-ende', titel: 'Ende der Übergangsgebührnisse', text: zahlDe(r.uegMonate) + ' Monate nach § 16 SVG – berechnet mit MeinKamerad, ohne Gewähr.' });
  if (r.foerderung && r.nutzbarBis >= heute) t.push({ d: r.nutzbarBis, uid: 'bfd-frist', titel: 'Berufsförderung: letzter Tag zum Nutzen', text: 'Frist nach § 7 Abs. 6 Satz 3 SVG – berechnet mit MeinKamerad, ohne Gewähr.' });
  return t;
}

/* ----- Eingaben ----- */
function dzeAusFormular(ev) {
  var t = ev.target, k = t.getAttribute('data-dze');
  if (t.id === 'dze-eintritt') DZE.eintritt = datumWert(t, DZE.eintritt);
  else if (t.id === 'dze-ende') DZE.ende = datumWert(t, DZE.ende);
  else if (t.id === 'dze-grund') DZE.grund = t.value;
  else if (k && t.type === 'checkbox') DZE[k] = t.checked;
  else if (k) DZE[k] = Math.max(0, Math.min(k === 'freistellung' ? 60 : 99999, parseFloat(String(t.value).replace(',', '.')) || 0));
  else return;
  dzeSpeichern(); zeigeDienstzeitende();
}
$('view-dienstzeitende').addEventListener('change', dzeAusFormular);
$('view-dienstzeitende').addEventListener('input', function (ev) { if (ev.target.hasAttribute('data-datum') && datumKomplett(ev.target)) dzeAusFormular(ev); });
$('view-dienstzeitende').addEventListener('click', function (ev) {
  var id = ev.target && ev.target.id;
  if (id === 'dze-aus-rechner') {
    if (typeof RECHNER_LETZT === 'undefined' || !RECHNER_LETZT) render();
    var w = RECHNER_LETZT;
    DZE.bezuege = dzeGeld(w.grund + w.amt + w.fue + w.stelle); DZE.famStufe1 = w.famStufe1; DZE.famKinder = dzeGeld(Math.max(0, w.fam - w.famStufe1));
    dzeSpeichern(); zeigeDienstzeitende();
    $('dze-rechner-meldung').textContent = 'Übernommen aus dem Rechner: ' + w.text + '. Ohne DuZ und Auslandsverwendungszuschlag.';
  } else if (id === 'dze-kalender' && DZE_LETZT) {
    var t = dzeTermine(DZE_LETZT.r, DZE_LETZT.e), m = $('dze-kalender-meldung');
    kalenderAusgeben(icsHuelle('Dienstzeitende', terminVevents(t, icsStempel())), 'dienstzeitende.ics').then(function (art) {
      kalenderMeldung(m, art, t.length, t.length === 1 ? 'Termin' : 'Termine');
      m.textContent += ' Erinnerung jeweils eine Woche vorher.';
    });
  }
});
if (aktuelleAnsicht === 'dienstzeitende') zeigeDienstzeitende();
