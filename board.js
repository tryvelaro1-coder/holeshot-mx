/* Shared lap board. Laps live in a small online database that only lets rows be added, never changed or removed.
   The best lap for each rider is worked out here. A lap that can't be sent waits on the device and goes next time. */
const DB='https://holeshot-mx-6111e-default-rtdb.europe-west1.firebasedatabase.app/laps/',board={rows:{},tab:'',busy:false};
const cleanName=s=>{let o='';for(const c of String(s).replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2066-\u2069\ufeff]/g,'').replace(/\s+/g,' ').trim()){if((o+c).length>14)break;o+=c}return o.trim()};
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt()+';'),who=()=>cleanName(store.get('name','')),/* one row per name on every device: capitals, spaces and dots don't make a new rider */
rowKey=r=>{const n=cleanName(r.n).normalize('NFKC').toLowerCase();return n.replace(/[^\p{L}\p{N}\p{M}]/gu,'')||n};
const rid=()=>{let r=store.get('rid','');if(!/^[a-z0-9]{12}$/.test(r)){r=Array.from(crypto.getRandomValues(new Uint8Array(12)),b=>(b%36).toString(36)).join('');store.set('rid',r)}return r};
const call=(path,o={})=>{const c=new AbortController(),k=setTimeout(()=>c.abort(),9000);return fetch(DB+path,{...o,signal:c.signal}).then(r=>r.ok?r.json():Promise.reject(r.status)).finally(()=>clearTimeout(k))};
const tidy=l=>{const seen=new Set();return l.filter(r=>r&&typeof r.t=='number'&&typeof r.n=='string'&&cleanName(r.n)).sort((a,b)=>a.t-b.t).filter(r=>{const k=rowKey(r);return seen.has(k)?false:seen.add(k)})};
const waiting=id=>store.get('out',[]).filter(q=>q.id==id).map(q=>({...q.r}));
async function loadBoard(id){const d=await call(id+'.json?orderBy=%22t%22&limitToFirst=400');return board.rows[id]=tidy([...Object.values(d||{}),...waiting(id)])}
const mine_=id=>{const k=rowKey({n:who()});return(board.rows[id]||[]).findIndex(r=>rowKey(r)==k)};
/* called for every lap the player finishes. says whether it beats everyone */
function postLap(id,sec){const n=who(),t=round(sec*1000);if(!n)return false;const sent=store.get('sent',{}),k=id+'|'+n.toLowerCase();if(sent[k]&&sent[k]<=t)return false;sent[k]=t;store.set('sent',sent);
 const r={n,b:opt.bike,t,p:rid()},l=board.rows[id],top=!!l&&(!l.length||t<l[0].t);store.set('out',[...store.get('out',[]).filter(q=>!(q.id==id&&rowKey(q.r)==rowKey(r))),{id,r}]);if(l)board.rows[id]=tidy([...l,r]);flushLaps();return top}
async function flushLaps(){if(board.busy)return;board.busy=true;try{for(let q;q=store.get('out',[])[0];){let gone=true;try{await call(q.id+'.json',{method:'POST',body:JSON.stringify({...q.r,d:{'.sv':'timestamp'}})})}catch(e){gone=e==400||e==401}if(!gone)break;store.set('out',store.get('out',[]).filter(o=>JSON.stringify(o)!=JSON.stringify(q)))}}finally{board.busy=false}}
const boardLine=id=>{const i=mine_(id),l=board.rows[id];return i<0?'':i==0?` You hold the ${l.length>1?'record out of '+l.length+' riders':'record'} on the leaderboard.`:` You are number ${i+1} of ${l.length} on the leaderboard.`};
function drawBoard(state){const id=board.tab,l=board.rows[id],m=mine_(id),row=(r,i)=>`<li class="r ${i==m?'me':''}"><b>${i+1}</b><span>${esc(cleanName(r.n))}</span><i>${esc(BIKES.find(b=>b.id==r.b)?.name||'')}</i><b>${fmt(r.t/1000)}</b></li>`;
 $('bt').innerHTML=TRACKS.map(t=>`<button data-t="${t.id}" aria-pressed="${t.id==id}">${t.name}</button>`).join('');for(const b of $('bt').children)b.onclick=()=>showBoard(b.dataset.t);
 $('bl').innerHTML=l?l.slice(0,10).map(row).join('')+(m>9?row(l[m],m):''):'';$('bs').textContent=state=='load'&&!l?'Loading times':state=='fail'?"Can't reach the leaderboard. Check your internet and tap the track again.":l&&!l.length?'No times yet. Set the first one.':l&&m<0?'Finish a lap here to get on the board.':'';}
async function showBoard(id){board.tab=id;$('board').hidden=false;drawBoard('load');try{await loadBoard(id);if(board.tab==id)drawBoard()}catch{if(board.tab==id)drawBoard('fail')}}
const hideBoard=()=>{$('board').hidden=true;$($('done').hidden?'lb':'lb2').focus({preventScroll:true})};
/* everyone gives a name on the way in; the last one used is filled in */
function enter(first){$('who').hidden=false;$('wn').value=who();$('we').textContent='';if(!matchMedia('(pointer:coarse)').matches){$('wn').focus();$('wn').select()}}
function boardSetup(){$('lb').onclick=()=>showBoard(TRACKS[opt.track].id);$('lb2').onclick=()=>showBoard(T.id);$('bx').onclick=hideBoard;$('nam').onclick=enter;
 $('wf').onsubmit=e=>{e.preventDefault();const n=cleanName($('wn').value);if(!n){$('we').textContent='Type a name first.';$('wn').focus();return}store.set('name',n);$('wn').blur();$('who').hidden=true;menu();scrollTo(0,0);netLink()};
 addEventListener('keydown',e=>{if(e.key=='Escape'&&!$('board').hidden)hideBoard()});addEventListener('online',flushLaps);flushLaps();enter()}
