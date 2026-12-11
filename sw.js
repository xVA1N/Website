/* MeinKamerad – Service Worker: macht die Seite offline nutzbar und als App installierbar.
   Strategie: immer zuerst aus dem Netz laden (damit neue Werte aus daten.js sofort ankommen),
   bei fehlender Verbindung die zuletzt gespeicherte Fassung nehmen.
   Bei neuen Dateien die Liste DATEIEN ergänzen und VERSION hochzählen. */
var VERSION = 'meinkamerad-v68';
var DATEIEN = [
  './', 'index.html', 'style.css', 'daten.js', 'manifest.webmanifest',
  'js/01-grundlagen.js', 'js/02-dienstgrade.js', 'js/03-favoriten.js', 'js/04-vergleich.js', 'js/05-duz.js',
  'js/06-netto.js', 'js/07-rechner.js', 'js/08-ereignisse.js', 'js/09-urlaubskartei.js', 'js/10-profil.js',
  'js/11-zeitstrahl.js', 'js/12-symbole.js', 'js/13-koordinaten.js', 'js/14-lage.js', 'js/15-start.js', 'js/16-foto.js', 'js/17-skizze.js', 'js/18-assessment.js', 'js/19-lexikon.js', 'js/20-sandkasten.js', 'js/21-befoerderung.js', 'js/22-checklisten.js', 'js/23-lernen.js', 'js/24-cockpit.js', 'js/25-fuss.js', 'js/00-einbetten.js', 'js/26-kalender.js', 'js/27-dienstzeitende.js', 'js/28-teilen.js', 'js/29-pptx.js', 'js/30-befehl.js', 'js/31-gelaende.js', 'js/32-funk.js', 'js/33-bft.js', 'js/34-reise.js', 'js/35-dtg.js', 'js/36-marsch.js', 'js/37-taschenkarten.js', 'js/38-stempeluhr.js', 'js/39-besprechung.js',
  'vendor/inter/inter-regular.woff2', 'vendor/inter/inter-semibold.woff2', 'vendor/inter/inter-bold.woff2', 'vendor/inter/inter-extrabold.woff2',
  'vendor/carlito/carlito-latin-400-normal.woff2', 'vendor/carlito/carlito-latin-700-normal.woff2', 'vendor/plex/ibm-plex-mono-latin-400-normal.woff2', 'vendor/plex/ibm-plex-mono-latin-500-normal.woff2',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png'
];

self.addEventListener('install', function (e) {
  // cache: 'reload' umgeht den HTTP-Zwischenspeicher, damit keine alten Dateien in die neue Version geraten
  e.waitUntil(caches.open(VERSION).then(function (c) { return c.addAll(DATEIEN.map(function (d) { return new Request(d, { cache: 'reload' }); })); }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k.indexOf('meinkamerad-') === 0 && k !== VERSION; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  var eigen = url.origin === self.location.origin;
  if (!eigen) return;
  // Kalenderdateien, die die Seite selbst im Browser abgelegt hat (js/26-kalender.js): ohne Server direkt an den Kalender
  if (/\/kalender\/[^/]+\.ics$/.test(url.pathname)) {
    e.respondWith(caches.open('mk-kalender').then(function (c) { return c.match(url.origin + url.pathname); }).then(function (r) {
      return r || new Response('Die Kalenderdatei ist nicht mehr vorhanden. Bitte in MeinKamerad erneut auf den Knopf tippen.', { status: 404, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
    }));
    return;
  }
  // Immer beim Server nachfragen (no-cache), sonst können neues HTML und alte Skripte zusammenkommen
  var frisch = req.mode === 'navigate' ? fetch(req.url, { cache: 'no-cache', credentials: 'same-origin' }) : fetch(req, { cache: 'no-cache' });
  e.respondWith(frisch.then(function (res) {
    if (res && res.ok) { var k = res.clone(); caches.open(VERSION).then(function (c) { c.put(req, k); }); }
    return res;
  }).catch(function () {
    return caches.match(req, { ignoreSearch: true }).then(function (r) { return r || caches.match('index.html'); });
  }));
});
