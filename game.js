/* Race flow, cameras, HUD, input and menus. */
const $=i=>document.getElementById(i);
const store={get(k,d){try{return JSON.parse(localStorage.getItem('holeshot.'+k))??d}catch{return d}},set(k,v){try{localStorage.setItem('holeshot.'+k,JSON.stringify(v))}catch{}}};
const opt={track:(i=>i<0?0:i)(TRACKS.findIndex(t=>t.id==store.get('venue',['cedar','cedar','dune','dome'][store.get('track',0)]))),bike:(s=>s.secret&&!store.get('jz',false)?'v250':s.id)(spec(store.get('bike','v250'))),num:store.get('num','4'),auto:store.get('auto',true),assist:store.get('assist',true),laps:store.get('laps',3),mute:store.get('mute',false),cam:store.get('cam',0)%3,sky:['day','sunset','rain'].includes(store.get('sky'))?store.get('sky'):'day',riv:clamp(store.get('riv',1)|0,0,2),jz:store.get('jz',false)===true,su:(s=>({g:sign(s.g|0),s:sign(s.s|0),t:sign(s.t|0)}))(store.get('su',{})),kit:clamp(store.get('kit',-1)|0,-1,7),paint:clamp(store.get('paint',0)|0,0,8)},best=store.get('best',{});
const ren=new THREE.WebGLRenderer({canvas:$('gl'),antialias:false,powerPreference:'high-performance'});
ren.shadowMap.enabled=true;ren.shadowMap.type=LITE?THREE.PCFShadowMap:THREE.PCFSoftShadowMap;ren.toneMapping=THREE.ACESFilmicToneMapping;
const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(62,1,.06,1900);
/* sharpness is a pixel budget on phones and tablets, so a small screen stays crisp and a big one stays quick */
const sharp=()=>LITE?min(devicePixelRatio||1,2,sqrt(1.35e6/(innerWidth*innerHeight))):min(devicePixelRatio||1,1.5,max(1,sqrt(2.3e6/(innerWidth*innerHeight))));let ratio=sharp(),trim=1;
function size(){ratio=sharp()*trim;ren.setPixelRatio(ratio);ren.setSize(innerWidth,innerHeight,false);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();postSize()}
/* ---------- Film chain: HDR frame, contact shading, bloom, camera motion blur, filmic tone curve ---------- */
const post={cam:new THREE.OrthographicCamera(-1,1,1,-1,0,1),sc:new THREE.Scene(),pv:new THREE.Matrix4(),ok:false};
const qv='varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',qm=(f,un,o={})=>new THREE.ShaderMaterial({vertexShader:qv,fragmentShader:'varying vec2 u;'+f,uniforms:un,depthTest:false,depthWrite:false,toneMapped:false,...o});
const rtOf=(o={})=>new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,...o});
post.rt=rtOf({samples:4,...(LITE?{}:{depthTexture:new THREE.DepthTexture(4,4,THREE.UnsignedIntType)})});post.ao=rtOf({type:THREE.UnsignedByteType});post.b=[0,1,2,3].map(()=>[rtOf(),rtOf()]);
post.quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2));post.quad.frustumCulled=false;post.sc.add(post.quad);
post.aoM=qm(`uniform sampler2D tZ;uniform vec2 px;uniform vec4 pj;uniform float nr,fr;
 float zv(vec2 c){float d=texture2D(tZ,c).r*2.-1.;return 2.*nr*fr/(fr+nr-d*(fr-nr));}
 vec3 P(vec2 c){c=(floor(c/px)+.5)*px;float z=zv(c);return vec3(((c*2.-1.)+pj.zw)*pj.xy*z,-z);}
 void main(){vec2 u=u+px*.25;vec3 p=P(u);float z=-p.z;if(z>55.){gl_FragColor=vec4(1.);return;}
 vec3 l=p-P(u-vec2(px.x,0.)),r=P(u+vec2(px.x,0.))-p,d=p-P(u-vec2(0.,px.y)),t=P(u+vec2(0.,px.y))-p;vec3 n=normalize(cross(abs(l.z)<abs(r.z)?l:r,abs(d.z)<abs(t.z)?d:t));
 float R=clamp(z*.09,.16,.8),a=mod(mod(gl_FragCoord.x-.5,4.)*5.+mod(gl_FragCoord.y-.5,4.)*7.,16.)/16.*6.283,o=0.;
 for(int i=0;i<12;i++){float f=(float(i)+.5)/12.,g=a+float(i)*2.4;vec2 q=u+vec2(cos(g),sin(g))*sqrt(f)*R/z/pj.xy*.5;vec3 v=P(q)-p;float e=dot(v,v);o+=max(dot(v,n)-.012*z*.35-.004-.03*sqrt(e),0.)/(e+.012)*max(0.,1.-e/(R*R*1.6))*sqrt(e+.0001);}
 float k=1.-clamp(o/12.*2.6,0.,.82);gl_FragColor=vec4(mix(k,1.,smoothstep(28.,55.,z)));}`,{tZ:{value:post.rt.depthTexture},px:{value:new THREE.Vector2()},pj:{value:new THREE.Vector4()},nr:{value:.1},fr:{value:100}});
post.brM=qm(`uniform sampler2D t;uniform vec2 px;uniform float th;void main(){vec3 c=vec3(0.);for(int x=-1;x<2;x+=2)for(int y=-1;y<2;y+=2)c+=min(texture2D(t,u+px*vec2(x,y)).rgb,vec3(24.));c*=.25;float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*(th>0.?smoothstep(th,th*2.2,l):1.),1.);}`,{t:{value:null},px:{value:new THREE.Vector2()},th:{value:0}});
post.blM=qm(`uniform sampler2D t;uniform vec2 d;void main(){vec3 c=texture2D(t,u).rgb*.227;c+=(texture2D(t,u+d*1.385).rgb+texture2D(t,u-d*1.385).rgb)*.316;c+=(texture2D(t,u+d*3.231).rgb+texture2D(t,u-d*3.231).rgb)*.0703;gl_FragColor=vec4(c,1.);}`,{t:{value:null},d:{value:new THREE.Vector2()}});
post.ray=rtOf();post.raM=qm(`uniform sampler2D t;uniform vec2 s;uniform float as;float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}void main(){vec2 d=(s-u)/22.,q=u+d*h(gl_FragCoord.xy);vec3 c=vec3(0.);float w=1.;for(int i=0;i<20;i++){vec2 e=q-s;e.x*=as;c+=min(texture2D(t,clamp(q,0.,1.)).rgb,vec3(5.))*w*smoothstep(.55,.0,length(e));q+=d;w*=.94;}gl_FragColor=vec4(c/20.,1.);}`,{t:{value:post.b[1][0].texture},s:{value:new THREE.Vector2()},as:{value:1}});
post.fiM=qm(`uniform sampler2D tR;uniform float ri;uniform sampler2D tC,tZ,tA,b0,b1,b2,b3;uniform mat4 re;uniform vec2 px;uniform float mb,t,nr,fr,blm;
 float zv(vec2 c){float d=texture2D(tZ,c).r*2.-1.;return 2.*nr*fr/(fr+nr-d*(fr-nr));}
 float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
 void main(){vec3 c=texture2D(tC,u).rgb;
 #ifndef LITE
 float d=texture2D(tZ,u).r,z=zv(u);
 float far=smoothstep(5.2,9.,z)*mb;if(far>.01){vec4 q=re*vec4(u*2.-1.,d*2.-1.,1.);vec2 v=(u-(q.xy/q.w*.5+.5))*.5*far;float l=length(v);v*=min(1.,.035/max(l,1e-5));if(l>.0006){float j=h(gl_FragCoord.xy+t)-.5,w=1.;for(int i=1;i<8;i++){vec2 s=u+v*((float(i)+j)/8.-.5);float k=step(5.2,zv(s));c+=texture2D(tC,s).rgb*k;w+=k;}c/=w;}}
 float a=0.;vec2 s=px*2.;float ws=0.;for(int x=0;x<4;x++)for(int y=0;y<4;y++){vec2 q=u+s*(vec2(x,y)-1.5);float k=1./(.02+abs(zv(q)-z)/z);a+=texture2D(tA,q).r*k;ws+=k;}a/=ws;c*=mix(vec3(a*a,a,a)*.35+a*.65,vec3(1.),clamp(dot(c,vec3(.25))-.8,0.,1.));
 #endif
 c+=(texture2D(b0,u).rgb*.3+texture2D(b1,u).rgb*.3+texture2D(b2,u).rgb*.25+texture2D(b3,u).rgb*.25)*blm;if(ri>0.)c+=texture2D(tR,u).rgb*ri;
 vec2 e=u-.5;c*=1.-dot(e,e)*.55;gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 vec3 k=gl_FragColor.rgb;float L=dot(k,vec3(.2126,.7152,.0722));k=mix(vec3(L),k,1.08);k=mix(k*vec3(.965,.99,1.05),k*vec3(1.03,1.,.965),smoothstep(.04,.6,L));gl_FragColor.rgb=max(k,0.);
 #include <colorspace_fragment>
 gl_FragColor.rgb+=(h(gl_FragCoord.xy+fract(t)*91.)-.5)*.022;}`,{tR:{value:post.ray.texture},ri:{value:0},tC:{value:post.rt.texture},tZ:{value:post.rt.depthTexture},tA:{value:post.ao.texture},b0:{value:post.b[0][0].texture},b1:{value:post.b[1][0].texture},b2:{value:post.b[2][0].texture},b3:{value:post.b[3][0].texture},re:{value:new THREE.Matrix4()},px:{value:new THREE.Vector2()},mb:{value:0},t:{value:0},nr:{value:.1},fr:{value:100},blm:{value:.16}},{toneMapped:true,...(LITE?{defines:{LITE:1}}:{})});
