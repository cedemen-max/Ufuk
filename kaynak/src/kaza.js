/* ---------- kaza fiziği ----------
   Ayar opt.kaza: '1' gerçekçi (varsayılan), '2' patlamasız, '0' kolay (yalnız "Yere çarptın" kartı). Yalnız elle uçarken ve yakıtsız inişte; otopilot kaza yapmaz, okulun kendi geri sarması vardır.
   Hafif sert iniş: tekerlek kırılır, uçak gövdesinin üstünde kayar (F.belly, F.kir). Ağır çarpma: F.kz dolar, uçak katı cisim olur; step() yalnız kazaStep'i, place() yalnız kazaYer'i çağırır.
   Cisim ekseni (a burun, b sol, c yukarı), dünya ekseni çarpma yerinde (doğu, kuzey, yukarı), metre. Dört bölge kopabilir: 0 ön gövde, 1 arka gövde ve kuyruk, 2 sol kanat, 3 sağ kanat.
   Kopan parça aynı GLB'nin kopyasıdır, öbür bölgeleri boya gölgelendiricisi gizler (u_km, u_kb). Patlama (kzPatla) yalnız depoda yakıt varken, karada ve ağır çarpmadadır. Kan ve yaralı yoktur (çocuklar da oynuyor); puan ve ceza ekleme. Binalara çarpma yoktur. */
