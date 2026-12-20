"""Açık lisanslı (GPLv2) FlightGear / Flightradar24 modellerinden uygulama için GLB üretir. Eksen: +z burun, +y yukarı, +x sol kanat."""
from oku import *; import sys,cv2,trimesh,math,time
R='/home/claude/modeller/ham/'; FR='/home/claude/modeller/fr24/models/'
def IM(f): return Image.open(R+f).convert('RGBA')
def fr(a): pr,im=glb1(FR+a+'.glb'); return flip(pr),{k:v.convert('RGBA') for k,v in im.items()}
def flip(pr):
    for p in pr:
        for a in('p','n'):
            if p[a] is not None: p[a]=p[a]*[-1,1,-1]
    return pr
def fg(f,ax='x'):
    pr=ac(R+f)
    for p in pr:
        for a in('p','n'):
            q=p[a]; p[a]=np.stack([q[:,2],q[:,1],-q[:,0]],1) if ax=='x' else np.stack([q[:,0]*-1,q[:,1],-q[:,2]],1)
    return pr
def move(pr,d):
    for p in pr: p['p']=p['p']+np.array(d)
    return pr
def rot(pr,axis,deg,o):
    M=trimesh.transformations.rotation_matrix(math.radians(deg),axis)[:3,:3]; o=np.array(o)
    for p in pr: p['p']=(p['p']-o)@M.T+o; p['n']=p['n']@M.T
    return pr
nm=lambda p:p['name'].split('/')[-1]
def drop(pr,pat): r=re.compile(pat); return [p for p in pr if not r.search(nm(p))]
def keep(pr,pat): r=re.compile(pat); return [p for p in pr if r.search(nm(p))]
def dedupe(pr):
    s=set(); o=[]
    for p in pr:
        k=(len(p['p']),tuple(np.round(p['p'].min(0),2)),tuple(np.round(p['p'].max(0),2)),tuple(np.round(p['p'].mean(0),2)))
        if k in s: continue
        s.add(k); o.append(p)
    return o
def temiz(im,sat=34,white=236,rect=(),dil=3,fill=None):
    a=np.array(im.convert('RGB')); h=cv2.cvtColor(a,cv2.COLOR_RGB2HSV); m=((h[...,1]>sat)&(h[...,2]>36)).astype(np.uint8); m=cv2.dilate(m,np.ones((dil,dil),np.uint8))>0
    a[m]=white
    for (x0,y0,x1,y1,*c) in rect: a[y0:y1,x0:x1]=c[0] if c else (fill or white)
    return Image.fromarray(a).convert('RGBA')
def sil(im,rects):   # küçük işaretleri çevresiyle doldur
    a=np.array(im.convert('RGB')); m=np.zeros(a.shape[:2],np.uint8)
    for x0,y0,x1,y1 in rects: m[y0:y1,x0:x1]=255
    return Image.fromarray(cv2.inpaint(a,m,5,cv2.INPAINT_TELEA)).convert('RGBA')
