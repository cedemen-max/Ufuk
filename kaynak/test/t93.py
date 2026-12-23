from harness import *
import sys
MOCK=open('mock.js').read()
ids=sys.argv[1].split(',') if len(sys.argv)>1 else ['dargovde']
W,H=(844,390) if len(sys.argv)<3 else map(int,sys.argv[2].split('x'))
with sync_playwright() as p:
    b,g=open_page(p,w=W,h=H,url='https://site.test/ufuk/',init="localStorage.setItem('ufuk.opt',JSON.stringify({q:'1',v2:1,v3:1,snd:'0',tod:'%s'}))"%os.environ.get('TOD','gun')); g.evaluate("W.resolutionScale=1;kaliteTick=()=>{}"); g.evaluate('()=>{'+MOCK+'}')
    if os.environ.get('SADE'): g.add_style_tag(content='#hud > :not(#kok){display:none!important}')
    n=0
    for id in ids:
        g.evaluate(f"sel.from=byCode.get('IST');sel.to=byCode.get('ADB');sel.plane=PLANES.find(p=>p.id==='{id}');sel.mode='pist';startFlight(sel.from,sel.to,sel.plane,sel.mode)"); g.wait_for_timeout(3500)
        for (yw,pt,md) in eval(os.environ.get('VIEWS','[(0,0,1),(.6,.25,1),(0,0,4)]')):
            g.evaluate(f"F.hold=0;setAuto(false);F.paused=true;setView({md});view.idle=-1e9;view.yaw={yw};view.pitch={pt};paintHud()"); g.wait_for_timeout(int(os.environ.get("BEKLE","1200"))); g.screenshot(path=f'k{n}.png'); n+=1
    print(g.evaluate("()=>({n:KOK.par.length,ins:KOK.ins.length,D:KOK.D,fov:scene.camera.frustum.fov/D2R,err:0})"))
    b.close()
im=[Image.open(f'k{k}.png').convert('RGB') for k in range(n)]; c=3; o=Image.new('RGB',(W*c,H*((n+c-1)//c)))
for k,v in enumerate(im): o.paste(v,(k%c*W,k//c*H))
o.thumbnail((2400,2400)); o.save('m2.png')
