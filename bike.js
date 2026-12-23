/* Bikes and riders. Faces +X, Y up, right side is +Z, origin at the centre of mass. */
/* phones and tablets draw a lighter scene. LOD scales how finely parts are cut */
const LITE=/[?&]lite/.test(location.search)||matchMedia('(pointer:coarse)').matches||/Mac/.test(navigator.platform)&&navigator.maxTouchPoints>1;let LOD=1;
const cutN=(n,lo=4)=>max(lo,round(n*LOD));
const V=(x,y,z)=>new THREE.Vector3(x,y,z);
const RM={}; // surface finish per colour: [roughness, metalness]; plastics fall back to a satin gloss
const fin=(hex,r,m)=>{RM[hex]=[r,m];return hex};
const M_={al:fin(0xb9bcc0,.38,.85),alD:fin(0x8d9196,.5,.8),steel:fin(0xc8cbd0,.24,.95),case:fin(0x909295,.55,.62),bk:fin(0x18191b,.5,.05),bkM:fin(0x26272a,.62,.05),rub:fin(0x212123,.95,0),knob:fin(0x29292b,.95,0),bronze:fin(0xa8966f,.27,.82),chain:fin(0x9a8a5a,.4,.9),grip:fin(0x101011,.95,0),guard:fin(0x1c2947,.38,.0),disc:fin(0xb0b3b7,.3,.95),gold:fin(0xb8973e,.3,.9),ti:fin(0x85837f,.42,.85),glove:fin(0x1a1b1f,.9,0),boot:fin(0xe9e9e7,.5,0),bootD:fin(0x1b1c20,.6,0),hel:fin(0x15161a,.3,0),lens:fin(0x3a63c8,.06,.9),red:fin(0xa81f1f,.4,.5)};
class Part{
 constructor(){this.p=[];this.n=[];this.c=[];this.r=[]}
 add(g,color,m){if(m)g.applyMatrix4(m);const q=g.index?g.toNonIndexed():g,a=q.attributes,c=new THREE.Color(),f=typeof color=='function';if(!f)c.set(color);let rm=RM[color]||[.34,0];
  const G=this.q||3;for(let i=0;i<a.position.count;i++){if(f){const t=floor(i/G)*G,n=min(G,a.position.count-t),av=w=>{let s=0;for(let j=0;j<n;j++)s+=a.position[w](t+j);return s/n},h=color(av('getX'),av('getY'),av('getZ'));c.set(h);rm=RM[h]||[.34,0]}
   this.p.push(a.position.getX(i),a.position.getY(i),a.position.getZ(i));this.n.push(a.normal.getX(i),a.normal.getY(i),a.normal.getZ(i));this.c.push(c.r,c.g,c.b);this.r.push(rm[0],rm[1])}return this}
 cyl(a,b,r1,r2,color,seg=12){seg=cutN(seg,4);const d=b.clone().sub(a),l=d.length(),g=new THREE.CylinderGeometry(r2,r1,l,seg);return this.add(g,color,new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(.5),new THREE.Quaternion().setFromUnitVectors(V(0,1,0),d.normalize()),V(1,1,1)))}
 ball(p,r,color,sx=1,sy=1,sz=1,rz=0){return this.add(new THREE.SphereGeometry(r,cutN(20,8),cutN(14,6)),color,new THREE.Matrix4().compose(p,new THREE.Quaternion().setFromEuler(new THREE.Euler(0,0,rz)),V(sx,sy,sz)))}
 box(p,x,y,z,color,rz=0,ry=0){return this.add(new THREE.BoxGeometry(x,y,z),color,new THREE.Matrix4().compose(p,new THREE.Quaternion().setFromEuler(new THREE.Euler(0,ry,rz)),V(1,1,1)))}
 ring(p,R,r,color,seg=36,t=8){return this.add(new THREE.TorusGeometry(R,r,cutN(t,4),cutN(seg,10)),color,new THREE.Matrix4().setPosition(p))}
 panel(pts,z,depth,color,o={}){const s=new THREE.Shape(),n=pts.length,mid=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2];s.moveTo(...mid(pts[n-1],pts[0]));for(let i=0;i<n;i++)s.quadraticCurveTo(...pts[i],...mid(pts[i],pts[(i+1)%n]));s.closePath();const b=o.bevel??.01,g=new THREE.ExtrudeGeometry(s,{depth,bevelEnabled:b>0,bevelSize:b,bevelThickness:b,bevelSegments:cutN(3,1),curveSegments:cutN(8,3)});g.translate(0,0,-depth/2);return this.add(g,color,new THREE.Matrix4().setPosition(0,0,z))}
 pipe(a,color,seg=16){seg=cutN(seg,5);const c=new THREE.CatmullRomCurve3(a.map(q=>V(q[0],q[1],q[2]))),K=(a.length-1)*cutN(8,3),P=[],I=[];const fr=c.computeFrenetFrames(K,false);for(let i=0;i<=K;i++){const t=i/K,p=c.getPoint(t),u=t*(a.length-1),j=min(a.length-2,floor(u)),f=u-j,k=f*f*(3-2*f),r=a[j][3]*(1-k)+a[j+1][3]*k,ti=i;for(let s=0;s<seg;s++){const w=s/seg*TAU,q=p.clone().addScaledVector(fr.normals[ti],cos(w)*r).addScaledVector(fr.binormals[ti],sin(w)*r);P.push(q.x,q.y,q.z);if(i<K){const A=i*seg+s,B=i*seg+(s+1)%seg;I.push(A,B,A+seg,B,B+seg,A+seg)}}}return this.tri(P,I,color)}
 tri(P,I,color){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();return this.add(g,color)}
 /* loft of rounded cross-sections. axis y: ring [y, cx, cz, rx, rz]. axis x: ring [x, y, halfHeight, halfWidth, droop] */
 loft(R,color,o={}){const S=cutN(o.seg||20,8),e=o.pow||1,P=[],I=[],sg=(v,k)=>sign(v)*abs(v)**k,sub=cutN(o.sub||4,2),L=[];for(let i=0;i<R.length-1;i++)for(let k=0;k<sub;k++){const t=k/sub,a=R[max(0,i-1)],b=R[i],c=R[i+1],d=R[min(R.length-1,i+2)];L.push(b.map((_,j)=>.5*(2*b[j]+(c[j]-a[j])*t+(2*a[j]-5*b[j]+4*c[j]-d[j])*t*t+(3*b[j]-a[j]-3*c[j]+d[j])*t**3)))}L.push(R[R.length-1]);
  L.forEach((q,i)=>{for(let s=0;s<S;s++){const w=s/S*TAU,cw=sg(cos(w),e),sw=sg(sin(w),e),wr=o.wrinkle?1+o.wrinkle*(sin(q[0]*62+cw*3)*.5+sin(q[0]*105+sw*5+1)*.35+sin(w*3+q[0]*30)*.3):1;if(o.axis=='x')P.push(q[0],q[1]+cw*q[2]-(q[4]||0)*sw*sw,sw*q[3]);else P.push(q[1]+cw*q[3]*wr,q[0],q[2]+sw*q[4]*wr);if(i<L.length-1){const A=i*S+s,B=i*S+(s+1)%S;o.axis=='x'?I.push(A,B,A+S,B,B+S,A+S):I.push(A,A+S,B,B,A+S,B+S)}}});
  for(const[i,f]of[[0,0],[L.length-1,1]]){const q=L[i],c=P.length/3;o.axis=='x'?P.push(q[0],q[1]-(q[4]||0)*.4,0):P.push(q[1],q[0],q[2]);for(let s=0;s<S;s++){const A=i*S+s,B=i*S+(s+1)%S;(f^(o.axis=='x'))?I.push(A,c,B):I.push(A,B,c)}}this.q=6;this.tri(P,I,color);this.q=0;return this}
 patch(top,bot,color,o={}){return this.add(patchGeo(top,bot,o),color)}
 mesh(mat){const g=new THREE.BufferGeometry();for(const[n,a,s]of[['position',this.p,3],['normal',this.n,3],['color',this.c,3],['rm',this.r,2]])g.setAttribute(n,new THREE.Float32BufferAttribute(a,s));const m=new THREE.Mesh(g,mat);m.castShadow=m.receiveShadow=true;return m}
}
/* a moulded panel stretched between an upper and a lower edge, bulging outwards. side -1 mirrors it */
function patchGeo(top,bot,{crown=.02,side=1,off=0,u0=0,u1=1,v0=0,v1=1,N=18,K=8}={}){N=cutN(N,6);K=cutN(K,4);
 const A=new THREE.CatmullRomCurve3(top.map(p=>V(...p))),B=new THREE.CatmullRomCurve3(bot.map(p=>V(...p))),P=[],U=[],I=[];
 for(let i=0;i<=N;i++){const u=lerp(u0,u1,i/N),a=A.getPoint(u),b=B.getPoint(u);for(let k=0;k<=K;k++){const v=lerp(v0,v1,k/K),q=a.clone().lerp(b,v);P.push(q.x,q.y,(q.z+crown*sin(PI*v)*(.55+.45*sin(PI*u))+off)*side);U.push(side>0?i/N:1-i/N,1-k/K);if(i<N&&k<K){const c=i*(K+1)+k;side>0?I.push(c,c+1,c+K+1,c+1,c+K+2,c+K+1):I.push(c,c+K+1,c+1,c+1,c+K+1,c+K+2)}}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex(I);g.computeVertexNormals();return g}

/* one material for every part: finish comes from the vertex data, and mud builds up as you ride */
const MUD={value:0},MUDC={value:new THREE.Color(0x5a3c26)};
function coat(mat,vert,ro=.27){if(LITE)mat.defines={...mat.defines,LITE:1};mat.customProgramCacheKey=()=>"coat"+!!vert+ro;mat.onBeforeCompile=s=>{s.uniforms.mud=MUD;s.uniforms.mudC=MUDC;
 s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+(vert?'attribute vec2 rm;':'')+'varying vec2 vRM;varying vec3 vOP;').replace('#include <begin_vertex>','#include <begin_vertex>\nvOP=position;vRM='+(vert?'rm':`vec2(${ro},0.)`)+';');
 s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
 varying vec2 vRM;varying vec3 vOP;uniform mat3 normalMatrix;uniform float mud;uniform vec3 mudC;
 float h31(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
 float n31(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}`)
 .replace('#include <color_fragment>',`#include <color_fragment>
 float mk=n31(vOP*9.)*.5+n31(vOP*31.)*.32+n31(vOP*90.)*.22;mk=smoothstep(.98-mud*.62,1.04-mud*.4,mk+.1*mud);diffuseColor.rgb=mix(diffuseColor.rgb,mudC*(.7+.5*n31(vOP*60.)),mk*.92);`)
 .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(vRM.x,.96,mk);').replace('#include <metalnessmap_fragment>','float metalnessFactor=vRM.y*(1.-mk);')
 .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
 #ifndef LITE
 {float cl=smoothstep(.84,.88,vRM.x)*(1.-smoothstep(.885,.9,vRM.x))+.45*mk;if(cl>.01&&length(vViewPosition)<7.){vec3 q=vOP*vec3(210.,170.,210.),e=vec3(.6,0.,0.);float a=n31(q)+.6*n31(vOP*34.);vec3 g=vec3(n31(q+e.xyy)+.6*n31(vOP*34.+e.xyy*.3)-a,n31(q+e.yxy)+.6*n31(vOP*34.+e.yxy*.3)-a,n31(q+e.yyx)+.6*n31(vOP*34.+e.yyx*.3)-a);normal=normalize(normal-(normalMatrix*g)*.42*cl);}}
 #endif`)
 .replace('#include <lights_physical_fragment>',`#include <lights_physical_fragment>
 #ifdef USE_CLEARCOAT
 material.clearcoat*=(1.-smoothstep(.28,.36,vRM.x))*(1.-vRM.y)*(1.-mk);
 #endif`)};return mat}
