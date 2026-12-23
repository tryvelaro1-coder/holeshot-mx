/* Track building, deformable terrain and bike physics. No rendering in this file. */
const {sin,cos,PI,abs,min,max,sqrt,floor,round,hypot,atan2,exp,sign}=Math,TAU=PI*2;
const clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,wrap=a=>a-TAU*round(a/TAU);
const smooth=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
const rng=s=>()=>{s=s*16807%2147483647;return s/2147483647};

/* ---------- Tracks. pts is a closed loop in metres. jumps are laid into the straights in order ---------- */
/* trim: stretches [from,to,factor] where rivals hold back so they land and turn in on the track */
/* Jump kinds: T tabletop [up,top,down,height], D double [up,gap,down,height], W whoops [count,height], R roller [length,height], P triple */
const TRACKS=[
{id:'cedar',bio:'green',name:'Cedar Creek',note:'Outdoor national with hills and big tabletops',w:4.6,nx:560,nz:440,trim:[[40,60,.868],[60,100,.724],[100,120,.9],[120,140,.886],[140,160,.672],[160,200,.62],[200,220,.795],[220,260,.958],[260,280,.894],[280,300,.787],[300,320,.679],[320,340,.651],[340,360,.771],[360,380,.941],[400,480,.97],[560,580,.96],[580,600,.876],[600,620,.832],[620,640,.885],[640,660,.97],[740,760,.868],[760,800,.625],[800,820,.652],[820,840,.9]],soft:.15,hills:3.2,seed:5,trees:520,night:false,
 dirt:[0x8a5a36,0x6b4227],off:[0x5f7a34,0x7c8a45],sky:[0x3f86cf,0xcfe4f2],sun:0xfff0d6,
 pts:[[-95,72],[-40,78],[30,76],[90,70],[112,48],[98,26],[60,26],[22,40],[-8,34],[-14,10],[14,-2],[60,-4],[104,-14],[116,-44],[92,-72],[50,-72],[34,-48],[8,-34],[-20,-50],[-34,-78],[-74,-80],[-108,-62],[-104,-34],[-66,-26],[-52,-2],[-78,16],[-112,24],[-120,54]],
 jumps:[['T',9,9,11,2.9],['R',14,1.7],['T',8,6,9,2.3],['D',8,7,11,2.5],['R',12,1.5],['W',6,.42],['T',10,11,12,3.3],['R',16,2],['D',8,8,11,2.6]]},
{id:'dune',bio:'desert',name:'Rust Valley',note:'Fast desert layout, deep loose dirt',w:5.2,nx:600,nz:420,trim:[[340,360,.941],[360,380,.82],[380,400,.729],[400,420,.759],[420,440,.872],[440,460,.97],[540,560,.922],[560,580,.767],[580,600,.692],[600,620,.783],[620,640,.941],[660,680,.941],[680,700,.82],[700,740,.72],[740,780,.775],[780,800,.71],[800,820,.759],[820,840,.899]],soft:.7,sandy:1,hills:2.4,seed:12,trees:90,night:false,
 dirt:[0xb0683a,0x8c4a28],off:[0xc08552,0xa66c3f],sky:[0x4a90c4,0xf2d9b6],sun:0xffe2b0,
 pts:[[-120,70],[-50,76],[30,74],[104,72],[128,46],[106,22],[50,24],[0,34],[-44,20],[-40,-6],[10,-12],[70,-10],[118,-22],[124,-58],[84,-78],[20,-70],[-30,-46],[-70,-60],[-104,-78],[-130,-50],[-112,-16],[-88,10],[-116,34],[-134,54]],
 jumps:[['T',10,12,13,3.3],['R',18,2.2],['D',9,9,13,2.9],['R',18,2],['W',8,.45],['T',10,13,13,3.5],['D',9,8,12,2.7],['R',16,1.9]]},
{id:'dome',bio:'dome',name:'Harbor Dome',note:'Night supercross: whoops, triples, tight turns',w:4,nx:330,nz:240,soft:.1,hills:0,seed:3,trees:0,night:true,
 dirt:[0x86583a,0x5f3b27],off:[0x4e3324,0x5a3b29],sky:[0x05070f,0x161b30],sun:0xdfe8ff,
 pts:[[-50,42],[0,43],[48,42],[62,32],[50,21],[0,21],[-44,21],[-55,10.5],[-44,0],[0,0],[48,0],[60,-10.5],[48,-21],[0,-21],[-46,-21],[-58,-31],[-66,-10],[-70,16],[-64,36]],
 jumps:[['P',6,9,2.1],['W',9,.45],['T',7,6,9,2.3],['D',7,7,9,2.2],['W',8,.42],['P',6,8,1.9],['R',10,1.4],['T',7,5,8,2]]},
{id:'palm',bio:'beach',name:'Palm Bay',note:'Deep beach sand beside the ocean',w:5.2,nx:600,nz:400,gp:.96,soft:1,sandy:1,hills:1.1,seed:21,trees:95,night:false,trim:[[760,780,0.98],[780,800,0.936],[800,820,0.912],[820,840,0.941],[840,860,0.985]],
 pts:[[-118,66],[-60,72],[0,70],[60,72],[112,66],[128,44],[110,24],[70,26],[36,40],[2,32],[-2,8],[30,-4],[76,-2],[118,-10],[126,-40],[100,-62],[58,-58],[34,-34],[4,-26],[-22,-44],[-50,-68],[-92,-66],[-112,-42],[-94,-16],[-58,-14],[-38,8],[-52,34],[-88,30],[-122,40]],
 jumps:[['R',14,1.6],['W',9,.5],['T',9,9,12,2.6],['R',20,2.1],['D',8,8,12,2.4],['W',7,.5],['R',12,1.3],['T',10,11,13,3]]},
{id:'frost',bio:'snow',name:'Frost Peak',note:'Icy mountain track with big climbs',w:4.8,nx:560,nz:480,gp:.93,soft:.4,hills:4.6,seed:33,trees:420,night:false,trim:[[0,20,0.927],[20,40,0.803],[40,60,0.668],[60,80,0.62],[80,100,0.638],[100,120,0.733],[120,140,0.859],[140,160,0.941],[160,180,0.985],[300,320,0.98],[320,340,0.936],[340,360,0.912],[360,380,0.941],[380,400,0.985],[400,420,0.98],[420,440,0.955],[440,460,0.881],[460,480,0.741],[480,500,0.648],[500,520,0.714],[520,540,0.885],[540,560,0.985],[720,740,0.96],[740,760,0.876],[760,780,0.799],[780,800,0.744],[800,820,0.736],[820,840,0.807],[840,860,0.941],[1060,1080,0.922],[1080,1100,0.815],[1100,1120,0.778],[1120,1140,0.859],[1140,1160,0.941]],
 pts:[[-70,92],[-10,96],[50,92],[96,84],[112,58],[92,38],[52,44],[14,54],[-20,44],[-22,18],[10,8],[54,12],[98,6],[116,-22],[98,-48],[62,-40],[30,-22],[2,-34],[4,-64],[-26,-88],[-70,-92],[-108,-78],[-112,-46],[-82,-34],[-50,-42],[-46,-12],[-76,2],[-112,10],[-122,40],[-108,74]],
 jumps:[['T',9,10,12,3],['R',18,2.2],['D',8,8,12,2.6],['T',7,6,10,2.1],['R',14,1.6],['W',6,.4],['T',11,12,13,3.5]]},
{id:'iron',bio:'quarry',name:'Iron Quarry',note:'Hard and fast, with the biggest jumps',w:5.4,nx:620,nz:440,gp:1.03,soft:.05,hills:2.2,seed:44,trees:70,night:false,trim:[[260,280,0.922],[280,300,0.64],[300,320,0.62],[320,340,0.62],[340,360,0.691],[360,380,0.775],[380,400,0.759],[400,420,0.859],[420,440,0.97],[560,580,0.98],[580,600,0.955],[600,620,0.955],[620,640,0.985],[680,700,0.868],[700,720,0.71],[720,740,0.692],[740,760,0.859],[760,780,0.985],[820,840,0.96],[840,860,0.912],[860,880,0.776],[880,900,0.632],[900,920,0.62],[920,940,0.772],[940,960,0.956]],
 pts:[[-110,-80],[-50,-86],[20,-84],[90,-80],[126,-58],[118,-26],[80,-18],[30,-24],[-16,-34],[-50,-22],[-44,6],[0,12],[60,8],[112,14],[130,44],[106,72],[60,74],[30,52],[-4,44],[-34,66],[-76,80],[-116,66],[-122,32],[-96,10],[-92,-22],[-124,-48]],
 jumps:[['T',13,15,16,4.2],['R',20,2.4],['D',11,12,15,3.4],['P',7,10,2.3],['T',10,9,13,3],['W',7,.45],['D',10,10,14,3]]}];
