/* Service worker: يخزّن هيكل التطبيق فقط. بيانات Supabase مش بتتخزن أبدًا. */
const V='erp-shell-v3',SHELL=['./index.html','./manifest.webmanifest','./icon-192.png','./icon-512.png','./rr.svg','./favicon-32.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const r=e.request,u=new URL(r.url);
  if(r.method!=='GET'||u.origin!==location.origin)return;           // طلبات Supabase والخطوط وSheetJS تعدّي عادي
  e.respondWith(fetch(r).then(res=>{if(res.ok){const cp=res.clone();caches.open(V).then(c=>c.put(r,cp))}return res}).catch(()=>caches.match(r).then(m=>m||caches.match('./index.html'))));
});
self.addEventListener('notificationclick',e=>{e.notification.close();const go=e.notification.data&&e.notification.data.go;
  e.waitUntil(clients.matchAll({type:'window',includeUncontrolled:true}).then(cs=>{const c=cs.find(x=>'focus' in x);if(c){c.postMessage({type:'go',go});return c.focus()}return clients.openWindow('./')}))});
