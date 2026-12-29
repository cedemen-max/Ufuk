# Manzara turları. akis: 6 tur baştan sona, kumandayı alma, durak atlama, ayarların geri gelmesi | bak <id> [gun|aksam]: görüntü kolajı (GERCEK=1 gerçek arazi ve binalarla, ağ ister)
import sys,os
if os.environ.get('GERCEK'): os.environ['SEHIR']='1'
import harness; from harness import *
if os.environ.get('GERCEK'):
    import subprocess,hashlib; O='/tmp/tur_ham/'; os.makedirs(O,exist_ok=True); T0=harness.ter
    def al(u):
        f=O+hashlib.md5(u.encode()).hexdigest()
        if not os.path.exists(f): open(f,'wb').write(subprocess.run(['curl','-sfL','--compressed','-m','12',u],capture_output=True).stdout)
        return open(f,'rb').read() or (os.remove(f) if os.path.exists(f) else None)
    harness.ter=lambda z,x,y:al(f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png') or T0(z,x,y)
    import json; UR=json.loads(al('https://tiles.openfreemap.org/planet'))['tiles'][0]
    harness.sehir=lambda z,x,y:al(UR.replace('{z}',str(z)).replace('{x}',str(x)).replace('{y}',str(y)))
mod=sys.argv[1] if len(sys.argv)>1 else 'akis'; iyi=0; hata=[]
OPT="if(!localStorage.getItem('ufuk.opt'))localStorage.setItem('ufuk.opt',JSON.stringify({q:'%s',v2:1,v3:1,snd:'0',trf:'0',gem:'0',yer:'0',tod:'gece',hava:'yagmur'}));"
def T(ad,t,x=''):
    global iyi; iyi+=bool(t); print(ad,x,'tamam' if t else 'SORUN',flush=True)
with sync_playwright() as p:
    if mod=='akis':
        b,g=open_page(p,w=390,h=844,touch=True,init=OPT%'1'); g.set_default_timeout(60000); g.on('pageerror',lambda e:hata.append(str(e)[:200]))
        g.evaluate("kaliteTick=()=>{}"); g.tap('#bTur'); T('liste',g.evaluate("$('turlarL').children.length===6&&!$('turlar').hidden")); g.screenshot(path='tr_liste.png'); g.keyboard.press('Escape'); T('kapandi',g.evaluate("$('turlar').hidden"))
        g.evaluate("window.gA=groundAt;groundAt=()=>0;0")   # sahte arazide New York'ta 900 m tepe var; gerçek araziyi tur_yol.mjs denetler
        for i in g.evaluate("TURLAR.map(t=>t.id)"):
            g.evaluate("id=>turBasla(id)",i); g.wait_for_function("F&&F.tur&&F.model"); r=g.evaluate("""()=>{F.paused=true;const S=[],s0=telSoyle;telSoyle=(k,x)=>{if(k==='tur')S.push(x.m)};let yan=0,al=1e9,j=0,sl=0;for(;j<30000&&!F.over&&!F.tur.son;j++){F.gNow=groundAt(F);step(.1);F.tur.ht=0;turTick(.1);if(j>200)yan=Math.max(yan,F.tur.yan);al=Math.min(al,F.alt-(elevAt(F,11)??-1e9));sl=Math.max(sl,Math.abs(F.roll))}telSoyle=s0;const D=F.tur.T.D;return{n:S.length,D:D.length,sira:S.every((m,i)=>i===0||D.findIndex(d=>d.tr===S[i-1])<D.findIndex(d=>d.tr===m)),yan:yan|0,al:al|0,dk:+(j/600).toFixed(1),bek:turDk(F.tur.T),kart:!$('card').hidden,yat:+(sl*57.3).toFixed(0),tod:opt.tod,hava:opt.hava,kay:store.get('opt').tod}}""")
            T(i,r['n']==r['D'] and r['sira'] and r['yan']<260 and r['al']>90 and r['kart'] and abs(r['dk']-r['bek'])<1.6 and r['yat']<32 and r['hava']=='0' and r['kay']=='gece',r); g.evaluate("goHome()")
        g.evaluate("groundAt=gA;0")
        T('ayar geri geldi',g.evaluate("opt.tod==='gece'&&opt.hava==='yagmur'&&!TUR.eski"))
        g.evaluate("turBasla('bogaz')"); g.wait_for_function("F&&F.tur&&F.model"); g.wait_for_timeout(1500); T('ekran',g.evaluate("/Ayasofya/.test($('pD').textContent)&&$('pF').textContent==='İstanbul Boğazı'"),g.evaluate("[$('pD').textContent,$('bSkip').textContent]"))
        T('kumanda',g.evaluate("(()=>{F.paused=true;setAuto(false);for(let j=0;j<250;j++){F.gNow=groundAt(F);input.x=.6;step(.1);turTick(.1)}input.x=0;const y=F.tur.yan;setAuto(true);for(let j=0;j<1500;j++){F.gNow=groundAt(F);step(.1);turTick(.1)}return y>150&&F.tur.yan<150&&F.phase==='nav'&&!F.over})()"),g.evaluate("F.tur.yan"))
        s0=g.evaluate("F.tur.s"); g.evaluate("F.tur.s=F.tur.T.D[6].s+100;F.tur.f=new Set([0,1,2,3,4,5,6]);turTick(1);hud()"); g.evaluate("F.paused=false;$('bSkip').click()"); g.wait_for_timeout(1500); T('durak atla',g.evaluate("dist(F,F.tur.T.D[7])<2100"),g.evaluate("dist(F,F.tur.T.D[7])|0"))
        g.evaluate("$('sTod').querySelector('[data-v=aksam]').click()"); T('ayar turda degisti',g.evaluate("opt.tod==='aksam'&&store.get('opt').tod==='aksam'&&store.get('opt').hava==='yagmur'")); T('yarim kalan ucus yazilmaz',g.evaluate("ucusYaz(),!store.get('ucus',null)"))
        g.evaluate("F.tur.s=F.tur.T.L;turTick(1)"); g.screenshot(path='tr_son.png'); g.evaluate("[...$('cardB').children].find(b=>/ havaalanına in/.test(b.textContent)).click()"); g.wait_for_timeout(1500); T('inise gecis',g.evaluate("!F.tur&&F.to&&F.to.icao==='LTFM'&&!!F.plan&&F.auto"))
        T('indi',g.evaluate("(()=>{F.paused=true;for(let j=0;j<40000&&!F.landed;j++){F.gNow=groundAt(F);step(.15)}return F.landed&&!!rwAt(F,0)})()")); g.evaluate("goHome()")
        g.evaluate("turBasla('kapadokya')"); g.wait_for_function("F&&F.tur&&TUR.bal"); g.wait_for_timeout(500); T('balon',g.evaluate("TUR.bal.length===4&&TUR.bal.reduce((t,b)=>t+b.L.length,0)>30")); n=g.evaluate("scene.primitives.length"); g.evaluate("goHome()"); T('temizlik',g.evaluate("!TUR.bal&&TUR.lab.length===0"),[n,g.evaluate("scene.primitives.length")])
        g.evaluate("startFlight(byCode.get('IST'),byCode.get('ESB'),PLANES[0],'park')"); g.wait_for_function("F&&F.model"); T('sonra normal ucus',g.evaluate("!F.tur&&['taksi','roll'].includes(F.phase)")); b.close(); print('hata',hata); print('sorunsuz',iyi)
    else:
        i=sys.argv[2]; b,g=open_page(p,w=844,h=390,touch=True,init=OPT%'2'); g.set_default_timeout(90000); g.on('pageerror',lambda e:print('HATA',str(e)[:300])); g.evaluate("kaliteTick=()=>{};W.resolutionScale=1.2;durTus=()=>{};0"); g.add_style_tag(content='#stick,#thr,#bEgim{visibility:hidden}'); g.evaluate("id=>turBasla(id)",i); g.wait_for_function("F&&F.tur&&F.model&&(!F.tur.T.balon||TUR.bal)")
        if len(sys.argv)>3: g.evaluate("t=>{opt.tod=t;NIGHT.t=0}",sys.argv[3])
        im=[]
        for k in range(g.evaluate("F.tur.T.D.length")):
            g.evaluate("k=>{const T=F.tur.T,s=Math.max(300,T.D[k].s-1100),n=turNokta(T,s);Object.assign(F,{lat:n.lat,lon:n.lon,alt:n.alt,hdg:n.hdg,roll:0,gam:0});F.tur.s=s;F.tur.bak=T.D[k];F.tur.f=new Set([...Array(k).keys()]);view.hdg=F.hdg;view.idle=9;F.paused=false;F.warp=1;TEL.q=[];telGizle(true)}",k); g.wait_for_timeout(5500); g.evaluate("F.paused=true"); g.wait_for_timeout(int(os.environ.get('BEKLE','4000'))); g.screenshot(path='tb.png'); im.append(Image.open('tb.png').convert('RGB'))
        o=Image.new('RGB',(1688,390*((len(im)+1)//2))); [o.paste(q,(j%2*844,j//2*390)) for j,q in enumerate(im)]; o.save(f'tr_{i}.png'); b.close()
