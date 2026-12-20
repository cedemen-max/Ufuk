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
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), lerp=(a,b,t)=>a+(b-a)*t, smooth=(a,b,x)=>{ const t=clamp((x-a)/(b-a),0,1); return t*t*(3-2*t); }, wrap=a=>{ a=(a+Math.PI)%(2*Math.PI); return a<0?a+Math.PI:a-Math.PI; }, RE=6371008, D2R=Math.PI/180, FLAT=[], shown=[], opt={img:'oto'}; const ELEV={on:true,cache:new Map(),order:[],maxZ:12}; let decCtx=null;
const mercY=la=>{ la=clamp(la,-1.48,1.48); return (1-Math.log(Math.tan(la)+1/Math.cos(la))/Math.PI)/2; }, mercLat=y=>Math.atan(Math.sinh(Math.PI*(1-2*y)));
async function elevTile(z,x,y){
  const k=z+'/'+x+'/'+y, h=ELEV.cache.get(k); if (h) return h;
  const job=(async () => {
    const url=`https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${z}/${x}/${y}.png`; const r = await fetch(url).catch(()=>new Promise(k=>setTimeout(k,400)).then(()=>fetch(url))); if (!r.ok) throw new Error('arazi '+r.status);
    const bmp = await createImageBitmap(await r.blob(), {premultiplyAlpha:'none',colorSpaceConversion:'none'});
    if (!decCtx) { const c=document.createElement('canvas'); c.width=c.height=256; decCtx=c.getContext('2d',{willReadFrequently:true}); }
    decCtx.drawImage(bmp,0,0); const d=decCtx.getImageData(0,0,256,256).data, f=new Float32Array(65536);
    for (let i=0;i<65536;i++) { const e=d[i*4]*256+d[i*4+1]+d[i*4+2]/256-32768; f[i]=e<-5?-5:e; }
    job.data=f; return f;
  })();
  ELEV.cache.set(k,job); ELEV.order.push(k); if (ELEV.order.length>320) ELEV.cache.delete(ELEV.order.shift());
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
function ozelKatman(max,kredi,f){ return {tileWidth:256,tileHeight:256,minimumLevel:0,maximumLevel:max,tilingScheme:new C.WebMercatorTilingScheme(),rectangle:new C.WebMercatorTilingScheme().rectangle,tileDiscardPolicy:undefined,errorEvent:new C.Event(),credit:new C.Credit(kredi,true),proxy:undefined,hasAlphaChannel:true,ready:true,getTileCredits(){},pickFeatures(){},requestImage:f}; }
const geceKatman=()=>ozelKatman(17,'NASA Black Marble, © OpenStreetMap',(x,y,z)=>geceKaro(x,y,z).then(c=>c||KARO0,()=>KARO0));
const duzKatman=(r,g,b)=>ozelKatman(0,'',()=>Promise.resolve({width:1,height:1,arrayBufferView:new Uint8Array([r,g,b,255])}));
/* ---------- yeryüzü ----------
   Uydu karolarındaki siyah ve lekeli deniz kareleri düzeltilir, deniz güneşi yansıtır. */
const YER={c:null,g:null};
function karoOku(im){ const c=YER.c||(YER.c=document.createElement('canvas')); if (c.width!==256) { c.width=c.height=256; } const g=YER.g||(YER.g=c.getContext('2d',{willReadFrequently:true})); g.setTransform(1,0,0,1,0,0); if (typeof ImageBitmap!=='undefined'&&im instanceof ImageBitmap) g.setTransform(1,0,0,-1,0,256); g.drawImage(im,0,0,256,256); return g.getImageData(0,0,256,256).data; }
async function denizDuzelt(im,x,y,z,S){          // S: katmanın ham renk uzayında deniz rengi
  if (!ELEV.on||z<3||!im||!(im.width>1)) return im; const ez=Math.min(ELEV.maxZ,Math.max(0,z-2)), k=2**(z-ez), w=256/k, ox=(x%k)*w, oy=(y%k)*w;
  const f=await Promise.race([elevTile(ez,Math.floor(x/k),Math.floor(y/k)).catch(()=>null),new Promise(r=>setTimeout(r,3500,null))]); if (!f) return im;
  const n=65, M=new Float32Array(n*n), M2=new Float32Array(n*n); let top=0; for (let j=0;j<n;j++) for (let i=0;i<n;i++) { const e=sampleT(f,ox+i/(n-1)*w,oy+j/(n-1)*w), m=e<=.6?1:e>=3.4?0:(3.4-e)/2.8; M[j*n+i]=m; M2[j*n+i]=e<=7?1:e>=16?0:(16-e)/9; top+=m; } if (top<6) return im; await nefes();
  const d=karoOku(im), h=(n-1)/256, kp=kopruSil(x,y,z), K=S.slice(); if (kp) { let t=0, a=[0,0,0]; for (let j=4;j<256;j+=8) for (let i=4;i<256;i+=8) { if (kp(i,j)>0||M[q0(j*h|0,i*h|0,n)]<.95) continue; const p=(j*256+i)*4, R=d[p],G=d[p+1],B=d[p+2], L=R*.3+G*.6+B*.1; if (L>95) continue; const q=.8*Math.max(0,Math.min(1,(B*1.15+13-Math.max(R,G*.92))/14))*(L<45?1:(105-L)/60); a[0]+=R+(S[0]-R)*q; a[1]+=G+(S[1]-G)*q; a[2]+=B+(S[2]-B)*q; t++; } if (t>12) for (let c=0;c<3;c++) K[c]=a[c]/t; } for (let j=0,p=0;j<256;j++) { const v=j*h, a=v|0, fv=v-a; for (let i=0;i<256;i++,p+=4) { const u=i*h, b=u|0, fu=u-b, q=a*n+b, w2=(M2[q]*(1-fu)+M2[q+1]*fu)*(1-fv)+(M2[q+n]*(1-fu)+M2[q+n+1]*fu)*fv; if (w2<.05) continue;
    if (kp) { const q=kp(i,j)*Math.min(1,((M[q0(a,b,n)]+M[q0(a,b,n)+n+1])/2)*1.5); if (q>.02) { const g=((i*73856093^j*19349663)>>>0)%7-3; d[p]+=(K[0]+g-d[p])*q; d[p+1]+=(K[1]+g-d[p+1])*q; d[p+2]+=(K[2]+g-d[p+2])*q; continue; } }
    const R=d[p], G=d[p+1], B=d[p+2], su=(B*1.15+13-Math.max(R,G*.92))/14; if (su<=0) continue; const L=R*.3+G*.6+B*.1; if (L>105) continue; const m=Math.max((M[q]*(1-fu)+M[q+1]*fu)*(1-fv)+(M[q+n]*(1-fu)+M[q+n+1]*fu)*fv,L<40?w2*Math.min(1,(40-L)/16):0); if (m<.05) continue; const t=.8*m*Math.min(1,su)*(L<45?1:(105-L)/60); d[p]=R+(S[0]-R)*t; d[p+1]=G+(S[1]-G)*t; d[p+2]=B+(S[2]-B)*t; } }
  return {width:256,height:256,arrayBufferView:new Uint8Array(d)};
}
const q0=(a,b,n)=>a*n+b;
function denizli(prov,S){ const f=prov.requestImage; prov.requestImage=function(x,y,z,r){ const p=f.call(this,x,y,z,r); return p&&p.then(im=>denizDuzelt(im,x,y,z,S).catch(()=>im)); }; return prov; }
/* arazi + su maskesi */
function araziKur(merc){
  const N=64, tp=new C.CustomHeightmapTerrainProvider({width:N,height:N,tilingScheme:merc,callback:elevGrid}); Object.defineProperty(tp,'hasWaterMask',{get:()=>true});
  tp.requestTileGeometry=(x,y,z)=>elevGrid(x,y,z).then(b=>{ const m=b.su; return new C.HeightmapTerrainData({buffer:b,width:N,height:N,waterMask:m||new Uint8Array([0])}); }); return tp;
}
const SU_GLSL=`
float suOktav(float per,float d){ return 1.0-smoothstep(per*6.0,per*34.0,d); }
vec4 computeWaterColor(vec3 p, vec2 tc, mat3 enu, vec4 img, float m, float fade)
{
    float d=length(p); float uzak=1.0-smoothstep(2.0e5,6.0e5,d); float gun=smoothstep(.55,1.7,max(czm_lightColorHdr.r,czm_lightColorHdr.b));
    if (uzak*gun<=0.0) return img;
    #ifndef SHOW_OCEAN_WAVES
    return img;
#else
    vec3 c=img.rgb; float L=dot(c,vec3(.3,.6,.1));
    float su=m*smoothstep(-.02,.05,c.b*1.1+.05-max(c.r,c.g*.92))*(1.0-smoothstep(.32,.6,L)); if (su<.01) return img;
    vec3 w=czm_encodedCameraPositionMCLow+(czm_inverseViewRotation*p); vec3 nm=czm_inverseViewRotation*enu[2]; vec3 a=abs(nm);
    vec2 uv=a.z>a.x&&a.z>a.y?w.xy:(a.x>a.y?w.yz:w.zx); float t=czm_frameNumber/60.0; vec2 n=vec2(0.0); float s=0.0;
    float o=suOktav(40.0,d); if (o>0.0) { n+=o*.9*(texture(u_oceanNormalMap,uv/64.0+t*vec2(.028,.016)).xy*2.0-1.0); s+=o; }
    o=suOktav(260.0,d); if (o>0.0) { n+=o*.8*(texture(u_oceanNormalMap,uv.yx/512.0+t*vec2(-.005,.008)).xy*2.0-1.0); s+=o; }
    o=suOktav(2200.0,d); n+=o*.55*(texture(u_oceanNormalMap,uv/4096.0+t*vec2(.0012,-.0009)).xy*2.0-1.0);
    vec3 N=normalize(enu*normalize(vec3(n*.16,1.0))); vec3 V=-p/d; vec3 up=enu[2]; float nv=max(dot(N,V),0.0);
    float fr=.02+.98*pow(1.0-nv,5.0); vec3 gok=mix(vec3(.62,.73,.83),vec3(.30,.47,.68),clamp(dot(reflect(-V,N),up)*1.6,0.0,1.0))*mix(vec3(1.0),czm_lightColor,.6);
    vec3 S=normalize(czm_lightDirectionEC-up*dot(czm_lightDirectionEC,up)*.38); float rv=max(dot(reflect(-S,N),V),0.0);
    float pul=pow(rv,260.0)*1.5+pow(rv,34.0)*.22;
    vec3 r=mix(c,gok,min(.62,fr*.85))+czm_lightColor*pul+vec3(n.x+n.y)*.018*c.b*4.0;
    return vec4(mix(c,r,su*uzak*gun),img.a);
#endif
}
`;
function suKur(globe){                           // Cesium su gölgelendiricisinin yerine uydu görüntüsünü koruyan sürüm
  try { const src=globe._surfaceShaderSet.baseFragmentShaderSource.sources, i=src.length-1, g=src[i], k=g.indexOf('float waveFade(float'), a=k<0?-1:g.lastIndexOf('#ifdef SHOW_REFLECTIVE_OCEAN',k); if (a<0) throw 0;
    src[i]=g.slice(0,a)+'#ifdef SHOW_REFLECTIVE_OCEAN\n'+SU_GLSL+'\n#endif\n'; globe.oceanNormalMapUrl=DALGA; globe.showWaterEffect=true; } catch { globe.showWaterEffect=false; }
}
/* earcut 3.0.2 (c) Mapbox, ISC lisansı */
function kulakKes(){function e(e,n,t,x,r){let i;if(r===function(e,n,t,x){let r=0;for(let i=n,u=t-x;i<t;i+=x)r+=(e[u]-e[i])*(e[i+1]+e[u+1]),u=i;return r}(e,n,t,x)>0)for(let r=n;r<t;r+=x)i=z(r/x|0,e[r],e[r+1],i);else for(let r=t-x;r>=n;r-=x)i=z(r/x|0,e[r],e[r+1],i);return i&&Z(i,i.next)&&(g(i),i=i.next),i}function n(e,n){if(!e)return e;n||(n=e);let t,x=e;do{if(t=!1,x.steiner||!Z(x,x.next)&&0!==s(x.prev,x,x.next))x=x.next;else{if(g(x),x=n=x.prev,x===x.next)break;t=!0}}while(t||x!==n);return n}function t(e,o,f,l,c,p,v){if(!e)return;!v&&p&&function(e,n,t,x){let r=e;do{0===r.z&&(r.z=y(r.x,r.y,n,t,x)),r.prevZ=r.prev,r.nextZ=r.next,r=r.next}while(r!==e);r.prevZ.nextZ=null,r.prevZ=null,function(e){let n,t=1;do{let x,r=e;e=null;let i=null;for(n=0;r;){n++;let u=r,o=0;for(let e=0;e<t&&(o++,u=u.nextZ,u);e++);let f=t;for(;o>0||f>0&&u;)0!==o&&(0===f||!u||r.z<=u.z)?(x=r,r=r.nextZ,o--):(x=u,u=u.nextZ,f--),i?i.nextZ=x:e=x,x.prevZ=i,i=x;r=u}i.nextZ=null,t*=2}while(n>1)}(r)}(e,l,c,p);let h=e;for(;e.prev!==e.next;){const y=e.prev,s=e.next;if(p?r(e,l,c,p):x(e))o.push(y.i,e.i,s.i),g(e),e=s.next,h=s.next;else if((e=s)===h){v?1===v?t(e=i(n(e),o),o,f,l,c,p,2):2===v&&u(e,o,f,l,c,p):t(n(e),o,f,l,c,p,1);break}}}function x(e){const n=e.prev,t=e,x=e.next;if(s(n,t,x)>=0)return!1;const r=n.x,i=t.x,u=x.x,o=n.y,f=t.y,l=x.y,y=Math.min(r,i,u),c=Math.min(o,f,l),p=Math.max(r,i,u),h=Math.max(o,f,l);let Z=x.next;for(;Z!==n;){if(Z.x>=y&&Z.x<=p&&Z.y>=c&&Z.y<=h&&v(r,o,i,f,u,l,Z.x,Z.y)&&s(Z.prev,Z,Z.next)>=0)return!1;Z=Z.next}return!0}function r(e,n,t,x){const r=e.prev,i=e,u=e.next;if(s(r,i,u)>=0)return!1;const o=r.x,f=i.x,l=u.x,c=r.y,p=i.y,h=u.y,Z=Math.min(o,f,l),a=Math.min(c,p,h),M=Math.max(o,f,l),m=Math.max(c,p,h),d=y(Z,a,n,t,x),w=y(M,m,n,t,x);let z=e.prevZ,g=e.nextZ;for(;z&&z.z>=d&&g&&g.z<=w;){if(z.x>=Z&&z.x<=M&&z.y>=a&&z.y<=m&&z!==r&&z!==u&&v(o,c,f,p,l,h,z.x,z.y)&&s(z.prev,z,z.next)>=0)return!1;if(z=z.prevZ,g.x>=Z&&g.x<=M&&g.y>=a&&g.y<=m&&g!==r&&g!==u&&v(o,c,f,p,l,h,g.x,g.y)&&s(g.prev,g,g.next)>=0)return!1;g=g.nextZ}for(;z&&z.z>=d;){if(z.x>=Z&&z.x<=M&&z.y>=a&&z.y<=m&&z!==r&&z!==u&&v(o,c,f,p,l,h,z.x,z.y)&&s(z.prev,z,z.next)>=0)return!1;z=z.prevZ}for(;g&&g.z<=w;){if(g.x>=Z&&g.x<=M&&g.y>=a&&g.y<=m&&g!==r&&g!==u&&v(o,c,f,p,l,h,g.x,g.y)&&s(g.prev,g,g.next)>=0)return!1;g=g.nextZ}return!0}function i(e,t){let x=e;do{const n=x.prev,r=x.next.next;!Z(n,r)&&a(n,x,x.next,r)&&d(n,r)&&d(r,n)&&(t.push(n.i,x.i,r.i),g(x),g(x.next),x=e=r),x=x.next}while(x!==e);return n(x)}function u(e,x,r,i,u,o){let f=e;do{let e=f.next.next;for(;e!==f.prev;){if(f.i!==e.i&&h(f,e)){let l=w(f,e);return f=n(f,f.next),l=n(l,l.next),t(f,x,r,i,u,o,0),void t(l,x,r,i,u,o,0)}e=e.next}f=f.next}while(f!==e)}function o(e,n){let t=e.x-n.x;if(0===t&&(t=e.y-n.y,0===t)){t=(e.next.y-e.y)/(e.next.x-e.x)-(n.next.y-n.y)/(n.next.x-n.x)}return t}function f(e,t){const x=function(e,n){let t=n;const x=e.x,r=e.y;let i,u=-1/0;if(Z(e,t))return t;do{if(Z(e,t.next))return t.next;if(r<=t.y&&r>=t.next.y&&t.next.y!==t.y){const e=t.x+(r-t.y)*(t.next.x-t.x)/(t.next.y-t.y);if(e<=x&&e>u&&(u=e,i=t.x<t.next.x?t:t.next,e===x))return i}t=t.next}while(t!==n);if(!i)return null;const o=i,f=i.x,y=i.y;let c=1/0;t=i;do{if(x>=t.x&&t.x>=f&&x!==t.x&&p(r<y?x:u,r,f,y,r<y?u:x,r,t.x,t.y)){const n=Math.abs(r-t.y)/(x-t.x);d(t,e)&&(n<c||n===c&&(t.x>i.x||t.x===i.x&&l(i,t)))&&(i=t,c=n)}t=t.next}while(t!==o);return i}(e,t);if(!x)return t;const r=w(x,e);return n(r,r.next),n(x,x.next)}function l(e,n){return s(e.prev,e,n.prev)<0&&s(n.next,e,e.next)<0}function y(e,n,t,x,r){return(e=1431655765&((e=858993459&((e=252645135&((e=16711935&((e=(e-t)*r|0)|e<<8))|e<<4))|e<<2))|e<<1))|(n=1431655765&((n=858993459&((n=252645135&((n=16711935&((n=(n-x)*r|0)|n<<8))|n<<4))|n<<2))|n<<1))<<1}function c(e){let n=e,t=e;do{(n.x<t.x||n.x===t.x&&n.y<t.y)&&(t=n),n=n.next}while(n!==e);return t}function p(e,n,t,x,r,i,u,o){return(r-u)*(n-o)>=(e-u)*(i-o)&&(e-u)*(x-o)>=(t-u)*(n-o)&&(t-u)*(i-o)>=(r-u)*(x-o)}function v(e,n,t,x,r,i,u,o){return!(e===u&&n===o)&&p(e,n,t,x,r,i,u,o)}function h(e,n){return e.next.i!==n.i&&e.prev.i!==n.i&&!function(e,n){let t=e;do{if(t.i!==e.i&&t.next.i!==e.i&&t.i!==n.i&&t.next.i!==n.i&&a(t,t.next,e,n))return!0;t=t.next}while(t!==e);return!1}(e,n)&&(d(e,n)&&d(n,e)&&function(e,n){let t=e,x=!1;const r=(e.x+n.x)/2,i=(e.y+n.y)/2;do{t.y>i!=t.next.y>i&&t.next.y!==t.y&&r<(t.next.x-t.x)*(i-t.y)/(t.next.y-t.y)+t.x&&(x=!x),t=t.next}while(t!==e);return x}(e,n)&&(s(e.prev,e,n.prev)||s(e,n.prev,n))||Z(e,n)&&s(e.prev,e,e.next)>0&&s(n.prev,n,n.next)>0)}function s(e,n,t){return(n.y-e.y)*(t.x-n.x)-(n.x-e.x)*(t.y-n.y)}function Z(e,n){return e.x===n.x&&e.y===n.y}function a(e,n,t,x){const r=m(s(e,n,t)),i=m(s(e,n,x)),u=m(s(t,x,e)),o=m(s(t,x,n));return r!==i&&u!==o||(!(0!==r||!M(e,t,n))||(!(0!==i||!M(e,x,n))||(!(0!==u||!M(t,e,x))||!(0!==o||!M(t,n,x)))))}function M(e,n,t){return n.x<=Math.max(e.x,t.x)&&n.x>=Math.min(e.x,t.x)&&n.y<=Math.max(e.y,t.y)&&n.y>=Math.min(e.y,t.y)}function m(e){return e>0?1:e<0?-1:0}function d(e,n){return s(e.prev,e,e.next)<0?s(e,n,e.next)>=0&&s(e,e.prev,n)>=0:s(e,n,e.prev)<0||s(e,e.next,n)<0}function w(e,n){const t=k(e.i,e.x,e.y),x=k(n.i,n.x,n.y),r=e.next,i=n.prev;return e.next=n,n.prev=e,t.next=r,r.prev=t,x.next=t,t.prev=x,i.next=x,x.prev=i,x}function z(e,n,t,x){const r=k(e,n,t);return x?(r.next=x.next,r.prev=x,x.next.prev=r,x.next=r):(r.prev=r,r.next=r),r}function g(e){e.next.prev=e.prev,e.prev.next=e.next,e.prevZ&&(e.prevZ.nextZ=e.nextZ),e.nextZ&&(e.nextZ.prevZ=e.prevZ)}function k(e,n,t){return{i:e,x:n,y:t,prev:null,next:null,z:0,prevZ:null,nextZ:null,steiner:!1}}return function(n,x,r=2){const i=x&&x.length,u=i?x[0]*r:n.length;let l=e(n,0,u,r,!0);const y=[];if(!l||l.next===l.prev)return y;let p,v,h;if(i&&(l=function(n,t,x,r){const i=[];for(let x=0,u=t.length;x<u;x++){const o=e(n,t[x]*r,x<u-1?t[x+1]*r:n.length,r,!1);o===o.next&&(o.steiner=!0),i.push(c(o))}i.sort(o);for(let e=0;e<i.length;e++)x=f(i[e],x);return x}(n,x,l,r)),n.length>80*r){p=n[0],v=n[1];let e=p,t=v;for(let x=r;x<u;x+=r){const r=n[x],i=n[x+1];r<p&&(p=r),i<v&&(v=i),r>e&&(e=r),i>t&&(t=i)}h=Math.max(e-p,t-v),h=0!==h?32767/h:0}return t(l,y,r,p,v,h,0),y}}/* ---------- 3B şehirler ----------
   OpenStreetMap bina planları gerçek yükseklikleriyle yükseltilir; yükseklik yoksa çevreden tahmin edilir.
   Çatılara o binanın uydu görüntüsü giydirilir. Kurulum ayrı bir işçide yapılır, işçi engelliyse ana akışta. */
function binaKur(ab,o,mvtLayer,earcut){
  const L=mvtLayer(ab,'building'); if (!L||!L.features.length) return null;
  const E=L.extent, N14=2**o.z, A=6378137, e2=.00669438, D=Math.PI/180, latY=Y=>Math.atan(Math.sinh(Math.PI*(1-2*(o.y+Y/E)/N14))), la0=latY(E/2), s0=Math.sin(la0), c0=Math.cos(la0), q0=Math.sqrt(1-e2*s0*s0), Rn=A/q0, Rm=A*(1-e2)/(q0*q0*q0), tn=Math.tan(la0);
  const yT=(latY(0)-la0)*Rm, yB=(latY(E)-la0)*Rm, dLon=2*Math.PI/N14/E, kx=dLon*Rn*c0, ya=(yT+yB)/2, yb=(yB-yT)/2;   // karo içi -> metre (doğu, kuzey)
  const px=(X,Y)=>{ const t=Y/E*2-1, y=ya*t*t+yb*t, x=(X-E/2)*kx; return [x*(1-y*tn/Rn),y+x*x*tn/(2*Rn)]; }, W=kx*E, Hm=yT-yB;
  const n=o.n, H=o.H, yer=(X,Y)=>{ const u=Math.max(0,Math.min(n-1.001,X/E*(n-1))), v=Math.max(0,Math.min(n-1.001,Y/E*(n-1))), i=u|0, j=v|0, f=u-i, g=v-j, k=j*n+i; return (H[k]*(1-f)+H[k+1]*f)*(1-g)+(H[k+n]*(1-f)+H[k+n+1]*f)*g; };
  let tb=1e9; for (const h of H) if (h<tb) tb=h; if (!(tb<1e8)) tb=0; const taban=Math.round(tb);
  const hash=(a,b)=>{ let h=Math.imul(a|0,374761393)^Math.imul(b|0,668265263); h=Math.imul(h^h>>>13,1274126177); return ((h^h>>>16)>>>0)/4294967296; };
  const rgb=o.rgb, rn=256, pik=(X,Y)=>{ const i=Math.max(0,Math.min(rn-1,X/E*rn|0)), j=Math.max(0,Math.min(rn-1,Y/E*rn|0)), k=(j*rn+i)*4; return [rgb[k],rgb[k+1],rgb[k+2]]; };
  const AD={white:'#f2f2ee',grey:'#9a9a9a',gray:'#9a9a9a',lightgrey:'#c4c4c4',lightgray:'#c4c4c4',darkgrey:'#6a6a6a',darkgray:'#6a6a6a',silver:'#b8bcc0',black:'#33363a',red:'#a8604e',brown:'#8b6a52',beige:'#d8ccb0',yellow:'#d9c37e',green:'#7f9478',blue:'#7890a8',orange:'#c98f5e',pink:'#d3a5a0',tan:'#c9b28c',brick:'#9c5f4c',cream:'#e6dcc2',maroon:'#7d4a44',gold:'#c4a254'};
  const renk=s=>{ if (!s) return null; s=String(s).split(';')[0].trim().toLowerCase(); if (AD[s]) s=AD[s]; let m=/^#?([0-9a-f]{6})$/.exec(s); if (!m) { m=/^#?([0-9a-f]{3})$/.exec(s); if (!m) return null; m=[0,[...m[1]].map(c=>c+c).join('')]; } const v=parseInt(m[1],16), c=[v>>16,v>>8&255,v&255], g=c[0]*.3+c[1]*.59+c[2]*.11; return c.map(q=>Math.max(38,Math.min(236,q*.82+g*.18))); };
  /* 1. çokgenleri ayır */
  const B=[], IZ=24, iz=new Float32Array(IZ*IZ), m2=kx*kx; const bilinen=[];
  for (const f of L.features) { if (f.type!==3||f.props.hide_3d) continue; const h=+f.props.render_height||0, mn=+f.props.render_min_height||0, col=f.props.colour; let cur=null;
    for (const r0 of f.geom) { const r=[]; for (const p of r0) { const q=r[r.length-1]; if (!q||q[0]!==p[0]||q[1]!==p[1]) r.push(p); } if (r.length>1&&r[0][0]===r[r.length-1][0]&&r[0][1]===r[r.length-1][1]) r.pop(); if (r.length<3) continue;
      let a=0; for (let i=0,j=r.length-1;i<r.length;j=i++) a+=r[j][0]*r[i][1]-r[i][0]*r[j][1]; a/=2; if (a>0) { let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9,cx=0,cy=0; for (const p of r) { if (p[0]<x0) x0=p[0]; if (p[0]>x1) x1=p[0]; if (p[1]<y0) y0=p[1]; if (p[1]>y1) y1=p[1]; cx+=p[0]; cy+=p[1]; } cur=null; if (x1<=0||y1<=0||x0>=E||y0>=E) continue; cur={r,d:[],a:a*m2,h,mn,col,c:[cx/r.length,cy/r.length],b:[x0,y0,x1,y1],kes:x0<0||y0<0||x1>E||y1>E}; B.push(cur);
        const i=Math.max(0,Math.min(IZ-1,cur.c[0]/E*IZ|0)), j=Math.max(0,Math.min(IZ-1,cur.c[1]/E*IZ|0)); if (!mn) iz[j*IZ+i]+=cur.a; if (h!==5&&h>2&&!mn&&cur.a>40) bilinen.push(h); }
      else if (cur&&a<0) { cur.d.push(r); cur.a+=a*m2; } } }
  if (!B.length) return null; const huc=(W/IZ)**2, yog=c=>{ let s=0,k=0; const i=c[0]/E*IZ|0, j=c[1]/E*IZ|0; for (let b=-1;b<2;b++) for (let a=-1;a<2;a++) { const x=i+a,y=j+b; if (x<0||y<0||x>=IZ||y>=IZ) continue; s+=iz[y*IZ+x]; k++; } return k?s/(k*huc):0; };
  bilinen.sort((a,b)=>a-b); const orta=bilinen.length>25&&bilinen.length>B.length*.12?bilinen[bilinen.length*.6|0]:0, lat=la0/D, lon=((o.x+.5)/N14*360-180);
  const ic=(p,r)=>{ let k=false; for (let i=0,j=r.length-1;i<r.length;j=i++) if ((r[i][1]>p[1])!==(r[j][1]>p[1])&&p[0]<(r[j][0]-r[i][0])*(p[1]-r[i][1])/(r[j][1]-r[i][1])+r[i][0]) k=!k; return k; };
  const tugla=lat>49.4&&lat<57&&lon>-6.5&&lon<12.5, kuzey=Math.abs(lat)>36;
  const PAL=[[226,218,204],[214,203,184],[233,229,221],[203,186,163],[192,196,198],[219,207,196],[222,196,166],[208,212,210]], TUG=[[178,136,118],[190,152,132],[160,122,108],[204,180,158],[216,206,190],[182,146,128],[198,168,146]], CAM=[[126,148,168],[112,136,154],[150,166,178],[104,124,142],[142,156,160],[170,180,186]];
  /* 2. yükseklik, tür, renk */
  const S=[]; for (const b of B) { if (o.sil&&o.sil.some(q=>Math.hypot(b.c[0]-q[0],b.c[1]-q[1])<q[2])) continue; const u=hash(b.r[0][0]*7+b.b[2],b.r[0][1]*5+b.b[3]), u2=hash(b.b[0]+91,b.b[1]+17), y=yog(b.c); let h=b.h, kest=h===5&&!b.mn;
    if (o.bos&&o.bos.length) { let cak=false; for (const p of o.bos) if (p[0]>=b.b[0]&&p[0]<=b.b[2]&&p[1]>=b.b[1]&&p[1]<=b.b[3]&&(b.a<p[2])&&ic(p,b.r)) { cak=true; break; } if (cak) continue; }
    if (kest) { const a=b.a; if (a<22) h=2.6; else if (a>4500) h=y>.3?15+u*5:o.hava?16+u*4:10+u*3; else if (a>1200) h=y>.3?12+u*8:8+u*3; else if (y<.1) h=5.6+u*2.6; else if (y<.24) h=6.4+u*4.4; else if (y<.36) h=9+u*6; else h=12.5+u*7.5; if (a<60&&h>8) h=3+u*5; if (orta&&a>60) h=h*.55+orta*(.8+u*.4)*.45; }
    if (h-b.mn<1.6&&!b.mn) continue; if (h<=b.mn) continue; b.h=h; b.u=u;
    let t=1, c=renk(b.col), ust=null; if (rgb) { let s=[0,0,0]; const P=[b.c,...[0,1,2,3].map(i=>{ const p=b.r[i*b.r.length>>2]; return [(p[0]+b.c[0])/2,(p[1]+b.c[1])/2]; })]; for (const p of P) { const q=pik(p[0],p[1]); s=s.map((v,i)=>v+q[i]/5); } ust=s; } b.ust=ust;
    const buyuk=b.a>3500&&h<26; if (h>78||(h>36&&u2<.45)) t=2; if (buyuk&&!(y>.34)) t=o.hava&&b.a>6000?2:3; if (h<4.2&&b.a<60) t=3; if (h-b.mn>28&&b.a<(h-b.mn)*4.2&&!(h>160)) t=4;
    if (!c) { const P=t===2?CAM:t===3?[[196,199,200],[178,182,184],[208,204,196],[160,168,174]]:tugla&&h<30?TUG:PAL; c=P[u2*P.length|0].slice(); if (ust&&t===1) { const g=(ust[0]+ust[1]+ust[2])/3||90; c=c.map((v,i)=>v*(.84+.16*Math.min(1.5,ust[i]/g))); } if (t===1) { const k=.9+u*.16; c=c.map(v=>Math.min(242,v*k)); } }
    b.t=t; b.col=c; b.on=Math.sqrt(b.a)*(h-b.mn*.4)+(b.mn||h>45?900:0); S.push(b); }
  S.sort((a,b)=>b.on-a.on);
  /* 3. köşeler: 20 bayt. konum+u (i16x4), yükseklik+tohum (i16x2), renk+tür (u8x4), normal (i8x4) */
  let cap=1<<15, buf=new ArrayBuffer(cap*20), dv=new DataView(buf), i16=new Int16Array(buf), u8=new Uint8Array(buf), i8=new Int8Array(buf), nv=0, ix=new Uint32Array(1<<16), ni=0, hmax=0; const lod=[];
  const K=(x,y,z,u,v,sd,c,t,nx,ny,nz)=>{ if (nv>=cap) { cap*=2; const b2=new ArrayBuffer(cap*20); new Uint8Array(b2).set(u8); buf=b2; i16=new Int16Array(buf); u8=new Uint8Array(buf); i8=new Int8Array(buf); } const a=nv*10, b=nv*20; i16[a]=Math.round(x*20); i16[a+1]=Math.round(y*20); i16[a+2]=Math.round((z-taban)*10); i16[a+3]=Math.round(u*10); i16[a+4]=Math.round(v*10); i16[a+5]=sd; u8[b+12]=c[0]; u8[b+13]=c[1]; u8[b+14]=c[2]; u8[b+15]=t; i8[b+16]=Math.round(nx*127); i8[b+17]=Math.round(ny*127); i8[b+18]=Math.round(nz*127); return nv++; };
  const U=(a,b,c)=>{ if (ni+3>ix.length) { const t=new Uint32Array(ix.length*2); t.set(ix); ix=t; } ix[ni++]=a; ix[ni++]=b; ix[ni++]=c; };
  const yuz=(P,c,t,h0,sd)=>{ const [a,b,d]=P, u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]], w=[d[0]-a[0],d[1]-a[1],d[2]-a[2]]; let x=u[1]*w[2]-u[2]*w[1], y=u[2]*w[0]-u[0]*w[2], z=u[0]*w[1]-u[1]*w[0]; const l=Math.hypot(x,y,z)||1, s=z<0?-1:1; x*=s/l; y*=s/l; z*=s/l; const I=P.map(p=>K(p[0],p[1],p[2],0,p[2]-h0,sd,c,t,x,y,z)); for (let i=2;i<I.length;i++) s>0?U(I[0],I[i-1],I[i]):U(I[0],I[i],I[i-1]); };
  const E1=o.esik||[330,130], top=o.kose||170000; let li=0;
  for (const b of S) { while (li<2&&b.on<E1[li]) { lod.push(ni); li++; } if (nv>top) break; if (o.yalin&&b.on<E1[0]*.6) break;
    const g=yer(b.c[0],b.c[1]), sd=b.u*32767|0, r=b.r.map(p=>px(p[0],p[1])), z1=g+b.h, c=b.col, t=b.t; let gm=g; for (let i=0;i<b.r.length;i+=Math.max(1,b.r.length>>3)) gm=Math.min(gm,yer(b.r[i][0],b.r[i][1])); const z0=b.mn?g+b.mn:gm-3.5; if (b.h>hmax) hmax=b.h;
    /* kırma ya da beşik çatı: dört köşeli küçük binalar */
    let cati=null, sac=b.h; if (r.length===4&&!b.d.length&&!b.mn&&!b.kes&&b.h<=21&&b.a>28&&b.a<620) { const l0=Math.hypot(r[1][0]-r[0][0],r[1][1]-r[0][1]), l1=Math.hypot(r[2][0]-r[1][0],r[2][1]-r[1][1]), l2=Math.hypot(r[3][0]-r[2][0],r[3][1]-r[2][1]), l3=Math.hypot(r[0][0]-r[3][0],r[0][1]-r[3][1]), dk=Math.abs((r[1][0]-r[0][0])*(r[2][0]-r[1][0])+(r[1][1]-r[0][1])*(r[2][1]-r[1][1]))/(l0*l1+1e-6);
      const us=b.ust, kirmizi=us&&us[0]>us[1]*1.17&&us[0]>us[2]*1.28&&us[0]>70, uygun=kirmizi||(kuzey&&b.h<=12&&yog(b.c)<.42); if (uygun&&dk<.3&&Math.abs(l0-l2)<.22*Math.max(l0,l2)&&Math.abs(l1-l3)<.22*Math.max(l1,l3)&&Math.min(l0,l1)>3.6) { const kisa=Math.min(l0,l1), uzun=Math.max(l0,l1), sira=kuzey&&kisa<7.8&&uzun<15&&uzun/kisa>1.15&&b.h<=13; cati={ilk:(l0>=l1)!==sira,kirma:!sira&&(kirmizi?b.u>.25:b.u>.6),w:sira?uzun:kisa}; const rh=Math.max(1,Math.min(4.6,cati.w*.3)); sac=Math.max(2.4,b.h-rh*.55); cati.rh=rh; } }
    const ze=g+sac, duvar=r3=>{ let u=0; const m=r3.length; for (let i=0;i<m;i++) { const p=r3[i], q=r3[(i+1)%m], dx=q[0]-p[0], dy=q[1]-p[1], l=Math.hypot(dx,dy); if (l<.15) continue; const nx=-dy/l, ny=dx/l, a=K(p[0],p[1],z0,u,z0-g,sd,c,t,nx,ny,0), b1=K(q[0],q[1],z0,u+l,z0-g,sd,c,t,nx,ny,0), c1=K(q[0],q[1],ze,u+l,sac,sd,c,t,nx,ny,0), d1=K(p[0],p[1],ze,u,sac,sd,c,t,nx,ny,0); U(a,c1,b1); U(a,d1,c1); u+=l; if (u>2900) u=0; } };
    duvar(r); const ub=b.ust||c;
    if (cati) { const P=cati.ilk?r:[r[1],r[2],r[3],r[0]], m0=[(P[0][0]+P[3][0])/2,(P[0][1]+P[3][1])/2], m1=[(P[1][0]+P[2][0])/2,(P[1][1]+P[2][1])/2], zr=ze+cati.rh, L0=Math.hypot(m1[0]-m0[0],m1[1]-m0[1]), k=cati.kirma?Math.min(.46,cati.w*.5/L0):0, a=[m0[0]+(m1[0]-m0[0])*k,m0[1]+(m1[1]-m0[1])*k,zr], d=[m1[0]+(m0[0]-m1[0])*k,m1[1]+(m0[1]-m1[1])*k,zr], Q=P.map(p=>[p[0],p[1],ze]), tt=cati.kirma?0:t===1?4:t;
      yuz([Q[0],Q[1],d,a],ub,0,g,sd); yuz([Q[2],Q[3],a,d],ub,0,g,sd); for (const [x,y,z] of [[Q[3],Q[0],a],[Q[1],Q[2],d]]) { if (cati.kirma) yuz([x,y,z],ub,0,g,sd); else { const dx=y[0]-x[0], dy=y[1]-x[1], l=Math.hypot(dx,dy)||1; const i0=K(x[0],x[1],x[2],0,sac,sd,c,4,-dy/l,dx/l,0), i1=K(y[0],y[1],y[2],l,sac,sd,c,4,-dy/l,dx/l,0), i2=K(z[0],z[1],z[2],l/2,sac+cati.rh,sd,c,4,-dy/l,dx/l,0); U(i0,i2,i1); } } }
    else { const fl=[], hl=[]; for (const p of r) fl.push(p[0],p[1]); for (const d of b.d) { if (d.length<3) continue; hl.push(fl.length/2); const q=d.map(p=>px(p[0],p[1])); for (const p of q) fl.push(p[0],p[1]); duvar(q); } const T=earcut(fl,hl.length?hl:undefined,2), i0=nv; for (let i=0;i<fl.length;i+=2) K(fl[i],fl[i+1],z1,0,b.h,sd,ub,b.h>45||b.mn>20?5:0,0,0,1); for (let i=0;i<T.length;i+=3) { const a=T[i]*2,d=T[i+1]*2,e=T[i+2]*2, cr=(fl[d]-fl[a])*(fl[e+1]-fl[a+1])-(fl[d+1]-fl[a+1])*(fl[e]-fl[a]); cr>0?U(i0+T[i],i0+T[i+1],i0+T[i+2]):U(i0+T[i],i0+T[i+2],i0+T[i+1]); } }
  }
  while (lod.length<2) lod.push(ni); if (!ni) return null;
  return {v:buf.slice(0,nv*20),i:ix.slice(0,ni).buffer,nv,ni,lod,taban,W,H:Hm,hmax,bina:S.length,lat:la0,lon:lon*D};
}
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
const EYFEL={la:48.85826*Math.PI/180,lo:2.2945*Math.PI/180};
function orgu(){ const v=[], I=[]; let n=0; const K=(p,u,h,c,t,q)=>{ v.push([p[0]*20,p[1]*20,p[2]*10,u*10,h*10,9000,c,t,q]); return n++; };
  const dort=(a,b,c,d,col,t,uv,cift)=>{ const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]], w=[d[0]-a[0],d[1]-a[1],d[2]-a[2]], q=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]], l=Math.hypot(...q)||1, N=q.map(x=>x/l), k=[a,b,c,d].map((p,i)=>K(p,uv?uv[i][0]:0,uv?uv[i][1]:p[2],col,t,N)); I.push(k[0],k[1],k[2],k[0],k[2],k[3]); if (cift) I.push(k[0],k[2],k[1],k[0],k[3],k[2]); };
  /* iki ucu verilen dikdörtgen kesitli çubuk: e1,e2 kesit eksenleri */
  const cubuk=(p,q,e1,e2,a0,b0,a1,b1,col,t=4)=>{ const k=(o,a,b)=>[[-a,-b],[a,-b],[a,b],[-a,b]].map(([x,y])=>[o[0]+e1[0]*x+e2[0]*y,o[1]+e1[1]*x+e2[1]*y,o[2]+e1[2]*x+e2[2]*y]), A=k(p,a0/2,b0/2), B=k(q,a1/2,b1/2), L=Math.hypot(q[0]-p[0],q[1]-p[1],q[2]-p[2]); const hz=Math.abs(q[2]-p[2])<.3*L; for (let i=0;i<4;i++) { const j=(i+1)%4; dort(A[i],A[j],B[j],B[i],col,t,t===4?[[0,12+(hz?9:A[i][2])],[0,12+(hz?9:A[j][2])],[0,12+(hz?9:B[j][2])],[0,12+(hz?9:B[i][2])]]:[[0,0],[i%2?b0:a0,0],[i%2?b1:a1,L],[0,L]]); } };
  const bit=()=>{ const buf=new ArrayBuffer(n*20), i16=new Int16Array(buf), u8=new Uint8Array(buf), i8=new Int8Array(buf); v.forEach((q,k)=>{ for (let j=0;j<6;j++) i16[k*10+j]=Math.round(Math.max(-32700,Math.min(32700,q[j]))); u8.set(q[6],k*20+12); u8[k*20+15]=q[7]; for (let j=0;j<3;j++) i8[k*20+16+j]=Math.round(q[8][j]*127); }); return {v:buf,i:new Uint32Array(I).buffer,nv:n,ni:I.length}; };
  return {dort,cubuk,bit}; }
