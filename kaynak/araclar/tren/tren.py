"""Canlı trenlerin, vagon içlerinin ve istasyon parçalarının modelleri (Blender bpy ile): python tren.py [id,id] ; python tren.py paket
CinAir'in kendi tasarımıdır; hazır model, fotoğraf, işletici rengi ya da logosu yoktur.
Çıktı: /tmp/tren/<id>_<ayrıntı>.npz ; paket → u/tren.bin (dış gövdeler ve istasyon parçaları: yakın ve uzak hal) ve u/tren_ic.bin (vagon içleri), gzip, biçimi gemilerle aynı (dzOku okur).
Eksen: x sol, y yukarı (ray üstü 0), z öne, metre. Köşe: yer, normal, doku (yüzeyde metre), malzeme, gölge, renk.
Malzemeleri oyundaki gölgelendirici çizer (trengpu.js, TG_FS); numaralar orada da aynı olmalı."""
import sys,os,math,json,random,numpy as np
sys.path.insert(0,os.path.normpath(os.path.dirname(os.path.abspath(__file__))+'/../gemi'))
import gemi
from gemi import G,V,yazbin,golge
gemi.O=O='/tmp/tren/'
YAN,CATI,ALT,TEKER,ON,FAR,METAL,KORUK,DUVAR,ZEMIN,KOLTUK,TAVAN,TEN,GIYSI,SAC,KONSOL,EKRAN,MASA,TAHTA,BETON,CELIK,AHSAP,CIZGI,PLASTIK,LAMBA,TUTAMAK=range(1,27)
pi=math.pi
# araç ölçüleri: boy, yarı en, burun boyu, pencere aralığı, gövde kesiti (yarı en çarpanı, yükseklik), ön yüzün eğimi (yükseklik→geri çekilme)
A={
 'cift':dict(L=26.4,W=1.40,nb=2.6,alt=.42,K=[(.80,.36),(.97,.44),(1,.80),(1,1.9),(1,2.9),(.985,3.45),(.92,3.98),(.76,4.36),(.48,4.58),(0,4.66)],ey=[(.3,.12),(1.3,0),(2.2,.12),(3.2,.75),(4.2,1.7),(4.66,2.3)],dy=3.75,b=(-9.3,9.3),r=.46),
 'banliyo':dict(L=18.6,W=1.44,nb=1.7,alt=.38,K=[(.82,.34),(.98,.42),(1,.9),(1,2.0),(.985,2.75),(.93,3.25),(.78,3.66),(.48,3.90),(0,3.98)],ey=[(.3,.10),(1.2,0),(1.8,.10),(2.8,.62),(3.98,1.5)],dy=3.2,b=(-6.6,6.6),r=.43),
 'hizli':dict(L=25.6,W=1.42,nb=5.6,alt=.36,K=[(.80,.34),(.97,.42),(1,.95),(1,2.0),(.98,2.75),(.92,3.2),(.76,3.6),(.46,3.84),(0,3.92)],ey=[(.3,.35),(.9,0),(1.5,.35),(2.2,1.9),(3.0,3.7),(3.92,5.4)],dy=3.15,b=(-9.0,9.0),r=.46),
 'bolge':dict(L=19.8,W=1.42,nb=1.5,alt=.40,K=[(.82,.38),(.98,.46),(1,.95),(1,2.1),(.985,2.85),(.93,3.35),(.78,3.74),(.48,3.98),(0,4.05)],ey=[(.3,.15),(1.1,0),(1.9,.16),(2.9,.6),(4.05,1.2)],dy=3.3,b=(-7.2,7.2),r=.43),
 'metro':dict(L=17.6,W=1.34,nb=.9,alt=.40,K=[(.84,.36),(.98,.44),(1,.95),(1,2.1),(.985,2.75),(.93,3.15),(.78,3.45),(.48,3.62),(0,3.68)],ey=[(.3,.12),(1.0,0),(1.7,.05),(2.7,.34),(3.68,.8)],dy=3.0,b=(-6.1,6.1),r=.40),
 'tram':dict(L=7.6,W=1.20,nb=1.35,alt=.16,K=[(.90,.14),(.99,.24),(1,.7),(1,1.9),(.985,2.65),(.93,3.0),(.78,3.24),(.48,3.38),(0,3.42)],ey=[(.15,.18),(.7,0),(1.2,.10),(2.2,.55),(3.42,1.3)],dy=2.75,b=(0,),r=.30)}
