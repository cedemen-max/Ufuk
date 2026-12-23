/* ---------- Uçaklar: ölçüler, basit 3B modeller, üstten silüetler ----------
   Eksenler: +z burun, +y yukarı, +x sol kanat. Ölçüler metre, hızlar m/s. */
const KT = 0.514444;
const PLANES = [
  {id:'dargovde', name:'Dar gövdeli yolcu jeti', sub:'Çift motor, 180 koltuk', len:38, r:1.98, span:35, wing:'low', chord:[6.2,1.6], sweep:5.6, jets:[[5.8,1.06]], winglet:1, win:74, cruise:450*KT, max:480*KT, vr:140*KT, ceil:11600, climb:13, bank:30, acc:2.6, col:['#ffffff','#e4572e','#eef1f3']},
  {id:'genisgovde', name:'Geniş gövdeli yolcu jeti', sub:'Uzun menzil, 350 koltuk', len:70, r:3.05, span:65, wing:'low', chord:[11.5,2.3], sweep:12.5, jets:[[9.8,1.75]], win:116, cruise:490*KT, max:515*KT, vr:152*KT, ceil:12500, climb:11.5, bank:28, acc:2.4, col:['#ffffff','#0f5fa8','#eef1f3']},
  {id:'dev', name:'Çift katlı dev (A380 tarzı)', sub:'Dört motor, 500 koltuk', len:72.7, r:3.57, hi:1.19, span:79.8, wing:'low', chord:[17.6,3.6], sweep:15.6, jets:[[14.8,1.72],[25.8,1.72]], win:124, win2:1, fin:1.24, hstab:1.2, winglet:1, cruise:490*KT, max:515*KT, vr:150*KT, ceil:12800, climb:10.5, bank:27, acc:2.3, col:['#ffffff','#b3202c','#eef1f3']},
  {id:'supersonik', name:'Süpersonik yolcu jeti', sub:'Ses hızının iki katı', len:62, r:1.5, span:25.6, wing:'delta', chord:[29,1.2], sweep:26, under:1, win:100, needle:1, cruise:1150*KT, max:1200*KT, vr:190*KT, ceil:18000, climb:32, bank:30, acc:4.2, col:['#ffffff','#1c3f94','#f6f7f8']},
  {id:'isjeti', name:'İş jeti', sub:'Hızlı ve yüksek, 10 koltuk', len:18, r:.96, span:17.5, wing:'low', chord:[3.1,1.1], sweep:2.4, rear:1, tTail:1, winglet:1, win:40, winEvery:4, cruise:450*KT, max:500*KT, vr:112*KT, ceil:13500, climb:19, bank:35, acc:3.2, col:['#fbfbfa','#223a5e','#fbfbfa']},
  {id:'turboprop', name:'Bölgesel turboprop', sub:'Çift pervane, 70 koltuk', len:27, r:1.35, span:27, wing:'high', chord:[2.6,1.5], sweep:.25, props:[[4.1,.1]], tTail:1, win:56, cruise:275*KT, max:300*KT, vr:105*KT, ceil:7600, climb:8, bank:32, acc:2.2, col:['#ffffff','#0b7a75','#e9eef0']},
  {id:'kargo', name:'Ağır nakliye uçağı', sub:'Yüksek kanat, dört motor', len:53, r:3.1, span:52, wing:'high', chord:[9,3], sweep:8.5, jets:[[8.2,1.35],[16,1.35]], tTail:1, cruise:430*KT, max:460*KT, vr:130*KT, ceil:11500, climb:11, bank:30, acc:2.4, col:['#8f9aa3','#59646d','#848f98']},
  {id:'savas', name:'Savaş jeti', sub:'Tek motor, çok hızlı', len:15.2, r:.88, span:10, wing:'mid', chord:[5.4,1.2], sweep:3.9, fighter:1, needle:1, cruise:560*KT, max:1150*KT, vr:145*KT, ceil:15500, climb:80, bank:75, acc:9, col:['#7d8a94','#5d6972','#75828c']},
  {id:'egitim', name:'Eğitim uçağı', sub:'Tek pervane, 4 koltuk', len:8.3, r:.62, span:11, wing:'high', chord:[1.65,1.15], sweep:.15, nose:1, strut:1, gearFixed:1, cruise:110*KT, max:130*KT, vr:55*KT, ceil:4000, climb:4.5, bank:45, acc:2.2, col:['#f4f6f7','#d7263d','#d7263d']},
  {id:'akrobasi', name:'Akrobasi uçağı', sub:'Çift kanatlı, çok çevik', len:5.8, r:.46, span:6.4, wing:'bi', chord:[1.05,.85], sweep:.25, nose:1, gearFixed:1, cruise:140*KT, max:175*KT, vr:60*KT, ceil:4500, climb:13, bank:72, acc:4, col:['#e8402a','#ffffff','#ffffff']},
  {id:'deniz', name:'Deniz uçağı', sub:'Şamandıralı turboprop', len:13, r:.85, span:16, wing:'high', chord:[2.1,1.5], sweep:.1, nose:1, strut:1, floats:1, cruise:160*KT, max:185*KT, vr:65*KT, ceil:6000, climb:6, bank:42, acc:2.4, col:['#ffd21f','#15324a','#15324a']},
  {id:'planor', name:'Motorlu planör', sub:'Uzun kanat, sessiz ve yavaş', len:7.4, r:.36, span:18, wing:'mid', chord:[.95,.42], sweep:.05, tTail:1, cruise:70*KT, max:115*KT, vr:42*KT, ceil:6000, climb:3.2, bank:45, acc:1.6, col:['#ffffff','#ff7a1a','#ffffff']},
  {id:'helikopter', name:'Helikopter', sub:'Dikey kalkış ve iniş', len:11.5, r:1.15, span:11, heli:1, cruise:130*KT, max:150*KT, vr:0, ceil:4500, climb:9, bank:32, acc:3, col:['#f2f4f5','#d7263d','#d7263d']},
];

