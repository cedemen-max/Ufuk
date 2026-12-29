# Canlı deniz. t149.py akis → "sorunsuz N"; t149.py bak <yer> [gun|gece] [masa] → dz_<yer>.png kolajı (gerçek gemiler, arazi ve görüntü; ağ ister); t149.py tip [gun|gece] → dz_tip.png: 12 gemi çizimi yan yana
import sys,os,json,time
mod=sys.argv[1] if len(sys.argv)>1 else 'akis'; A=sys.argv[2:]; GER=mod in('bak','kiyi')
if GER: os.environ['SEHIR']='1'
else: os.environ['DENIZ']='1'
from harness import *
import harness
if GER:
    import subprocess,hashlib; O='/tmp/tur_ham/'; os.makedirs(O,exist_ok=True); T0=harness.ter; I0=harness.img
    def al(u):
        f=O+hashlib.md5(u.encode()).hexdigest()
        if not os.path.exists(f): open(f,'wb').write(subprocess.run(['curl','-sfL','--compressed','-m','12',u],capture_output=True).stdout)
        return open(f,'rb').read() or (os.remove(f) if os.path.exists(f) else None)
    harness.ter=lambda z,x,y:al(f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png') or T0(z,x,y); AIS['ag']=True
    UR=json.loads(al('https://tiles.openfreemap.org/planet'))['tiles'][0]; harness.sehir=lambda z,x,y:al(UR.replace('{z}',str(z)).replace('{x}',str(x)).replace('{y}',str(y)))
    def gor(z,x,y,r):   # uydu görüntüsü yerine araziden boyama: deniz mavi, kara yeşil-kahve
        try: d=np.asarray(Image.open(io.BytesIO(harness.ter(min(z,14),x>>max(0,z-14),y>>max(0,z-14)))).convert('RGB')).astype(float)
        except Exception: return I0(z,x,y,r)
        k=2**max(0,z-14); n=256//k if k<256 else 1; i,j=(x%k)*n,(y%k)*n; h=(d[...,0]*256+d[...,1]+d[...,2]/256-32768)[j:j+n,i:i+n]; h=np.asarray(Image.fromarray(h.astype(np.float32)).resize((256,256),Image.BILINEAR)); w=np.clip((1.2-h)/1.2,0,1)[...,None]; t=np.clip(h/300,0,1)[...,None]; gy=np.clip(np.gradient(h)[0]*2+np.gradient(h)[1]*2,-25,25)[...,None]
        c=(1-w)*(np.array([92,104,74])*(1-t)+np.array([124,112,88])*t+gy)+w*np.array([24,62,84]); o=io.BytesIO(); Image.fromarray(np.clip(c,0,255).astype(np.uint8)).save(o,'JPEG',quality=88); return o.getvalue()
    harness.img=gor
MOCK=open('mock.js').read(); ok=0; kotu=[]; hata=[]
def T(ad,v,x=''):
    global ok; print(ad,x,'' if v else 'SORUN',flush=True); ok+=bool(v); v or kotu.append(ad)
t0=time.time(); G0=(36.35,30.95)   # Antalya Körfezi'nin açığı
def gemi(i,ad,tip,L,B,dx,dy,sog,cog,yas=0,**k):   # dx, dy: G0'dan metre (doğu, kuzey)
    s=(time.time()-t0)*sog*.514444; dx+=s*math.sin(math.radians(cog)); dy+=s*math.cos(math.radians(cog))
    return {'type':'Feature','id':i,'geometry':{'type':'Point','coordinates':[G0[1]+dx/(111320*math.cos(math.radians(G0[0]))),G0[0]+dy/111320]},'properties':{'kind':'vessel','mmsi':i,'name':ad,'type':tip,'length':L,'beam':B,'cog':cog,'heading':cog,'sog':sog,'nav_status':0 if sog else 1,'position_at':time.strftime('%Y-%m-%dT%H:%M:%SZ',time.gmtime(time.time()-yas)),**k}}
FILO=lambda:[gemi(1001,'BARIS YILDIZI',70,190,30,900,2200,12,90,20,flag='TR',destination='TR AYT',eta='12-29 22:00'),gemi(1002,'DENIZ KIZI',60,62,12,-1500,1800,9,200,5,flag='TR'),gemi(1003,'SOGUK <B>DENIZ',80,240,38,2500,4200,0,40,60,flag='PA',destination='ORDER'),gemi(1004,'KUCUK',30,14,4,-600,1200,4,10),gemi(1005,'BARISTA',36,12,4,400,900,5,300),gemi(1006,'',37,13,4,-900,600,0,0)]+[gemi(1100+i,f'GEMI {i}',70+i%20,60+i*7%200,20,3000+i%7*900,-3000+i//7*900,i%3*6,i*40) for i in range(30)]
OPT="localStorage.setItem('ufuk.opt',JSON.stringify({q:'1',v2:1,v3:1,snd:'0',trf:'0',yer:'0',tod:'%s',hava:'0',tel:'0',lab:'1',gerS:'0',gerH:'0'}));"%('gece' if 'gece' in A else 'gun')
with sync_playwright() as p:
    AIS['L']=FILO
    b,g=open_page(p,w=1280 if 'masa' in A else 393,h=760 if 'masa' in A else 659,dpr=2 if mod!='akis' and 'masa' not in A else 1,touch='masa' not in A,init=OPT); g.on('pageerror',lambda e:hata.append(str(e)[:200])); g.on('console',lambda m:hata.append(m.text[:300]) if 'deniz' in m.text or 'shader' in m.text.lower() else None); g.wait_for_function("ready&&AIR.length>1000",timeout=60000); E=g.evaluate
    if not GER: E('()=>{'+MOCK+'}')
    E("kaliteTick=()=>{};W.resolutionScale=%s;0"%('.4' if mod=='akis' else '.5' if 'masa' not in A else '1'))
    HAZ=lambda s=60000:g.wait_for_function("F&&F.model&&!busy",timeout=s); KM="F.lat=%f*D2R;F.lon=%f*D2R;"%G0
    if mod=='kiyi':   # kıyıya vuran dalga: kiyi <enlem,boylam> [yön]
        la,lo=map(float,A[0].split(',')); g.set_viewport_size({'width':900,'height':700}); E("W.resolutionScale=1;0"); E("([a,b,h])=>startFlight(byCode.get('AYT'),null,PLANES.find(p=>p.id==='helikopter'),'hava',{yeni:1,gez:{ad:'Deniz',lat:a*D2R,lon:b*D2R,el:0},lat:a*D2R,lon:b*D2R,hdg:h*D2R,gs:0,alt:150,v:0,thr:.5})",[la,lo,float(A[1])]); HAZ(); E("F.auto=false;F.v=0;step=()=>{};view.idle=-1e9;view.pitch=.25;view.zoom=1;$('hud').style.opacity=0"); g.wait_for_timeout(25000); I=[]
        for _ in range(2): g.screenshot(path='tg.png'); I.append(Image.open('tg.png').convert('RGB')); g.wait_for_timeout(1500)
        W=Image.new('RGB',(1806,700)); [W.paste(m,(i*906,0)) for i,m in enumerate(I)]; W.save('dz_kiyi.png'); print(E("[F.alt,elevAt(F,11)]"),hata[:3]); b.close(); sys.exit()
    if mod=='bak':
        I=[]; yer=A[0]; E("i=>{ DNZ.yer=i; openSheet('gercekS'); kulSekme('gemi'); }",yer); g.wait_for_selector('#gercekL [data-gem]',timeout=60000); g.wait_for_timeout(800)
        def cek(t=1500): g.wait_for_timeout(t); g.screenshot(path='tg.png'); i=Image.open('tg.png').convert('RGB'); I.append(i.resize((int(i.width*900/i.height),900)))
        cek(); print([x for x in E("[...document.querySelectorAll('#gercekL [data-gem]')].slice(0,12).map(e=>e.textContent)")])
        n=next((int(a[2:]) for a in A if a.startswith('n=')),0); g.click(f'#gercekL [data-gem="{n}"]'); HAZ(); g.wait_for_function("DNZ.T&&DNZ.T.m&&DNZ.m",timeout=90000); cek(14000); print(E("[DNZ.L.length,DNZ.T.q.tip,DNZ.T.q.L,DNZ.T.z,$('gemK').innerText,!!DNZ.rota,DNZ.hata,ELEV.on,elevAt(DNZ.T,11),elevAt(DNZ.T,9),scene.globe.getHeight(C.Cartographic.fromRadians(DNZ.T.lon,DNZ.T.lat)),DNZ.T.lat*R2D,DNZ.T.lon*R2D]"))
        E("view.yaw=2.2;view.pitch=.3;0"); cek(5000); E("setView(14)"); cek(5000); E("setView(0)"); cek(9000); E("setView(3);MM.z=1;0"); cek(6000)
        W=Image.new('RGB',(sum(i.width+6 for i in I),900)); x=0
        for i in I: W.paste(i,(x,0)); x+=i.width+6
        W.save(f'dz_{yer}.png'); b.close(); sys.exit()
    E("startFlight(byCode.get('AYT'),null,PLANES.find(p=>p.id==='helikopter'),'hava',{yeni:1,gez:{ad:'Deniz',lat:%f*D2R,lon:%f*D2R,el:0},lat:%f*D2R,lon:%f*D2R,hdg:0,gs:0,alt:260,v:24,thr:.5})"%(G0*2)); HAZ()
    if mod=='kosk':
        I=[]; g.wait_for_function('DNZ.m',timeout=60000)
        for q in ({'tip':'kont','L':214},{'tip':'tanker','L':120},{'tip':'vapur','L':60},{'tip':'yelken','L':13},{'tip':'kruvaz','L':290},{'tip':'balik','L':16}):
            E("q=>{ dzAt(DNZ.T&&DNZ.T.m); DNZ.U.clear(); DNZ.yeni=1; dzSor=()=>{}; const id='t'+q.tip, u={id,ad:q.tip,lat:F.lat,lon:F.lon,v:5,y:.6,cog:.6,t:performance.now(),L:q.L,B:q.L*(DZ_KUT[q.tip]||.155),tip:q.tip,flag:'',dest:'',eta:'',near:''}; DNZ.bas=u; F.gez.gem=id; dzKur(id); dzSec(null); $('hud').style.opacity=0; setView(14); }",q); g.wait_for_function('DNZ.T.m',timeout=30000); g.wait_for_timeout(2500); g.screenshot(path='tg.png'); I.append(Image.open('tg.png').convert('RGB').resize((393,659)))
        W=Image.new('RGB',(2400,660)); [W.paste(m,(i*400,0)) for i,m in enumerate(I)]; W.save('dz_kosk.png'); print(E('JSON.stringify(DNZ.T.D.kop)'),hata[:4]); b.close(); sys.exit()
    if mod=='tip':
        g.set_viewport_size({'width':1200,'height':760}); g.wait_for_function("DNZ.m",timeout=60000); E("opt.gem='1';DNZ.sor=dzSor;dzSor=()=>{};dzOyun=()=>{};tick;0"); I=[]
        HP=[('kont',300),('kont',140),('dokme',180),('dokme',90),('tanker',230),('tanker',118),('vapur',58),('feribot',140),('kruvaz',290),('hizli',40),('balik',18),('yelken',13),('yat',16),('yat',46),('romork',30),('is',16)]; sec=[int(x) for a in A if a.startswith('i=') for x in a[2:].split(',')] or range(16); yw=next((float(a[3:]) for a in A if a.startswith('yw=')),.5)
        for q in ({'tip':HP[i][0],'L':HP[i][1],'yw':yw} for i in sec):
            E("q=>{ F.paused=true; dzAt(DNZ.T&&DNZ.T.m); DNZ.U.clear(); DNZ.yeni=1; const id='t'+q.tip, u={id,ad:q.tip,lat:F.lat,lon:F.lon,v:5,y:.6,cog:.6,t:performance.now(),L:q.L,B:q.L*(DZ_KUT[q.tip]||.155),tip:q.tip,flag:'',dest:'',eta:'',near:''}; DNZ.bas=u; F.gez.gem=id; dzKur(id); dzSec(null); $('hud').style.opacity=0; view.zoom=.62; view.yaw=q.yw; }",q); g.wait_for_function("DNZ.T.m",timeout=30000); g.wait_for_timeout(2200); sf=f'/tmp/tg{os.getpid()}.png'; g.screenshot(path=sf); I.append(Image.open(sf).convert('RGB').resize((1200,760))); print(q,E("[2,1,0].map(a=>dzCiz(DNZ.T.q,a).s.i.length/3)"))
        W=Image.new('RGB',(2406,(len(I)+1)//2*766))
        for i,m in enumerate(I): W.paste(m,(i%2*1203,i//2*766))
        W.save('dz_tip%s.png'%(sec[0] if len(sec)<16 else '')); print(hata[:4]); b.close(); sys.exit()

    # ---- akis ----
    S=lambda kod,x=None:E(kod,x) if x is not None else E(kod)
    g.wait_for_function("DNZ.m&&DNZ.L.length>5",timeout=60000); r=E("[DNZ.L.length,DNZ.m.map(x=>x.k).join(''),DNZ.L.every(q=>!q.oyun),DNZ.L.find(q=>q.id==='1003').ad,DNZ.L.find(q=>q.id==='1001').tip]"); T('gemiler gelir',r[0]>=20 and r[1]=='gki' and r[2] and '<' not in r[3],r)
    n=len(AIS['istek']); T('tek istek',n==1 and 'bbox=' in AIS['istek'][0],AIS['istek'][:3]); g.wait_for_timeout(4000); T('bekler',len(AIS['istek'])==1,len(AIS['istek']))
    g.wait_for_function("(q=>q.mx>60&&Math.abs(q.gz)<1)(DNZ.U.get('1001'))",timeout=60000)
    r=E("(()=>{ const q=DNZ.U.get('1001'), t=performance.now(), a=dzSimdi(q,t), b=dzSimdi(q,t+30000); return [dist(a,b),course(a,b)*R2D,dzYer(q,t+9e5).lon-dzYer(q,t+3e5+(q.t-t)).lon,q.gz]; })()"); T('hiziyla yurur',abs(r[0]-185)<32 and abs(r[1]-90)<3 and abs(r[2])<1e-5 and abs(r[3])<1,r)
    T('adlar yazar',g.wait_for_function("[...Array(DNZ.lab.length)].filter((_,i)=>DNZ.lab.get(i).show).length>1",timeout=9000)); r=E("(()=>{ const t=performance.now(); const L=DNZ.L.map((q,i)=>({q,x:0,y:0,vx:0,vy:0,h:0,yak:i<26?1:0})); while (L.length<170) L.push({...L[L.length%30],yak:0}); dzTopla(L); return performance.now()-t; })()"); T('170 gemi hizli kurulur',r<400,round(r))
    xy="(id=>{ const q=DNZ.U.get(id), w=C.SceneTransforms.worldToWindowCoordinates(scene,v3(dzPoz(q,performance.now()),q.L*.05)); return w?[w.x,w.y]:null; })('%s')"; E("(()=>{ const q=dzSimdi(DNZ.U.get('1001'),performance.now()); F.paused=true; const p=dest(q,Math.PI,900); F.lat=p.lat; F.lon=p.lon; F.hdg=0; view.hdg=0; })()"); g.wait_for_timeout(1500); w=E(xy%'1001'); E("durTus=()=>{$('bDevam').hidden=true};durTus();0"); g.touchscreen.tap(*w); g.wait_for_timeout(1200); r=E("[DNZ.sec,$('gemK').innerText]"); T('dokununca kart',r[0]=='1001' and 'BARIS YILDIZI' in r[1] and 'Türkiye' in r[1],r); T('liman adi',g.wait_for_function("$('gemD').textContent.includes('Cebeci')",timeout=9000)); T('gectigi yol',E("!!DNZ.rota&&$('gemY').textContent.startsWith('Sarı çizgi')")); r=E("(()=>{ const z=[...Array(9).keys()].map(i=>new Date(1e12+i*3e5).toISOString()), k=z.map((_,i)=>[i*.02,0]); return [[0,5,6,0,0,5,5,6,5],[5,5,0,0,6,6,5,0,0],[5,5,5,5,5,5,5,5,5]].map(v=>dzSefer(k,z,v).map(p=>Math.round(p[0]*50)).join('')).concat(dzSefer(k,z,null).length); })()"); T('yalniz son sefer',r==['45678','345678','012345678',9],r); T('duraklayinca istek yok',sum('bbox' in x for x in AIS['istek'])==1)
    for a,c in ((393,659),(375,553),(734,343),(667,325),(911,703)):
        g.set_viewport_size({'width':a,'height':c}); g.wait_for_timeout(500)
        for m in ('true','false'):
            E(f"F.auto={m};paintHud()"); g.wait_for_timeout(250); r=E("""()=>{ const K=$('gemK').getBoundingClientRect(), C1=[]; for (const e of document.querySelectorAll('#hud button,#stick,#thr,#mini,#inst')) { if ($('gemK').contains(e)||!e.offsetWidth||getComputedStyle(e).visibility==='hidden') continue; const r=e.getBoundingClientRect(); if (r.width&&r.left<K.right-1&&r.right>K.left+1&&r.top<K.bottom-1&&r.bottom>K.top+1) C1.push(e.id||e.textContent); } return [C1,K.left>=0&&K.right<=innerWidth&&K.bottom<=innerHeight]; }"""); T(f'kart cakismaz {a}x{c} {m}',not r[0] and r[1],r)
        g.screenshot(path=f'dz_k{a}.png')
    g.set_viewport_size({'width':393,'height':659}); E("F.auto=true;paintHud();0"); g.tap('#gemX'); T('kart kapanir',E("$('gemK').hidden&&!DNZ.sec&&!DNZ.rota"))
    E("dzSec('1002')"); g.tap('#gemH'); T('gecmeden sorar','biter' in E("$('card').innerText")); g.tap('#cardB button:last-child'); g.wait_for_function("DNZ.T&&DNZ.T.m&&F.model&&!busy",timeout=60000); g.wait_for_timeout(2500); r=E("[F.P.id,view.mode,F.gez.gem,gorSira().map(gorAd).join(),dist(F,DNZ.T),$('pT').textContent,Math.abs(DNZ.T.z)]"); T('izlerken cizgi yok',E("!DNZ.rota&&$('gemY').textContent.includes('dokun')&&!DNZ.T.yuk&&dzCiz(DNZ.T.q,2).s===DZM.T.get('vapur').s[0]")); T('gemi izlenir',r[:3]==['helikopter',13,'1002'] and r[3].startswith('Gemi,Kaptan köşkü,Helikopter') and r[4]<2500 and r[6]<1,r); g.screenshot(path='dz_iz.png')
    r=E("""async()=>{ W.useDefaultRenderLoop=false; scene.preUpdate.removeEventListener(tick); const p0=performance.now.bind(performance), b0=p0(), a={lat:DNZ.T.lat,lon:DNZ.T.lon}; DNZ.T.son=1e12; let k=0, en=0, sic=0, o={...a}; performance.now=()=>b0+k; for (let i=0;i<1200;i++) { k+=50; step(.05); dzOnce(.05); const d=dist(o,DNZ.T); if (i) sic=Math.max(sic,d); o={lat:DNZ.T.lat,lon:DNZ.T.lon}; if (i>300) en=Math.max(en,dist(F,DNZ.T)); if (i%200===0) await new Promise(r=>setTimeout(r)); } performance.now=p0; W.useDefaultRenderLoop=true; scene.preUpdate.addEventListener(tick); return [dist(a,DNZ.T),sic,en,F.ground]; }"""); T('helikopter pesinden gider',230<r[0]<330 and r[1]<.8 and r[2]<1500 and not r[3],r)
    E('DNZ.T.son=0;0'); g.wait_for_timeout(1500); n=sum('mmsi=1002' in x for x in AIS['istek']); T('izlenen gemi sorulur',1<=n<=4,n); E("setView(14)"); g.wait_for_timeout(800); r=E("[C.Cartographic.fromCartesian(scene.camera.positionWC).height,$('gemB').textContent]"); T('kaptan kosku',4<r[0]<30 and r[1]=='Helikoptere geç',r); E("setView(0)"); T('helikoptere gecis',E("(dzKart(),$('gemB').textContent)")=='Gemiye geç'); E("kayT=0;ucusYaz()"); T('yarim ucusa yazilmaz',E("!store.get('ucus',null)"))
    E("goHome()"); g.wait_for_timeout(300); T('temizlik',E("!DNZ.m&&!DNZ.T&&!DNZ.U.size&&$('gemK').hidden&&opt.tod==='gun'")); g.tap('#bGercek'); g.wait_for_timeout(500); g.tap('#gercekT [data-m=gemi]'); E("DNZ.yer='bogaz';dzListe()"); g.wait_for_function("$('gercekL').innerText.includes('Şu an')",timeout=30000); T('bos deniz','Şu an görünen gemi yok' in E("$('gercekL').innerText")); r=E("[$('gercekT').scrollWidth<=$('gercekT').clientWidth+1,...[...$('gercekT').children].map(b=>b.scrollWidth<=b.clientWidth+1)]"); T('sekmeler sigar',all(r),r); g.screenshot(path='dz_liste.png')
    g.fill('#gercekN','barış'); n=len(AIS['istek']); g.tap('#gercekF button'); g.wait_for_selector('#gercekL [data-gem]'); r=E("[...document.querySelectorAll('#gercekL [data-gem] b')].map(b=>b.textContent)"); T('adla arama',r==['BARIS YILDIZI','BARISTA'] and 'q=BARIS' in AIS['istek'][n],[r,AIS['istek'][n]]); T('atif',E("$('gercekL').innerText.includes('Open Waters AIS')&&$('settings').textContent.includes('AISHub')"))
    AIS['kod']=429; E("DNZ.onb.clear();DNZ.yer='izmir';dzListe()"); g.wait_for_timeout(900); n=len(AIS['istek']); T('cok sorulunca soyler','çok soruluyor' in E("$('gercekL').innerText")); g.tap('#gercekL [data-t]'); g.wait_for_timeout(500); T('sure dolmadan sormaz',len(AIS['istek'])==n); AIS['kod']=200; E("closeSheets();DNZ.dur=0")
    AIS['L']=lambda:[]; U="startFlight(byCode.get('AYT'),null,PLANES.find(p=>p.id==='helikopter'),'hava',{yeni:1,gez:{ad:'Deniz',lat:%f*D2R,lon:%f*D2R,el:0},lat:%f*D2R,lon:%f*D2R,hdg:0,gs:0,alt:260,v:24,thr:.5})"%(G0*2); E(U); HAZ(); g.wait_for_function("DNZ.L.length>1",timeout=60000); r=E("[...DNZ.U.values()].map(q=>[q.oyun,q.ad,elevAt(q,11)])"); T('bos denize oyun tekneleri',all(x[0] and x[1].startswith('CNR ') and (x[2] is None or x[2]<=.3) for x in r) and len(r)<=7,r[:3])
    AIS['kod']=503; E("goHome()"); E(U); HAZ(); g.wait_for_timeout(5000); T('kaynak gelmezse',E("DNZ.hata>0&&[...DNZ.U.values()].every(q=>q.oyun)")); AIS['kod']=200; E("opt.gem='0'"); g.wait_for_timeout(800); T('ayar kapatir',E("!DNZ.m&&!DNZ.U.size")); E("opt.gem='2';goHome()")
    E("sel.plane=PLANES[0];startFlight(byCode.get('IST'),byCode.get('AYT'),PLANES[0],'hava')"); HAZ(); E("F.alt=9000;0"); n=len(AIS['istek']); g.wait_for_timeout(4000); T('yuksekte sorulmaz',len(AIS['istek'])-n<=1,len(AIS['istek'])-n); E("goHome()")
    hata=[h for h in hata if not h.startswith('Failed to load') and 'deniz gemi 5' not in h and 'deniz gemi 4' not in h]; T('hata yok',not hata,hata[:3]); print('sorunsuz',ok,*kotu); b.close()
