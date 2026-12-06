/* MeinKamerad – Weitergeben: Teilen-Link (auf Wunsch mit Passwort), Einbetten in Websites, PowerPoint, Datei.
   Die Lage steckt komplett im Link hinter dem # (wird nicht an den Server geschickt). Mit Passwort ist sie
   verschlüsselt (AES-GCM, Schlüssel aus dem Passwort per PBKDF2). Wer den Link öffnet, bekommt eine Kopie.
   Teil von index.html, Reihenfolge der Skripte beachten. */
'use strict';

var TEILEN_BASIS = location.origin + location.pathname;
var TL_VERSION = 1, TL_KOMPRIMIERT = 0x10, TL_VERSCHLUESSELT = 0x80, TL_RUNDEN = 200000;
var TL_LANG = 8000;   // ab dieser Länge schneiden manche Messenger und Programme den Link ab

/* ----- Verpacken und Auspacken ----- */
function tlB64(u) { var s = ''; for (var i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
function tlAusB64(t) { var s = atob(t.replace(/-/g, '+').replace(/_/g, '/')), u = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; }
function tlStrom(u, strom) { return new Response(new Blob([u]).stream().pipeThrough(strom)).arrayBuffer().then(function (b) { return new Uint8Array(b); }); }
function tlSchluessel(pw, salz) {
  return crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveKey']).then(function (k) {
    return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: salz, iterations: TL_RUNDEN, hash: 'SHA-256' }, k, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  });
}
function tlVerbinden(teile) { var n = teile.reduce(function (a, t) { return a + t.length; }, 0), u = new Uint8Array(n), p = 0; teile.forEach(function (t) { u.set(t, p); p += t.length; }); return u; }
// obj → Text für den Link. passwort leer = ohne Verschlüsselung
function teilenVerpacken(obj, passwort) {
  var roh = new TextEncoder().encode(JSON.stringify(obj)), flag = TL_VERSION;
  var gepackt = window.CompressionStream ? tlStrom(roh, new CompressionStream('deflate-raw')).then(function (u) { flag |= TL_KOMPRIMIERT; return u; }) : Promise.resolve(roh);
  return gepackt.then(function (u) {
    if (!passwort) return tlB64(tlVerbinden([new Uint8Array([flag]), u]));
    var salz = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
    return tlSchluessel(passwort, salz).then(function (k) { return crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, k, u); }).then(function (c) {
      return tlB64(tlVerbinden([new Uint8Array([flag | TL_VERSCHLUESSELT]), salz, iv, new Uint8Array(c)]));
    });
  });
}
function teilenBrauchtPasswort(token) { try { return !!(tlAusB64(token.slice(0, 4))[0] & TL_VERSCHLUESSELT); } catch (e) { return false; } }
// Text aus dem Link → obj. Fehler: 'passwort', 'browser', 'kaputt'
function teilenAuspacken(token, passwort) {
  var u;
  try { u = tlAusB64(token); } catch (e) { return Promise.reject(new Error('kaputt')); }
  if (!u.length || (u[0] & 0x0F) !== TL_VERSION) return Promise.reject(new Error('kaputt'));
  var flag = u[0], rest = u.subarray(1), schritt;
  if (flag & TL_VERSCHLUESSELT) {
    if (!passwort) return Promise.reject(new Error('passwort'));
    schritt = tlSchluessel(passwort, rest.subarray(0, 16)).then(function (k) { return crypto.subtle.decrypt({ name: 'AES-GCM', iv: rest.subarray(16, 28) }, k, rest.subarray(28)); })
      .then(function (b) { return new Uint8Array(b); }, function () { throw new Error('passwort'); });
  } else schritt = Promise.resolve(rest);
  return schritt.then(function (d) {
    if (!(flag & TL_KOMPRIMIERT)) return d;
    if (!window.DecompressionStream) throw new Error('browser');
    return tlStrom(d, new DecompressionStream('deflate-raw')).catch(function () { throw new Error('kaputt'); });
  }).then(function (d) {
    var obj = JSON.parse(new TextDecoder().decode(d));
    if (!obj || obj.mk !== 1 || !TEILEN_TYPEN[obj.typ] || !obj.daten) throw new Error('kaputt');
    return obj;
  }, function (e) { throw e.message === 'passwort' || e.message === 'browser' ? e : new Error('kaputt'); });
}