const gloss=o=>LITE?new THREE.MeshStandardMaterial(o):new THREE.MeshPhysicalMaterial({clearcoat:.32,clearcoatRoughness:.16,...o});
let MAT;const mat=()=>MAT??=coat(gloss({vertexColors:true,side:THREE.DoubleSide,envMapIntensity:.8}),true);

/* ---------- The machines. Curves are torque against thousands of rpm, top is speed in each gear at rated rpm ---------- */
const BIKES=[
{id:'k250',make:'Kestrel',name:'KR\u00a0250',info:'250 two-stroke, 5-\u2060speed',stroke:2,cc:250,pow:205,rated:9,limit:10.2,idle:1.6,top:[11,15,19.5,24.5,30.5],curve:[[0,.35],[3,.5],[4.5,.62],[6,.86],[7.2,1.04],[8.6,1],[9.3,.75],[10.2,0]],main:0xd8481c,seat:0x17181b,tag:'KR',tag2:'250',c1:'#ffffff',c2:'#18191c'},
{id:'v250',make:'Vanta',name:'V\u00a0250F',info:'250 four-stroke, 5-\u2060speed',stroke:4,cc:250,pow:186,rated:13.2,limit:14.4,idle:2,top:[10.5,14.3,18.4,23,28.5],curve:[[0,.35],[4,.56],[7,.8],[9.5,.98],[12,1.02],[13.4,.93],[14,.7],[14.4,0]],main:0x3f9a1e,seat:0x17181b,tag:'V',tag2:'250F',c1:'#ffffff',c2:'#101113'},
{id:'m450',make:'Marlin',name:'MX\u00a0450R',info:'450 four-stroke, 5-\u2060speed',stroke:4,cc:450,pow:248,rated:10,limit:11.4,idle:1.8,top:[11.5,15.8,20.5,26,32],curve:[[0,.5],[3,.72],[5,.92],[7,1.05],[9,1.02],[10.2,.86],[11,.6],[11.4,0]],main:0xc4151c,seat:0x17181b,tag:'MX',tag2:'450',c1:'#ffffff',c2:'#17181b'},
{id:'e72',ev:true,make:'Electric',name:'72V',info:'Quiet and light, 1\u00a0gear',stroke:0,cc:0,pow:150,rated:6,limit:6.6,idle:.3,top:[25],curve:[[0,2.1],[2.6,2.1],[3.2,1.8],[4,1.48],[5,1.2],[6,1],[6.3,.55],[6.6,0]],main:0x12a3b4,seat:0x17181b,tag:'',tag2:'',c1:'#ffffff',c2:'#17181b'},
/* hidden until someone finds it */
{id:'jz125',secret:true,make:'',name:'JZ125',info:'125 two-stroke, 6-\u2060speed',stroke:2,cc:125,pow:166,rated:11.5,limit:12.6,idle:1.8,top:[10.5,14,17.6,21.2,25,29.5],curve:[[0,.25],[3,.38],[5,.5],[6.5,.62],[8,.86],[9.2,1],[10.8,1.02],[11.5,.88],[12.1,.5],[12.6,0]],main:0x0530bc,seat:0x0629a2,tag:'JZ',tag2:'125',c1:'#ffffff',c2:'#58b7e6'}];
const spec=id=>BIKES.find(b=>b.id==id)||BIKES[0];
const KIT=[{jersey:0x0b2a9c,pants:0x0b2a9c,lid:0x15161a,trim:0xf0f0ee,num:'#ffffff'},{jersey:0xc9341f,pants:0x1c1d22,lid:0xeeeeec,trim:0xffffff,num:'#ffffff'},{jersey:0xe9e7e1,pants:0x26324a,lid:0xc9341f,trim:0x26324a,num:'#1b2338'},{jersey:0x1d1f25,pants:0x1d1f25,lid:0x1d1f25,trim:0xe07b1a,num:'#ffffff'},{jersey:0x2a7d3a,pants:0xe4e4e0,lid:0xe4e4e0,trim:0xffffff,num:'#ffffff'},{jersey:0xd9b51c,pants:0x1c1d22,lid:0x1c1d22,trim:0x1c1d22,num:'#17181b'},{jersey:0x7a8794,pants:0x2a2d34,lid:0xd9b51c,trim:0xffffff,num:'#17181b'},{jersey:0x5a1f2c,pants:0xe4e4e0,lid:0x5a1f2c,trim:0xe9e7e1,num:'#ffffff'}];
KIT.forEach(k=>{k.lid^=1;for(const c of['jersey','pants','trim'])RM[k[c]]??=[.87,0];RM[k.lid]??=[.25,0]});

