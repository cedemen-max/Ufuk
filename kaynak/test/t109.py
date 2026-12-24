# Yolcu kabini. Kullanım: t109.py akis | bak [uçak]   (bak → i_<uçak>.png kolajı)
from harness import *
import sys
MOCK=open('mock.js').read(); IS=sys.argv[1] if len(sys.argv)>1 else 'akis'; ID=sys.argv[2] if len(sys.argv)>2 else 'dargovde'
OPT="localStorage.setItem('ufuk.opt',JSON.stringify({q:'2',v2:1,v3:1,snd:'0',tod:'gun'}))"; hata=[]
with sync_playwright() as p:
    b,g=open_page(p,w=844,h=390,touch=True,init=OPT); g.on('console',lambda m:hata.append(m.text[:300]) if m.type in('error','warning') and ('kabin' in m.text or 'WebGL] Fragment' in m.text or 'WebGL] Vertex' in m.text) else None); g.on('pageerror',lambda e:hata.append(str(e)))
    g.evaluate("W.resolutionScale=1;scene.msaaSamples=1;kaliteTick=()=>{}"); g.evaluate('()=>{'+MOCK+'}')
    def ucus(id,ara=''): g.evaluate(f"opt.tod='gun';NIGHT.t=0;sel.from=byCode.get('IST');sel.to=byCode.get('ADB');sel.plane=PLANES.find(p=>p.id==='{id}');startFlight(sel.from,sel.to,sel.plane,'hava')"); g.wait_for_function('F&&F.model&&F.model._gercek',timeout=60000)
    D=lambda:g.evaluate("[!!KB.m,KB.hazir,$('cabin').hidden,scene.camera.frustum.near]")
    ucus(ID); g.evaluate("F.paused=true"); print('disarida',D()); g.evaluate("setView(2)"); g.wait_for_function('KB.hazir',timeout=60000); g.wait_for_timeout(600); print('koltuk',D())
    if IS=='akis':
        g.evaluate("setView(8)"); g.wait_for_timeout(600); print('koridor',D(),g.evaluate("gorAd(view.mode)")); g.evaluate("setView(0)"); g.wait_for_timeout(600); print('takip',D())
        g.evaluate("setView(2)"); g.wait_for_function('KB.hazir',timeout=60000); g.evaluate("goHome()"); g.wait_for_timeout(500); print('ana ekran',g.evaluate("[!!KB.m,scene.primitives.length>0]"))
        ucus('kargo'); g.evaluate("setView(2)"); g.wait_for_timeout(800); print('kabinsiz ucak',D(),'menude kabin',g.evaluate("gorSira().includes(8)"))
        ucus(ID); g.evaluate("KB.hata='x';window.fetch=(f=>(u,...a)=>String(u).includes('u/i_')?Promise.resolve(new Response('',{status:404})):f(u,...a))(window.fetch);setView(8)"); g.wait_for_timeout(1500); print('model gelmezse',D(),g.evaluate("[view.mode,KB.hata]"))
    else:
        g.evaluate("""()=>{F.gNow=0;F.alt=9500;F.paused=true;view.idle=-1e9}"""); n=0; dn=ID=='genisgovde'
        def cek(js,ms=1500):
            global n; g.evaluate(js); g.wait_for_timeout(ms); g.screenshot(path=f'_i{n}.png'); n+=1
        cek("setView(2)",3500); cek("view.zoom=.45"); cek("view.zoom=1;view.yaw=1.5;view.pitch=0"); cek("setView(8)")
        cek("opt.tod='aksam';NIGHT.t=0;setView(8);F.roll=0;F.hdg=NIGHT.az+1.2",2500); cek("F.hdg=NIGHT.az+1.2;setView(8);view.zoom="+(".8;view.yaw=.35" if dn else ".5;view.yaw=2.6")+";view.pitch=-.2"); cek("F.hdg=NIGHT.az+1.2;setView(2)"); cek("F.hdg=NIGHT.az+2.2;setView(8);view.pitch=-.2;view.yaw="+("2.86" if dn else ".4")); cek("opt.tod='gece';NIGHT.t=0;setView(2)",2500); cek("setView(8)")
        im=[Image.open(f'_i{i}.png').convert('RGB').resize((844,390)) for i in range(n)]; o=Image.new('RGB',(1688,390*((n+1)//2))); [o.paste(v,(k%2*844,k//2*390)) for k,v in enumerate(im)]; o.save(f'i_{ID}.png'); [os.remove(f'_i{i}.png') for i in range(n)]
    print('hata',hata); b.close()
