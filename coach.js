/* Riding Coach: a small button at the top of the menu, and at the top of the screen while you ride.
   From the menu it teaches someone who has never played, one thing at a time and out loud, and helps with the steering and
   the speed until they have the hang of it. After that, and in races, it only calls out what is coming. */
const COACH="Riding Coach";
const coach={on:false,les:false,want:false,steps:[],i:0,t:0,ok:0,nag:0,a:0,L:0,R:0,did:0,tries:0,aim:null,from:null,lost:0,fell:false,demo:false,end:0,card:'',tip:'',code:'',nT:0,cT:0,said:{},sub:{},u:{g:0,b:0,s:0},s:null,mark:false,map:null,cam:null,was:null,chips:[],pa:null};

/* ---------- Words. The same lesson for thumbs, keys and a gamepad ---------- */
let padT=0,padV=false;const padHere=()=>{const t=performance.now();if(t-padT>1000){padT=t;try{padV=[...(navigator.getGamepads?.()||[])].some(Boolean)}catch{padV=false}}return padV};
const hand=()=>document.body.classList.contains('touch')?'touch':padHere()?'pad':'keys',byHand=o=>o[hand()];
const CTL={touch:{g:'Gas',b:'Brake'},keys:{g:'W',b:'S',l:'A',r:'D'},pad:{g:'Right trigger',b:'Left trigger'}},chip=k=>`<kbd data-c="${k}">${CTL[hand()][k]}</kbd>`;
const sideOf=d=>d>0?'right':'left',SideOf=d=>d>0?'Right':'Left',keyOf=d=>chip(d>0?'r':'l');
const gasW=()=>byHand({touch:'the gas',keys:'W',pad:'the right trigger'}),brakeW=()=>byHand({touch:'the brake',keys:'S',pad:'the left trigger'});
const CICON={gas:'M6 12l6-6 6 6M6 19l6-6 6 6',brake:'M8.3 3h7.4L21 8.3v7.4L15.7 21H8.3L3 15.7V8.3zM12 7.5v5.5M12 16.6v.1',left:'M9 4L4 9l5 5M4 9h9.5a5.5 5.5 0 0 1 5.5 5.5V20',right:'M15 4l5 5-5 5M20 9h-9.5A5.5 5.5 0 0 0 5 14.5V20',both:'M8 7l-5 5 5 5M16 7l5 5-5 5M3 12h18',jump:'M2 20h7l5-6v6h8M5 11c3-6 9-7 14-2.5M19.500 4v5h-5',ok:'M4 13l5 5L20 6',flag:'M5 21V4h13l-3 4 3 4H5',back:'M4 12a8 8 0 1 0 3-6.200M4 4v5h5'};

/* ---------- The voice. The engine steps back while the coach talks ---------- */
let duckT=0;const duck=v=>{if(ac&&duckG)duckG.gain.setTargetAtTime(v,ac.currentTime,.08)};
function hush(){clearTimeout(duckT);duck(1);coach.utt=null;try{speechSynthesis.cancel()}catch{}}
function voiceOf(){const l=speechSynthesis.getVoices().filter(v=>/^en/i.test(v.lang)),g=l.filter(v=>/Samantha|Ava|Allison|Google US English|Aria|Jenny|Serena|Karen|Moira/i.test(v.name));return g.find(v=>/enhanced|premium|natural/i.test(v.name))||g[0]||l.find(v=>v.default)||l[0]||null}
/* cuts in on whatever is being said, unless it is meant to follow it */
function talk(s,after){if(opt.mute||!window.speechSynthesis||document.hidden)return;try{const q=speechSynthesis,u=new SpeechSynthesisUtterance(s),v=voiceOf(),done=()=>{if(coach.utt===u){clearTimeout(duckT);duck(1)}};u.lang='en-US';if(v)u.voice=v;u.rate=1.03;u.onstart=()=>duck(.38);u.onend=u.onerror=done;coach.utt=u;clearTimeout(duckT);duckT=setTimeout(done,(after?5000:1500)+s.length*90);
 if(!after&&(q.speaking||q.pending)){q.cancel();setTimeout(()=>{if(coach.utt===u)q.speak(u)},70)}else q.speak(u)}catch{}}
