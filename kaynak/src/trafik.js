/* ---------- hava trafiği: radardaki gerçek uçaklar gökyüzünde ----------
   Veri RDR.trf'den gelir (radar.js), her uçak hızı ve yönüyle yürütülür; yeni veri gelince yerine yumuşakça kayar. En çok 14 uçak ışık ve adla, yakındaki 8'i modelle görünür. Modeller u/t_<id>.glb (araclar/ucak/trafik.mjs).
   Uzaktaki uçak gözle seçilemez; bu yüzden ekranda en az TR_PX boyda görünecek kadar büyütülür, yaklaştıkça gerçek boyuna iner. Kuyruk renkleri rastgeledir, havayolu markası değildir. */
const TRF={u:new Map(),son:null,hav:[],lab:null,nok:null,iz:null,glb:{},F:null,t1:0,n:0,to:0,ger:0,tg:0,sonG:null,sonO:null}, TR_UZ=8e4, TR_N=14, TR_MUZ=35e3, TR_PX=22, TR_BUY=12;
const TR_RENK=['#c8452e','#1f5fa8','#e08a1e','#2f8f6b','#6b3f9c','#23344f','#b8892c','#2aa3b8'];
const TR_TIP=[[/^A38/,'dev'],[/^(A30|A310|A33|A34|A35|B74|B76|B77|B78|IL96|MD11|C17$|A124)/,'genisgovde'],[/^(AT[4-7]|DH8|SF34|D228|D328|SW4|BE20|B190|B350|PC12|C208|C130|C30J|A400|C295|CN35|DHC|TBM|P180|L410|AN2)/,'turboprop'],[/^(C25|C5[0-9]|C6[58]|C70|C75|GL|GA[5-8]|CL[36]|E3[35]|E5[05]|F2TH|F900|FA|LJ|H25|HDJT|PC24|BE4|PRM|G150|G280|EA50|SF50)/,'isjeti'],[/^(EC|H1[2-7]|AS[3-6]|A109|A119|A139|A169|A189|R22|R44|R66|B06|B4[0-3]|S76|S92|MI|H60|UH|B105|BK17|G2CA|CABR|EH10|NH90)/,'helikopter'],[/^(C1[4-8]|C2[01]|C3[0-9]|P28|PA|P32|DA|DR|SR2|DV20|BE[23579]|M20|RV|AQ|G115|P20|TB|C42|BR|GLID|S10|DG|LS|AS2)/,'egitim']];
const trTip=a=>{ if (a.mod) return a.mod; for (const [r,i] of TR_TIP) if (a.tip&&r.test(a.tip)) return i; return a.v<75&&a.h<3600?'egitim':a.v<140&&!a.tip&&a.h<7600&&a.h>3600?'turboprop':'dargovde'; };
/* oyun uçakları: gerçek veri boş ya da çok seyrekse gökyüzünü oyun doldurur. Adları CNR ile başlar, radarda yeşil yuvarlaktır; gerçekler çoğalınca yenisi eklenmez, eskiler uzaklaşınca silinir */
const TR_OY=6; let trNo=100;
function trOyun(t,G){
  if (TRF.sonG!==G||t-TRF.tg>1000) { TRF.sonG=G; TRF.tg=t; TRF.ger=G?G.filter(a=>dist(F,a)<TR_UZ).length:0; } const ger=TRF.ger;
  let O=RDR.oyun.filter(a=>dist(F,a)<9e4), eksik=(RDR.tl||RDR.thata)&&ger<4?(opt.q==='1'?4:TR_OY)-ger-O.length:0; const ilk=!O.length;
  for (;eksik>0&&(ilk||t-TRF.to>1500);eksik--) {
    TRF.to=t; const R=Math.random, sec=L=>{ let r=R(); for (const [i,w] of L) if ((r-=w)<0) return i; return L[0][0]; }, alcak=F.alt-F.gs<3500&&O.filter(a=>a.al).length*2<=O.length, mod=alcak?sec([['turboprop',.3],['egitim',.3],['helikopter',.15],['dargovde',.25]]):sec([['dargovde',.5],['genisgovde',.25],['isjeti',.18],['dev',.07]]);
    const p=dest(F,F.hdg+(R()<.8?(R()-.5)*2.4:R()*6.28),alcak?(ilk?6e3:14e3)+R()*14e3:ilk?9e3+R()*3e4:3e4+R()*4e4), q=dest(dest(F,F.hdg,5e3+R()*15e3),F.hdg+Math.PI/2,(R()<.5?-1:1)*(1500+R()*9e3)), v={egitim:58,helikopter:62,turboprop:125,dargovde:alcak?125:228,genisgovde:240,isjeti:225,dev:245}[mod];
    O=[...O,{id:'oyun'+(++trNo),oyun:1,al:alcak,mod,tip:'',ad:'CNR'+trNo,lat:p.lat,lon:p.lon,h:alcak?Math.max(F.gs,0)+(mod==='egitim'||mod==='helikopter'?600+R()*900:1500+R()*2500):8500+Math.round(R()*11)*300,v,y:course(p,q),vs:0,t}];
    if (!ilk) break;
  }
  if (O.length!==RDR.oyun.length||O.some((a,i)=>a!==RDR.oyun[i])) RDR.oyun=O;
}
const trAcik=()=>!!F&&!F.uzay&&opt.trf!=='0'&&!window.LOCAL_TILES;
const trRenk=s=>{ let h=7; for (const c of (s||'').slice(0,3)) h=h*31+c.charCodeAt(0)>>>0; return TR_RENK[h%TR_RENK.length]; };
const TR_FS=`void fragmentMain(FragmentInput fsInput, inout czm_modelMaterial m){ float z=floor(v_z+.5); vec3 c=z==1.?vec3(.86,.87,.88):z==2.?u_t:z==3.?vec3(.62,.64,.67):z==4.||z==11.?vec3(.5,.53,.57):vec3(.12,.13,.15); m.diffuse=c; m.roughness=.42; m.specular=vec3(.045); }`;
async function trModel(id,fs){
  const g=await (TRF.glb[id]||(TRF.glb[id]=fetch('u/t_'+id+'.glb').then(r=>{ if (!r.ok) throw new Error('trafik '+r.status); return r.arrayBuffer(); }).then(a=>new Uint8Array(a)).catch(e=>{ setTimeout(()=>delete TRF.glb[id],3e4); throw e; })));
  const sh=new C.CustomShader({lightingModel:C.LightingModel.PBR,uniforms:{u_t:{type:C.UniformType.VEC3,value:new C.Cartesian3(1,1,1)}},varyings:{v_z:C.VaryingType.FLOAT},translucencyMode:fs?C.CustomShaderTranslucencyMode.TRANSLUCENT:C.CustomShaderTranslucencyMode.INHERIT,vertexShaderText:'void vertexMain(VertexInput vsInput, inout czm_modelVertexOutput vsOutput){ v_z=vsInput.attributes.zone.x; }',fragmentShaderText:fs||TR_FS});
  const m=await C.Model.fromGltfAsync({url:g,basePath:(fs?'hayalet/':'trafik/')+id+'/',customShader:sh,allowPicking:false,incrementallyLoadTextures:false,backFaceCulling:!!fs,shadows:C.ShadowMode.DISABLED,imageBasedLighting:isikKur(),environmentMapOptions:CEVRESIZ}); m.show=false; return {id,m,sh,a:null};
}
function trKur(){
  TRF.lab=scene.primitives.add(new C.LabelCollection()); TRF.nok=scene.primitives.add(new C.PointPrimitiveCollection()); TRF.iz=scene.primitives.add(new C.PolylineCollection()); const A=new C.NearFarScalar(3e4,1,TR_UZ,.55);
  for (let i=0;i<TR_N;i++) { TRF.lab.add({show:false,text:'',font:'600 13px Barlow, Arial, sans-serif',fillColor:C.Color.fromCssColorString('#ffe9a8'),outlineColor:C.Color.fromCssColorString('#04121e'),outlineWidth:4,style:C.LabelStyle.FILL_AND_OUTLINE,pixelOffset:new C.Cartesian2(0,-13),horizontalOrigin:C.HorizontalOrigin.CENTER,verticalOrigin:C.VerticalOrigin.BOTTOM,translucencyByDistance:A}); for (let k=0;k<2;k++) TRF.nok.add({show:false,pixelSize:4}); }
  for (let i=0;i<6;i++) TRF.iz.add({show:false,width:2,positions:[new C.Cartesian3(1,0,0),new C.Cartesian3(2,0,0)],material:C.Material.fromType('Fade',{fadeInColor:new C.Color(1,1,1,.5),fadeOutColor:new C.Color(1,1,1,0),maximumDistance:1,repeat:false,fadeDirection:{x:true,y:false},time:{x:0,y:0}})});
}
/* yeni veriyi eldekiyle birleştir: uçak sıçramasın */
function trVeri(t){
  TRF.sonO=RDR.oyun; const Y=new Map(); for (const a of [...(TRF.son||[]),...RDR.oyun]) { const e=TRF.u.get(a.id), n={a,tip:trTip(a),dx:0,dy:0,dh:0,ya:e?e.ya:0,it:e?e.it:0,g:e?e.g:null,s:e?e.s:0,y:e?e.y:a.y}; if (e) { trYer(e,t); trYer(n,t); const N=(e.lat-n.lat)*RE, D=wrap(e.lon-n.lon)*RE*Math.cos(n.lat); if (Math.hypot(N,D)<8e3) { n.dx=D; n.dy=N; n.dh=clamp(e.h-n.h,-900,900); } } trYer(n,t); Y.set(a.id,n); }
  for (const q of TRF.hav) if (q.a) q.a=Y.get(q.a.a.id)||null; TRF.u=Y;
}
function trYer(e,t){ const a=e.a, dt=clamp((t-a.t)/1e3,0,400), u=a.v*dt, n=Math.cos(a.y)*u+e.dy, d=Math.sin(a.y)*u+e.dx; e.lat=a.lat+n/RE; e.lon=wrap(a.lon+d/(RE*Math.cos(a.lat))); e.h=a.h+a.vs*Math.min(dt,75)+e.dh; }
function trGizle(){ if (!TRF.lab) return; for (const q of TRF.hav) { q.m.show=false; q.a=null; } for (const c of [TRF.lab,TRF.nok,TRF.iz]) for (let i=0;i<c.length;i++) c.get(i).show=false; TRF.n=0; }
function trSil(){ TRF.u=new Map(); TRF.tp=0; TRF.son=TRF.sonO=null; RDR.oyun=[]; TRF.ger=0; trGizle(); for (const q of TRF.hav) scene.primitives.remove(q.m); TRF.hav=[]; }
function trTick(dt){
  if (!trAcik()) { if (TRF.u.size||TRF.n) trSil(); return; } if (!F.paused&&!document.hidden) rdrTrafik();
  const t=performance.now(), V=rdrTrfVar(), G=V?RDR.trf:null; if (F.paused) for (const a of RDR.oyun) a.t+=t-(TRF.tp||t); else trOyun(t,G); TRF.tp=t;
  if (!V&&!RDR.oyun.length) { if (TRF.n) trGizle(); return; } if (F.paused&&TRF.n&&TRF.son===G) return; if (!TRF.lab) trKur();
  const q1=opt.q==='1', enM=q1?4:8, cam=scene.camera, cp=cam.positionWC, H=scene.canvas.clientHeight||400, pk=2*Math.tan(cam.frustum.fovy/2)/H; if (TRF.son!==G||TRF.sonO!==RDR.oyun) { TRF.son=G; trVeri(t); }
  const k=Math.exp(-dt/6), sn=t-TRF.t1>1000; if (sn) TRF.t1=t; const L=[];
  for (const e of TRF.u.values()) { if (KUL.I&&kulCizer(e.a.id)) continue; e.dx*=k; e.dy*=k; e.dh*=k; trYer(e,t); const d=dist(F,e); if (e.a.oyun) { if (sn) { Object.assign(e.a,{lat:e.lat,lon:e.lon,t}); e.dx=e.dy=0; if (e.g!==null&&e.a.h<e.g+350) e.a.h+=60*Math.min(1,(e.g+350-e.a.h)/60); } } if (d>TR_UZ||e.h<30) continue;
    if (sn||e.g===null) { e.g=0; if (!isG()&&ELEV.on&&d<4e4) { const g=scene.globe.getHeight(C.Cartographic.fromRadians(e.lon,e.lat)); if (g!==undefined) e.g=g-hOff(e); } } if (e.h<e.g+45) continue;   // inmiş ya da yere çok yakın
    /* oyuncunun uçağının içinden geçmesin: çok yakınsa üstünden ya da altından geçer */
    const f=e.h+e.ya-F.alt, ya=d<900?(1-smooth(400,900,d))*(e.h>=F.alt||F.alt-F.gs<600?Math.max(0,260-(e.h-F.alt)):-Math.max(0,260-(F.alt-e.h))):0; e.ya+=(ya-e.ya)*(1-Math.exp(-dt*1.5)); e.d=Math.hypot(d,f); L.push(e); }
  L.sort((a,b)=>a.d-b.d); L.length=Math.min(L.length,TR_N); TRF.n=L.length; const gece=NIGHT.d, ad=opt.trf!=='1'&&view.mode!==3, yak=L.slice(0,enM).filter(e=>e.d<TR_MUZ);
  for (const q of TRF.hav) if (q.a&&!yak.includes(q.a)) { q.a=null; q.m.show=false; }
  L.forEach((e,i)=>{
    const dy=wrap(e.a.y-e.y); e.y=wrap(e.y+dy*(1-Math.exp(-dt*.35))); const x=axes(e.lat,e.lon,e.y,clamp(e.a.vs/Math.max(60,e.a.v),-.12,.2)+(e.a.v>60?.03:0),clamp(dy*2.2,-.42,.42)), o=v3(e,visAlt(e.h+e.ya)+hOff(e)), D=C.Cartesian3.distance(cp,o), P=UCAK[e.tip], boy=Math.max(P.len,P.span), s=clamp(TR_PX*pk*D/boy,1,TR_BUY); e.s=s;
    let q=null; if (yak.includes(e)) { q=TRF.hav.find(q=>q.a===e); if (!q) { q=TRF.hav.find(q=>!q.a&&q.id===e.tip); if (q) { q.a=e; const c=hex(e.a.oyun?'#1d6b4f':trRenk(e.a.ad)); q.sh.setUniform('u_t',new C.Cartesian3(c[0],c[1],c[2])); ambient(q.m); } else if (!TRF.yuk) trAl(e.tip); } }
    if (q) { const m=q.m; m.show=true; m.modelMatrix=new C.Matrix4(x.f[0]*s,-x.r[0]*s,x.u[0]*s,o.x, x.f[1]*s,-x.r[1]*s,x.u[1]*s,o.y, x.f[2]*s,-x.r[2]*s,x.u[2]*s,o.z, 0,0,0,1); if (sn) ambient(m); }
    /* gündüz yalnız modeli olmayan uzak uçak nokta olur; gece kırmızı lamba ve beyaz çakar */
    const n0_=TRF.nok.get(i*2), n1=TRF.nok.get(i*2+1), c=(t/1000+i*.37)%1.2; n0_.show=gece>.25||!q; if (n0_.show) { n0_.position=o; n0_.color=gece>.25?lc('kirmizi'):C.Color.WHITE; n0_.pixelSize=gece>.25?4:3; } n1.show=gece>.25&&(c<.07||c>.16&&c<.22); if (n1.show) { n1.position=o; n1.color=lc('ak'); n1.pixelSize=e.d<2e4?8:6; }
    const l=TRF.lab.get(i); l.show=ad&&!!e.a.ad; if (l.show) { l.position=o; const T=e.a.ad+(e.a.oyun?'  oyun':e.a.tip?'  '+e.a.tip:'')+'  '+km(e.d); if (sn||l._k!==e.a.id) { if (l._k!==e.a.id) l.fillColor=C.Color.fromCssColorString(e.a.oyun?'#b9f3cf':'#ffe9a8'); l._k=e.a.id; if (l.text!==T) l.text=T; } }
  });
  for (let i=L.length;i<TR_N;i++) { TRF.lab.get(i).show=TRF.nok.get(i*2).show=TRF.nok.get(i*2+1).show=false; }
  /* yoğunlaşma izi: yüksekte uçan jetlerin ardında */
  const J=q1||gece>.6?[]:L.filter(e=>e.h>7900&&e.a.v>150&&e.d>2500).slice(0,6); for (let i=0;i<6;i++) { const p=TRF.iz.get(i), e=J[i]; p.show=!!e; if (!e) continue; const P=UCAK[e.tip], u=[P.len*.45*e.s,1500,9000], b=(m)=>{ const w=m/RE; return v3({lat:e.lat-Math.cos(e.y)*w,lon:e.lon-Math.sin(e.y)*w/Math.cos(e.lat)},visAlt(e.h+e.ya)+hOff(e)); }; p.positions=u.map(b); p.width=clamp(P.span*.55/(pk*Math.max(400,e.d)),1.4,4.5); }
}
async function trAl(id){ TRF.yuk=1; try { const q=await trModel(id); if (!trAcik()) return; if (TRF.hav.length>=9) { const i=TRF.hav.findIndex(q=>!q.a); if (i<0) return; scene.primitives.remove(TRF.hav[i].m); TRF.hav.splice(i,1); } scene.primitives.add(q.m); TRF.hav.push(q); } catch (e) { console.warn('trafik',e); await new Promise(r=>setTimeout(r,5000)); } finally { TRF.yuk=0; } }
