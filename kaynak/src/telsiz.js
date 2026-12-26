/* ---------- telsiz ve anonslar: kule, kaptan, kabin ekibi ----------
   Ayar opt.tel: 'tr', 'en', '0'. Cihazın kendi konuşma sesi okur (dosya ve istek yok); o dilde ses yoksa ya da ses kapalıysa yalnız yazı çıkar. Kabinde telsiz duyulmaz. Konuşmalar oyunundur, gerçek hava trafik izni değildir. */
const TEL={F:null,q:[],son:null,bit:0,t:0,f:new Set(),n:0,trf:0,tur:0,ses:{}};
const TEL_ANONS=new Set(['dargovde','genisgovde','dev','supersonik','isjeti','turboprop']), TEL_KABIN=new Set(['dargovde','genisgovde','dev','supersonik','turboprop']);
const TEL_RAK={tr:['sıfır','bir','iki','üç','dört','beş','altı','yedi','sekiz','dokuz'],en:['zero','one','two','three','four','five','six','seven','eight','nine']}, TEL_YAN={tr:{L:'sol',R:'sağ',C:'orta'},en:{L:'left',R:'right',C:'center'}};
const TEL_HAVA={tr:{bulutlu:'bulutlu',yagmur:'yağmurlu',kar:'karlı',sis:'sisli',firtina:'fırtınalı',acik:'açık'},en:{bulutlu:'cloudy',yagmur:'rainy',kar:'snowy',sis:'foggy',firtina:'stormy',acik:'clear'}};
const TEL_TIP={tr:{dargovde:'yolcu jeti',genisgovde:'geniş gövdeli jet',dev:'çift katlı jet',isjeti:'iş jeti',turboprop:'pervaneli yolcu uçağı',helikopter:'helikopter',egitim:'küçük uçak'},en:{dargovde:'airliner',genisgovde:'wide-body jet',dev:'double-deck jet',isjeti:'business jet',turboprop:'turboprop',helikopter:'helicopter',egitim:'light aircraft'}};
/* {c} çağrı adı, {p} pist, {r} rüzgâr, {s} varış şehri, {k} kalkış şehri, {h} varış havası, {d} dakika */
const TEL_S={ tr:{ taksi:['K','{c}, {p} pistine taksi serbest.'], hosgeldin:['P','Sayın yolcularımız, {s} uçuşumuza hoş geldiniz. Uçuş süremiz yaklaşık {d} dakika.{h}'], yerinize:['E','Kabin ekibi, kalkış için yerlerinize.'], bekle:['K','{c}, {p} pistinin başında bekleyin. Pistte trafik var.'], kalkis:['K','{c}, {p} pistinden kalkış serbest.{r}'], cikis:['K','{c}, kalkışınız tamam. Rotanıza devam edin, iyi uçuşlar.'], kemer:['E','Kemer ikaz ışıkları söndü. İkram servisimiz birazdan başlıyor.'], turb:['P','Türbülanslı bir bölgeden geçiyoruz. Lütfen kemerlerinizi bağlayın.'],
    tur:['R','{m}'], alcal:['P','Alçalmaya başladık. Kısa süre sonra {s} havaalanına ineceğiz.{h}'], hazir:['E','İnişe hazırlanıyoruz. Lütfen koltuklarınızı dikleştirin ve kemerlerinizi bağlayın.'], inis:['K','{c}, {p} pistine iniş serbest.{r}'], pas:['K','{c}, pas geçtiğiniz anlaşıldı. Tırmanın, yeniden sıraya alınıyorsunuz.'], pist:['K','{c}, hoş geldiniz. Pisti boşaltın, park yerine taksi serbest.'], hos:['E','{s} şehrine hoş geldiniz. Uçak tamamen durana kadar kemerleriniz bağlı kalsın.'], trafik:['K','{c}, trafik, saat {a} yönünüzde, {m} kilometre, {y}. Bir {t}.'] },
  en:{ taksi:['K','{c}, taxi to runway {p}.'], hosgeldin:['P','Ladies and gentlemen, welcome aboard our flight to {s}. Our flight time is about {d} minutes.{h}'], yerinize:['E','Cabin crew, please take your seats for departure.'], bekle:['K','{c}, hold short of runway {p}. Traffic on the runway.'], kalkis:['K','{c}, runway {p}, cleared for takeoff.{r}'], cikis:['K','{c}, departure complete. Continue on course, good flight.'], kemer:['E','The seat belt sign is now off. We will begin our service shortly.'], turb:['P','We are passing through some turbulence. Please fasten your seat belts.'],
    tur:['R','{m}'], alcal:['P','We have started our descent into {s} and will be landing shortly.{h}'], hazir:['E','Please return your seats to the upright position and fasten your seat belts for landing.'], inis:['K','{c}, runway {p}, cleared to land.{r}'], pas:['K','{c}, go-around acknowledged. Climb straight ahead, you will be sequenced again.'], pist:['K','{c}, welcome. Vacate the runway and taxi to the gate.'], hos:['E','Welcome to {s}. Please remain seated until the aircraft has come to a complete stop.'], trafik:['K','{c}, traffic, {a} o\'clock, {m} kilometers, {y}. A {t}.'] } };
