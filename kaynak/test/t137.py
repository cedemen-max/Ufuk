# Otopilottan çıkınca kol ve gaz görünür ve dokunulabilir: her görünümde, yerde ve havada, okul, uzay, tur ve yolculuktan sonra
import sys; from harness import *
iyi=0; hata=[]
def T(ad,t,x=''):
    global iyi; iyi+=bool(t); print(ad,x,'tamam' if t else 'SORUN',flush=True)
OPT="localStorage.setItem('ufuk.opt',JSON.stringify({q:'1',v2:1,v3:1,snd:'0',trf:'0',yer:'0',tod:'gun',hava:'0',tel:'0'}));"
GOR="""()=>['stick','thr'].map(i=>{const e=$(i),r=e.getBoundingClientRect(),q=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return !F.auto&&r.width>40&&r.left>=0&&r.right<=innerWidth&&+getComputedStyle(e).opacity>.9&&!!q&&e.contains(q)})"""
with sync_playwright() as p:
    for w,h in ((393,659),(734,343)):
        b,g=open_page(p,w=w,h=h,touch=True,init=OPT); E=g.evaluate; g.set_default_timeout(60000); g.on('pageerror',lambda e:(hata.append(str(e)[:200]),print('HATA',str(e)[:300]))); E("kaliteTick=()=>{};0")
        def uc(id='dargovde',mod='hava'): E("([i,m])=>startFlight(byCode.get('AMS'),byCode.get('LHR'),PLANES.find(p=>p.id===i),m)",[id,mod]); g.wait_for_function("F&&F.model&&!F.ok&&!F.uzay")
        def al(ad):
            if E("F.auto"): g.tap('#bAuto')
            g.wait_for_timeout(700); r=E(GOR); T(f'{w} {ad}',r==[True,True],r)
        uc(); al('havada')
        for v in (1,5,3,4,2,8): E("v=>setView(v)",v); al('gorunum %d'%v)
        E("setView(0)"); g.tap('#bAuto'); g.tap('#bAuto'); al('ac kapa'); E("goHome()"); uc(mod='park'); al('park yerinde'); E("goHome()")
        E("okBasla('dis')"); g.wait_for_function("F&&F.ok&&F.model"); g.wait_for_timeout(1500); T(f'{w} okulda dururken gizli',E("$('hud').classList.contains('okdur')")); E("goHome()"); uc(); al('okuldan sonra'); E("goHome()")
        E("uzBasla()"); g.wait_for_function("F&&F.uzay"); g.wait_for_timeout(800); E("goHome()"); uc('egitim'); al('uzaydan sonra'); E("goHome()")
        E("turBasla(TURLAR[0].id)"); g.wait_for_function("F&&F.tur&&F.model"); al('turda'); E("goHome()")
        E("YLC.bek={b:0,s:0,yan:1};0"); uc(); T(f'{w} yolcuyken gizli',E("!!F.yol&&!$('stick').offsetWidth")); E("yolPilot()"); g.wait_for_timeout(500); al('pilot koltuguna gecince'); E("goHome()"); uc(); al('yolculuktan sonra'); b.close()
print('hata',hata); print('sorunsuz',iyi)
