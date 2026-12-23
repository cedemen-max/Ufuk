# Kokpit camı, gece ışığı ve canlı kamera
from harness import *
import sys
MOCK=open('mock.js').read(); IDS=(sys.argv[1] if len(sys.argv)>1 else 'dargovde,egitim').split(',')
ON=sys.argv[2] if len(sys.argv)>2 else ''   # paralel çalıştırmada dosya öneki
OPT="localStorage.setItem('ufuk.opt',JSON.stringify({q:'2',v2:1,v3:1,snd:'0',tod:'gun'}))"
with sync_playwright() as p:
    b,g=open_page(p,w=844,h=390,touch=True,init=OPT); g.evaluate("W.resolutionScale=1;scene.msaaSamples=1;kaliteTick=()=>{}"); g.evaluate('()=>{'+MOCK+'}'); n=0
    def cek(ad): g.wait_for_timeout(2500); g.screenshot(path=f's{ON}{ad}.png')
    for id in IDS:
        g.evaluate(f"opt.tod='gun';NIGHT.t=0;sel.from=byCode.get('IST');sel.to=byCode.get('ADB');sel.plane=PLANES.find(p=>p.id==='{id}');sel.mode='pist';startFlight(sel.from,sel.to,sel.plane,sel.mode)"); g.wait_for_timeout(3000)
        g.evaluate("setAuto(false);F.paused=true;setView(1);view.idle=-1e9"); g.wait_for_function('KOK.mhazir',timeout=60000); cek(f'{n}0')
        print(id,'cam',g.evaluate("!!(KOK.cam&&KOK.cam.show)"),'gunduz tus gizli',g.evaluate("$('bIsik').hidden"))
        g.evaluate("opt.tod='aksam';NIGHT.t=0;view.pitch=.15"); g.wait_for_timeout(1200); g.evaluate("F.hdg=view.hdg=NIGHT.az;view.idle=-1e9"); cek(f'{n}1')
        g.evaluate("opt.tod='gece';NIGHT.t=0;opt.kisik='1';view.pitch=0;kIsikBoya()"); cek(f'{n}2')
        print('  gece tus gizli',g.evaluate("$('bIsik').hidden"),'isik',g.evaluate("$('bIsik').click(),opt.kisik")); cek(f'{n}3')
        g.evaluate("$('bIsik').click()"); cek(f'{n}4'); g.evaluate("setView(5)"); g.evaluate("opt.kisik='1';kIsikBoya()"); cek(f'{n}5')
        g.evaluate("setView(0)"); g.wait_for_timeout(400); print('  dis gorunumde cam',g.evaluate("!!(KOK.cam&&KOK.cam.show)"),'tus gizli',g.evaluate("$('bIsik').hidden")); n+=1
    print('kamera',g.evaluate("""()=>{ W.useDefaultRenderLoop=false; scene.preUpdate.removeEventListener(tick); F.paused=false; F.eff=1; const o={}, d=.03, f=q=>{ let c; for(let i=0;i<200;i++){ q(i); c=kCanli(d); } return c; }, R=c=>[...c.p,c.pit,c.yaw,c.rol].map(v=>+v.toFixed(4)).join(' ');
      KOK.can=null; F.ground=true; F.roll=0; F.gam=0; F.trn=0; F.v=10; const k=f(()=>{F.v+=3*d}); o.kalkis=R(k); o.ok1=k.p[2]<-.02&&k.pit>.01;
      F.ground=false; F.alt=F.gs+3000; const y=f(()=>{F.roll=.5;F.trn=.05}); o.donus=R(y); o.ok2=y.rol>.03&&y.yaw>0;
      F.alt=F.gs+300; F.roll=0; F.trn=0; let mx=0; f(()=>{ const c=KOK.can; mx=Math.max(mx,Math.abs(c.pit)); }); o.sarsinti=+mx.toFixed(4);
      opt.canli='0'; const s=kCanli(d); o.sabit=R(s); o.ok3=!s.pit&&!s.rol; opt.canli='1'; return JSON.stringify(o); }"""))
    b.close()
c=6; im=[Image.open(f's{ON}{i}{j}.png').convert('RGB').resize((844,390)) for i in range(n) for j in range(c)]; o=Image.new('RGB',(844*3,390*2*n))
for k,v in enumerate(im): o.paste(v,(k%3*844,k//3*390))
o.save(f's{ON}.png')
