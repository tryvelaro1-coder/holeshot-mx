/* Downtown: the street circuit's roads, walls, buildings, park and bay. Everything is made here from a plan of the lap. */

/* triangles gathered per 90 m square, so whatever is off camera costs nothing */
class Heap{constructor(mt,o={}){this.m=mt;this.o=o;this.c={}}
 cell(x,z){const s=this.o.cell||90;return this.c[floor(x/s)+','+floor(z/s)]??={p:[],n:[],u:[],a:[],c:[],i:[]}}
 /* corners in order round the face, seen from outside */
 quad(P,n,U,a,col,at){const h=at||this.cell((P[0][0]+P[2][0])/2,(P[0][2]+P[2][2])/2),k=h.p.length/3;P.forEach((q,i)=>{h.p.push(...q);h.n.push(...(n.length==4?n[i]:n));h.u.push(...(U?U[i]:[0,0]));if(this.o.attr)h.a.push(...(a[0].length?a[i]:a));if(this.o.col)h.c.push(...col)});h.i.push(k,k+1,k+2);if(P.length>3)h.i.push(k,k+2,k+3);return this}
 build(){const out=[];for(const h of Object.values(this.c)){if(!h.i.length)continue;const g=new THREE.BufferGeometry(),A=(n,a,s)=>g.setAttribute(n,new THREE.Float32BufferAttribute(a,s));A('position',h.p,3);A('normal',h.n,3);A('uv',h.u,2);if(this.o.attr)A(this.o.attr[0],h.a,this.o.attr[1]);if(this.o.col)A('color',h.c,3);g.setIndex(h.i);g.computeBoundingSphere();const m=new THREE.Mesh(g,this.m);m.castShadow=this.o.shadow!==false;m.receiveShadow=true;if(this.o.order!=null)m.renderOrder=this.o.order;world.add(m);out.push(m)}return out}}
const rgb=(()=>{const c=new THREE.Color();return h=>(c.set(h),[c.r,c.g,c.b])})();
/* a box turned about its centre. f: which faces, as front back left right top bottom */
function slab(H,x,y,z,w,h,d,r,col,f='fblrt',a){const c=cos(r),s=-sin(r),X=(u,v)=>x+u*c-v*s,Z=(u,v)=>z+u*s+v*c,a0=w/2,b=d/2,y1=y+h,F=(p,n,L,q)=>H.quad(p.map(([u,yy,v])=>[X(u,v),yy,Z(u,v)]),[n[0]*c-n[2]*s,n[1],n[0]*s+n[2]*c],[[0,q[0]],[L,q[0]],[L,q[1]],[0,q[1]]],a?.call?a(L):a,col);
 if(f.includes('f'))F([[-a0,y,b],[a0,y,b],[a0,y1,b],[-a0,y1,b]],[0,0,1],w,[y,y1]);if(f.includes('b'))F([[a0,y,-b],[-a0,y,-b],[-a0,y1,-b],[a0,y1,-b]],[0,0,-1],w,[y,y1]);
 if(f.includes('r'))F([[a0,y,b],[a0,y,-b],[a0,y1,-b],[a0,y1,b]],[1,0,0],d,[y,y1]);if(f.includes('l'))F([[-a0,y,-b],[-a0,y,b],[-a0,y1,b],[-a0,y1,-b]],[-1,0,0],d,[y,y1]);
 if(f.includes('t'))F([[-a0,y1,b],[a0,y1,b],[a0,y1,-b],[-a0,y1,-b]],[0,1,0],w,[0,d]);if(f.includes('u'))F([[-a0,y,-b],[a0,y,-b],[a0,y,b],[-a0,y,b]],[0,-1,0],w,[0,d])}

/* ---------- Fronts of buildings. Bays, windows, rooms behind the glass and shops are all worked out per dot from the wall's size ---------- */
const FSTYLE=[/* floor height, bay width, window half-width share, sill, head share */
 [3.6,1.55,.47,.06,.97],[3.7,2.9,.27,.75,.8],[3.4,2.6,.26,.8,.78],[3.5,4.2,.44,.95,.82],[3.3,3.9,.4,.12,.86],[3.4,3.1,.24,.7,.82]];
/* signs over the shops: made-up everyday names */
const SHOPS=[['CAFÉ','#7a2418','#f6ead2'],['BOOKS','#1d3a2c','#e9d9a8'],['BAKERY','#e8c14a','#3a2412'],['MARKET','#1f5f3a','#ffffff'],['PHARMACY','#ffffff','#1d8a4c'],['FLOWERS','#f0dfe4','#8a2f55'],['BARBER','#14233b','#ffffff'],['PIZZA','#c4261c','#fff3d6'],['CINEMA','#101014','#ffcf4a'],['BIKES','#ff5a1f','#ffffff'],['COFFEE','#2b1d16','#e8d3b4'],['FRUIT','#e0762a','#fff6e0'],['ARCADE','#2a1550','#7ef0ff'],['NOODLES','#a81c22','#ffe08a'],['HOTEL','#12243f','#f0e3c0'],['TAILOR','#3a3f46','#e9e6de']];
let shopT=null;const shopTex=()=>shopT??=(()=>{const t=canvasTex(512,1024,(g,w,h)=>{const k=h/16;SHOPS.forEach(([s,b,f],i)=>{g.fillStyle=b;g.fillRect(0,i*k,w,k);g.fillStyle=f;g.textAlign='center';g.textBaseline='middle';g.font=`${i%3?'':'italic '}800 ${k*.78}px ${FONT}`;try{g.letterSpacing='6px'}catch{}g.fillText(s,w/2,(i+.55)*k,w*.88)})});t.keep=true;return t})();
const CU={dk:{value:0},hint:{value:new THREE.Vector4(0,0,0,0)},wet:{value:0},AO:{value:null},aob:{value:new THREE.Vector4()},RF:{value:null},rfs:{value:new THREE.Vector4()},rvp:{value:new THREE.Matrix4()},amb:{value:new THREE.Color()}};
let FAC=null;
function facade(){if(FAC)return FAC;const m=new THREE.MeshStandardMaterial({roughness:.85,envMapIntensity:.75});m.defines={...m.defines,...(LITE?{LITE:1}:{}),EASY:1};m.customProgramCacheKey=()=>'facade';m.onBeforeCompile=s=>{Object.assign(s.uniforms,{tD:{value:TD},tS:{value:shopTex()},dk:CU.dk,amb:CU.amb,ct:CT});
 s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 aB;varying vec4 vB;varying vec2 vM;varying vec3 vW,vN0;').replace('#include <begin_vertex>','#include <begin_vertex>\nvB=aB;vM=uv;vW=(modelMatrix*vec4(position,1.)).xyz;vN0=normal;');
 s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
 varying vec4 vB;varying vec2 vM;varying vec3 vW,vN0;uniform sampler2D tD,tS;uniform float dk,ct;uniform vec3 amb;
 float hh(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
 const vec4 SA[6]=vec4[6](${FSTYLE.map(q=>`vec4(${q.slice(0,4).map(v=>v.toFixed(3)).join()})`).join()});const float SH[6]=float[6](${FSTYLE.map(q=>q[4].toFixed(3)).join()});
 // stone, brick, plaster and panel colours
 vec3 wallc(int t,float s){float a=fract(s*7.13),b=fract(s*3.71);
  if(t==0)return mix(vec3(.16,.18,.2),vec3(.42,.44,.46),step(.5,a)*b);
  if(t==1)return mix(vec3(.6,.53,.42),vec3(.68,.65,.58),a)*mix(.82,1.06,b);
  if(t==2)return mix(mix(vec3(.38,.15,.1),vec3(.5,.26,.17),a),vec3(.62,.5,.38),step(.78,b));
  if(t==3)return mix(vec3(.46,.45,.43),vec3(.62,.6,.56),a);
  if(t==4)return mix(vec3(.82,.79,.72),vec3(.86,.72,.56),step(.55,a)*b);
  return a<.2?vec3(.78,.58,.42):a<.4?vec3(.74,.67,.46):a<.6?vec3(.56,.62,.6):a<.8?vec3(.75,.5,.42):vec3(.78,.74,.66);}
 vec4 glow_;
 `).replace('#include <color_fragment>',`
 int st=int(vB.x+.5);float sd=vB.y,len=vB.z,Hb=vB.w,rf=.86,mt=0.;vec3 em=vec3(0.),V3=normalize(vW-cameraPosition),N3=normalize(vN0);
 if(N3.y>.5||st>5){vec3 a=st==7?vec3(.7,.68,.63):st==8?vec3(.08,.085,.1):vec3(.2,.2,.21);a*=.75+.5*texture2D(tD,vW.xz*.05).r;diffuseColor.rgb=a;}
 else{vec4 S=SA[st];float fh=S.x*(.96+.1*fract(sd*5.3)),g0=st==0?5.2:4.7,bw=len/max(1.,floor(len/S.y+.5)),x=vM.x,y=vM.y;bool gr=y<g0;if(gr)bw=len/max(1.,floor(len/5.2+.5));
  float n=(texture2D(tD,vec2(x+vW.x+vW.z,y)*.043).r-.45),fl=gr?-1.:floor((y-g0)/fh),c=floor(x/bw);vec2 l=vec2(x-(c+.5)*bw,gr?y:y-g0-fl*fh),px=vec2(max(length(vec2(dFdx(x),dFdy(x))),.0004),max(length(vec2(dFdx(y),dFdy(y))),.0004));
  float ds=length(vW-cameraPosition),id=hh(vec2(c+sd*911.,fl+sd*417.)),id2=hh(vec2(c+sd*317.,fl*1.7+sd*713.)),far=smoothstep(.3,.8,max(px.x/bw,px.y/fh));
  vec3 T3=vec3(N3.z,0.,-N3.x),r=vec3(dot(V3,T3),V3.y,max(.05,-dot(V3,N3)));vec3 wc=wallc(st,sd);
  // stained and washed by rain: streaks run down, darker close to the street
  wc*=1.+n*.35;wc*=mix(.72,1.,smoothstep(0.,2.2,y));wc*=1.-.18*smoothstep(.45,.8,texture2D(tD,vec2(x*.11,y*.012)+sd).r);
  bool top=y>Hb-1.15;float wx,y0,y1;if(gr){wx=bw*.5-.42;y0=st==0?.06:.42;y1=st==0?4.4:3.15;}else{wx=bw*S.z;y0=fh*0.+S.w;y1=fh*SH[st];}
  if(st==1){wc*=1.-.22*(1.-smoothstep(0.,max(.035,px.y),abs(fract(y/.62)-.5)*.62))*(1.-far)*step(.3,y);}
  if(st==2&&ds<70.){float ro=fract(y/.15),br=smoothstep(.0,.12+px.y*6.,ro)*smoothstep(1.,.88-px.y*6.,ro);wc*=mix(1.,.82+.18*br+.25*(hh(floor(vec2(x/.24+.5*floor(y/.075),y/.075)))-.5),clamp(1.-px.y*9.,0.,1.));}
  // the opening, set back into the wall so its sides show
  float rec=st==0?.05:gr?.35:.24;vec2 q=l+r.xy/r.z*rec;vec2 ce=vec2(0.,(y0+y1)*.5),ha=vec2(wx,(y1-y0)*.5),e0=abs(l-ce)-ha,e1=abs(q-ce)-ha;
  float op=clamp(.5-e0.x/px.x,0.,1.)*clamp(.5-e0.y/px.y,0.,1.);if(top)op=0.;op=mix(op,top?0.:(2.*wx/bw)*((y1-y0)/fh),gr?0.:far);
  vec3 col=wc,sf=wc;float lit=0.;
  // sills, heads and string courses catch the light
  if(st!=0&&!gr){float tr=smoothstep(px.y,0.,abs(l.y-y0+.06)-.06)*step(abs(l.x),wx+.12)+smoothstep(px.y,0.,abs(l.y-y1-.07)-.07)*step(abs(l.x),wx+.1)*(st==3?0.:1.);col=mix(col,wc*1.28+.02,clamp(tr,0.,1.)*(1.-far)*.8);if(st==4)col=mix(col,wc*.62,smoothstep(.12,.0,l.y)*(1.-far));}
  if(op>.002){float in_=clamp(.5-e1.x/px.x,0.,1.)*clamp(.5-e1.y/px.y,0.,1.);in_=mix(in_,1.,far);
   // frame bars across the glass
   float nb=gr?2.:st==3?3.:st==1||st==5||st==2?1.:st==4?2.:1.,g1=wx*2./nb,bx=abs(mod(q.x+wx,g1)),bar=st==0?0.:smoothstep(.045+px.x,.045,min(bx,g1-bx));if(st==1||st==2||st==5)bar=max(bar,smoothstep(.04+px.y,.04,abs(q.y-mix(y0,y1,.62))));bar=max(bar,smoothstep(.06+px.x,.05,-max(e1.x,e1.y)));if(st==0){float t=smoothstep(.05+px.x,.05,wx+.04-abs(q.x));bar=max(t,smoothstep(.09+px.y,.09,abs(l.y-y0)));}bar*=1.-far;
   // a room behind: the ray meets its back wall, a side wall, the ceiling or the floor
   float Dp=gr?5.5:4.2;vec2 rq=vec2(q.x,q.y);float rw=bw*.5;vec3 o3=vec3(rq,0.),t3=vec3(((r.x>0.?rw:-rw)-o3.x)/(abs(r.x)<.001?.001:r.x),((r.y>0.?fh-.35:0.)-o3.y)/(abs(r.y)<.001?.001:r.y),Dp/r.z);if(gr)t3.y=((r.y>0.?st==0?4.7:3.6:0.)-o3.y)/(abs(r.y)<.001?.001:r.y);t3=max(t3,vec3(0.));float t=min(t3.x,min(t3.y,t3.z));vec3 hp=o3+r*t;
   float occ=step(hh(vec2(id*91.,sd*13.)),gr?.93:st==0||st==3?mix(.42,.6,sd):.4);lit=occ;vec3 room=mix(vec3(.62,.52,.4),vec3(.55,.58,.6),step(.5,id2))*(.6+.6*id);if(t==t3.y)room*=r.y>0.?1.25:.35;else if(t==t3.x)room*=.72;else{float fu=step(.45,hh(floor(vec2(hp.x*1.3+id*50.,hp.y*1.1))+id*70.));room*=hp.y<(gr?2.2:1.3)?mix(1.,.38,fu):1.;}
   #ifndef LITE
   if(gr){float sh=step(.12,fract(hp.y/.55));room=mix(room,vec3(.5+.5*sin(id*40.+floor(hp.x*3.)*2.),.5+.5*sin(id*17.+floor(hp.y/.55)*3.),.4)*.6,step(t,t3.z+.001)*step(t3.z,t+.001)*sh*.6);}
   #endif
   room*=1./(1.+hp.z*.18);room*=mix(1.,.45+1.1*smoothstep(0.,gr?3.2:fh-.4,hp.y),dk);vec3 lc=id2<.62?vec3(1.,.7,.4):id2<.9?vec3(.95,.93,.85):vec3(.6,.8,1.);
   // blinds pulled down part of the way, curtains at the sides
   if(!gr&&st!=0){float bl=step(.55,id)*(y1-y0)*(id2*.75+.1),cu=step(id,.3)*wx*.34;float k=max(step(y1-bl,q.y),step(wx-cu,abs(q.x)));vec3 fb=mix(vec3(.72,.68,.6),vec3(.55,.3,.22),step(.8,fract(id*9.)))*(.8+.2*sin(q.x*(k>0.&&abs(q.x)>wx-cu?60.:0.)));room=mix(room,fb*.8,k*(1.-far));}
   if(st==0){room*=.55;}
   float day=1.-dk;vec3 inner=room*(amb*(gr?.17:.12)*day+lc*lit*(dk*(gr?2.6:1.55+1.3*step(.86,id))+day*(gr?.05:.012)));
   // coated glass on the towers mirrors the sky, ordinary windows only at a flat angle
   vec3 tint=st==0?mix(mix(vec3(.3,.44,.5),vec3(.42,.5,.52),fract(sd*9.)),vec3(.5,.42,.32),step(.8,fract(sd*4.7))):vec3(.5);float me=st==0?.72:st==3?.4:.24;
   vec3 gc=tint,ge=inner*(1.-me*.8);float grr=.07;
   sf=mix(wc*.45,gc,in_);float gm=me*in_;vec3 fr=st==0?vec3(.1,.105,.11):fract(sd*2.9)<.5?vec3(.7):vec3(.09);sf=mix(sf,fr,bar*in_);gm*=1.-bar;ge*=in_*(1.-bar);
   if(st==0&&!gr){float sp=smoothstep(px.y,0.,l.y-S.w-.5)*(1.-far);sf=mix(sf,tint*.55,sp*.7);ge*=1.-sp;}
   col=mix(col,sf,op);rf=mix(rf,mix(.75,grr,in_*(1.-bar)),op);mt=gm*op;em+=ge*op;}
  if(gr&&st!=0&&fract(sd*6.1)<.86){// name board over each shop
   float sy=(y-3.38)/.95,has=step(.18,id2);if(sy>0.&&sy<1.){vec2 su=vec2((l.x+wx)/(wx*2.),sy);float k=step(0.,su.x)*step(su.x,1.);float ro=floor(id*15.99);vec3 b=pow(texture2D(tS,vec2(clamp((su.x-.5)*(wx*2.)/3.4+.5,.01,.99),1.-(ro+1.-clamp(sy,.02,.98))/16.)).rgb,vec3(1.));col=mix(col,b,k*has);rf=mix(rf,.5,k*has);em+=b*k*has*dk*(.9+1.9*step(.5,id2));mt*=1.-k*has;}}
  if(top)col=mix(wc*1.12,wc*.7,smoothstep(.2,0.,Hb-y));
  diffuseColor.rgb=col;}
 `).replace('#include <roughnessmap_fragment>','float roughnessFactor=rf;').replace('#include <metalnessmap_fragment>','float metalnessFactor=mt;').replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=em;')};return FAC=m}

/* ---------- The road: one long ribbon between the walls. Everything painted or worn into it is worked out from the distance round the lap ---------- */
let ROADM=null;
/* a wet road is a rough mirror. computers draw the street upside down and blur it; phones look up which lamps the ray would meet */
const LMR=541,WETR=LITE?`
 #if NUM_DIR_LIGHT_SHADOWS > 1
 if(wet>0.&&directionalLights[1].color.b<0.){vec3 V_=normalize(vW-cameraPosition);vec2 wob=(texture2D(tG,vW.xz*.7).rg-.5)*.05*(1.-pud);float f=.05+.95*pow(1.-clamp(-V_.y,0.,1.),4.);vec2 st=V_.xz/max(.03,-V_.y)+wob;vec3 g=vDirectionalShadowCoord[1].xyz;vec2 sc=vec2(.5,-.5)/${LMR.toFixed(1)};vec3 a=texture2D(directionalShadowMap[1],g.xy+st*8.*sc).rgb,b=texture2D(directionalShadowMap[1],g.xy+st*2.6*sc).rgb;reflectedLight.indirectSpecular+=(a*a*.5+b*b*.35)*f*mix(.35,1.,pud);}
 #endif
`:`if(wet>0.&&rfs.x>.5){vec3 V_=normalize(vW-cameraPosition);vec2 c=vRc.xy/vRc.w*.5+.5;float gl=mix(.8,.06,pud);vec2 w=(vec2(texture2D(tG,vW.xz*.83).r,texture2D(tG,vW.xz*.83+.5).r)-.5)*mix(.05,.012,pud);vec3 s=vec3(0.);for(int i=0;i<5;i++){float k=(float(i)-2.)*gl;s+=texture2D(RF,c+w*vec2(1.,2.6)+vec2(0.,k*.045),mix(2.2,.4,pud)).rgb;}s*=.2;float f=.045+.955*pow(1.-clamp(-V_.y,0.,1.),4.2);reflectedLight.indirectSpecular=mix(reflectedLight.indirectSpecular,min(s,vec3(9.))*f*mix(.8,1.15,pud),.85);}`;
function roadMat(){const m=new THREE.MeshStandardMaterial({roughness:.9,envMapIntensity:.8});m.defines={...m.defines,...(LITE?{LITE:1}:{})};m.customProgramCacheKey=()=>'road';m.onBeforeCompile=s=>{Object.assign(s.uniforms,{tD:{value:TD},tG:{value:TG},hint:CU.hint,wet:CU.wet,AO:CU.AO,aob:CU.aob,RF:CU.RF,rfs:CU.rfs,rvp:CU.rvp,ct:CT,W0:{value:T.w},LP:{value:T.L}});
 s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 aR;attribute vec4 aS;varying vec4 vR,vS,vRc;varying vec3 vW;uniform mat4 rvp;').replace('#include <begin_vertex>','#include <begin_vertex>\nvR=aR;vS=aS;vW=position;vRc=rvp*vec4(position,1.);');
 s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
 varying vec4 vR,vS,vRc;varying vec3 vW;uniform sampler2D tD,tG,AO,RF;uniform vec4 hint,aob,rfs;uniform float wet,ct,W0,LP;
 float hq(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
 float ln(float d,float w,float p){return smoothstep(w+p,w-p*.2,abs(d));}float pud=0.,rgh=.9;vec3 glo=vec3(0.);`)
 .replace('#include <color_fragment>',`
 {float lat=vR.x,s=vR.y,line=vR.z,plan=vR.w,al=abs(lat),kb=lat>0.?vS.y:vS.x,wall=lat>0.?vS.w:vS.z;vec2 q=vW.xz;float ds=length(vW-cameraPosition),pw=max(fwidth(lat),.002),ps=max(fwidth(s),.002);if(ps>50.)ps=.1;
 float n1=texture2D(tD,q*.021).r,n2=texture2D(tG,q*.13).r,n3=texture2D(tD,q*.9).r,ag=texture2D(tG,q*2.7).r;
 // resurfaced in lanes and patches at different times
 float lane=floor((lat+W0)/3.5),pt=hq(vec2(floor(s/37.),lane)),p2=step(.84,hq(vec2(floor(s/6.5),floor((lat+W0)/2.3)+40.)));vec3 c=mix(vec3(.083,.083,.086),vec3(.128,.126,.122),pt*.55+n1*.5);c*=mix(1.,.74,p2*.8);
 float near=1.-smoothstep(14.,46.,ds);c*=1.+(ag-.5)*.75*near+(n3-.45)*.3*(1.-smoothstep(30.,90.,ds))+(n2-.5)*.3;
 // seams and tar-filled cracks
 float sm=ln(mod(lat+W0+1.75,3.5)-1.75,.02,pw);sm=max(sm,ln(mod(s,37.)-.5,.025,ps));float cr=abs(texture2D(tD,q*.031+.37).r-.5);sm=max(sm,smoothstep(.007+pw*.012,.002,cr)*smoothstep(.6,.72,texture2D(tG,q*.017).r)*.6);c=mix(c,vec3(.03),sm*.6*(1.-smoothstep(25.,80.,ds)));
 // the old town markings are worn thin where the race runs
 float rub=exp(-pow((lat-line)/1.25,2.)),wr=smoothstep(.2,.65,n3*.6+n2*.4+.18)*(1.-rub*.75);float mk=0.;
 mk=max(mk,ln(al-3.5,.06,pw)*step(fract(s/12.),.42)*wr*.55);vec3 ye=vec3(0.);float yl=max(ln(lat-.14,.05,pw),ln(lat+.14,.05,pw))*wr*.42;
 c=mix(c,vec3(.62,.61,.57),mk);c=mix(c,vec3(.6,.42,.07),yl);
 // rubber laid down along the racing line, with streaks of single tyres
 float st=texture2D(tG,vec2((lat-line)*.55,s*.004)).r;c*=1.-rub*(.4+.32*st)*(.75+.5*n1);rgh=mix(.92,.72,rub*.7);rgh-=.1*p2;
 // fresh white edge lines, then the kerbs
 float ed=ln(al-(W0-.12),.075,pw)*(1.-kb);c=mix(c,vec3(.72,.72,.7)*(.8+.3*n3),ed*.92);
 if(al>W0-.06){float k=smoothstep(.45,.55,kb),z=step(.5,fract(s/2.4));float aa=clamp((abs(fract(s/2.4+.25)-.5)-.25)*2.4/ps*.5+.5,0.,1.);vec3 kc=mix(vec3(.72,.70,.66),vec3(.62,.055,.03),mix(aa,.5,smoothstep(.5,1.4,ps)));kc*=.72+.45*n3;kc=mix(kc,vec3(.04),rub*.35+.25*smoothstep(.55,.8,n2));
  // run-off outside the fast corners is painted in wide bands
  float ro=step(W0+1.6,wall)*step(W0+.02,al);vec3 rc=mix(vec3(.05,.17,.3),vec3(.62,.6,.56),smoothstep(-ps,ps,sin((s+al*1.2)*.62)*.8));rc=mix(rc,c,.25+.45*smoothstep(.4,.75,n2));c=mix(c,rc,ro*(1.-k)*smoothstep(W0+.1,W0+.5,al)*.8);c=mix(c,kc,k*step(al,W0+.86));rgh=mix(rgh,.6,k);}
 // litter and dust gather against the wall
 c=mix(c,vec3(.16,.145,.12)*(.7+.5*n3),smoothstep(.9,.1,wall-al)*.55*(.4+n1));
 float occ=1.;
 // rain: dark, shiny, and standing in the low spots
 if(wet>0.){pud=smoothstep(.5,.78,n1*.75+n2*.3+.1*(1.-rub));pud=max(pud,smoothstep(1.4,.2,wall-al)*.8);c*=mix(.55,.38,pud);rgh=mix(mix(.34,.24,rub),.05,pud);}
 // the coach's line: green is flat out, amber ease off, red brake now
 if(hint.x>.5){float d=mod(s-hint.y+LP,LP);if(d<170.&&d>3.){float va=sqrt(plan*plan+14.*d),e=hint.z-va;vec3 h=e>4.?vec3(.95,.04,.02):e>-3.?vec3(.95,.55,.03):vec3(.05,.75,.18);float w=ln(lat-line,.17,pw)*smoothstep(3.,11.,d)*smoothstep(170.,110.,d)*step(fract(s/3.),.7);c=mix(c,h*.8,w*.75);glo+=h*w*.3;}}
 diffuseColor.rgb=c;}
 `).replace('#include <roughnessmap_fragment>','float roughnessFactor=rgh;').replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=glo;')
 .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
 {vec2 q=vW.xz;float k=(1.-smoothstep(5.,30.,length(vViewPosition)))*(1.-pud);
 #ifndef LITE
 if(k>0.){float h=texture2D(tG,q*2.7).r,hx=dFdx(h),hy=dFdy(h);vec3 sx=-dFdx(vViewPosition),sy=-dFdy(vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx);float dt=dot(sx,r1);normal=normalize(abs(dt)*normal-sign(dt)*(hx*r1+hy*r2)*.004*k);}
 #endif
 }`).replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
 {float o=texture2D(AO,(vW.xz-aob.xy)*aob.zw).a;reflectedLight.indirectDiffuse*=o*vec3(1.12,1.,.84);reflectedLight.indirectSpecular*=mix(o,1.,.35);${WETR}}`)};return ROADM=m}
