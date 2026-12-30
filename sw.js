// Network first, so updates arrive at once; the saved copy is used when offline.
const C='kathputli-1',F=['./','index.html','app.js','draw.js','templates.js','mp4-muxer.js','manifest.webmanifest','icon-192.png'];
addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(F)));skipWaiting()});
addEventListener('activate',e=>e.waitUntil(clients.claim()));
addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||!(u.origin===location.origin||/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)))return;
 e.respondWith(fetch(e.request).then(r=>{if(r.ok){const k=r.clone();caches.open(C).then(c=>c.put(e.request,k))}return r}).catch(async()=>await caches.match(e.request,{ignoreSearch:true})||Response.error()))});
