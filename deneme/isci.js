self.document={createElement:()=>new OffscreenCanvas(1,1)};
class Image{ set src(u){ bit(u).then(b=>{ this.b=b; this.width=b.width; this.height=b.height; this.onload(); },()=>this.onerror&&this.onerror()); } }
{ const P=OffscreenCanvasRenderingContext2D.prototype, d=P.drawImage; P.drawImage=function(i,...a){ return d.call(this,i&&i.b||i,...a); }; }
const SEC={premultiplyAlpha:'none',colorSpaceConversion:'none'};
async function blobAl(u){ let r; try { r=await fetch(u); } catch { await new Promise(k=>setTimeout(k,350)); r=await fetch(u); } if (!r.ok) throw new Error('karo '+r.status); return r.blob(); }
const bit=async u=>createImageBitmap(await blobAl(u),SEC);
/* Mapbox Vector Tile: yalnızca istenen katmanı çözen küçük okuyucu. Çıktı: [{type, props, geom:[[[px,py]..]..]}], extent */
function mvtLayer(buf, want){
  const B=new Uint8Array(buf), dv=new DataView(buf), td=new TextDecoder();
  const rd=p=>{ let r=0,s=1,b; do { b=B[p.i++]; r+=(b&127)*s; s*=128; } while (b>127); return r; };
  const each=(a,z,fn)=>{ const p={i:a}; while (p.i<z) { const t=rd(p), w=t&7, f=t>>>3; if (w===2) { const n=rd(p); fn(f,p.i,p.i+n,w); p.i+=n; } else if (w===0) { const v=rd(p); fn(f,v,0,w); } else { fn(f,p.i,0,w); p.i+=w===5?4:8; } } };
  const pack=(a,z)=>{ const p={i:a}, o=[]; while (p.i<z) o.push(rd(p)); return o; };
  let out=null; each(0,B.length,(f,a,z)=>{ if (f!==3) return; let name='', ext=4096; const keys=[], vals=[], fs=[];
    each(a,z,(g,c,d,w)=>{ if (g===1) name=td.decode(B.subarray(c,d)); else if (g===2) fs.push([c,d]); else if (g===3) keys.push(td.decode(B.subarray(c,d))); else if (g===4) { let v=null; each(c,d,(k,x,y,q)=>{ v=k===1?td.decode(B.subarray(x,y)):k===2?dv.getFloat32(x,true):k===3?dv.getFloat64(x,true):q===0?(k===6?(x%2?-(x+1)/2:x/2):x):v; }); vals.push(v); } else if (g===5&&w===0) ext=c; });
    if (name!==want) return; out={extent:ext, features:fs.map(([c,d])=>{ let type=0, tags=[], ge=[]; each(c,d,(k,x,y,q)=>{ if (k===3&&q===0) type=x; else if (k===2) tags=pack(x,y); else if (k===4) ge=pack(x,y); }); const props={}; for (let i=0;i<tags.length;i+=2) props[keys[tags[i]]]=vals[tags[i+1]];
      const geom=[]; let X=0,Y=0,cur=null; for (let i=0;i<ge.length;) { const c0=ge[i++], id=c0&7, n=c0>>>3; if (id===7) { if (cur) cur.push(cur[0].slice()); continue; } for (let k=0;k<n;k++) { const u=ge[i++], v=ge[i++]; X+=u%2?-(u+1)/2:u/2; Y+=v%2?-(v+1)/2:v/2; if (id===1) { cur=[]; geom.push(cur); } cur.push([X,Y]); } } return {type,props,geom}; })}; });
  return out;
}

