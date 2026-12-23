"""Uluslararası Uzay İstasyonu modeli: CinAir'in kendi çizimi, yalnız basit parçalardan (hazır model ya da doku yok).
Kullanım: pip install trimesh embreex numpy && python3 iss.py  ->  u/iss.glb
Eksenler: +z uçuş yönü, +y yukarı (Dünya'dan uzağa), +x sol. Metre. _ZONE: malzeme no, ortam gölgesi. TEXCOORD_0: yüzeyde metre.
Düğümler: govde; dis0/dis1 (kirişin güneşi izleyen sol/sağ ucu, x ekseninde döner); kanat0..7 (yerel: +y boy, +z hücreli yüz); kubbe."""
import json,math,os,struct,numpy as np
K=os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); U=os.path.dirname(K)+'/u/iss.glb'
BEYAZ,KIRIS,HUCRE,RADYATOR,KOYU,ALTIN,CAM,ORTU,YENI,IC,SARI,KOL,ARKA=range(1,14)
D={}; NODE='govde'
def ekle(P,N,T,z):
    d=D.setdefault(NODE,[[],[],[],[]]); d[0].append(np.asarray(P,float).reshape(-1,3)); d[1].append(np.asarray(N,float).reshape(-1,3)); d[2].append(np.asarray(T,float).reshape(-1,2)); d[3].append(np.full(len(d[0][-1]),z))
def dort(a,b,c,d,z,uv=None,n=None):   # dörtgen; normal saat yönünün tersine
    a,b,c,d=map(np.array,(a,b,c,d)); m=np.cross(b-a,d-a); m=m/np.linalg.norm(m); n=m if n is None else n
    if uv is None: w,h=np.linalg.norm(b-a),np.linalg.norm(d-a); uv=[(0,0),(w,0),(w,h),(0,h)]
    ekle([a,b,c,a,c,d],[n]*6,[uv[i] for i in(0,1,2,0,2,3)],z)
def eks(a,b):
    f=np.array(b,float)-a; L=np.linalg.norm(f); f/=L; u=np.array([0,1.,0]) if abs(f[1])<.9 else np.array([0,0,1.]); r=np.cross(u,f); r/=np.linalg.norm(r); return f,r,np.cross(f,r),L
def kutu(c,s,z):
    c=np.array(c,float); h=np.array(s,float)/2
    for i in range(3):
        j,k=(i+1)%3,(i+2)%3
        for g in(1,-1):
            e=np.eye(3); q=lambda p,r:c+e[i]*g*h[i]+e[j]*p*h[j]*g+e[k]*r*h[k]; dort(q(-1,-1),q(1,-1),q(1,1),q(-1,1),z)
def cubuk(a,b,w,z,w2=None):
    f,r,u,L=eks(a,b); a=np.array(a,float); b=np.array(b,float); w2=w2 or w; k=[r*x*w/2+u*y*w2/2 for x,y in((-1,-1),(1,-1),(1,1),(-1,1))]
    for i in range(4): p,q=k[i],k[(i+1)%4]; dort(a+q,a+p,b+p,b+q,z)
def silindir(a,b,prof,z,n=28,kapak=(1,1),faz=0):   # prof: [(t 0..1, yarıçap)]
    f,r,u,L=eks(a,b); a=np.array(a,float); W=[faz+2*math.pi*i/n for i in range(n+1)]; y=[r*math.cos(w)+u*math.sin(w) for w in W]
    for (t0,r0),(t1,r1) in zip(prof,prof[1:]):
        if abs(t1-t0)*L<1e-6 and abs(r1-r0)<1e-6: continue
        s=(r1-r0)/max(abs(t1-t0)*L,1e-6) if t1!=t0 else (1e6 if r1>r0 else -1e6)
        for i in range(n):
            p=[a+f*t*L+y[j]*R for t,R,j in((t0,r0,i),(t0,r0,i+1),(t1,r1,i+1),(t1,r1,i))]; m=[y[j]-f*s for j in(i,i+1,i+1,i)]; m=[v/np.linalg.norm(v) for v in m]
            uv=[(t*L+(abs(R-r0)),W[j]*max(r0,r1)) for t,R,j in((t0,r0,i),(t0,r0,i+1),(t1,r1,i+1),(t1,r1,i))]; ix=(0,1,2,0,2,3)
            ekle([p[k] for k in ix],[m[k] for k in ix],[uv[k] for k in ix],z)
    for on,(t,R),g in((kapak[0],prof[0],-1),(kapak[1],prof[-1],1)):
        if on and R>.01:
            o=a+f*t*L
            for i in range(n): q=[o,o+y[i]*R,o+y[i+1]*R][::g]; ekle(q,[f*g]*3,[((v-o)@r,(v-o)@u) for v in q],z)
