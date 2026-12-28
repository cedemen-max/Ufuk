/* ---------- canlı havaalanı: park etmiş uçaklar, kapı köprüleri, yer araçları, önünde kalkan ve inen uçaklar ----------
   Hesaplar havaalanı merkezine göre metredir (x doğu, y kuzey; airport.js). Hepsi oyunun kendi uçaklarıdır; gerçek zamanlı veri değildir.
   Duran her şey 700 m'lik kümelerde tek modele kaynatılır (küme başına iki çizim: uçaklar ve gölgeleri). Hareketli uçaklar t_<id>.glb'den kurulur. */
const MD={I:null,kum:[],ar:[],uc:[],yer:null,geo:{},tur:0,sonP:null,t:0,nok:null,sayac:0};
const MD_VR={egitim:32,turboprop:58,isjeti:60,dargovde:72,genisgovde:76,dev:76};
const mdRast=t=>{ let h=2166136261; for (const c of t) h=Math.imul(h^c.charCodeAt(0),16777619); return ()=>{ h=Math.imul(h^h>>>15,2246822519)+0x9e3779b9|0; let x=h; x=Math.imul(x^x>>>13,3266489917); return ((x^x>>>16)>>>0)/4294967296; }; };
const mdParca=(p,a,b)=>{ const d=V2.sub(b,a), t=clamp(V2.dot(V2.sub(p,a),d)/(V2.dot(d,d)||1),0,1), q=V2.add(a,d,t); return [V2.dist(p,q),q]; };
/* bir uçağın yerdeki izi: burun, kuyruk, kanat uçları ve aradaki noktalar */
const mdIz=(c,u,L,S)=>{ const n=[-u[1],u[0]], o=[]; for (const [a,b] of [[.5,0],[.25,0],[0,0],[-.25,0],[-.5,0],[-.05,.5],[-.05,-.5],[.05,.25],[.05,-.25],[-.45,.17],[-.45,-.17]]) o.push(V2.add(V2.add(c,u,a*L),n,b*S)); return o; };
const mdKutuda=(p,q,e)=>{ const d=V2.sub(p,q.c); return Math.abs(V2.dot(d,q.u))<q.L/2+e&&Math.abs(V2.cr(q.u,d))<q.S/2+e; };
/* park yerleri: 1) kapılar (burun terminale), 2) çıkmaz taksi uçları, 3) boş kalan küçük apronlar. Dönen: [{c, u, tip, L, S, kapi: duvar noktası, st: park yeri}] */
function mdYerler(I,enCok,kac){
  const R=mdRast(I.a.code||'x'), G=I.G, B=(I.raw.bina||[]).map(p=>{ let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9; for (const [x,y] of p) { x0=Math.min(x0,x); x1=Math.max(x1,x); y0=Math.min(y0,y); y1=Math.max(y1,y); } return {p,x0,y0,x1,y1}; }), ap=I.raw.filter(f=>f.c==='apron'&&f.t===3).map(f=>f.p), son=[];
  const yakinB=(p,e)=>B.filter(b=>p[0]>b.x0-e&&p[0]<b.x1+e&&p[1]>b.y0-e&&p[1]<b.y1+e), E=G?G.E.filter((e,i)=>e.r<0&&i%2===0).map(e=>[G.N[e.a].p,G.N[e.b].p,e.a,e.b]):[], uz=I.rws[0]?I.rws[0].len:0;
  let yE=E; const cevre=p=>{ yE=E.filter(e=>mdParca(p,e[0],e[1])[0]<190); };   // yalnız yakındaki taksi yolları
  const pistten=p=>Math.min(1e9,...I.rws.map(r=>mdParca(p,r.A,r.B)[0]));
  const sigar=(c,u,L,S,haric,ap1)=>{ const iz=mdIz(c,u,L,S), yb=yakinB(c,L/2+12), ye=yE.filter(e=>e[2]!==haric&&e[3]!==haric&&mdParca(c,e[0],e[1])[0]<Math.max(L,S)/2+30); if (iz.some(p=>pistten(p)<105)) return false; if (ap1&&!iz.every(p=>ap.some(a=>inPoly(p,a)))) return false;
    for (const p of iz) { for (const b of yb) { if (inPoly(p,b.p)) return false; for (let i=1;i<b.p.length;i++) if (mdParca(p,b.p[i-1],b.p[i])[0]<4) return false; } for (const e of ye) if (mdParca(p,e[0],e[1])[0]<(haric>=0?13:22)) return false; }
    const q={c,u,L,S}; for (const o of son) if (V2.dist(o.c,c)<90) { if (iz.some(p=>mdKutuda(p,o,4))||mdIz(o.c,o.u,o.L,o.S).some(p=>mdKutuda(p,q,4))) return false; } return !kac||!iz.some(p=>kac(p)); };
  const boy=id=>[UCAK[id].len,UCAK[id].span], dene=(liste,f)=>{ for (const id of liste) { const [L,S]=boy(id), [c,u,h]=f(L,S); if (sigar(c,u,L,S,h)) return {c,u,tip:id,L,S}; } return null; };
  const kapS=I.raw.filter(f=>f.c==='gate').length, sira=()=>{ const r=R(); return uz<1300?(r<.5?['turboprop','isjeti','egitim']:['egitim']):uz<2000?(r<.4?['turboprop']:['dargovde','turboprop','isjeti']):r<.07&&uz>3200&&kapS>40?['dev','genisgovde','dargovde']:r<.35&&kapS>12?['genisgovde','dargovde','turboprop']:['dargovde','turboprop']; };
  const kap=[]; for (const f of I.raw) if (f.t===1&&f.c==='gate') for (const p of f.p) if (!kap.some(q=>V2.dist(p,q)<20)) kap.push(p); for (let i=kap.length-1;i>0;i--) { const j=R()*(i+1)|0; [kap[i],kap[j]]=[kap[j],kap[i]]; }
  for (const p of kap) { if (son.length>=enCok) break; if (R()<.15) continue; cevre(p); const A=[]; for (const b of yakinB(p,60)) for (let i=1;i<b.p.length;i++) { const [m,q]=mdParca(p,b.p[i-1],b.p[i]); if (m>60||V2.dist(b.p[i-1],b.p[i])<8) continue; const s=V2.unit(V2.sub(b.p[i],b.p[i-1])); let n=[-s[1],s[0]]; if (inPoly(V2.add(q,n,1.5),b.p)) n=[s[1],-s[0]]; const k=A.find(a=>V2.dot(a.n,n)>.95); if (!k) A.push({m,q,n,b:1}); else if (m<k.m) Object.assign(k,{m,q,n}); }
    A.sort((a,b)=>a.m-b.m); if (!A.length) { let m=190,q=null; for (const e of yE) { const [d,c]=mdParca(p,e[0],e[1]); if (d<m&&d>5) { m=d; q=c; } } if (!q) continue; A.push({q:p,n:V2.unit(V2.sub(q,p))}); }
    const L0=sira(); let s=null; ara: for (const id of L0) for (const a of A.slice(0,3)) for (const y of [0,14,-14,24,-24,34,-34]) for (const g of [13,21]) { const t=[-a.n[1],a.n[0]]; s=dene([id],L=>[V2.add(V2.add(a.q,a.n,g+L/2),t,y),[-a.n[0],-a.n[1]],-1]); if (s) { s.kapi=a.b&&!y?a.q:null; s.duz=t; break ara; } } if (s) son.push(s); }
  if (G) { const uc=I.stands.filter(s=>G.N[s.n].e.length===1&&s.k<2.6); for (const s of uc) { if (son.length>=enCok) break; if (R()<.5) continue; const N=G.N[s.n], e=G.E[N.e[0]], u=V2.unit(V2.sub(N.p,G.N[e.b].p)); if (e.l<12) continue; cevre(N.p); const q=dene(sira(),L=>[V2.add(N.p,u,-L*.1),u,s.n]); if (q) son.push({...q,st:s}); } }
  yE=E; if (son.length<Math.min(8,enCok)) for (const a of ap) { let e=[0,null]; for (let i=1;i<a.length;i++) { const d=V2.dist(a[i],a[i-1]); if (d>e[0]) e=[d,V2.unit(V2.sub(a[i],a[i-1]))]; } if (!e[1]||e[0]<50) continue; const u=e[1], n=[-u[1],u[0]], X=a.map(p=>V2.dot(p,u)), Y=a.map(p=>V2.dot(p,n)), x0=Math.min(...X), x1=Math.max(...X), y0=Math.min(...Y), y1=Math.max(...Y), g=uz<1300?20:uz<2000?34:44;
    for (let y=y0+g*.6;y<y1&&son.length<Math.min(10,enCok);y+=g*1.35) for (let x=x0+g*.6;x<x1&&son.length<Math.min(10,enCok);x+=g) { if (R()<.35) continue; const c=V2.add(V2.add([0,0],u,x),n,y); for (const id of sira()) { const [L,S]=boy(id); if (sigar(c,n,L,S,-1,true)) { son.push({c,u:n,tip:id,L,S}); break; } } } }
  return son;
}
/* araçların gidiş yolu: yan yana duran uçakların kuyruk arkasından geçer; binaya, uçağa ve taksi yoluna girmez */
function mdYollar(I,Y,enCok){
  const o=[], kul=new Set(), E=I.G?I.G.E.filter((e,i)=>e.r<0&&i%2===0).map(e=>[I.G.N[e.a].p,I.G.N[e.b].p]):[], B=I.raw.bina||[], arka=q=>V2.add(q.c,q.u,-q.L/2-7);
  const acik=(a,b)=>{ const m=Math.ceil(V2.dist(a,b)/6); for (let i=0;i<=m;i++) { const p=V2.add(a,V2.sub(b,a),i/m); if (B.some(b=>inPoly(p,b))||Y.some(q=>mdKutuda(p,q,1.5))||E.some(e=>mdParca(p,e[0],e[1])[0]<9)) return false; } return true; };
  for (let i=0;i<Y.length&&o.length<enCok;i++) { if (kul.has(i)) continue; let z=[i]; kul.add(i); for (const uc of [1,0]) for (;;) { const s=uc?z[z.length-1]:z[0], a=arka(Y[s]); let en=95,k=-1; Y.forEach((q,j)=>{ if (!kul.has(j)) { const d=V2.dist(arka(q),a); if (d<en&&acik(a,arka(q))) { en=d; k=j; } } }); if (k<0||z.length>7) break; kul.add(k); if (uc) z.push(k); else z.unshift(k); }
    if (z.length<2) continue; const g=z.map(k=>arka(Y[k])), y=smoothPath(g,8,7,0), t=smoothPath(g.slice().reverse(),8,7,0); if (y&&t&&y.len>45) o.push([y,t]); }
  return o;
}
/* ---- geometri ---- */
function mdGeo(){ return {p:[],n:[],z:[],t:[],i:[]}; }
function mdKutu(g,c,s,z,r=[0,0,0],u=0){            // merkez, boyut, bölge, renk; u: düşey eksende dönüş
  const C0=Math.cos(u), S0=Math.sin(u); for (const [a,k] of [[0,1],[0,-1],[1,1],[1,-1],[2,1],[2,-1]]) { const b=g.p.length/3, x=(a+1)%3, y=(a+2)%3; for (const [e,f] of [[-1,-1],[1,-1],[1,1],[-1,1]]) { const q=[0,0,0], n=[0,0,0]; q[a]=k*s[a]/2; q[x]=e*s[x]/2; q[y]=f*s[y]/2; n[a]=k; g.p.push(c[0]+q[0]*C0+q[2]*S0,c[1]+q[1],c[2]-q[0]*S0+q[2]*C0); g.n.push(n[0]*C0+n[2]*S0,n[1],-n[0]*S0+n[2]*C0); g.z.push(z,...r); g.t.push(1e3,1e3); } g.i.push(b,b+1,b+2,b,b+2,b+3); }
}
function mdTeker(g,x,y,z,r,w){ const b=g.p.length/3, N=10; for (const k of [-1,1]) for (let i=0;i<N;i++) { const a=i/N*2*Math.PI; g.p.push(x+k*w/2,y+Math.cos(a)*r,z+Math.sin(a)*r); g.n.push(k*.7,Math.cos(a)*.7,Math.sin(a)*.7); g.z.push(5,0,0,0); g.t.push(1e3,1e3); } for (let i=0;i<N;i++) { const j=(i+1)%N; g.i.push(b+i,b+j,b+N+i,b+j,b+N+j,b+N+i); if (i>1) g.i.push(b,b+i-1,b+i,b+N,b+N+i,b+N+i-1); } }
const mdRenk=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
/* iniş takımı: hafif trafik modellerinde yoktur. Yerler ucak_meta.json'dan (tz, tx, ground) */
function mdTakim(id){ const M=UCAK[id], g=mdGeo(), b=M.ground, kuc=M.len<10, r=kuc?.2:M.len<25?.38:M.len<45?.55:.66, tx=M.tx||1.3, tz=M.tx?M.tz:-.5, on=kuc?1.7:M.len*(M.len>50?.41:.36), ust=M.tku??-.4;
  const ayak=(x,z,n,s)=>{ mdKutu(g,[x,(ust-b+r)/2,z],[r*.42,ust+b-r+.2,r*.42],3); for (let i=0;i<n;i++) for (const k of [-1,1]) mdTeker(g,x+k*r*s,-b+r,z+(i-(n-1)/2)*r*2.3,r,r*.7); }; const n=M.len>70?3:M.len>50?2:1; ayak(tx,tz,n,.62); ayak(-tx,tz,n,.62); ayak(0,on,1,.5); for (let i=1;i<g.t.length;i+=2) g.t[i]=5e3; return g; }   // t.y=5000: u_tk 0 iken çizilmez