def egri(K,n):     # kesiti yumuşat: Catmull-Rom, sonra eşit aralık
    P=[V(*k) for k in K]; Q=[]
    for i in range(len(P)-1):
        a,b,c,d=P[max(i-1,0)],P[i],P[i+1],P[min(i+2,len(P)-1)]
        for t in np.linspace(0,1,8,endpoint=False): Q.append(.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-3*c+d-a)*t**3))
    Q.append(P[-1]); Q=np.array(Q); s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(Q,axis=0),axis=1))]; return np.stack([np.interp(np.linspace(0,s[-1],n),s,Q[:,k]) for k in(0,1)],1)
def govde(g,a,bas):
    L,W=a['L'],a['W']; n=[7,16,26][g.ay]; K=egri(a['K'],n); K[:,0]*=W; ey=a['ey']; ger=lambda y:np.interp(y,[e[0] for e in ey],[e[1] for e in ey])
    hw=a['nb']; ust=K[-1][1]; m=[3,8,16][g.ay]; Z=[(-L/2,0.),(L/2,0.)] if not bas else [(-L/2,0.)]+[(L/2-hw,0.)]+[(None,t) for t in np.linspace(0,1,m)[1:]]
    def nok(x,y,zt):
        z,t=zt
        if t==0: return (x,y,z)
        q=1-(1-t)**1.0; e=q*q*(3-2*q)*.25+q**2.2*.75; dar=1-(.16 if hw<3 else .30)*e; dus=1-(.05 if hw<3 else .10)*e*max(0,(y-1.0)/ust)
        return (x*dar,y*dus,L/2-hw+(hw-ger(y))*q)
    for s in(1,-1):
        for ad,lo,hi in((YAN,0,a['dy']),(CATI,a['dy'],99)):
            i=[k for k in range(n) if (K[k][1]<=hi+1e-6 or ad==CATI) and K[k][1]>=lo-1e-6]
            if ad==CATI: i=[i[0]-1]+i
            P=[[nok(s*K[k][0],K[k][1],z) for k in i] for z in Z]; T=[[(p[2],p[1] if ad==YAN else p[0]) for p in r] for r in P]; g.izgara(P,T,ad,ters=s<0)
    # alt ve uçlar
    alt=K[0]; P=[[(x*alt[0],alt[1],nok(alt[0],alt[1],z)[2]) for x in(-1,1)] for z in Z]; g.izgara(P,[[(p[2],p[0]) for p in r] for r in P],ALT,ters=False)
    hal=[(K[k][0],K[k][1]) for k in range(n)]+[(-K[k][0],K[k][1]) for k in range(n-2,-1,-1)]
    def uc(zt,mat,bom,yon):
        C=[nok(x,y,zt) for x,y in hal]; cy=ust*.42; o=[]; U=[]
        for f in(1.,.8,.55,.28,.02) if g.ay>1 else (1.,.5,.02): r=[(p[0]*f,cy+(p[1]-cy)*f) for p in C]; o.append([(x,y,(L/2-ger(y) if zt[0] is None else zt[0])+bom*(1-f*f)*yon) for x,y in r]); U.append([(x,y) for x,y in r])
        g.izgara(o,U,mat,ters=yon>0)
    uc((-L/2,0.),KORUK,0,-1)
    if bas: uc(Z[-1],ON,.10,1)
    else: uc((L/2,0.),KORUK,0,1)
def boji(g,z,r,tram=False):
    if g.ay<1: g.kutu(0,.1,z,2.0,.7,2.9,ALT); return
    d=.85 if tram else 1.2
    for e in(-d,d):
        for s in(-1,1): g.boru((s*.68,r,z+e),(s*.80,r,z+e),r,TEKER,n=20 if g.ay>1 else 10); g.boru((s*.80,r,z+e),(s*.98,r,z+e),.13,ALT,n=8)
        g.boru((-.68,r,z+e),(.68,r,z+e),.08,ALT,n=6)
    for s in(-1,1):
        g.kutu(s*1.0,r-.02,z,.16,.24,2*d+.9,ALT); g.kutu(s*1.0,r-.16,z,.18,.2,.9,ALT)
        for e in(-.28,.28): g.boru((s*1.02,r+.2,z+e),(s*1.02,r+.55,z+e),.12,METAL,n=8)
    g.kutu(0,r+.1,z,1.9,.2,.5,ALT)
