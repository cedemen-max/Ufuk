/* ---------- gerçek radar: yağış (RainViewer) ve canlı uçak trafiği (adsb.lol, yedeği AvioADSB) ----------
   Yağış yalnız uçaktaki ekranlar görünürken istenir, trafik uçuş boyunca (gökyüzündeki uçaklar için, trafik.js). Yağış: uçağın çevresinden tek 512'lik görüntü, 10 dakikada bir yenilenir.
   Trafik: günlük hak az olduğundan (aşağıda) 60 sn, yedek kaynakta 90 sn arayla (hızlı zamanda 60, çevre boşsa 180) sorulur, arada uçaklar hız ve yönleriyle yürütülür. Yalnız oyundaki uçağın yeri gönderilir. */
const RDR={zaman:0,yol:null,mt:-1e9,g:null,yuk:0,son:-1e9,hata:0,trf:null,tt:-1e9,tl:null,dur:0,tyuk:0,thata:0,oyun:[],no:0};
/* kaynağın rengi (15 dBZ ve üstü) -> dört kademe: yeşil, sarı, kırmızı, mor. 15'in altı ekranda çok soluk */
const RDR_R=[[15,'88ddee'],[20,'00a3e0'],[25,'0077aa'],[30,'005588'],[34,'004768'],[35,'ffee00'],[40,'ffaa00'],[45,'ff4400'],[50,'c10000'],[54,'5d0000'],[55,'ffaaff'],[60,'ff77ff'],[65,'ffffff']].map(([d,h])=>[d,kHex('#'+h)]);
const rdrRenk=d=>d>=50?[214,60,200]:d>=40?[232,46,40]:d>=30?[240,214,40]:d>=20?[34,190,70]:[18,112,48];
const RDR_ONB=new Map();
function rdrDbz(r,g,b){ const k=r<<16|g<<8|b; let d=RDR_ONB.get(k); if (d===undefined) { let en=1e9; for (const [v,c] of RDR_R) { const q=(c[0]-r)**2+(c[1]-g)**2+(c[2]-b)**2; if (q<en) { en=q; d=v; } } RDR_ONB.set(k,d); } return d; }
const rdrMenzil=(km,kt)=>[10,20,40,80,160].find(r=>km<r*.9&&(!kt||r<=80))||(kt?80:160);   // ekranın gösterdiği yarıçap (km ya da NM)
const RDR_M=156543.034*128;   // z düzeyinde görüntünün yarı eni: RDR_M*cos(enlem)/2^z metre
const rdrZ=(lat,m)=>clamp(Math.floor(Math.log2(RDR_M*Math.cos(lat)/(m*1.25))),1,7);
async function rdrHarita(){ const t=performance.now(); if (t-RDR.mt<3e5) return; RDR.mt=t; const r=await fetch('https://api.rainviewer.com/public/weather-maps.json'); if (!r.ok) throw new Error('radar '+r.status); const j=await r.json(), p=j.radar.past.at(-1); RDR.zaman=p.time; RDR.yol=j.host+p.path; }
async function rdrYagis(m){
  const t=performance.now(), z=rdrZ(F.lat,m), g=RDR.g; if (RDR.yuk||t<RDR.son+(RDR.hata?3e4:6e3)||Math.abs(F.lat)>1.45) return;
  if (g&&g.z===z&&g.yol===RDR.yol&&dist(F,g)<g.r*.2&&t-RDR.mt<3e5) return;
  RDR.yuk=1; RDR.son=t; try { await rdrHarita(); const D=v=>(Math.round(v*R2D*50)/50).toFixed(4), la=D(F.lat), lo=D(wrap(F.lon));
    const r=await fetch(`${RDR.yol}/512/${z}/${la}/${lo}/2/1_0.png`); if (!r.ok) throw new Error('radar '+r.status); const im=await createImageBitmap(await r.blob()), c=document.createElement('canvas'); c.width=c.height=512; const x=c.getContext('2d',{willReadFrequently:true}); x.drawImage(im,0,0); im.close();
    const d=x.getImageData(0,0,512,512), a=d.data; let n=0; for (let i=0;i<a.length;i+=4) { const A=a[i+3]; if (A<150) { a[i+3]=0; continue; } const v=A<250?12:rdrDbz(a[i],a[i+1],a[i+2]), q=rdrRenk(v); a[i]=q[0]; a[i+1]=q[1]; a[i+2]=q[2]; a[i+3]=A<250?90:235; if (v>=20) n++; }
    x.putImageData(d,0,0); const lat=la*D2R; RDR.g={c,z,yol:RDR.yol,lat,lon:lo*D2R,r:RDR_M*Math.cos(lat)/2**z,zaman:RDR.zaman,n}; RDR.hata=0;
  } catch (e) { RDR.hata++; RDR.mt=-1e9; } RDR.yuk=0;
}
/* ---------- canlı uçakların kaynağı ----------
   ARA: kendi ara sunucumuz (kaynak/sunucu, Cloudflare; adsb.lol verir; bütün oyunculara günde 950, saatte 285 istek; kalanı UCK.gk ve UCK.sk). Boşsa, yanıt vermezse ya da hakkı biterse AvioADSB (adsız hak: 10 sn'de bir, ağ başına günde 100). */
