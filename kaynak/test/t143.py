# Uçak gemisi. t143.py akis → liste, mancınık, tur, halat, kaçırma, pas geçme, su, kart, temizlik; t143.py bak [gece] [masa] → gm_bak.png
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
# n adım yürüt; kos: durma koşulu (JS)
YUR="""([n,kos])=>{const f=new Function('return '+kos);let en=1e9,yk=0;for(let i=0;i<n&&F&&!F.over&&!f();i++){step(.04);F.eff=1;if(i%5===0)gemTick(.2);if(!F.ground){en=Math.min(en,F.alt);yk=Math.max(yk,F.alt)}}const R=F.gemi,q=gemRel();return {ev:R.ev,t:+F.t.toFixed(1),v:+F.v.toFixed(1),alt:+F.alt.toFixed(1),en:+en.toFixed(1),yk:yk|0,s:+q.s.toFixed(1),cr:+q.cr.toFixed(1),yer:F.ground,over:F.over,hak:R.hak,tl:R.tl,sink:+F.sink.toFixed(1)}}"""
with sync_playwright() as p:
    M=sys.argv[-1]=='masa'; b,g=open_page(p,w=1280 if M else 393,h=760 if M else 659,touch=not M,dpr=1,init=OPT); E=g.evaluate; g.on('pageerror',lambda e:hata.append(str(e)[:300])); g.set_default_timeout(60000)
    def bas(id,e): E("([i,e])=>gemBasla(i,e)",[id,e]); g.wait_for_function("F&&F.gemi&&F.model&&GEM.m"); g.wait_for_timeout(500); E("F.paused=true")
    yur=lambda n,k='false':E(YUR,[n,k])
    if mod=='bak':
        G='gece' if 'gece' in sys.argv else 'gun'; I=[]; g.add_style_tag(content='#bDevam{display:none!important}')
        def cek(b=2500): g.wait_for_timeout(b); E("hudT=0"); g.wait_for_timeout(300); g.screenshot(path='gz_gm.png'); i=Image.open('gz_gm.png').convert('RGB'); I.append(i.resize((int(i.width*620/i.height),620)))
        bas('gemigece' if G=='gece' else 'gemi',True); cek(14000); E("view.yaw=1.1;view.zoom=2.2;view.pitch=.25;view.idle=-99"); cek(3000); E("setView(1)"); cek(9000); E("setView(0)"); E("gemFirlat()"); yur(45); cek(2500)
        E("F.auto=true;gemArka()"); yur(600,"gemRel().s>-900"); E("F.auto=false;view.hdg=F.hdg"); cek(5000); yur(900,"gemRel().s>-160"); E("view.hdg=F.hdg"); cek(2500); E("view.zoom=5;view.yaw=.9;view.pitch=.3;view.idle=-99"); cek(3000); E("F.auto=true;view.zoom=1;view.yaw=.5;view.pitch=0;view.idle=-99"); yur(900,"F.gemi.ev==='halat'&&F.gemi.rv<25"); cek(3000)
        W=Image.new('RGB',(sum(i.width+6 for i in I),620)); x=0
        for i in I: W.paste(i,(x,0)); x+=i.width+6
        W.save('gm_bak.png')
    else:
        g.tap('#bTur'); g.wait_for_timeout(500); g.tap('#turT [data-m=gorev]'); T('listede iki kart',E("$('turlarL').querySelectorAll('[data-gm]').length")==4); g.wait_for_timeout(500); g.tap('[data-gm=gemi][data-e="0"]'); g.wait_for_function("F&&F.gemi&&F.model&&GEM.m"); g.wait_for_timeout(700); E("F.paused=true;hud()")
        T('guvertede baslar',E("F.ground&&F.auto&&F.gemi.ev==='bekle'&&Math.abs(F.alt-F.b.ground-GM_H)<2"),E("[F.alt,$('gorevK').innerText,$('bGor').hidden]")); T('hava ve saat gecici',E("opt.hava==='0'&&opt.tod==='gun'&&TUR.eski.hava==='yagmur'")); E("ucusYaz()"); T('yarim ucus yazilmaz',E("!store.get('ucus',null)"))
        r=yur(300,"!F.ground"); T('mancinik firlatir',not r['yer'] and r['v']>80,r); r=yur(200); T('tirmanir, denize inmez',r['en']>15 and r['alt']>40,r)
        r=yur(9000,"F.ground"); T('otopilot halata takilir',r['ev']=='halat' and r['hak']==0 and abs(r['cr'])<5,r); r=yur(400); T('guvertede durur',r['ev']=='dur' and r['s']<GM if (GM:=195) else 0,r); T('kart',E("!$('card').hidden&&/halat/.test($('card').textContent)"),E("$('card').innerText").replace('\n',' | ')[:200]); T('sure',r['t']<260,r['t'])
        for i in range(3): bas('gemi',False); E("i=>{F.gemi.t=i*7;gemArka()}",i); r=yur(4000,"F.ground"); T(f'dalga {i}',r['ev']=='halat' and r['hak']==0,r)
        # elle: kol bırakılınca süzülüş, halat; kart düğmesi
        bas('gemi',True); E("hud()"); T('firlat dugmesi',E("!$('bGor').hidden&&/Fırlat/.test($('bGor').textContent)")); E("F.paused=false"); g.tap('#bGor'); g.wait_for_timeout(200); T('dugme firlatir',E("F.gemi.ev!=='bekle'"),E("F.gemi.ev")); E("F.paused=true"); r=yur(300); T('elle firlayis guvenli',r['en']>17,r); T('yaklasmaya atla gorunur',E("hud(),!$('bSkip').hidden"),E("$('bSkip').innerText")); E("F.paused=false"); g.tap('#bSkip'); g.wait_for_timeout(700); E("F.paused=true"); T('atlar',E("gemRel().s<-2000&&F.gc===1"),E("gemRel()")); r=yur(3,"false"); E("hud()"); T('gosterge',E("$('ils').hidden&&Math.abs(gemIls().y)<.3"))
        r=yur(3000,"F.ground"); T('kol birakilinca halata iner',r['ev']=='halat',r); r=yur(400); T('elle kart',E("/Gemiye indin/.test($('card').textContent)"))
        E("[...$('cardB').children][0].click()"); E("F.paused=true"); T('yeniden in',E("!F.over&&!F.ground&&!F.auto&&F.gemi.ev==='son'"))
        # halatları aşan değme: kaçırır, yeniden havalanır
        E("()=>{const R=F.gemi,[x,z]=gemXZ(100,1),q=gemNok(x,z);Object.assign(F,{lat:q.lat,lon:q.lon,hdg:gemYon(),v:77,alt:gemGuv(x,z)+F.b.ground+.2,vs:-4,gam:-.05,roll:0,gp:1,gc:1})}"); r=yur(10,"F.ground"); T('halat kacar',r['ev']=='kos',r); r=yur(300); T('yeniden havalanir',not r['yer'] and r['alt']>60 and r['en']>17,r)
        # çok alçak, yandan ve teker kapalı yaklaşma: uyarı, tırmanış
        for ad,al,cr,h,gp in [('alcak',200,0,-8,1),('yandan',150,60,0,1),('teker kapali',250,0,0,0),('gemiye carpmaz',40,0,-17,1)]:
            E("gemArka()"); E("([al,cr,h,gp])=>{const [x,z]=gemXZ(60-al,cr),q=gemNok(x,z);Object.assign(F,{lat:q.lat,lon:q.lon,hdg:gemYon(),v:77,alt:F.gemi.h+GM_H+al*GM_EG+h+F.b.ground,vs:-4,gam:-.05,roll:0,gp,gc:gp})}",[al,cr,h,gp]); r=yur(250); T(ad+' pas gecer',not r['over'] and not r['yer'] and r['alt']>40,r)
        E("setAuto(true)"); r=yur(12000,"F.ground"); T('otopilota verince iner',r['ev']=='halat',r)
        bas('gemi',True); E("gemArka();F.gc=F.gp=0"); E("Object.assign(F,{alt:6,gam:-.1,vs:-8});input.y=-1"); r=yur(100); E("input.y=0"); T('denize degince kart',r['over'] and E("/Denize/.test($('card').textContent)")); E("[...$('cardB').children].at(-1).click()"); g.wait_for_timeout(300)
        T('temizlenir',E("!F&&opt.hava==='yagmur'&&opt.tod==='aksam'&&!GEM.m&&!GEM.isk&&!GEM.kop&&$('gorevK').hidden&&$('bGor').hidden"))
        bas('gemigece',True); T('gece',E("opt.tod==='gece'")); E("NIGHT.t=0;F.paused=false"); g.wait_for_timeout(1500); T('isiklar yanar',E("GEM.ga===true")); E("goHome()"); E("turBasla('paris')"); g.wait_for_function("F&&F.tur&&F.model"); T('turlar calisir',E("!F.gemi&&$('gorevK').hidden")); E("goHome()"); T('hata yok',not hata,hata)
    b.close()
print('hata',hata); print('sorunsuz',ok,*kotu)
