/* ---------- gerçek uçuşlar: şu an havada olan bir uçağı seçip yolculuğunu oyunda sürdürme ----------
   Uçaklar radarla aynı kaynaktan gelir (uckIste, radar.js); bir bölge 3 dakika saklanır. Kaynak nereye gittiklerini vermez:
   rota, uçuş kodundan Virtual Radar Server'ın açık listesinde aranır (github.com/vradarserver/standing-data, CC0). Uçak o iki yerin arasında değilse rota yanlıştır, gösterilmez.
   Gerçek uçağa hiçbir etkisi yoktur; uçak CinAir boyasıyla çizilir, havayolu adı ve logosu gösterilmez. */
const GER={yer:ARA?'IST':'AMS',onb:new Map(),rota:new Map(),dos:new Set(['AFR','EJU','EZY','RYR','THY','VLG','WZZ']),L:[],ara:'',no:0,son:-1e9,ac:0};
const GER_YER=[['AMS','Hollanda'],['LHR','İngiltere'],['FRA','Almanya'],['CDG','Fransa'],['ZRH','Alpler'],['JFK','New York'],['LAX','Los Angeles'],['DXB','Dubai'],['HND','Japonya'],['IST','İstanbul']]; if (ARA) GER_YER.unshift(GER_YER.pop(),['AYT','Antalya'],['ESB','Ankara']);   // adsb.lol Türkiye'yi de görüyor;
const GER_KARGO=/^(FDX|UPS|GEC|CLX|BOX|GTI|CKS|BCS|DHK|MPH|SQC|KZR9|THY6\d|TKC|ABW|AZG|PAC|CAO|CKK|NCA|SWN|MNB|EAT|DHL|ABX|ATN|CLU|CAL5|CPA2)/;
/* uçuş kodlarının rotaları; dosyanın yalnız eşleşen satırları bellekte kalır */
function gerRotalar(kod,L){
  const al=ad=>fetch(`https://raw.githubusercontent.com/vradarserver/standing-data/main/routes/schema-01/${kod[0]}/${ad}.csv`).then(r=>{ if (r.status===404) return null; if (!r.ok) throw new Error('rota '+r.status); return r.text(); });
  const oku=(s,cs)=>{ const i=s?s.indexOf('\n'+cs+','):-1; GER.rota.set(cs,i<0?null:s.slice(i+1,s.indexOf('\n',i+1)<0?undefined:s.indexOf('\n',i+1)).trim().split(',').pop().replace(/"/g,'').split('-')); };
  const K=L.filter(c=>!GER.rota.has(c)); if (!K.length) return Promise.resolve();
  /* 10.000'den çok rotası olan şirketin dosyası ilk rakama göre bölünür (bilinenler GER.dos'ta) */
  const tek=()=>al(kod+'-all').then(s=>{ if (s!==null) for (const c of K) oku(s,c); return s!==null; }), bol=()=>Promise.all([...new Set(K.map(c=>c[3]))].map(d=>al(kod+'-'+d).then(s=>{ if (s!==null) for (const c of K) if (c[3]===d) oku(s,c); return s!==null; }))).then(v=>v.some(Boolean)), b=GER.dos.has(kod);
  return (b?bol():tek()).then(v=>v||(b?tek():bol()).then(v=>{ if (v&&!b) GER.dos.add(kod); })).then(()=>{ for (const c of K) if (!GER.rota.has(c)) GER.rota.set(c,null); });
}
/* rotanın uçağın şu an uçtuğu ayağı; uymuyorsa null */
function gerAyak(a,R,yk=9e4){
  let en=null, es=1e9; for (let i=1;i<R.length;i++) { const A=byCode.get(R[i-1]), B=byCode.get(R[i]); if (!A||!B||A===B) continue; const D=dist(A,B), d1=dist(A,a), d2=dist(a,B), f=d1+d2-D; if (d2<yk||D<1.5e5||f>D*.12+7e4||d1>4e4&&Math.abs(wrap(course(a,B)-a.y))>(d1>1.5e5?.95:1.6)) continue; if (f<es) { es=f; en=[A,B,d2,D]; } } return en;
}
const gerSatir=(a,q,o)=>({a,A:q[0],B:q[1],d:q[2],D:q[3],P:PLANES.find(p=>p.id===(GER_KARGO.test(a.ad)?'kargo':trTip(a))),...(o===undefined?{}:{o})});
async function gerAl(yer){
  const e=GER.onb.get(yer); if (e&&Date.now()-e.z<18e4) return e; if (uckDur()) throw new Error('hak'); const m=byCode.get(yer); if (!m) throw new Error('yer');
  const bk=GER.son+uckAra()-performance.now(); if (bk>0) await new Promise(r=>setTimeout(r,bk)); if (GER.yer!==yer||$('gercekS').hidden) return null; GER.son=performance.now();
  const {j,t}=await uckIste(`point/${(m.lat*R2D).toFixed(2)}/${(m.lon*R2D).toFixed(2)}/100`,true);
  const T=rdrCevir(j,t,400), U=T.filter(a=>a.h>2400&&a.v>70&&/^[A-Z]{3}\d[A-Z0-9]*$/.test(a.ad)), S=new Map(); for (const a of U) { const k=a.ad.slice(0,3); S.has(k)?S.get(k).push(a.ad):S.set(k,[a.ad]); }
  const K=[...S].sort((a,b)=>b[1].length-a[1].length).slice(0,24); let i=0, ok=0, son=null; await Promise.all([0,1,2,3].map(async()=>{ while (i<K.length) { const [k,L]=K[i++]; try { await gerRotalar(k,L); ok++; } catch (x) { son=x; } } })); if (K.length&&!ok) throw son;
  const L=[]; for (const a of U) { const R=GER.rota.get(a.ad), q=R&&gerAyak(a,R); if (q) L.push(gerSatir(a,q)); }
  const ev=q=>q.A.cc==='TR'||q.B.cc==='TR'?0:1; L.sort((x,y)=>ev(x)-ev(y)||x.d-y.d); const o={z:Date.now(),t,T,L,n:U.length}; if (L.length||!U.length) GER.onb.set(yer,o); return o;
}
/* uçağın şu anki tahmini yeri: son görüldüğü yerden hızı ve yönüyle ilerler */
function gerSimdi(a){ const s=clamp((performance.now()-gzGec()-a.t)/1e3,0,600), q=dest(a,a.y,a.v*s); return {lat:q.lat,lon:q.lon,h:Math.max(1200,a.h+a.vs*Math.min(s,60))}; }
/* ---------- uçuş numarasıyla bulma ----------
   Biletteki numara (TK1952) havada şirketin üç harfli koduyla yayınlanır (THY1952). Türk şirketlerinin çoğu uçağı ise numara yerine THY8RS gibi bir kod kullanır;
   o zaman numaranın rotası listeden bulunur ve o hatta uçan aynı şirketin uçakları gösterilir. Hangisinin aranan sefer olduğu kesin değildir, ekranda da öyle yazar. */
const GER_SIR={TK:['THY'],PC:['PGT'],XQ:['SXS'],VF:['TKJ'],XC:['CAI'],CD:['CND'],TI:['TWI'],KL:['KLM'],HV:['TRA'],LH:['DLH'],BA:['BAW','SHT'],U2:['EZY','EJU','EZS'],FR:['RYR','RUK'],W6:['WZZ'],AF:['AFR'],LX:['SWR'],OS:['AUA'],EK:['UAE'],QR:['QTR'],SQ:['SIA'],CA:['CCA'],MU:['CES'],CZ:['CSN'],QF:['QFA'],JL:['JAL'],MH:['MAS']};
const gerNo=s=>s.toUpperCase().replace(/İ/g,'I').replace(/[^A-Z0-9]/g,''), gerNoMu=s=>/^([A-Z]{3})0*(\d[A-Z0-9]{0,4})$/.test(s)||/^(?=\d?[A-Z])([A-Z0-9]{2})0*(\d{1,4}[A-Z]?)$/.test(s);
/* yazılan numara → denenecek kodlar; anlaşılmazsa boş */
async function gerKodlar(s){
  let m=/^([A-Z]{3})0*(\d[A-Z0-9]{0,4})$/.exec(s); if (m) return [m[1]+m[2]];
  m=/^(?=\d?[A-Z])([A-Z0-9]{2})0*(\d{1,4}[A-Z]?)$/.exec(s); if (!m) return []; let S=GER_SIR[m[1]];
  if (!S) { const r=await fetch('https://raw.githubusercontent.com/vradarserver/standing-data/main/airlines/schema-01/airlines.csv'); if (!r.ok) throw new Error('sirket '+r.status); S=[...new Set([...(await r.text()).matchAll(new RegExp('^.*,([A-Z]{3}),'+m[1]+',[^,\\r\\n]*,[^,\\r\\n]*\\r?$','gm'))].map(q=>q[1]))].slice(0,3); }
  return S.map(k=>k+m[2]);
}
/* kaynağa sırayla sorar; ara sunucu yoğunsa kısa bekler */
async function gerSor(yol,no){
  for (let i=0;;i++) { const bk=GER.son+uckAra()-performance.now(); if (bk>0) await new Promise(r=>setTimeout(r,bk)); if (no!==GER.no||$('gercekS').hidden) throw new Error('birak'); if (uckDur()) throw new Error('hak'); GER.son=performance.now(); try { return await uckIste(yol); } catch (x) { if (x.message==='hak'||i>2) throw x; } }
}
/* {L,not}: bulunan uçaklar ve üstlerindeki açıklama */
async function gerBul(s,no){
  const K=await gerKodlar(s); if (!K.length) return {L:[],not:'Bu uçuş numarası tanınmadı. TK1952 ya da KL1613 gibi yaz.'}; const kod=K[0].slice(0,3);
  for (const k of K) { const {j,t}=await gerSor('callsign/'+k,no), h=(j.ac||[]).filter(a=>(a.flight||'').trim()===k), a=rdrCevir({ac:h},t)[0]; if (!a) { if (h.length) { await gerRotalar(k.slice(0,3),[k]).catch(()=>{}); return {L:[],yer:h[0],R:GER.rota.get(k),not:`${s} şu an yerde. Kalkınca yeniden dene.`}; } continue; }
    await gerRotalar(k.slice(0,3),[k]); const R=GER.rota.get(k), q=R&&gerAyak(a,R,3e4); if (q) return {L:[gerSatir(a,q,null)],kesin:1,not:`${s} şu an havada.`};
    const B=R&&byCode.get(R[R.length-1]); return {L:[],m:B&&dist(a,B)<12e4?'inmek üzere':'havada',not:B&&dist(a,B)<12e4?`${s} inmek üzere. Başka bir uçuş dene.`:`${s} havada, ama nereye gittiği bilinmiyor. Bu yüzden sürdürülemiyor.`}; }
  /* bu kodla uçan yok: numaranın hattında aynı şirketin uçakları */
  await Promise.all(K.map(k=>gerRotalar(k.slice(0,3),[k]))); const k=K.find(k=>GER.rota.get(k)), R=k&&GER.rota.get(k), A=R&&byCode.get(R[0]), B=R&&byCode.get(R[R.length-1]); if (!A||!B||A===B) return {L:[],not:`${s} şu an havada görünmüyor. Kalkmamış, inmiş ya da alıcıların görmediği bir yerde olabilir.`};
  const hat=`${telSehir(A)} – ${telSehir(B)}`, D=dist(A,B), n=araVar()?clamp(Math.ceil(D/75e4),1,5):0, y=course(A,B), L=[], G=new Set(), sk=k.slice(0,3); if (n&&no===GER.no) $('gercekL').innerHTML=`<p class="gb">${esc(s)} bu numarayla görünmüyor. ${esc(hat)} hattındaki uçaklar aranıyor…</p>`;
  for (let i=0;i<n;i++) { const p=dest(A,y,D*(i+.5)/n), {j,t}=await gerSor(`point/${(p.lat*R2D).toFixed(2)}/${(wrap(p.lon)*R2D).toFixed(2)}/250`,no), T=rdrCevir(j,t,400), U=T.filter(a=>a.ad.startsWith(sk)&&/^...\d/.test(a.ad)&&a.h>600&&a.v>60&&!G.has(a.id)); for (const a of U) G.add(a.id); await gerRotalar(sk,U.map(a=>a.ad));
    for (const a of U) { const r=GER.rota.get(a.ad), q=r&&gerAyak(a,r,3e4); if (q&&q[0]===A&&q[1]===B) L.push(gerSatir(a,q,{T,t})); } }
  L.sort((a,b)=>a.d-b.d); return L.length?{L,not:`${s} gökyüzünde bu numarayla görünmüyor. Şirketin ${hat} hattında şu an uçan ${L.length>1?'uçakları bunlar; biri aradığın sefer olabilir':'uçağı bu; aradığın sefer olabilir'}.`}:{L,not:`${s} (${hat}) şu an havada görünmüyor. Kalkmamış, inmiş ya da alıcıların görmediği bir yerde olabilir.`};
}
const gerHata=x=>`<p class="gb">${x.message==='hak'?'Bugünkü ücretsiz sorgu hakkı doldu. Biraz sonra ya da yarın yeniden dene.':'Uçak bilgisi gelmedi. Bağlantını kontrol edip yeniden dene.'}</p><button class="gy" data-t="1">Yeniden dene</button>`;
function gerAra(){
  const s=gerNo($('gercekN').value), L=$('gercekL'); if (!s) { $('gercekN').focus(); return; } $('gercekN').value=s; $('gercekN').blur(); const no=++GER.no; GER.ara=s; GER.L=[]; for (const b of $('gercekY').children) b.setAttribute('aria-pressed','false'); L.innerHTML=`<p class="gb">${esc(s)} aranıyor…</p>`; L.scrollTop=0;
  gerBul(s,no).then(o=>{ if (no!==GER.no) return; GER.L=o.L; L.innerHTML=`<p class="gb">${esc(o.not)}</p>`+o.L.map(gerKart).join('')+(gerNoMu(s)?`<button class="gy" data-e="${esc(s)}">Uçuşlarıma ekle</button>`:''); }).catch(x=>{ if (no!==GER.no||x.message==='birak') return; console.warn('gercek ara',x.message); L.innerHTML=gerHata(x); });
}
const gerSure=q=>gzSure({lat:q.a.lat,lon:q.a.lon,v:q.a.v,alt:q.a.h,hdg:q.a.y},q.B);
const gerKart=(q,i)=>`<button data-i="${i}"><b>${esc(q.A.code)} → ${esc(q.B.code)}</b><i>${eta(gerSure(q))}</i><span>${esc(telSehir(q.A))} – ${esc(telSehir(q.B))}</span><em>${km(q.d)} kaldı</em><u><s style="width:${Math.round(clamp(1-q.d/q.D,.02,1)*100)}%"></s></u><small>${esc(q.a.ad)}, ${esc(q.P.name)}, ${n0(opt.unit==='kt'?q.a.h/.3048:q.a.h)} ${opt.unit==='kt'?'ft':'m'} yüksekte</small></button>`;
function gerListe(){
  GER.ara=''; const m=byCode.get(GER.yer); $('gercekY').innerHTML=GER_YER.map(([k,ad])=>`<button data-y="${k}" aria-pressed="${k===GER.yer}">${ad}</button>`).join(''); const no=++GER.no, yer=GER.yer, L=$('gercekL'), e=GER.onb.get(yer); if (!e||Date.now()-e.z>=18e4) L.innerHTML='<p class="gb">Gökyüzüne bakılıyor…</p>';
  gerAl(yer).catch(x=>{ if (/hak|yer/.test(x.message)||no!==GER.no) throw x; return gerAl(yer); }).then(o=>{ if (no!==GER.no||!o) return; GER.L=o.L.slice(0,40); L.innerHTML=GER.L.length?GER.L.map(gerKart).join('')
      :`<p class="gb">${o.n?'Buradaki uçakların nereye gittiği bulunamadı.':'Gönüllü alıcılar burada şu an uygun uçak görmüyor.'} ${ARA?'':'Hollanda, İngiltere ya da New York genelde doludur.'}</p>`; L.scrollTop=0;
  }).catch(x=>{ if (no!==GER.no) return; console.warn('gercek',x.message); L.innerHTML=gerHata(x); });
}
/* gerçek uçuşta saat ve hava: ekrandaki iki kutuya göre (opt.gerS, opt.gerH). Oyuncunun kendi ayarları turda olduğu gibi TUR.eski'de bekler, uçuş bitince geri gelir */
function gerOrtam(v){
  if (TUR.ger) { Object.assign(opt,TUR.eski||{}); TUR.eski=TUR.ger=null; } if (!v) return; TUR.eski={tod:opt.tod,hava:opt.hava}; TUR.ger=1;
  opt.tod=opt.gerS==='1'?'simdi':opt.tod==='simdi'?'gun':opt.tod; opt.hava=opt.gerH==='1'?'gercek':opt.hava==='gercek'?'0':opt.hava; NIGHT.t=0;
}
function gerBasla(q){
  const a=q.a, s=gerSimdi(a), P=q.P, o=q.o===undefined?GER.onb.get(GER.yer):q.o; closeSheets(); sel.from=q.A; sel.to=q.B; sel.plane=P; paintHome(); SES.n1=0; sesAc(); if (opt.ctl==='egim'&&!YLC.bek) egimIste();
  /* listedeki öbür uçaklar da gerçek: radar yeni bir istek yapmadan onları gösterir */
  if (!o) { RDR.trf=null; RDR.tl=0; } else { RDR.trf=o.T.filter(x=>x.id!==a.id); RDR.tl=o.t; RDR.thata=0; }
  return startFlight(q.A,q.B,P,'hava',{canli:a,lat:s.lat,lon:s.lon,hdg:course(s,q.B),alt:s.h,gs:0,v:a.v,thr:.6,total:q.D,ger:{id:a.id,ad:a.ad,h:Math.abs(a.vs)<3||a.vs<0?a.h:0}}).then(()=>{ if (F&&F.ger&&F.ger.id===a.id) { RDR.f=F; if (o) RDR.tt=o.t; gzBaslat({t:a.t,lat:a.lat,lon:a.lon,h:a.h,v:a.v,y:a.y,vs:a.vs}); if (q.N) GZ.N=q.N; } });
}
/* yükleme sürerken gerçek uçak ilerledi: başlangıç o anki yeridir */
function gerYer(dv,P){ const s=gerSimdi(dv.canli); return {...dv,lat:s.lat,lon:s.lon,alt:Math.min(s.h,P.ceil),hdg:dv.canli.y,v:Math.min(dv.v,P.cruise)}; }
function gerOlaylar(){
  $('ksFi').hidden=!ARA;
  if (window.LOCAL_TILES) $('bGercek').hidden=true;
  $('bGercek').onclick=()=>{ if (!ready) return; openSheet('gercekS'); GER.ac=performance.now(); kulSekme(KUL.mod); }; $('gercekY').onclick=e=>{ const b=e.target.closest('button'); if (!b) return; if (KUL.mod==='ray') { if (b.dataset.y===RAY.seh&&!GER.ara) return; $('gercekN').value=''; const x=$('gercekY').scrollLeft; rayListe(b.dataset.y); $('gercekY').scrollLeft=x; return; } if (KUL.mod==='gemi') { if (b.dataset.y===DNZ.yer&&!GER.ara) return; DNZ.yer=b.dataset.y; $('gercekN').value=''; const x=$('gercekY').scrollLeft; dzListe(); $('gercekY').scrollLeft=x; return; } if (KUL.mod==='kule') { if (b.dataset.y===KUL.yer&&!GER.ara) return; KUL.yer=b.dataset.y; $('gercekN').value=''; const x=$('gercekY').scrollLeft; kulListe(); $('gercekY').scrollLeft=x; return; } if (b.dataset.y===GER.yer&&!GER.ara) return; GER.yer=b.dataset.y; const x=$('gercekY').scrollLeft; gerListe(); $('gercekY').scrollLeft=x; };
  for (const k of ['gerS','gerH','gerY']) { const e=$(k); e.checked=opt[k]==='1'; e.onchange=()=>{ opt[k]=e.checked?'1':'0'; optYaz(); }; }
  $('gercekF').onsubmit=e=>{ e.preventDefault(); KUL.mod==='ray'?rayBul(1):KUL.mod==='gemi'?dzAra():KUL.mod==='kule'?kulBul(1):KUL.mod==='kayit'?kayEkle():gerAra(); };
  $('gercekL').onclick=e=>{ const b=e.target.closest('button'); if (!b||performance.now()-GER.ac<450||KUL.mod==='ray'&&rayListeDokun(b)||kayDokun(b)) return; if (b.dataset.gem) { dzBasla(GER.L[+b.dataset.gem]); return; } if (b.dataset.h) { kulSecYer(AIR[+b.dataset.h]); return; } if (b.dataset.kg) { kgAc(KUL.yer,b.dataset.kg); return; } if (b.dataset.k) { kulBasla(byCode.get(KUL.yer)); return; } if (b.dataset.t) { KUL.mod==='gemi'?GER.ara?dzAra():dzListe():KUL.mod==='kule'?kulListe():GER.ara?gerAra():gerListe(); return; } const q=GER.L[+b.dataset.i]; if (!q) return; const go=()=>q.yer?kkBasla(q):gerBasla(q); opt.gerY==='1'?yolUc(q.P,go):go(); };
  kulOlaylar(); ustOlaylar(); dzOlaylar(); rayOlaylar();
}