const CELL=.5;
let T=null,LAT=null,SS=null,HG=null,NX=0,NZ=0,X0=0,Z0=0,MASK=null,RUT=null;

function noise2(x,z,s){return sin(x*.021+s)*cos(z*.027-s*1.3)+.5*sin(x*.047+z*.031+s*2.1)+.3*cos(z*.071-x*.04+s)+.12*sin(x*.13+s)*sin(z*.15)}
const natural=(x,z)=>T.hills*noise2(x,z,T.seed);

function buildTrack(def){
 T=def;NX=def.nx;NZ=def.nz;X0=-(NX-1)*CELL/2;Z0=-(NZ-1)*CELL/2;
 // closed centripetal-ish spline, resampled every quarter metre
 const P=def.pts,n=P.length,raw=[];
 for(let i=0;i<n;i++){const a=P[(i+n-1)%n],b=P[i],c=P[(i+1)%n],d=P[(i+2)%n];for(let k=0;k<60;k++){const t=k/60,q=j=>.5*(2*b[j]+(c[j]-a[j])*t+(2*a[j]-5*b[j]+4*c[j]-d[j])*t*t+(3*b[j]-a[j]-3*c[j]+d[j])*t**3);raw.push([q(0),q(1)])}}
 let L=0;const cum=[0];for(let i=0;i<raw.length;i++){const a=raw[i],b=raw[(i+1)%raw.length];L+=hypot(b[0]-a[0],b[1]-a[1]);cum.push(L)}
 const M=round(L*4),ds=L/M,cx=new Float32Array(M),cz=new Float32Array(M);
 for(let i=0,j=0;i<M;i++){const s=i*ds;while(cum[j+1]<s)j++;const t=(s-cum[j])/(cum[j+1]-cum[j]),a=raw[j],b=raw[(j+1)%raw.length];cx[i]=lerp(a[0],b[0],t);cz[i]=lerp(a[1],b[1],t)}
 const at=i=>((i%M)+M)%M,dx=new Float32Array(M),dz=new Float32Array(M),kk=new Float32Array(M);
 for(let i=0;i<M;i++){const a=at(i-4),b=at(i+4),x=cx[b]-cx[a],z=cz[b]-cz[a],l=hypot(x,z);dx[i]=x/l;dz[i]=z/l}
 for(let i=0;i<M;i++){const a=at(i-8),b=at(i+8);kk[i]=(dx[a]*dz[b]-dz[a]*dx[b])/(16*ds)} // positive bends towards +right
 const sm=(A,r,times)=>{for(let q=0;q<times;q++){const B=A.slice();let s=0;for(let i=-r;i<=r;i++)s+=B[at(i)];for(let i=0;i<M;i++){A[i]=s/(2*r+1);s+=B[at(i+r+1)]-B[at(i-r)]}}};
 sm(kk,10,2);
 // elevation follows the land, smoothed
 const ey=new Float32Array(M);for(let i=0;i<M;i++)ey[i]=natural(cx[i],cz[i]);sm(ey,48,2);
 // straights, longest first becomes the start
 const curved=i=>abs(kk[at(i)])>.026;let runs=[],s0=0;while(s0<M&&!curved(s0))s0++;
 for(let i=s0,st=-1;i<=s0+M;i++){if(!curved(i)&&i<s0+M){if(st<0)st=i}else if(st>=0){if((i-st)*ds>22)runs.push([st,i]);st=-1}}
 const startRun=runs.reduce((a,b)=>b[1]-b[0]>a[1]-a[0]?b:a);const near=(x,z)=>{let b=0,d=1e9;for(let i=0;i<M;i++){const q=(cx[i]-x)**2+(cz[i]-z)**2;if(q<d){d=q;b=i}}return b};def.start=def.startAt?near(...def.startAt):at(startRun[0]+round(8/ds));
 const jy=new Float32Array(M),features=[];let ji=0;
 const put=(st,len,f)=>{const m=round(len/ds);for(let i=0;i<=m;i++){const k=at(st+i);jy[k]=max(jy[k],f(i*ds))}};
 const up=u=>u**1.45,dn=u=>(1+cos(PI*clamp(u,0,1)))/2,hill=u=>(1-cos(TAU*u))/2;
 const shape=(p,len,j)=>{features.push({s:at(p)*ds,len,k:j[0]});
   if(j[0]=='T'||j[0]=='D'){const [,a,b,c,h]=j;put(p,len,s=>s<a?h*up(s/a):s<a+b?h*(j[0]=='D'?1-.62*sin(PI*(s-a)/b):1):h*dn((s-a-b)/c))}
   if(j[0]=='W')put(p,len,s=>j[2]*hill(s/(j[3]||3.6)));
   if(j[0]=='R')put(p,len,s=>j[2]*hill(s/len));
   if(j[0]=='P'){const [,a,g,h]=j;put(p,len,s=>{const c=a*.8;for(let q=0;q<3;q++){const d=abs(s-(c+q*g*.8));if(d<g*.4)return h*(1-.12*(q==1))*(.32+.68*(1+cos(PI*d/(g*.4)))/2)}return s<c?h*.32*up(s/c):h*.32*dn((s-c-g*1.6)/(a*.8))})}};
 const size=j=>j[0]=='T'||j[0]=='D'?j[1]+j[2]+j[3]:j[0]=='W'?j[1]*(j[3]||3.6):j[0]=='R'?j[1]:j[1]*1.6+j[2]*2;
 runs.sort((a,b)=>at(a[0]-def.start+round(9/ds))-at(b[0]-def.start+round(9/ds)));
 if(def.feat)for(const[x,z,...j]of def.feat)shape(near(x,z),size(j),j);else for(const r of runs){let p=r[0]+round((r===startRun?38:7)/ds),tries=0;
  while(tries<def.jumps.length){const j=def.jumps[(ji+tries)%def.jumps.length],len=size(j);if((r[1]-p)*ds<len+8){tries++;continue}
   ji+=tries+1;tries=0;shape(p,len,j);
   p+=round((len+(def.night?9:13))/ds)}
 }
 sm(jy,2,1);
 const chop=new Float32Array(M);for(let i=0;i<M;i++){const c=q=>abs(kk[at(i+round(q/ds))]);chop[i]=(1-smooth(.02,.05,c(0)))*max(smooth(.03,.06,c(11)),.7*smooth(.03,.06,c(-9)))*(jy[i]>.05?.3:1)}sm(chop,14,1);
 const C=def.chute,cy=C?ey[near(C[0]+20,(C[2]+C[3])/2)]:0;
 // carve into the height grid
 HG=new Float32Array(NX*NZ);MASK=new Float32Array(NX*NZ);RUT=new Float32Array(NX*NZ);LAT=new Float32Array(NX*NZ);SS=new Float32Array(NX*NZ);
 const D2=new Float32Array(NX*NZ).fill(1e9),IX=new Int32Array(NX*NZ).fill(-1),R=20;
 for(let i=0;i<M;i+=2){const gx=(cx[i]-X0)/CELL,gz=(cz[i]-Z0)/CELL,r=R/CELL;for(let a=max(0,floor(gz-r));a<=min(NZ-1,gz+r);a++)for(let b=max(0,floor(gx-r));b<=min(NX-1,gx+r);b++){const d=(b-gx)**2+(a-gz)**2,k=a*NX+b;if(d<D2[k]){D2[k]=d;IX[k]=i}}}
 const rand=rng(def.seed*31+7);
 for(let a=0;a<NZ;a++)for(let b=0;b<NX;b++){const k=a*NX+b,x=X0+b*CELL,z=Z0+a*CELL,nat=natural(x,z);let h=nat;
  if(IX[k]>=0){const i=IX[k],ox=x-cx[i],oz=z-cz[i],d=sqrt(D2[k])*CELL,lat=-ox*dz[i]+oz*dx[i],w=def.w; // lat>0 is right of travel
   const cur=kk[i],outer=-sign(cur)*lat,bend=smooth(.022,.06,abs(cur));
   const ch=C?smooth(C[0]-6,C[0]+4,x)*(1-smooth(C[1]-2,C[1]+3,x))*smooth(C[2]-3,C[2],z)*(1-smooth(C[3],C[3]+5,z)):0;
   const berm=(1-ch)*bend*(def.berm||1.35)*smooth(w*.25,w+.7,outer)*(1-smooth(w+1.2,w+4.2,outer));
   const on=1-smooth(w+.6,w+4.6,d);
   h=lerp(lerp(nat,cy,ch),ey[i]+jy[i]*(1-smooth(w-.2,w+2.6,d)*.85),on)+berm;
   MASK[k]=max(1-smooth(w-.3,w+1.4,d),ch);h+=(1-smooth(w-1.4,w-.2,d))*chop[i]*.055*(1+.5*(def.soft||0))*sin(i*ds*TAU/2.1+.55*sin(lat*1.7+i*ds*.21))*(.65+.35*sin(lat*2.3+i*ds*.5));LAT[k]=lat;SS[k]=i*ds;
   h+=MASK[k]*(noise2(x*22,z*22,2)*.012)+(1-MASK[k])*(rand()-.5)*.05;
  }else{const ch=C?smooth(C[0]-6,C[0]+4,x)*(1-smooth(C[1]-2,C[1]+3,x))*smooth(C[2]-3,C[2],z)*(1-smooth(C[3],C[3]+5,z)):0;h=lerp(h,cy,ch)+(rand()-.5)*.05*(1-ch);MASK[k]=ch;LAT[k]=z;SS[k]=-x}
  HG[k]=h}
 Object.assign(T,{M,L,ds,cx,cz,dx,dz,kk,jy,features,vmax:null,pi:null});
 // corner speed plan for the rivals, swept backwards for braking
 const v=new Float32Array(M);for(let i=0;i<M;i++)v[i]=min(27,sqrt(6.9*(def.slick||1)**1.6/max(.004,abs(kk[i]))));
 for(const[a,b,f]of def.trim||[])for(let i=round(a/ds);i<b/ds;i++)v[at(def.start+i)]*=f;
 for(let q=0;q<2;q++)for(let i=M-1;i>=0;i--){const nx=v[at(i+1)];v[i]=min(v[i],sqrt(nx*nx+2*(jy[i]>.22?.7:3)*ds))}
 T.vmax=v;return T;
}
const hAt=(x,z)=>{const u=clamp((x-X0)/CELL,0,NX-1.001),v=clamp((z-Z0)/CELL,0,NZ-1.001),i=u|0,j=v|0,a=u-i,b=v-j,k=j*NX+i;return(HG[k]*(1-a)+HG[k+1]*a)*(1-b)+(HG[k+NX]*(1-a)+HG[k+NX+1]*a)*b};
const maskAt=(x,z)=>{const i=clamp(round((x-X0)/CELL),0,NX-1),j=clamp(round((z-Z0)/CELL),0,NZ-1);return MASK[j*NX+i]};
const dirty=new Set();
function rut(x,z,amt){ // press a rut and throw a little dirt to both sides
 const i=round((x-X0)/CELL),j=round((z-Z0)/CELL);if(i<2||j<2||i>NX-3||j>NZ-3)return;const k=j*NX+i;if(RUT[k]>.13)return;
 HG[k]-=amt;RUT[k]+=amt;for(const q of[1,-1,NX,-NX]){HG[k+q]+=amt*.12}dirty.add(k)}

