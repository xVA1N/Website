/* MeinKamerad – Befehlsausgabe: Befehl Schritt für Schritt nach dem Grundmuster (daten.js unter befehl),
   Skizzen und eigene Bilder (z. B. Lagekarte, Sandkasten) als Anlagen, Ausgabe als PowerPoint oder Text.
   Gespeichert im Browser (meinkamerad-befehle). Nur Übungslagen. Teil von index.html. */
'use strict';

var BE_D = D.befehl, BE_KEY = 'meinkamerad-befehle', BE_MAX_BILDER = 8;
var BE = (function () { try { var x = JSON.parse(localStorage.getItem(BE_KEY) || '{}'); return x && Array.isArray(x.liste) ? x : { liste: [] }; } catch (e) { return { liste: [] }; } })();
var BE_SCHRITT = 0;
// Schritte: 0 Kopf, 1–5 Punkte des Befehls, 6 Anlagen, 7 Fertig
var BE_SCHRITTE = [{ titel: 'Kopf' }].concat(BE_D.punkte.map(function (p) { return { titel: p.nr + ' ' + p.titel, punkt: p }; }), [{ titel: 'Anlagen' }, { titel: 'Fertig' }]);
function beSpeichern() { try { localStorage.setItem(BE_KEY, JSON.stringify(BE)); return true; } catch (e) { return false; } }
function beAktiv() { return BE.liste.filter(function (b) { return b.id === BE.aktiv; })[0] || null; }
function beNeu() {
  var b = { id: 'be' + Date.now(), titel: 'Befehl ' + (BE.liste.length + 1), datum: iso(new Date()), zeit: '', karte: '', felder: {}, skizzen: [], bilder: [] };
  BE.liste.unshift(b); BE.aktiv = b.id; BE_SCHRITT = 0; beSpeichern(); return b;
}
function zeigeBefehl() {
  var b = beAktiv();
  $('be-auswahl').innerHTML = BE.liste.length ? BE.liste.map(function (x) { return '<option value="' + x.id + '"' + (x.id === BE.aktiv ? ' selected' : '') + '>' + esc(x.titel) + '</option>'; }).join('') : '<option value="">Noch kein Befehl</option>';
  $('be-loeschen').hidden = !b;
  $('be-assistent').hidden = !b;
  if (!b) return;
  $('be-schritte').innerHTML = BE_SCHRITTE.map(function (s, i) {
    var fertig = s.punkt ? s.punkt.felder.some(function (f, k) { return (b.felder[s.punkt.nr + '.' + k] || '').trim(); }) : i === 6 ? b.skizzen.length + b.bilder.length > 0 : i === 0;
    return '<button type="button" class="be-chip' + (i === BE_SCHRITT ? ' aktiv' : '') + (fertig && i !== BE_SCHRITT ? ' fertig' : '') + '" data-be-schritt="' + i + '"' + (i === BE_SCHRITT ? ' aria-current="step"' : '') + '>' + esc(s.titel) + '</button>';
  }).join('');
  var s = BE_SCHRITTE[BE_SCHRITT], h = '';
  if (BE_SCHRITT === 0) {
    h = '<h2>Kopf</h2><div class="u-felder einspaltig p-felder">' +
      '<div><label class="label" for="be-titel" style="display:block">Titel</label><input type="text" id="be-titel" data-be-kopf="titel" maxlength="60" value="' + esc(b.titel) + '"></div>' +
      '<div class="u-felder p-felder" style="grid-template-columns:1fr 1fr"><div><label class="label" for="be-datum" style="display:block">Datum</label><input type="text" inputmode="numeric" autocomplete="off" data-datum="tag" placeholder="TT.MM.JJJJ" maxlength="10" id="be-datum" data-be-kopf="datum"></div>' +
      '<div><label class="label" for="be-zeit" style="display:block">Uhrzeit</label><input type="time" id="be-zeit" data-be-kopf="zeit" value="' + esc(b.zeit) + '"></div></div>' +
      '<div><label class="label" for="be-karte" style="display:block">Karte / Bezug</label><input type="text" id="be-karte" data-be-kopf="karte" maxlength="80" placeholder="z. B. Übungsplatz, Kartenblatt" value="' + esc(b.karte) + '"></div></div>' +
      '<p class="hint">Nur Übungslagen: keine echten Lagen, keine VS-NfD-Inhalte. Gliederung nach dem ' + esc(BE_D.quelle) + '.</p>';
  } else if (s.punkt) {
    h = '<h2>' + s.punkt.nr + '. ' + esc(s.punkt.titel) + '</h2>' + s.punkt.felder.map(function (f, k) {
      var id = 'be-f-' + s.punkt.nr + '-' + k;
      return '<div class="be-feld"><label class="label" for="' + id + '" style="display:block">' + (s.punkt.felder.length > 1 ? String.fromCharCode(97 + k) + ') ' : '') + esc(f) + '</label>' +
        '<textarea id="' + id + '" rows="4" data-be-feld="' + s.punkt.nr + '.' + k + '" placeholder="Stichworte, eine Zeile je Punkt">' + esc(b.felder[s.punkt.nr + '.' + k] || '') + '</textarea></div>';
    }).join('');
  } else if (BE_SCHRITT === 6) {
    var sk = typeof SK !== 'undefined' ? SK.liste : [];
    h = '<h2>Anlagen</h2><p class="label" style="margin:0 0 6px">Skizzen aus MeinKamerad</p>' +
      (sk.length ? sk.map(function (x) { return '<label class="check"><input type="checkbox" data-be-skizze="' + x.id + '"' + (b.skizzen.indexOf(x.id) >= 0 ? ' checked' : '') + '><span class="t">' + esc(x.name) + '</span></label>'; }).join('') : '<p class="hint">Noch keine Skizzen angelegt.</p>') +
      '<p class="label" style="margin:14px 0 6px">Eigene Bilder</p>' +
      '<p class="hint">Zum Beispiel ein gespeichertes Bild der Lagekarte oder des Sandkastens („Als Bild speichern“). Bis zu ' + BE_MAX_BILDER + ' Bilder.</p>' +
      '<div class="be-bilder">' + b.bilder.map(function (x) { return '<figure><img src="' + x.daten + '" alt=""><figcaption>' + esc(x.name) + '</figcaption><button type="button" class="link-knopf" data-be-bild-weg="' + x.id + '">Entfernen</button></figure>'; }).join('') + '</div>' +
      '<div class="dg-aktionen"><label class="knopf sekundaer" for="be-bild-datei">Bild hinzufügen</label><input type="file" id="be-bild-datei" accept="image/*" multiple hidden></div>';
  } else {
    var anz = beSeitenAnzahl(b);
    h = '<h2>Fertig</h2><div class="be-vorschau">' + esc(beText(b)).replace(/\n/g, '<br>') + '</div>' +
      '<div class="dg-aktionen"><button type="button" class="knopf primaer" id="be-pptx">Als PowerPoint (' + anz + (anz === 1 ? ' Folie' : ' Folien') + ')</button><button type="button" class="knopf sekundaer" id="be-kopieren">Text kopieren</button></div>';
  }
  $('be-inhalt').innerHTML = h;
  if (BE_SCHRITT === 0) datumSetzen($('be-datum'), b.datum);
  $('be-zurueck').hidden = BE_SCHRITT === 0;
  $('be-weiter').hidden = BE_SCHRITT === BE_SCHRITTE.length - 1;
  $('be-weiter').textContent = BE_SCHRITT === BE_SCHRITTE.length - 2 ? 'Fertig' : 'Weiter';
}
function beSeitenAnzahl(b) { return 1 + BE_D.punkte.length + b.skizzen.filter(beSkizzeDa).length + b.bilder.length; }
function beSkizzeDa(id) { return typeof SK !== 'undefined' && SK.liste.some(function (x) { return x.id === id; }); }
function beKopfText(b) { return [b.datum ? datumText(vonIso(b.datum)) + (b.zeit ? ', ' + b.zeit + ' Uhr' : '') : '', b.karte ? 'Karte/Bezug: ' + b.karte : ''].filter(Boolean).join(' · '); }
function beText(b) {
  var t = [b.titel, beKopfText(b), ''];
  BE_D.punkte.forEach(function (p) {
    t.push(p.nr + '. ' + p.titel);
    p.felder.forEach(function (f, k) {
      var w = (b.felder[p.nr + '.' + k] || '').trim();
      if (p.felder.length > 1) t.push('  ' + String.fromCharCode(97 + k) + ') ' + f + ': ' + (w ? '' : 'entfällt'));
      if (w) w.split('\n').forEach(function (z) { if (z.trim()) t.push('    ' + z.trim()); });
      else if (p.felder.length === 1) t.push('    entfällt');
    });
    t.push('');
  });
  var anl = b.skizzen.filter(beSkizzeDa).map(function (id) { return SK.liste.filter(function (x) { return x.id === id; })[0].name; }).concat(b.bilder.map(function (x) { return x.name; }));
  if (anl.length) { t.push('Anlagen'); anl.forEach(function (a, i) { t.push('  ' + (i + 1) + '. ' + a); }); }
  return t.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}
