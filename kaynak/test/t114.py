# Uçak ekranlarında gerçek radar ve öne bakan teker kamerası (sahte radar ve trafik kaynağıyla).
# t114.py akis        → radar ve trafik geliyor, istek sınırı, kaynak gelmezse uçuş sürüyor, teker kamerası 13 uçakta öne bakıyor. Beklenen: sorunsuz 23
# t114.py bak id,id   → rd_<uçak>.png: kokpit ve kabin ekranları
from harness import *
OPT="localStorage.setItem('ufuk.opt',JSON.stringify({q:'2',v2:1,v3:1,snd:'0',tod:'%s',canli:'0'}));"%os.environ.get('TOD','gun')
UC=lambda g,i,m='hava':(g.evaluate(f"sel.plane=PLANES.find(p=>p.id==='{i}');startFlight(byCode.get('IST'),byCode.get('ADB'),sel.plane,'{m}')"),g.wait_for_function('F&&F.model&&F.model._gercek',timeout=60000))
mod=sys.argv[1] if len(sys.argv)>1 else 'akis'; hata=[]; iyi=0
with sync_playwright() as p:
    b,g=open_page(p,w=844,h=390,touch=True,dpr=2 if mod=='bak' else 1,init=OPT); g.set_default_timeout(60000); g.on('pageerror',lambda e:hata.append(str(e)[:300])); g.evaluate("kaliteTick=()=>{};W.resolutionScale=.5")
    if mod=='bak':
        if os.environ.get('GERCEK'):   # önceden indirilmiş gerçek veri: <klasör>/t.png ve <klasör>/a.json
            G=os.environ['GERCEK']; g.route('**/tilecache.rainviewer.com/**',lambda r:r.fulfill(path=G+'/t.png',headers={'Access-Control-Allow-Origin':'*'})); g.route('**/avioadsb.org/**',lambda r:r.fulfill(path=G+'/a.json',headers={'Access-Control-Allow-Origin':'*'}))
        g.add_style_tag(content='#hud > :not(#kok){display:none!important}')
        for i in sys.argv[2].split(','):
            UC(g,i); g.evaluate("F.paused=true;F.alt=9000"); im=[]
            for v in (1,2):
                g.evaluate(f"setView({v});view.idle=-1e9;view.pitch={os.environ.get('PT','-.12') if v==1 else os.environ.get('KP','-.3')}")
                if v==2: g.wait_for_function('KB.hazir'); g.evaluate("view.yaw=%s"%os.environ.get('YW','1.0'))
                else: g.wait_for_function('KOK.mhazir')
                g.wait_for_timeout(6500); g.screenshot(path=f'rd_k{i}.png'); im.append(Image.open(f'rd_k{i}.png').convert('RGB').resize((1266,585)))
            o=Image.new('RGB',(1266,1170)); [o.paste(q,(0,585*n)) for n,q in enumerate(im)]; o.save(f'rd_{i}.png')
    else:
        def de(ad,ok,ek=''):
            global iyi; iyi+=bool(ok); print(ad,'tamam' if ok else 'SORUN',ek,flush=True)
        g.evaluate("(()=>{const f=window.fetch; window.IS=[]; window.fetch=(u,...a)=>{ if(/rainviewer|avioadsb/.test(u)) { IS.push(String(u)); if (window.KES) return Promise.reject(new Error('kesik')); } return f(u,...a); }})()")
        UC(g,'dargovde'); g.wait_for_timeout(1500); de('dis gorunumde yagis istegi yok',g.evaluate("IS.every(u=>/avio/.test(u))"),g.evaluate("IS.length"))
        g.evaluate("setView(1)"); g.wait_for_function('RDR.g&&RDR.trf&&KOK.mhazir'); g.wait_for_timeout(1500); r=g.evaluate("[RDR.g.n,RDR.trf.length,rdrYas(),IS.length,Math.round(dist(F,RDR.g)),rdrTrfVar()]"); de('yagis ve trafik',r[0]>5000 and r[1]==9 and r[2] in(7,8) and r[4]<3000 and r[5],r)
        # yağış ekranda doğru yönde mi: uçak kuzeye bakarken bulut sağ üstte
        q=g.evaluate("""()=>{const h=F.hdg,s=[]; F.paused=true; for (const y of [0,Math.PI/2]) { F.hdg=y; const c=document.createElement('canvas'); c.width=c.height=400; gND(c.getContext('2d'),400,400,kVeri()); const d=c.getContext('2d').getImageData(0,40,400,320).data; let X=0,Y=0,n=0; for (let i=0;i<d.length;i+=4) if (d[i]>200&&d[i+1]<90&&d[i+2]<70) { X+=i/4%400; Y+=i/4/400|0; n++; } s.push([n,Math.round(X/n),Math.round(Y/n)+40]); } F.hdg=h; return s; }"""); de('yon',q[0][0]>30 and q[0][1]>205 and q[0][2]<320 and q[1][0]>30 and q[1][1]<195,q)
        g.evaluate("F.paused=false"); g.wait_for_timeout(8000); r=g.evaluate("[IS.filter(u=>/avio/.test(u)).length,IS.length]"); de('istek siniri',r[0]==1 and r[1]<=5,r)
        g.evaluate("setView(2)"); g.wait_for_function('KB.hazir&&KBE.m===KB.m'); r=g.evaluate("(()=>{const d=KBE.x.getImageData(0,40,512,220).data,s=new Set();for(let i=0;i<d.length;i+=16)s.add(d[i]<<16|d[i+1]<<8|d[i+2]);return [KB.ekr,s.size]})()"); de('kabin ekrani',r[0]>=10 and r[1]>40,r)
        g.wait_for_function("!RDR.yuk&&!RDR.tyuk"); g.evaluate("(KES=1,RDR.g=RDR.trf=RDR.tl=null,RDR.mt=RDR.tt=RDR.son=-1e9,setView(1))"); g.wait_for_function('KOK.mhazir'); g.wait_for_timeout(4000); r=g.evaluate("[rdrYas(),rdrTrfVar(),!!F,DURDU,IS.length]"); de('kaynak gelmezse',r[:4]==[None,False,True,False],r); g.evaluate("KES=0")
        g.evaluate("(RDR.son=RDR.mt=-1e9,RDR.hata=0)")
        for i in ('supersonik','egitim','deniz','planor'):
            UC(g,i); g.evaluate("setView(1)"); g.wait_for_function('KOK.mhazir'); g.wait_for_timeout(600); de(i+' radar ekrani',g.evaluate("KOK.ins.filter(q=>q.ciz===gRadar).length===1"))
        for i in g.evaluate("PLANES.map(p=>p.id)"):
            UC(g,i,'pist'); g.evaluate("setView(4)"); g.wait_for_timeout(900); r=g.evaluate("(()=>{const d=scene.camera.directionWC,p=scene.camera.positionWC,f=F.ax.f,u=F.ax.u,y=(p.x-F.pos.x)*u[0]+(p.y-F.pos.y)*u[1]+(p.z-F.pos.z)*u[2]; return [+(d.x*f[0]+d.y*f[1]+d.z*f[2]).toFixed(2),+(y+F.b.ground).toFixed(2)]})()"); de(i+' teker kamerasi',r[0]>.95 and r[1]>.1,r)
        print('hata',hata); print('sorunsuz',iyi-(1 if hata else 0))
    b.close()
