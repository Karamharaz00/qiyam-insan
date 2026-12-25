// Bump the version on every release that changes a shell file.
const release = '69';
const cacheName = 'qiyam-shell-v'+release;
// The same URLs must appear in the page and imports. Older workers let new URLs reach the network.
const versioned = new Set(['style.css','app.js','workspace-features.js','document-upload.js','ramadan.js','dashboard-ramadan.webp']);
const files = ['./','index.html','app.js','document-upload.js','family-files.js','portrait.js','flows.js','distribution.js','family-age.js','flows.css','directory.js','list-controls.js','robot.js','ledger.js','local-ocr.js','form-assist.js','back-nav.js','form-scan.js','team-chat.js','team-calls.js','call-audio.js','chat-reactions.js','quick-tools.js','workspace-features.js','team-assistant.js','team-work.js','stock-intake.js','boot-check.js','config.js','realtime.js','style.css','ramadan.js','dashboard-ramadan.webp','dashboard-fund.webp','dashboard-target.webp','dashboard-meeting.webp','section-warehouse.webp','section-families.webp','section-campaigns.webp','section-donors.webp','section-volunteers.webp','section-chat.webp','section-updates.webp','section-access.webp','section-activity.webp','manifest.webmanifest','logo.webp','tree.webp','favicon.png','apple-touch-icon.png','icon-192.png','icon-512.png','icon-maskable-512.png','fonts/readex-pro-arabic-wght-normal.woff2','fonts/readex-pro-latin-wght-normal.woff2'].map(file=>versioned.has(file)?file+'?v='+release:file);
self.addEventListener('install', event => {self.skipWaiting();event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(files.map(path => new Request(path, {cache: 'reload'})))))});
self.addEventListener('activate', event => event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => (key.startsWith('athar-shell-')||key.startsWith('qiyam-shell-')) && key !== cacheName).map(key => caches.delete(key)))).then(()=>self.clients.claim())));
const allowed = new Set(files.map(path => new URL(path, self.registration.scope).href));
self.addEventListener('fetch', event => {
  if(event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if(url.origin !== self.location.origin) return; // never cache data, files or sign-in calls
  // Install a complete release before serving it. Check for SW updates in the background.
  // Only the versioned shell can use the fast path, never auth links, API data or documents.
  if(event.request.mode==='navigate'&&url.search){
    event.respondWith(fetch(event.request,{cache:'no-store'}).catch(()=>caches.match('index.html',{cacheName})));
    return;
  }
  if(!allowed.has(url.href))return;
  event.respondWith(caches.match(event.request,{cacheName}).then(hit=>hit||fetch(event.request)));
});