/* say something once, and not again for a while */
const heard=k=>{coach.said[k]=performance.now()/1000},lately=k=>performance.now()/1000-(coach.said[k]??-99)<4;
function sayOnce(k,s,gap=1e9,after){if(coach.said[k]!=null&&performance.now()/1000-coach.said[k]<gap)return;heard(k);coach.nag=0;talk(s,after)}
const chime=()=>{beep(784,.11,.05);setTimeout(()=>beep(1175,.2,.05),105)};

/* ---------- The card at the top, and the control that glows ---------- */
function card(ic,msg,tone=''){const c=coach,s=ic+'|'+msg+'|'+tone;if(c.card===s)return;c.card=s;const e=$('coach');e.hidden=!msg;if(!msg){c.card='';c.chips=[];return}e.dataset.t=tone;$('coi').innerHTML=`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${CICON[ic]}"/></svg>`;$('com').innerHTML=msg;c.chips=[...$('com').querySelectorAll('kbd')]}
const glowOn=t=>{if(coach.tip!==t){coach.tip=t;$('touch').dataset.tip=t}};
function coachUi(){const c=coach,B=document.body.classList;for(const b of document.querySelectorAll('.cob'))b.setAttribute('aria-pressed',c.on);B.toggle('coached',c.on);B.toggle('les',c.les);$('con').innerHTML=`<span>${COACH}</span>`+(c.les?`<span>${c.i+1} of ${c.steps.length}</span>`:'');$('cop').innerHTML=c.les?c.steps.map((s,i)=>`<i class="${i<c.i||i==c.i&&(c.ok>0||c.end>0)?'on':''}"></i>`).join(''):''}

/* ---------- What is coming: turns and jumps of this track, and how the rider is doing ---------- */
function coachMap(){const M=T.M,ds=T.ds,k0=T.street?.0065:.018,C=[],out=[];let z=0,cur=null;while(z<M&&abs(T.kk[z])>=k0)z++;
 for(let q=0;q<=M;q++){const i=(z+q)%M,k=T.kk[i],on=q<M&&abs(k)>=k0,d=sign(k);if(on&&(!cur||cur.d!=d)){cur={i,n:0,d,a:0};C.push(cur)}if(on){cur.n++;cur.a+=abs(k)*ds}else cur=null}
 // two halves of the same bend count as one turn
 for(const c of C){const p=out[out.length-1];if(p&&p.d==c.d&&((c.i-p.i+M)%M-p.n)*ds<(T.street?24:9)){p.n=(c.i-p.i+M)%M+c.n;p.a+=c.a}else out.push(c)}
 return{turns:out.filter(c=>c.a>.28),jumps:T.features.filter(f=>f.k!='R').map(f=>({i:round(f.s/ds)%M,n:round(f.len/ds),k:f.k}))}}
