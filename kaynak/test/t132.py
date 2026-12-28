# Uçuşlarım: adıyla saklanan uçuşlar. t132.py akis → "sorunsuz 21"; t132.py bak → uc_bak.png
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
    def ekle(n,a=''): g.fill('#gercekN',n); g.fill('#gercekA',a); g.tap('#gercekF button')
    def bak(i): g.wait_for_timeout(500); g.tap(f'#gercekL [data-u="{i}"]'); g.wait_for_selector('#gercekL .ky'); return yazi()
    yazi=lambda: g.inner_text('#gercekL').replace('\n',' | ')
    g.tap('#bGercek'); g.wait_for_selector('#gercekL button'); g.wait_for_timeout(500); g.tap('#gercekT [data-m=kayit]')
    if mod=='bak':
        I=[]
        def cek(): g.wait_for_timeout(600); g.screenshot(path='tk.png'); i=Image.open('tk.png').convert('RGB'); I.append(i.resize((int(i.width*620/i.height),620)))
        g.wait_for_timeout(4500); cek(); ekle('DEN42'); ekle('TK1952','Annem'); ekle('DEN12','Babaannemin uçağı'); bak(0); g.tap('#gercekL [data-g]'); g.wait_for_timeout(4500); cek(); bak(0); cek(); bak2=g.tap('#gercekL [data-g]'); bak(1); cek(); g.tap('#gercekL [data-g]'); bak(2); cek()
        for w,h in((375,553),(734,343),(667,325),(1280,760)): g.set_viewport_size({'width':w,'height':h}); cek()
        W=Image.new('RGB',(max(sum(i.width+6 for i in I[:5]),sum(i.width+6 for i in I[5:])),1246)); x=y=0
        for k,i in enumerate(I):
            if k==5: x,y=0,626
            W.paste(i,(x,y)); x+=i.width+6
        W.save('uc_bak.png')
    else:
        n=len(G['istek']); T('bos liste','Henüz' in yazi() and E("$('gercekY').hidden&&!$('gercekA').hidden"))
        ekle('?!','x'); T('bozuk numara eklenmez',E("!store.get('ucuslar')")); ekle('tk 1952','<b>Annem'); ekle('DEN12','Ali'); ekle('DEN42'); T('eklendi',E("store.get('ucuslar').map(u=>u.n+u.ad)")==['DEN42','DEN12Ali','TK1952<b>Annem'],yazi()); T('ad yazi olarak gorunur','<b>Annem' in yazi())
        ekle('DEN12','Veli'); T('ayni numara adi degistirir',E("store.get('ucuslar').map(u=>u.n+u.ad)")==['DEN12Veli','DEN42','TK1952<b>Annem']); T('liste istek harcamaz',len(G['istek'])==n,G['istek'][n:])
        r=bak(0); T('havadaki',E("GER.L.map(q=>q.a.ad)")==['DEN12'] and 'Veli' in r and 'AMS → IST' in r,r); T('tek istek',len(G['istek'])==n+1); g.tap('#gercekL [data-g]'); r=yazi(); T('durum listede kalir','havada,' in r and 'kaldı' in r,r)
        bak(0); T('hemen yeniden bakmak istek harcamaz',len(G['istek'])==n+1); g.wait_for_timeout(500); g.tap('#gercekL [data-t]'); g.wait_for_selector('#gercekL .ky'); T('yeniden bak sorar',len(G['istek'])==n+2); g.tap('#gercekL [data-g]')
        r=bak(2); T('numarasiz ucan','THY8RS' in r and 'olabilir' in r,r); g.tap('#gercekL [data-g]'); T('kesin degilse kesin yazmaz','aynı hatta 1 uçak' in yazi(),yazi())
        r=bak(1); T('yerdeki ucagin havaalani','Amsterdam havaalanında yerde' in r and 'Henüz kalkmamış' in r,r); g.wait_for_timeout(500); g.tap('#gercekL [data-w]'); g.wait_for_selector('#gercekL .kb'); T('kuleden bak',E("KUL.mod==='kule'&&KUL.yer==='AMS'&&$('gercekA').hidden&&!$('gercekY').hidden"))
        g.tap('#gercekT [data-m=kayit]'); bak(1); g.wait_for_timeout(500); g.tap('#gercekL [data-s]'); k=E("store.get('ucuslar').length"); g.tap('#gercekL [data-s]'); T('silme iki dokunus',k==3 and E("store.get('ucuslar').map(u=>u.n)")==['DEN12','TK1952'])
        g.tap('#gercekT [data-m=hava]'); g.wait_for_selector('#gercekL [data-i]'); g.wait_for_timeout(400); g.fill('#gercekN','DEN41'); g.tap('#gercekF button'); g.wait_for_selector('#gercekL [data-e]'); g.wait_for_timeout(400); g.tap('#gercekL [data-e]'); T('aramadan ekleme',E("KUL.mod==='kayit'&&$('gercekN').value==='DEN41'")); g.fill('#gercekA','Can'); g.press('#gercekA','Enter'); T('Enter ekler',E("store.get('ucuslar')[0].ad")=='Can')
        T('oyuncuya ayri',E("(()=>{KISI.id='k9';const b=kayL().length;KISI.id='';return b===0&&kayL().length===3})()")); bak(1); g.wait_for_timeout(500); g.tap('#gercekL [data-i="0"]'); g.wait_for_function("F&&F.model&&GZ&&F.ger.ad==='DEN12'"); T('ucaga binilir',E("gzAcik()"))
        T('hata yok',not hata,hata); print('sorunsuz',ok,*kotu)
    b.close()
