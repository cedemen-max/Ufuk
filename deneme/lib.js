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
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), lerp=(a,b,t)=>a+(b-a)*t;
const ELEV = { on:false, cache:new Map(), order:[], maxZ:12 };
let decCtx=null;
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
const GECE={vt:new Map(),bm:new Map(),say:0,sira:[],hata:0};
const geceSira=f=>new Promise((ok,no)=>{ const git=()=>{ GECE.say++; f().then(ok,no).finally(()=>{ GECE.say--; const s=GECE.sira.pop(); if (s) s(); }); }; if (GECE.say<5) git(); else { GECE.sira.push(git); if (GECE.sira.length>60) GECE.sira.splice(0,20); } });
const geceSakla=(m,k,p,n)=>{ m.set(k,p); if (m.size>n) m.delete(m.keys().next().value); p.catch(()=>m.delete(k)); return p; };
/* Black Marble karosu: yalnız ışıklar, saydam zeminde */
function bulan(A,n,r){ const B=new Float32Array(A.length); for (let k=0;k<2;k++) { for (let j=0;j<n;j++) { const o=j*n; let s=A[o]*r; for (let i=0;i<=r;i++) s+=A[o+i]; for (let i=0;i<n;i++) { B[o+i]=s/(2*r+1); s+=A[o+Math.min(n-1,i+r+1)]-A[o+Math.max(0,i-r)]; } } for (let i=0;i<n;i++) { let s=B[i]*r; for (let j=0;j<=r;j++) s+=B[j*n+i]; for (let j=0;j<n;j++) { A[j*n+i]=s/(2*r+1); s+=B[Math.min(n-1,j+r+1)*n+i]-B[Math.max(0,j-r)*n+i]; } } } return A; }
function geceBm(z,x,y){ const k=z+'/'+x+'/'+y; if (GECE.bm.has(k)) return GECE.bm.get(k); return geceSakla(GECE.bm,k,new Promise((ok,no)=>{ const im=new Image(); im.crossOrigin='anonymous'; im.onload=async()=>{ let E=null; if (z===8&&ELEV.on) E=await Promise.race([elevTile(8,x,y).catch(()=>null),new Promise(r=>setTimeout(r,2500,null))]);
  const c=document.createElement('canvas'); c.width=c.height=256; const g=c.getContext('2d',{willReadFrequently:true}); g.drawImage(im,0,0,256,256); const d=g.getImageData(0,0,256,256), p=d.data, I=new Float32Array(65536);
  for (let i=0;i<65536;i++) { const r=p[i*4], gg=p[i*4+1], b=p[i*4+2]; const v=Math.max(0,Math.min(1,(r*.55+gg*.45-Math.max(26,b*.62))/170)); I[i]=v; const s=Math.pow(v,.72); p[i*4]=255; p[i*4+1]=152+92*v; p[i*4+2]=66+160*v*v; p[i*4+3]=255*Math.min(1,s*1.15); }
  g.putImageData(d,0,0); const J=Float32Array.from(I,(v,i)=>E&&E[i]<-4.8?v*.1:v), Y=bulan(Float32Array.from(J),256,2); for (let i=0;i<65536;i++) { const v=Y[i], s=Math.max(0,v-.03); p[i*4]=255; p[i*4+1]=158+50*v; p[i*4+2]=74+80*v*v; p[i*4+3]=255*Math.min(1,s*1.05); } const bu=document.createElement('canvas'); bu.width=bu.height=256; bu.getContext('2d').putImageData(d,0,0); ok({c,y:bu,I,J}); }; im.onerror=()=>no(new Error('bm')); im.src=`https://tiles.maps.eox.at/wmts/1.0.0/blackmarble_3857/default/g/${z}/${y}/${x}.jpg`; }),90); }
const YOL={motorway:5,trunk:4.4,primary:3.6,secondary:2.8,tertiary:2.2,minor:1.5,service:.8,busway:1.4,raceway:1};
function geceVt(z,x,y){ const k=z+'/'+x+'/'+y; if (GECE.vt.has(k)) return GECE.vt.get(k); return geceSakla(GECE.vt,k,geceSira(async()=>{ const U=await omt(), r=await fetch(U.replace('{z}',z).replace('{x}',x).replace('{y}',y)); if (!r.ok||r.status===204) { if (r.status===404||r.status===204) return {yol:[],bina:[]}; throw new Error('vt'); }
  const b=await r.arrayBuffer(); if (!b.byteLength) return {yol:[],bina:[]}; const L=mvtLayer(b,'transportation'), yol=[]; if (L) for (const f of L.features) { const w=YOL[f.props.class]; if (f.type===2&&w&&f.props.brunnel!=='tunnel') yol.push([w,f.geom]); }
  const B=z===14?mvtLayer(b,'building'):null, bina=[]; if (B) for (const f of B.features) for (const r0 of f.geom) if (r0.length>2) { let X=0,Y=0; for (const q of r0) { X+=q[0]; Y+=q[1]; } bina.push(X/r0.length,Y/r0.length); }
  yol.sort((a,b)=>a[0]-b[0]); return {yol,bina}; }),70); }
