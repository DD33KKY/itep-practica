/* generado por build_app.py (PATH-1: red primero con caida a cache; cache primero solo para audio e iconos) */
const V='itep-iphone-507a39838c';
const ARCH=["./", "index.html", "app.js", "juego.js", "gen.js", "datos.js", "contenido.js", "style.css", "manifest.webmanifest", "icon-180.png", "icon-512.png", "audio/d01.mp3", "audio/d02.mp3", "audio/d03.mp3", "audio/d04.mp3", "audio/d05.mp3", "audio/d06.mp3", "audio/d07.mp3", "audio/d08.mp3", "audio/d09.mp3", "audio/d10.mp3"];
const ESPERA=3000;
const RED=/(^|\/)(index\.html|app\.js|juego\.js|gen\.js|datos\.js|contenido\.js|style\.css|sw\.js|manifest\.webmanifest)$/;
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>Promise.all(ARCH.map(u=>c.add(new Request(u,{cache:'reload'}))))).then(()=>self.skipWaiting()))});
self.addEventListener('message',e=>{if(e.data==='SKIP')self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V&&x.indexOf('itep-iphone-')===0).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
function guardar(e,req,r){if(r&&r.ok&&r.status===200){const c=r.clone();e.waitUntil(caches.open(V).then(ch=>ch.put(req,c)).catch(()=>{}))}}
function redPrimero(e){
  const req=e.request;
  return new Promise(ok=>{
    let listo=false;
    const dar=r=>{if(!listo&&r){listo=true;ok(r)}};
    const cache=()=>caches.match(req,{ignoreSearch:true});
    const t=setTimeout(()=>{cache().then(dar)},ESPERA);
    fetch(req,{cache:'no-store'}).then(r=>{clearTimeout(t);if(r.ok){guardar(e,req,r);dar(r)}else cache().then(c=>{dar(c||r)})}).catch(()=>{clearTimeout(t);cache().then(c=>{dar(c||Response.error())})});
  });
}
function cachePrimero(e){
  return caches.match(e.request,{ignoreSearch:true}).then(r=>r||fetch(e.request).then(x=>{guardar(e,e.request,x);return x}));
}
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  const u=new URL(e.request.url);
  if(u.origin!==location.origin)return;
  e.respondWith(RED.test(u.pathname)||/\/$/.test(u.pathname)?redPrimero(e):cachePrimero(e));
});
