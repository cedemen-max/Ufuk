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
        if a==K[0]:   # kaynaktaki bozuk nokta (Tokyo Körfezi'ndeki gibi) silinir, sivri dağ kalır
            r=g.evaluate("""()=>{ const f=new Float32Array(65536).fill(1), S=[[0,-1596,2347],[230,-2290,1],[113,-1034,2199],[0,148,-324]]; S.forEach((s,j)=>s.forEach((e,i)=>f[(100+j)*256+120+i]=e)); const d=new Float32Array(65536); for (let j=0;j<256;j++) for (let i=0;i<256;i++) d[j*256+i]=Math.max(0,4478-55*Math.hypot(i-128,j-128)); const a=yukDuz(f,12), b=yukDuz(d,12); return [Math.max(...a),Math.min(...a),b.every((v,i)=>v===d[i])]; }"""); t=r==[1,1,True]; iyi+=t; print('bozuk yukseklik',r,'' if t else 'SORUN')
            r=g.evaluate("""()=>{ const f=new Float32Array(65536); f[111*256+65]=104; f[106*256+64]=-64; const k=new Float32Array(65536); k[111*256+65]=104; const a=yukDuz(f,12), b=yukDuz(k,12); return [Math.max(...a),Math.max(...b)]; }"""); t=r==[0,104]; iyi+=t; print('denizdeki sahte dikit silinir, tek basina kaya kalir',r,'' if t else 'SORUN')
            r=g.evaluate("""()=>{ const n=65, M=new Float32Array(n*n).fill(1), T=(v,gur)=>{ const d=new Uint8ClampedArray(262144); for (let i=0;i<65536;i++) { const q=gur?((i*7919)%23)-11:0; d.set([37+q,58+q,28+q,255],i*4); } denizPix(d,{M,M2:M,M3:new Float32Array(n*n).fill(v),n},[10,40,80],1,1,14); return d[131072+2]; }; return [T(1,0),T(0,0),T(1,1)]; }"""); t=r[0]>45 and r[1]==28 and r[2]<40; iyi+=t; print('yesil koy suyu denize doner, kara ve cali donmez',r,'' if t else 'SORUN')
        b.close()
print('sorunsuz',iyi)
