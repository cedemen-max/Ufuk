/* ---------- uçuş efektleri: motor izi, teker dumanı, gövde yansıması ----------
   Motor izi: uçağa bağlı, kameraya dönük ince şeritler; soğuk ve yüksek havada belirir. Teker dumanı: değme anında yerde kalan yumuşak bulutçuklar. "Akıcı" kalitede ikisi de kapalı. */
const EGZOZ={   // motor çıkışları: +x sol, +y yukarı, +z burun, yarıçap (metre); uçak modelinden ölçüldü. Simetriğini kod ekler
  dargovde:[[6.3,-1.8,2.5,.6]], genisgovde:[[9.4,-2.7,3,1]], dev:[[14.7,-3.3,3,1],[25.4,-2.3,-1,1]], supersonik:[[4.78,-1.5,-17.2,.5],[6.1,-1.5,-17.2,.5]],
  isjeti:[[1.27,.15,-2.9,.3]], kargo:[[7.5,.1,11,.7],[14,-.6,7.5,.7]], savas:[[0,0,-5.9,.45]] };
const EF={iz:null,izId:null,g:0,eg:0,du:null,pf:[],t:9,F:null,yer:[.10,.11,.10],yt:0,hedef:[.10,.11,.10]}, IZ_BOY=2600;
const EF_VS=`in vec3 position3DHigh; in vec3 position3DLow; in vec3 serit; in float batchId; uniform vec4 u_e; uniform vec4 u_a; out vec4 v_s; out float v_u;
void main(){ vec3 q=position3DHigh+position3DLow; float d=serit.y; vec3 c=vec3(q.x-d, q.y*u_e.w+q.z*u_e.z, q.z*u_e.w-q.y*u_e.z); c.y-=u_e.x*d*d; vec3 t=normalize(vec3(-1.,-2.*u_e.x*d,0.));
  vec3 p=(czm_modelView*vec4(c,1.)).xyz, y=cross((czm_modelView*vec4(t,0.)).xyz,p); float u=length(p), w=max((serit.z+4.2*(1.-exp(-d/420.)))*u_a.z,u*.0011); v_u=u; v_s=vec4(serit.x,d,serit.z,q.y);
  gl_Position=czm_projection*vec4(p+y/max(length(y),1e-4)*serit.x*w,1.); }`;
const EF_FS=`in vec4 v_s; in float v_u; uniform vec4 u_r; uniform vec4 u_a;
float eh(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x); }
float en(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(eh(i),eh(i+vec2(1.,0.)),f.x),mix(eh(i+vec2(0.,1.)),eh(i+vec2(1.,1.)),f.x),f.y); }
void main(){ float d=v_s.y, y=v_s.x, w=u_a.x-d; vec2 q=vec2(w*.045,y*1.3+v_s.w*3.); float n=en(q)*.62+en(q*vec2(3.1,2.3)+9.)*.38;
  float k=exp(-y*y*mix(3.2,2.2,smoothstep(0.,900.,d)))*smoothstep(1.,.75,abs(y)), a=mix(.75,smoothstep(.12,.72,n),u_a.y*smoothstep(20.,300.,d));
  a*=k*smoothstep(6.,55.,d)*(1.-smoothstep(${(IZ_BOY*.3).toFixed(1)},${IZ_BOY.toFixed(1)},d))*smoothstep(4.,45.,v_u)*u_r.w; if(a<.003) discard; out_FragColor=vec4(u_r.rgb*(.90+.10*n),a); }`;
