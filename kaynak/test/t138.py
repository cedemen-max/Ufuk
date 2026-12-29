# Taksi rotaları kaplamadan çıkmasın (gerçek havaalanı haritaları, ağ ister): t138.py rota [AMS,GSP]
# Eğimli pistte elle kalkış: t138.py kalkis
import sys,os
mod=sys.argv[1] if len(sys.argv)>1 else 'kalkis'
if mod=='rota': os.environ['SEHIR']='1'
import harness; from harness import *
if mod=='rota':
    import subprocess,hashlib,json; O='/tmp/tur_ham/'; os.makedirs(O,exist_ok=True)
    def al(u):
        f=O+hashlib.md5(u.encode()).hexdigest()
        if not os.path.exists(f): open(f,'wb').write(subprocess.run(['curl','-sfL','--compressed','-m','12',u],capture_output=True).stdout)
        return open(f,'rb').read() or (os.remove(f) if os.path.exists(f) else None)
    UR=json.loads(al('https://tiles.openfreemap.org/planet'))['tiles'][0]; harness.sehir=lambda z,x,y:al(UR.replace('{z}',str(z)).replace('{x}',str(x)).replace('{y}',str(y)))
iyi=0; hata=[]
def T(ad,t,x=''):
    global iyi; iyi+=bool(t); print(ad,x,'tamam' if t else 'SORUN',flush=True)
OPT="localStorage.setItem('ufuk.opt',JSON.stringify({q:'1',v2:1,v3:1,snd:'0',trf:'0',yer:'0',tod:'gun',hava:'0',tel:'0',rehG:'0'}));"
ROTA="""async k=>{const a=byCode.get(k),I=await apInfo(a);if(!I.G)return null;shown.length=0;shown.push(I);const R=turnR(PLANES.find(p=>p.id==='dev')),D={},kotu=[];
 const say=(ad,P,x)=>{const s=D[ad]||(D[ad]={n:0,bos:0,cim:0,en:0,top:0});s.n++;if(!P){s.bos++;return}let c=0,e=0;for(const p of P.p){const d=zeminMesafe(I,p).d;if(d>2){c+=3;e=Math.max(e,d)}}s.top+=P.len;if(c>6){s.cim++;s.en=Math.max(s.en,c);kotu.push([ad,x,c|0,e|0])}};
 F.P=PLANES.find(p=>p.id==='dev');const koy=(p,h)=>{const g=frM(a,p);F.lat=g.lat;F.lon=g.lon;F.hdg=h;F.auto=true;F.ground=true;F.landed=true;F.path=null};
 for(const r of I.rws)for(const g of[1,-1]){const h=g>0?r.hdg:wrap(r.hdg+Math.PI);for(let f=.12;f<.99;f+=.12){const al=r.len*f,p=V2.add(r.A,r.u,g>0?al:r.len-al),x=(g>0?r.id[0]:r.id[1])+' '+(f*100|0)+'%';
   if(f<.6){const t=taxiIn(I,r,g,al,65,R);say('cikis',t&&t.make(p),x)} const b=taxiBack(I,r,g,al,R);say('geri',b&&b.make(p),x);
   koy(p,h);say('plan',groundPlan()&&F.path,x);
   koy(V2.add(p,[-r.u[1],r.u[0]],Math.max(8,r.w/2-6)),wrap(h+.4));say('yan',groundPlan()&&F.path,x);}}
 for(let i=0;i<I.G.E.length;i+=Math.max(2,(I.G.E.length/120)&~1)){const e=I.G.E[i];if(e.r>=0)continue;const u=V2.sub(I.G.N[e.b].p,I.G.N[e.a].p);koy(V2.add(I.G.N[e.a].p,u,.5),Math.atan2(u[0],u[1]));say('yoldan',groundPlan()&&F.path,i);F.landed=false;F.rwy=null;try{say('piste',groundPlan()&&F.path,i)}catch(e){say('piste',null,i)}}
 return{D,kotu:kotu.sort((x,y)=>y[2]-x[2]).slice(0,8)}}"""
