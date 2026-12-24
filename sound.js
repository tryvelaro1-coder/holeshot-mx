/* Engine sound built from the gas pulses up, not from recordings.
   Each firing sends a pressure pulse down the exhaust; the pipe reflects it back and rings, the silencer body colours it.
   Loops are rendered at several engine speeds on and off the throttle, then blended live as the revs move. */
/* electric motor: whine at whole multiples of shaft speed, gear mesh, and a little chain and tyre noise */
function renderMotor(rpm,load,sr,road){const f=rpm/60,revs=max(4,round(f*.85)),N=round(revs*sr/f),o=new Float32Array(N),R=rng(round(rpm)+load);
 const H=road?load?[[3,.5],[6,.42],[12,.34],[24,.1],[10,.26],[20,.1],[1,.14]]:[[3,.32],[10,.3],[20,.12],[12,.12],[1,.18]]:load?[[8,.5],[16,.3],[24,.42],[48,.16],[19,.26],[38,.12],[1,.12]]:[[8,.3],[19,.34],[38,.14],[24,.12],[1,.16]];for(const[k,a]of H){if(k*f>sr*.4)continue;const w=TAU*k*revs/N,p=R()*TAU;for(let n=0;n<N;n++)o[n]+=a*sin(w*n+p+.25*sin(TAU*revs*n/N))}
 let q=0;const nz=new Float32Array(N);for(let p=0;p<2;p++)for(let n=0;n<N;n++){if(!p)nz[n]=R()-.5;q+=.22*(nz[n]-q);if(p)o[n]+=q*(load?.75:.6)*(.55+.45*sin(TAU*13*revs*n/N))}
 let rms=0;for(const v of o)rms+=v*v;rms=sqrt(rms/N)||1;for(let n=0;n<N;n++)o[n]=Math.tanh(o[n]/rms*(load?.42:.28))*.8;return o}
