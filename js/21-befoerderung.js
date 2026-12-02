/* MeinKamerad – Beförderungsrechner: frühestmögliche Beförderungstermine nach der Soldatenlaufbahnverordnung (SLV 2021).
   Rechnet nur die Mindestdienstzeiten. Ob und wann befördert wird, hängt außerdem von Eignung, Befähigung, Leistung,
   bestandenen Prüfungen und freien Planstellen ab. Teil von index.html, Reihenfolge der Skripte beachten. */
'use strict';

var BF_KEY = 'meinkamerad-befoerderung';
var BF_QUELLE = 'https://www.gesetze-im-internet.de/slv_2021/';
// Bedingungen je Dienstgrad: [Bezug, Monate, Monate für fliegendes Personal/KSK/Kampfschwimmer, Fundstelle]
// Bezug: 'eintritt' = Dienstzeit seit Diensteintritt, 'vorher' = seit der letzten Beförderung (§ 7 Abs. 2 SLV),
// sonst seit Ernennung zum genannten Dienstgrad (z. B. 'lt' = Leutnant)
// Zwei Quellen: Soldatenlaufbahnverordnung (SLV 2021, Mindestvoraussetzung per Verordnung) und die Zentrale Dienstvorschrift
// A-1340/49 „Beförderung, Einstellung, Übernahme und Zulassung“ (Stand Januar 2017, nach Informationsfreiheitsgesetz veröffentlicht),
// nach der die Bundeswehr tatsächlich befördert. Gerechnet wird der spätere der beiden Termine.
var BF_AR = 'A-1340/49';
var BF_LAUFBAHNEN = {
  mannschaft: { name: 'Mannschaften', text: 'Laufbahn der Mannschaften', schritte: [
    ['soldat'],
    ['gefr', [['eintritt', 3, 3, '§ 11 Nr. 1 SLV']]],
    ['ogefr', [['eintritt', 6, 6, '§ 11 Nr. 2 SLV']], 'Muss nicht durchlaufen werden (Nr. 237 A-1340/49).'],
    ['hgefr', [['eintritt', 12, 12, '§ 11 Nr. 3 SLV'], ['gefr', 9, 9, 'Nr. 237 A-1340/49']]],
    ['stgefr', [['eintritt', 36, 36, '§ 11 Nr. 4 SLV'], ['gefr', 12, 12, 'Nr. 237 A-1340/49']], 'Nur mit einer festgesetzten Dienstzeit (Verpflichtungszeit) von mindestens 4 Jahren (Nr. 237 A-1340/49).'],
    ['ostgefr', [['eintritt', 48, 48, '§ 11 Nr. 5 SLV']], 'Nur mit einer festgesetzten Dienstzeit von mindestens 6 Jahren (Nr. 237 A-1340/49).'],
    ['korp', [['eintritt', 84, 84, '§ 11 Nr. 6 SLV']]],
    ['stkorp', [['eintritt', 120, 120, '§ 11 Nr. 7 SLV']]]
  ] },
  uffz: { name: 'Fachunteroffiziere', text: 'Unteroffizieranwärter (UA) bis Stabsunteroffizier', schritte: [
    ['schuetze_ua'],
    ['gefr_ua', [['eintritt', 3, 3, '§ 14 Abs. 1 Nr. 1 SLV']]],
    ['ogefr_ua', [['eintritt', 6, 6, '§ 14 Abs. 1 Nr. 2 SLV']], 'Muss nicht durchlaufen werden.'],
    ['uffz', [['eintritt', 12, 12, '§ 14 Abs. 1 Nr. 3 SLV'], ['gefr_ua', 9, 9, '§ 14 Abs. 1 Nr. 3 SLV']], 'Nur mit bestandener Fachunteroffizierprüfung (§ 14 Abs. 2 SLV).'],
    ['stuffz', [['vorher', 12, 12, 'Nr. 232 A-1340/49, § 7 Abs. 2 SLV']], 'Nach 6 Jahren Dienstzeit ist die Einweisung in eine Planstelle A 7 möglich (Nr. 233 A-1340/49).']
  ] },
  fw: { name: 'Feldwebel', text: 'Feldwebelanwärter (FA) bis Oberstabsfeldwebel', schritte: [
    ['schuetze_ua', null, null, 'Schütze (FA)'],
    ['gefr_fa', [['eintritt', 3, 3, '§ 18 Abs. 1 Nr. 1 SLV']]],
    ['uffz_fa', [['eintritt', 12, 12, '§ 18 Abs. 1 Nr. 3 SLV']]],
    ['stuffz', [['eintritt', 24, 24, '§ 18 Abs. 1 Nr. 4 SLV']], null, 'Stabsunteroffizier (FA)'],
    ['fw', [['eintritt', 36, 36, '§ 18 Abs. 1 Nr. 5 SLV, Nr. 236 A-1340/49']], 'Nur mit bestandener Feldwebelprüfung (§ 18 Abs. 2 SLV).'],
    ['ofw', [['eintritt', 60, 54, 'Nr. 236 A-1340/49'], ['vorher', 12, 12, '§ 7 Abs. 2 SLV']], 'Als Soldat auf Zeit nur mit festgesetzter Dienstzeit von mindestens 8 Jahren (Nr. 222 A-1340/49).'],
    ['hfw', [['eintritt', 96, 72, '§ 20 Abs. 1 SLV, Nr. 236 A-1340/49'], ['vorher', 36, 36, 'Mindestzeit als Oberfeldwebel']], 'Als Soldat auf Zeit nur mit festgesetzter Dienstzeit von mindestens 12 Jahren (§ 20 Abs. 2 SLV, Nr. 222 A-1340/49).'],
    ['stfw', [['vorher', 12, 12, '§ 7 Abs. 2 SLV']], 'Die bisherige Mindestdienstzeit von 16 Jahren seit dem Feldwebel (A-1340/49) ist entfallen. Ab 2027 wird nach Verwendungsaufbau, Leistung und Beurteilung befördert; der Termin hier ist nur die Untergrenze der Verordnung.'],
    ['ostfw', [['fw', 228, 204, 'Nr. 236 A-1340/49'], ['hfw', 72, 72, '§ 20 Abs. 3 Nr. 2 SLV, Nr. 236 A-1340/49'], ['vorher', 12, 12, '§ 7 Abs. 2 SLV']], 'Kann sich mit der Neuregelung der Feldwebel-Beförderungen ab 2027 ändern.']
  ] },
  offz: { name: 'Offiziere', text: 'Offizieranwärter (OA) und Offiziere des Truppendienstes', schritte: [
    ['soldat', null, null, 'Soldat (OA)'],
    ['gefr', [['eintritt', 3, 3, '§ 24 Abs. 1 Nr. 1 SLV']], null, 'Gefreiter (OA)'],
    ['fj', [['eintritt', 12, 12, '§ 24 Abs. 1 Nr. 3 SLV']]],
    ['faehnrich', [['eintritt', 21, 21, '§ 24 Abs. 1 Nr. 4 SLV']]],
    ['ofaehnrich', [['eintritt', 30, 30, '§ 24 Abs. 1 Nr. 5 SLV']]],
    ['lt', [['eintritt', 36, 36, '§ 24 Abs. 1 Nr. 6 SLV']], 'Nur mit bestandener Offizierprüfung (§ 24 Abs. 2 SLV).'],
    ['olt', [['lt', 30, 24, 'Nr. 227 A-1340/49'], ['vorher', 12, 12, '§ 7 Abs. 2 SLV']]],
    ['hptm', [['lt', 66, 60, 'Nr. 227 A-1340/49'], ['lt', 60, 54, '§ 26 Abs. 1 Nr. 1 SLV']]],
    ['maj', [['lt', 120, 108, 'Nr. 227 A-1340/49'], ['lt', 108, 102, '§ 26 Abs. 1 Nr. 2 SLV'], ['vorher', 12, 12, '§ 7 Abs. 2 SLV']]],
    ['oberstlt', [['lt', 156, 132, 'Nr. 227 A-1340/49'], ['vorher', 12, 12, '§ 7 Abs. 2 SLV']]],
    ['oberst', [['lt', 204, 180, 'Nr. 227 A-1340/49'], ['lt', 180, 174, '§ 26 Abs. 1 Nr. 3 SLV'], ['vorher', 12, 12, '§ 7 Abs. 2 SLV']]]
  ] },
  milfd: { name: 'Militärfachlicher Dienst', text: 'Offiziere des militärfachlichen Dienstes (ab Leutnant)', ab: true, schritte: [
    ['lt'],
    ['olt', [['lt', 30, 24, 'Nr. 231 A-1340/49'], ['vorher', 12, 12, '§ 7 Abs. 2 SLV']]],
    ['hptm', [['lt', 66, 60, 'Nr. 231 A-1340/49'], ['lt', 60, 54, '§ 46 Abs. 1 SLV']]],
    ['sthptm', [['lt', 180, 174, '§ 46 Abs. 2 Nr. 1 SLV, Nr. 231 A-1340/49'], ['hptm', 72, 66, '§ 46 Abs. 2 Nr. 2 SLV, Nr. 231 A-1340/49'], ['vorher', 12, 12, '§ 7 Abs. 2 SLV']]]
  ] },
  san: { name: 'Sanitätsoffiziere', text: 'Ärzte, Zahnärzte, Tierärzte und Apotheker ab Stabsarzt (Apotheker und Veterinäre entsprechend)', ab: true, schritte: [
    ['sa13'],
    ['sa14', [['sa13', 24, 24, '§ 31 Abs. 1 Nr. 1 SLV, Nr. 228 A-1340/49']]],
    ['sa15', [['sa13', 60, 60, 'Nr. 228 A-1340/49'], ['vorher', 12, 12, '§ 7 Abs. 2 SLV']], 'Mit Anerkennung als Fachärztin oder Facharzt (bzw. Fachzahnarzt, Fachtierarzt, Fachapotheker) auch ohne die Jahresfrist (§ 31 Abs. 2 SLV).'],
    ['sa16', [['sa13', 120, 120, '§ 31 Abs. 1 Nr. 2 SLV, Nr. 228 A-1340/49'], ['vorher', 12, 12, '§ 7 Abs. 2 SLV']]]
  ] },
  milmus: { name: 'Militärmusik', text: 'Offiziere des Militärmusikdienstes ab Hauptmann (Kapellmeisterexamen)', ab: true, schritte: [
    ['hptm'],
    ['maj', [['hptm', 36, 36, '§ 36 Nr. 1 SLV, Nr. 229 A-1340/49']]],
    ['oberstlt', [['hptm', 72, 72, 'Nr. 229 A-1340/49'], ['vorher', 12, 12, '§ 7 Abs. 2 SLV']]],
    ['oberst', [['hptm', 156, 156, '§ 36 Nr. 2 SLV, Nr. 229 A-1340/49'], ['vorher', 12, 12, '§ 7 Abs. 2 SLV']]]
  ] },
  geo: { name: 'Geoinformationsdienst', text: 'Offiziere des Geoinformationsdienstes ab Oberleutnant (mit geowissenschaftlichem Studium)', ab: true, schritte: [
    ['olt'],
    ['hptm', [['olt', 54, 54, 'Nr. 230 A-1340/49'], ['olt', 36, 36, '§ 41 Nr. 1 SLV']]],
    ['maj', [['olt', 108, 108, 'Nr. 230 A-1340/49'], ['hptm', 30, 30, 'Nr. 230 A-1340/49'], ['olt', 84, 84, '§ 41 Nr. 2 SLV']]],
    ['oberstlt', [['olt', 144, 144, 'Nr. 230 A-1340/49'], ['vorher', 12, 12, '§ 7 Abs. 2 SLV']]],
    ['oberst', [['olt', 192, 192, 'Nr. 230 A-1340/49'], ['hptm', 120, 120, 'Nr. 230 A-1340/49'], ['olt', 156, 156, '§ 41 Nr. 3 SLV'], ['vorher', 12, 12, '§ 7 Abs. 2 SLV']]]
  ] }
};
// Reservisten (Nrn. 317–326 A-1340/49): dieselben Zeiten, zusätzlich Wehrdienst im bisherigen Dienstgrad [Tage insgesamt, davon in höher bewerteter Verwendung].
// Schlüssel: Laufbahn/Zieldienstgrad oder nur Zieldienstgrad.
var BF_RES_TAGE = {
  gefr: [6, 0], ogefr: [6, 0], hgefr: [6, 0], stgefr: [12, 0], ostgefr: [12, 0],
  gefr_ua: [6, 0], ogefr_ua: [6, 0], gefr_fa: [6, 0], uffz: [12, 6], uffz_fa: [12, 6], stuffz: [12, 0],
  fw: [30, 12], ofw: [24, 0], hfw: [24, 0], stfw: [24, 0], ostfw: [24, 12],
  fj: [24, 0], faehnrich: [24, 0], lt: [24, 0],
  'offz/olt': [24, 0], 'offz/hptm': [24, 12], 'offz/maj': [36, 12], 'offz/oberstlt': [24, 0], 'offz/oberst': [48, 24],
  'geo/hptm': [24, 12], 'geo/maj': [36, 12], 'geo/oberstlt': [24, 0], 'geo/oberst': [48, 24],
  'milfd/olt': [24, 0], 'milfd/hptm': [24, 12], 'milfd/sthptm': [24, 12],
  sa14: [24, 0], sa15: [24, 12], sa16: [36, 12],
  'milmus/maj': [36, 12], 'milmus/oberstlt': [24, 0], 'milmus/oberst': [48, 24]
};
function bfResTage(lb, id) { return BF_RES_TAGE[lb + '/' + id] || BF_RES_TAGE[id] || null; }
// Datumsfelder, die für spätere Fristen gebraucht werden, wenn der Dienstgrad schon erreicht ist
var BF_BEZUG = { gefr_ua: 'Ernennung zum Gefreiten (UA)', fw: 'Ernennung zum Feldwebel', hfw: 'Ernennung zum Hauptfeldwebel', lt: 'Ernennung zum Leutnant', olt: 'Ernennung zum Oberleutnant', hptm: 'Ernennung zum Hauptmann', sa13: 'Ernennung zum Stabsarzt (Sanitätsoffizier)' };