/* metres from the rider to the start of something, always forwards. past: how far beyond it they are, negative when it is still to come */
const ahead=k=>((k.i-me.ti)%T.M+T.M)%T.M*T.ds,past=k=>{const M=T.M;return(((me.ti-k.i)%M+M*1.5)%M-M/2)*T.ds};
const nextOf=(l,from)=>l.filter(k=>ahead(k)>from).sort((a,b)=>ahead(a)-ahead(b))[0]||null;
const nextTurn=v=>nextOf(coach.map.turns.filter(k=>k.a>.6),8+v*1.3),nextJump=v=>nextOf(coach.map.jumps.filter(k=>k.k!='W'),7+v*.5);
function look(){const b=me,M=T.M,ds=T.ds,st=T.street,v=max(0,b.vf||0),i=b.ti,o={v,c:null,cd:1e9,cin:-1,left:0,j:null,jd:1e9,jin:-1};
 o.turned=wrap(b.psi-atan2(-T.dz[i],T.dx[i]));o.room=st?min(T.wr[i]-b.lat,T.wl[i]+b.lat):T.w+.4-abs(b.lat);
 for(const c of coach.map.turns){const p=((i-c.i)%M+M)%M;if(p<c.n){o.c=c;o.cd=0;o.cin=p*ds;o.left=(c.n-p)*ds;break}const d=(M-p)*ds;if(d<o.cd){o.cd=d;o.c=c}}
 for(const f of coach.map.jumps){const p=((i-f.i)%M+M)%M;if(p<f.n){o.j=f;o.jd=0;o.jin=p*ds;break}const d=(M-p)*ds;if(d<o.jd){o.jd=d;o.j=f}}
 o.over=v-T.vmax[(i+round(v*.75/ds))%M]*(st?.82:.8);o.air=!b.gr&&!b.gf&&b.air>.14;return o}
/* the one thing worth saying right now */
function situ(s){const c=coach,v=s.v;if(me.crash)return'crash';if(abs(s.turned)>1.9&&v>1)return'wrong';if(s.air)return s.jin>=0&&me.air>.32?'air':c.code;if(s.room<(T.street?.35:0))return'off';
 // coming up to a turn too fast. once in it, only when it is far too fast
 if(s.over>(s.cin>=0?3.5:1.3)||c.code=='brake'&&s.over>-.2&&s.cin<0)return'brake';if(s.cin>=0&&s.left>v*.45||s.cd<v*.5)return'turn';if(s.jin>=0?s.jin<4:s.jd<v*1.7+5&&s.jd<s.cd)return(s.j.k=='W'?'bumps':'jump');if(s.cd<v*2.1+6)return'soon';
 return c.u.g<.25&&s.over<-3?'gas':''}
/* a new call has to last a moment before it replaces the one on the card, unless that one is over. braking never waits. each call keeps the turn or jump it was about */
function calls(dt,s){const c=coach,k=situ(s),q=c.sub,sub=k=='jump'||k=='bumps'?s.j:k=='brake'||k=='soon'||k=='turn'?s.c:null;c.cT+=dt;if(k===c.code&&(!sub||sub===q.o))c.nT=0;else{c.nT+=dt;if(c.nT>.1&&(c.cT>.7||k=='brake'||k=='crash'||k=='turn'&&c.code=='soon'||c.code=='turn'&&s.c!==q.o)){c.code=k;c.cT=c.nT=0;c.sub={o:sub,d:s.c?s.c.d:1,n:sub?sub.i:-1,near:!!s.c&&(s.cin>=0||s.cd<s.v*2.6+10)}}}return c.code}
function cue(k){const{d=1,n=0,near}=coach.sub,A=sideOf(d),B=SideOf(d);glowOn({brake:'b',turn:d>0?'s r':'s l',gas:'g'}[k]||'');switch(k){
 case'crash':return card('ok',"That's OK. Everyone falls.");
 case'wrong':sayOnce('wrong','You are going the wrong way.',6);return card('back','Wrong way. Turn around.','red');
 case'off':{const w=sideOf(me.lat>0?-1:1);sayOnce('off',`Steer ${w}, back to the middle.`,5);return card(w,`Steer ${w}, back to the middle.`,'red')}
 case'air':return card('jump','Hold on!');
 case'brake':sayOnce('b'+n,near&&!lately('t'+n)?`Slow down. ${B} turn.`:'Slow down.',18);if(near)heard('t'+n);return card(near?A:'brake',near?`Slow down. ${B} turn.`:`Slow down. Hold ${chip('b')}.`,'red');
 case'soon':sayOnce('t'+n,`${B} turn.`,20);return card(A,`${B} turn coming.`);
 case'turn':sayOnce('t'+n,`Turn ${A}.`,20);return card(A,hand()=='keys'?`Turn ${A}. Hold ${keyOf(d)}.`:`Turn ${A}.`);
 case'jump':sayOnce('j'+n,'Jump. Go straight.',20);return card('jump','Jump coming. Go straight.');
 case'bumps':sayOnce('j'+n,'Bumps. Go straight.',20);return card('jump','Bumps coming. Go straight.');
 case'gas':sayOnce('gas','More gas.',8);return card('gas',`Hold ${chip('g')}.`)}
 card('','')}
