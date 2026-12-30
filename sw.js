// Network first, so updates arrive at once; the saved copy is used when offline.
const C='kathputli-9',F=['./','index.html','app.js','limits.js','topics.js','ideas.js','wizard.js','tts-worker.js','draw.js','templates.js','mp4-muxer.js','manifest.webmanifest','icon-192.png'];
// These headers let the voice use several processor cores (Chrome, Edge).
const fast=r=>{if(!r||r.type==='opaque'||!r.url.startsWith(location.origin))return r;const h=new Headers(r.headers);h.set('Cross-Origin-Opener-Policy','same-origin');h.set('Cross-Origin-Embedder-Policy','credentialless');return new Response(r.body,{status:r.status,statusText:r.statusText,headers:h})};
addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(F)));skipWaiting()});
addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k!==C&&k!=='kathputli-voice')await caches.delete(k);await clients.claim()})()));
addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||!(u.origin===location.origin||/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)))return;
 e.respondWith(fetch(e.request).then(r=>{if(r.ok){const k=r.clone();caches.open(C).then(c=>c.put(e.request,k))}return fast(r)}).catch(async()=>fast(await caches.match(e.request,{ignoreSearch:true}))||Response.error()))});