/* ----- Arten: wie eine geteilte Lage übernommen und geöffnet wird ----- */
var TEILEN_TYPEN = {
  lagekarte: { name: 'Lagekarte', ansicht: 'lage', titel: function (d) { return d.karte && d.karte.name; },
    oeffnen: function (d) {
      if (MK_EINGEBETTET) LAGE_ALLE.karten = [];
      var k = lageDatenUebernehmen({ app: 'MeinKamerad', typ: 'lagekarte', karte: d.karte, bild: d.bild });
      history.replaceState(null, '', '#lage'); show('lage'); lageVollAuf();
      return k.name;
    } },
  skizze: { name: 'Skizze', ansicht: 'skizze', titel: function (d) { return d.name; },
    oeffnen: function (d) {
      if (MK_EINGEBETTET) SK.liste = [];
      var s = skUebernehmen(d);
      history.replaceState(null, '', '#skizze'); show('skizze'); skOeffnen(s.id);
      return s.name;
    } },
  sandkasten: { name: 'Geländesandkasten', ansicht: 'sandkasten', titel: function (d) { return d.name; },
    oeffnen: function (d) {
      if (MK_EINGEBETTET) SBX.liste = [];
      var s = sbxUebernehmen(d);
      history.replaceState(null, '', '#sandkasten'); show('sandkasten'); sbxOeffnen(s.id);
      return s.name;
    } }
};