def modul(a,b,R,z=BEYAZ,uc=.35,halka=True,n=28):   # basınçlı bölme: konik uçlar, bağlantı halkaları, tutamaklar
    L=np.linalg.norm(np.array(b,float)-a); e=uc/L; silindir(a,b,[(0,R*.55),(.02/L,R*.56),(e,R),(1-e,R),(1-.02/L,R*.56),(1,R*.55)],z,n)
    f,r,u,_=eks(a,b); a=np.array(a,float)
    if halka:
        for t in(e*1.05,1-e*1.05): silindir(a+f*(t*L-.07),a+f*(t*L+.07),[(0,R),(0.01,R+.06),(.99,R+.06),(1,R)],KIRIS,n,(0,0))
        for i in range(4):
            w=math.pi/4+i*math.pi/2; v=r*math.cos(w)+u*math.sin(w)
            for k in range(max(1,int(L/2.2))):
                o=a+f*(uc+.5+k*2.2)
                if (o-a)@f+1.2<L-uc: p=o+v*(R+.1); q=p+f*1.1; cubuk(p,q,.045,SARI); cubuk(p-v*.1,p,.04,SARI); cubuk(q-v*.1,q,.04,SARI)
def lomboz(c,n,r=.26):
    c=np.array(c,float); n=np.array(n,float); silindir(c,c+n*.05,[(0,r*1.35),(1,r*1.3)],KIRIS,16,(0,1)); silindir(c+n*.05,c+n*.06,[(0,r),(1,r)],CAM,16,(0,1))
Y=-4.7   # bölmelerin ekseni; kiriş y=0'da
rg=np.random.default_rng(5)
# --- ana sıra (uçuş yönünde önden arkaya)
modul((0,Y,-4.3),(0,Y,4.3),2.14); lomboz((0,Y-2.14,.8),(0,-1,0),.3)
modul((0,Y,4.45),(0,Y,11.6),2.2)
silindir((0,Y,11.6),(0,Y,13.6),[(0,1.25),(.5,1.0),(.55,1.05),(.9,.8),(1,.8)],KOYU)
modul((0,Y,-10.1),(0,Y,-4.45),2.2)
silindir((0,Y,-12.2),(0,Y,-10.1),[(0,.8),(.4,.85),(.9,1.2),(1,1.2)],KOYU)
silindir((0,Y,-24.7),(0,Y,-12.2),[(0,1.1),(.03,1.3),(.1,2.05),(.62,2.05),(.66,1.75),(.9,1.75),(.97,1.1),(1,.95)],ORTU)
silindir((0,Y,-26.9),(0,Y,-24.8),[(0,1.15),(.3,1.3),(.7,1.3),(1,1.1)],ORTU)
silindir((0,Y,-38),(0,Y,-26.9),[(0,1.0),(.03,2.05),(.42,2.05),(.5,1.5),(.9,1.45),(1,1.1)],ORTU)
for z in(-14,-18,-22,-30,-34):
    for w in(.6,2.4,3.9,5.4): c=np.array([math.cos(w)*2.0,Y+math.sin(w)*2.0,z]); kutu(c,(.35,.35,.9),(KOYU,ORTU,ALTIN)[int(rg.integers(3))])
