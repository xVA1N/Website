/* MeinKamerad – Reisekosten (Dienstreise, BRKG) und Trennungsgeld (TGV): zwei Rechner, grobe Schätzung.
   Alle Beträge in daten.js unter reise, mit Fundstellen. Teil von index.html, Reihenfolge der Skripte beachten. */
'use strict';

var RK = D.reise, RK_KEY = 'meinkamerad-reise';
var RKS = (function () { try { return JSON.parse(localStorage.getItem(RK_KEY) || '{}') || {}; } catch (e) { return {}; } })();
if (!RKS.art) RKS.art = 'dienstreise';
if (!RKS.mahl) RKS.mahl = {};
function rkSpeichern() { try { localStorage.setItem(RK_KEY, JSON.stringify(RKS)); } catch (e) { /* nicht speicherbar */ } }
function rkZahl(v) { var x = parseFloat(String(v == null ? '' : v).replace(/\s/g, '').replace(',', '.')); return isFinite(x) && x >= 0 ? x : 0; }
function rkEuro(v) { return eur.format(Math.round(v * 100) / 100); }
function rkZeit(t) { var m = String(t || '').match(/^(\d{1,2}):(\d{2})$/); return m ? +m[1] * 60 + +m[2] : null; }

/* ===== Dienstreise ===== */
// e = { von, vonZeit, bis, bisZeit, fahrt: 'keine'|'karte'|'kfz', karte, km, erheblich, hoechst, nacht: 'pauschal'|'beleg'|'gestellt', beleg, mahl: { 'JJJJ-MM-TT': 'fma' }, langerAufenthalt }
function rkDienstreise(e) {
  if (!e.von || !e.bis) return { fehler: 'Trag Beginn und Ende der Dienstreise ein.' };
  var a = vonIso(e.von), b = vonIso(e.bis), tage = Math.round((b - a) / 864e5) + 1;
  if (tage < 1) return { fehler: 'Das Ende liegt vor dem Beginn.' };
  if (tage > 92) return { fehler: 'Bitte höchstens drei Monate eingeben.' };
  var vz = rkZeit(e.vonZeit), bz = rkZeit(e.bisZeit), zeilen = [], tagegeld = 0, kuerzung = 0, hinweise = [];
  var voll = RK.tagegeldVoll, lang = e.langerAufenthalt && tage >= RK.langerAufenthaltTag;
  for (var i = 0; i < tage; i++) {
    var d = iso(plusTage(a, i)), satz = 0, grund;
    if (tage === 1) {
      var std = vz !== null && bz !== null ? (bz - vz) / 60 : null;
      if (std === null) { grund = 'Uhrzeiten fehlen'; } else if (std > RK.tagegeldStunden) { satz = RK.tagegeldTeil; grund = 'mehr als ' + RK.tagegeldStunden + ' Stunden'; } else grund = 'höchstens ' + RK.tagegeldStunden + ' Stunden';
    } else if (i === 0 || i === tage - 1) { satz = RK.tagegeldTeil; grund = i === 0 ? 'Anreisetag' : 'Abreisetag'; }
    else { satz = voll; grund = 'voller Tag'; }
    if (lang && i + 1 >= RK.langerAufenthaltTag && satz) { satz = satz * (100 - RK.langerAufenthaltProzent) / 100; grund += ', ab Tag ' + RK.langerAufenthaltTag + ' ermäßigt'; }
    var m = (e.mahl && e.mahl[d]) || '', k = 0;
    if (m.indexOf('f') >= 0) k += voll * RK.kuerzungFruehstueck / 100;
    if (m.indexOf('m') >= 0) k += voll * RK.kuerzungMittag / 100;
    if (m.indexOf('a') >= 0) k += voll * RK.kuerzungAbend / 100;
    k = Math.min(k, satz);
    tagegeld += satz; kuerzung += k;
    zeilen.push({ d: d, satz: satz, k: k, grund: grund, mahl: m });
  }
  var naechte = tage - 1, uebernachtung = 0;
  if (e.nacht === 'pauschal') {
    var pauschNaechte = lang ? Math.min(naechte, RK.langerAufenthaltTag - 1) : naechte;
    uebernachtung = pauschNaechte * RK.uebernachtungPauschal;
    if (lang && naechte > pauschNaechte) hinweise.push('Ab dem ' + RK.langerAufenthaltTag + '. Tag gibt es keine Pauschale mehr, nur die notwendigen Übernachtungskosten (§ 8 BRKG). Trag dann besser „Belege“ ein.');
  } else if (e.nacht === 'beleg') uebernachtung = rkZahl(e.beleg);
  var fahrt = 0, fahrtText = '';
  if (e.fahrt === 'karte') { fahrt = rkZahl(e.karte); fahrtText = 'Fahrkarten (§ 4 BRKG)'; }
  else if (e.fahrt === 'kfz') {
    var km = rkZahl(e.km);
    if (e.erheblich) { fahrt = km * RK.kmSatzErheblich; fahrtText = glZahlSicher(km) + ' km × ' + rkEuro(RK.kmSatzErheblich) + ' (erhebliches dienstliches Interesse, § 5 Abs. 2 BRKG)'; }
    else {
      var max = +e.hoechst === RK.kmHoechstErhoeht ? RK.kmHoechstErhoeht : RK.kmHoechst;
      fahrt = Math.min(km * RK.kmSatz, max);
      fahrtText = glZahlSicher(km) + ' km × ' + rkEuro(RK.kmSatz) + ', höchstens ' + rkEuro(max) + ' (§ 5 Abs. 1 BRKG)';
    }
  }
  if (tage === 1 && (vz === null || bz === null)) hinweise.push('Für das Tagegeld bei eintägigen Reisen werden Abfahrt und Rückkehr gebraucht.');
  return { tage: tage, naechte: naechte, zeilen: zeilen, tagegeld: tagegeld, kuerzung: kuerzung, uebernachtung: uebernachtung, fahrt: fahrt, fahrtText: fahrtText, hinweise: hinweise,
    summe: Math.round((tagegeld - kuerzung + uebernachtung + fahrt) * 100) / 100 };
}
function glZahlSicher(v) { return v.toLocaleString('de-DE', { maximumFractionDigits: 1 }); }

