# Canlı havaalanı: park eden uçaklar, araçlar, kalkan ve inen uçaklar (sahte haritayla, çizim beklemeden hızlı ileri sarar).
# t119.py kalkis|inis|akis → Beklenen: kalkis sorunsuz 12, inis sorunsuz 12, akis sorunsuz 14
from harness import *
MOCK=open('mock.js').read(); mod=sys.argv[1] if len(sys.argv)>1 else 'akis'; hata=[]; iyi=0
SIM="""window.OLC=()=>({pist:0,carp:0,yakin:1e9,bek:0,inen:0,kalkan:0,park:0,pas:0,park2:0});
window.ADIM=(o,h=.1)=>{ step(h); F.gNow=groundAt(F); F.eff=1; MD.t-=h; mdTick(h); if (!MD.I) return; const me=toM(MD.I.a,F), w=MD.pist[0]; if (F.phase==='taksi'&&F.v<.2) o.bek+=h;
  if (w&&F.ground&&!F.landed&&F.phase==='roll'&&F.v>5&&MD.uc.some(q=>mdPistte(w,q))) o.pist++; if (w&&F.landed&&rwAt(F,0)&&rwAt(F,0).r===w.r&&MD.uc.some(q=>q.w===w&&['kos','hiza','rule'].includes(q.d))) o.pist++;
  for (const q of MD.uc) { if (q.h<15&&F.alt-F.gs<15) { const d=V2.dist(q.p,me), e=(UCAK[q.tip].len+F.P.len)/2; if (d<o.yakin) o.yakin=d; if (d<e*.75) { o.carp++; o.son=[q.d,F.phase,q.oncul,Math.round(d)]; } } if (!q._s) q._s={}; if (!q._s[q.d]) { q._s[q.d]=1; if (q.d==='rule') o.inen++; if (q.d==='tir') { q._s.yak?o.pas++:o.kalkan++; } if (q.d==='park') o.park++; }
    for (const p of MD.uc) if (p!==q&&p.h<10&&q.h<10&&V2.dist(p.p,q.p)<(UCAK[q.tip].len+UCAK[p.tip].len)*.33) { o.park2++; o.ikili=[p.d,q.d]; } for (const y of MD.yer) if (q.h<10&&V2.dist(y.c,q.p)<(UCAK[q.tip].len+y.L)*.3) { o.park2++; o.ikili=[q.d,'duran']; } } };"""
