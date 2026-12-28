/* ---------- pencere rehberi: altından ve yanından geçilen yerleri anlatır ----------
   Yer listesi u/rehber.json'dur (araclar/rehber/yaz.py), ilk gerektiğinde iner. Kısa metin Vikipedi'den, yalnız yaklaşılan yerler için alınır: önce Wikidata'dan
   üç dildeki madde adları (50 yer tek istekte), sonra girişler (10 madde tek istekte). Gelmezse listedeki ad, yükseklik ve nüfus söylenir. Metinler CC BY-SA 4.0, kartta kaynağı yazar.
   Ayarlar: opt.reh dil ('tr','en','nl'), opt.rehG '3' yazı ve ses, '1' yalnız yazı, '2' yalnız ses, '0' kapalı. Sesi cihazın kendi konuşma sesidir. */
const REH={F:null,v:null,b:new Map(),m:{tr:new Map(),en:new Map(),nl:new Map()},ist:0,dur:0,bekle:0,soy:new Set(),son:null,bit:0,ko:0,t:0,sus:0,u:null,ac:false};
const REH_L={ tr:{ad:'Rehber',alt:'Altımızda',sag:'Sağımızda',sol:'Solumuzda',on:'İlerimizde',m:'metre',ft:'feet',n:q=>q>=1e6?`Nüfusu yaklaşık ${rehSay(q/1e6,'tr-TR')} milyon.`:`Nüfusu yaklaşık ${rehSay(q/1e3,'tr-TR')} bin.`,y:s=>`Yüksekliği ${s}.`,k:'tr-TR'},
  en:{ad:'Guide',alt:'Below us',sag:'On our right',sol:'On our left',on:'Ahead of us',m:'metres',ft:'feet',n:q=>q>=1e6?`About ${rehSay(q/1e6,'en-GB')} million people live here.`:`About ${rehSay(q/1e3,'en-GB')} thousand people live here.`,y:s=>`It is ${s} high.`,k:'en-GB'},
  nl:{ad:'Gids',alt:'Onder ons',sag:'Rechts van ons',sol:'Links van ons',on:'Voor ons',m:'meter',ft:'voet',n:q=>q>=1e6?`Er wonen ongeveer ${rehSay(q/1e6,'nl-NL')} miljoen mensen.`:`Er wonen ongeveer ${rehSay(q/1e3,'nl-NL')} duizend mensen.`,y:s=>`De hoogte is ${s}.`,k:'nl-NL'} };