/* the ribbon itself. aR: metres off centre, metres round the lap, racing line, planned speed. aS: kerbs and walls either side */
function ribbon(){const m=roadMat(),st=round(2/T.ds),n=Math.ceil(T.M/st),K=[-1,-.5,0,.5,1],CHN=60;for(let c=0;c<n;c+=CHN){const P=[],N=[],R=[],S=[],I=[];for(let j=c;j<min(n,c+CHN);j++){const a=j*st,b=min(T.M,a+st),s=((a-T.start+T.M)%T.M)*T.ds,k0=P.length/3;for(const[i0,s0]of[[a,s],[b,s+(b-a)*T.ds]]){const i=i0%T.M;for(const k of K){const lat=k*wallTo(i,k<0?-1:1);P.push(T.cx[i]-T.dz[i]*lat,0,T.cz[i]+T.dx[i]*lat);N.push(0,1,0);R.push(lat,s0,T.line[i],T.vmax[i]);S.push(T.kl[i],T.kr[i],wallTo(i,-1),wallTo(i,1))}}
  for(let q=0;q<4;q++)I.push(k0+q,k0+q+1,k0+q+5,k0+q+1,k0+q+6,k0+q+5)}
 const g=new THREE.BufferGeometry();for(const[nm,a,z]of[['position',P,3],['normal',N,3],['aR',R,4],['aS',S,4]])g.setAttribute(nm,new THREE.Float32BufferAttribute(a,z));g.setIndex(I);const q=new THREE.Mesh(g,m);q.receiveShadow=true;world.add(q);ROADS.push(q)}}
let ROADS=[],GROUNDS=[];

/* ---------- Walls and fences ---------- */
const ADS=[['HOLESHOT','#ff5a1f','#ffffff'],['TORQ OIL','#c5281c','#ffffff'],['RIDGELINE','#14233b','#ffffff'],['KNOBBY','#f3c21b','#16171a'],['APEX GOGGLES','#101114','#7fd0ff'],['DOWNTOWN GP','#f2efe8','#1a1b1e'],['BAYSIDE FM','#0f7f86','#ffffff'],['NORTH PIER','#e9e6de','#b3261c']];
let adT=null;const adTex=()=>adT??=(()=>{const t=canvasTex(1024,1024,(g,w,h)=>{const W2=w/2,k=h/8,R=rng(5);for(let i=0;i<16;i++){const x=(i%2)*W2,y=floor(i/2)*k;g.save();g.beginPath();g.rect(x,y,W2,k);g.clip();if(i<8){const[s,b,f]=ADS[i];g.fillStyle=b;g.fillRect(x,y,W2,k);g.fillStyle=f;g.textAlign='center';g.textBaseline='middle';g.font=`italic 800 ${k*.72}px ${FONT}`;g.fillText(s,x+W2/2,y+k*.55,W2*.9)}
   else if(i<11){g.fillStyle=['#a9a69e','#b7b3a8','#9c9b97'][i-8];g.fillRect(x,y,W2,k);for(let j=0;j<240;j++){g.fillStyle=`rgba(${R()<.5?'40,38,34':'225,222,214'},${R()*.09})`;const s=4+R()*50;g.fillRect(x+R()*W2,y+R()*k,s,2+R()*14)}}
   else if(i<13){for(let j=-2;j<10;j++){g.fillStyle=j%2?'#e6e2d9':i==11?'#c22a1c':'#1c3f7e';g.beginPath();g.moveTo(x+j*64,y+k);g.lineTo(x+j*64+64,y+k);g.lineTo(x+j*64+64+50,y);g.lineTo(x+j*64+50,y);g.fill()}}
   else if(i==13){g.fillStyle='#ff5a1f';g.fillRect(x,y,W2,k);g.fillStyle='#17130f';for(let j=0;j<8;j++){g.beginPath();g.moveTo(x+j*64+10,y+10);g.lineTo(x+j*64+34,y+k/2);g.lineTo(x+j*64+10,y+k-10);g.lineTo(x+j*64+30,y+k-10);g.lineTo(x+j*64+54,y+k/2);g.lineTo(x+j*64+30,y+10);g.fill()}}
   else{g.fillStyle=i==14?'#1b1d22':'#e9e6de';g.fillRect(x,y,W2,k)}
   g.fillStyle='rgba(20,18,16,.55)';g.fillRect(x,y,3,k);g.fillRect(x+W2-3,y,3,k);g.fillStyle='rgba(20,18,16,.16)';g.fillRect(x,y+k*.86,W2,k*.14);for(let j=0;j<26;j++){g.fillStyle=`rgba(25,22,18,${R()*.13})`;g.fillRect(x+R()*W2,y,2+R()*5,k)}g.restore()}});t.keep=true;return t})();
