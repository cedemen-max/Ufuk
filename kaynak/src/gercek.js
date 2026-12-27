/* ---------- gerçek uçuşlar: şu an havada olan bir uçağı seçip yolculuğunu oyunda sürdürme ----------
   Uçaklar radarla aynı kaynaktan gelir (uckIste, radar.js); bir bölge 3 dakika saklanır. Kaynak nereye gittiklerini vermez:
   rota, uçuş kodundan Virtual Radar Server'ın açık listesinde aranır (github.com/vradarserver/standing-data, CC0). Uçak o iki yerin arasında değilse rota yanlıştır, gösterilmez.
   Gerçek uçağa hiçbir etkisi yoktur; uçak CinAir boyasıyla çizilir, havayolu adı ve logosu gösterilmez. */
const GER={yer:ARA?'IST':'AMS',onb:new Map(),rota:new Map(),dos:new Set(['AFR','EJU','EZY','RYR','THY','VLG','WZZ']),L:[],no:0,son:-1e9,ac:0};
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
function gerAyak(a,R){
  let en=null, es=1e9; for (let i=1;i<R.length;i++) { const A=byCode.get(R[i-1]), B=byCode.get(R[i]); if (!A||!B||A===B) continue; const D=dist(A,B), d1=dist(A,a), d2=dist(a,B), f=d1+d2-D; if (d2<9e4||D<1.5e5||f>D*.12+7e4||d1>4e4&&Math.abs(wrap(course(a,B)-a.y))>(d1>1.5e5?.95:1.6)) continue; if (f<es) { es=f; en=[A,B,d2,D]; } } return en;
}
async function gerAl(yer){
  const e=GER.onb.get(yer); if (e&&Date.now()-e.z<18e4) return e; if (uckDur()) throw new Error('hak'); const m=byCode.get(yer); if (!m) throw new Error('yer');
  const bk=GER.son+uckAra()-performance.now(); if (bk>0) await new Promise(r=>setTimeout(r,bk)); if (GER.yer!==yer||$('gercekS').hidden) return null; GER.son=performance.now();
  const {j,t}=await uckIste(`point/${(m.lat*R2D).toFixed(2)}/${(m.lon*R2D).toFixed(2)}/100`,true);
  const T=rdrCevir(j,t,400), U=T.filter(a=>a.h>2400&&a.v>70&&/^[A-Z]{3}\d[A-Z0-9]*$/.test(a.ad)), S=new Map(); for (const a of U) { const k=a.ad.slice(0,3); S.has(k)?S.get(k).push(a.ad):S.set(k,[a.ad]); }
  const K=[...S].sort((a,b)=>b[1].length-a[1].length).slice(0,24); let i=0, ok=0, son=null; await Promise.all([0,1,2,3].map(async()=>{ while (i<K.length) { const [k,L]=K[i++]; try { await gerRotalar(k,L); ok++; } catch (x) { son=x; } } })); if (K.length&&!ok) throw son;
  const L=[]; for (const a of U) { const R=GER.rota.get(a.ad), q=R&&gerAyak(a,R); if (q) L.push({a,A:q[0],B:q[1],d:q[2],D:q[3],P:PLANES.find(p=>p.id===(GER_KARGO.test(a.ad)?'kargo':trTip(a)))}); }
  const ev=q=>q.A.cc==='TR'||q.B.cc==='TR'?0:1; L.sort((x,y)=>ev(x)-ev(y)||x.d-y.d); const o={z:Date.now(),t,T,L,n:U.length}; if (L.length||!U.length) GER.onb.set(yer,o); return o;
}
/* uçağın şu anki tahmini yeri: son görüldüğü yerden hızı ve yönüyle ilerler */
function gerSimdi(a){ const s=clamp((performance.now()-gzGec()-a.t)/1e3,0,600), q=dest(a,a.y,a.v*s); return {lat:q.lat,lon:q.lon,h:Math.max(1200,a.h+a.vs*Math.min(s,60))}; }
function gerListe(){
  const m=byCode.get(GER.yer); $('gercekY').innerHTML=GER_YER.map(([k,ad])=>`<button data-y="${k}" aria-pressed="${k===GER.yer}">${ad}</button>`).join(''); const no=++GER.no, yer=GER.yer, L=$('gercekL'), e=GER.onb.get(yer); if (!e||Date.now()-e.z>=18e4) L.innerHTML='<p class="gb">Gökyüzüne bakılıyor…</p>';
  gerAl(yer).catch(x=>{ if (/hak|yer/.test(x.message)||no!==GER.no) throw x; return gerAl(yer); }).then(o=>{ if (no!==GER.no||!o) return; GER.L=o.L.slice(0,40); L.innerHTML=GER.L.length?GER.L.map((q,i)=>`<button data-i="${i}"><b>${esc(q.A.code)} → ${esc(q.B.code)}</b><i>${eta(q.d/Math.max(q.a.v,60))}</i><span>${esc(telSehir(q.A))} – ${esc(telSehir(q.B))}</span><em>${km(q.d)} kaldı</em><u><s style="width:${Math.round(clamp(1-q.d/q.D,.02,1)*100)}%"></s></u><small>${esc(q.a.ad)}, ${esc(q.P.name)}, ${n0(opt.unit==='kt'?q.a.h/.3048:q.a.h)} ${opt.unit==='kt'?'ft':'m'} yüksekte</small></button>`).join('')
      :`<p class="gb">${o.n?'Buradaki uçakların nereye gittiği bulunamadı.':'Gönüllü alıcılar burada şu an uygun uçak görmüyor.'} ${ARA?'':'Hollanda, İngiltere ya da New York genelde doludur.'}</p>`; L.scrollTop=0;
  }).catch(x=>{ if (no!==GER.no) return; console.warn('gercek',x.message); L.innerHTML=`<p class="gb">${x.message==='hak'?'Bugünkü ücretsiz sorgu hakkı doldu. Biraz sonra ya da yarın yeniden dene.':'Uçak listesi gelmedi. Bağlantını kontrol edip yeniden dene.'}</p><button class="gy" data-t="1">Yeniden dene</button>`; });
}
function gerBasla(q){
  const a=q.a, s=gerSimdi(a), P=q.P, o=GER.onb.get(GER.yer); closeSheets(); sel.from=q.A; sel.to=q.B; sel.plane=P; paintHome(); SES.n1=0; sesAc(); if (opt.ctl==='egim') egimIste();
  /* listedeki öbür uçaklar da gerçek: radar yeni bir istek yapmadan onları gösterir */
  if (o) { RDR.trf=o.T.filter(x=>x.id!==a.id); RDR.tl=o.t; RDR.thata=0; }
  return startFlight(q.A,q.B,P,'hava',{canli:a,lat:s.lat,lon:s.lon,hdg:course(s,q.B),alt:s.h,gs:0,v:a.v,thr:.6,total:q.D,ger:{id:a.id,ad:a.ad,h:Math.abs(a.vs)<3||a.vs<0?a.h:0}}).then(()=>{ if (F&&F.ger&&F.ger.id===a.id) { RDR.f=F; if (o) RDR.tt=o.t; gzBaslat({t:a.t,lat:a.lat,lon:a.lon,h:a.h,v:a.v,y:a.y,vs:a.vs}); } });
}
/* yükleme sürerken gerçek uçak ilerledi: başlangıç o anki yeridir */
function gerYer(dv,P){ const s=gerSimdi(dv.canli); return {...dv,lat:s.lat,lon:s.lon,alt:Math.min(s.h,P.ceil),hdg:dv.canli.y,v:Math.min(dv.v,P.cruise)}; }
function gerOlaylar(){
  $('ksFi').hidden=!ARA;
  if (window.LOCAL_TILES) $('bGercek').hidden=true;
  $('bGercek').onclick=()=>{ if (!ready) return; openSheet('gercekS'); GER.ac=performance.now(); gerListe(); }; $('gercekY').onclick=e=>{ const b=e.target.closest('button'); if (!b||b.dataset.y===GER.yer) return; GER.yer=b.dataset.y; const x=$('gercekY').scrollLeft; gerListe(); $('gercekY').scrollLeft=x; };
  $('gercekL').onclick=e=>{ const b=e.target.closest('button'); if (!b||performance.now()-GER.ac<450) return; if (b.dataset.t) { gerListe(); return; } const q=GER.L[+b.dataset.i]; if (q) gerBasla(q); };
}
