# Eğimli yerde bütün tekerler yere değer. t145.py akis → 13 uçak, park eden uçaklar, havalanma ve gölge; t145.py bak [uçak] → eg_bak.png (gerçek Lukla, ağ ister)
import sys,os
B=sys.argv[1:2]==['bak']
if B: os.environ['GERCEK']='1'
from harness import *
import harness
ok=0; kotu=[]; hata=[]
def T(ad,v,x=''):
    global ok; print(ad,x,'' if v else 'SORUN',flush=True); ok+=bool(v); v or kotu.append(ad)
if B:
    import subprocess,hashlib; O='/tmp/tur_ham/'; os.makedirs(O,exist_ok=True); T0=harness.ter
    def al(u):
        f=O+hashlib.md5(u.encode()).hexdigest()
        if not os.path.exists(f):
            v=subprocess.run(['curl','-sfL','--compressed','-m','12',u],capture_output=True).stdout
            if not v: return None
            open(f,'wb').write(v)
        return open(f,'rb').read()
    harness.ter=lambda z,x,y:al(f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png') or T0(z,x,y)
# tekerlerin yerden yüksekliği: modelin yerel (sol, yukarı, burun) noktası dünyaya çevrilir
OLC="""window.OLC=()=>{const m=F.model.modelMatrix,g=F.b.ground,P=F.P,R=[];for(const [l,z] of [[0,P.len*.35],[0,-P.len*.35],[P.span*.1,0],[-P.span*.1,0]]){const q=C.Matrix4.multiplyByPoint(m,new C.Cartesian3(z,l,-g),new C.Cartesian3()),k=C.Cartographic.fromCartesian(q),h=groundAt({lat:k.latitude,lon:k.longitude});R.push(+(k.height-hOff({lat:k.latitude,lon:k.longitude})-visAlt(h)-(F.yz||0)*(F.egw||0)).toFixed(2))}return R}"""
with sync_playwright() as p:
    b,g=open_page(p,w=1000,h=700,init="localStorage.setItem('ufuk.opt',JSON.stringify({q:'%s',v2:1,v3:1,snd:'0',trf:'0',tel:'0',yer:'%s',hava:'0',tod:'gun',rehG:'0'}))"%(('2','1') if B else ('1','0'))); g.on('pageerror',lambda e:hata.append(str(e)[:200])); E=g.evaluate; g.set_default_timeout(60000)
    if B:
        I=[]
        for u in (sys.argv[2:3] or ['supersonik','dargovde']):
            E("u=>startFlight(byCode.get('LUA'),byCode.get('KTM'),PLANES.find(p=>p.id===u),'pist')",u); g.wait_for_function("F&&F.model&&F.model.ready&&F.pos"); g.wait_for_timeout(15000); E(OLC); print(u,E("[+(F.egp/D2R).toFixed(1),+(F.egr/D2R).toFixed(1),OLC()]"))
            E("setAuto(false);view.yaw=1.4;view.pitch=-.1;view.zoom=.8;view.idle=-99"); g.wait_for_timeout(2500); g.screenshot(path='gz_eg.png'); I.append(Image.open('gz_eg.png').convert('RGB')); E("setView(4)"); g.wait_for_timeout(2000); g.screenshot(path='gz_eg.png'); I.append(Image.open('gz_eg.png').convert('RGB')); E("goHome()")
        W=Image.new('RGB',(2000,700*(len(I)//2)))
        for i,q in enumerate(I): W.paste(q,(i%2*1000,i//2*700))
        W.save('eg_bak.png')
    else:
        for u in E("PLANES.map(p=>p.id)"):
            r=E("""async u=>{const a=byCode.get('LTFM'),I=await apInfo(a),P=PLANES.find(p=>p.id===u),L=[];await startFlight(a,byCode.get('LTBJ'),P,'pist');F.paused=true;await new Promise(r=>setTimeout(r,250));setAuto(false);const r=I.rws[0];
             for(const eg of [.117,-.117,.03,0]){r.hA=100-eg*r.len/2;r.hB=100+eg*r.len/2;const q=ptOn(r);F.lat=q.lat;F.lon=q.lon;F.hdg=r.hdg;F.pit=F.roll=0;F.ground=true;F.gs=groundAt(F);F.alt=F.gs+F.b.ground;for(let i=0;i<40;i++)place(.1);L.push([eg,+Math.tan(F.egp).toFixed(3),OLC()])}
             F.egz&&(F.egz=[.11,0],F.egh=[.11,0]);r.hA=100-.117*r.len/2;r.hB=100+.117*r.len/2;for(let i=0;i<40;i++)place(.1);const e0=F.egp;F.ground=false;F.alt+=100;for(let i=0;i<50;i++)place(.1);return [L,e0,F.egp]}""".replace("ptOn(r)","frM(I.a,V2.add(r.A,r.u,r.len*.5))").replace("async u=>{","async u=>{%s;"%OLC),u)
            T(u,all(abs(x[0]-x[1])<.004 and max(map(abs,x[2]))<.22 for x in r[0]) and r[1]>.1 and abs(r[2])<.002,r)
        r=E("""()=>{const g=mdGeo();mdKutu(g,[0,0,10],[.1,.1,.1],2,[1,1,1]);const h=yerEgim((f,s)=>f*.1-s*.05,30,30);return h}"""); T('yan egim',abs(r[0]-.0997)<.002 and abs(r[1]-.05)<.002,r)
        # kaba karoda da pist düz kalır; yoksa üçgenler pistin içinden geçer, uçak gömülür
        r=E("""async()=>{const a=byCode.get('IST'),I=await apInfo(a),O=[];for(const L of [11,12,13,14]){const n=2**L,T={};let m=0;for(const r of I.rws)for(let t=5;t<r.len;t+=25)for(const y of [-.4*r.w,.4*r.w]){const q=frM(I.a,V2.add(V2.add(r.A,r.u,t),[-r.u[1],r.u[0]],y)),fx=(q.lon/(2*Math.PI)+.5)*n,fy=mercY(q.lat)*n,x=fx|0,yy=fy|0,g=T[x+'/'+yy]||(T[x+'/'+yy]=await elevGrid(x,yy,L)),X=(fx-x)*63,Y=(fy-yy)*63,i=Math.min(62,X|0),j=Math.min(62,Y|0),u=X-i,v=Y-j,o=j*64+i;m=Math.max(m,Math.abs((g[o]*(1-u)+g[o+1]*u)*(1-v)+(g[o+64]*(1-u)+g[o+65]*u)*v-flatAt(q,0,true)))}O.push(+m.toFixed(2))}return O}"""); T('kaba karoda pist duz',max(r)<.05,r)
        # çizilen yüzey pistten farklıysa uçak görünen yüzeye çıkar, havalanınca düzelir
        r=E("""()=>{const G=scene.globe,h0=G.getHeight;F.ground=true;F.gs=groundAt(F);F.alt=F.gs+F.b.ground;for(let i=0;i<40;i++)place(.1);const z=()=>C.Cartographic.fromCartesian(F.pos).height-F.alt,g=flatAt(F,0,true);G.getHeight=()=>g+2.2;for(let i=0;i<40;i++)place(.1);const a=z();F.ground=false;F.alt+=300;for(let i=0;i<60;i++)place(.1);const b=z();G.getHeight=h0;return [g===undefined?null:1,+a.toFixed(2),+b.toFixed(2)]}"""); T('gorunen yuzeye oturur',r[0]==1 and abs(r[1]-2.28)<.1 and abs(r[2]-.08)<.05,r)
        r=E("""()=>{const d=new C.HeightmapTerrainData({buffer:new Float32Array(4),width:2,height:2});d._skirtHeight=10;const z={a:F,b:[9,9],lo:0,dl:0,rws:[]};let n=0;const s=scene.globe._surface,f=s.invalidateAllTiles;s.invalidateAllTiles=()=>n++;duzYeni();const n0=n;FLAT.push(z);duzYeni();duzYeni();FLAT.pop();s.invalidateAllTiles=f;return [d._skirtHeight,n-n0]}"""); T('karo etegi uzun, gec gelen duzluk araziyi bir kez yeniler',r==[60,1],r)
        T('hata yok',not hata,hata)
    b.close()
print('hata',hata); print('sorunsuz',ok,*kotu)
