/* MeinKamerad – Startseite als Cockpit: eigene Zahlen auf einen Blick, Einrichtung, Suche und alle Werkzeuge.
   Teil von index.html, Reihenfolge der Skripte beachten (nach Profil, Urlaub, DuZ, Beförderung und Lexikon). */
'use strict';
if (!window.MK_DATEN) throw new Error('daten.js fehlt');

// Werkzeuge der Startseite: [Ansicht, Kurzname, Symbol, Beschreibung, Suchwörter]
var CK_BEREICHE = [
  ['Dienst und Geld', 'g1', [
    ['rechner', 'Rechner', 'i-calc', 'Dienstgrad, Stufe, Familie und Zulagen zum Brutto und Netto', 'besoldung gehalt sold brutto netto steuer'],
    ['dienstgrade', 'Dienstgrade', 'i-rank', 'Alle Dienstgrade mit Besoldungsgruppe, nach Laufbahn sortiert', 'rang abzeichen'],
    ['zulagen', 'Zulagen', 'i-plus', 'Stellenzulagen und Auslandsverwendungszuschlag', 'avz auslandseinsatz stellenzulage'],
    ['vergleich', 'Vergleich', 'i-vgl', 'Zwei oder mehr Dienstgrade nebeneinander', ''],
    ['duz', 'Dienstzeit', 'i-clock', 'Stempeluhr, Mehrarbeit und DuZ (Dienste zu ungünstigen Zeiten)', 'duz stempeluhr stempeln mehrarbeit überstunden wache nachtdienst wochenende zulage'],
    ['besprechung', 'Besprechung', 'i-besprechung', 'Beginn und Ende als DTG, Punkte abhaken mit Zeit, wann sie erledigt wurden', 'besprechung dienstbesprechung tagesordnung protokoll erledigt bekanntgabe abhaken dtg'],
    ['dienstzeitende', 'Dienstzeitende', 'i-dze', 'SaZ: Berufsförderung, Übergangsgebührnisse und Übergangsbeihilfe', 'saz soldat auf zeit uegn übergangsgebührnisse übergangsbeihilfe bfd berufsförderung svg'],
    ['reise', 'Reisekosten', 'i-reise', 'Dienstreise und Trennungsgeld grob ausrechnen', 'reisekosten dienstreise tagegeld trennungsgeld pendeln brkg tgv km pauschale'],
    ['urlaub', 'Urlaub', 'i-cal', 'Urlaubskartei mit Überstunden, ATB, Feiertagen und Brückentagen', 'urlaubskartei dienstzeitausgleich feiertage'],
    ['mehr', 'Erklärungen', 'i-book', 'Grundgehalt, Familienzuschlag und Stufen einfach erklärt', 'hilfe info']
  ]],
  ['Ausbildung und Taktik', 'g2', [
    ['symbole', 'Symbole', 'i-flag', 'Militärische Symbole nach APP-6 zusammenstellen', 'symbole zeichen taktische app-6 milsymbol'],
    ['lage', 'Lagekarte', 'i-map', 'Militärische Symbole auf eine Karte setzen', 'karte lage'],
    ['skizze', 'Skizzen', 'i-skizze', 'Gelände-, Wege-, Stellungs-, Panorama- und Entfernungsskizzen', 'meldeblatt stellungsskizze entfernungsskizze'],
    ['sandkasten', 'Sandkasten', 'i-sandkasten', 'Gelände in 3D, Lage in Phasen, Befehlsausgabe als PDF', 'geländesandkasten 3d befehlsausgabe'],
    ['befehl', 'Befehl', 'i-befehl', 'Befehl Schritt für Schritt, als PowerPoint mit Skizzen', 'befehl operationsbefehl lage auftrag durchführung powerpoint'],
    ['gelaende', 'Gelände', 'i-kompass', 'Strich, Strichformel, MGRS/UTM, Richtung und Entfernung', 'kompass marschzahl strich strichformel koordinaten mgrs utm entfernung'],
    ['dtg', 'DTG', 'i-dtg', 'Datum-Zeit-Gruppe, Zulu und Zeitzonen', 'dtg datum zeit gruppe zulu utc zeitzone uhr'],
    ['marsch', 'Marsch', 'i-marsch', 'Marschzeit und Marschtabelle mit Uhrzeiten', 'marsch marschzeit marschtabelle höhenmeter gehzeit'],
    ['taschenkarten', 'Taschen\u00adkarten', 'i-taschenkarte', 'Eigene Karten schreiben und zum Ausschneiden drucken', 'taschenkarte karteikarte drucken spickzettel'],
    ['funk', 'Funk', 'i-funk', 'NATO-Alphabet als Karteikarten, Kennungen buchstabieren', 'funk nato alphabet buchstabiertafel alfa bravo'],
    ['lernen', 'Lernen', 'i-lernen', 'Lernkarten und Quiz: Dienstgrade, Zeichen, Fahrzeuge', 'quiz lernkarten'],
    ['checklisten', 'Checklisten', 'i-checkliste', 'Packlisten für Übung, Lehrgang, Einsatz und Wache', 'packliste'],
    ['lexikon', 'Lexikon', 'i-lexikon', 'Fahrzeuge und Waffen mit technischen Daten', 'fahrzeuge waffen panzer']
  ]],
  ['Bewerbung und Karriere', 'g3', [
    ['befoerderung', 'Beförderung', 'i-befoerderung', 'Wann ist die nächste Beförderung frühestens möglich?', 'befoerderungsrechner laufbahn'],
    ['bft', 'BFT', 'i-bft', 'Basis-Fitness-Test: Ergebnisse, bestanden, Verlauf', 'bft sport sprint klimmhang 1000 m lauf fitness'],
    ['assessment', 'Assessment', 'i-assessment', 'Einstellungstest üben: Mathe, Logik, Konzentration, Englisch, räumliches Denken, Merkfähigkeit', 'einstellungstest bewerbung test']
  ]]
];
// Jede Seite mit Kachel kann als Favorit angeheftet werden (Stern oben rechts, js/03-favoriten.js)
CK_BEREICHE.forEach(function (g) {
  g[2].forEach(function (k) { if (!SEITEN_FAV[k[0]]) SEITEN_FAV[k[0]] = [k[1], k[2], k[3]]; });
});
if (typeof renderSeitenStern === 'function') renderSeitenStern();
if (aktuelleAnsicht === 'favoriten' && typeof renderFavoriten === 'function') renderFavoriten();

