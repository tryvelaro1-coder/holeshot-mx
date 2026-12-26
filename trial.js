/* Time trial: two checkpoints a lap, four medals on every track, a ghost at the pace of the next one, and the page with your times. */

/* ---------- Medals. Seconds for one lap: bronze, silver, gold, platinum. The same on every bike of a kind, they are within a second of each other ---------- */
const MED=['Bronze','Silver','Gold','Platinum'],MCOL=[['#e0a06a','#8d5327'],['#f2f5f8','#8e98a3'],['#ffe08a','#d6930c'],['#e2fbff','#3fb4d8']],
PAR={cedar:[76,67.5,63,60],dune:[70,63,59.5,57],dome:[56,49.5,46,43.5],palm:[84,74.5,70,67],frost:[86,76,71,67],iron:[81,72,67,63],city:[83,75,70.5,68]},
/* how hard the computer rides for each. the ghost is then timed to the hundredth */
PACE=[[.82,.92,1,1.08],[.76,.85,.92,.965]];
const medalOf=(id,t)=>t?(PAR[id]||[]).filter(x=>t<=x).length:0,medals=()=>store.get('medal',{}),medalHere=t=>medals()[gid(t)]||0;
/* a medal is a number plate, like the one on the front of the bike */
const plate=(n,size=22,cls='')=>{const[a,b]=n?MCOL[n-1]:['#ffffff2e','#ffffff1c'];return`<svg class="plate ${cls}" width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true"><path d="M3.500 6.200 7.600 2.500h8.800l4.100 3.700-1.500 9.600-4.300 5.700H9.300L5 15.800z" fill="${b}"/><path d="M3.500 6.200 7.600 2.500h8.800l1.300 1.170L7.400 18.980 5 15.800z" fill="${a}"/><path d="M6 7.200 8.600 4.800h6.800L18 7.200l-1.200 7.700-3.200 4.300h-3.200l-3.200-4.300z" fill="none" stroke="${n?'#fff':'#ffffff3a'}" stroke-opacity="${n?.75:1}" stroke-width="1.200"/>${n==4?'<path d="M12 7.400l1.250 2.750 3 .34-2.230 2.030.62 2.960L12 13.980l-2.640 1.500.62-2.960-2.230-2.030 3-.34z" fill="#fff"/>':''}</svg>`};

/* ---------- One run: your laps, the split times of your best one, and what is still to beat ---------- */
const tt={on:false,laps:[],ref:null,cut:[],sec:[],pass:{},auto:false,rep:null,got:0,own:0};
const cutsOf=()=>store.get('cut',{})[recOf(T)]||null;
/* a record from before there were checkpoints has no split times to compare with */
function trialStart(prac){paceJob=null;const c=cutsOf(),k=best[recOf(T)];Object.assign(tt,{on:!!prac,laps:[],ref:c&&k&&abs(c[2]-k)<.02?c:null,cut:[],sec:[],pass:{},auto:false,rep:null,got:0,own:k||0});pacer.on=false;if(pacer.k)pacer.k.root.visible=false;document.body.classList.toggle('trial',!!prac&&!coach.want);say_('')}
/* rolling in: the bike comes round the last stretch by itself until you touch anything, so every lap starts at speed */
function rollIn(){const st=T.street,M=T.M,at=i=>((i%M)+M)%M,b=me;let i=at(T.start-round((st?170:62)/T.ds));if(!st)for(let k=0;k<60/T.ds;k++){let c=0;for(let q=0;q<11/T.ds;q+=3)c=max(c,T.jy[at(i+q)]);if(c<.1)break;i=at(i-1)}
 const v=min(st?32:13,T.vmax[i]*.85),l=st?T.line[i]:0;place(b,i,l,v);if(st){b.y=.76;b.psi=T.lh[i];b.vx=cos(b.psi)*v;b.vz=-sin(b.psi)*v;b.vy=0}
 Object.assign(b,{lap:-1,cp:0,s:((i-T.start+M)%M)*T.ds,vf:v,om:0,bad:false,last:0,tka:0,cel:0,wash:0,dg:0});if(b.sp.top.length>1){let g=0;while(g<b.sp.top.length-1&&v>b.sp.top[g]*.82)g++;b.gear=g;b.rpm=b.sp.rated*.6}
 tt.auto=true;tt.cut=[];tt.sec=[];cs.init=false;clearTimeout(pop.t);ghost.i=pacer.i=0;ghost.rec={t:0,d:[]};if(rep.rec)rep.n=0;for(const G of[ghost,pacer])if(G.k)G.k.root.visible=false;sty.a=sty.p=null;cs.ts=null;count=0}
