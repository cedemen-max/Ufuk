/* ---------- trenlerin çizimi: gövdeler, vagon içi, raylar, peronlar ----------
   Modeller araclar/tren/tren.py'de Blender ile yapılır, CinAir'in kendi tasarımıdır (işletici rengi ve logosu yoktur). Kendi gölgelendiricisiyle çizilir: aynı parçanın bütün kopyaları tek çizimdir.
   Çerçeve: x doğu, y kuzey, z yukarı, metre. TG.D hareketliler (merkezi izlenen tren, her karede yazılır), TG.S raylar ve peronlar (merkezi sabit, uzaklaşınca yeniden kurulur), TG.H haritadaki bütün raylar. */
const TG={M:null,IC:null,ist:null,istI:null,dur:0,P:new Map(),L:[],D:null,S:null,H:null,prim:null,sh:null,shC:null,u:null,no:0,tuval:null,tx:null,kir:0};
const TG_VS=`in vec3 a_p; in vec4 a_n; in vec2 a_t; in vec4 a_z; in vec4 i_a; in vec4 i_b; in vec4 i_c;
uniform vec3 u_k; uniform vec3 u_gs;
out vec2 v_t; out vec3 v_l; out vec3 v_n; out vec3 v_nl; out vec3 v_e; out vec3 v_kl; out vec3 v_gl; out float v_ao; flat out vec4 v_z; flat out vec4 v_b; flat out vec4 v_c;
void main(){
  float cy=cos(i_a.w), sy=sin(i_a.w), cp=cos(i_b.x), sp=sin(i_b.x), k=i_c.w; vec3 f=vec3(sy*cp,cy*cp,sp), l=vec3(-cy,sy,0.), u=cross(f,l), p=a_p; bool bt=mod(floor(i_b.w/32.),2.)>.5; if(k>0.){ if(bt) p*=k; else p.y*=k; }
  vec3 w=i_a.xyz+l*p.x+u*p.y+f*p.z, n=l*a_n.x+u*a_n.y+f*a_n.z, d=u_k-w; v_t=a_t; v_l=a_p; v_nl=a_n.xyz; v_z=vec4(a_z.x,a_z.z,a_z.w,0.); v_ao=a_z.y/255.; v_b=i_b; v_c=i_c; v_kl=vec3(dot(d,l),dot(d,u),dot(d,f)); v_gl=vec3(dot(u_gs,l),dot(u_gs,u),dot(u_gs,f)); v_n=czm_normal*n; vec4 e=czm_modelView*vec4(w,1.); v_e=e.xyz; gl_Position=czm_projection*e;
}`;
const TG_FS=`in vec2 v_t; in vec3 v_l; in vec3 v_n; in vec3 v_nl; in vec3 v_e; in vec3 v_kl; in vec3 v_gl; in float v_ao; flat in vec4 v_z; flat in vec4 v_b; flat in vec4 v_c;
uniform sampler2D u_tab; uniform vec4 u_g; uniform vec4 u_h; uniform float u_cam;
float h1(float n){ return fract(sin(n*12.9898)*43758.5453); } float h2(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float gn(vec2 p){ vec2 i=floor(p), f=fract(p); f*=f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1.,0.)),f.x),mix(h2(i+vec2(0.,1.)),h2(i+1.),f.x),f.y); }
float kt(float x,float a,float b,float w){ return smoothstep(a-w,a+w,x)-smoothstep(b-w,b+w,x); }
float cz(float x,float a,float w){ float d=abs(fract(x/a+.5)-.5)*a, q=max(fwidth(x),.001); return (1.-smoothstep(w,w+q*1.2,d))*min(1.,w*3./q); }
float kut(vec2 p,vec2 c,vec2 h,float r,float w){ vec2 q=abs(p-c)-h+r; return 1.-smoothstep(-w,w,length(max(q,0.))+min(max(q.x,q.y),0.)-r); }
vec3 gy(float k){ k=mod(k,12.); return k<.5?vec3(.13,.16,.22):k<1.5?vec3(.20,.22,.24):k<2.5?vec3(.16,.22,.34):k<3.5?vec3(.34,.31,.27):k<4.5?vec3(.55,.18,.15):k<5.5?vec3(.62,.60,.55):k<6.5?vec3(.18,.36,.34):k<7.5?vec3(.60,.44,.22):k<8.5?vec3(.42,.47,.55):k<9.5?vec3(.24,.18,.15):k<10.5?vec3(.66,.36,.30):vec3(.30,.40,.28); }
vec3 tn(float k){ return k<.5?vec3(.86,.66,.54):k<1.5?vec3(.78,.57,.44):k<2.5?vec3(.90,.72,.62):k<3.5?vec3(.60,.42,.31):k<4.5?vec3(.42,.28,.20):vec3(.82,.62,.48); }
vec3 sc(float k){ return k<.5?vec3(.10,.08,.07):k<1.5?vec3(.22,.14,.09):k<2.5?vec3(.52,.38,.20):k<3.5?vec3(.35,.22,.13):k<4.5?vec3(.55,.54,.52):vec3(.14,.11,.10); }
void boya(float t,out vec3 a,out vec3 b,out vec3 s,out vec3 k){ // üst, alt, şerit, kapı (hepsi CinAir'in kendi renkleri)
  if(t<.5){ a=vec3(.87,.86,.82); b=vec3(.06,.27,.30); s=vec3(.95,.42,.14); k=vec3(.95,.42,.14); }
  else if(t<1.5){ a=vec3(.89,.89,.87); b=vec3(.18,.24,.31); s=vec3(.20,.62,.60); k=vec3(.20,.62,.60); }
  else if(t<2.5){ a=vec3(.80,.81,.82); b=vec3(.40,.10,.15); s=vec3(.83,.68,.42); k=vec3(.66,.67,.69); }
  else if(t<3.5){ a=vec3(.90,.90,.87); b=vec3(.16,.40,.30); s=vec3(.62,.78,.34); k=vec3(.62,.78,.34); }
  else if(t<4.5){ a=vec3(.72,.74,.76); b=vec3(.60,.62,.64); s=v_c.rgb; k=v_c.rgb; }
  else { a=vec3(.90,.89,.85); b=vec3(.20,.21,.25); s=v_c.rgb; k=vec3(.26,.28,.32); } }
void main(){
  float z=floor(v_z.x+.5), k=floor(v_z.y+.5), t=floor(v_b.y+.5), sd=v_b.z, fl=floor(v_b.w+.5), ge=u_g.x, ao=clamp(v_ao,0.,1.); bool bas=mod(fl,2.)>.5, arka=mod(floor(fl/2.),2.)>.5, ic=mod(floor(fl/4.),2.)>.5, hay=mod(floor(fl/8.),2.)>.5, duz=mod(floor(fl/32.),2.)>.5;
  if(hay&&mod(floor(gl_FragCoord.x)+floor(gl_FragCoord.y),2.)>.5) discard;
  vec2 q=v_t, fw=fwidth(q)+1e-4; float w=max(fw.x,fw.y); vec3 n=normalize(v_n), V=normalize(-v_e), up=czm_normal[2], L=czm_lightDirectionEC; if(dot(n,V)<0.) n=-n;
  vec3 r=reflect(-V,n), c=vec3(.6), e=vec3(0.); float ry=dot(r,up), fr=pow(1.-clamp(dot(n,V),0.,1.),4.), cam=0., isk=1., par=.12, gun=max(dot(n,L),0.), yz=dot(n,up); ao=ao*ao*(3.-2.*ao);
  vec3 gok=mix(vec3(.36,.38,.36),mix(vec3(.74,.82,.9),vec3(.36,.53,.76),smoothstep(0.,.6,ry)),smoothstep(-.10,.05,ry))*mix(1.,.10,ge)*u_g.z;
  if(duz){ c=v_c.rgb*(.72+.38*max(yz,0.)); out_FragColor=vec4(c,1.); return; }
  if(z==1.||z==5.){
    vec3 ua,ub,us,uk; boya(t,ua,ub,us,uk); float y=q.y, u=q.x, kir=gn(vec2(u*.7+sd*40.,y*.5));
    float pw=t<.5?1.95:t<3.5?1.9:1.75, ww=t<.5?.77:t<3.5?.74:.70, y0=t<.5?.80:t<3.5?1.84:t<4.5?1.72:1.05, y1=t<.5?1.52:t<3.5?2.76:t<4.5?2.70:2.34, ky0=t<.5?.52:t<3.5?1.08:t<4.5?.98:.34, ky1=t<.5?2.52:t<3.5?3.06:t<4.5?2.92:2.60;
    float L2=t<.5?13.2:t<1.5?9.3:t<2.5?12.8:t<3.5?9.9:t<4.5?8.8:3.8, nb=bas?(t<.5?2.9:t<1.5?2.0:t<2.5?5.9:t<3.5?1.8:t<4.5?1.3:1.7):.35;
    if(z==1.){
      float se=t<.5?mix(1.62,2.72,step(1.,0.)):0.; if(t<.5) c=mix(ub,ua,smoothstep(2.60-w,2.60+w,y)); else if(t>3.5&&t<4.5) c=mix(ua*(.94+.06*sin(y*90.)*(1.-smoothstep(.01,.05,w))),us,kt(y,1.18,1.50,w)); else c=mix(ub,ua,smoothstep(1.52-w,1.52+w,y));
      if(t<.5) c=mix(c,us,kt(y,2.60,2.72,w)); else if(t<3.5) c=mix(c,us,kt(y,1.46,1.56,w)); else if(t>4.5) c=mix(c,us,max(kt(y,.72,.90,w),kt(y,2.46,2.56,w)));
      float ar=t<.5?2.6:t<2.5?5.0:3.; if(bas&&t<4.5) c=mix(c,us,smoothstep(0.,.06,u-(L2-nb-1.6)-(y-1.2)*.55)*kt(y,.5,3.3,w)*(t<.5?step(y,2.6):1.)*.9);
      c*=1.-.10*cz(u,pw*2.,.012)*(1.-smoothstep(.02,.08,w)); c*=mix(1.,.80+.2*kir,smoothstep(1.5,.4,y)); c=mix(c,vec3(.24,.21,.18),smoothstep(.95,.35,y)*.40*(.5+kir)); 
      /* kapılar */ float kd=t<.5?7.02:t<1.5?4.75:t<2.5?10.45:t<3.5?2.85:t<4.5?2.625:.875, kw=t<.5?.80:t<1.5?.68:t<2.5?.48:t<3.5?.66:t<4.5?.66:.66, du=abs(abs(u)-kd); if(t>3.5&&t<4.5) du=min(du,abs(abs(u)-6.125)); if(t>4.5&&!bas) du=min(du,abs(u+2.625)); if(bas&&u>0.&&u>L2-nb-.7) du=9.;
      float ka=(1.-smoothstep(kw-w,kw+w,du))*kt(y,ky0,ky1,w), kc=max(kut(vec2(du,y),vec2(kw*.5,(ky0+ky1)*.5+.18),vec2(kw*.5-.09,(ky1-ky0)*.5-.36),.08,w),0.); c=mix(c,uk*(.94+.06*kir),ka); c*=1.-.65*ka*max(1.-smoothstep(.008,.012+w,du),smoothstep(kw-.022-w,kw-.022+w,du))*(1.-smoothstep(.05,.2,w)); c=mix(c,vec3(.75),kt(y,ky0-.09,ky0-.02,w)*step(du,kw)*.6);
      /* pencereler: alt ve üst sıra */ float bw=abs(u)<(t<.5?5.85:L2-.55)&&(u<L2-nb-.55)?1.:0.; float wu=(fract(u/pw)-.5)*pw; float A=kut(vec2(wu,y),vec2(0.,(y0+y1)*.5),vec2(ww,(y1-y0)*.5),.10,w)*bw*(1.-step(du,kw+.10)); float B=0.;
      if(t<.5&&abs(u)<9.7&&u<L2-nb-.6) B=kut(vec2(wu,y),vec2(0.,3.35),vec2(ww,.37),.10,w); float bant=0.; if(t>=.5&&t<3.5) bant=kt(y,y0-.10,y1+.10,w)*bw*step(kw+.03,du); if(t<.5) bant=max(kt(y,y0-.09,y1+.09,w)*bw*step(kw+.03,du),kt(y,2.90,3.80,w)*step(abs(u),9.85)*step(u,L2-nb-.5)); c=mix(c,vec3(.045,.055,.065),bant*(t<.5?1.:.96));
      cam=clamp(A+B+ka*kc,0.,1.);
      if(cam>.01){                     /* camın ardı: koltuklar ve yolcular */
        vec3 d=-normalize(v_kl); float yn=sign(v_l.x), dx=max(-d.x*yn,.12), s1=.30/dx, s2=.85/dx; vec2 p1=vec2(v_l.z+d.z*s1,v_l.y+d.y*s1), p2=vec2(v_l.z+d.z*s2,v_l.y+d.y*s2); float tb=B>.01?2.36:t<.5?.42:t<3.5?1.14:t<4.5?1.02:.35, sn=1.-smoothstep(.06,.30,w);
        vec3 ig=mix(vec3(.20,.21,.21),vec3(.36,.37,.36),smoothstep(tb+.6,tb+2.,p2.y)); float is=.35+.65*smoothstep(tb+1.5,tb+2.1,p2.y);
        for(int i=1;i>=0;i--){ vec2 p=i==0?p1:p2; float sr=floor(p.x/pw), px=(fract(p.x/pw)-.5)*pw, yan=px<0.?-1.:1., hs=h2(vec2(sr*2.+yan,floor(sd*991.)+float(i)*7.+yn*3.+tb)); vec2 l=vec2(abs(px),p.y-tb); float ko=kut(l,vec2(pw*.5,.62),vec2(.13,.62),.10,.02), dl=i==0?1.:.6; ig=mix(ig,vec3(.07,.12,.16)*dl,ko*sn);
          if(hs<.62&&w<.10){ float bs=length((l-vec2(pw*.5-.27,1.26))*vec2(1.,.82)), gv=kut(l,vec2(pw*.5-.25,.78),vec2(.15,.36),.12,.02); ig=mix(ig,gy(floor(hs*53.))*dl,gv*sn); ig=mix(ig,tn(floor(fract(hs*37.)*6.))*.8*dl,(1.-smoothstep(.095,.115,bs))*sn); ig=mix(ig,sc(floor(fract(hs*91.)*6.))*dl,(1.-smoothstep(.10,.12,length((l-vec2(pw*.5-.235,1.31))*vec2(1.,.9))))*smoothstep(1.27,1.295,l.y+max(0.,l.x-pw*.5+.25)*1.6)*sn); } }
        vec3 gc=mix(ig*(.55+.25*gun),gok,.16+.62*fr); c=mix(c,gc,cam); e+=mix(ig*vec3(1.35,1.18,.92)*(.75+is*.6),vec3(1.,.86,.62)*.55,smoothstep(.12,.5,w))*cam*mix(.05,1.,ge); par=.5; isk=1.-cam*.35; }
      if(t<4.5&&du<9.){ float ls=step(abs(du-kw-.32),.13)*kt(y,ky1-.42,ky1-.28,w); c=mix(c,vec3(.05),ls); e+=vec3(1.,.62,.18)*ls*step(.4,fract(u*14.))*.8; }
    } else {                             /* ön yüz: cam, farlar, yazı ekranı */
      float x=q.x; c=ub; float cy0=t<.5?2.02:t<1.5?1.86:t<2.5?1.72:t<3.5?1.84:t<4.5?1.64:1.12, cy1=t<.5?3.24:t<1.5?2.86:t<2.5?2.36:t<3.5?2.92:t<4.5?2.78:2.60, cx=t<2.5&&t>1.5?.86:t>4.5?.98:1.08, cm=kut(vec2(x,y),vec2(0.,(cy0+cy1)*.5),vec2(cx,(cy1-cy0)*.5),.22,w); c=mix(c,t<.5?ua:t<4.5?us:ua,smoothstep(cy1+.05-w,cy1+.05+w,y)); c=mix(c,us,kt(y,cy0-.30,cy0-.20,w)); c=mix(c,vec3(.02,.025,.03),kut(vec2(x,y),vec2(0.,(cy0+cy1)*.5),vec2(cx+.10,(cy1-cy0)*.5+.10),.28,w)); cam=cm; c=mix(c,mix(vec3(.05,.06,.07),gok,.20+.6*fr),cm); par=.6;
      float ek=kut(vec2(x,y),vec2(0.,cy1-.12),vec2(.42,.085),.02,w); e+=vec3(1.,.66,.20)*ek*step(.35,h2(floor(vec2(x*26.,1.)))) *.9; c*=1.-ek*.8; float si=1.-smoothstep(.012,.014+w,abs(x-(y-cy0)*.55+.42)); c=mix(c,vec3(.04),si*step(y,cy1-.4)*step(cy0,y));
      float fy=cy0-.52, fa=kut(vec2(abs(x),y),vec2(.86,fy+abs(x)*.06),vec2(.20,.075),.06,w), fb=kut(vec2(abs(x),y),vec2(.86,fy-.17),vec2(.20,.03),.03,w), fu=1.-smoothstep(.07,.08+w,length(vec2(x,y-cy1-.20))); c=mix(c,vec3(.10),kut(vec2(abs(x),y),vec2(.86,fy-.06),vec2(.27,.20),.08,w)); vec3 fr1=arka?vec3(.95,.06,.04):vec3(1.,.97,.88); c=mix(c,arka?vec3(.35,.05,.04):vec3(.85),fa); e+=fr1*(fa*(arka?.35:.8)+fb*(arka?.9:.35)+(arka?0.:fu*.8))*mix(.75,1.3,ge); c=mix(c,vec3(.12),smoothstep(.62,.55,y)); }
  }
  else if(z==2.){ vec3 a,b,s,kk; boya(t,a,b,s,kk); c=t>3.5&&t<4.5?vec3(.50,.52,.54):mix(vec3(.46,.47,.48),a*.8,.35); c*=.82+.25*gn(q*vec2(.5,2.)+sd*9.); c*=1.-.16*cz(q.x,1.6,.03)*(1.-smoothstep(.1,.5,w)); c*=1.-.25*smoothstep(.5,1.,gn(vec2(q.x*.3,q.y*5.))); }
  else if(z==3.){ c=vec3(.10,.10,.105)*(.7+.6*gn(q*3.)); c=mix(c,vec3(.20,.16,.12),.35*gn(q*.9)); }
  else if(z==4.){ float R=length(v_l.yz-vec2(.45,v_l.z)); c=vec3(.34,.33,.33)*(.6+.5*gn(q*6.)); par=.4; }
  else if(z==7.) c=vec3(.52,.53,.54)*(.86+.18*gn(q*2.));
  else if(z==8.){ c=vec3(.075,.08,.085)*(.6+.6*abs(sin((abs(v_nl.z)>.5?q.y:q.x)*42.))*(1.-smoothstep(.03,.12,w))+.2); }
  else if(z==9.){ c=k<.5?vec3(.78,.77,.73):k<3.5?vec3(.70,.70,.67):vec3(.34,.35,.36); if(k==3.) c=vec3(.56,.42,.28)*(.80+.25*gn(q*vec2(9.,.7)+3.)+.10*gn(q*vec2(40.,2.))); c*=1.-.10*cz(q.x,k==3.?1.:1.95,.006); }
  else if(z==10.){ c=t>3.5?vec3(.27,.29,.31):vec3(.10,.20,.24); float m=gn(q*22.); c*=.70+.5*m; if(t<3.5) c=mix(c,vec3(.55,.36,.22),step(.985,h2(floor(q*26.)))*.55); c=mix(c,vec3(.62,.52,.22),.8*(1.-smoothstep(.012,.02+w,abs(abs(q.y)-.38)))*step(3.5,t)); }
  else if(z==11.){ vec3 k0=k<.5?vec3(.07,.24,.28):vec3(.16,.20,.30); c=k0*(.80+.34*gn(q*vec2(60.,60.))*(1.-smoothstep(.004,.02,w))+.1); c=mix(c,vec3(.80,.38,.16),step(.93,h2(floor(q*vec2(22.,22.))))*.5*(1.-smoothstep(.01,.03,w))); c*=1.-.35*(1.-smoothstep(.004,.008+w,abs(abs(q.x)-.13)))*step(.5,abs(v_nl.z)); if(q.y>1.05&&abs(v_nl.y)<.9) c=mix(c,vec3(.75,.73,.68),smoothstep(1.045,1.055,q.y)*.85); }
  else if(z==12.){ c=vec3(.84,.84,.81)*(1.-.12*cz(q.x,1.95,.008)); }
  else if(z==13.) c=tn(k)*(.94+.1*gn(q*9.));
  else if(z==14.){ c=gy(k)*(.82+.30*gn(q*vec2(16.,9.)+k*3.)); }
  else if(z==15.) c=sc(k)*(.75+.5*gn(q*vec2(9.,2.)));
  else if(z==16.) c=vec3(.085,.09,.10)*(.85+.3*gn(q*30.));
  else if(z==17.){ vec2 p=q; c=vec3(.01,.02,.03); float px=max(w,.004); if(k<.5){ vec2 d=p-vec2(.36,.50); d.x*=1.5; float R=length(d), a=atan(d.x,d.y), v=u_h.x/200., aa=(a+2.36)/4.71; float ha=kt(R,.36,.42,px)*step(0.,aa)*step(aa,1.); vec3 g=mix(vec3(.18,.24,.28),vec3(.25,.85,.65),step(aa,v)); e+=g*ha; e+=vec3(.8)*kt(R,.44,.475,px)*step(.86,abs(fract(aa*10.+.5)-.5)*2.)*step(-.02,aa)*step(aa,1.02); float na=v*4.71-2.36; vec2 nd=vec2(sin(na),cos(na)); float s=clamp(dot(d,nd),0.,.33); e+=vec3(1.,.55,.2)*(1.-smoothstep(.010,.012+px,length(d-nd*s))); e+=vec3(.2,.6,.5)*kut(p,vec2(.86,.18+u_h.y*.32),vec2(.045,u_h.y*.32+.01),.01,px); }
      else if(k<1.5){ float yy=fract(p.y*3.+u_h.z*.02); float hx=.5+.06*sin(p.y*5.+floor(u_h.z*.0008)*2.); e+=vec3(.3,.75,.95)*(1.-smoothstep(.010,.012+px,abs(p.x-hx)))*1.1; e+=vec3(.9)*step(abs(yy-.5),.03)*step(abs(p.x-hx),.06); e+=vec3(1.,.55,.2)*(1.-smoothstep(.03,.032+px,length((p-vec2(hx,.22))*vec2(1.4,1.)))); e+=vec3(.15,.2,.25)*step(.97,fract(p.x*8.)); }
      else { vec2 g=floor(p*vec2(4.,5.)), f=fract(p*vec2(4.,5.)); e+=mix(vec3(.12,.32,.30),vec3(.20,.75,.45),step(.55,h2(g+3.)))*kut(f,vec2(.5),vec2(.40,.32),.08,px*5.)*.7; } isk=.3; }
  else if(z==18.){ c=vec3(.62,.52,.40)*(.86+.22*gn(q*vec2(3.,40.))); par=.25; }
  else if(z==19.){ vec2 p=clamp(q,0.,1.); if(k>8.5) p=vec2(p.x,.02+p.y*.1255); else { float g=floor(sd*8.); p=vec2((mod(g,2.)+p.x)*.5,1.-(floor(g*.5)+1.-p.y)*.25); } e=texture(u_tab,p).rgb*1.05; c=vec3(.02); isk=0.; par=.2; }
  else if(z==20.){ c=vec3(.52,.51,.48)*(.80+.30*gn(q*1.3))*(1.-.2*cz(q.x,6.,.02)); }
  else if(z==22.){ c=vec3(.45,.30,.17)*(.7+.5*gn(q*vec2(2.,30.))); }
  else if(z==24.){ c=k<.5?vec3(.24,.26,.28):k<1.5?vec3(.60,.61,.60):vec3(.13,.14,.15); }
  else if(z==25.){ c=vec3(.95); e=vec3(1.,.95,.86)*(ic?.95:.8)*mix(.75,1.,ge); isk=.2; }
  else if(z==26.){ c=vec3(.78,.60,.20); par=.3; }
  /* ---- yer: raylar ve peronlar ---- */
  else if(z==30.){ float x=q.x, y=q.y, g=gn(q*vec2(7.,7.)), g2=gn(q*19.), dt=1.-smoothstep(.03,.14,w); c=mix(vec3(.37,.345,.315),vec3(.29,.25,.21),gn(q*.35))*(.72+.55*mix(.5,g*.5+g2*.5,dt)); float tr=(1.-smoothstep(.115,.125+w,abs(fract(y/.6)-.5)*.6))*(1.-smoothstep(1.27,1.28+w,abs(x))); c=mix(c,vec3(.53,.52,.49)*(.82+.22*gn(vec2(x*3.,floor(y/.6)*7.))),tr*mix(1.,.45,smoothstep(.12,.5,w))); float ry1=1.-smoothstep(.036,.040+w,abs(abs(x)-.7525)), gl=1.-smoothstep(.10,.30,abs(abs(x)-.7525)); c*=1.-.30*gl; c=mix(c,vec3(.55,.54,.53),ry1*min(1.,.07/w)); c=mix(c,vec3(.17,.14,.12),.35*(1.-smoothstep(0.,.5,abs(x)))); c=mix(c,vec3(.27,.30,.17)*(.7+.6*g),smoothstep(1.9,2.8,abs(x))*smoothstep(.35,.65,gn(q*vec2(.6,.25)))*.75); }
  else if(z==31.){ c=yz>.5?vec3(.66,.66,.66):vec3(.30,.20,.14); par=.7; }
  else if(z==32.){ float x=q.x; c=mix(vec3(.36,.36,.35),vec3(.42,.40,.36),gn(q*.6))*(.86+.24*gn(q*9.)); float ry1=abs(abs(x)-.7175); c=mix(c,vec3(.12),kt(ry1,.035,.065,w)); c=mix(c,vec3(.58),1.-smoothstep(.035,.037+w,ry1)); c*=1.-.25*cz(q.y,6.,.02); }
  else if(z==33.){ vec2 f=floor(q/vec2(.6,.3)+vec2(mod(floor(q.y/.3),2.)*.5,0.)); c=vec3(.50,.49,.47)*(.88+.16*h2(f)*(1.-smoothstep(.1,.4,w))+.10*gn(q*.4)); c*=1.-.25*max(cz(q.x+mod(floor(q.y/.3),2.)*.3,.6,.008),cz(q.y,.3,.008)); if(k>.5){ c=mix(c,vec3(.93),kt(v_z.z/255.*0.+q.y,0.,1.,.01)); } par=.1; }
  else if(z==34.){ c=vec3(.86,.86,.84); par=.1; c=k<.5?mix(c,vec3(.80,.40,.18),0.):vec3(.60,.60,.58)*(.9+.12*gn(q)); }
  else if(z==35.){ c=vec3(.40,.42,.44)*(.8+.3*gn(q*.7)); c*=1.-.2*cz(q.x,1.2,.03); }
  else if(z==36.){ float s=mod(q.y,18.); c=vec3(.30,.29,.28)*(.7+.5*gn(q*vec2(.8,.8))); c*=1.-.3*cz(q.y,2.4,.03); float la=(1.-smoothstep(.5,.55,abs(s-9.)))*step(abs(abs(q.x)-2.2),.10); float ha=exp(-abs(s-9.)*.32); e=vec3(1.,.86,.62)*(la+ha*.16*c); isk=0.; }
  else if(z==37.){ c=vec3(.93,.92,.88); }
  else if(z==38.){ c=vec3(.62,.62,.60); }
  else if(z==39.){ c=vec3(.45,.55,.60); }
  vec3 S; if(ic){ float y0=t<.5?2.98:t<3.5?1.84:1.72, y1=t<.5?3.76:t<3.5?2.76:2.70, pw=t<.5?1.95:t<3.5?1.9:1.75, ww=t<.5?.77:t<3.5?.74:.70; float gm=z==16.&&u_cam>17.5?.6:1.; S=vec3(.90,.90,.92)*(.40+.55*ao)*u_g.z*(1.-ge)*gm+vec3(1.,.93,.80)*(.62*ge+.10)*(.35+.65*ao);
      vec3 g=v_gl; float lk=0.; if(abs(g.x)>.02&&ge<.6&&u_cam<17.5){ float s=((g.x>0.?1.3:-1.3)-v_l.x)/g.x; vec2 h=vec2(v_l.z+g.z*s,v_l.y+g.y*s); float wu=(fract(h.x/pw)-.5)*pw; lk=kut(vec2(wu,h.y),vec2(0.,(y0+y1)*.5),vec2(ww,(y1-y0)*.5),.08,.03)*max(dot(normalize(v_nl),g),0.); } S+=vec3(1.05,.98,.86)*lk*.85*(1.-ge)*u_g.y; }
  else { float gb=mix(.62,1.,ao); S=(vec3(.52,.56,.62)+.10*yz)*gb*mix(1.,.34,ge)*u_g.z+mix(vec3(.78,.74,.66),vec3(.30,.34,.46)*.35,smoothstep(.5,1.,ge))*gun*mix(.55,1.,ao)*mix(1.,.6,ge)*u_g.y; if(z>=30.||z==14.||z==13.||z==15.) S+=vec3(1.,.82,.55)*u_h.w*ge*.62; if(u_h.w>1.5) S=vec3(1.0,.97,.90)*(.42+.62*ao)*(.86+.14*yz); }
  c=c*mix(vec3(1.),S,isk); c=mix(c,gok,(z==1.||z==5.)&&cam<.5?.05+.38*fr*par*4.*.5:par*fr*.5); if(!ic) c+=vec3(1.,.95,.85)*pow(max(dot(r,L),0.),z==1.||z==5.?140.:40.)*par*(1.-ge)*u_g.y*.9; c+=e; float uz=length(v_e); if(!ic) c=mix(c,mix(vec3(.66,.75,.84),vec3(.05,.07,.12),ge),(1.-exp(-uz*u_g.w))); out_FragColor=vec4(c,1.);
}`;
/* düz renkli çizgiler: teller ve haritadaki raylar */
const TG_CV=`in vec3 a_p; in vec4 a_r; out vec4 v_r; out float v_u; void main(){ v_r=a_r; vec4 e=czm_modelView*vec4(a_p,1.); v_u=length(e.xyz); gl_Position=czm_projection*e; }`, TG_CF=`in vec4 v_r; in float v_u; uniform vec2 u_s; void main(){ float a=v_r.a; if(u_s.x>0.) a*=1.-smoothstep(u_s.x*.4,u_s.x,v_u); if(a<.01) discard; out_FragColor=vec4(v_r.rgb*u_s.y,a); }`;
/* gölge ve cam: saydam dörtgenler */
const TG_GV=`in vec3 a_p; in vec4 i_a; in vec4 i_b; out vec2 v_q; flat out float v_k; void main(){ float c=cos(i_a.w), s=sin(i_a.w); vec2 p=a_p.xy*i_b.xy; v_q=a_p.xy; v_k=i_b.z; vec3 w=i_a.xyz+vec3(-c*p.x+s*p.y,s*p.x+c*p.y,0.); gl_Position=czm_modelViewProjection*vec4(w,1.); }`, TG_GF=`in vec2 v_q; flat in float v_k; void main(){ vec2 q=1.-abs(v_q); float a=smoothstep(0.,.45,q.x)*smoothstep(0.,.06,q.y); out_FragColor=vec4(0.,0.,0.,a*v_k); }`;

