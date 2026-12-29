# Sıcak hava balonu. t151.py akis → liste, kalkış, düğmeler, rüzgâr, iniş, eğimli yer, temizlik; t151.py ucus [0,1,2,3] → pilot kendi başına uçup tarlaya iner (GERCEK=1 gerçek arazi, ağ ister)
# t151.py bak [masa] → bl_bak.png; t151.py ekran → bl_ekran.png (küçük ekranlarda düzen)
import sys,os
mod=sys.argv[1] if len(sys.argv)>1 else 'akis'
if mod=='bak': os.environ['GERCEK']='1'
from harness import *
import harness
ok=0; kotu=[]; hata=[]
if os.environ.get('GERCEK'):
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
OPT="localStorage.setItem('ufuk.opt',JSON.stringify({q:'%s',v2:1,v3:1,snd:'0',trf:'0',yer:'0',tod:'aksam',hava:'yagmur',tel:'0',etki:'1',reh:'tr',rehG:'0'}));"%('2' if mod in('bak','ekran') else '1')
# n adım yürüt; kos: durma koşulu (JS)
YUR="""([n,kos])=>{const f=new Function('return '+kos),R=F.bal;let en=1e9,yk=0,al=0,mx=0;for(let i=0;i<n&&F&&!F.over&&!f();i++){F.gNow=elevAt(F,12)??F.gs;step(.05);F.eff=1;if(i%10===0){F.paused=false;balTick(.5);F.paused=true}if(!F.ground){en=Math.min(en,F.alt-F.gs);yk=Math.max(yk,F.alt-R.z0);mx=Math.max(mx,-F.vs)}al+=R.al>.5?.05:0}return {t:+F.t.toFixed(0),h:+(F.alt-R.z0).toFixed(0),agl:+(F.alt-F.gs).toFixed(1),vs:+F.vs.toFixed(2),v:+F.v.toFixed(1),yon:Math.round(F.hdg*57.3),en:+en.toFixed(1),yk:yk|0,yol:F.dist|0,yer:F.ground,over:F.over,sink:+(R.sink||0).toFixed(2),al:al|0,tar:Math.min(...R.hd.map(q=>dist(q,F)))|0,tg:R.tg,eg:+balEgim(F,30).toFixed(3)}}"""
with sync_playwright() as p:
    M=sys.argv[-1]=='masa'; b,g=open_page(p,w=1280 if M else 393,h=760 if M else 659,touch=not M,dpr=1,init=OPT); E=g.evaluate; g.on('pageerror',lambda e:hata.append(str(e)[:300])); g.on('console',lambda m:m.type=='error' and 'balon' in m.text and hata.append(m.text[:300])); g.set_default_timeout(60000)
    def bas(e): E("e=>{balBasla(e)}",e); g.wait_for_function("F&&F.bal&&F.model&&BAL.m"); g.wait_for_timeout(500); E("F.paused=true")
    yur=lambda n,k='false':E(YUR,[n,k])
    if mod=='ucus':
        for i in [int(x) for x in (sys.argv[2] if len(sys.argv)>2 else '0,1,2,3').split(',')]:
            bas(False); g.wait_for_function("F.bal.hd.every(q=>q.z!==undefined)"); 
            if os.environ.get('GERCEK'): g.wait_for_timeout(2500)
            E("s=>{F.bal.t=s*3;F.bal.w=-1.2-s*.1;F.bal.tg=s*3;F.bal.gy=230+s*36}",i); I=[]
            for k in range(24):
                r=yur(1200); I.append((r['t'],r['h'],r['agl'],r['tar']))
                if r['over']: break
            T(f'ucus {i}',r['over'] and (r['tar']<140 or r['eg']<.16) and r['sink']<2 and 200<r['t']<900,r); print(I)
    elif mod in('bak','ekran'):
        I=[]; g.add_style_tag(content='#bDevam{display:none!important}')
        def cek(b=2500): g.wait_for_timeout(b); E("hudT=0"); g.wait_for_timeout(300); g.screenshot(path=f'gz_bl{os.getpid()}.png'); i=Image.open(f'gz_bl{os.getpid()}.png').convert('RGB'); I.append(i.resize((int(i.width*620/i.height),620)))
        def bak(m,yw,pt,zm=1): E("([m,y,p,z])=>{setView(m);view.yaw=y;view.pitch=p;view.zoom=z;view.idle=-99}",[m,yw,pt,zm])
        bas(False)
        if mod=='bak':
            g.wait_for_function("BAL.B.length>=(DOKUNMA?16:24)&&BAL.yer.length>8"); bak(0,.5,0); cek(9000); yur(500); bak(0,2.6,0); cek(4000); yur(900); bak(0,.2,.3,1.6); cek(4000); bak(15,.3,-.25); cek(5000); bak(15,2.5,-.6); cek(2500); E("F.bal.al=1;F.auto=false;BAL.al=1"); bak(15,1,1.25); cek(1500); bak(0,-1,-.35,.6); cek(2500); E("BAL.al=0;F.auto=true"); yur(9000,"F.alt-F.gs<30&&F.bal.inis"); bak(0,.8,.25,1.4); cek(4500); bak(3,0,0); cek(3500)
        else:
            yur(1300); bak(0,.5,0)
            for w,h in [(393,659),(375,553),(734,343),(667,325),(867,587),(867,669),(1280,760)]: g.set_viewport_size({'width':w,'height':h}); cek(2500)
        W=Image.new('RGB',(sum(i.width+6 for i in I),620)); x=0
        for i in I: W.paste(i,(x,0)); x+=i.width+6
        W.save(f"bl_{mod}{'_masa' if M else ''}.png"); os.remove(f'gz_bl{os.getpid()}.png')
    if mod=='akis':
        def basla(k): c=g.context.new_cdp_session(g); r=E("k=>{const r=$(k).getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]}",k); c.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':r[0],'y':r[1]}]}); return c
        birak=lambda c:c.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
        g.tap('#bTur'); g.wait_for_timeout(500); g.tap('#turT [data-m=gorev]'); T('listede',E("$('turlarL').querySelectorAll('[data-bl]').length")==2); g.wait_for_timeout(500); g.tap('[data-bl="1"]'); g.wait_for_function("F&&F.bal&&F.model&&BAL.m"); g.wait_for_timeout(700)
        T('yerde, elle baslar',E("F.ground&&!F.auto&&F.bal.w<0")); T('hava ve saat gecici',E("opt.hava==='0'&&opt.tod==='safak'&&TUR.eski.hava==='yagmur'")); T('gun dogumu',E("NIGHT.alt*57.3>1&&NIGHT.alt*57.3<12&&Math.sin(NIGHT.az)>.7"),E("[NIGHT.alt*57.3,NIGHT.az*57.3]"))
        T('kol ve gaz gizli, dugmeler var',E("['stick','thr','bTeker','bSkip'].every(i=>!$(i).offsetWidth)&&['balA','balV','balR'].every(i=>$(i).offsetWidth>40)")); T('kart',E("hud(),!$('gorevK').hidden&&/Alevi aç/.test($('gorevK').textContent)&&$('balA').classList.contains('simdi')")); T('helikopter gorunmez',E("!F.model.show&&BAL.m.show"))
        c=basla('balA'); g.wait_for_timeout(400); T('basili tutunca alev',E("BAL.al===1&&F.bal.al>.2&&$('balA').classList.contains('bas')"),E("F.bal.al")); birak(c); g.wait_for_timeout(400); T('birakinca soner',E("BAL.al===0&&!$('balA').classList.contains('bas')"))
        g.keyboard.down('Space'); g.wait_for_timeout(150); a=E("[BAL.al,F.paused]"); g.keyboard.up('Space'); T('bosluk tusu alev',a==[1,False] and E("BAL.al")==0,a); g.keyboard.down('KeyS'); a=E("BAL.va"); g.keyboard.up('KeyS'); T('S tusu bosaltir',a==1 and E("BAL.va")==0); g.keyboard.down('KeyW'); E("dispatchEvent(new Event('blur'))"); T('sayfadan cikinca soner',E("BAL.al")==0); g.keyboard.up('KeyW')
        E("F.paused=true;F.bal.w=-1.2;F.vs=0;F.ground=true;F.alt=F.gs"); E("BAL.al=1"); r=yur(1200); T('alevle yukselir',not r['yer'] and r['h']>60 and 1.5<r['vs']<5,r); E("BAL.al=0"); r=yur(1600); T('kapatinca yavasca alcalir',-4.3<r['vs']<-1,r); v0=r['vs']; E("F.alt=F.gs+600;F.vs=0;F.bal.w=0;BAL.va=1"); r=yur(300); T('bosaltinca hizli alcalir',r['vs']<v0-.2 or r['vs']<-3.5,r); E("BAL.va=0")
        L=E("[20,200,400,650].map(h=>{F.alt=F.bal.z0+h;F.gs=F.bal.z0;F.bal.w=0;F.vs=0;for(let i=0;i<500;i++){F.gNow=F.gs;F.bal.w=0;F.vs=0;step(.05)}return Math.round((F.hdg*57.3+360)%360)})"); T('her yukseklikte baska yon',len({x//25 for x in L})==4,L)
        g.wait_for_function("BAL.B.length===8&&BAL.yer.length>6"); T('oteki balonlar ve tarlalar',True); E("()=>{const q=BAL.B[0],o=toM(F.bal.M,F);q.x=o[0]+5;q.y=o[1];q.h=q.g=q.gy=F.alt;q.bek=0;F.paused=false;for(let i=0;i<80;i++){q.h=F.alt;balTick(.1)}F.paused=true}"); T('yanasan balon yana kayar',E("(()=>{const q=BAL.B[0],o=toM(F.bal.M,F);return Math.hypot(q.x-o[0],q.y-o[1])})()")>25)
        # sert iniş: seker, kaza olmaz; kendiliğinden kart
        E("F.over=false;F.alt=F.gs+30;F.vs=-5;F.bal.w=-5;F.bal.uctu=1"); r=yur(1200,"F.over"); T('sert inis kaza degil',r['over'] and r['sink']>3 and E("!F.kz&&F.landed"),r); g.wait_for_timeout(1400); T('kart',E("!$('card').hidden&&/Yere indin/.test($('card').textContent)&&/Biraz sert/.test($('card').textContent)"),E("$('card').innerText").replace('\n',' | ')[:220])
        E("[...$('cardB').children][1].click()"); g.wait_for_function("F&&F.bal&&!F.over&&BAL.m"); T('pilot gostersin',E("F.auto===true")); E("F.paused=true;F.bal.uctu=1;elevAt0=balEgim;balEgim=()=>.5"); r=yur(80,"F.bal.say.yam"); T('egimli yerde bitmez',True if E("!F.over") else False,r); E("balEgim=elevAt0;F.bal.uctu=0")
        E("ucusYaz()"); T('yarim ucus ve defter yazilmaz',E("!store.get('ucus',null)&&!(store.get('defter',[])||[]).length"),E("[store.get('ucus',null),store.get('defter',null)]")); E("F.paused=false"); c=basla('balA'); g.wait_for_timeout(300); T('alev kumandayi verir',E("!F.auto&&BAL.al===1")); birak(c); E("setAuto(true)"); T('otopilot geri',E("F.auto"))
        for m in (15,3,0): E("setView("+str(m)+")"); g.wait_for_timeout(500)
        T('gorunumler',E("gorSira().join()==='0,15,3'")); E("menu()"); T('mola',E("/Baştan başla/.test($('card').textContent)")); E("[...$('cardB').children].at(-1).click()"); g.wait_for_timeout(300)
        T('temizlenir',E("!F&&opt.hava==='yagmur'&&opt.tod==='aksam'&&!BAL.m&&!BAL.B.length&&!BAL.yer.length&&$('gorevK').hidden&&!$('hud').classList.contains('balon')")); E("turBasla('paris')"); g.wait_for_function("F&&F.tur&&F.model"); g.wait_for_timeout(500); T('sonra tur',E("!F.bal&&F.model.show&&$('stick')&&$('planeIcon').innerHTML.length>50")); T('hata yok',not hata,hata)
    E("goHome()") if E("!!F") else 0
    b.close()
print('hata',hata); print('sorunsuz',ok,*kotu)