/* ===== Trennungsgeld ===== */
// t = { modus: 'pendeln'|'verbleib', abwesend, fahrzeit, tage, km, kmAlt, mittel: 'kfz'|'oepnv', oepnv, tage11, tageReise, tageTage, gv, gvKosten, unterkunft, heim, heimKm, heimKarte }
function rkTrennungsgeld(t) {
  var r = { posten: [], hinweise: [] };
  var abw = rkZahl(t.abwesend), fz = rkZahl(t.fahrzeit);
  if (abw || fz) {
    var unzumutbar = abw > RK.tgZumutbarStunden || fz > RK.tgZumutbarFahrStunden;
    r.zumutbar = !unzumutbar;
    r.hinweise.push(unzumutbar ? 'Tägliche Rückkehr ist in der Regel nicht zumutbar (mehr als ' + RK.tgZumutbarStunden + ' Stunden abwesend oder mehr als ' + RK.tgZumutbarFahrStunden + ' Stunden Fahrzeit hin und zurück, § 3 Abs. 1 Satz 2 TGV). Dann gibt es Trennungsgeld beim Verbleib am Dienstort.'
      : 'Tägliche Rückkehr ist in der Regel zumutbar (§ 3 Abs. 1 Satz 2 TGV).');
  }
  if (t.modus === 'pendeln') {
    var tage = Math.round(rkZahl(t.tage)), km = rkZahl(t.km), kmAlt = rkZahl(t.kmAlt);
    var fahrt = 0;
    if (t.mittel === 'oepnv') { fahrt = rkZahl(t.oepnv); r.posten.push(['Fahrkosten öffentliche Verkehrsmittel', fahrt, '§ 6 Abs. 1 Satz 1 TGV']); }
    else {
      var proTag = Math.min(2 * km * RK.kmSatz, RK.kmHoechst);
      fahrt = tage * proTag;
      r.posten.push(['Wegstreckenentschädigung: ' + tage + ' Tage × ' + glZahlSicher(2 * km) + ' km × ' + rkEuro(RK.kmSatz), fahrt, '§ 6 Abs. 1 TGV, § 5 Abs. 1 BRKG']);
    }
    if (kmAlt >= RK.tgEigenanteilAbKm) {
      var abzug = kmAlt * RK.tgEigenanteilKm * tage;
      r.posten.push(['Abzug bisheriger Arbeitsweg: ' + tage + ' Tage × ' + glZahlSicher(kmAlt) + ' km × ' + rkEuro(RK.tgEigenanteilKm), -abzug, '§ 6 Abs. 1 Satz 2 und 3 TGV']);
    }
    var t11 = Math.min(Math.round(rkZahl(t.tage11)), tage || 31);
    if (t11) r.posten.push(['Verpflegungszuschuss: ' + t11 + ' Tage mit mehr als ' + RK.tgVerpflegungStunden + ' Stunden × ' + rkEuro(RK.tgVerpflegung), t11 * RK.tgVerpflegung, '§ 6 Abs. 2 TGV']);
  } else {
    var tr = Math.min(Math.round(rkZahl(t.tageReise)), RK.tgReisegeldTage), tt = Math.round(rkZahl(t.tageTage));
    if (tr) r.posten.push(['Trennungsreisegeld: ' + tr + ' Tage wie Dienstreise (' + rkEuro(RK.tagegeldVoll) + ' Tagegeld + ' + rkEuro(RK.uebernachtungPauschal) + ' Übernachtung)', tr * (RK.tagegeldVoll + RK.uebernachtungPauschal), '§ 3 Abs. 1 Satz 1 TGV, §§ 6, 7 BRKG']);
    if (tt) {
      var satz = t.gv ? Math.min(RK.tgTrennungstagegeld, rkZahl(t.gvKosten)) : RK.tgTrennungstagegeld;
      r.posten.push(['Trennungstagegeld: ' + tt + ' Tage × ' + rkEuro(satz) + (t.gv ? ' (Gemeinschaftsverpflegung: eigene Kosten)' : ''), tt * satz, '§ 3 Abs. 2 TGV, § 8 BRKG']);
    }
    var u = rkZahl(t.unterkunft);
    if (u) r.posten.push(['Trennungsübernachtungsgeld: nachgewiesene Unterkunftskosten', u, '§ 3 Abs. 2 TGV, § 8 BRKG']);
    var h = Math.round(rkZahl(t.heim));
    if (h) {
      var je = t.heimKarte ? rkZahl(t.heimKarte) : Math.min(2 * rkZahl(t.heimKm) * RK.kmSatz, RK.kmHoechst);
      r.posten.push(['Reisebeihilfe: ' + h + (h === 1 ? ' Heimfahrt' : ' Heimfahrten') + ' × ' + rkEuro(je), h * je, '§ 5 TGV; Merkblatt: eine je ' + RK.tgHeimfahrtTage + ' Tage']);
      if (tr + tt && h > Math.ceil((tr + tt) / RK.tgHeimfahrtTage)) r.hinweise.push('Anspruch auf eine Heimfahrt je ' + RK.tgHeimfahrtTage + ' Tage; nicht genutzte können angespart werden (Merkblatt).');
    }
  }
  r.summe = Math.max(0, Math.round(r.posten.reduce(function (a, p) { return a + p[1]; }, 0) * 100) / 100);
  return r;
}

