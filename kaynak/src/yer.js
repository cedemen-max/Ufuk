/* ---------- yeryüzü ----------
   Uydu karolarındaki siyah ve lekeli deniz kareleri düzeltilir, deniz güneşi yansıtır. */
const YER={c:null,g:null};
function karoOku(im){ const c=YER.c||(YER.c=document.createElement('canvas')); if (c.width!==256) { c.width=c.height=256; } const g=YER.g||(YER.g=c.getContext('2d',{willReadFrequently:true})); g.setTransform(1,0,0,1,0,0); if (typeof ImageBitmap!=='undefined'&&im instanceof ImageBitmap) g.setTransform(1,0,0,-1,0,256); g.drawImage(im,0,0,256,256); return g.getImageData(0,0,256,256).data; }
async function denizMaske(x,y,z){                // deniz olabilecek yerler; kara karosunda null
  if (!ELEV.on||z<3) return null; const ez=Math.min(ELEV.maxZ,Math.max(0,z-2)), k=2**(z-ez), w=256/k, ox=(x%k)*w, oy=(y%k)*w;
  const f=await Promise.race([elevTile(ez,Math.floor(x/k),Math.floor(y/k)).catch(()=>null),new Promise(r=>setTimeout(r,1400,null))]); if (!f) return null;
  const n=65, M=new Float32Array(n*n), M2=new Float32Array(n*n), M3=new Float32Array(n*n); let top=0; for (let j=0;j<n;j++) for (let i=0;i<n;i++) { const e=sampleT(f,ox+i/(n-1)*w,oy+j/(n-1)*w), m=e<=.6?1:e>=3.4?0:(3.4-e)/2.8; M[j*n+i]=m; M2[j*n+i]=e<=7?1:e>=16?0:(16-e)/9; M3[j*n+i]=e<=.25?1:0; top+=m; } return top<6?null:{M,M2,M3,n};
}
function denizPix(d,{M,M2,M3,n},S,x,y,z){           // S: katmanın ham renk uzayında deniz rengi
  const duz=q=>M3[q]+M3[q+1]+M3[q+n]+M3[q+n+1]>3;   // yükseklik tam sıfır: yeşil görünen koy suyu (Jamaica Koyu), koyu ve pürüzsüzse deniz sayılır
  const h=(n-1)/256, kp=kopruSil(x,y,z), K=S.slice(); if (kp) { let t=0, a=[0,0,0]; for (let j=4;j<256;j+=8) for (let i=4;i<256;i+=8) { if (kp(i,j)>0||M[q0(j*h|0,i*h|0,n)]<.95) continue; const p=(j*256+i)*4, R=d[p],G=d[p+1],B=d[p+2], L=R*.3+G*.6+B*.1; if (L>95) continue; const q=.8*Math.max(0,Math.min(1,(B*1.15+13-Math.max(R,G*.92))/14))*(L<45?1:(105-L)/60); a[0]+=R+(S[0]-R)*q; a[1]+=G+(S[1]-G)*q; a[2]+=B+(S[2]-B)*q; t++; } if (t>12) for (let c=0;c<3;c++) K[c]=a[c]/t; } for (let j=0,p=0;j<256;j++) { const v=j*h, a=v|0, fv=v-a; for (let i=0;i<256;i++,p+=4) { const u=i*h, b=u|0, fu=u-b, q=a*n+b, w2=(M2[q]*(1-fu)+M2[q+1]*fu)*(1-fv)+(M2[q+n]*(1-fu)+M2[q+n+1]*fu)*fv; if (w2<.05) continue;
    if (kp) { const q=kp(i,j)*Math.min(1,((M[q0(a,b,n)]+M[q0(a,b,n)+n+1])/2)*1.5); if (q>.02) { const g=((i*73856093^j*19349663)>>>0)%7-3; d[p]+=(K[0]+g-d[p])*q; d[p+1]+=(K[1]+g-d[p+1])*q; d[p+2]+=(K[2]+g-d[p+2])*q; continue; } }
    const R=d[p], G=d[p+1], B=d[p+2], L=R*.3+G*.6+B*.1; let su=(B*1.15+13-Math.max(R,G*.92))/14; if (su<1&&L<72&&G>=R&&duz(q)) { const o=i>3?p-16:p+16, r=j>3?p-4096:p+4096, k=Math.abs(d[p+2]-d[o+2])+Math.abs(d[p+2]-d[r+2])+Math.abs(R-d[o])+Math.abs(R-d[r]); su=Math.max(su,(1-k/40)*Math.min(1,(72-L)/14)); } if (su<=0) continue; if (L>105) continue; const m=Math.max((M[q]*(1-fu)+M[q+1]*fu)*(1-fv)+(M[q+n]*(1-fu)+M[q+n+1]*fu)*fv,L<40?w2*Math.min(1,(40-L)/16):0); if (m<.05) continue; const t=.8*m*Math.min(1,su)*(L<45?1:(105-L)/60); d[p]=R+(S[0]-R)*t; d[p+1]=G+(S[1]-G)*t; d[p+2]=B+(S[2]-B)*t; } }
  return {width:256,height:256,arrayBufferView:new Uint8Array(d.buffer)};
}
async function denizDuzelt(im,x,y,z,S){ if (!im||!(im.width>1)) return im; const q=await denizMaske(x,y,z); if (!q) return im; await nefes(); return denizPix(karoOku(im),q,S,x,y,z); }
const q0=(a,b,n)=>a*n+b;
function denizli(prov,S,U){ const f=prov.requestImage; prov.requestImage=function(x,y,z,r){
  if (HI.hz===null) return undefined; if (HI.hz) { if (HI.karo>=26) return undefined; HI.karo++; return isle(HI.w.length>1?((x>>2)+(y>>2))&1:0,{t:'karo',u:U(z,x,y),x,y,z,S,bmp:HI.bmp}).finally(()=>HI.karo--); }   // iki işçiye paylaştır
  const p=f.call(this,x,y,z,r); return p&&p.then(im=>denizDuzelt(im,x,y,z,S).catch(()=>im)); }; return prov; }
