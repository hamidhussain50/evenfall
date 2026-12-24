// Living photographs: one WebGL layer moves water, sky and leaves by a painted mask; a 2D layer adds stars, snow, petals.
// mask channels: r water, g sky drift, b sway. w:[wave size, strength], d:[drift x, y, seconds], f: horizontal focus on narrow screens
const SCENES=[
{id:'pier',n:'The pier at dusk',s:'Long water, last light',f:.5,w:[1,1],h:.45,d:[.02,0,46],fx:['stars'],snd:{waves:35,'rowing-boat':25}},
{id:'aurora',n:'Northern lights',s:'Green fire over the sea',f:.58,w:[1.1,1.5],h:.49,d:[.03,.016,17],fx:['stars'],snd:{waves:45,wind:25}},
{id:'tarn',n:'Mountain mirror',s:'Clear shallows, still hills',f:.5,w:[.8,1],h:.46,d:[.02,0,50],fx:[],snd:{river:30,birds:22}},
{id:'fern',n:'Fern forest',s:'Cool green shade',f:.6,w:[1,0],h:0,d:[0,0,40],fx:['fireflies'],snd:{'wind-in-trees':35,crickets:28}},
{id:'dome',n:'Granite night',s:'First stars above the pines',f:.52,w:[1,0],h:0,d:[0,0,40],fx:['stars','mist'],snd:{crickets:35,owl:22}},
{id:'jelly',n:'Deep blue',s:'One jellyfish, no hurry',f:.49,w:[.6,2.2],h:-.2,d:[0,0,40],fx:['bubbles'],snd:{underwater:55,whale:20}},
{id:'shore',n:'White sand',s:'The tide seen from above',f:.6,w:[.35,5],h:-1.5,d:[0,0,40],fx:[],snd:{waves:60}},
{id:'moon',n:'Harvest moon',s:'A slow veil of cloud',f:.49,w:[1,0],h:0,d:[0,0,40],fx:['veil','stars'],snd:{'night-village':35}},
{id:'trails',n:'Turning sky',s:'Stars drawing their lines',f:.5,w:[1,0],h:0,d:[.026,.019,26],fx:[],snd:{crickets:30,wind:20}},
{id:'canyon',n:'Canyon at dusk',s:'Rose light on old stone',f:.5,w:[1,0],h:0,d:[.02,0,50],fx:['mist'],snd:{wind:40}},
{id:'valley',n:'Autumn valley',s:'Clouds passing the cliffs',f:.5,w:[1,0],h:0,d:[.035,.004,38],fx:['leaves'],snd:{waterfall:22,birds:24}},
{id:'meadow',n:'Lake meadow',s:'Wide air, soft grass',f:.35,w:[1.5,.8],h:.55,d:[.035,0,40],fx:['motes'],snd:{birds:32,'wind-in-trees':28}},
{id:'dunes',n:'Moonlit dunes',s:'Warm sand, cold stars',f:.45,w:[1,0],h:0,d:[.02,0,45],fx:['stars'],snd:{wind:42}},
{id:'dahlia',n:'Pink dahlia',s:'Petals in evening light',f:.38,w:[1,0],h:0,d:[0,0,40],fx:['petals'],snd:{'wind-chimes':24,birds:20}},
{id:'slot',n:'Carved canyon',s:'Sun through red stone',f:.58,w:[1,0],h:0,d:[0,0,40],fx:['motes'],snd:{wind:26,'singing-bowl':24}},
{id:'ridge',n:'First snow',s:'Quiet falling on the ridge',f:.42,w:[1,0],h:0,d:[.025,0,46],fx:['snow'],snd:{wind:30,campfire:30}}];
const Scene=(()=>{
const stage=document.getElementById('stage'),cv=document.getElementById('gl'),fc=document.getElementById('fx'),x=fc.getContext('2d'),still=matchMedia('(prefers-reduced-motion:reduce)');
const gl=cv.getContext('webgl',{alpha:true,premultipliedAlpha:false,antialias:false,powerPreference:'low-power'});
const VS='attribute vec2 a;varying vec2 v;void main(){v=a*.5+.5;v.y=1.-v.y;gl_Position=vec4(a,0.,1.);}';
const FS=`precision highp float;varying vec2 v;uniform sampler2D im,mk;uniform vec2 sc,of,wv;uniform vec3 dr;uniform vec3 rp[6];uniform float t,al,hz,asp,dim,warm;
void main(){vec2 rd=vec2(0.);for(int i=0;i<6;i++){vec3 r=rp[i];if(r.z<0.||r.z>5.)continue;vec2 q=(v-r.xy)*vec2(asp,1.);float d=length(q)+1e-4,f=r.z*.17;
float e=exp(-pow((d-f)*13.,2.))*exp(-r.z*.75);rd+=q/d*sin((d-f)*95.)*e*.011;}
vec2 p=(v+rd/vec2(asp,1.))*sc+of;vec3 m=texture2D(mk,p).rgb;
float dep=1./(max(p.y-hz,0.)+.09)*wv.x;
vec2 w=vec2(sin(dep*9.+t*.85+sin(p.x*9.*wv.x+t*.31)*1.6)*.0019+sin(dep*21.-t*1.3+p.x*13.)*.0009,sin(dep*13.-t*.7+sin(p.x*17.*wv.x-t*.4)*1.3)*.0021);
w*=m.r*wv.y;w+=vec2(sin(t*.55+p.y*5.+p.x*3.),cos(t*.41+p.x*6.-p.y*2.))*.0045*m.b;p+=w;
vec3 c;if(m.g>.004){float a=fract(t/dr.z),b=fract(a+.5);vec3 c1=texture2D(im,p-dr.xy*(a-.5)*m.g).rgb,c2=texture2D(im,p-dr.xy*(b-.5)*m.g).rgb;c=mix(c1,c2,abs(2.*a-1.));}else c=texture2D(im,p).rgb;
float g=sin(dep*17.+t*.9+p.x*21.)*sin(dep*7.-t*.6-p.x*33.);c*=1.+g*.07*m.r*min(wv.y,1.4);c+=length(rd)*7.*vec3(.8,.9,1.);
c*=mix(vec3(1.),vec3(1.,.86,.64),warm)*(1.-dim);gl_FragColor=vec4(c,al);}`;
let P,U={},ok=false,cur=null,old=null,fade=1,W=1,H=1,D=1,vis=true,parts=[],kind='',level=1,warm=0,T=40,last=0,rip=[],need=0;
if(gl){const sh=(k,s)=>{const o=gl.createShader(k);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))console.error(gl.getShaderInfoLog(o));return o};
P=gl.createProgram();gl.attachShader(P,sh(gl.VERTEX_SHADER,VS));gl.attachShader(P,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(P);ok=gl.getProgramParameter(P,gl.LINK_STATUS);
if(ok){gl.useProgram(P);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.bindAttribLocation(P,0,'a');gl.vertexAttribPointer(gl.getAttribLocation(P,'a'),2,gl.FLOAT,false,0,0);
for(const n of['im','mk','sc','of','wv','dr','rp','t','al','hz','asp','dim','warm'])U[n]=gl.getUniformLocation(P,n);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA)}}
const pic=async u=>{const r=await fetch(u);if(!r.ok)throw Error(u);const b=await r.blob(),i=new Image();i.src=URL.createObjectURL(b);await i.decode();URL.revokeObjectURL(i.src);return i};
const tex=i=>{const o=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,o);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,i);for(const[a,b]of[[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR]])gl.texParameteri(gl.TEXTURE_2D,a,b);return o};
const drop=o=>{if(o){gl.deleteTexture(o.im);gl.deleteTexture(o.mk)}};
let want='';
async function show(id){const s=SCENES.find(a=>a.id===id)||SCENES[0];if(want===s.id)return;want=s.id;if(!cur)stage.style.backgroundImage=`url(photo/${s.id}-s.jpg)`;
 if(!ok){stage.style.backgroundImage=`url(photo/${s.id}.jpg)`;cur={s};seed();return}
 try{const[a,b]=await Promise.all([pic(`photo/${s.id}.jpg`),pic(`photo/${s.id}-m.png`)]);if(want!==s.id)return;drop(old);old=cur;cur={s,im:tex(a),mk:tex(b),ar:a.width/a.height};fade=0;seed();
 setTimeout(()=>stage.style.backgroundImage='none',2600)}catch(e){stage.style.backgroundImage=`url(photo/${s.id}.jpg)`;if(!cur)cur={s,bad:1};seed()}}
