# Kuleden izleme ve kapıdan canlı kalkış. t131.py kule → "sorunsuz 19"; t131.py kalkis → "sorunsuz 15"; t131.py ara → "sorunsuz 11"; t131.py bak → ku_bak.png (hepsi sahte haritayla)
from harness import *
import harness
MOCK=open('mock.js').read(); mod=sys.argv[1] if len(sys.argv)>1 else 'kule'; ok=0; kotu=[]; hata=[]
def T(ad,v,x=''):
    global ok; print(ad,x,'' if v else 'SORUN',flush=True); ok+=bool(v); v or kotu.append(ad)
OPT="window.ARA_SUNUCU='https://ara.test';localStorage.setItem('ufuk.opt',JSON.stringify({q:'1',v2:1,v3:1,snd:'0',trf:'2',yer:'1',tod:'%s',hava:'0',tel:'0',gerS:'0',gerH:'0'}));"%('gece' if os.environ.get('GECE') else 'gun')
G=harness.GERCEK; G['rota']={'DEN10':'LTFM-EHAM','DEN20':'EHAM-LTFM','DEN30':'EHAM-EGLL','DEN40':'LTAC-EHAM'}; G['uc']=[]; t0=time.time()
YOL={}
def yer(la,lo,**k): return {'t':'B738','lat':la,'lon':lo,'alt_baro':'ground','gs':0,'seen_pos':1,**k}
def uc():
    s=time.time()-t0; A=YOL; L=[]
    if not A: return []
    la,lo=A['in'](s); L.append({'hex':'hA','flight':'DEN10 ','t':'B738','lat':la,'lon':lo,'alt_baro':A['h'](s),'gs':140,'track':A['y'],'baro_rate':-700,'seen_pos':1})
    L.append(yer(*A['s'][0],hex='hB',flight='DEN20 ',true_heading=90)); L.append(yer(*A['s'][1],hex='hC',flight='DEN30 ',t='A333')); L.append(yer(*A['s'][2],hex='hE',flight='DEN40 '))
    L.append(yer(*A['s'][3],hex='hG',flight='ARAC1',t='GND')); return L
# havaalanının yerlerini sayfadan öğrenir
def kur(g):
    g.evaluate('()=>{'+MOCK+'}'); g.evaluate("kaliteTick=()=>{};W.resolutionScale=.4;0") if mod!='bak' else 0
    r=g.evaluate("""async()=>{ const I=await apInfo(byCode.get('AMS')), r=I.rws[0], e=(m,y)=>{ const p=frM(I.a,V2.add(V2.add(r.A,r.u,m),[-r.u[1],r.u[0]],y||0)); return [p.lat*R2D,p.lon*R2D]; }; return {a:e(-9000),b:e(400),y:(r.hdg*R2D+360)%360,s:I.stands.slice(0,4).map(s=>{ const p=frM(I.a,I.G.N[s.n].p); return [p.lat*R2D,p.lon*R2D]; }),n:I.stands.length,el:mdH(I,r.A)}; }""")
    a,b=r['a'],r['b']; global t0; t0=time.time(); L=9400; V=72
    YOL.update({'s':r['s'],'y':r['y'],'in':lambda s:[a[i]+(b[i]-a[i])*(min(s*V,8800)%8900)/L for i in (0,1)],'h':lambda s:max(100,int((L-min(s*V,8800))*.0524/.3048)+int(r['el']/.3048))}); G['uc']=uc
