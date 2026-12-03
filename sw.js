const cacheName = 'qiyam-shell-v18';
const files = ['./','index.html','app.js','form-assist.js','back-nav.js','workspace-features.js','team-assistant.js','team-work.js','stock-intake.js','boot-check.js','config.js','realtime.js','style.css','manifest.webmanifest','logo.webp','tree.webp','favicon.png','apple-touch-icon.png','icon-192.png','icon-512.png','icon-maskable-512.png','fonts/readex-pro-arabic-wght-normal.woff2','fonts/readex-pro-latin-wght-normal.woff2'];
self.addEventListener('install', event => {self.skipWaiting();event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(files)))});
self.addEventListener('activate', event => event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => (key.startsWith('athar-shell-')||key.startsWith('qiyam-shell-')) && key !== cacheName).map(key => caches.delete(key)))).then(()=>self.clients.claim())));
self.addEventListener('fetch', event => {
  if(event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if(url.origin !== self.location.origin) return; // never cache data, files or sign-in calls
  if(event.request.mode === 'navigate') {
    event.respondWith(fetch(event.request).catch(() => caches.match('index.html')));
    return;
  }
  const allowed = files.map(path => new URL(path, self.registration.scope).href);
  if(allowed.includes(url.origin+url.pathname)) {
    event.respondWith(fetch(event.request).then(response => {
      if(response.ok){const copy=response.clone();caches.open(cacheName).then(cache=>cache.put(event.request,copy))}
      return response;
    }).catch(() => caches.match(event.request,{ignoreSearch:true})));
  }
});
self.addEventListener('push',event=>{
  event.waitUntil(self.registration.showNotification('قيم إنسان · اجتماع جديد',{
    body:'افتح تحديثات الفريق علشان تشوف الموعد والتفاصيل.',
    icon:new URL('icon-192.png',self.registration.scope).href,badge:new URL('favicon.png',self.registration.scope).href,tag:'qiyam-meeting',renotify:true,lang:'ar',dir:'rtl'
  }));
});
self.addEventListener('notificationclick',event=>{
  event.notification.close();
  const url=new URL('./?tab=updates',self.registration.scope).href;
  event.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(list=>{
    const open=list.find(client=>client.url.startsWith(self.registration.scope));
    if(open){open.navigate(url);return open.focus()}
    return self.clients.openWindow(url);
  }));
});
