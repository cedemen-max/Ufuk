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
  *[(21+i,'flap',-22,0,0,-1,1,[('bol','ray%d'%i)]) for i in range(5)]],
 'isjeti':[
  (1,'flap',-35,-.04,-.10,.06,0,[(1.55,4.42,-1.26,-.34)]),
  (2,'yatis',20,0,0,.06,0,[(4.42,6.95,-.78,-.08)]),
  (3,'irtifa',22,0,0,.03,0,[(.02,2.77,-6.14,-5.14)]),
  (4,'istikamet',24,0,0,.03,0,[(-.07,.02,-7.09,-5.53)])],
 'kargo':[   # kutular 'kesim' içinde
  (1,'flap',-33,-.22,-.80,.3,0,['kes']),
  (2,'yatis',22,0,0,.10,0,['kes']),
  (3,'fren',42,0,0,-2,1,['kes']),
  (4,'yfren',42,0,0,-2,1,['kes']),
  (5,'yfren',42,0,0,-2,1,['kes']),
  (6,'yfren',42,0,0,-2,1,['kes']),
  (7,'slat',17,-.15,.22,.05,0,['kes']),
  (8,'slat',17,-.14,.20,.05,0,['kes']),
  (9,'slat',17,-.12,.18,.05,0,['kes']),
  (10,'irtifa',20,0,0,.08,0,['kes']),
  (11,'istikamet',22,0,0,.12,0,['kes']),
  *[(12+i,'flap',-20,0,0,.05,1,['kes']) for i in range(4)]],
 'turboprop':[   # kanat parçaları ayrı; irtifa ve istikamet dümeni 'kesim' içinde kesilir
  (1,'flap',-32,-.05,-.12,.03,0,['kes']),
  (2,'flap',-32,-.05,-.12,.03,0,['kes']),
  (3,'yatis',22,0,0,.03,0,['kes']),
  (4,'irtifa',22,0,0,((0,4.24,-10.53),(1,0,0)),0,['kes']),
  (5,'istikamet',24,0,0,.03,0,['kes']),
  *[(6+i,'flap',-15,0,0,.05,1,['kes']) for i in range(4)]],
 'supersonik':[   # deltada kuyruk yok: arka kenardaki üç parça hem yunuslama hem yatış verir
  (1,'elevon',17,0,0,.05,0,[lambda a,c,n,m:m!=24 and a[0]>1.3 and c[0]<4.2 and a[2]>-17.7 and c[2]<-14.7 and a[1]>-1.3]),
  (2,'elevon',17,0,0,.05,0,[lambda a,c,n,m:m!=24 and a[0]>6.65 and c[0]<9.42 and a[2]>-17.7 and c[2]<-14.7 and a[1]>-1.45]),
  (3,'elevon',17,0,0,.05,0,[lambda a,c,n,m:m!=24 and a[0]>9.38 and a[2]>-17.7 and c[2]<-14.7]),
  (4,'istikamet',20,0,0,((0,1.4,-23.93),(0,1,0)),0,[lambda a,c,n,m:a[1]>1.35 and (c[2]<-23.88 and m>50 or c[2]<-24.25)])],
 'savas':[
  (1,'flaperon',20,0,0,.03,0,[lambda a,c,n,m:a[0]>1.05 and c[0]<3.63 and a[2]>-3.5 and c[2]<-2.55 and a[1]>-.05 and c[1]<.2 and m>5]),
  (2,'slat',16,0,0,-3,0,[lambda a,c,n,m:a[0]>1.38 and c[0]<4.66 and a[1]>-.12 and c[1]<.12 and min(a[2]-SV(c[0]),c[2]-SV(a[0]))>-.03]),
  (3,'stab',16,0,0,((1.08,0,-5.75),(.98,-.2,0)),0,[lambda a,c,n,m:a[0]>1.06 and a[1]>-.4 and c[1]<.1 and c[2]<-4.4]),
  (4,'istikamet',24,0,0,.02,0,[lambda a,c,n,m:a[1]>1.05 and c[1]<3 and c[2]<-5.55])],
 'egitim':[
  (1,'flap',-30,-.03,-.10,.10,0,[lambda a,c,n,m:a[0]>.5 and c[0]<2.64 and a[2]>.6 and c[2]<1.23 and m>40 and c[0]-a[0]>1]),
  (2,'yatis',20,0,0,.02,0,[lambda a,c,n,m:a[0]>2.6 and c[0]<5.48 and a[2]>.6 and c[2]<1.32 and (m>3 or n[2]>.5)]),
  (3,'irtifa',24,0,0,.05,0,[lambda a,c,n,m:a[0]>.05 and a[1]>-.33 and c[1]<-.2 and c[2]<-2.54 and m>9]),
  (4,'istikamet',22,0,0,.03,0,[lambda a,c,n,m:max(-a[0],c[0])<.08 and a[2]>-4 and (c[2]<-2.76 and m>99 or a[1]>.4 and c[1]<1 and c[2]<-3.1 and n[2]>.5 or c[2]<-3.3 and c[1]<0 or c[2]<-3.85)])],
 'akrobasi':[
  (1,'yatis',22,0,0,.02,0,[lambda a,c,n,m:a[0]>.78 and c[0]<2.35 and c[1]<-.2 and a[1]>-.4 and c[2]<.45 and AYR(a,c,n,m)]),
  (2,'irtifa',26,0,0,.02,0,[lambda a,c,n,m:a[0]>.05 and c[0]<1.05 and a[1]>.05 and c[1]<.15 and c[2]<-1.45]),
  (3,'istikamet',26,0,0,.02,0,[lambda a,c,n,m:max(-a[0],c[0])<.03 and a[1]>-.23 and c[2]<-1.73])],
 'deniz':[   # flap ve kanatçık kanadın altında asılı, önlerindeki sabit kanatçık yerinde kalır
  (1,'flap',-30,-.02,-.03,.10,0,[lambda a,c,n,m:a[0]>.9 and c[0]<6.035 and a[2]>.95 and c[2]<1.43 and m>30 and c[0]-a[0]>1]),
  (2,'yatis',20,0,0,.10,0,[lambda a,c,n,m:a[0]>6.03 and c[0]<9.5 and a[2]>.95 and c[2]<1.43 and m>30 and c[0]-a[0]>1]),
  (3,'irtifa',22,0,0,((.25,1.09,-5.66),(1,0,0)),0,[lambda a,c,n,m:a[0]>.24 and a[1]>.95 and c[1]<1.25 and c[2]<-5.1 and AYR(a,c,n,m)]),
  (4,'istikamet',22,0,0,.03,0,[lambda a,c,n,m:max(-a[0],c[0])<.08 and c[2]<-5.55 and m>99])],
 'planor':[
  (1,'yatis',20,0,0,.06,0,[lambda a,c,n,m:a[0]>5.1 and c[0]<8 and c[2]<1.22 and m>30]),
  (2,'fren',0,.15,0,.02,0,[lambda a,c,n,m:a[0]>2.68 and c[0]<4.17 and a[2]>1.08 and c[2]<1.22 and a[1]>.15 and m!=16]),   # kanattan dikine çıkan fren kapağı
  (3,'irtifa',16,0,0,((0,1.255,-3.83),(1,0,0)),0,[lambda a,c,n,m:a[1]>1.2 and c[1]<1.29 and c[2]<-3.795 and (c[0]>.12 or c[0]-a[0]>2)]),
  (4,'istikamet',22,0,0,.03,0,[lambda a,c,n,m:max(-a[0],c[0])<.07 and c[2]<-3.77 and m>150])]}
