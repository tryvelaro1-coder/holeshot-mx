/* Light, sky, shadows, dirt textures and grass. Everything heavy is drawn once by the graphics chip when a track loads. */

/* ---------- Sunlight and haze, shared by every lit material ----------
   light 0 is the sun with a sharp shadow map that follows you. light 1 never lights anything: it carries one still
   shadow map of the whole track, and its colour is how much the haze glows towards the sun. */
{const C=THREE.ShaderChunk,s=C.lights_fragment_begin,a=s.indexOf('#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )'),b=s.indexOf('#if ( NUM_RECT_AREA_LIGHTS > 0 )');
C.lights_pars_begin='#define LIT\n'+C.lights_pars_begin;
C.lights_fragment_begin=s.slice(0,a)+`#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )
 getDirectionalLightInfo(directionalLights[0],directLight);
 #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
 #ifdef THIN
 if(receiveShadow)directLight.color*=sunShade();
 #else
 // whatever faces away from the sun is dark already: no need to ask the shadow map
 if(receiveShadow&&max(dot(geometryNormal,directLight.direction),dot(geometryClearcoatNormal,directLight.direction))>0.)directLight.color*=sunShade();
 #endif
 #endif
 #if NUM_DIR_LIGHTS > 1
 // floodlights: overlapping pools of light on the floor of the stadium
 if(directionalLights[1].color.r<0.){vec3 w=cameraPosition-vViewPosition*mat3(viewMatrix);directLight.color*=.74+.5*sin(w.x*.13+1.4*sin(w.z*.06))*sin(w.z*.15+1.+sin(w.x*.07));}
 #endif
 #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 1
 // the city at night: how bright the lamps are at this spot, read from the map of the streets
 if(directionalLights[1].color.b<0.){vec3 g=vDirectionalShadowCoord[1].xyz;float y=800.-g.z*1800.;vec2 k=abs(g.xy-.5);vec3 lp=max(k.x,k.y)<.499?texture2D(directionalShadowMap[1],g.xy).rgb*(1.-.95*smoothstep(5.,19.,y)):vec3(0.);directLight.color*=max(lp.r,max(lp.g,lp.b));reflectedLight.directDiffuse+=lp*(.52+.3*dot(geometryNormal,viewMatrix[1].xyz))*material.diffuseColor;}
 #endif
 #ifdef MICRO
 directLight.color*=micro;
 #endif
 RE_Direct(directLight,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);
 #ifdef THIN
 reflectedLight.directDiffuse+=directLight.color*diffuseColor.rgb*THIN*(.35+1.5*pow(max(dot(-geometryViewDir,directLight.direction),0.),3.))*.3183;
 #endif
#endif
`+s.slice(b);
C.shadowmap_pars_fragment+=`
#if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
float sdp(sampler2D m,vec2 u){return unpackRGBAToDepth(texture2D(m,u));}
float sunShade(){
 vec3 c=vDirectionalShadowCoord[0].xyz;c.z+=directionalLightShadows[0].shadowBias;float tx=1./directionalLightShadows[0].shadowMapSize.x;
 float a=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2832,near=0.,s=1.,f=1.;vec2 e=abs(c.xy-.5);float edge=smoothstep(.49,.44,max(e.x,e.y));
 if(edge>0.&&c.z<1.){
  #if defined(LITE)||defined(EASY)
  float r=1.6*tx;const int N=5;
  #else
  #ifdef BIKE
  // close to the eye: many samples, so branches do not leave a dotted pattern on the plastic. further off a few will do, smoothed over at the end
  bool cl=dot(vViewPosition,vViewPosition)<6.;
  #else
  const bool cl=true;
  #endif
  float bd=0.,bn=0.;if(cl)for(int i=0;i<6;i++){float t=a+float(i)*2.39996,q=sqrt((float(i)+.5)/6.)*11.*tx;float d=sdp(directionalShadowMap[0],c.xy+vec2(cos(t),sin(t))*q);if(d<c.z-.0005-q*.1){bd+=d;bn+=1.;}}
  #ifdef BIKE
  float r=(bn>0.?clamp((c.z-bd/bn)*SPAN*PENU,1.4,11.):1.6)*tx;int N=cl?18:5;
  #else
  float r=bn>0.?clamp((c.z-bd/bn)*SPAN*PENU,1.2,11.)*tx:0.;const int N=11;if(bn<.5)s=1.;else if(bn>5.5)s=0.;else
  #endif
  #endif
  {for(int i=0;i<N;i++){float t=a+float(i)*2.39996,q=sqrt((float(i)+.5)/float(N))*r;near+=step(c.z-q*.07,sdp(directionalShadowMap[0],c.xy+vec2(cos(t),sin(t))*q));}s=near/float(N);}}
 #if NUM_DIR_LIGHT_SHADOWS > 1
 vec3 g=vDirectionalShadowCoord[1].xyz;g.z+=directionalLightShadows[1].shadowBias;vec2 k=abs(g.xy-.5);
 if(directionalLightShadows[1].shadowRadius>2.5)return mix(1.,s,edge);bool st=directionalLightShadows[1].shadowRadius>1.5;// in the city the still map always counts: towers further off than the sharp map can see
 if((edge<1.||st)&&max(k.x,k.y)<.499&&g.z<1.){float t2=1./directionalLightShadows[1].shadowMapSize.x;f=0.;
  #if defined(LITE)||defined(EASY)
  const int M=4;
  #else
  const int M=7;
  #endif
  for(int i=0;i<M;i++){float t=a+float(i)*2.39996,q=sqrt((float(i)+.5)/float(M))*1.9*t2;f+=step(g.z,sdp(directionalShadowMap[1],g.xy+vec2(cos(t),sin(t))*q));}f/=float(M);}
 if(st)return min(f,mix(1.,s,edge));
 #endif
 return mix(f,s,edge);}
#endif
`.replace(/SPAN/g,'239.').replace(/PENU/g,'.75');
/* haze takes the colour of the sky behind it: thicker low down, and glowing around the sun */
C.fog_fragment=`#ifdef USE_FOG
 {float fd=max(0.,vFogDepth-fogNear*.25);
 #ifdef LIT
 vec3 vd=normalize(-vViewPosition);float up=dot(vd,viewMatrix[1].xyz),k=1.-exp(-pow(fd/fogFar*1.55,1.25)*mix(1.,.45,smoothstep(0.,.22,up)));
 vec3 fc=fogColor;
 #if NUM_DIR_LIGHTS > 1
 float mu=max(dot(vd,directionalLights[0].direction),0.);fc+=max(directionalLights[1].color,0.)*(pow(mu,3.)*.35+pow(mu,14.)*.65);
 #endif
 gl_FragColor.rgb=mix(gl_FragColor.rgb,fc,k);
 #else
 gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,1.-exp(-pow(fd/fogFar*1.55,1.25)));
 #endif
 }
#endif`}
const farSun=new THREE.DirectionalLight(0x000000,1);
/* the still shadow map: whole track, drawn once, without bikes */
function farShadows(d,W,H){if(d.dark)return lampMap(d);if(lampRT&&farSun.shadow.map===lampRT)farSun.shadow.map=dayMap;const c=!!d.street,r=hypot(W,H)+18,n=LITE?2048:4096,s=farSun.shadow,L=V(...d.sunv).normalize();s.radius=c?2:1;if(s.mapSize.x!=n)s.mapSize.setScalar(n);farSun.castShadow=!d.night;farSun.position.copy(L).multiplyScalar(c?900:320);farSun.target.position.set(0,0,0);Object.assign(s.camera,{left:-r,right:r,top:r,bottom:-r,near:c?100:20,far:c?1900:640});s.camera.updateProjectionMatrix();s.autoUpdate=false;s.needsUpdate=!d.night;s.bias=c?-.00016:-.0004;s.normalBias=.14;if(!farSun.parent)scene.add(farSun,farSun.target);farSun.updateMatrixWorld();farSun.target.updateMatrixWorld();
 if(d.night)return;const hid=scene.children.filter(o=>o!==world&&!o.isLight&&o.visible&&o!==sun.target&&o!==farSun.target);for(const o of hid)o.visible=false;for(const m of lods)m.visible=true;mobFrame(true);ren.setRenderTarget(skyMean);ren.render(scene,cam);ren.setRenderTarget(null);for(const o of hid)o.visible=true}

