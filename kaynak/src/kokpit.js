/* ---------- kokpit: CSS 3B, kameraya kilitli, her uçağa ayrı düzen ----------
   Koordinat: pilotun gözü (0,0,0); x sağ, y yukarı, z ileri (metre). */
const KOK={el:null,k3:null,id:null,par:[],ins:[],dyn:[],S:1000,D:0,L:-1,bp:-.12,i:0,son:'',jt:[0,0],js:0,kur:0};
const kAdd=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]], kMul=(a,s)=>[a[0]*s,a[1]*s,a[2]*s], kDot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2], kCr=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const kNo=a=>{ const l=Math.hypot(a[0],a[1],a[2])||1; return [a[0]/l,a[1]/l,a[2]/l]; }, kSub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const kRx=t=>[0,-Math.cos(t),-Math.sin(t)];   // yüzeyde "aşağı" yönü: t kadar geriye yatık
const KF='ui-monospace,"SF Mono",Menlo,Consolas,monospace', KY='#44e08a', KM='#f070d8', KA='#ffc23d', KC='#5fd7ff';
function kMat(a,b,n,o,S){ const C=v=>[v[0],-v[1],-v[2]], A=C(a), B=C(b), N=C(n); return `matrix3d(${A[0]},${A[1]},${A[2]},0,${B[0]},${B[1]},${B[2]},0,${N[0]},${N[1]},${N[2]},0,${o[0]*S},${-o[1]*S},${-o[2]*S},1)`; }
/* yüzey: o sol üst köşe, a sağa, b aşağı birim vektör, w x h metre. bg css arka planı. Büyük yüzeyler parçalanır ki kameranın arkasına taşmasın */
function kYuz(o,a,b,w,h,bg,s={}){
  const S=KOK.S, par=s.ana||KOK.k3, n=kNo(kCr(a,b)), adim=s.tam?w:.42, k=Math.max(1,Math.ceil(w/adim-.01)), tw=w/k, ilk=[];
  for (let i=0;i<k;i++) {
    const e=document.createElement(s.tag||'div'), oi=kAdd(o,kMul(a,i*tw)); e.className='ky'+(s.cls?' '+s.cls:''); e.style.width=tw*S+'px'; e.style.height=h*S+'px';
    if (bg) { e.style.background=bg; if (k>1) { e.style.backgroundSize=`${w*S}px ${h*S}px`; e.style.backgroundPosition=`${-i*tw*S}px 0`; } }
    if (s.kes) e.style.clipPath=`polygon(${s.kes.map(p=>`${(p[0]*w-i*tw)*S}px ${p[1]*h*S}px`).join(',')})`;
    if (s.r) e.style.borderRadius=s.r; if (s.css) Object.assign(e.style,s.css);
    e.style.transform=kMat(a,b,n,oi,S); par.append(e);
    if (!s.ana) KOK.par.push({e,c:[oi,kAdd(oi,kMul(a,tw)),kAdd(oi,kMul(b,h)),kAdd(oi,kAdd(kMul(a,tw),kMul(b,h)))],g:1});
    ilk.push(e);
  }
  return ilk[0];
}
/* kanvas: gösterge ya da durağan doku */
function kKan(o,a,b,w,h,px,ciz,hz,s={}){ const c=kYuz(kAdd(o,kMul(kNo(kCr(a,b)),.002)),a,b,w,h,null,{...s,tag:'canvas',tam:1}); const r=w/h; c.width=Math.round(r>=1?px:px*r); c.height=Math.round(r>=1?px/r:px); const x=c.getContext('2d'); const g={c,x,ciz,hz:hz||0,t:Math.random()}; if (hz) KOK.ins.push(g); else ciz(x,c.width,c.height,KOK.d0); return g; }
/* dönen gruplar: lövye, gaz kolları, iplik */
function kGrup(o,ana){ const e=document.createElement('div'); e.className='ky kg'; (ana||KOK.k3).append(e); const g={e,o,R:null}; kGrupR(g,[[1,0,0],[0,1,0],[0,0,1]]); return g; }
function kGrupR(g,R){ g.e.style.transform=kMat(R[0],kMul(R[1],-1),kMul(R[2],-1),g.o,KOK.S); }
const kRotX=t=>[[1,0,0],[0,Math.cos(t),Math.sin(t)],[0,-Math.sin(t),Math.cos(t)]], kRotZ=t=>[[Math.cos(t),-Math.sin(t),0],[Math.sin(t),Math.cos(t),0],[0,0,1]], kRotY=t=>[[Math.cos(t),0,-Math.sin(t)],[0,1,0],[Math.sin(t),0,Math.cos(t)]];
const kMM=(A,B)=>{ /* sütun vektörleri: A*B */ const ap=(M,v)=>[M[0][0]*v[0]+M[1][0]*v[1]+M[2][0]*v[2],M[0][1]*v[0]+M[1][1]*v[1]+M[2][1]*v[2],M[0][2]*v[0]+M[1][2]*v[1]+M[2][2]*v[2]]; return B.map(c=>ap(A,c)); };

/* ---------- renk yardımcıları ---------- */
const kHex=h=>[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)];
const kTon=(h,k)=>{ const c=kHex(h).map(v=>Math.round(clamp(k>1?v+(255-v)*(k-1):v*k,0,255))); return `rgb(${c})`; };
const kKoy=(bg)=>`linear-gradient(rgba(3,7,11,var(--kk)),rgba(3,7,11,var(--kk))),${bg}`;   // gece kararması
function kDuz(h,yon='180deg',a=1.08,b=.86){ return kKoy(`linear-gradient(${yon},${kTon(h,a)},${kTon(h,b)})`); }

/* ---------- veri ---------- */
function kVeri(){ const kt=opt.unit==='kt', d=KOK.d||(KOK.d={}); d.kt=kt; d.spd=F.v*(kt?1.94384:3.6); d.alt=F.alt*(kt?3.28084:1); d.vs=F.vs*(kt?196.85:1); d.hdg=(F.hdg/D2R+360)%360; d.pit=(F.pit+(F.egp||0))/D2R; d.rol=F.roll/D2R; d.gam=F.gam/D2R;
  d.agl=Math.max(0,F.alt-F.gs-F.b.ground)*(kt?3.28084:1); d.auto=F.auto; d.n1=SES.n1; d.thr=F.thrShow||0; d.tk=F.tk; d.gp=F.tk?F.gp:1; d.gc=F.tk?F.gc:1; d.ground=F.ground; d.max=F.P.max*(kt?1.94384:3.6); d.vr=F.P.vr*(kt?1.94384:3.6);
  d.dst=F.to?F.to.code:''; d.brg=F.to?(course(F,F.to)/D2R+360)%360:null; d.dist=F.to?dist(F,F.to):0; d.eta=F.to&&F.v>5?d.dist/F.v:0; d.gs=F.ground?d.spd:Math.max(0,F.v-rzGuc()*Math.cos(RZ.y-F.hdg))*(kt?1.94384:3.6); d.ruz=rzGuc()*(kt?1.94384:3.6); d.ruy=((RZ.y*R2D)%360+360)%360; d.ils=ilsVeri(); d.tat=Math.round(15-6.5*F.alt/1000+(F.v*F.v)/2010); d.motor=KOK.motor||2;
  d.tur=clamp((F.trn||0)/D2R,-6,6); d.g=1/Math.max(.2,Math.cos(F.roll))+(F.gq||0); return d; }
KOK.d0={kt:false,spd:0,alt:0,vs:0,hdg:0,pit:0,rol:0,gam:0,agl:0,auto:true,n1:0,thr:0,tk:true,gp:1,gc:1,ground:true,max:900,vr:250,dst:'',brg:null,dist:0,eta:0,gs:0,tat:15,motor:2,tur:0,g:1};

