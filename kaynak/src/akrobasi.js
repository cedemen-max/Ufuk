/* ---------- akrobasi gösterisi: çift kanatlı uçakla takla, fıçı, ters uçuş; arkada renkli duman, yerden izleme ----------
   Öğretmen her hareketi önce gösterir, sonra oyuncu dener. İkisi de aynı adımları (AKR_H) uçar. Puan ve sıralama ekleme. Denetim: t144.py
   F.akr doluyken step() yalnız akrStep'i çağırır: uçağın duruşu burun (f) ve tepe (u) vektörleridir (doğu, kuzey, yukarı), burun nereye bakıyorsa oraya uçar. Yere yaklaşınca kendiliğinden toplar, kaza olmaz.
   Adım t: cek (kolu çek, a derece), yat (yana dön, a derece), ters (a saniye baş aşağı), dik (hız bitene kadar tırman), don (tepede burnu yana devir), duz */
const AKR_YER={lat:37.9463,lon:27.3165,hv:'LTFB'}, AKR_H=[
 {id:'fici',ad:'Fıçı',en:'Roll',alt:'Burun ileri bakarken kendi çevresinde tam bir dönüş.',a:[{t:'yat',a:360,s:'Kolu yana yatır, dönüş bitene kadar bırakma'}]},
 {id:'takla',ad:'Takla',en:'Loop',alt:'Gökyüzüne kocaman bir daire çizersin.',a:[{t:'cek',a:360,s:'Kolu {c}, daire kapanana kadar bırakma'}]},
 {id:'ters',ad:'Ters uçuş',en:'Inverted flight',alt:'Yarım dönüş, baş aşağı düz uçuş, yarım dönüş daha.',a:[{t:'yat',a:180,s:'Kolu yana yatır, baş aşağı gelince bırak'},{t:'ters',a:5,s:'Kolu bırak, baş aşağı düz uç'},{t:'yat',a:180,s:'Kolu yine yana yatır, düzel'}]},
 {id:'yarim',ad:'Yarım takla',en:'Half loop',alt:'Yarım daireyle yükselir, tepede düzelirsin. Geldiğin yöne döner, daha yukarıda çıkarsın.',a:[{t:'cek',a:180,s:'Kolu {c}, tepede baş aşağı gelince bırak'},{t:'yat',a:180,s:'Kolu yana yatır, düzel'}]},
 {id:'dik',ad:'Dikey tırmanış',en:'Hammerhead',alt:'Dimdik yukarı, tepede neredeyse durup yana devrilir, dimdik aşağı inersin.',a:[{t:'cek',a:86,s:'Kolu {c}, burun dimdik yukarı baksın'},{t:'dik',s:'Kolu bırak, uçak yavaşlasın'},{t:'don',a:180,s:'Kolu yana it, uçak devrilsin'},{t:'cek',a:86,s:'Kolu {c}, dalıştan çık'}]},
 {id:'sekiz',ad:'Yatık sekiz',en:'Cuban eight',alt:'İki taklayla gökyüzüne yan yatmış bir sekiz çizersin.',a:[{t:'cek',a:225,s:'Kolu {c}, tepeyi aşıp aşağı bakana kadar'},{t:'yat',a:180,s:'Kolu yana yatır, düzel'},{t:'cek',a:270,s:'Kolu {c}, yine tepeyi aş'},{t:'yat',a:180,s:'Kolu yana yatır, düzel'},{t:'cek',a:45,s:'Kolu {c}, düz uçuşa çık'}]}];
