/* Extras on top of the racing: tricks, style points, the holeshot, your own ghost, rain, confetti and one secret. */

/* ---------- Tricks: hold the key in the air, be back on the bike before it lands ---------- */
const TRK=[0,{n:'No hands',p:200},{n:'Leg over',p:260},{n:'Heel clicker',p:340},{n:'Full stretch',p:400}],TRO=.3,TRI=.24;
function trickTick(b,dt){const i=b.in,up=!b.gr&&!b.gf&&!b.crash&&b.air>.06;let hold=up&&i.t>0&&!T.street;
 // with assists the rider reaches for the bars in good time. without them that is up to you
 if(b.tg<(b.assist?.46:0))hold=false;
 if(hold&&!(b.tka>.02)){const l=i.tl||0,s=i.ts||0;b.tk=abs(s)>.3&&abs(s)>=abs(l)?2:l>.3?4:l<-.3?3:1;b.ts=s<0?-1:s>0?1:b.phi<0?-1:1}
 b.tka=clamp((b.tka||0)+(hold?dt/TRO:b.crash?-dt/.1:-dt/TRI),0,1)}
/* now and then a rival with time to spare shows off */
function showOff(b){if(b.gr||b.gf||b.crash){b.in.t=0;b.sho=0;return}if(b.air<.05&&!b.sho){b.sho=1;const q=Math.random();if(b.tg>.95&&q<.16){b.in.t=1;b.in.tl=q<.04?1:q<.08?-1:0;b.in.ts=q>.12?1:0}}if(b.tg<.6)b.in.t=0}

/* ---------- Style points. Counted from take-off, paid once the bike has settled on its wheels ---------- */
const sty={n:0,a:null,p:null,l:null,hole:false,best:0};
function styleTick(b,dt){
 if(b.crash){sty.a=sty.p=null;return}
 if(!b.gr&&!b.gf){const a=sty.a??={t:0,w:0,th:b.th,f:0,tr:{}};if(b.tka>.85)a.tr[b.tk]=(a.tr[b.tk]||0)+dt;a.t+=dt;a.w=max(a.w,abs(wrap(atan2(-b.vz,b.vx)-b.psi)));const f=b.th-a.th;if(abs(f)>abs(a.f))a.f=f;return}
 if(sty.a){const a=sty.a;sty.a=null;if(a.t>.42){if(sty.p)payStyle();sty.p={...a,left:.22,l:sty.l};sty.l=null}}
 if(sty.p&&(sty.p.left-=dt)<=0)payStyle()}
function payStyle(){const a=sty.p;sty.p=null;const say=[];let n=round(a.t*60);const flips=round(abs(a.f)/TAU);
 if(flips){say.push((flips>1?'Double ':'')+(a.f>0?'Backflip':'Frontflip'));n+=1000*flips}
 for(const id in a.tr){const c=sty.seen[id]=(sty.seen[id]||0)+1,q=TRK[id];say.push(q.n);n+=round(q.p*(1+min(1,a.tr[id]/.7))*[1,.8,.6,.45][min(3,c-1)]/10)*10;store.set('trick',1)}
 if(a.w>.52){say.push('Big whip');n+=300}else if(a.w>.3){say.push('Whip');n+=140}
 if(a.t>1.8){say.push('Huge air');n+=200}
 if(a.l&&abs(a.l.rel)<.09&&a.t>.8){n+=60;if(say.length)say.push('smooth landing')}
 sty.n+=n;if(say.length&&mode=='race')pop(say.join(', '),1300,'+'+n+' style')}

