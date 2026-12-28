/* ---------- uçuş okulunun dersleri ----------
   Adım: y anlatım. t: koşul, h: uçulacak hedefler (tol içinde s saniye), k: gösterilecek kumanda, b: panel, yap: öğretmenin düğmeyi yapması, o: öğretmenin uçuşu, sec: sorular, e: girişte. Koşulu olmayan adım "Devam" ile geçer.
   Hedefler: alt (deniz seviyesinden feet), hdg (radyan), ias (knot), bank (derece, sağa +), vs (ft/dk). Denetim: test/t123.py */
let OK_YER='LTBU';
const OKS={ders:null,i:0,tut:0,oto:0,gos:0,kay:null,V:{},yol:null}, OV=OKS.V, okKayit=()=>store.get('okul',{}), okM=ft=>ft*FT, okYk=()=>Math.round((okZem(0)+F.b.ground)/FT/10)*10;
const okS=()=>F.ok, oB=(y,x={})=>({y,...x}), oK=(k,v,y,x={})=>({y,k,t:()=>k==='gaz'?Math.abs(F.thr-v)<.1:k==='karisim'?(v?F.ok.karisim>.9:F.ok.karisim<.05):+F.ok[k]===v,yap:()=>okAyar(k,v),s:.4,...x}), oU=(y,h,s,x={})=>({y,h,s,uc:1,o:(dt)=>{ const q=h(), H={ias:q.ias?q.ias[0]:90}; if (q.alt) H.alt=okM(q.alt[0]); else if (q.vsm) H.vs=q.vsm[0]/196.85; else H.vs=0; if (q.hdg) H.hdg=q.hdg[0]; else H.bank=q.bank?q.bank[0]:0; okTut(H,dt); },...x}), oT=(y,t,o,x={})=>({y,t,o,s:0,uc:1,...x});
const okHd=d=>wrap(OV.h0+d*D2R), okYon=r=>String(Math.round(((r*R2D%360)+360)%360/10)*10||360).padStart(3,'0');
const okBas=()=>{ OV.h0=Math.round(F.hdg*R2D/10)*10*D2R; OV.a0=Math.round(F.alt/FT/100)*100; }, okDur=(dt)=>{ const S=F.ok; F.thr=Math.max(0,F.thr-dt); S.fren=1; S.x=S.y=0; };
/* kısa listeler birkaç derste ortak */
const okKalkOnce=[oK('flap',0,'Kalkış öncesi liste. Flap 0 derece.'),oK('karisim',1,'Karışım tam zengin.'),oK('yaksec',1,'Yakıt seçici İKİSİ.'),oK('land',1,'İniş ışığı açık.'),oK('strb',1,'Çakar ışıklar açık.'),oK('xpd',2,'Transponder YÜKSEKLİK konumunda.')];
const okKalkis=[oT('Gazı iki saniyede sonuna kadar it. Uçak sola çekmek ister, kolla burnu pist çizgisinde tut. 55 knotta kolu hafifçe geri al.',()=>!F.ground&&F.alt-okEl0()>8,okKalk,{c:()=>`Hız ${okIas()|0}, 55'te burnu kaldır`}),oU('74 knotu koru, bu en hızlı tırmanış hızıdır. Hız düşerse burnu indir, artarsa kaldır.',()=>({ias:[74,7],ust:okYk()+500}),0,{o:okKalk})];
const okInisT=(ek)=>oT(ek||'65 knotla süzül. Hedefin pist başındaki kalın beyaz işaretler: camda yerinde duruyorsa doğru yoldasın, yukarı kayıyorsa gaz ver, aşağı kayıyorsa gazı azalt. Yere 5 metre kala gazı kes, burnu yavaşça kaldırıp ana tekerleri önce değdir.',()=>F.ground&&F.ok.ind>OV.ind,(dt)=>okInis(dt),{e:()=>{ OV.ind=F.ok.ind||0; okKapilar(1); },c:okYakC});
const okFrenT=oT('Burun tekerini yavaşça indir, eksende kal ve frenle dur.',()=>F.ground&&F.v<1,(dt)=>okInis(dt),{c:()=>`Hız ${Math.round(F.v/KN)} knot`});
const okInisSon=oB(()=>okTdYaz(),{b:null});
function okYakC(){ const b=okPist(), e=F.alt-okZem(250)-F.b.ground-Math.max(0,250-b.al)*.066; return F.ground?'':`Hız ${okIas()|0} / 65 · ${e>18?'Yüksektesin':e<-14?'Alçaktasın':'Yükseklik iyi'} · ${b.cr>12?'sağdasın':b.cr<-12?'soldasın':'eksendesin'}`; }
function okTdYaz(){ const t=F.ok.td; if (!t) return 'İniş tamam.'; const s=[]; s.push(t.dv<.8?'Yumuşacık değdin.':t.dv<1.7?'Güzel değdin.':'Biraz sert değdin, burnu kaldırmaya biraz daha erken başla.'); if (t.al!==undefined) s.push(t.al<60?'Pistin en başına değdin, biraz daha ileriyi hedefle.':t.al>700?'Biraz ileride değdin, yaklaşmada hızını düşük tut.':'Değdiğin yer iyi.'); if (t.pit<1) s.push('Burun tekerine dikkat: ana tekerler önce değmeli.'); if (t.sek) s.push('Uçak sekti. Sekince kolu itme, burnu sabit tut ya da pas geç.'); return s.join(' '); }

