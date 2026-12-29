/* ---------- havaalanı yüzeyi: düz zemin, pist kaplaması, ışıklar ---------- */
const FLAT=[];
/* Havaalanı zemini gerçekteki gibi tesviye edilir. Yükseklik verisi yeni havaalanlarından eski olabilir (İstanbul'da maden çukurları durur),
   bu yüzden yalnız pist değil taksi yolu ve apron da düzlenir. z.k: 40 m aralıklı ızgara; ux çizgilere uzaklık, q pist hizasından fark.
   core: yalnızca pistin üstü. ek (m): kaba arazi karosunda pist düzlüğü bir ızgara aralığı kadar genişler; yoksa üçgenler pistin içinden geçer, uçak piste gömülür */
function pistTaban(z,m,ek=0){                          // en yakın pistlere göre zemin: [yükseklik, piste uzaklık]
  let t=0,u=0,c=0,cu=0,en=1e9; for (const r of z.rws) { const d=V2.sub(m,r.A), al=V2.dot(d,r.u), cr=Math.abs(V2.cr(r.u,d)), hc=r.w/2+28, x=Math.hypot(Math.max(0,cr-hc),Math.max(0,-al-110,al-r.len-110)), h=lerp(r.hA,r.hB,clamp(al/r.len,-.04-ek/r.len,1.04+ek/r.len));
    if (x<en) en=x; if (x===0) { const w=1.001-cr/hc; c+=w*h; cu+=w; } else { const w=1/(x*x); t+=w*h; u+=w; } }
  return cu?[c/cu,0]:[t/u,en];
}
function flatAt(p,h,core,ek=0){
  for (const z of FLAT) { if (p.lat<z.b[0]||p.lat>z.b[1]||Math.abs(wrap(p.lon-z.lo))>z.dl) continue; const m=toM(z.a,p), [b,xr]=pistTaban(z,m,ek); if (core) { if (xr===0) return b; continue; }
    let x=xr, q=0; const k=z.k; if (k&&xr>0) { const X=(m[0]-k.x)/k.s, Y=(m[1]-k.y)/k.s; if (X>=0&&Y>=0&&X<k.w-1&&Y<k.h-1) { const i=X|0, j=Y|0, u=X-i, v=Y-j, o=j*k.w+i, al=f=>lerp(lerp(f[o],f[o+1],u),lerp(f[o+k.w],f[o+k.w+1],u),v); x=Math.min(x,al(k.ux)); q=al(k.q); } }
    if (ek) { q*=smooth(ek,ek*2,xr); x=Math.max(0,x-ek); }
    const y=b+q, f=h-y, en=f>0?clamp(f*8,170,450):clamp(-f*5,170,300); if (x<en) h=y+f*smooth(0,en,x); }
  return core?undefined:h;
}
async function elevAsync(p,z=12){ const n=2**z, fx=(p.lon/(2*Math.PI)+.5)*n, fy=mercY(p.lat)*n, x=Math.floor(fx), y=Math.floor(fy); const f=await elevTile(z,((x%n)+n)%n,y); return sampleT(f,(fx-x)*256,(fy-y)*256); }
const egimEn=L=>lerp(.13,.022,smooth(800,1400,L));   // uzun pist dik olamaz
/* pist uçlarının yüksekliği: arazi örneklerine doğru uydur; kesişen ve yan yana duran pistler aynı hizada buluşur */
function pistUydur(R){
  const S=R.map(({r,v})=>{ const o=v.map((h,i)=>[i/(v.length-1),h]).filter(q=>Number.isFinite(q[1])); if (!o.length) return null; const e=egimEn(r.len)*r.len, med=o.map(q=>q[1]).sort((a,b)=>a-b)[o.length>>1]; return o.map(([t,h])=>[t,clamp(h,med-e/2-8,med+e/2+8),1]); });
  R=R.filter((_,i)=>S[i]); const N=S.filter(Boolean).map(s=>({s,b:[],m:s.reduce((t,q)=>t+q[1],0)/s.length,k:0}));
  R.forEach(({r},i)=>R.forEach(({r:p},j)=>{ if (i===j) return; const c=V2.cr(r.u,p.u), d=V2.sub(p.A,r.A), ek=(t,g)=>{ const q=V2.sub(V2.add(r.A,r.u,r.len*t),p.A), a=clamp(V2.dot(q,p.u)/p.len,0,1), y=V2.dist(q,V2.add([0,0],p.u,a*p.len)); g=g||20/(1+(y/60)**2); if (g>.2) N[i].b.push([t,j,a,g]); };
    for (let t=0;t<=1;t+=.125) ek(t); if (Math.abs(c)>.05) { const t=V2.cr(d,p.u)/c/r.len, a=V2.cr(d,r.u)/c/p.len; if (t>-.03&&t<1.03&&a>-.03&&a<1.03) ek(clamp(t,0,1),400); } }));
  for (let tur=0;tur<(R.length>1?80:1);tur++) N.forEach((n,i)=>{ let w=0,st=0,sh=0,tt=0,th=0; for (const [t,h,g] of n.s.concat(n.b.map(([t,j,a,g])=>[t,N[j].m+N[j].k*(a-.5),g]))) { w+=g; st+=g*t; sh+=g*h; tt+=g*t*t; th+=g*t*h; } const e=egimEn(R[i].r.len)*R[i].r.len, p=w*tt-st*st; n.k=p>1e-6?clamp((w*th-st*sh)/p,-e,e):0; n.m=(sh-n.k*st)/w+n.k/2; });
  N.forEach((n,i)=>{ const r=R[i].r; r.hA=n.m-n.k/2+.3; r.hB=r.hA+n.k; });
}
/* taksi yolu, apron ve pist çevresinin düzlenmiş yüzeyi */
async function tesviye(z,I){
  const x=I.ext, s=Math.max(40,(x[1]-x[0])/260,(x[3]-x[2])/260), P=560, k={x:x[0]-P,y:x[2]-P,s,w:Math.ceil((x[1]-x[0]+2*P)/s)+1,h:Math.ceil((x[3]-x[2]+2*P)/s)+1}, w=k.w, H=k.h, n=w*H, ux=k.ux=new Float32Array(n).fill(1e4), q=new Float32Array(n), xr=new Float32Array(n);
  const isa=(p,d)=>{ const X=(p[0]-k.x)/s, Y=(p[1]-k.y)/s, i=X|0, j=Y|0; for (const [a,b] of [[i,j],[i+1,j],[i,j+1],[i+1,j+1]]) if (a>=0&&b>=0&&a<w&&b<H) { const o=b*w+a; ux[o]=Math.min(ux[o],Math.max(0,Math.hypot(X-a,Y-b)*s-d)); } };
  for (const f of I.raw) if ((f.t===2&&f.c!=='runway')||(f.t===3&&f.c==='apron')) { for (let i=1;i<f.p.length;i++) { const d=V2.dist(f.p[i-1],f.p[i]), m=Math.ceil(d/s*2)||1; for (let j=0;j<=m;j++) isa([lerp(f.p[i-1][0],f.p[i][0],j/m),lerp(f.p[i-1][1],f.p[i][1],j/m)],30); }
    if (f.t===3) { let a=[1e9,-1e9]; for (const p of f.p) a=[Math.min(a[0],p[1]),Math.max(a[1],p[1])]; for (let j=Math.max(0,Math.ceil((a[0]-k.y)/s));j<H&&k.y+j*s<=a[1];j++) { const y=k.y+j*s, c=[]; for (let i=0,l=f.p.length-1;i<f.p.length;l=i++) { const A=f.p[l],B=f.p[i]; if (A[1]>y!==B[1]>y) c.push(A[0]+(y-A[1])/(B[1]-A[1])*(B[0]-A[0])); } c.sort((a,b)=>a-b); for (let i=0;i+1<c.length;i+=2) for (let X=Math.max(0,Math.ceil((c[i]-k.x)/s));X<w&&k.x+X*s<=c[i+1];X++) ux[j*w+X]=0; } } }
  const c=s*Math.SQRT2; for (let j=0;j<H;j++) for (let i=0;i<w;i++) { const o=j*w+i; let e=ux[o]; if (i) e=Math.min(e,ux[o-1]+s); if (j) { e=Math.min(e,ux[o-w]+s); if (i) e=Math.min(e,ux[o-w-1]+c); if (i<w-1) e=Math.min(e,ux[o-w+1]+c); } ux[o]=e; }
  for (let j=H-1;j>=0;j--) for (let i=w-1;i>=0;i--) { const o=j*w+i; let e=ux[o]; if (i<w-1) e=Math.min(e,ux[o+1]+s); if (j<H-1) { e=Math.min(e,ux[o+w]+s); if (i<w-1) e=Math.min(e,ux[o+w+1]+c); if (i) e=Math.min(e,ux[o+w-1]+c); } ux[o]=e; }
  const Z=2**ELEV.maxZ, T=new Map(), yer=[]; for (let j=0;j<H;j++) for (let i=0;i<w;i++) { const g=frM(I.a,[k.x+i*s,k.y+j*s]), fx=((g.lon/(2*Math.PI)+.5)%1+1)%1*Z, fy=mercY(g.lat)*Z, a=(fx|0)+'/'+(fy|0); if (!T.has(a)) T.set(a,elevTile(ELEV.maxZ,fx|0,fy|0).catch(()=>null)); yer.push([a,fx%1*256,fy%1*256]); }
  for (const [a,j] of T) T.set(a,await j); for (let o=0;o<n;o++) { const [b,e]=pistTaban(z,[k.x+o%w*s,k.y+(o/w|0)*s]), f=T.get(yer[o][0]); xr[o]=e; q[o]=f?clamp(sampleT(f,yer[o][1],yer[o][2])-b,-120,120):0; }
  /* pistten uzaklaştıkça arazinin yumuşatılmış hali: apron yamaçtaysa yamaçta kalır, eğim %3'ü geçmez */
  const t=new Float32Array(n), R=Math.max(1,Math.round(200/s)); for (let tur=0;tur<2;tur++) for (const [A,B,dA,dB] of [[H,w,w,1],[w,H,1,w]]) { for (let a=0;a<A;a++) { let u=0; const al=b=>q[a*dA+clamp(b,0,B-1)*dB]; for (let b=-R;b<=R;b++) u+=al(b); for (let b=0;b<B;b++) { t[a*dA+b*dB]=u/(2*R+1); u+=al(b+R+1)-al(b-R); } } q.set(t); }
  for (let o=0;o<n;o++) q[o]=clamp(q[o],-.03*xr[o],.03*xr[o]); k.q=q; z.k=k;
}
async function apGround(I){
  await ELEV.hazir; const a=I.a;                 // yükseklik verisi açılmadan hesaplanırsa pist deniz seviyesine gömülür
  if (ELEV.on&&I.rws.length) { const n=20, al=p=>elevAsync(p).catch(()=>elevAsync(p)).catch(()=>NaN); I.rws.forEach(r=>r.hA=r.hB=a.el); pistUydur(await Promise.all(I.rws.map(async r=>({r,v:await Promise.all([...Array(n+1)].map((_,i)=>al(frM(a,V2.add(r.A,r.u,r.len*i/n)))))})))); } else I.rws.forEach(r=>r.hA=r.hB=0);
  let x=[1e9,-1e9,1e9,-1e9]; const ext=p=>{ x=[Math.min(x[0],p[0]),Math.max(x[1],p[0]),Math.min(x[2],p[1]),Math.max(x[3],p[1])]; }; I.rws.forEach(r=>{ ext(V2.add(r.A,r.u,-80)); ext(V2.add(r.B,r.u,80)); }); I.lines=I.raw.filter(f=>f.t===2&&f.c!=='runway').map(f=>{ f.p.forEach(ext); let b=[1,-1,1,-1]; const m=f.p.map(p=>{ const q=frM(a,p), X=q.lon/(2*Math.PI)+.5, Y=mercY(q.lat); b=[Math.min(b[0],X),Math.max(b[1],X),Math.min(b[2],Y),Math.max(b[3],Y)]; return [X,Y]; }); return {m,b}; }); I.ext=x;
  if (I.stands.length) { let c=[0,0]; I.stands.forEach(s=>c=V2.add(c,I.G.N[s.n].p,1/I.stands.length)); I.cen=c; }
  if (I.rws.length) { const P=500, A=frM(a,[x[0]-P,x[2]-P]), B=frM(a,[x[1]+P,x[3]+P]), z={a,rws:I.rws,b:[A.lat,B.lat],lo:wrap(A.lon+wrap(B.lon-A.lon)/2),dl:Math.abs(wrap(B.lon-A.lon))/2}; if (ELEV.on) try { await tesviye(z,I); } catch (e) { console.warn('tesviye',e); } FLAT.push(z); }
}
const hAt=(I,p)=>{ if (!ELEV.on) return 0; const h=elevAt(p,12); return flatAt(p,h===undefined?I.a.el:h); };
/* pist ve taksi yolu çizgileri uydu görüntüsünün üstüne karo olarak çizilir */
function paintRunway(g,r,k){
  const L=r.len, w=r.w, h=L/2; g.lineCap='butt';
  if (!r.hard) { g.fillStyle='rgba(150,160,96,.38)'; g.fillRect(-h,-w/2,L,w); if (k>.25) { g.fillStyle='#f4f4ee'; for (let s=-h;s<=h;s+=60) for (const y of [-w/2,w/2]) g.fillRect(s-1.5,y-.5,3,1); } return; }
  g.fillStyle='#6b6d69'; g.fillRect(-h-4,-w/2-4,L+8,w+8); g.fillStyle='#3d4043'; g.fillRect(-h,-w/2,L,w); if (k<.06) return;
  for (const e of [1,-1]) { g.save(); if (e<0) g.rotate(Math.PI); const gr=g.createLinearGradient(-h+180,0,-h+900,0); gr.addColorStop(0,'rgba(18,19,20,0)'); gr.addColorStop(.35,'rgba(18,19,20,.55)'); gr.addColorStop(1,'rgba(18,19,20,0)'); g.fillStyle=gr; if (L>1200) g.fillRect(-h+180,-w*.17,720,w*.34);
    g.fillStyle='#eef0ee'; const n=Math.max(4,Math.round(w/60*8)*2), st=(w-6)/n; for (let i=0;i<n;i++) g.fillRect(-h+6,-w/2+3+i*st+st*.22,Math.min(30,L*.03),st*.56);
    if (k>.35) { const t=r.id[e>0?0:1], num=t.replace(/\D/g,''), let_=t.replace(/\d/g,''); g.save(); g.translate(-h+Math.min(30,L*.03)+24,0); g.rotate(Math.PI/2); g.scale(1,1.5); g.textAlign='center'; g.textBaseline='middle'; g.font=`700 ${w*.3}px Barlow, Arial, sans-serif`; g.fillText(num,0,let_?-w*.27:0); if (let_) g.fillText(let_,0,w*.04); g.restore(); }
    if (L>1700) { g.fillRect(-h+400,-w*.24,45,w*.1); g.fillRect(-h+400,w*.14,45,w*.1); for (const [d,c] of [[150,3],[300,3],[550,2],[700,2],[850,1]]) if (d<h-200) for (let i=0;i<c;i++) for (const s of [1,-1]) g.fillRect(-h+d,s*(w*.2+i*3.2)-.9,22.5,1.8); } g.restore(); }
  g.fillStyle='#e9ebe9'; for (const s of [1,-1]) g.fillRect(-h,s*(w/2-1.2)-.5,L,1); const a=Math.min(30,L*.03)+Math.max(40,w*1.2), m=L-2*a, c=Math.max(1,Math.round(m/50)), p=m/c; for (let i=0;i<c;i++) g.fillRect(-h+a+i*p+p*.2,-.45,p*.6,.9);
}
function runwayLayer(I){
  if (!scene||I.layer||!I.rws.length) return; const a=I.a, sw=frM(a,[I.ext[0]-60,I.ext[2]-60]), ne=frM(a,[I.ext[1]+60,I.ext[3]+60]); if (ne.lon>Math.PI||sw.lon<-Math.PI) return;
  const tw=I.rws[0].len>2300?21:I.rws[0].len>1200?14:9; let blank=null;
  const prov={tileWidth:256,tileHeight:256,minimumLevel:0,maximumLevel:20,tilingScheme:new C.WebMercatorTilingScheme(),rectangle:new C.Rectangle(sw.lon,sw.lat,ne.lon,ne.lat),tileDiscardPolicy:undefined,errorEvent:new C.Event(),credit:new C.Credit('<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap</a>, OpenFreeMap',true),proxy:undefined,hasAlphaChannel:true,ready:true,getTileCredits(){},pickFeatures(){},
    requestImage(x,y,z){ const n=2**z; if (z<11) { if (!blank) { blank=document.createElement('canvas'); blank.width=blank.height=256; blank.getContext('2d'); } return Promise.resolve(blank); } const cv=document.createElement('canvas'); cv.width=cv.height=256; const g=cv.getContext('2d'), k=256*n/(2*Math.PI*RE*Math.cos(a.lat)), pad=14*k/256/n;
      if (z>=13) { g.lineJoin='round'; g.lineCap='round'; const P=new Path2D(); let any=false; const x0=x/n-tw/(2*Math.PI*RE),x1=(x+1)/n+tw/(2*Math.PI*RE),y0=y/n-tw/(2*Math.PI*RE),y1=(y+1)/n+tw/(2*Math.PI*RE); for (const f of I.lines) { if (f.b[0]>x1+1e-6||f.b[1]<x0-1e-6||f.b[2]>y1+1e-6||f.b[3]<y0-1e-6) continue; any=true; f.m.forEach((m,i)=>{ const X=(m[0]*n-x)*256, Y=(m[1]*n-y)*256; if (i) P.lineTo(X,Y); else P.moveTo(X,Y); }); } if (any) { g.strokeStyle='rgba(86,90,93,.62)'; g.lineWidth=Math.max(1,tw*k); g.stroke(P); if (k>.45) { g.strokeStyle='rgba(244,196,36,.95)'; g.lineWidth=Math.max(.9,.35*k); g.stroke(P); } } }
      for (const r of [...I.rws].reverse()) { const c=frM(a,V2.add(r.A,r.u,r.len/2)), X=((c.lon/(2*Math.PI)+.5)*n-x)*256, Y=(mercY(c.lat)*n-y)*256, R=(r.len/2+60)*k; if (X<-R||X>256+R||Y<-R||Y>256+R) continue; g.save(); g.translate(X,Y); g.rotate(Math.atan2(-r.u[1],r.u[0])); g.scale(k,k); paintRunway(g,r,k); g.restore(); }
      return Promise.resolve(cv); } };
  I.layer=scene.globe.imageryLayers.addImageryProvider(prov); I.layer.brightness=lerp(1,.5,NIGHT.d); shown.push(I); while (shown.length>4) { const o=shown.shift(); if (F&&(o.a===F.from||o.a===F.to)) { shown.push(o); if (shown.length>6) break; continue; } dropAirport(o); }
}
const shown=[];
function dropAirport(I){ if (I.layer) { scene.globe.imageryLayers.remove(I.layer); I.layer=null; } if (I.lamps) { scene.primitives.remove(I.lamps); I.lamps=null; } }

