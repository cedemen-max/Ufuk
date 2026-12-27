/* ---------- havaalanı geometrisi: pist, taksi yolu, park yeri (OpenStreetMap, OpenFreeMap karoları) ----------
   Hesaplar havaalanı merkezine göre metre (x doğu, y kuzey) ile yapılır. */
const toM=(o,p)=>[wrap(p.lon-o.lon)*Math.cos(o.lat)*RE,(p.lat-o.lat)*RE], frM=(o,m)=>({lat:o.lat+m[1]/RE,lon:o.lon+m[0]/(RE*Math.cos(o.lat))});
const V2={sub:(a,b)=>[a[0]-b[0],a[1]-b[1]],add:(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k],len:a=>Math.hypot(a[0],a[1]),dist:(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]),unit:a=>{const l=Math.hypot(a[0],a[1])||1;return [a[0]/l,a[1]/l];},dot:(a,b)=>a[0]*b[0]+a[1]*b[1],cr:(a,b)=>a[0]*b[1]-a[1]*b[0]};
let omtTpl=null;
const omt=()=>omtTpl||(omtTpl=fetch('https://tiles.openfreemap.org/planet').then(r=>{ if (!r.ok) throw new Error('osm'); return r.json(); }).then(j=>j.tiles[0]).catch(e=>{ omtTpl=null; throw e; }));
async function osmRaw(a){                         // merkezden başlayıp pist/taksi yolu olan karolara yayıl
  const U=await omt(), z=14, n=2**z, fx=(a.lon/Math.PI+1)/2*n, fy=mercY(a.lat)*n, X=Math.floor(fx), Y=Math.floor(fy), seen=new Set(), out=[]; out.bina=[];
  const one=async(x,y)=>{ const r=await fetch(U.replace('{z}',z).replace('{x}',((x%n)+n)%n).replace('{y}',y)); if (r.status===404||r.status===204) return false; if (!r.ok) throw new Error('osm '+r.status); const b=await r.arrayBuffer(); if (!b.byteLength) return false; const L=mvtLayer(b,'aeroway'); if (!L) return false; let any=false;
    const pt=([u,v])=>toM(a,{lon:((x+u/L.extent)/n*2-1)*Math.PI,lat:mercLat((y+v/L.extent)/n)});
    for (const f of L.features) { const c=f.props.class; if (f.type===2) { for (const g of f.geom) for (const s of clipLine(g,L.extent)) if (s.length>1) out.push({c,t:2,ref:f.props.ref||'',p:s.map(pt)}); if (c==='runway'||c==='taxiway') any=true; } else if (f.type===3) { for (const g of f.geom) out.push({c,t:3,ref:f.props.ref||'',p:g.map(pt)}); if (c==='runway'||c==='apron'||c==='taxiway') any=true; } else out.push({c,t:1,ref:f.props.ref||'',p:f.geom.flat().map(pt)}); }
    if (L.features.some(f=>f.props.class==='gate'||f.props.class==='apron')) { const Q=mvtLayer(b,'building'); if (Q) for (const f of Q.features) if (f.type===3) for (const g of f.geom) { const p=g.map(pt); let s=0; for (let i=1;i<p.length;i++) s+=V2.cr(p[i-1],p[i]); if (Math.abs(s)>300) out.bina.push(p); } }   // terminal duvarları: park eden uçaklar için (meydan.js)
    return any; };
  let q=[]; const add=(x,y)=>{ const k=x+'/'+y; if (!seen.has(k)&&seen.size<42&&Math.hypot(x+.5-fx,y+.5-fy)*40075016*Math.cos(a.lat)/n<7500) { seen.add(k); q.push([x,y]); } };
  const ox=fx-X<.5?-1:1, oy=fy-Y<.5?-1:1; add(X,Y); add(X+ox,Y); add(X,Y+oy); add(X+ox,Y+oy);
  while (q.length) { const w=q; q=[]; const r=await Promise.all(w.map(([x,y])=>one(x,y))); w.forEach(([x,y],i)=>{ if (r[i]) { add(x+1,y); add(x-1,y); add(x,y+1); add(x,y-1); } }); }
  return out;
}
function clipLine(g,E){                           // çizgiyi karo sınırında kes ki komşu karoyla uç uca gelsin
  const out=[]; let cur=null; for (let i=0;i<g.length-1;i++) { const a=g[i],b=g[i+1],d=[b[0]-a[0],b[1]-a[1]]; let t0=0,t1=1,ok=true; for (const [p,q] of [[-d[0],a[0]],[d[0],E-a[0]],[-d[1],a[1]],[d[1],E-a[1]]]) { if (p===0) { if (q<0) ok=false; } else { const r=q/p; if (p<0) t0=Math.max(t0,r); else t1=Math.min(t1,r); } }
    if (!ok||t0>=t1) { cur=null; continue; } const A=[a[0]+d[0]*t0,a[1]+d[1]*t0], B=[a[0]+d[0]*t1,a[1]+d[1]*t1]; if (!cur||t0>0) { cur=[A]; out.push(cur); } cur.push(B); if (t1<1) cur=null; } return out;
}
const rwWidth=L=>L>2400?45:L>1500?32:L>900?24:18;
function mkRunway(a,A,B,ref,w,hard){              // A→B, metre
  const u=V2.unit(V2.sub(B,A)), len=V2.dist(A,B), hdg=Math.atan2(u[0],u[1]); let [r1,r2]=(ref||'').toUpperCase().split(/[\/;-]/).map(s=>s.trim()); const num=h=>String(((Math.round(((h*R2D)%360+360)%360/10)+35)%36)+1).padStart(2,'0');
  if (r1&&/^\d/.test(r1)) { if (!r2) r2=String((parseInt(r1)+17)%36+1).padStart(2,'0'); if (Math.cos(parseInt(r1)*10*D2R-hdg)<0) [r1,r2]=[r2,r1]; } else { r1=num(hdg); r2=num(hdg+Math.PI); }
  return {A,B,u,len,hdg,w:w||rwWidth(len),id:[r1,r2],hard,pa:frM(a,A),pb:frM(a,B)};
}
/* Pist alanları karo sınırında kesilmiş gelir; yönü köşelerden değil, uzun kenarlardan okunur.
   Dönen: {u: yön, m: orta nokta, lo, hi: boyuna uçlar, w: genişlik} ya da null */