async function mdUcak(id){                           // t_<id>.glb'yi diziye aç
  if (MD.geo[id]) return MD.geo[id]; const a=await (TRF.glb[id]||(TRF.glb[id]=fetch('u/t_'+id+'.glb').then(r=>{ if (!r.ok) throw new Error('trafik '+r.status); return r.arrayBuffer(); }).then(a=>new Uint8Array(a)).catch(e=>{ setTimeout(()=>delete TRF.glb[id],3e4); throw e; })));
  const v=new DataView(a.buffer,a.byteOffset), n=v.getUint32(12,true), J=JSON.parse(new TextDecoder().decode(a.subarray(20,20+n))), al=i=>{ const q=J.accessors[i]; return [a.byteOffset+28+n+J.bufferViews[q.bufferView].byteOffset,q.count]; }, [o0,c]=al(0), [o1]=al(1), [o2]=al(2), [o3,ci]=al(3), M=UCAK[id], B=a.buffer.slice(0);
  const P=new Float32Array(B.slice(o0,o0+c*12)), Z=new Uint8Array(B,o1,c*4), N=new Int8Array(B,o2,c*4), X=new Uint16Array(B.slice(o3,o3+ci*2)), g=mdGeo(), pen=M.pen&&M.len>12; for (let i=0;i<c;i++) { const y=P[i*3+1], z=P[i*3+2]; g.p.push(P[i*3],y,z); g.n.push(N[i*4]/127,N[i*4+1]/127,N[i*4+2]/127); g.z.push(Z[i*4],0,0,0); g.t.push(pen?z:1e3,pen?y-M.win[1]:1e3); } g.i=Array.from(X);
  return MD.geo[id]={g,tk:mdTakim(id)};
}
const MD_ARAC={                                      // yer araçları, burun +z; hepsi oyunun kendi çizimi
  yakit(g){ const b=mdRenk('#e9ebec'), k=mdRenk('#c9a227'), d=mdRenk('#2a2f33'); mdKutu(g,[0,1.55,3.3],[2.4,2.1,2],20,b); mdKutu(g,[0,1.95,4.33],[2.1,.8,.06],20,d); mdKutu(g,[0,.75,-.3],[2.2,.35,9],20,d); mdKutu(g,[0,1.95,-1.2],[2.3,2,6],20,b); mdKutu(g,[0,1.5,-1.2],[2.34,.35,6.04],20,k); mdKutu(g,[0,2.72,3.1],[.9,.14,.25],21,mdRenk('#ffb020')); for (const z of [3.2,-2.2,-3.4]) for (const x of [-1,1]) mdTeker(g,x,.5,z,.5,.35); },
  bagaj(g){ const k=mdRenk('#d8dcdf'), s=mdRenk('#e0b31c'), d=mdRenk('#33383c'), v=['#7a4b2e','#2f4f7a','#3c3f44','#8c2f2f']; mdKutu(g,[0,.75,4.6],[1.5,.8,2.6],20,s); mdKutu(g,[0,1.55,4],[1.4,1.1,.1],20,d); mdKutu(g,[0,2.1,4.2],[1.5,.08,1.4],20,s); mdKutu(g,[0,2.2,4.2],[.3,.14,.3],21,mdRenk('#ffb020')); for (const z of [5.4,3.8]) for (const x of [-.7,.7]) mdTeker(g,x,.35,z,.35,.25); for (let i=0;i<3;i++) { const z=1.4-i*3.1; mdKutu(g,[0,.55,z],[1.5,.15,2.5],20,d); mdKutu(g,[0,1.85,z],[1.55,.06,2.5],20,k); for (const q of [-1.2,1.2]) mdKutu(g,[0,1.2,z+q],[1.45,1.25,.05],20,k); for (let j=0;j<3;j++) mdKutu(g,[(j%2-.5)*.5,.95,z-.75+j*.75],[.9,.6,.55],20,mdRenk(v[(i+j)%4])); for (const x of [-.6,.6]) for (const q of [-.8,.8]) mdTeker(g,x,.25,z+q,.25,.15); mdKutu(g,[0,.45,z+1.55],[.08,.08,.7],20,d); } },
  otobus(g){ const b=mdRenk('#eef0f1'), d=mdRenk('#20262b'), k=mdRenk('#2a8f9c'); mdKutu(g,[0,1.65,0],[2.9,2.5,12],20,b); mdKutu(g,[0,2.05,0],[2.94,1,11.4],20,d); mdKutu(g,[0,2.05,0],[2.5,1,12.05],20,d); mdKutu(g,[0,.75,0],[2.95,.4,12.05],20,k); mdKutu(g,[0,2.98,5],[.5,.14,.25],21,mdRenk('#ffb020')); for (const z of [4,-4]) for (const x of [-1.25,1.25]) mdTeker(g,x,.48,z,.48,.35); },
  cekici(g){ const s=mdRenk('#e7c12a'), d=mdRenk('#24292d'); mdKutu(g,[0,.8,0],[2.6,1,5.4],20,s); mdKutu(g,[0,1.65,1.2],[1.8,.8,1.6],20,d); mdKutu(g,[0,2.1,1.2],[1.9,.1,1.7],20,s); mdKutu(g,[0,2.22,1.2],[.4,.14,.25],21,mdRenk('#ffb020')); mdKutu(g,[0,.55,-4],[.16,.16,3.2],20,d); for (const z of [1.7,-1.7]) for (const x of [-1.15,1.15]) mdTeker(g,x,.55,z,.55,.4); },
  merdiven(g,h){ const b=mdRenk('#dfe3e6'), d=mdRenk('#30363b'), L=h*1.5; mdKutu(g,[0,.7,-L*.2],[2,.5,L*1.1],20,b); for (let i=0;i<9;i++) mdKutu(g,[0,h*(i+.5)/9,L*(.42-.9*(1-i/9))],[1.7,.12,L/9*.9],20,d); for (const x of [-.95,.95]) for (let i=0;i<9;i++) mdKutu(g,[x,h*(i+.5)/9+.55,L*(.42-.9*(1-i/9))],[.07,1.1,L/9],20,b); mdKutu(g,[0,h,L*.52],[2,.14,L*.2],20,b); for (const z of [-L*.6,L*.2]) for (const x of [-.9,.9]) mdTeker(g,x,.4,z,.4,.25); }
};
const MD_AG={}; function mdArac(ad,h){ const k=ad+(h?h.toFixed(1):''); if (!MD_AG[k]) { const g=mdGeo(); MD_ARAC[ad](g,h); MD_AG[k]=g; } return MD_AG[k]; }
/* parçaları tek GLB'de topla. L: [{g, x, y (doğu, kuzey), h, u: yön, r: kuyruk rengi}] */
function mdGlb(L,O,golge){
  let nv=0,ni=0; for (const q of L) { nv+=q.g.p.length/3; ni+=q.g.i.length; } const P=new Float32Array(nv*3), N=new Int8Array(nv*4), Z=new Uint8Array(nv*4), T=new Float32Array(nv*2), X=new Uint32Array(ni); let v=0,w=0; const a=[1e9,1e9,1e9], b=[-1e9,-1e9,-1e9];
  for (const {g,x,y,h,u,r,e} of L) { const ep=e?Math.tan(e[0]):0, er=e?Math.tan(e[1]):0, s=Math.sin(u), c=Math.cos(u), dx=x-O.x, dy=y-O.y, h0=h-O.h-(dx*dx+dy*dy)/(2*RE), n=g.p.length/3; for (let i=0;i<g.i.length;i++) X[w++]=g.i[i]+v; for (let i=0;i<n;i++,v++) { const lx=g.p[i*3], ly=g.p[i*3+1], lz=g.p[i*3+2], q=[lx*c-lz*s-dx,ly+h0+lz*ep+lx*er,lx*s+lz*c+dy]; for (let j=0;j<3;j++) { P[v*3+j]=q[j]; if (q[j]<a[j]) a[j]=q[j]; if (q[j]>b[j]) b[j]=q[j]; } const nx=g.n[i*3], nz=g.n[i*3+2]; N[v*4]=127*(nx*c-nz*s); N[v*4+1]=127*g.n[i*3+1]; N[v*4+2]=127*(nx*s+nz*c); const z=g.z[i*4]; Z[v*4]=z; for (let j=0;j<3;j++) Z[v*4+1+j]=z<20&&r?r[j]:g.z[i*4+1+j]; T[v*2]=g.t[i*2]; T[v*2+1]=g.t[i*2+1]; } }
  const D=[P,N,Z,T,X], bv=[]; let o=0; for (let i=0;i<5;i++) { bv.push({buffer:0,byteOffset:o,byteLength:D[i].byteLength,...(i===1||i===2?{byteStride:4}:{}),target:i<4?34962:34963}); o+=D[i].byteLength; }
  const J={asset:{version:'2.0'},scene:0,scenes:[{nodes:[0]}],nodes:[{mesh:0}],meshes:[{primitives:[{attributes:{POSITION:0,NORMAL:1,_ZONE:2,TEXCOORD_0:3},indices:4,material:0}]}],materials:[{pbrMetallicRoughness:{metallicFactor:0,roughnessFactor:.5},...(golge?{alphaMode:'BLEND'}:{})}],
    accessors:[{bufferView:0,componentType:5126,count:nv,type:'VEC3',min:a,max:b},{bufferView:1,componentType:5120,normalized:true,count:nv,type:'VEC3'},{bufferView:2,componentType:5121,count:nv,type:'VEC4'},{bufferView:3,componentType:5126,count:nv,type:'VEC2'},{bufferView:4,componentType:5125,count:ni,type:'SCALAR'}],bufferViews:bv,buffers:[{byteLength:o}]};
  let js=new TextEncoder().encode(JSON.stringify(J)); const jl=js.length+3>>2<<2, G=new Uint8Array(28+jl+o), d=new DataView(G.buffer); G.fill(32,20+js.length,20+jl); d.setUint32(0,0x46546c67,true); d.setUint32(4,2,true); d.setUint32(8,G.length,true); d.setUint32(12,jl,true); d.setUint32(16,0x4e4f534a,true); G.set(js,20); d.setUint32(20+jl,o,true); d.setUint32(24+jl,0x4e4942,true); D.forEach((x,i)=>G.set(new Uint8Array(x.buffer),28+jl+bv[i].byteOffset)); return G;
}
const MD_FS=`void fragmentMain(FragmentInput fsInput, inout czm_modelMaterial m){ float z=floor(v_z.x+.5); vec3 r=v_z.yzw/255.; r*=r; vec3 c=z==1.?vec3(.84,.85,.86):z==2.?r:z==3.?vec3(.62,.64,.67):z==4.||z==11.?vec3(.5,.53,.57):z>19.?r:vec3(.05,.052,.058); m.roughness=.42; m.specular=vec3(.045);
  if(z==1.&&abs(v_t.y)<.17&&abs(v_t.x)<v_l){ float w=fwidth(v_t.x)/.53, o=smoothstep(.5,.5+w+.02,abs(fract(v_t.x/.53)-.5)*2.); o=mix(o,.5,smoothstep(.4,1.2,w)); c=mix(c,vec3(.06,.07,.09),o*.85); m.emissive=vec3(1.,.78,.5)*o*u_g*.55; }
  if(z==21.) m.emissive=c*(.3+u_g); m.diffuse=c; }`;
