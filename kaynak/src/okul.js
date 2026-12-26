/* ---------- uçuş okulu: eğitim uçağının gerçekçi uçuşu, çalışan kokpit düğmeleri, göstergeler ----------
   F.ok doluyken step() yalnız okStep()'i çağırır: taşıma ve sürükleme, stall, trim, flap, rüzgâr, piston motor, elektrik ve yakıt sistemi. Dersler okders.js'dedir.
   Birimler içeride m, m/s ve radyandır; ekranda gerçek havacılıktaki gibi knot ve feet. Genel bir eğitim uçağıdır, gerçek pilot eğitiminin yerine geçmez. */
const KN=.514444, FT=.3048, OKM={m:1050,S:16.2,g:9.81,P:119e3,k:.06,kan:4.6,inc:.026};
const OK_FLAP=[0,10,20,30], OK_CL0=[.3,.5,.7,.86], OK_CLM=[1.55,1.72,1.92,2.06], OK_CD=[.031,.038,.056,.085];
const okAra=(T,f)=>{ const i=Math.min(2,Math.floor(f)); return lerp(T[i],T[i+1],clamp(f-i,0,1)); };
/* kokpitteki her kumanda: ad, ne işe yarar, b bölgesi (yaklaşan kamera), t türü: s şalter, p seçenek listesi, k sürgü, i yalnız bilgi */
const OKN={
 bat:{ad:'Akü şalteri (BAT)',b:'elek',t:'s',a:'Aküyü elektrik sistemine bağlar. Motor çalışmadan telsiz, ışık ve yakıt göstergesi buradan beslenir.'},
 alt:{ad:'Alternatör şalteri (ALT)',b:'elek',t:'s',a:'Motor dönerken elektriği alternatör üretir ve aküyü doldurur.'},
 avn:{ad:'Aviyonik şalteri (AVN)',b:'elek',t:'s',a:'Telsizleri ve seyrüsefer aletlerini birlikte açar. Motor çalışırken kapalı tutulur ki marş anındaki voltaj oynaması cihazlara zarar vermesin.'},
 bcn:{ad:'Dönerli ışık (BCN)',b:'elek',t:'s',a:'Kırmızı çakar. Motor çalışmadan önce açılır: "Dikkat, motor çalışıyor ya da çalışacak" demektir.'},
 land:{ad:'İniş ışığı (LAND)',b:'elek',t:'s',a:'Kalkış ve inişte öne ışık verir. Gündüz de açılır, seni başkaları görsün diye.'},
 taxi:{ad:'Taksi ışığı (TAXI)',b:'elek',t:'s',a:'Yerde ilerlerken önünü aydınlatır.'},
 nav:{ad:'Seyir ışıkları (NAV)',b:'elek',t:'s',a:'Sol kanatta kırmızı, sağda yeşil, kuyrukta beyaz. Gece zorunludur; karşıdaki uçağın hangi yöne gittiğini bunlardan anlarsın.'},
 strb:{ad:'Çakar ışıklar (STRB)',b:'elek',t:'s',a:'Kanat uçlarındaki güçlü beyaz çakarlar. Piste girerken açılır.'},
 pit:{ad:'Pitot ısıtıcı (PITOT)',b:'elek',t:'s',a:'Hız göstergesinin hava aldığı boruyu ısıtır. Buz tutarsa hız göstergesi yanlış gösterir.'},
 anahtar:{ad:'Kontak anahtarı (MAGNETOS)',b:'elek',t:'p',s:['KAPALI','SAĞ','SOL','İKİSİ','MARŞ'],a:'Motorun ateşlemesini iki ayrı manyeto sağlar. Uçuşta ikisi de açıktır; biri bozulursa diğeri yeter. Son konum marştır.'},
 primer:{ad:'Yakıt zenginleştirici (PRIMER)',b:'elek',t:'p',s:['BAS'],a:'Soğuk motora çalıştırmadan önce elle biraz yakıt püskürtür.'},
 park:{ad:'Park freni',b:'motor',t:'s',a:'Ana tekerlerin frenini kilitler.'},
 karb:{ad:'Karbüratör ısıtma (CARB HEAT)',b:'motor',t:'s',a:'Karbüratöre sıcak hava verir, içindeki buzu eritir. Açınca devir biraz düşer. Güç azaltırken açılır.'},
 gaz:{ad:'Gaz kolu (THROTTLE)',b:'motor',t:'k',a:'Motorun gücü. İtince artar, çekince azalır.'},
 karisim:{ad:'Karışım kolu (MIXTURE)',b:'motor',t:'k',a:'Havaya karışan yakıtın miktarı. İçeride zengin, dışarı çektikçe fakir. Yükseldikçe hava seyrelir, karışım fakirleştirilir. Tam çekince motor durur; motor böyle kapatılır.'},
 flap:{ad:'Flap kolu',b:'motor',t:'p',s:['0°','10°','20°','30°'],a:'Kanadın arkasını aşağı indirir: daha yavaş uçar, daha dik alçalırsın. Hız göstergesinin beyaz yayında kullanılır.'},
 trim:{ad:'Trim tekeri',b:'konsol',t:'k',a:'Kol kuvvetini alır. Doğru ayarlanınca uçak kolu bıraksan da aynı hızda kalır.'},
 yaksec:{ad:'Yakıt seçici',b:'konsol',t:'p',s:['SOL','İKİSİ','SAĞ','KAPALI'],a:'Motorun hangi depodan besleneceğini seçer. Kalkış ve inişte İKİSİ konumundadır.'},
 lovye:{ad:'Kumanda lövyesi',b:'saat',t:'i',a:'Sağa sola çevirince uçak yatar, çekince burun kalkar, itince iner. Ekranda bunu soldaki yuvarlak kolla yaparsın.'},
 pedal:{ad:'Ayak pedalları',b:'pedal',t:'i',a:'Dikey kuyruktaki dümeni oynatır, burnu sağa sola çevirir. Yerde burun tekerini de döndürür. Üst kısmına basınca fren yapar.'},
 oASI:{ad:'Hız göstergesi',b:'saat',t:'i',a:'Havaya göre hız, knot. Beyaz yay: flap açılabilir. Yeşil: normal. Sarı: yalnız sakin havada. Kırmızı çizgi: asla geçilmez.'},
 oAI:{ad:'Suni ufuk',b:'saat',t:'i',a:'Burnun ve kanatların ufka göre durumu. Bulut içinde en önemli göstergedir.'},
 oALT:{ad:'Altimetre',b:'saat',t:'i',a:'Deniz seviyesinden yükseklik, feet. Uzun ibre yüzler, kısa ibre binlerdir.'},
 oTC:{ad:'Dönüş göstergesi ve bilye',b:'saat',t:'i',a:'Dönüş hızını gösterir: çizgiye gelince iki dakikada tam tur. Bilye ortadaysa uçak yan kaymıyor. "Bilyeye bas" derler: bilye hangi yandaysa o pedala basılır.'},
 oHI:{ad:'Yön cayrosu',b:'saat',t:'i',a:'Uçağın baktığı yön. Zamanla kayar, 15 dakikada bir pusulaya göre düzeltilir.'},
 oVSI:{ad:'Dikey hız göstergesi',b:'saat',t:'i',a:'Dakikada kaç feet tırmandığın ya da alçaldığın.'},
 qnh:{ad:'Altimetre basınç ayarı',b:'saat',t:'p',s:['− 1','+ 1'],a:'O günkü hava basıncı (QNH) buraya girilir. Yanlışsa yükseklik de yanlış okunur: 1 hektopaskal yaklaşık 27 feet.'},
 hiay:{ad:'Yön cayrosu ayarı',b:'saat',t:'p',s:['PUSULAYA EŞİTLE'],a:'Yön cayrosunu manyetik pusulaya eşitler.'},
 pusula:{ad:'Manyetik pusula',b:'saat',t:'i',a:'Elektrik istemez. Dönüşte ve hızlanmada sapar, yalnız düz uçuşta okunur.'},
 oSAAT:{ad:'Saat',b:'motorg',t:'i',a:'Dönüş ve seyrüsefer süresi bununla tutulur.'},
 oYAKIT:{ad:'Yakıt göstergesi',b:'motorg',t:'i',a:'Sol ve sağ depo. Tek başına güvenilmez, uçuştan önce depoya gözle de bakılır.'},
 oYAG:{ad:'Yağ sıcaklığı ve basıncı',b:'motorg',t:'i',a:'Motor çalışınca basınç 30 saniye içinde yeşile gelmeli. Gelmezse motor hemen durdurulur.'},
 oEGT:{ad:'Egzoz sıcaklığı',b:'motorg',t:'i',a:'Karışımı ayarlarken bakılır: ibre en tepeye çıkınca biraz zenginleştirilir.'},
 oVAK:{ad:'Vakum göstergesi',b:'motorg',t:'i',a:'Suni ufku ve yön cayrosunu döndüren hava emişi. Yeşilde olmalı.'},
 oVOLT:{ad:'Ampermetre',b:'motorg',t:'i',a:'Akü doluyor mu, boşalıyor mu gösterir. Eksideyse alternatör çalışmıyordur.'},
 oRPM:{ad:'Devir göstergesi',b:'saat2',t:'i',a:'Motorun dakikadaki devri. Güç bununla ayarlanır.'},
 oVOR:{ad:'VOR göstergesi',b:'saat2',t:'i',a:'Yerdeki bir istasyona göre hangi yolda olduğunu gösterir. İbre ortadaysa seçtiğin yolun üstündesin.'},
 obs:{ad:'VOR yön seçici (OBS)',b:'saat2',t:'p',s:['− 10','− 1','+ 1','+ 10'],a:'İzlemek istediğin yolu seçer.'},
 com:{ad:'Telsiz (COM)',b:'telsiz',t:'p',s:['ATIS','YER','KULE','121,5'],a:'Konuşma telsizi. ATIS hava bilgisini okur, yer taksiyi, kule pisti yönetir. 121,5 dünyanın her yerinde acil durum frekansıdır.'},
 nvr:{ad:'Seyrüsefer alıcısı (NAV)',b:'telsiz',t:'p',s:['OKUL 113,4','KAPALI'],a:'VOR istasyonunu dinler. 113,4 bu okulun oyundaki istasyonudur, gerçekte yoktur.'},
 harita:{ad:'Harita ve trafik ekranı',b:'telsiz',t:'i',a:'Çevrendeki yağış ve uçaklar.'},
 xpd:{ad:'Transponder',b:'telsiz',t:'p',s:['KAPALI','BEKLE','YÜKSEKLİK','7000','7700'],a:'Radara kimliğini ve yüksekliğini yollar. 7000 görerek uçuş, 7700 acil durum, 7600 telsiz arızası kodudur.'},
 interkom:{ad:'İnterkom',b:'telsiz',t:'i',a:'Kulaklıklar arası konuşma.'},
 ikaz:{ad:'Uyarı ışıkları',b:'saat',t:'i',a:'Düşük voltaj, yağ basıncı, az yakıt ve vakum uyarıları.'},
 sigorta:{ad:'Sigortalar',b:'sag',t:'i',a:'Fazla akım çeken devreyi keser. Atan sigorta uçuşta en çok bir kez geri basılır.'},
 plaka:{ad:'Hız plakası',b:'sag',t:'i',a:'Bu uçağın ezberlenecek hızları.'},
 kapi:{ad:'Kapı kolu',b:'kapi',t:'s',a:'Kapı kapanıp kilitlenmeden motor çalıştırılmaz.'},
 kemer:{ad:'Emniyet kemeri',b:'kemer',t:'s',a:'Omuz kemeriyle birlikte takılır.'}};