/* ---------- Bike ---------- */
const GR=9.81,WX=.7225,WY=-.5,RAD=.335,INERTIA=.42; // 1445 mm wheelbase
/* bike setup: gearing, springs and tyres, each -1, 0 or 1. a soft-ground tyre bites in sand and mud, a hard one on packed dirt */
const geared=(S,g)=>g?{...S,top:S.top.map(v=>v*(1+g*.075))}:S;
const tyreMu=t=>t?1+t*(.42-clamp((T.soft||0)+(T.rain?.45:0),0,1))*.13:1;
const newBike=(id,o)=>({id,sp:null,assist:true,x:0,y:0,z:0,vx:0,vy:0,vz:0,psi:0,th:0,w:0,phi:0,cr:.08,cf:.08,gr:0,gf:0,sr:0,sf:0,steer:0,lean:0,gear:0,rpm:1.8,shift:0,kick:0,clutch:0,spin:0,slip:0,air:0,crash:0,lap:0,ti:0,s:0,off:0,lat:0,line:0,fin:0,lapT:0,best:0,last:0,rutD:0,body:null,auto:true,in:{g:0,b:0,rb:0,s:0,l:0,c:0},wash:0,cut:0,su:{g:0,s:0,t:0},...o});
function place(b,i,lat,v=0){i=((i%T.M)+T.M)%T.M;b.ti=i;b.x=T.cx[i]-T.dz[i]*lat;b.z=T.cz[i]+T.dx[i]*lat;b.psi=atan2(-T.dz[i],T.dx[i]);
 const fx=T.dx[i],fz=T.dz[i],m=(hAt(b.x+fx*.5,b.z+fz*.5)-hAt(b.x-fx*.5,b.z-fz*.5));b.y=hAt(b.x,b.z)+.78;b.th=Math.atan(m);b.vx=fx*v;b.vz=fz*v;b.vy=m*v;
 Object.assign(b,{w:0,phi:0,crash:0,body:null,air:0,steer:0,off:0,gear:v>8&&b.sp.top.length>1?1:0,rpm:3,shift:0,cr:.08,cf:.08})}
