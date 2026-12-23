"""Hazır uçak GLB'sinde hareketli yüzeyleri işaretler: _ZONE.z = parça no, menteşeler ucak_meta.json 'har'.
Kullanım: python3 hareketli.py dargovde     (u/<id>.glb yerinde yenilenir; yeniden çalıştırmak zararsız)
Eksen: +z burun, +y yukarı, +x sol. Ölçüler sol yandan verilir, sağ yan aynalanır."""
import json,struct,sys,os,numpy as np
K=os.path.abspath(os.path.dirname(__file__)+'/../..'); U=K+'/../u/'
# parça: (no, sürücü, en çok derece, kayma y, kayma z, menteşe payı, menteşe üstte mi, [(x0,x1,z0,z1) ...bileşen kutuları])
# sürücü: flap, slat, yatis (kanatçık), fren (yalnız yerde), yfren (yerde ve yatışta), irtifa, istikamet. + derece: firar kenarı yukarı
T={'dargovde':[
  (1,'flap',-33,-.17,-.62,.25,0,[(2.08,6.27,.45,1.50)]),
  (2,'flap',-33,-.13,-.52,.2,0,[(6.35,13.30,-1.66,1.44),(6.35,13.30,-1.02,1.44),(6.35,13.30,-1.02,1.49)]),
  (3,'yatis',22,0,0,.09,0,[(13.42,16.35,-2.59,-1.03)]),
  (4,'fren',46,0,0,.02,1,[(1.89,4.48,.95,1.61)]),
  (5,'yfren',46,0,0,.02,1,[(4.47,6.23,1.0,1.65)]),
  (6,'yfren',46,0,0,.02,1,[(6.71,8.59,.24,1.45)]),
  (7,'yfren',46,0,0,.02,1,[(8.39,10.17,-.33,.85)]),
  (8,'yfren',46,0,0,.02,1,[(9.97,11.63,-.85,.28)]),
  (9,'yfren',46,0,0,.02,1,[(11.43,13.08,-1.38,-.24)]),
  (10,'slat',18,-.13,.20,.05,0,[(2.32,5.38,4.42,6.31)]),
  (11,'slat',18,-.10,.17,.05,0,[(6.14,9.10,2.51,4.33),(8.94,11.59,1.24,2.80),(11.45,14.03,-.01,1.51),(13.90,16.35,-1.19,.25)]),
  (12,'irtifa',24,0,0,.09,0,[(.99,6.25,-18.21,-15.91)]),
  (13,'istikamet',24,0,0,.13,0,[(-.17,.19,-18.96,-15.72),(-.17,.19,-18.25,-15.58),(-.17,.19,-18.25,-15.72)]),
  (14,'flap',-20,0,0,.05,1,[(4.76,5.09,-.39,2.20)]),       # flap rayı kapaklarının arka yarısı
  (15,'flap',-20,0,0,.05,1,[(8.17,8.50,-.99,1.47)]),
  (16,'flap',-20,0,0,.05,1,[(11.80,12.10,-2.06,.16)])],
 'genisgovde':[
  (1,'flap',-33,-.20,-.75,.3,0,[(3.67,9.09,-2.19,-.16)]),
  (2,'flap',-33,-.17,-.65,.25,0,[(9.10,19.26,-5.69,-.84)]),
  (3,'yatis',22,0,0,.13,0,[(19.50,23.82,-7.16,-4.65)]),
  (4,'yatis',22,0,0,.13,0,[(23.53,28.09,-8.73,-6.37)]),
  (5,'fren',42,0,0,.02,1,[(3.67,5.60,-.99,.25)]),
  (6,'fren',42,0,0,.02,1,[(5.50,7.98,-1.22,.01)]),
  (7,'yfren',42,0,0,.02,1,[(7.88,9.70,-1.69,-.30)]),
  (8,'yfren',42,0,0,.02,1,[(9.40,11.56,-2.34,-.69)]),
  (9,'yfren',42,0,0,.02,1,[(11.23,13.57,-3.05,-1.35)]),
  (10,'yfren',42,0,0,.02,1,[(13.25,15.40,-3.70,-2.06)]),
  (11,'yfren',42,0,0,.02,1,[(15.07,17.42,-4.42,-2.71)]),
  (12,'yfren',42,0,0,.02,1,[(17.09,19.21,-5.06,-3.42)]),
  (13,'slat',17,-.15,.24,.05,0,[('deri',3.83,8.59,3.6)]),
  (14,'slat',17,-.13,.21,.05,0,[(9.79,28.48,-6.66,3.98)]),
  (15,'irtifa',24,0,0,.16,0,[(1.0,8.80,-30.92,-26.46)]),
  (16,'istikamet',24,0,0,.25,0,[(-.28,.27,-31.52,-25.70)]),
  (17,'flap',-14,0,0,.05,1,[(6.85,7.21,-2.69,1.11)]),       # flap rayı kapakları: tek parça
  (18,'flap',-14,0,0,.05,1,[(10.53,10.89,-3.52,.20)]),
  (19,'flap',-14,0,0,.05,1,[(14.39,14.72,-4.70,-1.72)]),
  (20,'flap',-14,0,0,.05,1,[(18.27,18.60,-5.95,-2.96)])],
 'dev':[
  (1,'flap',-33,-.25,-.90,.35,0,[('bol','flap1')]),
  (2,'flap',-33,-.22,-.80,.3,0,[('bol','flap2')]),
  (3,'flap',-33,-.18,-.65,.25,0,[('bol','flap3')]),
  (4,'yatis',22,0,0,.10,0,[('bol','kanatcik1')]),
  (5,'yatis',22,0,0,.10,0,[('bol','kanatcik2')]),
  (6,'yatis',22,0,0,.08,0,[('bol','kanatcik3')]),
  *[(7+i,'fren' if i<2 else 'yfren',42,0,0,-2,1,[('bol','fren%d'%i)]) for i in range(8)],
  (15,'slat',14,-.06,.12,.95,0,[('bol','burun1')]),       # ön kenar: arka sırası kanada bağlı kalır, burnu eğilir
  (16,'slat',14,-.06,.12,.95,0,[('bol','burun2')]),
  (17,'slat',14,-.05,.10,.75,0,[('bol','burun3')]),
  (18,'irtifa',22,0,0,.17,0,[(1.04,5.41,-32.59,-28.24)]),
  (19,'irtifa',22,0,0,.12,0,[(5.41,13.44,-35.48,-30.15)]),
  (20,'istikamet',24,0,0,.25,0,[(-.25,.23,-31.92,-26.34),(-.18,.16,-36.28,-28.90),(-.14,.12,-36.34,-34.76)]),
  *[(21+i,'flap',-22,0,0,-1,1,[('bol','ray%d'%i)]) for i in range(5)]]}