function bfLaden() {
  try { var d = JSON.parse(localStorage.getItem(BF_KEY) || 'null'); if (d && typeof d === 'object') return d; } catch (e) { /* neu */ }
  return {};
}
var BF = bfLaden();
function bfSpeichern() { try { localStorage.setItem(BF_KEY, JSON.stringify(BF)); } catch (e) { /* egal */ } }

function bfDg(id) { return DIENSTGRADE.filter(function (d) { return d.id === id; })[0]; }
// Name je Teilstreitkraft; bei Anwärtern mit eigenem Zusatz (FA, OA) wird der Zusatz an den Grundnamen gehängt
function bfName(schritt) {
  var d = bfDg(schritt[0]), tsk = (typeof state !== 'undefined' && state.tsk) || 'heer', n = d ? (d.n[tsk] || d.n.heer || d.n.san) : schritt[0];
  if (schritt[3]) { var zusatz = (schritt[3].match(/\([^)]*\)$/) || [''])[0]; n = n.replace(/ \([^)]*\)$/, '').replace(/ \(z\. B\..*$/, '') + (zusatz ? ' ' + zusatz : ''); }
  return n.replace(/ \(z\. B\. [^)]*\)/, '');
}
function bfDatum(s) { if (!/^\d{4}-\d{2}-\d{2}$/.test(s || '')) return null; var p = s.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
function bfIso(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
function bfText(d) { return d.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' }); }
// Monate addieren; fällt der Tag weg (31. → Februar), gilt der Monatsletzte
function bfPlus(d, m) {
  var z = new Date(d.getFullYear(), d.getMonth() + m, 1), letzter = new Date(z.getFullYear(), z.getMonth() + 1, 0).getDate();
  z.setDate(Math.min(d.getDate(), letzter)); return z;
}
function bfFrist(m) { var j = Math.floor(m / 12), r = m % 12, jt = j + (j === 1 ? ' Jahr' : ' Jahre'), mt = r + (r === 1 ? ' Monat' : ' Monate'); return !j ? mt : !r ? jt : jt + ' und ' + mt; }

// Termine ab dem aktuellen Dienstgrad: jede Beförderung so früh wie zulässig angenommen
function bfRechnen(e) {
  var lb = BF_LAUFBAHNEN[e.laufbahn], idx = lb.schritte.map(function (s) { return s[0]; }).indexOf(e.dg);
  if (idx < 0) return { fehler: 'Bitte den aktuellen Dienstgrad wählen.' };
  var eintritt = bfDatum(e.eintritt), seit = bfDatum(e.seit);
  if (!eintritt) return { fehler: 'Bitte das Datum des Diensteintritts eintragen.' };
  var mitSeit = idx > 0 || lb.ab;
  if (mitSeit && !seit) return { fehler: 'Bitte eintragen, seit wann du ' + bfName(lb.schritte[idx]) + ' bist.' };
  var bekannt = {}; Object.keys(e.bezug || {}).forEach(function (k) { var d = bfDatum(e.bezug[k]); if (d) bekannt[k] = d; });
  bekannt[e.dg] = mitSeit ? seit : eintritt;
  var fehlt = bfBezugNoetig(e).filter(function (k) { return !bekannt[k]; });
  if (fehlt.length) return { fehler: 'Bitte das Datum der ' + BF_BEZUG[fehlt[0]] + ' eintragen.' };
  var vorher = bekannt[e.dg], liste = [], heute = new Date(); heute.setHours(0, 0, 0, 0);
  for (var i = idx + 1; i < lb.schritte.length; i++) {
    var s = lb.schritte[i], termin = null, grund = '';
    s[1].forEach(function (b) {
      var basis = b[0] === 'eintritt' ? eintritt : b[0] === 'vorher' ? vorher : bekannt[b[0]];
      if (!basis) return;
      var m = e.flieg ? b[2] : b[1], t = bfPlus(basis, m);
      if (!termin || t > termin) {
        termin = t;
        grund = (b[0] === 'eintritt' ? bfFrist(m) + ' Dienstzeit' : b[0] === 'vorher' ? bfFrist(m) + ' nach der letzten Beförderung' : bfFrist(m) + ' nach der ' + BF_BEZUG[b[0]]) + ' (' + b[3] + ')';
      }
    });
    if (termin < vorher) termin = vorher;
    var hinweis = s[2] || '';
    if (e.reserve) {
      hinweis = /Soldat auf Zeit|festgesetzte/.test(hinweis) ? '' : hinweis;
      var tg = bfResTage(e.laufbahn, s[0]);
      if (tg) hinweis = 'Dazu mindestens ' + tg[0] + ' Tage Wehrdienst im bisherigen Dienstgrad' + (tg[1] ? ', davon ' + tg[1] + ' in einer höher bewerteten Verwendung' : '') + ' (A-1340/49, Reserve).' + (hinweis ? ' ' + hinweis : '');
    }
    liste.push({ id: s[0], name: bfName(s), termin: termin, grund: grund, hinweis: hinweis, erreicht: termin <= heute, tage: e.reserve ? bfResTage(e.laufbahn, s[0]) : null });
    bekannt[s[0]] = termin; vorher = termin;
  }
  return { liste: liste };
}
// Welche Ernennungsdaten werden gebraucht? Nur bei Dienstgraden, die schon hinter einem Bezugsdienstgrad liegen
function bfBezugNoetig(e) {
  var lb = BF_LAUFBAHNEN[e.laufbahn], ids = lb.schritte.map(function (s) { return s[0]; }), idx = ids.indexOf(e.dg), noetig = [];
  lb.schritte.slice(idx + 1).forEach(function (s) {
    (s[1] || []).forEach(function (b) {
      if (BF_BEZUG[b[0]] && ids.indexOf(b[0]) >= 0 && ids.indexOf(b[0]) < idx && noetig.indexOf(b[0]) < 0) noetig.push(b[0]);
    });
  });
  return noetig;
}

// Abstand bis zum Termin in Worten: volle Monate und Resttage (unter einem Jahr), sonst Jahre und Monate
function bfAbstand(heute, termin) {
  var m = bfMonate(heute, termin), tage = Math.round((termin - bfPlus(heute, m)) / 864e5);
  var mz = function (n) { return n + (n === 1 ? ' Monat' : ' Monaten'); }, tz = function (n) { return n + (n === 1 ? ' Tag' : ' Tagen'); };
  if (m >= 12) { var j = Math.floor(m / 12), r = m % 12; return 'in ' + j + (j === 1 ? ' Jahr' : ' Jahren') + (r ? ' und ' + mz(r) : ''); }
  if (m < 1) return 'in ' + tz(tage);
  return 'in ' + mz(m) + (tage ? ' und ' + tz(tage) : '');
}
function bfMonate(von, bis) { return (bis.getFullYear() - von.getFullYear()) * 12 + bis.getMonth() - von.getMonth() - (bis.getDate() < von.getDate() ? 1 : 0); }
function bfDeText(iso) { var t = String(iso || '').split('-'); return t.length === 3 ? t[2] + '.' + t[1] + '.' + t[0] : ''; }
function zeigeBefoerderung() {
  var e = BF;
  // Vorschlag aus dem Profil: Laufbahn und Dienstgrad, Diensteintritt
  if (!e.laufbahn && typeof PROF !== 'undefined' && PROF) {
    Object.keys(BF_LAUFBAHNEN).some(function (k) {
      if (BF_LAUFBAHNEN[k].schritte.some(function (s) { return s[0] === PROF.dienstgrad; })) { e.laufbahn = k; e.dg = PROF.dienstgrad; return true; }
      return false;
    });
    if (PROF.eintritt && !e.eintritt) e.eintritt = PROF.eintritt;
  }
  e.laufbahn = BF_LAUFBAHNEN[e.laufbahn] ? e.laufbahn : 'mannschaft';
  var lb = BF_LAUFBAHNEN[e.laufbahn];
  $('bf-laufbahn').innerHTML = Object.keys(BF_LAUFBAHNEN).map(function (k) {
    return '<label><input type="radio" name="bf-laufbahn" value="' + k + '"' + (k === e.laufbahn ? ' checked' : '') + '><span>' + esc(BF_LAUFBAHNEN[k].name) + '</span></label>';
  }).join('');
  $('bf-laufbahn-text').textContent = lb.text;
  if (!lb.schritte.some(function (s) { return s[0] === e.dg; })) e.dg = lb.schritte[0][0];
  $('bf-dg').innerHTML = lb.schritte.map(function (s) { return '<option value="' + s[0] + '"' + (s[0] === e.dg ? ' selected' : '') + '>' + esc(bfName(s)) + '</option>'; }).join('');
  var erster = lb.schritte[0][0] === e.dg;
  $('bf-seit-feld').hidden = erster && !lb.ab;
  $('bf-reserve').checked = !!e.reserve; $('bf-tage-feld').hidden = !e.reserve;
  $('bf-tage').value = e.tage || ''; $('bf-tage-hoeher').value = e.tageHoeher || '';
  $('bf-seit-label').textContent = 'Ernannt zum ' + bfName(lb.schritte.filter(function (s) { return s[0] === e.dg; })[0]) + ' am';
  datumSetzen($('bf-eintritt'), e.eintritt); datumSetzen($('bf-seit'), e.seit);
  $('bf-flieg').checked = !!e.flieg;
  $('bf-flieg-feld').hidden = !lb.schritte.some(function (s) { return (s[1] || []).some(function (b) { return b[1] !== b[2]; }); });
  var noetig = bfBezugNoetig(e); e.bezug = e.bezug || {};
  $('bf-bezug').innerHTML = noetig.map(function (k) {
    return '<div><label class="label" for="bf-b-' + k + '" style="display:block">' + esc(BF_BEZUG[k]) + ' am</label><input type="text" inputmode="numeric" autocomplete="off" data-datum="tag" placeholder="TT.MM.JJJJ" maxlength="10" id="bf-b-' + k + '" data-bf-bezug="' + k + '" value="' + esc(bfDeText(e.bezug[k])) + '"></div>';
  }).join('');
  var r = bfRechnen(e), aus = $('bf-ergebnis');
  if (r.fehler) { aus.innerHTML = '<p class="hint">' + esc(r.fehler) + '</p>'; return; }
  if (!r.liste.length) { aus.innerHTML = '<p class="hint">Das ist der höchste Dienstgrad dieser Laufbahn. Weiter geht es nur über einen Laufbahnwechsel oder Aufstieg.</p>'; return; }
  var heute = new Date(); heute.setHours(0, 0, 0, 0);
  var n = r.liste[0], m = bfMonate(heute, n.termin);
  var kopf = '<div class="bf-naechste"><small>Nächste Beförderung frühestens</small><b>' + esc(n.name) + '</b><span class="bf-termin">' + (n.erreicht ? 'schon möglich seit ' + bfText(n.termin) : bfText(n.termin)) + '</span>' +
    (n.erreicht ? '' : '<small>' + bfAbstand(heute, n.termin) + '</small>') + bfTageText(e, n) + '</div>';
  aus.innerHTML = kopf + (r.liste.length > 1 ? '<p class="hint">Für die späteren Dienstgrade ist angenommen, dass jede Beförderung davor zum frühesten Termin kommt.</p>' : '') + '<ol class="bf-liste">' + r.liste.map(function (x, i) {
    return '<li' + (x.erreicht ? ' class="bf-erreicht"' : '') + '><span class="bf-dg">' + esc(x.name) + '</span><span class="bf-datum">' + bfText(x.termin) + '</span>' +
      '<small>' + esc(x.grund) + '</small>' + (x.hinweis ? '<small class="bf-hinweis">' + esc(x.hinweis) + '</small>' : '') + '</li>';
  }).join('') + '</ol>' +
    '<div class="dg-aktionen" style="margin-top:12px"><button type="button" class="knopf sekundaer" id="bf-kalender">In den Kalender</button></div><p class="u-meldung" id="bf-kalender-meldung" aria-live="polite"></p>';
  BF_LETZTE = r.liste;
}
var BF_LETZTE = [];
// Reservisten: wie viele Wehrdiensttage für die nächste Beförderung noch fehlen
function bfTageText(e, n) {
  if (!e.reserve || !n.tage) return '';
  var hat = Math.max(0, +e.tage || 0), hoeher = Math.max(0, +e.tageHoeher || 0), fehlt = Math.max(0, n.tage[0] - hat), fehltH = Math.max(0, n.tage[1] - hoeher);
  return '<small>Wehrdienst im bisherigen Dienstgrad: ' + hat + ' von ' + n.tage[0] + ' Tagen' + (n.tage[1] ? ', höher bewertet ' + Math.min(hoeher, n.tage[1]) + ' von ' + n.tage[1] : '') +
    (fehlt || fehltH ? ' · es fehlen noch ' + Math.max(fehlt, fehltH) + ' Tage' : ' · erfüllt') + '</small>';
}

/* ===== Termine als Kalenderdatei (.ics), auch für den Zeitstrahl im Profil ===== */
function kalenderDatei(dateiname, termine) {
  var stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z'), z = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//MeinKamerad//Termine//DE', 'CALSCALE:GREGORIAN'];
  termine.forEach(function (t, i) {
    var bis = new Date(t.d.getFullYear(), t.d.getMonth(), t.d.getDate() + 1), tag = function (d) { return bfIso(d).replace(/-/g, ''); };
    z.push('BEGIN:VEVENT', 'UID:' + tag(t.d) + '-' + i + '-' + (t.titel.replace(/[^A-Za-z0-9]/g, '').slice(0, 20) || 'termin') + '@meinkamerad', 'DTSTAMP:' + stamp,
      'DTSTART;VALUE=DATE:' + tag(t.d), 'DTEND;VALUE=DATE:' + tag(bis), 'SUMMARY:' + icsText(t.titel), 'DESCRIPTION:' + icsText(t.text || ''), 'TRANSP:TRANSPARENT',
      'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + icsText(t.titel), 'TRIGGER:-P7D', 'END:VALARM', 'END:VEVENT');
  });
  z.push('END:VCALENDAR');
  msLaden(new Blob([z.join('\r\n') + '\r\n'], { type: 'text/calendar;charset=utf-8' }), dateiname);
}
function bfKalender() {
  var heute = new Date(); heute.setHours(0, 0, 0, 0);
  var t = BF_LETZTE.filter(function (x) { return x.termin > heute; }).map(function (x) {
    return { d: x.termin, titel: 'Frühestmögliche Beförderung: ' + x.name, text: x.grund + (x.hinweis ? '. ' + x.hinweis : '') + '. Mindestzeit, kein Anspruch – berechnet mit MeinKamerad.' };
  });
  var m = $('bf-kalender-meldung');
  if (!t.length) { m.textContent = 'Alle Termine liegen in der Vergangenheit.'; return; }
  kalenderDatei('befoerderung.ics', t);
  m.textContent = t.length + (t.length === 1 ? ' Termin' : ' Termine') + ' als Kalenderdatei gespeichert, jeweils mit Erinnerung eine Woche vorher.';
}
function bfAusFormular(ev) {
  var t = ev.target, vorher = JSON.stringify(BF);
  if (t.name === 'bf-laufbahn') { BF.laufbahn = t.value; BF.dg = null; }
  else if (t.id === 'bf-dg') BF.dg = t.value;
  else if (t.id === 'bf-eintritt') BF.eintritt = datumWert(t, BF.eintritt);
  else if (t.id === 'bf-seit') BF.seit = datumWert(t, BF.seit);
  else if (t.id === 'bf-flieg') BF.flieg = t.checked;
  else if (t.id === 'bf-reserve') BF.reserve = t.checked;
  else if (t.id === 'bf-tage') BF.tage = Math.max(0, Math.min(999, parseInt(t.value, 10) || 0));
  else if (t.id === 'bf-tage-hoeher') BF.tageHoeher = Math.max(0, Math.min(999, parseInt(t.value, 10) || 0));
  else if (t.hasAttribute('data-bf-bezug')) { BF.bezug = BF.bezug || {}; BF.bezug[t.getAttribute('data-bf-bezug')] = datumWert(t, BF.bezug[t.getAttribute('data-bf-bezug')]); }
  if (JSON.stringify(BF) === vorher) return;
  bfSpeichern(); zeigeBefoerderung();
}
$('view-befoerderung').addEventListener('change', bfAusFormular);
$('view-befoerderung').addEventListener('input', function (ev) { if (ev.target.hasAttribute('data-datum') && datumKomplett(ev.target)) bfAusFormular(ev); });
$('view-befoerderung').addEventListener('click', function (ev) { if (ev.target.id === 'bf-kalender') bfKalender(); });
if (aktuelleAnsicht === 'befoerderung') zeigeBefoerderung();
$('tsk').addEventListener('change', function () { if (aktuelleAnsicht === 'befoerderung') setTimeout(zeigeBefoerderung, 0); });
// Der Zeitstrahl im Profil nutzt den Beförderungsrechner; er wurde schon vor diesem Skript gezeichnet
if (aktuelleAnsicht === 'profil' && typeof renderProfil === 'function') renderProfil();