/* line up behind a gate that stands beside the lap line, as real start straights do */
function placeGate(b,lane){const g=T.gate,z=(lane-(g.n-1)/2)*g.gap,i=T.pi??=(()=>{let k=0,d=1e9;for(let q=0;q<T.M;q++){const r=(T.cx[q]-g.x+10)**2+(T.cz[q]-g.z-9)**2;if(r<d){d=r;k=q}}return k})();place(b,i,0);b.x=g.x-cos(g.psi)*1.45;b.z=g.z+z;b.psi=g.psi;b.y=hAt(b.x,b.z)+.78;b.th=0;b.vx=b.vz=b.vy=0}
function wheelStep(b,lx,rear,drive,brake,dt){
 const c=cos(b.th),s=sin(b.th),fx=cos(b.psi),fz=-sin(b.psi),ox=lx*c-WY*s,oy=lx*s+WY*c,px=b.x+fx*ox,pz=b.z+fz*ox,py=b.y+oy;
 const m=(hAt(px+fx*.22,pz+fz*.22)-hAt(px-fx*.22,pz-fz*.22))/.44,q=1/sqrt(1+m*m),d=(py-hAt(px,pz))*q-RAD;
 let cmp=0,N=0,f=0,vt=0;
 const vf=b.vx*fx+b.vz*fz;
 if(d<0){cmp=-d;const cx=ox+m*q*RAD,cy=oy-q*RAD,vx=vf-b.w*cy,vy=b.vy+b.w*cx,vn=-vx*m*q+vy*q;vt=vx*q+vy*m*q;
  // rising-rate shock at the back, softer fork at the front, hydraulic stop in the last few centimetres
  const c0=max(0,-vn),r0=max(0,vn),kS=1+.17*b.su.s,kD=1+.1*b.su.s,sp=(rear?52*cmp+205*cmp*cmp:54*cmp+165*cmp*cmp)*kS,comp=(c0<1.6?8.4*c0:13.4+7*(c0-1.6))*kD,reb=(r0<.7?8.2*r0:5.7+4.6*(r0-.7))*(1+1.6*(b.soak||0))*kD;
  N=clamp(sp+(cmp>.25?(cmp-.25)*(620+60*c0)*max(.12,1-2.2*r0):0)+comp-reb,0,190);
  // grip fades a little as load rises and as the wheel spins up
  const on=maskAt(px,pz),so=T.soft||0,mu=(T.slick||1)*(b.mu||1)*lerp(.88,1.3,on)*clamp(1.05-.0028*N,.86,1.05)*(rear?1-(b.assist?.07:.17)*smooth(.8,6,b.slip):1),lim=mu*N;b.load=b.load||[0,0];b.load[rear]=N;
  let want=drive-(abs(vt)>.4?sign(vt)*brake:vt*brake*2)-(.07+.035*so*(on>.4?1:1.8))*vt;
  f=clamp(want,-lim,lim);b[rear?'exR':'exF']=want-f;
  // half the drive and brake force acts through the centre of mass, standing in for the rider moving around
  const h=f*(b.assist?.52:.3),g=f-h;const ax=-m*q*N+q*f,ay=q*N+m*q*f;b.vx+=fx*ax*dt;b.vz+=fz*ax*dt;b.vy+=ay*dt;
  const tx=-m*q*N+q*g,ty=q*N+m*q*g;b.w+=(cx*ty-cy*tx)/INERTIA*dt;
  // cross slope, which is what makes a berm work
  const rx=-fz,rz=fx,ms=(hAt(px+rx*.35,pz+rz*.35)-hAt(px-rx*.35,pz-rz*.35))/.7,push=-N*clamp(ms,-1.1,1.1)/sqrt(1+ms*ms);
  b.vx+=rx*push*dt;b.vz+=rz*push*dt;b.ms+=ms*.5;b.N+=N;b.lim+=lim;b.fx+=abs(f);
 }
 return[min(cmp,.36),d<0?1:0,vt]}