/* ---------- Sky ---------- */
const N3=`float h3(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
`;
const SKYF=`uniform vec3 sd,gn,sl;uniform float cov,hz,sI,seed,ovr;
const float Re=6360.,Ra=6460.;const vec3 bR=vec3(.0058,.01356,.0331),bO=vec3(.00065,.00188,.000085);
${N3}
float rs(vec3 o,vec3 d,float r){float b=dot(o,d);return -b+sqrt(max(0.,b*b-dot(o,o)+r*r));}
vec3 dn(float h){return vec3(exp(-h/8.),exp(-h/1.2)*hz,max(0.,1.-abs(h-25.)/15.));}
vec3 ex(vec3 o){return exp(-(bR*o.x+.0044*o.y+bO*o.z));}
vec3 sT(vec3 p){float L=rs(p,sl,Ra),t=L/8.;vec3 o=vec3(0.);for(int i=0;i<8;i++){o+=dn(max(0.,length(p+sl*t*(float(i)+.5))-Re))*t;}return ex(o);}
vec3 air(vec3 r){vec3 o=vec3(0.,Re+.2,0.);float L=rs(o,r,Ra),mu=dot(r,sd),g=.78;vec3 od=vec3(0.),R=vec3(0.),M=vec3(0.),Q=vec3(0.);float a=0.;
 for(int i=0;i<26;i++){float b=L*pow((float(i)+1.)/26.,2.2),dt=b-a,t=(a+b)*.5;a=b;vec3 p=o+r*t,e=dn(length(p)-Re);od+=e*dt*.5;vec3 T=ex(od),S=sT(p);od+=e*dt*.5;R+=e.x*dt*T*S;M+=e.y*dt*T*S;Q+=(bR*e.x+.004*e.y)*dt*T*(S*.6+.4*vec3(dot(S,vec3(.333))));}
 float pR=.0597*(1.+mu*mu),pM=.1194*(1.-g*g)*(1.+mu*mu)/((2.+g*g)*pow(1.+g*g-2.*g*mu,1.5));return sI*(R*bR*pR+M*.004*pM+Q*.042);}
const float C0=1.25,C1=3.1;
float cd(vec3 p,bool fine){float h=(p.y-C0)/(C1-C0);if(h<0.||h>1.)return 0.;vec3 q=p+vec3(seed,0.,seed*1.7);float w=n3(vec3(q.xz*.17,1.7))*.7+n3(vec3(q.xz*.43,5.2))*.3,c=smoothstep(1.-cov,1.33-cov,w);if(c<=.08)return 0.;c=(c-.08)/.92;
 float tp=mix(.22,1.,c*c),pf=c*smoothstep(0.,.06,h)*smoothstep(tp,tp*.3,h);if(pf<=.01)return 0.;float b=smoothstep(.14,.82,n3(q*vec3(1.05,1.3,1.05))*.52+n3(q*2.4+3.)*.3+n3(q*5.3+9.)*.18);float d=clamp((b-1.+pf)/max(pf,.05),0.,1.);
 if(fine&&d>0.)d=clamp(d-(1.-d)*(n3(q*11.)*.6+n3(q*24.)*.4)*.42,0.,1.);return d;}
float hg(float m,float g){return .0796*(1.-g*g)/pow(1.+g*g-2.*g*m,1.5);}
void main(){float y=u.y*u.y,az=(u.x-.5)*6.2831853;vec3 r=vec3(cos(az)*sqrt(1.-y*y),y,sin(az)*sqrt(1.-y*y));vec3 c=air(r),o=vec3(0.,Re+.2,0.),top=air(normalize(vec3(-sd.x*.3,1.,-sd.z*.3)));float A=0.,mu=dot(r,sd);
 vec3 sc=sT(vec3(0.,Re+2.4,0.))*sI*.36;
 if(ovr>.5){float t=1.4/(y+.09);vec2 q=r.xz*t+seed;float n=n3(vec3(q*.55,1.))*.5+n3(vec3(q*1.3,4.))*.27+n3(vec3(q*3.1,8.))*.15+n3(vec3(q*7.,2.))*.08;float th=smoothstep(.2,.85,n);vec3 gc=vec3(.86,.93,1.)*sI*.021;c=gc*mix(1.35,.52,th)*(.72+.6*y)*(1.+1.2*pow(max(mu,0.),5.));c=mix(c,gc*1.02,exp(-y*9.));A=1.;}
 else{
 {float t=rs(o,r,Re+9.);vec2 q=(r*t).xz*.07+seed;q=mat2(.82,.57,-.57,.82)*q;q.x*=.32;float w=n3(vec3(q*1.3,2.))*.42+n3(vec3(q*3.1+n3(vec3(q*2.,7.)),4.))*.26+n3(vec3(q*vec2(9.,14.),9.))*.18+n3(vec3(q*vec2(26.,44.),3.))*.14;w=pow(smoothstep(.46,.9,w),1.7)*.42*smoothstep(.02,.2,y)*min(1.,cov*1.2);c=mix(c,sc*(.25+.4*hg(mu,.7)*6.)+top*.8,w);}
 if(cov>.01&&y>.004){float t0=rs(o,r,Re+C0),t1=rs(o,r,Re+C1),T=1.,dt=(t1-t0)/64.,j=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453);vec3 L=vec3(0.);float hz2=0.;
  if(t0<95.){for(int i=0;i<64;i++){float t=t0+dt*(float(i)+j);vec3 p=o+r*t;vec3 P=vec3(p.x,length(p)-Re,p.z);float d=cd(P,dt<.6);if(d>.004){float od=0.,l=0.;for(int k=0;k<5;k++){float s=.05*pow(1.95,float(k));l+=s;od+=cd(P+sd*(l-s*.5),false)*s;}
    float s=26.*d,h=(P.y-C0)/(C1-C0);vec3 e=vec3(0.);float a=1.,b=1.,g=1.;for(int k=0;k<4;k++){e+=b*mix(hg(mu,.8*g),hg(mu,-.25*g),.42)*exp(-od*26.*a);a*=.24;b*=.62;g*=.5;}
    vec3 E=e*sc*2.6+(top*mix(.55,1.35,h)+gn*mix(.5,.06,h))*mix(.62,1.,1.-d*.5);float x=exp(-s*dt);L+=T*E*(1.-x);T*=x;hz2+=(1.-x)*T;if(T<.015)break;}}
   A=1.-T;float fa=1.-exp(-t0*.021*(.6+.4*hz));vec3 cl=mix(L,c*A,fa);c=c*T+cl;}}
 }
 gl_FragColor=vec4(c,A);}`;
const NIGHTF=`uniform float seed;
${N3}
void main(){float y=u.y*u.y,az=(u.x-.5)*6.2831853;vec3 r=vec3(cos(az)*sqrt(1.-y*y),y,sin(az)*sqrt(1.-y*y));float t=1.4/(y+.1);vec2 q=r.xz*t+seed;float n=n3(vec3(q*.5,1.))*.5+n3(vec3(q*1.2,4.))*.28+n3(vec3(q*2.9,8.))*.15+n3(vec3(q*6.5,2.))*.07;float g=exp(-y*3.2);vec3 c=mix(vec3(.006,.009,.021),vec3(.052,.036,.05),g)+vec3(.05,.03,.036)*smoothstep(.36,.8,n)*(.35+.65*g);c+=vec3(.045,.024,.012)*exp(-y*9.);gl_FragColor=vec4(c,1.);}`;
let skyRT=null,skyMean=null;
/* returns the haze colours read back from the finished sky: away from the sun, and extra towards it */
function bakeSky(d){const w=LITE?2048:4096,h=LITE?512:1024;if(!skyRT){skyRT=new THREE.WebGLRenderTarget(w,h,{type:THREE.HalfFloatType,depthBuffer:false});skyRT.texture.wrapS=THREE.RepeatWrapping;skyMean=new THREE.WebGLRenderTarget(16,2,{depthBuffer:false})}
 const L=V(...d.sunv).normalize(),m=d.dark?qm(NIGHTF,{seed:{value:3.7}}):qm(SKYF,{sd:{value:L},sl:{value:V(L.x,d.low?d.low:L.y,L.z).normalize()},gn:{value:new THREE.Color(d.off[0]).multiplyScalar(.9*max(.15,L.y))},cov:{value:d.rain||d.snowf?1:d.cloud},hz:{value:d.haze||1.6},sI:{value:d.skyI||20},seed:{value:d.seed*3.7+(d.sky2||0)},ovr:{value:d.rain||d.snowf?1:0}}),g=ren.getContext(),n=LITE?8:4;
 skyRT.scissorTest=true;for(let i=0;i<n;i++){skyRT.scissor.set(w*i/n,0,w/n,h);pass(m,skyRT);g.flush()}skyRT.scissorTest=false;m.dispose();
 const q=qm('uniform sampler2D t;void main(){vec3 c=vec3(0.);for(int i=0;i<6;i++)c+=min(texture2D(t,vec2(u.x,u.y<.5?.07+float(i)*.022:.3+float(i)*.1)).rgb,vec3(4.));gl_FragColor=vec4(sqrt(c/24.),1.);}',{t:{value:skyRT.texture}}),b=new Uint8Array(16*2*4);pass(q,skyMean);ren.readRenderTargetPixels(skyMean,0,0,16,2,b);ren.setRenderTarget(null);q.dispose();
 const at=(i,j)=>[0,1,2].map(k=>(b[(j*16+i)*4+k]/255)**2*4),sa=(Math.atan2(L.z,L.x)/TAU+.5)*16,A=[0,0,0],S=[0,0,0],U=[0,0,0];let wa=0,ws=0;for(let i=0;i<16;i++){const c=cos((i+.5-sa)/16*TAU),p=at(i,0),t=at(i,1),x=max(0,.35-c),y=max(0,c)**4;wa+=x;ws+=y;for(let k=0;k<3;k++){A[k]+=p[k]*x;S[k]+=p[k]*y;U[k]+=t[k]/16}}
 for(let k=0;k<3;k++){A[k]/=wa;S[k]=max(0,S[k]/ws-A[k])}const l=.3*A[0]+.55*A[1]+.15*A[2],hz=d.rain||d.snowf?[1,1,1]:d.hue||[.85,.93,1.2];return{away:A.map((v,k)=>lerp(l,v,1.12)*hz[k]*.9),glow:S,top:U}}