const OKDERS=[
{g:'Yerde',id:'tanima',ad:'Kokpiti tanı',alt:'Göstergeler ve düğmeler',yer:'park',m:[
 oB('Hoş geldin. Ben öğretmenin. Önce kokpiti gezelim: her parçayı göstereceğim, sen de üstüne dokunabilirsin.'),
 ...['oASI','oAI','oALT','oTC','oHI','oVSI'].map(k=>({y:()=>OKN[k].ad+'. '+OKN[k].a,k,goster:1})),
 {y:'Şimdi sen bul: hız göstergesine dokun.',b:'saat',dok:'oASI'},{y:'Altimetreye dokun.',b:'saat',dok:'oALT'},{y:'Yan kaymayı gösteren bilyenin olduğu saate dokun.',b:'saat',dok:'oTC'},
 ...['oRPM','oYAG','oYAKIT','oVAK','oVOLT','bat','anahtar','gaz','karisim','karb','flap','park','trim','yaksec','com','xpd','plaka'].map(k=>({y:()=>OKN[k].ad+'. '+OKN[k].a,k,goster:1})),
 {y:'Son soru: motoru kapatırken çektiğin kırmızı kola dokun.',b:'motor',dok:'karisim'},oB('Kokpiti artık tanıyorsun. İstediğin zaman bir parçaya dokunup ne işe yaradığını okuyabilirsin.',{b:null})]},
{g:'Yerde',id:'dis',ad:'Uçağın dış kontrolü',alt:'Her uçuştan önce uçağın çevresinde bir tur',yer:'park',m:[
 oB('Her uçuştan önce uçağın çevresini dolaşırız. Bulduğun kusur yerde küçük bir iştir, havada büyük bir sorun olur.',{kam:[-2.3,.16,14]}),
 oB('Belgeler ve kabin: kayıt, uçuşa elverişlilik, sigorta. Kumanda kilidi çıkarıldı, kontak kapalı, yakıt miktarı okundu.',{kam:[1.8,.12,10]}),
 oB('Flap: menteşeleri ve kolu sağlam, tam açılıyor ve kapanıyor.',{kam:[.5,.1,9],e:()=>{ F.ok.fl=F.ok.flap=3; }}),
 oB('Kanatçıklar: serbest oynuyor, birbirinin tersine hareket ediyor, somunları yerinde.',{kam:[.85,.2,9.5],e:()=>{ F.ok.fl=F.ok.flap=0; }}),
 oB('Kuyruk: yatay ve dikey yüzeyler, kumanda telleri, trim kanatçığı. Bağlama halatı çözüldü.',{kam:[.22,.12,9]}),
 oB('Tekerler: lastik havası iyi, fren hidroliği sızmıyor, takozlar alındı.',{kam:[2.1,.03,9]}),
 oB('Yakıt: depoya gözle bakılır, sonra alttan örnek alınır. Rengi doğru olmalı, içinde su kabarcığı bulunmamalı.',{kam:[2.2,.4,9]}),
 oB('Yağ: çubukla ölçülür, en az 6 litre olmalı. Kapağı iyice kapat.',{kam:[2.6,.12,8.5]}),
 oB('Pervane: çentik ve çatlak yok. Pervaneye hep çalışacakmış gibi davran, önünde durma.',{kam:[3,.03,9]}),
 oB('Pitot borusu ve statik delikler açık. Tıkalıysa hız ve yükseklik yanlış okunur. Kuşlar ve böcekler buraya yuva yapabilir.',{kam:[-2.5,.05,9]}),
 {y:'Soru: yakıt örneğinin dibinde berrak kabarcıklar gördün. Ne yaparsın?',sec:[['Kabarcık bitene kadar boşaltıp yeniden örnek alırım',1],['Azsa sorun olmaz, uçarım',0],['Motoru çalıştırıp ısıtırım',0]],kam:[2.2,.3,9]}]},
{g:'Yerde',id:'calistir',ad:'Motoru çalıştırma',alt:'Listeyle çalıştır, listeyle durdur',yer:'park',m:[
 oB('Hiçbir şeyi ezberden yapmıyoruz: pilotlar listeyi okur, yapar, sonra kontrol eder. Çalıştırma öncesi listeyle başlıyoruz.'),
 oK('kapi',1,'Kapıyı kapat ve kilitle.'),oK('kemer',1,'Kemerini tak.'),oK('park',1,'Park freni çekili olsun.'),oK('avn',0,'Aviyonik şalteri kapalı olsun.'),oK('yaksec',1,'Yakıt seçiciyi İKİSİ yap.'),oK('karisim',1,'Karışım kolunu tam it, zengin.'),oK('karb',0,'Karbüratör ısıtma kapalı.'),
 {y:'Motor soğuk. Primer koluna üç kez bas.',k:'primer',t:()=>(F.ok.primN||0)>=3,yap:()=>{ okAyar('primer',0); },s:0,c:()=>`${F.ok.primN||0} / 3`},
 oK('gaz',.12,'Gaz kolunu biraz it, yaklaşık bir santim.',{t:()=>F.thr>.04&&F.thr<.35}),oK('bat',1,'Akü şalterini aç. Göstergeler canlanır.'),oK('bcn',1,'Dönerli ışığı aç. Çevredekiler motorun çalışacağını anlar.'),
 {y:'Camı aç, çevreye bak ve "Pervaneden uzak durun!" diye seslen. Sonra kontak anahtarından MARŞ\'a bas.',k:'anahtar',t:()=>F.ok.cal,yap:()=>okAyar('anahtar',4),s:.5},
 {y:'Motor çalıştı. Gazı 1000 devre ayarla ve yağ basıncına bak: 30 saniyede yeşile gelmeli.',k:'oYAG',t:()=>F.ok.cal&&F.ok.yagP>.6&&F.ok.rpm<1500,yap:()=>{ F.thr=.05; paintThr(); },s:1,c:()=>`Devir ${Math.round(F.ok.rpm/10)*10}`},
 oK('alt',1,'Alternatörü aç, ampermetre artıya geçmeli.'),oK('avn',1,'Şimdi aviyonik şalterini aç, telsizler gelir.'),oK('nav',1,'Seyir ışıklarını aç.'),oK('com',0,'Telsizde ATIS\'i seç ve havayı dinle.'),
 oB('ATIS: "Çorlu bilgi A. Rüzgâr sakin, görüş 10 kilometreden fazla, bulut yok, sıcaklık 15, QNH 1013." Altimetreye bu basınç girilir.'),
 oB('Şimdi motoru durdurmayı öğrenelim. Önce aviyonik kapanır.'),oK('avn',0,'Aviyoniği kapat.'),oK('gaz',0,'Gazı rölantiye çek.'),oK('karisim',0,'Karışım kolunu tam çek. Motor yakıtsız kalıp durur.'),oK('anahtar',0,'Kontağı kapat ve anahtarı çıkar.'),oK('alt',0,'Alternatörü kapat.'),oK('bat',0,'Aküyü kapat.'),
 oB('Tamam. Motoru kontakla değil karışımla durdururuz: silindirlerde yakıt kalmaz, pervane kendiliğinden dönmez.')]},
{g:'Yerde',id:'taksi',ad:'Taksi ve motor denemesi',alt:'Piste kadar sür, kalkıştan önce motoru dene',yer:'park',cal:1,m:[
 oK('com',1,'Yer frekansını seç.'),{y:'Taksi izni isteyelim. Doğru konuşma hangisi?',sec:[['Çorlu Yer, Tango Charlie Okul, aprondayım, bilgi A bende, taksi talep ediyorum',1],['Merhaba, piste gidebilir miyim?',0],['Tango Charlie Okul kalkıyor',0]]},
 oB('"Tango Charlie Okul, aktif pistin bekleme noktasına taksi serbest." İzni hep tekrar ederiz. Yerde kol sağa sola, ayak pedallarının yerini tutar.'),
 oK('taxi',1,'Taksi ışığını aç.'),oK('park',0,'Freni tut, park frenini bırak.'),
 oT('Gazı biraz aç, yürüyünce geri çek. Hemen Fren tuşuna basıp frenleri dene.',()=>OV.yur&&F.v<.5,(dt)=>{ const S=F.ok; if (!OV.yur) { F.thr=.3; } else { F.thr=0; S.fren=1; } S.x=0; },{e:()=>{ OV.yur=0; },her:()=>{ if (F.v>1.6) OV.yur=1; }}),
 oT('Şimdi yeşil ışıkları izle. Yürüyüş hızının biraz üstünde kal, en çok 15 knot. Pistin kenarındaki bekleme çizgisinde dur.',()=>okTakKal()<OV.bek+6&&F.v<.6,okTaksi,{atla:()=>!F.path,e:()=>{ OV.bek=Math.max(70,(F.rwy.r?F.rwy.r.w/2:22)+55); manualGuide(); },c:()=>`Kalan ${Math.max(0,okTakKal()-OV.bek)|0} m · Hız ${Math.round(F.v/KN)} knot`+(F.v>8.5?' · Yavaşla':'')}),
 oK('park',1,'Park frenini çek. Şimdi motoru deneyeceğiz.'),
 {y:'Kumandalar serbest mi? Kolu tam sağa, tam sola, tam öne ve tam geriye götür, kanatlara bak.',t:()=>OV.ku===15,her:()=>{ const S=F.ok; OV.ku|=(S.x>.7?1:0)|(S.x<-.7?2:0)|(S.y>.7?4:0)|(S.y<-.7?8:0); },e:()=>{ OV.ku=0; },yap:()=>{ OV.ku=15; },s:0},
 {y:'Gazı 1800 devre getir.',k:'gaz',t:()=>Math.abs(F.ok.rpm-1800)<120,yap:()=>{ F.thr=clamp(F.thr+(1800-F.ok.rpm)/3500,.05,.7); paintThr(); },s:1,c:()=>`Devir ${Math.round(F.ok.rpm/10)*10}`},
 oK('anahtar',1,'Kontağı SAĞ yap. Devir biraz düşmeli, en çok 125.',{s:1.5,c:()=>`Devir ${Math.round(F.ok.rpm/10)*10}`}),oK('anahtar',3,'İKİSİ\'ne geri al.',{s:1}),oK('anahtar',2,'Şimdi SOL.',{s:1.5,c:()=>`Devir ${Math.round(F.ok.rpm/10)*10}`}),oK('anahtar',3,'Yine İKİSİ. İki ateşleme de çalışıyor.',{s:1}),
 oK('karb',1,'Karbüratör ısıtmayı aç, devir biraz düşmeli.',{s:1.5}),oK('karb',0,'Kapat, devir geri gelsin.',{s:.6}),oB('Vakum yeşilde, yağ basıncı ve sıcaklığı yeşilde, ampermetre artıda. Motor hazır.',{b:'motorg'}),oK('gaz',.05,'Gazı rölantiye al.'),
 ...okKalkOnce,oK('com',2,'Kule frekansına geç.'),{y:'Kule: "Tango Charlie Okul, hazır olunca bildir." Hazırsın. Ne söylersin?',sec:[['Tango Charlie Okul, bekleme noktasında, kalkışa hazır',1],['Tango Charlie Okul, kalkış yapıyorum',0],['Tamam, teşekkürler',0]]},
 oB('Kalkış sözcüğünü yalnız kule izin verirken kullanır; biz "hazırım" deriz. Böylece kimse yanlışlıkla kalkmaz. Bir sonraki aşama uçuş!')]},
{g:'Havada',id:'kumanda',ad:'Kumandaların etkisi',alt:'Kol, pedal, gaz, flap ve trim ne yapar',yer:'hava',m:[
 oB('3000 feetteyiz, kumanda bende. Çevrede kimse yok, buna "alan temiz" deriz. Her hareketten önce bakarız.',{e:okBas}),
 oT('Kumanda sende. Kolu hafifçe geri al: burun kalkar, hız düşer.',()=>okIas()<82,(dt)=>okTut({hdg:OV.h0,vs:3.5,thr:F.thr},dt),{c:()=>`Hız ${okIas()|0}, 82'ye düşür`}),
 oT('Şimdi kolu it: burun iner, hız artar.',()=>okIas()>105,(dt)=>okTut({hdg:OV.h0,vs:-6,thr:F.thr},dt),{c:()=>`Hız ${okIas()|0}, 105'e çıkar`}),
 oU('Kolu sağa ver ve 20 derece yatır, sonra kolu ortala: yatış kalır.',()=>({bank:[20,7]}),3,{o:(dt)=>okTut({bank:20,alt:OV.a0*FT,ias:95},dt)}),oU('Şimdi sola 20 derece.',()=>({bank:[-20,7]}),3,{o:(dt)=>okTut({bank:-20,alt:OV.a0*FT,ias:95},dt)}),oU('Kanatları düzle.',()=>({bank:[0,5]}),3,{o:(dt)=>okTut({bank:0,alt:OV.a0*FT,ias:95},dt)}),
 oT('Pedalları deneyelim. Pedal yardımını kapattım. Sağ pedal tuşunu basılı tut: burun sağa döner, bilye sola kaçar. Buna yan kayma denir.',()=>OV.pe>1.2,(dt)=>{ okTut({bank:0,alt:OV.a0*FT,ias:95},dt); F.ok.pedTus=1; },{e:()=>{ OV.pe=0; F.ok.oped=0; },her:(dt)=>{ if (F.ok.ped>.6) OV.pe+=dt; },cik:()=>{ F.ok.pedTus=0; },b:'saat'}),
 oT('Şimdi bilyeyi ortala: bilye hangi yandaysa o pedala bas.',()=>Math.abs(F.ok.bt)<1.1,(dt)=>{ okTut({bank:0,alt:OV.a0*FT,ias:95},dt); F.ok.pedTus=clamp(F.ok.bt*.12+F.ok.ped,-1,1); },{s:2,cik:()=>{ F.ok.pedTus=0; F.ok.oped=1; },b:'saat'}),
 oT('Pedal yardımı yeniden açık. Gazı sonuna kadar it: burun kendiliğinden kalkmak ister.',()=>F.thr>.93,(dt)=>okTut({bank:0,alt:OV.a0*FT,thr:1},dt),{s:2}),
 oT('Gazı yarıya çek.',()=>F.thr<.55,(dt)=>okTut({bank:0,alt:OV.a0*FT,thr:.45},dt),{s:2}),
 {y:'Hız 86 knotun altına inince flapı 10 dereceye al. Burun kalkar, uçak yavaşlar.',k:'flap',t:()=>F.ok.flap===1&&F.ok.fl>.9,yap:()=>{ OV.ot=1; },uc:1,o:(dt)=>{ okTut({bank:0,alt:OV.a0*FT,thr:.35},dt); if (okIas()<100) F.ok.flap=1; },c:()=>`Hız ${okIas()|0}`,b:null},oK('flap',0,'Flapı kapat. Uçak biraz çöker, burnu hafif kaldır.',{b:null}),
 oU('Son olarak trim: 95 knota gel, kolu bırak ve trim tuşlarıyla burnun kendi başına durduğu ayarı bul.',()=>({ias:[95,8],vsm:[0,260]}),6,{o:(dt)=>okTut({hdg:F.hdg,alt:OV.a0*FT,ias:95},dt)})]},
{g:'Havada',id:'duz',ad:'Düz uçuş',alt:'Yükseklik, yön ve hızı tutmak',yer:'hava',m:[
 oB('Düz uçuşun sırası: güç, burun, trim. Ufuk çizgisinin camdaki yerini aklında tut, göstergelere kısa kısa bak.',{e:okBas}),
 oU(()=>`3000 feet, ${okYon(OV.h0)} yönü, 95 knot. 20 saniye koru.`,()=>({alt:[OV.a0,120],hdg:[OV.h0,10],ias:[95,8]}),20),
 oU('Yavaşlayalım: gazı azalt, yüksekliği korumak için burnu kaldır, trimle. 75 knot.',()=>({alt:[OV.a0,150],ias:[75,7]}),12),
 oU('Hızlanalım: gazı aç, burnu indir, trimle. 105 knot.',()=>({alt:[OV.a0,150],ias:[105,8]}),12),
 {y:'Yüksektesin, karışımı fakirleştirelim. Kolu yavaşça çek, egzoz sıcaklığı en tepeye gelince biraz geri it.',k:'karisim',t:()=>F.ok.karisim>.82&&F.ok.karisim<.985,yap:()=>okAyar('karisim',.93),s:3,uc:1,o:(dt)=>okTut({hdg:OV.h0,alt:OV.a0*FT,ias:95},dt)},
 {y:'Yön cayrosu pusuladan sapmış olabilir. Düz uçarken PUSULAYA EŞİTLE.',k:'hiay',t:()=>Math.abs(F.ok.hi)<.01,yap:()=>okAyar('hiay',0),e:()=>{ F.ok.hi=.16; },s:.3,uc:1,o:(dt)=>okTut({bank:0,alt:OV.a0*FT,ias:95},dt)},
 oU('Güzel. Son kez: 95 knot, 3000 feet, 15 saniye.',()=>({alt:[OV.a0,120],ias:[95,8]}),15)]},
{g:'Havada',id:'tirman',ad:'Tırmanış ve alçalış',alt:'Hızı burunla, alçalmayı gazla ayarla',yer:'hava',alt0:2500,m:[
 oB('Tırmanışta sıra: güç, burun, trim. Düzleşirken: burun, hız artsın, güç, trim. Hedef yüksekliğe 50 feet kala burnu indirmeye başla.',{e:okBas}),
 oU('Tam gaz ver, 74 knotla tırman.',()=>({ias:[74,7],vsm:[700,420]}),12,{o:(dt)=>okTut({hdg:OV.h0,hiz:74,thr:1},dt)}),
 oU(()=>`${OV.a0+700} feete çık ve düzleş, 95 knot.`,()=>({alt:[OV.a0+700,110],ias:[95,9]}),10,{o:(dt)=>F.alt<okM(OV.a0+640)?okTut({hdg:OV.h0,hiz:74,thr:1},dt):okTut({hdg:OV.h0,alt:okM(OV.a0+700),ias:95},dt)}),
 oK('karb',1,'Alçalmadan önce karbüratör ısıtmayı aç. Güç azken buzlanma kolaylaşır.',{uc:1,b:null,o:(dt)=>okTut({hdg:OV.h0,alt:okM(OV.a0+700),ias:90},dt)}),
 oU('Gazı biraz azalt, 90 knotla dakikada 500 feet alçal.',()=>({ias:[90,9],vsm:[-500,250]}),12,{o:(dt)=>okTut({hdg:OV.h0,vs:-2.54,ias:90},dt)}),
 oU('Şimdi süzülüş: gaz rölanti, 68 knot. Motorsuz en uzağa bu hızla gidilir.',()=>({ias:[68,6],gaz:.06}),12,{o:(dt)=>okTut({hdg:OV.h0,hiz:68,thr:0},dt)}),
 oU('Gaz tam, karbüratör ısıtma kapalı, yeniden tırmanışa geç: 74 knot.',()=>({ias:[74,8],vsm:[600,450],gazU:.9}),8,{o:(dt)=>{ F.ok.karb=0; okTut({hdg:OV.h0,hiz:74,thr:1},dt); }})]},
{g:'Havada',id:'donus',ad:'Dönüşler',alt:'Yatış, yükseklik ve doğru yönde çıkmak',yer:'hava',m:[
 oB('Dönüşten önce o yana bak. Yatınca taşımanın bir kısmı yana gider, burnu biraz kaldırman gerekir. Çıkışa hedef yönden yatışın yarısı kadar önce başla.',{e:okBas}),
 oU('Sola 30 derece yatışla dön, 3000 feeti koru.',()=>({bank:[-30,8],alt:[OV.a0,180]}),12,{o:(dt)=>okTut({bank:-30,alt:okM(OV.a0),ias:95},dt)}),
 oU('Sağa 30 derece yatışla dön.',()=>({bank:[30,8],alt:[OV.a0,180]}),12,{o:(dt)=>okTut({bank:30,alt:okM(OV.a0),ias:95},dt)}),
 oU(()=>`${okYon(OV.h1)} yönünde çık ve düz uç.`,()=>({hdg:[OV.h1,8],bank:[0,6],alt:[OV.a0,180]}),6,{e:()=>{ OV.h1=wrap(Math.round((F.hdg+Math.PI/2)*R2D/10)*10*D2R); }}),
 oU('Standart dönüş: dönüş göstergesindeki uçağın kanadını çizgiye getir, yaklaşık 15 derece yatış. İki dakikada tam tur demektir.',()=>({bank:[-15,5],alt:[OV.a0,180]}),15,{o:(dt)=>okTut({bank:-15,alt:okM(OV.a0),ias:95},dt),b:null}),
 oU('Tırmanarak dönüş: tam gaz, 74 knot, sola 15 derece. Tırmanışta fazla yatma.',()=>({bank:[-15,7],ias:[74,8],vsm:[600,450]}),10,{o:(dt)=>okTut({bank:-15,hiz:74,thr:1},dt)}),
 oU('Alçalarak dönüş: gazı azalt, 85 knot, sağa 20 derece.',()=>({bank:[20,8],ias:[85,9],vsm:[-500,300]}),10,{o:(dt)=>okTut({bank:20,vs:-2.5,ias:85},dt)})]},
{g:'Havada',id:'yavas',ad:'Yavaş uçuş ve stall',alt:'Kanat taşımayı bırakınca ne yaparsın',yer:'hava',alt0:3500,m:[
 oB('Stall, motorun durması değildir. Kanat havayı çok dik karşılayınca taşımayı bırakır. Her hızda olabilir. Önce güvenlik: yükseklik yeterli, gevşek eşya yok, alan temiz.',{e:okBas}),
 oU('Yavaş uçuş: gazı azalt, flapı 10 derece aç, sonra 60 knotu ve yüksekliği koru. Kumandalar yumuşar, küçük hareket yetmez.',()=>({ias:[60,5],alt:[OV.a0,200],flap:1}),12,{o:(dt)=>{ if (okIas()<84) F.ok.flap=1; okTut({hdg:OV.h0,alt:okM(OV.a0),ias:60},dt); }}),
 oU('Yeniden 90 knot, flap kapalı.',()=>({ias:[90,9],flap:0}),4,{o:(dt)=>{ if (okIas()>70) F.ok.flap=0; okTut({hdg:OV.h0,alt:okM(OV.a0),ias:90},dt); }}),
 oT('Şimdi stall. Gazı rölantiye al ve yüksekliği korumak için kolu yavaşça geri çekmeyi sürdür. Önce düdük öter, sonra burun düşer.',()=>F.ok.stal===1,(dt)=>{ F.thr=Math.max(0,F.thr-dt*.4); okTut({bank:0,al:clamp((F.ok.al||0)+.05,0,.36),thr:0},dt); },{c:()=>`Hız ${okIas()|0}`}),
 oT('Kurtar: kolu ileri ver, tam gaz, kanatları düzle, sonra yavaşça tırman.',()=>!F.ok.stal&&okIas()>65&&F.vs>1&&F.thr>.9,okKurtar,{c:()=>`Hız ${okIas()|0}`}),
 oU(()=>`${OV.a0} feet, 90 knot. Nefes al.`,()=>({ias:[90,10],alt:[OV.a0,200]}),6,{o:(dt)=>okTut({hdg:OV.h0,alt:okM(OV.a0),ias:90,cik:9},dt)}),
 oB('İkincisi iniş durumundaki stall: flap açık, hız az. İnişe dönerken en tehlikelisi budur.'),
 oT('Gazı azalt, 85 knotun altında flapı 30 dereceye al, sonra kolu çekerek stall yap.',()=>F.ok.stal===1&&F.ok.flap>=2,(dt)=>{ const S=F.ok; if (okIas()<84&&S.flap<3) S.flap=3; if (S.fl<2.9) okTut({bank:0,alt:okM(OV.a0),thr:.15},dt); else okTut({bank:0,al:clamp((S.al||0)+.05,0,.36),thr:0},dt); },{c:()=>`Hız ${okIas()|0} · Flap ${OK_FLAP[F.ok.flap]}°`}),
 oT('Kurtar: kol ileri, tam gaz, flapı 20 dereceye al, hız artınca kademe kademe kapat.',()=>!F.ok.stal&&okIas()>68&&F.ok.flap<=1&&F.vs>.5,(dt)=>{ okKurtar(dt); if (!F.ok.stal) F.ok.flap=okIas()>62?okIas()>70?0:1:2; },{c:()=>`Hız ${okIas()|0} · Flap ${OK_FLAP[F.ok.flap]}°`}),
 oB('Uçak stall olurken yan kayıyorsa bir kanat önce düşer ve viril başlayabilir. Kurtarma sırası: gaz rölanti, kanatçık orta, dönüşün tersine tam pedal, kol ileri; dönüş durunca pedalı ortala ve yavaşça çık. Bu uçakta viril yapmıyoruz, önlemeyi öğreniyoruz.'),
 {y:'Soru: son dönüşte kanat düşmeye başladı. İlk işin ne?',sec:[['Kolu ileri verip hücum açısını azaltmak',1],['Kolu daha çok çekmek',0],['Düşen kanadı yalnız kanatçıkla kaldırmak',0]]}]},
{g:'Havada',id:'keskin',ad:'Keskin dönüş',alt:'45 derece yatışla tam tur',yer:'hava',alt0:3500,m:[
 oB('45 derece yatışta uçak 1,4 kat ağırlaşmış gibi davranır, stall hızı da artar. 30 dereceyi geçince biraz gaz ekle ve kolu çek. Burun düşerse önce yatışı azalt.',{e:okBas}),
 oU('Sola 45 derece yatışla dön, 95 knot ve yüksekliği koru.',()=>({bank:[-45,9],alt:[OV.a0,250]}),18,{o:(dt)=>okTut({bank:-45,alt:okM(OV.a0),ias:98},dt)}),oU('Kanatları düzle.',()=>({bank:[0,6],alt:[OV.a0,280]}),4,{o:(dt)=>okTut({bank:0,alt:okM(OV.a0),ias:95},dt)}),
 oU('Şimdi sağa.',()=>({bank:[45,9],alt:[OV.a0,250]}),18,{o:(dt)=>okTut({bank:45,alt:okM(OV.a0),ias:98},dt)}),oU('Düzle ve 95 knota dön.',()=>({bank:[0,6],ias:[95,9],alt:[OV.a0,280]}),5,{o:(dt)=>okTut({bank:0,alt:okM(OV.a0),ias:95},dt)})]},
{g:'Pistte',id:'kalkis',ad:'Kalkış',alt:'Pist başından 1000 feete',yer:'pist',m:[
 oB('Kalkış izni aldık. Pist boş mu bak, yön cayrosu pist yönünü gösteriyor mu bak. Kural: hız gelmiyorsa ya da bir uyarı yanıyorsa pistin ilk yarısında kalkıştan vazgeç.'),...okKalkOnce,...okKalkis,
 oU(()=>`${okYk()+1000} feete kadar pist yönünde tırman, sonra düzleş.`,()=>({alt:[okYk()+1000,130],ias:[90,14]}),6,{o:(dt)=>F.alt<okM(okYk()+940)?okKalk(dt):okTut({hdg:F.rwy.hdg,alt:okM(okYk()+1000),ias:88},dt)}),oB('Güzel kalkış. 300 feetin altında dönmeyiz; motor durursa öndeki düzlüğe ineriz.')]},
{g:'Pistte',id:'inis',ad:'Yaklaşma ve iniş',alt:'Son yaklaşmadan teker koymaya',yer:'final',m:[
 oB('Son yaklaşmadayız. Hızı burunla, alçalmayı gazla ayarla. Beyaz çerçeveler doğru yolu gösterir. Pist ışıkları (PAPI): iki beyaz iki kırmızı doğru yükseklik demektir.'),
 oU('65 knot, flap 20 derece. Çerçevelerin içinden geç.',()=>({ias:[65,8],flapU:2}),6,{o:(dt)=>okInis(dt),e:()=>okKapilar(1),c2:okYakC}),okInisT(),okFrenT,okInisSon,
 oB('Bir kez daha yapalım, bu kez daha uzaktan.',{e:()=>okYerles('final')}),okInisT('65 knotla, çerçeveleri izleyerek in.'),okFrenT,okInisSon]},
{g:'Pistte',id:'pas',ad:'Pas geçme',alt:'Yaklaşma bozulduysa yeniden dene',yer:'final',m:[
 oB('Pas geçmek hata değil, iyi pilotluktur. 300 feete kadar hız, yol ve pist ekseni oturmadıysa pas geçilir.'),
 oT('Normal yaklaş. 200 feette "Pistte araç var!" diyeceğim.',()=>F.alt-okZem(0)<62,(dt)=>okInis(dt),{e:()=>okKapilar(1),c:okYakC}),
 oT('Pistte araç var! Tam gaz, karbüratör ısıtma kapalı, burnu kaldır. Flap 30 ise 20\'ye al. Tırmanış başlayınca flapı kademe kademe kapat.',()=>F.vs>1.5&&F.thr>.9&&F.alt-okZem(0)>80&&F.ok.flap<=1,okPasO,{e:()=>okKapilar(0)}),
 oU('74 knotla tırman, flap tamamen kapalı.',()=>({ias:[74,8],flap:0,ust:okYk()+500}),0,{o:okPasO}),oB('Tam böyle. Kuleye "Pas geçiyorum" denir ve tura yeniden girilir.')]},
{g:'Pistte',id:'tur',ad:'Havaalanı turu',alt:'Kalk, çevresinde dön, in',yer:'pist',m:[
 oB('Pilotluğun kalbi: havaalanı turu. Pistin çevresinde sola dönüşlü bir dikdörtgen. Yükseklik yerden 1000 feet. Gökyüzündeki çizgi yolu gösterir.',{e:okTurYolu}),...okKalkis,
 oT('500 feeti geçtik. Sola 90 derece dön, tırmanmayı sürdür. Bu yan bacak.',()=>Math.abs(wrap(F.hdg-F.rwy.hdg+Math.PI/2))<.22,okDevre,{c:()=>`Hedef yön ${okYon(F.rwy.hdg-Math.PI/2)}°`}),
 oT(()=>`Yine sola dön: rüzgâraltı bacağı, pistin tersine. ${okYk()+1000} feette düzleş, 85-90 knot.`,()=>Math.abs(wrap(F.hdg-F.rwy.hdg-Math.PI))<.2&&Math.abs(F.alt/FT-okYk()-1000)<170,okDevre,{s:3,c:()=>`Hedef yön ${okYon(F.rwy.hdg+Math.PI)}° · ${okYk()+1000} feet`}),
 {y:'Rüzgâraltı kontrolü. Kuleye: "Rüzgâraltı bacağında, iniş için." Sonra: frenler serbest, karışım zengin, yakıt İKİSİ, kemerler takılı. Karbüratör ısıtmayı aç.',k:'karb',t:()=>F.ok.karb===1,yap:()=>okAyar('karb',1),uc:1,o:(dt)=>{ okDevre(dt); F.ok.karb=1; },b:null,s:.3},
 oT('Pist başı hizasına gelince gazı azalt, flap 10, 75 knot. Pist başı arkanda 45 derecede kalınca sola dön.',()=>Math.abs(wrap(F.hdg-F.rwy.hdg-Math.PI/2))<.3,okDevre,{c:()=>{ const b=okPist(); return b.al>0?`Pist başına ${b.al|0} m`:b.al>-1100?'Alçal, biraz daha düz git':'Şimdi sola dön'; }}),
 oT('Esas bacak: flap 20, 70 knot. Pist ekseninden önce son dönüşe başla, en çok 25 derece yat.',()=>Math.abs(wrap(F.hdg-F.rwy.hdg))<.25&&Math.abs(okPist().cr)<260,okDevre,{c:()=>`Eksene ${Math.abs(okPist().cr)|0} m`}),
 okInisT(),okFrenT,okInisSon,oB('İlk turunu tamamladın! Gerçek öğrenciler bunu yüzlerce kez yapar.',{e:()=>okKapilar(0)})]},
{g:'Pistte',id:'yan',ad:'Yan rüzgâr',alt:'Rüzgâr yandan eserken kalkış ve iniş',yer:'pist',ruz:[10,65],m:[
 oB('Rüzgâr sağ önden 10 knot. Kalkış koşusunda kolu rüzgâra doğru yatır, hız arttıkça azalt. Kalkınca burnu biraz rüzgâra çevir; uçak yan yan ama dosdoğru gider.',{}),
 oT('Kalk ve pist ekseninde tırman.',()=>!F.ground&&F.alt-okZem(0)>90,okKalk,{c:()=>{ const b=okPist(); return `Hız ${okIas()|0} · Eksenin ${Math.abs(b.cr)|0} m ${b.cr>0?'sağında':'solunda'}`; }}),
 oB('Şimdi iniş. Yaklaşırken burnu rüzgâra çevir ki rotada kalasın. Teker değmeden hemen önce pedalla burnu piste çevir, rüzgâr tarafındaki kanadı hafif indir.',{e:()=>okYerles('final')}),
 okInisT('65 knotla yaklaş, eksende kal. Son anda burnu pist yönüne getir.'),okFrenT,oB(()=>okTdYaz()+(F.ok.td&&F.ok.td.yan>7?' Burun piste tam dönmemişti, tekerler yan yük aldı.':' Burnun pist yönündeydi.'))]},
{g:'Pistte',id:'kisa',ad:'Kısa pist',alt:'Az yerde kalk, az yerde dur',yer:'pist',m:[
 oB('Kısa pistte her metre önemlidir. Pistin en başından başlarız.'),oK('flap',1,'Flap 10 derece.'),
 oT('Fren tuşunu basılı tut, tam gaz ver, devir 2150\'yi geçince freni bırak. 52 knotta burnu kaldır.',()=>!F.ground&&F.alt-okEl0()>6,(dt)=>okKalk(dt,{kisa:1,vr:51,v:62}),{c:()=>`Devir ${Math.round(F.ok.rpm/10)*10} · Hız ${okIas()|0}`}),
 oU('Önündeki ağaçları aşmak için 62 knot: en dik tırmanış.',()=>({ias:[62,6],ust:okYk()+250}),0,{o:(dt)=>okKalk(dt,{v:62})}),oU('Engel geçildi. 74 knot, flap kapalı.',()=>({ias:[74,8],flap:0}),4,{o:(dt)=>{ if (okIas()>66) F.ok.flap=0; okKalk(dt); }}),
 oB(()=>`Kalkışın ${Math.round(F.ok.kalk?F.ok.kalk.al-20:0)} metre sürdü. Şimdi kısa iniş: flap 30, 61 knot, hedef noktayı ilk 250 metrede tut.`,{e:()=>okYerles('final')}),
 oT('Kısa iniş yap: pistin ilk 400 metresinde teker koy.',()=>F.ground&&F.ok.ind>OV.ind,(dt)=>okInis(dt,{kisa:1,ias:61,nokta:120}),{e:()=>{ OV.ind=F.ok.ind||0; okKapilar(1,120); },c:okYakC}),oT('Sert fren yap ve dur.',()=>F.v<1,(dt)=>okInis(dt,{kisa:1})),
 oB(()=>okTdYaz()+` Durduğun yer pist başından ${okPist().al|0} metre.`)]},
{g:'Acil durum',id:'motor',ad:'Motor durursa',alt:'68 knot, yer seç, motoru dene, in',yer:'yuksek',m:[
 oB('Motor durursa uçak düşmez, süzülür: her 300 metre yükseklik yaklaşık 2,5 kilometre demektir. Sıra hep aynı: UÇ, YER SEÇ, NEDEN ARA, HABER VER.',{e:()=>{ okBas(); okTurYolu(); }}),
 oU('Motor durdu! Önce uç: 68 knot süzülüş hızı.',()=>({ias:[68,7]}),4,{e:()=>{ F.ok.ariza.motor=1; F.ok.karb=0; F.ok.sb=1; },o:okSuz}),
 {y:'Yer seçtik: solundaki pist. Şimdi neden ara. Karbüratör ısıtmayı aç.',k:'karb',t:()=>F.ok.karb===1,yap:()=>okAyar('karb',1),uc:1,o:(dt)=>{ okSuz(dt); F.ok.karb=1; },b:null,s:.2},{y:'Yakıt seçici İKİSİ, karışım zengin, kontak İKİSİ. Hepsi doğru, motor yine çalışmıyor. Transponderi 7700 yap.',k:'xpd',t:()=>F.ok.kod==='7700',yap:()=>okAyar('xpd',4),uc:1,o:(dt)=>{ okSuz(dt); F.ok.kod='7700'; },b:null,s:.2},
 {y:'Haber ver. Doğru çağrı hangisi?',sec:[['MAYDAY, MAYDAY, MAYDAY, Tango Charlie Okul, motor arızası, piste iniyorum',1],['Kule, küçük bir sorunum var',0],['Tango Charlie Okul, inişe hazırım',0]],o:okSuz},
 oT('Rüzgâraltı yönünde süzül. Yüksekliğin yetecek kadar kalınca piste dön. Emin olmadan flap açma. Uzunsa flap aç, kısaysa doğrudan piste dön.',()=>F.ground,okSuz,{e:()=>{ OV.ind=F.ok.ind||0; },c:()=>{ const b=okPist(), H=F.alt-okZem(0), y=Math.max(0,-b.cr)+Math.max(0,-b.al)+450; return `Hız ${okIas()|0} / 68 · ${H*8<y?'Hemen piste dön':H*6<y?'Tam zamanı, dön':'Yükseklik bol, biraz bekle'}`; }}),
 oT('Dur.',()=>F.v<1,(dt)=>okInis(dt)),oB(()=>(okYerinde()?'Piste indin, harika! ':'Güvenle indin. Pist dışı olsa da uçağı kontrollü indirmek en önemlisidir. ')+'Yerde: karışım kapalı, yakıt kapalı, kontak kapalı, akü kapalı, uçaktan uzaklaş.')]},
{g:'Acil durum',id:'kalkmotor',ad:'Kalkışta motor arızası',alt:'Geri dönme, ileriye in',yer:'pist',m:[
 oB('En zor an budur. 500 feetin altında piste geri dönmeye çalışmak çoğu zaman stall ile biter. Kural: burnu indir, önündeki en iyi yere in.'),
 oT('Normal kalk.',()=>!F.ground&&F.alt-okZem(0)>75,okKalk,{c:()=>`Hız ${okIas()|0}`}),
 oU('Motor durdu! Hemen burnu indir, 68 knot. Geri dönme!',()=>({ias:[67,8]}),2,{e:()=>{ F.ok.ariza.motor=1; },o:(dt)=>okTut({hdg:F.rwy.hdg,hiz:68,thr:0},dt)}),
 oT('Önünde pist duruyor. Flap aç ve düz in.',()=>F.ground,(dt)=>{ F.ok.flap=3; const h=F.alt-okEl0(); if (h>6) okTut({hdg:okCizgi(F.rwy.hdg,okPist().cr,0,dt),hiz:64,thr:0},dt); else okInis(dt); },{c:()=>`Hız ${okIas()|0}`}),oT('Frenle dur.',()=>F.v<1,(dt)=>okInis(dt)),oB('Doğru karar. Gerçekte pist bitmişse önündeki tarlaya inersin; en çok 30 derece sağa sola dönersin.')]},
{g:'Acil durum',id:'ariza',ad:'Diğer arızalar',alt:'Buzlanma, elektrik, yağ basıncı, vakum',yer:'hava',m:[
 oB('Nemli bir gün, düz uçuyoruz. Göstergeleri tara ve bir terslik bul.',{e:okBas}),
 {y:'Devir kendiliğinden düşüyor, motor sarsılıyor. Hangi kol?',k:null,ip:'karb',t:()=>F.ok.karb===1&&F.ok.buz<.12,yap:()=>okAyar('karb',1),e:()=>{ F.ok.buz=.3; F.ok.buzHiz=.02; },uc:1,o:(dt)=>{ okTut({hdg:OV.h0,hiz:85,thr:.75},dt); F.ok.karb=1; },s:1,c:()=>`Devir ${Math.round(F.ok.rpm/10)*10}`,b:null},
 oK('karb',0,'Karbüratör buzuydu. Devir önce biraz düşer, sonra düzelir. Şimdi kapat.',{b:null,uc:1,o:(dt)=>{ okTut({hdg:OV.h0,alt:okM(OV.a0),ias:90},dt); F.ok.karb=0; },cik:()=>{ F.ok.buzHiz=0; F.ok.buz=0; }}),
 {y:'LOW VOLT ışığı yandı, ampermetre ekside. Alternatörü kapatıp yeniden aç.',k:'alt',t:()=>OV.ka&&F.ok.alt===1,her:()=>{ if (!F.ok.alt) OV.ka=1; },e:()=>{ OV.ka=0; F.ok.ariza.alt=1; },yap:()=>{ if (F.ok.alt) okAyar('alt',0); else okAyar('alt',1); },uc:1,o:(dt)=>{ okTut({hdg:OV.h0,alt:okM(OV.a0),ias:90},dt); OV.ka=1; F.ok.alt=1; },s:.4},
 {y:'Düzelmedi. Akünün ömrü yaklaşık 30 dakika. Gereksiz yükleri kapat: iniş ışığı ve çakarlar.',k:'land',t:()=>!F.ok.land&&!F.ok.strb,yap:()=>{ okAyar(F.ok.land?'land':'strb',0); },uc:1,o:(dt)=>{ okTut({hdg:OV.h0,alt:okM(OV.a0),ias:90},dt); F.ok.land=F.ok.strb=0; },s:.3},
 {y:'Doğru karar hangisi?',sec:[['En yakın havaalanına inerim; motor elektriksiz de çalışır',1],['Motor da duracak, hemen tarlaya inerim',0],['Yola devam ederim',0]],e:()=>{ F.ok.ariza.alt=0; }},
 {y:'Vakum göstergesi sıfıra düştü. Hangi iki göstergeye artık güvenmezsin?',b:'saat',sec:[['Suni ufuk ve yön cayrosu',1],['Hız göstergesi ve altimetre',0],['Pusula ve dönüş göstergesi',0]],e:()=>{ F.ok.ariza.vak=1; }},
 {y:'Yağ basıncı düştü, sıcaklık yükseliyor. Ne yaparsın?',b:'motorg',sec:[['Gücü azaltır, en yakın yere iner, motorun durabileceğine hazırlanırım',1],['Gösterge bozuktur, aldırmam',0],['Gazı açıp motoru soğuturum',0]],e:()=>{ F.ok.ariza.vak=0; F.ok.ariza.yag=1; },cik:()=>{ F.ok.ariza.yag=0; }},
 {y:'Kabinde elektrik kokusu ve duman var. İlk işin?',b:null,sec:[['Akü ve alternatörü kapatıp havalandırmayı açar, en kısa sürede inerim',1],['Camı açıp devam ederim',0],['Telsizin sesini açarım',0]]},oB('Hepsinde sıra aynı: önce uçağı uçur, sonra listeyi uygula, sonra haber ver.')]},
{g:'Yol',id:'radyo',ad:'Telsiz konuşması',alt:'Kim olduğunu, nerede olduğunu, ne istediğini söyle',yer:'park',cal:1,m:[
 oB('Telsizde sıra: kimi arıyorsun, sen kimsin, neredesin, ne istiyorsun. Kısa konuş, önce dinle. Harfler: Alfa, Bravo, Charlie, Delta, Echo, Foxtrot, Golf, Hotel, India, Juliett, Kilo, Lima, Mike.'),
 oB('Devamı: November, Oscar, Papa, Quebec, Romeo, Sierra, Tango, Uniform, Victor, Whiskey, X-ray, Yankee, Zulu.'),
 {y:'"TC-ABK" nasıl okunur?',sec:[['Tango Charlie Alfa Bravo Kilo',1],['Te Ce A Be Ka',0],['Tango Charlie Able Baker King',0]]},
 {y:'Kule: "Rüzgâr 040 derece 8 knot, pist 04, kalkış serbest." Cevabın?',sec:[['Pist 04, kalkış serbest, Tango Charlie Okul',1],['Anlaşıldı',0],['Teşekkürler, gidiyorum',0]]},
 {y:'Kule: "Pist başında bekle." Ne yaparsın?',sec:[['"Pist başında bekliyorum" deyip piste girmeden dururum',1],['Pist boşsa girerim',0],['Sesimi çıkarmadan beklerim',0]]},
 {y:'Bir talimatı anlamadın.',sec:[['"Tekrar edin" derim',1],['Tahmin edip uygularım',0],['Susarım',0]]},
 {y:'Telsizin bozuldu. Transpondere hangi kod?',sec:[['7600',1],['7700',0],['7500',0]]},{y:'Başka bir uçak MAYDAY çağrısı yapıyor.',sec:[['Telsizde susar, dinlerim; kimse cevap vermezse aktarırım',1],['Kendi iniş iznimi isterim',0],['Frekansı değiştiririm',0]]},
 oB('Kulede ışık işareti de vardır: havada sabit yeşil iniş serbest, sabit kırmızı yol ver ve tura devam et, kırmızı çakar burası güvenli değil, inme.')]},
{g:'Yol',id:'seyir',ad:'Yol bulma',alt:'Pusula, saat, harita ve VOR',yer:'uzak',ruz:[12,0],m:[
 oB('Yolculuk planı: rota yönü, mesafe, rüzgâr, süre ve yakıt. Örnek: 45 deniz mili, yer hızı 90 knot. 45 bölü 90, yarım saat eder. Yakıta her zaman 45 dakikalık yedek eklenir.',{e:okBas}),
 {y:'60 deniz mili, yer hızı 90 knot. Kaç dakika?',sec:[['40 dakika',1],['60 dakika',0],['54 dakika',0]]},
 oK('nvr',0,'Havaalanından uzaktayız. Dönüş için VOR kullanalım. NAV alıcısını 113,4\'e ayarla.',{e:()=>{ F.ok.nvr=1; },uc:1,o:(dt)=>{ okTut({hdg:OV.h0,alt:okM(OV.a0),ias:100},dt); F.ok.nvr=0; }}),
 {y:'OBS düğmesini çevir: ibre ortaya gelsin ve gösterge TO yazsın. Okuduğun sayı istasyona giden yoldur.',k:'obs',t:()=>{ const v=okVor(); return !!v&&v.to&&Math.abs(v.p)<.15; },yap:okObs,uc:1,o:(dt)=>{ okTut({hdg:OV.h0,alt:okM(OV.a0),ias:100},dt); okObs(); },s:.5,c:()=>`Seçili yol ${String(F.ok.obs).padStart(3,'0')}°`},
 oU(()=>`${String(F.ok.obs).padStart(3,'0')} yönüne dön ve ibreyi ortada tut. Rüzgâr seni iter: ibre hangi yana kaçarsa burnu 5-10 derece o yana çevir.`,()=>({hdg:[F.ok.obs*D2R,22],ibre:.45,alt:[OV.a0,250]}),40,{o:(dt)=>okTut({hdg:wrap(F.ok.obs*D2R+clamp((okVor()?.p||0)*.5,-.35,.35)+Math.asin(clamp(F.ok.w.v*Math.sin(F.ok.w.y-F.ok.obs*D2R)/F.v,-.4,.4))),alt:okM(OV.a0),ias:100},dt),c2:()=>`İstasyona ${(dist(F,F.from)/1852).toFixed(1).replace('.',',')} deniz mili`}),
 {y:'Kaybolduğunu düşünüyorsun. Ne yaparsın?',sec:[['Sakin kalır, yükselir, kuleyle konuşur, yolumu ve yakıtımı kontrol ederim',1],['Alçalıp tabela okurum',0],['Rastgele dönerim',0]]},
 {y:'Önünde hava kapanıyor. En iyi karar?',sec:[['Erken dönmek ya da başka havaalanına inmek',1],['Bulutun altında alçalarak devam etmek',0],['Bulutun içine girmek',0]]},
 oB('Görerek uçuşun altın kuralı: şüphe varsa dön. Kötü havada devam etmek en çok kaza yaptıran karardır.')]},
{g:'Yol',id:'alet',ad:'Göstergelerle uçuş',alt:'Yanlışlıkla sise girersen çıkış',yer:'hava',hava:'sis',m:[
 oB('Sisin içindeyiz, dışarısı görünmüyor. Kulağın seni kandırır, göstergelere inan. Bakış düzeni: suni ufuk, yön, suni ufuk, yükseklik, suni ufuk, hız.',{e:okBas}),
 oU('Kanatlar düz, 3000 feet, 90 knot. 15 saniye.',()=>({bank:[0,7],alt:[OV.a0,180],ias:[90,10]}),15,{o:(dt)=>okTut({hdg:OV.h0,alt:okM(OV.a0),ias:90},dt),b:'saat'}),
 oU(()=>`Geldiğin yöne dön. Sola standart dönüş, 15 derece yatış, ${okYon(OV.h0+Math.PI)} yönünde çık.`,()=>({hdg:[wrap(OV.h0+Math.PI),12],bank:[0,8],alt:[OV.a0,250]}),5,{o:(dt)=>{ const e=wrap(OV.h0+Math.PI-F.hdg); okTut(Math.abs(e)>.5?{bank:-16,alt:okM(OV.a0),ias:90}:{hdg:wrap(OV.h0+Math.PI),yat:16,alt:okM(OV.a0),ias:90},dt); },b:'saat'}),
 oB('Çıktın. 180 derece dönüş hayat kurtarır. Aletli uçuş yetkisi olmayan pilot buluta bilerek girmez.')]},
{g:'Yol',id:'gece',ad:'Gece uçuşu',alt:'Işıklar, karanlık ve gece inişi',yer:'final',tod:'gece',m:[
 oB('Gözün karanlığa alışması 30 dakika sürer, bu yüzden kokpit ışığını kısık tutarız. Bir ışığa dik bakma, biraz yanına bak.'),oK('nav',1,'Seyir ışıkları açık.'),oK('land',1,'İniş ışığı açık.'),
 {y:'Karşında solda yeşil, sağda kırmızı ışık görüyorsun. Uçak ne yapıyor?',sec:[['Sana doğru geliyor',1],['Senden uzaklaşıyor',0],['Duruyor',0]]},
 okInisT('Gece yer olduğundan uzak görünür. PAPI ışıklarına güven: iki beyaz iki kırmızı. 65 knotla in, pist ışıkları yanlara yükselince burnu kaldır.'),okFrenT,okInisSon]},
{g:'Sınav',id:'yalniz',ad:'Yalnız uçuş',alt:'Öğretmen iniyor, tur senin',yer:'pist',sessiz:1,m:[
 oB('Ben uçaktan indim. Bir tur at: kalk, çevrede dön, in. Uçak benim ağırlığım olmadan daha çabuk kalkar. Sen hazırsın.'),
 oT('Tur senin.',()=>OV.yk&&F.ground&&F.ok.ind>OV.ind&&F.v<1,okDevre,{e:()=>{ OV.ind=F.ok.ind||0; OV.yk=0; },her:()=>{ if (!F.ground&&F.alt-okZem(0)>200) OV.yk=1; },c:()=>`${okIas()|0} knot · ${Math.max(0,Math.round((F.alt-okEl0())/FT/10)*10)} ft yerden`}),
 oB(()=>okTdYaz()+' Kutlu olsun! Yalnız uçan her pilotun gömleğinin arkası kesilip duvara asılır.')]},
{g:'Sınav',id:'kontrol',ad:'Kontrol uçuşu',alt:'Öğrendiğin her şey tek uçuşta',yer:'hava',alt0:3500,sessiz:1,m:[
 oB('Uygulama sınavındaki gibi: sınırlar daha dar, yardım yok. Bozulursa yalnız o bölüm tekrarlanır.',{e:okBas}),
 oU(()=>`Düz uçuş: ${okYon(OV.h0)} yönü, ${OV.a0} feet, 95 knot. 20 saniye.`,()=>({hdg:[OV.h0,8],alt:[OV.a0,100],ias:[95,7]}),20),
 oU('Sola 45 derece dönüş.',()=>({bank:[-45,7],alt:[OV.a0,180]}),18,{o:(dt)=>okTut({bank:-45,alt:okM(OV.a0),ias:98},dt)}),oU('Sağa 45 derece dönüş.',()=>({bank:[45,7],alt:[OV.a0,180]}),18,{o:(dt)=>okTut({bank:45,alt:okM(OV.a0),ias:98},dt)}),
 oU('Yavaş uçuş: 60 knot, flap 10.',()=>({ias:[60,5],alt:[OV.a0,150],flap:1}),12,{o:(dt)=>{ if (okIas()<84) F.ok.flap=1; okTut({bank:0,alt:okM(OV.a0),ias:60},dt); }}),
 oT('Stall yap.',()=>F.ok.stal===1,(dt)=>okTut({bank:0,al:clamp((F.ok.al||0)+.05,0,.36),thr:0},dt)),oT('Kurtar ve flapı kapat.',()=>!F.ok.stal&&okIas()>68&&F.vs>1&&!F.ok.flap,(dt)=>{ okKurtar(dt); if (okIas()>64) F.ok.flap=0; }),
 oB('Şimdi havaalanının üstündeyiz ve motor duruyor.',{e:()=>okYerles('yuksek')}),oT('Motorsuz in.',()=>F.ground&&F.v<1,okSuz,{e:()=>{ F.ok.ariza.motor=1; F.ok.sb=1; OV.ind=F.ok.ind||0; },c:()=>`Hız ${okIas()|0} / 68`}),
 oT('Son bölüm: normal iniş.',()=>F.ground&&F.ok.ind>OV.ind,(dt)=>okInis(dt),{e:()=>{ okYerles('final'); OV.ind=F.ok.ind||0; },c:okYakC}),okFrenT,oB(()=>okTdYaz()+' Kontrol uçuşunu geçtin. Tebrikler, kaptan!')]}];

