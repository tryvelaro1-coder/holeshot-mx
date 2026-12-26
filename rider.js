/* The motocross rider. One body over a skeleton: cloth is swept along the limbs and bends with them, while helmet, gloves,
   boots and armour each ride on a single bone. Faces +X, Y up, right side is +Z, the pelvis is the origin. */
const BN=['pel','bel','che','nek','hed','uaR','uaL','faR','faL','haR','haL','thR','thL','shR','shL','ftR','ftL'],BX={};BN.forEach((n,i)=>BX[n]=i);
const LN={ua:.3,fa:.265,th:.44,sh:.42,sho:.178,hip:.092};
/* a bone's own frame: y runs along the bone, z is the hinge it bends about */
const _u1=V(),_u2=V(),_u3=V(),frm=(m,o,y,z)=>{_u2.copy(y).normalize();_u1.crossVectors(_u2,z).normalize();_u3.crossVectors(_u1,_u2);return m.makeBasis(_u1,_u2,_u3).setPosition(o)};
const REST=(()=>{const M={},I=()=>new THREE.Matrix4(),at=(x,y,z)=>I().setPosition(x,y,z);M.pel=I();M.bel=at(0,.1,0);M.che=at(0,.24,0);M.nek=at(0,.5,0);M.hed=I();
 for(const[s,o]of[['R',1],['L',-1]]){const S=V(0,.405,LN.sho*o),ud=V(.586,-.492,.644*o).normalize(),fd=V(.797,-.512,-.319*o).normalize(),E=S.clone().addScaledVector(ud,LN.ua),h=ud.clone().cross(fd),H=V(0,-.02,LN.hip*o),td=V(.634,-.757,.164*o).normalize(),sd=V(-.34,-.94,.02*o).normalize(),K=H.clone().addScaledVector(td,LN.th),g=td.clone().cross(sd);
  M['ua'+s]=frm(I(),S,ud,h);M['fa'+s]=frm(I(),E,fd,h);M['th'+s]=frm(I(),H,td,g);M['sh'+s]=frm(I(),K,sd,g);M['ha'+s]=I();M['ft'+s]=I();
  M['arm'+s]=[S,ud,E,fd];M['leg'+s]=[H,td,K,sd]}
 return M})();
/* where everything is printed on the 1024 sheet. In the middle of a limb's strip is its outside, in the middle of the torso its back */
const RG={torso:[0,0,1024,392],arm:[0,396,512,300],leg:[516,396,508,320],seat:[0,700,512,140],lid:[0,844,1024,180]};
const CC=0xfffffe,CG=0xfffffb;RM[CC]=[.8,0];RM[CG]=[.22,0];

/* ---------- Folds in the cloth: one height field shared by every rider. It bends the mesh, tilts the light and darkens the creases ---------- */
function folds(){if(folds.v)return folds.v;const S=TOUCH||LITE?512:1024,q=S/1024,H=new Float32Array(S*S),hs=(x,y,s)=>{let n=Math.imul(x,374761393)^Math.imul(y,668265263)^Math.imul(s,2147483647);n=Math.imul(n^n>>>13,1274126177);return((n^n>>>16)>>>0)/4294967295},
 N=(x,y,P,s)=>{const i=floor(x),j=floor(y);let f=x-i,g=y-j;f=f*f*(3-2*f);g=g*g*(3-2*g);const a=((i%P)+P)%P,b=(a+1)%P;return(hs(a,j,s)*(1-f)+hs(b,j,s)*f)*(1-g)+(hs(a,j+1,s)*(1-f)+hs(b,j+1,s)*f)*g},
 // a rounded fold with a tight crease beside it
 R=n=>{const r=1-abs(2*n-1);return r*r*(3-2*r)},G=(x,m,w)=>Math.exp(-(((x-m)/w)**2)),side=(u,c,w)=>{const d=abs(((u-c)%1+1.5)%1-.5);return Math.exp(-((d/w)**2))};
 const F={
  torso(u,v){const w=(N(u*5,v*4,5,1)-.5)*.9,sn=sin(u*TAU*2),b=smooth(.48,.9,v),a1=side(u,.31,.13)+side(u,.69,.13),dx=(u<.5?.31-u:u-.69)*1.0,dy=(v-.26)*.6,an=atan2(dy,-dx),rr_=hypot(dx,dy);
   return .0062*b*R(N(u*5+w,v*11+w*2.2+sn*.35,5,2))*(.55+.45*N(u*7,v*3,7,5))+.0044*a1*G(v,.36,.22)*R(N(an*2.6+40,rr_*5,97,3))*smooth(.02,.1,rr_)+.0042*(1-b*.7)*R(N(u*9+w*1.4,v*2.6,9,4))*smooth(.08,.3,v)*(.35+.65*N(u*4,v*3,4,8))+.0011*R(N(u*26,v*22+w*3,26,6))},
  arm(u,v){const w=(N(u*3,v*6,3,11)-.5)*1.1,el=G(v,.53,.12),in_=.45+.55*side(u,.92,.26),sp=sin(u*TAU+1);
   return .0068*el*in_*R(N(u*3+w*.5,v*20+sp*.9+w,3,12))+.0052*(1-el*.6)*smooth(.02,.12,v)*(1-smooth(.86,.95,v))*R(N(u*4+w,v*8.5+sp*1.25,4,13))*(.4+.6*N(u*3,v*5,3,15))+.0032*smooth(.84,.93,v)*R(N(u*13,v*5,13,14))+.0009*R(N(u*17,v*28+w*3,17,16))},
  leg(u,v){const w=(N(u*3,v*6,3,21)-.5)*1.1,kn=G(v,.7,.12),bk=side(u,.25,.2),fr=side(u,.75,.17),sp=sin(u*TAU+2.4),top=1-smooth(.1,.34,v),bl=smooth(.84,.95,v);
   return .0074*kn*bk*R(N(u*3+w*.4,v*22+w,3,22))+.0050*top*(fr+bk*.5)*R(N(u*4+w,v*17+sp*1.6,4,23))+.0046*(1-kn)*(1-fr*.55)*smooth(.05,.2,v)*R(N(u*4+w*.8,v*9+sp*1.4,4,24))*(.35+.65*N(u*3,v*6,3,27))+.0052*bl*R(N(u*4,v*26+sp*.7,4,25))+.001*R(N(u*20,v*30+w*3,20,26))},
  seat(u,v){const w=(N(u*4,v*4,4,31)-.5);return .0034*R(N(u*5+w,v*5+abs(sin(u*TAU))*1.4,5,32))*smooth(.1,.5,v)+.001*R(N(u*22,v*9+w*3,22,33))}};
 const DIM={torso:[1.04,.6],arm:[.43,.575],leg:[.58,.62],seat:[1,.24]},C=document.createElement('canvas'),A=document.createElement('canvas');C.width=C.height=A.width=A.height=S;const cg=C.getContext('2d'),ag=A.getContext('2d'),I=cg.createImageData(S,S),J=ag.createImageData(S,S);
 for(let i=0;i<S*S;i++){I.data[i*4]=I.data[i*4+1]=128;I.data[i*4+2]=I.data[i*4+3]=255;J.data[i*4]=J.data[i*4+1]=J.data[i*4+2]=128;J.data[i*4+3]=255}
 for(const k in F){const r=RG[k].map(v=>round(v*q)),[x0,y0,w,h]=r,f=F[k],mu=DIM[k][0]/w,mv=DIM[k][1]/h,B=new Float32Array(w*h),L=new Float32Array(w*h);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++)B[y*w+x]=f((x+.5)/w,(y+.5)/h);
  // the crease shade: how far a point lies below its surroundings
  const n=max(2,round(9*q)),T=new Float32Array(w*h);for(let y=0;y<h;y++){let s=0;for(let x=-n;x<=n;x++)s+=B[y*w+((x%w)+w)%w];for(let x=0;x<w;x++){T[y*w+x]=s/(2*n+1);s+=B[y*w+(x+n+1)%w]-B[y*w+((x-n)%w+w)%w]}}
  for(let x=0;x<w;x++){let s=0;const c=y=>T[clamp(y,0,h-1)*w+x];for(let y=-n;y<=n;y++)s+=c(y);for(let y=0;y<h;y++){L[y*w+x]=s/(2*n+1);s+=c(y+n+1)-c(y-n)}}
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x,o=((y0+y)*S+x0+x)*4,hx=(B[y*w+(x+1)%w]-B[y*w+(x+w-1)%w])/(2*mu),hy=(B[min(h-1,y+1)*w+x]-B[max(0,y-1)*w+x])/(2*mv),l=1/sqrt(hx*hx+hy*hy+1),d=(B[i]-L[i])/.0026;
   I.data[o]=(.5-hx*l*.5)*255;I.data[o+1]=(.5+hy*l*.5)*255;I.data[o+2]=(.5+l*.5)*255;const g=128*(1+clamp(d,-1,1)*(d<0?.52:.3));J.data[o]=J.data[o+1]=J.data[o+2]=g;H[(y0+y)*S+x0+x]=B[i]}}
 cg.putImageData(I,0,0);ag.putImageData(J,0,0);const t=new THREE.CanvasTexture(C);t.keep=true;t.anisotropy=4;
 /* the same field, smoothed, for bending the mesh itself */
 const at=(k,u,v)=>{const r=RG[k],x=floor(((r[0]+((u%1+1)%1)*(r[2]-1))*q)),y=floor((r[1]+clamp(v,0,1)*(r[3]-1))*q);return H[y*S+x]};
 return folds.v={tex:t,ao:A,at}}

