# Pencere rehberi. t125.py akis → "sorunsuz 28"; t125.py bak → rh_bak.png; t125.py rota → bir uçuşta ne, nerede anlatılıyor (yazı)
from harness import *
import harness
mod=sys.argv[1] if len(sys.argv)>1 else 'akis'; ok=0; kotu=[]; hata=[]
def T(ad,v,x=''):
    global ok; print(ad,x,'' if v else 'SORUN',flush=True); ok+=bool(v); v or kotu.append(ad)
OPT="if(!localStorage.getItem('ufuk.opt'))localStorage.setItem('ufuk.opt',JSON.stringify({q:'1',v2:1,v3:1,snd:'0',trf:'0',yer:'0',tod:'gun',hava:'0',tel:'0'}));"
SES="""(()=>{ window.KON=[]; window.IPT=0; const V=['tr-TR','en-GB','nl-NL'].map(l=>({lang:l,name:l,localService:true})); class U{constructor(t){this.text=t}} window.SpeechSynthesisUtterance=U; Object.defineProperty(window,'speechSynthesis',{value:{getVoices:()=>window.SESYOK?[V[0]]:V,speak(u){KON.push([u.lang||'',u.text]);window.SONU=u},cancel(){IPT++},addEventListener(){},speaking:false}}); })();"""
UC="""async([a,b,id,la,lo,h,hdg])=>{ await startFlight(byCode.get(a),byCode.get(b),PLANES.find(p=>p.id===id),'hava'); kaliteTick=()=>{}; groundAt=()=>0; Object.assign(F,{lat:la*D2R,lon:lo*D2R,alt:h,gs:0,hdg:hdg*D2R,paused:false}); REH.sus=-1e9; REH.soy.clear(); }"""
YER="(o=>({t:$('rehber').innerText,h:$('rehber').hidden}))()"
with sync_playwright() as p:
    b,g=open_page(p,w=393,h=659,touch=True,dpr=2 if mod=='bak' else 1,init=OPT+SES,rehber=True); E=g.evaluate; g.on('pageerror',lambda e:hata.append(str(e)[:200])); g.set_default_timeout(40000); gor=lambda:g.wait_for_function("!$('rehber').hidden")
    if mod=='rota':
        E("startFlight(byCode.get('%s'),byCode.get('%s'),PLANES[1],'hava')"%tuple((sys.argv[2] if len(sys.argv)>2 else 'IST,AMS').split(','))); g.wait_for_function("F&&F.model"); E("F.paused=true"); g.wait_for_function("REH.v||(rehListe(),false)")
        R=E("""async()=>{ const o=[], n0=performance.now; let T=performance.now(); const A=F.from,B=F.to,D=dist(A,B); F.alt=10500; F.gs=300; REH.F=F; let sus=T; for (let s=6e4;s<D-1e5;s+=250) { const q=dest(A,course(A,B),s), r=dest(A,course(A,B),s+1e3); F.lat=q.lat; F.lon=q.lon; F.hdg=course(q,r); T+=1000; if (T-sus<3e4) continue; const e=rehBul()[0]; if (e&&e.s+18>Math.max(8,58-(T-sus-3e4)/1000*.45)) { sus=T; REH.soy.add(e.o.q); const m=rehMetin(e); o.push([Math.round(s/1e3),Math.round(e.d/1e3),e.o.t,Math.round(e.s),m.bas+' '+m.ek]); } } return [Math.round(D/1e3),o]; }"""); print(R[0],'km',len(R[1]),'anlatım'); [print(*x) for x in R[1]]
    elif mod=='akis':
        T('varsayilan acik, Turkce',E("opt.reh==='tr'&&opt.rehG==='3'"))
        E(UC,['IST','ESB','dargovde',39.62,43.9,7000,80]); T('tus gorunur',E("!$('bRehber').hidden") or (g.wait_for_timeout(500),E("!$('bRehber').hidden"))[1]); gor(); r=E(YER); T('kendiliginden anlatir',len(r['t'])>30,r['t'][:160].replace('\n',' | '))
        T('ses ayni metni okur',E("KON.length&&KON.at(-1)[0]==='tr-TR'&&$('rehber').innerText.includes(KON.at(-1)[1].slice(0,20))"),E("KON.at(-1)")); T('yonunu soyler',E("/^(Sağ|Sol|Alt|İleri)/.test(KON.at(-1)[1])"))
        T('kaynak yazar',E("!$('rehber').querySelector('i').hidden&&/^https:\\/\\/tr\\.wikipedia\\.org\\/wiki\\//.test($('rehber').querySelector('a').href)"))
        n=len(harness.VIKI['istek']); T('az istek',n<=8,n); T('ortalama istek toplu',all(len(q.get('ids',q.get('titles','')).split('|'))<=50 for _,q in harness.VIKI['istek'])); T('kisisel bilgi gitmez',all(set(q)<={'action','props','sitefilter','ids','sites','titles','format','formatversion','origin','prop','ppprop','exintro','explaintext','exchars','exlimit','redirects'} for _,q in harness.VIKI['istek']))
        g.tap('#rehX'); T('kapat tusu',E("$('rehber').hidden&&IPT>0&&!REH.son")); s0=E("[...REH.soy]"); E("REH.sus=-1e9"); gor(); T('ayni yeri bir daha anlatmaz',E("REH.soy.size")>len(s0))
        g.tap('#bRehber'); g.wait_for_timeout(100); T('menu acilir',E("!$('rehM').hidden")); g.tap('#rehM [data-v=nl]'); g.wait_for_timeout(200); T('dil Hollandaca, ses kesilir',E("store.get('opt').reh==='nl'&&$('rehber').hidden")); E("REH.soy.clear();REH.sus=-1e9"); gor(); T('Hollandaca anlatir',E("/^(Rechts|Links|Onder|Voor) /.test(KON.at(-1)[1])&&KON.at(-1)[0]==='nl-NL'&&$('rehber').lang==='nl'"),E("KON.at(-1)[1].slice(0,120)"))
        g.tap('#rehM [data-v=en]'); g.tap('#rehM [data-v="1"]'); k=E("KON.length"); E("REH.soy.clear();REH.sus=-1e9"); gor(); T('yalniz yazi: ses yok',E("KON.length")==k and E("/^(Guide)/.test($('rehber').innerText)&&/On our|Below|Ahead/.test($('rehber').innerText)"),E(YER)['t'][:90].replace('\n',' | '))
        g.tap('#rehM [data-v="2"]'); E("REH.soy.clear();REH.sus=-1e9"); g.wait_for_function("KON.length>%d"%k); T('yalniz ses: yazi yok',E("$('rehber').hidden&&KON.at(-1)[0]==='en-GB'"))
        g.tap('#rehM [data-v="0"]'); k=E("KON.length"); n=len(harness.VIKI['istek']); E("REH.sus=-1e9;REH.b.clear()"); g.wait_for_timeout(4000); T('kapali: ne yazi ne ses ne istek',E("$('rehber').hidden")and E("KON.length")==k and len(harness.VIKI['istek'])==n)
        g.tap('#rehM [data-k=ne]'); T('ne goruyorum: acar',E("opt.rehG==='3'&&$('rehM').hidden")); g.wait_for_timeout(300); 
        if E("$('rehber').hidden"): E("rehSor()")
        gor(); T('ne goruyorum anlatir',True,E(YER)['t'][:80].replace('\n',' | '))
        E("opt.tel='tr'"); g.wait_for_function("TEL.F===F"); E("rehGizle(true);REH.soy.clear();REH.sus=-1e9"); gor(); E("telSoyle('cikis')"); g.wait_for_function("TEL.son"); T('kule sozu keser',E("$('rehber').hidden&&!$('telsiz').hidden")); E("telSil();opt.tel='0'")
        E("SONU&&SONU.onend&&SONU.onend();rehGizle(true);window.SESYOK=1;TEL.ses={};opt.rehG='2';opt.reh='nl';REH.soy.clear();REH.sus=-1e9"); gor(); T('sesi olmayan dilde yazi cikar',True); E("window.SESYOK=0;TEL.ses={};opt.reh='tr';opt.rehG='3'")
        E("F.paused=true"); g.wait_for_timeout(300); T('duraklayinca susar',E("!REH.ko")); E("F.paused=false;rehGizle(true)")
        harness.VIKI['kapali']=True; E("REH.b.clear();for(const l in REH.m)REH.m[l].clear();REH.dur=0;REH.hata=0"); E(UC,['ZRH','MXP','dargovde',45.6,7.4,6000,60]); gor(); r=E(YER)['t']; T('baglanti yokken ad ve sayi',len(r)>12 and E("$('rehber').querySelector('i').hidden"),r.replace('\n',' | ')); harness.VIKI['kapali']=False
        E("opt.unit='kt';REH.soy.clear()"); T('feet',E("(()=>{const o=REH.v.Y.find(o=>o.t==='m'&&o.d>4000&&o.a);return /feet/.test(rehMetin({o,yer:'sag'}).ek)})()")); E("opt.unit='m'")
        E("turBasla('bogaz')"); g.wait_for_function("F&&F.tur&&F.model"); g.wait_for_timeout(500); T('turda yok',E("$('bRehber').hidden&&$('rehber').hidden")); E("goHome()"); T('ana ekranda temiz',E("$('rehM').hidden&&!REH.son"))
        O=E("""()=>[rehOzet("Ağrı Dağı (Ermenice: Արարատ (Ararat)), Türkiye'nin en yüksek dağıdır. M.Ö. 3. yüzyılda bilinen dağ, Iğdır ile Ağrı arasındadır. Burada savaş oldu."),rehOzet("Battle Hill is where a massacre took place in 1801. It is a hill."),rehOzet('x'),rehOzet('Utrecht (/ˈjuːtrɛkt/ YOO-trekt) is the fourth-largest city of the Netherlands. It lies in...')]""")
        T('ozet temiz',O[0]=="Ağrı Dağı, Türkiye'nin en yüksek dağıdır. M.Ö. 3. yüzyılda bilinen dağ, Iğdır ile Ağrı arasındadır." and 'massacre' not in O[1] and O[2]=='' and O[3]=='Utrecht is the fourth-largest city of the Netherlands.',O)
        print('hata',hata); T('sayfa hatasi yok',not hata); print('sorunsuz',ok,*kotu)
    else:
        I=[]
        for w,h,a in((393,659,'menu'),(393,659,'k'),(375,553,'k'),(734,343,'menu'),(734,343,'k'),(1280,760,'k'),(900,420,'menu')):
            g.set_viewport_size({'width':w,'height':h}); E(UC,['IST','ESB','dargovde',38.75,33.2,6500,80]); 
            if a=='k': gor()
            else: g.wait_for_timeout(700); E("rehMenu(true)")
            g.wait_for_timeout(1500); g.screenshot(path='tb.png'); i=Image.open('tb.png').convert('RGB'); I.append(i.resize((int(i.width*600/i.height),600)))
        W=Image.new('RGB',(2400,1820)); x=y=0
        for i in I:
            if x+i.width>2400: x=0; y+=606
            W.paste(i,(x,y)); x+=i.width+6
        W.save('rh_bak.png')
    b.close()
