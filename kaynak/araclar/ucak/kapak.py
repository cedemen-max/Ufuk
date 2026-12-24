"""İniş takımı kapakları: hareketli.py'den SONRA bir kez çalıştırılır.
Kullanım: python3 kapak.py kargo savas turboprop isjeti dev supersonik     (ikinci çalıştırma reddedilir; önce git'ten kapaksız modeli geri koy)
'dondur': modelde açık duran kapak parça olur, teker toplanınca kapanır (sürücü 'kapak': 0 açık, 1 kapalı).
'ekle'  : kapağı hiç olmayan yuvaya kapalı duruşta yeni kapak çizer, teker açıkken döner/kayar (sürücü 'kapakA').
'tavan' : arkası görünen yuvaya koyu tavan ve duvar. 'kaydir': gömük kalmış kapalı kapağı yüzeye indirir.
'aydin' : açık teker ve kapağın gövdeye pişmiş gölgesini açar. 'duz': kapağın kapanınca dışta kalan yüzüne düz gövde boyası.
Ölçüler sol yandan (+x), sağ yan aynalanır. Eksen: +z burun, +y yukarı."""
import sys,json,struct,numpy as np
from hareketli import U,K,DT,NC,bilesen
Z_=(0,0,1)
def serit(xs,y0,y1,z0,z1): return [(x,a,z0) for x,a in zip(xs,y0)],[(x,a,z1) for x,a in zip(xs,y1)]   # iki kesit arası kabuk
TX=[.12,.5,.8,1,1.2,1.4,1.6,1.75,1.835]; TA=[-1.65,-1.625,-1.605,-1.545,-1.425,-1.305,-1.135,-.955,-.735]; TO=[-1.69,-1.665,-1.62,-1.59,-1.465,-1.335,-1.175,-.915,-.735]
DEV=dict(A=(3.86,-3.80,5.46),B=(5.575,-3.395,4.55),C=(6.9,-3.01,3.86),D=(6.9,-2.897,2.51),M=(5.6,-3.255,2.83),E=(4.03,-3.68,3.15))
JET=[(1.65,-.837,.08),(1.65,-.837,.28),(1.695,-.832,.355),(1.80,-.820,.422),(2.05,-.806,.422),(2.05,-.81,-.026),(1.80,-.824,-.025),(1.70,-.834,.008)]
T={
'kargo':[('aydin',(-1.95,-3.6,1.2),(1.95,-3,8.6)),('duz',lambda a,c,n:a[0]>.67 and c[0]<1.91 and a[1]>-3.86 and c[1]<-3.33 and a[2]>2.23 and c[2]<7.45 and n[1]>.5),
         ('dondur',16,-88,(4.1,-2.838,0),Z_,lambda a,c:a[0]>3.87 and c[0]<4.9 and a[1]>-3.83 and c[1]<-2.82 and a[2]>2.23 and c[2]<7.43 and (c[0]>4.3 or c[2]-a[2]<.01)),
         ('dondur',17,141.6,(1.87,-3.335,0),Z_,lambda a,c:a[0]>.67 and c[0]<1.91 and a[1]>-3.86 and c[1]<-3.33 and a[2]>2.23 and c[2]<7.45 and not(a[0]>1.87 and c[0]<1.89))],
'savas':[('dondur',5,-90,(.285,-.865,0),Z_,lambda a,c:a[0]>.27 and c[0]<.36 and a[1]>-1.45 and c[1]<-.83 and a[2]>.51 and c[2]<1.88,.025)],
'turboprop':[('dondur',10,170,(1.66,-.93,0),Z_,lambda a,c:a[0]>1.65 and c[0]<1.95 and a[1]>-.98 and c[1]<-.91 and a[2]>.93 and c[2]<1.57),
             ('ekle',11,105,(1.835,-.735,0),Z_,0,serit(TX[3:],TA[3:],TO[3:],.83,1.83)),('ekle',12,0,(0,0,0),Z_,.33,serit(TX[:4],TA[:4],TO[:4],.83,1.83))],
'isjeti':[('kaydir',-.01,lambda a,c:a[0]>-.24 and c[0]<.19 and a[1]>-.97 and c[1]<-.8 and a[2]>5.4 and c[2]<6.61),('ekle',5,86,(2.025,-.804,0),Z_,0,JET),('tavan',.1,JET)],
'dev':[('aydin',(-3.95,-5,-3),(3.95,-3.9,6.5)),('aydin',(-2,-5,27),(2,-1.5,34)),('ekle',26,-72,DEV['A'],np.subtract(DEV['A'],DEV['E']),0,[DEV[k] for k in'ABME']),('ekle',27,84,DEV['C'],np.subtract(DEV['C'],DEV['D']),0,[DEV[k] for k in'BCDM']),('tavan',.42,[DEV[k] for k in'ABCDME'])],
'supersonik':[('kaydir',-.034,lambda a,c:abs(a[0])<.76 and c[0]<.76 and a[1]>-1.6 and c[1]<-1.2 and a[2]>10.08 and c[2]<15.36)]}
def ucgen(s):   # kabuk ya da çokgen -> aşağı bakan üçgenler
    if isinstance(s,tuple): a,b=map(np.array,s); t=[q for i in range(len(a)-1) for q in((a[i],a[i+1],b[i]),(a[i+1],b[i+1],b[i]))]
    else: s=np.array(s,float); t=[(s[0],s[i],s[i+1]) for i in range(1,len(s)-1)]
    t=np.array(t,float); f=np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0])[:,1]>0; t[f]=t[f][:,::-1]; return t