var CK_KEY = 'meinkamerad-start';
var CK = (function () { try { return JSON.parse(localStorage.getItem(CK_KEY) || '{}') || {}; } catch (e) { return {}; } })();
function ckSpeichern() { try { localStorage.setItem(CK_KEY, JSON.stringify(CK)); } catch (e) { /* nicht speicherbar */ } }

function ckSym(id) { return '<svg class="ic" aria-hidden="true"><use href="#' + id + '"/></svg>'; }
function ckMonat(d) { return MONATE_KURZ[d.getMonth()] + ' ' + d.getFullYear(); }

// Dienstgrad und Besoldungsgruppe aus dem Profil
function ckProfil() {
  if (!PROF) return null;
  var d = dgById(PROF.dienstgrad); if (!d) return null;
  var tsk = d.n[PROF.tsk] ? PROF.tsk : (d.n.heer ? 'heer' : 'san'), bg = d.bgs.indexOf(PROF.bg) >= 0 ? PROF.bg : d.bgs[0];
  return { d: d, bg: bg, a: istA(bg), name: d.n[tsk], stufe: PROF.stufe >= STUFE_MIN && PROF.stufe <= STUFE_MAX ? PROF.stufe : STUFE_MIN };
}
// Netto im laufenden Monat wie im Rechner: Grundgehalt, Zulagen aus dem Profil, Familienzuschlag, DuZ steuerfrei
function ckGeld(pr) {
  var dd = { id: pr.d.id, gruppe: pr.d.gruppe, bg: pr.bg };
  var grund = (pr.a ? TAB_A[pr.bg][pr.stufe - STUFE_MIN] : TAB_B[pr.bg]) + erhoehung(dd);
  var zul = zulagenRechnen(dd, profilZulagen(PROF)), amt = zul.summe;
  var verh = !!PROF.verheiratet, partner = verh && !!PROF.partner, kinder = Math.max(0, Math.min(6, +PROF.kinder || 0));
  var fam = familienzuschlag(pr.bg, verh, kinder, partner, PROF.kgBei !== 'partner');
  var duz = ckDuz(pr);
  var stkl = [1, 2, 3, 4, 5, 6].indexOf(PROF.stkl) >= 0 ? PROF.stkl : (verh ? 4 : kinder ? 2 : 1);
  var steuerpfl = grund + amt + fam;
  var nt = nettoBerechnen({ steuerpflichtig: steuerpfl, stkl: stkl, kinder: kinder, kirche: !!PROF.kirche, land: UZ.land, pvMonat: Math.max(0, +PROF.pvMonat || 0) });
  var brutto = Math.round((steuerpfl + duz.betrag) * 100) / 100;
  return { brutto: brutto, netto: Math.round((brutto - nt.abzuege) * 100) / 100, stkl: stkl, stklVorschlag: !PROF.stkl, duz: duz };
}
// Dienste zu ungünstigen Zeiten im laufenden Monat
function ckDuz(pr) {
  var monat = iso(new Date()).slice(0, 7), h = duzMonatAuswerten(monat, UZ.land), DZ = D.duz;
  var anz = DUZ_DIENSTE.filter(function (x) { return duzImMonat(x, monat); }).length, std = h.so + h.sa + h.na, betrag = 0;
  if (pr && pr.bg.charAt(0) === DZ.nurOrdnung && std > DZ.mindestStunden) betrag = Math.round((h.so * DZ.saetze.sonnFeiertag + h.sa * DZ.saetze.samstag + h.na * DZ.saetze.nacht) * 100) / 100;
  return { anz: anz, std: std, betrag: betrag };
}
// Nächste Erfahrungsstufe nach dem Datum „in der Stufe seit“
function ckStufe(pr) {
  if (!pr) return null;
  if (!pr.a) return { wert: 'keine', unter: 'feste Beträge in ' + bgLabel(pr.bg) };
  if (!PROF.stufeSeit) return null;
  var heute = new Date(), dat = vonIso(PROF.stufeSeit + '-01'), s = pr.stufe;
  for (; s < STUFE_MAX; s++) {
    var lz = D.stufenlaufzeit[s]; if (!lz) break;
    dat = plusMonate(dat, lz * 12);
    if (dat > heute) return { wert: ckMonat(dat), unter: 'Stufe ' + (s + 1) };
  }
  return { wert: 'Endstufe', unter: 'Stufe ' + Math.min(s, STUFE_MAX) };
}
// Nächste Beförderung: aus dem Beförderungsrechner, sonst bei Mannschaften aus dem Diensteintritt
function ckBefoerderung(pr) {
  if (!pr) return null;
  var heute = new Date(), d = pr.d;
  if (typeof BF !== 'undefined' && BF.dg === d.id && BF.laufbahn && typeof bfRechnen === 'function') {
    var r = bfRechnen(Object.assign({}, BF, { eintritt: BF.eintritt || PROF.eintritt }));
    if (r && r.liste && r.liste.length) {
      var nb = r.liste[0];
      return { wert: nb.erreicht ? 'möglich' : 'ab ' + ckMonat(nb.termin), unter: nb.name };
    }
    if (r && r.liste && !r.fehler) return { wert: 'keine', unter: 'kein weiterer Dienstgrad' };
  }
  var i = BEF_FOLGE.indexOf(d.id), nx = i >= 0 ? BEF_FOLGE[i + 1] : null;
  if (nx && BEF_MONATE[nx] && PROF.eintritt) {
    var bd = plusMonate(vonIso(PROF.eintritt), BEF_MONATE[nx]), nd = dgById(nx);
    return { wert: bd <= heute ? 'möglich' : 'ab ' + ckMonat(bd), unter: nd.n[PROF.tsk] || nd.n.heer };
  }
  return null;
}
// Urlaub im laufenden Jahr: eingetragen ist er, wenn Anspruch oder Konto für das Jahr gesetzt sind
function ckUrlaubGesetzt(j) { return uAnspruchGesetzt(j); }
function ckUrlaub() {
  var j = new Date().getFullYear(), genutzt = 0;
  UZ.eintraege.forEach(function (e) { if (e.art === 'urlaub') genutzt += arbeitstage(e.von, e.bis, j) || 0; });
  return kontoWert('urlaub', 'neu', j) + kontoWert('urlaub', 'alt', j) - genutzt;
}