/* ---------- The holeshot: first rider out of the first corner ---------- */
function holeTick(){if(practice||sty.hole||me.lap<0&&!bikes.some(b=>b.lap>=0))return;const e=T.hs??=(()=>{let i=round(20/T.ds);while(i<T.M*.4&&abs(T.kk[(T.start+i)%T.M])<.03)i++;while(i<T.M*.5&&abs(T.kk[(T.start+i)%T.M])>=.03)i++;return i*T.ds})();
 const w=bikes.filter(b=>b.lap==0&&b.s+(b.ahead||0)>=e&&b.s<T.L*.6).sort((a,b)=>prog(b)-prog(a))[0];if(!w)return;sty.hole=true;if(w===me){if(!T.street)sty.n+=250;sty.won=true;store.set('holes',store.get('holes',0)+1);pop('Holeshot!',2000,'First out of turn one'+(T.street?'':', +250 style'));cheer(.5)}}

/* ---------- Ghosts: your best lap on each track, and a rider at the pace of the next medal ---------- */
const GN=7,mkGhost=(c,e)=>({on:false,rec:null,d:null,k:null,i:0,c,e,gb:{sp:null,in:{g:.5,b:0},crash:0,gr:1,gf:1,cr:.08,cf:.08,sr:0,sf:0,steer:0,lean:0,vf:15}}),ghost=mkGhost(0x9fdcff,0x2f7fb0),pacer=mkGhost(0xffc531,0x9a6a08);
const ghostKey=()=>'ghost.'+(acct.u?acct.u.id.slice(0,8)+'.':'')+gid(T);
function ghostTick(dt){const r=ghost.rec;if(!r||me.lap<0)return;r.t+=dt;if(r.t>=r.d.length/GN*.1&&r.d.length<GN*3000)r.d.push(round(me.x*100),round(me.y*100),round(me.z*100),round(me.psi*100),round(me.th*100),round(me.phi*100),round(me.s*10))}
function ghostLap(t){const r=ghost.rec,old=store.get(ghostKey(),null);if(r&&r.d.length>GN*200&&abs(r.t-t)<.3&&!(old&&old.t<=t)){const g={t,b:opt.bike,d:r.d};store.set(ghostKey(),g);if(practice&&(opt.gho==0||opt.gho==2))ghostShow(ghost,g)}ghost.rec={t:0,d:[]}}
function ghostShow(G,g){G.d=g;G.on=true;G.i=0;if(G.k&&G.k.b.id!=g.b){dropModel(G.k);G.k=null}
 if(!G.k){LOD=LITE?.26:.42;const k=G.k=buildBike(spec(g.b),opt.num||'4',KIT[2]);LOD=1;const m=G.m=new THREE.MeshStandardMaterial({color:G.c,emissive:G.e,emissiveIntensity:.5,transparent:true,opacity:.34,roughness:.5,blending:THREE.CustomBlending,blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.ZeroFactor});const m2=G.m2=m.clone();for(const r of[k.root,k.rd.g])r.traverse(o=>{if(o.isMesh){if(o.material!==MAT&&o.material!==MATB){if(!o.material.map?.keep)o.material.map?.dispose();o.material.dispose()}o.material=o.isSkinnedMesh?m2:m;o.castShadow=o.receiveShadow=false}});scene.add(k.root)}
 for(const q of[G.m,G.m2]){q.color.set(G.c);q.emissive.set(G.e)}G.k.root.visible=false}
function ghostFrame(G,dt){const k=G.k;if(!k)return;const g=G.d,gb=G.gb,t=(clock-me.lapT)*(g.k||1),on=practice&&G.on&&me.lap>=0&&mode=='race'&&t<g.t;k.root.visible=on;if(!on)return;const n=g.d.length/GN,u=min(n-1.001,t*10),i=u|0,f=u-i,q=j=>g.d[i*GN+j],r=j=>g.d[min(n-1,i+1)*GN+j],v=j=>lerp(q(j),r(j),f)/100;
 Object.assign(gb,{x:v(0),y:v(1),z:v(2),psi:v(3),th:v(4),phi:v(5)});gb.vf=hypot(r(0)-q(0),r(2)-q(2))/10;gb.sr=gb.sf-=gb.vf/RAD*dt;gb.gr=gb.gf=gb.y-hAt(gb.x,gb.z)<1.05?1:0;poseBike(k,gb,dt,false);
 const near=hypot(gb.x-cam.position.x,gb.y-cam.position.y,gb.z-cam.position.z);k.root.visible=near>2.4;G.m2.opacity=G.m.opacity=lerp(.06,.34,smooth(.8,6,hypot(gb.x-me.x,gb.y-me.y,gb.z-me.z)))}
