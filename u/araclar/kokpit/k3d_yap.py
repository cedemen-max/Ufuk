import sys, json, time
import os; BURA=os.path.dirname(os.path.abspath(__file__)); KK=os.path.normpath(BURA+'/../..'); sys.path.insert(0,BURA)
import k3d_cekirdek as K
from k3d_aileler import *
M=json.load(open(KK+'/modeller/ucak_meta.json'))
T={
 'dargovde':dict(aile='yolcu',W=1.12,renk='#6f7d88',on=.8,eky=.19,motor=2,alt=1,yankol=1),
 'genisgovde':dict(aile='yolcu',W=1.22,renk='#5d6a74',on=.84,eky=.2,alt=1,motor=2,yankol=1),
 'dev':dict(aile='yolcu',W=1.3,renk='#7c858c',on=.86,eky=.2,alt=1,motor=4,yankol=1),
 'kargo':dict(aile='yolcu',W=1.2,renk='#4a4a46',on=.84,eky=.19,alt=1,motor=4),
 'turboprop':dict(aile='yolcu',W=.92,renk='#5f6a72',on=.74,eky=.17,motor=2,alt=1),
 'isjeti':dict(aile='is',W=.78,renk='#26292d',on=.7,deri='#c9b493',motor=2),
 'supersonik':dict(aile='analog',W=.95,renk='#3a4046',on=.76,motor=4),
 'savas':dict(aile='savas',renk='#30363b'),
 'egitim':dict(aile='ga',okul=1,renk='#2a2c2e',ic='#d8d0bf'),
 'deniz':dict(aile='ga',renk='#383d41',ic='#b9c2c8',cift=1),
 'akrobasi':dict(aile='kanat',renk='#18191a',kanat='#e9ecee'),
 'planor':dict(aile='planor',renk='#e2e5e6'),
 'helikopter':dict(aile='heli',renk='#2b3035'),
}
F={'yolcu':yolcu,'is':yolcu,'analog':yolcu,'savas':savas,'ga':ga,'kanat':kabarcik,'planor':kabarcik,'heli':heli}
for id in sys.argv[1].split(','):
    t=dict(T[id]); e=M[id]['eye']; t['cl']=0 if t['aile'] in('savas','planor','kanat') else e[0]
    t0=time.time(); K.sifirla(); K.E[:]=[e[0],e[1],e[2]]
    (egitim if t.get('okul') else F[t['aile']])(t); K.META['aile']=t['aile']; K.META['cl']=t['cl']
    tri=K.pisir('k_'+id, 2048 if t['aile'] in('yolcu','is','analog') or t.get('okul') else 1024, 16)
    print(id,'üçgen',tri,'süre %.0fs'%(time.time()-t0),flush=True)