function postSize(){const w=max(2,floor(innerWidth*ratio)),h=max(2,floor(innerHeight*ratio));post.w=w;post.h=h;post.rt.setSize(w,h);post.ao.setSize(w>>1,h>>1);post.b.forEach((p,i)=>p.forEach(r=>r.setSize(max(1,w>>i+2),max(1,h>>i+2))));post.ray.setSize(max(1,w>>3),max(1,h>>3));post.ok=false}
const pass=(m,t)=>{post.quad.material=m;ren.setRenderTarget(t);ren.render(post.sc,post.cam)};
function draw(blur){const as=ren.shadowMap.autoUpdate;ren.setRenderTarget(post.rt);ren.render(scene,cam);ren.shadowMap.autoUpdate=false;
 const e=cam.projectionMatrix.elements,A=post.aoM.uniforms;A.pj.value.set(1/e[0],1/e[5],e[8],e[9]);A.px.value.set(1/post.w,1/post.h);A.nr.value=cam.near;A.fr.value=cam.far;if(!LITE)pass(post.aoM,post.ao);
 let src=post.rt.texture,sw=post.w,sh=post.h;post.b.forEach(([a,b],i)=>{const U=post.brM.uniforms;U.t.value=src;U.px.value.set(1/sw,1/sh);U.th.value=i?0:(T?.night?1.1:1.5);pass(post.brM,a);sw=a.width;sh=a.height;const B=post.blM.uniforms;B.t.value=a.texture;B.d.value.set(1/sw,0);pass(post.blM,b);B.t.value=b.texture;B.d.value.set(0,1/sh);pass(post.blM,a);src=a.texture});
 {const R=post.raM.uniforms,f=_x.copy(SUN).setLength(900).add(cam.position).project(cam),e=f.z<1?smooth(1.7,.9,max(abs(f.x),abs(f.y))):0,k=(T?.ray||0)*e;post.fiM.uniforms.ri.value=T?.night?0:k;if(k>.01&&!T.night){R.s.value.set(f.x*.5+.5,f.y*.5+.5);R.as.value=post.w/post.h;pass(post.raM,post.ray)}}
 const F=post.fiM.uniforms,vp=new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);F.re.value.multiplyMatrices(post.pv,vp.clone().invert());post.pv.copy(vp);F.mb.value=blur&&post.ok?1:0;post.ok=true;F.t.value=time%60;F.px.value.set(1/post.w,1/post.h);F.nr.value=cam.near;F.fr.value=cam.far;F.blm.value=T?.night?.3:.16;pass(post.fiM,null);ren.shadowMap.autoUpdate=as}
addEventListener('resize',size);size();
const hemi=new THREE.HemisphereLight(0xffffff,0x6b5138,.6),sun=new THREE.DirectionalLight(0xffffff,3);sun.castShadow=true;sun.shadow.mapSize.setScalar(LITE?1024:2048);sun.shadow.bias=-.0003;sun.shadow.normalBias=.025;sun.shadow.radius=2.2;Object.assign(sun.shadow.camera,{left:-30,right:30,top:30,bottom:-30,near:1,far:240});scene.add(hemi,sun,sun.target);
const SUN=V(-60,85,48),_sq=new THREE.Quaternion(),_sm=new THREE.Matrix4(),_so=V(0,0,0),_su=V(0,1,0);function sunAt(x,y,z){const p=V(x,y,z);_sq.setFromRotationMatrix(_sm.lookAt(SUN,_so,_su));const i=_sq.clone().invert(),k=60/sun.shadow.mapSize.width;p.applyQuaternion(i);p.x=round(p.x/k)*k;p.y=round(p.y/k)*k;p.applyQuaternion(_sq);sun.target.position.copy(p);sun.position.copy(p).add(SUN)}

/* ---------- Dust and roost ---------- */
const PN=1500,pt={p:new Float32Array(PN*3),v:new Float32Array(PN*3),l:new Float32Array(PN),m:new Float32Array(PN),a:new Float32Array(PN),s:new Float32Array(PN),k:new Uint8Array(PN),c:new Float32Array(PN*3),i:0};
const pg=new THREE.BufferGeometry();for(const[n,a,s]of[['position',pt.p,3],['al',pt.a,1],['sz',pt.s,1],['col',pt.c,3]])pg.setAttribute(n,new THREE.BufferAttribute(a,s).setUsage(THREE.DynamicDrawUsage));
const pm=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{h:{value:800},tN:{value:TD}},vertexShader:'attribute float al,sz;attribute vec3 col;varying float a;varying vec3 c;varying float q;uniform float h;void main(){a=al;c=col;q=fract(col.r*977.+col.g*431.);vec4 p=modelViewMatrix*vec4(position,1.);gl_PointSize=min(sz*h/max(.3,-p.z),h*.5);gl_Position=projectionMatrix*p;if(al<=1.){vec4 n=projectionMatrix*vec4(p.xy,min(p.z+sz*.75,-.1),1.);gl_Position.z=n.z/n.w*gl_Position.w;}}',fragmentShader:"varying float a;varying vec3 c;varying float q;uniform sampler2D tN;void main(){vec2 u=gl_PointCoord-.5;float t=q*6.283,d=length(u)*2.;mat2 r=mat2(cos(t),sin(t),-sin(t),cos(t));vec2 w=r*u;float k;vec3 o=c;if(a>1.){float an=atan(w.y,w.x*(1.+q));float e=.52+.17*sin(an*3.+q*20.)+.11*sin(an*5.+q*50.);k=step(d,e);o*=.62+.75*clamp(.5-u.y*1.3-u.x*.5,0.,1.);}else{float n=texture2D(tN,w*.16+q).r*.6+texture2D(tN,w*.4+q*3.).r*.4;k=a*smoothstep(1.,.15,d)*smoothstep(.22,.72,n+(1.-d)*.25);}if(k<.01)discard;gl_FragColor=vec4(o,min(k,1.));\n#include <colorspace_fragment>\n}"});
const pts=new THREE.Points(pg,pm);pts.frustumCulled=false;scene.add(pts);
const _c=new THREE.Color();
function emit(x,y,z,vx,vy,vz,life,size,clod,sh=1){if(!clod&&T.rain){if(Math.random()<.45)return;life*=.4;size*=.55;sh*=1.25}const i=pt.i=(pt.i+1)%PN;pt.p.set([x,y,z],i*3);pt.v.set([vx,vy,vz],i*3);pt.l[i]=pt.m[i]=life;pt.s[i]=size;pt.k[i]=clod;_c.set(T.dirt[clod?1:0]);if(!clod)_c.lerp(new THREE.Color(1,1,1),.18);_c.multiplyScalar(sh*(T.night?.5:1));_c.toArray(pt.c,i*3)}
const rr=a=>(Math.random()-.5)*a;
function particles(dt){for(let i=0;i<PN;i++){if(pt.l[i]<=0){pt.a[i]=0;continue}pt.l[i]-=dt;const j=i*3;pt.p[j]+=pt.v[j]*dt;pt.p[j+1]+=pt.v[j+1]*dt;pt.p[j+2]+=pt.v[j+2]*dt;if(pt.k[i]){pt.v[j+1]-=9.8*dt;pt.a[i]=2;if(pt.l[i]<=0||pt.p[j+1]<hAt(pt.p[j],pt.p[j+2])-.1)pt.a[i]=pt.l[i]=0}else{const f=1-1.8*dt;pt.v[j]*=f;pt.v[j+1]*=f;pt.v[j+2]*=f;pt.s[i]+=dt*1.5;pt.a[i]=.34*max(0,pt.l[i]/pt.m[i])}}
 for(const n of['position','al','sz','col'])pg.attributes[n].needsUpdate=true}