/* time gained or lost against a ghost at this point of the lap */
function ghostGap(G){const g=G.d;if(!G.on||!g||me.lap<0)return null;const n=g.d.length/GN,s=me.s*10;let i=clamp(G.i,0,n-1);if(me.s<5)i=0;while(i<n-1&&g.d[(i+1)*GN+6]<s)i++;while(i>0&&g.d[i*GN+6]>s+300)i--;G.i=i;const a=g.d[i*GN+6],b=g.d[min(n-1,i+1)*GN+6],e=clock-me.lapT-(i+(b>a?clamp((s-a)/(b-a),0,1):0))*.1/(g.k||1);return e}

/* ---------- Rain ---------- */
let rain=null;
let snowy=null;
function rainFrame(){const sn=!!T?.snowf;if(sn&&!snowy.parent)scene.add(snowy);snowy.visible=sn;if(sn){const u=snowy.material.uniforms;u.t.value=time%1000;u.c.value.copy(cam.position);u.h.value=innerHeight*ratio/(2*Math.tan(cam.fov*PI/360))}const on=!!T?.rain;if(on&&!rain.parent)scene.add(rain);rain.visible=on;if(on){rain.material.uniforms.t.value=time%1000;rain.material.uniforms.c.value.copy(cam.position)}}
{const n=LITE?700:1500,P=new Float32Array(n*6),E=new Float32Array(n*2),R=rng(77);for(let i=0;i<n;i++){const x=R(),y=R(),z=R();P.set([x,y,z,x,y,z],i*6);E[i*2+1]=1}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('e',new THREE.BufferAttribute(E,1));
 rain=new THREE.LineSegments(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{t:{value:0},c:{value:V(0,0,0)}},vertexShader:'attribute float e;uniform float t;uniform vec3 c;varying float a;void main(){vec3 b=vec3(26.,16.,26.),v=vec3(1.6,-15.,.8);vec3 p=mod(position*b+v*t*(.85+.3*fract(position.x*37.))-c,b)-b*.5+c;p-=v*e*.03;vec4 q=viewMatrix*vec4(p,1.);a=(.12+.2*(1.-e))*smoothstep(.6,2.,-q.z)*smoothstep(13.,7.,-q.z);gl_Position=projectionMatrix*q;}',fragmentShader:'varying float a;void main(){gl_FragColor=vec4(vec3(.78,.84,.9),a);}'}));rain.frustumCulled=false}
{const n=LITE?1400:3600,P=new Float32Array(n*3),R=rng(91);for(let i=0;i<n*3;i++)P[i]=R();const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));
 snowy=new THREE.Points(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{t:{value:0},c:{value:V(0,0,0)},h:{value:800}},vertexShader:'uniform float t,h;uniform vec3 c;varying float a;void main(){vec3 b=vec3(34.,18.,34.);float k=fract(position.x*37.+position.z*11.);vec3 p=position*b+vec3(1.4,-1.9-k*1.3,.7)*t;p.x+=sin(t*1.3+k*40.)*.35;p.z+=cos(t*1.1+k*60.)*.35;p=mod(p-c,b)-b*.5+c;vec4 q=viewMatrix*vec4(p,1.);a=smoothstep(.7,1.8,-q.z)*smoothstep(17.,9.,-q.z)*(.5+.4*k);gl_PointSize=clamp((.022+.026*k)*h/max(.3,-q.z),1.,26.);gl_Position=projectionMatrix*q;}',fragmentShader:'varying float a;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vec3(.95,.97,1.),a*smoothstep(1.,.25,d));}'}));snowy.frustumCulled=false}