/* straight back to the last stretch before the line, without waiting for anything */
/* a lesson and a time trial never share a lap: turning the coach on or off mid ride swaps the clock, the ghosts and the pause page */
function trialRow(){const on=practice&&!coach.les;$('tre').hidden=!on;$('rs').textContent=on?'Restart lap':'Restart'}
function trialSwap(on){if(practice&&me){trialStart(on);if(on){repStart(true);funGhost();ghostPick()}}trialRow()}
function runAgain(){if(!practice||coach.les||mode!='race')return;rollIn();pop('Here we go',700)}

/* ---------- Checkpoints ---------- */
const sgn=d=>`${d<0?'−':'+'}${abs(d).toFixed(2)}`;
function say_(h,t=2600){const e=$('spl');clearTimeout(say_.t);if(!h){e.className='';return}e.innerHTML=h;e.className='on';say_.t=setTimeout(()=>e.className='',t)}
/* every rider's time at each checkpoint, so a gap is the real time between two bikes */
function checks(b){const C=T.cps,n=b.cp|0;if(!C||b.lap<0||n>=C.length||b.s<C[n]||b.s>C[n]+80)return;b.cp=n+1;const t=clock-b.lapT,race=!practice&&!net.on;let o=null;if(race){o=tt.pass[b.lap*4+n]??=[];o.push([b,clock])}
 if(b===me){if(mode=='race'&&!coach.les)atCheck(n,t,o)}else if(race&&mode=='race'&&!coach.les&&o.length==2&&o[0][0]===me)say_(`<span>You lead ${b.name}</span><b class="up">${(clock-o[0][1]).toFixed(2)}</b>`,2000)}
function atCheck(n,t,o){const r=tt.ref,d=r?t-r[n]:null,sec=t-(n?tt.cut[n-1]:0);tt.cut[n]=t;tt.sec[n]=r?sec<=r[n]-(n?r[n-1]:0)?'up':'dn':'ok';
 const who=o&&(o[0][0]===me?'<b class="up">Leading</b>':`<b>${sgn(clock-o[0][1])}</b><span>to ${o[0][0].name}</span>`);
 say_(`<span>Checkpoint ${n+1}</span>${practice||!who?`<b>${fmt(t)}</b>${d==null?'':`<b class="${d<0?'up':'dn'}">${sgn(d)}</b>`}`:who}`);
 if(d!=null&&d>=0)beep(620,.14,.055);else{beep(880,.08,.055);setTimeout(()=>beep(1320,.14,.055),70)}}
/* a clean lap of yours: records, medals and what to say about it. returns what the big message should be */
function trialLap(t,rec){const id=T.id,g=gid(T),r=tt.ref,last=t-(tt.cut[1]||0),lv=medalOf(id,t),old=medalHere(T),d=tt.own?t-tt.own:null;
 if(tt.cut.length==2){tt.sec[2]=r?last<=r[2]-r[1]?'up':'dn':'ok';if(rec||!r){tt.ref=[...tt.cut,t];if(rec){const c=store.get('cut',{});c[recOf(T)]=tt.ref.map(x=>+x.toFixed(3));store.set('cut',c)}}}
 if(practice){tt.laps.push({t,c:[...tt.cut],ok:true});if(rep.rec&&rep.n>30&&(!tt.rep||t<tt.rep.t))tt.rep={t,n:rep.n,d:rep.d[0].slice(0,rep.n*RN)}}
 if(rec||!tt.own)tt.own=t;
 if(lv>old){const m=medals();m[g]=lv;store.set('medal',m);tt.got=max(tt.got,lv);confetti(LITE?110:170);me.cel=1.5;jingle(lv);return{s:MED[lv-1]+' medal',tip:fmt(t)+(lv<4?', '+MED[lv]+' is '+fmt(PAR[id][lv]):', nothing left to win here'),n:3200}}
 return{d}}