ZON={'dev':(0,1,2,4)}   # aranan bölgeler (öbürlerinde 1,2,4)
# çift katlı dev uçak: flap, fren ve kanatçıklar kanatla tek parça; arka kiriş (SP) ve fren kapağı arka kenarı (TE) çizgilerine göre ayrılır
SP=np.array([(3.56,2.28),(7.16,1.38),(10.08,.65),(11.3,.36),(14.06,-.95),(19.52,-3.66),(26.43,-7.09),(27.02,-7.39),(34.29,-11.18)])
TE=np.array([(3.56,.83),(6.85,.03),(8.92,-.49),(9.45,-.62),(11.3,-1.1),(12.78,-1.74),(13.5,-2.05),(14.65,-2.57),(16.7,-3.48),(19.1,-4.55),(19.3,-4.64),(21.95,-5.83),(24.85,-7.1),(26.1,-7.68)])
FR=[7.17,9.25,11.45,13.35,15.22,17.18,19.55,22.35,25.18]; RAY=[(8.91,9.92),(13.05,13.99),(17.18,18.1),(21.42,22.28),(25.16,26.13)]
sp=lambda x:np.interp(x,SP[:,0],SP[:,1]); te=lambda x:np.interp(x,TE[:,0],TE[:,1])
def bol(V,Z,yan):   # {ad: (üçgenler, oynayan köşeler)}
    V=V*[yan,1,1]; X=V[...,0]; Y=V[...,1]; W=V[...,2]; n=np.cross(V[:,1]-V[:,0],V[:,2]-V[:,0])*yan; n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-12; R={}
    ark=(W<sp(X)+.05).all(1)&(X.min(1)>3.5)&(X.max(1)<34.35)&(W.min(1)>-15)&(Z==4)&~((abs(W-sp(X))<.05).all(1)&(abs(n[:,1])<.15)); ray=np.zeros(len(V),bool)
    for i,(a,b) in enumerate(RAY):   # kapak gövdesi: kanat altından sarkan, dar kutunun içindeki her şey
        alt=(X>a-.03).all(1)&(X<b+.03).all(1)&(Z==4)&(W<7).all(1)&(W>-12).all(1)&(ortak(V,Z,a,b)); ray|=alt; R['ray%d'%i]=(np.flatnonzero(alt),(W<sp((a+b)/2)-.02)[alt])
    f=np.flatnonzero(ark&~ray); T=V[f]; a,b,d=T[:,0],T[:,1],T[:,2]; D=(b[:,0]-a[:,0])*(d[:,2]-a[:,2])-(d[:,0]-a[:,0])*(b[:,2]-a[:,2]); D0=np.where(abs(D)<1e-6,1,D)
    def ust(i):   # bu üçgenin tam üstünde kaç yüzey var
        c=V[i].mean(0); u=((c[0]-a[:,0])*(d[:,2]-a[:,2])-(d[:,0]-a[:,0])*(c[2]-a[:,2]))/D0; v=((b[:,0]-a[:,0])*(c[2]-a[:,2])-(c[0]-a[:,0])*(b[:,2]-a[:,2]))/D0; y=a[:,1]+u*(b[:,1]-a[:,1])+v*(d[:,1]-a[:,1]); return ((abs(D)>1e-6)&(u>-1e-6)&(v>-1e-6)&(u+v<1+1e-6)&(y>c[1]+1e-4)&(f!=i)).sum()
    L={}
    for i in f:
        x0,x1=X[i].min(),X[i].max(); k=None
        if W[i].max()<-10.4 and x1<26: k='ray4'   # kapağın ucundaki fener
        elif x0>=26.08: k='kanatcik'+('1' if x1<=29.05 else '2' if x1<=31.7 else '3')
        else:
            y=n[i,1]; m=ust(i) if (W[i]>=te(X[i])-.04).all() else 9
            if (y>0 and m==0) or (y<0 and m==1):
                u=(X[i]+np.where(X[i]<11.3,.24,.48)*(sp(X[i])-W[i])); u=(u.min()+u.max())/2; j=np.searchsorted(FR,u)-1; k='fren%d'%j if 0<=j<8 else None
            else: k='flap'+('1' if x1<=11.33 else '2' if x1<=19.33 else '3')
        if k: L.setdefault(k,[]).append(i)
    for k,v in L.items(): R[k]=(np.array(v),None) if k!='ray4' else (np.r_[R[k][0],v],np.r_[R[k][1],np.ones((len(v),3),bool)])
    z0=np.flatnonzero(Z==0); l0=bilesen(V[z0])[0]
    K4=np.round(V[Z==4].reshape(-1,3),2)
    for i,(p,q) in enumerate(((7.6,14.4),(15.8,24.9),(26.2,37.7))):
        v=np.concatenate([z0[l0==k] for k in np.unique(l0) if X[z0[l0==k]].min()>p and X[z0[l0==k]].max()<q and np.ptp(X[z0[l0==k]])>5]); c=V[v]; sab=np.array([[np.abs(K4-o).max(1).min()<.03 for o in t] for t in c]); R['burun%d'%(i+1)]=(v,~sab)
    return R
