/* ---------- Uluslararası Uzay İstasyonu ----------
   Konum gerçek zamanlıdır: güncel yörünge verisi (TLE) indirilir, SGP4 ile o anki yer hesaplanır. Veri alınamazsa son saklanan ya da gömülü veri kullanılır.
   Uçuş fiziğinden bağımsızdır: F.uzay doluyken tick() yalnız uzTick()'i çağırır. Model bizimdir: araclar/ucak/iss.py → u/iss.glb */
const ISSP={id:'iss',name:'Uzay İstasyonu (ISS)',sub:'Gerçek zamanlı, 420 km yukarıda',uzay:1,len:73,span:109,cruise:7660,max:7660,vr:0,bank:0,ceil:4.2e5};
const UZ_TLE=/*TLE*/['1 25544U 98067A   19156.50900463  .00003075  00000-0  59442-4 0  9992','2 25544  51.6433  59.2583 0008217  16.4489 347.6017 15.51174618173442'];
const UZ={y:null,tle:null,taze:0,al:null,ms:0,m:null,veri:null,gun:1,ev:null,ab:0,at:0,iz:null,izT:0,nok:null};
const UZ_SIRA=[0,6,7,3], UZ_AD={0:'Dışarıdan',6:'Kubbe penceresi',7:'Kiriş kamerası',3:'Kuşbakışı'};