/* ---------- The printed kit ---------- */
function kitArt(k,num,name,fine){const key=['mx',k.jersey,k.pants,k.trim,k.lid,num,name,k.st,!!fine].join();let t=gears.get(key);if(t){gears.delete(key);gears.set(key,t);return t}
 const J=hx(k.jersey),Q=hx(k.trim),P=hx(k.pants),lj=lumi(k.jersey),D=lj>70?dim(k.jersey,.3):'#08090c',D2=lj>70?dim(k.jersey,.62):dim(0x3a3d46,.8),st=k.st??(k.jersey*7+k.pants*3+k.trim)%4,L=hx(k.lid),lq=lumi(k.lid)>120,LD=lq?'#17181c':'#d9d7d0',pq=k.pants==k.jersey?Q:J,pd=lumi(k.pants)>70?dim(k.pants,.36):'#090a0d',lab=lj>150&&k.num=='#ffffff'?'#17181b':k.num,ed=lumi(parseInt(lab.slice(1),16))>120?'#0c0d10':'#f3f1ea';
 const c=document.createElement('canvas');c.width=c.height=1024;const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,1024,1024);
 const reg=(r,f)=>{g.save();g.beginPath();g.rect(...r);g.clip();g.translate(r[0],r[1]);f(r[2],r[3]);g.restore()},poly=(c,p)=>{g.fillStyle=c;g.beginPath();p.forEach((q,i)=>q.length==4?g.quadraticCurveTo(...q):g[i?'lineTo':'moveTo'](...q));g.closePath();g.fill()},line=(c,w,p,dash)=>{g.strokeStyle=c;g.lineWidth=w;g.setLineDash(dash||[]);g.beginPath();p.forEach((q,i)=>g[i?'lineTo':'moveTo'](...q));g.stroke();g.setLineDash([])},
 say=(s,x,y,h,c,w,{sx=1.35,out=0,oc=ed,k:sk=0}={})=>{g.save();g.translate(x,y);g.transform(sx,0,-sk*sx,1,0,0);g.font='800 '+h+'px '+FONT;g.textAlign='center';g.textBaseline='middle';if(out){g.lineJoin='round';g.lineWidth=out;g.strokeStyle=oc;g.strokeText(s,0,h*.05,w/sx)}g.fillStyle=c;g.fillText(s,0,h*.05,w/sx);g.restore()},
 dots=(c,x0,y0,x1,y1,n,r0,r1)=>{g.fillStyle=c;for(let i=0;i<n;i++){const f=i/(n-1),x=lerp(x0,x1,f),r=lerp(r0,r1,f);for(let y=y0+(i%2)*6;y<y1;y+=12){g.beginPath();g.arc(x,y,r,0,TAU);g.fill()}}};
 // jersey: the half panel is mirrored about the front and the back
 reg(RG.torso,(w,h)=>{const bg=g.createLinearGradient(0,0,0,h);bg.addColorStop(0,dim(k.jersey,1.12));bg.addColorStop(1,dim(k.jersey,.84));g.fillStyle=bg;g.fillRect(0,0,w,h);
  for(const c0 of[0,512,1024])for(const m of[-1,1]){const q=(...a)=>a.map(p=>p.length==4?[c0+m*p[0]*256,p[1]*h,c0+m*p[2]*256,p[3]*h]:[c0+m*p[0]*256,p[1]*h]);
   if(st==0){poly(D,q([.30,1.02],[1.01,1.02],[1.01,.34],[.9,.36],[.66,.66]));poly(Q,q([.2,1.02],[.31,1.02],[.67,.66],[.91,.36],[1.01,.34],[1.01,.28],[.86,.3],[.59,.64]));poly(D2,q([.1,1.02],[.15,1.02],[.53,.64],[.8,.3],[1.01,.215],[1.01,.19],[.76,.29],[.48,.64]));for(let i=0;i<5;i++)poly(D2,q([.42+i*.12,1.02],[.45+i*.12,1.02],[.8+i*.09,.62],[.78+i*.09,.62]))}
   else if(st==1){poly(D,q([0,.74],[.55,.62,1.01,.42],[1.01,1.02],[0,1.02]));for(let i=0;i<3;i++)poly(i==1?D2:Q,q([0,.70-i*.07],[.55,.58-i*.07,1.01,.38-i*.07],[1.01,.41-i*.068],[.55,.61-i*.068,0,.735-i*.068]));for(let i=0;i<6;i++)line(D2,3,q([0,.8+i*.04],[.55,.71+i*.045],[1.01,.55+i*.06]))}
   else if(st==2){poly(D,q([.74,1.02],[1.01,1.02],[1.01,0],[.84,.14],[.66,.5]));for(let i=0;i<10;i++){g.fillStyle=D;const x=c0+m*(.72-i*.06)*256;for(let y=20+(i%2)*7;y<h;y+=14){g.beginPath();g.arc(x+m*(-.05*sin(y*.012))*256,y,7*(1-i/10.5),0,TAU);g.fill()}}poly(Q,q([.62,.5],[.8,.14],[.86,.14],[.68,.5],[.76,1.02],[.7,1.02]))}
   else{poly(D,q([0,1.02],[1.01,1.02],[1.01,.55],[.84,.72],[.7,.6],[.5,.79],[.3,.68],[.12,.84],[0,.76]));poly(Q,q([0,.76],[.12,.84],[.3,.68],[.5,.79],[.7,.6],[.84,.72],[1.01,.55],[1.01,.49],[.84,.66],[.7,.54],[.5,.73],[.3,.62],[.12,.78],[0,.7]));poly(D2,q([1.01,.12],[1.01,.4],[.86,.5],[.92,.28],[.8,.2]));poly(D2,q([.2,1.02],[.34,.86],[.46,1.02]));poly(D2,q([.6,1.02],[.72,.8],[.86,1.02]))}
   // vented side panel, yoke, hem
   for(let y=.36;y<.96;y+=.026)for(let i=0;i<4;i++){g.fillStyle='rgba(0,0,0,.34)';g.beginPath();g.arc(c0+m*(1-i*.024)*256,(y+(i%2)*.013)*h,2,0,TAU);g.fill()}
   poly(D,q([0,-.01],[1.01,-.01],[1.01,.1],[.62,.165],[.28,.11],[0,.105]));line(Q,4.5,q([0,.105],[.28,.11],[.62,.165],[1.01,.1]));
   line('rgba(0,0,0,.34)',2.5,q([1,.1],[1,1]));line('rgba(255,255,255,.14)',1.5,q([.985,.1],[.985,1]),[5,4]);line('rgba(0,0,0,.32)',2,q([0,.952],[1,.952]));line('rgba(255,255,255,.16)',1.5,q([0,.966],[1,.966]),[5,4])}
  say(num,512,h*.60,num.length>2?170:196,lab,330,{sx:1.4,out:16});if(name)say(name.toUpperCase().slice(0,14),512,h*.275,46,lab,300,{out:7});for(const x of[0,1024]){say('HOLESHOT',x,h*.33,60,lab,330,{out:8,k:.2});say('TORQ OIL',x,h*.47,28,lab,150,{out:4})}say('KNOBBY',512,h*.885,24,lab,120,{out:4})});
 reg(RG.arm,(w,h)=>{const q=(...a)=>a.map(p=>p.length==4?[p[0]*w,p[1]*h,p[2]*w,p[3]*h]:[p[0]*w,p[1]*h]);g.fillStyle=J;g.fillRect(0,0,w,h);
  if(st==1){poly(D,q([.0,.3],[1,.3],[1,.62],[0,.62]));poly(Q,q([0,.27],[1,.27],[1,.315],[0,.315]));poly(Q,q([0,.605],[1,.605],[1,.635],[0,.635]))}
  else if(st==2){poly(D,q([.33,-.02],[.67,-.02],[.7,.5],[.64,1.02],[.36,1.02],[.3,.5]));poly(Q,q([.27,-.02],[.33,-.02],[.3,.5],[.36,1.02],[.3,1.02],[.24,.5]));poly(Q,q([.73,-.02],[.67,-.02],[.7,.5],[.64,1.02],[.7,1.02],[.76,.5]))}
  else if(st==3){poly(D,q([0,.5],[.15,.38],[.3,.52],[.46,.36],[.6,.5],[.78,.38],[.9,.52],[1,.5],[1,1.02],[0,1.02]));poly(Q,q([0,.44],[.15,.32],[.3,.46],[.46,.3],[.6,.44],[.78,.32],[.9,.46],[1,.44],[1,.5],[.9,.52],[.78,.38],[.6,.5],[.46,.36],[.3,.52],[.15,.38],[0,.5]))}
  else{poly(D,q([.3,.5],[.5,.06],[.7,.5],[.64,.86],[.5,.95],[.36,.86]));poly(Q,q([.21,.5],[.5,-.05],[.79,.5],[.72,.86],[.5,1.0],[.28,.86],[.21,.5],[.3,.5],[.36,.86],[.5,.95],[.64,.86],[.7,.5],[.5,.06],[.3,.5]))}
  // ribbed elbow, knitted cuff, shoulder seam
  poly('rgba(8,9,12,.55)',q([.18,.46],[.46,.44],[.47,.64],[.2,.66]));for(let i=0;i<7;i++)line('rgba(255,255,255,.07)',2,q([.19,.475+i*.028],[.46,.455+i*.028]));
  g.fillStyle=D;g.fillRect(0,h*.925,w,h);line(Q,4,q([0,.92],[1,.92]));for(let i=0;i<48;i++)line('rgba(255,255,255,.05)',2,q([i/48,.93],[i/48,1]));line('rgba(0,0,0,.36)',3,q([0,.10],[1,.10]));line('rgba(255,255,255,.14)',1.5,q([0,.115],[1,.115]),[5,4])});
 reg(RG.leg,(w,h)=>{const q=(...a)=>a.map(p=>p.length==4?[p[0]*w,p[1]*h,p[2]*w,p[3]*h]:[p[0]*w,p[1]*h]);g.fillStyle=P;g.fillRect(0,0,w,h);
  poly(pd,q([.26,-.02],[.6,-.02],[.74,.36,.7,.56],[.62,.62],[.5,.5,.38,.44],[.3,.26]));poly(pq,q([.6,-.02],[.68,-.02],[.83,.36,.77,.62],[.62,.62],[.7,.56],[.74,.36,.6,-.02]));poly(pq,q([.38,.44],[.5,.5,.62,.62],[.6,.68],[.48,.57,.34,.5]));
  // knee cup, grip suede inside, stretch panels behind
  poly(pd,q([.6,.6],[.9,.6],[.93,.74],[.88,.92],[.62,.92],[.57,.76]));for(let i=0;i<8;i++)line('rgba(255,255,255,.085)',2.5,q([.585,.635+i*.036],[.915,.635+i*.036]));poly(pq,q([.63,.755],[.75,.70],[.87,.755],[.87,.79],[.75,.735],[.63,.79]));
  for(const[a,b]of[[0,.13],[.87,1]]){g.fillStyle='rgba(14,14,17,.86)';g.fillRect(w*a,h*.4,w*(b-a),h*.62);line('rgba(255,255,255,.17)',1.5,q([a||b,.4],[a||b,1]),[5,4])}
  for(let i=0;i<9;i++){line('rgba(0,0,0,.36)',3,q([.14,.03+i*.026],[.3,.03+i*.026]));line('rgba(0,0,0,.34)',3,q([.15,.6+i*.028],[.4,.6+i*.028]))}
  line('rgba(0,0,0,.34)',2.5,q([.5,.62],[.5,1]));line('rgba(255,255,255,.13)',1.5,q([.51,.62],[.51,1]),[5,4])});
 reg(RG.seat,(w,h)=>{g.fillStyle=P;g.fillRect(0,0,w,h);g.fillStyle=pd;g.fillRect(w*.3,0,w*.4,h);for(let i=0;i<8;i++)line('rgba(255,255,255,.06)',2,[[w*.3,h*(.1+i*.1)],[w*.7,h*(.1+i*.1)]]);line(pq,5,[[w*.29,0],[w*.29,h]]);line(pq,5,[[w*.71,0],[w*.71,h]]);line('rgba(0,0,0,.4)',3,[[w*.5,0],[w*.5,h]])});
 // helmet: the middle is the back, both ends the front
 reg(RG.lid,(w,h)=>{g.fillStyle=L;g.fillRect(0,0,w,h);for(const m of[-1,1]){const q=(...a)=>a.map(([x,y])=>[512+m*x*512,y*h]);poly(LD,q([0,.7],[.26,.58],[.55,.4],[.9,.3],[1,.3],[1,.48],[.86,.5],[.6,.6],[.32,.8],[0,.93]));poly(Q,q([0,.6],[.26,.49],[.55,.31],[.95,.2],[1,.2],[1,.265],[.9,.265],[.56,.37],[.27,.545],[0,.66]));poly(pq==L?D2:pq,q([.1,1],[.34,.84],[.62,.64],[.86,.54],[.82,.66],[.62,.76],[.36,.94],[.26,1.02]));poly(Q,q([.0,0],[.1,0],[.13,.38],[.0,.42]));poly(LD,q([.0,0],[.055,0],[.075,.38],[.0,.42]))}
  say('HOLESHOT',512,h*.8,26,lq?'#f3f1ea':'#17181c',150)});
 // creases sink into the print
 const f=folds();g.globalCompositeOperation='hard-light';g.drawImage(f.ao,0,0,1024,1024);g.globalCompositeOperation='source-over';
 let o=c;if(!fine){o=document.createElement('canvas');o.width=o.height=512;o.getContext('2d').drawImage(c,0,0,512,512);c.width=c.height=0}
 t=new THREE.CanvasTexture(o);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;t.keep=true;gears.set(key,t);if(gears.size>20){const[k0,z]=gears.entries().next().value;gears.delete(k0);z.dispose()}return t}

