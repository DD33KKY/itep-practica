/* generado por build_app.py */
const V='itep-iphone-2e083a244d';
const ARCH=["./", "index.html", "app.js", "juego.js", "gen.js", "datos.js", "contenido.js", "style.css", "manifest.webmanifest", "icon-180.png", "icon-512.png", "audio/d01.mp3", "audio/d02.mp3", "audio/d03.mp3", "audio/d04.mp3", "audio/d05.mp3", "audio/d06.mp3", "audio/d07.mp3", "audio/d08.mp3", "audio/d09.mp3", "audio/d10.mp3"];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>Promise.all(ARCH.map(u=>c.add(new Request(u,{cache:'reload'}))))))});
self.addEventListener('message',e=>{if(e.data==='SKIP')self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V&&x.indexOf('itep-iphone-')===0).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(r=>r||fetch(e.request)))});
