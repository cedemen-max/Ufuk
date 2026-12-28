/* ---------- canlı izleme: devralınan gerçek uçağın manevralarını kısa bir gecikmeyle (ara sunucuyla 6, yedek kaynakla 15 sn) izler ----------
   Otopilot açık ve zaman ×1 iken uçağı pilot() değil, gerçek uçağın bildirdiği noktalardan geçen eğri uçurur (gzStep). Eğri gzGec() kadar geçmişten okunur:
   sorgular sıkken hareketin tamamı bilinir, seyrekken son nokta düz uzatılır ve yeni nokta gelince fark yavaşça kapatılır, sıçrama olmaz.
   İniş de canlıdır: piste yaklaşırken uçak gerçeğinin yerinde ve hızında uçar; son kilometrelerde yükseklik süzülüşe, yan sapma pist eksenine oturtulur (yayınlanan yükseklik ±20 m oynar, haritadaki pist de birkaç metre kayıktır),
   tekerler yere yumuşak değer, koşuda gerçeğin hızı izlenir (gzRule). Pistten çıkınca uçak gerçeğinin geçtiği taksi yollarından park yerine gider (gzTaksi); sinyal gelmezse oyunun otopilotu götürür.
   Günlük hak azdır (100): düz uçuşta seyrek, dönüş, alçalma ve yaklaşmada sık sorulur; uçuşun sonuna yetmeyecekse aralıklar uzar (gzAra). */