function skyDome(d,env){const n=!!d.night;skyMat=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:{t:{value:0},S:{value:n?null:skyRT.texture},a:{value:new THREE.Color(d.sky[0])},b:{value:new THREE.Color(d.sky[1])},sd:{value:V(...d.sunv).normalize()},sc:{value:new THREE.Color(d.sun).multiplyScalar(d.rain||d.snowf||env?0:1)}},vertexShader:'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:n?'varying vec3 p;uniform vec3 a,b;void main(){gl_FragColor=vec4(mix(b,a,smoothstep(0.,.7,normalize(p).y)),1.);}':`varying vec3 p;uniform sampler2D S;uniform vec3 sd,sc;
 void main(){vec3 r=normalize(p);vec4 c=texture2D(S,vec2(atan(r.z,r.x)/6.2831853+.5,sqrt(max(r.y,0.))*.998+.001));float s=max(dot(r,sd),0.);c.rgb+=sc*(smoothstep(.99988,.99994,s)*60.+pow(s,2600.)*5.+pow(s,260.)*.5)*(1.-.96*c.a);gl_FragColor=vec4(c.rgb,1.);}`});const m=new THREE.Mesh(new THREE.SphereGeometry(1500,40,24),skyMat);m.renderOrder=-1;m.frustumCulled=false;return m}

/* ---------- Ground textures: drawn by the graphics chip into tiles that repeat without a seam.
   each tile keeps slope in red and green, height in blue and shade in alpha ---------- */
const N2=`float h2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec2 h22(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
float v2(vec2 p,vec2 P){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h2(mod(i,P)),h2(mod(i+vec2(1,0),P)),f.x),mix(h2(mod(i+vec2(0,1),P)),h2(mod(i+vec2(1,1),P)),f.x),f.y);}
`;
/* loose ground: rounded clods of several sizes on lumpy soil. cl: how many of each size, rp: wind ripples, un: lumps */
const TILEF=`uniform vec4 cl;uniform float rp,un,fb;
${N2}
vec2 lump(vec2 u,float P,float den,float sd){vec2 p=u*P,i=floor(p);vec2 b=vec2(0.);float wob=(v2(u*P*2.,vec2(P*2.))-.5)*.75+(v2(u*P*5.,vec2(P*5.))-.5)*.5;for(int a=-1;a<2;a++)for(int c=-1;c<2;c++){vec2 g=i+vec2(a,c),m=mod(g,P);float k=h2(m+sd);if(k>den)continue;vec2 o=h22(m+sd+7.)*.8+.1;vec2 d=p-g-o;float t=h2(m+sd+3.)*3.14;d=mat2(cos(t),sin(t),-sin(t),cos(t))*d;d.x*=1.+.9*h2(m+sd+4.);float r=mix(.14,.46,pow(h2(m+sd+5.),1.8)),e=mix(length(d),max(abs(d.x),abs(d.y))*1.1,.55)/r+wob;float h=(1.-smoothstep(.45,1.05,e))*r*(.62+.3*h2(m+sd+8.)+.5*(d.x+d.y)/r*(h2(m+sd+9.)-.5));if(h>b.x)b=vec2(h,.2+.8*h2(m+sd+6.));}return b/vec2(P,1.);}
void main(){float h=((v2(u*5.,vec2(5.))-.5)*.022+(v2(u*13.,vec2(13.))-.5)*.013+(v2(u*31.,vec2(31.))-.5)*.006)*un,s=.5+.22*(v2(u*7.,vec2(7.))-.5);
 float cr=(v2(u*90.,vec2(90.))-.5)*.0016+(v2(u*210.,vec2(210.))-.5)*.0011;h+=cr*(.4+un);
 if(rp>0.){float a=u.y*17.+1.1*(v2(u*4.,vec2(4.))-.5)*2.+.5*(v2(u*11.,vec2(11.))-.5),t=fract(a);float w=t<.7?t/.7:(1.-t)/.3;h+=(w*w*(3.-2.*w)-.5)*.0072*rp*(.45+.9*v2(u*6.+3.,vec2(6.)));s+=(w-.5)*.12*rp;}
 vec2 a=lump(u,13.,cl.x,1.),b=lump(u,31.,cl.y,2.),c=lump(u,72.,cl.z,3.),d=lump(u,170.,cl.w,4.);float TM=2.4;
 h+=max(max(a.x*.62,b.x*.8)*TM,max(c.x*.95,d.x*1.)*TM);s=mix(s,a.y,smoothstep(0.,.01,a.x)*.22);s=mix(s,b.y,smoothstep(0.,.004,b.x)*.34);s=mix(s,c.y,step(.0001,c.x)*.4);s+=(h2(floor(u*512.))-.5)*.1;
 if(fb>0.){float g=0.;for(int i=0;i<3;i++){float t=float(i)*1.05+.2;vec2 q=u*vec2(float(6+i*2),float(90+i*34));if(i==1)q=u.yx*vec2(8.,120.);if(i==2)q=vec2(u.x+u.y,u.y-u.x)*vec2(70.,9.);g=max(g,v2(q,i==0?vec2(6.,90.):i==1?vec2(8.,120.):vec2(140.,18.)));}h+=g*.012*fb;s=mix(s,g,.6*fb);}
 gl_FragColor=vec4(h,s,0.,1.);}`;
/* the racing surface: tyre lines that wander and cross, with knob prints pressed into them. 8 m across, 24 m along.
   heights are in metres, 15 cm up or down at most */
const RUTH=.3;
const TRACKF=`uniform float sf;
${N2}
void main(){vec2 m=u*vec2(8.,24.);float h=(v2(u*vec2(7.,21.),vec2(7.,21.))-.5)*(.034+.03*sf)+(v2(u*vec2(22.,66.),vec2(22.,66.))-.5)*.02+(v2(u*vec2(60.,180.),vec2(60.,180.))-.5)*.008,pk=0.;
 for(int i=0;i<15;i++){float f=float(i),a=h2(vec2(f,1.)),b=h2(vec2(f,2.)),c=h2(vec2(f,3.)),e=h2(vec2(f,4.)),v=u.y*6.2832;
  float x=(f+a*.9)/15.+(.012+.05*b*b)*sin(v+a*6.28)+.013*sin(v*2.+b*6.28)+.005*sin(v*5.+c*6.28)+.0016*sin(v*13.+e*6.28);float d=u.x-x;d-=floor(d+.5);d*=8.;float w=.055+.016*c,q=abs(d),fr=e*e,on=smoothstep(-.85,.75,.62*sin(v+c*6.28)+.38*sin(v*(2.+floor(a*2.))+b*6.28)+fr*.5),big=smoothstep(.62,.9,a);
  w*=(1.+step(.8,c)*.6+big*.9)*(1.+sf*.55);float D=(.007+.015*fr+.06*big)*(1.+sf*.2)*on,in_=1.-smoothstep(w*mix(.72,.35,sf),w*mix(1.34,1.7,sf),q);
  float rw=m.y/.062,ro=floor(rw),cx=(d/w*.5+.5)*(mod(ro,2.)<.5?3.:2.),kx=abs(fract(cx)-.5),ky=abs(fract(rw)-.5),kn=smoothstep(.44,.3,kx)*smoothstep(.42,.26,ky);
  float g=-D-kn*.0095*(.35+fr)*(1.-sf*.75)*on+(v2(u*vec2(160.,480.),vec2(160.,480.))-.5)*.004;h=mix(h,g,in_*min(1.,on*1.3));pk=mix(pk,(.35+.65*fr)*on,in_);
  h+=D*.66*exp(-pow((q-w*1.75)/(w*.6),2.))*(.45+1.1*v2(u*vec2(60.,180.)+f,vec2(60.,180.)));}
 gl_FragColor=vec4(h,pk,1.,1.);}`;
/* bends: everyone takes the same few lines, so they wear deep. 12 m across, the outside of the bend on the right */
const BENDF=`uniform float sf;
${N2}
void main(){vec2 m=vec2((u.x-.5)*12.,u.y*24.);float v=u.y*6.2832,h=(v2(u*vec2(13.,27.),vec2(13.,27.))-.5)*.05+(v2(u*vec2(33.,66.),vec2(33.,66.))-.5)*.034+(v2(u*vec2(90.,180.),vec2(90.,180.))-.5)*.014,pk=0.;
 for(int i=0;i<9;i++){float f=float(i),a=h2(vec2(f,11.)),b=h2(vec2(f,12.)),c=h2(vec2(f,13.)),e=h2(vec2(f,14.));bool main_=i<6;
  float x0=i==0?-3.5:i==1?-2.25:i==2?-.75:i==3?.75:i==4?2.35:i==5?3.75:-4.+8.*a;
  float x=x0+(main_?.2:.5)*sin(v+a*6.28)+.09*sin(v*2.+b*6.28)+.035*sin(v*5.+c*6.28)+.012*sin(v*13.+e*6.28),d=m.x-x,q=abs(d),w=main_?.1+.045*b:.06;
  float on=main_?smoothstep(-.95,-.35,sin(v*floor(1.+a*2.)+c*6.28)):smoothstep(-.2,.5,sin(v*2.+c*6.28)),D=(main_?.062+.05*c:.02)*(1.+sf*.35)*on,in_=1.-smoothstep(w*.5,w*1.5,q);
  float rw=m.y/.062,cx=(d/w*.5+.5)*(mod(floor(rw),2.)<.5?3.:2.),kn=smoothstep(.44,.3,abs(fract(cx)-.5))*smoothstep(.42,.26,abs(fract(rw)-.5));
  float g=-D*(1.-.35*min(1.,q*q/(w*w)))-kn*.009*(1.-sf*.5)*on+(v2(u*vec2(240.,480.),vec2(240.,480.))-.5)*.006;h=mix(h,g,in_*min(1.,on*1.3));pk=mix(pk,(.45+.5*e)*on,in_);
  h+=D*.8*exp(-pow((q-w*2.05)/(w*.75),2.))*(.35+1.3*v2(u*vec2(90.,180.)+f,vec2(90.,180.)));}
 gl_FragColor=vec4(h,pk,1.,1.);}`;
/* heights to slopes, height and shade. sz: tile size in metres, hs: height range in metres */
const SLOPEF=`uniform sampler2D t;uniform vec2 px,sz;uniform float hs,trk;void main(){float h=texture2D(t,u).r,s=texture2D(t,u).g;vec2 d=vec2(texture2D(t,u-vec2(px.x,0.)).r-texture2D(t,u+vec2(px.x,0.)).r,texture2D(t,u-vec2(0.,px.y)).r-texture2D(t,u+vec2(0.,px.y)).r)/(2.*px*sz);
 float a=0.;for(int i=0;i<12;i++){float g=float(i)*2.4,r=1.5+float(i)*1.1;a+=texture2D(t,u+vec2(cos(g),sin(g))*px*r).r;}float cv=clamp(.5+(h-a/12.)/hs*2.6,0.,1.);
 gl_FragColor=vec4(clamp(d*.4+.5,0.,1.),clamp(h/hs+.5,0.,1.),trk>.5?s:clamp(s*(.45+cv*1.1),0.,1.));}`;
function bakeTile(old,w,h,f,un,sz,hs,trk){const a=new THREE.WebGLRenderTarget(w,h,{type:THREE.HalfFloatType,depthBuffer:false,wrapS:THREE.RepeatWrapping,wrapT:THREE.RepeatWrapping}),b=old||new THREE.WebGLRenderTarget(w,h,{depthBuffer:false,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,wrapS:THREE.RepeatWrapping,wrapT:THREE.RepeatWrapping,anisotropy:LITE?4:12});
 const m=qm(f,un);pass(m,a);m.dispose();const n=qm(SLOPEF,{t:{value:a.texture},px:{value:new THREE.Vector2(1/w,1/h)},sz:{value:new THREE.Vector2(...sz)},hs:{value:hs},trk:{value:trk?1:0}});pass(n,b);n.dispose();a.dispose();ren.setRenderTarget(null);return b}
const TL={};
/* what the ground is made of on each kind of track: [clods of 4 sizes], ripples, lumps, fibres */
const SOIL={green:{d:[[.3,.42,.7,.85],0,1,0],o:[[.05,.12,.3,.5],0,1.1,1]},desert:{d:[[.16,.3,.6,.8],.25,.8,0],o:[[.06,.16,.4,.6],.9,.7,0]},beach:{d:[[.1,.16,.3,.6],.3,1.2,0],o:[[0,.02,.1,.3],1.1,.9,0]},snow:{d:[[.34,.46,.7,.8],0,1.1,0],o:[[0,.03,.06,.1],.35,1.5,0]},quarry:{d:[[.22,.46,.8,.9],0,.8,0],o:[[.3,.55,.85,.95],0,1,0]},dome:{d:[[.26,.42,.75,.85],0,.9,0],o:[[.2,.4,.7,.8],0,.9,0]}};
function bakeGround(d){const s=SOIL[d.night?'dome':d.bio]||SOIL.green,n=LITE?512:1024,u=q=>({cl:{value:new THREE.Vector4(...q[0])},rp:{value:q[1]},un:{value:q[2]},fb:{value:q[3]}}),sf={sf:{value:d.soft||0}};TL.d=bakeTile(TL.d,n,n,TILEF,u(s.d),[2.4,2.4],.11);TL.o=bakeTile(TL.o,n,n,TILEF,u(s.o),[2.4,2.4],.11);TL.k=bakeTile(TL.k,LITE?512:1024,LITE?1024:2048,TRACKF,sf,[8,24],RUTH,true);TL.j=bakeTile(TL.j,LITE?512:1024,LITE?1024:2048,BENDF,sf,[12,24],RUTH,true);
 // a small copy of both sets of tyre lines for the wheels to follow
 const w=128,h=512,rt=new THREE.WebGLRenderTarget(w,h,{depthBuffer:false}),q=qm('uniform sampler2D t;void main(){vec4 a=vec4(0.);for(int i=0;i<4;i++)for(int j=0;j<2;j++)a+=texture2D(t,u+(vec2(float(i),float(j))-vec2(1.5,.5))*vec2(1./512.,1./1024.));gl_FragColor=a/8.;}',{t:{value:null}}),b=new Uint8Array(w*h*4);
 const get=k=>{q.uniforms.t.value=TL[k].texture;pass(q,rt);ren.readRenderTargetPixels(rt,0,0,w,h,b);const o=new Uint8Array(w*h);for(let i=0;i<w*h;i++)o[i]=b[i*4+2];return o};GROOVE.k=get('k');GROOVE.j=get('j');ren.setRenderTarget(null);q.dispose();rt.dispose()}

/* kind 0: the ground of the track. 1: the hills beyond. 2: the fine sheet close to the camera, where the ruts are real holes */
function groundMat(d,kind=0){const far=kind==1,fine=kind==2,m=new THREE.MeshStandardMaterial({vertexColors:!fine,roughness:1,envMapIntensity:.8}),cu=c=>({value:new THREE.Color(c)}),el=V(...d.sunv).normalize();m.defines={...m.defines,...(LITE?{LITE:1}:{}),...(far?{FAR:1}:{}),...(fine?{FINE:1}:{}),MICRO:1,RSH:TOUCH?0:LITE?2:4};m.customProgramCacheKey=()=>'g'+kind;
 if(fine){m.polygonOffset=true;m.polygonOffsetFactor=-1;m.polygonOffsetUnits=-1}
 m.onBeforeCompile=s=>{Object.assign(s.uniforms,{tD:{value:TD},tG:{value:TG},tC:{value:TL.d.texture},tO:{value:TL.o.texture},tK:{value:TL.k.texture},tJ:{value:TL.j.texture},D0:cu(d.dirt[0]),D1:cu(d.dirt[1]),S0:cu(d.sandc||0xc9a673),wet:{value:d.wet},rn:{value:d.rain||0},grn:{value:d.bio=='green'?1:0},sno:{value:d.bio=='snow'?1:0},rok:{value:({desert:1,quarry:2,snow:3})[d.bio]||0},ct:CT,cs:{value:d.night||d.rain||d.snowf?0:min(.34,d.cloud*.6)},sw:{value:el},kf:{value:d.night?.8:1},HM:gU.HM,HN:gU.HN,HS:gU.HS,hm:gU.hm,nx:gU.nx,ps:gU.ps,O0:cu(d.off[0]),O1:cu(d.off[1])});
 const VARY='varying vec4 vA,vS;varying vec3 vP,vNw;';
 s.vertexShader=fine?s.vertexShader.replace('#include <common>',`#include <common>
 ${VARY}varying vec3 vOc;uniform sampler2D HM,HN,HS,tK,tJ,tD;uniform vec4 hm,ps;uniform vec2 nx;uniform vec3 O0,O1;vec3 gP,gN;float gB;
 float nz3(vec2 p,float s){return sin(p.x*.021+s)*cos(p.y*.027-s*1.3)+.5*sin(p.x*.047+p.y*.031+s*2.1)+.3*cos(p.y*.071-p.x*.04+s)+.12*sin(p.x*.13+s)*sin(p.y*.15);}`).replace('#include <beginnormal_vertex>',`
 {vec2 q=ps.xy+position.xz*ps.w,u=clamp((q-hm.xy)*hm.z,vec2(0.),nx-1.01),i=floor(u),f=u-i;ivec2 k=ivec2(i);vec4 a=texelFetch(HM,k,0),b=texelFetch(HM,k+ivec2(1,0),0),c=texelFetch(HM,k+ivec2(0,1),0),e=texelFetch(HM,k+ivec2(1,1),0);vec4 H=mix(mix(a,b,f.x),mix(c,e,f.x),f.y);
 vec4 a2=texelFetch(HN,k,0),b2=texelFetch(HN,k+ivec2(1,0),0),c2=texelFetch(HN,k+ivec2(0,1),0),e2=texelFetch(HN,k+ivec2(1,1),0);
 // where two parts of the track meet, or at the start line, distances jump: take the nearest corner of the square instead
 vec4 lz=vec4(a.z,b.z,c.z,e.z),sz=vec4(a2.x,b2.x,c2.x,e2.x);bool jump=max(max(lz.x,lz.y),max(lz.z,lz.w))-min(min(lz.x,lz.y),min(lz.z,lz.w))>1.6||max(max(sz.x,sz.y),max(sz.z,sz.w))-min(min(sz.x,sz.y),min(sz.z,sz.w))>3.;
 vec4 N=mix(mix(a2,b2,f.x),mix(c2,e2,f.x),f.y),G=mix(mix(texelFetch(HS,k,0),texelFetch(HS,k+ivec2(1,0),0),f.x),mix(texelFetch(HS,k+ivec2(0,1),0),texelFetch(HS,k+ivec2(1,1),0),f.x),f.y);
 gN=normalize(vec3(N.y,sqrt(max(.05,1.-N.y*N.y-N.z*N.z)),N.z));vec2 ed=abs(position.xz)*ps.w/ps.z;float fe=smoothstep(1.,.62,max(ed.x,ed.y)),ot=smoothstep(.35,.8,H.y)*(1.-smoothstep(5.5,7.5,abs(H.z)))*(jump?0.:1.),cw=abs(N.w),h0=(textureLod(tK,vec2(H.z*.125,N.x/24.),1.6).b-.5)*${RUTH.toFixed(2)},h1=(textureLod(tJ,vec2(H.z*(N.w<0.?-1.:1.)/12.+.5,N.x/24.),1.6).b-.5)*${RUTH.toFixed(2)};
 gB=H.x;gP=vec3(q.x,H.x+(h0*(1.-.75*cw)+h1*cw)*ot*fe+.014*fe,q.y);vA=vec4(H.y,H.z,N.x,G.z*.15);vS=vec4(N.w,G.x,G.y,jump?1.:0.);vP=gP;vNw=gN;vOc=mix(O0,O1,clamp(nz3(q*1.6,4.)*.4+.5,0.,1.));}
 vec3 objectNormal=gN;`).replace('#include <begin_vertex>','vec3 transformed=gP;').replace('#include <shadowmap_vertex>',`#ifdef USE_SHADOWMAP\n worldPosition.y=gB+.03;\n #endif
 #include <shadowmap_vertex>`)
 :s.vertexShader.replace('#include <common>',`#include <common>\n${far?'':'attribute vec4 aux,sol;uniform vec4 ps;'}${VARY}`).replace('#include <begin_vertex>',`#include <begin_vertex>\nvA=${far?'vec4(0.,50.,0.,0.)':'aux'};vS=${far?'vec4(0.)':'sol'};vP=position;vNw=normal;${far?'':'{vec2 e=abs(position.xz-ps.xy);if(max(e.x,e.y)<ps.z-1.3)transformed.y-=.6;}'}`);
 s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
 ${VARY}${fine?'varying vec3 vOc;':''}uniform sampler2D tD,tG,tC,tO,tK,tJ;uniform vec3 D0,D1,S0,sw;uniform float wet,rn,grn,sno,rok,ct,cs,kf;float micro=1.,gR=1.;vec2 gS=vec2(0.);float pudl=0.;
 const mat2 R1=mat2(.8,.6,-.6,.8),R2=mat2(.6,-.8,.8,.6);
 ${N2}
 vec2 ring(vec2 p,float t){vec2 i=floor(p),f=fract(p)-.5,o=(h22(i)-.5)*.5;float k=fract(t+h2(i+3.)),r=length(f-o),w=sin((r-k*.42)*62.)*exp(-pow((r-k*.42)*17.,2.))*(1.-k);return (f-o)/max(r,.01)*w;}
 #ifndef FAR
 float lineH(vec2 q,float cw,float sg){return ((texture2D(tK,q*vec2(.125,.0416667)).b-.5)*(1.-.75*cw)+(texture2D(tJ,vec2(q.x*sg*.0833333+.5,q.y*.0416667)).b-.5)*cw)*${RUTH.toFixed(2)};}
 #endif`)
 .replace('#include <color_fragment>',`${fine?'diffuseColor.rgb=vOc;':'#include <color_fragment>'}
 vec2 w=vP.xz,lt=vA.yz;float ds=length(vViewPosition);vec3 Ng=normalize(vNw);vec2 gx=dFdx(w),gy=dFdy(w);
 float mac=texture2D(tD,w*.013).r,md=texture2D(tG,w*.11).r;vec3 oc=diffuseColor.rgb;
 #ifndef FAR
 vec2 lx=dFdx(lt),ly=dFdy(lt);float dt2=gx.x*gy.y-gx.y*gy.x;vec2 gl=vec2(lx.x*gy.y-ly.x*gx.y,ly.x*gx.x-lx.x*gy.x)/(abs(dt2)<1e-9?1e-9:dt2);float gll=length(gl);bool sm=gll<.2||gll>4.||length(lx)+length(ly)>3.;gl=sm?vec2(0.,1.):gl/gll;vec2 tn=vec2(gl.y,-gl.x);if(sm){lx=vec2(0.);ly=vec2(0.);}
 float ot=smoothstep(.35,.8,vA.x)*(1.-smoothstep(5.5,8.,abs(lt.x)))*(sm?0.:1.),cw=abs(vS.x),sg=vS.x<0.?-1.:1.,snd=clamp(vS.y,0.,1.),mud=clamp(vS.z,0.,1.);
 vec4 d1=texture2D(tC,w*.4167),k0=texture2D(tK,lt*vec2(.125,.0416667)),k1=texture2D(tJ,vec2(lt.x*sg*.0833333+.5,lt.y*.0416667));
 #ifndef LITE
 vec4 d2=texture2D(tC,R1*w*.153+.31);
 #else
 vec4 d2=vec4(.5);
 #endif
 float w1=cw*ot,w0=(1.-.75*cw)*ot,rh=((k0.b-.5)*w0+(k1.b-.5)*w1)*${RUTH.toFixed(2)},pk=max(k0.a*w0,k1.a*w1),hd=clamp(d1.b*.75+(d2.b-.5)*.5+rh*6.5+.12,0.,1.);
 #endif
 vec4 o1=texture2D(tO,w*.4167);
 #ifndef LITE
 vec4 o2=texture2D(tO,R2*w*.117+.17);
 #else
 vec4 o2=vec4(.5);
 #endif
 #ifdef FAR
 float mk=0.;
 #else
 float mk=smoothstep(.36,.64,vA.x+(md-.5)*.55+(hd-.5)*.35-(o1.b-.5)*.3);
 #endif
 vec3 pat=mix(vec3(1.26,1.08,.62),vec3(.8,.97,.84),smoothstep(.36,.62,texture2D(tG,w*.031).r*.6+texture2D(tD,w*.0077+.3).r*.4));
 vec3 og=oc*(.52+.95*o1.a)*(.8+.4*o2.b);og*=mix(vec3(1.),pat*(.66+.62*texture2D(tG,w*1.7).r),grn);og=mix(og,oc*(1.02+.12*o1.a)+vec3(.012,.022,.045)*(1.-mac),sno);
 vec2 os=(o1.rg-.5)*2.5+(o2.rg-.5)*1.4;float orr=mix(.96,.82,sno);
 float hl=texture2D(tG,w*.021).r*.5+texture2D(tG,w*.083).r*.5;
 #ifdef FAR
 og*=mix(vec3(1.),mix(vec3(.42,.5,.4),vec3(1.25,1.2,1.),smoothstep(.34,.66,hl)),grn);
 #endif
 // cliffs: beds of rock laid one on another, with cracks running down the face
 float cl=0.;
 if(rok>.5&&(rok<2.5||mk<.01)){cl=smoothstep(.07,.3,1.-Ng.y+(hl-.5)*.12);
 #ifndef FAR
 cl*=1.-smoothstep(.02,.2,vA.x);if(rok>2.5)cl=0.;else cl=smoothstep(.1,.36,1.-Ng.y+(hl-.5)*.1)*(1.-smoothstep(.02,.2,vA.x));
 if(cl>.003)
 #endif
 {float fz=smoothstep(.35,.65,abs(Ng.z)/(abs(Ng.x)+abs(Ng.z)+1e-4));
  #define TRI(T,S,Y) mix(texture2D(T,vec2(vP.z*S,Y)).r,texture2D(T,vec2(vP.x*S,Y)).r,fz)
  float hh=vP.y+(texture2D(tD,w*.0041).r-.5)*13.;float b1=texture2D(tG,vec2(.37,hh*.0125)).r,b2=texture2D(tG,vec2(.71,hh*.058)).r,b3=TRI(tG,.004,hh*.17),cr=TRI(tD,.021,hh*.006)*.6+TRI(tG,.06,hh*.02)*.4;float bd=smoothstep(.3,.7,b1*.45+b2*.35+b3*.2);
  vec3 rc=rok<1.5?mix(oc*vec3(.52,.4,.36),oc*vec3(1.18,1.42,1.65),bd):rok<2.5?mix(oc*vec3(.55,.52,.5),oc*vec3(1.3,1.24,1.14),bd):oc;rc*=.5+.95*smoothstep(.28,.62,cr);
  #ifndef FAR
  rc*=.55+.9*TRI(tG,.31,vP.y*.23);
  #endif
  if(rok>2.5){float n1=TRI(tD,.0053,vP.y*.0068),n2=TRI(tG,.019,vP.y*.027),n3=TRI(tG,.074,vP.y*.1),f=n1*.46+n2*.34+n3*.2;rc=mix(vec3(.045,.053,.066),vec3(.2,.212,.23),smoothstep(.34,.62,f+.25*(b2-.5)));cl=smoothstep(.1,.3,1.-Ng.y+(hl-.5)*.25);rc=mix(rc,vec3(.6,.665,.76),smoothstep(.47,.56,n1*.3+n2*.42+n3*.28+(Ng.y-.66)*.55)*.92);}
  og=mix(og,rc,cl);os*=1.-cl*.6;}}
 #ifdef FAR
 diffuseColor.rgb=og;gS=os;gR=orr;float damp=0.;
 #else
 float dn=texture2D(tG,w*.047).r*.55+texture2D(tG,w*.19).r*.45;vec3 dc=mix(mix(D0,D1,smoothstep(.34,.66,dn)),S0*(.82+.3*dn),snd);
 // damp soil shows in the grooves and in patches. only the tops of ridges and clods dry out in the sun
 float damp=clamp(vA.w*7.+wet*(.55-hd)*1.7*(.4+.6*pk)*(1.-.7*snd)+smoothstep(.5,.78,mac)*wet*.8+mud*(1.15-hd*.6),0.,1.);
 vec3 dd=dc*(.44+1.05*d1.a)*(.58+.74*hd);dd=mix(dd,dd*mix(vec3(1.5,1.4,1.28),vec3(1.2,1.17,1.12),snd),smoothstep(.5,.88,hd)*(1.-damp)*.9);dd*=mix(1.,.62,pk*(.8-.4*snd));dd*=1.-clamp(-rh*4.2,0.,.42)*(1.-.4*snd);dd*=mix(vec3(1.),vec3(.44,.41,.4),damp);dd*=.76+.48*mac;
 vec2 dsl=(d1.rg-.5)*2.5*(1.-.62*pk)*(1.-.55*mud)+(d2.rg-.5)*1.1*(1.-.5*ot);vec2 ks=(k0.rg-.5)*2.5*w0+vec2((k1.r-.5)*sg,k1.g-.5)*2.5*w1;
 dsl+=gl*ks.x+tn*ks.y;
 #if RSH>0
 // the sun is low: ridges throw shadows into the ruts beside them
 if(sw.y>.05&&ot>.05&&ds<26.){vec2 sh=normalize(sw.xz);float ts=sw.y/max(length(sw.xz),.01),mx=0.;vec2 sd=vec2(dot(sh,gl),dot(sh,tn));for(int i=1;i<=RSH;i++){float t=float(i)*(RSH>2?.085:.15);mx=max(mx,lineH(lt+sd*t,cw,sg)*ot-rh-t*ts);}micro=1.-smoothstep(.0,.028,mx)*.8*(1.-smoothstep(16.,26.,ds));}
 #endif
 diffuseColor.rgb=mix(og,dd,mk);gS=mix(os,dsl,mk);gR=mix(orr,mix(mix(.96,.8,pk*.6),mix(.6,.24,mud),damp*damp),mk);micro=mix(1.,micro,mk);
 if(rn>0.){pudl=smoothstep(.0,.07,.33+.42*smoothstep(.42,.7,texture2D(tD,w*.045+.2).r)-hd*.85+vA.w*2.)*mk*smoothstep(.95,.99,Ng.y);diffuseColor.rgb*=1.-.35*smoothstep(-.12,.0,.33+.42*smoothstep(.42,.7,texture2D(tD,w*.045+.2).r)-hd*.85)*mk;diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*.38,pudl);gR=mix(gR,.05,pudl);vec2 r=vec2(0.);
  #ifndef LITE
  if(ds<16.)r=(ring(w*2.7,ct*1.1)+ring(R1*w*3.9+5.,ct*1.3+.4))*.3*(1.-smoothstep(9.,16.,ds));
  #endif
  gS=mix(gS,r+(texture2D(tD,w*.3+ct*.05).r-.5)*.04,pudl);micro=mix(micro,1.,pudl);}
 #endif
 if(cs>0.)diffuseColor.rgb*=1.-cs*smoothstep(.5,.6,texture2D(tD,w*.0016+vec2(ct*.0021,ct*.0008)).r);`)
 .replace('#include <roughnessmap_fragment>','float roughnessFactor=gR;')
 .replace('#include <normal_fragment_maps>',`{float nf=kf/(1.+ds*.012);vec3 nw=normalize(Ng+vec3(gS.x,0.,gS.y)*nf);normal=normalize((viewMatrix*vec4(nw,0.)).xyz);}`)
 .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
 #ifndef LITE
 if(sno>.5&&ds<26.){vec3 v=normalize(cameraPosition-vP);vec2 c=floor(w*95.);float g=h2(c),k=fract(g*57.+dot(v,vec3(9.1,13.7,7.3))*1.6);totalEmissiveRadiance+=vec3(1.,1.05,1.15)*step(.988,g)*smoothstep(.93,1.,k)*(1.-mk)*2.2*(1.-smoothstep(12.,26.,ds));}
 #endif`)};return m}

