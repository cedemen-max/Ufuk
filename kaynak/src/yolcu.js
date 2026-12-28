/* ---------- yolcu olarak uçma: koltuk seçme, uçağa binme, kemer ışığı, ikram, kabin ışığı ----------
   F.yol = {b: bölüm, r: sıra, s: yan (1 sol, -1 sağ), ad: koltuk no, z: kabinin kayması, ...}. Uçağı baştan sona otopilot (ya da canlı izleme) uçurur, kumanda tuşları gizlidir.
   Koltuk değişince kabin modeli gövde boyunca kaydırılır (z), böylece kanat gerçekte olduğu yerde görünür; sağ koltuklar sol koltuğun aynasıdır. */
/* bölümler önden arkaya: b KBBOL sırası, k koltuk dizilişi, n sıra sayısı, ilk ilk sıranın no'su, ar numaraların artışı, z ilk ve son sıranın gövdedeki yeri (m, burun artı) */
const YOL_PL={
  dargovde:[{b:1,ad:'Business',k:'2-2',n:3,ilk:1,ar:1,z:[11,8.6]},{b:0,ad:'Ekonomi',k:'3-3',n:9,ilk:5,ar:3,z:[6.4,-12]}],
  genisgovde:[{b:0,ad:'Business',k:'1-2-1',n:5,ilk:1,ar:1,z:[19,10]},{b:1,ad:'Ekonomi',k:'2-4-2',n:9,ilk:12,ar:4,z:[7,-20]}],
  dev:[{b:0,ad:'Süit, üst kat',k:'1',n:1,ilk:1,ar:1},{b:1,ad:'Business, üst kat',k:'1-2-1',n:6,ilk:6,ar:3,z:[10,-14]},{b:2,ad:'Ekonomi, alt kat',k:'3-4-3',n:9,ilk:41,ar:5,z:[17,-20]}],
  supersonik:[{b:0,ad:'Kabin',k:'2-2',n:8,ilk:1,ar:3,z:[12,-16]}], turboprop:[{b:0,ad:'Kabin',k:'2-2',n:6,ilk:2,ar:2,z:[5,-4.5]}], isjeti:[{b:0,ad:'Özel salon',k:'1-1',n:1,ilk:1,ar:1}] };
