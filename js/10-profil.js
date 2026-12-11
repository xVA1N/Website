/* MeinKamerad – Mein Profil und Daten sichern. Teil von index.html, Reihenfolge der Skripte beachten. */
'use strict';
if (!window.MK_DATEN) throw new Error('daten.js fehlt');

/* ===== Mein Profil (nur im Browser gespeichert) ===== */
var P_KEY = 'meinkamerad-profil';
var P_FELDER = ['tsk', 'dienstgrad', 'bg', 'stufe', 'verheiratet', 'partner', 'kinder', 'kgBei'];
function profilLaden() {
  try {
    var j = JSON.parse(localStorage.getItem(P_KEY) || 'null');
    if (j && typeof j === 'object' && dgById(j.dienstgrad)) return j;
  } catch (e) { /* ohne Speicher kein Profil */ }
  return null;
}
var PROF = profilLaden();
function profilSpeichern() { try { localStorage.setItem(P_KEY, JSON.stringify(PROF)); } catch (e) { /* nicht speicherbar */ } }
// Profil in den Rechner (und damit in den DuZ-Rechner) übernehmen
function profilAnwenden() {
  if (!PROF) return;
  var d = dgById(PROF.dienstgrad);
  if (TSK.some(function (t) { return t.id === PROF.tsk; })) state.tsk = PROF.tsk;
  if (!d || !d.n[state.tsk]) return;
  state.dienstgrad = d.id; state.gruppe = d.gruppe;
  state.bg = d.bgs.indexOf(PROF.bg) >= 0 ? PROF.bg : d.bgs[0];
  if (PROF.stufe >= STUFE_MIN && PROF.stufe <= STUFE_MAX) state.stufe = PROF.stufe;
  state.verheiratet = !!PROF.verheiratet;
  state.partner = !!PROF.verheiratet && !!PROF.partner;
  state.kinder = Math.max(0, Math.min(6, +PROF.kinder || 0));
  state.kgBei = PROF.kgBei === 'partner' ? 'partner' : 'ich';
  state.stkl = [1, 2, 3, 4, 5, 6].indexOf(PROF.stkl) >= 0 ? PROF.stkl : 0;
  state.kirche = !!PROF.kirche;
  state.pvMonat = Math.max(0, Math.min(500, +PROF.pvMonat || 0));
  // Zulagen aus dem Profil (Führungsfunktion, Stellenzulage, herausgehobene Amtszulage)
  if (!('fuehrung' in PROF)) return;   // ältere Profile ohne Zulagen: Rechner unverändert lassen
  var z = profilZulagen(PROF);
  state.fuehrung = z.fuehrung; state.frageFue = z.fuehrung !== 'keine';
  state.stelle = z.stelle; state.frageStelle = z.stelle !== 'keine'; state.dauer = z.dauer;
  state.amtHerausgehoben = z.amtHerausgehoben;
}
// Gültige Zulagen-Angaben aus einem Profil
function profilZulagen(p) {
  var fue = FUEHRUNG.some(function (f) { return f.id === p.fuehrung; }) ? p.fuehrung : 'keine';
  var sz = STELLENZULAGEN.filter(function (z) { return z.id === p.stelle; })[0] || STELLENZULAGEN[0];
  var dauer = sz.dauer && +p.dauer >= 0 && +p.dauer < sz.dauer.length ? +p.dauer : 0;
  return { fuehrung: fue, stelle: sz.id, dauer: dauer, amtHerausgehoben: !!p.amtHerausgehoben };
}
function profilText() {
  var d = dgById(PROF.dienstgrad), bg = d.bgs.indexOf(PROF.bg) >= 0 ? PROF.bg : d.bgs[0];
  var t = [(d.n[PROF.tsk] || d.n.heer || d.n.san), bgMitZ(d.id, bg) + (istA(bg) ? ', Stufe ' + PROF.stufe : '')];
  if (PROF.verheiratet) t.push('verheiratet');
  if (PROF.kinder) t.push(PROF.kinder + (PROF.kinder === 1 ? ' Kind' : ' Kinder'));
  var z = profilZulagen(PROF);
  if (z.fuehrung !== 'keine') t.push(FUEHRUNG.filter(function (f) { return f.id === z.fuehrung; })[0].name.replace(/ oder vergleichbare.*$/, ''));
  if (z.stelle !== 'keine') t.push('Stellenzulage');
  return t.join(' · ');
}
function profilGleichState() {
  var d = aktuell();
  return PROF && state.tsk === PROF.tsk && d.id === PROF.dienstgrad && d.bg === (dgById(PROF.dienstgrad).bgs.indexOf(PROF.bg) >= 0 ? PROF.bg : d.bgs[0]) &&
    (!istA(d.bg) || state.stufe === PROF.stufe) && state.verheiratet === !!PROF.verheiratet && state.kinder === (+PROF.kinder || 0) &&
    state.partner === (!!PROF.verheiratet && !!PROF.partner) && (!state.partner || !state.kinder || state.kgBei === PROF.kgBei) &&
    state.stkl === ([1, 2, 3, 4, 5, 6].indexOf(PROF.stkl) >= 0 ? PROF.stkl : 0) && state.kirche === !!PROF.kirche &&
    profilZulagenGleich();
}
function profilZulagenGleich() {
  if (!('fuehrung' in PROF)) return true;
  var z = profilZulagen(PROF), az = D.amtszulagen[PROF.dienstgrad];
  var fue = state.frageFue ? state.fuehrung : 'keine', st = state.frageStelle ? state.stelle : 'keine';
  return fue === z.fuehrung && st === z.stelle && (st === 'keine' || !STELLENZULAGEN.filter(function (x) { return x.id === st; })[0].dauer || state.dauer === z.dauer) &&
    (!(az && az.art === 'moeglich') || !!state.amtHerausgehoben === z.amtHerausgehoben);
}
function renderProfilHinweis() {
  var zeigen = !!PROF && !profilGleichState();
  $('r-profil-wrap').hidden = !zeigen;
  if (zeigen) $('r-profil-text').textContent = 'Mein Profil: ' + profilText();
}
function renderProfil() {
  var p = PROF || { tsk: state.tsk, dienstgrad: state.dienstgrad, bg: aktuell().bg, stufe: state.stufe, verheiratet: state.verheiratet, partner: state.partner, kinder: state.kinder, kgBei: state.kgBei, stkl: state.stkl, kirche: state.kirche, pvMonat: state.pvMonat,
    fuehrung: state.frageFue ? state.fuehrung : 'keine', stelle: state.frageStelle ? state.stelle : 'keine', dauer: state.dauer, amtHerausgehoben: state.amtHerausgehoben };
  var d = dgById(p.dienstgrad), tsk = TSK.some(function (t) { return t.id === p.tsk; }) ? p.tsk : 'heer';
  if (!d.n[tsk]) d = DIENSTGRADE.filter(function (x) { return x.n[tsk]; })[0];
  var bg = d.bgs.indexOf(p.bg) >= 0 ? p.bg : d.bgs[0];
  $('p-tsk').innerHTML = TSK.map(function (t) { return '<option value="' + t.id + '">' + t.name + '</option>'; }).join('');
  $('p-tsk').value = tsk;
  $('p-dg').innerHTML = GRUPPEN.map(function (g) {
    var opts = DIENSTGRADE.filter(function (x) { return x.gruppe === g.id && x.n[tsk]; })
      .map(function (x) { return '<option value="' + x.id + '">' + x.n[tsk] + (abkuerzung(x.id) ? ' (' + abkuerzung(x.id) + ')' : '') + '</option>'; }).join('');
    return opts ? '<optgroup label="' + g.name + '">' + opts + '</optgroup>' : '';
  }).join('');
  $('p-dg').value = d.id;
  $('p-bg-wrap').hidden = d.bgs.length < 2;
  $('p-bg').innerHTML = d.bgs.map(function (b) { return '<option value="' + b + '">' + bgLabel(b) + '</option>'; }).join('');
  $('p-bg').value = bg;
  $('p-stufe-wrap').hidden = !istA(bg);
  var st = '';
  for (var i = STUFE_MIN; i <= STUFE_MAX; i++) st += '<option value="' + i + '">Stufe ' + i + '</option>';
  $('p-stufe').innerHTML = st;
  $('p-stufe').value = String(p.stufe >= STUFE_MIN && p.stufe <= STUFE_MAX ? p.stufe : STUFE_MIN);
  $('p-verh').checked = !!p.verheiratet;
  $('p-partner-wrap').hidden = !p.verheiratet;
  $('p-partner').checked = !!p.partner;
  var ki = '';
  for (i = 0; i <= 6; i++) ki += '<option value="' + i + '">' + i + '</option>';
  $('p-kinder').innerHTML = ki;
  $('p-kinder').value = String(+p.kinder || 0);
  $('p-kg-wrap').hidden = !(p.verheiratet && p.partner && +p.kinder > 0);
  $('p-kg').value = p.kgBei === 'partner' ? 'partner' : 'ich';
  $('p-stkl').value = String([1, 2, 3, 4, 5, 6].indexOf(p.stkl) >= 0 ? p.stkl : 0);
  $('p-kirche').checked = !!p.kirche;
  $('p-pv').value = p.pvMonat ? p.pvMonat : '';
  renderProfilZulagen(p, d, bg);
  datumSetzen($('p-eintritt'), p.eintritt); datumSetzen($('p-stufe-seit'), p.stufeSeit); datumSetzen($('p-dzende'), p.dzEnde);
  renderZeitstrahl(p, d, bg);
  $('p-land').innerHTML = $('u-land').innerHTML;
  $('p-land').value = UZ.land;
  $('p-dz').innerHTML = dienstzeitenHtml();
  $('p-dz-summe').textContent = zahl(wochenStunden()) + ' Std. je Woche';
}
function renderProfilZulagen(p, d, bg) {
  var z = profilZulagen(p), az = D.amtszulagen[d.id];
  $('p-fue').innerHTML = FUEHRUNG.map(function (f) { return '<option value="' + f.id + '">' + esc(f.id === 'keine' ? 'Keine' : f.name.replace(/ oder vergleichbare (Führungs- oder Ausbildungsfunktion)/, ' (oder vergleichbar)')) + '</option>'; }).join('');
  $('p-fue').value = z.fuehrung;
  $('p-stelle').innerHTML = STELLENZULAGEN.map(function (x) { return '<option value="' + x.id + '">' + esc(x.id === 'keine' ? 'Keine' : x.name) + '</option>'; }).join('');
  $('p-stelle').value = z.stelle;
  var sz = STELLENZULAGEN.filter(function (x) { return x.id === z.stelle; })[0];
  $('p-dauer-wrap').hidden = !sz.dauer;
  if (sz.dauer) {
    $('p-dauer-label').textContent = sz.auswahlLabel || 'Dauer in dieser Verwendung';
    $('p-dauer').innerHTML = sz.dauer.map(function (x, i) { return '<option value="' + i + '">' + esc(x.label) + '</option>'; }).join('');
    $('p-dauer').value = String(z.dauer);
  }
  $('p-amt-wrap').hidden = !(az && az.art === 'moeglich');
  $('p-amt').checked = z.amtHerausgehoben;
  if (az) $('p-amt-text').textContent = 'Herausgehobene Funktion: Amtszulage ' + eur.format(az.betrag);
  var r = zulagenRechnen({ id: d.id, gruppe: d.gruppe, bg: bg }, z), teile = [];
  if (r.amt) teile.push('Amtszulage ' + eur.format(r.amt));
  if (r.fue) teile.push('Führungszulage ' + eur.format(r.fue));
  if (r.stelle) teile.push('Stellenzulage ' + eur.format(r.stelle));
  var info = teile.length ? 'Für ' + bgMitZ(d.id, bg) + ': ' + teile.join(', ') + ' im Monat.' : (z.fuehrung !== 'keine' || z.stelle !== 'keine' ? 'Für ' + bgMitZ(d.id, bg) + ' gibt es für diese Auswahl keinen Betrag. Details im Rechner.' : 'Rechner und Startseite rechnen sie mit ein.');
  $('p-zul-info').textContent = info + (r.regeln.length ? ' ' + r.regeln.join(' ') : '');
}
function profilAusFormular() {
  var vorher = JSON.stringify(PROF);
  var d = dgById($('p-dg').value), tsk = $('p-tsk').value;
  if (!d || !d.n[tsk]) d = DIENSTGRADE.filter(function (x) { return x.n[tsk]; })[0];
  var bg = d.bgs.indexOf($('p-bg').value) >= 0 ? $('p-bg').value : d.bgs[0];
  var verh = $('p-verh').checked;
  PROF = { tsk: tsk, dienstgrad: d.id, bg: bg, stufe: +$('p-stufe').value || STUFE_MIN, verheiratet: verh,
    partner: verh && $('p-partner').checked, kinder: +$('p-kinder').value || 0, kgBei: $('p-kg').value === 'partner' ? 'partner' : 'ich',
    stkl: +$('p-stkl').value || 0, kirche: $('p-kirche').checked, pvMonat: Math.max(0, Math.min(500, parseFloat(String($('p-pv').value).replace(',', '.')) || 0)),
    eintritt: datumWert($('p-eintritt'), PROF && PROF.eintritt),
    stufeSeit: datumWert($('p-stufe-seit'), PROF && PROF.stufeSeit),
    dzEnde: datumWert($('p-dzende'), PROF && PROF.dzEnde),
    fuehrung: $('p-fue').value || 'keine', stelle: $('p-stelle').value || 'keine',
    dauer: $('p-stelle').value === (PROF && PROF.stelle) ? +$('p-dauer').value || 0 : 0, amtHerausgehoben: $('p-amt').checked };
  if (JSON.stringify(PROF) === vorher) return;
  profilSpeichern();
  profilAnwenden();
  fuelleDienstgrade();
  render();
  renderProfil();
}
['p-fue', 'p-stelle', 'p-dauer', 'p-amt', 'p-tsk', 'p-dg', 'p-bg', 'p-stufe', 'p-verh', 'p-partner', 'p-kinder', 'p-kg', 'p-stkl', 'p-kirche', 'p-pv', 'p-eintritt', 'p-stufe-seit', 'p-dzende'].forEach(function (id) { $(id).addEventListener('change', profilAusFormular); });
['p-eintritt', 'p-stufe-seit', 'p-dzende'].forEach(function (id) { $(id).addEventListener('input', function () { if (datumKomplett(this)) profilAusFormular(); }); });
$('p-land').addEventListener('change', function (e) { UZ.land = e.target.value; uSpeichern(); renderUrlaub(); render(); });
$('p-dz').addEventListener('change', function (e) {
  var dzTag = e.target.getAttribute('data-dz');
  if (!dzTag) return;
  var dz = UZ.dienstzeiten || (UZ.dienstzeiten = {}), alt = dienstzeit(dzTag), wert = e.target.value, fd = e.target.getAttribute('data-dz-feld');
  var neuZ = { b: alt.b, e: alt.e, p: alt.p };
  if (fd === 'p') neuZ.p = Math.min(240, Math.max(0, parseInt(wert, 10) || 0));
  else neuZ[fd] = RX_ZEIT.test(wert) ? wert : '';
  dz[dzTag] = neuZ;
  uSpeichern(); renderProfil();
});
$('r-profil').addEventListener('click', function () { profilAnwenden(); fuelleDienstgrade(); render(); renderProfilHinweis(); });