function pistAlani(p){
  const n=p.length, e=[]; for (let i=0;i<n;i++) { const d=V2.sub(p[(i+1)%n],p[i]), l=V2.len(d); if (l>1) e.push({a:p[i],d,l}); } if (e.length<3) return null;
  let u=null, en=0; for (const x of e) { const k=[x.d[0]/x.l,x.d[1]/x.l]; let t=0; for (const y of e) if (Math.abs(V2.cr(k,y.d))<.035*y.l) t+=y.l; if (t>en) { en=t; u=k; } }
  let s=[0,0]; for (const x of e) if (Math.abs(V2.cr(u,x.d))<.035*x.l) s=V2.add(s,x.d,Math.sign(V2.dot(u,x.d))); u=V2.unit(s);
  const pr=p.map(q=>V2.dot(q,u)), lo=Math.min(...pr), hi=Math.max(...pr), yan=[0,0], uz=[0,0];   // genişlik: karşılıklı uzun kenarların arası
  let c0=0, tl=0; for (const x of e) if (Math.abs(V2.cr(u,x.d))<.035*x.l) { c0+=V2.cr(u,V2.add(x.a,x.d,.5))*x.l; tl+=x.l; } c0/=tl;
  for (const x of e) if (Math.abs(V2.cr(u,x.d))<.035*x.l) { const c=V2.cr(u,V2.add(x.a,x.d,.5)), k=c<c0?0:1; yan[k]+=c*x.l; uz[k]+=x.l; }
  const iki=uz[0]>30&&uz[1]>30, c1=iki?yan[0]/uz[0]:c0, c2=iki?yan[1]/uz[1]:c0; return {u,lo,hi,c:(c1+c2)/2,w:c2-c1,l:Math.min(uz[0],uz[1])};
}
/* iki pistin ne kadarı üst üste (küçüğünün oranı) */
function pistUst(r,s){
  const n=[-s.u[1],s.u[0]]; let t=0; const N=24; for (let i=0;i<N;i++) for (const k of [-.33,0,.33]) { const p=V2.add(V2.add(s.A,s.u,s.len*(i+.5)/N),n,s.w*k), d=V2.sub(p,r.A), al=V2.dot(d,r.u); if (al>-5&&al<r.len+5&&Math.abs(V2.cr(r.u,d))<r.w/2+2) t++; } return t/(N*3);
}
/* r, s pistinin yanına çizilmiş kopyası mı: kenar çizgisi ya da aynı adla ikinci çizim */
function pistYan(s,r){
  const d=V2.sub(V2.add(r.A,r.u,r.len/2),s.A), k=V2.dot(d,s.u), y=Math.abs(V2.cr(s.u,d)), ac=Math.abs(V2.cr(s.u,r.u)), ayni=r.rf&&s.rf&&r.id.slice().sort().join()===s.id.slice().sort().join();
  return k>0&&k<s.len&&(ayni?ac<.26&&y<60:ac<.12&&y<(s.w+r.w)/2+(r.rf?0:8));
}
function runwaysFrom(a,raw){
  const cz=[], al=[], cev=raw.filter(f=>f.c==='runway'&&f.t===3), uzak=(p,a,b)=>{ const d=V2.sub(b,a), t=clamp(V2.dot(V2.sub(p,a),d)/(V2.dot(d,d)||1),0,1); return V2.dist(p,V2.add(a,d,t)); };
  /* harita, alanın çevresini ayrıca çizgi olarak da verir: bunlar pist ekseni değildir */
  const kenar=l=>{ const P=[]; l.forEach((p,i)=>{ P.push(p); if (i) P.push(V2.add(V2.add([0,0],p,.5),l[i-1],.5)); }); return cev.some(f=>P.every(p=>f.p.some((q,i)=>uzak(p,q,f.p[(i+1)%f.p.length])<2.5))); };
  for (const f of raw) if (f.c==='runway') { if (f.t===2) { if (kenar(f.p)) continue; for (let i=0,j=1;j<f.p.length;j++) if (j===f.p.length-1||Math.abs(V2.cr(V2.unit(V2.sub(f.p[j],f.p[i])),V2.unit(V2.sub(f.p[j+1],f.p[j]))))>.09) { cz.push({A:f.p[i],B:f.p[j],ref:f.ref}); i=j; } } else if (f.t===3&&f.p.length>3) { const q=pistAlani(f.p); if (q) al.push({...q,ref:f.ref}); } }
  /* aynı doğru üstündeki parçaları uç uca ekle */
  const birles=(L,pay)=>{ let gr=L; for (let tur=0;tur<8;tur++) { const src=gr.sort((x,y)=>V2.dist(y.A,y.B)-V2.dist(x.A,x.B)), once=src.length; gr=[]; for (const s of src) { const ls=V2.dist(s.A,s.B); if (ls<3) continue; const us=V2.unit(V2.sub(s.B,s.A)); let g=null; for (const h of gr) { const u=V2.unit(V2.sub(h.B,h.A)), L=V2.dist(h.A,h.B), c=[s.A,s.B].map(q=>{ const d=V2.sub(q,h.A); return [V2.dot(d,u),V2.cr(u,d)]; }), lo=Math.min(c[0][0],c[1][0]), hi=Math.max(c[0][0],c[1][0]); if (h.ref&&s.ref&&h.ref!==s.ref&&(lo>L-30||hi<30)&&Math.abs(V2.cr(u,us))>.02) continue;
      if ((ls<60||Math.abs(V2.cr(u,us))<.05)&&Math.max(Math.abs(c[0][1]),Math.abs(c[1][1]))<pay(h,s)+Math.max(0,-lo,hi-L)*.02&&lo<L+(h.ref&&h.ref===s.ref?700:200)&&hi>-(h.ref&&h.ref===s.ref?700:200)) { g=h; if (lo<0) h.A=c[0][0]<c[1][0]?s.A:s.B; if (hi>L) h.B=c[0][0]>c[1][0]?s.A:s.B; h.ref=h.ref||s.ref; h.gl=(h.gl||0)+(s.gl||0); h.wt=(h.wt||0)+(s.wt||0); break; } }
    if (!g) gr.push({...s}); } if (gr.length===once) break; } return gr; };
  const gr=birles(cz,()=>18);
  /* çizgisi olan pistin alanı yalnız genişlik verir; çizgisiz alan kendi pistini kurar */
  const bos=[]; for (const q of al) { let g=null; for (const h of gr) { const u=V2.unit(V2.sub(h.B,h.A)), L=V2.dist(h.A,h.B); if (L<150&&!h.ref) continue; const n=[-q.u[1],q.u[0]], m=V2.add(V2.add([0,0],q.u,(q.lo+q.hi)/2),n,q.c), d=V2.sub(m,h.A), k=V2.dot(d,u); if (Math.abs(V2.cr(u,d))<Math.max(25,q.w*.6)&&k>-(q.hi-q.lo)/2-150&&k<L+(q.hi-q.lo)/2+150&&(Math.abs(V2.cr(u,q.u))<.05||q.hi-q.lo<250||q.l<120)) { g=h; if (Math.abs(V2.cr(u,q.u))<.05&&q.l>30&&q.w>5&&q.w<90) { g.gl=(g.gl||0)+q.l; g.wt=(g.wt||0)+q.l*q.w; g.kc=(g.kc||0)+q.l*V2.cr(u,d); } break; } }
    if (!g&&q.w>5&&q.w<130&&q.l>30&&(q.ref||!gr.some(h=>h.ref))) { const n=[-q.u[1],q.u[0]], P=t=>V2.add(V2.add([0,0],q.u,t),n,q.c); bos.push({A:P(q.lo),B:P(q.hi),ref:q.ref,gl:q.l,wt:q.l*q.w}); } }
  for (const g of gr) if (g.gl>300) { const k=g.kc/g.gl; if (Math.abs(k)>4&&Math.abs(k)<45) { const u=V2.unit(V2.sub(g.B,g.A)), n=[-u[1],u[0]]; g.A=V2.add(g.A,n,k); g.B=V2.add(g.B,n,k); } }   // çizgi pistin kenarından geçiyorsa alanın ortasına al
  const R=[...gr.map(g=>({...g,cz:1})),...birles(bos,(h,s)=>Math.max(12,h.wt/h.gl*.4))].map(g=>Object.assign(mkRunway(a,g.A,g.B,g.ref,g.gl?clamp(g.wt/g.gl,12,61):a.t==='L'&&g.ref&&V2.dist(g.A,g.B)>1200?Math.max(45,rwWidth(V2.dist(g.A,g.B))):0,true),{cz:g.cz||0,rf:g.ref?1:0})).filter(r=>r.len>250);
  /* üst üste binen kopyaları at: çizgili, adı olan ve uzun olan kalır */
  R.sort((x,y)=>y.cz-x.cz||y.rf-x.rf||y.len-x.len); const son=[]; for (const r of R) if (!son.some(s=>Math.max(pistUst(s,r),pistUst(r,s))>.3||pistYan(s,r))) son.push(r);
  return son.sort((x,y)=>y.len-x.len);
}
/* taksi ağı: parçaları kesişimlerden böl, 2,5 m içindeki uçları birleştir */
function taxiGraph(raw,rws){
  const S=[]; for (const f of raw) if (f.t===2&&(f.c==='taxiway'||f.c==='taxilane'||f.c==='parking_position')) for (let i=0;i<f.p.length-1;i++) if (V2.dist(f.p[i],f.p[i+1])>.3) S.push({a:f.p[i],b:f.p[i+1],r:-1,cut:[]});
  if (!S.length) return null; rws.forEach((r,i)=>S.push({a:r.A,b:r.B,r:i,cut:[]}));
  const CE=160, grid=new Map(), cells=(s,f)=>{ const x0=Math.floor(Math.min(s.a[0],s.b[0])/CE)-0,x1=Math.floor(Math.max(s.a[0],s.b[0])/CE),y0=Math.floor(Math.min(s.a[1],s.b[1])/CE),y1=Math.floor(Math.max(s.a[1],s.b[1])/CE); for (let x=x0;x<=x1;x++) for (let y=y0;y<=y1;y++) f(x*9973+y); };
  S.forEach((s,i)=>{ s.d=V2.sub(s.b,s.a); s.l=V2.len(s.d); cells(s,k=>{ const g=grid.get(k); if (g) g.push(i); else grid.set(k,[i]); }); });
  const proj=(s,p)=>{ const t=V2.dot(V2.sub(p,s.a),s.d)/(s.l*s.l); return [t,V2.dist(p,V2.add(s.a,s.d,clamp(t,0,1)))]; };
  S.forEach((s,i)=>{ const near=new Set(); cells(s,k=>grid.get(k).forEach(j=>{ if (j>i) near.add(j); })); for (const j of near) { const q=S[j]; if (s.r>=0&&q.r>=0) { } const den=V2.cr(s.d,q.d); if (Math.abs(den)>1e-6*s.l*q.l) { const w=V2.sub(q.a,s.a), t=V2.cr(w,q.d)/den, v=V2.cr(w,s.d)/den; if (t>-1e-9&&t<1+1e-9&&v>-1e-9&&v<1+1e-9) { s.cut.push(t); q.cut.push(v); continue; } }
      for (const [x,y] of [[s,q],[q,s]]) for (const p of [y.a,y.b]) { const [t,d]=proj(x,p); if (d<2.5&&t>0&&t<1) x.cut.push(t); } } });
  const N=[], cell=new Map(), id=p=>{ const x=Math.round(p[0]/2.5), y=Math.round(p[1]/2.5); for (let i=-1;i<2;i++) for (let j=-1;j<2;j++) { const g=cell.get((x+i)*100003+y+j); if (g) for (const k of g) if (V2.dist(N[k].p,p)<2.5) return k; } const k=N.length; N.push({p,e:[]}); const key=x*100003+y, g=cell.get(key); if (g) g.push(k); else cell.set(key,[k]); return k; };
  const E=[], link=(a,b,r)=>{ if (a===b||N[a].e.some(k=>E[k].b===b)) return; const l=V2.dist(N[a].p,N[b].p); N[a].e.push(E.length); E.push({a,b,l,r}); N[b].e.push(E.length); E.push({a:b,b:a,l,r}); };
  for (const s of S) { const c=[0,...s.cut.filter(t=>t>0&&t<1).sort((x,y)=>x-y),1]; let p=id(s.a); for (let i=1;i<c.length;i++) { const q=id(V2.add(s.a,s.d,c[i])); link(p,q,s.r); p=q; } }
  /* pist kenarında biten taksi yollarını pist eksenine bağla */
  rws.forEach((r,ri)=>{ const on=()=>N.map((n,i)=>i).filter(i=>N[i].e.some(k=>E[k].r===ri)); for (let i=0,m=N.length;i<m;i++) { const n=N[i]; if (n.e.length!==1||E[n.e[0]].r>=0) continue; const d=V2.sub(n.p,r.A), al=V2.dot(d,r.u), cr=Math.abs(V2.cr(r.u,d)); if (cr>r.w/2+45||cr<2||al<-5||al>r.len+5) continue;
      const dir=V2.unit(V2.sub(n.p,N[E[n.e[0]].b].p)), side=V2.cr(r.u,d), toward=V2.cr(r.u,dir)*side<0; if (!toward) continue; const fw=Math.min(60,cr*Math.abs(V2.dot(dir,r.u))/Math.max(.25,Math.abs(V2.cr(r.u,dir)))), t=clamp(al+Math.sign(V2.dot(dir,r.u))*fw,0,r.len), c=V2.add(r.A,r.u,t), k=id(c);
      if (!N[k].e.some(e=>E[e].r===ri)) { const ns=on().filter(x=>x!==k).map(x=>[V2.dot(V2.sub(N[x].p,r.A),r.u),x]).sort((x,y)=>x[0]-y[0]); let lo=null,hi=null; for (const q of ns) { if (q[0]<=t) lo=q; else if (!hi) hi=q; } if (lo&&hi) { for (const [x,y] of [[lo[1],hi[1]],[hi[1],lo[1]]]) { N[x].e=N[x].e.filter(e=>!(E[e].b===y&&E[e].r===ri)); } link(lo[1],k,ri); link(k,hi[1],ri); } else if (lo) link(lo[1],k,ri); else if (hi) link(k,hi[1],ri); }
      link(i,k,-1); } });
  return {N,E};
}
const inPoly=(p,g)=>{ let c=false; for (let i=0,j=g.length-1;i<g.length;j=i++) if ((g[i][1]>p[1])!==(g[j][1]>p[1])&&p[0]<(g[j][0]-g[i][0])*(p[1]-g[i][1])/(g[j][1]-g[i][1])+g[i][0]) c=!c; return c; };
function standsFrom(raw,G,rws){
  if (!G) return []; const ap=raw.filter(f=>f.c==='apron'&&f.t===3).map(f=>f.p), gates=raw.filter(f=>f.t===1&&f.c==='gate').flatMap(f=>f.p.map(p=>({p,ref:f.ref}))), off=p=>Math.min(1e9,...rws.map(r=>{ const d=V2.sub(p,r.A), al=V2.dot(d,r.u); return al<-60||al>r.len+60?1e9:Math.abs(V2.cr(r.u,d)); }));
  const out=[]; G.N.forEach((n,i)=>{ if (n.e.some(k=>G.E[k].r>=0)||off(n.p)<90) return; const dead=n.e.length===1; let g=null,gd=90; for (const q of gates) { const d=V2.dist(q.p,n.p); if (d<gd) { gd=d; g=q; } } const inA=ap.some(q=>inPoly(n.p,q)); if (!(g||inA||dead)) return; out.push({n:i,k:(dead?0:1)+(inA?0:1.5)+(g?0:1),ref:g?g.ref:''}); });
  return out;
}
/* yön duyarlı en kısa yol: keskin dönüşler ve pist üstünde gitmek pahalı. from: düğüm, dir: başlangıç yönü (ya da null) */
function taxiPath(G,from,goal,dir,avoid){
  const {N,E}=G, cost=new Float64Array(E.length).fill(Infinity), prev=new Int32Array(E.length).fill(-1), H=[]; const push=(c,e)=>{ H.push([c,e]); let i=H.length-1; while (i) { const p=(i-1)>>1; if (H[p][0]<=H[i][0]) break; [H[p],H[i]]=[H[i],H[p]]; i=p; } }, pop=()=>{ const r=H[0], l=H.pop(); if (H.length) { H[0]=l; let i=0; for (;;) { let m=2*i+1; if (m>=H.length) break; if (m+1<H.length&&H[m+1][0]<H[m][0]) m++; if (H[i][0]<=H[m][0]) break; [H[m],H[i]]=[H[i],H[m]]; i=m; } } return r; };
  const ud=e=>e.u||(e.u=V2.unit(V2.sub(N[e.b].p,N[e.a].p))), turn=(u,v)=>{ const c=V2.dot(u,v); return c>.35?0:c>-.1?60:c>-.5?350:c>-.9?1500:4000; }, w=e=>e.l*(e.r>=0?(e.r===avoid?1.2:3):1)+(e.r>=0?20:0);
  for (const k of N[from].e) { const c=w(E[k])+(dir?turn(dir,ud(E[k])):0); cost[k]=c; push(c,k); }
  const done=[]; while (H.length) { const [c,k]=pop(); if (c>cost[k]) continue; const e=E[k]; if (goal(e.b,c,e)) { const path=[]; for (let j=k;j>=0;j=prev[j]) path.push(E[j].b); path.push(from); done.push({cost:c,path:path.reverse(),end:e.b}); if (done.length>=(goal.max||1)) break; continue; } for (const q of N[e.b].e) { const f=E[q]; if (f.b===e.a&&N[e.b].e.length>1) continue; const d=c+w(f)+turn(ud(e),ud(f)); if (d<cost[q]-1e-6) { cost[q]=d; prev[q]=k; push(d,q); } } }
  return done;
}
/* köşeleri yuvarla, 3 m aralıkla örnekle, dönüşe göre hız sınırı koy */
function smoothPath(pts,R,vmax,vend){
  let P=pts.filter((p,i)=>!i||V2.dist(p,pts[i-1])>.6); if (P.length<2) return null; const Q=[P[0]];
  for (let i=1;i<P.length-1;i++) { const a=P[i-1],b=P[i],c=P[i+1], u=V2.unit(V2.sub(b,a)), v=V2.unit(V2.sub(c,b)), th=Math.acos(clamp(V2.dot(u,v),-1,1)), la=V2.dist(a,b), lc=V2.dist(b,c); if (th<.03) { Q.push(b); continue; }
    if (th>2.75) { const s=[-u[1],u[0]], r=Math.min(14,R*.5); for (let k=1;k<9;k++) { const f=k/9*Math.PI; Q.push(V2.add(V2.add(b,u,Math.sin(f)*r),s,(1-Math.cos(f))*r*.5*(1-k/9))); } Q.push(b); continue; }
    const t=Math.min(R*Math.tan(Math.min(th,2.6)/2),la*.49,lc*.49), A=V2.add(b,u,-t), B=V2.add(b,v,t), n=Math.max(2,Math.ceil(th*6)); for (let k=0;k<=n;k++) { const f=k/n; Q.push([A[0]*(1-f)**2+2*b[0]*f*(1-f)+B[0]*f*f,A[1]*(1-f)**2+2*b[1]*f*(1-f)+B[1]*f*f]); } }
  Q.push(P[P.length-1]); const o=[Q[0]]; let need=3; for (let i=1;i<Q.length;i++) { let a=Q[i-1]; const b=Q[i]; let d=V2.dist(a,b); while (d>=need) { a=V2.add(a,V2.unit(V2.sub(b,a)),need); o.push(a); d=V2.dist(a,b); need=3; } need-=d; } o.push(Q[Q.length-1]);
  const n=o.length, s=[0]; for (let i=1;i<n;i++) s.push(s[i-1]+V2.dist(o[i],o[i-1])); const v=o.map((p,i)=>{ const a=o[Math.max(0,i-3)], b=o[Math.min(n-1,i+3)], u=V2.sub(p,a), w=V2.sub(b,p); if (V2.len(u)<.5||V2.len(w)<.5) return vmax; const th=Math.acos(clamp(V2.dot(V2.unit(u),V2.unit(w)),-1,1)); return clamp(Math.sqrt(.75*9/Math.max(th,.004)),2.6,vmax); });
  v[n-1]=vend; for (let i=n-2;i>=0;i--) v[i]=Math.min(v[i],Math.sqrt(v[i+1]**2+2*.8*(s[i+1]-s[i]))); return {p:o,s,v,len:s[n-1]};
}
const pathAt=(P,s)=>{ s=clamp(s,0,P.len); let i=Math.min(P.p.length-2,Math.max(0,Math.floor(s/3))); while (i>0&&P.s[i]>s) i--; while (i<P.p.length-2&&P.s[i+1]<s) i++; const l=P.s[i+1]-P.s[i]||1, f=(s-P.s[i])/l; return {p:[lerp(P.p[i][0],P.p[i+1][0],f),lerp(P.p[i][1],P.p[i+1][1],f)],v:lerp(P.v[i],P.v[i+1],f),i}; };