let GZ=null; const gzGec=()=>GZ&&(GZ.yr||GZ.kk)?araVar()?14e3:24e3:araVar()?6e3:15e3;   // takside yer seyrek sorulur, dönüşler bilinsin diye biraz daha geriden gidilir
const gzVar=()=>!!GZ&&GZ.f===F&&!!F, gzAcik=()=>gzVar()&&GZ.ac&&F.auto&&(!F.ground||!!GZ.in||!!GZ.kk);   // GZ.in: iniş koşusu da canlı, GZ.yr: pistten sonraki taksi
const gzYr=()=>gzAcik()&&!!GZ.yr, gzKk=()=>gzAcik()&&!!GZ.kk;   // GZ.kk: kapıdan canlı kalkış (1 yerde, 2 havalandı)
/* alçakta uydudan ölçülen yükseklik (alt_geom, deniz seviyesine çevrilir), yukarıda uçuş seviyesi */
const gzYuk=a=>{ const b=+a.alt_baro*.3048||0; return a.alt_geom===undefined?b:lerp(+a.alt_geom*.3048-geoidAt(a.lat*D2R,a.lon*D2R),b,smooth(3500,6000,b)); };
/* yanıttaki uçak → nokta; yerdeyse yer:1 */
const gzNokta=(a,t)=>({id:a.hex,t:t-(a.seen_pos||0)*1e3,lat:a.lat*D2R,lon:a.lon*D2R,yer:a.alt_baro==='ground',yy:a.track===undefined,vy:a.gs===undefined,hy:a.alt_baro==null&&a.alt_geom==null,h:gzYuk(a),g:a.alt_geom!==undefined?1:0,v:(a.gs||0)*.51444,y:(a.track||0)*D2R,vs:(a.baro_rate||0)*.00508});
/* t anındaki yer: iki noktanın arasında Hermite eğrisi, son noktadan sonra düz gidiş */
function gzYer(N,t){
  let i=N.length-1; while (i>0&&N[i].t>t) i--; const a=N[i], b=N[i+1], s=(t-a.t)/1e3;
  if (!b&&a.yer&&GZ&&GZ.yr) return {lat:a.lat,lon:a.lon,h:a.h}; if (!b||s<0) { const q=dest(a,a.y,a.v*s); return {lat:q.lat,lon:q.lon,h:a.h+a.vs*clamp(s,-60,45)}; }
  if (a.yer&&b.yer) return gzYerde(N,i,s/((b.t-a.t)/1e3));
  const T=(b.t-a.t)/1e3, u=s/T, u2=u*u, u3=u2*u, A=u3-2*u2+u, B=3*u2-2*u3, D=u3-u2, k=Math.cos((a.lat+b.lat)/2), X=wrap(b.lon-a.lon)*RE*k, Y=(b.lat-a.lat)*RE;
  const x=A*T*a.v*Math.sin(a.y)+B*X+D*T*b.v*Math.sin(b.y), y=A*T*a.v*Math.cos(a.y)+B*Y+D*T*b.v*Math.cos(b.y), o=(b.h-a.h)/T, vs=p=>o?clamp(p/o,0,3)*o:0;
  return {lat:a.lat+y/RE,lon:a.lon+x/RE/k,h:a.h+A*T*vs(a.vs)+B*(b.h-a.h)+D*T*vs(b.vs)};
}
/* yerde: bildirilen yön eski kalır, bu yüzden teğet komşu noktalardan bulunur; ilerleme hep ileriyedir */
function gzYerde(N,i,u){
  const a=N[i], b=N[i+1], k=Math.cos(a.lat), V=(p,q)=>[wrap(q.lon-p.lon)*RE*k,(q.lat-p.lat)*RE], c=V(a,b), m=Math.hypot(...c), T=(b.t-a.t)/1e3, e=v=>clamp(v*T/Math.max(m,.5),0,3), tg=(p,q)=>{ const w=V(p,q), l=Math.hypot(...w)||1; return [w[0]/l*m,w[1]/l*m]; };
  const H=(u,p,q)=>(u*u*u-2*u*u+u)*p+(u*u*u-u*u)*q, B=u=>3*u*u-2*u*u*u, f=clamp(B(u)+H(u,e(a.v),e(b.v)),0,1), A=tg(N[i-1]||a,b), D=tg(a,N[i+2]||b);
  return {lat:a.lat+(B(f)*c[1]+H(f,A[1],D[1]))/RE,lon:a.lon+(B(f)*c[0]+H(f,A[0],D[0]))/RE/k,h:a.h+(b.h-a.h)*u};
}
/* yeni nokta: gösterilen yer değişmesin diye eğrinin farkı kaymaya (x, y, h) eklenir */
function gzEkle(p,ek=[]){
  const N=GZ.N, s=N[N.length-1]; if (s&&p.t<s.t+2000) return false; const e=s&&gzYer(N,GZ.t), g=s&&gzYer(N,p.t);
  const o=s?gzBasinc(e.h):0; N.push(...ek,p); while (N.length>3&&N[1].t<GZ.t-(GZ.in?6e4:3e4)) N.shift(); if (!s) return true; const y=gzYer(N,GZ.t), k=Math.cos(y.lat);
  GZ.x+=wrap(e.lon-y.lon)*RE*k; GZ.y+=(e.lat-y.lat)*RE; GZ.h+=e.h+o-y.h-gzBasinc(y.h); if (dist(g,p)>350||Math.abs(wrap(p.y-s.y))>.09||Math.abs(p.vs-s.vs)>2.5) GZ.man=performance.now()+5e4; return true;
}
/* sorgu aralığı (sn) */
function gzAra(){
  const s=GZ.N[GZ.N.length-1], u=dist(s,F.to), el=F.to.el||0, v=Math.max(s.v,80), yak=GZ.in||u<6e4||s.h-el<3e3&&s.vs<2, orta=Math.abs(s.vs)>2.5||performance.now()<GZ.man||u<3e5&&s.h-el>u*.042;   // alçalmanın başlayacağı yerde de sık
  if (GZ.kk) return kkAra();
  if (GZ.yr) return araVar()?UCK.gk<200||UCK.sk<70?14:8:15;
  /* ara sunucunun hakkı bütün oyuncuların: kalanın yarısı bu uçuşa yetmeyecekse aralıklar uzar */
  if (araVar()) { const A=[GZ.in||u<8e3?4:5,9,20], ge=Math.min(u,6e4)*1.35/v/A[0]+clamp(u-6e4,0,14e4)/v/A[1]+Math.max(0,u-2e5)/v/A[2]; return clamp(A[yak?0:orta?1:2]*Math.max(1,ge/Math.max(1,UCK.gk*.5),UCK.sk<100?100/Math.max(1,UCK.sk):1),0,90); }
  const kal=Math.max(0,(GER.hak??100)-6), ger=Math.min(u,6e4)*1.35/v/11+clamp(u-6e4,0,14e4)/v/28+Math.max(0,u-2e5)/v/80;   // buradan inişe kadar gereken sorgu
  return kal<1?1/0:(yak?11:orta?(u<2e5?22:32):80)*Math.max(1,ger/kal);
}
async function gzSor(){
  if (GZ.yuk||uckDur()) return null; const me=GZ, t=performance.now(); me.yuk=1; me.son=GER.son=t; let s=null, ok=false;
  const cev=opt.trf!=='0'&&(!RDR.tl||t-RDR.tl>(araVar()?6e4:85e3)||RDR.f!==F), e=me.N[me.N.length-1], c=e?gzYer(me.N,t):F;   // arada bir çevresiyle birlikte sorulur: hava trafiği ayrıca istek harcamaz
  try { const {j,t:n}=await uckIste(cev?`point/${(c.lat*R2D).toFixed(2)}/${(wrap(c.lon)*R2D).toFixed(2)}/100`:'hex/'+encodeURIComponent(F.ger.id)), a=(j.ac||[]).find(a=>a.hex===F?.ger?.id&&a.lat!==undefined); ok=true; if (cev&&GZ===me) { RDR.trf=rdrCevir(j,n).filter(x=>x.id!==F.ger.id); RDR.tl=RDR.tt=n; RDR.f=F; RDR.thata=0; } if (a) s=gzNokta(a,n);
    if (me.N.length&&dist(F,F.to)<15e4) { const L=a&&a.nav_qnh&&a.alt_baro<18e3?[a.nav_qnh]:me.bas?[]:(j.ac||[]).filter(q=>q.nav_qnh&&q.alt_baro<1e4&&dist({lat:q.lat*D2R,lon:q.lon*D2R},F.to)<6e4).map(q=>q.nav_qnh).sort((x,y)=>x-y); if (L.length&&GZ===me) gzQnh(L[L.length>>1]); }
  } catch {} me.yuk=0; return GZ===me&&GZ.f===F?{ok,s}:null;
}
function gzBaslat(p){ GZ={f:F,ac:1,N:p?[p]:[],t:performance.now()-gzGec(),x:0,y:0,h:0,son:0,man:0,yok:0,yuk:0,wx:0,wy:0,bas:0,w:0,fl:0,in:0}; F.warp=1; }
/* eğrinin şu anki yeriyle uçağın yeri arasındaki farkı kaymaya yazar */
function gzOtur(){ const y=gzYer(GZ.N,GZ.t); GZ.x=wrap(F.lon-y.lon)*RE*Math.cos(y.lat); GZ.y=(F.lat-y.lat)*RE; GZ.h=F.alt-y.h-gzBasinc(y.h); }
function gzBirak(yazi){ if (!gzVar()||!GZ.ac) return; if (GZ.yr) { gzPark(yazi); return; } GZ.ac=0; if (F.auto&&!F.ground) { F.phase=F.ger.pist?'final':'nav'; setPlan(); } hudT=0; if (yazi) toast(yazi,5500); }
/* kararıp gerçek uçağın yanında açılır */
function gzAtla(){ const me=GZ; if (me.at) return; me.at=1; $('fade').style.opacity=1; setTimeout(()=>{ if (GZ===me&&gzVar()) { me.t=performance.now()-gzGec(); me.x=me.y=me.h=me.wx=me.wy=0; const y=gzYer(me.N,me.t), s=me.N[me.N.length-1]; F.lat=y.lat; F.lon=y.lon; F.alt=y.h+gzBasinc(y.h); F.hdg=view.hdg=s.y; F.v=Math.max(s.v,30); F.gam=F.roll=0; F.gNow=undefined; nearT=0; safeV=-1e9; me.at=0; } $('fade').style.opacity=0; },400); }
/* "Canlı": gerçek uçağa dön. yakin: yalnız yakındaysa (otopilot yeniden açılınca) */
async function gzDon(yakin){
  if (!F||!F.ger||F.ground||F.over||F.acil) return; if (uckDur()||!araVar()&&GER.hak!==undefined&&GER.hak<7) { toast('Bugünkü sorgu hakkı bitti, otopilot sürdürüyor'); return; } if (!gzVar()) { gzBaslat(null); GZ.ac=0; } if (GZ.yuk) return;
  const bk=Math.max(GER.son,RDR.tt)+uckAra()-performance.now(); if (!yakin) toast('Gerçek uçak aranıyor…',2500); if (bk>0) await new Promise(r=>setTimeout(r,bk)); if (!gzVar()||F.ground||F.over) return;
  const q=await gzSor(); if (!q||!gzVar()||F.ground||F.over||yakin&&!F.auto) return; if (!q.s||q.s.yer) { toast(q.s?'Gerçek uçak indi, otopilot sürdürüyor':'Gerçek uçak şu an görünmüyor, otopilot sürdürüyor',4500); return; }
  const u=dist(F,gzYer([q.s],performance.now()-gzGec())); if (yakin&&u>8e3) { toast(`Gerçek uçaktan ${km(u)} uzaktasın. Yanına dönmek için Zaman, Canlı`,5500); return; }
  F.auto=true; F.warp=1; F.phase='nav'; F.ger.pist=null; GZ.w=GZ.fl=GZ.in=0; GZ.N=[q.s]; GZ.ac=1; GZ.yok=0; GZ.t=performance.now()-gzGec(); if (u>8e3||Math.abs(F.alt-q.s.h)>900) gzAtla(); else gzOtur(); toast('Canlı: gerçek uçağı izliyorsun'); hudT=0; paintHud();
}
/* basınç yüksekliği → gerçek yükseklik: varışın hava basıncıyla, alçaldıkça tam. Basınç: uçağın kendi ayarı (nav_qnh), yoksa varış çevresindeki alçak uçakların ayarının ortancası, o da yoksa hava servisi */
function gzQnh(p){ if (!(p>930&&p<1070)) return; const b=(p-1013.25)*8.3, e=gzBasinc(F.alt); if (Math.abs(b-(GZ.bas||0))<3) return; GZ.bas=b; GZ.h-=gzBasinc(F.alt)-e; }
const gzBasinc=h=>GZ.N[GZ.N.length-1]?.g?0:(GZ.bas||0)*(1-smooth(3500,6000,h));
/* gerçek uçağın yaklaştığı pist başı */
function gzPist(){
  const I=info(F.to); let en=null; if (I) for (const r of I.rws) for (const g of [1,-1]) { const h=g>0?r.hdg:wrap(r.hdg+Math.PI), o=g>0?r.A:r.B, u=V2.add([0,0],r.u,g), d=V2.sub(toM(I.a,F),o), al=-V2.dot(d,u), cr=Math.abs(V2.cr(u,d)); if (al<(F.ger.pist?2000:300)||al>13e3||cr>150+al*.03||Math.abs(wrap(F.hdg-h))>.2||r.len<900) continue; if (!en||cr<en.cr) en={cr,al,I,r,g,hdg:h,o,u,len:r.len,id:r.id[g>0?0:1],...frM(I.a,o)}; } return en;
}
/* pist haritada yoksa: gerçek uçağın alçaldığı doğru pist sayılır, böylece iniş yine onun yerine olur */
function gzPistKur(){
  const I=info(F.to), N=GZ.N, s=N[N.length-1], e=N[N.length-2], agl=F.alt-F.gs; if (!I||!e||agl>240||!(s.yer||s.vs<-1)||s.v<30||Math.abs(wrap((s.yy?e.y:s.y)-e.y))>.06||Math.abs(wrap(F.hdg-e.y))>.12) return null;
  const h=e.y, k=I.rws.find(r=>Math.abs(Math.sin(r.hdg-h))<.12), len=k?k.len:2500, A=toM(I.a,dest(F,h,Math.max(0,agl-F.b.ground)/.0524-300)), u=[Math.sin(h),Math.cos(h)], r=mkRunway(I.a,A,V2.add(A,u,len),k?k.id[Math.cos(k.hdg-h)>0?0:1].replace(/\D/g,''):'',45,true), y=(p,d)=>{ const q=flatAt(p,undefined,true); return q===undefined?d:q; }; r.hA=y(r.pa,k?k.hA:I.a.el||0); r.hB=y(r.pb,k?k.hB:r.hA);
  return {cr:0,al:0,I,r,g:1,hdg:r.hdg,o:A,u,len,id:r.id[0],...r.pa};
}
/* varışta şu an hangi yöne iniliyor: çevrede alçalan uçakların çoğunluğu; yoksa plandaki pist */
function gzInYon(){
  if (F.ger.pist) return F.ger.pist.hdg; const t=performance.now(), el=F.to.el||0;
  if (!(t-(GZ.yt||-1e9)<2e4)) { GZ.yt=t; const A=(RDR.trf||[]).filter(a=>dist(a,F.to)<25e3&&a.h-el<1100&&a.vs<-1.5&&a.v>50&&a.v<100&&Math.cos(course(a,F.to)-a.y)>.8).map(a=>a.y); let en=0; for (const h of A) { const n=A.filter(q=>Math.abs(wrap(q-h))<.26).length; if (n>en) { en=n; GZ.yn=h; } } }
  return GZ.yn??F.plan?.hdg;
}
/* gerçek uçağın kalan süresi (sn): piste girmek için dolanacağı yol + alçalırken yavaşlaması. Hız tablosu [kalan km, m/sn] ve 18 km'lik son düzlük, Londra, Paris ve Amsterdam'daki 25 gerçek inişten ayarlandı (ortalama yanılma 1,3 dk) */
const GZ_HIZ=[[0,69],[9,74],[20,88],[40,118],[70,150],[120,200],[220,240]];
function gzSure(a,to,yon,L){
  const d=dist(a,to); if (!L) { L=d; if (yon!==undefined) { const bt=wrap(course(to,a)-yon-Math.PI), al=d*Math.cos(bt)-1500, cr=d*Math.sin(bt), duz=al>0&&Math.abs(cr)<1500+al*.12&&Math.abs(wrap(a.hdg-yon))<.87; L=duz?Math.hypot(al,cr):Math.hypot(al-18e3,cr)+18e3; } L=Math.max(L,((a.alt||0)-(to.el||0)-60)*19); }
  const v=Math.max(a.v,L>15e4?200:25); let T=0; const son=Math.min(L,2.2e5); for (let s=0;s<son;s+=1e3) { const k=(s+500)/1e3; let i=0; while (i<GZ_HIZ.length-2&&k>GZ_HIZ[i+1][0]) i++; const [p,x]=GZ_HIZ[i], [q,y]=GZ_HIZ[i+1]; T+=Math.min(1e3,son-s)/Math.min(v,x+(y-x)*clamp((k-p)/(q-p),0,1)); }
  return T+(L-son)*1.03/v;   // gerçek rota düz çizgiden biraz uzundur
}
const gerPist=a=>F.ger&&F.ger.pist&&F.ger.pist.I.a===a?F.ger.pist:null;
function gzStep(dt){
  const P=F.P, hd=performance.now()-gzGec(), k=hd-GZ.t; if (Math.abs(k)>2e4) { if (!GZ.at) { if (k>0) GZ.don=1; gzAtla(); } } else GZ.t+=dt*1e3*(1+clamp(k/1e4,-.12,.12));   // yavaş telefonda geride kalan saat yavaşça yetişir
  if (GZ.at) { move(F.v*dt); return; }
  /* kayma yavaşça kapanır; hızı da yumuşak değişir, yoksa uçak gereksiz yatar */
  const y=gzYer(GZ.N,GZ.t), m=Math.hypot(GZ.x,GZ.y); o=m>.01?Math.min(.06,F.v*.1/m):0, z=1-Math.exp(-dt*.3); GZ.wx+=(GZ.x*o-GZ.wx)*z; GZ.wy+=(GZ.y*o-GZ.wy)*z; GZ.x-=GZ.wx*dt; GZ.y-=GZ.wy*dt; GZ.h-=clamp(GZ.h*.09,-12,12)*dt;
  const I=gzInis(y,dt), la=y.lat+GZ.y/RE+(I?I.y/RE:0), lo=y.lon+(GZ.x+(I?I.x:0))/RE/Math.cos(y.lat), al=I?I.h:Math.max(y.h+gzBasinc(y.h)+GZ.h,F.gs+F.b.ground+90), p={lat:F.lat,lon:F.lon}, q={lat:la,lon:lo}, d=dist(p,q), vy=d/dt, h0=F.hdg;
  F.lat=la; F.lon=lo; F.dist+=d; F.v+=(clamp(vy,20,P.max*1.15)-F.v)*(1-Math.exp(-dt*1.2)); if (d>.02) F.hdg=wrap(F.hdg+wrap((I&&I.w>.9&&I.al<900?F.plan.hdg:course(p,q))-F.hdg)*(1-Math.exp(-dt*2.2)));
  const w=wrap(F.hdg-h0)/dt; GZ.dn=(GZ.dn||0)+(w-(GZ.dn||0))*(1-Math.exp(-dt*1.1)); F.roll+=(clamp(Math.atan(GZ.dn*F.v/G),-.6,.6)-F.roll)*(1-Math.exp(-dt*1.6));
  if (!GZ.fl) F.vs+=(clamp((al-F.alt)/dt,-45,45)-F.vs)*(1-Math.exp(-dt*1.5)); F.alt=al; F.maxAlt=Math.max(F.maxAlt,al); F.gam=Math.asin(clamp(F.vs/Math.max(F.v,20),-.4,.4));
  const aoa=(1.5+7*clamp((P.vr*1.7-F.v)/P.vr,0,1))*D2R; F.pit+=(F.gam+aoa-F.pit)*(1-Math.exp(-dt*2)); F.left=I?Math.max(I.al,0):dist(F,F.plan||F.to); if (F.gNow!==undefined) F.gs=F.gNow; F.thrShow=F.flare?.05:clamp(.45+F.gam*2.2,.05,1);
  if (GZ.fl&&F.alt<=F.gs+F.b.ground) { const s=-F.vs; F.alt=F.gs+F.b.ground; F.hdg=F.plan.hdg; if (F.tk) F.gp=F.gc=1; sesOlay('temas',s); efDegme(s); KOK.js=Math.min(.03,.004+Math.max(0,s)*.005); GZ.fl=0; GZ.in=1; tekerKoy(s); }
}
/* pist belli olunca son yaklaşma: x, y pist eksenine oturtma (m), h uçağın yüksekliği, al teker koyma noktasına kalan yol. Gerçek uçak pas geçerse ağırlık (GZ.w) sıfıra iner ve yine yalnız gerçeği izlenir */
function gzInis(y,dt){
  const pl=F.plan; if (!gerPist(F.to)||!pl||!pl.r) return null; const b=F.b.ground, P=F.P, p={lat:y.lat+GZ.y/RE,lon:y.lon+GZ.x/RE/Math.cos(y.lat)}, d=dist(p,pl), bt=wrap(course(pl,p)-pl.hdg-Math.PI), al=d*Math.cos(bt), cr=d*Math.sin(bt), s=GZ.N[GZ.N.length-1];
  const L=y.h+gzBasinc(y.h)+GZ.h, prof=pl.el+Math.max(al,0)*.0524+b, pas=!s.yer&&s.vs>2.5&&s.h>pl.el+70, uy=!pas&&Math.abs(cr)<150&&(GZ.w>.5||s.yer||Math.abs(L-prof)<(s.g||GZ.bas?150:330)+al*.02);
  GZ.w=clamp(GZ.w+(uy?Math.min(clamp(F.v/Math.max(al-600,200),.06,.35)*dt,Math.max(0,smooth(6500,2500,al)-GZ.w)):-.2*dt),0,1); const w=GZ.w, e=GZ.w*smooth(3000,500,al), x=e*cr*Math.cos(pl.hdg), yy=-e*cr*Math.sin(pl.hdg);
  let h=lerp(Math.max(L,F.gs+b+lerp(20,70,smooth(1500,5000,al))),prof,w);
  if (!GZ.fl&&w>.9&&al<1500&&h-b-pl.el<55) { GZ.fl=1; F.vs=clamp(F.vs,-6,0); }
  if (GZ.fl&&pas) { GZ.fl=0; F.flare=false; GZ.h+=F.alt-L; GZ.w=0; h=F.alt; }
  if (GZ.fl) { const v=Math.max(F.v,20), ust=al<pl.esik+20, hh=F.alt-b-(ust?F.gs:pl.el+clamp(F.gs-pl.el,0,6)), fl=Math.max(6,v*.16); let vs=clamp(-v*.0524+(prof-F.alt)*.16,-v*.115,2);
    if (hh<fl) { vs=Math.max(vs,-(.55+hh*.19)+Math.min(0,(pl.r.hB-pl.r.hA)*pl.g/pl.r.len*v||0)); F.flare=true; } F.vs+=(vs-F.vs)*(1-Math.exp(-dt*2.4)); h=F.alt+F.vs*dt; if (!ust) h=Math.max(h,F.gs+b+.4); }
  return {x,y:yy,h,al,w};
}
/* iniş koşusu: istenen hız (m/s). Gerçek uçak pistten çıkarken, yavaşlayınca ya da noktası gelmeyince oyunun otopilotuna geçer */
function gzRule(dt){
  const hd=performance.now()-gzGec(); GZ.t+=dt*1e3*(1+clamp((hd-GZ.t)/1e4,-.12,.12)); const N=GZ.N, s=N[N.length-1], pl=F.plan, y=gzYer(N,GZ.t), z=gzYer(N,GZ.t+500), v=dist(y,z)*2, d=dist(y,F), on=d*Math.cos(wrap(course(F,y)-pl.hdg)), yn=q=>dist(q,pl)*Math.sin(wrap(course(pl,q)-pl.hdg));
  const yas=(GZ.t-s.t)/1e3, hiz=yas>0?s.v-1.5*yas:v, il=yn(gzYer(N,Math.min(GZ.t+1500,Math.max(s.t,GZ.t)))); if (GZ.yb===undefined||hiz>35) GZ.yb=il;   // haritadaki pist eksenine göre kayma; bundan ayrılınca uçak pistten çıkıyordur
  if (!GZ.ck&&hiz>17&&(hiz>35||Math.abs(il-GZ.yb)<9)&&yas<12&&Math.abs(on)<900&&rwAlong()<pl.r.len-F.v*F.v/4-80) return clamp(hiz+(yas>0?0:on*.04),15,F.v+2);
  return gzCik(dt);
}
/* taksiyi izlemeye yetecek sorgu hakkı kalmadı mı */
const gzAz=()=>araVar()?UCK.gk<40||UCK.sk<15:GER.hak!==undefined&&GER.hak<8;
/* koşunun sonu: uçağın durduğu yere en yakın geçtiği andan başlayarak gerçeğin yoluna girilir. Uçak gerçeğinden öndeyse yavaş gidip bekler */
function gzCik(dt){
  const N=GZ.N, s=N[N.length-1], son=Math.min(s.t,GZ.t+2e4); GZ.ck=(GZ.ck||0)+dt; let en=1e9, te=0; for (let t=Math.max(N[0].t,GZ.t-5e4);t<=son;t+=250) { const d=dist(gzYer(N,t),F); if (d<en) { en=d; te=t; } }
  const on=te>son-600; const az=gzAz(); if (s.yer&&!on&&!az) { if (en<55) { gzGir(te); return; } if (F.v>16) return 10; if (gzYetis()) return; }
  if (!az&&(on||!s.yer)&&GZ.ck<60&&rwAlong()<F.plan.r.len-90) return clamp(s.v-1.2*Math.max(0,(performance.now()-s.t)/1e3),4,Math.max(4,Math.min(F.v,rwAlong()<F.plan.r.len-400?25:6)));
  GZ.ac=GZ.in=0; F.tx=taxiIn(F.plan.I,F.plan.r,F.plan.g,rwAlong(),F.v,turnR(F.P)); hudT=0; toast('Canlı iniş tamamlandı. Park yerine otopilot götürüyor',4500);
}
/* canlı taksi: uçak gerçeğinin geçtiği yolda, bilinen son noktayı aşmadan ilerler. Burun, arkadan gelen tekerleğin izinden bulunur */
function gzTaksi(dt){
  const N=GZ.N, s=N[N.length-1], now=performance.now(), hiz=clamp(1+(now-gzGec()-GZ.t)/1e4,.7,1.6)*clamp((s.t-GZ.t)/3e3,0,1), y0=gzYer(N,GZ.t), v=dist(y0,gzYer(N,GZ.t+200))/.2, L=Math.max(3,F.P.len*.3);
  if (v>.5) { F.v+=clamp(v*hiz-F.v,-2.6*dt,1.3*dt); GZ.t=Math.min(s.t,GZ.t+dt*1e3*Math.min(2.5,F.v/v)); } else { F.v+=clamp(v*hiz-F.v,-2.6*dt,1.3*dt); GZ.t=Math.min(s.t,GZ.t+dt*1e3*hiz); } F.v=Math.max(0,F.v);
  const o=Math.exp(-dt*Math.min(F.v,10)/70); GZ.x*=o; GZ.y*=o; const y=gzYer(N,GZ.t), q={lat:y.lat+GZ.y/RE,lon:y.lon+GZ.x/RE/Math.cos(y.lat)}; if (!GZ.B) GZ.B=dest(F,F.hdg+Math.PI,L);
  F.dist+=dist(F,q); F.lat=q.lat; F.lon=q.lon; F.hdg=wrap(F.hdg+clamp(wrap(course(GZ.B,F)-F.hdg),-.45*dt,.45*dt)); GZ.B=dest(F,F.hdg+Math.PI,L); F.left=dist(F,F.to);
  /* park etti mi: kapının yanında 20 sn, haritada kapısı olmayan yerde pistlerden uzakta 75 sn duruyor; ya da dururken sinyali kapandı */
  const e=N[N.length-2], dur=F.v<.4&&s.t-GZ.t<2e4&&(s.v<.6||e&&s.t-e.t>5e3&&dist(s,e)<4), sus=now-s.t>25e3&&s.t-GZ.t<1500&&F.v<.4&&s.v<3; GZ.dr=dur?GZ.dr+dt:0;
  if (GZ.dr>20||sus) { const I=F.plan.I, p=toM(I.a,F), kapi=(I.stands||[]).some(k=>V2.dist(I.G.N[k.n].p,p)<75)||(I.raw||[]).some(r=>r.c==='gate'&&V2.dist(r.p[0],p)<130), pist=I.rws.some(r=>{ const d=V2.sub(p,r.A), a=V2.dot(d,r.u); return a>-300&&a<r.len+300&&Math.abs(V2.cr(r.u,d))<260; }); if (kapi&&!pist||GZ.dr>75&&!pist) { GZ.ac=GZ.in=GZ.yr=0; F.v=0; F.phase='stand'; arrived(); return; } }
  if (GZ.dr>240) gzPark('Gerçek uçak bekliyor. Park yerine otopilot götürüyor'); else if (now-s.t>9e4&&s.t-GZ.t<1500) gzPark('Gerçek uçağın sinyali kesildi. Park yerine otopilot götürüyor'); else if (gzAz()) gzPark('Sorgu hakkı azaldı. Park yerine otopilot götürüyor');
}
/* canlı taksiden oyunun otopilotuna: bulunduğu yerden boş bir park yerine */
function gzPark(yazi){ if (GZ) GZ.ac=GZ.in=GZ.yr=0; F.path=null; hudT=0; if (groundPlan()&&F.path) { F.phase='taksi'; showGuide(); if (yazi) toast(yazi,4500); } else { F.v=0; F.phase='stand'; arrived(); } }
/* haritadaki taksi yollarından A'dan B'ye köşe noktaları (metre) ve boy; yol yoksa null */
function gzYol(A,B,yon,I=F.plan&&F.plan.I){
  if (!I||!I.G) return null; const [a,da]=nearNode(I,A), [b,db]=nearNode(I,B); if (a<0||b<0||a===b||da>120||db>120) return null; const g=n=>n===b; g.max=1; const q=taxiPath(I.G,a,g,yon||null,-9)[0]; if (!q) return null;
  const P=q.path.map(i=>I.G.N[i].p); while (P.length&&V2.dot(V2.sub(P[0],A),V2.sub(P[1]||B,P[0]))<=0) P.shift(); while (P.length&&V2.dot(V2.sub(B,P[P.length-1]),V2.sub(P[P.length-1],P[P.length-2]||A))<=0) P.pop();
  const Q=[A], S=[0]; for (const p of [...P,B]) { const d=V2.dist(p,Q[Q.length-1]); if (d<12&&p!==B) continue; if (p===B&&d<12&&Q.length>1) { Q.pop(); S.pop(); } Q.push(p); S.push(S[S.length-1]+V2.dist(p,Q[Q.length-2])); } return {Q,S,L:S[S.length-1]};
}
/* A ile B arasındaki köşelerden ara noktalar: t0'dan başlayıp T ms sürer */
const gzAraN=(y,t0,T,p,I=F.plan.I)=>y.Q.slice(1,-1).map((q,i)=>{ const c=frM(I.a,q); return {id:p.id,t:t0+T*y.S[i+1]/y.L,lat:c.lat,lon:c.lon,yer:1,h:p.h,v:y.L/T*1e3,y:0,vs:0}; });
/* iki nokta arası uzun sessizlikse aradaki yol haritadan doldurulur; yoksa uçak çimden keserdi */
function gzDoldur(p){
  const e=GZ.N[GZ.N.length-1], m=dist(e,p), T=p.t-e.t; if (!e.yer||T<11e3||m<90) return []; const I=F.plan.I, y=I&&gzYol(toM(I.a,e),toM(I.a,p)); return !y||y.L>m*1.7+60||y.L/(T/1e3)>22?[]:gzAraN(y,e.t,T,p);
}
/* sinyal kesikken gerçeğin çıktığı yer geçildiyse: taksi yollarından gerçeğin son yerine gidip oradan izlemeyi sürdürür */
function gzYetis(){
  const s=GZ.N[GZ.N.length-1], I=F.plan.I; if (!s.yer||!I) return false; const y=gzYol(toM(I.a,F),toM(I.a,s),[Math.sin(F.hdg),Math.cos(F.hdg)]); if (!y||y.L<60||y.L>2200) return false;
  const T=y.L/9*1e3, t0=s.t-T; GZ.N=[{...s,t:t0,lat:F.lat,lon:F.lon,v:9},...gzAraN(y,t0,T,s),s]; gzGir(t0); return true;
}
function gzGir(t){ const y=gzYer(GZ.N,t), k=Math.cos(y.lat); Object.assign(GZ,{yr:1,t,x:wrap(F.lon-y.lon)*RE*k,y:(F.lat-y.lat)*RE,B:null,dr:0}); F.phase='taksi'; F.next='park'; F.path=F.tx=null; hudT=0; mdBosalt(GZ.N); toast('Pistten çıkıyor. Park yerine kadar canlı izliyorsun',4500); }
function gzTick(){
  if (!gzVar()) { if (GZ) GZ=null; return; } if (GZ.kk) { kkTick(); return; } if (F.over||document.hidden||F.paused||!gzAcik()||GZ.at||(GZ.sn=(GZ.sn||0)+1)%12) return;
  const t=performance.now(), s=GZ.N[GZ.N.length-1], u=dist(F,F.to), agl=F.alt-F.gs;
  if (u<15e4&&!GZ.bi&&!s.g) { GZ.bi=1; const me=GZ; fetch(`https://api.open-meteo.com/v1/forecast?latitude=${(F.to.lat*R2D).toFixed(2)}&longitude=${(F.to.lon*R2D).toFixed(2)}&current=pressure_msl`).then(r=>r.json()).then(j=>{ const p=j.current.pressure_msl; if (p>930&&p<1070&&GZ===me&&!me.bas) gzQnh(p); }).catch(()=>{}); }
  if (!F.ground&&u<2e4&&t-(GZ.pt||0)>800) { GZ.pt=t; const e=F.ger.pist, w=gzPist()||(e?null:gzPistKur()), pl=F.plan;
    if (w&&(w.al<9e3||agl<500)&&(!e||e.r!==w.r||e.g!==w.g)) { F.ger.pist=w; setPlan(); F.phase='final'; hudT=0; toast(`Gerçek uçak ${w.al?w.id+' pistine ':''}iniyor, canlı izliyorsun`,5000); }
    else if (e&&!w&&!GZ.fl) { const d=dist(F,pl), k=wrap(course(pl,F)-pl.hdg-Math.PI), al=d*Math.cos(k), cr=Math.abs(d*Math.sin(k)); if (al<5e3&&al>0&&cr>120+al*.02&&cr<700&&Math.abs(wrap(F.hdg-pl.hdg))<.2) { F.ger.pist=null; GZ.w=0; setPlan(); F.phase='nav'; }   // yandaki, haritada olmayan piste iniyor
      else if (cr>400+Math.max(al,0)*.05||al<-pl.len*.6||Math.abs(wrap(F.hdg-pl.hdg))>.6) { F.ger.pist=null; GZ.w=0; F.phase='nav'; setPlan(); hudT=0; toast('Gerçek uçak pas geçti, izlemeyi sürdürüyorsun'); } } }   // pas geçti
  const son=F.ground||F.ger.pist&&F.left<4500&&GZ.w>.5;   // son bir dakika: nokta gelmese de iniş aynı hızla tamamlanır
  if (agl<450&&u>3e4&&(F.vs<-1||dist(F,F.from)>2.5e4)) { gzBirak('Gerçek uçak başka bir yere iniyor. Otopilot varışa sürdürüyor'); return; }
  const ara=gzAra(); if (!son&&(ara>240||uckDur())) { gzBirak('Bugünkü sorgu hakkı bitti. Buradan sonrası otopilotta'); return; }
  if (!son&&(GZ.yok>2&&t-s.t>6e4||t-s.t>Math.max(17e4,ara*2.2e3))) { gzBirak('Gerçek uçağın sinyali kayboldu. Buradan sonrası otopilotta'); return; }
  if (GZ.yuk||t<Math.max(GER.son,RDR.tt)+uckAra()||t-GZ.son<(GZ.don||GZ.yok&&!araVar()?0:ara*1e3-200)) return; GZ.don=0;
  gzSor().then(q=>{ if (!q||!GZ.ac) return; if (q.s&&GZ.in) q.s.yer=true; if (q.s&&q.s.hy&&!q.s.yer) { const e=GZ.N[GZ.N.length-1]; q.s.h=e.h+e.vs*(q.s.t-e.t)/1e3; q.s.vs=e.vs; q.s.g=e.g; } if (!q.s) { GZ.yok++; return; } GZ.yok=0; if (q.s.yer&&F.ger.pist&&F.plan&&u<9e3) { const y=q.s, e=GZ.N[GZ.N.length-1]; y.h=F.plan.el; y.vs=0; if (y.yy) y.y=dist(e,y)>25?course(e,y):e.y; if (y.vy) y.v=dist(e,y)/Math.max(.5,(y.t-e.t)/1e3); } else if (q.s.yer) { gzBirak(u<3e4?'Gerçek uçak indi. Buradan sonrası otopilotta':'Gerçek uçak başka bir yere indi. Otopilot varışa sürdürüyor'); return; } gzEkle(q.s,GZ.in?gzDoldur(q.s):[]); if (GZ.in) mdBosalt(GZ.N); if (Math.hypot(GZ.x,GZ.y)>12e3) gzAtla(); });
}
/* ---------- kapıdan canlı kalkış: yerdeki gerçek uçağın taksisi, kalkış koşusu ve ilk tırmanışı ----------
   Uçak 16 saniye geriden, gerçeğinin geçtiği yoldadır; 130 m'ye çıkınca gzStep sürdürür. Çevresi (8 deniz mili) birlikte sorulur, öbür gerçek uçaklar da görünür (kule.js). */