function size(){D=Math.min(devicePixelRatio||1,1.6);W=innerWidth;H=innerHeight;for(const c of[cv,fc]){c.width=Math.round(W*D);c.height=Math.round(H*D)}if(ok)gl.viewport(0,0,cv.width,cv.height);seed()}
function draw(o,al){const a=W/H,z=1/(1.045+.035*Math.sin(T*.035));let sx=1,sy=1;if(a>o.ar)sy=o.ar/a;else sx=a/o.ar;sx*=z;sy*=z;
 const cx=Math.min(1-sx/2,Math.max(sx/2,o.s.f+.012*Math.sin(T*.027))),cy=.5;
 gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,o.im);gl.uniform1i(U.im,0);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,o.mk);gl.uniform1i(U.mk,1);gl.activeTexture(gl.TEXTURE0);
 gl.uniform2f(U.sc,sx,sy);gl.uniform2f(U.of,cx-sx/2,cy-sy/2);gl.uniform2fv(U.wv,o.s.w);gl.uniform3fv(U.dr,o.s.d);gl.uniform1f(U.t,T);gl.uniform1f(U.al,al);gl.uniform1f(U.hz,o.s.h);gl.uniform1f(U.asp,a);gl.uniform1f(U.dim,1-level);gl.uniform1f(U.warm,warm);
 const r=new Float32Array(18).fill(-1);rip.slice(-6).forEach((q,i)=>r.set([q.x,q.y,T-q.t],i*3));gl.uniform3fv(U.rp,r);gl.drawArrays(gl.TRIANGLES,0,3)}
