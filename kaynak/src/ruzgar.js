/* ---------- havanın uçuşa etkisi: rüzgâr, türbülans, alet göstergesi, pas geçme ----------
   Ayar opt.etki: '0' kolay (hava yalnız görüntü), '1' gerçekçi. Hava kapalıysa rüzgâr da yoktur. Rüzgâr yalnız havada sürükler; otopilot burnunu rüzgâra çevirip rotada kalır, küçük uçakta rüzgâr sınırlanır. */
const RZ={v:0,y:0,tb:0,F:null,yr:0,on:null,var:null,vt:0,il:''}, RZ_TIP={bulutlu:4,yagmur:7,kar:6,sis:1,firtina:14};   // y: rüzgârın estiği yön (geldiği yer), m/s
const rzAcik=()=>opt.etki!=='0'&&opt.hava!=='0'&&!(opt.hava==='gercek'&&window.LOCAL_TILES);
const rzSinir=P=>P.vr?P.vr*.2:7;
/* kalkıştan önce iki havaalanının havası: pist rüzgâra göre seçilsin, varış havası anonsta söylensin */
async function rzOnden(a,b){
  RZ.on=null; RZ.var=null; RZ.yr=Math.random()*2*Math.PI; if (opt.hava!=='gercek'||window.LOCAL_TILES||performance.now()<(HV.kota||0)) return; const L=b&&b!==a?[a,b]:[a], id=RZ.id=(RZ.id||0)+1;
  try { const j=await hvAl(L); if (RZ.id!==id) return; RZ.on={a,h:hvCevir(j[0].current)}; if (L[1]&&j[1]) RZ.var={a:b,h:hvCevir(j[1].current)}; } catch {}
}
function rzUcus(){ RZ.v=RZ.tb=0; RZ.F=F; const o=RZ.on; if (o&&o.a===F.from&&dist(F,o.a)<6e4) { HV.ver={lat:o.a.lat,lon:o.a.lon,h:o.h}; HV.soy=F; HV.vt=performance.now(); HV.hata=0; const me=F; setTimeout(()=>{ if (F===me&&opt.hava==='gercek') toast(hvYazi(),4500); },4200); hvNot(); } }
function rzAlan(a){   // bir havaalanındaki rüzgâr: {v m/s, y geldiği yön}; bilinmiyorsa null
  if (!rzAcik()||!a) return null; if (opt.hava!=='gercek') return {v:RZ_TIP[opt.hava]||0,y:RZ.yr}; const h=RZ.on&&RZ.on.a===a?RZ.on.h:RZ.var&&RZ.var.a===a?RZ.var.h:null; return h&&h.ruz!==undefined?{v:h.ruz/3.6,y:(h.yon||0)*D2R}:null;
}
const rzPist=(a,P)=>{ const z=rzAlan(a); return z?h=>{ const t=-Math.cos(z.y-h)*Math.min(z.v,rzSinir(P)*1.2); return t>2?45+t*14:0; }:()=>0; };   // arkadan rüzgârlı pistin cezası
function rzTick(dt){
  if (!F||F.uzay) return; if (RZ.F!==F) rzUcus(); const Z=F.zor&&opt.etki!=='0'&&F.zor.T; if (!rzAcik()&&!Z) { RZ.v=RZ.tb=0; return; } let v=0, y=RZ.y; if (rzAcik()&&hvAcik()) { if (opt.hava==='gercek') { const h=HV.soy===F&&HV.ver&&dist(F,HV.ver)<4e5&&HV.ver.h; if (h&&h.ruz!==undefined) { v=h.ruz/3.6; y=(h.yon||0)*D2R; } } else { v=RZ_TIP[opt.hava]||0; y=RZ.yr; } }
  if (Z) { v=Z.ruz[0]; y=Z.ruz[1]*D2R; } v=Math.min(v,rzSinir(F.P)); const k=1-Math.exp(-dt*Math.max(1,F.eff||1)/5); if (v>.1) RZ.y=RZ.v<.3?y:wrap(RZ.y+wrap(y-RZ.y)*k); RZ.v+=(v-RZ.v)*k;
  const d=HV.d, tb=rzAcik()&&d?clamp((d.r*HV.al*.55+HV.ic*.5)*smooth(15,200,F.alt-F.gs),0,1):Z?(Z.tb||0)*smooth(30,300,F.alt-F.gs):0; RZ.tb+=(tb-RZ.tb)*k;
  /* varışa yaklaşınca oradaki güncel havaya göre pisti bir kez daha seç */
  const h=HV.ver; if (F.to&&F.auto&&F.phase==='nav'&&!F.rzP&&opt.hava==='gercek'&&rzAcik()&&h&&HV.soy===F&&dist(h,F.to)<1e5&&F.plan&&F.left>F.plan.D*4) { F.rzP=1; RZ.var={a:F.to,h:h.h}; setPlan(); }
}
/* o anki rüzgârın büyüklüğü: yüksekte artar, hıza göre sınırlanır; otopilot teker koyarken yatışla karşılar */
function rzGuc(){ if (RZ.v<.05) return 0; const agl=F.alt-F.gs-F.b.ground, P=F.P; let w=RZ.v*(1+.9*smooth(100,3000,agl)); w=Math.min(w,Math.max(0,F.v)*.24); if (P.heli) w*=smooth(5,30,F.v); if (F.auto) w*=lerp(.12,1,smooth(2,26,agl)); return w; }
const rzBas=(trk,o=1)=>{ const w=rzGuc(); return w?trk+o*Math.asin(clamp(w*Math.sin(RZ.y-trk)/Math.max(F.v,8),-.4,.4)):trk; };   // bu rotada kalmak için burnun bakacağı yön
const rzKar=h=>RZ.v*Math.cos(RZ.y-h), rzYan=h=>RZ.v*Math.sin(RZ.y-h);   // karşıdan, sağdan esen pay
function rzSalla(o,dt){   // türbülans: kumandaya binen yumuşak dalga
  const a=RZ.tb; if (a<.02) return; const t=F.t, P=F.P, k=a*(P.len<20?1.25:P.len>50?.7:1)*(F.auto?.45*smooth(40,250,F.alt-F.gs):1); o.roll+=k*.17*(Math.sin(t*1.3)+.6*Math.sin(t*2.9+1.7)+.35*Math.sin(t*5.1+.4)); const g=k*.028*(Math.sin(t*1.7+2)+.7*Math.sin(t*3.3)+.3*Math.sin(t*6.1)); if (o.gam!==null) o.gam+=g; else o.vs+=g*40;
}
function rzSurukle(dt){ const w=rzGuc(), c=w&&F.auto&&F.phase==='final'&&F.plan&&F.alt-F.gs<80?rzBas(F.plan.hdg)-F.plan.hdg:null; if (c!==null&&F.rzc!=null) F.hdg=wrap(F.hdg+c-F.rzc); F.rzc=c; if (!w) return;   // teker koymadan önce burun dümenle pist yönüne gelir
  F.lat=clamp(F.lat-Math.cos(RZ.y)*w*dt/RE,-1.55,1.55); F.lon=wrap(F.lon-Math.sin(RZ.y)*w*dt/(RE*Math.cos(F.lat))); }
