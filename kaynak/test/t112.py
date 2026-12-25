# Yarım kalan uçuş, yan tutulan telefonda ana ekran, klavye ipuçları. python3 t112.py → "sorunsuz 17"
from harness import *
OPT="if(!localStorage.getItem('ufuk.opt'))localStorage.setItem('ufuk.opt',JSON.stringify({q:'1',v2:1,v3:1,snd:'0',tod:'gun'}))"; ok=0; kotu=[]
def bak(ad,v):
    global ok; print(ad,'tamam' if v else 'HATA',flush=True); ok+=bool(v); v or kotu.append(ad)
HZ="()=>{try{return ready&&!busy}catch(e){return false}}"
with sync_playwright() as p:
    b,g=open_page(p,w=390,h=844,touch=True,init=OPT); E=g.evaluate; yok=lambda:E("localStorage.getItem('ufuk.ucus')===null")
    bak('ilk acilista devam tusu yok',E("$('devam').hidden"))
    UC="startFlight(byCode.get('IST'),byCode.get('JFK'),PLANES.find(p=>p.id==='genisgovde'),'%s')"
    E("kaliteTick=()=>{}"); E(UC%'pist'); g.wait_for_timeout(1500); E('ucusYaz()'); bak('yerdeyken yazilmaz',yok())
    E('goHome()'); E(UC%'hava'); g.wait_for_timeout(800); E("Object.assign(F,{lat:50*D2R,lon:10*D2R,hdg:5.2,alt:9000,gs:200,v:240,t:4000,dist:2.1e6,maxAlt:9100});F.paused=true")
    g.reload(); g.wait_for_function(HZ,timeout=90000); E("kaliteTick=()=>{}"); bak('sayfa yenilenince tus gelir',E("!$('devam').hidden")); print('  yazi:',E("$('devam').innerText").replace('\n',' | ')); g.screenshot(path='d_dikey.png')
    g.tap('#devam'); g.wait_for_function('F&&!busy',timeout=60000); E('F.paused=true'); r=E("[F.lat/D2R,F.lon/D2R,F.alt,F.t,F.dist,F.P.id,F.to.code,F.auto,F.phase]"); print('  ',r)
    bak('ayni yerden surer',abs(r[0]-50)<.2 and abs(r[1]-10)<.3 and 8700<r[2]<9300 and 4000<=r[3]<4020 and r[4]>=2.1e6 and r[5:]==['genisgovde','JFK',True,'nav'])
    E('F.paused=false'); g.wait_for_timeout(2500); E('F.paused=true'); bak('ucus duzgun akar',E("Number.isFinite(F.alt)&&Math.abs(F.alt-9000)<400&&F.v>150&&!F.over"))
    E("Object.assign(F,{alt:F.gs+60});ucusYaz();F.ground=true"); g.reload(); g.wait_for_function(HZ,timeout=90000); E("kaliteTick=()=>{}"); E('devamEt()'); g.wait_for_function('F&&!busy',timeout=60000); bak('alcakta kalan 600 m den surer',E('F.alt-F.gs')>550)
    E('ucusYaz();goHome()'); bak('ucusu bitirince silinir',yok() and E("$('devam').hidden"))
    E(UC%'hava'); g.wait_for_timeout(500); E('ucusYaz();F.landed=true;kayT=0;ucusTick(.1)'); bak('inince silinir',yok()); E('goHome()')
    E("store.set('ucus',{t:Date.now()-4*864e5,from:'LTFM',to:null,plane:'dargovde',lat:0,lon:0,hdg:0,alt:1,gs:0,v:1,thr:0});paintHome()"); bak('4 gunluk kayit gosterilmez',E("$('devam').hidden"))
    E("store.set('ucus',{t:Date.now(),from:'LTFM',lat:null});paintHome()"); bak('bozuk kayit gosterilmez',E("$('devam').hidden")); E('ucusSil()')
    bak('telefonda ipucu yok',E("$('ipucu').hidden"))
    GOR="""()=>{const f=$('fly').getBoundingClientRect(),h=$('home').getBoundingClientRect(),k=[...document.querySelectorAll('#planes button')].slice(0,2).map(e=>e.getBoundingClientRect()),r=$('bFrom').getBoundingClientRect(),s=$('home').querySelector('header').getBoundingClientRect(); $('home').scrollTop=0; return [k.every(q=>q.bottom<=f.top+1),r.top>=h.top,s.top>=h.top,$('credits').getBoundingClientRect().left>=h.right,h.bottom<=innerHeight,f.bottom<=h.bottom]}"""
    for w,h in((667,331),(844,340),(932,380)):
        g.set_viewport_size({'width':w,'height':h}); g.wait_for_timeout(1500); E("$('home').scrollTop=0"); r=E(GOR); print('  ',w,h,r); bak(f'yan ekran {w}x{h} ucak kartlari ve kaynak yazisi acikta',all(r)); g.screenshot(path=f'd_{w}.png')
    b.close()
    b,g=open_page(p,w=1280,h=760,init=OPT); E=g.evaluate; E("kaliteTick=()=>{}"); E(UC%'hava'); g.wait_for_timeout(2500); bak('bilgisayarda ilk ucusta ipucu',E("$('ipucu').offsetHeight>100")); g.screenshot(path='d_ipucu.png')
    g.click('#ipKapat'); a=E("$('ipucu').hidden"); g.keyboard.press('KeyH'); c=E("!$('ipucu').hidden"); g.keyboard.press('KeyH'); bak('kapanir, H ile acilir ve kapanir',a and c and E("$('ipucu').hidden"))
    E('goHome()'); E(UC%'hava'); g.wait_for_timeout(500); bak('ikinci ucusta cikmaz',E("$('ipucu').hidden")); b.close()
print('sorunsuz',ok,*kotu)
