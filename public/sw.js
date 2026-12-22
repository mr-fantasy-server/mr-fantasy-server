// Mr. Fantasy service worker — static shell only, API is never cached.
const CACHE='mr-fantasy-pwa-v38';
const ASSETS=["/", "/index.html", "/app.js", "/data.js", "/pwa.js", "/manifest.webmanifest", "/icon.jpg", "/icons/icon-192.png", "/icons/icon-512.png", "/icons/apple-touch-icon.png", "/jerseys/ahli-tripoli.png", "/jerseys/al-ahly.png", "/jerseys/as-far.png", "/jerseys/asko-kara.png", "/jerseys/azam.png", "/jerseys/black-bulls.png", "/jerseys/crb.png", "/jerseys/durban-city.png", "/jerseys/maniema.png", "/jerseys/primeiro.png", "/jerseys/raja.png", "/jerseys/real-bamako.png", "/jerseys/red-arrows.png", "/jerseys/sfaxien.png", "/jerseys/singida.png", "/jerseys/usma.png", "/stars/barella.webp", "/stars/bellingham.png", "/stars/bruno.png", "/stars/dybala.webp", "/stars/foden.png", "/stars/gabriel.png", "/stars/haaland.png", "/stars/isak.png", "/stars/jackson.png", "/stars/julian.png", "/stars/lautaro.webp", "/stars/mbappe.png", "/stars/modric.webp", "/stars/odegaard.png", "/stars/palmer.png", "/stars/pedri.png", "/stars/pulisic.webp", "/stars/raphinha.png", "/stars/rice.png", "/stars/saka.png", "/stars/thuram.webp", "/stars/vandijk.png", "/stars/vinicius.png", "/stars/wirtz.png", "/stars/yamal.png", "/stars/yildiz.webp", "/stars/hany.png", "/stars/maaloul.png", "/logos/epl.png", "/logos/laliga.png", "/logos/seriea.png", "/logos/bundesliga.png", "/logos/ligue1.png", "/logos/cafcl.png", "/logos/cafcc.png"];
const API=/^\/(health|events|auth\/|me\/|leagues\/|cafcc\/|scoring\/|challenges\/|download\/|admin\/)/;
self.addEventListener('install',e=>{
  e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS)).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',e=>{
  e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch',e=>{
  const url=new URL(e.request.url);
  if(e.request.method!=='GET'||url.origin!==location.origin||API.test(url.pathname))return; // network only
  if(url.pathname==='/download.html'||url.pathname==='/Mr-Fantasy.apk')return; // download page/APK: always fresh from network, never cached
  if(e.request.mode==='navigate'){
    e.respondWith(fetch(e.request).then(r=>{const c=r.clone();caches.open(CACHE).then(k=>k.put('/index.html',c));return r;}).catch(()=>caches.match('/index.html')));
    return;
  }
  e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(hit=>hit||fetch(e.request).then(r=>{
    if(r.ok){const c=r.clone();caches.open(CACHE).then(k=>k.put(e.request,c));}
    return r;
  })));
});
self.addEventListener('notificationclick',e=>{
  e.notification.close();
  e.waitUntil(clients.matchAll({type:'window',includeUncontrolled:true}).then(list=>{
    for(const client of list){if('focus' in client)return client.focus();}
    return clients.openWindow('/');
  }));
});
