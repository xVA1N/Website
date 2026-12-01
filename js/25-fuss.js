/* MeinKamerad – Fußbereich: Kontakt und Feedback, Impressum, Datenschutz.
   Angaben zum Betreiber stehen in daten.js unter betreiber. Teil von index.html, Reihenfolge der Skripte beachten. */
'use strict';
if (!window.MK_DATEN) throw new Error('daten.js fehlt');

var BETR = D.betreiber || {};
function betrText(k) { return String(BETR[k] || '').trim(); }
function betrVollstaendig() { return !!(betrText('name') && betrText('anschrift') && betrText('email')); }
function betrAnschriftHtml() { return esc(betrText('anschrift')).replace(/\n/g, '<br>'); }
var BETR_FEHLT = '<p class="fb-fehlt">Die Angaben zum Anbieter werden gerade ergänzt.</p>';

/* ===== Impressum und Datenschutz ===== */
function zeigeImpressum() {
  var t = betrText('telefon');
  $('impressum-anbieter').innerHTML = '<h2>Angaben gemäß § 5 DDG</h2>' +
    (betrVollstaendig()
      ? '<p>' + esc(betrText('name')) + '<br>' + betrAnschriftHtml() + '</p>' +
        '<h2>Kontakt</h2><p>E-Mail: <a href="mailto:' + esc(betrText('email')) + '">' + esc(betrText('email')) + '</a>' + (t ? '<br>Telefon: ' + esc(t) : '') + '</p>' +
        '<h2>Verantwortlich für den Inhalt nach § 18 Abs. 2 MStV</h2><p>' + esc(betrText('name')) + '<br>' + betrAnschriftHtml() + '</p>'
      : BETR_FEHLT) +
    '<p><a href="#feedback">Feedback und Kontakt</a> · <a href="#datenschutz">Datenschutz</a></p>';
}
function zeigeDatenschutz() {
  $('ds-verantwortlich').innerHTML = betrVollstaendig()
    ? '<p>' + esc(betrText('name')) + '<br>' + betrAnschriftHtml() + '<br>E-Mail: <a href="mailto:' + esc(betrText('email')) + '">' + esc(betrText('email')) + '</a></p>'
    : BETR_FEHLT;
}