/* kameranın yaklaştığı yerler: orta nokta (sağ, yukarı, ileri), en, boy, bakış açısı */
const OKB={elek:{ad:'Elektrik',c:[-.315,-.455,.57],w:.36,h:.17},saat:{ad:'Uçuş saatleri',c:[.002,-.265,.585],w:.31,h:.24},motorg:{ad:'Motor saatleri',c:[-.343,-.265,.585],w:.27,h:.21},saat2:{ad:'Devir ve VOR',c:[.4,-.235,.588],w:.2,h:.13},telsiz:{ad:'Telsizler',c:[.22,-.305,.58],w:.19,h:.28},motor:{ad:'Gaz ve flap',c:[.245,-.465,.57],w:.36,h:.17},konsol:{ad:'Trim ve yakıt',c:[.21,-.55,.32],w:.24,h:.34,p:-1.05},pedal:{ad:'Pedallar',c:[0,-.78,.48],w:.4,h:.25,p:-.75},sag:{ad:'Sağ panel',c:[.63,-.32,.58],w:.46,h:.34},kapi:{ad:'Kapı',c:[-.57,-.33,.12],w:.3,h:.25,y:-1.35,p:-.25},kemer:{ad:'Kemer',c:[0,-.6,.05],w:.45,h:.35,p:-1.2}};

/* ---------- durum ---------- */
function okYeni(acik){
  const e=acik?1:0; return {bat:e,alt:e,avn:e,bcn:e,land:e,taxi:0,nav:e,strb:e,pit:0,anahtar:acik?3:0,park:acik?0:1,karb:0,karisim:e,flap:0,fl:0,trim:.04,yaksec:1,kapi:e,kemer:e,primer:0,qnh:0,hi:0,obs:0,com:acik?2:0,nvr:0,xpd:acik?2:0,
    cal:!!acik,rpm:acik?1000:0,pf:.04,yagP:acik?1:0,yagT:acik?.55:.12,yl:70,yr:70,volt:acik?28:24.2,amp:0,vak:acik?1:0,buz:0,buzHiz:0,mars:0,al:.03,bt:0,ped:0,fren:0,ias:0,w:{v:0,y:0},tb:0,ariza:{},x:0,y:0,sek:0,td:null,aiP:0,aiR:0,oped:1,on:null,sn:0};
}
const okEl=()=>{ const S=F.ok; return S.bat&&S.volt>19||S.alt&&S.cal&&!S.ariza.alt; }, okAvn=()=>okEl()&&!!F.ok.avn;
const okRo=()=>1.225*Math.exp(-Math.max(0,F.alt)/9200), okGir=()=>({x:clamp(input.x+input.kx+input.tx,-1,1),y:clamp(input.y+input.ky+input.ty,-1,1)});