/* ===== Oberfläche ===== */
function rkFeld(id, k) { var el = $(id); if (el && document.activeElement !== el) { if (el.type === 'checkbox') el.checked = !!RKS[k]; else el.value = RKS[k] == null ? '' : RKS[k]; } }
function zeigeReise() {
  $('rk-k-dienstreise').classList.toggle('aktiv', RKS.art === 'dienstreise'); $('rk-k-dienstreise').setAttribute('aria-pressed', RKS.art === 'dienstreise');
  $('rk-k-trennungsgeld').classList.toggle('aktiv', RKS.art === 'trennungsgeld'); $('rk-k-trennungsgeld').setAttribute('aria-pressed', RKS.art === 'trennungsgeld');
  $('rk-dienstreise').hidden = RKS.art !== 'dienstreise'; $('rk-trennungsgeld').hidden = RKS.art !== 'trennungsgeld';
  if (RKS.art === 'dienstreise') rkDienstreiseZeigen(); else rkTrennungsgeldZeigen();
}
function rkDienstreiseZeigen() {
  if (document.activeElement !== $('rk-von')) datumSetzen($('rk-von'), RKS.von || '');
  if (document.activeElement !== $('rk-bis')) datumSetzen($('rk-bis'), RKS.bis || '');
  [['rk-von-zeit', 'vonZeit'], ['rk-bis-zeit', 'bisZeit'], ['rk-fahrt', 'fahrt'], ['rk-karte', 'karte'], ['rk-km', 'km'], ['rk-erheblich', 'erheblich'], ['rk-hoechst', 'hoechst'],
    ['rk-nacht', 'nacht'], ['rk-beleg', 'beleg'], ['rk-lang', 'langerAufenthalt']].forEach(function (x) { rkFeld(x[0], x[1]); });
  if (!RKS.fahrt) $('rk-fahrt').value = 'keine';
  if (!RKS.nacht) $('rk-nacht').value = 'pauschal';
  if (!RKS.hoechst) $('rk-hoechst').value = String(RK.kmHoechst);
  $('rk-karte-wrap').hidden = $('rk-fahrt').value !== 'karte';
  $('rk-kfz-wrap').hidden = $('rk-fahrt').value !== 'kfz';
  $('rk-hoechst-wrap').hidden = $('rk-erheblich').checked;
  $('rk-beleg-wrap').hidden = $('rk-nacht').value !== 'beleg';
  var e = { von: RKS.von, bis: RKS.bis, vonZeit: RKS.vonZeit, bisZeit: RKS.bisZeit, fahrt: $('rk-fahrt').value, karte: RKS.karte, km: RKS.km, erheblich: RKS.erheblich, hoechst: $('rk-hoechst').value,
    nacht: $('rk-nacht').value, beleg: RKS.beleg, mahl: RKS.mahl, langerAufenthalt: RKS.langerAufenthalt };
  var r = rkDienstreise(e), o = $('rk-d-erg');
  $('rk-lang-wrap').hidden = r.fehler || r.tage < RK.langerAufenthaltTag;
  if (r.fehler) { o.innerHTML = '<p class="hint">' + esc(r.fehler) + '</p>'; $('rk-mahl').innerHTML = ''; return; }
  var MAHL = [['f', 'Frühstück'], ['m', 'Mittag'], ['a', 'Abend']];
  $('rk-mahl').innerHTML = '<p class="label" style="margin:0 0 6px">Unentgeltlich gestellte Verpflegung</p>' +
    '<div class="rk-tag rk-kopf" aria-hidden="true"><span></span>' + MAHL.map(function (x) { return '<span>' + x[1] + '</span>'; }).join('') + '</div>' + r.zeilen.map(function (z) {
    var tag = new Date(z.d + 'T12:00').toLocaleDateString('de-DE', { weekday: 'short', day: '2-digit', month: '2-digit' });
    return '<div class="rk-tag"><span>' + esc(tag) + '</span>' +
      MAHL.map(function (x) { return '<label class="rk-mahl"><input type="checkbox" data-rk-mahl="' + z.d + '" data-art="' + x[0] + '"' + (z.mahl.indexOf(x[0]) >= 0 ? ' checked' : '') + ' aria-label="' + x[1] + ' am ' + esc(tag) + ' gestellt"></label>'; }).join('') + '</div>';
  }).join('');
  o.innerHTML = '<div class="dze-karte"><div class="dze-kopf"><span>Erstattung (Schätzung)</span><small>BRKG</small></div><b class="dze-zahl">' + rkEuro(r.summe) + '</b>' +
    '<small>' + r.tage + (r.tage === 1 ? ' Tag' : ' Tage') + (r.naechte ? ', ' + r.naechte + (r.naechte === 1 ? ' Nacht' : ' Nächte') : '') + '</small></div>' +
    rkPosten([['Tagegeld', r.tagegeld, '§ 6 Abs. 1 BRKG, § 9 Abs. 4a EStG'], r.kuerzung ? ['Einbehalt für gestellte Verpflegung', -r.kuerzung, '§ 6 Abs. 2 BRKG'] : null,
      r.uebernachtung ? ['Übernachtung', r.uebernachtung, e.nacht === 'pauschal' ? '§ 7 Abs. 1 BRKG, pauschal ' + rkEuro(RK.uebernachtungPauschal) : '§ 7 Abs. 1 Satz 2 BRKG'] : null,
      r.fahrt ? [r.fahrtText, r.fahrt, ''] : null].filter(Boolean)) +
    r.hinweise.map(function (h) { return '<p class="hint">' + esc(h) + '</p>'; }).join('');
}
function rkPosten(liste) {
  return '<div class="rk-posten">' + liste.map(function (p) { return '<div class="wz-erg"><span>' + esc(p[0]) + (p[2] ? '<small>' + esc(p[2]) + '</small>' : '') + '</span><b>' + rkEuro(p[1]) + '</b></div>'; }).join('') + '</div>';
}
function rkTrennungsgeldZeigen() {
  [['rk-t-modus', 'modus'], ['rk-t-abw', 'abwesend'], ['rk-t-fz', 'fahrzeit'], ['rk-t-tage', 'tage'], ['rk-t-km', 'km_t'], ['rk-t-kmalt', 'kmAlt'], ['rk-t-mittel', 'mittel'], ['rk-t-oepnv', 'oepnv'],
    ['rk-t-tage11', 'tage11'], ['rk-t-reise', 'tageReise'], ['rk-t-tagegeld', 'tageTage'], ['rk-t-gv', 'gv'], ['rk-t-gvk', 'gvKosten'], ['rk-t-unterkunft', 'unterkunft'],
    ['rk-t-heim', 'heim'], ['rk-t-heimkm', 'heimKm'], ['rk-t-heimkarte', 'heimKarte']].forEach(function (x) { rkFeld(x[0], x[1]); });
  if (!RKS.modus) $('rk-t-modus').value = 'pendeln';
  if (!RKS.mittel) $('rk-t-mittel').value = 'kfz';
  var modus = $('rk-t-modus').value;
  $('rk-t-pendeln').hidden = modus !== 'pendeln'; $('rk-t-verbleib').hidden = modus !== 'verbleib';
  $('rk-t-oepnv-wrap').hidden = $('rk-t-mittel').value !== 'oepnv'; $('rk-t-km-wrap').hidden = $('rk-t-mittel').value === 'oepnv';
  $('rk-t-gvk-wrap').hidden = !$('rk-t-gv').checked;
  var r = rkTrennungsgeld({ modus: modus, abwesend: RKS.abwesend, fahrzeit: RKS.fahrzeit, tage: RKS.tage, km: RKS.km_t, kmAlt: RKS.kmAlt, mittel: $('rk-t-mittel').value, oepnv: RKS.oepnv,
    tage11: RKS.tage11, tageReise: RKS.tageReise, tageTage: RKS.tageTage, gv: RKS.gv, gvKosten: RKS.gvKosten, unterkunft: RKS.unterkunft, heim: RKS.heim, heimKm: RKS.heimKm, heimKarte: RKS.heimKarte });
  $('rk-t-erg').innerHTML = (r.posten.length ? '<div class="dze-karte"><div class="dze-kopf"><span>Trennungsgeld im Monat (Schätzung)</span><small>TGV</small></div><b class="dze-zahl">' + rkEuro(r.summe) + '</b><small>Trennungsgeld ist steuerpflichtig (Merkblatt Bw).</small></div>' + rkPosten(r.posten)
    : '<p class="hint">Trag deine Angaben ein, dann siehst du die Schätzung.</p>') + r.hinweise.map(function (h) { return '<p class="hint">' + esc(h) + '</p>'; }).join('');
}
$('view-reise').addEventListener('click', function (ev) {
  var b = ev.target.closest('[data-rk-art]'); if (!b) return;
  RKS.art = b.getAttribute('data-rk-art'); rkSpeichern(); zeigeReise();
});
function rkEingabe(ev) {
  var t = ev.target;
  if (t.hasAttribute('data-rk-mahl')) {
    var d = t.getAttribute('data-rk-mahl'), a = t.getAttribute('data-art'), m = (RKS.mahl[d] || '').replace(a, '');
    RKS.mahl[d] = t.checked ? m + a : m; rkSpeichern(); zeigeReise(); return;
  }
  var k = t.getAttribute('data-rk'); if (!k) return;
  if (t.hasAttribute('data-datum')) { if (ev.type === 'input' && !datumKomplett(t)) return; RKS[k] = datumWert(t, RKS[k]); }
  else RKS[k] = t.type === 'checkbox' ? t.checked : t.value;
  rkSpeichern(); zeigeReise();
}
$('view-reise').addEventListener('input', rkEingabe);
$('view-reise').addEventListener('change', rkEingabe);
if (aktuelleAnsicht === 'reise') zeigeReise();