/* the lap is over one way or another: the next one starts from nothing */
function trialNext(bad){if(practice&&bad)tt.laps.push({t:me.last,c:[...tt.cut],ok:false});if(practice&&rep.rec)rep.n=0;tt.cut=[];const s=tt.sec;tt.sec=[];tt.was={s,at:time};if(practice&&!coach.les&&opt.gho<2&&!(pacer.on&&pacer.d.lv==medalHere(T)))ghostPick(false)}

/* ---------- The pace ghost. The computer rides one lap out of sight, at the pace of a medal you don't have yet ---------- */
const paceKept={},paceId=l=>worldKey()+'|'+opt.bike+'|'+l;
/* a ride that falls or leaves the track is no example for anyone: try again a little calmer */
function*paceRide(l){const key=paceId(l);if(paceKept[key]!==undefined)return paceKept[key];for(let q=0;q<4;q++){const g=yield*paceTry(l,PACE[T.street?1:0][l]-q*.02);if(g)return paceKept[key]=g}return paceKept[key]=null}
function*paceTry(l,k){const st=T.street,b=newBike(8,{name:'',sp:spec(opt.bike),assist:true,auto:true,skill:k,out:true}),M=T.M,i=((T.start-round((st?170:62)/T.ds))%M+M)%M,d=[];
 place(b,i,st?T.line[i]:0,min(st?32:13,T.vmax[i]*.8));if(st){b.y=.76;b.psi=T.lh[i]}b.lap=-1;b.s=((i-T.start+M)%M)*T.ds;b.dg=0;let t=-1;
 for(let n=0;n<240*130;n++){if(n%60==59)yield;st?roadDrive(b,k):aiDrive(b,k);stepBike(b,DT);const e=track(b);if(st)edges(b,DT);if(b.crash||!st&&b.lap>=0&&(b.gr||b.gf)&&b.off>T.w+.6)return null;if(e){if(b.lap>0)break;t=0}if(t>=0){if(t>=d.length/GN*.1)d.push(round(b.x*100),round(b.y*100),round(b.z*100),round(b.psi*100),round(b.th*100),round(b.phi*100),round(b.s*10));t+=DT}}
 return b.lap>0&&t>20?{t,k:t/PAR[T.id][l],b:opt.bike,d,lv:l}:null}
function paceLap(l){const g=paceRide(l);let s;do s=g.next();while(!s.done);return s.value}
/* won a medal: work out the next ghost a little at a time while you ride on, ready for the lap after */
let paceJob=null;
function paceTick(){if(!paceJob)return;const e=performance.now()+(TOUCH?1.5:2.5);do{const s=paceJob.g.next();if(s.done){paceJob=null;if(practice&&mode=='race'&&!coach.les)ghostPick(false);return}}while(performance.now()<e)}
/* who rides along: the next medal, your best lap, both or nobody */
function ghostPick(now=true){const g=opt.gho;if(g==3)ghost.on=false;else if(g==1)ghost.on=false;pacer.on=false;if(g==0||g==1){const l=medalHere(T);if(l<4){if(!now&&paceKept[paceId(l)]===undefined){if(paceJob?.id!=paceId(l))paceJob={id:paceId(l),g:paceRide(l)};return}const p=paceLap(l);if(p){pacer.c=new THREE.Color(MCOL[l][0]).lerp(new THREE.Color(MCOL[l][1]),.35).getHex();pacer.e=new THREE.Color(MCOL[l][1]).multiplyScalar(.8).getHex();ghostShow(pacer,p)}}}}