/* ---------- Building the surface ---------- */
class Body{
 constructor(){for(const k of['p','n','u','c','r','i','b','w','f'])this[k]=[]}
 /* st: [distance along the path, half width towards: the middle of the print, its three-quarter line, the back, the quarter line] */
 tube(o){const S=cutN(o.seg||24,8),sub=cutN(o.sub||4,1),st=o.st,e=o.pow||1,sg=(v,k)=>sign(v)*abs(v)**k,R=[],F=folds(),rg=o.reg&&RG[o.reg],col=new THREE.Color(o.col??CC),rm=RM[o.col??CC]||[.34,0],b0=this.p.length/3;
  for(let i=0;i<st.length-1;i++)for(let k=0;k<sub;k++){const t=k/sub,a=st[max(0,i-1)],b=st[i],c=st[i+1],d=st[min(st.length-1,i+2)];R.push(b.map((_,j)=>j?.5*(2*b[j]+(c[j]-a[j])*t+(2*a[j]-5*b[j]+4*c[j]-d[j])*t*t+(3*b[j]-a[j]-3*c[j]+d[j])*t**3):lerp(b[0],c[0],t)))}R.push(st[st.length-1]);
  const t0=st[0][0],t1=st[st.length-1][0],C=R.map(q=>o.path(q[0])),G=[];let hd=1;
  R.forEach((q,i)=>{const T=C[min(R.length-1,i+1)].clone().sub(C[max(0,i-1)]).normalize(),M=o.mid.clone(),Q=o.qua.clone();M.addScaledVector(T,-M.dot(T)).normalize();Q.addScaledVector(T,-Q.dot(T));Q.addScaledVector(M,-Q.dot(M)).normalize();hd=sign(M.clone().cross(Q).dot(T));const v=(q[0]-t0)/(t1-t0),ring=[];
   for(let s=0;s<=S;s++){const u=s/S,f=(u-.5)*TAU,cw=sg(cos(f),e),sw=sg(sin(f),e),k=o.reg&&!o.flat?F.at(o.reg,u,v)*(o.amp??1):0,p=C[i].clone().addScaledVector(M,cw*(cw>0?q[1]:q[3])).addScaledVector(Q,sw*(sw>0?q[2]:q[4])).addScaledVector(M,cos(f)*k).addScaledVector(Q,sin(f)*k);ring.push(p)}
   G.push(ring)});
  R.forEach((q,i)=>{const v=(q[0]-t0)/(t1-t0),W=o.w(q[0]),ws=Object.entries(W).filter(a=>a[1]>.001).sort((a,b)=>b[1]-a[1]).slice(0,4),tot=ws.reduce((a,b)=>a+b[1],0);
   for(let s=0;s<=S;s++){const u=s/S,P=G[i][s],a=G[i][s==S?1:s+1],b=G[i][s==0?S-1:s-1],c=G[min(R.length-1,i+1)][s],d=G[max(0,i-1)][s],n=a.clone().sub(b).cross(c.clone().sub(d)).multiplyScalar(hd).normalize();
    this.p.push(P.x,P.y,P.z);this.n.push(n.x,n.y,n.z);this.c.push(col.r,col.g,col.b);this.r.push(rm[0],rm[1]);rg?this.u.push((rg[0]+2+u*(rg[2]-4))/1024,1-(rg[1]+2+v*(rg[3]-4))/1024):this.u.push(...PRW);for(let k=0;k<4;k++){this.b.push(ws[k]?BX[ws[k][0]]:0);this.w.push(ws[k]?ws[k][1]/tot:0)}this.f.push(o.fl?o.fl(u,v):0);
    if(i<R.length-1&&s<S){const A=b0+i*(S+1)+s,B=A+1,D=A+S+1,E=D+1;hd>0?this.i.push(A,B,D,B,E,D):this.i.push(A,D,B,B,D,E)}}});
  return this}
 /* anything stiff: made with the ordinary part builder in the bone's own frame */
 rigid(bone,f){const p=new Part();p.u=[];f(p);const M=REST[bone],b=BX[bone],b0=this.p.length/3,q=V(),N=new THREE.Matrix3().setFromMatrix4(M);for(let i=0;i<p.p.length;i+=3){q.set(p.p[i],p.p[i+1],p.p[i+2]).applyMatrix4(M);this.p.push(q.x,q.y,q.z);q.set(p.n[i],p.n[i+1],p.n[i+2]).applyMatrix3(N);this.n.push(q.x,q.y,q.z);this.i.push(b0+i/3);this.b.push(b,0,0,0);this.w.push(1,0,0,0);this.f.push(0)}for(const[a,c]of[['c',p.c],['r',p.r],['u',p.u]])for(const v of c)this[a].push(v);return this}
 mesh(mat,sk){const g=new THREE.BufferGeometry();for(const[n,a,s]of[['position',this.p,3],['normal',this.n,3],['uv',this.u,2],['color',this.c,3],['rm',this.r,2],['skinWeight',this.w,4],['fl',this.f,1]])g.setAttribute(n,new THREE.Float32BufferAttribute(a,s));g.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(this.b,4));g.setIndex(this.i);const m=new THREE.SkinnedMesh(g,mat);m.bind(sk,new THREE.Matrix4());m.boundingSphere=new THREE.Sphere(V(0,.3,0),1.6);m.castShadow=m.receiveShadow=true;m.customDepthMaterial=Body.dep??=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking});return m}}
