/* ---------- oyuncular ve uçuş defteri ----------
   Şifre yok; oynayan kişi adını yazar ya da listeden seçer. Oyuncular 'ufuk.oyuncular' [{id,ad}], seçili olan 'ufuk.oyuncu'.
   KISISEL anahtarları (app.js) oyuncuya ayrı yazılır; ilk oyuncunun kimliği boştur, cihazdaki eski kayıtlar onun olur.
   Defter satırı: t bitiş zamanı, a kalkış, b iniş (yoksa null ve y:[enlem,boylam]), p uçak, d metre, s saniye, e:1 elle iniş, tur: manzara turu. Puan ve rütbe yok. */
const DEF={sec:-1,dunya:false,yol:[],kut:null,ac:0}, DEF_EN=2000;
const kisiler=()=>{ const L=store.get('oyuncular',[]); return Array.isArray(L)?L:[]; }, kisiAd=()=>(kisiler().find(k=>k.id===KISI.id)||{}).ad||'', defter=()=>{ const L=store.get('defter',[]); return Array.isArray(L)?L:[]; };
const kisiTemiz=s=>s.replace(/[\u0000-\u001f<>]/g,'').trim().replace(/\s+/g,' ').slice(0,16), kisiAyni=(a,b)=>a.toLocaleLowerCase('tr')===b.toLocaleLowerCase('tr');
/* oyuncu değişince kişisel seçimler sayfa yenilenmeden yüklenir */
function kisiSec(id){
  KISI.id=id; store.set('oyuncu',id); DEF.sec=-1; sel.plane=UCAKLAR.find(p=>p.id===store.get('plane','dargovde'))||PLANES[0]; sel.mode=store.get('mode','pist');
  for (const k in LIV) delete LIV[k]; Object.assign(LIV,store.get('renk',{})); Object.assign(HY,HY0,store.get('havayolu',{})); if (HY.on&&!HY.kur) HY.on=false; HY_once=null; hyHam=null;
  Promise.resolve(hyYukle()).then(()=>HY.on?fontHazir():0).then(()=>boyaYenile()).catch(()=>{});
  if (AIR.length) { kisiHava(); uzSec(); paintHome(); ucakOrtala(); }
}
function kisiHava(){ sel.from=byCode.get(store.get('from','LTFM'))||byCode.get('IST'); sel.to=byCode.get(store.get('to','LTAI'))||byCode.get('AYT'); }
function kisiGir(ad){
  ad=kisiTemiz(ad); if (!ad) return false; const L=kisiler(), v=L.find(k=>kisiAyni(k.ad,ad)); let id;
  if (v) id=v.id; else { id=L.length?'k'+Date.now().toString(36):''; L.push({id,ad}); if (!store.set('oyuncular',L)) { toast('Bu tarayıcı kayıt tutmuyor. Gizli sekmede oynuyor olabilirsin.',6000); return false; } try { navigator.storage&&navigator.storage.persist&&navigator.storage.persist().catch(()=>{}); } catch {} }
  kisiSec(id); return true;
}
function kisiSil(){
  const id=KISI.id, L=kisiler().filter(k=>k.id!==id); for (const k of KISISEL) try { localStorage.removeItem('ufuk.'+(id?id+'.':'')+k); } catch {}
  store.set('oyuncular',L); kisiSec(L.length?L[0].id:''); closeSheets(); if (L.length) kisiAc(); else defBoya();
}
/* "Kim uçuyor?" */
function kisiAc(){ const L=kisiler(), e=$('kisiL'); $('kisiB').textContent=L.length?'Kim uçuyor?':'Adın ne?'; $('kisiP').textContent=L.length?'Adına dokun ya da yeni bir ad yaz.':'Uçuşların, derslerin ve seçtiğin uçak kendi adına kaydedilsin. Şifre yok.'+(defter().length||Object.keys(store.get('okul',{})).length?' Bu cihazdaki eski kayıtlar bu ada geçer.':'');
  e.innerHTML=L.map(k=>`<button data-k="${esc(k.id)}" aria-pressed="${k.id===KISI.id}"><i>${esc([...k.ad][0].toLocaleUpperCase('tr'))}</i><span><b>${esc(k.ad)}</b></span></button>`).join(''); $('kisiAd').value=''; $('kisiAd').placeholder=L.length?'Yeni oyuncunun adı':'Adını yaz'; openSheet('kisiS'); DEF.ac=performance.now(); }
/* açılışta: hiç ad yoksa bir kez, birden çok oyuncu varsa her seferinde sorulur */
function kisiSor(){ const n=kisiler().length; if (n>1||!n&&!store.get('oyuncuGec',0)) kisiAc(); defBoya(); }

