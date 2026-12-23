"""Pistler: gerçek haritadan alınmış zor örneklerde (pist_ornek.json) kopya, yamuk ya da kısa pist çıkmasın.
   python3 t107.py            -> 'sorunsuz 10'
   python3 t107.py bak [CYYT,VAID]  -> p_<kod>.png yukarıdan görünüş"""
import sys,json
from harness import *
MOCK=open('mock.js').read(); FIX=json.load(open('pist_ornek.json')); bak=len(sys.argv)>1; L=sys.argv[2].split(',') if len(sys.argv)>2 else ['CYYT','SBFL']
with sync_playwright() as p:
    b,g=open_page(p,w=1000,h=700,url='https://site.test/ufuk/',init="localStorage.setItem('ufuk.opt',JSON.stringify({q:'1',v2:1,v3:1,snd:'0'}))"); g.evaluate('()=>{'+MOCK+'}')
    ok=0
    for k,f in FIX.items():
        r=g.evaluate("""([k,raw])=>{ const a=AIR.find(a=>a.icao===k)||{lat:.5,lon:.5,t:'L'}, R=runwaysFrom(a,raw); let ust=0; R.forEach((r,i)=>R.forEach((s,j)=>{ if (i!==j&&Math.abs(V2.cr(r.u,s.u))<.3) ust=Math.max(ust,pistUst(r,s)); })); return {R:R.map(r=>[r.id.slice().sort().join('/'),Math.round(r.len)]),ust}; }""",[k,f['raw']])
        iyi=len(r['R'])==len(f['bekle']) and all(x[0]==y[0] and abs(x[1]-y[1])<15 for x,y in zip(r['R'],f['bekle'])) and r['ust']<.1
        ok+=iyi; 
        if not iyi: print('SORUN',k,r,f['bekle'])
    print('sorunsuz',ok)
    if bak:
        for k in L:
            g.evaluate("""async([k,X])=>{ const a=AIR.find(a=>a.icao===k); osmRaw=async q=>q===a?X.raw:[]; APT.clear(); sel.from=a; sel.to=byCode.get('IST'); await startFlight(a,sel.to,PLANES[0],'pist'); F.paused=true; $('hud').style.display='none'; const m=shown.find(I=>I.a===a); scene.preRender.addEventListener(()=>scene.camera.setView({destination:C.Cartesian3.fromRadians(a.lon,a.lat-2600/RE,a.el+2600),orientation:{heading:0,pitch:-.85,roll:0}})); }""",[k,FIX[k]])
            g.wait_for_timeout(9000); g.screenshot(path=f'p_{k}.png'); print('resim',k)
    b.close()