const wcache={};
function wheelPart(front,rim){
 const key=front+'_'+rim+'_'+LOD,fine=LOD>.55;if(wcache[key])return wcache[key];fin(rim,.36,.55);
 const R=front?.345:.335,tw=front?.04:.055,p=new Part(),ri=R-tw*1.62;
 // carcass with a squarer crown than a road tyre
 {const S=cutN(22,10),N=cutN(60,26),P=[],I=[];for(let i=0;i<N;i++){const a=i/N*TAU;for(let k=0;k<S;k++){const w=k/S*TAU,cw=cos(w),sw=sin(w),r=R-tw*1.02+sign(cw)*abs(cw)**.75*tw*.86,z=sign(sw)*abs(sw)**.7*tw*.95;P.push(cos(a)*r,sin(a)*r,z);const A=i*S+k,B=i*S+(k+1)%S,C=((i+1)%N)*S+k,D=((i+1)%N)*S+(k+1)%S;I.push(A,C,B,B,C,D)}}p.tri(P,I,M_.rub)}
 const n=front?46:42;for(let i=0;i<n;i++){const a=i/n*TAU,kn=(z,len,wid,tilt)=>{const m=new THREE.Matrix4().makeRotationZ(a);m.multiply(new THREE.Matrix4().makeTranslation(R-.008-abs(z)**2*4.2,0,z));m.multiply(new THREE.Matrix4().makeRotationY(-z*11));const g=new THREE.BoxGeometry(.024,len,wid);const q=g.attributes.position;for(let k=0;k<q.count;k++)if(q.getX(k)>0){q.setY(k,q.getY(k)*.82);q.setZ(k,q.getZ(k)*.84)}g.computeVertexNormals();p.add(g,M_.knob,m)};if(i%2){kn(-tw*.4,.022,tw*.52);kn(tw*.4,.022,tw*.52);if(fine){kn(-tw*.98,.016,.017);kn(tw*.98,.016,.017)}}else{kn(-tw*.93,.027,.022);kn(tw*.93,.027,.022);kn(0,.021,tw*.46)}
  // block edges carry on down the shoulder
  if(fine)for(const z of[-1,1]){const m=new THREE.Matrix4().makeRotationZ(a).multiply(new THREE.Matrix4().makeTranslation(R-tw*.72,0,z*tw*.9));p.add(new THREE.BoxGeometry(tw*.5,i%2?.007:.012,.007),M_.knob,m)}}
 // rim: a real channel section
 {const pr=[[ri+.012,-.026],[ri+.012,-.021],[ri-.002,-.018],[ri-.012,-.01],[ri-.013,.01],[ri-.002,.018],[ri+.012,.021],[ri+.012,.026],[ri-.004,.0235],[ri-.018,.012],[ri-.018,-.012],[ri-.004,-.0235]],P=[],I=[],N=cutN(60,26),S=pr.length;for(let i=0;i<N;i++){const a=i/N*TAU;pr.forEach(([r,z],k)=>{P.push(cos(a)*r,sin(a)*r,z*(front?1:1.25));const A=i*S+k,B=i*S+(k+1)%S,C=((i+1)%N)*S+k,D=((i+1)%N)*S+(k+1)%S;I.push(A,B,C,B,D,C)})}p.tri(P,I,rim)}
 for(let i=0;i<36;i++){const a=i/36*TAU,b=a+(i%4<2?.5:-.5),z=i%2?.034:-.034;p.cyl(V(cos(b)*.04,sin(b)*.04,z),V(cos(a)*(ri-.014),sin(a)*(ri-.014),z*.2),.0017,.0017,M_.steel,5);if(fine)p.cyl(V(cos(a)*(ri-.03),sin(a)*(ri-.03),z*.26),V(cos(a)*(ri-.012),sin(a)*(ri-.012),z*.2),.0032,.0032,M_.steel,5)}
 p.cyl(V(0,0,-.03),V(0,0,.03),.026,.026,M_.alD,20);for(const z of[-1,1]){p.cyl(V(0,0,z*.028),V(0,0,z*.04),.046,.044,M_.alD,24);p.cyl(V(0,0,z*.04),V(0,0,z*.07),.022,.018,M_.alD,16)}p.cyl(V(0,0,-.088),V(0,0,.088),.0105,.0105,M_.steel,12);
 // wave disc
 const dr=front?.135:.12,dz=front?-.06:.06,s=new THREE.Shape();for(let i=0;i<=120;i++){const a=i/120*TAU,r=dr-.004+.004*cos(a*12);i?s.lineTo(cos(a)*r,sin(a)*r):s.moveTo(r,0)}const h=new THREE.Path();for(let i=0;i<=120;i++){const a=-i/120*TAU,r=dr-.03+.005*cos(a*12);i?h.lineTo(cos(a)*r,sin(a)*r):h.moveTo(r,0)}s.holes.push(h);if(fine)for(let i=0;i<24;i++){const a=i/24*TAU,q=new THREE.Path();q.absellipse(cos(a)*(dr-.015+(i%2?-.005:.005)),sin(a)*(dr-.015+(i%2?-.005:.005)),.0038,.0038,0,TAU,true);s.holes.push(q)}
 p.add(new THREE.ExtrudeGeometry(s,{depth:.0035,bevelEnabled:false,curveSegments:5}),M_.disc,new THREE.Matrix4().setPosition(0,0,dz));for(let i=0;i<6;i++){const a=i*TAU/6;p.cyl(V(cos(a)*.036,sin(a)*.036,dz*.8),V(cos(a+.25)*(dr-.026),sin(a+.25)*(dr-.026),dz+.002),.006,.0045,M_.disc,6)}
 if(!front){const z=-.066,q=new THREE.Shape(),T=48;for(let i=0;i<T*4;i++){const a=i/(T*4)*TAU,r=[.1,.108,.108,.1][i%4];i?q.lineTo(cos(a)*r,sin(a)*r):q.moveTo(r,0)}for(let i=0;i<6;i++){const a=i*TAU/6,k=new THREE.Path();k.absellipse(cos(a)*.074,sin(a)*.074,.014,.014,0,TAU,true);q.holes.push(k)}const c=new THREE.Path();c.absellipse(0,0,.036,.036,0,TAU,true);q.holes.push(c);p.add(new THREE.ExtrudeGeometry(q,{depth:.005,bevelEnabled:false,curveSegments:6}),M_.alD,new THREE.Matrix4().setPosition(0,0,z))}
 return wcache[key]=p.mesh(mat()).geometry}

/* ---------- Graphics: drawn once per bike and wrapped onto the panels themselves ---------- */
const FONT='"Saira Condensed","Arial Narrow",sans-serif';
function canvasTex(w,h,f){let c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);if(LITE&&w>=1024){const q=document.createElement('canvas');q.width=w>>1;q.height=h>>1;q.getContext('2d').drawImage(c,0,0,w>>1,h>>1);c.width=c.height=0;c=q}const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t}
const skew=(g,k,x)=>g.transform(1,0,k,1,x,0);
// drawn in side view: the canvas covers x -0.18 to 0.45 and y 0.16 to -0.25 on the bike
const planar=g=>{const p=g.attributes.position,u=g.attributes.uv;for(let i=0;i<p.count;i++){const t=(p.getX(i)+.18)/.63;u.setXY(i,p.getZ(i)>0?t:1-t,(p.getY(i)+.25)/.41)}return g};
const AW=1536,AH=1000,shapeOn=(g,c,...ps)=>{g.fillStyle=c;for(const p of ps){g.beginPath();p.forEach((q,i)=>g[i?'lineTo':'moveTo'](...q));g.closePath();g.fill()}};
function shroudArt(b,black,left){return canvasTex(AW,AH,(g,w,h)=>{const base=()=>g.setTransform(1.868,0,0,1.868,5,-274.2),flip=()=>g.transform(-1,0,0,1,(1536-10)/1.868,0);
 base();if(left)flip();shapeOn(g,b.c2,[[330,430],[790,290],[700,430],[560,640],[520,560],[470,470]]);g.fillStyle=b.c1;g.textBaseline='middle';const word=(x,ww,f)=>{g.save();if(left){g.translate(x+ww/2,0);g.scale(-1,1);g.translate(-x-ww/2,0)}f();g.restore()};word(330,250,()=>{g.save();g.transform(1,0,-.3,1,95,0);g.font='800 104px '+FONT;g.fillText(b.tag,340,318,240);g.restore()});word(530,150,()=>{g.save();g.transform(1,0,-.3,1,130,0);g.font='800 54px '+FONT;g.fillText(b.tag2,545,425,130);g.restore()})})}
const textArt=(t,c,w,h,o={})=>canvasTex(w,h,g=>{g.fillStyle=c;g.textAlign='center';g.textBaseline='middle';g.font=(o.i||'')+' 800 '+h*.8+'px '+FONT;g.letterSpacing=(o.ls||0)+'px';g.fillText(t,w/2,h*.54,w*.96)});
const numArt=(t,c,w=256,h=256)=>canvasTex(w,h,g=>{g.fillStyle=c;g.textAlign='center';g.textBaseline='middle';g.font='800 '+h*.82+'px '+FONT;g.fillText(t,w/2,h*.54,w*.92)});
const decalMat=t=>coat(gloss({envMapIntensity:.8,map:t,transparent:true,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,side:THREE.DoubleSide}),false);

/* ---------- Electric machine: battery box in a slim forged frame, motor low down, no pipe, tank or radiators ---------- */
function eCore(m,main){
 const bat=fin(0x3a3d43,.45,.55),hv=fin(0xe0701a,.5,0);
 for(const z of[-1,1]){
  // forged side plates: a spar that sweeps from the head down to the pivot, and a cradle arm under the battery
  m.panel([[.34,.215],[.2,.165],[.03,.1],[-.11,.02],[-.2,-.11],[-.222,-.3],[-.2,-.44],[-.11,-.46],[-.105,-.37],[-.135,-.25],[-.105,-.1],[-.01,.005],[.17,.075],[.325,.105]],z*.076,.02,M_.bk,{bevel:.006});
  m.panel([[.335,.13],[.305,-.03],[.24,-.21],[.13,-.37],[0,-.465],[-.13,-.475],[-.13,-.43],[-.01,-.415],[.09,-.325],[.18,-.18],[.235,-.01],[.27,.11]],z*.074,.02,M_.bk,{bevel:.006});
  for(const[x,y]of[[.285,.15],[.225,-.17],[.02,-.42],[-.155,-.42],[-.165,-.3],[-.14,-.06]]){m.cyl(V(x,y,z*.08),V(x,y,z*.094),.0125,.0115,M_.steel,14);m.cyl(V(x,y,z*.094),V(x,y,z*.0955),.006,.006,M_.bk,6)}
  // subframe
  m.pipe([[-.1,.01,z*.066,.011],[-.36,.034,z*.06,.011],[-.66,.078,z*.046,.0095]],M_.bk,8);m.pipe([[-.19,-.17,z*.07,.01],[-.4,-.05,z*.064,.01],[-.6,.055,z*.05,.009]],M_.bk,8);
  // pegs
  m.box(V(-.155,-.425,z*.2),.05,.012,.1,M_.alD);for(let i=0;i<6;i++)for(const x of[-.02,.02])m.box(V(-.155+x,-.412,z*(.158+i*.017)),.005,.016,.004,M_.steel);m.cyl(V(-.15,-.43,z*.08),V(-.155,-.427,z*.155),.014,.011,M_.steel,8);
  // cooling ribs down the battery case, and its charge lights
  for(let i=0;i<9;i++)m.box(V(.118-i*.0085,.018-i*.0265,z*.0655),.2,.009,.007,M_.alD,-.3);
  for(let i=0;i<4;i++)m.box(V(.165-i*.017,.052+i*.0055,z*.067),.011,.006,.004,i<3?0x46d160:0x2c3b30,-.3)}
 m.pipe([[.374,.118,0,.03],[.352,.165,0,.036],[.3,.262,0,.036],[.284,.297,0,.031]],M_.bk,20);m.panel([[.345,.15],[.3,.255],[.2,.17],[.2,.04],[.3,.03]],0,.13,M_.bk,{bevel:.01});
 // battery
 m.box(V(.085,-.085,0),.215,.3,.126,bat,-.3);m.box(V(.127,.062,0),.2,.02,.132,M_.bk,-.3);m.box(V(.04,-.232,0),.2,.02,.132,M_.bk,-.3);
 // motor: finned drum across the frame, with its reduction cover on the drive side
 const X=-.03,Y=-.35;m.cyl(V(X,Y,-.072),V(X,Y,.072),.088,.088,M_.case,36);for(let i=0;i<8;i++)m.cyl(V(X,Y,-.058+i*.0158),V(X,Y,-.052+i*.0158),.098,.098,M_.alD,36);
 for(const z of[-1,1]){m.cyl(V(X,Y,z*.072),V(X,Y,z*.092),.09,.078,M_.bk,36);m.cyl(V(X,Y,z*.092),V(X,Y,z*.097),.034,.03,main,24);for(let i=0;i<8;i++){const a=i/8*TAU;m.cyl(V(X+cos(a)*.066,Y+sin(a)*.066,z*.088),V(X+cos(a)*.066,Y+sin(a)*.066,z*.0955),.005,.005,M_.steel,6)}}
 m.panel([[-.235,-.31],[-.12,-.285],[.03,-.262],[.07,-.35],[.02,-.44],[-.12,-.425],[-.235,-.4]],-.106,.012,M_.bkM,{bevel:.005});
 // controller with fins, cables up to the battery
 m.box(V(.155,-.3,0),.11,.075,.12,M_.alD,.75);for(let i=0;i<6;i++)m.box(V(.183+.0,-.33,-.05+i*.02),.1,.02,.005,M_.alD,.75);
 for(const[k,z]of[[0,.03],[1,.045],[2,.06]])m.pipe([[.03,-.29,z,.0065],[.07,-.255-k*.006,z+.02,.0065],[.12,-.265,z+.012,.0065]],hv,8);
 m.pipe([[-.11,.0,-.05,.004],[.05,.1,-.055,.004],[.24,.16,-.03,.004]],M_.rub,6);
 // skid plate
 m.loft([[-.15,-.482,.006,.075,0],[.05,-.482,.006,.08,0],[.17,-.41,.006,.07,0]],M_.bk,{axis:'x',pow:.5})}