function roost(b,dt){if(b.crash)return;const fx=cos(b.psi),fz=-sin(b.psi),v=hypot(b.vx,b.vz),near=hypot(b.x-cam.position.x,b.z-cam.position.z);if(near>70||!b.gr)return;const pw=b.in.g*(.35+min(b.slip,6)*.3)+(b.sideSlip>1.5?.5:0)+(b.in.b&&v>4?.25:0),x=b.x-fx*(WX+.1),z=b.z-fz*(WX+.1),y=hAt(x,z)+.08;if(v<1&&!b.in.g)return;
 if(Math.random()<dt*130*pw)emit(x,y,z,b.vx*.2-fx*(3+Math.random()*5)+rr(2),1.5+Math.random()*4,b.vz*.2-fz*(3+Math.random()*5)+rr(2),.9,.02+Math.random()**3*.085,1,.8+Math.random()*.4);if(Math.random()<dt*26*(pw+.1*(v>6)))emit(x,y+.1,z,b.vx*.25+rr(1.5),.5+Math.random(),b.vz*.25+rr(1.5),1.3,.5,0)}
const burst=(b,n)=>{for(let i=0;i<n;i++)emit(b.x+rr(1),hAt(b.x,b.z)+.15,b.z+rr(1),b.vx*.4+rr(4),.6+Math.random()*1.5,b.vz*.4+rr(4),1.2,.6,0)};

/* ---------- Race state ---------- */
let mode='menu',bikes=[],me=null,models=[],myModel=null,rivals=[],clock=0,count=0,paused=false,practice=false,camMode=opt.cam,time=0,overT=0,offT=0,used=false,gateGo=false;
const keys={},NAMES=['Reyes','Okafor','Lindqvist','Tanaka','Moreau','Hale','Novak'],RIDES=['m450','k250','v250','k250','m450','v250','k250'],RNUM=['21','94','3','51','17','8','66'];
const fmt=t=>floor(t/60)+':'+(t%60).toFixed(2).padStart(5,'0');
function dropModel(k){if(k.lo)dropModel(k.lo);k.root.removeFromParent();k.rd.g.removeFromParent();for(const r of[k.root,k.rd.g])r.traverse(o=>{if(o.geometry&&!Object.values(wcache).includes(o.geometry))o.geometry.dispose();if(o.material&&o.material!==MAT){o.material.map?.dispose();o.material.dispose()}})}
function mine(){if(myModel)dropModel(myModel);const S=spec(opt.bike);LOD=LITE?.62:1;myModel=buildBike(painted(S,opt.paint),opt.num||'4',kitOf(S));LOD=1;thrift(myModel);scene.add(myModel.root);if(ac)setVoice(S,RIDES.slice(0,4).map(spec))}
/* engine internals sit inside the bodywork's shadow, so they need not draw one of their own */
const thrift=k=>{const n=o=>o.geometry.index?.count||o.geometry.attributes.position.count,l=k.body.children.filter(o=>o.isMesh).sort((a,b)=>n(b)-n(a));l.slice(1).forEach(o=>o.castShadow=false);k.inner=l[1];return k};
const worldKey=()=>opt.track+(TRACKS[opt.track].night?'':opt.sky),ready=()=>{if(!world||worldT!==worldKey()||used){buildWorld(opt.track);worldT=worldKey();used=false;mapPath=null}};let worldT=-1;
/* same class keeps the racing fair: rivals ride whatever suits the engine you chose */
const field=()=>{const c=spec(opt.bike);return RIDES.map((r,i)=>c.id=='m450'?'m450':i%2?'k250':'v250')};
let fieldKey='';
function setup(prac){const nt=net.on&&!prac;
 practice=prac;mode='race';paused=false;clock=0;laps=opt.laps;count=prac?0:3.4+Math.random()*1.8;overT=0;offT=0;gateGo=prac;MUD.value=0;ready();used=true;if(!nt){netModels.forEach(dropModel);netModels=[]}else count=9;
 if(!prac&&!nt&&fieldKey!=opt.bike){rivals.forEach(dropModel);const C=[0xc4151c,0x3f9a1e,0xd8581c,0xe0b41c,0xe4e4e0,0x2b2e36,0x6a2fa0];rivals=field().map((id,i)=>{const S={...spec(id),id:'r'+i,main:C[i],seat:0x17181b,tag:['RX','GP','LX','TK','MO','HZ','NV'][i],tag2:''+spec(id).cc,c1:i==3||i==4?'#17181b':'#ffffff',c2:i==5?'#ff5a1f':i==4?'#c4151c':'#17181b'};const mk=q=>{LOD=q;const k=buildBike(S,RNUM[i],KIT[(i+1)%KIT.length]);LOD=1;thrift(k);scene.add(k.root);return k},k=mk(LITE?.38:.66);k.lo=mk(LITE?.24:.3);return k});fieldKey=opt.bike}
 const S=spec(opt.bike);let ids=null;me=newBike(0,{name:esc(who())||'You',auto:opt.auto,assist:opt.assist,sp:geared(S,opt.su.g),su:{...opt.su},mu:tyreMu(opt.su.t)});bikes=[me];models=[myModel];if(nt){laps=net.laps;ids=netField()}else if(!prac)NAMES.forEach((n,i)=>bikes.push(newBike(i+1,{name:n,sp:spec(field()[i]),skill:(opt.riv==2?[1.02,1.01,1,.985,.97,.955,.94]:[1.02,.995,.97,.95,.925,.9,.875])[i]+rr(.03),line:((i%5)-2)*.72}))),models.push(...rivals);
 rivals.forEach(r=>{for(const q of[r,r.lo])q.root.visible=q.rd.g.visible=!prac&&!nt&&q===r;r.far=false});funStart(prac);const back=round(GATEBACK/T.ds),order=[3,4,2,5,1,6,0,7];bikes.forEach((b,i)=>{if(ids)i=max(0,ids.indexOf(b.rid||net.id));b.slot=i;place(b,T.start-back,prac?0:(order[i]-(LANES-1)/2)*laneGap());b.lap=-1;b.s=T.L-GATEBACK;if(T.gate&&!prac){placeGate(b,order[i]+4);b.s=((T.pi-T.start+T.M)%T.M)*T.ds}b.x0=b.x;b.z0=b.z;b.react=.05+Math.random()*.28});repStart(!prac);
 stand.visible=false;$('menu').hidden=$('done').hidden=$('paused').hidden=true;$('hud').hidden=false;cs.init=false;cam.clearViewOffset();gate.a=prac?1:0;poseGate();document.activeElement?.blur();for(const k in keys)keys[k]=0;$('pop').className='';if(ac){room(T.night);if(!voice)setVoice(S,RIDES.slice(0,4).map(spec))}pop(prac?ghost.on?'Beat your ghost':'Open practice':seas.on?'Round '+(season().w.length+1):'Watch the gate',prac?1400:2200,seas.on?TRACKS[opt.track].name:'');$('rs').hidden=nt;$('mn').textContent=nt?'Leave the race':'Paddock';warm();if(nt)count=max(.01,(net.h.g-netNow())/1000)}
