# İstediğin yere git. t148.py akis → "sorunsuz 32"; t148.py don [id,id] → her uçakla yerin çevresinde dolanma (uçak başına 1); t148.py bak → gz_bak.png (GERCEK=1 gerçek arazi ve görüntüyle, ağ ister)
import sys,os,json
if os.environ.get('GERCEK'): os.environ['SEHIR']='1'
from harness import *
import harness
if os.environ.get('GERCEK'):
    import subprocess,hashlib; O='/tmp/tur_ham/'; os.makedirs(O,exist_ok=True); T0=harness.ter
    def al(u):
        f=O+hashlib.md5(u.encode()).hexdigest()
        if not os.path.exists(f): open(f,'wb').write(subprocess.run(['curl','-sfL','--compressed','-m','12',u],capture_output=True).stdout)
        return open(f,'rb').read() or (os.remove(f) if os.path.exists(f) else None)
    harness.ter=lambda z,x,y:al(f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png') or T0(z,x,y)
MOCK=open('mock.js').read(); mod=sys.argv[1] if len(sys.argv)>1 else 'akis'; ok=0; kotu=[]; hata=[]
def T(ad,v,x=''):
    global ok; print(ad,x,'' if v else 'SORUN',flush=True); ok+=bool(v); v or kotu.append(ad)
OPT="window.ARA_SUNUCU='https://ara.test';localStorage.setItem('ufuk.opt',JSON.stringify({q:'1',v2:1,v3:1,snd:'0',trf:'0',yer:'0',tod:'gun',hava:'0',tel:'0',lab:'1'}));"
with sync_playwright() as p:
    b,g=open_page(p,w=393,h=659,dpr=2 if mod=='bak' else 1,touch=True,init=OPT); g.on('pageerror',lambda e:hata.append(str(e)[:200])); g.wait_for_function("ready&&AIR.length>1000",timeout=60000); E=g.evaluate
    if mod!='bak': E('()=>{'+MOCK+'}') if not os.environ.get('GERCEK') else 0; E("kaliteTick=()=>{};W.resolutionScale=.4;0")
    yaz=lambda s:(g.fill('#q',s),g.wait_for_timeout(900),g.wait_for_function("!GEZ.ist&&!$('res').textContent.includes('Aranıyor')",timeout=20000)); L=lambda:E("[...document.querySelectorAll('#res [data-gez] span')].map(e=>e.textContent)")
    UC=lambda:g.wait_for_function("F&&F.gez&&F.model&&!busy",timeout=60000)
    SUR="async o=>{ W.useDefaultRenderLoop=false; scene.preUpdate.removeEventListener(tick); const R={en:0,az:1e9,agl:1e9,ro:0,v:0,d:0}; for (let i=0;i<o*20;i++) { F.warp=1; step(.05); const d=dist(F,F.gez); if (i>o*8) { R.en=Math.max(R.en,d); R.az=Math.min(R.az,d); R.ro=Math.max(R.ro,Math.abs(F.roll)); } R.agl=Math.min(R.agl,F.alt-F.gs); if (i%600===0) await new Promise(r=>setTimeout(r)); } R.son=[F.ground,F.over,!!F.acil,F.alt|0,F.gez.el|0]; R.r=gezR(F.P,F.P.heli?24:Math.max(F.P.vr*1.25,Math.min(F.P.cruise*.75,88))); W.useDefaultRenderLoop=true; scene.preUpdate.addEventListener(tick); return R; }"
    if mod=='don':
        ID=E("PLANES.map(p=>p.id)"); ID=sys.argv[2].split(',') if len(sys.argv)>2 else ID
        for i in ID:
            E("i=>{ sel.plane=PLANES.find(p=>p.id===i); gezSec({ad:'Deneme',lat:%s*D2R,lon:%s*D2R}); $('fly').click(); }"%tuple(sys.argv[3].split(',') if len(sys.argv)>3 else (36.57,29.14)),i); UC(); r=E(SUR,400); T(i,not r['son'][0] and not r['son'][1] and r['agl']>90 and r['az']>r['r']*.7 and r['en']<r['r']*1.35,{k:(round(v,2) if isinstance(v,float) else v) for k,v in r.items()}); E("goHome()")
    elif mod=='akis':
        n0=len(VIKI['istek']); g.tap('#bGez'); g.wait_for_function("REH.v||1"); g.wait_for_timeout(900); T('ekran acilir',E("!$('search').hidden&&field==='gez'") and '\n'.join(E("[...document.querySelectorAll('.gzT button')].map(b=>b.textContent)"))=='Haritadan seç\nBulunduğum yer')
        yaz('uluda'); l=L(); T('listeden bulur',any('Uludağ' in x and 'Türkiye' in x for x in l),l); T('Wikidata bir kez sorulur',len(VIKI['istek'])-n0==1,len(VIKI['istek'])-n0)
        for s in ('ceb','cebe','cebec','cebeci'): g.fill('#q',s); g.wait_for_timeout(120)
        yaz('cebeci'); l=L(); T('koy bulunur, tam ad once',len(l)==3 and l[0].startswith('CebeciKandıra') and '<b>' in l[2],l); T('yazarken istek yigmaz',3<=len(VIKI['istek'])-n0<=5,len(VIKI['istek'])-n0); n1=len(VIKI['istek']); g.screenshot(path='gz_ara.png')
        yaz('cebecí'); T('ayni ad yeniden sorulmaz',len(VIKI['istek'])==n1); yaz('zzqqx'); T('bulunamayinca soyler','bulunamadı' in E("$('res').textContent")); yaz('hata'); t=E("$('res').textContent"); n=len(VIKI['istek']); yaz('hata2'); T('hata olunca bekler','Arama' in t and len(VIKI['istek'])==n,t[:70]); E("GEZ.dur=0")
        yaz('36,57 29,14'); T('koordinat',L()[0].startswith('Seçtiğin nokta'),L()); yaz('cebeci'); g.tap('#res [data-gez="0"]'); g.wait_for_timeout(600); r=E("[$('bFrom').innerText,sel.to,$('homeInfo').textContent,$('home').classList.contains('gez'),$('bYolcu').offsetHeight,$('bYakit').hidden,labs.get(0).text]"); T('ana ekranda secili',r[0].endswith('Cebeci') and r[1]==None and 'Cebeci üstünde' in r[2] and r[3:]==[True,0,True,'Cebeci'],r); g.screenshot(path='gz_ev.png')
        g.tap('#fly'); UC(); r=E("[dist(F,F.gez),F.auto,F.ground,F.alt-F.gs,$('pF').textContent,gezR(F.P,F.v),F.to]"); T('ustunde baslar',r[0]<r[5]*1.3 and r[1] and not r[2] and 300<r[3]<1700 and r[4]=='Cebeci' and r[6]==None,r)
        g.wait_for_timeout(1500); r=E(SUR,200); T('cevresinde doner',r['en']<r['r']*1.35 and r['az']>r['r']*.7,r); E("view.idle=9;0"); g.wait_for_timeout(4000); T('kamera yere bakar',E("view.yaw")<-.5,E("view.yaw")); T('yerin adi yazar',E("nearT=0,1") and (g.wait_for_timeout(1500) or E("[...Array(labs.length)].some((_,i)=>labs.get(i).text==='Cebeci')")))
        E("setAuto(false)"); T('kumanda alinir',not E("F.auto")); E("(()=>{ const q=dest(F.gez,1,30000); F.lat=q.lat; F.lon=q.lon; setAuto(true); })()"); r=E(SUR,700); T('otopilot geri doner',E("dist(F,F.gez)")<r['r']*1.4,E("dist(F,F.gez)"))
        E("kayT=0;ucusYaz()"); T('yarim ucus kaydi',E("ucusOku().gez.ad")=='Cebeci'); g.tap('#bMenu'); g.wait_for_timeout(300); l=E("[...$('cardB').children].map(b=>b.textContent)"); T('molada havaalani',any('havaalanına in' in x for x in l),l); E("[...$('cardB').children].find(b=>/havaalanına in/.test(b.textContent)).click()"); g.wait_for_timeout(900); T('inise gider',E("!!F.to&&F.auto&&F.phase==='nav'&&!!F.plan"),E("F.to.code"))
        E("(()=>{ const u=store.get('ucus'); goHome(); u.to=null; store.set('ucus',u); devamBoya(); })()"); T('devam tusu','Cebeci' in E("$('devam').textContent"),E("$('devam').textContent")); g.tap('#devam'); UC(); T('devam eder',E("F.gez.ad==='Cebeci'&&F.auto")); E("goHome()")
        g.tap('#bGez'); g.wait_for_timeout(500); T('son yerler',L()[:1] and L()[0].startswith('Cebeci'),L()); g.tap('[data-gez=harita]'); g.wait_for_timeout(500); T('harita kipi',E("GEZ.sec===1&&$('search').hidden") and 'dokun' in E("$('homeInfo').textContent"))
        E("home.tlat=home.lat=38.67*D2R;home.tlon=home.lon=34.84*D2R;home.r=home.tr=1.2e6;home.spin=false;0"); g.wait_for_timeout(1500); xy=E("(()=>{ const p=C.SceneTransforms.worldToWindowCoordinates(scene,v3({lat:38.64*D2R,lon:34.83*D2R},0)), r=gEl.getBoundingClientRect(); return [p.x+r.left,p.y+r.top]; })()"); g.touchscreen.tap(*xy); g.wait_for_timeout(500); r=E("[GEZ.n&&GEZ.n.ad,GEZ.n&&dist(GEZ.n,{lat:38.64*D2R,lon:34.83*D2R}),GEZ.sec]"); T('haritaya dokunma',r[0] and r[1]<9000 and r[2]==0,r)
        E("sel.to=byCode.get('ASR');sel.plane=PLANES[0];paintHome();homeMarks()"); T('varisla','km' in E("$('homeInfo').textContent"),E("$('homeInfo').textContent")); g.tap('#fly'); UC(); r=E("[F.to.code,Math.abs(wrap(F.hdg-course(F,F.to))),F.total]"); T('varisa ucar',r[0]=='ASR' and r[1]<.1 and r[2]>3e4,r); r=E("async()=>{ W.useDefaultRenderLoop=false; scene.preUpdate.removeEventListener(tick); F.paused=false; for (let i=0;i<60000&&!F.landed;i++) { step(.05); if (i%600===0) await new Promise(r=>setTimeout(r)); } W.useDefaultRenderLoop=true; scene.preUpdate.addEventListener(tick); return [F.landed,dist(F,F.to)]; }"); T('iner',r[0] and r[1]<4000,r); E("goHome()")
        g.tap('#swap'); T('secim kalkar',E("!GEZ.n&&!$('home').classList.contains('gez')&&$('bYolcu').offsetHeight>0"),E("$('bFrom').innerText"))
        g.tap('#bFrom'); g.fill('#q','cebeci'); g.wait_for_timeout(400); T('havaalani aramasindan gecis',E("!!document.querySelector('[data-gez=ara]')")); g.tap('[data-gez=ara]'); g.wait_for_timeout(300); T('yere gecer',E("field==='gez'&&$('q').value==='cebeci'") and L()[0].startswith('Cebeci'))
        E("closeSheets();gezSec({ad:'X',lat:.6,lon:.5});startFlight(byCode.get('IST'),byCode.get('AYT'),PLANES[0],'pist')"); g.wait_for_function("F&&F.model&&!F.gez",timeout=60000); T('oteki ucusta secim silinir',E("!GEZ.n&&F.from.code==='IST'")); E("goHome()")
    elif mod=='bak':
        I=[]
        def cek(w,h,t=1500): g.set_viewport_size({'width':w,'height':h}); g.wait_for_timeout(t); g.screenshot(path='tg.png'); i=Image.open('tg.png').convert('RGB'); I.append(i.resize((int(i.width*900/i.height),900)))
        cek(393,659); cek(375,553); cek(734,343); cek(667,325); E("$('bGez').click()"); cek(393,659); g.fill('#q','cebeci'); cek(393,659); g.fill('#q','36.57 29.14'); g.wait_for_timeout(300); E("gezSec({ad:'Ölüdeniz',alt:'',lat:36.5495*D2R,lon:29.1150*D2R},1)"); cek(393,659,3000)
        for w,h,i in ((393,659,'dargovde'),(393,659,'egitim'),(734,343,'helikopter'),(1280,760,'deniz')): E("i=>{ if (F) goHome(); sel.plane=PLANES.find(p=>p.id===i); paintHome(); $('fly').click(); }",i); UC(); E("view.idle=9;0"); cek(w,h,9000)
        W=Image.new('RGB',(4400,2720)); x=y=0
        for i in I:
            if x+i.width>4400: x=0; y+=906
            W.paste(i,(x,y)); x+=i.width+6
        W.save('gz_bak.png'); b.close(); sys.exit()
    T('hata yok',not hata,hata[:3]); print('sorunsuz',ok,*kotu); b.close()
