self.document={createElement:()=>new OffscreenCanvas(1,1)};
class Image{ set src(u){ bit(u).then(b=>{ this.b=b; this.width=b.width; this.height=b.height; this.onload(); },()=>this.onerror&&this.onerror()); } }
{ const P=OffscreenCanvasRenderingContext2D.prototype, d=P.drawImage; P.drawImage=function(i,...a){ return d.call(this,i&&i.b||i,...a); }; }
const SEC={premultiplyAlpha:'none',colorSpaceConversion:'none'};
async function blobAl(u){ let r; try { r=await fetch(u); } catch { await new Promise(k=>setTimeout(k,350)); r=await fetch(u); } if (!r.ok) throw new Error('karo '+r.status); return r.blob(); }
const bit=async u=>createImageBitmap(await blobAl(u),SEC);
/*ORTAK*/
nefes=()=>Promise.resolve();
let kc=null; function oku(b,w,h){ const c=kc||(kc=new OffscreenCanvas(256,256)); const g=c.g||(c.g=c.getContext('2d',{willReadFrequently:true})); g.clearRect(0,0,256,256); g.drawImage(b,0,0,256,256); return g.getImageData(0,0,256,256).data; }
const ISL={
  async karo(m){ const [bl,q]=await Promise.all([blobAl(m.u),m.S?denizMaske(m.x,m.y,m.z).catch(()=>null):null]); if (!q&&m.bmp) { const b=await createImageBitmap(bl,{...SEC,imageOrientation:'flipY'}); return [b,[b]]; }
    const b=await createImageBitmap(bl,SEC), d=oku(b); b.close(); const r=q?denizPix(d,q,m.S,m.x,m.y,m.z):{width:256,height:256,arrayBufferView:new Uint8Array(d.buffer)}; return [r,[r.arrayBufferView.buffer]]; },
  async gece(m){ const r=await geceKaro(m.x,m.y,m.z); return r?[r,[r.arrayBufferView.buffer]]:[null,[]]; },
  async yuk(m){ const f=await elevTile(m.z,m.x,m.y), g=new Float32Array(f); return [g,[g.buffer]]; },
  async uydu(m){ const n=2**m.kat, N=m.s2?256:256*n, c=new OffscreenCanvas(N,N), g=c.getContext('2d'); g.setTransform(1,0,0,-1,0,N); const al=u=>bit(u).catch(()=>null), a=await al(m.u0); if (a) { g.drawImage(a,0,0,N,N); a.close(); } if (!m.s2) await Promise.all(m.u.map(async(u,k)=>{ const b=await al(u); if (b) { g.drawImage(b,k%n*256,(k/n|0)*256,256,256); b.close(); } }));
    const k=new OffscreenCanvas(256,256), h=k.getContext('2d',{willReadFrequently:true}); h.setTransform(1,0,0,-1,0,256); h.drawImage(c,0,0,256,256); const rgb=h.getImageData(0,0,256,256).data, b=c.transferToImageBitmap(); return [{bmp:b,rgb},[b,rgb.buffer]]; } };
onmessage=async e=>{ const m=e.data; ELEV.on=m.el; try { const [r,t]=await ISL[m.t](m); postMessage({id:m.id,r},t); } catch (x) { postMessage({id:m.id,hata:String(x&&x.message||x)}); } };
try { const c=new OffscreenCanvas(2,2).getContext('2d'); c.fillRect(0,0,1,1); c.getImageData(0,0,1,1); new Path2D('M0 0L1 1'); postMessage({hazir:true}); } catch { postMessage({hazir:false}); }
