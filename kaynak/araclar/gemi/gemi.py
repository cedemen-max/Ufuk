"""Canlı denizdeki gemilerin modelleri (Blender bpy ile): python gemi.py [id,id] ; python gemi.py paket
CinAir'in kendi tasarımıdır; hazır model, fotoğraf, şirket rengi ya da logosu yoktur.
Çıktı: /tmp/gemi/<id>_<ayrıntı>.npz ; paket → u/g_<id>.bin (izlenen gemi, tam ayrıntı) ve u/gemiler.bin (çevredekiler: orta ve uzak hal), gzip.
Eksen: x sol, y yukarı (su hattı 0), z burun, metre. Köşe: yer, normal, doku (yüzeyde metre), malzeme no, gölge (ışın izleme), tohum.
Malzemeleri oyundaki gölgelendirici çizer (deniz.js, DZ_FS); numaralar orada da aynı olmalı."""
import sys,math,os,json,gzip,struct,numpy as np
GOVDE,GUV,EV,PEN,KOPRU,BALKON,CAM,KY,KU,KA,RAY,KAFES,BACA,CAN,AHSAP,METAL,SARI,SIYAH,AMBAR,BEZ,HAVUZ,LASTIK,RENK,KIRM,LOMBOZ,SALON,DUZ=range(1,28)
K=os.path.normpath(os.path.dirname(os.path.abspath(__file__))+'/../..'); O='/tmp/gemi/'
V=lambda *a:np.array(a,float); lerp=lambda a,b,t:a+(b-a)*t; clip=lambda x,a,b:max(a,min(b,x))
class G:
    def __init__(s,ay): s.ay=ay; s.p=[];s.n=[];s.t=[];s.m=[];s.i=[]; s.I=[]; s.nv=0; s.kop=None
    def ek(s,P,N,T,I,m,tohum=0):
        P=np.asarray(P,float).reshape(-1,3); N=np.asarray(N,float).reshape(-1,3); l=np.linalg.norm(N,axis=1,keepdims=True); N=np.where(l>1e-9,N/np.maximum(l,1e-9),[[0,1.,0]]); I=np.asarray(I,int).reshape(-1,3).copy()
        if N.shape[0]==1: N=np.repeat(N,len(P),0)
        c=np.cross(P[I[:,1]]-P[I[:,0]],P[I[:,2]]-P[I[:,0]]); al=np.linalg.norm(c,axis=1)>1e-9; I,c=I[al],c[al]; ters=(c*N[I].sum(1)).sum(1)<0; I[ters]=I[ters][:,[0,2,1]]
        s.p.append(P);s.n.append(N);s.t.append(np.asarray(T,float).reshape(-1,2));s.m.append(np.tile([m,tohum],(len(P),1)));s.i.append(I+s.nv);s.nv+=len(P)
    def dort(s,a,b,c,d,m,uv=None,n=None,toh=0):
        a,b,c,d=(np.asarray(q,float) for q in(a,b,c,d)); n=np.cross(b-a,d-a) if n is None else n
        if uv is None: w,h=np.linalg.norm(b-a),np.linalg.norm(d-a); uv=[(0,0),(w,0),(w,h),(0,h)]
        s.ek([a,b,c,d],[n],uv,[0,1,2,0,2,3],m,toh)
    def kutu(s,x,y,z,a,h,d,m=EV,ust=None,toh=0,alt=False):      # x,z orta; y taban
        x0,x1,z0,z1,y1=x-a/2,x+a/2,z-d/2,z+d/2,y+h; u=ust or (EV if m in(PEN,KOPRU,BALKON,LOMBOZ,SALON,CAM) else m)
        s.dort((x1,y,z0),(x1,y,z1),(x1,y1,z1),(x1,y1,z0),m,n=(1,0,0),toh=toh); s.dort((x0,y,z0),(x0,y,z1),(x0,y1,z1),(x0,y1,z0),m,n=(-1,0,0),toh=toh)
        s.dort((x0,y,z1),(x1,y,z1),(x1,y1,z1),(x0,y1,z1),m,n=(0,0,1),toh=toh); s.dort((x0,y,z0),(x1,y,z0),(x1,y1,z0),(x0,y1,z0),m,n=(0,0,-1),toh=toh); s.dort((x0,y1,z0),(x1,y1,z0),(x1,y1,z1),(x0,y1,z1),u,n=(0,1,0),toh=toh)
        if alt: s.dort((x0,y,z0),(x1,y,z0),(x1,y,z1),(x0,y,z1),u,n=(0,-1,0),toh=toh)
    def priz(s,A,y0,y1,m,ust=EV,B=None,toh=0,alt=False):     # A: yuvar() çıktısı [(x,z,nx,nz)], B: üstteki kesit
        B=B or A; n=len(A); P=[];N=[];T=[];I=[]; u=0
        for i in range(n):
            a,b,c,d=A[i],A[(i+1)%n],B[i],B[(i+1)%n]; w=math.hypot(b[0]-a[0],b[1]-a[1])
            if w<1e-4: continue
            o=len(P); P+=[(a[0],y0,a[1]),(b[0],y0,b[1]),(d[0],y1,d[1]),(c[0],y1,c[1])]; k=np.array([(b[1]-a[1]),0,-(b[0]-a[0])]); e=np.cross(np.subtract(P[o+1],P[o]),np.subtract(P[o+3],P[o])); ny=e[1]/max(math.hypot(e[0],e[2]),1e-6)*(1 if e[0]*a[2]+e[2]*a[3]>0 else -1)
            N+=[(a[2],ny,a[3]),(b[4] if len(b)>4 else b[2],ny,b[5] if len(b)>4 else b[3]),(b[4] if len(b)>4 else b[2],ny,b[5] if len(b)>4 else b[3]),(a[2],ny,a[3])]; T+=[(u,0),(u+w,0),(u+w,y1-y0),(u,y1-y0)]; I+=[o,o+1,o+2,o,o+2,o+3]; u+=w
        s.ek(P,N,T,I,m,toh)
        for q,y,g in((B,y1,1),(A,y0,-1)):
            if g<0 and not alt or ust is None: continue
            c=np.mean([(k[0],k[1]) for k in q],0); s.ek([(c[0],y,c[1])]+[(k[0],y,k[1]) for k in q],[(0,g,0)],[(c[1],c[0])]+[(k[1],k[0]) for k in q],[(0,i+1,(i+1)%n+1) for i in range(n)],ust,toh)
    def boru(s,a,b,r,m=METAL,r2=None,n=None,kap=True):
        a,b=V(*a),V(*b); r2=r if r2 is None else r2; n=n or (8 if s.ay>1 else 4); f=b-a; L=np.linalg.norm(f); f/=L; u=V(0,1,0) if abs(f[1])<.9 else V(0,0,1); x=np.cross(u,f); x/=np.linalg.norm(x); y=np.cross(f,x); P=[];N=[];T=[];I=[]
        for i in range(n+1): w=2*math.pi*i/n; d=x*math.cos(w)+y*math.sin(w); P+=[a+d*r,b+d*r2]; N+=[d,d]; T+=[(w*r,0),(w*r,L)]
        for i in range(n): I+=[2*i,2*i+1,2*i+3,2*i,2*i+3,2*i+2]
        s.ek(P,N,T,I,m)
        for c,R,q in((b,r2,f),(a,r,-f)):
            if kap and s.ay>0 and R>.05 and (q is f or s.ay>1 and R>.2): s.ek([c]+[c+(x*math.cos(2*math.pi*i/n)+y*math.sin(2*math.pi*i/n))*R for i in range(n)],[q],[(0,0)]*(n+1),[(0,i+1,(i+1)%n+1) for i in range(n)],m)
    def izgara(s,P,T,m,toh=0,ters=False):                    # P[i][j]: düzgün normalli yüzey
        P=np.asarray(P,float); T=np.asarray(T,float); a,b=P.shape[:2]; N=np.zeros_like(P); I=[]
        for i in range(a-1):
            for j in range(b-1): q=[i*b+j,(i+1)*b+j,(i+1)*b+j+1,i*b+j+1]; I+=[(q[0],q[1],q[2]),(q[0],q[2],q[3])]
        F=P.reshape(-1,3); NN=np.zeros_like(F); I=np.array(I); c=np.cross(F[I[:,1]]-F[I[:,0]],F[I[:,2]]-F[I[:,0]])
        for k in range(3): np.add.at(NN,I[:,k],c)
        s.ek(F,-NN if ters else NN,T.reshape(-1,2),I,m,toh); return
    def ray(s,Q,h=1.05,kapali=False):                        # korkuluk: çubukları gölgelendirici çizer
        if s.ay<1: return
        Q=[V(*q) for q in Q]; Q=Q+[Q[0]] if kapali else Q; u=0
        for a,b in zip(Q,Q[1:]):
            w=np.linalg.norm(b-a)
            if w>.05: s.dort(a,b,b+V(0,h,0),a+V(0,h,0),RAY,uv=[(u,0),(u+w,0),(u+w,h),(u,h)])
            u+=w
    def kafes(s,a,b,w,w2=None,m=KAFES,toh=0):                       # dört yüzlü kafes kiriş
        a,b=V(*a),V(*b); f=b-a; L=np.linalg.norm(f); f/=L; w2=w2 or w; u=V(0,1,0) if abs(f[1])<.9 else V(0,0,1); x=np.cross(u,f); x/=np.linalg.norm(x); y=np.cross(f,x); k=[(-1,-1),(1,-1),(1,1),(-1,1)]
        for i in range(4):
            p,q=k[i],k[(i+1)%4]; A=x*p[0]+y*p[1]; B=x*q[0]+y*q[1]; s.dort(a+A*w/2,a+B*w/2,b+B*w2/2,b+A*w2/2,m,uv=[(0,0),(1,0),(1,L/w),(0,L/w)],n=A+B,toh=toh)
    def filika(s,x,y,z,L=7.5,m=CAN,r=1.35):                       # kapalı can filikası ve mataforası
        if s.ay<1: return s.kutu(x,y,z,r*1.6,r*1.6,L*.9,m)
        n=9 if s.ay>1 else 5; k=10 if s.ay>1 else 6; P=[];T=[]
        for i in range(n):
            t=-1+2*i/(n-1); R=(1-abs(t)**3.2)**.5 if abs(t)<1 else .02; P.append([(x+math.cos(w)*r*R,y+r+(math.sin(w)*(1.25 if math.sin(w)>0 else .95))*r*(.35+.65*R),z+t*L/2) for w in(2*math.pi*j/k for j in range(k+1))]); T.append([(t*L/2,j) for j in range(k+1)])
        s.izgara(P,T,m)
        if s.ay>1:
            i=-1 if x>0 else 1
            for e in(-.33,.33): s.boru((x+i*r*1.5,y-.6,z+e*L),(x+i*r*1.1,y+r*2.5,z+e*L),.13,EV,n=5); s.boru((x+i*r*1.1,y+r*2.5,z+e*L),(x,y+r*2.35,z+e*L),.11,EV,n=5)
    def direk(s,x,y,z,h,yan=3,rad=2):                       # radar direği
        s.boru((x,y,z),(x,y+h,z),.045*h**.7+.05,EV,.03*h**.5)
        if s.ay<1: return
        s.boru((x-yan/2,y+h*.62,z),(x+yan/2,y+h*.62,z),.07,EV,n=4)
        for i in range(rad): s.boru((x,y+h*(.4+.32*i),z),(x,y+h*(.4+.32*i),z+.9),.09,EV,n=4); s.kutu(x,y+h*(.4+.32*i)+.1,z+.9,yan*(.8-.25*i),.24,.3,EV)
        if s.ay>1:
            for e in(-1,1): s.boru((x+e*yan*.45,y+h*.62,z),(x+e*yan*.45,y+h*1.05,z),.035,EV,.015,n=4,kap=False)
    def kubbe(s,x,y,z,r):                                   # uydu anteni
        if s.ay<1: return
        n,k=(5,10) if s.ay>1 else (3,6); s.boru((x,y,z),(x,y+r*.5,z),r*.5,EV); s.izgara([[(x+math.cos(w)*r*math.sin(a),y+r*1.2+r*math.cos(a),z+math.sin(w)*r*math.sin(a)) for w in(2*math.pi*j/k for j in range(k+1))] for a in(math.pi*.8*(i+.02)/(n-1) for i in range(n))],[[(0,0)]*(k+1)]*n,EV)
