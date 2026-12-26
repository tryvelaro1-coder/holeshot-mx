/* The garage, the season and replays. */

/* ---------- Garage: setup and colours ---------- */
const PAINT=[null,0xe0561c,0xe3b71d,0x2b8a3e,0x1d5fbf,0xf1f0ec,0x1a1b20,0x7a2fa0,0xdb3f86],
SETUP={g:['Gearing',['Short','Standard','Tall'],['Pulls harder out of corners, runs out of speed sooner.','A bit of everything.','Slower off the line, faster down long straights.']],
 s:['Springs',['Soft','Standard','Stiff'],['Follows bumps and holds the ground. Can bottom out on big jumps.','A bit of everything.','Takes big jumps and hard landings. Skips over small bumps.']],
 t:['Tyres',['Soft ground','All-round','Hard ground'],['More grip in sand, snow and rain. Less on packed dirt.','A bit of everything.','More grip on packed dirt. Less in sand, snow and rain.']]};
/* on the road the same three choices mean something else */
const ROADSET={g:SETUP.g,s:['Springs',['Soft','Standard','Stiff'],['Soaks up kerbs. Dives more on the brakes.','A bit of everything.','Stays level on the brakes. Skips over kerbs.']],t:['Tyres',['Rain','Road','Slick'],['Best in the rain. Less grip on a dry road.','A bit of everything.','Best on a dry road. Less grip in the rain.']]};
const kitOf=S=>opt.kit>=0?KIT[opt.kit]:KIT[S.secret?0:S.ev?6:S.make=='Kestrel'?3:S.make=='Vanta'?4:S.earn?5:1],painted=(S,i)=>{const c=PAINT[i];if(!c)return S;const o={...S,main:c,hub:c,trim:c};if(S.acc&&c==0xf1f0ec)Object.assign(o,{c1:'#c4151c',c2:'#17181b',hub:0x1c1d21,trim:0xc4151c});if(c==0x1a1b20)Object.assign(o,{c1:'#17181b',c2:'#e9e7e1',acc:'#c4151c',hub:0x1c1d21,trim:0xc4151c});if(S.gfx=='gold')o.c2=c==0x1a1b20?'#e9e7e1':'#17181b';return o};
const cssOf=c=>'#'+(c&0xffffff).toString(16).padStart(6,'0');
let garageOn=false,garK='g';
function garage(on){garageOn=on;$('gar').hidden=!on;$('menu').hidden=on;if(on){drawGarage();$('gx').focus({preventScroll:true})}else{menu();$('garb').focus({preventScroll:true})}}
function drawGarage(){const D=onRoad()?ROADSET:SETUP,K=k=>(onRoad()?'r':'')+k;
 $('gs').innerHTML=Object.entries(D).map(([k,[n,o]])=>`<div class="gl">${n}</div><div class="trio" role="group" aria-label="${n}">${o.map((x,i)=>`<button data-s="${k}${i}" aria-pressed="${opt.su[K(k)]==i-1}">${x}</button>`).join('')}</div>`).join('');
 $('gh').textContent=D[garK][2][opt.su[K(garK)]+1];
 $('gp').innerHTML=PAINT.map((c,i)=>`<button data-p="${i}" aria-pressed="${opt.paint==i}" aria-label="Bike colour ${i+1}" style="--c:${cssOf(c??spec(opt.bike).main)}"></button>`).join('');
 $('gk').innerHTML=[-1,...KIT.keys()].map(i=>{const k=i<0?kitOf({...spec(opt.bike)}):KIT[i],q=i<0?(o=>{opt.kit=-1;const r=kitOf(spec(opt.bike));opt.kit=o;return r})(opt.kit):k;return`<button data-k="${i}" aria-pressed="${opt.kit==i}" aria-label="Gear ${i+2}" style="--c:linear-gradient(135deg,${cssOf(q.lid)} 33%,${cssOf(q.jersey)} 33% 66%,${cssOf(q.pants)} 66%)"></button>`}).join('');
 $('num').value=opt.num;
 for(const b of $('gar').querySelectorAll('[data-s],[data-p],[data-k]'))b.onclick=()=>{const d=b.dataset;let q;if(d.s){garK=d.s[0];opt.su[K(garK)]=d.s[1]-1;store.set('su',opt.su);q=`[data-s="${d.s}"]`}else if(d.p){opt.paint=+d.p;store.set('paint',opt.paint);mine();q=`[data-p="${d.p}"]`}else{opt.kit=+d.k;store.set('kit',opt.kit);mine();q=`[data-k="${d.k}"]`}drawGarage();$('gar').querySelector(q)?.focus({preventScroll:true})}}