function kopruKur(k,zem){                        // zem(s): eksen üzerindeki zemin yüksekliği
  const M=orgu(), [ux,uy]=k.u, P=(s,y,z)=>[s*ux-y*uy,s*uy+y*ux,z], X=[ux,uy,0], Y=[-uy,ux,0], Z=[0,0,1], h=k.L/2, w=k.w, H=s=>{ const a=Math.abs(s); if (a<=h) return k.d+5*(1-(a/h)**2); const S=s<0?k.s[0]:k.s[1], t=(a-h)/S, e=Math.min(k.d,Math.max(zem(Math.sign(s)*(h+S))+1.5,0)); return k.d+(e-k.d)*t; };
  const D=[]; for (let s=-h-k.s[0];s<h+k.s[1]-1;s+=k.L/40) D.push(s); D.push(h+k.s[1]); const gr=[120,124,127], ka=k.egik?3.6:3;
  for (let i=1;i<D.length;i++) { const a=D[i-1],b=D[i],za=H(a),zb=H(b),W=w/2; M.dort(P(a,-W,za),P(b,-W,zb),P(b,W,zb),P(a,W,za),gr,7,[[a,-W],[b,-W],[b,W],[a,W]]); for (const y of [-W,W]) { const q=[P(a,y,za-ka),P(b,y,zb-ka),P(b,y,zb+1),P(a,y,za+1)]; y<0?M.dort(...q,k.c,4,[[0,14],[0,14],[0,14],[0,14]],1):M.dort(q[1],q[0],q[3],q[2],k.c,4,[[0,14],[0,14],[0,14],[0,14]],1); } M.dort(P(a,W,za-ka),P(b,W,zb-ka),P(b,-W,zb-ka),P(a,-W,za-ka),gr,4,[[0,2],[0,2],[0,2],[0,2]]); }
  const tw=k.egik?11:k.T>240?9:7; for (const s of [-h,h]) { const g=Math.min(zem(s),k.d-8), y0=w/2+(k.egik?4:2.2), y1=k.egik?w*.2:y0-1; for (const e of [1,-1]) { const a=P(s,e*y0,Math.max(g,0)-6), b=P(s,e*y1,k.T); M.cubuk(a,b,X,Y,tw,tw*.8,tw*.72,tw*.62,k.c); if (k.ad[0]==='1'&&k.T>300) M.cubuk(P(s,e*y1,k.T-34),P(s,e*y1,k.T+.5),X,Y,tw*.76,tw*.68,tw*.76,tw*.68,[232,232,230]); if (g<3) M.cubuk(P(s,e*y0,-6),P(s,e*y0,6),X,Y,tw*3.4,tw*2.6,tw*3.4,tw*2.6,[176,176,170]); }
    const kir=k.egik?[k.d-9]:k.T>300?[k.d-9,(k.d+k.T)/2,k.T-10]:[k.d-9,k.d+(k.T-k.d)*.36,k.d+(k.T-k.d)*.7,k.T-4]; for (const z of kir) { const t=(z-Math.max(g,0))/(k.T-Math.max(g,0)), y=y0+(y1-y0)*t; M.cubuk(P(s,-y,z),P(s,y,z),X,Z,tw*.6,tw*.75,tw*.6,tw*.75,k.ad[0]==='1'&&k.T>300?[232,232,230]:k.c); } if (k.egik) M.cubuk(P(s,-w*.2,k.T-12),P(s,w*.2,k.T-12),X,Z,tw*.6,9,tw*.6,9,k.c); }
  for (const e of [1,-1]) { const yk=w/2+(k.egik?.5:1.6), n=36, sk=s=>{ const u=s/h; return k.d+9+(k.T-k.d-11)*u*u; }; let on=null; const yt=s=>k.egik?w*.2+(yk-w*.2)*(1-Math.abs(s/h)):yk;
    for (let i=0;i<=n;i++) { const s=-h+k.L*i/n, p=P(s,e*yt(s),sk(s)); if (on) { M.cubuk(on,p,Y,Z,1.1,1.1,1.1,1.1,k.c.map(v=>v*.82)); const a=s-k.L/n; M.dort(P(a,e*yk,H(a)),P(s,e*yk,H(s)),p,on,k.k,8,[[a,0],[s,0],[s,sk(s)-H(s)],[a,sk(a)-H(a)]],1); } on=p; }
    for (const g of [-1,1]) { const S=g<0?k.s[0]:k.s[1], e0=g*(h+S*(k.ask?1:.94)), z1=H(e0)+(k.ask?3:0); on=null; const m=12; for (let i=0;i<=m;i++) { const t=i/m, s=g*h+(e0-g*h)*t, z=k.T-2+(z1-k.T+2)*t-(k.ask?4*t*(1-t)*S*.035:0), p=P(s,e*(k.egik?w*.2+(yk-w*.2)*t:yk),z); if (on) { M.cubuk(on,p,Y,Z,1.1,1.1,1.1,1.1,k.c.map(v=>v*.82)); if (k.ask) { const a=g*h+(e0-g*h)*(i-1)/m, q0=[P(a,e*yk,H(a)),P(s,e*yk,H(s)),p,on], U=[[a,0],[s,0],[s,z-H(s)],[a,on[2]-H(a)]]; M.dort(...q0,k.k,8,U,1); } } on=p; } } }
  for (const g of [-1,1]) { const S=g<0?k.s[0]:k.s[1]; for (let x=58;x<S-20;x+=58) { const s=g*(h+x), z0=zem(s), z1=H(s)-ka; if (z1-z0<6||(k.ask&&k.d>60&&z0<1)) continue; for (const e of [1,-1]) M.cubuk(P(s,e*w*.28,z0-3),P(s,e*w*.28,z1),X,Y,3,4,3,4,[178,180,178]); } }
  return M.bit();
}
function eyfelKur(){
  const M=orgu(), X=[1,0,0], Y=[0,1,0], c=[122,98,78], a=45*Math.PI/180-.001, R=(x,y,z)=>[x*Math.cos(a)-y*Math.sin(a),x*Math.sin(a)+y*Math.cos(a),z], prof=[[0,62.5,25],[28,46.5,20],[57,35,15.5],[86,26,12.5],[115,19.5,10.2],[150,14,14],[190,10,10],[235,6.9,6.9],[276,5,5]];
  for (let i=1;i<prof.length;i++) { const [z0,r0,w0]=prof[i-1],[z1,r1,w1]=prof[i]; const ayak=z1<=115; const K=ayak?[[1,1],[-1,1],[-1,-1],[1,-1]]:[[0,0]]; for (const [sx,sy] of K) { const kos=(r,w,z)=>ayak?[[r-w,r-w],[r,r-w],[r,r],[r-w,r]].map(([x,y])=>[x,y]).map(([x,y])=>[sx*x,sy*y,z]):[[-r,-r],[r,-r],[r,r],[-r,r]].map(([x,y])=>[x,y,z]); let A=kos(r0,w0,z0), B=kos(r1,w1,z1); if (sx*sy<0) { A=[A[0],A[3],A[2],A[1]]; B=[B[0],B[3],B[2],B[1]]; } A=A.map(p=>R(...p)); B=B.map(p=>R(...p)); for (let k=0;k<4;k++) { const j=(k+1)%4, w=Math.hypot(A[j][0]-A[k][0],A[j][1]-A[k][1]), W=Math.hypot(B[j][0]-B[k][0],B[j][1]-B[k][1]), L=z1-z0; M.dort(A[k],A[j],B[j],B[k],c,9,[[-w/2,z0],[w/2,z0],[W/2,z1],[-W/2,z1]],1); } } }
  const kat=(z,r,h,c2=c)=>{ const q=[[-r,-r],[r,-r],[r,r],[-r,r]].map(([x,y])=>R(x,y,0)); M.dort(...q.map(p=>[p[0],p[1],z+h]),c2,4); for (let k=0;k<4;k++) { const j=(k+1)%4; M.dort([q[k][0],q[k][1],z],[q[j][0],q[j][1],z],[q[j][0],q[j][1],z+h],[q[k][0],q[k][1],z+h],c2,4); } }; kat(56,36.5,6); kat(114,21,5); kat(275,8.5,6); kat(281,4,12); M.cubuk([0,0,293],[0,0,330],X,Y,3,3,.8,.8,c);
  for (let k=0;k<4;k++) { const n=10, f=[[1,0],[0,1],[-1,0],[0,-1]][k], g=[-f[1],f[0]]; let o=null; for (let i=0;i<=n;i++) { const t=-1+2*i/n, x=t*37, z=39+14*(1-t*t)-30*Math.max(0,Math.abs(t)-.75), p=[f[0]*48+g[0]*x,f[1]*48+g[1]*x], d=1-(z/57)*.27, q=R(p[0]*d*1.02,p[1]*d*1.02,z); if (o) M.cubuk(o,q,[f[0],f[1],0],[0,0,1],2.4,3.4,2.4,3.4,c); o=q; } }
  return M.bit();
}
const YAPI={L:[...KOPRU.map(k=>({k,la:k.la,lo:k.lo,kur:z=>kopruKur(k,z)})),{la:EYFEL.la,lo:EYFEL.lo,kur:()=>eyfelKur(),zm:1}],t:0};
async function yapiYukle(y){
  const el=async s=>{ if (!ELEV.on) return 0; const k=y.k, p=k?{lat:y.la+s*k.u[1]/6367000,lon:y.lo+s*k.u[0]/(6378137*Math.cos(y.la))}:{lat:y.la,lon:y.lo}; return elevAsync(p,12).catch(()=>0); }; const N=41, tb=[]; const G=y.k?y.k.L/2+620:0; for (let i=0;i<N;i++) tb.push(y.k?await el(-G+2*G*i/(N-1)):0); const z0=y.zm?await el(0):0;
  const zem=s=>{ const u=clamp((s+G)/(2*G)*(N-1),0,N-1.001), i=u|0; return lerp(tb[i],tb[i+1],u-i); }; y.R=Object.assign(y.kur(zem),{W:1,H:1,taban:z0,lat:y.la,lon:y.lo,hmax:340,lod:[0,0]}); return y.R;
}
/* uydu fotoğrafında suya yapışık duran köprü görüntüsünü deniz rengiyle örter: karo pikselinden köprü eksenine uzaklık */
function kopruSil(x,y,z){ if (z<12) return null; const n=2**z, la=mercLat((y+.5)/n), lo=((x+.5)/n*2-1)*Math.PI, w=2*Math.PI*RE*Math.cos(la)/n; for (const k of KOPRU) { const e=wrap(lo-k.lo)*Math.cos(la)*RE, m=(la-k.la)*RE, s=e*k.u[0]+m*k.u[1], l=-e*k.u[1]+m*k.u[0]; if (Math.abs(s)<k.L/2+Math.max(...k.s)+w&&Math.abs(l)<110+w) { const q=w/256, hw=k.w/2+(k.T>240?62:38), hs=k.L/2+Math.max(...k.s); return (i,j)=>{ const a=e+(i-128)*q, b=m-(j-128)*q, s1=a*k.u[0]+b*k.u[1], l1=Math.abs(-a*k.u[1]+b*k.u[0]); if (Math.abs(s1)>hs||l1>hw+22) return 0; return l1<hw?1:1-(l1-hw)/22; }; } } return null; }
const BINA_VS=`
in vec4 a_p; in vec2 a_v; in vec4 a_c; in vec4 a_n;
uniform vec2 u_olc; uniform vec4 u_g; uniform vec4 u_b;
out vec2 v_w; out vec2 v_uv; out vec4 v_c; out vec3 v_n; out vec3 v_ec; out vec3 v_wc; flat out float v_s; out vec3 v_ray; out vec3 v_mie; out float v_op;
void main(){
  vec3 p=vec3(a_p.xy*.05,a_p.z*.1); float h=a_v.x*.1, d=distance(p.xy,u_g.xy), k=u_b.x*(1.-smoothstep(u_g.z,u_g.w,d));
  p.z-=max(h,0.)*(1.-k); v_w=vec2(a_p.w*.1,h); v_uv=vec2(.5+p.x/u_olc.x,.5+p.y/u_olc.y); v_c=a_c; v_n=czm_normal*a_n.xyz; v_s=a_v.y/32767.;
  vec4 e=czm_modelView*vec4(p,1.); v_ec=e.xyz; v_wc=(czm_model*vec4(p,1.)).xyz; gl_Position=k<.015?vec4(2.,2.,2.,1.):czm_modelViewProjection*vec4(p,1.);
  czm_computeGroundAtmosphereScattering(v_wc,czm_getDynamicAtmosphereLightDirection(v_wc,czm_atmosphereDynamicLighting),v_ray,v_mie,v_op);
}`;
const BINA_FS=`
in vec2 v_w; in vec2 v_uv; in vec4 v_c; in vec3 v_n; in vec3 v_ec; in vec3 v_wc; flat in float v_s; in vec3 v_ray; in vec3 v_mie; in float v_op;
uniform sampler2D u_sat; uniform vec4 u_b; uniform vec4 u_n;
float hs(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
vec2 orten(vec2 q, vec2 lo, vec2 hi){ vec2 w=max(fwidth(q),vec2(1e-4)), f=fract(q), c=smoothstep(lo-w,lo+w,f)*(1.-smoothstep(hi-w,hi+w,f)); return mix(c,hi-lo,smoothstep(vec2(.3),vec2(.85),w)); }
void main(){
  float t=floor(v_c.a*255.+.5); vec3 n=normalize(v_n), V=normalize(-v_ec), up=normalize((czm_viewRotation*normalize(v_wc)).xyz), L=czm_lightDirectionEC; if(dot(n,V)<-.2) n=-n;
  float ge=u_n.x, gun=max(dot(n,L),0.), gu=max(dot(up,L),.15), yz=dot(n,up); vec3 c; float isik=0.; vec3 em=vec3(0.);
  if(t>6.5){ vec2 w=fwidth(v_w)+1e-3; float y2=.64+.06*yz+.45*gun*(1.-ge*.6);
    if(t<7.5){ float e=abs(v_w.y), s=abs(fract(v_w.y/3.6)-.5), ser=1.-smoothstep(.04,.04+w.y/3.6+.02,.5-s), kes=step(fract(v_w.x/18.),.5); c=mix(vec3(.31,.32,.33),vec3(.8),ser*mix(kes,.5,smoothstep(3.,9.,w.x))*.7*(1.-smoothstep(1.,2.5,w.y)))*y2; vec2 q=vec2(fract(v_w.x/32.)-.5,0.); em=vec3(1.,.78,.46)*mix(exp(-abs(q.x)*9.)*.9,.34,smoothstep(8.,24.,w.x)); isik=1.; }
    else { vec2 q; float o; if(t<8.5){ q=vec2(v_w.x/17.,0.); o=clamp(.9/17./max(w.x/17.,.053),0.,1.)*smoothstep(.5-max(w.x/17.,.027),.5,abs(fract(q.x)-.5)); if(w.x>6.) o=.11; c=vec3(.72,.74,.75)*y2; em=v_c.rgb*(.5+.5*smoothstep(60.,0.,v_w.y)); isik=.8; if(ge>.4) o=max(o,.16); }
      else { float b=max(3.6,min(9.,v_w.y*-.02+9.)); vec2 p=v_w/b; vec2 d1=abs(fract(vec2(p.x+p.y,p.x-p.y))-.5), yt=abs(fract(v_w.yy/(b*2.))-.5); float f=max(w.x,w.y)/b, k=.11; o=max(max(1.-smoothstep(k,k+f*.7,.5-d1.x),1.-smoothstep(k,k+f*.7,.5-d1.y)),1.-smoothstep(.06,.06+f*.5,.5-yt.x)); o=mix(o,.55,smoothstep(.35,1.1,f)); c=v_c.rgb*y2; em=vec3(1.,.72,.3); isik=.75; }
      if(o<.04+.92*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))) discard; } }
  else if(t<.5||t>4.5){ vec3 a=texture(u_sat,v_uv).rgb, b=t>4.5?textureLod(u_sat,v_uv,3.5).rgb:a; c=mix(a,mix(b,v_c.rgb,.35),t>4.5?.75:0.); c*=mix(1.,(.66+.5*gun)/(.66+.5*gu),.8); }
  else {
    c=v_c.rgb; vec3 r=reflect(-V,n); float ry=dot(r,up), fr=pow(1.-clamp(dot(n,V),0.,1.),4.); vec3 gok=mix(vec3(.42,.45,.46),mix(vec3(.74,.82,.9),vec3(.36,.53,.76),smoothstep(0.,.6,ry)),smoothstep(-.12,.05,ry)); float golge=(.61+.06*yz)+.48*gun*(1.-ge*.6);
    float ao=mix(.62,1.,smoothstep(-1.,9.,v_w.y));
    if(t<1.5){ vec2 q=v_w/vec2(2.5+v_s*1.5,3.15); vec2 o=orten(q,vec2(.24,.3),vec2(.74,.8)); float cam=o.x*o.y*step(.4,v_w.y); c*=golge*ao; c=mix(c,mix(vec3(.15,.19,.23),gok*.75,.22+.6*fr),cam*.86); c*=1.-.07*(1.-orten(q,vec2(0.,.05),vec2(1.,.97)).y);
      vec2 id=floor(q); float y=hs(id+floor(v_s*997.)), uz=smoothstep(.3,1.,max(fwidth(q.x),fwidth(q.y))); isik=cam*mix(step(.66,y),.27,uz); em=mix(vec3(1.,.72,.38),vec3(.95,.93,.86),step(.9,hs(id.yx+3.)))*(.55+.45*y); }
    else if(t<2.5){ vec2 q=v_w/vec2(1.6+v_s*.8,3.7); vec2 o=orten(q,vec2(.07,.2),vec2(.95,.98)); float cam=o.x*o.y; vec3 g=mix(c*.72,gok,.42+.5*fr); c=mix(c*golge,g*(.74+.36*gun)*mix(.86,1.06,smoothstep(0.,140.,v_w.y)),cam)*ao; c+=pow(max(dot(r,L),0.),90.)*.5*cam*(1.-ge);
      vec2 id=floor(q/vec2(2.,1.)); float y=hs(id+floor(v_s*997.)), uz=smoothstep(.3,1.,max(fwidth(q.x),fwidth(q.y))); isik=cam*mix(step(.6,y),.25,uz); em=mix(vec3(1.,.8,.5),vec3(.9,.94,1.),step(.78,v_s))*(.5+.4*y); }
    else if(t<3.5){ float q=v_w.x/1.1, w=fwidth(q); c*=golge*ao*(1.-.07*(1.-smoothstep(.2,.8,w))*step(.5,fract(q))); }
    else c*=golge*ao;
  }
  c=mix(vec3(0.),c,u_b.y); c=czm_saturation(c,u_b.z); c=mix(c,vec3(4.,9.,24.)/255.,u_b.w);
  c+=em*isik*ge*.85; if(t>.5&&t<4.5) c+=v_c.rgb*vec3(1.,.66,.34)*.3*exp(-max(v_w.y,0.)/5.)*ge;
  vec3 wl=czm_getDynamicAtmosphereLightDirection(v_wc,czm_atmosphereDynamicLighting); vec3 ra=czm_applyHSBShift(v_ray,czm_atmosphereHsbShift,true), mi=czm_applyHSBShift(v_mie,czm_atmosphereHsbShift,true);
  if(u_n.y>.5){ vec3 f=czm_computeAtmosphereColor(v_wc,wl,ra,mi,v_op).rgb; if(czm_atmosphereDynamicLighting!=0.) f*=clamp(dot(normalize(czm_viewerPositionWC),wl),czm_fogMinimumBrightness,1.); f=czm_inverseGamma(czm_pbrNeutralTonemapping(f)); c=czm_fog(length(v_ec),c,f,czm_fogVisualDensityScalar); }
  out_FragColor=vec4(c,1.);
}`;
const BINA={T:new Map(),prim:null,is:null,isId:0,bek:new Map(),yuk:0,t:0,r:1,R:0,k:0,say:0,hata:0};
function binaIsci(){                             // ayrı işçi; engelliyse null
  if (BINA.is!==null) return BINA.is; try { const u=URL.createObjectURL(new Blob([`${mvtLayer}\nconst earcut=(${kulakKes})();\n${binaKur}\nonmessage=e=>{const {id,ab,o}=e.data;let r=null;try{r=binaKur(ab,o,mvtLayer,earcut)}catch(x){postMessage({id,hata:String(x)});return}postMessage({id,r},r?[r.v,r.i]:[])}`],{type:'text/javascript'})), w=new Worker(u);
    w.onmessage=e=>{ const b=BINA.bek.get(e.data.id); if (!b) return; BINA.bek.delete(e.data.id); e.data.hata?b.no(new Error(e.data.hata)):b.ok(e.data.r); }; w.onerror=()=>{ BINA.is=false; for (const b of BINA.bek.values()) b.no(new Error('isci')); BINA.bek.clear(); }; BINA.is=w; } catch { BINA.is=false; } return BINA.is;
}
let binaKes=null; async function binaYap(ab,o){
  const w=binaIsci(); if (w) try { const id=++BINA.isId, kop=ab.slice(0); return await new Promise((ok,no)=>{ const t=setTimeout(()=>{ if (BINA.bek.delete(id)) { BINA.is=false; no(new Error('isci')); } },9000); BINA.bek.set(id,{ok:r=>{ clearTimeout(t); ok(r); },no:e=>{ clearTimeout(t); no(e); }}); w.postMessage({id,ab:kop,o}); }); } catch (e) { if (BINA.is) throw e; }
  await nefes(); return binaKur(ab,o,mvtLayer,binaKes||(binaKes=kulakKes()));
}
const resim0=u=>new Promise(r=>{ const i=new Image(); i.crossOrigin='anonymous'; i.onload=()=>r(i); i.onerror=()=>r(null); i.src=u; });
const ESRI_U=(z,x,y)=>`https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${z}/${y}/${x}?blankTile=false`, S2_U=(z,x,y)=>`https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless-2025_3857/default/g/${z}/${y}/${x}.jpg`;
async function uyduKaro(x,y,kat){                // 14. seviye karonun uydu görüntüsü: kat 1 -> 512, 2 -> 1024
  const s2=opt.img==='s2', n=2**kat, N=s2?256:256*n, c=document.createElement('canvas'); c.width=c.height=N; const g=c.getContext('2d'); const a=await resim((s2?S2_U:ESRI_U)(14,x,y)); if (a) g.drawImage(a,0,0,N,N); if (!s2) await Promise.all([...Array(n*n)].map(async(_,k)=>{ const i=k%n, j=k/n|0, im=await resim(ESRI_U(14+kat,x*n+i,y*n+j)); if (im) g.drawImage(im,i*256,j*256,256,256); })); return c;
}
const binaFlat=(la0,la1,lo,dl)=>FLAT.reduce((s,q)=>s+(q.b[0]<la0&&q.b[1]>la1&&Math.abs(wrap(q.lo-lo))<q.dl+dl?1:0),0);
async function binaZemin(x,y){                   // karonun 33x33 zemin yüksekliği, araziyle aynı kaynaktan
  const N=33, H=new Float32Array(N*N); if (!ELEV.on) return H; const s=2**(14-ELEV.maxZ), tx=Math.floor(x/s), ty=Math.floor(y/s), f=await elevTile(ELEV.maxZ,tx,ty).catch(()=>null); if (!f) return H; const w=256/s, ox=(x/s-tx)*256, oy=(y/s-ty)*256, n=2**14, fl=binaFlat(mercLat(y/n),mercLat((y+1)/n),wrap(((x+.5)/n*2-1)*Math.PI),Math.PI/n);
  for (let j=0;j<N;j++) for (let i=0;i<N;i++) { let h=sampleT(f,ox+i/(N-1)*w,oy+j/(N-1)*w); if (fl) h=flatAt({lat:mercLat((y+j/(N-1))/n),lon:wrap(((x+i/(N-1))/n*2-1)*Math.PI)},h); H[j*N+i]=h; } return H;
}
function binaBos(x,y){                           // taksi yolu ve pist üstündeki binalar gösterilmez
  const o=[], n=2**14, ek=(I,m,a)=>{ const p=frM(I.a,m), X=((p.lon/(2*Math.PI)+.5)*n-x)*4096, Y=(mercY(p.lat)*n-y)*4096; if (X>-50&&Y>-50&&X<4146&&Y<4146) o.push([X,Y,a]); }; let hava=false; const la=mercLat((y+.5)/n), lo=wrap(((x+.5)/n*2-1)*Math.PI);
  for (const I of shown) { if (dist(I.a,{lat:la,lon:lo})>9e3) continue; hava=true; if (I.G) { I.G.N.forEach(q=>ek(I,q.p,9000)); for (const e of I.G.E) { const A=I.G.N[e.a].p, B=I.G.N[e.b].p, u=V2.sub(B,A), m=Math.floor((e.l||0)/18); for (let i=1;i<m;i++) ek(I,V2.add(A,u,i/m),9000); } for (const s of I.stands) { const c=I.G.N[s.n].p; for (let i=0;i<8;i++) ek(I,[c[0]+16*Math.cos(i*.785),c[1]+16*Math.sin(i*.785)],5000); } } for (const r of I.rws) for (let s=0;s<=r.len;s+=40) ek(I,V2.add(r.A,r.u,s),1e9); } return {bos:o,hava};
}
async function binaYukle(t){
  const U=await omt(), r=await fetch(U.replace('{z}',14).replace('{x}',t.x).replace('{y}',t.y)); if (!r.ok&&r.status!==404) throw new Error('bina '+r.status); const ab=r.ok&&r.status!==204?await r.arrayBuffer():null; if (!ab||ab.byteLength<60) { t.s=3; return; }
  const [H,c]=await Promise.all([binaZemin(t.x,t.y),uyduKaro(t.x,t.y,t.kat)]), k=document.createElement('canvas'); k.width=k.height=256; const g=k.getContext('2d',{willReadFrequently:true}); g.drawImage(c,0,0,256,256); let rgb=null; try { rgb=g.getImageData(0,0,256,256).data; } catch {}
  const b=binaBos(t.x,t.y), R=await binaYap(ab,{z:14,x:t.x,y:t.y,H,n:33,rgb,bos:b.bos,hava:b.hava,sil:yapiSil(t.x,t.y),kose:DOKUNMA?110000:200000}); if (t.sil) return; if (!R) { t.s=3; return; } await nefes(); if (t.sil||!scene) return;
  binaGpu(t,R,c); t.s=2;
}
function binaDoku(cx,c){ const T=new C.Texture({context:cx,source:c,pixelFormat:C.PixelFormat.RGBA,sampler:new C.Sampler({minificationFilter:C.TextureMinificationFilter.LINEAR_MIPMAP_LINEAR,magnificationFilter:C.TextureMagnificationFilter.LINEAR,maximumAnisotropy:4})}); T.generateMipmap(); return T; }
function binaGpu(t,R,c){
  const cx=scene.context, sh=BINA.sh||(BINA.sh=C.ShaderProgram.fromCache({context:cx,vertexShaderSource:new C.ShaderSource({sources:[BINA_VS]}),fragmentShaderSource:new C.ShaderSource({sources:[BINA_FS]}),attributeLocations:{a_p:0,a_v:1,a_c:2,a_n:3}})), rs=BINA.rs||(BINA.rs=C.RenderState.fromCache({cull:{enabled:true,face:C.CullFace.BACK},depthTest:{enabled:true},depthMask:true}));
  const D=C.ComponentDatatype, vb=C.Buffer.createVertexBuffer({context:cx,typedArray:new Uint8Array(R.v),usage:C.BufferUsage.STATIC_DRAW}), ib=C.Buffer.createIndexBuffer({context:cx,typedArray:new Uint32Array(R.i),usage:C.BufferUsage.STATIC_DRAW,indexDatatype:C.IndexDatatype.UNSIGNED_INT}), at=(index,n,d,o,nr)=>({index,vertexBuffer:vb,componentsPerAttribute:n,componentDatatype:d,normalize:!!nr,offsetInBytes:o,strideInBytes:20});
  const va=new C.VertexArray({context:cx,attributes:[at(0,4,D.SHORT,0),at(1,2,D.SHORT,8),at(2,4,D.UNSIGNED_BYTE,12,1),at(3,4,D.BYTE,16,1)],indexBuffer:ib}), m=C.Transforms.eastNorthUpToFixedFrame(C.Cartesian3.fromRadians(R.lon,R.lat,R.taban)), tx=c?binaDoku(cx,c):cx.defaultTexture; t.ort=!c;
  t.va=va; t.tx=tx; t.k=0; t.ni=R.ni; t.lod=R.lod; t.R=R; R.v=R.i=null; t.g=new C.Cartesian4(); t.b=new C.Cartesian4(0,1,1,0); const olc=new C.Cartesian2(R.W,R.H);
  t.cmd=new C.DrawCommand({vertexArray:va,shaderProgram:sh,renderState:rs,modelMatrix:m,boundingVolume:new C.BoundingSphere(C.Cartesian3.fromRadians(R.lon,R.lat,R.taban+R.hmax/2),Math.hypot(R.W,R.H)/2+R.hmax+250),primitiveType:C.PrimitiveType.TRIANGLES,pass:C.Pass.OPAQUE,count:R.ni,owner:t,uniformMap:{u_sat:()=>t.tx,u_olc:()=>olc,u_g:()=>t.g,u_b:()=>t.b,u_n:()=>BINA.n}});
}
function binaAt(t){ t.sil=true; BINA.T.delete(t.k0); if (t.va) t.va.destroy(); if (t.tx&&!t.ort) t.tx.destroy(); t.va=t.tx=t.cmd=null; }
const binaVar=()=>opt.bina!=='0'&&live&&ELEV.on&&C&&!!C.DrawCommand&&!!C.VertexArray;
function binaTick(dt){
  const agl=F?F.alt-F.gs:1e9, hiz=F?F.v*(F.paused?1:F.eff||1):0, ac=F&&binaVar()&&!isG()&&scene.globe.show; const hed=ac&&agl<3600&&hiz<1500?1-smooth(2500,3500,agl):0; BINA.k+=clamp(hed-BINA.k,-dt*.8,dt*.8);
  if (!BINA.prim&&ac) { BINA.n=new C.Cartesian4(); BINA.prim=scene.primitives.add({show:true,update(f){ if (!this.show||!f.passes.render) return; if (BINA.k>=.01) for (const t of BINA.T.values()) if (t.cmd&&t.n>0) f.commandList.push(t.cmd); for (const y of YAPI.L) if (y.cmd&&y.gor) f.commandList.push(y.cmd); },isDestroyed(){ return false; },destroy(){}}); }
  if (!BINA.prim) return; yapiTick(dt,ac,agl); if (!F||BINA.k<.01&&hed===0) { if (BINA.T.size&&(BINA.bos=(BINA.bos||0)+dt)>(F?25:1)) for (const t of [...BINA.T.values()]) binaAt(t); return; } BINA.bos=0;
  const R=BINA.R=(opt.q==='3'?6800:DOKUNMA?opt.q==='1'?2600:4200:5600)*BINA.r*(1+clamp(agl,0,2400)/7000), e=layers.esri, ny=layers.koyu&&layers.koyu.show?layers.koyu.alpha:0; BINA.n.x=smooth(.3,.95,NIGHT.d); BINA.n.y=scene.fog.enabled?1:0;
  for (const t of BINA.T.values()) { if (!t.cmd) continue; t.k=Math.min(1,t.k+dt*.9); const k=t.k*t.k*(3-2*t.k); t.b.x=k*BINA.k; t.b.y=e.brightness; t.b.z=e.saturation; t.b.w=ny; const x=wrap(F.lon-t.lo)*Math.cos(t.la)*RE, y=(F.lat-t.la)*RE, d=Math.hypot(x,y); t.g.x=x; t.g.y=y; t.g.z=R*.7; t.g.w=R; t.d=d; t.n=d>R+1500?0:d>R*.66?t.lod[0]:d>R*.4?t.lod[1]:t.ni; t.cmd.count=t.n; }
  if ((BINA.t-=dt)>0) return; BINA.t=.3;
  const n=2**14, w=2*Math.PI*RE*Math.cos(F.lat)/n, il=Math.min(R*.35,hiz*5), o=dest(F,F.hdg,il), fx=(o.lon/(2*Math.PI)+.5)*n, fy=mercY(o.lat)*n, m=Math.ceil(R/w), L=[]; for (let j=-m;j<=m;j++) for (let i=-m;i<=m;i++) { const x=Math.floor(fx)+i, y=Math.floor(fy)+j, d=Math.hypot(x+.5-fx,y+.5-fy)*w; if (d<R+w*.35&&y>=0&&y<n) L.push([d,((x%n)+n)%n,y]); } L.sort((a,b)=>a[0]-b[0]); const en=opt.q==='3'?60:DOKUNMA?24:40; L.length=Math.min(L.length,en); const ist=new Set(L.map(q=>q[1]+'/'+q[2]));
  for (const t of [...BINA.T.values()]) { const d=dist({lat:t.la,lon:t.lo},F); if (!ist.has(t.k0)&&(d>R+w*1.3||BINA.T.size>en+6)) { binaAt(t); continue; } if (t.s===2&&t.kat<2&&d<R*.45&&!t.yen&&opt.img!=='s2') { t.yen=1; uyduKaro(t.x,t.y,2).then(c=>{ if (t.sil||!t.tx) return; const e=t.tx; t.tx=binaDoku(scene.context,c); t.kat=2; e.destroy(); }).catch(()=>{}); } if (t.s>=2&&t.fl!==binaFlat(t.l1,t.l0,t.lo,Math.PI/n)) binaAt(t); }
  if (hiz>900) return; if (BINA.hata>=6&&(BINA.ara=(BINA.ara||0)+.3)<45) return; if (BINA.ara) { BINA.ara=0; BINA.hata=3; } for (const [d,x,y] of L) { if (BINA.yuk>=3) break; const k0=x+'/'+y; if (BINA.T.has(k0)) continue; const l1=mercLat(y/n), l0=mercLat((y+1)/n), lo=wrap(((x+.5)/n*2-1)*Math.PI), t={x,y,k0,s:1,k:0,kat:d<R*.5?2:1,la:mercLat((y+.5)/n),lo,l0,l1,fl:binaFlat(l1,l0,lo,Math.PI/n)}; BINA.T.set(k0,t); BINA.yuk++; binaYukle(t).then(()=>{ BINA.hata=0; },e=>{ BINA.hata++; t.s=4; setTimeout(()=>{ if (BINA.T.get(k0)===t) BINA.T.delete(k0); },12000); }).finally(()=>BINA.yuk--); }
}

