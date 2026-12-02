const V='wadhkur-v8';
const FILES=['./','index.html','app.js','prayer.js','night.js','data.js','quran.js','adhkar.js','fiqh.js','manifest.webmanifest','AmiriQuran.ttf','icon-192.png','icon-512.png','logo.png','privacy.html','na-01.js','na-02.js','na-03.js','na-04.js','na-05.js','na-06.js','na-07.js','na-08.js','na-09.js','na-10.js','na-11.js','na-12.js','na-13.js','na-14.js','na-15.js','na-16.js','na-17.js','na-18.js','na-19.js','na-20.js','na-21.js'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim()).then(()=>self.clients.matchAll({type:'window'})).then(cs=>cs.forEach(c=>{try{c.navigate(c.url)}catch(_){}})))});
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(u.origin!==location.origin)return;
e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(r=>r||fetch(e.request)))});