/* --- SGP4, yakın yörünge (Vallado 2006, WGS72). Çıktı TEME: km ve km/sn --- */
function tleGecerli(l){ const t=s=>typeof s==='string'&&s.length>=69&&[...s.slice(0,68)].reduce((a,c)=>a+(c==='-'?1:+c||0),0)%10===+s[68]; return !!l&&t(l[0])&&t(l[1])&&l[0][0]==='1'&&l[1][0]==='2'&&l[0].slice(2,7)==='25544'; }
function sgp4Kur([a,b],bosSurtunme){
  const yy=+a.slice(18,20), ep=Date.UTC((yy<57?2000:1900)+yy,0,1)+(+a.slice(20,32)-1)*864e5, us=a.slice(53,61), bs=bosSurtunme?0:+(us[0]==='-'?'-':'')*0+(us[0]==='-'?-1:1)*(+('.'+us.slice(1,6).trim()))*10**(+us.slice(6,8));
  const R=6378.135, xke=60/Math.sqrt(R**3/398600.8), J2=.001082616, J3=-.00000253881, J4=-.00000165597, J32=J3/J2, x23=2/3, inc=+b.slice(8,16)*D2R, node=+b.slice(17,25)*D2R, e=+('.'+b.slice(26,33).trim()), w=+b.slice(34,42)*D2R, M=+b.slice(43,51)*D2R, nk=+b.slice(52,63)*2*Math.PI/1440;
  const c=Math.cos(inc), s=Math.sin(inc), c2=c*c, e2=e*e, om=1-e2, rt=Math.sqrt(om), ak=(xke/nk)**x23, d1=.75*J2*(3*c2-1)/(rt*om); let del=d1/(ak*ak); const adel=ak*(1-del*del-del*(1/3+134*del*del/81)); del=d1/(adel*adel); const n=nk/(1+del), ao=(xke/n)**x23, po=ao*om, con42=1-5*c2, con41=-con42-2*c2, rp=ao*(1-e);
  let sf=78/R+1, q4=((120-78)/R)**4; const per=(rp-1)*R; if (per<156) { let h=per<98?20:per-78; q4=((120-h)/R)**4; sf=h/R+1; }
  const p2=1/(po*po), ts=1/(ao-sf), eta=ao*e*ts, et2=eta*eta, ee=e*eta, ps=Math.abs(1-et2), co=q4*ts**4, co1=co/ps**3.5, cc2=co1*n*(ao*(1+1.5*et2+ee*(4+et2))+.375*J2*ts/ps*con41*(8+3*et2*(8+et2))), cc1=bs*cc2, cc3=e>1e-4?-2*co*ts*J32*n*s/e:0, x1=1-c2, cc4=2*n*co1*ao*om*(eta*(2+.5*et2)+e*(.5+2*et2)-J2*ts/(ao*ps)*(-3*con41*(1-2*ee+et2*(1.5-.5*ee))+.75*x1*(2*et2-ee*(1+et2))*Math.cos(2*w))), cc5=2*co1*ao*om*(1+2.75*(et2+ee)+ee*et2);
  const c4=c2*c2, t1=1.5*J2*p2*n, t2=.5*t1*J2*p2, t3=-.46875*J4*p2*p2*n, md=n+.5*t1*rt*con41+.0625*t2*rt*(13-78*c2+137*c4), wd=-.5*t1*con42+.0625*t2*(7-114*c2+395*c4)+t3*(3-36*c2+49*c4), xh=-t1*c, nd=xh+(.5*t2*(4-19*c2)+2*t3*(3-7*c2))*c, omc=bs*cc3*Math.cos(w), xm=e>1e-4?-x23*co*bs/ee:0, ncf=3.5*om*xh*cc1, t2c=1.5*cc1, xl=-.25*J32*s*(3+5*c)/Math.max(1+c,1.5e-12), ay=-.5*J32*s, dmo=(1+eta*Math.cos(M))**3, smo=Math.sin(M), x7=7*c2-1;
  const simp=rp<220/R+1, c12=cc1*cc1, D2=4*ao*ts*c12, tp=D2*ts*cc1/3, D3=(17*ao+sf)*tp, D4=.5*tp*ao*ts*(221*ao+31*sf)*cc1, T3=D2+2*c12, T4=.25*(3*D3+cc1*(12*D2+10*c12)), T5=.2*(3*D4+12*cc1*D3+6*D2*D2+15*c12*(2*D2+c12));
  return {ep,at(ms){ const t=(ms-ep)/6e4, Md=M+md*t, wf=w+wd*t, t22=t*t; let nm=node+nd*t+ncf*t22, tA=1-cc1*t, tE=bs*cc4*t, tL=t2c*t22, mm=Md, wm=wf;
    if (!simp) { const q=omc*t+xm*((1+eta*Math.cos(Md))**3-dmo); mm=Md+q; wm=wf-q; const q3=t22*t, q5=q3*t; tA-=D2*t22+D3*q3+D4*q5; tE+=bs*cc5*(Math.sin(mm)-smo); tL+=T3*q3+q5*(T4+t*T5); }
    const am=ao*tA*tA, n1=xke/am**1.5, em=Math.max(1e-6,e-tE); mm+=n*tL; const xm2=mm+wm+nm, TP=2*Math.PI; nm%=TP; wm%=TP; mm=(xm2-wm-nm)%TP;
    const ax=em*Math.cos(wm), it=1/(am*(1-em*em)), aN=em*Math.sin(wm)+it*ay, u=(mm+wm+it*xl*ax)%TP; let E=u, sE,cE; for (let i=0;i<10;i++) { sE=Math.sin(E); cE=Math.cos(E); const g=Math.max(-.95,Math.min(.95,(u-aN*cE+ax*sE-E)/(1-cE*ax-sE*aN))); E+=g; if (Math.abs(g)<1e-12) break; } sE=Math.sin(E); cE=Math.cos(E);
    const eC=ax*cE+aN*sE, eS=ax*sE-aN*cE, el=ax*ax+aN*aN, pl=am*(1-el), r=am*(1-eC), rd=Math.sqrt(am)*eS/r, rv=Math.sqrt(pl)/r, bt=Math.sqrt(1-el), tt=eS/(1+bt), su0=am/r*(sE-aN-ax*tt), cu0=am/r*(cE-ax+aN*tt), s2=2*cu0*su0, c22=1-2*su0*su0, k=1/pl, k1=.5*J2*k, k2=k1*k, mr=r*(1-1.5*k2*bt*con41)+.5*k1*x1*c22, U=Math.atan2(su0,cu0)-.25*k2*x7*s2, N=nm+1.5*k2*c*s2, I=inc+1.5*k2*c*s*c22, mv=rd-n1*k1*x1*s2/xke, rvd=rv+n1*k1*(x1*c22+1.5*con41)/xke;
    const sU=Math.sin(U), cU=Math.cos(U), sN=Math.sin(N), cN=Math.cos(N), sI=Math.sin(I), cI=Math.cos(I), mx=-sN*cI, my=cN*cI, ux=mx*sU+cN*cU, uy=my*sU+sN*cU, uz=sI*sU, V=R*xke/60; return {r:[ux*mr*R,uy*mr*R,uz*mr*R],v:[(mv*ux+rvd*(mx*cU-cN*sU))*V,(mv*uy+rvd*(my*cU-sN*sU))*V,(mv*uz+rvd*sI*cU)*V]}; }};
}
const gmst=ms=>{ const T=(ms/864e5-10957.5)/36525; return ((67310.54841+(876600*3600+8640184.812866)*T+.093104*T*T-6.2e-6*T**3)/240*D2R)%(2*Math.PI); };
const donZ=(v,a)=>{ const c=Math.cos(a), s=Math.sin(a); return [c*v[0]+s*v[1],c*v[1]-s*v[0],v[2]]; };
/* Güneş yönü, Dünya'ya bağlı eksende (≈0,01° doğruluk) */
function gunesYon(ms){ const n=ms/864e5-10957.5, L=(280.46+.9856474*n)*D2R, g=(357.528+.9856003*n)*D2R, l=L+(1.915*Math.sin(g)+.02*Math.sin(2*g))*D2R, e=(23.439-4e-7*n)*D2R; return donZ([Math.cos(l),Math.cos(e)*Math.sin(l),Math.sin(e)*Math.sin(l)],gmst(ms)); }
/* o andaki yer: konum (m), eylemsiz hız yönü, güneş */
function issAt(ms){ const q=UZ.y.at(ms), a=gmst(ms), r=donZ(q.r,a).map(v=>v*1e3), v=donZ(q.v,a); return {r,v,hiz:Math.hypot(...v)*1e3}; }
/* güneş diskinin görünen payı: Dünya'nın gölgesi, kenarda yumuşak geçiş */
function gunPay(r,s){ const d=dot3(r,s); if (d>0) return 1; return smooth(6.352e6,6.392e6,Math.hypot(r[0]-s[0]*d,r[1]-s[1]*d,r[2]-s[2]*d)); }
const yerNokta=r=>{ const c=C.Cartographic.fromCartesian(c3(r)); return {lat:c.latitude,lon:c.longitude,h:c.height}; };

