// Roll Rush offline worker. Files are kept in IndexedDB, not Cache Storage,
// because the site root worker deletes every other cache when it updates.
var VER='rollrush-v2';
var FILES=['./','./index.html','./manifest.webmanifest','./icon.svg'];
function abs(u){return new URL(u,self.registration.scope).href}
function db(){return new Promise(function(res,rej){var q=indexedDB.open('rollrush-offline',1);q.onupgradeneeded=function(){q.result.createObjectStore('f')};q.onsuccess=function(){res(q.result)};q.onerror=function(){rej(q.error)}})}
function put(url,rec){return db().then(function(d){return new Promise(function(res,rej){var t=d.transaction('f','readwrite');t.objectStore('f').put(rec,url);t.oncomplete=function(){res()};t.onerror=function(){rej(t.error)}})})}
function get(url){return db().then(function(d){return new Promise(function(res,rej){var q=d.transaction('f').objectStore('f').get(url);q.onsuccess=function(){res(q.result)};q.onerror=function(){rej(q.error)}})})}
function grab(url){return fetch(url,{cache:'no-store'}).then(function(r){if(!r.ok)throw new Error('bad');var ct=r.headers.get('content-type')||'text/html';return r.arrayBuffer().then(function(b){return put(url,{b:b,t:ct}).then(function(){return {b:b,t:ct}})})})}
function key(req){var u=new URL(req.url);u.search='';u.hash='';var s=u.href;return s===abs('./')||s===abs('.')?abs('./index.html'):s}
self.addEventListener('install',function(e){self.skipWaiting();e.waitUntil(Promise.all(FILES.map(function(f){return grab(abs(f===('./')?'./index.html':f))})))});
self.addEventListener('activate',function(e){e.waitUntil(self.clients.claim())});
self.addEventListener('fetch',function(e){
 var req=e.request;if(req.method!=='GET')return;
 var u=new URL(req.url);if(u.origin!==location.origin||u.href.indexOf(self.registration.scope)!==0)return;
 var k=key(req);
 e.respondWith(get(k).then(function(rec){
  if(rec){grab(k).catch(function(){});return new Response(rec.b,{headers:{'content-type':rec.t}})}
  return grab(k).then(function(r){return new Response(r.b,{headers:{'content-type':r.t}})}).catch(function(){return fetch(req)});
 }).catch(function(){return fetch(req)}));
});
