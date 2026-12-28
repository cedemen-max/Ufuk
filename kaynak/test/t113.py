# Donma denetimi: bütün uçaklarda kokpit ve kabinde uçarken her karede yeni çizim yüzeyi kurulmasın, gölgelendirici derlenmesin.
# Kullanım: [TOD=gece|aksam] t113.py [id,id]   Beklenen: sorunsuz 26
from harness import *
import sys
EK='''(()=>{ const G=WebGL2RenderingContext.prototype; window.Q={fb:0,lp:0,cp:0}; for(const [k,n] of [['createFramebuffer','fb'],['linkProgram','lp'],['copyTexSubImage2D','cp']]){const o=G[k]; G[k]=function(...a){Q[n]++; return o.apply(this,a)}} })();'''
OPT="localStorage.setItem('ufuk.opt',JSON.stringify({q:'2',v2:1,v3:1,snd:'0',tod:'"+__import__('os').environ.get('TOD','gun')+"'}));"; iyi=0; hata=[]
with sync_playwright() as p:
    b,g=open_page(p,w=844,h=390,touch=True,init=EK+OPT); g.set_default_timeout(60000); g.on('pageerror',lambda e:hata.append(str(e)[:200])); g.evaluate("kaliteTick=()=>{};W.resolutionScale=.4"); ilk=1
    for ID in (sys.argv[1].split(',') if len(sys.argv)>1 else g.evaluate("PLANES.map(p=>p.id)")):
        g.evaluate(f"sel.plane=PLANES.find(p=>p.id==='{ID}');startFlight(byCode.get('IST'),byCode.get('ADB'),sel.plane,'hava')"); g.wait_for_function('F&&F.model&&F.model._gercek')
        for v,kos,m in ((1,'KOK.mhazir&&KOK.m.show','KOK.m'),(8,'KB.hazir','KB.m')):
            g.evaluate(f"(Q.lp=0,setView({v}))"); g.wait_for_function(kos); g.wait_for_timeout(5000 if ilk else 1500); ilk=0; lp=g.evaluate("Q.lp"); g.evaluate("(F.warp=10,Q.fb=Q.cp=0)"); g.wait_for_timeout(2500)
            r=g.evaluate(f"[Q.fb,Q.cp,{m}.environmentMapManager.enabled,F.model.environmentMapManager.enabled,DURDU]"); ok=r==[0,0,False,False,False] and lp<=16; iyi+=ok; print(ID,'kokpit' if v==1 else 'kabin','derleme',lp,r,'tamam' if ok else 'SORUN',flush=True)
    print('hata',hata); print('sorunsuz',iyi); b.close()