# yük aracı (arkada) ve mürettebat kapsülleri
def soyuz(o,f,kanat=1):
    o=np.array(o,float); f=np.array(f,float); p=lambda t:o+f*t; silindir(p(0),p(.5),[(0,.5),(1,.65)],KOYU,20)
    silindir(p(.4),p(2.9),[(0,.55),(.25,1.05),(.5,1.13),(.75,1.05),(1,.6)],ORTU,22); silindir(p(2.8),p(4.9),[(0,.65),(.3,.95),(1,1.1)],ORTU,22); silindir(p(4.9),p(7.2),[(0,1.08),(.75,1.1),(1,1.35)],ORTU,22)
    if kanat:
        e=np.array([1.,0,0]); u=np.cross(f,e)
        for g in(1,-1):
            a=p(6.0)+e*g*1.1; b=a+e*g*4.1; w=f*.7
            for n,zz in((u,HUCRE),(-u,KIRIS)): q=[a-w+n*.02,b-w+n*.02,b+w+n*.02,a+w+n*.02]; q=q if np.cross(q[1]-q[0],q[3]-q[0])@n>0 else q[::-1]; dort(*q,zz)
soyuz((0,Y,-38),(0,0,-1)); 
silindir((0,Y,13.6),(0,Y,14.3),[(0,.8),(1,1.0)],KOYU); silindir((0,Y,14.3),(0,Y,18.4),[(0,1.0),(.12,1.2),(.9,1.95),(1,1.95)][::1],BEYAZ,30); silindir((0,Y,18.4),(0,Y,21.6),[(0,1.85),(1,1.85)],BEYAZ,30)
for w in(.9,2.24): lomboz((math.cos(w)*1.62,Y+math.sin(w)*1.62,16.6),(math.cos(w)*.97,math.sin(w)*.97,-.22),.2)
# --- yan bölmeler
modul((-2.2,Y,8),(-9.2,Y,8),2.24); modul((2.2,Y,8),(13.4,Y,8),2.2)                       # sağda laboratuvar, solda uzun laboratuvar
modul((8.6,Y+2.2,8),(8.6,Y+6.1,8),2.15)                                                  # üstündeki depo
kutu((17.2,Y-.4,8),(5.2,1.9,4.9),BEYAZ); kutu((14,Y-.4,8),(1.6,1.4,1.8),KOYU)
for x,z,s in((15.6,6.4,(1.4,1.3,1)),(17.6,6.3,(1.2,1.1,1)),(19,8,(1,1.4,1.6)),(16,9.6,(1.3,1,1)),(18.2,9.7,(1.2,1.5,1))): kutu((x,Y+1.1,z),s,(BEYAZ,ALTIN,KOYU)[int(rg.integers(3))])
modul((-2.2,Y,-7.3),(-7.6,Y,-7.3),2.0); [silindir((-5.2,Y+g*1.4,-10.2),(-5.2,Y+g*1.4,-9.1),[(0,.3),(.2,.52),(.8,.52),(1,.3)],BEYAZ,18) for g in(1,-1)]
modul((2.2,Y,-7.3),(9.0,Y,-7.3),2.2)                                                     # kubbenin bağlı olduğu bölme
modul((6.6,Y,-5.1),(6.6,Y,1.2),2.1) ; silindir((6.6,Y,-13.2),(6.6,Y,-9.5),[(0,.7),(.12,1.5),(.88,1.5),(1,.8)],ALTIN,24)
modul((0,Y-2,-13.6),(0,Y-8,-13.6),1.15,ORTU,.5,False,22); soyuz((0,Y-8,-13.6),(0,-1,0))
silindir((0,Y+1.2,-25.8),(0,Y+5.4,-25.8),[(0,.9),(.2,1.25),(.85,1.25),(1,.7)],ORTU,22)
silindir((0,Y-1.2,-25.8),(0,Y-14.2,-25.8),[(0,1.0),(.05,1.4),(.45,1.45),(.5,2.05),(.93,2.05),(1,1.3)],ORTU,28)
silindir((0,Y-14.2,-25.8),(0,Y-17.6,-25.8),[(0,1.2),(.25,1.65),(.75,1.65),(1,1.0)],ORTU,24)
def ruskanat(o,e,u,L,W):   # küçük sabit güneş panelleri
    o,e,u=(np.array(v,float) for v in(o,e,u)); n=np.cross(e,u); cubuk(o,o+e*L,.12,KIRIS)
    for g in(1,-1):
        q=[o+e*1.2-u*W/2+n*g*.05,o+e*L-u*W/2+n*g*.05,o+e*L+u*W/2+n*g*.05,o+e*1.2+u*W/2+n*g*.05]; dort(*(q if g>0 else q[::-1]),HUCRE if g>0 else KIRIS)