/* --- güncel yörünge verisi --- */
function uzKur(l,taze){ const eski=Date.now()-sgp4Kur(l).ep; UZ.tle=l; UZ.taze=taze&&Math.abs(eski)<10*864e5; UZ.y=sgp4Kur(l,Math.abs(eski)>20*864e5); UZ.ev=null; }   // çok eskiyse sürtünme payı kullanılmaz: yörünge biçimi korunur
function uzVeri(){
  if (!UZ.y) { const s=store.get('tle',null); uzKur(s&&tleGecerli(s.l)?s.l:UZ_TLE,!!s); UZ.at=s&&s.t||0; }
  if (UZ.al||(Date.now()-UZ.at<6*36e5&&UZ.taze)) return UZ.al||Promise.resolve(); const son=f=>{ const k=new AbortController(), t=setTimeout(()=>k.abort(),9000); return f(k.signal).finally(()=>clearTimeout(t)); };
  const K=[s=>fetch('https://celestrak.org/NORAD/elements/gp.php?CATNR=25544&FORMAT=TLE',{signal:s}).then(r=>r.ok?r.text():'').then(t=>t.split('\n').map(x=>x.trimEnd()).filter(x=>/^[12] 25544/.test(x))),
    ...['https://api.wheretheiss.at/v1/satellites/25544/tles','https://tle.ivanstanojevic.me/api/tle/25544'].map(u=>s=>fetch(u,{signal:s}).then(r=>r.json()).then(j=>[j.line1,j.line2]))];
  return UZ.al=(async()=>{ for (const f of K) try { const l=await son(f); if (!tleGecerli(l)) continue; UZ.at=Date.now(); store.set('tle',{l,t:UZ.at}); uzKur(l,true); return; } catch {} })().finally(()=>{ UZ.al=null; if (!F&&sel.plane.uzay) homeInfo(); });
}
const uzModelGet=()=>UZ.veri||(UZ.veri=fetch('u/iss.glb').then(r=>{ if (!r.ok) throw new Error('iss '+r.status); return r.arrayBuffer(); }).then(a=>new Uint8Array(a)).catch(e=>{ UZ.veri=null; throw e; }));

