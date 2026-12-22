const cacheName = 'qiyam-shell-v62';
const files = ['./','index.html','app.js','portrait.js','flows.js','distribution.js','family-age.js','flows.css','directory.js','list-controls.js','robot.js','ledger.js','local-ocr.js','form-assist.js','back-nav.js','form-scan.js','team-chat.js','team-calls.js','call-audio.js','chat-reactions.js','quick-tools.js','workspace-features.js','team-assistant.js','team-work.js','stock-intake.js','boot-check.js','config.js','realtime.js','style.css','dashboard-fund.webp','dashboard-target.webp','dashboard-meeting.webp','section-warehouse.webp','section-families.webp','section-campaigns.webp','section-donors.webp','section-volunteers.webp','section-chat.webp','section-updates.webp','section-access.webp','section-activity.webp','manifest.webmanifest','logo.webp','tree.webp','favicon.png','apple-touch-icon.png','icon-192.png','icon-512.png','icon-maskable-512.png','fonts/readex-pro-arabic-wght-normal.woff2','fonts/readex-pro-latin-wght-normal.woff2'];
self.addEventListener('install', event => {self.skipWaiting();event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(files.map(path => new Request(path, {cache: 'reload'})))))});
self.addEventListener('activate', event => event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => (key.startsWith('athar-shell-')||key.startsWith('qiyam-shell-')) && key !== cacheName).map(key => caches.delete(key)))).then(()=>self.clients.claim())));
const allowed = new Set(files.map(path => new URL(path, self.registration.scope).href));
self.addEventListener('fetch', event => {
  if(event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if(url.origin !== self.location.origin) return; // never cache data, files or sign-in calls
  // Revalidate the entry points before falling back to this release offline.
  const refresh = (request, key) => fetch(request.mode === 'navigate' ? new Request(request.url, {cache: 'no-cache', credentials: 'same-origin'}) : new Request(request, {cache: 'no-cache'})).then(response => {
    if(response.ok){const copy=response.clone();caches.open(cacheName).then(cache=>cache.put(key||request,copy))}
    return response;
  });
  async function latest(request,key){
    const fresh=refresh(request,key);
    const saved=await caches.match(key);
    if(!saved)return fresh;
    return Promise.race([fresh.catch(()=>saved),new Promise(resolve=>setTimeout(()=>resolve(saved),3500))]);
  }
  if(event.request.mode === 'navigate') {
    if(url.search) { event.respondWith(fetch(event.request).catch(() => caches.match('index.html'))); return; } // sign-in links always go to the network
    event.respondWith(latest(event.request,'index.html'));
    return;
  }
  if(allowed.has(url.origin+url.pathname)&&/\.(?:js|css)$/.test(url.pathname)){
    event.respondWith(latest(event.request,url.origin+url.pathname));
    return;
  }
  if(allowed.has(url.origin+url.pathname)) {
    event.respondWith(caches.match(event.request,{ignoreSearch:true}).then(saved => {
      const fresh = refresh(event.request);
      if(saved){ event.waitUntil(fresh.catch(()=>{})); return saved; }
      return fresh;
    }));
  }
});