const ESIDE={t:[[-.6,.052,.06],[-.46,.036,.078],[-.32,.022,.086],[-.21,.012,.086]],b:[[-.55,-.05,.074],[-.45,-.125,.092],[-.33,-.13,.098],[-.22,-.085,.094]]};
function eSkin(p,main,seat){
 p.loft([[-.72,.09,.012,.048,.004],[-.6,.084,.026,.07,.008],[-.42,.074,.034,.08,.011],[-.22,.07,.036,.072,.011],[-.06,.088,.032,.052,.008],[.02,.108,.014,.036,.004]],seat,{axis:'x',pow:.7,seg:26});
 p.loft([[-.06,.05,.02,.05,0],[.03,.082,.036,.066,0],[.15,.122,.034,.07,0],[.25,.156,.026,.055,0],[.3,.17,.012,.035,0]],M_.bkM,{axis:'x',pow:.7,seg:24});p.cyl(V(.16,.15,0),V(.162,.166,0),.02,.018,M_.alD,20);
 for(const s of[-1,1]){p.patch([[-.03,.075,.074],[.1,.122,.084],[.22,.158,.086],[.33,.19,.07]],[[-.01,.03,.088],[.1,.06,.094],[.22,.098,.094],[.33,.125,.078]],main,{side:s,crown:.01,N:26});
  p.patch(ESIDE.t,ESIDE.b,main,{side:s,crown:.01,N:26});p.patch([[-.2,-.0,.08],[-.13,.0,.08]],[[-.21,-.08,.085],[-.17,-.1,.085]],M_.bkM,{side:s,crown:.004})}
 p.box(V(-.36,-.03,0),.26,.1,.11,M_.bkM,-.12);
 p.loft([[-1.0,.172,.003,.03,.002],[-.93,.158,.007,.054,.005],[-.8,.122,.011,.068,.011],[-.62,.074,.012,.066,.018]],main,{axis:'x',pow:.55,seg:26});p.box(V(-.99,.158,0),.02,.016,.05,M_.red,-.2)}
const boltArt=()=>canvasTex(128,128,g=>{g.fillStyle='#ffffff';g.beginPath();[[74,8],[30,72],[60,72],[50,120],[98,52],[67,52]].forEach((q,i)=>g[i?'lineTo':'moveTo'](...q));g.closePath();g.fill()});

