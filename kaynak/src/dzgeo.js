/* ---------- gemi çizimleri: canlı denizdeki gemiler (deniz.js) ----------
   Modeller Blender ile araclar/gemi/gemi.py'de yapılır ve CinAir'in kendi tasarımıdır; şirket rengi ya da logosu yoktur. Her gemi gerçek boyuna ve enine uzatılır.
   Gemi ekseni: x sol, y yukarı (su hattı 0), z burun. u/gemiler.bin çevredekilerin orta ve uzak halini, u/g_<ad>.bin izlenen geminin tam halini taşır (gzip). */
const DZ_AD={kont:'Yük gemisi',dokme:'Yük gemisi',tanker:'Tanker',vapur:'Vapur',feribot:'Feribot',kruvaz:'Yolcu gemisi',hizli:'Deniz otobüsü',balik:'Balıkçı teknesi',yelken:'Yelkenli',yat:'Gezi teknesi',romork:'Römorkör',is:'Hizmet teknesi'};
const DZ_BOY={kont:220,dokme:120,tanker:140,vapur:55,feribot:110,kruvaz:250,hizli:38,balik:16,yelken:12,yat:14,romork:26,is:16}, DZ_KUT={vapur:.16,feribot:.18,hizli:.27,balik:.3,yelken:.28,yat:.29,romork:.36,is:.3};
const dzHash=s=>{ let h=7; for (const c of String(s)) h=h*31+c.charCodeAt(0)>>>0; return h; };
/* ITU gemi türü ve boydan çizim */
function dzTip(t,L,id){
  const h=dzHash(id); if (t>=60&&t<70) return L>=165?'kruvaz':L>=78?'feribot':L&&L<13?'yat':'vapur'; if (t>=40&&t<50) return L>=78?'feribot':'hizli'; if (t>=70&&t<80) return L>=150&&h%5<3?'kont':'dokme'; if (t>=80&&t<90) return 'tanker';
  if (t===30) return 'balik'; if (t===36) return 'yelken'; if (t===37) return 'yat'; if (t===31||t===32||t===52) return 'romork'; if (t>=33&&t<60) return L>=60?'dokme':'is'; return L>=60?'dokme':L>=26?'is':'yat';
}
/* ---- modeller ---- */
const DZM={G:null,T:new Map(),ist:null,dur:0}, dzMid=q=>q.tip+({kont:200,dokme:130,tanker:170,yat:30}[q.tip]<=q.L?'_b':'');
async function dzOku(ad){                             // başlık (JSON) ve diziler; yer 16, normal 8 bit
  const r=await fetch(`u/${ad}.bin`); if (!r.ok) throw new Error('gemi '+r.status); const b=await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(), n=new DataView(b).getUint32(0,true), H=JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,n))), o=4+n;
  return H.map(e=>({...e,s:e.s.map(([a,v,i,k,kt,x])=>({n:v,k,kt,p:new Int16Array(b,o+a,v*3),t:new Int16Array(b,o+a+v*6,v*2),nn:new Int8Array(b,o+a+v*10,v*3),z:new Uint8Array(b,o+a+v*13,v*3),i:v<65536?new Uint16Array(b,o+x,i):new Uint32Array(b,o+x,i)}))}));
}
/* çevredekilerin modelleri: bir kez iner; inmezse 20 sn sonra yeniden denenir */
function dzMod(){ if (DZM.G) return true; if (!DZM.ist&&performance.now()>DZM.dur) DZM.ist=dzOku('gemiler').then(L=>{ DZM.G=Object.fromEntries(L.map(e=>[e.ad,e])); DNZ.yeni=1; }).catch(e=>{ console.warn('gemi modeli',e.message); DZM.dur=performance.now()+2e4; }).finally(()=>DZM.ist=null); return false; }
/* izlenen geminin tam ayrıntılı hali; bellekte en çok iki tane kalır */
async function dzTam(id){ let m=DZM.T.get(id); if (!m) { m=(await dzOku('g_'+id))[0]; DZM.T.set(id,m); if (DZM.T.size>2) DZM.T.delete(DZM.T.keys().next().value); } return m; }
/* geminin çizilecek hali. ay: 2 tam, 1 orta, 0 uzak */
function dzCiz(q,ay=1){
  const id=dzMid(q), T=ay>1&&DZM.T.get(id), m=T||DZM.G[id], s=m.s[T?0:ay?0:1], kz=q.L/m.L, kx=q.B/m.B, ky=clamp(Math.sqrt(kz*kx),.4,2.5), h=dzHash(q.id), t=q.tip;
  const gv=t==='kont'||t==='dokme'||t==='tanker'?[0,1,2,3,4,5,0,2][h%8]:t==='romork'?[2,0,1][h%3]:t==='is'?[7,8,0][h%3]:t==='feribot'?[6,6,0][h%3]:t==='balik'?[6,8,9,3,10][h%5]:t==='yelken'||t==='yat'?[6,6,6,0,5][h%5]:6, vr=(h>>5)%8;
  return {m,s,k:[kx,ky,kz],rk:gv+16*vr,kop:[m.kop[0]*ky,m.kop[1]*kz],ust:m.ust*ky,I:m.I.map(([x,y,z,r,b])=>[x*kx,y*ky,z*kz,r,b])};
}
/* ---- boya: malzemeleri numarasına göre çizer (numaralar gemi.py'dekiyle aynı). v_t yüzeyde metre, v_z: malzeme, gölge, tohum, renk; v_k: geminin rastgele sayısı ---- */
const DZ_FS=`float h1(float n){ return fract(sin(n*12.9898)*43758.5453); } float h2(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float gn(vec2 p){ vec2 i=floor(p), f=fract(p); f*=f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1.,0.)),f.x),mix(h2(i+vec2(0.,1.)),h2(i+1.),f.x),f.y); }
float cz(float x,float a,float w){ float d=abs(fract(x/a+.5)-.5)*a; return (1.-smoothstep(w,w+max(fwidth(x),.001)*1.2,d))*min(1.,w*3./max(fwidth(x),.001)); }
float kt(float x,float a,float b,float w){ return smoothstep(a-w,a+w,x)-smoothstep(b-w,b+w,x); }
vec3 gvr(float k){ return k<.5?vec3(.10,.19,.33):k<1.5?vec3(.42,.13,.11):k<2.5?vec3(.10,.11,.12):k<3.5?vec3(.13,.31,.25):k<4.5?vec3(.16,.35,.50):k<5.5?vec3(.40,.44,.47):k<6.5?vec3(.90,.91,.91):k<7.5?vec3(.85,.34,.10):k<8.5?vec3(.10,.30,.55):k<9.5?vec3(.62,.16,.12):vec3(.20,.50,.55); }
vec3 vrg(float k){ return k<.5?vec3(.10,.30,.56):k<1.5?vec3(.82,.38,.12):k<2.5?vec3(.08,.45,.50):k<3.5?vec3(.16,.45,.30):k<4.5?vec3(.70,.14,.12):k<5.5?vec3(.90,.68,.16):k<6.5?vec3(.12,.20,.36):vec3(.55,.60,.64); }
vec3 kon(float r){ return r<.17?vec3(.55,.18,.13):r<.34?vec3(.15,.30,.50):r<.46?vec3(.72,.40,.14):r<.58?vec3(.18,.40,.32):r<.72?vec3(.60,.62,.63):r<.83?vec3(.80,.80,.78):r<.92?vec3(.38,.16,.22):vec3(.12,.42,.55); }
void fragmentMain(FragmentInput fsInput, inout czm_modelMaterial m){
  float z=floor(v_z.x+.5), ao=clamp(v_z.y/255.,0.,1.), sd=floor(v_z.z+.5), rk=floor(v_z.w+.5), gi=mod(rk,16.), vi=floor(rk/16.), kk=floor(v_k*100.+.5)*.01; vec2 t=v_t, fw=fwidth(t); vec3 c=vec3(.86,.87,.87), e=vec3(0.); float r=.55, sp=.04, kir=gn(t*vec2(.35,.12)+kk*9.);
  if(z==11.){ float w=fw.y; if(w>.55) discard; float g=max(.028,w*.5), b=min(abs(t.y-1.02),w>.2?9.:min(abs(t.y-.68),abs(t.y-.34))), d=abs(fract(t.x/1.6+.5)-.5)*1.6; if(b>g&&(d>max(.03,fw.x*.5)||w>.2)) discard; }
  else if(z==12.){ float w=max(fw.x,fw.y); vec2 q=vec2(t.x,fract(t.y)); if(w<.4){ if(abs(q.x-.5)<.43&&abs(q.x-(mod(floor(t.y),2.)<.5?q.y:1.-q.y))>.075&&min(q.y,1.-q.y)>.05) discard; } else if(h2(floor(gl_FragCoord.xy))>.55) discard; c=sd>.5&&h1(kk*7.)>.4?vec3(.80,.52,.13):vec3(.78,.79,.79); }
  else if(z==1.){
    vec3 b=gvr(gi); float y=t.y, s1=gn(vec2(t.x*1.7+kk*50.,y*.10)), s2=gn(vec2(t.x*.22,y*.3)+kk*30.), pl=max(cz(t.x,9.2,.03),cz(y,2.4,.025)); bool ak=gi>5.5&&gi<6.5; c=b*(.90+.16*s2); c=mix(c,c*.72,pl*.55);
    float ps=smoothstep(.62,1.,s1)*(ak?.18:.55)*smoothstep(-1.,4.,y+s2*5.); c=mix(c,vec3(.40,.21,.11),ps*(gi==2.||gi==0.?.38:.5)); c=mix(c,vec3(.55,.56,.54),smoothstep(.62,.9,gn(vec2(t.x*.5,y*2.2)+7.))*(ak?.0:.16)*(1.-smoothstep(1.5,5.,y)));
    vec3 dip=ak?vec3(.09,.16,.30):vec3(.42,.12,.09); float w=fw.y+.02; c=mix(mix(dip,vec3(.20,.24,.16),smoothstep(.5,-.4,y)*.6),c,smoothstep(.75-w,.75+w,y)); if(ak) c=mix(c,vrg(vi),kt(y,1.1,1.5,w)); c=mix(vec3(dot(c,vec3(.3,.55,.15))),c,.82); r=.42; sp=.05; }
  else if(z==27.){ c=gvr(gi); float y=t.y, w=fw.y+.01; c=mix(vec3(.08,.14,.26),c,smoothstep(.10-w,.10+w,y)); c=mix(c,gi>5.5&&gi<6.5?vrg(vi):vec3(.92),kt(y,.16,.26,w)); r=.18; sp=.06; }
  else if(z==2.){ c=gi<.5||gi==2.?vec3(.38,.17,.13):gi==3.||gi==4.?vec3(.17,.33,.27):gi==1.?vec3(.40,.42,.43):vec3(.36,.42,.42); c*=.82+.32*gn(t*.45+kk*20.); c=mix(c,vec3(.34,.24,.18),smoothstep(.62,1.,gn(t*vec2(1.7,1.1)+3.))*.35); c=mix(c,c*.75,max(cz(t.x,6.,.03),cz(t.y,3.,.03))*.5); r=.8; }
  else if(z==4.||z==25.||z==26.||z==5.||z==6.||z==7.){                       // pencereli duvarlar
    float w=fw.x+.012, h=fw.y+.012, a=0., hc=0.; vec3 ic=mix(vec3(.10,.14,.17),vec3(.36,.46,.53),smoothstep(.7,2.3,t.y));
    if(z==4.){ hc=floor(t.x/2.3); float f=(t.x/2.3-hc)*2.3; a=kt(f,.72,1.58,w)*kt(t.y,1.05,2.0,h)*step(.12,h1(hc+sd*17.+kk)); }
    else if(z==25.){ hc=floor(t.x/2.6); vec2 q=vec2((t.x/2.6-hc)*2.6-1.3,t.y-(sd==6.?.21:1.6)); float R=sd==6.?.1:.24; a=1.-smoothstep(R-w,R+w,length(q)); a=mix(a,.04,smoothstep(.25,.8,w)); }
    else if(z==26.){ float g=sd==7.?1.5:1.75; hc=floor(t.x/g); float f=(t.x/g-hc)*g; a=kt(f,.09,g-.09,w)*kt(t.y,.78,2.12,h); if(sd<7.&&t.y<.62) c=mix(c,vrg(vi),sd==1.||sd==4.?kt(t.y,.30,.52,h):0.); }
    else if(z==5.){ hc=floor(t.x/1.25); float f=(t.x/1.25-hc)*1.25; a=kt(f,.05,1.20,w)*kt(t.y,1.02,2.12,h); }
    else if(z==6.){ hc=floor(t.x/2.75); float f=(t.x/2.75-hc)*2.75, d=kt(f,.08,2.67,w); a=d*kt(t.y,.12,2.62,h); float cm=kt(t.y,.12,1.12,h), ka=smoothstep(.2,1.2,f)*(1.-smoothstep(1.7,2.7,f)); ic=mix(vec3(.24,.27,.29)*(.6+.8*ka)*(1.-.5*smoothstep(1.6,2.6,t.y)),vec3(.33,.45,.50),cm*.75); ic=mix(ic,vec3(.75),kt(t.y,1.08,1.16,h)); }
    else { a=1.; hc=floor(t.x/1.4); }
    ic*=.72+.5*h1(hc*5.3+sd*3.+kk); c*=.95+.07*kir; c=mix(c,vec3(.5,.36,.26),smoothstep(.72,.95,gn(vec2(t.x*1.1,t.y*.15)+kk*4.))*.10); float on=step(z==5.?.8:z==6.?.58:.42,h1(hc*3.7+sd*11.+kk*13.)); c=mix(c,ic,a); r=mix(.5,z==6.?.35:.12,a); sp=mix(.04,.07,a); e=mix(vec3(1.,.68,.36),vec3(1.,.86,.66),h1(hc+sd))*a*on*u_g*(z==6.?.34:.5); }
  else if(z==8.||z==9.||z==10.){                                       // konteynerler: her kutunun rengi ayrı
    vec3 id; float ol, w; if(z==8.){ float u=floor(t.x/6.1), ka=floor(t.y/2.6), iki=step(.35,h1(floor(u/2.)*3.1+ka*7.7+sd*1.3+kk)); id=vec3(iki>.5?floor(u/2.)*2.:u,ka,sd); float bx=iki>.5?12.2:6.1, x=mod(t.x,bx), y=mod(t.y,2.6); w=fw.x; ol=max(1.-kt(x,.07,bx-.07,fw.x+.02),1.-kt(y,.05,2.55,fw.y+.02)); float o=sin(t.x*22.4)*.5+.5; c=kon(h1(dot(id,vec3(1.7,9.1,23.3))+kk*5.)); c*=mix(.80+.30*o,.95,smoothstep(.06,.18,w)); }
    else if(z==10.){ float ro=floor(t.x/2.5), ka=floor(t.y/2.6); id=vec3(sd,ka,ro); c=kon(h1(dot(id,vec3(1.7,9.1,23.3))+kk*5.)); float x=mod(t.x,2.5), y=mod(t.y,2.6); ol=max(1.-kt(x,.07,2.43,fw.x+.02),1.-kt(y,.07,2.53,fw.y+.02)); c*=1.-.35*max(cz(x-.3,.62,.03),cz(x,1.25,.02)); }
    else { float u=floor(t.x/6.1), ro=floor(t.y/2.5), iki=step(.35,h1(floor(u/2.)*3.1+sd*7.7+ro*1.3+kk)); id=vec3(iki>.5?floor(u/2.)*2.:u,sd,ro); float bx=iki>.5?12.2:6.1, x=mod(t.x,bx), y=mod(t.y,2.5); ol=max(1.-kt(x,.09,bx-.09,fw.x+.02),1.-kt(y,.06,2.44,fw.y+.02)); c=kon(h1(dot(id,vec3(1.7,9.1,23.3))+kk*5.))*1.04; c*=mix(.88+.2*(sin(t.x*11.)*.5+.5),.98,smoothstep(.1,.3,fw.x)); }
    c*=.80+.34*gn(t*vec2(.5,.8)+id.xy*3.); c=mix(c,vec3(.32,.20,.14),smoothstep(.68,.95,gn(t*vec2(1.3,.4)+id.yz*5.))*.4); c=mix(c,vec3(.03),clamp(ol,0.,1.)*.8); c=mix(vec3(dot(c,vec3(.3,.55,.15))),c,.74)*.94; r=.6; }
  else if(z==13.){ vec3 b=vrg(vi), b2=vi==7.||vi==5.?vrg(6.):vec3(.90); float w=fw.y+.01; c=mix(b,b2,kt(t.y,.46,.66,w)); c=mix(c,vec3(.06,.065,.07),smoothstep(.86-w,.86+w,t.y+.03*kir)); r=.4; }
  else if(z==14.){ c=vec3(.88,.30,.07); r=.4; }
  else if(z==15.){ float pt=floor(t.y/.16); c=mix(vec3(.50,.37,.24),vec3(.62,.49,.34),h1(pt+floor(t.x/3.+h1(pt)*3.)*7.)); c*=1.-.35*cz(t.y,.16,.012); c*=.9+.15*kir; r=.75; }
  else if(z==16.) { c=vec3(.50,.53,.55)*(.86+.2*kir); r=.5; } else if(z==17.) c=vec3(.84,.60,.14); else if(z==18.) { c=vec3(.07,.075,.08); r=.7; }
  else if(z==19.){ c=gi==3.||gi==1.?vec3(.23,.40,.33):gi==0.||gi==5.?vec3(.50,.52,.53):vec3(.44,.21,.16); c*=.88+.22*gn(t*.6+sd*5.); c*=1.-.30*cz(t.x,1.5,.06); c=mix(c,vec3(.33,.20,.13),smoothstep(.7,.95,gn(t*vec2(.8,1.6)+sd))*.4); r=.7; }
  else if(z==20.){ c=vec3(.90,.89,.85); c*=1.-.10*cz(t.y+t.x*.25,1.35,.02); c*=.96+.06*kir; r=.9; e=c*c*.10*(1.-u_g); }
  else if(z==21.){ float d=gn(t*1.7+u_t*.5)+gn(t*2.9-u_t*.4); c=mix(vec3(.13,.50,.60),vec3(.45,.78,.82),smoothstep(.7,1.6,d)); r=.08; sp=.06; e=vec3(.10,.45,.55)*u_g*.4; }
  else if(z==22.){ c=vec3(.055,.058,.062)*(.8+.5*kir); r=.95; } else if(z==23.){ c=vrg(vi); r=.35; } else if(z==24.) c=vec3(.70,.13,.10); else c*=.94+.08*kir;
  c*=c; ao=ao*ao*(3.-2.*ao); m.diffuse=c*mix(.34,1.,ao); m.occlusion=mix(.35,1.,ao); m.roughness=r; m.specular=vec3(sp); m.emissive=e; }`;