/* ---------- Engine and gearbox. sp is the machine's own torque curve, gearing and limits ---------- */
const torque=(c,r)=>{for(let i=1;i<c.length;i++)if(r<=c[i][0]){const a=c[i-1],b=c[i];return lerp(a[1],b[1],(r-a[0])/(b[0]-a[0]))}return 0};
/* electric: one gear, full pull from a standstill, then steady power, and light braking from the motor off the throttle */
function motorStep(b,dt){const i=b.in,S=b.sp,vf=abs(b.vf||0),wr=vf/S.top[0]*S.rated+(b.slip>0?min(1.3,b.slip*.3):0);b.gear=b.shift=b.kick=b.clutch=b.cut=0;
 b.rpm+=(min(S.limit,b.gr?wr:i.g?S.limit*i.g:wr)-b.rpm)*min(1,(b.gr?22:5)*dt);if(!b.gr||i.c)return 0;return i.g>.01?i.g*S.pow*torque(S.curve,b.rpm)/S.top[0]:vf>1?-1.7*wr/S.rated:0}
function engineStep(b,dt){
 if(b.sp.ev)return motorStep(b,dt);
 const i=b.in,S=b.sp,R=S.rated,n=S.top.length-1,vf=abs(b.vf||0),wr=vf/S.top[b.gear]*R+(b.slip>0?min(R*.22,b.slip*.5):0);let f=0;
 b.shift=max(0,b.shift-dt);b.kick=max(0,b.kick-dt);b.cut=max(0,b.cut-dt);
 if(i.c&&!b.clutch)b.clutch=1;if(!i.c&&b.clutch){b.clutch=0;if(i.g>.4&&b.rpm>R*.6)b.kick=.3}
 if(b.clutch||b.shift>0||!b.gr){let t=(b.gr||b.clutch||b.shift)?(i.g?R*.26+i.g*R*.76:S.idle):max(S.idle,i.g?S.limit:R*.35);if(b.rpm>S.limit-.25)b.cut=.045;if(b.cut)t=R*.8;b.rpm+=(t-b.rpm)*min(1,(i.g?(S.stroke==2?9:7):S.stroke==2?4.5:6)*dt)}
 else{const lo=b.gear==0?S.idle+i.g*R*.54:S.idle+i.g*R*.22,r=min(S.limit,max(wr,lo));b.rpm+=(r-b.rpm)*min(1,22*dt);if(b.rpm>S.limit-.1)b.cut=.04;
  f=b.cut?0:i.g*S.pow*torque(S.curve,b.rpm)/S.top[b.gear]*(b.kick>0?1.45:1);if(!i.g&&vf>1)f=-(S.stroke==2?1.1:2.3)*wr/R}
 if(b.auto&&!b.shift&&b.gr&&!b.clutch){if(wr>R*.965&&b.gear<n&&b.slip<2){b.gear++;b.shift=.11}else if(b.gear>0&&vf/S.top[b.gear-1]*R<R*.835&&wr<R*.68){b.gear--;b.shift=.08}}
 return f}
