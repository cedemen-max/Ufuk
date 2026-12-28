// Zor inişlerin yolunu gerçek arazi (Terrarium z12) üstünde denetler: araziden yükseklik, dönüş yarıçapı, süre. Ağ ister. Kullanım: node test/zor_yol.mjs [id]
import fs from 'fs'; import {execFileSync} from 'child_process'; import os from 'os'; import path from 'path';
const K=path.dirname(new URL(import.meta.url).pathname)+'/..', al=(f,s)=>fs.readFileSync(K+'/src/'+f,'utf8').split(s)[0], {ZORLAR,zorYol}=new Function(al('tur.js','/*TUR_VERI_SON*/')+al('inis.js','/*ZOR_VERI_SON*/')+';return {ZORLAR,zorYol}')(), O=os.tmpdir()+'/tur_ter'; fs.mkdirSync(O,{recursive:true});
const VR={dargovde:140,genisgovde:152,isjeti:112,egitim:55,turboprop:105}, D=Math.PI/180, RW=fs.readFileSync(K+'/veri/runways.csv','utf8').split('\n').map(s=>s.replace(/"/g,'').split(','));
const py=`import sys,json,math,numpy as np
from PIL import Image
C={};R=[]
for la,lo in json.load(sys.stdin):
  n=4096;x=(lo/math.pi+1)/2*n;y=(1-math.log(math.tan(la)+1/math.cos(la))/math.pi)/2*n;k=(int(x),int(y))
  if k not in C:
    a=np.asarray(Image.open('${O}/%d_%d.png'%k).convert('RGB')).astype(float);C[k]=a[...,0]*256+a[...,1]+a[...,2]/256-32768
  R.append(float(C[k][min(255,int((y%1)*256)),min(255,int((x%1)*256))]))
print(json.dumps(R))`;
let kotu=0; for (const T of ZORLAR) { if (process.argv[2]&&T.id!==process.argv[2]) continue;
  let en=null; for (const r of RW) { if (r[2]!==T.hv) continue; const A=[+r[9]*D,+r[10]*D], B=[+r[15]*D,+r[16]*D]; for (const [a,b,id] of [[A,B,r[8]],[B,A,r[14]]]) { const h=Math.atan2((b[1]-a[1])*Math.cos(a[0]),b[0]-a[0]), f=Math.atan2(Math.sin(h-T.hdg*D),Math.cos(h-T.hdg*D)), L=6371000*Math.hypot(b[0]-a[0],(b[1]-a[1])*Math.cos(a[0])); if (Math.abs(f)<.2&&(!en||L>en.L)) en={a,h,L,id}; } }
  const nk=T.nk||Math.min(320,en.L*.13,en.L*.22-160), aim={lat:en.a[0]+nk*Math.cos(en.h)/6371000,lon:en.a[1]+nk*Math.sin(en.h)/6371000/Math.cos(en.a[0]),hdg:en.h,el:0};
  let {P,L}=zorYol(T,aim); const Q=P.map(p=>[p[0],p[1]]); for (const [la,lo] of Q) { const n=4096, x=Math.floor((lo/Math.PI+1)/2*n), y=Math.floor((1-Math.log(Math.tan(la)+1/Math.cos(la))/Math.PI)/2*n), f=`${O}/${x}_${y}.png`; if (!fs.existsSync(f)) execFileSync('curl',['-sf','-m','20','-o',f,`https://s3.amazonaws.com/elevation-tiles-prod/terrarium/12/${x}/${y}.png`]); }
  const H=JSON.parse(execFileSync('python3',['-c',py],{input:JSON.stringify(Q),maxBuffer:1e8})), el=H[H.length-1]; let m=[1e9,0], r=[1e9,0]; P.forEach((p,i)=>{ const k=L-p[3], c=p[2]+el-H[i]; if (k>200&&c-Math.min(120,k*T.eg*.32)<m[0]) m=[c-Math.min(120,k*T.eg*.32),k,c]; if (i>4&&i<P.length-5) { const h=(a,b)=>Math.atan2((b[1]-a[1])*Math.cos(a[0]),b[0]-a[0]); let d=h(p,P[i+4])-h(P[i-4],p); d=Math.abs(Math.atan2(Math.sin(d),Math.cos(d))); const q=(P[i+4][3]-P[i-4][3])/2/Math.max(1e-6,d); if (q<r[0]) r=[q,k]; } });
  const v=VR[T.ucak]*.5144*1.05, ok=m[0]>0&&r[0]>v*v/(9.81*.5); kotu+=!ok; console.log(ok?'tamam':'SORUN',T.id,'pist',en.id,(en.h/D).toFixed(0)+'°',en.L|0,'m,',(L/1000).toFixed(1)+' km',(L/v/60).toFixed(1)+' dk, zemin',el|0,'en dar yer',(m[1]/1000).toFixed(2)+' km kala',m[2]|0,'m (pay '+(m[0]|0)+'), dönüş',r[0]|0,'m @',(r[1]/1000).toFixed(1),'en az',v*v/(9.81*.5)|0);
  if (process.argv[3]) for (let i=P.length-1;i>=0;i-=+process.argv[3]) console.log(((L-P[i][3])/1000).toFixed(2),P[i].slice(0,2).map(x=>(x/D).toFixed(4)).join(),P[i][2]+el|0,'arazi',H[i]|0); }
console.log(kotu?'SORUN '+kotu:'sorunsuz');
