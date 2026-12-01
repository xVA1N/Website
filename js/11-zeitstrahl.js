/* MeinKamerad – Mein Zeitstrahl: nächste Erfahrungsstufen und frühester Beförderungszeitpunkt. Teil von index.html, Reihenfolge der Skripte beachten. */
'use strict';
if (!window.MK_DATEN) throw new Error('daten.js fehlt');

// Mindestdienstzeit in Monaten ab Diensteintritt (Soldatenlaufbahnverordnung, nur Mannschaften hinterlegt)
var BEF_MONATE = { gefr: 3, ogefr: 6, hgefr: 12, stgefr: 36, ostgefr: 48, korp: 84, stkorp: 120 };
var BEF_FOLGE = ['soldat', 'gefr', 'ogefr', 'hgefr', 'stgefr', 'ostgefr', 'korp', 'stkorp'];
var MONATE_KURZ = ['Jan.', 'Feb.', 'März', 'Apr.', 'Mai', 'Juni', 'Juli', 'Aug.', 'Sep.', 'Okt.', 'Nov.', 'Dez.'];

function plusMonate(d, n) { return new Date(d.getFullYear(), d.getMonth() + n, d.getDate()); }
function monatText(d) { return MONATE_KURZ[d.getMonth()] + ' ' + d.getFullYear(); }
function datumText(d) { return p2(d.getDate()) + '.' + p2(d.getMonth() + 1) + '.' + d.getFullYear(); }
function dauerText(monate) {
  var j = Math.floor(monate / 12), m = monate % 12;
  return [j ? j + (j === 1 ? ' Jahr' : ' Jahre') : '', m ? m + (m === 1 ? ' Monat' : ' Monate') : ''].filter(Boolean).join(' und ') || 'weniger als 1 Monat';
}

