# Acil durumlar. inis [id,id]: her uçak, her olay, otopilotla iniş | suz [id,id]: motorsuz süzülüş, 8 yön × 2 rüzgâr | akis: ayar, kart, elle uçuş, temizlik | bak: görüntü
import sys
from harness import *
mod=sys.argv[1] if len(sys.argv)>1 else 'akis'; iyi=0; hata=[]
def T(ad,t,x=''):
    global iyi; iyi+=bool(t); print(ad,x,'' if t else 'SORUN',flush=True)
INIT="if(!localStorage.getItem('ufuk.opt'))localStorage.setItem('ufuk.opt',JSON.stringify({q:'1',v2:1,v3:1,snd:'0',trf:'0',yer:'0',hava:'%s',tel:'%s',acil:'%s'}));"
KUR="""async([pid,from,to,alt,hdg])=>{const P=PLANES.find(p=>p.id===pid);await startFlight(byCode.get(from),to?byCode.get(to):null,P,'hava');F.paused=true;F.acilP={tip:'',t:1e9,b:0};await new Promise(r=>setTimeout(r,120));
 if(alt){F.gs=F.from.el;F.alt=F.gs+alt;F.v=Math.max(P.vr*1.35,P.cruise*(P.vr>45?.75:.9));}if(hdg!==undefined&&hdg!==null)F.hdg=view.hdg=hdg;}"""
UC="""async(auto)=>{const A=F.acil,to=F.to,me=F;$('card').hidden=true;F.paused=false;if(!F.auto)setAuto(true);await apInfo(F.to);setPlan();F.paused=true;let j=0;for(;j<60000&&!F.over&&!(F.landed&&F.v<30);j++){F.gNow=groundAt(F);rzTick(.1);step(F.alt-F.gs<600?.1:.25)}
 const w=rwAt(F,0);return{indi:!!F.landed,yer:F.to.code,km:Math.round(F.dist/1000),pist:!!w,kalan:w?(Math.cos(F.hdg-w.r.hdg)>0?w.r.len-w.al:w.al)|0:-1,dikey:+(F.sink||0).toFixed(1),pas:F.go,suz:F.acil&&F.acil.suz,dk:+(F.t/60).toFixed(0)}}"""