/* ---------- Season: six rounds, points for everyone, a cup at the end ---------- */
const ROUNDS=[['cedar','day'],['palm','day'],['dome','day'],['iron','sunset'],['frost','rain'],['dune','sunset']],CUPPTS=[25,22,20,18,16,15,14,13],seas={on:false,last:null};
const season=()=>{const s=store.get('season',null);return s&&s.p&&Array.isArray(s.w)&&s.w.length<=6?s:{p:{},w:[]}};
const table=s=>[['me',esc(who())||'You'],...NAMES.map(n=>[n,n])].map(([k,n])=>({k,n,p:s.p[k]||0})).sort((a,b)=>b.p-a.p||(a.k=='me'?-1:b.k=='me'?1:0));
const ORD=['1st','2nd','3rd','4th','5th','6th','7th','8th'];
function award(o){const s=season();o.forEach((b,i)=>{const k=b===me?'me':b.name;s.p[k]=(s.p[k]||0)+CUPPTS[i]});s.w.push(o.indexOf(me));store.set('season',s);if(s.w.length==ROUNDS.length&&table(s)[0].k=='me')store.set('cups',store.get('cups',0)+1);return s}
function showCup(){$('done').hidden=true;const s=season(),n=s.w.length,end=n>=ROUNDS.length,t=table(s),p=t.findIndex(r=>r.k=='me'),cups=store.get('cups',0);
 $('ch').textContent=end?p==0?'Champion':'Season over':'Season';
 $('cr').innerHTML=ROUNDS.map(([id,sky],i)=>`<li class="${i==n?'now':''}"><b>${TRACKS.find(q=>q.id==id).name}</b><span>${i<n?ORD[s.w[i]]:i==n?'Next':sky=='rain'?id=='frost'?'Snowfall':'Rain':sky=='sunset'?'Sunset':'Day'}</span></li>`).join('');
 $('cl').innerHTML=t.map((r,i)=>`<li class="r ${r.k=='me'?'me':''}"><span>${i+1}. ${r.n}</span><span>${r.p}</span></li>`).join('');
 $('cn').textContent=end?p==0?`You won the season${cups>1?'. That makes '+cups+' cups':''}.`:`You finished ${ORD[p].toLowerCase()} overall.`:n?'':'Six dirt tracks, seven rivals. Points for every finish, and the most points wins.';
 $('cg').textContent=end?'New season':n?'Race round '+(n+1):'Start the season';$('co').hidden=!n||end;$('cup').hidden=false;$('cg').focus({preventScroll:true})}
function runRound(){let s=season();if(s.w.length>=ROUNDS.length){s={p:{},w:[]};store.set('season',s);showCup();return}const[id,sky]=ROUNDS[s.w.length];$('cup').hidden=true;opt.track=TRACKS.findIndex(t=>t.id==id);opt.sky=sky;seas.on=true;go(false,true)}

/* ---------- Replays: thirty frames a second of every rider, played back through any camera ---------- */
const RF=['x','y','z','psi','th','phi','steer','cr','cf','sr','sf','vf','rpm','gear','lean','air','sideSlip','slip','gr','gf','crash','scs','tka','tk','ts'],RN=RF.length+6,rep={d:null,n:0,acc:0,t:0,sp:1,play:true,f:0,rec:false,next:0};
function repStart(on){rep.d=on?bikes.map(()=>new Float32Array(RN*1800)):null;rep.n=0;rep.acc=0;rep.rec=on}
function repTick(dt){if(!rep.rec||(rep.acc+=dt)<1/30)return;rep.acc-=1/30;if(rep.n>=18000)return;
 bikes.forEach((b,j)=>{let a=rep.d[j];if((rep.n+1)*RN>a.length){const q=new Float32Array(a.length*2);q.set(a);rep.d[j]=a=q}const k=rep.n*RN;for(let i=0;i<RF.length;i++)a[k+i]=b[RF[i]]||0;const o=k+RF.length,c=b.body;a[o]=b.in.g;a[o+1]=b.in.b;a[o+2]=c?c.x:0;a[o+3]=c?c.y:0;a[o+4]=c?c.z:0;a[o+5]=c?c.a:0});rep.n++}
