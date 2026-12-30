/* ---------- hava durumu: bulut, yağmur, kar, sis, fırtına ----------
   Ayar opt.hava: '0' kapalı, 'gercek' (Open-Meteo, anahtarsız), ya da elle seçilen hava. Yalnız görünüm ve sestir; uçuşa etkisi ruzgar.js'dedir.
   Bulut: oyuncuyu izleyen, dünyaya sabitlenmiş desenli birkaç ince kat, tek çizim. Sis, yağmur ve kar: derinliğe bakan tek ekran geçişi; hava açıkken ikisi de kapalıdır. */
const HV={d:null,F:null,x:0,y:0,la:0,lo:0,t:0,faz:0,sim:0,sil:4,gok:0,isik:1,ic:0,al:1,p:null,st:null,ver:null,vt:-1e9,yuk:0,hata:0,n:null,soy:null,U:null}, HV_N=5, HV_R=15e4, HV_D=256;
/* b bulut payı, y yağmur, k kar, s sis yoğunluğu (1/m), u sisin üst sınırı, f fırtına, r sarsıntı, tb bulut tabanı (yerden), kal kalınlığı */
const HV_AC={b:0,y:0,k:0,s:0,u:300,f:0,r:0,tb:1500,kal:500}, HV_TIP={ bulutlu:{b:.55,r:.2,tb:1500,kal:600}, yagmur:{b:.95,y:.7,s:1/7000,u:1200,r:.4,tb:1100,kal:900}, kar:{b:.9,k:.75,s:1/2600,u:1100,r:.25,tb:1000,kal:700}, sis:{b:.35,s:1/420,u:230,tb:1700,kal:400}, firtina:{b:1,y:1,s:1/4200,u:1000,f:1,r:1,tb:900,kal:2200} };
const HV_AD={bulutlu:'bulutlu',yagmur:'yağmurlu',kar:'karlı',sis:'sisli',firtina:'fırtınalı',acik:'açık'};
const hvAcik=()=>!!F&&(!F.uzay||!!F.kule||!!F.ray)&&live!==false&&opt.hava!=='0'&&!(opt.hava==='gercek'&&window.LOCAL_TILES);
/* --- gerçek hava --- */
function hvCevir(c){   // Open-Meteo'nun anlık değerleri -> görünüm
  const w=c.weather_code, V=c.visibility??3e4, lo=(c.cloud_cover_low??c.cloud_cover??0)/100, mi=(c.cloud_cover_mid??0)/100, hi=(c.cloud_cover_high??0)/100, yg=(c.rain||0)+(c.showers||0), sis=w===45||w===48, kar=w>=71&&w<=77||w===85||w===86, f=w>=95, yagar=yg>0||w>=51&&w<=67||w>=80&&w<=82||f;
  const b=clamp(Math.max(lo,mi*.9,hi*.4),0,1), r=clamp((c.wind_speed_10m||0)/60,0,.8), o={...HV_AC,b:b<.08?0:b,tb:lo>.2||b<.08?1300:mi>.2?3400:8200,kal:lo>.2?600:mi>.2?500:250,r:Math.max(r,f?.9:b*.25)};
  if (yagar&&!kar) Object.assign(o,{y:clamp(.25+yg*.22,.25,1),b:Math.max(o.b,.75),tb:Math.min(o.tb,1300),kal:900}); if (kar) Object.assign(o,{k:clamp(.35+(c.snowfall||0)*.5,.35,1),b:Math.max(o.b,.8),tb:Math.min(o.tb,1100),kal:700}); if (f) Object.assign(o,{f:.8,kal:2200});
  if (sis||V<9000) { o.s=3/clamp(sis?Math.min(V,1500):V,250,9000); o.u=sis?250:1100; }
  o.ad=f?'firtina':kar?'kar':yagar?'yagmur':sis?'sis':o.b>.3?'bulutlu':'acik'; o.isi=c.temperature_2m; o.ruz=c.wind_speed_10m; o.yon=c.wind_direction_10m; return o;
}
async function hvAl(L){   // bir ya da iki yerin anlık havası
  const Y=k=>L.map(a=>((k==='lon'?wrap(a.lon):a.lat)*R2D).toFixed(2)).join(','), r=await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${Y('lat')}&longitude=${Y('lon')}&current=temperature_2m,rain,showers,snowfall,weather_code,cloud_cover,cloud_cover_low,cloud_cover_mid,cloud_cover_high,visibility,wind_speed_10m,wind_direction_10m`);
  if (r.status===429) HV.kota=performance.now()+18e5; if (!r.ok) throw 0; const j=await r.json(); return Array.isArray(j)?j:[j];   // kota dolduysa yarım saat sorma
}
async function hvVeri(){
  const t=performance.now(), v=HV.ver; if (HV.yuk||document.hidden||t<(HV.kota||0)||t-HV.vt<(HV.hata?6e4:HV.soy!==F?2e3:6e4)) return; if (v&&HV.soy===F&&t-HV.vt<9e5&&dist(F,v)<6e4) return; HV.yuk=1; HV.vt=t; const me=F, la=F.lat, lo=wrap(F.lon), ilk=HV.soy!==F;
  try { const [j]=await hvAl([{lat:la,lon:lo}]); HV.ver={lat:la,lon:lo,h:hvCevir(j.current)}; HV.hata=0; HV.soy=me; if (ilk&&F===me) setTimeout(()=>{ if (F===me&&opt.hava==='gercek') toast(hvYazi(),4500); },4200); hvNot(); }
  catch { HV.hata=1; if (ilk&&F===me) setTimeout(()=>{ if (F===me&&HV.hata&&opt.hava==='gercek') toast(hvYazi(),4500); },4200); HV.soy=me; hvNot(); } HV.yuk=0;
}
function hvYazi(){ const h=HV.ver&&HV.ver.h; if (!h) return HV.hata?'Hava verisi alınamadı, gökyüzü açık':'Hava verisi bekleniyor'; const kt=opt.unit==='kt'; return `Burada hava şu an ${HV_AD[h.ad]}, ${Math.round(h.isi)}°, rüzgâr ${n0(kt?h.ruz/1.852:h.ruz)} ${kt?'knot':'km/sa'}`; }
function hvNot(){ const e=$('havaNot'); if (e) e.textContent=opt.hava==='gercek'&&F&&(!F.uzay||F.kule||F.ray)?hvYazi()+'.':''; }
/* --- bulut deseni: kenarları birleşen gürültü, işlemcide de okunur (uçak bulutun içinde mi) --- */
function hvDesen(){
  if (HV.n) return HV.n; const N=HV_D, o=new Uint8Array(N*N*4); let s=11; const R=()=>(s=(s*16807)%2147483647)/2147483647;
  for (let k=0;k<4;k++) { const T=new Float32Array(N*N); if (k>1) hvKume(T,N,R); else for (const [q,a] of [[4,.42],[8,.27],[16,.16],[32,.1],[64,.05]]) { const G=Float32Array.from({length:q*q},R); for (let y=0;y<N;y++) { const v=y*q/N, j=v|0, fy=v-j, wy=fy*fy*(3-2*fy), j1=(j+1)%q; for (let x=0;x<N;x++) { const u=x*q/N, i=u|0, fx=u-i, wx=fx*fx*(3-2*fx), i1=(i+1)%q; T[y*N+x]+=a*lerp(lerp(G[j*q+i],G[j*q+i1],wx),lerp(G[j1*q+i],G[j1*q+i1],wx),wy); } } }
    const S=Float32Array.from(T).sort(); for (let i=0;i<N*N;i++) { let a=0, b=N*N; while (a<b) { const m=a+b>>1; if (S[m]<T[i]) a=m+1; else b=m; } o[i*4+k]=a/(N*N)*255; } }   // değerler 0-1'e eşit yayılır: bulut payı ayarla aynı çıkar
  return HV.n=o;
}
/* ayrıntı kanalları (b, a): yan yana kabarık öbekler (karnabahar görünümü) */
function hvKume(T,N,R){ for (const [q,a] of [[7,.55],[15,.3],[31,.15]]) { const P=Float32Array.from({length:q*q*2},R); for (let y=0;y<N;y++) for (let x=0;x<N;x++) { const u=x*q/N, v=y*q/N, i=u|0, j=v|0; let m=9; for (let b=-1;b<2;b++) for (let c=-1;c<2;c++) { const o=((j+b+q)%q*q+(i+c+q)%q)*2, e=i+c+P[o]-u, f=j+b+P[o+1]-v, d=e*e+f*f; if (d<m) m=d; } T[y*N+x]+=a*(1-Math.min(1,m)); } } }
const HV_L=[37e3,23e3,5200], hvEsik=b=>1.04-b*1.12;
function hvYer(x,y){ const N=HV_D, D=hvDesen(), T=(u,v,k)=>{ u=(u-Math.floor(u))*N; v=(v-Math.floor(v))*N; const i=u|0, j=v|0, a=u-i, b=v-j, q=(X,Y)=>D[((Y%N)*N+X%N)*4+k]/255; return lerp(lerp(q(i,j),q(i+1,j),a),lerp(q(i,j+1),q(i+1,j+1),a),b); }; return .6*T(x/HV_L[0],y/HV_L[0],0)+.26*T(y/HV_L[1],x/HV_L[1],1)+.07+.24*(T(x/HV_L[2],y/HV_L[2],2)-.5); }
/* Her kat, komşu kata kadar olan dilimi bakış yönünde iki yerden örnekler (u_k: kameranın bulut eksenindeki yeri, dilim kalınlığı). Tek yerden örneklenirse katlar yandan bakınca tarak gibi ayrı çizgiler olur. Ayrıntı 240 m'de bir öbür kanala geçer; yükseklikle değişmezse küçük bulut dikey sütun gibi uzar. */
const HV_VS=`in vec3 position3DHigh; in vec3 position3DLow; in float batchId; uniform vec4 u_h; uniform vec4 u_k; out vec3 v_q; out float v_u; out vec3 v_d;
void main(){ vec3 q=position3DHigh+position3DLow; float n=u_h.z>0.?q.z:1.-q.z, r=dot(q.xy,q.xy); vec4 m=vec4(q.xy,n*u_h.y-r/12756274.,1.), p=czm_modelView*m; v_q=vec3(q.xy,n); v_u=length(p.xyz); v_d=m.xyz-u_k.xyz; gl_Position=czm_projection*p; }`;
const HV_FS=`in vec3 v_q; in float v_u; in vec3 v_d; uniform vec4 u_h; uniform vec4 u_o; uniform vec4 u_m; uniform vec4 u_g; uniform vec4 u_c; uniform vec4 u_k; uniform sampler2D u_n;
void main(){ vec3 V=normalize(v_d); float w=1./max(abs(V.z),.05), g=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))))-.5, y=smoothstep(30000.,9000.,v_u)*.24, d=0., n=0., hh=v_q.z; vec2 a, b;
  for(int i=0;i<2;i++){ float t=(float(i)-.5+g*.5)/2.*u_k.w; float h=clamp(v_q.z+t/u_h.y,0.,1.); vec2 p=v_q.xy+V.xy*w*sign(V.z)*t; a=p/${HV_L[0].toFixed(1)}+u_o.xy; b=p.yx/${HV_L[1].toFixed(1)}+u_o.zw;
    float q=.6*texture(u_n,a).r+.26*texture(u_n,b).g+.07; vec2 r=texture(u_n,p/${HV_L[2].toFixed(1)}+u_m.xy).ba; q+=y*(mix(r.x,r.y,.5-.5*cos(h*u_h.y*.0131))-.5); float e=u_c.w+h*h*mix(.34,.17,u_h.w)+(1.-smoothstep(0.,.25,h))*.03; d+=smoothstep(e,e+mix(.09,.20,u_h.w),q); n+=q; }
  d*=.5; n*=.5; if(d<.004) discard;
  float o=.6*texture(u_n,a+u_g.xy*900./${HV_L[0].toFixed(1)}).r+.26*texture(u_n,b+u_g.yx*900./${HV_L[1].toFixed(1)}).g+.07-n;
  float s=clamp(.55+.5*hh-o*1.5,0.,1.); vec3 c=mix(u_c.rgb*mix(.62,.40,u_h.w),u_c.rgb,u_h.z>0.?.35+.65*s:s*.8*(1.-.45*u_h.w)+.12)+vec3(.75,.8,1.)*u_g.w*(.3+.7*n);
  float al=d*u_g.z*smoothstep(60.,700.,v_u)*(1.-smoothstep(${(HV_R*.55).toFixed(1)},${(HV_R*.97).toFixed(1)},length(v_q.xy))); out_FragColor=vec4(c,al); }`;
function hvKur(N){
  if (HV.p) scene.primitives.remove(HV.p); HV.p=null; HV.kat=N; const P=[], I=[], M=26, S=48; for (let k=0;k<N;k++) { const b=P.length/3; for (let i=0;i<=M;i++) { const r=HV_R*Math.pow(i/M,2.3); for (let j=0;j<S;j++) { const a=j/S*Math.PI*2; P.push(Math.cos(a)*r,Math.sin(a)*r,N>1?k/(N-1):.5); if (i<M) { const q=b+i*S+j, w=b+i*S+(j+1)%S; I.push(q,w,q+S,w,w+S,q+S); } } } }
  if (!HV.dk||HV.dk.isDestroyed()) { HV.dk=new C.Texture({context:scene.context,source:{arrayBufferView:hvDesen(),width:HV_D,height:HV_D},pixelFormat:C.PixelFormat.RGBA,sampler:new C.Sampler({wrapS:C.TextureWrap.REPEAT,wrapT:C.TextureWrap.REPEAT,minificationFilter:C.TextureMinificationFilter.LINEAR_MIPMAP_LINEAR,magnificationFilter:C.TextureMagnificationFilter.LINEAR,maximumAnisotropy:4})}); HV.dk.generateMipmap(); }
  const g=new C.Geometry({attributes:{position:new C.GeometryAttribute({componentDatatype:C.ComponentDatatype.DOUBLE,componentsPerAttribute:3,values:new Float64Array(P)})},indices:new Uint16Array(I),primitiveType:C.PrimitiveType.TRIANGLES,boundingSphere:new C.BoundingSphere(C.Cartesian3.ZERO,HV_R*1.02)}), V=()=>new C.Cartesian4();
  HV.p=scene.primitives.add(new C.Primitive({asynchronous:false,allowPicking:false,compressVertices:false,shadows:C.ShadowMode.DISABLED,geometryInstances:new C.GeometryInstance({geometry:g}),appearance:new C.Appearance({translucent:true,closed:false,renderState:{depthTest:{enabled:true},depthMask:false,cull:{enabled:false},blending:C.BlendingState.ALPHA_BLEND},vertexShaderSource:HV_VS,fragmentShaderSource:HV_FS})}));
  HV.U={u_h:V(),u_o:V(),u_m:V(),u_g:V(),u_c:V(),u_k:V(),u_n:HV.dk}; HV.p.appearance.uniforms=HV.U;
}
/* derinlik ham verilir: czm_windowToEyeCoordinates logaritmik derinliği kendi çevirir */
/* --- ekran geçişi: sis katmanı, bulutun içi, yağmur, kar --- */
const HV_EK=`uniform sampler2D colorTexture; uniform sampler2D depthTexture; in vec2 v_textureCoordinates; uniform vec4 u_sis; uniform vec4 u_renk; uniform vec3 u_yuk; uniform vec3 u_ek; uniform vec3 u_yan; uniform vec4 u_yag; uniform vec4 u_hiz;
float hh(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x); }
/* parçacıklar uçağın gittiği yönü saran bir silindirin üstündedir: silindirde düz akar, ekranda ortadan dışa yayılır */
float kat(float z,float s,float f,float ro,float n,float D,float len,float w,float yog){ if(ro/s>D) return 0.; float L=u_hiz.y, a=ro*z/s/L+u_hiz.x+n*.37, x=f*n, i=floor(x);
  a+=hh(vec2(i,n))*17.; float j=floor(a); vec2 c=vec2(i,mod(j,997.)); if(hh(c+n)>yog) return 0.; float ox=(fract(x)-.2-.6*hh(c+3.))*6.2832*ro/n, oy=(fract(a)-.5)*L; float px=ro/s*u_hiz.z; float g=max(w,px*.75); return smoothstep(g,g*.35,abs(ox))*smoothstep(len*.5+px,len*.2,abs(oy))*min(1.,w/g+.15)*smoothstep(9.,5.,abs(z)/s); }
