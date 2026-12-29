/* ---------- yakıt ----------
   Ayar opt.yak: '1' gerçekçi (varsayılan), '0' sınırsız. opt.yakD kalkıştaki yükleme: 'oto' rotaya yetecek kadar, 'dolu', ya da deponun yüzdesi.
   F.yk={d depo kg, h seyirde kg/saat, k kalan kg, son: yakıt molasından sonraki asıl varış, bit: bitti}. Yolculukta, turda, okulda, görevde, zor inişte, gerçek ve hayalet uçuşta yoktur (F.yk boş).
   YAK: depo (kg), seyir tüketimi (kg/saat), süzülme oranı. Değerler yuvarlaktır, gerçek bir uçağın el kitabı değildir. */
const YAK={dargovde:[19000,2400,17],genisgovde:[110000,6500,18],dev:[254000,15500,18],supersonik:[95000,28000,8],isjeti:[9000,1100,15],turboprop:[5000,760,15],kargo:[110000,9500,17],savas:[6000,2200,9],egitim:[144,24,9.5],akrobasi:[110,35,7.5],deniz:[1150,220,11],planor:[40,9,26],helikopter:[560,200,4.5]};
const yakYedek=P=>P.vr>60?2700:1800, yakSay=k=>k>=1000?(k/1000).toFixed(1).replace('.0','').replace('.',',')+' ton':n0(k)+' kg', yakSaat=s=>s<5400?`${n0(s/60)} dk`:`${(s/3600).toFixed(s<36e3?1:0).replace('.',',')} sa`;
/* d metrelik yola gereken kg (tırmanma ve yedek dahil); depodaki k kg ile gidilebilecek yol */
function yakGerek(P,d){ const [,h,LD]=YAK[P.id]; return h/3600*((d*1.06+(P.heli?0:Math.min(d*.03,P.ceil*.93)*LD*.75))/P.cruise+yakYedek(P)); }
function yakMenzil(P,k){ let a=0, b=3e7; for (let i=0;i<30;i++) { const m=(a+b)/2; yakGerek(P,m)<=k?a=m:b=m; } return a; }
function yakYukle(P,d){ const D=YAK[P.id][0], v=opt.yakD; return v==='dolu'?D:v==='oto'||!(+v>=10)?d?Math.min(D,yakGerek(P,d)):D:D*Math.min(100,+v)/100; }
/* menzil yetmiyorsa yoldaki yakıt molası: {a} ilk durak, {yok:1} uygun yer yok, null gerek yok */
const YAKD={k:'',v:null};
function yakDurak(from,to,P){
  if (!from||!to||from===to||opt.yak==='0'||!YAK[P.id]||opt.yakD!=='oto'&&opt.yakD!=='dolu') return null; const key=from.icao+to.icao+P.id; if (YAKD.k===key) return YAKD.v; YAKD.k=key; YAKD.v=null;
  const R=yakMenzil(P,YAK[P.id][0]), D=dist(from,to); if (D<=R) return null; const L=Math.max(acilPist(P)*1.15,P.heli?0:600); let e=null;
  for (const a of AIR) { if (a.t!=='L'&&a.t!=='M'||a===from||a===to||!a.rw||a.rw.len<L||P.vr>40&&!a.rw.hard) continue; const x=dist(from,a); if (x>R*.97||x<R*.25) continue; const y=dist(a,to); if (y>D*.98) continue; const c=Math.ceil(y/(R*.95))*1e7+(x+y-D)*1.5+(a.t==='L'?0:4e5)+(a.iata?0:3e5); if (!e||c<e.c) e={c,a}; }
  return YAKD.v=e?{a:e.a}:{yok:1};
}
const yakUygun=dv=>opt.yak!=='0'&&!(dv&&(dv.ger||dv.canli))&&!OKS.ders&&!HAY.bek&&!YLC.bek;
/* startFlight içinden: to yerine uçulacak ilk yer */
function yakRota(from,to,P,dv,tur){ YAKD.son=null; YAKD.yok=0; if (dv||tur||!yakUygun(dv)) return to; const q=yakDurak(from,to,P); if (!q) return to; if (q.yok) { YAKD.yok=1; return to; } YAKD.son=to; return q.a; }
function yakKur(dv,tur){
  const P=F.P, Y=YAK[P.id], e=dv&&dv.yk; F.yk=null; if (!Y||tur||F.yol||F.hay||F.ger||OKS.ders||opt.yak==='0'||YAKD.yok) return;
  F.yk={d:Y[0],h:Y[1],k:e&&e.k>=0?Math.min(Y[0],Math.max(e.k,Y[0]*.08)):yakYukle(P,F.to&&F.to!==F.from?dist(F,F.to):0),son:e&&e.son?byCode.get(e.son)||null:YAKD.son,bit:0,t:0,no:0};
}
const yakYaz=()=>F.yk?{k:Math.round(F.yk.k*10)/10,son:F.yk.son?F.yk.son.icao:null}:undefined;
/* uçuş başında ekrana yazılacak söz */
function yakSoz(){ const Y=F.yk; if (YAKD.yok&&!F.tur) return 'Yol çok uzun ve arada uygun havaalanı yok. Bu uçuşta yakıt sınırı kapalı'; if (!Y) return ''; if (Y.son) return `${acilAd(Y.son)} için menzil yetmiyor. Önce ${acilAd(F.to)} havaalanında yakıt alınacak`; return F.to&&!F.acil&&yakGerek(F.P,dist(F,F.to))-Y.h/3600*yakYedek(F.P)*.8>Y.k?`Bu yakıt ${acilAd(F.to)} için yetmez. Yolda inip yakıt al`:''; }
/* fizik adımı: seyir tüketimi hıza, tırmanışa ve alçaklığa göre değişir */
function yakStep(dt){
  const Y=F.yk, P=F.P, LD=YAK[P.id][2], q=F.v/P.cruise; let m;
  if (F.ground) m=F.v>10&&!F.landed?2.4:.12;
  else { m=P.heli?.8+.2*q*q+Math.max(-.4,F.vs*.07):.35+.65*q*q+clamp(F.vs/Math.max(F.v,20),-.4,.6)*LD; if (P.vr>105&&P.cruise>200) m*=1+.3*(1-clamp(F.alt/(P.ceil*.7),0,1)); m=clamp(m,F.auto||F.thr>.08?.12:.1,4); }
  Y.k=Math.max(F.ground?Y.d*.004:0,Y.k-Y.h/3600*m*dt); if (!Y.k&&!Y.bit&&!F.ground) yakBitti();
}
const yakAgir=()=>F.yk?1.06-.14*F.yk.k/F.yk.d:1, yakAtla=d=>{ const Y=F.yk; if (Y) Y.k=Math.max(Y.k-Y.h/3600*d/F.P.cruise,Y.d*.02); };
/* depo boşaldı: motorlar durur, uçak süzülür; helikopterde pervane rüzgârla döner */
function yakBitti(){
  const Y=F.yk, P=F.P, LD=YAK[P.id][2]; Y.bit=1; F.warp=1; sesOlay('acil'); const A=F.acil||(F.acil={tip:'yakit',n:1,i:0,ilk:F.to,t:0,ad:F.to?[F.to]:[]}); A.tip='yakit'; A.yan=0; A.k=A.tk=1; A.suz=0; F.pas=0; F.sz=null;
  if (P.heli) { toast('Yakıt bitti! Pervane rüzgârla dönüyor, düz bir yere alçalıyorsun.',6000); return; }
  A.suz=LD; const L=acilAday('yakit',LD); if (L.length) { A.ad=L; F.org={lat:F.lat,lon:F.lon}; acilYonel(0); toast(`Yakıt bitti, motorlar durdu. ${acilAd(L[0])} pistine süzülerek yetişirsin.`,7000); } else toast('Yakıt bitti, motorlar durdu. Düz bir yer ya da deniz bul, burnunu hafif aşağıda tut.',7000); paintHud();
}
/* helikopterin motorsuz inişi: step() içinden, pilotun ya da oyuncunun komutunun üstüne yazar */
function yakOto(o){ const h=F.alt-F.gs-F.b.ground; F.thrShow=0; if (F.ground) { o.vs=0; o.v=0; return; } o.vs=-lerp(1.2,8,smooth(3,70,h)); o.v=Math.min(o.v,lerp(2,30,smooth(4,70,h))); }
/* saniyede bir (uçuş saniyesi): az kaldıysa kule en yakın havaalanını önerir; yerde bekleyince depo dolar */
function yakTick(dt){
  const Y=F.yk; if (!Y) return; if (opt.yak==='0') { F.yk=null; if (F.acil&&F.acil.tip==='yakit') acilBitir(); return; }
  if (F.ground&&F.landed) { if (Y.bit&&F.P.heli&&!F.over) { yakYerde(); return; } if (!F.auto&&!F.acil&&F.v<.5&&Y.k<Y.d*.95) { if ((Y.bk=(Y.bk||0)+dt)>8) { Y.bk=0; const a=(nearAir(F,5,a=>a.t!=='H')[0]||[])[1]; if (a) { Y.k=yakYukle(F.P,0); Y.no=0; toast('Depo dolduruldu, yeniden kalkabilirsin',4000); } } } else Y.bk=0; return; }
  if (F.ground||Y.bit||F.t-Y.t<8&&F.t>=Y.t||F.phase==='final'||F.phase==='climb'||F.pas) return; Y.t=F.t;
  const P=F.P, s=Y.k/Y.h*3600, v=P.cruise, uz=F.to?Math.max(dist(F,F.to),F.auto&&F.left||0)*1.05/v+240:1e9; if (F.acil) { if (F.acil.tip==='yakit'&&s<420&&!Y.az) { Y.az=1; toast(`Çok az yakıt kaldı: ${n0(s/60)} dakika`,5000); } return; } if (s>uz||s>7200&&s>Y.d/Y.h*3600*.5||Y.t<Y.no) return;
  const L=acilAday('yakit',0); if (!L.length) { Y.no=F.t+300; return; } if (s>Math.max(P.vr>60?1500:900,dist(F,L[0])*1.15/v+900)) return;
  F.acil={tip:'yakit',n:1,yan:0,k:1,tk:1,suz:0,i:0,ilk:F.to,t:0,ad:L}; F.warp=1; F.pas=0; F.org={lat:F.lat,lon:F.lon}; sesOlay('acil'); acilYonel(0); acilKart();
}
function yakYerde(){ F.over=true; card('Yakıt bitti, güvenle indin','Bir dahaki sefere sağ alttaki yakıt göstergesine göz at.',[['Uçulan yol',km(F.dist)],['Uçuş süresi',eta(F.t)]],[['Depoyu doldur, havadan devam et',yukaridan],['Ana ekran',goHome],['Etrafa bak',()=>{}]]); }
/* 600 m yukarıdan devam (kaza ve yakıtsız inişten sonra) */
function yukaridan(){ kazaSil(1); if (F.acil) acilBitir(); if (F.yk) { F.yk.k=Math.max(F.yk.k,F.yk.d*.35); F.yk.bit=F.yk.az=0; F.yk.t=F.t; } Object.assign(F,{over:false,paused:false,ground:false,landed:false,belly:false,kir:0,alt:F.gs+600,gam:0,roll:0,pit:0,vs:0,v:Math.max(F.v,F.P.heli?20:F.P.vr*1.4),thr:.5,auto:true,phase:'nav',gp:F.tk?0:1,gc:F.tk?0:1,rot:0,hop:0,tx:null,back:0,flare:false}); setPlan(); paintHud(); paintThr(); }
/* varış kartı: moladan ya da yakıt inişinden sonra asıl varışa devam */
const yakIlk=()=>{ const s=F.yk&&F.yk.son||F.acil&&F.acil.tip==='yakit'&&F.acil.ilk; return s&&s!==F.to&&!F.dt?s:null; };
function yakTus(){ const s=yakIlk(), a=F.to, P=F.P; return s?[[`Yakıtı al, ${acilAd(s)} için devam et`,()=>{ goHome(); sel.from=a; sel.to=s; sel.plane=P; paintHome(); startFlight(a,s,P,sel.mode==='hava'?'pist':sel.mode); }]]:[]; }
const yakSatir=()=>F.yk?[['Kalan yakıt',`${yakSay(F.yk.k)}, %${n0(F.yk.k/F.yk.d*100)}`]]:[];
function yakHud(){ const Y=F.yk, e=$('iYd'); if (e.hidden!==!Y) e.hidden=!Y; if (!Y) return; const s=Y.k/Y.h*3600; $('iY').textContent='%'+n0(Y.k/Y.d*100); $('uY').textContent=Y.bit?'yakıt bitti':yakSaat(s)+' yakıt'; e.classList.toggle('az',!F.ground&&s<(F.P.vr>60?1500:900)); }
/* ---- ana ekran: yakıt satırı ve ekranı ---- */
function yakEv(){
  const b=$('bYakit'), P=sel.plane; if (!ready||P.uzay||GEZ.n||opt.yak==='0'||!YAK[P.id]) { b.hidden=true; return; } b.hidden=false; const a=sel.from, c=sel.to&&sel.to!==a?sel.to:null, q=yakDurak(a,c,P), d=a&&c?dist(a,q&&q.a?q.a:c):0, k=yakYukle(P,d);
  b.firstElementChild.textContent=`Yakıt ${yakSay(k)}`; b.lastElementChild.textContent=q&&q.a?`${acilAd(q.a)} durağında yakıt alınır`:q?'Bu yol için sınır yok':d&&yakMenzil(P,k)<d*.97?'Varışa yetmez':`${km(yakMenzil(P,k))} menzil`; b.classList.toggle('az',!q&&d>0&&yakMenzil(P,k)<d*.97);
}
function yakCiz(){
  const P=sel.plane, D=YAK[P.id][0], a=sel.from, c=sel.to&&sel.to!==a?sel.to:null, q=yakDurak(a,c,P), d=a&&c?dist(a,q&&q.a?q.a:c):0, k=yakYukle(P,d), v=['oto','dolu'].includes(opt.yakD)?opt.yakD:'elle', M=yakMenzil(P,k);
  $('yakP').textContent=`${P.name}. Depo ${yakSay(D)} alır, seyirde saatte ${yakSay(YAK[P.id][1])} yakar.`; document.querySelectorAll('#yakT button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===v)); $('yakE').hidden=v!=='elle'; $('yakB').parentElement.hidden=v==='elle'; if (v==='elle') $('yakR').value=opt.yakD;
  $('yakB').style.width=k/D*100+'%'; $('yakD').innerHTML=[['Yüklenen',`${yakSay(k)}, deponun %${n0(k/D*100)} kadarı`],['Menzil',km(M)],...(d?[['Yol',km(d)]]:[]),['Yedek',`${yakYedek(P)/60} dakika`]].map(r=>`<dt>${r[0]}</dt><dd>${r[1]}</dd>`).join('');
  $('yakN').textContent=q&&q.a?`${acilAd(c)} bu uçağın menzilinden uzak. Önce ${acilAd(q.a)} havaalanına inilir, yakıt alınır, sonra yola devam edilir.`:q?'Yol çok uzun ve arada uygun havaalanı yok. Bu uçuşta yakıt sınırı uygulanmaz.':d&&M<d*.97?`Bu yakıt ${acilAd(c)} için yetmez. Yakıt azalınca kule sana en yakın havaalanını önerir.`:v==='oto'?'Otomatikte uçağa yolun yakıtı ve yedeği konur. Fazla yakıt uçağı ağırlaştırır, daha yavaş tırmanır.':'Dolu depo en uzağa götürür ama uçak daha ağır olur ve daha yavaş tırmanır.';
}
function yakBagla(){
  $('bYakit').onclick=()=>{ yakCiz(); openSheet('yakitS'); }; $('yakT').onclick=e=>{ const v=e.target.dataset.v; if (!v) return; opt.yakD=v==='elle'?'50':v; optYaz(); yakCiz(); yakEv(); }; $('yakR').oninput=e=>{ opt.yakD=e.target.value; yakCiz(); yakEv(); }; $('yakR').onchange=()=>optYaz();
}
