/* ---------- kule: seçilen havaalanında o an gerçekten inen, kalkan ve taksi yapan uçakları izleme ----------
   Havaalanının çevresi (10 deniz mili) 15 saniyede bir sorulur; uçaklar bildirdikleri noktalardan geçen eğride 26 saniye geriden yürür (KUL.t), böylece iki nokta arası hep bilinir, taksi dönüşleri haritadaki yoldan doldurulur.
   F.uzay ve F.kule birlikte doludur: uçuş yoktur, uçuşa ait hiçbir şey çalışmaz; tick() yalnız kulTick'i çağırır. F'nin yeri kameranın yeridir.
   Aynı motor kapıdan canlı kalkışta (izle.js, GZ.kk) çevredeki öbür gerçek uçakları da gösterir (kulUcus).
   Uçaklar CinAir'in modelleridir, kuyruk renkleri rastgeledir. Adı yazmayan park etmiş uçaklar oyunun süsüdür (meydan.js); gerçek uçağın geldiği yerden kaldırılır. */
const KUL={I:null,U:new Map(),t:0,son:-1e9,yuk:0,is:[],sec:null,lab:null,nok:null,yer:'AMS',onb:new Map(),mod:'hava',no:0,L:[]}, KUL_GEC=26e3, KUL_SURE=20*60e3;
const KUL_YER=[['AMS','Amsterdam'],['LHR','Londra'],['ZRH','Zürih'],['MUC','Münih'],['MAD','Madrid'],['JFK','New York'],['EWR','Newark'],['ATL','Atlanta'],['SFO','San Francisco'],['HND','Tokyo'],['IST','İstanbul']];   // yerdeki uçakları alıcıların iyi gördüğü yerler (27 Aralık 2026 ölçümü); İstanbul'da çoğunlukla yalnız havadakiler
const KUL_GT={kargo:'genisgovde',helikopter:'egitim',deniz:'turboprop',savas:'isjeti',akrobasi:'egitim',planor:'egitim',supersonik:'dargovde'}, KUL_G=[9,10,11];
const KUL_TIP={L:1,M:1,S:1}, kulKod=a=>byCode.get(a.code)===a?a.code:a.icao;
const kulYolu=a=>`point/${(a.lat*R2D).toFixed(2)}/${(a.lon*R2D).toFixed(2)}/10`;
/* ---- veri ---- */
function kulAc(I){ kulSil(); KUL.I=I; KUL.t=performance.now()-9e3; }   // yakından başlar, saat yavaş yürüyerek KUL_GEC geriye çekilir: açılışta uçaklar durup beklemez
function kulSil(){ for (const q of KUL.U.values()) { q.bitti=1; mdKaldir(q); } for (const c of [KUL.lab,KUL.nok]) if (c) for (let i=0;i<c.length;i++) c.get(i).show=false; Object.assign(KUL,{I:null,U:new Map(),is:[],sec:null,bas:0,kirli:0,gor:[],myuk:0,akt:null}); KUL.no++; }
function kulVeri(j,t){
  const I=KUL.I; if (!I) return; const Q=(j.ac||[]).filter(a=>a.nav_qnh>930&&a.nav_qnh<1070&&a.alt_baro<1e4).map(a=>a.nav_qnh); if (Q.length) KUL.bas=(Q.sort((a,b)=>a-b)[Q.length>>1]-1013.25)*8.3; for (const a of j.ac||[]) {
    const ad=/^[A-Z0-9]+$/.test((a.flight||'').trim())?a.flight.trim():'', yer=a.alt_baro==='ground'; if (a.lat===undefined||!a.hex||/^(GND|TWR|SERV)/.test(a.t||'')||yer&&!a.t&&!/^[A-Z]{3}\d/.test(ad)||F&&F.ger&&F.ger.id===a.hex) continue;
    let q=KUL.U.get(a.hex); if (!q) { const T=a.t?trTip({tip:a.t,v:200,h:9e3}):'dargovde', tip=GER_KARGO.test(ad)&&T!=='turboprop'?'kargo':T; q={id:a.hex,tip,gt:KUL_GT[tip],renk:mdRenk(trRenk(ad||a.r)),N:[],x:0,y:0,agl:0,v:0,hdg:0,pit:0,rol:0,zt:0,m:null,g:null,ilk:1}; KUL.U.set(a.hex,q); } if (ad||!q.ad) q.ad=ad; q.r=a.r||q.r||''; q.kod=a.t||q.kod||''; kulNokta(q,a,t); }
  KUL.kirli=1; for (const [k,q] of KUL.U) if (!q.N.length) KUL.U.delete(k);
}
function kulNokta(q,a,t){
  const p=gzNokta(a,t), N=q.N, e=N[N.length-1], th=a.true_heading===undefined||p.yer&&a.true_heading===0?null:a.true_heading*D2R; if (p.hy&&!p.yer) { if (!e) return; p.yer=e.yer; p.h=e.h; p.g=e.g; } if (e&&p.t<e.t+1500) return; if (!p.yer&&kulKosu(p,p.h+kulBas(p,p.h)-(q.zem??F.gs))&&(!e||e.yer||p.vs>-2&&kulInmis(p))) p.yer=true;
  const T=e?(p.t-e.t)/1e3:1, m=e?dist(e,p):0; p.th=th; if (p.yer) { if (e&&e.yer) { if (m>T*95+120) return; if (m<7&&(p.vy||p.v<1.5)) { p.lat=e.lat; p.lon=e.lon; p.v=0; } } if (p.vy) p.v=Math.min(m/T,80); p.y=th!==null&&e?kulGeri(th,e,p,m):th??(e&&m>20?course(e,p):e?e.y:p.yy?null:p.y); if (p.y===null) p.y=kulKapi(p); p.vs=0; } else if (p.yy) p.y=th??(e?e.y:0);
  if (!e) { N.push(p); q.hdg=p.y; return; } kulKay(q,()=>{ N.push(p); while (N.length>3&&N[1].t<KUL.t-2e4) N.shift(); }); if (e.yer!==p.yer) { q.indi=!!p.yer; q.kalkti=!p.yer; }
  if (e.yer&&p.yer&&m>60&&(T>18||Math.abs(wrap(p.y-e.y))>.35)) KUL.is.push([q,e,p]);
}
/* koşuda hızlanan uçak daha pistteyken "havada" bildirir: yüksekliği yer düzeyindeyse yerdedir */
const kulInmis=p=>{ const w=kulPist(toM(KUL.I.a,p),p.y); return !!w&&w.al<100&&w.cr<w.r.w/2+15; };   // inen uçak da koşuda bir süre "havada" der
const kulKosu=(p,h)=>h<14&&p.vs<2&&p.v<85;
/* nokta eklenince uçak yerinden oynamaz, fark yavaşça kapanır */
function kulKay(q,is){ const b=kulYer(q,KUL.t); is(); const c=kulYer(q,KUL.t); q.x+=wrap(b.lon-c.lon)*RE*Math.cos(c.lat); q.y+=(b.lat-c.lat)*RE; }
function kulKapa(q,dt,v){ const d=Math.hypot(q.x,q.y); if (!d) return; const n=Math.max(0,1-Math.min(d*dt/2.5,(1.2+v*.35)*dt)/d); q.x*=n; q.y*=n; }
/* geri itilirken yol burnun tersinedir */
const kulGeri=(th,e,p,m)=>m>5&&Math.abs(wrap(course(e,p)-th))>1.9?wrap(th+Math.PI):th;
/* t anında bildirilen burun yönü: iki bildirimin arası */
function kulYon(N,t){ let a=null,b=null; for (const p of N) if (p.yer&&p.th!=null) { if (p.t<=t) a=p; else { b=p; break; } } if (a&&b) return wrap(a.th+wrap(b.th-a.th)*(t-a.t)/(b.t-a.t)); a=a||b; return a&&Math.abs(t-a.t)<2e4?a.th:null; }
/* yönünü bildirmeyen park etmiş uçak: park yerine giren yolun yönü */
function kulKapi(p){ const I=KUL.I, G=I.G, c=toM(I.a,p); let en=70,y=0; if (G) for (const s of I.stands) { const n=G.N[s.n], d=V2.dist(n.p,c); if (d<en&&n.e.length) { en=d; const u=V2.sub(n.p,G.N[G.E[n.e[0]].b].p); y=Math.atan2(u[0],u[1]); } } return y; }
/* iki nokta arasındaki dönüşü haritadaki taksi yolundan doldurur (karede en çok bir tane) */
function kulDoldur(){ const w=KUL.is.shift(); if (!w) return; const [q,e,p]=w, i=q.N.indexOf(p); if (i<1||q.N[i-1]!==e||e.t<KUL.t) return; const I=KUL.I, m=dist(e,p), T=p.t-e.t, y=gzYol(toM(I.a,e),toM(I.a,p),e.v>1?[Math.sin(e.y),Math.cos(e.y)]:null,I); if (y&&y.L<m*1.6+50&&y.L/(T/1e3)<25) kulKay(q,()=>q.N.splice(i,0,...gzAraN(y,e.t,T,p,I))); }
function kulYer(q,t){
  const N=q.N, s=N[N.length-1], a=N[0]; if (t>=s.t) { if (!s.yer) return gzYer([s],Math.min(t,s.t+45e3)); const u=(t-s.t)/1e3, d=s.v>25?s.v*Math.min(6,u):s.v>.5?s.v*4*(1-Math.exp(-u/4)):0; return d?{...dest(s,s.y,d),h:0}:{lat:s.lat,lon:s.lon,h:0}; } if (t<=a.t&&a.yer) return a.v>15?{...dest(a,a.y,a.v*(t-a.t)/1e3),h:0}:{lat:a.lat,lon:a.lon,h:0}; return gzYer(N,t);
}
/* uçağın önündeki ya da üstündeki pist: al teker koyma noktasına kalan yol, cr eksenden sapma */
function kulPist(p,y,uz=13e3,I=KUL.I){ let en=null; for (const r of I.rws) for (const g of [1,-1]) { const h=g>0?r.hdg:wrap(r.hdg+Math.PI); if (Math.abs(wrap(y-h))>.25) continue; const u=[r.u[0]*g,r.u[1]*g], d=V2.sub(p,g>0?r.A:r.B), b=V2.dot(d,u), cr=Math.abs(V2.cr(u,d)); if (b>r.len+200||b<-uz||cr>130+Math.max(0,-b)*.035) continue; if (!en||cr<en.cr) en={r,g,h,u,cr,al:Math.min(400,r.len*.16)-b,b}; } return en; }
const kulBas=(p,h)=>p.g?0:(KUL.bas||0)*(1-smooth(3500,6000,h));
/* bir uçağın bu karedeki yeri, yüksekliği ve duruşu */
function kulYurut(q,dt){
  const I=KUL.I, N=q.N, t=KUL.t; let i=N.length-1; while (i>0&&N[i].t>t) i--; const a=N[i], b=N[i+1]; kulKapa(q,dt,q.v); const y=kulYer(q,t), z=kulYer(q,t+400), k=Math.cos(y.lat), v=dist(y,z)/.4; q.lat=y.lat+q.y/RE; q.lon=y.lon+q.x/RE/k; q.v+=(v-q.v)*(q.ilk?1:1-Math.exp(-dt*3)); q.p=toM(I.a,q); const tg=v>2?course(y,z):q.hdg;
  if ((q.zt-=dt)<0) { q.zt=.3+Math.random()*.2; q.zh=mdH(I,q.p); q.eh=mdEg(I,q.p,q.hdg||0,UCAK[q.tip].len,UCAK[q.tip].span); } q.zem=q.zem===undefined?q.zh:q.zem+(q.zh-q.zem)*(1-Math.exp(-dt*4));
  let h=0, kal=0; if (!a.yer||b&&!b.yer) { if (a.yer) { const T=(b.t-a.t)/1e3, H=Math.max(5,b.h+kulBas(b,b.h)-q.zem), vs=Math.max(b.vs,4,H/Math.max(1,T)), f=s=>H-vs*s, s=(b.t-t)/1e3; h=Math.max(0,f(s)); kal=f(s-2.2)>0; }
    else { h=y.h+kulBas(a,y.h)-q.zem; const in_=b&&b.yer, w=(in_||a.vs<1)&&kulPist(q.p,tg); if (w&&w.al<7e3) { const el=q.we===w.r?q.el:(q.we=w.r,q.el=mdH(I,V2.add(w.g>0?w.r.A:w.r.B,w.u,w.al+w.b))), pr=el+Math.max(w.al,0)*.0524-q.zem; if (in_||Math.abs(h-pr)<220) h=lerp(h,pr,in_?1:smooth(7e3,3e3,w.al)); } else if (in_) h*=1-(t-a.t)/(b.t-a.t); h=Math.max(h,in_?0:4); if (in_&&h<.6) h=0; } }
  const g0=q.ilk?h:q.agl; if (q.ilk) q.vs=a.yer?0:a.vs; q.agl=q.ilk?h:q.agl+(h-q.agl)*(1-Math.exp(-dt*(h<30?4:1.6))); if (h===0&&q.agl<.15) q.agl=0; const yer=q.yer=q.agl<.15, vs=dt>0?(q.agl-g0)/dt:0; q.vs=(q.vs||0)+(clamp(vs,-30,30)-(q.vs||0))*(1-Math.exp(-dt*2));
  const h0=q.hdg, L=Math.max(3,UCAK[q.tip].len*.3); if (yer) { const th=kulYon(N,t); let s=null; if (q.v>.4) { if (!q.B) q.B=dest(q,q.hdg+Math.PI,L); s=q.v>25?tg:course(q.B,q); if (th!==null&&Math.abs(wrap(s-th))>.5) { s=th; q.B=null; } } else if (th!==null) s=th; if (s!==null) q.hdg=wrap(q.hdg+(q.ilk?wrap(s-q.hdg):clamp(wrap(s-q.hdg),-dt*(.1+Math.min(q.v,8)*.05),dt*(.1+Math.min(q.v,8)*.05)))); if (q.B) q.B=dest(q,q.hdg+Math.PI,L); }   // geri itilirken burun ters yöndedir
  else { q.B=null; q.hdg=wrap(q.hdg+wrap(tg-q.hdg)*(q.ilk?1:1-Math.exp(-dt*2))); } const dn=dt>0&&!yer?wrap(q.hdg-h0)/dt:0; q.dn=(q.dn||0)+(dn-(q.dn||0))*(1-Math.exp(-dt)); q.rol+=((yer||q.ilk?0:clamp(Math.atan(q.dn*q.v/9.81),-.5,.5))-q.rol)*(1-Math.exp(-dt*1.6));
  const pt=yer?kal?.11:0:clamp(Math.atan2(q.vs,Math.max(30,q.v)),-.12,.2)+(q.agl<12&&q.vs<0?.09:.05); q.pit+=(pt-q.pit)*(q.ilk?1:1-Math.exp(-dt*(yer?2:1.2))); q.ilk=0;
}
/* ---- çizim ---- */
function kulKur(){ if (KUL.lab) return; KUL.lab=scene.primitives.add(new C.LabelCollection()); KUL.nok=scene.primitives.add(new C.PointPrimitiveCollection()); }
function kulYukle(q){ KUL.myuk=1; const no=KUL.no; (KUL.ucak||(KUL.ucak=Promise.all(MD_GT.slice(0,6).map(mdUcak)).catch(e=>{ KUL.ucak=null; throw e; }))).then(()=>mdTekYap(q)).catch(e=>console.warn('kule',e.message)).finally(()=>{ setTimeout(()=>{ if (KUL.no===no) KUL.myuk=0; },q.m?60:3e3); }); }   // gölge atlası bütün tipleri ister
/* uçuşta yalnız yerdekiler ve yere yakınlar: yukarıdakileri trafik.js çizer */
function kulCiz(dt){
  kulKur(); const kule=!!F.kule, t=performance.now(), cam=scene.camera, cp=cam.positionWC, H=scene.canvas.clientHeight||400, pk=2*Math.tan(cam.frustum.fovy/2)/H, ge=NIGHT.d, zam=t-(KUL.is_||0)>1000, S=[]; if (zam) KUL.is_=t;
  for (const q of KUL.U.values()) { if (q.p===undefined) continue; q.o=v3(q,visAlt(q.zem+q.agl+UCAK[q.tip].ground)+hOff(q)); q.d=C.Cartesian3.distance(cp,q.o); q.on=q.id===KUL.sec?-1:q.d*(q.v>1||!q.yer?.35:1); S.push(q); }
  S.sort((a,b)=>a.on-b.on); const en=opt.q==='1'?14:DOKUNMA?24:40; let yap=null; S.forEach((q,i)=>{
    const M=UCAK[q.tip], uz=kule?26e3:4e3, g=i<en&&q.d<uz; if (g&&!q.m&&!q.yuk&&!yap&&q.d<Math.min(uz,14e3)) yap=q; if (i>=en+6&&q.m) mdKaldir(q); if (!q.m||!q.m.m) return; const m=q.m.m, s=lerp(1,clamp(13*pk*q.d/Math.max(M.len,M.span),1,4),smooth(80,300,q.agl)); m.show=g; q.g.m.show=g&&q.agl<70&&ge<.85&&q.d<4500; if (!g) return;
    const e=mdEgY(q,q.agl,dt), x=axes(q.lat,q.lon,q.hdg,q.pit+e[0]*e.w,q.rol+e[1]*e.w), o=v3(q,visAlt(q.zem+q.agl)+hOff(q)); m.modelMatrix=new C.Matrix4(x.f[0]*s,-x.r[0]*s,x.u[0]*s,o.x, x.f[1]*s,-x.r[1]*s,x.u[1]*s,o.y, x.f[2]*s,-x.r[2]*s,x.u[2]*s,o.z, 0,0,0,1);
    const tk=q.agl<500&&!(q.kalkti&&q.agl>60)?1:0; if (q.tk!==tk) q.m.sh.setUniform('u_tk',q.tk=tk); if (zam||q.m.i===undefined) { q.m.i=1; q.m.sh.setUniform('u_g',ge); ambient(m); } if (q.g.m.show) { q.g.m.modelMatrix=mdMat(KUL.I,q.p,q.zem,q.hdg,e[0],e[1]); q.g.sh.setUniform('u_a',.5*(1-ge)*(1-q.agl/70)); } });
  if (yap&&!KUL.myuk) kulYukle(yap);
  /* ışıklar: hareket edende kırmızı çakar, inen ve kalkanda beyaz far */
  while (KUL.nok.length<S.length*2) KUL.nok.add({show:false,pixelSize:4}); S.forEach((q,i)=>{ const a=KUL.nok.get(i*2), b=KUL.nok.get(i*2+1), M=UCAK[q.tip], ha=q.v>1||!q.yer; a.show=ha&&(kule||q.agl<60)&&(t/1000+i*.31)%1.1<.12||kule&&q.d>9e3&&!q.m; if (a.show) { a.position=v3(q,visAlt(q.zem+q.agl+M.ground+(M.top_?M.top_[1]:1)+1.2)+hOff(q)); a.color=lc('kirmizi'); a.pixelSize=q.d<1500?6:4; }
    b.show=(!q.yer&&q.agl<1800||q.v>16)&&(kule||q.agl<60); if (b.show) { const n=dest(q,q.hdg,M.len*.4), u=axes(q.lat,q.lon,q.hdg,0,0).f, on=(u[0]*(cp.x-q.o.x)+u[1]*(cp.y-q.o.y)+u[2]*(cp.z-q.o.z))/q.d; b.show=on>.2; b.position=v3(n,visAlt(q.zem+q.agl+M.ground*.7)+hOff(q)); b.color=C.Color.WHITE; b.pixelSize=clamp(3+on*(ge>.3?9:5),3,12); } });
  for (let i=S.length*2;i<KUL.nok.length;i++) KUL.nok.get(i).show=false;
  /* adlar: üst üste binmesin diye önemliden başlayarak yerleştirilir */
  const L=KUL.lab, ek=t-(KUL.lt||0)>250; while (L.length<S.length) L.add({show:false,text:'',font:'600 14px Barlow, Arial, sans-serif',fillColor:C.Color.fromCssColorString('#ffe9a8'),outlineColor:C.Color.fromCssColorString('#04121e'),outlineWidth:4,style:C.LabelStyle.FILL_AND_OUTLINE,pixelOffset:new C.Cartesian2(0,-15),horizontalOrigin:C.HorizontalOrigin.CENTER,verticalOrigin:C.VerticalOrigin.BOTTOM,disableDepthTestDistance:Infinity});
  if (ek) { KUL.lt=t; const D=[], W2=scene.canvas.clientWidth, kb=gEl.getBoundingClientRect(), mb=$('miniBox').getBoundingClientRect(), mx=mb.left-kb.left-30, my=mb.bottom-kb.top+16, y0=kule&&!$('kulK').hidden&&KUL.kk||H; for (const q of S) { q.l=0; const ad=q.ad||q.r; if (!ad||!kule&&(q.agl>60||opt.trf==='1')||q.d>(kule?3e4:4e3)||view.mode===11&&q.id===KUL.sec) continue; const w=C.SceneTransforms.worldToWindowCoordinates(scene,q.o); if (!w||w.x<10||w.x>W2-10||w.y<60||w.y>y0||kule&&w.x>mx&&w.x<mx+mb.width+60&&w.y<my) continue; q.ek=[w.x,w.y]; const g=ad.length*4.6+6; if (q.id!==KUL.sec&&D.some(e=>Math.abs(e[0]-w.x)<e[2]+g&&Math.abs(e[1]-w.y)<19)) continue; D.push([w.x,w.y,g]); q.l=1; } }
  S.forEach((q,i)=>{ const l=L.get(i); l.show=!!q.l; if (!q.l) return; l.position=v3(q,visAlt(q.zem+q.agl+(UCAK[q.tip].ground+3))+hOff(q)); const T=(q.ad||q.r)+(q.ist?' ●':''), c=q.id===KUL.sec; if (l.text!==T) l.text=T; if (l._c!==c) { l._c=c; l.fillColor=c?C.Color.WHITE:C.Color.fromCssColorString('#ffe9a8'); } }); for (let i=S.length;i<L.length;i++) L.get(i).show=false;
}
/* saat, yerler, sinyali kesilenler; oyunun süs uçakları gerçeklerin yerinden çekilir */
function kulIlerle(dt){
  const n=performance.now()-KUL_GEC, k=n-KUL.t; KUL.t=Math.abs(k)>25e3?n:KUL.t+dt*1e3*(1+clamp(k/8e3,-.3,.3)); for (const [id,q] of KUL.U) { const s=q.N[q.N.length-1]; if (KUL.t-s.t>(s.yer?q.v<1?6e5:4e4:4e4)) { q.bitti=1; mdKaldir(q); KUL.U.delete(id); if (KUL.sec===id) { kulSec(null); toast('Uçağın sinyali kesildi'); } continue; } kulYurut(q,dt); } kulDoldur();
  if (KUL.kirli&&MD.I===KUL.I&&!MD.kum.some(q=>q.yuk)) { KUL.kirli=0; mdBosalt([...KUL.U.values()].filter(q=>q.N.some(p=>p.yer)).map(q=>[q.N.filter(p=>p.yer),UCAK[q.tip].span])); }
}
/* meydan.js: süs uçağı gerçek uçağın üstüne konmasın */
const kulDolu=p=>{ if (F.kg) return KG.ayr.some(a=>V2.dist(a,p)<62); for (const q of KUL.U.values()) for (const s of q.N) if (s.yer&&V2.dist(toM(KUL.I.a,s),p)<UCAK[q.tip].span*.6+6) return true; return false; };
/* ---- kule sahnesi ---- */
const KUL_P={id:'kule',name:'Kule',len:10,span:10,vr:70,cruise:200,max:250,ceil:12000,climb:10};
async function kulBasla(a,kg){
  if (busy) return; busy=true; const w=KUL.onb.get(kulKod(a)), no=GER.no; $('gercekL').innerHTML='<p class="gb">Kuleye çıkılıyor…</p>'; try { if (info(a)&&info(a).eksik) await wait(apYenile(a),12000); await Promise.all([wait(apInfo(a),12000),wait(KUL.ucak||(KUL.ucak=Promise.all(MD_GT.slice(0,6).map(mdUcak)).catch(e=>{ KUL.ucak=null; throw e; })),9000).catch(()=>{})]); } catch {} busy=false;
  const I=info(a); if ($('gercekS').hidden||GER.no!==no) return; if (I&&!I.eksik&&!I.rws.length) { $('gercekL').innerHTML='<p class="gb">Bu havaalanının pisti haritada yok, kulesi açılamıyor. Başka bir havaalanı dene.</p>'; return; } if (!I||I.eksik||!I.rws.length) { $('gercekL').innerHTML='<p class="gb">Havaalanının haritası inmedi. Bağlantını kontrol edip yeniden dene.</p><button class="gy" data-t="1">Yeniden dene</button>'; return; }
  closeSheets(); if (!kg||kg==='canli') gerOrtam(1); if (duzGor().length&&F0.u) try { scene.globe._surface.invalidateAllTiles(); } catch {} F0.u=1;
  const c=kulYeri(I), g=frM(a,c); F={uzay:1,kule:{c,t0:performance.now(),z:0},P:KUL_P,b:{ground:0,parts:[]},from:a,to:null,plan:{I},lat:g.lat,lon:g.lon,hdg:0,roll:0,pit:0,gam:0,alt:a.el+60,gs:a.el||0,v:0,ground:true,auto:true,thr:0,phase:'kule',warp:1,eff:1,paused:false,over:false,t:0,dist:0,total:0,vs:0,model:null,tk:false,gp:0,gc:0};
  F.gs=mdH(I,c); kulAc(I); Object.assign(view,{mode:9,yaw:0,pitch:0,zoom:1,idle:0}); Object.assign(KUL,{az:0,pt:-.06,fv:60,iz:0,ilkB:1,dur:0,son:-1e9,sor:0}); home.spin=false; MM.z=0; warpMenu(false); viewMenu(false); telSil(); NIGHT.t=0; UCK.kule=0;
  document.body.classList.remove('home'); $('home').hidden=true; $('hud').hidden=false; $('hud').classList.add('kule'); $('card').hidden=true; homePts.show=false; pts.removeAll(); labs.removeAll(); arc.removeAll(); W.resize(); $('pF').textContent=a.code; $('pT').textContent=''; $('near').textContent=''; runwayLayer(I);
  scene.globe.tileCacheSize=DOKUNMA?(Math.min(screen.width,screen.height)>=700?400:320):opt.q==='1'?300:700; ekKontrol(); paintHud(); $('bSkip').hidden=false; $('bSkip').firstChild.textContent='Sıradaki'; $('bSkip').lastChild.textContent='uçak'; snd(); kulKart();
  if (kg) { if (kgKur(kg)) { kulHud(); toast('Uçaklar senden izin bekler. Listeden ya da ekrandan birine dokun',5500); } else { goHome(); kulListeAc(); toast('Bu havaalanının taksi yolları haritada yok, görev kurulamıyor'); } return; }
  if (w&&performance.now()-w.t<9e4) { kulVeri(w.j,w.t); KUL.son=w.t-7e3; } toast('Adı yazan uçaklar gerçek. Birine dokun ya da "Sıradaki uçak"a bas',5500);
}
/* kulenin yeri: park yerlerinin ortasına yakın, pistlerden uzak */
function kulYeri(I){ const c=I.cen||V2.add(I.rws[0].A,I.rws[0].u,I.rws[0].len/2), uz=p=>Math.min(...I.rws.map(r=>mdParca(p,r.A,r.B)[0])); if (uz(c)>230) return c; let en=null; for (let r=60;r<900&&!en;r+=60) for (let i=0;i<12;i++) { const p=V2.add(c,[Math.sin(i*.5236),Math.cos(i*.5236)],r); if (uz(p)>230) { en=p; break; } } return en||c; }
function kulBitir(){ kgBitir(); kulSil(); $('hud').classList.remove('kule'); $('kulK').hidden=true; $('track').hidden=false; scene.camera.frustum.fov=60*D2R; if (scene.camera.frustum.near!==.4) scene.camera.frustum.near=.4; mdSil(); NIGHT.t=0; }
const kulAra=()=>araVar()?UCK.sk<80||UCK.gk<200?30:UCK.sk<150?20:15:20, kulAz=()=>araVar()?UCK.gk<60||UCK.sk<25:uckDur()||GER.hak!==undefined&&GER.hak<12;
function kulSor(){
  const t=performance.now(); if (KUL.yuk||KUL.dur||document.hidden||F.paused||t-KUL.son<(KUL.sor===1?7:kulAra())*1e3-200||t<Math.max(GER.son,RDR.tt)+uckAra()) return;
  if (KUL.sor&&kulAz()) { KUL.dur=1; kulDurdu('Uçak bilgisinin bu saatlik hakkı azaldı. Biraz sonra yeniden gel.'); return; } if (t-F.kule.t0>KUL_SURE) { KUL.dur=1; card('Hâlâ kulede misin?','Sorgu hakkı boşa gitmesin diye 20 dakikada bir soruyoruz.',[],[['İzlemeyi sürdür',()=>{ F.kule.t0=performance.now(); KUL.dur=0; }],['Ana ekran',goHome]]); return; }
  KUL.yuk=1; KUL.son=GER.son=t; const me=F; uckIste(kulYolu(F.from)).then(({j,t})=>{ if (F!==me) return; KUL.hata=0; KUL.sor=(KUL.sor||0)+1; kulVeri(j,t); }).catch(e=>{ if (F!==me) return; if (e.message==='hak') { KUL.dur=1; kulDurdu('Bugünkü sorgu hakkı doldu. Yarın yeniden gel.'); } else if (++KUL.hata===4) toast('Uçak bilgisi gelmiyor. Bağlantını kontrol et',5000); }).finally(()=>KUL.yuk=0);
}
const kulDurdu=s=>card('Canlı yayın durdu',s,[],[['Etrafa bak',()=>{}],['Ana ekran',goHome]]);
function kulTick(dt){
  if (!F.paused) { F.t+=dt; if (F.kg) kgTick(dt); else { kulSor(); kulIlerle(dt); } } F.ms0=undefined; if (KUL.ilkB&&KUL.U.size) { KUL.ilkB=0; const q=kulSirala()[0]; if (q) { const p=kulBak(q); KUL.az=p[0]; KUL.pt=clamp(p[1],-.35,.1); if (kulPuan(q)>30) kulSec(q.id); } }
  kulKamera(dt); F.ax=axes(F.lat,F.lon,F.hdg,0,0); F.pos=v3(F,visAlt(F.alt)+hOff(F)); sunLight(F.ax); hvTick(dt); mdTick(dt); kulCiz(dt); blend(Math.max(0,F.alt-F.gs)); nightTick(dt,F,F.alt-F.gs); if (nav) nav.show=false; binaTick(dt);
  if ((hudT-=dt)<0) { hudT=.3; kulHud(); } if ((miniT-=dt)<0) { miniT=.4; mini(); }
}
/* bakış noktasından uçağa yön ve eğim */
function kulBak(q,p=F){ const d=dist(p,q); return [course(p,q),Math.atan2(q.zem+q.agl+UCAK[q.tip].ground-F.alt-d*d/(2*RE),Math.max(1,d)),d]; }
function kulKamera(dt){
  const I=KUL.I, S=KUL.sec&&KUL.U.get(KUL.sec), q=S&&S.p?S:null, cam=scene.camera, asp=cam.frustum.aspectRatio||1, tus=input.kx||input.ky; if (tus) kulSur(-input.kx*dt*340,input.ky*dt*220);
  if (view.mode===11&&!q) view.mode=9; const yum=k=>1-Math.exp(-dt*k), yan=(scene.canvas.clientHeight||600)<=480&&!$('kulK').hidden?.24:0;   // yan ekranda kart sağdadır: uçak solda dursun
  let fv=60;
  if (view.mode===11) {   // uçağın yanı
    const M=UCAK[q.tip], R=Math.max(M.len,M.span)*1.75*clamp(.95/asp,1,1.45)*view.zoom+4, y=q.hdg+2.2+view.yaw, el=clamp(.17+view.pitch,-.05,1.4), p=dest(q,y,Math.cos(el)*R); F.lat=p.lat; F.lon=p.lon; const z=q.zem+q.agl+M.ground; if ((F.kule.z-=dt)<0||F.kule.m!==11) { F.kule.z=.2; F.kule.g=mdH(I,toM(I.a,p)); } F.gs=F.kule.g; F.alt=Math.max(F.gs+1.8,z+Math.sin(el)*R); const b=kulBak(q); KUL.az=wrap(b[0]+yan*60*D2R); KUL.pt=b[1]; KUL.fv=60; F.kule.m=11; }
  else {
    const k=view.mode===10?F.kule.pk||(F.kule.pk=kulPistYer()):F.kule.c; if (F.kule.m!==view.mode||(F.kule.z-=dt)<0) { F.kule.z=2; F.kule.m=view.mode; const g=frM(I.a,k); F.lat=g.lat; F.lon=g.lon; F.gs=mdH(I,k); F.alt=F.gs+(view.mode===10?5:82); }
    if (KUL.iz&&q) { const b=kulBak(q), M=UCAK[q.tip], fz=clamp(2*Math.atan(Math.max(M.len,M.span)*1.15/Math.min(asp,1)/b[2])*R2D,2.2,62); fv=clamp(fz*view.zoom,1.6,70); const e=KUL.kay?Math.min(1,(performance.now()-KUL.kay)/1300):1; if (e>=1) KUL.kay=0; const s=KUL.kay?yum(5):yum(14); KUL.az=wrap(KUL.az+wrap(b[0]+yan*KUL.fv*D2R-KUL.az)*s); KUL.pt+=(b[1]-KUL.pt)*s; }
    else fv=clamp(60*view.zoom,5,70); KUL.fv*=Math.exp(Math.log(fv/KUL.fv)*yum(KUL.iz?3:9)); }
  F.hdg=KUL.az; const f=Math.max(KUL.fv,1.2)*D2R; if (Math.abs(cam.frustum.fov-f)>1e-5) cam.frustum.fov=f; if (cam.frustum.near!==.4) cam.frustum.near=.4;
  const x=axes(F.lat,F.lon,KUL.az,KUL.pt,0), o=v3(F,visAlt(F.alt)+hOff(F)); cam.setView({destination:o,orientation:{direction:c3(x.f),up:c3(x.u)}});
}
/* sürükleme: kulede bakışı çevirir, uçağın yanında çevresinde dolandırır */
function kulSur(dx,dy){ if (view.mode===11) { view.yaw+=dx*.006; view.pitch=clamp(view.pitch+dy*.005,-.3,1.2); return; } if (KUL.iz) { KUL.iz=0; view.zoom=clamp(KUL.fv/60,.03,1.1); } const k=KUL.fv*D2R/Math.max(scene.canvas.clientHeight,scene.canvas.clientWidth,300); KUL.az=wrap(KUL.az-dx*k); KUL.pt=clamp(KUL.pt+dy*k,-1.2,.9); }
/* pist kenarı: kullanılan pistin teker koyma yerinin yanı */
function kulPistYer(){ const I=KUL.I; let w=null, en=-1; for (const q of KUL.U.values()) if (q.p&&(!q.yer||q.v>25)) { const k=kulPist(q.p,q.hdg), s=k?(q.id===KUL.sec?1e6:0)+2e4-Math.abs(k.al):-1; if (s>en) { en=s; w=k; } } if (F.kg) w=KG.W; const r=w?w.r:I.rws[0], g=w?w.g:Math.cos(r.hdg-(RZ.y||0))>=0?1:-1, u=[r.u[0]*g,r.u[1]*g], o=V2.add(g>0?r.A:r.B,u,Math.min(650,r.len*.3)), n=[-u[1],u[0]], c=F.kule.c, yan=V2.dot(V2.sub(c,o),n)>0?1:-1; return V2.add(o,n,yan*(r.w/2+48)); }
/* ---- uçak seçme ---- */
function kulPuan(q){ if (!q.p) return -1; const d=V2.len(q.p); if (q.yer) return q.v>22?100:q.v>2?45-d/500:5; const w=q.vs<1&&kulPist(q.p,q.hdg); return w&&w.al>0?95-w.al/400:q.kalkti||q.vs>2?72-d/300:18-d/2e3; }
const kulSirala=()=>[...KUL.U.values()].filter(q=>q.p).map(q=>[kulPuan(q),q]).sort((a,b)=>b[0]-a[0]).map(a=>a[1]);
function kulSira(){ if (F.kg) return kgSira(); const L=kulSirala(); if (!L.length) { toast(KUL.sor?'Şu an burada görünen uçak yok':'Uçaklar yükleniyor'); return; } let q=L.find(q=>!KUL.gor.includes(q.id)&&q.id!==KUL.sec); if (!q) { KUL.gor=[]; q=L.find(q=>q.id!==KUL.sec)||L[0]; } kulSec(q.id); }
function kulSec(id){ const q=id&&KUL.U.get(id); KUL.sec=q?id:null; if (q) { KUL.gor=[...KUL.gor,id].slice(-12); KUL.iz=1; KUL.kay=performance.now(); view.zoom=1; view.yaw=view.pitch=0; F.kule.pk=null; F.kule.m=-1; kulRota(q); } else if (F&&F.kule) { if (KUL.iz) view.zoom=clamp(KUL.fv/60,.03,1); KUL.iz=0; if (view.mode===11) kulGor(9); view.zoom=1; } if (F&&F.kule) kulKart(); }
function kulDokun(e){ const r=gEl.getBoundingClientRect(), x=e.clientX-r.left, y=e.clientY-r.top; let en=46, s=null; for (const q of KUL.U.values()) { if (!q.o||q.d>3e4) continue; const w=C.SceneTransforms.worldToWindowCoordinates(scene,q.o); if (!w) continue; const d=Math.min(Math.hypot(w.x-x,w.y-y),q.l?Math.hypot((w.x-x)*.7,w.y-22-y):1e9); if (d<en) { en=d; s=q; } } if (s) kulSec(s.id); }
function kulGor(i){ view.mode=i; view.zoom=1; view.yaw=view.pitch=0; F.kule.pk=null; F.kule.m=-1; if (i===11&&!KUL.sec) { const L=kulSirala(); if (L[0]) kulSec(L[0].id); else view.mode=9; view.mode=L[0]?11:9; } if (i===10) { let q=KUL.sec&&KUL.U.get(KUL.sec); const pi=q=>q.p&&(!q.yer||q.v>22)&&kulPist(q.p,q.hdg,9e3); if (!q||!pi(q)) { q=kulSirala().find(q=>q.vs<1&&pi(q)); KUL.sec=null; if (q) kulSec(q.id); else KUL.iz=0; } if (!q) { F.kule.pk=kulPistYer(); const w=V2.sub(F.kule.c,F.kule.pk); KUL.az=Math.atan2(-w[0],-w[1]); KUL.pt=.02; } } paintHud(); kulKart(); }
/* rota: uçuş kodundan, bu havaalanını içeren ayak. yon 1 kalkan, -1 gelen */
function kulAyak(q){ const R=q.ad&&GER.rota.get(q.ad), a=KUL.I?KUL.I.a:q.a; if (!R) return null; const L=R.map(c=>byCode.get(c)), K=[]; for (let i=1;i<L.length;i++) if (L[i-1]&&L[i]&&L[i-1]!==L[i]) { if (L[i-1]===a) K.push({A:a,B:L[i],yon:1}); if (L[i]===a) K.push({A:L[i-1],B:a,yon:-1}); } const g=q.indi?-1:q.kalkti?1:q.p&&!q.yer?q.vs>1?1:q.vs<-1?-1:0:0; return K.find(k=>k.yon===g)||(g?null:K[0])||null; }
function kulRota(q){ if (!/^[A-Z]{3}\d[A-Z0-9]*$/.test(q.ad||'')||GER.rota.has(q.ad)) { q.ry=1; return; } gerRotalar(q.ad.slice(0,3),[q.ad]).catch(()=>{}).finally(()=>{ q.ry=1; if (F&&F.kule) kulKart(); }); }
function kulDurum(q){
  const I=KUL.I, hz=opt.unit==='m'?n0(q.v*3.6)+' km/sa':n0(q.v/KT)+' knot'; if (!q.yer) { const w=q.vs<1&&kulPist(q.p,q.hdg), h=opt.unit==='m'?n0(Math.round(q.agl/10)*10)+' m':n0(Math.round(q.agl/.3048/50)*50)+' ft'; return `${w&&w.al>-300?'İnişte'+(w.al>1500?', piste '+km(w.al):''):q.vs>1.5?'Yükseliyor':q.vs<-1.5?'Alçalıyor':'Uçuyor'}, ${h}, ${hz}`; }
  const r=I.rws.some(r=>mdParca(q.p,r.A,r.B)[0]<r.w/2+6), k=kulAyak(q); if (q.v>22) return (q.indi?'İniş koşusu, ':'Kalkış koşusu, ')+hz; if (q.v<.7) return r?'Pistte bekliyor':I.stands.some(s=>V2.dist(I.G.N[s.n].p,q.p)<80)?'Park yerinde':'Bekliyor'; return `${q.indi||k&&k.yon<0?'Park yerine gidiyor':k?'Piste gidiyor':'Takside'}, ${hz}`;
}
function kulKart(){
  const e=$('kulK'), q=KUL.sec&&KUL.U.get(KUL.sec); if (!q||!F.kule) { e.hidden=true; return; } const k=kulAyak(q), gec=kulGecer(q,k); e.hidden=false; const yz=(i,s)=>{ const x=$(i); if (x.textContent!==s) x.textContent=s; };
  yz('kulA',q.ad||q.r||'Adsız uçak'); yz('kulT',q.kod); yz('kulR',q.oyun?'Oyunun uçağı':k?`${telSehir(k.A)} – ${telSehir(k.B)}`:q.ry?'Nereye gittiği bilinmiyor':'Rotasına bakılıyor…'); yz('kulD',q.p?(F.kg?kgDurum:kulDurum)(q):''); if (F.kg) kgKart(q); $('kulY').setAttribute('aria-pressed',view.mode===11); yz('kulY',view.mode===11?'Kuleden izle':'Yanından izle'); $('kulG').hidden=!gec; KUL.kk=e.getBoundingClientRect().top-gEl.getBoundingClientRect().top;
}
/* içine geçilebilir mi: rotası bilinen, kalkacak ya da havadaki uçak; inmek üzere olan ve inen yalnız dışarıdan izlenir */
const kulGecer=(q,k)=>!!k&&!!q.p&&(q.yer?k.yon>0&&!q.indi&&q.v<30:k.yon>0||dist(q,k.B)>9e3);
function kulGec(){
  const q=KUL.sec&&KUL.U.get(KUL.sec), k=q&&kulAyak(q); if (!q||!kulGecer(q,k)||busy) return; const s=q.N[q.N.length-1], a={id:q.id,tip:q.kod,ad:q.ad,lat:s.lat,lon:s.lon,h:s.h,v:s.v,y:s.y,vs:s.vs,t:s.t}, N=q.N.map(p=>({...p})), T=[...KUL.U.values()].filter(x=>x!==q&&!x.N[x.N.length-1].yer).map(x=>{ const p=x.N[x.N.length-1]; return {id:x.id,tip:x.kod,ad:x.ad,lat:p.lat,lon:p.lon,h:p.h,v:p.v,y:p.y,vs:p.vs,t:p.t}; }), P=PLANES.find(p=>p.id===q.tip)||PLANES[0], D=dist(k.A,k.B);
  const o={T,t:s.t}; if (q.yer) kkBasla({a,A:k.A,B:k.B,D,P,o,N,hdg:q.hdg,lat:q.lat,lon:q.lon}); else { kulBitir(); gerBasla({a,A:k.A,B:k.B,d:dist(a,k.B),D,P,o,N}); }
}
/* ---- göstergeler ---- */
function kulHud(){
  if (F.kg) return kgHud();
  let y=0,h=0; for (const q of KUL.U.values()) q.yer?y++:h++; $('pD').textContent=F.paused?'duraklatıldı':KUL.dur?'yayın durdu':KUL.U.size?`Canlı, ${KUL_GEC/1e3} sn geriden`:KUL.sor?'Şu an görünen uçak yok':'Uçaklar aranıyor'; $('near').textContent=KUL.U.size?`Yerde ${y}, havada ${h} uçak`:''; kulKart();
}
function kulMini(g,sx,sy){ for (const q of KUL.U.values()) if (q.p) { const x=sx(q.lon/(2*Math.PI)+.5), y=sy(mercY(q.lat)), s=q.id===KUL.sec; g.save(); g.translate(x,y); g.rotate(q.hdg); g.fillStyle=s?'#ff5a14':q.yer?'#ffe9a8':'#7fe3ff'; g.strokeStyle='#04121e'; g.lineWidth=2.5; g.beginPath(); const k=s?1.5:1; g.moveTo(0,-9*k); g.lineTo(6*k,7*k); g.lineTo(0,3.5*k); g.lineTo(-6*k,7*k); g.closePath(); g.stroke(); g.fill(); g.restore(); } }
function kulMenu(){ if (F.kg) return kgMenu(); F.paused=true; hudT=0; card(`${telSehir(F.from)} kulesi`,'Uçakların yerleri gönüllü alıcılardan gelir. Alıcısı görmeyen uçak burada da görünmez.',[],[['Kuleye dön',()=>{ F.paused=false; }],['Başka havaalanı',()=>{ goHome(); kulListeAc(); }],['Ayarlar',()=>openSheet('settings')],['Ana ekran',goHome]]); }
/* ---- "Gerçek uçuşlar" ekranının Kule bölümü ---- */
function kulListeAc(){ openSheet('gercekS'); GER.ac=performance.now(); kulSekme('kule'); }
function kulSekme(m,yer){ KUL.mod=m; const k=m==='kule', u=m==='kayit', d=m==='gemi', r=m==='ray'; $('gerY').parentNode.hidden=d||r; $('gercekH').textContent=r?'Canlı trenler':d?'Canlı gemiler':'Gerçek uçuşlar'; $('gercekA').hidden=!u; $('gercekA').value=''; $('gercekY').hidden=u; $('bUstum').hidden=m!=='hava'; $('gercekF').querySelector('button').textContent=u?'Ekle':'Bul'; for (const b of $('gercekT').children) b.setAttribute('aria-selected',b.dataset.m===m); const n=$('gercekN'); n.value=''; n.maxLength=k||d||r?40:9; n.placeholder=r?'İstasyon ara':d?'Gemi adı ara':k?'Havaalanı ya da şehir ara':u?'TK1952':'Uçuş no: TK1952'; n.setAttribute('aria-label',r?'İstasyon ara':d?'Gemi adı ara':k?'Havaalanı ara':'Uçuş numarası'); n.setAttribute('autocapitalize',k||r?'words':'characters'); $('gercekP').textContent=r?'Hollanda\'nın bütün trenleri, metroları ve tramvayları gerçek saatleriyle yolda. Birini seç, yanından izle ya da içine bin.':d?'Bir deniz seç ya da gemi adını yaz: o an gerçekten orada olan bir gemiyi yanından izle, kaptan köşkünden bak, geçtiği yolu gör.':u?'Yakınlarının uçuşlarını adıyla sakla, uçtukları gün dokunup nerede olduklarını gör.':k?'Bir havaalanı seç: o an gerçekten inen, kalkan ve taksi yapan uçakları kuleden izle ya da kalkmak üzere olan birine bin.':'Şu an gerçekten havada olan bir uçağı seç ya da uçuş numarasını yaz, yolculuğunu olduğu yerden sen sürdür.'; r?rayListe():d?dzListe():u?kayListe():yer?kulSecYer(yer):k?kulListe():gerListe(); }
/* havaalanının çevresi; 60 sn saklanır */
async function kulAl(kod){
  const e=KUL.onb.get(kod); if (e&&performance.now()-e.t<6e4) return e; if (uckDur()) throw new Error('hak'); const a=byCode.get(kod), bk=GER.son+uckAra()-performance.now(); if (bk>0) await new Promise(r=>setTimeout(r,bk)); if (KUL.yer!==kod||$('gercekS').hidden||KUL.mod!=='kule') return null; GER.son=performance.now();
  const {j,t}=await uckIste(kulYolu(a),true), A=(j.ac||[]).filter(x=>x.lat!==undefined&&!/^(GND|TWR|SERV)/.test(x.t||'')&&(x.t||/^[A-Z]{3}\d/.test(x.flight||''))), Y=A.filter(x=>x.alt_baro==='ground'), K=new Map(); for (const x of Y) { const ad=(x.flight||'').trim(); if (/^[A-Z]{3}\d[A-Z0-9]*$/.test(ad)) { const k=ad.slice(0,3); (K.get(k)||K.set(k,[]).get(k)).push(ad); } }
  const S=[...K]; let i=0; await Promise.all([0,1,2,3].map(async()=>{ while (i<S.length) { const [k,L]=S[i++]; try { await gerRotalar(k,L); } catch {} } }));
  const L=[]; for (const x of Y) { const ad=(x.flight||'').trim(), R=GER.rota.get(ad); if (!R) continue; const n=R.findIndex((c,i)=>i<R.length-1&&byCode.get(c)===a), B=n>=0&&byCode.get(R[n+1]); if (!B||B===a||(x.gs||0)>60) continue; const p=gzNokta(x,t); const by=!x.true_heading&&p.yy; p.y=x.true_heading?x.true_heading*D2R:p.y; L.push({a:{id:x.hex,tip:x.t||'',ad,lat:p.lat,lon:p.lon,h:0,v:p.v,y:p.y,vs:0,t:p.t},A:a,B,D:dist(a,B),P:PLANES.find(q=>q.id===(GER_KARGO.test(ad)?'kargo':x.t?trTip({tip:x.t,v:200,h:9e3}):'dargovde')),N:[p],hdg:p.y,lat:p.lat,lon:p.lon,yer:1,by}); }
  L.sort((p,q)=>(q.a.v>2)-(p.a.v>2)||p.a.ad.localeCompare(q.a.ad)); const o={j,t,L,y:Y.length,h:A.length-Y.length}; for (const q of L) q.o={T:rdrCevir(j,t,200),t}; KUL.onb.set(kod,o); return o;
}
/* aranıp seçilen havaalanı düğmelerin başına geçer, son üçü bu cihazda saklanır */
function kulCip(kod){ const E=store.get('kule',[]).filter(k=>byCode.has(k)&&!KUL_YER.some(y=>y[0]===k)).map(k=>[k,`${telSehir(byCode.get(k))} ${k}`]); $('gercekY').innerHTML=E.concat(KUL_YER).map(([k,ad])=>`<button data-y="${k}" aria-pressed="${k===kod}">${esc(ad)}</button>`).join(''); }
function kulSecYer(a){ const k=kulKod(a); if (!KUL_YER.some(y=>y[0]===k)) store.set('kule',[k,...store.get('kule',[]).filter(x=>x!==k)].slice(0,3)); KUL.yer=k; const n=$('gercekN'); n.value=''; n.blur(); kulListe(); $('gercekY').scrollLeft=0; }
/* arama ağa çıkmaz; uçaklar ancak havaalanı seçilince sorulur */
function kulBul(sec){
  const s=$('gercekN').value.trim(), L=$('gercekL'); if (!s) { if (GER.ara) kulListe(); return; } const R=findAir(s).filter(a=>KUL_TIP[a.t]).slice(0,25); if (sec) { if (R[0]) kulSecYer(R[0]); return; } ++GER.no; GER.ara=s; GER.L=[]; for (const b of $('gercekY').children) b.setAttribute('aria-pressed','false');
  L.innerHTML=R.length?R.map(a=>`<button data-h="${a.i}"><b>${esc(telSehir(a)||a.name)}</b><i>${esc(a.code)}</i><small>${esc(a.name)}, ${esc(country(a.cc))}</small></button>`).join(''):'<p class="gb">Eşleşen havaalanı yok. Kodla ya da İngilizce şehir adıyla dene.</p>'; L.scrollTop=0;
}
function kulListe(){
  GER.ara=''; GER.L=[]; const no=++GER.no, kod=KUL.yer, L=$('gercekL'); kulCip(kod); L.innerHTML='<p class="gb">Havaalanına bakılıyor…</p>';
  apInfo(byCode.get(kod)).catch(()=>{}); kulAl(kod).then(o=>{ if (no!==GER.no||!o) return; GER.L=o.L; const a=byCode.get(kod); L.innerHTML=`<button class="kb" data-k="1"><b>Kuleden izle</b><span>${o.y+o.h?`Şu an yerde ${o.y}, havada ${o.h} uçak görünüyor`:'Şu an görünen gerçek uçak yok'}</span></button>${kgSecim}`+(o.L.length?`<h3>Kalkmaya hazırlananlar</h3><p class="gb">Birini seçersen taksisini, kalkışını ve bütün uçuşunu canlı izlersin. Kapıda duranın kalkışı 20 dakikayı bulabilir.</p>`+o.L.map((q,i)=>`<button data-i="${i}"><b>${esc(q.A.code)} → ${esc(q.B.code)}</b><i>${q.a.v>2?'Takside':'Kapıda'}</i><span>${esc(telSehir(q.B))}</span><em>${km(q.D)}</em><small>${esc(q.a.ad)}, ${esc(q.P.name)}</small></button>`).join(''):`<p class="gb">${!(o.y+o.h)?'Burada ya şu an uçak yok ya da yakında gönüllü alıcı yok. Kuleye çıkıp etrafa bakabilirsin, uçak gelirse görünür.':o.y<4?`Gönüllü alıcılar burada yerdeki uçakları pek görmüyor. Kuleden daha çok inen ve kalkanları görürsün.`:'Kalkışa hazırlanan, nereye gideceği bilinen uçak şu an yok.'}</p>`); L.scrollTop=0; }).catch(x=>{ if (no!==GER.no) return; console.warn('kule',x.message); L.innerHTML=gerHata(x); });
}
function kulOlaylar(){
  $('gercekT').onclick=e=>{ const b=e.target.closest('button'); if (b&&b.dataset.m!==KUL.mod) kulSekme(b.dataset.m); };
  $('gercekN').oninput=()=>{ if (KUL.mod==='kule') kulBul(); else if (KUL.mod==='ray') rayBul(); };
  $('kulX').onclick=()=>F&&F.ray?rayTus(0):kulSec(null); $('kulY').onclick=()=>{ if (F&&F.ray) return rayTus(1); kulGor(view.mode===11?9:11); if (view.mode===9) { KUL.iz=1; KUL.kay=performance.now(); } }; $('kulG').onclick=()=>F&&F.ray?rayTus(2):kulGec();
}
/* ---- canlı kalkışta çevredeki gerçek uçaklar ---- */
function kulUcus(dt){ if (!F||F.kule||!KUL.I) return; if (F.uzay||!F.ger||F.over||dist(F,KUL.I.a)>16e3||opt.trf==='0') { kulSil(); return; } if (!F.paused) kulIlerle(dt); kulCiz(dt); }
const kulCizer=id=>{ const q=KUL.I&&KUL.U.get(id); return !!q&&(q.yer||q.agl<60); };