var ZS_TERMINE = [];
function renderZeitstrahl(p, d, bg) {
  var heuteD = new Date(), zeilen = [], hinweise = [];
  var tsk = p.tsk || state.tsk;

  // Erfahrungsstufen (nur Besoldungsordnung A)
  if (!istA(bg)) {
    hinweise.push('In ' + bgLabel(bg) + ' gibt es feste Beträge und keine Erfahrungsstufen.');
  } else if (!p.stufeSeit) {
    hinweise.push('Trag ein, seit wann du in deiner aktuellen Stufe bist. Dann siehst du, wann die nächsten Stufen kommen.');
  } else {
    var tab = TAB_A[bg], start = vonIso(p.stufeSeit + '-01'), s = p.stufe, dat = start;
    for (; s < STUFE_MAX; s++) {
      var lz = D.stufenlaufzeit[s];
      if (!lz) break;
      dat = plusMonate(dat, lz * 12);
      var betrag = tab[s + 1 - STUFE_MIN], plus = betrag - tab[s - STUFE_MIN];
      zeilen.push({ d: dat, t: 'Stufe ' + (s + 1), s: eur.format(betrag) + ' (+' + eur.format(plus) + ')', vorbei: dat <= heuteD });
    }
    if (s >= STUFE_MAX && !zeilen.length) hinweise.push('Du bist in der Endstufe ' + STUFE_MAX + '.');
  }

  // Beförderung: aus dem Beförderungsrechner, wenn dort derselbe Dienstgrad eingetragen ist
  var bfR = typeof BF !== 'undefined' && BF.dg === d.id && BF.laufbahn && typeof bfRechnen === 'function' ? bfRechnen(Object.assign({}, BF, { eintritt: BF.eintritt || p.eintritt })) : null;
  var i = BEF_FOLGE.indexOf(d.id), naechster = i >= 0 ? BEF_FOLGE[i + 1] : null;
  if (bfR && bfR.liste && bfR.liste.length) {
    var nb = bfR.liste[0];
    zeilen.push({ d: nb.termin, t: 'Beförderung: ' + nb.name, s: 'frühestens · ' + nb.grund, vorbei: nb.erreicht });
  } else if (naechster && BEF_MONATE[naechster]) {
    if (p.eintritt) {
      var bd = plusMonate(vonIso(p.eintritt), BEF_MONATE[naechster]), nd = dgById(naechster);
      zeilen.push({ d: bd, t: 'Beförderung: ' + (nd.n[tsk] || nd.n.heer), s: 'frühestens, nach ' + dauerText(BEF_MONATE[naechster]) + ' Dienstzeit', vorbei: bd <= heuteD });
    } else {
      hinweise.push('Trag deinen Diensteintritt ein, dann siehst du, ab wann eine Beförderung frühestens möglich ist.');
    }
  } else if (d.id !== 'stkorp') {
    hinweise.push('Den nächsten Beförderungstermin siehst du hier, wenn du im Beförderungsrechner deinen Dienstgrad und das Datum der letzten Beförderung einträgst.');
  }
  if (p.dzEnde) { var ende = vonIso(p.dzEnde); zeilen.push({ d: ende, t: 'Dienstzeitende', s: 'Ende der festgesetzten Dienstzeit', vorbei: ende <= heuteD }); }
  if (p.eintritt) {
    var e = vonIso(p.eintritt), mon = (heuteD.getFullYear() - e.getFullYear()) * 12 + heuteD.getMonth() - e.getMonth() - (heuteD.getDate() < e.getDate() ? 1 : 0);
    if (mon >= 0) hinweise.unshift('Dienstzeit bisher: ' + dauerText(mon) + '.');
  }

  zeilen.sort(function (a, b) { return a.d - b.d; });
  ZS_TERMINE = zeilen.filter(function (z) { return !z.vorbei; });
  $('p-zeitstrahl').innerHTML = (zeilen.length ? '<ol class="zeitstrahl">' + zeilen.map(function (z) {
    return '<li class="' + (z.vorbei ? 'vorbei' : '') + '"><span class="wann">' + (z.t.indexOf('Stufe') === 0 ? monatText(z.d) : datumText(z.d)) + '</span>' +
      '<span class="was"><b>' + esc(z.t) + '</b><small>' + esc(z.s) + (z.vorbei ? (z.t.indexOf('Beförderung') === 0 ? ' · Mindestzeit erfüllt' : ' · bereits erreicht') : '') + '</small></span></li>';
  }).join('') + '</ol>' : '') +
    (hinweise.length ? '<p class="hint">' + hinweise.map(esc).join(' ') + '</p>' : '') +
    (zeilen.some(function (z) { return !z.vorbei; }) ? '<div class="dg-aktionen"><button type="button" class="knopf sekundaer" id="p-kalender">Termine in den Kalender</button></div><p class="u-meldung" id="p-kalender-meldung" aria-live="polite"></p>' : '') +
    '<p class="hint">Der Stufenaufstieg setzt anforderungsgerechte Leistungen voraus, Zeiten ohne Bezüge verschieben ihn (§ 27 BBesG). Ob befördert wird, hängt von Eignung, Leistung und freien Stellen ab.</p>';
}
// Kommende Termine aus dem Zeitstrahl als Kalenderdatei (Stufenaufstieg, Beförderung, Dienstzeitende)
document.addEventListener('click', function (ev) {
  if (!ev.target || ev.target.id !== 'p-kalender' || typeof kalenderDatei !== 'function') return;
  kalenderDatei('meine-termine.ics', ZS_TERMINE.map(function (z) {
    var d = z.t.indexOf('Stufe') === 0 ? new Date(z.d.getFullYear(), z.d.getMonth(), 1) : z.d;
    return { d: d, titel: z.t.indexOf('Stufe') === 0 ? 'Stufenaufstieg: ' + z.t + ' (' + z.s + ')' : z.t, text: z.s + ' – berechnet mit MeinKamerad, ohne Gewähr.' };
  }));
  var m = document.getElementById('p-kalender-meldung');
  if (m) m.textContent = ZS_TERMINE.length + (ZS_TERMINE.length === 1 ? ' Termin' : ' Termine') + ' als Kalenderdatei gespeichert, jeweils mit Erinnerung eine Woche vorher.';
});