/* ---------- What is still to beat, in the corner while you ride ---------- */
function targets(){const l=medalHere(T),P=PAR[T.id],o=[],run=me.lap>=0,row=(ic,n,t,G)=>{const e=G&&run?ghostGap(G):null;return`<li>${ic}<span>${n}</span><b>${fmt(t)}</b><i class="${e==null?'':e<0?'up':'dn'}">${e==null?'':sgn(e)}</i></li>`};
 if(l<4)o.push(row(plate(l+1,20),MED[l],P[l],pacer.on&&pacer.d.lv==l?pacer:null));if(tt.own)o.push(row('<em></em>','Your best',tt.own,ghost.on?ghost:null));const r=board.rows[T.id]?.[0];if(r&&rowKey(r)!=rowKey({n:who()}))o.push(row('<em class="rec"></em>',esc(cleanName(r.n)),r.t/1000));return o.join('')}

/* ---------- The end of a run: medals, every lap with its three parts, and where you stand ---------- */
function trialOver(){$('paused').hidden=true;mode='over';overT=0;paused=false;rep.rec=false;tt.auto=true;hush();say_('');const id=T.id,L=tt.laps,ok=L.filter(l=>l.ok),b=ok.length?ok.reduce((a,l)=>l.t<a.t?l:a):null,lv=medalHere(T),P=PAR[id],nx=lv<4?P[lv]:0,own=best[recOf(T)]||0;
 $('dh').textContent=tt.got?MED[tt.got-1]+' medal':b?'Time trial':'No lap yet';$('dl').innerHTML='';
 const part=(l,k)=>l.c.length==2?(k==2?l.t-l.c[1]:k?l.c[1]-l.c[0]:l.c[0]):0,top=[0,1,2].map(k=>min(1e9,...ok.map(l=>part(l,k)||1e9)));
 $('dt').hidden=false;$('dt').innerHTML=`<ol class="mds">${P.map((t,i)=>`<li class="${lv>i?'got':''}">${plate(i+1,44)}<span>${MED[i]}</span><b>${fmt(t)}</b></li>`).join('')}</ol>`+(L.length?`<table><thead><tr><th>Lap</th><th>Part 1</th><th>Part 2</th><th>Part 3</th><th>Time</th></tr></thead><tbody>${L.slice(-6).map((l,i,a)=>`<tr class="${l===b?'me':''}${l.ok?'':' no'}"><td>${L.length-a.length+i+1}</td>${[0,1,2].map(k=>{const p=part(l,k);return`<td class="${l.ok&&p&&p<=top[k]+1e-6&&ok.length>1?'top':''}">${p?p.toFixed(2):''}</td>`}).join('')}<td><b>${fmt(l.t)}</b>${l.ok?'':' off track'}</td></tr>`).join('')}</tbody></table>`:'');
 const near=b&&nx?`${(b.t-nx).toFixed(2)} s from ${MED[lv].toLowerCase()}. `:lv==4?'You have every medal here. ':'';
 board.say=wait=>tellBoard(id,()=>{$('dn').textContent=near+(own?`Your record on this bike is ${fmt(own)}.`:'Ride one clean lap and your times show up here.')+boardLine(id)},wait);board.say();
 $('dg').hidden=true;$('again').textContent='Ride again';$('wr').hidden=!tt.rep;$('wr').textContent='Watch best lap';$('mn2').hidden=false;$('hud').hidden=$('visor').hidden=true;$('done').classList.add('tr');$('done').hidden=false;$('again').focus({preventScroll:true})}
/* another run, on the same worn track */
function trialBack(){$('done').hidden=true;$('hud').hidden=false;mode='race';paused=false;Object.assign(me,{best:0,crash:0,body:null});trialStart(true);repStart(true);funStart(true);ghostPick();document.activeElement?.blur();stayAwake();runAgain()}
/* the replay of a run is your best lap */
function trialRep(){if(tt.rep){rep.d=[tt.rep.d];rep.n=tt.rep.n}}
function trialSetup(){$('tre').onclick=trialOver;$('ghb').onclick=()=>{opt.gho=(opt.gho+1)%4;store.set('gho',opt.gho);if(mode=='menu')menu();else{optText();if(practice&&!coach.les){funGhost();ghostPick()}}}}