function yapiSil(x,y){ const n=2**14, o=[]; const ek=(la,lo,r)=>{ const X=((lo/(2*Math.PI)+.5)*n-x)*4096, Y=(mercY(la)*n-y)*4096; if (X>-400&&Y>-400&&X<4500&&Y<4500) o.push([X,Y,r/(2*Math.PI*RE*Math.cos(la)/n/4096)]); }; ek(EYFEL.la,EYFEL.lo,90); for (const k of KOPRU) for (const s of [-k.L/2,k.L/2]) ek(k.la+s*k.u[1]/6367000,k.lo+s*k.u[0]/(6378137*Math.cos(k.la)),48); return o.length?o:null; }
function yapiTick(dt,ac,agl){                    // köprüler ve kule: 16 km içindeyken
  const e=layers.esri, ny=layers.koyu&&layers.koyu.show?layers.koyu.alpha:0, say=(YAPI.t-=dt)<0; if (say) YAPI.t=1; for (const y of YAPI.L) { if (say) { const d=F&&ac&&agl<7000?dist({lat:y.la,lon:y.lo},F):1e9; y.gor=d<16000; if (d<24000&&!y.s) { y.s=1; yapiYukle(y).then(R=>{ binaGpu(y,R,null); y.g.z=1e8; y.g.w=2e8; y.s=2; }).catch(()=>{ y.s=0; }); } else if (d>60000&&y.s===2) { y.va.destroy(); y.va=y.cmd=null; y.s=0; } }
    if (y.cmd) { y.b.x=1; y.b.y=e.brightness; y.b.z=e.saturation; y.b.w=ny; } } }