function bePptxSeiten(b) {
  var fuss = 'Erstellt mit MeinKamerad am ' + new Date().toLocaleDateString('de-DE') + ' · Übungslage, keine echten Daten', seiten = [];
  seiten.push({ titel: b.titel, fuss: fuss, zeilen: [{ t: beKopfText(b) || ' ' }, { t: 'Gliederung: ' + BE_D.punkte.map(function (p) { return p.nr + '. ' + p.titel; }).join(' · ') }] });
  BE_D.punkte.forEach(function (p) {
    var z = [];
    p.felder.forEach(function (f, k) {
      var w = (b.felder[p.nr + '.' + k] || '').trim();
      if (p.felder.length > 1) z.push({ t: String.fromCharCode(97 + k) + ') ' + f, fett: true });
      (w ? w.split('\n').filter(function (x) { return x.trim(); }) : ['entfällt']).forEach(function (x) { z.push({ t: x.trim() }); });
    });
    seiten.push({ titel: p.nr + '. ' + p.titel, fuss: fuss, zeilen: z });
  });
  var kette = Promise.resolve(), anlage = 0;
  b.skizzen.filter(beSkizzeDa).forEach(function (id) {
    var s = SK.liste.filter(function (x) { return x.id === id; })[0];
    kette = kette.then(function () { return skBildCanvas(s, 8); }).then(function (c) { var j = canvasAlsJpeg(c, 0.9); anlage++; seiten.push({ jpeg: j.jpeg, w: j.w, h: j.h, titel: 'Anlage ' + anlage + ': ' + s.name, unter: b.titel, fuss: fuss }); });
  });
  b.bilder.forEach(function (x) {
    kette = kette.then(function () { return beBildLaden(x.daten); }).then(function (img) { var j = canvasAlsJpeg(img, 0.88); anlage++; seiten.push({ jpeg: j.jpeg, w: j.w, h: j.h, titel: 'Anlage ' + anlage + ': ' + x.name, unter: b.titel, fuss: fuss }); });
  });
  return kette.then(function () { return seiten; });
}
function beBildLaden(src) { return new Promise(function (ok, fehler) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = fehler; i.src = src; }); }
// Bild verkleinern (längste Seite 1600 px) und als JPEG ablegen, damit der Speicher reicht
function beBildVerkleinern(datei) {
  return new Promise(function (ok, fehler) {
    var r = new FileReader();
    r.onload = function () { beBildLaden(r.result).then(function (img) {
      var f = Math.min(1, 1600 / Math.max(img.width, img.height)), c = document.createElement('canvas');
      c.width = Math.round(img.width * f); c.height = Math.round(img.height * f);
      var k = c.getContext('2d'); k.fillStyle = '#fff'; k.fillRect(0, 0, c.width, c.height); k.drawImage(img, 0, 0, c.width, c.height);
      ok(c.toDataURL('image/jpeg', 0.82));
    }, fehler); };
    r.onerror = fehler; r.readAsDataURL(datei);
  });
}
function beMeldung(t, fehler) { var m = $('be-meldung'); m.className = 'u-meldung' + (fehler ? ' fehler' : ''); m.textContent = t; }

