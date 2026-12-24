"""Kabin modelini siteye hazırlar: python3 kabin_paket.py dargovde
Bölme bir kez saklanır, kabin boyunca GPU kopyalarıyla (EXT_mesh_gpu_instancing) aynalanıp dizilir; uzaktaki bölmeler sadeleştirilmiş kopyadır. Çıktı: u/i_<id>.glb"""
import json,struct,subprocess,sys,os,numpy as np
B=os.path.dirname(os.path.abspath(__file__)); K=os.path.normpath(B+'/../..'); GT=K+'/node_modules/.bin/gltf-transform'
YAKIN=(-1,0,1,2); ARKA,ON=-6,7   # tam ayrıntılı bölmeler; kabinin arka ve ön bölme numarası (0: oturduğumuz yer)
def oku(f):
    b=open(f,'rb').read(); n=struct.unpack('<I',b[12:16])[0]; return json.loads(b[20:20+n]),b[28+n:]
def gt(*a): subprocess.run([GT,*a],check=True,stdout=subprocess.DEVNULL)
for id in sys.argv[1].split(','):
    M=json.load(open(f'{K}/modeller/kabin/i_{id}.json')); D=M['D']; YAKIN=M.get('yakin',(-1,0,1,2)); ARKA,ON=M.get('ara',(-6,7)); s=f'{K}/modeller/kabin/i_{id}.glb'; q,u,uq='/tmp/kq.glb','/tmp/ku.glb','/tmp/kuq.glb'; F=['--quantize-position','14','--quantize-texcoord','14','--quantize-normal','8']
    G0,_=oku(s); buyuk=max(a['count'] for a in G0['accessors'])//3>18000   # koltuğu çok kabinde uzak bölmeler daha sade
    gt('quantize',s,q,*F); gt('weld',s,u); gt('simplify',u,u,'--ratio','.13' if buyuk else '.22','--error','.008' if buyuk else '.004','--lock-border','true'); gt('quantize',u,uq,*F)
    g,b=oku(q); g2,b2=oku(uq); buf=bytearray(b)
    def ekle(d,**k):
        while len(buf)%4: buf.append(0)
        g['bufferViews'].append(dict(buffer=0,byteOffset=len(buf),byteLength=len(d),**k)); buf.extend(d); return len(g['bufferViews'])-1
    def dugum(G,ad): n=next(n for n in G['nodes'] if n['name'].startswith(ad)); return n,G['meshes'][n['mesh']]
    if 'salon' not in M: n2,m2=dugum(g2,'bolme')
    es={}
    def acc(i):
        a=dict(g2['accessors'][i]); v=g2['bufferViews'][a['bufferView']]; k=a['bufferView']
        if k not in es: o=v.get('byteOffset',0); es[k]=ekle(b2[o:o+v['byteLength']],**{x:v[x] for x in('byteStride','target') if x in v})
        a['bufferView']=es[k]; g['accessors'].append(a); return len(g['accessors'])-1
    nb,mb=dugum(g,'bolme'); nu,mu=dugum(g,'uc'); mat=mb['primitives'][0]['material']
    if 'salon' not in M: pr=m2['primitives'][0]; g['meshes'].append(dict(name='uzak',primitives=[dict(attributes={k:acc(v) for k,v in pr['attributes'].items()},indices=acc(pr['indices']),material=mat)]))
    def olcek(n): s=n.get('scale',[1,1,1]); t=n.get('translation',[0,0,0]); assert 'rotation' not in n,n; return np.array(s),np.array(t)
    def kop(ad,mesh,n,L):   # L: (z yeri, ayna x, ayna z)
        # ölçek düğümde durur, kopyada yalnız ayna: Cesium sınır küresini kopya ölçeği olmadan hesaplar, yoksa kabin bazı açılarda çizilmez
        s,t=olcek(n); T=np.array([[t[0]*x/s[0],t[1]/s[1],(z+t[2]*w)/s[2]] for z,x,w in L],np.float32); S=np.array([[x,1,w] for z,x,w in L],np.float32); at={}
        for k,v in(('TRANSLATION',T),('SCALE',S)): g['accessors'].append(dict(bufferView=ekle(v.tobytes()),componentType=5126,count=len(L),type='VEC3',min=v.min(0).tolist(),max=v.max(0).tolist())); at[k]=len(g['accessors'])-1
        return dict(name=ad,mesh=mesh,scale=s.tolist(),extensions=dict(EXT_mesh_gpu_instancing=dict(attributes=at)))
    im=lambda n:n['mesh']
    if 'salon' in M: N=[kop('on',im(nb),nb,[(0,1,1)]+([] if 'tek' in M else [(0,-1,1)])),kop('arka',im(nu),nu,[(0,1,1)])]   # iş jeti: ön yarı aynalanır, gerisi tek parça
    else: N=[kop('yakin',im(nb),nb,[(i*D,x,1) for i in YAKIN for x in(1,-1)]),kop('uzak',len(g['meshes'])-1,n2,[(i*D,x,1) for i in range(ARKA,ON) if i not in YAKIN for x in(1,-1)]),kop('uclar',im(nu),nu,[(0,1,1)] if 'tekuc' in M else [(ON*D,1,1),(ARKA*D,-1,-1)])]
    g['nodes']=N; g['scenes']=[dict(nodes=list(range(len(N))))]; g['scene']=0; g['extensionsUsed']=sorted(set(g.get('extensionsUsed',[])+['EXT_mesh_gpu_instancing'])); g['extensionsRequired']=sorted(set(g.get('extensionsRequired',[])+['EXT_mesh_gpu_instancing'])); g['asset']=dict(version='2.0',generator='CinAir kabin')
    for m in g['materials']: m['doubleSided']=True
    while len(buf)%4: buf.append(0)
    g['buffers']=[dict(byteLength=len(buf))]; j=json.dumps(g,separators=(',',':')).encode(); j+=b' '*(-len(j)%4); c=f'{K}/../u/i_{id}.glb'
    open(c,'wb').write(struct.pack('<4sII',b'glTF',2,28+len(j)+len(buf))+struct.pack('<I4s',len(j),b'JSON')+j+struct.pack('<I4s',len(buf),b'BIN\0')+buf)
    tr=lambda p:g['accessors'][p['primitives'][0]['indices']]['count']//3; a=[tr(g['meshes'][n['mesh']]) for n in N]; print(id,'ucgen',a,'toplam',a[0]*(1 if 'tek' in M else 2)+a[1] if 'salon' in M else a[0]*2*len(YAKIN)+a[1]*2*(ON-ARKA-len(YAKIN))+a[2]*(1 if 'tekuc' in M else 2),os.path.getsize(c)//1024,'KB')