const TEL_KIM={tr:{K:'Kule',P:'Kaptan',E:'Kabin ekibi',R:'Rehber'},en:{K:'Tower',P:'Captain',E:'Cabin crew',R:'Guide'}};
const telAcik=()=>!!F&&!F.uzay&&opt.tel!=='0', telDil=()=>opt.tel==='en'?'en':'tr';
const telRakam=(s,L)=>String(s).split('').map(c=>TEL_RAK[L][+c]||TEL_YAN[L][c]||c).join(' ');
/* belediye adı yerine herkesin bildiği şehir */
const TEL_SEH={SAW:'İstanbul',ADB:'İzmir',ADA:'Adana',COV:'Adana',ATH:'Atina',LIN:'Milano',MXP:'Milano',BRU:'Brüksel',NRT:'Tokyo',EWR:'New York',FRA:'Frankfurt'};
const telSehir=a=>a?TEL_SEH[a.code]||cityOf(a).split(/[,(\/]/)[0].trim():'';
function telDoldur(s,x,L,oku){
  const no=F.no||(F.no=100+((F.from.i||0)*31+((F.to||{}).i||7)*17)%800), ad=HY.kur&&HY.on&&HY.ad?HY.ad:'CinAir', z=x.z, nok=z?Math.round(z.v/KT):0, yon=z?String(Math.round((((z.y*R2D)%360+360)%360)/10)*10||360).padStart(3,'0'):'';
  const hiz=opt.unit==='kt'?[nok,L==='tr'?'not':'knots']:[Math.round((z?z.v:0)*3.6),L==='tr'?'kilometre':'kilometers per hour'], r=!z?'':nok<3?(L==='tr'?' Rüzgâr sakin.':' Wind calm.'):L==='tr'?` Rüzgâr ${oku?telRakam(yon,L):yon} derece, ${hiz[0]} ${oku||opt.unit==='kt'?hiz[1]:'km/sa'}.`:` Wind ${oku?telRakam(yon,L):yon} degrees, ${hiz[0]} ${oku||opt.unit==='kt'?hiz[1]:'km/h'}.`;
  const h=x.h&&x.h.isi!==undefined?(L==='tr'?` ${telSehir(F.to)} şu an ${TEL_HAVA.tr[x.h.ad]}, ${Math.round(x.h.isi)} derece.`:` The weather there is ${TEL_HAVA.en[x.h.ad]}, ${Math.round(x.h.isi)} degrees.`):'', p=x.p||'';
  const D={c:oku?ad+' '+telRakam(no,L):ad+' '+no,p:oku?telRakam(p,L):p,r,h,s:telSehir(F.to),d:x.d,a:x.a,m:x.m,y:x.y,t:x.t}; if (!p) s=s.replace(/\{p\} pistine taksi/,'piste taksi').replace(/\{p\} pistinden kalkış/,'kalkış').replace(/\{p\} pistine iniş/,'iniş').replace(/ to runway \{p\}/,' to the runway').replace(/ runway \{p\},/,''); return s.replace(/\{(\w)\}/g,(_,k)=>D[k]??'');
}
function telSoyle(k,x={},omur=14){ if (!telAcik()) return; const L=telDil(), [kim,s]=TEL_S[L][k]; if (TEL.q.length>4) TEL.q.shift(); const e={k,kim,L,yazi:telDoldur(s,x,L,false),oku:telDoldur(s,x,L,true),yer:x.yer||F.from,son:performance.now()+omur*1000}; if (kim==='K') { const i=TEL.q.findIndex(q=>q.kim!=='K'); i<0?TEL.q.push(e):TEL.q.splice(i,0,e); } else TEL.q.push(e); }
/* konuşma sesi: aynı dilde birden çok ses varsa kule, kaptan ve kabin ayrı sesle konuşur */
function telSes(L,kim){ if (!TEL.ses[L]) { const v=speechSynthesis.getVoices(); if (!v.length) return undefined; TEL.ses[L]=v.filter(s=>s.lang.toLowerCase().replace('_','-').startsWith(L)).sort((a,b)=>(b.localService?1:0)-(a.localService?1:0)); } const S=TEL.ses[L]; return S.length?S[{K:0,P:1,E:2,R:1}[kim]%S.length]:null; }
function telOku(e){
  if (opt.snd!=='1'||(F.eff||1)>4||!window.speechSynthesis||!window.SpeechSynthesisUtterance) return; try { const v=telSes(e.L,e.kim); if (!v) return; const u=new SpeechSynthesisUtterance(e.oku); u.voice=v; u.lang=v.lang; [u.pitch,u.rate]={K:[.95,1.12],P:[.8,1],E:[1.18,1.02],R:[1.04,1]}[e.kim]; u.volume=1; const son=()=>{ if (TEL.son===e) { TEL.bit=Math.min(TEL.bit,performance.now()+900); TEL.ko=0; } }; u.onend=son; u.onerror=son; TEL.u=u; TEL.ko=1; TEL.bit+=3500; if (e.kim==='K') sesPat(2100,.09,.5,1.2); speechSynthesis.speak(u); } catch {}
}
function telGizle(sus){ const e=$('telsiz'); if (e) e.hidden=true; if (sus&&TEL.ko&&window.speechSynthesis) try { speechSynthesis.cancel(); } catch {} TEL.son=null; TEL.ko=0; }
function telSil(){ TEL.q=[]; TEL.F=null; TEL.f.clear(); telGizle(true); }
function telPas(){ if (!telAcik()) return; TEL.q=[]; TEL.f.delete('inis'); telSoyle('pas'); }
const telIc=()=>view.mode===2||view.mode===8;
function telTick(dt){
  if (!telAcik()) { if (TEL.F||TEL.son) telSil(); return; } const t=performance.now(); if (TEL.F!==F) { telSil(); TEL.F=F; TEL.t0=F.t; TEL.hava=!F.ground; TEL.trf=t+25e3; TEL.tur=0; }
  if (F.paused||F.over&&!F.landed) { if (TEL.son) { telGizle(true); } return; }
  if (TEL.son&&t>TEL.bit) telGizle(true); if (!TEL.son) { while (TEL.q.length) { const e=TEL.q.shift(); if (t>e.son||e.kim==='K'&&telIc()) continue; TEL.son=e; TEL.bit=t+Math.max(3200,1400+e.yazi.length*68); const b=$('telsiz'); b.children[0].textContent=(e.kim==='K'?telSehir(e.yer)+' ':'')+TEL_KIM[e.L][e.kim]; b.children[1].textContent=e.yazi; b.hidden=false; telOku(e); break; } }
  if ((TEL.t-=dt)>0) return; TEL.t=.35; const P=F.P, f=TEL.f, bir=(k,x,o)=>{ if (!f.has(k)) { f.add(k); telSoyle(k,x,o); } }, agl=F.alt-F.gs-F.b.ground, an=TEL_ANONS.has(P.id), kb=TEL_KABIN.has(P.id), ger=opt.hava==='gercek', zan=F.t-TEL.t0, hiz=(F.eff||1)>4;
  const hv=HV.ver&&HV.soy===F&&F.to&&dist(HV.ver,F.to)<8e4?HV.ver.h:RZ.var&&RZ.var.a===F.to?RZ.var.h:null, hx=ger&&hv?hv:undefined;
  if (F.ground&&!F.landed) {
    if (F.phase==='taksi'&&F.next==='roll'&&zan>1.5) bir('taksi',{p:F.rwy&&F.rwy.id});
    if (an&&F.to&&F.phase==='taksi'&&zan>7) bir('hosgeldin',{d:Math.max(5,Math.round(F.total/(P.cruise*.85)/60/5)*5),h:hx},40);
    if (!P.heli&&F.phase!=='taksi'&&(F.phase==='roll'||rwAt(F))) { const w=rwAt(F), g=w&&Math.cos(F.hdg-w.r.hdg)>0?0:1; bir('kalkis',{p:F.phase==='roll'&&F.rwy?F.rwy.id:w&&w.r.id?w.r.id[g]:'',z:rzAlan(F.from)},8); if (kb&&F.v<20) bir('yerinize',{},8); }
  }
  if (!F.ground&&!F.landed) {
    if (f.has('kalkis')&&agl>350) bir('cikis'); if (kb&&f.has('kalkis')&&F.alt-F.gs>3000&&F.phase==='nav'&&RZ.tb<.2&&F.left>F.plan?.D*6) bir('kemer',{},30);
    if (an&&agl>300&&RZ.tb>.28&&t>TEL.tur&&F.phase!=='final') { TEL.tur=t+24e4; telSoyle('turb'); }
    const p=F.plan, al=p&&F.to&&!P.heli?(F.auto?F.left:dist(F,F.to)):1e9; if (p&&al<p.D*(P.vr>45?4:3)&&!F.pas) { if (an) bir('alcal',{h:hx},25); if (kb&&al<p.D*2.6) bir('hazir',{},25); }
    const i=F.auto?F.phase==='final'&&F.left<p?.D*.95&&p:(v=>v&&v.al<9500&&v.d)(ilsVeri()); if (i&&!F.pas) bir('inis',{p:i.id,z:rzAlan(F.to),yer:F.to},20);
    if (!F.tur&&t>TEL.trf&&agl>500&&!hiz&&F.phase!=='final'&&!TEL.q.length&&opt.trf!=='0'&&!telIc()) { let e=null; for (const q of TRF.u.values()) if (q.d<11e3&&Math.abs(q.h+q.ya-F.alt)<1100&&(!e||q.d<e.d)) e=q; if (e) { TEL.trf=t+15e4; const L=telDil(), dh=Math.round((e.h+e.ya-F.alt)/100)*100; telSoyle('trafik',{a:Math.round(((wrap(course(F,e)-F.hdg)*R2D+360)%360)/30)%12||12,m:Math.max(1,Math.round(e.d/1000)),t:TEL_TIP[L][e.tip]||TEL_TIP[L].dargovde,y:Math.abs(dh)<100?(L==='tr'?'aynı yükseklikte':'same altitude'):L==='tr'?`${Math.abs(dh)} metre ${dh>0?'yukarıda':'aşağıda'}`:`${Math.abs(dh)} meters ${dh>0?'above':'below'}`,yer:i?F.to:F.to&&dist(F,F.to)<dist(F,F.from)?F.to:F.from},6); } }
  }
  if (F.landed&&F.ground&&F.v<28&&F.to&&!F.belly&&dist(F,F.to)<9000) { bir('pist',{yer:F.to}); if (kb) bir('hos',{},25); }
}