def dis(ad,bas):
    def f(g):
        a=A[ad]; L,W=a['L'],a['W']; govde(g,a,bas); ust=a['K'][-1][1]; t=ad=='tram'
        for z in a['b']: boji(g,z,a['r'],t)
        rnd=random.Random(ad)
        if not t and g.ay:      # gövde altı kutular
            for z in np.arange(a['b'][0]+2.6,a['b'][1]-2.2,1.75):
                for s in(-1,1): g.kutu(s*.82,.42 if a['alt']<.45 else .5,z,.85,.42,1.35+.2*rnd.random(),ALT)
        if g.ay:               # damdaki klima ve kutular
            q=[-L*.26,L*.12] if L>10 else [-1.2]
            for z in q: g.priz(gemi.yuvar(0,z,1.72,3.4 if L>10 else 2.4,.18,3),ust-.14,ust+.17,METAL,METAL); [g.boru((e*.42,ust+.16,z+k),(e*.42,ust+.19,z+k),.30,ALT,n=12) for e in(-1,1) for k in((-.8,.8) if L>10 else (0,))]
            if L>10:
                for s in(-1,1): g.kutu(s*.95,ust-.30,-L*.07,.10,.09,L*.72,METAL)
        # körük: öndeki vagona değer
        for z,s in((-L/2,-1),)+(() if bas else ((L/2,1),)): g.kutu(0,.62 if not t else .3,z+s*.13,W*1.55,ust-1.05 if not t else ust-.55,.30,KORUK)
        if bas and g.ay and not t: g.kutu(0,.62,L/2+.02,.34,.3,.5,ALT)      # kavrama
        if bas and t is False and g.ay: g.dort((-W*.8,.16,L/2-.28),(W*.8,.16,L/2-.28),(W*.8,.6,L/2-.12),(-W*.8,.6,L/2-.12),ALT)
        g.kop=[(2.62 if ad=='cift' else 2.45 if ad!='tram' else 1.85),L/2-a['nb']*(.72 if ad!='hizli' else .62)-.55]
    return f,A[ad]['L'],A[ad]['W']*2
def pan(g):      # pantograf: ayağı 0, teli 1 m yukarıda
    if g.ay<1: g.kutu(0,.9,0,1.5,.06,.3,METAL); return
    for x in(-.45,.45): g.boru((x,0,-.9),(x,.12,-.9),.05,METAL); g.boru((x,0,.5),(x,.12,.5),.05,METAL)
    g.kutu(0,.10,-.2,1.05,.05,1.6,ALT); g.boru((0,.14,-.8),(0,.52,.62),.045,METAL,n=6); g.boru((-.12,.52,.62),(-.32,.98,-.42),.024,METAL,n=5); g.boru((.12,.52,.62),(.32,.98,-.42),.024,METAL,n=5)
    for z in(-.56,-.26): g.boru((-.72,.99,z),(.72,.99,z),.028,ALT,n=5); [g.boru((s*.72,.99,z),(s*.95,.84,z),.022,METAL,n=4) for s in(-1,1)]
    g.boru((-.33,.97,-.56),(-.33,.97,-.26),.02,METAL,n=4); g.boru((.33,.97,-.56),(.33,.97,-.26),.02,METAL,n=4)
def elips(g,c,r,m,k=0,n=8,h=6,al=-1.,us=1.):
    if g.ay<2: n,h=6,4
    g.izgara([[(c[0]+r[0]*math.cos(w)*math.cos(t),c[1]+r[1]*math.sin(t),c[2]+r[2]*math.sin(w)*math.cos(t)) for t in np.linspace(math.asin(al),math.asin(us),h)] for w in np.linspace(0,2*pi,n+1)],[[(w,t) for t in np.linspace(-1,1,h)] for w in np.linspace(0,6,n+1)],m,toh=k,ters=True)
def lof(g,Q,m,k=0,n=8):  # Q: [(merkez, yarı en, yarı derinlik)] kesitleri
    n=n if g.ay>1 else 5; g.izgara([[(c[0]+a*math.cos(w),c[1],c[2]+b*math.sin(w)) for c,a,b in Q] for w in np.linspace(0,2*pi,n+1)],[[(w*.1,c[1]) for c,a,b in Q] for w in np.linspace(0,2*pi,n+1)],m,toh=k,ters=True)
class Tasi:      # parçayı döndürüp taşıyarak ekler
    def __init__(s,g,x,y,z,yaw=0,k=1): s.g,s.o,s.c,s.s,s.k,s.ay=g,V(x,y,z),math.cos(yaw),math.sin(yaw),k,g.ay; s.p,s.n,s.t,s.m,s.i,s.nv,s.I=[],[],[],[],[],0,g.I
    def __enter__(s): return s
    def __exit__(s,*e):
        g=s.g
        for P,N in zip(s.p,s.n):
            for Q in(P,N): x,z=Q[:,0].copy(),Q[:,2].copy(); Q[:,0]=x*s.c+z*s.s; Q[:,2]=-x*s.s+z*s.c
            P*=s.k; P+=s.o
        g.p+=s.p; g.n+=s.n; g.t+=s.t; g.m+=s.m; g.i+=[i+g.nv for i in s.i]; g.nv+=s.nv