const HEAD=27.5*PI/180,HX=.335,HY=.2;
function buildBike(b,num,kit,black){
 const root=new THREE.Group(),tilt=new THREE.Group(),body=new THREE.Group();root.add(tilt);tilt.add(body);const two=b.stroke==2,mt=mat();
 const main=black?0x101114:b.main,seat=black?0x0d0e10:b.seat,rim=0x17181b;RM[main]=[.27,0];RM[seat]=[.8,0];
 const m=new Part();if(b.ev)eCore(m,main);else{
 /* frame: bilateral aluminium beams, cradle, subframe */
 for(const z of[-1,1]){
  m.pipe([[.32,.15,z*.02,.028],[.24,.06,z*.05,.027],[.1,.0,z*.066,.026],[-.03,-.075,z*.078,.022],[-.085,-.14,z*.086,.02]],M_.al,12);
  m.panel([[-.214,-.263],[-.183,-.243],[-.092,-.1],[-.044,-.112],[-.108,-.25],[-.139,-.297],[-.129,-.381],[-.098,-.45],[-.17,-.485],[-.203,-.381]],z*.094,.022,M_.al,{bevel:.005});m.panel([[-.16,-.235],[-.088,-.125],[-.068,-.132],[-.128,-.25]],z*.1105,.002,M_.alD,{bevel:0});for(const[x,y,r]of[[-.17,-.355,.021],[-.155,-.285,.009],[-.16,-.44,.01],[-.075,-.13,.009]]){m.cyl(V(x,y,z*.1),V(x,y,z*.116),r,r*.94,M_.steel,18);m.cyl(V(x,y,z*.116),V(x,y,z*.1175),r*.5,r*.5,M_.bk,6)}
  m.pipe([[.31,.08,z*.02,.024],[.265,-.1,z*.035,.022],[.218,-.27,z*.05,.02],[.165,-.4,z*.062,.018],[.09,-.462,z*.07,.018],[-.05,-.475,z*.076,.017],[-.17,-.455,z*.085,.017]],M_.al,12);
  m.pipe([[-.1,-.02,z*.07,.011],[-.35,.03,z*.065,.011],[-.68,.075,z*.055,.01]],M_.alD,8);m.pipe([[-.19,-.2,z*.08,.01],[-.4,-.06,z*.07,.01],[-.62,.055,z*.058,.01]],M_.alD,8);
  // pegs
  m.box(V(-.155,-.425,z*.2),.05,.012,.1,M_.alD);for(let i=0;i<6;i++)for(const x of[-.02,.02])m.box(V(-.155+x,-.412,z*(.158+i*.017)),.005,.016,.004,M_.steel);m.cyl(V(-.15,-.43,z*.1),V(-.155,-.427,z*.155),.013,.011,M_.steel,8);
  // radiator with fins
  m.box(V(.262,-.065,z*.098),.03,.23,.07,M_.bk,.1);for(let i=0;i<22;i++)m.box(V(.2795-i*.00105,.04-i*.0103,z*.098),.006,.0022,.064,M_.alD,.1)}
 m.pipe([[.374,.118,0,.03],[.352,.165,0,.037],[.3,.262,0,.037],[.284,.297,0,.031]],M_.al,20);m.panel([[.345,.15],[.29,.27],[.25,.2],[.19,.09],[.29,.07]],0,.05,M_.al,{bevel:.01});
 /* engine */
 const cs=M_.case;m.loft([[-.15,-.335,.045,.06],[-.12,-.345,.075,.078],[-.02,-.362,.086,.08],[.085,-.372,.082,.078],[.125,-.37,.05,.058]],cs,{axis:'x',pow:.6,seg:24});m.loft([[-.14,-.36,.09,.004],[.12,-.375,.09,.004]],M_.alD,{axis:'x',pow:.5});
 for(const z of[-1,1])for(let i=0;i<9;i++){const a=i/9*TAU;m.cyl(V(-.02+cos(a)*.118,-.362+sin(a)*.082,z*.066),V(-.02+cos(a)*.118,-.362+sin(a)*.082,z*.082),.0065,.0065,M_.alD,8)}
 // water pump, hoses to the radiators, countershaft cover, clutch arm, cables
 m.cyl(V(.112,-.33,.06),V(.112,-.33,.112),.032,.029,M_.bkM,22);m.pipe([[.112,-.33,.1,.013],[.16,-.33,.112,.013],[.2,-.28,.1,.013],[.235,-.19,.11,.013]],M_.rub,10);m.cyl(V(.05,-.3,.07),V(.05,-.3,.108),.021,.019,M_.bkM,16);if(two){m.pipe([[.1,-.16,0,.013],[.15,-.13,.03,.013],[.22,-.09,.09,.013]],M_.rub,10);m.pipe([[.1,-.16,0,.012],[.15,-.13,-.03,.012],[.22,-.09,-.09,.012]],M_.rub,10)}m.panel([[-.16,-.31],[-.07,-.3],[-.06,-.4],[-.14,-.43]],-.083,.008,M_.alD,{bevel:.003});for(let i=0;i<3;i++)m.box(V(-.115,-.335-i*.026,-.09),.07,.008,.006,M_.bk,-.25);m.pipe([[-.09,-.28,-.05,.004],[-.06,-.18,-.06,.004],[.06,-.06,-.05,.004],[.2,.06,-.03,.004]],M_.rub,6);m.pipe([[-.03,-.2,.04,.0045],[-.01,-.12,.05,.0045],[.08,-.04,.04,.0045],[.24,.09,.02,.0045]],M_.rub,6);m.pipe([[.03,-.17,.03,.003],[-.02,-.13,.05,.003],[-.07,-.17,.05,.003]],0xb02028,6);
 m.cyl(V(-.055,-.36,.07),V(-.055,-.36,.122),.083,.08,cs,32);m.cyl(V(-.055,-.36,.122),V(-.055,-.36,.13),.062,.058,M_.al,32);m.cyl(V(.06,-.37,.07),V(.06,-.37,.115),.058,.054,cs,28);m.cyl(V(.065,-.37,-.07),V(.065,-.37,-.118),.068,.064,cs,28);m.cyl(V(-.11,-.37,-.075),V(-.11,-.37,-.1),.04,.038,M_.bk,20);for(let i=0;i<7;i++){const a=i/7*TAU;m.cyl(V(-.055+cos(a)*.074,-.36+sin(a)*.074,.12),V(-.055+cos(a)*.074,-.36+sin(a)*.074,.129),.0055,.0055,M_.steel,6)}
 if(two){ // barrel, power-valve cover, head, plug, reed block and carburettor
  m.loft([[-.3,.065,0,.068,.07],[-.25,.075,0,.064,.066],[-.2,.085,0,.06,.062]],cs,{pow:.75});for(let i=0;i<3;i++)m.cyl(V(.07+i*.006,-.27+i*.022,0),V(.0705+i*.006,-.264+i*.022,0),.075,.075,M_.alD,24);m.loft([[-.2,.086,0,.068,.07],[-.17,.092,0,.066,.068],[-.15,.096,0,.05,.05]],M_.al,{pow:.75});m.cyl(V(.096,-.155,0),V(.108,-.1,0),.011,.008,0xe8e4da,10);m.cyl(V(.107,-.108,0),V(.09,-.065,0),.012,.012,M_.rub,10);m.box(V(.075,-.235,.072),.05,.045,.02,cs,.2);
  m.cyl(V(.02,-.2,0),V(-.05,-.185,0),.035,.033,M_.bk,16);m.cyl(V(-.05,-.23,0),V(-.045,-.12,0),.036,.034,M_.alD,16);m.cyl(V(-.05,-.255,0),V(-.05,-.22,0),.03,.034,M_.alD,14);m.cyl(V(-.08,-.18,0),V(-.16,-.15,0),.034,.05,M_.rub,16);
  // the chamber: header, diffuser, belly, baffle cone, stinger
  m.pipe([[.125,-.245,0,.024],[.17,-.31,.012,.027],[.2,-.4,.045,.033],[.232,-.443,.08,.042],[.262,-.405,.108,.06],[.25,-.325,.124,.073],[.19,-.258,.134,.078],[.1,-.23,.14,.068],[.01,-.246,.142,.047],[-.045,-.262,.112,.03],[-.12,-.25,.062,.018],[-.24,-.235,.082,.016],[-.37,-.232,.12,.019]],M_.bkM,24);m.ring(V(.13,-.25,0),.028,.005,M_.steel,20,6);
  for(const[t,r]of[[[.2585,-.365,.117],.0665],[[.225,-.288,.129],.0762],[[.145,-.242,.137],.0735]]){const g=new THREE.TorusGeometry(r,.0016,6,30),tg=t[0]>.25?V(.1,1,.12):t[0]>.2?V(.75,.75,-.1):V(1,.3,-.05);m.add(g,M_.bk,new THREE.Matrix4().compose(V(...t),new THREE.Quaternion().setFromUnitVectors(V(0,0,1),tg.normalize()),V(1,1,1)))}
  m.pipe([[-.36,-.236,.12,.02],[-.4,-.222,.124,.042],[-.42,-.21,.125,.045],[-.655,-.058,.125,.046]],M_.ti,24);m.pipe([[-.64,-.068,.125,.0485],[-.675,-.044,.125,.0485],[-.705,-.026,.125,.041],[-.72,-.016,.125,.026]],M_.bk,24);m.pipe([[-.385,-.232,.123,.0465],[-.425,-.206,.125,.0485]],M_.bk,24);m.box(V(-.4,-.16,.105),.02,.09,.012,M_.bk,.5);
 }else{ // tall four-stroke top end, cam cover and stainless system
  m.loft([[-.3,.05,0,.075,.075],[-.2,.055,0,.075,.078],[-.17,.058,0,.09,.085],[-.09,.06,0,.09,.085]],cs,{pow:.65});m.loft([[-.09,.06,0,.086,.082],[-.055,.062,0,.08,.078],[-.035,.064,0,.05,.05]],M_.bk,{pow:.65});for(let i=0;i<4;i++)m.box(V(.05,-.285+i*.022,0),.165,.007,.16,M_.alD);
  m.pipe([[.14,-.15,0,.022],[.2,-.17,.02,.022],[.22,-.26,.07,.022],[.15,-.32,.125,.022],[.0,-.24,.15,.022],[-.15,-.18,.14,.024],[-.32,-.17,.132,.025],[-.42,-.15,.13,.026]],M_.steel,16);m.pipe([[-.42,-.15,.13,.028],[-.45,-.13,.13,.058],[-.72,.012,.128,.058]],M_.ti,22);m.pipe([[-.71,.006,.128,.06],[-.76,.032,.128,.045],[-.775,.04,.128,.03]],M_.bk,22);m.cyl(V(-.04,-.14,0),V(-.14,-.12,0),.034,.045,M_.bk,16)}
 // kickstart, shifter, brake pedal, lines
 if(two){m.pipe([[-.06,-.33,.13,.009],[-.09,-.25,.155,.009],[-.13,-.17,.165,.008]],M_.al,8);m.cyl(V(-.13,-.17,.16),V(-.13,-.165,.215),.008,.008,M_.al,8)}
 m.pipe([[-.11,-.4,-.11,.007],[-.03,-.395,-.135,.007],[.05,-.375,-.14,.007]],M_.al,8);m.cyl(V(.05,-.375,-.125),V(.05,-.375,-.17),.009,.009,M_.rub,8);m.pipe([[-.13,-.42,.12,.008],[-.03,-.415,.14,.007],[.055,-.385,.145,.007]],M_.al,8);m.box(V(.065,-.38,.15),.035,.012,.035,M_.alD);
 }
 // shock: bronze reservoir, spring
 m.cyl(V(-.21,-.36,0),V(-.17,-.02,0),.014,.016,M_.steel,12);m.cyl(V(-.19,-.2,.06),V(-.17,-.065,.06),.036,.036,M_.bronze,24);m.cyl(V(-.17,-.065,.06),V(-.167,-.045,.06),.03,.02,M_.bk,18);m.ring(V(-.164,-.03,.06),.012,.007,fin(0x2743b8,.4,.6),18,8);for(let i=0;i<9;i++)m.add(new THREE.TorusGeometry(.036,.0065,7,20),M_.steel,new THREE.Matrix4().makeRotationX(PI/2+.12).setPosition(-.207+i*.0036,-.33+i*.025,0));
 body.add(m.mesh(mt));

 /* plastics */
 const p=new Part();if(b.ev)eSkin(p,main,seat);else{
 // seat and tank run together, high at the front
 p.loft([[-.76,.07,.018,.06,.005],[-.6,.072,.034,.078,.01],[-.4,.07,.045,.085,.012],[-.2,.07,.048,.08,.012],[-.05,.095,.05,.07,.012],[.04,.128,.034,.058,.01],[.085,.15,.018,.05,.006],[.118,.163,.004,.036,.002]],seat,{axis:'x',pow:.7,seg:28});
 p.loft([[-.12,.05,.05,.075,0],[.05,.07,.07,.1,0],[.16,.1,.07,.1,0],[.26,.08,.05,.075,0],[.3,.06,.02,.04,0]],main,{axis:'x',pow:.8,seg:24});p.cyl(V(.17,.14,0),V(.175,.2,0),.036,.032,M_.bkM,22);p.pipe([[.175,.2,0,.006],[.22,.25,.01,.005],[.27,.24,.02,.004]],M_.rub,6);
 p.loft([[-1.055,.135,.003,.035,.002],[-1.0,.128,.006,.062,.004],[-.85,.105,.01,.078,.012],[-.72,.085,.014,.085,.02],[-.6,.07,.016,.085,.03]],main,{axis:'x',pow:.55,seg:28});
}
 // upper band runs from the side panel to the shroud's nose; the lower blade hooks back under an open notch
 const Su={t:[[-.18,.022,.092],[-.06,.043,.096],[.006,.074,.1],[.112,.142,.098],[.205,.124,.128],[.312,.093,.158],[.436,.045,.178]],b:[[-.18,-.0325,.099],[-.08,-.024,.104],[-.025,-.019,.108],[.1285,-.007,.128],[.205,.007,.15],[.285,.012,.176],[.434,.04,.181]]},
  Sl={t:[[.268,.03,.165],[.213,-.032,.158],[.1,-.062,.13],[.055,-.108,.118],[.15,-.117,.138],[.18,-.178,.15],[.247,-.208,.168]],b:[[.436,.045,.178],[.39,-.008,.197],[.356,-.055,.206],[.334,-.1,.208],[.318,-.14,.205],[.3,-.185,.196],[.254,-.236,.178]]};
 const Si=b.ev?ESIDE:{t:[[-.735,.068,.074],[-.62,.06,.088],[-.5,.042,.096],[-.419,.0255,.099],[-.25,.02,.1],[-.12,.034,.098],[-.045,.056,.097]],b:[[-.722,.045,.083],[-.62,-.055,.104],[-.5,-.165,.118],[-.4275,-.205,.12],[-.3,-.08,.112],[-.15,-.02,.106],[-.045,-.006,.105]]};
 if(!b.ev)for(const s of[-1,1]){
  p.patch(Su.t,Su.b,main,{side:s,crown:.012,N:44});p.patch(Sl.t,Sl.b,main,{side:s,crown:.014,N:44});
  // the blade turns inwards along its front edge and shades the radiator louvres
  p.patch(Sl.b,Sl.b.map(q=>[q[0]-.012,q[1]+.004,q[2]-.045]),main,{side:s,crown:0,N:30});p.patch(Sl.t.map(q=>[q[0]+.004,q[1]+.004,q[2]-.002]),Sl.t.map(q=>[q[0]+.012,q[1]+.01,q[2]-.022]),main,{side:s,crown:0,N:36});
  for(let i=0;i<9;i++)p.box(V(.262-i*.006,.02-i*.024,s*.128),.03,.004,.06,M_.bk,-.5);
  p.patch(Si.t,Si.b,main,{side:s,crown:.012,N:34});
  // moulded duct below the tank and the airbox cover behind it
  p.patch([[-.15,-.03,.094],[-.03,-.012,.1],[.07,.002,.108],[.172,-.004,.112]],[[-.15,-.052,.094],[-.082,-.108,.09],[.02,-.124,.09],[.088,-.064,.1]],M_.bkM,{side:s,crown:.016});p.patch([[-.419,-.2,.114],[-.33,-.1,.108],[-.267,-.046,.104],[-.156,-.02,.1]],[[-.36,-.246,.098],[-.3,-.262,.096],[-.257,-.262,.094],[-.2,-.057,.096]],M_.bkM,{side:s,crown:.006});
  p.patch([[-.5,-.05,.08],[-.35,-.03,.085],[-.15,.0,.085],[.1,.0,.085]],[[-.42,-.22,.075],[-.33,-.24,.08],[-.2,-.14,.08],[.03,-.06,.08]],M_.bk,{side:s,crown:.0});
  p.patch([[-.8,.1,.074],[-.76,.08,.08],[-.7,.06,.084]],[[-.74,-.02,.06],[-.7,-.05,.07],[-.62,-.05,.09]],main,{side:s,crown:.004})}
 if(!b.ev){p.box(V(-.33,-.05,0),.26,.16,.15,M_.bkM);p.panel([[-.44,-.18],[-.36,-.16],[-.33,-.3],[-.38,-.42],[-.41,-.42],[-.43,-.3]],0,.09,M_.bkM);
 p.loft([[-.14,-.475,.006,.09,0],[.1,-.47,.006,.09,0],[.2,-.43,.006,.075,0]],M_.bk,{axis:'x',pow:.5})}
 body.add(p.mesh(mt));
 /* swingarm */
 const swing=new THREE.Group();swing.position.set(-.17,-.355,0);const s=new Part(),D=.5525;
 for(const z of[-1,1]){s.loft([[-D-.045,0,.024,.013,0],[-D+.03,.002,.03,.014,0],[-.3,.006,.038,.015,0],[-.1,.008,.046,.018,0],[.02,.0,.034,.018,0]],M_.al,{axis:'x',pow:.45,seg:16})}
 // shift each lofted arm sideways
 {const half=s.p.length/2;for(let i=2;i<s.p.length;i+=3)s.p[i]+=i<half?-.094:.094}
 s.box(V(-.13,.004,0),.09,.07,.17,M_.al);for(const z of[-1,1]){s.cyl(V(-.13,.004,z*.1),V(-.13,.004,z*.1135),.026,.025,M_.al,24);s.ring(V(-.13,.004,z*.113),.025,.0016,M_.alD,24,6)}for(const z of[-1,1]){s.box(V(-D,0,z*.112),.07,.04,.008,M_.bk);s.cyl(V(-D,0,z*.112),V(-D,0,z*.124),.016,.015,M_.steel,6)}
 // chain: individual links on both runs, guide and slider
 for(let i=0;i<44;i++){const t=i/43;for(const[y0,y1]of[[.055,.106],[-.048,-.104]]){const x=lerp(.0,-D,t),y=lerp(y0,y1,t)-(y0<0?.02*sin(PI*t):0);s.box(V(x,y,-.0635+(i%2?.0035:-.0035)),.0125,.0095,.003,M_.chain);s.box(V(x,y,-.0635+(i%2?-.0035:.0035)),.0125,.0095,.003,M_.chain)}}
 s.box(V(-.42,-.085,-.0635),.1,.05,.03,M_.bk);s.box(V(-.08,.048,-.08),.13,.012,.05,M_.bk);
 s.panel([[-D+.07,.03],[-D+.09,-.06],[-D+.02,-.13],[-D-.06,-.11],[-D-.02,-.02]],.088,.008,M_.bkM,{bevel:.004});s.box(V(-D+.115,.05,.075),.06,.04,.04,M_.alD,.5);
 swing.add(s.mesh(mt));body.add(swing);
 /* fork, clamps, bars, controls */
 const axis=V(-sin(HEAD),cos(HEAD),0),steer=new THREE.Group();steer.position.set(HX,HY,0);body.add(steer);const A=(t,o,z)=>V(axis.x*t+axis.y*o,axis.y*t-axis.x*o,z);
 const f=new Part();for(const z of[-1,1]){f.cyl(A(.15,.022,z*.103),A(-.12,.022,z*.103),.0275,.0275,M_.bronze,22);f.cyl(A(-.12,.022,z*.103),A(-.36,.022,z*.103),.0275,.0255,M_.bronze,22);f.cyl(A(-.34,.022,z*.103),A(-.385,.022,z*.103),.0305,.0305,M_.bronze,22);f.cyl(A(.15,.022,z*.103),A(.162,.022,z*.103),.026,.024,M_.bk,18);f.cyl(A(.162,.022,z*.103),A(.17,.022,z*.103),.014,.013,z>0?M_.gold:M_.red,10);
  for(const t of[.125,-.08]){f.cyl(A(t-.019,.022,z*.103),A(t+.019,.022,z*.103),.038,.038,M_.bk,22)}}
 for(const t of[.125,-.08])f.box(A(t,.008,0),.055,.034,.2,M_.bk,HEAD);f.cyl(A(-.09,-.0,0),A(.14,0,0),.017,.017,M_.steel,12);for(const z of[-1,1])f.cyl(A(.14,-.002,z*.042),A(.178,-.002,z*.042),.017,.021,M_.bk,14);
 const bar=[[.178,-.002,0],[.178,-.002,.075],[.243,.0,.18],[.24,-.03,.24],[.232,-.052,.402]];for(const z of[-1,1]){f.pipe(bar.map(q=>[...A(q[0],q[1],q[2]*z).toArray(),q[2]<.1?.0142:.0112]),M_.bk,12);const g0=A(.2385,-.0345,z*.272),g1=A(.232,-.052,z*.402);f.cyl(g0,g1,.0165,.0165,M_.grip,16);for(let i=0;i<8;i++){const q=g0.clone().lerp(g1,(i+.5)/8);f.cyl(q.clone().add(V(0,0,-.003)),q.clone().add(V(0,0,.003)),.0182,.0182,M_.grip,14)}f.cyl(g0.clone().add(V(0,0,-z*.014)),g0,.026,.026,M_.grip,16);
  const pv=A(.236,-.004,z*.225);f.box(pv,.03,.028,.04,M_.bk,HEAD);f.pipe([[pv.x+.025,pv.y,pv.z,.006],[pv.x+.05,pv.y-.012,pv.z+z*.05,.0055],[pv.x+.052,pv.y-.02,pv.z+z*.12,.005],[pv.x+.04,pv.y-.022,pv.z+z*.175,.006]],M_.alD,8);if(z>0){f.box(pv.clone().add(V(.01,.03,-.02)),.036,.03,.05,M_.bk,.2)}
  f.pipe([[pv.x,pv.y+.01,pv.z-z*.03,.004],[pv.x+.075,pv.y+.05,z*.12,.004],[pv.x+.12,pv.y-.06,z*.06,.004],[z>0?.02:.14,-.08,z*.07,.004]],M_.rub,6)}
 f.box(A(.205,.0,0),.04,.024,.13,M_.bk,HEAD);steer.add(f.mesh(mt));
 const fp=new Part();fp.loft([[.075,-.085,.008,.052,.07],[.1,-.082,.011,.068,.085],[.2,-.078,.011,.082,.075],[.33,-.084,.01,.09,.058],[.44,-.108,.009,.087,.04],[.53,-.152,.007,.07,.024],[.592,-.208,.005,.042,.012],[.612,-.232,.003,.014,.003]].map(q=>b.ev?[.075+(q[0]-.075)*.84,q[1]+(q[0]-.075)*.02,q[2],q[3]*.84,q[4]*.9]:q),main,{axis:'x',pow:.62,seg:32,sub:6});fp.patch([[.075,-.09,-.055],[.075,-.085,0],[.075,-.09,.055]],[[.11,-.24,-.05],[.115,-.25,0],[.11,-.24,.05]],main,{crown:0});
 // number plate: curved shell with the hoop over the bars
 const plate=(o,u0,u1,v0,v1)=>{const P=[],U=[],I=[],N=12;for(let i=0;i<=N;i++)for(let k=0;k<=N;k++){const u=lerp(u0,u1,k/N),v=lerp(v0,v1,i/N),w=v<.32?lerp(.112,.137,smooth(0,1,v/.32)):lerp(.137,.062,((v-.32)/.68)**1.15),z=u*w,q=A(lerp(.2,-.055,v),.098-.05*u*u+.012*sin(PI*v)+o,z);P.push(q.x,q.y,q.z);U.push(1-k/N,1-i/N);if(i<N&&k<N){const c=i*(N+1)+k;I.push(c,c+N+1,c+1,c+1,c+N+1,c+N+2)}}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex(I);g.computeVertexNormals();return g};
 fp.add(plate(0,-1,1,0,1),main);{const st=[[.185,.088],[.232,.08],[.262,.05],[.262,.012],[.24,-.02]],T=st.map(q=>A(q[0],q[1],-.108).toArray()),B=st.map(q=>A(q[0],q[1],-.066).toArray());fp.patch(T,B,main,{crown:0});fp.patch(T.map(q=>[q[0]-.005,q[1]-.005,q[2]]),B.map(q=>[q[0]-.005,q[1]-.005,q[2]]),main,{crown:0})}steer.add(fp.mesh(mt));
 const low=new THREE.Group();steer.add(low);const lo=new Part();lo.pipe([[...A(-.1,.055,-.075).toArray(),.004],[...A(-.33,.075,-.1).toArray(),.004],[...A(-.5,.0,-.12).toArray(),.004],[...A(-.66,-.05,-.1).toArray(),.004]],M_.rub,7);for(const z of[-1,1]){lo.cyl(A(.05,.022,z*.103),A(-.76,.022,z*.103),.0215,.0215,M_.steel,18);lo.cyl(A(-.745,.022,z*.103),A(-.775,.022,z*.1),.025,.03,M_.al,18);lo.cyl(A(-.775,.022,z*.1),A(-.835,.022,z*.097),.031,.024,M_.al,18);
   const a=[],c=[];for(const t of[-.388,-.43,-.56,-.68,-.752]){const w=t<-.75?.03:t>-.4?.03:.041;a.push(A(t,.022+w,z*.1).toArray());c.push(A(t,.022-w,z*.112).toArray())}const q=a.map((v,i)=>[v[0],v[1],abs(v[2])]),r=c.map(v=>[v[0],v[1],abs(v[2])]);lo.patch(q,r,main,{side:z,crown:.036})}
 lo.box(A(-.7,-.055,-.078),.036,.1,.04,M_.alD,.42);for(const t of[-.725,-.675]){lo.cyl(A(t,-.055,-.05),A(t,-.055,-.106),.021,.021,M_.alD,16);lo.cyl(A(t,-.055,-.106),A(t,-.055,-.109),.014,.014,M_.gold,14)}lo.box(A(-.75,-.02,-.09),.03,.05,.02,M_.alD,.42);low.add(lo.mesh(mt));
 const fw=new THREE.Group(),rw=new THREE.Group(),fm=new THREE.Mesh(wheelPart(1,rim),mt),rmm=new THREE.Mesh(wheelPart(0,rim),mt);for(const w of[fm,rmm]){w.castShadow=w.receiveShadow=true;if(b.ev)w.scale.z=.82}fw.add(fm);rw.add(rmm);steer.add(fw);body.add(rw);
 /* graphics follow the panel surfaces */
 const nm=decalMat(numArt(num,'#ffffff'));for(const sd of[-1,1]){const art=b.ev?decalMat(boltArt()):decalMat(shroudArt(b,black,sd<0));
  if(b.ev){const z=new THREE.Mesh(new THREE.PlaneGeometry(.085,.085),art);z.position.set(.07,-.1,sd*.0705);if(sd<0)z.rotation.y=PI;body.add(z)}else
  for(const[q,c]of[[Su,.012],[Sl,.014]]){const me=new THREE.Mesh(planar(patchGeo(q.t,q.b,{side:sd,crown:c,off:.0016,N:44})),art);me.receiveShadow=true;body.add(me)}
  const n=new THREE.Mesh(patchGeo(Si.t,Si.b,{side:sd,crown:.012,off:.0018,u0:b.ev?.24:.2,u1:b.ev?.86:.5,v0:.06,v1:b.ev?.94:.74,N:20}),nm);n.receiveShadow=true;body.add(n);
  }
 const pl=new THREE.Mesh(plate(.0022,-.72,.72,.2,.82),nm);steer.add(pl);
 const l0=LOD;LOD=max(LOD,.62);const rd=buildRider(kit,num);LOD=l0;tilt.add(rd.g);
 return{root,tilt,body,swing,steer,low,fw,rw,fm,rm:rmm,axis,rd,num,b,hex:'#'+main.toString(16).padStart(6,'0')}}