/* ---------- Confetti and crowd ---------- */
const CONF=[0xff5a1f,0xffc531,0xffffff,0x35b6e6,0x3fae4a].map(c=>new THREE.Color(c).toArray());
function confetti(n,i=T.start){const fx=T.dx[i],fz=T.dz[i];for(let k=0;k<n;k++){const j=(i+round((8+(k%6)*3)/T.ds))%T.M,s=k%2?1:-1,w=T.w+.6,x=T.cx[j]-T.dz[j]*s*w,z=T.cz[j]+T.dx[j]*s*w;emit(x,hAt(x,z)+1,z,fz*s*(1+Math.random()*4)+fx*(2+Math.random()*6),6+Math.random()*5,-fx*s*(1+Math.random()*4)+fz*(2+Math.random()*6),2.6,.16+Math.random()*.12,1);pt.c.set(CONF[k%5],pt.i*3)}cheer(1)}
function cheer(a){if(!ac||opt.mute||!amb.crowd)return;const g=amb.crowd.g.gain,t=ac.currentTime;g.setTargetAtTime(.16*a,t,.12);cheer.until=t+1.6}

/* ---------- Hooks called from the race loop ---------- */
function funStart(prac){Object.assign(sty,{n:0,a:null,p:null,l:null,hole:false,won:false,seen:{},hint:0});ghost.rec={t:0,d:[]};ghost.i=0;ghost.on=false;if(ghost.k)ghost.k.root.visible=false;if(prac)funGhost();cs.d=cs.dv=0;acc=0}
function funGhost(){const g=(opt.gho==0||opt.gho==2)&&store.get(ghostKey(),null);ghost.on=false;if(ghost.k)ghost.k.root.visible=false;if(g&&Array.isArray(g.d)&&g.d.length>=GN*20&&BIKES.some(b=>b.id==g.b))ghostShow(ghost,g)}
function funStop(){for(const G of[ghost,pacer]){if(G.k)G.k.root.visible=false;G.on=false}}
function funTick(dt){if(!T.street){if(mode=='race'){trickTick(me,dt);styleTick(me,dt);
   // the first few big jumps say how, until one trick has been landed
   if(sty.hint<3&&!coach.les&&me.air>.12&&me.air<.16&&me.tg>.75&&!me.in.t&&!store.get('trick',0)){sty.hint++;pop(document.body.classList.contains('touch')?'Hold Trick':'Hold F',1100,'Let go before you land')}}
  else if(me.tka)trickTick(me,dt);for(const b of bikes)if(b!==me&&!b.net){showOff(b);trickTick(b,dt)}}
 if(mode=='race')holeTick();for(const b of bikes)if(b.cel>0)b.cel-=dt;ghostTick(dt)}
function funFrame(dt){paceTick();ghostFrame(ghost,dt);ghostFrame(pacer,dt)}
function funLine(){if(T.street)return sty.won?' You took the holeshot.':'';const k='style.'+gid(T),o=store.get(k,0),n=sty.n;if(n>o)store.set(k,n);return` Style ${n}${n>o&&o?', your best here':''}.${sty.won?' You took the holeshot.':''}`}

/* ---------- The secret ---------- */
let taps=[];
function eggSetup(){$('mh').onclick=()=>{const t=performance.now();taps=[...taps.filter(x=>t-x<2500),t];if(taps.length<3||opt.num!=='125'||mode!='menu')return;taps=[];if(onRoad())ride(false,true);const had=opt.jz;opt.jz=true;store.set('jz',true);opt.bike='jz125';store.set('bike','jz125');audioInit();mine();menu();rev();const h=$('mh');h.textContent=had?'JZ125':'JZ125 unlocked';h.classList.add('egg');clearTimeout(eggSetup.t);eggSetup.t=setTimeout(()=>{h.innerHTML='Holeshot <i>MX</i>';h.classList.remove('egg')},2600)}}
