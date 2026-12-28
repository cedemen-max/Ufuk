/* ---------- gerçek uçak modelleri ve CinAir boyası ----------
   Modeller u/<id>.glb: FlightGear, FGMEMBERS ve Flightradar24 fr24-3d-models, GPLv2. Köşe özelliği _ZONE: bölge, gölge. */
const UCAK=/*META*/{};
for (const P of PLANES) { const m=UCAK[P.id]; if (m) { P.len=m.len; P.span=P.heli?10.2:m.span; } }
const GLB={}, TABAN={kargo:'#b4bcc4',savas:'#a7abb1'};
function glbGet(id){ if (!UCAK[id]) return Promise.reject(new Error('model yok')); return GLB[id]||(GLB[id]=fetch('u/'+id+(window.LOCAL_TILES?'.json':'.glb')).then(r=>{ if (!r.ok) throw new Error('model '+r.status); return window.LOCAL_TILES?r.json():r.arrayBuffer().then(a=>new Uint8Array(a)); }).then(a=>GLB[id].veri=a).catch(e=>{ delete GLB[id]; throw e; })); }
const renkler=P=>{ const l=LIV[boyaAnahtar(P)]||[], L=marka(); return [l[0]||(!HY.on&&TABAN[P.id])||L.govde,l[1]||L.kuyruk]; };
const parlak=h=>{ const c=hex(h); return .2126*c[0]+.7152*c[1]+.0722*c[2]; };
function logoCiz(g,parts,bb,col,x,y,w,h){ const s=Math.min(w/(bb[2]-bb[0]),h/(bb[3]-bb[1])); g.save(); g.translate(x+(w-s*(bb[2]-bb[0]))/2,y+(h-s*(bb[3]-bb[1]))/2); g.scale(s,s); g.translate(-bb[0],-bb[1]); for (const [d,k] of parts) { const b=k.endsWith('+'), p=new Path2D(d); g.fillStyle=g.strokeStyle=col[k.replace('+','')]; g.fill(p,b?'nonzero':'evenodd'); if (b) { g.lineWidth=3.4; g.lineJoin='round'; g.stroke(p); } } g.restore(); }
const logoSvg=(parts,b,col)=>`<svg viewBox="${b[0]} ${b[1]} ${b[2]-b[0]} ${b[3]-b[1]}" aria-hidden="true">`+parts.map(([d,k])=>`<path d="${d}" fill="${col[k.replace('+','')]}" fill-rule="${k.endsWith('+')?'nonzero':'evenodd'}"/>`).join('')+'</svg>';
let decalC=null; function decal(body,tail){                   // sol üst: yazı (4:1), sol alt: kuyruk simgesi
  const L=marka(), c=decalC||(decalC=document.createElement('canvas')), W2=HY.on&&HY.tip==='yukle'?2048:1024, k=L.k, g0=c.getContext('2d',{willReadFrequently:true}); c.width=W2; c.height=W2/2; const g=g0; g.clearRect(0,0,W2,W2/2);
  g.save(); g.scale(1/k,1); L.yazi(g,8*k,8,(W2-16)*k,W2/4-16,body); g.restore(); L.mark(g,8,W2/4+8,W2/4-16,W2/4-16,tail);
  const d=g.getImageData(0,0,W2,W2/2).data, o=new Uint8Array(d.length); for (let i=0;i<d.length;i+=4) { const a=d[i+3]/255; o[i]=d[i]*a; o[i+1]=d[i+1]*a; o[i+2]=d[i+2]*a; o[i+3]=d[i+3]; } return {typedArray:o,width:W2,height:W2/2};
}
/* hareketli yüzeyler: parça no _ZONE.z, menteşeler meta 'har' (araclar/ucak/hareketli.py). Sağ yan, sol yanın aynası */
const HAR_K={flap:'u_h.x',slat:'u_h.y',irtifa:'u_h.z',istikamet:'u_h.w',yatis:'u_j.x*y',fren:'u_j.y',yfren:'max(u_j.y,clamp(u_j.z*y,0.,1.))',
  elevon:'clamp(u_h.z*.7+u_j.x*y*.6,-1.,1.)',flaperon:'clamp(u_j.x*y*.8-u_h.x*.9,-1.2,1.)',stab:'clamp(u_h.z*.8+u_j.x*y*.25,-1.,1.)',
  kapak:'u_j.w',kapakA:'(1.-u_j.w)'};
