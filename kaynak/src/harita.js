/* ---------- arka plan işçileri ----------
   Karo çözme, deniz düzeltme, yükseklik, gece ışıkları ve çatı görüntüsü burada hazırlanır; uçuş akıcı kalır. Engelliyse ana akışa dönülür. */
const HI={w:[],bek:new Map(),id:0,hz:null,karo:0,gece:0,bmp:false};
function isle(i,m,tr){ return new Promise((ok,no)=>{ const id=++HI.id, z=setTimeout(()=>{ if (HI.bek.delete(id)) no(new Error('zaman')); },25000); HI.bek.set(id,{ok:v=>{ clearTimeout(z); ok(v); },no:e=>{ clearTimeout(z); no(e); }}); HI.w[i].postMessage(Object.assign(m,{id,el:ELEV.on}),tr||[]); }); }
function isciKur(){
  return new Promise(r=>{ let n=0, bit=0; const son=v=>{ if (bit++) return; HI.hz=v; if (!v) { for (const w of HI.w) w.terminate(); HI.w=[]; for (const b of HI.bek.values()) b.no(new Error('isci')); HI.bek.clear(); } r(v); };
    try { if (typeof OffscreenCanvas==='undefined'||typeof createImageBitmap==='undefined'||window.LOCAL_TILES) throw 0; const u=URL.createObjectURL(new Blob([ISCI_KOD],{type:'text/javascript'})); for (let i=0;i<2;i++) { const w=new Worker(u); w.onerror=e=>{ e.preventDefault&&e.preventDefault(); if (!bit) son(false); }; w.onmessage=e=>{ const d=e.data; if (d.hazir!==undefined) { if (!d.hazir) return son(false); if (++n===2) son(true); return; } const b=HI.bek.get(d.id); if (!b) return; HI.bek.delete(d.id); d.hata?b.no(new Error(d.hata)):b.ok(d.r); }; HI.w.push(w); } setTimeout(()=>son(false),5000); } catch { son(false); } });
}
/* arazi örgüsü: Cesium'un kendi işçisi çalışıyorsa ona bırak */
function araziIsci(HT,asil,merc){
  try { const t=new C.HeightmapTerrainData({buffer:new Float32Array(4096),width:64,height:64}), p=asil.call(t,{tilingScheme:merc,x:1,y:1,level:2,throttle:false}); Promise.race([p,new Promise(r=>setTimeout(r,8000,null))]).then(m=>{ if (m&&m.vertices&&m.vertices.length) { HT.createMesh=asil; HI.arazi=true; } },()=>{}); } catch {}
}