/* on the way to what a lesson is about, something else can come first: call that out instead */
function meanwhile(dt,s){const k=calls(dt,s);if(!k||k=='gas'||coach.aim&&coach.aim===coach.sub.o||coach.t<2.4&&!/crash|wrong|off|brake/.test(k))return false;cue(k);return true}

/* ---------- The lessons. cap: how fast it lets you go on dirt and on the street, in m/s.
   free: how far your steering may take the bike off the coach's own. idle: the same while you don't steer. nag: say it again when nothing happens ---------- */
const STEP={
 gas:{cap:[8,11],free:1.6,idle:1.6,tip:'g',nag:1,voice:()=>byHand({touch:'Hold the gas with your right thumb.',keys:'Hold W to go.',pad:'Hold the right trigger to go.'}),
  run(dt,s){const c=coach;card('gas',byHand({touch:`Hold ${chip('g')} with your right thumb.`,keys:`Hold ${chip('g')} to go.`,pad:`Hold the ${chip('g')} to go.`}));c.a=s.v>(T.street?6:4.5)?c.a+dt:0;return c.a>1&&'Great!'}},
 stop:{cap:[8,11],free:1.6,idle:1.6,tip:'b',nag:1,voice:()=>`Now let go of ${gasW()}, and hold ${brakeW()} to stop.`,
  run(dt,s){const c=coach;card('brake',c.u.g>.3&&c.u.b<.3?`Let go of ${chip('g')}.`:`Hold ${chip('b')} to stop.`,'red');c.a=s.v<.8?c.a+dt:0;if(c.t>12)c.demo=true;return c.a>.3&&(c.demo?'That is how you stop.':'You stopped. Well done!')}},
 steer:{cap:[8.5,12],free:1.6,idle:1.6,tip:'g',nag:1,voice:()=>byHand({touch:'Now hold the gas, and slide your left thumb left, then right.',keys:'Now hold W. Press A to go left, and D to go right.',pad:'Now hold the right trigger, and push the left stick left, then right.'}),
  run(dt,s){const c=coach,u=c.u;if(s.v>1.5){if(u.s<-.25)c.L+=dt;if(u.s>.25)c.R+=dt}const l=c.L>.4,r=c.R>.4;
   if(s.v<1.5&&u.g<.2){glowOn('g');card('gas',byHand({touch:`Hold ${chip('g')} again.`,keys:`Hold ${chip('g')} again.`,pad:`Hold the ${chip('g')} again.`}))}
   else if(l!=r){const w=l?1:-1;sayOnce(l?'nowR':'nowL',`Good. Now ${sideOf(w)}.`);glowOn(w>0?'s r':'s l');card(sideOf(w),byHand({touch:`Good. Now slide ${sideOf(w)}.`,keys:`Good. Now ${keyOf(w)} for ${sideOf(w)}.`,pad:`Good. Now ${sideOf(w)}.`}))}
   else{glowOn('s both');card('both',byHand({touch:'Slide your left thumb left, then right.',keys:`Press ${chip('l')} for left, ${chip('r')} for right.`,pad:'Push the left stick left, then right.'}))}
   return(l&&r||c.t>30)&&'You can steer!'}},
 turn:{cap:[10.5,17],free:1.6,idle:1.6,tip:'g',voice:()=>`Next, a turn. Hold ${gasW()}.`,
  run(dt,s){const c=coach,u=c.u,k=c.aim||=nextTurn(s.v);if(!k)return'Great!';const p=past(k),w=sideOf(k.d),len=k.n*T.ds;
   if(p<-(s.v*1.2+5)){if(meanwhile(dt,s))return;if(p>-(s.v*3+12)){sayOnce('turn'+k.i,`A ${w} turn is coming.`);glowOn('');card(w,`A ${w} turn is coming.`)}else{glowOn('g');card('gas',`Next, a turn. Hold ${chip('g')}.`)}}
   else if(p<-1){sayOnce('ease'+k.i,`Let go of ${gasW()}.`);glowOn('');card(w,u.g>.25?`Let go of ${chip('g')} before the turn.`:`Good. Get ready to turn ${w}.`)}
   else if(p<len){if(u.s*k.d>.2)c.did+=dt;if(s.v<5&&u.g<.2&&c.did>.3){sayOnce('more'+k.i,`Good. Now some gas.`);glowOn('g '+(k.d>0?'s r':'s l'));card(w,`Keep turning ${w}. Hold ${chip('g')}.`)}
    else{sayOnce('now'+k.i,`Now steer ${w}, and keep it there.`);glowOn(k.d>0?'s r':'s l');card(w,byHand({touch:`Slide your thumb ${w} and hold it.`,keys:`Hold ${keyOf(k.d)} to turn ${w}.`,pad:`Push the stick ${w} and hold it.`}))}}
   else if(c.did>.45||c.tries>1)return'What a turn!';else{c.tries++;c.aim=null;c.did=0;sayOnce('again'+c.tries,"Let's try the next one. This time you steer.")}}},
 jump:{cap:[12.5,17],free:1.6,idle:1.6,tip:'g',voice:()=>`Next, a jump. Hold ${gasW()}.`,
  run(dt,s){const c=coach,k=c.aim||=nextJump(s.v);if(!k)return'Great!';const p=past(k),len=k.n*T.ds;
   if(s.air&&p>0)c.L+=dt;const up=c.L>.12;if(up)c.a=s.air?0:c.a+dt;if(p>len||up&&c.a>.45){if(!c.fell)return'Perfect landing!';c.fell=false;c.aim=null;c.L=0;sayOnce('again'+c.tries++,"Let's try the next one.")}
   else if(up)card('jump',"You're flying!");
   else if(p<-(s.v*2+8)||s.cin>=0&&s.left>3||p<0&&s.cd<-p){if(meanwhile(dt,s))return;glowOn('g');card('jump',`Next, a jump. Hold ${chip('g')}.`)}
   else{sayOnce('jump'+k.i,`Here it comes. Keep the gas on, and go straight.`);glowOn('g');card('jump',`Jump! Hold ${chip('g')} and go straight.`)}}},
 line:{cap:[27,27],free:1.6,idle:1.6,tip:'g',voice:()=>'Look at the line on the road. Green means go. Yellow or red means brake.',
  run(dt,s){const c=coach,v=s.v*CARE,M=T.M;let e=-99;for(let d=6;d<78;d+=6){const q=T.vmax[(me.ti+round(d/T.ds))%M];e=max(e,v-sqrt(q*q+14*d))}
   if(e>-3||c.a>0&&e>-5){c.a=1;sayOnce('red'+(s.c?.i||0),`Now hold ${brakeW()}.`);glowOn('b');if(c.u.b>.3)c.did+=dt;card('brake',`Not green? Hold ${chip('b')}.`,'red')}
   else{c.a=0;if(c.did>.3)return'Perfect braking!';if(!meanwhile(dt,s)){glowOn('g');card('gas',`Green line? Hold ${chip('g')}.`)}}
   if(c.t>70)return'Great!'}},
 lap:{cap:[14,28],free:1.6,idle:1.6,tip:'',voice:()=>"Now ride one whole lap. I'll tell you what's coming.",
  run(dt,s){const c=coach;c.from??=prog(me);const f=clamp((prog(me)-c.from)/T.L,0,1);$('cop').lastChild?.style.setProperty('--p',round(f*100)+'%');if(f>=1)return'You did it!';
   if(c.t<3.4){glowOn('');card('flag',"Now one whole lap. I'll tell you what's coming.");return}const k=calls(dt,s);if(k)cue(k);else{glowOn('');card('ok',`Looking good. Hold ${chip('g')}.`)}}}};