/* any sheet given by a formula */
const gridOn=(p,f,N,K,col)=>{N=cutN(N,4);K=cutN(K,2);const P=[],I=[];for(let i=0;i<=N;i++)for(let j=0;j<=K;j++){P.push(...f(i/N,j/K));if(i<N&&j<K){const c=i*(K+1)+j;I.push(c,c+1,c+K+1,c+1,c+K+2,c+K+1)}}p.tri(P,I,col)};

function helmetOn(p,k){const L=k.lid,Q=k.trim,VZ=lumi(L)>200?k.jersey:L,fine=LOD>.4;fin(0x101114,.35,0);
 p.reg=RG.lid;p.wide=true;p.tex=(x,y,z)=>[atan2(z,-x-.02)/TAU+.5,clamp((.138-y)/.28,.004,.996)];
 p.loft([[-.142,-.032,0,.084,.08],[-.124,-.032,0,.108,.099],[-.085,-.028,0,.124,.112],[-.035,-.021,0,.137,.1205],[.02,-.019,0,.142,.1225],[.065,-.024,0,.134,.114],[.1,-.03,0,.112,.095],[.126,-.036,0,.076,.064],[.138,-.04,0,.034,.03]],CG,{pow:.93,seg:40,sub:5});p.tex=null;p.wide=false;
 // tail spoiler, moulded ridges and vents at the back
 p.loft([[-.212,.018,.004,.034,.012],[-.196,.026,.01,.06,.014],[-.165,.04,.017,.084,.018],[-.11,.056,.02,.1,.02],[-.05,.066,.014,.1,.02]],L,{axis:'x',pow:.7,seg:22});
 for(const z of[-1,1]){p.pipe([[.075,.052,z*.103,.004],[.02,.074,z*.107,.0085],[-.06,.08,z*.1,.01],[-.13,.068,z*.074,.009],[-.172,.05,z*.04,.004]],L,8);
  if(fine){p.box(V(-.163,.052,z*.036),.03,.012,.034,M_.bk,.62);p.box(V(-.166,-.052,z*.04),.016,.026,.03,M_.bk,-.12);p.box(V(-.02,.1,z*.055),.05,.012,.016,M_.bk,.16,0)}
  p.cyl(V(-.004,.052,z*.118),V(-.004,.053,z*.1295),.014,.012,M_.al,12)}
 // chin bar swept round from cheek to cheek
 {const c=new THREE.CatmullRomCurve3([[-.07,-.062,-.106],[-.02,-.07,-.119],[.05,-.08,-.116],[.115,-.091,-.092],[.164,-.1,-.052],[.186,-.103,0],[.164,-.1,.052],[.115,-.091,.092],[.05,-.08,.116],[-.02,-.07,.119],[-.07,-.062,.106]].map(q=>V(...q))),n=cutN(34,14),S=cutN(12,8),P=[],I=[];for(let i=0;i<=n;i++){const t=i/n,o=c.getPoint(t),d=c.getTangent(t),s=V(0,1,0).cross(d).normalize(),m=1-abs(t*2-1),hh=lerp(.044,.03,smooth(.3,1,m)),w=lerp(.011,.017,smooth(.3,1,m));for(let j=0;j<S;j++){const a=j/S*TAU,cc=sign(cos(a))*abs(cos(a))**.5,ss=sign(sin(a))*abs(sin(a))**.5;P.push(o.x+s.x*cc*w,o.y+ss*hh,o.z+s.z*cc*w);if(i<n){const A=i*S+j,B=i*S+(j+1)%S;I.push(A,B,A+S,B,B+S,A+S)}}}p.tri(P,I,L)}
 p.loft([[-.135,.006,0,.13,.104],[-.118,.012,0,.142,.108],[-.104,.012,0,.14,.105]],0x101114,{seg:28,sub:1,pow:.9});
 if(fine){for(const z of[-1,1]){for(let i=0;i<3;i++)p.box(V(.112+i*.021,-.094-i*.003,z*(.111-i*.019)),.011,.03,.012,M_.bk,.25,z*(.55+i*.1));p.box(V(.03,-.052,z*.1275),.1,.013,.006,Q,-.14,z*-.02)}p.box(V(.2,-.104,0),.012,.022,.056,M_.bk);p.box(V(.2045,-.104,0),.008,.005,.05,Q)}
 // eye port, goggles, strap
 const el=(a,r,h,d)=>{const z=sin(a)*.1235*r,x=-.019+cos(a)*.143*r+d;return[x,h,z]};
 gridOn(p,(u,v)=>{const a=lerp(-1.12,1.12,u),y=lerp(-.066,.062,v);return el(a,1.012,y,.002)},22,4,0x101114);
 gridOn(p,(u,v)=>{const a=lerp(-.98,.98,u),e=1-abs(u*2-1)**5,b=sin(PI*v);return el(a,1.05+.05*b*e,lerp(-.056,.05,v)*(.72+.28*e),.004)},24,6,Q);
 gridOn(p,(u,v)=>{const a=lerp(-.84,.84,u),e=1-abs(u*2-1)**5,b=sin(PI*v);return el(a,1.09+.05*b*e,lerp(-.044,.039,v)*(.7+.3*e),.006)},24,6,M_.lens);
 if(fine)gridOn(p,(u,v)=>{const a=lerp(-.26,.26,u);return el(a,1.07+.1*v,lerp(-.052,-.078,v)*(1-.2*abs(u*2-1)),.006)},8,3,0x101114);
 gridOn(p,(u,v)=>{const a=lerp(1.0,TAU-1.0,u);return el(a,1.028,lerp(-.024,.02,v)-.004*cos(a),0)},34,1,Q);gridOn(p,(u,v)=>{const a=lerp(1.0,TAU-1.0,u);return el(a,1.034,lerp(-.013,.009,v)-.004*cos(a),0)},34,1,M_.bk);
 // peak: arched, narrower at the tip, black underneath, held by two arms
 const pk=(u,v,d)=>{const t=v*2-1,s=u,w=lerp(lerp(.09,.103,smooth(0,.35,s)),.058,smooth(.5,1,s)**1.3),x=lerp(.052,.292,s)-.03*t*t*s,y=.119+.03*sin(s*1.75)-.022*s-(.03+.01*s)*abs(t)**2.4+(abs(t)<.2?.0035:0)-d;return[x,y,t*w]};
 gridOn(p,(u,v)=>pk(u,v,0),18,16,VZ);gridOn(p,(u,v)=>pk(u,v,.0055),12,10,0x101114);for(const v0 of[0,1])gridOn(p,(u,v)=>pk(u,v0,v*.0055),14,1,VZ);gridOn(p,(u,v)=>pk(1,u,v*.0055),12,1,VZ);
 gridOn(p,(u,v)=>{const q=pk(lerp(.12,.97,u),lerp(.405,.595,v),-.0012);return q},12,3,Q);
 for(const z of[-1,1]){gridOn(p,(u,v)=>{const q=pk(lerp(.42,.74,u),.5+z*lerp(.2,.29,v),-.0012);return q},5,2,M_.bk);p.pipe([[.07,.104,z*.09,.008],[.035,.08,z*.112,.0075],[-.004,.054,z*.1235,.009]],VZ,8)}}
