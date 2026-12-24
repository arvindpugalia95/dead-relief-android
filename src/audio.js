// All sound is synthesised here; there are no audio files.
let ac,master,verb,noise,wind;
export let volume=.8;
export function setVolume(v){volume=v;if(master)master.gain.value=v}
export function sleepAudio(h){if(ac)h?ac.suspend():ac.resume()}
export function initAudio(){
  if(ac){ac.resume();return}
  try{ac=new (window.AudioContext||window.webkitAudioContext)()}catch(e){return}
  const comp=ac.createDynamicsCompressor();comp.threshold.value=-14;comp.ratio.value=7;comp.attack.value=.002;comp.release.value=.16;
  master=ac.createGain();master.gain.value=volume;master.connect(comp);comp.connect(ac.destination);
  noise=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  const L=ac.sampleRate*2.2|0,ir=ac.createBuffer(2,L,ac.sampleRate);
  for(let c=0;c<2;c++){const b=ir.getChannelData(c);let lp=0;for(let i=0;i<L;i++){const t=i/ac.sampleRate;let v=(Math.random()*2-1)*Math.exp(-t*3.1)*.5;
    for(const e of [.09,.17,.31])if(Math.abs(t-e-c*.012)<.004)v+=(Math.random()*2-1)*1.4*Math.exp(-e*4);
    lp+=(v-lp)*Math.max(.08,.6-t*.4);b[i]=lp}}
  verb=ac.createConvolver();verb.buffer=ir;const vg=ac.createGain();vg.gain.value=.55;verb.connect(vg);vg.connect(master);
  const w=ac.createBufferSource();w.buffer=noise;w.loop=true;const f=ac.createBiquadFilter();f.type='lowpass';f.frequency.value=260;wind=ac.createGain();wind.gain.value=.09;w.connect(f);f.connect(wind);wind.connect(master);w.start();
  ac.resume();
}
const curve=(()=>{const c=new Float32Array(512);for(let i=0;i<512;i++){const x=i/256-1;c[i]=Math.tanh(x*3.2)}return c})();
let rate=1;export const setRate=r=>{rate=r};
function out(pan,send){const p=ac.createStereoPanner();p.pan.value=Math.max(-1,Math.min(1,pan||0));p.connect(master);if(send){const s=ac.createGain();s.gain.value=send;p.connect(s);s.connect(verb)}return p}
function nz(o,t,{type='lowpass',f0,f1,q=.7,g,d,dist}){
  const s=ac.createBufferSource();s.buffer=noise;s.playbackRate.value=rate;const f=ac.createBiquadFilter();f.type=type;f.Q.value=q;f.frequency.setValueAtTime(f0,t);if(f1)f.frequency.exponentialRampToValueAtTime(f1,t+d);
  const a=ac.createGain();a.gain.setValueAtTime(g,t);a.gain.exponentialRampToValueAtTime(.0008,t+d);s.connect(f);let n=f;if(dist){const w=ac.createWaveShaper();w.curve=curve;f.connect(w);n=w}n.connect(a);a.connect(o);s.start(t,Math.random()*1.4);s.stop(t+d+.02)}
function tn(o,t,{type='sine',f0,f1,g,d,at=.001}){
  const s=ac.createOscillator();s.type=type;s.frequency.setValueAtTime(f0*rate,t);if(f1)s.frequency.exponentialRampToValueAtTime(Math.max(8,f1*rate),t+d);
  const a=ac.createGain();a.gain.setValueAtTime(.0001,t);a.gain.exponentialRampToValueAtTime(g,t+at);a.gain.exponentialRampToValueAtTime(.0008,t+d);s.connect(a);a.connect(o);s.start(t);s.stop(t+d+.02)}
const P={ // crack, body, sub-bass and tail for each gun
  shotgun:{c:1.1,cf:2600,b:1.5,bf:2400,bd:.42,s:1.5,s0:150,sd:.42,v:.9},
  magnum:{c:1.4,cf:3600,b:1.3,bf:3400,bd:.34,s:1.3,s0:190,sd:.34,v:1},
  rifle:{c:.9,cf:3200,b:.85,bf:2900,bd:.16,s:.85,s0:170,sd:.15,v:.32},
  launcher:{c:.35,cf:900,b:.9,bf:900,bd:.26,s:1.5,s0:120,sd:.35,v:.5}};
