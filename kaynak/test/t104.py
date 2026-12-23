# Motor izi, teker dumanı, gövde yansıması. Kullanım: t104.py iz|duman|yansima [uçak]
from harness import *
import sys
MOCK=open('mock.js').read(); NE=sys.argv[1] if len(sys.argv)>1 else 'iz'; ID=sys.argv[2] if len(sys.argv)>2 else 'dargovde'; n=0
with sync_playwright() as p:
    b,g=open_page(p,w=844,h=390,touch=True,init="localStorage.setItem('ufuk.opt',JSON.stringify({q:'2',v2:1,v3:1,snd:'0',tod:'gun'}))"); g.evaluate("W.resolutionScale=1;scene.msaaSamples=4;kaliteTick=()=>{}"); g.evaluate('()=>{'+MOCK+'}')
    g.add_style_tag(content='#hud > *{display:none!important}')
    def cek(ms=2500):
        global n
        g.wait_for_timeout(ms); g.screenshot(path=f'e_{NE}_{ID}_{n}.png'); n+=1
    def bas(mod): g.evaluate(f"sel.from=byCode.get('IST');sel.to=byCode.get('ADB');sel.plane=PLANES.find(p=>p.id==='{ID}');sel.mode='{mod}';startFlight(sel.from,sel.to,sel.plane,sel.mode)"); g.wait_for_function('F&&F.model&&F.model._gercek&&F.model.ready',timeout=60000); g.wait_for_timeout(1500)
    YUK="F.ground=false;F.alt=%d;F.v=F.P.cruise;F.gam=0;F.vs=0;F.roll=%s;F.gp=F.gc=0;F.paused=true;view.idle=-1e9;"
    if NE=='iz':
        bas('hava'); g.evaluate(YUK%(5000,0)); g.wait_for_timeout(1500); print('5000 m iz',g.evaluate("EF.g.toFixed(2)+' '+!!(EF.iz&&EF.iz.show)"))
        g.evaluate(YUK%(11000,0)); g.wait_for_function('EF.g>.95',timeout=60000); print('11000 m iz',g.evaluate("EF.g.toFixed(2)+' '+EF.iz.show")); cek()
        g.evaluate("view.yaw=2.6;view.pitch=.1"); cek()
        g.evaluate("view.yaw=.7;view.pitch=.25;F.roll=.44;EF.eg=.0196/F.v/2"); cek()
        g.evaluate("view.yaw=0;view.pitch=0;F.roll=0;EF.eg=0;setView(3)"); cek()
        g.evaluate("setView(0);opt.tod='aksam';NIGHT.t=0;view.yaw=2.6;view.pitch=.1;view.idle=-1e9"); cek()
        g.evaluate("opt.tod='gece';NIGHT.t=0"); cek()
        g.evaluate("setView(1)"); g.wait_for_timeout(1200); print('kokpitte iz',g.evaluate("EF.iz.show")); g.evaluate("setView(0);opt.q='1'"); g.wait_for_function('EF.g<.05',timeout=60000); print('akici iz',g.evaluate("EF.g.toFixed(2)"))
        g.evaluate("goHome()"); g.wait_for_timeout(600); print('ana ekranda iz',g.evaluate("EF.iz.show"))
    elif NE=='duman':
        bas('pist'); g.evaluate("setAuto(false);F.hold=0;F.paused=false;F.v=70;view.idle=-1e9;W.useDefaultRenderLoop=false;scene.preUpdate.removeEventListener(tick)")
        ADIM="(n)=>{ for(let i=0;i<n;i++){ F.v=70; F.t+=.033; move(70*.033); place(.033); camera(.033); nightTick(.033,F,0); efTick(.033); } scene.render(); return EF.du?[...Array(EF.du.length).keys()].filter(i=>EF.du.get(i).show).length:0 }"
        g.evaluate(ADIM,2); g.wait_for_timeout(500); g.evaluate("efDegme(1.5)"); 
        for a in (6,10,20): print('bulut',g.evaluate(ADIM,a)); g.evaluate("scene.render()"); g.wait_for_timeout(700); g.evaluate("scene.render()"); g.screenshot(path=f'e_{NE}_{ID}_{n}.png'); n+=1
        g.evaluate("setView(4)"); g.evaluate("efDegme(3)"); print('teker kamerasi bulut',g.evaluate(ADIM,14)); g.evaluate("scene.render()"); g.screenshot(path=f'e_{NE}_{ID}_{n}.png'); n+=1
        g.evaluate("setView(0);view.yaw=1.2;view.idle=-1e9;efDegme(3)"); g.evaluate(ADIM,16); g.evaluate("scene.render()"); g.screenshot(path=f'e_{NE}_{ID}_{n}.png'); n+=1
        print('sonunda bulut',g.evaluate(ADIM,150),'gorunur',g.evaluate("EF.du.show")); g.evaluate("opt.q='1';EF.t=9;efDegme(3)"); print('akici duman',g.evaluate("EF.t<9"))
    else:
        bas('hava'); g.evaluate("setAuto(false)")
        for ad,la,lo,alt,tod,yaw,pt in [('deniz',38,15,900,'gun',.8,-.1),('col',24,10,900,'gun',.8,-.35),('kar',75,-40,900,'gun',.8,-.35),('aksam',40,29,3000,'aksam',None,.05),('aksam yan',40,29,3000,'aksam',1.0,.0),('gece',40,29,3000,'gece',.8,.05)]:
            g.evaluate((YUK%(alt,0))+f"F.lat={la}*D2R;F.lon={lo}*D2R;opt.tod='{tod}';NIGHT.t=0"); g.wait_for_timeout(1500)
            g.evaluate(f"view.yaw={'wrap(NIGHT.az-F.hdg+Math.PI)' if yaw is None else yaw};view.pitch={pt};view.idle=-1e9;EF.yt=0"); g.wait_for_timeout(500); g.evaluate("EF.yer=EF.hedef"); cek(); print(ad,g.evaluate("EF.hedef.map(v=>v.toFixed(3)).join(' ')"))
    b.close()
im=[Image.open(f'e_{NE}_{ID}_{i}.png').convert('RGB') for i in range(n)]; o=Image.new('RGB',(844*3,390*((n+2)//3)))
for k,v in enumerate(im): o.paste(v,(k%3*844,k//3*390))
o.save(f'e_{NE}_{ID}.png')