let omtTpl=null;
const omt=()=>omtTpl||(omtTpl=fetch('https://tiles.openfreemap.org/planet').then(r=>{ if (!r.ok) throw new Error('osm'); return r.json(); }).then(j=>j.tiles[0]).catch(e=>{ omtTpl=null; throw e; }));
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), lerp=(a,b,t)=>a+(b-a)*t, wrap=a=>{ a=(a+Math.PI)%(2*Math.PI); return a<0?a+Math.PI:a-Math.PI; }, RE=6371000; const ELEV={on:true,cache:new Map(),order:[],maxZ:12}; let decCtx=null;
const mercY=la=>{ la=clamp(la,-1.48,1.48); return (1-Math.log(Math.tan(la)+1/Math.cos(la))/Math.PI)/2; }, mercLat=y=>Math.atan(Math.sinh(Math.PI*(1-2*y)));
async function elevTile(z,x,y){
  const k=z+'/'+x+'/'+y, h=ELEV.cache.get(k); if (h) return h;
  const job=(async () => {
    if (typeof HI!=='undefined'&&HI.hz) { const f=await isle((x+y)&1,{t:'yuk',z,x,y}); job.data=f; return f; }
    const url=`https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${z}/${x}/${y}.png`; const r = await fetch(url).catch(()=>new Promise(k=>setTimeout(k,400)).then(()=>fetch(url))); if (!r.ok) throw new Error('arazi '+r.status);
    const bmp = await createImageBitmap(await r.blob(), {premultiplyAlpha:'none',colorSpaceConversion:'none'});
    if (!decCtx) { const c=document.createElement('canvas'); c.width=c.height=256; decCtx=c.getContext('2d',{willReadFrequently:true}); }
    decCtx.drawImage(bmp,0,0); const d=decCtx.getImageData(0,0,256,256).data, f=new Float32Array(65536);
    for (let i=0;i<65536;i++) { const e=d[i*4]*256+d[i*4+1]+d[i*4+2]/256-32768; f[i]=e<-5?-5:e; }
    job.data=f; return f;
  })();
  ELEV.cache.set(k,job); ELEV.order.push(k); if (ELEV.order.length>90) ELEV.cache.delete(ELEV.order.shift());
  job.catch(() => ELEV.cache.delete(k)); return job;
}
const sampleT = (f,px,py) => { px=clamp(px-.5,0,255); py=clamp(py-.5,0,255); const i=Math.min(254,px|0), j=Math.min(254,py|0), u=px-i, v=py-j, o=j*256+i; return lerp(lerp(f[o],f[o+1],u),lerp(f[o+256],f[o+257],u),v); };
/* ---------- gece ışıkları ----------
   NASA Black Marble parlaklığı (500 m) + OpenStreetMap yol ağı. Yol lambaları yalnızca uydunun ışık gördüğü yerde yanar. */
