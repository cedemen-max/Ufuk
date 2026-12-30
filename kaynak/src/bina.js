/* ---------- 3B şehirler ----------
   OpenStreetMap bina planları gerçek yükseklikleriyle yükseltilir; yükseklik yoksa çevreden tahmin edilir.
   Çatılara o binanın uydu görüntüsü giydirilir. Kurulum ayrı bir işçide yapılır, işçi engelliyse ana akışta. */
function binaKur(ab,o,mvtLayer,earcut){
  const L=mvtLayer(ab,'building'); if (!L||!L.features.length) return null;
  const E=L.extent, N14=2**o.z, A=6378137, e2=.00669438, D=Math.PI/180, latY=Y=>Math.atan(Math.sinh(Math.PI*(1-2*(o.y+Y/E)/N14))), la0=latY(E/2), s0=Math.sin(la0), c0=Math.cos(la0), q0=Math.sqrt(1-e2*s0*s0), Rn=A/q0, Rm=A*(1-e2)/(q0*q0*q0), tn=Math.tan(la0);
  const yT=(latY(0)-la0)*Rm, yB=(latY(E)-la0)*Rm, dLon=2*Math.PI/N14/E, kx=dLon*Rn*c0, ya=(yT+yB)/2, yb=(yB-yT)/2;   // karo içi -> metre (doğu, kuzey)
  const px=(X,Y)=>{ const t=Y/E*2-1, y=ya*t*t+yb*t, x=(X-E/2)*kx; return [x*(1-y*tn/Rn),y+x*x*tn/(2*Rn)]; }, W=kx*E, Hm=yT-yB;
  const n=o.n, H=o.H, yer=(X,Y)=>{ const u=Math.max(0,Math.min(n-1.001,X/E*(n-1))), v=Math.max(0,Math.min(n-1.001,Y/E*(n-1))), i=u|0, j=v|0, f=u-i, g=v-j, k=j*n+i; return (H[k]*(1-f)+H[k+1]*f)*(1-g)+(H[k+n]*(1-f)+H[k+n+1]*f)*g; };
  let tb=1e9; for (const h of H) if (h<tb) tb=h; if (!(tb<1e8)) tb=0; const taban=Math.round(tb);
  const hash=(a,b)=>{ let h=Math.imul(a|0,374761393)^Math.imul(b|0,668265263); h=Math.imul(h^h>>>13,1274126177); return ((h^h>>>16)>>>0)/4294967296; };
  const rgb=o.rgb, rn=256, pik=(X,Y)=>{ const i=Math.max(0,Math.min(rn-1,X/E*rn|0)), j=Math.max(0,Math.min(rn-1,Y/E*rn|0)), k=(j*rn+i)*4; return [rgb[k],rgb[k+1],rgb[k+2]]; };
  const AD={white:'#f2f2ee',grey:'#9a9a9a',gray:'#9a9a9a',lightgrey:'#c4c4c4',lightgray:'#c4c4c4',darkgrey:'#6a6a6a',darkgray:'#6a6a6a',silver:'#b8bcc0',black:'#33363a',red:'#a8604e',brown:'#8b6a52',beige:'#d8ccb0',yellow:'#d9c37e',green:'#7f9478',blue:'#7890a8',orange:'#c98f5e',pink:'#d3a5a0',tan:'#c9b28c',brick:'#9c5f4c',cream:'#e6dcc2',maroon:'#7d4a44',gold:'#c4a254'};
  const renk=s=>{ if (!s) return null; s=String(s).split(';')[0].trim().toLowerCase(); if (AD[s]) s=AD[s]; let m=/^#?([0-9a-f]{6})$/.exec(s); if (!m) { m=/^#?([0-9a-f]{3})$/.exec(s); if (!m) return null; m=[0,[...m[1]].map(c=>c+c).join('')]; } const v=parseInt(m[1],16), c=[v>>16,v>>8&255,v&255], g=c[0]*.3+c[1]*.59+c[2]*.11; return c.map(q=>Math.max(38,Math.min(236,q*.82+g*.18))); };
  /* 1. çokgenleri ayır */
  const B=[], IZ=24, iz=new Float32Array(IZ*IZ), m2=kx*kx; const bilinen=[];
  for (const f of L.features) { if (f.type!==3||f.props.hide_3d) continue; const h=+f.props.render_height||0, mn=+f.props.render_min_height||0, col=f.props.colour; let cur=null;
    for (const r0 of f.geom) { const r=[]; for (const p of r0) { const q=r[r.length-1]; if (!q||q[0]!==p[0]||q[1]!==p[1]) r.push(p); } if (r.length>1&&r[0][0]===r[r.length-1][0]&&r[0][1]===r[r.length-1][1]) r.pop(); if (r.length<3) continue;
      let a=0; for (let i=0,j=r.length-1;i<r.length;j=i++) a+=r[j][0]*r[i][1]-r[i][0]*r[j][1]; a/=2; if (a>0) { let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9,cx=0,cy=0; for (const p of r) { if (p[0]<x0) x0=p[0]; if (p[0]>x1) x1=p[0]; if (p[1]<y0) y0=p[1]; if (p[1]>y1) y1=p[1]; cx+=p[0]; cy+=p[1]; } cur=null; if (x1<=0||y1<=0||x0>=E||y0>=E) continue; cur={r,d:[],a:a*m2,h,mn,col,c:[cx/r.length,cy/r.length],b:[x0,y0,x1,y1],kes:x0<0||y0<0||x1>E||y1>E}; B.push(cur);
        const i=Math.max(0,Math.min(IZ-1,cur.c[0]/E*IZ|0)), j=Math.max(0,Math.min(IZ-1,cur.c[1]/E*IZ|0)); if (!mn) iz[j*IZ+i]+=cur.a; if (h!==5&&h>2&&!mn&&cur.a>40) bilinen.push(h); }
      else if (cur&&a<0) { cur.d.push(r); cur.a+=a*m2; } } }
  if (!B.length) return null; const huc=(W/IZ)**2, yog=c=>{ let s=0,k=0; const i=c[0]/E*IZ|0, j=c[1]/E*IZ|0; for (let b=-1;b<2;b++) for (let a=-1;a<2;a++) { const x=i+a,y=j+b; if (x<0||y<0||x>=IZ||y>=IZ) continue; s+=iz[y*IZ+x]; k++; } return k?s/(k*huc):0; };
  bilinen.sort((a,b)=>a-b); const orta=bilinen.length>25&&bilinen.length>B.length*.12?bilinen[bilinen.length*.6|0]:0, lat=la0/D, lon=((o.x+.5)/N14*360-180);
  const ic=(p,r)=>{ let k=false; for (let i=0,j=r.length-1;i<r.length;j=i++) if ((r[i][1]>p[1])!==(r[j][1]>p[1])&&p[0]<(r[j][0]-r[i][0])*(p[1]-r[i][1])/(r[j][1]-r[i][1])+r[i][0]) k=!k; return k; };
  const tugla=lat>49.4&&lat<57&&lon>-6.5&&lon<12.5, kuzey=Math.abs(lat)>36;
  const PAL=[[226,218,204],[214,203,184],[233,229,221],[203,186,163],[192,196,198],[219,207,196],[222,196,166],[208,212,210]], TUG=[[178,136,118],[190,152,132],[160,122,108],[204,180,158],[216,206,190],[182,146,128],[198,168,146]], CAM=[[126,148,168],[112,136,154],[150,166,178],[104,124,142],[142,156,160],[170,180,186]];
  /* 2. yükseklik, tür, renk */
  const S=[]; for (const b of B) { if (o.sil&&o.sil.some(q=>Math.hypot(b.c[0]-q[0],b.c[1]-q[1])<q[2])) continue; const u=hash(b.r[0][0]*7+b.b[2],b.r[0][1]*5+b.b[3]), u2=hash(b.b[0]+91,b.b[1]+17), y=yog(b.c); let h=b.h, kest=h===5&&!b.mn;
    if (o.bos&&o.bos.length) { let cak=false; for (const p of o.bos) if (p[0]>=b.b[0]&&p[0]<=b.b[2]&&p[1]>=b.b[1]&&p[1]<=b.b[3]&&(b.a<p[2])&&ic(p,b.r)) { cak=true; break; } if (cak) continue; }
    if (kest) { const a=b.a; if (a<22) h=2.6; else if (a>4500) h=y>.3?15+u*5:o.hava?16+u*4:10+u*3; else if (a>1200) h=y>.3?12+u*8:8+u*3; else if (y<.1) h=5.6+u*2.6; else if (y<.24) h=6.4+u*4.4; else if (y<.36) h=9+u*6; else h=12.5+u*7.5; if (a<60&&h>8) h=3+u*5; if (orta&&a>60) h=h*.55+orta*(.8+u*.4)*.45; }
    /* havaalanı yapısı: taksi yoluna ya da park yerine 130 m'den (büyükse 350 m'den) yakın geniş bina. Haritadaki yükseklik en yüksek çatınındır, bütün binaya uygulanınca apartman gibi durur */
    const ter=!b.mn&&b.a>1500&&h<60&&o.bos&&o.bos.length&&b.r.some(p=>o.bos.some(q=>!q[3]&&Math.hypot(p[0]-q[0],p[1]-q[1])*kx<(b.a>4000?350:130))); if (ter&&h>14) h=14+(h-14)*.4;
    if (h-b.mn<1.6&&!b.mn) continue; if (h<=b.mn) continue; b.h=h; b.u=u;
    let t=1, c=renk(b.col), ust=null; if (rgb) { let s=[0,0,0]; const P=[b.c,...[0,1,2,3].map(i=>{ const p=b.r[i*b.r.length>>2]; return [(p[0]+b.c[0])/2,(p[1]+b.c[1])/2]; })]; for (const p of P) { const q=pik(p[0],p[1]); s=s.map((v,i)=>v+q[i]/5); } ust=s; } b.ust=ust;
    const buyuk=b.a>3500&&h<26; if (h>78||(h>36&&u2<.45)) t=2; if (buyuk&&!(y>.34)) t=o.hava&&b.a>6000?2:3; if (h<4.2&&b.a<60) t=3; if (h-b.mn>28&&b.a<(h-b.mn)*4.2&&!(h>160)) t=4; if (ter) t=6;
    if (!c) { const P=t===2?CAM:t===3||t===6?[[196,199,200],[178,182,184],[208,204,196],[160,168,174]]:tugla&&h<30?TUG:PAL; c=P[u2*P.length|0].slice(); if (ust&&t===1) { const g=(ust[0]+ust[1]+ust[2])/3||90; c=c.map((v,i)=>v*(.84+.16*Math.min(1.5,ust[i]/g))); } if (t===1) { const k=.9+u*.16; c=c.map(v=>Math.min(242,v*k)); } }
    b.t=t; b.col=c; b.on=Math.sqrt(b.a)*(h-b.mn*.4)+(b.mn||h>45?900:0); S.push(b); }
  S.sort((a,b)=>b.on-a.on);
  /* 3. köşeler: 20 bayt. konum+u (i16x4), yükseklik+tohum (i16x2), renk+tür (u8x4), normal (i8x4) */
  let cap=1<<15, buf=new ArrayBuffer(cap*20), dv=new DataView(buf), i16=new Int16Array(buf), u8=new Uint8Array(buf), i8=new Int8Array(buf), nv=0, ix=new Uint32Array(1<<16), ni=0, hmax=0; const lod=[];
  const K=(x,y,z,u,v,sd,c,t,nx,ny,nz)=>{ if (nv>=cap) { cap*=2; const b2=new ArrayBuffer(cap*20); new Uint8Array(b2).set(u8); buf=b2; i16=new Int16Array(buf); u8=new Uint8Array(buf); i8=new Int8Array(buf); } const a=nv*10, b=nv*20; i16[a]=Math.round(x*20); i16[a+1]=Math.round(y*20); i16[a+2]=Math.round((z-taban)*10); i16[a+3]=Math.round(u*10); i16[a+4]=Math.round(v*10); i16[a+5]=sd; u8[b+12]=c[0]; u8[b+13]=c[1]; u8[b+14]=c[2]; u8[b+15]=t; i8[b+16]=Math.round(nx*127); i8[b+17]=Math.round(ny*127); i8[b+18]=Math.round(nz*127); return nv++; };
  const U=(a,b,c)=>{ if (ni+3>ix.length) { const t=new Uint32Array(ix.length*2); t.set(ix); ix=t; } ix[ni++]=a; ix[ni++]=b; ix[ni++]=c; };
  const yuz=(P,c,t,h0,sd)=>{ const [a,b,d]=P, u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]], w=[d[0]-a[0],d[1]-a[1],d[2]-a[2]]; let x=u[1]*w[2]-u[2]*w[1], y=u[2]*w[0]-u[0]*w[2], z=u[0]*w[1]-u[1]*w[0]; const l=Math.hypot(x,y,z)||1, s=z<0?-1:1; x*=s/l; y*=s/l; z*=s/l; const I=P.map(p=>K(p[0],p[1],p[2],0,p[2]-h0,sd,c,t,x,y,z)); for (let i=2;i<I.length;i++) s>0?U(I[0],I[i-1],I[i]):U(I[0],I[i],I[i-1]); };
  const E1=o.esik||[330,130], top=o.kose||170000; let li=0;
  for (const b of S) { while (li<2&&b.on<E1[li]) { lod.push(ni); li++; } if (nv>top) break; if (o.yalin&&b.on<E1[0]*.6) break;
    const g=yer(b.c[0],b.c[1]), sd=b.t===6?Math.round(b.h*100):b.u*32767|0, r=b.r.map(p=>px(p[0],p[1])), z1=g+b.h, c=b.col, t=b.t; let gm=g; for (let i=0;i<b.r.length;i+=Math.max(1,b.r.length>>3)) gm=Math.min(gm,yer(b.r[i][0],b.r[i][1])); const z0=b.mn?g+b.mn:gm-3.5; if (b.h>hmax) hmax=b.h;
    /* kırma ya da beşik çatı: dört köşeli küçük binalar */
    let cati=null, sac=b.h; if (r.length===4&&!b.d.length&&!b.mn&&!b.kes&&b.h<=21&&b.a>28&&b.a<620) { const l0=Math.hypot(r[1][0]-r[0][0],r[1][1]-r[0][1]), l1=Math.hypot(r[2][0]-r[1][0],r[2][1]-r[1][1]), l2=Math.hypot(r[3][0]-r[2][0],r[3][1]-r[2][1]), l3=Math.hypot(r[0][0]-r[3][0],r[0][1]-r[3][1]), dk=Math.abs((r[1][0]-r[0][0])*(r[2][0]-r[1][0])+(r[1][1]-r[0][1])*(r[2][1]-r[1][1]))/(l0*l1+1e-6);
      const us=b.ust, kirmizi=us&&us[0]>us[1]*1.17&&us[0]>us[2]*1.28&&us[0]>70, uygun=kirmizi||(kuzey&&b.h<=12&&yog(b.c)<.42); if (uygun&&dk<.3&&Math.abs(l0-l2)<.22*Math.max(l0,l2)&&Math.abs(l1-l3)<.22*Math.max(l1,l3)&&Math.min(l0,l1)>3.6) { const kisa=Math.min(l0,l1), uzun=Math.max(l0,l1), sira=kuzey&&kisa<7.8&&uzun<15&&uzun/kisa>1.15&&b.h<=13; cati={ilk:(l0>=l1)!==sira,kirma:!sira&&(kirmizi?b.u>.25:b.u>.6),w:sira?uzun:kisa}; const rh=Math.max(1,Math.min(4.6,cati.w*.3)); sac=Math.max(2.4,b.h-rh*.55); cati.rh=rh; } }
    const ze=g+sac, duvar=r3=>{ let u=0; const m=r3.length; for (let i=0;i<m;i++) { const p=r3[i], q=r3[(i+1)%m], dx=q[0]-p[0], dy=q[1]-p[1], l=Math.hypot(dx,dy); if (l<.15) continue; const nx=-dy/l, ny=dx/l, a=K(p[0],p[1],z0,u,z0-g,sd,c,t,nx,ny,0), b1=K(q[0],q[1],z0,u+l,z0-g,sd,c,t,nx,ny,0), c1=K(q[0],q[1],ze,u+l,sac,sd,c,t,nx,ny,0), d1=K(p[0],p[1],ze,u,sac,sd,c,t,nx,ny,0); U(a,c1,b1); U(a,d1,c1); u+=l; if (u>2900) u=0; } };
    duvar(r); const ub=b.ust||c;
    if (cati) { const P=cati.ilk?r:[r[1],r[2],r[3],r[0]], m0=[(P[0][0]+P[3][0])/2,(P[0][1]+P[3][1])/2], m1=[(P[1][0]+P[2][0])/2,(P[1][1]+P[2][1])/2], zr=ze+cati.rh, L0=Math.hypot(m1[0]-m0[0],m1[1]-m0[1]), k=cati.kirma?Math.min(.46,cati.w*.5/L0):0, a=[m0[0]+(m1[0]-m0[0])*k,m0[1]+(m1[1]-m0[1])*k,zr], d=[m1[0]+(m0[0]-m1[0])*k,m1[1]+(m0[1]-m1[1])*k,zr], Q=P.map(p=>[p[0],p[1],ze]), tt=cati.kirma?0:t===1?4:t;
      yuz([Q[0],Q[1],d,a],ub,0,g,sd); yuz([Q[2],Q[3],a,d],ub,0,g,sd); for (const [x,y,z] of [[Q[3],Q[0],a],[Q[1],Q[2],d]]) { if (cati.kirma) yuz([x,y,z],ub,0,g,sd); else { const dx=y[0]-x[0], dy=y[1]-x[1], l=Math.hypot(dx,dy)||1; const i0=K(x[0],x[1],x[2],0,sac,sd,c,4,-dy/l,dx/l,0), i1=K(y[0],y[1],y[2],l,sac,sd,c,4,-dy/l,dx/l,0), i2=K(z[0],z[1],z[2],l/2,sac+cati.rh,sd,c,4,-dy/l,dx/l,0); U(i0,i2,i1); } } }
    else { const fl=[], hl=[]; for (const p of r) fl.push(p[0],p[1]); for (const d of b.d) { if (d.length<3) continue; hl.push(fl.length/2); const q=d.map(p=>px(p[0],p[1])); for (const p of q) fl.push(p[0],p[1]); duvar(q); } const T=earcut(fl,hl.length?hl:undefined,2), i0=nv; for (let i=0;i<fl.length;i+=2) K(fl[i],fl[i+1],z1,0,b.h,sd,ub,b.h>45||b.mn>20?5:0,0,0,1); for (let i=0;i<T.length;i+=3) { const a=T[i]*2,d=T[i+1]*2,e=T[i+2]*2, cr=(fl[d]-fl[a])*(fl[e+1]-fl[a+1])-(fl[d+1]-fl[a+1])*(fl[e]-fl[a]); cr>0?U(i0+T[i],i0+T[i+1],i0+T[i+2]):U(i0+T[i],i0+T[i+2],i0+T[i+1]); } }
  }
  while (lod.length<2) lod.push(ni); if (!ni) return null;
  return {v:buf.slice(0,nv*20),i:ix.slice(0,ni).buffer,nv,ni,lod,taban,W,H:Hm,hmax,bina:S.length,lat:la0,lon:lon*D};
}