$('be-neu').addEventListener('click', function () { beNeu(); beMeldung(''); zeigeBefehl(); });
$('be-auswahl').addEventListener('change', function () { BE.aktiv = this.value; BE_SCHRITT = 0; beSpeichern(); zeigeBefehl(); });
$('be-loeschen').addEventListener('click', function () {
  var b = beAktiv(); if (!b) return;
  inlineAbfrage(this.parentNode, { text: '„' + b.titel + '“ löschen?', ok: 'Löschen', gefahr: true, fertig: function () {
    BE.liste = BE.liste.filter(function (x) { return x.id !== b.id; }); BE.aktiv = BE.liste[0] ? BE.liste[0].id : null; BE_SCHRITT = 0; beSpeichern(); zeigeBefehl();
  } });
});
$('be-zurueck').addEventListener('click', function () { BE_SCHRITT = Math.max(0, BE_SCHRITT - 1); zeigeBefehl(); $('be-assistent').scrollIntoView({ block: 'start' }); });
$('be-weiter').addEventListener('click', function () { BE_SCHRITT = Math.min(BE_SCHRITTE.length - 1, BE_SCHRITT + 1); zeigeBefehl(); $('be-assistent').scrollIntoView({ block: 'start' }); });
$('be-assistent').addEventListener('click', function (ev) {
  var c = ev.target.closest('[data-be-schritt]'), b = beAktiv();
  if (c) { BE_SCHRITT = +c.getAttribute('data-be-schritt'); zeigeBefehl(); return; }
  var w = ev.target.closest('[data-be-bild-weg]');
  if (w && b) { var id = w.getAttribute('data-be-bild-weg'); b.bilder = b.bilder.filter(function (x) { return x.id !== id; }); beSpeichern(); zeigeBefehl(); return; }
  if (ev.target.id === 'be-pptx' && b) {
    beMeldung('PowerPoint wird erstellt …');
    bePptxSeiten(b).then(function (seiten) {
      msLaden(pptxBauen(seiten, b.titel), 'befehl-' + (b.titel.toLowerCase().replace(/[äöüß]/g, function (x) { return { 'ä': 'ae', 'ö': 'oe', 'ü': 'ue', 'ß': 'ss' }[x]; }).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'uebung') + '.pptx');
      beMeldung('PowerPoint mit ' + seiten.length + ' Folien gespeichert.');
    }, function () { beMeldung('Die PowerPoint-Datei konnte nicht erstellt werden.', true); });
  }
  if (ev.target.id === 'be-kopieren' && b) {
    var text = beText(b), fertig = function () { beMeldung('Text kopiert.'); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(fertig, function () { beMeldung('Kopieren wurde vom Browser verhindert.', true); });
  }
});
function beEingabe(ev) {
  var t = ev.target, b = beAktiv(); if (!b) return;
  if (t.hasAttribute('data-be-feld')) { b.felder[t.getAttribute('data-be-feld')] = t.value.slice(0, 4000); }
  else if (t.hasAttribute('data-be-kopf')) {
    var k = t.getAttribute('data-be-kopf');
    if (k === 'datum') { if (ev.type === 'input' && !datumKomplett(t)) return; b.datum = datumWert(t, b.datum); }
    else b[k] = t.value.slice(0, k === 'titel' ? 60 : 80);
    if (k === 'titel') { var o = $('be-auswahl').querySelector('option[value="' + b.id + '"]'); if (o) o.textContent = b.titel; }
  } else if (t.hasAttribute('data-be-skizze')) {
    var id = t.getAttribute('data-be-skizze');
    b.skizzen = b.skizzen.filter(function (x) { return x !== id; }); if (t.checked) b.skizzen.push(id);
  } else return;
  if (!beSpeichern()) beMeldung('Speicher voll: Die letzte Änderung wurde nicht gespeichert.', true);
}
$('be-assistent').addEventListener('input', beEingabe);
$('be-assistent').addEventListener('change', function (ev) {
  if (ev.target.id === 'be-bild-datei') {
    var b = beAktiv(), dateien = [].slice.call(ev.target.files || []).slice(0, BE_MAX_BILDER - b.bilder.length);
    if (!dateien.length) { beMeldung('Es sind schon ' + BE_MAX_BILDER + ' Bilder angehängt.', true); return; }
    beMeldung('Bilder werden verkleinert …');
    var kette = Promise.resolve();
    dateien.forEach(function (d) { kette = kette.then(function () { return beBildVerkleinern(d); }).then(function (u) { b.bilder.push({ id: 'bi' + Date.now() + Math.random().toString(36).slice(2, 6), name: d.name.replace(/\.[^.]+$/, '').slice(0, 40) || 'Bild', daten: u }); }); });
    kette.then(function () {
      if (!beSpeichern()) { b.bilder = b.bilder.slice(0, b.bilder.length - dateien.length); beSpeichern(); beMeldung('Speicher voll: Die Bilder passen nicht mehr hinein.', true); }
      else beMeldung(dateien.length + (dateien.length === 1 ? ' Bild' : ' Bilder') + ' angehängt.');
      zeigeBefehl();
    }, function () { beMeldung('Ein Bild konnte nicht gelesen werden.', true); });
    return;
  }
  beEingabe(ev);
  if (ev.target.hasAttribute('data-be-skizze')) zeigeBefehl();
});
if (!BE.aktiv && BE.liste[0]) BE.aktiv = BE.liste[0].id;
if (aktuelleAnsicht === 'befehl') zeigeBefehl();