/* prepare every shader and texture behind the loading screen, not during the first corner */
function warm(){for(const k of models)poseBike(k,bikes[models.indexOf(k)],.016,false);camera(.016);sunAt(me.x,me.y,me.z);const v=[];scene.traverse(o=>{if(o.isMesh&&o.frustumCulled){v.push(o);o.frustumCulled=false}});draw(false);for(const o of v)o.frustumCulled=true;draw(false);cs.init=false;clk.debt=0;Q.r.length=0}
const TIPS={'Landed sideways':'Let go of A and D before you touch down','Landed on the front wheel':'Hold ↓ in the air to lift the front','Landed too far back':'Tap ↑ in the air to drop the front','Looped out':'Ease off the gas or lean forward with ↑','Over the bars':'Lean back with ↓ and brake less','Front wheel tucked':'Finish braking before you lean in','Hit a tree':''};
function pop(s,t=1400,tip=''){$('pop').textContent=s;if(tip){const e=document.createElement('small');e.textContent=document.body.classList.contains('touch')?tip.replace('A and D','the steering').replace('Hold ↓','Pull the stick down').replace('Tap ↑','Push the stick up').replace('↑','the stick').replace('↓','the stick'):tip;$('pop').append(e)}$('pop').className='on';clearTimeout(pop.t);pop.t=setTimeout(()=>$('pop').className='',t)}
const poseGate=()=>gate?.bars.forEach(b=>b.rotation.z=(gate.a>=1?1.53:gate.a**2*1.53));
const rank=()=>[...bikes].sort((a,b)=>(a.fin||1e9)-(b.fin||1e9)||prog(b)-prog(a));
/* back on at the last flat stretch, so the jump ahead can be cleared, but never back across the lap line */
function reset(b){let i=b.ti;for(let k=0;k<30/T.ds;k++){const j=(i-1+T.M)%T.M;if(((i-T.start)%T.M+T.M)%T.M<4)break;let c=0;for(let q=0;q<10/T.ds;q+=4)c=max(c,T.jy[(i+q)%T.M]);if(c<.12)break;i=j}place(b,i,clamp(b.lat*.4,-2,2),8);b.vf=8;b.ghost=2}
function readInput(){const i=me.in;let g=keys.g?1:0,b=keys.b?1:0,rb=keys.x?1:0,s=(keys.r?1:0)-(keys.l?1:0),l=(keys.f?1:0)-(keys.k?1:0),c=keys.c?1:0;if(stick.id!=null){s=s||stick.s;l=l||stick.l}
 try{const p=[...(navigator.getGamepads?.()||[])].find(Boolean);if(p){const dz=v=>abs(v)<.12?0:(v-sign(v)*.12)/.88,B=n=>p.buttons[n]?.value||0;g=max(g,B(7));b=max(b,B(6));rb=max(rb,B(5));if(!s)s=dz(p.axes[0]||0);if(!l)l=-dz(p.axes[3]||0);c=max(c,B(4)>.5?1:0);const e=(n,f)=>{const d=B(n)>.5;if(d&&!readInput[n])f();readInput[n]=d};e(0,()=>shiftBy(me,1));e(2,()=>shiftBy(me,-1));e(3,nextCam);e(1,()=>!me.crash&&count<=0&&reset(me));e(9,()=>pause($('paused').hidden))}}catch{}
 i.g+=(g-i.g)*(g>i.g?.35:.7);if(i.g<.01)i.g=0;i.b=b;i.rb=rb;i.s=s;i.l=l;i.c=c}
/* how much quicker hard rivals go, per track: the most each layout takes without them running wide */
const HARD={cedar:1.07,dune:1.1,dome:1.04,palm:1.03,frost:1.04,iron:1.12};
function tick(dt){
 if(count>0){if(net.on)count=max(0,(net.h.g-netNow())/1000);else count-=dt;for(const b of bikes){if(b.net)continue;if(b!==me)b.in.g=.35+.3*sin(time*3+b.id*2);b.x=b.x0;b.z=b.z0;b.vx=b.vz=0;const g=b.in.g;b.clutch=1;b.in.c=1;b.in.g=g*.75;stepBike(b,dt);b.in.g=g;b.x=b.x0;b.z=b.z0;b.vx=b.vz=0;b.om=0;b.gear=0}if(count<=0){gateGo=true;clang();if(net.on)clock=max(0,(netNow()-net.h.g)/1000);for(const b of bikes){b.clutch=0;b.in.c=0;b.kick=0}}else return}
 if(gate.a<1){gate.a=min(1,gate.a+dt*4.2);poseGate()}clock+=dt;if(!practice&&!net.on)traffic(bikes,me,dt);
 for(const b of bikes){if(b.net){netBike(b,dt);continue}
  if(b!==me){if(clock>b.react||practice)aiDrive(b,(b.skill+clamp((prog(me)-prog(b))/500,-.05,.05))*[.9,1,HARD[T.id]][opt.riv]*(me.sp.secret?.975:1))}else if(mode=='over')aiDrive(b,.6);
  stepBike(b,dt);const ev=track(b);if(b.crash<=0&&b.body)reset(b);
  if(ev&&b.lap>0){const t=clock-b.lapT;b.last=t;if(!b.best||t<b.best)b.best=t;b.lapT=clock;if(b===me&&mode=='race'){const k=T.id+'.'+opt.bike,rec=!best[k]||t<best[k];if(rec){best[k]=t;store.set('best',best)}ghostLap(t);const top=postLap(T.id,t);pop((top?'Track record ':rec?'Best lap ':'Lap ')+fmt(t),top?2600:undefined)}if(!practice&&b.lap>=laps&&!b.fin){b.fin=clock;if(b===me){mode='over';overT=2.8;pop('Finish',2200);if(rank().indexOf(me)<3)confetti(170)}}}else if(ev)b.lapT=clock;
  if(b!==me){b.stuck=abs(b.vf)<1.2&&!b.crash&&clock>2?(b.stuck||0)+dt:0;if(b.stuck>2||b.off>T.w+9){reset(b);b.stuck=0}}}
 for(let i=0;i<bikes.length;i++)for(let j=i+1;j<bikes.length;j++){const a=bikes[i],b=bikes[j];if(a.net||b.net)continue;const dx=b.x-a.x,dz=b.z-a.z,d=hypot(dx,dz);a.ghost=max(0,(a.ghost||0)-dt/(bikes.length-1));if(d<.9&&d>.01&&abs(a.y-b.y)<.9&&!a.crash&&!b.crash&&!(a.ghost>0)&&!(b.ghost>0)){const f=(.9-d)*(a===me?14:22)*dt/d;a.vx-=dx*f;a.vz-=dz*f;b.vx+=dx*f;b.vz+=dz*f}}
 if(!me.crash)for(const t of trees)if(abs(t.x-me.x)<.6&&abs(t.z-me.z)<.6&&hypot(t.x-me.x,t.z-me.z)<.5){const nx=(me.x-t.x),nz=(me.z-t.z),n=hypot(nx,nz)||1,h=(me.vx*nx+me.vz*nz)/n;if(h<0){me.vx-=nx/n*h*1.35;me.vz-=nz/n*h*1.35;if(h<-5)wipe(me,'Hit a tree')}break}
 offT=me.off>T.w+7&&!me.crash?offT+dt:0;if(offT>2.5||abs(me.x)>-X0-1.5||abs(me.z)>-Z0-1.5){reset(me);offT=0;pop('Back to the track')}
 funTick(dt);repTick(dt);if(me.justCrashed){me.justCrashed=false;if(mode=='race')pop(me.why,2400,TIPS[me.why]);hit(.45);cs.shake=.3;MUD.value=min(1,MUD.value+.18)}
 if(me.landed){const l=me.landed;me.landed=null;if(!me.crash){hit(min(.38,l.t*.2));if(!rm)cs.dv=(cs.dv||0)-clamp((l.vi-2)*.13,0,1.25);sty.l=l;burst(me,min(22,l.vi*2))}}
 for(const b of bikes)if(b!==me){b.justCrashed=false;if(b.landed){burst(b,4);b.landed=null}}
}
function results(){const o=rank(),p=o.indexOf(me);$('dh').textContent=['You win','Second place','Third place','Fourth','Fifth','Sixth','Seventh','Eighth'][p];$('dl').innerHTML=o.map((b,i)=>`<li class="r ${b===me?'me':''}"><span>${i+1}. ${b.name}</span><span>${b.fin?fmt(b.fin):b.gone?'left':'on lap '+clamp(b.lap+1,1,laps)}${seas.on?` <b>+${CUPPTS[i]}</b>`:''}</span></li>`).join('');return o}
function finish(){const o=results();rep.rec=false;if(seas.on)award(o);$('again').textContent=net.on?'Race room':seas.on?'Standings':'Race again';$('mn2').hidden=seas.on;$('dn').textContent='Your best lap '+fmt(me.best)+'. Your record here on this bike '+fmt(best[T.id+'.'+opt.bike]||me.best)+'.'+boardLine(T.id)+funLine();$('hud').hidden=$('visor').hidden=true;$('done').hidden=false;$('again').focus({preventScroll:true})}