/* ---------- kayıt ---------- */
function defYaz(){
  const me=F; if (!me||me.ok||me.zor||me.gemi||me.akr||me.bal||me.uzay||me.def||!(me.landed&&me.ground||me.defTur)) return; const d=me.dist-(me.def0||0), s=me.t-(me.defT||0), a=me.defA||me.from; if (!a||d<500) return;
  const yk=x=>x&&dist(x,me)<8000, b=me.landed&&me.ground?yk(me.to)?me.to:yk(a)?a:(nearAir(me,6)[0]||[])[1]||null:null; const k={t:Date.now(),a:a.icao,b:b?b.icao:null,p:me.P.id,d:Math.round(d),s:Math.round(s)};
  if (!b) k.y=[+(me.lat*R2D).toFixed(3),+(me.lon*R2D).toFixed(3)]; if (me.landed&&me.defEl) k.e=1; if (me.defTur) k.tur=me.defTur; me.def=1; me.defTur=null; me.defSon=b||a;
  if (!k.tur) hayBitir(k,a,b); const L=defter(); L.push(k); dtInis(me,k,a,b); if (L.length>DEF_EN) L.splice(0,L.length-DEF_EN); if (!store.set('defter',L)) toast('Uçuş deftere yazılamadı, bu cihazda yer kalmamış olabilir.',5000);
}
/* her karede: yerde durunca yazar; yeniden havalanınca yeni bir uçuş başlatır */
function defTick(){
  if (F.ok||F.uzay||F.gor||gosVar()) return; if (F.landed&&F.ground&&!F.def) { if (!F.defY) { F.defY=1; F.defEl=!F.auto; } if (F.v<3) defYaz(); }
  if (!F.ground&&F.alt-F.gs>60) { F.defY=0; if (F.def) { F.def=0; F.defA=F.defSon; F.def0=F.dist; F.defT=F.t; } }
}