/* ---------- motor ve sistemler ---------- */
function okMotor(dt){
  const S=F.ok, A=S.ariza, thr=F.thr, va=F.v, yak=S.yaksec===3||A.yakit||(S.yaksec===0?S.yl:S.yaksec===2?S.yr:S.yl+S.yr)<=0;
  S.kes=yak?(S.kes||0)+dt:0;                                  // yakıt kesilince boruda kalanla birkaç saniye daha döner
  const besle=S.kes<5&&S.karisim>.12&&!A.motor&&S.buz<1, ates=S.anahtar>=1;
  if (S.mars>0) { S.mars-=dt; if (S.bat&&S.volt>19) { S.rpm+=(230-S.rpm)*Math.min(1,dt*5); if (S.mars<=0&&besle&&S.karisim>.6&&thr<.5) S.cal=true; } if (S.mars<=0) S.anahtar=3; }
  if (S.cal&&!(besle&&ates)) { S.cal=false; }
  if (!S.cal&&S.mars<=0&&besle&&ates&&!F.ground&&va>30) S.cal=true;   // havada pervaneyi rüzgâr çevirir: yakıt ve ateşleme gelince kendiliğinden çalışır
  const ro=okRo()/1.225, en=.45+.55*ro, fak=1-Math.min(.35,Math.abs(S.karisim-en-.12)*.7*(S.karisim<en?1.6:.35)), mag=S.anahtar===3||S.anahtar===4?1:.93;
  S.pf=S.cal?(.036+.964*Math.pow(thr,1.15))*fak*mag*(S.karb?.93:1)*(1-S.buz*.75)*Math.pow(ro,1.05):0;
  const don=S.cal?2700*Math.cbrt(Math.max(.025,S.pf))*(.86+.14*clamp(va/57,0,1.3)):!F.ground&&va>25?va*17:0; if (S.mars<=0) S.rpm+=(don-S.rpm)*(1-Math.exp(-dt*(S.cal?3:1.6)));
  if (S.buzHiz&&S.cal) S.buz=clamp(S.buz+(S.karb?-.09:S.buzHiz)*dt,0,.92); else if (S.karb) S.buz=Math.max(0,S.buz-.09*dt);
  S.yagP+=((A.yag?0:S.rpm>400?1:0)-S.yagP)*(1-Math.exp(-dt*.7)); S.yagT+=((S.cal?.5+.25*S.pf:.1)-S.yagT)*(1-Math.exp(-dt/90)); S.vak+=((S.rpm>900?1:S.rpm/900)*(A.vak?0:1)-S.vak)*(1-Math.exp(-dt*.8));
  const lt=S.cal?(.9+9.5*S.pf*(.6+.4*S.karisim))*dt/3600*4:0; if (S.yaksec===1) { S.yl-=lt/2; S.yr-=lt/2; } else if (S.yaksec===0) S.yl-=lt; else if (S.yaksec===2) S.yr-=lt; S.yl=Math.max(0,S.yl); S.yr=Math.max(0,S.yr);
  const yuk=(S.avn?8:0)+(S.land?7:0)+(S.taxi?5:0)+(S.nav?3:0)+(S.strb?3:0)+(S.bcn?2:0)+(S.pit?8:0)+3, uret=S.alt&&S.cal&&S.rpm>850&&!A.alt; S.amp=!S.bat?0:uret?clamp((25.6-Math.min(25.6,S.sarj??25.2))*20,2,20):-yuk; S.sarj=clamp((S.sarj??25.2)+S.amp*dt*.0004,17,25.6);
  S.volt=S.bat||uret?uret?28:S.sarj-yuk*.02-(S.mars>0?3:0):0;
  F.thrShow=S.cal?clamp(S.pf*1.02,.03,1):0;
}
/* ---------- uçuş ---------- */
function okStep(dt){
  const S=F.ok, P=OKM, g=P.g; okMotor(dt); S.sn+=dt; if (S.oto) okOto(dt); else { const q=okGir(); S.x=q.x; S.y=q.y; F.thr=clamp(F.thr+input.kt*dt*.5,0,1); S.fren=S.frenTus?1:0; }
  if (S.fl!==S.flap&&(okEl()||S.fl===S.flap)) S.fl+=clamp(S.flap-S.fl,-dt*.33,dt*.33);
  const ro=okRo(), w=S.w, ks=w.v*Math.cos(w.y-F.hdg), yn=w.v*Math.sin(w.y-F.hdg), thr=(v,pf)=>Math.min(2650,pf*P.P*.8*(1-Math.exp(-Math.max(v,4)/30))/Math.max(v,4));
  const cl0=okAra(OK_CL0,S.fl), clm=okAra(OK_CLM,S.fl), agl=F.alt-F.gs-F.b.ground, yer=clamp(agl/9,0,1), ki=P.k*lerp(.55,1,yer);
  const CL=a=>{ const l=cl0+P.kan*a, as=(clm-cl0)/P.kan; return a>as?Math.max(.75,clm-(a-as)*3.2):Math.max(-1,l); }, CD=(c,a)=>okAra(OK_CD,S.fl)+ki*c*c+(S.cal?0:.008)+Math.max(0,a-(clm-cl0)/P.kan)*1.1;
  S.as=(clm-cl0)/P.kan;
  /* pedal: "otomatik" iken bilyeyi kendisi ortalar */
  const va=F.ground?Math.max(0,F.v+ks):F.v, qd=.5*ro*va*va*P.S, tork=S.pf*clamp(34/Math.max(va,18),0,1.3)*5+S.x*2.2*(F.ground?0:1); const pt=S.oped&&!S.pedTus?clamp(tork/10,-1,1):S.pedTus||0; S.ped+=(pt-S.ped)*(1-Math.exp(-dt*6)); S.bt+=(tork-S.ped*10-S.bt)*(1-Math.exp(-dt*3));
  if (F.ground) {
    const oto=clamp((va/25)**2,0,1.3), hed=clamp((S.y*13*D2R+S.trim*.6)*oto,-1.5*D2R,13*D2R); F.pit+=(hed-F.pit)*(1-Math.exp(-dt*3)); const a=Math.max(0,F.pit)+.01, c=CL(a), L=qd*c, N=Math.max(0,P.m*g-L), D=qd*CD(c,a);
    const T=thr(va,S.pf), sur=N*(.022+.36*Math.max(S.fren,S.park?1.6:0)), it=T-D; if (F.v<.05&&it<Math.max(sur,N*.03)) F.v=0; else F.v=Math.max(0,F.v+(it-sur)/P.m*dt);
    const y=S.x+(S.pedTus||0)*.8; F.hdg=wrap(F.hdg+clamp(y,-1,1)*dt*Math.min(.5,F.v/7)*clamp(1.25-F.v/42,.1,1)+(F.v>8?yn*.0016*dt*clamp(F.v/20,0,1.4):0)-(S.oped?0:S.bt*.0007*dt*F.v));
    const p0={lat:F.lat,lon:F.lon}; move(F.v*dt); zeminSinir(p0,dt); const h=F.gNow; if (h!==undefined) F.gs+=(h-F.gs)*(F.v<1?1-Math.exp(-dt*6):1-Math.exp(-dt*Math.max(2,F.v/18)));
    F.alt=F.gs+F.b.ground; F.roll*=Math.exp(-dt*5); F.vs=0; F.gam=0; S.al=a; S.ias=va*Math.sqrt(ro/1.225); S.stal=0;
    if (L>P.m*g*(S.sn-(S.yt??-9)<4&&F.thr<.5?1.4:1.02)&&F.pit>1.5*D2R) { F.ground=false; F.v=va; F.gam=.002; F.alt+=.05; S.al=F.pit; S.kalk={t:S.sn,ias:S.ias/KN,...okPist()}; S.sek=0; F.phase='nav'; }
    okYer(dt); return;
  }
  /* havada: kol hücum açısını, trim kolsuz açıyı belirler; hız ve yol kuvvetlerden çıkar */
  S.gl=(S.gl??F.gam)+(F.gam-(S.gl??F.gam))*(1-Math.exp(-dt/10)); const kol=S.y>0?S.y*15*D2R:S.y*8*D2R, ist=clamp(S.trim+kol-clamp((F.gam-S.gl)*.3,-.05,.05)-clamp((F.gam-12*D2R)*.6,0,.25)+(S.tb?S.tb*.02*(Math.sin(S.sn*1.9)+.7*Math.sin(S.sn*3.7+1)):0),-7*D2R,20.5*D2R); S.al+=(ist-S.al)*(1-Math.exp(-dt/.32));
  const a=S.al, c=CL(a), L=qd*c, D=qd*(CD(c,a)+Math.abs(S.bt)*.0012), T=thr(F.v,S.pf), W=P.m*g, stal=a>S.as+.008; S.stal=stal?1:a>S.as-.055&&F.v<45?.5:0; S.n=L/W;
  F.gam=clamp(F.gam+((L*Math.cos(F.roll)+T*Math.sin(a)-W*Math.cos(F.gam))/(P.m*Math.max(F.v,9)))*dt,-1.2,1.2); F.v=Math.max(6,F.v+((T*Math.cos(a)-D)/P.m-g*Math.sin(F.gam))*dt);
  const gm=L*Math.sin(F.roll)/(P.m*Math.max(F.v,12)*Math.max(.3,Math.cos(F.gam))); F.hdg=wrap(F.hdg+(gm-S.bt*.0009)*dt);
  let rr=S.x*52*D2R*clamp(F.v/42,.35,1.15)*(stal?.35:1); if (Math.abs(S.x)<.04&&Math.abs(F.roll)<9*D2R) rr-=F.roll*.5; else if (Math.abs(F.roll)>38*D2R) rr+=Math.sign(F.roll)*(Math.abs(F.roll)-38*D2R)*.18; rr-=S.bt*.004; if (S.tb) rr+=S.tb*.16*(Math.sin(S.sn*1.3)+.6*Math.sin(S.sn*2.9+1.7));
  if (stal) { S.dus=S.dus||(Math.abs(S.bt)>1.5?Math.sign(S.bt):Math.random()<.5?-1:1); rr+=S.dus*(.1+.10*Math.min(6,Math.abs(S.bt)))*clamp((Math.abs(S.bt)>4?1.6:1)-Math.abs(F.roll),0,.4)*2.5; } else S.dus=0; S.rh=(S.rh||0)+(rr-(S.rh||0))*(1-Math.exp(-dt*5)); F.roll=clamp(F.roll+S.rh*dt,-1.45,1.45);
  F.vs=F.v*Math.sin(F.gam); F.pit=F.gam+a-P.inc; move(F.v*Math.cos(F.gam)*dt); if (w.v) { const k=w.v*(F.alt-F.gs>25?1:.72); F.lat-=Math.cos(w.y)*k*dt/RE; F.lon=wrap(F.lon-Math.sin(w.y)*k*dt/(RE*Math.cos(F.lat))); } F.alt+=F.vs*dt; F.maxAlt=Math.max(F.maxAlt,F.alt); S.ias=F.v*Math.sqrt(ro/1.225); if (F.gNow!==undefined) F.gs=F.gNow;
  if (S.ias>163*KN&&!F.over) { okKaza('Uçak azami hızını aştı.'); return; }
  const taban=F.gs+F.b.ground; if (F.alt<=taban) {
    const dv=-F.vs, bo=okPist(); F.alt=taban; if (dv>4.8||Math.abs(F.roll)>16*D2R||F.pit<-7*D2R) { okKaza(dv>4.8?'Yere çok sert değdin.':F.pit<-7*D2R?'Burun tekeri önce değdi.':'Kanat yere değdi.'); return; }
    S.td={dv,ias:S.ias/KN,pit:F.pit*R2D,sek:S.sek,yan:Math.abs(yn*.72)&&!bo?0:bo?Math.abs(wrap(F.hdg-bo.h))*R2D:0,...bo}; sesOlay('temas',dv); efDegme(dv); KOK.js=Math.min(.03,.004+dv*.005);
    if (dv>1.7&&S.sek<4) { S.sek++; F.gam=Math.asin(clamp(dv*.32/F.v,0,.2)); F.alt+=.03; return; }   // sekme
    F.ground=true; S.yt=S.sn; F.v=Math.max(0,F.v*Math.cos(F.gam)-ks); F.gam=0; F.roll=0; S.ind=(S.ind||0)+1; F.phase='yer';
  }
  okYer(dt);
}
/* göstergelerin yavaş değişen iç durumu */
function okYer(dt){ const S=F.ok, k=1-Math.exp(-dt*1.5); S.hi+=.00006*dt; const v=S.vak>.55; S.aiP+=((v?0:.32)-S.aiP)*(v?k:k*.02); S.aiR+=((v?0:.6)-S.aiR)*(v?k:k*.02); }
/* pist ekseninde konum: al eşikten ileri, cr eksenin sağı (m); R okulun seçtiği pist ucu */
function okPist(){ const r=F.rwy; if (!r) return null; const d=dist(r,F), a=wrap(course(r,F)-r.hdg); return {al:d*Math.cos(a),cr:d*Math.sin(a),h:r.hdg,uz:r.len}; }
const okYeri=(al,cr)=>{ const r=F.rwy, q=dest(r,r.hdg,al); return cr?dest(q,r.hdg+Math.PI/2,cr):q; };
/* geri sarma: saniyede bir kayıt, en çok 90 sn */
const OK_ALAN=['lat','lon','hdg','roll','gam','pit','v','alt','gs','ground','thr','vs','phase'];
function okKay(dt){ const S=F.ok; if ((S.kt=(S.kt||0)-dt)>0) return; S.kt=1; const d={}; for (const k of OK_ALAN) d[k]=F[k]; const {iz,...s}=S; delete s.oto; S.iz=S.iz||[]; S.iz.push([d,structuredClone(s)]); if (S.iz.length>90) S.iz.shift(); }
function okSar(sn){ const S=F.ok, z=S.iz; if (!z||!z.length) return; const k=Math.max(0,z.length-1-sn), [d,s]=z[k]; const A=S.ariza; Object.assign(F,d,{over:false,paused:false,crash:0,gNow:undefined}); Object.assign(S,structuredClone(s),{ariza:A,oto:null}); S.iz=z.slice(0,k+1); F.hdg=wrap(F.hdg); view.hdg=F.hdg; paintThr(); }
function okKaza(m){ if (F.over) return; F.over=true; F.ok.oto=null; sesOlay('carp'); card('Baştan alalım',m+' Okulda sorun değil, biraz geriye saralım.',[],[['20 saniye geri sar',()=>{ okSar(20); okDersSar(); }],['Dersi baştan başlat',()=>okTekrar()],['Ana ekran',goHome]]); }