function renderEngine(sp,rpm,load,sr){if(sp.ev)return renderMotor(rpm,load,sr,sp.road);
 /* road engines: several cylinders into one pipe. evenly spaced pulses scream, unevenly spaced ones throb */
 const fire=sp.fire||[0],nc=fire.length,many=nc>1,CY=[1,.9,1.07,.95],two=sp.stroke==2,big=sqrt(sp.cc/nc/(two?125:250)),f=rpm/60,per=two?1:2;let revs=max(16,round(f*.85/per)*per);const N=round(revs*sr/f),R=rng(round(rpm)+(load?7:3)+sp.cc),e=new Float32Array(N),add=(i,v)=>{e[((i%N)+N)%N]+=v};
 const t1=(two?.00021:.00042)*big,t2=(two?.00075:.0013)*big;let weak=0;
 for(let r=0;r<revs;r+=per)for(let c=0;c<nc;c++){const at=round((r+fire[c]+(R()-.5)*(many?load?.004:.014:load?.008:.03))*sr/f);let A=(load?1+(R()-.5)*(many?.1:.16):.5+(R()-.5)*.35)*(many?CY[c]:1);
  if(two&&!load){weak=!weak&&R()<.72;if(weak)A*=.22} // off the gas a two-stroke fires unevenly: ring-ding-ding
  if(!two&&!load&&R()<.14/nc)A*=many?3:2.3; // and a four-stroke pops on the overrun
  const L=round(sr*(two?.0052:.009));for(let k=0;k<L;k++){const t=k/sr;add(at+k,A*((t/t1)*exp(1-t/t1)-.42*(t>t1*3?((t-t1*3)/t2)*exp(1-(t-t1*3)/t2):0)+(R()-.5)*(load?many?.42:.75:.4)*exp(-t/(two?.0012:.002))))}
  // reed, ring and gear noise from the bottom end
  const m=round(at+sr/f*.46);for(let k=0;k<sr*.0016;k++)add(m+k,(R()-.5)*.22*exp(-k/sr/.0005))}
 // exhaust as a delay line with a lossy reflection; two passes so the loop joins itself
 const d1=max(2,round(sr*(two?.00315*sqrt(big):nc>2?sp.cc<800?.0034:.004:many?.0055:.0047))),d2=max(2,round(d1*(two?.46:.61))),g1=two?.6:-.52,g2=two?-.27:.2,y=new Float32Array(N);let a=0,b=0;const lp=two?.52:.36;
 for(let p=0;p<3;p++)for(let n=0;n<N;n++){a+=lp*(y[(n-d1+N*2)%N]-a);b+=lp*(y[(n-d2+N*2)%N]-b);y[n]=e[n]+g1*a+g2*b}
 // radiation at the tailpipe behaves like a derivative, then the canister rings
 const bands=two?[[330/sqrt(big),2.2,.9],[1180,4.5,.75],[2350,4,.5],[4100,2.6,.34]]:nc>2?[[sp.cc<800?260:215,1.3,.7],[sp.cc<800?560:470,1.9,1.15],[sp.cc<800?1320:1120,2.3,1.1],[2800,2,.7]]:many?[[92,1.4,1],[205,2,1.25],[610,2,1.15],[1500,1.8,.6]]:[[125/big,1.5,.75],[290/big,2.2,1.15],[780,2.2,1.25],[1900,2,.7]],o=new Float32Array(N);for(let n=0;n<N;n++)o[n]=(y[n]-y[(n-1+N)%N])*(two?1.5:1.3)+y[n]*(two?.22:.26);
 const x=o.slice();for(const[fc,Q,g]of bands){const w=TAU*fc/sr,al=sin(w)/(2*Q),c=cos(w),a0=1+al;let x1=0,x2=0,y1=0,y2=0;for(let p=0;p<2;p++)for(let n=0;n<N;n++){const i=x[n],v=(al*(i-x2)-(-2*c)*y1-(1-al)*y2)/a0;x2=x1;x1=i;y2=y1;y1=v;if(p)o[n]+=v*g*2.2}}
 let mean=0,rms=0;for(const v of o)mean+=v;mean/=N;for(let n=0;n<N;n++){o[n]-=mean;rms+=o[n]**2}rms=sqrt(rms/N)||1;const dr=load?1.15:.7;for(let n=0;n<N;n++)o[n]=Math.tanh(o[n]/rms*dr*.62)*.8;return o}

let ac,mix,fx,duckG=null,banks={},voice=null,others=[],amb={};
const POINTS=S=>[S.idle,S.rated*.3,S.rated*.44,S.rated*.58,S.rated*.73,S.rated*.88,S.limit].map(r=>r*1000);
function buf(d){const b=ac.createBuffer(1,d.length,ac.sampleRate);b.copyToChannel(d,0);return b}
function bank(S){return banks[S.id]??=POINTS(S).map(r=>({r,on:buf(renderEngine(S,r,1,ac.sampleRate)),off:buf(renderEngine(S,r,0,ac.sampleRate))}))}
function loopSrc(b,out){const s=ac.createBufferSource(),g=ac.createGain();s.buffer=b;s.loop=true;g.gain.value=0;s.connect(g);g.connect(out);s.start(0,Math.random()*b.duration);return{s,g}}
function audioInit(){if(ac){ac.resume();return true}try{ac=new AudioContext();mix=ac.createDynamicsCompressor();mix.threshold.value=-14;mix.ratio.value=3;duckG=ac.createGain();mix.connect(duckG);duckG.connect(ac.destination);fx=ac.createGain();
  const wet=ac.createConvolver();amb.wet=ac.createGain();fx.connect(mix);fx.connect(wet);wet.connect(amb.wet);amb.wet.connect(mix);amb.conv=wet;
  const n=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate),d=n.getChannelData(0);let p=0;for(let i=0;i<d.length;i++){const w=Math.random()*2-1;p=.97*p+.03*w;d[i]=w*.5+p*4}
  const nz=(f,q,t)=>{const s=ac.createBufferSource(),b=ac.createBiquadFilter(),g=ac.createGain();s.buffer=n;s.loop=true;b.type=t||'bandpass';b.frequency.value=f;b.Q.value=q;g.gain.value=0;s.connect(b);b.connect(g);g.connect(fx);s.start(0,Math.random());return{b,g}};amb.wind=nz(420,.4);amb.dirt=nz(900,.7);amb.crowd=nz(620,.9);amb.susp=nz(240,1);amb.skid=nz(1300,6);amb.rain=nz(3600,.35);return true}catch{ac=null;return false}}
