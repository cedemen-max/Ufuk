"""Tavanla duvarın ek yerini kapatır: python3 ek_kapat.py turboprop,supersonik,isjeti
Tavan parçasının duvara değen kenarı duvardan 1-4 mm içerideydi, aradan gökyüzü ince çizgi gibi görünüyordu. Kenarı duvarın 15 mm arkasına, 5 mm aşağıya taşır.
kabin.py'de de düzeltildi; model yeniden üretilirse gerekmez. İkinci kez çalıştırmak zararsızdır (kenarı bulamaz)."""
import json,struct,sys,os,numpy as np
K=os.path.normpath(os.path.dirname(os.path.abspath(__file__))+'/../..'); T={5120:'i1',5121:'u1',5122:'<i2',5123:'<u2',5125:'<u4',5126:'<f4'}; N={'SCALAR':1,'VEC3':3,'VEC4':4}
KENAR={'turboprop':1.3297,'supersonik':1.3297,'isjeti':1.0717}   # tavan kenarının duvardaki yeri (yan, m); yükseklik 1.50
for id in sys.argv[1].split(','):
    for f in(f'{K}/modeller/kabin/i_{id}.glb',f'{K}/../u/i_{id}.glb'):
        d=bytearray(open(f,'rb').read()); n=struct.unpack('<I',d[12:16])[0]; g=json.loads(d[20:20+n]); say=0
        def acc(i):
            a=g['accessors'][i]; v=g['bufferViews'][a['bufferView']]; t=np.dtype(T[a['componentType']]); m=N[a['type']]; return np.ndarray((a['count'],m),t,d,28+n+v.get('byteOffset',0)+a.get('byteOffset',0),(v.get('byteStride',m*t.itemsize),t.itemsize))
        for q in g['nodes']:
            if 'mesh' not in q: continue
            s=np.array(q.get('scale',[1,1,1]),float); t=np.array(q.get('translation',[0,0,0]),float); e=q.get('extensions',{}).get('EXT_mesh_gpu_instancing')
            if e:
                A=e['attributes']; tr,sc=acc(A['TRANSLATION']),acc(A['SCALE']); k=next(i for i in range(len(sc)) if min(sc[i])>0); t=tr[k]*s; s=s*sc[k]
            for p in g['meshes'][q['mesh']]['primitives']:
                i=p['attributes']['POSITION']; a=g['accessors'][i]; P=acc(i); b=np.iinfo(P.dtype).max if a.get('normalized') else 1; w=P.astype(float)/b*s+t
                m=(abs(abs(w[:,0])-KENAR[id])<.0004)&(abs(w[:,1]-1.5)<.0004); w[m,0]=np.sign(w[m,0])*(KENAR[id]+.019); w[m,1]=1.495; y=(w[m]-t)/s*b; P[m]=np.round(y) if b>1 else y; say+=int(m.sum())
                assert np.all(P.min(0)>=np.array(a['min'])-1e-4) and np.all(P.max(0)<=np.array(a['max'])+1e-4)
        open(f,'wb').write(d); print(id,os.path.relpath(f,K),'kose',say)
