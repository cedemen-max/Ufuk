/* ---------- istediğin yere git: dünyanın herhangi bir noktasının üstünde başlayan uçuş ----------
   Yer adı önce rehberin listesinde (u/rehber.json, çevrimdışı), yetmezse Wikidata'da (CC0, anahtarsız) aranır: önce koordinatı olan maddeler, sonra adları. Yazma durunca tek istek gider,
   sonuç oturumda saklanır, hata olunca retry-after kadar beklenir. Haritaya dokunarak ya da konumla da seçilir; konum hiçbir yere kaydedilmez ve aramaya yazılmaz.
   Seçilen yer GEZ.n'dedir ve ana ekranda "Nereden"in yerine geçer. Varış yoksa otopilot yerin çevresinde dolanır (F.gez, gezPilot), varsa oraya uçar. Son beş yer oyuncuya ayrı ufuk.yerler'dedir. */
const GEZ={n:null,sec:0,L:[],S:new Map(),dur:0,ist:0,t:0,no:0,yaz:''};
const GEZ_TUR={m:'Dağ',s:'Şehir',l:'Göl',i:'Ada',k:'Deniz',B:'Bölge',R:'Irmak',u:'Dünya mirası',y:'Yapı',v:'Şelale',b:'Geçit',c:'Burun'}, GEZ_IK='<svg viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="M12 2a7 7 0 0 0-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 0 0-7-7zm0 4.500a2.500 2.500 0 1 1 0 5 2.500 2.500 0 0 1 0-5z"/></svg>';
const gezBas=()=>GEZ.n||sel.from, gezSon=()=>{ const L=store.get('yerler',[]); return Array.isArray(L)?L.filter(y=>y&&typeof y.ad==='string'&&Number.isFinite(y.lat)&&Number.isFinite(y.lon)).slice(0,5):[]; };
const gezYakin=(p,k)=>(nearAir(p,k,a=>a.t==='L'||a.t==='M'||a.t==='S')[0]||[])[1]||null;
/* ---- arama ---- */
function gezListede(q){
  if (!REH.v) return []; const f=fold(q), A=[]; for (const o of REH.v.Y) { if (!o.a||o.t==='B'&&o.g&&!o.lat) continue; if (!o.f) o.f=o.a.map(fold); let p=0; for (const a of o.f) p=Math.max(p,a===f?3:a.startsWith(f)?2:f.length>3&&a.includes(' '+f)?1:0); if (p) A.push([p*1e3+o.o,o]); }
  return A.sort((a,b)=>b[0]-a[0]).slice(0,6).map(([,o])=>({ad:o.a[0],alt:gezAlt(o),lat:o.lat,lon:o.lon}));
}
const gezAlt=o=>{ const a=gezYakin(o,300); return `${GEZ_TUR[o.t]||'Yer'}${a?', '+country(a.cc):''}`; };
/* "41,07 30,2" gibi yazılan koordinat */
function gezKoor(q){ const m=q.trim().match(/^(-?\d{1,2}(?:[.,]\d+)?)[\s,;]+(-?\d{1,3}(?:[.,]\d+)?)$/); if (!m) return null; const a=+m[1].replace(',','.'), b=+m[2].replace(',','.'); return Math.abs(a)<=80&&Math.abs(b)<=180?{ad:'Seçtiğin nokta',alt:`${a}, ${b}`,lat:a*D2R,lon:b*D2R}:null; }
const gezApi=q=>fetch('https://www.wikidata.org/w/api.php?'+new URLSearchParams({...q,format:'json',formatversion:'2',origin:'*'})).then(r=>{ if (!r.ok) { const e=new Error('yer '+r.status); e.sn=+r.headers.get('retry-after')||30; throw e; } return r.json(); });
async function gezAra(q){
  const k=fold(q); if (GEZ.S.has(k)||GEZ.ist) return; if (performance.now()<GEZ.dur) { GEZ.yaz='Arama şu an yoğun. Birazdan yeniden dene ya da haritadan seç.'; gezCiz(); return; }
  GEZ.ist=1; GEZ.yaz='Aranıyor…'; gezCiz(); try {
    const d=await gezApi({action:'query',list:'search',srsearch:q.replace(/[":~*?\\]/g,' ')+' haswbstatement:P625',srlimit:'10',srprop:''}), ids=((d.query||{}).search||[]).map(x=>x.title).filter(x=>/^Q\d+$/.test(x)); let L=[];
    if (ids.length) { const e=(await gezApi({action:'wbgetentities',ids:ids.join('|'),props:'labels|descriptions|claims',languages:'tr|en',languagefallback:'1'})).entities||{}; L=ids.map(i=>{ const x=e[i]||{}, s=o=>o&&((o.tr||o.en||{}).value)||'', c=(((((x.claims||{}).P625||[])[0]||{}).mainsnak||{}).datavalue||{}).value; if (!c||c.globe&&!/Q2$/.test(c.globe)||Math.abs(c.latitude)>80||!s(x.labels)) return null; return {ad:s(x.labels),alt:s(x.descriptions),lat:c.latitude*D2R,lon:c.longitude*D2R}; }).filter(Boolean); const z=x=>fold(x.ad)===k?0:1; L.sort((a,b)=>z(a)-z(b)); }
    GEZ.S.set(k,L); GEZ.yaz='';
  } catch (e) { GEZ.dur=performance.now()+Math.min(120,e.sn||8)*1e3; GEZ.yaz=e.sn?'Arama şu an yoğun. Birazdan yeniden dene ya da haritadan seç.':'Arama yapılamadı. Bağlantını denetle ya da haritadan seç.'; }
  GEZ.ist=0; const y=$('q').value.trim(); if (field==='gez'&&!$('search').hidden) { gezCiz(); if (fold(y)!==k&&y.length>2&&!GEZ.S.has(fold(y))) gezSonuc(); }
}
/* results() içinden: arama kutusu bu kipteyken */
function gezSonuc(){ rehListe(); if (!REH.v&&!GEZ.bk) { GEZ.bk=setInterval(()=>{ if (REH.v||$('search').hidden) { clearInterval(GEZ.bk); GEZ.bk=0; if (REH.v&&field==='gez'&&!$('search').hidden) gezCiz(); } },300); } clearTimeout(GEZ.t); const q=$('q').value.trim(); if (performance.now()>GEZ.dur) GEZ.yaz=''; gezCiz(); if (q.length>2&&!gezKoor(q)&&!GEZ.S.has(fold(q))) { if (!GEZ.ist) GEZ.yaz='Aranıyor…'; gezCiz(); GEZ.t=setTimeout(()=>{ if (field==='gez'&&$('q').value.trim()===q) gezAra(q); },650); } }
function gezCiz(){
  const q=$('q').value.trim(), b=$('res'), ko=gezKoor(q); let h='', L=[];
  if (!q) { L=gezSon(); h=`<div class="gzT"><button data-gez="harita">Haritadan seç</button><button data-gez="konum">Bulunduğum yer</button></div><p>Şehir, köy, ada, dağ ya da ünlü bir yer yaz. Uçuş tam üstünde başlar. Sokak adresi aranmaz.</p>${L.length?'<p><b>Son yerlerin</b></p>':''}`; }
  const son=L.length; if (!q&&!window.LOCAL_TILES&&opt.bina!=='0') L=L.concat(unYerler().filter(u=>!L.some(y=>dist(y,u)<60)));
  if (ko) L=[ko]; else if (q) { L=gezListede(q); for (const x of GEZ.S.get(fold(q))||[]) if (!L.some(y=>fold(y.ad)===fold(x.ad)&&dist(x,y)<15e3)) L.push(x); }
  if (q&&!ko&&!L.length&&!GEZ.yaz&&q.length>2&&GEZ.S.has(fold(q))) h='<p>Bu adla bir yer bulunamadı. Yazımı denetle ya da haritadan seç.</p>'; if (q&&GEZ.yaz) h=`<p role="status">${GEZ.yaz}</p>`;
  GEZ.L=L; b.innerHTML=h+L.map((x,i)=>(!q&&i===son?'<p><b>Ünlü yapılar</b></p>':'')+`<button data-gez="${i}"><b class="l">${GEZ_IK}</b><span>${esc(x.ad)}<small>${esc(x.alt||'')}</small></span></button>`).join('')+(q&&L.length&&!ko?'<p><small>Yer bilgisi: Wikidata (CC0), Natural Earth</small></p>':'');
}
/* ---- seçim ---- */
function gezSec(y,sakla){
  GEZ.n={ad:y.ad,alt:y.alt||'',lat:y.lat,lon:y.lon,el:0,code:'',cc:''}; GEZ.sec=0; if (sakla) store.set('yerler',[{ad:y.ad,alt:y.alt||'',lat:y.lat,lon:y.lon},...gezSon().filter(x=>dist(x,y)>500)].slice(0,5));
  if (sel.plane.uzay) { uzAnaKapat(); sel.plane=PLANES[0]; } sel.to=null; closeSheets(); try { elevTile(9,...gezKaro(y,9)).catch(()=>{}); } catch {} paintHome(); ucakOrtala(); homeView(); home.tr=Math.min(home.tr||4e6,3.2e6);
}
const gezKaro=(p,z)=>{ const n=2**z; return [Math.floor((p.lon/Math.PI+1)/2*n)%n,clamp(Math.floor(mercY(p.lat)*n),0,n-1)]; };
function gezBirak(){ GEZ.n=null; GEZ.sec=0; }
function gezTikla(v){
  if (v==='harita') { GEZ.sec=1; closeSheets(); if (sel.plane.uzay) { uzAnaKapat(); sel.plane=PLANES[0]; paintHome(); } home.spin=false; $('homeInfo').textContent='Dünyayı çevir, yakınlaştır ve istediğin noktaya dokun.'; rehListe(); return; }
  if (v==='konum') { if (!navigator.geolocation) { toast('Bu tarayıcı konum vermiyor. Yer adını yaz ya da haritadan seç.',4500); return; } toast('Konum bekleniyor…',3000); const me=++GEZ.no; navigator.geolocation.getCurrentPosition(p=>{ if (me!==GEZ.no||F||busy||$('search').hidden) return; const c=p.coords; if (Math.abs(c.latitude)>80) return; gezSec({ad:'Bulunduğun yer',lat:c.latitude*D2R,lon:c.longitude*D2R}); },()=>toast('Konum izni verilmedi. Yer adını yaz ya da haritadan seç.',4500),{enableHighAccuracy:false,timeout:12000,maximumAge:3e5}); return; }
  const y=GEZ.L[+v]; if (y) gezSec(y,y.ad!=='Seçtiğin nokta');
}
/* haritada dokunulan nokta: yakında bilinen bir yer varsa adıyla */
function gezNokta(p){
  if (Math.abs(p.lat)>80*D2R) return; let e=null, u=25e3; if (REH.v) for (const o of REH.v.Y) if (!o.g&&o.a&&'silyuv'.includes(o.t)&&Math.abs(o.lat-p.lat)<.006) { const d=dist(p,o); if (d<u) { u=d; e=o; } }
  gezSec({ad:e?(u<4e3?e.a[0]:e.a[0]+' yakını'):'Seçtiğin nokta',alt:e?gezAlt(e):'',lat:p.lat,lon:p.lon});
}
/* ---- uçuş ---- */
const gezR=(P,v)=>P.heli?650:Math.max(900,v*v/(G*Math.tan(20*D2R))*1.15), gezH=(P,r)=>P.heli?230:clamp(r*.36,380,1100);
async function gezUc(){
  const n=GEZ.n, P=sel.plane, to=sel.to, a=gezYakin(n,400)||gezYakin(n,4000)||byCode.get('IST'); if (!n||busy||!ready) return; const v=P.heli?24:Math.max(P.vr*1.3,Math.min(P.cruise*.75,88)), r=gezR(P,v), fb=$('fly'), ft=fb.textContent; fb.disabled=true; fb.textContent='Arazi hazırlanıyor';
  if (ELEV.on) await Promise.race([Promise.all([0,1,2,3].map(k=>elevTile(11,...gezKaro(dest(n,k*Math.PI/2,r),11)).catch(()=>{}))),new Promise(k=>setTimeout(k,5000))]); fb.disabled=false; fb.textContent=ft; if (F||GEZ.n!==n) return;
  const z=p=>Math.max(0,elevAt(p,11)??elevAt(p,9)??0), el=z(n); let b=null, bh=1e9; for (let k=0;k<12;k++) { const q=dest(n,k*Math.PI/6,r), h=Math.max(z(q),z(dest(n,k*Math.PI/6-.35,r)),z(dest(n,k*Math.PI/6-.7,r))); if (h<bh-15) { bh=h; b={...q,hdg:wrap(k*Math.PI/6-Math.PI/2)}; } }   // çevredeki en alçak yerden başla
  if (to) b.hdg=course(b,to); ucusSil(); const alt=Math.max(el,bh)+gezH(P,r)+(to?250:0); return startFlight(a,to,P,'hava',{yeni:1,gez:{ad:n.ad,lat:n.lat,lon:n.lon,el},lat:b.lat,lon:b.lon,hdg:b.hdg,gs:bh,alt,v,thr:.55,total:to?dist(b,to):0});
}
/* startFlight içinden */
function gezKur(dv){ const g=dv&&dv.gez; if (!g||!Number.isFinite(g.lat)||!Number.isFinite(g.lon)) return; F.gez={ad:String(g.ad||'').slice(0,60),lat:g.lat,lon:g.lon,el:+g.el||0,code:'',z:+g.el||0,boy:0,t0:F.t}; if (!F.to) F.auto=true; $('pF').textContent=F.to?'Yer':F.gez.ad.length>18?F.gez.ad.slice(0,17)+'…':F.gez.ad; paintHud(); if (g.gem) dzKur(g.gem); }
/* otopilot: yeri solunda tutarak çevresinde döner */
function gezPilot(dt,o){
  const P=F.P, g=F.gez, v=Math.max(F.v,1), lim=Math.min(P.bank,28)*D2R; o.v=P.heli?(g.gem&&DNZ.T?clamp(DNZ.T.v*1.9,24,P.cruise):24):Math.max(P.vr*1.25,Math.min(P.cruise*.75,88)); const r=gezR(P,o.v), d=dist(F,g), h=elevAt(g,9); if (h!==undefined&&Math.abs(h-g.el)>30&&!g.oy&&!g.gem) { g.oy=1; g.el=g.z=Math.max(g.el,h); }
  const trk=course(F,g)+Math.PI/2-clamp((d-r)/r*1.5,-.9,1.5), e=wrap(rzBas(trk)-F.hdg); o.roll=clamp((d<r*2.2?-Math.atan(v*v/(G*r))*(P.heli?.6:1):0)+e*1.35,-lim,lim);
  const vs=clamp((Math.max(g.el+gezH(P,r),terrainSafe(P.heli?160:230))-F.alt)*.09,-Math.min(P.climb,6),P.climb); if (P.heli) { o.gam=null; o.vs=vs; } else o.gam=Math.asin(clamp(vs/v,-.35,.3)); return o;
}
const gezIn=()=>{ const a=acilAday('',false)[0]; return a&&!F.ground&&!F.to?[[`${acilAd(a)} havaalanına in`,()=>{ const me=F, ad=F.gez.ad; F.paused=false; turIn(me,a); $('pF').textContent='Yer'; }]]:[]; };
