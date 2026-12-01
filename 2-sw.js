const V='eflarr-v6.4-extracts-20261201';
const CORE=['./','index.html','manifest.json','icon-192.png','icon-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(CORE)).then(()=>self.skipWaiting()));});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',e=>{
  const r=e.request;
  if(r.method!=='GET')return;
  const u=new URL(r.url);
  if(u.origin!==location.origin)return;
  // Pages: network first (so a new version and email links always get the newest app), cache only when offline.
  if(r.mode==='navigate'){
    e.respondWith((async()=>{
      const c=await caches.open(V);
      try{
        const res=await Promise.race([fetch(r),new Promise((_,rej)=>setTimeout(()=>rej(new Error('slow')),6000))]);
        if(res&&res.ok){c.put('index.html',res.clone());return res;}
        throw new Error('bad');
      }catch(err){
        const idx=await c.match('index.html');
        if(idx)return idx;
        return new Response('offline',{status:503});
      }
    })());
    return;
  }
  // Other files: cache first, refresh in background.
  e.respondWith(caches.open(V).then(async c=>{
    const hit=await c.match(r,{ignoreSearch:true});
    const net=fetch(r).then(res=>{if(res&&res.ok)c.put(r,res.clone());return res;}).catch(()=>null);
    if(hit){e.waitUntil(net);return hit;}
    const res=await net;
    return res||new Response('offline',{status:503});
  }));
});
