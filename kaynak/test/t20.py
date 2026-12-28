from harness import *
MOCK=open('mock.js').read()
JS="""async()=>{ W.useDefaultRenderLoop=false; scene.preUpdate.removeEventListener(tick); const out=[];let good=0;
 const R=[['IST','AYT','dargovde'],['LHR','SYD','dev'],['GVA','INN','isjeti'],['KTM','LUA','turboprop'],['ASR','NAV','akrobasi'],['GIG','SDU','helikopter'],['LIS','JFK','supersonik'],['ENS','AMS','egitim'],['INN','SZG','planor'],['ESB','ADB','savas'],['FRA','BAH','kargo'],['ENS','COV','supersonik'],['SAW','IST','genisgovde'],['MLE','GAN','deniz']];
 for(const mode of ['park','pist']) for(const [a,b,c] of R){ const from=byCode.get(a),to=byCode.get(b),P=PLANES.find(p=>p.id===c);
  await startFlight(from,to,P,mode); await apInfo(to); await new Promise(r=>setTimeout(r,20)); setPlan(); let n=0,ph=[],off=0,offT=0,vtx=0,mxv=0; const I0=info(from),I1=info(to);
  while(!F.over&&n<3e6){ const q=flatAt(F,0,true); const e=q===undefined&&(n%20===0||F.alt-F.gs<900)?elevAt(F,10):undefined; if(q!==undefined)F.gNow=q; else if(e!==undefined)F.gNow=flatAt(F,e); if(n%4000===0) await new Promise(r=>setTimeout(r,4)); const h=F.alt-F.gs<600?.04:.25; const pv=F.hdg,pl=[F.lat,F.lon]; step(h); n++;
   const jump=dist({lat:pl[0],lon:pl[1]},F); if(jump>Math.max(F.v,3)*h*1.6+.6) vtx++; if(ph[ph.length-1]!==F.phase)ph.push(F.phase);
   if(F.ground&&!P.heli&&(F.phase==='roll'||F.phase==='stop')){ const w=rwAt(F,60); const cr=w?Math.abs(w.cr):99; off=Math.max(off,cr); }
   if(F.ground&&F.phase==='taksi'){ mxv=Math.max(mxv,F.v); } if(!isFinite(F.lat)){out.push('NaN');break;} if(F.t>2e5)break; }
  let sd=-1; if(I1&&I1.G&&I1.stands.length) sd=Math.min(...I1.stands.map(s=>V2.dist(I1.G.N[s.n].p,toM(to,F))));
  if(F.over&&off<.2&&!vtx&&(sd<1||P.heli)){ good++; $('card').hidden=true; continue; } out.push([mode,a,b,c,F.over?'TAMAM':'BITMEDI','t='+(F.t/60|0)+'dk','pist sapma='+off.toFixed(1)+'m','sicrama='+vtx,'taksi hiz='+(mxv*3.6|0),'parka='+sd.toFixed(1)+'m','sink='+(F.sink||0).toFixed(1),'pg='+(F.go||0),ph.slice(0,9).join('>')].join(' ')); $('card').hidden=true; }
 out.push('sorunsuz '+good); return out }"""
with sync_playwright() as p:
    b,g=open_page(p,url='https://site.test/ufuk/'); g.evaluate("opt.yak='0'"); g.evaluate('()=>{'+MOCK+';elevAt=p=>60+Math.max(0,900*Math.sin(p.lon*40)*Math.sin(p.lat*60));}'); print('\n'.join(g.evaluate(JS))); b.close()
