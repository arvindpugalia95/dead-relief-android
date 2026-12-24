// Geometry, textures, street, guns. Everything is generated in code.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
const R=Math.random,rr=(a,b)=>a+R()*(b-a);
export const FOG=new T.Color(.72,.235,.085);
export function canvas(w,h,f){const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);return c}
export function tex(c,srgb=true,rep){const t=new T.CanvasTexture(c);if(srgb)t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;if(rep)t.repeat.set(...rep);t.anisotropy=8;return t}
function speck(g,w,h,n,a,lo=0,hi=255){for(let i=0;i<n;i++){const v=rr(lo,hi)|0;g.fillStyle=`rgba(${v},${v},${v},${a})`;const s=rr(1,3.5);g.fillRect(R()*w,R()*h,s,s)}}
function blot(g,w,h,n,col,r0,r1){for(let i=0;i<n;i++){const x=R()*w,y=R()*h,r=rr(r0,r1);for(const ox of [-w,0,w])for(const oy of [-h,0,h]){if(x+ox+r<0||x+ox-r>w||y+oy+r<0||y+oy-r>h)continue;const q=g.createRadialGradient(x+ox,y+oy,0,x+ox,y+oy,r);q.addColorStop(0,col);q.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=q;g.fillRect(x+ox-r,y+oy-r,2*r,2*r)}}}
const grime=tex(canvas(256,256,(g,w,h)=>{g.fillStyle='#e4e0da';g.fillRect(0,0,w,h);blot(g,w,h,60,'rgba(70,50,40,.3)',8,45);speck(g,w,h,2600,.16,30,220);g.strokeStyle='rgba(40,25,20,.25)';for(let i=0;i<40;i++){g.beginPath();let x=R()*w,y=R()*h;g.moveTo(x,y);for(let k=0;k<4;k++)g.lineTo(x+=rr(-16,16),y+=rr(-16,16));g.stroke()}}));

// ---- paint helpers: vertex colours multiply each zombie's own skin/cloth colour
function paint(g,fn){const p=g.attributes.position,c=new Float32Array(p.count*3);for(let i=0;i<p.count;i++){const v=fn(p.getX(i),p.getY(i),p.getZ(i));c.set(v,i*3)}g.setAttribute('color',new T.BufferAttribute(c,3));return g}
const flat=(g,r,gg=r,b=r)=>paint(g,()=>[r,gg,b]);
const hash=(x,y,z)=>{const s=Math.sin(x*127.1+y*311.7+z*74.7)*43758.5453;return s-Math.floor(s)};
function n3(x,y,z){const X=Math.floor(x),Y=Math.floor(y),Z=Math.floor(z),f=t=>t*t*(3-2*t),u=f(x-X),v=f(y-Y),w=f(z-Z),L=(a,b,t)=>a+(b-a)*t;
  return L(L(L(hash(X,Y,Z),hash(X+1,Y,Z),u),L(hash(X,Y+1,Z),hash(X+1,Y+1,Z),u),v),L(L(hash(X,Y,Z+1),hash(X+1,Y,Z+1),u),L(hash(X,Y+1,Z+1),hash(X+1,Y+1,Z+1),u),v),w)}
