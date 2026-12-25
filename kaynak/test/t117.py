# Havanın uçuşa etkisi ve konuşmalar.
# t117.py ruzgar [id,id]  → her uçak, 4 yönden en sert rüzgâr ve türbülansla otopilot inişi. Beklenen: sorunsuz 52
# t117.py akis            → ayarlar, elle sürüklenme, pas geçme, konuşma sırası, dil, sessizlik. Beklenen: sorunsuz 24
# t117.py bak             → rz_bak.png: yazı, alet göstergesi, kokpit ekranları, ayarlar
from harness import *
mod=sys.argv[1] if len(sys.argv)>1 else 'akis'; hata=[]; iyi=0
OPT="localStorage.setItem('ufuk.opt',JSON.stringify({q:'2',v2:1,v3:1,snd:'%s',trf:'0',tod:'gun',canli:'0',hava:'%s'}));"%('1' if mod=='akis' else '0','firtina' if mod!='bak' else 'gercek')
SES="""(()=>{ window.KON=[]; const V=[{lang:'tr-TR',name:'t1',localService:true},{lang:'tr-TR',name:'t2',localService:true},{lang:'en-US',name:'e1',localService:true}];
 class U{constructor(t){this.text=t}} window.SpeechSynthesisUtterance=U; Object.defineProperty(window,'speechSynthesis',{value:{getVoices:()=>window.SESYOK?[{lang:'de-DE',name:'d'}]:V,speak(u){KON.push([u.lang||'',u.text]);setTimeout(()=>u.onend&&u.onend(),60)},cancel(){},addEventListener(){},speaking:false}}); })();"""
RUZ="""async(ids)=>{ W.useDefaultRenderLoop=false; scene.preUpdate.removeEventListener(tick); const out=[]; for (const id of ids) { const P=PLANES.find(p=>p.id===id); for (const a of [0,90,200,300]) {
 await startFlight(byCode.get('AYT'),byCode.get('COV'),P,'hava'); await apInfo(byCode.get('COV')); apGround(info(byCode.get('COV'))); setPlan(); const p=F.plan, s=p.D*1.7, q=dest(p,p.hdg+Math.PI+.35,s); Object.assign(F,{lat:q.lat,lon:q.lon,hdg:p.hdg-.5,v:P.heli?30:P.vr*1.3,alt:p.el+s*.0524,phase:'nav',auto:true});
 RZ.F=F; let td=null,mxcr=0; const y=p.hdg+a*D2R; for (let k=0;k<60000&&!F.over;k++) { const g=flatAt(F,0,true); F.gNow=g!==undefined?g:11; RZ.v=rzSinir(P); RZ.y=y; RZ.tb=.5; const w=F.ground; step(.05); const b=wrap(course(p,F)-p.hdg), d=dist(F,p), c=d*Math.sin(b); if (F.ground&&!w&&!td) td={cr:c,al:d*Math.cos(b),h:wrap(F.hdg-p.hdg)*R2D,s:F.sink||0}; if (F.ground&&F.v>20&&F.phase==='stop') mxcr=Math.max(mxcr,Math.abs(c)); }
 const g=p.r?p.r.w/2:25, ok=P.heli?!!F.over&&!F.crash&&dist(F,p)<30:!!td&&!F.crash&&Math.abs(td.cr)<g*.6&&Math.abs(td.h)<8&&td.al>-300&&td.al<p.len*.5&&!(F.go>0); out.push([id,a,ok,td&&Object.values(td).map(v=>+v.toFixed(1)),F.go||0,F.phase]); $('card').hidden=true; } } return out }"""