for _a in('ek','dort','kutu','priz','boru','izgara'): setattr(Tasi,_a,getattr(G,_a))
def kisi(g0,x,y,z,yaw=0,otur=True,tip=0,kol=0):    # y: oturanda oturma yüzeyi, ayakta zemin
    r=random.Random(tip*7919+3); ten=r.randrange(6); ust=r.randrange(12); altr=r.choice([0,1,2,3,9]); sac=r.randrange(6); kiz=r.random()<.5; b=r.uniform(.93,1.05); ince=r.uniform(.9,1.1)
    with Tasi(g0,x,y,z,yaw,b) as g:
        h=0 if otur else .84; w=.175*ince
        if otur:
            for s in(-1,1): g.boru((s*.09,.10,-.02),(s*.12,.11,.44),.082*ince,GIYSI,.062,n=7); g.boru((s*.12,.12,.43),(s*.12,-.36,.47),.06,GIYSI,.045,n=7); g.kutu(s*.12,-.45,.53,.09,.09,.26,KONSOL)
        else:
            for s in(-1,1): g.boru((s*.09,.86,0),(s*.10,.46,.02),.085*ince,GIYSI,.062,n=7); g.boru((s*.10,.46,.02),(s*.10,.08,-.01),.062,GIYSI,.045,n=7); g.kutu(s*.10,0,.05,.095,.09,.27,KONSOL)
        for q in g.m[-6 if otur else -6:]: q[:,1]=np.where(q[:,0]==GIYSI,altr,q[:,1])
        lof(g,[(V(0,h+.02,0),.165,.12),(V(0,h+.12,0),w,.125),(V(0,h+.30,.0),w*.93,.115),(V(0,h+.46,-.005),w*1.12,.125),(V(0,h+.55,-.01),w*1.0,.10),(V(0,h+.60,0),.075,.07)],GIYSI,ust,10)
        for s in(-1,1):
            om=V(s*(w*1.12),h+.51,0); 
            if kol==1: di,el=V(s*.25,h+.30,.14),V(s*.05,h+.38,.34)          # telefona bakıyor
            elif kol==2 and s>0: di,el=V(.30,h+.75,.05),V(.24,h+1.02,.08)     # tutamakta
            elif otur: di,el=V(s*.235,h+.26,.03),V(s*.10,h+.17,.27)
            else: di,el=V(s*.25,h+.25,-.02),V(s*.23,h-.01,.05)
            g.boru(om,di,.052,GIYSI,.044,n=6); g.m[-1][:,1]=ust; g.m[-2][:,1]=ust; g.boru(di,el,.043,GIYSI,.034,n=6); g.m[-1][:,1]=ust; elips(g,el,(.04,.045,.045),TEN,ten,6,5)
        if kol==1: g.kutu(0,h+.40,.37,.075,.14,.012,KONSOL)
        g.boru((0,h+.56,0),(0,h+.68,.01),.05,TEN,n=7); g.m[-1][:,1]=ten; elips(g,(0,h+.775,.015),(.078,.115,.098),TEN,ten,10,8); elips(g,(0,h+.80,-.012),(.088,.115,.104),SAC,sac,10,6,-.25 if not kiz else -.62); 
        if kiz and g.ay>1: elips(g,(0,h+.70,-.055),(.085,.16,.06),SAC,sac,8,6)
        elips(g,(0,h+.765,.112),(.014,.02,.018),TEN,ten,5,4)
def koltuk(g0,x,y,z,yaw,w=.46,k=0,mt=False):
    with Tasi(g0,x,y,z,yaw) as g:
        q=lambda a,d,r:gemi.yuvar(0,0,a,d,r,3)
        g.priz([(c[0],c[1]+.02,*c[2:]) for c in q(w,.47,.07)],.36,.45,KOLTUK,KOLTUK,toh=k,alt=True)
        P=[];U=[]                                     # sırtlık: hafif kavisli, başlıklı
        for v in np.linspace(0,1,8):
            yy=.42+.78*v; za=-.20-.13*v-.02*math.sin(v*6); d=.05+.03*math.sin(v*pi); ww=w*(.5-.06*max(0,v-.75)*4*.5); r=[]
            for a in np.linspace(0,2*pi,11): c,s=math.cos(a),math.sin(a); r.append((ww*abs(c)**.35*(1 if c>0 else -1),yy,za+d*abs(s)**.6*(1 if s>0 else -1)))
            P.append(r); U.append([(p[0],p[1]) for p in r])
        g.izgara(P,U,KOLTUK if not mt else PLASTIK); g.m[-1][:,1]=k; c=P[-1]; g.ek([(0,c[0][1]+.015,-.35)]+c[:-1],[(0,1,0)],[(0,0)]*11,[(0,i+1,(i+1)%10+1) for i in range(10)],KOLTUK,k)
        g.kutu(0,.04,-.02,.10,.32,.34,METAL)
        for s in(-1,1): g.kutu(s*(w/2+.015),.60,-.02,.045,.04,.40,PLASTIK)
