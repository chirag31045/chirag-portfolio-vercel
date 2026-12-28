const CACHE='portfolio-static-v41';
self.addEventListener('install',e=>{e.waitUntil((async()=>{const c=await caches.open(CACHE);await c.addAll(['/','/manifest.webmanifest','/portfolio-icon.svg','/portfolio-192.png','/portfolio-512.png']);const shell=await c.match('/');const html=await shell.text();const assets=[...new Set([...html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)].map(x=>x[1]))];if(assets.length)await c.addAll(assets);await self.skipWaiting()})().catch(()=>{}))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('portfolio-static-')&&k!==CACHE).map(k=>caches.delete(k)))));self.clients.claim()});
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==self.location.origin||/^\/(api|admin|client)(\/|$)/.test(u.pathname))return;
 if(u.pathname.startsWith('/assets/')||['/manifest.webmanifest','/portfolio-icon.svg','/portfolio-192.png','/portfolio-512.png'].includes(u.pathname)){e.respondWith(caches.match(e.request).then(c=>c||fetch(e.request).then(r=>{if(r.ok)caches.open(CACHE).then(cache=>cache.put(e.request,r.clone()));return r})));return}
 if(e.request.mode==='navigate'&&(u.pathname==='/'||u.pathname.startsWith('/page/')))e.respondWith(fetch(e.request).then(r=>{if(r.ok&&u.pathname==='/')caches.open(CACHE).then(c=>c.put('/',r.clone()));return r}).catch(()=>caches.match('/').then(r=>r||Response.error())));
});
self.addEventListener('push',e=>{let v={title:'Portfolio update',message:'Open the portfolio to see updates.'};try{v={...v,...e.data.json()}}catch{}e.waitUntil(self.registration.showNotification(String(v.title).slice(0,80),{body:String(v.message).slice(0,250),icon:'/portfolio-icon.svg',data:{url:'/'}}))});
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(self.clients.openWindow('/'))});