def yap(ad):
    b=open(U+ad+'.glb','rb').read(); n=struct.unpack('<I',b[12:16])[0]; g=json.loads(b[20:20+n]); B=b[28+n:]; ek=g['asset'].setdefault('extras',{}); assert not ek.get('kapak'),ad+': kapaklar zaten var'
    def yaz(k):
        a=g['accessors'][k]; v=g['bufferViews'][a['bufferView']]; d=np.dtype(DT[a['componentType']]); c=NC[a['type']]; st=v.get('byteStride',0) or d.itemsize*c; assert not a.get('byteOffset',0)
        return np.ndarray((a['count'],c),d,B,v.get('byteOffset',0),(st,d.itemsize)).copy()
    PR=[p for nd in g['nodes'] if nd.get('name')=='govde' for p in g['meshes'][nd['mesh']]['primitives']]; D=[({s:yaz(k) for s,k in p['attributes'].items()},yaz(p['indices']).ravel().astype(int).reshape(-1,3)) for p in PR]
    V=np.concatenate([A['POSITION'].astype(float)[ix] for A,ix in D]); yer=np.concatenate([np.full(len(ix),i) for i,(A,ix) in enumerate(D)]); sira=np.concatenate([np.arange(len(ix)) for A,ix in D]); l,_=bilesen(V); no=np.zeros(len(V),int); kay=np.zeros(len(V))
    kutu=[(l==k,V[l==k].reshape(-1,3).min(0),V[l==k].reshape(-1,3).max(0)) for k in np.unique(l)]; har=[]; yeni=[]
    def sec(kural,iki,ne):
        for yan in((1,-1) if iki else (1,)):
            say=0
            for m,a,c in kutu:
                if yan<0: a,c=np.r_[-c[0],a[1:]],np.r_[-a[0],c[1:]]
                if kural(a,c): ne(m); say+=m.sum()
            print(' ',ad,yan,say,'ucgen')
    duz=np.zeros(len(V),bool); ayd=[t[1:] for t in T[ad] if t[0]=='aydin']
    for t in T[ad]:
        if t[0]=='aydin': continue
        if t[0]=='duz':
            for yan in(1,-1):
                for k,v in enumerate(V):
                    q=v*[yan,1,1]; nn=np.cross(v[1]-v[0],v[2]-v[0]); duz[k]|=bool(t[1](q.min(0),q.max(0),nn/(np.linalg.norm(nn)+1e-12)))
            print('  duz',duz.sum()); continue
        if t[0]=='kaydir': sec(t[2],False,lambda m:kay.__setitem__(m,t[1])); continue
        if t[0]=='tavan':
            u=ucgen(t[2])+[0,t[1],0]; q=np.array(t[2]); w=np.roll(q,-1,0); y=np.array([0,t[1],0]); d=np.concatenate([np.stack([q,w,w+y],1),np.stack([q,w+y,q+y],1)]); N=np.cross(d[:,1]-d[:,0],d[:,2]-d[:,0]); f=((q.mean(0)-d.mean(1))*N*[1,0,1]).sum(1)<0; d[f]=d[f][:,::-1]
            yeni.append((np.concatenate([u,d]),0,70)); continue
        tur,pn,der,o,e=t[:5]; e=np.array(e,float); e/=np.linalg.norm(e); har.append([pn,'kapak' if tur=='dondur' else 'kapakA',der,t[5] if tur=='ekle' else (*t,0)[6],0,*[round(float(x),4) for x in(*o,*e)]])
        if tur=='dondur': sec(t[5],True,lambda m:no.__setitem__(m,pn))
        else: u=ucgen(t[6]); yeni+=[(u,pn,235),(u[:,::-1]+[0,.012,0],pn,120)]
    cik={}; ana=max(range(len(D)),key=lambda i:((D[i][0]['_ZONE'][:,0]==1)&(D[i][0]['_ZONE'][:,1]>200)).sum()); alt=lambda A:(A['NORMAL'][:,1]<(-.7 if A['NORMAL'].dtype.kind=='f' else -90))&(A['_ZONE'][:,0]==4); kanat=ad in('dev','isjeti')
    if kanat: mr=yeni[0][0].reshape(-1,3).mean(0); ana=min(range(len(D)),key=lambda i:min([1e9,*((D[i][0]['POSITION'][alt(D[i][0])]-mr)**2).sum(1)]))   # yeni parçaların boyası: gövdenin asıl malzemesi
    for i,p in enumerate(PR):
        A,ix=D[i]; s=yer==i; P=np.zeros(len(ix),int); P[sira[s]]=no[s]; du=np.zeros(len(ix),int); du[sira[s]]=duz[s]; du=np.repeat(du,3); Y=np.zeros(len(ix)); Y[sira[s]]=kay[s]; eski=A['_ZONE'][:,2].astype(int)[ix]; P=np.where(P[:,None]>0,P[:,None],eski); Y=np.repeat(Y,3)
        key=np.stack([ix.ravel(),P.ravel(),(Y!=0)+2*du],1).astype(int); u,f,iv=np.unique(key,axis=0,return_index=True,return_inverse=True); sr=np.argsort(f,kind='stable'); rk=np.empty(len(sr),int); rk[sr]=np.arange(len(sr)); ix2=rk[iv.ravel()].reshape(-1,3); f=f[sr]; N={s_:a[ix.ravel()[f]].copy() for s_,a in A.items()}; N['_ZONE'][:,2]=P.ravel()[f]; N['POSITION'][:,1]+=Y[f].astype(N['POSITION'].dtype)
        for lo,hi in ayd: q=N['POSITION']; m=((q>=lo)&(q<=hi)).all(1)&(N['NORMAL'][:,1]<0)&(N['_ZONE'][:,2]==0); N['_ZONE'][m,1]=np.maximum(N['_ZONE'][m,1],222); print('  aydin',m.sum())
        if du.any():   # dış yüz: yakındaki düz gövde boyası
            q=N['POSITION'].astype(float); m=du[f]>0; s0=np.flatnonzero((N['_ZONE'][:,0]==1)&(N['_ZONE'][:,1]>200)&(N['_ZONE'][:,2]==0)&(abs(q[:,0])<1.5)&(q[:,1]<-3)&(N['NORMAL'][:,1]<-100)&(abs(q[:,2]-9.5)<3)&(abs(N['TEXCOORD_0'][:,:2]-.5)<.49).all(1)); r=s0[np.argmin(abs(q[s0,2]-9.5))]
            for s_ in N:
                if s_ not in('POSITION','NORMAL','_ZONE','TANGENT'): N[s_][m]=N[s_][r]
            N['_ZONE'][m,1]=235
        if i==ana and yeni:
            C0=N['POSITION'].astype(float); aday=np.flatnonzero(alt(N)&(N['_ZONE'][:,2]==0)&(N['_ZONE'][:,1]>90) if kanat else (N['_ZONE'][:,0]==1)&(N['_ZONE'][:,1]>200))
            for yan in(1,-1):
                for u,pn,ao in yeni:
                    q=u*[yan,1,1]; q=q[:,::-1] if yan<0 else q; nn=np.cross(q[:,1]-q[:,0],q[:,2]-q[:,0]); nn/=np.linalg.norm(nn,axis=1)[:,None]; q=q.reshape(-1,3); r=aday[[np.argmin(((C0[aday]-x)**2).sum(1)) for x in np.repeat(q.reshape(-1,3,3).mean(1),3,0)]]; ix2=np.r_[ix2,np.arange(len(q)).reshape(-1,3)+len(N['POSITION'])]
                    for s_ in N:
                        w=N[s_][r].copy()
                        if s_=='POSITION': w[:]=q
                        if s_=='NORMAL': v=np.repeat(nn,3,0); w[:,:3]=v if w.dtype.kind=='f' else np.rint(v*127)
                        if s_=='_ZONE': w[:,1]=np.median(w[:,1]) if kanat and ao>200 else ao; w[:,2]=pn
                        N[s_]=np.r_[N[s_],w]
        for s_,k in p['attributes'].items(): cik[k]=N[s_]
        cik[p['indices']]=ix2.reshape(-1,1).astype('<u2' if len(N['POSITION'])<65535 else '<u4')
        a=g['accessors'][p['attributes']['POSITION']]; a['min']=N['POSITION'].min(0).tolist(); a['max']=N['POSITION'].max(0).tolist()
    O=bytearray(); sahip={a['bufferView']:k for k,a in enumerate(g['accessors'])}
    for v,bv in enumerate(g['bufferViews']):
        k=sahip.get(v)
        if k in cik:
            a=cik[k]; A=g['accessors'][k]; sz=a.dtype.itemsize*a.shape[1]; st=bv.get('byteStride',0)
            if st>sz: q=np.zeros((len(a),st//a.dtype.itemsize),a.dtype); q[:,:a.shape[1]]=a; a=q
            d=a.tobytes(); A['count']=len(a)
            if A['type']=='SCALAR': A['componentType']=5123 if a.dtype.itemsize==2 else 5125
        else: o=bv.get('byteOffset',0); d=B[o:o+bv['byteLength']]
        O+=b'\0'*(-len(O)%4); bv['byteOffset']=len(O); bv['byteLength']=len(d); O+=d
    ek['kapak']=1; O+=b'\0'*(-len(O)%4); g['buffers'][0]['byteLength']=len(O); js=json.dumps(g,separators=(',',':'),ensure_ascii=False).encode(); js+=b' '*(-len(js)%4)
    open(U+ad+'.glb','wb').write(struct.pack('<III',0x46546C67,2,28+len(js)+len(O))+struct.pack('<II',len(js),0x4E4F534A)+js+struct.pack('<II',len(O),0x4E4942)+bytes(O))
    f=K+'/modeller/ucak_meta.json'; h=open(f).read(); M=json.loads(h); M[ad]['har']=[x for x in M[ad]['har'] if not x[1].startswith('kapak')]+har; s=json.dumps(M,separators=(',',':') if '": ' not in h else None,ensure_ascii='\\u' in h or h.isascii()); open(f,'w').write(s+('\n' if h.endswith('\n') else '')); print(ad,len(b)//1024,'->',(28+len(js)+len(O))//1024,'KB')
if __name__=='__main__':
    for ad in sys.argv[1:]: yap(ad)