for g in(1,-1): ruskanat((g*2,Y,-29.5),(g,0,0),(0,0,g),11.5,3.2); ruskanat((g*1.6,Y-10.4,-25.8),(g,0,0),(0,0,g),11.6,3.1)
# --- kiriş: altıgen kafes
def kafes(x0,x1,bol=2.45,dolu=.75):
    H=[(2.0,.55),(2.0,-.55),(.0,-1.95),(-2.0,-.55),(-2.0,.55),(.0,1.95)]; n=max(1,round(abs(x1-x0)/bol)); X=np.linspace(x0,x1,n+1); p=lambda x,i:(x,H[i%6][1],H[i%6][0])
    for i in range(6): cubuk(p(x0,i),p(x1,i),.17,KIRIS)
    for k,x in enumerate(X):
        for i in range(6): cubuk(p(x,i),p(x,i+1),.12,KIRIS)
        if k<n:
            for i in range(6):
                if (i+k)%2: cubuk(p(x,i),p(X[k+1],i+1),.085,KIRIS)
                else: cubuk(p(x,i+1),p(X[k+1],i),.085,KIRIS)
            if rg.random()<dolu:
                m=(x+X[k+1])/2; kutu((m,rg.uniform(-.4,.4),rg.uniform(-.7,.7)),(abs(X[k+1]-x)*rg.uniform(.5,.85),rg.uniform(.8,1.7),rg.uniform(1,2.2)),(BEYAZ,BEYAZ,KIRIS,ALTIN,KOYU)[int(rg.integers(5))])
kafes(-6.7,6.7,2.45,1); kafes(6.7,22.8,2.45,.8); kafes(-22.8,-6.7,2.45,.8)
for x in(-1.6,1.6):
    for z in(-1.5,1.5): cubuk((x,-1.7,z),(x*.8,Y+1.9,z*1.3),.14,KIRIS)
kutu((0,-.2,2.9),(11,.18,.9),KIRIS)   # taşıyıcı arabanın rayı
silindir((-22.8,0,0),(-24.2,0,0),[(0,1.6),(.1,1.75),(.9,1.75),(1,1.6)],KOYU,28); silindir((22.8,0,0),(24.2,0,0),[(0,1.6),(.1,1.75),(.9,1.75),(1,1.6)],KOYU,28)
# ana radyatörler: kirişten geriye uzanan üçer pano
for g in(1,-1):
    for i in(-1,0,1):
        x=g*13.6+i*3.6; e=np.array([0,-.34,-.94]); n=np.array([0,.94,-.34]); a=np.array([x,-1.2,-2.2]); cubuk(a,a+e*23,.13,KIRIS)
        for k in range(7):
            p=a+e*(1+k*3.13); q=p+e*3.0; w=np.array([1.62,0,0])
            for s in(1,-1): v=[p-w+n*s*.05,p+w+n*s*.05,q+w+n*s*.05,q-w+n*s*.05]; dort(*(v if np.cross(v[1]-v[0],v[3]-v[0])@n*s>0 else v[::-1]),RADYATOR)
# robot kol
def boru(ps,r):
    for a,b in zip(ps,ps[1:]): silindir(a,b,[(0,r),(1,r)],KOL,14)
    for a in ps: silindir(np.array(a)-(0,0,.35),np.array(a)+(0,0,.35),[(0,r*1.5),(1,r*1.5)],KOL,14)