const shiftBy=(b,d)=>{const g=clamp(b.gear+d,0,b.sp.top.length-1);if(g!=b.gear&&!b.shift){b.gear=g;b.shift=.1}};
const on0=b=>b.gr||b.gf;
function stepBike(b,dt){
 if(b.crash){b.crash-=dt;const r=b.body;r.vy-=GR*dt;r.x+=r.vx*dt;r.y+=r.vy*dt;r.z+=r.vz*dt;r.a+=r.w*dt;const g=hAt(r.x,r.z)+.22;if(r.y<g){r.y=g;if(r.vy<0)r.vy*=-.3;r.vx*=1-2.6*dt;r.vz*=1-2.6*dt;r.w*=1-4*dt}
  b.in.g=b.in.b=b.in.s=b.in.l=0;b.phi+=(1.42*(b.fall||1)-b.phi)*min(1,5*dt)}
 const i=b.in,fx=cos(b.psi),fz=-sin(b.psi),rx=-fz,rz=fx;
 b.vf=b.vx*fx+b.vz*fz;b.vy-=GR*dt;const v=hypot(b.vx,b.vz),dr=1-(.012+.0011*v)*dt;b.vx*=dr;b.vz*=dr;
 b.steer+=(i.s-b.steer)*min(1,7*dt);b.lean+=(i.l-b.lean)*min(1,8*dt);
 let drive=b.crash?0:engineStep(b,dt);b.ms=b.N=b.lim=b.fx=0;b.exR=b.exF=0;
 // brakes: the lever builds up over a tenth of a second. holding it at a standstill keeps the bike still, then rolls it backwards
 b.lv=(b.lv||0)+clamp(i.b-(b.lv||0),-14*dt,10*dt);b.lr=(b.lr||0)+clamp(i.rb-(b.lr||0),-14*dt,10*dt);b.still=i.b&&!i.g&&!b.crash&&b.vf<.6?(b.still||0)+dt:0;
 const back=b.still>.55,nose=on0(b)?clamp(-wrap(b.th-Math.atan((hAt(b.x+fx*.7,b.z+fz*.7)-hAt(b.x-fx*.7,b.z-fz*.7))/1.4)),0,1):0;
 let rb=b.crash?3:max(b.lv*7,b.lr*7.5),fb=b.crash?3:b.lv*9.5;if(back){drive=b.vf>-1.6?-2.5:0;rb=fb=0}
 // with assists the brake beats the throttle, and the front eases off before the back wheel comes up
 else if(b.assist&&!b.crash){if(drive>0)drive*=1-b.lv;fb*=1-.8*smooth(.1,.32,nose)}
 let vt;[b.cr,b.gr,vt]=wheelStep(b,-WX,1,drive,rb,dt);b.sr-=((b.gr?vt:b.vf*.98+(i.g?4:0))+b.slip)/RAD*dt;
 [b.cf,b.gf,vt]=wheelStep(b,WX,0,0,fb,dt);b.sf-=(b.gf?vt:b.vf*.97)/RAD*dt;
 b.slip+=((b.gr?max(0,b.exR)*.9:0)-b.slip)*min(1,12*dt);
 const on=b.gr||b.gf,vs=b.vx*rx+b.vz*rz;
 let om=0;
 b.soak=max(0,(b.soak||0)-dt*(on?2.4:.8));if(on&&b.soak&&!b.crash){const g=(hAt(b.x+fx*.7,b.z+fz*.7)-hAt(b.x-fx*.7,b.z-fz*.7))/1.4,up=b.vy-g*b.vf;if(up>0)b.vy-=up*min(1,24*min(1,b.soak*1.6)*dt)}
 if(on)b.tg=0;else if(!b.crash){let t=b.tg||.4;for(let q=0;q<2;q++){const h=b.y-.74-hAt(b.x+b.vx*t,b.z+b.vz*t);t=clamp((b.vy+sqrt(max(0,b.vy*b.vy+2*GR*h)))/GR,0,3)}b.tg=t}
 // load the suspension by weighting the back on the face, let go at the lip for extra lift
 if(on&&!b.crash){if(b.lean<-.4){b.pre=min(1,(b.pre||0)+dt*3);b.vy-=2.2*dt}else if(b.pre){if(b.lean>-.25){if(b.vy>.6)b.vy+=.75*b.pre;b.pre=0}}}else b.pre=0;
 b.hs=max(0,(b.hs||0)-dt*(b.hs>.5?1.2:.8));
 if(on){
  // tyres share one grip budget between driving and turning
  b.grip=(b.grip||10)+(clamp(b.lim,4,13)-(b.grip||10))*min(1,10*dt);// a worn rut holds the tyres like a rail
  const rut_=RUT[clamp(round((b.z-Z0)/CELL),0,NZ-1)*NX+clamp(round((b.x-X0)/CELL),0,NX-1)],lim=max(sqrt(max(0,b.lim*b.lim-b.fx*b.fx*.55)),b.lim*.42)*(1+min(.1,rut_)*1.3),a=clamp(-vs*26,-lim,lim);b.vx+=rx*a*dt;b.vz+=rz*a*dt;b.sideSlip=abs(vs);
  const s=b.steer,sp=max(abs(b.vf),.5),bank=clamp(-b.ms*sign(s),0,1)*7,cap=min((b.grip*1.04+bank)/sp,sp*.5);
  om=-s*cap*(1-.45*smooth(.1,.7,b.wash||0))*(b.gf?1:.45)*sign(b.vf||1);
  if(b.gr&&abs(s)>.2&&sp>4)om-=s*(min(b.slip,5)*.1+(i.b>.5?.35:0)); // the rear steps out on the gas or the brake
  const drift=sp>3?atan2(vs,abs(b.vf)):0;om-=drift*3.6*(1-abs(s)*.45);if(b.hs)om+=sin((b.wob=(b.wob||0)+dt*52))*b.hs*(b.assist?.3:1.2)*smooth(6,14,sp);
  const tgt=clamp(Math.atan(om*b.vf/GR)*-1.0,-.95,.95);if(!b.crash)b.phi+=(tgt-b.phi)*min(1,9*dt);
  b.om=(b.om||0)+(om-(b.om||0))*min(1,12*dt);
 }else{
  // whip: steer in the air to lay it over
  const hd=atan2(-b.vz,b.vx),e=wrap(hd-b.psi),s=b.steer;nl=b.assist?smooth(.14,.5,b.tg):1;
  // the whip is an angle you hold, not a spin: with assists it straightens itself before the ground arrives
  om=clamp(wrap(hd-s*(b.assist?.62:.68)*nl*smooth(.02,.2,b.air)-b.psi)*(b.assist?6:4),-3.4,3.4);if(b.assist&&!b.crash){b.vx+=rx*s*1.5*dt;b.vz+=rz*s*1.5*dt}
  if(!b.crash)b.phi+=(s*(b.assist?.9:1.05)*nl-b.phi)*min(1,(b.assist?6:4.2)*dt);b.om=(b.om||0)+(om-(b.om||0))*min(1,7*dt)}
 if(!b.crash)b.psi+=b.om*dt;
 // pitch
 const ahead=on?b.vf*.35:b.vf*clamp(b.tg,.1,1.2),m=(hAt(b.x+fx*(ahead+.6),b.z+fz*(ahead+.6))-hAt(b.x+fx*(ahead-.6),b.z+fz*(ahead-.6)))/1.2,m0=(hAt(b.x+fx*.7,b.z+fz*.7)-hAt(b.x-fx*.7,b.z-fz*.7))/1.4,rel=wrap(b.th-Math.atan(m0));
 if(!b.crash){let l=-b.lean;if(on&&b.assist){if(l*rel>0&&abs(rel)>.26)l=0;const r=clamp(rel,-1.3,1.3);if(!(b.gr&&b.gf))b.w-=(r*6+sign(r)*max(0,abs(r)-.3)*46)*dt;b.w=clamp(b.w*(1-1.6*dt),-5,5)}
  else if(on&&!(b.gr&&b.gf)){const r=clamp(rel,-1.3,1.3),e=max(0,abs(r)-.42);if(l*rel<.2)b.w-=(sign(r)*e*38+b.w*(e?1.8:0))*dt}
  if(on)b.w+=(l*5.2-b.w*2.4-(b.gr&&b.gf?0:clamp(rel,-.9,.9)*(l>.3?2:7.5)))*dt;
  else{const fly=lerp(Math.atan(m),atan2(b.vy,max(4,b.vf))*.75,smooth(.3,1,b.tg));
   // assists: lean picks an attitude and the rider holds it. without them lean is a torque, and flips are yours to make or regret
   if(b.assist)b.w+=(clamp(wrap(fly+l*.4*smooth(.08,.35,b.tg)+(i.g-.5)*.05-max(i.b,i.rb)*.12-b.th)*30,-13,13)-b.w*9)*dt;
   else b.w+=((abs(l)>.15?l*5*(1-.45*smooth(.35,.8,wrap(b.th-fly)*sign(l))):clamp(wrap(fly-b.th)*16,-13,13))+(i.g-.4)*1.1-max(i.b,i.rb)*3.2-b.w*(abs(l)>.15?2.8:6.4))*dt;b.w=clamp(b.w,-6.5,6.5);b.vi=-b.vy;if(!b.air&&abs(b.steer)>.5&&v>8&&b.vy>1)b.vy*=.9;b.air+=dt}
  if(on&&b.air){if(b.air>.3){b.soak=clamp(.45+(b.vi||0)*.09,0,1);if(b.air>.6&&rel<(b.assist?-.38:-.2))b.hs=min(1,b.air*.6);b.landed={t:b.air,rel,vi:b.vi||0,yaw:wrap(atan2(-b.vz,b.vx)-b.psi)};const y=abs(b.landed.yaw),hard=b.vi>3.5;if(v>6&&y>(b.assist?1.25:.8))wipe(b,'Landed sideways');else if(hard&&rel<-(b.assist?1.15:.8))wipe(b,'Landed on the front wheel');else if(hard&&rel>(b.assist?1.5:1.3))wipe(b,'Landed too far back')}b.air=0}
  const hy=b.y+.9*cos(b.th)*cos(b.phi),hx=b.x-fx*.9*sin(b.th),hz=b.z-fz*.9*sin(b.th);if(hy<hAt(hx,hz)+.14&&!b.crash)wipe(b,rel>0?'Looped out':'Over the bars');
 }else b.w*=1-3*dt;
 b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt;b.th+=b.w*dt;
 const gy=hAt(b.x,b.z)+(b.crash?.6:.16);if(b.y<gy){b.y=gy;if(b.vy<0)b.vy=0}
 // front brake while leaned right over makes the front push wide. hold it there without assists and it tucks
 if(!b.assist&&!b.crash&&on){const k=smooth(.45,.8,abs(b.phi))*smooth(.5,.9,i.b)*smooth(5,9,v);b.wash=max(0,(b.wash||0)+(k>.25?k:-2.5)*dt);if(b.wash>.95)wipe(b,'Front wheel tucked')}else b.wash=0;
 // chewing up the dirt
 b.rutD+=abs(b.vf)*dt;if(b.rutD>.45){b.rutD=0;if(b.gr&&maskAt(b.x,b.z)>.5)rut(b.x-fx*WX,b.z-fz*WX,(1+(T.soft||0)*.8)*(.0022+min(b.slip,5)*.0016)+(b.sideSlip>1?.003:0))}
}
function wipe(b,why){const fx=cos(b.psi),fz=-sin(b.psi);b.crash=1.9;b.why=why;b.fall=b.phi<0?-1:1;b.body={x:b.x,y:max(b.y+.4,hAt(b.x,b.z)+.5),z:b.z,vx:b.vx*.85+fx,vy:max(1.5,b.vy*.3)+1.8,vz:b.vz*.85+fz,a:b.th,w:-6};b.vx*=.6;b.vz*=.6;b.justCrashed=true}
/* progress along the lap: search near the last known point only, so cutting across gains nothing */
function track(b){const M=T.M;let bi=b.ti,bd=1e9;for(let k=-24;k<=44;k+=2){const i=((b.ti+k)%M+M)%M,d=(b.x-T.cx[i])**2+(b.z-T.cz[i])**2;if(d<bd){bd=d;bi=i}}
 const rel=i=>((i-T.start)%M+M)%M,a=rel(b.ti),c=rel(bi);let ev=0;if(a>M*.75&&c<M*.25){b.lap++;ev=1}else if(a<M*.25&&c>M*.75)b.lap--;
 b.ti=bi;b.s=c*T.ds;b.off=sqrt(bd);if(maskAt(b.x,b.z)>.4)b.off=min(b.off,T.w);b.lat=-(b.x-T.cx[bi])*T.dz[bi]+(b.z-T.cz[bi])*T.dx[bi];return ev}