def ortak(V,Z,a,b):   # dar kutudaki üçgenlerden birbirine bağlı en büyük küme (kapak kabuğu)
    f=np.flatnonzero((V[...,0]>a-.03).all(1)&(V[...,0]<b+.03).all(1)&(Z==4)&(V[...,2]<7).all(1)&(V[...,2]>-12).all(1)); l,_=bilesen(V[f]); k,c=np.unique(l,return_counts=True); m=np.zeros(len(V),bool); m[f[l==k[c.argmax()]]]=True; return m
DT={5126:'<f4',5123:'<u2',5125:'<u4',5121:'u1',5120:'i1'}; NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}
def bilesen(V):   # kenarı tam iki üçgenin paylaştığı yerlerden bağla
    _,inv=np.unique(np.round(V.reshape(-1,3)*1000).astype(int),axis=0,return_inverse=True); inv=inv.reshape(-1,3); E={}; P=list(range(len(V)))
    def f(x):
        while P[x]!=x: P[x]=P[P[x]]; x=P[x]
        return x
    for t,q in enumerate(inv):
        for a,b in((0,1),(1,2),(2,0)): E.setdefault((min(q[a],q[b]),max(q[a],q[b])),[]).append(t)
    for e in E.values():
        if len(e)==2: P[f(e[1])]=f(e[0])
    return np.array([f(k) for k in range(len(V))]),inv