/* a pane of the poster sheet as four corners */
const adUV=i=>{const u=(i%2)/2,v=1-floor(i/2)/8,e=.003;return[[u+e,v-.125+e],[u+.5-e,v-.125+e],[u+.5-e,v-e],[u+e,v-e]]};
let ADM=null,FEN=null;const adMat=()=>ADM??=lam(0xffffff,{map:adTex(),roughness:.7,envMapIntensity:.7});
/* wire mesh: single strands up close, an even haze further off */
function fenceMat(){if(FEN)return FEN;const m=new THREE.MeshStandardMaterial({color:0x8d9196,roughness:.6,metalness:.4,transparent:true,depthWrite:false,side:THREE.DoubleSide,envMapIntensity:.8});m.customProgramCacheKey=()=>'fence';m.defines={...m.defines,EASY:1};m.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vM;').replace('#include <begin_vertex>','#include <begin_vertex>\nvM=uv;');s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vM;').replace('#include <color_fragment>',`{vec2 q=vec2(vM.x+vM.y,vM.x-vM.y)*7.;vec2 f=fwidth(q);float p=max(f.x,f.y);vec2 a=abs(fract(q)-.5);float w=.45*f.x;float l=max(smoothstep(.035+w,.035-w*.3,.5-a.x),smoothstep(.035+w,.035-w*.3,.5-a.y));float cb=max(smoothstep(.02+fwidth(vM.y),.0,abs(vM.y-1.25)),smoothstep(.02+fwidth(vM.y),.0,abs(vM.y-2.3)));diffuseColor.a=max(mix(l*.95,.15,smoothstep(.18,.6,p)),cb*.7);if(diffuseColor.a<.02)discard;}`)};return FEN=m}
const FENCE_H=2.35,wallTo=(i,s)=>{const w=s>0?T.wr[i]:T.wl[i];return w+.8*smooth(1.6,3,w-T.w-1)};
function walls(R,zone){const A=new Heap(adMat()),F=new Heap(fenceMat(),{shadow:false,order:3,cell:70}),posts=[],PL=round(4/T.ds),n=floor(T.M/PL),wh=.95,tk=.42;
 for(const s of[-1,1]){let ad=8,run=0;for(let j=0;j<n;j++){const i0=j*PL,i1=j==n-1?0:(j+1)*PL,w0=wallTo(i0,s),w1=wallTo(i1,s),pt=(i,l,y)=>[T.cx[i]-T.dz[i]*l*s,y,T.cz[i]+T.dx[i]*l*s],sm=((i0-T.start+T.M)%T.M)*T.ds,z=zone(sm,s);
   if(run--<=0){const u=R();run=3+floor(R()*7);ad=z.ad!=null?z.ad:u<.62?floor(R()*8):8+floor(R()*3)}const k=z.chev?13:abs(T.kk[i0])>.014&&T.kk[i0]*s<0?(ad%2?11:12):ad,U=adUV(k),flip=s<0,q=(a,b,y0,y1,l0,l1,uu,nn)=>{const p=[pt(i0,a+l0,y0),pt(i1,b+l0,y0),pt(i1,b+l1,y1),pt(i0,a+l1,y1)],v=[uu[0],uu[1],uu[2],uu[3]];return[p,v,nn]};
   const nx=T.dz[i0]*s,nz=-T.dx[i0]*s;{const[p,v]=q(w0,w1,0,wh,0,.05,U);/* seen from the track the text must run left to right */A.quad(flip?p:[p[1],p[0],p[3],p[2]],[nx,.05,nz],v)}
   const G=adUV(k<8||k>10?14:k),P=q(w0,w1,wh,wh,.05,tk,G)[0];A.quad(flip?P:[P[1],P[0],P[3],P[2]],[0,1,0],G);const B=q(w0,w1,0,wh,tk,tk,adUV(9))[0];A.quad(flip?[B[1],B[0],B[3],B[2]]:B,[-nx,0,-nz],adUV(9));
   if(z.fence){const L=j*4,f=(y0,l0,y1,l1)=>F.quad([pt(i0,w0+l0,y0),pt(i1,w1+l0,y0),pt(i1,w1+l1,y1),pt(i0,w0+l1,y1)],[nx,0,nz],[[L,y0],[L+4,y0],[L+4,y1],[L,y1]]);f(wh,.24,wh+1.75,.24);f(wh+1.75,.24,wh+FENCE_H,-.18);const a=pt(i0,w0+.24,wh);posts.push({x:a[0],y:wh-.1,z:a[2],r:atan2(-T.dz[i0],T.dx[i0])+(s>0?0:PI)})}}}
 A.build();F.build();{const p=new Part();fin(0x4a4d52,.55,.5);p.cyl(V(0,0,0),V(0,1.85,0),.035,.035,0x4a4d52,7);p.cyl(V(0,1.85,0),V(0,FENCE_H+.1,-.42),.032,.028,0x4a4d52,7);inst(p.mesh(mat()).geometry,trimMat(),posts,{cell:110})}}
/* plain painted, cast or welded things: colour per corner, a little dirt */
let TRM=null;const trimMat=()=>TRM??=(()=>{const m=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.82,envMapIntensity:.7});m.customProgramCacheKey=()=>'trim';m.defines={...m.defines,EASY:1};m.onBeforeCompile=s=>{s.uniforms.tD={value:TD};s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>',`#include <begin_vertex>
 vW=position;
 #ifdef USE_INSTANCING
 vW=(instanceMatrix*vec4(position,1.)).xyz;
 #endif`);s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vW;uniform sampler2D tD;').replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb*=.86+.3*texture2D(tD,(vW.xz+vW.y*vec2(.7,1.1))*.11).r;')};return m})();

/* ---------- The plan: which ground is taken, how tall it is there, and what the ground is made of ---------- */
/* the sea wall runs close beside the boulevard, then straight past the park */
const SHORE=[[-700,-232],[-372,-232],[-330,-240],[-286,-250],[-206,-267],[-150,-279],[-128,-282],[-60,-282],[20,-276],[60,-272],[100,-272],[140,-284],[700,-284]],shoreZ=x=>{for(let i=1;i<SHORE.length;i++)if(x<=SHORE[i][0]){const a=SHORE[i-1],b=SHORE[i];return lerp(a[1],b[1],(x-a[0])/(b[0]-a[0]))}return-284};
const PX=-640,PZ=-330,PW=1280,PH=800,OW=640,OH=400;let occ=null,tall=null;
const oi=(x,z)=>{const i=floor((x-PX)/2),j=floor((z-PZ)/2);return i<0||j<0||i>=OW||j>=OH?-1:j*OW+i};
const over=(x,z,w,d,r,f)=>{const c=cos(r),s=-sin(r),a=max(1,Math.ceil(w/1.8)),b=max(1,Math.ceil(d/1.8));for(let i=0;i<=a;i++)for(let j=0;j<=b;j++){const u=(i/a-.5)*w,v=(j/b-.5)*d;if(f(x+u*c-v*s,z+u*s+v*c)===false)return false}return true};
const fits=(x,z,w,d,r)=>over(x,z,w,d,r,(a,b)=>{const k=oi(a,b);return k>=0&&!occ[k]});
const claim=(x,z,w,d,r,h=0,v=3)=>over(x,z,w,d,r,(a,b)=>{const k=oi(a,b);if(k>=0){occ[k]=v;tall[k]=max(tall[k],h)}});

/* ---------- Buildings ---------- */
const fr1=v=>v-floor(v),mixc=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
/* the same wall colours the shader picks, for the stonework added on top */
function wallCol(t,s){const a=fr1(s*7.13),b=fr1(s*3.71),k=(c,f)=>c.map(v=>v*f);return t==0?mixc([.16,.18,.2],[.42,.44,.46],a>=.5?b:0):t==1?k(mixc([.6,.53,.42],[.68,.65,.58],a),lerp(.82,1.06,b)):t==2?b>=.78?[.62,.5,.38]:mixc([.38,.15,.1],[.5,.26,.17],a):t==3?mixc([.46,.45,.43],[.62,.6,.56],a):t==4?mixc([.82,.79,.72],[.86,.72,.56],a>=.55?b:0):a<.2?[.78,.58,.42]:a<.4?[.74,.67,.46]:a<.6?[.56,.62,.6]:a<.8?[.75,.5,.42]:[.78,.74,.66]}
const floorOf=(st,sd)=>FSTYLE[st][0]*(.96+.1*fr1(sd*5.3)),AWN=[0xa8261b,0x1f5f3a,0x14233b,0xd9cdb4,0xc8702a,0x7c2f3c];
/* front(u,y,o): a point on the street side, u metres along, y up, o out from the wall */
function edifice(B,FH,TH,R){const{x,z,w,d,r,h,st,sd,side}=B,A=H=>L=>[st,sd,L,H],wc=wallCol(st,sd),lt=wc.map(v=>min(1,v*1.16+.02)),fh=floorOf(st,sd),g0=st?4.7:5.2,c=cos(r),s=-sin(r),sg=side>0?-1:1,front=(u,y,o)=>[x+u*c-sg*(d/2+o)*s,y,z+u*s+sg*(d/2+o)*c],fn=[-sg*s,0,sg*c],hf=q=>g0+max(1,round((q-g0-1.15)/fh))*fh+1.15;
 // a box standing on the street side: u along, y from, o0..o1 out
 const F=(u,y,o0,L,H,o1,col,f='flrtu')=>{const p=front(u,0,(o0+o1)/2);slab(TH,p[0],y,p[2],L,H,abs(o1-o0),r,col,sg>0?f:f.replace('f','b'))};
 if(h>44&&st!=4){let q=hf(9+R()*9),W=w,D=d;slab(FH,x,0,z,W,q,D,r,0,'fblrt',A(q));const k=.62+R()*.22;W*=k;D*=min(.95,k+.12);let y=q,n=h>95?3:h>66?2:1;for(let i=0;i<n;i++){const y1=i==n-1?hf(h):hf(y+(h-y)*(.52+R()*.2));slab(FH,x,y,z,W,y1-y,D,r,0,'fblrt',A(y1));y=y1;W*=.78+R()*.1;D*=.78+R()*.1}
  slab(TH,x,y,z,W*.6,3.4,D*.6,r,[.2,.2,.21],'fblrt');if(h>80){const H=h*.16+6;for(const[a,b]of[[.5,.45],[.22,.55]]){slab(TH,x,y+(a<.4?H*.45:3),z,a*2,H*b+1,a*2,r,[.3,.31,.33],'fblrt')}B.tip=y+H+3}B.top=y;return}
 const m=st==1||st==5&&fr1(sd*13)<.5,H=hf(m?h-3.6:h);slab(FH,x,0,z,w,H,d,r,0,'fblrt',A(H));B.top=H;
 // stone courses: one over the shops, one under the roof
 if(st==1||st==2||st==5){slab(TH,x,g0-.34,z,w+.36,.32,d+.36,r,lt,'fblrtu');slab(TH,x,H-.56,z,w+1,.52,d+1,r,lt,'fblrtu');slab(TH,x,H-.9,z,w+.5,.38,d+.5,r,wc,'fblru');for(let u=-w/2+.5;u<w/2-.3;u+=1.05)F(u,H-.86,.1,.24,.34,.44,lt,'flru')}
 else if(st==3){slab(TH,x,H-.34,z,w+.3,.3,d+.3,r,lt,'fblrtu')}
 // corner stones
 if(st==1||st==5)for(const u of[-1,1])F(u*(w/2-.32),g0,0,.64,H-g0-.9,.09,lt,'flr');
 if(m){// steep slate roof with dormer windows
  const sc=fr1(sd*17)<.6?[.075,.08,.095]:[.3,.13,.08],P=(o,y,i)=>{const a=w/2-i,b=d/2-i;return[[-a,b],[a,b],[a,-b],[-a,-b]].map(([u,v])=>[x+u*c-v*s,y,z+u*s+v*c])},a=P(0,H,.1),b=P(0,H+3.3,1.35);for(let i=0;i<4;i++){const j=(i+1)%4,n=[[0,1],[1,0],[0,-1],[-1,0]][i];TH.quad([a[i],a[j],b[j],b[i]],[(n[0]*c-n[1]*s)*.93,.36,(n[0]*s+n[1]*c)*.93],0,0,sc)}TH.quad(b,[0,1,0],0,0,[.14,.14,.15]);
  const nd=max(1,round(w/4.4));for(let i=0;i<nd;i++){const u=((i+.5)/nd-.5)*w;F(u,H+.25,-1.5,1.35,2,-.12,lt,'flrt');const q=[[-.45,.5],[.45,.5],[.45,1.75],[-.45,1.75]].map(([a,y])=>front(u+a*sg,H+y,-.1));TH.quad(q,fn,0,0,[.05,.07,.09])}
  for(let i=0;i<2;i++)slab(TH,x+(i?1:-1)*w*.3*c,H+2.6,z+(i?1:-1)*w*.3*s,1.1,2.6,.8,r,[.33,.19,.14],'fblrt')}
 else for(let i=0,n=2+floor(R()*3);i<n;i++){const u=(R()-.5)*w*.7,v=(R()-.5)*d*.6;slab(TH,x+u*c-v*s,H,z+u*s+v*c,1.4+R()*2.6,1+R()*1.4,1.3+R()*2,r,(q=>[.45*q,.46*q,.47*q])(.6+R()*.5),'fblrt')}
 // hotels: a white balcony to every floor
 if(st==4){const nf=floor((H-1.15-g0)/fh+.02),bay=w/max(1,floor(w/FSTYLE[4][1]+.5)),solid=fr1(sd*21)<.5;for(let f=0;f<nf;f++){const y=g0+f*fh;F(0,y-.16,0,w-.5,.2,1.45,lt);if(solid)F(0,y+.04,1.33,w-.5,.92,1.45,[.86,.84,.79],'fblrt');else{F(0,y+.98,1.36,w-.5,.06,1.44,[.5,.52,.54],'fblrtu');const q=[[-1,.04],[1,.04],[1,.98],[-1,.98]].map(([a,e])=>front(a*(w/2-.25)*sg,y+e,1.4));GLH.quad(q,fn,0,0,[.35,.5,.55])}for(let u=-w/2+bay;u<w/2-.5;u+=bay*2)F(u,y,0,.14,fh-.2,1.38,lt,'flr')}}
 // canvas awnings over some of the shops, and signs that stick out into the street
 if(st!=0&&fr1(sd*6.1)<.86&&side){const nb=max(1,floor(w/5.2+.5)),bw=w/nb;for(let i=0;i<nb;i++){const u=((i+.5)/nb-.5)*w;if(R()<.4){const co=rgb(AWN[floor(R()*6)]),wt=rgb(0xe9e4d8),stripe=R()<.5,W=bw-.9,n=stripe?round(W/.5):1;for(let k=0;k<n;k++){const a=u-W/2+k*W/n,b=a+W/n,cc=k%2?wt:co,e=sg>0?[a,b]:[b,a];TH.quad([front(e[0]*1,2.75,1.35),front(e[1],2.75,1.35),front(e[1],3.3,.03),front(e[0],3.3,.03)],[fn[0]*.38,.92,fn[2]*.38],0,0,cc);TH.quad([front(e[0],2.5,1.36),front(e[1],2.5,1.36),front(e[1],2.76,1.36),front(e[0],2.76,1.36)],fn,0,0,cc)}}
   else if(R()<.34&&BLADES.length<(LITE?26:60)){const p=front(u+bw*.42,0,.62);BLADES.push({x:p[0],y:5+R()*2.6,z:p[2],r,k:floor(R()*16),h:2.6+R()*1.6})}}}}
let BLADES=[],GLH=null;

/* what stands where along the lap. side 1 is the rider's right */
const ZONES=[/* from, to, side, kind */
[-105,190,1,'stand'],[190,440,1,'shops'],[440,600,1,'run'],[600,690,1,'old'],[690,770,1,'old'],[770,1105,1,'park'],[1105,1530,1,'bay'],[1530,1665,1,'west'],[1665,1755,1,'shops'],[1755,2010,1,'plaza'],[2010,2110,1,'shops'],[2110,2210,1,'west'],[2210,2300,1,'old'],[2300,2380,1,'shops'],
[-105,165,-1,'pit'],[165,470,-1,'mid'],[470,640,-1,'shops'],[640,770,-1,'shops'],[770,915,-1,'tower'],[915,1085,-1,'garden'],[1085,1210,-1,'hotel'],[1210,1285,-1,'arch'],[1285,1525,-1,'hotel'],[1525,1660,-1,'shops'],[1660,1830,-1,'old'],[1830,1965,-1,'shops'],[1965,2110,-1,'tower'],[2110,2290,-1,'shops'],[2290,2380,-1,'mid']];
const zoneAt=(s,side)=>{for(const[a,b,k,n]of ZONES)if(k==side&&(s>=a&&s<b||s-T.L>=a&&s-T.L<b))return n;return''};
const KINDS={shops:[[1,1,5,2],[15,27],4.4],old:[[2,5,5,1],[12,19],4],mid:[[3,1,0,5],[18,34],4.6],tower:[[0,0,3,0],[34,74],5.2],hotel:[[4,4,1,4],[24,44],6],west:[[1,3,4,5],[18,38],4.6],garden:[[0,1,3],[26,52],24],stand:[[1,3,0,1],[24,44],25],run:[[0,3,1],[26,52],8],park:null,bay:null,plaza:null,pit:[[3,0,1],[26,46],33],arch:null};
const dens=(x,z)=>max(Math.exp(-(((x-455)/120)**2)-((z-170)/150)**2),.92*Math.exp(-(((x-40)/170)**2)-((z-30)/105)**2),.8*Math.exp(-(((x+480)/110)**2)-((z+120)/130)**2));

function cityPlan(d,R,at,S){occ=new Uint8Array(OW*OH);tall=new Float32Array(OW*OH);const L=[],streets=[];
 for(let i=0;i<T.M;i+=4)for(let l=-T.wl[i]-2.4;l<=T.wr[i]+2.4;l+=1.5){const[x,z]=at(i,l),k=oi(x,z);if(k>=0)occ[k]=1}
 for(let j=0;j<OH;j++)for(let i=0;i<OW;i++){const x=PX+i*2+1,z=PZ+j*2+1,k=j*OW+i;if(z<shoreZ(x)+1)occ[k]=2}
 const wallAt=(s,side)=>{const i=((S(s)%T.M)+T.M)%T.M;return side>0?T.wr[i]:T.wl[i]};
 // the open places first: park, plaza, stands, pits and promenade keep their ground clear
 const keep=(s0,s1,side,dep,v=5)=>{for(let s=s0;s<s1;s+=1.5)for(let o=0;o<dep;o+=1.5){const[x,z]=at(S(s),side*(wallAt(s,side)+1+o)),k=oi(x,z);if(k>=0&&!occ[k])occ[k]=v}};
 keep(-105,190,1,21);keep(-105,165,-1,30);keep(770,1105,1,150,6);keep(1105,1560,1,70,6);keep(1755,2010,1,46,7);keep(915,1085,-1,20,6);keep(440,560,1,14);keep(1205,1290,-1,24);
 for(const side of[1,-1])for(let s=-90,since=0;s<T.L-95;){const kn=zoneAt(s,side),K=KINDS[kn];if(!K){s+=4;continue}const[sts,[h0,h1],set]=K;
  if(since>3+R()*3&&set<9){const i=S(s+6),lt=side*(wallAt(s+6,side)+1.4+45),[x,z,r]=at(i,lt);if(fits(x,z,9,84,r)){claim(x,z,9,88,r,0,4);streets.push({x:at(i,side*(wallAt(s+6,side)+46))[0],z:at(i,side*(wallAt(s+6,side)+46))[1],r,w:11,l:94});since=0;s+=12;continue}}
  let ok=false;for(let q=0;q<4&&!ok;q++){const w=(kn=='old'?11:15)+R()*(kn=='old'?8:14)*(1-q*.2),dp=(kn=='tower'?22:14)+R()*8-q*2,i=S(s+w/2),wa=max(wallAt(s,side),wallAt(s+w/2,side),wallAt(s+w,side)),lat=side*(wa+set+dp/2),[x,z,r]=at(i,lat),k=T.kk[((i%T.M)+T.M)%T.M];if(!fits(x,z,w-1.2,dp,r))continue;const h=h0+R()**1.3*(h1-h0),st=sts[floor(R()*sts.length)];claim(x,z,w,dp,r,h);L.push({x,z,w:w-.05,d:dp,r,h,st,sd:R(),side,s:s+w/2});s+=max(4,w/max(.35,1-lat*k));since++;ok=true}if(!ok)s+=4}
 // everything behind: blocks on a grid
 const gx=74,gz=56;for(let a=floor(PX/gx);a<=620/gx;a++)for(let b=-5;b<=8;b++){const bx=a*gx+20,bz=b*gz+6;for(const[u,v]of[[-.25,-.25],[.25,-.25],[-.25,.25],[.25,.25]]){const x=bx+u*(gx-13),z=bz+v*(gz-13);if(abs(x)>628||z>462||z<shoreZ(x)+14)continue;const q=dens(x,z)*(.55+.75*R()),tw=q>.34;for(let t=0;t<3;t++){const w=((gx-13)/2-1.5)*(1-t*.22),dp=((gz-13)/2-1.5)*(1-t*.22);if(!fits(x,z,w,dp,0))continue;const h=tw?32+130*q*q*(.7+.6*R()):13+R()*17,st=tw?[0,0,0,3,1][floor(R()*5)]:[1,2,3,5,3][floor(R()*5)];claim(x,z,w,dp,0,h);L.push({x,z,w,d:dp,r:0,h,st,sd:R(),side:0});break}}}
 return{L,streets,gx,gz,wallAt}}

/* ---------- The ground between the buildings, drawn as a map and dressed up close by the shader ---------- */
function cityGround(d,plan,at,S){const W=LITE?1024:2048,H=round(W*PH/PW),k=W/PW,t=canvasTex(W,H,g=>{const X=x=>(x-PX)*k,Z=z=>(z-PZ)*k;g.fillStyle='#8f8b83';g.fillRect(0,0,W,H);const box=(x,z,w,l,r,c)=>{g.save();g.translate(X(x),Z(z));g.rotate(-r);g.fillStyle=c;g.fillRect(-w*k/2,-l*k/2,w*k,l*k);g.restore()};
  // streets of the grid, with a dashed centre line
  for(let a=-9;a<9;a++){const x=a*plan.gx+20-plan.gx/2;box(x,70,11,860,0,'#46474a');g.strokeStyle='#a89a5a';g.lineWidth=.3*k;g.setLineDash([3*k,5*k]);g.beginPath();g.moveTo(X(x),0);g.lineTo(X(x),H);g.stroke()}for(let b=-5;b<9;b++){const z=b*plan.gz+6-plan.gz/2;box(0,z,1300,11,0,'#46474a');g.beginPath();g.moveTo(0,Z(z));g.lineTo(W,Z(z));g.stroke()}g.setLineDash([]);
  for(const q of plan.streets){box(q.x,q.z,q.w,q.l,q.r,'#454649')}
  // pavement along the lap, then park, plaza and promenade
  const band=(s0,s1,side,a,b,c)=>{g.fillStyle=c;g.beginPath();for(let s=s0;s<=s1;s+=3){const p=at(S(s),side*(plan.wallAt(s,side)+a));g.lineTo(X(p[0]),Z(p[1]))}for(let s=s1;s>=s0;s-=3){const p=at(S(s),side*(plan.wallAt(s,side)+b));g.lineTo(X(p[0]),Z(p[1]))}g.fill()};
  for(const side of[1,-1])for(let s=0;s<T.L;s+=6)if(!['park','garden','bay'].includes(zoneAt(s,side)))band(s,s+6.5,side,-1,4.4,'#a19c92');
  g.fillStyle='#4f7a34';g.beginPath();for(let s=770;s<=1105;s+=3){const p=at(S(s),plan.wallAt(s,1)+3.4);g.lineTo(X(p[0]),Z(p[1]))}g.lineTo(X(120),Z(-276));g.lineTo(X(326),Z(-276));g.lineTo(X(326),Z(40));g.fill();band(915,1085,-1,3,20,'#4f7a34');
  g.strokeStyle='#c4b596';g.lineWidth=3.4*k;g.lineCap='round';for(const p of[[[330,20],[270,-30],[250,-110],[282,-180],[240,-250],[150,-268]],[[250,-110],[200,-120],[165,-150]],[[270,-30],[215,-70],[180,-110]],[[282,-180],[330,-200]]]){g.beginPath();p.forEach((q,i)=>i?g.lineTo(X(q[0]),Z(q[1])):g.moveTo(X(q[0]),Z(q[1])));g.stroke()}
  g.fillStyle='#c4b596';g.beginPath();g.arc(X(272),Z(-140),24*k,0,TAU);g.fill();
  band(1105,1560,1,0,90,'#a7a298');for(let s=1105;s<1560;s+=5)band(s,s+.9,1,0,90,'#928c80');band(1105,1560,1,2.2,2.7,'#7f7a70');
  // the plaza: rings of paving round the monument
  for(const[r,c]of[[36,'#8d8579'],[33,'#aaa396'],[25,'#7f776b'],[24,'#b4ac9e'],[14,'#6f675c'],[13,'#aaa396']]){g.fillStyle=c;g.beginPath();g.arc(X(PZX),Z(PZZ),r*k,0,TAU);g.fill()}g.strokeStyle='#8f8677';g.lineWidth=.6*k;for(let i=0;i<16;i++){const a=i/16*TAU;g.beginPath();g.moveTo(X(PZX+cos(a)*14),Z(PZZ+sin(a)*14));g.lineTo(X(PZX+cos(a)*33),Z(PZZ+sin(a)*33));g.stroke()}});t.minFilter=THREE.LinearMipmapLinearFilter;
 const m=lam(0xffffff,{map:t,roughness:.92,envMapIntensity:.7});m.customProgramCacheKey=()=>'cground';m.onBeforeCompile=s=>{Object.assign(s.uniforms,{tD:{value:TD},tG:{value:TG},wet:CU.wet,AO:CU.AO,aob:CU.aob});s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>','#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vW;uniform sampler2D tD,tG,AO;uniform vec4 aob;uniform float wet;').replace('#include <color_fragment>',`{vec2 q=vW.xz;vec3 c=diffuseColor.rgb;float ds=length(vW-cameraPosition),n=texture2D(tD,q*.05).r,n2=texture2D(tG,q*.6).r,gr=step(c.r*1.15,c.g),nr=1.-smoothstep(20.,70.,ds);c*=.78+.4*n;if(gr>.5)c*=.55+.9*mix(.5,texture2D(tG,q*1.3).r,nr);else if(c.r>.12){vec2 j=abs(fract(q/1.2)-.5);float w=fwidth(q.x)+fwidth(q.y);c*=1.-.3*smoothstep(.485-w,.5,max(j.x,j.y))*nr;c*=.9+.2*n2;}else c*=.8+.4*n2;if(wet>0.)c*=.55;diffuseColor.rgb=c;}`)
  .replace('#include <roughnessmap_fragment>','float roughnessFactor=wet>0.&&diffuseColor.g<diffuseColor.r*1.12?.32:.93;').replace('#include <lights_fragment_end>',`#include <lights_fragment_end>\n{vec2 k=(vW.xz-aob.xy)*aob.zw;float o=max(abs(k.x-.5),abs(k.y-.5))<.5?texture2D(AO,k).a:.8;reflectedLight.indirectDiffuse*=o*vec3(1.1,1.,.86);reflectedLight.indirectSpecular*=o;}`)};
 const P=[],U=[],N=[],I=[],xs=[PX,...SHORE.map(p=>p[0]).filter(x=>x>PX&&x<PX+PW),PX+PW];xs.forEach((x,i)=>{for(const z of[shoreZ(x),PZ+PH]){P.push(x,-.04,z);N.push(0,1,0);U.push((x-PX)/PW,1-(z-PZ)/PH)}if(i){const k=i*2;I.push(k-2,k-1,k,k,k-1,k+1)}});const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex(I);const q=new THREE.Mesh(g,m);GROUNDS.push(q);q.receiveShadow=true;world.add(q);return q}
const PZX=-196,PZZ=-41;
/* how much sky each spot of ground sees between the buildings */
function skyMap(){const n=OW>>1,m=OH>>1,a=new Float32Array(n*m);for(let j=0;j<m;j++)for(let i=0;i<n;i++)a[j*n+i]=min(1,max(tall[j*2*OW+i*2],tall[(j*2+1)*OW+i*2+1])/22);const bl=(s,r)=>{const o=new Float32Array(n*m);for(const h of[1,0]){const src=h?s:o.slice();for(let j=0;j<m;j++)for(let i=0;i<n;i++){let v=0;for(let q=-r;q<=r;q++){const I=h?clamp(i+q,0,n-1):i,J=h?j:clamp(j+q,0,m-1);v+=src[J*n+I]}o[j*n+i]=v/(2*r+1)}}return o},s=bl(bl(a,3),3),w=bl(bl(a,9),7),u=new Uint8Array(n*m*4);for(let k=0;k<n*m;k++){u[k*4+3]=255*clamp(1.02-.3*w[k]-.42*s[k],.4,1);u[k*4]=u[k*4+1]=u[k*4+2]=0}
 const t=new THREE.DataTexture(u,n,m,THREE.RGBAFormat);t.minFilter=t.magFilter=THREE.LinearFilter;t.needsUpdate=true;CU.AO.value?.dispose();CU.AO.value=t;CU.aob.value.set(PX,PZ,1/PW,1/PH)}

/* what glass and paint reflect: rows of buildings all round, sunlit on one side */
function cityEnv(e,d){const L=V(...d.sunv).normalize(),t=d.top||[.4,.5,.7],R=rng(3);for(let i=0;i<34;i++){const a=(i+.5)/34*TAU,h=2+R()*R()*9,w=2.2,m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({side:THREE.DoubleSide})),nx=-cos(a),nz=-sin(a),f=max(0,nx*L.x+nz*L.z),c=.55+R()*.5;if(d.dark){const k=.012+.02*R();m.material.color.setRGB(k*1.2,k*1.1,k)}else m.material.color.setRGB((t[0]*.5+f*d.si*.22)*c,(t[1]*.5+f*d.si*.2)*c,(t[2]*.5+f*d.si*.17)*c);m.position.set(cos(a)*11,h/2-1,sin(a)*11);m.lookAt(0,h/2-1,0);e.add(m);
  if(d.dark)for(let k=0;k<5;k++){const q=new THREE.Mesh(new THREE.PlaneGeometry(.35+R()*.5,.25+R()*.3),new THREE.MeshBasicMaterial({side:THREE.DoubleSide,color:new THREE.Color(...[[3.2,2,1],[2.6,2.5,2.2],[1,2,3],[3,.6,1.2]][floor(R()*4)])}));q.position.set(cos(a+(R()-.5)*.15)*10.6,-.6+R()*h*.8,sin(a+(R()-.5)*.15)*10.6);q.lookAt(0,q.position.y,0);e.add(q)}}
 // street lamps passing overhead
 if(d.dark)for(let i=0;i<8;i++){const q=new THREE.Mesh(new THREE.PlaneGeometry(.9,.5),new THREE.MeshBasicMaterial({side:THREE.DoubleSide,color:new THREE.Color(9,7.6,5.6)}));q.position.set((i-3.5)*2.6,4.6,i%2?2.3:-2.3);q.lookAt(0,0,0);e.add(q)}}

/* ---------- Things along the lap. Each takes the lap position s, metres off centre and a height ---------- */
const CX={};
/* a covered grandstand: real steps, a crowd on every row, roof, trusses and a sponsor's name along the edge */
function grandstand(s0,len,side,rows,o={}){const{at,S,TH,AH,R,d}=CX,s=s0+len/2,i=((S(s)%T.M)+T.M)%T.M,dx=T.dx[i],dz=T.dz[i],v0=wallTo(i,side)+(o.gap??3),P=(u,y,v)=>[T.cx[i]+u*dx-side*v*dz,y,T.cz[i]+u*dz+side*v*dx],hu=len/2,sg=side,n=[side*dz,0,-side*dx],up=[0,1,0],st=.46,tr=.84,y0=1.9,yT=y0+rows*st,vT=v0+rows*tr,co=rgb(o.c||0x1d3f72),cn=[.36,.36,.35];
 // u runs to the viewer's right when seen from the track
 const Q=(a,b,c,e,nn,col,H=TH,uv)=>H.quad(side>0?[b,a,e,c]:[a,b,c,e],nn,uv,0,col);
 Q(P(-hu,0,v0),P(hu,0,v0),P(hu,y0,v0),P(-hu,y0,v0),n,[.5,.49,.47]);
 {const k=max(1,round(len/11));for(let j=0;j<k;j++){const a=-hu+len*j/k,b=-hu+len*(j+1)/k,U=adUV(o.ad??j%8),p=[P(a,.95,v0-.03),P(b,.95,v0-.03),P(b,y0-.05,v0-.03),P(a,y0-.05,v0-.03)];AH.quad(side>0?[p[1],p[0],p[3],p[2]]:p,n,U)}}
 for(let j=0;j<rows;j++){const v=v0+j*tr,y=y0+j*st;Q(P(-hu,y,v),P(hu,y,v),P(hu,y,v+tr),P(-hu,y,v+tr),up,j%2?cn:cn.map(q=>q*.9));Q(P(-hu,y,v+tr),P(hu,y,v+tr),P(hu,y+st,v+tr),P(-hu,y+st,v+tr),n,co.map(q=>q*.7))}
 // side walls and the back
 for(const e of[-1,1]){const w=[P(e*hu,0,v0),P(e*hu,0,vT+.6),P(e*hu,yT+3.4,vT+.6),P(e*hu,yT-.2,vT-.4)];TH.quad(e*side>0?w:[...w].reverse(),[dx*e,0,dz*e],0,0,[.44,.44,.43]);TH.quad(e*side>0?[w[0],w[3],P(e*hu,y0,v0)]:[P(e*hu,y0,v0),w[3],w[0]],[dx*e,0,dz*e],0,0,[.44,.44,.43])}
 {const b=[P(-hu,0,vT+.6),P(hu,0,vT+.6),P(hu,yT+4.6,vT+.6),P(-hu,yT+4.6,vT+.6)];TH.quad(side>0?b:[b[1],b[0],b[3],b[2]],[-n[0],0,-n[2]],0,0,co.map(q=>q*.8+.06));TH.quad(side>0?[b[1],b[0],b[3],b[2]]:b,n,0,0,[.3,.3,.31])}
 // roof: a thin wing on raking struts
 {const f=v0-1.2,ry=yT+5.4,by=yT+4.5,a=[P(-hu-.6,ry,f),P(hu+.6,ry,f),P(hu+.6,by,vT+1.2),P(-hu-.6,by,vT+1.2)],lo=a.map(q=>[q[0],q[1]-.35,q[2]]);Q(...a,[0,1,0],[.8,.8,.78]);{const l=side>0?lo:[lo[1],lo[0],lo[3],lo[2]];TH.quad(l,[0,-1,0],0,0,[.62,.62,.6])}for(const e of[0,1]){const j=e?[1,2]:[3,0];TH.quad([lo[j[0]],lo[j[1]],a[j[1]],a[j[0]]].slice()[side>0?'reverse':'slice'](),[dx*(e?1:-1),0,dz*(e?1:-1)],0,0,[.7,.7,.68])}
  const k=max(1,round(len/10));for(let j=0;j<k;j++){const u0=-hu-.6+(len+1.2)*j/k,u1=-hu-.6+(len+1.2)*(j+1)/k,p=[P(u0,ry-.95,f-.02),P(u1,ry-.95,f-.02),P(u1,ry+.12,f-.02),P(u0,ry+.12,f-.02)];AH.quad(side>0?[p[1],p[0],p[3],p[2]]:p,n,adUV(o.ad??(j%2?0:5)))}
  const m=round(len/6);const pt=new Part();for(let j=0;j<=m;j++){const u=-hu+len*j/m,A=V(...P(u,yT-.2,vT-.5)),B=V(...P(u,by-.3,vT+.4)),C=V(...P(u,ry-.4,f+1.4)),D=V(...P(u,yT+.8,vT-.4));pt.cyl(A,B,.11,.11,0xc9ccd0,7);pt.cyl(D,C,.08,.06,0xc9ccd0,6)}fin(0xc9ccd0,.5,.3);CX.parts.push(pt)}
 // the people
 {const LN=CRW.n*.545,C=CX.crowd;for(let j=0;j<rows;j++){const y=y0+j*st+.34,v=v0+j*tr+.42,h=R(),off=R()*9,b=C.p.length/3,l=(o.l||1)*lerp(1,.72,j/rows);for(const[u,k]of[[-hu,0],[hu,0],[hu,1],[-hu,1]]){const q=P(u*.985,y-.32+k*1.7,v);C.p.push(...q);C.u.push((u+hu)/LN*side+off,k);C.q.push(h,l,(u+hu)/len*max(1,round(len/16))+.5*0,(s+u)/90)}C.i.push(b,b+1,b+2,b,b+2,b+3)}}}
/* the crowd strips of every stand in one go, in daylight or under the lamps */
function crowdBuild(d){const C=CX.crowd;if(!C.p.length)return;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(C.p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(C.u,2));g.setAttribute('aR',new THREE.Float32BufferAttribute(C.q,4));g.setIndex(C.i);const m=standMat(),f=scene.fog.color,k=d.dark?.42:d.low?.95:1.15,v=n=>n.toFixed(4);
 m.fragmentShader=m.fragmentShader.replace('o=mix(o,vec3(.012,.014,.022),1.-exp(-vD*.0022));',`o*=${v(k)};o=mix(o,vec3(${v(f.r)},${v(f.g)},${v(f.b)}),1.-exp(-pow(vD/${v(d.fog[1])}*1.55,1.25)));`);if(!d.dark)m.fragmentShader=m.fragmentShader.replace('step(.9991,','step(.99985,').replace('step(.985,k2)','step(2.,k2)');const q=new THREE.Mesh(g,m);q.frustumCulled=false;world.add(q)}

/* pit lane, garages, and a glass terrace on top */
function pits(s0,s1){const{at,S,FH,TH,AH,R,d}=CX,len=s1-s0,s=(s0+s1)/2,i=((S(s)%T.M)+T.M)%T.M,dx=T.dx[i],dz=T.dz[i],P=(u,y,v)=>[T.cx[i]+u*dx+v*dz,y,T.cz[i]+u*dz-v*dx],r=atan2(-dz,dx),w=T.w+1,box=(H,u,y,v,L,h,D,c,f,a)=>{const p=P(u,0,v);slab(H,p[0],y,p[2],L,h,D,r,c,f,a)};
 // lane surface with its lines
 const n=[-dz,0,dx];TH.quad([P(-len/2-18,.012,w+.5),P(len/2+18,.012,w+.5),P(len/2+6,.012,w+13),P(-len/2-6,.012,w+13)].reverse(),[0,1,0],0,0,[.1,.1,.105]);for(const[v,c]of[[w+3.4,[.7,.7,.68]],[w+9.2,[.62,.24,.05]]])TH.quad([P(-len/2,.03,v),P(len/2,.03,v),P(len/2,.03,v+.16),P(-len/2,.03,v+.16)].reverse(),[0,1,0],0,0,c);
 const v0=w+13,D=13,nb=round(len/6.5),bw=len/nb,TC=[0xff5a1f,0x14233b,0xc5281c,0xe0b41c,0x1c1d22,0x2f8f3a,0xe4e4e0,0x5a2fa0];
 box(TH,0,4.05,v0+D/2-1,len+1.6,.5,D+3,[.78,.78,.76],'fblrtu');box(TH,0,0,v0+D-.2,len,4.1,.4,[.12,.12,.13],'fb');box(TH,0,.01,v0+D/2,len,.02,D,[.13,.13,.135],'t');
 for(let j=0;j<=nb;j++){box(TH,-len/2+j*bw,0,v0+D/2+.3,.42,4.05,D-.6,[.17,.17,.18],'fblr');box(TH,-len/2+j*bw,0,v0+.12,.5,4.05,.34,[.62,.62,.6],'fblr')}
 for(let j=0;j<nb;j++){const u=-len/2+(j+.5)*bw,c=rgb(TC[j%8]);box(TH,u,0,v0+D-.45,bw-.42,4.05,.1,c.map(q=>q*.3+.01),'f');box(TH,u,3.2,v0-.32,bw-.5,.8,.3,c,'fblru');const U=adUV(j%8),p=[P(u+bw/2-.4,3.28,v0-.5),P(u-bw/2+.4,3.28,v0-.5),P(u-bw/2+.4,3.94,v0-.5),P(u+bw/2-.4,3.94,v0-.5)];AH.quad([p[1],p[0],p[3],p[2]],n,U);
  // tool walls, tyre stacks, a bike on its stand and lights inside
  box(TH,u-bw*.36,0,v0+D*.55,.7,1.05,4.4,[.05,.05,.055],'fblrt');box(TH,u-bw*.36,1.05,v0+D*.55,.72,.06,4.4,c.map(q=>q*.45),'fblrt');for(let q=0;q<3;q++)CX.tyre.push({x:P(u+bw*.33,0,v0+D*.35+q*.72)[0],y:.33,z:P(u+bw*.33,0,v0+D*.35+q*.72)[2]});
  CX.strip.push([P(u-bw*.3,3.98,v0+2.4),P(u+bw*.3,3.98,v0+2.4),.22],[P(u-bw*.3,3.98,v0+7),P(u+bw*.3,3.98,v0+7),.22])}
 // upstairs: glass lounge, terrace rail, flat roof with a deep edge
 {const p=P(0,0,v0+D/2+1.2);slab(FH,p[0],4.5,p[2],len-3,5.4,D-3.4,r,0,'fblr',L=>[0,.37,L,40]);box(TH,0,9.9,v0+D/2-.4,len+3,.55,D+4.4,[.82,.82,.8],'fblrtu')}
 for(let j=0;j<=round(len/3.25);j++){const u=-len/2+j*len/round(len/3.25);box(TH,u,4.55,v0-1.35,.06,1.05,.06,[.6,.62,.64],'fblr')}box(TH,0,5.56,v0-1.35,len,.07,.1,[.75,.76,.78],'fblrtu');GLH.quad([P(-len/2,4.6,v0-1.33),P(len/2,4.6,v0-1.33),P(len/2,5.55,v0-1.33),P(-len/2,5.55,v0-1.33)],n,0,0,[.4,.52,.56]);
 // race control tower at the end
 {const p=P(len/2+7,0,v0+5);slab(FH,p[0],0,p[2],9,17.5,9,r,0,'fblrt',L=>[0,.12,L,17.5]);slab(TH,p[0],17.4,p[2],11,.5,11,r,[.8,.8,.78],'fblrtu');slab(TH,p[0],12.1,p[2],10.2,.45,10.2,r,[.8,.8,.78],'fblrtu');slab(TH,p[0],17.9,p[2],.3,7,.3,r,[.7,.7,.7],'fblr')}
 CX.pit={P,len,v0,w,r}}
/* five red lights over the grid */
function gantry(){const{at,S,TH,AH}=CX,i=S(14)%T.M,dx=T.dx[i],dz=T.dz[i],r=atan2(-dz,dx),P=(u,y,l)=>[T.cx[i]+u*dx-l*dz,y,T.cz[i]+u*dz+l*dx],hw=T.w+2.1,C=0x2b2e34,p=new Part();fin(C,.5,.4);
 for(const s of[-1,1])for(const[a,b]of[[-.45,-.45],[.45,-.45],[-.45,.45],[.45,.45]]){p.cyl(V(...P(a,0,s*hw+b)),V(...P(a,8.4,s*hw+b)),.07,.07,C,8);if(a>0&&b>0)for(let k=0;k<9;k++){const y=k*.92;p.cyl(V(...P(-.45,y,s*hw-.45)),V(...P(.45,y+.92,s*hw-.45)),.03,.03,C,5);p.cyl(V(...P(.45,y,s*hw+.45)),V(...P(-.45,y+.92,s*hw+.45)),.03,.03,C,5);p.cyl(V(...P(-.45,y,s*hw-.45)),V(...P(-.45,y+.92,s*hw+.45)),.03,.03,C,5);p.cyl(V(...P(.45,y,s*hw-.45)),V(...P(.45,y+.92,s*hw+.45)),.03,.03,C,5)}}
 for(const y of[6.6,8.3])for(const a of[-.45,.45])p.cyl(V(...P(a,y,-hw)),V(...P(a,y,hw)),.07,.07,C,8);for(let k=0;k<12;k++){const l=lerp(-hw,hw,k/12),m=lerp(-hw,hw,(k+1)/12);for(const a of[-.45,.45])p.cyl(V(...P(a,k%2?6.6:8.3,l)),V(...P(a,k%2?8.3:6.6,m)),.035,.035,C,5)}
 CX.parts.push(p);
 for(const f of[-1,1]){const q=[P(f*.55,6.75,-f*hw+f*.4),P(f*.55,6.75,f*hw-f*.4),P(f*.55,8.2,f*hw-f*.4),P(f*.55,8.2,-f*hw+f*.4)],t=banner('HOLESHOT   DOWNTOWN','#ff5a1f','#ffffff',1536,150);if(f<0)CX.sign=t;const g=new THREE.BufferGeometry(),a=f<0?q:q;g.setAttribute('position',new THREE.Float32BufferAttribute([...a[1],...a[0],...a[3],...a[2]],3));g.setAttribute('normal',new THREE.Float32BufferAttribute([0,1,2,3].flatMap(()=>[f*dx,0,f*dz]),3));g.setAttribute('uv',new THREE.Float32BufferAttribute([0,0,1,0,1,1,0,1],2));g.setIndex([0,1,2,0,2,3]);const m=new THREE.Mesh(g,lam(0xffffff,{map:t,roughness:.6,side:THREE.DoubleSide}));m.castShadow=true;world.add(m)}
 // the lamps themselves, on the side the riders see
 const L=[],hs=new Part();for(let k=0;k<5;k++){const l=(k-2)*1.15;for(const y of[5.55,6.1])hs.box(V(...P(-.35,y,l)),.34,.5,.5,0x111214,0,r);for(const y of[5.55,6.1]){const m=new THREE.Mesh(new THREE.CircleGeometry(.185,20),new THREE.MeshBasicMaterial({color:0x1a0504}));m.position.set(...P(-.535,y,l));m.rotation.y=r-PI/2;world.add(m);if(y<6)L.push(m)}}hs.box(V(...P(-.3,5.83,0)),.1,1.25,5.9,0x17181b,0,r);CX.parts.push(hs);gate={bars:[],a:1,lamps:L};go5.n=-1;
 // the lap line and the grid boxes
 const wt=[.72,.71,.68],flat=(s,l,a,b,c,y=.014)=>{const[x,z,q]=at(S(s),l);slab(TH,x,y-.01,z,a,.01,b,q,c,'t')};for(let a=0;a<3;a++)for(let k=0;k<20;k++)if((a+k)%2)flat(-.4+a*.4,(k-9.5)*.7,.4,.7,wt);for(let k=0;k<8;k++){const g=gridAt(k),s=g.s+.95;flat(s,g.lat,.12,1.9,wt);for(const e of[-1,1])flat(s-.5,g.lat+e*.92,1.1,.1,wt)}}
/* two by two, each row 8 m behind the last and the outside slot half a row back */
const gridAt=k=>({s:-6-k*5.2,lat:k%2?-2.4:2.6});

/* the grand hotel stands over the road: ride straight through its undercroft */
function hotelArch(s0,s1){const{at,S,FH,TH,AH}=CX,len=s1-s0,s=(s0+s1)/2,i=((S(s)%T.M)+T.M)%T.M,dx=T.dx[i],dz=T.dz[i],r=atan2(-dz,dx),P=(u,y,l)=>[T.cx[i]+u*dx-l*dz,y,T.cz[i]+u*dz+l*dx],sd=.655,wc=wallCol(4,sd),lt=wc.map(v=>min(1,v*1.12)),box=(H,u,y,l,L,h,D,c,f,a)=>{const p=P(u,0,l);slab(H,p[0],y,p[2],L,h,D,r,c,f,a)},A=H=>L=>[4,sd,L,H],l0=-23,l1=11.2,ym=7.4,H=31;
 box(FH,0,ym,(l0+l1)/2,len,H-ym,l1-l0,0,'fblrt',A(H));box(FH,0,0,(l0-T.w-1.9)/2,len,ym,-T.w-1.9-l0,0,'fblr',L=>[1,sd,L,60]);
 box(TH,0,6.1,(l0+l1)/2,len+1,1.4,l1-l0+1,lt,'fblrt');{const q=[P(-len/2-.5,6.1,l0),P(len/2+.5,6.1,l0),P(len/2+.5,6.1,l1+.5),P(-len/2-.5,6.1,l1+.5)];TH.quad(q,[0,-1,0],0,0,[.56,.55,.52])}
 // columns along the water side, ribs across the ceiling
 const n=round(len/7);for(let k=0;k<=n;k++){const u=-len/2+.5+(len-1)*k/n;box(TH,u,0,T.w+2.2,1,6.1,1,lt,'fblr');box(TH,u,0,T.w+2.2,1.3,.9,1.3,wc.map(v=>v*.7),'fblrt');box(TH,u,5.75,.4,.5,.36,2*T.w+4,[.5,.49,.46],'lru');for(const l of[-3.6,3.6])if(k<n)CX.strip.push([P(u+1.2,6.04,l),P(u+(len-1)/n-1.2,6.04,l),.3])}
 // floors with balconies towards the bay, and the name over both ends
 const fh=floorOf(4,sd);for(let y=4.7+fh;y<H-2;y+=fh)if(y>ym+.6){box(TH,0,y-.16,l1+.72,len-1,.2,1.5,lt,'fblrtu');box(TH,0,y+.04,l1+1.4,len-1,.9,.14,[.86,.84,.79],'fblrt')}
 box(TH,0,H-.4,(l0+l1)/2,len+1.4,.4,l1-l0+1.4,lt,'fblrtu');for(const e of[-1,1]){const t=banner('BAYSIDE  HOTEL','#12243f','#f0e3c0',1024,128),g=new THREE.PlaneGeometry(13,1.25),m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({map:t,roughness:.5,emissive:0xffffff,emissiveMap:t,emissiveIntensity:CX.d.dark?.9:0}));m.position.set(...P(e*(len/2+.56),6.8,0));m.rotation.y=r+(e>0?PI/2:-PI/2);world.add(m)}}

