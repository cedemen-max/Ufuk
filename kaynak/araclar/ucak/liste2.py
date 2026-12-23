from yollar import *
from oku import *; from bak import run; import sys,time
R=MODEL+'/ham/'
def im(d,f):
    p=R+d+'/'+f
    if not os.path.exists(p) or not os.path.getsize(p): return None
    try: i=Image.open(p); i.load(); return i
    except Exception as e: print('resim',p,e); return None
D={'concorde':('Concorde',['concorde.ac']),'f15':('F-15',['f15c.ac']),'f16':('f16',['f16.ac']),'dhc6':('dhc6',['dhc-6.ac','floats.ac']),'c17':('C-17',['C-17.ac']),'an124':('an-124',['An-124.ac']),'c130':('C130',['c130.ac']),'pitts':('pittss1c',['s1c.ac']),'c172':('c172p',['c172-common.ac'])}
def load(k):
    d,F=D[k]; pr=[]
    for f in F: pr+=ac(R+d+'/'+f)
    for p in pr:   # AC: x geri, y yukarı, z sol?  -> z burun, x sol kanat
        for a in('p','n'): q=p[a]; p[a]=np.stack([-q[:,2],q[:,1],q[:,0]],1)
    tx={t:im(d,t) for t in {p['tex'] for p in pr if p['tex']}}; return pr,{a:b for a,b in tx.items() if b is not None}
if __name__=='__main__':
    jobs=[]; os.makedirs(GECICI,exist_ok=True)
    for a in sys.argv[1].split(','):
        t=time.time(); pr,tx=load(a); glb2(pr,tx,f'{GECICI}/m_{a}.glb'); print(a,'uc',sum(len(p['p'])//3 for p in pr),'parca',len(pr),{k:v.size for k,v in tx.items()},round(time.time()-t,1)); jobs.append((f'{GECICI}/m_{a}.glb',[[40,18,1.25],[215,25,1.25],[90,4,1.25],[5,70,1.5]],f'/tmp/b_{a}.png'))
    run(jobs,440,280); ims=[Image.open(j[2]) for j in jobs]; o=Image.new('RGB',(ims[0].width,sum(i.height for i in ims))); y=0
    for i in ims: o.paste(i,(0,y)); y+=i.height
    o.save('/tmp/liste.png')