const prog=b=>b.lap*T.L+b.s+(b.ahead||0);
/* rivals look ahead: move over for a slower or fallen rider, then drift back to their own line */
function traffic(list,me,dt){for(const b of list){if(b===me||b.crash)continue;let want=0,near=1e9;const p=prog(b);for(const o of list){if(o===b||o.off_)continue;const d=prog(o)-p;if(d<.8||d>4+b.vf*.55||d>near)continue;if(!o.crash&&b.vf<o.vf+.4)continue;const e=o.lat-b.lat;if(abs(e)>1.5)continue;near=d;want=(abs(e)<.15?(b.id%2?1:-1):-sign(e))*(1.7-abs(e))}const g=clamp((b.lat-b.line)+want,-2.6,2.6);b.dg=(b.dg||0)+((want?g:0)-(b.dg||0))*min(1,(want?2.6:.8)*dt)}}
function aiDrive(b,skill){
 if(b.crash)return;const M=T.M,v=max(0,b.vf),J=q=>T.jy[(b.ti+round(q/T.ds))%M],face=v>8&&(J(v*.35)>.35||J(v*.7)>.35)&&J(0)<J(v*.35)+.3,la=round((T.gate&&b.lap<0?26:face?8+v*.9:4.5+v*.42)/T.ds),i=(b.ti+la)%M,k=T.kk[(b.ti+round((6+v*.5)/T.ds))%M];
 const lat=clamp(b.line+(b.dg||0)-sign(k)*smooth(.02,.05,abs(k))*1.6,-T.w+1.3,T.w-1.3),tx=T.cx[i]-T.dz[i]*lat,tz=T.cz[i]+T.dx[i]*lat;
 const e=wrap(atan2(-(tz-b.z),tx-b.x)-b.psi),on=b.gr||b.gf;b.in.s=on?clamp(-e*2.6,-1,1):0;
 const wd=clamp((b.off-T.w+1)/4,0,1),tv=T.vmax[(b.ti+round(v*.18/T.ds))%M]*skill*(1-.3*wd);b.in.b=on&&v>tv+1.2?clamp((v-tv)*.3,0,1):0;b.in.g=v<tv?clamp((tv-v)*.7+.25,0,1)*min(1,.62+skill*.38):0;
 const fx=cos(b.psi),fz=-sin(b.psi),m=(hAt(b.x+fx*.7,b.z+fz*.7)-hAt(b.x-fx*.7,b.z-fz*.7))/1.4,r=wrap(b.th-Math.atan(m));b.in.rb=0;b.in.l=on&&r>.35?1:0;if(on&&r>.5)b.in.g=0;b.in.c=0}