def duvar(g,W,yz,PW,y0,y1,zz,ww,kav,son,y2,ton=0):   # pencere açıklıklı yan duvar. PW pencere merkezleri; y0..y1 açıklık; yz taban, son: duvarın bittiği yer
    Z0,Z1=zz; ke=sorted(PW)
    for s in(1,-1):
        x=lambda y:s*np.interp(y,kav[0],kav[1])
        def ser(ya,yb,za,zb,m=DUVAR,n=4):
            Y=np.linspace(ya,yb,n); g.izgara([[(x(y),y,z) for y in Y] for z in(za,zb)],[[(z,y) for y in Y] for z in(za,zb)],m,toh=ton,ters=s>0)
        ser(yz,y0,Z0,Z1); ser(y1,son,Z0,Z1); a=Z0
        for c in ke+[None]:
            b=Z1 if c is None else c-ww/2
            if b-a>.02: ser(y0,y1,a,b)
            if c is None: break
            a=c+ww/2; d=.10       # açıklığın kalınlığı
            for za,zb,ya,yb,n in((c-ww/2,c+ww/2,y0,y0,(0,1,0)),(c-ww/2,c+ww/2,y1,y1,(0,-1,0)),(c-ww/2,c-ww/2,y0,y1,(0,0,1)),(c+ww/2,c+ww/2,y0,y1,(0,0,-1))):
                p=[(x(ya),ya,za),(x(yb),yb,zb)]; g.dort(p[0],p[1],(p[1][0]+s*d,p[1][1],p[1][2]),(p[0][0]+s*d,p[0][1],p[0][2]),PLASTIK,n=n,toh=1)
            e=.022; X=x((y0+y1)/2)-s*.012
            for za,zb,ya,yb in((c-ww/2-e,c+ww/2+e,y0-e,y0+e),(c-ww/2-e,c+ww/2+e,y1-e,y1+e),(c-ww/2-e,c-ww/2+e,y0,y1),(c+ww/2-e,c+ww/2+e,y0,y1)): p,q=x(ya)-s*.012,x(yb)-s*.012; g.dort((p,ya,za),(p,ya,zb),(q,yb,zb),(q,yb,za),PLASTIK,n=(-s,0,0),toh=2)
def tavan(g,kav,son,Z0,Z1,tepe,n=9):
    w=np.interp(son,*kav); X=np.linspace(-1,1,n); P=[[(w*x,son+(tepe-son)*(1-abs(x)**2.6),z) for x in X] for z in(Z0,Z1)]; g.izgara(P,[[(z,w*x) for x in X] for z in(Z0,Z1)],TAVAN)
    for s in(-1,1): xs=s*w*.62; ys=son+(tepe-son)*(1-.62**2.6)-.012; g.dort((xs-.07,ys,Z0),(xs+.07,ys,Z0),(xs+.07,ys,Z1),(xs-.07,ys,Z1),LAMBA,n=(0,-1,0))
def raf(g,x,y,Z0,Z1):     # bagaj rafı
    for s in(-1,1):
        g.dort((s*x,y,Z0),(s*(x-.34),y+.02,Z0),(s*(x-.34),y+.02,Z1),(s*x,y,Z1),TUTAMAK,n=(0,-1,0)); g.boru((s*(x-.35),y+.03,Z0),(s*(x-.35),y+.03,Z1),.018,METAL,n=6)
def uc(g,W,y,tepe,z,yon,ekr=True):       # bölme duvarı, cam kapı, yazı ekranı
    for x0,x1,ya,yb in((-W,-.42,y,tepe),(.42,W,y,tepe),(-.42,.42,y+2.0 if tepe-y>2.05 else tepe-.16,tepe)): g.dort((x0,ya,z),(x1,ya,z),(x1,yb,z),(x0,yb,z),DUVAR,uv=[(x0,ya),(x1,ya),(x1,yb),(x0,yb)],n=(0,0,-yon),toh=3)
    kt=min(y+2.0,tepe-.16); g.dort((-.42,y,z+yon*.03),(.42,y,z+yon*.03),(.42,kt,z+yon*.03),(-.42,kt,z+yon*.03),KORUK,n=(0,0,-yon))
    for x in(-.42,.42): g.kutu(x,y,z-yon*.02,.05,kt-y,.06,METAL)
    if ekr: g.kutu(0,tepe-.30,z-yon*.03,1.0,.19,.05,KONSOL); g.dort((-.47,tepe-.285,z-yon*.06),(.47,tepe-.285,z-yon*.06),(.47,tepe-.125,z-yon*.06),(-.47,tepe-.125,z-yon*.06),TAHTA,uv=[(0,0),(1,0),(1,1),(0,1)] if yon<0 else [(1,0),(0,0),(0,1),(1,1)],n=(0,0,-yon),toh=9)