/* ---------- Cameras ---------- */
const cs={init:false,yaw:0,p:V(0,0,0),t:V(0,0,0),shake:0,fov:62,q:new THREE.Quaternion()},CAMS=['Chase','Helmet','Trackside'],rm=matchMedia('(prefers-reduced-motion:reduce)').matches;
function nextCam(){camMode=(camMode+1)%3;store.set('cam',camMode);cs.init=false;pop(CAMS[camMode]+' camera',800)}
function camera(dt){
 const b=me,v=hypot(b.vx,b.vz),cx=b.crash?b.body.x:b.x,cy=b.crash?b.body.y:b.y,cz=b.crash?b.body.z:b.z;let fov=56+clamp(v*.75,0,20);cs.shake=max(0,cs.shake-dt*.6);const sh=rm?0:cs.shake,h2=min(dt,.034);cs.air=(cs.air||0)+((b.gr||b.gf?0:1)-(cs.air||0))*min(1,5*dt);cs.dv=(cs.dv||0)+(-(cs.d||0)*190-(cs.dv||0)*17)*h2;cs.d=clamp((cs.d||0)+cs.dv*h2,-.2,.1);const mm=b.crash&&camMode==1?0:camMode;$('visor').hidden=mm!=1||!$('done').hidden;
 if(mm==1){const k=myModel,h=k.head.clone().add(V(-.17,.12,0));k.tilt.updateWorldMatrix(true,false);h.applyMatrix4(k.tilt.matrixWorld);cam.position.copy(h);cs.hp=lerp(cs.hp??b.th,b.th,min(1,7*dt));const bob=rm||!(b.gr||b.gf)?0:min(v,15)*.00022;cam.rotation.set(cs.hp*.8-.4+rr(sh*.12)+rr(bob),b.psi-PI/2-b.steer*.18,-b.phi*.55,'YXZ');fov=84;cs.init=false}
 else if(mm==2){const far=cs.ts==null||hypot(cs.p.x-cx,cs.p.z-cz)>36;if(far||!cs.init){const pg=round(5/T.ds),j=(floor((b.ti+round(20/T.ds))/pg)*pg+(pg>>1))%T.M,s=T.kk[j]>0?-1:1;cs.ts=j;cs.p.set(T.cx[j]-T.dz[j]*s*(T.w+2.8),0,T.cz[j]+T.dx[j]*s*(T.w+2.8));cs.p.y=max(hAt(cs.p.x,cs.p.z)+2.1,hAt(T.cx[j],T.cz[j])+1.7);cs.t.set(cx,cy,cz);cs.init=true}cs.t.lerp(_x.set(cx,cy,cz),min(1,13*dt));cam.position.copy(cs.p);cam.lookAt(cs.t);fov=clamp(54-hypot(cs.p.x-cx,cs.p.z-cz)*1.1,17,54)}
 else{const hd=v>3?atan2(-b.vz,b.vx):b.psi,ty=b.psi+wrap(hd-b.psi)*lerp(.5,1,cs.air);if(!cs.init){cs.yaw=ty;cs.y=cy;cs.yv=0;cs.vy=b.vy;cs.lf=0;cs.init=true}{const w=b.crash?2.4:8.5;cs.yv+=(wrap(ty-cs.yaw)*w*w-2*w*cs.yv)*h2;cs.yaw+=cs.yv*h2;const q=19;cs.vy+=((cy-cs.y)*q*q-2*q*cs.vy)*h2;cs.y=clamp(cs.y+cs.vy*h2,cy-.95,cy+.95)}const up=clamp((1-innerWidth/innerHeight)/.4,0,1),D=3.6+.7*up,x=cx-cos(cs.yaw)*D,z=cz+sin(cs.yaw)*D;const base_=cs.y+1+.5*up,gx=cos(cs.yaw),gz=-sin(cs.yaw),need=max(hAt(x,z),hAt(x+gx*.9,z+gz*.9)-.12,hAt(x-gx*.7,z-gz*.7)-.12)+.62+.3*up-base_;cs.lf=lerp(cs.lf||0,max(0,need),min(1,(need>cs.lf?16:4)*dt));const jx=sin(time*61)*sh*.5,jy=sin(time*73+1)*sh*.5;cam.position.set(x+jx,max(base_+cs.lf+cs.d,hAt(x,z)+.34)+jy,z+jx);cam.lookAt(cx+gx*2.6,cs.y+.38+cs.d*.45,cz+gz*2.6);cam.rotateZ(-b.phi*.08)}
 cs.fov=mm==1?fov:lerp(cs.fov,fov,min(1,5*dt));{const a=innerWidth/innerHeight;cam.fov=a<1.2?min(96,2*Math.atan(Math.tan(cs.fov*PI/360)*min(1.5,1.2/a))*180/PI):cs.fov}cam.updateProjectionMatrix();pm.uniforms.h.value=innerHeight*ratio/(2*Math.tan(cam.fov*PI/360))}

