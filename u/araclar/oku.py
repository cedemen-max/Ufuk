"""glTF 1.0 ikili ve AC3D okuyucu -> parça listesi. Parça: dict(name, mat, color, tex, p(Nx3), n, uv) üçgen çorbası"""
import struct,json,io,re,os,numpy as np
from PIL import Image
CT={5120:'i1',5121:'u1',5122:'i2',5123:'u2',5125:'u4',5126:'f4'}; NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
def glb1(f):
    d=open(f,'rb').read(); _,_,_,a,_=struct.unpack('<5I',d[:20]); j=json.loads(d[20:20+a]); B=d[20+a:]
    def bv(k): v=j['bufferViews'][k]; return B[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']],v
    def acc(k):
        x=j['accessors'][k]; b,v=bv(x['bufferView']); t=np.dtype('<'+CT[x['componentType']]); n=NC[x['type']]; s=x.get('byteStride') or 0; o=x.get('byteOffset',0); c=x['count']
        if s and s!=t.itemsize*n: return np.stack([np.frombuffer(b,t,n,o+i*s) for i in range(c)])
        return np.frombuffer(b,t,c*n,o).reshape(c,n)
    im={}
    for k,i in j.get('images',{}).items():
        e=i.get('extensions',{}).get('KHR_binary_glTF')
        if e: im[k]=Image.open(io.BytesIO(bv(e['bufferView'])[0]))
    out=[]
    def walk(k,M,pth):
        n=j['nodes'][k]; m=np.array(n['matrix'],float).reshape(4,4).T if 'matrix' in n else np.eye(4)
        if 'matrix' not in n:
            if 'scale' in n: m=np.diag([*n['scale'],1.])@m
            if 'rotation' in n:
                x,y,z,w=n['rotation']; R=np.eye(4); R[:3,:3]=[[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]]; m=R@m
            if 'translation' in n: T=np.eye(4); T[:3,3]=n['translation']; m=T@m
        M=M@m; nm=pth+'/'+(n.get('name') or k)
        for me in n.get('meshes',[]):
            for pi,p in enumerate(j['meshes'][me]['primitives']):
                if p.get('mode',4)!=4: continue
                A=p['attributes']; P=acc(A['POSITION']).astype(float); ix=acc(p['indices']).ravel() if 'indices' in p else np.arange(len(P))
                N=acc(A['NORMAL']).astype(float) if 'NORMAL' in A else None; U=acc(A['TEXCOORD_0']).astype(float) if 'TEXCOORD_0' in A else np.zeros((len(P),2))
                P=(M[:3,:3]@P.T).T+M[:3,3]; 
                if N is not None: N=(np.linalg.inv(M[:3,:3]).T@N.T).T; N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-12
                mt=j['materials'][p['material']]; v=mt.get('values',{}); df=v.get('diffuse'); tex=None; col=[1,1,1,1]
                if isinstance(df,str): tex=j['textures'][df]['source']
                elif isinstance(df,list): col=df if len(df)==4 else df+[1]*(4-len(df))
                col=list(col); col[3]=v.get('transparency',col[3]) if isinstance(v.get('transparency',1),(int,float)) else col[3]
                P2=P[ix]; N2=N[ix] if N is not None else None
                if np.linalg.det(M[:3,:3])<0: P2=P2.reshape(-1,3,3)[:,::-1].reshape(-1,3); N2=N2.reshape(-1,3,3)[:,::-1].reshape(-1,3) if N2 is not None else None; U2=U[ix].reshape(-1,3,2)[:,::-1].reshape(-1,2)
                else: U2=U[ix]
                out.append(dict(name=nm,mat=mt.get('name',p['material']),color=col,tex=tex,p=P2,n=N2,uv=U2,spec=v.get('specular'),emi=v.get('emission')))
        for c in n.get('children',[]): walk(c,M,nm)
    for k in j['scenes'][j['scene']]['nodes']: walk(k,np.eye(4),'')
    return out,im
def ac(f,crease=None):
    L=open(f,encoding='latin1').read().replace('\r','').split('\n'); i=0; mats=[]; out=[]
    def tok(s): return re.findall(r'"[^"]*"|\S+',s)
    def obj(i,M,pth):
        t=tok(L[i]); assert t[0]=='OBJECT',L[i]; i+=1; nm=''; tex=None; V=None; rep=(1,1); off=(0,0); cr=crease or 45; loc=np.zeros(3); R=np.eye(3)
        while True:
            t=tok(L[i]); 
            if not t: i+=1; continue
            k=t[0]
            if k=='name': nm=t[1].strip('"')
            elif k=='data': n=int(t[1]); r=0; i+=1; r=len(L[i]); 
            elif k=='texture': tex=t[1].strip('"')
            elif k=='texrep': rep=tuple(map(float,t[1:3]))
            elif k=='texoff': off=tuple(map(float,t[1:3]))
            elif k=='loc': loc=np.array(list(map(float,t[1:4])))
            elif k=='rot': R=np.array(list(map(float,t[1:10]))).reshape(3,3).T
            elif k=='crease': cr=float(t[1])
            elif k=='numvert':
                n=int(t[1]); V=np.array([list(map(float,L[i+1+a].split()[:3])) for a in range(n)]).reshape(-1,3); i+=n
                M2=(M[0]@R,M[0]@loc+M[1]); V=(M2[0]@V.T).T+M2[1]
            elif k=='numsurf':
                ns=int(t[1]); tri={}
                for _ in range(ns):
                    i+=1; fl=int(L[i].split()[1],16); i+=1
                    if L[i].startswith('mat'): mi=int(L[i].split()[1]); i+=1
                    else: mi=0
                    nr=int(L[i].split()[1]); rf=[]
                    for a in range(nr): i+=1; q=L[i].split(); rf.append((int(q[0]),float(q[1])*rep[0]+off[0],float(q[2])*rep[1]+off[1]))
                    if (fl&15)!=0 or nr<3: continue
                    for a in range(1,nr-1): tri.setdefault((mi,bool(fl&16),bool(fl&32)),[]).append((rf[0],rf[a],rf[a+1]))
                for (mi,sm,two),T in tri.items():
                    ix=np.array([[c[0] for c in x] for x in T]); uv=np.array([[c[1:] for c in x] for x in T],float)
                    P=V[ix]; fn=np.cross(P[:,1]-P[:,0],P[:,2]-P[:,0]); ar=np.linalg.norm(fn,axis=1); ok=ar>1e-10; ix,uv,P,fn=ix[ok],uv[ok],P[ok],fn[ok]
                    if not len(P): continue
                    un=fn/np.linalg.norm(fn,axis=1,keepdims=True); N=np.repeat(un[:,None],3,1).copy()
                    if sm:   # kırışım açısına göre yumuşat
                        key=np.round(V*2000).astype(np.int64); _,wid=np.unique(key,axis=0,return_inverse=True); w=wid.ravel()[ix]; adj={}
                        for fi in range(len(w)):
                            for c in range(3): adj.setdefault(w[fi,c],[]).append(fi)
                        cc=np.cos(np.radians(min(cr,80)))
                        for fi in range(len(w)):
                            for c in range(3):
                                a=np.array(adj[w[fi,c]]); a=a[un[a]@un[fi]>=cc]; s=fn[a].sum(0); l=np.linalg.norm(s); N[fi,c]=s/l if l>1e-12 else un[fi]
                    m=mats[mi]; P=P.reshape(-1,3); N=N.reshape(-1,3); U=uv.reshape(-1,2).copy(); U[:,1]=1-U[:,1]
                    out.append(dict(name=pth+'/'+nm,mat=m['name'],color=[*m['rgb'],1-m['tr']],tex=tex,p=P,n=N,uv=U,two=two,emi=m['emi'],spec=None))
            elif k=='kids':
                n=int(t[1]); i+=1; M2=(M[0]@R,M[0]@loc+M[1])
                for _ in range(n):
                    while i<len(L) and not L[i].strip(): i+=1
                    if i>=len(L): break
                    i=obj(i,M2,pth+'/'+nm)
                return i
            i+=1
    while i<len(L):
        t=tok(L[i])
        if t and t[0]=='MATERIAL': mats.append(dict(name=t[1].strip('"'),rgb=list(map(float,t[3:6])),emi=list(map(float,t[t.index('emis')+1:t.index('emis')+4])),tr=float(t[t.index('trans')+1]))); i+=1
        elif t and t[0]=='OBJECT': i=obj(i,(np.eye(3),np.zeros(3)),'')
        else: i+=1
    return out
def glb2(parts,img,out,extra=None,maxtex=1024,q=88):
    """basit glTF2 yazıcı (inceleme için)"""
    J=dict(asset=dict(version='2.0'),scene=0,scenes=[dict(nodes=[])],nodes=[],meshes=[],materials=[],accessors=[],bufferViews=[],buffers=[{}],textures=[],images=[],samplers=[dict(wrapS=10497,wrapT=10497,magFilter=9729,minFilter=9987)]); B=bytearray()
    def view(b,t=None):
        while len(B)%4: B.append(0)
        J['bufferViews'].append(dict(buffer=0,byteOffset=len(B),byteLength=len(b),**({'target':t} if t else {}))); B.extend(b); return len(J['bufferViews'])-1
    tx={}
    def texi(k):
        if k in tx: return tx[k]
        im=img[k]; a=im.mode in('RGBA','LA') or 'transparency' in im.info; im=im.convert('RGBA' if a else 'RGB'); 
        if a and im.getchannel('A').getextrema()[0]>250: im=im.convert('RGB'); a=False
        if max(im.size)>maxtex: im=im.resize([max(1,int(s*maxtex/max(im.size))) for s in im.size],Image.LANCZOS)
        o=io.BytesIO(); im.save(o,'PNG' if a else 'JPEG',**({} if a else dict(quality=q))); J['images'].append(dict(bufferView=view(o.getvalue()),mimeType='image/png' if a else 'image/jpeg')); J['textures'].append(dict(source=len(J['images'])-1,sampler=0)); tx[k]=(len(J['textures'])-1,a); return tx[k]
    for p in parts:
        at={}
        for k,a in (('POSITION',p['p']),('NORMAL',p['n']),('TEXCOORD_0',p['uv'])):
            if a is None: continue
            a=a.astype('<f4'); J['accessors'].append(dict(bufferView=view(a.tobytes(),34962),componentType=5126,count=len(a),type='VEC%d'%a.shape[1],**(dict(min=a.min(0).tolist(),max=a.max(0).tolist()) if k=='POSITION' else {}))); at[k]=len(J['accessors'])-1
        pbr=dict(baseColorFactor=[float(c) for c in p['color']],metallicFactor=0,roughnessFactor=.4); al={}
        if p['tex'] in img: t,a=texi(p['tex']); pbr['baseColorTexture']=dict(index=t); pbr['baseColorFactor']=[1,1,1,float(p['color'][3])]; al=dict(alphaMode='BLEND') if a else {}
        if p['color'][3]<.99: al=dict(alphaMode='BLEND')
        J['materials'].append(dict(pbrMetallicRoughness=pbr,doubleSided=True,**al)); J['meshes'].append(dict(primitives=[dict(attributes=at,material=len(J['materials'])-1)])); J['nodes'].append(dict(mesh=len(J['meshes'])-1,name=p['name'])); J['scenes'][0]['nodes'].append(len(J['nodes'])-1)
    J['buffers'][0]['byteLength']=len(B); js=json.dumps(J).encode(); js+=b' '*(-len(js)%4); B+=b'\0'*(-len(B)%4)
    open(out,'wb').write(struct.pack('<III',0x46546C67,2,12+8+len(js)+8+len(B))+struct.pack('<II',len(js),0x4E4F534A)+js+struct.pack('<II',len(B),0x4E4942)+bytes(B))
