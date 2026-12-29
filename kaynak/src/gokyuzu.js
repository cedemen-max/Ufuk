/* ---------- gerçek gece gökyüzü ----------
   Yıldızlar ve takımyıldız çizgileri veri/gok.json'dan (araclar/gokyuzu/yaz.py), gezegenler, ay ve ayın evresi hesapla bulunur; hepsi o günün ve o yerin gökyüzüdür.
   Tek çizim: samanyolu, yıldızlar, gezegenler, ay ve kutup ışığı aynı tampondadır; opt.gok '2' iken çizgiler ve adlar da çizilir. scene.skyBox yerine geçer, yani arazi, kabin ve kokpit önünü kapatır.
   Kutup ışığı oyunun canlandırmasıdır: gücü tarihe göre değişir, gerçek uyarılara bağlı değildir. */
const GOK_VERI=/*GOK*/null;
const GOK={o:null,uz:undefined,g:0,sn:4,t:0,p:null,ms:0,u:null,ax:null,kut:0,yaz:null,hata:0};
const gokVek=(ra,de)=>[Math.cos(de)*Math.cos(ra),Math.cos(de)*Math.sin(ra),Math.sin(de)], gokX=(e,a)=>[e[0],Math.cos(a)*e[1]-Math.sin(a)*e[2],Math.sin(a)*e[1]+Math.cos(a)*e[2]], gokZ=(v,a)=>[Math.cos(a)*v[0]-Math.sin(a)*v[1],Math.sin(a)*v[0]+Math.cos(a)*v[1],v[2]], gokBir=v=>{ const n=Math.hypot(...v); return v.map(q=>q/n); };
const GOK_EPS=23.43928*Math.PI/180;
/* JPL yaklaşık yörüngeler (1800-2050): a, e, eğim, ortalama boylam, günberi, düğüm ve yüzyıllık değişimleri */
const GOK_YOR=[[.38709927,.00000037,.20563593,.00001906,7.00497902,-.00594749,252.2503235,149472.67411175,77.45779628,.16047689,48.33076593,-.12534081],[.72333566,.0000039,.00677672,-.00004107,3.39467605,-.0007889,181.9790995,58517.81538729,131.60246718,.00268329,76.67984255,-.27769418],[1.00000261,.00000562,.01671123,-.00004392,-.00001531,-.01294668,100.46457166,35999.37244981,102.93768193,.32327364,0,0],[1.52371034,.00001847,.0933941,.00007882,1.84969142,-.00813131,-4.55343205,19140.30268499,-23.94362959,.44441088,49.55953891,-.29257343],[5.202887,-.00011607,.04838624,-.00013253,1.30439695,-.00183714,34.39644051,3034.74612775,14.72847983,.21252668,100.47390909,.20469106],[9.53667594,-.0012506,.05386179,-.00050991,2.48599187,.00193609,49.95424423,1222.49362201,92.59887831,-.41897216,113.66242448,-.28867794]];
function gokYor(i,T){ const q=GOK_YOR[i], [a,e,I,L,w,O]=[0,2,4,6,8,10].map(j=>q[j]+q[j+1]*T), M=wrap((L-w)*D2R); let E=M; for (let k=0;k<8;k++) E-=(E-e*Math.sin(E)-M)/(1-e*Math.cos(E)); const p=[a*(Math.cos(E)-e),a*Math.sqrt(1-e*e)*Math.sin(E),0]; return gokZ(gokX(gokZ(p,(w-O)*D2R),I*D2R),O*D2R); }
/* o anda gezegenler, ay ve güneş: ekvator ekseninde (J2000) birim yönler; m parlaklık */
function gokCisim(ms){
  const n=ms/864e5-10957.5, T=n/36525, D=gokYor(2,T), P=[0,1,3,4,5].map((i,j)=>{ let v=gokYor(i,T), r=Math.hypot(...v), d=v.map((q,k)=>q-D[k]), R=Math.hypot(...d); v=gokYor(i,T-R*.0057755/36525); d=v.map((q,k)=>q-D[k]); const f=Math.acos(clamp((r*r+R*R-D[0]**2-D[1]**2)/(2*r*R),-1,1))*R2D; return {v:gokX(gokBir(d),GOK_EPS),m:[-.42,-4.4,-1.52,-9.4,-8.7][j]+5*Math.log10(r*R)+[.038*f-.000273*f*f+2e-6*f**3,.0009*f+.000239*f*f-6.5e-7*f**3,.016*f,0,0][j]}; });
  const s=Math.sin, L=(218.3164477+481267.88123421*T)*D2R, Dl=(297.8501921+445267.1114034*T)*D2R, M=(357.5291092+35999.0502909*T)*D2R, m=(134.9633964+477198.8675055*T)*D2R, F0=(93.272095+483202.0175233*T)*D2R;
  const lo=L+(6.288774*s(m)+1.274027*s(2*Dl-m)+.658314*s(2*Dl)+.213618*s(2*m)-.185116*s(M)-.114332*s(2*F0)+.058793*s(2*Dl-2*m)+.057066*s(2*Dl-M-m)+.053322*s(2*Dl+m)+.045758*s(2*Dl-M)-.040923*s(M-m)-.03472*s(Dl)-.030383*s(M+m)+.015327*s(2*Dl-2*F0)-1.39697*T)*D2R, la=(5.128122*s(F0)+.280602*s(m+F0)+.277693*s(m-F0)+.173237*s(2*Dl-F0)+.055413*s(2*Dl-m+F0)+.046271*s(2*Dl-m-F0)+.032573*s(2*Dl+F0)+.017198*s(2*m+F0))*D2R;
  return {P,ay:gokX(gokVek(lo,la),GOK_EPS),gn:gokX(gokBir(D.map(q=>-q)),GOK_EPS)};
}
/* J2000 ekvatorundan yeryüzüne: devinim ve dünyanın dönüşü. Sütun sırasında 9 sayı */
function gokDon(ms){ const T=(ms/864e5-10957.5)/36525, S=D2R/3600, z=(2306.2181*T+.30188*T*T)*S, Z=(2306.2181*T+1.09468*T*T)*S, t=(2004.3109*T-.42665*T*T)*S, g=gmst(ms), f=v=>{ v=gokZ(v,z); v=[Math.cos(t)*v[0]-Math.sin(t)*v[2],v[1],Math.sin(t)*v[0]+Math.cos(t)*v[2]]; return gokZ(v,Z-g); }; return [...f([1,0,0]),...f([0,1,0]),...f([0,0,1])]; }
const gokUy=(m,v)=>[0,1,2].map(i=>m[i]*v[0]+m[i+3]*v[1]+m[i+6]*v[2]);
/* gökyüzünün saati: "Şu an" gerçek an; akşam ve gecede bugünün o yerdeki akşamı ve gece yarısı */
function gokMs(p){ const m=opt.tod; if (m==='simdi') return F?(F.ms0===undefined?Date.now():F.ms0+F.t*1e3):Date.now(); const g=Math.floor(Date.now()/864e5)*864e5; return g+((m==='aksam'?18:m==='safak'?6.5:24.2)-p.lon*R2D/15)*36e5; }