/* ---------- öğretmenin uçuşu: hedefleri tutan kumanda. H: hdg, bank, alt, vs, ias (gazla), hiz (burunla), thr, pit, flare ---------- */
function okTut(H,dt){
  const S=F.ok, P=OKM, V=Math.max(F.v,15), kv=KN/Math.sqrt(okRo()/1.225); let bt=H.bank!==undefined?H.bank*D2R:H.hdg!==undefined?clamp(wrap(H.hdg-F.hdg)*1.5,-(H.yat||25)*D2R,(H.yat||25)*D2R):0; S.x=clamp((bt-F.roll)*2.4-(S.rh||0)*.5,-1,1);
  if (H.thr!==undefined) F.thr+=clamp(H.thr-F.thr,-dt*.6,dt*.6); else if (H.ias!==undefined) { const e=H.ias*KN-S.ias; S.gI=clamp((S.gI??F.thr)+e*dt*.035,.0,1); F.thr=clamp(F.thr+clamp(S.gI+e*.11-(F.v-(S.ov??F.v))/Math.max(dt,.01)*.12-F.thr,-dt*.6,dt*.6),0,1); } S.ov=F.v;
  let gt=F.gam; if (H.al!==undefined) { S.y=clamp((H.al-S.trim)/(15*D2R),-1,1); return; }
  if (H.alt!==undefined) gt=clamp((H.alt*1-F.alt)*.10/V,-(H.in||5)*KN/V,(H.cik||6)*KN/V); if (H.vs!==undefined) gt=Math.asin(clamp(H.vs/V,-.4,.4)); if (H.hiz!==undefined) { const e=S.ias-H.hiz*KN; S.hI=clamp((S.hI??F.gam)+e*dt*.006,-.25,.16); gt=clamp(S.hI+e*.035,-.28,.2); } else S.hI=F.gam;
  /* istenen yol açısı için gereken taşıma, ondan hücum açısı */
  const cl0=okAra(OK_CL0,S.fl), q=.5*okRo()*V*V*P.S, c=(P.m*P.g*(Math.cos(F.gam)+V/P.g*clamp((gt-F.gam)*1.3,-.16,.2))/Math.max(.45,Math.cos(F.roll)))/q, al=clamp((c-cl0)/P.kan,-.09,S.as-(H.sin||.03)); const h=al-S.trim; S.y=clamp(h>0?h/(15*D2R):h/(8*D2R),-1,1); S.trim=clamp(S.trim+clamp(h,-1,1)*dt*.35,-.05,.25); F.gl=0;
}
/* pist eksenine oturan yol tutucu: cr0 çizgisi, yon 0 iniş yönünde, 1 ters */
function okCizgi(h,cr,cr0,dt,guc=1){ const V=Math.max(F.v,20), S=F.ok, e=clamp(-(cr-cr0)*.0028*guc,-.65,.65), t=h+e, r=Math.asin(clamp(S.w.v*Math.sin(S.w.y-t)/V,-.5,.5)); return wrap(t+r); }
function okOto(dt){ const S=F.ok; S.fren=0; S.oto(dt); }
const okEl0=()=>F.gs+F.b.ground;
/* öğretmenin tur, yaklaşma, iniş ve kalkışı */
const OK_TUR={cr:-1500,alt:1000*FT};
function okKalk(dt,o={}){ const S=F.ok, b=okPist(); if (F.ground) { S.gI=1; F.thr=Math.min(1,F.thr+dt*.5); if (o.kisa&&S.rpm<2150&&F.v<2) { S.fren=1; } S.x=clamp((wrap(b.h-F.hdg)-b.cr*.01)*3,-1,1); S.y=S.ias>(o.vr||54)*KN?.62:0; return; } const agl=F.alt-okEl0(); okTut({hdg:okCizgi(b.h,b.cr,0,dt),yat:12,hiz:agl<4?undefined:o.v||74,vs:agl<4?1.2:undefined,thr:1},dt); }
function okInis(dt,o={}){
  const S=F.ok, b=okPist(), hed=o.nokta||250, agl=F.alt-okEl0(), kal=hed-b.al, eg=o.eg||.066, son=(o.ias||65)-(S.flap>2&&!o.ias?3:0);
  if (F.ground) { F.thr=Math.max(0,F.thr-dt*2); S.gI=0; S.x=clamp((wrap(b.h-F.hdg)-b.cr*.012)*3,-1,1); S.y=F.v>18?.25:0; S.fren=F.v<26||o.kisa?1:0; if (F.v<.3) S.fren=1; return; }
  if (S.flap<3&&agl<(o.kisa?250:130)&&S.ias<85*KN) S.flap=3; else if (S.flap<2&&S.ias<85*KN) S.flap=2;
  if (agl<5.5+Math.max(0,-F.vs-2.2)*4) { const t=agl<1.6; F.thr=Math.max(0,F.thr-dt*.5); S.gI=F.thr; const h=t?b.h+clamp(-b.cr*.004,-.05,.05):okCizgi(b.h,b.cr,0,dt); okTut({hdg:h,yat:t?6:12,vs:t?S.ias>53*KN?clamp((.6-agl)*.5,-.4,.06):-.4:-(.35+agl*.27),thr:0,sin:.012},dt); if (t) { F.hdg=wrap(F.hdg+wrap(b.h-F.hdg)*Math.min(1,dt*1.1)); S.x=clamp(S.x+Math.sin(S.w.y-b.h)*S.w.v*.012,-1,1); } return; }
  const zem=okZem(hed)+F.b.ground, ht=zem+Math.max(0,kal)*eg; const yer=Math.max(12,F.v-S.w.v*Math.cos(S.w.y-b.h)); okTut({hdg:okCizgi(b.h,b.cr,0,dt),yat:25,vs:clamp(-yer*eg+(ht-F.alt)*.22,-5,1.5),ias:son},dt);
}
/* pistin yüksekliği: al eşikten uzaklık */
function okZem(al){ const r=F.rwy, t=clamp(al/Math.max(1,r.len),0,1); return r.r&&Number.isFinite(r.r.hA)?lerp(r.r.hA,r.r.hB,r.g>0?t:1-t):F.ok.el??F.from.el; }
function okDevre(dt,o={}){   // sol tur: kalkış, yan bacak, rüzgâraltı, esas bacak, son yaklaşma
  const S=F.ok, b=okPist(), el=okZem(0)+F.b.ground, T=OK_TUR, h=b.h, V=F.v; let L=S.bac||(S.bac=F.ground||b.cr>-400&&b.al>0?1:b.cr<-900?3:5);
  if (F.ground) { okKalk(dt); return; }
  if (L===1) { okKalk(dt); if (b.al>b.uz*.55&&F.alt>el+500*FT) S.bac=2; return; }
  if (L===2) { okTut({hdg:h-Math.PI/2,yat:20,alt:el+T.alt,hiz:F.alt<el+T.alt-25?74:undefined,thr:F.alt<el+T.alt-25?1:undefined,ias:85},dt); if (b.cr<T.cr+330) { S.bac=3; S.gI=.5; } return; }
  if (L===3) { const ab=b.al<60; okTut({hdg:okCizgi(h+Math.PI,-(b.cr-T.cr),0,dt),yat:25,alt:el+T.alt-(ab?55:0),in:3,ias:ab?75:85},dt); if (ab) { S.karb=1; if (S.ias<84*KN&&S.flap<1) S.flap=1; } if (b.al<-1250) S.bac=4; return; }
  if (L===4) { if (S.flap<2&&S.ias<84*KN) S.flap=2; const kal=-b.cr+Math.max(0,-b.al)+250, ht=el+kal*.066; okTut({hdg:h+Math.PI/2,yat:25,vs:clamp(-F.v*.066+(ht-F.alt)*.05,-4,-.5),ias:70},dt); if (b.cr>-(300+S.w.v*18)) S.bac=5; return; }
  okInis(dt,o);
}
/* motorsuz süzülüş: kalan yol, yüksekliğin yettiği yola eşitlenince piste döner */
function okSuz(dt){
  const S=F.ok, b=okPist(), el=okZem(0)+F.b.ground, H=F.alt-el, h=b.h; if (F.ground||H<6) { okInis(dt,{}); return; } const kuru=clamp(-b.cr,0,9e3)+Math.max(0,-b.al)+450; let L=S.sb||1;
  if (L===1) { const git=kuru; okTut({hdg:okCizgi(h+Math.PI,-(b.cr+1100),0,dt),yat:28,hiz:68,thr:0},dt); if (b.al<250&&H*7.2<git+(b.al>-200?520:300)) S.sb=2; else if (b.al<-1500) S.sb=2; return; }
  if (L===2) { okTut({hdg:h+Math.PI/2+(H*6.2<kuru?.45:0),yat:28,hiz:68,thr:0},dt); if (b.cr>-260) S.sb=3; return; }
  const kal=500-b.al, eg=H/Math.max(60,kal); if (eg>.135) S.flap=3; else if (eg>.115) S.flap=Math.max(S.flap,2); else if (eg>.1) S.flap=Math.max(S.flap,1); okTut({hdg:okCizgi(h,b.cr,0,dt),yat:25,hiz:S.flap>1?64:67,thr:0},dt);
}