with sync_playwright() as p:
    b,g=open_page(p,w=700,h=500,init=OPT); E=g.evaluate; g.set_default_timeout(60000); g.on('pageerror',lambda e:(hata.append(str(e)[:200]),print('HATA',str(e)[:300]))); E("kaliteTick=()=>{};0")
    if mod=='rota':
        E("startFlight(byCode.get('LTBU')||AIR[0],byCode.get('IST'),PLANES[0],'hava')"); g.wait_for_function("F&&F.model"); E("F.paused=true;F.to=null;showGuide=()=>{};0")
        for k in (sys.argv[2] if len(sys.argv)>2 else 'AMS,GSP,IST,LHR,FRA,CDG').split(','):
            r=E(ROTA,k)
            if not r: print(k,'harita yok'); continue
            T(k,all(s['cim']<=s['n']*.03 for s in r['D'].values()),{a:f"{s['cim']}/{s['n']} en {s['en']}m bos {s['bos']}" for a,s in r['D'].items()}); print('   ',r['kotu'])
    else:
        KAL="""async([pid,eski,al])=>{const a=byCode.get('LTFM'),P=PLANES.find(p=>p.id===pid),L=[];await apInfo(a);
 for(const eg of[.004,.01,.018]){if(F)goHome();await startFlight(a,byCode.get('IST')===a?byCode.get('AMS'):byCode.get('AMS'),P,'pist');F.paused=true;const w=rwAt(F),r=w.r,g=Math.cos(F.hdg-r.hdg)>0?1:-1,dz=eg*r.len/2;for(const q of w.I.rws)q.hA=q.hB=100;r.hA=100-dz*g;r.hB=100+dz*g;F.hold=0;RZ.v=0;
 if(eski)Object.defineProperty(F,'hop',{get:()=>0,set(){}});F.gNow=groundAt(F);F.gs=F.gNow;if(al){for(let j=0;j<4000&&F.v<30;j++){F.gNow=groundAt(F);step(.05)}setAuto(false)}else{setAuto(false);F.thr=1}
 let n=0,inis=0;for(let j=0;j<1800&&!F.over;j++){F.gNow=groundAt(F);input.ky=F.v>P.vr*.98?1:0;step(.05);if(F.landed)inis=1;if(!F.ground&&F.alt-F.gs>150)break}input.ky=0;
 L.push([eg*100,!inis&&!F.ground&&F.alt-F.gs>150&&F.thr===1,F.thr,F.alt-F.gs|0])}return L}"""
        E("window.onpagehide=null;0")
        eski=E(KAL,['supersonik',1,0]); T('eski davranis hatayi gosteriyor',any(not r[1] for r in eski),eski)
        for i in (sys.argv[2].split(',') if len(sys.argv)>2 else ['dargovde','genisgovde','dev','supersonik','isjeti','turboprop','kargo','savas','egitim','akrobasi','deniz']):
            r=E(KAL,[i,0,0]); T(i,all(x[1] for x in r),r)
        r=E(KAL,['dargovde',0,1]); T('kosuda kumandayi alinca gaz kesilmez',all(x[1] for x in r),r)
        # iOS sayfayı kısa sayınca: sayfa ekranın dışına uzatılmaz, en çok iki kez yeniden ölçtürülür
        E("()=>{const m=document.querySelector('meta[name=viewport]');window.ekM=[];new MutationObserver(()=>ekM.push(m.content)).observe(m,{attributes:true});EKB.n=0;EKB.dene=innerHeight+82;ekBoy()}"); g.wait_for_function("EKB.n===2&&!EKB.is",timeout=60000); g.wait_for_timeout(1500)
        r=E("[...['hud','globe'].map(i=>$(i).getBoundingClientRect().bottom-innerHeight),$('acts').getBoundingClientRect().bottom<=innerHeight,ekM.length,ekM.at(-1).includes('viewport-fit=cover'),EKB.is]"); T('kisa sayfada tuslar ekranda kalir',r==[0,0,True,4,True,0],r)
        E("EKB.dene=0;EKB.n=0;ekBoy()"); g.wait_for_timeout(1200); T('duzgun sayfaya dokunulmaz',E("ekM.length===4&&EKB.n===0")); E("paintSet()"); T('ayarlarda olcu',E("/Ekran: \\d+ × \\d+ \\/ \\d+/.test($('ekB').textContent)"),E("$('ekB').textContent"))
    b.close()
print('hata',hata); print('sorunsuz',iyi)
