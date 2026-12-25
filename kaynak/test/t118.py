# Duraklayan uçuş: "Devam et" tuşu ve kumandayla sürdürme. python3 t118.py → "sorunsuz 11"
from harness import *
OPT="localStorage.setItem('ufuk.opt',JSON.stringify({q:'1',v2:1,v3:1,snd:'0',tod:'gun',hava:'0',trf:'0'}))"; ok=0; hata=[]
def de(ad,v,ek=''):
    global ok; ok+=bool(v); print(ad,'tamam' if v else 'SORUN',ek,flush=True)
GIZ="(()=>{Object.defineProperty(document,'hidden',{value:true,configurable:true});document.dispatchEvent(new Event('visibilitychange'));delete document.hidden;document.dispatchEvent(new Event('visibilitychange'))})()"
EG="(g=>dispatchEvent(new DeviceOrientationEvent('deviceorientation',{alpha:0,beta:45,gamma:g})))"
with sync_playwright() as p:
    b,g=open_page(p,w=390,h=844,touch=True,init=OPT); E=g.evaluate; g.on('pageerror',lambda e:hata.append(str(e)[:300])); E("kaliteTick=()=>{};W.resolutionScale=.4")
    E("startFlight(byCode.get('IST'),byCode.get('DXB'),PLANES.find(p=>p.id==='dev'),'hava')"); g.wait_for_function('F&&F.model&&F.model._gercek',timeout=60000); E('setAuto(false);F.alt=9000'); g.wait_for_timeout(500)
    de('ucarken tus gizli',E("$('bDevam').hidden")); E(GIZ); g.wait_for_timeout(600); de('arkada kalinca duraklar, tus cikar',E("F.paused&&!$('bDevam').hidden")); g.wait_for_timeout(3000); g.screenshot(path='du_dikey.png')
    g.tap('#bDevam'); g.wait_for_timeout(300); de('tusla surer',E("!F.paused&&$('bDevam').hidden"))
    c=g.context.new_cdp_session(g); r=E("(()=>{const r=$('stick').getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})()")
    E(GIZ); g.wait_for_timeout(400); h=E('F.hdg'); c.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':r[0]+45,'y':r[1]}]}); g.wait_for_timeout(5000); q=E('[wrap(F.hdg-%r),F.roll,F.paused]'%h); c.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]}); de('kola dokununca surer ve ucak doner',q[0]>.005 and q[1]>.1 and not q[2],q)
    E(GIZ); g.wait_for_timeout(300); g.tap('#thr'); g.wait_for_timeout(200); de('gazla surer',not E('F.paused')); E(GIZ); g.wait_for_timeout(300); g.tap('#bAuto'); g.wait_for_timeout(300); de('otopilotla surer',E('!F.paused&&F.auto')); E('setAuto(false)')
    # eğim: duraklama sırasında tutuş değişir, devam edince o tutuş düz uçuş olur
    E('egimIste()'); [ (E(EG+'(0)'),g.wait_for_timeout(60)) for _ in range(5) ]; E(GIZ); g.wait_for_timeout(300); [ (E(EG+'(30)'),g.wait_for_timeout(40)) for _ in range(12) ]; a=E('input.tx'); g.tap('#bDevam'); [ (E(EG+'(30)'),g.wait_for_timeout(40)) for _ in range(25) ]; d=E('input.tx'); de('egimde yeni tutus ortalanir',abs(a)>.3 and abs(d)<.02 and not E('F.paused'),[a,d]); E('egimKapat()')
    E('menu()'); g.wait_for_timeout(300); de('mola kartinda tus yok',E("F.paused&&$('bDevam').hidden")); E("$('cardB').firstElementChild.click()"); g.wait_for_timeout(200)
    E("$('bPause').click()"); g.wait_for_timeout(300); de('duraklat tusunda da cikar',E("!$('bDevam').hidden")); g.set_viewport_size({'width':844,'height':390}); g.wait_for_timeout(1500); g.screenshot(path='du_yatay.png'); E('goHome()'); g.wait_for_timeout(300); de('ana ekranda yok',E("$('bDevam').hidden||$('hud').hidden")); b.close()
    b,g=open_page(p,w=1280,h=760,init=OPT); E=g.evaluate; E("kaliteTick=()=>{};W.resolutionScale=.4;startFlight(byCode.get('IST'),byCode.get('DXB'),PLANES[0],'hava')"); g.wait_for_function('F&&F.model&&F.model._gercek',timeout=60000); E('setAuto(false)'); E(GIZ); g.wait_for_timeout(400); g.screenshot(path='du_masa.png'); g.keyboard.press('ArrowRight'); g.wait_for_timeout(200); de('ok tusuyla surer',not E('F.paused')); b.close()
print('hata',hata); print('sorunsuz',ok-(1 if hata else 0))