function harVS(M){
  if (!M.har) return ''; const v=a=>`vec3(${a.map(n=>n.toFixed(4)).join(',')})`;
  return `float k=floor(vsInput.attributes.zone.z+.5); if(k>.5){ vec3 p=v_p, n=v_n, o=vec3(0.), e=vec3(1.,0.,0.), s=vec3(0.); float y=p.x<0.?-1.:1., a=0., t=0.;
${M.har.map(([n,sr,d,ky,kz,...m])=>`if(k==${n}.){ t=${HAR_K[sr]}; a=t*${(d*D2R).toFixed(4)}; o=${v(m.slice(0,3))}; e=${v(m.slice(3))};${ky||kz?` s=${v([0,ky,kz])}*(1.-(1.-t)*(1.-t));`:''}${sr==='istikamet'?' y=1.;':''} }`).join('\n')}
  p.x*=y; n.x*=y; p-=o; float c=cos(a), q=sin(a); p=p*c+cross(e,p)*q+e*dot(e,p)*(1.-c)+o+s; n=n*c+cross(e,n)*q+e*dot(e,n)*(1.-c); p.x*=y; n.x*=y; vsOutput.positionMC=p; v_n=n; v_h=1.; v_z.y=mix(v_z.y,max(v_z.y,205.),min(1.,abs(a)*3.)); }`;
}
function boyaShader(P,M){
  const V=C.UniformType, [b,t]=renkler(P), L=marka(), v3c=h=>{ const c=hex(h); return new C.Cartesian3(c[0],c[1],c[2]); }, y=M.yazi, l=M.logo, en=y[1]-y[0], U=(type,value)=>({type,value});
  const R=(M.fin&&M.fin[0])||(M.top_&&M.top_[1])||1;
  return new C.CustomShader({ lightingModel:C.LightingModel.PBR, uniforms:{
      u_b:U(V.VEC3,v3c(b)), u_t:U(V.VEC3,v3c(t)), u_gece:U(V.FLOAT,0), u_ic:U(V.FLOAT,0), u_or:U(V.VEC4,new C.Cartesian4()), u_ou:U(V.VEC4,new C.Cartesian4(0,0,0,-1)), u_oz:U(V.VEC4,new C.Cartesian4()), u_h:U(V.VEC4,new C.Cartesian4()), u_j:U(V.VEC4,new C.Cartesian4()), u_km:U(V.VEC4,new C.Cartesian4(1,1,1,1)), u_kb:U(V.VEC4,new C.Cartesian4()), u_yr:U(V.VEC3,new C.Cartesian3(.10,.11,.10)), u_uf:U(V.VEC3,new C.Cartesian3(.72,.82,.92)), u_tp:U(V.VEC3,new C.Cartesian3(.20,.38,.72)), u_gy:U(V.VEC3,new C.Cartesian3(0,1,0)), u_gr:U(V.VEC3,new C.Cartesian3()),   // yansıma: yer, ufuk, tepe, güneş yönü ve rengi (efekt.js)
      u_y:U(V.VEC4,new C.Cartesian4(y[1]-en*L.k*.82,y[1],y[2]-en/8*.18,en/8*.82)), u_l:U(V.VEC4,new C.Cartesian4(l[0],l[1],l[2],L.ayna?1:0)),
      u_s:U(V.VEC4,new C.Cartesian4(...(M.bant||[-1e3,0]),...(M.cizgi||[9,9]))), u_k:U(V.VEC4,new C.Cartesian4(Math.pow(M.norm||1,2.2),L.serit?-R*.46:99,R*.075,M.pen?1:0)),
      u_f:U(V.VEC3,new C.Cartesian3(...(M.fin||[1e3,-1e3,0]))), u_w:U(V.VEC3,new C.Cartesian3(...(M.uc||[1e3,1e3,1e3]))), u_d:U(V.SAMPLER_2D,new C.TextureUniform({...decal(b,t),repeat:false,minificationFilter:C.TextureMinificationFilter.LINEAR_MIPMAP_LINEAR,maximumAnisotropy:8})) },
    varyings:{v_z:C.VaryingType.VEC2,v_p:C.VaryingType.VEC3,v_n:C.VaryingType.VEC3,v_h:C.VaryingType.FLOAT},
    vertexShaderText:`void vertexMain(VertexInput vsInput, inout czm_modelVertexOutput vsOutput){ v_z=vsInput.attributes.zone.xy; v_p=vsInput.attributes.positionMC; v_n=vsInput.attributes.normalMC; v_h=0.; ${harVS(M)} }`,
    fragmentShaderText:`
float cizgi(float v,float ar,float gn){ float f=fract(v/ar), e=min(f,1.-f)*ar, aa=fwidth(v)*1.3+1e-4; return 1.-smoothstep(gn-aa,gn+aa,e); }
float hsh(float n){ return fract(sin(n)*43758.5453); }
vec4 dk(vec2 q){ vec4 c=texture(u_d,q); return vec4(pow(min(c.rgb/max(c.a,.004),vec3(1.)),vec3(2.2)),c.a); }
vec3 isaret(vec3 b, vec3 p){ float u=(p.z-u_l.x)/u_l.z+.5; if(p.x>0.&&u_l.w<.5) u=1.-u; float v=.5-(p.y-u_l.y)/u_l.z; if(u>0.&&u<1.&&v>0.&&v<1.){ vec4 a=dk(vec2(u*.25,.5+v*.5)); return mix(b,a.rgb,a.a); } return b; }
void fragmentMain(FragmentInput fsInput, inout czm_modelMaterial m){
  float z=floor(v_z.x+.5), ao=v_z.y/255.; vec3 c=m.diffuse, p=v_p; float l=dot(c,vec3(.2126,.7152,.0722)); vec3 nm=normalize(v_n); if(v_h>.5) m.normalEC=normalize(czm_normal*nm);
  if(u_ic>0.&&abs(dot(fsInput.attributes.positionEC,u_or.xyz)+u_or.w)<u_ic&&dot(fsInput.attributes.positionEC,u_ou.xyz)+u_ou.w<0.&&abs(dot(fsInput.attributes.positionEC,u_oz.xyz)+u_oz.w)<1.) discard;   // yolcu kabinindeyken gövde kabuğu çizilmez, kanat ve motorlar kalır
  float kes=1.; if(u_kb.x>.5){   // kazada kopan parça: yalnız u_km'de açık bölge çizilir, kırık kenar tırtıklı, içi karanlık (kaza.js)
    float ax=abs(p.x), ag=atan(p.y,p.x), jz=(sin(ag*3.+1.)*.12+(abs(fract(ag*1.3)-.5)-.25)*.35)*u_kb.z, jx=(sin(p.z/u_kb.z*1.7)*.1+(abs(fract(p.z/u_kb.z*.6)-.5)-.25)*.22)*u_kb.z, dx=ax-u_kb.z-jx, dz=p.z-u_kb.y-jz; bool kn=dx>0.&&p.z>u_kb.w;
    if((kn?(p.x>0.?u_km.z:u_km.w):dz>0.?u_km.x:u_km.y)<.5) discard;
    kes=u_km.x+u_km.y<1.5&&!kn?smoothstep(0.,u_kb.z*.8,abs(dz)):1.; if(u_km.z*u_km.w<.5&&p.z>u_kb.w) kes*=smoothstep(0.,u_kb.z*.6,abs(dx)+step(.5,p.x>0.?u_km.z:u_km.w)*step(.5,max(u_km.x,u_km.y))*9.);
    kes*=1.-clamp(u_kb.x-1.,0.,1.)*(.8+.2*sin(p.z*1.9/u_kb.z+sin(p.x*2.3/u_kb.z)*1.6)*sin(p.y*2.1/u_kb.z+p.z/u_kb.z));   // patlamanın isi
    if(!gl_FrontFacing){ m.diffuse=vec3(.035,.034,.033); m.specular=vec3(.02); m.roughness=.9; m.occlusion=.5; return; } }
  if(z==9.){ m.diffuse=vec3(0.); m.specular=vec3(0.); m.alpha*=mix(1.,.35,u_gece); m.occlusion=0.; return; }
  float d=clamp(l/u_k.x,0.,1.12); vec3 boya=u_b; float pr=.3, sp=.045;
  if(z==1.){
    float e=u_s.x-p.y*u_s.y, aa=fwidth(p.z-e)+1e-4, k=1.-smoothstep(-aa,aa,p.z-e); boya=mix(boya,u_t,k);
    float w=abs(u_y.x)*0.+u_k.z*1.3; float s2=smoothstep(-aa,aa,p.z-e-w)*(1.-smoothstep(-aa,aa,p.z-e-w*1.9)); if(u_s.x>-900.) boya=mix(boya,u_t,s2);
    if(p.y>u_s.z&&p.y<u_s.w&&abs(nm.x)>.2) boya=u_t;
    if(u_k.y<90.&&abs(nm.x)>.2){ float q=(p.y-u_k.y)/u_k.z; if(q>0.&&q<3.&&fract(q)<.8) boya=q<1.?vec3(.91,.48,.027):q<2.?vec3(.87,.21,.014):vec3(.686,.034,.024); }
    float u=p.x>0.?(u_y.y-p.z)/(u_y.y-u_y.x):(p.z-u_y.x)/(u_y.y-u_y.x), v=(u_y.z+u_y.w-p.y)/(2.*u_y.w);
    if(abs(nm.x)>.3&&u>0.&&u<1.&&v>0.&&v<1.){ vec4 a=dk(vec2(u,v*.5)); boya=mix(boya,a.rgb,a.a); }
      if(p.y>u_f.x&&p.z<u_f.y&&abs(p.x)<u_f.z) boya=isaret(u_t,p);
  } else if(z==2.) boya=isaret(u_t,p);
  else if(z==11.){ float x=abs(p.x), aa=fwidth(x)+1e-4; boya=mix(boya,u_t,max(smoothstep(-aa,aa,x-u_w.x),smoothstep(-aa,aa,x-u_w.y)*(1.-smoothstep(-aa,aa,x-u_w.z)))); }
  else if(z==3.) boya=u_t;
  float det=1.;
  if(z>=1.&&z<=3.){   /* sac birleşim çizgileri, panel tonu, karın kiri: yakından görünür, uzakta söner */
    float uz=1.-smoothstep(.012,.05,fwidth(p.z)), yan=step(.3,abs(nm.x));
    float l1=cizgi(p.z,.53,.0028)*.2, l2=cizgi(p.y+.17,1.04,.0028)*.13*yan, l3=cizgi(p.z+.21,2.12,.0045)*.12;
    float pn=hsh(floor(p.z/.53)*13.1+floor((p.y+.17)/1.04)*7.3+sign(p.x)*3.), uz2=1.-smoothstep(.06,.3,fwidth(p.z));
    det=(1.-(l1+l2+l3)*uz)*(.975+.05*pn*uz2)*mix(1.,.88,smoothstep(-.35,-.9,nm.y));
  } else if(z==4.){
    float uz=1.-smoothstep(.015,.06,fwidth(p.x)+fwidth(p.z));
    det=(1.-(cizgi(p.x,.95,.004)*.16+cizgi(p.z,.68,.0035)*.1)*uz)*(.975+.05*hsh(floor(p.x/.95)*5.+floor(p.z/.68)*11.)*uz);
  }
  if((z>=1.&&z<=3.)||z>=10.) { c=boya*d*det; pr=.22; sp=.05; m.specular=vec3(sp); m.roughness=mix(.7,pr,smoothstep(.05,.4,d)); }
  else if(z==4.) { c*=det; m.specular=vec3(.05); m.roughness=.36; }
  else if(z==5.) { m.specular=mix(vec3(.06),c,.8); c*=.35; m.roughness=.34; }
  else if(z==6.) { m.specular=vec3(.03); m.roughness=.8; }
  else if(z>=7.) { m.specular=vec3(.09); m.roughness=.06; }
  else { m.specular=vec3(.04); m.roughness=.5; }
  vec3 Nh=normalize(m.normalEC), Uh=normalize((czm_viewRotation*normalize(fsInput.attributes.positionWC)).xyz); float gok=smoothstep(-1.,1.,dot(Nh,Uh));
  c*=mix(.22,1.,kes); m.diffuse=c*mix(.42,1.,ao)*mix(.7,1.04,gok); m.specular*=mix(.3,1.,ao); m.occlusion=ao;
  vec3 E=normalize(-fsInput.attributes.positionEC), N=normalize(m.normalEC), up=normalize((czm_viewRotation*normalize(fsInput.attributes.positionWC)).xyz), r=reflect(-E,N);
  float F=pow(1.-clamp(dot(N,E),0.,1.),5.), sy=dot(r,up), par=(z>=7.&&z<9.)?1.:z==5.?.55:(z==0.||z==6.)?.12:.42; vec3 gk=mix(u_yr,mix(u_uf,u_tp,smoothstep(0.,.7,sy)),smoothstep(-.12,.06,sy)); float gs=max(dot(r,u_gy),0.), g4=gs*gs*gs*gs; gk+=u_gr*(g4*.35+pow(gs,40.)*1.4)*smoothstep(-.10,.05,sy);   // güneşin çevresi ve parlak izi
  m.emissive+=c*u_yr*max(-dot(N,up),0.)*.55*mix(.4,1.,ao)*(1.-.93*u_gece);   // yerden karına vuran renk
  m.emissive+=gk*(mix(.05,1.,F)*par)*mix(.35,1.,ao)*(1.-.93*u_gece)*.62;
  float pen=z==8.?1.:(z==1.&&u_k.w>.5&&l<.1&&abs(nm.x)>.6&&abs(nm.y)<.55&&p.z>u_s.x)?1.:0.; m.emissive+=vec3(1.,.66,.3)*pen*u_gece*.85;
}` });
}
async function gercekModel(P){                                // GLB hazırsa gerçek model, değilse hata
  const veri=GLB[P.id]&&GLB[P.id].veri; if (!veri) throw new Error('model hazır değil'); const M=UCAK[P.id], sh=boyaShader(P,M);
  const m=await C.Model.fromGltfAsync({url:veri,basePath:'ucak/'+P.id+'/',customShader:sh,allowPicking:false,incrementallyLoadTextures:false,backFaceCulling:true,imageBasedLighting:isikKur(),environmentMapOptions:CEVRESIZ}); m._boya=sh; m._gercek=1; return m;
}
/* seçim kartları: önceden işlenmiş katmanlar + seçilen renkler */
const KPX={}; async function kucukCiz(P){
  const cv=document.querySelector(`#planes [data-id=${P.id}] canvas`), W=288, H=160; if (!cv||!KUCUK[P.id]) return;
  let d=KPX[P.id]; if (!d) { const im=new Image(); im.src='data:image/webp;base64,'+KUCUK[P.id]; await im.decode(); const t=document.createElement('canvas'); t.width=W; t.height=H*3; const x=t.getContext('2d',{willReadFrequently:true}); x.drawImage(im,0,0); d=KPX[P.id]=x.getImageData(0,0,W,H*3).data; }
  const [b,t]=renkler(P).map(hex), g=cv.getContext('2d'), o=g.createImageData(W,H), n=W*H*4, L=kucukCiz.l||(kucukCiz.l=Float32Array.from({length:256},(_,i)=>{ const v=i/255; return v<=.04045?v/12.92:((v+.055)/1.055)**2.4; })), S=v=>255*(v<=.0031308?12.92*v:1.055*Math.min(1,v)**(1/2.4)-.055);
  for (let i=0;i<n;i+=4) { const a=d[i+2*n]; if (a<8) continue; const p=(d[i+n]/255)**2, q=(d[i+n+1]/255)**2, k=255/a; for (let c=0;c<3;c++) o.data[i+c]=Math.min(255,S(L[d[i+c]]+p*b[c]+q*t[c])*k); o.data[i+3]=a; }
  g.putImageData(o,0,0);
}