/* su yüzeyi: gövdenin koyu yansıması, burun dalgası ve kıç suyundaki köpük. v_t: gemiye göre yan ve burundan geriye metre; v_h: en+güç, boy+hız */
const DZ_KFS=`float h2(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); } float gn(vec2 p){ vec2 i=floor(p), f=fract(p); f*=f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1.,0.)),f.x),mix(h2(i+vec2(0.,1.)),h2(i+1.),f.x),f.y); }
void fragmentMain(FragmentInput fsInput, inout czm_modelMaterial m){
  float B=floor(v_h.x), g=fract(v_h.x)/.95, L=mod(v_h.y,1000.), hz=floor(v_h.y/1000.)*.1, x=abs(v_t.x), s=v_t.y, hb=B*.5*smoothstep(-.01,.17,s/L)*(1.-.18*smoothstep(.86,1.,s/L)), ol=clamp(L/45.,.35,2.2);
  vec2 p=vec2(v_t.x,s-mod(u_t*hz,4096.)); float px=max(fwidth(v_t.x),fwidth(v_t.y)), n=gn(p/(2.6*ol))*.34+gn(p/(.95*ol)+9.)*.34+gn(p/(.33*ol)+31.)*.32; n=mix(n,.5,smoothstep(.8,3.5,px/ol)*.7);
  float d=x-hb, yan=step(0.,s)*step(s,L*1.02)*(1.-smoothstep(0.,(.5+.045*B)*(1.+1.2*g),d))*(.25+.75*g), k=hb+s*.17+.2*ol, gn1=(.7+.018*s)*ol, dal=step(0.,s)*exp(-s/(L*.55))*exp(-pow((x-k)/gn1,2.))*1.15, ic=step(0.,s)*exp(-s/(L*.35))*smoothstep(k+.1,k-gn1*2.5,x)*step(0.,d+.4)*.55;
  float a=s-L*.97, wd=B*.44+a*.05, kic=smoothstep(-.4,L*.05,a+(n-.5)*3.*ol)*(1.-smoothstep(wd*.55,wd*1.12,x))*exp(-a/(L*1.1+45.))*1.05, kol=smoothstep(0.,L*.2,s)*exp(-s/(L*1.5+50.))*exp(-pow((x-B*.4-s*.20)/((1.4+.03*s)*ol),2.))*.34;
  float f=clamp(yan*.8+(dal+ic+kic+kol)*g,0.,1.), ka=smoothstep(.92-f*.85,1.42-f*.8,n+.06)*min(1.,f*1.5)*.88, ko=(1.-smoothstep(0.,B*.34+1.,d))*step(-.5,s)*(1.-smoothstep(L,L*1.03,s))*.42; float A=ka+ko*(1.-ka);
  m.diffuse=mix(vec3(.012,.03,.045),mix(vec3(.86,.91,.93),vec3(.10,.12,.15),u_g),ka/max(A,.001)); m.alpha=A; }`;