/* ---------- Street furniture ---------- */
function panelTwo(w,h){const g=new THREE.BufferGeometry(),P=[],N=[],U=[],I=[];for(const s of[1,-1]){const k=P.length/3;for(const[a,b]of[[-1,-1],[1,-1],[1,1],[-1,1]]){P.push(a*s*w/2,b*h/2,s*.012);N.push(0,0,s);U.push((a+1)/2,(b+1)/2)}I.push(k,k+1,k+2,k,k+2,k+3)}g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex(I);return g}
function carGeo(k){const p=new Part(),W=0xffffff,G=fin(0x14181d,.12,.2),D=fin(0x1d1e21,.6,0),b=k?.16:0;p.loft([[-2.18,.6,.17,.74,0],[-2.08,.64,.27,.85,0],[-1.1,.66+b*.4,.31+b*.4,.9,0],[.5,.65+b*.4,.29+b*.4,.9,0],[1.65,.6+b*.3,.24+b*.3,.87,0],[2.12,.54,.17,.76,0]],W,{axis:'x',pow:.42,seg:20});
 p.loft(k?[[-2,1,.1,.78,0],[-1.85,1.32,.3,.74,0],[0,1.36,.32,.72,0],[.5,1.3,.27,.71,0],[1.15,1,.08,.74,0]]:[[-1.7,.93,.06,.72,0],[-1.05,1.13,.24,.68,0],[0,1.18,.27,.66,0],[.45,1.11,.2,.66,0],[1.15,.9,.05,.7,0]],G,{axis:'x',pow:.5,seg:18});p.loft(k?[[-1.86,1.62,.03,.62,0],[-.8,1.68,.04,.64,0],[.3,1.63,.03,.62,0]]:[[-.95,1.38,.025,.54,0],[-.4,1.44,.035,.56,0],[.2,1.38,.025,.54,0]],W,{axis:'x',pow:.4,seg:14});
 for(const x of[-1.36,1.36])for(const z of[-.8,.8]){p.cyl(V(x,.33,z-.11),V(x,.33,z+.11),.335,.335,M_.rub,18);p.cyl(V(x,.33,z+sign(z)*.1),V(x,.33,z+sign(z)*.125),.215,.2,M_.al,14)}for(const z of[-.58,.58]){p.box(V(2.1,.66,z),.1,.12,.34,0xf5f1e0);p.box(V(-2.14,.72,z),.08,.12,.32,0xb3161a)}p.box(V(0,.3,0),3.9,.16,1.5,D);return p.mesh(mat()).geometry}
