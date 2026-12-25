# Klavye ve dayanıklılık. python3 t111.py  → "sorunsuz 11"
# masaüstü: tarayıcı kısayolları uçağı oynatmaz, Esc molayı açar ve kapatır; telefon: kabine girince kokpit modeli bellekten çıkar, görüntü durunca yenileme tuşu gelir
from harness import *
OPT="localStorage.setItem('ufuk.opt',JSON.stringify({q:'1',v2:1,v3:1,snd:'0',tod:'gun'}))"; ok=0; kotu=[]
def bak(ad,v):
    global ok; print(ad,'tamam' if v else 'HATA',flush=True); ok+=bool(v); v or kotu.append(ad)
UC="kaliteTick=()=>{};startFlight(byCode.get('IST'),byCode.get('ADB'),PLANES.find(p=>p.id==='dargovde'),'hava')"
with sync_playwright() as p:
    b,g=open_page(p,w=1280,h=760,init=OPT); E=g.evaluate; K=g.keyboard; E(UC); g.wait_for_timeout(1500); E('setAuto(false)')
    K.press('Control+KeyC'); bak('Ctrl+C gorunumu degistirmez',E('view.mode')==0)
    K.press('Control+KeyP'); bak('Ctrl+P otopilotu acmaz',E('!F.auto'))
    K.down('Meta'); K.down('KeyS'); bak('Cmd+S gazi kismaz',E('input.kt')==0); K.up('KeyS'); K.up('Meta')
    K.down('KeyW'); a=E('input.kt'); K.down('Meta'); K.up('Meta'); bak('W gaz verir, Cmd birakilinca takili kalmaz',a==1 and E('input.kt')==0); K.up('KeyW')
    K.press('KeyC'); bak('C gorunumu degistirir',E('view.mode')==1); E('setView(0)')
    K.press('Escape'); bak('Esc mola acar',E("!$('card').hidden&&F.paused"))
    K.down('KeyW'); bak('mola acikken gaz oynamaz',E('input.kt')==0); K.up('KeyW')
    K.press('Escape'); bak('Esc molayi kapatir',E("$('card').hidden&&!F.paused")); b.close()
    b,g=open_page(p,w=390,h=844,touch=True,init=OPT); E=g.evaluate; E(UC); g.wait_for_function('F.model&&F.model._gercek',timeout=60000)
    E('F.paused=true;setView(1)'); g.wait_for_function('KOK.mhazir',timeout=60000); E('setView(8)'); g.wait_for_function('KB.hazir',timeout=60000); bak('kabinde kokpit bellekte degil',E('!KOK.m'))
    E('setView(1)'); g.wait_for_function('KOK.mhazir&&KOK.m.show',timeout=60000); bak('kokpit geri gelir, kabin silinir',E('!KB.m'))
    E("scene.context._gl.getExtension('WEBGL_lose_context').loseContext()"); g.wait_for_timeout(1500); bak('goruntu durunca yenileme tusu',E("!$('card').hidden&&$('cardB').textContent==='Oyunu yenile'"))
    g.screenshot(path='l_durdu.png'); b.close()
print('sorunsuz',ok,*kotu)
