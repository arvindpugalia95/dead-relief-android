import * as T from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';
import {FOG,canvas,tex,zombieParts,zMat,sky,street,barrel,guns} from './models.js';
import {sfx,initAudio,setVolume,setRate,sleepAudio} from './audio.js';

const $=i=>document.getElementById(i),R=Math.random,rr=(a,b)=>a+R()*(b-a),cl=(v,a,b)=>v<a?a:v>b?b:v,V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),lerp=(a,b,t)=>a+(b-a)*t;
const isTouch=true; // phone build: always thumbs or a gamepad
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches?.35:1;
const store={get(k,d){try{return JSON.parse(localStorage.getItem('deadrelief.'+k))??d}catch(e){return d}},set(k,v){try{localStorage.setItem('deadrelief.'+k,JSON.stringify(v))}catch(e){}}};

// ---------- renderer
const gl=new T.WebGLRenderer({canvas:$('c'),powerPreference:'high-performance',antialias:false});
gl.toneMapping=T.ACESFilmicToneMapping;gl.toneMappingExposure=1.05;gl.shadowMap.enabled=true;gl.shadowMap.type=T.PCFSoftShadowMap;
const scene=new T.Scene();scene.fog=new T.FogExp2(FOG,.02);
const cam=new T.PerspectiveCamera(68,1,.08,600);cam.rotation.order='YXZ';
const sunDir=V(-.13,.34,-1).normalize(),dome=sky();dome.material.uniforms.s.value.copy(sunDir);scene.add(dome);
{const es=new T.Scene();es.add(dome.clone());const gnd=new T.Mesh(new T.CircleGeometry(300,24).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:'#2a1a14'}));gnd.position.y=-4;es.add(gnd);const p=new T.PMREMGenerator(gl);scene.environment=p.fromScene(es,.01,.1,1000).texture}
const sun=new T.DirectionalLight('#ffb070',5.2);sun.castShadow=true;sun.shadow.mapSize.setScalar(isTouch?1024:2048);{const c=sun.shadow.camera;c.left=-17;c.right=17;c.top=34;c.bottom=-26;c.near=1;c.far=120}sun.shadow.bias=-.0006;sun.shadow.normalBias=.035;
sun.position.set(0,0,-17).addScaledVector(sunDir,60);sun.target.position.set(0,0,-17);scene.add(sun,sun.target);
scene.add(new T.HemisphereLight('#9fa6ad','#5a4238',1.35));
const fill=new T.DirectionalLight('#a9d2e6',2.3);fill.position.set(6,9,20);scene.add(fill);
const flashL=new T.PointLight('#ffb45e',0,26,1.7),boomL=new T.PointLight('#ff8a3a',0,40,1.6),fireL=new T.PointLight('#ff7a2a',30,16,1.8);fireL.position.set(-4.6,1.9,-31);scene.add(flashL,boomL,fireL);
const world=street(scene);
// the gun is drawn in its own pass so it never cuts into walls
const gs=new T.Scene(),gcam=new T.PerspectiveCamera(52,1,.01,10);gs.environment=scene.environment;gcam.rotation.order='YXZ';gs.add(gcam);
const gsun=new T.DirectionalLight('#ffb070',4);gsun.position.copy(sunDir);gs.add(gsun,new T.HemisphereLight('#ffd0a8','#5a3c30',1.5));const gfill=new T.DirectionalLight('#ffe0c4',2.1);gfill.position.set(.5,.9,.7);gcam.add(gfill,gfill.target);gfill.target.position.set(0,0,-1);
const gflash=new T.PointLight('#ffb45e',0,3,1.5);gcam.add(gflash);

