/* MeinKamerad – Eingebettete Ansicht (Link mit #e=…, z. B. in einer anderen Website als iframe).
   Läuft vor allen anderen Skripten: Die Seite bekommt einen Speicher nur im Arbeitsspeicher, damit beim
   Besucher nichts gespeichert wird und seine eigenen Daten unberührt bleiben. Änderungen sind möglich,
   verschwinden aber beim Schließen. */
'use strict';
var MK_EINGEBETTET = /^#e=/.test(location.hash || '');
if (MK_EINGEBETTET) {
  document.documentElement.classList.add('mk-eingebettet');
  (function () {
    var daten = {};
    var speicher = {
      getItem: function (k) { return Object.prototype.hasOwnProperty.call(daten, k) ? daten[k] : null; },
      setItem: function (k, v) { daten[k] = String(v); },
      removeItem: function (k) { delete daten[k]; },
      clear: function () { daten = {}; },
      key: function (i) { return Object.keys(daten)[i] || null; }
    };
    Object.defineProperty(speicher, 'length', { get: function () { return Object.keys(daten).length; } });
    try { Object.defineProperty(window, 'localStorage', { value: speicher, configurable: true }); } catch (e) { /* dann im (getrennten) Speicher des Rahmens */ }
  })();
}
