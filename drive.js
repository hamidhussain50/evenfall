// Google Drive sync, the same sign-in as the Steadfast apps: browser OAuth redirect with the drive.file scope,
// which can only see files this Client ID made. Data lives in one file: evenfall-data.json
const Drive=(()=>{
const FILE='evenfall-data.json',SCOPE='https://www.googleapis.com/auth/drive.file',API='https://www.googleapis.com/drive/v3/files',UP='https://www.googleapis.com/upload/drive/v3/files';
const K={cid:'ev.clientId',token:'ev.token',file:'ev.fileId',conn:'ev.connected',state:'ev.oauthState',auto:'ev.lastAutoAuth',last:'ev.lastSync',back:'ev.back'};
const ls={get:k=>{try{return localStorage.getItem(k)}catch(e){return null}},set:(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}},del:k=>{try{localStorage.removeItem(k)}catch(e){}}};
const clientId=()=>(ls.get(K.cid)||EVENFALL_CLIENT_ID||ls.get('sf.clientId')||ls.get('sp.clientId')||'').trim();
const redirectUri=()=>location.origin+location.pathname.replace(/index\.html$/,'');
let hook=null,busy=false,again=false,err='',tm;
const token=()=>{try{const t=JSON.parse(ls.get(K.token));if(t&&t.t&&t.exp>Date.now()+6e4)return t.t}catch(e){}return null};
function signIn(silent){const cid=clientId();if(!cid)return;const st=Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('');ls.set(K.state,st);ls.set(K.back,location.hash);
 const p=new URLSearchParams({client_id:cid,redirect_uri:redirectUri(),response_type:'token',scope:SCOPE,include_granted_scopes:'true',state:st});if(silent)p.set('prompt','none');location.href='https://accounts.google.com/o/oauth2/v2/auth?'+p}
// Google comes back with the token after the #. Take it out of the address before the app reads the address.
const came=(()=>{const h=location.hash;if(!/[#&](access_token|error)=/.test(h))return null;const q=new URLSearchParams(h.slice(1)),b=ls.get(K.back)||'';history.replaceState(null,'',location.pathname+location.search+(/^#[a-z]+$/.test(b)?b:''));
 const st=ls.get(K.state);ls.del(K.state);if(!st||q.get('state')!==st)return'state';if(q.get('access_token')){ls.set(K.token,JSON.stringify({t:q.get('access_token'),exp:Date.now()+(+q.get('expires_in')||3600)*1000}));ls.set(K.conn,'1');return'ok'}return q.get('error')||'error'})();
async function g(url,o={}){const t=token();if(!t)throw Error('noauth');const r=await fetch(url,{...o,cache:'no-store',headers:{...o.headers,Authorization:'Bearer '+t}});if(r.status===401){ls.del(K.token);throw Error('noauth')}if(!r.ok)throw Error('http '+r.status);return r}
async function find(){let id=ls.get(K.file);if(id){try{if((await(await g(`${API}/${encodeURIComponent(id)}?fields=id,trashed`)).json()).trashed)id=null}catch(e){if(e.message!=='http 404')throw e;id=null}}
 if(!id){const q=encodeURIComponent(`name='${FILE}' and trashed=false`);id=(await(await g(`${API}?q=${q}&spaces=drive&orderBy=createdTime&fields=files(id)`)).json()).files?.[0]?.id}
 if(id)ls.set(K.file,id);else ls.del(K.file);return id}
const canon=v=>JSON.stringify(v,(k,x)=>x&&typeof x==='object'&&!Array.isArray(x)?Object.fromEntries(Object.entries(x).sort((a,b)=>a[0]<b[0]?-1:1)):x);
async function sync(){if(!hook||!token()){paint();return}if(busy){again=true;return}busy=true;err='';paint();
 try{let id=await find(),old=null;if(id){const t=await(await g(`${API}/${encodeURIComponent(id)}?alt=media`)).text();if(t.trim())try{old=JSON.parse(t)}catch(e){throw Error('bad file')}}
  const now=hook.merge(old);if(!id){id=(await(await g(API,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:FILE,mimeType:'application/json'})})).json()).id;ls.set(K.file,id)}
  if(!old||canon(old)!==canon(now))await g(`${UP}/${encodeURIComponent(id)}?uploadType=media`,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify(now)});ls.set(K.last,Date.now())}
 catch(e){err=e.message==='noauth'?'':e.message==='bad file'?'The data file in your Drive could not be read, so nothing was changed.':e.message==='http 403'?'Google refused access. Connect again and tick the Drive permission.':navigator.onLine===false?'You are offline. It will sync when you are back.':'Could not reach Google Drive. It will try again.'}
 busy=false;paint();if(again){again=false;queue()}}
function queue(){clearTimeout(tm);tm=setTimeout(sync,2500)}
const paint=()=>hook&&hook.paint();
function status(){const l=+ls.get(K.last);if(!clientId())return['off','Not set up'];if(busy)return['ok','Syncing'];if(err)return['warn',err];if(token())return['ok',l?`Synced ${new Date(l).toLocaleString([],{day:'numeric',month:'short',hour:'numeric',minute:'2-digit'})}`:'Connected'];return ls.get(K.conn)==='1'?['warn','Google needs a quick sign-in again']:['off','Not connected']}
function start(h){hook=h;if(came==='ok'){sync();h.note('Google Drive connected')}else if(came==='state')h.note('That sign-in did not match this device. Please connect again.');else if(came==='access_denied')h.note('Google Drive was not connected.');
 else if(!came){if(token())sync();else if(ls.get(K.conn)==='1'&&clientId()&&navigator.onLine!==false&&Date.now()-(+ls.get(K.auto)||0)>3e5){ls.set(K.auto,Date.now());signIn(true);return}}
 document.addEventListener('visibilitychange',()=>{if(token())sync()});addEventListener('online',()=>{if(token())sync()});paint()}
return{start,sync,queue,status,signIn,clientId,redirectUri,FILE,get on(){return!!token()},setId(v){v=v.trim();v?ls.set(K.cid,v):ls.del(K.cid);paint()},off(){const t=token();[K.token,K.conn,K.file,K.last].forEach(ls.del);err='';if(t)fetch('https://oauth2.googleapis.com/revoke?token='+encodeURIComponent(t),{method:'POST',mode:'no-cors'}).catch(()=>{});paint()}}})();