boru([(3.2,-.1,3.3),(3.2,2.2,3.9),(6.4,7.6,6.8),(10.8,2.6,11.8),(11.2,1.3,12.6)],.18)
for a in((-20.5,2.2,0),(20.5,2.2,0),(-4.5,2.2,.8)): cubuk(a,(a[0],a[1]+2.4,a[2]),.08,KIRIS); silindir((a[0],a[1]+2.4,a[2]),(a[0],a[1]+2.75,a[2]+.4),[(0,.1),(1,.62)],BEYAZ,18)
# --- kubbe: altı yan, bir alt pencere; içinden dışarı bakılır
NODE='kubbe'; cx,cz=6.6,-7.3; yt,yb=Y-2.0,Y-3.62
def alti(y,R,k): w=math.radians(60*k+30); return np.array([cx+math.cos(w)*R,y,cz+math.sin(w)*R])
silindir((cx,Y-1.5,cz),(cx,yt-.12,cz),[(0,1.62),(.8,1.62),(1,1.5)],BEYAZ,30,(0,0))
for k in range(6):
    a,b,c,d=alti(yt-.1,1.5,k),alti(yt-.1,1.5,k+1),alti(yb,.74,k+1),alti(yb,.74,k); cubuk(a,d,.15,IC,.17); cubuk(a,b,.17,IC,.2); cubuk(d,c,.13,IC,.15); ic=lambda p:p+(np.array([cx,(yt+yb)/2,cz])-p)*.09
    A,B,C2,E=map(ic,(a,b,c,d)); cubuk(A,B,.05,KOYU); cubuk(A,E,.04,KOYU); cubuk(E,C2,.04,KOYU)
    m=(d+c)/2; e=(m-(cx,yb,cz)); cubuk(d,(cx,yb,cz)+(d-(cx,yb,cz))*.72,.05,IC,.05)
silindir((cx,yb+.05,cz),(cx,yb-.05,cz),[(0,.52),(.02,.60),(.98,.60),(1,.52)],IC,36,(0,0)); 
for i in range(36):   # yuvarlak pencerenin iç bileziği (içeriye bakan yüz)
    w0,w1=2*math.pi*i/36,2*math.pi*(i+1)/36; q=lambda w,R,y:(cx+math.cos(w)*R,y,cz+math.sin(w)*R); dort(q(w0,.52,yb-.05),q(w1,.52,yb-.05),q(w1,.52,yb+.05),q(w0,.52,yb+.05),IC); dort(q(w0,.52,yb+.05),q(w1,.52,yb+.05),q(w1,.74,yb+.05),q(w0,.74,yb+.05),IC); dort(q(w0,.74,yb-.05),q(w1,.74,yb-.05),q(w1,.52,yb-.05),q(w0,.52,yb-.05),IC)
for i in range(30):   # iç duvar
    w0,w1=2*math.pi*i/30,2*math.pi*(i+1)/30; q=lambda w,R,y:(cx+math.cos(w)*R,y,cz+math.sin(w)*R); dort(q(w1,1.44,yt-.1),q(w0,1.44,yt-.1),q(w0,1.44,yt+.9),q(w1,1.44,yt+.9),IC)
# --- güneşi izleyen uçlar
for j,g in enumerate((1,-1)):
    NODE='dis%d'%j; kafes(g*24.2,g*53,2.6,.7); kutu((g*41.5,0,0),(2.2,3.2,3.2),KIRIS)
    for x in(34.8,49.6):
        silindir((g*x,-2.4,0),(g*x,2.4,0),[(0,.55),(1,.55)],KOYU,20); e=np.array([0,0,-1.]) if x<40 else np.array([0,0,-1.])
        for k in range(5):
            p=np.array([g*(x-4.6),0,-2.3])+e*k*2.1
            for s in(1,-1): v=[p+(-1.7,0,0)+np.array([0,s*.04,0]),p+(1.7,0,0)+np.array([0,s*.04,0]),p+(1.7,0,-2)+np.array([0,s*.04,0]),p+(-1.7,0,-2)+np.array([0,s*.04,0])]; dort(*(v if np.cross(v[1]-v[0],v[3]-v[0])[1]*s>0 else v[::-1]),RADYATOR)
