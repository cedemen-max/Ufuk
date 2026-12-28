/* ---------- hayalet uçuş ----------
   Her uçuş oyun saatine göre kaydedilir (hayKay). Uçak inip durunca kayıt seyreltilir ve bağlantıya sığacak bir koda çevrilir (hayKod); son 20 kod oyuncuya ayrı saklanır ('hayalet').
   Kod adresin # parçasında taşınır, hiçbir sunucuya gitmez. Bağlantıyı açan oyuncu aynı uçakla aynı pistten kalkar; gönderenin uçağı onun oyun saatiyle yarı saydam uçar (hayTick).
   Kod: sürüm, ad, kalkış, iniş, uçak (yazı), renk 3 bayt, gün, havada mı başladı, zemin m, teker kesme ve koyma sn/10, nokta sayısı, noktalar (dt sn/10, enlem ve boylam 1e-5 derece, yükseklik m; hepsi fark), denetim baytı. */
const HAY={K:[],F:null,uz:1800,bek:null,gel:null,m:null,yuk:0,lab:null,nok:null,y:0,r:0,g:0,gt:0,yer:null}, HAY_N=20;
const hayVar=()=>!window.LOCAL_TILES&&!!F&&!F.ok&&!F.uzay&&!F.tur&&!F.zor&&!F.gor&&!gosVar();
/* ---------- kayıt ---------- */
function hayKay(son){
  if (!hayVar()) return; if (HAY.F!==F) { HAY.F=F; HAY.K=[]; } const K=HAY.K, a=K[K.length-1], agl=F.alt-F.gs, dt=a?F.t-a.t:9;
  const n={t:F.t,lat:F.lat,lon:F.lon,h:F.alt,g:F.ground?1:0,s:F.ground&&(F.v<.6||F.phase==='taksi')?1:0,z:F.gs}; if (a&&n.s&&a.s) { K[K.length-1]=n; return; }   // dururken ve taksideyken tek satır
  if (!son&&dt<(agl<900||Math.abs(F.roll)>.06?1:3)&&a&&a.g===n.g) return; if (dt<=0) return; K.push(n); if (K.length>6000) HAY.K=haySeyrelt(K,1);
}
const hayVek=p=>{ const c=Math.cos(p.lat); return [c*Math.cos(p.lon),c*Math.sin(p.lon),Math.sin(p.lat)]; };
/* iki nokta arasında büyük daire boyunca, zamana göre */
function hayAra(a,b){ const A=a.V||(a.V=hayVek(a)), B=b.V||(b.V=hayVek(b)), w=2*Math.asin(Math.min(1,Math.hypot(A[0]-B[0],A[1]-B[1],A[2]-B[2])/2)), s=Math.sin(w), T=b.t-a.t||1; return t=>{ const f=(t-a.t)/T, x=w<1e-7?1-f:Math.sin((1-f)*w)/s, y=w<1e-7?f:Math.sin(f*w)/s; return [A[0]*x+B[0]*y,A[1]*x+B[1]*y,A[2]*x+B[2]*y,a.h+(b.h-a.h)*f]; }; }
/* Douglas-Peucker: o anda olması gereken yerden sapmaya bakar; yere yakınken daha titiz */
function haySeyrelt(K,k){
  const T=new Uint8Array(K.length), S=[[0,K.length-1]]; T[0]=T[K.length-1]=1; K.forEach((p,i)=>{ if (i&&p.g!==K[i-1].g) T[i]=1; });
  for (let i=1,o=0;i<K.length;i++) if (T[i]) { if (o||i<K.length-1) S.push([o,i]); o=i; } if (S.length>1) S.shift();
  while (S.length) { const [a,b]=S.pop(); if (b-a<2) continue; const y=hayAra(K[a],K[b]); let en=1, no=0; for (let i=a+1;i<b;i++) { const p=K[i], q=y(p.t), V=p.V||(p.V=hayVek(p)), al=p.h-p.z<900, e=Math.max(Math.hypot(V[0]-q[0],V[1]-q[1],V[2]-q[2])*RE/(al?9:45),Math.abs(p.h-q[3])/(al?3.5:14))/k; if (e>en) { en=e; no=i; } } if (no) { T[no]=1; S.push([a,no],[no,b]); } }
  return K.filter((_,i)=>T[i]);
}
/* kalkış koşusunun başından ineceği yere kadar olan parça */
function hayKirp(){
  const K=HAY.K; let i=K.findIndex(p=>!p.g), j=K.length-1; if (i<0) return null; const kal=i; if (i>0) { i--; while (i>0&&!K[i].s&&K[kal].t-K[i].t<60) i--; } while (j>kal&&K[j].g) j--; const son=j+1<K.length?j+1:j;
  const P=K.slice(i); return P.length>2&&P[P.length-1].t-P[0].t>20?{P,hava:kal===0,kal:K[kal].t-P[0].t,in:K[son].t-P[0].t}:null;
}
function hayKod(from,to){
  const q=hayKirp(); if (!q) return ''; let s=''; for (let k=1;k<400;k*=1.5) { s=hayYaz(q,haySeyrelt(q.P,k),from,to); if (s.length<=HAY.uz) break; } return s;
}
function hayYaz(q,P,from,to){
  const B=[], u=n=>{ n=Math.max(0,Math.round(n)); while (n>127) { B.push(n%128|128); n=Math.floor(n/128); } B.push(n); }, z=n=>{ n=Math.round(n); u(n<0?-2*n-1:2*n); }, y=s=>{ const b=new TextEncoder().encode(s); u(b.length); B.push(...b); };
  B.push(1); y(kisiAd()); y(from.icao); y(to?to.icao:''); y(F.P.id); for (const c of hex(hayRenk())) B.push(Math.round(clamp(c,0,1)*255)); u(Date.now()/864e5); u(q.hava?1:0); z(P[0].z); u(q.kal*10); u(q.in*10); u(P.length);
  let t=0,la=0,lo=0,h=0; const t0=P[0].t; for (const p of P) { const T=B.t0?Math.max(t+1,Math.round((p.t-t0)*10)):0, a=Math.round(p.lat*R2D*1e5), b=Math.round(p.lon*R2D*1e5), c=Math.round(p.h); B.t0=1; u(T-t); z(a-la); let d=b-lo; if (lo&&Math.abs(d)>18e6) d-=Math.sign(d)*36e6; z(d); z(c-h); t=T; la=a; lo=b; h=c; }
  B.push(B.reduce((s,x)=>(s*31+x)%251,7)); let s=''; for (const x of B) s+=String.fromCharCode(x); return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
}
const hayRenk=()=>{ const l=LIV[boyaAnahtar(F.P)]||[]; return l[1]||l[0]||'#1c3f94'; };
/* bağlantıdan gelen kod: bozuksa null */
function hayCoz(s){
  try {
    if (typeof s!=='string'||s.length>12e3||!/^[\w-]+$/.test(s)) return null; const B=Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0)); let i=0; if (B[B.length-1]!==B.slice(0,-1).reduce((s,x)=>(s*31+x)%251,7)) return null;
    const u=()=>{ let n=0,k=1,b; do { if (i>=B.length-1||k>1e13) throw 0; b=B[i++]; n+=(b&127)*k; k*=128; } while (b>127); return n; }, z=()=>{ const n=u(); return n%2?-(n+1)/2:n/2; }, y=()=>{ const n=u(); if (n>64) throw 0; i+=n; return new TextDecoder().decode(B.slice(i-n,i)); };
    if (u()!==1) return null; const ad=kisiTemiz(y()), from=byCode.get(y()), tc=y(), to=tc?byCode.get(tc):null, id=y(), P=PLANES.find(p=>p.id===id), r=[B[i++]/255,B[i++]/255,B[i++]/255], gun=u(), hava=u()===1, gs=z(), kal=u()/10, inn=u()/10, n=u(); if (!from||!P||tc&&!to||n<2||n>4000||Math.abs(gs)>9000) return null;
    const N=[]; let t=0,la=0,lo=0,h=0; for (let j=0;j<n;j++) { const d=u(); if (j&&d<1) throw 0; t+=d; la+=z(); lo+=z(); h+=z(); if (Math.abs(la)>9e6||h<-600||h>3e4) throw 0; N.push({t:t/10,lat:la/1e5*D2R,lon:wrap(lo/1e5*D2R),h}); }
    return {kod:s,ad:ad||'Arkadaşın',ben:!!ad&&ad===kisiAd(),from,to:to===from?null:to,P,r,gun,hava,gs,kal,in:inn,N,son:N[N.length-1].t};
  } catch { return null; }
}
/* t anındaki yer. ±4 sn'nin ortalaması alınır: seyreltilmiş yolun köşeleri yumuşar */
function hayHam(H,t){ const N=H.N; if (t<=0) t=0; if (t>=H.son) t=H.son; let a=0,b=N.length-1; while (b-a>1) { const m=a+b>>1; if (N[m].t<=t) a=m; else b=m; } return (N[a].y||(N[a].y=hayAra(N[a],N[b])))(t); }
function hayYerde(H,t){ const w=Math.min(4,Math.max(0,t),Math.max(0,H.son-t)), s=[0,0,0,0]; for (let i=-3;i<=3;i++) { const q=hayHam(H,t+w*i/3); for (let j=0;j<4;j++) s[j]+=q[j]/7; } const l=Math.hypot(s[0],s[1],s[2])||1; return {lat:Math.asin(clamp(s[2]/l,-1,1)),lon:Math.atan2(s[1],s[0]),h:s[3]}; }
/* hayaletin kullandığı pist başı: aynı pistten kalkılır, aynı piste inilir */
function hayPist(H,a,kalkis){
  const I=info(a); if (!H||!I||kalkis&&H.hava||!kalkis&&H.in>=H.son&&H.to) return null; const t=kalkis?H.kal:H.in, p=hayYerde(H,t), q=hayYerde(H,Math.max(0,t-6)), y=course(q,p); if (dist(p,a)>12e3||dist(p,q)<20) return null; let en=null;
  for (const r of I.rws) for (const g of [1,-1]) { const h=g>0?r.hdg:wrap(r.hdg+Math.PI), o=g>0?r.A:r.B, u=V2.add([0,0],r.u,g), d=V2.sub(toM(I.a,p),o), al=V2.dot(d,u), cr=Math.abs(V2.cr(u,d)); if (al<-400||al>r.len+400||cr>r.w/2+60||Math.abs(wrap(y-h))>.3) continue; if (!en||cr<en.cr) en={cr,I,r,g,hdg:h,o,u,len:r.len,id:r.id[g>0?0:1],...frM(I.a,o)}; } return en;
}
const hayVaris=a=>F.hay&&!F.ger&&a===F.hay.to?hayPist(F.hay,a,false):null;
/* ---------- saklama ve gönderme ---------- */
const hayListe=()=>{ const L=store.get('hayalet',[]); return Array.isArray(L)?L:[]; }, hayBul=t=>(hayListe().find(q=>q.t===t)||{}).k||'';
function hayBitir(k,from,to){ if (!hayVar()) return; hayKay(true); let s=''; try { s=hayKod(from,to); } catch (e) { console.warn('hayalet',e); } HAY.K=[]; F.hayK=s; if (!s) return; const L=hayListe(); L.push({t:k.t,k:s}); while (L.length>HAY_N) L.shift(); store.set('hayalet',L); }
const hayAdres=k=>location.origin+location.pathname+'#h='+k;
/* telefonun paylaşma penceresi; yoksa panoya kopyalar */
async function hayGonder(k,b){
  const H=hayCoz(k); if (!H) return; const url=hayAdres(k), ad=kisiAd(), text=`${ad?ad+' seni':'Seni'} CinAir'de uçuşa çağırıyor: ${telSehir(H.from)}${H.to?' → '+telSehir(H.to):''}`, yaz=s=>{ if (b) b.textContent=s; toast(s); };
  if (navigator.share) try { await navigator.share({title:'CinAir hayalet uçuş',text,url}); yaz('Gönderildi'); return; } catch (e) { if (e&&e.name==='AbortError') return; }
  try { await navigator.clipboard.writeText(text+'\n'+url); yaz('Bağlantı kopyalandı'); } catch { prompt('Bağlantıyı kopyala:',url); }
}
/* ---------- bağlantıyı açma ---------- */
function hayOku(){ const m=/^#h=(.*)$/.exec(location.hash); if (!m||window.LOCAL_TILES) return; HAY.gel=m[1]; try { history.replaceState(null,'',location.pathname+location.search); } catch {} hayBekle(); }
function hayBekle(){ clearInterval(HAY.sa); HAY.sa=setInterval(()=>{ if (!ready||F||busy||!$('card').hidden||!$('kisiS').hidden) return; clearInterval(HAY.sa); const s=HAY.gel; HAY.gel=null; if (s!==null) hayKart(s); },300); }
function hayKart(s){
  const H=hayCoz(s); if (!H) { card('Bağlantı eksik','Bu hayalet uçuş açılamadı. Gönderenden bağlantıyı yeniden göndermesini iste.',[],[['Tamam',()=>{}]]); return; } closeSheets(); let d=0; H.N.forEach((p,i)=>{ if (i) d+=dist(H.N[i-1],p); });
  card(H.ben?'Kendi hayaletin':`${H.ad} seni çağırıyor`,H.ben?'Aynı rotayı bir daha uç, eski uçuşun yanında uçsun.':`Bu uçuşu ${H.ad} yaptı. Aynı uçakla kalk, hayaleti yanında uçsun.`,[['Rota',`${telSehir(H.from)} → ${H.to?telSehir(H.to):'serbest'}`],['Uçak',H.P.name],['Yol',km(d)],['Süre',eta(H.son)]],[['Yanında uç',()=>hayUc(H)],['Şimdi değil',()=>{}]]);
}
function hayUc(H){
  if (!H||busy||!ready) return; closeSheets(); if (sel.plane.uzay) uzAnaKapat(); sel.from=H.from; sel.to=H.to; sel.plane=H.P; paintHome(); ucakOrtala(); SES.n1=0; sesAc(); if (opt.ctl==='egim') egimIste(); HAY.bek=H;
  if (!H.hava) { startFlight(H.from,H.to,H.P,'pist'); return; } const a=hayYerde(H,0), b=hayYerde(H,8); startFlight(H.from,H.to,H.P,'hava',{hay:1,lat:a.lat,lon:a.lon,hdg:course(a,b),alt:a.h,gs:H.gs,v:clamp(dist(a,b)/8,20,H.P.max),thr:.65});
}
/* startFlight çağırır: z hayaletin saatinin oyuncunun saatindeki sıfırı (yerdeyken koşu başlayana kadar boş) */
function hayKur(dv){ haySil(); const H=HAY.bek||dv&&dv.hayk&&hayCoz(dv.hayk.k)||null; HAY.bek=null; if (!H) return; F.hay=H; F.hayZ=dv&&dv.hayk?dv.hayk.z:H.hava?F.t:null; HAY.y=F.hdg; HAY.r=0; hayAl(H); }
const hayUcus=()=>F.hay?{k:F.hay.kod,z:F.hayZ}:undefined;
async function hayAl(H){
  try { const q=await trModel(H.P.id,HAY_FS); if (!F||F.hay!==H) return; q.sh.setUniform('u_t',new C.Cartesian3(...H.r)); HAY.m=scene.primitives.add(q.m); } catch (e) { console.warn('hayalet',e); }
}
const HAY_FS=`void fragmentMain(FragmentInput fsInput, inout czm_modelMaterial m){ float z=floor(v_z+.5), k=1.-abs(dot(normalize(fsInput.attributes.normalEC),normalize(fsInput.attributes.positionEC))); vec3 c=z==2.?u_t:mix(vec3(.55,.85,1.),u_t,.18); m.diffuse=c; m.emissive=mix(c*.10,vec3(.45,.85,1.),k*k*.7); m.roughness=.5; m.specular=vec3(.04); m.alpha=mix(.42,.95,k*k); if (z==2.) m.alpha=.8; }`;
function haySil(){ if (HAY.m) scene.primitives.remove(HAY.m); HAY.m=null; HAY.yer=null; if (HAY.lab) { HAY.lab.get(0).show=false; HAY.nok.get(0).show=false; } }
const hayAdi=H=>H.ben?'Hayaletin':H.ad;
function hayYazi(){
  const H=F.hay, q=HAY.yer, ad=hayAdi(H); if (!q) return ''; if (q.s===null) return `${ad} seninle kalkmayı bekliyor`; if (q.s>H.son) return `${ad} ${H.in<H.son?eta(q.s-H.son)+' önce indi':'uçuşu bitirdi'}`;
  const d=q.d, a=wrap(course(F,q)-F.hdg); return d<400?`${ad} yanında uçuyor`:`${ad} ${km(d)} ${Math.abs(a)<1.2?'önde':Math.abs(a)>1.95?'geride':a>0?'sağında':'solunda'}`;
}
/* ---------- her karede ---------- */
function hayTick(dt){
  const H=F.hay; if (!H) return; if (F.hayZ===null&&(!F.ground||F.v>1&&F.phase!=='taksi')) F.hayZ=F.t;
  const s=F.hayZ===null?null:F.t-F.hayZ, t=clamp(s||0,0,H.son), p=hayYerde(H,t), a=hayYerde(H,t-1), b=hayYerde(H,t+1), T=Math.min(t+1,H.son)-Math.max(t-1,0)||1, v=dist(a,b)/T, d=dist(F,p), A1=(UCAK[F.P.id]||{}).span||30, A2=(UCAK[H.P.id]||{}).span||30, S=(A1+A2)*.62+Math.min(16,A1*.35);
  if (v>1.5) { const y=course(a,b), w=wrap(course(p,b)-course(a,p)), k=1-Math.exp(-dt*3); HAY.y=wrap(HAY.y+wrap(y-HAY.y)*k); HAY.r+=((t<H.kal||t>=H.in?0:clamp(Math.atan(w*v/G),-.6,.6))-HAY.r)*(1-Math.exp(-dt*2)); } else HAY.r*=Math.exp(-dt*3);
  HAY.yer={lat:p.lat,lon:p.lon,h:p.h,d:Math.hypot(d,p.h-F.alt),s}; const bit=s!==null&&s>H.son+25;   // inip duran hayalet bir süre sonra kaybolur
  /* yakındaki hayalet oyuncunun içinden geçmesin: önce yana açılır (ww), sonra sağ önünde yer tutar (w), uzaklaşınca gerçek yerine döner */
  const R=Math.max(S,50), w=1-smooth(R*5,R*9,HAY.yer.d), ys=F.hdg, f=S*1.9, N=(p.lat-F.lat)*RE, E=wrap(p.lon-F.lon)*RE*Math.cos(F.lat), sn=Math.sin(ys), cs=Math.cos(ys), ww=1-smooth(R*9,R*13,HAY.yer.d), on=lerp(N*cs+E*sn,f,w), ya=lerp(E*cs-N*sn,S*.85,ww), n=on*cs-ya*sn, e=on*sn+ya*cs, q=ww>0?{lat:F.lat+n/RE,lon:wrap(F.lon+e/RE/Math.cos(F.lat))}:{lat:p.lat,lon:p.lon}; let h=lerp(p.h,F.alt+F.vs*f/Math.max(F.v,20),w);
  if ((HAY.gt-=dt)<0) { HAY.gt=.3; const g=HAY.yer.d<6e4?groundAt(q):undefined; HAY.g=g===undefined?null:g; HAY.e=g!==undefined&&(t<H.kal||t>=H.in)?yerEgim((f,l)=>groundAt(dest(l?dest(q,HAY.y-Math.PI/2,l):q,HAY.y,f)),30,30)[0]:0; } const yer=(H.P.ground||UCAK[H.P.id]&&UCAK[H.P.id].ground||F.b.ground||2), dip=HAY.g===null?-1e9:HAY.g+yer; h=t<H.kal||t>=H.in&&H.in<H.son?Math.max(dip,HAY.g===null||w>0&&!F.ground?h:dip):Math.max(h,dip);
  const o=v3(q,visAlt(h)+hOff(q)), cam=scene.camera, D=C.Cartesian3.distance(cam.positionWC,o), pk=2*Math.tan(cam.frustum.fovy/2)/(scene.canvas.clientHeight||400), P=UCAK[H.P.id]||{len:30,span:30}, k=clamp(TR_PX*pk*D/Math.max(P.len,P.span),1,TR_BUY), gor=!bit&&HAY.yer.d<1.2e5;
  const m=HAY.m; if (m) { m.show=gor&&D<6e4; if (m.show) { const vs=(b.h-a.h)/T, x=axes(q.lat,q.lon,HAY.y,t<H.kal||t>=H.in?HAY.e||0:clamp(Math.atan(vs/Math.max(v,20))+.04,-.2,.3),HAY.r); m.modelMatrix=new C.Matrix4(x.f[0]*k,-x.r[0]*k,x.u[0]*k,o.x, x.f[1]*k,-x.r[1]*k,x.u[1]*k,o.y, x.f[2]*k,-x.r[2]*k,x.u[2]*k,o.z, 0,0,0,1); if ((HAY.at=(HAY.at||0)-dt)<0) { HAY.at=1; ambient(m); } } }
  if (!HAY.lab) { HAY.lab=scene.primitives.add(new C.LabelCollection()); HAY.nok=scene.primitives.add(new C.PointPrimitiveCollection()); HAY.lab.add({show:false,text:'',font:'700 15px Barlow, Arial, sans-serif',fillColor:C.Color.fromCssColorString('#a8ecff'),outlineColor:C.Color.fromCssColorString('#04121e'),outlineWidth:4,style:C.LabelStyle.FILL_AND_OUTLINE,horizontalOrigin:C.HorizontalOrigin.CENTER,verticalOrigin:C.VerticalOrigin.BOTTOM}); HAY.nok.add({show:false,pixelSize:7,color:C.Color.fromCssColorString('#a8ecff'),outlineColor:C.Color.fromCssColorString('#04121e'),outlineWidth:2}); }
  const l=HAY.lab.get(0), c=HAY.nok.get(0), tx=hayAdi(H)+(HAY.yer.d<400?'':'  '+km(HAY.yer.d)); l.show=gor; c.show=gor&&(!m||D>9e3||NIGHT.d>.5&&D>1500); l.position=o; c.position=o; l.pixelOffset=new C.Cartesian2(0,-14-Math.min(60,(P.kuyruk||P.len*.2)*k/(pk*D))); if (l.text!==tx) l.text=tx;
}
/* bitiş kartındaki satır: yarış yok, yalnız ne olduğu */
const haySatir=()=>{ const H=F.hay; if (!H||F.hayZ===null) return []; const s=F.t-F.hayZ-H.son; return [[hayAdi(H),s>45?eta(s)+' önce indi':s<-45?eta(-s)+' sonra inecek':'Seninle birlikte indi']]; };
