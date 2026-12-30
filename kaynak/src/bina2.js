const BINA_VS=`
in vec4 a_p; in vec2 a_v; in vec4 a_c; in vec4 a_n;
uniform vec2 u_olc; uniform vec4 u_g; uniform vec4 u_b;
out vec2 v_w; out vec2 v_uv; out vec4 v_c; out vec3 v_n; out vec3 v_ec; flat out float v_s;
void main(){
  vec3 p=vec3(a_p.xy*.05,a_p.z*.1); float h=a_v.x*.1, d=distance(p.xy,u_g.xy), k=u_b.x*(1.-smoothstep(u_g.z,u_g.w,d));
  p.z-=max(h,0.)*(1.-k)+45.*(1.-smoothstep(0.,.12,k)); v_w=vec2(a_p.w*.1,h); v_uv=vec2(.5+p.x/u_olc.x,.5+p.y/u_olc.y); v_c=a_c; v_n=czm_normal*a_n.xyz; v_s=a_v.y/32767.;
  vec4 e=czm_modelView*vec4(p,1.); v_ec=e.xyz; gl_Position=czm_modelViewProjection*vec4(p,1.);
}`;
const BINA_FS=`
in vec2 v_w; in vec2 v_uv; in vec4 v_c; in vec3 v_n; in vec3 v_ec; flat in float v_s;
uniform sampler2D u_sat; uniform vec4 u_b; uniform vec4 u_n; uniform vec3 u_sis;
float hs(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
vec2 orten(vec2 q, vec2 lo, vec2 hi){ vec2 w=max(fwidth(q),vec2(1e-4)), f=fract(q), c=smoothstep(lo-w,lo+w,f)*(1.-smoothstep(hi-w,hi+w,f)); return mix(c,hi-lo,smoothstep(vec2(.3),vec2(.85),w)); }
void main(){
  float t=floor(v_c.a*255.+.5); vec3 n=normalize(v_n), V=normalize(-v_ec), up=czm_normal[2], L=czm_lightDirectionEC; if(dot(n,V)<-.2) n=-n;
  float ge=u_n.x, gun=max(dot(n,L),0.), gu=max(dot(up,L),.15), yz=dot(n,up); vec3 c; float isik=0.; vec3 em=vec3(0.);
  if(t>6.5){ vec2 w=fwidth(v_w)+1e-3; float y2=.64+.06*yz+.45*gun*(1.-ge*.6);
    if(t<7.5){ float e=abs(v_w.y), s=abs(fract(v_w.y/3.6)-.5), ser=1.-smoothstep(.04,.04+w.y/3.6+.02,.5-s), kes=step(fract(v_w.x/18.),.5); c=mix(vec3(.31,.32,.33),vec3(.8),ser*mix(kes,.5,smoothstep(3.,9.,w.x))*.7*(1.-smoothstep(1.,2.5,w.y)))*y2; vec2 q=vec2(fract(v_w.x/32.)-.5,0.); em=vec3(1.,.78,.46)*mix(exp(-abs(q.x)*9.)*.9,.34,smoothstep(8.,24.,w.x)); isik=1.; }
    else { vec2 q; float o; if(t<8.5){ q=vec2(v_w.x/17.,0.); o=clamp(.9/17./max(w.x/17.,.053),0.,1.)*smoothstep(.5-max(w.x/17.,.027),.5,abs(fract(q.x)-.5)); if(w.x>6.) o=.11; c=vec3(.72,.74,.75)*y2; em=v_c.rgb*(.5+.5*smoothstep(60.,0.,v_w.y)); isik=.8; if(ge>.4) o=max(o,.16); }
      else { float b=max(3.6,min(9.,v_w.y*-.02+9.)); vec2 p=v_w/b; vec2 d1=abs(fract(vec2(p.x+p.y,p.x-p.y))-.5), yt=abs(fract(v_w.yy/(b*2.))-.5); float f=max(w.x,w.y)/b, k=.11; o=max(max(1.-smoothstep(k,k+f*.7,.5-d1.x),1.-smoothstep(k,k+f*.7,.5-d1.y)),1.-smoothstep(.06,.06+f*.5,.5-yt.x)); o=mix(o,.55,smoothstep(.35,1.1,f)); c=v_c.rgb*y2; em=vec3(1.,.72,.3); isik=.75; }
      if(o<.04+.92*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))) discard; } }
  else if(t<.5||(t>4.5&&t<5.5)){ vec3 a=texture(u_sat,v_uv).rgb, b=t>4.5?textureLod(u_sat,v_uv,3.5).rgb:a; c=mix(a,mix(b,v_c.rgb,.35),t>4.5?.75:0.); c*=mix(1.,(.66+.5*gun)/(.66+.5*gu),.8); }
  else {
    c=v_c.rgb; vec3 r=reflect(-V,n); float ry=dot(r,up), fr=pow(1.-clamp(dot(n,V),0.,1.),4.); vec3 gok=mix(vec3(.42,.45,.46),mix(vec3(.74,.82,.9),vec3(.36,.53,.76),smoothstep(0.,.6,ry)),smoothstep(-.12,.05,ry)); float golge=(.61+.06*yz)+.48*gun*(1.-ge*.6);
    float ao=mix(.62,1.,smoothstep(-1.,9.,v_w.y));
    if(t<1.5){ vec2 q=v_w/vec2(2.5+v_s*1.5,3.15); vec2 o=orten(q,vec2(.24,.3),vec2(.74,.8)); float cam=o.x*o.y*step(.4,v_w.y); c*=golge*ao; c=mix(c,mix(vec3(.15,.19,.23),gok*.75,.22+.6*fr),cam*.86); c*=1.-.07*(1.-orten(q,vec2(0.,.05),vec2(1.,.97)).y);
      vec2 id=floor(q); float y=hs(id+floor(v_s*997.)), uz=smoothstep(.3,1.,max(fwidth(q.x),fwidth(q.y))); isik=cam*mix(step(.66,y),.27,uz); em=mix(vec3(1.,.72,.38),vec3(.95,.93,.86),step(.9,hs(id.yx+3.)))*(.55+.45*y); }
    else if(t<2.5){ vec2 q=v_w/vec2(1.6+v_s*.8,3.7); vec2 o=orten(q,vec2(.07,.2),vec2(.95,.98)); float cam=o.x*o.y; vec3 g=mix(c*.72,gok,.42+.5*fr); c=mix(c*golge,g*(.74+.36*gun)*mix(.86,1.06,smoothstep(0.,140.,v_w.y)),cam)*ao; c+=pow(max(dot(r,L),0.),90.)*.5*cam*(1.-ge);
      vec2 id=floor(q/vec2(2.,1.)); float y=hs(id+floor(v_s*997.)), uz=smoothstep(.3,1.,max(fwidth(q.x),fwidth(q.y))); isik=cam*mix(step(.6,y),.25,uz); em=mix(vec3(1.,.8,.5),vec3(.9,.94,1.),step(.78,v_s))*(.5+.4*y); }
    else if(t<3.5){ float q=v_w.x/1.1, w=fwidth(q); c*=golge*ao*(1.-.07*(1.-smoothstep(.2,.8,w))*step(.5,fract(q))); }
    else if(t>5.5){   /* terminal ve hangar: açık renk metal, kat boyu cam şerit, üstte saçak */
      float H=v_s*327.67, w=fwidth(v_w.y)+1e-3, k=max(1.,floor((H-1.6)/6.)), b=(H-1.6)/k, y=v_w.y/b, f=fract(y)*b, ic=step(0.,v_w.y)*step(y,k); float cam=smoothstep(1.3-w,1.3+w,f)*(1.-smoothstep(b-.9-w,b-.9+w,f))*ic; vec2 q=vec2(v_w.x/2.4,0.); float wx=fwidth(q.x), dk=mix(smoothstep(.03,.03+wx+.01,.5-abs(fract(q.x)-.5)),.93,smoothstep(.2,.7,wx));
      c=mix(c,vec3(.8,.82,.83),.55)*golge*ao; vec3 g=mix(vec3(.17,.23,.28),gok,.34+.5*fr)*(.78+.3*gun); c=mix(c,g,cam*dk*.92); c*=1.-.22*smoothstep(H-1.7-w,H-1.7,v_w.y)*(1.-smoothstep(H-1.5,H-1.5+w,v_w.y)); isik=cam*dk*.75; em=vec3(1.,.86,.62)*(.7+.3*hs(vec2(floor(v_w.x/9.6),floor(y)))); }
    else c*=golge*ao;
  }
  c=mix(vec3(0.),c,u_b.y); c=czm_saturation(c,u_b.z); c=mix(c,vec3(4.,9.,24.)/255.,u_b.w);
  c+=em*isik*ge*.85; if(t>.5&&(t<4.5||t>5.5&&t<6.5)) c+=v_c.rgb*vec3(1.,.66,.34)*.3*exp(-max(v_w.y,0.)/5.)*ge;
  if(u_n.y>.5) c=czm_fog(length(v_ec),c,u_sis,czm_fogVisualDensityScalar);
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
const resim=u=>new Promise(r=>{ const i=new Image(); i.crossOrigin='anonymous'; i.onload=()=>r(i); i.onerror=()=>r(null); i.src=u; });
const ESRI_U=(z,x,y)=>`https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${z}/${y}/${x}?blankTile=false`, S2_U=(z,x,y)=>`https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless-2025_3857/default/g/${z}/${y}/${x}.jpg`;
async function uyduKaro(x,y,kat){                // 14. seviye karonun uydu görüntüsü: kat 1 -> 512, 2 -> 1024
  const s2=opt.img==='s2', n=2**kat; if (HI.hz) return isle(1,{t:'uydu',kat,s2,u0:(s2?S2_U:ESRI_U)(14,x,y),u:s2?[]:[...Array(n*n)].map((_,k)=>ESRI_U(14+kat,x*n+k%n,y*n+(k/n|0)))}); const N=s2?256:256*n, c=document.createElement('canvas'); c.width=c.height=N; const g=c.getContext('2d'); const a=await resim((s2?S2_U:ESRI_U)(14,x,y)); if (a) g.drawImage(a,0,0,N,N); if (!s2) await Promise.all([...Array(n*n)].map(async(_,k)=>{ const i=k%n, j=k/n|0, im=await resim(ESRI_U(14+kat,x*n+i,y*n+j)); if (im) g.drawImage(im,i*256,j*256,256,256); })); return c;
}
const binaFlat=(la0,la1,lo,dl)=>FLAT.reduce((s,q)=>s+(q.b[0]<la0&&q.b[1]>la1&&Math.abs(wrap(q.lo-lo))<q.dl+dl?1:0),typeof RAY!=='undefined'&&RAY.duz?1e4:0);
async function binaZemin(x,y){                   // karonun 33x33 zemin yüksekliği, araziyle aynı kaynaktan
  const N=33, H=new Float32Array(N*N); if (!ELEV.on) return H; if (RAY.duz) { const g=await rayGrid(x,y,14,N); if (g) return g; } const s=2**(14-ELEV.maxZ), tx=Math.floor(x/s), ty=Math.floor(y/s), f=await elevTile(ELEV.maxZ,tx,ty).catch(()=>null); if (!f) return H; const w=256/s, ox=(x/s-tx)*256, oy=(y/s-ty)*256, n=2**14, fl=binaFlat(mercLat(y/n),mercLat((y+1)/n),wrap(((x+.5)/n*2-1)*Math.PI),Math.PI/n);
  for (let j=0;j<N;j++) for (let i=0;i<N;i++) { let h=sampleT(f,ox+i/(N-1)*w,oy+j/(N-1)*w); if (fl) h=flatAt({lat:mercLat((y+j/(N-1))/n),lon:wrap(((x+i/(N-1))/n*2-1)*Math.PI)},h); H[j*N+i]=h; } return H;
}
function binaBos(x,y){                           // taksi yolu ve pist üstündeki binalar gösterilmez
  const o=[], n=2**14, ek=(I,m,a)=>{ const p=frM(I.a,m), X=((p.lon/(2*Math.PI)+.5)*n-x)*4096, Y=(mercY(p.lat)*n-y)*4096; if (X>-800&&Y>-800&&X<4896&&Y<4896) o.push([X,Y,a]); }; let hava=false; const la=mercLat((y+.5)/n), lo=wrap(((x+.5)/n*2-1)*Math.PI);
  for (const I of shown) { if (dist(I.a,{lat:la,lon:lo})>9e3) continue; hava=true; if (I.G) { I.G.N.forEach(q=>ek(I,q.p,9000)); for (const e of I.G.E) { const A=I.G.N[e.a].p, B=I.G.N[e.b].p, u=V2.sub(B,A), m=Math.floor((e.l||0)/18); for (let i=1;i<m;i++) ek(I,V2.add(A,u,i/m),9000); } for (const s of I.stands) { const c=I.G.N[s.n].p; for (let i=0;i<8;i++) ek(I,[c[0]+16*Math.cos(i*.785),c[1]+16*Math.sin(i*.785)],5000); } } for (const r of I.rws) for (let s=0;s<=r.len;s+=40) ek(I,V2.add(r.A,r.u,s),1e9); } if (RAY.duz) for (const p of rayBos(x,y)) o.push(p); return {bos:o,hava};
}
async function binaYukle(t){
  const U=await omt(), r=await fetch(U.replace('{z}',14).replace('{x}',t.x).replace('{y}',t.y)); if (!r.ok&&r.status!==404) throw new Error('bina '+r.status); const ab=r.ok&&r.status!==204?await r.arrayBuffer():null; if (!ab||ab.byteLength<60) { t.s=3; return; }
  const [H,c]=await Promise.all([binaZemin(t.x,t.y),uyduKaro(t.x,t.y,t.kat)]); let rgb=c.rgb||null; if (!c.bmp) { const k=document.createElement('canvas'); k.width=k.height=256; const g=k.getContext('2d',{willReadFrequently:true}); g.drawImage(c,0,0,256,256); try { rgb=g.getImageData(0,0,256,256).data; } catch {} }
  const b=binaBos(t.x,t.y), R=await binaYap(ab,{z:14,x:t.x,y:t.y,H,n:33,rgb,bos:b.bos,hava:b.hava,sil:yapiSil(t.x,t.y),kose:DOKUNMA?110000:200000}); if (t.sil) return; if (!R) { t.s=3; return; } await nefes(); if (t.sil||!scene) return;
  binaGpu(t,R,c); t.s=2;
}
function binaDoku(cx,c){ const b=c.bmp, T=new C.Texture({context:cx,source:b||c,pixelFormat:C.PixelFormat.RGBA,sampler:new C.Sampler({minificationFilter:C.TextureMinificationFilter.LINEAR_MIPMAP_LINEAR,magnificationFilter:C.TextureMagnificationFilter.LINEAR,maximumAnisotropy:4})}); T.generateMipmap(); if (b) b.close(); return T; }
function binaGpu(t,R,c){
  const cx=scene.context, sh=BINA.sh||(BINA.sh=C.ShaderProgram.fromCache({context:cx,vertexShaderSource:new C.ShaderSource({sources:[BINA_VS]}),fragmentShaderSource:new C.ShaderSource({sources:[BINA_FS]}),attributeLocations:{a_p:0,a_v:1,a_c:2,a_n:3}})), rs=BINA.rs||(BINA.rs=C.RenderState.fromCache({cull:{enabled:true,face:C.CullFace.BACK},depthTest:{enabled:true},depthMask:true}));
  const D=C.ComponentDatatype, vb=C.Buffer.createVertexBuffer({context:cx,typedArray:new Uint8Array(R.v),usage:C.BufferUsage.STATIC_DRAW}), ib=C.Buffer.createIndexBuffer({context:cx,typedArray:new Uint32Array(R.i),usage:C.BufferUsage.STATIC_DRAW,indexDatatype:C.IndexDatatype.UNSIGNED_INT}), at=(index,n,d,o,nr)=>({index,vertexBuffer:vb,componentsPerAttribute:n,componentDatatype:d,normalize:!!nr,offsetInBytes:o,strideInBytes:20});
  const va=new C.VertexArray({context:cx,attributes:[at(0,4,D.SHORT,0),at(1,2,D.SHORT,8),at(2,4,D.UNSIGNED_BYTE,12,1),at(3,4,D.BYTE,16,1)],indexBuffer:ib}), m=C.Transforms.eastNorthUpToFixedFrame(C.Cartesian3.fromRadians(R.lon,R.lat,R.taban)), tx=c?binaDoku(cx,c):cx.defaultTexture; t.ort=!c;
  t.va=va; t.tx=tx; t.k=0; t.ni=R.ni; t.lod=R.lod; t.yc=Math.hypot(R.W,R.H)/2; t.R=R; R.v=R.i=null; t.g=new C.Cartesian4(); t.b=new C.Cartesian4(0,1,1,0); const olc=new C.Cartesian2(R.W,R.H);
  t.cmd=new C.DrawCommand({vertexArray:va,shaderProgram:sh,renderState:rs,modelMatrix:m,boundingVolume:new C.BoundingSphere(C.Cartesian3.fromRadians(R.lon,R.lat,R.taban+R.hmax/2),Math.hypot(R.W,R.H)/2+R.hmax+250),primitiveType:C.PrimitiveType.TRIANGLES,pass:C.Pass.OPAQUE,count:R.ni,owner:t,uniformMap:{u_sat:()=>t.tx,u_olc:()=>olc,u_g:()=>t.g,u_b:()=>t.b,u_n:()=>BINA.n,u_sis:()=>BINA.sis}});
}
function binaAt(t){ t.sil=true; BINA.T.delete(t.k0); if (t.va) t.va.destroy(); if (t.tx&&!t.ort) t.tx.destroy(); t.va=t.tx=t.cmd=null; }
const binaVar=()=>opt.bina!=='0'&&live&&ELEV.on&&C&&!!C.DrawCommand&&!!C.VertexArray;
function binaTick(dt){
  const agl=F?F.alt-F.gs:1e9, hiz=F?F.v*(F.paused?1:F.eff||1):0, ac=F&&binaVar()&&!isG()&&scene.globe.show; const hed=ac&&agl<3600&&hiz<1500?1-smooth(2500,3500,agl):0; BINA.k+=clamp(hed-BINA.k,-dt*.8,dt*.8);
  if (!BINA.prim&&ac) { BINA.n=new C.Cartesian4(); BINA.sis=new C.Cartesian3(); BINA.prim=scene.primitives.add({show:true,update(f){ if (!this.show||!f.passes.render) return; if (BINA.k>=.01) for (const t of BINA.T.values()) if (t.cmd&&t.n>0) f.commandList.push(t.cmd); for (const y of YAPI.L) if (y.cmd&&y.gor) f.commandList.push(y.cmd); },isDestroyed(){ return false; },destroy(){}}); }
  if (!BINA.prim) return; yapiTick(dt,ac,agl); if (!F||BINA.k<.01&&hed===0) { if (BINA.T.size&&(BINA.bos=(BINA.bos||0)+dt)>(F?25:1)) for (const t of [...BINA.T.values()]) binaAt(t); return; } BINA.bos=0;
  const R=BINA.R=(opt.q==='3'?6800:DOKUNMA?opt.q==='1'?2600:4200:5600)*BINA.r*(1+clamp(agl,0,2400)/7000), e=layers.esri, ny=layers.koyu&&layers.koyu.show?layers.koyu.alpha:0; BINA.n.x=smooth(.3,.95,NIGHT.d); BINA.n.y=scene.fog.enabled?1:0; { const a=clamp(agl/1500,0,1.6)*(1-smooth(0,.4,NIGHT.d)), g=1-smooth(0,.4,NIGHT.d); BINA.sis.x=.018*a; BINA.sis.y=.036*g+.08*a; BINA.sis.z=.056*g+.125*a; }
  const ust=Math.round((DOKUNMA?6e4:1.2e5)*(opt.q==='3'?2:BINA.r)); for (const t of BINA.T.values()) { if (!t.cmd) continue; t.k=Math.min(1,t.k+dt*.9); const k=t.k*t.k*(3-2*t.k); t.b.x=k*BINA.k; t.b.y=e.brightness; t.b.z=e.saturation; t.b.w=ny; const x=wrap(F.lon-t.lo)*Math.cos(t.la)*RE, y=(F.lat-t.la)*RE, d=Math.hypot(x,y); t.g.x=x; t.g.y=y; t.g.z=R*.7; t.g.w=R; t.d=d; t.n=d>R+t.yc?0:d>R*.66?Math.min(t.lod[0],ust):d>R*.4?Math.min(t.lod[1],ust*2.2):t.ni; t.n-=t.n%3; t.cmd.count=t.n; }
  if ((BINA.t-=dt)>0) return; BINA.t=.3;
  const n=2**14, w=2*Math.PI*RE*Math.cos(F.lat)/n, il=Math.min(R*.35,hiz*5), o=dest(F,F.hdg,il), fx=(o.lon/(2*Math.PI)+.5)*n, fy=mercY(o.lat)*n, m=Math.ceil(R/w), L=[]; for (let j=-m;j<=m;j++) for (let i=-m;i<=m;i++) { const x=Math.floor(fx)+i, y=Math.floor(fy)+j, d=Math.hypot(x+.5-fx,y+.5-fy)*w; if (d<R+w*.35&&y>=0&&y<n) L.push([d,((x%n)+n)%n,y]); } L.sort((a,b)=>a[0]-b[0]); const en=opt.q==='3'?60:DOKUNMA?24:40; L.length=Math.min(L.length,en); const ist=new Set(L.map(q=>q[1]+'/'+q[2]));
  for (const t of [...BINA.T.values()]) { const d=dist({lat:t.la,lon:t.lo},F); if (!ist.has(t.k0)&&(d>R+w*1.3||BINA.T.size>en+6)) { binaAt(t); continue; } if (t.s===2&&t.kat<2&&d<R*.45&&!t.yen&&opt.img!=='s2') { t.yen=1; uyduKaro(t.x,t.y,2).then(c=>{ if (t.sil||!t.tx) return; const e=t.tx; t.tx=binaDoku(scene.context,c); t.kat=2; e.destroy(); }).catch(()=>{}); } if (t.s>=2&&t.fl!==binaFlat(t.l1,t.l0,t.lo,Math.PI/n)) binaAt(t); }
  if (hiz>900) return; if (BINA.hata>=6&&(BINA.ara=(BINA.ara||0)+.3)<45) return; if (BINA.ara) { BINA.ara=0; BINA.hata=3; } for (const [d,x,y] of L) { if (BINA.yuk>=3) break; const k0=x+'/'+y; if (BINA.T.has(k0)) continue; const l1=mercLat(y/n), l0=mercLat((y+1)/n), lo=wrap(((x+.5)/n*2-1)*Math.PI), t={x,y,k0,s:1,k:0,kat:d<R*.5?2:1,la:mercLat((y+.5)/n),lo,l0,l1,fl:binaFlat(l1,l0,lo,Math.PI/n)}; BINA.T.set(k0,t); BINA.yuk++; binaYukle(t).then(()=>{ BINA.hata=0; },e=>{ BINA.hata++; t.s=4; setTimeout(()=>{ if (BINA.T.get(k0)===t) BINA.T.delete(k0); },12000); }).finally(()=>BINA.yuk--); }
}

function yapiSil(x,y){ const n=2**14, o=[]; const ek=(la,lo,r)=>{ const X=((lo/(2*Math.PI)+.5)*n-x)*4096, Y=(mercY(la)*n-y)*4096; if (X>-400&&Y>-400&&X<4500&&Y<4500) o.push([X,Y,r/(2*Math.PI*RE*Math.cos(la)/n/4096)]); }; ek(EYFEL.la,EYFEL.lo,90); for (const k of KOPRU) for (const s of [-k.L/2,k.L/2]) ek(k.la+s*k.u[1]/6367000,k.lo+s*k.u[0]/(6378137*Math.cos(k.la)),48); for (const id in UNSIL) for (const [a,b,r] of UNSIL[id]) ek(...unEk(UNY[id],a,b),r); return o.length?o:null; }
function yapiTick(dt,ac,agl){                    // köprüler ve kule: 16 km içindeyken
  const e=layers.esri, ny=layers.koyu&&layers.koyu.show?layers.koyu.alpha:0, say=(YAPI.t-=dt)<0; if (say) YAPI.t=1; for (const y of YAPI.L) { if (say) { const d=F&&ac&&agl<7000?dist({lat:y.la,lon:y.lo},F):1e9; y.gor=d<16000; if (d<24000&&!y.s) { y.s=1; yapiYukle(y).then(R=>{ binaGpu(y,R,null); y.g.z=1e8; y.g.w=2e8; y.s=2; }).catch(()=>{ y.s=0; }); } else if (d>60000&&y.s===2) { y.va.destroy(); y.va=y.cmd=null; y.s=0; } }
    if (y.cmd) { y.b.x=1; y.b.y=e.brightness; y.b.z=e.saturation; y.b.w=ny; } } unluTick(dt,ac,agl); }