const rt=new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType,samples:isTouch?0:4}),comp=new EffectComposer(gl,rt);
comp.addPass(new RenderPass(scene,cam));const gp=new RenderPass(gs,gcam);gp.clear=false;gp.clearDepth=true;comp.addPass(gp);
const bloom=new UnrealBloomPass(new T.Vector2(256,256),.42,.55,1.1);comp.addPass(bloom);comp.addPass(new OutputPass());
const post=new ShaderPass({uniforms:{tDiffuse:{value:null},ca:{value:0},t:{value:0},slow:{value:0}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec2 u;uniform sampler2D tDiffuse;uniform float ca,t,slow;float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
 void main(){vec2 d=u-.5;float r=dot(d,d);vec2 o=d*r*(ca*.35+.004);vec3 c=vec3(texture2D(tDiffuse,u-o).r,texture2D(tDiffuse,u).g,texture2D(tDiffuse,u+o).b);
 float l=dot(c,vec3(.3,.6,.1));c=mix(c,vec3(l)*vec3(.9,1.02,1.08),slow*.55);c=mix(c,c*c*(3.-2.*c),.22);c*=1.-r*(.75+slow*.8);c+=(h(u*713.+t)-.5)*.035;gl_FragColor=vec4(c,1.);}`});comp.addPass(post);
let pr=Math.min(devicePixelRatio||1,isTouch?1.25:1.5);
function resize(){if(!innerWidth||!innerHeight)return;const w=innerWidth,h=innerHeight;gl.setPixelRatio(pr);gl.setSize(w,h,false);comp.setPixelRatio(pr);comp.setSize(w,h);bloom.resolution.set(w/2,h/2);cam.aspect=gcam.aspect=w/h;gcam.fov=w<h?66:52;gcam.updateProjectionMatrix();cam.updateProjectionMatrix()}
addEventListener('resize',()=>{resize();if(G.state!=='play')render()});
$('c').addEventListener('webglcontextlost',e=>{e.preventDefault();console.warn('graphics lost, reloading');setTimeout(()=>location.reload(),400)});

// ---------- particles (smoke, fire, sparks) in one draw call
const PN=600,pp=[],pg=new T.BufferGeometry(),pA=new Float32Array(PN*3),pC=new Float32Array(PN*4),pS=new Float32Array(PN*3);let pi=0;
for(let i=0;i<PN;i++)pp.push({l:0});
for(const [n,a,s] of [['position',pA,3],['col',pC,4],['inf',pS,3]])pg.setAttribute(n,new T.BufferAttribute(a,s).setUsage(T.DynamicDrawUsage));
const puff=tex(canvas(128,128,(g)=>{for(let i=0;i<34;i++){const a=R()*6.3,r=R()*30,x=64+Math.cos(a)*r,y=64+Math.sin(a)*r,s=rr(12,30),q=g.createRadialGradient(x,y,0,x,y,s);const v=rr(150,255)|0;q.addColorStop(0,`rgba(${v},${v},${v},.3)`);q.addColorStop(1,'rgba(200,200,200,0)');g.fillStyle=q;g.fillRect(0,0,128,128)}}),false);
const pmat=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,uniforms:{m:{value:puff},h:{value:800}},
 vertexShader:'attribute vec4 col;attribute vec3 inf;varying vec4 c;varying vec2 k;uniform float h;void main(){c=col;k=inf.yz;vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=min(700.,inf.x*h*projectionMatrix[1][1]*.5/max(.1,-p.z));}',
 fragmentShader:'uniform sampler2D m;varying vec4 c;varying vec2 k;void main(){vec2 q=gl_PointCoord-.5;float s=sin(k.y),o=cos(k.y);vec2 r=mat2(o,-s,s,o)*q;float d=length(q);vec4 t=texture2D(m,r+.5);float a=k.x>1.5?smoothstep(.5,.0,d):t.a*smoothstep(.5,.3,d)*1.35;a=min(a,1.)*c.a;if(a<.004)discard;vec3 rgb=c.rgb*(k.x>1.5?1.:.55+t.r*.6);gl_FragColor=vec4(rgb*a,a*(1.-min(k.x,1.)));\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'});
const pts=new T.Points(pg,pmat);pts.frustumCulled=false;pts.renderOrder=5;scene.add(pts);
// k: 0 smoke, 1 additive smoke (fire), 2 round spark
function part(p,v,life,s0,s1,c,a,k=0,grav=0,drag=1){const o=pp[pi=(pi+1)%PN];o.x=p.x;o.y=p.y;o.z=p.z;o.vx=v.x;o.vy=v.y;o.vz=v.z;o.l=o.m=life;o.s0=s0;o.s1=s1;o.c=c;o.a=a;o.k=k;o.g=grav;o.d=drag;o.r=R()*6;o.w=rr(-1,1)}
function updParts(dt){for(let i=0;i<PN;i++){const o=pp[i];if(o.l<=0){pC[i*4+3]=0;pS[i*3]=0;continue}o.l-=dt;const f=Math.exp(-o.d*dt);o.vx*=f;o.vy=o.vy*f-o.g*dt;o.vz*=f;o.x+=o.vx*dt;o.y+=o.vy*dt;o.z+=o.vz*dt;if(o.y<.03&&o.g>0){o.y=.03;o.vy*=-.35;o.vx*=.6;o.vz*=.6}o.r+=o.w*dt;
  const u=1-Math.max(0,o.l)/o.m;pA[i*3]=o.x;pA[i*3+1]=o.y;pA[i*3+2]=o.z;pC[i*4]=o.c[0];pC[i*4+1]=o.c[1];pC[i*4+2]=o.c[2];pC[i*4+3]=o.a*Math.min(1,(1-u)*1.6)*Math.min(1,u*18+.3);pS[i*3]=lerp(o.s0,o.s1,1-(1-u)*(1-u));pS[i*3+1]=o.k;pS[i*3+2]=o.r}
  for(const k of ['position','col','inf'])pg.attributes[k].needsUpdate=true}

// ---------- decals
const M4=new T.Matrix4(),Q=new T.Quaternion(),Z1=V(0,0,1),tv=V(),tw=V(),tc=new T.Color(),hide=new T.Matrix4().makeScale(0,0,0);
let goo=store.get('goo',0);const bloodC=()=>goo?[.16,.62,.04]:[.42,.012,.008];
function decals(n,t,rough,op){const m=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.MeshStandardMaterial({map:t,transparent:true,depthWrite:false,roughness:rough,metalness:0,opacity:op,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4,envMapIntensity:.8}),n);m.frustumCulled=false;m.receiveShadow=true;m.renderOrder=1;for(let i=0;i<n;i++){m.setMatrixAt(i,hide);m.setColorAt(i,tc.set('#fff'))}scene.add(m);let i=0;const live=[];
  const put=(o,s)=>{Q.setFromUnitVectors(Z1,o.n);const q2=new T.Quaternion().setFromAxisAngle(Z1,o.r);m.setMatrixAt(o.i,M4.compose(o.p,Q.multiply(q2),tv.set(s,s,s)));m.instanceMatrix.needsUpdate=true};
  return{add(p,nrm,s,c,grow=0){i=(i+1)%n;const o={i,p:p.clone().addScaledVector(nrm,.012+(i%40)*.0003),n:nrm.clone(),r:R()*6.3,s,t:0,g:grow};const k=live.findIndex(q=>q.i===i);if(k>=0)live.splice(k,1);if(c)m.setColorAt(i,tc.setRGB(...c)),m.instanceColor.needsUpdate=true;put(o,grow?s*.2:s);if(grow)live.push(o)},
    upd(dt){for(let k=live.length;k--;){const o=live[k];o.t+=dt/o.g;put(o,o.s*(.2+.8*(1-(1-Math.min(1,o.t))**2)));if(o.t>=1)live.splice(k,1)}},clear(){for(let k=0;k<n;k++)m.setMatrixAt(k,hide);m.instanceMatrix.needsUpdate=true;live.length=0}}}
const splatT=tex(canvas(256,256,g=>{g.fillStyle='#fff';const b=(x,y,r)=>{g.beginPath();g.arc(x,y,r,0,7);g.fill()};for(let i=0;i<22;i++){const a=R()*6.3,r=R()*34;b(128+Math.cos(a)*r,128+Math.sin(a)*r,rr(10,26))}for(let i=0;i<46;i++){const a=R()*6.3,r=rr(46,118),s=rr(1.5,8)*(1.3-r/130);b(128+Math.cos(a)*r,128+Math.sin(a)*r,s);if(R()<.4){g.lineWidth=s;g.strokeStyle='#fff';g.beginPath();g.moveTo(128+Math.cos(a)*30,128+Math.sin(a)*30);g.lineTo(128+Math.cos(a)*r,128+Math.sin(a)*r);g.stroke()}}}));
const holeT=tex(canvas(64,64,g=>{const q=g.createRadialGradient(32,32,0,32,32,30);q.addColorStop(0,'rgba(0,0,0,1)');q.addColorStop(.22,'rgba(10,8,8,.95)');q.addColorStop(.3,'rgba(150,135,120,.7)');q.addColorStop(1,'rgba(120,105,95,0)');g.fillStyle=q;g.fillRect(0,0,64,64)}));
const scorT=tex(canvas(256,256,g=>{for(let i=0;i<70;i++){const a=R()*6.3,r=R()*70,x=128+Math.cos(a)*r,y=128+Math.sin(a)*r,s=rr(20,46),q=g.createRadialGradient(x,y,0,x,y,s);q.addColorStop(0,'rgba(8,5,4,.4)');q.addColorStop(1,'rgba(8,5,4,0)');g.fillStyle=q;g.fillRect(0,0,256,256)}}));
const dBlood=decals(isTouch?110:220,splatT,.16,.93),dHole=decals(70,holeT,.9,1),dScor=decals(12,scorT,1,1);
const UP=V(0,1,0);

// ---------- flying blood drops, shells, tracers
const inst=(g,m,n,sh)=>{const o=new T.InstancedMesh(g,m,n);o.frustumCulled=false;o.castShadow=!!sh;for(let i=0;i<n;i++)o.setMatrixAt(i,hide);scene.add(o);return o};
const gY=x=>Math.abs(x)>7.9?.14:0;
const DN=isTouch?160:380,dropM=new T.MeshStandardMaterial({color:'#7a0503',roughness:.12,envMapIntensity:1.3}),dropI=inst(new T.IcosahedronGeometry(1,1),dropM,DN),drops=Array.from({length:DN},()=>({l:0,p:V(),v:V(),s:0}));let di=0;
function setGoo(){dropM.color.setRGB(...bloodC());$('goo').textContent='Blood: '+(goo?'green':'red')}setGoo();
function blood(p,d,n,pw,spread=.5){for(let i=0;i<n;i++){const o=drops[di=(di+1)%DN];o.l=2;o.p.copy(p);o.v.copy(d).multiplyScalar(pw*rr(.2,1.2));o.v.x+=rr(-1,1)*pw*spread;o.v.y+=rr(-.3,1)*pw*spread;o.v.z+=rr(-1,1)*pw*spread;o.s=rr(.012,.042)}
  const c=bloodC().map(v=>v*.8);for(let i=0;i<Math.min(5,1+n/5);i++)part(p,tv.copy(d).multiplyScalar(pw*rr(.1,.5)).add(tw.set(rr(-.6,.6),rr(-.2,.8),rr(-.6,.6))),rr(.16,.34),.1,rr(.35,.7),c.map(v=>v*.6),.6,0,2,3)}
const shellM=new T.MeshStandardMaterial({color:'#d9a244',roughness:.25,metalness:1}),shellI=inst(new T.CylinderGeometry(1,1,1,10),shellM,60),shells=Array.from({length:60},()=>({l:0,p:V(),v:V(),e:new T.Euler(),w:V(),s:V(),red:0}));for(let i=0;i<60;i++)shellI.setColorAt(i,tc.set('#fff'));let si=0;
const trM=new T.MeshBasicMaterial({color:new T.Color(6,3.2,1.2),transparent:true,opacity:.8,blending:T.AdditiveBlending,depthWrite:false,fog:false}),trI=inst(new T.BoxGeometry(1,1,1).translate(0,0,.5),trM,40),trs=Array.from({length:40},()=>({l:0,a:V(),b:V()}));let ti=0;
function tracer(a,b){const o=trs[ti=(ti+1)%40];o.l=.07;o.a.copy(a);o.b.copy(b)}
function updSmall(dt){
  drops.forEach((o,i)=>{if(o.l<=0)return;o.l-=dt;o.v.y-=11*dt;o.p.addScaledVector(o.v,dt);const g=gY(o.p.x);if(o.p.y<g+.01){o.l=0;if(R()<.34)dBlood.add(tw.set(o.p.x,g,o.p.z),UP,rr(.12,.5)*(o.s*28),bloodC())}
    if(o.l<=0)return dropI.setMatrixAt(i,hide);const sp=o.v.length();Q.setFromUnitVectors(UP,tv.copy(o.v).divideScalar(sp||1));dropI.setMatrixAt(i,M4.compose(o.p,Q,tw.set(o.s*.7,o.s*(1+sp*.16),o.s*.7)))});dropI.instanceMatrix.needsUpdate=true;
  shells.forEach((o,i)=>{if(o.l<=0)return;o.l-=dt;o.v.y-=12*dt;o.p.addScaledVector(o.v,dt);o.e.x+=o.w.x*dt;o.e.y+=o.w.y*dt;const g=gY(o.p.x)+o.s.x;if(o.p.y<g){o.p.y=g;if(o.v.y<-1)sfx.shell(rr(-.2,.5));o.v.y*=-.42;o.v.x*=.6;o.v.z*=.6;o.w.multiplyScalar(.5);if(Math.abs(o.v.y)<.4){o.v.set(0,0,0);o.w.set(0,0,0);o.e.x=Math.PI/2}}
    shellI.setMatrixAt(i,o.l>0?M4.compose(o.p,Q.setFromEuler(o.e),o.s):hide)});shellI.instanceMatrix.needsUpdate=true;
  trs.forEach((o,i)=>{if(o.l<-1)return;o.l-=dt||.01;if(o.l<=0){o.l=-2;return trI.setMatrixAt(i,hide)}tv.copy(o.b).sub(o.a);const L=tv.length(),k=1-o.l/.07;Q.setFromUnitVectors(Z1,tv.divideScalar(L));const w=.013*(o.l/.07);trI.setMatrixAt(i,M4.compose(tw.copy(o.a).addScaledVector(tv,L*k*.6),Q,V(w,w,L*(1-k*.6)))) });trI.instanceMatrix.needsUpdate=true}

// ---------- zombies: 15 joints. Walking drives the joints; death hands them to physics.
const ZN=isTouch?52:96,ALIVE=isTouch?22:42;
const parts=zombieParts(),zm=zMat(),eyeM=new T.MeshBasicMaterial({color:new T.Color(5,2.4,.5)});
const pi_={};for(const k in parts){const n=k==='upper'||k==='fore'||k==='thigh'||k==='shin'?ZN*2+30:k==='chunk'?90:ZN+20;const o=pi_[k]=inst(parts[k],k==='eyes'?eyeM:zm,n,k!=='eyes');o.receiveShadow=true;for(let i=0;i<n;i++)o.setColorAt(i,tc.set('#fff'));o.count=0}
const H=0,N=1,SL=2,SR=3,EL=4,ER=5,WL=6,WR=7,PL=8,HL=9,HR=10,KL=11,KR=12,AL=13,AR=14,JR=[.12,.08,.1,.1,.06,.06,.06,.06,.13,.11,.11,.075,.075,.07,.07];
const REST=[0,1.62,0, 0,1.4,0, .2,1.33,0, -.2,1.33,0, .24,1.05,0, -.24,1.05,0, .26,.78,0, -.26,.78,0, 0,.88,0, .09,.84,0, -.09,.84,0, .1,.43,.02, -.1,.43,.02, .1,.02,0, -.1,.02,0];
const LINK=[[H,N],[N,SL],[N,SR],[SL,SR],[SL,EL],[SR,ER],[EL,WL],[ER,WR],[N,PL],[SL,PL],[SR,PL],[SL,HL],[SR,HR],[SL,HR],[SR,HL],[PL,HL],[PL,HR],[HL,HR],[HL,KL],[HR,KR],[KL,AL],[KR,AR],[H,SL],[H,SR]].map(([a,b])=>[a,b,Math.hypot(REST[a*3]-REST[b*3],REST[a*3+1]-REST[b*3+1],REST[a*3+2]-REST[b*3+2]),0]).concat([[HL,AL,.4,1],[HR,AR,.4,1],[SL,WL,.22,1],[SR,WR,.22,1],[KL,KR,.15,1],[AL,AR,.14,1],[H,PL,.55,1]]);
const BONES=[[H,N,.15,'head'],[PL,N,.215,'torso'],[SL,EL,.085,'aL'],[EL,WL,.08,'aL'],[SR,ER,.085,'aR'],[ER,WR,.08,'aR'],[HL,KL,.105,'l'],[KL,AL,.095,'l'],[HR,KR,.105,'l'],[KR,AR,.095,'l']];
const KIND={walker:{s:1,hp:100,v:[1.5,2.3],run:0},runner:{s:.96,hp:80,v:[4.3,5.6],run:1},brute:{s:1.5,hp:1100,v:[1.7,2],run:0},bloater:{s:1.12,hp:150,v:[1.5,1.9],run:0}};
const SKIN=['#8f9a78','#a39a80','#7d8a7e','#9c8a78','#87947f'],SHIRT=['#8c3a2a','#3f5f73','#c2b596','#55683f','#b57a2e','#5b4a5e','#d8d2c4','#2f3a40'],PANT=['#39424f','#5a4a38','#2e2a28','#6a6252'],HAIR=['#1c1411','#3a2416','#6b6058','#0f0d0d'];
const pick=a=>a[R()*a.length|0],col=c=>new T.Color(c);
let zs=[];const gibs=[];
function spawn(kind,z){const K=KIND[kind],o={kind,K,s:K.s*rr(.94,1.07),hp:K.hp,x:rr(-6.8,6.8),z:z??rr(-44,-33),th:0,ph:R()*6,v:rr(...K.v),run:K.run,vx:0,vz:0,alive:true,miss:0,j:new Float32Array(45),jv:new Float32Array(45),lf:0,lfv:0,ls:0,lsv:0,tw:0,twv:0,hk:0,hkv:0,arm:R()*3|0,limp:R()<.5?rr(.3,.8):0,tilt:rr(-.4,.4),atk:-1,flash:0,dmg:0,sk:col(kind==='bloater'?'#a8a552':pick(SKIN)),sh:col(kind==='bloater'?'#7f8a3a':kind==='brute'?'#6e2a1e':pick(SHIRT)),pa:col(pick(PANT)),ha:col(pick(HAIR)),bald:kind!=='walker'?R()<.6:R()<.2,t:0,gr:rr(1,8),sink:0,still:0};
  if(kind==='runner')o.arm=0;o.th=Math.atan2(me.x-o.x,me.z-o.z);zs.push(o);return o}
const J=new Float32Array(45),set=(i,x,y,z)=>{J[i*3]=x;J[i*3+1]=y;J[i*3+2]=z};
function ik(a,m,b,l1,l2,px,py,pz){const ax=J[a*3],ay=J[a*3+1],az=J[a*3+2];let dx=J[b*3]-ax,dy=J[b*3+1]-ay,dz=J[b*3+2]-az,d=Math.hypot(dx,dy,dz)||.001;const L=(l1+l2)*.998;if(d>L){const k=L/d;dx*=k;dy*=k;dz*=k;d=L;set(b,ax+dx,ay+dy,az+dz)}
  const c=(l1*l1-l2*l2+d*d)/(2*d),h=Math.sqrt(Math.max(0,l1*l1-c*c));dx/=d;dy/=d;dz/=d;const q=px*dx+py*dy+pz*dz;px-=q*dx;py-=q*dy;pz-=q*dz;const n=Math.hypot(px,py,pz)||1;set(m,ax+dx*c+px/n*h,ay+dy*c+py/n*h,az+dz*c+pz/n*h)}
function pose(z){const p=z.ph,r=z.run,st=lerp(.27,.56,r),at=z.atk>=0?Math.sin(cl(z.atk/.7,0,1)*Math.PI):0,S=Math.sin,C=Math.cos;
  const hy=.86-r*.05+Math.abs(C(p))*.03-Math.abs(z.lf)*.06,sx=S(p)*.045;set(PL,sx,hy,0);
  const ln=.15+r*.33+S(p*2)*.03+z.lf+at*.3,ro=S(p)*lerp(.1,.05,r)+z.ls,ux=S(ro),uz=S(ln)*C(ro),uy=C(ln)*C(ro);
  const nx=sx+ux*.52,ny=hy+uy*.52,nz=uz*.52;set(N,nx,ny,nz);
  const hl=ln*.35-.1+z.hk,ht=z.tilt+S(p*.5)*.12+z.ls*.8;set(H,nx+S(ht)*.23,ny+C(ht)*C(hl)*.23,nz+S(hl)*.23);
  const t=S(p)*lerp(.2,.35,r)+z.tw,cx=C(t)*.2,cz=-S(t)*.2,bx=nx-ux*.07,by=ny-uy*.07,bz=nz-uz*.07;set(SL,bx+cx,by,bz+cz);set(SR,bx-cx,by,bz-cz);
  for(const s of [1,-1]){const sh=s>0?SL:SR,e=s>0?EL:ER,w=s>0?WL:WR,q=J.subarray(sh*3,sh*3+3),up=z.arm===0||(z.arm===1&&s>0);let tx,ty,tz;
    if(r>.5){const k=S(p+(s>0?Math.PI:0));tx=-s*.05;ty=-.18+k*.2;tz=.34+k*.24}else if(up){tx=-s*.05+S(p+s)*.04;ty=-.03+S(p*1.3+s)*.07;tz=.5}else{tx=s*.07;ty=-.5;tz=.1+S(p+(s>0?Math.PI:0))*.16}
    if(at){tx=lerp(tx,-s*.1,at);ty=lerp(ty,.12-S(z.atk*6)*.2,at);tz=lerp(tz,.55,at)}tz-=z.lf*.4;set(w,q[0]+tx,q[1]+ty,q[2]+tz);ik(sh,e,w,.28,.27,s*.6,-1,-.3)}
  for(const s of [1,-1]){const h=s>0?HL:HR,k=s>0?KL:KR,a=s>0?AL:AR,f=p+(s>0?0:Math.PI),lm=s>0?1-z.limp*.6:1;set(h,sx+s*.09,hy-.04,0);set(a,s*.115,.085+Math.max(0,C(f))*lerp(.1,.26,r)*lm,S(f)*st*lm-.03-(r>.5&&C(f)>0?.06:0));ik(h,k,a,.42,.42,s*.12,0,1)}
  const c=C(z.th),s=S(z.th),k=z.s,o=z.j;for(let i=0;i<45;i+=3){const x=J[i],zz=J[i+2];o[i]=z.x+(x*c+zz*s)*k;o[i+1]=J[i+1]*k+gY(z.x);o[i+2]=z.z+(-x*s+zz*c)*k}}
const jv=(z,i,o)=>o.set(z.j[i*3],z.j[i*3+1],z.j[i*3+2]);

const a_=V(),b_=V(),x_=V(),y_=V(),z_=V(),f_=V(),u_=V(),l_=V(),cnt={},c1=new T.Color(),gore=new T.Color();
function putBone(k,A,B,sx,s,color,sz=sx){const m=pi_[k];if(cnt[k]>=m.instanceMatrix.count)return;y_.copy(B).sub(A).normalize();z_.copy(f_).addScaledVector(u_,.3);z_.addScaledVector(y_,-z_.dot(y_)).normalize();x_.crossVectors(y_,z_);M4.makeBasis(x_.multiplyScalar(sx),y_.multiplyScalar(s),z_.multiplyScalar(sz)).setPosition(A);const i=cnt[k]++;m.setMatrixAt(i,M4);if(k!=='eyes')m.setColorAt(i,color)}
function drawZ(){for(const k in pi_)cnt[k]=0;const b=bloodC();gore.setRGB(b[0]*.75,b[1]*.75,b[2]*.75);
  for(const z of zs){const s=z.s,g=(i,o)=>{jv(z,i,o);o.y-=z.sink;return o},P=g(PL,V()),n=g(N,V());u_.copy(n).sub(P).normalize();l_.copy(g(SL,a_)).sub(g(SR,b_)).normalize();f_.crossVectors(l_,u_).normalize();
    const d=Math.min(.75,z.dmg),fl=z.flash>0?1.9:1,cc=c=>c1.copy(c).lerp(gore,d*.8).multiplyScalar(fl),w=z.kind==='brute'?1.22:z.kind==='bloater'?1.28:1;
    putBone('torso',P,n,s*w*1.08,s,cc(z.sh),s*(z.kind==='bloater'?1.6+Math.sin(z.t*4)*.05:w*1.1));putBone('hip',P,n,s*w*1.05,s,cc(z.pa));
    if(!(z.miss&1)){const h=g(H,a_);putBone('head',n,h,s*(z.kind==='brute'?.95:1.08),s*1.05,cc(z.sk));if(!z.bald)putBone('hair',n,h,s*1.08,s*1.05,cc(z.ha));if(z.alive)putBone('eyes',n,h,s*1.08,s*1.05)}
    const lw=w*1.22;putBone('upper',g(SL,a_),g(EL,b_),s*lw,s,cc(z.sh));if(!(z.miss&2))putBone('fore',g(EL,a_),g(WL,b_),s*lw,s,cc(z.sk));putBone('upper',g(SR,a_),g(ER,b_),s*lw,s,cc(z.sh));if(!(z.miss&4))putBone('fore',g(ER,a_),g(WR,b_),s*lw,s,cc(z.sk));
    putBone('thigh',g(HL,a_),g(KL,b_),s*w*1.14,s,cc(z.pa));if(!(z.miss&8))putBone('shin',g(KL,a_),g(AL,b_),s*w*1.14,s,cc(z.pa));putBone('thigh',g(HR,a_),g(KR,b_),s*w*1.14,s,cc(z.pa));if(!(z.miss&16))putBone('shin',g(KR,a_),g(AR,b_),s*w*1.14,s,cc(z.pa))}
  for(const g of gibs){const m=pi_[g.k];if(cnt[g.k]>=m.instanceMatrix.count)continue;const i=cnt[g.k]++;M4.compose(tv.set(0,-g.o,0).multiplyScalar(g.s).applyQuaternion(g.q).add(g.p),g.q,tw.setScalar(g.s));m.setMatrixAt(i,M4);m.setColorAt(i,g.c);if(g.k==='head'&&g.h){const j=cnt.hair++;pi_.hair.setMatrixAt(j,M4);pi_.hair.setColorAt(j,g.h)}}
  for(const k in pi_){const m=pi_[k];m.count=cnt[k];m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true}}

function gib(k,p,v,s,c,o=.15,h){if(gibs.length>(isTouch?36:80))gibs.shift();gibs.push({k,p:p.clone(),v:v.clone(),q:new T.Quaternion().random(),w:V(rr(-1,1),rr(-1,1),rr(-1,1)).normalize(),ws:rr(6,18),s,c:c.clone().lerp(gore,.35),o,h,l:16,b:.5})}
function sever(z,bit,dir,pw){if(z.miss&bit)return;z.miss|=bit;const i=bit===1?N:bit===2?EL:bit===4?ER:bit===8?KL:KR,p=jv(z,i,V()),v=V(dir.x*pw+rr(-2,2),rr(2.5,6),dir.z*pw+rr(-2,2));
  if(bit===1){z.miss&1;p.y+=.12;if(R()<.5)gib('head',p,v,z.s*1.08,z.sk,.15,z.bald?0:z.ha.clone());for(let k=0;k<6;k++)gib('chunk',p,V(dir.x*pw*.5+rr(-3,3),rr(1,6),dir.z*pw*.5+rr(-3,3)),rr(.5,1.1),gore,0);blood(p,V(dir.x*.4,1,dir.z*.4),26,5.5,.45);z.fount=1.6}
  else{gib(bit<8?'fore':'shin',p,v,z.s,bit<8?z.sk:z.pa,.2);blood(p,dir,12,4)}}
function impulse(z,p,v,r){for(let i=0;i<15;i++){const d2=(z.j[i*3]-p.x)**2+(z.j[i*3+1]-p.y)**2+(z.j[i*3+2]-p.z)**2,w=Math.exp(-d2/(r*r));z.jv[i*3]+=v.x*w;z.jv[i*3+1]+=v.y*w;z.jv[i*3+2]+=v.z*w}z.still=0}
const pan=x=>cl(((x.x-me.x)*Math.cos(me.yaw)-(x.z-me.z)*Math.sin(me.yaw))/12,-1,1);
function kill(z,p,dir,pw,o={}){if(!z.alive)return;z.alive=false;z.t=0;z.still=0;const m=z.kind==='brute'?.6:1;
  for(let i=0;i<15;i++){z.jv[i*3]=z.vx*.8+dir.x*pw*.42*m;z.jv[i*3+1]=pw*.17*m;z.jv[i*3+2]=z.vz*.8+dir.z*pw*.42*m}
  impulse(z,p,V(dir.x*pw*m,dir.y*pw*.4+pw*.12,dir.z*pw*m),.42);z.pool=.7;
  if(o.head)sever(z,1,dir,pw*.35);
  if(z.kind==='bloater'&&!o.nb){z.fuse=.09}
  G.kills++;G.combo++;if(PK.leech&&!G.calm)me.hp=Math.min(PK.max,me.hp+PK.leech);G.comboT=2.6;G.meter=Math.min(1,G.meter+.035);sfx.kill(G.combo);hudKill(o.head);
  if(G.combo%5===0||o.head&&G.combo>2)banner(o.head&&G.combo%5?'Headshot':G.combo+'x '+['Nice','Brutal','Rampage','Unstoppable','Carnage','Apocalypse'][Math.min(5,G.combo/5-1|0)]);
  // cap the number of bodies lying around
  const dead=zs.filter(q=>!q.alive&&!q.sk_);const lim=ZN-ALIVE-4;for(let i=0;i<dead.length-lim;i++)dead[i].sk_=1}
function hurtZ(z,bone,p,dir,dmg,pw){const B=BONES[bone],head=B[3]==='head';z.flash=.07;z.dmg+=dmg/z.K.hp*.5;blood(p,V(-dir.x*.3,.25,-dir.z*.3),3,3);blood(p,dir,head?12:7,6,.28);
  // blood on the ground and walls behind
  if(R()<.7)dBlood.add(tw.set(p.x+dir.x*rr(1,3),gY(p.x),p.z+dir.z*rr(1,3)),UP,rr(.5,1.3),bloodC());
  if(!z.alive){impulse(z,p,V(dir.x*pw*.8,pw*.35,dir.z*pw*.8),.35);if(head&&dmg>25)sever(z,1,dir,pw*.4);else if(dmg>60&&R()<.4&&bone>1)sever(z,[0,0,2,2,4,4,8,8,16,16][bone],dir,pw*.5);return false}
  const k=z.kind==='brute'?.25:1,c=Math.cos(z.th),s=Math.sin(z.th),lx=dir.x*c-dir.z*s,lz=dir.x*s+dir.z*c;z.lfv+=lz*pw*.55*k*(bone>5?-.4:1);z.lsv+=lx*pw*.7*k;const sd=(p.x-z.x)*c-(p.z-z.z)*s;z.twv+=-cl(sd*6,-1,1)*lz*pw*.9*k;if(head)z.hkv+=lz*pw*1.2;z.vx+=dir.x*pw*.35*k;z.vz+=dir.z*pw*.35*k;z.atk=-1;
  z.hp-=dmg*(head?3:B[3]==='l'?.8:1);if(B[3][0]==='a'&&dmg>28&&R()<.4&&z.kind!=='brute')sever(z,B[3]==='aL'?2:4,dir,pw*.5);
  if(z.hp<=0){kill(z,p,dir,pw,{head});if(dmg>60&&!head&&R()<.5)sever(z,[1,2,2,2,4,4,8,8,16,16][bone],dir,pw*.5);return true}return false}
function rag(z,dt){const j=z.j,v=z.jv;let mx=0;const pr_=rag.p;pr_.set(j);const f=Math.exp(-.35*dt);for(let i=0;i<45;i+=3){v[i+1]-=13*dt;for(let k=0;k<3;k++){v[i+k]*=f;j[i+k]+=v[i+k]*dt}}
  for(let it=0;it<7;it++)for(const [a,b,L,min] of LINK){const A=a*3,B=b*3;let x=j[B]-j[A],y=j[B+1]-j[A+1],q=j[B+2]-j[A+2],d=Math.hypot(x,y,q)||.0001,l=L*z.s;if(min&&d>=l)continue;const c=(d-l)/d*.5;x*=c;y*=c;q*=c;j[A]+=x;j[A+1]+=y;j[A+2]+=q;j[B]-=x;j[B+1]-=y;j[B+2]-=q}
  for(let i=0;i<15;i++){const a=i*3,r=JR[i]*z.s,g=gY(j[a])+r;if(j[a+1]<g){const w=pr_[a+1]-j[a+1];if(w>.06&&i===PL&&z.t<3)sfx.thud(pan({x:j[a],z:j[a+2]}),Math.min(1,w*8));j[a+1]=g;const k=Math.min(1,14*dt);j[a]=lerp(j[a],pr_[a],k);j[a+2]=lerp(j[a+2],pr_[a+2],k)}
    if(Math.abs(j[a])>11.3){const s=Math.sign(j[a]);if(Math.abs(v[a])>3.5&&!z.wall&&j[a+1]>.3){z.wall=1;dBlood.add(tw.set(s*11.45,j[a+1],j[a+2]),x_.set(-s,0,0),rr(1.4,2.6),bloodC());sfx.thud(s*.5,1)}j[a]=s*11.3}
    if(j[a+2]>9.4)j[a+2]=9.4;
    for(const {b} of world.boxes){if(j[a]>b.min.x&&j[a]<b.max.x&&j[a+2]>b.min.z&&j[a+2]<b.max.z&&j[a+1]<b.max.y+r){const tp=b.max.y+r-j[a+1],ex=Math.min(j[a]-b.min.x,b.max.x-j[a]),ez=Math.min(j[a+2]-b.min.z,b.max.z-j[a+2]);if(tp<=ex&&tp<=ez||pr_[a+1]>=b.max.y)j[a+1]+=tp;else if(ex<ez)j[a]=j[a]-b.min.x<b.max.x-j[a]?b.min.x:b.max.x;else j[a+2]=j[a+2]-b.min.z<b.max.z-j[a+2]?b.min.z:b.max.z}}}
  for(let i=0;i<45;i++){v[i]=(j[i]-pr_[i])/dt;mx=Math.max(mx,Math.abs(v[i]))}z.still=mx<.35?z.still+dt:0}
rag.p=new Float32Array(45);

// ---------- barrels, grenades, explosions
const barrels=[];for(const [x,z] of [[-2.2,-10.5],[3.1,-13],[-6.9,-18.5],[1,-21.5],[6.8,-25],[-1.8,-28]]){const g=barrel();g.position.set(x,0,z);scene.add(g);barrels.push({g,x,z,on:true,t:0,vy:0})}
const nadeG=new T.SphereGeometry(.07,12,10);nadeG.scale(1,1,1.5);const nades=[],nadeM=new T.MeshStandardMaterial({color:'#4d5138',emissive:'#ff5a10',emissiveIntensity:2});
const ring=new T.Mesh(new T.RingGeometry(.86,1,48).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:new T.Color(3,1.6,.7),transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,fog:false}));scene.add(ring);let ringT=1;const later=[];
function explode(p,rad,green){const dm=Math.hypot(p.x-me.x,p.z-me.z);sfx.boom(pan(p),cl(1.25-dm/60,.45,1));shake(cl(1.3-dm/28,.25,1));G.hs=Math.max(G.hs,.05);
  boomL.position.copy(p).y+=1;boomL.color.set(green?'#c8ff50':'#ff8a3a');boomL.intensity=green?170:320;ring.position.copy(p).y=gY(p.x)+.05;ringT=0;ring.userData.r=rad;
  const F=green?[.5,.85,.08]:[1.9,.62,.12],n=isTouch?.55:1;
  for(let i=0;i<20*n;i++)part(p,V(rr(-1,1),rr(-.1,1.3),rr(-1,1)).multiplyScalar(rad*1.1),rr(.25,.6),.7,rad*rr(.45,.85),F,.85,1,-2,3.4);
  part(p,V(),.12,rad*1.6,rad*2.2,green?[1.6,2.2,.6]:[4,2.4,1],.8,2);
  for(let i=0;i<22*n;i++)part(V(p.x+rr(-1,1),p.y+rr(0,1),p.z+rr(-1,1)),V(rr(-1,1)*4,rr(1,4.5),rr(-1,1)*4),rr(1.2,2.9),.9,rr(2.4,4.6),green?[.16,.2,.05]:[.09,.06,.05],.62,0,-.7,1.6);
  for(let i=0;i<46*n;i++)part(p,V(rr(-1,1),rr(.1,1.5),rr(-1,1)).multiplyScalar(rr(5,15)),rr(.5,1.5),rr(.05,.12),.01,green?[3,5,.5]:[9,4,1],1,2,11,.5);
  for(let i=0;i<14*n;i++){const a=i/14*6.28;part(V(p.x,.2,p.z),V(Math.cos(a)*11,.5,Math.sin(a)*11),rr(.6,1.1),.5,2.4,[.4,.24,.16],.4,0,0,3.5)}
  if(!green)dScor.add(tw.set(p.x,gY(p.x),p.z),UP,rad*1.1);
  let k=0;for(const z of zs.slice()){const c=jv(z,PL,V()),d=c.distanceTo(p);if(d>rad+.5)continue;const f=1-d/(rad+.5),dir=c.clone().sub(p);dir.y=0;dir.normalize();const pw=6+f*9;
    if(z.alive){z.hp-=(420*f+60)*PK.boom;z.dmg+=f;if(z.hp<=0){kill(z,V(c.x,c.y-.3,c.z),dir,pw*.75,{nb:0});for(let i=0;i<15;i++){z.jv[i*3+1]+=pw*rr(.35,.6)}k++}else{z.lfv+=8;z.vx+=dir.x*6;z.vz+=dir.z*6}}
    else impulse(z,c,V(dir.x*pw*.7,pw*.7,dir.z*pw*.7),1);
    if(!z.alive){if(f>.35)for(const b of [2,4,8,16])if(R()<f*.75)sever(z,b,dir,pw*.5);if(f>.55&&R()<.6)sever(z,1,dir,pw*.4)}}
  for(const b of barrels)if(b.on&&Math.hypot(b.x-p.x,b.z-p.z)<rad)later.push([.12+R()*.16,()=>popBarrel(b)]);
  if(!G.calm&&dm<rad*.7)hurtMe(25);if(k>3)G.slowT=.55;return k}
function popBarrel(b){if(!b.on)return;b.on=false;b.t=rr(16,24);b.g.visible=false;explode(V(b.x,.6,b.z),5.6)}

// ---------- player and guns
const me={x:0,z:1.5,vx:0,vz:0,yaw:0,pitch:-.03,h:1.66,bob:0,hp:100,hurtT:9};
const PK0={dmg:1,rel:1,cap:1,spd:1,boom:1,max:100,nade:1,leech:0},PK={...PK0},capOf=w=>Math.round(w.cap*PK.cap);
const G={state:'menu',calm:true,kills:0,combo:0,comboT:0,meter:1,slow:false,hs:0,slowT:0,wave:0,left:0,spawnT:0,ts:1,time:0,over:false};
const spring=(k,d)=>({x:0,v:0,k,d,step(dt){const n=Math.max(1,Math.ceil(dt/.008)),h=dt/n;for(let i=0;i<n;i++){this.v+=(-this.k*this.x-this.d*this.v)*h;this.x+=this.v*h}return this.x}});
const kP=spring(190,19),kY=spring(170,17),gZ=spring(260,20),gR=spring(210,17),gT=spring(180,13),fovS=spring(240,20),swX=spring(150,18),swY=spring(150,18);
const W={shotgun:{n:'Shotgun',cap:8,rate:.62,dmg:34,pel:10,sp:.052,pw:11,pen:1,k:[1.7,1.5,4.6,1.05],rel:1.15,sh:[.0105,.055,'#b3200f']},
 magnum:{n:'Hand cannon',cap:6,rate:.3,dmg:190,pel:1,sp:.003,pw:13,pen:3,k:[1.5,1.2,6.2,.75],rel:1},
 rifle:{n:'Rifle',cap:45,rate:.082,dmg:44,pel:1,sp:.014,pw:5.2,pen:2,k:[.42,1,1,.24],auto:1,rel:1.1,sh:[.006,.036,'#ffffff']},
 launcher:{n:'Grenades',cap:6,rate:.62,k:[1.3,1.5,3.4,.5],rel:1.3}};
const GN=Object.keys(W),gm=guns();let cur='shotgun',swT=0,cool=0,rel=0,firing=false,queued=0,ads=0,adsOn=false,kickT=0,pumpT=9,fired=0;
for(const k of GN){W[k].am=W[k].cap;const g=gm[k].g;g.visible=k===cur;gcam.add(g)}
const flT=n=>tex(canvas(256,256,g=>{g.translate(128,128);g.globalCompositeOperation='lighter';const q=g.createRadialGradient(0,0,0,0,0,62);q.addColorStop(0,'#fff');q.addColorStop(.4,'rgba(255,190,90,.8)');q.addColorStop(1,'rgba(255,90,10,0)');g.fillStyle=q;g.fillRect(-128,-128,256,256);for(let i=0;i<n;i++){g.save();g.rotate(i/n*6.283+rr(-.25,.25));const l=rr(60,124),w=rr(8,20),u=g.createLinearGradient(0,0,l,0);u.addColorStop(0,'#fff');u.addColorStop(.35,'rgba(255,180,70,.9)');u.addColorStop(1,'rgba(255,70,0,0)');g.fillStyle=u;g.beginPath();g.moveTo(0,-w);g.quadraticCurveTo(l*.5,-w*.8,l,0);g.quadraticCurveTo(l*.5,w*.8,0,w);g.fill();g.restore()}}));
const flM=[5,7,9].map(n=>new T.MeshBasicMaterial({map:flT(n),color:new T.Color(5,3.6,2.2),transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide})),fl=new T.Group(),f1=new T.Mesh(new T.PlaneGeometry(1,1),flM[0]),f2=new T.Mesh(new T.PlaneGeometry(1.5,.55).rotateY(Math.PI/2).translate(0,0,-.5),flM[1]);fl.add(f1,f2);gcam.add(fl);fl.visible=false;let flL=0;
let trauma=0;const shake=a=>{trauma=Math.min(1,trauma+a)};
const fwd=(o=V())=>o.set(0,0,-1).applyEuler(cam.rotation);
function camPt(p,o=V()){const k=Math.tan(cam.fov*Math.PI/360)/Math.tan(gcam.fov*Math.PI/360);return o.set(p.x*k,p.y*k,p.z*1.0).applyQuaternion(cam.quaternion).add(cam.position)}
function muzzleLocal(k){const g=gm[k];g.g.updateMatrix();return V(...g.muzzle).applyMatrix4(g.g.matrix)}
function rayBox(o,d,b){let t0=0,t1=1e9;for(const k of ['x','y','z']){const i=1/d[k];let a=(b.min[k]-o[k])*i,c=(b.max[k]-o[k])*i;if(a>c)[a,c]=[c,a];t0=Math.max(t0,a);t1=Math.min(t1,c);if(t0>t1)return 1e9}return t0>0?t0:1e9}
function envHit(o,d){let t=120,n=V(0,1,0),m='c';if(d.y<0){const y=(-o.y)/d.y;const x=o.x+d.x*y;if(Math.abs(x)<7.9)t=y;else t=(.14-o.y)/d.y}
  if(Math.abs(d.x)>1e-4){const w=(Math.sign(d.x)*11.48-o.x)/d.x;if(w>0&&w<t){t=w;n.set(-Math.sign(d.x),0,0)}}if(d.z>0){const w=(9.8-o.z)/d.z;if(w<t){t=w;n.set(0,0,-1);m='m'}}
  for(const q of world.boxes){const w=rayBox(o,d,q.b);if(w<t){t=w;m=q.m?'m':'s';n.copy(d).multiplyScalar(-1)}}return{t,n,m}}
function segHit(o,d,z,a,b,r){const ax=z.j[a*3],ay=z.j[a*3+1],az=z.j[a*3+2],ux=z.j[b*3]-ax,uy=z.j[b*3+1]-ay,uz=z.j[b*3+2]-az,wx=o.x-ax,wy=o.y-ay,wz=o.z-az,B=ux*d.x+uy*d.y+uz*d.z,C=ux*ux+uy*uy+uz*uz,D=d.x*wx+d.y*wy+d.z*wz,E=ux*wx+uy*wy+uz*wz,q=C-B*B;let s=q<1e-6?0:cl((E-B*D)/q,0,1),t=B*s-D;const x=wx+d.x*t-ux*s,y=wy+d.y*t-uy*s,w=wz+d.z*t-uz*s,e=r*r-(x*x+y*y+w*w);return e>0&&t>0?t-Math.sqrt(e):1e9}
function ray(o,d,w,from,trail){const env=envHit(o,d);let hits=[];for(const b of barrels)if(b.on){const x=b.x-o.x,z=b.z-o.z,t=x*d.x+z*d.z+(.45-o.y)*d.y,px=o.x+d.x*t-b.x,py=o.y+d.y*t,pz=o.z+d.z*t-b.z;if(t>0&&t<env.t&&Math.hypot(px,pz)<.36&&py>0&&py<1)hits.push({t,b})}
  for(const z of zs){const x=z.j[24]-o.x,y=z.j[25]-o.y,q=z.j[26]-o.z,t=x*d.x+y*d.y+q*d.z;if(t<-1||t>env.t+1||x*x+y*y+q*q-t*t>2.6*z.s*z.s)continue;let best=1e9,bi=0;BONES.forEach((b,i)=>{if(i===0&&z.miss&1||i===3&&z.miss&2||i===5&&z.miss&4||i===7&&z.miss&8||i===9&&z.miss&16)return;const h=segHit(o,d,z,b[0],b[1],b[2]*z.s*(z.kind==='bloater'&&i===1?1.5:z.alive?1.12:1));if(h<best-(i===0?.12:0)){best=h;bi=i}});if(best<env.t)hits.push({t:best,z,i:bi})}
  hits.sort((a,b)=>a.t-b.t);let pen=w.pen,end=env.t,res=0;for(const h of hits){const p=o.clone().addScaledVector(d,h.t);if(h.b){popBarrel(h.b);end=h.t;pen=0;res|=1;break}const al=h.z.alive,far=w.pel>1?cl(1.25-h.t/38,.4,1.1):1;const k=hurtZ(h.z,h.i,p,d,w.dmg*far*PK.dmg,w.pw*(w.pel>1?far*.62:1));if(al)res|=1|(k?2:0)|(h.i===0?4:0);sfx.splat(pan(p),w.pel>1?.35:.75,k&&h.i===0);if(al)pen--;if(pen<=0){end=h.t;break}}
  const e=o.clone().addScaledVector(d,end);if(trail)tracer(from,e);if(pen>0&&end<119){const c=env.m==='m'?0:1;for(let i=0;i<(w.pel>1?3:7);i++)part(e,V(env.n.x*3+rr(-2.5,2.5),env.n.y*3+rr(0,3),env.n.z*3+rr(-2.5,2.5)),rr(.15,.45),.05,.008,[8,4,1.2],1,2,9,1);part(e,V(env.n.x+rr(-.3,.3),env.n.y+.4,env.n.z),rr(.5,1),.12,rr(.5,.9),[.5,.34,.24],.5,0,-.2,2);if(c){dHole.add(e,env.n,rr(.07,.13));if(R()<.5)sfx.concrete(pan(e))}else if(R()<.6)sfx.metal(pan(e))}return res}
function shoot(){const w=W[cur],g=gm[cur];if(rel>0||swT>0)return;if(cool>0){queued=.18;return}if(w.am<=0){sfx.empty();reload();return}
  w.am--;cool=w.rate;fired=.09;sfx.shot(cur);const [kp,sh,kv,kz]=w.k,ak=lerp(1,.6,ads);kP.v+=kp*ak;kY.v+=rr(-.5,.5)*kp*ak;gZ.v+=kz*2.4;gR.v+=kv;gT.v+=rr(-1,1)*kv*.6;fovS.v+=kp*26*calm;shake(cur==='rifle'?.1:.36);post.uniforms.ca.value=Math.max(post.uniforms.ca.value,cur==='rifle'?.03:.1);
  const ml=muzzleLocal(cur),mp=camPt(ml),d0=fwd();flL=cur==='rifle'?.035:.055;fl.visible=true;fl.position.copy(ml);fl.rotation.z=0;f1.rotation.z=R()*6.3;f1.material=flM[R()*3|0];const fs=(cur==='shotgun'?.62:cur==='magnum'?.56:cur==='launcher'?.3:.36)*rr(.8,1.2);fl.scale.setScalar(fs);flashL.position.copy(mp).addScaledVector(d0,.5);flashL.intensity=cur==='rifle'?70:180;gflash.position.copy(ml).add(V(0,.03,.12));gflash.intensity=cur==='rifle'?1.6:4;
  const n=cur==='rifle'?1:5;for(let i=0;i<n;i++)part(mp,V(d0.x*rr(1,5)+rr(-.4,.4),d0.y*3+rr(0,.8),d0.z*rr(1,5)+rr(-.4,.4)),rr(.4,1.1),.1,rr(.5,1.1),[.55,.42,.34],cur==='rifle'?.14:.26,0,-.5,3.2);if(cur!=='rifle')for(let i=0;i<12;i++)part(mp,V(d0.x*rr(6,16)+rr(-2,2),d0.y*10+rr(-1.4,2),d0.z*rr(6,16)+rr(-2,2)),rr(.08,.25),.035,.006,[9,5,1.5],1,2,4,2);
  if(cur==='launcher'){const m=new T.Mesh(nadeG,nadeM);m.position.copy(mp);scene.add(m);nades.push({m,v:d0.clone().multiplyScalar(33).add(V(0,2.4,0)),l:3})}
  else{let r=0,kills=G.kills;const sp=w.sp*lerp(1,.45,ads)*(1+Math.min(1,Math.hypot(me.vx,me.vz)/8)*.5);for(let i=0;i<w.pel;i++){const a=R()*6.28,q=Math.sqrt(R())*sp,d=V(Math.cos(a)*q,Math.sin(a)*q,-1).normalize().applyQuaternion(cam.quaternion);r|=ray(cam.position,d,w,mp,i%2===0||w.pel===1)}
    if(r&1)hitMark(r&2);const k=G.kills-kills;if(k)G.hs=Math.max(G.hs,cur==='rifle'?.012:.045);if(k>=3)G.slowT=.4}
  if(w.sh)later.push([cur==='shotgun'?.3:.0,()=>eject(w,g)]);if(cur==='shotgun'){pumpT=0;sfx.pump(.24)}if(cur==='magnum'||cur==='launcher')g.spin=(g.spin||0)+1;if(w.am<=0)later.push([w.rate*.8,()=>W[cur]===w&&reload()]);hudGun();if(navigator.vibrate&&isTouch)try{navigator.vibrate(cur==='rifle'?12:35)}catch(e){}}
function eject(w,g){const o=shells[si=(si+1)%60];g.g.updateMatrix();o.l=14;o.p.copy(camPt(V(...g.eject).applyMatrix4(g.g.matrix)));o.v.set(rr(1.6,2.8),rr(1.4,2.4),rr(-.2,.7)).applyEuler(new T.Euler(0,me.yaw,0));o.w.set(rr(-25,25),rr(-20,20),0);o.e.set(R()*3,R()*3,0);o.s.set(w.sh[0],w.sh[1],w.sh[0]);shellI.setColorAt(si,tc.set(w.sh[2]));shellI.instanceColor.needsUpdate=true}
function reload(){const w=W[cur];if(rel>0||w.am>=capOf(w)||swT>0)return;rel=w.rel;sfx.clack(.8,.18);sfx.clack(1,w.rel*.55);sfx.clack(1.35,w.rel*.85);if(cur==='magnum')for(let i=0;i<capOf(w)-w.am;i++)later.push([.2+i*.03,()=>eject({sh:[.0075,.034,'#ffffff']},gm.magnum)])}
function equip(k){if(k===cur||!W[k])return;rel=0;swT=.32;gm[cur].g.visible=false;cur=k;gm[k].g.visible=true;cool=0;pumpT=9;sfx.clack(.9);sfx.clack(1.2,.12);hudGun()}
function kickM(){if(kickT>0)return;kickT=.55;sfx.kick();shake(.4);kP.v-=1.1;const d=fwd();d.y=0;d.normalize();let n=0;for(const z of zs){const x=z.x-me.x,q=z.z-me.z,l=Math.hypot(x,q);if(!z.alive||l>3.1||(x*d.x+q*d.z)/l<.35)continue;n++;const c=jv(z,PL,V());c.y+=.2;z.hp-=z.kind==='brute'?160:400;if(z.hp<=0)kill(z,c,V(x/l,.1,q/l),15,{});else{z.vx+=x/l*7;z.vz+=q/l*7;z.lfv-=5}}if(n){sfx.splat(0,1);hitMark(1);G.hs=.05}}
function hurtMe(d){if(G.calm||G.state!=='play')return;me.hp-=d;me.hurtT=0;sfx.hurt();shake(.5);kY.v+=rr(-2,2);post.uniforms.ca.value=.16;$('hurt').style.opacity=.9;if(me.hp<=0){me.hp=0;G.over=true;G.state='over';const b=store.get('best',0);store.set('best',Math.max(b,G.kills));store.set('bestWave',Math.max(store.get('bestWave',0),G.wave));sfx.boom(0,.5);unlock();panel('They got you',`${G.kills} zombies dropped, wave ${G.wave}. Best so far: ${Math.max(b,G.kills)}.`,'Go again')}}

// ---------- HUD
let hmT=0,kP2=0,cbT=0;const hitMark=k=>{hmT=k?.28:.14;$('hm').firstElementChild.setAttribute('stroke',k?'#ff4a2b':'#fff')};
function hudKill(){$('kn').textContent=G.kills;kP2=1}
function banner(t){$('ct').textContent=t;cbT=1.1}
function hudGun(){const w=W[cur];$('am').textContent=w.am;$('gn').textContent=w.n;[...$('slots').children].forEach((b,i)=>b.className=GN[i]===cur?'on':'')}
$('slots').innerHTML=GN.map((k,i)=>`<button data-k="${k}">${['Shotgun','Cannon','Rifle','Boom'][i]}</button>`).join('');$('slots').addEventListener('pointerdown',e=>{const k=e.target.dataset.k;if(k){e.preventDefault();e.stopPropagation();equip(k)}});

// ---------- flow
function begin(calmMode){initAudio();G.calm=calmMode;Object.assign(G,{state:'play',kills:0,combo:0,comboT:0,meter:1,wave:0,left:0,spawnT:0,over:false,slow:false,time:0});Object.assign(me,{x:0,z:1.5,vx:0,vz:0,hp:100,yaw:0,pitch:-.03});zs=[];gibs.length=0;later.length=0;later.nw=0;dBlood.clear();dHole.clear();dScor.clear();for(const b of barrels)if(!b.on)b.t=0;Object.assign(PK,PK0);nadeCd=0;for(const k of GN)W[k].am=capOf(W[k]);rel=0;
  if(calmMode)crowd();else nextWave();$('hpw').hidden=calmMode;$('wave').textContent=calmMode?'kills':'kills, wave '+G.wave;$('kn').textContent=0;hudGun();show()}
function crowd(){for(let i=0;i<14;i++)spawn(i%7===6?'bloater':'walker',rr(-34,-11))}
function nextWave(){G.wave++;G.left=8+G.wave*5;banner('Wave '+G.wave);$('wave').textContent='kills, wave '+G.wave}
const PERKS=[['Hollow points','Bullets hit 30% harder',()=>PK.dmg*=1.3],['Fast hands','Reload 35% faster',()=>PK.rel*=1.35],['Big magazines','50% more rounds in every gun',()=>{PK.cap*=1.5;for(const k of GN)W[k].am=capOf(W[k]);hudGun()}],['Thick skin','40 more health, and a full heal',()=>{PK.max+=40;me.hp=PK.max}],['Running shoes','Move 20% faster',()=>PK.spd*=1.2],['Demolition','Explosions hit 60% harder',()=>PK.boom*=1.6],['Grenade belt','Grenades come back 40% sooner',()=>PK.nade*=.6],['Second wind','Every kill gives back health',()=>PK.leech+=2]];
function perks(){if(G.state!=='play')return;G.state='perk';releaseAll();$('hud').hidden=$('touch').hidden=true;$('wDone').textContent='Wave '+G.wave+' cleared';const p=PERKS.slice().sort(()=>R()-.5).slice(0,3),h=$('picks');h.textContent='';p.forEach(k=>{const b=document.createElement('button'),m=document.createElement('small');b.textContent=k[0];m.textContent=k[1];b.append(m);b.onclick=()=>{if(G.state!=='perk')return;k[2]();sfx.pump(0);$('perk').hidden=true;G.state='play';show();nextWave()};h.append(b)});$('perk').hidden=false}
function showBest(){const b=store.get('best',0);$('best').textContent=b?`Best run: ${b} kills, wave ${store.get('bestWave',1)}`:''}showBest();
function releaseAll(){firing=false;fireBtn=false;stick.id=null;stick.x=stick.y=0;aim.fire=null;if(touchPos)touchPos.clear();const s=$('stick');s.style.cssText='';s.firstElementChild.style.transform=''}
let nadeCd=0,fireBtn=false,touchPos=null;
function throwNade(){if(nadeCd>0||G.state!=='play')return;nadeCd=5*PK.nade;const d=fwd(),m=new T.Mesh(nadeG,nadeM);m.position.copy(cam.position).addScaledVector(d,.5);m.position.y-=.12;scene.add(m);nades.push({m,v:d.clone().multiplyScalar(19).add(V(0,3.6,0)),l:3});sfx.clack(1.4);kP.v-=.5}
function show(){$('menu').hidden=$('pause').hidden=$('perk').hidden=true;$('hud').hidden=false;$('touch').hidden=false;releaseAll()}
function panel(t,p,b){$('hud').hidden=true;releaseAll();$('pTitle').textContent=t;$('pText').textContent=p;$('bResume').textContent=b;$('pause').hidden=false;$('touch').hidden=true}
function pause(){if(G.state!=='play')return;G.state='pause';unlock();panel('Paused','Breathe. They will wait.','Resume')}
$('bUnwind').onclick=()=>begin(true);$('bSurvive').onclick=()=>begin(false);
$('bResume').onclick=()=>{if(G.over)return begin(G.calm);G.state='play';initAudio();show()};
$('bMenu').onclick=()=>{G.state='menu';$('pause').hidden=true;$('hud').hidden=$('perk').hidden=true;$('menu').hidden=false;showBest();zs=[];gibs.length=0;crowd()};
let sens=store.get('sens',1);$('sens').value=sens;$('sens').oninput=e=>{sens=+e.target.value;store.set('sens',sens)};{const v=store.get('vol',.8);$('vol').value=v;setVolume(v)}$('vol').oninput=e=>{setVolume(+e.target.value);store.set('vol',+e.target.value)};$('goo').onclick=()=>{goo=goo?0:1;store.set('goo',goo);setGoo()};

// ---------- input
const K={},cv=$('c');let locked=false,lockFail=0,mx=.5,my=.5,free=false;
function lock(){return;const f=()=>{lockFail++;free=true};try{const p=cv.requestPointerLock();p&&p.catch&&p.catch(f)}catch(e){f()}}
function unlock(){if(document.pointerLockElement)document.exitPointerLock()}
document.addEventListener('pointerlockchange',()=>{const w=locked;locked=document.pointerLockElement===cv;if(locked){free=false;lockFail=0}else if(w&&G.state==='play')pause()});
document.addEventListener('pointerlockerror',()=>{free=true;lockFail++});
function look(dx,dy){const k=sens*.0021*lerp(1,.55,ads);me.yaw-=dx*k;me.pitch=cl(me.pitch-dy*k,-1.2,1.2);swX.v+=dx*.0035;swY.v+=dy*.0035}
addEventListener('mousemove',e=>{mx=e.clientX/innerWidth;my=e.clientY/innerHeight;if(G.state==='play'&&!isTouch&&(locked||free))look(cl(e.movementX,-300,300),cl(e.movementY,-300,300))});
addEventListener('mousedown',e=>{if(G.state!=='play'||isTouch||e.target.closest('button'))return;if(!locked)lock();if(e.button===0){firing=true;shoot()}if(e.button===2)adsOn=true});
addEventListener('mouseup',e=>{if(e.button===0)firing=false;if(e.button===2)adsOn=false});addEventListener('contextmenu',e=>e.preventDefault());
addEventListener('wheel',e=>{if(G.state==='play')equip(GN[(GN.indexOf(cur)+(e.deltaY>0?1:3))%4])},{passive:true});
function slowmo(){if(G.slow)G.slow=false;else if(G.meter>.12){G.slow=true}else return;sfx.slow(G.slow)}
addEventListener('keydown',e=>{if(G.state!=='play')return;if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();if(e.repeat)return;K[e.code]=1;const n=+e.key;if(n>=1&&n<=4)equip(GN[n-1]);if(e.code==='KeyR')reload();if(e.code==='KeyF')kickM();if(e.code==='Space')slowmo();if(e.code==='KeyP'||e.code==='Escape')pause()});
addEventListener('keyup',e=>{K[e.code]=0});addEventListener('blur',()=>{for(const k in K)K[k]=0;firing=false;adsOn=false;pause()});document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();sleepAudio(document.hidden)});
const stick={x:0,y:0,id:null},aim={id:null,fire:null};
{const t=$('touch'),s=$('stick'),kn=s.firstElementChild,pos=touchPos=new Map();
  t.addEventListener('pointerdown',e=>{e.preventDefault();const b=e.target.closest('button')?.id;try{t.setPointerCapture(e.pointerId)}catch(_){}
    if(b==='tPause')return pause();
    if(b==='tSlow')slowmo();if(b==='tKick')kickM();if(b==='tNade')throwNade();if(b==='tRel')reload();if(b==='tAim')adsOn=!adsOn;
    if(b==='tFire'){firing=true;shoot();aim.fire=e.pointerId}
    pos.set(e.pointerId,[e.clientX,e.clientY]);
    if(!b&&e.clientX<innerWidth*.42&&stick.id===null){stick.id=e.pointerId;stick.ox=e.clientX;stick.oy=e.clientY;s.style.left=e.clientX+'px';s.style.top=e.clientY+'px';s.style.bottom='auto';s.style.margin='-60px'}});
  t.addEventListener('pointermove',e=>{const p=pos.get(e.pointerId);if(!p)return;if(e.pointerId===stick.id){const x=e.clientX-stick.ox,y=e.clientY-stick.oy,l=Math.hypot(x,y)||1,m=Math.min(1,l/46);stick.x=x/l*m;stick.y=y/l*m;kn.style.transform=`translate(${stick.x*35}px,${stick.y*35}px)`}else{const dx=e.clientX-p[0],dy=e.clientY-p[1],q=1+Math.min(1.1,Math.hypot(dx,dy)/22);look(dx*2.3*q,dy*2*q)}p[0]=e.clientX;p[1]=e.clientY});
  const up=e=>{pos.delete(e.pointerId);if(e.pointerId===aim.fire){firing=false;aim.fire=null}if(e.pointerId===stick.id){stick.id=null;stick.x=stick.y=0;kn.style.transform='';s.style.cssText=''}};t.addEventListener('pointerup',up);t.addEventListener('pointercancel',up)}
// settings
let autoF=store.get('auto',0),gfx=store.get('gfx',0);
const labels=()=>{$('auto').textContent='Auto fire: '+(autoF?'on':'off');$('gfx').textContent='Graphics: '+['auto','low','high'][gfx]};labels();
$('auto').onclick=()=>{autoF=autoF?0:1;store.set('auto',autoF);labels()};
$('gfx').onclick=()=>{gfx=(gfx+1)%3;store.set('gfx',gfx);store.set('q',0);wantQ=gfx===1?5:0;labels()};
// Android back button: returns 1 when the app should close
window.onAppBack=()=>{if(G.state==='play'){pause();return 0}if(G.state==='menu')return 1;$('bMenu').onclick();return 0};
// is the crosshair on a living zombie, with nothing solid in between?
let onT=false;function onTarget(){const o=cam.position,d=fwd(tv.clone()),far=cur==='shotgun'?17:36,e=envHit(o,d).t;for(const z of zs)if(z.alive)for(let i=0;i<4;i++){const b=BONES[i],h=segHit(o,d,z,b[0],b[1],b[2]*z.s*(i<2?1.5:1));if(h<far&&h<e)return true}return false}
// gamepad: sticks move and aim, RT fire, LT zoom, LB grenade, RB next gun, A slow, B kick, X reload, Start pause
let gpOld=[],gpAds=false;function pad(dt){const g=[...(navigator.getGamepads?.()||[])].find(p=>p&&p.connected);if(!g)return;const b=i=>g.buttons[i]?.pressed||g.buttons[i]?.value>.4,hit=i=>b(i)&&!gpOld[i],dz=v=>Math.abs(v)<.16?0:(v-Math.sign(v)*.16)/.84;
  if(G.state==='play'){if(stick.id===null){stick.x=dz(g.axes[0]||0);stick.y=dz(g.axes[1]||0)}const x=dz(g.axes[2]||0),y=dz(g.axes[3]||0);if(x||y)look(x*Math.abs(x)*1500*dt,y*Math.abs(y)*950*dt);
    if(hit(7)){firing=true;shoot()}else if(!b(7)&&gpOld[7])firing=false;if(b(6)!==gpAds){gpAds=!!b(6);adsOn=gpAds}if(hit(4))throwNade();if(hit(5))equip(GN[(GN.indexOf(cur)+1)%4]);if(hit(0))slowmo();if(hit(1))kickM();if(hit(2))reload();if(hit(9))pause()}
  else if(hit(0)||hit(9)){const p=['perk','pause','menu'].find(i=>!$(i).hidden);p&&$(p).querySelector('.go button')?.click()}
  gpOld=g.buttons.map((_,i)=>b(i))}

// ---------- simulation
let acc=0,groanT=0,fireT=0;
function director(dt){if(G.state==='perk')return;const al=zs.reduce((n,z)=>n+z.alive,0);G.spawnT-=dt;
  if(G.state==='menu'){if(al<12)spawn('walker',rr(-44,-30));return}
  if(G.calm){const t=Math.min(ALIVE,13+G.kills*.14);if(al<t&&G.spawnT<=0){G.spawnT=.16;const r=R();spawn(G.kills>60&&r<.035&&!zs.some(z=>z.alive&&z.kind==='brute')?'brute':r<.14?'bloater':r<.14+Math.min(.3,G.kills*.003)?'runner':'walker')}}
  else if(G.left>0){if(al<Math.min(ALIVE,8+G.wave*3)&&G.spawnT<=0){G.spawnT=.35;G.left--;const r=R();spawn(G.wave>2&&r<.05?'brute':r<.13?'bloater':r<.13+Math.min(.4,G.wave*.07)?'runner':'walker')}}else if(al===0&&!later.nw){later.nw=1;me.hp=Math.min(PK.max,me.hp+40);later.push([1.8,()=>{later.nw=0;perks()}])}}
function sim(dt){G.time+=dt;
  for(let i=later.length;i--;){if((later[i][0]-=dt)<=0)later.splice(i,1)[0][1]()}
  director(dt);const act=G.state==='play',obst=world.circles.concat(barrels.filter(b=>b.on).map(b=>({x:b.x,z:b.z,r:.4})));
  for(const z of zs){z.t+=dt;z.flash-=dt;if(!z.alive)continue;let dx=me.x-z.x,dz=me.z-z.z;const d=Math.hypot(dx,dz)||1;dx/=d;dz/=d;let ax=dx,az=dz;
    for(const o of zs){if(o===z||!o.alive)continue;const x=z.x-o.x,q=z.z-o.z,l=x*x+q*q,m=.42*(z.s+o.s);if(l<m*m&&l>0){const k=(1-Math.sqrt(l)/m)*2.4/Math.sqrt(l);ax+=x*k;az+=q*k}}
    for(const o of obst){const x=z.x-o.x,q=z.z-o.z,l=Math.hypot(x,q),m=o.r+1;if(l<m){const k=(1-l/m)*3.4,s=Math.sign(x*dz-q*dx)||1;ax+=x/l*k+dz*s*k*.8;az+=q/l*k-dx*s*k*.8;if(l<o.r+.3){z.x=o.x+x/l*(o.r+.3);z.z=o.z+q/l*(o.r+.3)}}}
    const al=Math.hypot(ax,az)||1,near=d<1.5+z.s*.25,sp=near?0:z.v*(z.atk>=0?.3:1),g=Math.min(1,dt*5);z.vx=lerp(z.vx,ax/al*sp,g);z.vz=lerp(z.vz,az/al*sp,g);z.x=cl(z.x+z.vx*dt,-10.8,10.8);z.z+=z.vz*dt;
    const th=Math.atan2(dx,dz);z.th+=Math.atan2(Math.sin(th-z.th),Math.cos(th-z.th))*Math.min(1,dt*4);const mv=Math.hypot(z.vx,z.vz)/z.s;z.ph+=dt*(mv*(z.run?2.1:3.3)+.8);
    if(act&&near&&z.atk<0)z.atk=0;if(z.atk>=0){const b=z.atk;z.atk+=dt;if(b<.38&&z.atk>=.38&&d<2){if(G.calm){if(R()<.35){shake(.2);kY.v+=rr(-.8,.8)}}else hurtMe(z.kind==='brute'?28:11)}if(z.atk>1)z.atk=-1}
    for(const [a,v,k,c] of [['lf','lfv',90,9],['ls','lsv',90,9],['tw','twv',80,9],['hk','hkv',120,10]]){z[v]+=(-k*z[a]-c*z[v])*dt;z[a]=cl(z[a]+z[v]*dt,-1,1)}
    z.gr-=dt;if(z.gr<0&&groanT<=0){z.gr=rr(4,11);groanT=.35;if(d<30)sfx.groan(pan(z),cl(.42-d/75,.04,.36),z.kind==='brute')}pose(z)}
  groanT-=dt;
  acc=Math.min(acc+dt,.05);if(acc>1/240){const h=acc/Math.ceil(acc/(1/75)),n=Math.round(acc/h);for(let i=0;i<n;i++)for(const z of zs)if(!z.alive&&z.still<.6&&!z.sk_)rag(z,h);acc=0}
  for(let i=zs.length;i--;){const z=zs[i];if(z.alive)continue;if(z.fuse){z.fuse-=dt;if(z.fuse<=0){z.fuse=0;const p=jv(z,PL,V());for(const b of [1,2,4])if(R()<.8)sever(z,b,V(rr(-1,1),0,rr(-1,1)),6);for(let k=0;k<12;k++)gib('chunk',p,V(rr(-5,5),rr(2,8),rr(-5,5)),rr(.7,1.7),gore,0);explode(p,3.6,1)}}
    if(z.fount>0){z.fount-=dt;if(R()<dt*45){const n=jv(z,N,V()),q=jv(z,PL,V());blood(n,n.clone().sub(q).normalize(),2,3.6*z.fount,.12)}}
    if(z.pool>0){z.pool-=dt;if(z.pool<=0){const p=jv(z,N,V());if(p.y<.6)dBlood.add(tw.set(p.x,gY(p.x),p.z),UP,rr(1.5,2.6)*z.s,bloodC().map(v=>v*.6),3);else z.pool=.4}}
    if(z.sk_||z.t>40){z.sk_=1;z.sink+=dt*.35;if(z.sink>.7)zs.splice(i,1)}}
  for(let i=gibs.length;i--;){const g=gibs[i];g.l-=dt;if(g.l<0){gibs.splice(i,1);continue}g.v.y-=13*dt;g.p.addScaledVector(g.v,dt);g.q.premultiply(Q.setFromAxisAngle(g.w,g.ws*dt));const y=gY(g.p.x)+.07*g.s;if(g.p.y<y){g.p.y=y;if(g.v.y<-2){sfx.thud(pan(g.p),.25);if(R()<.6)dBlood.add(tw.set(g.p.x,y-.07*g.s,g.p.z),UP,rr(.3,.8),bloodC())}g.v.y*=-.32;g.v.x*=.55;g.v.z*=.55;g.ws*=.5;if(Math.abs(g.v.y)<.5){g.v.set(0,0,0);g.ws=0}}else if(R()<dt*22)blood(g.p,UP,1,.6);if(Math.abs(g.p.x)>11.3){g.v.x*=-.4;g.p.x=Math.sign(g.p.x)*11.3}}
  for(let i=nades.length;i--;){const n=nades[i];n.l-=dt;n.v.y-=11*dt;const L=n.v.length()*dt,d=n.v.clone().normalize(),e=envHit(n.m.position,d);let hit=e.t<L+.1;for(const z of zs)if(z.alive&&Math.hypot(z.x-n.m.position.x,z.z-n.m.position.z)<.55*z.s&&n.m.position.y<1.95*z.s)hit=true;n.m.position.addScaledVector(n.v,dt);n.m.lookAt(tv.copy(n.m.position).add(d));part(n.m.position,V(0,.2,0),.7,.1,.4,[.5,.4,.33],.35,0,0,1);if(hit||n.l<0){n.m.position.y=Math.max(.35,n.m.position.y);explode(n.m.position.clone(),5.2);scene.remove(n.m);nades.splice(i,1)}}
  for(const b of barrels){if(!b.on){b.t-=dt;if(b.t<=0){b.on=true;b.g.visible=true;b.g.position.y=9;b.vy=0}}else if(b.g.position.y>0){b.vy-=15*dt;b.g.position.y+=b.vy*dt;if(b.g.position.y<=0){b.g.position.y=0;sfx.metal(pan(b));sfx.thud(pan(b),.6)}}}
  fireT-=dt;if(fireT<0){fireT=.05;const p=V(-4.6+rr(-.8,.8),1.2,-31+rr(-.5,.5));part(p,V(rr(-.2,.2),rr(1.4,2.6),rr(-.2,.2)),rr(.4,.9),.8,.2,[4,1.3,.25],.7,1,-1,1);if(R()<.45)part(p.setY(2.3),V(rr(-.1,.5),rr(1.5,2.4),.2),rr(2.5,4.5),.7,3.4,[.06,.04,.035],.5,0,-.3,.4);if(R()<.5)part(V(me.x+rr(-9,9),rr(.3,5),me.z+rr(-20,-1)),V(rr(-.4,.4),rr(-.1,.3),rr(.1,.6)),rr(2,4),.022,.012,[4,1.5,.4],.9,2,0,0)}
  updParts(dt);updSmall(dt);dBlood.upd(dt);
  if(ringT<1){ringT+=dt*3.2;const r=ring.userData.r*1.7*(1-(1-Math.min(1,ringT))**3);ring.scale.set(r,1,r);ring.material.opacity=Math.max(0,.16*(1-ringT))}}

const vm=V();
function view(dt){ // real-time part: aim, recoil and gun animation do not slow down with the world
  const act=G.state==='play',w=W[cur],g=gm[cur];cool-=dt*lerp(1,.75,G.slow?1:0);nadeCd=Math.max(0,nadeCd-dt);onT=act&&onTarget();const hold=firing||(autoF&&onT&&cur!=='launcher');if(act&&hold&&cool<=0&&rel<=0)shoot();$('x').className=onT?'on':'';$('tNade').style.setProperty('--cd',nadeCd/(5*PK.nade));$('tAim').className=adsOn?'on':'';$('tSlow').className=G.slow?'on':'';if(queued>0){queued-=dt;if(cool<=0&&act){queued=0;shoot()}}
  if(act&&free&&!locked&&!isTouch){const e=.12;if(mx<e)me.yaw+=(e-mx)/e*2.4*dt;if(mx>1-e)me.yaw-=(mx-1+e)/e*2.4*dt}
  if(act&&(hold||autoF)){let b=1,t;const f=fwd();for(const z of zs)if(z.alive){const c=jv(z,N,V()).sub(cam.position),l=c.length();if(l>32)continue;const a=c.divideScalar(l).angleTo(f)/(.085+Math.min(.3,.42/l));if(a<b){b=a;t=c}}if(t){const ty=Math.atan2(-t.x,-t.z);me.yaw+=Math.atan2(Math.sin(ty-me.yaw),Math.cos(ty-me.yaw))*Math.min(1,dt*7);me.pitch+=(Math.asin(t.y)-me.pitch)*Math.min(1,dt*7)}}
  let ix=(K.KeyD||K.ArrowRight?1:0)-(K.KeyA||K.ArrowLeft?1:0)+stick.x,iz=(K.KeyS||K.ArrowDown?1:0)-(K.KeyW||K.ArrowUp?1:0)+stick.y;const il=Math.hypot(ix,iz);if(il>1){ix/=il;iz/=il}if(!act)ix=iz=0;const sp=(K.ShiftLeft&&!adsOn?7:4.6)*lerp(1,.6,ads)*PK.spd,c=Math.cos(me.yaw),s=Math.sin(me.yaw),k=Math.min(1,dt*11),ws=lerp(1,Math.max(.5,G.ts),1);me.vx=lerp(me.vx,(ix*c+iz*s)*sp,k);me.vz=lerp(me.vz,(-ix*s+iz*c)*sp,k);me.x=cl(me.x+me.vx*dt*ws,-10.6,10.6);me.z=cl(me.z+me.vz*dt*ws,-48,9);for(const o of world.circles){const x=me.x-o.x,z=me.z-o.z,l=Math.hypot(x,z),m=o.r+.35;if(l<m){me.x=o.x+x/l*m;me.z=o.z+z/l*m}}
  const mv=Math.hypot(me.vx,me.vz);me.bob+=dt*mv*1.75;me.hurtT+=dt;if(act&&me.hurtT>5)me.hp=Math.min(PK.max,me.hp+dt*12);
  ads=lerp(ads,adsOn&&rel<=0&&act?1:0,Math.min(1,dt*13));trauma=Math.max(0,trauma-dt*2.1);const t2=trauma*trauma*calm,tt=performance.now()*.001,ns=(a,b)=>Math.sin(tt*a)*Math.cos(tt*b+a);
  const y=me.h+gY(me.x)+Math.sin(me.bob*2)*.028*Math.min(1,mv/4),menu=G.state==='menu';cam.position.set(me.x,y,me.z);cam.rotation.set(me.pitch+kP.step(dt)*calm+ns(47,31)*t2*.045,me.yaw+kY.step(dt)*calm+ns(41,37)*t2*.04,ns(37,29)*t2*.05-me.vx*c*.0028+kY.x*.4);
  if(menu){cam.position.set(1.8+Math.sin(tt*.13)*.8,1.35,-2.6);cam.rotation.set(.06,.16+Math.sin(tt*.1)*.05,0)}
  const kf=kickT>0?Math.sin(cl(kickT/.55,0,1)*Math.PI):0;kickT-=dt;cam.fov=(innerWidth<innerHeight?82:68)-ads*(cur==='rifle'?24:17)+fovS.step(dt)*.45+(G.slow?-5:0)+kf*4;cam.updateProjectionMatrix();cam.updateMatrixWorld();dome.position.copy(cam.position);gcam.rotation.copy(cam.rotation);
  // gun
  gZ.step(dt);gR.step(dt);gT.step(dt);swX.step(dt);swY.step(dt);swT-=dt;let rp=0;if(rel>0){rel-=dt*PK.rel;const u=1-rel/w.rel;rp=Math.sin(cl(u,0,1)*Math.PI);rp=Math.min(1,rp*1.7);if(rel<=0){w.am=capOf(w);hudGun()}}
  g.g.visible=!menu;const e=swT>0?swT/.32:0,b=Math.min(1,mv/4.6)*(1-ads*.8),P=g.pos,A=g.ads,nar=innerWidth<innerHeight?.55:1;
  g.g.position.set(lerp(P[0]*nar,A[0],ads)+Math.cos(me.bob)*.011*b+cl(swX.x,-.06,.06)*-.5,lerp(P[1],A[1],ads)-Math.abs(Math.sin(me.bob))*.012*b+cl(swY.x,-.05,.05)*.4-e*.22-rp*.075+Math.sin(tt*1.6)*.0018-kf*.05,lerp(P[2],A[2],ads)+cl(gZ.x*1.25,-.02,.15));
  g.g.rotation.set(cl(gR.x*.95,-.1,.75)*lerp(1,.45,ads)-e*.8+rp*.42+swY.x*.6+kf*.35,lerp(.045,0,ads)+swX.x*.9+rp*.25+gT.x*.03,gT.x*.11+rp*.55*(cur==='launcher'?-.6:1)-me.vx*c*.006+swX.x*.6+kf*.3);
  if(g.mv){pumpT+=dt;const u=pumpT-.24;g.mv.position.z=u>0&&u<.3?Math.sin(u/.3*Math.PI)*.12:0;if(u>0&&u<.3)g.g.rotation.x+=Math.sin(u/.3*Math.PI)*.07}
  if(g.cyl){const t=(g.spin||0)*1.0472;g.cs=lerp(g.cs||0,t,Math.min(1,dt*22));g.cyl.rotation.z=g.cs+rp*3;g.cyl.position.x=cur==='magnum'?-rp*.045:0}
  if(g.mag){g.mag.position.y=-rp*.22*(rel>w.rel*.2?1:0)}
  flL-=dt;if(flL<=0)fl.visible=false;else fl.position.copy(muzzleLocal(cur));const dk=Math.exp(-dt*26);flashL.intensity*=dk;gflash.intensity*=dk;boomL.intensity*=Math.exp(-dt*8);fireL.intensity=26+ns(13,19)*10;
  // time control
  if(G.slow){G.meter-=dt*.2;if(G.meter<=0){G.meter=0;G.slow=false;sfx.slow(false)}}else if(act)G.meter=Math.min(1,G.meter+dt*.045);G.hs-=dt;G.slowT-=dt;let tg=G.slow?.25:1;if(G.slowT>0)tg=Math.min(tg,.35);G.ts=lerp(G.ts,tg,Math.min(1,dt*9));setRate(lerp(.6,1,cl(G.ts,0,1)));
  const pu=post.uniforms;pu.ca.value=Math.max(G.slow?.035:0,pu.ca.value*Math.exp(-dt*9));pu.t.value=tt%10;pu.slow.value=lerp(pu.slow.value,G.slow?1:0,Math.min(1,dt*7));
  // hud
  if(G.comboT>0){G.comboT-=dt*G.ts;if(G.comboT<=0)G.combo=0}hmT-=dt;$('hm').style.opacity=hmT>0?Math.min(1,hmT*9):0;$('hm').style.transform=`scale(${1+Math.max(0,hmT)*1.6})`;kP2*=Math.exp(-dt*9);$('kn').style.transform=`scale(${1+kP2*.28})`;cbT-=dt;$('combo').style.opacity=cl(cbT*2.5,0,1);$('ct').style.transform=`scale(${1+Math.max(0,cbT-.9)*2.2})`;$('sm').firstElementChild.style.transform=`scaleX(${G.meter})`;$('hp').firstElementChild.style.transform=`scaleX(${me.hp/PK.max})`;$('hurt').style.opacity=G.calm?0:cl(Math.max(1-me.hurtT*1.6,(45-me.hp)/70),0,.9);$('x').style.setProperty('--g',(cur==='shotgun'?16:7)*lerp(1,.6,ads)+Math.min(26,Math.abs(kP.x)*330+mv*1.2)+'px');$('x').style.opacity=rel>0||(ads>.6&&cur!=='shotgun')?.25:1}

// ---------- loop, with automatic quality
let last=0,fT=0,fN=0,q=0,plain=false,wantQ=-1;
const PR0=Math.min(devicePixelRatio||1,1.5);
function setQ(n){q=n;pr=PR0*[1,.85,.72,.72,.6,.6,.5][n];bloom.enabled=n<3;const sh=n<3?1024:512;if(sun.shadow.mapSize.x!==sh){sun.shadow.mapSize.setScalar(sh);sun.shadow.map?.dispose();sun.shadow.map=null}plain=n>=5;resize()}
function render(){drawZ();pmat.uniforms.h.value=innerHeight*pr;dome.material.uniforms.t.value=G.time;
  if(plain){gl.setRenderTarget(null);gl.autoClear=true;gl.render(scene,cam);gl.autoClear=false;gl.clearDepth();gl.render(gs,gcam);gl.autoClear=true}else comp.render()}
function frame(now){requestAnimationFrame(frame);const raw=(now-last)/1000;last=now;const dt=Math.min(.05,raw);pad(dt);if(wantQ>=0){setQ(wantQ);store.set('q',q);console.info('quality step '+q);wantQ=-1;render()}if(G.state==='pause'||G.state==='perk'){fT=fN=0;return}view(dt);sim(dt*(G.hs>0?.06:G.ts)*(G.over?.3:1));render();
  if(raw<.2&&gfx===0){fT+=raw;if(++fN>=50){const a=fT/fN;fT=fN=0;if(a>.0235&&q<6)wantQ=q+1}}}
setQ(gfx===1?5:gfx===2?0:Math.min(6,store.get('q',0)));crowd();
window.__g={G,me,W,PK,sim,view,render,shoot,equip,begin,kickM,explode,throwNade,perks,setQ,V,kP,gm,stick,barrels,get zs(){return zs},set ads(v){adsOn=v},reload,slowmo,gl};
Promise.race([document.fonts?.ready,new Promise(r=>setTimeout(r,1500))]).then(()=>{gl.compile(scene,cam);gl.compile(gs,gcam);for(const b of ['bUnwind','bSurvive'])$(b).disabled=false;
if(!window.__test)requestAnimationFrame(t=>{last=t;frame(t)})});
