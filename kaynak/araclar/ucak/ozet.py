from yollar import *
from oku import *; import sys
from collections import OrderedDict
R=MODEL+'/ham/'
for f in sys.argv[1:]:
    pr=ac(R+f); d=OrderedDict()
    for p in pr:
        k=p['name'].split('/')[-1][:24]; e=d.setdefault(k,[0,p['p'].min(0),p['p'].max(0),set()]); e[0]+=len(p['p'])//3; e[1]=np.minimum(e[1],p['p'].min(0)); e[2]=np.maximum(e[2],p['p'].max(0)); e[3].add((p['mat'][:8]+('*%.1f'%p['color'][3] if p['color'][3]<1 else ''))+('/'+p['tex'].split('/')[-1][:9] if p['tex'] else ''))
    A=np.concatenate([p['p'] for p in pr]); print('==',f,A.min(0).round(1),A.max(0).round(1),len(d)); 
    print(' | '.join(f"{k} {v[0]} {'/'.join('%g'%x for x in v[1].round(1))}:{'/'.join('%g'%x for x in v[2].round(1))} {','.join(sorted(v[3]))[:34]}" for k,v in d.items()))