/* ---------- The fine sheet. A grid of small squares travels with the camera and takes its height from the same map the physics uses,
   plus the tyre lines. The ordinary ground ducks under it ---------- */
const FINE=TOUCH?{n:116,c:.14}:LITE?{n:180,c:.11}:{n:250,c:.09};let fineM=null,fineOld=null;
/* the shape of the ground as pictures the graphics chip can read: height, dirt, distance across; distance along, slope, bend; sand, mud, rut */
function groundMaps(pad){const n=NX*NZ,a=new Float32Array(n*4),b=new Float32Array(n*4),c=new Uint8Array(n*4),v=[0,0,0];for(const k of['HM','HN','HS'])gU[k].value?.dispose();
 for(let k=0;k<n;k++){a[k*4]=HG[k];a[k*4+1]=MASK[k];a[k*4+2]=LAT[k];a[k*4+3]=WAT&&WAT[k]?0:1;nrm(k,v);b[k*4]=SS[k];b[k*4+1]=v[0];b[k*4+2]=v[2];if(SS[k]>=0&&abs(LAT[k])<20){const i=min(T.M-1,round(SS[k]/T.ds));b[k*4+3]=-sign(T.kk[i])*T.wall[i];const e=1-smooth(T.w+1,T.w+4,abs(LAT[k]));c[k*4]=T.sand[i]*255*e;c[k*4+1]=T.mud[i]*255*e}}
 for(const p of pad||[]){const r=p.k?2.6:1.9;for(let z=-r;z<=r;z+=CELL)for(let x=-r;x<=r;x+=CELL){const i=round((p.x+x-X0)/CELL),j=round((p.z+z-Z0)/CELL);if(i>=0&&j>=0&&i<NX&&j<NZ)a[(j*NX+i)*4+3]=p.k?0:.35}}
 const t=(q,ty)=>{const x=new THREE.DataTexture(q,NX,NZ,THREE.RGBAFormat,ty);x.needsUpdate=true;return x};gU.HM.value=t(a,THREE.FloatType);gU.HN.value=t(b,THREE.FloatType);gU.HS.value=t(c,THREE.UnsignedByteType);gU.hm.value.set(X0,Z0,1/CELL,0);gU.nx.value.set(NX,NZ);fineOld=new Uint8Array(chunks.length)}