/* ---------- gösterge çizimleri (hepsi bizim tasarım) ---------- */
function kYaz(x,s,X,Y,px,renk='#fff',hiz='center',kal=600){ x.font=`${kal} ${px}px ${KF}`; x.fillStyle=renk; x.textAlign=hiz; x.textBaseline='middle'; x.fillText(s,X,Y); }
function kRR(x,X,Y,w,h,r){ x.beginPath(); x.roundRect?x.roundRect(X,Y,w,h,r):x.rect(X,Y,w,h); }
function kEkranZemin(x,W,H){ x.fillStyle='#03060a'; x.fillRect(0,0,W,H); }
function kUfuk(x,cx,cy,w,h,pit,rol,ppd,r){   // yapay ufuk
  x.save(); kRR(x,cx-w/2,cy-h/2,w,h,r); x.clip(); x.translate(cx,cy); x.rotate(-rol*D2R); x.translate(0,pit*ppd);
  const D=Math.max(w,h)*2; let g=x.createLinearGradient(0,-D/2,0,0); g.addColorStop(0,'#0b4f9c'); g.addColorStop(1,'#3b8fd9'); x.fillStyle=g; x.fillRect(-D,-D,2*D,D);
  g=x.createLinearGradient(0,0,0,D/2); g.addColorStop(0,'#8a5a2c'); g.addColorStop(1,'#4d3017'); x.fillStyle=g; x.fillRect(-D,0,2*D,D);
  x.strokeStyle='#fff'; x.lineWidth=Math.max(1,w*.008); x.beginPath(); x.moveTo(-D,0); x.lineTo(D,0); x.stroke();
  for (let p=-40;p<=40;p+=2.5) { if (!p) continue; const y=-p*ppd, L=p%10===0?w*.22:p%5===0?w*.12:w*.06; if (Math.abs(y+pit*ppd)>h*.55) continue; x.beginPath(); x.moveTo(-L/2,y); x.lineTo(L/2,y); x.stroke(); if (p%10===0) { kYaz(x,Math.abs(p),-L/2-w*.06,y,w*.055,'#fff'); kYaz(x,Math.abs(p),L/2+w*.06,y,w*.055,'#fff'); } }
  x.restore();
}
function kUcakSimge(x,cx,cy,s,renk=KA){ x.save(); x.strokeStyle='#000'; x.fillStyle=renk; x.lineWidth=s*.06; const bar=(sx)=>{ x.beginPath(); x.moveTo(cx+sx*s*.95,cy-s*.07); x.lineTo(cx+sx*s*.35,cy-s*.07); x.lineTo(cx+sx*s*.35,cy+s*.22); x.lineTo(cx+sx*s*.25,cy+s*.22); x.lineTo(cx+sx*s*.25,cy+s*.07); x.lineTo(cx+sx*s*.95,cy+s*.07); x.closePath(); x.fill(); x.stroke(); }; bar(-1); bar(1); x.fillRect(cx-s*.07,cy-s*.07,s*.14,s*.14); x.strokeRect(cx-s*.07,cy-s*.07,s*.14,s*.14); x.restore(); }
function kSerit(x,X,Y,w,h,val,birim,tick,etk,ters,renk,hedef){   // hız ya da irtifa şeridi
  x.save(); x.fillStyle='#1b2530cc'; x.fillRect(X,Y,w,h); x.beginPath(); x.rect(X,Y,w,h); x.clip(); const cy=Y+h/2, ppu=h/(birim*2);
  x.strokeStyle='#fff'; x.lineWidth=Math.max(1,w*.02); const v0=Math.floor((val-birim)/tick)*tick;
  for (let v=v0;v<=val+birim;v+=tick) { if (v<0) continue; const y=cy-(v-val)*ppu, maj=Math.round(v/tick)%etk===0, ex=ters?X:X+w; x.beginPath(); x.moveTo(ex,y); x.lineTo(ex+(ters?1:-1)*w*(maj?.22:.12),y); x.stroke(); if (maj) kYaz(x,String(Math.round(v)),ters?X+w*.62:X+w*.4,y,w*.2,'#e8edf2',ters?'center':'center',500); }
  if (hedef!==undefined&&Math.abs(hedef-val)<birim*1.2) { const y=cy-(hedef-val)*ppu; x.fillStyle=KM; x.fillRect(ters?X:X+w-w*.1,y-h*.012,w*.1,h*.024); }
  x.restore(); x.fillStyle='#000'; x.strokeStyle=renk||'#fff'; x.lineWidth=Math.max(1.5,w*.025); const bh=h*.1; x.fillRect(X-2,cy-bh/2,w+4,bh); x.strokeRect(X-2,cy-bh/2,w+4,bh); kYaz(x,String(Math.round(val)),X+w/2,cy,w*.25,'#fff','center',700);
}
function gPFD(x,W,H,d){
  kEkranZemin(x,W,H); const cx=W*.5, cy=H*.5, aw=W*.5, ah=H*.58, ppd=ah/36;
  kUfuk(x,cx,cy,aw,ah,d.pit,d.rol,ppd,W*.03);
  // yatış ölçeği
  x.save(); x.translate(cx,cy); x.strokeStyle='#fff'; x.lineWidth=W*.006; const rr=ah*.47; x.beginPath(); x.arc(0,0,rr,-Math.PI/2-60*D2R,-Math.PI/2+60*D2R); x.stroke();
  for (const a of [-60,-45,-30,-20,-10,10,20,30,45,60]) { const t=a*D2R-Math.PI/2, L=Math.abs(a)%30===0?W*.035:W*.02; x.beginPath(); x.moveTo(Math.cos(t)*rr,Math.sin(t)*rr); x.lineTo(Math.cos(t)*(rr+L),Math.sin(t)*(rr+L)); x.stroke(); }
  x.fillStyle='#fff'; x.beginPath(); x.moveTo(0,-rr); x.lineTo(-W*.02,-rr-W*.03); x.lineTo(W*.02,-rr-W*.03); x.fill();
  x.rotate(-d.rol*D2R); x.fillStyle=Math.abs(d.rol)>35?KA:'#fff'; x.beginPath(); x.moveTo(0,-rr+2); x.lineTo(-W*.022,-rr+W*.035); x.lineTo(W*.022,-rr+W*.035); x.fill(); x.restore();
  kUcakSimge(x,cx,cy,aw*.42);
  // uçuş yolu işareti
  const fy=cy+(d.pit-d.gam)*ppd; x.strokeStyle=KY; x.lineWidth=W*.008; x.beginPath(); x.arc(cx,fy,W*.016,0,7); x.moveTo(cx-W*.016,fy); x.lineTo(cx-W*.045,fy); x.moveTo(cx+W*.016,fy); x.lineTo(cx+W*.045,fy); x.moveTo(cx,fy-W*.016); x.lineTo(cx,fy-W*.03); x.stroke();
  // şeritler
  const sp=d.kt?[60,10,2]:[110,20,2], al=d.kt?[600,100,5]:[180,20,5];
  kSerit(x,W*.035,cy-ah/2,W*.15,ah,d.spd,sp[0],sp[1],sp[2],false,'#fff');
  kSerit(x,W*.8,cy-ah/2,W*.16,ah,d.alt,al[0],al[1],al[2],true,'#fff');
  kYaz(x,d.kt?'KT':'KM/S',W*.11,cy-ah/2-H*.035,W*.042,KC,'center',600); kYaz(x,d.kt?'FT':'M',W*.88,cy-ah/2-H*.035,W*.042,KC,'center',600);
  // dikey hız
  const vsm=d.kt?2000:10, vy=clamp(d.vs/vsm,-1,1)*ah*.4; x.fillStyle='#1b2530cc'; x.fillRect(W*.965,cy-ah*.42,W*.03,ah*.84); x.strokeStyle='#fff'; x.lineWidth=W*.008; x.beginPath(); x.moveTo(W*.965,cy); x.lineTo(W*.995,cy-vy); x.stroke();
  if (Math.abs(d.vs)>(d.kt?100:.5)) kYaz(x,(d.vs>0?'+':'')+(d.kt?Math.round(d.vs/50)*50:d.vs.toFixed(1)),W*.88,d.vs>0?cy-ah/2-H*.08:cy+ah/2+H*.04,W*.042,'#fff');
  // yön şeridi
  const hy=H*.9, hw=W*.56; x.fillStyle='#1b2530cc'; x.fillRect(cx-hw/2,hy-H*.05,hw,H*.1); x.save(); x.beginPath(); x.rect(cx-hw/2,hy-H*.05,hw,H*.1); x.clip(); x.strokeStyle='#fff'; x.lineWidth=W*.006; const ppg=hw/50;
  for (let a=Math.floor((d.hdg-26)/5)*5;a<=d.hdg+26;a+=5) { const X=cx+(a-d.hdg)*ppg, m=((a%360)+360)%360; x.beginPath(); x.moveTo(X,hy-H*.05); x.lineTo(X,hy-H*.05+(m%10?H*.015:H*.03)); x.stroke(); if (m%10===0) kYaz(x,String(m/10).padStart(2,'0'),X,hy+H*.012,W*.04,'#e8edf2','center',500); }
  if (d.brg!==null) { const db=((d.brg-d.hdg+540)%360)-180; if (Math.abs(db)<26) { x.fillStyle=KM; x.fillRect(cx+db*ppg-W*.006,hy-H*.05,W*.012,H*.025); } }
  x.restore(); x.fillStyle='#000'; x.strokeStyle='#fff'; x.fillRect(cx-W*.055,hy-H*.065,W*.11,H*.045); x.strokeRect(cx-W*.055,hy-H*.065,W*.11,H*.045); kYaz(x,String(Math.round(d.hdg)%360).padStart(3,'0'),cx,hy-H*.042,W*.042,'#fff','center',700);
  // iniş hattı: alttaki elmas pist eksenini, sağdaki süzülüşü gösterir
  if (d.ils) { const E=(X,Y)=>{ x.fillStyle=KM; x.beginPath(); x.moveTo(X,Y-W*.02); x.lineTo(X+W*.02,Y); x.lineTo(X,Y+W*.02); x.lineTo(X-W*.02,Y); x.closePath(); x.fill(); }, ly=cy+ah/2-H*.015, lx=cx+aw/2-W*.03; x.strokeStyle='#fff'; x.lineWidth=W*.005; x.beginPath(); for (const i of [-2,-1,1,2]) { x.moveTo(cx+i*W*.07+W*.008,ly); x.arc(cx+i*W*.07,ly,W*.008,0,7); x.moveTo(lx+W*.008,cy+i*H*.09); x.arc(lx,cy+i*H*.09,W*.008,0,7); } x.stroke(); E(cx+d.ils.x*W*.14,ly); E(lx,cy-d.ils.y*H*.18); }
  // mod satırı
  const md=d.auto?[['SPD',KY],['NAV',KY],['PATH',KY]]:[['MAN','#fff'],['HDG','#fff'],['V/S','#fff']]; md.forEach(([s,c],i)=>{ kYaz(x,s,W*(.3+i*.2),H*.045,W*.045,c,'center',600); }); if (d.auto) { x.strokeStyle=KY; x.lineWidth=W*.005; x.strokeRect(W*.83,H*.018,W*.13,H*.055); kYaz(x,'A/P',W*.895,H*.046,W*.042,KY); }
  if (d.agl<(d.kt?2500:760)&&!d.ground) kYaz(x,String(Math.round(d.agl/(d.kt?10:5))*(d.kt?10:5)),cx,cy+ah/2-H*.04,W*.05,d.agl<(d.kt?200:60)?KA:'#fff','center',700);
}
function gND(x,W,H,d){
  kEkranZemin(x,W,H); const cx=W/2, cy=H*.8, R=H*.64, km=d.dist/(d.kt?1852:1000), rng=rdrMenzil(km,d.kt); let rn=0; x.save(); x.translate(cx,cy);
  x.save(); x.beginPath(); x.moveTo(0,H*.06); x.arc(0,0,R,-Math.PI*.95,-Math.PI*.05); x.closePath(); x.clip(); rn=rdrCiz(x,R,rng*(d.kt?1852:1000),F.hdg,W); x.restore();   // gerçek yağış ve trafik
  x.strokeStyle='#fff'; x.lineWidth=W*.006; x.beginPath(); x.arc(0,0,R,-Math.PI*.95,-Math.PI*.05); x.stroke();
  for (let a=0;a<360;a+=5) { const t=(a-d.hdg)*D2R-Math.PI/2; if (Math.sin(t)>-.1) continue; const L=a%10?W*.018:W*.035; x.beginPath(); x.moveTo(Math.cos(t)*R,Math.sin(t)*R); x.lineTo(Math.cos(t)*(R-L),Math.sin(t)*(R-L)); x.stroke(); if (a%30===0) kYaz(x,a===0?'N':a===90?'E':a===180?'S':a===270?'W':String(a/10),Math.cos(t)*(R-W*.075),Math.sin(t)*(R-W*.075),W*.05,'#fff','center',600); }
  x.setLineDash([W*.012,W*.012]); x.strokeStyle='#7d8a96'; x.beginPath(); x.arc(0,0,R/2,-Math.PI*.95,-Math.PI*.05); x.stroke(); x.setLineDash([]);
  if (d.brg!==null) { const t=(d.brg-d.hdg)*D2R-Math.PI/2, k=Math.min(1,km/rng), px=Math.cos(t)*R*k, py=Math.sin(t)*R*k; x.strokeStyle=KM; x.lineWidth=W*.01; x.beginPath(); x.moveTo(0,0); x.lineTo(px,py); x.stroke();
    if (k<1) { x.fillStyle=KM; x.save(); x.translate(px,py); x.rotate(Math.PI/4); x.fillRect(-W*.018,-W*.018,W*.036,W*.036); x.restore(); kYaz(x,d.dst,px+W*.06,py-W*.03,W*.045,KM,'left',600); } }
  x.fillStyle='#fff'; x.beginPath(); x.moveTo(0,-W*.04); x.lineTo(-W*.03,W*.03); x.lineTo(W*.03,W*.03); x.closePath(); x.fill();
  x.restore(); x.fillStyle='#000'; x.fillRect(cx-W*.06,H*.02,W*.12,H*.07); x.strokeStyle='#fff'; x.lineWidth=W*.005; x.strokeRect(cx-W*.06,H*.02,W*.12,H*.07); kYaz(x,String(Math.round(d.hdg)%360).padStart(3,'0'),cx,H*.056,W*.05,'#fff','center',700);
  kYaz(x,'GS',W*.04,H*.05,W*.04,'#fff','left',500); kYaz(x,String(Math.round(d.gs)),W*.12,H*.05,W*.05,'#fff','left',700);
  if (d.ruz>1.5) { kYaz(x,String(Math.round(d.ruy/10)*10||360).padStart(3,'0')+'/'+Math.round(d.ruz),W*.04,H*.11,W*.042,'#fff','left',600); x.save(); x.translate(W*.075,H*.175); x.rotate((d.ruy+180-d.hdg)*D2R); x.strokeStyle=KY; x.lineWidth=W*.008; x.beginPath(); x.moveTo(0,W*.03); x.lineTo(0,-W*.03); x.moveTo(-W*.014,-W*.012); x.lineTo(0,-W*.03); x.lineTo(W*.014,-W*.012); x.stroke(); x.restore(); }
  kYaz(x,String(rng/2),cx+R*.5*.72,cy-R*.5*.72,W*.035,'#9aa7b4','left',500);
  if (d.dst) { kYaz(x,d.dst,W*.96,H*.05,W*.05,KM,'right',700); kYaz(x,(km<100?km.toFixed(1):Math.round(km))+(d.kt?' NM':' KM'),W*.96,H*.11,W*.042,'#fff','right',600); if (d.eta) { const s=Math.round(d.eta/60); kYaz(x,`${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`,W*.96,H*.165,W*.042,KY,'right',600); } }
  rdrAlt(x,W,H,rn,W*.036);
}
function kYay(x,cx,cy,r,v,etiket,renk='#fff',W){ x.strokeStyle='#3b4652'; x.lineWidth=r*.16; const a0=Math.PI*.75, a1=Math.PI*2.25; x.beginPath(); x.arc(cx,cy,r,a0,a1); x.stroke(); x.strokeStyle=v>1.02?KA:renk; x.beginPath(); x.arc(cx,cy,r,a0,a0+(a1-a0)*clamp(v/1.1,0,1)); x.stroke(); x.strokeStyle='#e33'; x.lineWidth=r*.08; const ar=a0+(a1-a0)/1.1; x.beginPath(); x.moveTo(cx+Math.cos(ar)*r*.8,cy+Math.sin(ar)*r*.8); x.lineTo(cx+Math.cos(ar)*r*1.2,cy+Math.sin(ar)*r*1.2); x.stroke(); kYaz(x,(v*100).toFixed(1),cx,cy+r*.15,r*.42,'#fff','center',700); if (etiket) kYaz(x,etiket,cx,cy+r*.75,r*.3,KC,'center',600); }
function gMotor(x,W,H,d){
  kEkranZemin(x,W,H); const n=d.motor, r=Math.min(W/(n*2.4),H*.13); kYaz(x,'N1',W*.06,H*.07,W*.04,KC,'left',600);
  for (let i=0,ol=acilOlu(n);i<n;i++) { const cx=W*(i+.5)/n, j=Math.min(1.1,(i===ol?.04:d.n1)*(1+(i%2?.004:-.003))); kYay(x,cx,H*.2,r,j,'',undefined,W); kYay(x,cx,H*.48,r*.82,clamp(j*.82+.1,0,1.1),'EGT','#fff',W); }
  x.strokeStyle='#33404d'; x.lineWidth=2; x.beginPath(); x.moveTo(W*.04,H*.68); x.lineTo(W*.96,H*.68); x.stroke();
  if (d.tk) { const s=d.gp>=1?['DN',KY]:d.gp<=0&&!d.gc?['UP','#fff']:['···',KA]; kYaz(x,'GEAR',W*.18,H*.76,W*.045,KC); for (let i=0;i<3;i++) { x.strokeStyle=s[1]; x.lineWidth=2; x.strokeRect(W*(.08+i*.1),H*.8,W*.085,H*.07); kYaz(x,s[0],W*(.122+i*.1),H*.837,W*.04,s[1],'center',700); } }
  kYaz(x,'TAT',W*.6,H*.77,W*.04,KC,'left'); kYaz(x,(d.tat>0?'+':'')+d.tat+'°C',W*.94,H*.77,W*.045,'#fff','right',700);
  kYaz(x,'THR',W*.6,H*.86,W*.04,KC,'left'); kYaz(x,Math.round(d.thr*100)+'%',W*.94,H*.86,W*.045,'#fff','right',700);
  if (F&&F.yk) { const az=F.yk.k/F.yk.h<.4; kYaz(x,'FUEL',W*.6,H*.95,W*.04,az?KA:KC,'left'); kYaz(x,F.yk.k>=1000?(F.yk.k/1000).toFixed(1)+' T':Math.round(F.yk.k)+' KG',W*.94,H*.95,W*.045,az?KA:'#fff','right',700); }
}
function gBilgi(x,W,H,d){   // alt orta ekran: uçuş özeti
  kEkranZemin(x,W,H); kYaz(x,'CinAir',W*.5,H*.1,W*.08,'#fff','center',800); x.fillStyle=KOK.renk||'#e4572e'; x.fillRect(W*.3,H*.16,W*.4,H*.012);
  const satir=(i,a,b,c='#fff')=>{ kYaz(x,a,W*.08,H*(.28+i*.12),W*.045,KC,'left',600); kYaz(x,b,W*.92,H*(.28+i*.12),W*.05,c,'right',700); };
  const kmv=d.dist/(d.kt?1852:1000); satir(0,'ROTA',(F&&F.from?F.from.code:'')+' > '+(d.dst||'---')); satir(1,'KALAN',d.dst?(kmv<100?kmv.toFixed(1):Math.round(kmv))+(d.kt?' NM':' KM'):'---');
  satir(2,'SÜRE',d.eta?`${Math.floor(d.eta/3600)}:${String(Math.round(d.eta/60)%60).padStart(2,'0')}`:'---',KY); const t=new Date(); satir(3,'SAAT',`${String(t.getHours()).padStart(2,'0')}:${String(t.getMinutes()).padStart(2,'0')}`); satir(4,'YER',d.ground?'EVET':'HAYIR');
}
function gMFD(x,W,H,d){ gND(x,W,H,d); }
/* yuvarlak saatler */
function kKadran(x,W,o){ const c=W/2, R=W*.47; x.clearRect(0,0,W,W); let g=x.createRadialGradient(c,c*.8,R*.2,c,c,R); g.addColorStop(0,'#5c656d'); g.addColorStop(1,'#1a1e22'); x.fillStyle=g; x.beginPath(); x.arc(c,c,R,0,7); x.fill(); x.fillStyle='#0b0d10'; x.beginPath(); x.arc(c,c,R*.88,0,7); x.fill(); return {c,R:R*.86}; }
function kIbre(x,c,ang,L,w,renk='#f4f4f2'){ x.save(); x.translate(c,c); x.rotate(ang); x.fillStyle=renk; x.beginPath(); x.moveTo(-w,L*.18); x.lineTo(-w*.5,-L); x.lineTo(w*.5,-L); x.lineTo(w,L*.18); x.closePath(); x.fill(); x.restore(); x.fillStyle='#2b3036'; x.beginPath(); x.arc(c,c,w*1.6,0,7); x.fill(); }
function kOlcek(x,c,R,a0,a1,mn,mx,adim,etk,lab,bant){ const A=v=>(a0+(v-mn)/(mx-mn)*(a1-a0))*D2R; if (bant) for (const [v0,v1,r] of bant) { x.strokeStyle=r; x.lineWidth=R*.08; x.beginPath(); x.arc(c,c,R*.9,A(v0)-Math.PI/2,A(v1)-Math.PI/2); x.stroke(); }
  x.strokeStyle='#f2f2ee'; for (let v=mn,i=0;v<=mx+1e-6;v+=adim,i++) { const t=A(v), m=i%etk===0; x.lineWidth=m?R*.035:R*.018; x.beginPath(); x.moveTo(c+Math.sin(t)*R,c-Math.cos(t)*R); x.lineTo(c+Math.sin(t)*R*(m?.82:.9),c-Math.cos(t)*R*(m?.82:.9)); x.stroke(); if (m&&lab) kYaz(x,lab(+v.toFixed(3)),c+Math.sin(t)*R*.66,c-Math.cos(t)*R*.66,R*.17,'#f2f2ee','center',600); } return A; }