/* ---------- Rider: tapered limbs in creased fabric, boots, gloves, full-face helmet ---------- */
function buildRider(k,num){
 const g=new THREE.Group(),r={g},mt=mat(),mk=f=>{const p=new Part();f(p);const m=p.mesh(mt);g.add(m);return m},W=.028;
 r.ua=[0,1].map(()=>mk(p=>p.loft([[-.05,0,0,.05,.052],[.0,0,0,.066,.068],[.08,.004,0,.062,.06],[.18,0,0,.055,.054],[.27,-.004,0,.05,.05],[.31,0,0,.045,.045]],(x,y,z)=>y>.05&&y<.075?k.trim:k.jersey,{wrinkle:W})));
 r.fa=[0,1].map(()=>mk(p=>{p.loft([[-.03,0,0,.04,.042],[.0,0,0,.05,.05],[.08,.004,0,.049,.047],[.18,0,0,.04,.038],[.25,0,0,.034,.032]],k.jersey,{wrinkle:W});p.loft([[.235,0,0,.034,.036],[.27,.004,0,.032,.042],[.31,.01,0,.034,.046],[.34,.022,0,.03,.045],[.355,.03,0,.018,.036]],(x,y)=>y<.262?k.trim:M_.glove,{pow:.8});p.ball(V(.05,.3,0),.03,M_.glove,.8,1.1,1.45)}));
 r.th=[0,1].map(()=>mk(p=>{p.loft([[-.07,-.01,0,.08,.075],[0,-.01,0,.1,.095],[.12,0,0,.096,.09],[.25,.004,0,.082,.078],[.36,.008,0,.074,.07],[.43,.01,0,.07,.066],[.48,.005,0,.05,.05]],(x,y)=>y>.3&&y<.33?k.trim:k.pants,{wrinkle:W*.8});p.ball(V(.045,.42,0),.056,k.pants,.75,1.35,1)}));
 r.sh=[0,1].map(()=>mk(p=>{p.loft([[-.05,0,0,.05,.05],[.0,.0,0,.066,.063],[.08,-.004,0,.064,.06],[.13,-.004,0,.062,.06]],k.pants,{wrinkle:W*.7});p.loft([[.1,-.004,0,.066,.063],[.16,-.006,0,.07,.066],[.26,-.002,0,.062,.058],[.34,.004,0,.054,.05],[.4,.012,0,.056,.05],[.44,.02,0,.055,.047]],(x,y)=>x>.03&&y>.15&&y<.36?M_.bootD:M_.boot,{pow:.8});for(const y of[.18,.24,.3,.36]){p.box(V(.012,y,.058),.075,.014,.012,M_.bootD);p.box(V(.03,y,.066),.022,.018,.008,M_.al)}
  p.loft([[-.075,.425,.036,.036],[-.03,.42,.046,.042],[.05,.432,.038,.045],[.13,.445,.026,.046],[.185,.45,.018,.038],[.2,.452,.01,.022]].map(q=>[q[0],q[1],q[2],q[3],0]),(x)=>x>.13?M_.bootD:M_.boot,{axis:'x',pow:.75});p.loft([[-.075,.472,.01,.036,0],[.06,.474,.01,.046,0],[.19,.47,.008,.036,0]],M_.bootD,{axis:'x',pow:.6})}));
 const hx=c=>'#'+(c&0xffffff).toString(16).padStart(6,'0'),jt=canvasTex(1024,512,(g,w,h)=>{const J=hx(k.jersey),Q=hx(k.trim),D=hx(k.pants==k.jersey?0x10121a:k.pants);g.fillStyle=J;g.fillRect(0,0,w,h);const S=(x,m)=>{g.save();g.translate(x,0);g.scale(m,1);g.fillStyle=Q;g.beginPath();g.moveTo(-34,h);g.quadraticCurveTo(-6,h*.62,-58,h*.24);g.lineTo(-20,h*.2);g.quadraticCurveTo(44,h*.55,26,h);g.fill();g.fillStyle=D;g.beginPath();g.moveTo(-14,h);g.quadraticCurveTo(22,h*.66,-26,h*.3);g.lineTo(12,h*.34);g.quadraticCurveTo(66,h*.6,60,h);g.fill();g.restore()};S(256,1);S(768,-1);
   g.fillStyle=Q;g.fillRect(0,h*.13,w,7);g.fillStyle=D;g.fillRect(0,h*.04,w,h*.075);
   g.fillStyle=k.num;g.textAlign='center';g.textBaseline='middle';g.font='800 176px '+FONT;g.save();g.translate(w/2,h*.44);g.scale(.8,1);g.fillText(num,0,0,250);g.restore();
   for(const x of[0,w]){g.save();g.translate(x,h*.36);g.scale(.8,1);g.font='italic 800 60px '+FONT;g.fillText('HOLESHOT',0,0,230);g.restore()}
   const R=rng(num.length*7+k.jersey%97);for(let i=0;i<70;i++){const x=R()*w,y=h*(.25+R()*.75),l=30+R()*90,a=(R()-.5)*1.1;for(const[c,o]of[['rgba(0,0,0,.13)',0],['rgba(255,255,255,.07)',5]]){g.strokeStyle=c;g.lineWidth=5+R()*6;g.lineCap='round';g.beginPath();g.moveTo(x,y+o);g.quadraticCurveTo(x+cos(a)*l*.5,y+o+sin(a)*l*.5+10,x+cos(a)*l,y+o+sin(a)*l);g.stroke()}}});jt.wrapS=THREE.RepeatWrapping;
 const uvw=ge=>{const p=ge.attributes.position,u=new Float32Array(p.count*2);for(let t=0;t<p.count;t+=3){const a=[0,1,2].map(j=>atan2(p.getZ(t+j),-p.getX(t+j))/TAU+.5),mx=max(...a);for(let j=0;j<3;j++){u[(t+j)*2]=a[j]+(mx-a[j]>.5?1:0);u[(t+j)*2+1]=clamp((p.getY(t+j)+.06)/.58,0,1)}}ge.setAttribute('uv',new THREE.BufferAttribute(u,2))};
 r.to=mk(p=>p.loft([[-.13,0,0,.085,.1],[-.06,-.01,0,.118,.15],[.02,-.01,0,.118,.162],[.1,-.002,0,.108,.15],[.2,.0,0,.112,.152],[.3,-.002,0,.122,.172],[.38,-.004,0,.118,.186],[.44,-.004,0,.098,.17],[.485,0,0,.072,.11],[.52,.008,0,.058,.066],[.58,.02,0,.052,.056]],(x,y,z)=>y<.02?k.pants:y>.5?M_.glove:abs(z)>.135&&y<.3?k.trim:k.jersey,{wrinkle:.02,seg:30,pow:.92}));
 {const p=new Part();p.loft([[-.065,-.01,0,.131,.164],[.0,-.01,0,.128,.171],[.09,-.002,0,.115,.158],[.2,.0,0,.1165,.1565],[.3,-.002,0,.126,.176],[.38,-.004,0,.1195,.1875],[.44,-.004,0,.0995,.1715],[.485,0,0,.0735,.1115],[.51,.004,0,.063,.08]],0xffffff,{wrinkle:.02,seg:36,pow:.92,sub:5});const g=p.mesh(null).geometry;uvw(g);const m=new THREE.Mesh(g,coat(new THREE.MeshStandardMaterial({map:jt,side:THREE.DoubleSide}),false,.87));m.castShadow=m.receiveShadow=true;r.to.add(m)}
 r.he=mk(p=>{ // shell, chin bar, eyeport, goggles, peak
  const L=k.lid;p.loft([[-.135,-.01,0,.06,.062],[-.12,-.006,0,.095,.09],[-.07,-.004,0,.12,.108],[0,-.006,0,.136,.12],[.06,-.012,0,.13,.114],[.105,-.02,0,.1,.09],[.135,-.026,0,.05,.045]],L,{pow:.92,seg:32});
  p.loft([[-.01,-.072,.062,.119,0],[.05,-.076,.056,.115,0],[.1,-.083,.048,.1,0],[.14,-.09,.041,.077,0],[.17,-.095,.032,.05,0],[.183,-.097,.02,.028,0]],L,{axis:'x',pow:.7,seg:28});p.loft([[.06,-.05,.012,.112,0],[.11,-.052,.012,.094,0],[.145,-.054,.01,.07,0]],k.trim,{axis:'x',pow:.7,seg:24});for(const z of[-1,1]){p.box(V(.165,-.09,z*.038),.02,.018,.026,M_.bk,0,z*.5);p.box(V(.02,-.055,z*.108),.11,.02,.012,k.trim,-.15)}p.box(V(.188,-.09,0),.012,.024,.036,M_.bk);
  p.loft([[.06,.004,.052,.104,0],[.1,.002,.054,.098,0],[.128,0,.05,.084,0]],M_.bk,{axis:'x',pow:.6,seg:26});p.loft([[.115,.002,.043,.088,0],[.134,.0,.04,.076,0],[.146,-.001,.03,.052,0]],M_.lens,{axis:'x',pow:.62,seg:26});p.loft([[-.016,-.006,0,.1385,.1225],[.02,-.008,0,.138,.122]],k.trim,{pow:.92,seg:32,sub:1});p.loft([[-.15,-.004,0,.07,.075],[-.125,-.004,0,.092,.09],[-.108,-.004,0,.09,.088]],M_.glove,{seg:26});for(const z of[-1,1]){p.box(V(-.125,.05,z*.045),.02,.022,.03,M_.bk,.3);p.box(V(-.118,-.05,z*.04),.02,.018,.04,M_.bk,-.2);p.box(V(.07,.1,z*.05),.05,.012,.022,M_.bk,-.45)}
  p.loft([[-.02,.118,.012,.07,.012],[.08,.122,.012,.088,.018],[.18,.108,.009,.086,.018],[.27,.082,.005,.07,.014],[.285,.077,.003,.05,.008]],L==0xeeeeed?k.jersey:L,{axis:'x',pow:.55,seg:24});for(const z of[-1,1])p.box(V(.2,.112,z*.034),.1,.004,.014,k.trim,-.27)});
 return r}