async function geceKaro(x,y,z,N=256){
  if (z<2) return null;
  const bz=Math.min(z,8), k=2**(z-bz), bx=Math.floor(x/k), by=Math.floor(y/k), s=256/k, ox=(x-bx*k)*s, oy=(y-by*k)*s; let bm=null; try { bm=await geceBm(bz,bx,by); } catch {}
  const I=(px,py,k)=>{ if (!bm) return .4; const u=Math.max(0,Math.min(254.9,ox+px/N*s)), v=Math.max(0,Math.min(254.9,oy+py/N*s)), i=u|0, j=v|0, fu=u-i, fv=v-j, A=k?bm.J:bm.I; return (A[j*256+i]*(1-fu)+A[j*256+i+1]*fu)*(1-fv)+(A[j*256+256+i]*(1-fu)+A[j*256+257+i]*fu)*fv; };
  let top=0, T=null; if (z>=9) for (const a of [0,.25,.5,.75,1]) for (const b of [0,.25,.5,.75,1]) top=Math.max(top,I(a*N,b*N)); const vz=Math.min(z,14), q=2**(z-vz); if (top>=.012) try { T=await geceVt(vz,Math.floor(x/q),Math.floor(y/q)); } catch {}
  if (!bm&&!T) return null; const c=GECE.c||(GECE.c=document.createElement('canvas')); c.width=c.height=N; const g=c.getContext('2d',{willReadFrequently:true});
  if (bm) { g.globalAlpha=z<=8?1:z===9?.5:z===10?.28:z===11?.18:z===12?.14:.09; g.imageSmoothingQuality='high'; g.drawImage(z<=8?bm.c:bm.y,ox,oy,s,s,0,0,N,N); g.globalAlpha=1; }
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
  const n=65, M=new Float32Array(n*n), M2=new Float32Array(n*n); let top=0; for (let j=0;j<n;j++) for (let i=0;i<n;i++) { const e=sampleT(f,ox+i/(n-1)*w,oy+j/(n-1)*w), m=e<=.6?1:e>=3.4?0:(3.4-e)/2.8; M[j*n+i]=m; M2[j*n+i]=e<=7?1:e>=16?0:(16-e)/9; top+=m; } if (top<6) return im;
  const d=karoOku(im), h=(n-1)/256; for (let j=0,p=0;j<256;j++) { const v=j*h, a=v|0, fv=v-a; for (let i=0;i<256;i++,p+=4) { const u=i*h, b=u|0, fu=u-b, q=a*n+b, w2=(M2[q]*(1-fu)+M2[q+1]*fu)*(1-fv)+(M2[q+n]*(1-fu)+M2[q+n+1]*fu)*fv; if (w2<.05) continue;
    const R=d[p], G=d[p+1], B=d[p+2], su=(B*1.15+13-Math.max(R,G*.92))/14; if (su<=0) continue; const L=R*.3+G*.6+B*.1; if (L>105) continue; const m=Math.max((M[q]*(1-fu)+M[q+1]*fu)*(1-fv)+(M[q+n]*(1-fu)+M[q+n+1]*fu)*fv,L<40?w2*Math.min(1,(40-L)/16):0); if (m<.05) continue; const t=.8*m*Math.min(1,su)*(L<45?1:(105-L)/60); d[p]=R+(S[0]-R)*t; d[p+1]=G+(S[1]-G)*t; d[p+2]=B+(S[2]-B)*t; } }
  return {width:256,height:256,arrayBufferView:new Uint8Array(d)};
}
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

ELEV.on=true;const tuv=v=>{ if (!v||!v.arrayBufferView) return v; const c=document.createElement('canvas'); c.width=v.width; c.height=v.height; c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(v.arrayBufferView.buffer),v.width,v.height),0,0); return c; };