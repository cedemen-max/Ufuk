from yollar import *
from oku import *; from bak import run; import sys
A=sys.argv[1].split(','); jobs=[]
for a in A:
    pr,im=glb1(f'{MODEL}/fr24/models/{a}.glb'); glb2(pr,im,f'/tmp/m_{a}.glb'); os.system(f'mkdir -p {GECICI} && cp /tmp/m_{a}.glb {GECICI}/'); jobs.append((f'{GECICI}/m_{a}.glb',[[40,18,1.25],[215,25,1.25],[90,4,1.25],[5,70,1.5]],f'/tmp/b_{a}.png'))
    print(a,'uc',sum(len(p['p'])//3 for p in pr),'parca',len(pr))
run(jobs,440,280)
from PIL import Image as I
ims=[I.open(j[2]) for j in jobs]; H=sum(i.height for i in ims); o=I.new('RGB',(ims[0].width,H)); y=0
for i in ims: o.paste(i,(0,y)); y+=i.height
o.save('/tmp/liste.png')
