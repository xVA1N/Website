/* MeinKamerad – Checklisten: Packlisten für Übung, Lehrgang, Einsatz und Wache zum Abhaken, anpassbar und im Browser gespeichert.
   Die Vorlagen sind allgemeine Erfahrungswerte; maßgeblich ist immer der Befehl bzw. die Packliste der eigenen Einheit.
   Teil von index.html, Reihenfolge der Skripte beachten. */
'use strict';

var CL_KEY = 'meinkamerad-checklisten';
// Vorlagen: [Name, Kurzbeschreibung, [[Abschnitt, [Einträge]]]]
var CL_VORLAGEN = {
  uebung: ['Übung (Truppenübungsplatz)', 'Mehrere Tage im Gelände, Biwak', [
    ['Bekleidung', ['Feldanzug (Wechselgarnituren)', 'Unterwäsche, Funktionswäsche', 'Socken, Wechselpaare', 'Kampfschuhe, zweites Paar', 'Nässeschutz (Jacke, Hose)', 'Kälteschutz (Fleece, Unterziehjacke)', 'Mütze, Handschuhe', 'Halstuch, Schlauchschal']],
    ['Ausrüstung', ['Gefechtshelm', 'Schutzweste (nach Befehl)', 'Kampftrageausstattung, Rucksack', 'Schlafsack', 'Isomatte', 'Biwaksack, Zeltbahn', 'Trinksystem, Feldflasche', 'Kochgeschirr, Essbesteck', 'Stirnlampe mit Rotlicht, Ersatzbatterien', 'Taschenmesser, Multitool', 'Kompass', 'Karte in Kartentasche', 'Meldeblock, Stifte, Folienstift', 'Gehörschutz', 'Schutzbrille', 'Uhr']],
    ['Hygiene und Gesundheit', ['Waschzeug, Zahnbürste, Zahnpasta', 'Handtuch', 'Feuchttücher', 'Sonnenschutz', 'Insektenschutz', 'Blasenpflaster, Fußpuder', 'Persönliche Medikamente', 'Taschentücher, Toilettenpapier']],
    ['Dokumente', ['Truppenausweis', 'Erkennungsmarke', 'Bundeswehr-Führerschein (falls nötig)', 'Personalausweis', 'Bargeld, Karte']],
    ['Sonstiges', ['Wasserdichte Beutel, Müllbeutel', 'Panzerband, Kabelbinder', 'Schuhputzzeug', 'Nähzeug', 'Powerbank, Ladekabel (wenn erlaubt)', 'Snacks']]
  ]],
  lehrgang: ['Lehrgang', 'Einige Wochen an einer Schule, Unterkunft in der Kaserne', [
    ['Bekleidung', ['Dienstanzug', 'Feldanzug', 'Sportbekleidung, Sportschuhe', 'Zivilkleidung', 'Unterwäsche, Socken', 'Schlafanzug, Hausschuhe', 'Badehose, Badeschuhe']],
    ['Unterlagen', ['Kommandierungsverfügung, Lehrgangseinberufung', 'Truppenausweis', 'Personalausweis', 'Fahrkarte oder Reisekostenunterlagen', 'Vorbereitungsunterlagen des Lehrgangs', 'Schreibzeug, Block, Ordner']],
    ['Unterkunft', ['Vorhängeschloss für den Spind', 'Kleiderbügel', 'Wäschebeutel, Waschmittel', 'Handtücher', 'Mehrfachsteckdose (wenn erlaubt)']],
    ['Hygiene und Gesundheit', ['Waschzeug', 'Persönliche Medikamente', 'Ohrstöpsel']],
    ['Technik', ['Handy, Ladekabel', 'Laptop oder Tablet, Ladegerät', 'Kopfhörer']]
  ]],
  einsatz: ['Auslandseinsatz', 'Mehrere Monate; ergänzend zur befohlenen Packliste', [
    ['Dokumente und Vorsorge', ['Reisepass oder Dienstpass', 'Truppenausweis, Erkennungsmarken', 'Impfausweis', 'Vollmachten für Angehörige', 'Patientenverfügung, Vorsorgevollmacht (falls gewünscht)', 'Kontaktliste der Familie', 'Kreditkarte, etwas Bargeld in Landeswährung', 'Kopien wichtiger Dokumente (getrennt aufbewahrt)']],
    ['Gesundheit', ['Persönliche Medikamente für die ganze Zeit', 'Ersatzbrille, Kontaktlinsen', 'Sonnenschutz', 'Insektenschutz', 'Ohrstöpsel, Schlafmaske', 'Fußpflege, Blasenpflaster']],
    ['Bekleidung', ['Feldanzug (Wechselgarnituren)', 'Funktionswäsche', 'Socken in ausreichender Zahl', 'Sportbekleidung, Sportschuhe', 'Badeschuhe', 'Zivilkleidung für Freizeit']],
    ['Technik', ['Handy, Ladekabel', 'Powerbank', 'Reiseadapter', 'Kopfhörer', 'E-Reader, Bücher']],
    ['Persönliches', ['Fotos, Briefe', 'Kleine Vorräte (Snacks, Kaffee, Tee)', 'Waschmittel', 'Vorhängeschloss', 'Notizbuch']]
  ]],
  wache: ['Wache, Bereitschaft', '24 Stunden in der Wache oder Bereitschaft', [
    ['Bekleidung', ['Feldanzug', 'Nässeschutz', 'Kälteschutz', 'Wechselsocken, Wechselunterwäsche']],
    ['Ausrüstung', ['Stirnlampe, Taschenlampe', 'Uhr', 'Schreibzeug', 'Gehörschutz (bei Schießstand)']],
    ['Versorgung', ['Getränke', 'Verpflegung, Snacks', 'Thermoskanne']],
    ['Persönliches', ['Truppenausweis', 'Waschzeug', 'Persönliche Medikamente', 'Handy, Ladekabel (wenn erlaubt)', 'Lesestoff für die Ruhezeit']]
  ]],
  leer: ['Leere Liste', 'Eigene Liste von Grund auf', [['Liste', []]]]
};