/* ----- Fenster „Weitergeben“ ----- */
// o: { typ, name, daten: () => obj, datei: () => void | null, pptx: () => Promise<{ seiten, dateiname }> | null, pptxHinweis }
var TL_AKT = null;
function tlDialogBauen() {
  if ($('tl-dialog')) return;
  var d = document.createElement('dialog');
  d.id = 'tl-dialog'; d.className = 'tl-dialog'; d.setAttribute('aria-labelledby', 'tl-titel');
  d.innerHTML = '<div class="tl-kopf"><b id="tl-titel"></b><button type="button" class="sk-v-x" id="tl-zu" aria-label="Schließen">✕</button></div>' +
    '<section class="tl-abschnitt"><h3>Link</h3><p class="hint">Wer den Link öffnet, bekommt eine eigene Kopie und kann sie bearbeiten. Seine Änderungen schickt er dir über „Weitergeben“ als neuen Link zurück. Gleichzeitig an derselben Lage arbeiten geht ohne Server nicht.</p>' +
    '<label class="check"><input type="checkbox" id="tl-pw-an"><span class="t">Mit Passwort schützen</span></label>' +
    '<div id="tl-pw-wrap" hidden style="margin-top:8px"><label class="label" for="tl-pw" style="display:block">Passwort (mindestens 6 Zeichen)</label><input type="text" id="tl-pw" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="64"><p class="hint" style="margin-top:4px">Ohne Passwort lässt sich der Link nicht öffnen. Schick das Passwort auf einem anderen Weg als den Link. Vergessene Passwörter kann niemand wiederherstellen.</p></div>' +
    '<div class="dg-aktionen"><button type="button" class="knopf primaer" id="tl-link">Link erstellen</button><button type="button" class="knopf sekundaer" id="tl-einbetten">Code zum Einbetten</button></div>' +
    '<div id="tl-erg" hidden><label class="label" for="tl-text" id="tl-text-label" style="display:block"></label><textarea id="tl-text" class="tl-text" rows="3" readonly></textarea>' +
    '<div class="dg-aktionen"><button type="button" class="knopf sekundaer" id="tl-kopieren">Kopieren</button><button type="button" class="knopf sekundaer" id="tl-teilen-knopf" hidden>Teilen …</button></div><p class="hint" id="tl-info"></p></div></section>' +
    '<section class="tl-abschnitt" id="tl-pptx-teil"><h3>PowerPoint</h3><p class="hint" id="tl-pptx-text"></p><div class="dg-aktionen"><button type="button" class="knopf sekundaer" id="tl-pptx">Als PowerPoint speichern</button></div></section>' +
    '<section class="tl-abschnitt" id="tl-datei-teil"><h3>Datei</h3><p class="hint">Die Datei lässt sich in MeinKamerad mit „Datei öffnen“ bzw. „Datei einlesen“ wieder übernehmen.</p><div class="dg-aktionen"><button type="button" class="knopf sekundaer" id="tl-datei">Als Datei speichern</button></div></section>' +
    '<p class="u-meldung" id="tl-meldung" aria-live="polite"></p>' +
    '<p class="hint">Nur Übungslagen weitergeben: keine echten Lagen, keine VS-NfD-Inhalte.</p>';
  document.body.appendChild(d);
  $('tl-zu').addEventListener('click', function () { d.close(); });
  d.addEventListener('click', function (ev) { if (ev.target === d) d.close(); });
  $('tl-pw-an').addEventListener('change', function () { $('tl-pw-wrap').hidden = !this.checked; $('tl-erg').hidden = true; if (this.checked) $('tl-pw').focus(); });
  $('tl-pw').addEventListener('input', function () { $('tl-erg').hidden = true; });
  $('tl-link').addEventListener('click', function () { tlErzeugen(false); });
  $('tl-einbetten').addEventListener('click', function () { tlErzeugen(true); });
  $('tl-kopieren').addEventListener('click', function () {
    var t = $('tl-text');
    var fertig = function () { tlMeldung('Kopiert.'); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t.value).then(fertig, function () { t.select(); document.execCommand('copy'); fertig(); });
    else { t.select(); document.execCommand('copy'); fertig(); }
  });
  $('tl-teilen-knopf').addEventListener('click', function () {
    navigator.share({ title: TL_AKT.name + ' – MeinKamerad', url: $('tl-text').value }).catch(function () { /* abgebrochen */ });
  });
  $('tl-pptx').addEventListener('click', function () {
    if (!TL_AKT || !TL_AKT.pptx) return;
    tlMeldung('PowerPoint wird erstellt …');
    Promise.resolve().then(TL_AKT.pptx).then(function (r) {
      msLaden(pptxBauen(r.seiten, TL_AKT.name), r.dateiname + '.pptx');
      tlMeldung('PowerPoint mit ' + r.seiten.length + (r.seiten.length === 1 ? ' Folie' : ' Folien') + ' gespeichert.' + (r.hinweis ? ' ' + r.hinweis : ''));
    }).catch(function (e) { tlMeldung(e && e.nutzer ? e.message : 'Die PowerPoint-Datei konnte nicht erstellt werden.', true); });
  });
  $('tl-datei').addEventListener('click', function () { if (TL_AKT && TL_AKT.datei) { TL_AKT.datei(); tlMeldung('Datei gespeichert.'); } });
}
function tlMeldung(t, fehler) { var m = $('tl-meldung'); m.className = 'u-meldung' + (fehler ? ' fehler' : ''); m.textContent = t; }
function weitergeben(o) {
  tlDialogBauen();
  TL_AKT = o;
  $('tl-titel').textContent = '„' + o.name + '“ weitergeben';
  $('tl-erg').hidden = true; tlMeldung('');
  $('tl-pptx-teil').hidden = false;
  $('tl-pptx').hidden = !o.pptx;
  $('tl-pptx-text').textContent = o.pptx ? (o.pptxHinweis || 'Eine Folie mit Bild, Titel und Quellenangabe. Lässt sich in PowerPoint, Keynote und Google Präsentationen öffnen.') : (o.pptxHinweis || '');
  $('tl-datei-teil').hidden = !o.datei;
  var d = $('tl-dialog');
  if (d.showModal) { if (!d.open) d.showModal(); } else d.setAttribute('open', '');
}
function tlErzeugen(einbetten) {
  var pw = $('tl-pw-an').checked ? $('tl-pw').value : '';
  if ($('tl-pw-an').checked && pw.length < 6) { tlMeldung('Das Passwort braucht mindestens 6 Zeichen.', true); $('tl-pw').focus(); return; }
  tlMeldung(pw ? 'Wird verschlüsselt …' : '');
  var obj = { mk: 1, typ: TL_AKT.typ, daten: TL_AKT.daten() };
  teilenVerpacken(obj, pw).then(function (token) {
    var link = TEILEN_BASIS + (einbetten ? '#e=' : '#t=') + token;
    var text = einbetten ? '<iframe src="' + link + '" width="100%" height="600" style="border:0;border-radius:8px" allow="fullscreen" loading="lazy" title="' + esc(TL_AKT.name) + ' – MeinKamerad"></iframe>' : link;
    $('tl-text-label').textContent = einbetten ? 'Code für deine Website (HTML)' : 'Link' + (pw ? ' (nur mit Passwort)' : '');
    $('tl-text').value = text; $('tl-erg').hidden = false;
    $('tl-teilen-knopf').hidden = einbetten || !navigator.share;
    var info = (einbetten
      ? 'In die eigene Seite einfügen (z. B. als HTML-Block). Besucher sehen die ' + TEILEN_TYPEN[TL_AKT.typ].name + ' und können sie ausprobieren; gespeichert wird bei ihnen nichts.' + (pw ? ' Vor dem Anzeigen wird das Passwort abgefragt.' : '')
      : 'Der Link hat ' + link.length.toLocaleString('de-DE') + ' Zeichen.') +
      (link.length > TL_LANG ? ' Das ist sehr lang: Manche Messenger, E-Mail-Programme und PowerPoint kürzen so lange Links. Dann lieber die Datei weitergeben.' : '') +
      (!einbetten ? ' In PowerPoint kannst du ihn als Hyperlink auf eine Folie legen.' : '');
    $('tl-info').textContent = info;
    tlMeldung('');
  }, function () { tlMeldung('Der Link konnte nicht erstellt werden. Dieser Browser ist dafür zu alt.', true); });
}

