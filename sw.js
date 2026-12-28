// Jacaspam 1.1.1 — cache public assets only; private chat stays on the authenticated API.
const CACHE='jacaspam-shell-v1.1.1', V='1.1.1';
const SHELL=['./index.html','./Admin.html','./styles.css?v='+V,'./app.js?v='+V,'./config.js?v='+V,'./manifest.webmanifest','./icon-192.png','./icon-512.png','./iphone-install.gif'];
const shellURLs=new Set(SHELL.map(s=>new URL(s,self.registration.scope).href));
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL.map(s=>new Request(new URL(s,self.registration.scope).href,{cache:'reload'}))))));
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith('jacaspam-shell-')&&k!==CACHE)await caches.delete(k);await self.clients.claim();})()));
self.addEventListener('fetch',e=>{
 const req=e.request,url=new URL(req.url);if(req.method!=='GET'||url.origin!==location.origin||!url.href.startsWith(self.registration.scope))return;
 // Navigations request current HTML, with a bounded network wait and a public-shell offline fallback.
 if(req.mode==='navigate'){
  const canonical=new URL(url.pathname.endsWith('/Admin.html')?'Admin.html':'index.html',self.registration.scope).href;
  e.respondWith((async()=>{try{const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),7000);let res;try{res=await fetch(req,{cache:'no-store',signal:controller.signal});}finally{clearTimeout(timer);}if(res.ok){const cache=await caches.open(CACHE);await cache.put(canonical,res.clone());return res;}}catch{}return (await caches.match(canonical))||Response.error();})());return;
 }
 if(shellURLs.has(req.url))e.respondWith((async()=>{const cache=await caches.open(CACHE),cached=await cache.match(req);if(cached)return cached;const res=await fetch(req,{cache:'no-store'});if(res.ok)await cache.put(req,res.clone());return res;})());
});
self.addEventListener('message',e=>{if(e.data==='SKIP_WAITING')self.skipWaiting();});
function freshId(){return typeof crypto.randomUUID==='function'?crypto.randomUUID():Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('');}
async function updateBadge(n){if(Number.isSafeInteger(n)&&n>=0&&typeof self.navigator?.setAppBadge==='function'){try{if(n)await self.navigator.setAppBadge(n);else await self.navigator.clearAppBadge();}catch{}}}
self.addEventListener('push',e=>e.waitUntil((async()=>{
 let payload={};try{payload=e.data?.json()||{};}catch{}
 const target=payload.target==='Admin.html'?'Admin.html':'index.html',url=new URL(target,self.registration.scope).href;
 // Each real event gets its own tray entry. Android launchers derive badges from outstanding notifications.
 const id=typeof payload.eventId==='string'&&/^[a-zA-Z0-9-]{16,64}$/.test(payload.eventId)?payload.eventId:freshId();
 const tag='jacaspam-'+target+'-'+id;
 await self.registration.showNotification('Jacaspam',{body:payload.test?'Test notification':'You have a new message or update.',icon:new URL('icon-192.png',self.registration.scope).href,badge:new URL('icon-192.png',self.registration.scope).href,tag,silent:false,renotify:false,data:{url}});
 if(!payload.test)await updateBadge(payload.unreadCount);
 const pages=await self.clients.matchAll({type:'window',includeUncontrolled:true});for(const page of pages)if(page.url.startsWith(self.registration.scope))page.postMessage({type:'JACASPAM_PUSH'});
})()));
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil((async()=>{const target=e.notification.data?.url===new URL('Admin.html',self.registration.scope).href?'Admin.html':'index.html',url=new URL(target,self.registration.scope).href;const pages=await self.clients.matchAll({type:'window',includeUncontrolled:true});const page=pages.find(p=>p.url===url||(target==='index.html'&&p.url===self.registration.scope));if(page)await page.focus();else await self.clients.openWindow(url);})());});