const rehSay=(x,k)=>(x<10?Math.round(x*10)/10:Math.round(x)).toLocaleString(k);
const rehDil=()=>REH_L[opt.reh]?opt.reh:'tr', rehYazi=()=>opt.rehG==='1'||opt.rehG==='3', rehSes=()=>opt.rehG==='2'||opt.rehG==='3', rehVar=()=>!window.LOCAL_TILES&&!!F&&!F.uzay&&!F.ok&&!F.tur&&!F.zor&&!F.gor&&!gosVar(), rehAcik=()=>rehVar()&&opt.rehG!=='0';
/* yer türleri: en uzak anlatım mesafesi (km) */
const REH_UZ={m:90,s:45,l:50,i:60,y:30,u:35,b:20,v:25,c:35,R:9,k:35};
function rehListe(){ if (REH.v||REH.ist===2||performance.now()<REH.bekle) return; REH.ist=2; fetch('u/rehber.json').then(r=>{ if (!r.ok) throw 0; return r.json(); }).then(d=>{ REH.v=rehKur(d); }).catch(()=>{ REH.bekle=performance.now()+6e4; }).finally(()=>{ REH.ist=0; }); }
const rehApi=(h,q)=>fetch(`https://${h}/w/api.php?${new URLSearchParams({...q,format:'json',formatversion:'2',origin:'*'})}`).then(r=>{ if (!r.ok) { const e=new Error('rehber '+r.status); e.sn=+r.headers.get('retry-after')||120; throw e; } return r.json(); });
/* yaklaşılan yerlerin madde adları ve girişleri; aynı anda tek istek, hata olunca bekler */
function rehHazirla(){
  if (REH.ist||!REH.v||performance.now()<REH.dur) return; const L=rehDil(), S=rehBul(false,1.6), a=S.filter(e=>!REH.b.has(e.o.q)).map(e=>e.o.q), t=S.filter(e=>{ const b=REH.b.get(e.o.q); return b&&b[L]&&!REH.m[L].has(b[L]); }).slice(0,10).map(e=>REH.b.get(e.o.q)[L]); let is=null;
  if (a.length&&(!t.length||S.slice(0,4).some(e=>!REH.b.has(e.o.q)))) { const sayi=a.filter(q=>typeof q==='number').slice(0,50), ad=a.filter(q=>typeof q==='string').slice(0,20), al=(D,k)=>Object.values(D.entities||{}).forEach(e=>{ const s=e.sitelinks||{}, b={}; for (const l in REH.m) if (s[l+'wiki']) b[l]=s[l+'wiki'].title; if (k==='q') { if (e.id) REH.b.set(+e.id.slice(1),b); } else if (b.en) REH.b.set(b.en,b); }), O={action:'wbgetentities',props:'sitelinks',sitefilter:'trwiki|enwiki|nlwiki'};
    is=sayi.length?rehApi('www.wikidata.org',{...O,ids:sayi.map(q=>'Q'+q).join('|')}).then(D=>{ al(D,'q'); for (const q of sayi) if (!REH.b.has(q)) REH.b.set(q,{}); }):rehApi('www.wikidata.org',{...O,sites:'enwiki',titles:ad.join('|')}).then(D=>{ al(D,'ad'); for (const q of ad) if (!REH.b.has(q)) REH.b.set(q,{}); }); }
  else if (t.length) is=rehApi(L+'.wikipedia.org',{action:'query',prop:'extracts|pageprops',ppprop:'disambiguation',exintro:'1',explaintext:'1',exchars:'700',exlimit:'10',redirects:'1',titles:t.join('|')}).then(D=>{ const q=D.query||{}, Y=new Map([...(q.normalized||[]),...(q.redirects||[])].map(r=>[r.from,r.to])), E=new Map((q.pages||[]).map(p=>[p.title,p.pageprops&&'disambiguation' in p.pageprops?'':p.extract||''])); for (const x of t) { let y=x; for (let i=0;i<3&&Y.has(y);i++) y=Y.get(y); REH.m[L].set(x,rehOzet(E.get(y)||'')); } });
  if (is) { REH.ist=1; is.then(()=>{ REH.dur=performance.now()+2500; REH.hata=0; }).catch(e=>{ REH.hata=(REH.hata||0)+1; REH.dur=performance.now()+Math.min(600,(e.sn||20)*REH.hata)*1e3; }).finally(()=>{ REH.ist=0; }); }
}
/* girişten bir iki cümle: ayraç içleri ve okunuşlar atılır, en çok 240 harf (tek uzun cümle 340; cümle ortadan kesilmez, Türkçede yüklem sondadır); kan ve savaş geçen cümle alınmaz (çocuklar da oynuyor) */
const REH_KOTU=/katliam|soykırım|öldür|idam|işkence|tecavüz|intihar|terör|savaş|toplama kamp|massacre|genocide|kill|murder|execut|tortur|\brape|suicid|terror|concentration camp|\bwars?\b|battle|casualt|death|moord|doden|gedood|slachtoffer|concentratiekamp|martel|zelfdoding|oorlog/i, REH_KIS=/(?:^|[\s("'])(?:M\.Ö|M\.S|MÖ|MS|St|Mt|Dr|Sr|Jr|yy|bkz|ca|resp|o\.a|d\.w\.z|v|nr|ong|enz|bijv|v\.Chr|n\.Chr|No|km|m|U\.S|approx|\d{1,4}|[A-ZÇĞİÖŞÜ])\.$/;
function rehOzet(t){
  t=t.trim().split('\n')[0].replace(/\[[^\]]*\]/g,''); for (let i=0;i<5;i++) t=t.replace(/\s*\([^()]*\)/g,''); t=t.replace(/\s*\([^.]*$/,'').replace(/\s+([,.;:])/g,'$1').replace(/,\s*,/g,',').replace(/\s+/g,' ').trim();
  const C=[]; let b=0; for (const m of t.matchAll(/[.!?]['”"]?\s+(?=[A-ZÇĞİÖŞÜÂÎÉ0-9"“'])/g)) { const s=t.slice(b,m.index+m[0].length).trim(); if (REH_KIS.test(s)) continue; C.push(s); b=m.index+m[0].length; } C.push(t.slice(b).trim());
  let o=''; for (const c of C.slice(0,4)) { const kotu=REH_KOTU.test(c)||c.length<20||!/[^.][.!?]['”"]?$/.test(c); if (kotu) { if (o) break; continue; } if (o.length+c.length+1>240) break; o=(o+' '+c).trim(); if (o.length>150) break; }
  if (!o&&C[0].length>240&&C[0].length<340&&/[^.][.!?]$/.test(C[0])&&!REH_KOTU.test(C[0])) o=C[0]; return o;
}
const rehAd=(o,L)=>{ const b=REH.b.get(o.q); return b&&b[L]&&typeof o.q==='number'?b[L].replace(/\s*\(.*$|,.*$/,''):o.a?o.a[L==='tr'?0:L==='en'?1:2]:b&&b.en?b.en.replace(/\s*\(.*$|,.*$/,''):''; }, rehYaz=(o,L)=>{ const b=REH.b.get(o.q); return b&&b[L]&&REH.m[L].get(b[L])||''; };
/* satır: [tür, enlem, boylam, önem, değer, Wikidata no ya da İngilizce madde adı, üç dilde ad ya da 0, şekil?]; şekil 0,05 derecelik adımlarla fark dizisi (alan ya da ırmak çizgisi) */
function rehKur(d){ const G=new Map(), Y=d.map((q,i)=>{ const o={i,t:q[0],lat:q[1]*D2R,lon:q[2]*D2R,o:q[3],d:q[4],q:q[5],a:q[6]}; if (q[7]) { let y=0,x=0; o.g=[]; for (let j=0;j<q[7].length;j+=2) { y+=q[7][j]; x+=q[7][j+1]; o.g.push([y*.05,x*.05]); } const a=o.g.map(p=>p[0]), b=o.g.map(p=>p[1]); o.k=[Math.min(...a),Math.max(...a),Math.min(...b),Math.max(...b)]; } return o; });
  const koy=(y,x,o)=>{ const k=y*400+x; G.has(k)?G.get(k).push(o):G.set(k,[o]); }; for (const o of Y) { if (!o.g) koy(Math.floor(o.lat*R2D/3),Math.floor(o.lon*R2D/3),o); else for (let y=Math.floor(o.k[0]/3);y<=Math.floor(o.k[1]/3);y++) for (let x=Math.floor(o.k[2]/3);x<=Math.floor(o.k[3]/3);x++) koy(y,x,o); } return {Y,G}; }
const rehIc=(g,la,lo)=>{ let c=false; for (let i=0,j=g.length-1;i<g.length;j=i++) { const [a,b]=g[i],[d,e]=g[j]; if ((a>la)!==(d>la)&&lo<(e-b)*(la-a)/(d-a)+b) c=!c; } return c; };
/* çizgiye en yakın nokta */
function rehYakin(g,la,lo,kap){ const k=Math.cos(la*D2R); let en=1e9,q=null; for (let i=kap?0:1;i<g.length;i++) { const a=g[i?i-1:g.length-1],b=g[i],ax=(a[1]-lo)*k,ay=a[0]-la,dx=(b[1]-a[1])*k,dy=b[0]-a[0],u=clamp(-(ax*dx+ay*dy)/(dx*dx+dy*dy||1),0,1),x=ax+dx*u,y=ay+dy*u,d=x*x+y*y; if (d<en) { en=d; q=[la+y,lo+x/k]; } } return q; }
/* o anda anlatılabilecek yerler, en iyisi önde */
/* uzak>1: yalnız hazırlık için, daha geniş çevre */
function rehBul(hepsi,uzak){
  const L=rehDil(), S=[]; if (!REH.v) return S; const la=F.lat*R2D, lo=wrap(F.lon)*R2D, agl=Math.max(50,F.alt-F.gs), P={lat:F.lat,lon:F.lon}, gor=3570*Math.sqrt(agl)*.7, dy=Math.floor(la/3), gx=Math.min(6,Math.ceil(.9/3/Math.max(.05,Math.cos(F.lat)))), goz=new Set();
  for (let y=dy-1;y<=dy+1;y++) for (let x=-gx;x<=gx;x++) for (const o of REH.v.G.get(y*400+(((Math.floor(lo/3)+x+60)%120+120)%120-60))||[]) {
    if (goz.has(o)||!hepsi&&REH.soy.has(o.q)||!uzak&&!rehAd(o,L)) continue; goz.add(o); let p=o, ic=false; if (o.g) { ic=o.t!=='R'&&rehIc(o.g,la,lo); if (!ic) { const q=rehYakin(o.g,la,lo,o.t!=='R'); p={lat:q[0]*D2R,lon:q[1]*D2R}; } }
    const d=ic?0:dist(P,p), uz=Math.min(o.g&&o.t!=='R'?25e3:(REH_UZ[o.t]||30)*1e3*(.55+o.o/140),gor+(o.t==='m'?3570*Math.sqrt(o.d||0)*.5:0)); if (d>uz*(uzak||1)+(uzak?Math.min(6e4,F.v*(F.eff||1)*60):0)) continue; if (o.t==='s'&&F.from&&dist(p,F.from)<4e4&&!hepsi) continue;
    const r=ic?0:wrap(course(P,p)-F.hdg)*R2D, a=Math.abs(r), alt=ic||d<Math.max(1500,agl*.7); if (!alt&&a>115) continue; const on=!alt&&a<25;
    S.push({o,d,yer:alt?'alt':on?'on':r>0?'sag':'sol',s:o.o*(1-.55*d/uz)+(!alt&&a>=25&&a<100?6:0)-(on&&d>uz*.5?12:0)-(ic?8:0)-(uzak||rehYaz(o,L)?0:18)}); }
  return S.sort((a,b)=>b.s-a.s);
}
function rehMetin(e){ if (e.gok) return {...e.gok,vik:false}; const L=rehDil(), T=REH_L[L], ad=rehAd(e.o,L), m=rehYaz(e.o,L), v=e.o.d; let ek=m||''; if (e.o.t==='m'&&v>0) { const ft=opt.unit==='kt', s=`${Math.round(ft?v/.3048:v).toLocaleString(T.k)} ${ft?T.ft:T.m}`; if (ft||!ek.replace(/[.,\s]/g,'').includes(String(Math.round(v)))) ek=T.y(s)+(ek?' '+ek:''); } else if (e.o.t==='s'&&v>0&&!ek) ek=T.n(v); return {bas:`${T[e.yer]} ${ad}.`,ek,vik:!!m}; }
function rehGizle(sus){ const b=$('rehber'); if (b&&!b.hidden) b.hidden=true; if (sus&&REH.ko&&window.speechSynthesis) try { speechSynthesis.cancel(); } catch {} REH.son=null; REH.ko=0; }
function rehAnlat(e){
  const L=rehDil(), T=REH_L[L], m=rehMetin(e), t=performance.now(); REH.soy.add(e.o.q); rehGizle(true); REH.son=e; REH.sus=t; REH.bit=t+Math.max(5000,2200+(m.bas+m.ek).length*62);
  let ses=false; if (rehSes()&&(F.eff||1)<=4&&window.speechSynthesis&&window.SpeechSynthesisUtterance) try { const v=telSes(L,'R'); if (v) { const u=new SpeechSynthesisUtterance(m.bas+' '+m.ek); u.voice=v; u.lang=v.lang; u.rate=.98; const son=()=>{ if (REH.son===e) { REH.ko=0; REH.bit=Math.min(REH.bit,performance.now()+1500); } }; u.onend=son; u.onerror=son; REH.u=u; REH.ko=1; REH.bit+=9000; speechSynthesis.speak(u); ses=true; } else if (v===null&&!REH.uyar) { REH.uyar=1; toast('Bu cihazda bu dilin sesi yok, rehber yazıyla gösterilecek.',5000); } } catch {}
  if (rehYazi()||!ses&&REH.uyar) { const b=$('rehber'); b.lang=L; b.children[0].textContent=T.ad; b.children[1].textContent=m.bas+' '; b.children[2].textContent=m.ek; b.children[3].hidden=!m.vik; if (m.vik) b.children[3].firstElementChild.href=`https://${L}.wikipedia.org/wiki/${encodeURIComponent(REH.b.get(e.o.q)[L].replace(/ /g,'_'))}`; b.hidden=false; b.scrollTop=0; }
}
function rehSil(){ rehGizle(true); rehMenu(false); REH.F=null; REH.soy.clear(); }
function rehTick(dt){
  const b=$('bRehber'), v=rehVar(); if (b.hidden===v) b.hidden=!v; if (!v) { if (REH.F) rehSil(); return; } const t=performance.now(); if (REH.F!==F) { rehSil(); REH.F=F; REH.sus=t-2e4; }
  if (F.over) { if (REH.son) rehGizle(true); return; } if (REH.son&&(t>REH.bit||opt.rehG==='0'||TEL.son&&!REH.ko)) rehGizle(true); if (F.paused) { if (REH.ko) rehGizle(true); return; }
  if ((REH.t-=dt)>0||opt.rehG==='0') return; REH.t=1; rehListe(); if (!F.ground||F.v>30) rehHazirla();
  const agl=F.alt-F.gs, p=F.plan; if (REH.son||TEL.son||TEL.q.length||F.acil||F.ground||agl<250||F.phase==='final'||F.to&&p&&p.D&&dist(F,F.to)<p.D*1.6||t-REH.sus<3e4) return;
  const gk=gokBul()[0]; if (gk&&(REH.n=(REH.n||0)+1)%2&&t-REH.sus>4e4) { rehAnlat(gk); return; }
  const e=rehBul()[0], es=Math.max(8,58-(t-REH.sus-3e4)/1000*.45); if (e&&e.s>es) rehAnlat(e);
}
/* uçuştaki menü */
const REH_G=[['3','Yazı ve ses'],['1','Yalnız yazı'],['2','Yalnız ses'],['0','Kapalı']], REH_D=[['tr','Türkçe'],['en','English'],['nl','Nederlands']];
function rehMenu(on){ const m=$('rehM'); if (on) { viewMenu(false); warpMenu(false); const S=(L,k)=>`<div>${L.map(([v,a])=>`<button data-k="${k}" data-v="${v}" aria-pressed="${opt[k]===v}">${a}</button>`).join('')}</div>`; m.innerHTML=`<button data-k="ne">Ne görüyorum?</button>${NIGHT.d>.6?`<button data-k="gok" aria-pressed="${opt.gok==='2'}">Takımyıldızları göster</button>`:''}${S(REH_G,'rehG')}${S(REH_D,'reh')}`; } m.hidden=!on; $('bRehber').setAttribute('aria-expanded',!!on); }
function rehSec(k,v){ opt[k]=v; optYaz(); rehGizle(true); REH.uyar=0; if (opt.rehG!=='0') { rehListe(); REH.sus=Math.min(REH.sus,performance.now()-2.4e4); } }
function rehSor(){ if (opt.rehG==='0') rehSec('rehG','3'); if (!REH.v&&!gokGorunur()) { rehListe(); toast('Rehber hazırlanıyor, birazdan yine dokun.'); return; } const S=[...gokBul(true).slice(0,4),...rehBul(true)], y=S.filter(q=>!REH.soy.has(q.o.q)), e=y.find(q=>!!q.gok!==REH.gs)||y[0]||S[0]; REH.gs=!!(e&&e.gok); if (!e) { toast(F.alt-F.gs<250?'Biraz yükselince anlatacak yer çıkar.':'Yakında anlatacak bir yer yok.'); return; } telGizle(true); rehAnlat(e); }
function rehOlaylar(){ $('bRehber').onclick=()=>rehMenu($('rehM').hidden); $('rehX').onclick=()=>rehGizle(true); $('rehM').onclick=e=>{ const b=e.target.closest('button'); if (!b) return; const {k,v}=b.dataset; if (k==='ne') { rehMenu(false); rehSor(); return; } if (k==='gok') { opt.gok=opt.gok==='2'?'1':'2'; optYaz(); rehMenu(true); return; } rehSec(k,v); rehMenu(true); };
  /* iOS konuşmayı ancak bir dokunuşun içinde açar: ilk dokunuşta sessiz bir söz */
  const ac=()=>{ if (REH.ac||!window.speechSynthesis||!window.SpeechSynthesisUtterance) return; REH.ac=true; try { const u=new SpeechSynthesisUtterance(' '); u.volume=0; speechSynthesis.speak(u); } catch {} }; addEventListener('click',ac,true); addEventListener('touchend',ac,true); }