/* ----- Geteilten Link öffnen (#t=…) und eingebettete Ansicht (#e=…) ----- */
var TL_EINGANG = null;
function zeigeGeteilt() {
  var h = (location.hash || '').slice(1);
  if (/^[te]=/.test(h)) TL_EINGANG = { token: h.slice(2), einbetten: h.charAt(0) === 'e' };
  var e = TL_EINGANG;
  $('tl-e-meldung').textContent = '';
  if (!e) { $('tl-e-titel').textContent = 'Kein geteilter Link'; $('tl-e-text').textContent = 'Öffne einen Link, den dir jemand aus MeinKamerad geschickt hat.'; $('tl-e-pw-wrap').hidden = true; $('tl-e-auf').hidden = true; return; }
  var pw = teilenBrauchtPasswort(e.token);
  $('tl-e-auf').hidden = false;
  $('tl-e-pw-wrap').hidden = !pw;
  $('tl-e-titel').textContent = pw ? 'Geschützte Lage öffnen' : 'Geteilte Lage öffnen';
  $('tl-e-text').textContent = pw ? 'Diese Lage ist mit einem Passwort geschützt. Das Passwort bekommst du von der Person, die dir den Link geschickt hat.' :
    (e.einbetten ? '' : 'Jemand hat dir eine Lage aus MeinKamerad geschickt.');
  $('tl-e-auf').textContent = pw ? 'Entsperren' : 'Öffnen';
  if (pw) { setTimeout(function () { $('tl-e-pw').focus(); }, 50); return; }
  teilenAuspacken(e.token, '').then(function (obj) {
    var t = TEILEN_TYPEN[obj.typ];
    if (e.einbetten) { tlEingangOeffnen(obj); return; }
    $('tl-e-titel').textContent = t.name + ' „' + (t.titel(obj.daten) || 'ohne Namen') + '“';
    $('tl-e-text').textContent = 'Jemand hat dir diese ' + t.name + ' aus MeinKamerad geschickt. Sie wird als Kopie in deiner Ablage gespeichert, nur in diesem Browser. Du kannst sie danach bearbeiten und über „Weitergeben“ zurückschicken.';
    $('tl-e-auf').textContent = 'Übernehmen und öffnen';
    TL_EINGANG.obj = obj;
  }, tlEingangFehler);
}
function tlEingangFehler(err) {
  var m = err && err.message;
  $('tl-e-meldung').className = 'u-meldung fehler';
  $('tl-e-meldung').textContent = m === 'passwort' ? 'Das Passwort stimmt nicht.' : m === 'browser' ? 'Dieser Browser ist zu alt, um den Link zu öffnen. Bitte Safari, Chrome oder Firefox aktualisieren.' : 'Der Link ist unvollständig oder beschädigt. Bitte den ganzen Link noch einmal kopieren.';
}
function tlEingangOeffnen(obj) {
  var t = TEILEN_TYPEN[obj.typ];
  try {
    var name = t.oeffnen(obj.daten);
    if (MK_EINGEBETTET) tlEinbettenLeiste(name);
    TL_EINGANG = null;
  } catch (err) {
    $('tl-e-meldung').className = 'u-meldung fehler';
    $('tl-e-meldung').textContent = err && err.nutzer ? err.message : 'Die geteilte ' + t.name + ' konnte nicht übernommen werden.';
  }
}
function tlEinbettenLeiste(name) {
  if ($('tl-einb-leiste')) return;
  var a = document.createElement('a');
  a.id = 'tl-einb-leiste'; a.className = 'tl-einb-leiste'; a.target = '_blank'; a.rel = 'noopener';
  a.href = TEILEN_BASIS + '#t=' + (TL_EINGANG ? TL_EINGANG.token : '');
  a.textContent = '↗';
  a.title = (name || 'Lage') + ' in MeinKamerad öffnen und als Kopie speichern (Übungslage)';
  a.setAttribute('aria-label', a.title);
  document.body.appendChild(a);
}
$('tl-e-auf').addEventListener('click', function () {
  var e = TL_EINGANG; if (!e) return;
  if (e.obj) { tlEingangOeffnen(e.obj); return; }
  var pw = $('tl-e-pw').value;
  if (!pw) { $('tl-e-pw').focus(); return; }
  $('tl-e-meldung').className = 'u-meldung'; $('tl-e-meldung').textContent = 'Wird entschlüsselt …';
  teilenAuspacken(e.token, pw).then(function (obj) { $('tl-e-meldung').textContent = ''; tlEingangOeffnen(obj); }, tlEingangFehler);
});
$('tl-e-pw').addEventListener('keydown', function (ev) { if (ev.key === 'Enter') $('tl-e-auf').click(); });
if (aktuelleAnsicht === 'geteilt') zeigeGeteilt();