/* ---------- Paddock: your bike on a stand at the side of the real track ---------- */
let stand=new THREE.Group(),spot=null;scene.add(stand);
const show=newBike(9,{sp:BIKES[0]});
function buildStand(){const p=new Part();fin(0x2a2c31,.5,.4);p.loft([[-.16,0,.012,.12,0],[.2,0,.012,.12,0]],0x2a2c31,{axis:'x',pow:.3});for(const x of[-.14,.18])for(const z of[-1,1])p.cyl(V(x,0,z*.1),V(x*1.5,-.4,z*.21),.013,.013,0x2a2c31,8);for(const z of[-1,1])p.cyl(V(-.24,-.38,z*.205),V(.29,-.38,z*.205),.013,.013,0x2a2c31,8);stand.add(p.mesh(mat()))}
function park(){let bi=T.start,bd=-1;for(let k=round(18/T.ds);k<80/T.ds;k+=4){const i=((T.start+k)%T.M+T.M)%T.M;for(const s of[-1,1]){const x=T.cx[i]-T.dz[i]*s*(T.w+.2),z=T.cz[i]+T.dx[i]*s*(T.w+.2),f=9-abs(hAt(x+1,z)-hAt(x-1,z))*9-abs(hAt(x,z+1)-hAt(x,z-1))*9-abs(k)*.004-folk.reduce((a,p)=>a+max(0,1-hypot(p.x-x,p.z-z)/15)*2,0)-trees.reduce((a,p)=>a+(hypot(p.x-x,p.z-z)<5?5:0),0);if(f>bd){bd=f;bi=[i,s,x,z]}}}spot=bi;const[i,s,x,z]=bi,y=hAt(x,z);Object.assign(show,{x,z,y:y+.4+.485,psi:atan2(-T.dz[i],T.dx[i])+.25,gr:1,gf:1,cr:0,cf:0,vf:0,th:0,phi:0,crash:0,steer:.35,in:{g:0,b:0}});stand.position.set(x,y+.402,z);stand.rotation.y=show.psi}
function home(){mode='menu';paused=false;me=null;$('hud').hidden=$('paused').hidden=$('done').hidden=$('visor').hidden=true;$('menu').hidden=false;rivals.forEach(r=>{for(const q of[r,r.lo]){q.root.visible=q.rd.g.visible=false;if(q.rd.g.parent!==q.tilt)q.tilt.add(q.rd.g)}});funStop();if(!stand.children.length)buildStand();MUD.value=0;ready();if(!myModel)mine();myModel.st=0;park();stand.visible=true;if(gate){gate.a=0;poseGate()}menu()}
/* upright: the bike sits in the gap between the bike list and the track list, whatever the screen height */
function menuFrame(dt){const a=innerWidth/innerHeight,nar=a<.95,H=innerHeight,g0=nar?garageOn?H*.04:$('pick').getBoundingClientRect().bottom:0,g1=nar?garageOn?$('gb').getBoundingClientRect().top:$('tracks').getBoundingClientRect().top:H,ang=show.psi-PI/2+PI+(rm?.55:.62+sin(time*.16)*.55),D=nar?max(2.7/a,H*(garageOn?1.95:1.42)/max(150,g1-g0)):3.15,x=show.x+cos(ang)*D*-1,z=show.z+sin(ang)*D;poseBike(myModel,show,dt,false);myModel.rd.g.visible=garageOn;const y=max(show.y+.32,hAt(x,z)+.5);cam.position.set(x,y,z);cam.fov=38;cam.lookAt(show.x,show.y+(garageOn?nar?.3:.16:-.12),show.z);cam.setViewOffset(innerWidth,innerHeight,nar?0:-innerWidth*.12,nar?H/2-(g0+g1)/2:H*.08,innerWidth,innerHeight);cam.updateProjectionMatrix();sunAt(show.x,show.y,show.z)}

/* ---------- HUD ---------- */
let mapPath=null;const mc=$('map'),mg=mc.getContext('2d'),dc=$('dash'),dg=dc.getContext('2d'),HF='"Saira Condensed","Arial Narrow",sans-serif';
const fit=(c,g)=>{const r=min(devicePixelRatio||1,2),w=c.clientWidth,h=c.clientHeight;if(c.width!=round(w*r)||c.height!=round(h*r)){c.width=round(w*r);c.height=round(h*r);mapPath=null}g.setTransform(r,0,0,r,0,0);g.clearRect(0,0,w,h);return[w,h]};
const put=(i,h)=>{const e=$(i);if(e._h!==h){e._h=h;e.innerHTML=h}};let hudN=0;
function hud(){let w,h;if(hudN^=1){const lp=clamp(me.lap+1,1,practice?999:laps);put('pos',practice?'':rank().indexOf(me)+1+'<small>/'+bikes.length+'</small>');put('lap',(practice?'Lap '+lp:'Lap '+lp+' of '+laps)+` <b>${fmt(mode=='over'?me.last:me.lap<0?0:max(0,clock-me.lapT))}</b>`+(me.best?`<br>Best <b>${fmt(me.best)}</b>`:'')+(sty.n?`<br>Style <b>${sty.n}</b>`:''));{const o=rank(),i=o.indexOf(me),g=(b,s)=>b&&!practice&&!b.fin&&clock>4?`${b.name} <b>${s}${(abs(prog(b)-prog(me))/max(5,hypot(me.vx,me.vz))).toFixed(1)}</b>`:'';put('lean',practice?ghostGap():[g(o[i-1],'+'),g(o[i+1],'-')].filter(Boolean).join('<br>'))}
 [w,h]=fit(mc,mg);const k=min((w-16)/(-X0*2),(h-16)/(-Z0*2)),X=x=>w/2+x*k,Y=z=>h/2+z*k;if(!mapPath){mapPath=new Path2D();for(let i=0;i<T.M;i+=6)mapPath.lineTo(X(T.cx[i]),Y(T.cz[i]));mapPath.closePath()}mg.lineJoin='round';mg.strokeStyle='#0009';mg.lineWidth=6;mg.stroke(mapPath);mg.strokeStyle='#fff';mg.lineWidth=2.5;mg.stroke(mapPath);for(const b of[...bikes].reverse()){if(b.gone)continue;mg.fillStyle=b===me?'#ff5a1f':b.hex||rivals[b.id-1].hex;mg.strokeStyle='#17130f';mg.lineWidth=1.5;mg.beginPath();mg.arc(X(b.x),Y(b.z),b===me?6:4,0,TAU);mg.fill();mg.stroke()}
 return}
 [w,h]=fit(dc,dg);const S=me.sp,top=S.limit*1.08,tall=h>w,R=tall?w*.46:h*.44,cx=tall?w/2:w-h*.56,cy=tall?R+3:h*.55,a0=PI*.78,sp=PI*1.44,A=r=>a0+sp*r/top;dg.strokeStyle='#17130fcc';dg.lineWidth=R*.28;dg.beginPath();dg.arc(cx,cy,R*.84,a0,a0+sp);dg.stroke();dg.strokeStyle=S.ev?'#0000':'#e02818';dg.lineWidth=R*.08;dg.beginPath();dg.arc(cx,cy,R*.97,A(S.rated),A(top));dg.stroke();dg.strokeStyle=S.ev?me.in.g?'#19c3d6':'#fff':me.rpm>S.rated*.72&&me.rpm<S.rated*1.01?'#ff5a1f':'#fff';dg.lineWidth=R*.18;dg.beginPath();dg.arc(cx,cy,R*.84,a0,A(clamp(me.rpm,.2,top)));dg.stroke();
 dg.fillStyle='#fff';dg.textAlign='center';dg.textBaseline='middle';dg.font=`800 ${R*.95}px ${HF}`;const kmh=round(abs(me.vf||0)*3.6);dg.fillText(S.ev?kmh:me.gear+1,cx,cy-R*.02);dg.font=`600 ${R*(S.ev?.28:.24)}px ${HF}`;dg.fillText(S.ev?'km/h':me.rpm.toFixed(1)+'k',cx,cy+R*.62);if(S.ev);else if(tall){dg.font=`800 ${R*.68}px ${HF}`;dg.fillText(kmh,cx,cy+R*1.2);dg.font=`600 ${R*.28}px ${HF}`;dg.fillText('km/h',cx,cy+R*1.64)}else{dg.textAlign='right';dg.font=`800 ${R*.66}px ${HF}`;dg.fillText(kmh,cx-R*1.12,cy+R*.45);dg.font=`600 ${R*.26}px ${HF}`;dg.fillText('km/h',cx-R*1.12,cy+R*.85)}}

