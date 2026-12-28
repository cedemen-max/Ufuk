# Gerçek gece gökyüzü. t136.py akis → "sorunsuz 22"; t136.py bak → gk_bak.png
from harness import *
mod=sys.argv[1] if len(sys.argv)>1 else 'akis'; ok=0; kotu=[]; hata=[]
def T(ad,v,x=''):
    global ok; print(ad,x,'' if v else 'SORUN',flush=True); ok+=bool(v); v or kotu.append(ad)
OPT="if(!localStorage.getItem('ufuk.opt'))localStorage.setItem('ufuk.opt',JSON.stringify({q:'2',v2:1,v3:1,snd:'0',trf:'0',yer:'0',tod:'gece',hava:'0',tel:'0',rehG:'0'}));{const D0=Date.now(),K=Date.UTC(2026,11,28,22),N=Date.now.bind(Date);Date.now=()=>window.SAAT?window.SAAT:K+(N()-D0)};"
KOY="""([la,lo,h,hdg])=>{ groundAt=()=>0; Object.assign(F,{lat:la*D2R,lon:lo*D2R,alt:h,gs:0,hdg:hdg*D2R,pit:0,roll:0,paused:true}); $('bDevam').hidden=true; NIGHT.t=0; }"""
def basla(E,g,id='dargovde'):
    E("id=>startFlight(byCode.get('IST'),byCode.get('ESB'),PLANES.find(p=>p.id===id),'hava')",id); g.wait_for_function("F&&F.model"); E("kaliteTick=()=>{};rehListe=()=>{}")
