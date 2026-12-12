/* مخزن هذا التطبيق وحده: البادئة daftar- تمنع مسح مخازن التطبيقات الأخرى على نفس النطاق */
var PREFIX='daftar-';
var V=PREFIX+'v4';
var FILES=['./','./index.html','./manifest.webmanifest'];
self.addEventListener('install',function(e){self.skipWaiting();e.waitUntil(caches.open(V).then(function(c){return c.addAll(FILES)}))});
self.addEventListener('activate',function(e){e.waitUntil(caches.keys().then(function(ks){return Promise.all(ks.filter(function(k){return k.indexOf(PREFIX)===0&&k!==V}).map(function(k){return caches.delete(k)}))}).then(function(){return self.clients.claim()}))});
self.addEventListener('fetch',function(e){if(e.request.method!=='GET')return;
 e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(function(r){
  var net=fetch(e.request).then(function(n){if(n&&n.ok){var cp=n.clone();caches.open(V).then(function(c){c.put(e.request,cp)})}return n}).catch(function(){return r});
  return r||net}))});
