/* MeinKamerad – Taschenkarten: eigene Karten mit Titel und Stichpunkten anlegen und zum Ausschneiden drucken
   (8 Karten im Format A7 auf einer A4-Seite, über den Druckdialog auch als PDF). Gespeichert im Browser
   (meinkamerad-taschenkarten). Nur eigene Inhalte, keine VS-NfD-Inhalte. Teil von index.html. */
'use strict';

var TK_KEY = 'meinkamerad-taschenkarten', TK_MAX = 60;
var TK = (function () { try { var x = JSON.parse(localStorage.getItem(TK_KEY) || '{}'); return x && Array.isArray(x.liste) ? x : { liste: [] }; } catch (e) { return { liste: [] }; } })();
var TK_OFFEN = null;
function tkSpeichern() { try { localStorage.setItem(TK_KEY, JSON.stringify(TK)); return true; } catch (e) { return false; } }
function tkMeldung(t, f) { var m = $('tk-meldung'); m.className = 'u-meldung' + (f ? ' fehler' : ''); m.textContent = t; }
function zeigeTaschenkarten() {
  var l = TK.liste;
  $('tk-leer').hidden = !!l.length;
  $('tk-druck-knopf').textContent = 'Drucken (' + l.filter(function (k) { return k.druck !== false; }).length + ' Karten)';
  $('tk-liste').innerHTML = l.map(function (k, i) {
    var offen = k.id === TK_OFFEN;
    return '<div class="tk-eintrag' + (offen ? ' offen' : '') + '">' +
      '<div class="tk-zeile"><label class="tk-druck" title="Drucken"><input type="checkbox" data-tk-druck="' + k.id + '"' + (k.druck !== false ? ' checked' : '') + ' aria-label="' + esc(k.titel || 'Karte') + ' drucken"></label>' +
      '<button type="button" class="tk-titel" data-tk-auf="' + k.id + '" aria-expanded="' + offen + '"><b>' + esc(k.titel || 'Ohne Titel') + '</b><small>' + esc((k.text || '').split('\n')[0].slice(0, 60)) + '</small></button></div>' +
      (offen ? '<div class="tk-editor"><label class="label" for="tk-t-' + k.id + '" style="display:block">Titel</label><input type="text" id="tk-t-' + k.id + '" data-tk-feld="titel" data-tk-id="' + k.id + '" maxlength="40" value="' + esc(k.titel) + '">' +
        '<label class="label" for="tk-x-' + k.id + '" style="display:block;margin-top:8px">Inhalt (eine Zeile je Punkt)</label><textarea id="tk-x-' + k.id + '" rows="8" data-tk-feld="text" data-tk-id="' + k.id + '" maxlength="900">' + esc(k.text) + '</textarea>' +
        '<p class="hint" id="tk-platz-' + k.id + '"></p>' +
        '<div class="dg-aktionen">' + (i > 0 ? '<button type="button" class="knopf sekundaer" data-tk-hoch="' + k.id + '">Nach oben</button>' : '') + '<button type="button" class="knopf sekundaer" data-tk-weg="' + k.id + '">Löschen</button></div></div>' : '') + '</div>';
  }).join('');
  if (TK_OFFEN) tkPlatz(TK_OFFEN);
}
// Grober Hinweis, ob der Text auf eine A7-Karte passt (etwa 16 Zeilen à 40 Zeichen)
function tkPlatz(id) {
  var k = TK.liste.filter(function (x) { return x.id === id; })[0], el = $('tk-platz-' + id); if (!k || !el) return;
  var zeilen = (k.text || '').split('\n').reduce(function (a, z) { return a + Math.max(1, Math.ceil(z.length / 40)); }, 0);
  el.textContent = zeilen > 16 ? 'Etwas zu lang für eine Karte (' + zeilen + ' von etwa 16 Zeilen). Beim Drucken wird die Schrift kleiner.' : zeilen + ' von etwa 16 Zeilen.';
}
function tkDrucken() {
  var karten = TK.liste.filter(function (k) { return k.druck !== false; });
  if (!karten.length) { tkMeldung('Wähle mindestens eine Karte zum Drucken.', true); return; }
  var alt = $('tk-druck'); if (alt) alt.remove();
  var d = document.createElement('div'); d.id = 'tk-druck';
  for (var i = 0; i < karten.length; i += 8) {
    d.innerHTML += '<div class="tk-blatt">' + karten.slice(i, i + 8).map(function (k) {
      var zeilen = (k.text || '').split('\n').reduce(function (a, z) { return a + Math.max(1, Math.ceil(z.length / 40)); }, 0);
      return '<div class="tk-karte' + (zeilen > 16 ? ' klein' : '') + '"><h3>' + esc(k.titel || '') + '</h3><div>' + esc(k.text || '').replace(/\n/g, '<br>') + '</div><small>MeinKamerad · Übung</small></div>';
    }).join('') + '</div>';
  }
  document.body.appendChild(d);
  document.documentElement.classList.add('druck-tk');
  var ende = function () { document.documentElement.classList.remove('druck-tk'); window.removeEventListener('afterprint', ende); };
  window.addEventListener('afterprint', ende);
  setTimeout(function () { try { window.print(); } catch (e) { tkMeldung('Drucken ist hier nicht möglich.', true); } setTimeout(ende, 1500); }, 50);
}
$('tk-neu').addEventListener('click', function () {
  if (TK.liste.length >= TK_MAX) { tkMeldung('Höchstens ' + TK_MAX + ' Karten.', true); return; }
  var k = { id: 'tk' + Date.now(), titel: '', text: '', druck: true };
  TK.liste.push(k); TK_OFFEN = k.id; tkSpeichern(); zeigeTaschenkarten();
  var f = $('tk-t-' + k.id); if (f) f.focus();
});
$('tk-druck-knopf').addEventListener('click', tkDrucken);
$('tk-liste').addEventListener('click', function (ev) {
  var a = ev.target.closest('[data-tk-auf]'), w = ev.target.closest('[data-tk-weg]'), h = ev.target.closest('[data-tk-hoch]');
  if (a) { var id = a.getAttribute('data-tk-auf'); TK_OFFEN = TK_OFFEN === id ? null : id; zeigeTaschenkarten(); }
  else if (w) { var wid = w.getAttribute('data-tk-weg'); inlineAbfrage(w.parentNode, { text: 'Karte löschen?', ok: 'Löschen', gefahr: true, fertig: function () { TK.liste = TK.liste.filter(function (x) { return x.id !== wid; }); TK_OFFEN = null; tkSpeichern(); zeigeTaschenkarten(); } }); }
  else if (h) { var i = TK.liste.findIndex(function (x) { return x.id === h.getAttribute('data-tk-hoch'); }); if (i > 0) { var x = TK.liste.splice(i, 1)[0]; TK.liste.splice(i - 1, 0, x); tkSpeichern(); zeigeTaschenkarten(); } }
});
$('tk-liste').addEventListener('input', function (ev) {
  var t = ev.target, k = TK.liste.filter(function (x) { return x.id === t.getAttribute('data-tk-id'); })[0]; if (!k) return;
  k[t.getAttribute('data-tk-feld')] = t.value;
  if (!tkSpeichern()) tkMeldung('Speicher voll.', true);
  var z = t.closest('.tk-eintrag').querySelector('.tk-titel');
  z.querySelector('b').textContent = k.titel || 'Ohne Titel'; z.querySelector('small').textContent = (k.text || '').split('\n')[0].slice(0, 60);
  tkPlatz(k.id);
});
$('tk-liste').addEventListener('change', function (ev) {
  var t = ev.target; if (!t.hasAttribute('data-tk-druck')) return;
  var k = TK.liste.filter(function (x) { return x.id === t.getAttribute('data-tk-druck'); })[0]; if (k) { k.druck = t.checked; tkSpeichern(); zeigeTaschenkarten(); }
});
if (aktuelleAnsicht === 'taschenkarten') zeigeTaschenkarten();