const AKR_RENK=[['kapalı',null],['beyaz',[1,1,1]],['kırmızı',[.93,.16,.16]],['turuncu',[1,.52,.1]],['sarı',[1,.84,.16]],['yeşil',[.18,.74,.38]],['mavi',[.16,.46,.95]],['mor',[.62,.3,.86]]], AKR_P=2.5, AKR_Q=1.2, AKR_YUK=250;
const AKR={b:null,p:[],n:0,k:0,m:null,yuk:0,renk:2,c:null}, akrVar=()=>!!(F&&F.akr), akrN=()=>opt.q==='1'?220:DOKUNMA?460:760;
const akrListe=()=>`<article class="zi"><b>Akrobasi gösterisi</b><p>Çift kanatlı uçakla renkli duman bırakarak takla, fıçı ve ters uçuş. Öğretmen her hareketi önce gösterir, sonra sıra sana gelir.</p><small>Akrobasi uçağı</small><div><button data-ak="ders">Hareketleri öğren</button><button data-ak="gosteri">Gösteriyi izle</button><button data-ak="serbest">Serbest uç</button></div></article>`;
async function akrBasla(mod,i=0,ogr=1){
  const a=byCode.get(AKR_YER.hv), P=PLANES.find(p=>p.id==='akrobasi'); if (busy||!ready||!a) return; if (F) goHome(); closeSheets(); SES.n1=0; sesAc(); if (opt.ctl==='egim') egimIste(); TUR.eski={tod:opt.tod,hava:opt.hava}; opt.tod='gun'; opt.hava='0'; const me=F, T={akr:mod,i,ogr,ad:'Akrobasi'};
  try { await startFlight(a,null,P,'hava',{lat:AKR_YER.lat*D2R,lon:AKR_YER.lon*D2R,hdg:Math.PI/2,gs:0,alt:AKR_YUK,v:62,thr:.6},T); } catch (e) { console.error(e); } if (F===me||!F) turSil();
}
/* startFlight içinden */
function akrKur(T){
  const M={lat:AKR_YER.lat*D2R,lon:AKR_YER.lon*D2R}; F.akr={T,mod:T.akr,i:T.i,M,V:dest(M,Math.PI,430),ad:0,top:0,ev:'gir',dn:1,kh:Math.PI/2,bos:0,say:{},iz:0}; F.free=true; F.from=byCode.get(AKR_YER.hv); $('pF').textContent=T.ad; $('pT').textContent=''; $('hud').classList.add('akr');
  akrRenk(AKR.renk||2); if (T.akr==='serbest') { akrYer(-900); F.auto=false; F.thr=.6; toast('Gökyüzü senin. Kolu bırakınca uçak kendini düzeltir',4200); gorSoyle('Kumanda sende. İstediğin hareketi yap, kolu bırakırsan uçak düz uçar.','You have control. Try any figure you like. Let go of the stick and the plane levels itself.'); }
  else if (T.akr==='gosteri') { akrYer(-1300); F.auto=true; view.mode=12; toast('Gösteri başlıyor. Görünümden uçağa da binebilirsin',4200); gorSoyle('Gösteriye hoş geldiniz. Çift kanatlı uçağımız soldan yaklaşıyor.','Welcome to the show. Our biplane is coming in from the left.'); }
  else akrDers(T.i,T.ogr); akrSeyirci().catch(e=>{ if (e) console.warn('akrobasi',e); }); paintHud(); paintThr();
}
/* uçağı gösteri hattına koyar: z metre, hattın ortasından doğuya */
function akrYer(z,dn=1){ const R=F.akr, q=dest(R.M,Math.PI/2,z), y=dn>0?Math.PI/2:-Math.PI/2, g=elevAt(R.M,12)??5; R.z0=g; Object.assign(R,{f:[Math.sin(y),Math.cos(y),0],u:[0,0,1],dn,kh:y,ad:0,top:0,bos:0,ev:'gir',kx:0,ky:0,tersT:0,kur:0,yp:0,yq:0,hiz:0}); Object.assign(F,{lat:q.lat,lon:q.lon,alt:g+AKR_YUK+F.b.ground,v:62,ground:false,landed:false,phase:'nav',warp:1,over:false,paused:false,crash:0}); akrAci(); view.hdg=y; }
function akrDers(i,ogr){ const R=F.akr, H=AKR_H[i]; R.mod='ders'; R.i=i; R.bit=0; akrYer(ogr?-750:-650); AKR.p=[]; F.auto=!!ogr; F.thr=.6; paintThr(); if (ogr) gorSoyle(`${H.ad}. ${H.alt} Önce ben gösteriyorum.`,`${H.en}. Watch me first.`); else gorSoyle(`Sıra sende. ${akrSoz(H.a[0])}.`,'Your turn. Follow the instructions on the card.'); paintHud(); }
const akrSoz=q=>q.s.replace('{c}',opt.inv==='1'?'aşağı çek':'yukarı it');
/* öğretmen ile oyuncu arasında geçiş: otopilot düğmesi */
function akrOto(on){ const R=F.akr; if (R.mod==='ders') { akrGec(()=>akrDers(R.i,on?1:0)); return; } if (on) { R.mod='gosteri'; R.i=0; R.ad=R.top=0; R.ev='git'; F.auto=true; toast('Öğretmen gösteriyi uçuyor'); } else { R.mod='serbest'; R.ad=R.top=0; F.auto=false; F.thr=.6; if (view.mode===12) setView(0); toast('Kumanda sende'); } paintThr(); paintHud(); }
function akrGec(fn){ const me=F, R=F.akr; if (R.sar) return; R.sar=1; $('fade').style.opacity=1; setTimeout(()=>{ if (F===me) { fn(); R.sar=0; if (!F.auto&&view.mode===12) setView(0); } setTimeout(()=>{ $('fade').style.opacity=0; },450); },380); }
/* ---- duruş ---- */
function akrAci(){ const R=F.akr, f=R.f, u=R.u, h=Math.atan2(f[0],f[1]), p=Math.asin(clamp(f[2],-1,1)), r0=[Math.cos(h),-Math.sin(h),0], u0=[-Math.sin(h)*Math.sin(p),-Math.cos(h)*Math.sin(p),Math.cos(p)], r=cross3(f,u); F.hdg=h; F.pit=p; F.gam=p; F.roll=Math.atan2(-vnok(r,u0),vnok(r,r0)); }
function akrDon(p,q,s,w,dt){   // p: sağa yatış, q: burun yukarı, s: burun sağa (uçağa göre), w: dünyanın düşey ekseninde dönüş (sağa), rad/s
  const R=F.akr, n=Math.max(1,Math.ceil((Math.abs(p)+Math.abs(q)+Math.abs(s))*dt/.02)), h=dt/n; let f=R.f, u=R.u; for (let i=0;i<n;i++) { const r=cross3(f,u), f1=vtop(vtop(f,u,q*h),r,s*h), u1=vtop(vtop(u,f,-q*h),r,p*h); f=norm3(f1); u=norm3(vtop(u1,f,-vnok(u1,f))); } if (w) { const c=Math.cos(w*dt), k=Math.sin(w*dt), D=a=>[a[0]*c+a[1]*k,a[1]*c-a[0]*k,a[2]]; f=D(f); u=D(u); } R.f=f; R.u=u;
}
/* step() yerine */
function akrStep(dt){
  const R=F.akr, P=F.P, el=!F.auto, H=AKR_H[R.i], A=R.mod==='serbest'||R.bit||!(el||R.ev==='yap')?null:H.a[R.ad]; let x=0, y=0; if (el) { x=clamp(input.x+input.kx+input.tx,-1,1); y=clamp(input.y+input.ky+input.ty,-1,1); F.thr=clamp(F.thr+input.kt*dt*.5,0,1); if (R.kx) { if (Math.abs(x)<.06) R.kx=0; else x=0; } if (R.ky) { if (Math.abs(y)<.06) R.ky=0; else y=0; } }   // hareket bitince o yöndeki kol, bırakılana kadar sayılmaz
  if (F.gNow!==undefined) F.gs=F.gNow; const agl=F.alt-F.gs, v=F.v; let hv=el?lerp(36,80,F.thr):62;
  if (!el&&A) { const k=clamp(v/72,.45,1.1)/AKR_Q; if (A.t==='cek') y=k; else if (A.t==='yat') x=.75; else if (A.t==='don') x=1; }
  let gt=null; if (!el&&!A&&!R.bit) gt=akrGit();
  if (R.kur>0) { x=y=0; R.kur-=dt; }   // yere yaklaştı: kendisi toplar
  else if (el&&agl<Math.max(45,-v*R.f[2]*2.6)&&R.f[2]<.1) { R.kur=2.4; R.ad=R.top=0; toast('Yere yaklaştın, öğretmen topladı',2600); }
  R.yp+=(x*AKR_P-R.yp)*(1-Math.exp(-dt*9)); R.yq+=((y>0?y:y*.6)*AKR_Q-R.yq)*(1-Math.exp(-dt*7)); let p=R.yp, q=R.yq, s=0, w=0; const f=R.f, u=R.u, r=cross3(f,u), bs=Math.abs(x)<.06&&Math.abs(y)<.06; R.bos=bs?R.bos+dt:0;
  if (R.kur>0) { p=u[2]<0||Math.abs(r[2])>.1?clamp(3*(u[2]<0?(r[2]<0?-1:1):r[2]),-2.6,2.6):0; q=u[2]>.3?1.1*clamp((.35-f[2])*3,-.4,1):0; hv=70; }
  else if (gt) { const e=gt.roll-F.roll; p=clamp(wrap(e)*2.6,-1.8,1.8); q=clamp((gt.fz-f[2])*2,-.6,.6)*u[2]; hv=gt.v; }
  else if (A&&A.t==='cek') { p=p*.12+2.2*r[2]*u[2]*2; if (el&&R.top<3*D2R&&bs) q=-f[2]*u[2]*1.2; }   // kanatlar düz kalsın, daire düzlemden çıkmasın
  else if (A&&A.t==='yat') { const h=AKR_HEDEF(H,R.ad); q=q*.12+(h-f[2])*2.4*u[2]; s=(h-f[2])*2.4*r[2]; if (el&&R.bos>.9) p=0; }
  else if (A&&A.t==='dik') { p=q=0; hv=20; }
  else if (A&&A.t==='don') { s=x*1.25; p=0; q=0; hv=22; }
  else if (R.bos>.25||A&&A.t==='ters') { const k=Math.abs(f[2])<.93?1:.25; p=clamp(3*r[2]*Math.sign(u[2]||1),-1.4,1.4)*k; q=clamp(-f[2]*1.6,-.6,.6)*u[2]; if (Math.abs(f[2])>.9) q=-.5*Math.sign(f[2])*(u[2]<0?-1:1); }
  if (!A||A.t==='ters') { if (u[2]>.2&&Math.abs(f[2])<.75) w=clamp(9.81*Math.tan(clamp(F.roll,-1.2,1.2))/v,-.75,.75); if (!R.kur&&!gt&&Math.abs(y)<.06&&!(R.bos>.25)) { q+=-f[2]*u[2]*.9; s+=-f[2]*r[2]*.9; } }
  akrDon(p,q,s,w,dt); akrAci(); if (f[2]*0===0&&(R.u[2]>.35&&Math.abs(R.f[2])<.6||R.tersT>1.2)) R.kh=F.hdg; R.tersT=R.u[2]<-.8&&Math.abs(R.f[2])<.35?R.tersT+dt:0;
  F.v=clamp(v+((hv-v)*.4-9.81*R.f[2]*(A&&A.t==='dik'?1:.72))*dt,16,96); F.vs=F.v*R.f[2]; const k=R.f, d=F.v*Math.hypot(k[0],k[1])*dt; move(d); if (Math.abs(k[2])<.95) { const c=wrap(F.hdg-Math.atan2(k[0],k[1])); if (c) akrDon(0,0,0,c/dt,dt); } F.alt+=F.vs*dt; F.maxAlt=Math.max(F.maxAlt,F.alt); if (F.alt<F.gs+F.b.ground+12) { F.alt=F.gs+F.b.ground+12; if (R.f[2]<.1) { R.f=norm3([R.f[0],R.f[1],.12]); R.u=norm3(vtop([0,0,1],R.f,-R.f[2])); } }
  F.thrShow=clamp((hv-20)/60,.25,1); R.hiz=Math.abs(q); if (A&&!(R.kur>0)) akrAdim(A,p,q,s,dt); else if (R.mod==='serbest') akrTani(p,q,dt); akrDuman();
  if (el&&(R.uz=(R.uz||0)-dt)<0) { R.uz=1; if (dist(F,R.M)>4500&&!R.uy) { R.uy=1; toast('Gösteri alanından uzaklaştın. "Alana dön" düğmesi geri getirir',4000); } else if (dist(F,R.M)<2500) R.uy=0; }
}
/* yatarken burnun kalması gereken yükseklik açısı (sinüs) */
const AKR_HEDEF=(H,i)=>H.id==='sekiz'?-.7071:0;
/* adım ilerlemesi */
function akrAdim(A,p,q,s,dt){
  const R=F.akr, H=AKR_H[R.i]; let ok=false; if (R.bas===undefined) R.bas=0;
  if (A.t==='cek') { R.top=Math.max(0,R.top+q*dt); ok=R.top>=A.a*D2R; if (R.ad===H.a.length-1&&H.id!=='dik'&&R.top>(A.a-25)*D2R&&R.u[2]>.9&&Math.abs(R.f[2])<.03) ok=true; }
  else if (A.t==='yat') { R.top+=p*dt; const t=Math.abs(R.top); ok=t>=A.a*D2R-.02; if (A.a<=180&&t>2.6&&!F.auto&&R.u[2]*(R.ad===0?-1:1)>.985) ok=true; }
  else if (A.t==='ters') { if (R.u[2]<-.75) R.top+=dt; else if (R.u[2]>.5) { R.ad=R.top=0; toast('Baş aşağı kalamadın, yeniden dene',2600); return; } ok=R.top>=A.a; }
  else if (A.t==='dik') { R.top=clamp((60-F.v)/36,0,1); ok=F.v<24; } else if (A.t==='don') { R.top+=Math.abs(s)*dt; ok=R.top>=A.a*D2R; }
  if (!ok) return; if (A.t==='cek') R.ky=1; else R.kx=1; R.ad++; R.top=0; R.yp*=.2; R.yq*=.2; sesTik(); if (R.ad<H.a.length) return; R.ad=0; akrTamam();
}
const sesTik=()=>{ if (opt.snd==='1'&&!F.auto) sesTek(1175,.14,.1); };
const akrIler=()=>{ const R=F.akr, A=AKR_H[R.i].a[R.ad]; return !A?0:A.t==='ters'?R.top/A.a:A.t==='dik'?R.top:Math.min(1,Math.abs(R.top)/(A.a*D2R)); };
function akrTamam(){
  const R=F.akr, H=AKR_H[R.i], me=F; if (R.mod==='gosteri') { R.ev='git'; R.i++; if (R.i>=AKR_H.length) { R.i=AKR_H.length-1; R.bit=1; setTimeout(()=>{ if (F===me&&R.bit&&R.mod==='gosteri') akrKart(); },4500); } return; }
  R.bit=1; if (F.auto) { toast(`${H.ad} böyle yapılır. Şimdi sıra sende`,2600); setTimeout(()=>{ if (F===me&&R.bit&&F.auto&&R.mod==='ders') akrGec(()=>akrDers(R.i,0)); },2600); } else { gorSoyle(`Harika, ${H.ad.toLocaleLowerCase('tr')} tamam.`,`Great, the ${H.en.toLowerCase()} is done.`); setTimeout(()=>{ if (F===me&&R.bit&&R.mod==='ders'&&!F.over) akrKart(); },2400); }
}
/* serbest uçuşta yapılan hareketi tanır */
function akrTani(p,q,dt){ const R=F.akr, S=R.say, y=(a,k)=>{ S[k]=(S[k]||0)+1; toast(a+'!',1800); sesTik(); }; if (Math.abs(p)>.5) R.tp=Math.sign(p)===Math.sign(R.tp||p)?(R.tp||0)+p*dt:0; else if (R.bos>.5) R.tp=0; if (q>.25) R.tq=(R.tq||0)+q*dt; else if (q<.05&&R.bos>.6) R.tq=0; if (Math.abs(R.tp)>6.1) { R.tp=0; y('Fıçı','fici'); } if (R.tq>6.1&&Math.abs(R.f[2])<.3) { R.tq=0; y('Takla','takla'); } if (R.tersT>4&&!R.ty) { R.ty=1; y('Ters uçuş','ters'); } else if (R.tersT===0) R.ty=0; }
/* öğretmenin hareketler arası uçuşu: hatta dön, hizalan, başla */
function akrGit(){
  const R=F.akr, z=elevAt(R.M,12), d=dist(R.M,F), b=course(R.M,F), E=d*Math.sin(b), N=d*Math.cos(b); if (z!==undefined) R.z0=z; if (R.ev==='git') { if (R.u[2]>.9) { R.dn=Math.cos(F.hdg-Math.PI/2)>0?1:-1; R.ev='ac'; } return {roll:0,fz:0,v:66}; }
  let al=E*R.dn; if (R.ev==='ac'&&al>700) { R.dn=-R.dn; R.ev='gir'; al=-al; } const cr=N*R.dn, y=R.dn*Math.PI/2, w=R.ev==='ac'?y+clamp((cr-350)/200,-.8,.8):y+clamp(cr/220,-.8,.8), e=wrap(w-F.hdg), h=R.z0+AKR_YUK+F.b.ground-F.alt;   // cr: hattın soluna kaçış
  if (R.ev==='gir'&&al>(AKR_H[R.i].id==='ters'?-420:-160)&&al<350&&Math.abs(e)<.12&&Math.abs(cr)<70&&Math.abs(F.roll)<.12&&Math.abs(h)<45) { R.ev='yap'; R.ad=R.top=0; R.yp=R.yq=0; if (R.mod==='gosteri') { const H=AKR_H[R.i]; gorSoyle(`${H.ad}. ${H.alt}`,`${H.en}.`); } } else if (R.ev==='gir'&&al>350) R.ev='ac';
  return {roll:R.ev==='gir'&&Math.abs(e)>2?1.15:clamp(e*1.6,-1.15,1.15),fz:clamp(h*.012,-.32,.3),v:62};
}
/* ---- duman ---- */
function akrRenk(i){ AKR.renk=i%AKR_RENK.length; $('bGor').innerHTML=`Duman<small>${AKR_RENK[AKR.renk][0]}</small>`; $('bGor').style.setProperty('--dr',AKR_RENK[AKR.renk][1]?`rgb(${AKR_RENK[AKR.renk][1].map(c=>c*255|0)})`:'#ffffff66'); }
function akrDuman(){ const R=F.akr, c=AKR_RENK[AKR.renk][1]; if (!c||!F.pos) return; const z=opt.q==='1'?7.5:5; if ((R.iz+=F.v*.04)<z) return; R.iz=0; const x=axes(F.lat,F.lon,F.hdg,F.pit,F.roll), o=v3(F,visAlt(F.alt)+hOff(F)), q=x.mix(x.mix([o.x,o.y,o.z],1,x.f,-F.P.len*.52),1,x.u,-.35); AKR.p[AKR.n++%akrN()]={p:q,t:0,c,y:1,U:x.U,n:AKR.n}; }
function akrDumanCiz(dt){
  const N=akrN(), T=80; if (!AKR.b) { AKR.b=scene.primitives.add(new C.BillboardCollection({scene})); for (let i=0;i<N;i++) AKR.b.add({image:dumanDoku(),sizeInMeters:true,width:1,height:1,show:false,rotation:i*2.4}); } AKR.k++; const g=EF_RENK(NIGHT.d), B=AKR.b, L=B.length;
  for (let i=0;i<L;i++) { const q=AKR.p[i], e=B.get(i); if (!q) { if (e.show) e.show=false; continue; } q.t+=dt; if (!q.y&&(i+AKR.k)%4) continue; if (q.t>T) { AKR.p[i]=null; e.show=false; continue; } q.y=0; const s=6.5+7*(1-Math.exp(-q.t*.28)); e.position=c3(vtop(q.p,q.U,-Math.min(3,q.t*.05))); e.width=e.height=s; const k=smooth(0,14,q.t)*.22; e.color=new C.Color(lerp(q.c[0],1,k)*g[0],lerp(q.c[1],1,k)*g[1],lerp(q.c[2],1,k)*g[2],.95*(1-smooth(.5,1,q.t/T))*(1-smooth(.7,1,(AKR.n-q.n)/N))); if (!e._yk) { e._yk=1; e.translucencyByDistance=new C.NearFarScalar(12,0,45,1); } e.show=true; }
}

