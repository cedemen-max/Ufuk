# Ünlü yapılar. akis: yaklaşınca yükleme, yakın/uzak hal, silme, ayar | bak <id,id> [gece] [uz=2.2] [yon=30,200] [yuk=.6]: görüntü kolajı (GERCEK=1 gerçek arazi ve binalarla, ağ ister)
import sys,os
if os.environ.get('GERCEK'): os.environ['SEHIR']='1'
import harness; from harness import *
from PIL import Image
if os.environ.get('GERCEK'):
    import subprocess,hashlib,json; O='/tmp/tur_ham/'; os.makedirs(O,exist_ok=True); T0=harness.ter
    def al(u):
        f=O+hashlib.md5(u.encode()).hexdigest()
        if not os.path.exists(f): open(f,'wb').write(subprocess.run(['curl','-sfL','--compressed','-m','12',u],capture_output=True).stdout)
        return open(f,'rb').read() or (os.remove(f) if os.path.exists(f) else None)
    harness.ter=lambda z,x,y:al(f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png') or T0(z,x,y)
    UR=json.loads(al('https://tiles.openfreemap.org/planet'))['tiles'][0]
    harness.sehir=lambda z,x,y:al(UR.replace('{z}',str(z)).replace('{x}',str(x)).replace('{y}',str(y)))
mod=sys.argv[1] if len(sys.argv)>1 else 'akis'; A=sys.argv[2:]; iyi=0; hata=[]
OPT="if(!localStorage.getItem('ufuk.opt'))localStorage.setItem('ufuk.opt',JSON.stringify({q:'%s',v2:1,v3:1,snd:'0',trf:'0',gem:'0',yer:'0',lab:'0',tod:'%s',hava:'0',tel:'0'}));"
KOY="([id,u,a,k])=>{ const q=UNLU.L.find(y=>y.id===id), p=dest(q,q.hdg+a*D2R,u); F.lat=p.lat; F.lon=p.lon; F.alt=q.h+k; F.hdg=view.hdg=course(p,q); F.pit=F.roll=0; F.v=0; F.auto=false; }"
def T(ad,t,x=''):
    global iyi; iyi+=bool(t); print(ad,x,'tamam' if t else 'SORUN',flush=True)
def kv(a,s): return next((x[len(a)+1:] for x in A if x.startswith(a+'=')),s)
with sync_playwright() as p:
    bak=mod=='bak'; b,g=open_page(p,w=900 if bak else 390,h=640 if bak else 844,touch=not bak,init=OPT%('2' if bak else '2','gece' if 'gece' in A else 'aksam' if 'aksam' in A else 'gun')); g.set_default_timeout(60000); g.on('pageerror',lambda e:hata.append(str(e)[:300])); g.on('console',lambda m:hata.append(m.text[:600]) if 'yap' in m.text or 'shader' in m.text.lower() else None)
    g.wait_for_function("ready&&AIR.length>1000"); g.evaluate("kaliteTick=()=>{};W.resolutionScale=%s;step=()=>{};durTus=()=>{};0"%('1' if bak else '.4'))
    BAS="id=>{ const q=UNY[id]; startFlight(byCode.get('IST'),null,PLANES.find(p=>p.id==='helikopter'),'hava',{yeni:1,gez:{ad:'Yapı',lat:q[0]*D2R,lon:q[1]*D2R,el:q[3]},lat:q[0]*D2R,lon:q[1]*D2R,hdg:0,gs:q[3],alt:q[3]+400,v:0,thr:.5}); }"
    if bak:
        I=[]; uz=float(kv('uz','2.4')); yk=float(kv('yuk','.7')); yon=[float(v) for v in kv('yon','30,-130').split(',')]
        for i in A[0].split(','):
            g.evaluate("F&&goHome()"); g.evaluate(BAS,i); g.wait_for_function("F&&F.model&&!busy"); g.evaluate("$('hud').style.opacity=0;F.model.show=false;const k0=camTick;0") if 0 else g.evaluate("$('hud').style.opacity=0;0")
            for a in yon:
                r=g.evaluate("([id,uz,a,yk])=>{ const q=UNLU.L.find(y=>y.id===id)||{lat:F.lat,lon:F.lon,hdg:0,h:0}, R=q.D?Math.min(q.D.R,q.D.ust*1.6):70, H=q.D?q.D.ust:60, u=Math.max(R,H*.6)*uz, p=dest(q,q.hdg+a*D2R,u); F.lat=p.lat; F.lon=p.lon; F.alt=q.h+H*yk; F.hdg=course(p,q); window._bk=[q,H]; return !!q.D; }",[i,uz,a,yk])
                if not r: g.wait_for_function("id=>(UNLU.L.find(y=>y.id===id)||{}).D",arg=i); g.evaluate("([id,uz,a,yk])=>{ const q=UNLU.L.find(y=>y.id===id), R=Math.min(q.D.R,q.D.ust*1.6), H=q.D.ust, u=Math.max(R,H*.6)*uz, p=dest(q,q.hdg+a*D2R,u); F.lat=p.lat; F.lon=p.lon; F.alt=q.h+H*yk; F.hdg=course(p,q); window._bk=[q,H]; }",[i,uz,a,yk])
                g.evaluate("window._c||(window._c=1,scene.preRender.addEventListener(()=>{ if (!F||!window._bk) return; const [q,H]=_bk, o=v3(F,visAlt(F.alt)+hOff(F)), t=v3(q,visAlt(q.h+H*.42)+hOff(q)), d=C.Cartesian3.normalize(C.Cartesian3.subtract(t,o,new C.Cartesian3()),new C.Cartesian3()), u=C.Cartesian3.normalize(o,new C.Cartesian3()), r=C.Cartesian3.normalize(C.Cartesian3.cross(d,u,new C.Cartesian3()),new C.Cartesian3()); scene.camera.setView({destination:o,orientation:{direction:d,up:C.Cartesian3.cross(r,d,new C.Cartesian3())}}); if (F.model) F.model.show=false; }));0")
                g.wait_for_function("id=>{const q=UNLU.L.find(y=>y.id===id);return q.M&&!q.yuk}",arg=i); g.wait_for_timeout(int(kv('bekle','6000'))); sf=f'/tmp/yp{os.getpid()}.png'; g.screenshot(path=sf); I.append(Image.open(sf).convert('RGB').resize((900,640)))
            print(i,g.evaluate("id=>{const q=UNLU.L.find(y=>y.id===id);return [q.kd,q.h,elevAt(q,12),scene.globe.getHeight(C.Cartographic.fromRadians(q.lon,q.lat))-hOff(q),scene.frameState.fps]}",i),flush=True)
        n=len(yon); W=Image.new('RGB',(n*904,(len(I)+n-1)//n*644)); [W.paste(m,(j%n*904,j//n*644)) for j,m in enumerate(I)]; W.save(f"un_{A[0].split(',')[0]}{'_gece' if 'gece' in A else ''}.png"); print(hata[:4]); b.close(); sys.exit()
    E=g.evaluate; Y="UNLU.L.find(y=>y.id==='%s')"; S=lambda i:E("(()=>{ const y=%s; return y?[y.s,y.kd,!!(y.M&&y.M[0].m.show)]:[0,-1,false]; })()"%(Y%i))
    def B(i,kd,s=60000): g.wait_for_function("([i,k])=>{ const y=UNLU.L.find(y=>y.id===i); return y&&y.s===2&&y.kd===k&&!y.yuk; }",arg=[i,kd],timeout=s); g.wait_for_timeout(900)
    IST=[]; g.on('request',lambda r:IST.append(r.url.split('/u/')[1]) if '/u/y_' in r.url else None)
    T('ana ekranda yok',E("UNLU.L.every(y=>!y.s)") and not IST); E("$('bGez').click()"); g.wait_for_timeout(600); l=E("[...document.querySelectorAll('#res button')].map(b=>b.textContent)"); T('hazir liste',any(x.startswith('Ayasofya') for x in l) and any(x.startswith('Eyfel') for x in l) and len(l)==17,len(l)); g.screenshot(path='un_liste.png'); g.fill('#q','36,57 29,14'); g.wait_for_timeout(1200); T('aramada liste yok',len(E("[...document.querySelectorAll('#res button')].map(b=>b.textContent)"))==1); g.fill('#q',''); g.wait_for_timeout(1200)
    E("[...document.querySelectorAll('#res button')].find(b=>/^Galata/.test(b.textContent)).click()"); T('listeden secilir',E("GEZ.n&&GEZ.n.ad")=='Galata Kulesi'); E("GEZ.n=null;closeSheets()")
    E(BAS,'ayasofya'); g.wait_for_function("F&&F.model&&!busy"); E(KOY,['ayasofya',400,30,150]); B('ayasofya',0); T('yakinda ayrintili hali',S('ayasofya')==[2,0,True],S('ayasofya')); T('zemin duz',E("(()=>{ const y=%s; return [0,1,2,3].every(k=>Math.abs(elevAt(dest(y,k*1.57,45),12)-y.h)<.6); })()"%(Y%'ayasofya')),E("(()=>{ const y=%s; return [0,1,2,3].map(k=>elevAt(dest(y,k*1.57,45),12)); })()"%(Y%'ayasofya'))); T('komsulari da iner',S('sultanahmet')[0]==2 and S('galata')[0]==2); T('uzaktakiler inmez',not any('burj' in u or 'pisa' in u or 'anitkabir' in u for u in IST),IST)
    T('harita binasi silinir',E("(()=>{ const y=%s, n=2**14, X=(y.lon/(2*Math.PI)+.5)*n, Y=mercY(y.lat)*n, o=yapiSil(Math.floor(X),Math.floor(Y))||[]; return o.some(q=>Math.hypot(q[0]-(X%%1)*4096,q[1]-(Y%%1)*4096)<q[2]); })()"%(Y%'ayasofya')))
    E(KOY,['ayasofya',5000,30,400]); B('ayasofya',1); T('uzakta sade hali',S('ayasofya')==[2,1,True],S('ayasofya')); n=len(IST); E(KOY,['ayasofya',400,30,150]); B('ayasofya',0); T('yeniden inmez',len(IST)==n)
    T('gunduz isik yok',E("%s.M[0].sh.uniforms.u_g.value"%(Y%'ayasofya'))<.05); E("opt.tod='gece'"); g.wait_for_timeout(2500); T('gece isiklanir',E("%s.M[0].sh.uniforms.u_g.value"%(Y%'ayasofya'))>.8); E("opt.tod='gun'")
    E("opt.bina='0'"); g.wait_for_timeout(1500); T('binalar kapaliyken yok',E("UNLU.L.every(y=>!y.s)"),E("UNLU.L.filter(y=>y.s).map(y=>y.id)")); E("opt.bina='1'"); g.wait_for_timeout(1500); B('ayasofya',0); T('yeniden acilir',S('ayasofya')[2])
    n=E("scene.primitives.length"); E(KOY,['ayasofya',40000,30,400]); g.wait_for_timeout(2500); T('uzaklasinca silinir',E("UNLU.L.every(y=>!y.s&&!y.M)") and E("scene.primitives.length")<n,[n,E("scene.primitives.length")])
    g.route('**/u/y_burj.bin',lambda r:r.abort()); E(KOY,['burj',900,30,300]); g.wait_for_timeout(2500); T('dosya gelmezse oyun surer',E("%s.s===0&&%s.dur>performance.now()&&!!F"%(Y%'burj',Y%'burj'))); hata[:]=[h for h in hata if 'yapı burj' not in h]
    E(KOY,['bigben',500,30,120]); B('bigben',0); E("opt.tod='simdi'"); r=E("(()=>{ const y=%s, d=new Date(gokMs(y)); return [unSaat(y),(d.getUTCHours()+d.getUTCMinutes()/60)%%12]; })()"%(Y%'bigben')); T('big ben londra saati',min(abs(r[0]-r[1]),abs(abs(r[0]-r[1])-1))<.05,r); E("opt.tod='gun'")
    for i in ('sultanahmet','suleymaniye','galata','kizkulesi','anitkabir','piramit','kolezyum','pisa','tacmahal','ozgurluk','empire'): E(KOY,[i,500,30,150]); B(i,0); r=S(i); T(i,r==[2,0,True],r if r!=[2,0,True] else '')
    E("goHome()"); g.wait_for_timeout(2500); T('ana ekranda silinir',E("UNLU.L.every(y=>!y.s&&!y.M)")); T('hata yok',not hata,hata[:3]); print('sorunsuz',iyi); b.close()
