# Gerçek uçuşta gerçek saat ve hava. t130.py akis → "sorunsuz 13"; t130.py bak → gs_bak.png
from harness import *
import harness
mod=sys.argv[1] if len(sys.argv)>1 else 'akis'; ok=0; kotu=[]; hata=[]
def T(ad,v,x=''):
    global ok; print(ad,x,'' if v else 'SORUN',flush=True); ok+=bool(v); v or kotu.append(ad)
OPT="window.ARA_SUNUCU='https://ara.test';if(!localStorage.getItem('ufuk.opt'))localStorage.setItem('ufuk.opt',JSON.stringify({q:'1',v2:1,v3:1,snd:'0',trf:'2',yer:'0',tod:'aksam',hava:'yagmur',tel:'0'}));"
G=harness.GERCEK; G['uc']=[{'hex':'hDEN12','flight':'DEN12 ','t':'B738','lat':52.0,'lon':5.6,'alt_baro':36000,'gs':450,'track':113,'baro_rate':0,'seen_pos':2}]; G['rota']={'DEN12':'EHAM-LTFM'}
SAAT="h=>{ const b=Date.UTC(2026,11,27,h), p=performance.now(); Date.now=()=>b+performance.now()-p; NIGHT.t=0; }"
with sync_playwright() as p:
    b,g=open_page(p,w=393,h=659,touch=True,dpr=2 if mod=='bak' else 1,init=OPT); E=g.evaluate; g.on('pageerror',lambda e:hata.append(str(e)[:200])); g.set_default_timeout(45000)
    def ac(): g.tap('#bGercek'); g.wait_for_selector('#gercekL [data-i="0"]'); g.wait_for_timeout(500)
    def uc(): g.tap('#gercekL [data-i="0"]'); g.wait_for_function("F&&F.model&&GZ"); g.wait_for_timeout(1500)
    K="[opt.tod,opt.hava,+NIGHT.d.toFixed(2)]"
    if mod=='bak':
        I=[]
        def cek(): g.wait_for_timeout(700); g.screenshot(path='tg.png'); i=Image.open('tg.png').convert('RGB'); I.append(i.resize((int(i.width*620/i.height),620)))
        ac(); cek(); g.set_viewport_size({'width':375,'height':553}); cek(); g.set_viewport_size({'width':667,'height':325}); cek(); g.set_viewport_size({'width':1280,'height':760}); cek(); g.set_viewport_size({'width':393,'height':659}); E(SAAT,23); uc(); g.wait_for_timeout(6000); cek(); E(SAAT,12); g.wait_for_timeout(5000); cek()
        W=Image.new('RGB',(2500,1246)); x=y=0
        for i in I:
            if x+i.width>2500: x=0; y+=626
            W.paste(i,(x,y)); x+=i.width+6
        W.save('gs_bak.png')
    else:
        E(SAAT,23); ac(); T('ikisi de acik gelir',E("gerS.checked&&gerH.checked")); uc(); r=E(K); T('gece saatinde gece, hava gercek',r[0]=='simdi' and r[1]=='gercek' and r[2]>.95,r)
        E("optYaz()"); r=E("(o=>[o.tod,o.hava])(store.get('opt'))"); T('oyuncunun ayari bozulmaz',r==['aksam','yagmur'],r)
        r=E("()=>{ const m=()=>W.clock.currentTime&&C.JulianDate.toDate(W.clock.currentTime).getTime(); F.t+=3600; NIGHT.t=0; nightTick(1,F,F.alt); return (m()-Date.now())/1e3; }"); T('izlerken saat gercek saattir',abs(r)<5,r)
        r=E("()=>{ gzBirak(); F.t+=3600; NIGHT.t=0; nightTick(1,F,F.alt); return (C.JulianDate.toDate(W.clock.currentTime).getTime()-Date.now())/1e3; }"); T('zaman sarilinca ilerler',3550<r<3650,r)
        E(SAAT,12); E("F.ms0=undefined"); g.wait_for_timeout(1500); r=E(K); T('ogle vakti gunduz',r[2]<.05,r)
        E("ucusYaz()"); g.reload(); g.wait_for_function("ready&&!$('devam').hidden",timeout=60000); E(SAAT,23); g.tap('#devam'); g.wait_for_function("F&&F.model"); g.wait_for_timeout(1500); r=E(K); T('yarim kalan ucusta da',r[0]=='simdi' and r[2]>.95,r); E("goHome()"); r=E(K); T('bitince ayarlar doner',r[:2]==['aksam','yagmur'],r)
        ac(); g.tap('label:has(#gerS)'); g.tap('label:has(#gerH)'); uc(); r=E(K); T('kapaliyken oyuncunun secimi',r[:2]==['aksam','yagmur'],r); E("goHome();opt.tod='simdi';opt.hava='gercek'"); ac(); T('secim hatirlanir',E("!gerS.checked&&!gerH.checked&&store.get('opt').gerS==='0'")); uc(); r=E(K); T('kapaliyken gunduz ve bulutsuz',r==['gun','0',0],r)
        E("goHome()"); r=E(K); T('yine doner',r[:2]==['simdi','gercek'],r); T('hata yok',not hata,hata); print('sorunsuz',ok,*kotu)
    b.close()