/* ağır karo işlerini karelere yayar: uçuş takılmasın */
const NEFES={q:[],on:false}; function nefes(){ return new Promise(r=>{ NEFES.q.push(r); if (!NEFES.on) { NEFES.on=true; requestAnimationFrame(nefesTik); } }); }
async function nefesTik(){ const t=performance.now(); while (NEFES.q.length&&performance.now()-t<8) { NEFES.q.shift()(); await null; await null; } if (NEFES.q.length) requestAnimationFrame(nefesTik); else NEFES.on=false; }
const GECE={vt:new Map(),bm:new Map(),say:0,sira:[],hata:0};
const geceSira=f=>new Promise((ok,no)=>{ const git=()=>{ GECE.say++; f().then(ok,no).finally(()=>{ GECE.say--; const s=GECE.sira.pop(); if (s) s(); }); }; if (GECE.say<5) git(); else { GECE.sira.push(git); } });
const geceSakla=(m,k,p,n)=>{ m.set(k,p); if (m.size>n) m.delete(m.keys().next().value); p.catch(()=>m.delete(k)); return p; };
/* Black Marble karosu: yalnız ışıklar, saydam zeminde */
function bulan(A,n,r){ const B=new Float32Array(A.length); for (let k=0;k<2;k++) { for (let j=0;j<n;j++) { const o=j*n; let s=A[o]*r; for (let i=0;i<=r;i++) s+=A[o+i]; for (let i=0;i<n;i++) { B[o+i]=s/(2*r+1); s+=A[o+Math.min(n-1,i+r+1)]-A[o+Math.max(0,i-r)]; } } for (let i=0;i<n;i++) { let s=B[i]*r; for (let j=0;j<=r;j++) s+=B[j*n+i]; for (let j=0;j<n;j++) { A[j*n+i]=s/(2*r+1); s+=B[Math.min(n-1,j+r+1)*n+i]-B[Math.max(0,j-r)*n+i]; } } } return A; }
function geceBm(z,x,y){ const k=z+'/'+x+'/'+y; if (GECE.bm.has(k)) return GECE.bm.get(k); return geceSakla(GECE.bm,k,new Promise((ok,no)=>{ const im=new Image(); im.crossOrigin='anonymous'; im.onload=async()=>{ let E=null; if (z===8&&ELEV.on) E=await Promise.race([elevTile(8,x,y).catch(()=>null),new Promise(r=>setTimeout(r,2500,null))]);
  const c=document.createElement('canvas'); c.width=c.height=256; const g=c.getContext('2d',{willReadFrequently:true}); g.drawImage(im,0,0,256,256); const d=g.getImageData(0,0,256,256), p=d.data, I=new Float32Array(65536);
  for (let i=0;i<65536;i++) { const r=p[i*4], gg=p[i*4+1], b=p[i*4+2]; const v=Math.max(0,Math.min(1,(r*.55+gg*.45-Math.max(26,b*.62))/170)); I[i]=v; const s=Math.pow(v,.72); p[i*4]=255; p[i*4+1]=152+92*v; p[i*4+2]=66+160*v*v; p[i*4+3]=255*Math.min(1,s*1.15); }
  g.putImageData(d,0,0); const J=Float32Array.from(I,(v,i)=>E&&E[i]<-4.8?v*.1:v), Y=bulan(Float32Array.from(J),256,2); for (let i=0;i<65536;i++) { const v=Y[i], s=Math.max(0,v-.03); p[i*4]=255; p[i*4+1]=158+50*v; p[i*4+2]=74+80*v*v; p[i*4+3]=255*Math.min(1,s*1.05); } const bu=document.createElement('canvas'); bu.width=bu.height=256; bu.getContext('2d').putImageData(d,0,0); ok({c,y:bu,I,J}); }; im.onerror=()=>no(new Error('bm')); im.src=`https://tiles.maps.eox.at/wmts/1.0.0/blackmarble_3857/default/g/${z}/${y}/${x}.jpg`; }),90); }
const YOL={motorway:5,trunk:4.4,primary:3.6,secondary:2.8,tertiary:2.2,minor:1.5,service:.8,busway:1.4,raceway:1};
function geceVt(z,x,y){ const k=z+'/'+x+'/'+y; if (GECE.vt.has(k)) return GECE.vt.get(k); return geceSakla(GECE.vt,k,geceSira(async()=>{ const U=await omt(), r=await fetch(U.replace('{z}',z).replace('{x}',x).replace('{y}',y)); if (!r.ok||r.status===204) { if (r.status===404||r.status===204) return {yol:[],bina:[]}; throw new Error('vt'); }
  const b=await r.arrayBuffer(); if (!b.byteLength) return {yol:[],bina:[]}; await nefes(); const L=mvtLayer(b,'transportation'), yol=[]; if (L) for (const f of L.features) { const w=YOL[f.props.class]; if (f.type===2&&w&&f.props.brunnel!=='tunnel') yol.push([w,f.geom]); }
  const B=z===14?mvtLayer(b,'building'):null, bina=[]; if (B) for (const f of B.features) for (const r0 of f.geom) if (r0.length>2) { let X=0,Y=0; for (const q of r0) { X+=q[0]; Y+=q[1]; } bina.push(X/r0.length,Y/r0.length); }
  yol.sort((a,b)=>a[0]-b[0]); return {yol,bina}; }),70); }