/* --- malzemeler: doku yok, hepsi gölgelendiricide çizilir --- */
function uzShader(){
  const V=C.UniformType, U=(type,value)=>({type,value});
  return new C.CustomShader({lightingModel:C.LightingModel.UNLIT,uniforms:{u_s:U(V.VEC3,new C.Cartesian3(1,1,1)),u_e:U(V.VEC3,new C.Cartesian3()),u_i:U(V.FLOAT,0)},
    varyings:{v_z:C.VaryingType.VEC2,v_t:C.VaryingType.VEC2,v_p:C.VaryingType.VEC3},
    vertexShaderText:`void vertexMain(VertexInput vsInput, inout czm_modelVertexOutput vsOutput){ v_z=vsInput.attributes.zone.xy; v_t=vsInput.attributes.texCoord_0; v_p=vsInput.attributes.positionMC; }`,
    fragmentShaderText:`
float ci(float v,float ar,float gn){ float f=fract(v/ar), e=min(f,1.-f)*ar, w=fwidth(v), aa=w*1.2+1e-4; return (1.-smoothstep(gn-aa,gn+aa,e))*(1.-smoothstep(ar*.2,ar*.6,w)); }
float h2(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x); }
float gr(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1.,0.)),f.x),mix(h2(i+vec2(0.,1.)),h2(i+vec2(1.,1.)),f.x),f.y); }
void fragmentMain(FragmentInput fsInput, inout czm_modelMaterial m){
  float z=floor(v_z.x+.5), ao=v_z.y/255., px=max(fwidth(v_t.x),fwidth(v_t.y)), ya=1.-smoothstep(.02,.16,px); vec2 t=v_t; vec3 N=normalize(fsInput.attributes.normalEC), P=fsInput.attributes.positionEC, E=normalize(-P), L=czm_lightDirectionEC, c=vec3(.7); float sp=.04, ru=.55, ic=0.;
  vec3 Tx=dFdx(P), Ty=dFdy(P), T1=normalize(Tx-N*dot(Tx,N)+1e-9), T2=cross(N,T1); float kb=0.;
  if(z==1.){ float pn=h2(floor(t/vec2(1.18,1.31))); c=vec3(.80,.79,.76)*(.90+.12*pn); c*=1.-.34*ci(t.x,1.18,.012)-.26*ci(t.y,1.31,.010); c*=1.-.10*ci(t.x+.3,.295,.006)*ya-.10*ci(t.y+.1,.327,.006)*ya; kb=.32*ya; }
  else if(z==2.){ c=vec3(.52,.51,.48); sp=.25; ru=.42; }
  else if(z==3.||z==9.){ float a=z==9.?1.:0.; c=mix(vec3(.018,.024,.075),vec3(.010,.013,.030),a); float k=max(ci(t.x,.0885,.004),ci(t.y,.0885,.004))*(1.-smoothstep(.02,.05,px)); c+=vec3(.10,.09,.07)*k; c=mix(c,vec3(.30,.24,.15),.8*max(ci(t.y,2.02,.022),ci(t.x,1.15,.014))); c*=.85+.3*h2(floor(t/vec2(.354,.354))+3.); sp=.10; ru=.22; }
  else if(z==4.){ c=vec3(.86,.87,.88)*(1.-.22*ci(t.x,.31,.008)-.16*ci(t.y,1.05,.008)); sp=.08; ru=.3; }
  else if(z==5.){ c=vec3(.10,.10,.11); sp=.16; ru=.4; }
  else if(z==6.){ c=vec3(.62,.38,.12); sp=.5; ru=.34; kb=.75*ya; }
  else if(z==7.){ c=vec3(.01,.013,.02); sp=.25; ru=.08; ic=1.; }
  else if(z==8.){ float pn=h2(floor(t/vec2(.92,.86))+7.); c=vec3(.50,.50,.44)*(.80+.26*pn); c*=1.-.32*ci(t.x,.92,.013)-.26*ci(t.y,.86,.013); kb=.55*ya; }
  else if(z==10.){ c=vec3(.42,.42,.40); sp=.05; }
  else if(z==11.){ c=vec3(.72,.50,.08); }
  else if(z==12.){ c=vec3(.84,.83,.80); c*=1.-.2*ci(t.x,1.9,.03); kb=.2*ya; }
  else if(z==13.){ c=vec3(.44,.23,.075)*(1.-.35*max(ci(t.x,.0885,.005),ci(t.y,.0885,.005))*(1.-smoothstep(.02,.05,px))); c=mix(c,vec3(.5,.42,.3),.6*ci(t.y,2.02,.02)); }
  if(kb>0.){ vec2 q=t*3.4; float g0=gr(q)+.5*gr(q*2.7+5.), gx=gr(q+vec2(.12,0.))+.5*gr((q+vec2(.12,0.))*2.7+5.), gy=gr(q+vec2(0.,.12))+.5*gr((q+vec2(0.,.12))*2.7+5.); N=normalize(N+(T1*(gx-g0)+T2*(gy-g0))*kb); }
  float nl=max(dot(N,L),0.); vec3 up=normalize((czm_viewRotation*normalize(fsInput.attributes.positionWC)).xyz), H=normalize(L+E); float al=ru*ru, nh=max(dot(N,H),0.), dn=nh*nh*(al*al-1.)+1., D=al*al/(3.1416*dn*dn), fr=pow(1.-max(dot(N,E),0.),5.), G=.25/max(.25,max(dot(L,H),0.));
  float y=max(.5-.5*dot(N,up),0.); vec3 I=u_s*nl*mix(.55,1.,ao)+u_e*y*y*ao+vec3(.026,.028,.034)*(1.+2.4*u_i)*ao;
  if(z==10.){ I=I*.35+u_e*.35*y+vec3(.018); }
  vec3 o=c*I*1.3+u_s*min(D*G*nl,9.)*(sp+(1.-sp)*fr*.6)*mix(.4,1.,ao)*(z==6.||z==2.?c*1.6:vec3(1.))*.5;
  vec3 R=reflect(-E,N); o+=u_e*max(-dot(R,up),0.)*(sp+(1.-sp)*fr)*.55*ao;                    // Dünya'nın yansıması
  o+=vec3(1.,.72,.38)*ic*u_i*.9;
  m.diffuse=o/(1.+max(max(o.r,max(o.g,o.b))-.8,0.)*.55); m.alpha=1.; }`});
}

