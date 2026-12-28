/* ---------- görevler: amacı olan kısa uçuşlar (yangın söndürme, dağ kurtarma, yardım kolisi) ----------
   yol: [enlem, boylam, deniz seviyesinden m] noktaları; yolu olan görev kapalı turdur, otopilot iş bitene kadar döner. bas: yolda başlangıç payı (0..1).
   su: su alınan göl daireleri [enlem, boylam, yarıçap]; hd: hedefler. Yol değişirse test/gorev_yol.mjs (gerçek arazi), sonra t139.py çalıştır */
const GOREVLER=[
 {id:'yangin',ad:'Yangın söndürme',hv:'LTBS',ucak:'deniz',v:66,bas:.845,tur:1,r:75,alt:'Köyceğiz Gölü’nün üstünde alçalıp suya değerek depoyu doldur, yamaçtaki yangının üstüne bırak.',
  yol:[[36.9385,28.6575,-2],[36.924,28.658,-2],[36.908,28.655,-2],[36.896,28.641,60],[36.8975,28.620,190],[36.909,28.6075,350],[36.926,28.606,462],[36.943,28.610,390],[36.956,28.623,270],[36.9595,28.642,160],[36.951,28.6555,80]],
  su:[[36.9265,28.668,1700],[36.915,28.655,900],[36.9065,28.645,1250]],sn:[36.922,28.658],hd:[[36.926,28.606,'Yangın']]},
 {id:'kurtarma',ad:'Dağ kurtarma',hv:'LOWI',ucak:'helikopter',v:62,alt:'Innsbruck’un üstündeki dağların arkasında mahsur kalan dağcıyı halatla yukarı çek, şehirde bekleyen ambulansa götür.',
  bk:[47.262,11.302,2150],hd:[[47.315,11.3942,'Dağcı'],[47.25963,11.38566,'Ambulans']]},
 {id:'koli',ad:'Yardım kolisi',hv:'LTCD',ucak:'kargo',v:92,bas:.38,tur:1,r:160,alt:'Munzur Dağları’nın eteğinde yolu kapanan üç köye paraşütle yardım kolisi at.',
  yol:[[39.313,39.230,2100],[39.305,39.150,2100],[39.2905,39.090,2010],[39.2835,39.057,1965],[39.287,39.036,1915],[39.300,39.030,1840],[39.312,39.044,1740],[39.3185,39.0655,1620],[39.327,39.088,1500],[39.34878,39.12667,1395],[39.3625,39.161,1410],[39.379,39.19498,1430],[39.3812,39.235,1430],[39.37253,39.27227,1415],[39.362,39.302,1560],[39.350,39.3155,1710],[39.335,39.316,1880],[39.323,39.298,2000]],
  hd:[[39.34878,39.12667,'Koyungölü'],[39.379,39.19498,'Paşadüzü'],[39.37253,39.27227,'İkizler']]}];
/*GOREV_VERI_SON*/