def liste(g): g.tap('#bGercek'); g.wait_for_timeout(300); g.tap('#gercekT [data-m=kule]'); g.wait_for_selector('#gercekL .kb',timeout=60000); g.wait_for_timeout(300)
SIM="""async o=>{ W.useDefaultRenderLoop=false; scene.preUpdate.removeEventListener(tick); const pn=window.__pn||(window.__pn=performance.now.bind(performance)); let k=Math.max(pn(),performance.now()); performance.now=()=>k; const I=info(F.from), b0=k; let n=0, son=-1e9, enAz=1e9;
  const w=F.kkw||(F.kkw=(()=>{ const r=I.rws[0], x=taxiOut(I,r,1,turnR(F.P)); return {p:x.path,r}; })()), P=w.p.p, iz=[]; let s=0, v=0; const al=(d)=>{ let i=0, t=0; for (;i<P.length-1;i++) { const m=V2.dist(P[i],P[i+1]); if (t+m>=d) return V2.add(P[i],V2.sub(P[i+1],P[i]),(d-t)/m); t+=m; } return P[P.length-1]; }; const top=P.slice(1).reduce((t,p,i)=>t+V2.dist(P[i],p),0);
  for (let i=0;i<20;i++) iz.push([al(0),0,0,F.hdg,1]); while (s<top-2) { v=clamp(v+.8,0,8); s+=v; const p=al(s), q=al(Math.min(top,s+2)); iz.push([p,v,0,Math.atan2(q[0]-p[0],q[1]-p[1]),1]); } const e=iz[iz.length-1][0], u=w.r.u; let x=0, h=0; v=4; for (let i=0;i<170;i++) { v=Math.min(95,v+2.2); x+=v; if (v>74) h+=clamp((v-70)*.6,1,13); iz.push([V2.add(e,u,x),v,h,w.r.hdg,h>0?0:1]); }
  const ger=t=>{ const z=clamp((t-b0)/1e3,0,iz.length-1.001), i=Math.floor(z), f=z-i, a=iz[i], b=iz[i+1], p=frM(I.a,V2.add(a[0],V2.sub(b[0],a[0]),f)); return {...p,v:a[1],h:a[2]+(b[2]-a[2])*f,y:a[3],yer:a[4]}; };
  const f0=window.__f||(window.__f=window.fetch); window.fetch=(u,q)=>{ if (!/ara.test/.test(u)) return f0(u,q); n++; enAz=Math.min(enAz,k-son); son=k; const g=ger(k-1000); return Promise.resolve(new Response(JSON.stringify({ac:o.yok&&k-b0>o.yok*1e3?[]:[{hex:'hB',flight:'DEN20 ',t:'B738',lat:g.lat*R2D,lon:g.lon*R2D,alt_baro:g.yer?'ground':(g.h+F.gs)/.3048,gs:g.v/.51444,true_heading:g.y*R2D,track:g.yer?undefined:g.y*R2D,baro_rate:g.yer?undefined:1800,seen_pos:1}],kalan:o.hak||800}))); };
  const R={sap:0,don:0,dik:0,bat:0,evre:[],n:0,siraTek:0}; GZ.N=[{...gzNokta({lat:ger(k).lat*R2D,lon:ger(k).lon*R2D,alt_baro:'ground',gs:0,seen_pos:0},k),th:F.hdg,y:F.hdg}]; GZ.t=k-14e3; GZ.x=GZ.y=0; GZ.B=null; Object.assign(F,{lat:GZ.N[0].lat,lon:GZ.N[0].lon,v:0}); RDR.tt=GER.son=GZ.son=UCK.av=-1e9;
  for (let i=0;i<(o.sn||900)*20;i++) { k+=50; const h0=F.hdg, a0=F.alt; F.gNow=groundAt(F); step(.05); const e=F.phase+(gzKk()?'*':gzAcik()?'+':''); if (R.evre[R.evre.length-1]!==e) R.evre.push(e); if (F.ground&&gzKk()&&k-b0>40e3) R.sap=Math.max(R.sap,dist(F,ger(GZ.t))); if (F.ground) R.don=Math.max(R.don,Math.abs(wrap(F.hdg-h0))*20*R2D); if (!F.ground&&gzKk()) { R.dik=Math.max(R.dik,(F.alt-a0)*20); R.bat=Math.max(R.bat,F.gs+F.b.ground-F.alt); } if (!F.ground&&!R.kal) R.kal=[(k-b0)/1e3|0,F.v|0,rwAt(F,0)?1:0]; gzTick(); if (GZ&&GZ.yuk) await new Promise(r=>setTimeout(r)); if (o.dur&&(e===o.dur||o.dur==='bitti'&&!gzAcik())) { R.sn=(k-b0)/1e3; break; } if (F.phase==='nav'&&F.alt-F.gs>900) break; }
  R.n=n; R.enAz=enAz; R.son=[F.phase,gzAcik(),F.auto,!!F.path,F.ground,(F.alt-F.gs)|0,$('toast').textContent]; return R; }"""