function fineSheet(d){const n=FINE.n,P=new Float32Array((n+1)*(n+1)*3),I=new Uint32Array(n*n*6);let q=0;for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){P[q++]=i-n/2;P[q++]=0;P[q++]=j-n/2}q=0;for(let j=0;j<n;j++)for(let i=0;i<n;i++){const a=j*(n+1)+i;I[q++]=a;I[q++]=a+n+1;I[q++]=a+1;I[q++]=a+1;I[q++]=a+n+1;I[q++]=a+n+2}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(P.length),3));g.setIndex(new THREE.BufferAttribute(I,1));fineM=new THREE.Mesh(g,groundMat(d,2));fineM.frustumCulled=false;fineM.receiveShadow=true;world.add(fineM);gU.ps.value.set(0,0,0,FINE.c)}
/* once a picture: move the sheet, and send the chip whatever the bikes have dug up under it */
function fineFrame(){const on=fineM&&fineM.parent===world&&!T.street&&detail>.5;if(!on){gU.ps.value.z=0;if(fineM)fineM.visible=false;return}fineM.visible=true;const u=gU.ps.value,h=FINE.n*FINE.c/2,f=mode=='menu'?show:me;cam.getWorldDirection(_gf);const l=hypot(_gf.x,_gf.z)||1;let x=cam.position.x+_gf.x/l*(h-2.6),z=cam.position.z+_gf.z/l*(h-2.6);if(f&&hypot(f.x-cam.position.x,f.z-cam.position.z)>h){x=f.x;z=f.z}const c=FINE.c*2;u.set(round(x/c)*c,round(z/c)*c,h,FINE.c);
 for(let b=max(0,floor((u.y-h-Z0)/CELL/CH));b<=(u.y+h-Z0)/CELL/CH;b++)for(let a=max(0,floor((u.x-h-X0)/CELL/CH));a<=min(cw-1,(u.x+h-X0)/CELL/CH);a++){const k=b*cw+a;if(k<fineOld.length&&fineOld[k]){fineOld[k]=0;feedMap(a*CH,b*CH)}}}