KES=('kargo','turboprop')   # bu modellerde kaplama kesilir
SV=lambda x:np.interp(x,[1.4,4.6],[-.45,-2.55])   # savaş uçağı: ön kenar flabının arka çizgisi
AYR=lambda a,c,n,m:m>9 or (n[2]>.5 if c[2]-a[2]<.02 else n[0]<-.5)   # üst üste iki iç duvardan parçaya ait olanı
ZON={'dev':(0,1,2,4),'planor':(1,2,11),'akrobasi':(1,2,3,11),'egitim':(0,1,2,4)}   # aranan bölgeler (öbürlerinde 1,2,4)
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
        S=kesit(V,ax,v); o=1-ax if ax<2 else 0; z=S[:,2].max()-pay if pay>0 else S[:,2].min(); Y=S[np.abs(S[:,2]-(S[:,2].max() if pay>0 else z))<abs(pay)*2+.02][:,o] if pay>0 else S[S[:,2]<z+.03][:,o]; p=np.zeros(3); p[ax]=v; p[2]=z; p[o]=Y.max() if ust else (Y.min()+Y.max())/2; R.append(p)
    e=R[1]-R[0]; return R[0],e/np.linalg.norm(e)
def deri(V,Z,x0,x1,z0,yan):   # ana kanada bağlı ince slat kabuğu: hemen arkasında (3,5 cm) ikinci yüzey, önü boş
    q=V*[yan,1,1]; a=q[...,0].min(1); c=q[...,0].max(1); n=np.cross(V[:,1]-V[:,0],V[:,2]-V[:,0]); n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-12; m=V.mean(1); f=np.flatnonzero((a>x0-.04)&(c<x1+.04)&(Z==4)&(m[:,2]>z0)); T=V[f]; e1=T[:,1]-T[:,0]; e2=T[:,2]-T[:,0]; R=[]
    def isin(o,d):
        p=np.cross(d,e2); w=(e1*p).sum(1); w=np.where(abs(w)<1e-12,1e-12,w); s=o-T[:,0]; u=(s*p).sum(1)/w; r=np.cross(s,e1); v=(r*d).sum(1)/w; t=(e2*r).sum(1)/w; return np.where((u>-.01)&(v>-.01)&(u+v<1.01)&(t>5e-4),t,9).min()
    for i in f:
        if abs(n[i,0])<.75 and n[i,2]>-.1 and isin(m[i],-n[i])<.035 and isin(m[i],n[i])>.05: R.append(i)
    return np.array(R,int)