with sync_playwright() as p:
    if mod=='inis':
        ids=sys.argv[2].split(',') if len(sys.argv)>2 else ['dargovde','genisgovde','dev','supersonik','isjeti','turboprop','kargo','savas','egitim','akrobasi','deniz','planor','helikopter']
        b,g=open_page(p,w=300,h=200,init=INIT%('0','0','0')); g.on('pageerror',lambda e:hata.append(str(e)[:200])); g.evaluate("opt.acil='1';kaliteTick=()=>{}")
        for i in ids:
            for tip in ['motor','kus','hasta','kapali']:
                if tip=='hasta' and not g.evaluate("i=>ACIL_HASTA.has(i)",i): continue
                kisa=i in('egitim','akrobasi','planor','helikopter','deniz'); g.evaluate(KUR,[i,'IST','YEI' if kisa else 'ESB',(500 if i=='helikopter' else 900 if kisa else 9000) if tip!='kus' else 350,None])
                if tip=='motor' and i in('egitim','akrobasi','planor'): g.evaluate("(i=>{ACIL_SUZ['_'+i]=ACIL_SUZ[i];ACIL_SUZ[i]=0})('%s')"%i)
                ok=g.evaluate("t=>acilBaslat(t)",tip); kart=g.evaluate("!$('card').hidden&&$('cardB').children.length>=2&&F.paused")
                r=g.evaluate(UC,True) if ok else {}
                if tip=='motor' and i in('egitim','akrobasi','planor'): g.evaluate("(i=>{ACIL_SUZ[i]=ACIL_SUZ['_'+i]})('%s')"%i)
                T(f'{i} {tip}',ok and kart and r['indi'] and r['pist'] and r['dikey']<3.6 and r['kalan']>40 and r['pas']==0 or ok and i=='helikopter' and r['indi'] and r['dikey']<3.6,r); g.evaluate("goHome()")
        b.close()
    elif mod=='suz':
        ids=sys.argv[2].split(',') if len(sys.argv)>2 else ['egitim','akrobasi','planor']; b,g=open_page(p,w=300,h=200,init=INIT%('0','0','0')); g.on('pageerror',lambda e:hata.append(str(e)[:200])); g.evaluate("opt.acil='1';kaliteTick=()=>{}")
        for i in ids:
            for rz in [0,1]:
                for k in range(8):
                    g.evaluate(KUR,[i,'LTBU','LTFM',[900,1200,1700,2400][k%4],k*.785]); g.evaluate("([r,k])=>{opt.hava=r?'firtina':'0';RZ.yr=k*2.1;RZ.y=RZ.yr;RZ.v=r?rzSinir(F.P):0;opt.etki=r?'1':'0';}",[rz,k]); n=0
                    while not g.evaluate("acilBaslat('motor')") and n<1: g.evaluate("(()=>{F.acilP.b=0;const a=nearAir(F,60,a=>a.rw&&a.rw.len>600&&a.t!=='S')[0][1],h=Math.min(9e3,(F.alt-a.el-400)*ACIL_SUZ[F.P.id]*.5),q=dest(a,F.hdg*1.7+1,h);F.lat=q.lat;F.lon=q.lon})()"); n+=1
                    if not g.evaluate("!!F.acil"): g.evaluate("(()=>{F.alt+=500;F.acilP.b=0;acilBaslat('motor')})()")
                    r=g.evaluate(UC,True); T(f'{i} yon {k} ruzgar {rz}',r['suz'] and r['indi'] and r['pist'] and r['dikey']<3.6 and r['kalan']>0,r); g.evaluate("goHome()")
        b.close()
    elif mod=='akis':
        b,g=open_page(p,w=390,h=844,touch=True,init=INIT%('0','tr','0')); g.set_default_timeout(60000); g.on('pageerror',lambda e:hata.append(str(e)[:200])); g.evaluate("kaliteTick=()=>{}")
        T('varsayilan kapali',g.evaluate("(()=>{const o=JSON.parse(localStorage.getItem('ufuk.opt'));return opt.acil==='0'&&$('sAcil').children.length===2})()"))
        g.evaluate(KUR,['dargovde','IST','ESB',4000,None]); g.evaluate("F.paused=false;F.acilP=null;for(let i=0;i<400;i++)acilTick(1)"); T('kapaliyken olay yok',g.evaluate("!F.acil"))
        g.evaluate("document.querySelector('#sAcil [data-v=\"1\"]').click()"); T('ayar',g.evaluate("opt.acil==='1'&&store.get('opt').acil==='1'"))
        g.evaluate("F.acilP={tip:'motor',t:20,b:0};F.warp=20;for(let i=0;i<400&&!F.acil;i++){acilTick(1)}"); g.wait_for_timeout(700); T('olay kendiliginden',g.evaluate("!!F.acil&&F.paused&&!$('card').hidden&&F.warp===1&&$('bDevam').hidden"),g.evaluate("[F.acil&&F.acil.tip,F.to.code]")); g.screenshot(path='ac_kart.png'); g.evaluate("goHome()")
        g.evaluate(KUR,['dargovde','IST','ESB',4000,None]); g.evaluate("acilBaslat('motor')"); a0=g.evaluate("F.to.code"); g.evaluate("[...$('cardB').children].find(b=>/Başka/.test(b.textContent)).click()"); T('baska havaalani',g.evaluate("a=>F.to.code!==a&&!$('card').hidden&&$('pT').textContent===F.to.code",a0),[a0,g.evaluate("F.to.code")])
        g.evaluate("$('cardB').children[0].click()"); T('kumanda oyuncuda',g.evaluate("!F.auto&&!F.paused&&$('card').hidden")); T('motor gucu azaldi',g.evaluate("(()=>{F.paused=true;F.thr=1;opt.etki='1';const h=F.hdg;for(let i=0;i<900;i++){F.gNow=groundAt(F);step(.1)}const v=F.v,s=Math.abs(wrap(F.hdg-h));input.y=1;for(let i=0;i<150;i++)step(.1);input.y=0;return v<F.P.max*.85&&v>F.P.vr*1.6&&s>.1&&F.vs<F.P.climb*1.1&&F.vs>1})()"),g.evaluate("[F.v|0,F.vs|0]"))
        g.evaluate("F.paused=false"); g.wait_for_timeout(1500); T('yazi ve konusma',g.evaluate("/Motor arızası, hedef/.test($('near').textContent)&&!$('telsiz').hidden&&/motor|acil/i.test($('telsiz').textContent)"),g.evaluate("[$('near').textContent,$('telsiz').textContent]")); g.screenshot(path='ac_ucus.png')
        T('kapatinca normale doner',g.evaluate("(()=>{opt.acil='0';acilTick(.1);const r=!F.acil&&!!F.to;opt.acil='1';return r})()")); g.evaluate("goHome()")
        g.evaluate(KUR,['dargovde','IST','ESB',4000,None]); g.evaluate("acilBaslat('hasta');$('cardB').children[1].click()"); T('otopilota birak',g.evaluate("F.auto&&!F.paused")); r=g.evaluate(UC,True); T('indi',r['pist'],r); T('varis karti',g.evaluate("(()=>{F.over=false;arrived();return /Güvenle/.test($('card').textContent)&&/Ambulans/.test($('card').textContent)})()")); g.screenshot(path='ac_son.png'); g.evaluate("goHome()")
        # elle süzülüş: basit bir oyuncu, yalnız yön verir ve sonda burnu kaldırır
        g.evaluate(KUR,['egitim','LTBU','LTFM',1500,1]); g.evaluate("acilBaslat('motor')||(()=>{const a=nearAir(F,60,a=>a.rw&&a.rw.len>600&&a.t!=='S')[0][1],q=dest(a,1,6e3);F.lat=q.lat;F.lon=q.lon;F.hdg=course(F,a);return acilBaslat('motor')})()"); g.evaluate("$('cardB').children[0].click()"); r=g.evaluate("""async()=>{await apInfo(F.to);setPlan();F.paused=true;const v0=F.v,V=[1e9,0];let j=0;for(;j<30000&&!F.landed&&!F.over;j++){F.gNow=groundAt(F);const p=F.plan,agl=F.alt-F.gs-F.b.ground,s=dist(F,p),c=course(F,p),h=F.alt-p.el;const uz=h>s/6.5&&agl>120;input.x=agl<30?-F.roll*.5:clamp((uz?.55:wrap(c-F.hdg)*1.2),-.55,.55);input.y=agl<7?.32:0;step(.1);V[0]=Math.min(V[0],F.v);V[1]=Math.max(V[1],F.v)}input.x=input.y=0;return{suz:F.acil&&F.acil.suz,indi:F.landed,dikey:+(F.sink??99).toFixed(1),v:V.map(x=>x|0),kart:$('card').hidden,j,h:F.alt-F.gs|0,agl0:F.b.ground,roll:F.roll,vs:F.vs,uz:dist(F,F.to)|0,ph:F.phase}}"""); T('elle motorsuz inis',r['suz'] and r['indi'] and r['dikey']<4.5 and r['kart'] and r['v'][0]>=18,r)
        g.evaluate("F.paused=false;for(let i=0;i<400&&!F.over;i++){step(.1);acilTick(.1)}"); T('duruca kart',g.evaluate("F.over&&/Güvenle indin/.test($('card').textContent)"),g.evaluate("$('card').querySelector('p').textContent")); g.evaluate("goHome()")
        T('iki dil',g.evaluate("Object.keys(TEL_S.tr).every(k=>TEL_S.en[k]&&TEL_S.en[k][0]===TEL_S.tr[k][0])")); g.evaluate("turBasla('paris')"); g.wait_for_function("F&&F.tur&&F.model"); T('turda olay yok',g.evaluate("(()=>{for(let i=0;i<500;i++)acilTick(1);return !F.acil})()")); g.evaluate("goHome()")
        g.evaluate(KUR,['dargovde','IST','ESB',None,None]); T('sonraki ucus temiz',g.evaluate("!F.acil&&!F.org&&!F.kapali")); b.close()
print('hata',hata); print('sorunsuz',iyi)