function gloveOn(p,k,o){const i=-o,B=M_.glove,J=lumi(k.jersey)<40?k.trim:k.jersey,m=LOD>.35;
 p.loft([[-.116,.012,.0265,.034,0],[-.1,.013,.0275,.035,0],[-.082,.016,.024,.032,0]],k.trim,{axis:'x',pow:.85,seg:16,sub:1});
 p.loft([[-.09,.016,.022,.030,0],[-.06,.021,.0225,.037,0],[-.025,.029,.02,.043,0],[.012,.034,.0165,.0455,0],[.036,.026,.012,.044,0]],B,{axis:'x',pow:.75,seg:16});p.loft([[-.062,.0405,.004,.024,.004],[-.02,.047,.0045,.032,.005],[.018,.0465,.0045,.036,.005],[.032,.041,.002,.03,.004]],J,{axis:'x',pow:.7,seg:12,sub:2});
 for(let q=0;q<4;q++){const z=(q-1.5)*.0212*o,ix=q==0;if(m)p.ball(V(.03,.0345,z),.0122,B,1.25,.95,.86);
  if(ix){p.cyl(V(.03,.033,z),V(.07,.026,z),.0112,.0106,B,8);p.cyl(V(.07,.026,z),V(.09,.007,z),.0106,.009,B,8);p.ball(V(.09,.007,z),.009,B)}
  else{p.cyl(V(.032,.031,z),V(.046,.004,z),.0115,.011,B,8);p.cyl(V(.046,.004,z),V(.034,-.022,z),.011,.0104,B,8);p.cyl(V(.034,-.022,z),V(.006,-.026,z),.0104,.0092,B,8);if(m)p.box(V(.0445,.0215,z),.004,.018,.013,k.trim,-.45)}}
 p.cyl(V(-.034,.006,i*.04),V(-.004,-.022,i*.036),.0135,.012,B,8);p.cyl(V(-.004,-.022,i*.036),V(.022,-.019,i*.024),.012,.0098,B,8)}
function bootOn(sh,ft,k,o){const s=-o,m=LOD>.4,W=k.boot??(lumi(k.pants)>150?0x1d1e22:0xe6e6e3),dk=lumi(W)<80,D=dk?0x2b2d33:M_.bootD,A=k.trim==0xffffff||k.trim==0xf0f0ee||k.trim==0xe9e7e1?(dk?0xe6e6e3:lumi(k.jersey)>30?k.jersey:0x3a63c8):k.trim;RM[W]??=[.46,0];RM[D]??=[.62,0];RM[A]??=[.4,0];
 sh(p=>{p.loft([[.115,0,0,.082,.078],[.13,-.002,0,.086,.081],[.18,-.006,0,.083,.078],[.24,-.004,0,.078,.071],[.3,.0,0,.071,.063],[.35,.006,0,.067,.058],[.395,.012,0,.069,.057],[.432,.016,0,.062,.05]],(x,y,z)=>y<.148?D:x<-.036&&y>.18&&y<.39?D:z*s<-.045&&y>.19&&y<.36?D:W,{pow:.8,seg:24});
  p.loft([[.138,.054,0,.034,.05],[.19,.058,0,.033,.057],[.27,.055,0,.028,.05],[.34,.053,0,.02,.036]],A,{pow:.62,seg:18});p.loft([[.16,.064,0,.03,.03],[.21,.067,0,.029,.034],[.27,.062,0,.025,.03],[.315,.058,0,.02,.02]],W,{pow:.6,seg:14});
  if(m)for(const[y,x]of[[.168,.004],[.232,.004],[.296,.008],[.36,.016]]){p.box(V(x,y,s*.073-(y>.25?s*.009:0)-(y>.33?s*.006:0)),.098,.02,.013,D,.1);p.box(V(x+.026,y+.003,s*.083-(y>.25?s*.009:0)-(y>.33?s*.006:0)),.03,.025,.009,M_.al,.1);p.box(V(x-.03,y-.003,s*.081-(y>.25?s*.009:0)-(y>.33?s*.006:0)),.022,.015,.007,A,.1)}});
 ft(p=>{const S=-s;p.loft([[-.09,-.064,.03,.029,0],[-.072,-.056,.046,.041,0],[-.03,-.05,.056,.045,0],[.02,-.052,.051,.045,0],[.07,-.062,.04,.048,0],[.125,-.069,.031,.051,0],[.175,-.074,.024,.047,0],[.205,-.078,.016,.033,0],[.214,-.08,.008,.016,0]],W,{axis:'x',pow:.78,seg:20});
  p.loft([[-.096,-.099,.0105,.034,0],[-.04,-.1,.0105,.043,0],[.05,-.1,.0105,.048,0],[.13,-.0985,.0105,.052,0],[.195,-.0935,.0095,.038,0],[.217,-.089,.006,.018,0]],D,{axis:'x',pow:.55,seg:16});p.loft([[.128,-.069,.034,.0525,0],[.172,-.0735,.0275,.049,0],[.205,-.0785,.0185,.035,0],[.218,-.081,.0085,.016,0]],D,{axis:'x',pow:.7,seg:18});
  for(const z of[-1,1])p.cyl(V(0,-.008,z*.044),V(0,-.008,z*.062),.027,.024,z==S?A:D,16);p.loft([[-.098,-.07,.026,.026,0],[-.082,-.062,.036,.04,0],[-.06,-.06,.036,.0455,0]],D,{axis:'x',pow:.7,seg:14});
  if(m){p.box(V(.052,-.05,S*.047),.05,.024,.012,D,-.32);p.box(V(.07,-.049,S*.054),.028,.024,.009,M_.al,-.32);p.box(V(.05,-.022,0),.05,.014,.066,D,-.36);for(let i=0;i<7;i++)p.box(V(-.075+i*.045,-.111,0),.016,.006,.07,D)}})}

let WIND=null;
function buildRider(k,num,name=''){
 const g=new THREE.Group(),r={g,mx:1,wnd:{value:new THREE.Vector2(0,0)}},own=LOD>.55&&!TOUCH,mt=coat(gloss({vertexColors:true,map:kitArt(k,num,name,own),normalMap:folds().tex,normalScale:new THREE.Vector2(1.6,1.6),side:THREE.DoubleSide,envMapIntensity:.8}),true);
 {const old=mt.onBeforeCompile,key=mt.customProgramCacheKey;mt.customProgramCacheKey=()=>'rider'+key();mt.onBeforeCompile=s=>{old(s);s.uniforms.wnd=r.wnd;s.vertexShader=s.vertexShader.replace('void main() {','attribute float fl;uniform vec2 wnd;\nvoid main() {').replace('#include <begin_vertex>','#include <begin_vertex>\n transformed+=objectNormal*fl*wnd.x*(sin(position.y*41.+wnd.y+position.z*23.)+.6*sin(position.y*77.-wnd.y*1.7+position.x*31.));')}}
 const bones=BN.map(()=>{const b=new THREE.Bone();b.matrixAutoUpdate=false;g.add(b);return b}),sk=new THREE.Skeleton(bones,BN.map(n=>REST[n].clone().invert()));r.bn=bones;r.sk=sk;
 const T=new Body(),A=new Body(),y_=V(0,1,0);
 // jersey body
 const S1=t=>smooth(0,1,t),wt=t=>{const a=S1((t+.01)/.12),c=S1((t-.13)/.13),n=S1((t-.455)/.06)*.55;return{pel:1-a,bel:a*(1-c),che:c*(1-n),nek:c*n}};
 T.tube({reg:'torso',path:t=>V(.004,-t,0),mid:V(-1,0,0),qua:V(0,0,1),pow:.92,seg:44,sub:3,amp:1.25,w:t=>wt(-t),fl:(u,v)=>(.25+.75*smooth(.45,1,v))*(.6+.4*abs(sin(u*TAU))),
  st:[[-.512,.064,.072,.066,.072],[-.494,.071,.082,.072,.082],[-.474,.084,.116,.083,.116],[-.45,.102,.162,.1,.162],[-.42,.12,.196,.12,.196],[-.38,.137,.203,.138,.203],[-.32,.146,.195,.148,.195],[-.25,.142,.183,.146,.183],[-.17,.133,.168,.134,.168],[-.09,.133,.162,.127,.162],[-.02,.149,.175,.13,.175],[.04,.163,.187,.128,.187],[.085,.166,.189,.122,.189]]});
 // hips of the pants
 T.tube({reg:'seat',path:t=>V(-.006,-t,0),mid:V(-1,0,0),qua:V(0,0,1),pow:.95,seg:28,sub:3,w:t=>{const a=S1((-t+.01)/.12);return{pel:1-a*.8,bel:a*.8}},st:[[-.03,.1,.13,.1,.13],[-.005,.118,.147,.106,.147],[.03,.134,.158,.106,.158],[.06,.146,.166,.1,.166],[.1,.138,.158,.088,.158],[.135,.104,.118,.066,.118],[.156,.045,.06,.035,.06]]});
 T.tube({path:t=>V(.006+t*.02,.46+t,0),mid:V(-1,0,0),qua:V(0,0,1),col:M_.glove,seg:16,sub:2,w:t=>{const a=S1(t/.1);return{che:1-a,nek:a}},st:[[0,.058,.062,.058,.062],[.05,.054,.058,.054,.058],[.1,.054,.056,.054,.056],[.16,.05,.052,.05,.052]]});
 // neck brace
 if(LOD>.24)T.rigid('che',p=>{const y=.222,R=new THREE.Matrix4().makeRotationX(PI/2).multiply(new THREE.Matrix4().makeScale(1,1.2,.62));R.premultiply(new THREE.Matrix4().makeRotationZ(-.16)).setPosition(-.002,y,0);p.add(new THREE.TorusGeometry(.094,.027,cutN(9,5),cutN(28,12)),M_.bk,R);p.loft([[y-.085,-.149,0,.004,.016],[y-.055,-.145,0,.008,.022],[y-.015,-.126,0,.011,.03],[y+.012,-.1,0,.01,.03]],M_.bk,{pow:.6,seg:12});p.loft([[y-.075,.139,0,.005,.026],[y-.04,.128,0,.009,.034],[y-.006,.102,0,.011,.034]],M_.bk,{pow:.6,seg:12});0});
 T.rigid('hed',p=>helmetOn(p,k));
 // arms and legs
 const bent=(a,L,c)=>t=>{const[P,d,E,f]=a,at=q=>q<L?P.clone().addScaledVector(d,q):E.clone().addScaledVector(f,q-L);if(abs(t-L)>=c)return at(t);const A=at(L-c),B=at(L+c),s=(t-L+c)/(2*c);return A.multiplyScalar((1-s)**2).addScaledVector(E,2*s*(1-s)).addScaledVector(B,s*s)};
 for(const[s,o]of[['R',1],['L',-1]]){
  const L=LN.ua;A.tube({reg:'arm',path:bent(REST['arm'+s],L,.07),mid:V(-.2,.35,1*o),qua:V(1,.3,0),seg:22,sub:3,amp:1.2,fl:(u,v)=>(.3+.7*sin(PI*clamp(v*1.1,0,1)))*.8,w:t=>{const a=S1((t+.055)/.13),e=S1((t-L+.075)/.15);return{che:1-a,['ua'+s]:a*(1-e),['fa'+s]:a*e}},
   st:[[-.075,.04,.05,.04,.05],[-.05,.062,.066,.05,.062],[-.01,.074,.075,.056,.072],[.045,.074,.073,.058,.071],[.11,.069,.067,.058,.066],[.18,.066,.063,.058,.064],[.24,.066,.062,.06,.067],[.3,.069,.062,.058,.072],[.36,.067,.063,.057,.069],[.43,.061,.059,.054,.061],[.49,.054,.052,.049,.053],[.53,.044,.044,.042,.044],[.55,.041,.041,.04,.041]]});
  A.rigid('ha'+s,p=>gloveOn(p,k,o));
  const N=LN.th;A.tube({reg:'leg',path:bent(REST['leg'+s],N,.08),mid:V(0,0,1*o),qua:V(1,.35,0),seg:24,sub:3,amp:1.15,fl:(u,v)=>.35*sin(PI*v),w:t=>{const a=S1((t+.075)/.17),e=S1((t-N+.085)/.17);return{pel:1-a,['th'+s]:a*(1-e),['sh'+s]:a*e}},
   st:[[-.06,.07,.072,.05,.09],[-.02,.098,.095,.07,.116],[.04,.11,.106,.084,.124],[.12,.108,.106,.086,.114],[.22,.098,.1,.083,.099],[.31,.091,.097,.081,.087],[.38,.093,.106,.085,.08],[.44,.096,.113,.088,.079],[.5,.092,.107,.084,.079],[.545,.086,.094,.079,.084],[.58,.082,.084,.076,.086],[.62,.07,.07,.064,.074]]});
  bootOn(f=>A.rigid('sh'+s,f),f=>A.rigid('ft'+s,f),k,o)}
 r.trunk=T.mesh(mt,sk);r.limbs=A.mesh(mt,sk);g.add(r.trunk,r.limbs);BN.forEach((n,i)=>bones[i].matrix.copy(REST[n]));return r}