async function geceKaro(x,y,z,N=256){
  if (z<2) return null;
  const bz=Math.min(z,8), k=2**(z-bz), bx=Math.floor(x/k), by=Math.floor(y/k), s=256/k, ox=(x-bx*k)*s, oy=(y-by*k)*s; let bm=null; try { bm=await geceBm(bz,bx,by); } catch {}
  const I=(px,py,k)=>{ if (!bm) return .4; const u=Math.max(0,Math.min(254.9,ox+px/N*s)), v=Math.max(0,Math.min(254.9,oy+py/N*s)), i=u|0, j=v|0, fu=u-i, fv=v-j, A=k?bm.J:bm.I; return (A[j*256+i]*(1-fu)+A[j*256+i+1]*fu)*(1-fv)+(A[j*256+256+i]*(1-fu)+A[j*256+257+i]*fu)*fv; };
  let top=0, T=null; if (z>=9) for (const a of [0,.25,.5,.75,1]) for (const b of [0,.25,.5,.75,1]) top=Math.max(top,I(a*N,b*N)); const vz=Math.min(z,14), q=2**(z-vz); if (top>=.012) try { T=await geceVt(vz,Math.floor(x/q),Math.floor(y/q)); } catch {}
  if (!bm&&!T) return null; await nefes(); const c=GECE.c||(GECE.c=document.createElement('canvas')); c.width=c.height=N; const g=c.getContext('2d',{willReadFrequently:true});
  if (bm) { g.globalAlpha=z<=8?1:z===9?.5:z===10?.21:z===11?.18:z===12?.14:.09; g.imageSmoothingQuality='high'; g.drawImage(z<=8?bm.c:bm.y,ox,oy,s,s,0,0,N,N); g.globalAlpha=1; }
  if (!T) return karoVeri(g,N);
  const S=N*q/4096, X0=-(x%q)*N, Y0=-(y%q)*N, big=z>=13; g.globalCompositeOperation='lighter'; g.lineCap='round'; g.lineJoin='round';
  const kova=new Map(); for (const [w,ge] of T.yol) for (const l of ge) { const px=l[0][0]*S+X0, py=l[0][1]*S+Y0, m=l[l.length>>1], mx=m[0]*S+X0, my=m[1]*S+Y0; if (q>1) { let in_=false; for (const p of l) { const a=p[0]*S+X0, b=p[1]*S+Y0; if (a>-60&&b>-60&&a<N+60&&b<N+60) { in_=true; break; } } if (!in_) continue; }
    const v=Math.max(I(px,py),I(mx,my)); let e=Math.min(1,Math.pow(v,.55)*(w>3?1.15:.95)); if (w<2&&v<.02) continue; if (e<.05) continue; const key=w+'|'+Math.ceil(e*5); let P=kova.get(key); if (!P) kova.set(key,P=new Path2D()); l.forEach((p,i)=>i?P.lineTo(p[0]*S+X0,p[1]*S+Y0):P.moveTo(p[0]*S+X0,p[1]*S+Y0)); }
  const zf=2**(z-14), R=N/256;                              // zf: 14. seviyeye göre ölçek
  for (const [key,P] of kova) { const [w,e5]=key.split('|').map(Number), e=e5/5, ana=w>3, ren=ana?'255,196,128':w>2?'255,178,96':'255,166,84';
    if (big) { const lw=Math.max(1,w*1.5*zf)*R; for (const [a,o] of zf>1?[[5.2,.014],[4.2,.02],[3.3,.026],[2.5,.032],[1.8,.04],[1.2,.05],[.7,.06]]:[[4.2,.03],[2.8,.04],[1.6,.08],[.9,.07]]) { g.lineWidth=lw*a; g.strokeStyle=`rgba(${ren},${o*e})`; g.stroke(P); }
      const ara=Math.max(3.2,(ana?5:4.2)*zf)*R; g.setLineDash([0,ara]); g.lineWidth=Math.max(1.15,.95*zf*(ana?1.35:1))*R; g.strokeStyle=`rgba(${ana?'255,226,184':'255,206,146'},${Math.min(1,.95*e)})`; g.stroke(P); g.setLineDash([]); }
    else { const lw=(z>=12?.7:z===11?.5:.4)*(ana?1.35:w>2?1.05:.8)*R, kis=z>=12?1:z===11?.85:z===10?.62:.48; g.lineWidth=lw*4; g.strokeStyle=`rgba(${ren},${.05*e})`; g.stroke(P); g.lineWidth=lw; g.setLineDash([.7*R,(ana?1.1:2.1)*R]); g.strokeStyle=`rgba(${ana?'255,216,166':'255,188,120'},${(ana?.8:.6)*e*kis})`; g.stroke(P); g.setLineDash([]); } }
  if (!big) {                                               // mahalle ışıkları: yolların çevresine serpilmiş noktalar
    const D=[new Path2D(),new Path2D(),new Path2D()], yay=(z===12?5.5:z===11?5:4.2)*R, adim=(z===12?2.6:2.2)*R; let say=0, u=(x*73856093^y*19349663^z*83492791)>>>0; const rs=()=>{ u=(Math.imul(u,1664525)+1013904223)>>>0; return u/4294967296; };
    for (const [w,ge] of T.yol) for (const l of ge) for (let i=1;i<l.length&&say<5200;i++) { const ax=l[i-1][0]*S+X0, ay=l[i-1][1]*S+Y0, dx=l[i][0]*S+X0-ax, dy=l[i][1]*S+Y0-ay, L=Math.hypot(dx,dy); if (L<.01) continue; const v=I(ax,ay); if (v<.015) continue; const n=L/adim*Math.min(1.5,.25+v*1.7); for (let k=Math.floor(n+rs());k>0;k--) { const t=rs(), o=(rs()+rs()-1)*yay*1.5, px=ax+dx*t-dy/L*o, py=ay+dy*t+dx/L*o; if (px<0||py<0||px>N||py>N) continue; const r=(.45+rs()*.5)*R, j=rs()<.12?2:rs()<.5?1:0; D[j].rect(px,py,r*1.3,r*1.3); say++; } }
    const hu=8*R, yog=z===9?5.5:z===10?3.2:z===11?1.5:.5; for (let b=0;b<N;b+=hu) for (let a=0;a<N;a+=hu) { const v=I(a+hu/2,b+hu/2,1); if (v<.1) continue; for (let k=Math.floor(Math.pow(v,1.4)*yog+rs());k>0;k--) { const r=(.4+rs()*.45)*R; D[rs()<.14?2:rs()<.4?1:0].rect(a+rs()*hu,b+rs()*hu,r*1.3,r*1.3); } }
    g.fillStyle='rgba(255,176,98,.42)'; g.fill(D[0]); g.fillStyle='rgba(255,206,146,.62)'; g.fill(D[1]); g.fillStyle='rgba(236,240,255,.75)'; g.fill(D[2]); }
  if (z>=14&&T.bina.length) { const r=Math.max(.8,.75*zf)*R; for (let i=0;i<T.bina.length;i+=2) { const h=(Math.imul(T.bina[i]*31+T.bina[i+1]*17|0,2654435761)>>>0)/4294967296; if (h>.42) continue; const a=T.bina[i]*S+X0, b=T.bina[i+1]*S+Y0; if (a<-4||b<-4||a>N+4||b>N+4) continue; const e=Math.pow(I(a,b),.5); g.fillStyle=h<.08?`rgba(214,230,255,${.75*e})`:`rgba(255,${200+h*60|0},${130+h*120|0},${.62*e})`; g.fillRect(a-r/2,b-r/2,r,r); } }
  return karoVeri(g,N);
}

