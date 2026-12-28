/* ---------- dünya turu: dünyayı etap etap dolaşma ----------
   Oyuncuya ayrı 'ufuk.dunyatur': {t0, bas, yer, yon: 1 doğu / -1 batı, w: dolaşılan boylam (derece, işaretli), L:[{a,b,p,d,s,t}], bit}. Etap yalnız bu ekrandan başlayan uçuştur (F.dt); defYaz inişi dtInis'e bildirir.
   Tur, başlanan havaalanına dönünce ve dolaşılan boylam tam bir çevrim olunca biter. Puan ve rütbe yok. */
const DT={bek:0,no:0,ac:0}, DT_YER='IST AYT ATH FCO CDG LHR MAD LIS KEF OSL CAI TUN RAK ADD NBO ZNZ JNB CPT SEZ MRU MLE DXB DOH MCT TBS GYD TAS ALA DEL BOM CMB KTM BKK HKT HAN SGN SIN KUL DPS HKG TPE PEK ICN HND KIX CTS MNL PER DRW CNS SYD MEL AKL ZQN NAN PPT HNL ANC YVR SFO LAX LAS DEN ORD JFK YUL YYZ MIA HAV MEX CUN PTY BOG UIO LIM CUZ SCL EZE GIG GRU ACC DSS SID PDL FNC TOS'.split(' ');
const DT_AD={FCO:'Roma',LHR:'Londra',LIS:'Lizbon',KEF:'Reykjavik',CAI:'Kahire',TUN:'Tunus',RAK:'Marakeş',ZNZ:'Zanzibar',SEZ:'Seyşeller',MRU:'Mauritius',MLE:'Maldivler',MCT:'Maskat',TBS:'Tiflis',GYD:'Bakü',TAS:'Taşkent',ALA:'Almatı',DEL:'Yeni Delhi',CMB:'Kolombo',KTM:'Katmandu',SGN:'Ho Chi Minh',SIN:'Singapur',KUL:'Kuala Lumpur',DPS:'Bali',TPE:'Taipei',PEK:'Pekin',ICN:'Seul',PER:'Perth',SYD:'Sidney',MEL:'Melbourne',NAN:'Fiji',PPT:'Tahiti',ORD:'Şikago',YUL:'Montreal',HAV:'Havana',MEX:'Meksiko',CUN:'Cancun',PTY:'Panama',GIG:'Rio de Janeiro',GRU:'Sao Paulo',ACC:'Akra',SID:'Yeşil Burun Adaları',PDL:'Azorlar',FNC:'Madeira'};
const dtOku=()=>{ const D=store.get('dunyatur',null); return D&&Array.isArray(D.L)&&byCode.get(D.yer)&&byCode.get(D.bas)?D:null; }, dtYaz=D=>store.set('dunyatur',D), dtSehir=a=>a&&DT_AD[a.code]||telSehir(a), dtOran=D=>clamp(D.w*D.yon/360,0,1);
const dtDer=(a,b)=>wrap(b.lon-a.lon)*R2D;
/* sıradaki durak önerileri: seçilen yönde yakın, orta ve uzak birer şehir; tur sonuna yaklaşınca önce ev */
function dtOneri(D){
  const a=byCode.get(D.yer), ev=byCode.get(D.bas), G=new Set(D.L.map(e=>e.b)), kal=360-D.w*D.yon, A=[...new Set(DT_YER.map(c=>byCode.get(c)))].filter(b=>b&&b!==a&&b!==ev&&!G.has(b.icao)).map(b=>({b,d:dist(a,b),l:dtDer(a,b)*D.yon})).filter(q=>q.l>6&&q.l<125&&q.l<kal-4&&q.d>5e5&&q.d<1.15e7).sort((p,q)=>p.d-q.d), S=[];
  if (kal<125&&D.L.length&&ev!==a) S.push({b:ev,d:dist(a,ev),ev:1}); const kova=[q=>q.d<2.8e6,q=>q.d>=2.8e6&&q.d<5.5e6,q=>q.d>=5.5e6].map(f=>A.filter(f)); for (let k=0;S.length<4&&k<4;k++) for (const K of kova) if (K.length>k&&S.length<4) S.push(K[(DT.no+k)%K.length]); return [...new Set(S)].sort((p,q)=>(q.ev||0)-(p.ev||0)||p.d-q.d);
}
/* defYaz'dan: b inilen havaalanı (yoksa null), k defter satırı */
function dtInis(me,k,a,b){
  const D=dtOku(); if (!me.dt||!D||D.bit) return; if (!b||b.icao===D.yer||a.icao!==D.yer) { me.dtS=b?null:'Havaalanı dışına indin, etap sayılmadı'; return; }
  D.w+=dtDer(a,b); D.yer=b.icao; D.L.push({a:a.icao,b:b.icao,p:k.p,d:k.d,s:k.s,t:k.t}); if (b.icao===D.bas&&Math.round(D.w*D.yon/360)>=1) D.bit=k.t; dtYaz(D); DT.no=0; me.dtS=D.bit?'Dünyayı dolaştın!':`${D.L.length}. etap tamam, %${n0(dtOran(D)*100)}`;
}
const dtSatir=()=>F&&F.dt&&F.dtS?[['Dünya turu',F.dtS]]:[], dtTus=()=>F&&F.dt?[['Dünya turuna dön',()=>{ goHome(); dtAc(); }]]:[];
function dtAc(){ openSheet('turlar'); TUR.ac=performance.now(); turSekme('dunya'); }
function dtDevam(){ const b=$('dtDevam'), D=ready?dtOku():null, v=D&&!D.bit&&D.L.length&&$('devam').hidden&&!sel.plane.uzay; b.hidden=!v; if (v) b.lastElementChild.textContent=`${dtSehir(byCode.get(D.yer))}, ${D.L.length+1}. etap`; }
function dtCiz(){
  const D=dtOku(), e=$('turlarL'), P=sel.plane.uzay?PLANES[0]:sel.plane, S=(k,v)=>`<div><dt>${k}</dt><dd>${v}</dd></div>`, sat=(k,v)=>{ const s=dtSehir(k), u=country(k.cc); return esc(s)+(v&&u!==s?`, ${esc(u)}`:''); };
  $('turP').textContent=!D?'Dünyayı etap etap dolaş. Her uçuş son indiğin yerden başlar, bir sonraki etabı istediğin gün uçabilirsin.':D.bit?'Başladığın yere döndün. Bütün dünyayı dolaştın.':`Hep ${D.yon>0?'doğuya':'batıya'} git, başladığın yere dönünce tur tamamlanır (${dtSehir(byCode.get(D.bas))}).`;
  if (!D) { const a=sel.from||byCode.get('IST'); e.innerHTML=`<canvas id="dtH" role="img" aria-label="Dünya haritası"></canvas><div class="dt"><p>Başlangıç: <b>${sat(a,1)}</b></p><small>Başka bir yerden başlamak için ana ekranda Nereden bölümünü değiştir.</small><button class="big" data-dt="1">Doğuya doğru başla</button><button class="alt" data-dt="-1">Batıya doğru başla</button></div>`; dtHarita(null,a); return; }
  const U=new Set([D.bas,...D.L.map(q=>q.b)].map(c=>(byCode.get(c)||{}).cc)), yol=D.L.reduce((t,q)=>t+q.d,0), sur=D.L.reduce((t,q)=>t+q.s,0), y=byCode.get(D.yer);
  e.innerHTML=`<canvas id="dtH" role="img" aria-label="Turun haritada"></canvas><div class="dtb" role="img" aria-label="Turun yüzde ${n0(dtOran(D)*100)} kadarı tamam"><i style="width:${dtOran(D)*100}%"></i></div><dl class="do">${S('Tamamlanan','%'+n0(dtOran(D)*100))+S('Etap',D.L.length)+S('Yol',km(yol))+S('Ülke',U.size)+S('Havada',eta(sur))+S('Başlangıç',esc(dtSehir(byCode.get(D.bas))))}</dl>`
    +(D.bit?`<div class="dt"><button class="big" data-dt="yeni">Yeni tura başla</button></div>`:`<h3>Şu an buradasın: ${esc(dtSehir(y))}. Nereye?</h3>${dtOneri(D).map(q=>`<button class="dd" data-dt="git" data-c="${q.b.icao}"><span><b>${q.ev?'Turu bitir: ':''}${sat(q.b,1)}</b><small>${km(q.d)}, gerçek hızda ${eta(q.d/P.cruise)}</small></span><i>Uç</i></button>`).join('')||'<p>Bu yönde önerim yok, aşağıdan kendin seç.</p>'}<div class="dk"><button data-dt="baska">Başka öneriler</button><button data-dt="sec">Kendim seçeyim</button></div><p class="dn">Uçağın: ${esc(P.name)}. Ana ekrandan değiştirebilirsin. Uzun etaplarda Zaman tuşu uçuşu hızlandırır.</p>`)
    +(D.L.length?'<h3>Etapların</h3>'+D.L.map((q,i)=>`<p class="de">${i+1}. ${esc(dtSehir(byCode.get(q.a))||q.a)} → ${esc(dtSehir(byCode.get(q.b))||q.b)}<small>${defTarih(q.t)}. ${esc(defUcak(q.p))}, ${km(q.d)}</small></p>`).reverse().join(''):'')+(D.bit?'':'<div class="dk"><button data-dt="sil">Bu turu bırak</button></div>');
  dtHarita(D,byCode.get(D.bas));
}
/* harita başlangıç noktasından açılır: doğuya giden yol soldan sağa, batıya giden sağdan sola ilerler */
function dtHarita(D,a){
  const c=$('dtH'); if (!c) return; const w=Math.round(c.clientWidth), h=Math.round(w*.4), r=Math.min(3,devicePixelRatio||1); if (!w) return; c.style.height=h+'px'; c.width=w*r; c.height=h*r; const g=c.getContext('2d'); g.scale(r,r); const cx=a.lon*R2D+180-12*(D?D.yon:1), X=lo=>((((lo-cx+180)%360)+360)%360)/360*w, Y=la=>(80-la)/144*h;
  g.fillStyle='#0b2e4a'; g.fillRect(0,0,w,h); if (mImg.complete&&mImg.naturalWidth) { const x=X(-180); for (const k of [x-w,x]) g.drawImage(mImg,k,Y(90),w,180/144*h); } else mImg.addEventListener('load',()=>dtHarita(D,a),{once:true}); g.fillStyle='#04121e38'; g.fillRect(0,0,w,h); if (!D) return dtNokta(g,X,Y,a,'#ffd24a',5);
  g.lineCap=g.lineJoin='round'; for (const [s,e] of [['#04121e90',6],['#ff7a2e',3]]) for (const q of D.L) { const P=defYol(q); g.strokeStyle=s; g.lineWidth=e; g.beginPath(); P.forEach((p,i)=>{ const x=X(p[1]), y=Y(p[0]); i&&Math.abs(x-X(P[i-1][1]))<w/2?g.lineTo(x,y):g.moveTo(x,y); }); g.stroke(); }
  for (const q of D.L) { const b=byCode.get(q.b); if (b) dtNokta(g,X,Y,b,'#fff',2.8); } dtNokta(g,X,Y,a,'#ffd24a',5); if (D.yer!==D.bas) dtNokta(g,X,Y,byCode.get(D.yer),'#3ddc84',5.5);
}
function dtNokta(g,X,Y,a,s,r){ g.fillStyle=s; g.strokeStyle='#04121e'; g.lineWidth=1.5; g.beginPath(); g.arc(X(a.lon*R2D),Y(a.lat*R2D),r,0,7); g.fill(); g.stroke(); }
function dtUc(b){ const D=dtOku(); if (!D||D.bit||!b||b.icao===D.yer||busy) return; if (!ready) { toast('Dünya hâlâ yükleniyor, birazdan dene.'); return; } if (sel.plane.uzay) sel.plane=PLANES[0]; sel.from=byCode.get(D.yer); sel.to=b; closeSheets(); uzAnaKapat(); paintHome(); DT.bek=1; $('fly').click(); }
function dtTik(b){
  const v=b.dataset.dt; if (v==='1'||v==='-1') { const a=sel.from||byCode.get('IST'); dtYaz({t0:Date.now(),bas:a.icao,yer:a.icao,yon:+v,w:0,L:[]}); if (!dtOku()) { toast('Bu tarayıcı kayıt tutmuyor. Gizli sekmede oynuyor olabilirsin.',6000); return; } dtCiz(); $('turlarL').scrollTop=0; }
  else if (v==='git') dtUc(byCode.get(b.dataset.c)); else if (v==='baska') { DT.no++; dtCiz(); } else if (v==='sec') { $('turlar').hidden=true; openSearch('dunya'); }
  else if (v==='sil'&&!b.dataset.e) { b.dataset.e=1; b.textContent='Tur silinsin mi? Yine dokun'; b.classList.add('kir'); } else if (v==='sil'||v==='yeni') { if (v==='yeni') { const D=dtOku(); if (D) { sel.from=byCode.get(D.bas); paintHome(); } } store.set('dunyatur',null); dtCiz(); $('turlarL').scrollTop=0; dtDevam(); }
}
/* startFlight içinden: bu uçuş bir etap mı */
function dtKur(dv){ F.dt=!!(DT.bek||dv&&dv.dt); DT.bek=0; }
addEventListener('resize',()=>{ if ($('dtH')&&!$('turlar').hidden) { const D=dtOku(); dtHarita(D,byCode.get(D?D.bas:'')||sel.from||byCode.get('IST')); } });
