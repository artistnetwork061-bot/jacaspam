// Jacaspam 1.1.2 — cache public assets only; private chat stays on the authenticated API.
const CACHE='jacaspam-shell-v1.1.2', V='1.1.2';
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
// Adapted from the recovered JacaspamNet 7.0.15 unread-state design.
// This app persists only opaque IDs/counts; never message contents, credentials or contacts.
const validCount=n=>Number.isSafeInteger(n)&&n>=0,validOwner=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x),validId=x=>typeof x==='string'&&/^[a-f0-9]{32}$/.test(x);
let dbPromise,memory=null,tasks=Promise.resolve();
function queue(fn){const n=tasks.then(fn,fn);tasks=n.catch(()=>{});return n;}
function db(){if(!dbPromise)dbPromise=new Promise((resolve,reject)=>{const r=indexedDB.open('jacaspam-unread-v1',1);r.onupgradeneeded=()=>r.result.createObjectStore('state');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});return dbPromise;}
async function state(value){if(value!==undefined)memory=value;try{const d=await db();return await new Promise((resolve,reject)=>{const t=d.transaction('state',value===undefined?'readonly':'readwrite'),store=t.objectStore('state'),r=value===undefined?store.get('current'):store.put(value,'current');t.oncomplete=()=>resolve(value===undefined?r.result:value);t.onerror=()=>reject(t.error);t.onabort=()=>reject(t.error);});}catch{return memory;}}
function freshId(){return crypto.randomUUID().replace(/-/g,'');}
async function updateBadge(n){if(validCount(n)){try{if(n)await self.navigator?.setAppBadge?.(n);else await self.navigator?.clearAppBadge?.();}catch{}}}
async function reconcile(s,clear=false){try{const keep=new Set(s.ids||[]);for(const n of await self.registration.getNotifications()){if(!n.tag?.startsWith('jacaspam-'))continue;const id=n.data?.eventId;if(clear||s.count===0||(!n.data?.test&&s.complete&&(!id||!keep.has(id))))n.close();}}catch{}}
self.addEventListener('message',e=>{
 if(e.data==='SKIP_WAITING'){self.skipWaiting();return;}
 const m=e.data;if(!m||!e.source?.url||!e.source.url.startsWith(self.registration.scope))return;
 if(m.type==='JACASPAM_BADGE_CLEAR'){e.waitUntil(queue(async()=>{await state({signedOut:true});await Promise.all([updateBadge(0),reconcile({count:0},true)]);}));return;}
 if(m.type!=='JACASPAM_BADGE_SNAPSHOT'||!validOwner(m.owner)||!validCount(m.count)||!Array.isArray(m.ids)||!Number.isFinite(m.at))return;
 e.waitUntil(queue(async()=>{const old=await state(),same=old?.owner===m.owner;if(same&&old.at>m.at)return;
 if(old?.owner&&!same)await reconcile({count:0},true);
 const ids=m.ids.filter(validId).slice(0,1500),complete=m.complete===true&&ids.length===m.count,next={owner:m.owner,count:m.count,ids,complete,at:m.at,seen:same?(old.seen||[]):[]};
 await state(next);await Promise.all([updateBadge(next.count),reconcile(next)]);
 }));
});
self.addEventListener('push',e=>e.waitUntil(queue(async()=>{
 let p={};try{p=e.data?.json()||{};}catch{}
 const old=await state();if(old?.signedOut)return;
 if(Number.isFinite(p.expires)&&p.expires<Date.now())return;
 if(validOwner(p.owner)&&old?.owner&&p.owner!==old.owner)return;
 const target=p.target==='Admin.html'?'Admin.html':'index.html',url=new URL(target,self.registration.scope).href,id=validId(p.eventId)?p.eventId:freshId();
 const tracked=!p.test&&validOwner(p.owner)&&validCount(p.unreadCount)&&Number.isFinite(p.eventAt);
 let count=validCount(p.unreadCount)?p.unreadCount:null;
 if(tracked){
  const same=old?.owner===p.owner,late=same&&old.at>=p.eventAt;
  if(same&&(old.seen||[]).includes(id))return;
  if(late&&old.complete&&!old.ids.includes(id))return;
  if(late)count=old.count;
  const next={owner:p.owner,count,at:late?old.at:p.eventAt,ids:late?old.ids:[],complete:!!(late&&old.complete),seen:[...(same?old.seen||[]:[]),id].slice(-300)};
  await state(next);
 }
 const wake=self.clients.matchAll({type:'window',includeUncontrolled:true}).then(pages=>{for(const page of pages)if(page.url.startsWith(self.registration.scope))page.postMessage({type:'JACASPAM_PUSH'});}).catch(()=>{});
 const body=p.test?'Test notification':count===null?'You have a new message.':count===1?'You have 1 unread message.':'You have '+count+' unread messages.';
 const show=(p.test||count===null||count>0)?self.registration.showNotification('Jacaspam',{body,icon:new URL('icon-192.png',self.registration.scope).href,badge:new URL('icon-192.png',self.registration.scope).href,tag:'jacaspam-'+target+'-'+id,silent:false,renotify:false,data:{url,eventId:id,test:!!p.test}}):Promise.resolve();
 await Promise.all([wake,show,!p.test&&count!==null?updateBadge(count):Promise.resolve()]);
})));
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil((async()=>{const target=e.notification.data?.url===new URL('Admin.html',self.registration.scope).href?'Admin.html':'index.html',url=new URL(target,self.registration.scope).href;const pages=await self.clients.matchAll({type:'window',includeUncontrolled:true});const page=pages.find(p=>p.url===url||(target==='index.html'&&p.url===self.registration.scope));if(page)await page.focus();else await self.clients.openWindow(url);})());});