const ear=kulakKes();
/* yalnız deneme sayfası: WebGL'siz çizici, uygulamadaki gölgelendiricinin JS karşılığı */
const fr=x=>x-Math.floor(x), ss=(a,b,x)=>{ const t=Math.max(0,Math.min(1,(x-a)/(b-a))); return t*t*(3-2*t); }, mixA=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t), hs=(x,y)=>fr(Math.sin(x*12.9898+y*78.233)*43758.5453);
async function sahne(cv,P){ // P: la,lo,alt,hdg,pit,fov,R,gece
  const W=cv.width,Hh=cv.height,n=2**14, la=P.la*Math.PI/180, lo=P.lo*Math.PI/180, w=2*Math.PI*6371008*Math.cos(la)/n, fx=(lo/(2*Math.PI)+.5)*n, fy=mercY(la)*n, fw=Math.min(P.R,P.R), h0=P.hdg*Math.PI/180; const m=Math.ceil(P.R/w), L=[];
  for (let j=-m;j<=m;j++) for (let i=-m;i<=m;i++) { const x=Math.floor(fx)+i,y=Math.floor(fy)+j, dx=(x+.5-fx)*w, dy=-(y+.5-fy)*w, d=Math.hypot(dx,dy), f=dx*Math.sin(h0)+dy*Math.cos(h0); if (d<P.R+w*.4&&f>-w) L.push({x,y,d}); } L.sort((a,b)=>a.d-b.d);
  const U=await omt(), T=[]; let nv=0, ms=0, nb=0; await Promise.all(L.map(async t=>{ const [ab,H,c]=await Promise.all([fetch(U.replace('{z}',14).replace('{x}',t.x).replace('{y}',t.y)).then(r=>r.ok?r.arrayBuffer():null),binaZemin(t.x,t.y),uyduKaro(t.x,t.y,t.d<2600?2:1)]); const k=document.createElement('canvas'); k.width=k.height=256; k.getContext('2d').drawImage(c,0,0,256,256); const rgb=k.getContext('2d').getImageData(0,0,256,256).data, t0=performance.now(); let R=null; if (ab) try { R=binaKur(ab,{z:14,x:t.x,y:t.y,H,n:33,rgb,bos:[],sil:yapiSil(t.x,t.y),hava:!!P.hava,kose:170000},mvtLayer,ear); } catch (e) { console.log(e); document.body.append(' HATA '+e.stack); } ms+=performance.now()-t0; T.push({t,R,H,tx:c.getContext('2d').getImageData(0,0,c.width,c.height)}); if (R) { nv+=R.nv; nb+=R.bina; } }));
  const z0=elevAtG(T,fx,fy), cz=z0+P.alt, cp=Math.cos(P.pit*Math.PI/180), sp=Math.sin(P.pit*Math.PI/180), sh=Math.sin(h0), ch=Math.cos(h0), F=[sh*cp,ch*cp,sp], Rr=[ch,-sh,0], Up=[-sh*sp,-ch*sp,cp], f=W/2/Math.tan((P.fov||62)*Math.PI/360);
  const zb=new Float32Array(W*Hh).fill(1e9), G=new Float32Array(W*Hh*6), KI=new Int32Array(W*Hh).fill(-1), M=[]; 
  const tri=(A,B,C,mi)=>{ // her köşe: x,y,z(kamera), a..f öznitelik
    const pts=[A,B,C], N=.8; let poly=pts; if (A[2]<N||B[2]<N||C[2]<N) { poly=[]; for (let i=0;i<3;i++) { const p=pts[i],q=pts[(i+1)%3]; if (p[2]>=N) poly.push(p); if ((p[2]>=N)!==(q[2]>=N)) { const t=(N-p[2])/(q[2]-p[2]); poly.push(p.map((v,k)=>v+(q[k]-v)*t)); } } if (poly.length<3) return; }
    const S=poly.map(p=>{ const i=1/p[2]; return [W/2+p[0]*f*i,Hh/2-p[1]*f*i,i,...p.slice(3).map(v=>v*i)]; });
    for (let q=2;q<S.length;q++) { const a=S[0],b=S[q-1],c=S[q], ar=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]); if (ar>=0) continue; const x0=Math.max(0,Math.ceil(Math.min(a[0],b[0],c[0])-.5)), x1=Math.min(W-1,Math.floor(Math.max(a[0],b[0],c[0])-.5)), y0=Math.max(0,Math.ceil(Math.min(a[1],b[1],c[1])-.5)), y1=Math.min(Hh-1,Math.floor(Math.max(a[1],b[1],c[1])-.5)), iar=1/ar;
      for (let y=y0;y<=y1;y++) for (let x=x0;x<=x1;x++) { const X=x+.5,Y=y+.5, wa=((b[0]-X)*(c[1]-Y)-(b[1]-Y)*(c[0]-X))*iar, wb=((c[0]-X)*(a[1]-Y)-(c[1]-Y)*(a[0]-X))*iar, wc=1-wa-wb; if (wa<0||wb<0||wc<0) continue; const iz=wa*a[2]+wb*b[2]+wc*c[2], z=1/iz, k=y*W+x; if (z>=zb[k]) continue; if (M[mi].t>7.5) { const u=(wa*a[5]+wb*b[5]+wc*c[5])*z, v=(wa*a[6]+wb*b[6]+wc*c[6])*z, px=z/f*1.3; let o; if (M[mi].t===8) { const w=px/17; o=Math.min(1,.9/17/Math.max(w,.053))*ss(.5-Math.max(w,.027),.5,Math.abs(fr(u/17)-.5)); if (px>6) o=.11; if (P.gece) o=Math.max(o,.16); } else { const B=Math.max(3.6,Math.min(9,9-v*.02)), p0=u/B,p1=v/B, d1=.5-Math.abs(fr(p0+p1)-.5), d2=.5-Math.abs(fr(p0-p1)-.5), d3=.5-Math.abs(fr(v/(B*2))-.5), w=px/B; o=Math.max(1-ss(.11,.11+w*.7,d1),1-ss(.11,.11+w*.7,d2),1-ss(.06,.06+w*.5,d3)); o+=(.55-o)*ss(.35,1.1,w); } if (o<.04+.92*fr(52.9829189*fr(x*.06711056+y*.00583715))) continue; } zb[k]=z; KI[k]=mi; const g=k*6; for (let e=0;e<6;e++) G[g+e]=(wa*a[3+e]+wb*b[3+e]+wc*c[3+e])*z; } } };
  for (const s of T) { const ox=(s.t.x+.5-fx)*w*1.0, oy=(fy-(s.t.y+.5))*w, {H}=s, R=s.R, TW=R?R.W:w, TH=R?R.H:w, cam=(x,y,z)=>{ const a=x+ox,b=y+oy,c=z-cz-(a*a+b*b)/(2*6371008); return [a*Rr[0]+b*Rr[1],a*Up[0]+b*Up[1]+c*Up[2],a*F[0]+b*F[1]+c*F[2]]; };
    const gi=M.push({s,yer:1})-1, gp=(i,j)=>{ const x=(i/32-.5)*TW*1.006,y=(.5-j/32)*TH*1.006; return [...cam(x,y,H[j*33+i]),i/32,j/32,0,0,0,0]; }; for (let j=0;j<32;j++) for (let i=0;i<32;i++) { const a=gp(i,j),b=gp(i+1,j),c=gp(i+1,j+1),d=gp(i,j+1); tri(a,d,c,gi); tri(a,c,b,gi); }
    if (!R) continue; const i16=new Int16Array(R.v),u8=new Uint8Array(R.v),i8=new Int8Array(R.v),ix=new Uint32Array(R.i), cnt=s.t.d>P.R*.66?R.lod[0]:s.t.d>P.R*.4?R.lod[1]:R.ni, V=new Array(R.nv), vt=k=>V[k]||(V[k]=(()=>{ const a=k*10, x=i16[a]*.05,y=i16[a+1]*.05, d=Math.hypot(x+ox,y+oy), kk=1-ss(P.R*.7,P.R,d), hh=i16[a+4]*.1; return [...cam(x,y,i16[a+2]*.1+R.taban-Math.max(hh,0)*(1-kk)),.5+x/TW,.5-y/TH,i16[a+3]*.1,hh,0,0]; })());
    for (let q=0;q<cnt;q+=3) { const k=ix[q]; const mi=M.push({s,c:[u8[k*20+12],u8[k*20+13],u8[k*20+14]],t:u8[k*20+15],n:[i8[k*20+16]/127,i8[k*20+17]/127,i8[k*20+18]/127],sd:i16[k*10+5]/32767})-1; tri(vt(k),vt(ix[q+1]),vt(ix[q+2]),mi); } }
  for (const y of YAPI.L) { if (dist2(y,la,lo)>16000) continue; const R=await yapiYukle(y), ox=wrap(y.lo-lo)*Math.cos(la)*RE, oy=(y.la-la)*RE, i16=new Int16Array(R.v),u8=new Uint8Array(R.v),i8=new Int8Array(R.v),ix=new Uint32Array(R.i), vt=k=>{ const a=k*10,x=i16[a]*.05+ox,yy=i16[a+1]*.05+oy,c=i16[a+2]*.1+R.taban-cz-(x*x+yy*yy)/(2*RE); return [x*Rr[0]+yy*Rr[1],x*Up[0]+yy*Up[1]+c*Up[2],x*F[0]+yy*F[1]+c*F[2],0,0,i16[a+3]*.1,i16[a+4]*.1,0,0]; }; nv+=R.nv; for (let q=0;q<ix.length;q+=3) { const k=ix[q], mi=M.push({c:[u8[k*20+12],u8[k*20+13],u8[k*20+14]],t:u8[k*20+15],n:[i8[k*20+16]/127,i8[k*20+17]/127,i8[k*20+18]/127],sd:.3})-1; tri(vt(k),vt(ix[q+1]),vt(ix[q+2]),mi); } }
  const im=new ImageData(W,Hh), ge=P.gece?1:0, al=P.gece?1.57:.98, LD=P.gece?[0,0,1]:(()=>{ const v=[.45,-.35,1],l=Math.hypot(...v); return v.map(q=>q/l); })(), gu=LD[2];
  const tex=(I,u,v,b)=>{ const N=I.width, x=Math.max(0,Math.min(N-1.01,u*N-.5)),y=Math.max(0,Math.min(N-1.01,v*N-.5)); if (b) { let r=[0,0,0]; for (let j=-2;j<=2;j++) for (let i=-2;i<=2;i++) { const X=Math.max(0,Math.min(N-1,(x+i*3)|0)),Y=Math.max(0,Math.min(N-1,(y+j*3)|0)),k=(Y*N+X)*4; r[0]+=I.data[k]; r[1]+=I.data[k+1]; r[2]+=I.data[k+2]; } return r.map(q=>q/25/255); } const i=x|0,j=y|0,fu=x-i,fv=y-j,k=(j*N+i)*4; return [0,1,2].map(c=>((I.data[k+c]*(1-fu)+I.data[k+4+c]*fu)*(1-fv)+(I.data[k+N*4+c]*(1-fu)+I.data[k+N*4+4+c]*fu)*fv)/255); };
  const ort=(q,w,lo,hi)=>{ const r=[0,1].map(i=>{ const W1=Math.max(w[i],1e-4), g=fr(q[i]), c=ss(lo[i]-W1,lo[i]+W1,g)*(1-ss(hi[i]-W1,hi[i]+W1,g)); return c+((hi[i]-lo[i])-c)*ss(.3,.85,W1); }); return r; };
  for (let y=0;y<Hh;y++) for (let x=0;x<W;x++) { const k=y*W+x, dx=(x+.5-W/2)/f, dy=(Hh/2-y-.5)/f, D=[0,1,2].map(i=>F[i]+Rr[i]*dx+Up[i]*dy), dl=Math.hypot(...D), V=D.map(v=>-v/dl); let c; const hor=ge?[.05,.06,.1]:[.80,.88,.93], zen=ge?[.02,.03,.07]:[.36,.56,.83];
    if (KI[k]<0) c=mixA(hor,zen,ss(0,.4,-V[2])); else { const Q=M[KI[k]], g=k*6, z=zb[k], u=G[g],v=G[g+1], wu=G[g+2], hv=G[g+3], px=z/f; let isik=0, em=[0,0,0];
      if (Q.yer) c=tex(Q.s.tx,u,v); else if (Q.t>6.5) { let n=Q.n; if (n[0]*V[0]+n[1]*V[1]+n[2]*V[2]<0) n=n.map(v=>-v); const gun=Math.max(0,n[0]*LD[0]+n[1]*LD[1]+n[2]*LD[2]), y2=.64+.06*n[2]+.45*gun*(1-ge*.6); isik=1; if (Q.t===7) { const w=px*2, s=.5-Math.abs(fr(hv/3.6)-.5), ser=1-ss(.04,.06+w/3.6,s); c=mixA([.31,.32,.33],[.8,.8,.8],ser*.35*(1-ss(1,2.5,w))).map(v=>v*y2); em=[1,.78,.46].map(v=>v*(Math.exp(-Math.abs(fr(wu/32)-.5)*9)*.9)); } else if (Q.t===8) { c=[.72,.74,.75].map(v=>v*y2); em=Q.c.map(v=>v/255*(.5+.5*ss(60,0,hv))*.8); } else { c=Q.c.map(v=>v/255*y2); em=[.75,.54,.22]; } } else { const n=Q.n, t=Q.t, gun=Math.max(0,n[0]*LD[0]+n[1]*LD[1]+n[2]*LD[2]), nv=Math.max(0,n[0]*V[0]+n[1]*V[1]+n[2]*V[2]), fr4=(1-nv)**4; if (t===0||t===5) { const a=tex(Q.s.tx,u,v); c=t===5?mixA(a,mixA(tex(Q.s.tx,u,v,1),Q.c.map(q=>q/255),.35),.75):a; const s=1+((.66+.5*gun)/(.66+.5*gu)-1)*.8; c=c.map(q=>q*s); }
        else { c=Q.c.map(q=>q/255); const d2=2*(n[0]*V[0]+n[1]*V[1]+n[2]*V[2]), ry=n[2]*d2-V[2], gok=mixA([.42,.45,.46],mixA([.74,.82,.9],[.36,.53,.76],ss(0,.6,ry)),ss(-.12,.05,ry)), gol=(.61+.06*n[2])+.48*gun*(1-ge*.6), ao=.62+.38*ss(-1,9,hv), ob=1/Math.max(.15,nv), sd=Q.sd;
          if (t===1) { const pr=[2.5+sd*1.5,3.15], q=[wu/pr[0],hv/pr[1]], w2=[px*ob/pr[0],px*1.2/pr[1]], o=ort(q,w2,[.24,.3],[.74,.8]), cam=o[0]*o[1]*(hv>.4?1:0); c=c.map(v=>v*gol*ao); c=mixA(c,mixA([.15,.19,.23],gok.map(v=>v*.75),.22+.6*fr4),cam*.86); const id=q.map(Math.floor), yy=hs(id[0]+Math.floor(sd*997),id[1]+Math.floor(sd*997)), uz=ss(.3,1,Math.max(...w2)); isik=cam*((yy>=.66?1:0)*(1-uz)+.3*uz); em=mixA([1,.72,.38],[.95,.93,.86],hs(id[1]+3,id[0]+3)>=.9?1:0).map(v=>v*(.55+.45*yy)); }
          else if (t===2) { const pr=[1.6+sd*.8,3.7], q=[wu/pr[0],hv/pr[1]], w2=[px*ob/pr[0],px*1.2/pr[1]], o=ort(q,w2,[.07,.2],[.95,.98]), cam=o[0]*o[1], g2=mixA(c.map(v=>v*.72),gok,.42+.5*fr4), gr=.86+.2*ss(0,140,hv); c=mixA(c.map(v=>v*gol),g2.map(v=>v*(.74+.36*gun)*gr),cam).map(v=>v*ao); const id=[Math.floor(q[0]/2),Math.floor(q[1])], yy=hs(id[0]+Math.floor(sd*997),id[1]+Math.floor(sd*997)), uz=ss(.3,1,Math.max(...w2)); isik=cam*((yy>=.6?1:0)*(1-uz)+.34*uz); em=mixA([1,.82,.56],[.86,.93,1],sd>=.6?1:0).map(v=>v*(.45+.4*yy)); }
          else c=c.map(v=>v*gol*ao); } }
      const br=1.06*(ge?.5:1); c=c.map(q=>q*br); const I=c[0]*.2125+c[1]*.7154+c[2]*.0721, sa=ge?.62:1.04; c=c.map(q=>I+(q-I)*sa); if (ge) { c=mixA(c,[4/255,9/255,24/255],.8); c=c.map((q,i)=>q+em[i]*isik*.85); if (!Q.yer&&Q.t>0&&Q.t<5) c=c.map((q,i)=>q+Q.c[i]/255*[1,.66,.34][i]*.3*Math.exp(-Math.max(hv,0)/5)); } const sc=z*dl*1.2e-4, fo=ge?0:1-Math.exp(-((.15*sc+.15)*(sc*1.15))); c=mixA(c,[.66,.76,.86],fo); }
    im.data[k*4]=c[0]*255; im.data[k*4+1]=c[1]*255; im.data[k*4+2]=c[2]*255; im.data[k*4+3]=255; }
  cv.getContext('2d').putImageData(im,0,0); return `karo ${T.length} bina ${nb} köşe ${nv/1e3|0}b kurulum ${ms|0}ms`;
}
function elevAtG(T,fx,fy){ const t=T.find(s=>s.t.x===Math.floor(fx)&&s.t.y===Math.floor(fy)); if (!t) return 0; const i=Math.round((fx-Math.floor(fx))*32),j=Math.round((fy-Math.floor(fy))*32); return t.H[j*33+i]; }

const dist2=(y,la,lo)=>Math.hypot((y.la-la)*RE,wrap(y.lo-lo)*Math.cos(la)*RE);

const tuv=v=>{ if (!v||!v.arrayBufferView) return v; const c=document.createElement('canvas'); c.width=v.width; c.height=v.height; c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(v.arrayBufferView.buffer),v.width,v.height),0,0); return c; };
async function resim(u){ const i=await resim0(u), m=/tile\/(\d+)\/(\d+)\/(\d+)/.exec(u); if (!i||!m) return i; return tuv(await denizDuzelt(i,+m[3],+m[2],+m[1],[18,48,69])); }
async function elevAsync(p,z=12){ const n=2**z, fx=(p.lon/(2*Math.PI)+.5)*n, fy=mercY(p.lat)*n, x=Math.floor(fx), y=Math.floor(fy); const f=await elevTile(z,((x%n)+n)%n,y); return sampleT(f,(fx-x)*256,(fy-y)*256); }