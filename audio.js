// All sound: recordings, generated noise, brain waves, live soft music, narration and breathing cues.
const SOUNDS=[
{g:'Rain and water',p:'tarn',l:[['light-rain','Light rain'],['rain-on-window','Rain on a window'],['rain-on-tent','Rain on a tent'],['rain-on-leaves','Rain on leaves'],['thunder','Far thunder'],['waves','Sea waves'],['river','River'],['waterfall','Waterfall'],['droplets','Dripping cave'],['underwater','Underwater']]},
{g:'Wind, fire and forest',p:'fern',l:[['wind-in-trees','Wind in trees'],['wind','Open wind'],['campfire','Campfire'],['birds','Birdsong'],['jungle','Rainforest'],['frog','Frogs']]},
{g:'Night and home',p:'dome',l:[['crickets','Crickets'],['owl','Owl'],['night-village','Village at night'],['inside-a-train','Night train'],['rowing-boat','Rowing boat'],['ceiling-fan','Ceiling fan'],['cat-purring','Purring cat'],['whale','Whale song'],['wind-chimes','Wind chimes']]},
{g:'Soft music',p:'dahlia',n:'Made live as you listen, so it never repeats.',l:[['m-pads','Slow tide','Warm drifting chords'],['m-keys','Night keys','Sparse, felt-soft notes'],['m-bowls','Singing bowls','Long ringing tones'],['m-drone','Low drone','One deep, steady hum']]},
{g:'Steady noise',p:'shore',l:[['n-brown','Brown noise','Deep and soft'],['n-pink','Pink noise','Even, like rain'],['n-green','Green noise','Mid, like a stream'],['n-white','White noise','Bright, masks voices']]},
{g:'Brain waves',p:'aurora',wave:1,l:[['w-delta','Delta','2.5 Hz, deep sleep'],['w-theta','Theta','6 Hz, drowsy, dreamy'],['w-alpha','Alpha','10 Hz, calm and awake'],['w-beta','Beta','16 Hz, alert focus'],['w-gamma','Gamma','40 Hz, active mind']]}];
const NAME={};SOUNDS.forEach(g=>g.l.forEach(a=>NAME[a[0]]=a[1]));
const HZ={'w-delta':[2.5,110],'w-theta':[6,140],'w-alpha':[10,170],'w-beta':[16,190],'w-gamma':[40,210]};
// loudness trims, in dB, from measured levels
const TRIM={'light-rain':6,'rain-on-window':3,'rain-on-tent':5,'rain-on-leaves':5,thunder:5,waves:5,river:4,waterfall:4,droplets:10,underwater:5,'wind-in-trees':4,wind:2,campfire:8,birds:6,jungle:7,frog:5,crickets:4,owl:7,'night-village':5,'rowing-boat':5,'ceiling-fan':1,'cat-purring':2,whale:3,'wind-chimes':3,'m-pads':2,'m-keys':8,'m-bowls':4,'m-drone':-5,'n-brown':0};
const Sound=(()=>{let c,mas,amb,duck,voi,fx,rev,on={},buf={},mode='binaural',vol=.8;
const sm=(p,v,t=.4)=>{const n=c.currentTime;p.cancelScheduledValues(n);p.setTargetAtTime(v,n,t/3)};
const lev=(k,v)=>v*v*1.6*Math.pow(10,(TRIM[k]||0)/20);
function init(){if(c){if(c.state!=='running')c.resume();return c}
 try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch(e){}
 c=new(window.AudioContext||webkitAudioContext)({latencyHint:'playback'});const G=v=>{const g=c.createGain();g.gain.value=v;return g};
 mas=G(1);const k=c.createDynamicsCompressor();k.threshold.value=-10;k.ratio.value=6;mas.connect(k);k.connect(c.destination);
 amb=G(vol);duck=G(1);amb.connect(duck);duck.connect(mas);voi=G(.9);voi.connect(mas);fx=G(.8);fx.connect(mas);
 const n=c.sampleRate*4.5|0,b=c.createBuffer(2,n,c.sampleRate);for(let h=0;h<2;h++){const d=b.getChannelData(h);let l=0;for(let i=0;i<n;i++){const e=Math.pow(1-i/n,2.6);l+=(Math.random()*2-1-l)*(.12+.5*e);d[i]=l*e}}
 rev=c.createConvolver();rev.buffer=b;const rg=G(1.1);rev.connect(rg);rg.out=1;rev.g=rg;rg.connect(amb);const r2=c.createConvolver();r2.buffer=b;const g2=G(.7);r2.connect(g2);g2.connect(fx);fx.rev=r2;c.resume();return c}
async function load(u){if(!buf[u])buf[u]=(async()=>{const r=await fetch(u);if(!r.ok)throw Error(r.status);return c.decodeAudioData(await r.arrayBuffer())})().catch(e=>{delete buf[u];throw e});return buf[u]}
function noise(k){if(buf[k])return buf[k];const n=c.sampleRate*14,b=c.createBuffer(2,n,c.sampleRate);for(let h=0;h<2;h++){const d=b.getChannelData(h);let l=0,a=[0,0,0,0,0,0,0],s=0;for(let i=0;i<n;i++){const w=Math.random()*2-1;let o;
 if(k==='n-white')o=w*.16;else if(k==='n-brown'){l=(l+.02*w)/1.02;o=l*2.1}else{a[0]=.99886*a[0]+w*.0555179;a[1]=.99332*a[1]+w*.0750759;a[2]=.969*a[2]+w*.153852;a[3]=.8665*a[3]+w*.3104856;a[4]=.55*a[4]+w*.5329522;a[5]=-.7616*a[5]-w*.016898;o=(a[0]+a[1]+a[2]+a[3]+a[4]+a[5]+a[6]+w*.5362)*.055;a[6]=w*.115926}d[i]=o;s+=o*o}}return buf[k]=b}
// overlapping copies with an equal-power fade, so no loop point is ever heard
function looper(b,out,gap){let stop=false,tm,src=[];const f=Math.min(3,b.duration/4);let at=c.currentTime+.05,first=true;
 const up=new Float32Array(33).map((_,i)=>Math.sin(i/32*Math.PI/2)),dn=up.slice().reverse();
 (function next(){if(stop)return;while(at<c.currentTime+12){at=Math.max(at,c.currentTime+.03);const s=c.createBufferSource(),g=c.createGain(),off=first&&!gap?Math.random()*b.duration*.5:0,len=b.duration-off;s.buffer=b;s.connect(g);g.connect(out);g.gain.setValueAtTime(0,at);g.gain.setValueCurveAtTime(up,at,f*.98);g.gain.setValueCurveAtTime(dn,at+len-f,f*.98);s.start(at,off);s.stop(at+len);src.push(s);s.onended=()=>src=src.filter(q=>q!==s);at+=len-f+(gap?gap[0]+Math.random()*gap[1]:0);first=false}tm=setTimeout(next,2500)})();
 return()=>{stop=true;clearTimeout(tm);src.forEach(s=>{try{s.stop()}catch(e){}})}}
const mt=m=>440*Math.pow(2,(m-69)/12);
function tone(f,at,len,v,out,type='sine',att=.02,wet=.7){const o=c.createOscillator(),g=c.createGain();o.type=type;o.frequency.value=f;g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(v,at+att);g.gain.setTargetAtTime(0,at+Math.max(att,len*.35),len*.22);o.connect(g);g.connect(out);o.start(at);o.stop(at+len*1.7);return o}
function bowl(f,at,v,out){[[1,1,9],[2.71,.42,6],[5.15,.16,3.4],[1.004,.7,9]].forEach(([m,a,l])=>tone(f*m,at,l,v*a,out,'sine',.03))}
function music(k,out){const wet=c.createConvolver();wet.buffer=rev.buffer;const wg=c.createGain();wg.gain.value=1;wet.connect(wg);wg.connect(out);const dry=c.createGain();dry.gain.value=.55;dry.connect(out);const bus=c.createGain();bus.connect(dry);bus.connect(wet);
 let stop=false,tm,os=[];const every=(fn)=>{let at=c.currentTime+.2;(function n(){if(stop)return;while(at<c.currentTime+6)at+=fn(at);tm=setTimeout(n,2000)})()};
 if(k==='m-pads'){const ch=[[45,52,57,59,64],[41,53,57,60,67],[48,52,55,62,67],[43,50,57,59,66],[40,52,55,59,66],[45,55,60,64,71]];let i=0;const lp=c.createBiquadFilter();lp.type='lowpass';lp.frequency.value=720;lp.connect(bus);every(at=>{const h=ch[i++%ch.length];h.forEach((m,j)=>[-3,3].forEach(d=>{const o=c.createOscillator(),g=c.createGain();o.type=j?'triangle':'sine';o.frequency.value=mt(m);o.detune.value=d*(1+j*.4);const v=(j?.028:.06);g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(v,at+5);g.gain.setValueAtTime(v,at+9);g.gain.linearRampToValueAtTime(0,at+16);o.connect(g);g.connect(lp);o.start(at);o.stop(at+16.2)}));return 11})}
 if(k==='m-keys'){const sc=[57,60,62,64,67,69,72,74,76],lo=[45,41,48,43];let i=0,p=4;every(at=>{if(i%8===0)tone(mt(lo[(i/8|0)%4]),at,9,.1,bus,'sine',.05);p=Math.max(0,Math.min(8,p+(Math.random()*5|0)-2));if(Math.random()<.78){const f=mt(sc[p]),v=.05+Math.random()*.035;tone(f,at,4.5,v,bus,'sine',.012);tone(f*2,at,2,v*.22,bus,'sine',.01);tone(f*3,at,1,v*.06,bus,'sine',.006);if(Math.random()<.2)tone(mt(sc[(p+3)%9]),at+.09,4.5,v*.6,bus,'sine',.012)}i++;return[.9,1.35,1.8,2.7][Math.random()*4|0]})}
 if(k==='m-bowls'){const n=[45,52,57,48,55,60];every(at=>{bowl(mt(n[Math.random()*6|0]),at,.085,bus);return 7+Math.random()*7})}
 if(k==='m-drone'){[[33,.12],[40,.07],[45,.06],[52,.022]].forEach(([m,v],i)=>[-1,1].forEach(d=>{const o=c.createOscillator(),g=c.createGain(),l=c.createOscillator(),lg=c.createGain();o.type=i<2?'sine':'triangle';o.frequency.value=mt(m);o.detune.value=d*(2+i);g.gain.value=v;l.frequency.value=.03+.017*i+.006*d;lg.gain.value=v*.45;l.connect(lg);lg.connect(g.gain);o.connect(g);g.connect(bus);o.start();l.start();os.push(o,l)}))}
 return()=>{stop=true;clearTimeout(tm);os.forEach(o=>o.stop());bus.disconnect();wet.disconnect()}}
function wave(k,out){const[h,f]=HZ[k],os=[];const osc=q=>{const o=c.createOscillator();o.frequency.value=q;o.start();os.push(o);return o};
 if(mode==='binaural'){const m=c.createChannelMerger(2),g=c.createGain();g.gain.value=.16;osc(f-h/2).connect(m,0,0);osc(f+h/2).connect(m,0,1);m.connect(g);g.connect(out)}
 else{const g=c.createGain(),l=c.createGain();g.gain.value=.11;l.gain.value=.085;osc(h).connect(l);l.connect(g.gain);osc(f).connect(g);g.connect(out)}
 return()=>os.forEach(o=>o.stop())}
async function start(k,v){init();if(on[k]){on[k].v=v;if(on[k].g)sm(on[k].g.gain,lev(k,v));return}
 const o=on[k]={v,g:c.createGain()};o.g.gain.value=0;o.g.connect(amb);
 try{let kill;if(HZ[k])kill=wave(k,o.g);else if(k[0]==='m'&&k[1]==='-')kill=music(k,o.g);else if(k==='n-green'){const f=c.createBiquadFilter();f.type='bandpass';f.frequency.value=520;f.Q.value=.6;f.connect(o.g);const q=noise('n-pink');const b=c.createGain();b.gain.value=2.1;b.connect(f);kill=looper(q,b)}
 else if(k.startsWith('n-'))kill=looper(noise(k),o.g);else{const b=await load(`sound/${k}.mp3`);if(on[k]!==o)return;kill=looper(b,o.g,k==='owl'?[6,16]:0)}
 o.kill=kill;sm(o.g.gain,lev(k,o.v),2.2)}catch(e){delete on[k];throw e}}
function stop(k,t=1.2){const o=on[k];if(!o)return;delete on[k];sm(o.g.gain,0,t);setTimeout(()=>{o.kill&&o.kill();o.g.disconnect()},t*1500+200)}
let vs,vb={};
return{init,start,stop,sm,get on(){return on},get now(){return c?c.currentTime:0},
 setMode(m){mode=m;for(const k in on)if(HZ[k]){const v=on[k].v;stop(k,.4);start(k,v)}},get mode(){return mode},
 volume(v){vol=v;if(c)sm(amb.gain,v)},fade(v,t){if(c)sm(duck.gain,v,t)},
 hold(h){if(c){sm(duck.gain,h?0:1,1);}},voiceVol(v){init();sm(voi.gain,v*v*1.5,.1)},
 async voice(id){init();const u=`voice/${id}.mp3`;if(vb[u])return vb[u];const r=await fetch(u);if(!r.ok)throw Error(r.status);const d=await r.arrayBuffer();let b;try{b=await new OfflineAudioContext(1,1,24000).decodeAudioData(d.slice(0))}catch(e){b=await c.decodeAudioData(d)}vb={cue:vb[`voice/cue.mp3`]};vb={[u]:b,...(vb.cue?{'voice/cue.mp3':vb.cue}:{})};return b},
 say(b,off,len){this.hush();const s=c.createBufferSource();s.buffer=b;s.connect(voi);s.start(0,Math.max(0,off-.03),len+.18);vs=s},hush(){try{vs&&vs.stop()}catch(e){}vs=null},
 bell(v=.12){init();const g=c.createGain();g.connect(fx);g.connect(fx.rev);bowl(196,c.currentTime+.05,v,g)},
 chime(){if(!c)return;const g=c.createGain();g.gain.value=1;g.connect(fx);g.connect(fx.rev);tone(mt([69,72,74,76,79,81][Math.random()*6|0]),c.currentTime+.01,2.6,.045,g,'sine',.01)},
 swell(up,sec){init();const s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain(),n=c.currentTime;s.buffer=noise('n-pink');s.loop=true;f.type='lowpass';f.frequency.setValueAtTime(up?260:900,n);f.frequency.linearRampToValueAtTime(up?950:200,n+sec);g.gain.setValueAtTime(0,n);g.gain.linearRampToValueAtTime(up?.42:.5,n+sec*(up?.75:.22));g.gain.linearRampToValueAtTime(0,n+sec);s.connect(f);f.connect(g);g.connect(fx);s.start(n,Math.random()*9);s.stop(n+sec+.1);return()=>{g.gain.cancelScheduledValues(c.currentTime);sm(g.gain,0,.4)}}}})();
