/* Sign-in, saved progress and full screen. A rider is a name and a password. The password goes straight to Google's sign-in
   service and is never kept here. Guests can play everything; signing in keeps progress on every device and keeps the name theirs. */
const AKEY='AIzaSyBlxDtTypeSh8otL1gjcE_fa4cS79IeVe4',HOST='@holeshot-mx-6111e.firebaseapp.com',ROOT=DB.replace('laps/','');
const keep=(k,v)=>{try{v==null?localStorage.removeItem('holeshot.'+k):localStorage.setItem('holeshot.'+k,JSON.stringify(v))}catch{}};
const acct={u:(()=>{try{const u=JSON.parse(localStorage.getItem('holeshot.acct'));return u&&u.id&&u.rt&&u.k?u:null}catch{return null}})(),tok:'',exp:0,t:0,seen:false,busy:false,again:false};
async function ask(url,body,form){const c=new AbortController(),k=setTimeout(()=>c.abort(),12000);let r,d;try{r=await fetch(url+'?key='+AKEY,{method:'POST',signal:c.signal,headers:{'content-type':form?'application/x-www-form-urlencoded':'application/json'},body:form?new URLSearchParams(body):JSON.stringify(body)});d=await r.json()}catch{throw'OFFLINE'}finally{clearTimeout(k)}if(!r.ok)throw String(d?.error?.message||'FAILED');return d}
/* the sign-in service wants an address, so one is made from the name. Nothing is ever sent to it */
async function mailOf(k){if(!/^[a-z0-9]+$/.test(k)){const h=new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(k)));k='u-'+[...h.slice(0,20)].map(b=>b.toString(16).padStart(2,'0')).join('')}return k+HOST}
/* a fresh pass for the database, or '' for guests. Throws OFFLINE when it can't be renewed right now */
async function idToken(){const u=acct.u;if(!u)return'';if(acct.tok&&Date.now()<acct.exp)return acct.tok;try{const d=await ask('https://securetoken.googleapis.com/v1/token',{grant_type:'refresh_token',refresh_token:u.rt},true);if(acct.u!==u)return'';acct.tok=d.id_token;acct.exp=Date.now()+(d.expires_in-300)*1000;if(d.refresh_token!=u.rt){u.rt=d.refresh_token;keep('acct',u)}return acct.tok}
 catch(e){if(/TOKEN_EXPIRED|USER_NOT_FOUND|USER_DISABLED|INVALID_REFRESH_TOKEN/.test(e)&&acct.u===u){acct.u=null;acct.tok='';keep('acct',null);if(mode=='menu')menu();return''}throw'OFFLINE'}}
/* plain posts with an override, like the race rooms */
async function cloud(path,v,o={},again){const t=await idToken(),q=[t&&'auth='+t,v!==undefined&&'x-http-method-override=PUT'].filter(Boolean).join('&'),c=new AbortController(),k=setTimeout(()=>c.abort(),12000);try{const r=await fetch(ROOT+path+'.json'+(q&&'?'+q),v===undefined?{signal:c.signal}:{method:'POST',body:JSON.stringify(v),signal:c.signal,...o});if(r.status==401&&t&&!again){acct.tok='';return await cloud(path,v,o,true)}if(!r.ok)throw r.status;return await r.json()}finally{clearTimeout(k)}}