/* arazi + su maskesi. Farklı ayrıntıdaki komşu karolar dik dağlarda birbirine değmez, aradan gökyüzü beyaz şerit gibi görünür: karo eteği uzatılır */
function etekUzat(){ const P=C.HeightmapTerrainData.prototype; if (Object.getOwnPropertyDescriptor(P,'_skirtHeight')) return; Object.defineProperty(P,'_skirtHeight',{configurable:true,get(){ return this._etek; },set(v){ this._etek=v===undefined?v:Math.min(v*6,2500); }}); }
function araziKur(merc){
  etekUzat();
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
    float yk=1.0-smoothstep(700.0,4500.0,d); float pul=pow(rv,mix(46.0,260.0,yk))*mix(.34,1.5,yk)+pow(rv,mix(12.0,34.0,yk))*mix(.13,.22,yk);   // yüksekten dalgalar seçilmez: güneş sert bir disk değil, yayvan bir parıltıdır
    float kb=smoothstep(.42,.68,m)*(1.0-smoothstep(.86,.985,m))*(1.0-smoothstep(1500.0,5200.0,d)); float kf=0.0;   // kıyıya yürüyen köpük: maske kıyıya doğru azalır
    if (kb>0.0) { float ds=texture(u_oceanNormalMap,uv/170.0).x; kf=kb*smoothstep(.3,.98,sin(m*19.0+t*.8+ds*7.0))*smoothstep(.36,.66,texture(u_oceanNormalMap,uv.yx/31.0+t*.004).y)*.8; }
    c=mix(c,vec3(.93,.96,.97)*min(czm_lightColor,vec3(1.0)),kf); vec3 r=mix(c,gok,min(.62,fr*.85)*(1.0-kf))+czm_lightColor*pul+vec3(n.x+n.y)*.018*c.b*4.0;
    return vec4(mix(c,r,su*uzak*gun),img.a);
#endif
}
`;
function dalgaDoku(globe){                       // Cesium dalga dokusunu tekrarsız kurar: desen dışında kenar rengi uzayıp denizde çizgi olur. Yinelet, uzakta mipmap ile yumuşat
  let d; Object.defineProperty(globe,'_oceanNormalMap',{configurable:true,get:()=>d,set(v){ d=v; if (!v) return;
    v.generateMipmap(); v.sampler=new C.Sampler({wrapS:C.TextureWrap.REPEAT,wrapT:C.TextureWrap.REPEAT,minificationFilter:C.TextureMinificationFilter.LINEAR_MIPMAP_LINEAR,magnificationFilter:C.TextureMagnificationFilter.LINEAR,maximumAnisotropy:4}); }});
}
function suKur(globe){                           // Cesium su gölgelendiricisinin yerine uydu görüntüsünü koruyan sürüm
  try { const src=globe._surfaceShaderSet.baseFragmentShaderSource.sources, i=src.length-1, g=src[i], k=g.indexOf('float waveFade(float'), a=k<0?-1:g.lastIndexOf('#ifdef SHOW_REFLECTIVE_OCEAN',k); if (a<0) throw 0;
    src[i]=g.slice(0,a)+'#ifdef SHOW_REFLECTIVE_OCEAN\n'+SU_GLSL+'\n#endif\n'; dalgaDoku(globe); globe.oceanNormalMapUrl=DALGA; globe.showWaterEffect=true; } catch { globe.showWaterEffect=false; }
}
