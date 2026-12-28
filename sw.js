const CACHE='jacaspam-shell-v1.1';
const SHELL=['./index.html','./Admin.html','./styles.css','./app.js','./config.js','./manifest.webmanifest','./icon-192.png','./icon-512.png','./iphone-install.gif'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL))));
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith('jacaspam-shell-')&&k!==CACHE)await caches.delete(k);await self.clients.claim();})()));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin||new URL(e.request.url).pathname.endsWith('/api'))return;if(e.request.mode==='navigate'||SHELL.some(s=>new URL(s,self.registration.scope).href===e.request.url)){e.respondWith(fetch(e.request).then(r=>{if(r.ok){let copy=r.clone();caches.open(CACHE).then(c=>c.put(e.request,copy));}return r;}).catch(async()=>await caches.match(e.request)|| (e.request.mode==='navigate'?await caches.match(new URL('index.html',self.registration.scope).href):Response.error())));}});
self.addEventListener('message',e=>{if(e.data==='SKIP_WAITING')self.skipWaiting();});
self.addEventListener('push',e=>e.waitUntil((async()=>{
 let payload={};try{payload=e.data?.json()||{};}catch{}
 const target=payload.target==='Admin.html'?'Admin.html':'index.html';
 const url=new URL(target,self.registration.scope).href;
 await self.registration.showNotification('Jacaspam',{body:'You have a new message or update.',icon:new URL('icon-192.png',self.registration.scope).href,badge:new URL('icon-192.png',self.registration.scope).href,tag:'jacaspam-'+target,renotify:true,data:{url}});
 const pages=await self.clients.matchAll({type:'window',includeUncontrolled:true});for(const page of pages)if(page.url.startsWith(self.registration.scope))page.postMessage({type:'JACASPAM_PUSH'});
})()));
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil((async()=>{const target=e.notification.data?.url===new URL('Admin.html',self.registration.scope).href?'Admin.html':'index.html',url=new URL(target,self.registration.scope).href;const pages=await self.clients.matchAll({type:'window',includeUncontrolled:true});const page=pages.find(p=>p.url===url||(target==='index.html'&&p.url===self.registration.scope));if(page)await page.focus();else await self.clients.openWindow(url);})());});