function gASI(x,W,H,d){ const {c,R}=kKadran(x,W), mx=Math.ceil(d.max*1.15/50)*50, A=kOlcek(x,c,R,20,340,0,mx,mx/40,5,v=>String(Math.round(v)),[[d.vr*.7,d.vr*1.3,'#e8e8e8'],[d.vr*.8,d.max*.85,'#2fb24c'],[d.max*.85,d.max,'#f2c230']]); kYaz(x,d.kt?'KNOTS':'KM/S',c,c+R*.35,R*.14,'#bbb'); kIbre(x,c,A(clamp(d.spd,0,mx)),R*.85,R*.05); }
function gALT(x,W,H,d){ const {c,R}=kKadran(x,W), A=kOlcek(x,c,R,0,360,0,10,.2,5,v=>v<10?String(v):''); const bir=d.kt?1000:100, v=d.alt; x.fillStyle='#000'; x.fillRect(c-R*.42,c+R*.18,R*.84,R*.26); kYaz(x,String(Math.round(v)).padStart(5,' '),c,c+R*.31,R*.22,'#fff','center',700); kYaz(x,d.kt?'FT':'M',c,c-R*.35,R*.14,'#bbb'); kIbre(x,c,A((v/bir)%10*1),R*.55,R*.07); kIbre(x,c,A(v/(bir/10)%10),R*.85,R*.04); }
function gVSI(x,W,H,d){ const {c,R}=kKadran(x,W), m=d.kt?2000:10, A=kOlcek(x,c,R,-170,-10,-m,m,m/10,5,v=>String(Math.abs(d.kt?v/1000:v))); kOlcek(x,c,R,-170,-10,-m,m,m/10,5,null); kYaz(x,d.kt?'×1000 FPM':'M/S',c+R*.3,c,R*.13,'#bbb'); kIbre(x,c,A(clamp(d.vs,-m,m))+Math.PI/2+Math.PI/2+Math.PI,R*.85,R*.05); }
function gAI(x,W,H,d){ const {c,R}=kKadran(x,W); x.save(); x.beginPath(); x.arc(c,c,R*.98,0,7); x.clip(); kUfuk(x,c,c,R*2,R*2,d.pit,d.rol,R/30,0); x.restore(); x.strokeStyle='#f2f2ee'; x.lineWidth=R*.03; x.beginPath(); x.arc(c,c,R*.98,0,7); x.stroke(); kUcakSimge(x,c,c,R*.6,KA); }
function gHI(x,W,H,d){ const {c,R}=kKadran(x,W); x.save(); x.translate(c,c); x.rotate(-d.hdg*D2R); x.strokeStyle='#f2f2ee'; for (let a=0;a<360;a+=5) { const t=a*D2R, m=a%30===0; x.lineWidth=R*(m?.035:.018); x.beginPath(); x.moveTo(Math.sin(t)*R,-Math.cos(t)*R); x.lineTo(Math.sin(t)*R*(a%10?.92:.84),-Math.cos(t)*R*(a%10?.92:.84)); x.stroke(); if (m) { x.save(); x.rotate(t); kYaz(x,a===0?'N':a===90?'E':a===180?'S':a===270?'W':String(a/10),0,-R*.68,R*.18,'#f2f2ee','center',700); x.restore(); } }
  if (d.brg!==null) { x.rotate(d.brg*D2R); x.fillStyle=KM; x.fillRect(-R*.03,-R*.98,R*.06,R*.2); } x.restore(); x.strokeStyle=KA; x.lineWidth=R*.05; x.beginPath(); x.moveTo(c,c-R); x.lineTo(c,c-R*.75); x.stroke(); kUcakSimge(x,c,c,R*.35,'#f2f2ee'); }
function gTC(x,W,H,d){ const {c,R}=kKadran(x,W); x.strokeStyle='#f2f2ee'; x.lineWidth=R*.04; for (const a of [-20,0,20]) { const t=(a-90)*D2R; x.beginPath(); x.moveTo(c+Math.cos(t+Math.PI/2+Math.PI)*R*.0,c); } kYaz(x,'L',c-R*.7,c+R*.32,R*.18); kYaz(x,'R',c+R*.7,c+R*.32,R*.18); kYaz(x,'2 MIN',c,c+R*.62,R*.13,'#bbb');
  for (const s of [-1,1]) { x.save(); x.translate(c,c); x.rotate(s*20*D2R); x.fillRect(s*R*.62,-R*.02,s*R*.25,R*.05); x.restore(); } x.fillStyle='#f2f2ee'; x.fillRect(c-R*.87,c-R*.02,R*.22,R*.05); x.fillRect(c+R*.65,c-R*.02,R*.22,R*.05);
  x.save(); x.translate(c,c); x.rotate(clamp(d.tur/3,-1.4,1.4)*20*D2R); x.fillStyle='#f2f2ee'; x.fillRect(-R*.6,-R*.03,R*1.2,R*.07); x.beginPath(); x.arc(0,0,R*.1,0,7); x.fill(); x.fillRect(-R*.02,-R*.25,R*.04,R*.2); x.restore();
  x.fillStyle='#d6d2c4'; kRR(x,c-R*.45,c+R*.32,R*.9,R*.16,R*.08); x.fill(); x.fillStyle='#111'; x.beginPath(); x.arc(c,c+R*.4,R*.065,0,7); x.fill(); }
function gRPM(x,W,H,d){ const {c,R}=kKadran(x,W), A=kOlcek(x,c,R,-130,130,0,35,1,5,v=>String(v/5|0? v/10:v/10),[[21,27,'#2fb24c'],[27,28,'#e33']]); kYaz(x,'RPM',c,c+R*.4,R*.15,'#bbb'); kYaz(x,'×100',c,c+R*.58,R*.12,'#bbb'); kIbre(x,c,A(6+d.n1*21.5),R*.85,R*.05); }
function gN1(x,W,H,d,i=0){ if (i===acilOlu(ACIL_MOTOR[F.P.id])) d={...d,n1:.04}; const {c,R}=kKadran(x,W), A=kOlcek(x,c,R,-140,140,0,110,5,4,v=>String(v/10),[[100,110,'#e33']]); kYaz(x,'N1 '+(i+1),c,c+R*.42,R*.15,'#bbb'); kIbre(x,c,A(d.n1*100*(1+(i%2?.004:-.004))),R*.85,R*.05); }
function gVario(x,W,H,d){ const {c,R}=kKadran(x,W), m=d.kt?10:5, A=kOlcek(x,c,R,-150,150,-m,m,m/10,5,v=>String(Math.abs(v))), vv=d.kt?d.vs/101.27:d.vs; x.fillStyle='#2fb24c'; kYaz(x,'VARIO',c,c+R*.42,R*.15,'#bbb'); kYaz(x,(vv>=0?'+':'')+vv.toFixed(1),c,c-R*.38,R*.18,vv>=0?'#7dff9e':'#ff8f7a','center',700); kIbre(x,c,A(clamp(vv,-m,m))-Math.PI/2,R*.88,R*.05,'#ff9b2e'); }
function gG(x,W,H,d){ const {c,R}=kKadran(x,W), A=kOlcek(x,c,R,-150,150,-4,10,1,2,v=>String(v),[[6,10,'#e33'],[-4,-3,'#e33']]); kYaz(x,'G',c,c+R*.42,R*.2,'#bbb'); kIbre(x,c,A(clamp(d.g,-4,10))-Math.PI/2,R*.85,R*.05); }
function gKomp(x,W,H,d){ x.fillStyle='#101214'; x.fillRect(0,0,W,H); x.save(); x.beginPath(); x.rect(W*.08,H*.15,W*.84,H*.7); x.clip(); x.fillStyle='#e9e3d0'; x.fillRect(0,0,W,H); const pp=W/70; for (let a=Math.floor((d.hdg-40)/5)*5;a<=d.hdg+40;a+=5) { const X=W/2+(a-d.hdg)*pp, m=((a%360)+360)%360; x.fillStyle='#222'; x.fillRect(X-1,H*.15,2,m%10?H*.12:H*.2); if (m%30===0) kYaz(x,m===0?'N':m===90?'E':m===180?'S':m===270?'W':String(m/10),X,H*.58,H*.3,'#111','center',700); } x.restore(); x.fillStyle='#e33'; x.fillRect(W/2-1.5,H*.08,3,H*.84); }
/* savaş uçağı HUD'u: ufukla örtüşür */
function gHUD(x,W,H,d){ x.clearRect(0,0,W,H); const ppd=H/KOK.hudDer, cx=W/2, cy=H*KOK.hudMer; x.save(); x.strokeStyle=x.fillStyle='#53ff8b'; x.shadowColor='#53ff8b'; x.shadowBlur=W*.012; x.lineWidth=W*.008;
  x.save(); x.beginPath(); x.rect(W*.04,H*.1,W*.92,H*.8); x.clip(); x.translate(cx,cy); x.rotate(-d.rol*D2R); x.translate(0,d.pit*ppd);
  for (let p=-30;p<=30;p+=5) { const y=-p*ppd, L=p?W*.18:W*.9; x.setLineDash(p<0?[W*.03,W*.02]:[]); x.beginPath(); x.moveTo(-L,y); x.lineTo(-W*.06,y); x.moveTo(W*.06,y); x.lineTo(L,y); x.stroke(); if (p) { kYaz(x,Math.abs(p),-L-W*.05,y,W*.04,'#53ff8b'); } } x.setLineDash([]); x.restore();
  const fy=cy+(d.pit-d.gam)*ppd; x.beginPath(); x.arc(cx,fy,W*.022,0,7); x.moveTo(cx-W*.022,fy); x.lineTo(cx-W*.06,fy); x.moveTo(cx+W*.022,fy); x.lineTo(cx+W*.06,fy); x.moveTo(cx,fy-W*.022); x.lineTo(cx,fy-W*.045); x.stroke();
  x.beginPath(); x.moveTo(cx-W*.03,cy); x.lineTo(cx-W*.01,cy+W*.015); x.lineTo(cx,cy); x.lineTo(cx+W*.01,cy+W*.015); x.lineTo(cx+W*.03,cy); x.stroke();
  x.strokeRect(W*.06,H*.48,W*.17,H*.07); kYaz(x,String(Math.round(d.spd)),W*.145,H*.515,W*.055,'#53ff8b','center',700); x.strokeRect(W*.75,H*.48,W*.2,H*.07); kYaz(x,String(Math.round(d.alt)),W*.85,H*.515,W*.055,'#53ff8b','center',700);
  kYaz(x,String(Math.round(d.hdg)%360).padStart(3,'0'),cx,H*.06,W*.05,'#53ff8b','center',700); for (let a=Math.ceil((d.hdg-15)/5)*5;a<=d.hdg+15;a+=5) { const X=cx+(a-d.hdg)*W*.02; x.beginPath(); x.moveTo(X,H*.1); x.lineTo(X,H*.1+(a%10?H*.015:H*.03)); x.stroke(); }
  kYaz(x,d.g.toFixed(1)+'G',W*.1,H*.88,W*.045,'#53ff8b','left',700); kYaz(x,'M '+(F?(F.v/(340-0.0041*Math.min(F.alt,11000))).toFixed(2):'0.00'),W*.1,H*.42,W*.04,'#53ff8b','left',600); if (d.auto) kYaz(x,'A/P',W*.9,H*.88,W*.045,'#53ff8b','right',700); x.restore(); }
/* otopilot paneli (glareshield üstü) */
function gMCP(x,W,H,d){ x.fillStyle='#2a3036'; x.fillRect(0,0,W,H); x.fillStyle='#1d2227'; x.fillRect(0,H*.82,W,H*.18); const kut=(X,lab,val,on)=>{ kYaz(x,lab,X,H*.17,H*.17,'#cfd6dc','center',600); x.fillStyle='#050608'; x.fillRect(X-W*.045,H*.3,W*.09,H*.32); kYaz(x,val,X,H*.47,H*.24,'#ffb347','center',700); x.fillStyle='#585f66'; x.beginPath(); x.arc(X,H*.74,H*.09,0,7); x.fill(); };
  const sh=d.auto&&F&&F.plan?Math.round(d.spd/5)*5:'---'; kut(W*.14,'SPD',String(sh)); kut(W*.32,'HDG',d.auto?String(Math.round(d.brg!==null?d.brg:d.hdg)).padStart(3,'0'):'---'); kut(W*.5,'ALT',d.auto?String(Math.round(d.alt/100)*100):'---'); kut(W*.68,'V/S',d.auto?String(Math.round(d.vs/(d.kt?100:1))*(d.kt?100:1)):'---');
  x.fillStyle=d.auto?'#3ddc84':'#3a4148'; kRR(x,W*.82,H*.28,W*.12,H*.36,H*.06); x.fill(); kYaz(x,'A/P',W*.88,H*.46,H*.2,d.auto?'#06210f':'#cfd6dc','center',800); kYaz(x,KOK.ad||'CinAir',W*.5,H*.91,H*.11,'#9aa3ab','center',700); }
