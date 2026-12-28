// Görevlerin otopilot yolunu gerçek arazi (Terrarium z12) üstünde denetler: araziden yükseklik, dönüş yarıçapı, süre. Ağ ister. Kullanım: node test/gorev_yol.mjs [id] [adım m]
import fs from 'fs'; import {execFileSync} from 'child_process'; import os from 'os'; import path from 'path';
const K=path.dirname(new URL(import.meta.url).pathname)+'/..', al=(f,s)=>fs.readFileSync(K+'/src/'+f,'utf8').split(s)[0], {GOREVLER,turYol}=new Function(al('tur.js','/*TUR_VERI_SON*/')+al('gorev.js','/*GOREV_VERI_SON*/')+';return {GOREVLER,turYol}')(), O=os.tmpdir()+'/tur_ter', D=Math.PI/180; fs.mkdirSync(O,{recursive:true});
const py=`import sys,json,math,numpy as np
from PIL import Image
C={};R=[]
for la,lo in json.load(sys.stdin):
  n=4096;x=(lo/math.pi+1)/2*n;y=(1-math.log(math.tan(la)+1/math.cos(la))/math.pi)/2*n;k=(int(x),int(y))
  if k not in C:
    a=np.asarray(Image.open('${O}/%d_%d.png'%k).convert('RGB')).astype(float);C[k]=a[...,0]*256+a[...,1]+a[...,2]/256-32768
  R.append(float(C[k][min(255,int((y%1)*256)),min(255,int((x%1)*256))]))
print(json.dumps(R))`, m=(a,b)=>6371000*Math.hypot(b[0]-a[0],(b[1]-a[1])*Math.cos(a[0]));
let kotu=0; for (const T of GOREVLER) { if (!T.yol||process.argv[2]&&T.id!==process.argv[2]) continue; const q={yol:[...T.yol,T.yol[0]],d:[]}, P=turYol(q);
  for (const [la,lo] of P) { const n=4096, x=Math.floor((lo/Math.PI+1)/2*n), y=Math.floor((1-Math.log(Math.tan(la)+1/Math.cos(la))/Math.PI)/2*n), f=`${O}/${x}_${y}.png`; if (!fs.existsSync(f)) execFileSync('curl',['-sf','-m','20','-o',f,`https://s3.amazonaws.com/elevation-tiles-prod/terrarium/12/${x}/${y}.png`]); }
  const H=JSON.parse(execFileSync('python3',['-c',py],{input:JSON.stringify(P.map(p=>[p[0],p[1]])),maxBuffer:1e8})), N=P.length-1, h=(a,b)=>Math.atan2((b[1]-a[1])*Math.cos(a[0]),b[0]-a[0]); let e=[1e9],r=[1e9],t=[0];
  P.forEach((p,i)=>{ const su=(T.su||[]).some(c=>m(p,[c[0]*D,c[1]*D])<c[2]); if (!su&&p[2]-H[i]<e[0]&&!(T.su&&H[i]<1)) e=[p[2]-H[i],p[3]]; const a=P[(i-4+N)%N], b=P[(i+4)%N]; let d=h(p,b)-h(a,p); d=Math.abs(Math.atan2(Math.sin(d),Math.cos(d))); const q=(m(a,p)+m(p,b))/2/Math.max(1e-6,d); if (q<r[0]) r=[q,p[3]]; const g=(b[2]-p[2])/Math.max(1,m(p,b)); if (Math.abs(g)>Math.abs(t[0])) t=[g,p[3]]; });
  const enaz=T.v*T.v/(9.81*Math.tan(28*D))/1.25, ok=e[0]>25&&r[0]>enaz*.65&&Math.abs(t[0])<.12; kotu+=!ok; console.log(ok?'tamam':'SORUN',T.id,(q.L/1000).toFixed(1)+' km',(q.L/T.v/60).toFixed(1)+' dk, araziye en yakın',e[0]|0,'m @',(e[1]/1000).toFixed(1),'dönüş',r[0]|0,'m @',(r[1]/1000).toFixed(1),'en az',enaz|0,'en dik %'+(t[0]*100).toFixed(1),'@',(t[1]/1000).toFixed(1));
  if (process.argv[3]) for (let i=0,s=-1e9;i<=N;i++) if (P[i][3]-s>=+process.argv[3]) { s=P[i][3]; console.log((s/1000).toFixed(2),(s/q.L).toFixed(3),P[i].slice(0,2).map(x=>(x/D).toFixed(4)).join(),P[i][2]|0,'arazi',H[i]|0); } }
console.log(kotu?'SORUN '+kotu:'sorunsuz');