function repOpen(){if(practice)trialRep();if(!rep.d||rep.n<30)return;rep.rec=false;rep.t=0;rep.play=true;rep.sp=1;rep.f=0;rep.cam0=camMode;rep.stop=[mode,paused];camMode=2;mode='replay';paused=false;$('done').hidden=true;$('rep').hidden=false;$('visor').hidden=true;cs.init=false;cs.ts=null;pt.l.fill(0);repUi();$('rpp').focus({preventScroll:true})}
function repClose(){$('rep').hidden=true;me=bikes[0];camMode=rep.cam0;repPut(rep.n-1.01);mode='over';paused=true;cs.init=false;$('visor').hidden=true;$('done').hidden=false;$('wr').focus({preventScroll:true})}
function repUi(){$('rpr').hidden=bikes.length<2;$('rpp').textContent=rep.play?'Pause':'Play';$('rps').textContent=rep.sp==1?'Normal speed':rep.sp==.5?'Half speed':'Slow motion';$('rpr').textContent=rep.f?bikes[rep.f].name.replace(/&#\d+;/g,m=>String.fromCharCode(m.slice(2,-1))):'You';$('rpc').textContent=CAMS[camMode]}
function repPut(u){u=clamp(u,0,rep.n-1.001);const i=u|0,f=u-i;bikes.forEach((b,j)=>{const a=rep.d[j],k=i*RN,cut=hypot(a[k+RN]-a[k],a[k+RN+2]-a[k+2])>(T.street?4.5:2.5)||abs(a[k+RN+3]-a[k+3])>1,g=cut?0:f,v=q=>a[k+q]+(a[k+RN+q]-a[k+q])*g;for(let q=0;q<18;q++)b[RF[q]]=q==13?a[k+q]:v(q);b.gr=a[k+18];b.gf=a[k+19];b.crash=a[k+20];b.scs=a[k+21];b.tka=v(22);b.tk=a[k+23];b.ts=a[k+24];const o=RF.length;b.in.g=a[k+o];b.in.b=a[k+o+1];b.body=b.crash?{x:v(o+2),y:v(o+3),z:v(o+4),a:v(o+5)}:null;b.shift=b.cut=b.clutch=0;b.vx=cos(b.psi)*b.vf;b.vz=-sin(b.psi)*b.vf;b.ti=repNear(b);if(T.street)b.tuck=b.in.g>.8&&!b.in.b&&abs(b.steer)<.25&&b.vf>30?1:0;b.nw=b.pv=null;b.bl=false})}
/* the trackside camera needs to know where on the lap a rider is */
function repNear(b){let bi=b.ti,bd=1e9;const M=T.M,far=hypot(T.cx[bi]-b.x,T.cz[bi]-b.z)>18;for(let k=far?0:-60;k<(far?M:60);k+=far?8:3){const i=((b.ti+k)%M+M)%M,d=(b.x-T.cx[i])**2+(b.z-T.cz[i])**2;if(d<bd){bd=d;bi=i}}return bi}
function repFrame(dt){const h=rep.play?dt*rep.sp:0;rep.t+=h*30;if(rep.t>=rep.n-1){rep.t=0;cs.init=false;cs.ts=null}repPut(rep.t);me=bikes[rep.f];time+=h;for(const b of bikes)if(h)T.street?tread(b,h):(roost(b,h),spray(b,h));if(h)particles(h);
 poseBike(models[0],bikes[0],h||1e-4,camMode==1&&!me.crash);models[0].root.visible=true;camera(max(h,1e-4));for(let i=1;i<bikes.length;i++)drawRival(models[i],bikes[i],h||1e-4);if(rep.f&&camMode!=2){const k=models[rep.f];(k.far?k.lo:k).root.visible=true}sunAt(me.x,me.y,me.z);const r=$('rpt');if(document.activeElement!==r||rep.play)r.value=rep.t/rep.n*1000}
function clubSetup(){
 $('garb').onclick=()=>garage(true);$('gx').onclick=()=>garage(false);$('seab').onclick=showCup;$('cx').onclick=()=>{$('cup').hidden=true;if(mode!='menu')busy('Back to the paddock',home);else $('seab').focus({preventScroll:true})};$('cg').onclick=runRound;$('co').onclick=()=>{if($('co').dataset.ok){store.set('season',{p:{},w:[]});delete $('co').dataset.ok;$('co').textContent='Start over';showCup()}else{$('co').dataset.ok=1;$('co').textContent='Tap again to wipe it';setTimeout(()=>{delete $('co').dataset.ok;$('co').textContent='Start over'},3000)}};
 $('optb').onclick=$('pop_').onclick=()=>{optText();$('opts').hidden=false;$('ox').focus({preventScroll:true})};$('ox').onclick=()=>{$('opts').hidden=true;$(mode=='race'?'pop_':'optb').focus({preventScroll:true})};
 $('wr').onclick=repOpen;$('rpx').onclick=repClose;$('rpp').onclick=()=>{rep.play=!rep.play;repUi()};$('rps').onclick=()=>{rep.sp={1:.5,.5:.2,.2:1}[rep.sp];repUi()};$('rpr').onclick=()=>{rep.f=(rep.f+1)%bikes.length;if(rep.f&&camMode==1)camMode=2;cs.init=false;cs.ts=null;repUi()};$('rpc').onclick=()=>{camMode=camMode==2?0:camMode==0&&!rep.f?1:2;cs.init=false;cs.ts=null;repUi()};$('rpt').oninput=e=>{rep.t=e.target.value/1000*(rep.n-1);rep.play=false;cs.init=false;cs.ts=null;repUi()};
 addEventListener('keydown',e=>{if(e.key!='Escape')return;if(mode=='replay')repClose();else if(!$('opts').hidden)$('ox').click();else if(garageOn)garage(false);else if(!$('cup').hidden)$('cx').click()})}
