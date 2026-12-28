# Zor inişler. t135.py akis → "sorunsuz 19"; t135.py inis [id,id] → otopilot bütün inişleri yapar ("sorunsuz 8"; GERCEK=1 gerçek arazi ve pistlerle, ağ ister); t135.py elle → göstergeyi izleyen oyuncu yolda kalır ("sorunsuz 4"); t135.py bak → zi_bak.png
import sys,os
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
    import json; UR=json.loads(al('https://tiles.openfreemap.org/planet'))['tiles'][0]
    harness.sehir=lambda z,x,y:al(UR.replace('{z}',str(z)).replace('{x}',str(x)).replace('{y}',str(y)))
mod=sys.argv[1] if len(sys.argv)>1 else 'akis'; ok=0; kotu=[]; hata=[]
def T(ad,v,x=''):
    global ok; print(ad,x,'' if v else 'SORUN',flush=True); ok+=bool(v); v or kotu.append(ad)
OPT="localStorage.setItem('ufuk.opt',JSON.stringify({q:'1',v2:1,v3:1,snd:'0',trf:'0',yer:'0',tod:'aksam',hava:'0',tel:'0',etki:'1'}));"
HIZ="(n)=>{for(let i=0;i<n&&F&&!F.over;i++){if(i%4===0){const h=flatAt(F,0,true)??elevAt(F,12);if(h!==undefined)F.gNow=h}step(.05);if(i%4===0)zorTick(.2)}return F?[F.phase,F.over,F.zor&&F.zor.L-F.zor.s|0]:null}"
with sync_playwright() as p:
    b,g=open_page(p,w=393,h=659,touch=True,dpr=2 if mod=='bak' else 1,init=OPT); E=g.evaluate; g.on('pageerror',lambda e:hata.append(str(e)[:200])); g.set_default_timeout(60000)
    if mod=='inis':
        for id in (sys.argv[2].split(',') if len(sys.argv)>2 else E("ZORLAR.map(t=>t.id)")):
            E("id=>zorBasla(id,false)",id); g.wait_for_function("F&&F.zor&&F.model"); en=[]; g.wait_for_timeout(9000 if os.environ.get('GERCEK') else 500)
            for k in range(90):
                r=E(HIZ,150 if os.environ.get('GERCEK') else 300)
                if r[1]: break
                if r[0]=='nav': en.append(E("F.zor.yan"))
                g.wait_for_timeout(1200 if os.environ.get('GERCEK') else 60)
                if os.environ.get('GERCEK') and r[2] and r[2]<2600 and not os.path.exists(f'zg_{id}.png'): g.wait_for_timeout(9000); g.screenshot(path=f'zg_{id}.png')
            r=E("[F.over,F.zor.deg&&F.zor.deg.pist,F.zor.deg&&F.zor.deg.al|0,F.zor.deg&&+F.zor.deg.cr.toFixed(1),+(F.sink||0).toFixed(1),F.go|0,F.t|0,$('cardH')?$('cardH').textContent:'',F.plan.id]"); T(id,r[0] and r[1] and r[3]<12 and r[4]<3 and r[5]==0 and max(en or [0])<220,r+[int(max(en or [0]))]); E("goHome()")
        print('sorunsuz',ok,*kotu)
    elif mod=='elle':   # göstergeyi izleyen basit bir oyuncu
        for id in (sys.argv[2].split(',') if len(sys.argv)>2 else ['madeira','washington','paro','barts']):
            E("id=>zorBasla(id,true)",id); g.wait_for_function("F&&F.zor&&F.model"); en=0
            for k in range(40):
                r=E("()=>{let en=0;for(let i=0;i<300&&!F.over&&!F.ground&&F.zor.L-F.zor.s>500;i++){if(i%4===0){const h=flatAt(F,0,true)??elevAt(F,12);if(h!==undefined)F.gNow=h}const v=ilsVeri();if(v){input.x=clamp(v.x*1.3,-1,1);input.y=clamp(v.y*.8,-1,1)}F.thr=clamp(F.thr+(F.plan.vapp*1.08-F.v)*.004,0,1);step(.05);if(i%4===0)zorTick(.2);en=Math.max(en,F.zor.yan)}return [F.over||F.ground,F.zor.L-F.zor.s|0,en,F.alt-F.b.ground-zorNokta(F.zor.s).alt,F.v/F.plan.vapp]}"); en=max(en,r[2]); g.wait_for_timeout(50)
                if r[0] or r[1]<=500: break
            T('elle '+id,not r[0] and en<260 and abs(r[3])<45,[r[1],int(en),int(r[3]),round(r[4],2)]); E("input.x=input.y=0;goHome()")
        print('sorunsuz',ok,*kotu)
    elif mod=='bak':
        I=[]
        def cek(b=900): g.wait_for_timeout(b); g.screenshot(path='tz.png'); i=Image.open('tz.png').convert('RGB'); I.append(i.resize((int(i.width*620/i.height),620)))
        cek(); g.tap('#bTur'); cek(); g.tap('#turT [data-m=zor]'); cek(); E("zorBasla('innsbruck',true)"); g.wait_for_function("F&&F.zor&&F.model"); cek(5000); E("F.paused=true"); E("menu()"); cek(); E("goHome()")
        g.set_viewport_size({'width':734,'height':343}); cek(); g.tap('#bTur'); cek(); g.set_viewport_size({'width':1280,'height':760}); cek()
        W=Image.new('RGB',(max(sum(i.width+6 for i in I[:5]),sum(i.width+6 for i in I[5:])),1246)); x=y=0
        for k,i in enumerate(I):
            if k==5: x,y=0,626
            W.paste(i,(x,y)); x+=i.width+6
        W.save('zi_bak.png')
    else:
        g.tap('#bTur'); g.wait_for_timeout(500); T('turlar acilir',E("$('turlarL').querySelectorAll('[data-t]').length")==6); g.tap('#turT [data-m=zor]'); T('zor inisler listesi',E("$('turlarL').querySelectorAll('.zi').length")==8); g.wait_for_timeout(500)
        g.tap('[data-z=innsbruck][data-e="1"]'); g.wait_for_function("F&&F.zor&&F.model"); T('elle baslar',E("!F.auto&&F.to===F.from&&F.phase==='nav'")); T('hava ve saat gecici',E("opt.hava==='bulutlu'&&opt.tod==='gun'&&TUR.eski.tod==='aksam'")); g.wait_for_timeout(1500)
        T('kapilar gorunur',E("ZOR.kapi&&ZOR.kapi.show&&ZOR.kapi.length>2")); T('gosterge',E("!$('ils').hidden&&/km/.test($('ils').textContent)"),E("$('ils').textContent")); T('atla tusu yok',E("$('bSkip').hidden||/Pas/.test($('bSkip').textContent)"))
        E("for(let i=0;i<300;i++){step(.05);rzTick(.05)}"); T('ruzgar var',E("RZ.v")>4,E("RZ.v")); T('yarim ucus yazilmaz',E("(ucusYaz(),!store.get('ucus',null))"))
        E("setAuto(true)"); g.wait_for_timeout(300); T('otopilot devralir',E("F.auto&&(!F.zor.sar||true)")); g.wait_for_timeout(1500); T('kapilar gizlenir',E("!ZOR.kapi.show"))
        E("F.lat+=.05"); E("F.zor.t=0"); g.wait_for_timeout(1200); g.wait_for_function("F.zor.yan<200&&!F.zor.sar"); T('uzaklasinca bastan',E("F.zor.s<4000"),E("F.zor.s|0"))
        for k in range(40):
            r=E(HIZ,300)
            if r[1]: break
        T('inince kart',E("F.over&&!$('card').hidden&&/Innsbruck/.test($('card').textContent)"),E("$('card').innerText").replace('\n',' | ')[:200]); T('deftere yazilmaz',E("defter().length")==0)
        g.wait_for_timeout(500); g.tap('#cardB button'); g.wait_for_function("F&&F.zor&&!F.over&&F.model&&!F.auto"); T('simdi ben',True); E("F.alt=F.gs+F.b.ground+1;F.vs=-20;F.gam=-.4;F.gNow=F.gs;for(let i=0;i<600&&!(F.kz&&F.kz.bit);i++)step(.05)"); g.wait_for_timeout(1500); T('carpinca kart',E("F.over&&/çarptın/.test($('card').textContent)")); E("[...$('cardB').children].at(-1).click()"); g.wait_for_timeout(300)
        T('ayarlar geri gelir',E("!F&&opt.hava==='0'&&opt.tod==='aksam'&&!ZOR.kapi")); E("turBasla('paris')"); g.wait_for_function("F&&F.tur&&F.model"); T('turlar calisir',E("!F.zor&&F.tur.T.id==='paris'")); E("goHome()"); T('hata yok',not hata,hata); print('sorunsuz',ok,*kotu)
    b.close()