/* the sound of the place: open air, a covered stadium, or streets between tall buildings */
function room(dome){const city=dome=='city';if(city)dome=false;const s=dome?2.1:city?1.3:.55,n=round(ac.sampleRate*s),b=ac.createBuffer(2,n,ac.sampleRate);for(let c=0;c<2;c++){const d=b.getChannelData(c);let l=0;for(let i=0;i<n;i++){const t=i/n;l+=.35*((Math.random()*2-1)-l);d[i]=l*(1-t)**(dome?2.4:city?3.2:4)*(dome||city?1:(i/ac.sampleRate>.06?1:.15))}}amb.conv.buffer=b;amb.wet.gain.value=dome?.32:city?.13:.14;amb.dome=dome}
function setVoice(S,rivalSpecs){if(!ac)return;const kill=v=>v&&v.forEach(q=>{q.s.stop();q.g.disconnect()});if(voice){kill(voice.on);kill(voice.off);voice.g.disconnect()}others.forEach(o=>{o.v.s.stop();o.p.disconnect()});
 const g=ac.createGain(),tone=ac.createBiquadFilter();tone.type='lowpass';tone.frequency.value=9000;g.connect(tone);tone.connect(fx);const B=bank(S);voice={S,g,tone,B,on:B.map(q=>loopSrc(q.on,g)),off:B.map(q=>loopSrc(q.off,g)),load:0};
 others=rivalSpecs.map(S=>{const K=bank(S)[4],p=ac.createStereoPanner();p.connect(fx);return{S,r:K.r,p,v:loopSrc(K.on,p)}})}