def kesit(V,ax,v):
    S=[]
    for t in V:
        d=t[:,ax]-v; S+=[t[i]+(t[j]-t[i])*d[i]/(d[i]-d[j]) for i,j in((0,1),(1,2),(2,0)) if d[i]*d[j]<0]
    return np.array(S)
def mentese(V,ax,pay,ust):   # iki istasyonda burundan 'pay' geride, kalınlığın ortası (ya da üstü)
    a,b=V[...,ax].min(),V[...,ax].max(); R=[]
    for v in(a+(b-a)*.12,b-(b-a)*.12):
        S=kesit(V,ax,v); o=1-ax if ax<2 else 0; z=S[:,2].max()-pay; Y=S[np.abs(S[:,2]-S[:,2].max())<pay*2+.02][:,o]; p=np.zeros(3); p[ax]=v; p[2]=z; p[o]=Y.max() if ust else (Y.min()+Y.max())/2; R.append(p)
    e=R[1]-R[0]; return R[0],e/np.linalg.norm(e)
def deri(V,Z,x0,x1,z0,yan):   # ana kanada bağlı ince slat kabuğu: hemen arkasında (3,5 cm) ikinci yüzey, önü boş
    q=V*[yan,1,1]; a=q[...,0].min(1); c=q[...,0].max(1); n=np.cross(V[:,1]-V[:,0],V[:,2]-V[:,0]); n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-12; m=V.mean(1); f=np.flatnonzero((a>x0-.04)&(c<x1+.04)&(Z==4)&(m[:,2]>z0)); T=V[f]; e1=T[:,1]-T[:,0]; e2=T[:,2]-T[:,0]; R=[]
    def isin(o,d):
        p=np.cross(d,e2); w=(e1*p).sum(1); w=np.where(abs(w)<1e-12,1e-12,w); s=o-T[:,0]; u=(s*p).sum(1)/w; r=np.cross(s,e1); v=(r*d).sum(1)/w; t=(e2*r).sum(1)/w; return np.where((u>-.01)&(v>-.01)&(u+v<1.01)&(t>5e-4),t,9).min()
    for i in f:
        if abs(n[i,0])<.75 and n[i,2]>-.1 and isin(m[i],-n[i])<.035 and isin(m[i],n[i])>.05: R.append(i)
    return np.array(R,int)
