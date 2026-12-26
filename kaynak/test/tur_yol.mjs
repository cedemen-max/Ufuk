// Tur yollarını gerçek arazi (Terrarium z12) üstünde denetler: araziden en az yükseklik, dönüş yarıçapı, durak sırası. Ağ ister. Kullanım: node test/tur_yol.mjs [id]
import fs from 'fs'; import {execFileSync} from 'child_process'; import os from 'os'; import path from 'path'; import {createRequire} from 'module';
const K=path.dirname(new URL(import.meta.url).pathname)+'/..', s=fs.readFileSync(K+'/src/tur.js','utf8').split('/*TUR_VERI_SON*/')[0];
const {TURLAR,turYol}=new Function(s+';return {TURLAR,turYol}')(); const O=os.tmpdir()+'/tur_ter'; fs.mkdirSync(O,{recursive:true});
const py=`import sys,json,numpy as np
from PIL import Image
P=json.load(sys.stdin);import math
C={};R=[]
for la,lo in P:
  n=4096;x=(lo/math.pi+1)/2*n;y=(1-math.log(math.tan(la)+1/math.cos(la))/math.pi)/2*n;k=(int(x),int(y))
  if k not in C:
    a=np.asarray(Image.open('${O}/%d_%d.png'%k).convert('RGB')).astype(float);C[k]=a[...,0]*256+a[...,1]+a[...,2]/256-32768
  R.append(float(C[k][min(255,int((y%1)*256)),min(255,int((x%1)*256))]))
print(json.dumps(R))`;
let kotu=0; for (const T of TURLAR) { if (process.argv[2]&&T.id!==process.argv[2]) continue; const P=turYol(T), Q=P.map(p=>[p[0],p[1]]).concat(T.D.map(d=>[d.lat,d.lon])); 
  for (const [la,lo] of Q) { const n=4096, x=Math.floor((lo/Math.PI+1)/2*n), y=Math.floor((1-Math.log(Math.tan(la)+1/Math.cos(la))/Math.PI)/2*n), f=`${O}/${x}_${y}.png`; if (!fs.existsSync(f)) execFileSync('curl',['-sf','-m','20','-o',f,`https://s3.amazonaws.com/elevation-tiles-prod/terrarium/12/${x}/${y}.png`]); }
  const H=JSON.parse(execFileSync('python3',['-c',py],{input:JSON.stringify(Q),maxBuffer:1e8})); let en=[1e9,0], r=1e9, eg=0; P.forEach((p,i)=>{ const c=p[2]-H[i]; if (c<en[0]) en=[c,p[3]]; if (i>3&&i<P.length-4) { const A=P[i-3],B=P[i+3],h=(a,b)=>Math.atan2((b[1]-a[1])*Math.cos(a[0]),b[0]-a[0]); let d=h(p,B)-h(A,p); d=Math.atan2(Math.sin(d),Math.cos(d)); r=Math.min(r,(B[3]-A[3])/2/Math.max(1e-6,Math.abs(d))); eg=Math.max(eg,Math.abs(B[2]-A[2])/(B[3]-A[3])); } });
  const ok=en[0]>150&&r>T.v*T.v/4.5; kotu+=!ok; console.log(ok?'tamam':'SORUN',T.id,(T.L/1000).toFixed(1)+' km',(T.L/T.v/60).toFixed(1)+' dk','araziden en az',en[0]|0,'m @',(en[1]/1000).toFixed(1),'en dar dönüş',r|0,'m eğim',eg.toFixed(2));
  if (process.argv[3]) for (let i=0;i<P.length;i+=Math.ceil(500/60)) console.log((P[i][3]/1000).toFixed(1),P[i].slice(0,2).map(x=>(x*180/Math.PI).toFixed(4)).join(),P[i][2]|0,'arazi',H[i]|0);
  T.D.forEach((d,i)=>console.log('   ',(d.s/1000).toFixed(1).padStart(5),'km yan',(d.yan|0)+' m',(()=>{ const j=P.findIndex(p=>p[3]>=d.s-1200), a=P[Math.max(0,j)], b=P[Math.max(0,j)+2], k=Math.cos(a[0]), y=(b[1]-a[1])*k*(d.lat-a[0])-(b[0]-a[0])*(d.lon-a[1])*k, sag=y<0, t=/sağ/i.test(d.tr)?1:/sol/i.test(d.tr)?0:null; if (t!==null&&t!=sag) kotu++; return (sag?'sağda':'solda')+(t!==null&&t!=sag?' METİN TERS':''); })(),'zemin',H[P.length+i]|0,d.ad)); }
console.log(kotu?'SORUN '+kotu:'sorunsuz');
