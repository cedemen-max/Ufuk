/* ---------- manzara turları: kısa, hazır rotalar ----------
   yol: [enlem, boylam, deniz seviyesinden metre] noktalarından yumuşak eğri geçer. d: duraklar (yer, etiket yüksekliği, ad, anlatım). Denetim: test/tur_yol.mjs (gerçek arazi) ve t121.py */
const TURLAR=[
 {id:'bogaz',ad:'İstanbul Boğazı',en:'the Bosphorus',alt:'Köprüler, kuleler ve Karadeniz',ucak:'deniz',hv:'LTFM',tod:'gun',v:62,
  yol:[[40.986,28.989,400],[41.006,28.994,360],[41.0200,28.9935,330],[41.0320,29.0040,320],[41.0400,29.0190,330],[41.0465,29.0350,330],[41.0590,29.0420,330],[41.0720,29.0500,330],[41.0830,29.0610,340],[41.0950,29.0640,340],[41.1100,29.0650,330],[41.1270,29.0700,330],[41.1450,29.0620,340],[41.1620,29.0660,370],[41.1800,29.0850,430],[41.1940,29.1030,470],[41.2080,29.1190,480],[41.2280,29.1400,460]],
  d:[[41.0086,28.9802,90,'Ayasofya',"Solunuzda tarihi yarımada. Ayasofya'nın kubbesi neredeyse on beş yüzyıldır burada.",'On your left is the old city. The dome of Hagia Sophia has stood here for almost fifteen centuries.'],
     [41.0256,28.9742,90,'Galata Kulesi',"Haliç'in karşısında Galata Kulesi. Cenevizliler on dördüncü yüzyılda yaptı.",'Across the Golden Horn is Galata Tower, built by the Genoese in the fourteenth century.'],
     [41.0211,29.0041,60,'Kız Kulesi',"Sağınızda, denizin ortasında Kız Kulesi. Asya kıyısı hemen arkasında başlıyor.","On your right, in the middle of the water, is the Maiden's Tower. Asia begins just behind it."],
     [41.0391,29.0003,70,'Dolmabahçe Sarayı','Solda, kıyı boyunca uzanan Dolmabahçe Sarayı. Osmanlı padişahlarının son saraylarından.','On the left, along the shore, is Dolmabahçe Palace, home of the last Ottoman sultans.'],
     [41.0455,29.0340,190,'15 Temmuz Şehitler Köprüsü','Altımızda Boğaz\'ın ilk köprüsü. 1973\'te iki kıtayı birbirine bağladı.','Below us is the first Bosphorus bridge. It joined two continents in 1973.'],
     [41.0847,29.0564,100,'Rumeli Hisarı',"Solda Rumeli Hisarı. Fatih Sultan Mehmet 1452'de birkaç ayda yaptırdı.",'On the left is Rumeli Fortress, built in just a few months in 1452.'],
     [41.0911,29.0613,190,'Fatih Sultan Mehmet Köprüsü','İkinci köprüye geldik. Bu nokta Boğaz\'ın en dar yerlerinden biri.','Here is the second bridge, at one of the narrowest points of the strait.'],
     [41.2028,29.1117,340,'Yavuz Sultan Selim Köprüsü','Önümüzde üçüncü köprü. Kuleleri 320 metreyi geçiyor, arkasında Karadeniz başlıyor.','Ahead is the third bridge. Its towers rise above 320 metres, and the Black Sea begins behind it.']]},
 {id:'kapadokya',ad:'Kapadokya',en:'Cappadocia',alt:'Sıcak hava balonları ve peri bacaları',ucak:'egitim',hv:'LTAZ',tod:'gun',v:50,balon:[38.650,34.838,1],
  yol:[[38.604,34.788,1660],[38.6215,34.8080,1620],[38.6350,34.8180,1600],[38.6480,34.8210,1560],[38.6600,34.8270,1520],[38.6700,34.8370,1500],[38.6830,34.8500,1450],[38.6980,34.8530,1400],[38.7110,34.8620,1380],[38.7130,34.8820,1400],[38.7010,34.8980,1440],[38.6840,34.9040,1500],[38.6660,34.9020,1540],[38.6480,34.8980,1560],[38.6340,34.8960,1560],[38.6240,34.9000,1580]],
  d:[[38.6306,34.8056,60,'Uçhisar Kalesi','Solda Uçhisar Kalesi. Tek bir kayaya oyulmuş ve bölgenin en yüksek noktalarından.','On the left is Uçhisar Castle, carved into a single rock, one of the highest points around.'],
     [38.6431,34.8289,50,'Göreme','Sağınızda Göreme. Peri bacalarını volkan külü, rüzgâr ve yağmur biçimlendirdi.','On your right is Göreme. Volcanic ash, wind and rain shaped these fairy chimneys.'],
     [38.6583,34.8183,40,'Aşk Vadisi','Solda Aşk Vadisi. Buradaki kaya sütunları 30 metreyi buluyor.','On the left is Love Valley, where the rock pillars reach about 30 metres.'],
     [38.6775,34.8553,40,'Paşabağ','Paşabağ\'a geldik. Bazı bacaların tepesinde birden çok kaya şapkası var.','This is Paşabağ. Some of the chimneys here wear more than one stone cap.'],
     [38.7180,34.8480,40,'Avanos ve Kızılırmak',"Solda Avanos. İçinden Türkiye'nin en uzun nehri Kızılırmak geçiyor.",'On the left is Avanos. The Kızılırmak, the longest river in Turkey, runs through it.'],
     [38.6310,34.9130,50,'Ürgüp','Solda Ürgüp. Açık havada ufukta Erciyes Dağı da görünür.','On the left is Ürgüp. On a clear day you can see Mount Erciyes on the horizon.']]},
 {id:'alpler',ad:'Alpler ve Matterhorn',en:'the Alps',alt:'Buzullar ve 4 bin metrelik zirveler',ucak:'planor',hv:'LSGS',tod:'gun',v:38,
  yol:[[46.048,7.770,3450],[46.034,7.755,3500],[46.018,7.730,3650],[46.003,7.703,3850],[45.990,7.683,3980],[45.977,7.684,4020],[45.968,7.702,4000],[45.967,7.728,3950],[45.968,7.752,3900],[45.971,7.775,3850],[45.971,7.800,3850],[45.967,7.825,3950],[45.968,7.846,4050]],
  d:[[46.0207,7.7491,60,'Zermatt','Altımızda Zermatt. Benzinli arabaların girmediği bir dağ kasabası.','Below us is Zermatt, a mountain town closed to petrol cars.'],
     [45.9766,7.6585,60,'Matterhorn','Sağınızda Matterhorn, 4478 metre. Zirvesine ilk kez 1865\'te çıkıldı.','On your right is the Matterhorn, 4478 metres high. It was first climbed in 1865.'],
     [45.9833,7.7844,60,'Gornergrat','Solda Gornergrat. Buraya 1898\'den beri dişli tren çıkıyor.','On the left is Gornergrat. A cog railway has climbed up here since 1898.'],
     [45.9640,7.8000,60,'Gorner Buzulu','Sağda Gorner Buzulu. Alplerin en büyük buzul sistemlerinden biri.','On the right is the Gorner Glacier, one of the largest glacier systems in the Alps.'],
     [45.9369,7.8668,60,'Monte Rosa','Sağda Monte Rosa. En yüksek noktası 4634 metreyle İsviçre\'nin zirvesi.','On the right is Monte Rosa. At 4634 metres its summit is the highest point in Switzerland.']]},
 {id:'paris',ad:'Paris',en:'Paris',alt:'Akşamüstü Eyfel ve Seine kıyısı',ucak:'helikopter',hv:'LFPB',tod:'aksam',v:42,
  yol:[[48.8860,2.2480,420],[48.8820,2.2650,400],[48.8775,2.2830,380],[48.8705,2.2890,360],[48.8630,2.2850,340],[48.8560,2.2860,320],[48.8515,2.2950,320],[48.8530,2.3060,320],[48.8590,2.3160,320],[48.8630,2.3270,310],[48.8590,2.3400,310],[48.8545,2.3530,310],[48.8570,2.3660,330],[48.8660,2.3690,350],[48.8760,2.3620,370],[48.8840,2.3530,380],[48.8930,2.3480,380]],
  d:[[48.8738,2.2950,70,'Zafer Takı','Önümüzde Zafer Takı. On iki cadde bu meydanda buluşuyor.','Ahead is the Arc de Triomphe. Twelve avenues meet at this square.'],
     [48.8583,2.2945,345,'Eyfel Kulesi','İşte Eyfel Kulesi. 1889 Dünya Fuarı için yapıldı, antenleriyle 330 metre.','Here is the Eiffel Tower. It was built for the 1889 World Fair and is 330 metres tall.'],
     [48.8550,2.3126,120,'Invalides','Altın kubbeli yapı Invalides. Napolyon\'un mezarı kubbenin altında.','The golden dome is Les Invalides. Napoleon is buried beneath it.'],
     [48.8606,2.3376,60,'Louvre','Altımızda Louvre. Dünyanın en çok gezilen müzesi, eskiden kral sarayıydı.','Below us is the Louvre, the most visited museum in the world and once a royal palace.'],
     [48.8530,2.3499,110,'Notre-Dame',"Seine'in ortasındaki adada Notre-Dame. Yangından sonra 2024'te yeniden açıldı.",'On the island in the Seine is Notre-Dame. It reopened in 2024 after the fire.'],
     [48.8867,2.3431,110,'Sacré-Cœur','Solda, Montmartre tepesinde beyaz Sacré-Cœur Bazilikası.','On the left, on the hill of Montmartre, is the white basilica of Sacré-Cœur.']]},
 {id:'newyork',ad:'New York',en:'New York',alt:'Gökdelenler, köprüler ve Central Park',ucak:'helikopter',hv:'KLGA',tod:'gun',v:52,
  yol:[[40.6620,-74.0560,420],[40.6740,-74.0480,400],[40.6860,-74.0370,380],[40.6955,-74.0250,380],[40.6990,-74.0110,380],[40.7035,-73.9960,380],[40.7100,-73.9800,400],[40.7230,-73.9690,430],[40.7370,-73.9660,450],[40.7500,-73.9610,470],[40.7620,-73.9520,480],[40.7730,-73.9500,500],[40.7800,-73.9580,520],[40.7790,-73.9710,540],[40.7720,-73.9840,540],[40.7630,-74.0000,520],[40.7480,-74.0120,500],[40.7300,-74.0200,480]],
  d:[[40.6892,-74.0445,110,'Özgürlük Heykeli','Solda Özgürlük Heykeli. Fransa\'nın armağanı, 1886\'dan beri limanı bekliyor.','On the left is the Statue of Liberty, a gift from France that has guarded the harbour since 1886.'],
     [40.7130,-74.0132,560,'One World Trade Center','Önümüzde One World Trade Center. 541 metreyle ülkenin en yüksek binası.','Ahead is One World Trade Center. At 541 metres it is the tallest building in the country.'],
     [40.7061,-73.9969,100,'Brooklyn Köprüsü','Altımızda Brooklyn Köprüsü. 1883\'te açıldığında dünyanın en uzun asma köprüsüydü.','Below is the Brooklyn Bridge. When it opened in 1883 it was the longest suspension bridge in the world.'],
     [40.7484,-73.9857,460,'Empire State','Solda Empire State. 1931\'de bitti ve kırk yıla yakın dünyanın en yüksek binası kaldı.','On the left is the Empire State Building. Finished in 1931, it was the tallest in the world for nearly forty years.'],
     [40.7516,-73.9755,330,'Chrysler Binası','Sivri çelik tepesiyle Chrysler Binası da hemen solda.','The Chrysler Building, with its pointed steel crown, is just to the left.'],
     [40.7740,-73.9708,40,'Central Park','Şimdi Central Park\'ın üstündeyiz. Gökdelenlerin ortasında dört kilometrelik bir park.','We are now above Central Park, four kilometres of green among the skyscrapers.']]},
 {id:'kanyon',ad:'Büyük Kanyon',en:'the Grand Canyon',alt:'Kanyonun içinden Colorado Nehri',ucak:'akrobasi',hv:'KGCN',tod:'gun',v:66,
  yol:[[36.018,-112.130,2520],[36.042,-112.122,2480],[36.064,-112.112,2380],[36.082,-112.100,2200],[36.096,-112.082,2050],[36.100,-112.058,1950],[36.092,-112.030,1900],[36.078,-112.000,1900],[36.062,-111.970,1950],[36.050,-111.940,2000],[36.050,-111.905,2100],[36.054,-111.870,2250],[36.052,-111.838,2400],[36.053,-111.815,2450]],
  d:[[36.0544,-112.1401,40,'Grand Canyon Village','Solda kanyonun kenarındaki köy. Birazdan yer altımızdan bir anda açılacak.','On the left is the village on the rim. In a moment the ground will suddenly fall away.'],
     [36.0617,-112.1077,40,'Mather Noktası','İşte Büyük Kanyon. Buradan dibine yaklaşık bir buçuk kilometre var.','Here is the Grand Canyon. It is about one and a half kilometres down to the bottom.'],
     [36.1000,-112.0920,40,'Colorado Nehri','Aşağıda Colorado Nehri. Kanyonu milyonlarca yılda oydu.','Down there is the Colorado River. It carved the canyon over millions of years.'],
     [36.0867,-111.9619,40,'Vişnu Tapınağı','Soldaki sivri tepe, Vişnu Tapınağı adı verilen bir kaya. Katmanları yüz milyonlarca yıllık.','The pointed peak on the left is a rock called Vishnu Temple. Its layers are hundreds of millions of years old.'],
     [36.0439,-111.8261,50,'Desert View','Sağda, kenarda Desert View Gözetleme Kulesi. Buradan sonra kanyon kuzeye dönüyor.','On the right, on the rim, is the Desert View Watchtower. From here the canyon turns north.']]}];
