/* ---------- zor inişler: dünyanın zor havaalanlarına son birkaç dakikadan başlayan yaklaşmalar ----------
   yol: [enlem, boylam] noktaları; pist ekseninde `son` metrede biter, sonrası düz süzülüştür. hdg inilecek pistin yönü, eg süzülüş eğimi, tav en çok yükseklik (pistten, m),
   nk teker noktasının pist başından uzaklığı (yoksa oyunun kuralı), ruz: rüzgâr [m/s, geldiği yön], tb türbülans. Denetim: test/zor_yol.mjs (gerçek arazi) ve t135.py */
const ZORLAR=[
 {id:'innsbruck',ad:'Innsbruck',hv:'LOWI',hdg:261,ucak:'dargovde',tod:'gun',hava:'bulutlu',ruz:[8,200],tb:.3,eg:.06,tav:1000,son:2600,alt:'Alplerin arasındaki dar vadiden alçalış. Dağlardan inen rüzgâr uçağı sallar.',yol:[[47.334,11.690],[47.318,11.620],[47.302,11.545],[47.288,11.478],[47.275,11.425]]},
 {id:'madeira',ad:'Madeira',hv:'LPMA',hdg:44.7,ucak:'dargovde',tod:'gun',hava:'bulutlu',ruz:[9,340],tb:.3,eg:.055,tav:600,son:1700,alt:'Denizden gelip son anda sağa dönersin. Pistin bir bölümü sütunların üstünde durur.',yol:[[32.560,-16.900],[32.590,-16.872],[32.618,-16.845],[32.642,-16.824],[32.662,-16.8075]]},
 {id:'londra',ad:'Londra Şehir',hv:'EGLC',hdg:93,ucak:'isjeti',tod:'aksam',hava:'0',ruz:[4,30],eg:.096,tav:900,son:4200,alt:'Şehrin ve gökdelenlerin üstünden dik iniş. Süzülüş, normalin neredeyse iki katı diktir.',yol:[[51.498,-0.190],[51.501,-0.140],[51.505,-0.090],[51.5075,-0.045]]},
 {id:'maarten',ad:'St. Maarten',hv:'TNCM',hdg:84,ucak:'genisgovde',tod:'gun',hava:'0',ruz:[8,60],eg:.0524,tav:700,son:4500,alt:'Büyük uçakla plajın hemen üstünden geçip kısa piste inersin.',yol:[[18.085,-63.290],[18.070,-63.240],[18.056,-63.200]]},
 {id:'barts',ad:'St. Barts',hv:'TFFJ',hdg:88,ucak:'egitim',tod:'gun',hava:'0',ruz:[4,60],eg:.14,tav:330,son:900,nk:165,alt:'Küçük uçakla tepenin üstünden aşıp 650 metrelik piste dalarsın. Pist denizde biter.',yol:[[17.935,-62.905],[17.920,-62.890],[17.909,-62.874]]},
 {id:'paro',ad:'Paro',hv:'VQPR',hdg:151,ucak:'isjeti',tod:'gun',hava:'0',ruz:[5,190],tb:.2,eg:.065,tav:1050,son:650,alt:'Himalayalarda, 2240 metre yükseklikte. Pisti ancak vadinin son dönüşünden sonra görürsün.',yol:[[27.548,89.318],[27.518,89.328],[27.488,89.342],[27.462,89.363],[27.447,89.388],[27.4385,89.401],[27.431,89.412],[27.4222,89.4154]]},
 {id:'washington',ad:'Washington',hv:'KDCA',hdg:176,ucak:'dargovde',tod:'gun',hava:'0',ruz:[5,230],eg:.0524,tav:900,son:900,alt:'Potomac Nehri boyunca kıvrılarak alçalırsın. Piste son kilometrede dönülür.',yol:[[38.990,-77.200],[38.966,-77.155],[38.944,-77.122],[38.925,-77.104],[38.909,-77.080],[38.896,-77.063],[38.8845,-77.050],[38.874,-77.0415]]},
 {id:'rize',ad:'Rize-Artvin',hv:'LTFO',hdg:71,ucak:'turboprop',tod:'gun',hava:'yagmur',ruz:[8,340],tb:.3,eg:.0524,tav:700,son:2600,alt:'Yağmurda, denizin doldurulmasıyla yapılan piste iniş. Bir yanın dağ, bir yanın Karadeniz.',yol:[[41.200,40.650],[41.185,40.705],[41.172,40.755]]}];