// Countdown: kommende Termine mit Datum (Urlaub, Stufe, Beförderung, Dienstzeitende), sortiert
function ckTermine(pr) {
  var heute = new Date(); heute.setHours(0, 0, 0, 0);
  var t = [], h = iso(heute);
  var u = UZ.eintraege.filter(function (e) { return e.art === 'urlaub' && e.von > h; }).sort(function (a, b) { return a.von < b.von ? -1 : 1; })[0];
  if (u) t.push({ titel: 'Urlaub', d: vonIso(u.von), unter: 'ab ' + datumText(vonIso(u.von)) + ' · ' + tageText(arbeitstage(u.von, u.bis)) + (u.status === 'genehmigt' ? '' : ' (geplant)'), ziel: 'urlaub' });
  if (pr && pr.a && PROF.stufeSeit) {
    var dat = vonIso(PROF.stufeSeit + '-01');
    for (var s = pr.stufe; s < STUFE_MAX; s++) { var lz = D.stufenlaufzeit[s]; if (!lz) break; dat = plusMonate(dat, lz * 12); if (dat > heute) { t.push({ titel: 'Stufe ' + (s + 1), d: dat, unter: 'ab ' + datumText(dat), ziel: 'profil' }); break; } }
  }
  if (pr) {
    var bd = null, bn = '';
    if (typeof BF !== 'undefined' && BF.dg === pr.d.id && BF.laufbahn && typeof bfRechnen === 'function') {
      var r = bfRechnen(Object.assign({}, BF, { eintritt: BF.eintritt || PROF.eintritt }));
      if (r && r.liste && r.liste.length && !r.liste[0].erreicht) { bd = r.liste[0].termin; bn = r.liste[0].name; }
    } else {
      var i = BEF_FOLGE.indexOf(pr.d.id), nx = i >= 0 ? BEF_FOLGE[i + 1] : null;
      if (nx && BEF_MONATE[nx] && PROF.eintritt) { bd = plusMonate(vonIso(PROF.eintritt), BEF_MONATE[nx]); var nd = dgById(nx); bn = nd.n[PROF.tsk] || nd.n.heer; }
    }
    if (bd && bd > heute) t.push({ titel: 'Beförderung', d: bd, unter: (bn ? bn + ' · ' : '') + 'frühestens ' + datumText(bd), ziel: 'befoerderung' });
  }
  if (PROF && PROF.dzEnde && vonIso(PROF.dzEnde) >= heute) t.push({ titel: 'Dienstzeitende', d: vonIso(PROF.dzEnde), unter: datumText(vonIso(PROF.dzEnde)), ziel: 'dienstzeitende' });
  t.forEach(function (x) { x.tage = Math.round((x.d - heute) / 864e5); });
  return t.sort(function (a, b) { return a.d - b.d; });
}
function ckCountdown(pr) {
  var t = ckTermine(pr), o = $('ck-countdown');
  o.hidden = !t.length; if (!t.length) return;
  var n = t[0], tz = function (x) { return x.tage === 0 ? 'heute' : x.tage === 1 ? 'morgen' : 'in ' + x.tage.toLocaleString('de-DE') + ' Tagen'; };
  o.innerHTML = '<a class="ck-cd-gross" href="#' + n.ziel + '"><b>' + (n.tage > 1 ? n.tage.toLocaleString('de-DE') : tz(n)) + '</b><span>' + (n.tage > 1 ? 'Tage bis ' : '') + esc(n.titel) + '</span><small>' + esc(n.unter) + '</small></a>' +
    (t.length > 1 ? '<div class="ck-cd-liste">' + t.slice(1).map(function (x) { return '<a href="#' + x.ziel + '"><span>' + esc(x.titel) + '<small>' + esc(x.unter) + '</small></span><b>' + tz(x) + '</b></a>'; }).join('') + '</div>' : '');
}
// Erinnerung an die Datensicherung: mit Profil, wenn noch nie oder vor mehr als 30 Tagen gesichert
var CK_SICH_KEY = 'meinkamerad-sicherung';
function ckSicherung() { try { return JSON.parse(localStorage.getItem(CK_SICH_KEY) || '{}') || {}; } catch (e) { return {}; } }
function ckSicherungHinweis(pr) {
  var s = ckSicherung(), h = iso(new Date()), o = $('ck-sicherung');
  var alt = s.zuletzt ? Math.round((vonIso(h) - vonIso(s.zuletzt)) / 864e5) : null;
  var zeigen = !!pr && (alt === null || alt > 30) && !(s.spaeter && s.spaeter > h);
  o.hidden = !zeigen; if (!zeigen) return;
  o.innerHTML = '<div><b>' + (alt === null ? 'Noch keine Datensicherung' : 'Letzte Sicherung vor ' + alt + ' Tagen') + '</b><small>Deine Daten liegen nur auf diesem Gerät. Eine Sicherung schützt sie, z. B. beim Handywechsel.</small></div>' +
    '<div class="ck-chips"><a class="ck-chip voll" href="#profil" data-ck-sichern>Jetzt sichern</a><button type="button" class="ck-chip" data-ck-sich-spaeter>Später</button></div>';
}
// Schritte der Einrichtung: [erledigt, Titel, Text, Ziel]
function ckSchritte() {
  var j = new Date().getFullYear(), pr = ckProfil();
  return [
    [!!pr, 'Dienstgrad und Stufe', 'Für Netto, Stufen und Beförderung', 'profil'],
    [!!pr && !!PROF.stkl, 'Steuerklasse und Familie', 'Damit das Netto stimmt', 'profil'],
    [!!pr && !!PROF.eintritt && (!pr.a || !!PROF.stufeSeit), 'Diensteintritt und „in der Stufe seit“', 'Für nächste Stufe und Beförderung', 'profil'],
    [ckUrlaubGesetzt(j), 'Urlaubsanspruch ' + j, 'Eintragen oder die vorgegebenen ' + UD.standardAnspruch + ' Tage bestätigen', 'urlaub'],
    [!!ckBefoerderung(pr), 'Letzte Beförderung', 'Datum der Ernennung für den nächsten Termin', pr && BEF_FOLGE.indexOf(pr.d.id) >= 0 ? 'profil' : 'befoerderung'],
    [DUZ_DIENSTE.length > 0, 'Dienste eintragen', 'Wache, Nacht- und Wochenenddienste für die DuZ', 'duz']
  ];
}

