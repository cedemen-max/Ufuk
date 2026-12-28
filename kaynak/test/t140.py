# Dünya turu. t140.py → başlama, etap, yanlış iniş, öneriler, iki yönde tamamlama, devam, oyuncu ayrımı ("sorunsuz 22"); dt_bak.png
from harness import *
ok=0; kotu=[]; hata=[]; I=[]
def T(ad,v,x=''):
    global ok; print(ad,x,'' if v else 'SORUN',flush=True); ok+=bool(v); v or kotu.append(ad)
OPT="if(!localStorage.getItem('ufuk.opt'))localStorage.setItem('ufuk.opt',JSON.stringify({q:'1',v2:1,v3:1,snd:'0',trf:'0',yer:'0',tod:'gun',hava:'0',tel:'0',rehG:'0'}));"
IN="(c)=>{const q=c?byCode.get(c):{lat:.6,lon:-.7};Object.assign(F,{lat:q.lat,lon:q.lon,dist:dist(F.from,q),t:3000,landed:true,ground:true,auto:false,v:0,sink:1,paused:true,def:0,defY:0});defTick();F.over=false;if(c)arrived();return F.dtS}"
with sync_playwright() as p:
    b,g=open_page(p,w=393,h=659,touch=True,dpr=1,init=OPT); E=g.evaluate; g.on('pageerror',lambda e:hata.append(str(e)[:300])); g.set_default_timeout(60000)
    def cek(b=700): g.wait_for_timeout(b); g.screenshot(path='dz.png'); i=Image.open('dz.png').convert('RGB'); I.append(i.resize((int(i.width*620/i.height),620)))
    def uc(c): E("c=>dtUc(byCode.get(c))",c); g.wait_for_function("F&&!busy"); g.wait_for_timeout(200)
    T('baslamadan ana ekranda tus yok',E("$('dtDevam').hidden")); g.tap('#bTur'); g.wait_for_timeout(500); g.tap('#turT [data-m=dunya]'); cek(); T('baslangic ekrani',E("$('turlarL').querySelectorAll('[data-dt]').length")==2); T('sekmeler sigar',E("[...$('turT').children].every(b=>b.scrollWidth<=b.clientWidth+1)")); g.tap('[data-dt="1"]'); cek()
    r=E("dtOneri(dtOku()).map(q=>[q.b.iata,q.d/1e3|0,q.l|0])"); T('oneriler dogudadir',len(r)==4 and all(x[2]>0 for x in r),r)
    E("sel.mode='hava'"); g.tap('.dd'); g.wait_for_function("F&&!busy"); g.wait_for_timeout(300); T('oneri ucusu baslatir',E("F.dt&&F.from.code==='IST'&&F.to.icao")==E("dtOku().L.length===0&&F.to.icao"))
    T('havaalani disi sayilmaz','sayılmadı' in E(IN,None) and E("dtOku().L.length")==0); E("goHome()")
    uc('DXB'); r=E(IN,'DXB'); T('etap yazilir',r.startswith('1. etap') and E("dtOku().yer===byCode.get('DXB').icao&&dtOku().w>20"),r); T('kartta gorunur',E("/Dünya turu/.test($('card').textContent)&&$('cardB').firstElementChild.textContent")=='Dünya turuna dön'); T('deftere de yazilir',E("defter().length")>=1); cek(); g.tap('#cardB button'); g.wait_for_timeout(600); T('tura doner',E("!F&&!$('turlar').hidden&&!!$('dtH')")); cek()
    E("closeSheets()"); T('ana ekranda devam tusu',E("!$('dtDevam').hidden&&$('dtDevam').textContent"),E("$('dtDevam').textContent")); cek()
    E("startFlight(byCode.get('DXB'),byCode.get('SIN'),PLANES[0],'hava')"); g.wait_for_function("F&&!busy"); E(IN,'SIN'); T('baska ucus etap sayilmaz',E("dtOku().L.length")==1); E("goHome()")
    uc('SIN'); E("F.ground=false;F.alt=F.gs+2000;ucusYaz();window.__u=store.get('ucus',null);goHome();store.set('ucus',__u)"); E("devamEt()"); g.wait_for_function("F&&!busy"); g.wait_for_timeout(200); T('yarim etap surer',E("F.dt")==True); E(IN,'BKK'); T('baska yere inilirse tur oradan surer',E("dtOku().yer===byCode.get('BKK').icao")); E("goHome()")
    g.tap('#bTur'); g.wait_for_timeout(500); g.tap('[data-dt=sec]') if E("!!document.querySelector('[data-dt=sec]')") else None; E("opt.yak='0'"); g.fill('#q','Sydney'); g.wait_for_timeout(400); g.locator('#res button').first.tap(); g.wait_for_function("F&&!busy"); T('kendi sectigi yer',E("F.dt&&F.to.iata")=='SYD'); E(IN,'SYD'); E("goHome()")
    for c in ('PPT','LAX','JFK'): uc(c); E(IN,c); E("goHome()")
    r=E("dtOneri(dtOku())[0]"); T('sona dogru ev onerilir',r['ev']==1 and r['b']['iata']=='IST'); E("dtAc()"); cek(); E("closeSheets()"); uc('IST'); r=E(IN,'IST'); T('tur tamamlanir','dolaştın' in r and E("Math.round(dtOku().w)")==360 and E("!!dtOku().bit"),r); g.tap('#cardB button'); g.wait_for_timeout(600); cek(); T('devam tusu gider',E("$('dtDevam').hidden"))
    g.tap('[data-dt=yeni]'); g.tap('[data-dt="-1"]'); r=E("dtOneri(dtOku()).map(q=>q.b.iata)"); T('batiya oneriler',E("dtOneri(dtOku()).every(q=>dtDer(byCode.get('IST'),q.b)<0)"),r); E("closeSheets()"); uc('LHR'); E(IN,'LHR'); E("goHome()"); uc('IST'); E(IN,'IST'); T('geri donmek turu bitirmez',E("!dtOku().bit&&Math.abs(dtOku().w)<1")); E("goHome()")
    E("kisiGir('Baska')"); T('oyuncuya ayri',E("dtOku()===null"))
    for w,h in((734,343),(1280,760)): g.set_viewport_size({'width':w,'height':h}); E("kisiSec('');dtAc()"); cek()
    b.close()
W=Image.new('RGB',(sum(i.width+6 for i in I),620)); x=0
for i in I: W.paste(i,(x,0)); x+=i.width+6
W.save('dt_bak.png'); T('hata yok',not hata,hata); print('sorunsuz',ok,*kotu)