let mdSay=0; async function mdModel(L,O,I,boy){
  const V=C.UniformType, sh=new C.CustomShader({lightingModel:C.LightingModel.PBR,uniforms:{u_g:{type:V.FLOAT,value:NIGHT.d},u_tk:{type:V.FLOAT,value:1}},varyings:{v_z:C.VaryingType.VEC4,v_t:C.VaryingType.VEC2,v_l:C.VaryingType.FLOAT},vertexShaderText:`void vertexMain(VertexInput vsInput, inout czm_modelVertexOutput vsOutput){ v_z=vec4(vsInput.attributes.zone); v_t=vsInput.attributes.texCoord_0; v_l=${(boy||13).toFixed(1)}; if(v_t.y>4e3&&u_tk<.5) vsOutput.positionMC=vec3(0.); }`,fragmentShaderText:MD_FS});
  const m=await C.Model.fromGltfAsync({url:mdGlb(L,O),basePath:'meydan/'+(++mdSay)+'/',customShader:sh,allowPicking:false,incrementallyLoadTextures:false,backFaceCulling:false,shadows:C.ShadowMode.DISABLED,imageBasedLighting:isikKur(),environmentMapOptions:CEVRESIZ}); if (I) m.modelMatrix=mdMat(I,[O.x,O.y],O.h,0,0); return {m,sh};
}
/* yumuşak gölgeler: her uçağın üstten izi bir kez tek atlasa (4×2 göz) çizilip bulanıklaştırılır */
const MD_GT=['egitim','turboprop','isjeti','dargovde','genisgovde','dev','arac'];
function mdAtlas(){
  if (MD.at) return MD.at; const K=128, W=K*4, H=K*2, c=document.createElement('canvas'); c.width=W; c.height=H; const x=c.getContext('2d',{willReadFrequently:true}); x.fillStyle='#fff';
  MD_GT.forEach((id,k)=>{ const X=(k%4+.5)*K, Y=((k>>2)+.5)*K; if (id==='arac') { x.fillRect(X-K*.3,Y-K*.3,K*.6,K*.6); return; } const q=MD.geo[id]; if (!q) return; const s=K*.86/(Math.max(UCAK[id].len,UCAK[id].span)), p=q.g.p, i=q.g.i; x.beginPath(); for (let t=0;t<i.length;t+=3) { const [a,b,d]=[i[t]*3,i[t+1]*3,i[t+2]*3], ters=(p[b]-p[a])*(p[d+2]-p[a+2])-(p[b+2]-p[a+2])*(p[d]-p[a])<0; for (const [j,e] of (ters?[a,d,b]:[a,b,d]).entries()) x[j?'lineTo':'moveTo'](X+p[e]*s,Y-p[e+2]*s); x.closePath(); } x.fill('nonzero'); });
  const d=x.getImageData(0,0,W,H).data, n=W*H; let A=new Float32Array(n); for (let i=0;i<n;i++) A[i]=d[i*4+3]; for (let t=0;t<2;t++) for (const s of [1,W]) { const B=new Float32Array(n); for (let i=0;i<n;i++) { let u=0; for (let j=-2;j<=2;j++) u+=A[i+j*s]||0; B[i]=u/5; } A=B; }
  const o=new Uint8Array(n*4); for (let i=0;i<n;i++) o[i*4+3]=A[i]; for (let i=0;i<n;i++) o[i*4]=A[i]; return MD.at={typedArray:o,width:W,height:H};
}
function mdGolgeKare(id,L,S){ const k=MD_GT.indexOf(id), b=id==='arac'?0:Math.max(UCAK[id].len,UCAK[id].span)/.86/2, sx=id==='arac'?S/1.2:b, sz=id==='arac'?L/1.2:b, g=mdGeo(); for (const [e,f] of [[-1,-1],[1,-1],[1,1],[-1,1]]) { g.p.push(e*sx,0,f*sz); g.n.push(0,1,0); g.z.push(9,0,0,0); g.t.push((k%4+.5+e*.5)/4,((k>>2)+.5-f*.5)/2); } g.i.push(0,2,1,0,3,2); return g; }
async function mdGolge(L,O,I){
  const V=C.UniformType, sh=new C.CustomShader({lightingModel:C.LightingModel.UNLIT,uniforms:{u_a:{type:V.FLOAT,value:.5},u_d:{type:V.SAMPLER_2D,value:new C.TextureUniform({...mdAtlas(),repeat:false})}},varyings:{v_t:C.VaryingType.VEC2},vertexShaderText:'void vertexMain(VertexInput vsInput, inout czm_modelVertexOutput vsOutput){ v_t=vsInput.attributes.texCoord_0; }',fragmentShaderText:'void fragmentMain(FragmentInput fsInput, inout czm_modelMaterial m){ m.diffuse=vec3(0.); m.alpha=texture(u_d,v_t).r*u_a; }'});
  const m=await C.Model.fromGltfAsync({url:mdGlb(L,O,1),basePath:'meydan/'+(++mdSay)+'/',customShader:sh,allowPicking:false,backFaceCulling:false,shadows:C.ShadowMode.DISABLED,environmentMapOptions:CEVRESIZ}); if (I) m.modelMatrix=mdMat(I,[O.x,O.y],O.h,0,0); return {m,sh};
}
const mdEg=(I,p,hdg,len,gen)=>{ const s=Math.sin(hdg), c=Math.cos(hdg); return yerEgim((f,l)=>mdH(I,[p[0]+s*f-c*l,p[1]+c*f+s*l]),len,gen); };   // yerdeki uçak ve araç da zeminin eğimine yatar
const mdMat=(I,p,h,hdg,pit,rol=0)=>{ const g=frM(I.a,p), x=axes(g.lat,g.lon,hdg,pit,rol), o=v3(g,visAlt(h)+hOff(g)); return new C.Matrix4(x.f[0],-x.r[0],x.u[0],o.x, x.f[1],-x.r[1],x.u[1],o.y, x.f[2],-x.r[2],x.u[2],o.z, 0,0,0,1); };
function mdH(I,p){ const g=frM(I.a,p), q=ELEV.on?flatAt(g,0,true):0; if (q!==undefined) return q; const h=scene.globe.getHeight(C.Cartographic.fromRadians(g.lon,g.lat)); return h!==undefined&&Math.abs(h-hAt(I,g))<6?h:hAt(I,g); }
/* hareketli uçağın eğimi yumuşak değişir; w yerdeyken 1 */
function mdEgY(q,h,dt){ const e=q.eg||(q.eg=Object.assign(q.eh?[...q.eh]:[0,0],{w:h<.5?1:0})), k=1-Math.exp(-dt*5); if (q.eh) for (let i=0;i<2;i++) e[i]+=(q.eh[i]-e[i])*k; e.w+=((h<.5?1:0)-e.w)*(1-Math.exp(-dt*(h<.5?5:1.6))); return e; }
/* ---- kurma ve silme ---- */
const mdAcik=()=>!!F&&(!F.uzay||!!F.kule)&&opt.yer!=='0'&&!window.LOCAL_TILES&&!isG();
function mdKaldir(q){ for (const k of ['m','g']) if (q&&q[k]) { scene.primitives.remove(q[k].m); q[k]=null; } }
function mdSil(){ MD.tur++; for (const q of MD.kum) mdKaldir(q); for (const q of MD.uc) mdKaldir(q); for (const q of MD.ar) mdKaldir(q); if (MD.I) for (const s of MD.I.stands) delete s.dolu; if (MD.nok) MD.nok.removeAll(); Object.assign(MD,{I:null,kum:[],ar:[],uc:[],yer:null,sonP:null,kur:0,pist:[],bek:0}); }
const mdYolda=(P,p,s0=0,e=45,s1=1e9)=>{ if (!P) return false; for (let i=0;i<P.p.length;i+=3) if (P.s[i]>=s0&&P.s[i]<=s1&&V2.dist(P.p[i],p)<e) return true; return false; };
function mdKur(I){
  mdSil(); MD.I=I; const tur=MD.tur, q1=opt.q==='1', enU=q1?10:DOKUNMA?34:48, P=F.ground?F.path:null, me=F.ground?toM(I.a,F):null, W2=F.P.span/2+14;
  const Y=MD.yer=mdYerler(I,F.kule?Math.round(enU*.6):enU,F.kule?kulDolu:p=>me&&V2.dist(p,me)<Math.max(F.P.len,F.P.span)*.5+16||mdYolda(P,p,0,W2)); for (const y of Y) if (y.st) y.st.dolu=1;
  const R=mdRast('a'+I.a.code), K=new Map(); for (const y of Y) { y.renk=mdRenk(TR_RENK[R()*TR_RENK.length|0]); const k=Math.round(y.c[0]/700)+'/'+Math.round(y.c[1]/700); (K.get(k)||K.set(k,[]).get(k)).push(y); }
  MD.kum=[...K.values()].map(L=>({L,c:[L.reduce((s,y)=>s+y.c[0],0)/L.length,L.reduce((s,y)=>s+y.c[1],0)/L.length],m:null,g:null,yuk:0}));
  const yol=mdYollar(I,Y,q1?2:6); MD.ar=yol.map((y,i)=>({y,k:0,s:R()*y[0].len,v:0,ad:['bagaj','yakit','otobus','bagaj','cekici','bagaj'][i%6],dur:R()*6,m:null,g:null,yuk:0})); MD.pist=mdPistler(I); return tur;
}
async function mdKumeYap(q){
  q.yuk=1; const tur=MD.tur, I=MD.I; try {
    const T=[...new Set(MD.kum.flatMap(k=>k.L.map(y=>y.tip)).concat(['dargovde']))]; for (const t of T) await mdUcak(t); if (tur!==MD.tur) return; const O={x:q.c[0],y:q.c[1],h:mdH(I,q.c)}, L=[], S=[], R=mdRast(q.c.join()+I.a.code);
    for (const y of q.L) { const M=UCAK[y.tip], u=Math.atan2(y.u[0],y.u[1]), h=y.h=mdH(I,y.c), n=[-y.u[1],y.u[0]], al=(b,s)=>V2.add(V2.add(y.c,y.u,b),n,s), G=MD.geo[y.tip], kuc=M.len<10, e=mdEg(I,y.c,u,M.len,M.span); L.push({g:G.g,x:y.c[0],y:y.c[1],h:h+M.ground,u,r:y.renk,e},{g:G.tk,x:y.c[0],y:y.c[1],h:h+M.ground,u,e}); S.push({g:mdGolgeKare(y.tip),x:y.c[0],y:y.c[1],h:h+.2,u,e}); if (kuc) continue;
      const kapi=M.len>30?M.eye[2]-2.6:M.len*.27, ka=M.gobek?M.gobek*.6:1.6, ek=(ad,b,s,a,hh,B)=>{ const p=al(b,s), hp=mdH(I,p), e=mdEg(I,p,u+a,B[0],20); L.push({g:mdArac(ad,hh),x:p[0],y:p[1],h:hp,u:u+a,e}); S.push({g:mdGolgeKare('arac',B[0],B[1]),x:p[0],y:p[1],h:hp+.2,u:u+a,e}); };
      if (y.kapi&&M.len>30) {                     // kapı köprüsü: duvardan sol ön kapıya
        const d=al(kapi,ka+1.5), t=V2.dot(y.duz,n)>0?y.duz:[-y.duz[0],-y.duz[1]], w=V2.add(y.kapi,t,Math.min(14,ka+9)), f=V2.sub(d,w), l=V2.len(f), g=mdGeo(), hk=M.ground+Math.min(.4,M.win[1]), c=mdRenk('#cfd4d8'), k=mdRenk('#59626a'); if (l>6&&l<55) { mdKutu(g,[0,hk,0],[2.7,2.6,l],20,c); mdKutu(g,[0,hk+.25,0],[2.74,.8,l*.9],20,k); mdKutu(g,[0,hk,l/2],[3.8,2.9,3.2],20,k); mdKutu(g,[0,hk/2-.6,l*.28],[.7,hk-1.2,.7],20,k); for (const x of [-1.1,1.1]) mdTeker(g,x,.55,l*.28,.55,.45); L.push({g,x:(d[0]+w[0])/2,y:(d[1]+w[1])/2,h,u:Math.atan2(f[0],f[1])}); } }
      else if (M.len>20) { const hk=M.ground-.6; ek('merdiven',kapi,ka+1+hk*.8,Math.PI/2,hk,[hk*1.6,2]); }
      const r=R(); if (r<.55) ek('yakit',-M.len*.02,-M.span*.27,R()<.5?0:Math.PI,0,[9,2.5]); if (R()<.6) ek('bagaj',M.len*.2,-(ka+4.5),R()<.5?0:Math.PI,0,[11,1.6]); if (y.kapi&&R()<.4) ek('cekici',M.len/2+4,0,Math.PI,0,[6,2.6]); }
    const m=await mdModel(L,O,I), g=await mdGolge(S,O,I); if (tur!==MD.tur) return; q.m=m; q.g=g; q.O=O; for (const k of [m,g]) scene.primitives.add(k.m); ambient(m.m);
  } catch (e) { console.warn('meydan',e); await new Promise(r=>setTimeout(r,6000)); } finally { q.yuk=0; }
}
/* tek hareketli parça (uçak ya da araç): gövde, takım ve gölge ayrı modeldir */
async function mdTekYap(q){
  q.yuk=1; const tur=MD.tur; try { const O={x:0,y:0,h:0}, L=[], S=[]; for (const id of ['dargovde',q.tip]) if (id) await mdUcak(id); if (q.gt) await mdUcak(q.gt); if (q.tip) { const M=UCAK[q.tip]; L.push({g:MD.geo[q.tip].g,x:0,y:0,h:M.ground,u:0,r:q.renk},{g:MD.geo[q.tip].tk,x:0,y:0,h:M.ground,u:0}); S.push({g:mdGolgeKare(q.gt||q.tip),x:0,y:0,h:.17,u:0}); } else { L.push({g:mdArac(q.ad),x:0,y:0,h:0,u:0}); S.push({g:mdGolgeKare('arac',q.ad==='otobus'?12:10,2.4),x:0,y:0,h:.15,u:0}); }
    const m=await mdModel(L,O), g=await mdGolge(S,O); if (tur!==MD.tur||q.bitti) return; m.m.show=g.m.show=false; q.m=m; q.g=g; for (const k of [m,g]) scene.primitives.add(k.m); ambient(m.m); } catch (e) { console.warn('meydan',e); await new Promise(r=>setTimeout(r,6000)); } finally { q.yuk=0; }
}
/* ---- pist sırası ----
   Oyuncunun pisti ve ondan bağımsız en yakın koşut pist işletilir. Oyuncuya her zaman yol verilir: pistteyken, son yaklaşmadayken ve yeni kalkmışken o pistte kimse kıpırdamaz. */