const YOL_KANAT={dargovde:[4,-3],genisgovde:[8,-5],dev:[10,-8],supersonik:[6,-17],turboprop:[2,-1]}, YOL_BIN=6.4;   // kanadın gövdeye bağlandığı yer; uçağa binme süresi (sn)
const YLC={bek:null,sonra:null,P:null,sec:null,ac:0};
const yolZ=(k,r)=>k.z?k.n>1?lerp(k.z[0],k.z[1],r/(k.n-1)):k.z[0]:null;
function yolHarf(k){ let i=0; return k.k.split('-').map(n=>Array.from({length:+n},()=>'ABCDEFGHJK'[i++])); }
/* kayıttan ya da seçimden gelen koltuk; bozuksa ilk koltuk */
function yolKoltuk(P,q){ const L=YOL_PL[P.id]; if (!L) return {b:0,r:0,s:1,ad:'',i:0}; const i=q&&L[q.i]?q.i:0, k=L[i], r=q&&Number.isInteger(q.r)?clamp(q.r,0,k.n-1):0, H=yolHarf(k), s=q&&q.s===-1&&H.length>1?-1:1; return {i,b:k.b,r,s,ad:(k.ilk+r*k.ar)+(s>0?H[0][0]:H.at(-1).at(-1))}; }
/* ---- koltuk seçme ekranı ---- */
function yolSec(P,sonra){ YLC.P=P; YLC.sonra=sonra; const e=F&&F.yol&&F.P===P?F.yol:store.get('koltuk',{})[P.id]; if (!YOL_PL[P.id]) { YLC.sec=yolKoltuk(P); yolOnay(); return; } YLC.sec=yolKoltuk(P,e); yolCiz(); openSheet('koltukS'); YLC.ac=performance.now(); const L=$('koltukL'), b=L.querySelector('[aria-pressed=true]'); if (b) L.scrollTop=b.offsetTop-L.clientHeight/2; }
function yolCiz(){
  const P=YLC.P, S=YLC.sec, L=YOL_PL[P.id], W=YOL_KANAT[P.id]; $('koltukP').textContent=`${P.name}. Cam kenarındaki koltuklardan birini seç.`;
  $('koltukL').innerHTML='<div class="kg">'+L.map((k,i)=>`<h3>${k.ad}</h3>`+Array.from({length:k.n},(_,r)=>{ const no=k.ilk+r*k.ar, H=yolHarf(k), z=yolZ(k,r), kn=!!(W&&z!==null&&z<=W[0]&&z>=W[1]);
    return `<div class="ks${kn?' kn':''}">`+H.map((g,a)=>`<span>`+g.map((h,j)=>{ const s=a===0&&j===0?1:a===H.length-1&&j===g.length-1?-1:0; return s?`<button data-i="${i}" data-r="${r}" data-s="${s}" aria-pressed="${S.i===i&&S.r===r&&S.s===s}" aria-label="${no}${h}, ${s>0?'sol':'sağ'} cam kenarı${kn?', kanat üstü':''}">${no}${h}</button>`:'<i></i>'; }).join('')+'</span>').join('')+'</div>'; }).join('')).join('')+'</div>';
  const k=L[S.i], z=yolZ(k,S.r), kn=W&&z!==null?z>W[0]?'Kanadın önünde, yer iyi görünür':z<W[1]?'Kanadın arkasında, kanat önünde kalır':'Kanadın üstünde':''; $('koltukO').innerHTML=`<b>${S.ad}</b><span>${k.ad}, ${S.s>0?'sol':'sağ'} cam kenarı${kn?`<small>${kn}</small>`:''}</span>`; $('koltukB').textContent=F&&F.yol?'Bu koltuğa geç':'Uçağa bin';
}
function yolOnay(){ const P=YLC.P, S=YLC.sec, f=YLC.sonra; if (YOL_PL[P.id]) store.set('koltuk',{...store.get('koltuk',{}),[P.id]:{i:S.i,r:S.r,s:S.s}}); $('koltukS').hidden=true; YLC.sonra=null; if (f) f(S); }
/* q koltukla go() çalışır: uçuş, YLC.bek'i startFlight içinde alır */
const yolUc=(P,go)=>yolSec(P,q=>{ YLC.bek=q; go(); });
/* ---- uçuş başında (startFlight) ---- */
function yolKur(dv,yerde){
  const q=YLC.bek||(dv&&dv.yol&&typeof dv.yol==='object'?dv.yol:null); YLC.bek=null; yolSil(); if (!q||F.tur||!F.to) return false; F.auto=true;
  F.yol={...yolKoltuk(F.P,q),kemer:true,sk:0,l:1,okuma:0,bt:yerde&&!dv&&YOL_PL[F.P.id]&&!matchMedia('(prefers-reduced-motion:reduce)').matches?0:YOL_BIN,bek:0,f:new Set(),t0:performance.now()}; yolYer(); view.mode=2; $('bIkram').disabled=true; $('bIkram').lastElementChild.textContent='kemer bağlı'; kbPerde(true); return true;
}
function yolYer(){ const Y=F.yol, k=(YOL_PL[F.P.id]||[])[Y.i]; F.bolum=Y.b; const M=kbM(), z=k?yolZ(k,Y.r):null; Y.z=z===null||!M||M.taban?0:z-(F.b.win[2]+(M.kay||0)); }
function yolSil(){ const T=$('tepsi'); T.innerHTML=''; T.hidden=true; $('ikram').hidden=true; $('kemer').hidden=true; }
function yolDegis(){ const me=F; F.paused=true; yolSec(F.P,q=>{ if (F!==me) return; F.paused=false; const Y=F.yol, ayni=Y.b===q.b; kbPerde(true); setTimeout(()=>{ if (F!==me||!F.yol) return; Object.assign(Y,q); Y.bt=YOL_BIN; yolYer(); if (!ayni||!KB.m) kbSil(); view.mode=2; view.yaw=view.pitch=0; view.zoom=1; paintHud(); toast(`Koltuğun ${Y.ad}`); if (ayni&&KB.hazir) kbPerde(false); },420); }); }
function yolPilot(){ F.yol=null; yolSil(); view.mode=5; view.yaw=view.pitch=0; view.zoom=1; view.hdg=F.hdg; if (opt.ctl==='egim') egimIste(); kbSil(); kbPerde(false); paintHud(); toast('Pilot koltuğundasın. Kumanda otopilotta, istediğin an al',3800); }
/* ---- uçağa binme: koridordan arkaya yürüyüp koltuğa oturma. n: oturunca bakış ---- */
const yolBin=()=>!!(F&&F.yol&&F.yol.bt<YOL_BIN);
function yolYuru(dt,G,n){
  const Y=F.yol, s=Y.s; if (!F.paused) Y.bt=Math.min(YOL_BIN,Y.bt+Math.min(dt,.1)); const u=smooth(0,4.4,Y.bt), w=smooth(4.2,YOL_BIN,Y.bt), z0=Math.min(G.kor[5]??8.5,G.k[2]+4.2), ad=Math.sin(Y.bt*Math.PI*1.7)*(1-w)*smooth(0,.5,Y.bt)*smooth(4.4,3.8,Y.bt);
  const g=[G.kor[0]*s,G.kor[1]+Math.abs(ad)*.03,lerp(z0,G.k[2],u)], y0=-Math.PI*s+Math.sin(Y.bt*.9)*.12*(1-w); return {g:g.map((v,i)=>lerp(v,n.g[i],w)),ya:lerp(y0,n.ya,w),pt:lerp(-.14,n.pt,w),rol:n.rol*w+ad*.006};
}
/* ---- kemer ışığı, anonslar, ışık ---- */
function yolDing(){ if (opt.snd!=='1'||(F.warp||1)>4) return; sesTek(740,.5,.09); setTimeout(()=>F&&sesTek(587,.7,.09),380); }
function yolKemer(){   // ışık yanmalı mı
  const P=F.P, pl=F.plan, agl=F.alt-F.gs-F.b.ground; if (F.ground||F.landed||!pl) return !F.over; if (RZ.tb>.28) return true; const L=F.auto&&F.left&&F.phase!=='climb'?F.left:dist(F,F.to); if (F.phase==='final'||L<pl.D*3||L<pl.D*6&&F.vs<-2) return true;
  return agl<Math.min(3000,Math.max(300,(pl.cruise-pl.el)*.7));
}
function yolTick(dt){
  const Y=F&&F.yol; if (!Y) return; if (F.paused) return; const kb=TEL_KABIN.has(F.P.id), t=performance.now(), f=Y.f, bir=(k,x,o)=>{ if (!f.has(k)) { f.add(k); telSoyle(k,x||{},o||30); } };
  if (yolBin()) { if (!KB.hazir&&t-Y.t0>15e3||KB.hata===F.P.id||view.mode!==2) Y.bt=YOL_BIN; else if (!F.ger) F.hold=Math.max(F.hold,1); if (yolBin()) return; F.hold=Math.min(F.hold,.5); toast(`Koltuğun ${Y.ad}. İyi uçuşlar`,3400); }
  const k=yolKemer(); if (k!==Y.kemer) { Y.sk+=dt; if (Y.sk>(k?.5:4)) { Y.kemer=k; Y.sk=0; const ilk=!f.has('isik0'); f.add('isik0'); if (!F.landed) { if (!ilk||F.t>20) yolDing(); if (!k) { Y.ik=t+14e3; if (kb) bir('kemer'); } else yolTopla(); } hudT=0; } } else Y.sk=0;
  if (kb) { if (TEL.f.has('hosgeldin')&&!TEL.son&&!TEL.q.length&&F.phase==='taksi'&&!F.landed) bir('guvenlik'); if (NIGHT.d>.5&&F.ground&&!F.landed&&F.phase==='taksi'&&F.path&&F.path.len-F.ps<260) bir('kisik'); }
  if (!Y.kemer&&!F.ground) { if (Y.ik&&t>Y.ik&&kb) { Y.ik=0; if (!f.has('ikram')) { bir('ikram'); $('bIkram').classList.add('yeni'); if (opt.tel==='0') toast('İkram servisi başladı'); } } if (TEL_ANONS.has(F.P.id)&&(f.has('ikram')||!kb)&&!TEL.son&&!TEL.q.length&&F.alt>F.plan.cruise*.93&&F.left>F.plan.D*6) bir('seyir',{y:n0(Math.round((opt.unit==='kt'?F.alt/.3048:F.alt)/100)*100),d:Math.max(5,Math.round(kalanSure(F.left)/300)*5)}); }
  const ge=smooth(.35,.75,NIGHT.d), h=Y.okuma||F.ground&&F.phase!=='roll'&&!(F.phase==='taksi'&&f.has('kisik'))||F.over?1:lerp(1,Y.kemer?.24:.5,ge); Y.l+=(h-Y.l)*(1-Math.exp(-dt*.9));
  const b=$('kemer'); if (b.hidden===Y.kemer) b.hidden=!Y.kemer; const a=$('bIkram').lastElementChild, y=Y.kemer?F.landed?'bitti':'kemer bağlı':$('tepsi').childElementCount?'yeni iste':'iste'; if (a.textContent!==y) { a.textContent=y; $('bIkram').disabled=Y.kemer; } const o=$('bOkuma'), g=ge<.3||!kbIc(); if (o.hidden!==g) o.hidden=g;
}
/* ---- ikram ---- */
const YOL_IK={cay:['Çay',5],kahve:['Kahve',5],su:['Su',5],portakal:['Portakal suyu',5],elma:['Elma suyu',5],simit:['Simit',4],sandvic:['Sandviç',4],kek:['Kek',4]}, YOL_ICK=new Set(['cay','kahve','su','portakal','elma']);
const YOL_RENK={cay:'#b8431a',kahve:'#4b2a18',su:'#bfe6f5',portakal:'#f7a11f',elma:'#e6c64a'};
function yolResim(k,n){   // n: kalan yudum ya da lokma (0…1)
  if (YOL_ICK.has(k)) { const c=YOL_RENK[k], id='yk'+k; if (k==='kahve') return `<svg viewBox="0 0 64 64"><ellipse cx="29" cy="55" rx="25" ry="5" fill="#d5dde2"/><path d="M45 27h5a7 7 0 0 1 0 16h-7" fill="none" stroke="#f2f5f7" stroke-width="4"/><path d="M11 22h36v14a16 16 0 0 1-16 17h-4a16 16 0 0 1-16-17z" fill="#f2f5f7"/><ellipse cx="29" cy="22" rx="18" ry="5.500" fill="#cfd8de"/>${n>0?`<ellipse cx="29" cy="${(26-3.500*n).toFixed(1)}" rx="${(12+4*n).toFixed(1)}" ry="${(2.500+1.700*n).toFixed(1)}" fill="${c}"/>`:''}${n>.5?'<path class="bh" d="M23 14c-3-4 3-5 0-9M34 14c-3-4 3-5 0-9"/>':''}</svg>`;
    const yol=k==='cay'?'M20 12c0 10 5 13 5 20s-7 9-7 16c0 5 5 7 14 7s14-2 14-7c0-7-7-9-7-16s5-10 5-20z':'M17 10l4 42c0 3 5 4 11 4s11-1 11-4l4-42z', y=lerp(54,k==='cay'?17:16,n); return `<svg viewBox="0 0 64 64">${k==='cay'?'<ellipse cx="32" cy="56" rx="24" ry="5" fill="#d9453a"/><ellipse cx="32" cy="55" rx="19" ry="3.500" fill="#f4f7f8"/>':''}<clipPath id="${id}"><path d="${yol}"/></clipPath><path d="${yol}" fill="#ffffff3d"/><g clip-path="url(#${id})"><rect x="8" y="${y.toFixed(1)}" width="48" height="50" fill="${c}"/><rect x="8" y="${y.toFixed(1)}" width="48" height="2" fill="#ffffff66"/></g><path d="${yol}" fill="none" stroke="#ffffffd0" stroke-width="2"/>${k==='cay'&&n>.5?'<path class="bh" d="M28 9c-3-3 3-4 0-8M37 9c-3-3 3-4 0-8"/>':''}</svg>`; }
  const id='ym'+k, B=[[54,20],[10,20],[52,46],[14,48]].slice(0,Math.round((1-n)*4)), ic=k==='simit'?'<circle cx="32" cy="33" r="17" fill="none" stroke="#a8561c" stroke-width="13"/><circle cx="32" cy="32" r="17" fill="none" stroke="#c97a33" stroke-width="8"/>'+Array.from({length:20},(_,i)=>{ const a=i*2.4, r=14+i%4*2; return `<ellipse cx="${(32+Math.cos(a)*r).toFixed(1)}" cy="${(32+Math.sin(a)*r).toFixed(1)}" rx="1.600" ry="1" fill="#f6e3b5" transform="rotate(${i*47} ${(32+Math.cos(a)*r).toFixed(1)} ${(32+Math.sin(a)*r).toFixed(1)})"/>`; }).join('')
    :k==='sandvic'?'<path d="M8 40h48v7a5 5 0 0 1-5 5H13a5 5 0 0 1-5-5z" fill="#d99a52"/><path d="M6 37c4 5 8-1 13 3s8-2 13 1 8-3 13 1 9-1 13-3l-3-5H9z" fill="#5da845"/><rect x="8" y="30" width="48" height="5" fill="#d8432f"/><path d="M7 27h50l-6 5-6-3-7 5-8-5-8 4z" fill="#ffd45a"/><path d="M8 27c0-10 10-15 24-15s24 5 24 15z" fill="#e3a85e"/>'
    :'<path d="M10 24h44l-6 28a4 4 0 0 1-4 3H20a4 4 0 0 1-4-3z" fill="#7b4a2b"/><path d="M19 26l3 28M28 26l1 28M36 26l-1 28M45 26l-3 28" stroke="#5e361d" stroke-width="2"/><path d="M8 26c-2-9 8-9 9-12 3-7 25-7 29 0 2 4 11 3 10 12z" fill="#c98544"/><g fill="#5b2f17"><circle cx="22" cy="19" r="2.400"/><circle cx="33" cy="14" r="2.400"/><circle cx="42" cy="21" r="2.400"/></g>';
  return `<svg viewBox="0 0 64 64"><mask id="${id}"><rect width="64" height="64" fill="#fff"/>${n<=0?'<rect width="64" height="64"/>':B.map(q=>`<circle cx="${q[0]}" cy="${q[1]}" r="17"/>`).join('')}</mask><g mask="url(#${id})">${ic}</g>${n<=0?'<g fill="#e9c98d"><circle cx="24" cy="48" r="1.500"/><circle cx="33" cy="51" r="1.200"/><circle cx="40" cy="47" r="1.600"/></g>':''}</svg>`;
}
function yolIkram(on){ const m=$('ikram'); if (on) { viewMenu(false); warpMenu(false); rehMenu(false); $('bIkram').classList.remove('yeni'); const d=k=>`<button data-k="${k}">${yolResim(k,1).replaceAll(/id="y/g,'id="z').replaceAll('url(#y','url(#z')}${YOL_IK[k][0]}</button>`, K=Object.keys(YOL_IK); m.innerHTML='<b>Ne alırsın?</b><div>'+K.map(d).join('')+'</div>'; } m.hidden=!on; $('bIkram').setAttribute('aria-expanded',on); }
function yolVer(k){
  const Y=F.yol, T=$('tepsi'), c=YOL_ICK.has(k)?'i':'y'; yolIkram(false); if (Y.kemer) return; let b=T.querySelector(`[data-c=${c}]`); if (!b) { b=document.createElement('button'); b.dataset.c=c; c==='i'?T.prepend(b):T.append(b); } b.dataset.k=k; b.dataset.n=YOL_IK[k][1]; yolTepsi(b); T.hidden=false; T.classList.remove('gel'); void T.offsetWidth; T.classList.add('gel'); sesSerin(); if (!Y.f.has('ipucu')) { Y.f.add('ipucu'); toast('Yemek ve içmek için tepsine dokun',3200); }
}
const sesSerin=()=>{ if (opt.snd==='1') { sesTek(2300,.09,.03); setTimeout(()=>F&&sesTek(2900,.12,.02),70); } };
function yolTepsi(b){ const k=b.dataset.k, n=+b.dataset.n; b.innerHTML=yolResim(k,n/YOL_IK[k][1]); b.setAttribute('aria-label',`${YOL_IK[k][0]}, ${n?(YOL_ICK.has(k)?'bir yudum al':'bir lokma al'):'bitti'}`); }
function yolYe(b){ const n=+b.dataset.n; if (n<1) return; b.dataset.n=n-1; yolTepsi(b); if (opt.snd==='1') YOL_ICK.has(b.dataset.k)?sesPat(900,.22,.35,3):sesPat(1700,.09,.5,1.4); if ([...$('tepsi').children].every(q=>+q.dataset.n<1)) { const me=F; setTimeout(()=>{ if (F!==me||[...$('tepsi').children].some(q=>+q.dataset.n>0)) return; yolTopla(); toast('Afiyet olsun'); },1100); } }
function yolTopla(){ $('tepsi').hidden=true; $('tepsi').innerHTML=''; if (!$('ikram').hidden) yolIkram(false); $('bIkram').classList.remove('yeni'); }
function yolOlaylar(){
  $('koltukL').onclick=e=>{ const b=e.target.closest('button'); if (!b||performance.now()-YLC.ac<450) return; const d=b.dataset; YLC.sec=yolKoltuk(YLC.P,{i:+d.i,r:+d.r,s:+d.s}); const y=$('koltukL').scrollTop; yolCiz(); $('koltukL').scrollTop=y; }; $('koltukB').onclick=()=>{ if (performance.now()-YLC.ac>450) yolOnay(); };
  $('bYolcu').onclick=()=>{ if (!ready||busy) return; if (!sel.from) return openSearch('from'); if (!sel.to||sel.to===sel.from) return openSearch('to'); yolUc(sel.plane,()=>{ SES.n1=0; sesAc(); startFlight(sel.from,sel.to,sel.plane,sel.mode); }); };
  $('bIkram').onclick=()=>yolIkram($('ikram').hidden); $('ikram').onclick=e=>{ const b=e.target.closest('button'); if (b) yolVer(b.dataset.k); }; $('tepsi').onclick=e=>{ const b=e.target.closest('button'); if (b) yolYe(b); }; $('bOkuma').onclick=()=>{ const Y=F&&F.yol; if (!Y) return; Y.okuma=Y.okuma?0:1; $('bOkuma').setAttribute('aria-pressed',!!Y.okuma); };
}