/* ---------- Progress that follows the rider ---------- */
const PROG=['best','won','jz','cups','medal'],SAVED=[...PROG,'season','su','kit','paint','num','bike','sbike','auto','assist','laps','riv'];
/* times and medals belong to one layout of a track. When the tracks are rebuilt the old ones go, on the device and in the account */
const current=o=>Object.fromEntries(Object.entries(o||{}).filter(([k])=>TRACKS.some(t=>k==gid(t)||k.startsWith(gid(t)+'.')))),TIMED={best:1,medal:1};
const packed=()=>{const o={};for(const k of SAVED){const v=store.get(k,null);if(v!=null)o[k]=TIMED[k]?current(v):v}return o},flat=o=>JSON.stringify(SAVED.map(k=>o[k]??null));
/* progress always keeps the better of two saves. Everything else comes from whichever side is newer */
function merge(l,c,mine){const o=mine?{...c,...l}:{...l,...c},b=current(l.best);for(const[k,v]of Object.entries(current(c.best)))if(typeof v=='number'&&!(b[k]<=v))b[k]=v;o.best=b;o.won={...l.won,...c.won};o.jz=!!(l.jz||c.jz);o.cups=max(l.cups||0,c.cups||0);const m=current(l.medal);for(const[k,v]of Object.entries(current(c.medal)))m[k]=max(m[k]||0,v|0);o.medal=m;return o}
/* put a save on this device. During a race only the progress goes in, so nothing changes under the rider */
function take(o){const all=mode=='menu';for(const k of all?SAVED:PROG)keep(k,TIMED[k]&&o[k]?current(o[k]):o[k]);for(const k in best)delete best[k];Object.assign(best,store.get('best',{}));if(!all)return;Object.assign(opt,readOpt());mine();menu();if(garageOn)drawGarage()}
/* called whenever something is stored */
function saved(k){if(!acct.u||!SAVED.includes(k))return;keep('dirty',1);acct.again=true;clearTimeout(acct.t);acct.t=setTimeout(sync,2500)}
/* read what the account has, put the two together, write it back if anything is new */
async function sync(){const u=acct.u;if(!u)return true;if(acct.busy){acct.again=true;return false}acct.busy=true;acct.again=false;clearTimeout(acct.t);let ok=false;
 try{const d=await cloud('users/'+u.id);if(acct.u!==u)return false;const c=d?.s?JSON.parse(d.s):null,l=packed(),m=c?merge(l,c,!!store.get('dirty',0)):l;if(flat(m)!=flat(l))take(m);if(!c||flat(m)!=flat(c))await cloud('users/'+u.id,{n:u.n,s:JSON.stringify(m),t:{'.sv':'timestamp'}});if(acct.u!==u)return false;acct.seen=true;ok=true;if(!acct.again)keep('dirty',null)}
 catch{}finally{acct.busy=false;if(acct.u===u&&(!ok||acct.again)){clearTimeout(acct.t);acct.t=setTimeout(sync,ok?1500:20000)}}return ok&&!acct.again}
/* the page is being closed or put away: one last write, without waiting for an answer */
function lastSave(){if(!acct.u||!acct.seen||acct.busy||!store.get('dirty',0)||!acct.tok||Date.now()>acct.exp)return;clearTimeout(acct.t);acct.again=false;const u=acct.u;cloud('users/'+u.id,{n:u.n,s:JSON.stringify(packed()),t:{'.sv':'timestamp'}},{keepalive:true}).then(()=>{if(acct.u===u&&!acct.again)keep('dirty',null)}).catch(()=>{acct.t=setTimeout(sync,20000)})}