function izKur(id){
  if (EF.iz) scene.primitives.remove(EF.iz); EF.iz=null; EF.izId=id; const E=EGZOZ[id]; if (!E) return; const N=44, P=[], S=[], I=[], L=E.flatMap(e=>e[0]?[e,[-e[0],e[1],e[2],e[3]]]:[e]);
  for (const e of L) for (let i=0,b=P.length/3;i<=N;i++) { const d=IZ_BOY*Math.pow(i/N,2.1); for (const y of [-1,1]) { P.push(e[2],e[0],e[1]); S.push(y,d,e[3]); } if (i<N) { const k=b+i*2; I.push(k,k+1,k+2,k+1,k+3,k+2); } }   // Cesium model ekseni: (burun, sol, yukarı)
  const f=C.ComponentDatatype, g=new C.Geometry({attributes:{position:new C.GeometryAttribute({componentDatatype:f.DOUBLE,componentsPerAttribute:3,values:new Float64Array(P)}),serit:new C.GeometryAttribute({componentDatatype:f.FLOAT,componentsPerAttribute:3,values:new Float32Array(S)})},indices:new Uint16Array(I),primitiveType:C.PrimitiveType.TRIANGLES,boundingSphere:new C.BoundingSphere(new C.Cartesian3(-IZ_BOY/2,0,0),IZ_BOY*.62)});
  try { EF.iz=scene.primitives.add(new C.Primitive({asynchronous:false,allowPicking:false,compressVertices:false,shadows:C.ShadowMode.DISABLED,geometryInstances:new C.GeometryInstance({geometry:g}),
    appearance:new C.Appearance({translucent:true,closed:false,renderState:{depthTest:{enabled:true},depthMask:false,cull:{enabled:false},blending:C.BlendingState.ALPHA_BLEND},vertexShaderSource:EF_VS,fragmentShaderSource:EF_FS})})); EF.u={u_e:new C.Cartesian4(0,0,0,1),u_r:new C.Cartesian4(1,1,1,0),u_a:new C.Cartesian4()}; EF.iz.appearance.uniforms=EF.u; } catch (e) { console.warn('motor izi',e); EF.iz=null; }
}
function izTick(dt){
  const id=F.P.id, ic=view.mode===1||view.mode===5, h=opt.q==='1'||!EGZOZ[id]||F.ground?0:smooth(7600,9000,F.alt)*smooth(90,150,F.v); EF.g+=(h-EF.g)*(1-Math.exp(-dt*.7)); if (h===0&&EF.g<.01) EF.g=0;
  if (!EF.g||ic) { if (EF.iz) EF.iz.show=false; return; } if (EF.izId!==id) izKur(id); const p=EF.iz; if (!p) return; p.show=true;
  const x=axes(F.lat,F.lon,F.hdg,F.gam,0), o=F.pos, u=EF.u, w=Math.max(1,F.eff||1), n=NIGHT.d, t=clamp((wrap(F.hdg-(EF.h??F.hdg)))/Math.max(dt,1e-3)/w,-.2,.2); EF.h=F.hdg; if (!F.paused) EF.eg+=(t/Math.max(F.v,60)/2-EF.eg)*(1-Math.exp(-dt*1.2));
  const ust=view.mode===3&&F.model&&F.model.minimumPixelSize||0, cam=scene.camera, bk=ust?clamp(ust*2*C.Cartesian3.distance(cam.positionWC,o)*Math.tan(cam.frustum.fovy/2)/(scene.canvas.clientHeight||1)/Math.hypot(F.P.len,F.P.span),1,60):1;   // kuşbakışında uçak büyütülür; iz de aynı oranda
  p.modelMatrix=new C.Matrix4(x.f[0]*bk,-x.r[0]*bk,x.u[0]*bk,o.x, x.f[1]*bk,-x.r[1]*bk,x.u[1]*bk,o.y, x.f[2]*bk,-x.r[2]*bk,x.u[2]*bk,o.z, 0,0,0,1); u.u_a.z=bk;
  u.u_e.x=clamp(EF.eg,-5e-5,5e-5); u.u_e.z=-Math.sin(F.roll); u.u_e.w=Math.cos(F.roll);   // dönüşte iz uçağın çizdiği yaya oturur
  const b=EF_RENK(n), k=lerp(1,.10,smooth(.45,.95,n)); u.u_r.x=b[0]*k; u.u_r.y=b[1]*k; u.u_r.z=b[2]*k; u.u_r.w=EF.g*lerp(.82,.5,n); u.u_a.x=F.dist%16384; u.u_a.y=w>4?.25:1;
}
const EF_GB=n=>smooth(.02,.3,n)*(1-smooth(.6,.95,n)), EF_RENK=n=>{ const g=EF_GB(n); return [1,lerp(1,.80,g),lerp(1,.64,g)]; };   // gün batımı payı; bulutların rengi
/* teker dumanı */
const DUMAN_N=11; let dumanC=null; function dumanDoku(){
  if (dumanC) return dumanC; const c=dumanC=document.createElement('canvas'); c.width=c.height=128; const g=c.getContext('2d'); let s=7; const r=()=>(s=(s*16807)%2147483647)/2147483647;
  for (let i=0;i<60;i++) { const a=r()*6.283, u=Math.sqrt(r())*30, q=18+r()*15, x=64+Math.cos(a)*u, y=64+Math.sin(a)*u, k=g.createRadialGradient(x,y,0,x,y,q); k.addColorStop(0,'rgba(255,255,255,.11)'); k.addColorStop(1,'rgba(255,255,255,0)'); g.fillStyle=k; g.fillRect(x-q,y-q,2*q,2*q); } return c;
}
function efDegme(sink){   // step() içinden: tekerler yere değdi
  if (opt.q==='1'||F.P.heli||F.P.floats||F.v<18) return; EF.t=0; EF.gu=clamp(.55+Math.max(0,sink)*.13,.5,1)*clamp(F.v/65,.45,1)*(F.belly?1.2:1); EF.pf=[];
}
function dumanTick(dt){
  if (EF.t>4) { if (EF.du&&EF.du.show) EF.du.show=false; return; } if (F.paused||!F.pos) return; const w=dt*Math.min(4,Math.max(1,F.eff||1)), b=F.b, x=F.ax, bo=clamp(F.P.len/38,.32,1.35);
  if (!EF.du) { EF.du=scene.primitives.add(new C.BillboardCollection({scene})); for (let i=0;i<DUMAN_N*2;i++) EF.du.add({image:dumanDoku(),sizeInMeters:true,width:1,height:1,show:false,rotation:i*2.4}); } EF.du.show=true;
  const t0=EF.t; EF.t+=w; const o=[F.pos.x,F.pos.y,F.pos.z], tx=b.tx||clamp(F.P.len*.14,.7,2), tz=b.tz||0, n=NIGHT.d, r=EF_RENK(n), k=lerp(1,.22,smooth(.4,.95,n));
  for (let i=0;i<DUMAN_N;i++) { const dg=i*.036; if (dg<t0||dg>=EF.t) { if (!(i===0&&t0===0)) continue; } for (const y of [0,1]) EF.pf[i*2+y]={p:x.mix(x.mix(o,1,x.r,y?tx:-tx,x.u,-b.ground),1,x.f,tz),v:F.v*(.20-.012*i),yas:0,s:EF.gu*(1-i/DUMAN_N*.55),U:x.U,f:x.f}; }
  for (let i=0;i<DUMAN_N*2;i++) { const q=EF.pf[i], e=EF.du.get(i); if (!q||q.yas>2.6) { if (e.show) e.show=false; continue; } q.yas+=w; const a=q.yas, s=bo*(2.2+8.6*(1-Math.exp(-a*1.6))); q.v*=Math.exp(-w*1.8); q.p=[0,1,2].map(j=>q.p[j]+q.f[j]*q.v*w+q.U[j]*w*.55*bo);
    e.position=c3([0,1,2].map(j=>q.p[j]+q.U[j]*s*.26)); e.width=e.height=s; const c=(F.belly?.55:.93)*k; e.color=new C.Color(r[0]*c,r[1]*c,r[2]*c,q.s*.8*smooth(0,.07,a)*(1-smooth(.35,2.6,a))); e.show=true; }
}
/* gövde yansıması: ufuk, gökyüzü ve güneş rengi gün zamanından, yer rengi uçağın altındaki haritadan */
let yerC=null; function yerRenk(){
  if (!mImg.complete||!mImg.width) return; const g=yerC||(yerC=Object.assign(document.createElement('canvas'),{width:1,height:1}).getContext('2d',{willReadFrequently:true})), w=mImg.width, h=mImg.height; g.drawImage(mImg,clamp((F.lon/(2*Math.PI)+.5)*w-1.5,0,w-3),clamp((.5-F.lat/Math.PI)*h-1.5,0,h-3),3,3,0,0,1,1);
  const d=g.getImageData(0,0,1,1).data, l=[0,1,2].map(i=>Math.pow(d[i]/255,2.2)*1.15+.012), s=.55*smooth(800,11000,F.alt-F.gs); EF.hedef=l.map((v,i)=>lerp(v,[.26,.34,.45][i],s));   // yüksekte arada pus var
}
function yansimaTick(dt){
  const m=F.model; if (!m||!m._gercek||!m._boya||!m.show) return; if ((EF.yt-=dt)<0) { EF.yt=.7; try { yerRenk(); } catch {} } const e=1-Math.exp(-dt*1.2); EF.yer=EF.yer.map((v,i)=>v+(EF.hedef[i]-v)*e);
  const n=NIGHT.d, g=EF_GB(n), L=scene.light.direction, c=scene.camera, D=a=>-(L.x*a.x+L.y*a.y+L.z*a.z), S=(k,v)=>m._boya.setUniform(k,new C.Cartesian3(...v)), K=(a,b)=>a.map((v,i)=>lerp(v,b[i],g));
  S('u_yr',K(EF.yer,EF.yer.map((v,i)=>v*[.75,.55,.5][i]))); S('u_uf',K([.72,.82,.92],[.86,.47,.27])); S('u_tp',K([.20,.38,.72],[.13,.20,.42])); S('u_gy',[D(c.rightWC),D(c.upWC),-D(c.directionWC)]); S('u_gr',K([.50,.48,.42],[1.9,.72,.22]).map(v=>v*(1-smooth(.6,.95,n))));
}
/* hareketli kanatlar: flap, slat, kanatçık, hız freni, irtifa ve istikamet dümeni. Yalnız görünüm; uçuş hesabını değiştirmez */
function kanatTick(dt){
  const m=F.model, P=F.P; if (!m||!m._boya||!UCAK[P.id]||!UCAK[P.id].har) return; const agl=F.alt-F.gs-F.b.ground, vr=P.vr; let k=F.kn;
  if (!k) { const y=F.ground?.3:0; k=F.kn={fl:y,sl:y?1:0,ai:0,sp:0,el:0,ru:0,kalk:F.ground,r:F.roll,p:F.pit,h:F.hdg,v:F.v,a:0,yt:0}; }
  if (!F.paused&&dt>0) {
    const w=Math.min(8,Math.max(1,F.eff||1)), T=dt*Math.max(1,F.eff||1), x=F.auto?0:clamp(input.x+input.kx+input.tx,-1,1), y=F.auto?0:clamp(input.y+input.ky+input.ty,-1,1), git=(a,b,h)=>a+clamp(b-a,-h*dt*w,h*dt*w), yum=(a,b,h)=>a+(b-a)*(1-Math.exp(-dt*h));
    const dr=(F.roll-k.r)/T, dp=(F.pit-k.p)/T, dh=wrap(F.hdg-k.h)/T; k.a=yum(k.a,(F.v-k.v)/T,2); k.r=F.roll; k.p=F.pit; k.h=F.hdg; k.v=F.v; k.yt=F.ground&&F.landed?k.yt+T:0;
    if (F.ground&&!F.landed) k.kalk=true; else if (F.landed||F.v>vr*1.45||agl>1200) k.kalk=false;
    const in_=!k.kalk&&!F.ground&&(F.phase==='final'||(F.tk&&F.gc>0));   // iniş hazırlığı: teker açıldı ya da son yaklaşma
    const fl=F.ground?(F.landed?(F.v>14?1:0):.3):k.kalk?.3:in_?(F.v<vr*1.3||agl<250?1:F.v<vr*1.7?.6:.3):0;
    k.fl=git(k.fl,fl,.11); k.sl=git(k.sl,fl>0||k.fl>.06?1:0,.22);
    const fren=F.ground?(F.landed&&F.v>14&&k.yt>.35?1:0):P.id==='planor'&&in_&&agl<400?.6:!in_&&agl>500&&F.vs<-2&&k.a<-.55&&(F.auto||F.thr<.12)?.42:0; k.sp=git(k.sp,fren,F.ground?1.3:.5);
    k.ai=yum(k.ai,F.ground?-x*.5:clamp(-dr*6-x*.45,-1,1),7);   // + sola yatış
    k.el=yum(k.el,F.ground?(F.rot?.75:F.landed?0:y*.6):clamp(dp*9+y*.4+(F.flare?.25:0)-k.fl*.08,-1,1),6);   // + burun yukarı
    k.ru=yum(k.ru,F.ground?clamp(dh*2.2,-1,1):clamp(dr*1.2,-.35,.35),5);   // + sağa
    if (F.ok) { k.fl=F.ok.fl/3; k.sp=0; k.ai=yum(k.ai,-F.ok.x,1); k.el=yum(k.el,F.ok.y,1); k.ru=yum(k.ru,F.ok.ped,1); }
  }
  const b=m._boya; b.setUniform('u_h',new C.Cartesian4(k.fl,k.sl,k.el,k.ru)); b.setUniform('u_j',new C.Cartesian4(k.ai,k.sp,clamp((Math.abs(k.ai)-.25)*Math.sign(k.ai)*.8*(Math.abs(k.ai)>.25?1:0),-.6,.6),F.tk?1-smooth(0,.24,F.gp):0));   // son: teker kapakları, 1 kapalı
}
function efTick(dt){ if (EF.F!==F) { EF.F=F; EF.g=0; EF.eg=0; EF.h=undefined; EF.t=9; EF.yt=0; if (EF.du) EF.du.show=false; } izTick(dt); dumanTick(dt); yansimaTick(dt); kanatTick(dt); }
function efSil(){ EF.F=null; EF.g=0; EF.t=9; if (EF.iz) EF.iz.show=false; if (EF.du) EF.du.show=false; }

