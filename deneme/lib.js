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
/* ---------- gece ışıkları ----------
   NASA Black Marble parlaklığı (500 m) + OpenStreetMap yol ağı. Yol lambaları yalnızca uydunun ışık gördüğü yerde yanar. */
const GECE={vt:new Map(),bm:new Map(),say:0,sira:[],hata:0};
const geceSira=f=>new Promise((ok,no)=>{ const git=()=>{ GECE.say++; f().then(ok,no).finally(()=>{ GECE.say--; const s=GECE.sira.pop(); if (s) s(); }); }; if (GECE.say<5) git(); else { GECE.sira.push(git); if (GECE.sira.length>60) GECE.sira.splice(0,20); } });
const geceSakla=(m,k,p,n)=>{ m.set(k,p); if (m.size>n) m.delete(m.keys().next().value); p.catch(()=>m.delete(k)); return p; };
/* Black Marble karosu: yalnız ışıklar, saydam zeminde */
function geceBm(z,x,y){ const k=z+'/'+x+'/'+y; if (GECE.bm.has(k)) return GECE.bm.get(k); return geceSakla(GECE.bm,k,new Promise((ok,no)=>{ const im=new Image(); im.crossOrigin='anonymous'; im.onload=()=>{
  const c=document.createElement('canvas'); c.width=c.height=256; const g=c.getContext('2d',{willReadFrequently:true}); g.drawImage(im,0,0,256,256); const d=g.getImageData(0,0,256,256), p=d.data, I=new Float32Array(65536);
  for (let i=0;i<65536;i++) { const r=p[i*4], gg=p[i*4+1], b=p[i*4+2]; const v=Math.max(0,Math.min(1,(r*.55+gg*.45-Math.max(26,b*.62))/170)); I[i]=v; const s=Math.sqrt(v); p[i*4]=255; p[i*4+1]=168+72*v; p[i*4+2]=84+130*v*v; p[i*4+3]=255*Math.min(1,s*1.05); }
  g.putImageData(d,0,0); const y=document.createElement('canvas'); y.width=y.height=256; const h=y.getContext('2d'); h.filter='blur(1.6px)'; h.drawImage(c,0,0); ok({c,y,I}); }; im.onerror=()=>no(new Error('bm')); im.src=`https://tiles.maps.eox.at/wmts/1.0.0/blackmarble_3857/default/g/${z}/${y}/${x}.jpg`; }),90); }
const YOL={motorway:5,trunk:4.4,primary:3.6,secondary:2.8,tertiary:2.2,minor:1.5,service:.8,busway:1.4,raceway:1};
function geceVt(z,x,y){ const k=z+'/'+x+'/'+y; if (GECE.vt.has(k)) return GECE.vt.get(k); return geceSakla(GECE.vt,k,geceSira(async()=>{ const U=await omt(), r=await fetch(U.replace('{z}',z).replace('{x}',x).replace('{y}',y)); if (!r.ok||r.status===204) { if (r.status===404||r.status===204) return {yol:[],bina:[]}; throw new Error('vt'); }
  const b=await r.arrayBuffer(); if (!b.byteLength) return {yol:[],bina:[]}; const L=mvtLayer(b,'transportation'), yol=[]; if (L) for (const f of L.features) { const w=YOL[f.props.class]; if (f.type===2&&w&&f.props.brunnel!=='tunnel') yol.push([w,f.geom]); }
  const B=z===14?mvtLayer(b,'building'):null, bina=[]; if (B) for (const f of B.features) for (const r0 of f.geom) if (r0.length>2) { let X=0,Y=0; for (const q of r0) { X+=q[0]; Y+=q[1]; } bina.push(X/r0.length,Y/r0.length); }
  yol.sort((a,b)=>a[0]-b[0]); return {yol,bina}; }),70); }