# bölge kodları: 0 ham, 1 gövde boyası, 2 kuyruk, 3 vurgu, 4 kanat, 5 metal, 6 lastik, 7 cam, 8 ışıklı pencere camı
def A(p): return np.repeat(p['p'].reshape(-1,3,3).mean(1),3,0)
def setz(p,z): p['z']=np.broadcast_to(np.asarray(z,float),(len(p['p']),)).copy()
def yaz(ad,pr,tex,cfg):
    t0=time.time(); pr=[p for p in pr if len(p['p'])]
    for p in pr:
        if 'z' not in p: setz(p,0)
        p.setdefault('node','govde')
        if p['n'] is None:
            t=p['p'].reshape(-1,3,3); n=np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0]); n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-12; p['n']=np.repeat(n,3,0)
    # merkezle
    al=np.concatenate([p['p'] for p in pr if p['node']=='govde']); lo,hi=al.min(0),al.max(0); c=np.array([cfg.get('cx',0),cfg['cy'],(lo[2]+hi[2])/2 if 'cz' not in cfg else cfg['cz']])
    for p in pr: p['p']=p['p']-c
    lo-=c; hi-=c
    if 'fin' in cfg:
        for p in pr:
            if np.any(p['z']==2): f=(p['p'][:,1]<cfg['fin'][0]+.02).reshape(-1,3).any(1).repeat(3); p['z'][(p['z']==2)&f]=1
    # ortam gölgesi (AO)
    T=np.concatenate([p['p'] for p in pr if p['node'] in('govde','takim') and not np.all(p['z']==7)]); mesh=trimesh.Trimesh(T,np.arange(len(T)).reshape(-1,3),process=False)
    from trimesh.ray.ray_pyembree import RayMeshIntersector; ray=RayMeshIntersector(mesh)
    size=max(hi-lo); rng=np.random.default_rng(1); K=40; g=np.arange(K)+.5; ph=np.arccos(1-g/K); th=math.pi*(1+5**.5)*g; H=np.stack([np.sin(ph)*np.cos(th),np.sin(ph)*np.sin(th),np.cos(ph)],1)
    stat={}
    for p in pr:
        key=np.round(np.concatenate([p['p']*500,p['n']*20],1)).astype(np.int64); u,ix,inv=np.unique(key,axis=0,return_index=True,return_inverse=True); P=p['p'][ix]; N=p['n'][ix]; N=N/(np.linalg.norm(N,axis=1,keepdims=True)+1e-9)
        up=np.where(np.abs(N[:,1:2])<.9,[[0,1,0]],[[1,0,0]]); t=np.cross(up,N); t/=np.linalg.norm(t,axis=1,keepdims=True)+1e-9; b=np.cross(N,t)
        D=(t[:,None]*H[None,:,0:1]+b[:,None]*H[None,:,1:2]+N[:,None]*H[None,:,2:3]).reshape(-1,3); O=np.repeat(P+N*size*.0012,K,0)
        if p['node'] in('govde','takim'): 
            loc,ri,_=ray.intersects_location(O,D,multiple_hits=False); hit=np.zeros(len(O)); d=np.linalg.norm(loc-O[ri],axis=1); hit[ri]=np.clip(1.15-d/(size*.11),0,1); w=np.tile(H[:,2],len(P)); ao=1-(hit*w).reshape(-1,K).sum(1)/H[:,2].sum()
        else: ao=np.ones(len(P))
        p['ao']=ao[inv.ravel()]
    J=dict(asset=dict(version='2.0',generator='Ufuk',copyright=cfg['kaynak']),scene=0,scenes=[dict(nodes=[0])],nodes=[dict(name='kok',children=[])],meshes=[],materials=[],accessors=[],bufferViews=[],buffers=[{}],textures=[],images=[],samplers=[dict(wrapS=10497,wrapT=10497,magFilter=9729,minFilter=9987)]); B=bytearray()
    def view(b,t=None):
        while len(B)%4: B.append(0)
        J['bufferViews'].append(dict(buffer=0,byteOffset=len(B),byteLength=len(b),**({'target':t} if t else {}))); B.extend(b); return len(J['bufferViews'])-1
    def acc(a,ct,ty,norm=False,mm=False):
        J['accessors'].append(dict(bufferView=view(a.tobytes(),34962),componentType=ct,count=len(a),type=ty,**({'normalized':True} if norm else {}),**(dict(min=a.min(0).tolist(),max=a.max(0).tolist()) if mm else {}))); return len(J['accessors'])-1
    mats={}
    def mat(k):
        if k in mats: return mats[k]
        tx,kind=k; m=dict(name=f'{kind}:{tx}',pbrMetallicRoughness=dict(metallicFactor=0,roughnessFactor=.45))
        if tx:
            im=tex[tx]; mx=cfg.get('mt',{}).get(tx,1024); a=im.getchannel('A').getextrema()[0]<250 and kind=='seffaf'; im=im.convert('RGBA' if a else 'RGB')
            if max(im.size)>mx: im=im.resize([max(4,int(s*mx/max(im.size))) for s in im.size],Image.LANCZOS)
            o=io.BytesIO(); im.save(o,'PNG') if a else im.save(o,'JPEG',quality=86,subsampling=0); J['images'].append(dict(bufferView=view(o.getvalue()),mimeType='image/png' if a else 'image/jpeg')); J['textures'].append(dict(source=len(J['images'])-1,sampler=0)); m['pbrMetallicRoughness']['baseColorTexture']=dict(index=len(J['textures'])-1); stat[tx]=len(o.getvalue())//1024
        if kind=='seffaf': m['alphaMode']='BLEND'; m['doubleSided']=True
        if kind=='cift': m['doubleSided']=True
        J['materials'].append(m); mats[k]=len(J['materials'])-1; return mats[k]
    # yer gölgesi: üstten siluet
    q=np.concatenate([p['p'] for p in pr if p['node'] in('govde','takim') or p['node'].startswith('pervane') and not p.get('blend')]); gy=-q[:,1].min(); S=max(np.abs(q[:,0]).max(),np.abs(q[:,2]).max())*1.22; G=np.zeros((512,512),np.uint8)
    uv=np.round(np.stack([(q[:,0]/S+1)*256,(1-q[:,2]/S)*256],1)*16).astype(np.int32).reshape(-1,3,2)
    for t3 in uv: cv2.fillConvexPoly(G,t3,255,cv2.LINE_AA,4)
    G=cv2.GaussianBlur(G,(0,0),5); G=cv2.resize(G,(256,256),interpolation=cv2.INTER_AREA); sh=np.zeros((256,256,4),np.uint8); sh[...,3]=(G*.62).astype(np.uint8); tex['golge']=Image.fromarray(sh,'RGBA')
    v=np.array([[-S,0,-S],[S,0,-S],[S,0,S],[-S,0,-S],[S,0,S],[-S,0,S]],float); u2=np.stack([(v[:,0]/S+1)/2,(1-v[:,2]/S)/2],1); gp=dict(name='golge',mat='golge',color=[1,1,1,1],tex='golge',p=v,n=np.repeat([[0,1.,0]],6,0),uv=u2,blend=True,node='golge',ao=np.ones(6)); setz(gp,9); pr=pr+[gp]; cfg.setdefault('pivot',{})['golge']=np.array([0,0,0])+c
    nodes={}
    for p in pr:
        tx=p['tex'] if p['tex'] in tex and not p.get('solid') else None; kind='seffaf' if p.get('blend') else 'cift' if p.get('two') else 'tek'; nodes.setdefault(p['node'],{}).setdefault((tx,kind),[]).append(p)
    nv=nt=0; piv={}
    for n,gr in nodes.items():
        prims=[]; pv=np.array(cfg.get('pivot',{}).get(n,None)-c if n in cfg.get('pivot',{}) else [0,0,0],float)
        if n not in('govde','takim') and n not in cfg.get('pivot',{}):
            q=np.concatenate([x['p'] for g in gr.values() for x in g]); pv=(q.min(0)+q.max(0))/2
        piv[n]=pv
        for k,g in gr.items():
            P=np.concatenate([x['p'] for x in g])-pv; N=np.concatenate([x['n'] for x in g]); U=np.concatenate([x['uv'] for x in g]); Z=np.concatenate([x['z'] for x in g]); O=np.concatenate([x['ao'] for x in g]); Cc=np.concatenate([np.repeat([[*(min(1,max(0,v)) for v in x['color'][:3]),x['color'][3]]],len(x['p']),0) for x in g])
            if k[0] and k[0]!='golge': U=U-np.floor(U.reshape(-1,3,2).min(1)).repeat(3,0)
            rec=np.zeros(len(P),dtype=[('p','<f4',3),('n','i1',4),('u','<f4',2),('z','u1',4),('c','u1',4)]); rec['p']=np.round(P*1000)/1000; n8=np.round(N/(np.linalg.norm(N,axis=1,keepdims=True)+1e-9)*127).astype('i1'); rec['n'][:,:3]=n8; rec['u']=np.round(U*8192)/8192 if k[0] else 0; rec['z'][:,0]=Z; rec['z'][:,1]=np.round(np.clip(O,0,1)*255); rec['c']=np.round(Cc*255) if not k[0] else 255
            u,inv=np.unique(rec,return_inverse=True); ind=inv.ravel(); t3=ind.reshape(-1,3); t3=t3[(t3[:,0]!=t3[:,1])&(t3[:,1]!=t3[:,2])&(t3[:,0]!=t3[:,2])]
            # köşe önbelleği için sırala
            first=np.full(len(u),-1); order=[]; 
            for v in t3.ravel():
                if first[v]<0: first[v]=len(order); order.append(v)
            u=u[order]; t3=first[t3]; nv+=len(u); nt+=len(t3); it='<u2' if len(u)<65535 else '<u4'
            at=dict(POSITION=acc(u['p'],5126,'VEC3',mm=True),NORMAL=acc(u['n'],5120,'VEC3',True) if False else None,_ZONE=acc(u['z'],5121,'VEC4'))
            # normaller: 4 bayt hizalı görünüm
            J['accessors'].append(dict(bufferView=view(u['n'].tobytes(),34962),componentType=5120,count=len(u),type='VEC3',normalized=True)); J['bufferViews'][-1]['byteStride']=4; at['NORMAL']=len(J['accessors'])-1
            if k[0]: at['TEXCOORD_0']=acc(u['u'],5126,'VEC2')
            else: at['COLOR_0']=acc(u['c'],5121,'VEC4',True)
            ib=t3.astype(it); J['accessors'].append(dict(bufferView=view(ib.tobytes(),34963),componentType=5123 if it=='<u2' else 5125,count=ib.size,type='SCALAR')); prims.append(dict(attributes=at,indices=len(J['accessors'])-1,material=mat(k)))
        J['meshes'].append(dict(primitives=prims)); J['nodes'].append(dict(name=n,mesh=len(J['meshes'])-1,**({'translation':[round(float(x),4) for x in pv]} if np.any(pv) else {}))); J['nodes'][0]['children'].append(len(J['nodes'])-1)
    J['extensionsUsed']=['KHR_mesh_quantization']; J['extensionsRequired']=['KHR_mesh_quantization']
    if not J['images']: 
        for k in('images','textures','samplers'): J.pop(k)
    J['buffers'][0]['byteLength']=len(B); js=json.dumps(J,separators=(',',':')).encode(); js+=b' '*(-len(js)%4); B+=b'\0'*(-len(B)%4)
    out=f'/home/claude/out/ucak/{ad}.glb'; os.makedirs(os.path.dirname(out),exist_ok=True); open(out,'wb').write(struct.pack('<III',0x46546C67,2,12+8+len(js)+8+len(B))+struct.pack('<II',len(js),0x4E4F534A)+js+struct.pack('<II',len(B),0x4E4942)+bytes(B))
    ev=np.concatenate([p['p'] for p in pr if p['node'] in('govde','takim')]); gr=-ev[:,1].min(); body=np.concatenate([p['p'] for p in pr if p['node']=='govde'])
    def tp(v): return [round(float(x),2) for x in v]
    tipv=body[np.argmax(body[:,0])]; r1=np.concatenate([p['p'][p['z']==1] for p in pr] or [body]); mid=r1[np.abs(r1[:,2])<size*.08] if len(r1) else body
    meta=dict(ground=round(float(gr),3),len=round(float(hi[2]-lo[2]),1),span=round(float(hi[0]-lo[0]),1),tip=tp(tipv),tail=[0,*tp([body[np.argmin(body[:,2])][1],body[:,2].min()])],top_=[0,round(float(mid[:,1].max()) if len(mid) else 1,2),0],parts=[dict(name=n,pos=tp(piv[n]),axis=cfg.get('eksen',{}).get(n,'z')) for n in nodes if n not in('govde','takim','golge') and not n.endswith('-disk')],**{k:cfg[k] for k in('eye','win','root','yazi','logo','cizgi','pen','norm','bant','uc','fin') if k in cfg})
    tk=[p['p'][p['z']==6] for p in pr if p['node']=='takim' and np.any(p['z']==6)]
    if tk and not cfg.get('arkateker'):
        tk=np.concatenate(tk); nz=tk[tk[:,2]>tk[:,2].max()-size*.03]; meta['root']=[round(size*.006+.12,2),round(float(nz[:,1].max())+size*.008,2),round(float(nz[:,2].mean())+size*.008,2)]
    print(ad,f'uc {nt} kose {nv} {os.path.getsize(out)//1024} KB kaplama',stat,{k:v for k,v in meta.items() if k in('ground','len','span','parts')},round(time.time()-t0),'sn'); return meta
def disk(x,y,z,r,node,axis='z',alfa=.13):
    a=np.linspace(0,2*np.pi,37); t=[]
    for i in range(36):
        for (r0,q0),(r1,q1),(r2,q2) in [((.12,a[i]),(1,a[i]),(1,a[i+1])),((.12,a[i]),(1,a[i+1]),(.12,a[i+1]))]:
            for rr,q in((r0,q0),(r1,q1),(r2,q2)): t.append([rr*r*math.sin(q),rr*r*math.cos(q),0] if axis=='z' else [rr*r*math.sin(q),0,rr*r*math.cos(q)])
    P=np.array(t)+[x,y,z]; p=dict(name=node,mat='disk',color=[.3,.32,.34,alfa],tex=None,p=P,n=np.repeat([[0,0,1.] if axis=='z' else [0,1.,0]],len(P),0),uv=np.zeros((len(P),2)),blend=True,node=node+'-disk'); setz(p,0); return p