/* ---------- Input and menus ---------- */
const MAP={KeyW:'g',KeyS:'b',KeyX:'x',KeyA:'l',KeyD:'r',ArrowLeft:'l',ArrowRight:'r',ArrowUp:'f',ArrowDown:'k',Space:'c'};
const pause=v=>{if(mode!='race')return;paused=v&&!net.on;$('paused').hidden=!v;for(const k in keys)keys[k]=0;stickOff();if(!v&&ac)ac.resume();if(v)$('res').focus({preventScroll:true});else document.activeElement?.blur()};
addEventListener('keydown',e=>{if(mode=='menu'||e.metaKey||e.ctrlKey)return;const c=e.code;if((c=='KeyP'||c=='Escape')&&!e.repeat){pause($('paused').hidden);return}if(!$('paused').hidden||mode!='race')return;if(MAP[c]){keys[MAP[c]]=1;e.preventDefault()}if(e.repeat)return;if(c=='KeyE')shiftBy(me,1);if(c=='KeyQ')shiftBy(me,-1);if(c=='KeyC')nextCam();if(c=='KeyR'&&count<=0&&!me.crash)reset(me)});
addEventListener('keyup',e=>{if(MAP[e.code])keys[MAP[e.code]]=0});addEventListener('blur',()=>LITE||net.on?0:pause(true));document.addEventListener('visibilitychange',()=>document.hidden?net.on?0:pause(true):mode=='race'&&stayAwake());
/* phones and tablets: buttons under both thumbs */
const touchOn=()=>{if(document.body.classList.contains('touch'))return;document.body.classList.add('touch');$('touch').hidden=false};
if(LITE)touchOn();addEventListener('touchstart',touchOn,{once:true,passive:true});
/* left thumb: a stick that appears where you touch. across steers, down leans back, up leans forward */
const stick={id:null,s:0,l:0,x:0,y:0},SR=52,zone=$('zone'),base=$('stick'),knob=base.firstElementChild;
const stickOff=()=>{stick.id=null;stick.s=stick.l=0;base.style.transform=knob.style.transform='';base.classList.remove('dn')};
zone.addEventListener('pointerdown',e=>{e.preventDefault();if(stick.id!=null||mode!='race'||paused)return;stick.id=e.pointerId;try{zone.setPointerCapture(e.pointerId)}catch{}const r=base.getBoundingClientRect();stick.x=max(SR+8,e.clientX);stick.y=min(innerHeight-SR-8,e.clientY);base.style.transform=`translate(${stick.x-r.left-r.width/2}px,${stick.y-r.top-r.height/2}px)`;base.classList.add('dn');stickMove(e)});
function stickMove(e){if(e.pointerId!==stick.id)return;let x=(e.clientX-stick.x)/SR,y=(e.clientY-stick.y)/SR;const d=max(1,hypot(x,y));knob.style.transform=`translate(${x/d*SR}px,${y/d*SR}px)`;x=clamp(x,-1,1);y=clamp(y,-1,1);stick.s=abs(x)<.05?0:sign(x)*((abs(x)-.05)/.95)**.8;stick.l=abs(y)<.42||abs(x)>abs(y)*1.5?0:-sign(y)*(abs(y)-.42)/.58}
zone.addEventListener('pointermove',stickMove);for(const n of['pointerup','pointercancel','lostpointercapture'])zone.addEventListener(n,e=>{if(e.pointerId===stick.id)stickOff()});
/* right thumb: slide between gas and brake without lifting */
for(const e of document.querySelectorAll('#touch button')){const k=e.dataset.k,hold=k.length==1,off=()=>{e.classList.remove('dn');if(hold)keys[k]=0},on=v=>{if(mode!='race'||!$('paused').hidden&&k!='pause')return;e.classList.add('dn');if(hold)keys[k]=1;else if(v.type=='pointerdown'){if(k=='pause')pause($('paused').hidden);else if(k=='cam')nextCam();else if(k=='up')shiftBy(me,1);else if(k=='down')shiftBy(me,-1);else if(count<=0&&!me.crash)reset(me)}};
 e.addEventListener('pointerdown',v=>{v.preventDefault();try{e.releasePointerCapture(v.pointerId)}catch{}on(v)});if(hold)e.addEventListener('pointerenter',v=>{if(v.pointerType!='mouse'||v.buttons)on(v)});for(const n of['pointerup','pointercancel','pointerleave'])e.addEventListener(n,off)}
for(const n of['contextmenu','gesturestart','dblclick'])$('touch').addEventListener(n,v=>v.preventDefault());addEventListener('gesturestart',v=>v.preventDefault());
/* keep the screen on while riding */
let awake=null;const stayAwake=async()=>{try{awake=await navigator.wakeLock?.request('screen')}catch{}};
const busy=(msg,f)=>{$('load').textContent=msg;$('load').hidden=false;setTimeout(()=>{f();$('load').hidden=true},50)};
function menu(){const S=spec(opt.bike),BL=BIKES.filter(b=>!b.secret||opt.jz);$('pick').classList.toggle('five',BL.length>4);
 $('pick').innerHTML=BL.map((b,i)=>`<button id="b${i}" aria-pressed="${b.id==opt.bike}" style="--c:#${b.main.toString(16).padStart(6,'0')}"><i></i><span><b>${(b.make+' '+b.name).trim()}</b><span>${b.info}</span></span></button>`).join('')+`<div id="bars">${[['Power',S.pow/255],['Low-end',S.ev?1:torque(S.curve,S.rated*.45)/1.1],['Top speed',S.top.at(-1)/33],['Forgiving',S.ev?.8:S.id=='v250'?.9:S.id=='m450'?.5:.42]].map(([n,v])=>`<span>${n}</span><i><i style="width:${round(v*100)}%"></i></i>`).join('')}</div>`;
 BL.forEach((b,i)=>$('b'+i).onclick=()=>{opt.bike=b.id;store.set('bike',b.id);mine();menu();$('b'+i).focus();if(ac)rev()});
 $('tracks').innerHTML=TRACKS.map((t,i)=>{const xs=t.pts.map(p=>p[0]),zs=t.pts.map(p=>p[1]),x0=min(...xs),z0=min(...zs),k=min(66/(max(...xs)-x0),46/(max(...zs)-z0)),n=t.pts.length,P=t.pts.map(p=>[2+(p[0]-x0)*k,2+(p[1]-z0)*k]),m=(a,b)=>((a[0]+b[0])/2).toFixed(1)+' '+((a[1]+b[1])/2).toFixed(1),r=best[t.id+'.'+opt.bike];return`<button id="t${i}" aria-pressed="${i==opt.track}"><svg viewBox="0 0 70 50" aria-hidden="true"><path d="M${m(P[n-1],P[0])}${P.map((p,j)=>`Q${p[0].toFixed(1)} ${p[1].toFixed(1)} ${m(p,P[(j+1)%n])}`).join('')}Z"/></svg><span><b>${t.name}</b><span>${r?'Your best '+fmt(r):t.note}</span></span></button>`}).join('');
 TRACKS.forEach((_,i)=>$('t'+i).onclick=()=>{if(i==opt.track)return;opt.track=i;store.set('venue',TRACKS[i].id);busy('Grooming the track',()=>{home();$('t'+i).focus()})});
 $('tracks').querySelector('[aria-pressed=true]')?.scrollIntoView({block:'nearest',inline:'center'});$('lps').textContent=opt.laps+(opt.laps>1?' laps':' lap');$('asb').textContent=opt.assist?'Assists on':'Assists off';$('gbx').textContent=opt.auto?'Auto gears':'Manual gears';$('snd').textContent=opt.mute?'Sound off':'Sound on';{const n=TRACKS[opt.track].night;$('sky').textContent=skyName(TRACKS[opt.track],opt.sky);$('sky').disabled=n}$('riv').textContent=['Easy','Normal','Pro'][opt.riv]+' rivals';$('nam').innerHTML='<span>Rider: </span>'+(esc(who())||'Add name')}
