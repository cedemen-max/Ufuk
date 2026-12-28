/* ---------- kule görevlisi: iniş ve kalkış iznini oyuncu verir ----------
   Kule sahnesinin (kule.js) üstünde çalışır: F.kg doluyken kulTick, gerçek noktalar yerine kgTick'i yürütür; çizim, kamera ve seçme kuleninkidir (KUL.U).
   Tek pist kullanılır (KG.W). Uçakların evresi q.ev: gel > son > rule > cik > park, kapi > taksi > hiza > kos > tir.
   İzinsiz inen, dolu piste inen ya da kalkan olmaz: pilot kendisi pas geçer ya da bekler. Puan ve ceza yoktur, oyun yalnız uyarır.
   "Gerçek uçaklarla" kipinde o an gerçekten gelen ve kalkmaya hazırlanan uçaklar gerçek yerlerinden devralınır; ondan sonra oyuncuyu dinler, gerçeğinden ayrılırlar. Gerçek uçağa hiçbir etkisi yoktur. */
const KG={W:null,kip:'',t:0,no:0,in:0,ka:0,ts:0,tk:0,T:[],son:null,hav:new Map(),gor:new Set(),uy:new Map(),dolu:null}, KG_H=460, KG_KIP={sakin:{n:4,a:[130,180],k:[110,160]},yogun:{n:9,a:[88,120],k:[75,105]},canli:{n:9}};
const KG_S={
  tr:{gel:'Kule, {a}. İniş izni istiyorum.',in:'Anlaşıldı, iniyorum. {a}.',bek:'Bekleme turu atıyorum. {a}.',yak:'Yaklaşmayı sürdürüyorum. {a}.',pas:'Pas geçiyorum. {a}.',izinsiz:'{a}. İzin alamadım, pas geçiyorum.',dolu:'{a}. Pist dolu, pas geçiyorum.',yuk:'{a}. Çok yüksekteyim, yeniden deniyorum.',hat:'{a}. Son yaklaşmadayım, iniş izni bekliyorum.',cik:'{a}. Pistten çıktım, teşekkürler.',haz:'Kule, {a}. Kalkışa hazırım.',gir:'Piste girip bekliyorum. {a}.',kal:'Kalkıyorum. {a}.',kbek:'Bekliyorum. {a}.',kdolu:'{a}. Pist dolu, bekliyorum.',kyak:'{a}. İnen uçak çok yakın, bekliyorum.',git:'{a}. Teşekkürler, iyi günler.',yakin:'{a}. Yakınımda uçak var, yükselip bekliyorum.'},
  en:{gel:'Tower, {a}, request landing.',in:'Cleared to land, {a}.',bek:'Holding, {a}.',yak:'Continuing approach, {a}.',pas:'Going around, {a}.',izinsiz:'{a}, no clearance, going around.',dolu:'{a}, runway occupied, going around.',yuk:'{a}, too high, going around.',hat:'{a}, short final, waiting for clearance.',cik:'{a}, runway vacated, thank you.',haz:'Tower, {a}, ready for departure.',gir:'Line up and wait, {a}.',kal:'Cleared for takeoff, {a}.',kbek:'Holding, {a}.',kdolu:'{a}, runway occupied, holding short.',kyak:'{a}, traffic on short final, holding.',git:'{a}, thank you, good day.',yakin:'{a}, traffic close, climbing and holding.'}};