function feedMap(x,y){const gl=ren.getContext(),w=min(CH+1,NX-x),h=min(CH+1,NZ-y);for(const k of['HM','HN']){const t=gU[k].value,p=ren.properties.get(t).__webglTexture;if(!p)return;ren.state.activeTexture(gl.TEXTURE0);ren.state.bindTexture(gl.TEXTURE_2D,p);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.pixelStorei(gl.UNPACK_ALIGNMENT,4);gl.pixelStorei(gl.UNPACK_ROW_LENGTH,NX);gl.pixelStorei(gl.UNPACK_SKIP_PIXELS,x);gl.pixelStorei(gl.UNPACK_SKIP_ROWS,y);gl.texSubImage2D(gl.TEXTURE_2D,0,x,y,w,h,gl.RGBA,gl.FLOAT,t.image.data);gl.pixelStorei(gl.UNPACK_ROW_LENGTH,0);gl.pixelStorei(gl.UNPACK_SKIP_PIXELS,0);gl.pixelStorei(gl.UNPACK_SKIP_ROWS,0)}}
/* a cell has been dug: keep the pictures of the ground up to date */
function fineDug(k,n,ch){const a=gU.HM.value?.image.data,b=gU.HN.value?.image.data;if(!a)return;a[k*4]=HG[k];b[k*4+1]=n[0];b[k*4+2]=n[2];for(const c of ch)if(c<fineOld.length)fineOld[c]=1}