def yuvar(x,z,a,d,r,n=4,on=None,ark=None):                   # köşeleri yuvarlak dikdörtgen; on: burun yarıçapı
    q=[]; R=[on or r,ark or r,ark or r,on or r]; C=[(1,1),(1,-1),(-1,-1),(-1,1)]
    for i,(sx,sz) in enumerate(C):
        rr=min(R[i],a/2-.001,d/2-.001); m=max(1,n if rr>.02 else 1); w0=[0,math.pi/2,math.pi,1.5*math.pi][i]
        for j in range(m+1):
            w=w0+math.pi/2*j/m; nx,nz=math.sin(w+0),math.cos(w); q.append((x+sx*(a/2-rr)+nx*rr,z+sz*(d/2-rr)+nz*rr,nx,nz))
    # köşede iki yüz ayrı normal ister: yay noktaları kendi normalini taşır, düz kenarlar komşularınkini
    return q
def kay(q,dx=0,dz=0,k=1,kz=None):
    c=np.mean([(e[0],e[1]) for e in q],0); kz=k if kz is None else kz; return [(c[0]+(e[0]-c[0])*k+dx,c[1]+(e[1]-c[1])*kz+dz,*e[2:]) for e in q]
class Tekne:
    """gövde yüzeyi: burun ve kıç formu, güverte yükselmesi, baş kasara, küpeşte"""
    def __init__(s,L,B,D,le=.2,lr=.22,pw=1.7,pd=2.6,qw=1.,qd=.6,rake=None,srake=None,ks=.9,kw=.35,sheer=0,kics=0,bk=0,bkh=0,pp=0,pph=0,kup=1.0,x0=0,iki=False):
        s.__dict__.update(L=L,B=B,D=D,le=le,lr=lr,pw=pw,pd=pd,qw=qw,qd=qd,rake=L*.03 if rake is None else rake,srake=L*.02 if srake is None else srake,ks=ks,kw=kw,sheer=sheer,kics=kics,bk=bk,bkh=bkh,pp=pp,pph=pph,kup=kup,x0=x0,iki=iki)
    def yd(s,z):
        t=z/s.L+.5; y=s.D+s.sheer*max(0,(t-.55)/.45)**2+s.kics*max(0,(.4-t)/.4)**2
        if s.bk: y+=s.bkh*clip((t-(1-s.bk))*s.L/1.2+1,0,1)
        if s.pp: y+=s.pph*clip((s.pp-t)*s.L/1.2+1,0,1)
        return y
    def uc(s,v): return s.L/2-s.rake*(1-v),-s.L/2+s.srake*(1-v)
    def hb(s,z,y):
        v=clip(y/s.D,0,1.15); zb,zs=s.uc(min(v,1)); p=lerp(s.pw,s.pd,v); q=lerp(s.qw,s.qd,min(v,1)); a=(zb-z)/(s.le*s.L); r=(z-zs)/(s.lr*s.L); fb=(1-(1-clip(a,0,1))**p)**q
        if s.iki: fa=(1-(1-clip(r,0,1))**p)**q
        else: k=lerp(s.kw,s.ks,min(v,1)); fa=k+(1-k)*(1-(1-clip(r,0,1))**2.2)
        return s.B/2*fb*fa
    def ciz(s,g,guv=GUV,n=None,m=GOVDE,guverte=True):
        n=n or [9,20,46][g.ay]; j=[3,6,10][g.ay]; t=[0.]
        e=np.linspace(0,1,n); T=list(np.where(e<.5,.5*(2*e)**1.7,1-.5*(2-2*e)**2.0))
        for k in([1-s.bk-1.2/s.L,1-s.bk] if s.bk else [])+([s.pp,s.pp+1.2/s.L] if s.pp else []): T.append(k)
        T=sorted(T); W=np.linspace(0,1,j)**.8
        for si in(1,-1):
            P=[];U=[]
            for t in T:
                z0=(t-.5)*s.L; yd=s.yd(z0); r=[];u=[]
                for w in W: y=-1.2+(yd+1.2)*w; zb,zs=s.uc(clip(y/s.D,0,1)); z=zs+(zb-zs)*t; r.append((s.x0+si*s.hb(z,y),y,z)); u.append((z,y))
                P.append(r);U.append(u)
            g.izgara(P,U,m,ters=si<0)
        # kıç aynası
        P=[];U=[]
        for w in W:
            yd=s.yd(-s.L/2); y=-1.2+(yd+1.2)*w; z=s.uc(clip(y/s.D,0,1))[1]; h=s.hb(z,y); P.append([(s.x0+h*q,y,z) for q in(-1,-.5,0,.5,1)]); U.append([(h*q+500,y) for q in(-1,-.5,0,.5,1)])
        if not s.iki: g.izgara(P,U,m,ters=False)
        if not guverte: return
        # güverte ve küpeştenin içi
        k=s.kup if g.ay else 0; nx=[3,5,9][g.ay]; P=[];U=[];Q={1:[],-1:[]};Uq=[]
        for t in T:
            z0=(t-.5)*s.L; yd=s.yd(z0); z=clip(z0,s.uc(clip((yd-k)/s.D,0,1))[1]+.25 if g.ay else -s.L/2,s.L/2-.3 if g.ay else s.L/2); y=yd-k; h=max(0,min(s.hb(z,yd),s.hb(z,y)+.1)-.18*bool(k)); P.append([(s.x0+h*q,y,z) for q in np.linspace(-1,1,nx)]); U.append([(z,h*q) for q in np.linspace(-1,1,nx)])
            Uq.append([(z,2.+k),(z,2.)])
            for si in(1,-1): Q[si].append([(s.x0+si*h,yd,z),(s.x0+si*h,y,z)])
        P=np.array(P); g.ek(P.reshape(-1,3),[(0,1,0)],np.array(U).reshape(-1,2),[q for i in range(len(T)-1) for a in range(nx-1) for q in((i*nx+a,(i+1)*nx+a,(i+1)*nx+a+1),(i*nx+a,(i+1)*nx+a+1,i*nx+a+1))],guv)
        if k:
            for si in(1,-1): g.izgara(Q[si],Uq,EV if m==DUZ else METAL,ters=si>0)
            yd=s.yd(-s.L/2); z=s.uc(clip((yd-k)/s.D,0,1))[1]+.25; h=min(s.hb(z,yd),s.hb(z,yd-k)+.1)-.18; g.dort((s.x0-h,yd-k,z),(s.x0+h,yd-k,z),(s.x0+h,yd,z),(s.x0-h,yd,z),METAL,n=(0,0,1))
    def kenar(s,z0,z1,n=12,ic=.25,y=None): return {si:[(s.x0+si*(min(s.hb(z,s.yd(z)),s.hb(z,s.yd(z)-s.kup)+.1)-ic),(s.yd(z)-s.kup if y is None else y),z) for z in np.linspace(z0,z1,n)] for si in(1,-1)}
    def rayla(s,g,z0,z1,n=12,ic=.25,ek=0):
        for q in s.kenar(z0,z1,n,ic).values(): g.ray([(a,b+ek,c) for a,b,c in q])
    def isik(s,g,y,z):   # seyir fenerleri
        g.I+=[[s.B*.48,y,z,'#ff3b30',1.7],[-s.B*.48,y,z,'#35ff7a',1.7],[0,s.yd(-s.L/2)+.8,-s.L/2,'#fff4d6',1.6]]