def yap(ad):
    b=open(U+ad+'.glb','rb').read(); n=struct.unpack('<I',b[12:16])[0]; g=json.loads(b[20:20+n]); B=b[28+n:]
    def acc(k):
        a=g['accessors'][k]; v=g['bufferViews'][a['bufferView']]; d=np.dtype(DT[a['componentType']]); c=NC[a['type']]; return np.ndarray((a['count'],c),d,B,v.get('byteOffset',0)+a.get('byteOffset',0),(v.get('byteStride',0) or d.itemsize*c,d.itemsize)).copy()
    veri={}; PR=[p for nd in g['nodes'] if nd.get('name')=='govde' for p in g['meshes'][nd['mesh']]['primitives']]
    Vs=[]; yer=[]; Zt=[]
    for i,p in enumerate(PR):
        P=acc(p['attributes']['POSITION']).astype(float); Z=acc(p['attributes']['_ZONE']); ix=acc(p['indices']).ravel().astype(int).reshape(-1,3); m=np.flatnonzero(np.isin(Z[ix[:,0],0],ZON.get(ad,(1,2,4)))); Vs.append(P[ix[m]]); Zt.append(Z[ix[m,0],0]); yer+=[(i,t) for t in m]
    V=np.concatenate(Vs); Zt=np.concatenate(Zt); l,inv=bilesen(V); no=np.zeros(len(V),int); kos=np.ones((len(V),3),bool); ters=np.zeros(len(V),bool); BL={y:bol(V,Zt,y) for y in(1,-1)} if ad=='dev' else {}
    kutu={k:(V[l==k].reshape(-1,3).min(0),V[l==k].reshape(-1,3).max(0)) for k in np.unique(l)}
    for pn,sur,der,ky,kz,pay,ust,L in T[ad]:
        for k0 in L:
            if k0[0]=='bol':
                for yan in(1,-1): d,m=BL[yan][k0[1]]; assert not no[d].any(),k0; no[d]=pn; print('  bol',pn,k0[1],yan,len(d)); m is not None and kos.__setitem__(d,m)
                continue
            if k0[0]=='deri':
                for yan in(1,-1): d=deri(V,Zt,*k0[1:],yan); d=d[no[d]==0]; no[d]=pn; print('  deri',pn,yan,len(d))
                continue
            x0,x1,z0,z1=k0
            for yan in((1,) if sur=='istikamet' else (1,-1)):
                w=[x0,x1] if yan>0 else [-x1,-x0]; tol=.012 if yan>0 else .07; bul=[k for k,(a,c) in kutu.items() if max(abs(a[0]-w[0]),abs(c[0]-w[1]),abs(a[2]-z0),abs(c[2]-z1))<tol and not no[l==k].any()]
                if not bul and not any(no[l==k][0]==pn and max(abs(a[0]-w[0]),abs(c[0]-w[1]),abs(a[2]-z0),abs(c[2]-z1))<tol for k,(a,c) in kutu.items()): print('  BULUNAMADI',pn,yan,(x0,x1,z0,z1))
                for k in bul: no[l==k]=pn
    if ad=='dev':   # ön kenar kabuğu ham modelde içe dönük (arka yüz ayıklanınca görünmüyordu): dışa çevir
        for yan in(1,-1):
            for k in('burun1','burun2','burun3'):
                d=BL[yan][k][0]; t=V[d]; ters[d]=np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0])[:,2].sum()<0
        print('  dışa çevrilen',ters.sum())
    # parçaya bütün köşeleriyle yapışık küçük kırıntılar
    dumen={t[0] for t in T[ad] if t[1]=='istikamet'}
    for pn in sorted({t[0] for t in T[ad]}):
        for sg in(1,-1):
            f=(no==pn)&(V[...,0].mean(1)*sg>0 if pn not in dumen else True); s=set(inv[f].ravel())
            for k,(a,c) in kutu.items():
                m=l==k
                if not no[m].any() and m.sum()<=6 and set(inv[m].ravel())<=s: no[m]=pn
    har=[]
    for pn,sur,der,ky,kz,pay,ust,L in T[ad]:
        q=V[no==pn]; kir=pay==-2; pay=pay if pay>0 else q[...,2].max()-sp(abs(q[...,0]).max()-.45); q=q if sur=='istikamet' else q[q[...,0].mean(1)>0]; o,e=mentese(q,1 if sur=='istikamet' else 0,pay,ust)
        if kir:   # menteşe arka kiriş boyunca: kapağın ön kenarının iki ucu
            w=q.reshape(-1,3); w=w[abs(w[:,2]-sp(w[:,0]))<.05]; ucu=lambda x:max(w[abs(w[:,0]-x)<.06],key=lambda t:t[1]); o=ucu(w[:,0].min()); e=ucu(w[:,0].max())-o; e/=np.linalg.norm(e)
        if sur!='istikamet' and np.ptp(q[...,0])<1.1: e=np.array([1.,0,0])   # dar kapak: ekseni düz
        har.append([pn,sur,der,ky,kz,*[round(float(x),4) for x in(*o,*e)]]); print(pn,sur,(no==pn).sum(),'ucgen, mentese',np.round(o,2),np.round(e,3))
    # köşeleri parça numarasına göre ayır, tamponu yeniden yaz
    for i,p in enumerate(PR):
        ix=acc(p['indices']).ravel().astype(int).reshape(-1,3); pt=np.zeros((len(ix),3),int); cv=np.zeros(len(ix),int)
        for (a,t),k,m,c in zip(yer,no,kos,ters):
            if a==i: pt[t]=k*m; cv[t]=c
        ix=np.where(cv[:,None]>0,ix[:,::-1],ix); pt=np.where(cv[:,None]>0,pt[:,::-1],pt)
        key=ix.ravel()*64+pt.ravel()+np.repeat(cv,3)*32; u,f,iv=np.unique(key,return_index=True,return_inverse=True); sr=np.argsort(f,kind='stable'); rk=np.empty(len(sr),int); rk[sr]=np.arange(len(sr)); yeni=rk[iv.ravel()]; u=u[sr]; print('  kose',len(np.unique(ix)),'->',len(u))
        for s,k in p['attributes'].items():
            a=acc(k)[u//64]
            if s=='_ZONE': a[:,2]=u%32
            if s=='NORMAL' and (u&32).any(): a[(u&32)>0,:3]*=-1
            veri[k]=a
        veri[p['indices']]=yeni[:,None].astype('<u2' if len(u)<65535 else '<u4')
    O=bytearray()
    ters={}
    for k,a in enumerate(g['accessors']): ters.setdefault(a['bufferView'],[]).append(k)
    for v,bv in enumerate(g['bufferViews']):
        ks=ters.get(v,[]); assert len(ks)<=1
        if ks and ks[0] in veri:
            a=veri[ks[0]]; A=g['accessors'][ks[0]]; sz=a.dtype.itemsize*a.shape[1]; st=bv.get('byteStride',0)
            if st>sz: q=np.zeros((len(a),st//a.dtype.itemsize),a.dtype); q[:,:a.shape[1]]=a; a=q
            d=a.tobytes(); A['count']=len(a); A.pop('byteOffset',None)
            if A['type']=='SCALAR': A['componentType']=5123 if a.dtype.itemsize==2 else 5125
        else: o=bv.get('byteOffset',0); d=B[o:o+bv['byteLength']]
        while len(O)%4: O.append(0)
        bv['byteOffset']=len(O); bv['byteLength']=len(d); O+=d
    O+=b'\0'*(-len(O)%4); g['buffers'][0]['byteLength']=len(O); js=json.dumps(g,separators=(',',':'),ensure_ascii=False).encode(); js+=b' '*(-len(js)%4)
    open(U+ad+'.glb','wb').write(struct.pack('<III',0x46546C67,2,28+len(js)+len(O))+struct.pack('<II',len(js),0x4E4F534A)+js+struct.pack('<II',len(O),0x4E4942)+bytes(O))
    f=K+'/modeller/ucak_meta.json'; h=open(f).read(); M=json.loads(h); M[ad]['har']=har; s=json.dumps(M,separators=(',',':') if '": ' not in h else None,ensure_ascii='\\u' in h or h.isascii()); open(f,'w').write(s+('\n' if h.endswith('\n') else '')); print(ad,len(b)//1024,'->',(28+len(js)+len(O))//1024,'KB')
for ad in sys.argv[1:]: yap(ad)