/* ---------- yer dersleri: gerçek lisans sınavının dokuz konusu, kısa özet ve sorular (ilk seçenek doğrudur, ekranda karışır) ---------- */
const OKTEORI=[
{id:'hukuk',ad:'Hava hukuku',y:'Karşılıklı gelen iki uçak da sağa kaçar. Yollar kesişiyorsa sağdaki geçer. Arkadan yetişen, sağdan geçer. İnişteki uçağa yol verilir. Pilot, uçuşun güvenliğinden son sözü söyleyen kişidir.',s:[
 ['Karşından bir uçak geliyor. Ne yaparsın?','Sağa dönerim','Sola dönerim','Alçalırım'],['Yollarınız kesişiyor, diğer uçak sağında. Kim geçer?','O geçer, ben yol veririm','Ben geçerim','Hızlı olan geçer'],['Öndeki uçağı nereden geçersin?','Sağından','Solundan','Altından'],['İki uçak aynı anda inişe geliyor. Öncelik kimin?','Alçaktakinin, ama bunu kötüye kullanamaz','Büyük olanın','Yüksektekinin'],['Uçuşun son kararı kimindir?','Sorumlu kaptan pilotun','Kulenin','Yolcunun']]},
{id:'insan',ad:'İnsan performansı',y:'Yükseldikçe oksijen azalır; insan bunu fark etmeden yanlış karar vermeye başlar. Kulak ve göz bulutta yanılır. Kendine sor: hasta mıyım, ilaç aldım mı, stresli miyim, içki içtim mi, yorgun muyum, aç mıyım?',s:[
 ['Oksijen azlığının en tehlikeli yanı ne?','Kişi kendini iyi hisseder, fark etmez','Çok ağrı yapar','Hemen bayıltır'],['Motorun egzozundan kabine sızan kokusuz gaz hangisi?','Karbonmonoksit','Azot','Helyum'],['Baş ağrısı ve uyku bastı, egzoz sızıntısından şüpheleniyorsun.','Isıtmayı kapatır, camı açar, inerim','Isıtmayı açarım','Uyumamak için hızlanırım'],['Bulutta kulağın "dönüyorsun" diyor, göstergeler düz.','Göstergelere inanırım','Kulağıma inanırım','Gözümü kaparım'],['Tüplü dalıştan sonra hemen uçmak neden tehlikeli?','Kandaki azot kabarcık yapar','Kulak kirlenir','Tansiyon düşer']]},
{id:'hava',ad:'Meteoroloji',y:'Hava basıncı ve sıcaklık yükseklikle düşer. Sıcaklıkla çiy noktası birbirine yaklaşınca sis oluşur. Kule gibi yükselen kümülonimbüs bulutu şiddetli türbülans, dolu, yıldırım ve buz demektir; en az 20 deniz mili uzağından geçilir.',s:[
 ['Sıcaklık 9, çiy noktası 8 derece, rüzgâr yok, akşam. Ne beklersin?','Sis','Fırtına','Açık hava'],['Uçuş için en tehlikeli bulut?','Kümülonimbüs','Sirrus','Altokümülüs'],['QNH nedir?','Altimetreye girince deniz seviyesinden yüksekliği okutan basınç','Rüzgârın hızı','Bulut tavanı'],['Yüksek basınçtan alçak basınca, altimetreyi ayarlamadan uçuyorsun. Gerçek yüksekliğin?','Göstergede yazandan alçaktır','Aynıdır','Göstergeden yüksektir'],['Karbüratör buzu ne zaman kolay oluşur?','Nemli havada, ılık sayılacak sıcaklıklarda bile, güç azken','Yalnız eksi 20 derecede','Kuru çöl havasında']]},
{id:'iletisim',ad:'Haberleşme',y:'Önce dinle, sonra konuş. İzinler, pist ve yükseklik mutlaka tekrar edilir. MAYDAY hayati tehlike, PAN PAN acele ama hayati olmayan durum içindir. Acil frekans 121,5.',s:[
 ['Hayati tehlikede ne dersin?','MAYDAY, üç kez','PAN PAN, üç kez','SOS, üç kez'],['Hangisi mutlaka tekrar edilir?','Pist ve kalkış izni','Hava raporu','Selamlama'],['Acil durum kodu?','7700','7600','7000'],['"Standby" ne demek?','Bekle, ben seni çağıracağım','İzin verildi','Frekansı değiştir'],['Uluslararası acil frekans?','121,5','118,7','100,0']]},
{id:'prensip',ad:'Uçuş prensipleri',y:'Dört kuvvet vardır: taşıma, ağırlık, çekme, sürükleme. Taşıma hücum açısı ve hızla artar. Kritik hücum açısı aşılınca kanat stall olur. Dönüşte yük artar: 60 derece yatışta iki katına çıkar.',s:[
 ['Stall neden olur?','Kritik hücum açısı aşılınca','Motor durunca','Yalnız çok yavaşken'],['60 derece yatışlı düz dönüşte yük kaç kattır?','2','1','4'],['Dönüşte stall hızı nasıl değişir?','Artar','Azalır','Değişmez'],['Yere çok yakınken uçak neden süzülmeye devam eder?','Yer etkisi sürüklemeyi azaltır','Motor güçlenir','Rüzgâr kesilir'],['Flap ne sağlar?','Daha düşük hızda taşıma ve daha dik yaklaşma','Daha yüksek azami hız','Daha az sürükleme']]},
{id:'usul',ad:'Operasyon usulleri',y:'Büyük uçakların arkasında görünmez girdaplar kalır, aşağı ve yana sürüklenir. Büyük uçağın kalktığı noktadan önce kalk, indiği noktadan sonra in. Yangında önce yakıt kesilir. Yolculara kemer ve kapı anlatılır.',s:[
 ['Büyük bir jet indi, sen de ineceksin.','Onun yolunun üstünde kalır, değdiği yerin ilerisine inerim','Aynı noktaya inerim','Altından yaklaşırım'],['Çalıştırırken motorda yangın çıktı. Doğru davranış?','Marşa devam edip alevi içeri çeker, sonra yakıtı kesip çıkarım','Kaputu açarım','Hemen taksi yaparım'],['Uçuşta motor yangını: ilk iş?','Karışımı ve yakıtı keserim','Camı açarım','Gazı açarım'],['Pistte ıslaklık fren mesafesini nasıl etkiler?','Uzatır','Kısaltır','Etkilemez'],['Kuş sürüsü gördün.','Yukarı doğru kaçınırım, kuşlar genelde dalar','Altından geçerim','İçinden geçerim']]},
{id:'performans',ad:'Performans ve planlama',y:'Sıcak, yüksek ve nemli yerde hava seyrektir: kalkış uzar, tırmanış zayıflar. Ağırlık merkezi sınırlar içinde olmalı. Arkaya kayarsa uçak kararsızlaşır, stalldan çıkmak zorlaşır. Yakıtta en az 30 dakika gündüz, 45 dakika gece yedeği planlanır.',s:[
 ['Kalkış mesafesini en çok ne uzatır?','Sıcak hava, yüksek meydan, ağır uçak','Soğuk hava','Karşı rüzgâr'],['Ağırlık merkezi çok geride olursa?','Uçak kararsızlaşır, stalldan zor çıkar','Daha güvenli olur','Yalnız yakıtı artırır'],['Karşı rüzgârla kalkış nasıl olur?','Kısalır','Uzar','Değişmez'],['Saatte 34 litre yakan uçakla 1 saat 30 dakika uçuş ve 45 dakika yedek: yaklaşık kaç litre?','77 litre','51 litre','34 litre'],['Fazla yüklü uçakta hangisi doğrudur?','Stall hızı artar, tırmanış azalır','Stall hızı azalır','Hiçbir şey değişmez']]},
{id:'ucak',ad:'Uçak genel bilgisi',y:'Motorda iki ayrı ateşleme vardır, akü bitse de çalışır. Hız göstergesi pitot ve statik havayla, altimetre ve dikey hız yalnız statik havayla çalışır. Suni ufuk ve yön cayrosunu vakum, dönüş göstergesini elektrik döndürür.',s:[
 ['Uçuşta akü ve alternatör bozuldu. Motor?','Çalışmaya devam eder','Durur','Yarı güçte çalışır'],['Pitot borusu buzla tıkandı. Hangisi bozulur?','Hız göstergesi','Altimetre','Pusula'],['Vakum pompası bozuldu. Hangisi bozulur?','Suni ufuk','Dönüş göstergesi','Hız göstergesi'],['Neden iki manyeto var?','Yedek ve daha iyi yanma için','Aküyü doldurmak için','Telsiz için'],['Karışım çok zengin kalırsa yüksekte ne olur?','Güç düşer, bujiler kirlenir','Motor çok ısınır','Hiçbir şey']]},
{id:'seyrusefer',ad:'Seyrüsefer',y:'1 deniz mili 1852 metre, 1 knot saatte 1 deniz milidir. Rüzgâr uçağı yana sürükler; burun rüzgâra çevrilerek rota tutulur. Pusula manyetik kuzeyi gösterir, haritadaki gerçek kuzeyden farkına manyetik sapma denir.',s:[
 ['90 knot yer hızıyla 30 deniz mili kaç dakika?','20','30','27'],['Rota kuzey, rüzgâr doğudan esiyor. Burnu nereye çevirirsin?','Biraz sağa, doğuya','Biraz sola, batıya','Hiçbir yere'],['Hava hızı 100, karşı rüzgâr 20 knot. Yer hızı?','80','120','100'],['Manyetik sapma nedir?','Gerçek kuzey ile manyetik kuzey arasındaki açı','Pusulanın bozulması','Rüzgârın açısı'],['VOR göstergesinde TO yazıyor ve ibre sağda. İstasyona giderken ne yaparsın?','Biraz sağa dönerim','Biraz sola dönerim','Alçalırım']]}];

