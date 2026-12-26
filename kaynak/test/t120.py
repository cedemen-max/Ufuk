# Eğimli pistte otopilot inişi: aşağı eğimde havada kalıp pistin sonunu geçmemeli. Kullanım: t120.py [id,id]
import sys
from harness import *
ids=sys.argv[1].split(',') if len(sys.argv)>1 else ['dargovde','genisgovde','dev','supersonik','isjeti','turboprop','kargo','savas','egitim','akrobasi','deniz','planor']; iyi=0
SIM="""async pid=>{const a=byCode.get('LTFM'),I=await apInfo(a),P=PLANES.find(p=>p.id===pid);await startFlight(byCode.get('LTBJ'),a,P,'hava');F.paused=true;await new Promise(r=>setTimeout(r,300));const L=[];
 for(const eg of [-.02,-.012,-.006,-.002,0,.015]){Object.assign(F,{phase:'nav',ground:false,landed:false,over:false,auto:true,go:0,pas:0,flare:false,rzP:1,tx:null,path:null,roll:0,gam:0,gp:1,gc:1,back:0,rzc:null});RZ.v=0;
 for(const q of I.rws)q.hA=q.hB=100;setPlan();const r=F.plan.r,g=F.plan.g,dz=eg*r.len/2;r.hA=100-dz*g;r.hB=100+dz*g;setPlan();
 const q=dest(F.plan.iaf,course(F.to,F.from),9000);F.lat=q.lat;F.lon=q.lon;F.hdg=course(F,F.plan.iaf);F.gs=60;F.alt=100+F.plan.D*2.4*.0524;F.v=P.vr*1.4;for(let j=0;j<20000&&!F.landed;j++){F.gNow=groundAt(F);step(F.alt-F.gs<600?.1:.25);}
 L.push([eg*100,!!F.landed,rwAlong()|0,r.len|0,+F.sink.toFixed(1),F.go]);}return L}"""
with sync_playwright() as p:
    b,g=open_page(p,w=300,h=200,init="localStorage.setItem('ufuk.opt',JSON.stringify({q:'1',v2:1,v3:1,snd:'0',trf:'0',tel:'0',yer:'0',hava:'0'}))"); hata=[]; g.on('pageerror',lambda e:hata.append(str(e)[:200]))
    for i in ids:
        for eg,in_,al,L,s,go in g.evaluate(SIM,i):
            t=in_ and 0<al<L*.45 and s<3 and go==0; iyi+=t; print(i,f'egim %{eg:.1f} deger {al}/{L} m, dikey {s}','' if t else f'SORUN indi={in_} pas={go}',flush=True)
    b.close()
print('hata',hata); print('sorunsuz',iyi)