with sync_playwright() as p:
    masa=len(sys.argv)>2 and sys.argv[2]=='masa'
    b,g=open_page(p,w=1280 if masa else 393,h=760 if masa else 659,touch=not masa,dpr=2 if mod=='bak' else 1,init=OPT,rehber=True); E=g.evaluate; g.on('pageerror',lambda e:hata.append(str(e)[:200])); g.set_default_timeout(40000)
    if mod=='bak':                                          # arayüz gizli, kamera verilen yöne: [enlem,boylam,yükseklik,tuval yönü (hedef ya da açı),kip,çizgi]
        from PIL import Image; import io
        basla(E,g); I=[]; E("document.head.insertAdjacentHTML('beforeend','<style>#hud,#bDevam{display:none!important}</style>');camera=()=>{};window.BAK=(az,el,f)=>{ const x=axes(F.lat,F.lon,0,0,0), a=az*D2R,e=el*D2R, d=x.mix(x.mix(x.N,Math.cos(a),x.E,Math.sin(a)),Math.cos(e),x.U,Math.sin(e)), u=x.mix(x.mix(x.N,Math.cos(a),x.E,Math.sin(a)),-Math.sin(e),x.U,Math.cos(e)); scene.camera.frustum.fov=f*D2R; scene.camera.setView({destination:v3(F,F.alt+90),orientation:{direction:c3(d),up:c3(u)}}); if(F.model)F.model.show=false; }; window.YON=v=>{ const x=axes(F.lat,F.lon,0,0,0), w=gokUy(gokDon(gokMs(F)),v); return [Math.atan2(dot3(w,x.E),dot3(w,x.N))*R2D,Math.asin(dot3(w,x.U))*R2D]; };0")
        L=[([39,33],"YON(gokVek(84*D2R,0))",70,'gece','1'),([39,33],"YON(gokVek(84*D2R,0))",70,'gece','2'),([39,33],"YON(GOK.c.ay)",70,'gece','2'),([39,33],"YON(GOK.c.ay)",9,'gece','1'),
           ([69,20],"[340,24]",75,'gece','1'),([62,25],"[0,14]",75,'gece','2'),([-28,20],"YON(gokVek(266*D2R,-29*D2R))",80,'gece','1'),([39,33],"[250,10]",70,'aksam','2')]
        for y,yon,f,tod,c in L:
            E(KOY,[*y,10500,0]); E(f"opt.tod='{tod}';opt.gok='{c}';NIGHT.t=0"+(";SAAT=Date.UTC(2027,6,3,1)" if y[0]==-28 else ";SAAT=0")); g.wait_for_timeout(700); E(f"BAK(...{yon},{f})"); g.wait_for_timeout(500); I.append(Image.open(io.BytesIO(g.screenshot())).convert('RGB'))
        w,h=I[0].size; W=Image.new('RGB',(4*w,2*h)); [W.paste(i,(k%4*w,k//4*h)) for k,i in enumerate(I)]; W.save('gk_bak.png')
    else:
        T('gunduz ana ekran: gokyuzu yok',E("opt.tod='gun';NIGHT.t=0;1") and (g.wait_for_timeout(900),E("!(GOK.o&&GOK.o.show)"))[1]); E("opt.tod='gece';NIGHT.t=0"); basla(E,g); E(KOY,[39,33,10500,140]); g.wait_for_function("GOK.o&&GOK.o.show&&GOK.g>.95")
        T('yalniz yildizlar',E("scene.skyBox===GOK.o&&GOK.o.cmd.count===GOK.o.bas")); E("opt.gok='2'"); g.wait_for_timeout(400); T('cizgi ve adlar',E("GOK.o.cmd.count===GOK.o.hep"))
        E("window.AL=(v,la,lo)=>{ const p={lat:la*D2R,lon:lo*D2R}, x=axes(p.lat,p.lon,0,0,0), w=gokUy(gokDon(gokMs(p)),v); return [Math.asin(dot3(w,x.U))*R2D,(Math.atan2(dot3(w,x.E),dot3(w,x.N))*R2D+360)%360]; };0")
        r=E("AL(gokVek(37.95*D2R,89.264*D2R),39,33)"); T('Kutup Yildizi kuzeyde, enlem yuksekliginde',abs(r[0]-39)<1.1 and (r[1]<1.5 or r[1]>358.5),[round(q,2) for q in r]); r=E("AL(gokVek(84*D2R,0),39,33)"); T('aralikta Avci gece yarisi guneyde',45<r[0]<53 and 150<r[1]<215,[round(q) for q in r])
        r=E("[Date.UTC(2026,11,24,1,28),Date.UTC(2027,0,7,20,24),Date.UTC(2027,1,20,23,24)].map(t=>gokEvre(gokCisim(t)))"); T('ayin evresi: dolunay, yeni ay, dolunay',abs(r[0]-.5)<.01 and min(r[1],1-r[1])<.01 and abs(r[2]-.5)<.01,[round(q,3) for q in r])
        T('kutup isigi Ankara yok',E("GOK.kut")==0); E(KOY,[69,20,10500,330]); g.wait_for_timeout(900); T('kutup isigi Tromso var',E("GOK.kut")>.4,E("GOK.kut")); E(KOY,[39,33,10500,140]); g.wait_for_timeout(900)
        r=E("gokBul(true).map(e=>[e.gok.bas,e.gok.ek,e.yer])"); T('rehber gorunenleri siralar',len(r)>=3 and any('Avcı' in q[0] for q in r),r[0]); s=E("Object.values(GOK_SOZ).every(q=>q[3].length===3&&q[3].every(t=>t.length>20))&&GOK_GSOZ.every(q=>q.length===3)&&Object.keys(GOK_SOZ).every(k=>GOK_VERI.t.some(t=>t[0]===k))"); T('uc dilde metin',s)
        for d,k in (('en','In the sky|High above'),('nl','aan de hemel|Hoog boven')): E("d=>{opt.reh=d;NIGHT.t=0}",d); g.wait_for_timeout(1000); T('dil '+d,E("k=>GOK.o.dil===opt.reh&&new RegExp(k).test(gokBul(true)[0].gok.bas)",k),E("gokBul(true).slice(0,3).map(e=>e.gok.bas)"))
        E("opt.reh='tr';opt.rehG='1';REH.v={G:new Map(),Y:[]};NIGHT.t=0"); g.wait_for_timeout(900); g.tap('#bRehber'); g.tap('#rehM [data-k=ne]'); g.wait_for_timeout(200); t=E("$('rehber').hidden?'':$('rehber').innerText"); T('ne goruyorum gokyuzunu anlatir','gökyüzünde' in t or 'Yukarıda' in t,t[:120].replace('\n',' '))
        g.tap('#bRehber'); g.wait_for_timeout(150); g.tap('#rehM [data-k=gok]'); T('menuden cizgileri kapat',E("opt.gok==='1'&&store.get('opt').gok==='1'")); E("rehMenu(false)")
        E("HV.gok=1;hvTick=()=>{};NIGHT.t=0"); g.wait_for_timeout(900); T('kapali havada gorunmez',E("!GOK.o.show&&!gokBul(true).length")); E("HV.gok=0;opt.tod='aksam';NIGHT.t=0"); g.wait_for_timeout(900); T('aksam: gunes diski ve az yildiz',E("scene.sun.show&&!scene.sunBloom&&GOK.g>.02&&GOK.g<.6"),E("GOK.g"))
        E("opt.q='1';opt.tod='gece';NIGHT.t=0"); g.wait_for_timeout(1000); T('Akici: kutup isigi cizilmez',E("GOK.o.q&&GOK.kut===0&&GOK.o.show")); E("opt.tod='gun';NIGHT.t=0"); g.wait_for_timeout(900); T('gunduz her sey kapanir',E("!GOK.o.show&&!scene.sun.show"))
        E("opt.tod='gece';NIGHT.t=0"); g.wait_for_timeout(900); E("goHome()"); g.wait_for_timeout(900); T('ana ekran calisir',E("!F&&GOK.o.show")); E("uzBasla()"); g.wait_for_function("F&&F.uzay&&UZ.eski"); g.wait_for_timeout(600); T('uzay kendi gokyuzunu kullanir',E("scene.skyBox!==GOK.o&&scene.sun.show")); E("goHome()"); g.wait_for_timeout(1300); T('uzaydan donunce geri gelir',E("scene.skyBox===GOK.o&&GOK.o.show"))
        T('hata yok',not hata,hata); print('sorunsuz',ok,*kotu)
    b.close()