/* ---------- göstergeler: okulda knot ve feet, düğme ve arızalara bağlı ---------- */
const okD=()=>F&&F.ok, okBos=(x,W,H)=>{ x.fillStyle='#050708'; x.fillRect(0,0,W,H); };
function okKad(x,W,ad,ac=1){ const q=kKadran(x,W); if (ad) kYaz(x,ad,q.c,q.c+q.R*.36,q.R*.13,ac?'#cfd2d0':'#777'); return q; }
function oASI(x,W,H,d){ if (!okD()) return gASI(x,W,H,d); const {c,R}=okKad(x,W,'KNOTS'), A=kOlcek(x,c,R,0,0,0,1,2,1,null); void A; const a=v=>v<40?v*.75:30+(v-40)*2.2, yay=(p,q,r,k,w=.07)=>{ x.strokeStyle=r; x.lineWidth=R*w; x.beginPath(); x.arc(c,c,R*k,a(p)*D2R-Math.PI/2,a(q)*D2R-Math.PI/2); x.stroke(); };
  yay(44,85,'#f2f2ee',.82,.05); yay(50,127,'#2fb24c',.92); yay(127,160,'#f2c230',.92); x.strokeStyle='#f2f2ee'; for (let v=40;v<=160;v+=5) { const t=a(v)*D2R, m=v%20===0; x.lineWidth=R*(m?.035:.018); x.beginPath(); x.moveTo(c+Math.sin(t)*R,c-Math.cos(t)*R); x.lineTo(c+Math.sin(t)*R*(m?.8:.88),c-Math.cos(t)*R*(m?.8:.88)); x.stroke(); if (m) kYaz(x,String(v),c+Math.sin(t)*R*.62,c-Math.cos(t)*R*.62,R*.17); }
  { const t=a(160)*D2R; x.strokeStyle='#e33'; x.lineWidth=R*.05; x.beginPath(); x.moveTo(c+Math.sin(t)*R,c-Math.cos(t)*R); x.lineTo(c+Math.sin(t)*R*.76,c-Math.cos(t)*R*.76); x.stroke(); } kIbre(x,c,a(clamp(okIas(),0,163))*D2R,R*.85,R*.05); }
