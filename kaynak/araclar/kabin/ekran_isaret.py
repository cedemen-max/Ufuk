"""Kabin modelindeki ekranları canlı görüntüye hazırlar: python3 ekran_isaret.py [bak] ../../../u/i_*.glb
Işık atlasında ekran resimlerini (ekran, ekran2, ekran3) taşıyan dörtgenleri bulur. Bütün doku koordinatlarının u'sunu yarıya
indirir (KHR_texture_transform geri açar), ekranların köşelerini u=.51..1 bölgesine taşır: kabin.js gölgelendiricisi u>.505 görünce canlı ekranı çizer.
kabin_paket.py'den sonra bir kez çalıştırılır; işaretli modele dokunmaz. Ekran resimleri /tmp/kabin_r'den okunur (kabin.py üretir)."""
import json,struct,sys,io,numpy as np
from PIL import Image
from collections import defaultdict
bak='bak' in sys.argv; W,H=64,38
RES={k:np.asarray(Image.open(f'/tmp/kabin_r/{k}.png').convert('RGB').resize((W,H),Image.BOX),float) for k in('ekran','ekran2','ekran3','ufuk')}
ESIK={'ekran':.47,'ekran2':.85,'ekran3':.85,'ufuk':9}   # ufuk: yapay ufuk resmi, canlı ekran olmaz
nrm=lambda a:(a-a.mean((0,1)))/(a.std()+1e-6)
RES={k:nrm(v) for k,v in RES.items()}
CT={5121:'u1',5123:'<u2',5125:'<u4',5126:'<f4',5122:'<i2',5120:'i1'}
for f in [a for a in sys.argv[1:] if a!='bak']:
    b=bytearray(open(f,'rb').read()); n=struct.unpack('<I',b[12:16])[0]; g=json.loads(b[20:20+n]); o0=28+n
    if g.get('asset',{}).get('extras',{}).get('ekran'): print(f,'zaten işaretli'); continue
    def oku(i):
        a=g['accessors'][i]; v=g['bufferViews'][a['bufferView']]; k={'SCALAR':1,'VEC2':2,'VEC3':3}[a['type']]; t=np.dtype(CT[a['componentType']]); s=v.get('byteStride') or t.itemsize*k; o=o0+v.get('byteOffset',0)+a.get('byteOffset',0)
        return np.ndarray((a['count'],k),t,b,o,(s,t.itemsize))
    bul=[]; gor=set()
    for m in g['meshes']:
        for p in m['primitives']:
            T=oku(p['indices'])[:,0].reshape(-1,3).astype(int); uv=oku(p['attributes']['TEXCOORD_0']); q=g['materials'][p['material']]; im=g['images'][g['textures'][q['emissiveTexture']['index']]['source']]; v=g['bufferViews'][im['bufferView']]
            A=np.asarray(Image.open(io.BytesIO(bytes(b[o0+v.get('byteOffset',0):o0+v.get('byteOffset',0)+v['byteLength']]))).convert('RGB'),float); h,w=A.shape[:2]
            ata=list(range(len(uv)))
            def kok(i):
                while ata[i]!=i: ata[i]=ata[ata[i]]; i=ata[i]
                return i
            for t in T: ata[kok(t[0])]=kok(t[1]); ata[kok(t[1])]=kok(t[2])
            C=defaultdict(list)
            for t in T: C[kok(t[0])].append(t)
            U=uv/65535.; sec=[]
            for ts in C.values():
                if len(ts)>2: continue
                ks=sorted({i for t in ts for i in t})
                if len(ts)!=2 or len(ks)!=4: continue
                ort=set(ts[0])&set(ts[1])
                if len(ort)!=2: continue
                x,y=ort; a=[i for i in ts[0] if i not in ort][0]; c=[i for i in ts[1] if i not in ort][0]; K=[a,x,c,y]; E=(U[K[1]]-U[K[0]])*[w,h]; G=(U[K[3]]-U[K[0]])*[w,h]
                if min(np.hypot(*E),np.hypot(*G))<14: continue
                en=None
                for d in(1,-1):
                    for r in range(4):
                        L=[K[(r+d*j)%4] for j in range(4)]; o,e1,_,e3=[U[i] for i in L]; S,Q=np.meshgrid((np.arange(W)+.5)/W,(np.arange(H)+.5)/H); P=o+S[...,None]*(e1-o)+Q[...,None]*(e3-o); X=np.clip((P[...,0]*w).astype(int),0,w-1); Y=np.clip((P[...,1]*h).astype(int),0,h-1); Z=nrm(A[Y,X])
                        for ad,R in RES.items():
                            s=(Z*R).mean()*1.
                            if en is None or s>en[0]: en=(s,ad,L,np.hypot(*((e1-o)*[w,h])),np.hypot(*((e3-o)*[w,h])))
                if en[0]>ESIK[en[1]] and 1.15<en[3]/en[4]<2.1: sec.append(en)
            bul+=[(m.get('name','?')[:8],e[1],round(e[0],2),int(e[3]),int(e[4])) for e in sec]
            if bak: continue
            if p['attributes']['TEXCOORD_0'] in gor: raise SystemExit('ortak koordinat')
            gor.add(p['attributes']['TEXCOORD_0']); assert uv.dtype=='<u2'
            assert uv[:,0].max()<=65535; uv[:,0]=np.minimum(uv[:,0]//2,32767)
            for e in sec:
                for i,(s,t) in zip(e[2],((0,0),(1,0),(1,1),(0,1))): uv[i]=(round((.51+.49*s)*65535),t*65535)
            a=g['accessors'][p['attributes']['TEXCOORD_0']]
            for k in('min','max'): a.pop(k,None)
    print(f[f.rfind('/')+1:],bul)
    if bak or not bul: continue
    X={'extensions':{'KHR_texture_transform':{'scale':[2,1]}}}
    for q in g['materials']: q['pbrMetallicRoughness']['baseColorTexture'].update(X); q['emissiveTexture'].update(X)
    g['extensionsUsed']=sorted(set(g['extensionsUsed'])|{'KHR_texture_transform'}); g['asset'].setdefault('extras',{})['ekran']=len(bul)
    j=json.dumps(g,separators=(',',':')).encode(); j+=b' '*(-len(j)%4); r=bytes(b[20+n:]); open(f,'wb').write(struct.pack('<4sII',b'glTF',2,20+len(j)+len(r))+struct.pack('<I4s',len(j),b'JSON')+j+r)