const hex = h => [1,3,5].map(i => { const v = parseInt(h.slice(i, i+2), 16)/255; return v <= .04045 ? v/12.92 : ((v+.055)/1.055)**2.4; });
const sub3 = (a,b) => [a[0]-b[0],a[1]-b[1],a[2]-b[2]], cross3 = (a,b) => [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const dot3 = (a,b) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2], norm3 = a => { const l = Math.hypot(...a)||1; return a.map(v => v/l); };

class Mesh {
  constructor(){ this.p=[]; this.n=[]; this.c=[]; }
  tri(a,b,c,na,nb,nc,col){
    const g = cross3(sub3(b,a),sub3(c,a));
    if (Math.hypot(...g) < 1e-9) return;
    if (dot3(g,[na[0]+nb[0]+nc[0],na[1]+nb[1]+nc[1],na[2]+nb[2]+nc[2]]) < 0) { [b,c]=[c,b]; [nb,nc]=[nc,nb]; }
    this.p.push(...a,...b,...c); this.n.push(...na,...nb,...nc); this.c.push(...col,...col,...col);
  }
  flat(pts,center,col){
    for (let i=1;i<pts.length-1;i++){
      let g = norm3(cross3(sub3(pts[i],pts[0]),sub3(pts[i+1],pts[0])));
      if (dot3(g,sub3(pts[0],center))<0) g = g.map(v=>-v);
      this.tri(pts[0],pts[i],pts[i+1],g,g,g,col);
    }
  }
  /* z ekseni boyunca döndürme yüzeyi. rings: [z, yarıçap, yMerkez, genişlikÇarpanı, yükseklikÇarpanı] */
  lathe(rings,seg,colf,cx=0){
    const at = (k,j) => { const [z,r,y=0,w=1,h=1]=rings[k], a=j/seg*Math.PI*2; return [cx+Math.sin(a)*r*w, y+Math.cos(a)*r*h, z]; };
    const nr = (k,j) => { const a=j/seg*Math.PI*2, A=rings[Math.max(0,k-1)], B=rings[Math.min(rings.length-1,k+1)], s=(B[1]-A[1])/((B[0]-A[0])||1e-6); return norm3([Math.sin(a),Math.cos(a),-s]); };
    for (let k=0;k<rings.length-1;k++) for (let j=0;j<seg;j++){
      const col = colf((rings[k][0]+rings[k+1][0])/2,(j+.5)/seg*360,k);
      const a=at(k,j),b=at(k+1,j),c=at(k+1,j+1),d=at(k,j+1);
      this.tri(a,b,c,nr(k,j),nr(k+1,j),nr(k+1,j+1),col); this.tri(a,c,d,nr(k,j),nr(k+1,j+1),nr(k,j+1),col);
      if (this.lit&&col===this.lit) { const o=(p,n)=>p.map((v,i)=>v+n[i]*.02*rings[k][1]), [A,B2,C2,D]=[o(a,nr(k,j)),o(b,nr(k+1,j)),o(c,nr(k+1,j+1)),o(d,nr(k,j+1))]; this.glow.tri(A,B2,C2,nr(k,j),nr(k+1,j),nr(k+1,j+1),col); this.glow.tri(A,C2,D,nr(k,j),nr(k+1,j+1),nr(k,j+1),col); }
    }
  }
  /* kanat/kuyruk: kesitler {x,y,z(hücum kenarı),c(veter),t(kalınlık)}; ax: kalınlık ekseni */
  loft(sec,col,ax='y',tipCol){
    const prof=[[0,0],[.08,.55],[.35,1],[.7,.6],[1,0],[.7,-.45],[.35,-.6],[.08,-.4]];
    const pt=(s,q)=>{ const o=q[1]*s.t/2; return ax==='y'?[s.x,s.y+o,s.z-q[0]*s.c]:[s.x+o,s.y,s.z-q[0]*s.c]; };
    for (let i=0;i<sec.length-1;i++){ const A=sec[i],B=sec[i+1];
      const cen=[(A.x+B.x)/2,(A.y+B.y)/2,(A.z+B.z)/2-(A.c+B.c)*.2];
      for (let j=0;j<8;j++){ const q=prof[j],w=prof[(j+1)%8]; const f=[pt(A,q),pt(B,q),pt(B,w),pt(A,w)];
        const g0=cross3(sub3(f[1],f[0]),sub3(f[3],f[0])); let g=norm3(Math.hypot(...g0)>1e-9?g0:cross3(sub3(f[2],f[1]),sub3(f[3],f[1])));
        const mid=(q[1]+w[1])/2, dir=ax==='y'?[0,mid,0]:[mid,0,0]; if (dot3(g,dir)<0) g=g.map(v=>-v);
        const cc=(i===sec.length-2&&tipCol)||col; this.tri(f[0],f[1],f[2],g,g,g,cc); this.tri(f[0],f[2],f[3],g,g,g,cc);
      } }
    const T=sec[sec.length-1], P=sec[sec.length-2], cen=[P.x,P.y,P.z-P.c/2];
    this.flat(prof.map(q=>pt(T,q)),cen,tipCol||col);
  }
  box(x,y,z,sx,sy,sz,col){
    const v=(i)=>[x+(i&1?sx:-sx)/2,y+(i&2?sy:-sy)/2,z+(i&4?sz:-sz)/2];
    for (const f of [[0,1,3,2],[4,5,7,6],[0,1,5,4],[2,3,7,6],[0,2,6,4],[1,3,7,5]]) this.flat(f.map(v),[x,y,z],col);
  }
  bar(a,b,w,col){ // ince çubuk
    const d=norm3(sub3(b,a)), u=norm3(cross3(d,Math.abs(d[1])<.9?[0,1,0]:[1,0,0])), v=cross3(d,u), c=[(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2];
    const q=(p,i)=>p.map((t,k)=>t+(u[k]*(i&1?1:-1)+v[k]*(i&2?1:-1))*w/2);
    for (const [i,j] of [[0,1],[1,3],[3,2],[2,0]]) this.flat([q(a,i),q(a,j),q(b,j),q(b,i)],c,col);
  }
}

function buildPlane(P){
  const body=new Mesh(), gear=new Mesh(), parts=[], top=[];      // top: silüet için çokgenler
  const [cMain,cAcc,cWing]=P.col.map(hex), dark=hex('#1b2630'), glass=hex('#12202c'), metal=hex('#aab4bb'), tire=hex('#16191c'), lit=glass.slice(); body.lit=lit; body.glow=new Mesh();
  const L=P.len, R=P.r, H=L/2, hi=P.hi||1;
  const poly=(pts,c)=>{ top.push([pts,c]); };
  const wheel=(x,y,z,r,w)=>{ gear.lathe([[ -w/2,0],[-w/2,r],[w/2,r],[w/2,0]].map(a=>[a[0],a[1]]),14,()=>tire); const n=gear.p.length; const cnt=14*3*2*9; for(let i=n-cnt;i<n;i+=3){ if(i<0) continue; const [a,b,c]=[gear.p[i],gear.p[i+1],gear.p[i+2]]; gear.p[i]=c+x;gear.p[i+1]=b+y;gear.p[i+2]=a+z; const [d,e,f]=[gear.n[i],gear.n[i+1],gear.n[i+2]]; gear.n[i]=f;gear.n[i+1]=e;gear.n[i+2]=d; } };
  const wheelS=(x,y,z,r,w)=>{ const m=new Mesh(); m.lathe([[-w/2,.001],[-w/2,r],[w/2,r],[w/2,.001]],14,()=>tire); for(let i=0;i<m.p.length;i+=9){ const P3=[],N3=[]; for(let k=0;k<3;k++){ const o=i+k*3; P3.push([x+m.p[o+2],y+m.p[o+1],z+m.p[o]]); N3.push([m.n[o+2],m.n[o+1],m.n[o]]); } gear.tri(P3[0],P3[1],P3[2],N3[0],N3[1],N3[2],tire); } };
  const prop=(x,y,z,r,n,name)=>{ const m=new Mesh(), d=new Mesh(); for(let i=0;i<n;i++){ const a=i/n*Math.PI*2,s=Math.sin(a),c=Math.cos(a); m.bar([s*r*.1,c*r*.1,0],[s*r,c*r,0],r*.085,dark); }
    m.lathe([[r*.2,.001],[r*.1,r*.1],[-r*.06,r*.13]],12,()=>cAcc); const seg=28; for(let i=0;i<seg;i++){ const a=i/seg*6.28319,b=(i+1)/seg*6.28319; d.tri([0,0,0],[Math.sin(a)*r,Math.cos(a)*r,0],[Math.sin(b)*r,Math.cos(b)*r,0],[0,0,1],[0,0,1],[0,0,1],hex('#dfe6ea')); }
    parts.push({name,pos:[x,y,z],axis:'z',mesh:m,disc:d}); poly([[x-r,z],[x+r,z],[x+r,z-.08*r],[x-r,z-.08*r]],'#1b2630'); };
  const nacelle=(x,y,z,r,l,col)=>{ body.lathe([[z+l*.5,r*.86],[z+l*.46,r],[z+l*.1,r*1.03],[z-l*.25,r*.82],[z-l*.5,r*.6]],18,(zz,a,k)=>k===0?metal:col,0+x); 
    const q=body.p.length; const ring=(zz,rr,c)=>{ for(let i=0;i<18;i++){ const a=i/18*6.28319,b=(i+1)/18*6.28319; const s=zz>z?1:-1; body.tri([x,0,zz],[x+Math.sin(a)*rr,Math.cos(a)*rr,zz],[x+Math.sin(b)*rr,Math.cos(b)*rr,zz],[0,0,s],[0,0,s],[0,0,s],c);} };
    ring(z+l*.42,r*.86,dark); ring(z-l*.49,r*.58,dark);
    return q; };
  const jet=(x,y,z,r,l,col)=>{ const s=body.p.length; nacelle(x,0,z,r,l,col); for(let i=s+1;i<body.p.length;i+=3) body.p[i]+=y; poly([[x-r,z+l/2],[x+r,z+l/2],[x+r*.75,z-l/2],[x-r*.75,z-l/2]],P.fighter?null:P.col[1]); };
  const surf=(sec,col,tip,hexc)=>{ for(const m of [1,-1]){ const s=sec.map(q=>({...q,x:q.x*m})); body.loft(s,col,'y',tip); poly([...s.map(q=>[q.x,q.z]),...[...s].reverse().map(q=>[q.x,q.z-q.c])],hexc); } };

  if (P.heli){
    const rings=[[4.6,.001,-.15],[4.35,.5,-.12],[3.7,.95,-.05],[2.7,1.12,.05],[1.2,1.18,.1],[-.4,1.12,.15],[-1.6,.8,.35],[-2.4,.42,.55],[-4,.28,.7],[-6.3,.17,.85],[-6.5,.001,.85]].map(([z,r,y])=>[z,r,y,.95,1.02]);
    body.lathe(rings,20,(z,a)=>{ const up=Math.min(a,360-a); if(z>2.2&&up<105&&z<4.5) return glass; if(z>.1&&z<1.9&&up>50&&up<88) return lit; return up>108&&z>-2?cAcc:cMain; });
    poly([...rings.map(r=>[r[1],r[0]]),...[...rings].reverse().map(r=>[-r[1],r[0]])],P.col[0]);
    body.loft([{x:0,y:.8,z:-5.5,c:1.1,t:.14},{x:0,y:2.2,z:-6.2,c:.7,t:.1}],cAcc,'x'); surf([{x:0,y:.75,z:-4.6,c:.7,t:.1},{x:1.3,y:.75,z:-4.7,c:.5,t:.07}],cAcc,null,P.col[1]);
    body.box(0,1.45,.3,.9,.6,1.9,cMain); body.bar([0,1.6,.4],[0,2.25,.4],.16,dark);
    for(const s of [1,-1]){ gear.bar([s*1.05,-1.75,2.6],[s*1.05,-1.75,-1.4],.11,dark); gear.bar([s*1.05,-1.75,2.6],[s*1.02,-1.5,3.05],.1,dark); for(const z of [1.7,-.5]) gear.bar([s*.7,-.8,z],[s*1.05,-1.75,z],.09,dark); }
    const m=new Mesh(),d=new Mesh(); for(let i=0;i<4;i++){const a=i*Math.PI/2; m.bar([Math.sin(a)*.2,0,Math.cos(a)*.2],[Math.sin(a)*5.5,0,Math.cos(a)*5.5],.2,dark);} 
    for(let i=0;i<36;i++){const a=i/36*6.28319,b=(i+1)/36*6.28319; d.tri([0,0,0],[Math.sin(a)*5.5,0,Math.cos(a)*5.5],[Math.sin(b)*5.5,0,Math.cos(b)*5.5],[0,1,0],[0,1,0],[0,1,0],hex('#dfe6ea'));}
    parts.push({name:'rotor',pos:[0,2.3,.4],axis:'y',mesh:m,disc:d}); const t=new Mesh(); for(let i=0;i<3;i++){const a=i*2.0944; t.bar([0,0,0],[0,Math.sin(a)*.95,Math.cos(a)*.95],.12,dark);} parts.push({name:'kuyruk',pos:[.28,1.55,-6.4],axis:'x',mesh:t});
    poly([[-5.5,.5],[5.5,.5],[5.5,.3],[-5.5,.3]],'#1b2630'); poly([[-.1,5.9],[.1,5.9],[.1,-5.1],[-.1,-5.1]],'#1b2630');
    return {body,gear,parts,top,ground:1.8,eye:[0,.55,3.9],win:[1.6,.4,1],tip:[1.15,-.2,1],tail:[0,2.1,-6.4],top_:[0,2.5,.4],root:[.5,-.9,3.6]};
  }

  /* gövde */
  const N=P.win||46, rings=[], nose=P.needle?.3:.13, tail=P.fighter?.9:(P.needle?.62:.66);
  for(let k=0;k<=N+8;k++){ const t=k<8?nose*.5*(k/8)**1.6:nose*.5+(1-nose*.5)*(k-8)/N; let r=1,y=0;
    if(t<nose){ const u=t/nose; r=P.needle?Math.sin(u*Math.PI/2)**.8:Math.sqrt(1-(1-u)**2)**(P.nose?.75:1.05); y=-(1-u)*.18; }
    else if(t>tail){ const u=(t-tail)/(1-tail); r=P.fighter?1-.18*u:1-(P.nose||P.id==='planor'?.82:.88)*u**1.35; y=P.fighter?0:(P.id==='kargo'?.75:.5)*u**1.4; }
    if(P.nose&&t<.04) r=Math.max(r,.42);
    rings.push([H-t*L,Math.max(.002,r*R),y*R,1,hi]); }
  rings[0][1]=.002; rings.push([-H-.001,.002,rings[rings.length-1][2],1,hi]);
  const every=P.winEvery||2, small=P.nose||P.id==='planor';
  body.lathe(rings,24,(z,a,k)=>{ const t=(H-z)/L, up=Math.min(a,360-a);
    if(small){ const s=P.id==='planor'?[.12,.3]:P.id==='akrobasi'?[.42,.56]:[.2,.5]; if(t>s[0]&&t<s[1]&&up<(P.wing==='high'?100:70)&&up>(P.wing==='high'?38:0)) return glass; if(P.wing==='high'&&t>s[0]&&t<s[0]+.07&&up<60) return glass; return up>100?cAcc:(t>.55&&up>70&&up<100?cAcc:cMain); }
    if(P.fighter){ if(t>.17&&t<.34&&up<62) return glass; return up>100?cAcc:cMain; }
    const w0=P.needle?.075:.028,w1=P.needle?.1:.055+(R<1.2?.035:0); if(t>w0&&t<w1&&up>(P.id==='dev'?20:8)&&up<72) return glass;
    if(P.win&&t>.1&&t<.78){ const row=up>72&&up<88||(P.win2&&up>42&&up<60); if(row&&k%every===0) return lit; }
    if(t>.8&&up<115&&P.id!=='kargo'&&t>.74+up*.0011) return cAcc;
    return up>128?cWing:cMain; });
  poly([...rings.map(r=>[r[1],r[0]]),...[...rings].reverse().map(r=>[-r[1],r[0]])],P.col[0]);

  /* kanatlar */
  const S=P.span/2,[cr,ct]=P.chord,th=cr*.13;
  const wy=P.wing==='high'?R*hi*.88:P.wing==='low'?-R*hi*.55:P.wing==='delta'?-R*.55:0;
  const dih=P.wing==='low'?S*.095:P.wing==='high'?(P.id==='kargo'?-S*.05:S*.02):P.id==='planor'?S*.05:0;
  const wz=H-L*(P.wing==='delta'?.36:P.fighter?.42:P.id==='planor'?.27:small?.26:P.tTail&&P.rear?.42:.35);
  if(P.wing==='delta') surf([{x:R*.4,y:wy,z:wz+cr*.02,c:cr,t:.75},{x:S*.45,y:wy,z:wz-cr*.42,c:cr*.56,t:.5},{x:S*.8,y:wy,z:wz-cr*.66,c:cr*.3,t:.3},{x:S,y:wy,z:wz-cr*.86,c:ct*1.6,t:.1}],cWing,null,P.col[2]);
  else { const mk=(y,s=1)=>{ const sec=[{x:R*.3,y,z:wz,c:cr,t:th}]; if(P.jets||P.rear) sec.push({x:S*.34,y:y+dih*.34,z:wz-P.sweep*.34,c:cr*.62,t:th*.62}); sec.push({x:S*s,y:y+dih*s,z:wz-P.sweep*s,c:ct,t:ct*.11}); 
      if(P.winglet) sec.push({x:S*1.02,y:y+dih+S*.085,z:wz-P.sweep-ct*.75,c:ct*.45,t:ct*.06}); surf(sec,cWing,P.winglet?cAcc:(small?cAcc:null),P.col[2]==='#ffffff'&&P.col[0]!=='#e8402a'?'#e4eaee':P.col[2]); };
    if(P.wing==='bi'){ mk(-R*.75,.95); const yT=R*2.6; mk(yT); for(const m of [1,-1]){ for(const dz of [.25,.75]) body.bar([m*S*.72,-R*.7,wz-cr*dz],[m*S*.72,yT,wz-cr*dz],.05,dark); body.bar([m*R*.5,R*.6,wz-cr*.3],[m*R*.9,yT,wz-cr*.3],.05,dark);} }
    else mk(wy);
    if(P.strut) for(const m of [1,-1]) body.bar([m*R*.8,-R*.75,wz-cr*.4],[m*S*.5,wy+dih*.5-.04,wz-cr*.35],.09,metal);
  }
  /* kuyruk */
  const ty=rings[rings.length-2][2], fh=P.fighter?2.7:P.needle?L*.12:small?R*2.5:P.tTail?L*.145:L*.155*(P.fin||1), fc=P.fighter?3:P.needle?L*.17:small?L*.16:L*.15, fz=-H+fc*1.15;
  const ySt=(P.id==='planor'?ty:R*hi*.55+ty*.4);
  body.loft([{x:0,y:ySt*.6,z:fz+fc*.12,c:fc*1.08,t:fc*.1},{x:0,y:ySt+fh,z:fz-fc*(small?.25:.72),c:fc*.45,t:fc*.045}],cAcc,'x');
  poly([[-.02*L*.25,fz],[.02*L*.25,fz],[.02*L*.2,-H-fc*.05],[-.02*L*.2,-H-fc*.05]],P.col[1]);
  const hs=P.fighter?3.1:small?P.span*(P.id==='planor'?.085:P.id==='akrobasi'?.2:.16):L*(P.tTail?.15:.18)*(P.hstab||1), hc=small?L*.1:P.fighter?2.4:L*.085;
  if(P.wing!=='delta'){ const y=P.tTail?ySt+fh*.97:P.fighter?0:ty*.7, z=P.tTail?fz-fc*.62:-H+hc*(P.fighter?.9:1.5);
    surf([{x:P.tTail?0:R*.25,y,z,c:hc,t:hc*.1},{x:hs,y:y+(P.tTail?0:hs*.05),z:z-hs*(small?.08:P.fighter?.55:.5),c:hc*.45,t:hc*.045}],P.tTail&&!P.rear&&P.id!=='kargo'?cMain:cWing,null,P.col[2]==='#ffffff'?'#e4eaee':P.col[2]); }
  /* motorlar */
  const wingAt=x=>{ const u=x/S; return {z:wz-P.sweep*u,y:wy+dih*u,c:u<.34&&(P.jets||P.rear)?cr*(1-.38*u/.34):cr*.62+(ct-cr*.62)*(u-.34)/.66}; };
  for(const [x,r] of P.jets||[]) for(const m of [1,-1]){ const w=wingAt(x),l=r*3.3,z=w.z+r*1.15,y=w.y-r*1.12; jet(x*m,y,z,r,l,cAcc); body.loft([{x:x*m,y:y+r*.9,z:z+l*.2,c:r*2.6,t:r*.22},{x:x*m,y:w.y+.02,z:w.z-.1,c:r*2.2,t:r*.18}],cWing,'x'); }
  for(const [x,r] of P.props||[]) for(const m of [1,-1]){ const w=wingAt(x),s=body.p.length; body.lathe([[w.z+2.3,.25],[w.z+2,.42],[w.z+1,.55],[w.z-2.2,.5],[w.z-3.6,.12]],16,()=>cAcc,x*m); for(let i=s+1;i<body.p.length;i+=3) body.p[i]+=w.y-.28; poly([[x*m-.5,w.z+2.2],[x*m+.5,w.z+2.2],[x*m+.4,w.z-3.2],[x*m-.4,w.z-3.2]],P.col[1]); prop(x*m,w.y-.28,w.z+2.35,1.95,6,'prop'+(m>0?'A':'B')); }
  if(P.rear) for(const m of [1,-1]){ jet(m*(R+.72),R*.45,-H+L*.27,.52,2.6,cMain); body.box(m*(R+.15),R*.45,-H+L*.26,.7,.14,1.4,cMain); }
  if(P.under) for(const x of [4.3,6.2]) for(const m of [1,-1]){ body.box(x*m,wy-.75,-H+L*.21,1.7,1.35,9.5,hex('#e5e8ea')); body.box(x*m,wy-.75,-H+L*.21+4.8,1.5,1.15,.1,dark); body.box(x*m,wy-.75,-H+L*.21-4.8,1.4,1.1,.1,dark); }
  if(P.fighter){ body.lathe([[-H+.4,.72],[-H-.45,.55],[-H-.46,.002]],18,(z,a,k)=>k?hex('#ff8a3d'):dark); body.loft([{x:0,y:-R*.8,z:H*.42,c:4.6,t:1.1},{x:0,y:-R*1.35,z:H*.36,c:4.2,t:.9}],cAcc,'x'); body.box(0,-R*1.12,H*.4,.95,.5,.1,dark); for(const m of [1,-1]) body.lathe([[wz-P.sweep+1.7,.002],[wz-P.sweep+1.3,.08],[wz-P.sweep-1.2,.08],[wz-P.sweep-1.25,.002]],8,()=>hex('#eef1f3'),m*(S+.06)); }
  if(P.nose) prop(0,-R*.12,H+.1,P.id==='akrobasi'?.98:P.floats?1.35:.95,P.floats?4:3,'prop');
  /* iniş takımı */
  let ground;
  if(P.floats){ for(const m of [1,-1]){ body.lathe([[H*.82,.002,.12],[H*.72,.3,.05],[H*.3,.46],[-H*.25,.4],[-H*.72,.05,.15]].map(a=>[a[0],a[1],(a[2]||0)-R-1.15,1,.9]),14,()=>cAcc,m*1.5); for(const z of [H*.4,-H*.1]) body.bar([m*R*.6,-R*.7,z],[m*1.5,-R-.85,z],.1,metal); poly([[m*1.5-.4,H*.75],[m*1.5+.4,H*.75],[m*1.5+.25,-H*.7],[m*1.5-.25,-H*.7]],P.col[1]); } ground=R+1.6; }
  else { const wr=P.len>60?.65:P.len>30?.55:P.len>20?.45:P.len>10?.32:.24, drop=P.jets||P.under?Math.max(R*.9,(P.jets?P.jets[0][1]*2.35+Math.max(0,-wy-dih*.2)-R*hi:0)+.5):Math.max(.55,R*.75); ground=R*hi+drop; if(P.id==='kargo') ground=R*hi+.9; if(P.id==='turboprop') ground=R*hi+.75;
    const gy=-ground+wr, tx=Math.max(R*1.25,P.len*.07); const tailDrag=P.id==='akrobasi';
    const strut=(x,z,n)=>{ gear.bar([x*.7,-R*.55*hi,z],[x,gy,z],wr*.35,metal); for(let i=0;i<n;i++) for(const s of [-1,1]) wheelS(x+s*wr*.55,gy,z+(i-(n-1)/2)*wr*2.3,wr,wr*.55); };
    const mz=tailDrag?H*.45:-H*(P.wing==='delta'?.24:P.rear?.16:.07)-(small?0:L*.02); strut(tx,mz,P.len>60?3:P.len>50?2:1); strut(-tx,mz,P.len>60?3:P.len>50?2:1); if(!tailDrag) strut(.001,H*(P.needle&&!P.fighter?.42:.76),1); }
  const er=rings.find(r=>H-r[0]>L*(P.needle?.1:small?.28:.05))||rings[6];
  return {body,gear,parts,top,ground,tip:[S,P.wing==='bi'?R*2.6:wy+dih,wz-P.sweep-(P.wing==='delta'?0:.2)],tail:[0,ty+.2,-H],top_:[0,R*hi+.15,0],root:[Math.max(R*1.15,S*.12),wy,wz+.3],eye:[0,R*hi*(small?.75:.55),P.nose?wz+.2:er[0]+.2],win:[R*1.02,R*.3,Math.max(wz-cr*(P.wing==='delta'?.45:1.2),-H*.6)]};
}

/* glTF (tek dosya, gömülü) */
function toGltf(b){
  const bufs=[],views=[],acc=[],meshes=[],nodes=[]; let off=0;
  const add=(arr,type)=>{ const f=new Float32Array(arr), n=type==='VEC3'?3:4, a={bufferView:views.length,componentType:5126,count:f.length/n,type}; if(type==='VEC3'){ a.min=[1e9,1e9,1e9];a.max=[-1e9,-1e9,-1e9]; for(let i=0;i<f.length;i++){const k=i%3; if(f[i]<a.min[k])a.min[k]=f[i]; if(f[i]>a.max[k])a.max[k]=f[i];} } views.push({buffer:0,byteOffset:off,byteLength:f.byteLength,target:34962}); bufs.push(new Uint8Array(f.buffer)); off+=f.byteLength; acc.push(a); return acc.length-1; };
  const mesh=(m,mat)=>{ meshes.push({primitives:[{attributes:{POSITION:add(m.p,'VEC3'),NORMAL:add(m.n,'VEC3'),COLOR_0:add(m.c,'VEC3')},material:mat,mode:4}]}); return meshes.length-1; };
  const root={name:'kok',children:[]}; nodes.push(root);
  const node=o=>{ nodes.push(o); root.children.push(nodes.length-1); return nodes.length-1; };
  node({name:'govde',mesh:mesh(b.body,0)}); if(b.gear.p.length) node({name:'takim',mesh:mesh(b.gear,0)});
  if(b.body.glow.p.length) node({name:'camlar',mesh:mesh(b.body.glow,2)});
  for(const p of b.parts){ node({name:p.name,translation:p.pos,mesh:mesh(p.mesh,0)}); if(p.disc) node({name:p.name+'-disk',translation:p.pos,mesh:mesh(p.disc,1)}); }
  const all=new Uint8Array(off); let o=0; for(const x of bufs){ all.set(x,o); o+=x.length; }
  let s=''; for(let i=0;i<all.length;i+=32768) s+=String.fromCharCode.apply(null,all.subarray(i,i+32768));
  return {asset:{version:'2.0'},scene:0,scenes:[{nodes:[0]}],nodes,meshes,accessors:acc,bufferViews:views,buffers:[{byteLength:off,uri:'data:application/octet-stream;base64,'+btoa(s)}],
    materials:[{pbrMetallicRoughness:{metallicFactor:.05,roughnessFactor:.55}},{pbrMetallicRoughness:{baseColorFactor:[1,1,1,.16],metallicFactor:0,roughnessFactor:1},alphaMode:'BLEND',doubleSided:true},{pbrMetallicRoughness:{baseColorFactor:[0,0,0,1],metallicFactor:0,roughnessFactor:1},emissiveFactor:[1,.74,.4]}]};
}
function silhouette(b){
  let a=1e9,c=1e9,d=-1e9,e=-1e9; for(const [q] of b.top) for(const [x,z] of q){ a=Math.min(a,x);d=Math.max(d,x);c=Math.min(c,-z);e=Math.max(e,-z); }
  const s=Math.max(d-a,e-c), cx=(a+d)/2, cy=(c+e)/2, k=100/s;
  const order=b.top.map((t,i)=>[t,i===0?1:0]);
  return `<svg viewBox="-53 -53 106 106" aria-hidden="true">`+[...b.top.slice(1),b.top[0]].filter(t=>t[1]).map(([q,f])=>`<path d="M${q.map(([x,z])=>((x-cx)*k).toFixed(1)+' '+((-z-cy)*k).toFixed(1)).join('L')}Z" fill="${f}" stroke="#10222e" stroke-width="1.1" stroke-linejoin="round"/>`).join('')+'</svg>';
}
