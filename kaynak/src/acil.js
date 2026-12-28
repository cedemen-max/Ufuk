/* ---------- acil durumlar ----------
   Ayar opt.acil: '0' kapalı (varsayılan), '1' açık: her uçuşta en çok bir olay. Kule en yakın uygun havaalanını önerir, uçuş hemen oraya çevrilir; oyuncu kendisi indirir ya da otopilota bırakır.
   F.acil={tip, n motor sayısı, yan duran motorun yanı (+1 sol, -1 sağ), k hız payı, tk tırmanma payı, suz süzülme oranı (0: motor var), ad: aday havaalanları, i: seçilen}. Puan ve ceza yoktur. */
const ACIL_MOTOR={dargovde:2,genisgovde:2,dev:4,supersonik:4,isjeti:2,turboprop:2,kargo:4,deniz:2,helikopter:2,savas:1,egitim:1,akrobasi:1,planor:1}, ACIL_SUZ={egitim:9.5,akrobasi:7.5,planor:26}, ACIL_HASTA=new Set(['dargovde','genisgovde','dev','supersonik','isjeti','turboprop','deniz','helikopter']), ACIL={son:'',F:null};
const acilSuz=()=>!!(F&&F.acil&&F.acil.suz), acilOlu=n=>{ const A=F&&F.acil; return !A||!A.yan||n<2?-1:n>2?(A.yan>0?1:2):A.yan>0?0:1; };
const acilPist=P=>P.heli?0:clamp(P.vr*P.vr*.42,450,2600);
const acilAd=a=>cityOf(a).split(/[,(\/]/)[0].trim();
/* motorsuz ulaşma payı (m): varıştaki dönüşler ve rüzgâr için bolca pay bırakılır */
function acilPay(a,suz){ const d=dist(F,a), c=course(F,a), v=F.P.vr*1.3, r=v*v/(G*.6), w=rzGuc()*Math.cos(RZ.y-c); return F.alt-a.el-F.b.ground-(d*1.25/(suz*clamp(1-w/v,.6,1.1))+(Math.abs(wrap(c-F.hdg))+2)*r/suz+130); }
function acilAday(tip,suz){
  const P=F.P, L=acilPist(P), T=P.heli?'LMSH':P.floats?'LMSW':'LMS', h=F.alt-F.gs, uy=a=>a!==F.kapali&&T.includes(a.t)&&(P.heli||P.floats&&a.t==='W'||a.rw&&a.rw.len>=L&&(P.vr<40||a.rw.hard))&&!(P.vr>45&&a.t==='S')&&a.el<(suz?F.alt-150:Math.max(F.alt-80,P.ceil*.35));
  for (const r of suz?[60,170]:[120,350,900,2000]) {
    let q=nearAir(tip==='kapali'?F.to:F,r,uy).map(([d,a])=>{ const u=dist(F,a); return {a,d:u,c:(tip==='kapali'?d*.7+u*.4:Math.max(u,h*14)+.3*Math.max(0,h*9-u))*({L:1,M:1.12,W:1.2,H:1.3}[a.t]||1.4)}; });
    if (tip==='kapali') q=q.filter(x=>x.a!==F.to&&dist(x.a,F.to)>4000); if (suz) q=q.filter(x=>{ x.p=acilPay(x.a,suz); if (x.p<0) return false; for (let k=1;k<7;k++) { const z=elevAt(dest(F,course(F,x.a),x.d*k/7),9); if (z!==undefined&&z>F.alt-(F.alt-x.a.el)*k/7*.9-80) return false; } return true; });
    if (q.length) return q.sort((x,y)=>x.c-y.c).slice(0,3).map(x=>x.a);
  } return [];
}
function acilSec(){   // bu uçuşun olayı ve ekran saniyesiyle beklemesi
  const P=F.P, L=['motor']; if (ACIL_HASTA.has(P.id)) L.push('hasta'); if (F.to) L.push('kapali'); if (F.ground) L.push('kus'); const q=L.filter(t=>t!==ACIL.son); const tip=q[Math.random()*q.length|0]; F.acilP={tip,t:tip==='kus'?4+Math.random()*9:35+Math.random()*80,b:0};
}
function acilUygun(tip){
  const P=F.P, agl=F.alt-F.gs-F.b.ground, u=F.to?dist(F,F.to):1e9; if (F.phase==='final'||F.pas||F.hold>0||gzAcik()) return false; if (tip==='kus') return agl>130&&agl<1400&&F.vs>0;
  if (tip==='kapali') return agl>200&&u<clamp(P.cruise*300,14e3,13e4)&&u>Math.max(7000,(F.plan?F.plan.D:0)*2.2); return agl>(P.vr>45?1200:P.heli?200:330)&&u>Math.max(12e3,(F.plan?F.plan.D:0)*3);
}
/* olayı başlat; uygun havaalanı yoksa false */
function acilBaslat(tip){
  const P=F.P, n=ACIL_MOTOR[P.id]||1, A={tip,n,yan:0,k:1,tk:1,suz:0,i:0,ilk:F.to,t:0}, mot=tip==='motor'||tip==='kus'; if (mot) { let s=tip==='motor'?ACIL_SUZ[P.id]||0:0; if (s) { A.ad=acilAday(tip,s); if (!A.ad.length) { if (F.acilP&&(F.acilP.b+=1)<90) return false; s=0; } } A.suz=s; if (!s) { A.yan=n>1?(Math.random()<.5?1:-1):0; A.k=n>2?.82:.68; A.tk=n>2?.7:.42; } }
  if (!A.ad||!A.ad.length) A.ad=acilAday(tip,0); if (!A.ad.length) return false;
  if (tip==='kapali') F.kapali=F.to; F.acil=A; ACIL.son=tip; F.warp=1; F.pas=0; F.go=0; F.org={lat:F.lat,lon:F.lon}; sesOlay(tip==='kus'?'kus':'acil'); acilYonel(0); acilKart(); return true;
}
function acilYonel(i){
  const A=F.acil, a=A.ad[A.i=i%A.ad.length], me=F; F.to=a; F.free=false; F.total=Math.max(1000,dist(F.org,a)); F.sz=null; F.tx=null; F.back=0; F.flare=false; F.rzP=0; if (!F.ground&&F.phase!=='climb'||A.suz) F.phase='nav'; setPlan(); $('pT').textContent=a.code; TEL.q=[]; for (const k of ['alcal','hazir','inis']) TEL.f.delete(k); if (A.tip!=='kapali') TEL.f.add('alcal'); paintHud(); nearT=miniT=0;
  try { onYukle({...F.from,lat:F.lat,lon:F.lon},a); } catch {} apInfo(a).then(J=>{ if (F!==me||F.to!==a) return; runwayLayer(J); if (F.phase!=='final'&&!F.ground) setPlan(); }).catch(()=>{});
}
const ACIL_AD={motor:'Motor arızası',kus:'Kuş çarptı',hasta:'Hasta yolcu',kapali:'Varış havaalanı kapandı',yakit:'Yakıt azalıyor'};
function acilMetin(){ const A=F.acil, y=A.yan>0?'Sol':'Sağ'; return A.tip==='yakit'?`Depoda ${yakSaat(F.yk.k/F.yk.h*3600)} yetecek yakıt kaldı${A.ilk&&A.ilk!==F.to?`, ${acilAd(A.ilk)} için yetmiyor`:''}. En yakın uygun havaalanında yakıt alalım.`:A.suz?'Motor durdu. Uçak süzülüyor: burnunu hafif aşağıda tut, bu yükseklikten piste yetişirsin.':A.tip==='hasta'?'Bir yolcunun acilen doktora yetişmesi gerekiyor. Uçakta sorun yok.':A.tip==='kapali'?`${acilAd(F.kapali)} pisti geçici olarak kapatıldı. Uçakta sorun yok.`:F.P.heli?'Motorlardan biri durdu. Helikopter uçar ama zor tırmanır.':A.n>1?`${y} ${A.n>2?'iç ':''}motor ${A.tip==='kus'?'kuş çarpınca ':''}durdu. Uçak ${A.n>2?'üç motorla':'tek motorla'} uçar, yalnız daha yavaş tırmanır.`:`Motor ${A.tip==='kus'?'kuş çarpınca ':''}güç kaybetti. Uçak uçar ama yavaş tırmanır.`; }
function acilKart(){
  const A=F.acil, a=F.to, me=F, pl=F.plan, git=on=>{ if (F!==me) return; F.paused=false; if (TEL_ANONS.has(F.P.id)&&A.tip!=='kapali'&&A.tip!=='yakit') telSoyle({motor:'acilMotor',kus:'acilKus',hasta:'acilHasta'}[A.tip],{},40); telSoyle(A.tip==='kapali'?'acilKapali':'acilKule',{m:Math.round(dist(F,a)/1000)},60); if (F.auto!==on) setAuto(on); hudT=0; toast(on?`Otopilot ${acilAd(a)} pistine indirecek`:`Kumanda sende. ${acilAd(a)} için küçük haritadaki rotayı izle.`,4500); }; F.paused=true;
  const R=[['Kulenin önerisi',`${acilAd(a)} (${a.code})`],['Uzaklık',km(dist(F,a))]]; if (!F.P.heli&&pl&&!pl.none) R.push(['Pist',opt.unit==='m'?n0(pl.len)+' m':n0(pl.len/.3048)+' ft']); const B=[['Ben indireceğim',()=>git(false)],['Otopilot indirsin',()=>git(true)]]; if (A.ad.length>1) B.push(['Başka havaalanı göster',()=>{ acilYonel(A.i+1); acilKart(); }]);
  card(ACIL_AD[A.tip],acilMetin(),R,B);
}
const acilYazi=()=>{ const A=F.acil; return F.landed?`${A.tip==='yakit'?'Yakıt alınacak':ACIL_AD[A.tip]}, güvendesin`:A.suz&&F.to?(p=>`Motorsuz süzülüş, ${p>0?`${n0(p)} m yükseklik payın var`:'doğruca piste dön'}`)(acilPay(F.to,A.suz)):`${ACIL_AD[A.tip]}, hedef ${acilAd(F.to)}`; };
const acilSon=()=>({motor:F.acil.suz?'Motorsuz süzülerek indin, herkes iyi.':'Arızalı motorla sağ salim indin, herkes iyi.',kus:'Uçağı sağ salim indirdin, herkes iyi.',hasta:'Ambulans uçağın yanında, yolcu hastaneye yetişiyor.',kapali:'Yolcular buradan karayoluyla devam edecek.',yakit:F.yk&&F.yk.bit?'Yakıtsız, süzülerek indin. Yakıt kamyonu geliyor.':'Yakıt bitmeden indin. Yakıt kamyonu geliyor.'})[F.acil.tip];
function acilBitir(){ if (F) { F.acil=null; F.sz=null; F.acilP={tip:'',t:1e9}; } }
/* uçuş fiziğine etkisi: step() içinden */
function acilEtki(o,dt){
  const A=F.acil, P=F.P; if (A.suz) { F.thrShow=0; if (F.ground) { o.v=0; F.tx=null; F.back=1; return; } const vb=P.vr*1.28; if (!F.auto) { const s=clamp((F.v-vb)*.012,-.14,.1), agl=F.alt-F.gs-F.b.ground; o.gam=o.gam-1/A.suz*(1-smooth(12,3,agl))+s*smooth(6,25,agl); } if (F.v<vb*.86&&F.alt-F.gs-F.b.ground>14) o.gam=Math.min(o.gam,-1.4/A.suz-(vb*.86-F.v)*.02); else if (F.v<P.vr*.92) o.gam=Math.min(o.gam,-(P.vr*.92-F.v)/P.vr*.5); const r=F.v/vb; F.v=Math.max(P.vr*.55,F.v-G*(Math.sin(F.gam)+(.5*r*r+.5/(r*r))/A.suz*(1+(F.auto&&F.sz?F.sz.fr:0)))*dt); o.v=F.v; return; }
  if (A.k<1&&!F.ground) { const v0=P.heli?0:P.vr*1.35; if (o.v>v0) o.v=v0+(o.v-v0)*A.k; if (P.heli) o.vs=Math.min(o.vs,P.climb*A.tk); F.thrShow*=A.n>1?1-.5/A.n:.6; if (A.yan&&!F.auto&&!P.heli&&opt.etki!=='0') o.roll-=A.yan*.055*F.thr; }
}
const acilTir=()=>F.acil&&!F.acil.suz?F.acil.tk:1;
/* motorsuz otopilot: pistin gerisindeki noktaya süzülür, yüksekse orada daire çizer, sonra dik süzülüşle iner */
function suzPilot(dt,o){
  const P=F.P, pl=F.plan, S=F.sz||(F.sz={fr:0,e:0}), v=Math.max(F.v,8), LD=F.acil.suz, vt=P.vr*1.28, lim=27*D2R, r=vt*vt/(G*Math.tan(lim)*1.25), L1=Math.max(4.6*r,600), b=F.b.ground; if (!pl) { o.gam=-1/LD; return o; }
  const h=F.alt-b-pl.el, q=dest(pl,pl.hdg+Math.PI,L1), h1=L1*1.35/LD, w=rzGuc();
  if (S.e===0) { F.phase='nav'; const d=dist(F,q), c=course(F,q), tl=Math.abs(wrap(c-F.hdg))*r+Math.abs(wrap(pl.hdg-c))*r, need=h1+(d+tl)*1.1/(LD*clamp(1-w*Math.cos(RZ.y-c)/v,.6,1.1)), ex=h-need; F.left=d+L1;
    if (d<r*1.4) S.y=1; if (S.y&&ex>r*6.6/LD) { o.roll=lim; } else { S.y=0; o.roll=clamp(wrap(rzBas(c)-F.hdg)*1.7,-lim,lim); if (d<r*1.15&&Math.abs(wrap(c-pl.hdg))<1.2||d<r*.5||h<h1*1.02&&d<L1*.8) S.e=1; }
    S.fr=0; o.gam=-(1/LD)*(ex>r*9/LD?1.6:1)+clamp((v-vt)*.012,-.12,.1); if (ex>r*9/LD) S.fr=.6; return o; }
  F.phase='final'; const d=dist(F,pl), bt=wrap(course(pl,F)-pl.hdg-Math.PI), al=d*Math.cos(bt), cr=d*Math.sin(bt); F.left=Math.max(al,0); const trk=pl.hdg+clamp(Math.atan2(cr,Math.max(v*6,120)),-1.1,1.1); o.roll=clamp(wrap(rzBas(trk)-F.hdg)*2,-lim,lim)*smooth(1,12,F.alt-F.gs-b);
  const hz=F.alt-b-(al<pl.esik+60?F.gs:Math.max(pl.el,Math.min(F.gs,pl.el+60))), fl=Math.max(5,v*.17); S.fr=clamp((v-vt)*.35,0,2.4); o.gam=Math.atan2(-h,Math.max(al,60)); o.gam=clamp(o.gam,-2.9/LD,-.75/LD); if (hz<fl) { F.flare=true; F.left=Math.min(F.left,400); S.fr=1; o.gam=Math.asin(clamp(-(.5+hz*.2)/v,-.3,.1)); } return o;
}
function acilTick(dt){ if (F&&F.yol) return;
  if (!F||F.tur||F.zor||F.gor||gosVar()||F.uzay||F.over||F.paused) return; if (opt.acil!=='1'&&!(F.acil&&F.acil.tip==='yakit')) { if (F.acil&&!F.landed) { acilBitir(); toast('Acil durum kapatıldı, uçak yeniden normal',3000); } F.acilP=F.acil?F.acilP:null; return; }
  if (F.acil) { const A=F.acil; A.t+=dt; if (F.landed&&F.ground) { if (!A.bil&&F.v<28) { A.bil=1; telSoyle('acilSon',{yer:F.to},40); } if (A.suz&&F.v<.4) { if (dist(F,F.to)<6000&&rwAt(F)) arrived(); else { F.over=true; card('Güvenle indin','Piste yetişemedin ama uçağı düz bir yere sağ salim indirdin. Herkes iyi.',[['Uçulan yol',km(F.dist)]],[...(F.yk&&F.yk.bit?[['Depoyu doldur, havadan devam et',yukaridan]]:[]),['Ana ekran',goHome],['Etrafa bak',()=>{}]]); } } } return; }
  if (F.landed) return; if (!F.acilP) acilSec(); const p=F.acilP; if (F.ground||F.phase==='roll'||!p.tip) return; if (p.tip==='kus'&&F.alt-F.gs>1500) { ACIL.son='kus'; acilSec(); return; } if ((p.t-=dt)>0||(p.w=(p.w||0)-dt)>0) return; p.w=.7; if (acilUygun(p.tip)) acilBaslat(p.tip);
}