const okIas=()=>F.ok.ariza.pitot&&!F.ok.pit?Math.max(0,F.ok.ias/KN*.35):F.ok.ias/KN, okAlt=()=>F.alt/FT+F.ok.qnh*27, okHdg=()=>(((F.hdg+F.ok.hi)*R2D)%360+360)%360;
function oALT(x,W,H,d){ if (!okD()) return gALT(x,W,H,d); const {c,R}=okKad(x,W), A=kOlcek(x,c,R,0,360,0,10,.2,5,v=>v<10?String(v):''), v=okAlt(); kYaz(x,'100 FEET',c,c-R*.36,R*.11,'#cfd2d0'); x.fillStyle='#000'; x.fillRect(c+R*.12,c-R*.1,R*.46,R*.2); kYaz(x,String(1013+F.ok.qnh-(F.ok.qnhG||0)),c+R*.35,c,R*.15,'#fff'); x.fillStyle='#000'; x.fillRect(c-R*.42,c+R*.2,R*.84,R*.24); kYaz(x,String(Math.round(v/10)*10),c,c+R*.33,R*.2,'#fff','center',700); kIbre(x,c,A((v/1000)%10),R*.52,R*.075); kIbre(x,c,A((v/100)%10),R*.85,R*.04); }
function oVSI(x,W,H,d){ if (!okD()) return gVSI(x,W,H,d); const {c,R}=okKad(x,W), a=v=>(-90+v/2000*170)*D2R; F.ok.vsi=(F.ok.vsi||0)+(F.vs*196.85-(F.ok.vsi||0))*.25; x.strokeStyle='#f2f2ee'; for (let v=-2000;v<=2000;v+=100) { const t=a(v), m=v%500===0; x.lineWidth=R*(m?.035:.016); x.beginPath(); x.moveTo(c+Math.sin(t)*R,c-Math.cos(t)*R); x.lineTo(c+Math.sin(t)*R*(m?.82:.9),c-Math.cos(t)*R*(m?.82:.9)); x.stroke(); if (m) kYaz(x,String(Math.abs(v/100)),c+Math.sin(t)*R*.64,c-Math.cos(t)*R*.64,R*.16); } kYaz(x,'100 FPM',c,c+R*.32,R*.12,'#cfd2d0'); kIbre(x,c,a(clamp(F.ok.vsi,-2050,2050)),R*.85,R*.05); }
function oAI(x,W,H,d){ if (!okD()) return gAI(x,W,H,d); const S=F.ok, e={...d,pit:d.pit+S.aiP*30,rol:d.rol+S.aiR*50}; gAI(x,W,H,e); const c=W/2, R=W*.47*.86; x.strokeStyle='#f2f2ee'; for (const a of [-60,-30,-20,-10,0,10,20,30,60]) { const t=a*D2R; x.lineWidth=R*(a%30?.02:.04); x.beginPath(); x.moveTo(c+Math.sin(t)*R*.98,c-Math.cos(t)*R*.98); x.lineTo(c+Math.sin(t)*R*.86,c-Math.cos(t)*R*.86); x.stroke(); } x.save(); x.translate(c,c); x.rotate(-e.rol*D2R); x.fillStyle=KA; x.beginPath(); x.moveTo(0,-R*.86); x.lineTo(-R*.06,-R*.73); x.lineTo(R*.06,-R*.73); x.fill(); x.restore(); }
function oHI(x,W,H,d){ gHI(x,W,H,okD()?{...d,hdg:okHdg()+F.ok.aiR*70,brg:null}:d); }
function oTC(x,W,H,d){ if (!okD()) return gTC(x,W,H,d); const el=okEl(); gTC(x,W,H,{...d,tur:el?d.tur:0}); const c=W/2, R=W*.47*.86, b=clamp(F.ok.bt/6,-1,1); x.fillStyle='#d6d2c4'; kRR(x,c-R*.45,c+R*.32,R*.9,R*.16,R*.08); x.fill(); x.strokeStyle='#111'; x.lineWidth=R*.02; for (const s of [-1,1]) { x.beginPath(); x.moveTo(c+s*R*.1,c+R*.32); x.lineTo(c+s*R*.1,c+R*.48); x.stroke(); } x.fillStyle='#111'; x.beginPath(); x.arc(c+b*R*.36,c+R*.4,R*.065,0,7); x.fill(); if (!el) { x.fillStyle='#e33'; x.fillRect(c-R*.18,c-R*.6,R*.36,R*.16); kYaz(x,'OFF',c,c-R*.52,R*.13); } }
function oSAAT(x,W){ const {c,R}=okKad(x,W), D=new Date(), A=kOlcek(x,c,R,0,360,0,12,.2,5,v=>v?String(v):''); if (!okD()||okEl()||1) { kIbre(x,c,A((D.getHours()%12)+D.getMinutes()/60),R*.5,R*.07); kIbre(x,c,A(D.getMinutes()/5),R*.8,R*.045); const t=okD()&&F.ok.kron!=null?F.ok.sn-F.ok.kron:D.getSeconds(); kIbre(x,c,A((t/5)%12),R*.86,R*.02,'#e33'); } }
/* iki yarım kadranlı küçük motor saati */
function okCift(x,W,ad,b1,v1,b2,v2,r1,r2){ const {c,R}=okKad(x,W); kYaz(x,ad,c,c,R*.14,'#cfd2d0'); [[-1,b1,v1,r1],[1,b2,v2,r2]].forEach(([s,b,v,r])=>{ const a=t=>(s<0?-150+t*120:150-t*120)*D2R; for (const [p,q,k] of r) { x.strokeStyle=k; x.lineWidth=R*.08; x.beginPath(); x.arc(c,c,R*.92,Math.min(a(p),a(q))-Math.PI/2,Math.max(a(p),a(q))-Math.PI/2); x.stroke(); } x.strokeStyle='#f2f2ee'; for (let i=0;i<=4;i++) { const t=a(i/4); x.lineWidth=R*.03; x.beginPath(); x.moveTo(c+Math.sin(t)*R,c-Math.cos(t)*R); x.lineTo(c+Math.sin(t)*R*.82,c-Math.cos(t)*R*.82); x.stroke(); } kYaz(x,b,c+s*R*.36,c-R*.34,R*.13,'#cfd2d0'); const t=a(clamp(v,0,1)); x.strokeStyle='#f4f4f2'; x.lineWidth=R*.055; x.beginPath(); x.moveTo(c+Math.sin(t)*R*.3,c-Math.cos(t)*R*.3); x.lineTo(c+Math.sin(t)*R*.8,c-Math.cos(t)*R*.8); x.stroke(); }); }
const oV=(k,y)=>okD()?F.ok[k]:y, oE=()=>!okD()||okEl();
function oYAKIT(x,W){ okCift(x,W,'FUEL','LEFT',oE()?oV('yl',70)/100:0,'RIGHT',oE()?oV('yr',70)/100:0,[[0,.12,'#e33']],[[0,.12,'#e33']]); }
function oYAG(x,W){ okCift(x,W,'OIL','TEMP',oE()?oV('yagT',.55):0,'PRESS',okD()?F.ok.yagP*.62:.62,[[.3,.8,'#2fb24c'],[.93,1,'#e33']],[[.4,.8,'#2fb24c'],[0,.15,'#e33']]); }
function oEGT(x,W){ const {c,R}=okKad(x,W,'EGT'), S=okD()?F.ok:null, en=S?.45+.55*okRo()/1.225:.9, v=S?S.cal?clamp(.35+.35*S.pf+.3*(1-Math.abs(S.karisim-en)*2),0,1):.02:.6; S&&(S.egt=(S.egt??v)+(v-(S.egt??v))*.3); const A=kOlcek(x,c,R,-120,120,0,10,1,2,null); kIbre(x,c,A((S?S.egt:v)*10),R*.82,R*.05); }
function oVAK(x,W){ const {c,R}=okKad(x,W,'VACUUM'), A=kOlcek(x,c,R,-120,120,3,7,.5,2,v=>String(v),[[4.5,5.5,'#2fb24c']]); kIbre(x,c,A(3+oV('vak',1)*2),R*.82,R*.05); }
function oVOLT(x,W){ const {c,R}=okKad(x,W,'AMPS'), A=kOlcek(x,c,R,-120,120,-60,60,15,2,v=>v?String(v):'0'); kIbre(x,c,A(okD()?F.ok.amp:3),R*.82,R*.05); }
function oRPM(x,W,H,d){ const {c,R}=okKad(x,W), A=kOlcek(x,c,R,-130,130,0,35,1,5,v=>String(v),[[21,27,'#2fb24c'],[27,27.6,'#e33']]), r=okD()?F.ok.rpm/100:6+d.n1*21; kYaz(x,'RPM ×100',c,c+R*.36,R*.13,'#cfd2d0'); x.fillStyle='#000'; x.fillRect(c-R*.3,c+R*.5,R*.6,R*.2); kYaz(x,String(Math.round(r*10)*10),c,c+R*.61,R*.17,'#fff'); kIbre(x,c,A(r),R*.85,R*.05); }
/* VOR: istasyon okul havaalanındadır. tam sapma 10 derece */
function okVor(){ const S=F.ok; if (!okAvn()||S.nvr!==0) return null; const a=F.from, d=dist(F,a); if (d>12e4) return null; const rad=((course(a,F)*R2D)%360+360)%360, f=wrap((rad-S.obs)*D2R)*R2D, to=Math.abs(f)>90, p=to?wrap((rad-S.obs-180)*D2R)*R2D/10:-f/10; return {rad,to,p:clamp(p,-1,1),d}; }   // p: ibre sağa (+)
function oVOR(x,W,H,d){ const {c,R}=okKad(x,W), S=okD()?F.ok:{obs:0}, v=okD()?okVor():null; x.save(); x.translate(c,c); x.rotate(-S.obs*D2R); x.strokeStyle='#f2f2ee'; for (let a=0;a<360;a+=10) { const t=a*D2R; x.lineWidth=R*(a%30?.016:.03); x.beginPath(); x.moveTo(Math.sin(t)*R,-Math.cos(t)*R); x.lineTo(Math.sin(t)*R*(a%30?.93:.88),-Math.cos(t)*R*(a%30?.93:.88)); x.stroke(); if (a%30===0) { x.save(); x.rotate(t); kYaz(x,a===0?'N':a===90?'E':a===180?'S':a===270?'W':String(a/10),0,-R*.75,R*.15); x.restore(); } } x.restore();
  x.fillStyle='#fff'; for (let i=-5;i<=5;i++) { x.beginPath(); x.arc(c+i*R*.095,c,R*(i?.022:.04),0,7); x.fill(); } kYaz(x,v?v.to?'TO ▲':'FR ▼':'OFF',c+R*.36,c+R*.24,R*.14,v?'#fff':'#ff6a55'); const p=v?v.p:0; x.save(); x.translate(c,c-R*.55); x.rotate(-Math.atan(p*.48/1.1)); x.fillStyle='#f4f4f2'; x.fillRect(-R*.018,0,R*.036,R*1.1); x.restore(); x.fillStyle=KA; x.beginPath(); x.moveTo(c,c-R*.62); x.lineTo(c-R*.05,c-R*.5); x.lineTo(c+R*.05,c-R*.5); x.fill(); }