function kkBasla(q){
  const {a,A,B,P,o}=q; closeSheets(); if (F&&F.kule) kulBitir(); sel.from=A; sel.to=B; sel.plane=P; paintHome(); SES.n1=0; sesAc(); if (opt.ctl==='egim'&&!YLC.bek) egimIste(); RDR.trf=o?o.T.filter(x=>x.id!==a.id):null; RDR.tl=o?o.t:0; RDR.thata=0;
  return startFlight(A,B,P,'pist',{yer:{lat:q.lat,lon:q.lon,hdg:q.hdg},total:q.D,ger:{id:a.id,ad:a.ad,h:0}}).then(()=>{ if (!F||!F.ger||F.ger.id!==a.id) return; const I=info(A); RDR.f=F; if (o) RDR.tt=o.t; gzBaslat(null); GZ.kk=1; Object.assign(GZ,{N:q.N,t:performance.now()-gzGec(),I,b0:performance.now(),bek:0}); if (I) { kulAc(I); if (q.by) F.hdg=GZ.N[0].y=kulKapi(GZ.N[0]); } mdBosalt(GZ.N); hudT=0; }); }
const kkYerde=()=>GZ.N[GZ.N.length-1].yer;
function kkAra(){ const s=GZ.N[GZ.N.length-1], az=araVar()?UCK.gk<200||UCK.sk<70?1.8:1:2; return (!s.yer?5:s.v>18||rwAt(s,60)?5:GZ.bek>60?28:9)*az; }
/* yeni nokta: yerde yön bildirilmeyebilir, titreme temizlenir, dönüş haritadan doldurulur */
function kkEkle(a,p){
  const N=GZ.N, e=N[N.length-1], T=(p.t-e.t)/1e3; if (T<2) return; const m=dist(e,p), th=p.yer&&a.true_heading?a.true_heading*D2R:null, I=GZ.I; if (p.hy&&!p.yer) { p.yer=e.yer; if (!p.yer) { p.h=e.h+e.vs*T; p.vs=e.vs; p.g=e.g; } }
  if (e.yer&&!p.yer&&kulKosu(p,p.h+gzBasinc(p.h)-F.gs)) p.yer=true;
  if (p.yer) { if (m>T*95+120) return; if (m<7&&(p.vy||p.v<1.5)) { p.lat=e.lat; p.lon=e.lon; p.v=0; } if (p.vy) p.v=Math.min(m/T,80); p.y=th!==null?kulGeri(th,e,p,m):m>20?course(e,p):e.y; p.th=th; p.vs=0; p.h=F.gs; } else if (p.yy) p.y=e.y;
  const b=kkYer(GZ.t); let ek=[]; if (e.yer&&p.yer&&m>60&&(T>11||Math.abs(wrap(p.y-e.y))>.35)&&I) { const y=gzYol(toM(I.a,e),toM(I.a,p),e.v>1?[Math.sin(e.y),Math.cos(e.y)]:null,I); if (y&&y.L<m*1.6+50&&y.L/T<25&&e.t>=GZ.t-500) ek=gzAraN(y,e.t,p.t-e.t,p,I); }
  N.push(...ek,p); while (N.length>3&&N[1].t<GZ.t-3e4) N.shift(); const c=kkYer(GZ.t), k=Math.cos(c.lat); GZ.x+=wrap(b.lon-c.lon)*RE*k; GZ.y+=(b.lat-c.lat)*RE; mdBosalt(N);
}
const kkYer=t=>kulYer(GZ,t);
/* t anında tekerlerin yerden yüksekliği (m): havadaki ilk noktadan geriye doğru tırmanma hızıyla */
function kkYuk(t){ const N=GZ.N; let i=N.length-1; while (i>0&&N[i].t>t) i--; const a=N[i], b=N[i+1]; if (a.yer&&(!b||b.yer)) return 0; if (a.yer) { const T=(b.t-a.t)/1e3, H=Math.max(5,b.h+gzBasinc(b.h)-F.gs), vs=Math.max(b.vs,4,H/Math.max(1,T)); return Math.max(0,H-vs*(b.t-t)/1e3); } const y=kkYer(t); return Math.max(3,y.h+gzBasinc(y.h)-F.gs); }
function gzKalkis(dt){
  const P=F.P, N=GZ.N, s=N[N.length-1], b=F.b.ground, now=performance.now(), k=now-gzGec()-GZ.t; if (k>2e4) { GZ.t+=k; GZ.x=GZ.y=0; GZ.B=null; } else GZ.t+=dt*1e3*(1+clamp(k/1e4,-.3,.5)); if (s.yer&&s.v<20) GZ.t=Math.min(GZ.t,Math.max(s.t,now-gzGec())); const g=F.gNow; if (g!==undefined) F.gs+=(g-F.gs)*(1-Math.exp(-dt*2.5));
  const o=Math.exp(-dt*(F.v>25?.35:Math.min(F.v,10)/40)); GZ.x*=o; GZ.y*=o; const y=kkYer(GZ.t), z=kkYer(GZ.t+400), v=dist(y,z)/.4, q={lat:y.lat+GZ.y/RE,lon:y.lon+GZ.x/RE/Math.cos(y.lat)}, tg=v>2?course(y,z):F.hdg, L=Math.max(3,P.len*.3); F.v+=clamp(v-F.v,-4*dt,Math.max(3.2,P.acc)*dt); if (v>8&&F.v<v*.7) F.v=v*.7;
  F.dist+=dist(F,q); F.lat=q.lat; F.lon=q.lon; F.left=dist(F,F.to); const h=kkYuk(GZ.t), h2=kkYuk(GZ.t+500), h0=F.hdg;
  if (F.ground) {
    const th=kulYon(N,GZ.t); let y1=null; if (v>.4) { if (!GZ.B) GZ.B=dest(F,F.hdg+Math.PI,L); y1=v>25?tg:course(GZ.B,F); if (th!=null&&Math.abs(wrap(y1-th))>.5) { y1=th; GZ.B=null; } } else if (th!=null) y1=th;
    if (y1!==null) F.hdg=wrap(F.hdg+clamp(wrap(y1-F.hdg),-dt*(.1+Math.min(v,8)*.05),dt*(.1+Math.min(v,8)*.05))); if (GZ.B) GZ.B=dest(F,F.hdg+Math.PI,L); GZ.bek=v<.5?GZ.bek+dt:0; const kos=v>20; if (kos&&F.phase!=='roll') { F.phase='roll'; const w=rwAt(F,60); if (w) { const u=Math.cos(F.hdg-w.r.hdg)>0?1:-1; F.rwy={r:w.r,I:w.I,g:u,id:w.r.id[u>0?0:1]||'',hdg:u>0?w.r.hdg:wrap(w.r.hdg+Math.PI)}; } hudT=0; } else if (!kos&&v<12) F.phase='taksi';
    F.alt=F.gs+b; F.vs=0; F.roll=0; const kal=kkYuk(GZ.t+2200)>0; F.pit+=((kal?.12:0)-F.pit)*(1-Math.exp(-dt*(kal?1.1:4))); F.thrShow=kos?1:v>.5?.2:.08;
    if (h>.3) { F.ground=false; F.phase='climb'; F.rot=0; F.vs=1; GZ.kk=2; GZ.B=null; hudT=0; if (guide) guide.removeAll(); toast(`${F.ger.ad} havalandı, canlı izliyorsun`,4500); }
  } else {
    F.hdg=wrap(F.hdg+wrap(tg-F.hdg)*(1-Math.exp(-dt*2))); const w=wrap(F.hdg-h0)/dt; GZ.dn=(GZ.dn||0)+(w-(GZ.dn||0))*(1-Math.exp(-dt*1.1)); F.roll+=(clamp(Math.atan(GZ.dn*F.v/G),-.5,.5)-F.roll)*(1-Math.exp(-dt*1.6));
    const agl=F.alt-F.gs-b, vs=clamp((h2-h)*2+(h-agl)*.6,-2,25); F.vs+=(vs-F.vs)*(1-Math.exp(-dt*1.6)); F.alt=Math.max(F.gs+b+.05,F.alt+F.vs*dt); F.maxAlt=Math.max(F.maxAlt,F.alt); F.gam=Math.asin(clamp(F.vs/Math.max(F.v,30),-.3,.3)); F.pit+=(F.gam+.07-F.pit)*(1-Math.exp(-dt*1.6)); F.thrShow=1;
    if (agl>130) { GZ.kk=0; F.phase='nav'; setPlan(); gzOtur(); GZ.wx=GZ.wy=0; hudT=0; }
  }
}
/* izleme bitti: yerdeyse otopilot kendi piste gider ya da koşuyu tamamlar */
function kkBirak(yazi){ if (!GZ||!GZ.kk) return; const h=!F.ground; GZ.ac=GZ.kk=0; F.path=null; F.warp=1; if (h) { F.phase='climb'; setPlan(); } else { F.auto=false; setAuto(true); } hudT=0; if (yazi) toast(yazi,5500); }
function kkTick(){
  if (F.over||document.hidden||F.paused||!gzAcik()||(GZ.sn=(GZ.sn||0)+1)%12) return; const t=performance.now(), s=GZ.N[GZ.N.length-1], sus=(t-s.t)/1e3; if (!GZ.I&&(GZ.I=info(F.from))) kulAc(GZ.I);   // harita geç indiyse
  if (gzAz()||uckDur()) { kkBirak('Sorgu hakkı azaldı. Kalkışı otopilot yapıyor'); return; } if (sus>(s.v>18||!s.yer?35:s.v>2?75:240)) { kkBirak('Gerçek uçağın sinyali kesildi. Buradan sonrası otopilotta'); return; } if (GZ.bek>1500) { kkBirak('Gerçek uçak hâlâ bekliyor. Otopilot yola çıkıyor'); return; }
  if (GZ.yuk||t<Math.max(GER.son,RDR.tt)+uckAra()||t-GZ.son<kkAra()*1e3-200) return; const me=GZ, m=F.from; GZ.yuk=1; GZ.son=GER.son=t;
  uckIste(`point/${(m.lat*R2D).toFixed(2)}/${(m.lon*R2D).toFixed(2)}/8`).then(({j,t})=>{ if (GZ!==me||!me.kk) return; const L=(j.ac||[]).filter(a=>a.nav_qnh&&a.alt_baro<1e4).map(a=>a.nav_qnh).sort((a,b)=>a-b); if (L.length) { const p=L[L.length>>1]; if (p>930&&p<1070) me.bas=(p-1013.25)*8.3; } kulVeri(j,t); const a=(j.ac||[]).find(a=>a.hex===F.ger.id&&a.lat!==undefined); if (a) kkEkle(a,gzNokta(a,t)); }).catch(()=>{}).finally(()=>{ me.yuk=0; });
}
