from harness import *
MOCK=open('mock.js').read()+open('cov.js').read()
JS="""async()=>{ W.useDefaultRenderLoop=false; scene.preUpdate.removeEventListener(tick); const out=[];
 for(const [pl,side,yaw] of [['dargovde',130,4],['dargovde',-130,-6],['supersonik',200,3],['egitim',60,8],['dev',-90,0],['deniz',100,-5]]){ const from=byCode.get('AYT'),to=byCode.get('COV'),P=PLANES.find(p=>p.id===pl);
  await startFlight(from,to,P,'hava'); await apInfo(to); apGround(info(to)); setPlan(); if(F.auto) setAuto(false); teker(); const pn=F.plan, r=pn.r, u=[r.u[0]*pn.g,r.u[1]*pn.g], S=pn.g>0?r.A:r.B, n=[-u[1],u[0]], q=frM(to,V2.add(V2.add(S,u,-3000),n,side)); F.lat=q.lat;F.lon=q.lon;F.hdg=pn.hdg+yaw*D2R;F.v=P.vr*1.02;F.phase='yer0';F.gNow=pn.el;F.gs=pn.el;F.alt=pn.el+150;F.vs=-3;F.gam=0;F.ground=false;F.landed=false; input.x=input.kx=input.y=input.ky=0; F.thr=.02; window.zz=0; let k=0,td=null,mx=0;
  while(k++<60000&&!F.over){ const g=flatAt(F,0,true); if(g!==undefined)F.gNow=g; const agl=F.alt-F.gs; input.y=F.ground?0:clamp((-(agl>P.vr*.22?F.v*.0524:1)-F.vs)*.3,-1,1); if(F.ground){ input.x=F.v>15?1:0; } step(.03); if(F.ground){ const w=rwAt(F,200); if(!td){ const l=toM(to,F),d=V2.sub(l,S); td=(w?w.cr.toFixed(1):'DISARIDA')+' @'+V2.dot(d,u).toFixed(0); } if(F.v>13&&!w&&!window.zz){ window.zz=1; const l=toM(to,F), d=V2.sub(l,S); out.push('  cikis al '+V2.dot(d,u).toFixed(0)+' yan '+V2.dot(d,n).toFixed(1)+' v '+F.v.toFixed(0)+' hdgfark '+(wrap(F.hdg-pn.hdg)*57.3).toFixed(0)+' len '+r.len.toFixed(0)); } if(F.v>13) mx=Math.max(mx,w?Math.abs(w.cr):999); if(F.v<3) break; } }
  input.x=0; out.push([pl,'yan',side,'teker',td,'kosuda en fazla',mx.toFixed(1),'gen',r.w,'v',F.v.toFixed(1),F.over||'' ].join(' ')); $('card').hidden=true; }
 return out }"""
with sync_playwright() as p:
    b,g=open_page(p,url='https://site.test/ufuk/'); g.evaluate('()=>{'+MOCK+';elevAt=p=>11;}'); print('\n'.join(g.evaluate(JS))); b.close()