/* ---------- Grass and loose stones that follow the camera. Each one has a fixed spot in the world, so nothing slides ---------- */
const MEADOW={green:{n:.21,w:.0062,f:.34,fw:.017,den:0,col:null,rock:[.05,1]},desert:{n:0,f:.27,fw:.012,den:.56,col:[0xb59a5a,0x8d8a4c],rock:[.55,1]},beach:{n:0,f:.5,fw:.013,den:.54,col:[0xb6b06a,0x8f9a52],rock:[.05,.6]},snow:{n:0,f:.36,fw:.01,den:.6,col:[0xa58b58,0x8a744a],rock:[.02,1]},quarry:{n:0,f:.25,fw:.012,den:.57,col:[0x8f8f58,0x7a7d4a],rock:[1,1.4]}};
const gU={rl:{value:1},cg:{value:new THREE.Vector4()},cf:{value:new THREE.Vector4()},cr:{value:new THREE.Vector4()},HM:{value:null},HN:{value:null},HS:{value:null},ps:{value:new THREE.Vector4()},hm:{value:new THREE.Vector4()},nx:{value:new THREE.Vector2()},pu:{value:new THREE.Vector3(0,-99,0)}};
const HMAP=`uniform sampler2D HM,tD,tG;uniform vec4 hm;uniform vec2 nx;vec4 hmt(vec2 w){vec2 u=clamp((w-hm.xy)*hm.z,vec2(0.),nx-1.01),i=floor(u),f=u-i;ivec2 k=ivec2(i);return mix(mix(texelFetch(HM,k,0),texelFetch(HM,k+ivec2(1,0),0),f.x),mix(texelFetch(HM,k+ivec2(0,1),0),texelFetch(HM,k+ivec2(1,1),0),f.x),f.y);}
float nz2(vec2 p,float s){return sin(p.x*.021+s)*cos(p.y*.027-s*1.3)+.5*sin(p.x*.047+p.y*.031+s*2.1)+.3*cos(p.y*.071-p.x*.04+s)+.12*sin(p.x*.13+s)*sin(p.y*.15);}
`;
function swarm(geo,n,R){const g=new THREE.InstancedBufferGeometry();g.index=geo.index;for(const k in geo.attributes)g.setAttribute(k,geo.attributes[k]);const a=new Float32Array(n*4);for(let i=0;i<n*4;i++)a[i]=R();g.setAttribute('io',new THREE.InstancedBufferAttribute(a,4));g.instanceCount=g.nn=n;return g}
function tuftGeo(n,R,plain){const P=[],B=[],I=[],N=[];for(let i=0;i<n;i++){const b=[R()*TAU,sqrt(R()),R()*TAU,R()],k=P.length/3;for(const[x,y]of plain?[[-1.1,0],[1.1,0],[0,1]]:[[-1,0],[1,0],[-.8,.48],[.8,.48],[0,1]]){P.push(x,y,0);B.push(...b);N.push(0,1,0)}if(plain)I.push(k,k+1,k+2);else I.push(k,k+1,k+2,k+1,k+3,k+2,k+2,k+3,k+4)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('b',new THREE.Float32BufferAttribute(B,4));g.setIndex(I);return g}
function grassMat(d,M,far){const cu=c=>({value:new THREE.Color(c)}),m=new THREE.MeshStandardMaterial({roughness:.82,side:THREE.DoubleSide,envMapIntensity:.7});m.defines={...m.defines,...(LITE?{LITE:1}:{}),EASY:1,THIN:'.55'};m.customProgramCacheKey=()=>'grass';
 m.onBeforeCompile=s=>{Object.assign(s.uniforms,{tD:{value:TD},tG:{value:TG},HM:gU.HM,hm:gU.hm,nx:gU.nx,cg:far?gU.cf:gU.cg,pu:gU.pu,ct:CT,O0:cu(M.col?M.col[0]:d.off[0]),O1:cu(M.col?M.col[1]:d.off[1]),gp:{value:new THREE.Vector4(far?M.f:M.n,far?M.fw:M.w,M.den,far?.24:.13)},grn:{value:d.bio=='green'?1:0}});
 s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>
 attribute vec4 b,io;uniform vec4 cg,gp;uniform vec3 O0,O1,pu;uniform float ct,grn;varying vec3 vG;vec3 gP;
 ${HMAP}`).replace('#include <beginnormal_vertex>',`
 {float S=cg.z;vec2 q=io.xy*S;q-=S*floor((q-cg.xy)/S+.5);q+=vec2(cos(b.z+io.w*6.),sin(b.z+io.w*6.))*b.y*gp.w;vec4 H=hmt(q);float r=length(q-cg.xy)/(S*.5),t=position.y,ds=distance(cameraPosition.xz,q);vec4 cp=projectionMatrix*viewMatrix*vec4(q.x,H.x+.1,q.y,1.);
 gP=vec3(q.x,-999.,q.y);gN=vec3(0.,1.,0.);vG=vec3(0.);if(r<1.&&H.y<.59&&H.w>.01&&cp.w>-.6&&abs(cp.x)<cp.w*1.06+.7){
 float dn=texture2D(tD,q*.071).r*.62+texture2D(tG,q*.023+.4).r*.5,kp=step(H.y,.3+.28*io.z)*H.w*smoothstep(1.,.78,r)*smoothstep(gp.z,gp.z+.1,dn)*smoothstep(.35,1.1,ds);vec2 lm=(q-hm.xy)*hm.z;kp*=step(1.5,min(min(lm.x,lm.y),min(nx.x-1.-lm.x,nx.y-1.-lm.y)));
 float ht=gp.x*(.42+.95*io.w*io.w+.3*b.w)*(.5+.85*dn)*mix(1.,.5,smoothstep(.0,.3,H.y))*kp,a=b.x+io.z*6.28;vec2 dr=vec2(cos(a),sin(a)),sd=vec2(-dr.y,dr.x);
 float gu=texture2D(tD,q*.017-ct*vec2(.034,.021)).r;vec2 wn=vec2(.82,.57)*((gu-.3)*1.5+.09*sin(ct*5.3+q.x*2.1+b.w*9.)+.05*sin(ct*9.+q.y*3.+b.w*20.));vec2 aw=q-pu.xz;float pd=length(aw);if(abs(pu.y-H.x)<1.6)wn+=aw/max(pd,.05)*smoothstep(1.05,.2,pd)*1.7;
 vec2 bn=(dr*(.22+.7*b.w)+wn)*t*t*ht;float wd=mix(.0055,gp.y,smoothstep(1.5,15.,ds))*(1.+ds*.055)*step(.001,ht);gP=vec3(q.x+sd.x*position.x*wd+bn.x,H.x-.025+t*ht*(1.-.32*min(1.,dot(bn,bn)/max(ht*ht,1e-4))),q.y+sd.y*position.x*wd+bn.y);
 vec3 c=mix(O0,O1,clamp(nz2(q*1.6,4.)*.4+.5,0.,1.)),pat=mix(vec3(1.26,1.08,.62),vec3(.8,.97,.84),smoothstep(.36,.62,texture2D(tG,q*.031).r*.6+texture2D(tD,q*.0077+.3).r*.4));c*=mix(vec3(1.),pat,grn);
 c*=mix(.42,1.42,pow(t,.8))*(.78+.5*io.z);c=mix(c,vec3(dot(c,vec3(.4,.5,.1)))*vec3(1.5,1.25,.72),step(.8,io.w)*.7*t+.12*b.w);vG=c;vec3 objectNormal_=normalize(vec3(dr.x*.35+wn.x*.3,1.,dr.y*.35+wn.y*.3));gN=objectNormal_;}}
 vec3 objectNormal=gN;`).replace('vec3 gP;','vec3 gP,gN;').replace('#include <begin_vertex>','vec3 transformed=gP;');
 s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vG;').replace('#include <color_fragment>','diffuseColor.rgb=vG;').replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal*=faceDirection;')};return m}
/* clods and stones thrown to the side of the racing line */
function stoneGeo(R){const g=new THREE.IcosahedronGeometry(1,0),p=g.attributes.position,m=new Map();for(let i=0;i<p.count;i++){const k=[p.getX(i),p.getY(i),p.getZ(i)].map(v=>v.toFixed(2)).join(),f=m.get(k)??m.set(k,.66+R()*.5).get(k);p.setXYZ(i,p.getX(i)*f,p.getY(i)*f*.72,p.getZ(i)*f)}g.computeVertexNormals();return g}
function stoneMat(d,M){const cu=c=>({value:new THREE.Color(c)}),m=new THREE.MeshStandardMaterial({roughness:.97,envMapIntensity:.7});m.defines={...m.defines,...(LITE?{LITE:1}:{}),EASY:1};m.customProgramCacheKey=()=>'stone';
 m.onBeforeCompile=s=>{Object.assign(s.uniforms,{tD:{value:TD},tG:{value:TG},HM:gU.HM,hm:gU.hm,nx:gU.nx,cg:gU.cr,O0:cu(d.off[0]),D0:cu(d.dirt[0]),D1:cu(d.dirt[1]),rk:{value:new THREE.Vector4(M.rock[0],M.rock[1],d.wet>.6?.75:1,0)}});
 s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>
 attribute vec4 io;uniform vec4 cg,rk;uniform vec3 O0,D0,D1;varying vec3 vG;vec3 gP,gN;
 ${HMAP}`).replace('#include <beginnormal_vertex>',`
 {float S=cg.z;vec2 q=io.xy*S;q-=S*floor((q-cg.xy)/S+.5);vec4 H=hmt(q);float r=length(q-cg.xy)/(S*.5),on=smoothstep(.2,.5,H.y),k1=fract(io.z*17.3),k2=fract(io.w*29.7);vec4 cp=projectionMatrix*viewMatrix*vec4(q.x,H.x+.1,q.y,1.);
 gP=vec3(q.x,-999.,q.y);gN=vec3(0.,1.,0.);vG=vec3(0.);if(r<1.&&cp.w>-.6&&abs(cp.x)<cp.w*1.06+.4){
 float pr=on*mix(.07,1.,smoothstep(2.,5.2,abs(H.z)))+(1.-on)*rk.x*.6,kp=step(fract(io.z*7.7+io.w*3.1),pr)*smoothstep(1.,.75,r);vec2 lm=(q-hm.xy)*hm.z;kp*=step(1.5,min(min(lm.x,lm.y),min(nx.x-1.-lm.x,nx.y-1.-lm.y)));
 float sz=(.008+.052*io.w*io.w*io.w*io.w)*rk.y*kp,a=io.z*6.28,c=cos(a),s=sin(a);mat3 M=mat3(c,0.,-s,0.,1.,0.,s,0.,c);gN=M*normal;gP=vec3(q.x,H.x+sz*.28-.012*sz/.06,q.y)+M*position*sz*vec3(1.+k1*.5,1.,1.);
 vG=mix(O0*.85,mix(D0,D1,k2),max(on,.25))*(.62+.75*k1)*rk.z*mix(.4,1.,smoothstep(-.55,.4,position.y));}}
 vec3 objectNormal=gN;`).replace('#include <begin_vertex>','vec3 transformed=gP;');
 s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vG;').replace('#include <color_fragment>','diffuseColor.rgb=vG;')};return m}
let lawn=null;
function carpet(d){const M=MEADOW[d.night?'':d.bio],R=rng(9);lawn={};const put=(g,m)=>{const q=new THREE.Mesh(g,m);q.frustumCulled=false;q.receiveShadow=true;world.add(q);return q},Q=TOUCH?.2:LITE?.5:1;
 if(M?.n){gU.cg.value.z=TOUCH?11:LITE?14:18;lawn.near=put(swarm(tuftGeo(LITE?4:5,R),round(17000*Q),R),grassMat(d,M,false))}
 if(M){gU.cf.value.z=TOUCH?46:LITE?58:80;lawn.far=put(swarm(tuftGeo(LITE?4:5,R,true),round((M.n?30000:11000)*Q),R),grassMat(d,M,true))}
 gU.cr.value.z=TOUCH?14:LITE?18:26;lawn.rock=put(swarm(stoneGeo(R),round(TOUCH?1100:LITE?2600:7000),R),stoneMat(d,M||{rock:[0,1]}));ease(detail)}
/* a slower computer or phone: thinner grass and no relief in the dirt, so the picture can stay sharp */
let detail=1;function ease(k){detail=k;gU.rl.value=k<1?0:1;for(const n in lawn||{}){const g=lawn[n].geometry;g.instanceCount=round(g.nn*k)}}
/* once a picture: keep the grass around whatever the camera looks at */
const _gf=new THREE.Vector3();
function gfxFrame(){lodFrame();mobFrame();fineFrame();if(!T?.street)landFrame();if(T?.night||T?.street)boardFrame();if(T?.street)cityFrame();if(!lawn)return;cam.getWorldDirection(_gf);const l=hypot(_gf.x,_gf.z)||1;for(const[u,k]of[[gU.cg,.36],[gU.cf,.4],[gU.cr,.36]]){const v=u.value;v.x=cam.position.x+_gf.x/l*v.z*k;v.y=cam.position.z+_gf.z/l*v.z*k}if(me&&!me.crash)gU.pu.value.set(me.x,me.y-.5,me.z);else gU.pu.value.y=-99}

/* ---------- The stadium. The crowd is drawn once from the same people who stand trackside, into long strips:
   one strip then stands on every row of seats, where each person bobs, cheers and takes pictures ---------- */
const CRW=LITE?{n:40,r:4,w:2048,h:512}:{n:66,r:5,w:4096,h:1024};let standRT=null,jumbo=null,led=null;
function standPic(){if(standRT)return standRT;const R=rng(77),{n,r,w,h}=CRW,len=n*.545,lod=LOD;LOD=.3;const K=LITE?10:20,ge=Array.from({length:K},(_,i)=>person(rng(i*29+11),i%3==0,false));LOD=lod;
 const a=new THREE.WebGLRenderTarget(w,h,{type:THREE.HalfFloatType,samples:4}),m=crowdMat(),l=new THREE.DirectionalLight(0xffffff,2.7),oc=new THREE.OrthographicCamera(-len/2,len/2,1.7,0,1,60),q=new THREE.Object3D(),c=new THREE.Color(),old=ren.getClearColor(new THREE.Color()),oa=ren.getClearAlpha();l.position.set(26,40,12);oc.position.set(30,0,len/2);oc.lookAt(0,0,len/2);ren.setClearColor(0x14161f,0);
 const pal=[0xa03c33,0x2f4f86,0xe4e0d6,0x24272e,0xb78a3e,0x4c6a50,0x8a8f98,0x5a3f56,0x2f7484,0xc4683a,0xd8c49c,0x15171a,0x6f8fae,0x7c2f3c,0xe8e6e0];
 for(let i=0;i<r;i++){const sc=new THREE.Scene(),by=ge.map(()=>[]);sc.add(l,l.target,new THREE.HemisphereLight(0xcfd8ff,0x2c2632,1.2));for(let k=0;k<n;k++){const up=R()<.24;by[floor(R()*K)].push({z:(k+.5)*.545+(R()-.5)*.07,x:(R()-.5)*.2,y:up?-.36:-.84-R()*.06,r:(R()-.5)*.8,s:.95+R()*.1,c:pal[floor(R()*pal.length)]})}
  by.forEach((L,j)=>{if(!L.length)return;const im=new THREE.InstancedMesh(ge[j],m,L.length);L.forEach((e,k)=>{q.position.set(e.x,e.y,e.z);q.rotation.set(0,e.r,0);q.scale.setScalar(e.s);q.updateMatrix();im.setMatrixAt(k,q.matrix);im.setColorAt(k,c.set(e.c))});im.frustumCulled=false;sc.add(im)});
  a.viewport.set(0,i*h/r,w,h/r);a.scissor.set(0,i*h/r,w,h/r);a.scissorTest=true;ren.setRenderTarget(a);ren.render(sc,oc);sc.traverse(o=>o.isInstancedMesh&&o.dispose())}
 ren.setClearColor(old,oa);standRT=new THREE.WebGLRenderTarget(w,h,{depthBuffer:false,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,anisotropy:8});standRT.texture.wrapS=THREE.RepeatWrapping;const cp=qm('uniform sampler2D t;void main(){vec4 c=texture2D(t,u);gl_FragColor=vec4(sqrt(clamp(c.rgb,0.,1.)),c.a);}',{t:{value:a.texture}});pass(cp,standRT);ren.setRenderTarget(null);cp.dispose();a.dispose();m.dispose();ge.forEach(g=>g.dispose());return standRT}
const standMat=()=>new THREE.ShaderMaterial({side:THREE.DoubleSide,alphaToCoverage:true,uniforms:{t:{value:standPic().texture},ct:CT},vertexShader:'attribute vec4 aR;varying vec2 vU;varying vec4 vR;varying float vD;void main(){vU=uv;vR=aR;vec4 p=modelViewMatrix*vec4(position,1.);vD=-p.z;gl_Position=projectionMatrix*p;}',
 fragmentShader:`uniform sampler2D t;uniform float ct;varying vec2 vU;varying vec4 vR;varying float vD;
 float h1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
 void main(){if(abs(fract(vR.z)-.5)>.468)discard;float n=${CRW.n}.,id=floor(vU.x*n),k=h1(vec2(id,vR.x*97.)),k2=h1(vec2(id+.5,vR.x*31.));if(k2<.05)discard;
 float v=vU.y-step(.4,k)*abs(sin(ct*(2.6+2.4*k)+k*40.))*.035-pow(max(0.,sin(vR.w*6.2832-ct*.55)),60.)*.13;if(v<0.)discard;
 vec4 c=texture2D(t,vec2(vU.x,(floor(vR.x*${CRW.r}.)+min(v,.995))/${CRW.r}.));float a=clamp((c.a-.5)/max(fwidth(c.a),.001)+.5,0.,1.);if(a<.03)discard;
 vec3 o=c.rgb*c.rgb*vR.y*(.7+.6*k);vec2 e=vec2(fract(vU.x*n)-.5,(vU.y-.45)*3.1);float f=floor(ct*6.+k*7.);o+=step(.9991,h1(vec2(k*91.+mod(f,97.),k2*17.)))*vec3(15.,17.,21.)*exp(-dot(e,e)*22.);o+=step(.985,k2)*vec3(1.5,1.8,2.3)*exp(-dot(e,e)*110.);
 o=mix(o,vec3(.012,.014,.022),1.-exp(-vD*.0022));gl_FragColor=vec4(o,a);}`});
function stadium(d,W,Hh,R){
 const SEG=LITE?84:132,sg=(q,e)=>Math.sign(q)*abs(q)**e,path=a=>{const P=[];let s=0;for(let i=0;i<=SEG;i++){const t=i/SEG*TAU,x=sg(cos(t),.62)*(W+a),z=sg(sin(t),.62)*(Hh+a);if(i)s+=hypot(x-P[i-1][0],z-P[i-1][1]);P.push([x,z,s])}return P},base=path(6),tot=base[SEG][2],ways=round(tot/17),af=i=>base[i][2]/tot*ways,add=(P,U,I,m,Q)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));if(Q)g.setAttribute('aR',new THREE.Float32BufferAttribute(Q,4));g.setIndex(I);g.computeVertexNormals();const q=new THREE.Mesh(g,m);world.add(q);return q};
 // u: how many times the picture repeats round the building
 const ring=(a,b,y0,y1,m,u)=>{const A=path(a),B=path(b),P=[],U=[],I=[];for(let i=0;i<=SEG;i++){const f=base[i][2]/tot*u;P.push(A[i][0],y0,A[i][1],B[i][0],y1,B[i][1]);U.push(f,0,f,1);if(i<SEG){const k=i*2;I.push(k,k+1,k+2,k+2,k+1,k+3)}}return add(P,U,I,m)},rep=(t,x=1)=>{t.wrapS=THREE.RepeatWrapping;return t},glow=(t,k)=>new THREE.MeshBasicMaterial({map:t,side:THREE.DoubleSide,color:new THREE.Color(k,k,k)});
 const fl=new THREE.Mesh(new THREE.PlaneGeometry(700,700),lam(0x1b1d23,{roughness:.6}));fl.rotation.x=-PI/2;fl.position.y=-.6;world.add(fl);
 const conc=lam(0x34373f,{side:THREE.DoubleSide}),dk=lam(0x0c0d12,{side:THREE.DoubleSide}),steps=rows=>glow(rep(canvasTex(512,1024,g=>{g.fillStyle='#07080c';g.fillRect(0,0,512,1024);const h=1024/rows;for(let i=0;i<rows;i++){g.fillStyle='#12141c';g.fillRect(0,i*h,512,h*.4)}g.fillStyle='#262932';for(const x of[0,492])g.fillRect(x,0,20,1024);for(let i=0;i<rows*2;i++){g.fillStyle='#0c0d12';for(const x of[0,492])g.fillRect(x,i*h/2,20,h*.18);if(i%4==0){g.fillStyle='#ffd58a';g.fillRect(3,i*h/2+h*.2,3,3);g.fillRect(505,i*h/2+h*.2,3,3)}}})),1);
 ring(6,6,-.6,2.3,conc,1);const n1=28,n2=35;ring(6,30,2.1,16.8,steps(n1),ways);ring(30,60,21.4,41.8,steps(n2),ways);ring(30,30,17,19.6,dk,1);ring(60,20,50,58,dk,1);ring(60,60,42,50,dk,1);
 // people, row by row
 {const P=[],U=[],Q=[],I=[],len=CRW.n*.545,rows=(a0,a1,y0,y1,n,l0,l1)=>{for(let r=0;r<n;r++){const t=(r+.35)/n,h=R(),off=R()*9,l=lerp(l0,l1,t),b=P.length/3;path(lerp(a0,a1,t)).forEach(([x,z,s],i)=>{for(const k of[0,1]){P.push(x,lerp(y0,y1,t)+.34+k*1.7,z);U.push(s/len+off,k);Q.push(h,l,af(i),base[i][2]/tot)}if(i<SEG){const c=b+i*2;I.push(c,c+2,c+1,c+1,c+2,c+3)}})}};rows(6.2,30,2.3,17,n1,.62,.34);rows(30.2,60,21.6,42,n2,.36,.16);const m=add(P,U,I,standMat(),Q);m.frustumCulled=false}
 // light boards: a scrolling one on the barrier, one round the upper deck
 const ad=[['APEX GOGGLES','#0b1420','#4fb6ff'],['RIDGELINE','#101820','#e8edf2'],['TORQ OIL','#c5281c','#ffffff'],['KNOBBY','#e8b51c','#15161a'],['HOLESHOT','#0e0f13','#ff6a1f']],lt=rep(canvasTex(4096,96,(g,w,h)=>{const k=w/ad.length;ad.forEach(([t,b,f],i)=>{g.fillStyle=b;g.fillRect(i*k,0,k,h);g.fillStyle=f;g.textAlign='center';g.textBaseline='middle';g.font=`italic 800 ${h*.8}px ${FONT}`;g.fillText(t,i*k+k/2,h*.56,k*.86)})}));led=lt;ring(5.86,5.86,.55,1.75,glow(lt,1.25),round(tot/54));ring(30,29.6,19.7,21.4,glow(rep(banner('HARBOR DOME     HOLESHOT     TORQ OIL     KNOBBY     ','#0a0b0f','#ffb43a',2048,64)),1.5),6);
 {const p=new Part();for(let i=0;i<14;i++){const t=(i+.5)/14*TAU,x=sg(cos(t),.62)*(W+34),z=sg(sin(t),.62)*(Hh+34);p.pipe([[x,49,z,.35],[x*.6,56,z*.6,.3],[0,59,0,.3]],0x23262e,6);p.pipe([[x,46.6,z,.2],[x*.6,53.4,z*.6,.2],[0,56,0,.2]],0x23262e,5)}const m=p.mesh(wmat());m.castShadow=false;world.add(m)}
 // screens at both ends and both sides
 {const c=document.createElement('canvas');c.width=640;c.height=320;const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;jumbo={c,t,n:-9,k:''};const m=new THREE.MeshBasicMaterial({map:t,color:new THREE.Color(1.5,1.5,1.6)}),fr=lam(0x0c0d11);for(const[x,z,r]of[[W+31,0,-PI/2],[-W-31,0,PI/2],[0,Hh+31,PI],[0,-Hh-31,0]]){const g=new THREE.Group(),s=new THREE.Mesh(new THREE.PlaneGeometry(24,12),m),b=new THREE.Mesh(new THREE.BoxGeometry(25.4,13.4,1.6),fr);b.position.z=-.9;g.add(s,b);g.position.set(x,30.5,z);g.rotation.order='YXZ';g.rotation.set(.16,r,0);world.add(g)}}
 // floodlight racks with their glow, and beams through the dust in the air
 const lp=[],hl=[];for(let i=0;i<16;i++){const t=(i+.5)/16*TAU,sx=sg(cos(t),.62)*(W+22),sz=sg(sin(t),.62)*(Hh+22);for(let a=0;a<6;a++)for(let b=0;b<2;b++)lp.push({x:sx-sin(t)*(a-2.5)*1.5,y:44.5+b*1.4,z:sz+cos(t)*(a-2.5)*1.5,s:1});hl.push([sx,45.2,sz])}inst(new THREE.SphereGeometry(.55,12,8),new THREE.MeshBasicMaterial({color:new THREE.Color(7,7.4,8.2),fog:false}),lp,{shadow:false});
 const gt=canvasTex(128,128,g=>{const q=g.createRadialGradient(64,64,0,64,64,64);for(let i=0;i<=16;i++){const t=i/16;q.addColorStop(t,`rgba(210,222,255,${(.75*(1-t)**5*Math.exp(-t*2.2)).toFixed(4)})`)}g.fillStyle=q;g.fillRect(0,0,128,128)});for(const h of hl){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:gt,blending:THREE.AdditiveBlending,depthWrite:false,fog:false,transparent:true}));s.position.set(...h);s.scale.setScalar(34);world.add(s)}
 {const P=[],N=[],U=[],I=[],S=20;hl.forEach(([x,y,z],j)=>{if(LITE&&j%2)return;const a=V(x,y,z),b=V(x*(.12+R()*.4),-2,z*(.12+R()*.4)),ax=b.clone().sub(a).normalize(),u=V(0,1,0).cross(ax).normalize(),v=ax.clone().cross(u);for(let i=0;i<=S;i++){const t=i/S*TAU,n=u.clone().multiplyScalar(cos(t)).addScaledVector(v,sin(t));for(const k of[0,1]){const p=(k?b:a).clone().addScaledVector(n,k?12:2.2);P.push(p.x,p.y,p.z);N.push(n.x,n.y,n.z);U.push(k,j)}if(i<S){const c=P.length/3-2;I.push(c,c+1,c+2,c+1,c+3,c+2)}}});const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex(I);const m=new THREE.Mesh(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor,blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneFactor,uniforms:{ct:CT},vertexShader:'varying vec3 n,v,w;varying vec2 q;void main(){q=uv;w=position;n=normalMatrix*normal;vec4 p=modelViewMatrix*vec4(position,1.);v=-p.xyz;gl_Position=projectionMatrix*p;}',fragmentShader:'varying vec3 n,v,w;varying vec2 q;uniform float ct;void main(){float f=abs(dot(normalize(n),normalize(v)));float a=f*f*exp(-q.x*2.1)*(1.-q.x)*(.75+.25*sin(w.x*.13+w.y*.21+ct*.3)*sin(w.z*.11-ct*.2));gl_FragColor=vec4(vec3(.7,.78,.95)*a*.34,0.);}'}));m.frustumCulled=false;m.renderOrder=5;world.add(m)}}