/* ---- yer çerçevesi: elipsoid üstünde doğu-kuzey-yukarı ---- */
function tgCer(lat,lon,h=0){ const o=C.Cartesian3.fromRadians(lon,lat,h), sl=Math.sin(lat), cl=Math.cos(lat), so=Math.sin(lon), co=Math.cos(lon), E=[-so,co,0], N=[-sl*co,-sl*so,cl], U=[cl*co,cl*so,sl]; return {lat,lon,h,o:[o.x,o.y,o.z],E,N,U,m:new C.Matrix4(E[0],N[0],U[0],o.x,E[1],N[1],U[1],o.y,E[2],N[2],U[2],o.z,0,0,0,1)}; }
const TG_E2=.0066943799901413165;
function tgYer(c,lat,lon,h,o=[]){ const sl=Math.sin(lat), cl=Math.cos(lat), n=6378137/Math.sqrt(1-TG_E2*sl*sl), x=(n+h)*cl*Math.cos(lon)-c.o[0], y=(n+h)*cl*Math.sin(lon)-c.o[1], z=(n*(1-TG_E2)+h)*sl-c.o[2], {E,N,U}=c; o[0]=x*E[0]+y*E[1]; o[1]=x*N[0]+y*N[1]+z*N[2]; o[2]=x*U[0]+y*U[1]+z*U[2]; return o; }
/* ---- dosyalar ---- */
function tgYukle(){ if (TG.M) return Promise.resolve(); return TG.ist||(TG.ist=dzOku('tren').then(L=>{ TG.M=Object.fromEntries(L.map(e=>[e.ad,e])); }).finally(()=>TG.ist=null)); }
function tgYukleIc(){ if (TG.IC) return Promise.resolve(); return TG.istI||(TG.istI=dzOku('tren_ic').then(L=>{ TG.IC=Object.fromEntries(L.map(e=>[e.ad,e])); }).finally(()=>TG.istI=null)); }
/* köşe: yer 3f, normal 4b, doku 2f, malzeme 4ub = 28 bayt */
function tgPaket(S){ const n=S.n, b=new ArrayBuffer(n*28), f=new Float32Array(b), s=new Int8Array(b), u=new Uint8Array(b); for (let i=0;i<n;i++) { const o=i*7, q=i*28; f[o]=S.p[i*3]*S.k; f[o+1]=S.p[i*3+1]*S.k; f[o+2]=S.p[i*3+2]*S.k; s[q+12]=S.nn[i*3]; s[q+13]=S.nn[i*3+1]; s[q+14]=S.nn[i*3+2]; f[o+4]=S.t[i*2]*S.kt; f[o+5]=S.t[i*2+1]*S.kt; u[q+24]=S.z[i*3]; u[q+25]=S.z[i*3+1]; u[q+26]=S.z[i*3+2]; } return {v:u,i:S.i,n}; }
const TG_AT=(vb,ib)=>{ const D=C.ComponentDatatype, a=(index,n,d,o,nr)=>({index,vertexBuffer:vb,componentsPerAttribute:n,componentDatatype:d,normalize:!!nr,offsetInBytes:o,strideInBytes:28}), i=(index,o)=>({index,vertexBuffer:ib,componentsPerAttribute:4,componentDatatype:D.FLOAT,normalize:false,offsetInBytes:o,strideInBytes:48,instanceDivisor:1}); return [a(0,3,D.FLOAT,0),a(1,4,D.BYTE,12,1),a(2,2,D.FLOAT,16),a(3,4,D.UNSIGNED_BYTE,24),i(4,0),i(5,16),i(6,32)]; };
function tgIndis(cx,i){ const g=i instanceof Uint32Array; return C.Buffer.createIndexBuffer({context:cx,typedArray:i,usage:C.BufferUsage.STATIC_DRAW,indexDatatype:g?C.IndexDatatype.UNSIGNED_INT:C.IndexDatatype.UNSIGNED_SHORT}); }
function tgKur(){
  if (TG.prim) return true; if (!C||!C.DrawCommand||!C.VertexArray) return false; const cx=scene.context, src=(v,f,a)=>C.ShaderProgram.fromCache({context:cx,vertexShaderSource:new C.ShaderSource({sources:[v]}),fragmentShaderSource:new C.ShaderSource({sources:[f]}),attributeLocations:a}), BF=C.BlendFunction, BE=C.BlendEquation, kar={enabled:true,equationRgb:BE.ADD,equationAlpha:BE.ADD,functionSourceRgb:BF.SOURCE_ALPHA,functionSourceAlpha:BF.ONE,functionDestinationRgb:BF.ONE_MINUS_SOURCE_ALPHA,functionDestinationAlpha:BF.ONE_MINUS_SOURCE_ALPHA};
  TG.sh=src(TG_VS,TG_FS,{a_p:0,a_n:1,a_t:2,a_z:3,i_a:4,i_b:5,i_c:6}); TG.shC=src(TG_CV,TG_CF,{a_p:0,a_r:1}); TG.shG=src(TG_GV,TG_GF,{a_p:0,i_a:1,i_b:2});
  TG.rs=C.RenderState.fromCache({cull:{enabled:false},depthTest:{enabled:true},depthMask:true}); TG.rsC=C.RenderState.fromCache({cull:{enabled:false},depthTest:{enabled:true},depthMask:false,blending:kar}); TG.rsH=C.RenderState.fromCache({cull:{enabled:false},depthTest:{enabled:false},depthMask:false,blending:kar});
  TG.u={g:new C.Cartesian4(0,1,1,0),h:new C.Cartesian4(),gs:new C.Cartesian3(0,0,1),s:new C.Cartesian2(420,1),sh:new C.Cartesian2(0,1)}; TG.tuval=document.createElement('canvas'); TG.tuval.width=TG.tuval.height=1024; TG.tx=new C.Texture({context:cx,source:TG.tuval,pixelFormat:C.PixelFormat.RGBA,sampler:new C.Sampler({minificationFilter:C.TextureMinificationFilter.LINEAR_MIPMAP_LINEAR,magnificationFilter:C.TextureMagnificationFilter.LINEAR,maximumAnisotropy:4})}); TG.tx.generateMipmap();
  TG.gb=C.Buffer.createVertexBuffer({context:cx,typedArray:new Float32Array([-1,-1,0,1,-1,0,1,1,0,-1,-1,0,1,1,0,-1,1,0]),usage:C.BufferUsage.STATIC_DRAW}); TG.D={c:null,k:new C.Cartesian3()};
  let bit=false; TG.prim=scene.primitives.add({show:true,update(fs){ if (!this.show||!fs.passes.render) return; if (TG.kir) { TG.kir=0; TG.tx.copyFrom({source:TG.tuval}); TG.tx.generateMipmap(); } for (const c of TG.L) fs.commandList.push(c); },isDestroyed:()=>bit,destroy(){ bit=true; }}); return true;
}
const tgUni=cer=>({u_k:()=>cer.k,u_gs:()=>TG.u.gs,u_tab:()=>TG.tx,u_g:()=>TG.u.g,u_h:()=>TG.u.h,u_cam:()=>view.mode});
/* bir parçanın kopyaları: anahtar model adı ve ayrıntısı */
function tgParca(ad,ay){ const id=ad+ay; let p=TG.P.get(id); if (p) return p; const e=TG.M&&TG.M[ad]||TG.IC&&TG.IC[ad]; if (!e) return null; const cx=scene.context, S=e.s[ay]||e.s[0], q=tgPaket(S), vb=C.Buffer.createVertexBuffer({context:cx,typedArray:q.v,usage:C.BufferUsage.STATIC_DRAW}); vb.vertexArrayDestroyable=false; const ib=tgIndis(cx,q.i); ib.vertexArrayDestroyable=false; p={id,vb,ib,ni:q.i.length,L:[],n:0,kap:0,va:null,cmd:null,ka:-1}; TG.P.set(id,p); return p; }
function tgBuf(p){ const cx=scene.context; if (p.va) p.va.destroy(); if (p.iv) p.iv.destroy(); p.a=new Float32Array(p.kap*12); p.iv=C.Buffer.createVertexBuffer({context:cx,sizeInBytes:p.kap*48,usage:C.BufferUsage.DYNAMIC_DRAW}); p.iv.vertexArrayDestroyable=false; p.va=new C.VertexArray({context:cx,attributes:TG_AT(p.vb,p.iv),indexBuffer:p.ib}); p.cmd=null; }
/* kopya ekle: yer (çerçevede), yön, eğim, tür, tohum, bayrak, renk, ölçek */
function tgEk(ad,ay,x,y,z,yaw,pit=0,tip=0,sd=0,fl=0,r=1,g=1,b=1,k=0){ const p=tgParca(ad,ay); if (p) p.L.push(x,y,z,yaw,pit,tip,sd,fl,r,g,b,k); }
const tgBas=()=>{ for (const p of TG.P.values()) p.L.length=0; TG.gl=[]; };
/* eklenenleri çizime verir. G: gölgeler [x,y,z,yön,yarı en,yarı boy,güç] */
function tgBitir(cer,ust){
  TG.L.length=0; const cx=scene.context, bv=new C.BoundingSphere(new C.Cartesian3(...cer.o),ust||6e3); if (TG.H&&TG.H.gor) TG.L.push(TG.H.cmd); if (TG.S&&TG.S.gor) for (const c of TG.S.cmd) TG.L.push(c);
  for (const p of TG.P.values()) { const n=p.L.length/12; if (!n) continue; if (n>p.kap) { p.kap=Math.ceil(n*1.5)+2; tgBuf(p); } p.a.set(p.L); p.iv.copyFromArrayView(p.a.subarray(0,n*12),0); if (!p.cmd) p.cmd=new C.DrawCommand({vertexArray:p.va,shaderProgram:TG.sh,renderState:TG.rs,primitiveType:C.PrimitiveType.TRIANGLES,pass:C.Pass.OPAQUE,count:p.ni,owner:TG,uniformMap:tgUni(TG.D)}); p.cmd.instanceCount=n; p.cmd.modelMatrix=cer.m; p.cmd.boundingVolume=bv; p.cmd.renderState=ust?TG.rsH:TG.rs; p.cmd.pass=ust?C.Pass.OVERLAY:C.Pass.OPAQUE; TG.L.push(p.cmd); }
  const G=TG.gl; if (G&&G.length) { const n=G.length/8; let g=TG.g; if (!g||g.kap<n) { if (g) { g.va.destroy(); g.iv.destroy(); } const kap=Math.ceil(n*1.5)+4, iv=C.Buffer.createVertexBuffer({context:cx,sizeInBytes:kap*32,usage:C.BufferUsage.DYNAMIC_DRAW}); iv.vertexArrayDestroyable=false; TG.gb.vertexArrayDestroyable=false; const D=C.ComponentDatatype, at=(i,o)=>({index:i,vertexBuffer:iv,componentsPerAttribute:4,componentDatatype:D.FLOAT,normalize:false,offsetInBytes:o,strideInBytes:32,instanceDivisor:1}); g=TG.g={kap,iv,va:new C.VertexArray({context:cx,attributes:[{index:0,vertexBuffer:TG.gb,componentsPerAttribute:3,componentDatatype:D.FLOAT,normalize:false,offsetInBytes:0,strideInBytes:12},at(1,0),at(2,16)]})}; g.cmd=new C.DrawCommand({vertexArray:g.va,shaderProgram:TG.shG,renderState:TG.rsC,primitiveType:C.PrimitiveType.TRIANGLES,pass:C.Pass.TRANSLUCENT,count:6,owner:TG,uniformMap:{}}); } g.iv.copyFromArrayView(new Float32Array(G),0); g.cmd.instanceCount=n; g.cmd.modelMatrix=cer.m; g.cmd.boundingVolume=bv; TG.L.push(g.cmd); }
}
/* sabit ağ (raylar, peronlar): köşeleri biriktirir */
class TgAg{ constructor(){ this.v=[]; this.i=[]; this.n=0; } k(x,y,z,nx,ny,nz,u,v,m,k=0,ao=255){ this.v.push(x,y,z,nx,ny,nz,u,v,m,ao,k); return this.n++; } d(a,b,c,e){ this.i.push(a,b,c,a,c,e); }
  paket(){ const n=this.n, b=new ArrayBuffer(n*28), f=new Float32Array(b), s=new Int8Array(b), u=new Uint8Array(b), v=this.v; for (let i=0;i<n;i++) { const o=i*7, q=i*28, j=i*11; f[o]=v[j]; f[o+1]=v[j+1]; f[o+2]=v[j+2]; s[q+12]=v[j+3]*127; s[q+13]=v[j+4]*127; s[q+14]=v[j+5]*127; f[o+4]=v[j+6]; f[o+5]=v[j+7]; u[q+24]=v[j+8]; u[q+25]=v[j+9]; u[q+26]=v[j+10]; } return {v:u,i:new Uint32Array(this.i),n}; } }