/* ---------- Moving the rider. Hips and chest are weights on springs: the bike moves underneath them ---------- */
const rt=[...Array(30)].map(()=>new THREE.Vector3()),rq=[...Array(5)].map(()=>new THREE.Quaternion()),rE=new THREE.Euler(),rM=[new THREE.Matrix4(),new THREE.Matrix4(),new THREE.Matrix4()];
/* two bones from a towards b, bending towards the pole. sets both bones, leaves the reached end in e */
function ik(r,n1,n2,a,b,l1,l2,pole,e){const d=rt[20].copy(b).sub(a),D=clamp(d.length(),.14,(l1+l2)*.997);d.normalize();const k=(D*D+l1*l1-l2*l2)/(2*D),h=sqrt(max(0,l1*l1-k*k)),q=rt[21].copy(pole).addScaledVector(d,-pole.dot(d)).normalize(),z=rt[22].crossVectors(q,d),j=rt[23].copy(a).addScaledVector(d,k).addScaledVector(q,h);e.copy(a).addScaledVector(d,D);
 frm(r.bn[BX[n1]].matrix,a,rt[24].copy(j).sub(a),z);frm(r.bn[BX[n2]].matrix,j,rt[24].copy(e).sub(j),z)}
/* a body bone from its up direction and roughly where its front is */
const trunkB=(m,o,up,f)=>{_u2.copy(up).normalize();_u3.crossVectors(f,_u2).normalize();_u1.crossVectors(_u2,_u3);return m.makeBasis(_u1,_u2,_u3).setPosition(o)};
const tip=(o,v,a)=>o.set(v.x*cos(a)-v.y*sin(a),v.x*sin(a)+v.y*cos(a),v.z);
const cap=(v,m)=>{const l=v.length();return l>m?v.multiplyScalar(m/l):v};
/* small habits, so no two riders look alike */
/* tricks, fully out. sd is the side the rider steers to. feet: a point to swing through, where the foot ends, toes up or down, toes in or out */
const POSE={
 // no hands: knees squeeze the bike, chest up, arms wide open
 1:{hip:s=>[-.24,.33,0],che:s=>[-.1,.73,0],hand:z=>[-.22,.98,z*.74]},
 // leg over: one leg swings behind the seat and out on the other side
 2:{hip:s=>[-.36,.43,s*.13],che:s=>[-.07,.70,s*.2],foot:(z,s)=>z==s?null:[[-1.04,.56,s*-.02],[-.66,-.1,s*.62],-.5,-s*.9]},
 // heel clicker: both boots round the outside of the arms until the heels meet in front of the bars
 3:{hip:s=>[-.45,.29,0],che:s=>[-.14,.56,0],foot:(z,s)=>[[-.02,.02,z*.8],[.25,.63,z*.07],1.15,z*.75],knee:z=>[-.2,.35,z*1.5],elb:1},
 // full stretch: hands on the bars, everything else out behind
 4:{hip:s=>[-.5,.62,0],che:s=>[-.096,.507,0],foot:(z,s)=>[[-.72,-.02,z*.34],[-1.31,.8,z*.1],-2.05,0],knee:z=>[-.1,-1,z*.25]}};
