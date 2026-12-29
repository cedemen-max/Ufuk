/* ---------- sesler: hepsi anında sentezlenir, ses dosyası yok ---------- */
const SES={ac:null,n:null,n1:0,t:0,bip:0,ses:null,konus:0,iz:null};
function sesTipi(P){ return P.bal?'elektrik':P.heli?'heli':P.id==='planor'?'elektrik':P.id==='turboprop'||P.id==='deniz'?'turbo':P.nose?'piston':P.fighter?'savas':'jet'; }
function sesAc(){   // dokunma anında çağrılır: iOS sesi ancak böyle açar
  if (opt.snd!=='1') return;
  try { if (!SES.ac) sesKur(); if (SES.ac.state!=='running') SES.ac.resume().catch(()=>{}); } catch (e) { console.warn('ses',e); SES.ac=null; SES.n=null; }
  if (!SES.konus&&window.speechSynthesis&&window.SpeechSynthesisUtterance) { SES.konus=1; try { const u=new SpeechSynthesisUtterance(' '); u.volume=0; speechSynthesis.speak(u); } catch {} }
}
function sesKur(){
  const ac=new (window.AudioContext||window.webkitAudioContext)(); SES.ac=ac;
  const R=ac.sampleRate, buf=(s,kahve)=>{ const b=ac.createBuffer(1,R*s|0,R), d=b.getChannelData(0); let l=0; for (let i=0;i<d.length;i++) { const w=Math.random()*2-1; if (kahve) { l=(l+.02*w)/1.02; d[i]=l*3.4; } else d[i]=w*.6; } return b; };
  const beyaz=buf(2.3,0), kahve=buf(3.1,1);
  const kay=b=>{ const s=ac.createBufferSource(); s.buffer=b; s.loop=true; s.start(0,Math.random()*b.duration); return s; };
  const G=(v=0)=>{ const x=ac.createGain(); x.gain.value=v; return x; }, B=(t,f,q=.7)=>{ const x=ac.createBiquadFilter(); x.type=t; x.frequency.value=f; x.Q.value=q; return x; };
  const O=(t,f)=>{ const o=ac.createOscillator(); if (typeof t==='string') o.type=t; else o.setPeriodicWave(t); o.frequency.value=f; o.start(); return o; };
  const dalga=(n,k,cos)=>{ const re=new Float32Array(n+1), im=new Float32Array(n+1); for (let i=1;i<=n;i++) (cos?re:im)[i]=1/Math.pow(i,k); return ac.createPeriodicWave(re,im,{disableNormalization:!!cos}); };
  const ana=G(0), komp=ac.createDynamicsCompressor(); komp.threshold.value=-14; komp.ratio.value=5; komp.knee.value=8; komp.attack.value=.01; komp.release.value=.25;
  const iz=ac.createAnalyser(); iz.fftSize=1024; ana.connect(komp); komp.connect(ac.destination); komp.connect(iz); SES.iz=iz;
  const ic=B('lowpass',9000,.5); ic.connect(ana);   // kabinin içinden duyulan motor sesi
  const ug={f:B('lowpass',400,.6),g:G()}; kay(kahve).connect(ug.f).connect(ug.g).connect(ic);           // egzoz uğultusu
  const fan={f:B('bandpass',1500,.9),g:G()}; kay(beyaz).connect(fan.f).connect(fan.g).connect(ic);       // fan tıslaması
  const isl={o1:O('sine',1200),o2:O('triangle',1760),g:G()}; isl.o1.connect(isl.g); isl.o2.connect(isl.g); isl.g.connect(ic);   // türbin ıslığı
  const vz={o:O(dalga(28,.55),40),f:B('lowpass',700,1.1),g:G()}; vz.o.connect(vz.f).connect(vz.g).connect(ic);                   // pervane, piston
  const rt={f:B('lowpass',360,.8),g:G(),lfo:O(dalga(9,.25,1),18),d:G(0)}; kay(kahve).connect(rt.f).connect(rt.g).connect(ic); rt.lfo.connect(rt.d).connect(rt.g.gain);   // rotor şaplaması, art yakıcı
  const rz={f:B('bandpass',600,.55),g:G()}; kay(beyaz).connect(rz.f).connect(rz.g).connect(ana);        // rüzgâr
  const yr={f:B('lowpass',130,.7),g:G()}; kay(kahve).connect(yr.f).connect(yr.g).connect(ana);           // tekerlek yuvarlanması
  const hd={o:O('sawtooth',125),f:B('lowpass',420,2),g:G()}; hd.o.connect(hd.f).connect(hd.g).connect(ana);   // teker hidroliği
  const yg={f:B('highpass',1400,.4),g:G()}; kay(beyaz).connect(yg.f).connect(yg.g).connect(ana);          // yağmur
  const sr={f:B('bandpass',850,1.3),g:G()}; kay(beyaz).connect(sr.f).connect(sr.g).connect(ana);         // gövde sürtünmesi
  SES.n={ana,ic,ug,fan,isl,vz,rt,rz,yr,hd,sr,yg,beyaz,kahve,G,B,kay};
}
/* kısa sesler: iniş, tak, uyarı, otopilot */
function sesTek(f,sure,vol,tip='sine',f2){ const S=SES; if (!S.n||S.ac.state!=='running') return; const ac=S.ac, t=ac.currentTime, o=ac.createOscillator(), g=ac.createGain(); o.type=tip; o.frequency.setValueAtTime(f,t); if (f2) o.frequency.exponentialRampToValueAtTime(f2,t+sure); g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(vol,t+.012); g.gain.setValueAtTime(vol,t+Math.max(.015,sure-.05)); g.gain.linearRampToValueAtTime(0,t+sure); o.connect(g).connect(S.n.ana); o.start(t); o.stop(t+sure+.02); }
function sesPat(f,sure,vol,q=1,gec=0,tip='bandpass'){ const S=SES; if (!S.n||S.ac.state!=='running') return; const ac=S.ac, t=ac.currentTime+gec, s=ac.createBufferSource(), b=ac.createBiquadFilter(), g=ac.createGain(); s.buffer=tip==='lowpass'?S.n.kahve:S.n.beyaz; b.type=tip; b.frequency.value=f; b.Q.value=q; g.gain.setValueAtTime(vol,t); g.gain.exponentialRampToValueAtTime(.0005,t+sure); s.connect(b).connect(g).connect(S.n.ana); s.start(t,Math.random()); s.stop(t+sure+.05); }
function sesOlay(k,x=0){
  if (opt.snd!=='1'||!SES.n||!F||(F.warp||1)>3&&k!=='carp') return; const ic=view.mode===1||view.mode===2||view.mode===5||view.mode===8;
  if (k==='temas') { const s=clamp(x/4,.2,1); sesPat(150,.4,1.4*s,.7,0,'lowpass'); sesTek(58,.3,.4*s,'sine',38); if (!F.P.heli&&F.P.id!=='planor') { sesPat(1900,.18,2*s*(ic?.5:1),2.2); sesPat(2300,.14,1.5*s*(ic?.5:1),2.4,.09); } }
  else if (k==='tak') { sesPat(320,.18,ic?1.1:.6,.8,0,'lowpass'); sesTek(85,.12,ic?.3:.15,'sine',55); }
  else if (k==='ap1') { sesTek(880,.14,.12); setTimeout(()=>sesTek(1175,.2,.12),130); }
  else if (k==='ap0') { for (let i=0;i<3;i++) setTimeout(()=>{ sesTek(1320,.11,.1,'triangle',980); },i*230); }
  else if (k==='gok') { sesPat(90,2.6+x*1.5,(ic?.7:1.1)*(.5+.5*x),.6,0,'lowpass'); sesPat(60,3.4,.7,.5,.35,'lowpass'); }
  else if (k==='acil') { for (let i=0;i<3;i++) setTimeout(()=>{ sesTek(990,.16,.13,'triangle'); setTimeout(()=>sesTek(740,.18,.13,'triangle'),170); },i*430); }
  else if (k==='kus') { sesPat(180,.5,1.8,.7,0,'lowpass'); sesPat(900,.35,1.2,.9,.05); setTimeout(()=>sesOlay('acil'),600); }
  else if (k==='salter') sesPat(2600,.05,1.1,1.6);
  else if (k==='mars') { for (let i=0;i<8;i++) sesPat(260,.13,1.1,1.2,i*.19); }
  else if (k==='kop') { sesPat(160,1.1,1.8,.6,0,'lowpass'); sesPat(900,.4,1.6,.8,.03); sesPat(2400,.25,1,1.4,.1); }
  else if (k==='patla') { sesPat(75,3.4,3,.6,0,'lowpass'); sesPat(260,1.9,1.9,.6,.02,'lowpass'); sesPat(850,.5,1.1,.7); sesPat(60,4.5,1.3,.5,.5,'lowpass'); for (let i=0;i<5;i++) sesPat(1500+i*350,.12,.35,2,.6+i*.27+Math.random()*.15); }
  else if (k==='surt') { sesPat(1300,.4,1.1*x,.8); sesPat(240,.45,1.2*x,.6,0,'lowpass'); }
  else if (k==='carp') { sesPat(120,1.8,2.2,.5,0,'lowpass'); sesPat(420,.9,2.5,.7); sesTek(45,1.2,.5,'sine',25); }
}
function sesKonus(s){ const S=SES; if (!window.speechSynthesis) return; if (S.ses===null) { const v=speechSynthesis.getVoices(); S.ses=v.find(x=>/^en[-_]US/i.test(x.lang))||v.find(x=>/^en/i.test(x.lang))||(v.length?false:null); } if (!S.ses) return; try { const u=new SpeechSynthesisUtterance(s); u.voice=S.ses; u.lang=S.ses.lang; u.rate=1.2; u.pitch=.85; u.volume=.85; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch {} }
const CAGRI=[[1000,'One thousand'],[500,'Five hundred'],[100,'One hundred'],[50,'Fifty'],[40,'Forty'],[30,'Thirty'],[20,'Twenty'],[10,'Ten']];
function sesTick(dt){
  const S=SES; if (!F) return; const P=F.P, tip=sesTipi(P);
  const hedef=F.belly||F.crash?0:F.ok?clamp((F.ok.rpm-300)/2400,0,1):F.thrShow||0, bos=F.ok||tip==='elektrik'||acilSuz()?0:F.kz||F.kir?0:F.over?.12:.2, tau=tip==='jet'||tip==='savas'?(hedef>S.n1?2.4:1.7):tip==='heli'?1.1:.6;
  if (!F.paused) S.n1+=(Math.max(bos,hedef)-S.n1)*(1-Math.exp(-Math.min(dt,.2)/tau));   // motor devri: kokpit göstergeleri de kullanır
  const n=S.n; if (!n) return; const ac=S.ac, t=ac.currentTime; if (ac.state!=='running') return;
  const m=view.mode, kab=m===1||m===2||m===5, alt=m===4, ac0=opt.snd==='1'&&!F.paused, T=(p,v,k=.12)=>p.setTargetAtTime(v,t,k);
  const k=S.n1, k2=k*k, w=clamp(F.v/260,0,1), w2=w*w;
  T(n.ana.gain,ac0?(F.over?.8:1.7):0,.25);
  const uz=m===3?.3:m===0?1/(.55+.45*view.zoom):1, me=P.jets&&P.jets.length>1?1.25:1;
  let ug=0,ugf=300,fan=0,fanf=1200,isl=0,islf=1200,vz=0,vzf=50,vzc=600,rt=0,rtf=18,rtd=0,ic=12000;
  if (tip==='jet') { ug=(.045+.3*k2)*me; ugf=170+1500*k; fan=.012+.07*k2; fanf=900+2300*k; isl=.006+.022*k; islf=1000+3000*k; if (P.id==='supersonik'&&k>.9) { rt=.16*(k-.9)*10; rtf=31+Math.random()*8; rtd=.6; } }
  else if (tip==='savas') { ug=.07+.42*k2; ugf=140+1100*k; fan=.02+.06*k2; fanf=700+1800*k; isl=.005+.014*k; islf=1400+2600*k; if (k>.88) { rt=.22*(k-.88)/.12; rtf=33+Math.random()*9; rtd=.7; } }
  else if (tip==='turbo') { vz=.03+.11*k; vzf=78+44*k; vzc=320+900*k; isl=.006+.016*k; islf=2300+2300*k; ug=.025+.1*k2; ugf=280+700*k; fan=.008+.03*k; fanf=1400+1500*k; }
  else if (tip==='piston') { vz=.05+.14*k; vzf=(28+62*k)*(1+(Math.random()-.5)*.012); vzc=260+780*k; ug=.018+.06*k2; ugf=380+600*k; fan=.006+.02*k; }
  else if (tip==='heli') { rt=.07+.08*k; rtf=17+3.5*k; rtd=.11; vz=.012+.022*k; vzf=96+12*k; vzc=520; isl=.005+.008*k; islf=5200+400*k; ug=.02+.05*k; ugf=240+420*k; }
  else { isl=k>.04?.004+.02*k:0; islf=600+1900*k; fan=.004+.018*k; fanf=1800; }
  if (kab) { const a=tip==='jet'||tip==='savas'?.32:tip==='heli'?.7:.62; ug*=a; fan*=a*.7; isl*=a*.8; vz*=a*1.2; rt*=a; ic=tip==='jet'?1300:tip==='savas'?1500:2000; if (m===2) ic*=1.25; }
  else if (alt) { ic=7000; } if (F.ok) { const r=smooth(120,420,F.ok.rpm); ug*=r; fan*=r; vz*=r; } ug*=uz; fan*=uz; isl*=uz; vz*=uz; rt*=uz;
  T(n.ic.frequency,ic,.2); T(n.ug.g.gain,ug); T(n.ug.f.frequency,ugf); T(n.fan.g.gain,fan); T(n.fan.f.frequency,fanf); T(n.isl.g.gain,isl); T(n.isl.o1.frequency,islf,.3); T(n.isl.o2.frequency,islf*1.47,.3);
  T(n.vz.g.gain,vz); T(n.vz.o.frequency,vzf,.15); T(n.vz.f.frequency,vzc); T(n.rt.g.gain,rt); T(n.rt.lfo.frequency,rtf,.1); T(n.rt.d.gain,rt*rtd/3,.1);
  const hava=!F.ground; T(n.rz.g.gain,(kab?.016+.1*w2:.02+.17*w2)*(alt?1.25:1)*(m===3?.4:1)*(hava||F.v>2?1:0)); T(n.rz.f.frequency,kab?700+1700*w:330+1500*w,.3);
  const yer=F.ground&&!F.belly&&F.v>.6&&!P.heli?clamp(F.v/55,0,1):0; T(n.yr.g.gain,yer*(kab?.16:.22)*(alt?1.4:1)*(.75+.5*Math.random()),.05); T(n.yr.f.frequency,80+180*clamp(F.v/80,0,1));
  T(n.sr.g.gain,F.belly&&F.ground&&F.v>.4?1.1*clamp(F.v/45,.2,1):0,.08);
  const hid=F.tk&&F.gp!==F.gc&&!F.paused; T(n.hd.g.gain,hid?(kab?.05:alt?.06:.025):0,.08); if (hid) T(n.hd.o.frequency,118+14*Math.sin(t*2.1),.1);
  { const h=HV.d, yag=h&&HV.st&&HV.st.enabled&&m!==3?h.y*HV.al:0; T(n.yg.g.gain,yag*(kab?.05+.05*w:.035+.04*w),.5); T(n.yg.f.frequency,kab?900:1500,.4); }
  /* uyarılar */
  if (!ac0||F.over||(F.warp||1)>3) return; const agl=F.alt-F.gs-F.b.ground;
  if (t>S.bip) {
    if (!F.auto&&!F.ground&&F.tk&&F.gp<1&&!F.gc&&agl<300&&F.vs<-.8) { sesTek(430,.22,.13,'square'); sesTek(560,.22,.08,'square'); S.bip=t+.55; }
    else if (!F.ok&&!F.ground&&!P.heli&&agl<330&&F.vs<-Math.max(6,P.climb*.75)*.68) { sesTek(320,.38,.16,'sawtooth',880); S.bip=t+1.5; }
  }
  if (tip==='jet'||tip==='turbo') { const ft=agl*3.281, o=S.sonFt; S.sonFt=ft;   // telsiz altimetresi anonsları
    if (!F.ground&&F.vs<-.3&&o!==undefined) for (const [h,s] of CAGRI) if (o>=h&&ft<h) { sesKonus(s); break; }
  }
}