/* the big screens show the running order */
function boardFrame(){if(led)led.offset.x=time*.006%1;if(!jumbo||abs(time-jumbo.n)<.7)return;jumbo.n=time;const g=jumbo.c.getContext('2d'),w=640,h=320,race=(mode=='race'||mode=='over')&&!practice&&bikes.length>1,o=race?rank().slice(0,6):[],un=s=>String(s||'').replace(/&amp;/g,'&').replace(/&#?\w+;/g,''),key=mode+(race?clamp(me.lap+1,1,laps)+o.map(b=>b.name).join():floor(time/4)%3);if(key==jumbo.k)return;jumbo.k=key;
 g.fillStyle='#0a0d16';g.fillRect(0,0,w,h);g.textBaseline='middle';if(race){g.fillStyle='#ff5a1f';g.fillRect(0,0,w,52);g.fillStyle='#fff';g.font=`italic 800 36px ${FONT}`;g.textAlign='left';g.fillText(T.name.toUpperCase(),18,28);g.textAlign='right';g.fillText('LAP '+clamp(me.lap+1,1,laps)+' OF '+laps,w-18,28);o.forEach((b,i)=>{const y=74+i*42;g.fillStyle=b==me?'#26345c':i%2?'#10141f':'#151a28';g.fillRect(12,y-19,w-24,39);g.textAlign='left';g.fillStyle='#ffb43a';g.font=`800 32px ${FONT}`;g.fillText(i+1,26,y+2);g.fillStyle='#fff';g.fillText((b==me?un(who())||'You':un(b.name)).toUpperCase(),74,y+2,430)})}
 else{const a=[['HOLESHOT','#ff5a1f','#fff'],[T.name.toUpperCase(),'#101a33','#ffb43a'],['TORQ OIL','#c5281c','#fff']][floor(time/4)%3];g.fillStyle=a[1];g.fillRect(0,0,w,h);g.fillStyle=a[2];g.textAlign='center';g.font=`italic 800 128px ${FONT}`;g.fillText(a[0],w/2,h*.53,w*.9)}jumbo.t.needsUpdate=true}