/* ---------- ışıklar ---------- */
const LC={}; const lc=n=>LC[n]||(LC[n]=C.Color.fromCssColorString({beyaz:'#fff6df',sari:'#ffd25a',kirmizi:'#ff3b30',yesil:'#35ff7a',mavi:'#4a7dff',ak:'#ffffff'}[n]));
function lampsOn(I){
  if (I.lamps||!I.rws.length) return; const q=I.lamps=scene.primitives.add(new C.PointPrimitiveCollection()), near=new C.NearFarScalar(150,1.7,1.6e4,.5), fade=new C.NearFarScalar(2.5e4,1,1.1e5,.05), off=hOff(I.a); I.papi=[];
  const put=(m,h,c,s)=>{ const p=frM(I.a,m); return q.add({position:v3(p,h+off),color:lc(c),pixelSize:s,scaleByDistance:near,translucencyByDistance:fade}); };
  I.rws.slice(0,5).forEach(r=>{ if (r.len<600&&!r.hard) return; const n=[-r.u[1],r.u[0]], at=(al,cr)=>V2.add(V2.add(r.A,r.u,al),n,cr), H=al=>lerp(r.hA,r.hB,al/r.len)+.9, e=r.w/2+1.5;
    for (let s=0;s<=r.len;s+=60) for (const k of [1,-1]) put(at(s,k*e),H(s),r.len>1800&&(s<600||s>r.len-600)?(s<600||s>r.len-600?'sari':'beyaz'):'beyaz',4.2);
    if (r.hard&&r.len>1800) for (let s=30;s<r.len;s+=30) put(at(s,0),H(s),'beyaz',2.6);
    for (const d of [1,-1]) { const al=x=>d>0?x:r.len-x, m=Math.round(r.w/3.2); for (let i=0;i<=m;i++) { const c=-r.w/2+i*r.w/m; put(at(al(-2),c),H(al(0)),'yesil',4); put(at(al(1),c),H(al(0))-.1,'kirmizi',2.6); }
      if (r.len>1400) { const A=r.len>2200?900:420, g=x=>{ const p=frM(I.a,at(al(-x),0)); return Math.max(hAt(I,p),H(al(0))-12)+1.6; }; for (let x=60;x<=A;x+=60) { const h=g(x); for (const c of [-2,0,2]) put(at(al(-x),c),h,'ak',3.6); if (x===300) for (let c=-15;c<=15;c+=3) put(at(al(-x),c),h,'ak',3.6); } }
      if (r.len>1000) { const P=[]; for (let i=0;i<4;i++) P.push(put(at(al(310),d*(r.w/2+15+i*8)),H(al(310))+.4,'kirmizi',6)); I.papi.push({P,o:frM(I.a,at(al(310),0)),h:H(al(310)),hdg:d>0?r.hdg:r.hdg+Math.PI}); } } });
  if (I.G) { let n=0; const tw=I.rws[0].len>2300?12:8; const E=I.G.E.filter((e,i)=>e.r<0&&e.a<e.b&&e.l>18); const st=Math.max(45,E.reduce((s,e)=>s+e.l,0)/700); for (const e of E) { const A=I.G.N[e.a].p,B=I.G.N[e.b].p,u=V2.unit(V2.sub(B,A)),w=[-u[1],u[0]]; for (let s=Math.min(e.l/2,st/2);s<e.l;s+=st) { if (n++>1500) return; const c=V2.add(A,u,s); if (I.rws.some(r=>{ const d=V2.sub(c,r.A), al=V2.dot(d,r.u); return al>-20&&al<r.len+20&&Math.abs(V2.cr(r.u,d))<r.w/2+14; })) continue; for (const k of [1,-1]) { const m=V2.add(c,w,k*tw); put(m,hAt(I,frM(I.a,m))+.7,'mavi',3.2); } } } }
}
function papiTick(){ for (const I of shown) if (I.lamps&&I.papi) for (const p of I.papi) { const d=dist(p.o,F); if (d>1.5e4||Math.abs(wrap(course(F,p.o)-p.hdg))>1.2) continue; const ang=Math.atan2(F.alt-p.h,d)*R2D; p.P.forEach((q,i)=>{ q.color=lc(ang>[3.5,3.17,2.83,2.5][3-i]?'ak':'kirmizi'); }); } }
/* taksi rotasını gösteren yeşil ışıklar */
let guide=null; function showGuide(){ if (guide) guide.removeAll(); else guide=scene.primitives.add(new C.PointPrimitiveCollection()); if (!F||!F.path) return; const I=F.pI, off=hOff(I.a); F.gd=[]; for (let s=Math.ceil(F.ps/14)*14;s<F.path.len;s+=14) { const p=frM(I.a,pathAt(F.path,s).p); F.gd.push([s,guide.add({position:v3(p,hAt(I,p)+off+.6),color:lc('yesil'),pixelSize:5.5,outlineColor:C.Color.fromCssColorString('#06351a'),outlineWidth:1,scaleByDistance:new C.NearFarScalar(60,1.5,3000,.45)})]); } }
function guideTick(){ if (!F.gd) return; while (F.gd.length&&F.gd[0][0]<F.ps+4) guide.remove(F.gd.shift()[1]); if (!F.ground) { guide.removeAll(); F.gd=null; } }