const ARA=window.ARA_SUNUCU??(window.LOCAL_TILES?'':'https://ufuk.edemen-claude.workers.dev'), UCK={hata:0,gk:950,sk:285,dur:0,av:-1e9};
const araVar=()=>!!ARA&&Date.now()>UCK.dur, uckAra=()=>araVar()?2800:10500, uckDur=()=>!araVar()&&Date.now()<RDR.dur;
/* yol: point/<enlem>/<boylam>/100 ya da hex/<kimlik>. {j, t}: yanıt ve ait olduğu an; hak dolunca 'hak' hatası */
async function uckIste(yol,hemen){
  if (araVar()) { try { const k=new AbortController(), z=setTimeout(()=>k.abort(),9000), r=await fetch(ARA+'/v1/'+yol,{signal:k.signal}); if (r.ok) { const j=await r.json(); clearTimeout(z); UCK.hata=0; UCK.gk=j.kalan??UCK.gk; UCK.sk=j.saat??UCK.sk; return {j,t:performance.now()-(j.yas||0)}; } clearTimeout(z); if (r.status===503) { UCK.dur=Date.now()+clamp(+r.headers.get('Retry-After')||300,60,3600)*1e3; throw new Error('ara hak'); } if (r.status===429) throw new Error('yogun'); throw new Error('ara '+r.status); }
    catch (e) { if (++UCK.hata<3&&!hemen&&e.message!=='ara hak') throw e; UCK.hata=0; UCK.dur=Math.max(UCK.dur,Date.now()+3e5); } }   // üç kez üst üste gelmezse (liste açılırken ilkinde) 5 dakika yedek kaynak
  if (Date.now()<RDR.dur) throw new Error('hak'); if (performance.now()-UCK.av<10200) throw new Error('erken'); UCK.av=performance.now();
  const r=await fetch('https://avioadsb.org/v1/'+yol), n=r.headers.get('X-RateLimit-Remaining'); if (n!==null&&n!=='') GER.hak=+n; if (r.status===429) { rdrHak(r); GER.hak=0; throw new Error('hak'); } if (!r.ok) throw new Error('trafik '+r.status); return {j:await r.json(),t:performance.now()};
}
const rdrHak=r=>{ RDR.dur=Date.now()+clamp(+r.headers.get('Retry-After')||600,60,86400)*1e3; };
const rdrCevir=(j,t,en=150)=>(j.ac||[]).filter(a=>a.lat!==undefined&&a.lon!==undefined&&typeof a.alt_baro==='number').slice(0,en).map(a=>({id:a.hex||(a.flight||'')+a.lat,tip:a.t||'',lat:a.lat*D2R,lon:a.lon*D2R,h:a.alt_baro*.3048,v:(a.gs||0)*.51444,y:(a.track||0)*D2R,vs:(a.baro_rate||0)*.00508,ad:(a.flight||a.r||'').trim(),t:t-(a.seen_pos||0)*1e3}));   // gercek.js de kullanır
async function rdrTrafik(){
  const t=performance.now(); if (RDR.tyuk||gzAcik()||t-GER.son<uckAra()||uckDur()||t-RDR.tt<(RDR.f!==F?1.2e4:RDR.trf&&!RDR.trf.length?18e4:araVar()?6e4:(F.eff||1)>4?6e4:9e4)) return; RDR.tyuk=1; RDR.tt=t; RDR.f=F; const lat=F.lat, lon=wrap(F.lon);
  try { const {j,t:ta}=await uckIste(`point/${(lat*R2D).toFixed(2)}/${(lon*R2D).toFixed(2)}/100`);
    RDR.trf=rdrCevir(j,ta).filter(a=>!F||!F.ger||a.id!==F.ger.id); RDR.tl=t; RDR.thata=0;
  } catch (e) { RDR.thata=1; if (e.message==='erken') RDR.tt=t-8e4; } RDR.tyuk=0;   // sıra gelmediyse 10 sn sonra
}
/* ekran çizilirken çağrılır */
function rdrIste(m){ if (!F||F.uzay||window.LOCAL_TILES||document.hidden) return; rdrYagis(m); rdrTrafik(); }
const rdrVar=()=>RDR.g&&dist(F,RDR.g)<RDR.g.r?RDR.g:null, rdrTrfVar=()=>!!RDR.tl&&performance.now()-RDR.tl<24e4;
/* çizim: başlangıç uçağın yeri, yukarı uçağın burnu (ya da kuzey: yon=0). R piksel = m metre */
function rdrCiz(x,R,m,yon,W,ay={}){
  rdrIste(m); const g=rdrVar();
  if (g) { const s=R/m*g.r/256, q=(lat)=>Math.log(Math.tan(Math.PI/4+lat/2)), k=256/(g.r/Math.cos(g.lat)/6378137), dx=wrap(F.lon-g.lon)*k, dy=-(q(F.lat)-q(g.lat))*k; x.save(); x.rotate(-yon); x.scale(s,s); x.imageSmoothingEnabled=true; x.drawImage(g.c,-256-dx,-256-dy); x.restore(); }
  let n=0; RDR.no=0; const V=rdrTrfVar(); if (V||RDR.oyun.length) { const t=performance.now(), L=[]; for (const a of [...(V?RDR.trf:[]),...RDR.oyun]) { const dt=(t-a.t)/1e3, u=a.v*dt/RE, p={lat:a.lat+Math.cos(a.y)*u,lon:a.lon+Math.sin(a.y)*u/Math.cos(a.lat)}, d=dist(F,p); if (d>m) continue; L.push([d,a,course(F,p),a.h+a.vs*Math.min(dt,60)]); } L.sort((a,b)=>a[0]-b[0]); for (const q of L) q[1].oyun?RDR.no++:n++; const yz=[], bos=(X,Y,g,h)=>{ if (yz.some(q=>Math.abs(q[0]-X)<g&&Math.abs(q[1]-Y)<h)||Math.hypot(X,Y)<h*2) return false; yz.push([X,Y]); return true; };   // yazılar üst üste binmesin
    L.slice(0,ay.en||24).forEach(([d,a,b,h])=>{ const t=b-yon-Math.PI/2, X=Math.cos(t)*R*d/m, Y=Math.sin(t)*R*d/m, f=h-F.alt, ya=d<11e3&&Math.abs(f)<370, r=W*(ay.s||.016), c=ya?KA:a.oyun?'#74d69a':'#dff4ff';
      if (ay.ucak) { x.save(); x.translate(X,Y); x.rotate(a.y-yon); x.fillStyle=a.oyun?'#8fe3ae':'#ffd24a'; x.beginPath(); for (const [u,v] of [[0,-1.5],[.28,-.5],[1.4,.35],[1.4,.65],[.28,.3],[.2,1],[.55,1.35],[-.55,1.35],[-.2,1],[-.28,.3],[-1.4,.65],[-1.4,.35],[-.28,-.5]]) x.lineTo(u*r,v*r); x.fill(); x.restore(); if (a.ad&&yz.length<ay.ad&&bos(X+r*1.8,Y,W*.17,W*.036)) kYaz(x,a.ad,X+r*1.8,Y,W*.024,a.oyun?'#b9f3cf':'#ffe9a8','left',600); return; }
      x.strokeStyle=x.fillStyle=c; x.lineWidth=W*.005; x.beginPath(); if (a.oyun) x.arc(X,Y,r*.7,0,7); else x.moveTo(X,Y-r), x.lineTo(X+r*.75,Y), x.lineTo(X,Y+r), x.lineTo(X-r*.75,Y); x.closePath(); ya?x.fill():x.stroke();
      if (yz.length<(ay.ad??7)&&bos(X,Y,W*.1,W*.075)) { const v=Math.round(f*(opt.unit==='kt'?3.28084/100:.01)); kYaz(x,(v>0?'+':v<0?'-':'')+String(Math.abs(v)).padStart(2,'0')+(a.vs>2.5?'↑':a.vs<-2.5?'↓':''),X,Y+(f>=0?-1:1)*r*2.1,W*.028,c,'center',600); } }); }
  return n;
}
const rdrYas=()=>{ const g=rdrVar(); return g?Math.max(0,Math.round((Date.now()/1e3-g.zaman)/60)):null; };
/* küçük radar ekranı: harita ekranı olmayan kokpitlerde */
function gRadar(x,W,H,d){
  kEkranZemin(x,W,H); const cx=W/2, cy=H*.84, R=Math.min(H*.7,W*.62), km=d.dist/(d.kt?1852:1000), rng=clamp(rdrMenzil(km,d.kt),20,160), m=rng*(d.kt?1852:1000);
  x.save(); x.beginPath(); x.rect(0,0,W,H*.93); x.clip(); x.translate(cx,cy); const n=rdrCiz(x,R,m,F.hdg,W*1.5,{en:14,ad:4}); x.strokeStyle='#5d7382'; x.lineWidth=W*.006; for (const r of [.5,1]) { x.beginPath(); x.arc(0,0,R*r,0,7); x.stroke(); }
  for (let a=0;a<360;a+=30) { const t=(a-d.hdg)*D2R-Math.PI/2; if (Math.sin(t)>-.15) continue; kYaz(x,a===0?'N':a===90?'E':a===180?'S':a===270?'W':String(a/10),Math.cos(t)*R*.9,Math.sin(t)*R*.9,W*.065,'#fff','center',700); }
  if (d.brg!==null) { const t=(d.brg-d.hdg)*D2R-Math.PI/2, k=Math.min(1,km/rng); x.strokeStyle=KM; x.lineWidth=W*.012; x.beginPath(); x.moveTo(0,0); x.lineTo(Math.cos(t)*R*k,Math.sin(t)*R*k); x.stroke(); }
  x.fillStyle='#fff'; x.beginPath(); x.moveTo(0,-W*.05); x.lineTo(-W*.035,W*.035); x.lineTo(W*.035,W*.035); x.fill(); x.restore();
  kYaz(x,rng+(d.kt?' NM':' KM'),W*.04,H*.07,W*.062,'#fff','left',700); if (d.dst) kYaz(x,d.dst,W*.96,H*.07,W*.07,KM,'right',700); rdrAlt(x,W,H,n,W*.055);
}
function rdrAlt(x,W,H,n,px){ const y=rdrYas(); kYaz(x,y===null?'RDR --':'RDR '+y+' DK',W*.04,H*.965,px,y===null?'#8a97a3':KY,'left',600); const V=rdrTrfVar(), o=RDR.no; kYaz(x,o&&!n?'OYUN '+o:V?'TRF '+n+(o?'+'+o:''):'TRF --',W*.96,H*.965,px,o&&!n?'#74d69a':V?'#dff4ff':'#8a97a3','right',600); }
/* harita ekranı olmayan kokpitlere takılan ekranın yeri; at: yerini aldığı telsizler */
const REKRAN={ supersonik:{o:[.139,-.228,.552],a:[1,0,0],b:[0,-.9928,-.1197],w:.143,h:.165}, deniz:{o:[.279,-.243,.574],a:[1,0,0],b:[0,-.995,-.0998],w:.13,h:.118,at:1}, planor:{o:[-.055,-.282,.478],a:[1,0,0],b:[0,-.9888,-.1494],w:.11,h:.09}, akrobasi:{o:[-.055,-.272,.482],a:[1,0,0],b:[0,-.9888,-.1494],w:.11,h:.09} };
/* ---------- kabin ekranları: canlı uçuş haritası ----------
   Tek tuval bütün koltuk ekranlarına dağıtılır (araclar/kabin/ekran_isaret.py). Kuzey yukarıdadır, uçak ortadadır. */