/* Cesium katmanı: karo pikselleri dizi olarak verilir, telefonda tuval belleği birikmez */
const KARO0={width:1,height:1,arrayBufferView:new Uint8Array(4)}, karoVeri=(g,N)=>({width:N,height:N,arrayBufferView:new Uint8Array(g.getImageData(0,0,N,N).data.buffer)});
/* ---------- simge yapılar: asma köprüler ve Eyfel Kulesi ----------
   Yer ve doğrultu uydu görüntüsünden ve OpenStreetMap'ten ölçüldü. m: kule orta noktası (doğu, kuzey metre; merkeze göre) */
const KOPRU=[
 {ad:'15 Temmuz',o:[41.0455,29.034],u:[.6188,-.7856],a:1,l:26,L:1074,T:165,d:64,w:33,s:[240,225],c:[206,210,212],k:[92,120,255],ask:0},
 {ad:'Fatih Sultan Mehmet',o:[41.0911,29.0613],u:[.9981,.061],a:10,l:21.5,L:1090,T:169,d:64,w:36,s:[200,200],c:[198,204,208],k:[120,150,255],ask:0},
 {ad:'Yavuz Sultan Selim',o:[41.2028,29.1117],u:[.8553,-.5181],a:-100,l:30,L:1408,T:322,d:74,w:58,s:[378,378],c:[216,216,210],k:[255,236,200],ask:1,egik:1},
 {ad:'Golden Gate',o:[37.8199,-122.4783],u:[.0922,-.9957],a:14,l:-24.5,L:1280,T:227,d:70,w:27,s:[343,343],c:[190,72,54],k:[255,190,120],ask:1},
 {ad:'1915 Çanakkale',o:[40.341,26.636],u:[.8347,-.5508],a:138,l:-85.5,L:2023,T:318,d:74,w:45,s:[600,600],c:[200,62,56],k:[255,170,150],ask:1},
 {ad:'Osmangazi',o:[40.7557,29.515],u:[.1226,.9925],a:-95,l:-81,L:1550,T:252,d:66,w:36,s:[560,560],c:[214,216,214],k:[200,220,255],ask:1},
 {ad:'25 de Abril',o:[38.6896,-9.1771],u:[.1704,-.9854],a:10,l:3,L:1013,T:190,d:71,w:24,s:[480,480],c:[184,74,60],k:[255,190,130],ask:1},
 {ad:'Akashi Kaikyō',o:[34.6169,135.0217],u:[.5775,.8164],a:-55,l:38,L:1991,T:298,d:70,w:36,s:[600,600],c:[170,188,182],k:[190,230,220],ask:1}];