const CARC=[0xe9e7e2,0x1b1d21,0x8c9197,0xb3261c,0x1f4f8f,0xf0b323,0x5f6a5a,0x2c3138,0xcfd2d4];
function lampGeo(){const p=new Part(),C=fin(0x3a3e44,.45,.6);p.cyl(V(0,0,0),V(0,.9,0),.13,.12,C,10);p.cyl(V(0,.9,0),V(0,8.2,0),.085,.055,C,9);p.pipe([[0,8.1,0,.05],[0,8.75,-.5,.045],[0,8.95,-1.5,.04],[0,8.95,-2.5,.035]],C,7);p.box(V(0,8.93,-2.75),.3,.09,.95,C);p.box(V(0,8.88,-2.75),.22,.03,.78,0xfff3d8);p.cyl(V(0,5.9,0),V(0,5.9,.95),.02,.02,C,6);p.cyl(V(0,3.75,0),V(0,3.75,.95),.02,.02,C,6);return p.mesh(mat()).geometry}
function tyreGeo(){const p=new Part();for(let i=0;i<4;i++)p.add(new THREE.TorusGeometry(.25,.095,7,14),i==1?0xffffff:0x2a2a2c,new THREE.Matrix4().makeRotationX(PI/2).setPosition(0,.1+i*.2,0));return p.mesh(mat()).geometry}
function furnish(d,plan){const{at,S,R,AH}=CX,lamps=[],flags=[],tyres=[],cars=[],W=plan.wallAt;
 // lamps: one side then the other, all the way round
 for(let s=0,k=0;s<T.L-10;s+=31,k++){const side=k%2?1:-1,z=zoneAt(s,side);if(z=='arch'||s>1205&&s<1292)continue;const w=wallTo(S(s)%T.M,side)+.95,[x,y,r]=at(S(s),side*w);lamps.push({x,y:0,z:y,r:r+(side>0?0:PI)});const e=at(S(s),side*(w-2.75));CX.lamps.push({x:e[0],z:e[1],c:k%5==3?[.8,.92,1.05]:[1,.82,.56],r:12.5,k:1.75});CX.heads.push({x:e[0],y:8.845,z:e[1],r:r+(side>0?0:PI),c:k%5==3?0xc8e0ff:0xffd08a});flags.push({x:at(S(s),side*(w+.5))[0],y:4.83,z:at(S(s),side*(w+.5))[1],r:r+PI/2,k:k%3})}
 inst(lampGeo(),trimMat(),lamps,{cell:130});
 {const F=[['DOWNTOWN','#ff5a1f','#fff'],['STREET RACE','#14233b','#fff'],['HOLESHOT','#f2efe8','#1a1b1e']];F.forEach(([t,b,f],k)=>{const tx=canvasTex(128,256,(g,w,h)=>{g.fillStyle=b;g.fillRect(0,0,w,h);g.save();g.translate(w/2,h/2);g.rotate(-PI/2);g.fillStyle=f;g.textAlign='center';g.textBaseline='middle';g.font=`italic 800 58px ${FONT}`;g.fillText(t,0,4,h*.9);g.restore()});inst(panelTwo(.86,2.05),lam(0xffffff,{map:tx,roughness:.8}),flags.filter(q=>q.k==k),{cell:200})})}
 // tyre stacks in front of the wall wherever there is a run-off
 for(const side of[1,-1])for(let s=0;s<T.L;s+=.62){const i=S(s)%T.M,w=side>0?T.wr[i]:T.wl[i];if(w<T.w+3.4)continue;const[x,z]=at(i,side*(w+.42));tyres.push({x,y:0,z,c:floor(s/6)%2?0xf2f0ea:0xc4261c})}inst(tyreGeo(),mat(),[...tyres,...CX.tyre.map(q=>({...q,y:0,c:0x2a2a2c}))],{cell:80});
 // parked cars down the side streets and round the blocks behind
 for(const q of plan.streets){const fx=-sin(q.r),fz=-cos(q.r);for(let a=-30;a<40;a+=6.2)for(const e of[-1,1])if(R()<.7){const c=cos(q.r),s=-sin(q.r),u=e*4.1;cars.push({x:q.x+u*c-a*s,y:0,z:q.z+u*s+a*c,r:q.r+PI/2+(R()<.5?PI:0),k:R()})}}
 for(let n=0;n<(LITE?60:170);n++){const v=R()<.5,a=floor(R()*16)-8,x=v?a*plan.gx+20-plan.gx/2+(R()<.5?4.1:-4.1):(R()-.5)*1100,z=v?(R()-.36)*700:(floor(R()*13)-5)*plan.gz+6-plan.gz/2+(R()<.5?4.1:-4.1);if(!over(x,z,v?2:4.4,v?4.4:2,0,(p,q)=>{const k=oi(p,q);return k>=0&&!occ[k]})||dens(x,z)>.55&&R()<.5)continue;cars.push({x,y:0,z,r:v?PI/2:0,k:R()})}
 for(const k of[0,1])inst(carGeo(k),mat(),cars.filter(c=>c.k<.6!=!!k).map(c=>({...c,c:CARC[floor(c.k*97)%9]})),{cell:130});
 // countdown boards before the hard braking zones
 {const t=canvasTex(384,128,(g,w,h)=>{['150','100','50'].forEach((s,i)=>{g.fillStyle='#f4f2ec';g.fillRect(i*128,0,128,128);g.fillStyle='#c4261c';g.fillRect(i*128,0,128,14);g.fillRect(i*128,114,128,14);g.fillStyle='#17181b';g.textAlign='center';g.textBaseline='middle';g.font=`800 82px ${FONT}`;g.fillText(s,i*128+64,68)})}),H=new Heap(lam(0xffffff,{map:t,side:THREE.DoubleSide,roughness:.6}),{cell:400});
  for(const[s,side]of[[474,1],[724,-1],[1534,1],[1836,-1],[2262,1]])[150,100,50].forEach((m,i)=>{const j=S(s-m)%T.M,w=wallTo(j,side),dx=T.dx[j],dz=T.dz[j],P=(o,y)=>{const[x,z]=at(j,side*(w+.1+o));return[x,y,z]},q=side>0?[P(0,1.05),P(1.25,1.05),P(1.25,2.3),P(0,2.3)]:[P(1.25,1.05),P(0,1.05),P(0,2.3),P(1.25,2.3)];H.quad(q,[-dx,0,-dz],[[i/3,0],[(i+1)/3,0],[(i+1)/3,1],[i/3,1]])});H.build()}
 // signs that hang out over the pavement
 if(BLADES.length){const A=shopTex(),g=new THREE.BufferGeometry(),P=[],U=[],N=[],I=[],E=[];for(const b of BLADES){const c=cos(b.r),s=-sin(b.r);for(const f of[1,-1]){const k=P.length/3,hw=.5;P.push(...[[-1,0],[1,0],[1,1],[-1,1]].flatMap(([a,e])=>[b.x+f*.07*c-a*f*hw*s*-1*-1,b.y+e*b.h,b.z+f*.07*s+a*f*hw*c]));for(let q=0;q<4;q++)N.push(f*c,0,f*s);const v0=1-(b.k+.02)/16,v1=1-(b.k+.98)/16;/* the name reads upwards */U.push(.04,v0,.04,v1,.96,v1,.96,v0);I.push(k,k+1,k+2,k,k+2,k+3)}}g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex(I);const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({map:A,side:THREE.DoubleSide,roughness:.5,emissive:0xffffff,emissiveMap:A,emissiveIntensity:d.dark?2.6:.05}));m.castShadow=true;world.add(m)}}