function renderCockpit() {
  var pr = ckProfil(), stunde = new Date().getHours();
  // Kopf
  $('ck-avatar').innerHTML = pr ? rangBild(pr.d.id) : ckSym('i-home');
  $('ck-avatar').classList.toggle('leer', !pr);
  $('ck-gruss').textContent = pr ? (stunde < 11 ? 'Guten Morgen' : stunde < 18 ? 'Guten Tag' : 'Guten Abend') : 'Willkommen bei MeinKamerad';
  $('ck-name').textContent = pr ? pr.name + ' · ' + bgMitZ(pr.d.id, pr.bg) : 'Leg dein Profil an';

  // Einrichtung
  var sch = ckSchritte(), offen = sch.filter(function (s) { return !s[0]; }).length, fertig = sch.length - offen;
  var zeigen = offen > 0 && (!CK.einrichtungZu || !pr);
  $('ck-einrichten').hidden = !zeigen;
  if (zeigen) {
    $('ck-einrichten').innerHTML = '<div class="ck-e-kopf"><div><b>' + (pr ? 'Fast fertig eingerichtet' : 'Richte MeinKamerad ein') + '</b>' +
      '<small>Trag deine Daten einmal ein, dann siehst du hier dein Netto, deinen Urlaub und deine nächsten Termine. Alles bleibt nur auf diesem Gerät.</small></div>' +
      (pr ? '<button type="button" class="ck-e-zu" data-ck-zu aria-label="Hinweis ausblenden">Später</button>' : '') + '</div>' +
      '<div class="ck-e-balken" role="progressbar" aria-valuemin="0" aria-valuemax="' + sch.length + '" aria-valuenow="' + fertig + '" aria-label="' + fertig + ' von ' + sch.length + ' erledigt"><i style="width:' + Math.round(fertig / sch.length * 100) + '%"></i></div>' +
      '<small class="ck-e-stand">' + fertig + ' von ' + sch.length + ' erledigt</small>' +
      '<ol class="ck-e-liste">' + sch.filter(function (s) { return !s[0]; }).map(function (s) {
        return '<li class="' + (s[0] ? 'ok' : '') + '"><a href="#' + s[3] + '"><span class="ck-e-haken" aria-hidden="true">' + (s[0] ? '✓' : '') + '</span>' +
          '<span><b>' + s[1] + '</b><small>' + (s[0] ? 'Erledigt' : s[2]) + '</small></span>' + (s[0] ? '' : '<span class="ck-e-pfeil" aria-hidden="true">›</span>') + '</a></li>';
      }).join('') + '</ol>';
  }

  // Netto
  if (pr) {
    var g = ckGeld(pr), teile = eur.format(g.netto).match(/^(.*?)(,\d\d)(\s*€)$/);
    $('ck-hero').className = 'ck-hero';
    $('ck-hero').innerHTML = '<small>Dein Netto im ' + MONATE[new Date().getMonth()] + ' (geschätzt)</small>' +
      '<div class="ck-zahl">' + (teile ? esc(teile[1]) + '<span>' + teile[2] + ' €</span>' : esc(eur.format(g.netto))) + '</div>' +
      '<small>Brutto ' + eur.format(g.brutto) + ' · Steuerklasse ' + ['I', 'II', 'III', 'IV', 'V', 'VI'][g.stkl - 1] + (g.stklVorschlag ? ' (Vorschlag)' : '') + (pr.a ? ' · Stufe ' + pr.stufe : '') + (g.duz.betrag ? ' · mit DuZ' : '') + '</small>' +
      '<div class="ck-chips"><button type="button" class="ck-chip" data-ck-rechner>Aufschlüsselung</button><a class="ck-chip" href="#profil">Profil bearbeiten</a></div>';
  } else {
    $('ck-hero').className = 'ck-hero leer';
    $('ck-hero').innerHTML = '<small>Dein Netto auf einen Blick</small><b>Hier steht, was ungefähr auf dein Konto kommt.</b>' +
      '<small>Dafür brauchen wir deinen Dienstgrad und deine Stufe. Ohne Profil kannst du alles im Rechner auch frei ausprobieren.</small>' +
      '<div class="ck-chips"><a class="ck-chip voll" href="#profil">Profil anlegen</a><a class="ck-chip" href="#rechner">Zum Rechner</a></div>';
  }

  ckCountdown(pr);
  ckSicherungHinweis(pr);
  // Kleine Karten: Stufe, Beförderung, Urlaub, DuZ
  var st = ckStufe(pr), bf = ckBefoerderung(pr), j = new Date().getFullYear(), duz = ckDuz(pr);
  var karten = [
    ['i-clock', 'Nächste Stufe', st, 'profil', pr ? 'Stufe seit eintragen' : 'Profil anlegen'],
    ['i-befoerderung', 'Beförderung', bf, pr && BEF_FOLGE.indexOf(pr.d.id) < 0 ? 'befoerderung' : 'profil', pr && BEF_FOLGE.indexOf(pr.d.id) < 0 ? 'Ernennung eintragen' : pr ? 'Diensteintritt eintragen' : 'Profil anlegen'],
    ['i-cal', 'Urlaub übrig ' + j, ckUrlaubGesetzt(j) ? { wert: tageText(ckUrlaub()), unter: 'laut Urlaubskartei' } : null, 'urlaub', 'Anspruch eintragen'],
    ['i-clock', 'DuZ im ' + MONATE[new Date().getMonth()], duz.anz ? { wert: zahlDe(Math.round(duz.std * 10) / 10) + ' Std.', unter: duz.betrag ? eur.format(duz.betrag) + ' Zulage' : duz.anz + (duz.anz === 1 ? ' Dienst' : ' Dienste') } : null, 'duz', 'Dienste eintragen']
  ];
  $('ck-stats').innerHTML = karten.map(function (k) {
    return '<a class="ck-stat' + (k[2] ? '' : ' offen') + '" href="#' + k[3] + '">' + ckSym(k[0]) + '<small>' + k[1] + '</small>' +
      (k[2] ? '<b>' + esc(k[2].wert) + '</b><small class="u">' + esc(k[2].unter) + '</small>' : '<b class="eintragen">' + k[4] + ' ›</b>') + '</a>';
  }).join('');
}