export const sfx={
  shot(k){if(!ac)return;const t=ac.currentTime,p=P[k],o=out(0,p.v),j=.94+Math.random()*.12;
    nz(o,t,{type:'highpass',f0:p.cf*j,g:p.c*.55,d:.05});nz(o,t,{f0:p.bf*j,f1:140,g:p.b*.75,d:p.bd,dist:1});tn(o,t,{f0:p.s0*j,f1:34,g:p.s*.8,d:p.sd});tn(o,t,{type:'triangle',f0:p.s0*2.6*j,f1:60,g:p.s*.35,d:.07})},
  boom(pan,near){if(!ac)return;const t=ac.currentTime,o=out(pan,1.2);nz(o,t,{f0:3200,f1:60,g:1.5*near,d:1.3,dist:1});tn(o,t,{f0:110,f1:22,g:1.7*near,d:1});nz(o,t+.08,{type:'bandpass',f0:700,f1:120,g:.8*near,d:.8})},
  clack(hi=1,d=0){if(!ac)return;const t=ac.currentTime+d,o=out(.15,.1);nz(o,t,{type:'bandpass',f0:2100*hi,q:3,g:.7,d:.045});tn(o,t,{type:'square',f0:420*hi,f1:180,g:.09,d:.04})},
  pump(d){if(!ac)return;this.clack(.7,d);this.clack(1.15,d+.14)},
  empty(){this.clack(1.7)},
  shell(pan){if(!ac)return;const t=ac.currentTime,o=out(pan,.12),f=2600+Math.random()*2200;tn(o,t,{f0:f,g:.045,d:.13});tn(o,t,{f0:f*1.52,g:.03,d:.08})},
  splat(pan,g,head){if(!ac)return;const t=ac.currentTime,o=out(pan,.12);nz(o,t,{f0:1500,f1:180,q:4,g:.8*g,d:.13});nz(o,t+.03,{type:'bandpass',f0:600,f1:1500,q:5,g:.45*g,d:.1});tn(o,t,{f0:130,f1:48,g:.6*g,d:.12});
    if(head){nz(o,t,{type:'bandpass',f0:3000,f1:900,q:2,g:.8*g,d:.06});nz(o,t+.05,{f0:2200,f1:300,q:6,g:.6*g,d:.22})}},
  kill(n){if(!ac)return;const t=ac.currentTime,o=out(0,0),f=300*Math.pow(1.0595,Math.min(n,24));tn(o,t,{type:'triangle',f0:f,g:.13,d:.09});tn(o,t+.045,{type:'triangle',f0:f*1.5,g:.11,d:.13})},
  metal(pan){if(!ac)return;const t=ac.currentTime,o=out(pan,.25),f=900+Math.random()*1500;tn(o,t,{f0:f,g:.12,d:.2});tn(o,t,{f0:f*2.7,g:.07,d:.12});nz(o,t,{type:'highpass',f0:3800,g:.18,d:.04})},
  concrete(pan){if(!ac)return;const t=ac.currentTime,o=out(pan,.15);nz(o,t,{type:'bandpass',f0:1500,f1:500,q:1,g:.26,d:.08})},
  thud(pan,g){if(!ac)return;const t=ac.currentTime,o=out(pan,.1);tn(o,t,{f0:95,f1:36,g:.55*g,d:.16});nz(o,t,{f0:420,f1:110,g:.4*g,d:.13})},
  kick(){if(!ac)return;const t=ac.currentTime,o=out(0,.2);nz(o,t,{type:'bandpass',f0:300,f1:1400,q:1,g:.5,d:.14});tn(o,t+.06,{f0:120,f1:40,g:1.1,d:.2})},
  groan(pan,g,deep){if(!ac)return;const t=ac.currentTime,o=out(pan,.3),d=.7+Math.random()*.9,f=(deep?48:72+Math.random()*50)*rate,a=ac.createGain();
    a.gain.setValueAtTime(.0001,t);a.gain.linearRampToValueAtTime(g,t+d*.25);a.gain.linearRampToValueAtTime(.0001,t+d);
    for(const [ff,q] of [[420+Math.random()*250,6],[1100+Math.random()*300,8]]){const b=ac.createBiquadFilter();b.type='bandpass';b.Q.value=q;b.frequency.setValueAtTime(ff,t);b.frequency.linearRampToValueAtTime(ff*.6,t+d);b.connect(a);
      for(const dt of [1,1.03]){const s=ac.createOscillator();s.type='sawtooth';s.frequency.setValueAtTime(f*dt,t);s.frequency.linearRampToValueAtTime(f*dt*1.3,t+d*.3);s.frequency.linearRampToValueAtTime(f*dt*.7,t+d);const l=ac.createOscillator(),lg=ac.createGain();l.frequency.value=23+Math.random()*12;lg.gain.value=f*.28;l.connect(lg);lg.connect(s.frequency);l.start(t);l.stop(t+d);s.connect(b);s.start(t);s.stop(t+d)}}
    a.connect(o)},
  hurt(){if(!ac)return;const t=ac.currentTime,o=out(0,.1);nz(o,t,{f0:900,f1:120,g:.9,d:.2});tn(o,t,{f0:90,f1:40,g:.9,d:.25})},
  slow(on){if(!ac)return;const t=ac.currentTime,o=out(0,.6);tn(o,t,{f0:on?320:60,f1:on?40:280,g:.5,d:.6,at:.05});nz(o,t,{type:'bandpass',f0:on?2200:200,f1:on?150:1600,q:2,g:.3,d:.6})},
};