const KG_EMIR={in:['İnebilirsin','Cleared to land.'],bek:['Bekle','Hold.'],yak:['Yaklaş','Continue approach.'],pas:['Pas geç','Go around.'],kal:['Kalkabilirsin','Cleared for takeoff.'],gir:['Piste gir, bekle','Line up and wait.'],kbek:['Bekle','Hold short.']};
const kgVr=t=>MD_VR[t]||clamp((PLANES.find(p=>p.id===t)||{vr:70}).vr,30,82), kgAl=p=>{ const d=V2.sub(p,KG.W.o); return [V2.dot(d,KG.W.u),V2.dot(d,KG.W.n)]; }, kgP=(al,cr)=>V2.add(V2.add(KG.W.o,KG.W.u,al),KG.W.n,cr), kgAra=a=>a[0]+Math.random()*(a[1]-a[0]);
const kgHavada=q=>q.ev==='gel'||q.ev==='son', kgAktif=q=>q.ev!=='park'&&q.ev!=='cik'&&!(q.ev==='tir'&&q.h>150);
/* ---- kurma ---- */
/* oyunun kipini açar; ekran "Gerçek uçuşlar"ın kule bölümüdür (yükleme yazısı orada görünür) */
function kgAc(kod,kip){ if (busy||!ready) return; openSheet('gercekS'); GER.ac=performance.now(); ++GER.no; if (KUL.mod!=='kule'||KUL.yer!==kod) { KUL.mod='kule'; KUL.yer=kod; for (const b of $('gercekT').children) b.setAttribute('aria-selected',b.dataset.m==='kule'); kulCip(kod); } SES.n1=0; sesAc(); if (window.speechSynthesis) try { speechSynthesis.getVoices(); } catch {} return kulBasla(byCode.get(kod),kip); }
/* hem inilip çıkılabilen hem kalkılabilen pist başı. oy: gerçek uçakların kullandığı baş */
function kgPist(I,oy){
  if (!I||!I.G||!I.stands.length) return null; const A=[]; for (const r of I.rws) for (const g of [1,-1]) { const h=g>0?r.hdg:wrap(r.hdg+Math.PI), k=oy&&oy.find(o=>o.r===r&&o.g===g); A.push([(k?k.n*1e5:0)+Math.min(r.len,3200)+(RZ.v>1?Math.cos(h-RZ.y)*RZ.v*150:g>0?1:0),r,g,h]); }
  A.sort((a,b)=>b[0]-a[0]); for (const [,r,g,h] of A.slice(0,8)) { if (r.len<900) continue; const R=turnR(UCAK.dargovde), td=Math.min(400,r.len*.16), x=taxiOut(I,r,g,R), y=taxiIn(I,r,g,td,r.len<1500?38:66,R); if (!x||!x.path||mdBekleme(x.path,r)<25||!y||!y.make(V2.add(g>0?r.A:r.B,r.u,g*td))) continue; const u=[r.u[0]*g,r.u[1]*g]; return {r,g,h,u,n:[-u[1],u[0]],o:g>0?r.A:r.B,len:r.len,td,id:r.id[g>0?0:1],kisa:r.len<1700}; }
  return null;
}
function kgKur(kip){
  const I=KUL.I; Object.assign(KG,{kip,t:0,no:0,in:0,ka:0,T:[],son:null,hav:new Map(),gor:new Set(),uy:new Map(),dolu:null,ist:null,sor:0,sorT:-1e9,yuk:0,gz:0,ls:null,ks:null,bas:performance.now(),dur:0,kz:0,az:0}); KG.W=kgPist(I,KG.oy); KG.oy=null; if (!KG.W) return false; KG.W.el=mdH(I,kgP(KG.W.td,0)); F.kg=1; F.kgw=1; $('hud').classList.add('kgor');
  /* oyunun uçaklarına birkaç park yeri ayrılır: süs uçakları (meydan.js) oraya konmaz */
  const S=bosYer(I).slice().sort((a,b)=>a.k-b.k), L=[]; for (const s of S) { if (L.length>9) break; const p=I.G.N[s.n].p; if (L.every(q=>V2.dist(q,p)>70)) L.push(p); } KG.ayr=L;
  const c=kip==='canli'; KG.ts=c?1e9:12; KG.tk=c?1e9:4; if (!c) { kgKalkan(1); kgKalkan(0,1); kgGelen(10800); if (kip==='yogun') { kgGelen(18500); KG.tk=20; KG.ts=95; } else { KG.tk=70; KG.ts=120; } } else { KG.bosT=0; kgCanli(); }
  const q=[...KUL.U.values()].find(q=>q.ev==='gel'); if (q) { KUL.ilkB=0; kulSec(q.id); } return true;
}
const kgTipSec=()=>{ const r=Math.random(), L=KG.W.len; return KG.W.kisa?(L<1200?'egitim':r<.6?'turboprop':'egitim'):L>2900&&r<.22?'genisgovde':r<.36?'turboprop':r<.46?'isjeti':r<.52&&L>2900?'dev':'dargovde'; };
function kgYeni(x){ const no=++KG.no, q={id:'kg'+no,no,ad:'CNR'+(100+Math.floor(Math.random()*890)),tip:'dargovde',N:[],kod:'',r:'',v:0,h:0,agl:0,zem:undefined,zt:0,hdg:0,pit:0,rol:0,vs:0,x:0,y:0,m:null,g:null,s:0,t:0,dur:0,wp:[],izin:0,ist:null,oyun:1,...x}; q.gt=KUL_GT[q.tip]; q.renk=mdRenk(trRenk(q.ad)); q.vr=kgVr(q.tip); if (q.p===undefined) q.p=[0,0]; kgYer(q,0); KUL.U.set(q.id,q); return q; }
const kgSil=q=>{ q.bitti=1; mdKaldir(q); if (q.st) delete q.st.dolu; KUL.U.delete(q.id); if (KUL.sec===q.id) kulSec(null); };
/* bir kalkan: bas 1 bekleme noktasına yakın başlar, 2 kapıda bekler. Boşta duran inmiş oyun uçağı varsa o kalkar */
function kgKalkan(bas,kapi){
  const I=KUL.I, W=KG.W, U=[...KUL.U.values()]; let q=!bas&&!kapi&&U.find(q=>q.ev==='park'&&q.oyun&&q.t>45&&q.st), tip=q?q.tip:kgTipSec(), S=q?[q.st]:bosYer(I).filter(s=>KG.ayr.some(p=>V2.dist(p,I.G.N[s.n].p)<5)&&!U.some(o=>o.yer&&V2.dist(o.p,I.G.N[s.n].p)<60)); if (!S.length) S=bosYer(I); S=S.slice().sort(()=>Math.random()-.5).slice(0,5);
  for (const s of S) { const t=taxiOut(I,W.r,W.g,turnR(UCAK[tip]),s.n); if (!t||!t.path) continue; const b=mdBekleme(t.path,W.r); if (b<25) continue; const P=t.path; if (!q) q=kgYeni({tip,p:P.p[0]}); else { q.ad='CNR'+(100+Math.floor(Math.random()*890)); q.indi=false; } const eski=!!q.m||q.t>0; Object.assign(q,{ev:'kapi',P,bek:b,s:0,t:0,st:s,ist:null,izin:0,soz:0,gs:0,cs:0,hat:0,pasN:0,itme:0,gec:0,onu:undefined,blk:null}); s.dolu=1; const uz=bas?90:1300; if (b>uz&&!eski) { const s0=b-uz; if (!U.some(o=>o!==q&&o.yer&&V2.dist(o.p,pathAt(P,s0).p)<120)) { q.s=s0; q.ev='taksi'; delete s.dolu; q.st=null; } } if (!eski) q.hdg=kgYol(q)+(q.ev==='kapi'?Math.PI:0); q.p=pathAt(P,q.s).p; q.bas=kapi?25:4; return q; }
  return null;
}
/* bir gelen: sıradakilerle arası açık bir yerden girer. uz: piste kalan yol (m) */
function kgGelen(uz){
  const y=Math.random()<.5?1:-1, W=KG.W, A=uz?[[-uz,0]]:[[-16500,y*2500*Math.random()],[-9500,y*8500],[2500,y*4200],[-4000,y*9000]].sort(()=>Math.random()-.5); for (const [al,cr] of A) { const tip=kgTipSec(), vr=kgVr(tip), g=[al,cr], h=uz?Math.min(620,(W.td+uz)*.0524):640, q={p:kgP(al,cr),h,v:vr*1.25,tip,ev:'gel',hdg:W.h,vr,wp:kgRota(al,cr,h)}; const T=kgKalan(q)/q.v; if (!uz&&[...KUL.U.values()].some(o=>kgHavada(o)&&(Math.abs(kgKalan(o)/o.v-T)<(KG.kip==='sakin'?100:72)||V2.dist(o.p,q.p)<3500))) continue; const w=q.wp[0]||[0,0]; q.hdg=kgYon(q.p,kgP(w[0],w[1])); const n=kgYeni(q); kgIste(n,'in','gel'); return n; }
  return null;
}
const kgYon=(a,b)=>Math.atan2(b[0]-a[0],b[1]-a[1]), kgYol=q=>{ const a=pathAt(q.P,q.s).p, b=pathAt(q.P,q.s+6).p; return kgYon(a,b); };
/* bulunduğu yerden son yaklaşmaya giden noktalar (pist eksenine göre: ileri, sol) */
function kgRota(al,cr,h,s=0){ const f=7000+Math.max(0,h-KG_H)*7; if (al<-f+800&&Math.abs(cr)<(-f-al)*.9+1500) return [[-f+300,0]]; const y=s||Math.sign(cr)||1, L=[]; if (al>-f+1500&&Math.abs(cr)<2600) L.push([Math.max(al+(al>-2500?1500:-1500),-f),y*3400]); if (al>-f+1500) L.push([-f+500,y*3600]); L.push([-f-1700,y*1500]); return L; }
const kgKalan=q=>{ if (q.ev==='son') return Math.max(0,-kgAl(q.p)[0]); let p=kgAl(q.p), d=0; for (const w of q.wp) { d+=Math.hypot(w[0]-p[0],w[1]-p[1]); p=w; } return d+Math.max(0,-p[0]); };
/* ---- pist ---- */
const kgPistte=q=>q.ev==='hiza'||q.ev==='kos'||q.ev==='rule'||q.ev==='tir'&&q.h<40&&kgAl(q.p)[0]<KG.W.len*.7||q.ev==='cik'&&Math.abs(kgAl(q.p)[1])<KG.W.r.w/2+UCAK[q.tip].len*.5+2||q.ev==='son'&&kgAl(q.p)[0]>-150;
const kgDolu=h=>{ for (const q of KUL.U.values()) if (q!==h&&kgPistte(q)) return q; return null; }, kgKisa=(h,m)=>{ let e=null, b=m; for (const q of KUL.U.values()) if (q!==h&&q.ev==='son') { const d=-kgAl(q.p)[0]; if (d<b) { b=d; e=q; } } return e; };
/* ---- izinler ---- */
function kgIste(q,ne,soz){ q.ist=ne; q.istT=KG.t; if (soz) kgSoyle(q,soz); KG.lt=0; }
function kgPas(q,soz){ const [al,cr]=kgAl(q.p), y=kgYan(); Object.assign(q,{ev:'gel',izin:0,bk:0,hed:KG_H,pasN:(q.pasN||0)+1,wp:[[Math.max(al+2200,KG.W.len*.75),y*900],[Math.max(al+4200,KG.W.len+2600),y*2600],[KG.W.len*.5,y*3800],...kgRota(-2000,y*3600,KG_H,y)]}); if (soz) kgSoyle(q,soz); q.ist='in'; q.istT=KG.t; }
/* pas geçenler kulenin karşı yanına döner */
const kgYan=()=>kgAl(F.kule.c)[1]>0?-1:1;
function kgEmir(q,k){
  if (!q||q.bitti||F.paused) return; if (!kgTuslar(q).some(t=>t[0]===k)) return; kgSoyle(q,k,1); const W=KG.W;
  if (k==='in') { q.izin=1; q.ist=null; if (q.bk) kgBirak(q); kgSoyle(q,'in'); }
  else if (k==='yak') { kgBirak(q); q.ist='in'; q.istT=KG.t; kgSoyle(q,'yak'); }
  else if (k==='bek') { q.izin=0; q.ist='in'; q.istT=KG.t; kgTut(q); kgSoyle(q,'bek'); }
  else if (k==='pas') kgPas(q,'pas');
  else if (k==='kbek') { q.izin=0; if (q.ev==='taksi') q.ist='kal'; q.istT=KG.t; kgSoyle(q,'kbek'); }
  else { const d=kgDolu(q), y=kgKisa(q,k==='gir'?2600:3200); if (d&&!(k==='gir'&&(d.ev==='kos'||d.ev==='tir'||d.ev==='rule'&&kgAl(d.p)[0]>900))) kgSoyle(q,'kdolu'); else if (y) kgSoyle(q,'kyak'); else { q.izin=k==='kal'?2:1; if (q.ev==='taksi') { q.ev='hiza'; q.t=0; } q.ist=k==='kal'?null:'kal'; q.istT=KG.t; kgSoyle(q,k); } }
  KG.lt=0; kulKart(); kgListe();
}
function kgTut(q){ let n=1; const U=[...KUL.U.values()]; while (U.some(o=>o!==q&&o.bk&&o.hs===n)) n++; q.bk=1; q.hs=n; q.hed=KG_H+n*200; q.ev='gel'; }
function kgBirak(q){ if (!q.bk) return; q.bk=0; q.hed=KG_H; const [a,c]=kgAl(q.p); q.wp=kgRota(a,c,q.h); }
/* seçili uçağa şu an söylenebilecekler */
function kgTuslar(q){
  if (kgHavada(q)) { const al=kgAl(q.p)[0], yak=q.ev==='son'&&al>-3500, L=[]; if (al>-250&&q.ev==='son') return []; if (!q.izin) L.push(['in']); if (q.bk) L.push(['yak']); else if (!yak) L.push(['bek']); if (q.ev==='son') L.push(['pas']); return L; }
  if (q.ev==='taksi'&&q.s>=q.bek-1.5) return [['kal'],['gir'],['kbek']]; if (q.ev==='hiza') return q.izin===2?[]:[['kal'],['kbek']]; return [];
}
/* ---- telsiz: son söz ekranda, pilotun sözü sesli (cihazın kendi sesi) ---- */
function kgSoyle(q,k,ben){
  if (opt.tel==='0') return; const L=telDil(), s=ben?KG_EMIR[k][L==='en'?1:0]:KG_S[L][k], ad=q.oyun?(L==='en'?'CinAir ':'Çınar ')+q.ad.slice(3):q.ad, o=q.oyun?(L==='en'?'Cinair ':'Çınar ')+telRakam(q.ad.slice(3),L):q.ad.split('').map(c=>TEL_RAK[L][+c]||c).join(' ');
  if (ben) KG.T=KG.T.filter(e=>e.id!==q.id); if (KG.T.length>4) KG.T.shift(); KG.T.push(ben?{id:q.id,ben:1,kim:L==='en'?'You':'Sen',yazi:ad+', '+s.charAt(0).toLocaleLowerCase(L)+s.slice(1)+(L==='en'?'':'.')}:{id:q.id,no:q.no,kim:L==='en'?'Pilot':'Pilot',L,yazi:s.replace('{a}',ad),oku:s.replace('{a}',o),son:performance.now()+16e3}); if (ben) KG.bit=0;
}
function kgTelsiz(){
  const t=performance.now(), e=$('telsiz'); if (KG.son&&t<KG.bit) return; if (KG.son) { KG.son=null; KG.gz=t+2500; } let n=KG.T.shift(); while (n&&n.son&&n.son<t) n=KG.T.shift(); if (!n) { if (t>KG.gz) e.hidden=true; return; }
  KG.son=n; KG.bit=t+(n.ben?900:1500+n.yazi.length*45); e.className=n.ben?'ben':''; e.firstElementChild.textContent=n.kim; e.lastElementChild.textContent=n.yazi; e.hidden=false; if (n.ben) { if (opt.snd==='1') sesPat(2100,.09,.5,1.2); return; }
  if (opt.snd!=='1'||F.kgw>2||!window.speechSynthesis||!window.SpeechSynthesisUtterance) return; try { const v=telSes(n.L,'R'); if (!v) return; if (TEL.ko) speechSynthesis.cancel(); const u=new SpeechSynthesisUtterance(n.oku), V=TEL.ses[n.L]; u.voice=V[n.no%Math.min(V.length,3)]; u.lang=u.voice.lang; u.pitch=.8+n.no*.37%.5; u.rate=1.15; const son=()=>{ if (KG.son===n) { KG.bit=Math.min(KG.bit,performance.now()+500); TEL.ko=0; } }; u.onend=u.onerror=son; TEL.u=u; TEL.ko=1; KG.bit+=3500; sesPat(1700,.07,.45,1.2); speechSynthesis.speak(u); } catch {}
}
/* ---- hareket ---- */
/* yerde önündeki boş yol; karşılıklı tıkanınca biri geçer */
function kgOnu(q,son){
  let en=1e9, kim=null; const L=UCAK[q.tip].len, S=UCAK[q.tip].span; if (q.gec>0) return [en,null]; for (const o of KUL.U.values()) { if (o===q||!o.yer||o.ev==='park'||o.ev==='kapi'||o.ev==='kos'||o.ev==='rule'||V2.dist(o.p,q.p)>260) continue; const e=(L+UCAK[o.tip].len)/2+14, k=Math.max(18,(S+UCAK[o.tip].span)*.32); for (let s=q.s+7;s<Math.min(son+4,q.s+e+80);s+=7) if (V2.dist(pathAt(q.P,s).p,o.p)<k) { const d=s-q.s-e+k*.5; if (d<en) { en=d; kim=o; } break; } } return [en,kim];
}
function kgTaksi(q,son,dt){
  if ((q.ot=(q.ot||0)-dt)<0) { q.ot=.3; [q.onu,q.blk]=kgOnu(q,son); } if (q.gec>0) q.gec-=dt; const L=UCAK[q.tip].len, kal=Math.min(son-q.s,q.onu===undefined?1e9:q.onu); let v=Math.min(q.ev==='hiza'?Math.max(5.5,pathAt(q.P,q.s).v*1.3):pathAt(q.P,q.s).v,Math.sqrt(Math.max(0,2*.9*(kal-.4)))); if (q.blk&&q.v<.4) { q.dur+=dt; if (q.dur>12) { let o=q.blk, n=0; while (o&&o!==q&&n++<9) o=o.blk; if (o===q&&q.no>=q.blk.no||q.ev==='cik'&&(kgPistte(q)||q.dur>45)) { q.gec=25; q.dur=0; q.ot=0; } } } else q.dur=0;
  q.v+=clamp(v-q.v,-2.2*dt,.9*dt); q.s=Math.min(son,q.s+q.v*dt); const b=Math.max(3,L*.3), a1=pathAt(q.P,q.s+b).p, a0=pathAt(q.P,q.s-b).p; q.p=pathAt(q.P,q.s).p; if (V2.dist(a1,a0)>1) { const h=kgYon(a0,a1); q.hdg=wrap(q.hdg+clamp(wrap(h-q.hdg),-.35*dt,.35*dt)); }
}
/* yol, başkasının kalan yoluyla karşı karşıya geliyor mu */
function kgCakis(q,P,s0,s1){ for (const o of KUL.U.values()) { if (o===q||!o.P||o.ev!=='cik'&&o.ev!=='taksi') continue; const L=[]; for (let z=o.s,e=o.ev==='cik'?o.P.len:o.bek;z<e;z+=40) { const r=pathAt(o.P,z).p; L.push([r,kgYon(r,pathAt(o.P,z+8).p)]); } for (let s=s0;s<s1;s+=40) { const p=pathAt(P,s).p, h=kgYon(p,pathAt(P,s+8).p); if (L.some(([r,y])=>V2.dist(p,r)<26&&Math.cos(h-y)<-.3)||s<90&&V2.dist(p,o.p)<60) return true; } } return false; }
/* inen uçağın park yeri: yolu, gelenlerle karşılaşmayan ilk yer */
function kgPark(q,al){ const W=KG.W, D=[]; let ilk=null, T=null; for (let i=0;i<5;i++) { const t=taxiIn(KUL.I,W.r,W.g,al,q.v,turnR(UCAK[q.tip])); if (!t||D.includes(t.stand)) break; ilk=ilk||t; const P=t.make(kgP(t.exit,0)); if (P&&!kgCakis(q,P,0,P.len)) { T=t; break; } t.stand.dolu=1; D.push(t.stand); } for (const s of D) delete s.dolu; return T||ilk; }
function kgUc(q,hd,vh,dt){ const w=clamp(wrap(hd-q.hdg),-1,1)*.5, mx=Math.tan(.44)*9.81/Math.max(40,q.v), o=clamp(w,-mx,mx); q.wr=(q.wr||0)+(o-(q.wr||0))*(1-Math.exp(-dt*1.6)); q.hdg=wrap(q.hdg+q.wr*dt); q.v+=clamp(vh-q.v,-1.3*dt,1.3*dt); q.p=V2.add(q.p,[Math.sin(q.hdg),Math.cos(q.hdg)],q.v*dt); }
const kgTir=(q,h,mx,dt)=>{ const vs=clamp((h-q.h)*.25,-Math.max(mx,6),mx); q.vs+=clamp(vs-q.vs,-1.8*dt,1.8*dt); q.h+=q.vs*dt; };
function kgYurut(q,dt){
  const W=KG.W, I=KUL.I; q.t+=dt; const [al,cr]=kgAl(q.p);
  if (q.ev==='kapi') { q.v=0; if (q.t>q.bas&&!((q.kt=(q.kt||0)-dt)>0)) { q.kt=2; if (!kgCakis(q,q.P,0,q.bek)||q.t>150) { q.ev='taksi'; q.t=0; q.itme=1; if (q.st) { delete q.st.dolu; q.st=null; } } } }
  else if (q.ev==='taksi') {
    if (q.itme) { const L=UCAK[q.tip].len*1.25+8, k=Math.min(L,q.bek), f=clamp(q.s/k,0,1); q.v+=clamp(1.7-q.v,-dt,.5*dt); q.s=Math.min(k,q.s+q.v*dt); q.p=pathAt(q.P,q.s).p; const h=kgYol(q)+Math.PI*(1-smooth(.15,1,f)); q.hdg=wrap(q.hdg+clamp(wrap(h-q.hdg),-.12*dt,.12*dt)); if (q.s>=k) { q.v=0; if (Math.abs(wrap(q.hdg-kgYol(q)))<.15) q.itme=0; } }   // geri itme: yolda giderken burun yavaşça döner
    else { kgTaksi(q,q.bek,dt); if (q.s>=q.bek-1.5&&q.v<.5) { q.blk=null; if (!q.soz) { q.soz=1; kgIste(q,'kal','haz'); } } } }
  else if (q.ev==='hiza') { q.blk=null; kgTaksi(q,q.P.len,dt); if (q.s>=q.P.len-.6) { q.v=0; q.hdg=wrap(q.hdg+clamp(wrap(W.h-q.hdg),-.25*dt,.25*dt)); if (q.izin===2&&Math.abs(wrap(W.h-q.hdg))<.02) { if (!kgDolu(q)) { q.ev='kos'; q.t=0; } } } }
  else if (q.ev==='kos') { const vr=q.vr, a=Math.max(2.1,vr*vr/(2*Math.max(350,(W.len-al)*.6))); q.hdg=W.h; q.v+=a*dt; q.p=kgP(al+q.v*dt,cr*Math.exp(-dt)); if (q.v>vr) { q.pit=Math.min(.16,q.pit+.07*dt); if (q.pit>.12) { q.ev='tir'; q.kalkti=true; q.h=0; q.vs=0; q.el=q.zem; KG.ka++; q.t=0; } } }
  else if (q.ev==='tir') { const y=-kgYan(), uz=al>W.len+3500; kgTir(q,2600,11,dt); kgUc(q,uz?W.h-y*1.1:W.h+clamp(cr/900,-.3,.3),q.vr*1.35,dt); if (!q.gs&&q.h>250) { q.gs=1; kgSoyle(q,'git'); } if (Math.hypot(al,cr)>15500) return kgSil(q); }
  else if (q.ev==='gel') {
    let h=q.hed||KG_H; if (q.h>h+400) h=Math.max(h,q.h-400); if (q.bk) { kgUc(q,q.hdg+(q.hs&1?1:-1)*.8,q.vr*1.2,dt); q.wr=clamp(q.wr,-.034,.034); kgTir(q,h,8,dt); }
    else { while (q.wp.length) { const w=kgP(q.wp[0][0],q.wp[0][1]), d=V2.dist(w,q.p), on=Math.cos(kgYon(q.p,w)-q.hdg); if (d<700||d<2300&&on<.1) q.wp.shift(); else break; } if (!q.wp.length) { q.ev='son'; q.hatT=0; } else { const w=kgP(q.wp[0][0],q.wp[0][1]); kgUc(q,kgYon(q.p,w),q.vr*(al<0&&q.wp.length<2?1.18:1.28),dt); kgTir(q,h,8,dt); } } }
  else if (q.ev==='son') {
    const yk=al>-2600, h=Math.max(0,(W.td-al)*.0524); kgUc(q,W.h+clamp(cr/(yk?500:1000),-1.15,1.15)*(yk?.5:1),q.vr*(al>-5200?1.03:1.16),dt); if (yk) q.p=kgP(kgAl(q.p)[0],kgAl(q.p)[1]*Math.exp(-dt*.35)); if (h<q.h) { const vs=q.v*.0524, k=clamp((q.h-h)*.2,0,5); q.vs+=clamp(-vs-k-q.vs,-1.6*dt,1.6*dt); q.h=Math.max(h<30?h:0,q.h+q.vs*dt); if (q.h<h) { q.h=h; q.vs=-vs; } } else { q.vs*=Math.exp(-dt); if (h-q.h<3) q.h=h; else q.h+=q.vs*dt; }
    if (!q.izin&&al>-4200&&!q.hat) { q.hat=1; kgIste(q,'in','hat'); } if (al>-3500&&al<-600&&(Math.abs(cr)>700||Math.abs(wrap(q.hdg-W.h))>1)||al>-1500&&q.h>h+90) { q.hat=0; return kgPas(q,'yuk'); }
    if (al>-900&&al<-200) { const d=kgDolu(q); if (!q.izin||d) { q.hat=0; kgPas(q,d&&q.izin?'dolu':'izinsiz'); if (q.izin!==1&&d) kgUyar('p'+q.id,`${q.ad} pas geçti: ${q.pasN>1?'yine ':''}pist boş değildi`); return; } }
    if (al>-2800&&q.izin&&!q.du) { const d=kgDolu(q); if (d) { q.du=1; kgUyar('d'+q.id,`Dikkat: ${q.ad} piste yaklaşıyor, pistte ${d.ad} var`); } }
    if (al>=W.td) { Object.assign(q,{ev:'rule',h:0,vs:0,t:0,indi:true,kalkti:false,izin:0,ist:null,du:0}); q.hdg=W.h; const T=kgPark(q,al); q.T=T; if (T) { T.stand.dolu=1; q.st=T.stand; } KG.in++; } }
  else if (q.ev==='rule') { const cik=q.T?q.T.exit:W.len-60, k=cik-al; q.v=Math.max(q.T?8:k<1?0:5,Math.min(q.v-(q.v>24?1.5*dt:0),Math.sqrt(64+3*Math.max(0,k-8)))); if (q.v>9&&q.v*q.v-64>4.8*Math.max(1,k)) q.v-=2.4*dt; q.p=kgP(al+q.v*dt,cr*Math.exp(-dt)); q.hdg=W.h; if (k<1) { const P=q.T&&q.T.make(q.p); if (!P) return kgSil(q); q.P=P; q.s=0; q.ev='cik'; q.blk=null; } }
  else if (q.ev==='cik') { kgTaksi(q,q.P.len,dt); if (!q.cs&&!kgPistte(q)) { q.cs=1; kgSoyle(q,'cik'); } if (q.s>=q.P.len-.6) { q.ev='park'; q.t=0; q.v=0; q.blk=null; q.cs=0; } }
  if (KUL.U.has(q.id)) kgYer(q,dt);
}
/* ekrandaki yer, zemin ve duruş (kulCiz bunları okur) */
function kgYer(q,dt){
  const I=KUL.I, W=KG.W, g=frM(I.a,q.p), hv=kgHavada(q)||q.ev==='tir'; q.lat=g.lat; q.lon=g.lon; if ((q.zt-=dt)<0||q.zem===undefined) { q.zt=.3+Math.random()*.2; q.zh=mdH(I,q.p); if (!hv||q.agl<60) q.eh=mdEg(I,q.p,q.hdg||0,UCAK[q.tip].len,UCAK[q.tip].span); } q.zem=q.zem===undefined?q.zh:q.zem+(q.zh-q.zem)*(1-Math.exp(-dt*4));
  if (hv) { const al=kgAl(q.p)[0], el=q.ev==='tir'?q.el:W.el; q.agl=Math.max(q.h+el-q.zem,q.ev==='tir'?0:al<-1800||q.ev==='gel'?Math.min(140,q.h):Math.min(q.h,6)); } else q.agl=0; q.yer=!hv||q.agl<.15;
  const wr=hv?q.wr||0:0, f=q.ev==='son'&&q.h<9; q.rol+=((hv?Math.atan(wr*q.v/9.81):0)-q.rol)*(1-Math.exp(-dt*2)); if (q.ev!=='kos') { const pt=hv?clamp(Math.atan2(q.vs,Math.max(30,q.v)),-.1,.18)+(f?.12:.055):0; q.pit+=(pt-q.pit)*(dt?1-Math.exp(-dt*(hv?1.2:1.6)):1); }
}
/* ---- uyarılar ---- */
function kgUyar(k,s){ if (KG.uy.has(k)&&KG.t-KG.uy.get(k)<30) return; KG.uy.set(k,KG.t); toast(s,4500); if (opt.snd==='1') sesPat(900,.25,.5,3); }
/* havada birbirine yaklaşan iki uçak: önce uyarı, çok yaklaşınca arkadaki kendisi yükselip bekler */
function kgYakin(){
  const U=[...KUL.U.values()].filter(q=>(kgHavada(q)||q.ev==='tir')&&q.agl>25); for (let i=0;i<U.length;i++) for (let j=i+1;j<U.length;j++) { const a=U[i], b=U[j], d=V2.dist(a.p,b.p), h=Math.abs(a.h-b.h); if (d>2000||h>170) continue; const k=a.id+b.id; if (d>1150) { const da=kgHiz(a), db=kgHiz(b), y=V2.dot(V2.sub(b.p,a.p),V2.sub(db,da)); if (y<-d*4) kgUyar(k,`Dikkat: ${a.ad} ile ${b.ad} birbirine yaklaşıyor`); continue; }
    const w=!kgHavada(a)?b:!kgHavada(b)?a:kgKalan(a)>kgKalan(b)?a:b; if (w.bk||w.kac>KG.t) continue; w.kac=KG.t+40; kgUyar(k,`${a.ad} ile ${b.ad} çok yaklaştı, ${w.ad} yükseliyor`); w.izin=0; kgTut(w); w.ist='in'; w.istT=KG.t; kgSoyle(w,'yakin'); }
}
const kgHiz=q=>[Math.sin(q.hdg)*q.v,Math.cos(q.hdg)*q.v];
/* ---- akış ---- */
function kgTick(dt){
  const T=dt*F.kgw, n=Math.max(1,Math.ceil(T/.1)), K=KG_KIP[KG.kip]; for (let i=0;i<n;i++) { KG.t+=T/n; for (const q of [...KUL.U.values()]) kgYurut(q,T/n); }
  if ((KG.yt=(KG.yt||0)-T)<0) { KG.yt=.5; kgYakin(); KG.dolu=kgDolu(); }
  const U=[...KUL.U.values()], A=U.filter(kgAktif), hv=A.filter(kgHavada).length, yr=A.length-hv, P=U.filter(q=>q.ev==='park'); if (P.length>7) kgSil(P.sort((a,b)=>b.t-a.t).find(q=>q.id!==KUL.sec)||P[0]);
  if (KG.kip==='canli') kgCanliTick(T,A,hv,yr); else { if ((KG.ts-=T)<0) { KG.ts=6; if (U.filter(q=>q.ist==='kal').length>1) KG.ts=25; else if (hv<Math.ceil(K.n/2)&&A.length<K.n&&kgGelen()) KG.ts=kgAra(K.a); } if ((KG.tk-=T)<0) { KG.tk=6; if (yr<Math.floor(K.n/2)&&A.length<K.n&&kgKalkan()) KG.tk=kgAra(K.k); } }
  if ((KG.lt=(KG.lt||0)-dt)<0) { KG.lt=.5; kgListe(); } kgTelsiz();
}
/* ---- gerçek uçaklar: 40 deniz mili çevre dakikada bir sorulur (kuledeki izlemenin dörtte biri kadar istek) ---- */
async function kgCanli(){
  const t=performance.now(); if (KG.yuk||KG.dur||document.hidden||t-KG.sorT<(kulAra()>15?100:60)*1e3||t<Math.max(GER.son,RDR.tt)+uckAra()) return; if (KG.sor&&kulAz()) { KG.dur=1; toast('Gerçek uçak bilgisinin bu saatlik hakkı azaldı. Oyunun uçakları sürüyor',6000); return; }
  KG.yuk=1; KG.sorT=GER.son=t; const me=F, a=F.from, I=KUL.I; try { const {j,t:ta}=await uckIste(`point/${(a.lat*R2D).toFixed(2)}/${(a.lon*R2D).toFixed(2)}/40`), L=[], K=new Map(); if (F!==me||!F.kg) return; KG.sor++; KG.hata=0;
    for (const x of j.ac||[]) { const ad=(x.flight||'').trim(); if (x.lat===undefined||!x.hex||/^(GND|TWR|SERV)/.test(x.t||'')||KG.gor.has(x.hex)||!/^[A-Z0-9]{3,8}$/.test(ad)) continue; const p=gzNokta(x,ta), T=x.t?trTip({tip:x.t,v:200,h:9e3}):'dargovde'; if (T==='helikopter'||p.hy&&!p.yer) continue; p.tip=GER_KARGO.test(ad)&&T!=='turboprop'?'kargo':T; p.ad=ad; p.kod=x.t||''; p.th=x.true_heading; const m=toM(a,p), h=p.h-(a.el||0); if (p.yer?V2.len(m)>6500||p.v>20:V2.len(m)>62e3||h>4800||p.vs>1.5) continue; L.push(p); if (/^[A-Z]{3}\d/.test(ad)&&!GER.rota.has(ad)) { const k=ad.slice(0,3); (K.get(k)||K.set(k,[]).get(k)).push(ad); } }
    await wait(Promise.all([...K].slice(0,14).map(([k,l])=>gerRotalar(k,l).catch(()=>{}))),7000); if (F!==me||!F.kg) return; KG.hav.clear();
    for (const p of L) { const R=GER.rota.get(p.ad), i=R?R.map(c=>byCode.get(c)).indexOf(a):-1, m=toM(a,p), h=p.h-(a.el||0); if (p.yer) { if (i<0||i===R.length-1&&R.length>1) continue; KG.hav.set(p.id,{...p,k:1}); } else if (R?i>0:h<1500&&V2.len(m)<22e3&&p.vs<-1&&Math.cos(kgYon(m,[0,0])-p.y)>.3) KG.hav.set(p.id,{...p,k:0}); }
    if (KG.sor===1) { kgOy(L); toast(KG.hav.size?`${KG.hav.size} gerçek uçak bulundu. İzni artık sen veriyorsun`:'Şu an buraya gelen gerçek uçak görünmüyor. Oyunun uçakları geliyor',5000); }
  } catch (e) { if (F!==me) return; console.warn('kule',e.message); if (e.message==='hak') { KG.dur=1; toast('Bugünkü sorgu hakkı doldu. Oyunun uçakları sürüyor',5000); } else if ((KG.hata=(KG.hata||0)+1)===2) toast('Gerçek uçak bilgisi gelmiyor. Oyunun uçakları sürüyor',5000); } finally { KG.yuk=0; }
}
/* ilk yanıtta: gerçek uçakların indiği pist başı seçilir */
function kgOy(L){ const O=[]; for (const p of L) { if (p.yer||p.vs>-1) continue; const w=kulPist(toM(KUL.I.a,p),p.y,2e4); if (!w||w.al<0) continue; const o=O.find(o=>o.r===w.r&&o.g===w.g); if (o) o.n++; else O.push({r:w.r,g:w.g,n:1}); } if (!O.length||[...KUL.U.values()].some(kgAktif)) return; const W=kgPist(KUL.I,O); if (W) { W.el=mdH(KUL.I,V2.add(W.o,W.u,W.td)); KG.W=W; F.kule.pk=null; } }
function kgCanliTick(T,A,hv,yr){
  kgCanli(); const n=performance.now(); if (n-KG.bas>KUL_SURE&&!KG.dur) { KG.bas=n; card('Hâlâ kulede misin?','Sorgu hakkı boşa gitmesin diye 20 dakikada bir soruyoruz.',[],[['Göreve devam',()=>{ KG.bas=performance.now(); F.paused=false; }],['Ana ekran',goHome]]); F.paused=true; return; } if (!KG.sor&&!KG.hata&&!KG.dur) return;
  if ((KG.kz-=T)<0) { KG.kz=2; let g=0, k=0; for (const [id,p] of KG.hav) { const u=(n-p.t)/1e3; if (u>100) { KG.hav.delete(id); continue; } if (p.k) { if (!k&&yr<4&&!(KG.tk>0&&KG.tk<1e8)&&kgGercekKalkan(p)) { k=1; KG.tk=40; } } else if (!g&&hv<4&&kgGercekGelen(p,u)) g=1; else continue; if (KG.gor.has(id)) KG.hav.delete(id); }
    KG.b1=hv?0:(KG.b1||0)+2; KG.b2=yr?0:(KG.b2||0)+2; if (KG.b1>(KG.sor?24:6)&&kgGelen()) KG.b1=0; if (KG.b2>(KG.sor?18:4)&&kgKalkan()) KG.b2=0; }
  if (KG.tk<1e8) KG.tk-=T;
}
function kgGercekGelen(p,u){
  const I=KUL.I, g=dest(p,p.y,p.v*u), m=toM(I.a,g), [al,cr]=kgAl(m), D=Math.hypot(al,cr); if (D>21e3||D<2500) return false; const h=Math.max(200,p.h+p.vs*u-(I.a.el||0)); if (h<KG_H-120&&!(al<0&&Math.abs(cr)<500&&Math.cos(p.y-KG.W.h)>.9)) return false;   // alçaktaki uçak yan piste iniyor, ona karışılmaz
  const vr=kgVr(p.tip), duz=al<-2600&&Math.abs(cr)<500&&Math.cos(p.y-KG.W.h)>.9&&h<(KG.W.td-al)*.0524+120, q={p:m,h,v:clamp(p.v,vr*1.05,150),tip:p.tip,ev:duz&&al>-7500?'son':'gel',vr,wp:duz?al<-7500?[[-6800,0]]:[]:kgRota(al,cr,h),hdg:p.y}, T=kgKalan(q)/q.v; for (const o of KUL.U.values()) if (kgHavada(o)&&(!o.bk&&Math.abs(kgKalan(o)/o.v-T)<50||V2.dist(o.p,m)<2500&&Math.abs(o.h-h)<300)) return false;
  KG.gor.add(p.id); const n=kgYeni({...q,id:p.id,ad:p.ad,kod:p.kod,oyun:0,vs:clamp(p.vs,-9,0)}); kulRota(n); kgIste(n,'in','gel'); return true;
}
function kgGercekKalkan(p){
  const I=KUL.I, W=KG.W, m=toM(I.a,p), N=I.G.N; if ([...KUL.U.values()].some(o=>o.yer&&V2.dist(o.p,m)<70)) return false; let b=-1, en=220; N.forEach((n,i)=>{ if (n.e.length&&n.e.some(k=>I.G.E[k].r<0)) { const d=V2.dist(n.p,m); if (d<en) { en=d; b=i; } } }); if (b<0) return false; const t=taxiOut(I,W.r,W.g,turnR(UCAK[p.tip]),b); if (!t||!t.path) { KG.gor.add(p.id); return false; } const bk=mdBekleme(t.path,W.r); if (bk<25) return false;
  KG.gor.add(p.id); const q=kgYeni({id:p.id,ad:p.ad,kod:p.kod,tip:p.tip,oyun:0,P:t.path,bek:bk,p:t.path.p[0],ev:p.v>1?'taksi':'kapi',bas:6}); q.hdg=kgYol(q)+(q.ev==='kapi'?Math.PI:0); mdBosalt([[[p],UCAK[q.tip].span]]); kulRota(q); return true;
}
/* ---- göstergeler ---- */
function kgDurum(q){
  const [al]=kgAl(q.p), h=opt.unit==='m'?n0(Math.round(q.agl/10)*10)+' m':n0(Math.round(q.agl/.3048/50)*50)+' ft'; if (kgHavada(q)) return (q.bk?'Bekleme turunda':q.izin?'İnişe izinli':q.pasN&&q.wp.length>3?'Pas geçti, dönüyor':'İniş izni bekliyor')+(q.bk?'':`, piste ${km(kgKalan(q))}`)+', '+h;
  return {kapi:'Park yerinde, hazırlanıyor',taksi:q.s>=q.bek-1.5?'Pist başında, kalkış izni bekliyor':q.itme?'Kapıdan geri itiliyor':q.blk?'Sırada bekliyor':'Piste gidiyor',hiza:q.izin===2?'Kalkışa izinli':'Pistte, kalkış izni bekliyor',kos:'Kalkış koşusu',tir:'Kalktı, '+h,rule:'İndi, pistte',cik:'Park yerine gidiyor',park:'Park yerinde'}[q.ev]||'';
}
const kgKisaca=q=>kgHavada(q)?q.bk?'bekliyor':(q.izin?'iniyor ':'inmek istiyor ')+km(kgKalan(q)):q.ev==='tir'?'kalktı':q.ist==='kal'?'kalkışa hazır':({hiza:'kalkıyor',kos:'kalkıyor',rule:'indi',cik:'park yerine',taksi:'piste gidiyor'})[q.ev]||'';
/* izin bekleyenler önce; acil olan (piste en yakın) en üstte */
const kgOncelik=q=>q.ist?q.ev==='son'?kgKalan(q)/1e3:q.ist==='in'?(q.bk?40:8)+kgKalan(q)/1e3:12-Math.min(8,(KG.t-q.istT)/20):q.ev==='son'?60:q.ev==='rule'||q.ev==='kos'||q.ev==='hiza'?62:q.ev==='gel'?66:q.ev==='taksi'?80:200;
function kgListe(){
  if (!F||!F.kg) return; const e=$('kgL'), H=gEl.getBoundingClientRect(), y0=e.getBoundingClientRect().top-H.top, alt=!$('kulK').hidden&&H.height>480&&KUL.kk?KUL.kk:H.height-84, n=clamp(Math.floor((alt-y0-4)/44),1,6), L=[...KUL.U.values()].filter(q=>q.ev!=='park'&&q.ev!=='kapi'&&!(q.ev==='cik'&&!kgPistte(q))&&!(q.ev==='tir'&&q.h>150)).sort((a,b)=>kgOncelik(a)-kgOncelik(b)).slice(0,n), s=L.map(q=>`<button data-u="${esc(q.id)}"${q.ist?' class="i"':''} aria-pressed="${q.id===KUL.sec}"><b>${esc(q.ad)}</b><small>${esc(kgKisaca(q))}</small></button>`).join(''); if (s!==KG.ls) { KG.ls=s; e.innerHTML=s; }
}
function kgKart(q){
  const L=kgTuslar(q), s=L.map(([k])=>`<button data-e="${k}"${k==='in'||k==='kal'?' class="ana"':''}>${KG_EMIR[k][0]}</button>`).join(''), e=$('kgK'); if (KG.ks!==s) { KG.ks=s; e.innerHTML=s; } e.hidden=!s;
}
function kgHud(){ const d=KG.dolu; $('pD').textContent=F.paused?'duraklatıldı':KG.kip!=='canli'?'Kule görevlisi':!KG.sor&&!KG.hata?'Gerçek uçaklar aranıyor':`Gerçek uçaklar: ${[...KUL.U.values()].filter(q=>!q.oyun).length}`; $('near').textContent=`Pist ${KG.W.id} ${d?'dolu: '+d.ad:'boş'}`+(KG.in+KG.ka?`. İnen ${KG.in}, kalkan ${KG.ka}`:''); $('bWarp').lastChild.textContent='×'+F.kgw; kulKart(); }
/* sıradaki izin isteyen */
function kgSira(){ const L=[...KUL.U.values()].filter(q=>q.ist).sort((a,b)=>kgOncelik(a)-kgOncelik(b)); if (!L.length) { toast('Şu an izin bekleyen yok'); return; } const i=L.findIndex(q=>q.id===KUL.sec); kulSec(L[(i+1)%L.length].id); }
const kgHizla=()=>{ F.kgw=F.kgw%3+1; hudT=0; };
function kgMenu(){ F.paused=true; hudT=0; const a=F.from, k=KG.kip; card(`${telSehir(a)} kulesi`,k==='canli'?'Uçaklar gerçek yerlerinden başlar, sonra seni dinler. Gerçek uçaklara hiçbir etkisi yoktur. Adı CNR ile başlayanlar oyunundur.':'Uçağa dokun, iznini ver. Aynı anda pistte tek uçak olabilir.',[],[['Göreve dön',()=>{ F.paused=false; }],['Yeniden başla',()=>{ goHome(); kgAc(kulKod(a),k); }],['Başka havaalanı',()=>{ goHome(); kulListeAc(); }],['Ayarlar',()=>openSheet('settings')],['Ana ekran',goHome]]); }
function kgBitir(){ if (!KG.W) return; KG.W=null; KG.T=[]; KG.son=null; KG.hav.clear(); KG.ls=KG.ks=null; $('kgL').innerHTML=''; $('kgK').hidden=true; $('telsiz').className=''; $('hud').classList.remove('kgor'); if (F) F.kg=0; }
/* ---- menü ---- */
const kgListeB=`<article class="zi"><b>Kule görevlisi</b><p>Uçaklar senden iniş ve kalkış izni ister. Uçağa dokun, iznini ver ya da beklet, sıralarını sen belirle.</p><small>Her havaalanında oynanır</small><div><button data-kg="sakin" data-h="AYT">Sakin: Antalya</button><button data-kg="yogun" data-h="IST">Yoğun: İstanbul</button><button data-kg="canli">Gerçek uçaklarla</button></div></article>`;
const kgSecim='<div class="kgs"><b>Kule görevlisi ol</b><span>İniş ve kalkış iznini sen ver</span><div><button data-kg="sakin">Sakin</button><button data-kg="yogun">Yoğun</button><button data-kg="canli">Gerçek uçaklarla</button></div></div>';
function kgBas(b){ const h=b.dataset.h; if (h) kgAc(h,b.dataset.kg); else { kulListeAc(); } }
function kgOlaylar(){ $('kgL').onclick=e=>{ const b=e.target.closest('button'); if (b) kulSec(b.dataset.u); }; $('kgK').onclick=e=>{ const b=e.target.closest('button'); if (b) kgEmir(KUL.U.get(KUL.sec),b.dataset.e); }; }