/* ---------- Trees, park, plaza ---------- */
let wheel=null;
function greenery(d,plan){const{at,S,R,TH}=CX,F=foliage(),sp=[],pick=()=>[0xffffff,0xe6ecd0,0xcfdcc0,0xf2e9c8][floor(R()*4)],add=(x,z,s,k)=>sp.push({x,z,y:-.05,s,sy:s*(.9+R()*.25),r:R()*TAU,k:k??R(),c:pick()});
 for(const side of[1,-1])for(let s=6;s<T.L;s+=13+R()*3){const z=zoneAt(s,side);if(!['shops','old','west','mid'].includes(z)||R()<.2)continue;const[x,q]=at(S(s),side*(plan.wallAt(s,side)+2.6));if(plan.streets.some(t=>hypot(t.x-x,t.z-q)<50&&abs((x-t.x)*cos(t.r)-(q-t.z)*sin(t.r))<8))continue;add(x,q,.62+R()*.14,R()*.8)}
 for(let g=0,n=0;g<1600&&n<(LITE?80:150);g++){const x=118+R()*214,z=-272+R()*300,k=oi(x,z);if(k<0||occ[k]!=6||hypot(x-272,z+140)<27)continue;if(sp.some(t=>hypot(t.x-x,t.z-z)<6.5))continue;let c=1e9;for(let i=0;i<T.M;i+=20)c=min(c,hypot(T.cx[i]-x,T.cz[i]-z));if(c<14)continue;add(x,z,.75+R()*.6);n++}
 for(let s=920;s<1085;s+=9){const[x,z]=at(S(s),-(plan.wallAt(s,-1)+5+R()*11));add(x,z,.7+R()*.5)}
 for(let i=0;i<12;i++){const a=i/12*TAU+.26;add(PZX+cos(a)*28.5,PZZ+sin(a)*28.5,.6,.5)}
 const G=(k,tx,a,b)=>{const[tr,cg]=treeGeo(k,R);return{tr,cg,tx,list:sp.filter(t=>t.k>=a&&t.k<b),bg:'#3a4f22'}};forest([G('oak',F.leaf,0,.42),G('oak',F.leaf,.42,.8),G('birch',F.leaf,.8,2)],F);
 // palms along the water
 const pl=[];for(let s=1112;s<1530;s+=10.5){if(s>1200&&s<1296)continue;const w=plan.wallAt(s,1),[x,z]=at(S(s),w+3.2);pl.push({x,z,y:0,s:.95+R()*.25,r:R()*TAU});if(R()<.8){const q=at(S(s+4),w+11);if(q[1]>shoreZ(q[0])+3)pl.push({x:q[0],z:q[1],y:0,s:.95+R()*.3,r:R()*TAU})}}for(let v=0;v<2;v++){const[tg,cg]=palmGeo(R),li=pl.filter((_,i)=>i%2==v);inst(tg,mat(),li,{cell:110});inst(cg,leafMat(F.frond,{alphaTest:.35,roughness:.8,envMapIntensity:.5},.009),li.map(t=>({...t,c:0xffffff})),{cell:110})}
 // plaza: a column with a gilded globe, and a fountain round its foot
 {const p=new Part(),st=0xb9b0a0,s2=0xa79d8c,gd=fin(0xc79a34,.28,.9);for(const[r,y,h]of[[7,0,.3],[5.8,.3,.3],[4.6,.6,.3]])p.cyl(V(PZX,y,PZZ),V(PZX,y+h,PZZ),r,r,st,32);p.box(V(PZX,2.3,PZZ),3.6,2.8,3.6,s2);p.box(V(PZX,3.85,PZZ),4.2,.35,4.2,st);p.cyl(V(PZX,4,PZZ),V(PZX,4.6,PZZ),1.35,1.15,st,24);p.cyl(V(PZX,4.6,PZZ),V(PZX,19,PZZ),1.02,.84,st,24);p.cyl(V(PZX,19,PZZ),V(PZX,19.8,PZZ),.9,1.4,st,24);p.box(V(PZX,20,PZZ),2.6,.4,2.6,s2);p.ball(V(PZX,21.6,PZZ),1.35,gd);for(const a of[0,1,2])p.add(new THREE.TorusGeometry(1.75,.06,8,40),gd,new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(a*1.1,a*.9,0)).setPosition(PZX,21.6,PZZ));
  p.add(new THREE.TorusGeometry(11.6,.42,8,48),st,new THREE.Matrix4().makeRotationX(PI/2).setPosition(PZX,.42,PZZ));for(let i=0;i<8;i++){const a=i/8*TAU;p.cyl(V(PZX+cos(a)*16,0,PZZ+sin(a)*16),V(PZX+cos(a)*16,9,PZZ+sin(a)*16),.07,.05,0xe4e4e0,8)}const m=p.mesh(wmat());world.add(m);
  const w=new THREE.Mesh(new THREE.RingGeometry(7,11.4,48),new THREE.MeshStandardMaterial({color:0x2b6f7f,roughness:.06,metalness:.3,envMapIntensity:1.2}));w.rotation.x=-PI/2;w.position.set(PZX,.38,PZZ);w.receiveShadow=true;world.add(w);
  const jets=[];for(let i=0;i<16;i++){const a=i/16*TAU;jets.push({x:PZX+cos(a)*9.2,y:.35,z:PZZ+sin(a)*9.2,r:0,sy:.8+.3*(i%2)})}const jt=canvasTex(32,128,(g,w,h)=>{g.clearRect(0,0,w,h);const q=g.createLinearGradient(0,0,0,h);q.addColorStop(0,'rgba(255,255,255,0)');q.addColorStop(.3,'rgba(255,255,255,.55)');q.addColorStop(1,'rgba(255,255,255,.75)');g.fillStyle=q;g.beginPath();g.moveTo(14,h);g.quadraticCurveTo(10,40,3,8);g.lineTo(29,8);g.quadraticCurveTo(22,40,18,h);g.fill()});for(const a of[0,PI/2])inst(new THREE.PlaneGeometry(.7,3).translate(0,1.5,0),new THREE.MeshBasicMaterial({map:jt,transparent:true,depthWrite:false,side:THREE.DoubleSide,color:d.dark?0x9fc8ff:0xffffff}),jets.map(j=>({...j,r:a})),{shadow:false,cell:200});
  const fl=[0xc4261c,0xf0b323,0x1f5fa8,0x2f8f4a,0xff5a1f,0xe9e6de,0x7a2f8f,0x0f8f96].map((c,i)=>({x:PZX+cos(i/8*TAU)*16+.95,y:8.2,z:PZZ+sin(i/8*TAU)*16,r:0,c}));inst(twoSided(1.8,1.15),lam(0xffffff,{side:THREE.DoubleSide,roughness:.8}),fl);
  const um=[];for(let i=0;i<14;i++){const a=i/14*TAU+.1;um.push({x:PZX+cos(a)*22.5,y:0,z:PZZ+sin(a)*22.5,r:a,c:[0xc4261c,0xf2efe8,0x1f5f3a,0xf0b323][i%4]})}const u=new Part();u.cyl(V(0,0,0),V(0,2.7,0),.03,.03,0x8d9196,6);u.add(new THREE.ConeGeometry(1.7,.6,10),0xffffff,new THREE.Matrix4().makeTranslation(0,2.75,0));u.cyl(V(0,.7,0),V(0,.74,0),.5,.5,0x8d9196,14);inst(u.mesh(mat()).geometry,mat(),um)}
 // the big wheel in the park
 {const g=new THREE.Group(),p=new Part(),C=fin(0xe9ebee,.35,.3),r=23;for(const z of[-1.1,1.1]){p.ring(V(0,0,z),r,.2,C,72,7);p.ring(V(0,0,z),r*.86,.11,C,64,5)}for(let i=0;i<20;i++){const a=i/20*TAU,b=(i+.5)/20*TAU;for(const z of[-1.1,1.1]){p.cyl(V(0,0,z*.7),V(cos(a)*r,sin(a)*r,z),.055,.055,C,5);p.cyl(V(cos(a)*r,sin(a)*r,z),V(cos(b)*r*.86,sin(b)*r*.86,z),.06,.06,C,5)}p.cyl(V(cos(a)*r,sin(a)*r,-1.1),V(cos(a)*r,sin(a)*r,1.1),.09,.09,C,6)}p.cyl(V(0,0,-1.8),V(0,0,1.8),1.1,1.1,C,20);const m=p.mesh(wmat());g.add(m);const f=new Part();for(const z of[-1,1])for(const x of[-1,1])f.cyl(V(x*11,-26,z*5),V(0,0,z*1.9),.5,.34,0xd9dce0,9);f.box(V(0,-25.6,0),16,.8,8,0x8d9196);const fm=f.mesh(wmat());const G=new THREE.Group();G.position.set(272,26,-140);G.rotation.y=-.5;G.add(g,fm);const c=new Part();c.loft([[-2.6,0,0,.5,.5],[-2.4,0,0,1.05,.85],[-1.5,0,0,1.1,.9]],0xffffff,{seg:14});c.loft([[-1.5,0,0,1.02,.84],[-.75,0,0,.98,.8]],fin(0x26333d,.1,.3),{seg:14});c.loft([[-.75,0,0,1.12,.92],[-.45,0,0,.5,.4]],0xffffff,{seg:14});c.cyl(V(0,-.5,0),V(0,0,0),.07,.07,C,6);const im=new THREE.InstancedMesh(c.mesh(wmat()).geometry,wmat(),20),cc=new THREE.Color();for(let i=0;i<20;i++)im.setColorAt(i,cc.set([0xc4261c,0xf0b323,0x1f5fa8,0x2f8f4a,0xff5a1f][i%5]));im.castShadow=true;im.frustumCulled=false;G.add(im);let lt=null;if(d.dark){const n=80,q=new THREE.InstancedMesh(new THREE.SphereGeometry(.2,6,5),new THREE.MeshBasicMaterial(),n),o=new THREE.Object3D();for(let i=0;i<n;i++){const a=i/n*TAU;o.position.set(cos(a)*(r+.15),sin(a)*(r+.15),0);o.updateMatrix();q.setMatrixAt(i,o.matrix);q.setColorAt(i,cc.setHSL((i/n*3)%1,.9,.55).multiplyScalar(5))}q.frustumCulled=false;g.add(q)}world.add(G);wheel={g,im,r}}
 // a striped balloon tethered over the lawn
 {const p=new Part(),cs=[0xff5a1f,0xf6f2e8,0x14233b,0xf6f2e8];p.loft([[-9,0,0,1.1,1.1],[-6,0,0,3.6,3.6],[-1,0,0,6.7,6.7],[3,0,0,6.9,6.9],[6.6,0,0,4.6,4.6],[8,0,0,.4,.4]],(x,y,z)=>cs[floor((atan2(z,x)/TAU+.5)*16)%4],{seg:32,sub:4});p.box(V(0,-12.4,0),1.7,1.3,1.7,0x7a5a34);for(const a of[-.8,.8])for(const b of[-.8,.8])p.cyl(V(a,-11.8,b),V(a*1.2,-9,b*1.2),.03,.03,0x2a2a2c,4);p.cyl(V(0,-13,0),V(4,-58,3),.04,.04,0x2a2a2c,4);const m=p.mesh(wmat());m.position.set(205,58,-196);world.add(m);CX.balloon=m}}

