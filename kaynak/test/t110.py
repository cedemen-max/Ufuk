# Pist yüksekliği: yükseklik verisi geç gelse de pist araziye oturmalı (yoksa 0 m'de, derin bir hendeğin dibinde kalır)
import harness, time, re
from harness import *
E0=harness.ter
def gec(z,x,y):
    if z==0: time.sleep(4)          # veri, havaalanı hesabından sonra gelsin
    return E0(z,x,y)
harness.ter=gec
K=['CYYT','LTAC','LTFM','SLLP','KDEN','FAOR','LTAF','OAKB']; iyi=0
with sync_playwright() as p:
    for a,b2 in zip(K[::2],K[1::2]):
        b,g=open_page(p,w=600,h=400,init=f"localStorage.setItem('ufuk.from',JSON.stringify('{a}'));localStorage.setItem('ufuk.to',JSON.stringify('{b2}'));localStorage.setItem('ufuk.opt',JSON.stringify({{q:'1',v2:1,v3:1,snd:'0'}}))")
        for r in g.evaluate("""async()=>{ const L=[]; for (const a of [sel.from,sel.to]) { const I=await apInfo(a); let en=0, eg=0; for (const r of I.rws) for (let t=0;t<=1;t+=.1) { const q=t=>frM(a,V2.add(r.A,r.u,r.len*t)), h=await elevAsync(q(t)); en=Math.max(en,Math.abs(h-flatAt(q(t),0,true))); for (const s of [1,-1]) { let o=null; const n=[-r.u[1],r.u[0]]; for (let y=0;y<=520;y+=20) { const m=frM(a,V2.add(V2.add(r.A,r.u,r.len*t),n,s*y)), e=flatAt(m,await elevAsync(m)); if (o!==null) eg=Math.max(eg,Math.abs(e-o)/20); o=e; } } } L.push([a.icao,I.rws.length,ELEV.on,+en.toFixed(1),+eg.toFixed(2)]); } return L; }"""):
            t=r[1]>0 and r[2] and r[3]<25 and r[4]<.5; iyi+=t; print(r[0],'pist',r[1],'araziden en cok',r[3],'m, yan egim',r[4],'' if t else 'SORUN')
        b.close()
print('sorunsuz',iyi)
