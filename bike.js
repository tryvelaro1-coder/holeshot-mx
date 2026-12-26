/* Bikes and riders. Faces +X, Y up, right side is +Z, origin at the centre of mass. */
/* phones and tablets draw a lighter scene. LOD scales how finely parts are cut */
const TOUCH=/[?&]lite/.test(location.search)||matchMedia('(pointer:coarse)').matches||/Mac/.test(navigator.platform)&&navigator.maxTouchPoints>1;
/* computers draw the light scene too, only sharper, unless High graphics is picked in Options */
const HIGH=(()=>{try{return localStorage.getItem('holeshot.gfx')=='"high"'}catch{return false}})(),LITE=TOUCH||!HIGH;let LOD=1;
const cutN=(n,lo=4)=>LOD<.1?lo<3?1:max(3,round(lo*.62)):max(lo,round(n*LOD));
const V=(x,y,z)=>new THREE.Vector3(x,y,z);
const RM={}; // surface finish per colour: [roughness, metalness]; plastics fall back to a satin gloss
const fin=(hex,r,m)=>{RM[hex]=[r,m];return hex};
const M_={al:fin(0xb9bcc0,.38,.85),alD:fin(0x8d9196,.5,.8),steel:fin(0xc8cbd0,.24,.95),case:fin(0x909295,.55,.62),bk:fin(0x18191b,.5,.05),bkM:fin(0x26272a,.62,.05),rub:fin(0x212123,.95,0),knob:fin(0x29292b,.95,0),bronze:fin(0xa8966f,.27,.82),chain:fin(0x9a8a5a,.4,.9),grip:fin(0x101011,.95,0),guard:fin(0x1c2947,.38,.0),disc:fin(0xb0b3b7,.3,.95),gold:fin(0xb8973e,.3,.9),ti:fin(0x85837f,.42,.85),glove:fin(0x1a1b1f,.9,0),boot:fin(0xe9e9e7,.5,0),bootD:fin(0x1b1c20,.6,0),hel:fin(0x15161a,.3,0),lens:fin(0x3a63c8,.06,.9),red:fin(0xa81f1f,.4,.5)};
class Part{
 constructor(){this.p=[];this.n=[];this.c=[];this.r=[]}
 add(g,color,m){if(m)g.applyMatrix4(m);const q=g.index?g.toNonIndexed():g,a=q.attributes,c=new THREE.Color(),f=typeof color=='function';if(!f)c.set(color);let rm=RM[color]||[.34,0];
  const G=this.q||3,at0=this.p.length;for(let i=0;i<a.position.count;i++){if(f&&!color.rm){const t=floor(i/G)*G,n=min(G,a.position.count-t),av=w=>{let s=0;for(let j=0;j<n;j++)s+=a.position[w](t+j);return s/n},h=color(av('getX'),av('getY'),av('getZ'));c.set(h);rm=RM[h]||[.34,0]}
   if(f&&color.rm){c.copy(color(a.position.getX(i),a.position.getY(i),a.position.getZ(i)));rm=color.rm}
   this.p.push(a.position.getX(i),a.position.getY(i),a.position.getZ(i));this.n.push(a.normal.getX(i),a.normal.getY(i),a.normal.getZ(i));this.c.push(c.r,c.g,c.b);this.r.push(rm[0],rm[1])}if(this.u)this.print(at0);return this}
 /* where each corner sits on the printed sheet. parts without a print point at its white patch */
 print(s){const p=this.p,R=this.reg;for(let i=s;i<p.length;i+=9){if(!this.tex){for(let j=0;j<3;j++)this.u.push(...PRW);continue}const q=[0,3,6].map(j=>this.tex(p[i+j],p[i+j+1],p[i+j+2])),m=max(q[0][0],q[1][0],q[2][0]);for(const[a,b]of q){const w=m-a>.5?this.wide?a+1:1:a;this.u.push(this.wide?w:(R[0]+2+w*(R[2]-4))/1024,1-(R[1]+2+b*(R[3]-4))/1024)}}}
 cyl(a,b,r1,r2,color,seg=12){seg=cutN(seg,4);const d=b.clone().sub(a),l=d.length(),g=new THREE.CylinderGeometry(r2,r1,l,seg);return this.add(g,color,new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(.5),new THREE.Quaternion().setFromUnitVectors(V(0,1,0),d.normalize()),V(1,1,1)))}
 ball(p,r,color,sx=1,sy=1,sz=1,rz=0){if(LOD<.1&&r<.045)return this;return this.add(new THREE.SphereGeometry(r,cutN(20,8),LOD<.1?3:cutN(14,6)),color,new THREE.Matrix4().compose(p,new THREE.Quaternion().setFromEuler(new THREE.Euler(0,0,rz)),V(sx,sy,sz)))}
 box(p,x,y,z,color,rz=0,ry=0){return this.add(new THREE.BoxGeometry(x,y,z),color,new THREE.Matrix4().compose(p,new THREE.Quaternion().setFromEuler(new THREE.Euler(0,ry,rz)),V(1,1,1)))}
 ring(p,R,r,color,seg=36,t=8){return this.add(new THREE.TorusGeometry(R,r,cutN(t,4),cutN(seg,10)),color,new THREE.Matrix4().setPosition(p))}
 panel(pts,z,depth,color,o={}){const s=new THREE.Shape(),n=pts.length,mid=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2];s.moveTo(...mid(pts[n-1],pts[0]));for(let i=0;i<n;i++)s.quadraticCurveTo(...pts[i],...mid(pts[i],pts[(i+1)%n]));s.closePath();const b=o.bevel??.01,g=new THREE.ExtrudeGeometry(s,{depth,bevelEnabled:b>0,bevelSize:b,bevelThickness:b,bevelSegments:cutN(3,1),curveSegments:cutN(8,3)});g.translate(0,0,-depth/2);return this.add(g,color,new THREE.Matrix4().setPosition(0,0,z))}
 pipe(a,color,seg=16){seg=cutN(seg,5);const c=new THREE.CatmullRomCurve3(a.map(q=>V(q[0],q[1],q[2]))),K=(a.length-1)*cutN(8,3),P=[],I=[];c.getTangentAt=(t,o)=>c.getTangent(t,o);const fr=c.computeFrenetFrames(K,false);for(let i=0;i<=K;i++){const t=i/K,p=c.getPoint(t),u=t*(a.length-1),j=min(a.length-2,floor(u)),f=u-j,k=f*f*(3-2*f),r=a[j][3]*(1-k)+a[j+1][3]*k,ti=i;for(let s=0;s<seg;s++){const w=s/seg*TAU,q=p.clone().addScaledVector(fr.normals[ti],cos(w)*r).addScaledVector(fr.binormals[ti],sin(w)*r);P.push(q.x,q.y,q.z);if(i<K){const A=i*seg+s,B=i*seg+(s+1)%seg;I.push(A,B,A+seg,B,B+seg,A+seg)}}}return this.tri(P,I,color)}
 tri(P,I,color){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();return this.add(g,color)}
 /* loft of rounded cross-sections. axis y: ring [y, cx, cz, rx, rz]. axis x: ring [x, y, halfHeight, halfWidth, droop] */
 loft(R,color,o={}){const S=cutN(o.seg||20,8),e=o.pow||1,P=[],I=[],sg=(v,k)=>sign(v)*abs(v)**k,sub=cutN(o.sub||4,2),L=[];for(let i=0;i<R.length-1;i++)for(let k=0;k<sub;k++){const t=k/sub,a=R[max(0,i-1)],b=R[i],c=R[i+1],d=R[min(R.length-1,i+2)];L.push(b.map((_,j)=>.5*(2*b[j]+(c[j]-a[j])*t+(2*a[j]-5*b[j]+4*c[j]-d[j])*t*t+(3*b[j]-a[j]-3*c[j]+d[j])*t**3)))}L.push(R[R.length-1]);
  L.forEach((q,i)=>{for(let s=0;s<S;s++){const w=s/S*TAU,cw=sg(cos(w),e),sw=sg(sin(w),e),wr=o.wrinkle?1+o.wrinkle*(sin(q[0]*62+cw*3)*.5+sin(q[0]*105+sw*5+1)*.35+sin(w*3+q[0]*30)*.3):1;if(o.axis=='x')P.push(q[0],q[1]+cw*q[2]-(q[4]||0)*sw*sw,sw*q[3]);else P.push(q[1]+cw*q[3]*wr,q[0],q[2]+sw*q[4]*wr);if(i<L.length-1){const A=i*S+s,B=i*S+(s+1)%S;o.axis=='x'?I.push(A,B,A+S,B,B+S,A+S):I.push(A,A+S,B,B,A+S,B+S)}}});
  for(const[i,f]of[[0,0],[L.length-1,1]]){const q=L[i],c=P.length/3;o.axis=='x'?P.push(q[0],q[1]-(q[4]||0)*.4,0):P.push(q[1],q[0],q[2]);for(let s=0;s<S;s++){const A=i*S+s,B=i*S+(s+1)%S;(f^(o.axis=='x'))?I.push(A,c,B):I.push(A,B,c)}}this.q=6;this.tri(P,I,color);this.q=0;return this}
 patch(top,bot,color,o={}){return this.add(patchGeo(top,bot,o),color)}
 mesh(mat){const g=new THREE.BufferGeometry();for(const[n,a,s]of[['position',this.p,3],['normal',this.n,3],['color',this.c,3],['rm',this.r,2]])g.setAttribute(n,new THREE.Float32BufferAttribute(a,s));if(this.u)g.setAttribute('uv',new THREE.Float32BufferAttribute(this.u,2));const m=new THREE.Mesh(g,mat);m.castShadow=m.receiveShadow=true;return m}
}
/* a moulded panel stretched between an upper and a lower edge, bulging outwards. side -1 mirrors it */
function patchGeo(top,bot,{crown=.02,side=1,off=0,u0=0,u1=1,v0=0,v1=1,N=18,K=8}={}){N=cutN(N,6);K=cutN(K,4);
 const A=new THREE.CatmullRomCurve3(top.map(p=>V(...p))),B=new THREE.CatmullRomCurve3(bot.map(p=>V(...p))),P=[],U=[],I=[];
 for(let i=0;i<=N;i++){const u=lerp(u0,u1,i/N),a=A.getPoint(u),b=B.getPoint(u);for(let k=0;k<=K;k++){const v=lerp(v0,v1,k/K),q=a.clone().lerp(b,v);P.push(q.x,q.y,(q.z+(crown.call?crown(u,v):crown*sin(PI*v)*(.55+.45*sin(PI*u)))+off)*side);U.push(side>0?i/N:1-i/N,1-k/K);if(i<N&&k<K){const c=i*(K+1)+k;side>0?I.push(c,c+1,c+K+1,c+1,c+K+2,c+K+1):I.push(c,c+K+1,c+1,c+1,c+K+1,c+K+2)}}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex(I);g.computeVertexNormals();return g}

/* panels that wear the printed sheet. Each has a rolled edge, so it reads as moulded plastic and not paper */
class Skin{constructor(){this.p=[];this.n=[];this.u=[]}
 tri3(g,uv){const q=g.index?g.toNonIndexed():g,P=q.attributes.position,N=q.attributes.normal;for(let i=0;i<P.count;i++){const x=P.getX(i),y=P.getY(i),z=P.getZ(i),u=uv(x,y,z,N.getX(i),N.getY(i),N.getZ(i));this.p.push(x,y,z);this.n.push(N.getX(i),N.getY(i),N.getZ(i));this.u.push(u[0],u[1])}return this.face()}
 face(){const p=this.p,n=this.n,u=this.u;for(let i=this.f||0;i<p.length;i+=9){const ax=p[i+3]-p[i],ay=p[i+4]-p[i+1],az=p[i+5]-p[i+2],bx=p[i+6]-p[i],by=p[i+7]-p[i+1],bz=p[i+8]-p[i+2];if((ay*bz-az*by)*(n[i]+n[i+3]+n[i+6])+(az*bx-ax*bz)*(n[i+1]+n[i+4]+n[i+7])+(ax*by-ay*bx)*(n[i+2]+n[i+5]+n[i+8])<0){for(let k=0;k<3;k++){[p[i+3+k],p[i+6+k]]=[p[i+6+k],p[i+3+k]];[n[i+3+k],n[i+6+k]]=[n[i+6+k],n[i+3+k]]}const a=i/9*6;for(let k=0;k<2;k++)[u[a+2+k],u[a+4+k]]=[u[a+4+k],u[a+2+k]]}}this.f=p.length;return this}
 part(p,uv){for(let i=0;i<p.p.length;i+=3){const u=uv(p.p[i],p.p[i+1],p.p[i+2],p.n[i],p.n[i+1],p.n[i+2]);this.p.push(p.p[i],p.p[i+1],p.p[i+2]);this.n.push(p.n[i],p.n[i+1],p.n[i+2]);this.u.push(u[0],u[1])}return this.face()}
 shell(top,bot,uv,o={}){const N=o.N||26,K=o.K||10,g=patchGeo(top,bot,{...o,N,K}),P=g.attributes.position,n=cutN(N,6),k=cutN(K,4),s=o.side||1,h=o.hem??.012,id=(i,j)=>i*(k+1)+j,L=[];this.tri3(g,uv);if(!h)return this;
  for(let i=0;i<=n;i++)L.push(id(i,0));for(let j=1;j<=k;j++)L.push(id(n,j));for(let i=n-1;i>=0;i--)L.push(id(i,k));for(let j=k-1;j>=0;j--)L.push(id(0,j));
  let cx=0,cy=0;for(const i of L){cx+=P.getX(i);cy+=P.getY(i)}cx/=L.length;cy/=L.length;const V3=[],I=[];L.forEach((i,j)=>{const x=P.getX(i),y=P.getY(i),z=P.getZ(i),d=hypot(cx-x,cy-y)||1,ix=(cx-x)/d,iy=(cy-y)/d;V3.push(x,y,z, x-ix*.0008,y-iy*.0008,z-s*h*.35, x+ix*.003,y+iy*.003,z-s*h);if(j<L.length-1)for(const m of[0,1]){const A=j*3+m,B=A+3;I.push(A,B,A+1,B,B+1,A+1)}});
  const e=new THREE.BufferGeometry();e.setAttribute('position',new THREE.Float32BufferAttribute(V3,3));e.setIndex(I);e.computeVertexNormals();const E=e.attributes.normal,Q=e.attributes.position;for(let i=0;i<Q.count;i++)if(E.getX(i)*(Q.getX(i)-cx)+E.getY(i)*(Q.getY(i)-cy)<0)E.setXYZ(i,-E.getX(i),-E.getY(i),-E.getZ(i));return this.tri3(e,uv)}
 mesh(mat){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(this.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(this.n,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(this.u,2));g.setAttribute('color',new THREE.Float32BufferAttribute(new Float32Array(this.p.length).fill(1),3));const m=new THREE.Mesh(g,mat);m.castShadow=m.receiveShadow=true;return m}}
/* shade the gaps: mark where the machine is solid on a coarse grid, then see how much sky each point can find past it */
const shades=new Map();
function shadeIn(list,key){key+=list.map(q=>q[0].geometry.attributes.position.count).join();const old=shades.get(key);if(old){list.forEach(([m],n)=>{const c=m.geometry.attributes.color.array,f=old[n];for(let i=0;i<f.length;i++){const o=f[i]/255;c[i*3]*=o;c[i*3+1]*=o;c[i*3+2]*=o}});return}const keepF=[];
 const C=.02,X0=-1.15,Y0=-.95,Z0=-.45,NX=100,NY=80,NZ=46,G=new Uint8Array(NX*NY*NZ),ix=(x,y,z)=>{const i=floor((x-X0)/C),j=floor((y-Y0)/C),k=floor((z-Z0)/C);return i<0||j<0||k<0||i>=NX||j>=NY||k>=NZ?-1:i+NX*(j+NY*k)};
 for(const[m,ox,oy]of list){const p=m.geometry.attributes.position.array;for(let i=0;i<p.length;i+=9){const d=max(abs(p[i]-p[i+3])+abs(p[i+1]-p[i+4])+abs(p[i+2]-p[i+5]),abs(p[i]-p[i+6])+abs(p[i+1]-p[i+7])+abs(p[i+2]-p[i+8])),n=clamp(Math.ceil(d/C),1,14);for(let a=0;a<=n;a++)for(let b=0;b<=n-a;b++){const u=a/n,v=b/n,w=1-u-v,q=ix(p[i]*w+p[i+3]*u+p[i+6]*v+ox,p[i+1]*w+p[i+4]*u+p[i+7]*v+oy,p[i+2]*w+p[i+5]*u+p[i+8]*v);if(q>=0)G[q]=1}}}
 const D=[];for(let i=0;i<22;i++){const y=1-2*(i+.5)/22,r=sqrt(1-y*y),a=i*2.39996;D.push([cos(a)*r,y,sin(a)*r])}const memo=new Map();
 for(const[m,ox,oy]of list){const F=new Uint8Array(m.geometry.attributes.position.count);keepF.push(F);const p=m.geometry.attributes.position.array,nn=m.geometry.attributes.normal.array,c=m.geometry.attributes.color;for(let i=0;i<p.length;i+=3){const x=p[i]+ox,y=p[i+1]+oy,z=p[i+2],a=nn[i],b=nn[i+1],e=nn[i+2],k3=(((round((x+2)*90)*400+round((y+2)*90))*400+round((z+2)*90))*216)+(round(a*2.4)+3)*36+(round(b*2.4)+3)*6+round(e*2.4)+3;let o=memo.get(k3);if(o===undefined){let hit=0,all=0;for(const[dx,dy,dz]of D){const w=dx*a+dy*b+dz*e;if(w<.12)continue;const W=w*(1.25+dy*.75);all+=W;for(let t=2;t<11;t++){const l=t*C*1.05,q=ix(x+a*.012+dx*l,y+b*.012+dy*l,z+e*.012+dz*l);if(q<0)break;if(G[q]){hit+=W*(1-t/14);break}}}o=1-.86*min(1,hit/(all||1)*1.12);memo.set(k3,o)}F[i/3]=round(o*255);c.setXYZ(i/3,c.getX(i/3)*o,c.getY(i/3)*o,c.getZ(i/3)*o)}}shades.set(key,keepF)}
/* one material for every part: finish comes from the vertex data, and mud builds up as you ride */
const MUD={value:0},MUDC={value:new THREE.Color(0x5a3c26)};
/* a small block of ready-made noise: one look-up instead of a page of sums for every dot of every bike */
const NZ3={value:(()=>{const n=32,a=new Uint8Array(n*n*n),r=rng(17);for(let i=0;i<a.length;i++)a[i]=r()*256;const t=new THREE.Data3DTexture(a,n,n,n);t.format=THREE.RedFormat;t.minFilter=t.magFilter=THREE.LinearFilter;t.wrapS=t.wrapT=t.wrapR=THREE.RepeatWrapping;t.unpackAlignment=1;t.needsUpdate=true;return t})()};
function coat(mat,vert,ro=.27,back){if(LITE)mat.defines={...mat.defines,LITE:1};mat.customProgramCacheKey=()=>"coat"+!!vert+ro+!!back+!!mat.userData.still+!!mat.transparent;mat.onBeforeCompile=s=>{s.uniforms.mud=MUD;s.uniforms.mudC=MUDC;s.uniforms.tN3=NZ3;
 if(!s.instancing)s.fragmentShader='#define BIKE\n'+(mat.userData.still?'':'#define MUDDY\n')+s.fragmentShader;
 s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+(vert?'attribute vec2 rm;':'')+'varying vec2 vRM;varying vec3 vOP;').replace('#include <begin_vertex>','#include <begin_vertex>\nvOP=position;vRM='+(vert?'rm':`vec2(${ro},0.)`)+';');
 s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
 varying vec2 vRM;varying vec3 vOP;uniform mat3 normalMatrix;uniform float mud;uniform vec3 mudC;uniform mediump sampler3D tN3;
 float h31(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
 float n31(vec3 x){vec3 i=floor(x),f=x-i;f=f*f*(3.-2.*f);return texture(tN3,(i+f+.5)/32.).r;}
 float n32(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
 // creases in cloth. right in front of the eye they are worked out exactly, further off the ready-made noise will do
 float crs(vec3 p,bool nr){vec3 q=p*vec3(8.,25.,8.);q.y+=2.6*n31(p*vec3(9.,5.,9.))+dot(p.xz,vec2(9.,7.));float a=nr?n32(q):n31(q),b=nr?n32(q*1.9+7.):n31(q*1.9+7.);a=1.-abs(a*2.-1.);b=1.-abs(b*2.-1.);return a*a*.62+b*b*.3+(nr?.06*n32(p*260.):.03);}`)
 .replace('#include <color_fragment>',`#include <color_fragment>
 ${back?'if(!gl_FrontFacing)diffuseColor.rgb=vec3(.011);':''}
 if(vRM.x<.07){float f=abs(dot(normalize(vNormal),normalize(vViewPosition)));diffuseColor.rgb=mix(vec3(.62,.2,.05),mix(vec3(.34,.05,.3),vec3(.02,.09,.36),smoothstep(.5,.95,f)),smoothstep(.1,.6,f));}
 float mk=0.;
 #ifdef MUDDY
 if(mud>.001)mk=n31(vOP*9.)*.5+n31(vOP*31.)*.32+n31(vOP*90.)*.22;
 #ifdef LITE
 if(mud>.001)mk=smoothstep(.98-mud*.62,1.04-mud*.4,mk+.1*mud);
 #else
 // mud climbs from below: a caked layer, thrown specks above it and a film of dry dust over everything
 float lo=clamp(.4-vOP.y*1.1,0.,1.),dm=.06+.34*mud,fl=.62;if(mud>.001){mk=smoothstep(1.-mud*(.4+.36*lo),1.05-mud*(.24+.24*lo),mk+.1*mud);
 mk=max(mk,smoothstep(0.,.07,n31(vOP*150.)*.72+n31(vOP*47.+3.)*.5-(1.13-mud*(.2+.26*lo)))*.9);fl=.35+.65*n31(vOP*vec3(13.,21.,13.));}
 diffuseColor.rgb=mix(diffuseColor.rgb,mudC*1.35+.02,dm*(.25+.75*lo)*fl*(1.-smoothstep(.0,.07,.07-vRM.x)));
 #endif
 if(mk>0.)diffuseColor.rgb=mix(diffuseColor.rgb,mudC*(.7+.5*n31(vOP*60.)),mk*.92);
 #endif`)
 .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(vRM.x,.96,mk);').replace('#include <metalnessmap_fragment>','float metalnessFactor=vRM.y*(1.-mk);')
 .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
 #ifndef LITE
 {float cl=smoothstep(.84,.88,vRM.x)*(1.-smoothstep(.885,.9,vRM.x))+.45*mk,vd=length(vViewPosition),hc=0.;bool cr=cl>.01&&vd<9.;if(cr){float a=crs(vOP,vd<2.2);hc=a*cl*.006*(1.-smoothstep(5.,9.,vd));diffuseColor.rgb*=mix(1.,.8+.34*a,cl);}
  vec3 sx=-dFdx(vViewPosition),sy=-dFdy(vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx);float dt=dot(sx,r1),hx=dFdx(hc),hy=dFdy(hc);if(cr)normal=normalize(abs(dt)*normal-sign(dt)*(hx*r1+hy*r2));}
 #endif`)
 .replace('#include <opaque_fragment>',mat.transparent||mat.userData.still?'#include <opaque_fragment>':`#include <opaque_fragment>
#ifdef BIKE
 gl_FragColor.a=0.;
#endif`)
 .replace('#include <lights_physical_fragment>',`#include <lights_physical_fragment>
 #ifdef USE_CLEARCOAT
 material.clearcoat*=(1.-smoothstep(.28,.36,vRM.x))*(1.-vRM.y)*(1.-mk);
 #endif`)};return mat}
const gloss=o=>LITE?new THREE.MeshStandardMaterial(o):new THREE.MeshPhysicalMaterial({clearcoat:.32,clearcoatRoughness:.16,...o});
let MAT,MATW,MATB;const mat=()=>MAT??=coat(gloss({vertexColors:true,side:THREE.DoubleSide,envMapIntensity:.8}),true),wmat=()=>MATW??=coat(gloss({vertexColors:true,side:THREE.DoubleSide,envMapIntensity:.8,userData:{still:1}}),true),bmat=()=>MATB??=coat(gloss({vertexColors:true,side:THREE.DoubleSide,envMapIntensity:.8,transparent:true,depthWrite:false}),true);

/* ---------- The machines. Curves are torque against thousands of rpm, top is speed in each gear at rated rpm ---------- */
const BIKES=[
{id:'k250',make:'Kestrel',name:'KR\u00a0250',info:'250 two-stroke, 5-\u2060speed',stroke:2,cc:250,pow:205,rated:9,limit:10.2,idle:1.6,top:[11,15,19.5,24.5,30.5],curve:[[0,.35],[3,.5],[4.5,.62],[6,.86],[7.2,1.04],[8.6,1],[9.3,.75],[10.2,0]],main:0xe04a0c,seat:0x17181b,tag:'KR',tag2:'250',c1:'#ffffff',c2:'#15161a',acc:'#ffffff',gfx:'blade',frame:'tube',fc:0x1d1e22,fork:0x202227,hub:0xe04a0c,rim:0x17181b,pipe:'raw',cov:0x55585d,trim:0xe04a0c},
{id:'v250',make:'Vanta',name:'V\u00a0250F',info:'250 four-stroke, 5-\u2060speed',stroke:4,cc:250,pow:186,rated:13.2,limit:14.4,idle:2,top:[10.5,14.3,18.4,23,28.5],curve:[[0,.35],[4,.56],[7,.8],[9.5,.98],[12,1.02],[13.4,.93],[14,.7],[14.4,0]],main:0x3aa80f,seat:0x17181b,tag:'V',tag2:'250F',c1:'#ffffff',c2:'#101113',acc:'#d8f03a',gfx:'claw',plate:'#141519',frame:'alu',fork:0xb08a3a,hub:0x1c1d21,rim:0x17181b,cov:0x2a2b2f,trim:0x3aa80f},
{id:'m450',make:'Marlin',name:'MX\u00a0450R',info:'450 four-stroke, 5-\u2060speed',stroke:4,cc:450,pow:248,rated:10,limit:11.4,idle:1.8,top:[11.5,15.8,20.5,26,32],curve:[[0,.5],[3,.72],[5,.92],[7,1.05],[9,1.02],[10.2,.86],[11,.6],[11.4,0]],main:0xcf0f16,seat:0x17181b,tag:'MX',tag2:'450',c1:'#f6f5f1',c2:'#14161c',acc:'#f2b21b',gfx:'band',frame:'alu',fork:0xb79a5c,hub:0xcf0f16,rim:0x17181b,cov:0x7d6a4c,trim:0xcf0f16},
{id:'e72',ev:true,make:'Electric',name:'72V',info:'Quiet and light, 1\u00a0gear',stroke:0,cc:0,pow:150,rated:6,limit:6.6,idle:.3,top:[25],curve:[[0,2.1],[2.6,2.1],[3.2,1.8],[4,1.48],[5,1.2],[6,1],[6.3,.55],[6.6,0]],main:0x0fa3b8,seat:0x17181b,tag:'72V',tag2:'',c1:'#ffffff',c2:'#17181b',acc:'#d9ff3f',gfx:'volt',fork:0x202227,hub:0x0fa3b8,rim:0x17181b,trim:0x0fa3b8},
/* hidden until someone finds it */
/* has to be earned: win on every track */
{id:'g500',earn:true,make:'Goliath',name:'G\u00a0500',info:'500 two-stroke, 5-\u2060speed',stroke:2,cc:500,pow:272,rated:7.4,limit:8.6,idle:1.4,top:[12.4,17,22,27.6,33.8],curve:[[0,.34],[2,.46],[3.4,.62],[4.6,.94],[5.8,1.1],[6.9,1.04],[7.7,.74],[8.3,.35],[8.6,0]],main:0xecebe5,seat:0x17181b,tag:'G',tag2:'500',c1:'#17181b',c2:'#131417',acc:'#c79a2e',gfx:'gold',frame:'tube',fc:0xa87f2c,fork:0x1c1d21,clamp:0xa87f2c,hub:0xb58a30,rim:0xb58a30,bar:0xb58a30,pipe:'nickel',cov:0x2a2b2f,trim:0xb58a30},
{id:'jz125',secret:true,make:'',name:'JZ125',info:'125 two-stroke, 6-\u2060speed',stroke:2,cc:125,pow:166,rated:11.5,limit:12.6,idle:1.8,top:[10.5,14,17.6,21.2,25,29.5],curve:[[0,.25],[3,.38],[5,.5],[6.5,.62],[8,.86],[9.2,1],[10.8,1.02],[11.5,.88],[12.1,.5],[12.6,0]],main:0x0736c4,seat:0x0a2f9e,tag:'JZ',tag2:'125',c1:'#ffffff',c2:'#0a1440',acc:'#58b7e6',gfx:'wave',frame:'alu',fork:0xb08a3a,hub:0x1b1c20,rim:0x1c3f9e,pipe:'black',cov:0x8d9196,trim:0x1c3fb8}];
const spec=id=>BIKES.find(b=>b.id==id)||BIKES[0];
const KIT=[{jersey:0x0b2a9c,pants:0x0b2a9c,lid:0x15161a,trim:0xf0f0ee,num:'#ffffff'},{jersey:0xc9341f,pants:0x1c1d22,lid:0xeeeeec,trim:0xffffff,num:'#ffffff'},{jersey:0xe9e7e1,pants:0x26324a,lid:0xc9341f,trim:0x26324a,num:'#1b2338'},{jersey:0x1d1f25,pants:0x1d1f25,lid:0x1d1f25,trim:0xe07b1a,num:'#ffffff'},{jersey:0x2a7d3a,pants:0xe4e4e0,lid:0xe4e4e0,trim:0xffffff,num:'#ffffff'},{jersey:0xd9b51c,pants:0x1c1d22,lid:0x1c1d22,trim:0x1c1d22,num:'#17181b'},{jersey:0x7a8794,pants:0x2a2d34,lid:0xd9b51c,trim:0xffffff,num:'#17181b'},{jersey:0x5a1f2c,pants:0xe4e4e0,lid:0x5a1f2c,trim:0xe9e7e1,num:'#ffffff'}];
KIT.forEach(k=>{k.lid^=1;for(const c of['jersey','pants','trim'])RM[k[c]]??=[.87,0];RM[k.lid]??=[.25,0]});

const wcache={};
function wheelPart(front,rim,hub=M_.alD){
 const key=front+'_'+rim+'_'+hub+'_'+LOD,fine=LOD>.55;if(wcache[key])return wcache[key];fin(rim,.3,.55);if(!RM[hub]||hub!=M_.alD)fin(hub,.32,.6);
 const R=front?.345:.335,tw=front?.04:.055,p=new Part(),ri=R-tw*1.62;
 // carcass with a squarer crown than a road tyre
 {const S=cutN(22,10),N=cutN(60,26),P=[],I=[];for(let i=0;i<N;i++){const a=i/N*TAU;for(let k=0;k<S;k++){const w=k/S*TAU,cw=cos(w),sw=sin(w),r=R-tw*1.02+sign(cw)*abs(cw)**.75*tw*.86,z=sign(sw)*abs(sw)**.7*tw*.95;P.push(cos(a)*r,sin(a)*r,z);const A=i*S+k,B=i*S+(k+1)%S,C=((i+1)%N)*S+k,D=((i+1)%N)*S+(k+1)%S;I.push(A,C,B,B,C,D)}}p.tri(P,I,M_.rub)}
 const n=front?46:42;for(let i=0;i<n;i++){const a=i/n*TAU,kn=(z,len,wid,tilt)=>{const m=new THREE.Matrix4().makeRotationZ(a);m.multiply(new THREE.Matrix4().makeTranslation(R-.008-abs(z)**2*4.2,0,z));m.multiply(new THREE.Matrix4().makeRotationY(-z*11));const g=new THREE.BoxGeometry(.024,len,wid);const q=g.attributes.position;for(let k=0;k<q.count;k++)if(q.getX(k)>0){q.setY(k,q.getY(k)*.82);q.setZ(k,q.getZ(k)*.84)}g.computeVertexNormals();p.add(g,M_.knob,m)};if(i%2){kn(-tw*.4,.022,tw*.52);kn(tw*.4,.022,tw*.52);if(fine){kn(-tw*.98,.016,.017);kn(tw*.98,.016,.017)}}else{kn(-tw*.93,.027,.022);kn(tw*.93,.027,.022);kn(0,.021,tw*.46)}
  // block edges carry on down the shoulder
  if(fine)for(const z of[-1,1]){const m=new THREE.Matrix4().makeRotationZ(a).multiply(new THREE.Matrix4().makeTranslation(R-tw*.72,0,z*tw*.9));p.add(new THREE.BoxGeometry(tw*.5,i%2?.007:.012,.007),M_.knob,m)}}
 // rim: a real channel section
 {const pr=[[ri+.012,-.026],[ri+.012,-.021],[ri-.002,-.018],[ri-.012,-.01],[ri-.013,.01],[ri-.002,.018],[ri+.012,.021],[ri+.012,.026],[ri-.004,.0235],[ri-.018,.012],[ri-.018,-.012],[ri-.004,-.0235]],P=[],I=[],N=cutN(60,26),S=pr.length;for(let i=0;i<N;i++){const a=i/N*TAU;pr.forEach(([r,z],k)=>{P.push(cos(a)*r,sin(a)*r,z*(front?1:1.25));const A=i*S+k,B=i*S+(k+1)%S,C=((i+1)%N)*S+k,D=((i+1)%N)*S+(k+1)%S;I.push(A,B,C,B,D,C)})}p.tri(P,I,rim)}
 for(let i=0;i<36;i++){const a=i/36*TAU,b=a+(i%4<2?.5:-.5),z=i%2?.034:-.034;p.cyl(V(cos(b)*.04,sin(b)*.04,z),V(cos(a)*(ri-.014),sin(a)*(ri-.014),z*.2),.0017,.0017,M_.steel,5);if(fine)p.cyl(V(cos(a)*(ri-.03),sin(a)*(ri-.03),z*.26),V(cos(a)*(ri-.012),sin(a)*(ri-.012),z*.2),.0032,.0032,M_.steel,5)}
 p.cyl(V(0,0,-.03),V(0,0,.03),.028,.028,hub,20);for(const z of[-1,1]){p.cyl(V(0,0,z*.028),V(0,0,z*.04),.048,.045,hub,24);p.cyl(V(0,0,z*.04),V(0,0,z*.07),.022,.018,M_.alD,16)}p.cyl(V(0,0,-.088),V(0,0,.088),.0105,.0105,M_.steel,12);
 // wave disc
 const dr=front?.135:.12,dz=front?-.06:.06,s=new THREE.Shape();for(let i=0;i<=120;i++){const a=i/120*TAU,r=dr-.004+.004*cos(a*12);i?s.lineTo(cos(a)*r,sin(a)*r):s.moveTo(r,0)}const h=new THREE.Path();for(let i=0;i<=120;i++){const a=-i/120*TAU,r=dr-.03+.005*cos(a*12);i?h.lineTo(cos(a)*r,sin(a)*r):h.moveTo(r,0)}s.holes.push(h);if(fine)for(let i=0;i<24;i++){const a=i/24*TAU,q=new THREE.Path();q.absellipse(cos(a)*(dr-.015+(i%2?-.005:.005)),sin(a)*(dr-.015+(i%2?-.005:.005)),.0038,.0038,0,TAU,true);s.holes.push(q)}
 p.add(new THREE.ExtrudeGeometry(s,{depth:.0035,bevelEnabled:false,curveSegments:5}),M_.disc,new THREE.Matrix4().setPosition(0,0,dz));for(let i=0;i<6;i++){const a=i*TAU/6;p.cyl(V(cos(a)*.036,sin(a)*.036,dz*.8),V(cos(a+.25)*(dr-.026),sin(a+.25)*(dr-.026),dz+.002),.006,.0045,M_.disc,6)}
 if(!front){const z=-.066,q=new THREE.Shape(),T=48;for(let i=0;i<T*4;i++){const a=i/(T*4)*TAU,r=[.1,.108,.108,.1][i%4];i?q.lineTo(cos(a)*r,sin(a)*r):q.moveTo(r,0)}for(let i=0;i<6;i++){const a=i*TAU/6,k=new THREE.Path();k.absellipse(cos(a)*.074,sin(a)*.074,.014,.014,0,TAU,true);q.holes.push(k)}const c=new THREE.Path();c.absellipse(0,0,.036,.036,0,TAU,true);q.holes.push(c);p.add(new THREE.ExtrudeGeometry(q,{depth:.005,bevelEnabled:false,curveSegments:6}),hub,new THREE.Matrix4().setPosition(0,0,z))}
 return wcache[key]=p.mesh(mat()).geometry}

/* a wheel at speed: everything smeared round the axle. returns the solid part and the see-through part */
const bcache={};
function wheelBlur(front,rim,hub=M_.alD){const key=front+'_'+rim+'_'+hub+'_'+LOD;if(bcache[key])return bcache[key];
 const R=front?.345:.335,tw=front?.04:.055,ri=R-tw*1.62,p=new Part(),N=cutN(72,30),rev=(pr,col,closed=true)=>{const P=[],I=[],n=pr.length;for(let i=0;i<N;i++){const a=i/N*TAU;pr.forEach(([r,z],k)=>{P.push(cos(a)*r,sin(a)*r,z);if(k==n-1&&!closed)return;const A=i*n+k,B=i*n+(k+1)%n,C=((i+1)%N)*n+k,D=((i+1)%N)*n+(k+1)%n;I.push(A,C,B,B,C,D)})}p.tri(P,I,col)};
 // the tread still shows as bands: rows of blocks stand proud, the gaps between them stay dark
 {const zs=[-1.08,-1.02,-.86,-.78,-.68,-.62,-.24,-.18,.18,.24,.62,.68,.78,.86,1.02,1.08],up=z=>{const a=abs(z);return a>.64&&a<.8||a>.2&&a<.22?0:1},top=zs.map(z=>[R-.004-abs(z*tw)**2*4.6-(up(z)?0:.013),z*tw]);top[0][0]-=.014;top[15][0]-=.014;for(let k=0;k<15;k++){const p0=top[k],p1=top[k+1],dn=!up(zs[k])||!up(zs[k+1]);rev([p0,p1],dn?0x1b1816:0x322c27,false)}
 rev([top[15],[R-tw*.75,tw*1.0],[R-tw*1.3,tw*.86],[R-tw*1.62,tw*.55]],0x232222,false);rev([[R-tw*1.62,-tw*.55],[R-tw*1.3,-tw*.86],[R-tw*.75,-tw*1.0],top[0]],0x232222,false)}
 const g=front?1:1.25;rev([[ri+.012,-.026*g],[ri-.002,-.018*g],[ri-.016,-.011*g],[ri-.018,.011*g],[ri-.002,.018*g],[ri+.012,.026*g]],rim);
 p.cyl(V(0,0,-.03),V(0,0,.03),.028,.028,hub,20);for(const z of[-1,1]){p.cyl(V(0,0,z*.028),V(0,0,z*.04),.048,.045,hub,24);p.cyl(V(0,0,z*.04),V(0,0,z*.07),.022,.018,M_.alD,16)}p.cyl(V(0,0,-.088),V(0,0,.088),.0105,.0105,M_.steel,12);
 const dr=front?.135:.12,dz=front?-.06:.06;rev([[dr-.029,dz],[dr-.002,dz],[dr-.002,dz+.0035],[dr-.029,dz+.0035]],0x8f9296);if(!front)rev([[.087,-.066],[.107,-.066],[.107,-.061],[.087,-.061]],hub);
 // see-through rings: [inner radius, z, strength, outer radius, z, strength, colour]
 const P=[],C=[],Q=[],M=[],I=[],c=new THREE.Color(),ring=(r0,z0,a0,r1,z1,a1,col)=>{c.set(col);const rm=RM[col]||[.4,.6],n=N,b=P.length/3;for(let i=0;i<=n;i++){const a=i/n*TAU;for(const[r,z,o]of[[r0,z0,a0],[r1,z1,a1]]){P.push(cos(a)*r,sin(a)*r,z);Q.push(0,0,sign(z||1));C.push(c.r,c.g,c.b,o);M.push(rm[0],rm[1])}if(i<n){const k=b+i*2;I.push(k,k+1,k+2,k+1,k+3,k+2)}}};
 for(const z of[-1,1]){ring(.042,z*.034,.34,.12,z*.028,.15,M_.steel);ring(.12,z*.028,.15,ri-.012,z*.008,.1,M_.steel)}ring(.03,dz*.85,.5,dr-.027,dz,.3,M_.disc);if(!front)ring(.036,-.064,.8,.088,-.064,.45,hub);
 for(const z of[-1,1]){ring(R-.012,z*tw*.2,.85,R+.003,z*tw*.2,.0,0x322c27);ring(R-.024,z*tw*.98,.8,R-.004,z*tw*1.02,.0,0x322c27)}
 const q=new THREE.BufferGeometry();for(const[n,a,s]of[['position',P,3],['normal',Q,3],['color',C,4],['rm',M,2]])q.setAttribute(n,new THREE.Float32BufferAttribute(a,s));q.setIndex(I);return bcache[key]=[p.mesh(mat()).geometry,q]}

/* ---------- Graphics: drawn once per bike and wrapped onto the panels themselves ---------- */
const FONT='"Saira Condensed","Arial Narrow",sans-serif';
function canvasTex(w,h,f){let c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);if(LITE&&w>=1024){const q=document.createElement('canvas');q.width=w>>1;q.height=h>>1;q.getContext('2d').drawImage(c,0,0,w>>1,h>>1);c.width=c.height=0;c=q}const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t}
const skew=(g,k,x)=>g.transform(1,0,k,1,x,0);
/* Every painted panel on a bike shares one printed sheet. The top two bands are the right and left side of the bike seen square on
   (x -0.80 to 0.50, y 0.26 down to -0.2225), so shapes can be drawn in metres and land exactly where they should. The rest holds the
   front plate, fork guards and both mudguards */
const SH=2048,SX=1575.4,hexs=c=>typeof c=='string'?c:'#'+(c&0xffffff).toString(16).padStart(6,'0');
const sideUV=(x,y,z)=>{const t=(x+.8)/1.3,v=(.26-y)/.4825;return z>0?[t,1-v*760/SH]:[1-t,1-(770+v*760)/SH]};
const boxUV=(x,y,w,h)=>(u,v)=>[(x+u*w)/SH,1-(y+v*h)/SH],plateUV=boxUV(4,1544,492,492),guardUV=boxUV(514,1544,492,232),fendUV=boxUV(1024,1544,1020,244),tailUV=boxUV(1024,1798,1020,244),mainUV=boxUV(520,1800,200,100)(.5,.5),darkUV=boxUV(760,1800,200,100)(.5,.5);
const sheets=new Map();
function sheet(b,num,size){const key=[b.id,b.main,b.c1,b.c2,b.acc,b.tag,num,size].join();let t=sheets.get(key);if(t){sheets.delete(key);sheets.set(key,t);return t}
 const main=hexs(b.main),c1=b.c1,c2=b.c2,ac=b.acc||c1,pb=b.plate||'#f4f3ef',pn=pb=='#f4f3ef'?'#121316':'#ffffff',lum=c=>{const n=parseInt(c.slice(1),16);return(n>>16)*.3+(n>>8&255)*.59+(n&255)*.11},on=lum(main)>150?'#15161a':'#ffffff';
 const c=document.createElement('canvas');c.width=c.height=size;const g=c.getContext('2d'),q=size/SH;g.scale(q,q);g.fillStyle=main;g.fillRect(0,0,SH,SH);g.textAlign='center';g.textBaseline='middle';
 const poly=(col,...p)=>{g.fillStyle=col;g.beginPath();p.forEach((k,i)=>k.length==4?g.quadraticCurveTo(...k):g[i?'lineTo':'moveTo'](...k));g.closePath();g.fill()};
 for(const left of[0,1]){g.save();g.beginPath();g.rect(0,left*770,SH,760);g.clip();g.translate(left?SH-.8*SX:.8*SX,left*770+.26*SX);g.scale(left?-SX:SX,-SX);
  const word=(t,x,y,h,col,{w=9,k=.22,line=0,lc}={})=>{g.save();g.translate(x,y);g.scale(left?-1/SX:1/SX,-1/SX);g.transform(1,0,-k,1,0,0);g.font='800 '+h*SX+'px '+FONT;if(line){g.strokeStyle=lc;g.lineWidth=line*SX;g.lineJoin='round';g.strokeText(t,0,h*SX*.05,w*SX)}g.fillStyle=col;g.fillText(t,0,h*SX*.05,w*SX);g.restore()};
  (GFX[b.gfx]||GFX.blade)({g,poly,word,main,c1,c2,ac,on,b,left});
  // side number plate
  const P=[[-.735,.14],[-.6,.128],[-.42,.09],[-.27,.074],[-.285,-.02],[-.33,-.09],[-.455,-.12],[-.56,-.055],[-.655,.03]];poly(c2,...P.map(([x,y])=>[-.49+(x+.49)*1.05,.02+(y-.02)*1.1]));poly(pb,...P);word(num,-.468,b.ev?-.022:.006,(num.length>2?.13:.155)*(b.ev?.8:1),pn,{w:.2,k:0});
  // panel shading: light catches the upper edges, dirt and shadow gather low down
  const sg=g.createLinearGradient(0,.2,0,-.2);sg.addColorStop(0,'rgba(255,255,255,.07)');sg.addColorStop(.4,'rgba(255,255,255,0)');sg.addColorStop(1,'rgba(0,0,0,.2)');g.fillStyle=sg;g.fillRect(-.8,-.23,1.3,.5);g.restore()}
 const at=(x,y,w,h,f)=>{g.save();g.beginPath();g.rect(x,y,w,h);g.clip();g.translate(x,y);f(w,h);g.restore()},say=(t,x,y,h,col,w)=>{g.font='800 '+h+'px '+FONT;g.fillStyle=col;g.fillText(t,x,y+h*.05,w)};
 at(0,1540,500,508,(w,h)=>{g.fillStyle=main;g.fillRect(0,0,w,h);poly(c2,[70,70],[430,70],[410,250],[330,440],[170,440],[90,250]);poly(pb,[84,82],[416,82],[396,248],[320,426],[180,426],[104,248]);say(num,250,220,num.length>2?200:240,pn,270);say('HOLESHOT',250,378,40,pn,130);say((b.make||b.name).toUpperCase(),250,34,44,on,300)});
 at(510,1540,500,240,(w,h)=>{g.fillStyle=b.guard?hexs(b.guard):main;g.fillRect(0,0,w,h);const o=b.guard?(lum(hexs(b.guard))>150?'#15161a':'#ffffff'):on;poly(c2,[250,0],[500,0],[500,240],[330,240]);poly(ac,[226,0],[244,0],[324,240],[306,240]);g.save();g.translate(0,h/2);say('TORQ OIL',130,0,58,o,190);say('APEX',420,0,60,lum(c2)>150?'#15161a':'#ffffff',130);g.restore()});
 at(1020,1540,1028,252,(w,h)=>{g.fillStyle=main;g.fillRect(0,0,w,h);poly(c2,[0,0],[560,0],[330,70],[0,82]);poly(c2,[0,h],[560,h],[330,h-70],[0,h-82]);poly(ac,[0,82],[330,70],[560,0],[600,0],[345,82],[0,94]);poly(ac,[0,h-82],[330,h-70],[560,h],[600,h],[345,h-82],[0,h-94]);g.save();g.translate(660,h/2);g.rotate(-PI/2);say(b.tag||'72',0,0,120,on,150);g.restore()});
 at(1020,1794,1028,254,(w,h)=>{g.fillStyle=main;g.fillRect(0,0,w,h);poly(c2,[w,0],[430,0],[700,70],[w,76]);poly(c2,[w,h],[430,h],[700,h-70],[w,h-76]);poly(ac,[w,76],[700,70],[430,0],[400,0],[690,82],[w,88]);poly(ac,[w,h-76],[700,h-70],[430,h],[400,h],[690,h-82],[w,h-88]);g.save();g.translate(330,h/2);g.rotate(PI/2);say('KNOBBY',0,0,54,on,170);g.restore()});
 g.fillStyle=main;g.fillRect(510,1790,230,258);g.fillStyle='#17181b';g.fillRect(740,1790,275,258);
 t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;t.keep=true;sheets.set(key,t);if(sheets.size>12){const[k0,o]=sheets.entries().next().value;sheets.delete(k0);o.dispose()}return t}
/* the look of each make. The shroud runs from x -0.16 to 0.45, its nose at (0.45,0.06) and its lower tip at (0.33,-0.21) */
const GFX={
 blade({poly,word,c1,c2,ac,on,b}){poly(c2,[-.17,.02],[-.02,.05],[.12,.03],[.3,.052],[.5,.045],[.36,-.25],[.2,-.2],[0,-.1],[-.17,0]);poly(ac,[-.17,.034],[-.02,.066],[.12,.046],[.3,.066],[.5,.056],[.5,.045],[.3,.052],[.12,.03],[-.02,.05],[-.17,.02]);poly(b.main?hexs(b.main):ac,[.2,-.02],[.45,.0],[.43,-.03],[.24,-.045]);poly(c1,[.21,-.055],[.42,-.045],[.41,-.062],[.24,-.07]);word(b.tag,.16,.104,.1,on,{w:.22});word(b.tag2,.32,-.115,.062,c1,{w:.13});word('RIDGELINE',.09,-.012,.02,c1,{w:.1})},
 volt({poly,word,c1,c2,ac,on,b}){poly(c2,[-.1,.03],[.1,.085],[.34,.115],[.36,0],[-.1,0]);poly(ac,[-.1,.045],[.1,.1],[.34,.13],[.34,.118],[.1,.087],[-.1,.031]);word(b.tag,.17,.123,.036,on,{w:.12})},
 claw({poly,word,c1,c2,ac,on,b}){for(const[o,w]of[[0,.075],[.105,.055],[.19,.036]])poly(c2,[-.17+o*1.6,.2],[-.17+o*1.6+w*1.5,.2],[.12+o*.9+w,-.03],[.3+o*.35+w,-.24],[.3+o*.35,-.24],[.05+o*.9,-.03]);poly(ac,[-.05,.2],[-.035,.2],[.2,-.03],[.385,-.24],[.375,-.24],[.182,-.03]);poly(c2,[.3,.2],[.5,.2],[.5,.03],[.41,-.03]);word(b.tag+' '+b.tag2,.19,.075,.092,c1,{w:.28,line:.014,lc:c2});word('APEX',.35,-.1,.034,c1,{w:.09})},
 band({poly,word,c1,c2,ac,on,b,left}){poly(c1,[-.17,.075],[.08,.1],[.5,.145],[.5,.03],[.4,-.06],[.17,-.035],[-.03,-.0],[-.17,.02]);poly(c2,[-.17,.02],[-.03,.0],[.17,-.035],[.4,-.06],[.36,-.25],[.18,-.2],[-.17,-.05]);poly(ac,[-.17,.0],[-.03,-.02],[.17,-.056],[.39,-.082],[.385,-.096],[.17,-.07],[-.03,-.034],[-.17,-.014]);word(b.tag,left?.29:.105,.042,.1,hexs(b.main),{w:.19});word(b.tag2,left?.095:.3,.035,.088,c2,{w:.15});word('TORQ OIL',.3,-.13,.03,c1,{w:.1})},
 wave({poly,word,c1,c2,ac,on,b}){poly(c2,[-.17,.03],[.1,-.03,.24,.05],[.38,.12,.5,.1],[.5,-.05],[.36,-.25],[.15,-.2],[-.17,-.06]);poly(c1,[-.17,.05],[.1,-.01,.24,.07],[.38,.14,.5,.12],[.5,.1],[.38,.12,.24,.05],[.1,-.03,-.17,.03]);poly(c1,[.2,-.09],[.34,-.03,.46,-.02],[.44,-.04],[.34,-.06,.22,-.13]);word(b.tag,.13,.122,.092,on,{w:.2});word(b.tag2,.32,-.12,.066,c1,{w:.13})},
 gold({g,poly,word,c1,c2,ac,on,b}){poly(c2,[-.17,.03],[.02,.012],[.22,-.02],[.5,.02],[.36,-.25],[.18,-.2],[-.17,-.06]);for(const[o,w]of[[0,.02],[.03,.009],[.046,.005]])poly(ac,[-.17,.036+o],[.02,.018+o],[.22,-.014+o],[.5,.026+o],[.5,.026+o+w],[.22,-.014+o+w],[.02,.018+o+w],[-.17,.036+o+w]);word(b.tag2,.215,.105,.095,c2,{w:.24,line:.007,lc:hexs(ac)});word(b.make.toUpperCase(),.29,-.085,.045,ac,{w:.17})}};
const textArt=(t,c,w,h,o={})=>canvasTex(w,h,g=>{g.fillStyle=c;g.textAlign='center';g.textBaseline='middle';g.font=(o.i||'')+' 800 '+h*.8+'px '+FONT;g.letterSpacing=(o.ls||0)+'px';g.fillText(t,w/2,h*.54,w*.96)});
const numArt=(t,c,w=256,h=256)=>canvasTex(w,h,g=>{g.fillStyle=c;g.textAlign='center';g.textBaseline='middle';g.font='800 '+h*.82+'px '+FONT;g.fillText(t,w/2,h*.54,w*.92)});
const decalMat=t=>coat(gloss({envMapIntensity:.8,map:t,transparent:true,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,side:THREE.DoubleSide}),false);

/* ---------- Electric machine: battery box in a slim forged frame, motor low down, no pipe, tank or radiators ---------- */
/* mudguards are printed from above and black underneath */
const tailWrap=(x,y,z,a,n)=>n<-.25?darkUV:tailUV(clamp((x+1.06)/.46,0,1),clamp(z/.2+.5,0,1)),fendWrap=(x,y,z,a,n)=>n<-.25?darkUV:fendUV(clamp((x-.07)/.57,0,1),clamp(z/.2+.5,0,1));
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
function eSkin(p,k,seat){
 p.loft([[-.72,.09,.012,.048,.004],[-.6,.084,.026,.07,.008],[-.42,.074,.034,.08,.011],[-.22,.07,.036,.072,.011],[-.06,.088,.032,.052,.008],[.02,.108,.014,.036,.004]],seat,{axis:'x',pow:.7,seg:26});
 p.loft([[-.06,.05,.02,.05,0],[.03,.082,.036,.066,0],[.15,.122,.034,.07,0],[.25,.156,.026,.055,0],[.3,.17,.012,.035,0]],M_.bkM,{axis:'x',pow:.7,seg:24});p.cyl(V(.16,.15,0),V(.162,.166,0),.02,.018,M_.alD,20);
 for(const s of[-1,1]){k.shell([[-.03,.075,.074],[.1,.122,.084],[.22,.158,.086],[.33,.19,.07]],[[-.01,.03,.088],[.1,.06,.094],[.22,.098,.094],[.33,.125,.078]],sideUV,{side:s,crown:.01});
  k.shell(ESIDE.t,ESIDE.b,sideUV,{side:s,crown:.01});p.patch([[-.2,-.0,.08],[-.13,.0,.08]],[[-.21,-.08,.085],[-.17,-.1,.085]],M_.bkM,{side:s,crown:.004})}
 p.box(V(-.36,-.03,0),.26,.1,.11,M_.bkM,-.12);
 k.part(new Part().loft([[-1.0,.172,.003,.03,.002],[-.93,.158,.007,.054,.005],[-.8,.122,.011,.068,.011],[-.62,.074,.012,.066,.018]],0,{axis:'x',pow:.55,seg:26}),tailWrap);p.box(V(-.99,.158,0),.02,.016,.05,M_.red,-.2)}
const boltArt=()=>canvasTex(128,128,g=>{g.fillStyle='#ffffff';g.beginPath();[[74,8],[30,72],[60,72],[50,120],[98,52],[67,52]].forEach((q,i)=>g[i?'lineTo':'moveTo'](...q));g.closePath();g.fill()});

const HEAD=27.5*PI/180,HX=.335,HY=.2;
/* heat colours a pipe picks up near the cylinder: straw, then blue, then bare metal */
const heat=(base,L)=>{const S=[[0,0x5d4a34],[.045,0x8f7340],[.085,0xa08a5c],[.115,0x6f7488],[.15,0x7f909c],[.2,base],[9,base]].map(([d,c])=>[d*L,new THREE.Color(c)]),o=new THREE.Color(),f=(x,y,z)=>{const d=hypot(x-.13,y+.2,z*1.1)+.004*sin(x*90+y*70);let i=0;while(i<S.length-2&&d>S[i+1][0])i++;return o.copy(S[i][1]).lerp(S[i+1][1],clamp((d-S[i][0])/(S[i+1][0]-S[i][0]),0,1))};f.rm=RM[base];return f};
function buildBike(b,num,kit,name){if(b.road)return buildRoad(b,num,kit,name);
 const root=new THREE.Group(),tilt=new THREE.Group(),body=new THREE.Group();root.add(tilt);tilt.add(body);const two=b.stroke==2,big=b.cc>=500,mt=mat();
 const main=b.main,seat=b.seat,rim=b.rim??0x17181b,hub=b.hub??M_.alD,fork=fin(b.fork??0xa8966f,.27,.82),trim=b.trim??main;RM[main]=[.27,0];RM[seat]=[.8,0];RM[trim]??=[.3,0];
 const art=coat(gloss({vertexColors:true,side:THREE.DoubleSide,envMapIntensity:.85,map:sheet(b,num,(LITE?LOD>.6:LOD>.9)?LITE?1024:2048:LITE?512:1024)}),false,.25,true);
 const m=new Part(),tube=b.frame=='tube',FC=tube?fin(b.fc,.32,.35):M_.al,cov=b.cov?fin(b.cov,.42,.6):M_.case;if(b.ev)eCore(m,main);else{
 /* frame: aluminium beams or steel tubes, cradle, subframe */
 for(const z of[-1,1]){
  if(tube){m.pipe([[.31,.13,z*.024,.017],[.2,.05,z*.07,.017],[.04,-.045,z*.09,.017],[-.09,-.15,z*.094,.017],[-.165,-.27,z*.092,.017]],FC,12);m.pipe([[.305,.05,z*.02,.015],[.2,-.03,z*.066,.014],[.06,-.11,z*.086,.014],[-.1,-.2,z*.092,.014]],FC,12);m.pipe([[.12,-.0,z*.08,.011],[.05,-.115,z*.086,.011]],FC,8)}
  else{m.panel([[.315,.165],[.2,.075],[.05,-.025],[-.07,-.12],[-.135,-.24],[-.075,-.245],[-.03,-.17],[.06,-.1],[.2,-.03],[.32,.04]],z*.083,.034,FC,{bevel:.009});m.panel([[.2,.045],[.06,-.045],[-.05,-.14],[-.085,-.21],[-.06,-.205],[-.01,-.145],[.07,-.08],[.2,-.0]],z*.1085,.002,M_.alD,{bevel:.001});for(const[x,y]of[[-.105,-.225],[.265,.085]])m.cyl(V(x,y,z*.1),V(x,y,z*.112),.0085,.008,M_.steel,12)}
  m.panel([[-.214,-.263],[-.183,-.243],[-.092,-.1],[-.044,-.112],[-.108,-.25],[-.139,-.297],[-.129,-.381],[-.098,-.45],[-.17,-.485],[-.203,-.381]],z*.094,.022,FC,{bevel:.005});m.panel([[-.16,-.235],[-.088,-.125],[-.068,-.132],[-.128,-.25]],z*.1105,.002,M_.alD,{bevel:0});for(const[x,y,r]of[[-.17,-.355,.021],[-.155,-.285,.009],[-.16,-.44,.01],[-.075,-.13,.009]]){m.cyl(V(x,y,z*.1),V(x,y,z*.116),r,r*.94,M_.steel,18);m.cyl(V(x,y,z*.116),V(x,y,z*.1175),r*.5,r*.5,M_.bk,6)}
  m.pipe([[.31,.08,z*.02,tube?.018:.024],[.265,-.1,z*.035,tube?.017:.022],[.218,-.27,z*.05,tube?.016:.02],[.165,-.4,z*.062,.016],[.09,-.462,z*.07,.016],[-.05,-.475,z*.076,.016],[-.17,-.455,z*.085,.016]],FC,12);
  m.pipe([[-.1,-.02,z*.07,.011],[-.35,.05,z*.065,.011],[-.7,.115,z*.055,.01]],tube?FC:M_.alD,8);m.pipe([[-.19,-.2,z*.08,.01],[-.4,-.04,z*.07,.01],[-.64,.09,z*.058,.01]],tube?FC:M_.alD,8);
  // pegs with teeth
  m.box(V(-.155,-.425,z*.2),.05,.012,.1,M_.alD);for(let i=0;i<6;i++)for(const x of[-.02,.02])m.box(V(-.155+x,-.412,z*(.158+i*.017)),.005,.016,.004,M_.steel);m.cyl(V(-.15,-.43,z*.1),V(-.155,-.427,z*.155),.013,.011,M_.steel,8);
  // radiators: tanks top and bottom, fins between, louvres in front
  m.box(V(.262,-.065,z*.098),.03,.2,.07,M_.bk,.1);m.box(V(.2515,.045,z*.098),.036,.026,.076,M_.al,.1);m.box(V(.2725,-.175,z*.098),.036,.026,.076,M_.al,.1);for(let i=0;i<20;i++)m.box(V(.2785-i*.00105,.03-i*.0103,z*.098),.006,.0022,.064,M_.alD,.1);for(let i=0;i<9;i++)m.box(V(.305-i*.003,.035-i*.0245,z*.105),.024,.0035,.078,M_.bk,-.55)}
 m.pipe([[.374,.118,0,.03],[.352,.165,0,.037],[.3,.262,0,.037],[.284,.297,0,.031]],FC,20);m.panel([[.345,.15],[.29,.27],[.25,.2],[.19,.09],[.29,.07]],0,.05,FC,{bevel:.01});
 /* engine */
 const cs=M_.case;m.loft([[-.15,-.335,.045,.06],[-.12,-.345,.075,.078],[-.02,-.362,.086,.08],[.085,-.372,.082,.078],[.125,-.37,.05,.058]],cs,{axis:'x',pow:.6,seg:24});m.loft([[-.14,-.36,.09,.004],[.12,-.375,.09,.004]],M_.alD,{axis:'x',pow:.5});
 for(const z of[-1,1])for(let i=0;i<9;i++){const a=i/9*TAU;m.cyl(V(-.02+cos(a)*.118,-.362+sin(a)*.082,z*.066),V(-.02+cos(a)*.118,-.362+sin(a)*.082,z*.082),.0065,.0065,M_.alD,8)}
 // water pump, hoses to the radiators, countershaft cover, clutch arm, cables
 m.cyl(V(.112,-.33,.06),V(.112,-.33,.112),.032,.029,cov,22);m.pipe([[.112,-.33,.1,.013],[.16,-.33,.112,.013],[.2,-.28,.1,.013],[.235,-.19,.11,.013]],M_.rub,10);m.cyl(V(.05,-.3,.07),V(.05,-.3,.108),.021,.019,M_.bkM,16);if(two){m.pipe([[.1,-.16,0,.013],[.15,-.13,.03,.013],[.22,-.09,.09,.013]],M_.rub,10);m.pipe([[.1,-.16,0,.012],[.15,-.13,-.03,.012],[.22,-.09,-.09,.012]],M_.rub,10)}m.panel([[-.16,-.31],[-.07,-.3],[-.06,-.4],[-.14,-.43]],-.083,.008,cov,{bevel:.003});for(let i=0;i<3;i++)m.box(V(-.115,-.335-i*.026,-.09),.07,.008,.006,M_.bk,-.25);m.pipe([[-.09,-.28,-.05,.004],[-.06,-.18,-.06,.004],[.06,-.06,-.05,.004],[.2,.06,-.03,.004]],M_.rub,6);m.pipe([[-.03,-.2,.04,.0045],[-.01,-.12,.05,.0045],[.08,-.04,.04,.0045],[.24,.09,.02,.0045]],M_.rub,6);m.pipe([[.03,-.17,.03,.003],[-.02,-.13,.05,.003],[-.07,-.17,.05,.003]],0xb02028,6);
 // side covers: clutch with a raised ring and ribs, ignition with a stepped cap
 m.cyl(V(-.055,-.36,.07),V(-.055,-.36,.118),.085,.082,cov,36);m.cyl(V(-.055,-.36,.118),V(-.055,-.36,.128),.066,.06,cov,36);m.ring(V(-.055,-.36,.118),.073,.003,M_.alD,36,6);m.cyl(V(-.055,-.36,.128),V(-.055,-.36,.1295),.036,.036,M_.alD,28);for(let i=0;i<6;i++)m.box(V(-.055,-.36,.1265),.108,.005,.005,cov,i*PI/6);m.cyl(V(.06,-.37,.07),V(.06,-.37,.115),.058,.054,cov,28);m.cyl(V(.065,-.37,-.07),V(.065,-.37,-.114),.07,.066,cov,30);m.cyl(V(.065,-.37,-.114),V(.065,-.37,-.12),.044,.04,M_.alD,28);m.cyl(V(-.11,-.37,-.075),V(-.11,-.37,-.1),.04,.038,M_.bk,20);for(let i=0;i<7;i++){const a=i/7*TAU;m.cyl(V(-.055+cos(a)*.077,-.36+sin(a)*.077,.116),V(-.055+cos(a)*.077,-.36+sin(a)*.077,.1235),.0055,.0055,M_.steel,6);m.cyl(V(.065+cos(a)*.059,-.37+sin(a)*.059,-.11),V(.065+cos(a)*.059,-.37+sin(a)*.059,-.1185),.005,.005,M_.steel,6)}
 if(two){ // barrel, power-valve cover, head, plug, reed block and carburettor
  const w=big?1.16:1,h=big?.026:0;m.loft([[-.3,.065,0,.068*w,.07*w],[-.25,.075,0,.064*w,.066*w],[-.2+h,.085,0,.06*w,.062*w]],cs,{pow:.75});for(let i=0;i<(big?5:3);i++)m.cyl(V(.07+i*.006,-.27+i*.02,0),V(.0705+i*.006,-.264+i*.02,0),.075*w,.075*w,M_.alD,24);m.loft([[-.2+h,.086,0,.068*w,.07*w],[-.17+h,.092,0,.066*w,.068*w],[-.15+h,.096,0,.05*w,.05*w]],big?hub:M_.al,{pow:.75});for(let i=0;i<6;i++){const a=i*TAU/6;m.cyl(V(.09+cos(a)*.052*w,-.172+h,sin(a)*.052*w),V(.092+cos(a)*.052*w,-.158+h,sin(a)*.052*w),.0055,.0055,M_.steel,6)}m.cyl(V(.096,-.155+h,0),V(.108,-.1+h,0),.011,.008,0xe8e4da,10);m.cyl(V(.107,-.108+h,0),V(.09,-.065+h,0),.012,.012,M_.rub,10);m.box(V(.075,-.235,.072*w),.05,.045,.02,cov,.2);
  m.cyl(V(.02,-.2,0),V(-.05,-.185,0),.035,.033,M_.bk,16);m.cyl(V(-.05,-.23,0),V(-.045,-.12,0),.036,.034,M_.alD,16);m.cyl(V(-.05,-.255,0),V(-.05,-.22,0),.03,.034,M_.alD,14);m.cyl(V(-.08,-.18,0),V(-.16,-.15,0),.034,.05,M_.rub,16);
  // the chamber: header, diffuser, belly, baffle cone, stinger
  const k=big?1.17:1,base=b.pipe=='nickel'?fin(0xd3d0c6,.13,.98):b.pipe=='black'?M_.bkM:fin(0x9b958a,.3,.9),col=b.pipe=='black'?base:heat(base,1.15),seam=b.pipe=='black'?M_.bk:fin(0x8b8578,.4,.85);
  const CH=[[.125,-.245,0,.024*k],[.17,-.31,.012,.027*k],[.2,-.4,.045,.033*k],[.232,-.443,.08,.042*k],[.262,-.405,.108,.06*k],[.25,-.325,.124,.073*k],[.19,-.258,.134,.078*k],[.1,-.23,.14,.068*k],[.01,-.246,.142,.047*k],[-.045,-.262,.112,.03],[-.12,-.25,.062,.018],[-.24,-.225,.09,.017],[-.37,-.215,.135,.019]];m.pipe(CH,col,26);m.ring(V(.13,-.25,0),.028*k,.005,M_.steel,20,6);
  {const cv=new THREE.CatmullRomCurve3(CH.map(q=>V(q[0],q[1],q[2])));for(const u of[2.6,3.45,4.25,5.1,6.1,7.2]){const j=floor(u),f=u-j,e=f*f*(3-2*f),r=lerp(CH[j][3],CH[j+1][3],e),t=u/(CH.length-1);m.add(new THREE.TorusGeometry(r+.0004,.0016,6,34),seam,new THREE.Matrix4().compose(cv.getPoint(t),new THREE.Quaternion().setFromUnitVectors(V(0,0,1),cv.getTangent(t)),V(1,1,1)))}}
  m.pipe([[-.36,-.22,.133,.02],[-.4,-.2,.142,.04],[-.42,-.188,.144,.044],[-.68,-.022,.15,.045]],big?base:M_.al,24);m.pipe([[-.665,-.032,.15,.0475],[-.7,-.009,.151,.0475],[-.73,.01,.152,.04],[-.745,.019,.152,.025]],M_.bk,24);m.pipe([[-.385,-.212,.139,.0445],[-.425,-.185,.144,.0475]],M_.bk,24);m.box(V(-.44,-.15,.1),.02,.05,.012,M_.bk,.5);
 }else{ // tall four-stroke top end, cam cover and stainless system
  m.loft([[-.3,.05,0,.075,.075],[-.2,.055,0,.075,.078],[-.17,.058,0,.09,.085],[-.09,.06,0,.09,.085]],cs,{pow:.65});m.loft([[-.09,.06,0,.086,.082],[-.055,.062,0,.08,.078],[-.035,.064,0,.05,.05]],cov,{pow:.65});for(let i=0;i<4;i++)m.box(V(.05,-.285+i*.022,0),.165,.007,.16,M_.alD);for(const z of[-1,1])for(const x of[-.0,.12])m.cyl(V(x,-.06,z*.062),V(x,-.045,z*.062),.007,.007,M_.steel,8);
  const st=heat(M_.steel,1.25);m.pipe([[.14,-.15,0,.022],[.2,-.17,.02,.022],[.22,-.26,.07,.022],[.15,-.32,.125,.022],[.0,-.255,.15,.022],[-.15,-.2,.145,.024],[-.32,-.16,.145,.025],[-.42,-.125,.146,.026]],st,18);m.ring(V(.15,-.153,0),.027,.005,M_.steel,18,6);const can=b.cc>=450?M_.ti:M_.al;m.pipe([[-.4,-.132,.146,.027],[-.43,-.12,.147,.05],[-.455,-.108,.148,.056],[-.72,.028,.152,.056]],can,26);for(const[x,y]of[[-.46,-.105],[-.7,.018]])m.pipe([[x-.006,y-.003,.148,.058],[x+.006,y+.003,.148,.058]],M_.alD,24);m.pipe([[-.71,.022,.152,.058],[-.755,.045,.152,.045],[-.775,.055,.152,.03]],M_.bk,24);m.cyl(V(-.04,-.14,0),V(-.14,-.12,0),.034,.045,M_.bk,16)}
 // kickstart, shifter, brake pedal, lines
 if(two){m.pipe([[-.06,-.33,.13,.009],[-.09,-.25,.155,.009],[-.13,-.17,.165,.008]],M_.al,8);m.cyl(V(-.13,-.17,.16),V(-.13,-.165,.215),.008,.008,M_.al,8)}
 m.pipe([[-.11,-.4,-.11,.007],[-.03,-.395,-.135,.007],[.05,-.375,-.14,.007]],M_.al,8);m.cyl(V(.05,-.375,-.125),V(.05,-.375,-.17),.009,.009,M_.rub,8);m.pipe([[-.13,-.42,.12,.008],[-.03,-.415,.14,.007],[.055,-.385,.145,.007]],M_.al,8);m.box(V(.065,-.38,.15),.035,.012,.035,M_.alD);
 }
 // shock: reservoir, coloured spring
 m.cyl(V(-.21,-.36,0),V(-.17,-.02,0),.014,.016,M_.steel,12);m.cyl(V(-.19,-.2,.06),V(-.17,-.065,.06),.036,.036,fork,24);m.cyl(V(-.17,-.065,.06),V(-.167,-.045,.06),.03,.02,M_.bk,18);m.ring(V(-.164,-.03,.06),.012,.007,fin(0x2743b8,.4,.6),18,8);for(let i=0;i<9;i++)m.add(new THREE.TorusGeometry(.036,.0065,7,20),trim==0x17181b?M_.steel:trim,new THREE.Matrix4().makeRotationX(PI/2+.12).setPosition(-.207+i*.0036,-.33+i*.025,0));
 
 /* plastics */
 const p=m,k=new Skin();if(b.ev)eSkin(p,k,seat);else{
 // a flat race saddle with grip ribs, rising onto the tank
 const sr=[[-.8,.163,.012,.05,.004],[-.66,.15,.03,.074,.008],[-.45,.128,.046,.084,.01],[-.22,.12,.05,.08,.01],[-.05,.142,.052,.069,.01],[.06,.18,.038,.054,.01],[.125,.212,.016,.038,.005],[.15,.221,.004,.022,.002]];
 p.loft(sr,seat,{axis:'x',pow:.62,seg:30});if(LOD>.35)for(let i=0;i<13;i++){const x=-.62+i*.047,j=sr.findIndex(q=>q[0]>x),a=sr[j-1],c=sr[j],t=smooth(0,1,(x-a[0])/(c[0]-a[0])),q=a.map((v,n)=>lerp(v,c[n],t));p.loft([[x-.007,q[1],q[2]-.002,q[3]-.002,q[4]],[x,q[1],q[2]+.0022,q[3]+.0016,q[4]],[x+.007,q[1],q[2]-.002,q[3]-.002,q[4]]],seat,{axis:'x',pow:.62,seg:30,sub:2})}
 p.loft([[-.12,.075,.05,.075,0],[.05,.105,.07,.1,0],[.16,.13,.066,.106,0],[.26,.118,.05,.088,0],[.32,.1,.022,.05,0]],M_.bkM,{axis:'x',pow:.78,seg:26});p.cyl(V(.2,.17,0),V(.206,.215,0),.036,.033,trim,24);for(let i=0;i<8;i++){const a=i/8*TAU;p.cyl(V(.202+cos(a)*.034,.178,sin(a)*.034),V(.207+cos(a)*.034,.212,sin(a)*.034),.005,.005,trim,6)}p.pipe([[.206,.215,0,.006],[.24,.262,.01,.005],[.28,.25,.02,.004]],M_.rub,6);
 // tail
 k.part(new Part().loft([[-1.085,.236,.0025,.034,.003],[-1.03,.229,.0055,.056,.006],[-.9,.206,.009,.075,.013],[-.76,.178,.012,.083,.018],[-.6,.152,.014,.085,.02]],0,{axis:'x',pow:.5,seg:32,sub:6}),tailWrap);
 const wing={t:[[-.165,.082,.09],[-.05,.112,.102],[.07,.158,.114],[.19,.168,.136],[.32,.13,.166],[.452,.062,.186]],b:[[-.165,.022,.1],[-.07,.004,.11],[.03,-.03,.122],[.13,-.085,.144],[.235,-.155,.172],[.335,-.212,.182]]},
  blade={t:[[.055,.045,.138],[.16,.062,.158],[.27,.068,.178],[.37,.058,.192],[.458,.05,.197]],b:[[.15,-.085,.162],[.2,-.125,.176],[.26,-.165,.187],[.305,-.192,.191],[.345,-.218,.19]]},
  side={t:[[-.8,.172,.074],[-.66,.15,.088],[-.48,.114,.097],[-.3,.09,.1],[-.14,.083,.094]],b:[[-.75,.092,.084],[-.63,-.012,.102],[-.47,-.122,.116],[-.31,-.092,.113],[-.14,.028,.099]]};
 // a crease along the wing and a dished number plate catch the light the way moulded parts do
 const crease=(u,v)=>.02*sin(PI*v)*(.5+.5*sin(PI*u))+.007*max(0,1-abs(v-.36)*7)*sin(PI*u),dish=(u,v)=>.014*sin(PI*v)**.7*(.6+.4*sin(PI*u));
 for(const s of[-1,1]){k.shell(side.t,side.b,sideUV,{side:s,crown:dish,N:30});k.shell(wing.t,wing.b,sideUV,{side:s,crown:crease,off:.003,N:36,K:16});k.shell(blade.t,blade.b,sideUV,{side:s,crown:.012,off:.002,N:24});
  for(const[x,y,z]of[[-.12,.055,.106],[.4,.02,.2],[-.7,.12,.09],[.02,.11,.118]]){p.cyl(V(x,y,s*(z-.004)),V(x,y,s*(z+.0025)),.0085,.008,M_.steel,12);p.cyl(V(x,y,s*(z+.0025)),V(x,y,s*(z+.0032)),.004,.004,M_.bk,6)}
  // airbox and the dark liner that closes the space under the seat and tank
  p.patch([[-.5,.02,.08],[-.35,.02,.085],[-.15,.04,.085],[.1,.05,.085]],[[-.43,-.2,.075],[-.33,-.22,.08],[-.2,-.14,.08],[.03,-.06,.08]],M_.bk,{side:s,crown:0});p.patch([[-.44,-.12,.1],[-.33,-.09,.105],[-.24,-.05,.103],[-.16,-.01,.1]],[[-.37,-.236,.09],[-.3,-.25,.09],[-.25,-.24,.09],[-.19,-.1,.094]],M_.bkM,{side:s,crown:.007})}
 p.box(V(-.33,-.03,0),.26,.18,.15,M_.bkM);p.panel([[-.44,-.18],[-.36,-.16],[-.33,-.3],[-.38,-.42],[-.41,-.42],[-.43,-.3]],0,.09,M_.bkM);
 p.loft([[-.14,-.482,.007,.092,0],[.1,-.477,.007,.092,0],[.2,-.43,.007,.076,0]],M_.bk,{axis:'x',pow:.5})}
 const mm=m.mesh(mt),km=k.mesh(art);body.add(mm);body.add(km);
 /* swingarm */
 const swing=new THREE.Group();swing.position.set(-.17,-.355,0);const s=new Part(),D=.5525,SA=big?fin(0x1c1d21,.34,.5):M_.al;
 for(const z of[-1,1]){s.loft([[-D-.045,0,.024,.013,0],[-D+.03,.002,.03,.014,0],[-.3,.006,.038,.015,0],[-.1,.008,.046,.018,0],[.02,.0,.034,.018,0]],SA,{axis:'x',pow:.45,seg:16})}
 {const half=s.p.length/2;for(let i=2;i<s.p.length;i+=3)s.p[i]+=i<half?-.094:.094}
 s.box(V(-.13,.004,0),.09,.07,.17,SA);for(const z of[-1,1]){s.panel([[-D+.07,.012],[-.32,.022],[-.18,.022],[-.18,-.012],[-.32,-.012],[-D+.07,-.006]],z*.109,.001,M_.alD,{bevel:.0008});s.cyl(V(-.13,.004,z*.1),V(-.13,.004,z*.1135),.026,.025,SA,24)}for(const z of[-1,1]){s.box(V(-D,0,z*.112),.07,.04,.008,M_.bk);s.cyl(V(-D,0,z*.112),V(-D,0,z*.124),.016,.015,M_.steel,6);s.box(V(-D-.05,0,z*.1),.022,.03,.022,trim)}
 // chain: individual links on both runs, guide and slider
 for(let i=0;i<44;i++){const t=i/43;for(const[y0,y1]of[[.055,.106],[-.048,-.104]]){const x=lerp(.0,-D,t),y=lerp(y0,y1,t)-(y0<0?.02*sin(PI*t):0);s.box(V(x,y,-.0635+(i%2?.0035:-.0035)),.0125,.0095,.003,M_.chain);s.box(V(x,y,-.0635+(i%2?-.0035:.0035)),.0125,.0095,.003,M_.chain)}}
 s.box(V(-.42,-.085,-.0635),.1,.05,.03,trim);s.box(V(-.08,.048,-.08),.13,.012,.05,M_.bk);
 s.panel([[-D+.07,.03],[-D+.09,-.06],[-D+.02,-.13],[-D-.06,-.11],[-D-.02,-.02]],.088,.008,M_.bkM,{bevel:.004});s.box(V(-D+.115,.05,.075),.06,.04,.04,M_.alD,.5);
 const sm=s.mesh(mt);swing.add(sm);body.add(swing);
 /* fork, clamps, bars, controls */
 const axis=V(-sin(HEAD),cos(HEAD),0),steer=new THREE.Group();steer.position.set(HX,HY,0);body.add(steer);const A=(t,o,z)=>V(axis.x*t+axis.y*o,axis.y*t-axis.x*o,z),clamp_=b.clamp?fin(b.clamp,.34,.6):M_.bk;
 const f=new Part();for(const z of[-1,1]){f.cyl(A(.15,.022,z*.103),A(-.12,.022,z*.103),.0285,.0285,fork,24);f.cyl(A(-.12,.022,z*.103),A(-.36,.022,z*.103),.0285,.0265,fork,24);f.cyl(A(-.34,.022,z*.103),A(-.385,.022,z*.103),.0315,.0315,fork,24);f.cyl(A(-.385,.022,z*.103),A(-.392,.022,z*.103),.029,.026,M_.rub,20);f.cyl(A(.15,.022,z*.103),A(.162,.022,z*.103),.027,.025,M_.bk,18);f.cyl(A(.162,.022,z*.103),A(.17,.022,z*.103),.014,.013,z>0?M_.gold:M_.red,10);
  for(const t of[.125,-.08]){f.cyl(A(t-.019,.022,z*.103),A(t+.019,.022,z*.103),.039,.039,clamp_,24);f.cyl(A(t,-.012,z*.09),A(t,-.022,z*.09),.006,.006,M_.steel,8)}}
 for(const t of[.125,-.08])f.box(A(t,.008,0),.055,.034,.2,clamp_,HEAD);f.cyl(A(-.09,-.0,0),A(.14,0,0),.017,.017,M_.steel,12);f.cyl(A(.143,0,0),A(.152,0,0),.018,.016,trim,6);for(const z of[-1,1])f.cyl(A(.14,-.002,z*.042),A(.178,-.002,z*.042),.017,.021,clamp_,14);
 const bar=[[.178,-.002,0],[.178,-.002,.075],[.243,.0,.18],[.24,-.03,.24],[.232,-.052,.402]];for(const z of[-1,1]){f.pipe(bar.map(q=>[...A(q[0],q[1],q[2]*z).toArray(),q[2]<.1?.0142:.0112]),b.bar?fin(b.bar,.35,.7):M_.bk,12);const g0=A(.2385,-.0345,z*.272),g1=A(.232,-.052,z*.402);f.cyl(g0,g1,.0165,.0165,M_.grip,16);for(let i=0;i<8;i++){const q=g0.clone().lerp(g1,(i+.5)/8);f.cyl(q.clone().add(V(0,0,-.003)),q.clone().add(V(0,0,.003)),.0182,.0182,M_.grip,14)}f.cyl(g0.clone().add(V(0,0,-z*.014)),g0,.026,.026,trim,16);
  const pv=A(.236,-.004,z*.225);f.box(pv,.03,.028,.04,M_.bk,HEAD);f.pipe([[pv.x+.025,pv.y,pv.z,.006],[pv.x+.05,pv.y-.012,pv.z+z*.05,.0055],[pv.x+.052,pv.y-.02,pv.z+z*.12,.005],[pv.x+.04,pv.y-.022,pv.z+z*.175,.006]],M_.alD,8);if(z>0){f.box(pv.clone().add(V(.01,.03,-.02)),.036,.03,.05,M_.bk,.2)}
  f.pipe([[pv.x,pv.y+.01,pv.z-z*.03,.004],[pv.x+.075,pv.y+.05,z*.12,.004],[pv.x+.12,pv.y-.06,z*.06,.004],[z>0?.02:.14,-.08,z*.07,.004]],M_.rub,6)}
 {const c=A(.215,.0,0);f.add(new THREE.CapsuleGeometry(.021,.1,cutN(6,3),cutN(16,8)),trim,new THREE.Matrix4().compose(c,new THREE.Quaternion().setFromEuler(new THREE.Euler(PI/2,0,0)),V(1.05,1,.95)))}
 const fm0=f.mesh(mt);steer.add(fm0);
 /* front mudguard, plate */
 const fk=new Skin();fk.part(new Part().loft([[.07,-.088,.008,.05,.066],[.1,-.078,.011,.068,.078],[.2,-.066,.011,.083,.066],[.33,-.066,.01,.09,.05],[.45,-.082,.009,.086,.036],[.55,-.112,.007,.07,.022],[.618,-.146,.005,.045,.012],[.645,-.163,.003,.016,.003]].map(q=>b.ev?[.075+(q[0]-.075)*.84,q[1]+(q[0]-.075)*.02,q[2],q[3]*.84,q[4]*.9]:q),0,{axis:'x',pow:.6,seg:34,sub:6}),fendWrap);
 // number plate: curved shell with the hoop over the bars
 const plate=(o,u0,u1,v0,v1)=>{const P=[],U=[],I=[],N=16;for(let i=0;i<=N;i++)for(let k=0;k<=N;k++){const u=lerp(u0,u1,k/N),v=lerp(v0,v1,i/N),w=v<.32?lerp(.112,.137,smooth(0,1,v/.32)):lerp(.137,.062,((v-.32)/.68)**1.15),z=u*w,q=A(lerp(.2,-.055,v),.098-.05*u*u+.012*sin(PI*v)+o,z);P.push(q.x,q.y,q.z);const e=plateUV(.5-z/.28,v);U.push(e[0],e[1]);if(i<N&&k<N){const c=i*(N+1)+k;I.push(c,c+1,c+N+1,c+1,c+N+2,c+N+1)}}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex(I);g.computeVertexNormals();return g};
 {const g=plate(0,-1,1,0,1).toNonIndexed(),P=g.attributes.position,N=g.attributes.normal,U=g.attributes.uv;for(let i=0;i<P.count;i++){fk.p.push(P.getX(i),P.getY(i),P.getZ(i));fk.n.push(N.getX(i),N.getY(i),N.getZ(i));fk.u.push(U.getX(i),U.getY(i))}}
 {const st=[[.185,.088],[.232,.08],[.262,.05],[.262,.012],[.24,-.02]],T=st.map(q=>A(q[0],q[1],-.108).toArray()),B=st.map(q=>A(q[0],q[1],-.066).toArray()),u=()=>mainUV;fk.tri3(patchGeo(T,B,{crown:0}),u);fk.tri3(patchGeo(T.map(q=>[q[0]-.005,q[1]-.005,q[2]]),B.map(q=>[q[0]-.005,q[1]-.005,q[2]]),{crown:0}),u)}const fkm=fk.mesh(art);steer.add(fkm);
 const low=new THREE.Group();steer.add(low);const lo=new Part(),lk=new Skin();lo.pipe([[...A(-.1,.055,-.075).toArray(),.004],[...A(-.33,.075,-.1).toArray(),.004],[...A(-.5,.0,-.12).toArray(),.004],[...A(-.66,-.05,-.1).toArray(),.004]],M_.rub,7);const GA=A(-.388,0,0),GB=A(-.752,0,0),GL=GA.distanceTo(GB);for(const z of[-1,1]){lo.cyl(A(-.35,.022,z*.103),A(-.76,.022,z*.103),.0225,.0225,M_.steel,20);lo.cyl(A(-.735,.022,z*.103),A(-.775,.022,z*.1),.026,.032,M_.al,20);lo.cyl(A(-.775,.022,z*.1),A(-.84,.022,z*.097),.033,.026,M_.al,20);lo.cyl(A(-.805,.022,z*.12),A(-.805,.022,z*.132),.017,.015,trim,6);
   const a=[],c=[];for(const t of[-.388,-.43,-.56,-.68,-.752]){const w=t<-.75?.034:t>-.4?.034:.045;a.push(A(t,.024+w,z*.1).toArray());c.push(A(t,.024-w,z*.114).toArray())}const q=a.map(v=>[v[0],v[1],abs(v[2])]),r=c.map(v=>[v[0],v[1],abs(v[2])]);lk.shell(q,r,(x,y,Z)=>{const t=((x-GA.x)*(GB.x-GA.x)+(y-GA.y)*(GB.y-GA.y))/GL/GL,o=((x-GA.x)*axis.y-(y-GA.y)*axis.x-.024)/.1+.5;return guardUV(clamp(1-t,.01,.99),clamp(Z>0?.5+(o-.5)*1:.5-(o-.5)*1,.01,.99))},{side:z,crown:.036,N:16})}
 lo.box(A(-.7,-.055,-.078),.036,.1,.04,M_.alD,.42);for(const t of[-.725,-.675]){lo.cyl(A(t,-.055,-.05),A(t,-.055,-.106),.021,.021,M_.alD,16);lo.cyl(A(t,-.055,-.106),A(t,-.055,-.109),.014,.014,M_.gold,14)}lo.box(A(-.75,-.02,-.09),.03,.05,.02,M_.alD,.42);const lom=lo.mesh(mt),lkm=lk.mesh(art);low.add(lom);low.add(lkm);
 const fw=new THREE.Group(),rw=new THREE.Group(),fm=new THREE.Mesh(wheelPart(1,rim,hub),mt),rmm=new THREE.Mesh(wheelPart(0,rim,hub),mt);for(const w of[fm,rmm]){w.castShadow=w.receiveShadow=true;if(b.ev)w.scale.z=.82}fw.add(fm);rw.add(rmm);const smear=[[fw,1],[rw,0]].map(([w,f])=>{const[a,q]=wheelBlur(f,rim,hub),g=new THREE.Group(),m=new THREE.Mesh(a,mt),n=new THREE.Mesh(q,bmat());m.castShadow=m.receiveShadow=true;g.add(m,n);if(b.ev)g.scale.z=.82;g.visible=false;w.add(g);return g});steer.add(fw);body.add(rw);
 if(LOD>.27)shadeIn([[mm,0,0],[km,0,0],[sm,-.17,-.355],[fm0,HX,HY],[fkm,HX,HY],[lom,HX,HY],[lkm,HX,HY]],[b.cc,b.stroke,b.frame,LOD].join()+'|');
 if(b.ev){const t=decalMat(boltArt());for(const sd of[-1,1]){const z=new THREE.Mesh(new THREE.PlaneGeometry(.085,.085),t);z.position.set(.07,-.1,sd*.0705);if(sd<0)z.rotation.y=PI;body.add(z)}}
 const l0=LOD;LOD=max(LOD,LOD<.5&&!LITE?.44:.62);const rd=buildRider(kit,num,name);LOD=l0;tilt.add(rd.g);
 return{root,tilt,body,swing,steer,low,fw,rw,fm,rm:rmm,smear,axis,rd,num,b,hex:'#'+main.toString(16).padStart(6,'0')}}
/* ---------- Rider: printed race gear. Jersey, sleeves, pants and helmet share one sheet, everything else keeps its own colour ---------- */
const hx=c=>'#'+(c&0xffffff).toString(16).padStart(6,'0'),dim=(h,f)=>'#'+[16,8,0].map(s=>clamp(round((h>>s&255)*f),0,255).toString(16).padStart(2,'0')).join(''),lumi=h=>(h>>16&255)*.3+(h>>8&255)*.59+(h&255)*.11,gears=new Map();
const PRG={torso:[0,0,1024,420],ua:[0,428,512,200],fa:[512,428,512,200],th:[0,636,512,200],sh:[512,636,410,200],lid:[0,844,1024,180]},PRW=[976/1024,1-736/1024];
function gear(k,num,name){const key=[k.jersey,k.pants,k.trim,k.lid,num,name,k.st].join();let t=gears.get(key);if(t){gears.delete(key);gears.set(key,t);return t}
 const J=hx(k.jersey),Q=hx(k.trim),P=hx(k.pants),lj=lumi(k.jersey),D=lj>70?dim(k.jersey,.36):'#08090c',D2=lj>70?dim(k.jersey,.66):dim(0x3a3d46,.8),st=k.st??(k.jersey*7+k.pants*3+k.trim)%4,L=hx(k.lid),lq=lumi(k.lid)>120,LD=lq?'#17181c':'#d9d7d0',pq=k.pants==k.jersey?Q:J;
 t=canvasTex(1024,1024,g=>{g.fillStyle='#fff';g.fillRect(0,0,1024,1024);const reg=(r,f)=>{g.save();g.beginPath();g.rect(...r);g.clip();g.translate(r[0],r[1]);f(r[2],r[3]);g.restore()},poly=(c,p)=>{g.fillStyle=c;g.beginPath();p.forEach((q,i)=>g[i?'lineTo':'moveTo'](...q));g.closePath();g.fill()},line=(c,w,p,dash)=>{g.strokeStyle=c;g.lineWidth=w;g.setLineDash(dash||[]);g.beginPath();p.forEach((q,i)=>g[i?'lineTo':'moveTo'](...q));g.stroke();g.setLineDash([])},say=(s,x,y,h,c,w,sx=1.35)=>{g.save();g.translate(x,y);g.scale(sx,1);g.font='800 '+h+'px '+FONT;g.fillStyle=c;g.textAlign='center';g.textBaseline='middle';g.fillText(s,0,h*.05,w/sx);g.restore()};
  // jersey: the same half panel mirrored about the front and the back
  reg(PRG.torso,(w,h)=>{const bg=g.createLinearGradient(0,0,0,h);bg.addColorStop(0,dim(k.jersey,1.1));bg.addColorStop(1,dim(k.jersey,.88));g.fillStyle=bg;g.fillRect(0,0,w,h);for(const c of[0,512,1024])for(const m of[-1,1]){const q=(...a)=>a.map(([x,y])=>[c+m*x*256,y*h]);
    if(st==0){poly(D,q([.5,1.02],[1.01,1.02],[1.01,.3],[.88,.3],[.72,.62]));poly(Q,q([.42,1.02],[.51,1.02],[.73,.62],[.89,.3],[1.01,.3],[1.01,.245],[.84,.245],[.65,.6]));poly(D2,q([.3,1.02],[.35,1.02],[.6,.6],[.79,.245],[.75,.245],[.54,.6]))}
    else if(st==1){for(let i=0;i<4;i++)poly(i%2?Q:D,q([0,.8+i*.075],[1.01,.42+i*.075],[1.01,.475+i*.075],[0,.86+i*.075]));poly(D,q([.86,0],[1.01,0],[1.01,.45],[.93,.42]))}
    else if(st==2){poly(D,q([.72,1.02],[1.01,1.02],[1.01,0],[.82,.14]));for(let i=0;i<9;i++)for(let j=0;j<22;j++){const r=(1-i/9)*7.2;g.fillStyle=D;g.beginPath();g.arc(c+m*(.72-i*.052+(j%2)*.026)*256+m*(-.04*sin(j*.7))*256,(.05+j*.046)*h,r,0,TAU);g.fill()}poly(Q,q([.95,1.02],[1.01,1.02],[1.01,0],[.95,.05]))}
    else{poly(D,q([0,1.02],[1.01,1.02],[1.01,.6],[.8,.7],[.62,.63],[.4,.74],[.2,.67],[0,.75]));poly(Q,q([0,.75],[.2,.67],[.4,.74],[.62,.63],[.8,.7],[1.01,.6],[1.01,.55],[.8,.65],[.62,.58],[.4,.69],[.2,.62],[0,.7]))}
    poly(D,q([0,-.01],[1.01,-.01],[1.01,.1],[.62,.135],[.28,.1],[0,.1]));line(Q,4,q([0,.1],[.28,.1],[.62,.135],[1.01,.1]));
    line('rgba(0,0,0,.32)',2.5,q([1,.1],[1,1]));line('rgba(255,255,255,.12)',1.5,q([.985,.1],[.985,1]),[5,4]);line('rgba(0,0,0,.3)',2,q([0,.955],[1,.955]));line('rgba(255,255,255,.14)',1.5,q([0,.968],[1,.968]),[5,4])}
   const lab=lj>150&&k.num=='#ffffff'?'#17181b':k.num;say(num,512,h*.565,num.length>2?170:198,lab,330,1.42);if(name)say(name.toUpperCase().slice(0,14),512,h*.275,46,lab,310);for(const x of[0,1024]){say('HOLESHOT',x,h*.32,58,lab,330);say('TORQ OIL',x,h*.47,27,lab,150)}});
  reg(PRG.ua,(w,h)=>{g.fillStyle=J;g.fillRect(0,0,w,h);const q=(...a)=>a.map(([x,y])=>[x*w,y*h]);poly(D,q([.3,1.05],[.7,1.05],[.62,.3],[.5,.12],[.38,.3]));poly(Q,q([.24,1.05],[.3,1.05],[.38,.3],[.5,.12],[.62,.3],[.7,1.05],[.76,1.05],[.67,.26],[.5,.02],[.33,.26]));line('rgba(0,0,0,.3)',2.5,q([0,.17],[1,.17]));line('rgba(255,255,255,.12)',1.5,q([0,.2],[1,.2]),[5,4])});
  reg(PRG.fa,(w,h)=>{g.fillStyle=J;g.fillRect(0,0,w,h);const q=(...a)=>a.map(([x,y])=>[x*w,y*h]);poly(D,q([.3,-.05],[.7,-.05],[.66,.6],[.5,.86],[.34,.6]));poly(Q,q([.24,-.05],[.3,-.05],[.34,.6],[.5,.86],[.66,.6],[.7,-.05],[.76,-.05],[.71,.62],[.5,.95],[.29,.62]));g.fillStyle=D;g.fillRect(0,h*.93,w,h);line(Q,4,q([0,.925],[1,.925]))});
  reg(PRG.th,(w,h)=>{g.fillStyle=P;g.fillRect(0,0,w,h);const q=(...a)=>a.map(([x,y])=>[x*w,y*h]),pd=lumi(k.pants)>70?dim(k.pants,.42):'#090a0d';poly(pd,q([.36,-.05],[.6,-.05],[.72,.5],[.66,.74],[.44,.6]));poly(pq,q([.6,-.05],[.66,-.05],[.78,.52],[.71,.78],[.66,.74],[.72,.5]));poly(pq,q([.3,-.05],[.36,-.05],[.44,.6],[.66,.74],[.64,.79],[.39,.64]));g.fillStyle=pd;g.fillRect(w*.1,h*.8,w*.8,h*.24);for(let i=0;i<7;i++)line('rgba(0,0,0,.4)',2.6,q([0,.7+i*.02],[.3,.7+i*.02]));for(let i=0;i<9;i++)line('rgba(255,255,255,.07)',2,q([.12+i*.09,.82],[.06+i*.09,1]));g.fillStyle='rgba(10,10,12,.82)';g.fillRect(0,h*.34,w*.12,h);g.fillRect(w*.88,h*.34,w*.12,h);line('rgba(255,255,255,.16)',1.5,q([.12,.34],[.12,1]),[5,4]);line('rgba(255,255,255,.16)',1.5,q([.88,.34],[.88,1]),[5,4])});
  reg(PRG.sh,(w,h)=>{g.fillStyle=P;g.fillRect(0,0,w,h);const pd=lumi(k.pants)>70?dim(k.pants,.42):'#090a0d';g.fillStyle=pd;g.fillRect(w*.12,0,w*.76,h*.42);g.fillStyle=pq;g.fillRect(w*.38,h*.5,w*.24,h*.5);for(let i=0;i<8;i++)line('rgba(0,0,0,.35)',2.4,[[0,h*(.45+i*.05)],[w*.3,h*(.45+i*.05)]])});
  // helmet: 0.5 is the back, 0 and 1 the front
  reg(PRG.lid,(w,h)=>{g.fillStyle=L;g.fillRect(0,0,w,h);for(const m of[-1,1]){const q=(...a)=>a.map(([x,y])=>[512+m*x*512,y*h]);poly(LD,q([0,.62],[.3,.5],[.62,.36],[.9,.3],[1,.3],[1,.46],[.86,.48],[.62,.56],[.32,.72],[0,.84]));poly(Q,q([0,.54],[.3,.42],[.62,.28],[.95,.2],[1,.2],[1,.265],[.9,.265],[.62,.335],[.3,.475],[0,.595]));poly(pq==L?D2:pq,q([0,.88],[.32,.765],[.62,.6],[.84,.52],[.8,.62],[.6,.7],[.3,.86],[0,.98]));poly(Q,q([.06,0],[.14,0],[.2,.3],[.1,.34]));0}});
 });t.wrapS=THREE.RepeatWrapping;t.keep=true;gears.set(key,t);if(gears.size>20){const[k0,o]=gears.entries().next().value;gears.delete(k0);o.dispose()}return t}
function buildRider(k,num,name=''){
 const g=new THREE.Group(),r={g},mt=coat(gloss({vertexColors:true,map:gear(k,num,name),side:THREE.DoubleSide,envMapIntensity:.8}),true),W=.034,CL=0xfffffd,LS=0xfffffb;RM[CL]=[.87,0];RM[LS]=[.24,0];
 // o: which way is outwards on this limb. a runs round the limb with the outside in the middle, b from top to bottom
 const mk=f=>{const p=new Part();p.u=[];f(p);const m=p.mesh(mt);g.add(m);return m},round_=(p,rg,o,y0,y1,f)=>{p.reg=PRG[rg];p.tex=(x,y,z)=>[atan2(x,z*o)/TAU+.5,clamp((y-y0)/(y1-y0),.004,.996)];f();p.tex=null},body=(p,rg,y0,y1,f)=>{p.reg=PRG[rg];p.wide=true;p.tex=(x,y,z)=>[atan2(z,-x)/TAU+.5,clamp((y1-y)/(y1-y0),.004,.996)];f();p.tex=null;p.wide=false},sd=i=>i?-1:1;
 r.ua=[0,1].map(i=>mk(p=>round_(p,'ua',sd(i),-.07,.32,()=>p.loft([[-.075,0,0,.03,.034],[-.055,0,0,.054,.056],[-.01,.002,0,.073,.074],[.05,.004,0,.07,.069],[.12,.002,0,.062,.06],[.2,0,0,.058,.056],[.27,-.006,0,.057,.056],[.315,-.004,0,.05,.05],[.33,0,0,.03,.03]],CL,{wrinkle:W*1.25,sub:5}))));
 r.fa=[0,1].map(i=>mk(p=>{round_(p,'fa',sd(i),-.04,.262,()=>p.loft([[-.045,0,0,.03,.032],[-.025,-.002,0,.05,.05],[.02,.002,0,.056,.055],[.09,.004,0,.053,.05],[.18,0,0,.043,.041],[.235,0,0,.039,.038],[.258,0,0,.037,.037]],CL,{wrinkle:W*1.2,sub:5}));
  p.loft([[.244,0,0,.034,.036],[.256,0,0,.036,.038],[.268,.004,0,.032,.04],[.3,.008,0,.033,.046],[.335,.018,0,.031,.047],[.352,.028,0,.02,.04]],M_.glove,{pow:.75});p.loft([[.243,0,0,.0385,.0395],[.262,.001,0,.0375,.0405]],k.trim,{sub:1});for(let q=0;q<4;q++){const z=(q-1.5)*.0215;p.ball(V(.044,.322,z),.0125,M_.glove,1.5,1,.86);p.cyl(V(.052,.328,z),V(.062,.292,z),.0112,.0104,M_.glove,8);p.cyl(V(.062,.292,z),V(.048,.27,z),.0104,.0095,M_.glove,8)}p.box(V(.03,.342,0),.03,.008,.07,k.trim,-.5);p.ball(V(.045,.296,sd(i)*-.05),.0165,M_.glove,1.5,1,.95)}));
 r.th=[0,1].map(i=>mk(p=>round_(p,'th',sd(i),-.07,.5,()=>p.loft([[-.075,-.01,0,.07,.066],[-.04,-.012,0,.096,.09],[0,-.012,0,.106,.1],[.1,-.002,0,.1,.093],[.2,.003,0,.09,.084],[.3,.008,0,.081,.077],[.37,.016,0,.082,.077],[.42,.02,0,.084,.077],[.465,.014,0,.074,.07],[.5,.004,0,.05,.05]],CL,{wrinkle:W*.85,sub:5}))));
 r.sh=[0,1].map(i=>{const s=sd(i);return mk(p=>{round_(p,'sh',s,-.05,.16,()=>p.loft([[-.055,.004,0,.05,.05],[-.02,.006,0,.07,.066],[.04,.002,0,.07,.065],[.1,-.004,0,.068,.065],[.135,-.004,0,.07,.067]],CL,{wrinkle:W*.8,sub:4}));
  p.loft([[.1,-.004,0,.066,.063],[.118,-.004,0,.074,.07],[.16,-.006,0,.072,.068],[.26,-.002,0,.063,.059],[.34,.004,0,.055,.051],[.4,.012,0,.057,.051],[.44,.02,0,.056,.048]],(x,y)=>y<.128?M_.bootD:x<-.034&&y>.17&&y<.37?M_.bootD:M_.boot,{pow:.78});p.loft([[.135,.05,0,.021,.044],[.2,.052,0,.02,.046],[.29,.05,0,.017,.04],[.345,.046,0,.012,.03]],M_.bootD,{pow:.6});
  for(const y of[.165,.225,.285,.345]){p.box(V(.012,y,s*.0585),.082,.017,.013,M_.bootD,.12);p.box(V(.034,y+.003,s*.0675),.026,.021,.008,M_.al,.12);p.box(V(-.02,y-.003,s*.066),.018,.013,.006,k.trim,.12)}
  p.loft([[-.075,.425,.036,.036],[-.03,.42,.046,.042],[.05,.432,.038,.045],[.13,.445,.026,.046],[.185,.45,.018,.038],[.2,.452,.01,.022]].map(q=>[q[0],q[1],q[2],q[3],0]),x=>x>.13?M_.bootD:M_.boot,{axis:'x',pow:.75});p.loft([[-.078,.472,.011,.038,0],[.06,.474,.011,.048,0],[.194,.47,.009,.037,0]],M_.bootD,{axis:'x',pow:.6});p.box(V(.03,.442,s*.047),.09,.022,.006,k.trim,-.1);p.ball(V(.012,.4,s*.05),.02,M_.bootD,1,1,.5)})});
 r.to=mk(p=>{// hips in the pants, jersey hanging over them, collar, neck brace
  p.reg=PRG.th;p.tex=(x,y,z)=>[.2,.2];p.loft([[-.135,0,0,.085,.1],[-.07,-.01,0,.119,.15],[.0,-.01,0,.12,.162],[.04,-.006,0,.112,.156]],CL,{seg:26,wrinkle:.012});p.tex=null;
  body(p,'torso',-.06,.52,()=>p.loft([[-.066,-.012,0,.134,.17],[-.045,-.012,0,.139,.177],[.0,-.012,0,.133,.176],[.08,-.006,0,.12,.163],[.18,.0,0,.121,.162],[.28,-.002,0,.132,.181],[.36,-.006,0,.13,.198],[.42,-.008,0,.112,.19],[.465,-.004,0,.086,.146],[.495,.002,0,.07,.094],[.52,.006,0,.063,.072]],CL,{wrinkle:W*.8,seg:40,pow:.92,sub:6}));
  p.loft([[.5,.008,0,.058,.064],[.6,.02,0,.052,.056]],M_.glove,{seg:16});const R=new THREE.Matrix4().makeRotationX(PI/2);R.multiply(new THREE.Matrix4().makeScale(1,1.08,1));R.premultiply(new THREE.Matrix4().makeRotationZ(-.12)).setPosition(.006,.512,0);p.add(new THREE.TorusGeometry(.094,.0215,cutN(10,5),cutN(28,12)),M_.bk,R);p.add(new THREE.TorusGeometry(.094,.0085,cutN(6,4),cutN(28,12)),k.trim,R.clone().setPosition(.006,.533,0));p.box(V(-.112,.478,0),.02,.075,.05,M_.bk,.2);p.box(V(.098,.46,0),.018,.07,.05,M_.bk,-.3)});
 r.he=mk(p=>{// shell, chin bar, eyeport, goggles, peak
  const L=k.lid;body(p,'lid',-.135,.135,()=>p.loft([[-.135,-.01,0,.06,.062],[-.12,-.006,0,.095,.09],[-.07,-.004,0,.12,.108],[0,-.006,0,.136,.12],[.06,-.012,0,.13,.114],[.105,-.02,0,.1,.09],[.135,-.026,0,.05,.045]],LS,{pow:.92,seg:36,sub:6}));
  p.loft([[-.01,-.072,.062,.119,0],[.05,-.076,.056,.115,0],[.1,-.083,.048,.1,0],[.14,-.09,.041,.077,0],[.17,-.095,.032,.05,0],[.183,-.097,.02,.028,0]],L,{axis:'x',pow:.7,seg:28});p.loft([[.06,-.05,.012,.112,0],[.11,-.052,.012,.094,0],[.145,-.054,.01,.07,0]],k.trim,{axis:'x',pow:.7,seg:24});for(const z of[-1,1]){p.box(V(.165,-.09,z*.038),.02,.018,.026,M_.bk,0,z*.5);p.box(V(.02,-.055,z*.108),.11,.02,.012,k.trim,-.15);for(let i=0;i<3;i++)p.box(V(.1+i*.022,-.098+i*.001,z*(.098-i*.013)),.012,.03,.01,M_.bk,.3,z*.5)}p.box(V(.188,-.09,0),.012,.024,.036,M_.bk);
  p.loft([[.06,.004,.052,.104,0],[.1,.002,.054,.098,0],[.128,0,.05,.084,0]],M_.bk,{axis:'x',pow:.6,seg:26});p.loft([[.108,.002,.049,.094,0],[.134,.0,.047,.082,0],[.141,-.001,.043,.072,0]],k.trim,{axis:'x',pow:.62,seg:26});p.loft([[.118,.002,.04,.084,0],[.138,.0,.037,.072,0],[.15,-.001,.028,.05,0]],M_.lens,{axis:'x',pow:.62,seg:26});p.loft([[-.019,-.006,0,.1385,.1225],[.021,-.008,0,.138,.122]],M_.bk,{pow:.92,seg:32,sub:1});p.loft([[-.006,-.006,0,.1395,.1235],[.007,-.007,0,.1395,.1235]],k.trim,{pow:.92,seg:32,sub:1});p.loft([[-.15,-.004,0,.07,.075],[-.125,-.004,0,.092,.09],[-.108,-.004,0,.09,.088]],M_.glove,{seg:26});for(const z of[-1,1]){p.box(V(-.125,.05,z*.045),.02,.022,.03,M_.bk,.3);p.box(V(-.118,-.05,z*.04),.02,.018,.04,M_.bk,-.2);p.box(V(.07,.1,z*.05),.05,.012,.022,M_.bk,-.45);p.cyl(V(.0,.075,z*.098),V(0,.076,z*.107),.012,.01,M_.al,10)}
  p.loft([[-.02,.118,.012,.07,.012],[.08,.122,.012,.088,.018],[.18,.108,.009,.086,.018],[.27,.082,.005,.07,.014],[.285,.077,.003,.05,.008]],lumi(L)>200?k.jersey:L,{axis:'x',pow:.55,seg:24});for(const z of[-1,1])p.box(V(.2,.112,z*.034),.1,.004,.014,k.trim,-.27)});
 return r}
const _d=V(0,0,0),_x=V(0,0,0),_z=V(0,0,0),_m=new THREE.Matrix4(),_j=V(0,0,0),_a=V(0,0,0);
function aim(mesh,a,b,front){_d.copy(b).sub(a).normalize();_z.crossVectors(front,_d).normalize();_x.crossVectors(_d,_z);_m.makeBasis(_x,_d,_z);mesh.quaternion.setFromRotationMatrix(_m);mesh.position.copy(a)}
function limb(m1,m2,a,b,l1,l2,pole,front){const d=b.clone().sub(a),D=min(d.length(),(l1+l2)*.998);d.normalize();const k=(D*D+l1*l1-l2*l2)/(2*D),h=sqrt(max(0,l1*l1-k*k)),q=pole.clone().addScaledVector(d,-pole.dot(d)).normalize();_j.copy(a).addScaledVector(d,k).addScaledVector(q,h);aim(m1,a,_j,front);aim(m2,_j,a.clone().addScaledVector(d,D),front)}
function poseBike(k,b,dt,fp){
 k.root.position.set(b.x,b.y,b.z);k.root.rotation.set(0,b.psi,b.th,'YZX');
 k.air=(k.air||0)+((b.crash?.3:b.gr||b.gf?0:1)-(k.air||0))*min(1,6*dt);const RB=k.b.road,pv=-(RB?.79:.76)*(1-k.air),c=cos(b.phi),s=sin(b.phi);k.tilt.rotation.x=b.phi;k.tilt.position.set(0,pv-pv*c,-pv*s);
 k.cr=lerp(k.cr??b.cr,b.cr,min(1,40*dt));k.cf=lerp(k.cf??b.cf,b.cf,min(1,40*dt));
 const ry=WY+k.cr+(k.rdy||0);k.rw.position.set(-WX,ry,0);k.rm.rotation.z=b.sr;k.swing.rotation.z=atan2(-(ry+.355),.5525);
 const hv=hypot(b.vx||0,b.vz||0),da=!RB&&!b.crash&&(b.gr||b.gf)&&hv>4?clamp(wrap(atan2(-b.vz,b.vx)-b.psi),-.7,.7):0;k.da=lerp(k.da||0,da,min(1,10*dt));
 k.st=lerp(k.st||0,k.da*.75-b.steer*(RB?clamp(1.6/max(4,abs(b.vf||0)),.02,.3):lerp(clamp(5/max(4,abs(b.vf||0)),.1,.5),.2,k.air))+(RB&&b.sideSlip>1.2&&b.gr?b.steer*clamp(b.sideSlip*.09,0,.4):0),min(1,12*dt));k.steer.quaternion.setFromAxisAngle(k.axis,k.st);
 const T0=k.cf*(k.tf||1.127);k.low.position.set(k.axis.x*T0,k.axis.y*T0,0);k.fw.position.set(WX-(k.hx??HX)+k.axis.x*T0,WY+(k.fdy||0)-(k.hy??HY)+k.axis.y*T0,0);k.fm.rotation.z=b.sf;
 if(dt>0)[[b.sf,k.fm],[b.sr,k.rm]].forEach(([a,m],i)=>{const o=k.ws??=[a,a],v=k.wv??=[0,0];v[i]+=(min(120,abs(a-o[i])/dt)-v[i])*min(1,16*dt);o[i]=a;const f=v[i]>(m.visible?25:20);m.visible=!f;k.smear[i].visible=f});
 // engine shake at idle and on the gas
 const vib=b.crash||k.b.ev?0:(.0006+.0007*(b.in?.g||0));k.body.position.set((Math.random()-.5)*vib,(Math.random()-.5)*vib,0);
 const r=k.rd;r.g.visible=true;
 if(b.crash&&b.body){const q=b.body;if(r.g.parent!==k.root.parent)k.root.parent.attach(r.g);r.g.rotation.set(sin(q.a*.4)*.6,b.psi,q.a,'YZX');r.g.position.set(.05,-.38,0).applyQuaternion(r.g.quaternion).add(_a.set(q.x,q.y+.1,q.z))}
 else{if(r.g.parent!==k.tilt)k.tilt.add(r.g);r.g.position.set(0,0,0);r.g.rotation.set(0,0,0)}
 if(RB)return roadPose(k,b,dt,fp);
 const on=k.air<.5,turn=abs(b.steer),spd=abs(b.vf||0),sitT=on&&!b.crash?smooth(.35,.8,turn)*smooth(2,6,spd)+smooth(2.5,.5,spd):0;k.sit=lerp(k.sit||0,min(1,sitT),min(1,6*dt));
 {const h=min(dt,.034),w=17,e=clamp((b.cr+b.cf)/2-.08,-.05,.25)*1.05-.05*k.air-(k.abs||0);k.av=(k.av||0)+(e*w*w-1.7*w*(k.av||0))*h;k.abs=clamp((k.abs||0)+k.av*h,-.09,.27)}
 // the rider looks through the bend, and down at the landing when in the air
 const eye=!b.crash&&T?.cx&&b.ti!=null&&spd>3?wrap(trackDir(b.ti,5+spd*.75)-b.psi):0;k.eye=lerp(k.eye||0,abs(eye)<1.5?clamp(eye,-.75,.75):0,min(1,5*dt));
 // the body answers acceleration and braking: forward on the gas, back on the brakes
 const push=clamp((b.in?.g||0)*.35-(b.in?.b||0)*.7,-.7,.35)*(1-k.air);k.ln=lerp(k.ln||0,clamp(b.lean+push,-1,1),min(1,6*dt));
 const S=k.sit,ln=k.ln,ab=k.abs,cr=b.crash?.35:0,hip=V(lerp(-.3+ln*.13,-.12+ln*.07,S),lerp(.36-ab-abs(ln)*.03,.235,S)-cr*.3,-b.phi*lerp(.17,.05,S)*lerp(1,-.6,k.air)),ch=V(lerp(.08+ln*.14,.04+ln*.12,S),lerp(.715-ab*.8-max(0,ln)*.07,.7,S)-cr*.5,hip.z*1.25+(b.crash?0:b.phi*.05*S-k.da*.12)),F=V(1,0,0),tor=ch.clone().sub(hip).normalize();
 aim(r.to,hip,ch,F);const sho=hip.clone().addScaledVector(tor,.41),neck=hip.clone().addScaledVector(tor,.59);
 r.he.position.copy(neck).add(V(.045,.068,0));r.he.rotation.set(-b.phi*(b.crash?0:.55),clamp(k.eye-b.steer*.12,-.8,.8),clamp(-b.th*.4,-.45,.45)+.03-k.air*.16,'YZX');
 for(const i of[0,1]){const z=i?1:-1,hb=A2(k,.243,-.055,z*.335);limb(r.ua[i],r.fa[i],V(sho.x,sho.y,sho.z+z*.165),b.crash?V(.45,.6-i*.35,z*.45):hb,.3,.3,V(-.4,lerp(.2,z*b.steer>0?-.05:.3,turn),z*.85),F);
  const foot=b.crash?V(-.35+i*.3,-.5,z*.25):V(-.17,-.41,z*.185),out=on&&!b.crash&&(z*b.steer>.55||z*k.da<-.2&&spd<20)&&spd>3?max(S,abs(k.da)>.2?.8:0):0;k['lg'+i]=lerp(k['lg'+i]||0,out,min(1,8*dt));foot.lerp(V(.4,-.5,z*.42),k['lg'+i]);
  limb(r.th[i],r.sh[i],V(hip.x,hip.y-.04,hip.z+z*.085),foot.add(V(-.01,.055,0)),.43,.43,V(1,.25,z*.22),F)}
 r.he.visible=!fp;r.to.visible=!fp;k.head=neck}
function A2(k,t,o,z){const a=k.axis;_a.set(a.x*t+a.y*o,a.y*t-a.x*o,z).applyQuaternion(k.steer.quaternion);return V((k.hx??HX)+_a.x,(k.hy??HY)+_a.y,_a.z)}