/* ---------- The bay: calm water, a sea wall and rail, yachts, the far shore and the long bridge ---------- */
function harbour(d,plan){const{at,S,R,TH}=CX,Z=-284;
 const g=new THREE.PlaneGeometry(4200,1900,1,1);g.rotateX(-PI/2);const m=new THREE.ShaderMaterial({uniforms:{t:CT,tN:{value:TD},S:{value:skyRT.texture},sd:{value:V(...d.sunv).normalize()},sc:{value:new THREE.Color(d.sun)},si:{value:d.rain?0:d.si},fc:{value:scene.fog.color},ff:{value:d.fog[1]},dk:CU.dk},vertexShader:'varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
 fragmentShader:`varying vec3 w;uniform float t,si,ff,dk;uniform vec3 sd,sc,fc;uniform sampler2D tN,S;vec3 sky(vec3 r){return texture2D(S,vec2(atan(r.z,r.x)/6.2831853+.5,sqrt(max(r.y,.0004))*.998+.001)).rgb;}float n(vec2 u){return texture2D(tN,u).r;}float h1(float x){return fract(sin(x*127.1)*43758.5);}
 float H(vec2 p){return n(p*.017+vec2(t*.006,-t*.008))*.55+n(p*.05+vec2(-t*.012,t*.014))*.3+n(p*.16+vec2(t*.02,-t*.026))*.17;}
 void main(){vec3 v=normalize(cameraPosition-w);float ds=length(cameraPosition-w),k=1./(1.+ds*.014),e=.45+ds*.012,h=H(w.xz);vec3 nn=normalize(vec3((h-H(w.xz+vec2(e,0.)))*1.5*k/e,1.,(h-H(w.xz+vec2(0.,e)))*1.5*k/e));
 vec3 c=mix(vec3(.02,.13,.17),vec3(.006,.07,.12),smoothstep(0.,300.,-w.z-280.))*mix(.5+.1*si,.12,dk);float f=.04+.96*pow(1.-max(dot(nn,v),0.),5.);vec3 r=reflect(-v,nn);r.y=abs(r.y)+.015;vec3 sk=min(sky(normalize(r)),vec3(4.));
 // the far shore stands on its head in the water
 float el=r.y/length(r.xz),x=w.x+r.x/max(.001,-r.z)*max(0.,w.z+1230.),b=(.018+.05*h1(floor(x/34.))*exp(-pow((x+120.)/520.,2.)))*step(r.z,0.);float sh=smoothstep(b,b*.7,el);sk=mix(sk,mix(fc*.62,vec3(.01,.012,.02)+vec3(1.,.66,.34)*step(.52,h1(floor(x/9.)+floor(el*240.)*7.))*.55+vec3(.3,.6,1.)*step(.9,h1(floor(x/9.)+3.))*.6,dk),sh*.85);
 c=mix(c,sk,clamp(f*1.05,0.,1.));c+=sc*si*pow(max(dot(r,sd),0.),320.)*2.2*f*4.;c=mix(c,fc,1.-exp(-pow(ds/ff*1.55,1.25)));gl_FragColor=vec4(c,1.);}`});sea=new THREE.Mesh(g,m);sea.position.set(0,-1.9,-1180);GROUNDS.push(sea);world.add(sea);
 // sea wall and rail
 for(let i=1;i<SHORE.length;i++){const[a,b]=[SHORE[i-1],SHORE[i]],r=atan2(-(b[1]-a[1]),b[0]-a[0]),L=hypot(b[0]-a[0],b[1]-a[1]);TH.quad([[a[0],-2.4,a[1]],[a[0],.02,a[1]],[b[0],.02,b[1]],[b[0],-2.4,b[1]]],[-sin(r),0,-cos(r)],0,0,[.4,.38,.35]);slab(TH,(a[0]+b[0])/2,-.02,(a[1]+b[1])/2+.3,L+.3,.2,.6,r,[.62,.58,.52],'fbt')}
 {const p=new Part(),C=0xe6e8ea;for(const x of[-1.5])p.cyl(V(x,0,0),V(x,1.05,0),.035,.035,C,7);for(const y of[.4,.72,1.04])p.cyl(V(-1.5,y,0),V(1.5,y,0),.022,.022,C,6);const l=[];for(let x=-420;x<330;x+=2.96)l.push({x,y:.15,z:shoreZ(x)+.35,r:atan2(shoreZ(x-1.5)-shoreZ(x+1.5),3)});inst(p.mesh(mat()).geometry,trimMat(),l,{cell:120})}
 // jetties with yachts and sailing boats
 const Y=[],B=[];for(const x of[-330,-268,-206,-30,36,96]){const Z=shoreZ(x);slab(TH,x,-1.1,Z-31,3.4,.35,62,0,[.36,.29,.21],'fblrt');for(let k=0;k<5;k++)for(const e of[-1,1]){if(R()<.22)continue;const o={x:x+e*(9.5+R()),y:-1.75,z:Z-10-k*11.5,r:e>0?PI:0,s:.85+R()*.35};(R()<.5?Y:B).push(o)}for(let k=0;k<7;k++)CX.lamps.push({x,z:Z-4-k*9,c:[1,.85,.6],r:7,k:.5})}for(let i=0;i<(LITE?8:16);i++)(i%3?B:Y).push({x:-620+R()*1100,y:-1.75,z:Z-120-R()*330,r:R()*TAU,s:1+R()*.7});
 {const p=new Part(),w=0xf4f4f1,gl=fin(0x1a242c,.1,.3);p.loft([[-6.6,.55,.62,1.5,0],[-3,.62,.78,1.95,0],[2,.8,.9,1.85,0],[5.4,1.08,.86,1,0],[7.4,1.35,.62,.08,0]],w,{axis:'x',pow:.62,seg:22});p.loft([[-4.6,1.75,.42,1.4,0],[-1,1.85,.5,1.45,0],[2.6,1.75,.36,1.05,0],[3.9,1.55,.1,.5,0]],gl,{axis:'x',pow:.5,seg:18});p.loft([[-4.8,2.3,.07,1.5,0],[-1,2.38,.09,1.5,0],[1.6,2.3,.05,1.1,0]],w,{axis:'x',pow:.45,seg:16});p.box(V(-6.2,.95,0),1.5,.1,2.7,0xa8804e);p.cyl(V(-2.4,2.4,0),V(-2.9,4,0),.05,.03,w,6);p.box(V(-2.7,3.3,0),.16,.12,1.7,w);inst(p.mesh(mat()).geometry,wmat(),Y,{cell:260})}
 {const p=new Part(),w=0xf4f4f1;p.loft([[-4.8,.4,.42,1.05,0],[-1,.42,.56,1.5,0],[2.6,.56,.56,.95,0],[5,.86,.36,.06,0]],w,{axis:'x',pow:.7,seg:18});p.box(V(-.6,1.05,0),3.6,.42,1.5,w);p.cyl(V(.9,.8,0),V(.9,13.4,0),.075,.05,0xd3d7da,7);p.cyl(V(.9,2.1,0),V(-4.2,2.1,0),.1,.1,0x1f4f8f,8);p.cyl(V(.9,13.2,0),V(4.9,1.1,0),.014,.014,0x9aa0a6,3);p.cyl(V(.9,13.2,0),V(-4.6,.9,0),.014,.014,0x9aa0a6,3);inst(p.mesh(mat()).geometry,wmat(),B,{cell:260})}
 // far shore: low hills and a second skyline
 const FF=new Heap(facade(),{attr:['aB',4],cell:700,shadow:false}),far=(x,z,w,h,dp)=>slab(FF,x,0,z,w,h,dp,0,0,'fblrt',(sd=>{const st=h>70?[0,3,0][floor(sd*3)]:[1,2,3,5][floor(sd*4)];return L=>[st,sd,L,h]})(R()));
 for(let i=0;i<(LITE?90:170);i++){const x=-1500+R()*2700,q=Math.exp(-(((x+120)/420)**2)),z=-1240-R()*220;far(x,z,24+R()*26,12+R()*22+q*R()*R()*170,22+R()*14)}
 // the city carries on inland
 for(let i=0,g=0;i<(LITE?170:330)&&g<4000;g++){const a=R()*TAU,r=1+R()**1.5*1.25,x=cos(a)*640*r+0,z=70+sin(a)*560*r;if(z<-262||abs(x)<650&&z<476)continue;const n=dens(clamp(x,-600,600),clamp(z,-200,400));far(x,z,24+R()*24,14+R()*20+n*R()*120+(R()<.06?50*R():0),20+R()*18);i++}FF.build();
 {const q=lam(d.dark?0x15161a:0x8a8a84,{roughness:.95}),a=new THREE.Mesh(new THREE.PlaneGeometry(4400,2100),q);a.rotation.x=-PI/2;a.position.set(0,-2.6,-210+1050);world.add(a);GROUNDS.push(a);for(const e of[-1,1]){const b=new THREE.Mesh(new THREE.PlaneGeometry(1600,2100),q);b.rotation.x=-PI/2;b.position.set(e*(640+800),-.3,(e<0?-232:-284)+1050);world.add(b);GROUNDS.push(b)}{const b=new THREE.Mesh(new THREE.PlaneGeometry(1400,1400),q);b.rotation.x=-PI/2;b.position.set(0,-.3,468+700);world.add(b);GROUNDS.push(b)}const b=new THREE.Mesh(new THREE.PlaneGeometry(4400,900),lam(d.dark?0x101412:0x5f6b52,{roughness:1}));b.rotation.x=-PI/2;b.position.set(0,-.4,-1640);world.add(b);GROUNDS.push(b);
  const h=new THREE.PlaneGeometry(4600,900,60,14);h.rotateX(-PI/2);const p=h.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),f=smooth(450,-250,z);p.setY(i,f*(120*max(0,.5+noise2(x*.16,z*.16+40,7))+18*noise2(x*.7,z*.7,2))-2)}h.computeVertexNormals();const m=new THREE.Mesh(h,lam(d.dark?0x0b0e10:0x4f6048,{roughness:1}));m.position.set(0,0,-1950);world.add(m)}
 // the long bridge
 {const p=new Part(),C=0xb9452c,A=V(-560,0,-300),E=V(-900,0,-1260),D=E.clone().sub(A),L=D.length(),u=D.clone().normalize(),n=V(-u.z,0,u.x),pt=(s,y,o)=>A.clone().addScaledVector(u,s).addScaledVector(n,o).add(V(0,y,0)),t1=L*.24,t2=L*.76,cab=s=>{const T1=112,dk=36;if(s<t1)return lerp(dk+2,T1,(s/t1)**1.35);if(s>t2)return lerp(dk+2,T1,((L-s)/(L-t2))**1.35);const m=(s-t1)/(t2-t1)*2-1;return dk+6+(T1-dk-6)*m*m};for(const s of[t1,t2]){for(const o of[-8,8]){p.cyl(pt(s,-4,o),pt(s,114,o),2.6,1.9,C,8)}for(const y of[30,62,88,110])p.cyl(pt(s,y,-8),pt(s,y,8),1.5,1.5,C,7)}
  {const a=pt(0,0,0),b=pt(L,0,0),r=atan2(-u.z,u.x);const box=new THREE.BoxGeometry(L,3.4,17);p.add(box,C,new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(.5).add(V(0,35,0)),new THREE.Quaternion().setFromEuler(new THREE.Euler(0,r,0)),V(1,1,1)))}
  const N=44;for(let i=0;i<N;i++){const s0=i/N*L,s1=(i+1)/N*L;for(const o of[-8,8]){p.cyl(pt(s0,cab(s0),o),pt(s1,cab(s1),o),.5,.5,C,5);p.cyl(pt(s1,36,o),pt(s1,cab(s1),o),.12,.12,C,3)}}const m=p.mesh(wmat());m.castShadow=false;world.add(m);
  if(d.dark){const l=[];for(let i=0;i<=N*2;i++){const s=i/N/2*L;for(const o of[-8,8])l.push({x:pt(s,0,o).x,y:cab(s)+1,z:pt(s,0,o).z,s:1.5});if(i%2)l.push({x:pt(s,0,0).x,y:39,z:pt(s,0,0).z,s:1.2})}inst(new THREE.SphereGeometry(1,5,4),new THREE.MeshBasicMaterial({color:new THREE.Color(5,4,2.6)}),l,{shadow:false,cell:2000})}}}