const KZ={F:null,iz:[],it:0,mod:null,b:null,p:[],n:0,y:null,no:0}, KZ_AD=['burun','kuyruk','sol kanat','sağ kanat'], KZ_D=46, KZ_K=30, KZ_A=30;   // duman, kıvılcım, alev sayısı
const kazaAcik=()=>opt.kaza!=='0'&&!!F&&!F.ok&&!gosVar(), kzL=P=>clamp(P.climb*.75,6,11);
const vtop=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k], vnok=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2], vboy=a=>Math.hypot(a[0],a[1],a[2]);
/* deniz mi: yükseklik sıfır, pist ve havaalanı çevresi değil */
function kzSu(p=F){ if (!ELEV.on||isG()||flatAt(p,0,true)!==undefined) return false; const h=groundAt(p); return h!==undefined&&h<.7&&(elevAt(p,12)??1)<=.3&&(p!==F||!nearAir(p,2.5,a=>a.t!=='H'&&a.t!=='W').length); }
/* önündeki yamaca çarpma hızı (m/s): pistte ve düzde sıfır */
function kzYamac(){ if (F.v<15||rwAt(F)||flatAt(F,0,true)!==undefined) return 0; const a=groundAt(dest(F,F.hdg,30)), b=groundAt(dest(F,F.hdg,-6)); return a===undefined||b===undefined?0:Math.max(0,Math.atan((a-b)/36)-.07)*F.v; }
/* elle değme: 0 sorun yok, 1 tekerlek kırıldı, 2 kaza. step() içinden */
function kazaMi(sink){
  const P=F.P, L=kzL(P), y=kzYamac(), e=Math.max(0,sink)+y, r=Math.abs(F.roll), t=F.b.tip, sa=P.heli?22*D2R:Math.max(20*D2R,Math.atan2(F.b.ground+t[1],t[0])+8*D2R); KZ.e=e;
  KZ.y=y>sink&&y>4?'yamac':r>sa&&e<L*1.4?'kanat':'sert'; if (e>L||r>sa) return 2; return e>L*.8?F.tk&&F.gp>.9?1:P.heli||P.floats?0:2:0;
}
/* tekerlek kırıldı: gövde üstü kayar, gövdeye yumuşakça iner */
function kazaTeker(sink){ KZ.tc=F.t; sesOlay('carp'); F.kir=1; F.belly=true; F.by=F.b.ground-tekerOlc(F.b).gobek; F.gp=F.gc=0; F.ground=F.landed=true; F.sink=sink; F.gam=0; F.phase='yer'; F.flare=false; F.thr=0; F.pas=0; paintThr(); toast('Çok sert indin, tekerlekler kırıldı!',4000); }
/* ---- parça kopyaları ---- */
function kazaHazirla(){
  if (KZ.mod||!F.model||!F.model._gercek) return; const me=F, L=KZ.mod=[], P=F.P, n=P.heli?1:3;
  for (let i=0;i<n;i++) gercekModel(P).then(m=>{ if (F!==me||KZ.mod!==L) { m.destroy(); return; } m.show=false; m.backFaceCulling=false; const a=F.model._boya.uniforms; for (const k of ['u_gece','u_yr','u_uf','u_tp','u_gy','u_gr']) m._boya.setUniform(k,a[k].value); L.push(scene.primitives.add(m)); }).catch(e=>console.warn('kaza',e));
}
const kzHazir=()=>!!KZ.mod&&KZ.mod.length>=(F.P.heli?1:3);
function kzBolge(P,b){
  const L=P.len, R=Math.max(.5,(F.tk?tekerOlc(b).gobek:b.ground)), t=b.tip, zb=L*.12, h=P.heli?0:1, r=(P.r||1)*.75, u=b.tail, T=(P.heli?L*.45:Math.min(R,(P.r||1)*1.05));
  const B=[{m:.3+(h?0:.14),c:[L*.27,0,0],o:[r*r*.5,L*L*.012,L*L*.012],p:[[L*.48,0,-R*.25],[L*.3,0,-R],[L*.3,r,-R*.55],[L*.3,-r,-R*.55],[L*.3,0,T],[zb,0,-R],[zb,0,T]]},{m:.42+(h?0:.14),c:[-L*.17,0,0],o:[r*r*.5,L*L*.03,L*L*.03],p:[[zb,0,-R],[-L*.2,r,-R*.7],[-L*.2,-r,-R*.7],[-L*.48,0,Math.min(0,u[1])],[u[2],0,u[1]],[-L*.12,0,T],...(h?[[-L*.44,P.span*.16,R*.2],[-L*.44,-P.span*.16,R*.2]]:[])]}];
  const kz={high:T*.85,bi:0,mid:-R*.1}[P.wing]??-R*.6, my=lerp(kz,t[1],.5), mo=P.jets?Math.min(R*.45,(P.jets[0][1]||1)*2):.15;   // kanat kökünün yüksekliği, altındaki motor
  for (const s of h?[1,-1]:[]) B.push({m:.14,c:[t[2]*.45,s*t[0]*.42,lerp(kz,t[1],.42)],o:[t[0]*t[0]*.06,L*L*.004,t[0]*t[0]*.07],p:[[t[2],s*t[0],t[1]],[t[2]*.5+L*.05,s*t[0]*.5,my-mo],[t[2]*.5,s*t[0]*.5,my+.2],[L*.08,s*t[0]*.14,kz-.2],[-L*.08,s*t[0]*.14,kz-.2],[0,s*t[0]*.14,kz+.3],[t[2]*.8-L*.03,s*t[0]*.8,lerp(kz,t[1],.8)]]});
  return {B,zb,R};
}
function kzCisim(K,S){   // bölgelerden katı cisim: kütle, ağırlık merkezi, eylemsizlik, değme noktaları
  const Q=S.map(i=>K.B[i]), m=Q.reduce((t,q)=>t+q.m,0), c=[0,1,2].map(i=>Q.reduce((t,q)=>t+q.m*q.c[i],0)/m), I=[0,0,0], pt=[]; Q.forEach((q,j)=>{ const d=vtop(q.c,c,-1), k=vnok(d,d); for (let i=0;i<3;i++) I[i]+=q.m*(q.o[i]+k-d[i]*d[i]); for (const p of q.p) pt.push({r:vtop(p,c,-1),b:S[j]}); }); return {S,m,c,I,pt};
}
const kzDon=(R,a)=>[0,1,2].map(i=>R[0][i]*a[0]+R[1][i]*a[1]+R[2][i]*a[2]), kzGeri=(R,a)=>R.map(r=>vnok(r,a)), kzAci=(g,x)=>{ const q=kzGeri(g.R,x); return kzDon(g.R,q.map((v,i)=>v/g.I[i])); };
/* ---- başlat ---- */
function kazaBasla(neden){
  KZ.tc=F.t; const P=F.P, b=F.b, K=kzBolge(P,b), x=axes(F.lat,F.lon,F.hdg,F.pit,F.roll), su=kzSu(), en=a=>[vnok(a,x.E),vnok(a,x.N),vnok(a,x.U)], ch=Math.cos(F.gam)*F.v, vz=Math.min(0,F.vs);
  K.lat=F.lat; K.lon=F.lon; K.ax=x; K.ne=neden||KZ.y||'sert'; K.vs=-vz; K.e=Math.max(-vz,KZ.e||0); K.hiz=F.v; K.t=0; K.dur=0; K.kop=[]; K.su=su; K.Z=new Map(); K.T=Math.max(8,kzL(P)); K.son=-1; K.by=F.dist;
  const g=kzCisim(K,K.B.map((_,i)=>i)); g.R=[en(x.f),en(x.r).map(v=>-v),en(x.u)]; g.w=[0,0,0]; const o=[0,0,F.alt]; g.p=vtop(o,kzDon(g.R,g.c)); const s=K.e>18?clamp(18/K.e,.3,1):1; g.v=[Math.sin(F.hdg)*ch*s,Math.cos(F.hdg)*ch*s,vz]; g.m0=F.model; K.G=[g]; K.yz=F.gs;
  K.yk=opt.kaza==='1'&&!su&&P.id!=='planor'?F.yk?F.yk.k/F.yk.d:.5:0; if (K.yk<.003) K.yk=0; if (K.yk&&K.e>kzL(P)*1.25) K.pb=.22;
  F.kz=K; F.crash=1; F.auto=false; F.thr=F.thrShow=0; F.hop=0; F.warp=1; sesOlay('carp'); kazaHazirla(); if (view.mode!==0) setView(0); $('hud').classList.add('kaza'); paintHud(); paintThr(); warpMenu(false); viewMenu(false);
  const m=F.model; if (m&&m.ready) { m.show=true; for (const k of ['golge',...(F.tk?['takim']:[])]) { const n=m.getNode(k); if (n) n.show=false; } }
  const w=axes(F.lat,F.lon,0,0,0), y=v3(F,F.gs+hOff(F)), Y=[y.x,y.y,y.z]; for (let i=0;i<12;i++) kzToz(vtop(vtop(Y,w.E,(Math.random()-.5)*P.span*.6),w.N,(Math.random()-.5)*P.span*.6),w.U,su?[.92,.96,1]:[.6,.54,.46],P.len*.12,P.len*.45,su?1.6:3.5,su?7:3); if (!su) kzKiv(Y,w.U,10);
}
/* ---- zemin: 8 m'lik ızgara, her köşe bir kez okunur ---- */
const kzYer=(K,e,n)=>({lat:K.lat+n/RE,lon:K.lon+e/(RE*Math.cos(K.lat))});
function kzH(K,i,j){ const k=i+','+j; let h=K.Z.get(k); if (h===undefined) { h=groundAt(kzYer(K,i*8,j*8)); if (h===undefined||!Number.isFinite(h)) return K.yz; K.Z.set(k,h); } return h; }
function kzZemin(K,e,n){ const x=e/8, y=n/8, i=Math.floor(x), j=Math.floor(y), u=x-i, v=y-j, a=kzH(K,i,j), b=kzH(K,i+1,j), c=kzH(K,i,j+1), d=kzH(K,i+1,j+1), h=lerp(lerp(a,b,u),lerp(c,d,u),v), gx=lerp(b-a,d-c,v)/8, gy=lerp(c-a,d-b,u)/8, q=1/Math.hypot(gx,gy,1); return {h,n:[-gx*q,-gy*q,q]}; }
/* ---- fizik adımı ---- */
function kazaStep(dt){
  const K=F.kz, N=Math.max(1,Math.ceil(dt*120)), h=dt/N; K.t+=dt; if (K.bit) return; const es=K.G.map(g=>({g,p:g.p,R:g.R})); for (let i=0;i<N;i++) for (const g of [...K.G]) kzAdim(K,g,h);
  if (K.bek&&kzHazir()) { const [b,vn]=K.bek, g=K.G.find(g=>g.S.includes(b)); K.bek=null; if (K.t<2.5) kzKir(K,g,b,vn); }   // kopyalar çarpmadan sonra hazır oldu
  if (K.pb&&!K.pt&&K.t>=K.pb) kzPatla(K);
  let hz=0, q=0; for (const g of K.G) { hz=Math.max(hz,vboy(g.v)); q=Math.max(q,vboy(g.w)); }
  if (!Number.isFinite(hz+q)) { for (const s of es) if (K.G.includes(s.g)) Object.assign(s.g,{p:s.p,R:s.R,v:[0,0,0],w:[0,0,0]}); hz=q=0; }   // bozuk sayı çizimi durdurmasın
  K.hz=hz; F.v=vboy(K.G[0].v); K.dur=hz<(K.su?1.2:.7)&&q<.25?K.dur+dt:0;
  if (K.dur>.7||K.t>13) { K.bit=1; const me=F; setTimeout(()=>{ if (F===me&&F.kz===K) kazaKart(); },700); }
}
function kzAdim(K,g,h){
  g.v[2]-=G*h; let de=0, dn=null, su=0; const say=g.pt.length, yv=K.t>9?1-h*2:1;
  for (const q of g.pt) {
    const r=kzDon(g.R,q.r), x=g.p[0]+r[0], y=g.p[1]+r[1], z=g.p[2]+r[2], Z=kzZemin(K,x,y), d=Z.h-z; if (d<=0) continue; let v=vtop(g.v,cross3(g.w,r));
    const imp=j=>{ g.v=vtop(g.v,j,1/g.m); g.w=vtop(g.w,kzAci(g,cross3(r,j))); };
    if (K.su&&Z.h<.7) { su++; const k=Math.min(1,d/(K.R*.9)), a=g.m/say; imp([-v[0]*a*k*1.1*h,-v[1]*a*k*1.1*h,a*h*(G*k*2.1-v[2]*k*(v[2]<0?5:3))]); if (v[2]<-K.T*1.25) kzKir(K,g,q.b,-v[2]); continue; }
    const vn=vnok(v,Z.n); if (vn<0) { const kt=kzAci(g,cross3(r,Z.n)), em=1/g.m+vnok(cross3(kt,r),Z.n), j=-(1+(vn<-2?.12:0))*vn/em; imp(Z.n.map(c=>c*j)); v=vtop(g.v,cross3(g.w,r)); const t=vtop(v,Z.n,-vnok(v,Z.n)), s=vboy(t);
      if (s>.05) { const u=t.map(c=>c/s), ut=kzAci(g,cross3(r,u)), et=1/g.m+vnok(cross3(ut,r),u); imp(u.map(c=>-c*Math.min(.7*j,s/et))); } if (-vn>K.T*.8) kzKir(K,g,q.b,-vn); if (s>7&&(K.kt=(K.kt||0)-h)<0) { K.kt=.05; kzSurt(K,x,y,Z.h,s); } }
    if (d>de) { de=d; dn=Z.n; }
  }
  if (dn) { g.p=vtop(g.p,dn,Math.min(de*.25,.4)); const k=1-h*1.6; g.w=g.w.map(c=>c*k); } else if (su) { const k=1-h*1.8; g.w=g.w.map(c=>c*k); } if (yv<1) { g.v=g.v.map(c=>c*yv); g.w=g.w.map(c=>c*yv); }
  const wm=vboy(g.w); if (wm>5) g.w=g.w.map(c=>c*5/wm); g.p=vtop(g.p,g.v,h); const R=g.R.map(a=>vtop(a,cross3(g.w,a),h)), f=norm3(R[0]), l=norm3(vtop(R[1],f,-vnok(R[1],f))); g.R=[f,l,cross3(f,l)];
}
/* çarpan bölge yeterince sertse kopar: önce kanatlar, çok sertse gövde ortadan */
function kzKir(K,g,b,vn){
  if (g.S.length<2||K.t-K.son<.1) return; if (!kzHazir()) { if (!K.bek||K.bek[1]<vn) K.bek=[b,vn]; return; } if (K.G.length>KZ.mod.length) return; if (b<2) { if (vn<K.T*1.25) return; const ka=g.S.filter(x=>x>1); if (vn<K.T*1.7||!g.S.includes(1-b)) { if (!ka.length||!g.S.includes(1)||vn<K.T*1.45) return; b=ka[Math.random()*ka.length|0]; } else b=0; }
  K.son=K.t; const S=g.S.filter(x=>x!==b), Q=(A,gg)=>{ const y=kzCisim(K,A), d=kzDon(gg.R,vtop(y.c,gg.c,-1)); y.R=gg.R.map(a=>[...a]); y.p=vtop(gg.p,d); y.v=vtop(gg.v,cross3(gg.w,d)); y.w=[...gg.w]; return y; }, r=()=>Math.random()-.5, A=Q(S,g), B=Q([b],g), it=kzDon(g.R,vtop(B.c,A.c,-1)), u=vboy(it)||1, k=Math.min(4,1+vn*.12); B.v=vtop(vtop(B.v,it,k/u),[r()*2,r()*2,Math.random()*k]); B.w=vtop(B.w,[r(),r(),r()],1.6); A.m0=g.m0; A.v=A.v.map(c=>c*.93);
  if (K.yk&&!K.pb&&K.t<4) K.pb=K.t+.15;
  B.m0=KZ.mod[K.G.length-1]; K.G[K.G.indexOf(g)]=A; K.G.push(B); K.kop.push(KZ_AD[b]); if (F.model._gercek) F.model.backFaceCulling=false; for (const p of F.b.parts) { const n=F.model.getNode(p.name); if (n) n.show=false; } for (const q of K.G) kzMaske(q,K); sesOlay('kop');
  const o=kzDunya(K,B.p); for (let i=0;i<5;i++) kzToz(o,K.ax.U,[.42,.41,.4],F.P.len*.06,F.P.len*.3,2.6,3); kzKiv(o,K.ax.U,8);
}
/* patlama: kanat dibindeki depodan ateş topu, parlama, siyah duman; parçaları savurur, uçağı islendirir */
function kzPatla(K){
  K.pt=.001; const g=K.G.find(g=>g.S.includes(1)), U=K.ax.U, B=K.pB=clamp(F.P.len*.5,4.5,34)*(.75+.4*Math.min(1,K.yk)), r=()=>Math.random()-.5; sesOlay('patla'); K.son=-1; if (g.S.length>1) kzKir(K,g,g.S.includes(0)?0:g.S.find(b=>b>1),K.T*2);
  const x=K.ax, hv=vtop(vtop([0,0,0],x.E,g.v[0]*.9),x.N,g.v[1]*.9);   // ateş topu uçağın hızıyla ilerler, yavaşlar
  const o=vtop(kzDunya(K,[g.p[0],g.p[1],Math.max(g.p[2],kzZemin(K,g.p[0],g.p[1]).h)]),U,B*.12); for (const q of K.G) { const d=vtop(q.p,g.p,-1), k=vboy(d)||1; q.v=vtop(vtop(q.v,d,2.5/k),[r()*3,r()*3,2.5+Math.random()*2.5]); q.w=vtop(q.w,[r(),r(),r()],1.5); kzMaske(q,K); }
  kzAlev(vtop(o,U,B*.3),hv,B*.8,B*2.2,.32); for (let i=0;i<18;i++) { const d=vtop(vtop(vtop([0,0,0],K.ax.E,r()),K.ax.N,r()),U,Math.random()*.75); kzAlev(vtop(o,d,B*.55),vtop(vtop(hv,d,B*.9),U,B*.12),B*.3,B*(.75+Math.random()*.5),.9+Math.random()*.9); }
  for (let i=0;i<16;i++) { const d=vtop(vtop([0,0,0],K.ax.E,r()),K.ax.N,r()); kzToz(vtop(vtop(o,d,B*.7),U,Math.random()*B*.4),U,[.13,.12,.12],B*.35,B*(1.1+Math.random()*.6),5+Math.random()*2.5,B*(.16+Math.random()*.16)); const q=KZ.p[KZ.n]; if (q) q.v=vtop(q.v,hv,.75); } for (let i=0;i<3;i++) kzKiv(o,U,10);
}
function kzAlev(p,v,s0,s1,T){ const i=KZ_D+KZ_K+(KZ.na=((KZ.na||0)+1)%KZ_A); KZ.p[i]={p:[...p],v:[...v],U:F.kz.ax.U,t:0,T,s0,s1,al:1}; }
let kzAC=null; function kzADoku(){   // alev: beyazdan turuncuya, kenarı yumrulu
  if (kzAC) return kzAC; const c=kzAC=document.createElement('canvas'); c.width=c.height=128; const g=c.getContext('2d'); let s=7; const r=()=>(s=(s*16807)%2147483647)/2147483647, top=(x,y,R,a,b,k)=>{ const q=g.createRadialGradient(x,y,0,x,y,R); q.addColorStop(0,a+k+')'); q.addColorStop(.55,b+k*.7+')'); q.addColorStop(1,b+'0)'); g.fillStyle=q; g.fillRect(0,0,128,128); };
  for (let i=0;i<26;i++) { const a=r()*6.28, d=14+r()*24; top(64+Math.cos(a)*d,64+Math.sin(a)*d,12+r()*13,'rgba(255,190,110,','rgba(255,130,50,',.5); } for (let i=0;i<14;i++) { const a=r()*6.28, d=r()*20; top(64+Math.cos(a)*d,64+Math.sin(a)*d,10+r()*12,'rgba(255,255,235,','rgba(255,225,150,',.55); } return c;
}
/* patlamadan sonra enkaz: sönen alev ve yükselen duman */
function kzYan(K,dt){
  K.pt+=dt; const s=1-smooth(9,24,K.pt); if (K.pt<.7||s<=0) return; const B=K.pB, a=opt.q==='1'?2:1, r=()=>Math.random()-.5, U=K.ax.U, yer=(g,h)=>vtop(vtop(kzDunya(K,[g.p[0],g.p[1],kzZemin(K,g.p[0],g.p[1]).h+h]),K.ax.E,r()*B*.35),K.ax.N,r()*B*.35);
  if ((K.pa=(K.pa||0)-dt)<0) { K.pa=.09*a; const n=Math.min(2,K.G.length), g=K.G[Math.random()*n|0]; kzAlev(yer(g,B*.06),vtop([0,0,0],U,B*.22),B*.24*s,B*.1*s,.75+Math.random()*.4); }
  if ((K.pd=(K.pd||0)-dt)<0) { K.pd=.24*a; kzToz(yer(K.G[0],B*.2),U,[.15,.145,.14],B*.15,B*.62,5.5,B*.26); }
}
function kzMaske(g,K){ const m=g.m0; if (!m||!m._boya) return; const s=i=>g.S.includes(i)?1:0, P=F.P; m._boya.setUniform('u_km',new C.Cartesian4(s(0),s(1),P.heli?1:s(2),P.heli?1:s(3))); m._boya.setUniform('u_kb',new C.Cartesian4(1+(K.pt?.85:0),K.zb,(P.r||1)*1.12,P.heli?1e4:-P.len*(P.rear?.16:.3))); if (m!==F.model&&m.ready&&!m._kg) { m._kg=1; ambient(m); for (const k of ['golge','takim',...F.b.parts.map(p=>p.name)]) { const n=m.getNode(k); if (n) n.show=false; } } }
const kzDunya=(K,p)=>{ const y=kzYer(K,p[0],p[1]), q=v3(y,p[2]+hOff(y)); return [q.x,q.y,q.z]; };
/* ---- çizim: place() yerine ---- */
function kazaYer(dt){
  const K=F.kz; let e=[0,0,0], t=0; for (const g of K.G) { const m=g.m0, o=kzDunya(K,vtop(g.p,kzDon(g.R,g.c),-1)), x=K.ax, w=a=>vtop(vtop([a[0]*x.E[0],a[0]*x.E[1],a[0]*x.E[2]],x.N,a[1]),x.U,a[2]), [f,l,u]=g.R.map(w); if (g.S.includes(1)) { e=vtop(e,g.p,g.m); t+=g.m; }
    if (m) { if (m!==F.model&&m.ready&&!m._kg) kzMaske(g,K); m.show=true; m.modelMatrix=new C.Matrix4(f[0],l[0],u[0],o[0], f[1],l[1],u[1],o[1], f[2],l[2],u[2],o[2], 0,0,0,1); } }
  e=e.map(c=>c/t); K.or=K.or?vtop(K.or,vtop(e,K.or,-1),1-Math.exp(-dt*7)):e; const y=kzYer(K,K.or[0],K.or[1]); F.lat=y.lat; F.lon=y.lon; F.alt=K.or[2]; F.gs=kzZemin(K,K.or[0],K.or[1]).h; F.vs=0; if (!K.el&&!F.paused) { if (K.yw!==undefined&&Math.abs(view.yaw-K.yw)>.002) K.el=1; else { view.yaw=K.yw=view.yaw+(.95-view.yaw)*(1-Math.exp(-dt*.7)); } } view.idle=0;   // kamera yavaşça yana geçer; oyuncu sürükleyince bırakır
  F.pos=v3(F,K.or[2]+hOff(F)); if (K.pt&&K.pt<1.3&&opt.canli!=='0'&&!AZHAREKET.matches) { const k=(1-K.pt/1.3)**2*K.pB*.035, t=K.pt; F.pos=v3(F,K.or[2]+hOff(F)+k*Math.sin(t*47)); F.pos.x+=k*Math.sin(t*39); F.pos.y+=k*Math.sin(t*53+1); } F.ax=axes(F.lat,F.lon,F.hdg,0,0); sunLight(F.ax);
}
/* ---- toz, duman, kıvılcım ---- */
let kzKC=null; const kzKDoku=()=>{ if (kzKC) return kzKC; const c=kzKC=document.createElement('canvas'); c.width=c.height=32; const g=c.getContext('2d'), k=g.createRadialGradient(16,16,0,16,16,16); k.addColorStop(0,'rgba(255,250,225,1)'); k.addColorStop(.3,'rgba(255,190,80,.9)'); k.addColorStop(1,'rgba(255,120,20,0)'); g.fillStyle=k; g.fillRect(0,0,32,32); return c; };
function kzToz(p,U,c,s0,s1,T,yk=1.5){ if (opt.q==='1'&&c[0]>.2&&Math.random()<.5) return; const i=KZ.n=(KZ.n+1)%KZ_D, r=()=>(Math.random()-.5)*3; KZ.p[i]={p:[...p],v:vtop([r(),r(),r()],U,yk),U,t:0,T,s0,s1,c,a:c[0]<.2?.7:.62}; }
function kzKiv(p,U,n){ if (opt.q==='1') n>>=1; for (let k=0;k<n;k++) { const i=KZ_D+(KZ.no=(KZ.no+1)%KZ_K), r=()=>(Math.random()-.5)*14; KZ.p[i]={p:[...p],v:vtop([r(),r(),r()],U,3+Math.random()*7),U,t:0,T:.4+Math.random()*.6,k:1}; } }
function kzSurt(K,e,n,z,s){ const o=kzDunya(K,[e,n,z+.2]), U=K.ax.U, su=K.su&&z<.7; if (Math.random()<.5) kzToz(o,U,rwAt(F)?[.55,.55,.56]:[.6,.54,.46],F.P.len*.05,F.P.len*.2,1.8,1.5); if (!su&&s>14) kzKiv(o,U,2); if ((K.sk=(K.sk||0)-1)<0) { K.sk=5; sesOlay('surt',clamp(s/50,.2,1)); } }
function kazaTick(dt){
  if (KZ.F!==F) { kazaSil(); KZ.F=F; } if (!kazaAcik()&&!F.kz) return; const dur=F.paused;
  if (!dur&&!F.over&&!F.kz) { if (F.t-KZ.it>=1||F.t<KZ.it) { KZ.it=F.t; kzKayit(); } const y=F.alt-F.gs-F.b.ground, dy=(KZ.y0-y)/Math.max(dt,.005); KZ.y0=y; if (!F.auto&&!F.ground&&y<150&&(dy>kzL(F.P)*1.2&&y<dy*4||F.vs<-kzL(F.P)*.9&&y<-F.vs*4||Math.abs(F.roll)>.5&&y<25)) kazaHazirla(); }
  if (!dur&&F.belly&&F.ground&&F.v>6) { if (F.kir&&(KZ.bt=(KZ.bt||0)-dt)<0) { KZ.bt=.06; const x=F.ax, o=vtop([F.pos.x,F.pos.y,F.pos.z],x.u,-tekerOlc(F.b).gobek); kzKiv(vtop(o,x.f,(Math.random()-.5)*F.P.len*.4),x.u,2); if (Math.random()<.3) kzToz(o,x.u,[.55,.55,.56],F.P.len*.04,F.P.len*.16,1.6,1); } }
  const K=F.kz; if (K&&K.pt&&!dur) kzYan(K,dt); if (K&&K.t>1&&!K.pt&&!K.su&&!dur&&K.G.length>1&&(K.dt2=(K.dt2||0)-dt)<0) { K.dt2=opt.q==='1'?.8:.4; const g=K.G[Math.random()*K.G.length|0]; kzToz(kzDunya(K,vtop(g.p,[0,0,.5])),K.ax.U,[.36,.36,.37],F.P.len*.05,F.P.len*.24,5,3.2); }
  if (!KZ.p.some(q=>q)) { if (KZ.b) KZ.b.show=false; return; }
  if (!KZ.b) { KZ.b=scene.primitives.add(new C.BillboardCollection({scene})); for (let i=0;i<KZ_D+KZ_K+KZ_A;i++) KZ.b.add({image:i<KZ_D?dumanDoku():i<KZ_D+KZ_K?kzKDoku():kzADoku(),sizeInMeters:true,width:1,height:1,show:false,rotation:i<KZ_D||i>=KZ_D+KZ_K?i*2.4:0}); } KZ.b.show=true; const r=EF_RENK(NIGHT.d), ks=lerp(1,.22,smooth(.4,.95,NIGHT.d));
  for (let i=0;i<KZ_D+KZ_K+KZ_A;i++) { const q=KZ.p[i], e=KZ.b.get(i); if (!q) { e.show=false; continue; } if (!dur) q.t+=dt; const f=q.t/q.T; if (f>=1) { KZ.p[i]=null; e.show=false; continue; } if (!dur) { q.p=vtop(q.p,q.v,dt); q.v=q.k?vtop(q.v,q.U,-9.8*dt):q.v.map(c=>c*(1-dt*(q.al?.5:.35))); }
    e.position=c3(q.p); if (q.al) { e.width=e.height=lerp(q.s0,q.s1,Math.sqrt(f)); const u=smooth(.25,1,f); e.color=new C.Color(1-.45*u,1-.72*u,1-.85*u,.97*(1-smooth(.55,1,f)))   /* saydamlık 1 olursa Cesium derinlik yazar, sert kenarlı delik açılır */; } else if (q.k) { e.width=e.height=clamp(F.P.len*.012,.12,.5)*(1-f*.6); e.color=new C.Color(1,1,1,1-f*f); } else { e.width=e.height=lerp(q.s0,q.s1,Math.sqrt(f)); e.color=new C.Color(q.c[0]*r[0]*ks,q.c[1]*r[1]*ks,q.c[2]*r[2]*ks,q.a*smooth(0,.06,f)*(1-smooth(.35,1,f))); } if (!q.k) { const L=F.P.len; e.eyeOffset=new C.Cartesian3(0,0,-Math.min(e.width*.45,L*.7)); if (!e._yk||e._yk!==L) { e._yk=L; e.translucencyByDistance=new C.NearFarScalar(L*.3,0,L*.95,1); } } e.show=true; }   // yere girip kesilmesin, kameranın önünü kapatmasın
}
/* ---- geri sarma: uçuş saniyesinde bir kayıt, 45 saniye ---- */
const KZ_AL=['lat','lon','hdg','roll','gam','pit','v','vs','alt','gs','thr','ground','landed','phase','gp','gc','auto','t','dist','rolled','len','rwHdg','hop','rot','left','next','path','ps','pI','pas','warp','sink','back','tx','flare','def','defY','to','free','total','org','plan','sz'];
function kzKayit(){ const o={}; for (const k of KZ_AL) o[k]=F[k]; if (F.yk) o.yk={...F.yk}; o.acil=F.acil?{...F.acil}:null; KZ.iz.push(o); if (KZ.iz.length>45) KZ.iz.shift(); }
function kazaSar(sn){
  const t=(KZ.tc||F.t)-sn; let o=KZ.iz[0]; for (const q of KZ.iz) if (q.t<=t) o=q; if (!o) { yukaridan(); return; } KZ.iz=KZ.iz.filter(q=>q.t<=o.t); const {yk,...r}=o; kazaSil(1); Object.assign(F,r,{over:false,paused:false,belly:false,kir:0,by:0,gNow:undefined,still:0,uyT:0}); if (yk&&F.yk) F.yk=yk; F.auto=false; F.warp=1; if (F.phase!=='taksi'||!F.path) F.phase=F.ground?F.landed?'yer':F.phase:'nav'; KZ.it=F.t; $('pT').textContent=F.to?F.to.code:'Serbest'; view.hdg=F.hdg; if (F.to) setPlan(); paintHud(); paintThr(); toast('Geri sarıldı, kumanda sende',2600);
}
/* her şeyi eski haline getirir; ayni: aynı uçak uçmayı sürdürecek */
function kazaSil(ayni){
  if (KZ.mod) for (const m of KZ.mod) scene.primitives.remove(m); KZ.mod=null; if (KZ.b) KZ.b.show=false; KZ.p=[]; if (!ayni) { KZ.iz=[]; KZ.it=-9; } const K=F&&F.kz; if (!K) return; F.kz=null; F.crash=0; $('hud').classList.remove('kaza'); const m=F.model; if (m&&m.ready) { m.backFaceCulling=true; if (m._boya) { m._boya.setUniform('u_km',new C.Cartesian4(1,1,1,1)); m._boya.setUniform('u_kb',new C.Cartesian4()); } m._tkp=undefined; for (const p of F.b.parts) { const n=m.getNode(p.name); if (n) n.show=true; } }
}
/* ---- sonuç kartı ---- */
function kazaKart(){
  if (F.zor) return zorBitti(1); if (F.gor) return gorBitti(1); F.over=true; const K=F.kz, su=K.su&&!K.kop.length&&K.e<=kzL(F.P), kh=v=>opt.unit==='m'?n0(v*3.6)+' km/sa':n0(v/KT)+' knot';
  const [b,p]=su?['Suya indin','Uçak yüzüyor, can salları açıldı. Denize inerken burnu hafif yukarıda ve kanatları düz tutmak gerekir.']:K.su?['Suya çok sert indin','Suya inmeden önce iyice yavaşla ve kanatları düz tut.']:K.ne==='yamac'?['Yamaca çarptın','Dağlara yaklaşırken erken tırman. Ekrandaki yükseklik deniz seviyesinden ölçülür, altındaki yer yüksek olabilir.']:K.ne==='kanat'?['Kanadın yere değdi','Yere yaklaşırken kanatları düz tut, dönüşü daha yukarıda bitir.']:['Çok sert indin','Yere yaklaşınca gazı kıs ve burnu yavaşça kaldır; son metrelerde uçak süzülerek değmeli.'];
  card(b,p+(K.pt?' Kimseye bir şey olmadı, herkes uçaktan çıktı.':''),[['Alçalma hızı',opt.unit==='m'?`saniyede ${K.vs.toFixed(1).replace('.',',')} m`:`${n0(K.vs*196.85)} ft/dk`],['Uçağın hızı',kh(K.hiz)],...(su?[]:[['Kopan parça',K.kop.length?[...new Set(K.kop)].join(', '):'yok, uçak tek parça']])],[['15 saniye geri sar',()=>kazaSar(15)],['600 m yukarıdan devam et',yukaridan],['Ana ekran',goHome],['Etrafa bak',()=>{}]]);
}
