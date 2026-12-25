# Yolcu kabini. Kullanım: t109.py akis | bolum | bak [uçak] [eko|biz]   (bolum için uçak dargovde, genisgovde ya da dev; bak → i_<uçak>.png kolajı)
from harness import *
import sys
MOCK=open('mock.js').read(); IS=sys.argv[1] if len(sys.argv)>1 else 'akis'; ID=sys.argv[2] if len(sys.argv)>2 else 'dargovde'
OPT="localStorage.setItem('ufuk.opt',JSON.stringify({q:'2',v2:1,v3:1,snd:'0',tod:'gun'}))"; hata=[]; YOK='egitim' if ID=='savas' else 'savas'   # bütün uçakların kabini var; kabinsiz uçak taklidi için birinin kaydı silinir
with sync_playwright() as p:
    b,g=open_page(p,w=844,h=390,touch=True,init=OPT); g.on('console',lambda m:hata.append(m.text[:300]) if m.type in('error','warning') and ('kabin' in m.text or 'WebGL] Fragment' in m.text or 'WebGL] Vertex' in m.text) else None); g.on('pageerror',lambda e:hata.append(str(e)))
    g.evaluate("W.resolutionScale=1;scene.msaaSamples=1;kaliteTick=()=>{}"); g.evaluate('()=>{'+MOCK+'}')
    def ucus(id,ara=''): g.evaluate(f"opt.tod='gun';NIGHT.t=0;sel.from=byCode.get('IST');sel.to=byCode.get('ADB');sel.plane=PLANES.find(p=>p.id==='{id}');startFlight(sel.from,sel.to,sel.plane,'hava')"); g.wait_for_function('F&&F.model&&F.model._gercek',timeout=60000)
    D=lambda:g.evaluate("[!!KB.m,KB.hazir,$('cabin').hidden,scene.camera.frustum.near]")
    ucus(ID); g.evaluate("F.paused=true"); print('disarida',D()); g.evaluate("setView(2)"); g.wait_for_function('KB.hazir',timeout=60000); g.wait_for_timeout(600); print('koltuk',D()); EKO=sys.argv[3] if len(sys.argv)>3 else ''; dn0=ID=='genisgovde' and not EKO
    def bas(): g.locator('#bBolum').tap(); g.wait_for_timeout(700); g.wait_for_function("KB.hazir&&!$('perde').classList.contains('on')",timeout=60000); g.wait_for_timeout(600)
    while EKO and not g.evaluate("KB.id").endswith('_'+EKO): bas()
    if IS=='bolum':   # Bölüm tuşu: business → ekonomi → business, yeni uçuşta başa döner, dosya gelmezse business kalır
        B=lambda ad:print(ad,g.evaluate("[KB.id,KB.hazir,!!F.bolum,$('bBolum').hidden,$('bBolum').innerText.replace('\\n',' '),$('perde').classList.contains('on'),gorAd(view.mode)]"))
        n=g.evaluate('kbBol().length'); B('ilk'); bas(); B('koltukta'); g.evaluate("setView(8)"); g.wait_for_timeout(500); B('koridor'); g.evaluate("setView(0)"); g.wait_for_timeout(500); B('takip'); g.evaluate("setView(8)"); g.wait_for_function('KB.hazir',timeout=60000); B('geri')
        for i in range(n-1): bas(); B('sonraki %d'%(i+1))   # sonuncusu ilk bölüm olmalı
        if ID=='dev':   # alt kattaki merdivenden yürüyerek üst kata çıkılır
            bas(); bas(); B('alt kat'); g.evaluate("view.zoom=.13"); g.wait_for_timeout(500); print('merdiven',g.evaluate('kbGoz(0).g.map(q=>+q.toFixed(1))')); g.evaluate("view.zoom=.1"); g.wait_for_function("KB.hazir&&!F.bolum&&!$('perde').classList.contains('on')",timeout=60000); g.wait_for_timeout(600); B('merdivenden cikinca')
        print('ayni anda tek model',g.evaluate("(()=>{let n=0;for(let i=0;i<scene.primitives.length;i++){const m=scene.primitives.get(i);if(m instanceof C.Model&&m._sh)n++}return n})()")); bas(); g.evaluate("goHome()"); ucus(ID); g.evaluate("setView(2)"); g.wait_for_function('KB.hazir',timeout=60000); B('yeni ucus')
        g.evaluate("window.fetch=(f=>(u,...a)=>/_(eko|biz)\\.glb/.test(String(u))?Promise.resolve(new Response('',{status:404})):f(u,...a))(window.fetch)"); bas(); B('dosya gelmezse'); ucus('turboprop'); g.evaluate("setView(2)"); g.wait_for_function('KB.hazir',timeout=60000); B('tek bolumlu ucak')
    elif IS=='akis':
        g.evaluate("setView(8)"); g.wait_for_timeout(600); print('koridor',D(),g.evaluate("gorAd(view.mode)"));
        if ID=='kargo': print('yuruyus',g.evaluate("(()=>{const L=[];for(let i=0;i<9;i++){const g=kbGoz(0).g;L.push([+g[2].toFixed(1),+g[0].toFixed(2)]);zoom(.7)}return L})()")); g.evaluate('view.zoom=1')
        g.evaluate("opt.tod='gece';NIGHT.t=0"); g.wait_for_timeout(2500); print('govde lambasi iceride',g.evaluate("[2,3,6,7].some(i=>nav.get(i).show)"),'kanat ucu',g.evaluate('nav.get(0).show')); g.evaluate("opt.tod='gun';NIGHT.t=0"); g.evaluate("setView(0)"); g.wait_for_timeout(600); print('takip',D())
        g.evaluate("setView(2)"); g.wait_for_function('KB.hazir',timeout=60000); g.evaluate("goHome()"); g.wait_for_timeout(500); print('ana ekran',g.evaluate("[!!KB.m,scene.primitives.length>0]"))
        g.evaluate("delete KBMETA."+YOK); ucus(YOK); g.evaluate("setView(2)"); g.wait_for_timeout(800); print('kabinsiz ucak',D(),'menude kabin',g.evaluate("gorSira().includes(8)"))
        ucus(ID); g.evaluate("KB.hata='x';window.fetch=(f=>(u,...a)=>String(u).includes('u/i_')?Promise.resolve(new Response('',{status:404})):f(u,...a))(window.fetch);setView(8)"); g.wait_for_timeout(1500); print('model gelmezse',D(),g.evaluate("[view.mode,KB.hata]"))
    else:
        g.evaluate("""()=>{F.gNow=0;F.alt=9500;F.paused=true;view.idle=-1e9}"""); n=0; dn=dn0
        def cek(js,ms=1500):
            global n; g.evaluate(js); g.wait_for_timeout(ms); g.screenshot(path=f'_i{ID}{EKO}_{n}.png'); n+=1
        cek("setView(2)",3500); cek("view.zoom=.45"); cek("view.zoom=1;view.yaw=1.5;view.pitch=0"); cek("setView(8)")
        cek("opt.tod='aksam';NIGHT.t=0;setView(8);F.roll=0;F.hdg=NIGHT.az+1.2",2500); cek("F.hdg=NIGHT.az+1.2;setView(8);view.zoom="+(".8;view.yaw=.35" if dn else ".5;view.yaw=2.6")+";view.pitch=-.2"); cek("F.hdg=NIGHT.az+1.2;setView(2)"); cek("F.hdg=NIGHT.az+2.2;setView(8);view.pitch=-.2;view.yaw="+("2.86" if dn else ".4")); cek("opt.tod='gece';NIGHT.t=0;setView(2)",2500); cek("setView(8)")
        im=[Image.open(f'_i{ID}{EKO}_{i}.png').convert('RGB').resize((844,390)) for i in range(n)]; o=Image.new('RGB',(1688,390*((n+1)//2))); [o.paste(v,(k%2*844,k//2*390)) for k,v in enumerate(im)]; o.save(f"i_{ID}{'_'+EKO if EKO else ''}.png"); [os.remove(f'_i{ID}{EKO}_{i}.png') for i in range(n)]
    print('hata',hata); b.close()