/* in the lessons the line on the road asks for more care than it does of a racer */
const CARE=1.2,careful=()=>coach.les?CARE:1;
function lessonStep(i){const c=coach;Object.assign(c,{i,t:0,a:0,L:0,R:0,did:0,tries:0,aim:null,from:null,fell:false,demo:false,ok:0,nag:0,code:'',sub:{},cT:9,nT:0});
 // whichever comes first on this track, a turn or a jump, is taught first
 if(c.steps[i-1]=='steer'&&!T.street){const v=max(0,me.vf||0),t=nextTurn(v),j=nextJump(v);if(t&&j)c.steps.splice(i,2,...(ahead(j)<ahead(t)?['jump','turn']:['turn','jump']))}
 const q=STEP[c.steps[i]],v=q.voice();glowOn(q.tip);if(v)sayOnce('step'+i,v,0,!i);coachUi()}
function lesson(dt,s){const c=coach,q=STEP[c.steps[c.i]];c.t+=dt;c.nag+=dt;
 if(c.end>0){if((c.end-=dt)<=0)graduate();return}
 if(c.ok>0){if((c.ok-=dt)<=0)lessonStep(c.i+1);return}
 if(me.crash){c.fell=true;c.lost=0;glowOn('');sayOnce('fell',"That's OK. Everyone falls.",4);card('ok',"That's OK. Everyone falls.");return}
 // stuck, turned round or off in the grass: put them back without being asked
 c.lost=s.v<.6&&c.u.g>.5&&c.t>1||abs(s.turned)>1.9||s.room<-2.5?c.lost+dt:0;if(c.lost>2.2){c.lost=0;coachBack();sayOnce('back','Let me put you back in the middle.',3);return}
 const ok=q.run(dt,s);if(ok){chime();glowOn('');card('ok',ok,'good');if(c.i==c.steps.length-1){c.end=2.6;sayOnce('end','You did it!',0);confetti(LITE?90:150,me.ti)}else c.ok=1.15;coachUi();return}
 if(q.nag&&c.nag>9){c.nag=0;talk(q.voice())}}