/* --- sahne: karanlık yarı, şehir ışıkları, yıldızlar --- */
function uzSahne(on){
  const g=scene.globe, c=layers.city;
  if (on) { UZ.eski=[g.lightingFadeOutDistance,g.lightingFadeInDistance,g.nightFadeOutDistance,g.nightFadeInDistance,g.vertexShadowDarkness,scene.fog.enabled]; g.enableLighting=true; g.lightingFadeOutDistance=1; g.lightingFadeInDistance=2; g.nightFadeOutDistance=1; g.nightFadeInDistance=2; g.vertexShadowDarkness=.03; scene.fog.enabled=false;
    renkAyar(0); if (layers.koyu) layers.koyu.show=false; if (c) { c.dayAlpha=0; c.nightAlpha=1; c.alpha=1; c.show=true; c.brightness=26; }   // karanlık yarı .03 ile çarpıldığı için ışıklar o oranda güçlendirilir
    g.atmosphereBrightnessShift=0; g.atmosphereSaturationShift=0; g.showGroundAtmosphere=true;
    if (!scene.skyBox) try { scene.skyBox=C.SkyBox.createEarthSkyBox(); } catch {} if (scene.skyBox) scene.skyBox.show=true; scene.backgroundColor=C.Color.BLACK; const s=scene.skyAtmosphere; if (s) { s.saturationShift=0; s.atmosphereLightIntensity=50; }
    if (!scene.sun) scene.sun=new C.Sun(); if (!scene.moon) scene.moon=new C.Moon(); scene.sun.show=scene.moon.show=true; if (gTiles) { gTiles.show=false; g.show=true; } if (nav) nav.show=false; for (const I of shown) if (I.lamps) { scene.primitives.remove(I.lamps); I.lamps=null; } }
  else if (UZ.eski) { [g.lightingFadeOutDistance,g.lightingFadeInDistance,g.nightFadeOutDistance,g.nightFadeInDistance,g.vertexShadowDarkness,scene.fog.enabled]=UZ.eski; UZ.eski=null; g.enableLighting=false; if (c) { c.dayAlpha=1; c.nightAlpha=1; c.alpha=0; c.show=false; c.brightness=1; } if (scene.sun) scene.sun.show=false; if (scene.moon) scene.moon.show=false; if (scene.skyBox) scene.skyBox.show=false; NIGHT.t=0; applyImg(true); }
}
/* başlangıç bakışı: kamera istasyonun güneş alan yanında dursun */
function uzYaw(r,v){ const s=gunesYon(UZ.ms), U=norm3(r), k=dot3(v,U), f=norm3(v.map((a,i)=>a-U[i]*k)); return wrap(Math.atan2(-dot3(s,cross3(f,U)),-dot3(s,f))+.65); }
async function uzBasla(){
  if (busy) return; busy=true; const fb=$('fly'), ft=fb.textContent; fb.textContent='İstasyona bağlanılıyor'; fb.disabled=true; let veri=null; const tl=uzVeri();
  try { [veri]=await Promise.all([wait(uzModelGet(),20000),wait(tl,3500).catch(()=>{})]); } catch (e) { console.error(e); } fb.textContent=ft; fb.disabled=false; busy=false; if (!veri) { toast('İstasyonun modeli indirilemedi. Bağlantını kontrol edip tekrar dene.'); return; }
  UZ.ms=Date.now(); const q=issAt(UZ.ms), p=yerNokta(q.r); uzAnaKapat();
  F={uzay:1,P:ISSP,b:{ground:0,parts:[]},from:null,to:null,lat:p.lat,lon:p.lon,hdg:0,roll:0,pit:0,gam:0,alt:p.h,gs:0,v:q.hiz,ground:false,auto:true,thr:0,phase:'nav',warp:1,eff:1,paused:false,over:false,t:0,dist:0,total:0,vs:0,model:null,tk:false,gp:0,gc:0};
  Object.assign(view,{mode:0,yaw:uzYaw(q.r,q.v),pitch:0,zoom:1,idle:0}); home.spin=false; MM.z=0; warpMenu(false); viewMenu(false); NIGHT.d=.1; uzSahne(true); UZ.ev=null; UZ.ab=0;
  document.body.classList.remove('home'); $('home').hidden=true; $('hud').hidden=false; $('hud').classList.add('uzay'); $('card').hidden=true; homePts.show=false; pts.removeAll(); labs.removeAll(); arc.removeAll(); W.resize();
  $('pF').textContent='ISS'; $('pT').textContent=''; scene.globe.tileCacheSize=DOKUNMA?(Math.min(screen.width,screen.height)>=700?400:320):opt.q==='1'?300:700; ekKontrol(); paintHud(); snd();
  toast(UZ.taze?'İstasyon şu an gerçekten burada':'Güncel yörünge verisi alınamadı, konum yaklaşık',4500);
  try { const me=F, sh=uzShader(), m=await C.Model.fromGltfAsync({url:veri,basePath:'uzay/iss/',customShader:sh,allowPicking:false,incrementallyLoadTextures:false,backFaceCulling:true,environmentMapOptions:{enabled:false}}); m._uz=sh; if (F===me) F.model=scene.primitives.add(m); } catch (e) { console.error(e); toast('İstasyonun modeli yüklenemedi',4000); }
}
function uzBitir(){ $('hud').classList.remove('uzay'); uzSahne(false); }