const HABIT=[[0,0,0],[.03,-.05,.1],[-.02,.05,-.1],[.02,.07,.05],[-.035,-.07,.16],[.01,.03,-.16],[.04,0,.08],[-.01,-.04,-.05]];
function ridePose(k,b,dt,fp){const r=k.rd,s=k.ps??={S:0,G:0,B:0,ln:0,pt:0};r.g.visible=true;
 if(b.crash&&b.body)return tumble(k,b,dt,s);
 if(r.g.parent!==k.tilt)k.tilt.add(r.g);if(s.rag||r.loose){s.rag=null;s.ok=false;r.loose=false;r.g.position.set(0,0,0);r.g.rotation.set(0,0,0);for(const m of[r.trunk,r.limbs])m.boundingSphere.center.set(0,.3,0)}
 const E=n=>1-Math.exp(-n*dt),h=min(dt,.034),v=abs(b.vf||0),hb=HABIT[(b.id||0)%8],A=k.air,on=1-A,gnd=A<.5,ev=!!k.b.ev,phi=b.phi||0,sl=clamp(b.th||0,-.75,.75);
 s.G+=((b.in?.g||0)-s.G)*E(9);s.B+=(max(b.in?.b||0,(b.in?.rb||0)*.7)*smooth(2,7,v)-s.B)*E(8);s.ln+=((b.lean||0)-s.ln)*E(8);s.pt=(s.pt+dt*(15+v*1.7))%6283;
 const G=s.G,B=s.B,ln=s.ln,fw=max(0,ln),bk=max(0,-ln),far=b.ti!=null&&T?.jy,J=q=>T.jy[(b.ti+round(q/T.ds))%T.M],hop=far&&v>7&&(J(3)>.3||J(v*.45)>.3||J(v*.8)>.3)?1:0;
 // up on the pegs over jumps, bumps and braking; down on the seat for slow bends, and still seated while driving out of them
 const want=gnd?clamp(max(smooth(.24,.5,abs(phi))*smooth(21,14,v)*(1-hop),smooth(5,1.6,v),G>.5&&v<13&&!hop?s.S*.97:0)*(1-.85*B),0,1):0;s.S+=(want-s.S)*E(want>s.S?5:6.5);
 const S=s.S,idl=k.idl||0,seat=ev?.205:.268;
 // the eyes go to where the track goes
 const eye=far&&v>3?wrap(trackDir(b.ti,5+v*.75)-b.psi):0;k.eye=lerp(k.eye||0,abs(eye)<1.5?clamp(eye,-.8,.8):0,E(5));
 const breathe=sin(time*1.7+(b.id||0)*2)*.004*smooth(6,0,v),fast=smooth(10,24,v);
 const hip=rt[0].set(lerp(-.372+.17*sl*on+.10*ln-.13*B+.035*G+.02*fast+hb[0],-.135+.06*ln-.05*B+.05*G*smooth(14,3,v),S),lerp(.405-.035*B-.055*bk*on-.03*fw-.02*fast*on+.03*A,seat,S)+breathe,-phi*(lerp(.16,.07,S)*on+.12*A)-.05*idl),
  al=clamp(lerp(.76-.11*G+.05*B-.17*fw+.17*bk-.12*fast+hb[1],1.1-.2*G*smooth(14,3,v)-.12*fw+.16*bk+hb[1]*.6,S)-.5*sl*lerp(1,.6,A),.3,1.4),be=-phi*(lerp(.42,.36,S)*on+.5*A),
  che=rt[1].set(cos(al),sin(al)*cos(be),sin(al)*sin(be)).multiplyScalar(.42).add(hip);
 // the bike throws the two weights about, the legs and back pull them home
 k.root.updateMatrix();k.tilt.updateMatrix();const W=rM[0].multiplyMatrices(k.root.matrix,k.tilt.matrix),qW=rq[0].copy(k.root.quaternion).multiply(k.tilt.quaternion),qI=rq[1].copy(qW).invert(),wh=rt[2].copy(hip).applyMatrix4(W),wc=rt[3].copy(che).applyMatrix4(W);
 if(!s.w1){for(const n of['w1','w2','v1','v2','d1','d2','e1','e2'])s[n]=V(0,0,0)}
 if(!s.ok||wh.distanceToSquared(s.w1)>6.5){for(const n of['v1','v2','d1','d2','e1','e2'])s[n].set(0,0,0);s.ok=1;s.w1.copy(wh);s.w2.copy(wc);s.ns=2}
 else if(dt>.002){const gx=9.8*sin(phi)*on,sp=sin(b.psi),cp=cos(b.psi);for(const[w,p,vv,d,e,f,z,lim]of[[wh,s.w1,s.v1,s.d1,s.e1,lerp(10.5,20,S),.6,.2],[wc,s.w2,s.v2,s.d2,s.e2,lerp(9.2,11.5,S),.55,.26]]){const u=rt[4].copy(w).sub(p).multiplyScalar(1/dt),dv=rt[5].copy(u).sub(vv);if(s.ns>0)dv.set(0,0,0);e.sub(cap(dv,7));vv.copy(u);p.copy(w);
   for(let n=0;n<2;n++){const g=h/2;e.x+=(gx*sp-f*f*d.x-2*z*f*e.x)*g;e.y+=(9.8*(cos(phi)-1)*on-f*f*d.y-2*z*f*e.y)*g;e.z+=(gx*cp-f*f*d.z-2*z*f*e.z)*g;d.addScaledVector(e,g)}cap(d,lim)}if(s.ns>0)s.ns--}
 hip.add(rt[4].copy(s.d1).applyQuaternion(qI));che.add(rt[4].copy(s.d2).applyQuaternion(qI));
 const ta=b.tka>.004?smooth(0,1,b.tka):0,tk=ta?POSE[b.tk]:null,sd=b.ts>0?1:-1;if(tk){hip.lerp(rt[4].fromArray(tk.hip(sd)),ta);che.lerp(rt[4].fromArray(tk.che(sd)),ta)}
 const sink=clamp(-rt[4].copy(s.d1).applyQuaternion(qI).y,-.1,.2);
 if(hip.y<seat-.012){hip.y=seat-.012}hip.x=clamp(hip.x,-.66,.02);
 // feet: on the pegs, inside foot out in a seated bend, toes down at the start gate
 for(const i of[0,1]){const tf=tk?.foot?.(i?1:-1,sd),z=i?1:-1,n='lg'+i,inn=z*phi,o=gnd&&(inn>.3||z*(k.da||0)<-.22&&v<20)&&v>3&&!hop?max(S,abs(k.da||0)>.22?.85:0):0;k[n]=lerp(k[n]||0,o,E(o>(k[n]||0)?7:9));const L=k[n],dn=!i?idl:0,ank=rt[6+i],br=i?max(b.in?.rb||0,b.in?.b||0):0;
  // foot angles: heel sinks as the legs load up, right toe works the brake, left toe the gears
  let pit=lerp(lerp(.02+sink*1.5+.1*B-br*.16-(i?0:smooth(0,.05,b.shift||0)*.25),.34,L),-.62,dn),yaw=-z*lerp(.12,.24,L);if(tf){pit=lerp(pit,tf[2],ta);yaw=lerp(yaw,tf[3],ta)}rE.set(0,yaw,pit,'YZX');const Rf=rM[1].makeRotationFromEuler(rE);
  ank.set(.045,-.112,0).applyMatrix4(Rf).negate().add(rt[5].set(-.155,-.413,z*.2));
  if(L>.01){const zz=z*.37;ank.lerp(rt[5].set(.27,clamp((.19+zz*sin(phi))/max(.4,cos(phi))-.79,-.56,-.1),zz),L)}
  if(dn>.01)ank.lerp(rt[5].set(-.02,-.575-.3*sin(.09*idl),-.34),dn);
  if(tf){const q=1-ta;ank.multiplyScalar(q*q).addScaledVector(rt[5].fromArray(tf[0]),2*q*ta).addScaledVector(rt[5].fromArray(tf[1]),ta*ta)}
  Rf.setPosition(ank);r.bn[BX[i?'ftR':'ftL']].matrix.copy(Rf)}
 // the legs only reach so far
 for(let n=0;n<2;n++)for(const i of[0,1]){if(k['lg'+i]>.3||!i&&idl>.3)continue;const z=i?1:-1,d=rt[5].copy(rt[6+i]);d.x-=hip.x;d.y-=hip.y-.02;d.z-=hip.z+z*LN.hip;const l=d.length(),q=l-.845;if(q>0)hip.addScaledVector(d,q/l*.6)}
 // spine: the pelvis stays more upright than the shoulders
 const tor=rt[8].copy(che).sub(hip).normalize();if(tor.x<.06){tor.x=.06;tor.normalize()}const yw=clamp(k.eye*.26-(b.steer||0)*.1*on,-.3,.3),cv=lerp(.3,.36,S)*smooth(1.5,.5,Math.asin(clamp(tor.y,-1,1))),pu=tip(rt[9],tor,cv),cu=tip(rt[10],tor,-cv*.62),bu=rt[11].copy(tor),Fp=rt[12].set(cos(yw*.3),0,-sin(yw*.3)),Fc=rt[13].set(cos(yw),0,-sin(yw)),bn=r.bn;
 trunkB(bn[0].matrix,hip,pu,Fp);const p1=rt[14].copy(hip).addScaledVector(pu,.1);trunkB(bn[1].matrix,p1,bu,Fp);const p2=rt[15].copy(p1).addScaledVector(bu,.14),Mc=trunkB(bn[2].matrix,p2,cu,Fc),p3=rt[16].copy(p2).addScaledVector(cu,.25);
 // head: holds its own level and looks through the bend, or down at the landing
 const hp=-.13+sl*.34-.2*A*smooth(.9,.25,b.tg??1)-.05*S*fast+clamp(s.d2?.y||0,-.2,.1)*.5,qh=rq[2].setFromEuler(rE.set(phi*.34,b.psi+clamp(k.eye*1.05-(b.steer||0)*.1,-.85,.85),hp,'YZX')).premultiply(qI),up=rt[17].set(.12,1,0).applyQuaternion(qh),nu=rt[18].copy(cu).add(up).normalize();
 trunkB(bn[3].matrix,p3,nu,Fc);const hc=rt[19].set(.034,.078,0).applyQuaternion(qh).add(p3).addScaledVector(nu,.07);bn[4].matrix.makeRotationFromQuaternion(qh).setPosition(hc);
 // hands on the grips: the right one rolls the throttle, elbows up and out, the outside one highest
 const cel=k.cel=lerp(k.cel||0,b.cel>0&&gnd?1:0,E(b.cel>0?7:5)),th=tk?.hand;for(const i of[0,1]){const z=i?1:-1,nm=i?'R':'L',a=A2(k,.2385,-.0345,z*.272),c=A2(k,.232,-.052,z*.402),ax=c.clone().sub(a).multiplyScalar(z).normalize(),o=a.lerp(c,.5),yy=rt[25].set(-.16,1,0);yy.addScaledVector(ax,-yy.dot(ax)).normalize();const xx=rt[26].crossVectors(yy,ax),w=i?-.34+.8*(b.in?.ug??G):-.2,X=rt[27].copy(xx).multiplyScalar(cos(w)).addScaledVector(yy,sin(w)),Y=rt[28].copy(yy).multiplyScalar(cos(w)).addScaledVector(xx,-sin(w)),Mh=bn[BX['ha'+nm]].matrix.makeBasis(X,Y,ax);
  let hand=o;const free=max(!i?cel:0,th?ta:0);if(free>.01){const t=th?rt[29].fromArray(th(z)):rt[29].set(-.02,1.12+.08*sin(time*13),z*.36).add(hip).sub(rt[5].set(-.3,.42,0));hand=o.lerp(t,smooth(0,1,free));rE.set(z*-.3*free,0,(1.35*free),'YZX');rq[3].setFromRotationMatrix(Mh);rq[4].setFromEuler(rE);rq[3].slerp(rq[4],smooth(0,1,free));Mh.makeRotationFromQuaternion(rq[3])}
  Mh.setPosition(hand);const wr=rt[29].set(-.1,.014,0).applyMatrix4(Mh),sh=rt[5].set(.022+.02*on*(1-S),.165+.012*(1-S),z*LN.sho).applyMatrix4(Mc),inn=clamp(z*phi*1.7,-1,1),eb=tk?.elb?ta:0;
  const e=ik(r,'ua'+nm,'fa'+nm,sh,wr,LN.ua,LN.fa,rt[4].set(-.3,lerp(.78+hb[2],.46+hb[2],S)-inn*.55*on+.15*G,z*(1-free*.3)).lerp(rt[23].set(.1,-1,z*.2),eb),V(0,0,0))}
 // knees forward, squeezing the bike. the inside one opens in a bend
 for(const i of[0,1]){const z=i?1:-1,nm=i?'R':'L',L=k['lg'+i],inn=clamp(z*phi*1.6,0,1)*on;ik(r,'th'+nm,'sh'+nm,rt[5].set(0,-.02,z*LN.hip).applyMatrix4(bn[0].matrix),rt[6+i],LN.th,LN.sh,(()=>{const q=rt[4].set(1,.18,z*(lerp(.1,.2,S)+.3*inn+.1*L));if(tk?.knee&&tk.foot(z,sd))q.lerp(rt[25].fromArray(tk.knee(z)),ta);return q})(),rt[24].clone())}
 r.wnd.value.set(.0008+.0042*smooth(3,24,v),s.pt);r.trunk.visible=!fp;k.head=V(lerp(-.02,p3.x,.4),lerp(.86,p3.y,.45),p3.z*.8)}

