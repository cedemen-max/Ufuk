import os
BURA=os.path.dirname(os.path.abspath(__file__)); KK=os.path.normpath(BURA+'/../..'); DEPO=os.path.dirname(KK)
import json,struct,sys
import numpy as np
def oku(p):
    b=open(p,'rb').read(); n=struct.unpack('<I',b[12:16])[0]; J=json.loads(b[20:20+n]); o=20+n; bl=struct.unpack('<I',b[o:o+4])[0]; B=b[o+8:o+8+bl]
    def acc(i):
        a=J['accessors'][i]; v=J['bufferViews'][a['bufferView']]; off=v.get('byteOffset',0)+a.get('byteOffset',0)
        return np.frombuffer(B,dtype=np.float32,count=a['count']*3,offset=off).reshape(-1,3)
    out={}
    for nd in J['nodes']:
        if 'mesh' not in nd: continue
        P=[acc(pr['attributes']['POSITION']) for pr in J['meshes'][nd['mesh']]['primitives']]
        out[nd.get('name')]=np.concatenate(P)
    return out
for k in ['dargovde','genisgovde','dev','supersonik','isjeti','turboprop','kargo','savas','deniz','egitim','akrobasi','planor','helikopter']:
    N=oku(f'{DEPO}/u/{k}.glb'); g=N.get('govde'); t=N.get('takim')
    # karın: merkez hattında (|x|<0.25) gövdenin en alt noktası, uzunluk boyunca
    s=f'{k}: nodes={list(N)} '
    if t is not None:
        # ana teker: |x| büyük olan noktalar
        lat=np.abs(t[:,0]); m=t[lat>0.25*lat.max()]; nz=t[lat<0.25*lat.max()]
        s+=f'main z={m[:,2].min():.2f}..{m[:,2].max():.2f} x={lat.max():.2f} ybot={t[:,1].min():.2f}; nose z={nz[:,2].min() if len(nz) else 0:.2f}..{nz[:,2].max() if len(nz) else 0:.2f} '
    if g is not None:
        c=g[np.abs(g[:,0])<0.3]
        for z in ([0,3,6,10] if k in('dargovde','genisgovde','dev','kargo','supersonik') else [0,1,2,3]):
            w=c[np.abs(c[:,2]-z)<1.0]
            if len(w): s+=f'| z{z}:yb={w[:,1].min():.2f}'
    print(s)
print('---')
M=json.load(open(KK+'/modeller/ucak_meta.json')); R={}
for k in M:
    N=oku(f'{DEPO}/u/{k}.glb'); g=N['govde']; t=N.get('takim'); L=M[k]['len']
    if t is not None:
        lat=np.abs(t[:,0]); m=t[lat>0.25*lat.max()]; zm=float((m[:,2].min()+m[:,2].max())/2); xm=float(np.percentile(lat[lat>0.25*lat.max()],50)); zf=float(m[:,2].max())
    else:
        zm=0.0; xm=0.0; zf=0.0
    zc=zf+max(1.6,0.13*L)
    for w in (0.3,0.6,1.0,1.5):
        c=g[(np.abs(g[:,0])<w)&(np.abs(g[:,2]-zc)<max(0.6,0.04*L))]
        if len(c)>3: break
    yb=float(c[:,1].min()) if len(c) else -M[k]['gobek']
    R[k]=dict(kam=[0,round(yb-0.12,2),round(zc,2)],tz=round(zm,2),tx=round(xm,2))
    print(k,R[k],'w',w)
json.dump(R,open(BURA+'/kam.json','w'))
