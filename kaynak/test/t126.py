# Gerçek uçuşu devralma. t126.py akis → "sorunsuz 29"; t126.py bak → gr_bak.png (VERI=<avioadsb yanıtı.json> ile gerçek uçaklar ve rotalar, ağ ister)
from harness import *
import harness
mod=sys.argv[1] if len(sys.argv)>1 else 'akis'; ok=0; kotu=[]; hata=[]
def T(ad,v,x=''):
    global ok; print(ad,x,'' if v else 'SORUN',flush=True); ok+=bool(v); v or kotu.append(ad)
OPT="localStorage.setItem('ufuk.opt',JSON.stringify({q:'1',v2:1,v3:1,snd:'0',trf:'2',yer:'0',tod:'gun',hava:'0',tel:'0'}));"
def u(cs,t,la,lo,alt,gs,yon,vs=0): return {'hex':'h'+cs,'flight':cs+'  ','t':t,'lat':la,'lon':lo,'alt_baro':alt,'gs':gs,'track':yon,'baro_rate':vs,'seen_pos':2}
G=harness.GERCEK
G['uc']=[u('DEN12A','B738',52.0,5.6,36000,450,113),        # AMS > IST yolunda
 u('DEN77','B77W',52.4,3.0,38000,480,262),                  # FRA > JFK
 u('DEN30','A388',51.8,6.0,30000,440,125,1800),             # AMS > DXB tırmanıyor
 u('BUY4X','A20N',51.6,4.6,34000,440,215),                  # büyük şirket: dosyası parçalı, AMS > MAD
 u('GEC8160','B77L',51.0,7.2,33000,470,290),                # kargo, FRA > ORD
 u('DEN99','B738',52.0,5.0,35000,440,293),                  # rota listesi yanlış: uçak rotadan çok uzak
 u('DEN40','B738',52.0,5.6,35000,440,290),                  # ters yöne gidiyor
 u('DEN50','B738',52.2,4.9,3000,180,90),                    # çok alçak
 u('PHABC','C172',52.1,5.1,9000,110,90), u('DEN61','B738',52.3,5.3,36000,450,90)]   # özel uçak; rotası bilinmeyen