/* --- her kare --- */
function uzTick(dt){
  const w=F.warp; F.eff=w; if (!F.paused) { F.t+=dt*w; if (w===1) UZ.ms=Date.now(); else UZ.ms+=dt*1000*w; }   // ×1'de hep gerçek saate bağlı
  const ms=UZ.ms, q=issAt(ms), s=gunesYon(ms), r=q.r, U=norm3(r), k=dot3(q.v,U), f=norm3(q.v.map((v,i)=>v-U[i]*k)), sag=cross3(f,U), p=yerNokta(r), p2=yerNokta(issAt(ms+1000).r);
  F.hdg=course(p,p2); F.lat=p.lat; F.lon=p.lon; F.vs=p2.h-p.h; F.alt=p.h; F.v=q.hiz; F.pos=c3(r); const mix=(a,x,b,y,c=[0,0,0],z=0)=>[a[0]*x+b[0]*y+c[0]*z,a[1]*x+b[1]*y+c[1]*z,a[2]*x+b[2]*y+c[2]*z]; F.ax={U,u:U,f,r:sag,mix,E:sag,N:f};
  const pay=UZ.gun=gunPay(r,s), al=dot3(s,U); scene.light.direction=c3(s.map(v=>-v)); scene.light.intensity=2; scene.light.color=C.Color.WHITE; if ((UZ.st=(UZ.st||0)-dt*w)<=0) { UZ.st=1; W.clock.currentTime=C.JulianDate.fromDate(new Date(ms)); scene.atmosphere.dynamicLighting=C.DynamicAtmosphereLightingType.SUNLIGHT; }
  const m=F.model; if (m&&m.ready) {
    m.modelMatrix=new C.Matrix4(f[0],-sag[0],U[0],r[0], f[1],-sag[1],U[1],r[1], f[2],-sag[2],U[2],r[2], 0,0,0,1);
    const sx=-dot3(s,sag), sy=al, sz=dot3(s,f), a=Math.atan2(-sy,sz), b=Math.atan2(sx,Math.hypot(sy,sz)), A=C.Matrix3.fromRotationX(a), B=C.Matrix3.fromRotationY(b), T=C.Matrix4, z=new C.Cartesian3();   // kirişin uçları ve kanatlar güneşe döner
    if (UZ.a!==a||m._ka!==1) { UZ.a=a; m._ka=1; const G=T.fromRotationTranslation(A,z); for (const j of [0,1]) { const n=m.getNode('dis'+j); if (n) n.matrix=T.clone(G); }
      for (let i=0;i<8;i++) { const n=m.getNode('kanat'+i), alt=i%2; if (n) n.matrix=T.multiply(G,T.fromRotationTranslation(alt?C.Matrix3.multiply(B,C.Matrix3.fromRotationZ(Math.PI),new C.Matrix3()):B,new C.Cartesian3([34.8,49.6,-34.8,-49.6][i>>1],alt?-2.4:2.4,0)),new T()); } }
    const ki=smooth(0,.8,pay), h=smooth(-.12,.5,al); m._uz.setUniform('u_s',new C.Cartesian3(pay,pay*lerp(.62,.985,ki),pay*lerp(.34,.95,ki))); m._uz.setUniform('u_e',new C.Cartesian3(.20*h+.004,.27*h+.005,.40*h+.010)); m._uz.setUniform('u_i',1-pay*.75);
  }
  uzKamera(); blend(F.alt); if (layers.s2) layers.s2.show=true;
  if ((hudT-=dt)<0) { hudT=.2; uzHud(); } if ((nearT-=dt)<0) { nearT=1.2; uzYakin(); } if ((miniT-=dt)<0) { miniT=.5; mini(); }
}
function uzKamera(){
  const x=F.ax, o=[F.pos.x,F.pos.y,F.pos.z], cam=scene.camera, asp=cam.frustum.aspectRatio||1, N=(a,b,c)=>x.mix(x.mix(o,1,x.r,-a,x.U,b),1,x.f,c), yon=(ya,pt)=>norm3(x.mix(x.mix(x.f,Math.cos(ya),x.r,Math.sin(ya)),Math.cos(pt),x.U,Math.sin(pt))); let p,d,u=x.U,fv=60,nr=.4;
  if (view.mode===6) { view.yaw=clamp(view.yaw,-2.6,2.6); const pt=clamp(-.98+view.pitch,-1.5,-.2); d=yon(view.yaw,pt); p=x.mix(N(6.6,-7.1,-7.3),1,d,-.42); fv=asp>1?88:80; nr=.05; }
  else if (view.mode===7) { d=yon(1.72+view.yaw,clamp(-.30+view.pitch,-1.5,1.2)); p=N(21.4,3.4,4.6); fv=asp>1?82:72; }
  else if (view.mode===3) { p=x.mix(o,1,x.U,165*clamp(1.25/asp,1,1.7)*view.zoom+10); d=x.U.map(v=>-v); const c=Math.cos(view.yaw), s=Math.sin(view.yaw); u=x.mix(x.f,c,x.r,s); }
  else { const el=clamp(.33+view.pitch,-1.45,1.45), y=view.yaw, R=128*clamp(1.15/asp,1,1.75)*view.zoom+8, t=N(0,-2.5,-4), h=yon(y,0); p=x.mix(t,1,h,-Math.cos(el)*R,x.U,Math.sin(el)*R); d=norm3(sub3(t,p)); }
  if (Math.abs(cam.frustum.fov-fv*D2R)>1e-5) cam.frustum.fov=fv*D2R; if (cam.frustum.near!==nr) cam.frustum.near=nr;
  const dd=norm3(d), rt=norm3(cross3(dd,u)); u=cross3(rt,dd); cam.setView({destination:c3(p),orientation:{direction:c3(dd),up:c3(u)}});
}