const GOK_VS=`
in vec3 a_d; in vec4 a_k; in vec3 a_c;
uniform mat3 u_m; uniform vec4 u_p[5]; uniform vec3 u_ay; uniform vec3 u_gn; uniform vec4 u_a; uniform vec3 u_ku; uniform vec3 u_up; uniform vec4 u_kt;
out vec2 v_q; out vec4 v_c; flat out float v_t; flat out vec3 v_l;
vec4 yer(vec3 e){ vec4 q=czm_projection*vec4(e,1.); return vec4(q.xy,0.,q.w); }
void main(){
  float t=a_k.z, ss=u_a.y; v_t=t; v_q=a_k.xy; v_l=vec3(0.); vec3 d=a_d; float mg=a_k.w; vec4 son=vec4(2.,2.,0.,1.);
  if(t==3.||(t==6.&&a_k.w>=0.)){ vec4 p=a_k.w>4.5?vec4(u_ay,-4.):u_p[int(a_k.w)]; d=p.xyz; mg=p.w; }
  if(t==5.){                                                 // kutup ışığı: kutba dik uzanan dalgalı perdeler, km
    float s=a_k.x, h=a_k.y, k=a_k.w, tt=u_a.x*.035; vec3 dg=normalize(cross(u_up,u_ku)), ku=cross(dg,u_up); ku=dot(ku,u_ku)<0.?-ku:ku;
    float x=s*1500., y=u_kt.x+k*130.+60.*sin(x*.0042+k*2.1+tt)+26.*sin(x*.013-tt*1.7+k)+9.*sin(x*.041+tt*3.), z=105.+k*8.+h*(120.+55.*sin(x*.006+tt+k*1.7)), dr=(x*x+y*y)/12742.;
    d=dg*x+ku*y+u_up*(z-dr-u_kt.y); float R=length(d); vec3 e=czm_viewRotation*(d/R); if(-e.z>.02) son=yer(e);
    v_q=vec2(x*.02+k*7.,h); v_c=vec4(1.,1.,1.,u_kt.z*smoothstep(1.,.55,abs(s))*smoothstep(-.02,.1,dot(d/R,u_up)+u_a.w)*(1.-k*.22)); gl_Position=son; return; }
  vec3 w=u_m*(t==4.?u_ay:d); float ey=dot(w,u_up)+u_a.w, uf=smoothstep(0.,t==2.?.35:.16,ey); vec2 px=2./czm_viewport.zw;
  if(t==4.){                                                 // ay: gerçek evresi, gerçek yönü; iki buçuk kat büyük
    vec3 r=normalize(cross(vec3(0.,0.,1.),u_ay)), u=cross(u_ay,r); vec3 e=czm_viewRotation*(u_m*normalize(u_ay+(r*a_k.x+u*a_k.y)*.0112*4.)); if(-e.z>.02) son=yer(e);
    v_q=a_k.xy*4.; v_l=vec3(dot(u_gn,r),dot(u_gn,u),dot(u_gn,u_ay)); v_c=vec4(mix(vec3(1.,.72,.45),vec3(1.),smoothstep(0.,.3,ey)),smoothstep(-.02,.05,ey)*smoothstep(.0,.25,u_a.z)); gl_Position=son; return; }
  vec3 e=czm_viewRotation*w;
  if(t==1.){
    vec3 f=czm_viewRotation*(u_m*a_c); if(-e.z>.05&&-f.z>.05){ vec4 A=yer(e),B=yer(f); vec2 y=normalize((B.xy/B.w-A.xy/A.w)/px+1e-5), bo=vec2(-y.y,y.x); vec4 q=mix(A,B,a_k.x*.86+.07); q.xy+=bo*a_k.y*ss*1.1*px*q.w; son=q; }
    float ey2=dot(u_m*a_c,u_up)+u_a.w; v_c=vec4(.42,.62,.95,.34*smoothstep(.75,1.,u_a.z)*smoothstep(0.,.16,mix(ey,ey2,a_k.x))); gl_Position=son; return; }
  if(-e.z>.02) son=yer(e);
  if(t==2.){ v_c=vec4(a_c,a_k.w*uf*smoothstep(.85,1.,u_a.z)); gl_Position=son; return; }
  if(t==6.){ son.xy+=a_k.xy*ss*px*son.w; v_q=a_c.xy; v_c=vec4(a_k.w>=0.?vec3(1.,.86,.62):vec3(.62,.78,1.),.85*smoothstep(.75,1.,u_a.z)*smoothstep(.02,.16,ey)); gl_Position=son; return; }
  float g=clamp((5.9-mg)/7.4,0.,1.3), si=mix(-4.5,5.6,smoothstep(.12,1.,u_a.z)), par=smoothstep(-.1,.9,si-mg);                 // alacakaranlıkta önce parlak olanlar çıkar
  float gz=t==3.?1.:1.-u_kt.w*.38*(1.-smoothstep(.05,.7,ey))*(.5+.5*sin(u_a.x*(5.+4.*fract(a_d.x*917.))+a_d.y*4000.));
  son.xy+=a_k.xy*ss*(1.7+5.6*g*g+(t==3.?1.2:0.))*px*son.w; v_c=vec4(a_c,par*uf*gz*(.48+1.5*g)); gl_Position=son;
}`;
const GOK_FS=`
in vec2 v_q; in vec4 v_c; flat in float v_t; flat in vec3 v_l; uniform sampler2D u_yz; uniform vec4 u_a;
float hs(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
float gr(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hs(i),hs(i+vec2(1.,0.)),f.x),mix(hs(i+vec2(0.,1.)),hs(i+vec2(1.,1.)),f.x),f.y); }
void main(){
  vec3 c=v_c.rgb; float a=v_c.a; if(a<.002) discard;
  if(v_t==0.||v_t==3.){ float r=length(v_q); if(r>1.) discard; a*=smoothstep(1.,.0,r); a+=v_c.a*smoothstep(.5,.0,r)*.7; c=mix(c,vec3(1.),smoothstep(.45,0.,r)*.5); }
  else if(v_t==4.){ float r=length(v_q); float isi=.5-.5*v_l.z; if(r<1.){ float z=sqrt(1.-r*r), l=dot(vec3(v_q,-z),v_l), le=.62+.38*smoothstep(.25,.6,gr(v_q*2.3+3.1)*.6+gr(v_q*5.+9.)*.4); c*=(le*smoothstep(-.03,.35,l)+.03)*vec3(.9,.88,.82)*smoothstep(1.,.93,r); } else { c*=vec3(.55,.65,.85)*.22*isi*pow(max(0.,1.-(r-1.)/3.),3.); } }
  else if(v_t==5.){ float h=v_q.y, n=.35+.65*gr(vec2(v_q.x*6.,u_a.x*.25))*gr(vec2(v_q.x*1.3-u_a.x*.05,3.))*1.6; a*=n*smoothstep(0.,.06,h)*pow(1.-h,1.7); c=mix(vec3(.16,1.,.48),vec3(.55,.22,.75),smoothstep(.25,.8,h)); }
  else if(v_t==6.) a*=texture(u_yz,v_q).r;
  out_FragColor=vec4(c*a,1.);
}`;

