/* MeinKamerad – Besprechung: Beginn und Ende als Datum-Zeit-Gruppe (DTG), Punkte zum Abhaken mit DTG, wann sie erledigt wurden
   und ein Ablauf, der jeden Schritt festhält (auch zurückgenommene Haken). Was nach dem Ende passiert, ist als Nachtrag
   gekennzeichnet (Punkt, Stempel, Ablauf, Druckblatt). Daten nur im Browser.
   Teil von index.html, nach js/35-dtg.js laden (nutzt dtgText und dtgOrtsZone). */
'use strict';

var BS_KEY = 'meinkamerad-besprechung', BS_MAX = 100;
function bsLeer() { return { beginn: null, ende: null, thema: '', punkte: [], verlauf: [], nr: 1 }; }
var BS = (function () {
  try {
    var j = JSON.parse(localStorage.getItem(BS_KEY) || 'null');
    if (j && Array.isArray(j.punkte) && Array.isArray(j.verlauf)) {
      // ältere Einträge hießen „Bekanntgegeben“
      j.verlauf.forEach(function (r) { if (r && typeof r.text === 'string') r.text = r.text.replace(/^Bekanntgegeben: /, 'Erledigt: '); });
      // Punkte, die vor dem Ende schon abgehakt waren (gespeicherte Besprechungen ohne Merker)
      j.punkte.forEach(function (p) {
        if (p.warOk || p.neuNach) return;
        p.warOk = (p.zeit && (!j.ende || p.zeit < j.ende)) || j.verlauf.some(function (r) { return r.art === 'ok' && !r.nach && r.text === 'Erledigt: ' + p.text; });
        if (p.warOk) p.zeitNach = false;
      });
      return j;
    }
  } catch (e) { /* neu */ }
  return bsLeer();
})();
// Ablauf auf- oder zugeklappt (Einstellung, bleibt bei „Neue Besprechung“ erhalten); am Anfang zu
var BS_KLAPP_KEY = 'meinkamerad-besprechung-ablauf';
function bsAblaufOffen() { try { return localStorage.getItem(BS_KLAPP_KEY) === 'offen'; } catch (e) { return false; } }
function bsSpeichern() { try { localStorage.setItem(BS_KEY, JSON.stringify(BS)); } catch (e) { /* nicht speicherbar */ } }

// DTG in der Ortszeit-Zone des Geräts (Winter A, Sommer B); ohne passende Zone in Zulu
function bsDtg(ms) { return dtgText(ms, dtgOrtsZone(new Date(ms)) || 'Z'); }
function bsDtgKurz(ms) { return bsDtg(ms).split(' ')[0]; }
// Nach dem Ende ist jede Änderung ein Nachtrag
function bsNach() { return !!BS.ende; }
// ohneNach: Schritt an einem Punkt, der vor dem Ende schon abgehakt war – kein Nachtrag
function bsLog(art, text, ms, ohneNach) { var r = { art: art, text: text, zeit: ms }; if (art !== 'ende' && bsNach() && !ohneNach) r.nach = true; BS.verlauf.push(r); }
var BS_NACH = '<span class="bs-nachtrag">Nachtrag</span>';
function bsStarten(ms) { if (!BS.beginn) { BS.beginn = ms; bsLog('start', 'Besprechung begonnen', ms); } }
function bsPunkt(id) { for (var i = 0; i < BS.punkte.length; i++) if (BS.punkte[i].id === id) return BS.punkte[i]; return null; }

