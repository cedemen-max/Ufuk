from harness import *
MOCK=open('mock.js').read()+open('cov.js').read()
JS="""async()=>{ W.useDefaultRenderLoop=false; scene.preUpdate.removeEventListener(tick); const out=[];
 const run=(n,h,f)=>{ for(let k=0;k<n&&!F.over;k++){ const g=flatAt(F,0,true); F.gNow=g!==undefined?g:(elevAt(F)??11); if(f&&f()) break; step(h); } };
 for(const pl of ['dargovde','dev','egitim','supersonik']){ const from=byCode.get('COV'),to=byCode.get('AYT'),P=PLANES.find(p=>p.id===pl); input.x=input.kx=input.y=input.ky=0;
  // 1) parktan elle: gaz %20, yeşil ışığı izleyen sürücü
  await startFlight(from,to,P,'park'); out.push(pl+' bas '+F.phase+' yol '+(F.path?F.path.len.toFixed(0):'-')); const path=F.path; setAuto(false); F.thr=.25; let mx=0, far=0; 
  run(60000,.05,()=>{ if(!path) return true; const c=toM(F.pI.a,F); let bi=0,bd=1e9; path.p.forEach((q,i)=>{const d=V2.dist(q,c); if(d<bd){bd=d;bi=i}}); far=Math.max(far,bd); const L=Math.max(18,P.len*.8); let j=bi,s=0; while(j<path.p.length-1&&s<L){ s+=V2.dist(path.p[j],path.p[j+1]); j++; } const tq=path.p[j], want=Math.atan2(tq[0]-c[0],tq[1]-c[1]); const e=wrap(want-F.hdg); input.x=clamp(e*2.2,-1,1); F.thr=Math.abs(e)>.35?.09:.22; mx=Math.max(mx,F.v); return bi>=path.p.length-2&&bd<25; });
  out.push('  elle taksi: en yuksek '+(mx*3.6).toFixed(0)+' km/sa, yoldan sapma '+far.toFixed(0)+' m, t '+F.t.toFixed(0)+' s, pistte '+!!rwAt(F,0));
  input.x=0; setAuto(true); let ph=[]; run(400000,.06,()=>{ if(ph[ph.length-1]!==F.phase) ph.push(F.phase); return F.phase==='nav'; }); out.push('  otopilot '+ph.join('>'));
  // 2) elle inip otopilota ver
  F.over=null; await startFlight(to,from,P,'hava'); await apInfo(from); apGround(info(from)); setPlan(); setAuto(false); const pn=F.plan,r=pn.r,u=[r.u[0]*pn.g,r.u[1]*pn.g],S=pn.g>0?r.A:r.B; const q=frM(from,V2.add(S,u,700)); F.lat=q.lat;F.lon=q.lon;F.hdg=pn.hdg;F.v=P.vr;F.gs=F.gNow=pn.el;F.alt=pn.el+F.b.ground+1;F.vs=-1;F.gam=0;F.ground=false; F.thr=0; input.y=0; input.x=0;
  run(20000,.05,()=>{ input.y=F.ground?0:-.12; return F.landed&&F.v<.3&&F.told; }); out.push('  elle indi v '+F.v.toFixed(1)+' rehber '+(F.gd?F.gd.length:0)+' '+F.phase); setAuto(true); ph=[]; run(40000,.05,()=>{ if(ph[ph.length-1]!==F.phase) ph.push(F.phase); }); out.push('  otopilot '+ph.join('>')+' bitti '+!!F.over); $('card').hidden=true; }
 return out }"""
with sync_playwright() as p:
    b,g=open_page(p,url='https://site.test/ufuk/'); g.evaluate('()=>{'+MOCK+';elevAt=p=>11;}'); print('\n'.join(g.evaluate(JS))); b.close()