/* aim: teker noktası {lat,lon} (radyan), hdg, el. Yumuşak yol: [lat, lon, yükseklik, başından uzaklık] */
function zorYol(T,aim){
  const D=Math.PI/180, R=6371000, ge=(d)=>[aim.lat-d*Math.cos(aim.hdg)/R,aim.lon-d*Math.sin(aim.hdg)/R/Math.cos(aim.lat)].map(v=>v/D), y=[...T.yol,ge(T.son),...(T.son>1400?[ge(T.son/2)]:[]),ge(0)].map(p=>[p[0],p[1],0]), o={yol:y,d:[]}, P=turYol(o); for (const p of P) p[2]=aim.el+Math.min(T.tav,(o.L-p[3])*T.eg); return {P,L:o.L};
}
/*ZOR_VERI_SON*/

/* F.zor={T,P,L,s,yan,...}: s yoldaki yer. Yaklaşma boyunca evre 'nav'dır (zorPilot), son düzlükte oyunun kendi 'final' evresi indirir. Hava, saat turda olduğu gibi geçici değişir (TUR.eski). */
const ZOR={elle:0,kapi:null,yuk:0,T:null}, zorVar=()=>!!(F&&F.zor), zorYolda=()=>zorVar()&&!F.ground&&!F.landed&&!F.over;
/* inilecek pist: yönü uyanların en uzunu */
function zorPist(a,T){
  const h=T.hdg*D2R, I=info(a); let en=null; if (I) for (const r of I.rws) for (const g of [1,-1]) { const y=g>0?r.hdg:wrap(r.hdg+Math.PI); if (Math.abs(wrap(y-h))>.2||en&&r.len<=en.len) continue; const o=g>0?r.A:r.B; en={I,r,g,hdg:y,o,u:V2.add([0,0],r.u,g),len:r.len,id:r.id[g>0?0:1],...frM(I.a,o)}; } if (en) return en;
  const r=a.rw; if (!r) return null; if (Math.abs(wrap(r.hdg-h))<.3) return {lat:r.lat,lon:r.lon,hdg:r.hdg,len:r.len,id:r.le}; const e=dest(r,r.hdg,r.len); return {lat:e.lat,lon:e.lon,hdg:wrap(r.hdg+Math.PI),len:r.len,id:r.he};
}
const zorVaris=a=>F.zor&&a===F.to?zorPist(a,F.zor.T):null;
/* setPlan sonunda: yol, bulunan pistin gerçek yerine göre yeniden çizilir */
function zorPlan(){ const R=F.zor, p=F.plan; if (!R||!p) return; p.egim=R.T.eg; Object.assign(R,zorYol(R.T,p)); ZOR.kt=0; }
const zorListe=()=>ZORLAR.map(T=>{ const P=PLANES.find(p=>p.id===T.ucak); return `<article class="zi"><b>${esc(T.ad)}</b><p>${esc(T.alt)}</p><small>${esc(P.name)}</small><div><button data-z="${T.id}" data-e="0">Otopilot göstersin</button><button data-z="${T.id}" data-e="1">Ben ineceğim</button></div></article>`; }).join('');
function turSekme(m){ ZOR.mod=m; for (const b of $('turT').children) b.setAttribute('aria-selected',b.dataset.m===m); const z=m==='zor', G=m==='gorev'; $('turP').textContent=G?'Amacı olan kısa uçuşlar. Önce otopilotu izleyebilir, sonra kendin deneyebilirsin.':z?'Son birkaç dakikadan başlarsın. Önce otopilotu izleyebilir, sonra istediğin kadar deneyebilirsin.':'Rehber anlatır, otopilot gezdirir. İstediğin an kumandayı alabilirsin.'; if (m==='dunya') dtCiz(); else if (G) $('turlarL').innerHTML=kgListeB+balListe()+gorListe()+gemListe()+akrListe(); else if (z) $('turlarL').innerHTML=zorListe(); else turListe(); $('turlarL').scrollTop=0; }
async function zorBasla(id,elle){
  const T=ZORLAR.find(t=>t.id===id), a=T&&byCode.get(T.hv), P=T&&PLANES.find(p=>p.id===T.ucak); if (busy||!ready||!a) return; if (F) goHome();
  closeSheets(); SES.n1=0; sesAc(); if (opt.ctl==='egim') egimIste(); TUR.eski={tod:opt.tod,hava:opt.hava}; opt.tod=T.tod; opt.hava=T.hava; ZOR.elle=elle?1:0;
  const D=Math.PI/180, p=T.yol[0], q=T.yol[1], n={lat:p[0]*D,lon:p[1]*D}, me=F; try { await startFlight(a,null,P,'hava',{lat:n.lat,lon:n.lon,hdg:course(n,{lat:q[0]*D,lon:q[1]*D}),gs:0,alt:a.el+T.tav,v:P.vr*1.15,thr:.4},T); } catch (e) { console.error(e); } if (F===me||!F) turSil();
}
/* startFlight içinden, uçuş kurulunca */
function zorKur(T){ F.zor={T,P:[],L:1,s:0,yan:0,t:0}; F.to=F.from; F.free=false; F.auto=true; $('pF').textContent=T.ad; zorYerlestir(); if (ZOR.elle) setAuto(false); paintHud(); toast(ZOR.elle?`Kumanda sende. ${T.ad}: kapılardan geç, piste in`:`${T.ad} inişini otopilot gösteriyor. İstediğin an kumandayı al`,4500); }
/* uçağı yolun başına koyar */
function zorYerlestir(){
  const R=F.zor; F.phase='nav'; F.go=F.pas=0; setPlan(); const n=zorNokta(0); Object.assign(R,{s:0,yan:0,t:0,deg:null}); Object.assign(F,{lat:n.lat,lon:n.lon,hdg:n.hdg,alt:n.alt+F.b.ground,v:Math.max(F.plan.vapp*1.12,F.P.vr*1.12),roll:0,gam:0,vs:0,pit:0,warp:1,flare:false,gNow:undefined,rzc:null,total:R.L,left:R.L,gp:1,gc:1}); $('pT').textContent=F.plan.id?'Pist '+F.plan.id:F.to.code; view.hdg=F.hdg; nearT=0; if (!F.auto) { F.thr=clamp((F.v-F.P.vr*.95)/(F.P.max-F.P.vr*.95),.05,1); paintThr(); }
}
function zorSar(s){ const me=F, R=F.zor; if (R.sar) return; R.sar=1; $('fade').style.opacity=1; setTimeout(()=>{ if (F===me&&!F.over&&!F.ground) { zorYerlestir(); toast(s,3500); } R.sar=0; setTimeout(()=>{ $('fade').style.opacity=0; },500); },380); }
const zorNokta=s=>turNokta({P:F.zor.P,L:F.zor.L},s);
/* yoldaki en yakın yer; geriye gitmez */
function zorIlerle(){ const R=F.zor; let e=1e12, s=R.s; for (const p of R.P) { if (p[3]<R.s-200||p[3]>R.s+3000) continue; const x=(p[1]-F.lon)*Math.cos(p[0]), y=p[0]-F.lat, d=x*x+y*y; if (d<e) { e=d; s=p[3]; } } R.yan=Math.sqrt(e)*RE; if (R.yan<2500) R.s=Math.max(R.s,s); }
function zorPilot(dt,o){
  const P=F.P, R=F.zor, pl=F.plan, v=Math.max(F.v,8), kal=R.L-R.s; if (R.sar) return o; if (F.go||R.yan>1500||Math.abs(wrap(zorNokta(R.s).hdg-F.hdg))>1.9) { zorSar('Otopilot yaklaşmaya baştan başlıyor'); return o; }
  if (kal<Math.min(R.T.son*.9,Math.max(700,v*16))) F.phase='final';
  const n=zorNokta(R.s+v*5+40), lim=Math.min(P.bank,30)*D2R, e=wrap(rzBas(course(F,n))-F.hdg); o.roll=clamp(e*1.9,-lim,lim); F.left=kal; o.v=Math.min(P.cruise,Math.sqrt(pl.vapp**2+2*.4*Math.max(0,kal-5500)));
  const h=zorNokta(R.s+v*2).alt+F.b.ground, vs=clamp((h-F.alt)*.25-(zorNokta(R.s).alt-zorNokta(R.s+v).alt),-v*Math.max(.115,R.T.eg*1.5),P.climb); o.gam=Math.asin(clamp(vs/v,-.25,.3)); return o;
}
/* elle uçarken gösterge: 6 saniye sonraki yerin yoldan sapması */
function zorIls(){ const R=F.zor, v=F.v, p=dest(F,F.hdg,v*6), n=zorNokta(R.s+v*6), d=dist(p,n), cr=d*Math.sin(wrap(course(n,p)-n.hdg)), u=zorNokta(R.s+v*3), al=R.L-R.s; return {x:clamp(-cr/(60+al*.03),-1,1),y:clamp((u.alt+F.b.ground-F.alt-F.vs*3)/(14+al*.014),-1,1),al,id:F.plan.id||'',d:F.plan}; }
/* ---- yol kapıları: yalnız elle uçarken sıradaki dört kapı ---- */
function zorKapi(){
  const R=F.zor, on=zorYolda()&&!F.auto&&R.P.length; if (!on) { if (ZOR.kapi) ZOR.kapi.show=false; return; } if (!ZOR.kapi) ZOR.kapi=scene.primitives.add(new C.PolylineCollection()); ZOR.kapi.show=true; const ar=clamp(F.P.vr*9,300,700), k=Math.ceil((R.s+80)/ar); if (ZOR.kt===k+1) return; ZOR.kt=k+1; ZOR.kapi.removeAll();
  for (let i=0;i<5;i++) { const s=(k+i)*ar; if (s>R.L-450) break; const n=zorNokta(s), w=clamp(F.P.len*1.1,18,60), h=w*.6, c=n.alt+F.b.ground+hOff(n), Y=[[-1,-1],[1,-1],[1,1],[-1,1],[-1,-1]].map(([x,y])=>v3(dest(n,n.hdg+Math.PI/2,x*w),c+y*h)); ZOR.kapi.add({positions:Y,width:i?3:6,material:C.Material.fromType('Color',{color:C.Color.fromCssColorString(i?'#ffffffb0':'#ffd24a')})}); }
}
function zorTick(dt){
  const R=F&&F.zor; if (!R) return; if ((R.t-=dt)<0&&!F.ground) { R.t=.2; zorIlerle(); } zorKapi();
  if (F.landed&&!R.deg) { const p=F.plan, d=dist(p,F), b=wrap(course(p,F)-p.hdg), al=d*Math.cos(b)+p.esik, cr=Math.abs(d*Math.sin(b)); R.deg={al,cr,pist:al>-30&&al<p.len+30&&cr<(p.r?p.r.w/2+4:30),elle:!F.auto}; }
  if (F.landed&&F.ground&&!F.belly&&!F.over&&F.v<(F.P.vr>45?14:7)) zorBitti();
  else if (!F.auto&&!F.ground&&!F.over&&R.L-R.s<60&&!R.uz) { R.uz=1; toast('Pisti geçiyorsan pas geç, yeniden dene',3500); }
}
function zorBitti(k){
  const me=F, R=F.zor, T=R.T, d=R.deg; F.over=true; F.paused=true; if (ZOR.kapi) ZOR.kapi.show=false; const iy=!k&&d&&d.pist;
  card(k===1?'Yere çarptın':k===2?'Gövde üstü indin':!iy?'Pist dışına indin':d.elle?`${T.ad} inişini yaptın`:`${T.ad} inişi böyle yapılır`,k===1?'Olur, burası gerçekten zor. Otopilotu bir kez izlemek işe yarar.':k===2?'İnmeden önce Teker düğmesine bas.':iy?F.to.name:'Kapıları ve ekrandaki iniş göstergesini izle.',
    iy?[['İniş',F.sink<1.5?'Tereyağı gibi':F.sink<3?'Yumuşak':'Sert'],['Pistin başından',n0(Math.max(0,d.al))+' m'],['Orta çizgiden',n0(d.cr)+' m']]:[],
    [[d&&d.elle||k||ZOR.elle?'Yeniden dene':'Şimdi ben ineceğim',()=>zorBasla(T.id,1)],[d&&!d.elle&&!k?'Yeniden izle':'Otopilot göstersin',()=>zorBasla(T.id,0)],['Başka iniş seç',()=>{ goHome(); openSheet('turlar'); TUR.ac=performance.now(); turSekme('zor'); }],['Ana ekran',goHome]]);
}
function zorSil(){ if (ZOR.kapi) { scene.primitives.remove(ZOR.kapi); ZOR.kapi=null; } ZOR.kt=0; if (F) F.zor=null; }
