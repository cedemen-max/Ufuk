# Yolcu olarak uçma. t133.py son → kısa uçuş baştan sona ve canlı uçuş, "sorunsuz 8"; t133.py akis → "sorunsuz 27"; t133.py bak [uçak] → yl_<uçak>.png; t133.py ekran → yl_ekran.png
from harness import *
mod=sys.argv[1] if len(sys.argv)>1 else 'akis'; ID=sys.argv[2] if len(sys.argv)>2 else 'dargovde'; ok=0; kotu=[]; hata=[]
def T(ad,v,x=''):
    global ok; print(ad,x,'' if v else 'SORUN',flush=True); ok+=bool(v); v or kotu.append(ad)
OPT="localStorage.setItem('ufuk.opt',JSON.stringify({q:'1',v2:1,v3:1,snd:'0',trf:'0',yer:'0',tod:'%s',hava:'0',tel:'tr'}));"%('gece' if 'gece' in sys.argv else 'gun')
with sync_playwright() as p:
    b,g=open_page(p,w=393,h=659,touch=True,dpr=2 if mod=='ekran' else 1,init=OPT); E=g.evaluate; g.on('pageerror',lambda e:hata.append(str(e)[:300])); g.set_default_timeout(60000)
    def sec(i,r,s): g.wait_for_timeout(500); g.tap(f'#koltukL [data-i="{i}"][data-r="{r}"][data-s="{s}"]')
    def bin(): g.wait_for_timeout(500); g.tap('#koltukB')
    def hazir(): g.wait_for_function("F&&F.yol&&KB.hazir&&!$('perde').classList.contains('on')")
    def kol(I,ad):
        n=len(I); h=max(i.height for i in I); W=Image.new('RGB',(sum(i.width+6 for i in I),h)); x=0
        for i in I: W.paste(i,(x,0)); x+=i.width+6
        W.save(ad)
    def cek(H=620): E("$('bDevam').style.display='none'"); g.wait_for_timeout(700); g.screenshot(path=f'ty_{mod}{ID}.png'); i=Image.open(f'ty_{mod}{ID}.png').convert('RGB'); return i.resize((int(i.width*H/i.height),H))
    HAVA="F.alt=F.plan?9500:9000;F.phase='nav';F.left=9e5;F.gNow=0;F.paused=true;view.idle=-1e9;yolYer()"
    if mod=='bak':
        E(f"sel.plane=PLANES.find(p=>p.id==='{ID}');sel.from=byCode.get('IST');sel.to=byCode.get('FRA');sel.mode='hava';paintHome()"); I=[]
        g.tap('#bYolcu'); bin(); hazir(); K=E("YOL_PL[F.P.id].flatMap((k,i)=>[...new Set([0,k.n>>1,k.n-1])].map(r=>[i,r,k.k==='1'?1:r%2?-1:1]))")
        for q in K:
            E(f"(()=>{{Object.assign(F.yol,yolKoltuk(F.P,{{i:{q[0]},r:{q[1]},s:{q[2]}}}));yolYer();if(KB.id!==kbId())kbSil();view.yaw=0;{HAVA}}})()"); g.wait_for_function("KB.hazir&&KB.id===kbId()"); i=cek(); ImageDraw=__import__('PIL.ImageDraw',fromlist=['x']); ImageDraw.Draw(i).text((8,150),E("F.yol.ad+' '+kbId()"),fill=(255,0,0)); I.append(i)
        kol(I,f'yl_{ID}.png')
    elif mod=='ekran':
        I=[cek()]; g.tap('#bYolcu'); I.append(cek()); bin(); g.wait_for_function("F&&F.yol&&F.yol.bt>1.4"); E("F.paused=true"); I.append(cek()); E("F.paused=false"); g.wait_for_function("F.yol.bt>4.9"); E("F.paused=true"); I.append(cek()); E("F.paused=false"); g.wait_for_function("F.yol.bt>=6.4"); I.append(cek())
        g.wait_for_timeout(200); E(HAVA+";F.ground=false;F.yol.kemer=false;$('kemer').hidden=true;$('bIkram').disabled=false;$('bIkram').lastElementChild.textContent='iste';F.t=99"); g.tap('#bIkram'); I.append(cek()); g.tap('#ikram [data-k=cay]'); E("yolVer('simit')"); g.tap('#tepsi [data-c=i]'); g.tap('#tepsi [data-c=y]'); I.append(cek()); kol(I,'yl_ekran1.png'); I=[]
        for w,h in((375,553),(734,343),(667,325),(1280,760)): g.set_viewport_size({'width':w,'height':h}); I.append(cek(460)); g.tap('#bIkram'); I.append(cek(460)); g.tap('#bIkram')
        kol(I,'yl_ekran2.png'); E("goHome()"); I=[]
        for w,h in((375,553),(734,343),(667,325),(1280,760)): g.set_viewport_size({'width':w,'height':h}); I.append(cek(460)); g.tap('#bYolcu'); I.append(cek(460)); g.tap('#koltukS [data-close]'); g.tap('#bGercek'); I.append(cek(460)); g.tap('#gercekS [data-close]')
        kol(I,'yl_ekran3.png')
    elif mod=='son':
        E("sel.mode='hava';sel.from=byCode.get('IST');sel.to=byCode.get('AYT');sel.plane=PLANES[0];paintHome()"); g.tap('#bYolcu'); bin(); hazir(); T('havada baslar',E("!yolBin()&&gorAd(view.mode)==='Koltuğum'")); g.wait_for_function("F.plan&&!$('bSkip').hidden"); g.tap('#bSkip'); g.wait_for_timeout(1200); E("setWarp(5)"); g.wait_for_function("F.phase==='final'",timeout=120000); T('son yaklasmada kemer, pas tusu yok',E("F.yol.kemer&&!$('bSkip').textContent.includes('Pas')"))
        E("const _s=setInterval(()=>{if(!F||F.over)return clearInterval(_s);for(let i=0;i<150&&!F.over;i++){if(i%5===0)F.gNow=groundAt(F);step(.04)}},60)"); g.wait_for_function("F.over",timeout=150000); T('varis karti',E("$('card').textContent.includes('hoş geldin')&&!F.crash&&F.auto")); T('yarim ucus silindi',E("!store.get('ucus',null)")); E("goHome()")
        a={'id':'h1','ad':'DEN12','tip':'B738','lat':52*3.14159265/180,'lon':5.6*3.14159265/180,'h':11000,'v':230,'y':1.97,'vs':0}
        E("a=>{a.t=performance.now();const A=byCode.get('AMS'),B=byCode.get('IST');opt.gerY='1';window.Q=[gerSatir(a,[A,B,dist(a,B),dist(A,B)],null)];GER.L=Q;$('gercekL').innerHTML='<button data-i=\"0\">x</button>';KUL.mod='hava';openSheet('gercekS');$('gercekL').firstChild.click()}",a); T('canli ucusta koltuk sorulur',E("!$('koltukS').hidden&&!F")); bin(); hazir(); T('canli ucus yolcu olarak',E("F.ger.ad==='DEN12'&&gzAcik()&&F.yol.ad!==''&&view.mode===2"),E("[F.ger.ad,gzAcik(),F.yol.ad]")); E("goHome();opt.gerY='0'"); T('ana ekran',E("!$('home').hidden"))
        T('hata yok',not hata,hata); print('sorunsuz',ok,*kotu)
    else:
        E("sel.mode='park';sel.from=byCode.get('IST');sel.to=byCode.get('AYT');sel.plane=PLANES[0];paintHome()"); g.tap('#bYolcu'); T('koltuk ekrani',E("!$('koltukS').hidden")); sec(1,6,-1); T('koltuk secilir',E("$('koltukO').textContent.startsWith('23F')&&document.querySelectorAll('#koltukL [aria-pressed=true]').length===1"),E("$('koltukO').textContent")); bin(); hazir()
        r=E("[view.mode,F.auto,F.yol.ad,F.yol.s,yolBin(),kbId(),F.v]"); T('ucaga biner',r[:4]==[2,True,'23F',-1] and r[4] and r[5]=='dargovde' and r[6]==0,r); y=E("[F.ps,F.phase]"); g.wait_for_function("!yolBin()"); T('binerken ucak bekler',E("F.v<3"),y); r=E("(()=>{const q=kbGoz(0);return [q.g[0],q.ya]})()"); T('sag cam kenari',r[0]<-1.3 and r[1]>1,r)
        T('kumanda tuslari yok',E("['bAuto','stick','thr','bTeker','bEgim'].every(i=>!$(i).offsetWidth)&&$('bIkram').offsetWidth>0")); g.keyboard.press('ArrowLeft'); g.keyboard.press('KeyP'); T('klavye kumandayi almaz',E("F.auto")); T('kemer yanik',E("!$('kemer').hidden&&$('bIkram').disabled"))
        E("F.phase='taksi';F.next='roll';F.path=null;F.hold=1e9"); g.wait_for_function("TEL.f.has('hosgeldin')&&F.yol.f.has('guvenlik')",timeout=90000); T('guvenlik anonsu',True); T('gorunumler',E("gorSira().map(gorAd)")==['Koltuğum','Koridor','Dışarıdan','Kuşbakışı'])
        E("F.hold=0;F.ground=false;F.phase='nav';F.path=null;F.lat=39.2*D2R;F.lon=29.7*D2R;F.alt=F.plan.cruise;F.v=220;F.gam=0;TEL.q=[];telGizle();F.total=1e6;F.plan.D=9e3"); g.wait_for_function("!F.yol.kemer"); T('seyirde kemer soner',E("$('kemer').hidden&&!$('bIkram').disabled")); g.wait_for_function("F.yol.f.has('ikram')",timeout=60000); T('ikram duyurulur',E("$('bIkram').classList.contains('yeni')"))
        g.tap('#bIkram'); g.wait_for_timeout(400); T('sekiz ikram',E("$('ikram').querySelectorAll('button').length")==8); g.tap('#ikram [data-k=cay]'); g.wait_for_timeout(300); g.tap('#bIkram'); g.wait_for_timeout(300); g.tap('#ikram [data-k=kek]'); T('tepside ikisi',E("[...$('tepsi').children].map(q=>q.dataset.k)")==['cay','kek'])
        for c,n in(('i',5),('y',4)):
            for _ in range(n): g.wait_for_timeout(120); g.tap(f'#tepsi [data-c={c}]')
        g.wait_for_function("$('tepsi').hidden"); T('bitince toplanir',True); E("yolVer('su');RZ.tb=.6;rzTick=()=>{}"); g.wait_for_function("F.yol.kemer"); T('turbulansta kemer, tepsi kalkar',E("$('tepsi').hidden&&!$('kemer').hidden")); E("RZ.tb=0")
        E("F.paused=false;ucusYaz()"); T('kayitta koltuk',E("store.get('ucus').yol")=={'i':1,'r':6,'s':-1}); g.tap('#bMenu'); g.wait_for_timeout(300); T('mola secenekleri',E("[...$('cardB').children].map(e=>e.textContent)")==['Uçuşa dön','Ayarlar','Koltuk değiştir','Pilot koltuğuna geç','Uçuşu bitir'] or 'Koltuk değiştir' in E("$('cardB').textContent"),E("$('cardB').textContent"))
        g.tap('#cardB button:has-text("Koltuk değiştir")'); sec(0,1,1); bin(); g.wait_for_function("F.yol.ad==='2A'&&KB.hazir&&KB.id==='dargovde_biz'&&!F.paused"); T('koltuk degisir',True)
        E("opt.tod='gece';NIGHT.t=0"); g.wait_for_function("F.yol.l<.7&&!$('bOkuma').hidden"); T('gece isik kisilir',True,E("F.yol.l")); g.tap('#bOkuma'); g.wait_for_function("F.yol.l>.9"); T('okuma isigi',True)
        E("yolPilot()"); g.wait_for_timeout(500); T('pilot koltugu',E("!F.yol&&!$('hud').classList.contains('yolcu')&&view.mode===5&&$('bAuto').offsetWidth>0")); E("ucusYaz&&0;goHome()"); T('ana ekran temiz',E("$('tepsi').hidden&&$('kemer').hidden&&!$('hud').classList.contains('yolcu')"))
        E("store.set('ucus',{t:Date.now(),from:'LTFM',to:'LTAI',plane:'genisgovde',lat:.68,lon:.52,hdg:2.4,alt:8000,gs:900,v:220,thr:.6,sure:900,dist:1e5,total:5e5,maxAlt:8000,yol:{i:1,r:2,s:1}});devamBoya()"); g.tap('#devam'); hazir(); T('devam edince ayni koltuk',E("F.yol.ad==='20A'&&!yolBin()&&kbId()==='genisgovde_eko'"),E("F.yol.ad")); E("goHome();sel.plane=PLANES.find(p=>p.id==='planor');sel.mode='hava';paintHome()"); g.wait_for_timeout(300); g.tap('#bYolcu'); hazir(); T('kucuk ucakta misafir koltugu',E("view.mode===2&&F.yol.ad===''"))
        E("goHome();store.get('ucus');sel.plane=PLANES[0];sel.mode='hava';paintHome()"); g.wait_for_timeout(300); g.tap('#fly'); g.wait_for_function("F&&F.model"); T('pilot ucusu eskisi gibi',E("!F.yol&&view.mode===0&&$('bIkram').offsetWidth===0")); T('hata yok',not hata,hata); print('sorunsuz',ok,*kotu)
    b.close()