/* ---------- A fall: thirteen weights tied together with rods, thrown clear of the bike and tumbling over the real ground ---------- */
const RB_=['thR','thL','uaR','uaL','hed','faR','faL',0,0,'shR','shL','ftR','ftL'],RAD_=[.12,.12,.11,.11,.15,.055,.055,.05,.05,.075,.075,.09,.09],[RODS,RMIN]=(()=>{const p=[];BN.forEach(n=>0);const at=(n,v)=>v.applyMatrix4(REST[n]);for(const[i,n]of[[0,'thR'],[1,'thL'],[2,'uaR'],[3,'uaL'],[5,'faR'],[6,'faL'],[9,'shR'],[10,'shL']])p[i]=at(n,V(0,0,0));p[4]=V(.03,.7,0);
 const d=(a,b)=>[a,b,p[a].distanceTo(p[b])];return[[d(0,1),d(2,3),d(0,2),d(1,3),d(0,3),d(1,2),d(4,2),d(4,3),[2,5,LN.ua],[3,6,LN.ua],[5,7,LN.fa],[6,8,LN.fa],[0,9,LN.th],[1,10,LN.th],[9,11,LN.sh],[10,12,LN.sh]],[[4,0,.63],[4,1,.63],[7,2,.26],[8,3,.26],[11,0,.42],[12,1,.42],[9,10,.2],[11,12,.2],[9,2,.36],[10,3,.36],[5,6,.38],[7,0,.2],[8,1,.2],[7,4,.24],[8,4,.24]]]})();
function tumble(k,b,dt,s){const r=k.rd,home=k.root.parent||scene;if(r.g.parent!==home){k.root.updateMatrix();k.tilt.updateMatrix();home.add(r.g)}r.loose=true;r.g.position.set(0,0,0);r.g.rotation.set(0,0,0);r.trunk.visible=true;const q=b.body;
 let g=s.rag;if(!g){// start from wherever every joint was on the bike
  const W=rM[0].multiplyMatrices(k.root.matrix,k.tilt.matrix);g=s.rag={p:[],o:[],v:[],t:0};RB_.forEach((n,i)=>{g.p.push(n?V().setFromMatrixPosition(r.bn[BX[n]].matrix).applyMatrix4(W):V(-.1,.014,0).applyMatrix4(r.bn[BX[i==7?'haR':'haL']].matrix).applyMatrix4(W))});
  const vx=q.vx??b.vx*.85,vy=q.vy??2.4,vz=q.vz??b.vz*.85,C=g.p.reduce((a,p)=>a.add(p),V(0,0,0)).multiplyScalar(1/13),fx=cos(b.psi),fz=-sin(b.psi),w=V(-fz*(q.w??-6)*1.05+fx*(b.fall||1)*2.6,rr(3),fx*(q.w??-6)*1.05+fz*(b.fall||1)*2.6);for(const p of g.p){const u=p.clone().sub(C);g.v.push(w.clone().cross(u).add(V(vx+rr(1),vy+rr(.8),vz+rr(1))));g.o.push(p.clone())}}
 if(dt>.002){g.t+=dt;const n=dt>.02?3:2,h=min(dt,.05)/n;for(let a=0;a<n;a++){g.p.forEach((p,i)=>{const v=g.v[i];v.y-=9.8*h;g.o[i].copy(p);p.addScaledVector(v,h)});
   for(let it=0;it<5;it++){for(const[i,j,L]of RODS){const A=g.p[i],B=g.p[j],d=rt[0].copy(B).sub(A),l=d.length()||1e-4;d.multiplyScalar((l-L)/l*.5);A.add(d);B.sub(d)}for(const[i,j,L]of RMIN){const A=g.p[i],B=g.p[j],d=rt[0].copy(B).sub(A),l=d.length()||1e-4;if(l<L){d.multiplyScalar((l-L)/l*.5);A.add(d);B.sub(d)}}
    g.p.forEach((p,i)=>{const y=hAt(p.x,p.z)+RAD_[i];if(p.y<y){p.y=y;const o=g.o[i],f=i<5?.2:.11;p.x-=(p.x-o.x)*f;p.z-=(p.z-o.z)*f}})}
   g.p.forEach((p,i)=>{g.v[i].copy(p).sub(g.o[i]).multiplyScalar(1/h*(1-.35*h));cap(g.v[i],26)})}}
 const p=g.p,bn=r.bn,hc=rt[1].copy(p[0]).add(p[1]).multiplyScalar(.5),sc=rt[2].copy(p[2]).add(p[3]).multiplyScalar(.5),up=rt[3].copy(sc).sub(hc).normalize(),zp=rt[4].copy(p[0]).sub(p[1]),zc=rt[5].copy(p[2]).sub(p[3]),B=(m,o,y,z)=>{_u2.copy(y).normalize();_u1.crossVectors(_u2,z).normalize();_u3.crossVectors(_u1,_u2);return m.makeBasis(_u1,_u2,_u3).setPosition(o)};
 hc.addScaledVector(up,.02);B(bn[0].matrix,hc,up,zp);B(bn[1].matrix,rt[6].copy(hc).addScaledVector(up,.1),up,rt[7].copy(zp).normalize().add(rt[8].copy(zc).normalize()));B(bn[2].matrix,rt[6].copy(hc).addScaledVector(up,.24),up,zc);const nb=rt[6].copy(hc).addScaledVector(up,.5),nu=rt[7].copy(p[4]).sub(nb);B(bn[3].matrix,nb,nu,zc);B(bn[4].matrix,p[4],nu,zc);
 for(const[i,n]of[[0,'R'],[1,'L']]){const a=p[2+i],e=p[5+i],w=p[7+i],d1=rt[9].copy(e).sub(a),d2=rt[10].copy(w).sub(e),hz=rt[11].crossVectors(d1,d2);if(hz.length()<.004)hz.copy(up).multiplyScalar(i?-1:1);frm(bn[BX['ua'+n]].matrix,a,d1,hz);frm(bn[BX['fa'+n]].matrix,e,d2,hz);d2.normalize();_u1.copy(d2);_u3.crossVectors(_u1,rt[12].copy(hz).normalize()).normalize();_u2.crossVectors(_u3,_u1);bn[BX['ha'+n]].matrix.makeBasis(_u1,_u2,_u3).setPosition(rt[12].copy(w).addScaledVector(d2,.1));
  const H=p[i],K=p[9+i],F=p[11+i],t1=rt[9].copy(K).sub(H),t2=rt[10].copy(F).sub(K),kz=rt[11].crossVectors(t1,t2);const fr=rt[13].crossVectors(up,zp).normalize();if(kz.length()<.02)kz.copy(zp).negate();frm(bn[BX['th'+n]].matrix,H,t1,kz);frm(bn[BX['sh'+n]].matrix,K,t2,kz);t2.normalize().negate();_u1.setFromMatrixColumn(bn[BX['sh'+n]].matrix,0);_u3.crossVectors(_u1,t2).normalize();bn[BX['ft'+n]].matrix.makeBasis(_u1,t2,_u3).setPosition(F)}
 for(const m of[r.trunk,r.limbs])m.boundingSphere.center.copy(hc);q.x=hc.x;q.y=hc.y;q.z=hc.z;k.head=V(0,.9,0);r.wnd.value.x=.0015}
