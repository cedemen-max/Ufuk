# Hava trafiği: radardaki gerçek uçaklar gökyüzünde (sahte trafik kaynağıyla).
# t115.py akis  → uçaklar doğru yerde, akar, çakışmaz, kapanır, kaynak gelmezse uçuş sürer, model sayısı sınırlı. Beklenen: sorunsuz 19
# t115.py bak   → tr_bak.png: yakın uçak tipleri, uzaktan, kokpitten ve gece (GERCEK=<a.json> gerçek veri)
from harness import *
OPT="localStorage.setItem('ufuk.opt',JSON.stringify({q:'%s',v2:1,v3:1,snd:'0',tod:'%s',canli:'0'}));"%(os.environ.get('Q','2'),os.environ.get('TOD','gun'))
UC=lambda g,i,a='IST',b='ADB',m='hava':(g.evaluate(f"sel.plane=PLANES.find(p=>p.id==='{i}');startFlight(byCode.get('{a}'),byCode.get('{b}'),sel.plane,'{m}')"),g.wait_for_function('F&&F.model&&F.model._gercek',timeout=60000))
# konumu elle verilen uçaklar: [id, tip, ileri m, sağ m, yukarı m, yön farkı, hız]
KOY="""L=>{ const t=performance.now(), a=axes(F.lat,F.lon,F.hdg,0,0); RDR.tt=t; RDR.tl=t; RDR.f=F; RDR.trf=L.map(([id,tip,i,s,h,y,v])=>{ const p=dest(dest(F,F.hdg,i),F.hdg+Math.PI/2,s); return {id,tip,ad:id,lat:p.lat,lon:p.lon,h:F.alt+h,v,y:F.hdg+y,vs:0,t}; }); }"""
SEC="(async()=>{document.querySelector('#planes [data-id=iss]').click();await uzVeri();$('fly').click();})()"
mod=sys.argv[1] if len(sys.argv)>1 else 'akis'; hata=[]; iyi=0
with sync_playwright() as p:
    b,g=open_page(p,w=844,h=390,touch=True,dpr=2 if mod=='bak' else 1,init=OPT); g.set_default_timeout(60000); g.on('pageerror',lambda e:hata.append(str(e)[:300])); g.on('console',lambda m:'trafik' in m.text and hata.append(m.text[:300])); g.evaluate("kaliteTick=()=>{};W.resolutionScale=%s"%('1' if mod=='bak' else '.5'))
    if mod=='bak':
        im=[]; cek=lambda:(g.screenshot(path='tr_k.png'),im.append(Image.open('tr_k.png').convert('RGB').resize((1055,488))))
        if os.environ.get('GERCEK'): g.route('**/avioadsb.org/**',lambda r:r.fulfill(path=os.environ['GERCEK'],headers={'Access-Control-Allow-Origin':'*'})); UC(g,'dargovde','FRA','AMS')
        else: UC(g,'dargovde')
        g.add_style_tag(content='#hud > :not(#kok){display:none!important}'); g.evaluate("F.alt=9000;F.auto=true")
        if os.environ.get('GERCEK'):
            g.wait_for_function('TRF.n>0&&!TRF.yuk')
            for v,y in ((0,0),(0,1.6),(0,3.1),(1,0)): g.evaluate(f"setView({v});view.yaw={y};view.idle=-1e9;view.pitch=0"); g.wait_for_timeout(5000); cek()
        else:
            g.evaluate(KOY,[['UZN1','A21N',900,-260,40,.5,225],['UZN2','B77W',1500,380,90,-.6,225],['UZN3','A388',1900,-60,190,2.4,225],['UZN4','C56X',650,190,10,.4,225],['UZN5','AT76',760,40,-60,-2,225],['UZN6','EC35',420,-90,70,.9,225],['UZN7','C172',450,120,95,-.8,225],['UZN8','B738',9000,2500,600,1.4,225]]); g.evaluate("F.paused=false")
            g.wait_for_function('TRF.hav.filter(q=>q.a).length>=8'); g.evaluate("F.paused=true;view.idle=-1e9;view.pitch=-.12"); g.wait_for_timeout(1500); print(g.evaluate("TRF.hav.map(q=>[q.id,q.a&&Math.round(q.a.d),q.a&&+q.a.s.toFixed(1)])")); cek()
            g.evaluate("CK=camera;camera=dt=>{CK(dt);const e=[...TRF.hav].filter(q=>q.id===CID&&q.a).sort((a,b)=>a.a.d-b.a.d)[0].a,o=v3(e,visAlt(e.h+e.ya)),x=axes(e.lat,e.lon,e.y,0,0),P=UCAK[CID],r=Math.max(P.len,P.span)*1.1*e.s,p=x.mix(x.mix([o.x,o.y,o.z],1,x.f,r*.75),1,x.r,r*.75,x.u,r*.3),d=norm3(sub3([o.x,o.y,o.z],p)),rt=norm3(cross3(d,x.U)),up=cross3(rt,d);scene.camera.setView({destination:c3(p),orientation:{direction:c3(d),up:c3(up)}})}; CID='dargovde'; TRF.lab.show=TRF.iz.show=false")
            for i in ('dargovde','genisgovde','dev','isjeti','turboprop','helikopter','egitim'): g.evaluate(f"CID='{i}'"); g.wait_for_timeout(1200); cek()
        n=len(im); o=Image.new('RGB',(2110,488*((n+1)//2))); [o.paste(q,(k%2*1055,k//2*488)) for k,q in enumerate(im)]; o.save('tr_bak.png'); print('hata',hata)
    else:
        def de(ad,ok,ek=''):
            global iyi; iyi+=bool(ok); print(ad,'tamam' if ok else 'SORUN',ek,flush=True)
        g.evaluate("(()=>{const f=window.fetch; window.IS=[]; window.fetch=(u,...a)=>{ if(/avioadsb/.test(u)) { IS.push(String(u)); if (window.KES) return Promise.reject(new Error('kesik')); } return f(u,...a); }})()")
        UC(g,'dargovde'); g.wait_for_function('TRF.n>0&&TRF.hav.some(q=>q.a)'); g.wait_for_timeout(4000); r=g.evaluate("[TRF.n,TRF.hav.filter(q=>q.a&&q.m.show).length,TRF.hav.length,IS.length]"); de('dis gorunumde trafik',r[0]>=5 and r[1]>=3 and r[2]<=9 and r[3]==1,r)
        r=g.evaluate("[...TRF.u.values()].map(e=>{const a=RDR.trf.find(q=>q.id===e.a.id),dt=(performance.now()-a.t)/1e3,u=a.v*dt/RE;return dist(e,{lat:a.lat+Math.cos(a.y)*u,lon:a.lon+Math.sin(a.y)*u/Math.cos(a.lat)})})"); de('gercek varken oyun ucagi yok',g.evaluate('RDR.oyun.length')==0); de('yerleri radarla ayni',max(r)<260,round(max(r)))
        q="(()=>{const q=TRF.hav.find(q=>q.a);return [q.a.a.id,q.a.lat,q.a.lon,performance.now(),q.a.a.v]})()"; a=g.evaluate(q); g.wait_for_timeout(2000); r=g.evaluate("a=>{const e=TRF.u.get(a[0]);return dist(e,{lat:a[1],lon:a[2]})/((performance.now()-a[3])/1e3)/a[4]}",a); de('gercek hizla akar',.9<r<1.1,round(r,2))
        r=g.evaluate("(()=>{const q=TRF.hav.find(q=>q.a&&q.m.show),M=q.m.modelMatrix,e=q.a,x=axes(e.lat,e.lon,e.y,0,0);return (M[0]*x.f[0]+M[1]*x.f[1]+M[2]*x.f[2])/e.s})()"); de('burnu gittigi yonde',r>.95,round(r,3))
        g.evaluate(KOY,[['YAKIN','B738',0,30,0,0,g.evaluate('F.v')],['UZAK','A388',20000,0,500,1,220],['YERDE','B738',3000,0,-8000,1,3]]); g.wait_for_timeout(9000); r=g.evaluate("(()=>{const e=TRF.u.get('YAKIN');return [Math.round(e.h+e.ya-F.alt),Math.round(dist(F,e))]})()"); de('icimizden gecmez',abs(r[0])>150 or r[1]>800,r)
        r=g.evaluate("TRF.hav.filter(q=>q.a).map(q=>[q.a.a.id,q.id,+q.a.s.toFixed(1)])"); de('tip ve uzakta buyutme',any(q[:2]==['UZAK','dev'] and 1.5<q[2]<=12 for q in r) and any(q[:2]==['YAKIN','dargovde'] and q[2]<1.6 for q in r),r); de('yerdeki gorunmez',not any(q[0]=='YERDE' for q in r))
        a=g.evaluate("(()=>{const e=TRF.u.get('UZAK');return [e.lat,e.lon]})()"); g.evaluate("(()=>{const e=RDR.trf.find(a=>a.id==='UZAK');RDR.trf=RDR.trf.map(a=>({...a,lat:a.lat+(a.id==='UZAK'?1500/RE:0)}))})()"); g.wait_for_timeout(120); r=g.evaluate("a=>dist(TRF.u.get('UZAK'),{lat:a[0],lon:a[1]})",a); de('yeni veride sicramaz',r<900,round(r))
        g.evaluate("F.paused=true"); g.wait_for_timeout(200); a=g.evaluate("TRF.hav.filter(q=>q.a).map(q=>q.m.modelMatrix[12])"); g.wait_for_timeout(1000); de('molada durur',a==g.evaluate("TRF.hav.filter(q=>q.a).map(q=>q.m.modelMatrix[12])")); g.evaluate("F.paused=false")
        g.evaluate("(store.set('opt',opt),opt.trf='1')"); g.wait_for_timeout(400); de('adsiz',g.evaluate("TRF.n>0&&!TRF.lab.get(0).show")); g.evaluate("opt.trf='0'"); g.wait_for_timeout(400); de('kapali',g.evaluate("[TRF.n,TRF.hav.length,TRF.lab.get(0).show,TRF.nok.get(0).show,TRF.iz.get(0).show]")==[0,0,False,False,False]); g.evaluate("opt.trf='2'")
        g.evaluate("(KES=1,RDR.trf=RDR.tl=null,RDR.tt=-1e9)"); g.wait_for_timeout(1500); de('kaynak gelmezse ucus surer',g.evaluate("[!!F,DURDU,RDR.trf,[...TRF.u.values()].every(e=>e.a.oyun)]")==[True,False,None,True]); g.wait_for_function('RDR.oyun.length===6'); r=g.evaluate("[RDR.oyun.length,TRF.n,RDR.oyun.every(a=>/^CNR/.test(a.ad))]"); de('bos bolgeye oyun ucaklari',r[0]==6 and r[1]>=4 and r[2],r)
        a=g.evaluate("(F.paused=true,RDR.oyun.map(a=>[a.id,a.lat+Math.cos(a.y)*a.v*(performance.now()-a.t)/1e3/RE]))"); g.wait_for_timeout(1500); r=g.evaluate("a=>Math.max(...a.map(([i,l])=>{const q=RDR.oyun.find(q=>q.id===i);return Math.abs(q.lat+Math.cos(q.y)*q.v*(performance.now()-q.t)/1e3/RE-l)*RE}))",a); de('oyun ucagi molada durur',r<160,round(r)); g.evaluate('F.paused=false')
        r=g.evaluate("(()=>{const c=document.createElement('canvas'); c.width=c.height=400; gND(c.getContext('2d'),400,400,kVeri()); return [RDR.no,rdrTrfVar()]})()"); de('radarda oyun diye sayilir',r[0]>=1 and not r[1],r); g.evaluate("KES=0;RDR.tt=-1e9"); g.wait_for_function('rdrTrfVar()'); a=g.evaluate('RDR.oyun.length'); g.wait_for_timeout(2500); r=g.evaluate('[TRF.ger,RDR.oyun.length]'); de('gercek gelince yenisi eklenmez',r[0]>=4 and r[1]<=a,[a,r])
        g.evaluate("goHome()"); g.wait_for_timeout(500); n=g.evaluate("IS.length"); de('ana ekranda yok',g.evaluate("[TRF.n,TRF.hav.length]")==[0,0]); g.wait_for_timeout(500)
        g.evaluate(SEC); g.wait_for_function('F&&F.uzay'); g.wait_for_timeout(3000); de('uzayda yok',g.evaluate("TRF.n")==0 and g.evaluate("IS.length")==n,g.evaluate("F&&!!F.uzay"))
        print('hata',hata); print('sorunsuz',iyi-(1 if hata else 0))
    b.close()