function mdPistler(I){
  if (!I.G||F.kule||gzKk()) return []; const w=F.ground&&!F.landed&&F.rwy&&F.rwy.I===I?F.rwy:F.plan&&F.plan.r&&F.plan.I===I?F.plan:null, r0=w?w.r:I.rws[0]; if (!r0||r0.len<1100) return []; const g0=w?w.g:Math.cos(r0.hdg-RZ.y)>=0?1:-1, o=[{r:r0,g:g0,ana:1,t:0}];
  for (const r of I.rws) if (r!==r0&&r.len>1500&&Math.abs(V2.cr(r.u,r0.u))<.05&&Math.abs(V2.cr(r0.u,V2.sub(r.A,r0.A)))>300) { o.push({r,g:V2.dot(r.u,r0.u)*g0>=0?1:-1,t:15}); break; } return o;
}
const mdBoyu=(w,p)=>{ const d=V2.sub(p,w.g>0?w.r.A:w.r.B); return [V2.dot(d,w.r.u)*w.g,V2.cr(w.r.u,d)]; };
const mdNok=(w,al)=>V2.add(w.g>0?w.r.A:w.r.B,w.r.u,al*w.g);
/* yol üstünde pist girişinden önceki bekleme noktası */
function mdBekleme(P,r){ let i=P.p.length-1; const uz=p=>{ const d=V2.sub(p,r.A), a=V2.dot(d,r.u); return Math.max(Math.abs(V2.cr(r.u,d)),-a,a-r.len); }; const e=r.w/2+48; while (i>0&&uz(P.p[i])<e) i--; return P.s[i]; }
function mdOyuncu(w){                                // oyuncunun bu pistle ilgisi: dolu mu, eşiğe uzaklığı
  const p=toM(MD.I.a,F), [al,y]=mdBoyu(w,p), agl=F.alt-F.gs, ust=al>-150&&al<w.r.len+150&&Math.abs(y)<w.r.w/2+45; if (F.ground) return {dolu:ust,d:1e9}; if (ust&&agl<500) return {dolu:true,d:0}; const d=Math.hypot(al,y); return {dolu:false,d:F.plan&&F.plan.r===w.r&&F.phase!=='climb'||al<300&&Math.abs(y)<2500?d:1e9}; }