const OK_FRK=['127,250','121,900','118,700','121,500'];
function okLcd(x,W,H,a,b,ac){ okBos(x,W,H); if (!ac) return; kYaz(x,a,W*.04,H*.52,H*.56,'#ffb347','left',700); if (b) kYaz(x,b,W*.96,H*.52,H*.42,'#c9883a','right',600); }
function oCOM(x,W,H){ const S=okD()?F.ok:{com:2}; okLcd(x,W,H,OK_FRK[S.com],['ATIS','YER','KULE','ACİL'][S.com],!okD()||okAvn()); }
function oNAV(x,W,H){ const S=okD()?F.ok:{nvr:0}, v=okD()?okVor():null; okLcd(x,W,H,S.nvr===0?'113,40':'---,--',v?(v.d/1852).toFixed(1).replace('.',',')+' NM':'NAV',!okD()||okAvn()); }
function oXPD(x,W,H){ const S=okD()?F.ok:{xpd:2,kod:'7000'}; okLcd(x,W,H,S.kod||'7000',S.xpd===2?'ALT':'STBY',(!okD()||okAvn())&&S.xpd>0); }
function oINT(x,W,H){ okLcd(x,W,H,'INTERCOM','VOL 5',!okD()||okAvn()); }
function oIKAZ(x,W,H){ okBos(x,W,H); const S=okD()?F.ok:null, el=!S||okEl(), L=S?[['LOW VOLT',S.volt<25.5],['OIL PRESS',S.yagP<.35],['LOW FUEL',Math.min(S.yl,S.yr)<12],['VACUUM',S.vak<.5]]:[['LOW VOLT',0],['OIL PRESS',0],['LOW FUEL',0],['VACUUM',0]]; L.forEach(([s,y],i)=>{ const X=W*(i+.5)/4; if (y&&el) { x.fillStyle=i===1?'#d3281e':'#e59a1c'; x.fillRect(W*i/4+3,3,W/4-6,H-6); } kYaz(x,s,X,H*.54,H*.5,y&&el?'#1a0d05':'#3b3f42','center',700); }); }
Object.assign(KCIZ,{oASI,oAI,oALT,oTC,oHI,oVSI,oSAAT,oYAKIT,oYAG,oEGT,oVAK,oVOLT,oRPM,oVOR,oCOM,oNAV,oXPD,oINT,oIKAZ,gRadar});

/* ---------- kokpitteki parçaların duruşu ---------- */
const okEk={};
function okDugum(k,g,n,dt){   // kModelTick çağırır: şalter, anahtar, kollar, trim, pedal
  const S=F.ok, h=(ad,v)=>okEk[ad]=(okEk[ad]??v)+(v-(okEk[ad]??v))*(1-Math.exp(-Math.min(dt,.1)*12)), X=C.Matrix3.fromRotationX, I3=C.Matrix3.IDENTITY, sn=Math.sin(.1), cs=Math.cos(.1), cek=v=>[0,sn*v,-cs*v], M3=(a,b)=>C.Matrix3.multiply(a,b,new C.Matrix3());   // cek(v): panelden pilota doğru v metre
  if (k==='gaz0'||k==='karisim'||k==='karb'||k==='park'||k==='primer') { const v=k==='gaz0'?1-(S?F.thr:F.thrShow||0):k==='karisim'?S?1-S.karisim:0:k==='karb'?S?S.karb:0:k==='park'?S?S.park:0:h('pr',S&&S.primer>S.sn?1:0); return kDon(n,I3,g,cek(h(k,v)*({gaz0:.05,park:.03}[k]||.035))); }
  if (k==='flap') { const v=h(k,S?S.flap:F.kn?F.kn.fl*3:0); return kDon(n,I3,g,[0,-cs*v*.022,-sn*v*.022]); }
  if (k==='trim') return kDon(n,X(h(k,(S?S.trim:0)*22)),g); if (k==='yaksec') return kDon(n,C.Matrix3.fromRotationY((1-h(k,S?S.yaksec:1))*Math.PI/2),g);
  if (k==='anahtar') { const e=.1, R=M3(M3(X(-e),C.Matrix3.fromRotationZ((h(k,S?S.mars>0?4:S.anahtar:3)*32-62)*D2R)),X(e)); return kDon(n,R,g); }
  if (k==='pedL'||k==='pedR') return kDon(n,I3,g,[0,0,h('pd',S?S.ped:0)*(k==='pedL'?-1:1)*.05]);
  const v=h(k,S?S[k]:k==='taxi'||k==='pit'?0:1); kDon(n,X((v-.5)*.42),g);
}

/* ---------- dokunma ve yaklaşan kamera ---------- */
const OKK={b:null,p:[0,0,0],y:0,t:0,fv:0,isa:null,R:null};
const okKon=k=>{ const M=KMETA.egitim; return M&&M.kon&&M.kon[k]; }, okKokpit=()=>!!(F&&F.ok&&(view.mode===1||view.mode===5));
function okBak(b){ if (!F||!F.ok) return; if (b&&!okKokpit()) setView(1); OKK.b=b; view.yaw=view.pitch=0; okPop(null); okBolgeBoya(); }
/* kokpit kamerasına eklenir: [göz kayması, yön, eğim, görüş]. bölge seçiliyse oraya yaklaşır */
function okKamera(dt,h,asp){
  const Z=OKB[OKK.b], K=OKK, k=1-Math.exp(-dt*5), T=(o,v)=>o+(v-o)*k; if (Z) { const vf=(asp>1?90:80)*D2R, tv=Math.tan(vf/2)/(asp>1?asp:1), th=tv*asp, py=Z.p??-.1, yw=Z.y||0, dar=innerWidth<820||innerHeight<=480, d=Math.max(Z.w/2/th,Z.h/2/tv/(!dar?.72:asp>1?.5:.56),.12), ky=dar?.2*tv*d:0; const q=[Z.c[0]-Math.sin(yw)*Math.cos(py)*d,Z.c[1]-Math.sin(py)*d+ky*Math.cos(py),Z.c[2]-Math.cos(yw)*Math.cos(py)*d-ky*Math.sin(py)]; K.p=K.p.map((v,i)=>T(v,q[i])); K.y=T(K.y,yw); K.t=T(K.t,py); K.g=T(K.g||0,1); }
  else { K.g=T(K.g||0,0); if (K.g<.004) K.g=0; K.p=K.p.map((v,i)=>T(v,h.p[i])); K.y=T(K.y,0); K.t=T(K.t,KOK.bp*(asp>1?1:.55)); }
  const n=KOK.m&&KOK.m.show&&KOK.mhazir; if (n) for (const a of ['lovye','kolon']) { const e=KOK.m.getNode(a); if (e) e.show=!Z||OKK.b==='kapi'; } return K.g?K:null;
}
function okEkran(o){ const R=KOK.kR; if (!R) return null; const d=kSub(o,R.pos), z=kDot(d,R.F); if (z<.02) return null; const r=gEl.getBoundingClientRect(); return [r.width/2+kDot(d,R.R)*R.D/z,r.height/2-kDot(d,R.U)*R.D/z,R.D/z]; }
function okDokun(e){   // pointerup: en yakın kumandayı bul; küçük görünüyorsa önce o panele yaklaş
  if (!okKokpit()) return false; const M=KMETA.egitim; if (!M||!M.kon) return false; const r=gEl.getBoundingClientRect(), X=e.clientX-r.left, Y=e.clientY-r.top; let en=null;
  for (const k in M.kon) { if (!OKN[k]) continue; const c=M.kon[k], q=okEkran(c); if (!q) continue; const d=Math.hypot(q[0]-X,q[1]-Y), b=Math.max(c[3]*q[2],15); if (d<b*1.35+6&&(!en||d/b<en.d)) en={k,d:d/b,b}; }
  if (!en) { okPop(null); return true; } const N=OKN[en.k]; if (OKK.b!==N.b&&en.b<30&&N.t!=='i') { okBak(N.b); return true; } if (OKK.b!==N.b&&N.t==='i'&&en.b<36) { okBak(N.b); return true; } okSec(en.k); return true;
}
/* bir kumanda seçildi: şalter hemen döner, diğerleri küçük pencereyle ayarlanır */
function okSec(k){ const N=OKN[k], S=F.ok; okDersDokun(k); if (N.t==='s') { okAyar(k,S[k]?0:1); okPop(k); } else okPop(k); }
function okAyar(k,v,ses=1){
  const S=F.ok; if (ses) sesOlay('salter');
  if (k==='anahtar') { if (v===4) { if (S.mars>0) return; if (S.cal) { toast('Motor zaten çalışıyor'); return; } S.anahtar=4; S.mars=1.6; sesOlay('mars'); if (!S.bat) toast('Akü kapalı, marş dönmüyor'); else if (S.karisim<.6) toast('Karışım kolu içeride değil, motora yakıt gitmiyor'); return; } S.anahtar=v; S.mars=0; }
  else if (k==='primer') { S.primer=S.sn+.5; S.primN=(S.primN||0)+1; } else if (k==='qnh') S.qnh=clamp(S.qnh+(v?1:-1),-40,40); else if (k==='hiay') S.hi=0; else if (k==='obs') S.obs=(S.obs+[-10,-1,1,10][v]+360)%360;
  else if (k==='xpd') { if (v<3) S.xpd=v; else S.kod=v===3?'7000':'7700'; } else if (k==='gaz') { F.thr=v; paintThr(); } else if (k==='flap') { if (v>S.flap&&S.ias>(v===1?110:86)*KN) toast(v===1?'10 derece flap en çok 110 knotta açılır':'Hız beyaz yayın üstünde, flap açma'); else { S.flap=v; if (!okEl()) toast('Elektrik yok, flap oynamıyor'); } } else S[k]=v; okPopBoya();
}
/* ---------- arayüz: ayar penceresi, bölge tuşları, uçuş tuşları ---------- */
let okP=null;
function okPop(k){ const e=$('okPop'); okP=k; e.hidden=!k; if (!k) return; const N=OKN[k]; e.querySelector('b').textContent=N.ad; e.querySelector('p').textContent=N.a; const s=e.querySelector('div'); s.innerHTML='';
  if (N.t==='p') N.s.forEach((t,i)=>{ const b=document.createElement('button'); b.textContent=t; b.onclick=()=>{ okAyar(k,i); okDersDokun(k); }; s.append(b); }); else if (N.t==='s') { [['Kapalı',0],['Açık',1]].forEach(([t,i])=>{ const b=document.createElement('button'); b.textContent=k==='park'?['Bırakıldı','Çekili'][i]:k==='kemer'?['Çözük','Takılı'][i]:k==='kapi'?['Açık','Kapalı ve kilitli'][i]:t; b.onclick=()=>{ okAyar(k,i); okDersDokun(k); }; s.append(b); }); }
  else if (N.t==='k') { const r=document.createElement('input'); r.type='range'; r.min=0; r.max=100; r.setAttribute('aria-label',N.ad); r.oninput=()=>{ const v=r.value/100; okAyar(k,k==='trim'?-.05+v*.27:v,0); okDersDokun(k); }; s.append(r); } okPopBoya(); }
