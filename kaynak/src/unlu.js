/* ---------- ünlü yapılar: Ayasofya, Galata Kulesi, piramitler, Big Ben… ----------
   Modeller Blender ile araclar/yapi/yapi.py'de çizilir (CinAir'in kendi çizimi); ayak izleri OpenStreetMap'ten ölçülmüştür. Yerleri ve altlarının düzlenmesi app.js'deki UNY tablosundadır.
   Yaklaşınca u/y_<ad>.bin iner (yakın ve uzak hal birlikte), uzaklaşınca bellekten silinir. Aynı yerdeki harita binaları UNSIL daireleriyle kaldırılır (merkezi dairede olan bina çizilmez). */
const UNSIL={ayasofya:[[0,0,76]],sultanahmet:[[0,-26,74]],suleymaniye:[[1,-20,74]],galata:[[0,0,9]],kizkulesi:[[4,0,34]],anitkabir:[[0,0,50],[0,-115,95],[0,-190,30]],piramit:[[-165,208,60],[-255,208,40],[170,-146,60],[408.7,-533,40],[-357,64,20],[-358,116,20],[-358,175,20],[-478,-226,30]],kolezyum:[[0,0,96]],pisa:[[0,0,11],[78,30,56],[212,22,22]],tacmahal:[[0,0,72],[-139,0,34],[139,0,34]],ozgurluk:[[0,0,30]],empire:[[0,0,14]],burj:[[0,0,40]],bigben:[[-.5,145,12],[0,60,72],[0,0,62],[0,-70,66],[45,-121,16],[-52,110,26],[-37,-122,20]]};
/* ışık rengi (gece), ışığın yetiştiği yükseklik, görünme uzaklığı (km) */
const UN_IS={ayasofya:[1,.74,.42,60],sultanahmet:[1,.8,.52,60],suleymaniye:[1,.78,.48,66],galata:[1,.68,.34,56],kizkulesi:[1,.76,.42,26],anitkabir:[1,.84,.56,28],piramit:[1,.72,.4,150,.42],kolezyum:[1,.66,.3,44],pisa:[1,.84,.6,56],tacmahal:[.62,.7,.9,70,.3],ozgurluk:[.86,1,.86,96],empire:[.9,.92,1,1e3,.10,26],burj:[.75,.85,1,2e3,.10,34],bigben:[1,.82,.54,100]};
const UNLU={L:[],t:0,no:0};
/* "İstediğin yere git" ekranındaki hazır liste */
const UN_AD={ayasofya:['Ayasofya','İstanbul'],sultanahmet:['Sultanahmet Camii','İstanbul'],suleymaniye:['Süleymaniye Camii','İstanbul'],galata:['Galata Kulesi','İstanbul'],kizkulesi:['Kız Kulesi','İstanbul'],anitkabir:['Anıtkabir','Ankara'],piramit:['Giza Piramitleri','Mısır'],kolezyum:['Kolezyum','Roma, İtalya'],pisa:['Pisa Kulesi','İtalya'],tacmahal:['Tac Mahal','Hindistan'],bigben:['Big Ben','Londra, İngiltere'],ozgurluk:['Özgürlük Heykeli','New York, ABD'],empire:['Empire State Binası','New York, ABD'],burj:['Burj Khalifa','Dubai']};
const unYerler=()=>[...Object.keys(UN_AD).map(k=>({ad:UN_AD[k][0],alt:UN_AD[k][1],lat:UNY[k][0]*D2R,lon:UNY[k][1]*D2R})),{ad:'Eyfel Kulesi',alt:'Paris, Fransa',lat:EYFEL.la,lon:EYFEL.lo}];
const unKur=()=>{ UNLU.L=Object.keys(UNY).map(id=>({id,lat:UNY[id][0]*D2R,lon:UNY[id][1]*D2R,hdg:UNY[id][2]*D2R,h:UNY[id][3],is:UN_IS[id],s:0,D:null,M:null,kd:-1,dur:0})); };   // UNY app.js'de, sonra kurulur
const UN_FS=DZ_FS.slice(0,DZ_FS.indexOf('vec3 gvr'))+`vec3 rnk(float k){ return k<.5?vec3(.87,.85,.80):k<1.5?vec3(.68,.66,.61):k<2.5?vec3(.82,.70,.60):k<3.5?vec3(.78,.69,.56):k<4.5?vec3(.74,.64,.47):k<5.5?vec3(.82,.73,.56):k<6.5?vec3(.27,.29,.31):k<7.5?vec3(.66,.62,.55):k<8.5?vec3(.60,.40,.31):k<9.5?vec3(.52,.55,.58):k<10.5?vec3(.78,.67,.49):k<11.5?vec3(.93,.92,.89):k<12.5?vec3(.70,.43,.34):k<13.5?vec3(.4):vec3(.80,.09,.10); }
float ig(vec2 a,vec2 b,float w){ float t=clamp(dot(a,b)/dot(b,b),-.18,1.); return 1.-smoothstep(w,w+.02,length(a-b*t)); }
void fragmentMain(FragmentInput fsInput, inout czm_modelMaterial m){
  float z=floor(v_z.x+.5), ao=clamp(v_z.y/255.,0.,1.), k=floor(v_z.z+.5); vec2 t=v_t, fw=fwidth(t); float uz=max(fw.x,fw.y), r=.8, sp=.035, isk=1.; vec3 c=rnk(k), e=vec3(0.);
  float l1=gn(t*vec2(.30,.16)+k*7.), l2=gn(t*vec2(1.7,.35)+3.), l3=gn(t*3.1); float yk=1.-smoothstep(.25,.9,uz);
  if(z==40.) c*=.86+.20*l1+.08*l3*yk;
  else if(z==41.){ float sr=floor(t.y/.62), x=t.x+mod(sr,2.)*.7+h1(sr)*.5; float hc=h2(vec2(floor(x/1.4),sr)); float bz=k<.5||k==11.?.35:.8; c*=.86+.14*l1+(hc-.5)*.20*yk*bz; c=mix(c,c*.60,max(cz(t.y,.62,.018),cz(x,1.4,.015))*yk*.75*bz); }
  else if(z==42.){ c=k==1.?vec3(.47,.51,.53):k==8.?vec3(.56,.36,.28):vec3(.30,.33,.35); c*=.84+.26*l1; c=mix(c,vec3(.62,.66,.66),smoothstep(.5,.95,l2)*.35); c*=1.-.32*cz(t.x,1.1,.045)*(1.-smoothstep(.4,1.1,uz)); r=.55; sp=.05; }
  else if(z==43.){ c=vec3(.62,.33,.22)*(.8+.35*h2(floor(t/vec2(.3,.45)))*yk+.12*l1); c*=1.-.4*max(cz(t.x,.3,.03),cz(t.y,.45,.03))*yk; }
  else if(z==44.){ float q=max(cz(t.x,.55,.045),cz(t.y,.6,.045))*(1.-smoothstep(.12,.4,uz)); c=mix(vec3(.075,.095,.11),vec3(.34,.33,.30),q); r=.25; sp=.06; e=vec3(1.,.70,.36)*u_g*(.62-.5*q); isk=0.; }
  else if(z==45.){ if(k>.5){ c=vec3(.95,.66,.20); e=vec3(1.,.62,.22)*(.25+1.1*u_g); isk=0.; } else c=vec3(.80,.58,.20); r=.25; sp=.35; }
  else if(z==46.){                                                    // gökdelen cepheleri
    float kt1=3.9, kat, f, a, on; vec2 g; if(k>=3.){ kt1=k<3.5?3.7:7.4; g=vec2(1.35,kt1); c=k<3.5?vec3(.60,.65,.69):vec3(.70,.74,.77); } else { g=vec2(k<1.5?2.9:1.6,kt1); c=vec3(.71,.68,.62); }
    kat=floor(t.y/g.y); float x=t.x/g.x, yy=t.y/g.y-kat; float cs=k>=3.?1.-cz(t.x,g.x,.09):kt(fract(x),.24,.76,fw.x/g.x+.01), cy=k>=3.?kt(yy,.13,1.,fw.y/g.y+.01):kt(yy,.2,.72,fw.y/g.y+.01); float us=smoothstep(.35,1.1,uz/g.x*1.6);
    a=k>=3.?cs*cy:k<1.5?mix(cs*cy,cs*.52,smoothstep(.3,.9,fw.y/g.y)):cs*.85; a=mix(a,k>=3.?.62:.27,us); vec3 cm=k>=3.?mix(vec3(.33,.38,.42),vec3(.50,.55,.58),l1):vec3(.13,.16,.18); c=mix(c*(.88+.14*l1),cm,a); on=step(k>=3.?.62:.55,h2(vec2(floor(x*(k>=3.?.5:1.)),kat)));
    e=mix(vec3(1.,.72,.40),vec3(.92,.94,1.),h2(vec2(kat,floor(x))))*mix(cs*cy*on,.20,us)*u_g*.85; r=mix(.6,.16,a); sp=mix(.04,k>=3.?.14:.07,a); }
  else if(z==47.){ c=mix(vec3(.40,.60,.52),vec3(.52,.72,.64),l1); c=mix(c,vec3(.27,.42,.37),smoothstep(.45,.9,gn(t*vec2(1.9,.12)+5.))*.55); c=mix(c,vec3(.68,.82,.75),smoothstep(.6,.95,gn(t*vec2(2.6,.2)+11.))*.4); r=.7; }
  else if(z==48.){ float b=t.y/1.42, sr=floor(b); c*=.92+.12*l1+.18*(h2(vec2(floor(t.x/2.2+h1(sr)*3.),sr))-.5)*(1.-smoothstep(.3,1.4,uz)); c*=1.-.18*cz(t.y,1.42,.10)*(1.-smoothstep(.35,.9,fw.y)); c=mix(c,c*vec3(.93,.90,.86),smoothstep(.45,.85,gn(t*.045+9.))); r=.95; }
  else if(z==49.){                                                    // saat: yerin gerçek saati
    float R=length(t), a=atan(t.x,t.y); c=vec3(.93,.92,.86); float w=max(fw.x,.004), dk=abs(fract(a/6.28318*60.+.5)-.5)/60.*6.28318*R, st=abs(fract(a/6.28318*12.+.5)-.5)/12.*6.28318*R; float cg=max(kt(R,.90,.95,w)*(1.-smoothstep(.007,.007+w,dk)),kt(R,.62,.86,w)*(1.-smoothstep(.035,.035+w,st)));
    cg=max(cg,max(1.-smoothstep(.012,.012+w,abs(R-.6)),1.-smoothstep(.012,.012+w,abs(R-.88)))); float ya=u_s/12.*6.28318, da=fract(u_s)*6.28318; float ib=max(ig(t,vec2(sin(ya),cos(ya))*.52,.05),ig(t,vec2(sin(da),cos(da))*.84,.028)); c=mix(c,vec3(.10,.13,.20),clamp(cg*.85+ib,0.,1.)); c=mix(c,vec3(.72,.55,.2),smoothstep(.955,.965,R)); e=c*c*vec3(1.,.93,.74)*u_g*1.1; isk=0.; r=.4; }
  else if(z==50.){ c*=mix(.13,.30,smoothstep(0.,1.,l1)*.4); e=vec3(1.,.60,.26)*u_g*.42*(1.-smoothstep(0.,9.,t.y)*.6)*u_d; isk=0.; r=.95; sp=.01; }
  else if(z==51.){ c=c*.80*(.88+.2*l1); c*=1.-.22*max(cz(t.x,2.4,.03),cz(t.y,2.4,.03))*(1.-smoothstep(.2,.7,uz)); isk=.35; }
  else if(z==52.){ float w=max(fw.x,fw.y); vec2 q=abs(fract(t/vec2(.62,.62))-.5); if(w<.18&&q.x+q.y<.27) discard; c*=.86; }
  else if(z==53.){ c*=.92+.08*l1; vec2 q=fract(t/vec2(3.1,3.4)); float w=max(fw.x,.01)/3.; float cr=max(1.-kt(q.x,.05,.95,w),1.-kt(q.y,.05,.95,w)); c=mix(c,k==12.?vec3(.86,.80,.72):c*.66,cr*.5*(1.-smoothstep(.15,.5,uz))); c=mix(c,c*vec3(.74,.70,.66),smoothstep(.62,.8,gn(q*6.+floor(t.x/3.1)))*.35*(1.-smoothstep(.1,.35,uz))); r=.6; }
  else if(z==54.) c*=.9;
  else if(z==55.){                                                    // gotik duvar: dikey nervürler, ince uzun pencereler
    float x=fract(t.x/2.7)*2.7, kat=floor(t.y/6.2), y=t.y-kat*6.2; float w=fw.x+.02, us=smoothstep(.5,1.4,uz); float a=kt(x,.62,1.24,w)+kt(x,1.42,2.04,w); a*=kt(y,1.2,4.9-abs(abs(x-1.33)-.4)*1.3,fw.y+.02); a=mix(clamp(a,0.,1.),.26,us); c*=.86+.18*l1; c*=1.-.25*(1.-smoothstep(.16,.16+w,min(x,2.7-x)))*(1.-us); c*=1.-.22*cz(t.y,6.2,.16)*(1.-us); c=mix(c,vec3(.10,.115,.13),a*.74); float on=step(.5,h2(vec2(floor(t.x/2.7),kat+k))); e=vec3(1.,.72,.40)*a*on*u_g*.4; r=mix(.85,.3,a); }
  else if(z==56.){ c=vec3(.37,.38,.38)*(.8+.35*l1+.2*(h2(floor(t/vec2(.5,.4)))-.5)*yk); r=.5; sp=.05; }
  c*=c; ao=ao*ao*(3.-2.*ao); float fl=u_g*isk*u_i.w*mix(1.25,.45,smoothstep(0.,1.,v_k/u_y))*mix(.45,1.,ao); m.diffuse=c*mix(.36,1.,ao); m.occlusion=mix(.35,1.,ao); m.roughness=r; m.specular=vec3(sp); m.emissive=e*e*.9+c*u_i.rgb*u_i.rgb*fl; }`;
