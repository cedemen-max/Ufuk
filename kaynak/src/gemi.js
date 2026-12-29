/* ---------- uçak gemisi: savaş jetiyle mancınıktan kalkış, tur atıp güvertedeki halata takılarak iniş ----------
   Gemi CinAir'in kendi çizimidir, silah ve savaş yoktur (çocuklar da oynuyor). Yavaşça ilerler, dalgada hafifçe sallanır. Puan ekleme. Denetim: t143.py
   Gemi ekseni: x sol, y yukarı, z burun (metre, su hattının ortasından). İniş şeridi geminin yönünden GM_A kadar sola bakar; şerit ekseni: s kıçtan ileri, cr sağa. */
const GEMILER=[{gemi:1,id:'gemi',ad:'Uçak gemisi',tod:'gun',alt:'Savaş jetiyle mancınıktan fırla, bir tur at, sallanan kısa güvertede halata takılarak dur.'},{gemi:1,id:'gemigece',ad:'Uçak gemisi, gece',tod:'gece',alt:'Aynı uçuş karanlıkta. Denizde yalnız güvertenin ışıkları görünür.'}];
const GM_YER={lat:36.50,lon:30.80,hdg:292}, GM_V=8, GM_H=19.5, GM_A=8.5*Math.PI/180, GM_S0=[4,-142], GM_TEL=[44,57,70,83], GM_BOY=204, GM_EG=.061, GM_MAN=[-10,42,140], GM_DIS=[[-18,146],[-33,118],[-34,-126],[-27,-145],[24,-145],[31,-122],[48,-36],[49,64],[30,94],[21,146]];   // MAN: mancınığın x'i, başı ve sonu
const GEM={elle:0,yuk:0,m:null,isk:null,kop:null,tel:null,kapi:null,M:null}, gemVar=()=>!!(F&&F.gemi), gosVar=()=>!!(F&&(F.gemi||F.akr||F.bal));   // gosVar: gemi, akrobasi ya da balon
const gemListe=()=>GEMILER.map(T=>`<article class="zi"><b>${esc(T.ad)}</b><p>${esc(T.alt)}</p><small>Savaş jeti</small><div><button data-gm="${T.id}" data-e="0">Otopilot göstersin</button><button data-gm="${T.id}" data-e="1">Ben uçacağım</button></div></article>`).join('');
async function gemBasla(id,elle){
  const T=GEMILER.find(t=>t.id===id), a=T&&byCode.get('LTAI'), P=PLANES.find(p=>p.id==='savas'); if (busy||!ready||!a) return; if (F) goHome();
  closeSheets(); SES.n1=0; sesAc(); if (opt.ctl==='egim') egimIste(); TUR.eski={tod:opt.tod,hava:opt.hava}; opt.tod=T.tod; opt.hava='0'; GEM.elle=elle?1:0; const me=F;
  try { await startFlight(a,null,P,'hava',{lat:GM_YER.lat*D2R,lon:GM_YER.lon*D2R,hdg:GM_YER.hdg*D2R,gs:0,alt:GM_H,v:P.vr,thr:.5},T); } catch (e) { console.error(e); } if (F===me||!F) turSil();
}
/* startFlight içinden */
function gemKur(T){
  F.gemi={T,lat:GM_YER.lat*D2R,lon:GM_YER.lon*D2R,hdg:wrap(GM_YER.hdg*D2R),t:0,pit:0,roll:0,h:0,ev:'bekle',rv:0,x:0,z:0,bk:0,pas:0,hak:0}; F.free=true; F.auto=!GEM.elle; F.from=byCode.get('LTAI'); $('pF').textContent=T.ad; $('pT').textContent=''; $('bGor').firstChild.textContent='Fırlat'+(DOKUNMA?'':' (F)');
  gemMancinik(); gemSahne().catch(e=>{ if (e) console.warn('gemi',e); }); paintHud(); toast(GEM.elle?'Kumanda sende. Hazır olunca Fırlat düğmesine bas':'Otopilot gösteriyor. İstediğin an kumandayı al',4200);
  gorSoyle('Mancınığa bağlandık. Fırlatınca iki saniyede havalanacağız. Sonra sola dönüp geminin arkasına geçeceğiz.','We are on the catapult. It takes two seconds to get airborne. Then we turn left and come around behind the ship.');
}
/* ---- konumlar ---- */
const gemNok=(x,z)=>dest(F.gemi,F.gemi.hdg+Math.atan2(-x,z),Math.hypot(x,z)), gemGuv=(x,z)=>F.gemi.h+GM_H+z*Math.sin(F.gemi.pit)+x*Math.sin(F.gemi.roll), gemYon=()=>wrap(F.gemi.hdg-GM_A);
function gemSerit(x,z){ const a=x-GM_S0[0], b=z-GM_S0[1], s=Math.sin(GM_A), c=Math.cos(GM_A); return {s:a*s+b*c,cr:b*s-a*c}; }
const gemXZ=(s,cr)=>{ const n=Math.sin(GM_A), c=Math.cos(GM_A); return [GM_S0[0]+s*n-cr*c,GM_S0[1]+s*c+cr*n]; };
function gemRel(p=F){ const R=F.gemi, d=dist(R,p), b=course(R,p)-R.hdg, x=-d*Math.sin(b), z=d*Math.cos(b); return {x,z,d,...gemSerit(x,z)}; }
const gemUst=(x,z)=>{ let ic=false; for (let i=0,j=GM_DIS.length-1;i<GM_DIS.length;j=i++) { const [a,b]=GM_DIS[i],[c,d]=GM_DIS[j]; if ((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a) ic=!ic; } return ic; };
/* step() başında: gemi ilerler ve sallanır */
function gemSur(dt){ const R=F.gemi; R.t+=dt; const q=dest(R,R.hdg,GM_V*dt); R.lat=q.lat; R.lon=q.lon; R.pit=.0075*Math.sin(R.t*.71)+.002*Math.sin(R.t*1.13+1); R.roll=.011*Math.sin(R.t*.53+2); R.h=.55*Math.sin(R.t*.62+.7); }
/* uçağı güverteye oturtur */
function gemOtur(yon){ const R=F.gemi, q=gemNok(R.x,R.z), h=gemGuv(R.x,R.z); F.lat=q.lat; F.lon=q.lon; F.hdg=wrap(yon); F.gs=F.gNow=h; F.alt=h+F.b.ground; F.vs=0; F.gam=0; F.roll=R.roll; F.v=R.rv+(R.rv>.5?GM_V:0); }
function gemMancinik(){ const R=F.gemi; Object.assign(R,{ev:'bekle',rv:0,x:GM_MAN[0],z:GM_MAN[1],bk:F.t,pas:0,tl:null}); Object.assign(F,{ground:true,landed:false,phase:'roll',gp:1,gc:1,pit:0,hold:0,warp:1,sink:0}); gemOtur(R.hdg); view.hdg=F.hdg; F.thr=1; paintThr(); }
const gemTus=()=>{ if (gemVar()&&F.gemi.ev==='bekle'&&!F.paused&&!F.over&&!F.auto) gemFirlat(); };
function gemFirlat(){ const R=F.gemi; R.ev='firlat'; F.thr=1; paintThr(); if (opt.snd==='1') { sesPat(700,1.9,1.9,.6); sesPat(120,2.3,1.8,.6,0,'lowpass'); } }
/* güvertede: mancınık, halat, kaçırınca koşu */
function gemYer(dt){
  const R=F.gemi; F.thrShow=R.ev==='halat'||R.ev==='dur'?.12:1;
  if (R.ev==='bekle') { R.x=GM_MAN[0]; R.z=GM_MAN[1]; gemOtur(R.hdg); F.pit=R.pit-.012; if (F.auto&&F.t-R.bk>5) gemFirlat(); return; }
  if (R.ev==='firlat') { const o=R.rv; R.rv+=34*dt; R.z+=R.rv*dt; gemOtur(R.hdg); F.pit=R.pit+.03*smooth(GM_MAN[1],GM_MAN[2],R.z); if (o<30&&R.rv>=30) efDegme(1); if (R.z>=GM_MAN[2]) { Object.assign(F,{ground:false,phase:'climb',gam:.05,vs:4,gNow:0,gs:0,rwHdg:R.hdg}); R.ev='tir'; R.pas=3; if (!F.auto) { F.thr=.14; paintThr(); gorSoyle('Havadayız, kumanda sende. Tekerleri kapat, sola dönüp geminin arkasına geç.','Airborne, you have control. Gear up, turn left and go around behind the ship.'); } paintHud(); } return; }
  const y=gemSerit(R.x,R.z); let {s,cr}=y; if (R.ev==='halat') { R.rv=Math.max(0,R.rv-R.fr*dt); if (R.rv<.4) { R.rv=0; R.ev='dur'; R.bt=F.t; } } else if (R.ev==='kos') { R.rv+=6*dt; F.thr=1; }
  s+=R.rv*dt; cr*=Math.exp(-dt*(R.ev==='kos'?1.2:.35)); [R.x,R.z]=gemXZ(s,cr); gemOtur(gemYon()+(R.sa||0)); R.sa=(R.sa||0)*Math.exp(-dt*2); F.pit=R.pit+(R.ev==='halat'?-.02*Math.min(1,R.rv/30):0);
  if (R.ev==='kos'&&s>GM_BOY-6) { Object.assign(F,{ground:false,landed:false,phase:'climb',gam:.06,vs:4,gNow:0,gs:0,rwHdg:gemYon()}); R.ev='tir'; R.pas=2.6; paintHud(); }
  if (R.ev==='dur'&&F.t-R.bt>1.6&&!F.over) gemBitti();
}
/* step() içinde, uçak havadayken: güverte, su ve erken uyarı. true: adım bitti */
function gemHava(){
  const R=F.gemi, q=gemRel(), ust=q.d<220&&gemUst(q.x,q.z), g=ust?gemGuv(q.x,q.z):0, kar=F.gp<.999; F.gs=F.gNow=g; const al=60-q.s;
  if (!F.auto&&!R.pas&&al>10&&al<420&&Math.abs(q.cr)<160&&Math.abs(wrap(F.hdg-gemYon()))<.8&&F.vs<2) { const h=F.alt-F.b.ground-R.h-GM_H, e=h-al*GM_EG; let n=0; if (kar&&al<330) n=['Tekerler kapalı, pas geç!','Gear is up, go around!']; else if (e<-(3.5+al*.035)) n=['Çok alçaksın, pas geç!','Too low, go around!']; else if (al<230&&Math.abs(q.cr)>8+al*.1) n=['Şeridin yanındasın, pas geç!','Not lined up, go around!']; if (n) gemPas(...n); }
  if (ust&&F.alt<=g+F.b.ground) {
    const e=wrap(F.hdg-gemYon()); if (Math.abs(q.cr)<13&&q.s>-4&&Math.abs(e)<.35&&Math.abs(F.roll)<.5&&!kar&&!R.pas) { const v=Math.max(20,F.v*Math.cos(e)-GM_V), i=GM_TEL.findIndex(t=>t>=q.s-4); F.sink=Math.max(0,-F.vs); Object.assign(R,{x:q.x,z:q.z,rv:v,sa:e,cr:q.cr}); Object.assign(F,{ground:true,flare:false,gam:0}); sesOlay('temas',F.sink); efDegme(F.sink); KOK.js=.03;
      if (i>=0) { R.ev='halat'; R.tl=i; R.fr=v*v/(2*(GM_BOY-24-Math.max(q.s,GM_TEL[i]))*.86); F.landed=true; F.phase='stop'; F.thr=0; paintThr(); if (opt.snd==='1') sesPat(300,1.4,1.6,.7); toast(`${i+1}. halat tuttu`); } else { R.ev='kos'; R.hak++; F.phase='roll'; F.thr=1; paintThr(); gorSoyle('Halatı kaçırdık. Tam gaz, yeniden havalanıyoruz.','We missed the wires. Full power, we are going around.'); } paintHud(); return true; }
    F.alt=g+F.b.ground; F.gam=Math.max(F.gam,.09); F.vs=Math.max(F.vs,3); if (!R.pas) gemPas('Güverteye böyle inilmez, pas geç!','Not like this, go around!'); return true;
  }
  if (!ust&&F.alt<=(kar?tekerOlc(F.b).gobek:F.b.ground)) { if (F.auto) { F.gam=Math.max(F.gam,.08); return true; } sesOlay('carp'); gemBitti(1); return true; }
  return true;
}
function gemPas(tr,en){ const R=F.gemi; R.pas=3.2; R.ev='tir'; F.thr=.25; paintThr(); if (!F.auto) toast(tr,3200); if (opt.tel!=='0') telSoyle('tur',{m:telDil()==='en'?en:tr},4); }
/* elle uçarken yardım: fırlatınca ve pas geçince tırmanır, son düzlükte kol bırakılınca süzülüşte kalır */
const gemSon=q=>{ const al=60-q.s; return al>-20&&al<5200&&Math.abs(q.cr)<al*.3+60&&Math.abs(wrap(F.hdg-gemYon()))<.5; };
function gemYardim(o,dt){
  const R=F.gemi; if (R.pas) { R.pas=Math.max(0,R.pas-dt); o.gam=Math.max(o.gam,.15); if (F.gam<0) F.gam*=Math.exp(-dt*6); o.roll*=.3; o.v=Math.max(o.v,F.P.vr*1.35); return; } if (F.auto) return;
  const q=gemRel(), al=60-q.s; if (!F.gc||!gemSon(q)) return; const e=F.alt-F.b.ground-R.h-GM_H-Math.max(0,al)*GM_EG, x=o.x, y=o.y; o.v=F.P.vr*(1.0+F.thr*.35); o.gam=y*11*D2R-GM_EG*(1-GM_V/Math.max(40,F.v))-clamp(e*.0016,-.035,.035);
  const w=gemYon()-clamp(Math.atan2(q.cr,Math.max(F.v*6,150)),-.45,.45)+GM_V*Math.sin(GM_A)/F.v; o.roll=x*28*D2R+clamp(wrap(w-F.hdg)*1.6,-.3,.3)*(1-Math.min(1,Math.abs(x)*1.4));
}
/* ---- otopilot: tırman, sola dön, geminin solundan geri git, sola dönüp şeride gir ---- */
function gemPilot(dt,o){
  const P=F.P, R=F.gemi, v=Math.max(F.v,30), q=gemRel(), al=60-q.s, y=gemYon(), lim=Math.min(P.bank,32)*D2R, h=F.alt-F.b.ground-R.h-GM_H, X=2500, sol=e=>o.roll=e>2?-lim:clamp(e*1.7,-lim,lim), alt=t=>o.gam=Math.asin(clamp(clamp((t-h)*.16,-9,14)/v,-.16,.2)); F.left=0;
  if (R.pas) { R.pas=Math.max(0,R.pas-dt); o.v=P.vr*1.4; o.gam=.15; return o; }
  if (R.ev==='tir') { o.v=108; alt(260); o.roll=clamp(wrap(F.rwHdg-F.hdg)*1.7,-lim,lim); F.phase='nav'; if (h>150&&q.z>900) R.ev='ruz'; }
  else if (R.ev==='ruz') { o.v=96; alt(230); sol(wrap(y+Math.PI+clamp(Math.atan2(q.cr+X,900),-.7,.7)-F.hdg)); F.phase='nav'; if (al>3300) R.ev='son'; }
  else { const f=Math.abs(wrap(y-F.hdg))<.9; F.phase=f&&al<4500?'final':'nav'; o.v=al<2900&&f?P.vr*1.03:92; const w=y-clamp(Math.atan2(q.cr,Math.max(v*(al<700?5:11),200)),-1,1)+GM_V*Math.sin(GM_A)/v; let e=wrap(w-F.hdg); if (R.dn===undefined&&Math.abs(e)>1.2) { o.roll=-lim; } else { R.dn=1; o.roll=clamp(e*1.8,-lim,lim); }
    const hd=Math.max(0,al)*GM_EG; if (hd>230||!f) alt(230); else o.gam=Math.asin(clamp((-(v-GM_V)*GM_EG+clamp(hd-h,-12,12)*.32)/v,-.14,.12)); if (al<240&&al>0&&(Math.abs(q.cr)>16||Math.abs(h-hd)>12)||al<-60) { R.ev='tir'; F.rwHdg=y; R.pas=2; R.hak++; } }
  if (R.ev!=='son') R.dn=undefined; return o;
}
function gemOto(on){ const R=F.gemi; if (on) { F.auto=true; if (!F.ground) { const q=gemRel(); R.dn=undefined; R.ev=60-q.s>3300||gemSon(q)?'son':'ruz'; if (gemSon(q)) R.dn=1; F.phase='nav'; } else if (R.ev==='bekle') R.bk=F.t-3; toast('Otopilot açık'); } else { F.auto=false; if (!F.ground) F.thr=clamp((F.v-F.P.vr)/(F.P.vr*(gemSon(gemRel())&&F.gc?.35:8)),.02,1); toast(R.ev==='bekle'?'Kumanda sende. Hazır olunca Fırlat düğmesine bas':'Kumanda sende'); } paintHud(); }
/* geminin 3,2 km arkasına, şeride hizalı */
function gemAtla(){ const me=F, R=F.gemi; if (R.sar||F.ground) return; R.sar=1; $('fade').style.opacity=1; setTimeout(()=>{ if (F===me&&!F.over&&!F.ground) gemArka(); R.sar=0; setTimeout(()=>{ $('fade').style.opacity=0; },500); },380); }
function gemArka(){ const R=F.gemi, [x,z]=gemXZ(60-3200,0), q=gemNok(x,z); Object.assign(R,{ev:'son',pas:0,dn:1}); Object.assign(F,{lat:q.lat,lon:q.lon,hdg:gemYon(),alt:GM_H+3200*GM_EG+F.b.ground,v:F.P.vr*1.08,gam:-.05,vs:-4,roll:0,pit:0,ground:false,landed:false,phase:F.auto?'final':'nav',gp:1,gc:1,gs:0,gNow:0,warp:1,over:false,paused:false,flare:false}); F.thr=.1; paintThr(); view.hdg=F.hdg; paintHud(); }
const gemAtlar=()=>{ if (!gemVar()||F.ground||F.over||F.gemi.pas) return false; const q=gemRel(); return !(gemSon(q)&&60-q.s<4300)&&!(F.auto&&F.gemi.ev==='son'); };
/* elle uçarken alet göstergesi */
function gemIls(){ if (F.ground||F.over||F.gemi.pas) return null; const q=gemRel(), al=60-q.s; if (al<0||al>9000||Math.abs(q.cr)>al*.6+300||Math.abs(wrap(F.hdg-gemYon()))>1.3) return null; const h=F.alt-F.b.ground-F.gemi.h-GM_H; return {x:clamp(-q.cr/(16+al*.04),-1,1),y:clamp((al*GM_EG-h)/(4+al*.014),-1,1),al,id:'',d:F.gemi}; }
/* ---- geminin çizimi ---- */
function gemPlak(g,O,y0,y1,c,yan=c,O0=O){ const n=O.length, o=g.p.length/3; for (const [x,z] of O) { g.p.push(x,y1,z); g.n.push(0,1,0); g.z.push(20,...c); g.t.push(1e3,1e3); } g.p.push(0,y1,0); g.n.push(0,1,0); g.z.push(20,...c); g.t.push(1e3,1e3); for (let i=0;i<n;i++) { const j=(i+1)%n; g.i.push(o+n,o+i,o+j); const [a,b]=O[i],[d,e]=O[j],l=Math.hypot(e-b,d-a), N=[(b-e)/l,0,(d-a)/l]; const s=N[0]*(a+d)+N[2]*(b+e)<0?-1:1; gorDort(g,[[O0[i][0],y0,O0[i][1]],[O0[j][0],y0,O0[j][1]],[d,y1,e],[a,y1,b]],[[N[0]*s,0,N[2]*s]],yan); } }
function gemGeo(){
  const g=mdGeo(), w=[236,239,240], a=[70,75,80], k=[24,27,30], m=[24,96,112], tr=[236,120,36], H=GM_H, T0=[[-1,139],[-11,104],[-17,40],[-17,-120],[-13,-140],[13,-140],[17,-120],[17,40],[11,104],[1,139]], U=T0.map(([x,z])=>[x*1.16,z+(z>0?4:-2)]), K=(x,y,z,A,B,D,c=w,u=0,t=20)=>mdKutu(g,[x,y,z],[A,B,D],t,c,u);
  gemPlak(g,U,-6,1.6,[132,48,40],[132,48,40],T0); gemPlak(g,U.map(([x,z])=>[x*1.12,z+(z>100?3:0)]),1.6,H-3.4,m,m,U); gemPlak(g,GM_DIS,H-3.6,H,a,w); gemPlak(g,GM_DIS.map(([x,z])=>[x*.997,z*.998]),H-3.61,H-3.6,k,k);
  const e=.13, L=(x0,z0,x1,z1,en,c)=>K((x0+x1)/2,H+e/2,(z0+z1)/2,en,e,Math.hypot(x1-x0,z1-z0),c,Math.atan2(x1-x0,z1-z0)), S=(s0,s1,cr,en,c)=>L(...gemXZ(s0,cr),...gemXZ(s1,cr),en,c);
  S(2,GM_BOY,12.4,.7,w); S(2,GM_BOY,-12.4,.7,w); for (let s=6;s<GM_BOY-8;s+=14) S(s,s+8,0,.8,tr); for (let i=0;i<8;i++) S(3,14,-10.5+i*3,1.4,w); L(...gemXZ(GM_BOY,-12.4),...gemXZ(GM_BOY,12.4),.7,w);
  for (const t of GM_TEL) { const p=gemXZ(t,-14.5), q=gemXZ(t,14.5); L(...p,...q,.28,k); for (const r of [p,q]) K(r[0],H+.35,r[1],1.1,.7,1.1,[210,170,40]); }
  for (const x of [GM_MAN[0],8]) { L(x,GM_MAN[1]-6,x,GM_MAN[2]+3,1.1,k); for (const q of [-.9,.9]) L(x+q,GM_MAN[1]-6,x+q,GM_MAN[2]+3,.22,w); } K(GM_MAN[0],H+.1,GM_MAN[1]-12,8,.2,.5,tr);
  for (const [x,z,A,B] of [[-28,30,11,18],[-28,-72,11,18],[40,46,12,18]]) { for (const q of [-1,1]) { K(x+q*A/2,H+.06,z,.3,.12,B,[205,176,60]); K(x,H+.06,z+q*B/2,A,.12,.3,[205,176,60]); } }
  /* köprü */
  const x=-28, z=-22; K(x,H+5,z,9,10,30); K(x+.2,H+2,z,9.4,1,30.4,m); K(x,H+13,z+4,8.4,6,19); K(x,H+17.4,z+7,11.5,3.4,11.5); for (const [y,A,D,q] of [[H+17.6,11.7,11.7,7],[H+13.6,8.6,17,4]]) K(x,y,z+q,A,1.3,D,[90,140,160],0,21); K(x,H+19.4,z+7,12.4,.5,12.4,m); K(x,H+15,z-9,6,7,7,[214,218,220]); K(x,H+18.9,z-9,5,1,6,tr); K(x,H+25,z,1.3,12,1.3); for (const [y,A] of [[H+23,7],[H+27,5],[H+30,3]]) K(x,y,z,A,.35,.35); K(x,H+31.6,z,3.8,1.6,.5,w,.5); K(x,H+21.4,z+7,3.4,3.4,3.4); K(x+4.6,H+8,z-4,.2,5,5,tr); K(x+4.65,H+8,z-4,.2,2.6,2.6,w);
  for (let i=0;i<6;i++) { K(-35.4,H-1.6,86-i*30,2.6,1.6,7,i%2?tr:w); K(49.6,H-2,52-i*15,2,1.4,5,i%2?w:tr); }
  /* güverte araçları ve ekip */
  for (const [X,Z,u] of [[-22,8,.3],[-20,-52,2.8]]) { K(X,H+1,Z,2.2,1.5,4.4,[230,190,50],u); K(X,H+2,Z,1.6,.7,1.4,k,u); } for (const [X,Z,c] of [[-14.6,41,[250,205,40]],[-15,46,[60,170,80]],[-5.4,37,[250,205,40]],[-22,2,[60,110,200]],[-19,-6,[235,235,235]],[-20.6,-6.6,[220,60,50]]]) { K(X,H+.45,Z,.36,.9,.28,[44,50,66]); K(X,H+1.2,Z,.52,.66,.32,c); K(X,H+1.68,Z,.27,.28,.27,c); }
  /* iniş ışığının gövdesi, şeridin solunda */
  K(47,H+2.4,-20,.5,4.6,1.6,k); K(47,H+2.4,-20,.6,.5,8,k); return g;
}
const gemI=(s,cr)=>{ const [x,z]=gemXZ(s,cr); return [x,z]; };
async function gemSahne(){
  const id=++GEM.yuk, me=F, C3=(x,y,z)=>new C.Cartesian3(z,x,y), renk=(h,a=1)=>C.Color.fromCssColorString(h).withAlpha(a);
  const I=GEM.isk=scene.primitives.add(new C.PointPrimitiveCollection()), isik=(x,y,z,c,b=5)=>I.add({position:C3(x,y,z),color:renk(c),pixelSize:b,scaleByDistance:new C.NearFarScalar(150,1.25,6000,.55)});
  GEM.gz=[]; for (let s=4;s<=GM_BOY;s+=16) { for (const c of [-12.6,12.6]) GEM.gz.push(isik(...(([x,z])=>[x,GM_H+.35,z])(gemI(s,c)),'#fff6d8',4.5)); GEM.gz.push(isik(...(([x,z])=>[x,GM_H+.25,z])(gemI(s+8,0)),'#ffffff',3.5)); } for (let y=2;y<=17;y+=3) GEM.gz.push(isik(...(([x,z])=>[x,y,z-1.2])(gemI(-2,0)),'#ff5040',4.5)); for (let i=0;i<GM_DIS.length;i++) { const p=GM_DIS[i], q=GM_DIS[(i+1)%GM_DIS.length], n=Math.max(1,Math.round(Math.hypot(q[0]-p[0],q[1]-p[1])/26)); for (let j=0;j<n;j++) GEM.gz.push(isik(lerp(p[0],q[0],j/n),GM_H+.4,lerp(p[1],q[1],j/n),'#4aa0ff',4)); }
  GEM.gz.push(isik(-28,GM_H+33,-22,'#ff3a30',6),isik(-34,GM_H-2,120,'#30ff70',6),isik(30,GM_H-2,96,'#ff3a30',6));
  for (const z of [-24,-23,-22,-18,-17,-16]) isik(47.5,GM_H+2.4,z,'#35ff7a',4.5); GEM.top=isik(47.5,GM_H+2.4,-20,'#ffb020',7.5);
  /* kapılar: geminin arkasında, süzülüş boyunca */
  const K=GEM.kapi=scene.primitives.add(new C.PolylineCollection()); K.show=false; for (const [i,al] of [450,950,1600,2400,3300].entries()) { const [x,z]=gemXZ(60-al,0), W=15+al*.011, y=GM_H+al*GM_EG+F.b.ground; K.add({positions:[[-1,-.6],[1,-.6],[1,.6],[-1,.6],[-1,-.6]].map(([e,f])=>C3(x+e*W*Math.cos(GM_A),y+f*W,z-e*W*Math.sin(GM_A))),width:i?3:5,material:C.Material.fromType('Color',{color:renk(i?'#ffffff':'#ffd24a',i?.7:1)})}); }
  GEM.tel=scene.primitives.add(new C.PolylineCollection()); GEM.tl=GEM.tel.add({positions:[new C.Cartesian3(),new C.Cartesian3(1,0,0)],width:3,show:false,material:C.Material.fromType('Color',{color:renk('#14181c')})});
  gemKopuk();
  const L=[{g:gemGeo(),x:0,y:0,h:0,u:0}]; const ekle=async(t,D)=>{ try { const q=await mdUcak(t); for (const [x,z,u,r] of D) { const o={x,y:z,h:GM_H+UCAK[t].ground,u,r:mdRenk(r)}; L.push({g:q.g,...o},{g:q.tk,...o}); } } catch (e) { console.warn('gemi uçağı',e); } };
  await Promise.all([ekle('savas',[[-25,72,-.9,'#1b8a9c'],[-25,56,-.9,'#ec7824'],[-26,-92,-.5,'#c8323c'],[-26,-110,-.5,'#1b8a9c']]),ekle('helikopter',[[38,48,2.6,'#ec7824']])]); const {m,sh}=await mdModel(L,{x:0,y:0,h:0},null,13); if (id!==GEM.yuk||F!==me) { m.destroy(); throw 0; } GEM.m=scene.primitives.add(m); GEM.sh=sh;
}
/* burun dalgası ve dümen suyu: suya yatık tek doku */
let gemKC=null; function gemKDoku(){
  if (gemKC) return gemKC; const c=gemKC=document.createElement('canvas'); c.width=128; c.height=512; const g=c.getContext('2d'); let s=5; const r=()=>(s=s*16807%2147483647)/2147483647, lk=(x,y,q,a)=>{ const k=g.createRadialGradient(x,y,0,x,y,q); k.addColorStop(0,`rgba(255,255,255,${a})`); k.addColorStop(1,'rgba(255,255,255,0)'); g.fillStyle=k; g.fillRect(x-q,y-q,2*q,2*q); };
  for (let i=0;i<900;i++) { const y=165+r()*345, f=(y-165)/345, e=11+f*13; lk(64+(r()+r()-1)*e,y,2+r()*5,.36*(1-f)**1.3*(f<.02?f*50:1)); } for (let i=0;i<620;i++) { const y=8+r()*r()*430, f=(y-8)/500, e=2+f*62; for (const k of [-1,1]) lk(64+k*(e+r()*5),y+r()*4,1.5+r()*4,.42*(1-f)**2); } for (let i=0;i<260;i++) { const y=10+r()*156, e=y<60?2+(y-10)*.27:15.5; for (const k of [-1,1]) lk(64+k*(e+r()*3),y,1.5+r()*2.5,.33); } return c;
}
function gemKopuk(){
  const p=[],n=[],t=[],W=72,z0=150,z1=-760; for (const [x,z,u,v] of [[-W,z1,0,0],[W,z1,1,0],[W,z0,1,1],[-W,z0,0,1]]) { p.push(z,x,.7); n.push(0,0,1); t.push(u,v); } const D=C.ComponentDatatype, at=(d,k)=>new C.GeometryAttribute({componentDatatype:D.FLOAT,componentsPerAttribute:k,values:new Float32Array(d)}), pd=new C.GeometryAttribute({componentDatatype:D.DOUBLE,componentsPerAttribute:3,values:new Float64Array(p)});
  GEM.kop=scene.primitives.add(new C.Primitive({asynchronous:false,allowPicking:false,geometryInstances:new C.GeometryInstance({geometry:new C.Geometry({attributes:{position:pd,normal:at(n,3),st:at(t,2)},indices:new Uint16Array([0,1,2,0,2,3]),primitiveType:C.PrimitiveType.TRIANGLES,boundingSphere:new C.BoundingSphere(new C.Cartesian3(-305,0,0),480)})}),appearance:new C.MaterialAppearance({flat:true,translucent:true,closed:false,renderState:{cull:{enabled:false},depthMask:false,depthTest:{enabled:true},blending:C.BlendingState.ALPHA_BLEND},material:C.Material.fromType('Image',{image:gemKDoku(),color:new C.Color(1,1,1,.97)})})}));
}
/* ---- her karede ---- */
function gemMat(R,pit,roll,h){ const x=axes(R.lat,R.lon,R.hdg,pit,roll), o=v3(R,visAlt(h)+hOff(R)); return new C.Matrix4(x.f[0],-x.r[0],x.u[0],o.x, x.f[1],-x.r[1],x.u[1],o.y, x.f[2],-x.r[2],x.u[2],o.z, 0,0,0,1); }
function gemTick(dt){
  const R=F&&F.gemi; if (!R) return; const M=GEM.M=gemMat(R,R.pit,R.roll,R.h), n=NIGHT.d; if (GEM.m) { GEM.m.modelMatrix=M; if (GEM.sh) GEM.sh.setUniform('u_g',n); } if (GEM.isk) { GEM.isk.modelMatrix=M; const a=n>.35; if (GEM.ga!==a) { GEM.ga=a; for (const p of GEM.gz) p.show=a; }
    const q=gemRel(), al=60-q.s, h=F.alt-F.b.ground-R.h-GM_H, e=al>40&&al<9000?clamp((h-al*GM_EG)/(3+al*.012),-1,1):0; GEM.top.position=new C.Cartesian3(-20,47.5,GM_H+2.4+e*2.1); GEM.top.color=C.Color.fromCssColorString(e<-.75?'#ff4030':'#ffb020'); }
  if (GEM.kop) { GEM.kop.modelMatrix=gemMat(R,0,0,0); const k=lerp(1,.16,smooth(.3,.95,n)); GEM.kop.appearance.material.uniforms.color=new C.Color(k,k,k,.97); }
  if (GEM.kapi) { GEM.kapi.show=!F.auto&&!F.ground&&!F.over; GEM.kapi.modelMatrix=gemMat(R,0,0,0); }
  if (GEM.tl) { const v=(R.ev==='halat'||R.ev==='dur')&&R.tl!=null; GEM.tl.show=v; GEM.tel.modelMatrix=M; if (v) { const t=GM_TEL[R.tl], y=gemSerit(R.x,R.z), p=gemXZ(t,-14.5), q=gemXZ(t,14.5), k=gemXZ(Math.max(t,y.s-5),y.cr); GEM.tl.positions=[p,k,q].map(([x,z],i)=>new C.Cartesian3(z,x,GM_H+(i===1?.8:.5))); } }
}
/* ---- ekran ---- */
function gemHud(){
  const R=F.gemi, k=$('gorevK'), q=gemRel(), al=60-q.s, son=gemSon(q), b=$('bGor'); k.hidden=false; b.hidden=!(R.ev==='bekle'&&!F.auto); b.classList.toggle('simdi',!b.hidden); let s, a='', h=course(F,R);
  if (R.ev==='bekle') { s='Mancınık hazır'; a=F.auto?'Fırlatma birazdan':'Hazır olunca fırlat'; h=F.hdg; } else if (R.ev==='firlat') { s='Fırlatılıyor'; h=F.hdg; } else if (R.ev==='halat') { s=`${R.tl+1}. halat tuttu`; h=F.hdg; } else if (R.ev==='dur') { s='Güvertedesin'; h=F.hdg; } else if (R.ev==='kos') { s='Halat kaçtı, tam gaz'; h=F.hdg; } else if (R.pas) { s='Tırman'; h=F.hdg; }
  else if (son) { h=course(F,gemNok(...gemXZ(60,0))); s=!F.gc&&!F.auto?'Tekerleri aç':Math.abs(q.cr)>12+al*.06?(q.cr>0?'Sola gel':'Sağa gel'):(e=>e>6+al*.02?'Yüksektesin, alçal':e<-(3+al*.02)?'Alçaktasın, yüksel':al<900?'Böyle devam':'Şeride hizalısın')(F.alt-F.b.ground-R.h-GM_H-al*GM_EG); }
  else if (!F.auto&&al>1500&&Math.abs(q.cr)<al*.5) { h=course(F,gemNok(...gemXZ(60,0))); s='Gemiye dön'; } else { h=course(F,gemNok(...gemXZ(60-3400,0))); s=F.auto?(R.ev==='son'?'Şeride dönülüyor':'Geminin arkasına geçiliyor'):'Geminin arkasına geç'; }
  if (!a) a=`Gemiye ${q.d<950?n0(q.d)+' m':km(q.d)}`; k.querySelector('b').textContent=s; k.querySelector('small').textContent=a; k.querySelector('svg').style.transform=`rotate(${wrap(h-F.hdg)*R2D}deg)`; k.querySelector('i').hidden=true;
  $('pD').textContent=F.ground?s:`Gemi ${km(q.d)}`; const f={bekle:0,firlat:.05,tir:.15,ruz:.4,son:.6,kos:.5,halat:1,dur:1}[F.auto||F.ground?R.ev:son?'son':al>0?'ruz':'tir']; $('track').firstElementChild.style.width=f*100+'%'; $('track').lastElementChild.style.left=f*100+'%';
  const y=$('bSkip'), v=gemAtlar(); y.hidden=!v; y.firstChild.textContent='Yaklaşmaya'; y.lastChild.textContent='atla';
}
function gemBitti(k){
  const R=F.gemi, T=R.T, el=!F.auto; F.over=true; F.paused=true; $('bGor').hidden=true; const ge=GEMILER.find(t=>t!==T);
  card(k?'Denize değdin':el?'Gemiye indin':'Gemiye böyle inilir',k?'Can yeleklerin açıldı, geminin botu seni almaya geliyor. Suyun üstünde biraz daha yüksekten uç.':T.tod==='gece'?'Karanlıkta, sallanan bir güverteye.':'İki yüz metrelik, sallanan bir güverteye.',k?[]:[['Tutan halat',`${R.tl+1}. halat, dörtten`],['Orta çizgiden',Math.abs(R.cr).toFixed(1).replace('.',',')+' m'],['Teker koyma',F.sink<3.6?'Yumuşak':F.sink<5.5?'Tam gemi inişi':'Sert'],...(R.hak?[['Pas geçme',R.hak+' kez']]:[])],
    [[el||k?'Yeniden in':'Şimdi ben ineceğim',()=>{ F.auto=false; GEM.elle=1; gemArka(); toast('Kumanda sende. Kapılardan geç, güverteye in',3500); }],['Baştan başla',()=>gemBasla(T.id,GEM.elle)],[T.tod==='gece'?'Gündüz dene':'Gece dene',()=>gemBasla(ge.id,1)],['Başka görev seç',()=>{ goHome(); openSheet('turlar'); TUR.ac=performance.now(); turSekme('gorev'); }],['Ana ekran',goHome]]);
}
function gemSil(){ GEM.yuk++; for (const k of ['m','isk','kop','kapi','tel']) if (GEM[k]) { if (!GEM[k].isDestroyed()) scene.primitives.remove(GEM[k]); GEM[k]=null; } GEM.sh=GEM.top=GEM.tl=GEM.gz=null; GEM.ga=undefined; if (F&&F.gemi) { F.gemi=null; $('gorevK').hidden=$('bGor').hidden=true; } }