function merge(a){return mergeGeometries(a.map(g=>{const q=g.index?g.toNonIndexed():g;for(const k of Object.keys(q.attributes))if(!['position','normal','uv','color'].includes(k))q.deleteAttribute(k);return q}))}
// a limb: rings [y, radiusX, radiusZ, offsetZ]
function limb(rings,seg=12,bump=.006){const pos=[],uv=[],idx=[];rings.forEach(([y,a,b=a,oz=0],i)=>{for(let s=0;s<=seg;s++){const t=s/seg*Math.PI*2,k=1+(n3(Math.cos(t)*3+7,y*22,Math.sin(t)*3)-.5)*bump*30;pos.push(Math.sin(t)*a*k,y,Math.cos(t)*b*k+oz);uv.push(s/seg*1.5,y*2)}});
  for(let i=0;i<rings.length-1;i++)for(let s=0;s<seg;s++){const a=i*(seg+1)+s,b=a+seg+1;idx.push(a,a+1,b,b,a+1,b+1)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();
  const n=g.attributes.normal;for(let i=0;i<rings.length;i++){const a=i*(seg+1),b=a+seg;for(const k of ['X','Y','Z']){const m=n['get'+k](a)+n['get'+k](b);n['set'+k](a,m/2);n['set'+k](b,m/2)}}return g}
const sph=(r,x,y,z,sx=1,sy=1,sz=1,d=10)=>{const g=new T.SphereGeometry(r,d,d*.8|0);g.scale(sx,sy,sz);g.translate(x,y,z);return g};
const box=(w,h,d,x,y,z,rx=0,ry=0,rz=0)=>{const g=new T.BoxGeometry(w,h,d);g.rotateX(rx);g.rotateY(ry);g.rotateZ(rz);g.translate(x,y,z);return g};
const gore=[.42,.03,.02],goreD=[.2,.01,.01];

export function zombieParts(){
  // head: +y up from the neck, +z is the face
  const sk=new T.SphereGeometry(.115,26,20);{const p=sk.attributes.position;for(let i=0;i<p.count;i++){let x=p.getX(i),y=p.getY(i),z=p.getZ(i);
    const f=Math.max(0,z/.115);y*=1.2;z*=1.1;if(y<0){x*=1+y*2.6;z*=1+y*.6}
    for(const s of [-1,1]){const dx=(x-s*.043)/.034,dy=(y-.008)/.026,e=Math.exp(-(dx*dx+dy*dy));if(z>0)z-=e*.034}
    const br=Math.exp(-(((y-.046)/.016)**2))*Math.exp(-((x/.075)**4));if(z>0)z+=br*.012*f;
    const ck=Math.exp(-(((y+.045)/.022)**2))*Math.exp(-(((Math.abs(x)-.052)/.022)**2));if(z>0)z-=ck*.018;
    const nn=(n3(x*40+9,y*40,z*40)-.5)*.008;p.setXYZ(i,x*(1+nn*3),y+.15,z*(1+nn*3)+.012)}sk.computeVertexNormals()}
  paint(sk,(x,y,z)=>{const m=n3(x*24+3,y*24,z*24);let c=[1,1,1].map(v=>v*(.72+m*.5));for(const s of [-1,1]){const d=Math.hypot(x-s*.043,y-.158);if(z>.03&&d<.04)c=c.map((v,i)=>v*[.4,.26,.24][i])}
    if(z>.04&&y<.105&&Math.abs(x)<.055)return gore;if(m>.66&&x>0)return [.55,.16,.12];return c});
  const teeth=[];for(let i=-3;i<=3;i++){teeth.push(flat(box(.0095,.017+R()*.006,.008,i*.0115,.092,.108-Math.abs(i)*.0045),.95,.85,.55));if(i%2)teeth.push(flat(box(.0095,.014,.008,i*.0115,.052,.1-Math.abs(i)*.0045),.85,.75,.45))}
  const jaw=new T.SphereGeometry(.07,14,8,0,Math.PI*2,Math.PI/2,Math.PI/2);jaw.scale(.92,.62,1.1);jaw.rotateX(.28);jaw.translate(0,.058,.036);paint(jaw,(x,y,z)=>{const m=n3(x*30,y*30,z*30);return m>.55&&z>.03?gore:[.8,.8,.8]});
  const mouth=flat(sph(.045,0,.07,.056,1,.6,1),...goreD);
  const nose=flat(sph(.018,0,.135,.122,.8,1.2,.9,8),.62,.5,.48);
  const ears=[-1,1].map(s=>flat(sph(.03,s*.108,.15,-.002,.35,1,.7,8),.8,.75,.75));
  const head=merge([sk,jaw,mouth,nose,...ears,...teeth]);
  // hair
  const hg=[];const cap=new T.SphereGeometry(.123,20,10,0,Math.PI*2,0,Math.PI*.5);{const p=cap.attributes.position;for(let i=0;i<p.count;i++){let x=p.getX(i),y=p.getY(i),z=p.getZ(i);const n=n3(x*50,y*50,z*50);const k=.9+n*.26;y=y*1.2*k+.158;if(z>.05)y+=.012;z=z*1.1*k+.002;p.setXYZ(i,x*k,y,z)}cap.computeVertexNormals()}hg.push(flat(cap,1));
  for(let i=0;i<26;i++){const a=rr(1.9,7.5),l=rr(.05,.13),g=new T.ConeGeometry(.014,l,4);g.rotateX(Math.PI+rr(-.2,.2));g.translate(0,-l*.4,0);g.rotateY(a);g.translate(Math.sin(a)*.115,.17+rr(-.02,.03),Math.cos(a)*.118);hg.push(flat(g,rr(.6,1.2)))}
  const hair=merge(hg);
  const eyes=merge([-1,1].map(s=>sph(.0135,s*.041,.157,.096,1,1,.7,8)));
  // torso: pelvis (0) to neck (.52)
  const tor=limb([[-.04,.13,.1],[.02,.158,.112],[.1,.15,.108],[.2,.152,.112,.004],[.3,.178,.125,.01],[.38,.198,.128,.006],[.44,.186,.108,-.004],[.475,.12,.082,-.004],[.5,.066,.062,.004]],20,.005);
  paint(tor,(x,y,z)=>{const m=n3(x*11+5,y*11,z*11),e=n3(x*42,y*42,z*42);if(y>.47)return[.5,.45,.42];if(m>.63)return m>.68?goreD:gore;if(z>0&&Math.abs(x)<.012)return[.4,.4,.4];return[.75+e*.4,.75+e*.4,.75+e*.4]});
  const neck=limb([[.46,.055],[.52,.05],[.56,.052]],10);flat(neck,.5,.3,.26);const stump=flat(sph(.05,0,.555,0,1,.35,1),...gore);
  const ribs=[];for(let i=0;i<4;i++){const t=new T.TorusGeometry(.066-i*.003,.0075,5,10,2.1);t.rotateZ(-.4);t.translate(.075,.2+i*.032,.075);t.scale(1,1,1);ribs.push(flat(t,.95,.8,.6))}
  const collar=[-1,1].map(s=>flat(box(.075,.02,.045,s*.045,.468,.07,.5,0,s*.55),.62));
  const flap=[];for(let i=0;i<9;i++){const a=i/9*6.28;flap.push(flat(box(.075,rr(.05,.12),.008,Math.sin(a)*.158,-.055,Math.cos(a)*.115,rr(-.15,.15),a),rr(.55,.85)))}
  const torso=merge([tor,neck,stump,...ribs,...collar,...flap]);
  const hip=limb([[-.13,.075,.075],[-.1,.14,.105],[-.02,.156,.114],[.04,.148,.108],[.06,.1,.08]],16);paint(hip,(x,y)=>y>.02?[.25,.2,.18]:[.9,.9,.9]);
  const ua=limb([[-.05,.03,.034],[-.025,.062,.062],[.03,.064,.064],[.12,.056,.056],[.2,.05,.05],[.25,.054,.054],[.26,.036,.036]],12);
  paint(ua,(x,y,z)=>{const m=n3(x*20,y*16+3,z*20);return m>.66?gore:[.7+m*.4,.7+m*.4,.7+m*.4]});
  const upper=merge([ua,flat(sph(.04,0,.28,0),.6,.18,.14)]);
  const fa=limb([[-.02,.036],[.03,.044,.042],[.09,.043,.04],[.18,.032,.03],[.25,.027,.024],[.275,.03,.02]],12);paint(fa,(x,y,z)=>{const m=n3(x*26,y*20+8,z*26);return m>.68?gore:[.72+m*.4,.7+m*.4,.7+m*.4]});
  const hand=[flat(sph(.04,0,.31,0,.95,1.15,.5),.85,.8,.78)];for(let i=0;i<4;i++){const x=(i-1.5)*.019;hand.push(flat(box(.013,.05,.014,x,.365,-.006,-.35),.8,.72,.7),flat(box(.011,.045,.012,x,.402,-.032,-1),.5,.3,.25))}hand.push(flat(box(.014,.055,.014,.045,.315,-.012,-.4,0,-.7),.8,.7,.68));
  const fore=merge([fa,...hand]);
  const th=limb([[-.05,.05,.05],[0,.09,.09],[.1,.088,.088],[.25,.07,.072],[.38,.06,.064],[.43,.056,.06],[.45,.03,.03]],14);paint(th,(x,y,z)=>{const m=n3(x*14,y*10+2,z*14);return m>.7?gore:[.72+m*.4,.72+m*.4,.72+m*.4]});
  const thigh=merge([th]);
  const sh=limb([[-.02,.052,.056],[.06,.062,.066,-.008],[.16,.062,.068,-.012],[.3,.055,.056],[.4,.06,.062],[.405,.036,.038]],12);paint(sh,(x,y,z)=>{const m=n3(x*16,y*12+6,z*16);const d=1-Math.max(0,y-.22)*2;return m>.72?gore:[(.72+m*.4)*d,(.7+m*.4)*d,(.68+m*.4)*d]});
  const shoe=new RoundedBoxGeometry(.086,.075,.24,3,.03);shoe.translate(0,.455,.045);const sole=box(.09,.02,.25,0,.492,.046);
  const shin=merge([sh,flat(shoe,.16,.13,.12),flat(sole,.07)]);
  const chunk=merge([(()=>{const g=new T.IcosahedronGeometry(.06,1),p=g.attributes.position;for(let i=0;i<p.count;i++){const k=.7+n3(p.getX(i)*30,p.getY(i)*30,p.getZ(i)*30)*.8;p.setXYZ(i,p.getX(i)*k,p.getY(i)*k,p.getZ(i)*k)}g.computeVertexNormals();return flat(g,.5,.04,.03)})()]);
  return {head,hair,eyes,torso,hip,upper,fore,thigh,shin,chunk};
}
export const zMat=()=>new T.MeshStandardMaterial({vertexColors:true,map:grime,roughness:.78,metalness:0,envMapIntensity:.75});

// ---- sky
export function sky(){return new T.Mesh(new T.SphereGeometry(400,32,20),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,uniforms:{f:{value:FOG},s:{value:new T.Vector3()},t:{value:0}},
  vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec3 d;uniform vec3 f,s;uniform float t;
  float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float n(vec2 p){vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);return mix(mix(h(i),h(i+vec2(1,0)),u.x),mix(h(i+vec2(0,1)),h(i+1.),u.x),u.y);}
  float fb(vec2 p){float a=0.,w=.5;for(int i=0;i<5;i++){a+=w*n(p);p=p*2.03+7.;w*=.5;}return a;}
  void main(){vec3 v=normalize(d);float y=max(v.y,0.);float m=max(dot(v,s),0.);
   vec3 c=mix(f,vec3(.36,.19,.14),smoothstep(.03,.3,y));c=mix(c,vec3(.035,.085,.11),smoothstep(.2,.8,y));
   vec2 q=v.xz/(y+.16);float cl=smoothstep(.45,.8,fb(q*vec2(.7,1.5)+vec2(t*.01,0.)));
   vec3 cc=mix(vec3(.13,.05,.045),vec3(1.5,.5,.16),pow(m,5.));c=mix(c,cc,cl*smoothstep(.04,.22,y)*.85);
   c+=vec3(1.3,.5,.14)*pow(m,14.)*.65+vec3(1.6,.8,.3)*pow(m,120.)*1.2;c+=vec3(14.,8.,3.5)*smoothstep(.9988,.9993,m)*(1.-cl*.5);
   gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}`}))}

// ---- street
export function street(scene,lowQ){
  const boxes=[],circles=[];const add=(g,m,x=0,y=0,z=0,ry=0)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);o.rotation.y=ry;o.castShadow=o.receiveShadow=true;scene.add(o);return o};
  const asC=canvas(1024,1024,(g,w,h)=>{g.fillStyle='#5b5552';g.fillRect(0,0,w,h);blot(g,w,h,60,'rgba(20,16,15,.32)',30,190);blot(g,w,h,30,'rgba(150,130,115,.16)',30,150);speck(g,w,h,42000,.3,20,190);
    g.lineCap='round';for(let i=0;i<13;i++){let x=R()*w,y=R()*h,a=R()*6;g.strokeStyle='rgba(12,9,8,.85)';for(let k=0;k<26;k++){g.lineWidth=rr(1,4);g.beginPath();g.moveTo(x,y);a+=rr(-.7,.7);x+=Math.cos(a)*20;y+=Math.sin(a)*20;g.lineTo(x,y);g.stroke()}}});
  const as=tex(asC,true,[5,16]),ab=tex(asC,false,[5,16]);
  const road=add(new T.PlaneGeometry(40,130).rotateX(-Math.PI/2),new T.MeshStandardMaterial({map:as,bumpMap:ab,bumpScale:2.4,roughness:.72,color:'#d9cdc6'}),0,0,-45);road.castShadow=false;
  // paint and puddles
  const pm=new T.MeshStandardMaterial({color:'#d8c9a8',roughness:.7,transparent:true,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,alphaMap:tex(canvas(128,256,(g,w,h)=>{g.fillStyle='#ccc';g.fillRect(0,0,w,h);blot(g,w,h,40,'rgba(0,0,0,.9)',4,26);speck(g,w,h,1800,.8,0,60)}),false)});
  for(let z=8;z>-100;z-=5)add(new T.PlaneGeometry(.16,2.6).rotateX(-Math.PI/2),pm,0,.004,z).castShadow=false;
  for(let x=-6;x<=6;x+=1.1)add(new T.PlaneGeometry(.55,3.2).rotateX(-Math.PI/2),pm,x,.004,-14.5).castShadow=false;
  const pud=new T.MeshStandardMaterial({color:'#1a1210',roughness:.04,metalness:.25,transparent:true,opacity:.92,envMapIntensity:1.5,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,alphaMap:tex(canvas(256,256,(g,w,h)=>{g.fillStyle='#000';g.fillRect(0,0,w,h);for(let i=0;i<26;i++){const a=R()*6.3,r=R()*62;const x=128+Math.cos(a)*r,y=128+Math.sin(a)*r*.8,q=g.createRadialGradient(x,y,0,x,y,rr(20,50));q.addColorStop(0,'#fff');q.addColorStop(.7,'rgba(255,255,255,.8)');q.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=q;g.fillRect(0,0,w,h)}}),false)});
  for(const [x,z,s] of [[-3,-8,4.5],[4,-13,3.5],[1.6,-22,6],[-5,-28,5],[5,-37,6],[-1,-46,7],[2.4,-3.6,2.4]])add(new T.PlaneGeometry(s,s*1.3).rotateX(-Math.PI/2).rotateY(R()*6),pud,x,.007,z).castShadow=false;
  // kerbs and pavements
  const pav=new T.MeshStandardMaterial({color:'#a5948a',roughness:.85,map:tex(canvas(512,512,(g,w,h)=>{g.fillStyle='#8d837c';g.fillRect(0,0,w,h);blot(g,w,h,30,'rgba(30,20,16,.4)',20,90);speck(g,w,h,9000,.25);g.strokeStyle='rgba(20,14,12,.8)';g.lineWidth=4;for(let i=0;i<=4;i++){g.beginPath();g.moveTo(0,i*128);g.lineTo(w,i*128);g.moveTo(i*128,0);g.lineTo(i*128,h);g.stroke()}}),true,[1,24])});
  for(const s of [-1,1])add(new T.BoxGeometry(3.6,.16,130),pav,s*9.7,.06,-45);
  // facades
  const facade=(wall,trim)=>{let em;const c=canvas(512,512,(g,w,h)=>{em=canvas(512,512,e=>{e.fillStyle='#000';e.fillRect(0,0,512,512);
      g.fillStyle=wall;g.fillRect(0,0,w,h);for(let y=0;y<h;y+=10)for(let x=(y/10%2)*11;x<w;x+=22){g.fillStyle=`rgba(${R()<.5?'0,0,0':'255,210,170'},${R()*.13})`;g.fillRect(x,y,21,9)}
      blot(g,w,h,24,'rgba(20,10,8,.42)',30,120);
      for(let r=0;r<2;r++)for(let k=0;k<3;k++){const x=30+k*160,y=44+r*256,W=104,H=158;g.fillStyle=trim;g.fillRect(x-10,y-14,W+20,H+28);g.fillStyle='rgba(0,0,0,.35)';g.fillRect(x-10,y+H+8,W+20,6);g.fillStyle='#17100f';g.fillRect(x,y,W,H);
        const q=R();if(q<.16){for(const cc of [g,e]){const u=cc.createLinearGradient(0,y,0,y+H);u.addColorStop(0,'#ffb35e');u.addColorStop(1,'#a8481a');cc.fillStyle=u;cc.fillRect(x+4,y+4,W-8,H-8)}}else if(q<.5){g.fillStyle='#6d4a30';for(let b=0;b<4;b++){g.save();g.translate(x+W/2,y+20+b*40);g.rotate(rr(-.14,.14));g.fillRect(-W/2-6,-12,W+12,22);g.restore()}}else{const u=g.createLinearGradient(x,y,x+W,y+H);u.addColorStop(0,'#31373a');u.addColorStop(1,'#120d0d');g.fillStyle=u;g.fillRect(x+4,y+4,W-8,H-8);if(q>.7){g.fillStyle='#060404';g.beginPath();g.moveTo(x+20,y+30);for(let a=0;a<9;a++)g.lineTo(x+W/2+Math.cos(a/9*6.3)*rr(14,42),y+H/2+Math.sin(a/9*6.3)*rr(20,60));g.fill()}}
        g.fillStyle=trim;g.fillRect(x+W/2-3,y,6,H);g.fillRect(x,y+H/2-3,W,6);e.fillStyle='#000';e.fillRect(x+W/2-3,y,6,H);e.fillRect(x,y+H/2-3,W,6);
        g.fillStyle='rgba(15,6,4,.35)';for(let d=0;d<5;d++)g.fillRect(x+R()*W,y+H+12,rr(2,6),rr(20,70))}})});return{c,em}};
  const F=[['#84402c','#c7ab8c'],['#a98a6d','#5e4335'],['#5f5650','#b9a58f'],['#94603a','#3f2c26']].map(a=>facade(...a));
  const shop=(col,word)=>tex(canvas(1024,384,(g,w,h)=>{g.fillStyle='#2a1c18';g.fillRect(0,0,w,h);g.fillStyle=col;g.fillRect(0,0,w,92);blot(g,w,92,10,'rgba(20,8,4,.5)',20,90);g.fillStyle='#f3dfc0';g.font='900 74px "Big Shoulders Display",Impact,sans-serif';g.textAlign='center';g.fillText(word,w/2,74);
    for(let i=0;i<4;i++){const x=30+i*250;if(i==2){g.fillStyle='#4d2f20';g.fillRect(x,120,200,264);g.fillStyle='#120b0a';g.fillRect(x+24,142,152,130)}else if(R()<.55){for(let y=112;y<h;y+=15){g.fillStyle=y/15%2|0?'#7b706a':'#5d534e';g.fillRect(x,y,214,14)}g.fillStyle=['#c8402a','#e8dcc4'][R()*2|0];g.font='900 64px Impact,sans-serif';g.save();g.translate(x+107,270);g.rotate(-.12);g.fillText(['RUN','DEAD','NO GO'][R()*3|0],0,0);g.restore()}else{const u=g.createLinearGradient(x,110,x+214,h);u.addColorStop(0,'#3c4245');u.addColorStop(1,'#0e0a0a');g.fillStyle=u;g.fillRect(x,112,214,h);g.fillStyle='#050303';g.beginPath();for(let a=0;a<11;a++)g.lineTo(x+107+Math.cos(a/11*6.3)*rr(30,90),240+Math.sin(a/11*6.3)*rr(30,100));g.fill()}}
    blot(g,w,h,14,'rgba(10,4,2,.5)',30,120)}));
  const W=[['#a3301f','CORNER DINER'],['#23595c','HARDWARE'],['#b5762a','PAWN & LOAN'],['#4c5a3a','PHARMACY'],['#7c2c33','CINEMA'],['#38424d','LAUNDRY'],['#8a4a22','BAKERY'],['#2f4a55','RADIO REPAIR']];
  let wi=0;const roof=new T.MeshStandardMaterial({color:'#3b2a25',roughness:.95});
  for(const s of [-1,1]){let z=14,k=s>0?1:0;while(z>-105){const gap=(z<-17&&z>-24)||(z<-36&&z>-43);if(gap){z-=4.5}const L=rr(9,13),H=[8,11,14.5,18][(k*7+(s>0?1:0))%4],D=10,f=F[k%4],m=tex(f.c,true),e=tex(f.em,true);const u=Math.max(1,Math.round(L/6)),v=Math.max(1,Math.round((H-3.6)/7));m.repeat.set(u,v);e.repeat.set(u,v);
      const mat=new T.MeshStandardMaterial({map:m,emissiveMap:e,emissive:'#fff',emissiveIntensity:1.4,roughness:.9});
      add(new T.BoxGeometry(D,H-3.6,L),[mat,mat,roof,roof,mat,mat],s*(11.5+D/2),3.6+(H-3.6)/2,z-L/2);
      const [c,w]=W[wi++%W.length],sm=new T.MeshStandardMaterial({map:shop(c,w),roughness:.6});add(new T.BoxGeometry(D,3.6,L),[sm,sm,roof,roof,roof,roof],s*(11.55+D/2),1.8,z-L/2);
      add(new T.BoxGeometry(.6,.4,L+.2),roof,s*11.4,H,z-L/2);add(new T.BoxGeometry(.4,.2,L),roof,s*11.4,3.66,z-L/2);
      if(k%2){const aw=new T.Mesh(new T.BoxGeometry(1.7,.07,L*.7),new T.MeshStandardMaterial({color:c,roughness:.9}));aw.position.set(s*10.7,3,z-L/2);aw.rotation.z=s*.32;aw.castShadow=true;scene.add(aw)}
      if(H>12){const tk=add(new T.CylinderGeometry(1.4,1.4,2.4,14),roof,s*15,H+2.6,z-L/2);add(new T.ConeGeometry(1.6,1,14),roof,s*15,H+4.3,z-L/2)}
      z-=L;k++}}
  // far silhouettes
  const far=new T.MeshBasicMaterial({color:new T.Color(.42,.125,.05),fog:false});for(let i=0;i<26;i++){const h=rr(12,46);const o=new T.Mesh(new T.BoxGeometry(rr(6,14),h,6),far);o.position.set(-130+i*10.4+rr(-3,3),h/2-2,rr(-170,-135));if(Math.abs(o.position.x+18)<16){o.scale.y=.4;o.position.y=h*.2-2}scene.add(o)}
  // lamp posts and cables
  const iron=new T.MeshStandardMaterial({color:'#2b2321',roughness:.6,metalness:.6});const tips=[];
  for(const s of [-1,1])for(let z=2;z>-90;z-=17){const g=new T.CylinderGeometry(.06,.1,6.4,8);const p=add(g,iron,s*8.2,3.2,z+s*3);p.rotation.z=rr(-.04,.04);add(new T.BoxGeometry(1.7,.07,.07),iron,s*7.4,6.35,z+s*3);add(new T.BoxGeometry(.5,.1,.2),iron,s*6.7,6.3,z+s*3);tips.push([s*8.2,6.4,z+s*3])}
  for(let i=0;i<tips.length/2;i++){const a=new T.Vector3(...tips[i]),b=new T.Vector3(...tips[i+tips.length/2]),m=a.clone().lerp(b,.5);m.y-=1.3;scene.add(new T.Mesh(new T.TubeGeometry(new T.QuadraticBezierCurve3(a,m,b),14,.016,4),iron))}
  // cars
  const car=(x,z,ry,col,burnt)=>{const G=new T.Group(),body=new T.MeshPhysicalMaterial({color:col,roughness:burnt?.9:.38,metalness:burnt?.1:.5,clearcoat:burnt?0:.5,map:grime}),gl=new T.MeshStandardMaterial({color:'#0b0d0e',roughness:.1,metalness:.5});
    const S=new T.Shape();S.moveTo(-2.15,.35);S.lineTo(-2.2,.8);S.quadraticCurveTo(-2.1,.98,-1.5,1);S.lineTo(1.05,1.02);S.quadraticCurveTo(2,.95,2.18,.72);S.lineTo(2.2,.35);S.lineTo(1.75,.33);S.absarc(1.35,.35,.42,0,Math.PI,false);S.lineTo(-.95,.33);S.absarc(-1.37,.35,.42,0,Math.PI,false);S.closePath();
    const eg=new T.ExtrudeGeometry(S,{depth:1.6,bevelSize:.07,bevelThickness:.09,bevelSegments:3});eg.translate(0,0,-.8);G.add(new T.Mesh(eg,body));
    const C=new T.Shape();C.moveTo(-1.6,.98);C.quadraticCurveTo(-1.2,1.5,-.8,1.52);C.lineTo(.2,1.5);C.lineTo(.95,1);const cg=new T.ExtrudeGeometry(C,{depth:1.3,bevelSize:.05,bevelThickness:.12,bevelSegments:3});cg.translate(0,0,-.65);G.add(new T.Mesh(cg,gl));
    const rf=new T.Mesh(new RoundedBoxGeometry(1.25,.07,1.42,2,.03),body);rf.position.set(-.38,1.56,0);G.add(rf);for(const [px,r] of [[-1.28,.75],[.62,-.95],[-.35,0]])for(const s of [-1,1]){const p=new T.Mesh(new T.BoxGeometry(.07,.66,.05),body);p.position.set(px,1.27,s*.76);p.rotation.z=-r;G.add(p)}
    for(const wx of [1.35,-1.37])for(const s of [-1,1]){const w=new T.Mesh(new T.CylinderGeometry(.34,.34,.24,18).rotateX(Math.PI/2),new T.MeshStandardMaterial({color:'#15100f',roughness:.95}));w.position.set(wx,burnt?.27:.33,s*.78);G.add(w);const hb=new T.Mesh(new T.CylinderGeometry(.18,.18,.25,12).rotateX(Math.PI/2),iron);hb.position.copy(w.position);G.add(hb)}
    for(const s of [-1,1]){const l=new T.Mesh(new T.SphereGeometry(.12,10,8),new T.MeshStandardMaterial({color:'#e8d8b8',roughness:.2}));l.scale.x=.4;l.position.set(2.2,.72,s*.6);G.add(l);const r=l.clone();r.material=new T.MeshStandardMaterial({color:'#8c1408',roughness:.3});r.position.x=-2.22;G.add(r)}
    G.position.set(x,0,z);G.rotation.y=ry;G.traverse(o=>{o.castShadow=o.receiveShadow=true});scene.add(G);G.updateMatrixWorld(true);
    boxes.push({b:new T.Box3().setFromObject(G).expandByScalar(-.12),m:1});for(const o of [-1.35,0,1.35])circles.push({x:x+Math.cos(ry)*o,z:z-Math.sin(ry)*o,r:1.15})};
  car(-6.3,-9,1.35,'#8f2a1c');car(5.9,-17.5,1.9,'#2d6163');car(-4.6,-31,.5,'#1d1614',1);car(6.4,-41,1.4,'#c09a4d');car(-6.6,-52,1.7,'#6f6a66');
  // barricade behind the player: a bus across the road
  const bus=add(new RoundedBoxGeometry(17,3,2.7,3,.2),new T.MeshStandardMaterial({color:'#c08a26',roughness:.6,map:grime}),0,1.9,11.2);for(let i=0;i<8;i++)add(new T.BoxGeometry(1.5,1,.06),new T.MeshStandardMaterial({color:'#0d0c0c',roughness:.15,metalness:.4}),-7+i*2,2.4,9.84);
  // sandbags at the player's position
  const sb=new T.SphereGeometry(.32,10,8);sb.scale(1,.5,.6);const sm=new T.MeshStandardMaterial({color:'#a3835a',roughness:1,map:grime});const pts=[];for(const s of [-1,1])for(let r=0;r<3;r++)for(let i=0;i<5-r;i++)pts.push([s*(3.4+i*.58+r*.27),.15+r*.26,-1.6+rr(-.05,.05),rr(-.15,.15)]);
  const im=new T.InstancedMesh(sb,sm,pts.length),d=new T.Object3D();pts.forEach((p,i)=>{d.position.set(p[0],p[1],p[2]);d.rotation.set(0,p[3],0);d.updateMatrix();im.setMatrixAt(i,d.matrix)});im.castShadow=im.receiveShadow=true;scene.add(im);
  for(const s of [-1,1]){boxes.push({b:new T.Box3(new T.Vector3(s*4.6-1.5,0,-1.85),new T.Vector3(s*4.6+1.5,.82,-1.35)),m:0});for(const o of [-1,0,1])circles.push({x:s*4.6+o,z:-1.6,r:.42})}
  // litter
  const pa=new T.InstancedMesh(new T.PlaneGeometry(.21,.29).rotateX(-Math.PI/2),new T.MeshStandardMaterial({color:'#cdbb9c',side:T.DoubleSide,roughness:1}),130);for(let i=0;i<130;i++){d.position.set(rr(-11,11),.17*(0)+.012+(R()<.2?.1:0),rr(-60,8));if(Math.abs(d.position.x)>7.9)d.position.y=.155;d.rotation.set(rr(-.1,.1),R()*6,rr(-.1,.1));d.scale.setScalar(rr(.6,1.4));d.updateMatrix();pa.setMatrixAt(i,d.matrix)}pa.receiveShadow=true;scene.add(pa);
  return {boxes,circles};
}
export function barrel(){const g=new T.Group(),m=new T.MeshStandardMaterial({color:'#c2240f',roughness:.45,metalness:.35,map:grime}),k=new T.MeshStandardMaterial({color:'#f0c14a',roughness:.6});
  const b=new T.Mesh(new T.CylinderGeometry(.3,.3,.9,20),m);b.position.y=.45;g.add(b);for(const y of [.03,.31,.6,.88]){const t=new T.Mesh(new T.TorusGeometry(.303,.018,6,22).rotateX(Math.PI/2),m);t.position.y=y;g.add(t)}
  const s=new T.Mesh(new T.CylinderGeometry(.304,.304,.13,20,1,true),k);s.position.y=.455;g.add(s);g.traverse(o=>{o.castShadow=o.receiveShadow=true});return g}

// ---- guns: built pointing along -z, grip at the origin
export function guns(){
  const M=(c,r,m)=>new T.MeshStandardMaterial({color:c,roughness:r,metalness:m,envMapIntensity:1.7});
  const steel=M('#4b4f55',.32,.95),dark=M('#1b1c1f',.5,.6),nick=M('#a9a7a3',.36,1),wood=M('#7a3d1c',.45,.05),brass=M('#d9a244',.25,1),red=M('#b3200f',.5,.05),poly=M('#2c2f2b',.7,.1),olive=M('#4d5138',.65,.15),glove=M('#241f1c',.85,0),sleeve=M('#4a4f3a',.95,0),skin=M('#b97f5d',.7,0);
  const B=(g,w,h,d,x,y,z,m,rx=0,r=.006,rz=0)=>{const o=new T.Mesh(new RoundedBoxGeometry(w,h,d,2,Math.min(r,w/2.1,h/2.1,d/2.1)),m);o.position.set(x,y,z);o.rotation.set(rx,0,rz);g.add(o);return o};
  const C=(g,r1,r2,l,x,y,z,m,s=20,open)=>{const o=new T.Mesh(new T.CylinderGeometry(r1,r2,l,s,1,!!open).rotateX(-Math.PI/2),m);o.position.set(x,y,z);g.add(o);return o};
  const cap=(g,r,a,b,m)=>{const A=new T.Vector3(...a),D=new T.Vector3(...b).sub(A),l=D.length(),o=new T.Mesh(new T.CapsuleGeometry(r,l,4,10),m);o.position.copy(A).addScaledVector(D,.5);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),D.normalize());g.add(o);return o};
  const side=(g,pts,d,m,b=.005)=>{const s=new T.Shape();pts.forEach((p,i)=>i?s.lineTo(...p):s.moveTo(...p));const e=new T.ExtrudeGeometry(s,{depth:d-2*b,bevelSize:b,bevelThickness:b,bevelSegments:2});e.translate(0,0,-(d-2*b)/2);e.rotateY(Math.PI/2);const o=new T.Mesh(e,m);g.add(o);return o}; // pts are [forward, up]
  const hands=(g,L)=>{const r=new T.Group();g.add(r);B(r,.052,.085,.05,.008,-.035,.034,glove,-.28,.02);for(let i=0;i<3;i++){cap(r,.0115,[.03,-.022-i*.023,.012+i*.006],[-.012,-.024-i*.023,-.03+i*.006],glove);cap(r,.0108,[-.012,-.024-i*.023,-.03+i*.006],[-.033,-.026-i*.023,.002+i*.006],glove)}
    cap(r,.0105,[.028,.006,.0],[.026,.012,-.05],glove);cap(r,.0125,[-.01,.01,.045],[-.034,.012,.002],glove);cap(r,.031,[.014,-.05,.075],[.06,-.13,.2],glove);cap(r,.046,[.06,-.13,.2],[.17,-.3,.52],sleeve);
    const l=new T.Group();l.position.set(...L);B(l,.066,.03,.085,0,-.03,0,glove,0,.013);for(let i=0;i<4;i++){const z=-.034+i*.023;cap(l,.0112,[.03,-.028,z],[.037,.004,z],glove);cap(l,.0105,[.037,.004,z],[.027,.022,z],glove)}cap(l,.0125,[-.03,-.026,.012],[-.036,.014,-.012],glove);cap(l,.03,[-.012,-.04,.04],[-.07,-.12,.15],glove);cap(l,.045,[-.07,-.12,.15],[-.2,-.34,.44],sleeve);return l};
  const out={};
  { const g=new T.Group();
    side(g,[[-.06,.012],[-.06,.075],[-.035,.092],[.2,.092],[.2,.018],[.05,.01]],.046,steel);B(g,.004,.024,.085,.0235,.066,-.09,dark);
    C(g,.0165,.0165,.62,0,.078,-.5,steel);C(g,.0125,.0125,.02,0,.078,-.803,dark);C(g,.0195,.0195,.03,0,.078,-.79,steel);C(g,.0148,.0148,.47,0,.042,-.42,steel);C(g,.018,.018,.03,0,.042,-.655,dark);B(g,.02,.05,.016,0,.06,-.62,steel);
    B(g,.009,.006,.58,0,.098,-.49,dark,0,.002);for(let i=0;i<14;i++)B(g,.009,.008,.008,0,.092,-.23-i*.04,dark,0,.001);
    const bead=new T.Mesh(new T.SphereGeometry(.006,10,8),brass);bead.position.set(0,.106,-.77);g.add(bead);
    side(g,[[-.055,.07],[-.055,.015],[-.02,.012],[-.045,-.09],[-.085,-.1],[-.1,-.01],[-.34,-.09],[-.36,.04],[-.1,.07]],.04,wood,.012);
    const tg=new T.Mesh(new T.TorusGeometry(.026,.0035,6,16),steel);tg.rotation.y=Math.PI/2;tg.position.set(0,.002,-.02);g.add(tg);B(g,.005,.022,.006,0,.005,-.02,nick,.3,.002);
    for(let i=0;i<5;i++){const y=.052;const s=new T.Mesh(new T.CylinderGeometry(.0095,.0095,.05,12),red);s.position.set(-.034,y,.01-i*.0235);g.add(s);const b=new T.Mesh(new T.CylinderGeometry(.0102,.0102,.013,12),brass);b.position.set(-.034,y-.025,.01-i*.0235);g.add(b)}
    const mv=new T.Group();mv.userData.t='pump';C(mv,.0275,.0275,.19,0,.043,-.38,wood);for(let i=0;i<9;i++)C(mv,.0292,.0292,.009,0,.043,-.305-i*.0185,wood);mv.add(hands(g,[0,.043,-.38]));g.add(mv);
    out.shotgun={g,mv,muzzle:[0,.078,-.83],eject:[.035,.066,-.09],pos:[.15,-.185,-.3],ads:[0,-.128,-.3]} }
  { const g=new T.Group();
    side(g,[[-.05,.025],[-.045,.075],[-.01,.094],[.12,.094],[.12,.025],[.03,.012]],.03,nick);side(g,[[.105,.046],[.105,.1],[.33,.1],[.335,.052],[.29,.04]],.031,nick,.007);C(g,.0135,.0135,.01,0,.079,-.336,dark);C(g,.0115,.0115,.012,0,.079,-.34,dark);
    for(let i=0;i<4;i++)B(g,.033,.007,.028,0,.102,-.145-i*.045,dark,0,.002);side(g,[[.29,.1],[.325,.1],[.322,.119],[.31,.119]],.007,red,.001);B(g,.022,.014,.012,0,.103,.0,dark,0,.002);
    const cyl=new T.Group();cyl.position.set(0,.06,-.062);C(cyl,.0285,.0285,.068,0,0,0,nick,24);for(let i=0;i<6;i++){const a=i/6*6.283+.52;const f=C(cyl,.007,.007,.05,Math.cos(a)*.0285,Math.sin(a)*.0285,-.012,dark,10);const b=i/6*6.283;C(cyl,.0085,.0085,.004,Math.cos(b)*.018,Math.sin(b)*.018,.035,brass,12)}g.add(cyl);
    const hm=side(g,[[-.055,.07],[-.07,.105],[-.05,.1],[-.035,.08]],.01,dark,.002);side(g,[[-.055,.045],[.005,.02],[-.02,-.03],[-.045,-.105],[-.105,-.095],[-.08,-.01],[-.07,.035]],.036,wood,.011);
    const tg=new T.Mesh(new T.TorusGeometry(.025,.0035,6,16),nick);tg.rotation.y=Math.PI/2;tg.position.set(0,.0,-.045);g.add(tg);
    const l=hands(g,[-.012,-.03,-.012]);l.rotation.set(-.2,.25,.25);g.add(l);
    out.magnum={g,cyl,muzzle:[0,.079,-.36],eject:[.04,.06,-.06],pos:[.14,-.17,-.4],ads:[0,-.121,-.4]} }
  { const g=new T.Group();
    side(g,[[-.13,.045],[-.13,.085],[-.1,.097],[.2,.097],[.2,.045]],.044,poly);side(g,[[-.12,.012],[-.12,.05],[.19,.05],[.16,.012],[.12,-.008],[.05,-.008],[.03,.012]],.04,dark);B(g,.003,.022,.07,.0225,.072,-.03,steel);
    B(g,.05,.052,.25,0,.066,-.325,poly,0,.012);for(const s of [-1,1])for(let i=0;i<5;i++)B(g,.004,.014,.03,s*.0255,.07,-.235-i*.045,dark,0,.002);for(let i=0;i<20;i++)B(g,.02,.007,.0095,0,.1,.09-i*.026,dark,0,.001);
    C(g,.0095,.0095,.2,0,.07,-.53,steel);C(g,.0155,.0155,.07,0,.07,-.63,dark);for(let i=0;i<3;i++)B(g,.034,.006,.009,0,.07,-.612-i*.017,steel,0,.001);
    const mag=side(g,[[.055,.0],[.125,.0],[.135,-.07],[.165,-.155],[.1,-.17],[.068,-.08]],.026,steel,.004);side(g,[[-.04,.015],[.012,.015],[-.02,-.09],[-.07,-.09]],.034,poly,.008);
    C(g,.013,.013,.12,0,.066,.19,steel);side(g,[[-.22,.095],[-.36,.095],[-.365,-.03],[-.33,-.035],[-.24,.035]],.036,poly,.008);
    const tg=new T.Mesh(new T.TorusGeometry(.024,.003,6,16),dark);tg.rotation.y=Math.PI/2;tg.position.set(0,.0,-.035);g.add(tg);
    B(g,.03,.012,.07,0,.109,-.03,dark);const sc=new T.Mesh(new T.CylinderGeometry(.0265,.0265,.06,24,1,true).rotateX(Math.PI/2),new T.MeshStandardMaterial({color:'#1b1c1f',roughness:.5,metalness:.6,side:T.DoubleSide}));sc.position.set(0,.141,-.03);g.add(sc);const ri=new T.Mesh(new T.TorusGeometry(.0265,.003,8,24),dark);ri.position.set(0,.141,0);g.add(ri);
    const dot=new T.Mesh(new T.SphereGeometry(.0021,8,6),new T.MeshBasicMaterial({color:new T.Color(9,.4,.1),fog:false}));dot.position.set(0,.141,-.03);g.add(dot);
    g.add(hands(g,[0,.058,-.33]));out.rifle={g,mag,muzzle:[0,.07,-.68],eject:[.035,.072,-.03],pos:[.14,-.2,-.32],ads:[0,-.141,-.26]} }
  { const g=new T.Group();
    B(g,.05,.05,.3,0,.06,-.05,olive,0,.01);const cyl=new T.Group();cyl.position.set(0,.06,-.13);C(cyl,.07,.07,.13,0,0,0,olive,28);for(let i=0;i<6;i++){const a=i/6*6.283;C(cyl,.0215,.0215,.004,Math.cos(a)*.044,Math.sin(a)*.044,.066,brass,14);C(cyl,.0215,.0215,.004,Math.cos(a)*.044,Math.sin(a)*.044,-.066,dark,14);C(cyl,.01,.01,.12,Math.cos(a+.52)*.069,Math.sin(a+.52)*.069,0,dark,8)}g.add(cyl);
    C(g,.034,.034,.27,0,.104,-.34,steel);C(g,.029,.029,.01,0,.104,-.477,dark);C(g,.041,.041,.035,0,.104,-.465,olive);C(g,.041,.041,.03,0,.104,-.24,olive);B(g,.03,.02,.2,0,.06,-.3,olive);
    side(g,[[-.03,.045],[.015,.045],[-.015,-.09],[-.07,-.09]],.036,poly,.008);C(g,.014,.014,.2,0,.065,.18,steel);side(g,[[-.25,.1],[-.37,.1],[-.37,-.02],[-.25,.02]],.04,poly,.01);C(g,.017,.017,.09,0,.02,-.36,poly).rotation.x=Math.PI/2;
    B(g,.02,.03,.01,0,.152,-.45,dark);B(g,.034,.034,.012,0,.15,-.02,dark);
    const l=hands(g,[0,.03,-.36]);g.add(l);out.launcher={g,cyl,muzzle:[0,.104,-.5],eject:[.05,.06,-.1],pos:[.17,-.21,-.36],ads:[0,-.18,-.36]} }
  for(const k in out)out[k].g.traverse(o=>{o.frustumCulled=false});
  return out;
}