/* sıkıştırılmış dizilerden Cesium modeli: 0 yakın, 1 uzak hal */
async function unModel(y,kd){
  const S=y.D.s[kd], n=S.n, D={p:new Float32Array(n*3),n:new Int8Array(n*4),z:new Uint8Array(n*4),t:new Float32Array(n*2),i:Uint32Array.from(S.i)}; for (let i=0;i<n;i++) { for (let j=0;j<3;j++) { D.p[i*3+j]=S.p[i*3+j]*S.k; D.n[i*4+j]=S.nn[i*3+j]; D.z[i*4+j]=S.z[i*3+j]; } D.t[i*2]=S.t[i*2]*S.kt; D.t[i*2+1]=S.t[i*2+1]*S.kt; }
  const V=C.UniformType, Y=C.VaryingType, [r,g,b,H,w=.55]=y.is, sh=new C.CustomShader({lightingModel:C.LightingModel.PBR,uniforms:{u_g:{type:V.FLOAT,value:NIGHT.d},u_s:{type:V.FLOAT,value:0},u_y:{type:V.FLOAT,value:H},u_d:{type:V.FLOAT,value:y.id==='kolezyum'?1.5:y.id==='tacmahal'?.35:.6},u_i:{type:V.VEC4,value:new C.Cartesian4(r,g,b,w)}},varyings:{v_z:Y.VEC4,v_t:Y.VEC2,v_k:Y.FLOAT},vertexShaderText:`void vertexMain(VertexInput vsInput, inout czm_modelVertexOutput vsOutput){ v_z=vec4(vsInput.attributes.zone); v_t=vsInput.attributes.texCoord_0; v_k=vsInput.attributes.positionMC.y; }`,fragmentShaderText:UN_FS});
  const m=await C.Model.fromGltfAsync({url:dzGlb(D,4),basePath:`yapi/${y.id}${++UNLU.no}/`,customShader:sh,allowPicking:false,incrementallyLoadTextures:false,backFaceCulling:false,shadows:C.ShadowMode.DISABLED,imageBasedLighting:isikKur(),environmentMapOptions:CEVRESIZ}); m.modelMatrix=gemMat(y,0,0,y.h); return [{m,sh,k:'g'}];
}
const unSil=y=>{ dzAt(y.M); y.M=null; y.D=null; y.kd=-1; y.s=0; };
/* yerin gerçek saati (Londra yaz saati dahil); "Akşam" ve "Gece"de oyunun saati */
function unSaat(y){ const t=opt.tod; if (t==='gun') return 10.15; if (t==='aksam') return 6.4; if (t==='gece') return 11.8; try { const p=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/London',hour:'numeric',minute:'numeric',hourCycle:'h23'}).formatToParts(new Date(gokMs(y))), g=k=>+p.find(q=>q.type===k).value; return (g('hour')+g('minute')/60)%12; } catch { return 10.15; } }
function unluTick(dt,ac,agl){
  if ((UNLU.t-=dt)>0) return; UNLU.t=.5; if (!UNLU.L.length) unKur(); const v=F&&ac&&agl<9000&&!window.LOCAL_TILES&&(!F.uzay||F.kule||F.ray), n=NIGHT.d;
  for (const y of UNLU.L) {
    const g=(y.is[5]||(y.id==='piramit'?20:14))*1e3, d=v?dist(y,F):1e9; if (d>g*1.5) { if (y.s===2&&!y.yuk) unSil(y); else if (y.s===2) y.sil=1; continue; } y.sil=0;
    if (!y.s&&performance.now()>y.dur) { y.s=1; dzOku('y_'+y.id).then(L=>{ y.D=L[0]; y.s=2; }).catch(e=>{ console.warn('yapı',y.id,e.message); y.s=0; y.dur=performance.now()+2e4; }); }
    if (y.s!==2) continue; const u=Math.hypot(d,Math.max(0,F.alt-y.h)), yk=opt.q==='1'?700:DOKUNMA?1400:2600, kd=u<(y.kd===0?yk*1.25:yk)+y.D.R?0:1;
    if (kd!==y.kd&&!y.yuk) { y.yuk=1; const D=y.D; unModel(y,kd).then(async M=>{ if (y.D!==D) { M[0].m.destroy(); return; } scene.primitives.add(M[0].m); y.M2=M; await dzBekle(M); y.M2=null; if (y.D!==D) { dzAt(M); return; } dzAt(y.M); y.M=M; y.kd=kd; }).catch(e=>{ console.warn('yapı modeli',y.id,e.message); y.kd=kd; }).finally(()=>{ y.yuk=0; if (y.sil) unSil(y); }); }
    for (const M of [y.M,y.M2]) if (M) { const {m,sh}=M[0]; m.show=d<g; sh.setUniform('u_g',n); if (y.id==='bigben') sh.setUniform('u_s',unSaat(y)); ambient(m); }
  }
}