const R=(a,b)=>a+Math.random()*(b-a),spr={};
function glow(c){if(spr[c])return spr[c];const o=document.createElement('canvas');o.width=o.height=64;const g=o.getContext('2d'),r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,`rgba(${c},1)`);r.addColorStop(.25,`rgba(${c},.45)`);r.addColorStop(1,`rgba(${c},0)`);g.fillStyle=r;g.fillRect(0,0,64,64);return spr[c]=o}
const TOP={pier:.36,aurora:.3,dome:.26,moon:.95,dunes:.36};
function seed(){parts=[];if(!cur)return;const k=Math.min(1.6,Math.max(.6,W*H/9e5));for(const f of cur.s.fx){const n={stars:44,fireflies:24,snow:120,mist:5,veil:6,petals:15,leaves:12,motes:42,bubbles:18}[f]*k|0||4;
 for(let i=0;i<n;i++)parts.push({f,x:R(0,1),y:R(0,1),z:R(.35,1),p:R(0,6.3),q:R(.4,1.3)})}}
function dot(c,px,py,r,a){if(a<=.01)return;x.globalAlpha=Math.min(1,a);x.drawImage(glow(c),px-r,py-r,r*2,r*2)}
function paint(dt){x.setTransform(D,0,0,D,0,0);x.clearRect(0,0,W,H);if(!cur)return;const s=cur.s,A=fade*level,m=Math.min(W,H);
 for(const o of parts){const z=o.z;switch(o.f){
 case'stars':dot('235,240,255',o.x*W,o.y*H*(TOP[s.id]||.3),1.2+z*2.2,A*.8*Math.pow(.5+.5*Math.sin(T*o.q+o.p),3));break;
 case'fireflies':dot('226,236,150',(o.x+.05*Math.sin(T*.13*o.q+o.p))*W,(o.y+.06*Math.cos(T*.1*o.q+o.p*2))*H,5+z*9,A*.75*Math.pow(.5+.5*Math.sin(T*.7*o.q+o.p),4));break;
 case'snow':o.y+=dt*.028*z;if(o.y>1.03)o.y=-.03;dot('255,255,255',((o.x+.02*Math.sin(T*.4*o.q+o.p)+T*.004*z)%1.04)*W,o.y*H,1.5+z*4.2,A*.85*z);break;
 case'mist':case'veil':{const u=((o.x+T*.006*o.q)%1.8)-.4,b=o.f==='veil'?.32+.36*o.y:.72+.2*o.y;x.globalAlpha=A*(o.f==='veil'?.2:.11);x.drawImage(glow(o.f==='veil'?'120,165,180':'196,212,224'),u*W-W*.4*z,b*H-H*.12*z,W*.9*z,H*.26*z);break}
 case'motes':dot('255,232,190',((o.x+T*.0035*o.q+.02*Math.sin(T*.2+o.p))%1)*W,((o.y-T*.003*z+9)%1)*H,1+z*2.6,A*.6*(.5+.5*Math.sin(T*.5*o.q+o.p)));break;
 case'bubbles':o.y-=dt*.022*z;if(o.y<-.03)o.y=1.03;dot('190,235,255',(o.x+.012*Math.sin(T*.7+o.p))*W,o.y*H,1.5+z*3.5,A*.45);break;
 case'petals':case'leaves':{o.y+=dt*.021*z;if(o.y>1.06)o.y=-.06;const r=(o.f==='petals'?.013:.009)*m*(.6+z);x.save();x.translate(((o.x+.05*Math.sin(T*.3*o.q+o.p)+T*.004)%1.1)*W,o.y*H);x.rotate(T*.25*o.q+o.p);x.scale(1,.45+.4*Math.sin(T*.6*o.q+o.p));x.globalAlpha=A*.75;x.fillStyle=o.f==='petals'?(z>.7?'#f4a6bf':'#d9709c'):(z>.7?'#c98a4b':'#a5533a');x.beginPath();x.moveTo(-r,0);x.quadraticCurveTo(0,-r,r,0);x.quadraticCurveTo(0,r,-r,0);x.fill();x.restore();break}}}
 if(s.fx.includes('stars')){const c=T%23;if(c<1.1){const n=Math.floor(T/23),a=(n*.37)%.6+.15,b=(n*.23)%.12+.05,e=c/1.1,h=TOP[s.id]?1:.6;const X=(a+e*.16)*W,Y=(b+e*.07*h)*H,g=x.createLinearGradient(X,Y,X-.07*W,Y-.03*H*h);g.addColorStop(0,'rgba(255,255,255,.9)');g.addColorStop(1,'rgba(255,255,255,0)');x.globalAlpha=A*Math.sin(e*3.14);x.strokeStyle=g;x.lineWidth=1.5;x.beginPath();x.moveTo(X,Y);x.lineTo(X-.07*W,Y-.03*H*h);x.stroke()}}
 x.globalAlpha=1}
function frame(n){requestAnimationFrame(frame);if(!vis&&fade>=1&&!need)return;const dt=Math.min(.06,(n-last)/1000);if(n-last<15)return;last=n;if(innerWidth!==W||innerHeight!==H)size();if(!still.matches)T+=dt;need=0;
 if(fade<1){fade=Math.min(1,fade+dt/2.4);if(fade>=1){drop(old);old=null}}
 if(ok&&cur&&cur.im){gl.viewport(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);if(old&&old.im)draw(old,1);draw(cur,old?fade*fade*(3-2*fade):fade)}
 if(!ok||cur?.bad)stage.style.filter=`brightness(${level})`;paint(still.matches?0:dt)}
addEventListener('resize',size);size();requestAnimationFrame(frame);
return{show,ripple(px,py){rip.push({x:px/W,y:py/H,t:T});if(rip.length>6)rip.shift()},live(v){vis=v;need=1},tone(d,w){level=1-d;warm=w;need=1},get id(){return want}}})();
