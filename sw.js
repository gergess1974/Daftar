/* دفتر الإيرادات — عامل الخدمة v6
   - يحفظ نسخة كاملة من التطبيق ليُفتح بدون إنترنت حتى بعد إغلاقه.
   - لا يمسح إلا مخازنه (البادئة daftar-) فلا يتعارض مع التطبيقات الأخرى على نفس النطاق. */
var PREFIX='daftar-';
var V=PREFIX+'v6';
var SHELL=['./','./index.html','./manifest.webmanifest','./icon-192.png','./icon-180.png','./icon-512.png'];

function fill(cache){
  return Promise.all(SHELL.map(function(f){
    return fetch(new Request(f,{cache:'reload'})).then(function(r){
      if(r && (r.ok || r.type==='opaque')) return cache.put(f, r).catch(function(){});
    }).catch(function(){});
  }));
}
self.addEventListener('install',function(e){
  self.skipWaiting();
  e.waitUntil(caches.open(V).then(fill));
});
self.addEventListener('activate',function(e){
  e.waitUntil(caches.keys().then(function(ks){
    return Promise.all(ks.filter(function(k){return k.indexOf(PREFIX)===0 && k!==V}).map(function(k){return caches.delete(k)}));
  }).then(function(){ return self.clients.claim(); }));
});
self.addEventListener('message',function(e){
  if(e.data && e.data.type==='warm'){ e.waitUntil(caches.open(V).then(fill)); }
});
function shell(){
  return caches.match('./index.html',{ignoreSearch:true}).then(function(h){
    if(h) return h;
    return caches.match('./',{ignoreSearch:true}).then(function(h2){
      if(h2) return h2;
      return caches.keys().then(function(ks){
        return Promise.all(ks.filter(function(k){return k.indexOf(PREFIX)===0}).map(function(k){
          return caches.open(k).then(function(c){ return c.match('index.html',{ignoreSearch:true}); });
        }));
      }).then(function(rs){ for(var i=0;i<rs.length;i++) if(rs[i]) return rs[i]; return null; });
    });
  });
}
function offlinePage(){
  var h='<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8">'+
   '<meta name="viewport" content="width=device-width,initial-scale=1"><title>دفتر الإيرادات</title></head>'+
   '<body style="font-family:Tahoma,Arial,sans-serif;background:#eef1f5;color:#111;padding:24px;line-height:1.9">'+
   '<h2 style="color:#1f4e79">التطبيق لم يجهّز نسخته بعد</h2>'+
   '<p>افتح التطبيق مرة واحدة والإنترنت متصل، ثم يعمل بعد ذلك بدون إنترنت.</p>'+
   '<button onclick="location.reload()" style="padding:12px 18px;font-size:17px;border:0;border-radius:8px;background:#1f4e79;color:#fff">إعادة المحاولة</button>'+
   '</body></html>';
  return new Response(h,{status:200,headers:{'Content-Type':'text/html; charset=utf-8'}});
}
self.addEventListener('fetch',function(e){
  var req=e.request;
  if(req.method!=='GET') return;
  if(req.mode==='navigate'){
    e.respondWith(new Promise(function(resolve){
      var settled=false;
      var timer=setTimeout(function(){ if(settled) return; settled=true; shell().then(function(h){ resolve(h||offlinePage()); }); },3500);
      fetch(req).then(function(res){
        if(res && res.ok){
          var cp=res.clone();
          caches.open(V).then(function(c){ c.put('./index.html',cp).catch(function(){}) });
        }
        if(settled) return; settled=true; clearTimeout(timer); resolve(res);
      }).catch(function(){
        if(settled) return; settled=true; clearTimeout(timer); shell().then(function(h){ resolve(h||offlinePage()); });
      });
    }));
    return;
  }
  e.respondWith(caches.match(req,{ignoreSearch:true}).then(function(hit){
    if(hit){
      fetch(req).then(function(n){
        if(n && n.ok){ var cp=n.clone(); caches.open(V).then(function(c){ c.put(req,cp).catch(function(){}) }); }
      }).catch(function(){});
      return hit;
    }
    return fetch(req).then(function(res){
      if(res && res.ok){ var cp=res.clone(); caches.open(V).then(function(c){ c.put(req,cp).catch(function(){}) }); }
      return res;
    }).catch(function(){ return new Response('',{status:504,statusText:'offline'}); });
  }));
});
