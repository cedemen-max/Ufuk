from harness import *
MOCK=open('mock.js').read()+open('cov.js').read()
JS="""async()=>{ W.useDefaultRenderLoop=false; scene.preUpdate.removeEventListener(tick); const L=[], T=[]; const ot=toast; toast=(s)=>{T.push(s);ot(s)};
 const from=byCode.get('AYT'),to=byCode.get('COV'),P=PLANES.find(p=>p.id==='dargovde');
 const kos=(n,f)=>{ for(let i=0;i<n&&!F.over;i++){ const g=flatAt(F,0,true); if(g!==undefined)F.gNow=g; f&&f(); step(.03); if(i%4===0) hud(); } };
 /* 1. pistte elle: yerde kapatma reddi, kalkış, hatırlatma */
 await startFlight(from,to,P,'pist'); F.hold=0; setAuto(false); hud(); L.push('pist: tk='+F.tk+' gp='+F.gp+' dugme='+$('bTeker').hidden+'/'+$('bTeker').dataset.d);
 teker(); L.push('yerde bas: gc='+F.gc+' toast='+T.at(-1));
 F.thr=1; input.y=0; kos(3000,()=>{ input.y=F.ground?(F.v>P.vr?.6:0):(F.alt-F.gs<700?.5:0); }); L.push('kalkis: yer='+F.ground+' agl='+(F.alt-F.gs|0)+' gp='+F.gp+' toastlar='+T.filter(s=>/kapat/.test(s)).length);
 const v1=F.v; kos(1500,()=>{input.y=0}); L.push('acik hiz '+(F.v*3.6|0)+' km/sa');
 teker(); const d0=$('bTeker').dataset.d; kos(80); hud(); const d1=$('bTeker').dataset.d; kos(200); hud(); L.push('kapat: '+d0+' -> '+d1+' -> '+$('bTeker').dataset.d+' gp='+F.gp.toFixed(2)+' toast='+T.at(-1));
 kos(2500,()=>{input.y=0}); L.push('kapali hiz '+(F.v*3.6|0)+' km/sa');
 /* 2. tekerler kapalı alçal: uyarı ve gövde üstü iniş */
 T.length=0; await apInfo(to); apGround(info(to)); setPlan(); const pn=F.plan, r=pn.r, u=[r.u[0]*pn.g,r.u[1]*pn.g], S=pn.g>0?r.A:r.B, q=frM(to,V2.add(S,u,-3000)); F.lat=q.lat;F.lon=q.lon;F.hdg=pn.hdg;F.v=P.vr*1.2;F.thr=.2;{ const g0=flatAt(F,0,true)??pn.el; F.gs=g0; F.gNow=g0; F.alt=g0+F.b.ground+160; }F.gam=0;F.roll=0;F.pit=0;
 let uy=0, dbg=0; kos(6000,()=>{ if(dbg++%150===0) L.push('  dbg agl='+(F.alt-F.gs-F.b.ground|0)+' vs='+F.vs.toFixed(2)+' gp='+F.gp+' gc='+F.gc+' uyT='+(F.uyT||0).toFixed(1)+' auto='+F.auto+' yer='+F.ground+' hold='+F.hold+' gs='+F.gs.toFixed(1)+' gNow='+F.gNow+' alt='+F.alt.toFixed(1)+' v='+F.v.toFixed(1)+' over='+F.over); const agl=F.alt-F.gs; input.y=F.ground?0:clamp((-(agl>P.vr*.22?F.v*.0524:1)-F.vs)*.3,-1,1); hud(); if($('bTeker').classList.contains('uyar')) uy++; if(F.ground&&!F.tdl) { F.tdl=1; L.push('dokunus: belly='+F.belly+' alt-gs='+(F.alt-F.gs).toFixed(2)+' gobek='+F.b.gobek+' toast='+T.at(-1)); } });
 L.push('uyari kare='+uy+' uyari toast='+T.filter(s=>/kapalı!/.test(s)).length+' kart='+(!$('card').hidden)+' baslik='+$('card').querySelector('h2').textContent+' v='+F.v.toFixed(1)+' over='+F.over);
 setAuto(true); L.push('otopilot: '+F.auto);
 $('cardB').firstElementChild.click(); L.push('yeniden: yer='+F.ground+' agl='+(F.alt-F.gs|0)+' gp='+F.gp+' auto='+F.auto+' over='+F.over);
 kos(9000,()=>{ const agl=F.alt-F.gs; input.y=F.ground?0:clamp((-(agl>P.vr*.22?F.v*.0524:1)-F.vs)*.3,-1,1); }); L.push('ikinci inis: yer='+F.ground+' belly='+!!F.belly+' v='+F.v.toFixed(1)+' toast='+T.slice(-2).join(' | '));
 $('card').hidden=true;
 /* 3. otopilot: kalkışta toplar, inişte açar */
 await startFlight(byCode.get('AYT'),byCode.get('ADB'),P,'pist'); F.hold=0; let mn=[], ac=null; const izle=()=>{ if(!F.ground&&F.alt-F.gs>800) mn.push(F.gp); if(F.phase==='final'&&F.gp===1&&ac===null) ac=F.alt-F.gs|0; }; kos(9000,izle); skip(); await new Promise(r=>setTimeout(r,1500)); kos(40000,izle);
 L.push('oto: seyirde gp max='+Math.max(...mn.length?mn:[-1])+' finalde acildigi agl='+ac+' son faz='+F.phase+' gp='+F.gp+' yer='+F.ground+' belly='+!!F.belly);
 /* 4. sabit tekerli ve helikopter */
 for (const id of ['egitim','helikopter','deniz','planor','supersonik','isjeti']) { await startFlight(from,to,PLANES.find(p=>p.id===id),'hava'); hud(); L.push(id+': tk='+F.tk+' gp='+F.gp+' dugme gizli='+$('bTeker').hidden); }
 $('card').hidden=true; return L }"""
with sync_playwright() as p:
    b,g=open_page(p,url='https://site.test/ufuk/'); g.evaluate('()=>{'+MOCK+';elevAt=p=>11;}'); print('\n'.join(g.evaluate(JS))); b.close()
