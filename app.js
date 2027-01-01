'use strict';
const $=id=>document.getElementById(id), app=$('app'), modal=$('modalRoot'), ADMIN=document.body.dataset.admin==='true', CONFIG=window.JACASPAM_CONFIG||{}, API=CONFIG.API_URL||'./api', KEY='jacaspam-v1-'+(ADMIN?'admin':'member'), storage=ADMIN?sessionStorage:localStorage;
const h=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const P={health:'M8 3h8v5h5v8h-5v5H8v-5H3V8h5z',heart:'M20 9c0 5-8 10-8 10S4 14 4 9a4 4 0 0 1 8-1 4 4 0 0 1 8 1zM4 12h4l2-3 3 6 2-3h5',chat:'M4 4h16v12H9l-5 4V4z',chart:'M3 3v18h18M7 12v5m4-10v10m4-7v7m4-13v13',card:'M3 5h18v14H3zM3 10h18M6 15h4',school:'M2 9l10-5 10 5-10 5zM6 11v6c4 3 8 3 12 0v-6',computer:'M4 4h16v12H4zM2 20h20',tax:'M6 3h9l3 3v15H6zM9 10h6m-6 4h6m-6 4h4',user:'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21v-2a8 8 0 0 1 16 0v2',bell:'M18 8a6 6 0 0 0-12 0c0 7-2 7-2 9h16c0-2-2-2-2-9zM10 21h4',globe:'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM2 12h20M12 2c-6 6-6 14 0 20m0-20c6 6 6 14 0 20',more:'M12 5h.01M12 12h.01M12 19h.01',clip:'M8 13l6-6a3 3 0 0 1 4 4l-8 8a5 5 0 0 1-7-7l9-9',send:'M3 3l18 9-18 9 4-9-4-9zm4 9h14',refresh:'M20 11a8 8 0 1 0-2 6m2-13v7h-7',back:'M20 12H4m7-7-7 7 7 7'};
const icon=n=>`<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="${P[n]||P.chat}"/></svg>`;
const langNames={en:'English',ht:'Kreyòl Ayisyen',fr:'Français',es:'Español'};
const words={en:['Welcome','Chats','Trading Class','Payment','English Class','Computer Skills','Tax Services','Profile','Notifications','Type a message…','Sign In','Create Account','First name','Last name','Email address','Phone number','Password','Sign out','Save','Welcome to Jacaspam','Website','Book appointment','Mailing address','Client Intake & Interview','Not configured yet','Install Jacaspam','Add Jacaspam to your home screen.','Install','Not now','Enable Notifications','Receive messages, announcements and reminders from Jacaspam.','Got it'],ht:['Byenveni','Mesaj','Klas Trading','Peman','Klas Anglè','Konpetans Enfòmatik','Sèvis Taks','Pwofil','Notifikasyon','Ekri yon mesaj…','Konekte','Kreye Kont','Prenon','Non fanmi','Adrès imèl','Nimewo telefòn','Modpas','Dekonekte','Anrejistre','Byenveni nan Jacaspam','Sit entènèt','Pran randevou','Adrès postal','Fòm Enfòmasyon ak Entèvyou Kliyan','Poko konfigire','Enstale Jacaspam','Ajoute Jacaspam sou ekran lakay ou.','Enstale','Poko kounye a','Aktive Notifikasyon','Resevwa mesaj, anons ak rapèl Jacaspam.','Mwen konprann'],fr:['Bienvenue','Messages','Cours de trading','Paiement','Cours d’anglais','Compétences informatiques','Services fiscaux','Profil','Notifications','Écrivez un message…','Connexion','Créer un compte','Prénom','Nom','Adresse e-mail','Téléphone','Mot de passe','Déconnexion','Enregistrer','Bienvenue sur Jacaspam','Site web','Prendre rendez-vous','Adresse postale','Formulaire client et entretien','Pas encore configuré','Installer Jacaspam','Ajoutez Jacaspam à votre écran d’accueil.','Installer','Pas maintenant','Activer les notifications','Recevez les messages, annonces et rappels de Jacaspam.','Compris'],es:['Bienvenido','Chats','Clase de trading','Pago','Clase de inglés','Habilidades informáticas','Servicios fiscales','Perfil','Notificaciones','Escribe un mensaje…','Iniciar sesión','Crear cuenta','Nombre','Apellido','Correo electrónico','Teléfono','Contraseña','Cerrar sesión','Guardar','Bienvenido a Jacaspam','Sitio web','Reservar cita','Dirección postal','Formulario y entrevista del cliente','Aún no configurado','Instalar Jacaspam','Añade Jacaspam a tu pantalla de inicio.','Instalar','Ahora no','Activar notificaciones','Recibe mensajes, anuncios y recordatorios de Jacaspam.','Entendido']};
let lang=localStorage.getItem('jacaspam-language')||'en', token=storage.getItem(KEY)||'', user=null, links={}, vapid='', tab='chat', member='', chat=[], overview=null, reply=null, editing=null, upload=null, installEvent=null, reg=false, pollBusy=false, actionBusy=false, toastTimer, notificationCount=0, updateMark=null, lastPoll=0, chatSignature='', dismissedInstall=false, dismissedPush=false, chatEpoch=0, lastMeta=0, nextPoll=0, pushRegistered='', outbox=new Map(),chatLoaded=false,chatError='',legacyChat=false,hydrating=false,refreshing=false,updatePending=false,forceCheckQueued=false,badgeSnapshot=null,resetToken='';
// Member-only last known chat, encrypted using the existing random session token.
// Stores no password, file bytes or additional bearer token. Cleared at sign-out/reset.
const CACHE_KEY='jacaspam-member-history-v1';const deleting=new Map();let pushEnrollment=null,subscriptionSave=null;
let lastBuildCheck=0,confirmedMark=0;
let cacheGeneration=0,needsHydrate=true,backendVersion='',workerVersion='',readTimer=0,reading=false,lastPushSave=0,lastCacheSig='',lastCacheAt=0;
function chatValid(rows){return Array.isArray(rows)&&rows.length<=150&&rows.every(m=>m&&typeof m.id==='string'&&['member','support'].includes(m.sender)&&Number.isFinite(m.at));}
async function cacheKey(session){const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('jacaspam-member-cache-v1\0'+session));return crypto.subtle.importKey('raw',digest,'AES-GCM',false,['encrypt','decrypt']);}
function encode64(bytes){let x='';for(let i=0;i<bytes.length;i+=8192)x+=String.fromCharCode(...bytes.subarray(i,i+8192));return btoa(x);}
function decode64(x){return Uint8Array.from(atob(x),c=>c.charCodeAt(0));}
async function saveMemberCache(){
 if(ADMIN||!user||!token||!chatLoaded||!chatValid(chat)||!crypto?.subtle)return;
 const session=token;try{
  const value={at:Date.now(),user:{first:user.first,last:user.last,language:lang,role:'member'},messages:chat.slice(-150),badge:badgeSnapshot};
  const sig=JSON.stringify([value.user,value.messages,value.badge?.owner,value.badge?.count,value.badge?.ids]);if(sig===lastCacheSig&&Date.now()-lastCacheAt<43200000)return;const generation=++cacheGeneration;
  const raw=new TextEncoder().encode(JSON.stringify(value));if(raw.length>1500000)return;
  const iv=crypto.getRandomValues(new Uint8Array(12)),key=await cacheKey(session),encrypted=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,raw);
  if(session===token&&generation===cacheGeneration){localStorage.setItem(CACHE_KEY,JSON.stringify({iv:encode64(iv),data:encode64(new Uint8Array(encrypted))}));lastCacheSig=sig;lastCacheAt=Date.now();}
 }catch{}
}
async function loadMemberCache(){
 if(ADMIN||!token||!crypto?.subtle)return false;const session=token;
 try{const x=JSON.parse(localStorage.getItem(CACHE_KEY)||'null');if(!x||typeof x.data!=='string'||x.data.length>2200000)return false;
 const key=await cacheKey(session),raw=await crypto.subtle.decrypt({name:'AES-GCM',iv:decode64(x.iv)},key,decode64(x.data)),data=JSON.parse(new TextDecoder().decode(raw));
 if(session!==token||!data.user||data.user.role!=='member'||!chatValid(data.messages)||Date.now()-data.at>7*86400000)return false;
 user={...data.user,_cached:true};chat=data.messages;chatLoaded=true;chatError='';lang=user.language||lang;
 // Restore display only; the old badge is not sent back to the service worker as authoritative.
 if(validBadge(data.badge)){notificationCount=data.badge.count;badgeSnapshot=data.badge;}
 renderMember();return true;
 }catch{return false;}
}
function eraseMemberCache(){cacheGeneration++;lastCacheSig='';lastCacheAt=0;if(!ADMIN)try{localStorage.removeItem(CACHE_KEY);}catch{}}
function updateVersionInfo(m){if(m.backendVersion)backendVersion=m.backendVersion;if(m.workerVersion)workerVersion=m.workerVersion;}
function scheduleRead(){clearTimeout(readTimer);if(!user||document.hidden||(!ADMIN&&tab!=='chat')||(ADMIN&&!member))return;readTimer=setTimeout(()=>ackVisible().catch(()=>{}),350);}
async function ackVisible(){
 if(reading||deleting.has(member)||needsHydrate||!user||document.hidden||(!ADMIN&&tab!=='chat')||(ADMIN&&!member))return;
 const box=$('messages');if(!box?.querySelectorAll||!box.getBoundingClientRect)return;
 const frame=box.getBoundingClientRect(),side=ADMIN?'support':'member',wanted=new Set(chat.filter(m=>m.sender!==side&&!m.read).map(m=>m.id));
 const ids=[...box.querySelectorAll('[data-mid]')].filter(el=>{if(!wanted.has(el.dataset.mid))return false;const r=el.getBoundingClientRect();return Math.min(r.bottom,frame.bottom,window.innerHeight||frame.bottom)-Math.max(r.top,frame.top,0)>=Math.min(24,r.height/2)&&r.height>0;}).map(el=>el.dataset.mid);
 if(!ids.length)return;
 reading=true;const session=token,target=member;
 try{const result=await api('readMessages',{...chatData(),ids});if(session!==token||target!==member||!user)return;const marked=new Set(result.marked||[]);chat.forEach(m=>{if(marked.has(m.id))m.read=true;});applyMeta(result);renderMessages();saveMemberCache();}finally{reading=false;}
}
const courseNames={hha:'Home Health Aide (HHA)',pca:'Personal Care Assistant (PCA)',cpr:'Cardiopulmonary Resuscitation (CPR)'};
const t=i=>(words[lang]||words.en)[i];
function toast(s){$('toast').textContent=s;$('toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('show'),4500);}
async function api(action,data={}){
 if(!API||API.includes('YOUR-WORKER'))throw Error('Setup required: enter your Cloudflare Worker URL in config.js.');
 const session=token,controller=new AbortController(),timer=setTimeout(()=>controller.abort(),30000);
 try{
  const res=await fetch(API,{method:'POST',headers:{'Content-Type':'application/json',...(session?{Authorization:'Bearer '+session}:{})},body:JSON.stringify({action,...data}),cache:'no-store',credentials:'omit',signal:controller.signal});
  let r;try{r=await res.json();}catch{throw Error('Server returned an unexpected response. Please retry.');}
  if(!r.ok){if(res.status===401&&session&&session===token&&action!=='login'&&action!=='register'){clearSession();renderAuth();}throw Object.assign(Error(r.error||'Request failed.'),{status:res.status});}
  return r.data;
 }catch(e){if(e.name==='AbortError'||e instanceof TypeError)throw Error(e.name==='AbortError'?'The server took too long to respond. Please retry.':'Network connection unavailable. Please retry.');throw e;}
 finally{clearTimeout(timer);}
}
function renderLoading(message='Restoring your session…',retry=false){
 if(user&&document.querySelector('.shell,.admin-shell'))return;
 app.innerHTML=authLayout(`<div class="auth-content connection-panel"><div class="auth-heading"><h2>${retry?'Connection interrupted':'Welcome back'}</h2><p role="status">${h(message)}</p></div>${retry?'<button class="primary auth-submit" data-act="retryConnection">Retry connection</button>':'<div class="connection-progress" role="status" aria-label="Restoring session"><span></span></div>'}<div class="auth-switch"><button class="auth-secondary" data-act="freshLogin">Return to sign in</button></div></div>`,false);
}
function badgeCount(value){return Number.isSafeInteger(value)&&value>=0?value:null;}
function updateDeviceBadge(n){n=badgeCount(n);if(n===null)return;if(typeof navigator.setAppBadge==='function'){Promise.resolve(n?navigator.setAppBadge(n):navigator.clearAppBadge?.()).catch(()=>{});} }
function validBadge(b){return b&&/^[a-f0-9]{64}$/.test(b.owner||'')&&badgeCount(b.count)!==null&&Number.isFinite(b.at)&&Array.isArray(b.ids);}
function postBadge(message,session=token){if(!navigator.serviceWorker)return false;(async()=>{try{const r=await navigator.serviceWorker.ready;if(session===token)r.active?.postMessage(message);}catch{}})();return true;}
function applyBadgeSnapshot(b,fallback){if(validBadge(b)){if(badgeSnapshot?.owner===b.owner&&badgeSnapshot.at>b.at)return;badgeSnapshot=b;notificationCount=b.count;if(!postBadge({type:'JACASPAM_BADGE_SNAPSHOT',...b}))updateDeviceBadge(b.count);}
 else if(!badgeSnapshot&&badgeCount(fallback)!==null){notificationCount=fallback;updateDeviceBadge(fallback);}}
async function clearDeviceNotifications(clear=true){try{const r=await navigator.serviceWorker?.getRegistration();if(r)for(const n of await r.getNotifications())if(n.tag?.startsWith('jacaspam-'))n.close();}catch{}if(clear){const previousOwner=badgeSnapshot?.owner;badgeSnapshot=null;postBadge({type:'JACASPAM_BADGE_CLEAR',owner:previousOwner});updateDeviceBadge(0);}}
function clearSession(){academyReset();const previousOwner=badgeSnapshot?.owner;eraseMemberCache();clearTimeout(readTimer);needsHydrate=true;token='';user=null;storage.removeItem(KEY);reply=null;editing=null;upload=null;chat=[];chatSignature='';member='';overview=null;chatEpoch++;outbox.clear();deleting.clear();pushEnrollment=null;subscriptionSave=null;pushRegistered='';lastMeta=0;chatLoaded=false;chatError='';legacyChat=false;updateMark=null;confirmedMark=0;updatePending=false;if(!ADMIN)localStorage.removeItem('jacaspam-update-marker');notificationCount=0;badgeSnapshot=null;postBadge({type:'JACASPAM_BADGE_CLEAR',owner:previousOwner},'');updateDeviceBadge(0);modal.replaceChildren();}
const footer=()=>`<div class="footer">© 2026 Jacaspam${ADMIN?' | Admin':''} | Version ${h(CONFIG.VERSION||'1.3.8')}</div>`;
const langSelect=()=>`<select id="language" aria-label="Language">${Object.entries(langNames).map(([k,v])=>`<option value="${k}" ${lang===k?'selected':''}>${v}</option>`).join('')}</select>`;
// A consistent, compact login, registration and recovery experience.
const authText={
 en:{login:'Welcome back',join:'Create your account',help:'Sign in with your email and password.',joinHelp:'Enter your details to get started.',noAccount:'New to Jacaspam?',existing:'Already have an account?',forgot:'Forgot password?',show:'Show',hide:'Hide',passwordHelp:'At least 6 characters. A longer, unique password is recommended.'},
 ht:{login:'Byenveni ankò',join:'Kreye kont ou',help:'Konekte ak imèl ak modpas ou.',joinHelp:'Antre enfòmasyon ou pou kòmanse.',noAccount:'Nouvo sou Jacaspam?',existing:'Ou deja gen yon kont?',forgot:'Ou bliye modpas ou?',show:'Montre',hide:'Kache',passwordHelp:'Omwen 6 karaktè. Yon modpas inik ki pi long rekòmande.'},
 fr:{login:'Bon retour',join:'Créez votre compte',help:'Connectez-vous avec votre e-mail et votre mot de passe.',joinHelp:'Saisissez vos informations pour commencer.',noAccount:'Nouveau sur Jacaspam ?',existing:'Vous avez déjà un compte ?',forgot:'Mot de passe oublié ?',show:'Afficher',hide:'Masquer',passwordHelp:'Au moins 6 caractères. Un mot de passe unique plus long est recommandé.'},
 es:{login:'Bienvenido de nuevo',join:'Crea tu cuenta',help:'Inicia sesión con tu correo y contraseña.',joinHelp:'Introduce tus datos para comenzar.',noAccount:'¿Nuevo en Jacaspam?',existing:'¿Ya tienes una cuenta?',forgot:'¿Olvidaste tu contraseña?',show:'Mostrar',hide:'Ocultar',passwordHelp:'Al menos 6 caracteres. Se recomienda una contraseña única más larga.'}
};
function authWords(){return authText[lang]||authText.en;}
function authLayout(inner,showLanguage=true){return `<div class="auth-shell"><div class="auth auth-modern"><div class="panel auth-card"><header class="auth-brand"><div class="auth-logo-row"><img src="icon-192.png" width="52" height="52" alt=""><strong>Jacaspam${ADMIN?' Admin':''}</strong></div>${ADMIN||!showLanguage?'':langSelect()}</header>${inner}</div>${footer()}</div></div>`;}
function passwordEye(visible=false){return `<svg class="icon password-eye" viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>${visible?'<path d="M3 3l18 18"/>':''}</svg>`;}
function passwordField(id,autocomplete,min=0){
 const w=authWords();
 return `<div class="auth-password"><input id="${id}" type="password" autocomplete="${autocomplete}" ${min?'minlength="'+min+'"':''} maxlength="128" required aria-describedby="${id==='password'?'authError':'resetStatus'}"><button type="button" class="password-toggle" data-act="showPassword" data-field="${id}" aria-controls="${id}" aria-pressed="false" aria-label="${h(w.show+' '+t(16))}">${passwordEye()}</button></div>`;
}
function renderAuth(){
 document.documentElement.lang=lang;const w=authWords(),create=reg&&!ADMIN;
 app.innerHTML=authLayout(`<form id="authForm" class="auth-content"><div class="auth-heading"><h2>${h(create?w.join:w.login)}</h2><p>${h(create?w.joinHelp:w.help)}</p></div>
 ${create?`<div class="auth-name-grid"><div><label for="first">${h(t(12))}</label><input id="first" autocomplete="given-name" maxlength="60" required></div><div><label for="last">${h(t(13))}</label><input id="last" autocomplete="family-name" maxlength="60" required></div></div>`:''}
 <label for="email">${h(t(14))}</label><input id="email" type="email" inputmode="email" autocomplete="email" autocapitalize="none" spellcheck="false" maxlength="254" required aria-describedby="authError" placeholder="name@example.com">
 ${create?`<label for="phone">${h(t(15))}</label><input id="phone" type="tel" autocomplete="tel" maxlength="40" required>`:''}
 <label for="password">${h(t(16))}</label>
 ${passwordField('password',create?'new-password':'current-password',create?6:0)}
 ${!ADMIN&&!create?`<div class="auth-recovery-row"><button type="button" class="auth-text-button" data-act="forgotPassword">${h(w.forgot)}</button></div>`:''}
 ${create?`<small class="auth-password-hint">${h(w.passwordHelp)}</small><label class="auth-consent inline-check"><input type="checkbox" id="marketing"> Receive optional promotional announcements</label>`:''}
 <div id="authError" class="errors auth-feedback" role="alert" aria-live="polite"></div>
 <button class="primary auth-submit" type="submit">${h(t(create?11:10))}</button>
 ${ADMIN?'<div class="auth-switch"><a href="index.html">Open member app</a></div>':`<div class="auth-switch"><span>${h(create?w.existing:w.noAccount)}</span><button type="button" data-act="toggleAuth" class="auth-secondary">${h(t(create?10:11))}</button></div>`}
 </form>`);
}
function renderForgot(){app.innerHTML=authLayout(`<form id="forgotForm" class="auth-content"><div class="auth-heading"><h2>Forgot password?</h2><p>Enter the email associated with your account. We’ll send a one-time reset link.</p></div><label for="resetEmail">Email address</label><input id="resetEmail" type="email" inputmode="email" autocomplete="email" autocapitalize="none" maxlength="254" required placeholder="name@example.com"><p id="resetStatus" class="auth-feedback" role="status" aria-live="polite"></p><button class="primary auth-submit" type="submit">Send reset link</button><div class="auth-switch"><button class="auth-secondary" type="button" data-act="backLogin">Back to sign in</button></div></form>`,false);}
function renderReset(){app.innerHTML=authLayout(`<form id="resetForm" class="auth-content"><div class="auth-heading"><h2>Set a new password</h2><p>Choose a new password for your Jacaspam account.</p></div><label for="resetPassword">New password</label>${passwordField('resetPassword','new-password',6)}<label for="resetConfirm">Confirm password</label>${passwordField('resetConfirm','new-password',6)}<small class="auth-password-hint">At least 6 characters. Use a longer, unique password when possible.</small><div id="resetStatus" class="auth-feedback" role="status" aria-live="polite"></div><button class="primary auth-submit" type="submit">Reset password</button><div class="auth-switch"><button class="auth-secondary" type="button" data-act="backLogin">Back to sign in</button></div></form>`,false);}
async function startSession(result){token=result.token;user=result.user;if(ADMIN&&user.role!=='admin'){await api('logout').catch(()=>{});clearSession();throw Error('Administrator access required.');}if(!ADMIN&&user.role==='admin'){await api('logout').catch(()=>{});clearSession();throw Error('Use Admin.html for your administrator account.');}storage.setItem(KEY,token);lang=user.language||'en';localStorage.setItem('jacaspam-language',lang);tab=academyReturnPending||'chat';academyReturnPending='';needsHydrate=true;if(!ADMIN)renderMember();else renderLoading('Opening your administrator dashboard…');await connect();}
function validOverview(o){return !!o&&Array.isArray(o.members)&&o.members.every(m=>m&&typeof m.key==='string')&&o.settings&&typeof o.settings==='object';}
async function hydrate(){
 const session=token;let m,o;
 if(ADMIN){
  try{o=await api('adminBoot');m=o;}catch(e){if(!/unknown action|unsupported action|not found/i.test(e.message))throw e;}
  if(!o){m=await api('me');if(session!==token)return;if(m?.user?.role!=='admin'){clearSession();renderAuth();throw Error('Administrator access required.');}o=await api('adminOverview');}
  if(!validOverview(o))throw Error('Administrator dashboard response unavailable.');
 }else{
  try{m=await api('boot');}catch(e){if(!/unknown action|unsupported action|not found/i.test(e.message))throw e;}
  if(!m)m=await api('me');
 }
 if(!session||session!==token)return;
 if(!m?.user)throw Error('Account response unavailable. Please retry.');
 user=m.user;if(!ADMIN&&academyReturnPending){tab=academyReturnPending;academyReturnPending='';}if(ADMIN!==(user.role==='admin')){clearSession();renderAuth();throw Error(ADMIN?'Administrator access required.':'Use Admin.html for your administrator account.');}
 updateVersionInfo(m);links=m.links||{};vapid=m.vapidPublicKey||'';applyBadgeSnapshot(m.badge,m.notifications);lang=user.language||lang;observeUpdate(m.update);
 if(ADMIN){overview=o;applyMeta(o);renderAdmin();}
 else{
  if(chatValid(m.messages)){chat=m.messages;chatLoaded=true;chatError='';}
  const draft=$('draft')?.value||'',oldBox=$('messages'),oldTop=oldBox?.scrollTop,oldBottom=oldBox?oldBox.scrollHeight-oldBox.scrollTop-oldBox.clientHeight<90:true;
  renderMember();if($('draft'))$('draft').value=draft;if(oldBox&&!oldBottom&&$('messages'))$('messages').scrollTop=oldTop;composeNote();
  if(!chatValid(m.messages)&&tab==='chat')try{await loadChat();}catch{}
  saveMemberCache();scheduleRead();
 }
 needsHydrate=false;lastMeta=Date.now();setTimeout(maybePrompts,500);setTimeout(()=>checkAppUpdate().catch(()=>{}),1200);
}
async function connect(){
 if(hydrating||!token)return;hydrating=true;const session=token;
 try{await hydrate();}catch(e){if(session!==token)return;if(token){needsHydrate=true;nextPoll=Date.now()+12000;if(user&&document.querySelector('.shell,.admin-shell')){chatError=chatLoaded?'':e.message;renderChatStatus();toast(e.message);}else renderLoading(e.message||'Unable to connect. Please retry.',true);}else renderAuth();}finally{hydrating=false;}
}
function renderMember(){document.documentElement.lang=lang;const nav=[['chat','chat',1],['trading','chart',2],['payment','card',3],['english','school',4],['computer','computer',5],['tax','tax',6],['hha','health','HHA'],['pca','user','PCA'],['cpr','heart','CPR']];app.innerHTML=`<div class="shell"><div class="panel"><header class="header"><div class="row between"><h1>Jacaspam</h1><div class="row"><button class="round relative" data-act="notifications" aria-label="${h(t(8))}">${icon('bell')}<span id="bellBadge" class="badge ${notificationCount?'':'hidden'}">${notificationCount}</span></button><button class="round" data-act="profile" aria-label="${h(t(7))}">${icon('user')}</button></div></div><div class="row between"><small>${h(t(0))}, ${h(user.first)} ${h(user.last)}</small><div class="row">${icon('globe')}${langSelect()}</div></div></header><nav class="nav">${nav.map(([id,i,l])=>`<button class="${tab===id?'active':''}" data-act="tab" data-tab="${id}">${icon(i)}${h(typeof l==='number'?t(l):l)}</button>`).join('')}</nav><div id="content">${tab==='chat'?chatFrame():tab==='profile'?profileView():tab==='notifications'?'<div class="section" id="noticeList"></div>':services(tab)}</div></div><div class="center"><button class="refresh-small" data-act="refresh">${icon('refresh')} Refresh Application</button></div>${footer()}</div>`;if(tab==='chat'){chatSignature='';renderMessages(true);}if(tab==='notifications')loadNotifications().catch(e=>toast(e.message));if(academyIs(tab)||tab==='payment')academyMount();}
function safeLink(s){try{let u=new URL(s);return u.protocol==='https:'&&!u.username&&!u.password?u.href:'';}catch{return '';}}
function linkCard(title,k,label){let url=safeLink(links[k]);return `<div class="service"><h3>${h(title)}</h3>${url?`<a href="${h(url)}" target="_blank" rel="noopener noreferrer">${h(label||title)}</a>`:`<small>${h(t(24))}</small>`}</div>`;}

// Academy screens are mounted under the existing three navigation tabs.
// No paid lesson or billing response is stored in persistent storage.
const ACADEMY={trading:{name:'Trading Class',index:2,icon:'chart',intro:'Learn trading fundamentals and market analysis in a structured live classroom.',features:['Scheduled live group classes','Join directly in your browser','Instructor-led market analysis and risk management']},computer:{name:'Computer Skills',index:5,icon:'computer',intro:'Learn at your own pace with private one-on-one live instruction.',features:['Private live classes by appointment','Microsoft Word, Excel and PowerPoint','Internet, email and everyday computer skills','Personalized instruction']}};
const UPCOMING={english:{name:'English Class',icon:'school',intro:'Build confidence in speaking, reading and writing English.'},hha:{name:'Home Health Aide (HHA)',icon:'health',intro:'Explore the fundamentals of home health aide education.'},pca:{name:'Personal Care Assistant (PCA)',icon:'user',intro:'Explore personal care and daily living support education.'},cpr:{name:'Cardiopulmonary Resuscitation (CPR)',icon:'heart',intro:'Explore CPR education and emergency response fundamentals.'}};
// Public, locally hosted cover photos. No external image requests or member data.
const COVER_ALTS={trading:'Market charts on a trading workstation',computer:'Instructor helping an adult learn computer skills',english:'English language instructor working with a learner',tax:'Tax preparation consultation at a desk',hha:'Home health aide assisting an older adult',pca:'Personal care assistant talking with an older adult',cpr:'CPR training with an instructor and practice mannequin',payment:'Online payment using a laptop'};
function academyCover(c){return Object.hasOwn(COVER_ALTS,c)?'<div class="academy-cover"><img src="cover-'+h(c)+'.webp" alt="'+h(COVER_ALTS[c])+'" width="620" height="310" decoding="async" loading="lazy"></div>':'';}
const academyIs=c=>Object.prototype.hasOwnProperty.call(ACADEMY,c);
const academyName=c=>academyIs(c)?t(ACADEMY[c].index):'Class';
function academyReadCart(){try{return new Set(JSON.parse(sessionStorage.getItem('jacaspam-academy-cart')||'[]').filter(academyIs));}catch{return new Set();}}
function academySaveCart(){try{sessionStorage.setItem('jacaspam-academy-cart',JSON.stringify([...academyCart]));}catch{}}
const academyRenewals=new Map();
let academyCart=academyReadCart(),academyState=null,academyAdminCourse='trading',academyAdminState=null,academyMountId=0,academyPlayer=null,academyAdminMountId=0,academyPageCourse='',academyPage='home';
const academyReturn=(()=>{try{const u=new URL(location.href),c=u.searchParams.get('academy');if(!ADMIN&&academyIs(c)){u.searchParams.delete('academy');history.replaceState(null,'',u.pathname+u.search+u.hash);return c;}}catch{}return '';})();
let academyReturnPending=academyReturn, tradingAutoOpen=academyReturn==='trading', tradingOpening=false;
const JACASPAM_CLASSROOM='https://jacaspam-live-classroom.notablehare128.chatgpt.site';
function academyReset(){academyRenewals.clear();academyCart.clear();academySaveCart();academyState=null;academyAdminState=null;academyPlayer=null;academyMountId++;academyAdminMountId++;academyPageCourse='';academyPage='home';}
function academyShell(c){return '<section class="academy" id="academyArea"><div class="academy-title">'+icon(c==='payment'?'card':ACADEMY[c].icon)+'<h2>'+h(c==='payment'?t(3):academyName(c))+'</h2></div>'+academyCover(c)+'<div id="academyBody" class="academy-body">'+(c==='payment'?'':'<div class="academy-card"><h3>'+h(academyName(c))+'</h3><p>'+h(ACADEMY[c].intro)+'</p><p class="muted" role="status">Checking membership…</p></div>')+'</div></section>';}
function academyDate(x){return x?new Date(x).toLocaleString('en-US',{timeZone:'America/New_York',dateStyle:'medium',timeStyle:'short'})+' ET':'';}
function academyBadge(s){if(s.free)return 'Free access';return s.active?(s.canceling?'Renewal canceled':'Active membership'):s.state==='open'?'Checkout started':s.state==='pending'||s.state==='incomplete'||s.state==='past_due'?'Payment pending':'Not subscribed';}
function academyBanner(s){return !s.free&&s.mode==='test'?'<div class="academy-notice">'+(s.preview?'Test classroom preview — no real payment.':'Stripe test mode — no real payment.')+'</div>':'';}
function academyPaywall(c,s){
 const course=ACADEMY[c],waiting=!['none','expired','open','reserved','unavailable'].includes(s.state);
 return academyBanner(s)+'<div class="academy-card academy-course-card"><h3>'+h(academyName(c))+'</h3><p class="academy-intro">'+h(course.intro)+'</p><div class="academy-price">$65.00 <small>/ month · USD</small></div><h3>Membership includes</h3><ul class="academy-checklist">'+course.features.map(f=>'<li>'+h(f)+'</li>').join('')+'</ul><p class="muted">Cancel anytime. Access continues until the end of the paid period.</p>'+
 (!s.ready?'<p class="academy-notice">'+(s.mode==='test'?'Test access is not enabled for this account. Ask your administrator to enable the classroom preview or configure Stripe test checkout.':'Enrollment is not open yet. Please check back.')+'</p>':waiting?'<p class="academy-notice">Your subscription needs attention. '+h(s.state.replace(/_/g,' '))+'.</p><button data-act="academyPortal" data-course="'+c+'">Manage Billing</button>': '<button class="primary academy-wide" data-act="academyAdd" data-course="'+c+'">'+(academyCart.has(c)?'View Cart':s.state==='open'?'Resume Checkout — $65/month':'Subscribe — $65/month')+'</button>')+
 '<button class="academy-link" data-act="academyReload">Refresh membership</button><p class="academy-account-note">Use your existing Jacaspam account to access this class after payment.</p></div>';
}
function academyMembership(c,s,pending='',uncertain=false){
 if(s.free)return '<div class="row between wrap"><strong>'+h(academyName(c))+'</strong><span class="academy-pill">Free access</span></div><p class="muted">No payment required.</p>'+(s.billingUnavailable?'<p class="academy-notice">An existing subscription may still renew. Contact support if you need billing help.</p>':'')+(s.billable?'<p class="muted">Existing subscription: '+(s.canceling?'renewal canceled':'renewal active')+' · Paid period ends '+h(academyDate(s.billingUntil))+'</p><div class="action-bar">'+(s.billingActive?'<button data-act="'+(s.canceling?'academyResume':'academyCancel')+'" data-course="'+c+'" '+(pending?'disabled':'')+'>'+(s.canceling?'Resume Renewal':'Cancel Renewal')+'</button>':'')+'<button data-act="academyPortal" data-course="'+c+'">Manage Billing</button></div>':'');
 if(s.preview)return '<div class="row between wrap"><strong>'+h(academyName(c))+'</strong><span class="academy-pill">Test classroom access</span></div><p class="muted">Preview available until '+h(academyDate(s.until))+' · No charge or renewal.</p>';
 const blocked=!!pending||uncertain;
 const badge=pending?'Updating renewal…':uncertain?'Status not confirmed':academyBadge(s);
 const label=pending?(pending==='academyCancel'?'Canceling renewal…':'Resuming renewal…'):(s.canceling?'Resume Renewal':'Cancel Renewal');
 return '<div class="row between wrap"><strong>'+h(academyName(c))+'</strong><span class="academy-pill" role="status">'+h(badge)+'</span></div><p class="muted">'+(s.canceling?'Access ends: ':'Current paid period ends: ')+h(academyDate(s.until))+'</p><div class="action-bar"><button data-act="'+(s.canceling?'academyResume':'academyCancel')+'" data-course="'+c+'"'+(blocked?' disabled':'')+(pending?' aria-busy="true"':'')+'>'+h(label)+'</button><button data-act="academyPortal" data-course="'+c+'"'+(pending?' disabled':'')+'>Manage Billing</button></div>'+(pending?'<p class="academy-renew-status muted" role="status">Waiting for Stripe confirmation…</p>':uncertain?'<p class="academy-renew-status" role="status">Stripe has not confirmed the change. Check your membership before trying again.</p><button data-act="academyReload">Refresh membership</button>':'');
}
async function academyRenewal(a,c){
 if(!academyIs(c)||tab!==c||academyRenewals.has(c))return;
 const old=academyState?.membership,card=$('academyMembershipCard'),session=token,generation=academyMountId;
 if(!card||!old?.active||old.until<=Date.now())return;
 const desired=a==='academyCancel';if(!!old.canceling===desired)return;if(old.free&&!old.billingActive)return;
 if(!confirm(desired?(old.free?'Stop future paid renewals? Your current free access will not change.':'Stop future renewals for this class? You keep access through your paid period.'):'Resume renewal at your existing subscription rate for this class?'))return;
 const job={session};academyRenewals.set(c,job);
 const visible=()=>token===session&&tab===c&&academyMountId===generation&&$('academyMembershipCard')===card;
 card.innerHTML=academyMembership(c,old,a);
 const valid=s=>s?.ready===true&&typeof s.active==='boolean'&&typeof s.canceling==='boolean'&&s.mode===old.mode&&typeof s.state==='string'&&Number.isFinite(s.until);
 job.promise=(async()=>{
  let result=null;
  try{const updated=await api(a,{course:c});if(valid(updated)&&updated.canceling===desired)result=updated;}catch{}
  // A timeout may still have changed Stripe. Reconcile rather than guessing or sending a duplicate mutation.
  if(!result&&token===session){try{const checked=await api('academyStatus',{course:c});if(valid(checked))result=checked;}catch{}}
  return result;
 })();
 let result;try{result=await job.promise;}finally{if(academyRenewals.get(c)===job)academyRenewals.delete(c);}
 if(!visible())return;
 if(!result){card.innerHTML=academyMembership(c,old,'',true);toast('Renewal change not confirmed. Refresh membership.');return;}
 if(!result.active||result.until<=Date.now()){
  academyState={membership:result,lessons:[],live:null};academyPlayer=null;
  const body=$('academyBody');if(body)body.innerHTML=academyPaywall(c,result);toast('Membership status changed. Check your billing.');return;
 }
 academyState={...academyState,membership:result};
 card.innerHTML=academyMembership(c,result);
 toast(result.canceling===desired?(desired?(old.free?'Paid renewal canceled. Your free access remains available.':'Renewal canceled. You keep access through your paid period.'):'Renewal resumed.'):'Renewal was not changed. You may retry.');
}
function academyNav(c,page){
 const items=c==='trading'?[['home','Home'],['lessons','Lessons'],['live','Live Class'],['progress','Progress']]:[['home','Home'],['lessons','Lessons'],['book','Book'],['sessions','My Sessions'],['progress','Progress']];
 return '<nav class="classroom-nav" aria-label="Classroom">'+items.map(([key,label])=>'<button class="'+(key===page?'selected':'')+'" '+(key===page?'aria-current="page"':'')+' data-act="academySection" data-course="'+c+'" data-page="'+key+'">'+h(label)+'</button>').join('')+'</nav>';
}
function academyGo(c,page){
 const x=academyState,el=$('academyClassPage');
 if(!el||tab!==c||!x?.membership?.active||x.membership.until<=Date.now())return false;
 if(!(c==='trading'?['home','lessons','live','progress']:['home','lessons','book','sessions','progress']).includes(page))return false;
 academyPageCourse=c;academyPage=page;academyPlayer=null;el.innerHTML=academyClassPage(c,x,page);return true;
}
async function academyOpenClassroom(){
 if(tradingOpening||tab!=='trading')return;
 const session=token;tradingOpening=true;const b=$('tradingEnter');if(b){b.disabled=true;b.textContent='Opening live classroom…';}
 try{
  const x=await api('academyClassroomTicket',{course:'trading'});
  if(token!==session||tab!=='trading')return;
  if(typeof x.ticket!=='string'||!x.ticket)throw Error('Classroom access is unavailable.');
  const f=document.createElement('form');f.method='POST';f.action=JACASPAM_CLASSROOM+'/api/transition';f.style.display='none';
  const input=document.createElement('input');input.type='hidden';input.name='ticket';input.value=x.ticket;f.appendChild(input);document.body.appendChild(f);f.submit();
 }catch(e){toast(e.message);const message=$('tradingEntryStatus');if(message)message.textContent=e.message;}
 finally{tradingOpening=false;if(b){b.disabled=false;b.textContent='Open live schedule';}}
}
function academyActive(c,x){
 if(c==='trading')return '<div class="academy-card"><h3>Live class schedule</h3><p>Join your scheduled classes directly in your browser.</p>'+((x.membership.free||x.membership.mode==='live'&&!x.membership.preview)?'<button id="tradingEnter" class="primary academy-wide" data-act="academyOpenClassroom">Open live schedule</button><p id="tradingEntryStatus" role="status"></p>':'<p class="academy-notice">Real Trading Class access requires an active live paid subscription.</p>')+'</div><div class="academy-card" id="academyMembershipCard">'+academyMembership(c,x.membership)+'</div>';

 if(academyPageCourse!==c){academyPageCourse=c;academyPage='home';}
 return academyBanner(x.membership)+'<div class="academy-card" id="academyMembershipCard">'+academyMembership(c,x.membership)+'</div><div class="classroom" id="academyClassPage">'+academyClassPage(c,x,academyPage)+'</div>';
}
function academyClassPage(c,x,page){
 const lessons=x.lessons||[],count=lessons.filter(l=>l.complete).length,live=x.live;
 const nav=academyNav(c,page),link=(page,label,primary=false)=>'<button class="'+(primary?'primary academy-wide':'academy-wide')+'" data-act="academySection" data-course="'+c+'" data-page="'+page+'">'+h(label)+'</button>';
 const next=lessons.find(l=>!l.complete),percent=lessons.length?Math.round(count*100/lessons.length):0;
 const progress='<div class="academy-card"><div class="row between"><h3>Course Progress</h3><strong>'+percent+'%</strong></div><progress value="'+count+'" max="'+Math.max(1,lessons.length)+'"></progress><p class="muted">'+count+' of '+lessons.length+' lessons complete</p>'+ (page==='home'?link('progress','View Course Progress'):'')+'</div>';
 if(page==='progress')return nav+progress+'<div class="academy-card"><h3>Lesson Progress</h3>'+ (lessons.length?lessons.map(l=>'<button class="academy-lesson" data-act="academyPlay" data-course="'+c+'" data-id="'+h(l.id)+'"><span class="academy-lesson-icon">'+(l.complete?'✓':'▤')+'</span><span class="grow"><strong>'+h(l.title)+'</strong><small>'+(l.complete?'Completed':'Not completed')+(l.quiz?' · '+(l.quizPassed?'Quiz passed':'Quiz not passed'):'')+'</small></span><span aria-hidden="true">›</span></button>').join(''):'<p class="muted">No lessons published yet.</p>')+'</div>';
 if(page==='lessons')return nav+'<div id="academyPlayer"></div><div class="row between"><h3>Lesson Notes &amp; Quizzes</h3><button data-act="academyReload">Refresh</button></div>'+(lessons.length?['Beginner','Intermediate','Advanced'].map(level=>{let rows=lessons.filter(l=>l.level===level);return rows.length?'<h4 class="academy-level">'+level+'</h4>'+rows.map(l=>'<button class="academy-lesson" data-act="academyPlay" data-id="'+h(l.id)+'" data-course="'+c+'"><span class="academy-lesson-icon">'+(l.complete?'✓':'▤')+'</span><span class="grow"><strong>'+h(l.title)+'</strong><small>'+h(l.duration)+' min'+(l.complete?' · Completed':'')+'</small></span><span aria-hidden="true">›</span></button>').join(''):'';}).join(''):'<div class="academy-card"><p class="muted">No lessons published yet.</p></div>');
 if(c==='computer'){
  const bookings=x.bookings||[],pending=bookings.some(b=>b.status==='requested'||b.status==='confirmed'&&b.when+7200000>Date.now());
  if(page==='book')return nav+'<div class="academy-card"><h3>Book an Appointment</h3><p>Private one-on-one live instruction.</p>'+ (pending?'<p class="muted">You have a pending or upcoming appointment. View the status in My Sessions.</p>':'<form id="academyBookingForm" data-course="computer"><label for="acTopic">What would you like to learn?</label><input id="acTopic" maxlength="250" required placeholder="e.g. Excel formulas"><div class="date-row"><div><label for="acBookDate">Preferred date (ET)</label><input type="date" id="acBookDate" required></div><div><label for="acBookTime">Preferred time (ET)</label><input type="time" id="acBookTime" required></div></div><button type="submit" class="primary academy-wide">Request Appointment</button><p class="muted">Your instructor will confirm the date and time. One pending or upcoming appointment at a time.</p></form>')+'</div>';
  if(page==='sessions')return nav+'<div class="academy-card"><div class="row between"><h3>My Appointments</h3><button data-act="academyReload">Refresh</button></div>'+ (bookings.length?bookings.map(b=>'<div class="academy-booking"><div class="row between wrap"><strong>'+h(b.topic)+'</strong><span class="academy-pill">'+h(b.status[0].toUpperCase()+b.status.slice(1))+'</span></div><p>'+h(academyDate(b.when||b.preferred))+'</p>'+(b.note?'<p class="muted">'+h(b.note)+'</p>':'')+(b.url?'<button class="primary" data-act="academyJoinBooking" data-id="'+h(b.id)+'" data-course="computer">Join Private Class</button>':'')+(['requested','confirmed'].includes(b.status)&&(!b.when||b.when>Date.now())?'<button data-act="academyCancelBooking" data-course="computer" data-id="'+h(b.id)+'">Cancel appointment</button>':'')+'</div>').join(''):'<p class="muted">No appointments yet.</p>')+'</div>';
  const upcoming=bookings.find(b=>b.status==='requested'||b.status==='confirmed'&&b.when+7200000>Date.now());
  return nav+'<div class="academy-card classroom-welcome"><h3>Computer Skills Classroom</h3><p>Study lesson notes, complete practice exercises and meet your instructor privately.</p>'+ (next?'<p class="classroom-next">Continue learning</p><strong>'+h(next.title)+'</strong><p class="muted">'+h(next.duration)+' min · '+h(next.level)+'</p><button class="primary academy-wide" data-act="academyPlay" data-course="computer" data-id="'+h(next.id)+'">Open Lesson</button>':link('lessons','View Lessons',true))+link('book','Request Appointment')+'</div><div class="academy-card"><h3>My Sessions</h3>'+ (upcoming?'<strong>'+h(upcoming.topic)+'</strong><p>'+h(academyDate(upcoming.when||upcoming.preferred))+' · '+h(upcoming.status)+'</p>':'<p class="muted">No upcoming appointment.</p>')+link('sessions','View My Sessions')+'</div>'+progress+'<div class="academy-card"><h3>Choose what to learn</h3><ul class="academy-checklist"><li>Microsoft Word and document formatting</li><li>Excel formulas, charts and spreadsheets</li><li>PowerPoint and presentations</li><li>Email, internet and everyday computer skills</li></ul></div>';
 }
 const liveCard=live&&live.when+7200000>Date.now()?'<div class="academy-live"><small>UPCOMING LIVE CLASS</small><h3>'+h(live.title)+'</h3><p>'+h(academyDate(live.when))+'</p>'+ (page==='live'?'<button class="primary" data-act="academyJoinLive" data-course="trading">Join Live Class on Zoom / Meet</button>':link('live','View Live Class',true))+'</div>':'<div class="academy-card"><h3>Live Class</h3><p class="muted">No upcoming live class scheduled.</p></div>';
 if(page==='live')return nav+liveCard+'<div class="academy-card"><h3>Prepare for class</h3><p>Review your lesson notes, complete the practice exercise and bring your questions.</p>'+link('lessons','Open Lessons')+'</div>';
 return nav+'<div class="academy-card classroom-welcome"><h3>Trading Classroom</h3><p>Learn through written lessons, practice exercises, quizzes and live instruction.</p>'+ (next?'<p class="classroom-next">Continue learning</p><strong>'+h(next.title)+'</strong><p class="muted">'+h(next.duration)+' min · '+h(next.level)+'</p><button class="primary academy-wide" data-act="academyPlay" data-course="'+c+'" data-id="'+h(next.id)+'">Open Lesson</button>':link('lessons','View Lessons',true))+'</div>'+progress+liveCard;
}
function academyPayment(){
 const cart=[...academyCart];return '<div class="academy-card"><h3>My Cart</h3>'+(cart.length?cart.map(c=>'<div class="academy-cart-row"><div><strong>'+h(academyName(c))+'</strong><small>$65/month · USD</small></div><button data-act="academyCheckout" data-course="'+c+'" class="primary">Checkout</button><button data-act="academyRemoveCart" data-course="'+c+'" aria-label="Remove '+h(academyName(c))+'">×</button></div>').join('')+'<div class="row between academy-total"><strong>Monthly total</strong><strong>$'+(cart.length*65).toFixed(2)+'</strong></div><p class="muted">Checkout each class separately so you can cancel one without affecting the others.</p>':'<p class="muted">Your cart is empty. Open a class to subscribe.</p>')+'</div><div class="academy-card"><h3>Class memberships</h3><div class="action-bar">'+Object.keys(ACADEMY).map(c=>'<button data-act="tab" data-tab="'+c+'">'+h(academyName(c))+'</button>').join('')+'</div></div>'+ (safeLink(links.payment)?'<div class="academy-card">'+linkCard('Other payments','payment','Open payment link')+'</div>':'');
}
async function academyMount(){
 if(ADMIN||(!academyIs(tab)&&tab!=='payment'))return;
 const c=tab,el=$('academyBody');if(!el)return;const generation=++academyMountId,session=token;
 academyPlayer=null;academyState=null;
 if(c==='payment'){el.innerHTML=academyPayment();return true;}
 try{const pending=academyRenewals.get(c);if(pending?.session===session)await pending.promise;if(token!==session||generation!==academyMountId||tab!==c||$('academyBody')!==el)return;const x=c==='trading'?{membership:await api('academyStatus',{course:c})}:await api('academyContent',{course:c});if(generation!==academyMountId||token!==session||tab!==c||$('academyBody')!==el)return;academyState=x;if(x.membership.active){academyCart.delete(c);academySaveCart();}el.innerHTML=x.membership.active?academyActive(c,x):academyPaywall(c,x.membership);if(c==='trading'&&tradingAutoOpen){tradingAutoOpen=false;if(x.membership.active&&(x.membership.free||x.membership.mode==='live'&&!x.membership.preview))void academyOpenClassroom();}return true;}
 catch(e){if(generation===academyMountId&&token===session&&$('academyBody')===el)el.innerHTML='<div class="academy-card"><p role="status">'+h(e.message)+'</p><button data-act="academyReload">Retry membership</button></div>';return false;}
}
async function academyPlay(c,id){
 if(!academyIs(c)||tab!==c)return;if(!$('academyPlayer')&&!academyGo(c,'lessons'))return;const el=$('academyPlayer'),session=token;if(!el)return;el.innerHTML='<div class="academy-card" role="status">Opening lesson…</div>';
 let x;try{x=await api('academyContent',{course:c});}catch(e){if(token===session&&tab===c&&$('academyPlayer')===el)el.innerHTML='<div class="academy-card"><p role="status">'+h(e.message)+'</p><button data-act="academyPlay" data-course="'+c+'" data-id="'+h(id)+'">Retry lesson</button></div>';return;}if(token!==session||tab!==c||$('academyPlayer')!==el)return;if(!x.membership.active){await academyMount();return;}
 academyState=x;const l=x.lessons.find(m=>m.id===id);if(!l)throw Error('Lesson unavailable.');
 academyPlayer={id,c};
 el.innerHTML='<article class="academy-card academy-reader"><div class="row between wrap"><span class="academy-pill">'+h(l.level)+'</span><button data-act="academyCloseLesson" aria-label="Close lesson">Close</button></div><h3>'+h(l.title)+'</h3><p class="muted">'+h(l.description)+'</p><div class="academy-notes">'+h(l.notes)+'</div>'+
 (l.assignment?'<h4>Practice exercise</h4><p class="academy-assignment">'+h(l.assignment)+'</p>':'')+
 (l.quiz?'<form id="academyQuizForm" data-id="'+h(id)+'" data-course="'+c+'"><h4>Quick Quiz</h4><p>'+h(l.quiz.question)+'</p>'+l.quiz.choices.map((q,i)=>'<label class="inline-check"><input type="radio" name="academyAnswer" value="'+i+'" required>'+h(q)+'</label>').join('')+'<button type="submit">Check Answer</button><p id="academyQuizStatus" role="status">'+(l.quizPassed?'Passed':'')+'</p></form>':'')+
 '<button class="primary academy-wide" data-act="academyComplete" data-course="'+c+'" data-id="'+h(id)+'" '+(l.complete?'disabled':'')+'>'+(l.complete?'Completed':'Mark lesson complete')+'</button></article>';
 el.scrollIntoView?.({behavior:'smooth',block:'start'});
}
function academyAdminShell(){return '<section class="admin-card"><div class="row between wrap"><h2>Class Management</h2><div class="action-bar">'+Object.keys(ACADEMY).map(c=>'<button data-act="academyAdminOpen" data-course="'+c+'">'+h(ACADEMY[c].name)+'</button>').join('')+'</div></div><div id="academyAdminBody"><p class="muted">Manage written lessons, live classes and private appointment requests.</p></div></section>';}
async function academyAdminLoad(c){
 const el=$('academyAdminBody'),gen=++academyAdminMountId,session=token;if(!el)return;academyAdminCourse=c;el.innerHTML='<p role="status">Opening '+h(ACADEMY[c].name)+'…</p>';
 try{const x=await api('academyAdmin',{course:c});if(gen!==academyAdminMountId||token!==session||$('academyAdminBody')!==el)return;academyAdminState=x;academyAdminRender();}
 catch(e){if(gen===academyAdminMountId&&$('academyAdminBody')===el)el.innerHTML='<p role="status">'+h(e.message)+'</p><button data-act="academyAdminOpen" data-course="'+c+'">Retry</button>';}
}
function academyAdminRender(edit=null){
 const el=$('academyAdminBody'),x=academyAdminState,c=academyAdminCourse;if(!el||!x)return;
 if(c==='trading'){el.innerHTML='<div class="academy-card"><h3>Trading Class — Instructor Studio</h3><p>Manage the live schedule, start classes, control screen sharing and view attendance.</p><p><strong>Student access: '+h(x.accessPolicy?.mode==='free'?'Free':x.accessPolicy?.mode==='paid'?'Paid — $65/month':'Unavailable')+'</strong></p><p class="muted">'+(x.billingReady?'Live billing configured.':'Live Stripe billing is not configured. Free access works without payment.')+'</p><p>Change Free or Paid in the instructor studio.</p><a class="primary academy-wide" href="'+JACASPAM_CLASSROOM+'/?view=host" target="_blank" rel="noopener">Open instructor studio</a><p class="muted">Sign in with your authorized owner account. Changes to published classes appear in the student schedule.</p></div>';return;}
 const l=edit||{},live=x.live,records=x.bookings||[];
 const bookingPanel=c==='computer'?'<div class="academy-card"><div class="row between wrap"><h3>Computer Skills — Private Appointments</h3><button data-act="academyAdminOpen" data-course="computer">Refresh</button></div><p class="muted">$65/month · '+h(x.mode==='test'?'Stripe test mode':x.mode==='live'?'Live billing':'Billing not configured')+'</p>'+ (records.length?records.map(b=>'<div class="academy-booking"><div class="row between wrap"><strong>'+h(b.name)+'</strong><span class="academy-pill">'+h(b.status)+'</span></div><small>'+h(b.email)+'</small><p><strong>'+h(b.topic)+'</strong></p><p>Requested: '+h(academyDate(b.preferred))+'</p>'+(b.when?'<p>Confirmed: '+h(academyDate(b.when))+'</p>':'')+(b.note?'<p>'+h(b.note)+'</p>':'')+(['requested','confirmed'].includes(b.status)?'<form id="academyReviewForm-'+h(b.id)+'" data-course="computer" data-id="'+h(b.id)+'"><label>Decision</label><select name="decision"><option value="confirmed">Confirm</option><option value="declined">Decline</option><option value="canceled">Cancel</option><option value="completed">Mark completed</option></select><div class="date-row"><div><label>Confirmed date (ET)</label><input name="date" type="date"></div><div><label>Time (ET)</label><input name="time" type="time"></div></div><label>Google Meet or Zoom link (required to confirm)</label><input name="url" type="url" value="'+h(b.url||b.defaultURL||'')+'"><label>Note to student (optional)</label><textarea name="note" maxlength="500" rows="2">'+h(b.note||'')+'</textarea><button type="submit" class="primary">Save Decision</button></form>':'')+'</div>').join(''):'<p class="muted">No appointment requests yet.</p>')+'</div>':'';
 const testSetup=x.mode==='test'?'<div class="academy-card academy-test-setup"><h3>Test Classroom Setup — Both Courses</h3><p>Install five practice lessons for each course with quizzes, exercises and progress tracking. Grant your selected existing member a 30-day, no-payment preview, or turn preview off to test Stripe checkout separately.</p><p class="muted">'+(x.previewUntil?'Preview active until '+h(academyDate(x.previewUntil)):'No active preview grant')+'</p><form id="academyDemoForm" data-course="'+c+'"><label for="acDemoEmail">Existing member account email (not administrator)</label><input id="acDemoEmail" type="email" required value="'+h(x.testEmail||'')+'"><div class="date-row"><div><label for="acDemoDate">Test live class date (ET)</label><input id="acDemoDate" type="date" required></div><div><label for="acDemoTime">Time (ET)</label><input id="acDemoTime" type="time" required value="10:00"></div></div><label class="inline-check"><input id="acDemoPreview" type="checkbox" checked> Enable 30-day test access without a payment</label><button class="primary" type="submit">Install Practice Lessons &amp; Enable Test Classroom</button></form>'+(x.previewUntil?'<button data-act="academyDemoRevoke" data-course="'+c+'">Revoke Preview Access</button>':'')+'<p class="muted">The private Zoom link is used for the scheduled trading class and prefilled when confirming this member’s computer appointment. Existing lessons and progress are retained.</p></div>':'';
 const editorPanel='<div class="academy-admin-grid"><div><h3>'+h(academyName(c))+'</h3><p class="muted">$65/month · '+h(x.mode==='test'?'Test lessons':x.mode==='live'?'Live lessons':'Live course drafts (billing disabled)')+'</p><div class="academy-card"><h3>'+(edit?'Edit Lesson':'Publish Written Lesson')+'</h3><form id="academyLessonForm" data-id="'+h(l.id||'')+'" data-course="'+c+'"><label>Lesson title</label><input id="acTitle" required maxlength="120" value="'+h(l.title||'')+'"><label>Module</label><select id="acLevel">'+['Beginner','Intermediate','Advanced'].map(v=>'<option '+(v===l.level?'selected':'')+'>'+v+'</option>').join('')+'</select><label>Short description</label><textarea id="acDescription" rows="2" maxlength="2000">'+h(l.description||'')+'</textarea><div class="date-row"><div><label>Estimated reading time (minutes)</label><input id="acDuration" type="number" min="1" max="720" value="'+h(l.duration||15)+'" required></div><div><label>Display order</label><input id="acOrder" type="number" min="0" max="9999" value="'+h(l.order||0)+'" required></div></div><label>Lesson notes</label><textarea id="acNotes" rows="12" required maxlength="18000" placeholder="Write or paste your lesson notes here…">'+h(l.notes||'')+'</textarea><label>Practice exercise (optional)</label><textarea id="acAssignment" maxlength="2000" rows="3">'+h(l.assignment||'')+'</textarea><details '+(l.quiz?'open':'')+'><summary>Optional lesson quiz</summary><label>Question</label><input id="acQuestion" maxlength="400" value="'+h(l.quiz?.question||'')+'">'+[0,1,2].map(i=>'<label>Answer choice '+(i+1)+'</label><input id="acChoice'+i+'" maxlength="200" value="'+h(l.quiz?.choices?.[i]||'')+'">').join('')+'<label>Correct choice</label><select id="acAnswer">'+[0,1,2].map(i=>'<option value="'+i+'" '+(l.quiz?.answer===i?'selected':'')+'>'+(i+1)+'</option>').join('')+'</select></details><button type="submit" class="primary">Save / Publish Lesson</button>'+(edit?'<button type="button" data-act="academyNewLesson">Cancel Edit</button>':'')+'</form></div></div><div><div class="academy-card"><h3>Published Lessons</h3>'+(x.lessons.length?x.lessons.map(v=>'<div class="academy-cart-row"><div class="grow"><strong>'+h(v.title)+'</strong><small>'+h(v.level)+' · '+h(v.duration)+' min</small></div><button data-act="academyEditLesson" data-id="'+h(v.id)+'">Edit</button><button data-act="academyDeleteLesson" data-id="'+h(v.id)+'" class="danger">Remove</button></div>').join(''):'<p class="muted">No lessons published.</p>')+'</div>'+(c==='trading'?'<div class="academy-card"><h3>Schedule Live Class</h3>'+(live?'<p>Current: '+h(live.title)+' · '+h(academyDate(live.when))+'</p>':'')+'<form id="academyLiveForm" data-course="'+c+'"><label>Title</label><input id="acLiveTitle" maxlength="120" value="'+h(live?.title||'')+'" required><div class="date-row"><div><label>Date (New York)</label><input id="acLiveDate" type="date" required></div><div><label>Time (New York)</label><input id="acLiveTime" type="time" required></div></div><label>Google Meet or Zoom link</label><input id="acLiveURL" type="url" value="'+h(live?.url||'')+'" required><button type="submit" class="primary">Save Live Class</button>'+(live?'<button type="button" data-act="academyClearLive">Remove Live Class</button>':'')+'</form><p class="muted">Use the meeting service’s waiting room or admission controls for your paid students.</p></div>':'')+'</div></div>';
 el.innerHTML=testSetup+editorPanel+bookingPanel;
}
async function academyAction(a,b){
 const c=b.dataset.course||tab,id=b.dataset.id;
 switch(a){
  case 'academyOpenClassroom':await academyOpenClassroom();break;
  case 'academyReload':await academyMount();break;
  case 'academyAdd':if(!academyIs(c))break;academyCart.add(c);academySaveCart();tab='payment';renderMember();break;
  case 'academyRemoveCart':academyCart.delete(c);academySaveCart();await academyMount();break;
  case 'academyCheckout':{b.disabled=true;try{const r=await api('academyCheckout',{course:c,expectedAmount:6500});location.assign(r.url);}finally{b.disabled=false;}break;}
  case 'academyCancel':case 'academyResume':await academyRenewal(a,c);break;
  case 'academyPortal':{const r=await api('academyPortal',{course:c});location.assign(r.url);break;}
  case 'academySection':academyGo(c,b.dataset.page);break;
  case 'academyPlay':await academyPlay(c,id);break;
  case 'academyCloseLesson':$('academyPlayer').innerHTML='';academyPlayer=null;break;
  case 'academyJoinLive':await academyOpenClassroom();break;
  case 'academyJoinBooking':{const x=await api('academyContent',{course:c});const url=a==='academyJoinLive'&&x.live?.when+7200000>Date.now()?x.live?.url:x.bookings?.find(v=>v.id===id)?.url;if(!x.membership.active||!safeLink(url))throw Error('Class link unavailable. Refresh or contact support.');location.assign(url);break;}
  case 'academyCancelBooking':if(confirm('Cancel this appointment request?')){await api('academyBookingCancel',{course:c,id});await academyMount();}break;
  case 'academyComplete':{await api('academyProgress',{course:c,id,complete:true});b.textContent='Completed';b.disabled=true;toast('Lesson marked complete.');await academyMount();break;}
  case 'academyAdminOpen':await academyAdminLoad(c);break;
  case 'academyDemoRevoke':if(confirm('Revoke the no-payment test preview? The selected member may still test Stripe checkout if configured.')){await api('academyDemoRevoke',{course:c});toast('Test preview access revoked.');await academyAdminLoad(c);}break;
  case 'academyNewLesson':academyAdminRender();break;
  case 'academyEditLesson':academyAdminRender(academyAdminState?.lessons.find(l=>l.id===id));break;
  case 'academyDeleteLesson':if(confirm('Unpublish this written lesson?')){await api('academyRemove',{course:academyAdminCourse,id});await academyAdminLoad(academyAdminCourse);}break;
  case 'academyClearLive':await api('academyLive',{course:academyAdminCourse,clear:true});await academyAdminLoad(academyAdminCourse);break;
 }
}
async function academySubmit(form){
 const c=form.dataset.course,id=form.dataset.id;
 if(form.id==='academyDemoForm'){const r=await api('academyDemoSetup',{course:'trading',email:$('acDemoEmail').value.trim(),when:nyTime($('acDemoDate').value,$('acDemoTime').value),preview:$('acDemoPreview').checked});toast(r.added+' new practice lessons added. '+(r.previewUntil?'Preview enabled for both courses.':'Preview disabled; Stripe test checkout is separate.'));await academyAdminLoad(c);return;}
 if(form.id==='academyQuizForm'){const choice=form.querySelector('input[name="academyAnswer"]:checked');if(!choice)return;const p=await api('academyProgress',{course:c,id,answer:Number(choice.value)});if($('academyQuizStatus'))$('academyQuizStatus').textContent=p.quizPassed?'Correct — quiz passed!':'Not quite. Try again.';const l=academyState?.lessons?.find(x=>x.id===id);if(l)l.quizPassed=p.quizPassed;return;}
 if(form.id==='academyBookingForm'){await api('academyBook',{course:'computer',topic:$('acTopic').value,preferred:nyTime($('acBookDate').value,$('acBookTime').value)});toast('Appointment requested. Awaiting confirmation.');academyPage='sessions';await academyMount();return;}
 if(form.id.startsWith('academyReviewForm-')){const f=new FormData(form),status=f.get('decision');await api('academyBookingReview',{course:'computer',id,status,when:status==='confirmed'?nyTime(f.get('date'),f.get('time')):0,url:f.get('url'),note:f.get('note')});toast('Appointment updated.');await academyAdminLoad('computer');return;}
 if(form.id==='academyLessonForm'){
  const q=$('acQuestion').value.trim();await api('academySave',{course:c,id,notes:$('acNotes').value,title:$('acTitle').value,description:$('acDescription').value,level:$('acLevel').value,duration:Number($('acDuration').value),order:Number($('acOrder').value),assignment:$('acAssignment').value,quiz:q?{question:q,choices:[0,1,2].map(i=>$('acChoice'+i).value),answer:Number($('acAnswer').value)}:null});toast('Lesson published.');await academyAdminLoad(c);
 }else if(form.id==='academyLiveForm'){await api('academyLive',{course:c,title:$('acLiveTitle').value,url:$('acLiveURL').value,when:nyTime($('acLiveDate').value,$('acLiveTime').value)});toast('Live class saved.');await academyAdminLoad(c);}
}

function taxAction(title,k,label){const url=safeLink(links[k]);return '<div class="service"><h3>'+h(title)+'</h3>'+(url?'<a class="academy-btn" href="'+h(url)+'" target="_blank" rel="noopener noreferrer">'+h(label)+'</a>':'<button disabled>'+h(label)+'</button><small>Link not configured yet.</small>')+'</div>';}
function services(k){
 if(academyIs(k)||k==='payment')return academyShell(k);
 if(UPCOMING[k]){const v=UPCOMING[k];return '<section class="academy"><div class="academy-title">'+icon(v.icon)+'<h2>'+h(v.name)+'</h2></div><div class="academy-body">'+academyCover(k)+'<div class="academy-card academy-course-card"><h3>'+h(v.name)+'</h3><p class="academy-intro">'+h(v.intro)+'</p><h3 class="academy-coming">Coming Soon</h3><ul class="academy-checklist academy-planned"><li>Recorded lessons</li><li>Live instructor classes</li><li>Quizzes and assignments</li></ul></div></div></section>';}
 if(k==='tax')return '<section class="academy"><div class="academy-title">'+icon('tax')+'<h2>Tax Services</h2></div><div class="academy-body">'+academyCover('tax')+'<div class="academy-card academy-course-card"><h3>Tax Preparation</h3><p class="academy-intro">Start with an intake and interview, then schedule your appointment.</p><div class="academy-price">$75 – $250</div><h3>Intake &amp; Interview</h3>'+taxAction('English','taxEnglish','Start Intake & Interview')+taxAction('Kreyòl Ayisyen','taxCreole','Kòmanse Entèvyou')+taxAction('Appointment','calendar','Book an Appointment')+(links.mailingAddress?'<div class="service"><h3>Mailing Address</h3><p>'+h(links.mailingAddress)+'</p></div>':'')+(safeLink(links.website)?linkCard('Main Website','website','Open Website'):'')+'</div></div></section>';
 return '<div class="section">'+linkCard(t(20),'website')+'</div>';
}
function profileView(){if(user?._cached)return '<div class="section"><p>Connect to view your profile.</p><button data-act="refresh">Retry connection</button></div>';return `<div class="section"><h2>${h(t(7))}</h2><form id="profileForm" class="profile-form"><label>${h(t(12))}</label><input id="pfFirst" value="${h(user.first)}" required maxlength="60"><label>${h(t(13))}</label><input id="pfLast" value="${h(user.last)}" required maxlength="60"><label>${h(t(14))}</label><input value="${h(user.email)}" readonly><label>${h(t(15))}</label><input id="pfPhone" type="tel" value="${h(user.phone)}" required maxlength="40"><label class="inline-check"><input type="checkbox" id="pfMarketing" ${user.marketing?'checked':''}> Promotional announcements</label><button class="primary" type="submit">${h(t(18))}</button></form><div class="action-bar"><button data-act="enablePush">${h(t(29))}</button><button data-act="pushDiagnostic">Notification Diagnostics</button><button data-act="repairPush">Repair Notifications</button><button data-act="disablePush">Disable Notifications</button><button data-act="install">${h(t(25))}</button><button data-act="password">Change Password</button><button data-act="logout">${h(t(17))}</button><button class="danger" data-act="closeAccount">Close Account</button></div></div>`;}
function chatFrame(){let m=ADMIN?overview?.members.find(x=>x.key===member):null;return `<div class="chat"><header class="chathead"><div class="avatar">${ADMIN?h((m?.first||'?')[0]+(m?.last||'')[0]):'JS'}</div><div class="grow"><strong>${ADMIN?h(m?.first+' '+m?.last):'Jacaspam Support'}</strong>${ADMIN?`<div><small class="contact-info">${h(m?.email||'')} · ${h(m?.phone||'')}</small></div>`:''}</div>${ADMIN?'<button data-act="memberPushTest">Test Notification</button><button data-act="memberPushStatus">Diagnostics</button>':''}<button data-act="chatMenu" aria-label="Chat options">${icon('more')}</button></header><div id="chatStatus" class="chat-status hidden" role="status"></div><div id="messages" class="messages" role="log" aria-live="polite"></div><div id="composeNote" class="compose-note"></div><form id="sendForm" class="composer"><button type="button" data-act="upload" class="round" aria-label="Upload file">${icon('clip')}</button><input id="uploadFile" class="hidden" type="file" accept="image/jpeg,image/png,image/webp,application/pdf"><input id="draft" maxlength="4000" placeholder="${h(t(9))}" autocomplete="off"><button class="round primary" type="submit" aria-label="Send">${icon('send')}</button></form></div>`;}
function chatData(){return ADMIN?{member}:{};}
function observeUpdate(marker){
 if(ADMIN||!Number.isSafeInteger(marker)||marker<=0)return;
 let stored=0;try{stored=Number(localStorage.getItem('jacaspam-update-marker'))||0;}catch{}
 confirmedMark=Math.max(confirmedMark,stored);
 if(updateMark===null)updateMark=confirmedMark;
 if(marker>updateMark)updateMark=marker;
 if(updateMark>confirmedMark)updatePending=true;
}
async function acknowledgeUpdate(marker){
 if(ADMIN||!Number.isSafeInteger(marker)||marker<=0||!updatePending)return;
 const session=token,r=await api('ackUpdate',{marker,version:CONFIG.VERSION});
 if(session!==token||!user)return;
 if(r?.confirmed!==true||r.marker!==marker)throw Error('Refresh confirmation not saved. Please retry.');
 confirmedMark=Math.max(confirmedMark,marker);
 try{localStorage.setItem('jacaspam-update-marker',String(confirmedMark));}catch{}
 if(updateMark===marker)updatePending=false;
}
function refreshSafe(){return !outbox.size&&!deleting.size&&!pushEnrollment&&!$('draft')?.value&&!upload&&!editing&&!reply&&!$('acTopic')?.value&&!$('acBookDate')?.value&&!$('acBookTime')?.value&&!document.querySelector('#academyQuizForm input:checked');}
function applyMeta(m){
 updateVersionInfo(m);applyBadgeSnapshot(m.badge,m.notifications);
 links=m.links||links;if(m.vapidPublicKey)vapid=m.vapidPublicKey;
 if($('bellBadge')){$('bellBadge').textContent=notificationCount;$('bellBadge').classList.toggle('hidden',!notificationCount);}
 observeUpdate(m.update);
}
function renderChatStatus(){const el=$('chatStatus');if(!el)return;const text=chatError&&!chatLoaded?'Unable to retrieve messages. Tap Refresh to retry.':'';el.textContent=text;el.classList.toggle('hidden',!text);}
async function loadChat(){
 if(!user||document.hidden||(!ADMIN&&tab!=='chat')||(ADMIN&&!member)||deleting.has(member))return;
 const target=member,epoch=chatEpoch,session=token,data={...chatData(),readMode:'explicit'};
 const current=()=>!!user&&session===token&&target===member&&epoch===chatEpoch&&(ADMIN||tab==='chat');
 try{
  let result;
  if(!legacyChat){
   try{result=await api('sync',data);if(!Array.isArray(result?.messages)){if(Array.isArray(result)){result={messages:result};legacyChat=true;}else throw Error('Chat synchronization response unavailable.');}}
   catch(e){if(!current())return;if(!/unknown action|unsupported action|not found|sync.*unavailable|synchronization response unavailable/i.test(e.message))throw e;legacyChat=true;result={messages:await api('chat',data)};}
  }else result={messages:await api('chat',data)};
  if(!current())return;
  if(!Array.isArray(result.messages))throw Error('Invalid chat response. Please retry.');
  // A successful, validated response is the only way to replace the displayed history.
  if(result.messages.some(m=>!m||typeof m.id!=='string'||!['member','support'].includes(m.sender)))throw Error('Invalid chat response. Please retry.');
  applyMeta(result);const knownRead=new Set(chat.filter(m=>m.read).map(m=>m.id));chat=result.messages.map(m=>knownRead.has(m.id)?{...m,read:true}:m);chatLoaded=true;chatError='';for(const row of chat){if(row.clientId)outbox.delete(row.clientId);}renderMessages();renderChatStatus();saveMemberCache();scheduleRead();
 }catch(e){if(!current())return;chatError=chatLoaded?'':'Could not load messages.';renderChatStatus();renderMessages();throw e;}
}
function visibleMessages(){const d=deleting.get(member),saved=d?chat.filter(m=>!d.clear&&m.id!==d.id):chat;return [...saved,...[...outbox.values()].filter(m=>m.target===member&&!chat.some(x=>x.clientId===m.clientId))];}
async function beginDelete(kind,id){
 if(!user||needsHydrate)throw Error('Connect to Jacaspam before deleting messages.');
 const target=member,session=token,clear=kind==='clearChat'||kind==='deleteChat',everyone=kind==='deleteEveryone';
 if(deleting.has(target))throw Error('A deletion is already being saved in this conversation.');
 if(!clear&&!chat.some(m=>m.id===id))return;
 if(!confirm(clear?'Remove all messages from your view of this conversation? This does not delete the member account or the other participant’s history.':everyone?'Delete your message for everyone?':'Delete this message for you?'))return;
 const d={clear,id,session,target};deleting.set(target,d);chatEpoch++;closeDialog();renderMessages();toast(clear?'Clearing conversation…':'Deleting message…');
 try{
  const result=await api(clear?'clearChat':'delete',{...(ADMIN?{member:target}:{}),...(clear?{}:{id,everyone})});
  if(session!==token||!user)return;
  if(!result)throw Error('Deletion not confirmed.');
  chatEpoch++;if(member===target){chat=clear?[]:chat.filter(m=>m.id!==id);if(editing&&(clear||editing===id)){editing=null;composeNote();}if(reply&&(clear||reply.id===id)){reply=null;composeNote();}}
  if(result?.badge)applyMeta(result);
  deleting.delete(target);if(member===target){renderMessages();saveMemberCache();}
  if(kind==='deleteChat'&&ADMIN&&member===target&&!$('draft')?.value&&!upload&&![...outbox.values()].some(m=>m.target===target)){
   member='';chat=[];chatLoaded=false;chatError='';chatSignature='';if($('adminConversation'))$('adminConversation').innerHTML='<div class="chathead"><strong>Select a Member</strong></div><div class="chat-empty">Select a member to view messages.</div>';renderContacts();
  }
  toast(clear?'Chat cleared from your view.':'Message deleted.');if(ADMIN)lastMeta=0;nextPoll=0;
 }catch(e){
  if(session===token&&user){deleting.delete(target);chatEpoch++;if(member===target)renderMessages();toast('Deletion not confirmed. Messages restored while we check. '+e.message);nextPoll=0;}
 }finally{if(deleting.get(target)===d)deleting.delete(target);}
}

function renderMessages(force=false){const el=$('messages');if(!el)return;const rows=visibleMessages();let sig=JSON.stringify([chatLoaded,chatError,rows.map(({request,...m})=>m)]);if(!force&&sig===chatSignature){renderChatStatus();return;}let bottom=force||el.scrollHeight-el.scrollTop-el.clientHeight<90;chatSignature=sig;const side=ADMIN?'support':'member';el.innerHTML=rows.length?rows.map(m=>`<article data-mid="${h(m.id)}" class="bubble ${m.sender===side?'own':''}"><div class="sender">${m.sender===side?'You':m.sender==='support'?'Jacaspam Support':h(overview?.members.find(x=>x.key===member)?.first||'Member')}</div>${m.reply?`<div class="quote">${h(m.reply)}</div>`:''}${h(m.text)}${m.attachment?(m.pending||m.failed?`<small class="attachment">${icon('clip')} ${h(m.attachment.name)}</small>`:`<button class="attachment" data-act="download" data-id="${h(m.attachment.id)}">${icon('clip')} ${h(m.attachment.name)}</button>`):''}<div class="meta">${m.edited?'Edited · ':''}${h(new Date(m.at).toLocaleTimeString([], {hour:'numeric',minute:'2-digit'}))}${m.sender===side?`<span class="check ${m.read?'read':''}" title="${m.failed?'Not confirmed':m.pending?'Sending':m.read?'Read':'Saved'}">${m.failed?'!':m.pending?'✓':'✓✓'}</span>`:''}${m.failed?`<button class="retry" data-act="retrySend" data-id="${h(m.clientId)}">Retry</button>`:m.pending?'':`<button data-act="messageMenu" data-id="${h(m.id)}" aria-label="Message options">${icon('more')}</button>`}</div></article>`).join(''):(deleting.has(member)?'<div class="center muted">Saving deletion…</div>':chatLoaded?'<div class="center muted">No messages yet.</div>':'');renderChatStatus();if(bottom)el.scrollTop=el.scrollHeight;el.onscroll=scheduleRead;scheduleRead();}
async function sendPending(m){
 const session=token;m.pending=true;m.failed=false;chatEpoch++;renderMessages(true);
 try{let r=await api('send',m.request);if(token!==session||!user)return;chatEpoch++;outbox.delete(m.clientId);
 if(member===m.target){let saved={id:r.id,clientId:m.clientId,sender:m.sender,text:m.text,reply:m.reply,at:r.at||m.at,attachment:r.attachment||null,read:!!r.read,edited:false};if(!chat.some(x=>x.id===r.id))chat.push(saved);if(chat.length>150)chat=chat.slice(-150);renderMessages(true);saveMemberCache();}
 }catch(e){if(token===session&&user){m.pending=false;m.failed=true;renderMessages(true);toast('Message not confirmed. Tap Retry.');}}
}
function composeNote(){let el=$('composeNote');if(!el)return;let msg=editing?'Editing message':reply?'Replying to: '+(reply.text||'Attachment'):'';if(upload)msg+=(msg?' · ':'')+'Attachment: '+upload.name;el.innerHTML=msg?`<div class="row between"><small>${h(msg)}</small><button data-act="cancelCompose">Cancel</button></div>`:'';}
function clearCompose(){reply=null;editing=null;upload=null;if($('draft'))$('draft').value='';if($('uploadFile'))$('uploadFile').value='';composeNote();}
function dialog(title,body,cls=''){modal.innerHTML=`<div class="modal-back ${cls}"><section class="modal" role="dialog" aria-modal="true" aria-label="${h(title)}"><h2>${h(title)}</h2>${body}</section></div>`;}
function closeDialog(){modal.replaceChildren();}
function messageMenu(id){let m=chat.find(x=>x.id===id);if(!m)return;let own=m.sender===(ADMIN?'support':'member');dialog('Message options',`<div class="menu"><button data-act="reply" data-id="${h(id)}">Reply</button><button data-act="copy" data-id="${h(id)}">Copy</button>${own?`<button data-act="edit" data-id="${h(id)}">Edit</button>`:''}<button class="danger" data-act="delete" data-id="${h(id)}">Delete for Me</button>${own?`<button class="danger" data-act="deleteEveryone" data-id="${h(id)}">Delete for Everyone</button>`:''}<button data-act="closeModal">Cancel</button></div>`);}
function chatMenu(){dialog('Chat options','<div class="menu"><button class="danger" data-act="clearChat">Delete All Messages</button><button class="danger" data-act="deleteChat">Delete Chat</button><button data-act="closeModal">Cancel</button></div>');}
async function fileData(f){if(f.size>2097152)throw Error('Maximum file size is 2 MB.');if(!['image/jpeg','image/png','image/webp','application/pdf'].includes(f.type))throw Error('Only JPEG, PNG, WebP and PDF files.');let base64=await new Promise((resolve,reject)=>{let r=new FileReader();r.onload=()=>resolve(String(r.result).split(',')[1]);r.onerror=reject;r.readAsDataURL(f);});return {name:f.name,type:f.type,base64};}
async function download(id){let a=await api('attachment',{...chatData(),id});let bytes=Uint8Array.from(atob(a.base64),x=>x.charCodeAt(0));let url=URL.createObjectURL(new Blob([bytes],{type:'application/octet-stream'})),el=document.createElement('a');el.href=url;el.download=a.name;document.body.append(el);el.click();el.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);}
async function loadNotifications(){let n=await api('notifications');if(!$('noticeList'))return; $('noticeList').innerHTML=`<h2>${h(t(8))}</h2>${n.length?n.map(x=>`<div class="notice"><p>${h(x.kind)} ${x.read?'':'•'}</p><small>${h(new Date(x.at).toLocaleString())}</small></div>`).join(''):'<p>No notifications.</p>'}<button data-act="readNotifications">Mark all messages as read</button>`;}
function groupLinkLabel(k){return {website:'Main website',payment:'Other payment link (not class subscriptions)',trading:'Trading Class (reserved)',english:'English Class (Coming Soon)',computer:'Computer Skills (reserved)',taxEnglish:'Tax intake — English',taxCreole:'Tax intake — Kreyòl Ayisyen',calendar:'Calendar / Zoom booking',mailingAddress:'Business mailing address',...courseNames}[k]||k;}
function renderAdmin(){let o=overview||{members:[],settings:{},links:{},count:0,online:0,unread:0},s=o.settings||{};app.innerHTML=`<div class="admin-shell"><header class="admin-header"><div class="row between wrap"><h1>Jacaspam Admin</h1><div class="row"><button data-act="enablePush">Enable Notifications</button><button data-act="testPush">Test Notification</button><button data-act="pushDiagnostic">Notification Diagnostics</button><button data-act="repairPush">Repair Notifications</button><button data-act="password">Change Password</button><button data-act="logout">Sign Out</button></div></div><p>Administrator Dashboard</p><button data-act="refresh">${icon('refresh')} Refresh Admin Dashboard</button> <button class="primary" data-act="forceUpdate">${icon('refresh')} Send Refresh / Update to Members</button></header><section class="admin-card"><h2>Application Update Management</h2><label class="inline-check"><input type="checkbox" id="monthly" ${s.monthly?'checked':''}> Automatic monthly refresh</label><p class="muted">Last Thursday of each month at 8:00 AM (New York). Off by default.</p><button data-act="monthly">Save Monthly Setting</button><p id="monthlyStatus" class="muted">Automatic monthly refresh: ${s.monthly?'Enabled':'Disabled'}</p><hr><h3>Schedule a Mandatory Update</h3><div class="date-row"><div><label>Date</label><input type="date" id="updateDate"></div><div><label>Time (New York)</label><input type="time" id="updateTime" value="08:00"></div></div><div class="action-bar"><button data-act="schedule">Schedule Update</button><button data-act="cancelSchedule">Cancel Schedule</button></div><p id="scheduleStatus" class="muted">${s.scheduled>Date.now()?h(s.scheduleLabel):'No future one-time update scheduled.'}</p><hr><h3>Immediate Update</h3><p>Deploy and test the new version first. Connected members refresh automatically; closed or offline apps refresh when reopened.</p><button class="primary" data-act="forceUpdate">${icon('refresh')} Force Refresh All Members</button><p id="refreshStatus" class="muted">${s.refresh?'Last required refresh: '+h(new Date(s.refresh).toLocaleString('en-US',{timeZone:'America/New_York'})):'No immediate refresh required.'}</p><p id="refreshReport" class="muted">${h(updateReportText(s))}</p><button data-act="reloadSettings">Reload Settings</button></section><section class="admin-card"><h2>Send Announcement to All Members</h2><p>Send a private message through Jacaspam Support. Promotional announcements go only to opted-in members.</p><form id="announcementForm"><textarea id="announcement" rows="4" maxlength="4000" placeholder="Write your announcement…" required></textarea><label class="inline-check"><input type="checkbox" id="promo" checked> Promotional announcement</label><button class="primary" type="submit">Send to All Members</button></form></section><section class="stats"><div class="stat">Total Members<strong id="totalCount">${o.count}</strong></div><div class="stat">Unread Messages<strong id="unreadCount">${o.unread}</strong></div><div class="stat">Members Online<strong id="onlineCount">${o.online}</strong></div></section><section class="admin-chat"><aside class="contacts"><div class="section"><h3>Conversations</h3><input id="searchMembers" placeholder="Search name, email or phone…"></div><div id="contactList"></div></aside><div id="adminConversation">${member?chatFrame():`<div class="chathead">${icon('chat')} <strong>Select a Member</strong></div><div class="chat-empty">Select a member to view messages.</div>`}</div></section>${academyAdminShell()}<section class="admin-card"><h2>Service Management</h2><form id="linksForm"><div class="linksgrid">${Object.entries(o.links||{}).filter(([k])=>!academyIs(k)&&!UPCOMING[k]).map(([k,v])=>`<div><label>${h(groupLinkLabel(k))}</label>${k==='mailingAddress'?`<textarea data-link="${k}" rows="2" maxlength="500">${h(v)}</textarea>`:`<input type="url" data-link="${k}" value="${h(v)}" placeholder="https://…" maxlength="1000">`}</div>`).join('')}</div><button type="submit" class="primary">Save Service Links</button></form></section>${footer()}</div>`;renderContacts();if(member){chatSignature='';renderMessages(true);}}
function renderContacts(){let el=$('contactList');if(!el||!overview)return;let query=($('searchMembers')?.value||'').trim().toLowerCase();el.innerHTML=overview.members.filter(m=>[m.first,m.last,m.email,m.phone].join(' ').toLowerCase().includes(query)).sort((a,b)=>b.lastAt-a.lastAt).map(m=>`<button class="contact ${member===m.key?'active':''}" data-act="selectMember" data-id="${h(m.key)}"><div class="avatar">${h(((m.first||'?')[0]+(m.last||'')[0]).toUpperCase())}</div><div class="grow"><strong>${h(m.first+' '+m.last)}</strong><small>${h(m.email)}</small><small>${h(m.lastMessage||'No messages')}</small><span class="${m.online?'online':'offline'}">${m.online?'● Online':'Offline'}</span></div>${m.unread?`<span class="pill">${m.unread}</span>`:''}</button>`).join('')||'<p class="center muted">No members found.</p>';}
async function adminRefresh(){const session=token;let o=await api('adminOverview');if(session!==token||!user)return o;if(!validOverview(o))throw Error('Administrator dashboard response unavailable.');overview=o;applyMeta(o);applyBadgeSnapshot(o.badge,o.unread);updateReport(o.settings);if($('totalCount')){$('totalCount').textContent=o.count;$('unreadCount').textContent=o.unread;$('onlineCount').textContent=o.online;renderContacts();}return o;}
function updateReportText(s){const r=s?.report;if(!r||!r.marker)return 'No refresh request to confirm yet.';const versions=Object.entries(r.versions||{}).map(([v,n])=>v+': '+n).join(', ');return r.confirmed+' of '+r.total+' member accounts confirmed a refresh.'+(versions?' Reported app versions: '+versions+'.':'')+' Offline members confirm when they reopen the app.';}
function updateReport(s){if($('refreshReport'))$('refreshReport').textContent=updateReportText(s);if($('refreshStatus'))$('refreshStatus').textContent=s?.refresh?'Last required refresh: '+new Date(s.refresh).toLocaleString('en-US',{timeZone:'America/New_York'}):'No immediate refresh required.';}
function refreshSettings(s){updateReport(s);if(overview)overview.settings=s;if($('monthly')){$('monthly').checked=s.monthly;$('monthlyStatus').textContent='Automatic monthly refresh: '+(s.monthly?'Enabled':'Disabled');$('scheduleStatus').textContent=s.scheduled>Date.now()?s.scheduleLabel:'No future one-time update scheduled.';$('refreshStatus').textContent=s.refresh?'Last required refresh: '+new Date(s.refresh).toLocaleString('en-US',{timeZone:'America/New_York'}):'No immediate refresh required.';}}
function nyTime(date,time){if(!date||!time)throw Error('Choose date and time.');let [y,m,d]=date.split('-').map(Number),[hh,mm]=time.split(':').map(Number),desired=Date.UTC(y,m-1,d,hh,mm),guess=desired;let fmt=new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});for(let i=0;i<3;i++){let p=Object.fromEntries(fmt.formatToParts(new Date(guess)).map(x=>[x.type,x.value]));let actual=Date.UTC(+p.year,+p.month-1,+p.day,+p.hour,+p.minute);guess+=desired-actual;}let p=Object.fromEntries(fmt.formatToParts(new Date(guess)).map(x=>[x.type,x.value]));if(+p.hour!==hh||+p.minute!==mm||+p.day!==d)throw Error('That time does not exist due to daylight saving time.');return guess;}
function isIOS(){return /iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);}
function standalone(){return matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;}
function installPrompt(){if(standalone()){toast('Jacaspam is already installed.');return;}dialog(t(25),`<div class="modal-icon">J</div><p>${h(t(26))}</p>${isIOS()?'<img src="iphone-install.gif" alt="Animated guide: Share, Add to Home Screen, Add"><p>Open in Safari, tap Share, select Add to Home Screen, then Add.</p>':installEvent?'':'<p>Open your browser menu and select Install app or Add to Home Screen.</p>'}<button class="primary" data-act="installNow">${h(isIOS()||!installEvent?t(31):t(27))}</button><button data-act="dismissInstall">${h(t(28))}</button>`,'install-top');}
function pushPrompt(){dialog(t(29),`<div class="modal-icon">${icon('bell')}</div><p>${h(t(30))}</p><button class="primary" data-act="enablePush">${h(t(29))}</button><button data-act="dismissPush">${h(t(28))}</button>`);}
async function maybePrompts(){
 if(!user||needsHydrate||modal.childElementCount||pushEnrollment)return;
 if(!ADMIN&&!standalone()&&!dismissedInstall&&!sessionStorage.getItem('jacaspam-install-dismissed')){installPrompt();return;}
 if(!('Notification' in window)||!('PushManager' in window)||(isIOS()&&!standalone()))return;
 if(Notification.permission==='granted'){try{if(await subscribeExisting())return;pushPrompt();return;}catch(e){console.warn('Notification registration needs attention.');}}
 if(Notification.permission!=='denied'&&!dismissedPush&&!sessionStorage.getItem('jacaspam-push-dismissed'))pushPrompt();
}
function fromB64(s){return Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')+'='.repeat((4-s.length%4)%4)),x=>x.charCodeAt(0));}
async function serviceWorker(){if(!('serviceWorker' in navigator))throw Error('This browser does not support notifications.');return Promise.race([navigator.serviceWorker.ready,new Promise((_,reject)=>setTimeout(()=>reject(Error('App service worker is not ready. Refresh and try again.')),10000))]);}
async function saveSubscription(sub){
 const session=token;if(!session||!user)throw Error('Please sign in.');if(subscriptionSave?.session===session&&subscriptionSave?.endpoint===sub.endpoint)return subscriptionSave.promise;
 const task=(async()=>{const d=sub.toJSON();if(!d.keys?.p256dh||!d.keys?.auth)throw Error('Notification subscription keys are missing.');
 await api('subscribe',{endpoint:sub.endpoint,p256dh:d.keys.p256dh,auth:d.keys.auth});if(session!==token)return false;
 pushRegistered=sub.endpoint;lastPushSave=Date.now();if(badgeSnapshot){const r=await serviceWorker();if(session!==token)return false;r.active?.postMessage({type:'JACASPAM_PUSH_BIND',owner:badgeSnapshot.owner});r.active?.postMessage({type:'JACASPAM_BADGE_SNAPSHOT',...badgeSnapshot});}return true;})();
 const record={session,endpoint:sub.endpoint,promise:task};subscriptionSave=record;try{return await task;}finally{if(subscriptionSave===record)subscriptionSave=null;}
}
function matchingKey(sub){if(!sub?.options?.applicationServerKey)return true;let a=new Uint8Array(sub.options.applicationServerKey),b=fromB64(vapid);return a.length===b.length&&a.every((x,i)=>x===b[i]);}
async function subscribeExisting(force=false){if(!vapid||Notification.permission!=='granted'||!user)return false;const session=token;if(pushEnrollment?.session===session)return false;let r=await serviceWorker(),sub=await r.pushManager.getSubscription();if(session!==token||!sub||!matchingKey(sub))return false;if(!force&&pushRegistered===sub.endpoint&&Date.now()-lastPushSave<300000)return true;return saveSubscription(sub);}
async function enablePush(){
 if(pushEnrollment?.session===token){toast('Notification registration is already in progress.');return;}
 if(!user||needsHydrate)throw Error('Connect to Jacaspam before enabling notifications.');
 if(isIOS()&&!standalone()){closeDialog();installPrompt();return;}
 if(!('Notification' in window)||!('PushManager' in window))throw Error('Notifications are not supported in this browser.');
 if(!/^[A-Za-z0-9_-]{87}$/.test(vapid))throw Error('Push server keys are missing or invalid.');
 const session=token,job={session};pushEnrollment=job;dismissedPush=true;closeDialog();
 try{
  // Request permission on the original click, not after awaiting the server.
  const requested=Notification.permission==='granted'?Promise.resolve('granted'):Notification.requestPermission();
  toast('Enabling notifications…');const permission=await requested;if(session!==token)return;
  if(permission!=='granted'){toast('Permission not granted. You can change this in browser settings.');return;}
  toast('Permission accepted. Registering this device…');
  let r=await serviceWorker(),sub=await r.pushManager.getSubscription();if(session!==token)return;
  if(sub&&!matchingKey(sub)){await api('unsubscribe',{endpoint:sub.endpoint}).catch(()=>{});if(session!==token)return;await sub.unsubscribe();sub=null;}
  if(!sub)sub=await r.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:fromB64(vapid)});
  if(session!==token)return;
  if(await saveSubscription(sub)&&session===token)toast(ADMIN?'Notifications enabled. Use Test Notification to verify delivery.':'Notifications enabled.');
 }catch(e){if(session===token)toast('Notifications not registered: '+e.message+' Try Repair Notifications.');}
 finally{if(pushEnrollment===job)pushEnrollment=null;}
}
async function testPush(){if(!await subscribeExisting(true))throw Error('Enable Notifications first.');let r=await api('pushTest',{endpoint:pushRegistered}),d=r.delivery||{};if(d.accepted)toast('Test accepted by push service. Check your device notifications.');else if(d.configurationMissing)toast('Server notification keys are missing.');else if(d.expired||d.resubscribe){pushRegistered='';toast('Subscription expired. Disable and enable notifications again.');}else toast('Test not accepted. Check Worker logs and notification keys.');}
function deliveryText(d){if(!d)return 'No delivery result recorded.';return d.targets===0?'No registered device. Enable notifications on the member phone.':(d.accepted||0)+' accepted · '+(d.failed||0)+' failed · '+Object.entries(d.statuses||{}).map(([k,v])=>k+': '+v).join(', ');}
async function localPushDiagnostic(){
 try{const r=await serviceWorker();if(!r.active||typeof MessageChannel==='undefined')return null;return await new Promise(resolve=>{const ch=new MessageChannel(),timer=setTimeout(()=>resolve(null),2000);ch.port1.onmessage=e=>{clearTimeout(timer);resolve(e.data);};r.active.postMessage({type:'JACASPAM_DIAGNOSTIC'},[ch.port2]);});}catch{return null;}
}
async function pushDiagnostic(target=''){
 const mine=!target;let sub=null,local=null,swReady=false,matched=false;
 if(mine){try{let r=await serviceWorker();swReady=!!r.active;sub=await r.pushManager.getSubscription();matched=!!sub&&!!vapid&&matchingKey(sub);}catch{}local=await localPushDiagnostic();}
 const d=await api(mine?'pushStatus':'adminPushStatus',mine?{endpoint:sub?.endpoint||''}:{member:target});
 const last=d.lastDelivery, v=d.vapid||{}, lines=[
 ['App version',CONFIG.VERSION],['Worker version',d.workerVersion||workerVersion||'Unknown'],['Apps Script version',backendVersion||'Unknown'],
 ...(mine?[['Notification permission',typeof Notification!=='undefined'?Notification.permission:'Unsupported'],['Installed app',standalone()?'Yes':'No'],['Service worker',swReady?'Active':'Not ready'],['Service worker version',local?.version||'Unknown — update may be pending'],['Registered account binding',local?.bound?'Present':'Not bound'],['Browser subscription',sub?'Present':'Missing'],['Subscription key matches',!sub?'No subscription':!sub.options?.applicationServerKey?'Browser does not expose key':matched?'Yes':'No'],['This device registered in database',d.currentRegistered?'Yes':'No'],['Local push received',local?.last?new Date(local.last.at).toLocaleString():'No event captured'],['Local notification result',local?.last?(local.last.test?'Test: ':'Message: ')+local.last.result:'Not recorded']]:[]),
 ['Registered devices',String(d.registered||0)],['VAPID signing test',v.signable?'Passed':'Failed'],['VAPID contact',v.subjectValid?'Valid':'Missing or invalid'],['Public/private key match',v.configuredPublicMatches?'Yes':'Mismatch (derived public key used)'],['Last server delivery',last?new Date(last.at).toLocaleString()+' — '+deliveryText(last):'None recorded']
 ];
 dialog('Notification Diagnostics',lines.map(([k,val])=>'<div class="diag-row"><strong>'+h(k)+'</strong><span>'+h(val)+'</span></div>').join('')+'<p class="muted">Accepted means the push provider accepted the request; it does not prove the phone displayed or sounded the alert.</p><button data-act="closeModal">Close</button>');
}
async function repairPush(){
 if(!confirm('Repair notifications on this browser? This replaces only this device’s push subscription.'))return;
 const r=await serviceWorker(),old=await r.pushManager.getSubscription();
 if(old){await api('unsubscribe',{endpoint:old.endpoint}).catch(()=>{});await old.unsubscribe();}
 pushRegistered='';lastPushSave=0;await enablePush();
}
async function memberPushTest(){
 if(!ADMIN||!member)throw Error('Select a member first.');
 if(!confirm('Send a test notification to this member’s registered devices?'))return;
 const r=await api('adminPushTest',{member});dialog('Background notification test','<p>'+h(deliveryText(r.delivery))+'</p><p>Check the selected member’s phone while the app is closed. Then open Profile → Notification Diagnostics on the phone.</p><button data-act="closeModal">Close</button>');
}
async function disablePush(){if(!('serviceWorker' in navigator))return;let r=await navigator.serviceWorker.getRegistration(),s=r&&await r.pushManager.getSubscription();if(s){await api('unsubscribe',{endpoint:s.endpoint});await s.unsubscribe();}pushRegistered='';await clearDeviceNotifications();toast('Notifications disabled for this device.');}
async function latestBuild(){
 const u=new URL('config.js',location.href);u.searchParams.set('jacaspamVersionCheck',String(Date.now()));
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),6000);
 try{const res=await fetch(u.href,{cache:'no-store',signal:controller.signal});if(!res.ok)throw Error('Published version unavailable.');
 const m=(await res.text()).match(/VERSION\s*:\s*['"](\d+\.\d+\.\d+)['"]/);if(!m)throw Error('Published version unavailable.');return m[1];}
 finally{clearTimeout(timer);}
}
async function swBuild(worker){if(!worker||typeof MessageChannel==='undefined')return '';try{return await new Promise(resolve=>{const ch=new MessageChannel(),timer=setTimeout(()=>{ch.port1.close();resolve('');},900);ch.port1.onmessage=e=>{clearTimeout(timer);ch.port1.close();resolve(e.data?.version||'');};worker.postMessage({type:'JACASPAM_VERSION'},[ch.port2]);});}catch{return '';}}
async function checkAppUpdate(strict=false){
 lastBuildCheck=Date.now();
 let expected='';try{expected=await latestBuild();}catch(e){if(strict)throw e;}
 const unsafe=()=>!refreshSafe()||ADMIN&&document.querySelector('#academyLessonForm :focus,#academyLiveForm :focus,#academyDemoForm :focus,#linksForm :focus,#announcementForm :focus');
 if(unsafe()){if(strict&&expected&&expected!==CONFIG.VERSION)throw Error('Update is waiting for unsaved work.');return false;}
 const reload=async()=>{await saveMemberCache();location.reload();return true;};
 const networkReload=async()=>{const u=new URL(location.href);if(u.searchParams.get('jacaspamBuild')===expected)throw Error('New version not loaded. Retry later.');u.searchParams.set('jacaspamBuild',expected);await saveMemberCache();location.replace(u.href);return true;};
 if(!('serviceWorker' in navigator)){if(expected&&expected!==CONFIG.VERSION)return networkReload();return false;}
 const r=await navigator.serviceWorker.getRegistration();
 if(!r){if(expected&&expected!==CONFIG.VERSION)return networkReload();return false;}
 await Promise.race([r.update().catch(()=>{}),new Promise(resolve=>setTimeout(resolve,5000))]);
 if(!r.waiting&&r.installing)await new Promise(resolve=>{const w=r.installing;let done=false;const finish=()=>{if(done)return;done=true;w.removeEventListener('statechange',changed);resolve();};const changed=()=>{if(['installed','activated','redundant'].includes(w.state))finish();};w.addEventListener('statechange',changed);setTimeout(finish,5000);changed();});
 if(unsafe()){if(strict&&expected&&expected!==CONFIG.VERSION)throw Error('Update is waiting for unsaved work.');return false;}
 const waiting=r.waiting;
 if(waiting){
  const waitingVersion=await swBuild(waiting);
  if(!expected||!waitingVersion||waitingVersion===expected){
   const changed=new Promise(resolve=>{const fn=()=>{navigator.serviceWorker.removeEventListener('controllerchange',fn);resolve(true);};navigator.serviceWorker.addEventListener('controllerchange',fn);setTimeout(()=>{navigator.serviceWorker.removeEventListener('controllerchange',fn);resolve(false);},5000);});
   waiting.postMessage('SKIP_WAITING');await changed;
  }
 }
 const activeVersion=await swBuild(navigator.serviceWorker.controller||r.active);
 if(expected&&expected!==CONFIG.VERSION){if(activeVersion===expected)return reload();throw Error('New app version is still installing; refresh again shortly.');}
 if(!expected&&activeVersion&&activeVersion!==CONFIG.VERSION)return reload();
 if(waiting&&activeVersion&&activeVersion!==CONFIG.VERSION)return reload();
 return false;
}
async function refreshApp(){
 if(refreshing)return;if(!refreshSafe()){toast('Refresh waiting. Finish or cancel your unsaved work first.');return;}if(deleting.has(member)){toast('Deletion is being saved. Please wait.');return;}refreshing=true;const session=token;const b=document.querySelector('[data-act="refresh"]');if(b){b.disabled=true;b.setAttribute('aria-busy','true');}
 try{
  if(!user||needsHydrate){if(token)await connect();else renderAuth();return;}
  // In-place synchronization preserves chat and draft even if a request fails.
  if(ADMIN){const o=await adminRefresh();if(session!==token||!user)return;if(member)await loadChat();if(!o?.backendVersion){const m=await api('me');if(session===token)applyMeta(m);}}
  else if(tab==='chat'){
   let m;try{m=await api('boot');}catch(e){if(!/unknown action|unsupported action|not found/i.test(e.message))throw e;}
   if(m&&chatValid(m.messages)&&session===token){applyMeta(m);const knownRead=new Set(chat.filter(v=>v.read).map(v=>v.id));chat=m.messages.map(v=>knownRead.has(v.id)?{...v,read:true}:v);chatLoaded=true;chatError='';renderMessages();scheduleRead();saveMemberCache();}
   else{await loadChat();const m=await api('me');if(session!==token||!user)return;applyMeta(m);}
  }else{if(session!==token||!user)return;const m=await api('me');if(session!==token||!user)return;applyMeta(m);}
  if(!ADMIN&&tab==='notifications')await loadNotifications();else if(!ADMIN&&tab!=='chat'&&tab!=='profile'&&$('content')){$('content').innerHTML=services(tab);if((academyIs(tab)||tab==='payment')&&await academyMount()!==true)throw Error('Class refresh interrupted');}
  lastMeta=Date.now();const delivered=updateMark;const reloaded=await checkAppUpdate(true);
  if(reloaded)return;
  if(refreshSafe())await acknowledgeUpdate(delivered);
  toast('Application refreshed.');
 }catch(e){if(user){toast('Refresh not confirmed. '+(e.message||'Try again.')+' Your messages are kept.');await checkAppUpdate().catch(()=>{});}}
 finally{refreshing=false;if(b){b.disabled=false;b.removeAttribute('aria-busy');}nextPoll=0;}
}
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEvent=e;});window.addEventListener('appinstalled',()=>{installEvent=null;closeDialog();dismissedInstall=true;setTimeout(maybePrompts,250);});
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{});
async function poll(force=false){
 if(needsHydrate&&token&&!resetToken&&!document.hidden&&navigator.onLine){if(!hydrating&&(force||Date.now()>=nextPoll))connect();return;}
 if(resetToken||!user||hydrating||pollBusy||actionBusy||refreshing||document.hidden||!navigator.onLine||(!force&&Date.now()<nextPoll))return;
 pollBusy=true;const session=token;
 try{
  if((!ADMIN&&tab==='chat')||(ADMIN&&member))await loadChat();
  if(token!==session||!user)return;
  if(force||Date.now()-lastMeta>=(ADMIN&&!member?12000:15000)){
   lastMeta=Date.now();if(ADMIN){const o=await adminRefresh();if(!o?.backendVersion){const m=await api('me');if(token===session)applyMeta(m);}}else {const m=await api('me');if(token!==session||!user)return;applyMeta(m);}
  }
  if(updatePending&&refreshSafe()){await refreshApp();}
  else if(refreshSafe()&&Date.now()-lastBuildCheck>60000)await checkAppUpdate();
  nextPoll=Date.now()+3500;
 }catch(e){nextPoll=Date.now()+5000;if(user)console.warn('Chat sync will retry.');}finally{pollBusy=false;}
}
setInterval(poll,1000);document.addEventListener('visibilitychange',()=>{if(!document.hidden){if(!resetToken&&token&&(needsHydrate||!user||!document.querySelector('.shell,.admin-shell')))connect();else poll(true);scheduleRead();if(user&&'Notification' in window&&Notification.permission==='granted')subscribeExisting().catch(()=>{});}});window.addEventListener('online',()=>{if(!resetToken&&token&&(needsHydrate||!user||!document.querySelector('.shell,.admin-shell')))connect();else poll(true);scheduleRead();});
if('serviceWorker' in navigator)navigator.serviceWorker.addEventListener('message',e=>{if(e.data?.type==='JACASPAM_PUSH')poll(true);});
if('serviceWorker' in navigator)navigator.serviceWorker.addEventListener('controllerchange',()=>{if(badgeSnapshot)postBadge({type:'JACASPAM_BADGE_SNAPSHOT',...badgeSnapshot});if(user&&typeof Notification!=='undefined'&&Notification.permission==='granted')subscribeExisting(true).catch(()=>{});});
async function action(button){const a=button.dataset.act,id=button.dataset.id;if(a.startsWith('academy'))return academyAction(a,button);let m=chat.find(x=>x.id===id);switch(a){
case 'toggleAuth':reg=!reg;renderAuth();break;
case 'showPassword':{const input=$(button.dataset.field||'password');if(!input)break;input.type=input.type==='password'?'text':'password';const visible=input.type==='text';button.innerHTML=passwordEye(visible);button.setAttribute('aria-label',(visible?authWords().hide:authWords().show)+' '+t(16));button.setAttribute('aria-pressed',String(visible));break;}
case 'tab':if(tab==='chat'&&($('draft')?.value||upload)&&!confirm('Discard the unsent message?'))return;clearCompose();tab=button.dataset.tab;if(tab==='trading')tradingAutoOpen=true;renderMember();if(tab==='chat')await loadChat();break;
case 'profile':case 'notifications':if(tab==='chat'&&($('draft')?.value||upload)&&!confirm('Discard the unsent message?'))return;clearCompose();tab=a;renderMember();break;
case 'closeModal':closeDialog();break;
case 'messageMenu':messageMenu(id);break;
case 'chatMenu':chatMenu();break;
case 'reply':if(m){reply=m;editing=null;closeDialog();composeNote();$('draft')?.focus();}break;
case 'copy':if(m){await navigator.clipboard.writeText(m.text);closeDialog();toast('Copied.');}break;
case 'edit':if(m){editing=m.id;reply=null;upload=null;closeDialog();$('draft').value=m.text;composeNote();$('draft').focus();}break;
case 'delete':case 'deleteEveryone':case 'clearChat':case 'deleteChat':await beginDelete(a,id);break;
case 'cancelCompose':clearCompose();break;
case 'upload':if(editing){toast('Finish editing before uploading a file.');return;}$('uploadFile').click();break;
case 'download':await download(id);break;
case 'selectMember':if(member===id)return;chatEpoch++;if(($('draft')?.value||upload)&&!confirm('Discard the unsent message?'))return;member=id;chat=[];chatLoaded=false;chatError='';chatSignature='';reply=null;editing=null;upload=null;$('adminConversation').innerHTML=chatFrame();renderContacts();await loadChat();break;
case 'forgotPassword':renderForgot();break;
case 'backLogin':resetToken='';reg=false;if(token){renderLoading();await connect();}else renderAuth();break;
case 'retryConnection':if(!hydrating){renderLoading('Retrying the server connection…');await connect();}break;
case 'freshLogin':{if(token)api('logout').catch(()=>{});clearSession();reg=false;renderAuth();break;}
case 'refresh':await refreshApp();break;
case 'reloadSettings':refreshSettings((await adminRefresh()).settings);toast('Settings loaded.');break;
case 'monthly':refreshSettings(await api('saveUpdate',{mode:'monthly',enabled:$('monthly').checked}));toast('Monthly setting saved.');break;
case 'schedule':{let when=nyTime($('updateDate').value,$('updateTime').value);refreshSettings(await api('saveUpdate',{mode:'schedule',when,label:$('updateDate').value+' '+$('updateTime').value+' (New York)'}));toast('Update scheduled.');break;}
case 'cancelSchedule':refreshSettings(await api('saveUpdate',{mode:'cancel'}));toast('Schedule canceled.');break;
case 'forceUpdate':if(confirm('Request a refresh of all members when they are next connected? Deploy the new version first.')){button.disabled=true;button.setAttribute('aria-busy','true');const label=button.innerHTML;button.textContent='Sending refresh request…';try{const saved=await api('saveUpdate',{mode:'now'});if(!Number.isSafeInteger(saved?.refresh)||saved.refresh<=0)throw Error('Refresh not confirmed. Try again.');refreshSettings(saved);lastMeta=0;nextPoll=0;toast('Refresh request saved. Watch the confirmation count as members reconnect.');}finally{button.innerHTML=label;button.disabled=false;button.removeAttribute('aria-busy');}}break;
case 'readNotifications':{const m=await api('readNotifications',{allMessages:true});if(m?.badge)applyMeta(m);else applyMeta({notifications:0});if(notificationCount===0){chat.forEach(x=>{if(x.sender==='support')x.read=true;});saveMemberCache();await clearDeviceNotifications(false);}await loadNotifications();break;}
case 'install':installPrompt();break;
case 'installNow':if(installEvent&&!isIOS()){let e=installEvent;installEvent=null;await e.prompt();await e.userChoice;}closeDialog();dismissedInstall=true;sessionStorage.setItem('jacaspam-install-dismissed','1');setTimeout(maybePrompts,250);break;
case 'dismissInstall':closeDialog();dismissedInstall=true;sessionStorage.setItem('jacaspam-install-dismissed','1');setTimeout(maybePrompts,250);break;
case 'dismissPush':closeDialog();dismissedPush=true;sessionStorage.setItem('jacaspam-push-dismissed','1');break;
case 'enablePush':await enablePush();break;
case 'testPush':await testPush();break;
case 'pushDiagnostic':await pushDiagnostic();break;
case 'repairPush':await repairPush();break;
case 'memberPushTest':await memberPushTest();break;
case 'memberPushStatus':await pushDiagnostic(member);break;
case 'retrySend':{let m=outbox.get(id);if(m&&m.failed)await sendPending(m);break;}
case 'disablePush':await disablePush();break;
case 'password':dialog('Change Password','<form id="passwordForm"><label>Current password</label><input id="currentPassword" type="password" autocomplete="current-password" required><label>New password</label><input id="newPassword" type="password" autocomplete="new-password" minlength="'+(ADMIN?12:6)+'" maxlength="128" required><small>Minimum '+(ADMIN?12:6)+' characters.</small><button class="primary" type="submit">Save Password</button><button type="button" data-act="closeModal">Cancel</button></form>');break;
case 'logout':if(confirm('Sign out of Jacaspam?')){await disablePush().catch(()=>{});await api('logout').catch(()=>{});clearSession();reg=false;renderAuth();}break;
case 'closeAccount':if(confirm('Close your account? You will no longer be able to sign in. Records may be retained for administration and legal obligations.')){await disablePush().catch(()=>{});await api('closeAccount');clearSession();renderAuth();toast('Account closed.');}break;
}}
// Delegated handlers; all user text is escaped before inserting it into markup.
document.addEventListener('click',async e=>{let b=e.target.closest('[data-act]');if(!b||b.disabled||actionBusy)return;const fast=['enablePush','delete','deleteEveryone','clearChat','deleteChat','freshLogin','retryConnection','academyCancel','academyResume'].includes(b.dataset.act);if(fast){action(b).catch(err=>toast(err.message));return;}actionBusy=true;chatEpoch++;try{await action(b);}catch(err){toast(err.message);}finally{actionBusy=false;}});
document.addEventListener('input',e=>{if(e.target.id==='searchMembers')renderContacts();});
document.addEventListener('change',async e=>{try{if(e.target.id==='language'){lang=e.target.value;localStorage.setItem('jacaspam-language',lang);if(user){let draft=$('draft')?.value||'';user=await api('profile',{...user,language:lang});renderMember();if($('draft'))$('draft').value=draft;composeNote();}else renderAuth();}if(e.target.id==='uploadFile'&&e.target.files[0]){upload=await fileData(e.target.files[0]);composeNote();}}catch(err){toast(err.message);}});
document.addEventListener('submit',async e=>{e.preventDefault();if(actionBusy)return;actionBusy=true;chatEpoch++;let form=e.target,b=form.querySelector('button[type="submit"]'),originalLabel=b?.textContent;if(b){b.disabled=true;if(['authForm','forgotForm','resetForm'].includes(form.id)){b.textContent=form.id==='authForm'?(reg?'Creating account…':'Signing in…'):form.id==='forgotForm'?'Sending…':'Saving…';b.setAttribute('aria-busy','true');}}if(form.id==='authForm'&&$('authError'))$('authError').textContent='';try{switch(form.id.startsWith('academyReviewForm-')?'academyReviewForm':form.id){
case 'academyDemoForm':case 'academyBookingForm':case 'academyReviewForm':case 'academyLessonForm':case 'academyLiveForm':case 'academyQuizForm':await academySubmit(form);break;
case 'forgotForm':{await api('resetRequest',{email:$('resetEmail').value});$('resetStatus').textContent='If your email belongs to a member account, a reset link will be sent. Check your inbox and spam folder.';break;}
case 'resetForm':{const password=$('resetPassword').value;if(password!==$('resetConfirm').value)throw Error('Passwords do not match.');await api('resetFinish',{resetToken,password});resetToken='';clearSession();reg=false;renderAuth();toast('Password reset. Sign in with your new password.');break;}
case 'authForm':{const data={email:$('email').value,password:$('password').value};if(reg&&!ADMIN)Object.assign(data,{first:$('first').value,last:$('last').value,phone:$('phone').value,language:lang,marketing:$('marketing').checked});const r=await api(reg&&!ADMIN?'register':'login',data);await startSession(r);break;}
case 'sendForm':{let text=$('draft').value.trim();if(!text&&!upload)return;if(editing){await api('edit',{...chatData(),id:editing,text});clearCompose();await loadChat();}else{let clientId=crypto.randomUUID().replace(/-/g,''),m={clientId,id:clientId,target:member,sender:ADMIN?'support':'member',text,reply:reply?(reply.text||'Attachment').slice(0,150):'',attachment:upload?{name:upload.name}:null,at:Date.now(),pending:true,request:{...chatData(),text,reply:reply?.id||'',upload,clientId}};outbox.set(clientId,m);clearCompose();await sendPending(m);nextPoll=0;}break;}
case 'profileForm':user=await api('profile',{first:$('pfFirst').value,last:$('pfLast').value,phone:$('pfPhone').value,language:lang,marketing:$('pfMarketing').checked});renderMember();toast('Profile saved.');break;
case 'announcementForm':{let text=$('announcement').value.trim(),marketing=$('promo').checked;if(!text)return;if(!confirm(marketing?'Send this promotional announcement to all opted-in members?':'Send this service announcement to all members?'))return;let r=await api('announce',{text,marketing});$('announcement').value='';toast(`Delivered to ${r.count} private conversations.${r.pushLimited?' Background notifications limited to 24 devices per send.':''}`);await adminRefresh();if(member)await loadChat();break;}
case 'linksForm':{let links=Object.fromEntries([...form.querySelectorAll('[data-link]')].map(el=>[el.dataset.link,el.value.trim()]));await api('saveLinks',{links});toast('Service links saved.');break;}
case 'passwordForm':await api('changePassword',{currentPassword:$('currentPassword').value,newPassword:$('newPassword').value});closeDialog();toast('Password changed. Other sessions signed out.');break;
}}catch(err){if(form.id==='authForm'&&$('authError'))$('authError').textContent=err.message;else if((form.id==='forgotForm'||form.id==='resetForm')&&$('resetStatus'))$('resetStatus').textContent=err.message;else toast(err.message);}finally{actionBusy=false;if(b){b.disabled=false;b.removeAttribute('aria-busy');if(originalLabel)b.textContent=originalLabel;}}});
if(!ADMIN&&typeof location.hash==='string'&&/^#reset=[a-f0-9]{64}$/.test(location.hash)){resetToken=location.hash.slice(7);history.replaceState(null,'',location.pathname+location.search);renderReset();}
else if(token){renderLoading();(async()=>{if(!ADMIN)await loadMemberCache();checkAppUpdate().catch(()=>{});await connect();})();}else renderAuth();
