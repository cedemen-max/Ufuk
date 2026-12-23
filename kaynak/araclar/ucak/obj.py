from yollar import *
from oku import *; import sys
from collections import OrderedDict
R=MODEL+'/ham/'
for f in sys.argv[1:]:
    pat=None
    if ':' in f: f,pat=f.split(':')
    pr=ac(R+f); d=OrderedDict()
    for p in pr:
        k=(p['name'].split('/')[-1][:28],p['mat'][:14],(p['tex'] or '')[-22:]); e=d.setdefault(k,[0,p['p'].min(0),p['p'].max(0)]); e[0]+=len(p['p'])//3; e[1]=np.minimum(e[1],p['p'].min(0)); e[2]=np.maximum(e[2],p['p'].max(0))
    A=np.concatenate([p['p'] for p in pr]); print('==',f,'uc',sum(v[0] for v in d.values()),A.min(0).round(1),A.max(0).round(1),len(d))
    for k,v in d.items():
        if pat is None or re.search(pat,k[0],re.I): print('  ',v[0],*k,v[1].round(1).tolist(),v[2].round(1).tolist())