def kanat(yeni):   # yerel: +y boy, +z hücreli yüz; kökü y=0
    for g in(1,-1):
        x0,x1=g*.45,g*5.05; 
        for k in range(16):   # katlanır örtünün hafif dalgası
            y0,y1=1.7+k*2.02,1.7+(k+1)*2.02; h0,h1=(.05 if k%2 else 0),(0 if k%2 else .05)
            for s in(1,-1):
                q=[(x0,y0,h0+s*.012),(x1,y0,h0+s*.012),(x1,y1,h1+s*.012),(x0,y1,h1+s*.012)]; uv=[(abs(p[0])-.45,p[1]-1.7) for p in q]; f=(g*s>0); q=q if f else q[::-1]; dort(*q,HUCRE if s>0 else ARKA,uv if f else uv[::-1])
        kutu((g*2.75,1.5,0),(4.9,.4,.45),BEYAZ); kutu((g*2.75,34.2,0),(4.9,.3,.35),BEYAZ)
        for x in(.45,5.05): cubuk((g*x,1.6,.03),(g*x,34.2,.03),.05,KIRIS)
    for i in range(3): w=[2*math.pi*(i+t)/3 for t in(0,1)]; p=[(math.cos(v)*.36,math.sin(v)*.36) for v in w]; cubuk((p[0][0],0,p[0][1]-.1),(p[0][0],34.3,p[0][1]-.1),.055,KIRIS); [cubuk((p[0][0],y,p[0][1]-.1),(p[1][0],y+1.4,p[1][1]-.1),.035,KIRIS) for y in np.arange(.4,32.8,1.4)]
    silindir((0,-.2,0),(0,1.6,0),[(0,.5),(1,.62)],KOYU,18)
    if yeni:   # öne eklenen açılır yeni paneller
        o=np.array([0,1.2,.9]); e=np.array([0,math.cos(.17),math.sin(.17)]); n=np.array([0,-math.sin(.17),math.cos(.17)]); x=np.array([3.0,0,0]); a=o+e*.4; b=o+e*18.6
        dort(a-x+n*.02,a+x+n*.02,b+x+n*.02,b-x+n*.02,YENI,[(0,0),(6,0),(6,18.2),(0,18.2)]); dort(b-x-n*.02,b+x-n*.02,a+x-n*.02,a-x-n*.02,KIRIS)
        for g in(1,-1): cubuk(a+x*g*1.02,b+x*g*1.02,.1,KIRIS)
        silindir(a-x*1.05,a+x*1.05,[(0,.17),(1,.17)],BEYAZ,12); cubuk(b-x*1.05,b+x*1.05,.12,KIRIS); cubuk((0,.6,0),o,.3,KIRIS)
NODE='kanatA'; kanat(True); NODE='kanatB'; kanat(False)
# --- ortam gölgesi: sabit gövde kendi içinde; dönen parçalar yalnız kendi ağıyla
import trimesh
from trimesh.ray.ray_pyembree import RayMeshIntersector
Nn=64; g=np.arange(Nn)+.5; ph=np.arccos(np.sqrt(1-g/Nn)); th=math.pi*(1+5**.5)*g; HM=np.stack([np.sin(ph)*np.cos(th),np.sin(ph)*np.sin(th),np.cos(ph)],1)
E={k:[np.concatenate(v) for v in d] for k,d in D.items()}
def golge(P,N,T,men):
    r=RayMeshIntersector(trimesh.Trimesh(T,np.arange(len(T)).reshape(-1,3),process=False)); up=np.where(np.abs(N[:,1:2])<.9,[[0,1,0]],[[1,0,0]]); t=np.cross(up,N); t/=np.linalg.norm(t,axis=1,keepdims=True); b=np.cross(N,t)
    R=(t[:,None]*HM[None,:,:1]+b[:,None]*HM[None,:,1:2]+N[:,None]*HM[None,:,2:3]).reshape(-1,3); O=np.repeat(P+N*.02,Nn,0); loc,ri,_=r.intersects_location(O,R,multiple_hits=False); h=np.zeros(len(O)); h[ri]=np.clip(1.1-np.linalg.norm(loc-O[ri],axis=1)/men,0,1); return 1-h.reshape(-1,Nn).mean(1)