YER={'ic_c':(2.36,1.32),'ic_t':(1.14,1.33),'ic_m':(1.02,1.25)}
def ic(ad):
    y,W=YER[ad]; cift,met=ad=='ic_c',ad=='ic_m'; ad0={'ic_c':'cift','ic_t':'banliyo','ic_m':'metro'}[ad]
    def f(g):
        rnd=random.Random(5); pw=1.95 if cift else 1.9 if not met else 1.75; ns=5 if cift else 4 if not met else 4; Z1=pw*ns+.35; Z0=-Z1; tepe=y+(2.02 if cift else 2.28 if not met else 2.16); y0,y1=y+(.62 if cift else .70),y+(1.40 if cift else 1.62 if not met else 1.68)
        kav=([y,y+.9,y+1.45,y+1.72],[W,W,W-.10,W-.30]) if cift else ([y,y+1.0,y+1.75,y+2.02],[W,W,W-.07,W-.24]); son=y+(1.60 if cift else 1.88); C=[(i+.5)*pw for i in range(-ns,ns)]
        P=[[(x*W,y,z) for x in np.linspace(-1,1,5)] for z in(Z0,Z1)]; g.izgara(P,[[(p[2],p[0]) for p in r] for r in P],ZEMIN,ters=True)
        duvar(g,W,y,C,y0,y1,(Z0,Z1),pw-.42 if not met else pw-.35,kav,son,tepe); tavan(g,kav,son,Z0,Z1,tepe); uc(g,W,y,tepe,Z1,1); uc(g,W,y,tepe,Z0,-1)
        if not met: raf(g,np.interp(y1+.07,*kav),y1+(.06 if not cift else .045),Z0+.3,Z1-.3)
        for s in(-1,1): g.kutu(s*(W-.03),y,0,.06,.10,Z1-Z0,PLASTIK); g.boru((s*(W-.05),y+.17,Z0),(s*(W-.05),y+.17,Z1),.035,METAL,n=6)
        gz=None; t=1
        if met:           # tutamaklar ve seyrek koltuk
            for s in(-1,1): g.boru((s*.62,y+1.98,Z0+.2),(s*.62,y+1.98,Z1-.2),.017,TUTAMAK,n=6)
            for z in np.arange(Z0+1.0,Z1-.5,1.75*2): [g.boru((s*.62,y,z),(s*.62,y+2.1,z),.018,TUTAMAK,n=7) for s in(-1,1)]
            for z in np.arange(Z0+.9,Z1-.6,.62): [(g.boru((s*.62,y+1.97,z),(s*.62,y+1.86,z),.008,KONSOL,n=4),g.boru((s*.62-.05,y+1.79,z),(s*.62+.05,y+1.79,z),.011,TUTAMAK,n=5),g.boru((s*.62-.05,y+1.79,z),(s*.62,y+1.87,z),.007,TUTAMAK,n=4),g.boru((s*.62+.05,y+1.79,z),(s*.62,y+1.87,z),.007,TUTAMAK,n=4)) for s in(-1,1)]
        for i,c in enumerate(C):
            for s in(-1,1):
                xs=(W-.29,W-.78) if not met else (W-.30,)
                for yon in(1,-1):
                    zk=c-yon*(.72 if not met else .62)
                    for j,x in enumerate(xs):
                        benim=s==1 and j==0 and yon==1 and i==(ns-1 if met else ns); koltuk(g,s*x,y,zk,0 if yon>0 else pi,.45,1 if met else 0)
                        if benim: gz=[s*x,y+1.18,zk-.02]; continue
                        t+=1
                        if s==1 and i==(ns-1 if met else ns): dolu=j==0 and yon==-1
                        else: dolu=rnd.random()<(.62 if j==0 else .34)
                        if dolu: kisi(g,s*x,y+.45,zk+yon*.03,(0 if yon>0 else pi)+rnd.uniform(-.12,.12),True,t,1 if rnd.random()<.3 else 0)
                if not met:         # masa
                    g.kutu(s*(W-.36),y+.70,c,.66,.035,.44,MASA); g.kutu(s*(W-.06),y+.45,c,.08,.26,.10,METAL)
                    if rnd.random()<.5: g.boru((s*(W-.35),y+.735,c+.05),(s*(W-.35),y+.83,c+.05),.036,PLASTIK,.041,n=9)
                    if rnd.random()<.35: g.kutu(s*(W-.45),y+.735,c-.06,.21,.012,.15,KONSOL)
                    if rnd.random()<.5: bx=np.interp(y1+.3,*kav)-.18; g.kutu(s*bx,y1+(.09 if not cift else .07),c+rnd.uniform(-.4,.4),.24,.17 if not cift else .11,.40,GIYSI,toh=rnd.randrange(12))
        if met:
            for z in(-3.0,-.4,2.5,4.4): t+=1; s=rnd.choice((-1,1)); kisi(g,s*.36,y,z,rnd.uniform(-1.5,1.5),False,t,2 if rnd.random()<.6 else 1)
        else: kisi(g,.05,y,Z0+1.5,.1,False,t+3,0)
        g.goz=gz; g.ek_={'goz':[round(v,3) for v in gz],'y':y,'z1':round(Z1,3),'pw':pw}
    return f,A[ad0]['L'],A[ad0]['W']*2