function okPopBoya(){ if (!okP||$('okPop').hidden||!F||!F.ok) return; const N=OKN[okP], S=F.ok, s=$('okPop').querySelector('div'), v=okP==='gaz'?F.thr:okP==='trim'?(S.trim+.05)/.27:S[okP]; if (N.t==='k') { if (document.activeElement!==s.firstChild||okP==='gaz') s.firstChild.value=v*100; } else [...s.children].forEach((b,i)=>b.setAttribute('aria-pressed',okP==='xpd'?i<3?S.xpd===i:(S.kod||'7000')===['7000','7700'][i-3]:['primer','qnh','hiay','obs'].includes(okP)?false:(v?+v:0)===i)); const o=$('okPop').querySelector('small'); o.textContent=okP==='obs'?`Seçili yol ${String(S.obs).padStart(3,'0')}°`:okP==='qnh'?`Ayar ${1013+S.qnh-(S.qnhG||0)} hektopaskal`:okP==='gaz'||okP==='karisim'?`%${Math.round(v*100)}`:okP==='primer'?`${S.primN||0} kez basıldı`:''; }
function okBolgeBoya(){ const e=$('okBol'); if (!e.children.length) { e.innerHTML='<button data-b="">Tüm kokpit</button>'+['saat','motorg','elek','motor','telsiz','saat2','konsol'].map(k=>`<button data-b="${k}">${OKB[k].ad}</button>`).join(''); e.onclick=q=>{ const b=q.target.closest('button'); if (b) okBak(b.dataset.b||null); }; } for (const b of e.children) b.setAttribute('aria-pressed',(b.dataset.b||null)===OKK.b); const s=e.querySelector('[aria-pressed=true]'); e.hidden=!okKokpit(); if (s) e.scrollLeft=s.offsetLeft-60; }
/* anlatım kartı tuşların üstüne binmesin: altındaki en üst tuşa kadar uzar, sığmayan yazı kayar */
function okSigdir(){ const e=$('okul'), a=e.getBoundingClientRect(); if (!a.width) return; let m=1e4; for (const i of ['okFT','okSag','okPed','okYer','stick','thr','bEgim']) { const b=$(i).getBoundingClientRect(); if (b.width&&a.right>b.left&&b.right>a.left) m=Math.min(m,b.top); }
  const h=m<1e4?Math.max(84,Math.floor(m-a.top-6))+'px':''; if (e.style.maxHeight!==h) e.style.maxHeight=h; const y=$('okYaz'); y.classList.toggle('uzun',y.scrollHeight-y.clientHeight-y.scrollTop>5); }
function okTusBoya(){
  const S=F.ok, k=okKokpit(), h=$('hud').classList, a=okSt(); h.toggle('okucus',!F.ground||F.v>1); h.toggle('okdur',F.ground&&F.v<.2&&!!a&&!a.uc&&!a.o&&!a.her&&a.k!=='gaz'&&a.k!=='oYAG'&&OKS.ders.yer==='park'); $('okYer').hidden=!F.ground; $('okFren').textContent=S.park?'Park freni çekili':'Fren'; $('okFlap').textContent=OK_FLAP[S.flap]+'°'; $('okPed').hidden=!!S.oped; $('okBol').hidden=!k; $('okHiz').innerHTML=`<b>${Math.round(okIas())}</b> kt <b>${n0(Math.round(okAlt()/10)*10)}</b> ft <b>${(F.vs>=0?'+':'')+Math.round(F.vs*19.685)*10}</b> ft/dk <b>${String(Math.round(okHdg())%360).padStart(3,'0')}°</b>`; okPopBoya(); okSigdir();
}
function okIsaretTick(){ const e=$('okIsaret'), k=OKK.isa, c=k&&okKokpit()?okKon(k):null, q=c&&okEkran(c); e.hidden=!q; if (q) { const r=Math.max(22,c[3]*q[2]*1.35); e.style.width=e.style.height=2*r+'px'; e.style.transform=`translate(${(q[0]-r).toFixed(1)}px,${(q[1]-r).toFixed(1)}px)`; } }
/* stall uyarısı: hücum açısı büyüyünce öten düdük */
function okSes(dt){ const S=F.ok; if (S.stal&&!F.ground&&!F.paused&&(S.du=(S.du||0)-dt)<0) { S.du=.16; sesTek(S.stal===1?2350:2200,.17,.09,'square'); } }
function okTick(dt){ if (!F||!F.ok) return; if (!F.paused&&!F.over) { okKay(dt); okSes(dt); okDersTick(dt); } okIsaretTick(); if ((OKK.ht=(OKK.ht||0)-dt)<0) { OKK.ht=.15; okTusBoya(); } }
/* dengeli başlangıç: bu hız ve yol açısında kolsuz uçan trim ve gaz */
function okDenge(kt,gam=0){ const S=F.ok, P=OKM; S.fl=S.flap; F.v=kt*KN/Math.sqrt(okRo()/1.225); const q=.5*okRo()*F.v*F.v*P.S, c=P.m*P.g*Math.cos(gam)/q; S.al=S.trim=clamp((c-okAra(OK_CL0,S.fl))/P.kan,-.05,.25); const D=q*(okAra(OK_CD,S.fl)+P.k*c*c)+P.m*P.g*Math.sin(gam), pf=D*F.v/(P.P*.8*(1-Math.exp(-F.v/30))); F.gam=gam; F.thr=clamp(Math.pow(Math.max(0,(pf-.036)/.964),1/1.15),0,1); S.gI=F.thr; S.hI=gam; S.gl=gam; S.rh=0; S.ov=F.v; F.pit=gam+S.al-P.inc; F.vs=F.v*Math.sin(gam); S.ias=kt*KN; }
const okIsik=(bc,fl)=>{ const S=F.ok, e=okEl(), n=e&&S.nav; return [n,n,n,e&&S.bcn&&bc,e&&S.strb&&fl,e&&S.strb&&fl,e&&(S.land||S.taxi),e&&S.land]; };
/* dış kontrolde kamera uçağın çevresinde yürür */
function okDis(dt){ const h=F.hdg+OKK.kam[0]; OKK.dy=wrap((OKK.dy??h)+wrap(h-(OKK.dy??h))*(1-Math.exp(-dt*2.2))); return OKK.dy; }