function soundFrame(me,riders,cam,on,helmet,dt){
 if(!ac||!voice)return;const t=ac.currentTime,S=(p,v,k=.02)=>p.setTargetAtTime(v,t,k);if(!on){S(voice.g.gain,0);others.forEach(o=>S(o.v.g.gain,0));for(const k of['wind','dirt','crowd','susp','rain','skid'])S(amb[k].g.gain,0);return}
 const rpm=(me.crash?me.sp.idle:me.rpm)*1000*(1+(Math.random()-.5)*(me.sp.ev?.001:me.rpm<3?.03:.006)),want=me.crash||me.shift>0&&!me.clutch||me.cut?0:me.in.g;voice.load+=(want-voice.load)*min(1,dt*(me.shift||me.cut?45:16));const B=voice.B;let i=0;while(i<B.length-2&&rpm>B[i+1].r)i++;const f=clamp((rpm-B[i].r)/(B[i+1].r-B[i].r),0,1);
 B.forEach((b,k)=>{const w=k==i?cos(f*PI/2):k==i+1?sin(f*PI/2):0,rt=clamp(rpm/b.r,.4,2.2);for(const[v,l]of[[voice.on[k],voice.load],[voice.off[k],1-voice.load]]){v.s.playbackRate.setTargetAtTime(rt,t,.012);S(v.g.gain,w*sqrt(max(0,l)),.012)}});
 S(voice.g.gain,(helmet?.34:.42)*(me.sp.ev?smooth(.05,1.2,me.rpm)*(.3+.2*voice.load+.25*rpm/(me.sp.limit*1000)):.42+.38*voice.load+.2*rpm/(me.sp.limit*1000)));S(voice.tone.frequency,helmet?3400+voice.load*1500:6500+voice.load*5000);
 const near=riders.filter(b=>b!==me).map(b=>({b,d:hypot(b.x-cam.position.x,b.z-cam.position.z)}));others.forEach((o,n)=>{const q=near[n];if(!q)return S(o.v.g.gain,0);const dx=q.b.x-cam.position.x,dz=q.b.z-cam.position.z,e=cam.matrixWorld.elements,pan=(dx*e[0]+dz*e[2])/max(1,q.d),vr=((q.b.vx-me.vx)*dx+(q.b.vz-me.vz)*dz)/max(1,q.d);S(o.p.pan,clamp(pan*.85,-1,1),.05);o.v.s.playbackRate.setTargetAtTime(clamp(q.b.rpm*1000/o.r*(1-vr/340),.3,1.8),t,.03);S(o.v.g.gain,q.b.crash?0:.2*(.45+.55*q.b.in.g)/(1+(q.d/7)**1.6),.05)});
 const v=hypot(me.vx,me.vz);S(amb.rain.g.gain,T?.rain?.07:0,.3);
 if(T?.street&&me.sp.road&&mode!='menu'){// wind drops in a slipstream, tyres hum, sliding squeals, a wall grinds, and everything booms under the hotel
  const under=smooth(1206,1220,me.s)*(1-smooth(1272,1286,me.s)),stands=me.s>2300||me.s<430,slide=me.crash?0:min(1,max(0,(me.slip||0)-2)*.25+max(0,(me.sideSlip||0)-1.5)*.4),grind=me.scs||me.crash&&v>4?1:0;S(amb.wet.gain,.13+.5*under,.12);S(amb.wind.g.gain,min(.24,v*v*.000042)*(1-.4*(me.dft||0))*(1-.25*(me.tuck||0))*(helmet?1.5:1),.1);S(amb.wind.b.frequency,260+v*13,.1);S(amb.dirt.g.gain,me.gr&&!me.crash?min(.045,v*.0009)+(T.rain?min(.07,v*.0016):0)+(me.kerb?.09:0):0,.04);S(amb.dirt.b.frequency,T.rain?1700+v*12:420+v*8,.1);S(amb.skid.g.gain,grind?.2:slide*.11,.02);S(amb.skid.b.frequency,grind?2500+Math.random()*500:1050+slide*350,.03);if(!(cheer.until>t))S(amb.crowd.g.gain,stands?.028+.01*sin(t*.7):.006,.5);return}
 S(amb.skid.g.gain,0);S(amb.wind.g.gain,min(.1,v*v*.00016)*(helmet?1.6:1),.1);S(amb.wind.b.frequency,300+v*22,.1);S(amb.dirt.g.gain,me.gr?min(.16,v*.0035+min(me.slip,5)*.022+(me.sideSlip||0)*.012):0,.04);S(amb.dirt.b.frequency,700+v*30,.1);if(!(cheer.until>t))S(amb.crowd.g.gain,amb.dome?.05+.02*sin(t*.7):.006,.3)}
function hit(a,f=95){if(!ac||opt.mute)return;const o=ac.createOscillator(),v=ac.createGain(),t=ac.currentTime;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(f*.33,t+.16);v.gain.setValueAtTime(a,t);v.gain.exponentialRampToValueAtTime(.001,t+.22);o.connect(v);v.connect(fx);o.start();o.stop(t+.24);amb.susp.g.gain.setValueAtTime(a*.9,t);amb.susp.g.gain.exponentialRampToValueAtTime(.0005,t+.2)}
/* the start lights */
function beep(f,len,a){if(!ac||opt.mute)return;const o=ac.createOscillator(),v=ac.createGain(),t=ac.currentTime;o.frequency.value=f;v.gain.setValueAtTime(0,t);v.gain.linearRampToValueAtTime(a,t+.008);v.gain.setValueAtTime(a,t+len-.03);v.gain.linearRampToValueAtTime(0,t+len);o.connect(v);v.connect(mix);o.start();o.stop(t+len+.02)}
function clang(){if(!ac||opt.mute)return;const t=ac.currentTime;for(const[f,a]of[[212,.2],[533,.13],[871,.1],[1490,.07],[2310,.04]]){const o=ac.createOscillator(),v=ac.createGain();o.frequency.value=f;o.type='triangle';v.gain.setValueAtTime(a,t);v.gain.exponentialRampToValueAtTime(.0005,t+.5);o.connect(v);v.connect(fx);o.start();o.stop(t+.55)}hit(.35,120)}