/* durağan dokular */
function kDoku(wm,hm,ciz,px=900){ const c=document.createElement('canvas'), k=px/Math.max(wm,hm); c.width=Math.round(wm*k); c.height=Math.round(hm*k); const x=c.getContext('2d'); ciz(x,c.width,c.height,k); return `url(${c.toDataURL('image/jpeg',.86)})`; }
function tPanel(renk,parca){ return (x,W,H,k)=>{   // parca: metre cinsinden süsler, panelin sol üstüne göre
  let g=x.createLinearGradient(0,0,0,H); g.addColorStop(0,kTon(renk,1.18)); g.addColorStop(.5,kTon(renk,1)); g.addColorStop(1,kTon(renk,.78)); x.fillStyle=g; x.fillRect(0,0,W,H);
  for (let i=0;i<900;i++) { x.fillStyle=`rgba(255,255,255,${Math.random()*.025})`; x.fillRect(Math.random()*W,Math.random()*H,1+Math.random()*2,1); }   // mat doku
  const vida=(X,Y)=>{ const r=.0045*k; x.fillStyle='#0006'; x.beginPath(); x.arc(X,Y+1,r,0,7); x.fill(); x.fillStyle=kTon(renk,1.45); x.beginPath(); x.arc(X,Y,r,0,7); x.fill(); x.strokeStyle='#0007'; x.lineWidth=1; x.beginPath(); x.moveTo(X-r*.7,Y-r*.7); x.lineTo(X+r*.7,Y+r*.7); x.stroke(); };
  for (const p of parca) { const X=p.x*k, Y=p.y*k;
    if (p.t==='bolme') { x.strokeStyle='#0005'; x.lineWidth=2; x.strokeRect(X,Y,p.w*k,p.h*k); x.strokeStyle='#ffffff18'; x.strokeRect(X+2,Y+2,p.w*k,p.h*k); vida(X+.012*k,Y+.012*k); vida(X+(p.w-.012)*k,Y+.012*k); vida(X+.012*k,Y+(p.h-.012)*k); vida(X+(p.w-.012)*k,Y+(p.h-.012)*k); }
    else if (p.t==='dugme') { for (let i=0;i<p.n;i++) { const cx=X+i*p.ara*k, r=(p.r||.009)*k; x.fillStyle='#0008'; x.beginPath(); x.arc(cx,Y+2,r,0,7); x.fill(); const gg=x.createRadialGradient(cx-r*.3,Y-r*.3,r*.1,cx,Y,r); gg.addColorStop(0,'#6b7279'); gg.addColorStop(1,'#1b1f23'); x.fillStyle=gg; x.beginPath(); x.arc(cx,Y,r,0,7); x.fill(); x.strokeStyle='#e9eef2'; x.lineWidth=r*.22; x.beginPath(); x.moveTo(cx,Y); x.lineTo(cx+Math.sin(i*1.7)*r*.8,Y-Math.cos(i*1.7)*r*.8); x.stroke(); if (p.lab) kYaz(x,p.lab[i]||'',cx,Y+r*1.9,.0075*k,'#e9eef2','center',700); } }
    else if (p.t==='etiket') kYaz(x,p.s,X,Y,(p.px||.009)*k,p.renk||'#e9eef2','center',700);
    else if (p.t==='saat') { const r=p.r*k; x.fillStyle='#14171a'; x.beginPath(); x.arc(X,Y,r*1.12,0,7); x.fill(); x.fillStyle='#050607'; x.beginPath(); x.arc(X,Y,r,0,7); x.fill(); x.strokeStyle='#e9eef2'; for (let i=0;i<60;i++) { const t=i/60*Math.PI*2, m=i%5===0; x.lineWidth=m?2:1; x.beginPath(); x.moveTo(X+Math.sin(t)*r*.92,Y-Math.cos(t)*r*.92); x.lineTo(X+Math.sin(t)*r*(m?.74:.84),Y-Math.cos(t)*r*(m?.74:.84)); x.stroke(); } kYaz(x,p.s||'CLOCK',X,Y-r*1.35,.008*k,'#e9eef2','center',700); x.fillStyle='#ffb347'; x.fillRect(X-r*.45,Y+r*.2,r*.9,r*.28); }
    else if (p.t==='isik') { x.fillStyle='#0009'; x.fillRect(X-2,Y-2,p.w*k+4,p.h*k+4); x.fillStyle=p.renk; x.fillRect(X,Y,p.w*k,p.h*k); kYaz(x,p.s,X+p.w*k/2,Y+p.h*k/2,Math.min(p.h*.34,.0085)*k,'#1a0c00','center',800); }
    else if (p.t==='anahtar') { for (let i=0;i<p.n;i++) kAnahtar(x,X+i*p.ara*k,Y,.016*k,i%2); if (p.lab) kYaz(x,p.lab,X+(p.n-1)*p.ara*k/2,Y+.02*k,.0075*k,'#e9eef2'); }
    else if (p.t==='izgara') { x.fillStyle='#0007'; for (let i=0;i<p.n;i++) x.fillRect(X,Y+i*.008*k,p.w*k,.003*k); }
  } }; }
function kAnahtar(x,X,Y,s,on){ x.fillStyle='#15181b'; x.beginPath(); x.arc(X,Y,s*.55,0,7); x.fill(); x.fillStyle='#c9ced3'; x.fillRect(X-s*.12,on?Y-s*.75:Y,s*.24,s*.75); x.beginPath(); x.arc(X,on?Y-s*.75:Y+s*.75,s*.18,0,7); x.fill(); }
function tTavan(x,W,H){ x.fillStyle=KOK.renkP; x.fillRect(0,0,W,H); const n=['ELEC','FUEL','HYD','AIR','ANTI-ICE','LIGHTS','APU','FIRE']; const cols=4, rows=2;
  for (let r=0;r<rows;r++) for (let cI=0;cI<cols;cI++) { const X=W*(.03+cI*.24), Y=H*(.06+r*.47), w=W*.22, h=H*.42; x.strokeStyle='#ffffff26'; x.lineWidth=2; x.strokeRect(X,Y,w,h); kYaz(x,n[r*cols+cI],X+w/2,Y+h*.1,h*.08,'#e9eef2','center',700);
    for (let i=0;i<5;i++) for (let j=0;j<2;j++) { const sx=X+w*(.14+i*.18), sy=Y+h*(.42+j*.32); if ((i+j+cI)%3===0) { x.fillStyle=(i+r)%4?'#2b2f33':'#6a5a1c'; x.fillRect(sx-w*.07,sy-h*.08,w*.14,h*.14); x.fillStyle='#d8d2b8'; kYaz(x,'ON',sx,sy,h*.06,(i+r)%4?'#8f969c':'#ffd45a'); } else kAnahtar(x,sx,sy,h*.12,(i*3+j+r)%2); } } }
function tKonsol(x,W,H){ x.fillStyle=KOK.renkP; x.fillRect(0,0,W,H); const blok=(Y,h,lab)=>{ x.fillStyle='#24292e'; x.fillRect(W*.05,Y,W*.9,h); kYaz(x,lab,W*.5,Y+h*.14,h*.12,'#cfd6dc','center',700); x.fillStyle='#050608'; x.fillRect(W*.12,Y+h*.3,W*.3,h*.3); x.fillRect(W*.58,Y+h*.3,W*.3,h*.3); kYaz(x,'118.70',W*.27,Y+h*.45,h*.18,'#ffb347'); kYaz(x,'121.50',W*.73,Y+h*.45,h*.18,'#ffb347'); x.fillStyle='#5a6168'; x.beginPath(); x.arc(W*.5,Y+h*.78,h*.1,0,7); x.fill(); };
  blok(H*.42,H*.17,'COM 1'); blok(H*.61,H*.17,'NAV 1'); blok(H*.8,H*.17,'XPDR'); x.fillStyle='#14181c'; for (let i=0;i<4;i++) x.fillRect(W*(.16+i*.2),H*.04,W*.06,H*.34); }

/* 3B kokpit için küçük göstergeler */
function gMCPw(i){ return (x,W,H,d)=>{ x.fillStyle='#050608'; x.fillRect(0,0,W,H); const v=!d.auto?'---':i===0?String(Math.round(d.spd/5)*5):i===1?String(Math.round(d.brg!==null?d.brg:d.hdg)).padStart(3,'0'):i===2?String(Math.round(d.alt/100)*100):String(Math.round(d.vs/(d.kt?100:1))*(d.kt?100:1)); kYaz(x,v,W/2,H*.54,H*.78,'#ffb347','center',700); }; }
function gAP(x,W,H,d){ x.fillStyle=d.auto?'#2fd47a':'#262c31'; x.fillRect(0,0,W,H); kYaz(x,'A/P',W/2,H*.55,H*.62,d.auto?'#05200e':'#b9c1c8','center',800); }
function gAd(x,W,H){ x.fillStyle='#2b3238'; x.fillRect(0,0,W,H); kYaz(x,(KOK.ad||'CinAir').toUpperCase(),W/2,H*.55,H*.8,'#aeb6bd','center',700); }
function gUFC(x,W,H,d){ x.fillStyle='#071108'; x.fillRect(0,0,W,H); kYaz(x,(d.auto?'A/P ':'MAN ')+String(Math.round(d.hdg)).padStart(3,'0')+'  '+Math.round(d.alt),W/2,H*.55,H*.62,'#53ff8b','center',700); }
function gSaat(x,W,H){ const c=W/2, R=W*.48; x.clearRect(0,0,W,H); x.fillStyle='#060708'; x.beginPath(); x.arc(c,c,R,0,7); x.fill(); x.strokeStyle='#e9eef2'; for (let i=0;i<60;i++) { const t=i/60*Math.PI*2, m=i%5===0; x.lineWidth=m?W*.025:W*.01; x.beginPath(); x.moveTo(c+Math.sin(t)*R*.93,c-Math.cos(t)*R*.93); x.lineTo(c+Math.sin(t)*R*(m?.76:.85),c-Math.cos(t)*R*(m?.76:.85)); x.stroke(); }
  const t=new Date(), h=(t.getHours()%12+t.getMinutes()/60)/12, mi=(t.getMinutes()+t.getSeconds()/60)/60, sn=t.getSeconds()/60; kIbre(x,c,h*Math.PI*2,R*.5,R*.06); kIbre(x,c,mi*Math.PI*2,R*.78,R*.045); kIbre(x,c,sn*Math.PI*2,R*.85,R*.02,'#ff7a45'); }