/* ---------- gün zamanı ---------- */
function renkAyar(d){                            // iki uydu kaynağını aynı doğal renge getirir, gece karartır
  const n=smooth(.42,1,d), ak=smooth(0,.42,d), k=lerp(lerp(1,.62,ak),.5,n), sat=lerp(1,.6,Math.max(n,ak*.5));
  for (const q of ['base','local']) if (layers[q]) { layers[q].brightness=lerp(1,.27,Math.pow(d,.8)); layers[q].saturation=lerp(1,.5,d); }
  if (layers.s2) { const a=layers.s2, b=layers.esri; a.brightness=1.17*k; a.contrast=lerp(.88,1,d); a.saturation=.8*sat; a.gamma=1.04; if (b) { b.brightness=1.06*k; b.saturation=1.04*sat; } }
  if (layers.koyu) { layers.koyu.alpha=.8*n; layers.koyu.show=n>.02; const c=smooth(.3,.9,d)*NIGHT.ac; layers.city.alpha=c; layers.city.show=c>.02; }
}
const NIGHT={ac:1,d:0,last:-1,t:0,alt:60,az:200};
function sunAt(p,ms){ const dt=new Date(ms), day=(ms-Date.UTC(dt.getUTCFullYear(),0,0))/864e5, dec=-23.44*D2R*Math.cos(2*Math.PI*(day+10)/365.25), h=((ms/36e5)%24-12)*15*D2R+p.lon, al=Math.asin(Math.sin(p.lat)*Math.sin(dec)+Math.cos(p.lat)*Math.cos(dec)*Math.cos(h)), az=Math.atan2(-Math.sin(h),Math.tan(dec)*Math.cos(p.lat)-Math.sin(p.lat)*Math.cos(h)); return {al,az}; }
function nightTick(dt,p,agl){
  const sk=scene.skyAtmosphere; if (sk&&!sk._uf) { sk._uf=1; const set=C.SkyAtmosphere.prototype.setDynamicLighting; sk.setDynamicLighting=function(){ set.call(this,NIGHT.d>.02?C.DynamicAtmosphereLightingType.SUNLIGHT:C.DynamicAtmosphereLightingType.NONE); }; }
  if ((NIGHT.t-=dt)>0) return; NIGHT.t=.5; const m=opt.tod, eq=Date.UTC(2027,2,20); let ms, d;
  if (m==='simdi') { if (F&&(F.ms0===undefined||gzAcik())) F.ms0=Date.now()-F.t*1e3; ms=F?F.ms0+F.t*1e3:Date.now(); const s=sunAt(p,ms); NIGHT.alt=s.al; NIGHT.az=s.az; d=1-smooth(-8*D2R,5*D2R,s.al); }
  else if (m==='aksam') { ms=eq+(18-1.8/Math.max(.35,Math.cos(p.lat))/15-p.lon*R2D/15)*36e5; const s=sunAt(p,ms); NIGHT.alt=s.al; NIGHT.az=s.az; d=.42; }
  else if (m==='safak') { ms=eq+(6+.52/Math.max(.35,Math.cos(p.lat))-p.lon*R2D/15)*36e5; const s=sunAt(p,ms); NIGHT.alt=s.al; NIGHT.az=s.az; d=.3; }   // gün doğumundan hemen sonra (balon)
  else if (m==='gece') { ms=eq+(24.2-p.lon*R2D/15)*36e5; NIGHT.alt=-.8; NIGHT.az=0; d=1; } else { d=0; NIGHT.alt=1; NIGHT.az=3.6; }
  { let en=20; if (F&&agl<8000) try { en=scene.globe._surface._tilesToRender.reduce((a,t)=>Math.max(a,t.level),0); } catch {} NIGHT.ac+=((en<11?.1:1)-NIGHT.ac)*.6; }   // ayrıntı gelene kadar kaba ışık lekesi gösterme
  NIGHT.d=d; const gl=scene.globe; if (d>.02) { W.clock.currentTime=C.JulianDate.fromDate(new Date(ms)); scene.atmosphere.dynamicLighting=C.DynamicAtmosphereLightingType.SUNLIGHT; } else scene.atmosphere.dynamicLighting=C.DynamicAtmosphereLightingType.NONE;
  renkAyar(d); for (const I of shown) if (I.layer) I.layer.brightness=lerp(1,.45,d);
  gl.atmosphereBrightnessShift=-.95*smooth(.3,1,d); gl.atmosphereSaturationShift=-.2*d; gl.showGroundAtmosphere=d<.8; scene.fog.enabled=d<.8; { const k=C.Color.fromCssColorString; scene.backgroundColor=d>.02?C.Color.lerp(k('#2c3d63'),k('#040915'),smooth(.45,.92,d),new C.Color()):k('#071a2b'); } if (sk) { const q=smooth(0,.42,d); sk.atmosphereLightIntensity=lerp(50,10,q); sk.saturationShift=.22*q-.75*HV.gok; sk.brightnessShift=-.12*HV.gok; }
  gokTick(p,d);
  for (const I of shown) if (d>.3&&F&&dist(F,I.a)<9e4) lampsOn(I); else if (I.lamps&&d<=.3) { scene.primitives.remove(I.lamps); I.lamps=null; }
  if (F&&F.model&&F.model._u) ambient(F.model); if (KOK.m&&KOK.mhazir) ambient(KOK.m);
}
/* ortam ışığı model kurulurken verilir; sonradan verilirse Cesium bütün gölgelendiricileri yeniden derler. Değerler yerinde değiştirilir. */
function isikKur(){ const b=new C.ImageBasedLighting({imageBasedLightingFactor:new C.Cartesian2(1,0),sphericalHarmonicCoefficients:Array.from({length:9},()=>new C.Cartesian3())}); ambient({imageBasedLighting:b,getNode:()=>null}); return b; }
/* Cesium'un çevre haritası uçak ilerledikçe durmadan yeniden hesaplanır ve telefonu dondurur; hiçbir modelde açık kalmasın */
const CEVRESIZ={enabled:false};
function ambient(m){ const k=lerp(1,.2,NIGHT.d), b=m.imageBasedLighting, s=b&&b.sphericalHarmonicCoefficients; if (s) C.Cartesian3.fromElements(.62*k,.68*k,.8*k,s[0]); else if (b) b.sphericalHarmonicCoefficients=Array.from({length:9},(_,i)=>i?new C.Cartesian3():new C.Cartesian3(.62*k,.68*k,.8*k)); const n=m.getNode('camlar'); if (n) n.show=NIGHT.d>.3; }
function sunLight(x){ const d=NIGHT.d, al=Math.max(NIGHT.alt,.12), v=d<.05?x.mix(x.U,-1,x.N,.35,x.E,-.45):x.mix(x.mix(x.U,-Math.sin(al),x.N,-Math.cos(al)*Math.cos(NIGHT.az)),1,x.E,-Math.cos(al)*Math.sin(NIGHT.az)); const L=scene.light; L.direction=C.Cartesian3.normalize(c3(d>.8?x.U.map(q=>-q):v),new C.Cartesian3()); L.intensity=(d>.8?.5:lerp(2.4,1.9,d*2))*HV.isik; L.color=d>.8?lc('mavi'):d>.1?C.Color.fromCssColorString('#ffb27a'):C.Color.WHITE; }
/* seyrüsefer, çakar ve iniş ışıkları */
let nav=null; function navLights(x){
  if (!nav) { nav=scene.primitives.add(new C.PointPrimitiveCollection()); const s=new C.NearFarScalar(12,1.5,4000,.55); for (const [c,p] of [['kirmizi',7],['yesil',7],['ak',6],['kirmizi',9],['ak',12],['ak',12],['ak',11],['ak',11]]) nav.add({color:lc(c),pixelSize:p,scaleByDistance:s,outlineColor:lc(c).withAlpha(.25),outlineWidth:5}); }
  const on=NIGHT.d>.2&&!F.bal&&view.mode!==1&&view.mode!==3, b=F.b, T=b.tip, t=performance.now()/1000, fl=t%1.3<.06||(t%1.3>.14&&t%1.3<.2), bc=t%1<.12, gr=(F.ground&&F.phase!=='stand')||F.alt-F.gs<700; nav.show=on; if (!on) return;
  const o=[F.pos.x,F.pos.y,F.pos.z], P=(q)=>c3(x.mix(x.mix(o,1,x.r,-q[0],x.u,q[1]),1,x.f,q[2])); const L=[[T[0],T[1],T[2]],[-T[0],T[1],T[2]],b.tail,b.top_,[T[0]*1.01,T[1],T[2]-.3],[-T[0]*1.01,T[1],T[2]-.3],[b.root[0],b.root[1],b.root[2]],[-b.root[0],b.root[1],b.root[2]]], S=F.ok?okIsik(bc,fl):[1,1,1,bc,fl,fl,gr,gr], ic=kbAcik();   // kabindeyken gövdedeki lambalar içeride parlamasın
  L.forEach((q,i)=>{ const n=nav.get(i); n.show=!!S[i]&&!(ic&&Math.abs(q[0])<(kbM()?.icz?1.5:3)); if (n.show) n.position=P(q); });
}