/* ---------- alet göstergesi: elle uçarken seçili pistin ekseni ve süzülüşü ---------- */
function ilsVeri(){   // x: sağa git (+), y: yüksel (+); 1 tam sapma
  if (F&&F.gemi) return gemIls(); const p=F&&F.plan; if (!p||F.uzay||F.P.heli||F.ground||F.landed||!F.to) return null; if (F.zor&&F.zor.L-F.zor.s>900&&F.zor.yan<2500) return zorIls(); const d=dist(F,p), eg=p.egim||.0524; if (d>22000) return null; const b=wrap(course(p,F)-(p.hdg+Math.PI)), al=d*Math.cos(b), cr=d*Math.sin(b); if (al<-200||Math.abs(wrap(F.hdg-p.hdg))>1.3||Math.abs(cr)>al*.6+500) return null;
  return {x:clamp(cr/(al*.05+60),-1,1),y:clamp((p.el+Math.max(0,al)*eg-(F.alt-F.b.ground))/(Math.max(0,al)*.014+14),-1,1),al,id:p.id||'',d:p};
}
function rzHud(){
  const e=$('ils'), v=F.auto||F.over||F.gemi||view.mode===2||view.mode===8?null:ilsVeri(); e.hidden=!v; if (v) { const w=RZ.v>.7?`<i style="transform:rotate(${Math.round((RZ.y+Math.PI-F.hdg)*R2D)}deg)">↑</i>${opt.unit==='kt'?n0(RZ.v/KT):n0(RZ.v*3.6)}`:'', s=(v.id?'Pist '+v.id+' · ':'')+km(Math.max(0,v.al)); e.children[0].style.transform=`translateX(${(v.x*32).toFixed(1)}px)`; e.children[1].style.transform=`translateY(${(-v.y*32).toFixed(1)}px)`; if (RZ.il!==s+w) { RZ.il=s+w; e.children[3].innerHTML=esc(s)+(w?'<br>Rüzgâr '+w:''); } e.classList.toggle('iyi',Math.abs(v.x)<.25&&Math.abs(v.y)<.35); }
  /* görüş kısayken karar yüksekliği */
  const agl=F.alt-F.gs-F.b.ground, o=F.kaY; F.kaY=agl; if (!F.auto&&v&&HV.d&&HV.d.s>1/1500&&o>75&&agl<=75&&F.vs<0) toast('Karar yüksekliği: pisti görmüyorsan pas geç',4500);
}
const pasOlur=()=>!!(F&&!acilSuz()&&F.plan&&F.to&&!F.ground&&!F.over&&!F.P.heli&&!F.landed&&(F.auto?F.phase==='final'&&F.left<F.plan.D*.7:(v=>v&&v.al<F.plan.D*.7)(ilsVeri())));
function pasGec(){ if (!pasOlur()) return; if (F.zor) { zorSar('Pas geçtin, yaklaşma baştan'); return; } if (gzVar()) GZ.ac=GZ.fl=0; F.auto=true; F.phase='climb'; F.pas=1; F.flare=false; F.rwHdg=F.plan.hdg; F.go=0; F.warp=Math.min(F.warp,3); toast('Pas geçiliyor, otopilot yeniden yaklaşacak',3500); telPas(); paintHud(); }