# kargo: kanat, kuyruk ve dümen kaplaması tek parça; menteşe çizgisinden kesilir, açılan yerlere iç duvar konur
KL={'flap':((3.41,6.67),(19.05,2.67)),'yatis':((19.13,2.05),(25.16,.44)),'irtifa':((.38,-22.7),(4.37,-23.79)),'istikamet':((3.49,-16.92),(10.22,-21.82)),
    't_irtifa':((0,-10.53),(2.7,-10.53)),'t_istikamet':((.77,-8.92),(4.87,-10.45)),'t_flap':((1.5,.89),(5.32,.89)),'t_flap2':((5.36,.89),(10.82,.99)),'t_yatis':((10.9,1.0),(13.52,1.05))}
def kl(ad,u): (a,b),(c,d)=KL[ad]; return b+(u-a)*(d-b)/(c-a)
def kesim(S,ad):   # S: {öznitelik: (üçgen,3,bileşen) dizi}; dönen: yeni S, parça no
    S={k:v.astype(float) for k,v in S.items()}; P='POSITION'
    def nrm(): t=S[P]; n=np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0]); return n/(np.linalg.norm(n,axis=1,keepdims=True)+1e-12)
    def kes(sec,f):   # f(V)=0 düzleminde ikiye ayır
        d=f(S[P]); m=np.flatnonzero(sec&(d.min(1)<-.004)&(d.max(1)>.004)); ek={k:[] for k in S}
        for i in m:
            q=d[i]; u=[]
            for a in range(3):
                b=(a+1)%3; u.append((q[a],{k:S[k][i,a] for k in S}))
                if (q[a]>1e-6 and q[b]<-1e-6) or (q[a]<-1e-6 and q[b]>1e-6): w=q[a]/(q[a]-q[b]); u.append((0.,{k:S[k][i,a]+(S[k][i,b]-S[k][i,a])*w for k in S}))
            for y in(1,-1):
                c=[v for e,v in u if e*y>=-1e-6]
                for j in range(1,len(c)-1):
                    for k in S: ek[k].append([c[0][k],c[j][k],c[j+1][k]])
        t=np.ones(len(d),bool); t[m]=False
        for k in S: S[k]=np.concatenate([S[k][t],np.array(ek[k]).reshape(-1,3,S[k].shape[2])])
        return np.concatenate([sec[t],np.ones(len(ek[P]),bool)])
    def kutu(*b):
        l,_=bilesen(S[P]); m=np.zeros(len(l),bool); say=0
        for k in np.unique(l):
            q=S[P][l==k].reshape(-1,3); a,c=q.min(0),q.max(0)
            if max(abs(a[0]-b[0]),abs(c[0]-b[1]),abs(a[2]-b[2]),abs(c[2]-b[3]))<.06: m|=l==k; say+=1
        assert say,('bulunamadı',b); return m
    ay=lambda y,a,b,*z:kutu(*((a,b) if y>0 else (-b,-a)),*z)
    T_=lambda:S['_T'][:,0,0]; S['_T']=np.zeros((len(S[P]),3,1))
    if ad=='kargo':
        # bileşen etiketi (kesimden sonra da kalır): 1 spoyler, 2 kanat kaplaması, 3 flap kutusu, 4 sabit ray, 7-9 slat, 12-15 ray arka yarısı. Sağ kanat modelde 14 cm dışarıda
        S['_T']=np.zeros((len(S[P]),3,1)); kay_={1:0.,-1:.14}
        BB={1:[(3.41,15.14,2.64,6.67),(15.14,19.05,1.73,3.67)],2:[(-.11,25.22,-.37,14.04)],3:[(3.41,19.05,.65,6.67)],7:[(2.97,7.04,9.76,12.63)],8:[(8.29,12.35,7.53,10.20)],9:[(14.95,24.29,2.49,7.15)]}
        BS={1:[(3.55,13.77,2.99,6.67),(13.77,19.19,1.72,4.06)],2:[(.03,25.36,-.37,14.04)],3:[(3.55,19.19,.65,6.67)],7:[(3.68,6.93,9.87,12.37)],8:[(8.95,12.18,7.66,9.96)],9:[(14.22,23.74,2.79,7.55)]}
        ort={4:[(5.15,5.82,4.89,7.27),(8.81,9.48,4.28,6.66),(12.16,12.84,3.37,5.74),(16.15,16.78,2.45,4.55)],12:[(5.18,5.80,1.90,4.94)],13:[(8.83,9.46,1.29,4.33)],14:[(12.19,12.81,.77,3.51)],15:[(16.17,16.76,.02,2.50)]}
        for y,B in((1,BB),(-1,BS)):
            for t,L in(*B.items(),*ort.items()):
                for b in L: S['_T'][ay(y,*b)]=t
        for y in(1,-1):
            X=lambda V:V[...,0]*y-kay_[y]; yan=lambda:X(S[P]).mean(1)>0
            for x in(7.32,11.23,15.14): kes((T_()==1)&yan(),lambda V:X(V)-x)   # spoyler şeridini dört kapağa böl
            m=(T_()==2)&yan()&(X(S[P]).max(1)>3.3)&(S[P][...,2].min(1)<7)&~((abs(nrm()[:,1])<.2)&(abs(S[P][...,2]-kl('flap',X(S[P]))).max(1)<.06))
            m=kes(m,lambda V:X(V)-3.41); m=kes(m,lambda V:X(V)-19.05)
            kes(m&(X(S[P]).min(1)>3.4)&(X(S[P]).max(1)<19.06),lambda V:V[...,2]-kl('flap',X(V))); kes((T_()==2)&(X(S[P]).min(1)>19.04)&(S[P][...,2].min(1)<2.2),lambda V:V[...,2]-kl('yatis',X(V)))
            X=lambda V:V[...,0]*y; m=(S['_ZONE'][:,0,0]==1)&(S[P][...,1].min(1)>10.3)&(S[P][...,1].max(1)<11.35)&(X(S[P]).max(1)>.3)&(S[P][...,2].max(1)<-18.8)
            m=kes(m,lambda V:X(V)-.29); kes(m&(X(S[P]).min(1)>.28),lambda V:V[...,2]-kl('irtifa',X(V)))
        fin=lambda:(S['_ZONE'][:,0,0]==2)&(abs(S[P][...,0]).max(1)<.45)
        Y=lambda V:V[...,1]
        m=kes(fin()&(Y(S[P]).min(1)<10.2)&(Y(S[P]).max(1)>3.5)&(S[P][...,2].min(1)<-16),lambda V:Y(V)-3.49); m=kes(m,lambda V:Y(V)-10.22); kes(m&(Y(S[P]).min(1)>3.48)&(Y(S[P]).max(1)<10.23),lambda V:V[...,2]-kl('istikamet',Y(V)))
    else:   # turboprop: yatay kuyruk dıştan dışa tek parça, dikey kuyruk yatay kuyruğun altında kesilir
        kes((S['_ZONE'][:,0,0]==4)&(S[P][...,1].min(1)>4.1)&(abs(S[P][...,0]).max(1)<2.73),lambda V:V[...,2]-kl('t_irtifa',V[...,0]))
        m=(abs(S[P][...,0]).max(1)<.25)&(S[P][...,2].max(1)<-6)&(S[P][...,2].min(1)<-8.9)&(S[P][...,1].max(1)>.78)
        m=kes(m,lambda V:V[...,1]-.78); m=kes(m,lambda V:V[...,1]-3.98); kes(m&(S[P][...,1].min(1)>.77)&(S[P][...,1].max(1)<3.99),lambda V:V[...,2]-kl('t_istikamet',V[...,1]))
    no=np.zeros(len(S[P]),int); V=S[P]; n=nrm(); z=S['_ZONE'][:,0,0]
    t_=T_()
    if ad=='kargo':
        for y in(1,-1):
            X=V[...,0]*y-kay_[y]; W=V[...,2]; yan=X.mean(1)>0
            def ver(p,m): m=m&(no==0); no[m]=p; print('  kes',p,y,m.sum())
            for p in(7,8,9,12,13,14,15): ver(p,(t_==p)&yan)
            for i,x in enumerate((3.41,7.32,11.23,15.14)): ver(3+i,(t_==1)&yan&(X.mean(1)>x-.01)&(X.mean(1)<x+3.92))
            wing=(z==1)&(V[...,1].min(1)>.2)&(V[...,1].max(1)<2.6)&(t_!=4); kut=(t_==3)&yan; duv=(abs(n[:,1])<.2)&(abs(W-kl('flap',X)).max(1)<.06)&~kut
            ver(1,(wing&(X.min(1)>3.4)&(X.max(1)<19.07)&(W<kl('flap',X)+.004).all(1)&~duv)|kut)
            ver(2,wing&(X.min(1)>19.04)&(X.max(1)<25.23)&(W<kl('yatis',X)+.004).all(1))
            ver(10,(z==1)&(V[...,1].min(1)>10.3)&(V[...,0].min(1)*y>.28 if y>0 else V[...,0].max(1)<-.28)&(W<kl('irtifa',V[...,0]*y)+.004).all(1))
        m=(z==2)&(V[...,1].min(1)>3.43)&(V[...,1].max(1)<10.24)&(V[...,2]<kl('istikamet',V[...,1])+.02).all(1)&(no==0); no[m]=11; print('  kes 11',m.sum())
    else:
        c=lambda j:(V[...,j].min(1),V[...,j].max(1)); y0,y1=c(1); z1=V[...,2].max(1); duz=np.ptp(V[...,2],axis=1)
        for y in(1,-1):
            X=V[...,0]*y; x0,x1=X.min(1),X.max(1); nx=n[:,0]*y; W=V[...,2]
            bag=np.zeros(len(V),bool)   # ray kapakları; en dıştaki kanatçık bağlantısı yerinde kalır
            for i,x in enumerate((2.42,4.56,7.3,9.74,11.89)): m=(no==0)&(z==4)&(x0>x-.11)&(x1<x+.11)&(z1<1.6)&(V[...,2].min(1)>.4)&(y1<1.5); no[m]=6+i if x<11 else 0; bag|=m; print('  kes',6+i,y,m.sum())
            for p,k,a,b in((1,'t_flap',1.49,5.335),(2,'t_flap2',5.355,10.85),(3,'t_yatis',10.895,13.56)):
                m=(no==0)&~bag&(z==4)&(y0>1.1)&(y1<1.75)&(x0>a)&(x1<b)&(W<kl(k,X)+.035).all(1); on=(abs(W-kl(k,X))<.04).all(1); kab=x1-x0<.004
                m&=~(on&(n[:,2]<0))&~(kab&(nx*np.where(x0>(a+b)/2,1,-1)<.5)); no[m]=p; print('  kes',p,y,m.sum())
        m=(z==4)&(y0>4.1)&(y1<4.45)&(abs(V[...,0]).max(1)<2.73)&(V[...,2]<kl('t_irtifa',0)+.004).all(1); no[m]=4; print('  kes 4',m.sum())
        m=(abs(V[...,0]).max(1)<.25)&(y0>.775)&(y1<3.985)&(V[...,2]<kl('t_istikamet',V[...,1])+.004).all(1); no[m]=5; print('  kes 5',m.sum())
    # iç duvarlar
    yeni={k:[] for k in S}; yno=[]
    def ucgen(pts,yon,p,kay):
        t=np.array(pts,float); m=np.cross(t[1]-t[0],t[2]-t[0]); L=np.linalg.norm(m)
        if L<1e-6: return
        if m@yon<0: t=t[::-1]; m=-m
        for k in S:
            v=kay[k]
            yeni[k].append(t if k==P else np.repeat((m/L*127)[None],3,0) if k=='NORMAL' else np.repeat(v[None],3,0))
        yno.append(p)
    def duvar(ad,sec,ax,o,u0,u1,yan,ps,dx=0):
        q=V[sec].reshape(-1,3)*[yan,1,1]-[dx,0,0]; qn=np.repeat(n[sec]*[yan,1,1],3,0); ii=np.repeat(np.flatnonzero(sec),3); jj=np.tile(range(3),sec.sum()); f=(abs(q[:,2]-kl(ad,q[:,ax]))<.004)&(q[:,ax]>u0-.01)&(q[:,ax]<u1+.01)&(abs(qn[:,o])>.5); q=q[f]; qn=qn[f]; kay={k:S[k][ii[f][0],jj[f][0]] for k in S}
        e=[]
        for c in(qn[:,o]>0,qn[:,o]<0): w=q[c]; sr=np.argsort(w[:,ax]); e.append((w[sr,ax],w[sr,o]))
        us=np.unique(np.round(np.concatenate([e[0][0],e[1][0]]),3)); print('  duvar',ad,yan,len(us),'dilim')
        def nk(u,k): p=np.zeros(3); p[ax]=u; p[o]=np.interp(u,*e[k]); p[2]=kl(ad,u); return (p+[dx,0,0])*[yan,1,1]
        for a,b in zip(us[:-1],us[1:]):
            for p,yn in ps: ucgen([nk(a,0),nk(a,1),nk(b,1)],(0,0,yn),p,kay); ucgen([nk(a,0),nk(b,1),nk(b,0)],(0,0,yn),p,kay)
        return kay
    def kapak(sec,ax,h,ad,ps):   # kesilen parçanın yan ucu: ps=[(parça no, bakış yönü)]
        o=1-ax; q=V[sec].reshape(-1,3); qn=np.repeat(n[sec],3,0); ii=np.repeat(np.flatnonzero(sec),3); jj=np.tile(range(3),sec.sum()); f=(abs(q[:,ax]-h)<.012)&(q[:,2]<kl(ad,h)+.006)&(abs(qn[:,o])>.5); q=q[f]; qn=qn[f]; kay={k:S[k][ii[f][0],jj[f][0]] for k in S}; e=[]
        for c in(qn[:,o]>0,qn[:,o]<0): w=q[c]; w=w[w[:,2].argsort()]; e.append(w)
        zz=np.unique(np.round(q[:,2],3)); print('  kapak',ad,h,len(zz),'nokta')
        def g(k,w): p=np.zeros(3); p[ax]=h; p[o]=np.interp(w,e[k][:,2],e[k][:,o]); p[2]=w; return p
        for a,b in zip(zz[:-1],zz[1:]):
            for p,yn in ps: y=np.eye(3)[ax]*yn; ucgen([g(0,a),g(1,a),g(1,b)],y,p,kay); ucgen([g(0,a),g(1,b),g(0,b)],y,p,kay)
    if ad=='kargo':
        for y in(1,-1):
            X=V[...,0]*y-kay_[y]; duvar('yatis',(t_==2)&(X.min(1)>19.04)&(no==0),0,1,19.05,25.17,y,[(0,-1)],kay_[y]); X=V[...,0]*y; duvar('irtifa',(z==1)&(V[...,1].min(1)>10.3)&(X.min(1)>.28)&(no==0),0,1,.29,8.97,y,[(0,-1),(10,1)])
        kay=duvar('istikamet',(z==2)&(V[...,1].min(1)>3.48)&(V[...,1].max(1)<10.23)&(no==0),1,0,3.49,10.22,1,[(0,-1),(11,1)])
        for h,yn in((10.22,-1),(3.49,1)):   # dümen yuvasının tavanı ve tabanı
            q=V[(z==2)&(no==0)].reshape(-1,3); q=q[(abs(q[:,1]-h)<.004)&(q[:,2]<kl('istikamet',h)+.004)&(abs(q[:,0])<.45)]; A=q[q[:,0]>-.001]; B=q[q[:,0]<.001]; zz=np.unique(np.round(q[:,2],3)); A=A[A[:,2].argsort()]; B=B[B[:,2].argsort()]
            g=lambda Q,w:np.array([np.interp(w,Q[:,2],Q[:,0]),h,w])
            for a,b in zip(zz[:-1],zz[1:]): ucgen([g(A,a),g(B,a),g(B,b)],(0,yn,0),0,kay); ucgen([g(A,a),g(B,b),g(A,b)],(0,yn,0),0,kay)
            print('  yuva',h,len(zz),'nokta')
    else:
        el=(z==4)&(V[...,2].max(1)<-9)&(V[...,1].min(1)>4.1)&(V[...,1].max(1)<4.45)&(abs(V[...,0]).max(1)<2.73)
        if el.any():
            u=[V[el][...,0].min(),V[el][...,0].max()]; duvar('t_irtifa',el&(no==0),0,1,*u,1,[(0,-1),(4,1)])
            for h,yn in zip(u,(-1,1)): kapak(el,0,h,'t_irtifa',[(4,yn),(0,-yn)])
        ru=(abs(V[...,0]).max(1)<.25)&(V[...,2].max(1)<-6)
        if (no==5).any():
            duvar('t_istikamet',ru&(no==0)&(V[...,1].min(1)>.77)&(V[...,1].max(1)<3.99),1,0,.78,3.98,1,[(0,-1),(5,1)])
            for h,yn in((.78,-1),(3.98,1)): kapak(ru&(no==5),1,h,'t_istikamet',[(5,yn),(0,-yn)])
    for k in S:
        if yno: S[k]=np.concatenate([S[k],np.array(yeni[k])])
    del S['_T']; return S,np.r_[no,np.array(yno,int)]