G['rota']={'DEN12A':'EHAM-LTFM','DEN77':'EDDF-KJFK','DEN30':'EHAM-OMDB','BUY4X':'EHAM-LEMD','GEC8160':'EDDF-KORD','DEN99':'LTAC-LTAI','DEN40':'EHAM-LTFM','DEN50':'EHAM-LTFM'}
if os.environ.get('VERI'): G['uc']=json.load(open(os.environ['VERI']))['ac']; G['ag']=True
with sync_playwright() as p:
    b,g=open_page(p,w=393,h=659,touch=True,dpr=2 if mod=='bak' else 1,init=OPT); E=g.evaluate; g.on('pageerror',lambda e:hata.append(str(e)[:200])); g.set_default_timeout(45000)
    bekle=lambda:g.wait_for_function("document.querySelector('#gercekL button')||/bulunamadı|görmüyor|gelmedi|doldu/.test($('gercekL').textContent)")
    if mod=='bak':
        I=[]
        def cek(): 
            g.wait_for_timeout(700); g.screenshot(path='tg.png'); i=Image.open('tg.png').convert('RGB'); I.append(i.resize((int(i.width*620/i.height),620)))
        for w,h in((393,659),(734,343)): g.set_viewport_size({'width':w,'height':h}); cek()
        g.set_viewport_size({'width':393,'height':659}); g.tap('#bGercek'); bekle(); print(E("GER.L.length+' ucak'"),'dosya',len(G['dosya'])); cek(); g.set_viewport_size({'width':734,'height':343}); cek(); g.set_viewport_size({'width':1280,'height':760}); cek(); g.set_viewport_size({'width':393,'height':659})
        g.wait_for_timeout(500); E("gerBasla(GER.L[0])"); g.wait_for_function("F&&F.model"); g.wait_for_timeout(2500); cek()
        W=Image.new('RGB',(2800,1246)); x=y=0
        for i in I:
            if x+i.width>2800: x=0; y+=626
            W.paste(i,(x,y)); x+=i.width+6
        W.save('gr_bak.png')
    else:
        G['istek'].clear(); T('acilista istek yok',not G['istek']); g.tap('#bGercek'); bekle(); L=E("GER.L.map(q=>[q.a.ad,q.A.code,q.B.code,q.P.id])"); D={q[0]:q[1:] for q in L}
        T('uygunlar listede',set(D)=={'DEN12A','DEN77','DEN30','BUY4X','GEC8160'},L); T('Turkiye once',L[0][0]=='DEN12A'); T('ters yon ve yanlis rota elenir','DEN40' not in D and 'DEN99' not in D); T('ucak tipleri',D['DEN30'][2]=='dev' and D['DEN77'][2]=='genisgovde' and D['GEC8160'][2]=='kargo' and D['DEN12A'][2]=='dargovde')
        T('parcali dosya','BUY-all' in G['dosya'] and 'BUY-4' in G['dosya']); T('tek istek',len(G['istek'])==1,G['istek']); T('yazi',E("/AMS → IST[\\s\\S]*kaldı/.test($('gercekL').innerText)"),E("$('gercekL').innerText.slice(0,150).replace(/\\n/g,' | ')"))
        E("GER.son=performance.now();0"); g.tap('#gercekY [data-y=LHR]'); g.wait_for_timeout(300); g.tap('#gercekY [data-y=AMS]'); bekle(); g.wait_for_timeout(300); T('eski bolge saklanir',len(G['istek'])==1)
        T('kapali ekranda istek yok',E("$('gercekS').hidden=true,gerAl('LHR').then(o=>o===null)") and len(G['istek'])==1); E("$('gercekS').hidden=false")
        g.wait_for_timeout(500); g.tap('#gercekL [data-i="0"]'); g.wait_for_function("F&&F.model"); r=E("({c:F.ger.ad,f:F.from.code,t:F.to.code,p:F.P.id,alt:F.alt,d:dist(F,{lat:52*D2R,lon:5.6*D2R}),v:F.v,auto:F.auto,hdg:F.hdg*R2D,left:dist(F,F.to),tot:F.total})")
        T('oldugu yerden baslar',r['c']=='DEN12A' and r['f']=='AMS' and r['t']=='IST' and abs(r['alt']-10973)<250 and r['d']<25e3 and r['auto'] and 200<r['v']<250,r); T('ilerleme gercek',.02<1-r['left']/r['tot']<.2)
        T('irtifa korunur',E("Math.abs(F.plan.cruise-10973)<350"),E("F.plan.cruise")); T('kendi gercegi cizilmez',E("RDR.trf.length>5&&!RDR.trf.some(a=>a.id==='hDEN12A')")); g.wait_for_timeout(1500); T('trafik icin ek istek yok',len(G['istek'])==1,len(G['istek'])); T('baslangic yazisi',E("$('toast').textContent.includes('DEN12A')"))
        E("ucusYaz()"); T('yarim ucusta saklanir',E("ucusOku().ger.ad==='DEN12A'")); 
        r=E("""()=>{ gzBirak(); W.useDefaultRenderLoop=false; scene.preUpdate.removeEventListener(tick); for (let i=0;i<20*600;i++) step(.05); return [F.alt,F.phase,wrap(course(F,F.to)-F.hdg),dist(F,F.to)]; }"""); T('otopilot rotada',abs(r[0]-10973)<500 and r[1]=='nav' and abs(r[2])<.2,r)
        r=E("""async()=>{ await apInfo(F.to); apGround(info(F.to)); const q=dest(F.to,course(F.to,F),6e4); Object.assign(F,{lat:q.lat,lon:q.lon,alt:4000}); setPlan(); let k=0; for (;k<60000&&!F.over;k++) { const g=flatAt(F,0,true); F.gNow=g!==undefined?g:11; step(.05); } return [!!F.landed,!!F.crash,dist(F,F.to),F.phase]; }"""); T('varisa iner',r[0] and not r[1] and r[2]<4000,r)
        E("()=>{ scene.preUpdate.addEventListener(tick); W.useDefaultRenderLoop=true; goHome(); }"); T('ana ekran',E("!F&&$('hud').hidden"))
        G['uc']='hak'; E("GER.onb.clear();GER.son=UCK.av=-1e9;GER.yer='AMS'"); g.tap('#bGercek'); g.wait_for_function("/doldu/.test($('gercekL').textContent)"); T('hak dolunca yazar',E("!!document.querySelector('#gercekL .gy')")); n=len(G['istek']); g.wait_for_timeout(500); g.tap('#gercekL .gy'); g.wait_for_timeout(600); T('hak doluyken istek yok',len(G['istek'])==n)
        G['uc']=[]; E("RDR.dur=0;GER.son=UCK.av=-1e9"); g.tap('#gercekL .gy'); g.wait_for_function("/görmüyor/.test($('gercekL').textContent)"); T('bos bolge',True)
        E("GER.son=performance.now()"); g.tap('#gercekY [data-y=DXB]'); g.wait_for_timeout(1500); T('hizli istek bekletilir',not any('/25.2' in x for x in G['istek'])); g.keyboard.press('Escape'); g.wait_for_timeout(200); T('Esc kapatir',E("$('gercekS').hidden"))
        g.set_viewport_size({'width':734,'height':343}); g.wait_for_timeout(300); T('yan ekranda tuslar cakismaz',E("""()=>{ const A=[...document.querySelectorAll('.at3 .at,#home header .ic,#hLogo svg')].filter(e=>e.getBoundingClientRect().width).map(e=>e.getBoundingClientRect()); return A.every((a,i)=>A.every((b,j)=>j<=i||a.right<=b.left+1||b.right<=a.left+1||a.bottom<=b.top+1||b.bottom<=a.top+1)); }"""))
        r=E("()=>{ const L=byCode.get('LHR'), k=(la,lo,h,v,y)=>gzSure({lat:la*D2R,lon:lo*D2R,v,alt:h,hdg:y*D2R},L,Math.PI*1.5)/60; return [k(51.77,-.8,2976,149.7,109),k(51.47,-.17,1000,85,270),k(51.47,9,11000,240,270)]; }"); T('kalan sure: dolanan, duz giren, uzaktaki',10<r[0]<14 and 3<r[1]<5.5 and 46<r[2]<62,r)
        T('sure yazisi',E("eta(3599)==='1 sa 0 dk'&&eta(600)==='10 dk'&&eta(5)==='1 dk'"))
        T('hata yok',not hata,hata); print('sorunsuz',ok,*kotu)
    b.close()
