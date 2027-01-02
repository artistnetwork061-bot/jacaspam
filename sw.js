// Jacaspam 1.3.11 — cached public shell, owner-bound push state and device diagnostics.
const CACHE='jacaspam-shell-v1.3.11',V='1.3.11';
const SHELL=['index.html','Admin.html','styles.css?v='+V,'app.js?v='+V,'config.js?v='+V,'manifest.webmanifest','icon-192.png','icon-512.png','iphone-install.gif'];
const here=s=>new URL(s,self.registration.scope).href,shellURLs=new Set(SHELL.map(here));
const covers=new Set(['trading','computer','english','tax','hha','pca','cpr','payment'].map(c=>here('cover-'+c+'.webp')));
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const c=await caches.open(CACHE);await c.addAll(SHELL.map(s=>new Request(here(s),{cache:'reload'})));
 const config=await (await c.match(here('config.js?v='+V))).text();
 const pages=await Promise.all(['index.html','Admin.html'].map(async n=>await (await c.match(here(n))).text()));
 if(!config.includes("VERSION: '"+V+"'")||pages.some(p=>!p.includes('app.js?v='+V)||!p.includes('config.js?v='+V)))throw Error('Published app version is not synchronized');
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith('jacaspam-shell-')&&k!==CACHE&&k!=='jacaspam-shell-v1.3.5'&&k!=='jacaspam-shell-v1.3.4'&&k!=='jacaspam-shell-v1.3.3'&&k!=='jacaspam-shell-v1.3.2'&&k!=='jacaspam-shell-v1.3.1'&&k!=='jacaspam-shell-v1.2.2'&&k!=='jacaspam-shell-v1.1.2')await caches.delete(k);await self.clients.claim();})()));
self.addEventListener('fetch',e=>{
 const req=e.request,url=new URL(req.url);
 if(req.method!=='GET'||url.origin!==new URL(self.registration.scope).origin||!url.href.startsWith(self.registration.scope))return;
 // Cached synchronized version first, with network fallback only when cache is missing.
 const relative=url.pathname.slice(new URL(self.registration.scope).pathname.length);
 if(req.mode==='navigate'&&['','index.html','Admin.html'].includes(relative)){
  const canonical=here(relative==='Admin.html'?'Admin.html':'index.html');
  e.respondWith((async()=>{const cache=await caches.open(CACHE),cached=await cache.match(canonical);if(cached)return cached;return fetch(req,{cache:'no-store'});})());return;
 }
 if(shellURLs.has(req.url)||covers.has(req.url))e.respondWith((async()=>{const cache=await caches.open(CACHE),cached=await cache.match(req);if(cached)return cached;const res=await fetch(req,{cache:'no-store'});if(res.ok)await cache.put(req,res.clone());return res;})());
});
const validCount=n=>Number.isSafeInteger(n)&&n>=0,validOwner=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x),validId=x=>typeof x==='string'&&/^[a-f0-9]{32}$/.test(x);
let dbPromise,memory=null,tasks=Promise.resolve();
function queue(fn){const n=tasks.then(fn,fn);tasks=n.catch(()=>{});return n;}
function timeLimit(p,ms=800){let timer;return Promise.race([p,new Promise((_,reject)=>timer=setTimeout(()=>reject(Error('Storage busy')),ms))]).finally(()=>clearTimeout(timer));}
function db(){if(!dbPromise)dbPromise=new Promise((resolve,reject)=>{const r=indexedDB.open('jacaspam-push-v121',1);r.onupgradeneeded=()=>r.result.createObjectStore('state');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);r.onblocked=()=>reject(Error('Storage blocked'));});return dbPromise;}
async function state(value){if(value!==undefined)memory=value;try{const d=await timeLimit(db());const v=await timeLimit(new Promise((resolve,reject)=>{const t=d.transaction('state',value===undefined?'readonly':'readwrite'),store=t.objectStore('state'),key=self.registration.scope,r=value===undefined?store.get(key):store.put(value,key);t.oncomplete=()=>resolve(value===undefined?r.result:value);t.onerror=()=>reject(t.error);t.onabort=()=>reject(t.error);}));if(v!==undefined)memory=v;return value===undefined?(v||memory):value;}catch{return memory;}}
function freshId(){return crypto.randomUUID().replace(/-/g,'');}
async function updateBadge(n){if(validCount(n)){try{if(n)await self.navigator?.setAppBadge?.(n);else await self.navigator?.clearAppBadge?.();}catch{}}}
async function reconcile(s,clear=false){try{const keep=new Set(s.ids||[]);for(const n of await self.registration.getNotifications()){if(!n.tag?.startsWith('jacaspam-'))continue;const id=n.data?.eventId;if(clear||(!n.data?.test&&(s.count===0||(s.complete&&(!id||!keep.has(id))))))n.close();}}catch{}}
function safeSource(e){try{const u=new URL(e.source.url),scope=new URL(self.registration.scope);return u.origin===scope.origin&&u.pathname.startsWith(scope.pathname);}catch{return false;}}
async function wake(){try{for(const page of await self.clients.matchAll({type:'window',includeUncontrolled:true}))if(page.url.startsWith(self.registration.scope))page.postMessage({type:'JACASPAM_PUSH'});}catch{}}
self.addEventListener('message',e=>{
 if(!safeSource(e))return;
 if(e.data==='SKIP_WAITING'){e.waitUntil(self.skipWaiting());return;}
 const m=e.data;if(!m)return;if(m.type==='JACASPAM_VERSION'){e.ports?.[0]?.postMessage({version:V});return;}
 if(m.type==='JACASPAM_DIAGNOSTIC'){e.waitUntil(queue(async()=>{const old=await state();e.ports?.[0]?.postMessage({version:V,last:old?.last||null,bound:!!old?.boundOwner,signedOut:old?.signedOut===true,count:old?.count??null});}));return;}
 if(m.type==='JACASPAM_PUSH_BIND'&&validOwner(m.owner)){
  e.waitUntil(queue(async()=>{const old=await state(),same=old?.owner===m.owner;const next={...(same?old:{}),owner:m.owner,boundOwner:m.owner,signedOut:false,last:same?old?.last:null};if(!same)await reconcile({count:0},true);await state(next);}));return;
 }
 if(m.type==='JACASPAM_BADGE_CLEAR'){
  e.waitUntil(queue(async()=>{const old=await state();if(old?.boundOwner&&m.owner!==old.boundOwner)return;await state({owner:old?.owner,boundOwner:old?.boundOwner,signedOut:true,last:old?.last});await Promise.all([updateBadge(0),reconcile({count:0},true)]);}));return;
 }
 if(m.type!=='JACASPAM_BADGE_SNAPSHOT'||!validOwner(m.owner)||!validCount(m.count)||!Array.isArray(m.ids)||!Number.isFinite(m.at))return;
 e.waitUntil(queue(async()=>{const old=await state(),same=old?.owner===m.owner;if(old?.boundOwner&&old.boundOwner!==m.owner)return;if(same&&old.at>m.at)return;
  const ids=m.ids.filter(validId).slice(0,1500),complete=m.complete===true&&ids.length===m.count,next={owner:m.owner,boundOwner:old?.boundOwner,signedOut:false,count:m.count,ids,complete,at:m.at,seen:same?(old.seen||[]):[],last:old?.last};
  await state(next);await Promise.all([updateBadge(next.count),reconcile(next)]);
 }));
});
self.addEventListener('push',e=>e.waitUntil(queue(async()=>{
 let p={};try{p=e.data?.json()||{};}catch{}
 const old=await state()||{},id=validId(p.eventId)?p.eventId:freshId(),at=Date.now();
 const log=async(result,next=old)=>state({...next,last:{at,result,event:id.slice(0,8),test:p.test===true}});
 if(old.signedOut){await log('Ignored: device signed out');return;}
 if(Number.isFinite(p.expires)&&p.expires<at){await log('Ignored: expired event');return;}
 // Only an explicit, successfully registered subscription binds the worker to an account.
 if(validOwner(p.owner)&&old.boundOwner&&p.owner!==old.boundOwner){await log('Ignored: different registered account');return;}
 const target=p.target==='Admin.html'?'Admin.html':'index.html',url=here(target);
 const tracked=!p.test&&validOwner(p.owner)&&validCount(p.unreadCount)&&Number.isFinite(p.eventAt);
 let count=validCount(p.unreadCount)?p.unreadCount:null,next={...old};
 if(tracked){
  const same=old.owner===p.owner,late=same&&Number.isFinite(old.at)&&old.at>=p.eventAt;
  if(same&&(old.seen||[]).includes(id)){await log('Ignored: duplicate event');return;}
  if(late&&old.complete&&!old.ids.includes(id)){await log('Ignored: message already read');return;}
  if(late)count=old.count;
  next={...old,owner:p.owner,count,at:late?old.at:p.eventAt,ids:late?old.ids:[],complete:!!(late&&old.complete),seen:[...(same?old.seen||[]:[]),id].slice(-300)};
 }
 const body=p.test?'Test notification':count===null?'You have a new message.':count===1?'You have 1 unread message.':'You have '+count+' unread messages.';
 try{
  if(p.test||count===null||count>0){
   await self.registration.showNotification('Jacaspam',{body,icon:here('icon-192.png'),badge:here('icon-192.png'),tag:'jacaspam-'+target+'-'+id,silent:false,renotify:false,data:{url,eventId:id,test:!!p.test}});
   await log('Notification displayed (sound requested)',next);
  }else await log('Ignored: no unread messages',next);
 }catch{await log('Received, but display failed',next);}
 await Promise.all([wake(),!p.test&&count!==null?updateBadge(count):Promise.resolve()]);
})));
self.addEventListener('pushsubscriptionchange',e=>e.waitUntil(queue(async()=>{const old=await state();await state({...old,last:{at:Date.now(),result:'Subscription changed — open app and repair notifications'}});await wake();})));
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil((async()=>{const target=e.notification.data?.url===here('Admin.html')?'Admin.html':'index.html',url=here(target);const pages=await self.clients.matchAll({type:'window',includeUncontrolled:true});const page=pages.find(p=>p.url===url||(target==='index.html'&&p.url===self.registration.scope));if(page)await page.focus();else await self.clients.openWindow(url);})());});