void main(){ vec4 c=texture(colorTexture,v_textureCoordinates); float dp=texture(depthTexture,v_textureCoordinates).r; vec4 e=czm_windowToEyeCoordinates(gl_FragCoord.xy,min(dp,.99999)); e/=e.w; float D=length(e.xyz); vec3 d=e.xyz/D; if(dp>=.99999) D=5e5;
  float s=dot(d,u_yuk), t=u_sis.y, y=t>0.?(s>0.?min(D,t/max(s,1e-4)):D):(s<0.?max(0.,D-t/min(s,-1e-4)):0.); float ic=step(u_hiz.w,D);
  float o=y*u_sis.x+D*u_sis.z, k=(1.-exp(-o))*ic; if(t<=0.&&s>0.&&D>5e4) k=max(k,exp(-s*26.)*clamp(u_sis.x*1500.,0.,1.)*smoothstep(-6000.,-300.,t)*ic);   // sisin üst çizgisi yumuşak
   vec3 r=c.rgb; r=mix(r,u_renk.rgb*(1.+.10*s),k); r+=vec3(.75,.8,1.)*u_renk.w*(.12+.5*k)*ic;
  if(u_yag.x+u_yag.y>.001&&ic>.5){ float a=0., z=dot(d,u_ek), sn=sqrt(max(1.-z*z,1e-5)); if(abs(z)/sn>9.) { out_FragColor=vec4(r,c.a); return; } vec3 q=d-u_ek*z; float f=atan(dot(q,cross(u_ek,u_yan)),dot(q,u_yan))/6.2832+.5; float E=u_hiz.w>3.?D:max(D,3.); if(u_yag.x>.001){ a+=kat(z,sn,f,4.,70.,E,u_yag.z,.006,u_yag.x)*.5+kat(z,sn,f,9.,130.,E,u_yag.z,.010,u_yag.x)*.4+kat(z,sn,f,20.,240.,E,u_yag.z,.016,u_yag.x)*.3; r=mix(r,u_renk.rgb*1.25+.09,min(a*.95,.65)); }
    if(u_yag.y>.001){ a=kat(z,sn,f,3.5,44.,E,u_yag.w,.022,u_yag.y)*.8+kat(z,sn,f,8.,90.,E,u_yag.w,.032,u_yag.y)*.8+kat(z,sn,f,18.,170.,E,u_yag.w,.05,u_yag.y)*.7+kat(z,sn,f,34.,300.,E,u_yag.w,.075,u_yag.y)*.6; r=mix(r,u_renk.rgb*1.1+.10,min(a,.9)); } }
  out_FragColor=vec4(r,c.a); }`;
function hvGecis(){
  const q=HV.G={u_sis:new C.Cartesian4(),u_renk:new C.Cartesian4(),u_yuk:new C.Cartesian3(),u_ek:new C.Cartesian3(),u_yan:new C.Cartesian3(),u_yag:new C.Cartesian4(),u_hiz:new C.Cartesian4()}, u={}; for (const k in q) u[k]=()=>q[k];
  HV.st=scene.postProcessStages.add(new C.PostProcessStage({name:'cinair_hava',fragmentShader:HV_EK,uniforms:u})); HV.st.enabled=false;
}
const hvIcMi=()=>view.mode===1||view.mode===5||view.mode===2||view.mode===8;
function hvGizle(){ if (HV.p) HV.p.show=false; if (HV.st) HV.st.enabled=false; HV.gok=0; HV.isik=1; HV.ic=0; HV.sim=0; }
function hvSil(){ hvGizle(); HV.d=null; HV.F=null; if (HV.p) { scene.primitives.remove(HV.p); HV.p=null; } if (HV.st) { scene.postProcessStages.remove(HV.st); HV.st=null; } }   // ana ekranda ve uzayda bellek boşalır
function hvTick(dt){
  if (!hvAcik()) { if (HV.d||HV.F) { hvSil(); NIGHT.t=0; } return; } const g=opt.hava==='gercek'; if (g) hvVeri();
  const H={...HV_AC,...(g?HV.soy===F&&HV.ver&&dist(F,HV.ver)<4e5?HV.ver.h:{}:HV_TIP[opt.hava])}, yeni=HV.F!==F||!HV.d; if (yeni) { HV.F=F; HV.la=F.lat; HV.lo=F.lon; HV.zem=F.gs; }
  if (yeni) HV.d=g?{...HV_AC}:{...H}; const d=HV.d; { const bos=d.b<.02, k=1-Math.exp(-dt/3.5); for (const a in HV_AC) d[a]=bos&&(a==='tb'||a==='kal')||d.s<1e-6&&a==='u'?H[a]:d[a]+(H[a]-d[a])*k; }
  /* desen dünyaya bağlıdır: uçağın yer değişimi kadar kayar */
  const dy=(F.lat-HV.la)*RE, dx=wrap(F.lon-HV.lo)*RE*Math.cos(F.lat); HV.la=F.lat; HV.lo=F.lon; if (!F.paused) HV.t+=dt; HV.x+=dx+(F.paused?0:dt*7); HV.y+=dy; HV.zem+=(Math.max(0,F.gs)-HV.zem)*(1-Math.exp(-dt*Math.max(1,F.eff||1)/25));
  if (d.b<.01&&d.s<1e-6&&d.y<.01&&d.k<.01) { if (HV.gok||HV.isik<1||HV.p&&HV.p.show) { hvGizle(); NIGHT.t=0; } return; }
  const x=F.ax, cam=scene.camera, cp=C.Cartographic.fromCartesian(cam.positionWC,undefined,HV.cg||(HV.cg=new C.Cartographic())), ch=(cp?cp.height:F.alt)-hOff(F), tb=HV.zem+d.tb, ust=tb+d.kal, q1=opt.q==='1', kus=view.mode===3, n=NIGHT.d, gb=EF_RENK(n), gun=lerp(1,.055,smooth(.45,.95,n)), alt=1-smooth(tb+d.kal*.3,ust,F.alt);
  /* gökyüzü ve ışık: kapalı havada gri ve loş */
  const gok=alt*smooth(.45,.95,d.b), isik=1-.5*gok; HV.al=alt; if (Math.abs(gok-HV.gok)>.02||Math.abs(isik-HV.isik)>.02) NIGHT.t=Math.min(NIGHT.t,.05); HV.gok=gok; HV.isik=isik;
  /* şimşek */
  if (!F.paused) { HV.sim*=Math.exp(-dt*6); if (d.f>.3&&(HV.sil-=dt)<0) { HV.sil=5+Math.random()*13; if (F.alt<ust+4e3) { HV.sim=(AZHAREKET.matches?.12:.55)*(.5+Math.random()*.5); setTimeout(()=>{ if (F&&HV.d&&!F.paused&&(F.eff||1)<4) sesOlay('gok',Math.random()); },700+Math.random()*3200); } } }
  /* bulut katı */
  const N=q1?3:HV_N; if (d.b>.015) { if (!HV.p||HV.kat!==N) { try { hvKur(N); } catch (e) { console.warn('bulut',e); HV.kat=N; } } }
  if (HV.p) { const p=HV.p, U=HV.U, o=v3(F,tb+hOff(F)), us=ch>tb+d.kal*.5; p.show=d.b>.015; p.modelMatrix=new C.Matrix4(x.E[0],x.N[0],x.U[0],o.x, x.E[1],x.N[1],x.U[1],o.y, x.E[2],x.N[2],x.U[2],o.z, 0,0,0,1);
    const f=v=>v-Math.floor(v), L=scene.light.direction, S=[-(L.x*x.E[0]+L.y*x.E[1]+L.z*x.E[2]),-(L.x*x.N[0]+L.y*x.N[1]+L.z*x.N[2])], sl=Math.hypot(...S)||1; Object.assign(U.u_o,{x:f(HV.x/HV_L[0]),y:f(HV.y/HV_L[0]),z:f(HV.y/HV_L[1]),w:f(HV.x/HV_L[1])}); U.u_m.x=f(HV.x/HV_L[2]); U.u_m.y=f(HV.y/HV_L[2]);
    { const w=cam.positionWC, X=w.x-o.x, Y=w.y-o.y, Z=w.z-o.z, q=e=>X*e[0]+Y*e[1]+Z*e[2]; U.u_k.x=q(x.E); U.u_k.y=q(x.N); U.u_k.z=q(x.U); U.u_k.w=d.kal/(N-1); }
    U.u_h.x=tb; U.u_h.y=d.kal; U.u_h.z=us?1:-1; U.u_h.w=smooth(.6,1,d.b); U.u_g.x=S[0]/sl; U.u_g.y=S[1]/sl; U.u_g.z=(N===3?.75:.62)*(kus&&F.alt<ust?.22:1)*smooth(.01,.08,d.b); U.u_g.w=HV.sim*.8; const kp=us?1:lerp(1,.80,U.u_h.w); U.u_c.x=.97*gun*gb[0]*kp; U.u_c.y=.975*gun*gb[1]*kp; U.u_c.z=(.99*gb[2]+.25*smooth(.6,.95,n))*gun*kp; U.u_c.w=hvEsik(d.b); }
  /* uçak bulutun içinde mi */
  let ic=0; if (d.b>.05&&ch>tb-60&&ch<ust+60) { const hh=clamp((ch-tb)/d.kal,0,1), e=hvEsik(d.b)+hh*hh*lerp(.34,.17,smooth(.6,1,d.b)); ic=smooth(e,e+.14,hvYer(HV.x,HV.y))*smooth(tb-60,tb+80,ch)*(1-smooth(ust-80,ust+60,ch)); } HV.ic+=(ic-HV.ic)*(1-Math.exp(-dt*2.5)); if (kus) HV.ic=0;
  /* sis ve yağış geçişi */
  const yk=smooth(0,1,alt)*(kus?0:1), ya=d.y*yk, kr=d.k*yk, gerek=d.s>1e-6||ya>.01||kr>.01||HV.ic>.01||HV.sim>.02; if (!gerek) { if (HV.st) HV.st.enabled=false; return; } if (!HV.st) hvGecis(); HV.st.enabled=true;
  const G=HV.G, R=cam.rightWC, Y=cam.upWC, D=cam.directionWC, goz=(a,c)=>{ c.x=a[0]*R.x+a[1]*R.y+a[2]*R.z; c.y=a[0]*Y.x+a[1]*Y.y+a[2]*Y.z; c.z=-(a[0]*D.x+a[1]*D.y+a[2]*D.z); }; goz(x.U,G.u_yuk);
  G.u_sis.x=d.s*(kus?.12:1); G.u_sis.y=(HV.zem+d.u)-ch; if (Math.abs(G.u_sis.y)<1) G.u_sis.y=1; G.u_sis.z=HV.ic/150; const fk=lerp(.86,.66,gok)*gun; G.u_renk.x=fk*gb[0]; G.u_renk.y=fk*1.02*gb[1]; G.u_renk.z=fk*(1.05*gb[2]+.3*smooth(.6,.95,n)); G.u_renk.w=HV.sim;
  /* parçacık ekseni: yağışın uçağa göre geldiği yön */
  const dus=ya>=kr?9:1.6, hz=F.ground&&F.v<1?0:F.v, a=norm3(x.mix(x.f,hz+.01,x.U,dus,x.E,1.2)), V=Math.hypot(hz,dus), Lc=clamp(V*.09,1.1,9); goz(a,G.u_ek); goz(norm3(cross3(a,Math.abs(dot3(a,x.U))>.9?x.N:x.U)),G.u_yan); if (!F.paused) HV.faz=(HV.faz+V*dt/Lc)%997;
  G.u_hiz.x=HV.faz; G.u_hiz.y=Lc; G.u_hiz.z=2*Math.tan(cam.frustum.fovy/2)/Math.max(200,scene.drawingBufferHeight); G.u_hiz.w=hvIcMi()?45:0; G.u_yag.x=ya*.62; G.u_yag.y=kr*.6; G.u_yag.z=clamp(V*.022,.22,3.6); G.u_yag.w=clamp(V*.012,.05,2);
}
/* bulutta ve fırtınada hafif sarsıntı: yalnız görüntü */
function hvSars(x){ const d=HV.d; if (!d||!F||F.ground||F.paused||opt.canli==='0'||AZHAREKET.matches) return x; const k=(opt.etki==='0'?1:.45)*(d.r*HV.al*.5+HV.ic*.6)*smooth(20,250,F.alt-F.gs); if (k<.01) return x; const t=HV.t, a=.011*k*(Math.sin(t*2.1)+.6*Math.sin(t*3.7+1)+.4*Math.sin(t*6.3+2)), b=.005*k*(Math.sin(t*1.7+4)+.6*Math.sin(t*4.1)); return axes(F.lat,F.lon,F.hdg,F.pit+b,F.roll+a); }