function clLaden() {
  try { var d = JSON.parse(localStorage.getItem(CL_KEY) || 'null'); if (d && Array.isArray(d.listen)) return d; } catch (e) { /* neu */ }
  return { listen: [] };
}
var CL = clLaden(), clOffen = null;
function clSpeichern() { try { localStorage.setItem(CL_KEY, JSON.stringify(CL)); } catch (e) { /* voll */ } }
function clId(p) { return p + Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36); }
function clNeu(vorlage) {
  var v = CL_VORLAGEN[vorlage] || CL_VORLAGEN.leer;
  var l = { id: clId('l'), name: v[0], vorlage: vorlage, datum: new Date().toISOString(),
    abschnitte: v[2].map(function (a) { return { id: clId('a'), name: a[0], punkte: a[1].map(function (t) { return { id: clId('p'), text: t, ok: false }; }) }; }) };
  CL.listen.unshift(l); clSpeichern();
  return l;
}
function clListe(id) { return CL.listen.filter(function (l) { return l.id === id; })[0]; }
function clZaehlen(l) { var n = 0, ok = 0; l.abschnitte.forEach(function (a) { a.punkte.forEach(function (p) { n++; if (p.ok) ok++; }); }); return { n: n, ok: ok }; }

function zeigeChecklisten() {
  var l = clOffen && clListe(clOffen);
  $('cl-ablage').hidden = !!l; $('cl-vorlagen').hidden = true; $('cl-liste').hidden = !l;
  if (l) { clListeZeigen(l); return; }
  $('cl-leer').hidden = CL.listen.length > 0;
  $('cl-uebersicht').innerHTML = CL.listen.map(function (x) {
    var z = clZaehlen(x), pr = z.n ? Math.round(z.ok / z.n * 100) : 0;
    return '<button type="button" class="cl-karte" data-cl-auf="' + x.id + '"><span class="cl-karte-kopf"><b>' + esc(x.name) + '</b><span>' + z.ok + '/' + z.n + '</span></span>' +
      '<span class="cl-balken"><span style="width:' + pr + '%"></span></span></button>';
  }).join('');
}
function clVorlagenZeigen() {
  $('cl-ablage').hidden = true; $('cl-vorlagen').hidden = false;
  $('cl-vorlagen-liste').innerHTML = Object.keys(CL_VORLAGEN).map(function (k) {
    var v = CL_VORLAGEN[k], n = v[2].reduce(function (s, a) { return s + a[1].length; }, 0);
    return '<button type="button" class="sk-art" data-cl-vorlage="' + k + '"><span><b>' + esc(v[0]) + '</b><small>' + esc(v[1]) + (n ? ' · ' + n + ' Punkte' : '') + '</small></span></button>';
  }).join('');
}
function clListeZeigen(l) {
  var z = clZaehlen(l);
  $('cl-titel').textContent = l.name;
  $('cl-stand').textContent = z.ok + ' von ' + z.n + ' erledigt' + (z.n && z.ok === z.n ? ' – alles gepackt' : '');
  $('cl-balken').style.width = (z.n ? Math.round(z.ok / z.n * 100) : 0) + '%';
  $('cl-abschnitte').innerHTML = l.abschnitte.map(function (a) {
    var za = a.punkte.filter(function (p) { return p.ok; }).length;
    return '<section class="cl-abschnitt" data-cl-a="' + a.id + '"><h3>' + esc(a.name) + ' <small>' + za + '/' + a.punkte.length + '</small></h3><ul class="cl-punkte">' +
      a.punkte.map(function (p) {
        return '<li class="' + (p.ok ? 'ok' : '') + '"><label class="cl-punkt"><input type="checkbox" data-cl-p="' + p.id + '"' + (p.ok ? ' checked' : '') + '><span>' + esc(p.text) + '</span></label>' +
          '<button type="button" class="cl-weg" data-cl-weg="' + p.id + '" aria-label="' + esc(p.text) + ' entfernen">✕</button></li>';
      }).join('') + '</ul>' +
      '<form class="cl-neu" data-cl-neu="' + a.id + '"><input type="text" maxlength="60" placeholder="Punkt hinzufügen" aria-label="Punkt zu ' + esc(a.name) + ' hinzufügen" autocomplete="off"><button type="submit" class="knopf sekundaer">+</button></form></section>';
  }).join('');
}
function clAlsText(l) {
  return l.name + '\n' + l.abschnitte.map(function (a) {
    return '\n' + a.name + '\n' + a.punkte.map(function (p) { return (p.ok ? '[x] ' : '[ ] ') + p.text; }).join('\n');
  }).join('\n') + '\n';
}
function clMeldung(t) { $('cl-meldung').textContent = t; }