with sync_playwright() as p:
    kw=dict(w=390,h=844,touch=True,dpr=2 if mod=='bak' else 1)
    if mod=='ruzgar': b,g=open_page(p,url='https://site.test/ufuk/',init=OPT)
    else: b,g=open_page(p,init=OPT+SES,**kw)
    g.set_default_timeout(60000); g.on('pageerror',lambda e:hata.append(str(e)[:400]))
    if mod=='ruzgar':
        g.evaluate('()=>{'+open('mock.js').read()+open('cov.js').read()+';elevAt=p=>11;}'); ids=sys.argv[2].split(',') if len(sys.argv)>2 else g.evaluate("PLANES.map(p=>p.id)")
        for i in ids:
            for r in g.evaluate(RUZ,[i]): iyi+=bool(r[2]); print(*r,'' if r[2] else 'SORUN',flush=True)
        print('hata',hata); print('sorunsuz',iyi-(1 if hata else 0)); b.close(); sys.exit()
    def de(ad,ok,ek=''):
        global iyi; iyi+=bool(ok); print(ad,'tamam' if ok else 'SORUN',ek,flush=True)
    UC=lambda i,a='IST',b_='ADB',m='hava':(g.evaluate(f"sel.plane=PLANES.find(p=>p.id==='{i}');startFlight(byCode.get('{a}'),byCode.get('{b_}'),sel.plane,'{m}')"),g.wait_for_function('F&&F.model&&F.model._gercek'))
    bek=lambda k,t=20000:(lambda:[g.wait_for_function(k,timeout=t),True][1])
    def ol(k,t=20000):
        try: g.wait_for_function(k,timeout=t); return True
        except Exception: return False
    g.evaluate("kaliteTick=()=>{};W.resolutionScale=%s"%('.6' if mod=='bak' else '.3'))
    FIN="(()=>{setPlan();const p=F.plan,s=%s,q=dest(p,p.hdg+Math.PI,s);Object.assign(F,{lat:q.lat,lon:q.lon,hdg:p.hdg,v:p.vapp*1.05,alt:p.el+s*.0524+F.b.ground,phase:'final',left:s,landed:false,ground:false,roll:0,gam:-.05,gp:1,gc:1});view.hdg=F.hdg})()"
    if mod=='bak':
        im=[]; UC('dargovde'); g.evaluate("telSil=()=>{}"); 
        def cek(): g.screenshot(path='rz_k.png'); im.append(Image.open('rz_k.png').convert('RGB').resize((im and 390 or 390,844) if g.viewport_size['width']<500 else (844,390)))
        g.wait_for_timeout(3000); g.evaluate("setAuto(false);"+FIN%7000); g.evaluate("TEL.q=[];TEL.bit=0;telSoyle('inis',{p:'16R',z:{v:9,y:3.6},yer:F.to})"); g.wait_for_timeout(1500); cek()
        g.evaluate("TEL.q=[];TEL.bit=0;setView(1);"+FIN%6000+";telSoyle('hosgeldin',{d:45,h:{ad:'yagmur',isi:7}})"); g.wait_for_timeout(5000); g.evaluate(FIN%6000+";F.plan&&(F.hdg+=.02)"); g.wait_for_timeout(900); cek()
        g.evaluate("setView(0);setAuto(true);"+FIN%2500+";TEL.q=[];TEL.bit=0;telSoyle('hazir')"); g.wait_for_timeout(700); cek()
        g.set_viewport_size({'width':844,'height':390}); g.evaluate("setAuto(false);"+FIN%7000+";TEL.q=[];TEL.bit=0;telSoyle('trafik',{a:2,m:7,y:'300 metre yukarıda',t:'yolcu jeti'})"); g.wait_for_timeout(1500); cek()
        g.set_viewport_size({'width':1280,'height':720}); g.evaluate("setAuto(false);"+FIN%7000+";TEL.q=[];TEL.bit=0;telSoyle('alcal',{h:{ad:'yagmur',isi:7}})"); g.wait_for_timeout(1500); g.screenshot(path='rz_k.png'); im.append(Image.open('rz_k.png').convert('RGB').resize((844,475)))
        o=Image.new('RGB',(390*3+844,875)); [o.paste(q,(k*390,0)) for k,q in enumerate(im[:3])]; o.paste(im[3],(1170,0)); o.paste(im[4],(1170,395)); o.save('rz_bak.png'); print('hata',hata)
    else:
        # sürüklenme: elle, fırtına
        UC('dargovde'); de('ruzgar kurulur',ol("RZ.v>13&&RZ.tb>.2",60000),g.evaluate("[RZ.v,RZ.tb]"))
        SUR="(()=>{const s={...F};F.auto=false;input.x=input.y=input.kx=input.ky=0;F.roll=0;F.gam=0;F.alt=F.gs+1500;RZ.y=F.hdg+Math.PI/2;const tb=RZ.tb;RZ.tb=0;const a={lat:F.lat,lon:F.lon},h=F.hdg;for(let i=0;i<200;i++)step(.05);const c=wrap(course(a,F)-h)*R2D;Object.assign(F,s);RZ.tb=tb;return c})()"
        r=g.evaluate(SUR); de('sagdan ruzgar sola surukler',-14<r<-3,r)
        g.evaluate("$('sEtki').querySelector('[data-v=\"0\"]').click()"); de('kolayda ruzgar kesilir',ol("RZ.v<.04&&RZ.tb<.01",60000)); r=g.evaluate(SUR); de('kolayda suruklenme yok',abs(r)<.05,r); de('kolayda gorunum durur',g.evaluate("HV.d.y>.5&&HV.p.show"))
        g.evaluate("$('sEtki').querySelector('[data-v=\"1\"]').click();$('sHava').querySelector('[data-v=\"0\"]').click()"); g.wait_for_timeout(1200); de('hava kapaliyken ruzgar yok',g.evaluate("RZ.v<.1&&rzAlan(F.to)===null"))
        g.evaluate("$('sHava').querySelector('[data-v=gercek]').click()"); de('gercek havada olculen ruzgar',ol("RZ.v>6.4&&RZ.v<6.9&&Math.abs(wrap(RZ.y-210*D2R))<.05",60000),g.evaluate("[RZ.v,RZ.y*R2D]"))
        r=g.evaluate("(()=>{const a=byCode.get('ADB');RZ.var={a,h:{ruz:60,yon:0}};const P=F.P,h=[];for(const y of [0,180]){RZ.var.h.yon=y;const e=runwayEnd(a,Math.PI/2,P,false);h.push(Math.cos(y*D2R-e.hdg)*Math.cos(0))}return h})()"); de('pist ruzgara karsi secilir',min(r)>-.35,r)
        # pas geçme
        g.evaluate("setAuto(true);"+FIN%3500); de('pas gec tusu',ol("!$('bSkip').hidden&&$('bSkip').textContent.includes('Pas geç')")); g.evaluate("$('bSkip').click()"); de('tirmanir',g.evaluate("F.phase==='climb'&&F.auto") and ol("F.vs>1",30000)); de('pas gecince kule yanitlar',ol("KON.some(k=>/pas geçtiğiniz/.test(k[1]))",30000)); r=g.evaluate("(()=>{RZ.F=F;for(let i=0;i<30000&&!F.over;i++){const x=flatAt(F,0,true);F.gNow=x!==undefined?x:F.gs;step(.05)}return [!!F.over,!!F.crash,F.landed,F.go]})()"); de('yeniden yaklasip iner',r[0] and not r[1] and r[2] and not r[3],r); g.evaluate("$('card').hidden=true")
        # konuşma sırası
        g.evaluate("KON.length=0"); UC('dargovde',m='pist'); de('kalkis izni',ol("KON.some(k=>/kalkış serbest/.test(k[1]))",30000)); r=g.evaluate("KON.find(k=>/kalkış serbest/.test(k[1]))"); de('ruzgar okunur, rakam rakam',bool(re.search('sıfır derece, .*kilometre',r[1])) and 'tr' in r[0],r); de('yazi cikar',g.evaluate("!$('telsiz').hidden&&$('telsiz').textContent.length>10")); de('kabin yerlerinize',ol("KON.some(k=>/yerlerinize/.test(k[1]))",30000))
        g.evaluate(FIN%6500); de('inis izni',ol("KON.some(k=>/iniş serbest/.test(k[1]))",40000)); de('inis hazirligi',ol("KON.some(k=>/dikleştirin/.test(k[1]))",40000),g.evaluate("KON.map(k=>k[1])"))
        g.evaluate("setView(2);KON.length=0;TEL.q=[];TEL.bit=0;telSoyle('inis',{p:'1'});telSoyle('hazir')"); g.wait_for_timeout(2500); de('kabinde kule duyulmaz',g.evaluate("KON.length===1&&/dikle/.test(KON[0][1])"),g.evaluate("KON")); g.evaluate("setView(0)")
        g.evaluate("document.getElementById('sTel').querySelector('[data-v=en]').click();KON.length=0;TEL.bit=0;telSoyle('inis',{p:'34L',yer:F.to})"); de('ingilizce',ol("KON.some(k=>/^en/.test(k[0])&&/three four left, cleared to land/.test(k[1]))"),g.evaluate("KON"))
        g.evaluate("window.SESYOK=1;TEL.ses={};KON.length=0;TEL.q=[];TEL.bit=0;telSoyle('hazir')"); g.wait_for_timeout(1500); de('ses yoksa yalniz yazi',g.evaluate("KON.length===0&&!$('telsiz').hidden")); g.evaluate("SESYOK=0;TEL.ses={}")
        g.evaluate("KON.length=0;F.eff=8;F.warp=10;TEL.q=[];TEL.bit=0;telOku({L:'en',kim:'K',oku:'x'})"); de('hizli zamanda susar',g.evaluate("(()=>{F.eff=8;telOku({L:'en',kim:'K',oku:'x'});return KON.length===0})()")); g.evaluate("F.warp=1")
        g.evaluate("TEL.q=[];TEL.bit=0;telSoyle('hazir')"); g.wait_for_timeout(900); g.evaluate("document.getElementById('sTel').querySelector('[data-v=\"0\"]').click()"); g.wait_for_timeout(700); g.evaluate("telSoyle('hazir')"); g.wait_for_timeout(700); de('kapali',g.evaluate("$('telsiz').hidden&&!TEL.q.length"))
        g.evaluate("document.getElementById('sTel').querySelector('[data-v=tr]').click();telSoyle('hazir')"); g.wait_for_timeout(300); g.evaluate("goHome()"); g.wait_for_timeout(700); de('ana ekranda susar',g.evaluate("$('telsiz').hidden&&!TEL.q.length&&!TEL.F"))
        print('hata',hata); print('sorunsuz',iyi-(1 if hata else 0))
    b.close()