with sync_playwright() as p:
    b,g=open_page(p,w=600,h=400,init="localStorage.setItem('ufuk.opt',JSON.stringify({q:'2',v2:1,v3:1,snd:'0',hava:'0',trf:'0',tel:'tr'}))"); g.set_default_timeout(50000); g.on('pageerror',lambda e:hata.append(str(e)[:300])); g.on('console',lambda m:'meydan' in m.text and hata.append(m.text[:300])); g.evaluate('()=>{'+MOCK+SIM+'}'); g.evaluate("kaliteTick=()=>{};W.resolutionScale=.3")
    def de(ad,ok,ek=''):
        global iyi; iyi+=bool(ok); print(ad,'tamam' if ok else 'SORUN',ek,flush=True)
    def uc(a,c,i='dargovde',m='park'): g.evaluate(f"(async()=>{{sel.plane=PLANES.find(p=>p.id==='{i}');await startFlight(byCode.get('{a}'),byCode.get('{c}'),sel.plane,'{m}');F.paused=true}})()"); g.wait_for_function("F&&F.model&&shown.length")
    if mod=='kalkis':
        for a,c,i in [('IST','ADB','dargovde'),('ESB','IST','genisgovde'),('FRA','AMS','dev'),('AYT','IST','turboprop')]:
            uc(a,c,i); g.wait_for_function("(MD.t=0,mdTick(.1),MD.I&&MD.yer)"); r=g.evaluate("()=>{F.paused=false;F.hold=0;const o=OLC();let k=0;for(;k<9000&&!(F.phase==='nav'||F.alt-F.gs>500);k++)ADIM(o);F.paused=true;return {...o,sn:Math.round(k*.1),evre:F.phase,agl:Math.round(F.alt-F.gs),yer:MD.yer.length,ar:MD.ar.length}}")
            de(a+' '+i+' kalkti',r['agl']>=250 and r['sn']<620 and r['bek']<60,r); de('  pist tek ucakta, carpisma yok',r['pist']==0 and r['carp']==0 and r['park2']==0,r.get('son') or r.get('ikili') or ''); de('  onunde ucak kalkti',r['kalkan']>=1 and r['yer']>=4)
    elif mod=='inis':
        for a,c,i in [('ESB','IST','dargovde'),('AMS','FRA','genisgovde'),('IST','AYT','isjeti'),('IST','ADB','turboprop')]:
            uc(a,c,i,'hava'); g.evaluate("(async()=>{await apInfo(F.to);setPlan();})()"); g.wait_for_function("shown.some(I=>I.a===F.to)&&F.plan&&F.plan.r")
            r=g.evaluate("""()=>{F.paused=false;const pl=F.plan,q=dest(pl.iaf,course(F.to,F.from),9000);F.lat=q.lat;F.lon=q.lon;F.hdg=course(F,pl.iaf);F.alt=pl.el+1600;F.gs=pl.el;F.v=F.P.vr*1.6;F.phase='nav';const o=OLC();let k=0,L=0;for(;k<14000&&!F.over;k++){ADIM(o);if(F.landed&&!L)L=k;}const k2=k;const U=MD.uc.length;F.paused=true;$('card').hidden=true;return {...o,sn:Math.round(k*.1),indi:!!F.landed,bitti:!!F.over,U,pas2:F.pas||0}}""")
            de(c+' '+i+' indi ve park etti',r['indi'] and r['bitti'],r); de('  pist tek ucakta, carpisma yok',r['pist']==0 and r['carp']==0 and r['park2']==0,r.get('son') or r.get('ikili') or ''); de('  baska ucaklar da var',r['kalkan']+r['inen']+r['U']>=1)
    else:
        uc('IST','ADB'); g.evaluate("F.paused=false"); g.wait_for_function("MD.I&&MD.kum.length&&MD.kum.every(q=>q.m||V2.dist(q.c,toM(MD.I.a,F))>4200)&&MD.uc.every(q=>q.m)"); r=g.evaluate("[MD.yer.length,MD.kum.length,MD.uc.length,MD.ar.length,MD.kum.every(q=>q.m.m.show)]"); de('ucaklar kuruldu',r[0]>=4 and r[1]<=8 and 1<=r[2]<=6 and r[4],r)
        r=g.evaluate("MD.yer.every(y=>!F.path.p.some(p=>V2.dist(p,y.c)<y.S/2+F.P.span/2))"); de('oyuncunun yolu bos',r); r=g.evaluate("MD.yer.filter(y=>y.kapi===undefined||y.kapi).length"); de('kapilarda',r>=3,r)
        a=g.evaluate("(F.paused=true,MD.uc.map(q=>q.p.join()).join())"); g.wait_for_timeout(800); de('molada durur',a==g.evaluate("MD.uc.map(q=>q.p.join()).join()"))
        r=g.evaluate("(()=>{const o=OLC();F.paused=false;const w=MD.pist[0];MD.uc.slice().forEach(q=>q.oncul||mdCikar(q));mdYeni(w,'yak','dargovde',{al:-3000,v:73});for(let k=0;k<1400;k++)ADIM(o);return [o.inen,MD.uc.map(q=>q.d).join(),MD.I.stands.filter(s=>s.dolu).length]})()"); de('ucak iner ve pistten cikar',r[0]>=1 and ('cik' in r[1] or 'park' in r[1]),r)
        r=g.evaluate("(()=>{const I=MD.I,q=MD.kum.reduce((a,b)=>b.L.length>a.L.length?b:a),y=q.L[0],n=MD.yer.length,k=q.L.length;window.__q=k>1?q:null;mdBosalt([-60,-20,20].map(d=>frM(I.a,V2.add(y.c,[d,0]))));return [n,MD.yer.length,k,q.L.length,MD.yer.includes(y),!!q.m]})()"); g.wait_for_function("!window.__q||!__q.L.length||!!__q.m",timeout=45000); de('canli takside yoldaki duran ucak kalkar',r[1]<r[0] and r[3]<r[2] and not r[4] and not r[5],r)
        g.evaluate("skip()"); r=g.evaluate("[MD.uc.some(q=>q.w===MD.pist[0]&&(mdPistte(q.w,q)||q.oncul)),F.path.len-F.ps<40]"); de('taksiyi atla pisti bosaltir',not r[0] and r[1],r)
        r=g.evaluate("(()=>{const o=OLC();for(let k=0;k<300&&F.phase==='taksi';k++)ADIM(o);F.auto=false;F.v=0;F.thr=0;const w=MD.pist[0];MD.uc.slice().forEach(mdCikar);mdYeni(w,'yak','dargovde',{al:-2500,v:73});for(let k=0;k<700;k++){F.hold=9;ADIM(o);}return [o.pas,o.inen,F.phase]})()"); de('oyuncu pistteyken pas gecer',r[0]==1 and r[1]==0,r)
        r=g.evaluate("(()=>{const o=[],L=mdYollar({...MD.I,G:null},MD.yer,6);MD.ar=L.map(y=>({y,k:0,s:0,v:0,dur:0,ad:'bagaj',yuk:0}));for(const q of MD.ar)for(let k=0;k<600;k++){mdAracYurut(q,.2);if(MD.yer.some(y=>mdKutuda(q.p,y,-1)))o.push(1);}return [MD.ar.length,o.length]})()"); de('araclar ucaklara girmez',r[0]>0 and r[1]==0,r)
        g.evaluate("(MD.ar=[],F.paused=true,opt.yer='0')"); g.wait_for_function("!MD.I"); de('ayardan kapanir',g.evaluate("[MD.kum.length,MD.uc.length,MD.ar.length,shown.every(I=>I.stands.every(s=>!s.dolu))]")==[0,0,0,True]); n=g.evaluate("scene.primitives.length"); g.evaluate("opt.yer='1'"); g.wait_for_function("MD.I&&MD.kum[0]&&MD.kum[0].m"); de('yeniden acilir',True)
        g.evaluate("goHome()"); g.wait_for_timeout(1500); r=g.evaluate("[!!MD.I,MD.kum.length,scene.primitives.length]"); de('ana ekranda silinir',r[:2]==[False,0] and r[2]<=n,[r,n])
        uc('IST','ADB','helikopter'); g.evaluate("F.paused=false"); g.wait_for_timeout(2500); de('helikopterle de calisir',g.evaluate("!!F&&!DURDU&&!!MD.I"))
        g.evaluate("goHome()"); g.evaluate("window.NO_TAXI='TZX';0"); uc('TZX','ADB'); g.evaluate("F.paused=false"); g.wait_for_timeout(2500); de('taksi yolu olmayan havaalani',g.evaluate("!DURDU&&MD.pist.length===0"))
    print('hata',hata); print('sorunsuz',iyi-(1 if hata else 0)); b.close()