const mdPistte=(w,q)=>q.w===w&&(q.d==='hiza'||q.d==='kos'||q.d==='tir'&&q.al<w.r.len*.75&&q.h<120||q.d==='yak'&&q.al>-2600||q.d==='rule'||q.d==='cik'&&Math.abs(mdBoyu(w,q.p)[1])<w.r.w/2+40);
function mdTip(I,w){ const r=Math.random(), L=w.r.len; return L<1700?'turboprop':L>2900&&r<.25?'genisgovde':r<.4?'turboprop':r<.5?'isjeti':'dargovde'; }
const mdYeni=(w,d,tip,x)=>{ const q={w,d,tip,renk:mdRenk(TR_RENK[Math.random()*TR_RENK.length|0]),v:0,s:0,al:0,h:0,pit:0,hdg:0,p:[0,0],t:0,dur:0,m:null,g:null,...x}; MD.uc.push(q); return q; };
const mdCikar=q=>{ q.bitti=1; mdKaldir(q); const i=MD.uc.indexOf(q); if (i>=0) MD.uc.splice(i,1); };
function mdOnculYarat(){                             // oyuncunun önünde, aynı yoldan piste giden uçak
  const w=MD.pist[0]; if (!w||!F.path||F.next!=='roll'||F.phase!=='taksi') return; const b=mdBekleme(F.path,w.r), s=Math.min(F.ps+230+F.P.len,b); if (s-F.ps<150) return; const tip=mdTip(MD.I,w); mdYeni(w,'taksi',tip,{P:F.path,s,bek:b,oncul:1,v:5});
}
function mdBekleyen(w){                              // pist başında sıra bekleyen uçak
  const I=MD.I; for (let k=0;k<3;k++) { const tip=mdTip(I,w), t=taxiOut(I,w.r,w.g,turnR(UCAK[tip])); if (!t||!t.path) continue; const P=t.path, b=mdBekleme(P,w.r); if (b<30) continue; const p=pathAt(P,b).p, benim=F.ground&&F.path; if (benim&&mdYolda(F.path,p,F.ps,65)||F.ground&&V2.dist(toM(I.a,F),p)<120||MD.uc.some(q=>q.d!=='yak'&&V2.dist(q.p,p)<90)||MD.yer.some(y=>V2.dist(y.c,p)<60)) continue; mdYeni(w,'taksi',tip,{P,s:b,bek:b}); return true; } return false;
}
function mdSira(w,dt){
  const o=mdOyuncu(w), U=MD.uc.filter(q=>q.w===w), pistDolu=o.dolu||MD.uc.some(q=>mdPistte(w,q)), taksi=w.ana&&F.ground&&!F.landed&&F.phase==='taksi'&&F.path, kalan=taksi?w.bk-F.ps:1e9, en=opt.q==='1'?2:DOKUNMA?4:6; w.t-=dt; w.o=o; w.dolu=pistDolu;
  if (w.ana&&F.path!==w.yp) { w.yp=F.path; w.bk=F.path&&F.next==='roll'?mdBekleme(F.path,w.r):0; }
  /* sıradaki kalkış: inen uçak ve oyuncu uzaktayken */
  const b=U.find(q=>q.d==='taksi'&&q.s>=q.bek-1), inen=U.some(q=>q.d==='yak'); if (b&&!pistDolu&&o.d>8500&&!U.some(q=>q.d==='yak'&&q.al>-5200)&&!(taksi&&!b.oncul&&kalan<120)&&!(w.ana&&F.ground&&!F.landed&&F.phase!=='taksi'&&F.v>1)) { b.t+=dt; if (b.t>3) { b.d='hiza'; b.t=0; } }
  if (w.t>0||MD.uc.length>=en) return; w.t=6;
  if (!inen&&!o.dolu&&o.d>22e3&&(!taksi||kalan/9>125+(U.some(q=>q.oncul&&q.d==='taksi')?35:0))&&!(w.ana&&F.ground&&!F.landed&&F.phase!=='taksi')&&U.filter(q=>q.d!=='park').length<3&&Math.random()<.6) { const tip=mdTip(MD.I,w), v=MD_VR[tip]*1.02; mdYeni(w,'yak',tip,{al:-(4200+Math.random()*2200),v}); w.t=70; }
  else if (!U.some(q=>q.d==='taksi')&&Math.random()<.7) mdBekleyen(w);
}
function mdYurut(q,dt){                              // bir uçağın hareketi
  const I=MD.I, w=q.w, vr=MD_VR[q.tip], L=UCAK[q.tip].len, me=toM(I.a,F), yer0=w.g>0?w.r.hdg:wrap(w.r.hdg+Math.PI); q.t0=(q.t0||0)+dt;
  const yolda=son=>{ let v=pathAt(q.P,q.s).v; const kal=son-q.s; v=Math.min(v,Math.sqrt(Math.max(0,2*.8*(kal-.3)))); const ile=pathAt(q.P,Math.min(q.s+L*.5+30,q.P.len)).p, yon=[Math.sin(q.hdg),Math.cos(q.hdg)]; let dur=false;
    if (F.ground) { const d=V2.sub(me,q.p), u=V2.len(d), e=(F.P.len+L)/2; if (u<e+45&&V2.dot(d,yon)>u*.25) dur=true; if (!q.oncul&&F.path&&F.v>.5&&F.phase==='taksi'&&mdYolda(F.path,ile,F.ps,40)&&!mdYolda(F.path,q.p,F.ps,40)) dur=true; }
    for (const o of MD.uc) if (o!==q&&o.d!=='yak'&&o.h<20) { const d=V2.sub(o.p,q.p), u=V2.len(d); if (u<L+45&&V2.dot(d,yon)>u*.5) dur=true; } if (dur) { v=0; q.dur+=dt; } else q.dur=0;
    q.v+=clamp(v-q.v,-2*dt,.8*dt); q.s=Math.min(son,q.s+q.v*dt); const b=Math.max(3,L*.3), a1=pathAt(q.P,q.s+b).p, a0=pathAt(q.P,q.s-b).p, d=V2.sub(a1,a0); q.p=pathAt(q.P,q.s).p; if (V2.len(d)>1) q.hdg=Math.atan2(d[0],d[1]); };
  if (q.d==='taksi') yolda(q.bek);
  else if (q.d==='hiza') { yolda(q.P.len); if (q.s>=q.P.len-.6) { q.al=mdBoyu(w,q.p)[0]; q.hdg+=wrap(yer0-q.hdg)*(1-Math.exp(-dt)); q.v=0; if ((q.t+=dt)>2.5) { q.d='kos'; q.t=0; } } }
  else if (q.d==='kos') { q.hdg=wrap(q.hdg+wrap(yer0-q.hdg)*(1-Math.exp(-dt))); const a=Math.max(2.1,vr*vr/(2*Math.max(500,(w.r.len-q.al)*.6))); q.v+=a*dt; q.al+=q.v*dt; const n=mdNok(w,q.al), y=mdBoyu(w,q.p)[1]*Math.exp(-dt); q.p=V2.add(n,[-w.r.u[1],w.r.u[0]],y); if (q.v>vr) { q.pit=Math.min(.16,q.pit+.07*dt); if (q.pit>.13) { q.d='tir'; q.vs=0; } } }
  else if (q.d==='tir') { q.v=Math.min(vr*1.35,q.v+1.2*dt); q.vs=Math.min(11,q.vs+2.5*dt); q.h+=q.vs*dt; q.al+=q.v*dt; q.pit+=(.17-q.pit)*dt*.5; q.p=mdNok(w,q.al); if (q.h>900||V2.dist(q.p,me)>9500) return mdCikar(q); }
  else if (q.d==='yak') { const td=Math.min(400,w.r.len*.16); if (!q.pas&&q.al>-900&&(w.o&&w.o.dolu||MD.uc.some(o=>o!==q&&o.w===w&&o.d!=='yak'&&mdPistte(w,o)))) q.pas=1; if (q.pas) { q.d='tir'; q.vs=0; return; } q.al+=q.v*dt; q.h=Math.max(0,(td-q.al)*.0524); const f=q.h<9; q.pit+=((f?.075:.035)-q.pit)*(1-Math.exp(-dt)); q.p=mdNok(w,q.al); q.hdg=yer0; if (q.al>=td) { q.h=0; q.d='rule'; q.t=0; const T=taxiIn(I,w.r,w.g,q.al,q.v,turnR(UCAK[q.tip])); q.T=T; if (T) T.stand.dolu=1; } }
  else if (q.d==='rule') { q.pit*=Math.exp(-dt*1.2); const cik=q.T?q.T.exit:w.r.len-120, k=cik-q.al; q.v=Math.max(q.T?8:5,Math.min(q.v-1*dt,Math.sqrt(64+2*2*Math.max(0,k-8)))); if (q.v>9&&q.v*q.v-64>2*2.4*Math.max(1,k)) q.v-=2.4*dt; q.al+=q.v*dt; q.p=mdNok(w,q.al); q.hdg=yer0; if (k<1) { const P=q.T&&q.T.make(q.p); if (!P) return mdCikar(q); q.P=P; q.s=0; q.d='cik'; } }
  else if (q.d==='cik') { yolda(q.P.len); if (q.s>=q.P.len-.5) { q.d='park'; q.t=0; } if (q.dur>40&&V2.dist(q.p,me)>250) return mdCikar(q); }
  if (q.h<1&&(q.ht=(q.ht||0)-dt)<0||q.zem===undefined) { q.ht=.25; q.zh=mdH(I,q.p); q.eh=mdEg(I,q.p,q.hdg||0,UCAK[q.tip].len,UCAK[q.tip].span); if (q.zem===undefined||q.d==='yak'&&q.h>60) q.zem=q.d==='yak'?mdH(I,mdNok(w,400)):q.zh; } if (q.zh!==undefined&&q.h<60) q.zem+=((q.d==='yak'?mdH(I,mdNok(w,clamp(q.al,0,400))):q.zh)-q.zem)*(1-Math.exp(-dt*4));
}
function mdAracYurut(a,dt){
  if (a.dur>0) { a.dur-=dt; a.v=0; } else { const P=a.y[a.k], me=toM(MD.I.a,F), q=pathAt(P,a.s); let v=q.v; const d=a.p?V2.sub(me,a.p):[1e9,0], u=V2.len(d); if (F.ground&&u<F.P.span*.5+32&&F.v>.5) v=0; a.v+=clamp(v-a.v,-4*dt,1.5*dt); a.s+=a.v*dt; if (a.s>=P.len-.8) { a.k^=1; a.s=0; a.v=0; a.dur=5+Math.random()*9; return; } }
  const P=a.y[a.k], b=3.5, d=V2.sub(pathAt(P,a.s+b).p,pathAt(P,a.s-b).p), n=[-d[1],d[0]], l=V2.len(d)||1, yan=(a.k?-1:1)*2.2; a.p=V2.add(pathAt(P,a.s).p,n,-yan/l*(a.k?-1:1)); if (l>1) { const h=Math.atan2(d[0],d[1]); a.hdg=a.hdg===undefined?h:wrap(a.hdg+wrap(h-a.hdg)*(1-Math.exp(-dt*2.5))); } if ((a.ht=(a.ht||0)-dt)<0) { a.ht=.5; a.zh=mdH(MD.I,a.p); } a.zem=a.zem===undefined?a.zh:a.zem+(a.zh-a.zem)*(1-Math.exp(-dt*4));
}
/* otopilotla taksi: öndeki uçağa yanaşma, dolu piste girme. Dönen: izin verilen hız */
function mdTaksiHiz(v){
  if (!MD.I||F.pI!==MD.I||!F.path) return v; const P=F.path; let dur=1e9, pist=false; for (const q of MD.uc) { if (q.d==='yak'||q.d==='tir'||q.d==='kos'||q.d==='rule') continue; const e=(UCAK[q.tip].len+F.P.len)/2+22, k=Math.max(24,(UCAK[q.tip].span+F.P.span)/2-4); if (q.oncul&&q.P===P&&q.s>F.ps) { dur=Math.min(dur,q.s-F.ps-e); continue; } for (let s=F.ps+8;s<Math.min(P.len,F.ps+180);s+=6) if (V2.dist(pathAt(P,s).p,q.p)<k) { dur=Math.min(dur,s-F.ps-e+k*.5); break; } }
  const w=MD.pist[0]; if (F.next==='roll'&&w&&w.r===(F.rwy&&F.rwy.r)&&w.bk) { const k=w.bk-F.ps; if (k>-2&&k<140&&MD.uc.some(q=>mdPistte(w,q)||q.w===w&&q.d==='yak'&&q.al>-4200)) { dur=Math.min(dur,k); pist=k<60; } }
  MD.bek=dur<2?(MD.bek||0)+1:0; if (pist&&F.v<3&&!F.mdS) { F.mdS=1; telSoyle('bekle',{p:F.rwy.id}); toast('Pist dolu, sıranı bekliyorsun',3500); } return dur<1e8?Math.min(v,Math.sqrt(Math.max(0,2*1.1*(dur-1)))):v;
}
/* "Taksiyi atla": sıra oyuncuya geçer, pist boşalır */
function mdAtla(){ if (!MD.I) return; for (const q of [...MD.uc]) if (q.w===MD.pist[0]&&(q.oncul||mdPistte(q.w,q)||q.d==='yak')) mdCikar(q); if (MD.pist[0]) MD.pist[0].t=60; }
/* canlı taksi: gerçek uçağın geçtiği yerde duran oyun uçağı kaldırılır */
function mdBosalt(N){
  const I=MD.I; if (!I||!MD.kum) return; const G=(Array.isArray(N[0])?N:[[N,F.P.span]]).map(([N,s])=>{ const T=N.slice(-6).map(p=>toM(I.a,p)); return [T.flatMap((p,i)=>i?[0,.25,.5,.75].map(f=>V2.add(T[i-1],V2.sub(p,T[i-1]),f)).concat([p]):[p]),s]; }), yak=(c,tip)=>G.some(([P,s])=>P.some(p=>V2.dist(p,c)<(UCAK[tip].span+s)/2*.85));   // N: noktalar ya da kule için [[noktalar, kanat açıklığı], ...]
  for (const q of MD.kum) { const L=q.L.filter(y=>!yak(y.c,y.tip)); if (L.length===q.L.length||q.yuk) continue; for (const y of q.L) if (!L.includes(y)&&y.st) delete y.st.dolu; q.L=L; mdKaldir(q); q.dh=0; }
  MD.yer=MD.yer.filter(y=>MD.kum.some(q=>q.L.includes(y))); MD.kum=MD.kum.filter(q=>q.L.length); for (const q of [...MD.uc]) if (q.h<5&&q.p&&yak(q.p,q.tip)) mdCikar(q);
}
function mdTick(dt){
  if (!mdAcik()) { if (MD.I) mdSil(); return; }
  const agl=F.alt-F.gs; if ((MD.t-=dt)<0) { MD.t=.7; if (MD.I) { const d=dist(MD.I.a,F); if (d>13e3||agl>2600||MD.fr!==F||!shown.includes(MD.I)) mdSil(); } if (!MD.I&&agl<1900) { let en=9e3,I=null; for (const J of shown) if (J.rws.length&&J.raw&&J.raw.length) { const d=dist(J.a,F); if (d<en) { en=d; I=J; } } if (I) { mdKur(I); MD.fr=F; mdOnculYarat(); if (MD.pist.length) { for (const w of MD.pist) mdBekleyen(w); if (MD.pist[0]) MD.pist[0].t=8; } } } }
  const I=MD.I; if (!I) return; const me=toM(I.a,F), ic=view.mode===8;
  for (const q of MD.kum) { const d=V2.dist(q.c,me); if (!q.m&&!q.yuk&&d<4200&&!MD.kum.some(k=>k.yuk)&&!(q.T>performance.now())) { mdKumeYap(q); break; } if (q.m) { const s=d<(DOKUNMA?3800:5200); q.m.m.show=s; q.g.m.show=s&&NIGHT.d<.85&&d<2600; if (MD.isik) { if (d<2200) { let t=0; for (const y of q.L) t+=mdH(I,y.c)-y.h; t/=q.L.length; if (Math.abs(t-(q.dh||0))>.03) { q.dh=t; for (const k of [q.m,q.g]) k.m.modelMatrix=mdMat(I,q.c,q.O.h+t,0,0); } } q.m.sh.setUniform('u_g',NIGHT.d); q.g.sh.setUniform('u_a',.5*(1-NIGHT.d)*(1-.6*(HV.isik===undefined?0:1-HV.isik))); ambient(q.m.m); } } }
  /* oyuncunun yolu değişince bekleyen uçak yolda kalmasın */
  if (F.path!==MD.sonP) { MD.sonP=F.path; if (F.ground&&F.path) for (const q of [...MD.uc]) if (!q.oncul&&q.d==='taksi'&&mdYolda(F.path,q.p,F.ps,(UCAK[q.tip].span+F.P.span)/2+6)) mdCikar(q); }
  if (!F.paused&&!F.over) { let T=Math.min(dt*(F.eff||1),6); const n=Math.ceil(T/.12); T/=n||1; for (let i=0;i<n;i++) { for (const w of MD.pist) mdSira(w,T); for (const q of [...MD.uc]) mdYurut(q,T); for (const a of MD.ar) mdAracYurut(a,T); } if (F.landed&&MD.pist[0]&&F.plan&&F.plan.r&&F.plan.I===I&&F.plan.r!==MD.pist[0].r&&!MD.uc.some(q=>q.w.ana)) MD.pist=mdPistler(I); }
  if (!MD.nok) MD.nok=scene.primitives.add(new C.PointPrimitiveCollection()); while (MD.nok.length<MD.uc.length*2) MD.nok.add({show:false,pixelSize:4}); const sn=performance.now()/1000, ge=NIGHT.d, zam=sn-(MD.is||0)>1; if (zam) MD.is=sn; MD.isik=zam;
  const yukV=()=>MD.uc.some(q=>q.yuk)||MD.ar.some(q=>q.yuk);
  MD.uc.forEach((q,i)=>{ if (!q.m&&!q.yuk&&MD.kum.every(k=>!k.yuk)&&!yukV()) mdTekYap(q); const z=(q.zem||0)+q.h, a=MD.nok.get(i*2), b=MD.nok.get(i*2+1), d=V2.dist(q.p,me), e=mdEgY(q,q.h,dt); if (q.m&&q.m.m) { const m=q.m.m; m.show=true; m.modelMatrix=mdMat(I,q.p,z,q.hdg,q.pit+e[0]*e.w,e[1]*e.w); if (zam) { q.m.sh.setUniform('u_g',ge); ambient(m); } const g=q.g.m; g.show=q.h<70&&ge<.85&&d<4000; if (g.show) { g.modelMatrix=mdMat(I,q.p,q.zem||0,q.hdg,e[0],e[1]); q.g.sh.setUniform('u_a',.5*(1-ge)*(1-q.h/70)); } }
    const M=UCAK[q.tip], cak=q.d!=='park'&&(sn+i*.31)%1.1<.12; a.show=cak&&!!q.m; if (cak) { a.position=v3(frM(I.a,q.p),visAlt(z+M.ground+(M.top_?M.top_[1]:1)+1.2)+hOff(F)); a.color=lc('kirmizi'); a.pixelSize=d<1500?6:4; } b.show=(q.d==='yak'||q.d==='kos'||q.d==='hiza'||q.d==='rule'||q.d==='tir')&&!!q.m; if (b.show) { const y=[Math.sin(q.hdg),Math.cos(q.hdg)], on=V2.dot(V2.unit(V2.sub(me,q.p)),y); b.show=on>.2; b.position=v3(frM(I.a,V2.add(q.p,y,M.len*.4)),visAlt(z+M.ground*.7)+hOff(F)); b.color=C.Color.WHITE; b.pixelSize=clamp(3+on*(ge>.3?9:5),3,12); } });
  for (let i=MD.uc.length*2;i<MD.nok.length;i++) MD.nok.get(i).show=false;
  for (const a of MD.ar) { const d=a.p?V2.dist(a.p,me):1e9; if (!a.m&&!a.yuk&&d<1800&&MD.kum.every(k=>!k.yuk)&&!yukV()) mdTekYap(a); if (a.m&&a.m.m) { const s=d<2600; a.m.m.show=s; a.g.m.show=s&&ge<.85&&d<1200; if (s) { if ((a.et=(a.et||0)-dt)<0) { a.et=.25; a.eh=mdEg(I,a.p,a.hdg||0,8,20); } const e=mdEgY(a,0,dt), M=mdMat(I,a.p,a.zem||0,a.hdg||0,e[0],e[1]); a.m.m.modelMatrix=M; if (a.g.m.show) a.g.m.modelMatrix=M; if (zam) { a.m.sh.setUniform('u_g',ge); a.g.sh.setUniform('u_a',.5*(1-ge)); ambient(a.m.m); } } } }
}
