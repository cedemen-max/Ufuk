# Üstümden geçen uçak. t134.py akis → "sorunsuz 25"; t134.py bak → us_bak.png
from harness import *
import harness
mod=sys.argv[1] if len(sys.argv)>1 else 'akis'; ok=0; kotu=[]; hata=[]
def T(ad,v,x=''):
    global ok; print(ad,x,'' if v else 'SORUN',flush=True); ok+=bool(v); v or kotu.append(ad)
OPT="""window.ARA_SUNUCU='https://ara.test';localStorage.setItem('ufuk.opt',JSON.stringify({q:'1',v2:1,v3:1,snd:'0',trf:'2',yer:'0',tod:'gun',hava:'0',tel:'0'}));
window.KON=1;Object.defineProperty(navigator,'geolocation',{value:{getCurrentPosition:(f,h)=>setTimeout(()=>window.KON?f({coords:{latitude:52.1234,longitude:5.4321,altitude:null,accuracy:20}}):h({code:1}),200)}});
window.don=(a,b,g=0,h)=>{clearInterval(window._d);const y=()=>{const e=new Event(h===undefined?'deviceorientationabsolute':'deviceorientation');Object.assign(e,{});for(const[k,v]of Object.entries({alpha:a,beta:b,gamma:g,webkitCompassHeading:h}))Object.defineProperty(e,k,{value:v});dispatchEvent(e)};y();window._d=setInterval(y,50)};window.dur=()=>clearInterval(window._d);"""
def u(cs,la,lo,alt,yon,gs=440,tip='B738'): return {'hex':'h'+cs,'flight':cs+'  ','t':tip,'lat':la,'lon':lo,'alt_baro':alt,'gs':gs,'track':yon,'baro_rate':0,'seen_pos':1}
G=harness.GERCEK
G['uc']=[u('DEN12',52.05,5.6,36000,113), u('DEN30',52.35,5.45,34000,300,450,'A388'), u('DEN41',52.12,5.05,30000,20), u('DEN50',52.06,5.38,3000,200,180,'DH8D'), u('DEN99',52.12,6.9,20000,20)]
G['rota']={'DEN12':'EHAM-LTFM','DEN30':'LTFM-EHAM','DEN50':'EHAM-LTFM'}
with sync_playwright() as p:
    b,g=open_page(p,w=393,h=659,touch=True,dpr=2 if mod=='bak' else 1,init=OPT); E=g.evaluate; g.on('pageerror',lambda e:hata.append(str(e)[:200])); g.set_default_timeout(45000)
    def ac(): g.tap('#bGercek'); g.wait_for_timeout(500); g.tap('#bUstum'); g.wait_for_timeout(500)
    if mod=='bak':
        I=[]
        def cek(): g.wait_for_timeout(900); g.screenshot(path='tu.png'); i=Image.open('tu.png').convert('RGB'); I.append(i.resize((int(i.width*620/i.height),620)))
        g.tap('#bGercek'); g.wait_for_selector('#gercekL button'); cek(); g.tap('#bUstum'); cek(); g.tap('#ustB'); g.wait_for_selector('.ub'); cek()
        E("don(0,125)"); cek(); E("dur()"); g.wait_for_timeout(1600)
        for w,h in((375,553),(734,343),(1280,760)): g.set_viewport_size({'width':w,'height':h}); cek()
        E("closeSheets()"); g.set_viewport_size({'width':734,'height':343}); g.tap('#bGercek'); cek()
        W=Image.new('RGB',(max(sum(i.width+6 for i in I[:4]),sum(i.width+6 for i in I[4:])),1246)); x=y=0
        for k,i in enumerate(I):
            if k==4: x,y=0,626
            W.paste(i,(x,y)); x+=i.width+6
        W.save('us_bak.png')
    else:
        r=E("[[41,29],[52.3,4.8],[40.7,-74],[34,-118],[35.6,139.7],[-33.9,151.2],[-34,18.5]].map(q=>+(ustSapma(q[0]*D2R,q[1]*D2R)*R2D).toFixed(1))"); T('manyetik sapma',all(abs(a-c)<2.5 for a,c in zip(r,[6,2.5,-12.6,11.4,-7.9,12.8,-25.5])),r)
        r=E("[[0,90,0,0],[90,90,0,0],[0,135,0,0],[0,45,0,0]].map(q=>ustDurus(q[0]*D2R,q[1]*D2R,q[2]*D2R,q[3]).b.map(v=>+v.toFixed(2)))"); T('telefonun baktigi yon',r[0][1]==1 and r[1][0]==-1 and r[2][1]==.71 and r[2][2]==.71 and r[3][2]==-.71,r)
        E("window.KON=0"); ac(); T('ilk ekran',E("!$('ustG').hidden&&$('ustO').hidden")); n=len([i for i in G['istek'] if '/46' in i]); g.tap('#ustB'); g.wait_for_timeout(700); T('izin yoksa anlatir',E("/izni verilmedi/.test($('ustH').textContent)&&!$('ustB').disabled")); T('izinsiz istek yok',n==0)
        E("window.KON=1"); g.tap('#ustB'); g.wait_for_selector('#ustK h3'); g.wait_for_selector('.ub'); q=[i for i in G['istek'] if '/46' in i]; T('yer yuvarlanip sorulur',len(q)==1 and '/point/52.1/5.4/46' in q[0],q)
        T('en tepedeki secili',E("UST.sec")=='hDEN12',E("$('ustK').innerText")[:160]); T('uzaktaki yok',E("!UST.L.some(q=>q.a.ad==='DEN99')&&UST.L.length===4"))
        r=E("(()=>{const q=UST.L.find(q=>q.a.id==='hDEN12');return [q.p.d,q.p.el*R2D,q.p.az*R2D]})()"); T('uzaklik ve aci',1.2e4<r[0]<1.8e4 and 30<r[1]<45 and 100<r[2]<150,r); g.wait_for_timeout(1500); T('sensorsuz ona doner',E("Math.abs(wrap(UST.az-UST.L.find(q=>q.a.id===UST.sec).p.az))<.1"))
        g.wait_for_timeout(1200); T('acikken tekrar sorulmaz',len([i for i in G['istek'] if '/46' in i])==1)
        E("don((-UST.L.find(q=>q.a.ad==='DEN30').p.az+UST.sap)*R2D,90+UST.L.find(q=>q.a.ad==='DEN30').p.el*R2D)"); E("UST.kilit=0"); g.wait_for_function("UST.sec==='hDEN30'"); T('telefon tutulan ucak secilir',True); g.wait_for_function("/İstanbul/.test($('ustK').querySelector('h3').textContent)"); T('rota yazilir',True,E("$('ustK').querySelector('h3').textContent"))
        E("(()=>{const p=ustKonum(UST.L.find(q=>q.a.ad==='DEN30').a);don((UST.sap-p.az)*R2D,90+p.el*R2D)})()"); g.wait_for_timeout(1200); r=E("(()=>{const q=UST.L.find(q=>q.a.ad==='DEN30');return [q.s[0]-$('ustC').clientWidth/2,q.s[1]-$('ustC').clientHeight/2]})()"); T('daireyle ayni yerde',abs(r[0])<12 and abs(r[1])<12,r)
        E("don(200,90+30)"); g.wait_for_timeout(500); g.tap('.us[data-u=hDEN41]'); g.wait_for_timeout(300); T('listeden secince kilitli',E("UST.sec==='hDEN41'&&UST.kilit===1")); T('rotasi bilinmeyene binilmez',E("!$('ustK').querySelector('.ub')&&/bilinmiyor/.test($('ustK').textContent)") or not g.wait_for_function("/bilinmiyor/.test($('ustK').textContent)") is None)
        E("dur();removeEventListener('deviceorientationabsolute',ustOlay);UST.alf=null;UST.mut=0;UST.sen=0;addEventListener('deviceorientation',ustOlay);don(77,50,0,(UST.L.find(q=>q.a.ad==='DEN12').p.az-UST.sap)*R2D)"); g.wait_for_timeout(900); r=E("[wrap(UST.az+Math.PI-UST.L.find(q=>q.a.ad==='DEN12').p.az)*R2D,UST.el*R2D]"); T('iOS pusulasi',abs(abs(r[0])-180)<3 and abs(r[1]+40)<2,r)
        E("dur()"); g.wait_for_timeout(1600); T('sensor susunca surukleme',E("!ustSen()")); a=E("UST.az"); k=g.locator('#ustC').bounding_box(); g.mouse.move(k['x']+200,k['y']+100); g.mouse.down(); g.mouse.move(k['x']+100,k['y']+100,steps=4); g.mouse.up(); T('surukleyince doner',E("UST.az")!=a)
        g.wait_for_function("!!document.querySelector('.us[data-u=hDEN50]')"); g.tap('.us[data-u=hDEN50]'); g.wait_for_function("/alçakta|bilinmiyor/.test($('ustK').textContent)"); T('alcaktakine binilmez',E("!$('ustK').querySelector('.ub')"))
        E("UST.bas=-1e9;UST.son=-1e9;GER.son=-1e9"); g.wait_for_selector('#ustK [data-t]'); T('sure dolunca durur',E("UST.dur===1"))
        g.tap('#ustD'); g.wait_for_timeout(500); g.fill('#ustN','Schiphol'); g.wait_for_selector('#ustR button'); E("UST.son=GER.son=-1e9"); g.tap('#ustR button'); g.wait_for_function("UST.t>0"); T('havaalaniyla',E("/çevresi/.test($('ustY').textContent)"),E("$('ustY').textContent"))
        g.wait_for_function("!!UST.L.find(q=>q.a.ad==='DEN12')"); E("ustSec('hDEN12',1);ustKart()"); g.wait_for_selector('.ub'); g.wait_for_timeout(500); g.tap('.ub [data-b=y]'); g.wait_for_selector('#koltukS:not([hidden])'); T('yolcu olunca koltuk sorulur',E("UST.raf===0&&!UST.dinle")); g.tap('#koltukB'); g.wait_for_function("F&&F.model&&F.yol&&GZ",timeout=90000); T('ona binilir',E("F.ger.ad==='DEN12'&&F.to.code==='IST'"),E("F.ger.ad")); E("goHome()"); g.wait_for_timeout(500)
        T('hata yok',not hata,hata); print('sorunsuz',ok,*kotu)
    b.close()