let kRadyoI=0; function gRadyo(x,W,H){ const i=kRadyoI++, f=[['118.700','121.500'],['110.300','113.900'],['7000','ALT'],['GPS','NAV']][i%4]; x.fillStyle='#050608'; x.fillRect(0,0,W,H); if (W/H<5.5) { kYaz(x,f[0],W*.5,H*.55,Math.min(H*.66,W/f[0].length*1.5),i%4===3?KY:'#ffb347','center',700); return; } kYaz(x,f[0],W*.27,H*.55,H*.62,'#ffb347','center',700); kYaz(x,f[1],W*.73,H*.55,H*.62,'#ffb347','center',700); }
const KCIZ={gPFD,gND,gMotor,gBilgi,gMFD,gAI,gASI,gALT,gVSI,gHI,gTC,gRPM,gVario,gG,gKomp,gHUD,gSaat,mcp0:gMCPw(0),mcp1:gMCPw(1),mcp2:gMCPw(2),mcp3:gMCPw(3),mcpAP:gAP,mcpAd:gAd,mcpUFC:gUFC,radyo:gRadyo};
/* ---------- 3B kokpit modeli (Blender ile hazırlandı, bizim tasarım) ---------- */
const KMETA=/*KOKMETA*/{}, KMOD={};
function kModelGetir(id){ if (!KMETA[id]) return Promise.reject(new Error('kokpit yok')); return KMOD[id]||(KMOD[id]=fetch('u/k_'+id+(window.LOCAL_TILES?'.json':'.glb')).then(r=>{ if (!r.ok) throw new Error('kokpit '+r.status); return window.LOCAL_TILES?r.json():r.arrayBuffer().then(a=>new Uint8Array(a)); }).catch(e=>{ delete KMOD[id]; throw e; })); }
function kModelSil(){ const K=KOK; kCamSil(); K.camId=null; if (K.m) { try { scene.primitives.remove(K.m); } catch {} } K.m=null; K.mid=null; K.mhazir=false; }
async function kModelKur(){
  const K=KOK, id=F.P.id, me=F; if (!KMETA[id]||!(F.model&&F.model._gercek)||K.myukle) return; if (K.m&&K.mid===id) return;
  kModelSil(); K.myukle=1; K.mid=id;
  try { const veri=await kModelGetir(id); if (F!==me) throw 0;
    const sh=new C.CustomShader({lightingModel:C.LightingModel.PBR,uniforms:{u_g:{type:C.UniformType.FLOAT,value:0},u_a:{type:C.UniformType.FLOAT,value:.1},u_k:{type:C.UniformType.FLOAT,value:1},u_r:{type:C.UniformType.VEC3,value:new C.Cartesian3()},u_t:{type:C.UniformType.VEC3,value:new C.Cartesian3()},u_l0:{type:C.UniformType.VEC3,value:new C.Cartesian3()},u_l1:{type:C.UniformType.VEC3,value:new C.Cartesian3()},u_l2:{type:C.UniformType.VEC3,value:new C.Cartesian3()}},fragmentShaderText:`float lamba(vec3 l,vec3 p,vec3 n,float w){ vec3 d=l-p; float r=dot(d,d)+.004; return clamp((dot(n,d)/sqrt(r)+w)/(1.+w),0.,1.)/(.05+r); }
void fragmentMain(FragmentInput fsInput, inout czm_modelMaterial m){ m.specular=vec3(.03); m.roughness=.8; m.emissive*=(.05+u_g*1.15*mix(1.,u_k,.55));
  vec3 is=vec3(0.); if(u_g>.01){ vec3 p=fsInput.attributes.positionEC, n=normalize(m.normalEC); if(dot(n,p)>0.) n=-n; is=u_r*(lamba(u_l0,p,n,.25)+.6*lamba(u_l1,p,n,.25))+u_t*min(lamba(u_l2,p,n,.1),4.); }
  m.emissive+=m.diffuse*(u_a*(1.-.75*u_g)+is)+vec3(.004,.004,.005)*u_g; m.diffuse*=1.-.72*u_g; }`});
    const m=await C.Model.fromGltfAsync({url:veri,basePath:'kokpit/'+id+'/',customShader:sh,allowPicking:false,incrementallyLoadTextures:false,backFaceCulling:false,shadows:C.ShadowMode.ENABLED,imageBasedLighting:isikKur(),environmentMapOptions:CEVRESIZ}); if (DOKUNMA) delete KMOD[id];
    if (F!==me) { m.destroy(); throw 0; } m._sh=sh; K.kutu=kKutu(veri); m.show=false; scene.primitives.add(m); K.m=m;
    m.readyEvent.addEventListener(()=>{ if (K.m!==m) return; K.mhazir=true; ambient(m); if (F&&view.mode===1) { K.id=null; kGoster(true); } });
  } catch (e) { if (e) { console.warn('kokpit modeli',e); K.mhata=id; } K.mid=null; }
  K.myukle=0;
}
function kKurMeta(P,M){
  const K=KOK; K.par=[]; K.ins=[]; K.dyn=[]; K.k3.innerHTML=''; K.lov=K.lovI=K.gaz=K.tkKol=K.ipi=null; K.gazGA=K.gazHeli=0; K.tkIs=[]; K.motor=kMotorSay(P); K.renkP=kTip(P).renk; K.renk=(P.col&&P.col[1])||'#e4572e'; K.ad=HY.on&&HY.kur?HY.ad:'CinAir'; K.cl=M.cl; K.bp=M.bp; K.engel=M.engel||null; kRadyoI=0;
  if (M.hud) { K.hudDer=M.hud.der; K.hudMer=M.hud.mer; } const RE1=REKRAN[P.id]; let tel=0;
  for (const g of M.ins||[]) {
    if (RE1&&RE1.at&&g.f==='radyo'&&tel++>=RE1.at) continue; if (g.f==='tkIsik') { K.tkIs.push(kYuz(g.o,g.a,g.b,g.w,g.h,null,{tam:1,r:g.r,cls:g.cls})); continue; }
    let f=KCIZ[g.f]; if (!f&&g.f.startsWith('gN1:')) { const i=+g.f.slice(4); f=(x,W,H,d)=>gN1(x,W,H,d,i); } if (!f) continue;
    kKan(g.o,g.a,g.b,g.w,g.h,g.px,f,g.hz,{r:g.r||undefined,cls:g.cls||undefined});
  }
  if (RE1) kKan(RE1.o,RE1.a,RE1.b,RE1.w,RE1.h,260,gRadar,5,{r:'9px',cls:'rek'});
  if (M.tekerTus) { const t=M.tekerTus, e=kYuz(t.o,t.a,t.b,t.w,t.h,null,{tam:1,cls:'kdok'}); e.onclick=()=>teker(); }
  if (M.ipi) { K.ipi=kGrup(M.ipi); kYuz([-.003,0,0],[1,0,0],[0,0,-1],.006,.08,'linear-gradient(#e02a2a,#ff6a4a)',{ana:K.ipi.e,tam:1}); }
  K.isik=-1; kLambaKur(M);
}
function kGolge(on){   // kokpit içi güneş gölgesi: tek kademeli, yumuşak kenarlı ayrı gölge haritası; yalnız kokpitteyken kurulur
  if (!on) { if (!KOK.gacik) return; KOK.gacik=false; scene.shadowMap.enabled=false; if (KOK.gs0!==undefined) scene.globe.shadows=KOK.gs0; if (KOK.sm0) scene.shadowMap=KOK.sm0; return; }
  if (KOK.gacik) return;
  if (!KOK.sm0) { KOK.sm0=scene.shadowMap; try { KOK.sm1=new C.ShadowMap({context:scene.context,lightCamera:scene._shadowMapCamera,numberOfCascades:1,maximumDistance:4.5,size:DOKUNMA?1024:2048,softShadows:true,darkness:.42,enabled:false}); } catch (e) { KOK.sm1=null; } }
  const sm=KOK.sm1||KOK.sm0; if (sm===KOK.sm0) { sm.maximumDistance=6; sm.softShadows=true; sm.darkness=.42; sm.size=1024; }
  KOK.gs0=scene.globe.shadows; scene.globe.shadows=C.ShadowMode.DISABLED; scene.shadowMap=sm; sm.enabled=true; KOK.gacik=true;
}
/* ---------- kokpit camı: kabini dıştan saran görünmez kutu; kabuk önünü kapattığı için yalnız pencerelerden görünür ----------
   Desenler gözden bakış yönüne göre çizilir (kutunun köşeleri belli olmaz). u_s güneş yönü (+x sol, +y yukarı, +z burun), u_n renk ve güç, u_w gökyüzü yansıması, u_e gece ekran yansıması, u_c koltuk ekseni */
const CAM_FS=`
float kh(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x); }
float kn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(kh(i),kh(i+vec2(1.,0.)),f.x),mix(kh(i+vec2(0.,1.)),kh(i+vec2(1.,1.)),f.x),f.y); }
float kk(vec2 q,vec2 c,vec2 h){ vec2 d=abs(q-c)-h; return smoothstep(.035,-.02,max(d.x,d.y)); }
czm_material czm_getMaterial(czm_materialInput g){
  czm_material m=czm_getDefaultMaterial(g); vec3 d=normalize(g.normalEC); vec2 q=vec2(atan(d.x,d.z),asin(clamp(d.y,-1.,1.)));
  float c=max(dot(d,u_s),0.), c4=c*c*c*c, gun=u_n.w;
  float leke=kn(q*5.)*.6+kn(q*17.)*.4, kir=smoothstep(.45,.8,leke);
  float parla=(c4*c*.10+pow(c,60.)*.34)*gun;                                   // güneşe bakınca yayılan parıltı
  vec2 t=q*58., ti=floor(t); float r=kh(ti), toz=step(.8,r)*smoothstep(.20,.05,length(fract(t)-.5-(vec2(kh(ti+7.),kh(ti+13.))-.5)*.6));   // toz taneleri
  vec2 z=q*9., zi=floor(z), zf=fract(z)-.5; float a=kh(zi+3.)*6.283; vec2 y=vec2(cos(a),sin(a)), n=vec2(-y.y,y.x);
  float ciz=step(.45,kh(zi+5.))*smoothstep(.011,.002,abs(dot(zf,n)))*smoothstep(.4,.15,abs(dot(zf,y)));                                        // ince çizikler: güneşe dik olan parlar
  vec2 gs=vec2(atan(u_s.x,u_s.z),asin(clamp(u_s.y,-1.,1.)))-q; float dik=pow(abs(dot(n,normalize(gs+1e-4))),5.);
  float isl=parla*(.75+.5*kir)+toz*(.035+.30*c4)*gun+ciz*(.02+.55*dik*c4)*gun+kir*.018*gun;
  float gk=(.035+.05*smoothstep(.35,-.15,q.y)+.07*smoothstep(.55,1.25,abs(q.x)))*u_w;                                                       // gökyüzü ve ön panel yansıması
  float x=q.x+u_c; vec3 e=vec3(.35,.6,.95)*(kk(vec2(x,q.y),vec2(.16,.12),vec2(.085,.06))+kk(vec2(x,q.y),vec2(-.10,.12),vec2(.085,.06)))*.55+vec3(1.,.62,.3)*kk(vec2(x,q.y),vec2(-.42,.13),vec2(.10,.05))*.4;
  e+=vec3(.30,.42,.55)*.22*smoothstep(.5,-.1,q.y); e*=u_e;                                                                                  // gece: ekranların camdaki silik yansıması
  vec3 k=u_n.rgb*isl+vec3(.74,.84,.93)*gk+e; float al=clamp(max(k.r,max(k.g,k.b)),0.,.6); m.diffuse=k/max(al,1e-3); m.alpha=al; return m; }`;
function kKutu(v){   // kokpit gövdesinin model eksenindeki sınırları (GLB başlığından)
  try { const g=v instanceof Uint8Array?JSON.parse(new TextDecoder().decode(v.subarray(20,20+new DataView(v.buffer,v.byteOffset).getUint32(12,true)))):v, n=g.nodes.find(n=>n.name==='kokpit'), a=g.accessors[g.meshes[n.mesh].primitives[0].attributes.POSITION], b=a.normalized?(a.componentType===5122?32767:127):1, s=n.scale||[1,1,1], t=n.translation||[0,0,0];
    return [0,1,2].map(i=>[a.min[i]/b*s[i]+t[i],a.max[i]/b*s[i]+t[i]]); } catch { return null; }
}
function kCamSil(){ const K=KOK; if (K.cam) { try { scene.primitives.remove(K.cam); } catch {} } K.cam=null; }
function kCamKur(){
  const K=KOK, k=K.kutu, g=KMETA[K.mid].gozGltf; K.camId=K.mid; kCamSil(); if (!k||!g||K.mid==='akrobasi') return;   // çift kanatlının kokpiti açık: camı yok. Cesium model ekseni: (burun, sol, yukarı)
  const v=(i,p)=>new C.Cartesian3(...[2,0,1].map(j=>k[j][i]-g[j]+p));
  try { K.cam=scene.primitives.add(new C.Primitive({asynchronous:false,allowPicking:false,shadows:C.ShadowMode.DISABLED,
    geometryInstances:new C.GeometryInstance({geometry:new C.BoxGeometry({minimum:v(0,-.04),maximum:v(1,.04),vertexFormat:C.VertexFormat.POSITION_ONLY})}),
    appearance:new C.Appearance({translucent:true,closed:false,renderState:{depthTest:{enabled:true},depthMask:false,cull:{enabled:false},blending:C.BlendingState.ALPHA_BLEND},
      material:new C.Material({translucent:true,fabric:{uniforms:{u_s:new C.Cartesian3(0,1,0),u_n:new C.Cartesian4(1,1,1,1),u_w:1,u_e:0,u_c:0},source:CAM_FS}}),
      vertexShaderSource:'in vec3 position3DHigh; in vec3 position3DLow; in float batchId; out vec3 v_p; void main(){ vec4 p=czm_computePosition(); v_p=position3DHigh+position3DLow; gl_Position=czm_modelViewProjectionRelativeToEye*p; }',
      fragmentShaderSource:'in vec3 v_p; void main(){ czm_materialInput i; i.normalEC=v_p.yzx; czm_material m=czm_getMaterial(i); out_FragColor=vec4(m.diffuse,m.alpha); }'})})); } catch (e) { console.warn('kokpit camı',e); K.cam=null; }
}
function kCamTick(on){
  const K=KOK; on=on&&opt.q!=='1'; if (!on) { if (K.cam) K.cam.show=false; return; } if (K.camId!==K.mid) kCamKur(); const p=K.cam; if (!p) return; p.show=true;
  const g=KMETA[K.mid].gozGltf, x=F.ax, L=scene.light.direction, C3=(a,l)=>-(L.x*a[0]+L.y*a[1]+L.z*a[2])*l, u=p.appearance.material.uniforms, d=NIGHT.d;
  p.modelMatrix=C.Matrix4.multiplyByTranslation(K.m.modelMatrix,new C.Cartesian3(g[2],g[0],g[1]),p._mm||(p._mm=new C.Matrix4()));
  u.u_s.x=C3(x.r,-1); u.u_s.y=C3(x.u,1); u.u_s.z=C3(x.f,1); const c=scene.light.color; u.u_n.x=c.red; u.u_n.y=c.green; u.u_n.z=c.blue; u.u_n.w=d>.8?.04:lerp(1,.8,d*2); u.u_w=lerp(1,.03,smooth(0,.8,d)); u.u_e=smooth(.4,.9,d)*.14*kIsik(); u.u_c=0;
}
/* gece aydınlatması: ekranlardan ve tavandan gelen ışık, oyuncunun seçtiği kısıklıkta */
const KISIK=[['kısık',.4,.62],['normal',1,.88],['parlak',1.8,1]], kIsik=()=>(KISIK[+opt.kisik]||KISIK[1])[1];
function kLambaKur(M){   // ekran ışığının çıktığı iki nokta (pilot tarafı, orta), tavan lambası; göz ekseninde sağ, yukarı, ileri
  const K=KOK, s=[[],[]]; for (const g of M.ins||[]) if (g.w>.06&&g.h>.06) { const c=[0,1,2].map(i=>g.o[i]+g.a[i]*g.w/2+g.b[i]*g.h/2); s[Math.abs(c[0])<.27?0:1].push(c); }
  const ort=l=>{ const a=[0,1,2].map(i=>l.reduce((t,c)=>t+c[i],0)/l.length); a[2]-=.10; return a; }; const a=s[0].length?ort(s[0]):[0,-.25,.45], b=s[1].length?ort(s[1]):a, ust=K.kutu?K.kutu[1][1]-M.gozGltf[1]:.5;
  K.lam=[a,b,[M.cl||0,Math.min(.5,ust-.12),-.05]]; const ac=['ga','kanat','planor'].includes(M.aile); K.lamR=ac?[1,.62,.34]:[.42,.66,1]; K.lamG={planor:.35,savas:1,heli:1.4,kanat:2,yolcu:3.6}[M.aile]||1;   // koyu kabinlerde lamba daha güçlü
}
function kLambaTick(Rv,Uv,Fv,pos){
  const K=KOK, h=K.m&&K.m._sh; if (!h||!K.lam||!K.m.show) return; const g=smooth(.3,.8,NIGHT.d), k=kIsik(), q=g*k*K.lamG;
  K.lam.forEach((l,i)=>{ const d=kSub(l,pos); h.setUniform('u_l'+i,new C.Cartesian3(kDot(d,Rv),kDot(d,Uv),-kDot(d,Fv))); });
  h.setUniform('u_r',new C.Cartesian3(...K.lamR.map(v=>v*q*.055))); h.setUniform('u_t',new C.Cartesian3(...[1,.70,.42].map(v=>v*q*.22))); h.setUniform('u_k',k);
}
function kIsikBoya(){ const b=$('bIsik'), on=!!F&&(view.mode===1||view.mode===5)&&NIGHT.d>.3&&!!(KOK.m&&KOK.m.show), v=KISIK[+opt.kisik]||KISIK[1]; if (b.hidden===on) b.hidden=!on; if (KOK.kis!==v) { KOK.kis=v; b.dataset.k=opt.kisik; b.setAttribute('aria-label','Kokpit ışığı '+v[0]+', değiştirmek için dokun'); if (KOK.el) KOK.el.style.setProperty('--ek',v[2]); } }
function kIsikDegis(){ opt.kisik=String(((+opt.kisik||0)+1)%3); optYaz(); kIsikBoya(); toast('Kokpit ışığı: '+KISIK[+opt.kisik][0]); }
/* canlı kamera: pilotun başı hızlanmaya, dönüşe ve havaya tepki verir. p göz kayması (sağ, yukarı, ileri; metre), pit ve yaw bakış, rol baş yatması (radyan) */
const AZHAREKET=matchMedia('(prefers-reduced-motion:reduce)');
function kCanli(dt){
  const K=KOK; if (!K.can||K.can.F!==F) K.can={F,v:F.v,g:F.gam,a:0,n:0,rl:0,t:Math.random()*99,p:[0,0,0],pit:0,yaw:0,rol:0}; const c=K.can;
  if (opt.canli==='0'||AZHAREKET.matches) { c.p=[0,0,0]; c.pit=c.yaw=c.rol=0; c.v=F.v; c.g=F.gam; return c; } if (F.paused||!(dt>0)) return c; dt=Math.min(dt,.1);
  const w=dt*Math.max(1,F.eff||1), y=(h,t)=>h+(t-h)*(1-Math.exp(-dt*3)), az=clamp((F.v-c.v)/w,-7,7), yk=clamp(F.v*(F.gam-c.g)/w/9.81,-1,1)+(F.ground?0:Math.min(1,1/Math.max(.4,Math.cos(F.roll))-1)); c.v=F.v; c.g=F.gam;
  c.a=y(c.a,az); c.n=y(c.n,yk); c.rl=y(c.rl,F.roll); c.t+=dt;
  const agl=F.alt-F.gs, s=F.ground?0:(.22+.78*(1-smooth(200,3500,agl)))*smooth(20,70,F.v)*(F.P.len<16?1.5:1)*(.45+.55*Math.sin(c.t*.31)*Math.sin(c.t*.17+1)), S=(f,o)=>Math.sin(c.t*f+o), t1=(S(8.3,0)+S(13.1,2)*.6+S(21.7,4)*.35)*s, t2=(S(7.1,1)+S(11.9,3)*.6+S(19.3,5)*.35)*s;
  c.p=[clamp(c.rl*.03,-.02,.02)+t2*.0012,clamp(-c.n*.022,-.025,.025)+t1*.0018,clamp(-c.a*.010,-.045,.04)];
  c.pit=clamp(c.a*.0055,-.03,.03)-clamp(c.n*.010,-.012,.012)+t1*.0011; c.yaw=clamp((F.trn||0)*.22,-.05,.05); c.rol=clamp(c.rl*.11,-.075,.075)+t2*.0014; return c;
}