const KBE={c:null,x:null,t:-1e9,m:null};
function kbeYer(x,W,H,m,R){   // gömülü dünya görüntüsünden kara ve deniz
  const im=mImg; if (!im.complete||!im.naturalWidth) return; const w=im.naturalWidth, h=im.naturalHeight, py=h/Math.PI, sy=m/RE*py, sx=sy/Math.max(.08,Math.cos(F.lat)), U=(wrap(F.lon)/Math.PI+1)/2*w, V=(.5-F.lat/Math.PI)*h, a=sx*W/2/R, b=sy*H/2/R; x.save(); x.imageSmoothingEnabled=true; for (const k of [-w,0,w]) x.drawImage(im,U-a+k,V-b,2*a,2*b,-W/2,-H/2,W,H); x.restore(); x.fillStyle='#06121c66'; x.fillRect(-W/2,-H/2,W,H);
}
function kbeCiz(){
  const W=512, H=300, K=KBE; if (!K.c) { K.c=document.createElement('canvas'); K.c.width=W; K.c.height=H; K.x=K.c.getContext('2d',{willReadFrequently:true}); } const x=K.x, kt=opt.unit==='kt', D=F.to?dist(F,F.to):0, R=128, m=clamp(rdrMenzil(D/1e3,0),40,160)*1e3;
  x.fillStyle='#0c2436'; x.fillRect(0,0,W,H); x.save(); x.translate(W/2,H/2+4); kbeYer(x,W,H+8,m,R);
  const n=rdrCiz(x,R,m,0,W,{en:60,s:.013,ucak:1,ad:7}), P=a=>{ const d=dist(F,a), t=course(F,a)-Math.PI/2; return [Math.cos(t)*R*d/m,Math.sin(t)*R*d/m]; };
  if (F.to) { const [a,b]=P(F.to), k=Math.min(1,3*R/Math.hypot(a,b)); x.strokeStyle='#ff9a5c'; x.lineWidth=3; x.setLineDash([9,7]); x.beginPath(); x.moveTo(0,0); x.lineTo(a*k,b*k); x.stroke(); x.setLineDash([]); }
  for (const a of [F.from,F.to]) if (a) { const [u,v]=P(a); if (Math.abs(u)<W/2&&Math.abs(v)<H/2-20) { x.fillStyle='#fff'; x.beginPath(); x.arc(u,v,5,0,7); x.fill(); kYaz(x,a.code,u+10,v,17,'#fff','left',700); } }
  x.save(); x.rotate(F.hdg); x.fillStyle='#fff'; x.strokeStyle='#0b2230'; x.lineWidth=2; x.beginPath(); for (const [u,v] of [[0,-19],[4,-7],[18,4],[18,8],[4,4],[2.5,13],[7,17],[-7,17],[-2.5,13],[-4,4],[-18,8],[-18,4],[-4,-7]]) x.lineTo(u,v); x.closePath(); x.fill(); x.stroke(); x.restore(); x.restore();
  x.fillStyle='#081622e6'; x.fillRect(0,0,W,38); x.fillRect(0,H-34,W,34); kYaz(x,(F.from?F.from.code:'')+' › '+(F.to?F.to.code:''),14,20,21,'#fff','left',700); kYaz(x,F.to?Math.round(D/(kt?1852:1000))+(kt?' NM':' km')+' kaldı':'',W-14,20,18,'#ffc45a','right',600);
  const y=rdrYas(); kYaz(x,y===null?'Yağış radarı bekleniyor':'Yağış radarı, '+y+' dk önce',14,H-16,15,y===null?'#9fb0bd':'#7be39a','left',600); kYaz(x,RDR.no?(n?n+' gerçek, ':'')+RDR.no+' oyun uçağı':rdrTrfVar()?'Çevrede '+n+' uçak':'Trafik verisi yok',W-14,H-16,15,'#dff4ff','right',600);
}
function kbeTick(M){ const t=performance.now(), yeni=KBE.m!==KB.m; if (!KB.ekr||!yeni&&t-KBE.t<(RDR.g?4000:1500)) return; KBE.t=t; KBE.m=KB.m; kbeCiz(); M.setUniform('u_ekr',new C.TextureUniform({typedArray:new Uint8Array(KBE.x.getImageData(0,0,512,300).data.buffer),width:512,height:300,repeat:false,minificationFilter:C.TextureMinificationFilter.LINEAR})); }
