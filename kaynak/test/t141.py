# Yakıt. t141.py akis → yükleme, tüketim, gösterge, az yakıt uyarısı, bitme, süzülme, mola, kayıt, ayar; t141.py yol [id,id] → otopilotla uzun yolculuk: otomatik yakıt yetiyor mu; t141.py bak → yk_*.png
import sys
from harness import *
mod=sys.argv[1] if len(sys.argv)>1 else 'akis'; ok=0; kotu=[]; hata=[]
def T(ad,v,x=''):
    global ok; print(ad,x,'' if v else 'SORUN',flush=True); ok+=bool(v); v or kotu.append(ad)
OPT="if(!localStorage.getItem('ufuk.opt'))localStorage.setItem('ufuk.opt',JSON.stringify({q:'1',v2:1,v3:1,snd:'0',trf:'0',yer:'0',hava:'0',tel:'0',reh:'tr',rehG:'0'}));"
BAS="""async([a,b,id,m])=>{sel.from=byCode.get(a);sel.to=b?byCode.get(b):null;sel.plane=PLANES.find(p=>p.id===id);sel.mode=m;paintHome();await startFlight(sel.from,sel.to,sel.plane,m);F.paused=true;return F.yk&&{k:F.yk.k,d:F.yk.d,to:F.to&&F.to.code,son:F.yk.son&&F.yk.son.code}}"""
KOS="""(sn)=>{F.paused=false;let en=0;const t0=F.t;while(!F.over&&F.t-t0<sn&&$('card').hidden){const w=Math.min(maxWarp(),60),dt=F.alt-F.gs<600?.05:.2;for(let i=0;i<w/2+1;i++){if(F.over)break;const g=groundAt(F);if(g!==undefined)F.gNow=g;step(dt);yakTick(dt);if(!$('card').hidden)break}}F.paused=true;return {t:F.t|0,k:F.yk?+(F.yk.k/F.yk.d).toFixed(4):null,dk:F.yk?+(F.yk.k/F.yk.h*60).toFixed(0):null,alt:F.alt|0,ph:F.phase,over:F.over,gr:F.ground,uz:F.to?dist(F,F.to)|0:0,acil:F.acil&&F.acil.tip,sink:+(F.sink||0).toFixed(1),kart:$('card').hidden?'':$('card').querySelector('h2').textContent,kz:!!F.kz}}"""
with sync_playwright() as p:
    b,g=open_page(p,w=393,h=659,touch=True,dpr=1,init=OPT); E=g.evaluate; g.on('pageerror',lambda e:hata.append(str(e)[:300])); g.set_default_timeout(100000)
    bas=lambda a,c,i,m='hava':E(BAS,[a,c,i,m])
    def uzun(n=300):
        for _ in range(n):
            r=E(KOS,400); g.wait_for_timeout(120)
            if r['kart']: break
        return r
    if mod=='yol':
        R={'dargovde':('IST','LHR'),'genisgovde':('IST','JFK'),'dev':('LHR','DXB'),'supersonik':('LHR','JFK'),'isjeti':('IST','LHR'),'turboprop':('IST','ESB'),'kargo':('IST','DXB'),'savas':('IST','ESB'),'egitim':('LGA','EWR'),'akrobasi':('IST','SAW'),'deniz':('ATH','ESB'),'planor':('IST','SAW'),'helikopter':('LGA','PHL')}
        for i in sys.argv[2].split(','):
            y=bas(*R[i],i,'pist'); r=uzun(); T(i+' yetti',r['over'] and not r['acil'] and (r['k'] or 0)>.004 and 14<r['dk'],[y,r]); E("goHome()")
    if mod=='akis':
        a=E("['dargovde','genisgovde','egitim','helikopter'].map(i=>{const P=PLANES.find(p=>p.id===i);return yakMenzil(P,YAK[i][0])/1000|0})"); T('menziller',a[0]>4500 and a[1]>10000 and 500<a[2]<1400 and 300<a[3]<900,a)
        E("sel.from=byCode.get('IST');sel.to=byCode.get('LHR');sel.plane=PLANES[0];paintHome()"); T('ana ekran satiri',E("!$('bYakit').hidden&&/ton/.test($('bYakit').textContent)"),E("$('bYakit').innerText"))
        E("sel.to=byCode.get('JFK');paintHome()"); T('mola yazisi',E("/durağında/.test($('bYakit').textContent)"),E("$('bYakit').innerText")); E("$('bYakit').click()"); g.wait_for_timeout(400); g.screenshot(path='yk_ekran.png'); T('yakit ekrani',E("!$('yakitS').hidden&&/uzak/.test($('yakN').textContent)"),E("$('yakN').textContent"))
        E("document.querySelector('#yakT [data-v=elle]').click();$('yakR').value=20;$('yakR').dispatchEvent(new Event('input'))"); T('elle yukleme',E("opt.yakD==='20'&&/%20/.test($('yakD').textContent)&&!$('yakE').hidden")); E("document.querySelector('#yakT [data-v=oto]').click();closeSheets()")
        y=bas('IST','JFK','dargovde','pist'); T('mola rotasi',y['son']=='JFK' and y['to']!='JFK' and E("dist(F.from,F.to)<yakMenzil(F.P,F.yk.d)"),y)
        E("Object.assign(F,{ground:true,landed:true,sink:1,auto:true});F.lat=F.to.lat;F.lon=F.to.lon;F.dist=3e6;arrived()"); T('mola karti',E("/JFK|New York/.test($('cardB').innerText)&&/Kalan yakıt/.test($('card').innerText)"),E("$('cardB').innerText").replace('\n',' | ')); g.screenshot(path='yk_mola.png')
        E("$('cardB').children[0].click()"); g.wait_for_function("F&&F.to&&F.yk&&!F.over&&F.from.code!=='IST'"); T('molada devam',E("F.to.code==='JFK'||F.yk.son.code==='JFK'"),E("[F.from.code,F.to.code]")); E("goHome()")
        y=bas('IST','LHR','dargovde'); g.wait_for_timeout(300); T('otomatik yukleme',.25<y['k']/y['d']<.75,y); E("hudT=0;F.paused=false"); g.wait_for_timeout(500); E("F.paused=true"); T('gosterge',E("!$('iYd').hidden&&/%/.test($('iY').textContent)"),E("$('iYd').innerText")); T('uc kenar',E("$('iYd').getBoundingClientRect().right<=393&&$('inst').scrollWidth<=393"))
        r=E(KOS,1500); k=E("F.yk.k"); T('azaliyor',r['k']<y['k']/y['d']-.02,r); T('kayit',E("(ucusYaz(),Math.abs(ucusOku().yk.k-F.yk.k)<1)")); E("skip()"); g.wait_for_timeout(1200); T('atlayinca yakit',E("F.yk.k")<k*.8 and E("F.yk.k/F.yk.h*60")>20,[k,E("F.yk.k")]); E("goHome()")
        y=bas('IST','LHR','dargovde'); r=E(KOS,900); E("F.yk.k=F.yk.h*.45"); r=E(KOS,1500); T('az yakit karti',r['kart']=='Yakıt azalıyor' and r['acil']=='yakit',[r,E("$('card').innerText").replace('\n',' | ')]); g.screenshot(path='yk_az.png'); E("$('cardB').children[1].click()"); r=E(KOS,9000); T('yakit inisi',r['kart']=='Güvenle indin' and r['gr'],[r,E("$('cardB').innerText").replace('\n',' | ')]); E("goHome()")
        y=bas('IST','LHR','dargovde'); r=E(KOS,900); E("F.yk.k=.5;F.yk.no=1e9"); r=E(KOS,20); T('motorlar durdu',E("F.yk.bit===1&&acilSuz()&&F.thrShow===0"),r); r=E(KOS,6000); T('suzulerek indi',r['gr'] and not r['kz'] and r['sink']<4,r); E("goHome()")
        y=bas('IST','LHR','dargovde'); E("window._e=[elevAt,nearAir];elevAt=()=>0;F.yk.k=.5;F.yk.no=1e9;nearAir=()=>[]"); r=E(KOS,3000); T('pistsiz suzulus',r['gr'] or r['kz'],r); T('doldur tusu',E("/doldur/i.test($('cardB').innerText)") or r['kz'],E("$('cardB').innerText")); E("yukaridan()"); T('yeniden havada',E("!F.over&&!F.ground&&!F.yk.bit&&!F.acil&&F.yk.k>=F.yk.d*.34")); E("goHome()")
        E("[elevAt,nearAir]=_e;0"); y=bas('LGA','PHL','helikopter'); E("F.alt=F.gs+500;F.v=40;F.yk.k=.01;F.yk.no=1e9"); r=E(KOS,600); T('helikopter otorotasyon',r['kart'].startswith('Yakıt bitti') and r['sink']<3,r); E("goHome()")
        E("opt.yak='0'"); y=bas('IST','JFK','dargovde'); T('sinirsiz ayar',y is None and E("F.to.code==='JFK'&&(hud(),$('iYd').hidden)")); E("goHome()"); T('ana ekranda gizli',E("$('bYakit').hidden")); E("opt.yak='1'")
    if mod=='bak':
        for w,h in ((393,659),(375,553),(734,343),(667,325),(1280,760)):
            g.set_viewport_size({'width':w,'height':h}); E("sel.from=byCode.get('IST');sel.to=byCode.get('JFK');sel.plane=PLANES[0];paintHome();homeView()"); g.wait_for_timeout(1500); g.screenshot(path=f'yk_ev{w}.png'); E("$('bYakit').click();document.querySelector('#yakT [data-v=elle]').click()"); g.wait_for_timeout(400); g.screenshot(path=f'yk_ek{w}.png'); E("document.querySelector('#yakT [data-v=oto]').click();closeSheets()"); bas('IST','LHR','dargovde'); E("F.auto=false;paintHud();F.paused=false"); g.wait_for_timeout(1500); g.screenshot(path=f'yk_uc{w}.png'); E("goHome()")
    print('hata',hata)
    if kotu: print('SORUNLAR',kotu)
    print('sorunsuz',ok); b.close()
