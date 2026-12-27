# Hayalet uçuş: kayıt, bağlantı, yanında uçma. python3 t128.py akis | bak [uçak,uçak]
import sys
from harness import *
OPT="localStorage.setItem('ufuk.opt',JSON.stringify({q:'1',v2:1,v3:1,snd:'0',tod:'gun',hava:'0',trf:'0',yer:'0',tel:'0'}));"; ok=0; kotu=[]
def bak(ad,v):
    global ok; print(ad,'tamam' if v else 'HATA',flush=True); ok+=bool(v); v or kotu.append(ad)
UC="startFlight(byCode.get('%s'),byCode.get('%s'),PLANES.find(p=>p.id==='%s'),'%s')"
# çizmeden ilerletir: gerçek ekranın hızını beklemeden bütün uçuş
HIZ="""(sn)=>{ const me=F, L=[]; let u=0; while (F===me&&!F.over&&u<sn) { const agl=F.alt-F.gs, h=agl<600?.05:agl<2500?.1:.25; F.gNow=groundAt(F); step(h); u+=h; if (F.over) break; ucusTick(h); if (F.hay&&Math.round(u/h)%40===0) { hayTick(.2); if (HAY.yer.s!==null) L.push([HAY.yer.d,F.phase]); } } return {over:F.over,ph:F.phase,t:F.t,L}; }"""
OLC="""()=>{ const H=hayCoz(F.hayK), K=window.KK; if (!H) return null; const kal=K.findIndex(p=>!p.g), t0=K[kal].t-H.kal; let e=0,eh=0,n=0,top=0; for (const p of K) { const t=p.t-t0; if (t<0||t>H.son) continue; const q=hayYerde(H,t), d=dist(p,q); e=Math.max(e,d); eh=Math.max(eh,Math.abs(q.h-p.h)); top+=d; n++; } return {uz:F.hayK.length,nokta:H.N.length,enCok:Math.round(e),ort:Math.round(top/n),yuk:Math.round(eh),sure:H.son,ad:H.ad}; }"""
if __name__=='__main__':
    mod=sys.argv[1] if len(sys.argv)>1 else 'akis'
    with sync_playwright() as p:
        b,g=open_page(p,w=393,h=659,touch=True,dpr=2,init=OPT); E=g.evaluate; E("kaliteTick=()=>{}")
        basla=lambda s:(E(s),g.wait_for_function('F&&!busy&&F.model',timeout=90000),g.wait_for_function('!F.to||info(F.to)',timeout=60000),E("F.paused=true;F.hold=0;window.KK=null;{const o=hayKirp;hayKirp=()=>{window.KK=HAY.K.slice();return o()}}"))
        if mod=='akis':
            for a,c,u,m in(('IST','ADB','dargovde','park'),('LHR','CDG','helikopter','pist'),('JFK','LHR','supersonik','hava')):
                basla(UC%(a,c,u,m)); r=E(HIZ,40000); q=E(OLC); print('  ',a,c,u,r['ph'],round(r['t']),q,flush=True)
                bak(f'{u} kaydi',r['over'] and q and q['uz']<=1800 and q['enCok']<(400 if m=='hava' else 160) and q['yuk']<80 and q['ad']=='Deneme')
                if u=='dargovde':
                    kod=E("F.hayK"); bak('bitis kartinda gonder tusu','arkadaşına gönder' in g.inner_text('#card')); g.screenshot(path='hy_bitis.png')
                    for w,h in((734,343),(667,325),(375,553)):
                        g.set_viewport_size({'width':w,'height':h}); g.wait_for_timeout(500); k=E("(()=>{const r=$('card').getBoundingClientRect();return [r.top>=0,r.bottom<=innerHeight+1]})()"); bak(f'kart sigar {w}x{h}',all(k)); g.screenshot(path=f'hy_kart{w}.png')
                    g.set_viewport_size({'width':393,'height':659})
                    E("navigator.share=x=>{window.PAY=x;return Promise.resolve()}"); g.get_by_text('Bu uçuşu arkadaşına gönder').tap(); g.wait_for_timeout(300); x=E("window.PAY"); print('  ',x['text'],len(x['url'])); bak('paylasma',x['url'].endswith('#h='+kod) and 'İzmir' in x['text'] and E("!$('card').hidden"))
                E('goHome()')
            bak('uc kayit saklandi',E("hayListe().length")==3 and E("defter().length")==3)
            E("defAc();DEF.sec=0;defSecCiz()"); bak('defterde tuslar',E("!!$('defG')&&!!$('defK')")); g.wait_for_timeout(500); g.screenshot(path='hy_defter.png'); E("closeSheets()")
            # serbest uçuş da kaydedilir
            basla("startFlight(byCode.get('IST'),null,PLANES.find(p=>p.id==='egitim'),'pist')"); E("""()=>{F.auto=true;F.free=true;}"""); E(HIZ,300); E("()=>{const q=dest(F,F.hdg,2e3);Object.assign(F,{lat:q.lat,lon:q.lon,ground:true,landed:true,v:0,sink:1,auto:false,t:F.t+40});F.alt=F.gs+F.b.ground;defTick()}"); bak('serbest ucus',E("!!F.hayK&&hayCoz(F.hayK).to===null")); E("menu()"); bak('molada gonder tusu','arkadaşına gönder' in g.inner_text('#card')); E("goHome()")
            # bozuk ve kötü bağlantılar
            bak('bozuk kod reddedilir',E("k=>[k.slice(0,-7),k.slice(0,40)+'A'+k.slice(41),'','%%%','x'.repeat(2e4),null].every(x=>hayCoz(x)===null)",kod))
            url=g.url.split('#')[0]
            # ikinci oyuncu bağlantıyı açar
            E("kisiGir('Çınar')"); E("kisiSec('')"); g.goto('about:blank'); g.goto(url+'#h='+kod); g.wait_for_function("()=>{try{return ready}catch(e){return false}}",timeout=90000); E("kaliteTick=()=>{}"); bak('once ad sorulur',E("!$('kisiS').hidden&&$('card').hidden")); g.wait_for_timeout(700); g.locator('#kisiL button').nth(1).tap()
            g.wait_for_function("!$('card').hidden",timeout=8000); t=g.inner_text('#card'); print('  ',t.replace('\n',' | ')); bak('cagri karti','Deneme seni çağırıyor' in t and 'İstanbul → İzmir' in t); bak('adres temizlenir','#h' not in g.url); g.wait_for_timeout(400); g.screenshot(path='hy_cagri.png')
            g.get_by_role('button',name='Yanında uç').tap(); g.wait_for_function('F&&!busy&&F.model&&HAY.m',timeout=90000); E("F.paused=true;F.hold=0"); r=E("({p:F.P.id,a:F.from.code,b:F.to.code,z:F.hayZ,rw:F.rwy&&F.rwy.id})"); print('  ',r); bak('ayni ucak ve rota',r['p']=='dargovde' and r['a']=='IST' and r['b']=='ADB' and r['z'] is None)
            E("nearby()"); bak('kalkista bekler','kalkmayı bekliyor' in g.inner_text('#near'))
            r=E(HIZ,200); d=[x[0] for x in r['L']]; print('   kalkis',round(min(d)),round(max(d))); bak('kalkista yan yana',max(d)<1500)
            q=E("(()=>{const z=F.hayZ;let en=1e9;for(let i=-12;i<=12;i+=.5){F.hayZ=z+i;hayTick(.1);const m=HAY.m.modelMatrix,o=v3(F,visAlt(F.alt)+hOff(F));en=Math.min(en,Math.hypot(m[12]-o.x,m[13]-o.y,m[14]-o.z))}F.hayZ=z;return en})()"); print('   cizilen uzaklik',round(q)); bak('icinden gecmez',q>45)
            E("nearby()"); print('  ',g.inner_text('#near')); bak('yazi','Deneme' in g.inner_text('#near'))
            # yarım kalan uçuşta hayalet de sürer
            z=E("(ucusYaz(),F.hayZ)"); E("(()=>{const u=ucusOku();goHome();store.set('ucus',{...u,from:u.from.icao,to:u.to.icao,plane:u.P.id});devamEt()})()"); g.wait_for_function('F&&!busy&&HAY.m',timeout=90000); bak('devam edince hayalet yerinde',E("F.hay&&F.hay.ad")=='Deneme' and abs(E("F.hayZ")-z)<.1); E("F.paused=true")
            r=E(HIZ,40000); d=[x[0] for x in r['L']]; s=E("F.t-F.hayZ-F.hay.son"); print('   yol boyunca en uzak',round(max(d)),'bitis farki',round(s)); bak('yol boyunca birlikte',r['over'] and max(d)<12e3); t=g.inner_text('#card'); print('  ',t.replace('\n',' | ')); bak('bitis satiri','Deneme' in t)
            E("goHome()"); bak('ana ekranda silinir',E("!HAY.m&&!HAY.lab.get(0).show")); bak('kaydi kendi defterinde',E("hayListe().length")==1 and E("defter().length")==1)
            # kendi hayaleti, geriden kalkış
            E("hayUc(hayCoz(hayListe()[0].k))"); g.wait_for_function('F&&!busy&&HAY.m',timeout=90000); E("F.paused=true;F.hold=0"); bak('kendi hayaletin',E("hayYazi()").startswith('Hayaletin')); E("F.hayZ=-60;hayTick(.1)"); y=E("hayYazi()"); print('  ',y); bak('ondeyken yazar','önde' in y); E("F.hayZ=F.t-F.hay.son-200;hayTick(.1)"); y=E("hayYazi()"); print('  ',y); bak('inince yazar','önce indi' in y and E("!HAY.m.show")); E("goHome()")
            E("location.hash='h=bozuk'"); g.wait_for_function("!$('card').hidden",timeout=5000); bak('eksik baglanti karti','eksik' in g.inner_text('#card')); g.get_by_text('Tamam').tap()
            E(UC%('IST','ADB','dargovde','pist')); g.wait_for_function('F&&!busy',timeout=60000); bak('normal ucusta hayalet yok',E("!F.hay")); E("goHome()")
            print('sorunsuz',ok,*kotu)
        else:
            from PIL import Image; T=[]
            for u in (sys.argv[2] if len(sys.argv)>2 else 'dargovde,kargo,akrobasi').split(','):
                basla(UC%('IST','ADB',u,'pist')); E(HIZ,40000); k=E("F.hayK"); E("goHome()"); E("k=>hayUc(hayCoz(k))",k); g.wait_for_function('F&&!busy&&HAY.m&&F.model',timeout=90000)
                for sn,yaw in((0,0),(75,0),(120,.9)):
                    E("F.paused=true;F.hold=0"); sn and E(HIZ,sn); E(f"view.hdg=F.hdg;view.yaw={yaw};nearT=0"); g.wait_for_timeout(5000); E("nearby()"); g.screenshot(path='hy_x.png'); T.append(Image.open('hy_x.png').convert('RGB').resize((393,659)))
                E("goHome()")
            K=Image.new('RGB',(393*3,659*(len(T)//3))); [K.paste(t,(393*(i%3),659*(i//3))) for i,t in enumerate(T)]; K.save('hy_bak.png')
        b.close()