const kM3=(R,p)=>C.Matrix4.fromRotationTranslation(R,new C.Cartesian3(p[0],p[1],p[2]));
function kDon(n,R,g,off){   // düğümü kendi dönme noktası çevresinde döndür; sıkıştırma dönüşümünü korur
  const M0=n.originalMatrix, A=C.Matrix4.fromRotationTranslation(R,new C.Cartesian3(g[0]+(off?off[0]:0),g[1]+(off?off[1]:0),g[2]+(off?off[2]:0))), B=C.Matrix4.fromTranslation(new C.Cartesian3(-g[0],-g[1],-g[2]));
  n.matrix=C.Matrix4.multiply(C.Matrix4.multiply(A,B,A),M0,A);
}
function kModelTick(dt){
  const K=KOK, m=K.m; if (!m) return; const on=(view.mode===1||view.mode===5)&&K.mid===F.P.id&&K.mhazir; m.show=on; kGolge(on); if (!on) { kCamTick(false); return; }
  const x=F.ax, o=F.pos; m.modelMatrix=new C.Matrix4(x.f[0],-x.r[0],x.u[0],o.x, x.f[1],-x.r[1],x.u[1],o.y, x.f[2],-x.r[2],x.u[2],o.z, 0,0,0,1); kCamTick(true);
  m._sh.setUniform('u_g',smooth(.3,.8,NIGHT.d)); { const a=F.ok?.34:.1; if (m._a!==a) { m._a=a; m._sh.setUniform('u_a',a); } } const M=KMETA[K.mid], D=M.dugum||{}, lx=K.lx||0, ly=K.ly||0, th=F.thrShow||0, I3=C.Matrix3.IDENTITY;
  for (const k in D) { const n=m.getNode(k); if (!n) continue; const g=D[k].gltf, t=D[k].tip;
    if (t==='lovye') kDon(n,C.Matrix3.fromRotationZ(lx*.6),g,[0,0,-ly*.05]);
    else if (t==='kolon') kDon(n,I3,g,[0,0,-ly*.05]);
    else if (t==='kol') kDon(n,C.Matrix3.multiply(C.Matrix3.fromRotationZ(lx*.35),C.Matrix3.fromRotationX(-ly*.3),new C.Matrix3()),g);
    else if (t==='gaz') kDon(n,C.Matrix3.fromRotationX(-.4+th*.9),g);
    else if (t==='kollektif') kDon(n,C.Matrix3.fromRotationX(-(.1+th*.35)),g);
    else if (t==='itcek') kDon(n,I3,g,[0,Math.sin(.1)*(-th*.045),-Math.cos(.1)*(-th*.045)]);
    else if (t==='okul') okDugum(k,g,n,dt);
    else if (t==='tekerKol') { const d=F.tk?F.gc:1; K.tkA=(K.tkA??0)+((d?0:Math.PI)-(K.tkA??0))*(1-Math.exp(-dt*9)); kDon(n,C.Matrix3.fromRotationX(K.tkA),g); }
  }
}