const APT=new Map();                              // havaalanı → hazır bilgi (ya da söz)
function apFallback(a){ const r=a.rw; if (!r) return {a,rws:[],G:null,stands:[],raw:[],src:'yok'}; const A=toM(a,r), B=toM(a,dest(r,r.hdg,r.len)); return {a,rws:[mkRunway(a,A,B,r.le+'/'+r.he,0,r.hard!==false)],G:null,stands:[],raw:[],src:'tahmin'}; }
function apBuild(a,raw){
  let rws=runwaysFrom(a,raw).filter(r=>Math.min(V2.len(r.A),V2.len(r.B),V2.len(V2.add(r.A,r.u,r.len/2)))<6500); if (!rws.length) return Object.assign(apFallback(a),{raw});
  if (a.rw&&a.rw.hard===false) rws.forEach(r=>r.hard=false); let G=taxiGraph(raw,rws), st=standsFrom(raw,G,rws); return {a,rws,G,stands:st,raw,src:'osm'};
}
/* harita uçuşun başında inmediyse (yalnız kayıttaki tek pist biliniyorsa) yolda yeniden istenir; gelince pistler, zemin ve plan yenilenir */
async function apYenile(a){
  const j=APT.get(a), E=j&&j.info; if (!E||!E.eksik||E.yt) return; E.yt=1; const iz=()=>gzAcik()&&!F.ground&&GZ.w<.5, son=()=>F&&F.to===a&&(F.phase==='final'&&!iz()||F.ground&&F.landed);
  try { const r=apBuild(a,await osmRaw(a)); if (r.src!=='osm') { E.eksik=0; return; } const Z=FLAT.filter(z=>z.a===a), sil=q=>q.forEach(z=>{ const i=FLAT.indexOf(z); if (i>=0) FLAT.splice(i,1); }); await apGround(r); if (son()) { sil(FLAT.filter(z=>z.a===a&&!Z.includes(z))); return; }
    sil(Z); j.info=r; const i=shown.indexOf(E); if (i>=0) shown.splice(i,1); dropAirport(E); if (F&&(F.to===a||F.from===a)) { runwayLayer(r); if (F.to===a&&!F.ground) { if (F.ger) F.ger.pist=null; if (gzAcik()) { F.phase='nav'; GZ.pt=0; } setPlan(); } } } catch {} finally { setTimeout(()=>E.yt=0,2e4); }
}
function apInfo(a){
  const h=APT.get(a); if (h) return h; const j=(async()=>{ let r=null; if (live!==false&&a.t!=='B') for (let k=0;k<2&&!r;k++) { try { r=apBuild(a,await osmRaw(a)); } catch (e) { if (!k) await new Promise(q=>setTimeout(q,500)); } } if (!r) { r=apFallback(a); if (live!==false&&a.t!=='B') r.eksik=1; } if (typeof apGround==='function') await apGround(r); j.info=r; return r; })(); APT.set(a,j); return j;
}
/* üstünde uçak olmayan park yerleri (meydan.js); hepsi doluysa hepsi */
const bosYer=I=>{ const b=I.stands.filter(s=>!s.dolu); return b.length?b:I.stands; };
/* inişten sonra: ilk uygun çıkış ve park yeri. al: pist başından metre, sgn: A→B yönünde +1 */
function taxiIn(I,r,sgn,al,v,R){
  if (!I.G||!I.stands.length) return null; const ri=I.rws.indexOf(r), {N,E}=I.G, dir=sgn>0?r.u:V2.add([0,0],r.u,-1), vx=8, min=al+Math.max(60,(v*v-vx*vx)/(2*2.5)), pos=n=>{ const t=V2.dot(V2.sub(N[n].p,r.A),r.u); return sgn>0?t:r.len-t; };
  const ex=N.map((n,i)=>i).filter(i=>N[i].e.some(k=>E[k].r===ri)&&N[i].e.some(k=>E[k].r<0)).map(i=>[pos(i),i]).filter(x=>x[0]>min).sort((x,y)=>x[0]-y[0]).slice(0,6); const sk=new Map(bosYer(I).map(s=>[s.n,s])); let best=null;
  for (const [p,n] of ex) { const g=(b,c,e)=>e.r<0&&sk.has(b)&&sk.get(b).k<1.6; g.max=7; let d=taxiPath(I.G,n,g,dir,-9); if (!d.length) { const g2=(b,c,e)=>e.r<0&&sk.has(b); d=taxiPath(I.G,n,g2,dir,-9); } for (const q of d) { const c=q.cost+(p-min)*.8+(q.cost<260?400:0)+sk.get(q.end).k*150; if (!best||c<best.c) best={c,n,p,q,st:sk.get(q.end)}; } }
  if (!best) return null; const at=V2.add(r.A,r.u,sgn>0?al:r.len-al); return {exit:best.p,stand:best.st,make:from=>smoothPath([from,...best.q.path.map(i=>N[i].p)],R,11,0)};
}
/* bütün çıkışlar geride kaldıysa: pistte dönüp en yakın çıkışa git */
function taxiBack(I,r,sgn,al,R){
  if (!I.G||!I.stands.length) return null; const ri=I.rws.indexOf(r), {N,E}=I.G, f=sgn>0?r.u:[-r.u[0],-r.u[1]], o=sgn>0?r.A:r.B, pos=n=>V2.dot(V2.sub(N[n].p,o),f), sk=new Map(bosYer(I).map(s=>[s.n,s]));
  const ex=N.map((n,i)=>i).filter(i=>N[i].e.some(k=>E[k].r===ri)&&N[i].e.some(k=>E[k].r<0)).sort((x,y)=>Math.abs(pos(x)-al)-Math.abs(pos(y)-al)).slice(0,5); let best=null;
  for (const n of ex) { const p=pos(n), d=p<al?[-f[0],-f[1]]:f, g=(b,c,e)=>e.r<0&&sk.has(b); g.max=4; for (const q of taxiPath(I.G,n,g,d,-9)) { const c=q.cost+Math.abs(p-al); if (!best||c<best.c) best={c,p,q,st:sk.get(q.end)}; } }
  if (!best) return null; return {exit:al,stand:best.st,make:from=>smoothPath([from,...(best.p<al?[V2.add(from,f,6)]:[]),...best.q.path.map(i=>N[i].p)],R,11,0)};
}
/* kalkışta: park yerinden pist başına */
function taxiOut(I,r,sgn,R,from){
  if (!I.G) return null; const ri=I.rws.indexOf(r), {N,E}=I.G, pos=n=>{ const t=V2.dot(V2.sub(N[n].p,r.A),r.u); return sgn>0?t:r.len-t; }, lim=Math.min(r.len*.3,700), ent=new Set(N.map((n,i)=>i).filter(i=>N[i].e.some(k=>E[k].r===ri)&&N[i].e.some(k=>E[k].r<0)&&pos(i)<lim)); if (!ent.size) return null;
  let res=null; const goal=(b,c,e)=>ent.has(b)&&e.r<0; goal.max=4; const score=q=>q.cost+pos(q.end)*2.2; let S=from!==undefined?[{n:from,k:0}]:bosYer(I).slice().sort((x,y)=>x.k-y.k); if (from===undefined) { const k0=S.length?S[0].k:0; S=S.filter(s=>s.k<=k0+.6); for (let i=S.length-1;i>0;i--) { const j=Math.random()*(i+1)|0; [S[i],S[j]]=[S[j],S[i]]; } S=S.slice(0,10); }
  const c=[]; for (const s of S) for (const q of taxiPath(I.G,s.n,goal,null,-9)) c.push([score(q)+(q.cost<350?900:0),q,s]); c.sort((x,y)=>x[0]-y[0]); if (!c.length) return null; res=from===undefined?c[Math.random()*Math.min(3,c.length)|0]:c[0];
  const [,q,s]=res, d=sgn>0?r.u:[-r.u[0],-r.u[1]], o=sgn>0?r.A:r.B, e=pos(q.end), line=e+Math.max(70,R*2.2); return {stand:s,path:smoothPath([...q.path.map(i=>N[i].p),V2.add(o,d,line)],R,11,0),line};
}
