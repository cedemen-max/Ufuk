# Hareketli kanatlar. Kullanım: t105.py bak|ucus|elle [uçak]   bak: parçalar tek tek; ucus: otopilotla kalkıştan inişe konumlar; elle: kol ile kanatçık ve dümen
from harness import *
import sys
MOCK=open('mock.js').read(); NE=sys.argv[1] if len(sys.argv)>1 else 'bak'; ID=sys.argv[2] if len(sys.argv)>2 else 'dargovde'; n=0
DUR="F.model&&F.kn&&[F.kn.fl,F.kn.sl,F.kn.sp,F.kn.ai,F.kn.el,F.kn.ru].map(v=>v.toFixed(2)).join(' ')"
with sync_playwright() as p:
    b,g=open_page(p,w=900,h=500 if NE=='bak' else 300,init="localStorage.setItem('ufuk.opt',JSON.stringify({q:'2',v2:1,v3:1,snd:'0',tod:'gun'}))"); g.evaluate("W.resolutionScale=1;scene.msaaSamples=4;kaliteTick=()=>{}"); g.evaluate('()=>{'+MOCK+'}'); g.add_style_tag(content='#hud > *{display:none!important}')
    def bas(mod): g.evaluate(f"sel.from=byCode.get('IST');sel.to=byCode.get('ADB');sel.plane=PLANES.find(p=>p.id==='{ID}');sel.mode='{mod}';startFlight(sel.from,sel.to,sel.plane,sel.mode)"); g.wait_for_function('F&&F.model&&F.model._gercek&&F.model.ready&&F.kn',timeout=60000)
    if NE=='bak':
        bas('hava'); g.evaluate("setAuto(false);F.paused=true;F.gp=F.gc=1;F.roll=F.pit=F.gam=0"); g.wait_for_timeout(1500)
        SEC={'kapali':'fl:0,sl:0,sp:0,ai:0,el:0,ru:0','kalkis':'fl:.3,sl:1,sp:0,ai:0,el:.8,ru:0','inis':'fl:1,sl:1,sp:0,ai:0,el:0,ru:0','yer':'fl:1,sl:1,sp:1,ai:0,el:0,ru:0','sol':'fl:0,sl:0,sp:0,ai:1,el:.6,ru:-1'}
        KAM=[('kapali',0,2.75,-.25,.5),('inis',0,2.75,-.25,.5),('inis',0,1.2,-.18,.42),('kapali',0,.35,.3,.42),('yer',0,.35,.3,.42),('sol',0,.35,.3,.42),('kalkis',2,0,0,1),('inis',2,0,0,1),('yer',2,0,0,1)]
        for ad,mod,yaw,pt,zo in KAM:
            g.evaluate(f"setView({mod});Object.assign(F.kn,{{{SEC[ad]}}});view.yaw={yaw};view.pitch={pt};view.zoom={zo};view.idle=-1e9"); g.wait_for_timeout(1100); g.screenshot(path=f'k_{ID}_{n}.png'); n+=1
        im=[Image.open(f'k_{ID}_{i}.png').convert('RGB') for i in range(n)]; o=Image.new('RGB',(2700,500*((n+2)//3)))
        for k,v in enumerate(im): o.paste(v,(k%3*900,k//3*500))
        o.save(f'k_{ID}.png')
    elif NE=='ucus':
        bas('pist'); r=g.evaluate("""()=>{ W.useDefaultRenderLoop=false; scene.preUpdate.removeEventListener(tick); const L=[]; let e='',en=0,s0='';
          const d=()=>F.ground?(F.landed?'yerde':'kosu'):F.phase; for(let i=0;i<400000&&F&&!F.over;i++){ F.gNow=groundAt(F); const w=F.ground||F.alt-F.gs<1500?1:8; F.eff=w; for(let j=0;j<w;j++) step(.05); if(!F||F.over) break; kanatTick(.05); const k=F.kn, s=d()+' flap '+(Math.round(k.fl*10)/10)+' slat '+Math.round(k.sl)+' fren '+Math.round(k.sp*10)/10; if([0,.3,.6,1].some(v=>Math.abs(k.fl-v)<1e-6)&&[0,1,.42,.6].some(v=>Math.abs(k.sp-v)<1e-6)){ const q=s+' | v '+Math.round(F.v*3.6)+' yuk '+Math.round(F.alt-F.gs-F.b.ground); if(s!==e) L.push(q); e=s; } s0=s; en=Math.max(en,Math.abs(k.ai),Math.abs(k.el),Math.abs(k.ru)); if(F.landed&&F.v<6&&k.fl<1e-6&&k.sp<1e-6) break; }
          return L.concat('en buyuk '+en.toFixed(2)) }"""); print('\n'.join(r))
    else:
        bas('hava'); g.evaluate("setAuto(false);F.paused=false;W.useDefaultRenderLoop=false;scene.preUpdate.removeEventListener(tick)")
        for ad,ix,iy in (('saga',1,0),('sola',-1,0),('yukari',0,1),('asagi',0,-1)):
            print(ad,'flap slat fren yatis irtifa istikamet:',g.evaluate("([x,y])=>{ F.roll=F.gam=0;F.kn.r=0; input.kx=x;input.ky=y; for(let i=0;i<8;i++){ F.eff=1; step(.05); kanatTick(.05);} const r="+DUR+"; input.kx=input.ky=0; for(let i=0;i<80;i++){ step(.05); kanatTick(.05);} return r }",[ix,iy]))
    b.close()