function zeigeBesprechung() {
  var b = $('bs-beginn'), e = $('bs-ende'), k = $('bs-zeit');
  b.textContent = BS.beginn ? bsDtg(BS.beginn) : '—'; b.classList.toggle('leer', !BS.beginn);
  e.textContent = BS.ende ? bsDtg(BS.ende) : (BS.beginn ? 'läuft' : '—'); e.classList.toggle('leer', !BS.ende);
  k.hidden = !!BS.ende;
  k.textContent = BS.beginn ? 'Besprechung beenden' : 'Besprechung beginnen';
  k.className = 'knopf ' + (BS.beginn ? 'sekundaer' : 'primaer');
  if (document.activeElement !== $('bs-thema')) $('bs-thema').value = BS.thema || '';

  var fertig = 0;
  $('bs-liste').innerHTML = BS.punkte.map(function (p) {
    if (p.zeit) fertig++;
    // Entfernen nur für offene Punkte; nach dem Ende nur für Punkte, die selbst ein Nachtrag sind
    var weg = !p.zeit && (!bsNach() || p.neuNach);
    return '<li class="' + (p.zeit ? 'ok' : '') + '"><div class="bs-inhalt"><label class="bs-punkt"><input type="checkbox" data-bs-haken="' + p.id + '"' + (p.zeit ? ' checked' : '') + '><span>' + esc(p.text) +
      (p.neuNach ? ' ' + BS_NACH : '') + '</span></label></div>' +
      (p.zeit ? '<span class="bs-stempel' + (p.zeitNach ? ' nach' : '') + '" title="' + (p.zeitNach ? 'Nachtrag, erledigt ' : 'Erledigt ') + esc(bsDtg(p.zeit)) + '">' + (p.zeitNach ? 'N ' : '') + esc(bsDtgKurz(p.zeit)) + '</span>'
        : (weg ? '<button type="button" class="bs-weg" data-bs-weg="' + p.id + '" aria-label="' + esc(p.text) + ' entfernen">✕</button>' : '')) + bsFristZeile(p) + '</li>';
  }).join('');
  $('bs-leer').hidden = BS.punkte.length > 0;
  bsFristVorschau();
  $('bs-zaehler').textContent = BS.punkte.length ? fertig + ' von ' + BS.punkte.length + ' erledigt' : '';
  $('bs-alle').hidden = !BS.punkte.length || fertig === BS.punkte.length;

  $('bs-verlauf').innerHTML = BS.verlauf.map(function (r) {
    return '<li class="bs-' + esc(r.art) + (r.nach ? ' bs-nach' : '') + '"><span class="bs-dtg">' + esc(bsDtg(r.zeit)) + '</span><span>' + (r.nach ? BS_NACH + ' ' : '') + esc(r.text) + '</span></li>';
  }).join('');
  $('bs-verlauf-leer').hidden = BS.verlauf.length > 0;
  $('bs-ablauf-anz').textContent = BS.verlauf.length ? BS.verlauf.length + (BS.verlauf.length === 1 ? ' Eintrag' : ' Einträge') : '';
  $('bs-ablauf').open = bsAblaufOffen();
  $('bs-nachtrag-hinweis').hidden = !bsNach();
}