/* ---------- uçak tipleri ---------- */
function kTip(P){
  const T={
    dargovde:{aile:'yolcu',W:1.12,renk:'#4d5b66',on:.8,eky:.19},
    genisgovde:{aile:'yolcu',W:1.22,renk:'#5a636b',on:.84,eky:.2,alt:1},
    dev:{aile:'yolcu',W:1.3,renk:'#3f4a54',on:.86,eky:.2,alt:1},
    kargo:{aile:'yolcu',W:1.2,renk:'#555b4f',on:.84,eky:.19,alt:1},
    turboprop:{aile:'yolcu',W:.92,renk:'#5f6a72',on:.74,eky:.17,beski:1},
    isjeti:{aile:'is',W:.78,renk:'#26292d',on:.7,deri:'#c9b493'},
    supersonik:{aile:'analog',W:.95,renk:'#3a4046',on:.76},
    savas:{aile:'savas',renk:'#30363b'},
    egitim:{aile:'ga',renk:'#2a2c2e',ic:'#d8d0bf',tek:1},
    deniz:{aile:'ga',renk:'#383d41',ic:'#b9c2c8',cift:1},
    akrobasi:{aile:'kanat',renk:'#18191a'},
    planor:{aile:'planor',renk:'#e2e5e6'},
    helikopter:{aile:'heli',renk:'#2b3035'}
  };
  return T[P.id]||(P.heli?T.helikopter:P.fighter?T.savas:P.nose?T.egitim:T.dargovde);
}
function kMotorSay(P){ return P.id==='supersonik'?4:P.jets?P.jets.length*2:P.props?P.props.length*2:P.id==='deniz'?2:1; }
function kKur(P,b){
  KOK.par=[]; KOK.ins=[]; KOK.dyn=[]; KOK.k3.innerHTML=''; const t=kTip(P); KOK.t=t; KOK.motor=kMotorSay(P);
  KOK.renkP=t.renk; KOK.renk=(P.col&&P.col[1])||'#e4572e'; KOK.ad=HY.on&&HY.kur?HY.ad:'CinAir'; KOK.cl=t.aile==='savas'||t.aile==='planor'||t.aile==='kanat'?0:(b.eye?b.eye[0]:.4);
  ({yolcu:kYolcu,is:kYolcu,analog:kYolcu,savas:kSavas,ga:kGA,kanat:kKabarcik,planor:kKabarcik,heli:kHeli})[t.aile](P,t);
  KOK.isik=-1;
}
/* ortak parçalar */
function kDirek(p0,p1,gen,renk,derin=.04){ // iki nokta arasında, göze bakan kalın direk
  const d=kSub(p1,p0), L=Math.hypot(...d), u=kNo(d), g=kNo(kCr(u,kNo(kMul(kAdd(p0,p1),.5)))), a=kMul(g,-1); const o=kSub(p0,kMul(a,gen/2));
  kYuz(o,a,u,gen,L,kDuz(renk,'90deg',1.18,.7),{tam:1});
}
function kLovye(x,z,y,renk,ga){ // boynuzlu lövye; döner grup
  const g=kGrup([x,y,z]); KOK.lov=g; const kol=kGrup([0,0,0],g.e); KOK.lovI=kol; const s=ga?.8:1;
  kYuz([-.02,-.0,0],[1,0,0],[0,-1,0],.04,.5,kDuz('#2b2f33','90deg',1.25,.75),{ana:g.e,tam:1});
  kYuz([-.15*s,.06,-.02],[1,0,0],[0,-1,0],.3*s,.11,kDuz('#25292d','180deg',1.3,.8),{ana:kol.e,tam:1,kes:[[0,0],[.13,0],[.2,.55],[.8,.55],[.87,0],[1,0],[1,1],[0,1]],r:'0 0 18px 18px'});
  kYuz([-.04,.035,-.025],[1,0,0],[0,-1,0],.08,.05,kKoy(`radial-gradient(circle at 50% 40%,#4b5157,#1d2125)`),{ana:kol.e,tam:1,r:'8px'});
  const e=document.createElement('div'); e.className='ky klogo'; e.textContent=KOK.ad.slice(0,8); e.style.transform=kMat([1,0,0],[0,-1,0],[0,0,-1],[-.035,.02,-.027],KOK.S); kol.e.append(e);
}
function kGazKol(x0,z,y,n,ara,renk='#cfd6dc'){ KOK.gaz=[]; for (let i=0;i<n;i++) { const g=kGrup([x0+i*ara,y,z]); kYuz([-.007,.11,0],[1,0,0],[0,-1,0],.014,.11,kDuz('#9aa3ab','90deg',1.2,.7),{ana:g.e,tam:1}); kYuz([-.022,.135,-.004],[1,0,0],[0,-1,0],.044,.03,kKoy(`linear-gradient(${renk},#7c858d)`),{ana:g.e,tam:1,r:'6px'}); KOK.gaz.push(g); } }
/* yolcu jeti, turboprop, iş jeti ve süpersonik */
function kYolcu(P,t){
  const cl=KOK.cl, W=t.W, xo=cl-W, xr=cl+W, ys=-.12, zs=t.on, zm=zs-.2, yt=t.aile==='analog'?.22:.32, zt=zs-.3, R=t.renk, is=t.aile==='is', an=t.aile==='analog', ek=t.eky||(is?.2:.18), tl=.12;
  const pt=ys-.09, b=kRx(tl), n=kNo(kCr([1,0,0],b)), pp=(x,s0,dz=0)=>kAdd([x,pt-Math.cos(tl)*s0,zm-Math.sin(tl)*s0],kMul(n,dz));
  // glareshield üstü, otopilot yüzü
  kYuz([xo,ys,zs],[1,0,0],kNo([0,-.02,-.2]),xr-xo,.2,kKoy('linear-gradient(180deg,#0d1013,#22282d)'));
  if (!an) { const mx=Math.max(xo+.15,-.3), mw=Math.min(xr-.15,2*cl+.3)-mx; KOK.dyn.push(kKan([mx,ys-.024,zm-.003],[1,0,0],[0,-1,0],mw,.062,640,gMCP,4,{cls:'ktik'})); }
  // ana panel
  { const x0=xo+.05, pw=xr-xo-.1, L=v=>v-x0, w=ek, pr=[]; const ekr=is?[-.13,cl-.125,cl+.125,2*cl+.13]:an?[]:[-w/2-.007,w/2+.007,cl,2*cl-w/2-.007,2*cl+w/2+.007];
    for (const cx of ekr) pr.push({t:'dugme',x:L(cx-.05),y:.225,n:3,ara:.05,r:.008,lab:['BRT','MAP','CTR']});
    pr.push({t:'saat',x:L(-.29),y:.07,r:.032},{t:'saat',x:L(2*cl+.29),y:.07,r:.032});
    if (!an) pr.push({t:'dugme',x:L(cl-.06),y:.31,n:3,ara:.06,r:.012,lab:['AUTOBRK','ENG','FLAPS']},{t:'anahtar',x:L(-.32),y:.2,n:3,ara:.03,lab:'LIGHTS'},{t:'anahtar',x:L(2*cl+.26),y:.2,n:3,ara:.03,lab:'WIPER'});
    pr.push({t:'bolme',x:.01,y:.004,w:L(cl-.23)-.01,h:.36},{t:'bolme',x:L(cl-.21),y:.004,w:.42,h:.42},{t:'bolme',x:L(cl+.23),y:.004,w:pw-L(cl+.23)-.01,h:.36},{t:'izgara',x:L(-.33),y:.29,w:.1,n:6},{t:'izgara',x:L(2*cl+.23),y:.29,w:.1,n:6});
    kYuz(pp(x0,0),[1,0,0],b,pw,.5,kKoy(kDoku(pw,.5,tPanel(R,pr),1400)+' 0 0/100% 100%')); }
  { const fw=xr-xo, fx=v=>v-xo; kYuz([xo,ys-.02,zm],[1,0,0],[0,-1,0],fw,.075,kKoy(kDoku(fw,.075,tPanel('#1b2025',[{t:'isik',x:fx(-.36),y:.02,w:.045,h:.03,s:'WARN',renk:'#d8332a'},{t:'isik',x:fx(-.31),y:.02,w:.045,h:.03,s:'CAUT',renk:'#f0a020'},{t:'isik',x:fx(2*cl+.27),y:.02,w:.045,h:.03,s:'CAUT',renk:'#f0a020'},{t:'isik',x:fx(2*cl+.32),y:.02,w:.045,h:.03,s:'WARN',renk:'#d8332a'}]),1600)+' 0 0/100% 100%')); }
  if (is) for (const sg of [-1,1]) kYuz([sg<0?xo-.02:xr+.02,ys-.02,sg<0?zs-.6:zs],[0,0,sg<0?1:-1],[0,-1,0],.6,.75,kKoy(`linear-gradient(180deg,${t.deri},${kTon(t.deri,.7)})`));
  const eyer=(cx,s0,w,h,f,hz=12)=>{ kYuz(pp(cx-w/2-.012,s0-.012,.003),[1,0,0],b,w+.024,h+.024,kKoy('linear-gradient(#262b31,#0f1215)'),{tam:1,r:'10px'}); return kKan(pp(cx-w/2,s0,.006),[1,0,0],b,w,h,300,f,hz); };
  const s1=.018;
  if (an) { // süpersonik: sık yuvarlak saatler
    const sz=.082, f=[gASI,gAI,gALT,gVSI,gHI,gTC]; for (let i=0;i<6;i++) { const cx=-.11+(i%3)*.1, s0=s1+(i/3|0)*.1; for (const X of [cx,2*cl-cx]) kKan(pp(X-sz/2,s0,.005),[1,0,0],b,sz,sz,160,f[i],i<3?12:7,{r:'50%'}); }
    for (let i=0;i<KOK.motor;i++) for (let j=0;j<2;j++) kKan(pp(cl-.16+i*.105,s1+j*.1,.005),[1,0,0],b,.08,.08,140,j?gRPM:(x,W,H,d)=>gN1(x,W,H,d,i),5,{r:'50%'});
  } else if (is) { const w=.24,h=.18; KOK.dyn.push(eyer(-.13,s1,w,h,gPFD,18)); KOK.dyn.push(eyer(cl-.125,s1,w,h,gMFD,8)); KOK.dyn.push(eyer(cl+.125,s1,w,h,gMotor,6)); KOK.dyn.push(eyer(2*cl+.13,s1,w,h,gPFD,8)); }
  else { const w=ek, h=ek, g=.014; eyer(-w/2-g/2,s1,w,h,gPFD,18); eyer(w/2+g/2,s1,w,h,gND,8); eyer(cl,s1,w,h,gMotor,6); eyer(2*cl-w/2-g/2,s1,w,h,gND,5); eyer(2*cl+w/2+g/2,s1,w,h,gPFD,8); if (t.alt) eyer(cl,s1+h+.03,w,h*.85,gBilgi,2);
    if (w+g+.11<cl-w/2) kKan(pp(w+g+.03,s1+.01,.005),[1,0,0],b,.07,.07,150,gAI,10,{r:'12%'}); }
  // teker kolu ve üç ışık
  { const gx=cl+(is?.27:ek/2+.075), s0=s1+.02; const gk=kYuz(pp(gx-.035,s0,.004),[1,0,0],b,.07,.15,kKoy('linear-gradient(#1d2226,#111417)'),{tam:1,r:'8px',cls:'kdok'}); gk.onclick=()=>teker();
    KOK.tkKol=kGrup(pp(gx,s0+.075,.02)); kYuz([-.006,0,0],[1,0,0],[0,-1,0],.012,.05,'linear-gradient(90deg,#d4d8dc,#80878d)',{ana:KOK.tkKol.e,tam:1}); kYuz([-.019,-.045,-.01],[1,0,0],[0,-1,0],.038,.038,'radial-gradient(circle at 40% 35%,#fff,#a9b0b6 60%,#6d747a)',{ana:KOK.tkKol.e,tam:1,r:'50%'});
    KOK.tkIs=[0,1,2].map(i=>kYuz(pp(gx+.045,s0+.02+i*.035,.006),[1,0,0],b,.022,.022,null,{tam:1,r:'5px',cls:'kis'})); }
  // orta konsol ve gaz kolları
  const ky=pt-.42, kz=zm-.06; { const c=kYuz([cl-.18,ky,kz],[1,0,0],kNo([0,-.04,-1]),.36,.8,null,{tag:'canvas',tam:1}); c.width=180; c.height=400; tKonsol(c.getContext('2d'),180,400); }
  kGazKol(cl-.03*(KOK.motor-1),ky+.002,kz-.16,KOK.motor,.06);
  kLovye(0,.36,-.47,R);
  // cam çerçeveleri
  const ust=x=>[x,yt,zt], alt=x=>[x,ys+.004,zs-.01];
  kDirek(alt(xo+.04),ust(xo+.17),.11,'#2c3238'); kDirek(alt(xr-.04),ust(xr-.17),.11,'#2c3238'); kDirek(alt(cl),[cl,yt,zt+.05],.065,'#2c3238');
  if (an) kDirek([xo+.12,.04,zs-.16],[xr-.12,.04,zs-.16],.07,'#363d43');
  kYuz([xo+.1,yt+.06,zt+.02],[1,0,0],kNo([0,-1,-.35]),xr-xo-.2,.09,kDuz('#262c31','180deg',1.2,.8));
  // tavan paneli
  { const c=kYuz([cl-.45,yt+.08,zt-.02],[1,0,0],kNo([0,.25,-1]),.9,.85,null,{tag:'canvas',tam:1}); c.width=600; c.height=560; tTavan(c.getContext('2d'),600,560); }
  kYuz([xo+.05,yt+.08,zt],[1,0,0],kNo([0,.05,-1]),cl-.45-xo-.05,.9,kDuz('#9aa2a8','180deg',1,.7)); kYuz([cl+.45,yt+.08,zt],[1,0,0],kNo([0,.05,-1]),xr-.05-cl-.45,.9,kDuz('#9aa2a8','180deg',1,.7));
  // yan pencereler ve duvarlar
  for (const sg of [-1,1]) { const X=sg<0?xo-.04:xr+.04, a=[0,0,sg<0?1:-1];
    kYuz([X,ys-.03,sg<0?zs-.9:zs-.05],a,[0,-1,0],.85,.8,kDuz(is?t.deri:'#7f888f','180deg',1.05,.6));
    kYuz([X,yt+.08,sg<0?zs-.9:zs-.05],a,[0,-1,0],.85,.12,kDuz('#9aa2a8','180deg',1,.8));
    kDirek([X,ys,zs-.5],[X,yt+.05,zs-.5],.1,'#3a4147'); kDirek([X,ys-.01,zs-.85],[X,ys-.01,zs-.06],.07,'#353c42'); }
  // silecekler cam altında yatar
  for (const [x0,sg] of [[xo+.5,1],[xr-.5,-1]]) kYuz([x0,ys+.018,zs+.01],kNo([-sg*.985,.06,.16]),kNo([0,-.2,-1]),.32,.014,'linear-gradient(#30363b,#090b0c)',{tam:1});
  KOK.bp=-.3; KOK.ipi=null;
}
/* tek kişilik savaş uçağı */
function kSavas(P,t){ const R=t.renk;
  kYuz([-.4,-.13,.66],[1,0,0],kNo([0,-.2,-1]),.8,.14,kKoy('linear-gradient(#0d1012,#1d2226)'),{kes:[[0,1],[.12,0],[.88,0],[1,1]]});
  kYuz([-.34,-.17,.55],[1,0,0],kRx(.15),.68,.33,kDuz(R,'180deg',1.15,.8));
  const mfd=(cx,cy,w,f,hz)=>{ kYuz([cx-w/2-.01,cy+.01,.538],[1,0,0],kRx(.15),w+.02,w+.02,kKoy('linear-gradient(#262b30,#111417)'),{tam:1,r:'6px'}); return kKan([cx-w/2,cy,.533],[1,0,0],kRx(.15),w,w,280,f,hz); };
  mfd(-.19,-.21,.135,gND,6); mfd(.19,-.21,.135,gMotor,5); mfd(0,-.27,.11,gPFD,10);
  kKan([-.06,-.175,.536],[1,0,0],kRx(.15),.12,.05,320,gMCP,3);
  // HUD camı: dış dünyayla örtüşmesi için açısal ölçek
  const hz=.6, hy0=-.11, hh=.17; KOK.hudDer=Math.atan((hy0+hh)/hz)/D2R-Math.atan(hy0/hz)/D2R; KOK.hudMer=(Math.atan((hy0+hh)/hz)/D2R)/KOK.hudDer;
  kYuz([-.1,hy0+hh+.01,hz+.01],[1,0,0],[0,-1,0],.2,.012,'#111',{tam:1}); kDirek([-.1,hy0,hz],[-.1,hy0+hh+.01,hz],.012,'#202428'); kDirek([.1,hy0,hz],[.1,hy0+hh+.01,hz],.012,'#202428');
  kYuz([-.1,hy0+hh,hz],[1,0,0],[0,-1,0],.2,hh,'linear-gradient(180deg,#8ff0c014,#8ff0c008)',{tam:1});
  KOK.dyn.push(kKan([-.1,hy0+hh,hz-.003],[1,0,0],[0,-1,0],.2,hh,360,gHUD,24,{cls:'kseffaf'}));
  // kanopi yayı
  const yay=[]; for (let i=0;i<=14;i++) { const a=Math.PI*i/14; yay.push([-Math.cos(a)*.5,-.16+Math.sin(a)*.46,.62-Math.sin(a)*.08]); } for (let i=0;i<14;i++) kDirek(yay[i],yay[i+1],.03,'#3a4046');
  for (const s of [-1,1]) { kYuz([s*.5,-.16,s<0?-.6:.62],[0,0,s<0?1:-1],kNo([-s*.3,-1,0]),1.22,.2,kDuz('#2a3035','180deg',1.2,.7)); kYuz([s*.36,-.3,s<0?-.2:.5],[0,0,s<0?1:-1],kNo([-s*.15,-.2,0]),.7,.12,kDuz(R,'180deg',1.2,.8)); }
  KOK.lov=kGrup([0,-.48,.3]); kYuz([-.015,.2,0],[1,0,0],[0,-1,0],.03,.24,'linear-gradient(90deg,#3a3f44,#15181b)',{ana:KOK.lov.e,tam:1}); kYuz([-.03,.26,.0],[1,0,0],[0,-1,0],.06,.1,'linear-gradient(90deg,#2a2e32,#0e1012)',{ana:KOK.lov.e,tam:1,r:'14px 14px 8px 8px'});
  kGazKol(-.36,.25,-.36,1,0,'#aeb6bd'); KOK.bp=-.27;
}
/* hafif uçak: tek parça ön cam, analog saatler, boynuzlu lövye */
function kGA(P,t){ const cl=KOK.cl, R=t.renk, xo=-.55, xr=2*cl+.55, ys=-.12, zs=.72, yt=.26, zt=.42;
  kYuz([xo,ys,zs],[1,0,0],kNo([0,-.3,-1]),xr-xo,.14,kKoy('linear-gradient(#141617,#262a2c)'),{kes:[[0,1],[.04,0],[.96,0],[1,1]]});
  const pt=ys-.04, pz=.6, pw=xr-xo-.08, L=v=>v-xo-.04; kYuz([xo+.04,pt,pz],[1,0,0],kRx(.1),pw,.36,kKoy(kDoku(pw,.36,tPanel(R,[{t:'bolme',x:.01,y:.005,w:pw-.02,h:.33},{t:'anahtar',x:L(-.12),y:.25,n:5,ara:.028,lab:'ELEC'},{t:'dugme',x:L(cl+.12),y:.16,n:2,ara:.05,r:.012,lab:['MIX','PROP']},{t:'etiket',x:L(-.02),y:.012,s:KOK.ad.toUpperCase(),px:.011},{t:'isik',x:L(-.17),y:.03,w:.03,h:.018,s:'VOLT',renk:'#f0a020'}]),1100)+' 0 0/100% 100%'));
  const s=.078, f=[gASI,gAI,gALT,gTC,gHI,gVSI]; for (let i=0;i<6;i++) { const cx=-.09+(i%3)*.092, cy=pt-.035-(i/3|0)*.092; kKan([cx-s/2,cy,pz-.006],[1,0,0],kRx(.1),s,s,170,f[i],i===1?16:i===0||i===2?10:6,{r:'50%'}); }
  for (let i=0;i<(t.cift?2:1);i++) kKan([cl+.12+i*.075,pt-.035,pz-.006],[1,0,0],kRx(.1),.065,.065,140,gRPM,5,{r:'50%'});
  kKan([cl-.075,pt-.03,pz-.006],[1,0,0],kRx(.1),.15,.17,220,(x,W,H)=>{ x.fillStyle='#14171a'; x.fillRect(0,0,W,H); for (let i=0;i<4;i++) { x.fillStyle='#050608'; x.fillRect(W*.1,H*(.06+i*.24),W*.8,H*.14); kYaz(x,['118.70','121.50','7000','GPS'][i],W*.5,H*(.13+i*.24),H*.09,i===3?KY:'#ffb347'); } },0);
  kKan([cl-.04,pt+.09,pz+.02],[1,0,0],[0,-1,0],.08,.05,120,gKomp,6);
  kLovye(0,.42,pt-.2,R,1); if (t.cift) kLovye(2*cl,.42,pt-.2,R,1);
  KOK.gaz=[]; { const g=kGrup([cl,pt-.29,pz-.03]); kYuz([-.004,.004,0],[1,0,0],[0,0,1],.008,.08,'#888',{ana:g.e,tam:1}); kYuz([-.016,.016,-.004],[1,0,0],[0,-1,0],.032,.032,'radial-gradient(circle,#222,#000)',{ana:g.e,tam:1,r:'50%'}); KOK.gaz.push(g); KOK.gazGA=1; }
  kDirek([xo+.03,ys,zs-.02],[xo+.14,yt,zt],.06,'#3a3f43'); kDirek([xr-.03,ys,zs-.02],[xr-.14,yt,zt],.06,'#3a3f43'); if (t.cift) kDirek([cl,ys,zs],[cl,yt,zt],.025,'#3a3f43');
  kYuz([xo+.1,yt+.04,zt],[1,0,0],kNo([0,.1,-1]),xr-xo-.2,.8,kDuz(t.ic,'180deg',1,.72));
  for (const sg of [-1,1]) { const X=sg<0?xo-.03:xr+.03, a=[0,0,sg<0?1:-1]; kYuz([X,ys-.02,sg<0?-.3:zs],a,[0,-1,0],1.02,.6,kDuz(t.ic,'180deg',.95,.55)); kDirek([X,ys,.05],[X,yt+.02,.05],.07,'#3a3f43'); kYuz([X,yt+.04,sg<0?-.3:zs],a,[0,-1,0],1.02,.08,kDuz(t.ic,'180deg',1,.8)); }
  KOK.bp=-.27;
}
/* kabarcık kanopi: planör ve çift kanatlı akrobasi */
function kKabarcik(P,t){ const gl=t.aile==='planor', R=t.renk;
  const pt=-.15, pz=.5, pw=gl?.36:.42; kYuz([-pw/2,pt+.02,pz+.03],[1,0,0],kNo([0,-.35,-1]),pw,.08,kKoy(gl?'linear-gradient(#cfd3d5,#a8aeb2)':'linear-gradient(#111,#262626)'),{kes:[[0,1],[.08,0],[.92,0],[1,1]],tam:1});
  kYuz([-pw/2,pt,pz],[1,0,0],kRx(.15),pw,.22,kDuz(R,'180deg',1.1,.85),{r:'10px 10px 0 0',tam:1});
  const s=gl?.07:.068, f=gl?[gASI,gVario,gALT]:[gASI,gG,gALT]; f.forEach((fn,i)=>{ const big=gl&&i===1, ss=big?.09:s, cx=(i-1)*.105, cy=pt-.03-(big?0:.012); kKan([cx-ss/2,cy,pz-.006],[1,0,0],kRx(.15),ss,ss,170,fn,big?14:10,{r:'50%'}); });
  if (gl) { kKan([-.04,pt+.075,pz+.015],[1,0,0],[0,-1,0],.08,.045,120,gKomp,6); KOK.ipi=kGrup([0,.06,.66]); kYuz([-.003,0,0],[1,0,0],[0,0,-1],.006,.08,'linear-gradient(#e02a2a,#ff6a4a)',{ana:KOK.ipi.e,tam:1}); }
  else { kKan([-.155,pt-.13,pz-.02],[1,0,0],kRx(.15),.06,.06,140,gRPM,6,{r:'50%'}); kKan([.095,pt-.13,pz-.02],[1,0,0],kRx(.15),.06,.06,140,gVSI,6,{r:'50%'});
    const kr=(P.col&&P.col[0])||'#e8402a', kb=(P.col&&P.col[1])||'#fff'; kYuz([-2.7,.46,1.25],[1,0,0],[0,0,-1],5.4,1.05,kKoy(`linear-gradient(90deg,${kTon(kr,.8)},${kr} 30%,${kr} 46%,${kb} 46%,${kb} 54%,${kr} 54%,${kr} 70%,${kTon(kr,.8)})`),{});
    for (const s2 of [-1,1]) { kDirek([s2*.28,.02,.95],[s2*.32,.46,.85],.03,'#2a2a2a'); kDirek([s2*1.9,-.5,.55],[s2*1.9,.46,.75],.05,'#d9d9d9'); kYuz([s2<0?-2.6:.42,-.52,.9],[1,0,0],[0,0,-1],2.18,.95,kKoy(`linear-gradient(${kr},${kTon(kr,.7)})`)); } }
  for (const s2 of [-1,1]) kYuz([s2*.3,-.17,s2<0?-.5:.5],[0,0,s2<0?1:-1],kNo([-s2*.4,-1,0]),1,.16,kDuz(gl?'#d5d9db':'#2a2c2e','180deg',1.1,.7));
  KOK.lov=kGrup([0,-.5,.28]); kYuz([-.012,.22,0],[1,0,0],[0,-1,0],.024,.26,'linear-gradient(90deg,#333,#111)',{ana:KOK.lov.e,tam:1}); kYuz([-.025,.27,.0],[1,0,0],[0,-1,0],.05,.08,'linear-gradient(90deg,#2a2a2a,#0c0c0c)',{ana:KOK.lov.e,tam:1,r:'12px'});
  KOK.bp=-.22;
}
/* helikopter: geniş cam, ayak altı penceresi, iki ekran */
function kHeli(P,t){ const cl=KOK.cl, R=t.renk;
  kYuz([cl-.5,-.2,.74],[1,0,0],kNo([0,-.3,-1]),1,.16,kKoy('linear-gradient(#0f1214,#22272b)'),{kes:[[0,1],[.06,0],[.94,0],[1,1]]});
  kYuz([cl-.46,-.24,.62],[1,0,0],kRx(.2),.92,.2,kDuz(R,'180deg',1.15,.85),{r:'0 0 26px 26px'});
  const e=(cx,f,hz)=>{ kYuz([cx-.083,-.245,.616],[1,0,0],kRx(.2),.166,.156,kKoy('linear-gradient(#272c31,#121518)'),{tam:1,r:'6px'}); KOK.dyn.push(kKan([cx-.075,-.252,.612],[1,0,0],kRx(.2),.15,.14,280,f,hz)); };
  e(0,gPFD,16); e(cl,gMotor,5); e(2*cl,gND,6);
  kYuz([cl-.08,-.44,.6],[1,0,0],kNo([0,-.6,-1]),.16,.5,kDuz(R,'180deg',1.1,.7)); kKan([cl-.06,-.45,.594],[1,0,0],kNo([0,-.6,-1]),.12,.2,null,tKonsol,0);
  for (const s of [-1,1]) { const X=s<0?-.6:2*cl+.6; kDirek([X,-.75,.7],[X-s*.05,.3,.55],.06,'#2f3539'); kDirek([X-s*.05,.3,.55],[X-s*.08,.42,-.2],.06,'#2f3539'); kDirek([X,-.6,.15],[X,.35,.1],.07,'#2f3539'); }
  kDirek([cl,-.22,.74],[cl,.4,.45],.05,'#2f3539'); kYuz([-.5,.44,.4],[1,0,0],kNo([0,.1,-1]),2*cl+1,.7,kDuz('#3d4347','180deg',1,.7));
  KOK.lov=kGrup([0,-.62,.32]); kYuz([-.014,.28,0],[1,0,0],[0,-1,0],.028,.3,'linear-gradient(90deg,#444,#151515)',{ana:KOK.lov.e,tam:1}); kYuz([-.028,.33,0],[1,0,0],[0,-1,0],.056,.09,'linear-gradient(90deg,#2a2a2a,#0c0c0c)',{ana:KOK.lov.e,tam:1,r:'12px'});
  KOK.gaz=[]; { const g=kGrup([-.32,-.55,.1]); kYuz([-.015,0,0],[0,0,1],[0,-1,0],.45,.03,'linear-gradient(#3a3f44,#15181b)',{ana:g.e,tam:1}); KOK.gaz.push(g); KOK.gazHeli=1; }
  KOK.bp=-.27;
}

