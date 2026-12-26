# Oyuncular ve uçuş defteri. python3 t124.py → "sorunsuz 27"; df_*.png
from harness import *
OPT="if(!localStorage.getItem('ufuk.opt'))localStorage.setItem('ufuk.opt',JSON.stringify({q:'1',v2:1,v3:1,snd:'0',tod:'gun',hava:'0'}));"; ok=0; kotu=[]
def bak(ad,v):
    global ok; print(ad,'tamam' if v else 'HATA',flush=True); ok+=bool(v); v or kotu.append(ad)
HZ="()=>{try{return ready&&!busy}catch(e){return false}}"
UC="startFlight(byCode.get('%s'),byCode.get('%s'),PLANES.find(p=>p.id==='%s'),'hava')"
with sync_playwright() as p:
    b,g=open_page(p,w=393,h=659,touch=True,dpr=2,init="window.OYUNCUSUZ=1;"+OPT); E=g.evaluate; E("kaliteTick=()=>{}"); gor=lambda i:E(f"!$('{i}').hidden")
    bak('ilk acilista ad sorulur',gor('kisiS')); g.screenshot(path='df_ad.png')
    E("store.set('okul',{ilk:1})"); g.fill('#kisiAd','   '); g.tap('#kisiF button'); bak('bos ad kabul edilmez',gor('kisiS'))
    g.fill('#kisiAd',' <b>Çağrı '); g.tap('#kisiF button'); g.wait_for_timeout(300); bak('ad kaydedilir, eski kayitlar gecer',E("kisiAd()")=='bÇağrı' and not gor('kisiS') and E("store.get('okul',{}).ilk")==1)
    E("{const L=kisiler();L[0].ad='Çağrı';store.set('oyuncular',L);defBoya()}")
    ucus=lambda a,c,u:(E(UC%(a,c,u)),g.wait_for_timeout(400),E("{const q=F.to;Object.assign(F,{lat:q.lat,lon:q.lon,dist:dist(F.from,q),t:3000,landed:true,ground:true,auto:false,v:0,sink:1,paused:true});defTick();}"))
    ucus('IST','JFK','genisgovde'); r=E("defter()"); print('  ',r); bak('inis yazilir',len(r)==1 and r[0]['a']=='LTFM' and r[0]['b']=='KJFK' and r[0]['e']==1 and r[0]['d']>7.5e6)
    E("defTick();F.over=false;arrived()"); bak('iki kez yazilmaz, kartta gorunur',E("defter().length")==1 and '1. uçuş' in g.inner_text('#card')); g.screenshot(path='df_kart.png')
    E("F.ground=false;F.alt=F.gs+300;defTick();Object.assign(F,{lat:byCode.get('LGA').lat,lon:byCode.get('LGA').lon,ground:true,dist:F.dist+2e4,t:3300});defTick()"); r=E("defter()[1]"); print('  ',r); bak('yeniden kalkis ayri ucus',r and r['a']=='KJFK' and r['b']=='KLGA' and r['d']==20000 and r['s']==300)
    E("F.ground=false;F.alt=F.gs+300;defTick();goHome()"); bak('havada birakilan yazilmaz',E("defter().length")==2)
    for x in(('LTFM','LTAI','dargovde'),('CDG','LHR','isjeti'),('GRU','LIS','dev'),('IST','DXB','kargo')): ucus(*x); E('goHome()')
    bak('alti ucus',E("defter().length")==6); E("sel.plane=PLANES.find(p=>p.id==='dev');store.set('plane','dev');store.set('havayolu',{...HY,kur:true,on:true,ad:'Çınar Hava'})")
    E("closeSheets();$('home').scrollTop=0"); g.tap('#bDefter'); g.wait_for_timeout(600); t=g.inner_text('#defterS'); print('  ',t[:420].replace('\n',' | ')); bak('defter acilir',gor('defterS') and 'Çağrı' in t and '6' in t); g.screenshot(path='df_defter.png')
    E("$('defL').scrollTop=9999"); g.screenshot(path='df_alt.png'); E("$('defL').scrollTop=0")
    q=E("(()=>{const r=$('defH').getBoundingClientRect(),P=DEF.yol[4]; const q=P[P.length>>1]; return [r.left+DEF.kut.X(q[1]),r.top+DEF.kut.Y(q[0])]})()"); g.touchscreen.tap(*q); g.wait_for_timeout(300); bak('haritada cizgi secilir',E("DEF.sec")==4 and 'yeniden yap' in g.inner_text('#defS')); g.screenshot(path='df_sec.png')
    g.tap('#defD'); bak('butun dunya',E("DEF.dunya&&DEF.kut.X(-180)<=1"))
    E("window.sF=startFlight;startFlight=(a,c,P)=>{window.S=[a.icao,c&&c.icao,P.id]};0"); g.tap('#defU'); g.wait_for_timeout(300); bak('ayni ucus yeniden baslar',E("window.S")==['SBGR','LPPT','dev'] and not gor('defterS')); E("startFlight=sF;0")
    # ikinci oyuncu
    g.tap('#bDefter'); g.wait_for_timeout(500); g.tap('#defKisi'); g.wait_for_timeout(500); g.fill('#kisiAd','Çınar'); g.screenshot(path='df_kim.png'); g.tap('#kisiF button'); g.wait_for_timeout(300)
    bak('ikinci oyuncunun defteri bos',E("kisiAd()+defter().length")=='Çınar0' and E("Object.keys(store.get('okul',{})).length")==0 and E("sel.plane.id")=='dargovde' and not E("HY.on"))
    ucus('LTAI','ADB','egitim'); E("goHome();store.set('okul',{ders2:1})"); bak('kendi ucusu yazilir',E("defter().length")==1)
    E(UC%('IST','JFK','genisgovde')); g.wait_for_timeout(400); E("ucusYaz()"); g.reload(); g.wait_for_function(HZ,timeout=90000); E("kaliteTick=()=>{}")
    bak('iki oyuncu varken acilista sorulur',gor('kisiS') and g.locator('#kisiL button').count()==2); bak('devam tusu kendi ucusu',E("!$('devam').hidden"))
    g.tap('#kisiL button >> nth=0'); g.wait_for_timeout(500); bak('oyuncu degisir',E("kisiAd()+defter().length+sel.plane.id")=='Çağrı6dev' and E("$('devam').hidden") and E("HY.ad")=='Çınar Hava'); bak('dokunus alttaki tusa dusmez',not gor('defterS') and not gor('turlar') and not gor('search'))
    E("kisiGir('ÇINAR')"); bak('ayni ad ayni oyuncu',E("kisiler().length")==2 and E("defter().length")==1)
    # adı değiştir, sil
    E("defAc()"); g.wait_for_timeout(500); g.tap('#defAd'); g.fill('#defL form input','Çağrı'); g.tap('#defL form button'); bak('ayni ad verilemez',E("kisiAd()")=='Çınar'); g.fill('#defL form input','Çınar B'); g.tap('#defL form button'); bak('ad degisir',E("kisiAd()+defter().length")=='Çınar B1')
    g.tap('#defSil'); bak('silmeden once sorar',E("kisiler().length")==2); g.wait_for_timeout(200); g.tap('#defSil'); g.wait_for_timeout(300); bak('silinir, digeri kalir',E("kisiler().length")==1 and E("kisiAd()+defter().length")=='Çağrı6' and not E("Object.keys(localStorage).some(k=>k.startsWith('ufuk.k'))"))
    # tur ve okul
    E("closeSheets()"); E("turBasla(TURLAR[0].id)"); g.wait_for_function('F&&!busy&&F.tur',timeout=60000); E("F.paused=true;F.dist=5e4;turBitti();goHome()"); r=E("defter().at(-1)"); print('  ',r); bak('tur yazilir',r.get('tur')==E("TURLAR[0].id") and E("defter().length")==7)
    E("store.set('defter',[{t:1,a:'XXXX',b:null,p:'yok',d:1,s:1,y:[91,500]}]);defAc()"); g.wait_for_timeout(200); bak('bozuk kayit cokertmez',gor('defterS')); E("closeSheets();$('home').scrollTop=0")
    for w,h in((375,553),(734,343),(667,325),(844,390)):
        g.set_viewport_size({'width':w,'height':h}); E("$('home').scrollTop=0"); g.wait_for_timeout(700); g.screenshot(path=f'df_ev{w}.png')
        if w in(734,667):
            r=E("(()=>{const R=['bTur','bOkul','bDefter'].map(i=>$(i).getBoundingClientRect()),l=$('hLogo').lastElementChild.getBoundingClientRect(),a=$('home').querySelector('header .ic').getBoundingClientRect();return [l.right<=R[0].left,R[0].right<=R[1].left,R[1].right<=R[2].left,R[2].right<=a.left]})()"); print('  ',w,r); bak(f'yan {w} tuslar cakismaz',all(r))
    b.close()
print('sorunsuz',ok,*kotu)