/* --- göstergeler --- */
function uzOlay(){   // sıradaki gün doğumu ya da batımı ve bu dilimin başı
  const e=UZ.ev, ms=UZ.ms; if (e&&ms<e.t1&&ms>=e.t0) return e; const G=t=>gunPay(issAt(t).r,gunesYon(t))>.5, g=G(ms), ara=y=>{ for (let i=1;i<160;i++) if (G(ms+y*i*3e4)!==g) { let a=ms+y*(i-1)*3e4, b=ms+y*i*3e4; for (let j=0;j<6;j++) { const c=(a+b)/2; if (G(c)===g) a=c; else b=c; } return b; } return ms+y*48e5; }; return UZ.ev={g,t0:ara(-1),t1:ara(1)};
}
function uzHud(){
  const m=opt.unit==='m', e=uzOlay(), hd=((F.hdg*R2D)%360+360)%360, f=clamp((UZ.ms-e.t0)/(e.t1-e.t0),0,1), kal=(e.t1-UZ.ms)/1000;
  $('iS').textContent=n0(m?F.v*3.6:F.v/KT); $('uS').textContent=m?'km/sa':'knot'; $('iA').textContent=n0(m?F.alt/1000:F.alt/1852); $('uA').textContent=m?'km yükseklik':'nm yükseklik'; $('iH').textContent=n0(hd)+'°'; $('uH').textContent=['kuzey','kuzeydoğu','doğu','güneydoğu','güney','güneybatı','batı','kuzeybatı'][Math.round(hd/45)%8];
  $('pD').textContent=`${e.g?'Gün batımına':'Gün doğumuna'} ${eta(kal)}`; $('track').firstElementChild.style.width=f*100+'%'; $('track').lastElementChild.style.left=f*100+'%';
  $('bWarp').lastElementChild.textContent=F.paused?'duraklatıldı':F.warp===1?(UZ.taze?'canlı':'yaklaşık'):'×'+F.warp;
}
const uzAlt=p=>{ const n=nearAir(p,900,a=>(a.t==='L'||a.t==='M')&&a.city)[0]; return n?[n[0]<2.2e5?'Altında':'Yakında',`${cityOf(n[1]).split(/[,(]/)[0].trim()}, ${country(n[1].cc)}`]:['Altında','açık okyanus']; };
function uzYakin(){
  const a=uzAlt(F); $('near').textContent=a.join(': '); labs.removeAll(); pts.removeAll(); if (opt.lab!=='1'||view.mode===3) return; const al=[];
  for (const [,q] of nearAir(F,1500,a=>a.t==='L'&&a.iata&&a.city)) { if (al.length>13) break; if (al.some(b=>dist(b,q)<1.9e5)) continue; al.push(q); pts.add({position:v3(q,q.el+40),pixelSize:5,color:C.Color.WHITE,outlineColor:C.Color.fromCssColorString('#04121e'),outlineWidth:2}); label(q,cityOf(q).split(/[,(]/)[0].trim().slice(0,22),false); }
}
function uzMini(g,sx,sy,w,h){   // karanlık yarı ve bir turluk yer izi
  const s=gunesYon(UZ.ms), dec=Math.asin(s[2]), l0=Math.atan2(s[1],s[0]), t=Math.tan(Math.abs(dec)<.002?.002:dec), st=6; g.fillStyle='rgba(2,8,22,.55)'; const px0=sx(.5);
  for (let x=0;x<w;x+=st) { const lon=((x+st/2-px0)/UZ.S)*2*Math.PI, y=sy(mercY(Math.atan(-Math.cos(lon-l0)/t))); if (t>0) g.fillRect(x,y,st,h-y); else g.fillRect(x,0,st,y); }
  if (!UZ.iz||Math.abs(UZ.ms-UZ.izT)>3e4) { UZ.izT=UZ.ms; UZ.iz=[]; for (let i=-46;i<=93;i++) { const r=issAt(UZ.ms+i*6e4).r; UZ.iz.push([i,Math.atan2(r[1],r[0])/(2*Math.PI)+.5,mercY(Math.asin(r[2]/Math.hypot(...r)))]); } }
  g.lineJoin='round'; for (const [ge,rk,kl] of [[1,'#ffffff66',3],[0,'#ff5a14',4]]) { g.strokeStyle=rk; g.lineWidth=kl; g.beginPath(); let o=null; for (const [i,X,Y] of UZ.iz) { if (ge?i>0:i<0) continue; const x=sx(X), y=sy(Y); if (o===null||Math.abs(x-o)>w*.4) g.moveTo(x,y); else g.lineTo(x,y); o=x; } g.stroke(); }
}
function uzWarp(w){ const geri=w===1&&F.warp>1; F.warp=w; hudT=0; warpMenu(false); if (w>1) toast('Zaman ileri sarılıyor. ×1 ile şu ana dönersin.'); else if (geri) { $('fade').style.opacity=1; UZ.ms=Date.now(); UZ.iz=null; UZ.ev=null; setTimeout(()=>{ $('fade').style.opacity=0; toast('Şu ana döndün'); },420); } }
function uzMenu(){ F.paused=true; hudT=0; const g=Date.now()-UZ.y.ep; card('Uzay istasyonu',UZ.taze?`Konum gerçek yörünge verisinden hesaplanıyor (veri ${eta(Math.max(0,g/1000))} önce ölçüldü).`:'Güncel yörünge verisi alınamadı; istasyonun yeri yaklaşık.',[['Hız',n0(F.v*3.6)+' km/sa'],['Yükseklik',n0(F.alt/1000)+' km'],['Bir tur','yaklaşık 93 dk']],[['Yörüngeye dön',()=>{F.paused=false;}],['Ayarlar',()=>openSheet('settings')],['Ana ekran',goHome]]); }

/* --- ana ekran: seçiliyken dünya istasyonu izler --- */
function uzAnaKapat(){ if (UZ.nok) { UZ.nok[0].removeAll(); UZ.nok[1].removeAll(); } }
function uzAna(dt){
  if (!sel.plane.uzay||!UZ.y) return; const ms=Date.now(), r=issAt(ms).r, p=yerNokta(r); if (!UZ.nok) UZ.nok=[scene.primitives.add(new C.PointPrimitiveCollection()),scene.primitives.add(new C.LabelCollection())]; const [N,L]=UZ.nok;
  if (!N.length) { N.add({pixelSize:15,color:C.Color.fromCssColorString('#ff5a14'),outlineColor:C.Color.WHITE,outlineWidth:3}); L.add({text:'ISS',font:'700 17px Barlow, Arial, sans-serif',fillColor:C.Color.WHITE,outlineColor:C.Color.fromCssColorString('#04121e'),outlineWidth:4,style:C.LabelStyle.FILL_AND_OUTLINE,pixelOffset:new C.Cartesian2(0,-16),horizontalOrigin:C.HorizontalOrigin.CENTER,verticalOrigin:C.VerticalOrigin.BOTTOM}); }
  N.get(0).position=L.get(0).position=c3(r); if (home.izle&&!home.drag) { home.tlat=clamp(p.lat,-1.35,1.35); home.tlon=p.lon; } if ((UZ.ab-=dt)<=0) { UZ.ab=2; homeInfo(); }
}
function uzAnaYol(){ arc.removeAll(); const t=Date.now(), P=[]; for (let i=0;i<=120;i++) P.push(c3(issAt(t+i*46500).r)); arc.add({positions:P,width:3,material:C.Material.fromType('Color',{color:C.Color.fromCssColorString('#ff5a14').withAlpha(.85)})}); }
function uzBilgi(){ if (!UZ.y) return ''; const p=yerNokta(issAt(Date.now()).r), a=uzAlt(p); return `Şu an ${n0(p.h/1000)} km yukarıda, ${a[1]==='açık okyanus'?'açık okyanusun üstünde':(a[0]==='Altında'?'':'en yakın şehir ')+a[1]+(a[0]==='Altında'?' üstünde':'')}. ${UZ.taze?'Canlı konum.':'Konum yaklaşık.'}`; }
