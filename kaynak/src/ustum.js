/* ---------- üstümden geçen uçak: telefonu gökyüzüne tutup hangi uçak olduğunu görme, istersen ona binme ----------
   Oyuncunun yeri yalnız bu sayfada, bellekte durur; kaynağa 0,1 dereceye (≈5 km) yuvarlanmış hali sorulur, yön ve uzaklık burada hesaplanır.
   Pusula ve eğim deviceorientation'dan gelir. Sensör yoksa (bilgisayar) ya da izin verilmezse gökyüzü sürüklenerek gezilir. Canlı uçaklar gecikmesizdir: son bilinen yerden hızı ve yönüyle şu ana yürütülür. */
const UST={yer:null,ad:'',T:[],t:0,L:[],sec:null,kilit:0,yuk:0,son:-1e9,bas:0,dur:1,hata:'',no:0,raf:0,sen:0,alf:null,mut:0,duz:0,az:0,el:.5,X:null,H:null,sap:0,kart:'',yt:0,rt:0,ac:0}, UST_EN=75e3, UST_SURE=4*60e3;
const UST_YON=['kuzeyde','kuzeydoğuda','doğuda','güneydoğuda','güneyde','güneybatıda','batıda','kuzeybatıda'], ustYon=a=>UST_YON[Math.round(((a*R2D)%360+360)%360/45)%8];
/* manyetik kuzeyin gerçek kuzeyden sapması (radyan, doğu artı): IGRF-13'ün ilk dört derecesi, 1-2 derece şaşar */
function ustSapma(lat,lon){
  const G=[[1,0,-29404.8,0],[1,1,-1450.9,4652.5],[2,0,-2499.6,0],[2,1,2982,-2991.6],[2,2,1677,-734.6],[3,0,1363.2,0],[3,1,-2381.2,-82.1],[3,2,1236.2,241.9],[3,3,525.7,-543.4],[4,0,903,0],[4,1,809.5,281.9],[4,2,86.3,-158.4],[4,3,-309.4,199.7],[4,4,48,-349.7]];
  const c=Math.sin(lat), s=Math.max(1e-6,Math.cos(lat)), V=(lat,lon)=>{ const c=Math.sin(lat), s=Math.cos(lat), P={'0,0':1}; for (let n=1;n<5;n++) for (let m=0;m<=n;m++) P[n+','+m]=n===m?(n===1?s:s*Math.sqrt((2*n-1)/(2*n))*P[(n-1)+','+(m-1)]):((2*n-1)*c*P[(n-1)+','+m]-Math.sqrt((n-1)**2-m*m)*(P[(n-2)+','+m]||0))/Math.sqrt(n*n-m*m); return G.reduce((t,[n,m,g,h])=>t+P[n+','+m]*(g*Math.cos(m*lon)+h*Math.sin(m*lon)),0); }, e=1e-4;
  const X=-(V(lat+e,lon)-V(lat-e,lon))/(2*e), Y=-(V(lat,lon+e)-V(lat,lon-e))/(2*e)/s; return Math.atan2(Y,X);
}
/* ---- telefonun duruşu: ekranın sağı (x), üstü (y) ve arka kameranın baktığı yön (b), doğu-kuzey-yukarı eksenlerinde ---- */
function ustDurus(alf,bet,gam,ek){
  const a=alf, b=bet, g=gam, cA=Math.cos(a), sA=Math.sin(a), cB=Math.cos(b), sB=Math.sin(b), cG=Math.cos(g), sG=Math.sin(g);
  const x=[cA*cG-sA*sB*sG,sA*cG+cA*sB*sG,-cB*sG], y=[-sA*cB,cA*cB,sB], z=[cA*sG+sA*sB*cG,sA*sG-cA*sB*cG,cB*cG], c=Math.cos(ek), s=Math.sin(ek);
  return {x:x.map((v,i)=>v*c+y[i]*s),y:y.map((v,i)=>y[i]*c-x[i]*s),b:z.map(v=>-v)};
}
const ustBak=(az,el)=>{ const b=[Math.sin(az)*Math.cos(el),Math.cos(az)*Math.cos(el),Math.sin(el)], x=[Math.cos(az),-Math.sin(az),0]; return {x,y:[-Math.sin(az)*Math.sin(el),-Math.cos(az)*Math.sin(el),Math.cos(el)],b}; };
function ustOlay(e){
  if (e.beta==null||e.gamma==null||e.alpha==null) return; const h=e.webkitCompassHeading, mut=e.type==='deviceorientationabsolute'||e.absolute===true; if (UST.mut&&!mut) return; if (mut) UST.mut=1;
  const a=e.alpha*D2R, b=e.beta*D2R;
  if (Number.isFinite(h)) { /* iOS: alpha rastgele bir yönden sayar; pusulayla, telefon dik değilken ayarlanır */ const f=wrap(-h*D2R-a); if (UST.alf===null) UST.alf=f; else if (Math.abs(b)<62*D2R) UST.alf=wrap(UST.alf+wrap(f-UST.alf)*.06); UST.ks=e.webkitCompassAccuracy; }
  else if (UST.alf===null) { if (!mut) return; UST.alf=0; }
  const ek=((screen.orientation&&screen.orientation.angle)??window.orientation??0)*D2R; UST.H=ustDurus(a+UST.alf-UST.sap-UST.duz,b,e.gamma*D2R,-ek); UST.sen=performance.now();
}
function ustSensor(){   // dokunma anında çağrılır: iOS izni ancak böyle sorar
  const ac=()=>{ if (UST.dinle) return; UST.dinle=1; addEventListener('ondeviceorientationabsolute' in window?'deviceorientationabsolute':'deviceorientation',ustOlay); };
  try { if (window.DeviceOrientationEvent&&typeof DeviceOrientationEvent.requestPermission==='function') { DeviceOrientationEvent.requestPermission().then(r=>{ if (r==='granted') ac(); }).catch(()=>{}); return; } } catch {} ac();
}
const ustSen=()=>UST.sen>0&&performance.now()-UST.sen<1500;
/* ---- uçakların o anki yeri ---- */
function ustKonum(a,t=performance.now()){ const s=clamp((t-a.t)/1e3,0,90), p=dest(a,a.y,a.v*s), d=Math.max(1,dist(UST.yer,p)), h=a.h+a.vs*Math.min(s,30)-UST.yer.h; return {az:course(UST.yer,p),el:Math.atan2(h-d*d/(2*RE),d),d,h:h+UST.yer.h}; }
const ustDog=p=>[Math.sin(p.az)*Math.cos(p.el),Math.cos(p.az)*Math.cos(p.el),Math.sin(p.el)], ustIc=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
function ustSirala(){ UST.L=UST.T.map(a=>({a,p:ustKonum(a)})).filter(q=>q.p.d<UST_EN&&q.p.el>.035&&q.a.v>25).sort((x,y)=>y.p.el-x.p.el).slice(0,30); }
/* ---- sorgu: açıkken 20 sn'de bir, en çok 4 dakika; hak azaldıkça seyrekleşir ---- */
const ustAra=()=>!araVar()?6e4:UCK.gk<200||UCK.sk<60?45e3:2e4, ustAz=()=>araVar()&&(UCK.gk<60||UCK.sk<25);
async function ustSor(){
  const t=performance.now(); if (UST.yuk||!UST.yer||UST.dur||document.hidden||t-UST.son<ustAra()||t-GER.son<uckAra()) return; if (UST.t&&(t-UST.bas>UST_SURE||ustAz())) { UST.dur=1; ustKart(); return; }
  UST.yuk=1; UST.son=GER.son=t; const no=UST.no;
  try { if (uckDur()) throw new Error('hak'); const y=v=>(Math.round(v*R2D*10)/10).toFixed(1), {j,t:ta}=await uckIste(`point/${y(UST.yer.lat)}/${y(UST.yer.lon)}/46`,!UST.t); if (no!==UST.no) return; UST.T=rdrCevir(j,ta,200); UST.t=ta; UST.hata=''; ustSirala(); if (!UST.L.some(q=>q.a.id===UST.sec)) ustSec(UST.L[0]&&UST.L[0].a.id,1); ustKart(); }
  catch (x) { if (no!==UST.no) return; console.warn('ustum',x.message); if (x.message==='erken') UST.son=t-ustAra()+3e3; else { UST.hata=x.message; if (x.message==='hak') UST.dur=1; ustKart(); } } finally { UST.yuk=0; }
}
function ustSec(id,kilit){ UST.sec=id||null; UST.kilit=kilit?1:0; UST.rt=performance.now(); }
/* seçili uçağın rotası; yalnız bakış üstünde durunca aranır */
function ustRota(){
  const q=UST.L.find(q=>q.a.id===UST.sec); if (!q||!/^[A-Z]{3}\d[A-Z0-9]*$/.test(q.a.ad)||GER.rota.has(q.a.ad)||UST.rota===q.a.ad||performance.now()-UST.rt<700) return; const ad=UST.rota=q.a.ad;
  gerRotalar(ad.slice(0,3),[ad]).catch(()=>{ GER.rota.set(ad,null); setTimeout(()=>GER.rota.delete(ad),2e4); }).finally(()=>{ UST.rota=''; ustKart(); });
}
const ustTarif=p=>`${p.el>1.2?'Neredeyse tam tepende':`${ustYon(p.az)[0].toLocaleUpperCase('tr')+ustYon(p.az).slice(1)}, ufkun ${Math.round(p.el*R2D)}° üstünde`}, ${km(p.d)} uzakta`;
function ustKart(){
  if ($('ustumS').hidden||!UST.yer) return; const q=UST.L.find(q=>q.a.id===UST.sec), K=$('ustK'); let s='';
  if (q) { const a=q.a, kod=/^[A-Z]{3}\d[A-Z0-9]*$/.test(a.ad), R=kod?GER.rota.get(a.ad):null, w=R&&gerAyak(a,R,3e4), P=PLANES.find(p=>p.id===(GER_KARGO.test(a.ad)?'kargo':trTip(a)));
    s=`<h3>${w?`${esc(telSehir(w[0]))} – ${esc(telSehir(w[1]))}`:esc(a.ad||'Kodu bilinmiyor')}</h3><p id="ustT">${ustTarif(q.p)}</p><p>${[w&&a.ad,P.name,`${n0(opt.unit==='kt'?q.p.h/.3048:q.p.h)} ${opt.unit==='kt'?'ft':'m'} yüksekte`,w&&`${eta(gerSure({a,B:w[1]}))} kaldı`].filter(Boolean).map(esc).join(', ')}</p>`+
      (w?a.h>1500?'<div class="ub"><button class="big" data-b="y">Yolcu ol</button><button class="big ik" data-b="p">Pilot ol</button></div>':'<p>Çok alçakta. Biraz yükselince binebilirsin.</p>':kod&&R===undefined?'<p>Nereye gittiğine bakılıyor…</p>':'<p>Nereye gittiği bilinmiyor, bu yüzden binilemiyor.</p>'); }
  else s=UST.hata?gerHata({message:UST.hata}):UST.t?'<h3>Şu an görünen uçak yok</h3><p>Çevrende uçak olmayabilir ya da yakında gönüllü alıcı yoktur. Ekran açıkken aramayı sürdürüyoruz.</p>':'<p>Gökyüzüne bakılıyor…</p>';
  if (UST.dur&&UST.t) s+=`<p>${UST.hata==='hak'||ustAz()?'Ücretsiz sorgu hakkı azaldı, uçakların yeri artık tahmini.':'Uçakların yeri artık yenilenmiyor.'}</p><button class="gy" data-t="1">Yeniden bak</button>`;
  const D=UST.L.filter(q=>q.a.id!==UST.sec).slice(0,12); if (D.length) s+='<h4>Çevrendeki diğer uçaklar</h4>'+D.map(q=>`<button class="us" data-u="${esc(q.a.id)}"><b>${esc(q.a.ad||'Kodsuz')}</b><span>${ustTarif(q.p)}</span></button>`).join('');
  if (s!==UST.kart) { UST.kart=s; K.innerHTML=s; }
}
/* ---- gökyüzü çizimi ---- */
function ustCiz(){
  UST.raf=0; if ($('ustumS').hidden) { ustKapat(); return; } UST.raf=requestAnimationFrame(ustCiz); if (!UST.yer) return; ustSor(); ustRota();
  const c=$('ustC'), r=Math.min(2,devicePixelRatio||1), w=c.clientWidth, h=c.clientHeight; if (!w||!h) return; if (c.width!==Math.round(w*r)||c.height!==Math.round(h*r)) { c.width=Math.round(w*r); c.height=Math.round(h*r); }
  const t=performance.now(), sen=ustSen(); if (t-UST.yt>1000) { UST.yt=t; ustSirala(); const q=UST.L.find(q=>q.a.id===UST.sec), e=$('ustT'); if (q&&e) e.textContent=ustTarif(q.p); if (UST.sec&&!q&&UST.t) { ustSec(UST.L[0]&&UST.L[0].a.id,1); ustKart(); } ustIpucu(sen); }
  if (!sen&&UST.kilit&&!UST.tut) { const q=UST.L.find(q=>q.a.id===UST.sec); if (q) { const p=ustKonum(q.a); UST.az=wrap(UST.az+wrap(p.az-UST.az)*.12); UST.el+=(clamp(p.el,.12,1.5)-UST.el)*.12; } }
  let B=sen?UST.H:ustBak(UST.az,UST.el); if (sen&&UST.X) { const k=.25, m=(a,b)=>a.map((v,i)=>v+(b[i]-v)*k), n=v=>{ const l=Math.hypot(...v)||1; return v.map(q=>q/l); }, b=n(m(UST.X.b,B.b)), y0=m(UST.X.y,B.y), y=n(y0.map((v,i)=>v-ustIc(y0,b)*b[i])); B={b,y,x:[b[1]*y[2]-b[2]*y[1],b[2]*y[0]-b[0]*y[2],b[0]*y[1]-b[1]*y[0]]}; } UST.X=B; if (sen) { UST.az=Math.atan2(B.b[0],B.b[1]); UST.el=Math.asin(clamp(B.b[2],-1,1)); }
  const x=c.getContext('2d'), f=Math.min(w,h*1.25)/2/Math.tan(.56), pr=d=>{ const z=ustIc(d,B.b); return [w/2+ustIc(d,B.x)/z*f,h/2-ustIc(d,B.y)/z*f,z]; };
  const G=gunesYon(Date.now()), la=UST.yer.lat, lo=UST.yer.lon, ge=G[0]*Math.cos(la)*Math.cos(lo)+G[1]*Math.cos(la)*Math.sin(lo)+G[2]*Math.sin(la), gn=smooth(-.14,.12,ge), rk=(a,b)=>`rgb(${a.map((v,i)=>Math.round(lerp(v,b[i],gn))).join()})`;
  x.setTransform(r,0,0,r,0,0); x.fillStyle=rk([8,18,38],[62,132,190]); x.fillRect(0,0,w,h);
  const rol=Math.atan2(B.x[2],B.y[2]), el=Math.asin(clamp(B.b[2],-1,1)), hy=clamp(Math.tan(clamp(el,-1.5,1.5))*f,-4e3,4e3), R=w+h; x.save(); x.translate(w/2,h/2); x.rotate(rol); const g=x.createLinearGradient(0,hy,0,hy-f*1.5); g.addColorStop(0,rk([38,62,92],[186,219,238])); g.addColorStop(1,rk([8,18,38],[62,132,190])); x.fillStyle=g; x.fillRect(-R,hy-f*1.5,2*R,f*1.5); x.fillStyle=rk([10,18,24],[58,84,72]); x.fillRect(-R,hy,2*R,R*8); x.restore();
  x.strokeStyle='#ffffff30'; x.lineWidth=1; for (const e of [30,60]) { x.beginPath(); let on=0; for (let a=0;a<=360;a+=5) { const p=pr(ustDog({az:a*D2R,el:e*D2R})); if (p[2]<.15) { on=0; continue; } on?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1]); on=1; } x.stroke(); }
  const yz=(s,X,Y,px,k,q=600)=>{ x.font=`${q} ${px}px ${UST.yazi||(UST.yazi=getComputedStyle(document.body).fontFamily)}`; x.textAlign='center'; x.textBaseline='middle'; x.lineWidth=3; x.strokeStyle='#0a1c2ab0'; x.strokeText(s,X,Y); x.fillStyle=k; x.fillText(s,X,Y); };
  ['Kuzey','KD','Doğu','GD','Güney','GB','Batı','KB'].forEach((s,i)=>{ const p=pr(ustDog({az:i*Math.PI/4,el:.03})); if (p[2]>.15&&p[0]>-30&&p[0]<w+30) yz(s,p[0],p[1],i%2?14:17,i?'#ffffff':'#ffd9a0'); });
  let en=null, ea=.24, sp=null; const D=UST.L.map(q=>{ const p=ustKonum(q.a,t), d=ustDog(p), s=pr(d), ac=Math.acos(clamp(s[2],-1,1)); q.s=s; if (ac<ea) { ea=ac; en=q; } if (q.a.id===UST.sec) sp={q,s,ac,d}; return {q,p,s,d}; });
  if (UST.kilit&&sp&&sen&&sp.ac<.1) UST.kilit=0; if (en&&!UST.kilit&&!UST.tut&&en.a.id!==UST.sec&&(!sp||sp.ac>ea+.03)) { ustSec(en.a.id,0); ustKart(); }
  const ku=[]; for (const {q,p,s,d} of D.reverse()) { if (s[2]<.2||s[0]<-40||s[0]>w+40||s[1]<-40||s[1]>h+40) continue; const n=pr(ustDog(ustKonum({...q.a,t:q.a.t-15e3},t))), sc=q.a.id===UST.sec, b=clamp(2.1e5/p.d,9,24)*(sc?1.25:1);
    x.save(); x.translate(s[0],s[1]); x.rotate(Math.atan2(n[1]-s[1],n[0]-s[0])+Math.PI/2); x.scale(b/1.5,b/1.5); x.beginPath(); for (const [u,v] of [[0,-1.5],[.2,-.9],[.24,-.4],[1.45,.4],[1.45,.65],[.24,.3],[.17,1],[.55,1.35],[.55,1.5],[0,1.35],[-.55,1.5],[-.55,1.35],[-.17,1],[-.24,.3],[-1.45,.65],[-1.45,.4],[-.24,-.4],[-.2,-.9]]) x.lineTo(u,v); x.closePath(); x.lineWidth=.16; x.strokeStyle='#0a1c2a90'; x.stroke(); x.fillStyle=sc?'#ffd24a':'#fff'; x.fill(); x.restore();
    const ly=s[1]+b+13; if (sc||!ku.some(k=>Math.abs(k[0]-s[0])<74&&Math.abs(k[1]-ly)<18)) { ku.push([s[0],ly]); yz(q.a.ad||'?',s[0],ly,sc?16:14,sc?'#ffe08a':'#fff'); } }
  x.strokeStyle='#ffffffc0'; x.lineWidth=2; x.beginPath(); x.arc(w/2,h/2,58,0,7); x.stroke();
  /* seçili uçak görünmüyorsa ona doğru ok */
  if (sp&&(sp.s[2]<.2||sp.s[0]<10||sp.s[0]>w-10||sp.s[1]<10||sp.s[1]>h-10)) { const a=Math.atan2(-ustIc(sp.d,B.y),ustIc(sp.d,B.x)), o=70; x.save(); x.translate(w/2,h/2); x.rotate(a); x.fillStyle='#ffd24a'; x.strokeStyle='#0a1c2a90'; x.lineWidth=2; x.beginPath(); x.moveTo(o+26,0); x.lineTo(o,-15); x.lineTo(o+7,0); x.lineTo(o,15); x.closePath(); x.stroke(); x.fill(); x.restore(); yz(sp.q.a.ad||'?',w/2,h/2,15,'#ffe08a'); }
  c.setAttribute('aria-label',`Gökyüzü, ${ustYon(UST.az)}, ${UST.L.length} uçak`);
}
function ustIpucu(sen){ const s=UST.hx||(sen?UST.ks>30||UST.ks<0?'Pusula kararsız. Telefonu havada 8 çizerek döndür.':UST.kilit&&UST.sec?'Oku izle, uçağı daireye getir.':'Kayık duruyorsa gökyüzünü sürükleyip uçağın üstüne getir.':'Gökyüzünü sürükleyerek çevrene bak.'); const e=$('ustI'); if (e.textContent!==s) e.textContent=s; }
/* ---- açma, konum, kapatma ---- */
function ustAc(){ if (UST.yer) ustSensor(); $('gercekS').hidden=true; openSheet('ustumS'); UST.ac=performance.now(); ustGir(UST.yer?'':'ilk'); }
function ustGir(k,not){ const g=!!k; $('ustG').hidden=!g; $('ustO').hidden=g; if (g) { $('ustN').value=''; $('ustR').innerHTML=''; $('ustH').textContent=not||''; } else { UST.kart=''; UST.bas=performance.now(); UST.dur=0; UST.son=-1e9; ustSirala(); ustKart(); ustIpucu(ustSen()); if (!UST.raf) UST.raf=requestAnimationFrame(ustCiz); ustDunya(false); } }
/* telefonda bu ekran dünyayı tamamen örter: arkada çizilmez, gökyüzü akıcı döner */
function ustDunya(v){ if (DOKUNMA&&typeof W!=='undefined'&&W) W.useDefaultRenderLoop=v; }
function ustYer(lat,lon,h,ad){ UST.no++; Object.assign(UST,{yer:{lat,lon,h:h||0},ad:ad||'',T:[],L:[],t:0,sec:null,kilit:0,hata:'',yuk:0,sap:ustSapma(lat,lon)}); $('ustY').textContent=ad?`${ad} çevresi`:'Bulunduğun yer'; ustGir(''); }
function ustKonumAl(){
  ustSensor(); if (!navigator.geolocation) { ustGir('ilk','Bu tarayıcı konum vermiyor. Aşağıya yakınındaki bir havaalanını yaz.'); return; } const b=$('ustB'); b.disabled=true; b.textContent='Konum bekleniyor…'; const son=()=>{ b.disabled=false; b.textContent='Gökyüzüne bak'; };
  navigator.geolocation.getCurrentPosition(p=>{ son(); if ($('ustumS').hidden) return; const c=p.coords; ustYer(c.latitude*D2R,c.longitude*D2R,c.altitude>0&&c.altitude<6e3?c.altitude:0); if (c.accuracy>3e3) toast('Konum yaklaşık geldi, uçakların yönü biraz kayabilir',4200); },
    e=>{ son(); if ($('ustumS').hidden) return; ustGir('ilk',e.code===1?'Konum izni verilmedi. Telefonun ayarlarından izin verebilir ya da aşağıya yakınındaki bir havaalanını yazabilirsin.':'Konum bulunamadı. Yeniden dene ya da yakınındaki bir havaalanını yaz.'); },{enableHighAccuracy:true,timeout:15e3,maximumAge:12e4});
}
function ustKapat(){ UST.dur=1; ustDunya(true); if (UST.raf) cancelAnimationFrame(UST.raf); UST.raf=0; if (UST.dinle) { removeEventListener('deviceorientationabsolute',ustOlay); removeEventListener('deviceorientation',ustOlay); UST.dinle=0; } UST.sen=0; UST.X=null; UST.alf=null; UST.mut=0; const c=$('ustC'); c.width=c.height=1; }
function ustBin(yol){ const q=UST.L.find(q=>q.a.id===UST.sec), R=q&&GER.rota.get(q.a.ad), w=R&&gerAyak(q.a,R,3e4); if (!w) return; const s=gerSatir(q.a,w,{T:UST.T,t:UST.t}), go=()=>gerBasla(s); $('ustumS').hidden=true; ustKapat(); yol?yolUc(s.P,go):go(); }
function ustOlaylar(){
  $('bUstum').onclick=ustAc; $('ustB').onclick=ustKonumAl; $('ustD').onclick=()=>ustGir('ilk');
  $('ustF').onsubmit=e=>{ e.preventDefault(); const b=$('ustR').firstElementChild; if (b&&b.dataset.h) b.click(); };
  $('ustN').oninput=()=>{ const s=$('ustN').value.trim(), L=s?findAir(s).filter(a=>KUL_TIP[a.t]).slice(0,6):[]; $('ustR').innerHTML=L.map(a=>`<button data-h="${a.i}"><b>${esc(telSehir(a)||a.name)}</b><span>${esc(a.code)}, ${esc(country(a.cc))}</span></button>`).join('')||(s?'<p>Eşleşen havaalanı yok.</p>':''); };
  $('ustR').onclick=e=>{ const b=e.target.closest('button'); if (!b) return; ustSensor(); const a=AIR[+b.dataset.h]; $('ustN').blur(); ustYer(a.lat,a.lon,0,telSehir(a)||a.name); };
  $('ustK').onclick=e=>{ const b=e.target.closest('button'); if (!b||performance.now()-UST.ac<450) return; const d=b.dataset; if (d.b) ustBin(d.b==='y'); else if (d.t) { if (!UST.dinle) ustSensor(); UST.hata=''; ustGir(''); } else if (d.u) { ustSec(d.u,1); ustKart(); $('ustK').scrollTop=0; } };
  const c=$('ustC'); let o=null; c.onpointerdown=e=>{ o={x:e.clientX,y:e.clientY,m:0,id:e.pointerId}; try { c.setPointerCapture(e.pointerId); } catch {} };
  c.onpointermove=e=>{ if (!o||e.pointerId!==o.id) return; const dx=e.clientX-o.x, dy=e.clientY-o.y; o.m+=Math.hypot(dx,dy); if (o.m<6) return; o.x=e.clientX; o.y=e.clientY; UST.tut=1; const k=1.12/Math.min(c.clientWidth,c.clientHeight*1.25); if (ustSen()) UST.duz=wrap(UST.duz-dx*k/Math.max(.35,Math.cos(UST.el))); else { UST.az=wrap(UST.az-dx*k/Math.max(.35,Math.cos(UST.el))); UST.el=clamp(UST.el+dy*k,-.1,1.55); UST.kilit=0; } };
  c.onpointerup=c.onpointercancel=e=>{ if (!o||e.pointerId!==o.id) return; const r=c.getBoundingClientRect(), X=e.clientX-r.left, Y=e.clientY-r.top; if (o.m<8&&e.type==='pointerup') { let en=null, d=44; for (const q of UST.L) if (q.s&&q.s[2]>.2) { const u=Math.hypot(q.s[0]-X,q.s[1]-Y); if (u<d) { d=u; en=q; } } if (en) { ustSec(en.a.id,1); ustKart(); $('ustK').scrollTop=0; } } o=null; UST.tut=0; };
}