const _d=V(0,0,0),_x=V(0,0,0),_z=V(0,0,0),_m=new THREE.Matrix4(),_j=V(0,0,0),_a=V(0,0,0);
function aim(mesh,a,b,front){_d.copy(b).sub(a).normalize();_z.crossVectors(front,_d).normalize();_x.crossVectors(_d,_z);_m.makeBasis(_x,_d,_z);mesh.quaternion.setFromRotationMatrix(_m);mesh.position.copy(a)}
function limb(m1,m2,a,b,l1,l2,pole,front){const d=b.clone().sub(a),D=min(d.length(),(l1+l2)*.998);d.normalize();const k=(D*D+l1*l1-l2*l2)/(2*D),h=sqrt(max(0,l1*l1-k*k)),q=pole.clone().addScaledVector(d,-pole.dot(d)).normalize();_j.copy(a).addScaledVector(d,k).addScaledVector(q,h);aim(m1,a,_j,front);aim(m2,_j,a.clone().addScaledVector(d,D),front)}
function poseBike(k,b,dt,fp){
 k.root.position.set(b.x,b.y,b.z);k.root.rotation.set(0,b.psi,b.th,'YZX');
 k.air=(k.air||0)+((b.crash?.3:b.gr||b.gf?0:1)-(k.air||0))*min(1,6*dt);const pv=-.76*(1-k.air),c=cos(b.phi),s=sin(b.phi);k.tilt.rotation.x=b.phi;k.tilt.position.set(0,pv-pv*c,-pv*s);
 k.cr=lerp(k.cr??b.cr,b.cr,min(1,40*dt));k.cf=lerp(k.cf??b.cf,b.cf,min(1,40*dt));
 const ry=WY+k.cr;k.rw.position.set(-WX,ry,0);k.rm.rotation.z=b.sr;k.swing.rotation.z=atan2(-(ry+.355),.5525);
 k.st=lerp(k.st||0,-b.steer*lerp(clamp(5/max(4,abs(b.vf||0)),.1,.5),.2,k.air)+(b.sideSlip>1.2&&b.gr?b.steer*clamp(b.sideSlip*.09,0,.4):0),min(1,12*dt));k.steer.quaternion.setFromAxisAngle(k.axis,k.st);
 const T0=k.cf*1.127;k.low.position.set(k.axis.x*T0,k.axis.y*T0,0);k.fw.position.set(WX-HX+k.axis.x*T0,WY-HY+k.axis.y*T0,0);k.fm.rotation.z=b.sf;
 // engine shake at idle and on the gas
 const vib=b.crash||k.b.ev?0:(.0006+.0007*(b.in?.g||0));k.body.position.set((Math.random()-.5)*vib,(Math.random()-.5)*vib,0);
 const r=k.rd;r.g.visible=true;
 if(b.crash&&b.body){const q=b.body;if(r.g.parent!==k.root.parent)k.root.parent.attach(r.g);r.g.rotation.set(sin(q.a*.4)*.6,b.psi,q.a,'YZX');r.g.position.set(.05,-.38,0).applyQuaternion(r.g.quaternion).add(_a.set(q.x,q.y+.1,q.z))}
 else{if(r.g.parent!==k.tilt)k.tilt.add(r.g);r.g.position.set(0,0,0);r.g.rotation.set(0,0,0)}
 const on=k.air<.5,turn=abs(b.steer),spd=abs(b.vf||0),sitT=on&&!b.crash?smooth(.35,.8,turn)*smooth(2,6,spd)+smooth(2.5,.5,spd):0;k.sit=lerp(k.sit||0,min(1,sitT),min(1,6*dt));
 {const h=min(dt,.034),w=17,e=clamp((b.cr+b.cf)/2-.08,-.05,.25)*1.05-.05*k.air-(k.abs||0);k.av=(k.av||0)+(e*w*w-1.7*w*(k.av||0))*h;k.abs=clamp((k.abs||0)+k.av*h,-.09,.27)}
 // the body answers acceleration and braking: forward on the gas, back on the brakes
 const push=clamp((b.in?.g||0)*.35-(b.in?.b||0)*.7,-.7,.35)*(1-k.air);k.ln=lerp(k.ln||0,clamp(b.lean+push,-1,1),min(1,6*dt));
 const S=k.sit,ln=k.ln,ab=k.abs,cr=b.crash?.35:0,hip=V(lerp(-.3+ln*.13,-.12+ln*.07,S),lerp(.36-ab-abs(ln)*.03,.235,S)-cr*.3,-b.phi*lerp(.17,.05,S)*lerp(1,-.6,k.air)),ch=V(lerp(.08+ln*.14,.04+ln*.12,S),lerp(.715-ab*.8-max(0,ln)*.07,.7,S)-cr*.5,hip.z*1.25),F=V(1,0,0),tor=ch.clone().sub(hip).normalize();
 aim(r.to,hip,ch,F);const sho=hip.clone().addScaledVector(tor,.41),neck=hip.clone().addScaledVector(tor,.59);
 r.he.position.copy(neck).add(V(.045,.068,0));r.he.rotation.set(-b.phi*(b.crash?0:.55),clamp(-b.steer*.4,-.45,.45),clamp(-b.th*.4,-.45,.45)+.03,'YZX');
 for(const i of[0,1]){const z=i?1:-1,hb=A2(k,.243,-.055,z*.335);limb(r.ua[i],r.fa[i],V(sho.x,sho.y,sho.z+z*.165),b.crash?V(.45,.6-i*.35,z*.45):hb,.3,.3,V(-.4,lerp(.2,z*b.steer>0?-.05:.3,turn),z*.85),F);
  const foot=b.crash?V(-.35+i*.3,-.5,z*.25):V(-.17,-.41,z*.185),out=on&&!b.crash&&z*b.steer>.55&&spd>3?S:0;k['lg'+i]=lerp(k['lg'+i]||0,out,min(1,8*dt));foot.lerp(V(.4,-.5,z*.42),k['lg'+i]);
  limb(r.th[i],r.sh[i],V(hip.x,hip.y-.04,hip.z+z*.085),foot.add(V(-.01,.055,0)),.43,.43,V(1,.25,z*.22),F)}
 r.he.visible=!fp;r.to.visible=!fp;k.head=neck}
function A2(k,t,o,z){const a=k.axis;_a.set(a.x*t+a.y*o,a.y*t-a.x*o,z).applyQuaternion(k.steer.quaternion);return V(HX+_a.x,HY+_a.y,_a.z)}