/* ---------- ders içi yardımcılar ---------- */
function okKurtar(dt){ const S=F.ok; if (S.stal||okIas()<58) okTut({bank:0,al:.02,thr:1},dt); else { S.hI=S.hI||0; okTut({bank:0,hiz:74,thr:1},dt); } }
function okPasO(dt){ const S=F.ok; F.thr=Math.min(1,F.thr+dt); S.karb=0; if (S.flap>2) S.flap=2; else if (F.vs>1.2&&okIas()>62) { if ((OV.ft=(OV.ft||0)-dt)<0&&S.flap>0) { S.flap--; OV.ft=2.5; } } okTut({hdg:F.rwy.hdg,hiz:okIas()<60?undefined:S.flap?68:74,vs:okIas()<60?1:undefined,thr:1},dt); }
const okYerinde=()=>{ const b=okPist(); return b&&b.al>-60&&b.al<b.uz+60&&Math.abs(b.cr)<30; };
function okObs(){ const v=okVor(), S=F.ok; if (v) S.obs=Math.round(((v.rad+180)%360))%360; okPopBoya(); }
function okTakYer(){ const p=F.path; if (!p||!F.pI) return null; const c=toM(F.pI.a,F); let b=0,d=1e9; p.p.forEach((q,i)=>{ const e=V2.dist(q,c); if (e<d) { d=e; b=i; } }); return [b,d]; }
const okTakKal=()=>{ const q=okTakYer(); return q?(1-q[0]/(F.path.p.length-1))*F.path.len:0; };
function okTaksi(dt){ const S=F.ok, q=okTakYer(); if (!q) return okDur(dt); const n=F.path.p.length, ad=F.path.len/(n-1), hd=F.path.p[Math.min(n-1,q[0]+Math.max(1,Math.round((5+F.v*.9)/ad)))], c=toM(F.pI.a,F), y=V2.sub(hd,c), e=wrap(Math.atan2(y[0],y[1])-F.hdg), kal=okTakKal()-OV.bek, hv=Math.min(7.5,Math.sqrt(Math.max(0,kal-1)*1.2))*(Math.abs(e)>.35?.5:1); S.x=clamp(e*2.4,-1,1); S.y=0; F.thr=clamp(F.thr+clamp((hv-F.v)*.25,-1,.5)*dt,0,.5); S.fren=F.v>hv+1||kal<2?1:0; if (kal<4) F.thr=0; }
/* gökyüzü kılavuzu: tur çizgisi ve yaklaşma çerçeveleri */
function okCizgiler(L){ if (OKS.yol) { scene.primitives.remove(OKS.yol); OKS.yol=null; } if (!L||!L.length) return; const c=OKS.yol=scene.primitives.add(new C.PolylineCollection()); for (const [p,w,r] of L) c.add({positions:p.map(([al,cr,h])=>{ const q=okYeri(al,cr); return v3(q,h+hOff(q)); }),width:w,material:C.Material.fromType('Color',{color:C.Color.fromCssColorString(r)})}); }
function okKapilar(on,n=250){ if (!on) return okCizgiler(null); const L=[]; for (let k=1;k<=6;k++) { const al=n-k*k*42-160, h=okZem(n)+F.b.ground+(n-al)*.066, w=16+k*2.6, y=9+k*1.4; L.push([[[al,-w,h-y],[al,w,h-y],[al,w,h+y],[al,-w,h+y],[al,-w,h-y]],3,'rgba(255,255,255,.8)']); } okCizgiler(L); }
function okTurYolu(){ const z=okZem(0)+F.b.ground, H=z+OK_TUR.alt, u=F.rwy.len, c=OK_TUR.cr; okCizgiler([[[[u*.62,0,z+170],[u*.62+350,0,z+190],[u*.62+500,-200,z+205],[u*.62+500,c+300,H-10],[u*.62+250,c,H],[0,c,H],[-1250,c,H-90],[-1550,c+300,H-115],[-1550,-300,z+128],[-1250,0,z+105],[250,0,z]],4,'rgba(255,190,90,.75)']]); }
function okYerles(yer,o={}){   // uçağı dersin yerine koy; yer: park | pist | hava | final | yuksek | uzak
  const S=F.ok, r=F.rwy; S.oto=null; S.iz=[]; S.bac=0; S.sb=1; S.ariza={}; S.karb=0; S.stal=0; S.td=null; S.pedTus=0; F.roll=0; F.over=false; F.gNow=undefined; const hv=(q,h,alt,kt,fl=0,g=0)=>{ Object.assign(F,{lat:q.lat,lon:q.lon,hdg:h,ground:false,alt,phase:'nav'}); S.flap=S.fl=fl; S.park=0; okDenge(kt,g); S.rpm=2200; view.hdg=h; };
  if (yer==='pist') { const q=okYeri(20,0); Object.assign(F,{lat:q.lat,lon:q.lon,hdg:r.hdg,ground:true,v:0,vs:0,gam:0,pit:0,thr:.05,phase:'yer'}); F.gs=okZem(20); F.alt=F.gs+F.b.ground; S.park=0; view.hdg=F.hdg; }
  else if (yer==='final') { const al=-2300; hv(okYeri(al,S.w.v?0:-35),r.hdg,okZem(0)+F.b.ground+(250-al)*.066,68,2,-.066); }
  else if (yer==='yuksek') hv(okYeri(r.len*.4,-1100),wrap(r.hdg+Math.PI),okZem(0)+F.b.ground+560,80); else if (yer==='uzak') hv(dest(F.from,r.hdg+2.2,17000),r.hdg,okM(3000),100); else if (yer==='hava') hv(okYeri(r.len+4000,2500),r.hdg,okM(o.alt||3000),95);
  F.yerles=1; paintThr();
}