$('cl-neu').addEventListener('click', clVorlagenZeigen);
$('cl-vorlagen-zurueck').addEventListener('click', zeigeChecklisten);
$('cl-vorlagen-liste').addEventListener('click', function (ev) {
  var b = ev.target.closest('[data-cl-vorlage]'); if (!b) return;
  clOffen = clNeu(b.getAttribute('data-cl-vorlage')).id; zeigeChecklisten();
});
$('cl-uebersicht').addEventListener('click', function (ev) { var b = ev.target.closest('[data-cl-auf]'); if (b) { clOffen = b.getAttribute('data-cl-auf'); clMeldung(''); zeigeChecklisten(); window.scrollTo(0, 0); } });
$('cl-zurueck').addEventListener('click', function () { clOffen = null; zeigeChecklisten(); });
$('cl-abschnitte').addEventListener('change', function (ev) {
  var id = ev.target.getAttribute('data-cl-p'), l = clListe(clOffen); if (!id || !l) return;
  l.abschnitte.forEach(function (a) { a.punkte.forEach(function (p) { if (p.id === id) p.ok = ev.target.checked; }); });
  clSpeichern(); clListeZeigen(l);
});
$('cl-abschnitte').addEventListener('click', function (ev) {
  var b = ev.target.closest('[data-cl-weg]'), l = clListe(clOffen); if (!b || !l) return;
  var id = b.getAttribute('data-cl-weg');
  l.abschnitte.forEach(function (a) { a.punkte = a.punkte.filter(function (p) { return p.id !== id; }); });
  clSpeichern(); clListeZeigen(l);
});
$('cl-abschnitte').addEventListener('submit', function (ev) {
  ev.preventDefault();
  var f = ev.target.closest('[data-cl-neu]'), l = clListe(clOffen); if (!f || !l) return;
  var t = f.querySelector('input').value.trim().slice(0, 60); if (!t) return;
  var a = l.abschnitte.filter(function (x) { return x.id === f.getAttribute('data-cl-neu'); })[0];
  a.punkte.push({ id: clId('p'), text: t, ok: false });
  clSpeichern(); clListeZeigen(l);
  var neu = document.querySelector('[data-cl-neu="' + a.id + '"] input'); if (neu) neu.focus();
});
$('cl-zuruecksetzen').addEventListener('click', function () {
  var l = clListe(clOffen); if (!l) return;
  inlineAbfrage(this.parentNode, { text: 'Alle Haken in „' + l.name + '“ entfernen?', ok: 'Haken entfernen', fertig: function () {
    l.abschnitte.forEach(function (a) { a.punkte.forEach(function (p) { p.ok = false; }); }); clSpeichern(); clListeZeigen(l);
  } });
});
$('cl-umbenennen').addEventListener('click', function () {
  var l = clListe(clOffen); if (!l) return;
  inlineAbfrage(this.parentNode, { text: 'Neuer Name', wert: l.name, ok: 'Speichern', fertig: function (t) { l.name = t; clSpeichern(); clListeZeigen(l); } });
});
$('cl-loeschen').addEventListener('click', function () {
  var l = clListe(clOffen); if (!l) return;
  inlineAbfrage(this.parentNode, { text: '„' + l.name + '“ wirklich löschen?', ok: 'Löschen', gefahr: true, fertig: function () {
    CL.listen = CL.listen.filter(function (x) { return x.id !== l.id; }); clSpeichern(); clOffen = null; zeigeChecklisten();
  } });
});
$('cl-teilen').addEventListener('click', function () {
  var l = clListe(clOffen); if (!l) return;
  var text = clAlsText(l);
  if (navigator.share) { navigator.share({ title: l.name, text: text }).catch(function () { /* abgebrochen */ }); return; }
  if (navigator.clipboard) navigator.clipboard.writeText(text).then(function () { clMeldung('Liste als Text kopiert.'); }, function () { clMeldung('Kopieren war nicht möglich.'); });
});
if (aktuelleAnsicht === 'checklisten') zeigeChecklisten();
