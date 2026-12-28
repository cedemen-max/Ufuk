/* ---------- Uçuşlarım: adıyla saklanan uçuş numaraları ("Annem, TK1952") ----------
   Liste oyuncuya ayrıdır ve yalnız bu cihazda durur (ufuk.ucuslar): {n: numara, ad, z: son bakış, m: o andaki durum}. Liste açılınca kaynağa sorulmaz, yalnız dokunulan uçuş aranır (gerBul). */
const KAY={i:-1,onb:new Map(),sil:0}, KAY_EN=20;
const kayL=()=>{ const L=store.get('ucuslar',[]); return Array.isArray(L)?L.filter(u=>u&&typeof u.n==='string'&&gerNoMu(u.n)).slice(0,KAY_EN):[]; }, kayYaz=L=>store.set('ucuslar',L);
const kaySaat=z=>new Date(z).toLocaleTimeString('tr-TR',{hour:'2-digit',minute:'2-digit'}), kayAd=u=>u.ad||u.n;
function kayListe(){
  ++GER.no; GER.ara=''; GER.L=[]; KAY.i=-1; const L=kayL(), k=$('gercekL');
  k.innerHTML=L.length?L.map((u,i)=>`<button data-u="${i}"><b>${esc(kayAd(u))}</b><i>${u.ad?esc(u.n):''}</i><small>${u.m&&Date.now()-u.z<432e5?`Saat ${kaySaat(u.z)}: ${esc(u.m)}`:'Nerede olduğunu görmek için dokun'}</small></button>`).join('')
    :'<p class="gb">Henüz uçuş eklemedin. Örneğin bir yakının uçacaksa biletindeki numarayı ve adını yaz, uçtuğu gün buradan tek dokunuşla bul.</p>'; k.scrollTop=0;
}
function kayEkle(){
  const N=$('gercekN'), A=$('gercekA'), n=gerNo(N.value), ad=A.value.trim().slice(0,24); if (!n) { N.focus(); return; } if (!gerNoMu(n)) { toast('Uçuş numarası tanınmadı. TK1952 ya da KL1613 gibi yaz'); N.focus(); return; }
  const E=kayL(), e=E.find(u=>u.n===n), L=E.filter(u=>u.n!==n); if (L.length>=KAY_EN) { toast(`En çok ${KAY_EN} uçuş saklanır. Önce birini sil`); return; } kayYaz([{...e,n,ad:ad||e&&e.ad||''},...L]); N.value=A.value=''; N.blur(); A.blur(); kayListe(); toast(`${ad||n} listene eklendi`);
}
/* yerdeki uçağın bulunduğu havaalanı */
const kayYer=x=>{ if (!x||!Number.isFinite(x.lat)||!Number.isFinite(x.lon)) return null; const p={lat:x.lat*D2R,lon:x.lon*D2R}; let en=null, d=6e3; for (const a of AIR) { if (!KUL_TIP[a.t]||Math.abs(a.lat-p.lat)>.002) continue; const q=dist(a,p); if (q<d) { d=q; en=a; } } return en; };
function kayBak(i,yeni){
  const u=kayL()[i], L=$('gercekL'); if (!u) { kayListe(); return; } KAY.i=i; KAY.sil=0; GER.L=[]; const no=++GER.no, bas=`<button class="gy" data-g="1">‹ Uçuşlarım</button><h3>${esc(kayAd(u))}${u.ad?', '+esc(u.n):''}</h3>`, son='<div class="ky"><button class="gy" data-t="1">Yeniden bak</button><button class="gy" data-s="1">Listeden sil</button></div>';
  L.innerHTML=bas+'<p class="gb" role="status">Gökyüzünde aranıyor…</p>'; L.scrollTop=0;
  const e=KAY.onb.get(u.n), hz=!yeni&&e&&performance.now()-e.t<6e4; (hz?Promise.resolve(e.o):gerBul(u.n,no)).then(o=>{
    if (no!==GER.no) return; if (!hz) KAY.onb.set(u.n,{t:performance.now(),o}); GER.L=o.L; let not=o.not, m='görünmüyor', kule='';
    if (o.yer) { const a=kayYer(o.yer), R=o.R; m='yerde'; if (a) { const s=R&&byCode.get(R[R.length-1])===a, b=R&&byCode.get(R[0])===a; m=`${telSehir(a)} havaalanında yerde`; not=`${u.n} şu an ${m}.`+(s&&!b?' İnmiş görünüyor.':b&&!s?' Henüz kalkmamış görünüyor.':''); kule=`<button class="gy" data-w="${esc(kulKod(a))}">Kuleden bak</button>`; } }
    else if (o.L.length) m=o.kesin?`havada, ${eta(gerSure(o.L[0]))} kaldı`:`aynı hatta ${o.L.length} uçak vardı`; else if (o.m) m=o.m;
    if (!hz) kayYaz(kayL().map(v=>v.n===u.n?{...v,z:Date.now(),m}:v));
    L.innerHTML=bas+`<p class="gb" role="status">${esc(not)}${o.L.length?' Dokunursan yolculuğunu canlı izlersin.':''}</p>`+o.L.map(gerKart).join('')+kule+son;
  }).catch(x=>{ if (no!==GER.no||x.message==='birak') return; console.warn('kayitli',x.message); L.innerHTML=bas+gerHata(x); });
}
/* "Uçuşlarım" bölümündeki dokunuşlar; işlendiyse true */
function kayDokun(b){
  const d=b.dataset; if (d.e) { kulSekme('kayit'); $('gercekN').value=d.e; $('gercekA').focus(); return true; } if (KUL.mod!=='kayit') return false;
  if (d.u) kayBak(+d.u); else if (d.g) kayListe(); else if (d.t) kayBak(KAY.i,1); else if (d.w) { const a=byCode.get(d.w); kulSekme('kule',a); }
  else if (d.s) { if (!KAY.sil) { KAY.sil=1; b.textContent='Silmek için yeniden dokun'; } else { const L=kayL(), [u]=L.splice(KAY.i,1); kayYaz(L); kayListe(); if (u) toast(`${kayAd(u)} listenden silindi`); } } else return false;
  return true;
}