/* ---- yerdeki seyirciler ---- */
async function akrSeyirci(){
  const id=++AKR.yuk, me=F, R=F.akr, g=mdGeo(), r=[[214,60,50],[40,110,190],[240,190,50],[240,240,236],[50,150,100],[120,70,150],[235,120,40]]; let s=9; const rn=()=>(s=s*16807%2147483647)/2147483647; for (let i=0;i<46;i++) { const x=(rn()-.5)*44, z=i%3*1.5+rn()*.8, c=r[rn()*7|0], b=rn()<.25?.68:.92+rn()*.14; mdKutu(g,[x,.42*b,z],[.34,.84*b,.24],20,[44,52,70]); mdKutu(g,[x,1.16*b,z],[.48*b,.64*b,.3],20,c); mdKutu(g,[x,1.62*b,z],[.24*b,.28*b,.25*b],20,[208-rn()*70,164-rn()*60,134-rn()*50]); }
  for (let i=0;i<9;i++) mdKutu(g,[-26+i*6.5,.5,5.6],[.08,1,.08],20,[240,240,240]); mdKutu(g,[0,.95,5.6],[52,.05,.05],20,[232,110,40]); for (const [x,c] of [[-29,r[0]],[29,r[1]],[-34,r[2]],[34,r[4]]]) { mdKutu(g,[x,3,4],[.1,6,.1],20,[230,232,234]); mdKutu(g,[x+1.1,5.3,4],[2.2,1.3,.05],20,c); }
  const {m}=await mdModel([{g,x:0,y:0,h:0,u:0}],{x:0,y:0,h:0},null,13); if (id!==AKR.yuk||F!==me) { m.destroy(); throw 0; } AKR.m=scene.primitives.add(m); m.show=false;
}
/* ---- yerden izleme (görünüm 12), gemide köprüden ---- */
function izCam(dt,asp){
  if (F.gemi) { const R=F.gemi, h=gemGuv(-22,-4)+12, q=gemNok(-22,-4), p=v3(q,visAlt(h)+hOff(q)), a=Math.max(20,dist(q,F)), b=R.ev==='bekle'||R.ev==='firlat'; return {p:[p.x,p.y,p.z],t:[F.pos.x,F.pos.y,F.pos.z],fov:clamp(2*Math.atan((b?26:17)/a)*R2D,3.5,asp>1?52:66)}; }
  const R=F.akr, V=R.V; if ((R.vt=(R.vt||0)-dt)<0||R.vz===undefined) { R.vt=1; R.vz=groundAt(V)??elevAt(V,12)??R.z0; if (AKR.m) { AKR.m.modelMatrix=mdMat({a:dest(V,0,9)},[0,0],R.vz,0,0); AKR.m.show=true; } }
  const p=v3(V,R.vz+3+hOff(V)); let t=[F.pos.x,F.pos.y,F.pos.z]; const S=AKR.p.filter(q=>q&&(R.bk===undefined||q.t<R.bk)); if (F.over&&S.length) t=[0,1,2].map(i=>S.reduce((a,q)=>a+q.p[i],0)/S.length); const c=AKR.c, k=1-Math.exp(-dt*(F.over?1.6:7)); AKR.c=c&&vboy(vtop(c,t,-1))<900?c.map((v,i)=>v+(t[i]-v)*k):t; return {p:[p.x,p.y,p.z],t:AKR.c,fov:R.fv=lerp(R.fv||62,F.over||R.ev==='yap'||R.mod==='serbest'||!F.auto?clamp(2*Math.atan((asp>1?115:165)*(F.over?1.4:1)/Math.max(60,vboy(vtop(AKR.c,[p.x,p.y,p.z],-1))))*R2D,12,60):asp>1?48:62,1-Math.exp(-dt*1.2))};
}
/* ---- her karede ---- */
function akrTick(dt){ const R=F&&F.akr; if (!R) return; akrDumanCiz(F.paused&&!F.over?0:Math.min(.2,dt)*(F.over?.25:F.eff||1)); if (AKR.m&&view.mode!==12&&AKR.m.show&&R.vt!==undefined&&F.alt-F.gs>400) AKR.m.show=false; }
function akrHud(){
  const R=F.akr, k=$('gorevK'), H=AKR_H[R.i], A=H.a[R.ad], b=$('bGor'), y=$('bSkip'), i=k.querySelector('i'); b.hidden=!!F.over; b.classList.remove('simdi'); k.hidden=false; const yap=!R.bit&&(!F.auto||R.ev==='yap')&&R.mod!=='serbest'; let s,a;
  if (R.mod==='serbest') { const S=R.say, n=[['takla','takla'],['fici','fıçı'],['ters','ters uçuş']].filter(q=>S[q[0]]).map(q=>S[q[0]]+' '+q[1]); s='Serbest uçuş'; a=n.join(', ')||'Takla, fıçı, ters uçuş: hepsi serbest'; }
  else if (R.bit) { s=`${H.ad} tamam`; a=R.mod==='gosteri'?'Gösteri bitti':F.auto?'Şimdi sıra sende':'Harika uçtun'; } else if (F.auto) { s=H.ad; a=R.ev==='yap'?(R.mod==='ders'?'Öğretmen gösteriyor':`${R.i+1} / ${AKR_H.length}`):R.mod==='ders'?'Birazdan başlıyor':'Sıradaki hareket'; } else { s=H.ad+(H.a.length>1?`, ${R.ad+1} / ${H.a.length}`:''); a=akrSoz(A); }
  k.querySelector('b').textContent=s; k.querySelector('small').textContent=a; k.querySelector('svg').style.transform=`rotate(${F.roll*R2D}deg)`; i.hidden=!yap; i.style.setProperty('--p',yap?akrIler():0);
  $('pD').textContent=R.mod==='serbest'?'Serbest':`${R.i+1} / ${AKR_H.length}`; const f=R.mod==='serbest'?0:(R.i+(R.bit?1:0))/AKR_H.length; $('track').firstElementChild.style.width=f*100+'%'; $('track').lastElementChild.style.left=f*100+'%';
  const g=R.mod==='ders'&&F.auto&&!R.bit, z=!F.auto&&dist(F,R.M)>2600; y.hidden=!(g||z); y.firstChild.textContent=g?'Göstermeyi':'Alana'; y.lastChild.textContent=g?'geç':'dön';
}
const akrAtla=()=>{ const R=F.akr; if (R.mod==='ders'&&F.auto) akrGec(()=>akrDers(R.i,0)); else akrGec(()=>{ if (R.mod==='ders') akrDers(R.i,0); else { akrYer(-900); paintHud(); } }); };
function akrKart(){
  const R=F.akr, H=AKR_H[R.i], son=R.i>=AKR_H.length-1, me=F, go=(i,o)=>()=>akrGec(()=>akrDers(i,o)); F.over=true; F.paused=true; R.bk=1e9;
  if (R.mod==='gosteri') { card('Gösteri bitti','Altı hareketin hepsini gördün.',[],[['Hareketleri öğren',go(0,1)],['Yeniden izle',()=>akrBasla('gosteri')],['Serbest uç',()=>akrGec(()=>{ R.mod='serbest'; R.bit=0; AKR.p=[]; akrYer(-900); F.auto=false; F.thr=.6; paintThr(); paintHud(); })],['Ana ekran',goHome]]); return; }
  card(`${H.ad} tamam`,son?'Bütün hareketleri öğrendin. Artık kendi gösterini uçabilirsin.':`Sıradaki hareket: ${AKR_H[R.i+1].ad}. ${AKR_H[R.i+1].alt}`,[],[son?['Serbest uç',()=>akrGec(()=>{ R.mod='serbest'; R.bit=0; akrYer(-900); F.auto=false; F.thr=.6; paintThr(); paintHud(); })]:[`Sıradaki: ${AKR_H[R.i+1].ad}`,go(R.i+1,1)],...(AKR.renk?[['Dumanı yerden gör',()=>{ setView(12); me.paused=true; toast('Menü düğmesi derse geri getirir',4000); }]]:[]),['Yeniden dene',go(R.i,0)],['Öğretmen göstersin',go(R.i,1)],['Ana ekran',goHome]]);
}
function akrMenu(){ const R=F.akr; if (F.over) { setView(0); akrKart(); return; } F.paused=true; hudT=0; card('Mola',R.mod==='serbest'?'Serbest akrobasi':AKR_H[R.i].ad,[],[['Uçuşa dön',()=>{ F.paused=false; }],...AKR_H.map((H,i)=>i).filter(i=>R.mod==='ders'&&(i===R.i+1||i===R.i-1)).map(i=>[`${AKR_H[i].ad} dersine geç`,()=>akrGec(()=>akrDers(i,1))]),...(R.mod!=='ders'?[['Hareketleri öğren',()=>akrGec(()=>akrDers(0,1))]]:[['Serbest uç',()=>{ F.paused=false; akrOtoS(); }]]),['Ayarlar',()=>openSheet('settings')],['Uçuşu bitir',goHome]]); }
function akrOtoS(){ akrGec(()=>{ const R=F.akr; R.mod='serbest'; R.bit=0; akrYer(-900); F.auto=false; F.thr=.6; paintThr(); paintHud(); }); }
function akrSil(){ AKR.yuk++; for (const k of ['b','m']) if (AKR[k]) { if (!AKR[k].isDestroyed()) scene.primitives.remove(AKR[k]); AKR[k]=null; } AKR.p=[]; AKR.n=0; AKR.c=null; if ($('hud').classList.contains('akr')) { $('hud').classList.remove('akr'); $('bGor').textContent='Bırak'; $('bGor').style.removeProperty('--dr'); } if (F&&F.akr) { F.akr=null; $('gorevK').hidden=$('bGor').hidden=true; } }