/* ---------- kare başına ---------- */
function kGoster(on){
  const K=KOK; if (!K.el) { K.el=$('kok'); K.k3=K.el.firstElementChild; }
  K.el.hidden=!on; if (K.m) K.m.show=on&&K.mid===F.P.id&&K.mhazir; if (!on) { kGolge(false); kCamTick(false); return; }
  const uc=K.m&&K.mid===F.P.id&&K.mhazir, id=F.P.id+'|'+(HY.on&&HY.kur?HY.ad:'')+'|'+(uc?'3b':'css'); if (K.id!==id) { K.id=id; if (uc) kKurMeta(F.P,KMETA[F.P.id]); else kKur(F.P,F.b); }
  if (!uc&&KMETA[F.P.id]&&K.mhata!==F.P.id) kModelKur();
}
const KOK0=[0,0,0];
function kOrtu(o,cs,eng){   // geniş bakışta koltuğun arkasında kalan göstergeyi gizle
  const c=[(cs[0][0]+cs[3][0])/2,(cs[0][1]+cs[3][1])/2,(cs[0][2]+cs[3][2])/2], d=kSub(c,o);
  for (const b of eng) { let t0=0,t1=1, ok=true; for (let i=0;i<3&&ok;i++) { const lo=b[i]-b[i+3], hi=b[i]+b[i+3]; if (Math.abs(d[i])<1e-9) { if (o[i]<lo||o[i]>hi) ok=false; } else { let a=(lo-o[i])/d[i], z=(hi-o[i])/d[i]; if (a>z) [a,z]=[z,a]; t0=Math.max(t0,a); t1=Math.min(t1,z); if (t0>t1) ok=false; } } if (ok&&t1>0&&t0<1) return true; }
  return false;
}
function kTick(dt,Rv,Uv,Fv,pos,genis){
  KOK.genis=!!genis; pos=pos||KOK0;
  const K=KOK; if (!K.el||K.el.hidden) return;
  if (!F.paused) { F.trn=clamp((F.trn||0)+(wrap(F.hdg-(K.hp??F.hdg))/Math.max(dt,1e-3)/Math.max(1,F.warp||1)-(F.trn||0))*.15,-.3,.3); } K.hp=F.hdg;
  const cam=scene.camera, H=scene.canvas.clientHeight||innerHeight, D=(H/2)/Math.tan(cam.frustum.fovy/2); if (Math.abs(D-K.D)>.5) { K.D=D; K.el.style.perspective=D.toFixed(1)+'px'; }
  const S=K.S, tx=-S*kDot(Rv,pos), ty=S*kDot(Uv,pos), tz=D+S*kDot(Fv,pos);
  K.k3.style.transform=`matrix3d(${Rv[0]},${-Uv[0]},${-Fv[0]},0,${-Rv[1]},${Uv[1]},${Fv[1]},0,${-Rv[2]},${Uv[2]},${Fv[2]},0,${tx.toFixed(2)},${ty.toFixed(2)},${tz.toFixed(2)},1)`;
  const eng=K.genis?K.engel:null;
  for (const p of K.par) { let m=9; for (const c of p.c) m=Math.min(m,kDot(c,Fv)-kDot(pos,Fv)); const g=m>.03&&!(eng&&kOrtu(pos,p.c,eng)); if (g!==p.g) { p.g=g; p.e.style.visibility=g?'':'hidden'; } }
  // ışık: gece karanlık, göstergeler parlak kalır
  const L=Math.round(clamp(.05+NIGHT.d*.62,0,.7)*20)/20; if (L!==K.isik) { K.isik=L; K.el.style.setProperty('--kk',L); K.el.classList.toggle('gece',NIGHT.d>.5); }
  // kumandalar
  KOK.kR={pos,F:Fv,R:Rv,U:Uv,D}; const ix=F.ok?F.ok.x:F.auto?clamp(F.roll/(F.P.bank*D2R),-1,1)*.6:clamp(input.x+input.kx+(input.tx||0),-1,1), iy=F.ok?F.ok.y:F.auto?clamp((F.gam-(K.gam0||0))*6,-1,1)*.4:clamp(input.y+input.ky+(input.ty||0),-1,1); K.gam0=F.gam;
  K.lx=(K.lx||0)+(ix-(K.lx||0))*(1-Math.exp(-dt*8)); K.ly=(K.ly||0)+(iy-(K.ly||0))*(1-Math.exp(-dt*8));
  if (K.lov) { if (K.lovI) { kGrupR(K.lovI,kRotZ(-K.lx*.6)); K.lov.o=[K.lov.o[0],K.lov.o[1],K.lov.oz||(K.lov.oz=K.lov.o[2])]; K.lov.o[2]=K.lov.oz-K.ly*.05; kGrupR(K.lov,[[1,0,0],[0,1,0],[0,0,1]]); } else kGrupR(K.lov,kMM(kRotZ(-K.lx*.35),kRotX(-K.ly*.3))); }
  if (K.gaz) { const th=F.thrShow||0; for (const g of K.gaz) { if (K.gazGA) { g.o2=g.o2||g.o.slice(); g.o=[g.o2[0],g.o2[1],g.o2[2]-.05+th*.05]; kGrupR(g,[[1,0,0],[0,1,0],[0,0,1]]); } else if (K.gazHeli) kGrupR(g,kRotX(-.1-th*.35)); else kGrupR(g,kRotX(-.4+th*.9)); } }
  if (K.tkKol) { const d=F.tk?F.gc:1; K.tkA=(K.tkA??0)+((d?0:Math.PI)-(K.tkA??0))*(1-Math.exp(-dt*9)); kGrupR(K.tkKol,kRotX(K.tkA)); const s=F.tk?(F.gp>=1?'y':F.gp!==F.gc?'k':''):'y'; if (s!==K.tkS) { K.tkS=s; for (const e of K.tkIs) e.dataset.s=s; } }
  if (K.ipi) { K.ipa=(K.ipa||0)+((clamp(-(F.trn||0)*3+(F.auto?0:(input.x+input.kx+(input.tx||0))*.25),-.9,.9))-(K.ipa||0))*(1-Math.exp(-dt*3)); kGrupR(K.ipi,kMM(kRotY(K.ipa+Math.sin(performance.now()/90)*.04*clamp(F.v/30,0,1)),kRotX(.25))); }
  kModelTick(dt); kLambaTick(Rv,Uv,Fv,pos); kIsikBoya();
  // göstergeler: sırayla, kendi hızlarında
  const now=performance.now()/1000, L2=K.ins.length, i0=K.i||0; let n=0, d=null; for (let j=0;j<L2&&n<3;j++) { const i=(i0+j)%L2, g=K.ins[i]; if (now-g.t>=1/g.hz) { d=d||kVeri(); g.t=now; n++; K.i=i+1; g.ciz(g.x,g.c.width,g.c.height,d); } }
}
/* sarsıntı: yerde tekerlek, iniş darbesi */
function kTitre(dt){ const K=KOK, a=(F.ground&&!F.paused&&F.v>1?.0022*clamp(F.v/60,0,1):0)+(K.js||0); K.js=(K.js||0)*Math.exp(-dt*4); const r=()=>(Math.random()*2-1)*a; K.jt[0]+=(r()-K.jt[0])*.5; K.jt[1]+=(r()-K.jt[1])*.5; return K.jt; }
