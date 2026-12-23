# Uluslararası Uzay İstasyonu. Kullanım: t106.py akis|bak|ekran|kart (bak'ta ISIK=1 sahte şehir ışığı verir)
from harness import *
import sys
NE=sys.argv[1] if len(sys.argv)>1 else 'akis'; n=0
SEC="(async()=>{document.querySelector('#planes [data-id=iss]').click();await uzVeri();$('fly').click();})()"
def ac(p,w,h,dpr=1,q='2'):
    b,g=open_page(p,w=w,h=h,dpr=dpr,touch=True,init="localStorage.setItem('ufuk.opt',JSON.stringify({q:'%s',v2:1,v3:1,snd:'0',tod:'gun'}))"%q); g.evaluate("W.resolutionScale=1;scene.msaaSamples=4;kaliteTick=()=>{}"); return b,g
def bekle(g): g.wait_for_function('F&&F.uzay&&F.model&&F.model.ready',timeout=60000)
# aranan güneş yüksekliğine (derece) en yakın ana git
GIT="(al)=>{ let e=1e9,t=0; for(let i=0;i<190;i++){ const ms=Date.now()+i*3e4, r=issAt(ms).r, a=Math.asin(dot3(norm3(r),gunesYon(ms)))*R2D, y=Math.asin(dot3(norm3(r),gunesYon(ms+3e4)))*R2D; if(Math.abs(a-al)<e){e=Math.abs(a-al);t=ms;} } UZ.ms=t; F.warp=1.0001; F.paused=true; UZ.ev=null; UZ.st=0; }"
with sync_playwright() as p:
    if NE=='bak':
        b,g=ac(p,960,600); g.evaluate(SEC); bekle(g); g.evaluate("F.paused=true"); g.add_style_tag(content='#hud > *{display:none!important}')
        L=[(45,0,.75,0),(45,0,2.6,.25),(45,0,-1.2,-.5),(45,6,0,0),(45,7,0,0),(45,3,0,0),(-8,0,.75,0),(-60,0,.75,.2),(-60,6,0,0)]
        if len(sys.argv)>2: L=eval(sys.argv[2])
        for al,m,y,pt,*z in L:
            g.evaluate(GIT,al); g.evaluate(f"setView({m});view.yaw={y if y!='s' else 'uzYaw(issAt(UZ.ms).r,issAt(UZ.ms).v)'};view.pitch={pt};view.zoom={z[0] if z else 1}"); g.wait_for_timeout(2600); g.screenshot(path=f'u_{n}.png'); n+=1
        im=[Image.open(f'u_{i}.png').convert('RGB') for i in range(n)]; o=Image.new('RGB',(960*3,600*((n+2)//3))); [o.paste(v,(k%3*960,k//3*600)) for k,v in enumerate(im)]; o.save('u_bak.png')
    if NE=='kart':   # seçim kartı resmi
        b,g=ac(p,1152,640); g.evaluate(SEC); bekle(g); g.add_style_tag(content='#hud,#credits{display:none!important}'); g.evaluate(GIT,45); g.evaluate("scene.preUpdate.addEventListener(()=>{pts.show=labs.show=false});"); g.evaluate("{const q=issAt(UZ.ms);view.yaw=uzYaw(q.r,q.v);view.pitch=-.03;view.zoom=.85}"); g.wait_for_timeout(5000)
        im=Image.open(io.BytesIO(g.screenshot())).convert('RGB').resize((288,160),Image.LANCZOS); m=Image.new('L',(1152,640)); ImageDraw.Draw(m).rounded_rectangle((8,0,1143,639),44,fill=255); im.putalpha(m.resize((288,160),Image.LANCZOS)); im.save(K+'/veri/iss_kucuk.webp',quality=84,method=6); print('kart',os.path.getsize(K+'/veri/iss_kucuk.webp'))
    if NE=='akis':
        b,g=ac(p,820,1180); J=lambda e:g.evaluate(e)
        print('secince cagrilar gizli',J("(()=>{document.querySelector('#planes [data-id=iss]').click();return ['.route','#startMode','#renk0'].every(s=>!document.querySelector(s).offsetParent)&&!!$('fly').offsetParent})()"))
        J("uzVeri()"); g.wait_for_timeout(1500); print('bilgi',J("$('homeInfo').textContent")); J("$('fly').click()"); bekle(g); g.wait_for_timeout(1500)
        print('canli saat',J("Math.abs(Date.now()-UZ.ms)<1500"),'hiz',J("Math.round(F.v*3.6)"),'yukseklik',J("Math.round(F.alt/1000)"))
        a=J("[F.lat,F.lon,UZ.ms]"); g.wait_for_timeout(4000); c=J("[F.lat,F.lon,UZ.ms,dist({lat:%r,lon:%r},F)]"%(a[0],a[1])); print('yer hizi km/s %.2f'%(c[3]/(c[2]-a[2])))
        J("setWarp(60)"); g.wait_for_timeout(5000); print('ileri sarildi',J("UZ.ms-Date.now()>2e4")); J("setWarp(1)"); g.wait_for_timeout(900); print('simdiye dondu',J("Math.abs(UZ.ms-Date.now())<1500"))
        for v in (6,7,3,0): J(f"setView({v})"); g.wait_for_timeout(250)
        J("setAuto(false);teker();menu()"); g.wait_for_timeout(300); print('menu',J("$('card').querySelector('h2').textContent+' '+F.paused")); J("$('cardB').firstElementChild.click()"); g.wait_for_timeout(500); print('devam',J("!F.paused&&F.auto"))
        J("goHome()"); g.wait_for_timeout(1200); print('ana ekran',J("!F&&!scene.globe.enableLighting&&!scene.sun.show&&!$('hud').classList.contains('uzay')&&layers.city.nightAlpha===1&&UZ.nok[0].length===1"))
        g.evaluate('()=>{'+open('mock.js').read()+'}'); J("document.querySelector('#planes [data-id=dargovde]').click();sel.from=byCode.get('IST');sel.to=byCode.get('ADB');paintHome();$('fly').click()"); g.wait_for_function('F&&!F.uzay&&F.model&&F.model.ready',timeout=60000); g.wait_for_timeout(2500)
        print('sonra ucus',J("F.P.id+' '+F.phase+' '+(NIGHT.d===0)+' '+scene.fog.enabled+' '+UZ.nok[0].length+' '+VIEWS[view.mode]"))
    if NE=='ekran':
        for w,h,d in [(393,780,2),(820,1180,1),(1180,820,1),(844,390,2)]:
            b,g=ac(p,w,h,d); g.evaluate("document.querySelector('#planes [data-id=iss]').click();document.querySelector('#planes [data-id=iss]').scrollIntoView({block:'nearest',inline:'center'})"); g.wait_for_timeout(3500); g.screenshot(path=f'u_e{n}.png'); n+=1
            g.evaluate("$('fly').click()"); bekle(g); g.wait_for_timeout(6500); g.screenshot(path=f'u_e{n}.png'); n+=1; g.evaluate("viewMenu(true)"); g.wait_for_timeout(300); g.screenshot(path=f'u_e{n}.png'); n+=1; g.evaluate("setView(6)"); g.wait_for_timeout(1500); g.screenshot(path=f'u_e{n}.png'); n+=1
            b.close()
    if NE!='ekran': b.close()