/* noktalardan geçen yumuşak yol: ~60 m aralıklı [lat, lon, alt, başından uzaklık] (radyan ve metre) */
function turYol(T){
  if (T.P) return T.P; const Y=T.yol, D=Math.PI/180, k=Math.cos(Y[0][0]*D), P=[]; let s=0; const q=(a,b,c,d,t)=>.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t*t*t);
  for (let i=0;i<Y.length-1;i++) { const A=Y[Math.max(0,i-1)],B=Y[i],E=Y[i+1],G=Y[Math.min(Y.length-1,i+2)], n=Math.max(4,Math.round(Math.hypot(E[0]-B[0],(E[1]-B[1])*k)*111195/60)); for (let j=i?1:0;j<=n;j++) { const t=j/n, p=[0,1,2].map(c=>q(A[c],B[c],E[c],G[c],t)), o=P[P.length-1], r=[p[0]*D,p[1]*D,p[2],0]; if (o) s+=6371000*Math.hypot(r[0]-o[0],(r[1]-o[1])*Math.cos(r[0])); r[3]=s; P.push(r); } }
  T.P=P; T.L=s; T.D=T.d.map(d=>{ let e=1e9, ss=0; for (const p of P) { const m=6371000*Math.hypot(d[0]*D-p[0],(d[1]*D-p[1])*Math.cos(p[0])); if (m<e) { e=m; ss=p[3]; } } return {lat:d[0]*D,lon:d[1]*D,boy:d[2],ad:d[3],tr:d[4],en:d[5],s:ss,yan:e}; }); return P;
}
/*TUR_VERI_SON*/