function gokTampon(cx){
  const V=[], I=[], coz=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer, dort=(d,k,c)=>{ const n=V.length/10; for (const [x,y] of [[-1,-1],[1,-1],[1,1],[-1,1]]) { const K=k(x,y); V.push(...(typeof d==='function'?d(x,y):d),...K,...(typeof c==='function'?c(x,y):c)); } I.push(n,n+1,n+2,n,n+2,n+3); };
  /* samanyolu: galaksi düzlemi boyunca yumuşak kuşak */
  const kz=gokVek(192.8595*D2R,27.1283*D2R), kx=gokVek(266.405*D2R,-28.9362*D2R), ky=[kz[1]*kx[2]-kz[2]*kx[1],kz[2]*kx[0]-kz[0]*kx[2],kz[0]*kx[1]-kz[1]*kx[0]], N=181, B=17, gurul=(x,y)=>{ const h=(i,j)=>{ const q=Math.sin(((i%60)+60)%60*12.99+j*78.23)*43758.5; return q-Math.floor(q); }, i=Math.floor(x), j=Math.floor(y), a=x-i, b=y-j, s=q=>q*q*(3-2*q); return lerp(lerp(h(i,j),h(i+1,j),s(a)),lerp(h(i,j+1),h(i+1,j+1),s(a)),s(b)); };
  for (let i=0;i<N;i++) for (let j=0;j<B;j++) { const l=i*2-180, b=(j/(B-1)*2-1)*24, L=l*D2R, b1=b*D2R, m=Math.exp(-((l/55)**2)), g=.55*gurul(l/6,b/5)+.45*gurul(l/3+20,b/2.5+9); let q=(.45+.75*m)*Math.exp(-((b/(6.5+5*m))**2))*(.55+.9*g); q*=1-.75*Math.exp(-(((b-1.5-3*gurul(l/9,3))/2.6)**2))*smooth(100,40,Math.abs(l-25)); if (j===0||j===B-1) q=0; V.push(...[0,1,2].map(k=>Math.cos(b1)*(Math.cos(L)*kx[k]+Math.sin(L)*ky[k])+Math.sin(b1)*kz[k]),0,0,2,.17*q,lerp(.72,1,m),lerp(.8,.9,m),lerp(1,.78,m)); if (i&&j) { const n=i*B+j; I.push(n-B-1,n-B,n,n-B-1,n,n-1); } }
  const y=new DataView(coz(GOK_VERI.y)); for (let o=0;o<y.byteLength;o+=6) { const d=gokVek(y.getUint16(o,true)/65536*2*Math.PI,y.getInt16(o+2,true)/32767*Math.PI/2), m=y.getUint8(o+4)/30-2, b=y.getUint8(o+5)/100-.4, s=clamp((b+.2)/1.8,0,1), c=s<.35?[lerp(.62,1,s/.35),lerp(.76,1,s/.35),1]:[1,lerp(1,.66,(s-.35)/.65),lerp(1,.38,(s-.35)/.65)]; dort(d,(x,z)=>[x,z,0,m],c); }
  [[.85,.8,.75],[1,.98,.9],[1,.52,.32],[1,.9,.74],[1,.86,.6]].forEach((c,i)=>dort([0,0,0],(x,z)=>[x,z,3,i],c)); dort([0,0,0],(x,z)=>[x,z,4,0],[1,1,1]);
  if (opt.q!=='1') for (let k=0;k<3;k++) for (let i=0;i<120;i++) dort([0,0,0],(x,z)=>[((i+(x+1)/2)/120)*2-1,(z+1)/2,5,k],[0,0,0]);
  const az=I.length, c=new DataView(coz(GOK_VERI.c)), nk=(o)=>gokVek(c.getUint16(o,true)/65536*2*Math.PI,c.getInt16(o+2,true)/32767*Math.PI/2); for (let o=0;o<c.byteLength;o+=8) dort(nk(o),(x,z)=>[(x+1)/2,z,1,0],nk(o+4));
  const iv=I.length; return {V,I,az,iv};
}
/* adlar tek dokuda: 512×1024, yarım satır yüksekliği 14 */
const GOK_GEZ={tr:['Merkür','Venüs','Mars','Jüpiter','Satürn','Ay'],en:['Mercury','Venus','Mars','Jupiter','Saturn','Moon'],nl:['Mercurius','Venus','Mars','Jupiter','Saturnus','Maan']};
function gokYazi(cx,T){
  const L=rehDil(), li=L==='tr'?0:L==='en'?1:2, k=document.createElement('canvas'), g=k.getContext('2d'); k.width=512; k.height=1024; g.fillStyle='#000'; g.fillRect(0,0,512,1024); g.fillStyle='#fff'; g.font='600 25px Barlow, system-ui, sans-serif'; g.textBaseline='middle'; let x=4,y=20;
  const ad=(s,d,i)=>{ const w=Math.ceil(g.measureText(s).width)+6; if (x+w>508) { x=4; y+=38; } g.fillText(s,x+3,y); const n=T.V.length/10, u0=x/512,u1=(x+w)/512,v0=1-(y+18)/1024,v1=1-(y-18)/1024; for (const [a,b] of [[0,0],[1,0],[1,1],[0,1]]) T.V.push(...d,(a-.5)*w*.52+(i>=0?0:0),(b-.5)*18.7*1.0+(i>=0?-15:0),6,i,a?u1:u0,b?v1:v0,0); T.I.push(n,n+1,n+2,n,n+2,n+3); x+=w+6; };
  for (const t of GOK_VERI.t) ad(t[3+li],gokVek(t[1]*D2R,t[2]*D2R),-1); GOK_GEZ[L].forEach((s,i)=>ad(s,[0,0,0],i));
  return new C.Texture({context:cx,source:k,sampler:new C.Sampler({minificationFilter:C.TextureMinificationFilter.LINEAR,magnificationFilter:C.TextureMagnificationFilter.LINEAR})});
}
function gokKur(){
  const cx=scene.context, T=gokTampon(cx), tx=gokYazi(cx,T), D=C.ComponentDatatype, vb=C.Buffer.createVertexBuffer({context:cx,typedArray:new Float32Array(T.V),usage:C.BufferUsage.STATIC_DRAW}), ib=C.Buffer.createIndexBuffer({context:cx,typedArray:new Uint16Array(T.I),usage:C.BufferUsage.STATIC_DRAW,indexDatatype:C.IndexDatatype.UNSIGNED_SHORT}), at=(index,n,o)=>({index,vertexBuffer:vb,componentsPerAttribute:n,componentDatatype:D.FLOAT,offsetInBytes:o,strideInBytes:40});
  const va=new C.VertexArray({context:cx,attributes:[at(0,3,0),at(1,4,12),at(2,3,28)],indexBuffer:ib}), sh=C.ShaderProgram.fromCache({context:cx,vertexShaderSource:new C.ShaderSource({sources:[GOK_VS]}),fragmentShaderSource:new C.ShaderSource({sources:[GOK_FS]}),attributeLocations:{a_d:0,a_k:1,a_c:2}});
  const BF=C.BlendFunction, BE=C.BlendEquation, rs=C.RenderState.fromCache({depthTest:{enabled:false},depthMask:false,cull:{enabled:false},blending:{enabled:true,equationRgb:BE.ADD,equationAlpha:BE.ADD,functionSourceRgb:BF.ONE,functionSourceAlpha:BF.ZERO,functionDestinationRgb:BF.ONE,functionDestinationAlpha:BF.ONE}});
  const v3=()=>new C.Cartesian3(), u=GOK.u={m:new C.Matrix3(),p:Array.from({length:5},()=>new C.Cartesian4()),ay:v3(),gn:v3(),a:new C.Cartesian4(),ku:v3(),up:v3(),kt:new C.Cartesian4()};
  const cmd=new C.DrawCommand({vertexArray:va,shaderProgram:sh,renderState:rs,primitiveType:C.PrimitiveType.TRIANGLES,pass:C.Pass.ENVIRONMENT,count:T.az,owner:GOK,uniformMap:{u_m:()=>u.m,u_p:()=>u.p,u_ay:()=>u.ay,u_gn:()=>u.gn,u_a:()=>u.a,u_ku:()=>u.ku,u_up:()=>u.up,u_kt:()=>u.kt,u_yz:()=>tx}});
  let bitti=false; return {show:true,q:opt.q==='1',dil:rehDil(),bas:T.az,hep:T.I.length,cmd,update(fs){ if (bitti||!this.show||!fs.passes.render) return undefined; gokUni(fs); cmd.count=opt.gok==='2'?this.hep:this.bas; return cmd; },isDestroyed:()=>bitti,destroy(){ if (bitti) return; bitti=true; va.destroy(); sh.destroy(); tx.destroy(); }};
}
/* her karede: dünyanın dönüşü ve kameranın yeri */
function gokUni(fs){
  const u=GOK.u, cam=fs.camera.positionWC, h=C.Cartesian3.magnitude(cam), p=GOK.p; C.Cartesian3.normalize(cam,u.up); C.Matrix3.fromArray(gokDon(gokMs(p)),0,u.m);
  u.a.x=AZHAREKET.matches?0:performance.now()/1000%5000; u.a.y=fs.pixelRatio||1; u.a.z=GOK.g; u.a.w=Math.sqrt(Math.max(0,1-(6371e3/Math.max(h,6371e3))**2)); u.kt.y=Math.max(0,h-6371e3)/1e3; u.kt.w=AZHAREKET.matches?0:1;
}
/* yarım saniyede bir (nightTick): gökyüzü ne kadar görünür, gezegenler, kutup ışığı, güneş diski */
function gokTick(p,d){
  if (GOK.hata||!live||!GOK_VERI||!C||!C.DrawCommand) return; const g=smooth(.3,.97,d)*(1-HV.gok); GOK.g=g; GOK.p={lat:p.lat,lon:p.lon};
  if (g<.01) { if (GOK.o) GOK.o.show=false; } else {
    try { if (GOK.o&&(GOK.o.dil!==rehDil()||GOK.o.q!==(opt.q==='1'))) { if (scene.skyBox===GOK.o) scene.skyBox=GOK.uz; GOK.o.destroy(); GOK.o=null; } if (!GOK.o) GOK.o=gokKur(); } catch (e) { GOK.hata=1; console.warn('gokyuzu',e); return; }
    if (scene.skyBox!==GOK.o) { GOK.uz=scene.skyBox; scene.skyBox=GOK.o; } GOK.o.show=true;
    const ms=gokMs(p), u=GOK.u, S=gokCisim(ms); GOK.c=S; GOK.ms=ms; S.P.forEach((q,i)=>C.Cartesian4.fromElements(...q.v,q.m,u.p[i])); C.Cartesian3.fromElements(...S.ay,u.ay); C.Cartesian3.fromElements(...S.gn,u.gn);
    /* kutup ışığı: manyetik kutba göre 67. enlemin kuşağı; gücü günden güne değişir */
    const ax=axes(p.lat,p.lon,0,0,0), ku=[80.7*D2R,-72.7*D2R], K=[Math.cos(ku[0])*Math.cos(ku[1]),Math.cos(ku[0])*Math.sin(ku[1]),Math.sin(ku[0])], sn=dot3(ax.U,K), kz=sn<0?-1:1, ml=Math.asin(Math.abs(sn))*R2D, gn=Math.sin(Math.floor(ms/864e5)*12.9898)*43758.5453, gu=.55+.45*(gn-Math.floor(gn)); GOK.kut=opt.q==='1'?0:gu*smooth(54,61,ml)*smooth(88,80,ml)*smooth(.8,1,g);
    const t=K.map((q,i)=>(q-ax.U[i]*sn)*kz); C.Cartesian3.fromElements(...gokBir(t),u.ku); u.kt.x=(67-ml)*111; u.kt.z=GOK.kut*.9;
  }
  /* güneş diski: yalnız doğarken ve batarken; gündüz seçiminde güneş gerçek yerinde değildir */
  const gd=d>.02&&d<.97&&HV.gok<.6; if (gd&&!scene.sun) scene.sun=new C.Sun(); if (scene.sun) { if (gd) scene.sunBloom=false; scene.sun.show=gd; }
}
/* uzay istasyonu kendi gökyüzünü kullanır */
function gokBirak(){ if (GOK.o&&scene.skyBox===GOK.o) scene.skyBox=GOK.uz; if (scene.sun) scene.sun.show=false; scene.sunBloom=true; }