/* F.gor={T,P,L,s,yan,hd,su,ates,al,...}: s yoldaki yer. Uçuş serbest uçuş gibidir (F.to yok); otopilotu gorPilot'tur. Hava ve saat turda olduğu gibi geçici değişir (TUR.eski). */
const GOR={elle:0,yuk:0,m:[],b:null,cz:null,ip:null}, gorVar=()=>!!(F&&F.gor);
const gorListe=()=>GOREVLER.map(T=>{ const P=PLANES.find(p=>p.id===T.ucak); return `<article class="zi"><b>${esc(T.ad)}</b><p>${esc(T.alt)}</p><small>${esc(P.name)}</small><div><button data-g="${T.id}" data-e="0">Otopilot göstersin</button><button data-g="${T.id}" data-e="1">Ben yapacağım</button></div></article>`; }).join('');
const gorSoyle=(tr,en)=>{ if (opt.tel==='0') toast(tr,4500); else telSoyle('tur',{m:telDil()==='en'?en:tr},25); };
async function gorBasla(id,elle){
  const T=GOREVLER.find(t=>t.id===id), a=T&&byCode.get(T.hv), P=T&&PLANES.find(p=>p.id===T.ucak); if (busy||!ready||!a) return; if (F) goHome();
  closeSheets(); SES.n1=0; sesAc(); if (opt.ctl==='egim') egimIste(); TUR.eski={tod:opt.tod,hava:opt.hava}; opt.tod='gun'; opt.hava='0'; GOR.elle=elle?1:0;
  const n=gorBas(T), me=F; try { await startFlight(a,null,P,'hava',{lat:n.lat,lon:n.lon,hdg:n.hdg,gs:0,alt:n.alt,v:T.v,thr:.5},T); } catch (e) { console.error(e); } if (F===me||!F) turSil();
}
const gorYol=T=>{ if (T.yol&&!T.kp) { T.kp={yol:[...T.yol,T.yol[0]],d:[]}; turYol(T.kp); } return T.kp; };
const gorNokta=(T,s)=>{ const q=gorYol(T); return turNokta(q,((s%q.L)+q.L)%q.L); };
const gorBas=T=>{ if (T.yol) return gorNokta(T,gorYol(T).L*T.bas); const a={lat:T.bk[0]*D2R,lon:T.bk[1]*D2R}; return {...a,alt:T.bk[2],hdg:course(a,{lat:T.hd[0][0]*D2R,lon:T.hd[0][1]*D2R})}; };
/* startFlight içinden, uçuş kurulunca */
function gorKur(T){
  const q=gorYol(T); F.gor={T,P:q?q.P:null,L:q?q.L:1,s:q?q.L*T.bas:0,yan:0,t:0,su:0,ates:1,al:0,as:0,say:0,d:[],hd:T.hd.map(h=>({lat:h[0]*D2R,lon:h[1]*D2R,ad:h[2],ok:0,z:undefined}))};
  F.free=true; F.auto=true; F.phase='nav'; F.gp=F.gc=F.tk?0:1; F.v=T.v; $('pF').textContent=T.ad; $('pT').textContent=''; $('bGor').firstChild.textContent=(T.id==='yangin'?'Suyu bırak':'Koliyi at')+(DOKUNMA?'':' (F)'); gorSahne(T).catch(e=>console.warn('gorev',e)); if (GOR.elle) setAuto(false); paintHud();
  toast(GOR.elle?'Kumanda sende. Üstteki ok hedefi gösterir':'Otopilot gösteriyor. İstediğin an kumandayı al',4200);
  if (T.id==='yangin') gorSoyle('Yamaçta orman yangını var. Önce gölden su alacağız: suyun üstünde alçal ve gövdeyi suya değdir.','There is a forest fire on the hillside. First we scoop water: descend over the lake and touch the surface.');
  else if (T.id==='kurtarma') gorSoyle('Dağların arkasında bir dağcı ayağını incitti. Sırtı aş, üstünde asılı kal, halatı indirelim.','A climber behind the ridge has hurt an ankle. Cross the ridge, hover above, and we will lower the rope.');
  else gorSoyle('Üç köyün yolu kapandı. Alçaktan geçip kolileri köylerin yanındaki işaretlere bırakacağız.','The roads to three villages are closed. We will fly low and drop the parcels on the markers beside them.');
}
function gorKoy(){ const me=F, R=F.gor; if (R.sar) return; R.sar=1; $('fade').style.opacity=1; setTimeout(()=>{ if (F===me&&!F.over) { const n=gorBas(R.T); Object.assign(F,{lat:n.lat,lon:n.lon,hdg:n.hdg,alt:n.alt,v:R.T.v,ground:false,landed:false,phase:'nav',roll:0,gam:0,vs:0,pit:0,gNow:undefined,gp:F.tk?0:1,gc:F.tk?0:1}); if (R.P) R.s=R.L*R.T.bas; view.hdg=F.hdg; } R.sar=0; setTimeout(()=>{ $('fade').style.opacity=0; },500); },380); }
/* ---- hedef ve göstergeler ---- */
const gorGol=()=>F.gor.T.su.some(c=>dist(F,{lat:c[0]*D2R,lon:c[1]*D2R})<c[2]);
function gorHedef(){
  const R=F.gor, T=R.T; if (T.id==='yangin') { if (R.su<.3||R.dol) return {lat:T.sn[0]*D2R,lon:T.sn[1]*D2R,z:0,ad:'Göl',su:1}; return R.hd[0]; }
  if (T.id==='kurtarma') return R.hd[R.al?1:0]; let e=null; for (const h of R.hd) if (!h.ok&&!h.yol) { e=h; break; } return e||R.hd.find(h=>!h.ok)||R.hd[2];
}
/* bırakılan yükün düşeceği yer: {süre, ileri uzaklık} */
function gorDus(z){ const h=Math.max(3,F.alt-z); if (F.gor.T.id==='koli') return {t:1.3+Math.max(0,h-9)/7.5,d:F.v*1.55}; const t=Math.sqrt(2*h/9.81)*1.08; return {t,d:F.v*t*.72}; }
const gorBirakir=()=>{ const R=F.gor; return !F.ground&&!F.over&&(R.T.id==='yangin'?R.su>=.3&&!R.dol:R.T.id==='koli'&&R.hd.some(h=>!h.ok&&!h.yol)); };
function gorBirak(){
  if (!gorVar()||F.paused||!gorBirakir()||F.t-(F.gor.bt||-9)<1.2) return; const R=F.gor, T=R.T, h=gorHedef(), z=h.z??F.gs, q=gorDus(z), p=dest(F,F.hdg,q.d), e=dist(p,h); R.bt=F.t; R.say++;
  const o={p0:{lat:F.lat,lon:F.lon},h0:F.alt-F.b.ground,p,z:elevAt(p,12)??z,hdg:F.hdg,t:0,T:q.t,e,a:R.su,h}; if (T.id==='koli') { if (e<T.r) h.yol=1; o.m=GOR.m.koli&&GOR.m.koli[(R.say-1)%GOR.m.koli.length]; } else R.su=0; R.d.push(o); if (T.id==='koli'&&opt.tel==='0') toast('Koli bırakıldı',1800);
}
function gorVardi(o){
  const R=F.gor, T=R.T, tam=o.e<T.r; if (T.id==='yangin') { const g=(tam?.55:o.e<170?.35:o.e<280?.15:0)*o.a*(o.h0-o.z>320?.6:1); R.ates=Math.max(0,R.ates-g); R.buh=6; if (R.ates<.12) R.ates=0; if (!R.ates) return; gorSoyle(tam?'Tam isabet. Bir sefer daha gerekiyor, göle dön.':g?'Su yangının kenarına düştü. Göle dönüp yeniden dolduralım.':'Su yangına ulaşmadı. Sarı halka alevin üstüne gelince bırak.',tam?'Direct hit. One more run is needed, back to the lake.':g?'The water fell on the edge. Back to the lake for more.':'The water missed. Release when the yellow ring is over the flames.'); }
  else if (tam) { o.h.ok=1; const k=R.hd.filter(h=>!h.ok).length; if (k) gorSoyle(`${o.h.ad} kolisini aldı. ${k===1?'Bir köy':'İki köy'} kaldı.`,`${o.h.ad} has its parcel. ${k===1?'One village':'Two villages'} to go.`); }
  else gorSoyle(`Koli ${o.h.ad} işaretinden ${n0(o.e)} metre uzağa düştü. Dönüp bir koli daha atabilirsin.`,`The parcel fell ${n0(o.e)} meters from the marker. Turn around and drop another one.`);
}
/* havada başlayan uçuşta arazi karosu daha kabaca yüklüyken zemin yüzlerce metre yüksek görünebiliyor; ince veriyle uyuşmayan değme sayılmaz */
function gorBos(){ const h=elevAt(F,12); if (h===undefined?F.t<15:F.alt-F.b.ground-h>70) { if (h!==undefined) F.gs=h; return true; } return false; }
/* step() içinden: su üstünde kayarken teker değmesi iniş sayılmaz */
function gorSu(sink,floor){ const R=F.gor; if (R.T.id!=='yangin'||F.v<F.P.vr*.9||Math.abs(F.roll)>.6||!gorGol()||sink>9) return false; if (sink>1.2) sesOlay('temas',Math.min(sink,2)); F.alt=floor; F.vs=0; F.gam=Math.max(0,F.gam); F.v=Math.max(F.P.vr*.95,F.v-.6*.04); return true; }
/* ---- otopilot ---- */
function gorIlerle(){ const R=F.gor, u=R.yan>900; let e=1e14, s=R.s, y=0; for (const p of R.P) { const f=((p[3]-R.s+200)%R.L+R.L)%R.L; if (!u&&f>3200) continue; const a=(p[1]-F.lon)*Math.cos(p[0]), b=p[0]-F.lat, d=a*a+b*b; if (d<e) { e=d; s=p[3]; y=f; } } R.yan=Math.sqrt(e)*RE; if (u||y>200||R.yan>900) R.s=s; }
function gorPilot(dt,o){
  const P=F.P, R=F.gor, T=R.T, v=Math.max(F.v,8), lim=Math.min(P.bank,30)*D2R; if (R.sar) return o;
  if (P.heli) {
    if (F.ground) { o.v=0; o.gam=null; o.vs=3; return o; } const h=gorHedef(), z=h.z??F.gs, d=dist(F,h), e=wrap(course(F,h)-F.hdg); if ((R.zt=(R.zt||0)-dt)<0) { R.zt=.5; let m=z, y=-1e9; for (let i=1;i<=32;i++) { const s=d*i/32, g=elevAt(dest(F,course(F,h),s),12); if (g!==undefined) m=Math.max(m,g); } for (const s of [0,150,300,500,800,1200]) { if (s>d) break; const g=elevAt(dest(F,F.hdg,s),12); if (g!==undefined) y=Math.max(y,g); } R.zm=Math.max(m,y); R.zy=y; }
    o.gam=null; o.roll=d<35?0:clamp(e*1.4,-lim,lim); o.v=Math.abs(e)>1.2&&d<3000?Math.min(12,d*.05):Math.min(T.v,Math.sqrt(2*1.1*Math.max(0,d-10))); if (d<60) o.v=Math.min(o.v,Math.max(0,d*.18)); if (F.alt<R.zy+45) o.v=Math.min(o.v,6);
    const w=d>500?R.zm+120:d>45?z+50:R.al?z-2:z+20; o.vs=clamp((w-F.alt)*.2,-(R.al&&d<=45?clamp((F.alt-z)*.14,.6,3):d>500?10:6),P.climb); F.left=d; return o;
  }
  if ((R.t-=dt)<0) { R.t=.2; gorIlerle(); let g=-1e9; for (const s of [0,5,12,22,34]) { const h=elevAt(dest(F,F.hdg,v*s),11); if (h!==undefined) g=Math.max(g,h); } R.zem=g; }
  const n=gorNokta(T,R.s+v*(R.yan>700?12:4.5)+40), e=wrap(rzBas(course(F,n))-F.hdg); o.roll=clamp(e*1.9,-lim,lim); o.v=T.v; F.left=R.L-R.s;
  const A=gorNokta(T,R.s+v*2), B=gorNokta(T,R.s+v*3), alt=Math.max(A.alt,F.gs,R.yan>350?R.zem+130:-1e9)+F.b.ground, vs=clamp((alt-F.alt)*.3+(R.yan>350?0:B.alt-A.alt),-v*.12,P.climb); o.gam=Math.asin(clamp(vs/v,-.2,.3));
  if (gorBirakir()&&F.t-(R.bt||-9)>3) { const h=gorHedef(), q=gorDus(h.z??F.gs), d=dist(F,h), a=wrap(course(F,h)-F.hdg), al=d*Math.cos(a); if (al<=q.d+v*.04&&al>q.d-120&&Math.abs(d*Math.sin(a))<T.r*.9) gorBirak(); }
  return o;
}
/* ---- sahne: işaretler, dağcı, ambulans, koliler; hepsi kodla çizilir ---- */
function gorDort(g,Q,N,c){ const o=g.p.length/3; for (const q of Q) g.p.push(...q); for (let k=0;k<Q.length;k++) { g.n.push(...(N[k]||N[0])); g.z.push(20,...c); g.t.push(1e3,1e3); } g.i.push(o,o+1,o+2); if (Q.length>3) g.i.push(o,o+2,o+3); }
const GOR_CIZ={
  pist(g){ const w=[240,242,243]; mdKutu(g,[0,-.4,0],[27,1.2,27],20,[92,97,101]); for (const s of [-1,1]) { mdKutu(g,[s*3.2,.22,0],[1.5,.06,11],20,w); mdKutu(g,[s*13,.24,0],[.6,.1,27],20,[222,170,40]); mdKutu(g,[0,.24,s*13],[27,.1,.6],20,[222,170,40]); } mdKutu(g,[0,.22,0],[5,.06,1.5],20,w);
    const x=21, k=[196,36,40], d=[34,40,46]; mdKutu(g,[x,1.75,-1],[2.2,2.3,4.4],20,w); mdKutu(g,[x,1.35,2.2],[2.1,1.5,2],20,w); mdKutu(g,[x,1.95,2.3],[2.14,.7,1.3],20,d); mdKutu(g,[x,1.4,-1],[2.24,.35,4.42],20,k); mdKutu(g,[x,3,1],[1.5,.2,.35],21,[60,120,255]); for (const s of [-1,1]) { mdKutu(g,[x+s*1.12,2.15,-1],[.04,.9,.28],20,k); mdKutu(g,[x+s*1.12,2.15,-1],[.04,.28,.9],20,k); for (const z of [2,-2]) mdTeker(g,x+s*.95,.42,z,.42,.3); }
    for (const [a,b] of [[17,-4],[17.8,-2.6]]) { mdKutu(g,[a,.45,b],[.34,.9,.26],20,[38,52,78]); mdKutu(g,[a,1.2,b],[.5,.65,.3],20,k); mdKutu(g,[a,1.68,b],[.24,.27,.24],20,[214,168,138]); } },
  kamp(g){ const c=[236,104,32], b=2.1, h=2.1, L=1.9, x=7; gorDort(g,[[x-b,0,-L],[x,h,-L],[x,h,L],[x-b,0,L]],[[-.7,.7,0]],c); gorDort(g,[[x+b,0,-L],[x,h,-L],[x,h,L],[x+b,0,L]],[[.7,.7,0]],c); for (const s of [-1,1]) gorDort(g,[[x-b,0,s*L],[x+b,0,s*L],[x,h,s*L]],[[0,0,s]],[250,196,60]); mdKutu(g,[x-b,-.6,0],[.1,1.4,L*2],20,c); mdKutu(g,[x+b,-.6,0],[.1,1.4,L*2],20,c); mdKutu(g,[-4,1.6,-3],[.08,3.6,.08],20,[180,184,188]); mdKutu(g,[-4,3,-2.1],[.05,.9,1.7],20,[232,40,48]); },
  kisi(g){ const m=[[-.13,.42,0,.17,.84,.2],[.13,.42,0,.17,.84,.2]]; for (const q of m) mdKutu(g,[q[0],q[1],q[2]],[q[3],q[4],q[5]],20,[44,50,60]); mdKutu(g,[0,1.14,0],[.46,.62,.28],20,[236,72,38]); mdKutu(g,[0,1.14,-.24],[.36,.5,.22],20,[32,92,150]); for (const s of [-1,1]) mdKutu(g,[s*.3,1.62,0],[.13,.6,.15],20,[236,72,38]); mdKutu(g,[0,1.6,0],[.22,.25,.22],20,[214,168,138]); mdKutu(g,[0,1.77,0],[.27,.14,.27],20,[245,200,40]); },
  isaret(g){ for (const u of [Math.PI/4,-Math.PI/4]) mdKutu(g,[0,.1,0],[4,1.6,24],20,[255,106,20],u); },
  koli(g){ const S=1.7, k=[166,118,70], b=[36,74,120]; mdKutu(g,[0,S*.6,0],[S*1.3,S*1.2,S*1.3],20,k); mdKutu(g,[0,S*.6,0],[S*1.33,S*1.23,.24],20,b); mdKutu(g,[0,S*.6,0],[.24,S*1.23,S*1.33],20,b); const K=16, pr=[[6.4,12],[6.1,14],[4.9,15.8],[2.8,17],[.3,17.5]], f=i=>i/K*2*Math.PI, q=(r,y,a)=>[r*Math.cos(a),y,r*Math.sin(a)];
    for (let i=0;i<K;i++) { for (let j=0;j<4;j++) { const [r,y]=pr[j],[s,z]=pr[j+1], n=a=>{ const l=Math.hypot(z-y,r-s); return [(z-y)/l*Math.cos(a),(r-s)/l,(z-y)/l*Math.sin(a)]; }; gorDort(g,[q(r,y,f(i)),q(r,y,f(i+1)),q(s,z,f(i+1)),q(s,z,f(i))],[n(f(i)),n(f(i+1)),n(f(i+1)),n(f(i))],i%2?[240,240,236]:[242,120,34]); } if (i%2===0) { const a=q(6.4,12,f(i)), c=.05; gorDort(g,[[a[0]-c,a[1],a[2]],[a[0]+c,a[1],a[2]],[c,S*1.2,0],[-c,S*1.2,0]],[[0,.2,1]],[225,225,220]); } } }
};
async function gorSahne(T){
  const id=++GOR.yuk, me=F, R=F.gor, ekle=async ad=>{ const g=mdGeo(); GOR_CIZ[ad](g); const {m,sh}=await mdModel([{g,x:0,y:0,h:0,u:0}],{x:0,y:0,h:0},null,ad==='koli'?20:13); if (id!==GOR.yuk||F!==me) { m.destroy(); throw 0; } scene.primitives.add(m); m.show=false; GOR.m.push(m); return m; };
  GOR.cz=scene.primitives.add(new C.PolylineCollection()); GOR.ip=scene.primitives.add(new C.PolylineCollection()); GOR.lab=scene.primitives.add(new C.LabelCollection({scene}));
  R.hd.forEach(h=>{ h.l=GOR.lab.add({position:v3(h,60),text:h.ad,font:'600 16px Barlow, Arial, sans-serif',fillColor:C.Color.WHITE,outlineColor:C.Color.fromCssColorString('#04121e'),outlineWidth:4,style:C.LabelStyle.FILL_AND_OUTLINE,horizontalOrigin:C.HorizontalOrigin.CENTER,verticalOrigin:C.VerticalOrigin.BOTTOM,disableDepthTestDistance:Infinity,show:false}); });
  if (T.id==='yangin') { GOR.b=scene.primitives.add(new C.BillboardCollection({scene})); for (let i=0;i<86;i++) GOR.b.add({image:i>=34&&i<52?gorAlev():dumanDoku(),sizeInMeters:true,width:1,height:1,show:false,rotation:i>=34&&i<52?0:i*2.4,verticalOrigin:i>=34&&i<52?C.VerticalOrigin.BOTTOM:C.VerticalOrigin.CENTER}); }
  try { if (T.id==='kurtarma') { R.hd[0].m=await ekle('kamp'); R.hd[1].m=await ekle('pist'); GOR.m.kisi=await ekle('kisi'); } else if (T.id==='koli') { for (const h of R.hd) h.m=await ekle('isaret'); GOR.m.koli=[]; for (let i=0;i<4;i++) GOR.m.koli.push(await ekle('koli')); } } catch (e) { if (e) throw e; }
}
let gorAC=null; function gorAlev(){ if (gorAC) return gorAC; const c=gorAC=document.createElement('canvas'); c.width=64; c.height=128; const g=c.getContext('2d'); g.globalCompositeOperation='lighter'; let s=11; const r=()=>(s=s*16807%2147483647)/2147483647; for (let i=0;i<46;i++) { const y=r(), w=(1-y)*17+3, x=32+(r()-.5)*(1-y)*30, q=k=>g.createRadialGradient(x,120-y*104,0,x,120-y*104,k), k=q(w); k.addColorStop(0,`rgba(255,${190-y*130|0},${60-y*50|0},.30)`); k.addColorStop(1,'rgba(200,40,0,0)'); g.fillStyle=k; g.fillRect(0,0,64,128); } return c; }
const gorMat=(m,p,h,u=0)=>{ if (m&&!m.isDestroyed()) { m.modelMatrix=mdMat({a:p},[0,0],h,u,0); m.show=true; } };
const gorHalka=(p,r,z,w,c)=>{ const Y=[]; for (let i=0;i<=36;i++) { const q=dest(p,i/18*Math.PI,r); Y.push(v3(q,(elevAt(q,12)??z)+3+hOff(q))); } GOR.cz.add({positions:Y,width:w,material:C.Material.fromType('Color',{color:C.Color.fromCssColorString(c)})}); };
/* ---- her karede ---- */
function gorTick(dt){
  const R=F&&F.gor; if (!R) return; const T=R.T, w=F.paused||F.over?0:dt*(F.eff||1), son=R.bit;
  for (const h of R.hd) if ((h.zt=(h.zt||0)-dt)<0) { h.zt=1; const g=dist(F,h)<9000?groundAt(h):elevAt(h,12); if (g!==undefined) { h.z=g; if (h.m) gorMat(h.m,h,g+hOff(h)); if (h.l) h.l.position=v3(h,g+(T.id==='yangin'?95:26)+hOff(h)); } }
  if (!F.auto&&R.P&&(R.t-=dt)<0) { R.t=.4; gorIlerle(); }
  if (T.id==='yangin') { const al=!F.ground&&F.alt-F.gs-F.b.ground<4.5||F.ground; R.dol=al&&gorGol()&&R.su<1&&F.v>8; if (R.dol) { const o=R.su; R.su=Math.min(1,R.su+w/8); if (R.su===1&&o<1) gorSoyle('Depo doldu. Tırman ve yangına dön.','The tank is full. Climb and head for the fire.'); } }
  else if (T.id==='kurtarma') { const h=R.hd[R.al?1:0], d=dist(F,h), y=F.alt-F.b.ground-(h.z??F.gs); if (!R.al) { const tm=d<50&&y<65&&F.v<8; R.as=clamp(R.as+(tm?w/12:R.as>.45?w/12:-w/6),0,1); R.tm=tm||R.as>.45; if (R.as===1) { R.al=1; R.as=0; gorSoyle('Dağcı içeride. Şehirde ambulans bekliyor, yanındaki daireye in.','The climber is on board. The ambulance is waiting in the city, land on the pad beside it.'); } } else if (F.ground&&d<70&&!F.over) R.bit=1; }
  for (const o of R.d) { if (o.v) continue; o.t+=w; if (o.t>=o.T) { o.v=1; gorVardi(o); } } R.d=R.d.filter(o=>!o.v||o.m||(o.t+=w)<o.T+3);
  if (T.id==='yangin'?!R.ates:T.id==='koli'&&R.hd.every(h=>h.ok)) R.bit=1;
  if (F.ground&&F.auto&&!F.P.heli&&!F.over) gorKoy();
  gorCiz(w,dt); if (R.bit&&!son) { const me=F; setTimeout(()=>{ if (F===me&&!F.over) gorBitti(); },F.P.heli?1500:3200); }
}
function gorCiz(w,dt){
  const R=F.gor, T=R.T, h=gorHedef(), bk=gorBirakir()&&!F.auto; for (const q of R.hd) if (q.l) q.l.show=opt.lab==='1'&&view.mode!==8&&dist(F,q)<9000&&!(T.id==='kurtarma'&&(q===R.hd[0])===!!R.al)&&!(T.id==='yangin'&&!R.ates)&&!q.ok;
  if (GOR.cz&&(R.ct=(R.ct||0)-dt)<0) { R.ct=.1; GOR.cz.removeAll(); if (h&&!h.su&&T.r&&dist(F,h)<5000&&!R.bit) gorHalka(h,T.r,h.z??0,4,'#ff7a2ed0'); if (bk&&F.alt-F.gs<900) { const q=dest(F,F.hdg,gorDus(h.z??F.gs).d); R.ns=dist(q,h)<T.r; gorHalka(q,18,F.gs,6,R.ns?'#3ddc84':'#ffd24a'); } else R.ns=false; if (h&&h.su&&dist(F,h)<9000) gorHalka(h,450,0,3,'#ffffffb0'); }
  if (T.id==='kurtarma'&&GOR.m.kisi) { const k=GOR.m.kisi, q=R.hd[0], z=(q.z??0)+hOff(q), u=clamp((R.as-.45)/.55,0,1), ust=F.alt+F.b.ground*.2; if (R.al) k.show=false; else { const y=u>0?lerp(z,ust,u):z, p=u>0?{lat:lerp(q.lat,F.lat,Math.min(1,u*2)),lon:lerp(q.lon,F.lon,Math.min(1,u*2))}:q; gorMat(k,p,y,2.2); if (GOR.ip) { GOR.ip.removeAll(); if (R.as>0) { const a=u>0?y+1.8:lerp(ust,z+1.8,Math.min(1,R.as/.4)); GOR.ip.add({positions:[v3({lat:F.lat,lon:F.lon},ust),v3(u>0?p:{lat:lerp(F.lat,q.lat,Math.min(1,R.as/.4)),lon:lerp(F.lon,q.lon,Math.min(1,R.as/.4))},a)],width:2.5,material:C.Material.fromType('Color',{color:C.Color.fromCssColorString('#f4f1e6')})}); } } } if (R.al&&GOR.ip) GOR.ip.removeAll(); }
  if (T.id==='koli') for (const o of R.d) { if (!o.m) continue; const t=Math.min(o.t,o.T), a=Math.min(1,1-Math.exp(-t*1.9)), y=t<1.3?o.h0-4.9*t*t*.9:lerp(o.h0-7.5,o.z,(t-1.3)/Math.max(.1,o.T-1.3)); gorMat(o.m,{lat:lerp(o.p0.lat,o.p.lat,a),lon:lerp(o.p0.lon,o.p.lon,a)},y,o.t*.12*(o.v?0:1)); }
  if (GOR.b) gorAtes(w);
}
/* alev, duman, bırakılan su ve buhar: 0-33 duman, 34-51 alev, 52-85 su ve buhar */
function gorAtes(w){
  const R=F.gor, h=R.hd[0], B=GOR.b, t=(R.zm2=(R.zm2||0)+w), z=(h.z??300)+hOff(h), g=R.ates, a=opt.q==='1'?2:1, n=NIGHT.d; if (R.buh>0) R.buh-=w; R.gg=(R.gg??1)+((R.ates||(R.buh>0?.35:0))-(R.gg??1))*(1-Math.exp(-w*.9)); const uz=dist(F,h)<14000;
  const yer=i=>{ const u=i*2.399, r=Math.sqrt((i*.618)%1)*72; return dest(h,u,r); }; if (!R.yr) R.yr=Array.from({length:18},(_,i)=>yer(i));
  for (let i=0;i<34;i++) { const e=B.get(i); if (!uz||i%a||R.gg<.03) { e.show=false; continue; } const o=R.yr[i%18], f=((t/17+i*.618)%1), y=f*330*(.45+.55*R.gg), s=(18+f*120)*(.6+.4*R.gg); if (o.z===undefined||i===0) o.z=elevAt(o,12)??h.z??300; e.position=v3(dest(o,1.1,f*f*190),o.z+6+y+hOff(o)); e.width=e.height=s; const k=lerp(.24,.55,f)*(g?1:1.7)*lerp(1,.25,n); e.color=new C.Color(k,k*.97,k*.93,.68*R.gg*smooth(0,.08,f)*(1-smooth(.45,1,f))); e.show=true; }
  for (let i=34;i<52;i++) { const e=B.get(i), o=R.yr[i-34], k=i-34; if (!uz||(k%a)||k/18>g+.02||!g) { e.show=false; continue; } const s=(22+11*Math.sin(k*3.7))*(.55+.45*g)*(1+.2*Math.sin(t*9+k*2)+.12*Math.sin(t*17+k*5)); e.position=v3(o,(o.z??z)-1.5+hOff(o)); e.width=s*.8; e.height=s*1.7; e.color=new C.Color(1,1,1,.95); e.show=true; }
  const d=R.d[R.d.length-1]; for (let i=52;i<86;i++) { const e=B.get(i), k=(i-52)/34; if (!d||d.t>d.T+2.6) { e.show=false; continue; } const q=d.t-k*.9; if (q<0) { e.show=false; continue; } const f=q/d.T, yn=Math.sin(i*7.3)*(3+q*5); if (f<1) { const x=dist(d.p0,d.p)*f*(1.15-.15*f)+k*F.P.vr*.9*(1-f*.6), p=dest(dest(d.p0,d.hdg,x),d.hdg+1.571,yn); e.position=v3(p,lerp(d.h0,d.z,f*f)+hOff(p)); e.width=e.height=4+q*7; e.color=new C.Color(.86,.93,1,.62*(1-f*.35)); } else { const p=dest(dest(d.p,d.hdg,(k-.5)*70),d.hdg+1.571,yn*1.6), u=d.t-d.T; e.position=v3(p,d.z+4+u*6+hOff(p)); e.width=e.height=20+u*16; e.color=new C.Color(.95,.96,.98,.5*(1-smooth(.4,2.6,u))); } e.show=true; }
}
/* ---- üstteki kart ve bırakma tuşu ---- */
function gorHud(){
  const R=F.gor, T=R.T, k=$('gorevK'), h=gorHedef(), d=dist(F,h), b=$('bGor'), br=gorBirakir()&&!F.auto, tk=T.id==='yangin'?`Yangın %${n0(R.ates*100)}`:T.id==='koli'?`${R.hd.filter(q=>q.ok).length} / 3 köy`:R.al?'Dağcı içeride':'Dağcı bekliyor'; k.hidden=false;
  let s, p=-1; if (R.bit) s='Görev tamam'; else if (T.id==='yangin') { if (R.dol) { s='Su alınıyor'; p=R.su; } else s=R.su<.3?(d<1800?'Alçal, suya değ':'Göle git'):R.ns?'Şimdi bırak':'Yangının üstüne git'; } else if (T.id==='koli') s=R.ns?'Şimdi bırak':`${h.ad} işaretine git`; else if (!R.al) { s=R.tm?R.as>.45?'Dağcı çekiliyor':'Halat iniyor, sabit kal':d<400?(F.v>8?'Yavaşla, üstünde dur':F.alt-(h.z??0)>65?'Biraz alçal':'Üstüne gel'):'Dağcıya git'; if (R.tm) p=R.as; } else s=d<300?'Daireye in':'Ambulansa götür';
  k.querySelector('b').textContent=s; k.querySelector('small').textContent=`${d<950?n0(d)+' m':km(d)}, ${tk}`; k.querySelector('svg').style.transform=`rotate(${wrap(course(F,h)-F.hdg)*R2D}deg)`; const c=k.querySelector('i'); c.hidden=p<0; c.style.setProperty('--p',Math.max(0,p));
  b.hidden=!br; b.classList.toggle('simdi',!!R.ns); const f=T.id==='yangin'?1-R.ates:T.id==='koli'?R.hd.filter(q=>q.ok).length/3:R.bit?1:R.al?.5:R.as*.5; $('pD').textContent=tk; $('track').firstElementChild.style.width=f*100+'%'; $('track').lastElementChild.style.left=f*100+'%';
}
function gorBitti(k){
  const R=F.gor, T=R.T; F.over=true; F.paused=true; $('bGor').hidden=true; const S={yangin:['Yangın söndü','Orman kurtuldu, ekipler soğutmaya başladı.',['Su bırakma',R.say+' kez']],kurtarma:['Dağcı güvende','Ambulans ekibi dağcıyı teslim aldı.',['Hastaneye iniş',F.sink<1.5?'Çok yumuşak':F.sink<3?'Yumuşak':'Sert']],koli:['Üç köye de ulaştı','Yiyecek ve ilaç kolileri yerine vardı.',['Atılan koli',R.say+' tane']]}[T.id];
  card(k?'Yere çarptın':S[0],k?'Olur. Biraz daha yüksekten ve yavaş dene.':S[1],k?[]:[['Süre',eta(F.t)],S[2]],[[F.auto?'Şimdi ben yapacağım':'Yeniden dene',()=>gorBasla(T.id,1)],[F.auto?'Yeniden izle':'Otopilot göstersin',()=>gorBasla(T.id,0)],['Başka görev seç',()=>{ goHome(); openSheet('turlar'); TUR.ac=performance.now(); turSekme('gorev'); }],['Ana ekran',goHome]]);
}
function gorSil(){ GOR.yuk++; for (const m of GOR.m) if (!m.isDestroyed()) scene.primitives.remove(m); GOR.m=[]; for (const k of ['b','cz','ip','lab']) if (GOR[k]) { scene.primitives.remove(GOR[k]); GOR[k]=null; } $('gorevK').hidden=$('bGor').hidden=true; if (F) F.gor=null; }
