# Canlı trenler. t152.py akis → "sorunsuz N"; t152.py bak [sefer süzgeci] [ist=Utrecht Centraal] [gece] [masa] → ry_<ad>.png kolajı (gerçek saatler, arazi ve şehir; ağ ister)
import sys,os,json,time
mod=sys.argv[1] if len(sys.argv)>1 else 'akis'; A=sys.argv[2:]; GER=mod=='bak'; os.environ['SEHIR']='1'
from harness import *
import harness
if GER:
    import subprocess,hashlib; O='/tmp/tur_ham/'; os.makedirs(O,exist_ok=True); T0=harness.ter; I0=harness.img
    def al(u):
        f=O+hashlib.md5(u.encode()).hexdigest()
        if not os.path.exists(f): open(f,'wb').write(subprocess.run(['curl','-sfL','--compressed','-m','12',u],capture_output=True).stdout)
        return open(f,'rb').read() or (os.remove(f) if os.path.exists(f) else None)
    harness.ter=lambda z,x,y:al(f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png') or T0(z,x,y)
    UR=json.loads(al('https://tiles.openfreemap.org/planet'))['tiles'][0]; harness.sehir=lambda z,x,y:al(UR.replace('{z}',str(z)).replace('{x}',str(x)).replace('{y}',str(y)))
    def gor(z,x,y,*_):
        r=np.random.default_rng(z*7919+x*31+y)
        g=r.normal(0,5,(256,256,1)); t=np.asarray(Image.fromarray(r.uniform(0,1,(9,9)).astype(np.float32)).resize((256,256),Image.BICUBIC))[...,None]; c=np.array([92,108,70])*(1-t)+np.array([126,122,96])*t+g; o=io.BytesIO(); Image.fromarray(np.clip(c,0,255).astype(np.uint8)).save(o,'JPEG',quality=88); return o.getvalue()
    harness.img=gor
    def canli():
        f=O+'ray.json'
        if not os.path.exists(f) or time.time()-os.path.getmtime(f)>240:
            d=subprocess.run(['curl','-sfL','--compressed','-m','25','-H','Origin: https://cedemen-max.github.io','https://ufuk.edemen-claude.workers.dev/v1/ray/nl'],capture_output=True).stdout
            if d: open(f+str(os.getpid()),'wb').write(d); os.replace(f+str(os.getpid()),f)
        return json.load(open(f))
    RAYV['j']=canli
TG='/tmp/tg%d.png'%os.getpid(); hata=[]; OPT="window.ARA_SUNUCU='https://ara.test';localStorage.setItem('ufuk.opt',JSON.stringify({q:'%s',v2:1,v3:1,snd:'0',trf:'0',yer:'0',tod:'%s',hava:'0',tel:'0',lab:'1',gem:'0',gerS:'0',gerH:'0'}));"%('2' if GER else '1','gece' if 'gece' in A else 'gun')
with sync_playwright() as p:
    masa='masa' in A; YT='yatay' in A; b,g=open_page(p,w=1280 if masa else 734 if YT else 393,h=760 if masa else 343 if YT else 659,dpr=1 if masa or not GER else 2,touch=not masa,init=OPT); g.on('pageerror',lambda e:hata.append(str(e)[:300])); g.on('console',lambda m:hata.append(m.text[:300]) if m.type in('error','warning') and 'ERR_' not in m.text and 'GL Driver' not in m.text else None); E=lambda s,a=None:g.evaluate(s,a) if a is not None else g.evaluate(s)
    E("kaliteTick=()=>{};W.resolutionScale=%s;0"%('.4' if not GER else '1' if masa else '.6'))
    if mod=='bak':
        I=[]; ist=next((a[4:] for a in A if a.startswith('ist=')),None); suz=next((a for a in A if a not in('gece','masa','yatay') and '=' not in a),''); gor_=next((a[2:] for a in A if a.startswith('g=')),'16,17,18,19,20')
        def cek(t=1500): g.wait_for_timeout(t); g.screenshot(path=TG,timeout=120000); i=Image.open(TG).convert('RGB'); I.append(i.resize((int(i.width*900/i.height),900)))
        E("i=>{ if(i) RAY.seh=i; openSheet('gercekS'); kulSekme('ray'); }",ist or ''); g.wait_for_selector('#gercekL [data-rh]',timeout=60000)
        if 'liste=1' in A: cek(500)
        r=E("""([ist,s])=>{ const t=raySaat()/1e3; if (ist&&!s) { rayBasla({ist:RAY.istS.get(ist)}); return ist; } const L=[...RAY.T.values()].filter(q=>(q.T.ad+' '+q.h.op+' '+q.no+' '+q.son).match(new RegExp(s||'cift','i'))&&q.S[0].b<t-60&&q.S[q.S.length-1].a>t+200).map(q=>{ const d=rayDurum(q,t); return [q,q.S[d.i+1].a-t,t-q.S[d.i].b]; }).filter(x=>x[1]>50&&x[2]>50).sort((a,b)=>b[1]-a[1]); const q=(L[0]||[])[0]; if (!q) return 'yok'; rayBasla({tren:q.id}); return [q.id,rayAdi(q),q.son,L.length]; }""",[ist,suz]); print(r,flush=True)
        g.wait_for_function("F&&F.ray&&TG.L.length>2",timeout=90000); print(E("[TG.L.length,view.mode,RAY.T.size]"),flush=True)
        js=next((a[3:] for a in A if a.startswith('js=')),None)
        if js: g.wait_for_timeout(6000); print(E(js),hata[:5]); b.close(); sys.exit()
        kam=next((a[4:] for a in A if a.startswith('kam=')),None)   # vagon içinde göz yerleri: x,y,z,yön,eğim;…
        if kam:
            E('rayGor(17)'); g.wait_for_function('TG.IC',timeout=40000); g.wait_for_timeout(9000)
            for k in kam.split(';'): x=list(map(float,k.split(','))); E('v=>{ RAY.goz=v.slice(0,3); view.yaw=v[3]; view.pitch=v[4]; }',x); cek(2500)
            W=Image.new('RGB',(sum(i.width+6 for i in I),900)); x=0
            for i in I: W.paste(i,(x,0)); x+=i.width+6
            W.save('ry_kam_%s.png'%suz.split()[0]); b.close(); sys.exit()
        for m in map(int,gor_.split(',')):
            E("i=>{ rayGor(i); }",m); g.wait_for_timeout(1500)
            if m in(17,): g.wait_for_function("TG.IC",timeout=40000)
            cek(14000 if m==int(gor_.split(',')[0]) else 9000)
        print(E("(()=>{ const q=raySecili(); return [TG.S&&TG.S.no,TG.S&&TG.S.sus.length,TG.L.length,q&&q.p&&[q.p.v,q.p.s,q.p.L,q.p.duz],(RAY.PL||[]).length,F.alt,F.gs,RAY.sira.length,BINA.T.size]})()"),hata[:6],flush=True)
        W=Image.new('RGB',(sum(i.width+6 for i in I),900)); x=0
        for i in I: W.paste(i,(x,0)); x+=i.width+6
        W.save('ry_%s.png'%(re.sub(r'\W+','_',ist or suz or 'cift')+('_gece' if 'gece' in A else ''))); b.close(); sys.exit()
    # ---- akis: uydurma seferler, gerçek ray ağı (u/ray.bin) ----
    import gzip,struct
    T_=lambda ad,ok,ek='':(print(('tamam ' if ok else 'YANLIS ')+ad,ek if not ok else '',flush=True),SON.append(ok)); SON=[]
    E("rayAg()"); g.wait_for_function("RG.hazir",timeout=60000)
    # ikişer duraklı düzgün seferler: tren Utrecht Centraal > Amsterdam yönü, metro, tramvay
    ID=E("""()=>{ const D=[...RG.D.values()], b=(a,p)=>D.find(d=>d.ad===a&&(!p||d.p===p)), H=[...RG.H.values()], h=(k,f)=>H.find(h=>h.k===k&&(!f||f(h))).id, u=b('Utrecht Centraal','5'), w=b('Amsterdam Bijlmer ArenA')||b('Breukelen'), a=b('Amsterdam Centraal'), y=b('Schiphol Airport'), hf=b('Hoofddorp'), me=D.filter(d=>/Rokin/.test(d.ad)), mv=D.filter(d=>/Vijzelgracht/.test(d.ad)); let m=null; for (const p of me) for (const q of mv) { const z=rgYol(p,q,1); if (!z.duz&&(!m||z.L<m[2])) m=[p.id,q.id,z.L]; }
      let t=null; const L=D.filter(d=>/^Den Haag, /.test(d.ad)); for (let i=0;i<L.length&&!t;i++) for (let j=0;j<40;j++) { const q=L[(i*7+j)%L.length], z=Math.hypot(q.x-L[i].x,q.y-L[i].y)*.37; if (z<250||z>900) continue; const yy=rgYol(L[i],q,2); if (!yy.duz&&yy.L<1200) { t=[L[i].id,q.id]; break; } }
      return {u:u.id,w:w.id,a:a.id,y:y.id,hf:hf.id,m,t,ic:h(0,h=>h.op==='NS'&&/^IC\\d/.test(h.no)),sp:h(0,h=>h.op==='NS'&&/^S\\d/.test(h.no)),me:h(1),tr:h(2)}; }""")
    GEC=[0]; ek=[0]
    def veri():
        n=int(time.time()); L=[[1001,ID['ic'],3001,'',n-300,[ID['u'],0,0,ID['w'],1140,60,ID['a'],600,0],GEC[0],['5','8','2b']],[1002,ID['sp'],4001,'',n+240,[ID['u'],0,0,ID['w'],1300,0],0,['5','3']],[1003,ID['sp'],4002,'',n+400,[ID['y'],0,0,ID['hf'],240,0],720,['4','2']]]
        if ek[0]: L[0][4]=ek[0]; 
        return {'an':n,'T':L,'M':[[2001,ID['me'],'GVB:52','',n-20,[ID['m'][0],0,0,ID['m'][1],110,0],0],[2002,ID['tr'],'HTM:3','',n-20,[ID['t'][0],0,0,ID['t'][1],110,0],0],[2003,99999999,'X:1','',n,[1,0,0,2,60,0],0]]}
    RAYV['j']=veri; BEK=lambda s,t=60000:g.wait_for_function(s,timeout=t)
    E("openSheet('gercekS')"); g.click('#gercekT [data-m=ray]'); E("rayListe('Utrecht Centraal')"); g.wait_for_selector('#gercekL [data-rh]',timeout=60000); r=E("[$('gercekH').textContent,$('gerY').parentNode.hidden,document.querySelectorAll('#gercekL [data-rt]').length,$('gercekL').textContent,$('gercekT').scrollWidth<=$('gercekT').clientWidth+1]")
    T_('liste acilir',r[0]=='Canlı trenler' and r[1] and r[2]==1 and 'Peron 5' in r[3] and 'OpenStreetMap' in r[3] and 'hesaplanır' in r[3],r); T_('sekmeler sigar',r[4])
    g.fill('#gercekN','schip'); g.wait_for_timeout(300); r=E("$('gercekL').textContent"); T_('istasyon arama','Schiphol Airport' in r,r[:200]); g.click('#gercekL [data-rq]'); g.wait_for_selector('#gercekL [data-rt]'); r=E("$('gercekL').textContent"); T_('gecikme yazar','+12 dk' in r and 'Hoofddorp' in r,r[:300]); T_('dakikada bir sorgu',len(RAYV['istek'])==1,len(RAYV['istek']))
    r=E("""()=>{ const q=RAY.T.get('t1001'), t=q.S[0].b; const o=[]; let s=-1, ge=true; for (let i=0;i<=1140;i+=5) { const d=rayDurum(q,t+i); if (d.s<s-.01) ge=false; s=d.s; o.push(d.v); } const y=rayYol(q,0); rayYolCoz(q,0); let en=0; const z=q.y[0]; const so=rayDurum(q,q.S[1].a-1); return [ge,Math.max(...o)*3.6,o[0],z.duz,z.L,so.L-so.s,rayDurum(q,q.S[1].a+20).dur]; }"""); T_('gercek saate uyan hareket',r[0] and 60<r[1]<200 and r[2]==0 and r[3] is None and r[5]<3 and r[6]==1,r)
    T_('bilinmeyen hat atlanir',E("RAY.T.size")==5,E("RAY.T.size"))
    r=E("""()=>{ let n=0,x=0; for (const id of ['t1001','m2001','m2002','t1003']) { const q=RAY.T.get(id); rayYolCoz(q,0); const c=rayCizgi(q,0); for (let s=0;s<c.L;s+=20) { const p=rayNok(c,s); n++; const y=rgYakin(p.x,p.y,1.5/.37); if (!y.length) x++; } } return [n,x]; }"""); T_('hep ray ustunde',r[0]>100 and r[1]==0,r)
    g.click('#gercekL [data-rs]') if False else E("rayBasla({tren:'t1001'})"); BEK("F&&F.ray&&TG.S&&TG.L.length>3"); r=E("[view.mode,$('kulK').hidden,$('kulA').textContent,$('kulD').textContent,$('kulG').textContent,$('hud').className,RAY.duz,getComputedStyle($('acts')).display]"); T_('trenin yaninda baslar',r[0]==16 and not r[1] and r[2].startswith('Intercity') and 'km/sa' in r[3] and r[4]=='İçine bin' and r[6]==1,r)
    r=E("""()=>{ const q=raySecili(), c=rayCizgi(q,q.p.i), a=rayVagon(q,0,c,F.ray.cer), b=rayVagon(q,1,c,F.ray.cer); return [Math.hypot(a.x-b.x,a.y-b.y),q.T.L,TG.S.no,TG.S.sus.length]; }"""); T_('vagonlar bitisik, cevrede raylar',abs(r[0]-r[1])<.25 and r[2]>0 and r[3]>5,r)
    a=E("RAY.T.get('t1001').p.s"); g.wait_for_timeout(3000); b1=E("RAY.T.get('t1001').p.s"); T_('tren yurur',b1-a>40,b1-a)
    g.click('#kulG'); BEK("view.mode===17&&TG.IC",60000); g.wait_for_timeout(700); r=E("(()=>{ const v=F.ray.E; return [$('kulG').textContent,$('kulY').textContent,scene.camera.frustum.near,TG.P.size]; })()"); T_('icine binilir',r[0]=='Makinistin yanı' and r[1]=='Dışarıdan izle' and r[2]<.1,r)
    g.click('#kulG'); BEK("view.mode===18"); g.wait_for_timeout(500); T_('makinistin yani',E("$('kulG').textContent")=='Koltuğa otur'); g.click('#kulY'); BEK("view.mode===16"); T_('disari cikilir',True)
    y0=E("view.yaw"); E("raySur(80,0)"); T_('surukleyince cevresinde doner',abs(E("view.yaw")-y0)>.3); E("zoom(1.4)"); T_('uzaklasir',E("view.zoom")>1.3)
    # veri değişir: gecikme eklenince tren sıçramaz
    ek[0]=E("RAY.T.get('t1001').S[0].b")+60; GEC[0]=60; a=E("RAY.T.get('t1001').p.s"); n=len(RAYV['istek']); E("RAY.t=-1e9;0"); g.wait_for_timeout(2500); r=E("(()=>{ const q=RAY.T.get('t1001'); return [q.p.s,q.ds,q.gc,$('kulT').textContent]; })()"); T_('yeni saat yumusak kapanir',abs(r[0]-a)<250 and r[1]>200 and '1 dk' in r[3] and len(RAYV['istek'])==n+1,[a,r])
    g.click('#kulY'); BEK("view.mode===19&&TG.S"); g.wait_for_timeout(1500); r=E("[$('rayB2').hidden,$('kulK').hidden,$('rayB2').textContent,F.alt-F.gs]"); T_('istasyona gidilir',not r[0] and r[1] and 1.5<r[3]<9.6,r)
    E("RAY.ist=RAY.istS.get('Utrecht Centraal');rayGor(19)"); BEK("RAY.PL&&RAY.PL.length>8&&F.ray.is.w",40000); r=E("[$('rayB2').textContent,TG.S.sus.filter(s=>s.ad==='kolon').length,TG.S.sus.filter(s=>s.ki).length,RAY.alt]"); T_('gar: peron, sacak, bekleyenler, pano','Peron 5' in r[0] and r[1]>20 and r[2]>3 and not r[3],r); g.wait_for_timeout(400); g.click('#rayB2 button'); BEK("view.mode===16"); T_('panodan trene',E("RAY.sec")=='t1002')
    E("RAY.sec=null;RAY.ist=RAY.istS.get('Schiphol Airport');rayGor(19)"); BEK("RAY.alt&&TG.S&&TG.S.alt&&F.ray.is.w"); r=E("[BINA.prim?BINA.prim.show:false,F.ray.is.w.w.hol,TG.S.cmd===TG.S.alt]"); T_('yeralti istasyonu',r==[False,1,True],r)
    E("rayGor(20)"); BEK("TG.H&&TG.H.gor&&RAY.lab.length>0"); r=E("[TG.H.va?1:0,RAY.lab.length,F.alt>5000,RAY.alt,$('miniBox').offsetParent===null]"); T_('harita: raylar ve adlar',r[2] and not r[3],r)
    r=E("""()=>{ const q=RAY.T.get('t1001'); F.ray.h.lat=q.p.lat; F.ray.h.lon=q.p.lon; F.ray.h.r=20000; return 1; }"""); g.wait_for_timeout(900); r=E("""()=>{ const q=RAY.T.get('t1001'), p=C.SceneTransforms.worldToWindowCoordinates(scene,v3(q.p,rayYuk(q.p.x,q.p.y)+3)), r=gEl.getBoundingClientRect(); return [p.x+r.left,p.y+r.top]; }"""); g.touchscreen.tap(*r); g.wait_for_timeout(500); T_('haritada dokununca secilir',E("RAY.sec")=='t1001',r)
    E("rayGor(16)"); r=E("[...document.querySelectorAll('#vMenu button,#viewM button')].length"); E("F.paused=true;0"); n=len(RAYV['istek']); E("RAY.t=-1e9;0"); g.wait_for_timeout(1200); T_('duraklatinca sorulmaz',len(RAYV['istek'])==n); E("F.paused=false;0"); g.wait_for_timeout(800)
    RAYV['j']=None; E("RAY.t=-1e9;0"); g.wait_for_timeout(1500); T_('saat gelmezse trenler yurur',E("RAY.T.size")==5 and E("RAY.T.get('t1001').p.v")>5); hata[:]=[h for h in hata if '404' not in h]
    E("goHome()"); g.wait_for_timeout(800); r=E("[F===null||!F.ray,RAY.duz,TG.prim?1:0,TG.S?1:0,$('hud').className,$('rayB2').hidden,layers.s2?layers.s2.brightness:1,document.body.className]"); T_('temizlik',r[0] and r[1]==0 and r[2]==0 and r[3]==0 and 'ray' not in r[4] and r[5] and r[6]>.9 and 'home' in r[7],r)
    E("openSheet('gercekS');RAY.T.clear();RAY.t=-1e9;kulSekme('ray')"); g.wait_for_timeout(1200); T_('gelmezse soyler','alınamadı' in E("$('gercekL').textContent")); RAYV['j']=veri; E("closeSheets()")
    # uçarken
    E("RAY.t=-1e9;RAY.dn=0;0"); E("""()=>{ const q=[RG.D.get(%d),RG.D.get(%d)], la=rgLat(q[0].y), lo=rgLon(q[0].x); startFlight(byCode.get('AMS'),null,PLANES.find(p=>p.id==='helikopter'),'hava',{yeni:1,gez:{ad:'Deneme',lat:la,lon:lo,el:0},lat:la,lon:lo,hdg:5.8,gs:0,alt:400,v:30,thr:.5}); }"""%(ID['t'][0],ID['t'][1])); BEK("F&&!F.uzay&&RAY.uL&&RAY.uL.length&&TG.L.length>0",60000); T_('ucarken yerde gorunur',E("RAY.uL.some(q=>q.id==='m2002')"),E("RAY.uL.map(q=>q.id)"))
    E("opt.ray='0'"); g.wait_for_timeout(700); T_('ayar kapatir',E("!TG.prim")); E("opt.ray='1';F.lat=41*D2R;F.lon=29*D2R"); n=len(RAYV['istek']); E("RAY.t=-1e9;0"); g.wait_for_timeout(900); T_('hollanda disinda sorulmaz',len(RAYV['istek'])==n and E("!TG.prim"))
    # her giriş yolu, oyuncunun bastığı düğmelerle; ses, gerçek saat ve hava açıkken
    E("goHome();opt.snd='1';opt.gerS='1';opt.gerH='1';opt.trf='2';opt.tel='tr'")
    for ad,dg,kos in (('harita','[data-rh]','view.mode===20&&TG.H&&TG.H.gor&&RAY.lab.length>0'),('peron','[data-rs]','view.mode===19&&TG.S&&F.ray.is&&F.ray.is.p'),('kalkan tren','[data-rt]','view.mode===16&&TG.S')):
        E("openSheet('gercekS');kulSekme('ray');rayListe('Utrecht Centraal')"); g.wait_for_selector('#gercekL '+dg,timeout=30000); g.wait_for_timeout(600); g.click('#gercekL '+dg); ok=True
        try: BEK("F&&F.ray&&F.ray.ht===0&&"+kos,30000); g.wait_for_timeout(500); g.click('#bSkip'); BEK("raySecili()||view.mode===19",15000); g.wait_for_timeout(700); ok=E("F.ray.ht===0&&/tren,/.test($('near').textContent)&&C.Cartographic.fromCartesian(scene.camera.positionWC).latitude>.86")
        except Exception as e: ok=False
        T_('dugmeyle giris: '+ad,ok,E("[view.mode,F&&F.ray&&F.ray.ht,$('near').textContent]")); E("goHome()")
    hata[:]=[h for h in hata if '404' not in h]; T_('hata yok',not hata,hata[:5]); print('sorunsuz',sum(SON) if all(SON) else 'DEGIL %d/%d'%(sum(SON),len(SON))); b.close()