/* ---------- görünüm ---------- */
const defYer=c=>{ const a=c&&byCode.get(c); return a||null; }, defSehir=a=>telSehir(a), defTarih=t=>new Date(t).toLocaleDateString('tr-TR',{day:'numeric',month:'long',year:'numeric'}), defUcak=id=>(PLANES.find(p=>p.id===id)||{name:''}).name;
const defBas=k=>{ const T=k.tur&&TURLAR.find(t=>t.id===k.tur); if (T) return T.ad; const a=defYer(k.a), b=defYer(k.b); return `${defSehir(a)||k.a} → ${b?defSehir(b):'Havaalanı dışı'}`; };
function defOzet(L){ const H=new Set(), U=new Set(), P=new Set(); let d=0, s=0, en=null; for (const k of L) { for (const c of [k.a,k.b]) { const a=defYer(c); if (a) { H.add(a.icao); U.add(a.cc); } } P.add(k.p); d+=k.d; s+=k.s; if (!en||k.d>en.d) en=k; } return {n:L.length,H,U,P,d,s,en}; }
function defBoya(){ const L=defter(), o=defOzet(L), ad=kisiAd(); $('bDefter').lastElementChild.textContent=(ad?ad+', ':'')+(L.length?`${n0(L.length)} uçuş, ${o.U.size} ülke`:'uçuşların burada birikir'); }
function defAc(){ DEF.sec=-1; DEF.dunya=false; defCiz(); openSheet('defterS'); defHarita(); $('defL').scrollTop=0; DEF.ac=performance.now(); }
function defCiz(){
  const L=defter(), o=defOzet(L), ad=kisiAd(), S=(k,v)=>`<div><dt>${k}</dt><dd>${v}</dd></div>`, ok=OKDERS.filter(d=>okKayit()[d.id]).length; $('defB').textContent=ad||'Uçuş defteri'; $('defKisi').textContent=ad?'Oyuncu değiştir':'Adını yaz';
  const ul=[...o.U].map(country).sort((a,b)=>a.localeCompare(b,'tr'));
  $('defL').innerHTML=`<canvas id="defH" role="img" aria-label="Uçuşların haritada"></canvas><div class="dm"><button id="defD">${DEF.dunya?'Uçuşlarıma yaklaş':'Bütün dünya'}</button></div><div id="defS"></div><dl class="do">${S('Uçuş',n0(o.n))+S('Toplam yol',km(o.d))+S('Havada',eta(o.s))+S('Havaalanı',n0(o.H.size))+S('Ülke',n0(o.U.size))+S('Uçak tipi',`${o.P.size} / ${PLANES.length}`)}</dl>`+(ok?`<p>Uçuş okulu: ${ok} / ${OKDERS.length} ders tamam.</p>`:'')+(o.en?`<p>En uzun uçuş: ${esc(defBas(o.en))}, ${km(o.en.d)}.</p><p>Ülkeler: ${esc(ul.join(', '))}.</p>`:'<p>Henüz uçuş yok. Bir havaalanına inince uçuşun buraya kendiliğinden yazılır.</p>')
    +(L.length?'<h3>Uçuşların</h3>'+L.map((k,i)=>[k,i]).reverse().slice(0,200).map(([k,i])=>`<button class="du" data-i="${i}"><b>${esc(defBas(k))}</b><small>${defTarih(k.t)}. ${esc(defUcak(k.p))}, ${km(k.d)}, ${eta(k.s)}${k.e?', elle iniş':''}</small></button>`).join('')+(L.length>200?'<p>Son 200 uçuş gösteriliyor, haritada hepsi var.</p>':''):'')
    +(ad?`<div class="dk"><button id="defAd">Adı değiştir</button><button id="defSil">Bu oyuncuyu sil</button></div>`:'')+'<p class="dn">Kayıtlar yalnız bu cihazda ve bu tarayıcıda durur. Tarayıcı verileri silinirse onlar da silinir.</p>';
  $('defD').hidden=!L.length; defSecCiz();
}
function defSecCiz(){ const k=defter()[DEF.sec], e=$('defS'); e.innerHTML=k?`<div class="ds"><b>${esc(defBas(k))}</b><small>${defTarih(k.t)}. ${esc(defUcak(k.p))}, ${km(k.d)}, ${eta(k.s)}${k.e?', elle iniş':''}</small><button class="big" id="defU">Bu uçuşu yeniden yap</button>${hayBul(k.t)?'<div class="dk"><button id="defG">Arkadaşına gönder</button><button id="defK">Hayaletinle uç</button></div>':''}</div>`:''; }
/* uçuş çizgileri: büyük daire boyunca noktalar, derece olarak */
function defYol(k){ const a=defYer(k.a), b=defYer(k.b)||(k.y?{lat:k.y[0]*D2R,lon:k.y[1]*D2R}:null), T=k.tur&&TURLAR.find(t=>t.id===k.tur); if (T&&T.yol) return T.yol.map(q=>[q[0],q[1]]); if (!a||!b) return []; const D=dist(a,b), n=Math.max(1,Math.min(48,Math.ceil(D/15e4))), P=[]; for (let i=0;i<=n;i++) { const q=i===n?b:i?dest(a,course(a,b),D*i/n):a; P.push([q.lat*R2D,wrap(q.lon)*R2D]); } return P; }
function defHarita(){
  const c=$('defH'); if (!c||$('defterS').hidden) return; const w=Math.round(c.clientWidth), h=Math.round(w*.56), r=Math.min(3,devicePixelRatio||1); if (!w) return; c.style.height=h+'px'; c.width=w*r; c.height=h*r; const g=c.getContext('2d'); g.scale(r,r);
  const L=defter(); DEF.yol=L.map(defYol); let x0=-180, x1=180, y0=-90, y1=90; const A=DEF.yol.flat(), gec=DEF.yol.some(P=>P.some((q,i)=>i&&Math.abs(q[1]-P[i-1][1])>180));
  if (A.length&&!DEF.dunya&&!gec) { x0=y0=999; x1=y1=-999; for (const [la,lo] of A) { x0=Math.min(x0,lo); x1=Math.max(x1,lo); y0=Math.min(y0,la); y1=Math.max(y1,la); } }
  let W=Math.max((x1-x0)*1.25,(y1-y0)*1.35*w/h,9); W=Math.min(W,360); const H=W*h/w; let cx=(x0+x1)/2, cy=(y0+y1)/2; cx=clamp(cx,-180+W/2,180-W/2); cy=H>=180?0:clamp(cy,-90+H/2,90-H/2); const X=lo=>(lo-cx+W/2)/W*w, Y=la=>(cy+H/2-la)/H*h; DEF.kut={X,Y};
  g.fillStyle='#0b2e4a'; g.fillRect(0,0,w,h); if (mImg.complete&&mImg.naturalWidth) g.drawImage(mImg,X(-180),Y(90),360/W*w,180/H*h); else mImg.addEventListener('load',defHarita,{once:true}); g.fillStyle='#04121e40'; g.fillRect(0,0,w,h);
  const ciz=(P,s,e)=>{ g.strokeStyle=s; g.lineWidth=e; g.beginPath(); P.forEach((q,i)=>i&&Math.abs(q[1]-P[i-1][1])<180?g.lineTo(X(q[1]),Y(q[0])):g.moveTo(X(q[1]),Y(q[0]))); g.stroke(); }; g.lineCap=g.lineJoin='round';
  for (const P of DEF.yol) ciz(P,'#ff8a4cc0',2); const N=new Set(); for (const k of L) for (const q of [k.a,k.b]) if (q) N.add(q); g.fillStyle='#fff'; for (const q of N) { const a=defYer(q); if (a) { g.beginPath(); g.arc(X(a.lon*R2D),Y(a.lat*R2D),2.6,0,7); g.fill(); } }
  const S=DEF.yol[DEF.sec]; if (S&&S.length) { ciz(S,'#04121e',6.5); ciz(S,'#fff',3.5); }
}
/* haritada dokunulan yere en yakın uçuş */
function defBul(x,y){ const K=DEF.kut; if (!K) return -1; let en=22, no=-1; DEF.yol.forEach((P,j)=>{ for (let i=0;i<P.length;i++) { const a=[K.X(P[i][1]),K.Y(P[i][0])], b=P[i+1]&&Math.abs(P[i+1][1]-P[i][1])<180?[K.X(P[i+1][1]),K.Y(P[i+1][0])]:a, dx=b[0]-a[0], dy=b[1]-a[1], u=clamp(((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy||1),0,1), d=Math.hypot(a[0]+dx*u-x,a[1]+dy*u-y); if (d<=en) { en=d; no=j; } } }); return no; }
function defUc(k){ if (!ready) { toast('Dünya hâlâ yükleniyor, birazdan dene.'); return; } if (k.tur&&TURLAR.some(t=>t.id===k.tur)) { turBasla(k.tur); return; } const P=PLANES.find(p=>p.id===k.p), a=defYer(k.a); if (!P||!a) return; sel.plane=P; sel.from=a; sel.to=k.b&&k.b!==k.a?defYer(k.b):null; closeSheets(); uzAnaKapat(); paintHome(); $('fly').click(); }
function defOlaylar(){
  $('bDefter').onclick=defAc; $('defKisi').onclick=kisiAc; const yeni=()=>performance.now()-DEF.ac>450;
  $('kisiL').onclick=e=>{ const b=e.target.closest('button'); if (!b||!yeni()) return; kisiSec(b.dataset.k); kisiTamam(); };
  const kisiTamam=()=>{ $('kisiAd').blur(); closeSheets(); defBoya(); toast(`İyi uçuşlar, ${kisiAd()}!`); }; $('kisiF').onsubmit=e=>{ e.preventDefault(); if (kisiGir($('kisiAd').value)) kisiTamam(); else $('kisiAd').focus(); };
  $('kisiX').onclick=()=>{ store.set('oyuncuGec',1); closeSheets(); defBoya(); };
  $('defL').onclick=e=>{ if (!yeni()) return; if (e.target.id==='defH') { const r=e.target.getBoundingClientRect(); DEF.sec=defBul(e.clientX-r.left,e.clientY-r.top); defSecCiz(); defHarita(); return; } const b=e.target.closest('button'); if (!b) return;
    if (b.dataset.i) { DEF.sec=+b.dataset.i; defSecCiz(); defHarita(); $('defL').scrollTop=0; } else if (b.id==='defU') defUc(defter()[DEF.sec]); else if (b.id==='defG') hayGonder(hayBul(defter()[DEF.sec].t),b); else if (b.id==='defK') hayUc(hayCoz(hayBul(defter()[DEF.sec].t))); else if (b.id==='defD') { DEF.dunya=!DEF.dunya; b.textContent=DEF.dunya?'Uçuşlarıma yaklaş':'Bütün dünya'; defHarita(); }
    else if (b.id==='defAd') { const f=document.createElement('form'); f.className='dk'; f.innerHTML='<input maxlength="16" aria-label="Yeni ad" autocomplete="off"><button>Kaydet</button>'; b.parentElement.replaceWith(f); const q=f.firstElementChild; q.value=kisiAd(); q.focus(); f.onsubmit=x=>{ x.preventDefault(); const ad=kisiTemiz(q.value), L=kisiler(); if (!ad) return; if (L.some(k=>k.id!==KISI.id&&kisiAyni(k.ad,ad))) { toast('Bu adda başka bir oyuncu var.'); return; } L.find(k=>k.id===KISI.id).ad=ad; store.set('oyuncular',L); defCiz(); defHarita(); defBoya(); }; }
    else if (b.id==='defSil') { if (b.dataset.e) kisiSil(); else { b.dataset.e=1; b.textContent='Bütün kayıtları silinsin mi? Yine dokun'; b.classList.add('kir'); } } };
  addEventListener('pagehide',defYaz); addEventListener('resize',()=>{ if (!$('defterS').hidden) defHarita(); });
}