sabit=np.concatenate([E['govde'][0],E['kubbe'][0]]); AO={k:golge(v[0],v[1],sabit if k in('govde','kubbe') else v[0],9 if k in('govde','kubbe') else 5) for k,v in E.items()}
# --- GLB
O=bytearray(); g={'asset':{'version':'2.0','generator':'CinAir iss.py'},'scene':0,'scenes':[{'nodes':[]}],'nodes':[],'meshes':[],'accessors':[],'bufferViews':[],'materials':[{'name':'m','doubleSided':False,'pbrMetallicRoughness':{'baseColorFactor':[1,1,1,1],'metallicFactor':0,'roughnessFactor':.6}}]}
def acc(a,ct,ty,norm=False,hedef=34962):
    while len(O)%4: O.append(0)
    b=a.tobytes(); g['bufferViews'].append({'buffer':0,'byteOffset':len(O),'byteLength':len(b),'target':hedef}); O.extend(b); q={'bufferView':len(g['bufferViews'])-1,'componentType':ct,'count':len(a),'type':ty}
    if norm: q['normalized']=True
    if ty=='VEC3' and ct==5126: q['min']=a.min(0).tolist(); q['max']=a.max(0).tolist()
    g['accessors'].append(q); return len(g['accessors'])-1
M={}; say=0
for k,(P,N,T,Z) in E.items():
    X=np.concatenate([np.round(P*1000),np.round(N*127),np.round(T*1000),Z[:,None],np.round(AO[k][:,None]*255)],1).astype(np.int64); u,ix,inv=np.unique(X,axis=0,return_index=True,return_inverse=True); inv=inv.ravel(); say+=len(P)//3
    n=np.zeros((len(u),4),np.int8); n[:,:3]=u[:,3:6]; z=np.zeros((len(u),4),np.uint8); z[:,0]=u[:,8]; z[:,1]=np.clip(u[:,9],0,255)
    pr={'attributes':{'POSITION':acc((u[:,:3]/1000).astype(np.float32),5126,'VEC3'),'NORMAL':None,'TEXCOORD_0':acc((u[:,6:8]/1000).astype(np.float32),5126,'VEC2'),'_ZONE':None},'indices':acc(inv.astype('<u2' if len(u)<65535 else '<u4'),5123 if len(u)<65535 else 5125,'SCALAR',hedef=34963),'material':0}
    for ad,a,ct,nr in(('NORMAL',n,5120,True),('_ZONE',z,5121,False)):
        pr['attributes'][ad]=acc(a,ct,'VEC3',nr); g['bufferViews'][-1]['byteStride']=4
    g['meshes'].append({'primitives':[pr]}); M[k]=len(g['meshes'])-1
def dugum(ad,m,**k): g['nodes'].append({'name':ad,'mesh':m,**k}); g['scenes'][0]['nodes'].append(len(g['nodes'])-1)
for k in('govde','kubbe','dis0','dis1'): dugum(k,M[k])
for i in range(8): dugum('kanat%d'%i,M['kanatB' if i in(1,6) else 'kanatA'],translation=[(34.8,49.6,-34.8,-49.6)[i//2],2.4 if i%2==0 else -2.4,0],rotation=[0,0,0,1] if i%2==0 else [0,0,1,0])
while len(O)%4: O.append(0)
g['buffers']=[{'byteLength':len(O)}]; js=json.dumps(g,separators=(',',':')).encode(); js+=b' '*(-len(js)%4)
open(U,'wb').write(struct.pack('<III',0x46546C67,2,28+len(js)+len(O))+struct.pack('<II',len(js),0x4E4F534A)+js+struct.pack('<II',len(O),0x4E4942)+bytes(O)); print('ucgen',say,'boyut',os.path.getsize(U)//1024,'KB',{k:len(v[0])//3 for k,v in E.items()})