async function geceKaro(x,y,z,N=256){
  const c=document.createElement('canvas'); c.width=c.height=N; const g=c.getContext('2d'); if (z<2) return c;
  const bz=Math.min(z,8), k=2**(z-bz), bx=Math.floor(x/k), by=Math.floor(y/k), s=256/k, ox=(x-bx*k)*s, oy=(y-by*k)*s; let bm=null; try { bm=await geceBm(bz,bx,by); } catch {}
  const I=(px,py)=>{ if (!bm) return .4; const u=Math.max(0,Math.min(254.9,ox+px/N*s)), v=Math.max(0,Math.min(254.9,oy+py/N*s)), i=u|0, j=v|0, fu=u-i, fv=v-j, A=bm.I; return (A[j*256+i]*(1-fu)+A[j*256+i+1]*fu)*(1-fv)+(A[j*256+256+i]*(1-fu)+A[j*256+257+i]*fu)*fv; };
  if (bm) { g.globalAlpha=z<=8?1:z===9?.8:z===10?.42:z===11?.2:z===12?.13:.09; g.imageSmoothingQuality='high'; g.drawImage(z<=8?bm.c:bm.y,ox,oy,s,s,0,0,N,N); g.globalAlpha=1; }
  if (z<9) return c; let top=0; for (const a of [0,.25,.5,.75,1]) for (const b of [0,.25,.5,.75,1]) top=Math.max(top,I(a*N,b*N)); if (top<.012) return c;
  const vz=Math.min(z,14), q=2**(z-vz); let T; try { T=await geceVt(vz,Math.floor(x/q),Math.floor(y/q)); } catch { return c; }
  const S=N*q/4096, X0=-(x%q)*N, Y0=-(y%q)*N, big=z>=13; g.globalCompositeOperation='lighter'; g.lineCap='round'; g.lineJoin='round';
  const kova=new Map(); for (const [w,ge] of T.yol) for (const l of ge) { const px=l[0][0]*S+X0, py=l[0][1]*S+Y0, m=l[l.length>>1], mx=m[0]*S+X0, my=m[1]*S+Y0; if (q>1) { let in_=false; for (const p of l) { const a=p[0]*S+X0, b=p[1]*S+Y0; if (a>-60&&b>-60&&a<N+60&&b<N+60) { in_=true; break; } } if (!in_) continue; }
    const v=Math.max(I(px,py),I(mx,my)); let e=Math.min(1,Math.pow(v,.55)*(w>3?1.15:.95)); if (w<2&&v<.02) continue; if (e<.05) continue; const key=w+'|'+Math.ceil(e*5); let P=kova.get(key); if (!P) kova.set(key,P=new Path2D()); l.forEach((p,i)=>i?P.lineTo(p[0]*S+X0,p[1]*S+Y0):P.moveTo(p[0]*S+X0,p[1]*S+Y0)); }
  const zf=2**(z-14), R=N/256;                              // zf: 14. seviyeye göre ölçek
  for (const [key,P] of kova) { const [w,e5]=key.split('|').map(Number), e=e5/5, ana=w>3, ren=ana?'255,196,128':w>2?'255,178,96':'255,166,84';
    if (big) { const lw=Math.max(1,w*1.5*zf)*R; g.lineWidth=lw*4.2; g.strokeStyle=`rgba(${ren},${.055*e})`; g.stroke(P); g.lineWidth=lw*1.6; g.strokeStyle=`rgba(${ren},${.13*e})`; g.stroke(P);
      const ara=Math.max(3.2,(ana?5:4.2)*zf)*R; g.setLineDash([0,ara]); g.lineWidth=Math.max(1.15,.95*zf*(ana?1.35:1))*R; g.strokeStyle=`rgba(${ana?'255,226,184':'255,206,146'},${Math.min(1,.95*e)})`; g.stroke(P); g.setLineDash([]); }
    else { const lw=(z>=12?.7:.5)*(ana?1.5:w>2?1.1:.8)*R; g.lineWidth=lw*4; g.strokeStyle=`rgba(${ren},${.05*e})`; g.stroke(P); g.lineWidth=lw; g.setLineDash([.7*R,(ana?1.1:2.1)*R]); g.strokeStyle=`rgba(${ana?'255,216,166':'255,188,120'},${(ana?.8:.6)*e})`; g.stroke(P); g.setLineDash([]); } }
  if (!big) {                                               // mahalle ışıkları: yolların çevresine serpilmiş noktalar
    const D=[new Path2D(),new Path2D(),new Path2D()], yay=(z===12?5.5:z===11?5:4.2)*R, adim=(z===12?2.6:2.2)*R; let say=0, u=(x*73856093^y*19349663^z*83492791)>>>0; const rs=()=>{ u=(Math.imul(u,1664525)+1013904223)>>>0; return u/4294967296; };
    for (const [w,ge] of T.yol) for (const l of ge) for (let i=1;i<l.length&&say<5200;i++) { const ax=l[i-1][0]*S+X0, ay=l[i-1][1]*S+Y0, dx=l[i][0]*S+X0-ax, dy=l[i][1]*S+Y0-ay, L=Math.hypot(dx,dy); if (L<.01) continue; const v=I(ax,ay); if (v<.015) continue; const n=L/adim*Math.min(1.5,.25+v*1.7); for (let k=Math.floor(n+rs());k>0;k--) { const t=rs(), o=(rs()+rs()-1)*yay*1.5, px=ax+dx*t-dy/L*o, py=ay+dy*t+dx/L*o; if (px<0||py<0||px>N||py>N) continue; const r=(.45+rs()*.5)*R, j=rs()<.12?2:rs()<.5?1:0; D[j].rect(px,py,r*1.3,r*1.3); say++; } }
    g.fillStyle='rgba(255,176,98,.42)'; g.fill(D[0]); g.fillStyle='rgba(255,206,146,.62)'; g.fill(D[1]); g.fillStyle='rgba(236,240,255,.75)'; g.fill(D[2]); }
  if (z>=14&&T.bina.length) { const r=Math.max(.8,.75*zf)*R; for (let i=0;i<T.bina.length;i+=2) { const h=(Math.imul(T.bina[i]*31+T.bina[i+1]*17|0,2654435761)>>>0)/4294967296; if (h>.42) continue; const a=T.bina[i]*S+X0, b=T.bina[i+1]*S+Y0; if (a<-4||b<-4||a>N+4||b>N+4) continue; const e=Math.pow(I(a,b),.5); g.fillStyle=h<.08?`rgba(214,230,255,${.75*e})`:`rgba(255,${200+h*60|0},${130+h*120|0},${.62*e})`; g.fillRect(a-r/2,b-r/2,r,r); } }
  return c;
}
