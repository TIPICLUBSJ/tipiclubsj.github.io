const CACHE='tipiclub-v1';
const BASE=['./','./index.html','./manifest.webmanifest','./icono-192.png','./icono-512.png'];

self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(BASE)).catch(()=>{}));self.skipWaiting()});
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));

function abrirCola(){return new Promise((ok,mal)=>{const r=indexedDB.open('carpitas_compartido',1);r.onupgradeneeded=()=>r.result.createObjectStore('cola',{autoIncrement:true});r.onsuccess=()=>ok(r.result);r.onerror=()=>mal(r.error)})}

self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method==='POST'&&u.pathname.endsWith('/compartir')){
    e.respondWith((async()=>{
      const fd=await e.request.formData();
      const archivos=fd.getAll('archivos').filter(f=>f&&typeof f==='object');
      const texto=[fd.get('titulo'),fd.get('texto')].filter(Boolean).join('\n');
      const db=await abrirCola();
      await new Promise((ok,mal)=>{const tx=db.transaction('cola','readwrite');tx.objectStore('cola').add({archivos,texto,t:Date.now()});tx.oncomplete=ok;tx.onerror=()=>mal(tx.error)});
      return Response.redirect(new URL('./?compartido=1',self.registration.scope).href,303);
    })());
    return;
  }
  if(e.request.method!=='GET'||u.origin!==location.origin)return;
  e.respondWith(fetch(e.request).then(r=>{const c=r.clone();caches.open(CACHE).then(k=>k.put(e.request,c));return r}).catch(()=>caches.match(e.request).then(r=>r||caches.match('./index.html'))));
});
