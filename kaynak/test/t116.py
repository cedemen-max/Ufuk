# Hava durumu (sahte Open-Meteo yanıtıyla).
# t116.py akis          → ayar, gerçek hava, görünümler, temizlik. Beklenen: sorunsuz 16
# t116.py bak [gece]    → hv_bak.png: her hava, dıştan, kokpitten, kabinden, bulut üstünden (gece → hv_gece.png)
from harness import *
mod=sys.argv[1] if len(sys.argv)>1 else 'akis'; ek=sys.argv[2] if len(sys.argv)>2 else 'gun'; hata=[]; iyi=0
OPT="localStorage.setItem('ufuk.opt',JSON.stringify({q:'%s',v2:1,v3:1,snd:'0',trf:'0',tod:'%s',canli:'0'%s}));"%(os.environ.get('Q','2'),ek if mod=='bak' else 'gun',",hava:'0'" if mod=='bak' else '')
UC=lambda g,i,a='IST',b='ADB',m='hava':(g.evaluate(f"sel.plane=PLANES.find(p=>p.id==='{i}');startFlight(byCode.get('{a}'),byCode.get('{b}'),sel.plane,'{m}')"),g.wait_for_function('F&&F.model&&F.model._gercek',timeout=60000))
SEC="(async()=>{document.querySelector('#planes [data-id=iss]').click();await uzVeri();$('fly').click();})()"
with sync_playwright() as p:
    b,g=open_page(p,w=844,h=390,touch=True,dpr=2 if mod=='bak' else 1,init=OPT); g.set_default_timeout(60000); g.on('pageerror',lambda e:hata.append(str(e)[:400])); g.on('console',lambda m:(m.type in('error','warning') and re.search('bulut|hava|shader|GLSL|ERROR',m.text)) and hata.append(m.text[:600])); g.evaluate("kaliteTick=()=>{};W.resolutionScale=%s"%('.75' if mod=='bak' else '.4'))
    if mod=='bak':
        im=[]; UC(g,'dargovde'); g.add_style_tag(content='#hud > :not(#kok){display:none!important}')
        L=[('bulutlu',0,900),('bulutlu',0,2900),('yagmur',0,700),('kar',0,600),('sis',0,330),('firtina',0,600),('yagmur',1,700),('kar',1,600),('bulutlu',2,2900),('yagmur',2,700),('0',0,900),('bulutlu',0,9000)]
        for h,v,a in L:
            g.evaluate(f"opt.hava='{h}';NIGHT.t=0;HV.F=null;F.alt=F.gs+{a};F.paused=false;setView({v});view.idle=-1e9;view.pitch=0;view.yaw=0"); g.wait_for_timeout(3500 if v==0 else 6000); g.evaluate(f"F.alt=F.gs+{a};if(HV.d&&'{h}'==='firtina'){{HV.sim=.5;HV.sil=9;F.paused=true}}"); g.wait_for_timeout(250); g.screenshot(path=f'hv_k{ek}.png'); im.append(Image.open(f'hv_k{ek}.png').convert('RGB').resize((844,390)))
        o=Image.new('RGB',(844*3,390*4)); [o.paste(q,(k%3*844,k//3*390)) for k,q in enumerate(im)]; o.save('hv_%s.png'%('bak' if ek=='gun' else ek)); print('hata',hata)
    else:
        def de(ad,ok,ek=''):
            global iyi; iyi+=bool(ok); print(ad,'tamam' if ok else 'SORUN',ek,flush=True)
        g.evaluate("(()=>{const f=window.fetch; window.IS=[]; window.fetch=(u,...a)=>{ if(/open-meteo/.test(u)) { IS.push(String(u)); if (window.KES) return window.KES===2?Promise.resolve(new Response('{}',{status:429})):Promise.reject(new Error('kesik')); } return f(u,...a); }})()")
        UC(g,'dargovde'); g.wait_for_function('HV.ver&&HV.d&&HV.d.y>.3&&HV.st&&HV.st.enabled'); r=g.evaluate("[opt.hava,IS.length,HV.ver.h.ad,+HV.d.b.toFixed(2),HV.p.show,hvYazi()]"); de('gercek hava gelir',r[0]=='gercek' and r[1]==1 and r[2]=='yagmur' and r[4],r)
        de('istekte yalniz konum var',g.evaluate("/latitude=-?[0-9.]+(,-?[0-9.]+)?&longitude=-?[0-9.]+(,-?[0-9.]+)?&current=[a-z_0-9,]+$/.test(IS[0])"))
        r=g.evaluate("(()=>{const s=(w,o={})=>hvCevir({weather_code:w,cloud_cover_low:0,cloud_cover_mid:0,cloud_cover_high:0,visibility:24000,wind_speed_10m:5,...o}), a=s(0), b=s(45,{visibility:200}), c=s(75,{snowfall:1}), d=s(95,{showers:4}), e=s(3,{cloud_cover_high:100});return [a.ad,a.b,a.s,b.ad,b.s>.004,c.ad,c.k>.5,c.y,d.ad,d.f>0,d.y>.5,e.ad,e.tb]})()"); de('hava kodlari dogru cevrilir',r==['acik',0,0,'sis',True,'kar',True,0,'firtina',True,True,'bulutlu',8200],r)
        for h,k in (('bulutlu',"HV.p.show&&HV.d.b>.4&&HV.d.y<.05"),('kar',"HV.st.enabled&&HV.G.u_yag.y>.2"),('sis',"HV.st.enabled&&HV.d.s>.002"),('firtina',"HV.d.f>.8&&HV.d.y>.8")):
            g.evaluate(f"$('sHava').querySelector('[data-v={h}]').click();F.alt=F.gs+600"); g.wait_for_timeout(200)
            try: g.wait_for_function(k,timeout=30000); ok=True
            except Exception: ok=False
            de('ayardan '+h,ok and g.evaluate("JSON.parse(localStorage.getItem('ufuk.opt')).hava")==h)
        g.evaluate("HV.sil=0"); g.wait_for_function('HV.sim>.02'); de('simsek cakar',True); g.evaluate("setView(1);HV.sil=99"); g.wait_for_timeout(1500); de('kokpitin icine yagmaz',g.evaluate("HV.G.u_hiz.w")>10); g.evaluate("setView(3)"); g.wait_for_timeout(800); de('kusbakisinda yer gorunur',g.evaluate("HV.G.u_yag.x===0&&HV.U.u_g.z<.3")); g.evaluate("setView(0)")
        g.evaluate("F.alt=F.gs+9000"); g.wait_for_timeout(1500); de('bulutun ustunde yagmaz',g.evaluate("HV.gok<.05&&(!HV.st.enabled||HV.G.u_yag.x<.01)"),g.evaluate("[HV.gok,HV.G.u_yag.x]")); g.evaluate("F.alt=F.gs+600"); g.wait_for_timeout(1200); a=g.evaluate("scene.skyAtmosphere.saturationShift")
        g.evaluate("$('sHava').querySelector('[data-v=\"0\"]').click()"); g.wait_for_timeout(1500); r=g.evaluate("[HV.p,HV.st,HV.d,scene.skyAtmosphere.saturationShift,scene.light.intensity]"); de('kapali: eski acik gokyuzu',a<-.3 and r==[None,None,None,0,2.4],[a,r])
        g.evaluate("KES=1;HV.ver=null;HV.vt=-1e9;$('sHava').querySelector('[data-v=gercek]').click()"); g.wait_for_function('HV.hata===1'); g.wait_for_timeout(500); de('kaynak gelmezse acik hava, ucus surer',g.evaluate("!!F&&!DURDU&&!HV.p&&HV.d.b<.01"))
        g.evaluate("KES=2;HV.vt=-1e9"); g.wait_for_function('HV.kota>0'); n=g.evaluate("IS.length"); g.evaluate("HV.vt=-1e9"); g.wait_for_timeout(800); de('kota dolunca sormaz',g.evaluate("IS.length")==n and g.evaluate("!DURDU&&!HV.p")); g.evaluate("HV.kota=0")
        g.evaluate("goHome()"); g.wait_for_timeout(500); n=g.evaluate("IS.length"); de('ana ekranda yok',g.evaluate("!HV.p&&!HV.st&&!HV.d")); g.evaluate("KES=0;HV.vt=-1e9"); g.evaluate(SEC); g.wait_for_function('F&&F.uzay'); g.wait_for_timeout(2500); de('uzayda yok',g.evaluate("!HV.p&&!HV.st")==True and g.evaluate("IS.length")==n)
        print('hata',hata); print('sorunsuz',iyi-(1 if hata else 0))
    b.close()
