// Pages and code come fresh from the site whenever you are online, so an upload shows at once.
// Photos, sounds and voices are kept after first use, so they also play offline. If you replace one, raise the number.
const V='evenfall-media-1',A='evenfall-app';
self.addEventListener('install',e=>e.waitUntil(caches.open(A).then(c=>c.addAll(['./','config.js','voice.js','scene.js','audio.js','drive.js','app.js'])).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('evenfall-')&&n!==V&&n!==A).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);if(r.method!=='GET')return;const font=/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname);if(u.origin!==location.origin&&!font)return;
 if(font||/\/(photo|sound|voice)\//.test(u.pathname)){e.respondWith(caches.open(V).then(async c=>{const h=await c.match(r);if(h)return h;const n=await fetch(r);if(n.status===200||n.type==='opaque')e.waitUntil(c.put(r,n.clone()));return n}));return}
 e.respondWith(caches.open(A).then(async c=>{const key=r.mode==='navigate'?'./':r;try{const n=await fetch(r.mode==='navigate'?r.url.split('#')[0]:r,{cache:'no-cache'});if(n.status===200)e.waitUntil(c.put(key,n.clone()));return n}catch(x){const h=await c.match(key);if(h)return h;throw x}}))});
