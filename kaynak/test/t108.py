"""İniş takımı kapakları. akis: Teker düğmesiyle aç/kapa sırası, beklenen "sorunsuz 7"
bak [uçak,...] [gp,gp]  -> g_<uçak>.png: alttan görünüş, her satır bir teker konumu"""
from harness import *
import sys
MOCK=open('mock.js').read(); NE=sys.argv[1] if len(sys.argv)>1 else 'bak'; HEP='dargovde,genisgovde,dev,supersonik,isjeti,turboprop,kargo,savas'; L=(sys.argv[2] if len(sys.argv)>2 else HEP if NE=='bak' else 'dargovde,dev,supersonik,isjeti,turboprop,kargo,savas').split(','); GP=[float(x) for x in (sys.argv[3] if len(sys.argv)>3 else '1,0').split(',')]
with sync_playwright() as p:
    b,g=open_page(p,w=640,h=400,init="localStorage.setItem('ufuk.opt',JSON.stringify({q:'2',v2:1,v3:1,snd:'0',tod:'gun'}))"); g.evaluate("W.resolutionScale=1;scene.msaaSamples=4;kaliteTick=()=>{}"); g.evaluate('()=>{'+MOCK+'}'); g.add_style_tag(content='#hud,#credits{display:none!important}')
    iyi=0
    for ID in L if NE=='akis' else []:
        o=[]
        for mod in('pist','hava'):
            g.evaluate(f"sel.from=byCode.get('IST');sel.to=byCode.get('ADB');sel.plane=PLANES.find(p=>p.id==='{ID}');sel.mode='{mod}';startFlight(sel.from,sel.to,sel.plane,sel.mode)"); g.wait_for_function(f"F&&F.P.id==='{ID}'&&F.model&&F.model._gercek&&F.model.ready&&F.kn",timeout=60000); g.wait_for_timeout(500); g.evaluate("window._n=0;window._s&&_s();window._s=scene.postRender.addEventListener(()=>_n++);0"); g.wait_for_function('_n>4',timeout=60000)   # makine yüklüyken 500 ms'de ilk kare çizilmeyebilir
            o.append(g.evaluate("[F.gp,F.model._boya.uniforms.u_j.value.w,F.model.getNode('takim').show]"))
        k=g.evaluate("()=>{ W.useDefaultRenderLoop=false; scene.preUpdate.removeEventListener(tick); setAuto(false); const L=[]; for(const h of [1,0]){ $('bTeker').click(); for(let i=0;i<140;i++){ tekerAdim(.05); place(.05); kanatTick(.05); L.push([F.gp,F.model._boya.uniforms.u_j.value.w,F.model.getNode('takim').show]); } } scene.preUpdate.addEventListener(tick); W.useDefaultRenderLoop=true; return L }"); o+=[k[139],k[-1]]
        kpk=ID not in('dargovde','supersonik'); w=1; hata=[]   # bu ikisinde kapak yok, teker hemen hareket eder
        if o!=[[1,0,True],[0,w,False],[1,0,True],[0,w,False]]: hata.append(o)
        if kpk and any(t and a>.15 for q,a,t in k): hata.append('kapak kapaliyken teker gorundu')
        if len(k)<8 or not any(0<a<1 for q,a,t in k): hata.append('ara hareket yok')
        iyi+=not hata; print(ID,'kare',len(k),'ara kapak',sorted({round(a,2) for q,a,t in k})[:6],hata or 'tamam',flush=True); g.evaluate("goHome()")
    if NE=='akis': print('sorunsuz',iyi)
    for ID in L if NE=='bak' else []:
        g.evaluate(f"sel.from=byCode.get('IST');sel.to=byCode.get('ADB');sel.plane=PLANES.find(p=>p.id==='{ID}');sel.mode='hava';startFlight(sel.from,sel.to,sel.plane,sel.mode)"); g.wait_for_function(f"F&&F.P.id==='{ID}'&&F.model&&F.model._gercek&&F.model.ready&&F.kn",timeout=60000)
        g.evaluate("setAuto(false);F.paused=true;F.roll=F.pit=F.gam=0;scene.globe.show=false;scene.skyBox&&(scene.skyBox.show=false);scene.backgroundColor=C.Color.fromCssColorString('#9fc0e8')"); im=[]
        for q in GP:
            g.evaluate(f"F.gp=F.gc={q}")
            for px,py,pz in [(0,-1,.05),(.5,-.6,.8),(-.9,-.25,.1),(.9,-.5,-.6)]:   # kamera yönü: sağ/yukarı/burun
                g.evaluate("""([x,y,z])=>{ window._kam&&_kam(); const f=()=>{ const X=F.ax,R=F.P.len*.95,l=Math.hypot(x,y,z),d=[0,1,2].map(i=>(X.r[i]*x+X.u[i]*y+X.f[i]*z)/l*R), o=F.pos; const pos=new C.Cartesian3(o.x+d[0],o.y+d[1],o.z+d[2]), dir=new C.Cartesian3(-d[0]/R,-d[1]/R,-d[2]/R), h=Math.abs(y/l)>.95?X.f:X.u; const rg=C.Cartesian3.normalize(C.Cartesian3.cross(dir,new C.Cartesian3(...h),new C.Cartesian3()),new C.Cartesian3()); scene.camera.frustum.fov=.62; scene.camera.setView({destination:pos,orientation:{direction:dir,up:C.Cartesian3.cross(rg,dir,new C.Cartesian3())}}); }; window._kam=scene.preRender.addEventListener(f); }""",[px,py,pz])
                g.wait_for_timeout(700); im.append(Image.open(io.BytesIO(g.screenshot())).convert('RGB'))
        o=Image.new('RGB',(2560,400*len(GP)))
        for i,v in enumerate(im): o.paste(v,(i%4*640,i//4*400))
        o.save(f'g_{ID}.png'); print(ID,g.evaluate("F.model._gercek"),flush=True)
        g.evaluate("_kam();_kam=null;scene.globe.show=true;goHome()")
    b.close()