def kab(g):        # makinist bölmesi: göz 0,0,0; z ileri. Kumanda masası, ekranlar, cam çerçevesi (CinAir tasarımı)
    P=[];U=[]
    for z,yy in((.42,-.62),(.50,-.50),(.86,-.40),(1.10,-.36),(1.42,-.38)): P.append([(x*(1.32-.10*max(0,z-.6)),yy-.02*x*x*3,z-.20*abs(x)**2.2) for x in np.linspace(-1,1,13)]); U.append([(p[0],p[2]) for p in P[-1]])
    g.izgara(P,U,KONSOL); P=[[(x*1.32,yy,.42-.20*abs(x)**2.2) for x in np.linspace(-1,1,13)] for yy in(-1.6,-.62)]; g.izgara(P,[[(p[0],p[1]) for p in r] for r in P],KONSOL,ters=True)
    for i,x in enumerate((-.46,0,.46)):     # ekranlar: 0 saat, 1 hat, 2 kapı ve ışık
        with Tasi(g,x,-.44,.80,pi-.0 -(x*.42)) as q: q.kutu(0,0,0,.40,.27,.05,PLASTIK,toh=3); q.dort((.185,.02,-.028),(-.185,.02,-.028),(-.185,.25,-.028),(.185,.25,-.028),EKRAN,uv=[(0,0),(1,0),(1,1),(0,1)],toh=i,n=(0,0,-1)) if False else q.dort((-.185,.02,.028),(.185,.02,.028),(.185,.25,.028),(-.185,.25,.028),EKRAN,uv=[(0,0),(1,0),(1,1),(0,1)],toh=i,n=(0,0,1))
    for x,c in((-.62,0),(.30,1)): g.boru((x,-.50,.60),(x,-.42,.60),.05,METAL,n=12); g.boru((x,-.42,.60),(x,-.30,.57),.016,METAL,n=8); elips(g,(x,-.28,.565),(.035,.03,.035),GIYSI if c else KONSOL,4,10,8)
    for i in range(9): x=-.42+.075*i+(.0 if i<5 else .0); g.boru((x,-.565,.505),(x,-.548,.51),.018,LAMBA if i in(2,6) else PLASTIK,n=8)
    for s in(-1,1):        # direkler, yan duvar, güneşlik
        g.izgara([[(s*(1.18+a),yy,z) for a,z in((0,1.30-.35*max(0,yy)),(.16,1.12-.35*max(0,yy)),(.17,.62))] for yy in np.linspace(-.42,.84,5)],[[(a,yy) for a in(0,.2,.6)] for yy in np.linspace(-.42,.84,5)],DUVAR,toh=4,ters=s<0)
        g.dort((s*1.36,-1.6,.62),(s*1.36,-1.6,-1.2),(s*1.36,-.30,-1.2),(s*1.36,-.30,.62),DUVAR,n=(-s,0,0),toh=4); g.dort((s*1.36,.62,.62),(s*1.36,.62,-1.2),(s*1.30,1.0,-1.2),(s*1.30,1.0,.62),DUVAR,n=(-s,0,0),toh=4); g.dort((s*1.36,-.30,-.30),(s*1.36,-.30,-1.2),(s*1.36,.62,-1.2),(s*1.36,.62,-.30),DUVAR,n=(-s,0,0),toh=4)
    g.izgara([[(x*1.34,.62+.03*(1-x*x),1.02),(x*1.36,.66,.9),(x*1.36,.95,.5),(x*1.36,1.02,-1.2)] for x in np.linspace(-1,1,7)],[[(x,t) for t in(0,.2,.6,2.)] for x in np.linspace(-1,1,7)],DUVAR,toh=4,ters=True)
    P=[(x*1.32,-1.6) for x in(-1,1)]; g.dort((-1.36,-1.6,-1.2),(1.36,-1.6,-1.2),(1.36,1.02,-1.2),(-1.36,1.02,-1.2),DUVAR,n=(0,0,1),toh=3); g.dort((-1.36,-1.6,-1.2),(1.36,-1.6,-1.2),(1.36,-1.6,.6),(-1.36,-1.6,.6),ZEMIN,n=(0,1,0))
