/* ---------- 3B yolcu kabini (Blender ile hazırlandı, bizim tasarım) ----------
   Işık önceden hesaplanmıştır: baseColor pencereden gelen gök ışığı, emissive kabin lambaları. İkisi saate göre karışır; güneş lekeleri pencerelerden anında hesaplanır.
   Model yalnız kabine girince indirilir, çıkınca bellekten silinir. Eksen: +x sol, +y yukarı, +z burun; başlangıç gövdenin ortasında, tabanda. */
const KBMETA=/*KABMETA*/{}, KB={m:null,id:null,yuk:0,hazir:false,hata:null};
/* bir uçakta birkaç bölüm olabilir: [dosya eki, ad]. Eki boş olan ilk bölüm uçuşta önce açılır ve ötekiler inmezse geri dönülür.
   Seçili bölüm F.bolum'da (sıra numarası) durur, yeni uçuşta sıfırlanır; bellekte hep tek bölüm vardır. */
const KBBOL={dargovde:[['','Ekonomi'],['_biz','Business']],genisgovde:[['','Business'],['_eko','Ekonomi']],dev:[['','Süit'],['_biz','Business'],['_eko','Ekonomi']]};
const kbBol=()=>(KBBOL[F.P.id]||[['','']]).filter(q=>!q[0]||KBMETA[F.P.id+q[0]]), kbSec=()=>kbBol()[F.bolum||0]||kbBol()[0];
const kbId=()=>F.P.id+kbSec()[0], kbM=()=>KBMETA[kbId()], kbIki=()=>kbVar()&&kbBol().length>1;
const kbVar=()=>!!(F&&!F.uzay&&KBMETA[F.P.id]&&F.model&&F.model._gercek&&KB.hata!==F.P.id), kbIc=()=>view.mode===2||view.mode===8, kbAcik=()=>kbIc()&&KB.hazir&&F&&KB.id===kbId();
/* Bölüm tuşu: perde kapanır, öteki bölüm yüklenir, perde açılır */
let kbPT=0;
function kbPerde(on){ clearTimeout(kbPT); $('perde').classList.toggle('on',on); if (on) kbPT=setTimeout(()=>kbPerde(false),12000); }
function kbBolum(hedef){ if (!F||F.yol||!kbIc()||!kbIki()||KB.yuk||$('perde').classList.contains('on')) return; const me=F; kbPerde(true); setTimeout(()=>{ if (F!==me||!kbIc()) { kbPerde(false); return; } F.bolum=(hedef??(F.bolum||0)+1)%kbBol().length; kbSil(); view.yaw=view.pitch=0; view.zoom=1; paintHud(); },420); }
function kbBoya(){ const b=$('bBolum'), on=!!F&&!F.yol&&kbIc()&&kbIki(); if (b.hidden===on) b.hidden=!on; if (on) b.lastElementChild.textContent=kbSec()[1]; else if (!(F&&F.yol&&kbIc())&&$('perde').classList.contains('on')) kbPerde(false); }
function kbSil(){ if (KB.m) { try { scene.primitives.remove(KB.m); } catch {} } KB.m=null; KB.id=null; KB.hazir=false; }
/* güneş hangi camdan giriyor? k: camın kenarına göre uzaklık (1 kenar), t: ışının cama kadar yolu */
const KB_CAM={ acik:M=>`float x=u_s.x<0.?-1.:1., t1=clamp((x*${M.acik[0].toFixed(3)}-p.x)/(abs(u_s.x)<1e-3?x*1e-3:u_s.x),0.,9.); vec3 c=p+u_s*t1; float S=mix(${M.acik[1].toFixed(3)},${M.acik[2].toFixed(3)},clamp((c.z-(${M.acik[3].toFixed(3)}))/${(M.acik[4]-M.acik[3]).toFixed(3)},0.,1.)); k=1.-(c.y-S)*4.; t=min(t1,.5);`,   // üstü açık: güneş yan duvarın üstünden giriyor mu
  boru:M=>`vec2 a=vec2(p.x,p.y-u_b.y), s=u_s.xy; float A=dot(s,s), B=dot(a,s), R=u_b.x+.13, D=B*B-A*(dot(a,a)-R*R); if(D>0.&&A>1e-4){ t=(sqrt(D)-B)/A; vec3 c=p+u_s*t; float z=mod(c.z,u_b.z)-u_b.z*.5; k=${M.yuv?`length(vec2(z,c.y-u_b.w))/${M.yuv.toFixed(3)}`:'kose(vec2(z,c.y-u_b.w)/(vec2(.112,.166)*u_pk),3.2)'}; ${M.goz.cik?`if(c.z<${(M.ara[0]*M.D).toFixed(2)}||c.z>${(M.ara[1]*M.D).toFixed(2)}) k=9.;`:''} }`,
  duz:M=>`float t1=(sign(u_s.x)*${M.yarim||'.97'}-p.x)/(abs(u_s.x)<1e-3?1e-3:u_s.x), t2=(1.53-p.y)/max(u_s.y,1e-3); vec3 c=p+u_s*t1;
    ${M.camlar.map(q=>`cam(kose(vec2(c.z-(${q[0].toFixed(3)}),c.y-1.05)/vec2(${q[1].toFixed(3)},${q[2].toFixed(3)}),${q[3].toFixed(1)}),t1,k,t);`).join(' ')}
    ${M.tcam?'if(u_s.y>.02){ c=p+u_s*t2; cam(kose(vec2(abs(c.x)-.42,c.z-1.20)/vec2(.27,.41),5.),t2,k,t); }':''}
    float e=${M.yarim?'0.':'dot(u_s,vec3(0.,.80,.60))'}; if(e>.02){ t1=(2.56-dot(p,vec3(0.,.80,.60)))/e; c=p+u_s*t1; cam(kose(vec2(abs(c.x)-.42,c.z-2.31)/vec2(.36,.46),5.),t1,k,t); }`};   // yan camlar, tavan camı, ön cam