/* ---------- ders akışı ---------- */
function okMenu(){ F.paused=true; hudT=0; const D=OKS.ders; card('Mola',D.ad,[],[['Derse dön',()=>{ F.paused=false; }],...(D.m.length?[['Dersi baştan başlat',okTekrar]]:[]),['Ders listesi',()=>{ goHome(); okListe(); openSheet('okulS'); }],['Ayarlar',()=>openSheet('settings')],['Dersten çık',goHome]]); }
async function okBasla(id){
  const D=id==='serbest'?{id,ad:'Serbest okul uçuşu',yer:'pist',m:[]}:OKDERS.find(d=>d.id===id), a=byCode.get(OK_YER), P=PLANES.find(p=>p.id==='egitim'); if (busy||!ready||!a||!D) return; if (F) goHome(); closeSheets(); SES.n1=0; sesAc(); if (opt.ctl==='egim') egimIste();
  TUR.eski={tod:opt.tod,hava:opt.hava,trf:opt.trf,yer:opt.yer,acil:opt.acil,unit:opt.unit}; Object.assign(opt,{tod:D.tod||(D.id==='serbest'?opt.tod:'gun'),hava:D.hava||'0',trf:'0',yer:'0',acil:'0',unit:'kt'}); OKS.ders=D; const me=F; $('homeInfo').textContent='Okul hazırlanıyor';
  try { await startFlight(a,null,P,D.yer==='park'?'park':'pist'); } catch (e) { console.error(e); } if (F===me||!F) { OKS.ders=null; turSil(); }
}
/* startFlight içinden, uçuş kurulunca */
function okKur(){
  const D=OKS.ders; OKS.basladi=1; F.free=true; F.auto=false; F.hold=0; F.phase='yer'; for (const k in OV) delete OV[k]; const S=F.ok=okYeni(D.yer!=='park'||D.cal); S.el=F.gs; if (D.ruz) S.w={v:D.ruz[0]*KN,y:wrap(F.rwy.hdg+D.ruz[1]*D2R)}; if (D.yer==='park') S.park=1; F.thr=D.yer!=='park'||D.cal?.05:0; for (const k in okEk) delete okEk[k]; OKK.b=null; OKK.g=0;
  if (D.yer!=='park') okYerles(D.yer,{alt:D.alt0}); if (F.rwy.none||!F.rwy.len) F.rwy.len=1600; $('pF').textContent='Okul'; $('pT').textContent=''; F.ucSn=0; $('hud').classList.add('okul'); $('okul').hidden=false; document.body.classList.add('okulda'); setTimeout(()=>{ if (F&&F.ok===S&&view.mode===0&&D.id!=='dis') setView(1); okBolgeBoya(); },0); OKS.i=-1; okAdim(0);
}
function okSil(){ okCizgiler(null); OKS.ders=null; OKK.b=null; OKK.isa=null; OKK.kam=null; $('hud').classList.remove('okul','okucus','okdur'); $('okul').hidden=true; for (const i of ['okPop','okBol','okIsaret','okYer']) $(i).hidden=true; document.body.classList.remove('okulda'); okSus(); }
const okSus=()=>{ try { if (OKS.ko) speechSynthesis.cancel(); } catch {} OKS.ko=0; };
function okSoyle(s){ okSus(); if (opt.tel==='0'||opt.snd!=='1'||!window.speechSynthesis||!window.SpeechSynthesisUtterance) return; try { const v=telSes('tr','R'); if (!v) return; const u=new SpeechSynthesisUtterance(s); u.voice=v; u.lang=v.lang; u.rate=1.06; OKS.ko=1; OKS.u=u; speechSynthesis.speak(u); } catch {} }
const okYazi=a=>typeof a.y==='function'?a.y():a.y, okSt=()=>OKS.ders&&OKS.ders.m[OKS.i];
function okAdim(i){
  const D=OKS.ders, S=F.ok, o=okSt(); if (o&&o.cik) o.cik(); if (!D.m.length) { $('okul').hidden=true; return; } if (i>=D.m.length) return okBitti(); const a=D.m[i]; if (a.atla&&a.atla()) { OKS.i=i; return okAdim(i+1); }
  OKS.i=i; OKS.tut=0; OKS.gos=0; OKS.bek=0; OKS.sar=0; S.oto=null; S.pedTus=0; S.frenTus=0; S.gI=undefined; S.hI=undefined; if (a.e) a.e(); OKK.kam=a.kam||null; OKK.isa=a.k||null; if (!a.t&&!a.h&&!a.dok&&!F.ground) okOgretmen(a); if (S.oto) S.gI=F.thr;
  const kk=a.b!==undefined?a.b:a.k?OKN[a.k].b:F.ground&&!a.kam?undefined:null; if (a.uc&&a.b===undefined&&!a.k) { if (OKK.b) okBak(null); } else if (kk!==undefined&&!(a.k&&a.b===null)) { if (okKokpit()||kk) okBak(kk); } else if (a.b===null&&OKK.b) okBak(null); if (a.kam&&view.mode!==0) setView(0); else if (!a.kam&&o&&o.kam) setView(1);
  okPop(null); okKayitAl(); okKart(); okSoyle(okYazi(a)); if (!a.t&&!a.h&&!a.dok&&!a.sec) F.paused=false;
}
/* anlatım sürerken havada kumanda öğretmendedir */
function okOgretmen(a){ const S=F.ok, h=F.hdg, al=F.alt, v=clamp(okIas(),70,95), b=okPist(); S.oto=a.o||(okPist()&&al-okZem(0)<230?(b.al<0&&Math.abs(b.cr)<400?(dt)=>okInis(dt):(dt)=>okTut({hdg:h,alt:okZem(0)+320,ias:75},dt)):(dt)=>okTut({hdg:h,alt:al,ias:v},dt)); }
function okKayitAl(){ const d={}; for (const k of OK_ALAN) d[k]=F[k]; const {iz,oto,...s}=F.ok; OKS.kay=[d,structuredClone(s),structuredClone(OV)]; }
function okKayitDon(){ const k=OKS.kay; if (!k) return; const S=F.ok; Object.assign(F,k[0],{over:false,paused:false,gNow:undefined}); Object.assign(S,structuredClone(k[1])); for (const q in OV) delete OV[q]; Object.assign(OV,structuredClone(k[2])); S.oto=null; S.gI=S.hI=undefined; S.iz=[]; OKS.tut=0; OKS.gos=0; view.hdg=F.hdg; paintThr(); okKart(); }
function okDersSar(){ OKS.tut=0; OKS.gos=0; okKart(); }
function okTekrar(){ const id=OKS.ders&&OKS.ders.id; if (id) { goHome(); okBasla(id); } }
/* hedefler: [değer, tolerans] çiftleri; dönen [tamam mı, yazı] */
function okHedef(h){
  const S=F.ok, L=[], q=(ad,v,t,fmt)=>L.push([Math.abs(v)<=t,ad]); const A=okAlt(), I=okIas();
  if (h.alt) q(`${Math.round(A/10)*10} / ${h.alt[0]} ft`,A-h.alt[0],h.alt[1]); if (h.ias) q(`${I|0} / ${h.ias[0]} kt`,I-h.ias[0],h.ias[1]); if (h.hdg) q(`${String(Math.round(okHdg())%360).padStart(3,'0')} / ${okYon(h.hdg[0])}°`,wrap(F.hdg-h.hdg[0])*R2D,h.hdg[1]);
  if (h.bank) { const r=F.roll*R2D; q(h.bank[0]?`Yatış ${Math.abs(Math.round(r))}° ${r<-1?'sol':r>1?'sağ':''} / ${Math.abs(h.bank[0])}°`:`Kanatlar ${Math.abs(r)<h.bank[1]?'düz':'yatık'}`,r-h.bank[0],h.bank[1]); } if (h.vsm) q(`${Math.round(F.vs*19.685)*10} / ${h.vsm[0]} ft/dk`,F.vs*196.85-h.vsm[0],h.vsm[1]);
  if (h.flap!==undefined) L.push([S.flap===h.flap,`Flap ${OK_FLAP[S.flap]} / ${OK_FLAP[h.flap]}°`]); if (h.flapU!==undefined) L.push([S.flap>=h.flapU,`Flap ${OK_FLAP[S.flap]}°`]); if (h.gaz!==undefined) L.push([F.thr<=h.gaz,'Gaz rölanti']); if (h.gazU!==undefined) L.push([F.thr>=h.gazU,'Tam gaz']); if (h.ust!==undefined) L.push([A>=h.ust,`${Math.round(A/10)*10} / ${h.ust} ft`]); if (h.ibre!==undefined) { const v=okVor(); L.push([!!v&&Math.abs(v.p)<h.ibre,'İbre ortada']); }
  return [L.every(x=>x[0]),L];
}
function okDersTick(dt){
  const D=OKS.ders, a=okSt(), S=F.ok; if (!D||!a) return; if (a.her) a.her(dt); let ok=false, L=null; if (a.h) [ok,L]=okHedef(a.h()); else if (a.t) ok=!!a.t(); if (OKS.gos===2) return; if (OKS.gos===1&&a.yap&&!ok&&(OKS.yb=(OKS.yb??1)-dt)<0) { OKS.yb=1.2; a.yap(); }
  if (ok) OKS.tut+=dt; else OKS.tut=Math.max(0,OKS.tut-dt*1.5); const s=a.s||0;
  if ((OKS.bt=(OKS.bt||0)-dt)<0||ok&&OKS.tut>=s) { OKS.bt=.2; const e=$('okCan'), y=a.c&&!D.sessizC?a.c():''; e.innerHTML=(L?L.map(x=>`<span class="${x[0]?'iyi':''}">${esc(x[1])}</span>`).join(''):'')+(y?`<span>${esc(y)}</span>`:'')+(a.c2?`<span>${esc(a.c2())}</span>`:''); $('okTut').style.width=(s>1?clamp(OKS.tut/s,0,1)*100:0)+'%'; }
  if ((a.t||a.h)&&ok&&OKS.tut>=s) { if (S.oto&&OKS.gos===1&&a.uc&&!a.k) { OKS.gos=2; okKart(); okOgretmen({}); } else { sesTek(880,.1,.08); okAdim(OKS.i+1); } }
}
/* kokpitte bir parçaya dokunuldu */
function okDersDokun(k){ const a=F&&F.ok&&okSt(); if (!a||!a.dok) return; if (a.dok===k) { sesTek(880,.1,.08); setTimeout(()=>{ if (F&&F.ok&&okSt()===a) okAdim(OKS.i+1); },650); } else if (OKN[k]) toast('O '+OKN[k].ad.toLocaleLowerCase('tr')+'. Bir daha dene.'); }
function okKart(){
  const D=OKS.ders, a=okSt(), e=$('okul'); if (!a) return; e.querySelector('small').textContent=`${D.ad} · ${OKS.i+1}/${D.m.length}`; $('okYaz').textContent=OKS.gos===2?'Öğretmen gösterdi, kumanda bende. Şimdi sen denemek ister misin?':okYazi(a); $('okCan').innerHTML=''; $('okTut').style.width=0; const B=$('okBut'); B.innerHTML=''; const T=(s,f,ana)=>{ const b=document.createElement('button'); b.textContent=s; if (ana) b.className='ana'; b.onclick=f; B.append(b); };
  if (OKS.gos===2) { T('Ben yapayım',okKayitDon,1); T('Sonraki adım',()=>okAdim(OKS.i+1)); } else if (a.sec) { B.classList.add('sec'); const L=a.sec.map((x,i)=>[x,Math.sin((OKS.i+1)*7.3+i*2.7)]).sort((p,q)=>p[1]-q[1]); for (const [x] of L) T(x[0],ev=>{ if (x[1]) { ev.currentTarget.className='iyi'; sesTek(880,.1,.08); setTimeout(()=>{ if (F&&okSt()===a) okAdim(OKS.i+1); },700); } else { ev.currentTarget.className='kotu'; toast('Bu değil, bir daha düşün'); } }); }
  else if (a.dok) T('Nerede?',()=>{ OKK.isa=a.dok; okBak(OKN[a.dok].b); }); else if (!a.t&&!a.h) T(OKS.i===D.m.length-1?'Dersi bitir':'Devam',()=>okAdim(OKS.i+1),1);
  else { if (OKS.gos===1) T('Kumandayı al',()=>{ F.ok.oto=null; OKS.gos=0; paintThr(); okKart(); },1); else if (a.o&&a.uc) T(a.k?'Öğretmen yapsın':'Öğretmen göstersin',okGoster); else if (a.yap) T('Öğretmen yapsın',()=>a.yap()); if (a.k||a.ip) T('Nerede?',()=>{ const k=a.k||a.ip; OKK.isa=k; okBak(OKN[k].b); }); if (a.uc&&!OKS.gos&&!F.ground) T('Baştan',okKayitDon); }
  B.classList.toggle('sec',!!a.sec&&OKS.gos!==2); $('okKim').textContent=F.ok.oto?'Kumanda öğretmende':a.uc?'Kumanda sende':'';
}
function okGoster(){ const a=okSt(), S=F.ok; if (!a||!a.o) return; S.gI=F.thr; S.hI=F.gam; S.bac=0; S.pedTus=0; S.oto=a.o; OKS.gos=1; okPop(null); okKart(); }
function okBitti(){
  const D=OKS.ders, k=okKayit(); k[D.id]=1; store.set('okul',k); F.paused=true; okSus(); const i=OKDERS.indexOf(D), n=OKDERS[i+1], b=[]; if (n) b.push([`Sonraki ders: ${n.ad}`,()=>{ goHome(); okBasla(n.id); }]); b.push(['Dersi tekrarla',okTekrar],['Ders listesi',()=>{ goHome(); okListe(); openSheet('okulS'); }],['Ana ekran',goHome]); card('Ders tamam',`${D.ad} dersini bitirdin.`+(n?'':' Okuldaki bütün uçuş derslerinin sonuna geldin.'),[],b);
}
/* ---------- ders listesi ve yer dersleri ---------- */
function okListe(){
  const k=okKayit(), L=$('okulL'), tik=i=>k[i]?'<i class="tm" aria-label="tamamlandı">✓</i>':'<i></i>'; let g='', h='<h3>Yer dersleri</h3>'; h+=OKTEORI.map(t=>`<button data-t="${t.id}">${tik('t_'+t.id)}<span><b>${esc(t.ad)}</b>Özet ve ${t.s.length} soru</span></button>`).join(''); let u=''; OKDERS.forEach((d,i)=>{ if (d.g!==g) { g=d.g; u+=`<h3>${esc(g)}</h3>`; } u+=`<button data-d="${d.id}">${tik(d.id)}<span><b>${i+1}. ${esc(d.ad)}</b>${esc(d.alt)}</span></button>`; });
  const n=OKDERS.filter(d=>k[d.id]).length, m=OKTEORI.filter(t=>k['t_'+t.id]).length; $('okulP').textContent=`Eğitim uçağıyla gerçek pilot eğitiminin konuları. ${n}/${OKDERS.length} uçuş dersi, ${m}/${OKTEORI.length} yer dersi tamam. Gerçek eğitimin yerine geçmez.`; L.innerHTML=u+h+'<h3>Serbest</h3><button data-d="serbest"><i></i><span><b>Serbest okul uçuşu</b>Gerçekçi uçuş ve çalışan kokpit, derssiz</span></button><p>Oyundaki okul öğretir ama gerçek pilot eğitiminin ve öğretmenin yerine geçmez. Çağrı adı, VOR istasyonu ve telsiz konuşmaları oyunundur.</p>'; L.scrollTop=0;
}
function okTeori(id,i=-1){
  const T=OKTEORI.find(t=>t.id===id), L=$('okulL'); L.scrollTop=0; if (i<0) { L.innerHTML=`<div class="te"><h3>${esc(T.ad)}</h3><p>${esc(T.y)}</p><button class="big">Sorulara geç</button></div>`; L.querySelector('.big').onclick=e=>{ e.stopPropagation(); okTeori(id,0); }; return; }
  if (i>=T.s.length) { const k=okKayit(); k['t_'+id]=1; store.set('okul',k); okListe(); $('okulP').textContent=`${T.ad} tamam. `+$('okulP').textContent; return; }
  const [q,...s]=T.s[i], K=s.map((x,j)=>[x,j,Math.sin((i+1)*5.1+j*2.3+id.length)]).sort((a,b)=>a[2]-b[2]); L.innerHTML=`<div class="te"><h3>${esc(T.ad)}, soru ${i+1}/${T.s.length}</h3><p>${esc(q)}</p>${K.map(x=>`<button class="ce" data-j="${x[1]}">${esc(x[0])}</button>`).join('')}</div>`; for (const b of L.querySelectorAll('.ce')) b.onclick=e=>{ e.stopPropagation(); if (b.dataset.j==='0') { b.classList.add('iyi'); setTimeout(()=>{ if (!$('okulS').hidden) okTeori(id,i+1); },650); } else { b.classList.add('kotu'); b.disabled=true; } };
}
/* app.js, tuşlar bağlanırken çağırır */
function okOlaylar(){ $('bOkul').onclick=()=>{ okListe(); openSheet('okulS'); OKS.ac=performance.now(); }; $('okulL').onclick=e=>{ const b=e.target.closest('button'); if (!b||performance.now()-(OKS.ac||0)<450) return; if (b.dataset.d) okBasla(b.dataset.d); else if (b.dataset.t) okTeori(b.dataset.t); };
  const bas=(id,f)=>{ const b=$(id); b.addEventListener('pointerdown',e=>{ e.preventDefault(); if (F&&F.ok) f(1); }); for (const t of ['pointerup','pointercancel','pointerleave']) b.addEventListener(t,()=>{ if (F&&F.ok) f(0); }); }; bas('okFren',v=>{ F.ok.frenTus=v; if (v&&F.ok.park) okAyar('park',0); }); bas('okPS',v=>F.ok.pedTus=-v); bas('okPD',v=>F.ok.pedTus=v);
  let tT=0; const tr=y=>v=>{ clearInterval(tT); if (v) { const f=()=>{ if (F&&F.ok) F.ok.trim=clamp(F.ok.trim+y*.003,-.05,.22); }; f(); tT=setInterval(f,60); } }; bas('okTU',tr(1)); bas('okTD',tr(-1)); $('okFA').onclick=()=>okAyar('flap',Math.min(3,F.ok.flap+1)); $('okFK').onclick=()=>okAyar('flap',Math.max(0,F.ok.flap-1)); $('okPopK').onclick=()=>okPop(null); $('okKis').onclick=()=>{ const e=$('okul'), k=e.classList.toggle('kisa'); $('okKis').setAttribute('aria-label',k?'Anlatımı aç':'Anlatımı küçült'); };
  addEventListener('keydown',e=>{ if (!F||!F.ok||e.ctrlKey||e.metaKey||e.altKey||e.target.tagName==='INPUT'||!$('card').hidden) return; const S=F.ok; if (e.code==='KeyF') okAyar('flap',clamp(S.flap+(e.shiftKey?-1:1),0,3)); else if (e.code==='KeyQ') S.pedTus=-1; else if (e.code==='KeyE') S.pedTus=1; else if (e.code==='KeyX') { S.frenTus=1; if (S.park) okAyar('park',0); } else if (e.code==='KeyT') S.trim=clamp(S.trim+(e.shiftKey?-.004:.004),-.05,.22); });
  addEventListener('keyup',e=>{ if (!F||!F.ok) return; if (e.code==='KeyQ'||e.code==='KeyE') F.ok.pedTus=0; else if (e.code==='KeyX') F.ok.frenTus=0; }); }