// Abhaken: vor dem Ende merkt sich der Punkt, dass er schon erledigt war; danach ist es nur ein Nachtrag, wenn er nie abgehakt war
function bsErledigt(p, ms) {
  if (!bsNach()) p.warOk = true;
  p.zeit = ms; p.zeitNach = bsNach() && !p.warOk;
  bsLog('ok', 'Erledigt: ' + p.text, ms, p.warOk);
}
/* ===== T (Termin, Abschluss bis): Frist je Punkt als DTG (nur Anzeige) ===== */
var bsFristId = null; // Punkt, dessen Frist gerade bearbeitet wird
// ms ↔ Wert für <input type="datetime-local"> in Ortszeit
function bsLokal(ms) { var d = new Date(ms); return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()) + 'T' + p2(d.getHours()) + ':' + p2(d.getMinutes()); }
function bsAusLokal(v) { var m = String(v || '').match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/); return m ? new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]).getTime() : null; }
function bsFristVorschlag() { var d = new Date(); d.setDate(d.getDate() + 1); d.setHours(16, 0, 0, 0); return d.getTime(); }
function bsFristZeile(p) {
  if (bsFristId === p.id) {
    return '<div class="bs-frist-edit" role="group" aria-label="T (Abschluss bis) für ' + esc(p.text) + '"><label class="bs-lb" for="bs-frist-ein">T – Abschluss bis</label>' +
      '<input type="datetime-local" id="bs-frist-ein" class="bs-feld" value="' + bsLokal(p.frist || bsFristVorschlag()) + '">' +
      '<p class="bs-frist-dtg" id="bs-frist-vorschau"></p>' +
      '<div class="dg-aktionen"><button type="button" class="knopf primaer" data-bs-frist-ok="' + p.id + '">Übernehmen</button>' +
      (p.frist ? '<button type="button" class="knopf sekundaer" data-bs-frist-weg="' + p.id + '">Frist entfernen</button>' : '') +
      '<button type="button" class="knopf sekundaer" data-bs-frist-abbr>Abbrechen</button></div></div>';
  }
  if (p.zeit) return p.frist ? '<div class="bs-frist" title="Abschluss bis">T: <span class="bs-frist-wert">' + esc(bsDtg(p.frist)) + '</span></div>' : '';
  return '<div class="bs-frist"><button type="button" class="bs-frist-knopf" data-bs-frist="' + p.id + '" title="Abschluss bis" aria-label="T (Abschluss bis) für ' + esc(p.text) + ' ' + (p.frist ? 'ändern' : 'festlegen') + '">T: ' +
    (p.frist ? '<span class="bs-frist-wert">' + esc(bsDtg(p.frist)) + '</span>' : '<span class="bs-frist-leer">festlegen</span>') + '</button></div>';
}
function bsFristVorschau() { var e = $('bs-frist-ein'), v = $('bs-frist-vorschau'); if (!e || !v) return; var ms = bsAusLokal(e.value); v.textContent = ms ? 'DTG: ' + bsDtg(ms) : 'Bitte Datum und Uhrzeit wählen.'; }
function bsFristSetzen(id, ms) {
  var p = bsPunkt(id), jetzt = Date.now(); if (!p) return;
  if (ms && ms !== p.frist) { p.frist = ms; bsLog('termin', 'T für ' + p.text + ': ' + bsDtg(ms), jetzt, p.warOk); }
  else if (!ms && p.frist) { delete p.frist; bsLog('termin', 'T entfernt: ' + p.text, jetzt, p.warOk); }
  bsFristId = null; bsSpeichern(); zeigeBesprechung();
}
function bsHaken(id, an) {
  var p = bsPunkt(id), jetzt = Date.now(); if (!p) return;
  if (bsFristId === id) bsFristId = null;
  if (an && !p.zeit) { bsStarten(jetzt); bsErledigt(p, jetzt); }
  else if (!an && p.zeit) { bsLog('zurueck', 'Haken zurückgenommen: ' + p.text + ' (war ' + bsDtgKurz(p.zeit) + ')', jetzt, p.warOk); p.zeit = null; p.zeitNach = false; }
  bsSpeichern(); zeigeBesprechung();
}

// Protokoll zum Drucken oder als PDF (wie die Taschenkarten: eigenes Blatt, Rest ausgeblendet)
function bsDrucken() {
  var alt = $('bs-druck'); if (alt) alt.remove();
  var d = document.createElement('div'); d.id = 'bs-druck';
  d.innerHTML = '<h1>Besprechung' + (BS.thema ? ': ' + esc(BS.thema) : '') + '</h1>' +
    '<p>Beginn: <b>' + (BS.beginn ? esc(bsDtg(BS.beginn)) : '—') + '</b> &nbsp; Ende: <b>' + (BS.ende ? esc(bsDtg(BS.ende)) : '—') + '</b></p>' +
    '<h2>Punkte</h2><table>' + BS.punkte.map(function (p) {
      return '<tr><td>' + (p.zeit ? '☑' : '☐') + '</td><td>' + esc(p.text) + (p.neuNach ? ' <b>(Nachtrag)</b>' : '') + (p.frist ? '<br><small>T: ' + esc(bsDtg(p.frist)) + '</small>' : '') + '</td><td>' + (p.zeit ? esc(bsDtg(p.zeit)) + (p.zeitNach ? ' (Nachtrag)' : '') : 'offen') + '</td></tr>';
    }).join('') + '</table>' +
    '<h2>Ablauf</h2><table>' + BS.verlauf.map(function (r) { return '<tr><td>' + esc(bsDtg(r.zeit)) + '</td><td colspan="2">' + (r.nach ? '<b>Nachtrag:</b> ' : '') + esc(r.text) + '</td></tr>'; }).join('') + '</table>' +
    '<p class="bs-druck-fuss">MeinKamerad · Hilfsmittel, kein amtliches Protokoll</p>';
  document.body.appendChild(d);
  document.documentElement.classList.add('druck-bs');
  var ende = function () { document.documentElement.classList.remove('druck-bs'); window.removeEventListener('afterprint', ende); };
  window.addEventListener('afterprint', ende);
  setTimeout(function () { try { window.print(); } catch (e) { /* Drucken nicht möglich */ } setTimeout(ende, 1500); }, 50);
}