with sync_playwright() as p:
    b,g=open_page(p,w=393,h=659,touch=True,dpr=2 if mod=='bak' else 1,init=OPT); E=g.evaluate; g.on('pageerror',lambda e:hata.append(str(e)[:200])); g.on('console',lambda m:'kule' in m.text and hata.append(m.text[:200])); g.set_default_timeout(60000); kur(g)
    if mod=='bak':
        I=[]
        def cek(w,h,t=1500): g.set_viewport_size({'width':w,'height':h}); g.wait_for_timeout(t); g.screenshot(path='tg.png'); i=Image.open('tg.png').convert('RGB'); I.append(i.resize((int(i.width*620/i.height),620)))
        liste(g); cek(393,659); g.fill('#gercekN','londra'); cek(393,659); cek(667,325); g.fill('#gercekN',''); g.set_viewport_size({'width':393,'height':659}); g.wait_for_timeout(300); g.tap('#gercekL .kb'); g.wait_for_function("F&&F.kule&&KUL.sec&&KUL.U.get(KUL.sec)&&KUL.U.get(KUL.sec).m",timeout=100000); cek(375,553,7000); cek(734,343); cek(667,325); cek(1280,760); E("kulSec('hB')"); E("kulGor(11)"); cek(393,659,6000); g.tap('#bView'); cek(393,659,500)
        W=Image.new('RGB',(3000,1872)); x=y=0
        for i in I:
            if x+i.width>3000: x=0; y+=626
            W.paste(i,(x,y)); x+=i.width+6
        W.save('ku_bak.png'); b.close(); sys.exit()
    liste(g)
    if mod=='kule':
        r=E("[GER.L.map(q=>q.a.ad+q.B.code).join(),$('gercekL').querySelector('.kb span').textContent,$('gercekN').placeholder.startsWith('Havaalanı')]"); T('liste',r[0]=='DEN20IST,DEN30LHR' and 'yerde 3, havada 1' in r[1] and r[2],r)
        g.tap('#gercekT [data-m=hava]'); T('havadakiler sekmesi',E("$('gercekN').placeholder").startswith('Uçuş')); g.tap('#gercekT [data-m=kule]'); g.wait_for_selector('#gercekL .kb'); n=len(G['istek']); g.tap('#gercekL .kb'); g.wait_for_function("F&&F.kule&&KUL.U.size"); g.wait_for_timeout(1500)
        r=E("[KUL.U.size,!!KUL.U.get('hG'),KUL.sec,$('hud').hidden,$('acts').offsetHeight>0,$('stick').offsetHeight]"); T('gercek ucaklar, arac haric',r==[4,False,'hA',False,True,0],r); T('onbellekten acilir',len(G['istek'])-n<=2,len(G['istek'])-n)
        g.wait_for_function("KUL.U.get('hA').m&&KUL.U.get('hB').m",timeout=90000); T('modeller',True); r=E("[$('kulA').textContent,$('kulR').textContent,$('kulD').textContent,$('kulG').hidden]"); T('kart: inen ucak',r[0]=='DEN10' and 'İstanbul' in r[1] and 'İnişte' in r[2],r)
        r=E("(()=>{ const q=KUL.U.get('hA'), b=kulBak(q); return [Math.abs(wrap(KUL.az-b[0]))*R2D,KUL.fv,q.agl,q.v]; })()"); T('kamera inen ucagi izler',r[0]<4 and r[1]<30 and r[2]>20 and r[3]>50,r)
        r=E("(()=>{ const c=MD.kum?MD.kum.flatMap(q=>q.L):[]; return [c.length,c.every(y=>[...KUL.U.values()].every(q=>!q.yer||V2.dist(q.p,y.c)>(UCAK[q.tip].span+UCAK[y.tip].span)*.4)),MD.uc.length]; })()"); T('sus ucaklari gercegin ustunde degil, hareketli yok',r[1] and r[2]==0,r)
        g.tap('#bSkip'); g.wait_for_timeout(2500); r=E("[KUL.sec,$('kulA').textContent]"); T('siradaki ucak',r[0]!='hA',r); E("kulSec('hB')"); g.wait_for_timeout(2500); r=E("[$('kulR').textContent,$('kulD').textContent,$('kulG').hidden,(KUL.U.get('hB').hdg*R2D).toFixed(0)]"); T('kalkacak ucak',r[1]=='Park yerinde' and not r[2] and r[3]=='90',r)
        g.tap('#kulY'); g.wait_for_timeout(1500); r=E("[view.mode,dist(F,KUL.U.get('hB')),$('kulY').textContent]"); T('yanindan izle',r[0]==11 and r[1]<160 and r[2]=='Kuleden izle',r); g.tap('#kulY'); g.wait_for_timeout(800); T('kuleye doner',E("view.mode===9&&KUL.iz===1"))
        a=E("KUL.az"); g.mouse.move(150,250); g.mouse.down(); g.mouse.move(260,250,steps=6); g.mouse.up(); g.wait_for_timeout(400); r=E("[KUL.iz,KUL.az]"); T('surukleyince cevresine bakilir',r[0]==0 and abs(r[1]-a)>.001,r); g.tap('#kulX'); T('secim kalkar',E("KUL.sec===null&&$('kulK').hidden"))
        E("(()=>{ const q=KUL.U.get('hE'), b=kulBak(q); KUL.az=b[0]; KUL.pt=b[1]; KUL.fv=20; view.zoom=.33; })()"); g.wait_for_timeout(1500); r=E("(()=>{ const w=C.SceneTransforms.worldToWindowCoordinates(scene,KUL.U.get('hE').o); return [w.x,w.y]; })()"); g.touchscreen.tap(r[0],r[1]); g.wait_for_timeout(600); T('ucaga dokununca secilir',E("KUL.sec")=='hE',E("KUL.sec"))
        T('gelen ucaga binilmez',E("$('kulG').hidden")); G['uc']='hak'; g.wait_for_function("KUL.dur===1&&!$('card').hidden",timeout=75000); T('hak bitince soyler',True); G['uc']=uc
        E("goHome()"); g.wait_for_timeout(800); r=E("[!!F,KUL.I,KUL.U.size,!!MD.I,scene.camera.frustum.fov.toFixed(2),$('hud').classList.contains('kule'),$('kulK').hidden]"); T('ana ekranda temizlenir',r==[False,None,0,False,'1.05',False,True],r)
    elif mod=='ara':
        n=len(G['istek']); g.fill('#gercekN','londra'); r=E("[...$('gercekL').querySelectorAll('i')].map(x=>x.textContent)"); T('Turkce sehir adiyla bulur','LHR' in r and 'LGW' in r and len(G['istek'])==n,r[:6]); g.fill('#gercekN','zzqq'); T('bulunamayinca soyler','Eşleşen' in E("$('gercekL').textContent"))
        g.fill('#gercekN',''); g.wait_for_selector('#gercekL .kb'); T('silince liste doner',E("KUL.yer")=='AMS'); G['uc']=[]; g.fill('#gercekN','antalya'); g.tap('#gercekL [data-h]'); g.wait_for_selector('#gercekL .kb'); r=E("[KUL.yer,$('gercekY').firstChild.textContent,$('gercekY').firstChild.getAttribute('aria-pressed'),$('gercekL').querySelector('.kb span').textContent,$('gercekN').value]"); T('secince bakar, basa gecer',r==['AYT','Antalya AYT','true','Şu an görünen gerçek uçak yok',''],r)
        g.tap('#gercekL .kb'); g.wait_for_function("F&&F.kule&&KUL.sor>0"); g.wait_for_timeout(1500); r=E("[F.from.code,$('pD').textContent,$('kulK').hidden]"); T('bos kulede de acilir',r==['AYT','Şu an görünen uçak yok',True],r); g.tap('#bSkip'); T('siradaki uyarir','görünen uçak yok' in E("$('toast').textContent")); E("goHome()")
        g.wait_for_timeout(500); liste(g); g.fill('#gercekN','EHTX'); g.press('#gercekN','Enter'); g.wait_for_selector('#gercekL .kb'); T('Enter ilkini secer, son arananlar kalir',E("[KUL.yer,$('gercekY').children[1].dataset.y]")==['EHTX','AYT'],E("KUL.yer")); g.tap('#gercekL .kb'); g.wait_for_function("F&&F.kule&&KUL.sor>0"); g.wait_for_timeout(1500); T('kucuk havaalani',E("F.from.icao")=='EHTX'); E("goHome()")
        g.evaluate("window.__o=osmRaw;osmRaw=async()=>{throw new Error('yok')};0"); g.wait_for_timeout(500); liste(g); g.fill('#gercekN','Lyon'); g.tap('#gercekL [data-h]'); g.wait_for_selector('#gercekL .kb'); g.tap('#gercekL .kb'); g.wait_for_selector('#gercekL .gy'); T('harita inmezse soyler','haritası inmedi' in E("$('gercekL').textContent")); E("osmRaw=window.__o;0"); g.wait_for_timeout(21000); g.tap('#gercekL .gy'); g.wait_for_selector('#gercekL .kb'); g.tap('#gercekL .kb'); g.wait_for_function("F&&F.kule"); T('yeniden deneyince acilir',E("F.from.code")=='LYS')
    else:
        def bin(): g.tap('#gercekL [data-i="0"]'); g.wait_for_function("F&&F.model&&GZ&&GZ.kk&&!F.uzay"); g.wait_for_timeout(600)
        bin(); r=E("[F.ground,F.phase,$('pD').textContent,F.ger.ad,F.to.code,F.tk&&F.gp,KUL.U.size,F.model.show]"); T('kapida baslar',r[0] and 'canlı' in r[2] and r[3:6]==['DEN20','IST',1],r)
        r=E(SIM,{}); T('taksi, kosu, kalkis, canli surer',r['evre']==['taksi*','roll*','climb*','nav+'],r); T('gercek yoldan gider',r['sap']<30,r['sap']); T('burun yumusak doner',r['don']<32,r['don']); T('yumusak tirmanis',r['dik']<16 and r['bat']<=.01,[r['dik'],r['bat']]); T('pistten kalkar',r['kal'][2]==1 and r['kal'][1]>60,r['kal']); T('sorgu araligi',r['enAz']>=2900 and r['n']<220,[r['enAz'],r['n']])
        def yeni(): g.reload(); g.wait_for_function("ready",timeout=60000); kur(g); g.wait_for_timeout(1000); liste(g); bin()
        yeni(); r=E(SIM,{'yok':60,'dur':'bitti'}); T('sinyal kesilince otopilot piste gider',r['son'][:5]==['taksi',False,True,True,True] and 'sinyali' in r['son'][6],r['son'])
        yeni(); r=E(SIM,{'dur':'roll*'}); E("setAuto(false)"); T('kosuda kumanda alinir',E("!gzAcik()&&!F.auto&&F.ground"),r['son']); r=E("(()=>{ F.thr=1; for (let i=0;i<1600&&F.ground;i++) { input.ky=F.v>F.P.vr?1:0; F.gNow=groundAt(F); step(.05); } input.ky=0; return [F.ground,F.v|0]; })()"); T('elle kalkar',not r[0] or r[1]>60,r)
        yeni(); T('taksiyi atla yazar',E("(hud(),$('bSkip').textContent)")=='Taksiyiatla',E("$('bSkip').textContent")); E("skip()"); r=E("[!!F.path,F.path&&F.path.len-F.ps<60,gzAcik(),F.auto]"); T('taksiyi atla',r==[True,True,False,True],r)
        yeni(); r=E(SIM,{'hak':30,'dur':'bitti'}); T('hak azalinca otopilot',not r['son'][1] and 'hakkı' in r['son'][6],r['son']); E("goHome()"); r=E("[!!KUL.I,KUL.U.size]"); T('ana ekranda silinir',r==[False,0],r)
    T('hata yok',not hata,hata); print('sorunsuz',ok,*kotu); b.close()