function coachBack(){const b=me,i=b.ti;place(b,i,T.street?T.line[i]:0);if(T.street){b.y=.76;b.psi=T.lh[i]}b.om=0;b.vf=0;b.ghost=2;cs.init=false}

/* ---------- Helping hands, only in the lessons. The coach knows how it would steer; you may steer away from that for as long as there
   is track left on that side. The speed stays sensible ---------- */
function coachHelp(){const c=coach,b=me,i=b.in,u=c.u;u.g=i.ug??i.g;u.b=max(i.b,i.rb);u.s=i.s;if(!c.on||!c.les||!c.s||mode!='race'||b.crash||count>0)return;
 const st=T.street,s=c.s,q=STEP[c.steps[c.i]],g=i.g,k=i.b,r=i.rb,v=max(0,b.vf||0);if(st)roadDrive(b,.7);else aiDrive(b,.7);const a=i.s;c.mark=true;
 const f=abs(u.s)>.08?q.free:q.idle,h=v*sin(clamp(s.turned,-1.3,1.3)),to=b.lat-h*.45-h*abs(h)/11,R=(st?T.wr[b.ti]:T.w+.4)-to,L=(st?T.wl[b.ti]:T.w+.4)+to,m=x=>f*(st?smooth(1.4,3.6,x):smooth(.9,2.8,x));
 i.s=s.air?0:clamp(a+clamp(u.s-a,-m(L),m(R)),-1,1)*smooth(.3,1.6,v);
 const top=min(q.cap[st?1:0],T.vmax[(b.ti+round(v*.35/T.ds))%T.M]*.88);i.g=min(g,clamp((top-v)*.6+.12,0,1));i.b=max(k,v>top+1?clamp((v-top-1)*.3,0,.9):0);i.rb=r;i.l=i.c=0;
 // holding the brake at a standstill would start rolling backwards: not while learning
 b.still=0;if(u.g<.1&&abs(b.vf)<.7)i.b=max(i.b,.5);if(c.demo){i.g=0;i.b=1}}
