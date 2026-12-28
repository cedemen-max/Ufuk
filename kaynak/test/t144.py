# Akrobasi gösterisi. t144.py akis → dersler (öğretmen ve oyuncu), serbest, yere yaklaşma, duman, kart, temizlik; t144.py gosteri → bütün gösteri; t144.py bak [masa] → ak_bak.png
import sys,os
if sys.argv[1:2]==['bak']: os.environ['GERCEK']='1'
from harness import *
import harness
mod=sys.argv[1] if len(sys.argv)>1 else 'akis'; ok=0; kotu=[]; hata=[]
if mod=='bak':
    import subprocess,hashlib; O='/tmp/tur_ham/'; os.makedirs(O,exist_ok=True); T0=harness.ter
    def al(u):
        f=O+hashlib.md5(u.encode()).hexdigest()
        if not os.path.exists(f):
            v=subprocess.run(['curl','-sfL','--compressed','-m','12',u],capture_output=True).stdout
            if not v: return None
            open(f,'wb').write(v)
        return open(f,'rb').read()
    harness.ter=lambda z,x,y:al(f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png') or T0(z,x,y)
def T(ad,v,x=''):
    global ok; print(ad,x,'' if v else 'SORUN',flush=True); ok+=bool(v); v or kotu.append(ad)
OPT="localStorage.setItem('ufuk.opt',JSON.stringify({q:'%s',v2:1,v3:1,snd:'0',trf:'0',yer:'0',tod:'aksam',hava:'yagmur',tel:'0',etki:'1',reh:'tr',rehG:'0'}));"%('2' if mod=='bak' else '1')
# kol: adımlara göre oyuncunun kolu; adım bitince kolu 0,3 sn sonra bırakır
YUR="""([n,kos,kol])=>{const f=new Function('return '+kos);let en=1e9,yk=-1e9,L=[],ad=-1,bek=0;const R=F.akr;for(let i=0;i<n&&F&&!F.over&&!f();i++){if(kol){const A=R.bit?null:AKR_H[R.i].a[R.ad];if(R.ad!==ad){ad=R.ad;bek=8}input.x=input.y=0;if(A&&--bek<0){if(A.t==='cek')input.y=.9;if(A.t==='yat')input.x=.8;if(A.t==='don')input.x=1}else if(bek>0&&i>8){input.x=L._x||0;input.y=L._y||0}L._x=input.x;L._y=input.y}F.gNow=groundAt(F)??F.gs;step(.04);F.eff=1;place(0);en=Math.min(en,F.alt-F.gs);yk=Math.max(yk,F.alt-F.gs)}input.x=input.y=0;const k=v=>+v.toFixed(2);return {i:R.i,ad:R.ad,ev:R.ev,bit:R.bit,mod:R.mod,t:k(F.t),v:k(F.v),agl:k(F.alt-F.gs),en:k(en),yk:k(yk),f:R.f.map(k),u:R.u.map(k),auto:F.auto,uz:dist(F,R.M)|0,say:{...R.say},duman:AKR.p.filter(q=>q).length}}"""
with sync_playwright() as p:
    M=sys.argv[-1]=='masa'; b,g=open_page(p,w=1280 if M else 393,h=760 if M else 659,touch=not M,dpr=1,init=OPT); E=g.evaluate; g.on('pageerror',lambda e:hata.append(str(e)[:300])); g.set_default_timeout(60000)
    def bas(m,i=0,o=1): E("([m,i,o])=>akrBasla(m,i,o)",[m,i,o]); g.wait_for_function("F&&F.akr&&F.model&&F.pos"); g.wait_for_timeout(500); E("F.paused=true")
    yur=lambda n,k='false',kol=0:E(YUR,[n,k,kol])
    if mod=='bak':
        I=[]; g.add_style_tag(content='#bDevam{display:none!important}')
        def cek(b=1500): g.wait_for_timeout(b); E("hudT=0"); g.wait_for_timeout(300); g.screenshot(path='gz_ak.png'); i=Image.open('gz_ak.png').convert('RGB'); I.append(i.resize((int(i.width*620/i.height),620)))
        S="F.paused=false;for(let i=0;i<8;i++)akrDumanCiz(0);F.paused=true;view.hdg=F.akr.kh"
        bas('ders',1,0); cek(12000); yur(4000,"F.akr.top>2.2",1); E(S); cek(4000); yur(4000,"F.akr.top>5.2",1); E(S); cek(); E("setView(12)"); cek(5000); yur(4000,"F.akr.bit",1); yur(40); E('F.akr.bit=0;F.auto=true'); E(S); cek(5000)
        E("goHome()"); bas('gosteri',5); E("F.akr.i=5;AKR.renk=0;akrRenk(3)"); yur(8000,"F.akr.bit"); E('F.akr.bit=0;F.akr.ev="yap"'); E(S); cek(6000); E("setView(1)"); cek(6000); E("goHome()"); g.tap('#bTur') if not M else g.click('#bTur'); E("turSekme('gorev');$('turlarL').scrollTop=1e4"); cek()
        W=Image.new('RGB',(sum(i.width+6 for i in I),620)); x=0
        for i in I: W.paste(i,(x,0)); x+=i.width+6
        W.save('ak_bak.png')
    elif mod=='gosteri':
        bas('gosteri'); T('yerden izlenir',E("view.mode===12&&F.auto")); t0=0
        for i in range(6): r=yur(9000,f"F.akr.i>{i}||F.akr.bit"); T('gosteri '+str(i+1),(r['i']>i or r['bit']==1) and r['en']>80 and r['t']-t0<110,(round(r['t']-t0,1),r)); t0=r['t']
        T('ayarlar',r['duman']>50); g.wait_for_timeout(5500); T('kart',E("/Gösteri bitti/.test($('card').textContent)")); T('hata yok',not hata,hata)
    else:
        g.tap('#bTur'); g.wait_for_timeout(500); g.tap('#turT [data-m=gorev]'); T('listede',E("$('turlarL').querySelectorAll('[data-ak]').length")==3); g.wait_for_timeout(500); E("document.querySelector('[data-ak=ders]').scrollIntoView()"); g.tap('[data-ak=ders]'); g.wait_for_function("F&&F.akr&&F.model&&F.pos"); g.wait_for_timeout(600); E("F.paused=true;hud()")
        T('ogretmenle baslar',E("F.auto&&F.akr.mod==='ders'&&!$('bSkip').hidden&&!$('bGor').hidden"),E("[$('gorevK').innerText,$('bGor').innerText]")); T('ayar gecici',E("opt.tod==='gun'&&TUR.eski.hava==='yagmur'"))
        for i in range(6):
            E("i=>{F.paused=true;akrDers(i,1);F.paused=true}",i); r=yur(4000,"F.akr.bit"); T(f'ogretmen {i+1}',r['bit']==1 and r['en']>90 and abs(r['f'][2])<.25 and r['u'][2]>.9,r)
            E("i=>{F.akr.sar=1;akrDers(i,0);F.paused=true}",i); r=yur(4000,"F.akr.bit",1); T(f'oyuncu {i+1}',r['bit']==1 and not r['auto'] and r['en']>50,r); r=yur(75); T(f'sonra duz uçar {i+1}',abs(r['f'][2])<.12 and abs(r['u'][2])>.95,(r['f'],r['u'])); E("F.akr.sar=0")
        E("F.akr.mod='ders';F.akr.i=5;akrKart()"); T('kart',E("!$('card').hidden&&/Yatık sekiz tamam/.test($('card').textContent)"),E("$('card').innerText").replace('\n',' | ')); E("[...$('cardB').children][1].click()"); g.wait_for_timeout(1500); T('dumani yerden gorur',E("view.mode===12&&F.over&&$('card').hidden&&AKR.p.filter(q=>q).length>20")); g.tap('#bMenu'); T('menu karta doner',E("!$('card').hidden&&/tamam/.test($('card').textContent)")); E("[...$('cardB').children][0].click()"); g.wait_for_timeout(1200)
        T('serbest',E("F.akr.mod==='serbest'&&!F.auto&&!F.over"),E("[F.akr.mod,F.auto,F.over]")); E("F.paused=true;F.akr.say={}"); r=E("""()=>{const R=F.akr,S=(n,x,y)=>{input.x=x;input.y=y;for(let i=0;i<n;i++){F.gNow=F.gs;step(.04);place(0)}input.x=input.y=0};S(30,0,0);S(70,1,0);S(60,0,0);S(145,0,1);S(60,0,0);S(31,1,0);S(160,0,0);return R.say}"""); T('serbestte tanir',r.get('fici',0)>=1 and r.get('takla',0)>=1 and r.get('ters',0)>=1,r)
        r=E("""()=>{let en=1e9;for(const [x,y] of [[0,-1],[1,-1],[.6,-.4]]){akrYer(0);F.paused=true;input.x=x;input.y=y;for(let i=0;i<900;i++){F.gNow=F.gs;step(.04);place(0);en=Math.min(en,F.alt-F.gs)}}input.x=input.y=0;return [en,F.over||false]}"""); T('yere carpmaz',r[0]>8 and not r[1],r)
        r=E("""()=>{const s=AKR.renk;$('bGor').click();return [s,AKR.renk,$('bGor').innerText]}"""); T('duman rengi',r[0]!=r[1],r); E("akrRenk(0);AKR.p=[]"); r=yur(80); T('duman kapanir',r['duman']==0); E("setAuto(true)"); T('otopilot gosteri uçar',E("F.akr.mod==='gosteri'&&F.auto")); r=yur(6000,"F.akr.i>0"); T('ilk hareket',r['i']==1,r); E("setAuto(false)"); T('kumanda alinir',E("F.akr.mod==='serbest'&&!F.auto"))
        for v in [0,12,1,5,2,3]: E("v=>setView(v)",v); E("F.paused=false"); g.wait_for_timeout(350); T('gorunum '+str(v),E("Number.isFinite(scene.camera.position.x)&&view.mode===%d"%v))
        E("ucusYaz();goHome()"); T('temizlenir',E("!F&&opt.hava==='yagmur'&&!AKR.b&&!AKR.m&&$('gorevK').hidden&&$('bGor').hidden&&!store.get('ucus',null)&&!store.get('defter',[]).length")); E("gorBasla('yangin',true)"); g.wait_for_function("F&&F.gor&&F.model"); T('gorevler calisir',E("!F.akr&&!$('hud').classList.contains('akr')&&/^Suyu bırak( .F.)?$/.test($('bGor').textContent)")); E("goHome()"); T('hata yok',not hata,hata)
    b.close()
print('hata',hata); print('sorunsuz',ok,*kotu)
