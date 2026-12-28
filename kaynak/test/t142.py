# Kaza fiziği. t142.py akis → kademeler, kopma, suya iniş, geri sarma, ayar, temizlik; t142.py ucak [id,id] → her uçakta sert çarpma; t142.py bak [uçak] [sert|kanat|yamac] [masa] → kz_<uçak>.png
import sys,os
from harness import *
mod=sys.argv[1] if len(sys.argv)>1 else 'akis'; ok=0; kotu=[]; hata=[]
def T(ad,v,x=''):
    global ok; print(ad,x,'' if v else 'SORUN',flush=True); ok+=bool(v); v or kotu.append(ad)
OPT="localStorage.setItem('ufuk.opt',JSON.stringify({q:'%s',v2:1,v3:1,snd:'0',trf:'0',yer:'0',hava:'0',tel:'0',reh:'tr',rehG:'0'}));"%('2' if mod=='bak' else '1')
BAS="""async([id,o])=>{sel.from=byCode.get('LTBA')||byCode.get('ISL')||byCode.get('IST');sel.to=null;sel.plane=PLANES.find(p=>p.id===id);await startFlight(sel.from,null,sel.plane,'hava');}"""
# uçağı yere yakın, verilen alçalma ve yatışla bırak; adımlar elle atılır
KOY="""([sink,rol,v,h])=>{const P=F.P;F.auto=false;F.phase='nav';F.gp=F.gc=1;F.hold=0;const g=groundAt(F);F.gs=F.gNow=g;F.alt=g+F.b.ground+(h||3);F.v=v||Math.max(P.vr*1.1,30);F.roll=rol*D2R;F.vs=-sink;F.gam=-Math.asin(sink/F.v);F.pit=F.gam;F.thr=.3;input.x=input.y=0;return g}"""
ADIM="""(n)=>{for(let i=0;i<n&&!F.over;i++){const g=groundAt(F);if(g!==undefined&&!F.kz)F.gNow=g;step(.033);if(F.kz&&F.kz.bit)break}const K=F.kz;return {kz:!!K,belly:!!F.belly,kir:!!F.kir,gr:F.ground,t:K?+K.t.toFixed(1):0,kop:K?K.kop:[],hz:K?+K.hz.toFixed(1):0,ne:K&&K.ne,yer:K?+dist({lat:K.lat,lon:K.lon},F).toFixed(0):0,yuk:K?K.G.map(g=>+(g.p[2]-kzZemin(K,g.p[0],g.p[1]).h).toFixed(1)):[],nan:K?K.G.some(g=>!g.p.concat(...g.R).every(Number.isFinite)):false}}"""
with sync_playwright() as p:
    M=sys.argv[-1]=='masa'; b,g=open_page(p,w=1280 if M else 393,h=760 if M else 659,touch=not M,dpr=1,init=OPT); E=g.evaluate; g.on('pageerror',lambda e:hata.append(str(e)[:300])); g.set_default_timeout(90000)
    def bas(id): E(BAS,[id,0]); g.wait_for_function("F&&F.model&&F.model.ready"); g.wait_for_timeout(500); E("F.paused=true")
    def hazir(): E("kazaHazirla()"); g.wait_for_function("kzHazir()&&KZ.mod.every(m=>m.ready)")
    if mod=='bak':
        g.add_style_tag(content='#bDevam{display:none!important}')
        id=sys.argv[2]; tur=sys.argv[3] if len(sys.argv)>3 else 'sert'; bas(id); hazir()
        E("F.lat=.72;F.lon=.5"); g.wait_for_timeout(5000)
        E("window.kzOyna=()=>{F.paused=false;kazaTick(.033);F.paused=true}"); L=E("kzL(F.P)"); E(KOY,{'sert':[L*2.1,-4,0,3],'kanat':[L*.7,38,0,3],'hafif':[L*1.15,2,0,2]}[tur]); K=[]
        for i,t in enumerate([.4,.3,.5,1,3,7]):
            r=E(ADIM.replace('step(.033)','step(.033);place(.033);kzOyna()'),int(t/.033)); g.wait_for_timeout(100)
            E("()=>{const P=F.paused;F.paused=false;const s=step;window._d=1;F.paused=P;hudT=0}"); E("0"); g.wait_for_timeout(1300); K.append(Image.open(io.BytesIO(g.screenshot()))); print(r)
        w,h=K[0].size; o=Image.new('RGB',(w*3,h*2)); [o.paste(k,(i%3*w,i//3*h)) for i,k in enumerate(K)]; o.save(f'kz_{id}.png')
    if mod=='ucak':
        for id in sys.argv[2].split(','):
            bas(id); hazir(); L=E("kzL(F.P)"); E(KOY,[L*2.3,10,0,3]); r=E(ADIM,500); r['kart']=E("(kazaKart(),document.querySelector('#card h2').textContent)")
            T(id+' sert',r['kz'] and not r['nan'] and (r['kop'] or L<6.1 or id=='helikopter') and r['hz']<1.5 and max(r['yuk'])<12 and min(r['yuk'])>-1.2 and r['yer']<600,r)
            E("yukaridan();F.paused=true"); T(id+' toparlandi',E("!F.kz&&!KZ.mod&&!F.over&&!F.ground&&F.auto&&F.alt-F.gs>500&&(!F.model._boya||F.model._boya.uniforms.u_kb.value.x===0)"))
            E("goHome()")
    if mod=='akis':
        bas('dargovde'); L=E("kzL(F.P)")
        E(KOY,[2,3,0,1]); r=E(ADIM,60); T('yumusak inis',r['gr'] and not r['kz'] and not r['belly'],r); E("yukaridan();F.paused=true")
        E(KOY,[L*.96,2,0,.6]); r=E(ADIM,40); T('tekerlek kirildi',r['belly'] and r['kir'] and not r['kz'],r); E("F.paused=false"); g.wait_for_timeout(1200); T('kivilcim',E("KZ.p.some(q=>q&&q.k)")); E("F.paused=true"); E(ADIM,1500); T('kart',E("[F.over,document.querySelector('#card h2').textContent]")==[True,'Tekerlekler kırıldı'])
        E("document.getElementById('card').hidden=true;yukaridan();F.paused=true;KZ.iz=[]"); E("F.auto=false;for(let i=0;i<30;i++){F.t+=1;F.alt=F.gs+900-i;kzKayit()}"); hazir(); t0=E("[F.t,F.alt,F.yk.k]")
        E(KOY,[L*2.3,-6,0,3]); E(ADIM,20); T('kaza basladi',E("!!F.kz&&F.crash===1&&view.mode===0&&document.getElementById('hud').classList.contains('kaza')")); T('tuslar kapali',E("(setAuto(true),setView(1),!F.auto&&view.mode===0)")); r=E(ADIM,500); T('patladi',E("F.kz.pt>0&&KZ.p.some(q=>q&&q.al)||F.kz.pt>0")); T('parcalandi',len(r['kop'])>0 and r['hz']<1.5,r)
        E("F.paused=false"); g.wait_for_timeout(900); T('kartta herkes iyi',E("/Kimseye bir şey olmadı/.test(document.getElementById('card').innerText)")); T('sonuc karti',E("F.over&&document.querySelectorAll('#cardB button').length===4"),E("document.getElementById('card').innerText").replace('\n',' | ')); T('deftere yazilmaz',E("!F.def&&!F.landed")); T('yarim ucus yazilmaz',E("(localStorage.removeItem('ufuk.ucus'),ucusYaz(),!localStorage.getItem('ufuk.ucus'))"))
        g.screenshot(path='kz_kart.png'); E("document.querySelector('#cardB button').click();F.paused=true"); a=E("[F.t,F.alt-F.gs,!!F.kz,F.over,F.auto,F.ground,document.getElementById('hud').classList.contains('kaza')]"); T('15 saniye geri',14<t0[0]-a[0]<18 and a[1]>500 and a[2:]==[False]*5,[t0,a])
        E("F.paused=false"); g.wait_for_timeout(600); T('ucus suruyor',E("!F.over&&F.model.show&&!KZ.mod")); E("F.paused=true")
        E(KOY,[L*.5,40,0,2]); E('input.x=1'); r=E(ADIM,30); E('input.x=0'); T('kanat degdi',r['kz'] and r['ne']=='kanat',r); E("yukaridan();F.paused=true")
        E("window._g=groundAt;window._f=flatAt;const o={lat:F.lat,lon:F.lon},z=groundAt(F),h=F.hdg;flatAt=()=>undefined;rwAt=()=>null;groundAt=p=>{const d=dist(o,p),c=Math.cos(course(o,p)-h);return z+Math.max(0,(d*c-150)*.5)};0"); E(KOY,[1,0,110,20]); E("F.gam=0;F.vs=0"); r=E(ADIM,700); T('yamaca carpti',r['kz'] and r['ne']=='yamac' and not r['nan'],r); E("yukaridan();F.paused=true")
        E("groundAt=()=>0;elevAt=()=>0;nearAir=()=>[];F.gs=0;0"); E(KOY,[2,1,0,.4]); r=E(ADIM,600); T('suda patlama yok',E('!F.kz.pt')); T('suya inis yuzuyor',r['kz'] and not r['kop'] and r['hz']<2 and -2<r['yuk'][0]<4,r); E("kazaKart()"); T('su karti',E("document.querySelector('#card h2').textContent")=='Suya indin'); E("yukaridan();F.paused=true")
        E("groundAt=_g;opt.kaza='2'"); E(KOY,[L*2.3,-6,0,3]); E(ADIM,300); T('patlamasiz ayar',E('!!F.kz&&!F.kz.pt')); E("opt.kaza='1';yukaridan();F.paused=true"); E(KOY,[L*2.3,-6,0,3]); E('F.yk.k=0'); E(ADIM,300); T('yakitsiz patlamaz',E('!!F.kz&&!F.kz.pt')); E("yukaridan();F.paused=true"); E("groundAt=()=>0;0")
        E("F.auto=true"); E(KOY.replace('F.auto=false','F.auto=true').replace("F.phase='nav'","F.phase='nav'"),[L*2.3,0,0,2]); r=E(ADIM,40); T('otopilot kaza yapmaz',not r['kz'],r)
        E("opt.kaza='0';yukaridan();F.paused=true"); E(KOY,[L*2.3,0,0,2]); r=E(ADIM,40); T('kolay ayar',not r['kz'] and E("document.querySelector('#card h2').textContent")=='Yere çarptın',r); E("goHome()"); T('ana ekran temiz',E("!F&&!KZ.mod&&!KZ.p.length"))
    print('hata',hata)
    if kotu: print('SORUNLAR',kotu)
    if mod!='bak': print('sorunsuz',ok)
    b.close()