/* a lap ridden with help is not a record: not yours, not on the board, not your ghost */
function coachLap(){const m=coach.mark;coach.mark=false;if(m){ghost.rec={t:0,d:[]};if(me.best===me.last)me.best=0}return m}

/* ---------- A lane of marks on the dirt that shows the way: green go, red slow. The street has its own line ---------- */
const LANE=[[1.25,.75],[0,.75],[.45,1.35],[-.8,1.35],[-.35,1.95],[-1.6,1.95]];
function laneFrame(on){const c=coach,N=13,K=LANE.length,C=N*2*K;if(!on){if(c.pa)c.pa.visible=false;return}
 if(!c.pa){const g=new THREE.BufferGeometry(),I=[];for(let a=0;a<N*2;a++)for(let r=0;r<K-2;r+=2){const o=a*K+r;I.push(o,o+1,o+2,o+2,o+1,o+3)}g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(C*3),3).setUsage(THREE.DynamicDrawUsage));g.setAttribute('color',new THREE.BufferAttribute(new Float32Array(C*4),4).setUsage(THREE.DynamicDrawUsage));g.setIndex(I);
  c.pa=new THREE.Mesh(g,new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:THREE.DoubleSide,fog:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4,blending:THREE.CustomBlending,blendSrc:THREE.SrcAlphaFactor,blendDst:THREE.OneMinusSrcAlphaFactor,blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneFactor}));c.pa.frustumCulled=false;scene.add(c.pa)}
 const q=c.pa,P=q.geometry.attributes.position,O=q.geometry.attributes.color,M=T.M,ds=T.ds,gap=round(4.8/ds),v=max(0,me.vf||0),n0=Math.ceil((me.ti+2/ds)/gap),lum=T.night?.7:T.dark?.8:1;q.visible=true;let w=0;
 for(let k=0;k<N;k++){const j=(n0+k)*gap,d=(j-me.ti)*ds,i=j%M,b=T.kk[i],l=-sign(b)*smooth(.02,.05,abs(b))*1.6,f=.85*smooth(1.5,5,d)*(1-smooth(42,58,d)),p=T.vmax[i]*.82,o=v-sqrt(p*p+8*max(0,d-3)),[cr,cg,cb]=o>1.5?[1.15,.06,.03]:o>-1.2?[1.1,.56,.03]:[.1,.86,.24];
  for(const e of[-1,1])for(const[x,y]of LANE){const h=((i+round(x/ds))%M+M)%M,z=l+y*e,X=T.cx[h]-T.dz[h]*z,Z=T.cz[h]+T.dx[h]*z;P.setXYZ(w,X,hAt(X,Z)+.07,Z);O.setXYZW(w++,cr*lum,cg*lum,cb*lum,f)}}
 P.needsUpdate=O.needsUpdate=true}

/* ---------- Hooks: the start of a ride, every picture, and back in the paddock ---------- */
/* true when the coach has its own words for the start */
function coachStart(prac){const c=coach;c.les=prac&&!net.on&&c.on&&(c.want||c.les);c.want=c.mark=false;c.map=coachMap();c.said={};c.end=c.ok=c.lost=0;c.code='';c.cT=9;c.s=null;card('','');glowOn('');
 if(c.les)lessonBegin(0);else{c.i=0;coachUi()}laneFrame(c.on&&!T.street);return c.les||c.on&&!prac&&!seas.on}