/* ---------- turun uçuşu ----------
   F.tur={T,s,f}: s yoldaki yer (m), f anlatılan duraklar. Otopilot yolu izler; kumandayı alan oyuncu istediği yere gider, otopilot açılınca tur kaldığı yerden sürer. Tur sürerken gün zamanı ve hava turunkidir (opt geçici değişir, kaydedilmez: optYaz). */
const TUR={eski:null,lab:null,bal:null,yuk:0};
const optYaz=()=>store.set('opt',{...opt,...(TUR.eski||{})});
const turDk=T=>{ turYol(T); return Math.round(T.L/T.v/60); };
function turNokta(T,s){ const P=turYol(T); s=clamp(s,0,T.L); let a=0,b=P.length-1; while (b-a>1) { const m=(a+b)>>1; if (P[m][3]<=s) a=m; else b=m; } const p=P[a],q=P[b],t=(s-p[3])/Math.max(1,q[3]-p[3]); return {lat:lerp(p[0],q[0],t),lon:lerp(p[1],q[1],t),alt:lerp(p[2],q[2],t),hdg:course({lat:p[0],lon:p[1]},{lat:q[0],lon:q[1]})}; }
/* seçim listesi: her turun küçük resmi kendi rotasıdır */
function turListe(){
  $('turlarL').innerHTML=TURLAR.map(T=>{ const P=turYol(T), k=Math.cos(P[0][0]), X=P.map(p=>p[1]*k), Y=P.map(p=>-p[0]), x0=Math.min(...X), y0=Math.min(...Y), e=Math.max(Math.max(...X)-x0,Math.max(...Y)-y0), ox=(1-(Math.max(...X)-x0)/e)/2, oy=(1-(Math.max(...Y)-y0)/e)/2, q=(x,y)=>[(8+48*((x-x0)/e+ox)).toFixed(1),(8+48*((y-y0)/e+oy)).toFixed(1)];
    return `<button data-t="${T.id}"><svg viewBox="0 0 64 64" aria-hidden="true"><polyline points="${P.filter((p,i)=>i%6===0||i===P.length-1).map(p=>q(p[1]*k,-p[0]).join()).join(' ')}"/>${T.D.map(d=>{ const n=turNokta(T,d.s), c=q(n.lon*k,-n.lat); return `<circle cx="${c[0]}" cy="${c[1]}" r="3"/>`; }).join('')}</svg><span><b>${esc(T.ad)}</b>${esc(T.alt)}<small>${turDk(T)} dakika, ${T.d.length} durak, ${esc(PLANES.find(p=>p.id===T.ucak).name.toLocaleLowerCase('tr'))}</small></span></button>`; }).join('');
}
async function turBasla(id){
  const T=TURLAR.find(t=>t.id===id), a=byCode.get(T.hv), P=PLANES.find(p=>p.id===T.ucak); if (busy||!ready||!a) return; turYol(T); if (F) goHome();
  closeSheets(); SES.n1=0; sesAc(); if (opt.ctl==='egim') egimIste(); TUR.eski={tod:opt.tod,hava:opt.hava}; opt.tod=T.tod; opt.hava='0';
  const n=turNokta(T,0), me=F; try { await startFlight(a,null,P,'hava',{lat:n.lat,lon:n.lon,hdg:n.hdg,gs:0,alt:n.alt,v:T.v,thr:.5},T); } catch (e) { console.error(e); } if (F===me||!F) turSil();
}
/* startFlight içinden, uçuş kurulunca */
function turKur(T){
  F.tur={T,s:0,f:new Set()}; F.auto=true; F.free=true; F.alt=T.yol[0][2]; F.v=T.v; F.gp=F.gc=F.tk?0:1; $('pF').textContent=T.ad; $('pT').textContent='';
  if (!TUR.lab) { TUR.lab=scene.primitives.add(new C.LabelCollection({scene})); } TUR.lab.removeAll();
  T.D.forEach((d,i)=>{ d.l=TUR.lab.add({position:v3(d,d.boy+hOff(d)),text:d.ad,font:'600 15px Barlow, Arial, sans-serif',fillColor:C.Color.WHITE,outlineColor:C.Color.fromCssColorString('#04121e'),outlineWidth:4,style:C.LabelStyle.FILL_AND_OUTLINE,pixelOffset:new C.Cartesian2(0,-6),horizontalOrigin:C.HorizontalOrigin.CENTER,verticalOrigin:C.VerticalOrigin.BOTTOM,disableDepthTestDistance:Infinity,show:false}); d.z=undefined; d.no=i; });
  if (T.balon) turBalon(T).catch(e=>console.warn('balon',e)); paintHud(); toast(`${T.ad} turu başladı. Yaklaşık ${turDk(T)} dakika.`,4200);
}
function turSil(){ TUR.yuk++; if (TUR.lab) TUR.lab.removeAll(); if (TUR.bal) { TUR.bal.forEach(b=>scene.primitives.remove(b.m)); TUR.bal=null; } if (TUR.eski) { Object.assign(opt,TUR.eski); TUR.eski=TUR.ger=null; NIGHT.t=0; } if (F) F.tur=null; zorSil(); gorSil(); gemSil(); akrSil(); balSil(); }
/* yolda en yakın yer: geriye gitmez, ileride en çok 4 km arar */
function turIlerle(){ const R=F.tur, P=R.T.P; let e=1e12, s=R.s; for (const p of P) { if (p[3]<R.s-60||p[3]>R.s+4000) continue; const x=(p[1]-F.lon)*Math.cos(p[0]), y=p[0]-F.lat, d=x*x+y*y; if (d<e) { e=d; s=p[3]; } } R.yan=Math.sqrt(e)*RE; if (R.yan<2500) R.s=Math.max(R.s,s); }
function turPilot(dt,o){
  const P=F.P, R=F.tur, T=R.T, v=Math.max(F.v,8); if ((R.t=(R.t||0)-dt)<0) { R.t=.25; turIlerle(); let g=-1e9; for (const s of [0,6,14,24,36]) { const h=elevAt(turNokta(T,R.s+v*s),11); if (h!==undefined) g=Math.max(g,h); } R.zem=g; }
  const n=turNokta(T,R.s+v*(R.yan>800?14:6)+60), son=R.s>T.L-v*8, e=wrap(rzBas(son?T.P&&turNokta(T,T.L).hdg:course(F,n))-F.hdg), lim=Math.min(P.bank,28)*D2R; o.roll=clamp(e*1.9,-lim,lim); o.v=Math.min(T.v,P.cruise); F.left=Math.max(0,T.L-R.s);
  const alt=Math.max(turNokta(T,R.s+v*5).alt,R.zem+140,F.gs+120), vs=clamp((alt-F.alt)*.12,-Math.max(P.climb*.7,v*.07),P.climb); if (P.heli) { o.gam=null; o.vs=vs; } else o.gam=Math.asin(clamp(vs/v,-.2,.3)); return o;
}
/* kamera sıradaki durağa döner; oyuncu kendisi çevirirse karışmaz */
function turYaw(){ const R=F&&F.tur, d=R?R.bak:F&&F.gez&&F.auto&&!F.to?F.gez:null; if (!d||view.mode!==0&&view.mode!==1&&view.mode!==5) return 0; const u=dist(F,d); if (u>7000||u<150) return 0; const a=wrap(course(F,d)-view.hdg); return Math.abs(a)>1.9?0:clamp(a*.75,-1.05,1.05)*(1-smooth(4200,7000,u))*smooth(150,500,u); }
/* yüksek zirve ve kuleler kadrajın üstünde kalmasın */
function turPit(){ if (F&&F.gez&&F.auto&&!F.to&&view.mode===0) return .16; const R=F&&F.tur, d=R&&R.bak; if (!d||d.z===undefined||view.mode!==0&&view.mode!==1&&view.mode!==5) return 0; const u=dist(F,d); if (u>7000||u<400) return 0; const a=clamp(Math.atan2(d.z+d.boy-F.alt,u),0,.3)*(1-smooth(4200,7000,u)); return view.mode===0?-a:a*.7; }
function turTick(dt){
  const R=F&&F.tur; if (!R) return; const T=R.T; if (!F.auto) turIlerle(); if (TUR.bal) for (const b of TUR.bal) b.sur(dt);
  if ((R.ht=(R.ht||0)-dt)>0) return; R.ht=.3; let sir=null, enY=null;
  for (const d of T.D) { const u=dist(F,d); if (d.l) { const h=elevAt(d,12); if (h!==undefined&&h!==d.z) { d.z=h; d.l.position=v3(d,h+d.boy+hOff(d)); } d.l.show=opt.lab==='1'&&u<9000&&(R.f.has(d.no)?u<3500:true)&&view.mode!==8; }
    if (!R.f.has(d.no)) { if (F.auto?R.s>d.s-Math.max(1500,d.yan+400)&&R.s<d.s+1200:u<Math.max(1500,Math.min(3200,d.yan+900))) { R.f.add(d.no); R.bak=d; if (opt.tel==='0') toast(d.ad,3500); else telSoyle('tur',{m:telDil()==='en'?d.en:d.tr},30); } else if (R.s>d.s+1200&&F.auto) R.f.add(d.no); else if (!sir) sir=d; }
    if (R.f.has(d.no)&&(!enY||u<enY[0])) enY=[u,d]; }
  if (enY&&(!R.bak||dist(F,R.bak)>4500)) R.bak=enY[1]; R.sir=sir;
  if (R.s>T.L-60&&!F.over) turBitti();
}
function turHud(){ const R=F.tur, d=R.sir, f=clamp(R.s/R.T.L,0,1); $('pD').textContent=d?`${d.ad}, ${km(dist(F,d))}`:'Tur bitiyor'; $('track').firstElementChild.style.width=f*100+'%'; $('track').lastElementChild.style.left=f*100+'%'; const b=$('bSkip'); b.firstChild.textContent='Sonraki'; b.lastChild.textContent='durak'; b.hidden=!d||!F.auto||d.s-R.s<2600; }
function turAtla(){ const R=F.tur, d=R.sir, me=F; if (!d) return; $('fade').style.opacity=1; setTimeout(()=>{ if (F===me&&F.tur===R) { R.s=Math.max(R.s,d.s-1700); const n=turNokta(R.T,R.s); Object.assign(F,{lat:n.lat,lon:n.lon,alt:n.alt,hdg:n.hdg,roll:0,gam:0,v:R.T.v,gNow:undefined}); view.hdg=F.hdg; nearT=0; } setTimeout(()=>{ $('fade').style.opacity=0; },500); },380); }
function turBitti(){
  const T=F.tur.T, a=F.from; F.paused=true; F.tur.son=1; F.defTur=T.id;
  card('Tur bitti',`${T.ad} turunu tamamladın.`,[['Uçulan yol',km(F.dist)],['Süre',eta(F.t)]],[['Başka tur seç',()=>{ goHome(); turListe(); openSheet('turlar'); turSekme('tur'); }],['Serbest uçmaya devam et',()=>{ const me=F; turSil(); F.paused=false; $('pF').textContent=a.code; $('pT').textContent='Serbest'; setAuto(false); if (F===me) F.thr=Math.max(F.thr,.45); paintHud(); }],[`${cityOf(a).split(/[,(]/)[0]} havaalanına in`,()=>{ const me=F; turSil(); F.paused=false; turIn(me,a); }],['Ana ekran',goHome]]);
}
async function turIn(me,a){ me.org={lat:me.lat,lon:me.lon}; me.to=a; me.free=false; me.total=Math.max(1000,dist(me,a)); me.auto=true; me.phase='nav'; $('pF').textContent='Tur'; $('pT').textContent=a.code; setPlan(); paintHud(); toast('Otopilot inişe gidiyor'); try { const J=await apInfo(a); if (F===me) { runwayLayer(J); if (me.phase!=='final'&&!me.ground) setPlan(); } } catch {} }
/* Kapadokya balonları: kodla çizilir, dört parça halinde yavaşça yükselip alçalır */
function turBalonGeo(R){
  const p=[],n=[],z=[],t=[],i=[]; const H=14, K=14, r=[[8.6,0],[8.6,.34],[8.2,.62],[7.2,.86],[5.4,.97],[0,1]]; const pr=[[2,-1.4],[4,.2],[6.4,2.6],[8.4,5.6],[9.3,9],[9,12.4],[7.4,15.4],[4.6,17.6],[1.6,18.6],[0,18.7]], renk=[[214,58,44],[240,178,42],[42,104,176],[238,236,228],[34,140,122],[156,58,132],[232,112,38]], a=renk[R()*7|0], b=renk[R()*7|0], tip=R()*3|0;
  const dort=(A,B,C2,D2,N,c)=>{ const o=p.length/3; for (const q of [A,B,C2,D2]) p.push(...q); for (const q of N) n.push(...q); for (let k=0;k<4;k++) { z.push(20,...c); t.push(0,0); } i.push(o,o+1,o+2,o,o+2,o+3); };
  for (let k=0;k<K;k++) for (let j=0;j<pr.length-1;j++) { const f=x=>x/K*2*Math.PI, [r0,y0]=pr[j],[r1,y1]=pr[j+1], P=(r,y,g)=>[r*Math.cos(g),y+9,r*Math.sin(g)], l=Math.hypot(r1-r0,y1-y0), N=g=>[(y1-y0)/l*Math.cos(g),-(r1-r0)/l,(y1-y0)/l*Math.sin(g)], g0=f(k), g1=f(k+1), c=(tip===0?k%2:tip===1?(j+k)%2:j>2&&j<6)?a:b; dort(P(r0,y0,g0),P(r1,y1,g0),P(r1,y1,g1),P(r0,y0,g1),[N(g0),N(g0),N(g1),N(g1)],c); }
  const S=1.1; for (const [x,q] of [[1,0],[0,1],[-1,0],[0,-1]]) { const u=[-q,x]; dort([x*S-u[0]*S,0,q*S-u[1]*S],[x*S+u[0]*S,0,q*S+u[1]*S],[x*S+u[0]*S,1.5,q*S+u[1]*S],[x*S-u[0]*S,1.5,q*S-u[1]*S],Array(4).fill([x,0,q]),[112,74,42]); }
  for (const x of [-1,1]) for (const q of [-1,1]) dort([x,1.5,q],[x+.12,1.5,q],[x*1.9+.12,7.8,q*1.9],[x*1.9,7.8,q*1.9],Array(4).fill([x*.7,0,q*.7]),[60,60,60]);
  return {p:new Float32Array(p),n:new Float32Array(n),z:new Uint8Array(z),t:new Float32Array(t),i:new Uint32Array(i)};
}
async function turBalon(T){
  const id=++TUR.yuk, [la,lo]=T.balon, me=F, a={lat:la*D2R,lon:lo*D2R}, I={a}, P=turYol(T).map(p=>toM(a,{lat:p[0],lon:p[1]}).concat(p[2])); let s=20261; const R=()=>(s=s*16807%2147483647)/2147483647, G=[[],[],[],[]]; await ELEV.hazir;
  for (let k=0,d=0;k<44&&d<400;d++) { const c=P[Math.round(P.length*(.06+R()*.42))], g=R()*6.28, m=260+R()*520, yk=k%5<3, x=yk?c[0]+m*Math.cos(g):(R()-.45)*5200, y=yk?c[1]+m*Math.sin(g):(R()-.5)*6400, q=frM(a,[x,y]); let h; try { h=await elevAsync(q); } catch { continue; } if (id!==TUR.yuk||F!==me) return; const z=h+20+(yk?.35+R()*.65:R()**1.6)*330; if (P.some(p=>Math.hypot(p[0]-x,p[1]-y)<170&&Math.abs(p[2]-z)<190)) continue; G[k%4].push({g:turBalonGeo(R),x,y,h:z,u:R()*6.28,r:0}); k++; }
  const O={x:0,y:0,h:1200}, B=[]; for (const L of G) { if (!L.length) continue; const {m,sh}=await mdModel(L,O,I); if (id!==TUR.yuk||F!==me) { m.destroy(); return; } scene.primitives.add(m); const w=.05+R()*.04, f=R()*6; let t=0; B.push({m,sh,L,sur(dt){ t+=dt; m.modelMatrix=mdMat(I,[t*.9,t*.5],O.h+Math.sin(t*w+f)*11,0,0); if (sh) sh.setUniform('u_g',NIGHT.d); }}); } TUR.bal=B;
}