/* çerçevedeki noktalar doğrudan doğu, kuzey, yukarı olsun: kopya yönü 0 iken sol = -x, ileri = y, yukarı = z. Bu yüzden x ters yazılır, y ve z yer değiştirir */
function tgSabit(ag,cizgi,cer){
  const cx=scene.context, cmd=[], K=[], q=ag.n?tgPaketDon(ag):null, bv=new C.BoundingSphere(new C.Cartesian3(...cer.o),4e3); if (q) { const vb=C.Buffer.createVertexBuffer({context:cx,typedArray:q.v,usage:C.BufferUsage.STATIC_DRAW}), iv=C.Buffer.createVertexBuffer({context:cx,typedArray:new Float32Array([0,0,0,0,0,0,0,0,1,1,1,0]),usage:C.BufferUsage.STATIC_DRAW}), va=new C.VertexArray({context:cx,attributes:TG_AT(vb,iv),indexBuffer:tgIndis(cx,q.i)}); K.push(va); cmd.push(new C.DrawCommand({vertexArray:va,shaderProgram:TG.sh,renderState:TG.rs,primitiveType:C.PrimitiveType.TRIANGLES,pass:C.Pass.OPAQUE,count:q.i.length,instanceCount:1,modelMatrix:cer.m,boundingVolume:bv,owner:TG,uniformMap:tgUni(cer)})); }
  if (cizgi&&cizgi.length) { const c=tgCizgi(cizgi,cer,0); K.push(c.va); cmd.push(c.cmd); } return {cmd,cer,sil(){ for (const v of K) v.destroy(); }};
}
function tgPaketDon(ag){ const v=ag.v; for (let i=0;i<ag.n;i++) { const j=i*11, y=v[j+1], ny=v[j+4]; v[j]=-v[j]; v[j+1]=v[j+2]; v[j+2]=y; v[j+3]=-v[j+3]; v[j+4]=v[j+5]; v[j+5]=ny; } return ag.paket(); }
/* çizgi listesi: [x,y,z,r,g,b,a]… ikişer nokta */
function tgCizgi(L,cer,harita){ const cx=scene.context, n=L.length/7, b=new ArrayBuffer(n*16), f=new Float32Array(b), u=new Uint8Array(b); for (let i=0;i<n;i++) { f[i*4]=L[i*7]; f[i*4+1]=L[i*7+1]; f[i*4+2]=L[i*7+2]; for (let j=0;j<4;j++) u[i*16+12+j]=L[i*7+3+j]*255; } const vb=C.Buffer.createVertexBuffer({context:cx,typedArray:u,usage:C.BufferUsage.STATIC_DRAW}), D=C.ComponentDatatype, va=new C.VertexArray({context:cx,attributes:[{index:0,vertexBuffer:vb,componentsPerAttribute:3,componentDatatype:D.FLOAT,normalize:false,offsetInBytes:0,strideInBytes:16},{index:1,vertexBuffer:vb,componentsPerAttribute:4,componentDatatype:D.UNSIGNED_BYTE,normalize:true,offsetInBytes:12,strideInBytes:16}]});
  return {va,cer,cmd:new C.DrawCommand({vertexArray:va,shaderProgram:TG.shC,renderState:harita?TG.rsH:TG.rsC,primitiveType:C.PrimitiveType.LINES,pass:harita?C.Pass.OVERLAY:C.Pass.TRANSLUCENT,count:n,modelMatrix:cer.m,boundingVolume:new C.BoundingSphere(new C.Cartesian3(...cer.o),harita?4e5:4e3),owner:TG,uniformMap:{u_s:()=>harita?TG.u.sh:TG.u.s}})}; }
function tgSil(){ TG.L.length=0; for (const p of TG.P.values()) { if (p.va) p.va.destroy(); if (p.iv) p.iv.destroy(); p.vb.destroy(); p.ib.destroy(); } TG.P.clear(); if (TG.g) { TG.g.va.destroy(); TG.g.iv.destroy(); TG.g=null; } if (TG.S) { TG.S.sil(); TG.S=null; } if (TG.H) { TG.H.va.destroy(); TG.H=null; } if (TG.prim) { scene.primitives.remove(TG.prim); TG.prim=null; TG.sh.destroy(); TG.shC.destroy(); TG.shG.destroy(); TG.tx.destroy(); TG.gb.destroy(); TG.tuval=null; } TG.IC=null; }