for (const k of KOPRU) { const e=k.a*k.u[0]-k.l*k.u[1], n=k.a*k.u[1]+k.l*k.u[0], la=k.o[0]*Math.PI/180; k.la=la+n/6367000; k.lo=k.o[1]*Math.PI/180+e/(6378137*Math.cos(la)); }
function kopruSil(x,y,z){ if (z<12) return null; const n=2**z, la=mercLat((y+.5)/n), lo=((x+.5)/n*2-1)*Math.PI, w=2*Math.PI*RE*Math.cos(la)/n; for (const k of KOPRU) { const e=wrap(lo-k.lo)*Math.cos(la)*RE, m=(la-k.la)*RE, s=e*k.u[0]+m*k.u[1], l=-e*k.u[1]+m*k.u[0]; if (Math.abs(s)<k.L/2+Math.max(...k.s)+w&&Math.abs(l)<110+w) { const q=w/256, hw=k.w/2+(k.T>240?62:38), hs=k.L/2+Math.max(...k.s); return (i,j)=>{ const a=e+(i-128)*q, b=m-(j-128)*q, s1=a*k.u[0]+b*k.u[1], l1=Math.abs(-a*k.u[1]+b*k.u[0]); if (Math.abs(s1)>hs||l1>hw+22) return 0; return l1<hw?1:1-(l1-hw)/22; }; } } return null; }
async function denizMaske(x,y,z){                // deniz olabilecek yerler; kara karosunda null
  if (!ELEV.on||z<3) return null; const ez=Math.min(ELEV.maxZ,Math.max(0,z-2)), k=2**(z-ez), w=256/k, ox=(x%k)*w, oy=(y%k)*w;
  const f=await Promise.race([elevTile(ez,Math.floor(x/k),Math.floor(y/k)).catch(()=>null),new Promise(r=>setTimeout(r,3500,null))]); if (!f) return null;
  const n=65, M=new Float32Array(n*n), M2=new Float32Array(n*n); let top=0; for (let j=0;j<n;j++) for (let i=0;i<n;i++) { const e=sampleT(f,ox+i/(n-1)*w,oy+j/(n-1)*w), m=e<=.6?1:e>=3.4?0:(3.4-e)/2.8; M[j*n+i]=m; M2[j*n+i]=e<=7?1:e>=16?0:(16-e)/9; top+=m; } return top<6?null:{M,M2,n};
}
function denizPix(d,{M,M2,n},S,x,y,z){           // S: katmanın ham renk uzayında deniz rengi
  const h=(n-1)/256, kp=kopruSil(x,y,z), K=S.slice(); if (kp) { let t=0, a=[0,0,0]; for (let j=4;j<256;j+=8) for (let i=4;i<256;i+=8) { if (kp(i,j)>0||M[q0(j*h|0,i*h|0,n)]<.95) continue; const p=(j*256+i)*4, R=d[p],G=d[p+1],B=d[p+2], L=R*.3+G*.6+B*.1; if (L>95) continue; const q=.8*Math.max(0,Math.min(1,(B*1.15+13-Math.max(R,G*.92))/14))*(L<45?1:(105-L)/60); a[0]+=R+(S[0]-R)*q; a[1]+=G+(S[1]-G)*q; a[2]+=B+(S[2]-B)*q; t++; } if (t>12) for (let c=0;c<3;c++) K[c]=a[c]/t; } for (let j=0,p=0;j<256;j++) { const v=j*h, a=v|0, fv=v-a; for (let i=0;i<256;i++,p+=4) { const u=i*h, b=u|0, fu=u-b, q=a*n+b, w2=(M2[q]*(1-fu)+M2[q+1]*fu)*(1-fv)+(M2[q+n]*(1-fu)+M2[q+n+1]*fu)*fv; if (w2<.05) continue;
    if (kp) { const q=kp(i,j)*Math.min(1,((M[q0(a,b,n)]+M[q0(a,b,n)+n+1])/2)*1.5); if (q>.02) { const g=((i*73856093^j*19349663)>>>0)%7-3; d[p]+=(K[0]+g-d[p])*q; d[p+1]+=(K[1]+g-d[p+1])*q; d[p+2]+=(K[2]+g-d[p+2])*q; continue; } }
    const R=d[p], G=d[p+1], B=d[p+2], su=(B*1.15+13-Math.max(R,G*.92))/14; if (su<=0) continue; const L=R*.3+G*.6+B*.1; if (L>105) continue; const m=Math.max((M[q]*(1-fu)+M[q+1]*fu)*(1-fv)+(M[q+n]*(1-fu)+M[q+n+1]*fu)*fv,L<40?w2*Math.min(1,(40-L)/16):0); if (m<.05) continue; const t=.8*m*Math.min(1,su)*(L<45?1:(105-L)/60); d[p]=R+(S[0]-R)*t; d[p+1]=G+(S[1]-G)*t; d[p+2]=B+(S[2]-B)*t; } }
  return {width:256,height:256,arrayBufferView:new Uint8Array(d.buffer)};
}
const q0=(a,b,n)=>a*n+b;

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