def ayakta(t,k): return (lambda g:kisi(g,0,0,0,0,False,t,k)),1.8,1
def tahta(g):     # iki yüzlü kalkış tahtası: alt kenarı 0
    g.kutu(0,0,0,2.7,1.5,.20,KONSOL,alt=True)
    for s in(1,-1): g.dort((-1.27*s,.08,s*.105),(1.27*s,.08,s*.105),(1.27*s,1.42,s*.105),(-1.27*s,1.42,s*.105),TAHTA,uv=[(0,0),(1,0),(1,1),(0,1)],n=(0,0,s))
    for s in(-1,1): g.boru((s*1.0,1.5,0),(s*1.0,2.3,0),.03,METAL,n=6)
def bank(g):
    for i in range(3): g.kutu(0,.42,-.16+.16*i,1.8,.04,.13,AHSAP)
    for i in range(2): g.kutu(0,.60+.16*i,-.27-.03*i,1.8,.12,.035,AHSAP)
    for s in(-.7,.7): g.kutu(s,0,0,.06,.42,.42,METAL); g.kutu(s,.42,-.26,.06,.42,.05,METAL)
def kolon(g):     # saçak kolonu, tepesi 1 m (dikine uzatılır)
    g.boru((0,0,0),(0,1,0),.13,METAL,.10,n=12); g.boru((0,0,0),(0,.02,0),.22,BETON,n=12)
def direk(g):     # katener direği: ray ekseninden sola 3,1 m; teli 5,5 m
    x=3.1; g.kafes((x,-.5,0),(x,7.6,0),.26,.20,m=METAL) if g.ay<1 else None
    if g.ay:
        for s in(-1,1): g.kutu(x+s*.13,-.5,0,.03,8.1,.20,METAL)
        g.kutu(x,-.5,0,.26,8.1,.025,METAL); g.kutu(x,-1.1,0,.75,.75,.75,BETON)
    g.boru((x,6.95,0),(.10,6.95,0),.035,METAL,n=6); g.boru((x,5.85,0),(.55,6.90,0),.028,METAL,n=6); g.boru((x-.25,5.95,0),(-.28,5.62,0),.020,METAL,n=5); g.boru((.55,6.92,0),(.5,5.75,0),.014,METAL,n=4)
    for y in(6.95,5.92): g.boru((x-.14,y,0),(x-.50,y-(.0 if y>6 else .08),0),.075,PLASTIK,n=8)
M={**{ad+'_b':dis(ad,True) for ad in A},**{ad+'_o':dis(ad,False) for ad in A},'pan':(pan,2,2),'tahta':(tahta,2.7,1),'bank':(bank,1.8,1),'kolon':(kolon,1,.3),'direk':(direk,7,3),**{f'kisi{i}':ayakta(t,k) for i,(t,k) in enumerate(((11,0),(23,1),(35,0),(47,1),(58,0),(64,0)))}}
IC={'ic_c':ic('ic_c'),'ic_t':ic('ic_t'),'ic_m':ic('ic_m'),'kab':(kab,3,2.7)}
def uret(ad):
    f,L,B=(IC.get(ad) or M[ad])
    for ay in((2,) if ad in IC else (2,0)):
        g=G(ay); g.ek_=None; f(g); P=np.concatenate(g.p); N=np.concatenate(g.n); T=np.concatenate(g.t); m=np.concatenate(g.m); I=np.concatenate(g.i); ao=golge(P,N,I,m[:,0],max(L,16) if ad not in IC else 9,26 if ay>1 else 16)
        np.savez(O+f'{ad}_{ay}.npz',P=P,N=N,T=T,m=m,I=I,ao=ao); json.dump({'L':L,'B':B,**({'kop':[round(v,2) for v in g.kop]} if g.kop else {}),**({'ek':g.ek_} if g.ek_ else {})},open(O+f'{ad}.json','w')); print(ad,ay,'ucgen',len(I),'kose',len(P),flush=True)
def paket():
    U=os.path.dirname(gemi.K)+'/u/'; D=lambda a,y:dict(np.load(O+f'{a}_{y}.npz')); J=lambda a:json.load(open(O+a+'.json')); yazbin(U+'tren.bin',[(a,J(a),[D(a,2),D(a,0)]) for a in M]); yazbin(U+'tren_ic.bin',[(a,J(a),[D(a,2)]) for a in IC])
if __name__=='__main__':
    os.makedirs(O,exist_ok=True)
    if sys.argv[1:]==['paket']: paket()
    else: import bpy; [uret(a) for a in (sys.argv[1].split(',') if len(sys.argv)>1 else [*M,*IC])]