// Daten sichern und laden: alle Einträge dieser Seite im Browser
function pMeldung(t, fehler) { $('p-meldung').className = 'u-meldung' + (fehler ? ' fehler' : ''); $('p-meldung').textContent = t; }
var P_BEREICHE = { 'meinkamerad-profil': ['Profil'], 'meinkamerad-urlaub': ['Urlaubskartei', 'eintraege', 'Einträge', 'Eintrag'], 'meinkamerad-duz': ['Dienste (DuZ)', '', 'Dienste', 'Dienst'],
  'meinkamerad-lage': ['Lagekarten', 'karten', 'Karten', 'Karte'], 'meinkamerad-skizzen': ['Skizzen', 'liste', 'Skizzen', 'Skizze'], 'meinkamerad-sandkasten': ['Sandkästen', 'liste', 'Sandkästen', 'Sandkasten'],
  'meinkamerad-befehle': ['Befehle', 'liste', 'Befehle', 'Befehl'], 'meinkamerad-bft': ['BFT', 'liste', 'Ergebnisse', 'Ergebnis'], 'meinkamerad-taschenkarten': ['Taschenkarten', 'liste', 'Karten', 'Karte'],
  'meinkamerad-marsch': ['Marschplaner', 'etappen', 'Teilstrecken', 'Teilstrecke'], 'meinkamerad-favoriten': ['Favoriten'], 'meinkamerad-checklisten': ['Checklisten'], 'meinkamerad-lernen': ['Lernstand'],
  'meinkamerad-funk': ['Funk-Lernstand'], 'meinkamerad-befoerderung': ['Beförderung'], 'meinkamerad-dienstzeitende': ['Dienstzeitende'], 'meinkamerad-reise': ['Reisekosten'],
  'meinkamerad-assessment': ['Assessment'], 'meinkamerad-dtg': ['DTG-Zonen'], 'meinkamerad-besprechung': ['Besprechung'], 'meinkamerad-besprechung-ablauf': ['Besprechung-Ablauf (auf/zu)'],
  'meinkamerad-mehrarbeit': ['Mehrarbeit', '', 'Einträge', 'Eintrag'], 'meinkamerad-stempel': ['Stempeluhr'], 'meinkamerad-stempel-art': ['Stempeluhr-Art'] };
