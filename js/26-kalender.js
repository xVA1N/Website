/* MeinKamerad – Kalender: Termine als .ics ausgeben. Auf dem iPhone/iPad öffnet sich direkt das
   Kalender-Fenster („Alle hinzufügen“) statt eines Downloads. Dafür legt die Seite die Datei in den
   Speicher des Browsers (Cache) und der Service Worker liefert sie unter kalender/… aus.
   Es geht nichts an einen Server. Teil von index.html, Reihenfolge der Skripte beachten. */
'use strict';

var IST_IOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
var KAL_CACHE = 'mk-kalender';

function icsStempel() { return new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z'); }
function icsTag(d) { return d.getFullYear() + p2(d.getMonth() + 1) + p2(d.getDate()); }
function icsHuelle(prodid, zeilen) {
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//MeinKamerad//' + prodid + '//DE', 'CALSCALE:GREGORIAN']
    .concat(zeilen, ['END:VCALENDAR']).join('\r\n') + '\r\n';
}
// Feste UID aus einem Text: gleiche Termine bekommen beim erneuten Übernehmen dieselbe Kennung
function icsUid(schluessel) { return String(schluessel).toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) + '@meinkamerad'; }

/* ----- Bausteine: Urlaub, Dienste, Termine (Zeitstrahl, Beförderung) ----- */
function urlaubVevents(liste, marks, stamp) {
  var z = [];
  liste.forEach(function (e) {
    z.push('BEGIN:VEVENT', 'UID:' + e.id + '@meinkamerad', 'DTSTAMP:' + stamp,
      'DTSTART;VALUE=DATE:' + e.von.replace(/-/g, ''), 'DTEND;VALUE=DATE:' + iso(plusTage(vonIso(e.bis), 1)).replace(/-/g, ''),
      'SUMMARY:' + icsText(ARTEN[e.art] + (e.status === 'genehmigt' ? '' : ' (geplant)')),
      'DESCRIPTION:' + icsText(arbeitstage(e.von, e.bis) + ' Arbeitstag(e)' + (e.notiz ? '. ' + e.notiz : '')),
      'TRANSP:OPAQUE', 'END:VEVENT');
  });
  marks.forEach(function (m) {
    z.push('BEGIN:VEVENT', 'UID:' + m.id + '@meinkamerad', 'DTSTAMP:' + stamp,
      'DTSTART;VALUE=DATE:' + m.von.replace(/-/g, ''), 'DTEND;VALUE=DATE:' + iso(plusTage(vonIso(m.bis), 1)).replace(/-/g, ''),
      'SUMMARY:' + icsText(tagById(m.tag).name), 'DESCRIPTION:' + icsText(m.notiz || ''), 'TRANSP:TRANSPARENT', 'END:VEVENT');
  });
  return z;
}
function duzVevents(liste, stamp) {
  var z = [];
  liste.forEach(function (x) {
    var r = duzDienstAuswerten(x, '', UZ.land);
    z.push('BEGIN:VEVENT', 'UID:' + x.id + '@meinkamerad', 'DTSTAMP:' + stamp,
      'DTSTART:' + x.start.replace(/[-:]/g, '') + '00', 'DTEND:' + x.ende.replace(/[-:]/g, '') + '00',
      'SUMMARY:' + icsText(DIENST_ARTEN[dienstArt(x)]), 'DESCRIPTION:' + icsText(stdText(r.dauer, true) + (zaehltDuz(x) ? ', davon ' + stdText(r.so + r.sa + r.na, true) + ' zu ungünstigen Zeiten' : '')),
      'END:VEVENT');
  });
  return z;
}
// termine: [{ d: Date, titel, text, uid? }] – ganztägig, mit Erinnerung eine Woche vorher
function terminVevents(termine, stamp) {
  var z = [];
  termine.forEach(function (t) {
    var bis = new Date(t.d.getFullYear(), t.d.getMonth(), t.d.getDate() + 1);
    z.push('BEGIN:VEVENT', 'UID:' + (t.uid ? icsUid(t.uid) : icsUid(icsTag(t.d) + '-' + t.titel)), 'DTSTAMP:' + stamp,
      'DTSTART;VALUE=DATE:' + icsTag(t.d), 'DTEND;VALUE=DATE:' + icsTag(bis), 'SUMMARY:' + icsText(t.titel), 'DESCRIPTION:' + icsText(t.text || ''), 'TRANSP:TRANSPARENT',
      'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + icsText(t.titel), 'TRIGGER:-P7D', 'END:VALARM', 'END:VEVENT');
  });
  return z;
}

/* ----- Ausgabe: iPhone/iPad direkt in den Kalender, sonst Download ----- */
function kalenderDirektMoeglich() {
  return IST_IOS && 'caches' in window && !!(navigator.serviceWorker && navigator.serviceWorker.controller);
}
// Gibt per Promise 'apple' (Kalender-Fenster geöffnet) oder 'datei' (heruntergeladen) zurück
function kalenderAusgeben(ics, dateiname) {
  var blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  if (!kalenderDirektMoeglich()) { msLaden(blob, dateiname); return Promise.resolve('datei'); }
  var url = new URL('kalender/' + dateiname, location.href).href;
  return caches.open(KAL_CACHE).then(function (c) {
    return c.put(url, new Response(blob, { headers: { 'Content-Type': 'text/calendar; charset=utf-8', 'Cache-Control': 'no-store' } }));
  }).then(function () {
    // Safari zeigt text/calendar als Kalender-Vorschau mit „Alle hinzufügen“; die Seite bleibt offen
    location.href = url + '?t=' + Date.now();
    return 'apple';
  }).catch(function () { msLaden(blob, dateiname); return 'datei'; });
}
function kalenderMeldung(el, art, anzahl, einheit) {
  if (!el) return;
  var n = anzahl + ' ' + einheit;
  el.textContent = art === 'apple'
    ? n + ' an den Apple Kalender übergeben. Tippe dort auf „Alle hinzufügen“.'
    : n + ' als Kalenderdatei gespeichert. Öffne die Datei, um die Termine in deinen Kalender zu übernehmen.';
}
// Knöpfe auf iPhone/iPad passend beschriften
function kalenderKnopfText(id, normal) {
  var b = $(id);
  if (!b) return;
  b.lastChild.textContent = kalenderDirektMoeglich() ? 'In Apple Kalender übernehmen' : normal;
}

/* ----- Alle meine Termine gesammelt (Profil) ----- */
function alleMeineTermine() {
  var heute = iso(new Date()), stamp = icsStempel(), z = [], anz = { urlaub: 0, dienste: 0, termine: 0 };
  if (typeof UZ !== 'undefined') {
    var liste = UZ.eintraege.filter(function (e) { return e.bis >= heute; });
    var marks = UZ.markierungen.filter(function (m) { return m.bis >= heute && tagById(m.tag); });
    z = z.concat(urlaubVevents(liste, marks, stamp));
    anz.urlaub = liste.length + marks.length;
  }
  if (typeof DUZ_DIENSTE !== 'undefined') {
    var dienste = DUZ_DIENSTE.filter(function (x) { return x.ende.slice(0, 10) >= heute; });
    z = z.concat(duzVevents(dienste, stamp));
    anz.dienste = dienste.length;
  }
  var termine = zsKalenderTermine();
  z = z.concat(terminVevents(termine, stamp));
  anz.termine = termine.length;
  return { ics: icsHuelle('Alle Termine', z), anzahl: anz.urlaub + anz.dienste + anz.termine, anz: anz };
}
// Zeitstrahl-Termine mit festen Kennungen (Stufe, Beförderung, Dienstzeitende)
function zsKalenderTermine() {
  if (typeof ZS_TERMINE === 'undefined') return [];
  return ZS_TERMINE.map(function (z) {
    var stufe = z.t.indexOf('Stufe') === 0;
    var d = stufe ? new Date(z.d.getFullYear(), z.d.getMonth(), 1) : z.d;
    var uid = stufe ? 'stufe-' + z.t.replace(/\D/g, '') : z.t.indexOf('Beförderung') === 0 ? 'befoerderung-' + z.t.slice(13) : z.t === 'Dienstzeitende' ? 'dienstzeitende' : z.t;
    return { d: d, uid: uid, titel: stufe ? 'Stufenaufstieg: ' + z.t + ' (' + z.s + ')' : z.t, text: z.s + ' – berechnet mit MeinKamerad, ohne Gewähr.' };
  });
}
document.addEventListener('click', function (ev) {
  var b = ev.target && ev.target.closest ? ev.target.closest('#p-kalender') : null;
  if (!b) return;
  var m = $('p-kalender-meldung'), r = alleMeineTermine();
  if (!r.anzahl) { if (m) m.textContent = 'Keine kommenden Termine.'; return; }
  kalenderAusgeben(r.ics, 'meine-termine.ics').then(function (art) {
    kalenderMeldung(m, art, r.anzahl, r.anzahl === 1 ? 'Termin' : 'Termine');
    if (m) m.textContent += ' Enthalten: ' + [r.anz.urlaub ? r.anz.urlaub + ' Urlaub/Markierungen' : '', r.anz.dienste ? r.anz.dienste + ' Dienste' : '', r.anz.termine ? r.anz.termine + ' aus dem Zeitstrahl' : ''].filter(Boolean).join(', ') + '.';
  });
});
// Beschriftungen nachziehen, sobald der Service Worker die Seite steuert
function kalenderKnoepfeBeschriften() {
  kalenderKnopfText('u-export-jahr', 'Dieses Jahr exportieren');
  kalenderKnopfText('duz-export-monat', 'Dienste des Monats als .ics');
  kalenderKnopfText('bf-kalender', 'In den Kalender');
  kalenderKnopfText('p-kalender', 'Alle meine Termine in den Kalender');
}
kalenderKnoepfeBeschriften();
if (navigator.serviceWorker) navigator.serviceWorker.addEventListener('controllerchange', kalenderKnoepfeBeschriften);
