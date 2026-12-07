/* MeinKamerad – DTG und Zeit: laufende Uhr in mehreren Zeitzonen (J = Ortszeit, Z = Zulu und frei wählbare),
   Datum-Zeit-Gruppe bilden und lesen. Zonen und Monate in daten.js unter dtg. Teil von index.html. */
'use strict';

var DTG_D = D.dtg, DTG_KEY = 'meinkamerad-dtg';
var DTG = (function () { try { var x = JSON.parse(localStorage.getItem(DTG_KEY) || '{}'); return x && typeof x === 'object' ? x : {}; } catch (e) { return {}; } })();
if (!Array.isArray(DTG.zonen)) DTG.zonen = [];
var DTG_UHR = null;
function dtgSpeichern() { try { localStorage.setItem(DTG_KEY, JSON.stringify(DTG)); } catch (e) { /* nicht speicherbar */ } }
// Zonenbuchstabe der Ortszeit dieses Geräts (nur bei ganzen Stunden), z. B. A im Winter, B im Sommer
function dtgOrtsZone(d) {
  var off = -(d || new Date()).getTimezoneOffset() / 60;
  if (off % 1) return null;
  for (var k in DTG_D.zonen) if (DTG_D.zonen[k] === off) return k;
  return null;
}
// Zeitpunkt (ms, UTC) in Zone darstellen: { tag, stunde, minute, monat, jahr, sekunde }
function dtgTeile(ms, zone) {
  var d = new Date(ms + DTG_D.zonen[zone] * 3600000);
  return { tag: d.getUTCDate(), stunde: d.getUTCHours(), minute: d.getUTCMinutes(), sekunde: d.getUTCSeconds(), monat: d.getUTCMonth(), jahr: d.getUTCFullYear() };
}
function dtgText(ms, zone) {
  var t = dtgTeile(ms, zone);
  return p2(t.tag) + p2(t.stunde) + p2(t.minute) + zone + ' ' + DTG_D.monate[t.monat] + ' ' + p2(t.jahr % 100);
}
function dtgUhrText(ms, zone, sek) { var t = dtgTeile(ms, zone); return p2(t.stunde) + ':' + p2(t.minute) + (sek ? ':' + p2(t.sekunde) : ''); }
function dtgTagText(ms, zone) { var t = dtgTeile(ms, zone); return p2(t.tag) + '.' + p2(t.monat + 1) + '.' + t.jahr; }
// „071955Z DEC 26“ (auch ohne Leerzeichen, deutsche Monatsnamen werden akzeptiert) → ms (UTC) oder null
function dtgLesen(t) {
  var m = String(t || '').toUpperCase().replace(/\s+/g, '').match(/^(\d{2})(\d{2})(\d{2})([A-IK-Z])([A-ZÄ]{3})(\d{2,4})$/);
  if (!m) return null;
  var de = { MRZ: 'MAR', MAI: 'MAY', OKT: 'OCT', DEZ: 'DEC' }, mon = DTG_D.monate.indexOf(de[m[5]] || m[5]);
  var tag = +m[1], st = +m[2], mi = +m[3], j = +m[6] < 100 ? 2000 + +m[6] : +m[6];
  if (mon < 0 || tag < 1 || tag > 31 || st > 23 || mi > 59) return null;
  var ms = Date.UTC(j, mon, tag, st, mi) - DTG_D.zonen[m[4]] * 3600000;
  return dtgTeile(ms, m[4]).tag === tag ? { ms: ms, zone: m[4] } : null;
}
function dtgZonenName(z) { var o = DTG_D.zonen[z]; return z + ' ' + (typeof FK_D !== 'undefined' ? fkWort(z) : '') + ' (UTC' + (o >= 0 ? '+' : '−') + Math.abs(o) + ')'; }
function zeigeDtg() {
  var opt = Object.keys(DTG_D.zonen).map(function (z) { return '<option value="' + z + '">' + esc(dtgZonenName(z)) + '</option>'; }).join('');
  if (!$('dtg-plus').options.length) {
    $('dtg-plus').innerHTML = '<option value="">Zone hinzufügen …</option>' + opt;
    $('dtg-u-zone').innerHTML = '<option value="J">J Ortszeit dieses Geräts</option>' + opt;
    var heute = new Date(); datumSetzen($('dtg-u-datum'), iso(heute)); $('dtg-u-zeit').value = p2(heute.getHours()) + ':' + p2(heute.getMinutes());
  }
  dtgTick(); dtgUmrechnen();
  if (!DTG_UHR) DTG_UHR = setInterval(function () { if (aktuelleAnsicht !== 'dtg') { clearInterval(DTG_UHR); DTG_UHR = null; return; } dtgTick(); }, 1000);
}
function dtgTick() {
  var ms = Date.now(), oz = dtgOrtsZone(), zeilen = [['J', 'Ortszeit' + (oz ? ' (' + oz + ')' : ''), null], ['Z', 'Zulu (UTC)', 'Z']];
  DTG.zonen.forEach(function (z) { if (DTG_D.zonen[z] !== undefined && z !== 'Z') zeilen.push([z, dtgZonenName(z).replace(/^. /, ''), z]); });
  $('dtg-uhren').innerHTML = zeilen.map(function (r) {
    var zone = r[2] || oz, uhr = zone ? dtgUhrText(ms, zone, true) : new Date(ms).toLocaleTimeString('de-DE'), tag = zone ? dtgTagText(ms, zone) : new Date(ms).toLocaleDateString('de-DE');
    return '<div class="dtg-zeile"><b class="dtg-buchst">' + r[0] + '</b><span>' + esc(r[1]) + '<small>' + tag + '</small></span><b class="dtg-uhr">' + uhr + '</b>' +
      (r[2] && r[2] !== 'Z' ? '<button type="button" class="link-knopf" data-dtg-weg="' + r[2] + '" aria-label="Zone ' + r[2] + ' entfernen">×</button>' : '<span></span>') + '</div>';
  }).join('');
  var jetztZ = dtgText(ms, 'Z'), jetztO = oz ? dtgText(ms, oz) : '';
  $('dtg-jetzt').innerHTML = '<span>Jetzt</span><b class="wz-mono">' + jetztZ + '</b>' + (jetztO ? '<b class="wz-mono">' + jetztO + '</b>' : '');
}
function dtgUmrechnen() {
  var o = $('dtg-u-erg'), datum = datumWert($('dtg-u-datum'), ''), zeit = $('dtg-u-zeit').value, zone = $('dtg-u-zone').value;
  if (datum && /^\d{2}:\d{2}$/.test(zeit)) {
    var ms;
    if (zone === 'J') ms = new Date(datum + 'T' + zeit).getTime();
    else ms = Date.UTC(+datum.slice(0, 4), +datum.slice(5, 7) - 1, +datum.slice(8, 10), +zeit.slice(0, 2), +zeit.slice(3, 5)) - DTG_D.zonen[zone] * 3600000;
    var oz = dtgOrtsZone(new Date(ms)), z = zone === 'J' ? (oz || 'Z') : zone;
    o.innerHTML = glZeile('DTG (' + (zone === 'J' ? 'Ortszeit' : 'Zone ' + zone) + ')', zone === 'J' && !oz ? dtgText(ms, 'Z') : dtgText(ms, z)) + glZeile('DTG Zulu', dtgText(ms, 'Z')) +
      glZeile('Ortszeit dieses Geräts', new Date(ms).toLocaleString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }));
  } else o.innerHTML = '<p class="hint">Trag Datum und Uhrzeit ein.</p>';
  var l = $('dtg-l-ein').value.trim(), lo = $('dtg-l-erg');
  if (!l) { lo.innerHTML = '<p class="hint">Beispiel: 071955Z DEC 26</p>'; return; }
  var r = dtgLesen(l);
  if (!r) { lo.innerHTML = '<p class="hint fehler">Das ist keine gültige Datum-Zeit-Gruppe (TTHHMM, Zone, Monat, Jahr).</p>'; return; }
  var ozl = dtgOrtsZone(new Date(r.ms));
  lo.innerHTML = glZeile('Ortszeit dieses Geräts', new Date(r.ms).toLocaleString('de-DE', { weekday: 'short', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }) + (ozl ? ' (' + ozl + ')' : '')) +
    glZeile('Zulu', dtgText(r.ms, 'Z'));
}
$('dtg-plus').addEventListener('change', function () {
  var z = this.value; this.value = '';
  if (z && z !== 'Z' && DTG.zonen.indexOf(z) < 0) { DTG.zonen.push(z); dtgSpeichern(); dtgTick(); }
});
$('dtg-uhren').addEventListener('click', function (ev) {
  var b = ev.target.closest('[data-dtg-weg]'); if (!b) return;
  DTG.zonen = DTG.zonen.filter(function (z) { return z !== b.getAttribute('data-dtg-weg'); }); dtgSpeichern(); dtgTick();
});
$('view-dtg').addEventListener('input', function (ev) { if (ev.target.hasAttribute('data-datum') && !datumKomplett(ev.target)) return; dtgUmrechnen(); });
$('view-dtg').addEventListener('change', function (ev) { if (ev.target.id !== 'dtg-plus') dtgUmrechnen(); });
$('dtg-kopieren').addEventListener('click', function () {
  var t = dtgText(Date.now(), 'Z'), m = $('dtg-meldung');
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(function () { m.textContent = 'Kopiert: ' + t; }, function () { m.textContent = t; });
  else m.textContent = t;
});
if (aktuelleAnsicht === 'dtg') zeigeDtg();