# ---------------- ortak parçalar ----------------
def irgat(g,t,z,B):      # baş taraftaki ırgatlar, babalar, çıpa
    if g.ay<1: return
    y=t.yd(z)-t.kup
    for e in(-1,1):
        g.boru((e*B*.10,y+.9,z),(e*B*.22,y+.9,z),.7,METAL); g.kutu(e*B*.07,y,z,1.2,1.5,2.,METAL)
        h=t.hb(z+t.L*.012,t.D*.75); g.kutu(e*(h+.15),t.D*.62,z+t.L*.012,.5,2.2,1.6,SIYAH,alt=True)
        if g.ay>1:
            for q in(-3,3.5,7): h=t.hb(z+q,t.yd(z+q))-1.2; [g.boru((e*h,y,z+q+d),(e*h,y+.75,z+q+d),.22,SIYAH) for d in(-.5,.5)] if h>1 else 0
def kosk(g,z,y,a,d,kat,ka=2.8,kan=None,pen=PEN,r=.6,kop_d=None,merd=True,daral=.0):
    """yük gemisinin yaşam mahalli; dönüş: köprü üstünün tabanı"""
    if g.ay<1: g.kutu(0,y,z,a,ka*kat,d,pen)
    for i in range(kat):
        if g.ay<1: break
        A=a*(1-daral*i); D=d*(1-daral*i); q=yuvar(0,z,A,D,r,2 if g.ay>1 else 1); yy=y+ka*i; g.priz(q,yy,yy+ka,pen if i or kat<3 else LOMBOZ,None,toh=i)
        c=kay(q,k=1+.9/A,kz=1+1.6/D); g.priz(c,yy+ka-.14,yy+ka,EV,GUV if i<kat-1 else EV,alt=g.ay>1)
        if i<kat-1 or 1: g.ray([(e[0],yy+ka,e[1]) for e in c],kapali=True)
        if g.ay>1 and merd and i<kat-1:   # dış merdivenler
            for e in(-1,1): s=1 if (i%2) else -1; g.dort((e*(A/2+.15),yy,z-D/2+1+(1-s)*1.6),(e*(A/2+.95),yy,z-D/2+1+(1-s)*1.6),(e*(A/2+.95),yy+ka,z-D/2+1+(1+s)*1.6),(e*(A/2+.15),yy+ka,z-D/2+1+(1+s)*1.6),METAL)
    T=y+ka*kat; kd=kop_d or d*.62; kz=z+(d-kd)/2+.25; ay=g.ay; W=a*.86; q=yuvar(0,kz,W,kd,.8 if ay>1 else .4,2 if ay>1 else 1); u=kay(q,dz=.35,k=1.015); g.priz(q,T,T+ka,KOPRU,None,B=u) if ay else g.kutu(0,T,kz,W,ka,kd,KOPRU); c=kay(q,dz=.35,k=1.05); g.priz(c,T+ka,T+ka+.22,EV,EV,alt=ay>1)
    if kan and ay:         # köprü kanatları
        g.kutu(0,T-.2,kz+kd*.18,kan,.25,kd*.4,EV,alt=True)
        for e in(-1,1): x=e*(kan/2-1.1); g.kutu(x,T,kz+kd*.18,2.2,ka*.92,kd*.4,KOPRU,alt=True); g.dort((e*W/2,T,kz+kd*.38),(x,T,kz+kd*.38),(x,T+1.1,kz+kd*.38),(e*W/2,T+1.1,kz+kd*.38),EV); g.dort((e*W/2,T,kz-kd*.02),(x,T,kz-kd*.02),(x,T+1.1,kz-kd*.02),(e*W/2,T+1.1,kz-kd*.02),EV)
    elif kan: g.kutu(0,T-.2,kz,kan,ka*.8,kd*.4,KOPRU)
    g.ray([(e[0]*.96,T+ka+.22,e[1]) for e in q],kapali=True); return T,kz+kd/2,kz
def baca(g,x,y,z,a,h,d,m=BACA,egik=.06):
    q=yuvar(x,z,a,d,min(a,d)*.42,4 if g.ay>1 else 2) if g.ay else yuvar(x,z,a,d,.01,1); k=len(g.t); g.priz(q,y,y+h,m,SIYAH,B=kay(q,dz=-h*egik,k=.92)); g.t[k][:,1]/=h   # doku boyu 0..1: renk kuşağı
    if g.ay>1:
        for i in range(3): g.boru((x+(i-1)*a*.22,y+h-.3,z-h*egik),(x+(i-1)*a*.22,y+h+1.1,z-h*egik-.25),a*.075,SIYAH)
def vinc(g,x,y,z,h,boy,yon=1,yat=.32,m=SARI):   # güverte vinci
    g.boru((x,y,z),(x,y+h,z),1.25,EV,1.05); g.kutu(x,y+h,z,2.9,3.2,3.4,m,alt=True)
    if g.ay>1: g.kutu(x+.9,y+h+.7,z+yon*1.75,.95,1.4,.2,CAM)
    a=(x,y+h+1.2,z+yon*1.6); b=(x,y+h+1.2+boy*math.sin(yat),z+yon*(1.6+boy*math.cos(yat))); g.kafes(a,b,1.5,.7,toh=1) if g.ay else g.boru(a,b,.5,m)
    if g.ay>1:
        for e in(-.4,.4): g.boru((x+e,y+h+4.6,z-yon*1.),(b[0]+e*.4,b[1],b[2]),.05,SIYAH,n=3,kap=False)
        g.boru((x,y+h+3,z-yon*1.2),(x,y+h+5,z-yon*1.),.3,m); g.boru(b,(b[0],y+h*.55,b[2]),.05,SIYAH,n=3,kap=False); g.kutu(b[0],y+h*.55-1,b[2],.5,1,.5,SARI,alt=True)