$('bs-zeit').addEventListener('click', function () {
  var jetzt = Date.now();
  if (!BS.beginn) bsStarten(jetzt);
  else if (!BS.ende) { BS.ende = jetzt; bsLog('ende', 'Besprechung beendet', jetzt); }
  bsSpeichern(); zeigeBesprechung();
});
$('bs-thema').addEventListener('input', function (e) { BS.thema = e.target.value.slice(0, 120); bsSpeichern(); });
$('bs-neu-form').addEventListener('submit', function (e) {
  e.preventDefault();
  var f = $('bs-neu'), t = f.value.trim().slice(0, 200); if (!t) return;
  if (BS.punkte.length >= BS_MAX) return;
  var p = { id: BS.nr++, text: t, zeit: null };
  if (bsNach()) { p.neuNach = true; bsLog('neu', 'Punkt hinzugefügt: ' + t, Date.now()); }
  BS.punkte.push(p);
  f.value = ''; bsSpeichern(); zeigeBesprechung(); f.focus();
});
$('bs-liste').addEventListener('change', function (e) {
  var id = e.target.getAttribute('data-bs-haken'); if (id) bsHaken(+id, e.target.checked);
});
$('bs-liste').addEventListener('input', function (e) { if (e.target.id === 'bs-frist-ein') bsFristVorschau(); });
$('bs-liste').addEventListener('click', function (e) {
  var f = e.target.closest('[data-bs-frist]');
  if (f) { bsFristId = +f.getAttribute('data-bs-frist'); zeigeBesprechung(); var ein = $('bs-frist-ein'); if (ein) ein.focus(); return; }
  var ok = e.target.closest('[data-bs-frist-ok]');
  if (ok) { var ms = bsAusLokal($('bs-frist-ein').value); if (!ms) { $('bs-frist-ein').focus(); return; } bsFristSetzen(+ok.getAttribute('data-bs-frist-ok'), ms); return; }
  var fw = e.target.closest('[data-bs-frist-weg]');
  if (fw) { bsFristSetzen(+fw.getAttribute('data-bs-frist-weg'), null); return; }
  if (e.target.closest('[data-bs-frist-abbr]')) { bsFristId = null; zeigeBesprechung(); return; }
  var w = e.target.closest('[data-bs-weg]'); if (!w) return;
  var id = +w.getAttribute('data-bs-weg');
  var p = bsPunkt(id); if (!p || p.zeit || (bsNach() && !p.neuNach)) return;
  if (bsNach()) bsLog('weg', 'Punkt entfernt: ' + p.text, Date.now());
  BS.punkte = BS.punkte.filter(function (q) { return q.id !== id; });
  bsSpeichern(); zeigeBesprechung();
});
$('bs-alle').addEventListener('click', function () {
  var jetzt = Date.now();
  bsStarten(jetzt);
  BS.punkte.forEach(function (p) { if (!p.zeit) bsErledigt(p, jetzt); });
  bsSpeichern(); zeigeBesprechung();
});
$('bs-ablauf').addEventListener('toggle', function () { try { localStorage.setItem(BS_KLAPP_KEY, this.open ? 'offen' : 'zu'); } catch (e) { /* nicht speicherbar */ } });
$('bs-drucken').addEventListener('click', bsDrucken);
$('bs-loeschen').addEventListener('click', function () {
  inlineAbfrage($('bs-aktionen'), { text: 'Diese Besprechung löschen und eine neue anfangen? Druck sie vorher aus, wenn du sie behalten willst.', ok: 'Löschen', gefahr: true, fertig: function () {
    BS = bsLeer(); bsSpeichern(); zeigeBesprechung(); window.scrollTo(0, 0);
  } });
});
if (aktuelleAnsicht === 'besprechung') zeigeBesprechung();