function lessonBegin(i){const c=coach;c.les=true;c.end=c.ok=c.lost=0;me.auto=me.assist=true;$('touch').classList.remove('man');c.cam??=camMode;if(camMode){camMode=0;cs.init=false}ghost.on=false;if(ghost.k)ghost.k.root.visible=false;if(!i)c.steps=['gas','stop','steer',...(T.street?['line','turn']:['turn','jump']),'lap'];lessonStep(i)}
function coachFrame(dt){const c=coach;if(!c.on||mode!='race'){if(c.card){card('','');glowOn('')}laneFrame(false);return}
 const s=c.s=look(),u=c.u;
 if(count>0){glowOn('');card('flag',T.street?`When the lights go out, hold ${chip('g')}.`:`When the gate drops, hold ${chip('g')}.`);sayOnce('grid',T.street?`When the lights go out, hold ${gasW()}.`:`When the gate drops, hold ${gasW()}.`)}
 else if(c.les)lesson(dt,s);else{const k=calls(dt,s);cue(k=='crash'?'':k)}
 for(const e of c.chips){const k=e.dataset.c;e.classList.toggle('dn',k=='g'?u.g>.3:k=='b'?u.b>.3:k=='l'?u.s<-.3:u.s>.3)}laneFrame(!T.street&&!me.crash)}
function lessonOver(){const c=coach;if(c.les&&me){me.auto=opt.auto;me.assist=opt.assist;$('touch').classList.toggle('man',!opt.auto&&!me.sp.ev)}c.les=false;c.end=c.ok=0;c.code='';if(c.cam!=null){if(!camMode&&c.cam){camMode=c.cam;cs.init=false}c.cam=null}card('','');glowOn('')}
function coachStop(){const c=coach;hush();lessonOver();c.want=false;if(c.was){Object.assign(opt,c.was);c.was=null}laneFrame(false);$('grad').hidden=true;coachUi()}
/* the button while riding: on or off. whoever hasn't finished the lessons yet carries on where they stopped */
function coachTap(){const c=coach;if(mode!='race'||!$('paused').hidden)return;audioInit();c.on=!c.on;store.set('coach',c.on);c.said={};
 if(!c.on){const l=c.les;hush();lessonOver();if(l)trialSwap(true);else c.i=0;pop('Coach off',900)}else if(practice&&!store.get('coached',false)){lessonBegin(c.i);trialSwap(false)}else{talk("I'll tell you what's coming.");pop('Coach on',900)}
 coachUi()}
/* the button in the menu: straight into the first lesson, on whatever track is picked */
function coachGo(){const c=coach;if(locked()){opt.bike=bikeFor(onRoad());mine();menu()}c.on=c.want=true;store.set('coach',true);talk("Welcome. I'm your riding coach.");go(true)}
function graduate(){lessonOver();store.set('coached',true);mode='over';overT=0;paused=true;$('grt').textContent=`Gas, brake, turns and ${T.street?'the line on the road':'jumps'}: you know it all. In a race I'll tell you what's coming.`;$('hud').hidden=true;$('grad').hidden=false;$('grr').focus({preventScroll:true});coachUi();talk('You can ride! Ready for a race?')}
function coachSetup(){coach.on=store.get('coach',false)===true;$('coa').onclick=coachGo;
 // a finger lifting off starts it even while the other thumb is on the gas. the click that follows is the same tap
 for(const b of document.querySelectorAll('.cob')){let t0=-1e9;const f=()=>{const t=performance.now();if(t-t0<500)return;t0=t;b.blur();coachTap()};b.addEventListener('pointerup',e=>{if(e.pointerType!='mouse')f()});b.addEventListener('click',f)}
 $('grr').onclick=()=>{coach.was??={riv:opt.riv,laps:opt.laps};opt.riv=0;opt.laps=min(opt.laps,2);$('grad').hidden=true;go(false)};$('grk').onclick=()=>{hush();$('grad').hidden=true;$('hud').hidden=false;mode='race';paused=false;trialSwap(true);document.activeElement?.blur()};$('grm').onclick=()=>busy('Back to the paddock',home);
 try{speechSynthesis.getVoices()}catch{}coachUi()}
