# Uçuş numarasıyla bulma. t129.py akis → "sorunsuz 17"; t129.py bak → no_bak.png
from harness import *
import harness
mod=sys.argv[1] if len(sys.argv)>1 else 'akis'; ok=0; kotu=[]; hata=[]
def T(ad,v,x=''):
    global ok; print(ad,x,'' if v else 'SORUN',flush=True); ok+=bool(v); v or kotu.append(ad)
OPT="window.ARA_SUNUCU='https://ara.test';localStorage.setItem('ufuk.opt',JSON.stringify({q:'1',v2:1,v3:1,snd:'0',trf:'2',yer:'0',tod:'gun',hava:'0',tel:'0'}));"
def u(cs,la,lo,alt,yon,gs=450): return {'hex':'h'+cs,'flight':cs+'  ','t':'B738','lat':la,'lon':lo,'alt_baro':alt,'gs':gs,'track':yon,'baro_rate':0,'seen_pos':2}
G=harness.GERCEK
G['uc']=[u('DEN12',52.0,5.6,36000,113),                     # numarasıyla uçuyor, AMS > IST
 u('THY8RS',47.5,17.5,36000,115), u('THY9YW',47.0,18.5,37000,300),   # AMS > IST ve IST > AMS, numarasız kod
 u('THY5AB',48.0,16.0,35000,115), u('PGT7KX',47.6,17.0,36000,115),   # rotası bilinmeyen; aynı hatta başka şirket
 u('DEN40',41.35,28.6,2500,120,150), u('DEN41',50,10,35000,90), {**u('DEN42',52.3,4.76,0,0,5),'alt_baro':'ground'}]
G['rota']={'DEN12':'EHAM-LTFM','THY1952':'EHAM-LTFM','THY8RS':'EHAM-LTFM','THY9YW':'LTFM-EHAM','PGT7KX':'EHAM-LTFM','DEN40':'EHAM-LTFM','DEN42':'EHAM-LTFM','THY1':'LTFM-KJFK'}
with sync_playwright() as p:
    b,g=open_page(p,w=393,h=659,touch=True,dpr=2 if mod=='bak' else 1,init=OPT); E=g.evaluate; g.on('pageerror',lambda e:hata.append(str(e)[:200])); g.set_default_timeout(45000)
    def ara(s,ent=False):
        g.fill('#gercekN',s); (g.press('#gercekN','Enter') if ent else g.tap('#gercekF button')); g.wait_for_function("!/aranıyor/.test($('gercekL').textContent)"); return g.inner_text('#gercekL').replace('\n',' | ')
    g.tap('#bGercek'); g.wait_for_selector('#gercekL button')
    if mod=='bak':
        I=[]
        def cek(): g.wait_for_timeout(600); g.screenshot(path='tg.png'); i=Image.open('tg.png').convert('RGB'); I.append(i.resize((int(i.width*620/i.height),620)))
        cek(); ara('tk1952'); cek(); ara('TK7'); cek()
        for w,h in((375,553),(734,343),(1280,760)): g.set_viewport_size({'width':w,'height':h}); ara('TK 1952'); cek()
        W=Image.new('RGB',(sum(i.width+6 for i in I[:4]),1246)); x=y=0
        for k,i in enumerate(I):
            if k==4: x,y=0,626
            W.paste(i,(x,y)); x+=i.width+6
        W.save('no_bak.png')
    else:
        n=len(G['istek']); r=ara('d9 0012'); T('bilet numarasi sirket listesinden cevrilir',E("GER.L.map(q=>q.a.ad)")==['DEN12'] and 'D90012 şu an havada' in r,r); T('tek istek',len(G['istek'])==n+1 and G['istek'][-1].endswith('/callsign/DEN12'),G['istek'][n:]); T('bolge isareti kalkar',E("!document.querySelector('#gercekY [aria-pressed=true]')"))
        r=ara('DEN12',True); T('gokyuzu koduyla ve Enter ile',E("GER.L.length")==1,r); n=len(G['istek'])
        r=ara('tk 1952'); T('numarasiz ucan sirket hattan bulunur',E("GER.L.map(q=>q.a.ad)")==['THY8RS'] and 'görünmüyor' in r and 'olabilir' in r,r); T('istek sayisi',2<=len(G['istek'])-n<=6 and '/250' in G['istek'][-1],G['istek'][n:])
        r=ara('DEN40'); T('inmek uzere',not E("GER.L.length") and 'inmek üzere' in r,r); r=ara('DEN41'); T('rotasi bilinmeyen',not E("GER.L.length") and 'bilinmiyor' in r,r); r=ara('DEN42'); T('yerde',not E("GER.L.length") and 'yerde' in r,r); r=ara('DEN77'); T('bulunamayan','görünmüyor' in r,r)
        n=len(G['istek']); r=ara('<b>x'); T('anlasilmayan numara istek harcamaz','tanınmadı' in r and len(G['istek'])==n,r)
        g.fill('#gercekN','DEN77'); g.tap('#gercekF button'); g.tap('#gercekY [data-y=IST]'); g.wait_for_timeout(6000); T('arama surerken bolge secmek',E("GER.ara===''&&!/DEN77/.test($('gercekL').textContent)"))
        ara('TK1952'); g.wait_for_timeout(500); g.tap('#gercekL [data-i="0"]'); g.wait_for_function("F&&F.model&&GZ"); r=E("[F.ger.ad,F.from.code,F.to.code,gzAcik(),dist(F,{lat:47.5*D2R,lon:17.5*D2R})|0,RDR.trf.some(a=>a.id==='hTHY9YW')]"); T('secilen ucak izlenir',r[:4]==['THY8RS','AMS','IST',True] and r[4]<4e4 and r[5],r); T('baslangic yazisi',E("$('toast').textContent.includes('THY8RS')")); E("goHome()")
        g.tap('#bGercek'); g.wait_for_timeout(400); ara('DEN12'); g.wait_for_timeout(500); g.tap('#gercekL [data-i="0"]'); g.wait_for_function("F&&F.model&&GZ&&F.ger.ad==='DEN12'"); g.wait_for_timeout(2500); T('cevre listesi olmadan da izlenir',E("gzAcik()")); E("goHome()")
        G['arabozuk']=True; E("UCK.hata=0;UCK.dur=0;UCK.av=-1e9"); g.tap('#bGercek'); g.wait_for_timeout(300); g.fill('#gercekN','DEN12'); g.tap('#gercekF button'); g.wait_for_function("GER.L.length===1&&GER.ara",timeout=60000); T('ara sunucu susunca yedekten',True,G['istek'][-1])
        T('hata yok',not hata,hata); print('sorunsuz',ok,*kotu)
    b.close()