// Inhalt einer Sicherung als Liste „Lagekarten (3)“; Bilder der Lagekarten werden mitgezählt
function pSicherungInhalt(eintraege) {
  var teile = [], bilder = 0;
  Object.keys(eintraege).forEach(function (k) { if (k.indexOf('meinkamerad-lage-bild-') === 0) bilder++; });
  Object.keys(P_BEREICHE).forEach(function (k) {
    if (typeof eintraege[k] !== 'string') return;
    var b = P_BEREICHE[k], n = null;
    try { var j = JSON.parse(eintraege[k]); n = b[1] && j && Array.isArray(j[b[1]]) ? j[b[1]].length : Array.isArray(j) ? j.length : null; } catch (e) { /* unlesbar */ }
    if (n === 0) return;
    teile.push(b[0] + (n !== null && b[2] ? ' (' + n + ' ' + (n === 1 ? b[3] : b[2]) + ')' : ''));
  });
  if (bilder) teile.push(bilder + (bilder === 1 ? ' Kartenbild' : ' Kartenbilder'));
  return teile;
}
function pSpeicherLesen() {
  var e = {};
  for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (k && k.indexOf('meinkamerad-') === 0) e[k] = localStorage.getItem(k); }
  return e;
}
function pSicherungZeigen() {
  var el = $('p-sich-inhalt'); if (!el) return;
  var inhalt = [], groesse = 0;
  try { var e = pSpeicherLesen(); inhalt = pSicherungInhalt(e); Object.keys(e).forEach(function (k) { groesse += (e[k] || '').length; }); } catch (err) { /* nicht lesbar */ }
  var s = typeof ckSicherung === 'function' ? ckSicherung() : {};
  el.innerHTML = '<p class="hint" style="margin:0">' + (inhalt.length ? 'Enthalten: ' + esc(inhalt.join(', ')) + ' · etwa ' + Math.max(1, Math.round(groesse / 1024)).toLocaleString('de-DE') + ' KB' : 'Noch nichts eingetragen.') + '</p>' +
    '<p class="hint" style="margin:4px 0 0">' + (s.zuletzt ? 'Zuletzt gesichert am ' + datumText(vonIso(s.zuletzt)) + '.' : 'Noch nie gesichert.') + '</p>';
}
$('p-export').addEventListener('click', function () {
  var daten = { app: 'MeinKamerad', version: 1, gesichert: new Date().toISOString(), eintraege: {} };
  try { daten.eintraege = pSpeicherLesen(); } catch (e) { pMeldung('Der Speicher dieses Browsers ist nicht lesbar.', true); return; }
  var name = 'meinkamerad-daten-' + iso(new Date()) + '.json', blob = new Blob([JSON.stringify(daten)], { type: 'application/json' });
  var fertig = function (wie) {
    var s = typeof ckSicherung === 'function' ? ckSicherung() : {}; s.zuletzt = iso(new Date()); delete s.spaeter;
    try { localStorage.setItem('meinkamerad-sicherung', JSON.stringify(s)); } catch (e) { /* nicht speicherbar */ }
    pMeldung(wie === 'teilen' ? 'Sicherung übergeben: ' + name : 'Daten gesichert: ' + name); pSicherungZeigen();
  };
  // iPhone/iPad: Teilen-Fenster (Dateien, AirDrop); sonst Download
  var datei = typeof File === 'function' ? new File([blob], name, { type: 'application/json' }) : null;
  if (typeof IST_IOS !== 'undefined' && IST_IOS && datei && navigator.canShare && navigator.canShare({ files: [datei] })) {
    navigator.share({ files: [datei], title: 'MeinKamerad Datensicherung' }).then(function () { fertig('teilen'); }, function (e) { if (e && e.name === 'AbortError') pMeldung('Sicherung abgebrochen.'); else { msLaden(blob, name); fertig(); } });
  } else { msLaden(blob, name); fertig(); }
});
$('p-import-knopf').addEventListener('click', function () { $('p-import').click(); });
$('p-import').addEventListener('change', function (e) {
  var f = e.target.files && e.target.files[0];
  if (!f) return;
  var r = new FileReader();
  r.onload = function () {
    var j, keys;
    try {
      j = JSON.parse(String(r.result));
      if (!j || j.app !== 'MeinKamerad' || !j.eintraege || typeof j.eintraege !== 'object') throw new Error('falsch');
      keys = Object.keys(j.eintraege).filter(function (k) { return k.indexOf('meinkamerad-') === 0 && typeof j.eintraege[k] === 'string'; });
      keys.forEach(function (k) { if (k.indexOf('meinkamerad-lage-bild-') !== 0) JSON.parse(j.eintraege[k]); });
    } catch (err) { pMeldung('Diese Datei enthält keine gesicherten MeinKamerad-Daten.', true); return; }
    var inhalt = pSicherungInhalt(j.eintraege), vom = j.gesichert ? new Date(j.gesichert).toLocaleDateString('de-DE') : 'unbekannt';
    pMeldung('');
    inlineAbfrage($('p-sicher-knoepfe'), {
      text: 'Sicherung vom ' + vom + ' laden? Enthalten: ' + (inhalt.join(', ') || 'keine Einträge') + '. Diese Bereiche werden auf diesem Gerät ersetzt, alles andere bleibt.',
      ok: 'Laden und ersetzen', gefahr: true,
      fertig: function () {
        try { keys.forEach(function (k) { localStorage.setItem(k, j.eintraege[k]); }); }
        catch (err) { pMeldung('Der Speicher ist voll, die Sicherung wurde nur teilweise geladen.', true); return; }
        pMeldung('Daten geladen, die Seite wird neu geladen.');
        setTimeout(function () { location.reload(); }, 600);
      }
    });
  };
  r.readAsText(f);
  e.target.value = '';
});
if (window.claude && typeof window.claude.use === 'function') {
  $('p-sicher-knoepfe').hidden = true;
  $('p-sicher-hinweis').hidden = false;
}
