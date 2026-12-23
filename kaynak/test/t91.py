from harness import *
MOCK=open('mock.js').read()
with sync_playwright() as p:
    n=0
    for w,h,dpr in [(393,780,2),(1180,820,1),(844,390,2)]:
        b,g=open_page(p,w=w,h=h,dpr=dpr,touch=True,url='https://site.test/ufuk/',init="localStorage.setItem('ufuk.opt',JSON.stringify({q:'1',v2:1}))"); g.evaluate("W.resolutionScale=1;scene.msaaSamples=1;kaliteTick=()=>{}"); g.evaluate('()=>{'+MOCK+'}')
        g.evaluate("sel.from=byCode.get('IST');sel.to=byCode.get('ADB');sel.plane=PLANES.find(p=>p.id==='dargovde');sel.mode='pist';startFlight(sel.from,sel.to,sel.plane,sel.mode)"); g.wait_for_timeout(5000); g.evaluate("setAuto(false)"); g.wait_for_timeout(1500)
        if w==393:
            g.screenshot(path=f'y{n}.png'); n+=1
            g.evaluate("F.ground=false;F.alt=F.gs+F.b.ground+150;F.v=90;F.gc=0;F.gp=0;F.vs=-3;F.gam=-.03;F.paused=true;hud()"); g.wait_for_timeout(1200); g.screenshot(path=f'y{n}.png'); n+=1
            g.evaluate("F.gc=1;F.gp=.5;hud()"); g.wait_for_timeout(600); g.screenshot(path=f'y{n}.png'); n+=1
        else:
            g.evaluate("F.ground=false;F.alt=F.gs+F.b.ground+150;F.v=90;F.gc=0;F.gp=0;F.vs=-3;F.paused=true;hud()"); g.wait_for_timeout(1200); g.screenshot(path=f'y{n}.png'); n+=1
        b.close()
