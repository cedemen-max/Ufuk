from harness import *
MOCK=open('mock.js').read()
JS="""async()=>{ const L=[]; const bek=ms=>new Promise(r=>setTimeout(r,ms));
 for (const [kod,mod,steer] of [['IST','park',-1],['IST','park',1],['IST','pist',.6],['ESB','park',-.7]]) {
  sel.from=byCode.get(kod); sel.to=byCode.get('ADB'); sel.plane=PLANES.find(p=>p.id==='dargovde'); await startFlight(sel.from,sel.to,sel.plane,mod); await bek(500); F.hold=0; setAuto(false); F.paused=false;
  const I=shown.find(I=>I.rws.length&&dist(I.a,F)<9000); const Z=zeminAlan(I); let mx=0, yol=0, top=0;
  const d0=zeminMesafe(I,toM(I.a,F)).d; F.thr=.45; input.x=steer;
  for (let i=0;i<5000;i++) { const a={lat:F.lat,lon:F.lon}; step(.03); if (F.over||!F.ground) break; yol+=dist(a,F); const d=zeminMesafe(I,toM(I.a,F)).d; mx=Math.max(mx,d); top=Math.max(top,F.v); if (i%1000===999) { input.x=-input.x*.5+(Math.random()-.5); } }
  input.x=0; L.push(`${kod} ${mod} veri=${I.src} serit=${Z.segs.length} alan=${Z.polys.length} bas=${d0.toFixed(1)} yol=${yol|0}m enUzak=${mx.toFixed(2)}m tepeHiz=${(top*3.6)|0} yer=${F.ground} bitti=${!!F.over} sinir=${F.zN||0}`);
 }
 return L; }"""
with sync_playwright() as p:
    b,g=open_page(p,w=600,h=400,url='https://site.test/ufuk/',init="localStorage.setItem('ufuk.opt',JSON.stringify({q:'1',v2:1,v3:1,snd:'0'}))"); g.evaluate('()=>{'+MOCK+'}')
    print('\n'.join(g.evaluate(JS))); b.close()
