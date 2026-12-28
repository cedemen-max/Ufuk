# Görevler. t139.py akis → liste, elle uçuş, su alma, bırakma, ıskalama, halat, kart, temizlik; t139.py oto [yangin,kurtarma,koli] → otopilot görevi baştan sona yapar (GERCEK=1 gerçek arazi, ağ ister); t139.py bak <id> [masa] → go_<id>.png
import sys,os
if os.environ.get('GERCEK') or sys.argv[1:2]==['bak']: os.environ['GERCEK']=os.environ['SEHIR']='1'
from harness import *
import harness
G=os.environ.get('GERCEK')
if G:
    import subprocess,hashlib,json; O='/tmp/tur_ham/'; os.makedirs(O,exist_ok=True); T0=harness.ter
    def al(u):
        f=O+hashlib.md5(u.encode()).hexdigest()
        if not os.path.exists(f):
            v=subprocess.run(['curl','-sfL','--compressed','-m','12',u],capture_output=True).stdout
            if not v: return None
            open(f,'wb').write(v)
        return open(f,'rb').read()
    harness.ter=lambda z,x,y:al(f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png') or T0(z,x,y)
    UR=json.loads(al('https://tiles.openfreemap.org/planet'))['tiles'][0]
    harness.sehir=lambda z,x,y:al(UR.replace('{z}',str(z)).replace('{x}',str(x)).replace('{y}',str(y)))
mod=sys.argv[1] if len(sys.argv)>1 else 'akis'; ok=0; kotu=[]; hata=[]
def T(ad,v,x=''):
    global ok; print(ad,x,'' if v else 'SORUN',flush=True); ok+=bool(v); v or kotu.append(ad)
OPT="localStorage.setItem('ufuk.opt',JSON.stringify({q:'%s',v2:1,v3:1,snd:'0',trf:'0',yer:'0',tod:'aksam',hava:'yagmur',tel:'%s',etki:'1',reh:'tr',rehG:'0'}));"%('2' if mod=='bak' else '1','tr' if mod=='bak' else '0')
HIZ="""(n)=>{let en=1e9;for(let i=0;i<n&&F&&!F.over&&!F.gor.bit;i++){if(i%3===0){const h=groundAt(F)??elevAt(F,12);if(h!==undefined)F.gNow=h}step(.05);F.eff=1;gorTick(.05);en=Math.min(en,F.alt-F.gs)}return [!!F.gor.bit,F.over,en,F.gor.s|0,+F.gor.su.toFixed(2),+F.gor.ates.toFixed(2),F.gor.say,F.gor.hd.filter(h=>h.ok).length,F.gor.al,F.t|0,F.alt-F.gs|0,F.gor.yan|0]}"""
GIR="(id,e)=>gorBasla(id,e)"
with sync_playwright() as p:
    M=sys.argv[-1]=='masa'; b,g=open_page(p,w=1280 if M else 393,h=760 if M else 659,touch=not M,dpr=1,init=OPT); E=g.evaluate; g.on('pageerror',lambda e:hata.append(str(e)[:300])); g.set_default_timeout(60000)
    if mod=='bak': g.add_style_tag(content='#bDevam{display:none!important}')
    def bas(id,e): E("([i,e])=>gorBasla(i,e)",[id,e]); g.wait_for_function("F&&F.gor&&F.model"); g.wait_for_timeout(9000 if G else 700); E("F.paused=true")
    if mod=='oto':
        for id in (sys.argv[2].split(',') if len(sys.argv)>2 else ['yangin','kurtarma','koli']):
            if os.environ.get('BAS'): E('([i,b])=>{GOREVLER.find(t=>t.id===i).bas=b}',[id,float(os.environ['BAS'])])
            bas(id,False); E("F.paused=false;W.useDefaultRenderLoop!==undefined"); en=1e9
            for k in range(70):
                r=E(HIZ,200 if G else 400); en=min(en,r[2])
                if r[0] or r[1]: break
                if os.environ.get('YAZ'): print(r)
                g.wait_for_timeout(700 if G else 30)
            T(id,r[0] and (id=='kurtarma' and r[8]==1 or id=='yangin' and r[5]==0 and r[6]<=3 or id=='koli' and r[7]==3 and r[6]<=4),r); g.wait_for_timeout(5500); T(id+' kart',E("F.over&&!$('card').hidden"),E("$('card').innerText").replace('\n',' | ')[:170]); E("goHome()")
    elif mod=='bak':
        id=sys.argv[2]; I=[]
        def cek(b=2500): g.wait_for_timeout(b); g.screenshot(path=f'gz_{id}.png'); i=Image.open(f'gz_{id}.png').convert('RGB'); I.append(i.resize((int(i.width*620/i.height),620)))
        def don(): E("F.paused=true;F.gNow=groundAt(F);F.gs=F.gNow??F.gs;view.hdg=F.hdg;view.yaw=0;hudT=0")
        if id=='liste':
            cek(); g.tap('#bTur'); g.tap('#turT [data-m=gorev]'); cek(900); g.set_viewport_size({'width':734,'height':343}); cek(900); E("closeSheets()"); cek(900)
        else:
            bas(id,True); cek(1000)
            if not M: g.set_viewport_size({'width':734,'height':343}); E("$('telsiz').hidden=false;$('telsiz').querySelector('b').textContent='Rehber';$('telsiz').querySelector('span').textContent='Yamaçta orman yangını var. Önce gölden su alacağız: suyun üstünde alçal ve gövdeyi suya değdir.';TEL.bit=1e12;TEL.son={}"); cek(1200); g.set_viewport_size({'width':393,'height':659}); cek(900); E("$('telsiz').hidden=true")
            KOY="([la,lo,h,yon,geri,v])=>{const p={lat:la*D2R,lon:lo*D2R},q=dest(p,yon*D2R+Math.PI,geri);Object.assign(F,{lat:q.lat,lon:q.lon,hdg:yon*D2R,alt:h,v,roll:0,gam:0,vs:0,gNow:undefined});view.hdg=F.hdg;nearT=0;F.paused=true}"
            if id=='yangin':
                E(KOY,[36.926,28.6572,.2,180,0,58]); E("F.alt=F.b.ground-2"); cek(9000); E("F.gor.su=1"); E(KOY,[36.926,28.606,480,0,900,60]); cek(9000); E(KOY,[36.926,28.606,470,0,300,60]); E("F.paused=false;gorBirak()"); g.wait_for_timeout(1300); E("F.paused=true"); cek(300); E("F.gor.ates=.45;view.yaw=.8"); E(KOY,[36.926,28.606,330,-90,650,60]); cek(4000)
            elif id=='kurtarma':
                E(KOY,[47.315,11.3942,2400,48,1500,30]); cek(12000); E(KOY,[47.315,11.3942,2172,48,6,0]); E("F.gor.as=.42"); cek(6000); E("F.gor.as=.75;view.zoom=.7;view.yaw=1.2"); cek(1500); E("F.gor.al=1;F.gor.as=0;view.zoom=1"); E(KOY,[47.25963,11.38566,610,200,90,8]); cek(14000)
            else:
                E(KOY,[39.34878,39.12667,1390,48,700,92]); cek(12000); E(KOY,[39.34878,39.12667,1390,48,150,92]); E("F.paused=false;gorBirak()"); g.wait_for_timeout(1800); E("F.paused=true"); cek(300); E("view.yaw=2.6;view.zoom=1.4"); E(KOY,[39.34878,39.12667,1330,48,-40,92]); cek(3000)
        W=Image.new('RGB',(sum(i.width+6 for i in I),620)); x=0
        for i in I: W.paste(i,(x,0)); x+=i.width+6
        W.save(f'go_{id}.png')
    else:
        g.tap('#bTur'); g.wait_for_timeout(500); g.tap('#turT [data-m=gorev]'); T('gorev listesi',E("$('turlarL').querySelectorAll('.zi').length")==3); g.wait_for_timeout(500); g.tap('[data-g=yangin][data-e="1"]'); g.wait_for_function("F&&F.gor&&F.model"); g.wait_for_timeout(900)
        T('elle baslar',E("!F.auto&&!F.to")); T('hava ve saat gecici',E("opt.hava==='0'&&opt.tod==='gun'&&TUR.eski.hava==='yagmur'")); T('gosterge karti',E("!$('gorevK').hidden&&/Göl/.test($('gorevK').textContent)"),E("$('gorevK').textContent")); T('su yokken birakma tusu yok',E("$('bGor').hidden"))
        T('okuldan kalan yok, kol gorunur',E("getComputedStyle($('stick')).display!=='none'") if E("!!$('stick')") else True); E("ucusYaz()"); T('yarim ucus yazilmaz',E("!store.get('ucus',null)"))
        r=E("""()=>{F.paused=true;F.ground=F.landed=false;F.phase='nav';const q=F.gor.T.sn;F.lat=q[0]*D2R+.0002;F.lon=q[1]*D2R;F.hdg=Math.PI;F.gs=F.gNow=groundAt(F)??0;F.alt=F.gs+F.b.ground+3;F.v=50;F.thr=.5;F.gam=-.05;F.vs=-2;F.eff=1;F.paused=false;let y=0;for(let i=0;i<200;i++){F.gNow=F.gs;step(.05);gorTick(.05);y=Math.max(y,F.ground?1:0);F.gam=Math.min(F.gam,0)}hud();return [F.gor.su,y,F.over,F.v]}"""); T('suya degerek dolar, inis sayilmaz',r[0]==1 and r[1]==0 and not r[2],r); T('birakma tusu cikar',E("!$('bGor').hidden"))
        KOY="(x)=>{const h=F.gor.hd[0];F.hdg=0;F.v=55;F.roll=F.gam=F.vs=0;F.gor.bt=-9;const g=h.z??0;F.gs=F.gNow=g;F.alt=g+60;const q=dest(h,Math.PI,gorDus(g).d+x);F.lat=q.lat;F.lon=q.lon;gorCiz(0,1);hud();return [F.gor.ns,$('bGor').className]}"
        r=E(KOY,0); T('halka yesil',r[0] and 'simdi' in r[1],r); r=E(KOY,900); T('uzakta sari',not r[0],r)
        E("window.__b=F.gor.ates"); g.tap('#bGor'); r=E("()=>{for(let i=0;i<200;i++){F.gNow=F.gs;gorTick(.05)}return [F.gor.su,F.gor.ates,F.gor.say]}"); T('iskalayinca yangin surer',r==[0,1,1],r)
        for i in range(2): E("F.gor.su=1"); E(KOY,0); E("gorBirak()"); r=E("()=>{for(let i=0;i<120;i++){F.eff=1;gorTick(.05)}return [F.gor.ates,F.gor.bit||0]}")
        T('iki isabette soner',r==[0,1],r); g.wait_for_timeout(4500); T('kart',E("F.over&&/söndü/.test($('card').textContent)"),E("$('card').innerText").replace('\n',' | ')[:160]); E("[...$('cardB').children].at(-1).click()"); g.wait_for_timeout(300)
        T('temizlenir',E("!F&&opt.hava==='yagmur'&&opt.tod==='aksam'&&!GOR.b&&!GOR.m.length&&$('gorevK').hidden&&$('bGor').hidden"))
        bas('kurtarma',True); E("F.paused=false"); r=E("""()=>{const h=F.gor.hd[0],g=h.z??groundAt(h)??0;F.lat=h.lat+1e-6;F.lon=h.lon;F.v=0;F.thr=0;F.roll=0;F.gs=F.gNow=g;F.alt=g+25;let en=0;for(let i=0;i<400&&!F.gor.al;i++){F.gNow=g;F.eff=1;step(.05);gorTick(.05);en=Math.max(en,F.gor.as)}return [F.gor.al,en,F.ground]}"""); T('halatla alinir',r[0]==1,r); hud=E("hud(),$('gorevK').textContent"); T('ambulansa yonelir','Ambulans' in hud,hud)
        r=E("""()=>{const h=F.gor.hd[1],g=elevAt(h,12)??h.z??0;F.t=Math.max(F.t,20);F.lat=h.lat;F.lon=h.lon;F.v=0;F.gs=F.gNow=g;F.alt=g+F.b.ground+1;F.vs=-1;for(let i=0;i<200&&!F.gor.bit;i++){input.y=-.2;F.gNow=g;step(.05);gorTick(.05)}input.y=0;return [F.gor.bit,F.ground]}"""); T('dairede biter',r[0]==1,r); g.wait_for_timeout(2500); T('kurtarma karti',E("/güvende/.test($('card').textContent)")); T('deftere yazilmaz',E("defter().length")==0)
        bas('koli',True); E("F.paused=false"); r=E("""()=>{const L=[];for(const x of [0,600,0,0]){const R=F.gor,h=gorHedef(),g=h.z??0;F.hdg=1;F.v=90;F.roll=F.gam=0;R.bt=-9;F.gs=F.gNow=g;F.alt=g+110;const q=dest(h,1+Math.PI,gorDus(g).d+x);F.lat=q.lat;F.lon=q.lon;gorBirak();for(let i=0;i<700&&R.d.some(o=>!o.v);i++)gorTick(.05);L.push([h.ad,h.ok])}return [L,F.gor.bit,F.gor.say]}"""); T('koliler',[x[1] for x in r[0]]==[1,0,1,1] and r[1]==1,r); g.wait_for_timeout(4500); T('koli karti',E("/Üç köye/.test($('card').textContent)")); E("$('cardB').firstElementChild.click()"); g.wait_for_function("F&&F.gor&&!F.over&&F.model"); T('yeniden baslar',E("F.gor.say===0&&F.gor.hd.every(h=>!h.ok)")); E("crash()"); T('carpinca kart',E("/çarptın/.test($('card').textContent)")); E("goHome()")
        E("turBasla('paris')"); g.wait_for_function("F&&F.tur&&F.model"); T('turlar calisir',E("!F.gor&&$('gorevK').hidden")); E("goHome()"); T('hata yok',not hata,hata)
    b.close()
print('hata',hata); print('sorunsuz',ok,*kotu)