/* ---------- The sign-in page ---------- */
const NOPE="That name and password don't match. New here? Use Create account.",SAY={EMAIL_EXISTS:'That name is taken. If it is yours, use Sign in.',INVALID_LOGIN_CREDENTIALS:NOPE,INVALID_PASSWORD:NOPE,EMAIL_NOT_FOUND:NOPE,WEAK_PASSWORD:'Pick a password with at least 6 characters.',TOO_MANY_ATTEMPTS_TRY_LATER:'Too many tries. Wait a few minutes, then try again.',USER_DISABLED:'This account has been turned off.',OFFLINE:"Can't reach the sign-in service. Check your internet and try again, or play as a guest."};
const tell=(m,f)=>{$('we').textContent=m;if(f)$(f).focus()};
function nameTyped(){const n=cleanName($('wn').value);if(!n){tell('Type a rider name first.','wn');return''}if(!/[\p{L}\p{N}]/u.test(n)){tell('Use at least one letter or number in your name.','wn');return''}return n}
async function signIn(make){const n=nameTyped(),pw=$('wp').value,k=rowKey({n});if(!n)return;if(pw.length<6)return tell(make?'Pick a password with at least 6 characters.':'Type your password. It has at least 6 characters.','wp');
 const F=[...$('wf').querySelectorAll('button')];F.forEach(b=>b.disabled=true);tell(make?'Making your account':'Signing in');
 try{const d=await ask('https://identitytoolkit.googleapis.com/v1/accounts:'+(make?'signUp':'signInWithPassword'),{email:await mailOf(k),password:pw,returnSecureToken:true}),u={id:d.localId,n,k,rt:d.refreshToken};
  /* what this device has so far goes with the rider if it was made under the same name. Otherwise it waits here for the guest */
  const guest=packed(),same=make||rowKey({n:who()})==k;acct.tok=d.idToken;acct.exp=Date.now()+(d.expiresIn-300)*1000;acct.u=u;let c=null;
  try{if(await cloud('names/'+encodeURIComponent(k))===null)await cloud('names/'+encodeURIComponent(k),u.id);c=await cloud('users/'+u.id)}catch(e){if(typeof e!='number'){acct.u=null;acct.tok='';throw'OFFLINE'}}
  if(c?.n&&rowKey(c)==k)u.n=cleanName(c.n);const s=c?.s?JSON.parse(c.s):{};if(!same)keep('guest',{n:who(),s:guest});for(const t of TRACKS.map(gid)){const g=same&&store.get('ghost.'+t,null),q='ghost.'+u.id.slice(0,8)+'.'+t;if(g){if(!(store.get(q,null)?.t<=g.t))keep(q,g);keep('ghost.'+t,null)}}
  keep('acct',u);keep('name',u.n);keep('dirty',null);const m=same?merge(guest,s,false):s;if(same&&!s.season?.w?.length&&guest.season)m.season=guest.season;take(m);keep('dirty',1);$('wp').value='';enterDone();sync();flushLaps()}
 catch(e){const s=String(e).split(' ')[0];tell(SAY[s]||'That did not work. Try again in a minute.',s=='EMAIL_EXISTS'||s=='OFFLINE'?'':'wp')}
 finally{F.forEach(b=>b.disabled=false)}}
/* guests can't ride under a name that belongs to an account */
async function asGuest(){const n=nameTyped();if(!n)return;$('wg').disabled=true;if(AKEY)try{const c=new AbortController(),k=setTimeout(()=>c.abort(),2500),r=await fetch(ROOT+'names/'+encodeURIComponent(rowKey({n}))+'.json',{signal:c.signal});clearTimeout(k);if(r.ok&&await r.json()){tell('That name belongs to a rider with an account. Sign in, or pick another name.','wn');return}}catch{}finally{$('wg').disabled=false}$('wg').disabled=false;
 store.set('name',n);$('wp').value='';enterDone()}
function enterDone(){document.activeElement?.blur();$('who').hidden=$('opts').hidden=true;menu();scrollTo(0,0);netLink()}
let leave=false;
async function signOut(){const b=$('wo');if(!leave){b.disabled=true;b.textContent='Saving';flushLaps();keep('dirty',1);let ok=false;for(let i=0;i<3&&!ok;i++){ok=await sync();if(!ok)await new Promise(r=>setTimeout(r,700))}b.disabled=false;b.textContent='Sign out';if(!ok){leave=true;b.textContent='Sign out anyway';$('wx').textContent="Your latest progress isn't saved yet. Check your internet and try again. If you sign out anyway, it is lost.";setTimeout(()=>{leave=false;b.textContent='Sign out'},8000);return}}
 leave=false;clearTimeout(acct.t);Object.assign(acct,{u:null,tok:'',seen:false,again:false});const g=store.get('guest',null);for(const k of['acct','dirty','guest'])keep(k,null);keep('name',g?.n||null);take(g?.s||{});$('opts').hidden=true;enter()}