$('num').oninput=e=>{const v=e.target.value.replace(/\D/g,'').slice(0,3);e.target.value=v;opt.num=v;store.set('num',v||'4');mine()};
$('lps').onclick=()=>{opt.laps={1:2,2:3,3:5,5:8,8:1}[opt.laps]||3;store.set('laps',opt.laps);menu()};
$('sky').onclick=()=>{opt.sky=MOODS[(MOODS.indexOf(opt.sky)+1)%3];store.set('sky',opt.sky);busy({day:'Waiting for the sun',sunset:'Waiting for the evening',rain:'Here comes the rain'}[opt.sky],()=>{home();$('sky').focus({preventScroll:true})})};
$('riv').onclick=()=>{opt.riv=(opt.riv+1)%3;store.set('riv',opt.riv);menu()};
$('asb').onclick=()=>{opt.assist=!opt.assist;store.set('assist',opt.assist);menu()};$('gbx').onclick=()=>{opt.auto=!opt.auto;store.set('auto',opt.auto);menu()};
$('snd').onclick=()=>{opt.mute=!opt.mute;store.set('mute',opt.mute);menu();if(!opt.mute&&audioInit()){if(!voice)setVoice(spec(opt.bike),RIDES.slice(0,4).map(spec));rev()}};
/* a couple of blips in the paddock when you choose a bike */
let revT=0;const demo={rpm:1.8,in:{g:0},gr:0,vx:0,vz:0,slip:0,shift:0,cut:0,crash:0,clutch:1};function rev(){if(!amb.dome&&amb.conv&&!amb.conv.buffer)room(false);demo.sp=spec(opt.bike);demo.rpm=demo.sp.idle;revT=2.6}
const go=(p,keep)=>{if(!keep)seas.on=net.on=false;const a=audioInit();if(LITE&&min(innerWidth,innerHeight)<600)try{screen.orientation?.lock?.('portrait')?.catch(()=>{})}catch{}stayAwake();loadBoard(TRACKS[opt.track].id).catch(()=>{});$('touch').classList.toggle('man',!opt.auto&&!spec(opt.bike).ev);busy('Lining up',()=>{if(a&&!voice)setVoice(spec(opt.bike),RIDES.slice(0,4).map(spec));setup(p)})};
$('race').onclick=()=>go(false);$('prac').onclick=()=>go(true);$('rs').onclick=()=>go(practice,seas.on);$('again').onclick=()=>net.on?lobby():seas.on?showCup():go(practice);$('mn').onclick=$('mn2').onclick=()=>{if(net.on)netLeave();seas.on=false;busy('Back to the paddock',home)};$('res').onclick=()=>pause(false);

/* Physics runs in fixed steps of 1/240 s. What is drawn is blended between the last two steps, and browser
   timestamps are evened out first, so motion stays even on every screen and refresh rate. */
let last=0,acc=0;const DT=1/240,clk={est:1/60,debt:0,disp:1/30,half:false};
function even(raw){if(raw<=0||raw>.1){clk.debt=0;return clamp(raw,0,.05)}clk.est+=(clamp(raw,clk.est*.6,clk.est*1.6)-clk.est)*.06;clk.debt+=raw;const o=clk.debt-clk.est,d=abs(o)>.7*clk.est?max(0,clk.debt):clk.est+o*.12;clk.debt-=d;return min(.05,d)}
const VF=['x','y','z','psi','th','phi','steer','cr','cf','sr','sf'],BF=['x','y','z','a'];
function snap(){for(const b of bikes){const p=b.pv??={};for(const f of VF)p[f]=b[f];if(b.body){const q=b.pb??={};for(const f of BF)q[f]=b.body[f];p.b=1}else p.b=0}}
function blend(a){for(const b of bikes){const p=b.pv,n=b.nw??={};b.bl=!!p&&hypot(b.x-p.x,b.z-p.z)<1&&abs(b.psi-p.psi)<1;if(!b.bl)continue;for(const f of VF){n[f]=b[f];b[f]=p[f]+(n[f]-p[f])*a}b.bb=b.body&&p.b;if(b.bb){const m=b.nb??={};for(const f of BF){m[f]=b.body[f];b.body[f]=b.pb[f]+(m[f]-b.pb[f])*a}}}}
function unblend(){for(const b of bikes)if(b.bl){for(const f of VF)b[f]=b.nw[f];if(b.bb&&b.body)for(const f of BF)b.body[f]=b.nb[f]}}
const KS=['air','cr','cf','st','abs','av','ln','sit','lg0','lg1'];
function drawRival(k,b,dt){if(b.gone){for(const q of[k,k.lo])q.root.visible=q.rd.g.visible=false;return}const q=hypot(b.x-cam.position.x,b.y-cam.position.y,b.z-cam.position.z),f=q*cam.fov/62>(k.far?12:15);if(f!==!!k.far){const o=k.far?k.lo:k,n=k.far?k:k.lo;for(const s of KS)n[s]=o[s];k.far=f}const a=f?k.lo:k,z=f?k:k.lo;z.root.visible=z.rd.g.visible=false;poseBike(a,b,dt,false);a.root.visible=q>(camMode?1.5:2.7);if(a.inner)a.inner.visible=q<40*62/cam.fov}
function frame(t){
 const raw=(t-last)/1000||0;if(clk.half&&raw<clk.disp*1.5){requestAnimationFrame(frame);return}
 const dt=even(raw);last=t;CT.value=time;if(skyMat)skyMat.uniforms.t.value=time;
 if(mode=='menu'){time+=dt;menuFrame(dt);if(revT>0){revT-=dt;const S=demo.sp,u=2.6-revT;demo.in.g=u>.5&&u<.75||u>1.1&&u<1.5?1:0;demo.rpm+=((demo.in.g?S.limit:S.idle)-demo.rpm)*min(1,(demo.in.g?7:3.6)*dt)}soundFrame(demo,[],cam,revT>0&&!opt.mute,false,dt)}
 else if(mode=='replay'){repFrame(dt);soundFrame(me,bikes,cam,rep.play&&!opt.mute,camMode==1,dt)}
 else{if(net.on&&count<=0){const e=(netNow()-net.h.g)/1000;if(abs(e-clock)>.25&&e>0)clock=e;netSend()}
  if(!paused){time+=dt;if(mode=='race')readInput();acc+=dt;while(acc>=DT){if(acc<2*DT)snap();tick(DT);acc-=DT}
   blend(acc/DT);
   for(const b of bikes)roost(b,dt);particles(dt);flushT+=dt;if(flushT>.12){flushT=0;flushRuts()}MUD.value=min(.8,MUD.value+dt*.0035*(T.wet+.3)*(T.rain?2:1)*(hypot(me.vx,me.vz)>4?1:0));
   poseBike(models[0],me,dt,camMode==1&&!me.crash);camera(dt);if(!practice)for(let i=1;i<bikes.length;i++)drawRival(models[i],bikes[i],dt);funFrame(dt);sunAt(me.x+cos(cs.yaw)*7,me.y,me.z-sin(cs.yaw)*7);unblend();if(overT>0&&(overT-=dt)<=0)finish();
   adapt(raw)}
  soundFrame(me,bikes,cam,!paused&&!opt.mute&&mode!='menu',camMode==1,dt);hud()}
 if(rain)rainFrame();draw(mode!='menu'&&!paused&&mode!='replay'&&!rm&&!cut0());requestAnimationFrame(frame)}
/* no smear across a camera cut */
const lastCam=V(0,0,0);function cut0(){const d=lastCam.distanceTo(cam.position);lastCam.copy(cam.position);return d>2.5}
let flushT=0;
/* Watch for missed frames, not just the average. A fast display that can't be filled gets a steady half rate;
   after that sharpness comes down a step at a time, and goes back up if it was not the cause. */
const Q={r:[],try:null,done:false};
function adapt(raw){if(raw>.25)return;Q.r.push(raw);if(Q.r.length<72)return;const a=Q.r.splice(0).sort((x,y)=>x-y);clk.disp=min(clk.disp,max(1/250,a[12]));if(Q.done)return;const goal=min(clk.disp,1/60)*(clk.half?2:1),late=a.filter(x=>x>goal*1.4).length/a.length,av=a.reduce((x,y)=>x+y)/a.length;
 if(clk.disp<.0125&&!clk.half){if(late>.1)clk.half=true;return}
 if(Q.try){const o=Q.try;Q.try=null;if(late>.08&&late>o.late*.85&&av>o.av*.95){if(o.n>1){trim=o.trim;Q.done=true;size();return}Q.try={...o,n:(o.n||0)+1};trim*=.85;size();return}}
 if(late>.08&&trim>.55){Q.try={late,av,trim};trim*=.87;size()}}
(document.fonts?Promise.race([Promise.all(['800 40px','600 20px','italic 800 40px'].map(f=>document.fonts.load(f+' "Saira Condensed"'))),new Promise(r=>setTimeout(r,2500))]):Promise.resolve()).catch(()=>{}).then(()=>setTimeout(()=>{home();boardSetup();eggSetup();clubSetup();netSetup();$('load').hidden=true;requestAnimationFrame(frame)},30));
