// Offline-Dienst des Notenbuchs: hält die App-Dateien auf dem Gerät bereit. Noten laufen nie hierüber, Anfragen an die Dropbox bleiben unberührt.
const LAGER = 'notenbuch-app-1';
const DATEIEN = ['./', './manifest.webmanifest', './symbol-180.png', './symbol-192.png', './symbol-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(LAGER).then(c => Promise.allSettled(DATEIEN.map(d => c.add(new Request(d, { cache: 'reload' })))))); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('notenbuch-app-') && k !== LAGER).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const q = e.request; const u = new URL(q.url);
  if (q.method !== 'GET' || u.origin !== self.location.origin || u.searchParams.has('check')) return; // Dropbox und Update-Prüfung gehen direkt ins Netz
  const schluessel = u.origin + u.pathname; // Anhänge wie ?v=31 meinen dieselbe Datei
  e.respondWith((async () => {
    const lager = await caches.open(LAGER); const ab = new AbortController(); const alt = await lager.match(schluessel); const uhr = setTimeout(() => ab.abort(), alt ? 3500 : 30000);
    try { // Netz zuerst, damit neue Versionen sofort ankommen; ohne oder mit schlechtem Netz die Kopie vom Gerät
      const r = await fetch(q.mode === 'navigate' ? new Request(schluessel, { cache: 'no-cache', signal: ab.signal }) : new Request(q, { signal: ab.signal }));
      if (r.ok) { lager.put(schluessel, r.clone()); return r; } return alt || r;
    } catch (x) { if (alt) return alt; throw x; } finally { clearTimeout(uhr); }
  })());
});