# ---------------- gemiler ----------------
def konteyner(g,L,B,D,bay,ev,bc,kat,koy=0):
    t=Tekne(L,B,D,le=.21,lr=.2,pw=1.6,pd=2.9,qw=1.05,qd=.62,rake=L*.035,srake=L*.03,ks=.96,kw=.3,sheer=D*.10,bk=.085,bkh=D*.14,kup=1.3); t.ciz(g); irgat(g,t,L*.44,B); y=D-1.3
    sr=int((B-1.6)//2.5); rng=np.random.RandomState(int(L)); ambar=1.9
    for k,(z,ters) in enumerate(bay):
        d=12.2; dar=min(1,(t.hb(z+6.5,D*.98)*2-1.)/(sr*2.5)); n=max(3,int(sr*dar)); n-= (n+sr)%2; g.kutu(0,y,z,n*2.5+.6,ambar,13.,AMBAR)
        tav=kat*(1-.32*max(0,(z/L-.12)/.32)**1.5)*(1 if z>-L*.36 else .85); 
        if g.ay>1 or (g.ay and k%2==0): 
            for e in(-1,1): g.kutu(e*(n*1.25+.25),y+ambar,z-6.65,.5,2.6*tav*.62,.45,METAL)   # bağlama köprüsü
            if g.ay>1: g.kutu(0,y+ambar+2.6*tav*.62-.5,z-6.65,n*2.5,.5,.5,METAL,alt=True); g.kutu(0,y+ambar+2.6*tav*.3,z-6.65,n*2.5,.35,.9,METAL,alt=True)
        taban=rng.uniform(.72,1.) if k%5 else rng.uniform(.4,.75); gr=1 if g.ay>1 else 3 if g.ay else n
        for i in range(0,n,gr):
            w=min(gr,n-i); h=int(clip(round(tav*taban+rng.uniform(-1.3,.9)),1,kat)); x0=-n*1.25+i*2.5; x1=x0+w*2.5-.06; Y0=y+ambar+.12; Y1=Y0+h*2.6; za,zb=z-d/2,z+d/2; r0=int(round((x0+sr*1.25)/2.5)); zi=(k*2)%200
            uz=[(zi*6.1,0),(zi*6.1+12.2,0),(zi*6.1+12.2,h*2.6),(zi*6.1,h*2.6)]
            g.dort((x1,Y0,za),(x1,Y0,zb),(x1,Y1,zb),(x1,Y1,za),KY,uv=uz,n=(1,0,0),toh=r0+w-1); g.dort((x0,Y0,za),(x0,Y0,zb),(x0,Y1,zb),(x0,Y1,za),KY,uv=uz,n=(-1,0,0),toh=r0)
            for zz,nn,zk in((zb,1,zi+1),(za,-1,zi)): g.dort((x0,Y0,zz),(x1,Y0,zz),(x1,Y1,zz),(x0,Y1,zz),KA,uv=[(r0*2.5,0),((r0+w)*2.5,0),((r0+w)*2.5,h*2.6),(r0*2.5,h*2.6)],n=(0,0,nn),toh=zk)
            g.dort((x0,Y1,za),(x0,Y1,zb),(x1,Y1,zb),(x1,Y1,za),KU,uv=[(zi*6.1,r0*2.5),(zi*6.1+12.2,r0*2.5),(zi*6.1+12.2,(r0+w)*2.5),(zi*6.1,(r0+w)*2.5)],n=(0,1,0),toh=h-1)
    ez,ed,ek=ev; T,zo,kz=kosk(g,ez,y,min(B*.92,B-1.5) if L<200 else B*.86,ed,ek,kan=B,r=.7,kop_d=min(ed*.8,8)); g.direk(0,T+3,kz-.5,8,4.5); g.kubbe(B*.2,T+3,kz-1.5,.9); g.kubbe(-B*.2,T+3,kz-1.5,.6); g.kop=[T+1.5,zo]
    bz,bh=bc; g.kutu(0,y,bz,B*.5,bh*.72,9 if L>200 else 5,EV); baca(g,0,y+bh*.72,bz,B*.2,bh*.4,6.5 if L>200 else 3.6)
    for e in(-1,1): g.filika(e*B*.46,y+3,ez-ed*.1,7.5 if L>200 else 5.5,r=1.3 if L>200 else 1)
    t.rayla(g,-L*.49,L*.40,24,ek=1.3); g.direk(0,t.yd(L*.455)-1.3,L*.455,9 if L>200 else 6,2,0); t.isik(g,T+1,kz); g.I+=[[0,T+11.5,kz,'#fff4d6',2.2],[0,t.yd(L*.455)+8,L*.455,'#fff4d6',1.8]]
def kont(g): konteyner(g,140,22,7.2,[(z,0) for z in(-24,-10,4,18,32,46)],(-52,11,5),(-61,15),5)
def kont_b(g):
    b=[(z,0) for z in(-149,-135)]+[(z,0) for z in(-104,-90,-76,-62,-48,-34,-20,-6,8,22,36,50)]+[(z,0) for z in(83,97,111,125,137.5)]; konteyner(g,334,46,13,b,(66.5,13,10),(-120,30),8)
def dokme(g):            # küçük kuru yük gemisi
    L,B,D=88,13,4.2; t=Tekne(L,B,D,le=.17,lr=.18,pw=2.2,pd=3.2,qw=.9,qd=.55,rake=3,srake=2.5,ks=.88,kw=.4,sheer=1.1,bk=.12,bkh=2.,pp=.2,pph=1.8,kup=.9); t.ciz(g); irgat(g,t,L*.445,B); y=D-.9
    for z,d in((-3.5,38),(24,14)): g.kutu(0,y,z,9.6,1.9,d,AMBAR); 
    n=10
    if g.ay:
        for i in range(n): z=-20+i*5.3-1; g.kutu(0,y+1.9,z if z<17 else 17.5+(i-7.2)*5,9.9,.35,4.9,AMBAR,toh=i)
        g.kutu(0,y+1.9,15.8,10,1.1,.9,SARI)
    yp=t.yd(-L*.42)-.9; T,zo,kz=kosk(g,-33.5,yp,10.2,9.5,2,ka=2.6,kan=B*.98,kop_d=5.2,r=.5); baca(g,0,yp+2.6,-40.2,2.6,6,2.6); g.direk(0,T+2.8,kz-1,6,3); g.kubbe(2.5,T+2.8,kz-1.4,.55); g.filika(3.9,yp+2.8,-40.3,5,r=.95); g.direk(0,t.yd(39)-.9,39,7,1.6,0); t.rayla(g,-L*.49,-L*.32,6,ek=.9); t.rayla(g,-L*.28,L*.36,16,ek=.9); g.kop=[T+1.4,zo]; t.isik(g,T+1,kz); g.I+=[[0,T+8.6,kz,'#fff4d6',2.],[0,t.yd(39)+6,39,'#fff4d6',1.7]]
def dokme_b(g):         # vinçli dökme yük gemisi
    L,B,D=190,32,7.5; t=Tekne(L,B,D,le=.13,lr=.17,pw=2.4,pd=3.4,qw=.75,qd=.5,rake=3.5,srake=4,ks=.9,kw=.45,sheer=1.2,bk=.075,bkh=2.6,kup=1.); t.ciz(g); irgat(g,t,L*.455,B); y=D-1.; Z=[-52,-24.5,3,30.5,58]
    for i,z in enumerate(Z):
        g.kutu(0,y,z,17.5,1.9,19,METAL); 
        for e in(-1,1): g.kutu(e*4.45,y+1.9,z,8.7,.9,18.4,AMBAR,toh=i*2+(e>0))
        if g.ay>1:
            for e in(-1,1): [g.kutu(e*8.95,y,z+q,.35,1.9,.3,METAL) for q in(-7,-3.5,0,3.5,7)]; g.kutu(e*11.6,y+.55,z,4.6,.18,.25,METAL)
    for i,z in enumerate((-38.2,-10.7,16.8,44.3)): g.kutu(0,y,z,7,3.4,5,EV); vinc(g,0,y+3.2,z,9.5,23,1,.05)
    T,zo,kz=kosk(g,-74.5,y,25,13,4,kan=B,kop_d=7,r=.7); g.kutu(0,y,-86,13,9.5,7.5,EV); baca(g,0,y+9.5,-86.3,5.4,7.6,6); g.direk(0,T+3,kz-1,8,4.5); g.kubbe(4,T+3,kz-1.5,.8); g.filika(9.5,y+7.5,-84.5,7); g.filika(-13.7,y+3,-77,6,r=1.1); g.direk(0,t.yd(L*.46)-1,L*.46,9,2,0); t.rayla(g,-L*.49,L*.42,26,ek=1.)
    if g.ay>1:
        for e in(-1,1): g.boru((e*13.5,y+.5,-65),(e*13.5,y+.5,66),.18,METAL,n=5)
    g.kop=[T+1.5,zo]; t.isik(g,T+1,kz); g.I+=[[0,T+11.3,kz,'#fff4d6',2.2],[0,t.yd(L*.46)+8,L*.46,'#fff4d6',1.8]]
def tankerci(g,L,B,D,kat,n):
    b=L>200; t=Tekne(L,B,D,le=.13,lr=.18,pw=2.4,pd=3.4,qw=.75,qd=.5,rake=L*.015,srake=L*.02,ks=.9,kw=.45,sheer=D*.12,bk=.07,bkh=2.4 if b else 1.8,kup=.35); t.ciz(g); irgat(g,t,L*.45,B); y=D-.35; ed=L*.062+4; ez=-L*.375 if b else -L*.36; z0,z1=ez+ed/2+2,L*.42; s=1.35 if b else .8
    for i in range([1,3,7][g.ay]): x=(i-(3 if g.ay>1 else 1 if g.ay else 0))*s*.95*(1 if g.ay>1 else 2); g.boru((x,y+1.7*s,z0),(x,y+1.7*s,z1-(abs(x)*5 if g.ay else 0)),s*(.26 if g.ay else 1.6)*(1+.25*(i%3==0)),[METAL,KIRM,METAL,EV][i%4],n=6 if g.ay>1 else 4)
    if g.ay:
        g.kutu(s*5.2,y+3.0*s,(z0+z1)/2,1.7,.16,z1-z0,METAL,alt=True); [g.ray([(s*5.2+e*.85,y+3.0*s+.16,z0),(s*5.2+e*.85,y+3.0*s+.16,z1)]) for e in(-1,1)]   # güverte üstü yürüyüş yolu
        for i in range(n*2 if g.ay>1 else n): z=lerp(z0+3,z1-3,(i+.5)/(n*2 if g.ay>1 else n)); g.kutu(s*1.5,y,z,s*10.5,.35*s,.45,METAL); [g.kutu(q,y,z,.3,3.*s,.3,METAL) for q in(s*4.6,s*5.8)] if g.ay>1 else 0
    zm=(z0+z1)/2-L*.02
    for i in range(6 if g.ay>1 else 2 if g.ay else 0): z=zm+(i-(2.5 if g.ay>1 else .5))*s*1.9*(1 if g.ay>1 else 3); g.boru((-B*.40,y+1.9*s,z),(B*.40,y+1.9*s,z),s*.3,METAL,n=6 if g.ay>1 else 4)
    if g.ay:
        for e in(-1,1): g.kutu(e*B*.40,y,zm,2.*s,1.2*s,13*s,METAL); vinc(g,e*B*.14,y,zm+e*1.5*s,7*s+2,13*s,-1 if e>0 else 1,.03,EV) if e>0 or b else 0
        for i in range(n):          # tank kapakları ve havalandırma boruları
            z=lerp(z0+4,z1-6,(i+.5)/n)
            for e in(-1,1):
                g.boru((e*B*.3,y,z),(e*B*.3,y+1.3*s,z),s*.8,GUV,n=8 if g.ay>1 else 5)
                if g.ay>1: g.boru((e*B*.2,y,z+3),(e*B*.2,y+2.6*s,z+3),.16*s,KIRM,n=5); g.kutu(e*B*.36,y,z-4*s,1.6,1.1,1.2,METAL)
                if g.ay>1 and b: g.boru((e*B*.3,y+.6,z),(0,y+1.5*s,z),.16*s,METAL,n=5)
    T,zo,kz=kosk(g,ez,y,B*(.8 if b else .82),ed,kat,kan=B,kop_d=ed*.55,r=.7); bz=ez-ed/2-(5 if b else 2.6); g.kutu(0,y,bz,B*.42,2.8*kat*.7,8 if b else 4,EV); baca(g,0,y+2.8*kat*.7,bz-.4,B*.16,2.8*kat*.62,7 if b else 3.2); g.direk(0,T+3,kz-1,8 if b else 6,4.5); g.kubbe(B*.12,T+3,kz-1.5,.8); g.filika(0,y+2.8*2,-L*.478,6.5 if b else 4.6,r=1.2 if b else .9); g.filika(B*.44,y+3,ez,6 if b else 4.5,r=1.1 if b else .85); g.direk(0,t.yd(L*.46)-.35,L*.46,9 if b else 6,2,0); t.rayla(g,-L*.49,L*.485,28); g.kop=[T+1.5,zo]; t.isik(g,T+1,kz); g.I+=[[0,T+11,kz,'#fff4d6',2.2],[0,t.yd(L*.46)+8,L*.46,'#fff4d6',1.8]]
def tanker(g): tankerci(g,118,18,4.6,4,5)
def tanker_b(g): tankerci(g,250,44,9,5,8)
def salon(g,z,y,a,h,d,m=SALON,r=2.,on=None,sac=.8,ust=EV,ray=True,B=None,toh=0,ark=None):   # yolcu gemisinin bir katı: camlı duvar, saçak, korkuluk
    q=yuvar(0,z,a,d,r,[1,2,5][g.ay],on,ark); g.priz(q,y,y+h,m,None if g.ay else ust,B=B and kay(q,dz=B),toh=toh)
    if g.ay: c=kay(q,dz=B or 0,k=1+sac/a,kz=1+sac/d); g.priz(c,y+h-.16,y+h,EV,ust,alt=g.ay>1); g.ray([(e[0]*.985,y+h,e[1]) for e in c],kapali=True) if ray else 0
    return q
def vapur(g):        # şehir hatları tarzı yolcu vapuru
    L,B,D=60,12,2.7; t=Tekne(L,B,D,le=.3,lr=.24,pw=1.6,pd=2.2,qw=1.,qd=.72,rake=2.4,srake=2.4,ks=.55,kw=.25,sheer=1.5,kics=.5,kup=.95); t.ciz(g,AHSAP); y=D-.9; ka=2.6
    salon(g,-1.5,y,B*.84,ka,L*.70,SALON,r=1.,on=3.4,ark=2.4,ust=AHSAP,sac=1.6,toh=1); y2=y+ka; salon(g,-3.2,y2,B*.7,ka*.96,L*.52,SALON,r=.8,on=2.6,ark=1.5,ust=GUV,sac=1.9,toh=2); y3=y2+ka*.96
    if g.ay:   # üst güvertenin direkleri ve oturma yerleri
        for i in range(9 if g.ay>1 else 5): z=lerp(-L*.35,L*.28,i/(8 if g.ay>1 else 4)); [g.boru((e*B*.44,y2,z),(e*B*.41,y3-.1,z),.06,EV,n=4,kap=False) for e in(-1,1)]
        if g.ay>1: [g.kutu(e*1.3,y3,z,1.9,.45,.5,AHSAP) for e in(-1,1) for z in(-15,-13,-11,-9)]; [g.kutu(e*2.6,y2,z,2.,.45,.5,AHSAP) for e in(-1,1) for z in(-21,-19.4)]
    q=yuvar(0,8.5,5.2,5,.9,3 if g.ay>1 else 1,1.9); g.priz(q,y3,y3+2.5,KOPRU,EV,B=kay(q,dz=.2,k=1.02)); g.priz(kay(q,dz=.2,k=1.12),y3+2.5,y3+2.65,EV,EV); g.kutu(0,y3,8.2,B*.8,.12,2.6,AHSAP); g.ray([(-B*.4,y3+.1,9.4),(-B*.4,y3+.1,7),(B*.4,y3+.1,7),(B*.4,y3+.1,9.4)])
    baca(g,0,y3,-.5,2.5,5.6,3.4,egik=.12); g.direk(0,y3+2.6,7,4.6,2.4,1); g.boru((0,t.yd(25)-1,25),(0,t.yd(25)+6,24.4),.11,EV); g.boru((0,t.yd(-28),-28.3),(0,t.yd(-28)+3.2,-29.4),.06,AHSAP)
    for e in(-1,1): g.filika(e*B*.36,y3+.35,-6,4.8,m=EV,r=.62); [g.kutu(e*B*.40,y3,z,.7,.6,1.9,CAN) for z in(1.5,4)] if g.ay else 0
    if g.ay>1:
        for e in(-1,1): [g.boru((e*(t.hb(z,D)+.18),D-1.1,z),(e*(t.hb(z,D)+.18),D-.1,z),.32,LASTIK) for z in(-18,-9,0,9)]
    t.rayla(g,-L*.49,L*.47,18,ek=.9); g.kop=[y3+1.6,11]; t.isik(g,y3+1,8.5); g.I+=[[0,y3+7,7,'#fff4d6',2.]]+[[e*B*.43,y+2.1,z,'#ffd9a0',1.2] for e in(-1,1) for z in(-20,-12,-4,4,12)]+[[e*B*.36,y2+2.1,z,'#ffd9a0',1.2] for e in(-1,1) for z in(-14,-6,2)]
def feribot(g):       # arabalı feribot
    L,B,D=142,23,7.8; t=Tekne(L,B,D,le=.24,lr=.14,pw=1.6,pd=2.6,qw=1.,qd=.6,rake=6,srake=1,ks=.97,kw=.75,sheer=1.2,kup=.4); t.ciz(g); y=D-.4; ka=2.8; irgat(g,t,L*.44,B)
    g.kutu(0,.9,-L/2+.25,B*.5,D-1.8,.4,METAL); g.kutu(0,y,-3,B*.97,ka,L*.82,LOMBOZ,ust=GUV,toh=3)
    for i,(d,z,m) in enumerate(((.72,1.5,SALON),(.68,1.5,PEN),(.5,8,PEN))): salon(g,z,y+ka*(i+1),B*(.95-.05*i),ka,L*d,m,r=1.4,on=4.5,ust=GUV,sac=1.2,toh=i)
    T=y+ka*4; q=yuvar(0,L*.27,B*.9,8.5,1.,3 if g.ay>1 else 1,2.6); g.priz(q,T,T+ka,KOPRU,EV,B=kay(q,dz=.6,k=1.01)); g.kutu(0,T,L*.27+.5,B*1.06,ka*.85,3,KOPRU,alt=True); g.priz(kay(q,dz=.6,k=1.04),T+ka,T+ka+.2,EV,EV)
    for e in(-1,1): baca(g,e*B*.28,y+ka*3,-L*.27,3.6,9.5,7,egik=.1); [g.filika(e*B*.475,y+ka*1.25,L*.17-i*10.5,7.6,r=1.25) for i in range(5)]
    g.direk(0,T+ka,L*.25,8,4.5); g.kubbe(4,T+ka,L*.24,1.); g.kubbe(-4,T+ka,L*.24,.7); g.kutu(0,y+ka*3,-L*.18,B*.5,2.4,14,EV)
    if g.ay>1: [g.kutu(x,y+ka*3,z,1.8,.9,2.2,METAL) for x in(-3,3) for z in(-46,-40,-8,0)]
    t.rayla(g,-L*.49,L*.485,20,ek=.4); g.kop=[T+1.5,L*.27+5]; t.isik(g,T+1,L*.27); g.I+=[[0,T+ka+8.4,L*.25,'#fff4d6',2.2]]+[[e*B*.47,y+ka*(1.8+i),z,'#ffd9a0',1.3] for e in(-1,1) for i in(0,1) for z in np.linspace(-L*.36,L*.34,9)]
def kruvaz(g):
    L,B,D=292,36,11.5; t=Tekne(L,B,D,le=.24,lr=.13,pw=1.6,pd=2.7,qw=1.,qd=.6,rake=13,srake=3,ks=.93,kw=.6,sheer=2.6,kup=1.); t.ciz(g,AHSAP); y=D-1.; ka=2.85; irgat(g,t,L*.45,B)
    K7=[(.80,-4,SALON),(.79,-4,SALON),(.745,-6,BALKON),(.735,-6,BALKON),(.725,-6.5,BALKON),(.71,-7,BALKON),(.695,-7.5,BALKON),(.68,-8,BALKON),(.65,-9,SALON)]
    for i,(d,z,m) in enumerate(K7): salon(g,z,y+ka*i,B*(.965 if i<2 else .985 if i<8 else .93),ka,L*d,m,r=1.2,on=9-.4*i,ark=4,ust=AHSAP if i in(1,7,8) else GUV,sac=.3 if i<8 else 1.2,ray=i in(1,7,8),B=-.5,toh=i)
    U=y+ka*9; T=y+ka*6; q=yuvar(0,L*.325,B*1.0,9,1.,3 if g.ay>1 else 1,6); g.priz(q,T,T+ka,KOPRU,EV,B=kay(q,dz=.7)); g.kutu(0,T+.1,L*.325-.5,B*1.13,ka*.85,3.6,KOPRU,alt=True)
    salon(g,L*.2,U,B*.8,ka,38,SALON,r=2,on=11,ust=EV,sac=1,toh=9); salon(g,-L*.27,U,B*.72,ka,46,SALON,r=2,ark=8,ust=AHSAP,sac=1,toh=9); salon(g,-L*.12,U,B*.8,ka,20,SALON,r=2,ust=AHSAP,toh=9)
    if g.ay:
        for z,d in((26,20),(-6,12)): g.kutu(0,U,z,13,.45,d,AHSAP); g.priz(yuvar(0,z,9.6,d-4,3.5,5 if g.ay>1 else 2),U+.45,U+.52,HAVUZ,HAVUZ)
        n=10 if g.ay>1 else 0; [g.kutu(e*(9.5+r*2.2),U+.05,z,.75,.38,1.9,[EV,KIRM,HAVUZ][(i+r)%3]) for e in(-1,1) for r in(0,1,2) for i,z in enumerate(np.linspace(14,38,n))]
        for e in(-1,1): g.kutu(e*B*.45,U,8,2.4,2.6,62,CAM,ust=AHSAP); g.ray([(e*B*.483,U+2.6,-23),(e*B*.483,U+2.6,39)])
    baca(g,0,U+ka,-L*.135,9,13,16,egik=.35)
    if g.ay:
        for e in(-1,1): g.dort((e*3.4,U+ka+5.5,-L*.135-2),(e*9.,U+ka+7.5,-L*.135-7),(e*9.,U+ka+7.5,-L*.135-11),(e*3.4,U+ka+5.5,-L*.135-8.5),RENK,n=(0,1,0))   # baca kanatları
        for e in(-1,1): [g.filika(e*B*.505,y+ka*1.05,L*.20-i*13.2,10.5,r=1.75) for i in range(10)]
        g.kubbe(7,U+ka,L*.2-6,2.2); g.kubbe(-7,U+ka,L*.2-6,2.2); g.kubbe(6,U+ka,-L*.27,1.6)
        if g.ay>1:      # su kaydırağı ve spor alanı
            P=[(math.cos(w)*5.5,U+ka+9-w*.62,-L*.27-9+math.sin(w)*5.5) for w in np.linspace(0,12.5,40)]; [g.boru(a,b,.75,[KIRM,SARI][i//20],n=6,kap=False) for i,(a,b) in enumerate(zip(P,P[1:]))]; g.boru((0,U+ka,-L*.27-9),(0,U+ka+11,-L*.27-9),.6,EV); g.kutu(0,U+ka+.05,-L*.27+10,13,.1,18,HAVUZ); g.ray([(6.5,U+ka+.1,-L*.27+1),(6.5,U+ka+.1,-L*.27+19),(-6.5,U+ka+.1,-L*.27+19),(-6.5,U+ka+.1,-L*.27+1)],h=3.2,kapali=True)
    g.direk(0,U+ka,L*.2+4,13,6); g.kop=[T+1.6,L*.325+5.5]; t.isik(g,T+1,L*.32); t.rayla(g,L*.38,L*.49,8,ek=1.); g.I+=[[0,U+ka+13.5,L*.2+4,'#fff4d6',2.4]]+[[e*B*.5,y+ka*k,z,'#ffd9a0',1.4] for e in(-1,1) for k in(1.8,9.3) for z in np.linspace(-L*.4,L*.3,13)]
def hizli(g):       # hızlı katamaran
    L,B,D=40,11,2.5; ka=2.35
    for e in(-1,1): Tekne(L,3.,D,le=.42,lr=.1,pw=1.7,pd=2.,qw=1.1,qd=.9,rake=3.,srake=.4,ks=1,kw=.95,sheer=.5,kup=0,x0=e*4.,).ciz(g,EV)
    P=yuvar(0,-2.2,B*.985,L*.88,.5,3,3.6); g.priz(P,1.3,D+.12,RENK,GUV,alt=True); q=yuvar(0,-1.8,B*.93,L*.78,.6,[1,2,5][g.ay],4.4); g.priz(q,D+.1,D+ka,SALON,None if g.ay else EV,B=kay(q,dz=-1.,k=.98),toh=4); c=kay(q,dz=-1.,k=1.02); g.priz(c,D+ka,D+ka+.2,EV,GUV); g.ray([(e[0]*.97,D+ka+.2,e[1]) for e in c[len(c)//4:3*len(c)//4]])
    y=D+ka+.2; q=yuvar(0,1.5,B*.7,L*.46,.5,[1,2,5][g.ay],3.4); g.priz(q,y,y+ka*.95,SALON,None if g.ay else EV,B=kay(q,dz=-1.1,k=.96),toh=5); g.priz(kay(q,dz=-1.1,k=1.0),y+ka*.95,y+ka+.05,EV,EV); q=yuvar(0,5.,5,5,.5,[1,2,4][g.ay],2.2); y2=y+ka+.05; g.priz(q,y2,y2+1.9,KOPRU,EV,B=kay(q,dz=-.7,k=.92)); g.direk(0,y2+1.9,3.4,3.2,2.2,1); g.kubbe(1.2,y2+1.9,2.8,.35)
    for e in(-1,1): baca(g,e*3.9,D+ka,-15.6,1.2,2.2,2.4,m=RENK); [g.kutu(e*3.1,y,-11-i*1.2,1.1,.7,.8,EV) for i in range(3)] if g.ay else 0
    if g.ay>1: [g.kutu(x,y,z,1.,.45,.45,METAL) for x in(-2.4,-1.2,0,1.2,2.4) for z in(-9.5,-11.5,-13.5)]
    g.ray([(-4.5,D+.15,15.5),(-2.5,D+.15,18.2),(2.5,D+.15,18.2),(4.5,D+.15,15.5)]); g.kop=[y2+1.2,7.2]; g.I+=[[B*.48,y+1,5,'#ff3b30',1.5],[-B*.48,y+1,5,'#35ff7a',1.5],[0,y2+5,3.4,'#fff4d6',1.8],[0,D+1,-L/2,'#fff4d6',1.4]]+[[e*B*.47,D+1.5,z,'#ffd9a0',1.] for e in(-1,1) for z in(-14,-7,0,7)]
def balik(g):       # ahşap balıkçı teknesi
    L,B,D=18,5.6,1.45; t=Tekne(L,B,D,le=.42,lr=.3,pw=1.8,pd=2.3,qw=1.,qd=.75,rake=1.7,srake=.5,ks=.72,kw=.3,sheer=1.45,kics=.35,kup=.6); t.ciz(g,AHSAP,m=DUZ); y=D-.6; q=yuvar(0,1.9,2.9,4.2,.35,[1,1,3][g.ay],.9); g.priz(q,y,y+1.15,EV,None,toh=1); g.priz(q,y+1.15,y+2.45,KOPRU,EV,B=kay(q,dz=-.12,k=.97)); g.priz(kay(q,k=1.16),y+2.45,y+2.58,RENK,EV,alt=True); g.direk(0,y+2.58,1.1,3.6,1.5,1)
    if g.ay:
        for e in(-1,1): g.boru((e*2.,y,-7.2),(e*1.5,y+3.1,-7.2),.07,METAL); g.boru((e*2.1,y+.9,-1.2),(e*2.1,y+1.9,-1.2),.05,METAL,n=4); g.boru((e*.55,y+2.6,2.2),(e*3.4,y+5.6,-.6),.045,AHSAP,.02,n=4)
        g.boru((-1.5,y+3.1,-7.2),(1.5,y+3.1,-7.2),.07,METAL); g.boru((-1.1,y+.75,-2.6),(1.1,y+.75,-2.6),.42,METAL,n=10 if g.ay>1 else 6); g.boru((-.95,y+.75,-2.6),(.95,y+.75,-2.6),.6,CAN,n=10 if g.ay>1 else 6)
        for i,(x,z,h) in enumerate(((-1.,-5.2,.5),(.1,-5.4,.75),(1.1,-5.,.45),(-.4,-4.3,.4))): g.kutu(x,y,z,.95,h,.7,[RENK,CAN,EV,SARI][i])
        g.kutu(0,y,5.1,1.3,.5,1.2,EV); g.boru((0,y+3.1,-7.2),(0,y+5.2,1.1),.02,SIYAH,n=3,kap=False)
        if g.ay>1: [g.boru((e*(t.hb(z,1.)+.12),.55,z),(e*(t.hb(z,1.)+.12),1.15,z),.24,LASTIK) for e in(-1,1) for z in(-5,-2,1.)]
    t.rayla(g,2.,L*.47,6,ek=.6,ic=.12); g.kop=[y+2.,4.2]; t.isik(g,y+2.7,1.5); g.I+=[[0,y+6,1.1,'#fff4d6',1.7]]
def yelken(g):
    L,B,D=12.8,4.1,1.12; t=Tekne(L,B,D,le=.62,lr=.42,pw=1.7,pd=1.9,qw=1.,qd=.86,rake=.7,srake=1.1,ks=.74,kw=.25,sheer=.22,kup=.06); t.ciz(g,AHSAP,m=DUZ); y=D-.04; q=yuvar(0,.7,2.1,5.4,.5,[1,2,4][g.ay],1.); g.priz(q,y,y+.42,CAM if g.ay<1 else LOMBOZ,EV,B=kay(q,dz=-.15,k=.86),toh=6); g.kutu(0,y-.02,-3.6,1.7,.05,2.8,AHSAP)
    if g.ay:
        for e in(-1,1): g.kutu(e*1.15,y,-3.6,.55,.38,3.,EV,ust=AHSAP)
        g.boru((0,y,-4.6),(0,y+.95,-4.6),.07,METAL); P=[(math.cos(w)*.55,y+.95+math.sin(w)*.55,-4.75) for w in np.linspace(0,2*math.pi,13 if g.ay>1 else 7)]; [g.boru(a,b,.025,SIYAH,n=4,kap=False) for a,b in zip(P,P[1:])]
        g.priz(yuvar(0,-2.0,1.9,1.5,.3,3,.6),y+.42,y+1.15,CAM,BEZ,B=kay(yuvar(0,-2.0,1.9,1.5,.3,3,.6),dz=-.3,k=.8))
    M=15.6; mz=1.15; g.boru((0,y+.4,mz),(0,y+M,mz),.09,METAL,.055); g.boru((0,y+1.35,mz),(0,y+1.45,mz-4.9),.07,METAL)
    for a,b in(((0,y+M,mz),(0,D+.1,-L*.49)),((0,y+M*.92,mz),(0,D+.2,L*.485))): g.boru(a,b,.012 if g.ay>1 else .02,METAL,n=3,kap=False)
    if g.ay:
        for e in(-1,1): g.boru((e*.95,y+M*.55,mz),(0,y+M*.56,mz),.03,METAL,n=4); g.boru((e*1.85,y,mz-.2),(e*.95,y+M*.55,mz),.012,METAL,n=3,kap=False); g.boru((e*.95,y+M*.55,mz),(0,y+M,mz),.012,METAL,n=3,kap=False)
    n=[3,6,14][g.ay]; k=[2,4,8][g.ay]                                     # yelkenler: rüzgârla dolmuş yüzey
    for a,b,c,kr in(((0,y+1.55,mz-.1),(0,y+1.6,mz-4.7),(0,y+M*.98,mz-.1),.55),((0,y+.75,L*.47),(.5,y+1.,mz-1.1),(0,y+M*.9,mz+.25),.8)):
        P=[];U=[]
        for i in range(n):
            f=i/(n-1); s0=lerp(V(*a),V(*c),f); s1=lerp(V(*b),V(*c),f); s1=s1+V(0,0,-.55*math.sin(math.pi*f)) if kr<.7 else s1; P.append([lerp(s0,s1,j/(k-1))+V(kr*math.sin(math.pi*min(1,(j/(k-1))**.75))*(1-f**2)**.8+.35*f*j/(k-1),0,0) for j in range(k)]); U.append([(j/(k-1)*5*(1-f),f*M) for j in range(k)])
        g.izgara(P,U,BEZ,toh=1)
    g.boru((0,y+1.6,mz-.2),(0,y+1.65,mz-4.7),.17,RENK,n=6 if g.ay else 4); g.ray([(e[0],e[1],e[2]) for e in t.kenar(-L*.47,L*.46,9,.12)[1]],h=.62); g.ray(t.kenar(-L*.47,L*.46,9,.12)[-1],h=.62); g.kop=[y+1.75,-4.2]; g.I+=[[0,y+M+.1,mz,'#fff4d6',1.8],[.9,y+.7,L*.42,'#ff3b30',1.2],[-.9,y+.7,L*.42,'#35ff7a',1.2],[0,y+.7,-L*.49,'#fff4d6',1.2]]
def yat(g):
    L,B,D=15.5,4.5,1.75; t=Tekne(L,B,D,le=.6,lr=.3,pw=1.6,pd=2.2,qw=1.,qd=.8,rake=1.6,srake=-.2,ks=.92,kw=.85,sheer=.35,kup=.12); t.ciz(g,AHSAP,m=DUZ); y=D-.1; g.kutu(0,.25,-L/2-.45,B*.86,.18,1.1,AHSAP,alt=True); q=yuvar(0,.2,3.5,7.6,.45,[1,2,5][g.ay],1.7); g.priz(q,y,y+.55,EV,None,toh=1); g.priz(q,y+.55,y+1.35,CAM,None,B=kay(q,dz=-.75,k=.84,kz=.88)); u=kay(q,dz=-.75,k=.86,kz=.9); g.priz(u,y+1.35,y+1.55,EV,EV,alt=True)
    g.kutu(0,y+1.55,-1.6,2.8,.42,4.2,EV,ust=AHSAP); q=yuvar(0,.35,2.5,.7,.2,3,.3); g.priz(q,y+1.55,y+2.35,CAM,None,B=kay(q,dz=-.35,k=.9)); 
    if g.ay:
        for e in(-1,1): g.boru((e*1.25,y+1.9,-3.2),(e*1.1,y+3.2,-2.5),.07,EV,n=5)
        g.kutu(0,y+3.2,-1.8,2.7,.12,2.9,EV,alt=True); g.kubbe(0,y+3.3,-1.9,.24); g.direk(.7,y+3.3,-2.2,1.2,.6,0); g.kutu(0,y-.02,-5.6,3.2,.45,.8,EV,ust=BEZ); g.kutu(0,y+.55,4.6,2.,.14,2.2,BEZ); [g.kutu(e*.5,y+1.97,-1.2,.6,.6,.6,BEZ) for e in(-1,1)]
    t.rayla(g,.5,L*.47,8,ic=.1,ek=.1); g.kop=[y+2.9,.2]; t.isik(g,y+1.8,.5); g.I+=[[0,y+4.6,-2.2,'#fff4d6',1.7],[1.6,y+.8,-4.6,'#ffd9a0',1.],[-1.6,y+.8,-4.6,'#ffd9a0',1.]]
def yat_b(g):
    L,B,D=48,9.2,3.; t=Tekne(L,B,D,le=.45,lr=.2,pw=1.6,pd=2.4,qw=1.,qd=.7,rake=5,srake=-.6,ks=.92,kw=.8,sheer=1.7,kup=.6); t.ciz(g,AHSAP,m=DUZ); y=D-.6; ka=2.45; g.kutu(0,.5,-L/2-.7,B*.8,.3,2.2,AHSAP,alt=True)
    for i,(d,z,a) in enumerate(((27,-3.5,.84),(19.5,-1.5,.76),(8,.5,.55))): salon(g,z,y+ka*i,B*a,ka,d,SALON,r=.7,on=2.6-.3*i,ark=.7,ust=AHSAP if i<2 else EV,sac=1.1,B=-.5,toh=7); g.kutu(0,y+ka*(i+1)-.18,z-d/2-2.2,B*a*.98,.18,5,EV,ust=AHSAP,alt=True) if g.ay else 0
    T=y+ka*3
    if g.ay:
        for e in(-1,1): g.boru((e*2,T,-1.2),(e*1.6,T+2.1,-2.4),.22,EV); [g.boru((e*B*.36,y+ka*i,z),(e*B*.36,y+ka*(i+1)-.18,z),.07,METAL,n=5) for i,z in((0,-21),(1,-15))]; g.kutu(e*2.3,y+ka,-14.5,1.4,.45,3,BEZ); g.kutu(e*1.6,y,-21,1.5,.45,.9,BEZ)
        g.kutu(0,T+2.1,-2.4,4.4,.25,1.4,EV,alt=True); g.direk(0,T+2.3,-2.4,3.6,2,1); g.kubbe(1.5,T+2.35,-2.4,.55); g.kubbe(-1.5,T+2.35,-2.4,.55); g.priz(yuvar(0,-12,3.2,3.,1.2,4),y+ka*1+.0,y+ka+.55,EV,HAVUZ); g.kutu(1.8,t.yd(15)-.6,15,1.7,.9,4.2,BEZ)
    t.rayla(g,-L*.49,L*.48,20,ic=.15,ek=.6); g.kop=[y+ka*2+1.5,5]; t.isik(g,T,0); g.I+=[[0,T+6.2,-2.4,'#fff4d6',2.]]+[[e*B*.4,y+ka*(i+.85),z,'#ffd9a0',1.1] for e in(-1,1) for i in(0,1) for z in(-16,-10,-4,2)]
def romork(g):
    L,B,D=30,11,2.2; t=Tekne(L,B,D,le=.38,lr=.3,pw=2.2,pd=2.8,qw=.8,qd=.6,rake=1.2,srake=.8,ks=.8,kw=.5,sheer=2.,kics=.2,kup=.9); t.ciz(g); y=D-.9; q=yuvar(0,2.2,7.2,10.5,1.,[1,2,4][g.ay],3); g.priz(q,y,y+2.7,LOMBOZ,GUV,toh=2); g.ray([(e[0],y+2.7,e[1]) for e in q],kapali=True); q=yuvar(0,3.6,5.6,6.4,1.,[1,2,4][g.ay],2.4); g.priz(q,y+2.7,y+4.9,PEN,None,toh=2); g.priz(kay(q,k=1.12),y+4.9,y+5.05,EV,GUV,alt=True)
    q=yuvar(0,3.6,4.8,4.8,1.3,[1,2,4][g.ay],1.6); T=y+5.05; g.priz(q,T,T+2.5,KOPRU,None,B=kay(q,k=1.1)); g.priz(kay(q,k=1.2),T+2.5,T+2.7,SARI,EV,alt=True)
    for e in(-1,1): baca(g,e*2.6,y+2.7,-1.8,1.3,5.6,1.7,m=SARI,egik=.03)
    g.direk(0,T+2.7,3,5,2.4,2); 
    if g.ay:
        g.boru((-1.5,y+1.1,-6),(1.5,y+1.1,-6),1.,METAL,n=12 if g.ay>1 else 6); g.boru((-1.1,y+1.1,-6),(1.1,y+1.1,-6),1.25,SIYAH,n=12 if g.ay>1 else 6); g.boru((-2.2,y,-11),(-2.2,y+1.6,-11),.25,SARI); g.boru((2.2,y,-11),(2.2,y+1.6,-11),.25,SARI); g.boru((-2.2,y+1.6,-11),(2.2,y+1.6,-11),.25,SARI); g.boru((-.9,t.yd(11)-.3,11),(.9,t.yd(11)-.3,11),.7,METAL); g.boru((1.6,T+2.7,1.6),(1.6,T+3.6,1.6),.12,KIRM); g.boru((1.6,T+3.6,1.6),(1.6,T+4.1,2.6),.12,KIRM)
        Z=np.linspace(-L*.47,L*.47,[0,14,40][g.ay])                       # usturmaça: gövdeyi saran lastik kuşak
        for e in(-1,1): P=[(e*(t.hb(z,t.yd(z)-.55)+.16),t.yd(z)-.55,z) for z in Z]; [g.boru(a,b,.3,LASTIK,n=6 if g.ay>1 else 4,kap=False) for a,b in zip(P,P[1:])]
        if g.ay>1: [g.boru((e*(t.hb(z,1.6)+.1),.7,z),(e*(t.hb(z,1.6)+.38),.7,z),.55,LASTIK,n=10) for e in(-1,1) for z in(-9,-6,-3,0,3)]
        for w in np.linspace(-.9,.9,7 if g.ay>1 else 3): z=L*.5-1.6*w*w*2-.25; g.boru((w*2.6,.6,z-.6),(w*2.6,t.yd(z)-.4,z),.5,LASTIK,n=6)
    g.kop=[T+1.6,6.4]; t.isik(g,T+1,4); g.I+=[[0,T+7.8,3,'#fff4d6',2.],[0,y+4,-3,'#ffcf8a',1.8]]
def is_(g):        # kılavuz / hizmet botu
    L,B,D=17,5.2,1.65; t=Tekne(L,B,D,le=.5,lr=.25,pw=1.7,pd=2.3,qw=1.,qd=.72,rake=1.6,srake=.2,ks=.92,kw=.8,sheer=.7,kup=.15); t.ciz(g); y=D-.15; q=yuvar(0,.6,3.6,6.2,.4,[1,2,4][g.ay],1.); g.priz(q,y,y+1.,CAN,None,toh=1); g.priz(q,y+1.,y+2.35,KOPRU,None,B=kay(q,dz=-.25,k=.9)); g.priz(kay(q,dz=-.25,k=1.0),y+2.35,y+2.5,EV,EV,alt=True); g.direk(0,y+2.5,-.6,2.8,1.6,1)
    if g.ay:
        Z=np.linspace(-L*.49,L*.47,12 if g.ay<2 else 28)
        for e in(-1,1): P=[(e*(t.hb(z,t.yd(z)-.2)+.08),t.yd(z)-.2,z) for z in Z]; [g.boru(a,b,.17,LASTIK,n=6 if g.ay>1 else 4,kap=False) for a,b in zip(P,P[1:])]; g.boru((e*1.9,y,-3.5),(e*1.9,y+1.05,-3.5),.04,METAL,n=4)
        g.kutu(0,y,-5.6,2.2,.7,1.6,METAL); g.kubbe(.8,y+2.5,.3,.22); g.kutu(0,y+2.5,1.2,1.1,.18,.25,HAVUZ)
        g.ray([(-1.5,y+2.5,-1.8),(-1.5,y+2.5,1.8),(1.5,y+2.5,1.8),(1.5,y+2.5,-1.8)],h=.4)
    t.rayla(g,-L*.47,L*.46,14,ic=.35,ek=.15); g.kop=[y+1.9,4.2]; t.isik(g,y+2.6,.5); g.I+=[[0,y+5.4,-.6,'#fff4d6',1.7]]
M={'kont':(kont,140,22),'kont_b':(kont_b,334,46),'dokme':(dokme,88,13),'dokme_b':(dokme_b,190,32),'tanker':(tanker,118,18),'tanker_b':(tanker_b,250,44),'vapur':(vapur,60,12),'feribot':(feribot,142,23),'kruvaz':(kruvaz,292,36),'hizli':(hizli,40,11),'balik':(balik,18,5.6),'yelken':(yelken,12.8,4.1),'yat':(yat,15.5,4.5),'yat_b':(yat_b,48,9.2),'romork':(romork,30,11),'is':(is_,17,5.2)}
def golge(P,N,I,mat,L,isin):      # her köşenin gökyüzünü ne kadar gördüğü (Blender BVH)
    from mathutils.bvhtree import BVHTree
    from mathutils import Vector
    al=~np.isin(mat[I[:,0]],[RAY,KAFES,BEZ]); bv=BVHTree.FromPolygons([tuple(p) for p in P],[tuple(int(k) for k in q) for q in I[al]]); an={}; ao=np.zeros(len(P)); uz=clip(L*.09,2.,14.); rng=np.random.RandomState(1); u=(np.arange(isin)+.5)/isin; f=np.arange(isin)*2.39996; D=np.stack([np.sqrt(u)*np.cos(f),np.sqrt(u)*np.sin(f),np.sqrt(1-u)],1)
    for i,(p,n) in enumerate(zip(P,N)):
        k=(*(np.round(p*50).astype(int)),*(np.round(n*8).astype(int)))
        if k in an: ao[i]=an[k]; continue
        a=V(0,1,0) if abs(n[1])<.9 else V(1,0,0); x=np.cross(a,n); x/=np.linalg.norm(x); y=np.cross(n,x); W=D@np.array([x,y,n]); o=Vector(p+n*max(.03,L*.0006)); top=0
        for w in W: h=bv.ray_cast(o,Vector(w),uz)[3]; top+=1 if h is None else (h/uz)**.7*.8
        an[k]=ao[i]=top/isin
    return ao
def uret(ad):
    f,L,B=M[ad]
    for ay in(2,1,0):
        g=G(ay); f(g); P=np.concatenate(g.p); N=np.concatenate(g.n); T=np.concatenate(g.t); m=np.concatenate(g.m); I=np.concatenate(g.i); ao=golge(P,N,I,m[:,0],L,28 if ay>1 else 20)
        np.savez(O+f'{ad}_{ay}.npz',P=P,N=N,T=T,m=m,I=I,ao=ao); json.dump({'L':L,'B':B,'kop':g.kop,'ust':float(P[:,1].max()),'I':[[*(round(float(x),2) for x in q[:3]),q[3],q[4]] for q in g.I]},open(O+f'{ad}.json','w')); print(ad,ay,'ucgen',len(I),'kose',len(P),flush=True)
def yazbin(yol,L):     # [(ad, meta, [npz])] → başlık (JSON) + diziler; hepsi gzip
    H=[];b=b''
    for ad,me,Q in L:
        e={'ad':ad,**me,'s':[]}
        for q in Q:
            P,N,T,m,I,ao=(q[k] for k in('P','N','T','m','I','ao')); k=float(np.abs(P).max())/32000; n=len(P); kt=max(1/50,float(np.abs(T).max())/32000); X=I.astype('<u2' if n<65536 else '<u4'); d=[np.round(P/k).astype('<i2').tobytes(),np.round(T/kt).astype('<i2').tobytes(),np.round(N*127).astype('i1').tobytes(),np.concatenate([m[:,:1],np.round(ao*255)[:,None],m[:,1:]],1).clip(0,255).astype('u1').tobytes()]; b+=b'\0'*(-len(b)%4); e['s'].append([len(b),n,I.size,round(k,8),round(kt,6)]); b+=b''.join(d); b+=b'\0'*(-len(b)%4); e['s'][-1].append(len(b)); b+=X.tobytes()
        H.append(e)
    j=json.dumps(H,separators=(',',':')).encode(); j+=b' '*(-(len(j)+4)%4); r=gzip.compress(struct.pack('<I',len(j))+j+b,9,mtime=0); open(yol,'wb').write(r); print(yol,len(r)>>10,'KB')
def paket():
    U=os.path.dirname(K)+'/u/'; D=lambda a,y:dict(np.load(O+f'{a}_{y}.npz')); J={a:json.load(open(O+a+'.json')) for a in M}; yazbin(U+'gemiler.bin',[(a,J[a],[D(a,1),D(a,0)]) for a in M])
    for a in M: yazbin(U+f'g_{a}.bin',[(a,J[a],[D(a,2)])])
if __name__=='__main__':
    os.makedirs(O,exist_ok=True)
    if sys.argv[1:]==['paket']: paket()
    else: import bpy; [uret(a) for a in (sys.argv[1].split(',') if len(sys.argv)>1 else M)]