// Werkzeuge als Symbole, nach Bereichen
$('ck-werkzeuge').innerHTML = CK_BEREICHE.map(function (b) {
  return '<h2 class="ck-titel">' + b[0] + '</h2><nav class="ck-raster ' + b[1] + '" aria-label="' + b[0] + '">' + b[2].map(function (w) {
    return '<a class="ck-app" href="#' + w[0] + '" title="' + esc(w[3]) + '"><span>' + ckSym(w[2]) + '</span>' + w[1] + '</a>';
  }).join('') + '</nav>';
}).join('');

// Suche über Werkzeuge, Dienstgrade und Lexikon
function ckNorm(t) { return String(t).toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss'); }
function ckSuchen(q) {
  var w = ckNorm(q).split(/\s+/).filter(Boolean), treffer = [];
  var passt = function (text) { var t = ckNorm(text); return w.every(function (x) { return t.indexOf(x) >= 0; }); };
  CK_BEREICHE.forEach(function (b) { b[2].forEach(function (x) { if (passt(x[1] + ' ' + VIEWS[x[0]] + ' ' + x[3] + ' ' + x[4])) treffer.push({ href: '#' + x[0], sym: x[2], t: VIEWS[x[0]] === 'Mehr' ? x[1] : VIEWS[x[0]], s: x[3] }); }); });
  var tsk = state.tsk;
  DIENSTGRADE.forEach(function (d) {
    var n = d.n[tsk] || d.n.heer || d.n.san; if (!n) return;
    if (passt(n + ' ' + (abkuerzung(d.id) || ''))) treffer.push({ href: '#dienstgrade', sym: 'i-rank', t: n + (abkuerzung(d.id) ? ' (' + abkuerzung(d.id) + ')' : ''), s: 'Dienstgrad · ' + bgsLabel(d.bgs) });
  });
  if (typeof LEXIKON !== 'undefined') LEXIKON.forEach(function (e) { if (passt(e.name + ' ' + e.art)) treffer.push({ href: '#lexikon', lex: e.id, sym: 'i-lexikon', t: e.name, s: 'Lexikon · ' + e.art }); });
  return treffer.slice(0, 12);
}
function ckSucheZeigen() {
  var q = $('ck-suche').value.trim();
  $('ck-inhalt').hidden = !!q; $('ck-treffer').hidden = !q;
  if (!q) return;
  var t = ckSuchen(q);
  $('ck-treffer').innerHTML = t.length ? t.map(function (x) {
    return '<a class="ck-treffer" href="' + x.href + '"' + (x.lex ? ' data-ck-lex="' + x.lex + '"' : '') + '><span>' + ckSym(x.sym) + '</span><span><b>' + esc(x.t) + '</b><small>' + esc(x.s) + '</small></span></a>';
  }).join('') : '<p class="ck-nichts">Nichts gefunden. Versuch es mit einem anderen Wort, zum Beispiel „Netto“, „Urlaub“ oder „Puma“.</p>';
}
$('ck-suche').addEventListener('input', ckSucheZeigen);
$('ck-suche').addEventListener('keydown', function (e) {
  if (e.key === 'Escape') { this.value = ''; ckSucheZeigen(); }
  if (e.key === 'Enter') { var a = document.querySelector('#ck-treffer a'); if (a) { e.preventDefault(); a.click(); } }
});
$('ck-treffer').addEventListener('click', function (e) {
  var a = e.target.closest('a'); if (!a) return;
  var lex = a.getAttribute('data-ck-lex');
  $('ck-suche').value = ''; ckSucheZeigen();
  if (lex) setTimeout(function () { var el = document.getElementById('lex-' + lex); if (el) el.scrollIntoView({ block: 'start' }); }, 80);
});
$('view-start').addEventListener('click', function (e) {
  if (e.target.closest('[data-ck-zu]')) { CK.einrichtungZu = true; ckSpeichern(); renderCockpit(); }
  if (e.target.closest('[data-ck-rechner]')) { profilAnwenden(); fuelleDienstgrade(); render(); location.hash = '#rechner'; }
  if (e.target.closest('[data-ck-sich-spaeter]')) {
    var sch = ckSicherung(); sch.spaeter = iso(plusTage(new Date(), 14));
    try { localStorage.setItem(CK_SICH_KEY, JSON.stringify(sch)); } catch (err) { /* nicht speicherbar */ }
    renderCockpit();
  }
  if (e.target.closest('[data-ck-sichern]')) setTimeout(function () { var el = $('p-sichern'); if (el) el.scrollIntoView({ block: 'start' }); }, 120);
});
if (aktuelleAnsicht === 'start') renderCockpit();