/* ===== Kontakt und Feedback ===== */
var FB_KEY = 'meinkamerad-feedback';
var FB_ARTEN = {
  fehler: ['Fehler', 'Was ist passiert, und was hättest du erwartet? Zum Beispiel: Im Rechner stimmt das Netto für Steuerklasse III nicht, laut Abrechnung sind es …'],
  idee: ['Idee', 'Was fehlt dir? Wofür würdest du es im Dienst nutzen?'],
  lob: ['Lob', 'Was gefällt dir, was nutzt du am meisten?'],
  frage: ['Frage', 'Deine Frage zu MeinKamerad']
};
var FB = (function () { try { return JSON.parse(localStorage.getItem(FB_KEY) || '{}') || {}; } catch (e) { return {}; } })();
function fbSpeichern() { try { localStorage.setItem(FB_KEY, JSON.stringify(FB)); } catch (e) { /* nicht speicherbar */ } }
var fbVersion = '';
function fbVersionLaden() {
  if (fbVersion || !window.fetch) return;
  fetch('sw.js').then(function (r) { return r.text(); }).then(function (t) {
    var m = t.match(/meinkamerad-v(\d+)/); if (m) { fbVersion = 'v' + m[1]; fbTechnikZeigen(); }
  }).catch(function () { /* ohne Version weiter */ });
}
// Nur grobe Angaben, damit ein Fehler nachgestellt werden kann
function fbTechnik() {
  var ua = navigator.userAgent, geraet = /iPhone/.test(ua) ? 'iPhone' : /iPad|Macintosh.*Mobile/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1) ? 'iPad' : /Android/.test(ua) ? 'Android' : /Windows/.test(ua) ? 'Windows' : /Mac OS X/.test(ua) ? 'Mac' : /Linux/.test(ua) ? 'Linux' : 'unbekannt';
  var ios = ua.match(/OS (\d+)_(\d+)/), andr = ua.match(/Android (\d+)/);
  var browser = /EdgA?\//.test(ua) ? 'Edge' : /Firefox\/|FxiOS/.test(ua) ? 'Firefox' : /CriOS|Chrome\//.test(ua) ? 'Chrome' : /Safari\//.test(ua) ? 'Safari' : 'anderer';
  var app = window.matchMedia && window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  return 'MeinKamerad ' + (fbVersion || '') + ' · ' + geraet + (ios ? ' ' + ios[1] + '.' + ios[2] : andr ? ' ' + andr[1] : '') + ' · ' + browser +
    ' · ' + (app ? 'als App' : 'im Browser') + ' · Bildschirm ' + window.innerWidth + '×' + window.innerHeight +
    (document.documentElement.getAttribute('data-theme') === 'dark' || (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) ? ' · dunkel' : '');
}
function fbTechnikZeigen() { var el = $('fb-technik-text'); if (el) el.textContent = fbTechnik(); }
function fbArt() { var r = document.querySelector('input[name="fb-art"]:checked'); return r ? r.value : 'fehler'; }
function fbSeiteName() { var v = $('fb-seite').value; return v === 'allgemein' ? 'Allgemein' : VIEWS[v] === 'Mehr' ? 'Erklärungen' : VIEWS[v] || v; }
function fbBetreff() { return 'MeinKamerad – ' + FB_ARTEN[fbArt()][0] + ': ' + fbSeiteName(); }
function fbNachricht() {
  return $('fb-text').value.trim() + ($('fb-technik').checked ? '\n\n---\n' + fbTechnik() : '');
}
function fbMailto() { return 'mailto:' + encodeURIComponent(betrText('email')).replace('%40', '@') + '?subject=' + encodeURIComponent(fbBetreff()) + '&body=' + encodeURIComponent(fbNachricht().replace(/\n/g, '\r\n')); }
function fbMeldung(t, fehler) { $('fb-meldung').className = 'u-meldung' + (fehler ? ' fehler' : ''); $('fb-meldung').textContent = t; }
function fbFormZeigen() {
  var art = fbArt();
  $('fb-text').placeholder = FB_ARTEN[art][1];
  $('fb-zaehler').textContent = $('fb-text').value.length + ' / 1500';
  $('fb-senden').disabled = !betrText('email');
}
// Wähle die Seite, von der man gekommen ist
var fbVon = 'allgemein';
function zeigeFeedback() {
  var opts = [['allgemein', 'Allgemein']];
  ['start', 'rechner', 'dienstgrade', 'zulagen', 'vergleich', 'duz', 'urlaub', 'profil', 'symbole', 'lage', 'skizze', 'sandkasten', 'lernen', 'checklisten', 'lexikon', 'befoerderung', 'assessment', 'mehr'].forEach(function (v) {
    opts.push([v, v === 'start' ? 'Startseite' : v === 'mehr' ? 'Erklärungen' : VIEWS[v]]);
  });
  $('fb-seite').innerHTML = opts.map(function (o) { return '<option value="' + o[0] + '">' + esc(o[1]) + '</option>'; }).join('');
  $('fb-seite').value = opts.some(function (o) { return o[0] === fbVon; }) ? fbVon : 'allgemein';
  if (FB.art && FB_ARTEN[FB.art]) document.querySelector('input[name="fb-art"][value="' + FB.art + '"]').checked = true;
  if (typeof FB.text === 'string' && !$('fb-text').value) $('fb-text').value = FB.text;
  $('kontakt-box').innerHTML = betrText('email')
    ? '<p>E-Mail: <a href="mailto:' + esc(betrText('email')) + '">' + esc(betrText('email')) + '</a></p>'
    : '<p class="fb-fehlt">Die Kontaktadresse wird gerade ergänzt. Bis dahin kannst du deine Nachricht mit „Text kopieren“ sichern.</p>';
  fbVersionLaden(); fbTechnikZeigen(); fbFormZeigen(); fbMeldung('');
}
document.addEventListener('click', function (e) {
  var a = e.target.closest && e.target.closest('a[href="#feedback"]');
  if (a && typeof aktuelleAnsicht === 'string' && aktuelleAnsicht !== 'feedback') fbVon = ['impressum', 'datenschutz'].indexOf(aktuelleAnsicht) >= 0 ? 'allgemein' : aktuelleAnsicht;
}, true);
$('view-feedback').addEventListener('change', function (e) {
  if (e.target.name === 'fb-art') { FB.art = fbArt(); fbSpeichern(); fbFormZeigen(); }
});
$('fb-text').addEventListener('input', function () { FB.text = this.value; fbSpeichern(); fbFormZeigen(); });
$('fb-senden').addEventListener('click', function () {
  if (!$('fb-text').value.trim()) { fbMeldung('Bitte schreib erst eine Nachricht.', true); $('fb-text').focus(); return; }
  if (!betrText('email')) { fbMeldung('Die Kontaktadresse fehlt noch. Bitte nutze „Text kopieren“.', true); return; }
  location.href = fbMailto();
  fbMeldung('Danke! Dein Mail-Programm sollte sich jetzt öffnen. Wenn die Mail raus ist, kannst du das Feld leeren.');
  if (!$('fb-leeren')) $('fb-meldung').insertAdjacentHTML('afterend', '<div class="dg-aktionen" id="fb-leeren-wrap"><button type="button" class="knopf sekundaer" id="fb-leeren">Feld leeren</button></div>');
});
$('view-feedback').addEventListener('click', function (e) {
  if (e.target.id !== 'fb-leeren') return;
  $('fb-text').value = ''; FB.text = ''; fbSpeichern(); fbFormZeigen(); fbMeldung('');
  var w = $('fb-leeren-wrap'); if (w) w.remove();
});
$('fb-kopieren').addEventListener('click', function () {
  if (!$('fb-text').value.trim()) { fbMeldung('Bitte schreib erst eine Nachricht.', true); $('fb-text').focus(); return; }
  var text = fbBetreff() + '\n\n' + fbNachricht();
  var ok = function () { fbMeldung('Text kopiert. Du kannst ihn jetzt in eine Nachricht oder Mail einfügen.'); };
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(ok, function () { fbAltKopieren(text, ok); });
  else fbAltKopieren(text, ok);
});
function fbAltKopieren(text, ok) {
  var t = document.createElement('textarea'); t.value = text; t.setAttribute('readonly', ''); t.style.position = 'fixed'; t.style.opacity = '0';
  document.body.appendChild(t); t.select();
  try { document.execCommand('copy'); ok(); } catch (e) { fbMeldung('Kopieren ging nicht. Bitte den Text im Feld markieren und kopieren.', true); }
  t.remove();
}

if (aktuelleAnsicht === 'feedback') zeigeFeedback();
if (aktuelleAnsicht === 'impressum') zeigeImpressum();
if (aktuelleAnsicht === 'datenschutz') zeigeDatenschutz();
