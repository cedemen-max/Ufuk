# Safari'nin motoru (WebKit) ile canlı siteyi iPhone boyutunda dener. Yazılımla çizer: kare hızı ölçü değildir. Çıktı: cikti-ios
import os,time
from playwright.sync_api import sync_playwright
O='cikti-ios'; os.makedirs(O,exist_ok=True); URL=os.environ.get('SITE','https://cedemen-max.github.io/Ufuk/'); LOG=open(O+'/sonuc.txt','w'); kotu=0; n=0; H=[]
def yaz(*a): s=' '.join(map(str,a)); print(s,flush=True); LOG.write(s+'\n'); LOG.flush()
def T(ad,ok,x=''):
    global kotu; kotu+=not ok; yaz('tamam ' if ok else 'SORUN ',ad,x)
with sync_playwright() as p:
    b=p.webkit.launch(headless=os.environ.get('HL')=='1'); c=b.new_context(**{**p.devices['iPhone 15 Pro'],'device_scale_factor':1}); g=c.new_page(); g.set_default_timeout(150000)
    g.on('pageerror',lambda e:H.append('hata '+str(e)[:400])); g.on('console',lambda m:m.type=='error' and H.append('konsol '+m.text[:300])); g.on('crash',lambda _:H.append('SAYFA COKTU'))
    def foto(ad):
        global n; n+=1; g.screenshot(path=f'{O}/{n:02d}_{ad}.jpg',type='jpeg',quality=80,timeout=90000)
    def olc(ad): yaz('  olcu',ad,g.evaluate("JSON.stringify({ic:[innerWidth,innerHeight],tuval:[scene.canvas.clientWidth,scene.canvas.clientHeight,scene.canvas.width,scene.canvas.height],D:KOK.D,per:KOK.el&&getComputedStyle(KOK.el).perspective,el:KOK.el&&(r=>[r.left,r.top,r.width,r.height])(KOK.el.getBoundingClientRect()),saat:KOK.ins.slice(0,3).map(i=>{const r=i.c.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2,r.width].map(Math.round)}),bek:F.ok&&['oASI','oAI','oALT'].map(k=>okEkran(okKon(k)).map(Math.round)),liste:$('okulS').hidden,ust:(e=>e&&(e.id||e.tagName))(document.elementFromPoint(innerWidth/2,innerHeight/2)),vv:[visualViewport.height,visualViewport.offsetTop,scrollY]})"))
    def kart(): r=g.evaluate("['okFT','okSag','stick','thr','bEgim'].filter(t=>{const a=$('okul').getBoundingClientRect(),b=$(t).getBoundingClientRect();return b.width&&a.right>b.left+1&&b.right>a.left+1&&a.bottom>b.top+1&&b.bottom>a.top+1})"); T('kart tuslara binmez',not r,r)
    def hatalar(ad): T('hata yok: '+ad,not [x for x in H if not x.startswith('konsol')],H[:6]); H.clear()
    def adim(ad,f):
        yaz('==',ad)
        try: f()
        except Exception as e: T(ad,False,str(e)[:400]); H and yaz(H[:6])
    def ders(i): g.evaluate("i=>okBasla(i)",i); g.wait_for_function("F&&F.ok&&KOK.mhazir")
    def acilis(): g.goto(URL); yaz(g.evaluate("navigator.userAgent+' webgl2 '+!!document.createElement('canvas').getContext('webgl2')")); g.wait_for_function("ready"); g.wait_for_timeout(8000); T('ana ekran kaymadan acilir',g.evaluate("$('home').scrollTop===0")); foto('ana'); hatalar('acilis')
    def okul():
        T('ad sorulur',g.evaluate("!$('kisiS').hidden")); foto('ad'); g.fill('#kisiAd','Deneme'); g.tap('#kisiF button'); g.wait_for_timeout(600); T('ad kaydedilir',g.evaluate("kisiAd()==='Deneme'&&$('kisiS').hidden&&$('defterS').hidden"))
        g.evaluate("store.set('defter',[{t:Date.now(),a:'LTFM',b:'KJFK',p:'dev',d:8e6,s:9e3},{t:Date.now(),a:'LTFM',b:'LTAI',p:'isjeti',d:5e5,s:2e3,e:1}]);defBoya()"); g.tap('#bDefter'); g.wait_for_timeout(900); foto('defter'); T('defter',g.evaluate("!$('defterS').hidden&&$('defH').width>300")); g.tap('#defterS [data-close]'); g.wait_for_timeout(600)
        g.tap('#bOkul'); g.wait_for_timeout(700); foto('liste'); g.tap('[data-d=calistir]'); g.wait_for_function("F&&F.ok&&KOK.mhazir"); g.wait_for_timeout(8000); olc('kokpit'); T('okul acikken baska pencere yok',g.evaluate("$('turlar').hidden&&$('okulS').hidden")); foto('kokpit'); g.evaluate("okAdim(1);okBak('elek')"); g.wait_for_timeout(5000); foto('elektrik')
        q=g.evaluate("(()=>{const q=okEkran(okKon('bat')),r=gEl.getBoundingClientRect();return [q[0]+r.left,q[1]+r.top]})()"); g.touchscreen.tap(*q); g.wait_for_timeout(900); T('salter',g.evaluate("F.ok.bat===1")); hatalar('okul'); g.evaluate("goHome()")
    def inis(): ders('inis'); g.evaluate("okAdim(1)"); g.wait_for_timeout(6000); olc('inis'); kart(); foto('inis'); g.evaluate("setView(0)"); g.wait_for_timeout(5000); foto('inis_dis'); hatalar('inis'); g.evaluate("goHome()")
    def normal():
        g.evaluate("sel.plane=PLANES.find(p=>p.id==='dargovde');void startFlight(byCode.get('IST'),byCode.get('ESB'),sel.plane,'pist')"); g.wait_for_function("F&&F.model"); g.wait_for_timeout(9000); foto('ucus')
        for v,ad in [(1,'jet_kokpit'),(8,'kabin')]: g.evaluate("v=>setView(v)",v); g.wait_for_timeout(15000); olc(ad); foto(ad)
        hatalar('normal'); g.evaluate("goHome()")
    def yan(): g.set_viewport_size({'width':734,'height':343}); g.wait_for_timeout(2000); foto('yan_ana'); ders('inis'); g.evaluate("okAdim(1)"); g.wait_for_timeout(6000); olc('yan'); kart(); foto('yan_inis'); hatalar('yan')
    def tren():   # canlı trenler: gerçek saatler, oyuncunun bastığı düğmelerle
        import urllib.request
        q=urllib.request.Request('https://ufuk.edemen-claude.workers.dev/v1/ray/nl',headers={'Origin':'https://cedemen-max.github.io','User-Agent':'ray-deneme/1.0'}); veri=b''
        for k in range(4):
            try: veri=urllib.request.urlopen(q,timeout=30).read(); break
            except Exception as e: yaz('  saatler',e); time.sleep(40)
        def ray(r): r.fulfill(status=200 if veri else 503,content_type='application/json',headers={'Access-Control-Allow-Origin':'*'},body=veri)
        g.route('**/v1/ray/nl',ray); hz="F&&F.ray&&F.ray.ht===0&&"
        def gir(d): g.evaluate("openSheet('gercekS');kulSekme('ray')"); g.wait_for_selector('#gercekL '+d); g.wait_for_timeout(700); g.tap('#gercekL '+d)
        gir('[data-rh]'); g.wait_for_function(hz+"TG.H"); g.wait_for_timeout(5000); foto('tren_harita'); T('harita',g.evaluate("/tren,/.test($('near').textContent)"),g.evaluate("$('near').textContent"))
        g.tap('#bSkip'); g.wait_for_function(hz+"view.mode===16&&TG.S"); g.wait_for_timeout(9000); foto('tren_yan'); g.tap('#kulG'); g.wait_for_function(hz+"view.mode===17&&TG.IC"); g.wait_for_timeout(6000); foto('tren_ic'); g.tap('#kulG'); g.wait_for_timeout(5000); foto('tren_makinist'); T('icine binme',g.evaluate(hz+"view.mode===18")); g.evaluate("goHome()")
        gir('[data-rs]'); g.wait_for_function(hz+"view.mode===19&&TG.S"); g.wait_for_timeout(9000); foto('tren_gar'); T('istasyon',g.evaluate("!$('rayB2').hidden")); hatalar('tren'); g.evaluate("goHome()")
    for a,f in [('acilis',acilis),('okul',okul),('tren',tren),('inis',inis),('normal',normal),('yan',yan)]: adim(a,f)
    yaz('sorun sayisi',kotu); b.close()