/* ---------- People: along the fences, on the promenade, at the pit terrace ---------- */
function townsfolk(d,plan){const{at,S,R}=CX,PV=LITE?6:12,pp=Array.from({length:PV},()=>[]),dn={shops:.34,old:.5,plaza:.8,bay:.5,park:.42,run:.3,west:.25,mid:.3,tower:.2,garden:.25,hotel:.3},pal=[0xa03c33,0x2f4f86,0xe4e0d6,0x24272e,0xb78a3e,0x4c6a50,0x8a8f98,0x5a3f56,0x2f7484,0xc4683a,0xd8c49c,0x15171a,0x6f8fae,0x7c2f3c],k=d.dark?.45:1,put=(x,z,y,r)=>pp[floor(R()*PV)].push({x,z,y,s:.93+R()*.14,r,c:pal[floor(R()*14)]});
 for(const side of[1,-1])for(let s=4;s<T.L;s+=7){const z=zoneAt(s,side);if(R()>(dn[z]||0)*k)continue;for(let q=0;q<5;q++){const a=s+R()*8,[x,y,r]=at(S(a),side*(wallTo(S(a)%T.M,side)+1+R()**1.6*3));put(x,y,0,r+(side>0?PI/2:-PI/2)+(R()-.5)*.9)}}
 if(CX.pit){const{P,len,v0,r}=CX.pit;for(let i=0;i<(LITE?16:34);i++){const p=P((R()-.5)*len*.96,0,v0-1.05+R()*1.2);put(p[0],p[2],4.55,r-PI/2+(R()-.5)*.8)}for(let i=0;i<(LITE?12:26);i++){const p=P((R()-.5)*len*.95,0,v0-2.4+R()*2);put(p[0],p[2],.02,r+(R()-.5)*5)}}
 for(let i=0;i<(LITE?14:34);i++){const a=R()*TAU,q=13+R()*12;put(PZX+cos(a)*q,PZZ+sin(a)*q,0,R()*TAU)}
 folk.push(...pp.flat());const mt=crowdMat();pp.forEach((l,i)=>{if(!l.length)return;LOD=LITE?.3:.42;const g=person(rng(i*13+3),i%2>0,!!d.dark);LOD=.05;gather(l,g,person(rng(i*13+3),i%2>0,!!d.dark),mt)});LOD=1}
/* big screens: name of the race, or the running order */
function screens(l){const c=document.createElement('canvas');c.width=640;c.height=320;const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;jumbo={c,t,n:-9,k:''};const m=new THREE.MeshBasicMaterial({map:t,color:new THREE.Color(1.15,1.15,1.2)}),{at,S,TH}=CX;for(const[s,lat,y,w,a]of l){const[x,z,r]=at(S(s),lat),q=r-PI/2+a,h=w/2,g=new THREE.Mesh(new THREE.PlaneGeometry(w,h),m);g.position.set(x,y+h/2,z);g.rotation.y=q;world.add(g);const nx=sin(q),nz=cos(q);slab(TH,x-nx*.55,y-.4,z-nz*.55,w+.8,h+.8,1,q,[.05,.052,.06],'fblrtu');for(const e of[-1,1])slab(TH,x+cos(q)*e*w*.36-nx*.9,0,z-sin(q)*e*w*.36-nz*.9,.45,y+1,.45,q,[.2,.21,.23],'fblr');CX.lamps.push({x:x+nx*6,z:z+nz*6,c:[.5,.7,1],r:11,k:.8})}}

function buildCity(d,R){
 const M=T.M,at=(i,lat)=>{i=((i%M)+M)%M;return[T.cx[i]-T.dz[i]*lat,T.cz[i]+T.dx[i]*lat,atan2(-T.dz[i],T.dx[i])]},S=s=>(T.start+round(s/T.ds)+M)%M;
 ROADS=[];GROUNDS=[];BLADES=[];chunks=[];lawn=null;sea=null;trees=[];
 CU.dk.value=d.dark?1:0;CU.wet.value=d.rain?1:0;{const t=d.top||[.4,.5,.7];CU.amb.value.setRGB(t[0]*.9+.12*d.si*.3,t[1]*.9+.12*d.si*.28,t[2]*.9+.12*d.si*.25)}
 const plan=cityPlan(d,R,at,S),FH=new Heap(facade(),{attr:['aB',4],cell:120}),TH=new Heap(trimMat(),{col:1,cell:120}),AH=new Heap(adMat(),{cell:160});GLH=new Heap(new THREE.MeshStandardMaterial({vertexColors:true,transparent:true,opacity:.45,roughness:.1,side:THREE.DoubleSide,depthWrite:false}),{col:1,shadow:false,cell:160,order:2});
 Object.assign(CX,{at,S,FH,TH,AH,R,d,parts:[],tyre:[],strip:[],lamps:[],heads:[],crowd:{p:[],u:[],q:[],i:[]},pit:null});
 for(const b of plan.L)edifice(b,FH,TH,R);
 skyMap();cityGround(d,plan,at,S);ribbon();walls(R,(s,side)=>{const z=zoneAt(s,side);return{fence:z&&z!='bay'&&z!='park'&&z!='garden'&&z!='pit'&&z!='arch',chev:z=='run'}});
 pits(-98,96);grandstand(-92,56,1,14,{c:0x1d3f72});grandstand(-30,64,1,16,{c:0xb3431c});grandstand(40,56,1,14,{c:0x1d3f72});grandstand(102,56,1,12,{c:0x2f3a44});gantry();hotelArch(1212,1280);
 furnish(d,plan);greenery(d,plan);harbour(d,plan);townsfolk(d,plan);screens([[182,17,3.2,13,-.35],[498,31,3.6,15,-.5],[1800,-13.5,6.4,10,.1]]);
 FH.build();TH.build();GLH.build();AH.build();crowdBuild(d);for(const p of CX.parts)world.add(p.mesh(wmat()));
 // strip lights under roofs
 if(CX.strip.length){const P=[],I=[];for(const[a,b,w]of CX.strip){const dx=b[0]-a[0],dz=b[2]-a[2],l=hypot(dx,dz),nx=-dz/l*w/2,nz=dx/l*w/2,k=P.length/3;P.push(a[0]-nx,a[1],a[2]-nz,b[0]-nx,b[1],b[2]-nz,b[0]+nx,b[1],b[2]+nz,a[0]+nx,a[1],a[2]+nz);I.push(k,k+1,k+2,k,k+2,k+3);CX.lamps.push({x:(a[0]+b[0])/2,z:(a[2]+b[2])/2,c:[.95,.95,.9],r:6.5,k:.55})}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(I);world.add(new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:new THREE.Color(4,3.9,3.5),side:THREE.DoubleSide})))}
 for(const[m,k]of[[FAC,.75],[TRM,.7],[ADM,.7],[ROADM,.8]])m.envMapIntensity=k*(d.dark?.32:1);ADM.emissive.set(d.dark?0xffffff:0);ADM.emissiveMap=ADM.map;ADM.emissiveIntensity=.22;if(d.dark)lampGlow(d);
 cityFrame(0);farShadows(d,-X0,-Z0)}
/* things that move by themselves */
const _wo=new THREE.Object3D();function cityFrame(){if(wheel){const a=time*.045;wheel.g.rotation.z=a;for(let i=0;i<20;i++){const b=a+i/20*TAU;_wo.position.set(cos(b)*wheel.r,sin(b)*wheel.r,0);_wo.updateMatrix();wheel.im.setMatrixAt(i,_wo.matrix)}wheel.im.instanceMatrix.needsUpdate=true}if(CX.balloon)CX.balloon.position.y=58+sin(time*.25)*1.6}

/* ---------- Night. The city seen from above, painted with the light of every lamp, sits where the still shadow map is by day ---------- */
let lampRT=null,dayMap=null;
function lampMap(d){const s=farSun.shadow,n=LITE?1024:2048,P=[],C=[],Q=[],I=[];lampRT??=new THREE.WebGLRenderTarget(n,n,{type:THREE.HalfFloatType,depthBuffer:false});if(s.map!==lampRT)dayMap=s.map;
 for(const l of CX.lamps){const k=P.length/3,R=l.r*2.4;for(const[a,b]of[[-1,-1],[1,-1],[1,1],[-1,1]]){P.push((l.x+a*R)/LMR,-(l.z+b*R)/LMR,0);Q.push(a*2.4,b*2.4);C.push(l.c[0]*l.k,l.c[1]*l.k,l.c[2]*l.k)}I.push(k,k+1,k+2,k,k+2,k+3)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(Q,2));g.setAttribute('lc',new THREE.Float32BufferAttribute(C,3));g.setIndex(I);
 const m=new THREE.ShaderMaterial({side:THREE.DoubleSide,depthTest:false,depthWrite:false,transparent:true,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor,toneMapped:false,vertexShader:'attribute vec3 lc;varying vec3 c;varying vec2 q;void main(){c=lc;q=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'varying vec3 c;varying vec2 q;void main(){float d=dot(q,q);gl_FragColor=vec4(c*pow(1.+d*2.4,-1.6)*smoothstep(5.7,2.,d),1.);}'}),sc=new THREE.Scene(),q=new THREE.Mesh(g,m);q.frustumCulled=false;sc.add(q);const old=ren.getClearColor(new THREE.Color()),oa=ren.getClearAlpha();ren.setClearColor(0,1);ren.setRenderTarget(lampRT);ren.clear();ren.render(sc,post.cam);ren.setRenderTarget(null);ren.setClearColor(old,oa);g.dispose();m.dispose();
 farSun.castShadow=true;farSun.position.set(0,900,0);farSun.target.position.set(0,0,0);Object.assign(s.camera,{left:-LMR,right:LMR,top:LMR,bottom:-LMR,near:100,far:1900});s.camera.updateProjectionMatrix();s.autoUpdate=s.needsUpdate=false;s.bias=s.normalBias=0;s.radius=3;s.map=lampRT;if(!farSun.parent)scene.add(farSun,farSun.target);farSun.updateMatrixWorld();farSun.target.updateMatrixWorld();s.updateMatrices(farSun)}
/* lamp heads, the glow round each one, and the cone of lit rain under it */
function lampGlow(d){const H=CX.heads;inst(new THREE.BoxGeometry(.26,.05,.84),new THREE.MeshBasicMaterial({color:new THREE.Color(13,12,11)}),H,{shadow:false,cell:240});
 const g=new THREE.BufferGeometry(),q=new THREE.Color(),P=[],C=[];for(const h of H){q.set(h.c);P.push(h.x,h.y-.1,h.z);C.push(q.r,q.g,q.b,5.2)}if(CX.pit)for(const[a,b]of CX.strip){P.push((a[0]+b[0])/2,a[1]-.05,(a[2]+b[2])/2);C.push(.5,.5,.45,2.2)}g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('gc',new THREE.Float32BufferAttribute(C,4));
 const add={transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor,blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneFactor},m=new THREE.ShaderMaterial({...add,uniforms:{h:{value:900}},vertexShader:'attribute vec4 gc;varying vec3 c;uniform float h;void main(){vec4 p=modelViewMatrix*vec4(position,1.);p.z+=.4;gl_Position=projectionMatrix*p;gl_PointSize=clamp(gc.w*h*projectionMatrix[1][1]*.5/max(.1,-p.z),0.,420.);c=gc.rgb*exp(p.z*.0035)*smoothstep(.5,5.,-p.z);}',fragmentShader:'varying vec3 c;void main(){float d=length(gl_PointCoord-.5)*2.;if(d>1.)discard;float a=pow(1.-d,3.2)*.55+exp(-d*d*150.)*1.6;gl_FragColor=vec4(c*a,0.);}'}),o=new THREE.Points(g,m);o.frustumCulled=false;o.onBeforeRender=r=>{const t=r.getRenderTarget();m.uniforms.h.value=t?t.height:r.domElement.height;m.uniformsNeedUpdate=true};world.add(o);
 if(LITE)return;const k=new THREE.CylinderGeometry(.25,4.6,8.7,22,1,true).translate(0,-4.35,0),cm=new THREE.ShaderMaterial({...add,side:THREE.DoubleSide,uniforms:{t:CT,rn:{value:d.rain?1:0},tN:{value:TG}},vertexShader:'varying vec3 n,v,c;varying vec2 q;varying float d;void main(){vec4 w=instanceMatrix*vec4(position,1.);n=normalize(mat3(instanceMatrix)*normal);v=cameraPosition-w.xyz;q=vec2(uv.x,position.y);c=instanceColor;vec4 p=viewMatrix*w;d=-p.z;gl_Position=projectionMatrix*p;}',fragmentShader:'varying vec3 n,v,c;varying vec2 q;varying float d;uniform float t,rn;uniform sampler2D tN;void main(){float f=pow(max(1e-4,abs(dot(normalize(vec3(n.x,0.,n.z)),normalize(vec3(v.x,0.,v.z))))),2.2),y=-q.y/8.7,s=mix(1.,.45+1.1*texture2D(tN,vec2(q.x*9.,q.y*.05+t*1.9)).r,rn);gl_FragColor=vec4(c*f*s*.085*pow(max(0.,1.-y),1.5)*smoothstep(1.5,9.,d)*exp(-d*.006),0.);}'}),im=new THREE.InstancedMesh(k,cm,H.length),mx=new THREE.Matrix4();H.forEach((h,i)=>{im.setMatrixAt(i,mx.makeTranslation(h.x,h.y,h.z));im.setColorAt(i,q.set(h.c))});im.frustumCulled=false;im.renderOrder=4;world.add(im)}
/* the street upside down, small and only while the road is wet. nothing lying on the ground is needed for it */
let mirRT=null,mirCam=null;function mirror(){const on=!LITE&&T?.street&&T.rain;CU.rfs.value.x=on?1:0;if(!on)return;const w=max(2,round(post.w*.4)),h=max(2,round(post.h*.4));if(!mirRT){mirRT=new THREE.WebGLRenderTarget(w,h,{type:THREE.HalfFloatType,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter});mirCam=new THREE.PerspectiveCamera();CU.RF.value=mirRT.texture}if(mirRT.width!=w||mirRT.height!=h)mirRT.setSize(w,h);
 const e=cam.matrixWorld.elements;cam.updateMatrixWorld();mirCam.position.set(e[12],-e[13],e[14]);mirCam.up.set(e[4],-e[5],e[6]);mirCam.lookAt(e[12]-e[8],-e[13]+e[9],e[14]-e[10]);mirCam.projectionMatrix.copy(cam.projectionMatrix);mirCam.projectionMatrixInverse.copy(cam.projectionMatrixInverse);mirCam.near=cam.near;mirCam.far=cam.far;mirCam.updateMatrixWorld();CU.rvp.value.multiplyMatrices(mirCam.projectionMatrix,mirCam.matrixWorldInverse);
 const hid=[...ROADS,...GROUNDS,pts].filter(o=>o.visible);for(const o of hid)o.visible=false;const a=ren.shadowMap.autoUpdate;ren.shadowMap.autoUpdate=false;ren.setRenderTarget(mirRT);ren.render(scene,mirCam);ren.shadowMap.autoUpdate=a;for(const o of hid)o.visible=true}