def yap(ad):
    b=open(U+ad+'.glb','rb').read(); n=struct.unpack('<I',b[12:16])[0]; g=json.loads(b[20:20+n]); B=b[28+n:]
    def acc(k):
        a=g['accessors'][k]; v=g['bufferViews'][a['bufferView']]; d=np.dtype(DT[a['componentType']]); c=NC[a['type']]; return np.ndarray((a['count'],c),d,B,v.get('byteOffset',0)+a.get('byteOffset',0),(v.get('byteStride',0) or d.itemsize*c,d.itemsize)).copy()
    acc0=acc; ust={}; acc=lambda k:ust[k].copy() if k in ust else acc0(k); kesik=g['asset'].get('extras',{}).get('kesik'); assert not g['asset'].get('extras',{}).get('kapak'),ad+': kapaklı model; önce kapaksız modeli git geçmişinden geri koy, sonra kapak.py çalıştır'
    if ad in KES and not kesik:
        for p in [p for nd in g['nodes'] if nd.get('name')=='govde' for p in g['meshes'][nd['mesh']]['primitives']]:
            ix=acc0(p['indices']).ravel().astype(int).reshape(-1,3); A={s:acc0(k) for s,k in p['attributes'].items()}; say=len(ix); S,no_=kesim({s:a[ix] for s,a in A.items()},ad); S['_ZONE'][...,2]=no_[:,None]; H=[]
            nn=S['NORMAL'][...,:3]; nn*=127/(np.linalg.norm(nn,axis=2,keepdims=True)+1e-9)
            for s_ in S: v=S[s_].reshape(-1,S[s_].shape[2]); S[s_]=(v if A[s_].dtype.kind=='f' else np.rint(v)).astype(A[s_].dtype); H.append(np.ascontiguousarray(S[s_]).view('u1').reshape(len(v),-1))
            _,f,iv=np.unique(np.concatenate(H,1),axis=0,return_index=True,return_inverse=True); sr=np.argsort(f,kind='stable'); rk=np.empty(len(sr),int); rk[sr]=np.arange(len(sr)); f=f[sr]
            for s_,k in p['attributes'].items(): ust[k]=S[s_][f]
            ust[p['indices']]=rk[iv.ravel()][:,None]; g['asset'].setdefault('extras',{})['kesik']=1; print('  ucgen',say,'->',len(no_))
    veri={}; PR=[p for nd in g['nodes'] if nd.get('name')=='govde' for p in g['meshes'][nd['mesh']]['primitives']]
    Vs=[]; yer=[]; Zt=[]
    for i,p in enumerate(PR):
        P=acc(p['attributes']['POSITION']).astype(float); Z=acc(p['attributes']['_ZONE']); ix=acc(p['indices']).ravel().astype(int).reshape(-1,3); m=np.flatnonzero(np.isin(Z[ix[:,0],0],ZON.get(ad,(1,2,4)))); Vs.append(P[ix[m]]); Zt.append(Z[ix[m,0],0]); yer+=[(i,t) for t in m]
    V=np.concatenate(Vs); Zt=np.concatenate(Zt); l,inv=bilesen(V); no=np.zeros(len(V),int); kos=np.ones((len(V),3),bool); ters=np.zeros(len(V),bool); BL={y:bol(V,Zt,y) for y in(1,-1)} if ad=='dev' else {}
    kutu={k:(V[l==k].reshape(-1,3).min(0),V[l==k].reshape(-1,3).max(0)) for k in np.unique(l)}
    if ad in KES: no=np.concatenate([acc(p['attributes']['_ZONE'])[acc(p['indices']).ravel().astype(int).reshape(-1,3)[:,0],2] for p in PR])[[t+sum(g['accessors'][PR[j]['indices']]['count']//3 if PR[j]['indices'] not in ust else len(ust[PR[j]['indices']])//3 for j in range(i)) for i,t in yer]].astype(int)
    for pn,sur,der,ky,kz,pay,ustte,L in T[ad]:
        for k0 in L:
            if k0=='kes': continue
            if not callable(k0) and k0[0]=='bol':
                for yan in(1,-1): d,m=BL[yan][k0[1]]; assert not no[d].any(),k0; no[d]=pn; print('  bol',pn,k0[1],yan,len(d)); m is not None and kos.__setitem__(d,m)
                continue
            if not callable(k0) and k0[0]=='deri':
                for yan in(1,-1): d=deri(V,Zt,*k0[1:],yan); d=d[no[d]==0]; no[d]=pn; print('  deri',pn,yan,len(d))
                continue
            if callable(k0):   # bileşen kuralı: (alt köşe, üst köşe, ortalama yön, üçgen sayısı), sağ yan aynalanmış
                for yan in((1,) if sur=='istikamet' else (1,-1)):
                    say=0
                    for k,(a,c) in kutu.items():
                        m=l==k; N=np.cross(V[m][:,1]-V[m][:,0],V[m][:,2]-V[m][:,0]).sum(0)*[yan,1,1]; a,c=(a,c) if yan>0 else (np.r_[-c[0],a[1:]],np.r_[-a[0],c[1:]])
                        if not no[m].any() and k0(a,c,N/(np.linalg.norm(N)+1e-9),m.sum()): no[m]=pn; say+=m.sum()
                    print('  sec',pn,yan,say)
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
    for pn,sur,der,ky,kz,pay,ustte,L in T[ad]:
        q=V[no==pn]; el=pay if type(pay)==tuple else None; kir=pay==-2; pay=.1 if el else pay if pay>0 or pay==-3 else q[...,2].max()-sp(abs(q[...,0]).max()-.45); q=q if sur=='istikamet' else q[q[...,0].mean(1)>0]; o,e=mentese(q,1 if sur=='istikamet' else 0,pay,ustte) if not el else (np.array(el[0],float),np.array(el[1])/np.linalg.norm(el[1]))
        if kir:   # menteşe arka kiriş boyunca: kapağın ön kenarının iki ucu
            w=q.reshape(-1,3); w=w[abs(w[:,2]-(kl('flap',w[:,0]) if ad=='kargo' else sp(w[:,0])))<.05]; ucu=lambda x:max(w[abs(w[:,0]-x)<.06],key=lambda t:t[1]); o=ucu(w[:,0].min()); e=ucu(w[:,0].max())-o; e/=np.linalg.norm(e)
        if sur!='istikamet' and not el and np.ptp(q[...,0])<1.1 and ad!='akrobasi': e=np.array([1.,0,0])   # dar kapak: ekseni düz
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
if __name__=='__main__':
    for ad in sys.argv[1:]: yap(ad)