/* ---------- rehber: gökyüzünde görünenler ---------- */
const GOK_SOZ={
  Ori:[84,0,95,['Belindeki yan yana üç parlak yıldızdan hemen tanınır. Sol omzundaki kırmızı Betelgeuse dev bir yıldızdır, güneşin yerinde olsa Mars’a kadar uzanırdı.','You can spot it by the three bright stars in its belt. Red Betelgeuse on its shoulder is so big that, in place of our Sun, it would reach out to about Mars.','Je herkent hem aan de drie heldere sterren op een rij. De rode ster Betelgeuze is zo groot dat hij op de plek van de zon ongeveer tot Mars zou reiken.']],
  UMa:[183,55,90,['Yedi parlak yıldızı kepçeye benzer. Kepçenin ucundaki iki yıldızı birleştirip uzatırsan Kutup Yıldızı’nı bulursun.','Its seven bright stars look like a ladle. Follow the two stars at the edge of the bowl and you will find the North Star.','De zeven helderste sterren vormen een steelpan. Trek een lijn door de laatste twee sterren van de pan en je vindt de Poolster.']],
  UMi:[230,77,60,['Kuyruğunun ucundaki yıldız Kutup Yıldızı’dır. Gece boyunca neredeyse yerinden kıpırdamaz ve hep kuzeyi gösterir.','The star at the end of its tail is the North Star. It hardly moves all night and always shows where north is.','De ster aan het eind van de staart is de Poolster. Die beweegt de hele nacht bijna niet en wijst altijd het noorden aan.']],
  Cas:[14,61,82,['Beş yıldızı gökyüzünde bir W harfi çizer.','Its five stars draw the letter W in the sky.','De vijf sterren vormen de letter W aan de hemel.']],
  Cyg:[308,42,84,['Kanatlarını açmış, samanyolu boyunca uçan bir kuğuya benzer. Kuyruğundaki parlak yıldız Deneb’dir.','It looks like a swan flying along the Milky Way. The bright star in its tail is Deneb.','Het lijkt op een zwaan die langs de Melkweg vliegt. De heldere ster in de staart is Deneb.']],
  Lyr:[281,37,72,['Küçüktür ama gökyüzünün en parlak yıldızlarından Vega buradadır. Işığı bize yirmi beş yılda ulaşır.','It is small, but it holds Vega, one of the brightest stars in the sky. Its light takes about twenty-five years to reach us.','Het is klein, maar hier staat Wega, een van de helderste sterren. Het licht doet er ongeveer vijfentwintig jaar over om ons te bereiken.']],
  Leo:[160,16,82,['Başı ters çevrilmiş bir soru işaretine benzer. Altındaki parlak yıldız Regulus’tur.','Its head looks like a backwards question mark. The bright star below it is Regulus.','De kop lijkt op een omgekeerd vraagteken. De heldere ster eronder is Regulus.']],
  Sco:[253,-32,90,['Kıvrık kuyruğuyla gerçekten akrebe benzer. Kalbindeki kırmızı yıldızın adı Antares’tir.','With its curved tail it really looks like a scorpion. The red star at its heart is Antares.','Met zijn kromme staart lijkt hij echt op een schorpioen. De rode ster in het hart heet Antares.']],
  Tau:[66,18,85,['Boğanın gözü turuncu Aldebaran’dır. Yanındaki küçük yıldız kümesine Ülker denir.','The bull’s eye is orange Aldebaran. The little cluster of stars nearby is called the Pleiades.','Het oog van de stier is de oranje ster Aldebaran. Het groepje sterren ernaast heet de Plejaden, of het Zevengesternte.']],
  Gem:[107,24,78,['Yan yana duran iki parlak yıldız, ikizlerin başlarıdır: Castor ve Pollux.','The two bright stars side by side are the twins’ heads: Castor and Pollux.','De twee heldere sterren naast elkaar zijn de hoofden van de tweeling: Castor en Pollux.']],
  Cru:[187,-60,92,['Gökyüzünün en küçük takımyıldızıdır. Güney yarımkürede denizciler yönlerini onunla bulurdu.','It is the smallest constellation of all. Sailors in the southern hemisphere used it to find their way.','Het is het kleinste sterrenbeeld. Zeelieden op het zuidelijk halfrond vonden er de weg mee.']],
  CMa:[104,-21,84,['İçindeki Akyıldız, gece gökyüzünün en parlak yıldızıdır.','It holds Sirius, the brightest star in the night sky.','Hierin staat Sirius, de helderste ster aan de nachthemel.']],
  Peg:[352,20,74,['Dört yıldızı gökyüzünde kocaman bir kare çizer.','Four of its stars draw a huge square in the sky.','Vier sterren vormen samen een groot vierkant.']],
  Sgr:[285,-28,80,['Samanyolu’nun merkezi bu yöndedir. Yıldızları bir çaydanlığa da benzer.','The centre of the Milky Way lies in this direction. Its stars also look like a teapot.','In deze richting ligt het midden van de Melkweg. De sterren lijken ook op een theepot.']],
  Aql:[296,6,72,['Parlak yıldızı Altair, bize en yakın yıldızlardandır. Işığı on yedi yılda gelir.','Its bright star Altair is one of our near neighbours. Its light takes about seventeen years to get here.','De heldere ster Altair staat vrij dicht bij ons. Het licht is zeventien jaar onderweg.']],
  Boo:[216,28,70,['Uçurtmaya benzer. Turuncu yıldızı Arkturus, kuzey gökyüzünün en parlak yıldızıdır.','It looks like a kite. Its orange star Arcturus is the brightest in the northern sky.','Het lijkt op een vlieger. De oranje ster Arcturus is de helderste van de noordelijke hemel.']],
};
const GOK_GSOZ=[['Güneşe en yakın gezegendir, bu yüzden ancak gün batımından sonra ya da gün doğmadan önce kısa süre görünür.','It is the planet closest to the Sun, so you only see it briefly after sunset or before sunrise.','Het is de planeet het dichtst bij de zon, dus je ziet hem maar even na zonsondergang of voor zonsopkomst.'],['Aydan sonra gecenin en parlak cismidir. Halk arasında Çoban Yıldızı denir ama yıldız değil, gezegendir.','After the Moon it is the brightest object in the night. People call it the evening star, but it is a planet.','Na de maan is dit het helderste aan de nachthemel. Mensen noemen het de avondster, maar het is een planeet.'],['Kırmızı rengi toprağındaki pastan gelir.','Its red colour comes from rust in the soil.','De rode kleur komt van roest in de bodem.'],['Güneş sisteminin en büyük gezegenidir. Dürbünle bakınca yanında dört uydusu görülür.','It is the largest planet in the solar system. With binoculars you can see four of its moons.','Het is de grootste planeet van ons zonnestelsel. Met een verrekijker zie je vier manen.'],['Halkalı gezegendir. Halkaları görmek için küçük bir teleskop yeter.','This is the planet with the rings. A small telescope is enough to see them.','Dit is de planeet met de ringen. Met een kleine telescoop kun je ze zien.']];
const GOK_EVRE={tr:['yeni ay','hilal','ilk dördün','şişkin ay','dolunay','şişkin ay','son dördün','hilal'],en:['a new moon','a waxing crescent','a half moon','a waxing gibbous moon','a full moon','a waning gibbous moon','a half moon','a waning crescent'],nl:['nieuwe maan','een wassende maansikkel','halve maan','een wassende maan','volle maan','een afnemende maan','halve maan','een afnemende maansikkel']};
/* ayın evresi: 0 yeni ay, .5 dolunay */
function gokEvre(S){ const e=v=>{ const q=gokX(v,-GOK_EPS); return Math.atan2(q[1],q[0]); }; const f=((e(S.ay)-e(S.gn))/(2*Math.PI)+2)%1; return f; }
const GOK_YON={tr:{alt:'Yukarıda',sag:'Sağımızda, gökyüzünde',sol:'Solumuzda, gökyüzünde',on:'İlerimizde, gökyüzünde'},en:{alt:'High above us',sag:'In the sky on our right',sol:'In the sky on our left',on:'In the sky ahead of us'},nl:{alt:'Hoog boven ons',sag:'Rechts van ons aan de hemel',sol:'Links van ons aan de hemel',on:'Voor ons aan de hemel'}};
const gokGorunur=()=>!!GOK.o&&GOK.o.show&&GOK.g>.85&&HV.ic<30&&!!F&&!F.ground;
/* şu an iyi görünen gök cisimleri, en iyisi önde; pencereden bakan yolcu yalnız kendi yanını duyar */
function gokBul(hepsi){
  if (!gokGorunur()) return []; const L=rehDil(), li=L==='tr'?0:L==='en'?1:2, M=gokDon(gokMs(F)), S=GOK.c||gokCisim(gokMs(F)), ax=axes(F.lat,F.lon,F.hdg,0,0), R=[], yolcu=F.yol&&view.mode===2;
  const ekle=(q,v,o,ad,soz)=>{ if (!hepsi&&REH.soy.has('gok'+q)) return; const w=gokUy(M,v), al=Math.asin(dot3(w,ax.U))*R2D, r=Math.atan2(dot3(w,ax.r),dot3(w,ax.f))*R2D, a=Math.abs(r); if (al<9) return; const yer=al>62?'alt':a<30?'on':r>0?'sag':'sol'; if (al<=62&&a>125) return; if (yolcu&&(yer==='on'||yer==='alt'||(F.yol.s>0?'sol':'sag')!==yer)) return; R.push({o:{q:'gok'+q},d:1e9,yer,s:o-(al>50?14:0)-(a>100?10:0),gok:{bas:`${GOK_YON[L][yer]} ${ad}.`,ek:soz}}); };
  for (const k in GOK_SOZ) { const [ra,de,o,s]=GOK_SOZ[k], t=GOK_VERI.t.find(q=>q[0]===k)[3+li]; ekle(k,gokVek(ra*D2R,de*D2R),o,L==='tr'?t+' takımyıldızı var':L==='en'?'is the constellation '+t:'staat het sterrenbeeld '+t,s[li]); }
  S.P.forEach((q,i)=>{ if (q.m<1.6) ekle('G'+i,q.v,[70,97,92,95,88][i],(L==='tr'?GOK_GEZ.tr[i]+' var':L==='en'?'is '+GOK_GEZ.en[i]:'staat '+GOK_GEZ.nl[i]),GOK_GSOZ[i][li]); });
  const f=gokEvre(S), e=Math.round(f*8)%8; if (f>.04&&f<.96) ekle('ay',S.ay,93,L==='tr'?'Ay var':L==='en'?'is the Moon':'staat de maan',L==='tr'?(e===0?'İnce bir hilal.':`Bu gece ${GOK_EVRE.tr[e]}.`)+' Oyunda da gerçek evresiyle görünüyor.':L==='en'?`Tonight it is ${GOK_EVRE.en[e===0?(f<.5?1:7):e]}, just as in the real sky.`:`Vannacht is het ${GOK_EVRE.nl[e===0?(f<.5?1:7):e]}, net als in het echt.`);
  if (GOK.kut>.35&&(hepsi||!REH.soy.has('gokkut'))) { const u=GOK.u.ku, r=Math.atan2(dot3([u.x,u.y,u.z],ax.r),dot3([u.x,u.y,u.z],ax.f))*R2D, yer=u&&GOK.u.kt.x<150?'alt':Math.abs(r)<30?'on':r>0?'sag':'sol'; if (Math.abs(r)<125||yer==='alt') R.push({o:{q:'gokkut'},d:1e9,yer,s:120,gok:{bas:`${GOK_YON[L][yer]} ${['kutup ışıkları var','are the northern lights','zie je het poollicht'][li]}.`.replace('northern',F.lat<0?'southern':'northern'),ek:['Güneşten gelen parçacıklar havaya çarpınca gökyüzü yeşil ve mor parlar.','Particles from the Sun hit the air high above and make it glow green and purple.','Deeltjes van de zon botsen op de lucht hoog boven ons, die dan groen en paars gaat gloeien.'][li]}}); }
  return R.sort((a,b)=>b.s-a.s);
}