const KB_FS=M=>`float kose(vec2 e,float n){ e=abs(e); return pow(pow(e.x,n)+pow(e.y,n),1./n); }
void cam(float a,float b,inout float k,inout float t){ if(b>0.&&a<k){ k=a; t=b; } }
void fragmentMain(FragmentInput fsInput, inout czm_modelMaterial m){
  vec3 q=fsInput.attributes.positionEC-u_o, n=normalize(cross(dFdx(q),dFdy(q))); if(dot(n,fsInput.attributes.positionEC)>0.) n=-n;
  vec3 p=vec3(dot(q,u_x),dot(q,u_y),dot(q,u_z)), N=vec3(dot(n,u_x),dot(n,u_y),dot(n,u_z));
  float gn=0.; float nl=dot(N,u_s);
  if(u_gc.w>.001&&nl>0.){                                                          // güneşe doğru ışın: gövdeyi pencerede mi deliyor?
    float k=9., t=0.; ${M.acik?KB_CAM.acik(M):M.camlar?KB_CAM.duz(M):KB_CAM.boru(M)}
    float w=.03+.05*min(t,3.); gn=smoothstep(1.+w,1.-w,k)*exp(-t*.28)*${M.camlar||M.acik?'smoothstep(0.,.3,nl)*.85':'min(nl*1.6,1.)'}; }
  ${M.ekr?`vec2 T=fsInput.attributes.texCoord_0; if(T.x>.505){ vec2 e=vec2((T.x-.51)/.49,T.y), ex=dFdx(e), ey=dFdy(e); if(ex.x*ey.y-ex.y*ey.x>0.) e.x=1.-e.x; m.diffuse=pow(texture(u_ekr,e).rgb,vec3(2.2)); m.emissive=vec3(0.); return; }   // canlı ekran; aynalanmış bölmede yazı ters çıkmasın`:''}
  vec3 gok=m.diffuse, lam=m.emissive; float yan=.5+.5*clamp(p.x*sign(u_s.x)/u_b.x,-1.,1.);        // güneşli yanın karşısı daha sıcak
  vec3 c=gok*(u_g+u_gc.rgb*u_gc.w*(.10+.10*(1.-yan)))+lam*u_l; c+=(gok*1.5+.04)*u_gc.rgb*u_gc.w*gn*${M.acik?'.9':'3.'};
  c=c/(1.+max(0.,max(c.r,max(c.g,c.b))-.6)*.55); m.diffuse=c; m.emissive=vec3(0.); }`;
async function kbKur(){
  if (!kbVar()||KB.yuk||(KB.m&&KB.id===kbId())) return; const id=kbId(), me=F; kbSil(); if (DOKUNMA) kModelSil(); KB.yuk=1;   // telefonda kokpit ve kabin aynı anda bellekte durmaz
  KB.id=id;
  try { const r=await fetch('u/i_'+id+'.glb'); if (!r.ok) throw new Error('kabin '+r.status); const veri=new Uint8Array(await r.arrayBuffer()); if (F!==me||!kbIc()||id!==kbId()) throw 0;
    const bas=JSON.parse(new TextDecoder().decode(veri.subarray(20,20+new DataView(veri.buffer).getUint32(12,true)))), ekr=(bas.asset.extras||{}).ekran||0;   // canlı ekran sayısı
    const U=C.UniformType, V=()=>({type:U.VEC3,value:new C.Cartesian3()}), M={...KBMETA[id],ekr};
    const sh=new C.CustomShader({lightingModel:C.LightingModel.UNLIT,uniforms:{u_o:V(),u_x:V(),u_y:V(),u_z:V(),u_s:V(),u_g:V(),u_l:V(),u_gc:{type:U.VEC4,value:new C.Cartesian4()},u_pk:{type:U.FLOAT,value:M.pk||1},u_b:{type:U.VEC4,value:new C.Cartesian4(M.R,M.uc,M.pen,M.pu)},...ekr?{u_ekr:{type:U.SAMPLER_2D,value:new C.TextureUniform({typedArray:new Uint8Array([12,36,54,255]),width:1,height:1,repeat:false})}}:{}},fragmentShaderText:KB_FS(M)});
    const m=await C.Model.fromGltfAsync({url:veri,basePath:'kabin/'+id+'/',customShader:sh,allowPicking:false,incrementallyLoadTextures:false,backFaceCulling:false,shadows:C.ShadowMode.DISABLED,environmentMapOptions:CEVRESIZ});
    if (F!==me||!kbIc()||id!==kbId()) { m.destroy(); throw 0; } m._sh=sh; m.show=true; scene.primitives.add(m); KB.m=m; KB.ekr=ekr; kbYer();
    m.readyEvent.addEventListener(()=>{ if (KB.m!==m) return; KB.hazir=true; paintHud(); kbPerde(false); });
  } catch (e) { if (e) { console.warn('kabin modeli',e); kbPerde(false); if (F===me&&id!==F.P.id) { const ad=kbSec()[1]; F.bolum=0; toast(ad+' bölümü yüklenemedi. Biraz sonra yeniden dene.'); paintHud(); } else KB.hata=id; if (F===me&&KB.hata===id&&view.mode===8) setView(2); } if (!KB.m) KB.id=null; }
  KB.yuk=0;
}
/* kabinde bakış: 2 cam kenarı koltuk, 8 koridor. Yakınlaştırma koltukta cama eğilmek, koridorda yürümektir. */
function kbGoz(dt){
  const h=kCanli(dt), j=kTitre(dt), z=Math.log2(view.zoom||1); let g, ya, pt; const G=kbM().goz, yan=F.yol?F.yol.s:1;
  if (view.mode===2) { const e=clamp(.45-z/2,0,1)*(1-smooth(.35,1.3,view.yaw*yan)), y=clamp(z/2.5,0,1); g=[0,1,2].map(i=>lerp(lerp(G.k[i],G.c[i],e),G.d[i],y)); g[0]*=yan; const w=clamp(view.yaw*yan,-1.9,2.7); view.yaw=w*yan; ya=yan*(w-lerp(1.12,1.42,e)); pt=lerp(-.12,-.25,e)+(G.eg||0)+view.pitch;
    /* yukarı bakınca baş eğilir ve cama yaklaşır, yoksa camdan gökyüzü görünmez; gece bakış kendiliğinden biraz gökyüzüne döner */
    const M=kbM(), gc=GOK.o&&GOK.o.show&&!M.acik?smooth(.75,1,GOK.g):0; KB.gc=KB.gcF===F&&KB.gc!==undefined?KB.gc+(gc-KB.gc)*Math.min(1,(dt||.016)*1.2):gc; KB.gcF=F; pt+=.44*KB.gc; const b=M.acik?0:smooth(.02,.5,pt); if (b) { g[1]=lerp(g[1],Math.min(g[1],(M.pu||g[1]-.02)-.11),b); g[0]=lerp(g[0],yan*lerp(Math.abs(g[0]),G.c[0],.7),b); } }
  else { const don=G.kor[3]||0, yon=Math.cos(don)<0?-1:1; g=[G.kor[0],G.kor[1],clamp(G.kor[2]-z*(G.adim||3.2)*yon,G.kor[4]??-9,G.kor[5]??8.5)]; ya=view.yaw+don; if (G.yol) { const y=G.yol, i=clamp(y.findIndex(q=>q[0]>g[2]),1,y.length-1); g[1]+=y.some(q=>q[0]>g[2])?lerp(y[i-1][2]||0,y[i][2]||0,clamp((g[2]-y[i-1][0])/(y[i][0]-y[i-1][0]),0,1)):y[y.length-1][2]||0; g[0]=y.some(q=>q[0]>g[2])?lerp(y[i-1][1],y[i][1],smooth(y[i-1][0],y[i][0],g[2])):y[y.length-1][1]; }   if (G.cik&&g[2]>G.cik) kbBolum(0);   // merdivenin başına varınca üst kat
    // don: ilk bakış yönü; business kabininde arkaya
    pt=-.13+(G.eg||0)+view.pitch+(G.cik?smooth(10.8,12.4,g[2])*.34:0); }
  const n={g:[g[0]-h.p[0]*.6,g[1]+h.p[1]*.6,g[2]+h.p[2]*.6],ya:ya+j[0]*.6+h.yaw*.4,pt:clamp(pt+j[1]*.6+h.pit*.4,-1.35,1.35),rol:h.rol*.5}; return view.mode===2&&yolBin()?yolYuru(dt,G,n):n;
}
function kbTaban(){ const w=F.b.win, M=kbM(); if (M.taban) return [0,...M.taban]; return [0,w[1]-M.pu+(M.kat||0),w[2]+(M.kay||0)+(F.yol?F.yol.z:0)]   /* kat: üst kat yüksekliği */; }
function kbYer(){
  const x=F.ax, o=F.pos, t=kbTaban(), p=x.mix(x.mix([o.x,o.y,o.z],1,x.u,t[1]),1,x.f,t[2]), m=KB.m; m.modelMatrix=new C.Matrix4(x.f[0],-x.r[0],x.u[0],p[0], x.f[1],-x.r[1],x.u[1],p[1], x.f[2],-x.r[2],x.u[2],p[2], 0,0,0,1); return p;
}
function kbTick(){   // kamera yerleştikten sonra
  const bm=F.model&&F.model._gercek&&F.model._boya, ic=kbAcik()?kbM().ic||kbM().R+.16:0; if (bm&&F.model._ic!==ic) { F.model._ic=ic; bm.setUniform('u_ic',ic); }
  if (bm&&ic) { const r=F.ax.r, k=scene.camera.positionWC, o=F.pos, e=C.Matrix4.multiplyByVector(scene.camera.viewMatrix,new C.Cartesian4(r[0],r[1],r[2],0),new C.Cartesian4()); bm.setUniform('u_or',new C.Cartesian4(e.x,e.y,e.z,(k.x-o.x)*r[0]+(k.y-o.y)*r[1]+(k.z-o.z)*r[2]));
    const u=F.ax.u, w=C.Matrix4.multiplyByVector(scene.camera.viewMatrix,new C.Cartesian4(u[0],u[1],u[2],0),new C.Cartesian4()); bm.setUniform('u_ou',new C.Cartesian4(w.x,w.y,w.z,(k.x-o.x)*u[0]+(k.y-o.y)*u[1]+(k.z-o.z)*u[2]-(kbM().icy||1e3)));
    const f=F.ax.f, Z=kbM().icz||[-1e3,1e3], h=2/(Z[1]-Z[0]), q=C.Matrix4.multiplyByVector(scene.camera.viewMatrix,new C.Cartesian4(f[0]*h,f[1]*h,f[2]*h,0),new C.Cartesian4()); bm.setUniform('u_oz',new C.Cartesian4(q.x,q.y,q.z,((k.x-o.x)*f[0]+(k.y-o.y)*f[1]+(k.z-o.z)*f[2]-(Z[0]+Z[1])/2)*h)); }   // icz: küçük uçakta burun ve kuyruk görünür kalır
   // uçağın orta düzlemi: pervane kendi merkezine göre değil gövdeye göre ölçülsün
  if (!kbIc()) { if (KB.m) kbSil(); return; } if (!kbVar()) return; if (!KB.m) { kbKur(); return; } if (KB.id!==kbId()) { if (!KB.yuk) kbSil(); return; }
  const x=F.ax, p=kbYer(), v=scene.camera.viewMatrix, S=KB.m._sh, y=(a,w)=>{ const c=new C.Cartesian4(a[0],a[1],a[2],w), r=C.Matrix4.multiplyByVector(v,c,new C.Cartesian4()); return new C.Cartesian3(r.x,r.y,r.z); };
  S.setUniform('u_o',y(p,1)); S.setUniform('u_x',y(x.r.map(a=>-a),0)); S.setUniform('u_y',y(x.u,0)); S.setUniform('u_z',y(x.f,0));
  const d=NIGHT.d, L=scene.light.direction, D3=a=>-(L.x*a[0]+L.y*a[1]+L.z*a[2]), ge=smooth(.3,.85,d), ak=smooth(.02,.3,d)*(1-ge), V3=(a,b,c)=>new C.Cartesian3(a,b,c), mix3=(a,b,c)=>V3(...[0,1,2].map(i=>lerp(lerp(a[i],b[i],ak),c[i],ge)));
  const su=[-D3(x.r),D3(x.u)*lerp(1,.22,ak),D3(x.f)], sl=Math.hypot(...su)||1; S.setUniform('u_s',V3(...su.map(q=>q/sl)));   // akşam ışığı kabini boydan geçsin diye alçaltılır
  S.setUniform('u_g',mix3([.98,.97,.95],[.52,.36,.30],[.016,.024,.045])); { const l=F.yol?F.yol.l:1; S.setUniform('u_l',mix3(...[[.60,.57,.52],[.62,.50,.39],[.80,.60,.42]].map(q=>q.map(v=>v*l)))); }
  kbeTick(S);
  const q=lerp(1,1.15,ak)*(1-ge); S.setUniform('u_gc',new C.Cartesian4(1,lerp(.95,.60,ak),lerp(.86,.27,ak),d>.8?0:q*(1-HV.gok)));
}