/* shows the form to guests, and the account to riders who are signed in */
function enter(){const u=acct.u;$('who').hidden=false;$('wf').hidden=!!u;$('wa').hidden=!u;tell('');if(u){$('wt').textContent=u.n;$('wx').textContent='You are signed in. Your best laps, earned bikes, season and garage follow you to any phone, iPad or computer.';$('wc').focus({preventScroll:true});return}
 $('wn').value=who();$('wp').value='';if(!matchMedia('(pointer:coarse)').matches){$('wn').focus();$('wn').select()}}
/* without a sign-in key the page only asks for a name */
function accountSetup(){if(!AKEY){for(const q of['label[for=wp]','#wq','#wf .go','#wm','#fsa'])document.querySelector(q).hidden=true;$('wg').className='go';$('wg').textContent="Let's ride";$('wi').textContent='Your best laps go on the leaderboard under this name. Everyone can see it, so a nickname is fine.'}let make=false;$('wm').onclick=()=>{make=true};$('wf').onsubmit=e=>{e.preventDefault();const m=make;make=false;AKEY?signIn(m):asGuest()};$('wg').onclick=asGuest;$('wo').onclick=signOut;$('nam').onclick=enter;$('wc').onclick=()=>{$('who').hidden=true;$('nam').focus({preventScroll:true})};
 $('ws').onclick=()=>{const h=$('wp').type=='password';$('wp').type=h?'text':'password';$('ws').textContent=h?'Hide':'Show';$('ws').setAttribute('aria-pressed',h)};
 document.addEventListener('visibilitychange',()=>{if(document.hidden)lastSave()});addEventListener('pagehide',lastSave);addEventListener('online',()=>{if(store.get('dirty',0))sync()});if(acct.u){netLink();sync()}else enter()}

/* ---------- Full screen ---------- */
const FS=document.documentElement,fsGo=FS.requestFullscreen||FS.webkitRequestFullscreen,fsOn=()=>document.fullscreenElement||document.webkitFullscreenElement;
/* already opened from the Home Screen, where the game fills the screen anyway */
const homeApp=navigator.standalone===true||matchMedia('(display-mode:standalone),(display-mode:fullscreen)').matches;
/* an iPhone doesn't let a web page fill the screen by itself, so there the button shows how to do it from the Home Screen */
async function fullScreen(){if(fsOn()){(document.exitFullscreen||document.webkitExitFullscreen).call(document);return}
 /* some browsers refuse, and the ones inside other apps may never answer. Give them a moment, then explain */
 let no=!fsGo;if(fsGo){try{fsGo.call(FS,{navigationUI:'hide'})?.catch?.(()=>{no=true})}catch{no=true}for(let i=0;i<15&&!no;i++){await new Promise(r=>setTimeout(r,100));if(fsOn())return}}
 const ios=/iPhone|iPad|iPod/.test(navigator.userAgent)||navigator.platform=='MacIntel'&&navigator.maxTouchPoints>1;$('fsi').hidden=!ios;$('fsn').hidden=ios;if(mode=='race')pause(true);$('fsh').hidden=false;$('fsx').focus({preventScroll:true})}
function fsUi(){const on=!!fsOn();for(const b of document.querySelectorAll('.fs')){b.setAttribute('aria-label',on?'Leave full screen':'Full screen');b.querySelector('path').setAttribute('d',on?'M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5':'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5')}}
function fsSetup(){for(const b of document.querySelectorAll('.fs')){b.hidden=homeApp;b.addEventListener('click',fullScreen)}$('fsx').onclick=()=>{$('fsh').hidden=true};for(const n of['fullscreenchange','webkitfullscreenchange'])document.addEventListener(n,()=>{fsUi();if(fsOn())$('fsh').hidden=true;setTimeout(()=>dispatchEvent(new Event('resize')),80)});fsUi()}
/* phones put sound to sleep after a call or a trip to another app; the next touch wakes it */
addEventListener('pointerdown',()=>{if(ac&&ac.state!='running')ac.resume().catch(()=>{})},{passive:true});
