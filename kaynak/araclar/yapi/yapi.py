"""Ünlü yapıların modelleri (Blender bpy ile): python yapi.py [id,id] ; python yapi.py paket
CinAir'in kendi çizimidir: hazır model ya da fotoğraf kullanılmaz. Yer, yön ve ayak izi OpenStreetMap'ten (ODbL) ölçülmüştür; iz.json ayak izlerini taşır.
Çıktı: /tmp/yapi/<id>_<ayrıntı>.npz ; paket → u/y_<id>.bin (yakın ve uzak hal, gzip; biçimi gemilerle aynı, dzOku okur).
Eksen: x sol, y yukarı (yer 0), z yapının önü (yönü unlu.js'deki tabloda), metre. Köşe: yer, normal, doku (yüzeyde metre), malzeme, gölge, renk.
Malzemeleri oyundaki gölgelendirici çizer (unlu.js, UN_FS); malzeme ve renk numaraları orada da aynı olmalı."""
import sys,os,math,json,numpy as np
sys.path.insert(0,os.path.normpath(os.path.dirname(os.path.abspath(__file__))+'/../gemi'))
import gemi
from gemi import G,V,yazbin,golge
gemi.O=O='/tmp/yapi/'
DUZ,TAS,KURSUN,KIREM,CAM,ALTIN,CEPHE,BAKIR,PIRA,SAAT,DERIN,ZEMIN,KORK,BEZEME,PENS,GOTIK,ARDUVAZ=range(40,57)
MER,GRI,ASI,TRAV,KUMT,ANK,KOYU,GRAN,TUGLA,CELIK,KUM,BEYAZ,KIZIL,ASFALT,BAYRAK=range(15)      # renkler
pi=math.pi; IZ=json.load(open(os.path.dirname(os.path.abspath(__file__))+'/iz.json'))
class Y(G):
    @property
    def tam(s): return s.ay>1
    def N(s,n): return n if s.ay>1 else max(6,n//2)
    def kut(s,x0,x1,y0,y1,z0,z1,m,c,ust=None,uc=None,bol=1):
        s.pol([(x0,z0),(x1,z0),(x1,z1),(x0,z1)],y0,y1,m,c,ust,uc,bol)
    def pol(s,P,y0,y1,m,c,ust=None,uc=None,bol=1):
        P=[tuple(p) for p in P]; A=sum(a[0]*b[1]-b[0]*a[1] for a,b in zip(P,P[1:]+P[:1]))
        if A<0: P=P[::-1]
        u=0; bol=bol if s.tam else 1
        for a,b in zip(P,P[1:]+P[:1]):
            w=math.hypot(b[0]-a[0],b[1]-a[1])
            if w<.02: continue
            n=(b[1]-a[1],0,a[0]-b[0]); k=max(1,round(w/22)) if s.tam and m!=CEPHE else 1; T=[];Q=[];I=[]
            for j in range(bol+1):
                t=(j/bol)**1.6; y=y0+(y1-y0)*t
                for i in range(k+1): f=i/k; Q.append((a[0]+(b[0]-a[0])*f,y,a[1]+(b[1]-a[1])*f)); T.append((u+w*f,y-y0))
            for j in range(bol):
                for i in range(k): q=j*(k+1)+i; I+=[(q,q+1,q+k+2),(q,q+k+2,q+k+1)]
            s.ek(Q,[n],T,I,m,c); u+=w
        if ust is not False: s.kapak(P,y1,ust or m,c if uc is None else uc)
    def kapak(s,P,y,m,c):
        if len(P)>4 or len(P)==4 and any(((b[0]-a[0])*(d[1]-b[1])-(b[1]-a[1])*(d[0]-b[0]))<0 for a,b,d in zip(P,P[1:]+P[:1],P[2:]+P[:2])):
            from mathutils.geometry import tessellate_polygon
            from mathutils import Vector
            I=tessellate_polygon([[Vector((p[0],p[1],0)) for p in P]])
        else: I=[(0,i,i+1) for i in range(1,len(P)-1)]
        s.ek([(p[0],y,p[1]) for p in P],[(0,1,0)],P,I,m,c)
    def don(s,x,z,prof,m,c,n=24,a0=0,a1=2*pi,d=0):          # döner yüzey: prof [(yarıçap,yükseklik[,malzeme,renk])], her parça keskin kenarlı
        n=s.N(n); tam=a1-a0>6.28
        for q0,q1 in zip(prof,prof[1:]):
            r0,y0=q0[:2]; r1,y1=q1[:2]; mm,cc=(q1[2],q1[3]) if len(q1)>2 else (m,c); L=math.hypot(r1-r0,y1-y0)
            if L<1e-4: continue
            nr,ny=(y1-y0)/L,(r0-r1)/L; P=[];Nn=[];T=[];I=[]; R=max(r0,r1)
            for i in range(n+1):
                w=a0+(a1-a0)*i/n+d; C,S=math.cos(w),math.sin(w)
                for r,yy,v in((r0,y0,0),(r1,y1,L)): P.append((x+r*C,yy,z+r*S)); Nn.append((nr*C,ny,nr*S)); T.append(((w-d)*R,y0+v if mm!=KURSUN else v))
            for i in range(n): I+=[(2*i,2*i+1,2*i+3),(2*i,2*i+3,2*i+2)]
            s.ek(P,Nn,T,I,mm,cc)
    def kub(s,x,y,z,r,h,m=KURSUN,c=GRI,n=32,k=9,a0=0,a1=2*pi,rz=None,us=1.,bas=0):   # kubbe ya da yarım kubbe; us<1 dik omuz
        n=s.N(n); k=max(4,k if s.tam else k//2); rz=rz or r; P=[];T=[]
        for j in range(k+1):
            t=bas+(pi/2-bas)*j/k; q=math.cos(t)**us; P.append([(x+r*q*math.cos(w),y+h*math.sin(t),z+rz*q*math.sin(w)) for w in(a0+(a1-a0)*i/n for i in range(n+1))]); T.append([((a0+(a1-a0)*i/n)*r,h*t) for i in range(n+1)])
        P=np.array(P); Q=P.reshape(-1,3); Nn=(Q-V(x,y,z))/V(r*r,h*h,rz*rz); I=[]
        for j in range(k):
            for i in range(n): q=j*(n+1)+i; I+=[(q,q+1,q+n+2),(q,q+n+2,q+n+1)]
        s.ek(Q,Nn,np.array(T).reshape(-1,2),I,m,c)
    def kem(s,x,y,z,a,w,h,m=CAM,c=GRI,off=.1,yuv=1.,siv=0):   # duvara konan kemerli pencere ya da kapı; a dışa bakan yön (x+ den z+ ya), siv sivri kemer
        C,S=math.cos(a),math.sin(a); tx,tz=-S,C; x+=C*off; z+=S*off; hw=w/2; r=hw*yuv; k=(8 if s.tam else 4) if yuv else 0; Q=[(-hw,0),(hw,0)]
        if yuv: Q+=[(hw*math.cos(pi*i/k),h-r+r*(math.sin(pi*i/k)*(1+siv*.55*abs(math.sin(pi*i/k))))) for i in range(k+1)]
        else: Q+=[(hw,h),(-hw,h)]
        s.ek([(x+tx*u,y+v,z+tz*u) for u,v in Q],[(C,0,S)],Q,[(0,i,i+1) for i in range(1,len(Q)-1)],m,c)
    def sira(s,a,b,y,w,h,adim,m=CAM,c=GRI,**k):                # a→b duvarı boyunca pencere sırası (dışarısı yürürken sağda)
        L=math.hypot(b[0]-a[0],b[1]-a[1]); n=int(L/adim); d=math.atan2(-(b[0]-a[0]),b[1]-a[1])
        for i in range(n): t=(i+.5)/n; s.kem(a[0]+(b[0]-a[0])*t,y,a[1]+(b[1]-a[1])*t,d,w,h,m,c,**k)
    def dsira(s,x0,x1,z0,z1,y,w,h,adim,yuz='1234',**k):        # dikdörtgenin dört yüzü: 1 -z, 2 +x, 3 +z, 4 -x
        q=[(x0,z0),(x1,z0),(x1,z1),(x0,z1)]
        for i in range(4):
            if str(i+1) in yuz: s.sira(q[i],q[(i+1)%4],y,w,h,adim,**k)
    def csira(s,x,z,r,y,w,h,n,a0=0,a1=2*pi,m=CAM,c=GRI,**k):
        for i in range(n): a=a0+(a1-a0)*(i+.5)/n; s.kem(x+math.cos(a)*r,y,z+math.sin(a)*r,a,w,h,m,c,**k)
    def alem(s,x,y,z,h):
        s.don(x,z,[(h*.05,y),(h*.035,y+h*.18),(h*.15,y+h*.3),(h*.03,y+h*.42),(h*.1,y+h*.52),(h*.02,y+h*.62),(h*.015,y+h)],ALTIN,0,8)
    def sut(s,x,z,y0,y1,r,m=DUZ,c=MER,n=10,bas=1.35):
        H=y1-y0; s.don(x,z,[(r*1.3,y0),(r*1.3,y0+r*.6),(r,y0+r*.7),(r*.88,y1-r*1.6),(r*bas,y1-r*.4),(r*bas,y1)] if s.tam else [(r,y0),(r*.9,y1)],m,c,n)
    def cati(s,x0,x1,z0,z1,y,h,m,c,ek='z',sac=0,al=None,uc=None):   # beşik çatı; ek: mahya ekseni; al: alınlık malzemesi
        f=(lambda a,b,yy:(a,yy,b)) if ek=='z' else (lambda a,b,yy:(b,yy,a)); a0,a1,b0,b1=(x0,x1,z0,z1) if ek=='z' else (z0,z1,x0,x1); q=(a0+a1)/2; e=sac; L=math.hypot(q-a0,h)
        for sg,k in((-1,a0-e),(1,a1+e)):
            dy=h*e/((a1-a0)/2) if e else 0; n=f(sg*h,0,(a1-a0)/2); s.dort(f(k,b0-e,y-dy),f(k,b1+e,y-dy),f(q,b1+e,y+h),f(q,b0-e,y+h),m,uv=[(0,0),(b1-b0+2*e,0),(b1-b0+2*e,L),(0,L)],n=np.array(n,float),toh=c)
        for b,g in((b0,-1),(b1,1)): s.ek([f(a0,b,y),f(a1,b,y),f(q,b,y+h)],[f(0,g,0)],[(a0,0),(a1,0),(q,h)],[0,1,2],al or DUZ,c if uc is None else uc)
    def piramit(s,P,y,h,m,c):                                     # çokgen tabanlı sivri çatı
        cx,cz=np.mean([p[0] for p in P]),np.mean([p[1] for p in P])
        for a,b in zip(P,P[1:]+P[:1]): s.ek([(a[0],y,a[1]),(b[0],y,b[1]),(cx,y+h,cz)],[np.array(((a[0]+b[0])/2-cx,.4*math.hypot((a[0]+b[0])/2-cx,(a[1]+b[1])/2-cz),(a[1]+b[1])/2-cz))],[(0,0),(math.hypot(b[0]-a[0],b[1]-a[1]),0),(0,h)],[0,1,2],m,c)
def minare(g,x,z,y,H,r,ser,c=GRI,kul=12,m=TAS,kare=True,ince=1.):   # H külahın ucu (alem hariç)
    if kare: g.kut(x-r*1.35,x+r*1.35,0,y,z-r*1.35,z+r*1.35,m,c,bol=2); g.don(x,z,[(r*1.75,y),(r,y+4.5)],m,c,8,d=pi/8)
    else: g.don(x,z,[(r*1.3,0),(r*1.3,y),(r,y+3)],m,c,12)
    p=y+(4.5 if kare else 3); rr=r; ust=H-kul
    for i,q in enumerate(ser):
        r2=rr*.97; g.don(x,z,[(rr,p),(r2,q-2.2)],m,c,14); g.don(x,z,[(r2,q-2.2),(r2*1.25,q-1.5),(r2*1.3,q-1.4),(r2*1.62,q-.5),(r2*1.72,q),(r2*1.72,q+1.15,KORK,c),(r2*1.62,q+1.15),(r2*1.6,q+.05),(r2*.9,q+.05)],BEZEME,c,16); p=q; rr=r2*.93*ince
        if g.tam: g.kem(x+rr*math.cos(1.57),q+.1,z+rr,pi/2,.8,1.9,DERIN,GRI,off=.05)
    g.don(x,z,[(rr,p),(rr*.97,ust),(rr*1.18,ust+.25),(rr*1.2,ust+.6)],m,c,14); g.don(x,z,[(rr*1.2,ust+.6),(rr*.62,ust+kul*.5),(.06,H)],KURSUN,GRI,14); g.alem(x,H-.3,z,3.2)
def kasnak(g,x,z,y,r,h,n,rk,c,hk,pay=True,m=TAS,ck=GRI,mk=KURSUN,pw=None,kn=40,bas=0):    # pencereli kasnak ve kubbe
    g.don(x,z,[(r,y),(r,y+h),(r+.35,y+h),(r+.35,y+h+.4),(rk,y+h+.55)],m,c,kn); w=2*pi*r/n
    g.csira(x,z,r,y+h*.14,pw or w*.42,h*.74,n)
    if pay and g.tam:
        for i in range(n): a=2*pi*i/n; q=r+.35; g.don(x+math.cos(a)*q,z+math.sin(a)*q,[(w*.17,y),(w*.17,y+h*.9),(.02,y+h*1.12)],m,c,6)
    g.kub(x,y+h+.5,z,rk,hk,mk,ck,kn,11,us=.94 if bas==0 else 1)
def kose_kubbe(g,x,z,y,r,h,c,n=8,m=TAS,ck=GRI): g.don(x,z,[(r,y),(r,y+h),(r*1.08,y+h),(r*1.08,y+h+.3),(r*.96,y+h+.4)],m,c,16); g.csira(x,z,r,y+h*.2,r*.32,h*.62,n); g.kub(x,y+h+.35,z,r*.96,r*.85,KURSUN,ck,16,6); g.alem(x,y+h+.3+r*.85,z,1.6)
def yarim(g,x,z,y,r,h,yon,c,np_=7,duv=3.2,m=TAS):                 # yarım kubbe: yon dışa bakan yön
    a0,a1=yon-pi/2,yon+pi/2; g.don(x,z,[(r,y-duv),(r,y),(r+.3,y),(r+.3,y+.35),(r-.1,y+.45)],m,c,24,a0,a1); g.csira(x,z,r,y-duv*.88,r*.13,duv*.74,np_,a0+.12,a1-.12); g.kub(x,y+.4,z,r-.1,h,KURSUN,GRI,24,8,a0,a1)
# ------------------------------------------------------------------ İstanbul
def ayasofya(g):
    c=ASI; g.pol([(-46,-60),(46,-60),(46,60),(-46,60)],-9,.25,TAS,GRI,ZEMIN,GRI)
    g.kut(-37,38,0,20,-39,39,DUZ,c,KURSUN,GRI,3); g.kut(-37,38,20,20.8,-39,39,TAS,GRI,KURSUN,GRI); g.kut(-23,23,20,31,-39,39,DUZ,c,KURSUN,GRI,2)
    g.kut(-36,37,0,15,-50,-39,DUZ,c,KURSUN,GRI,2); g.kut(-32,33,0,9,-57,-50,DUZ,c,KURSUN,GRI)
    for y,h,w,a in((3.2,4.2,1.9,4.6),(11.8,4.6,2.1,4.6)): g.dsira(-37,38,-39,39,y,w,h,a,'24')
    g.sira((-36,-50),(37,-50),9.6,1.8,3.8,5.2); g.sira((38,39),(-37,39),3,1.7,4,5.6); g.sira((38,39),(-37,39),11,1.9,4.4,5.6); g.sira((-30,-57),(31,-57),1,2.4,5.2,6.8,m=DERIN)
    for sx in(-1,1):                                              # yan büyük kemer duvarları ve dört dev payanda
        g.kut(*sorted((sx*16.5,sx*20.5)),24,40.5,-15,15,DUZ,c,KURSUN,GRI,2)
        X=sx*20.5; a=0 if sx>0 else pi
        for n,y,h,w in((7,26.2,4.3,2.0),(5,32.2,4.6,2.3)): [g.kem(X,y,(i-(n-1)/2)*3.7,a,w,h) for i in range(n)]
        for z0,z1 in((11,19),(-19,-11)):
            g.kut(*sorted((sx*20,sx*37)),20,33,z0,z1,DUZ,c,KURSUN,GRI,2); g.kut(*sorted((sx*18,sx*29)),33,40,z0+.6,z1-.6,DUZ,c,KURSUN,GRI); g.kem(sx*37,21.5,(z0+z1)/2,a,2.2,7,DERIN); g.kub(sx*33,33,(z0+z1)/2,2.6,1.7,n=14,k=5)
    g.kut(-20,20,30,41,-20,20,DUZ,c,KURSUN,GRI)
    for sz in(-1,1):
        yon=sz*pi/2; yarim(g,0,sz*18.6,28.4,16.6,11.6,yon,c,9,4.4,DUZ)
        for sx in(-1,1): yarim(g,sx*14.2,sz*26.2,24.4,6.9,5.6,yon-sx*sz*.75,c,5,4.4,DUZ)
        for sx in(-1,1): g.kut(*sorted((sx*21,sx*17)),30,37.5,*sorted((sz*20,sz*25)),DUZ,c,KURSUN,GRI)
    g.don(0,38,[(7.6,0),(7.6,21),(7.9,21),(7.9,21.6),(7.2,21.8)],DUZ,c,6,0,pi); g.kub(0,21.7,38,7.2,5.5,n=16,k=6,a0=0,a1=pi)
    for y in(4,13): g.csira(0,38,6.7,y,2.1,5,3,0,pi,off=.05)
    g.kut(-19.6,19.6,40.6,41.4,-19.6,19.6,TAS,GRI,KURSUN,GRI); kasnak(g,0,0,41,17.6,4.9,40,16.6,c,10.6,m=DUZ,pw=1.25,kn=80); g.alem(0,56.3,0,4.6)
    g.kut(37,46,0,8,20,38,DUZ,c,KURSUN,GRI); g.kub(41.5,8,29,4.4,3.4,n=16,k=5); g.kut(-46,-37,0,9,-22,-6,DUZ,c,KURSUN,GRI); g.kub(-41.5,9,-14,4.2,3.3,n=16,k=5)
    minare(g,-32.8,-53.5,27,68,2.5,[46],GRI,14); minare(g,40,-53.5,27,68,2.5,[46],GRI,14); minare(g,-33.4,43,20,69,2.1,[47],GRI,14); minare(g,39.6,53,24,64,2.6,[45],TUGLA,12,DUZ)
def avlu(g,x0,x1,z0,z1,c,nx,nz,y=7.4,ice=6.3,fis=True):
    g.kut(x0,x1,-6,.3,z0,z1,TAS,c,ZEMIN,MER); D=ice
    for a in((x0,x1,z0,z0+D),(x0,x0+D,z0+D,z1),(x1-D,x1,z0+D,z1),(x0+D,x1-D,z1-D,z1)): g.kut(a[0],a[1],.2,y,a[2],a[3],TAS,c,KURSUN,GRI)
    g.dsira(x0,x1,z0,z1,1.4,1.4,2,4.4,'124',yuv=0); g.dsira(x0,x1,z0,z1,4.7,1,1.4,4.4,'124')
    I=dict(m=DERIN,siv=1); w=(x1-x0-2*D)/nx; q=(z1-z0-2*D)/nz
    g.sira((x1-D,z0+D),(x0+D,z0+D),.4,w*.74,y-1.7,w,**I); g.sira((x0+D,z1-D),(x1-D,z1-D),.4,w*.74,y-1.2,w,**I); g.sira((x0+D,z0+D),(x0+D,z1-D),.4,q*.74,y-1.7,q,**I); g.sira((x1-D,z1-D),(x1-D,z0+D),.4,q*.74,y-1.7,q,**I)
    R=min(w,D)*.45
    for i in range(nx+2):
        for z in(z0+D/2,z1-D/2): xx=x0+D+w*(i-.5); g.don(xx,z,[(R*1.05,y),(R*1.05,y+.7)],TAS,c,8); g.kub(xx,y+.7,z,R,R*.72,n=14,k=5)
    for i in range(nz):
        for x in(x0+D/2,x1-D/2): zz=z0+D+q*(i+.5); g.don(x,zz,[(R*1.05,y),(R*1.05,y+.7)],TAS,c,8); g.kub(x,y+.7,zz,R,R*.72,n=14,k=5)
    if fis: m=(z0+z1)/2; mx=(x0+x1)/2; g.don(mx,m,[(2.9,.2),(2.9,4.6),(3.3,4.8),(3.3,5.4)],TAS,MER,6); g.csira(mx,m,2.5,.5,1.9,3.6,6,m=DERIN,off=.06); g.kub(mx,5.4,m,2.9,2.1,n=12,k=5)
    g.kut((x0+x1)/2-3.6,(x0+x1)/2+3.6,0,y+4.2,z0-1.6,z0+2,TAS,c,KURSUN,GRI); g.kem((x0+x1)/2,.3,z0-1.6,-pi/2,3.6,8,DERIN,siv=1)
def sultanahmet(g):
    c=GRI; g.pol([(-39,-88),(40,-88),(40,38),(-39,38)],-9,.2,TAS,GRI,ZEMIN,GRI); g.kut(-27.5,27.5,0,20,-26.5,27,TAS,c,KURSUN,GRI,3); g.kut(-31.5,-27.5,0,9.5,-24,27,TAS,c,KURSUN,GRI); g.kut(27.5,31.5,0,9.5,-24,27,TAS,c,KURSUN,GRI)
    for y,h in((1.6,2.6),(5.6,2.6)): g.dsira(-31.5,31.5,-24,27,y,2.1,h,3.6,'24',m=DERIN if y>5 else CAM,siv=1)
    for y in(11.2,15.6): g.dsira(-27.5,27.5,-26.5,27,y,1.5,3,3.3,'234')
    for y in(2,7,12.5): g.sira((27.5,27),(-27.5,27),y,1.5,3,3.9)
    g.kut(-22.5,22.5,19,27.5,-22.5,22.5,TAS,c,KURSUN,GRI,2); g.dsira(-22.5,22.5,-22.5,22.5,21,1.3,2.6,3.1)
    for q in range(4):                                             # dört yarım kubbe, her birinin üç eksedrası
        a=q*pi/2; C,S=math.cos(a),math.sin(a); x,z=C*11.6,S*11.6; yarim(g,x,z,31,11.1,8.2,a,c,11,3.4)
        for d in(-.92,0,.92): xx,zz=x+math.cos(a+d)*9.6,z+math.sin(a+d)*9.6; yarim(g,xx,zz,25.6,4.9,3.9,a+d,c,5,2.8)
        X,Z=math.cos(a+pi/4)*20.3,math.sin(a+pi/4)*20.3; kose_kubbe(g,X*1.03,Z*1.03,27.3,4.3,3,c,10)
        X,Z=math.cos(a+pi/4)*21.4,math.sin(a+pi/4)*21.4; g.don(X*.99,Z*.99,[(2.6,27.5),(2.6,43.2),(2.9,43.2),(2.9,44)],TAS,c,8,d=pi/8); g.kub(X*.99,44,Z*.99,2.7,2.6,n=16,k=6); g.alem(X*.99,46.5,Z*.99,2)
        g.kut(*sorted((C*10.6-S*15,C*15.4+S*15)),27,38.4,*sorted((S*10.6-C*15,S*15.4+C*15)),TAS,c,KURSUN,GRI)
    g.don(0,0,[(16,27),(16,38.6),(13.8,39)],TAS,c,8,d=pi/8); kasnak(g,0,0,38.8,13.2,3.9,28,12.4,c,9.6,kn=56); g.alem(0,52.6,0,4.2)
    avlu(g,-32.5,33.5,-83,-28,c,7,6)
    for x,z in((-31.6,29),(29.6,28.6),(-31.6,-26),(29.6,-25)): minare(g,x,z,17,60.5,1.95,[30.5,38.5,46],c,11)
    for x,z in((32.6,-81.5),(-30.6,-82.5)): minare(g,x,z,13,50.5,1.75,[30,38],c,10)
def suleymaniye(g):
    c=KUM; g.pol([(-43,-84),(46,-84),(46,42),(-43,42)],-14,.2,TAS,GRI,ZEMIN,GRI); g.kut(-29.5,31.5,0,20.5,-29.5,30.5,TAS,c,KURSUN,GRI,3)
    for sx in(-1,1): x0,x1=sorted((1+sx*30.5,1+sx*35)); g.kut(x0,x1,0,8.5,-24,25,TAS,c,KURSUN,GRI); g.sira(*(((1+sx*35,-24),(1+sx*35,25))[::sx]),1,2.5,3,4,m=DERIN,siv=1); g.sira(*(((1+sx*35,-24),(1+sx*35,25))[::sx]),5,1.9,2.6,4,m=DERIN,siv=1)
    for y in(10.5,15.4): g.dsira(-29.5,31.5,-29.5,30.5,y,1.5,3.2,3.7,'234')
    g.sira((31.5,30.5),(-29.5,30.5),2,1.5,3,4.4)
    ox=1
    for sx in(-1,1):                                               # yanlarda beşer kubbe ve büyük kemer duvarı
        for i,r in enumerate((3.6,4.8,3.6,4.8,3.6)): z=(i-2)*11; g.don(ox+sx*23.3,z,[(r+.5,20.5),(r+.5,23),(r+.7,23),(r+.7,23.4)],TAS,c,12); g.csira(ox+sx*23.3,z,r+.5,20.9,.8,1.7,10); g.kub(ox+sx*23.3,23.4,z,r+.3,r*.86,n=18,k=6)
        g.kut(*sorted((ox+sx*13.5,ox+sx*16.8)),20,35.5,-14,14,TAS,c,KURSUN,GRI,2)
        a=0 if sx>0 else pi; [g.kem(ox+sx*16.8,y,(i-(n-1)/2)*3,a,1.5,3.1) for n,y in((7,22.5),(5,27),(3,31)) for i in range(n)]
    for sz in(-1,1):
        yarim(g,ox,sz*13.4,30.6,13,9.6,sz*pi/2,c,13,3.6)
        for sx in(-1,1): yarim(g,ox+sx*8.5,sz*22.4,25.4,6.2,4.8,sz*(pi/2-sx*.6),c,5,3)
        g.kut(ox-22,ox+22,19,24.5,*sorted((sz*13,sz*28)),TAS,c,KURSUN,GRI)
    for sx in(-1,1):
        for sz in(-1,1): g.don(ox+sx*15,sz*15,[(3,24),(3,41.5),(3.3,41.5),(3.3,42.2)],TAS,c,8,d=pi/8); g.kub(ox+sx*15,42.2,sz*15,3,2.6,n=16,k=6); g.alem(ox+sx*15,44.7,sz*15,2)
    g.don(ox,0,[(17.6,24),(17.6,37.6),(15,38)],TAS,c,8,d=pi/8); kasnak(g,ox,0,37.8,14.4,4,32,13.6,c,10.6,kn=64); g.alem(ox,52.6,0,4.4)
    avlu(g,-32.5,35.5,-80,-30.5,c,7,5,8.2)
    for x in(-33,36): minare(g,x,-33,19,73.5,2.15,[37,46,55],c,13); minare(g,x,-79.5,15,56,1.9,[34.5,42.5],c,11)
def galata(g):
    c=GRAN; g.don(0,0,[(11.5,-8),(11.5,.3),(8.7,.35)],TAS,c,32); g.don(0,0,[(8.5,.2),(8.35,14),(8.2,29),(8.15,42.2)],TAS,c,48)
    for y in(14,29): g.don(0,0,[(8.3,y),(8.65,y+.15),(8.65,y+.55),(8.2,y+.8)],TAS,c,48)
    for y,n,h in((6,4,2.2),(11,6,2),(18,8,2),(23.5,8,2),(32.5,8,2.2),(37.5,8,2.2)): g.csira(0,0,8.45-y*.007,y,1.05,h,n)
    g.don(0,0,[(8.15,42.2),(8.9,43),(8.9,43.4),(8.3,43.5),(8.3,49),(9.3,50),(9.7,50.3),(9.7,51.5,KORK,CELIK),(9.6,51.5),(9.6,50.35),(7.1,50.35)],TAS,c,48); g.csira(0,0,8.3,44.2,2.1,4.2,14)
    g.don(0,0,[(7.1,50.3),(7.1,54.4),(7.8,54.8),(7.8,55.2)],TAS,c,48); g.csira(0,0,7.1,50.6,1.75,3.3,14)
    g.don(0,0,[(7.9,55.1),(4.9,59.6),(2.2,63.4),(1.9,63.8),(1.5,64.2),(.12,66)],KURSUN,KOYU,24); g.alem(0,65.6,0,4); g.kem(0,.4,-8.5,-pi/2,1.7,3.4,DERIN)
def kizkulesi(g):
    c=MER; A=[(-12,-19),(16,-19),(25,-9),(25,8),(17,16),(-9,16),(-15,6),(-15,-10)]; g.pol(A,-6,1.7,TAS,GRI,ZEMIN,GRI); B=[(p[0]*1.05,p[1]*1.05) for p in A]; g.pol(B,-6,.6,TAS,GRI,TAS,GRI)
    g.kut(-6,14,1.6,7.2,-14,11,DUZ,c,ZEMIN,GRI); g.dsira(-6,14,-14,11,3.2,1.1,1.7,3.1); g.kut(-6.2,14.2,7.2,8.1,-14.2,11.2,TAS,GRI,ZEMIN,GRI); g.kut(4,13.4,7,11,-9.5,3.6,DUZ,c,False); g.cati(4,13.4,-9.5,3.6,11,2.6,KIREM,TUGLA,'z',.5,DUZ,c); g.dsira(4,13.4,-9.5,3.6,8.4,1,1.6,2.5)
    g.kut(-3.4,3.4,1.6,14.6,-3.4,3.4,TAS,MER,ZEMIN,GRI,2)
    for y in(5,9.4): g.dsira(-3.4,3.4,-3.4,3.4,y,1,1.8,3.2)
    g.kut(-4.1,4.1,14.6,15,-4.1,4.1,TAS,GRI,ZEMIN,GRI); g.kut(-4.1,4.1,15,16,-4.1,4.1,KORK,MER,False)
    g.don(0,0,[(2.7,15),(2.7,18.8),(3.5,19.1),(3.5,19.4)],DUZ,c,16); g.csira(0,0,2.7,15.6,1.1,2.4,8); g.kub(0,19.4,0,3.2,2.1,n=20,k=6)
    g.don(0,0,[(1.5,21),(1.5,23),(1.8,23.1),(1.8,23.3)],DUZ,c,12); g.csira(0,0,1.5,21.3,.7,1.4,6); g.kub(0,23.3,0,1.7,1.5,n=14,k=5); g.boru((0,24.7,0),(0,33,0),.09,DUZ,.05); g.ek([(0,30.4,0),(0,30.4,-3.6),(0,32.7,-3.6),(0,32.7,0)],[(1,0,0)],[(0,0),(3.6,0),(3.6,2.3),(0,2.3)],[0,1,2,0,2,3],DUZ,BAYRAK)
    for x,z in((-9,-8),(20,2),(18,-10)): g.boru((x,1.7,z),(x,6,z),.12,DUZ,.08); g.kut(x-.25,x+.25,6,6.6,z-.25,z+.25,CAM,GRI)
# ------------------------------------------------------------------ Ankara
def anitkabir(g):
    c=ANK
    for i in range(5): d=(4-i)*1.6; g.kut(-29.5-d,29.5+d,-8 if i==0 else i*.75-.8,i*.75+.0,-34.5-d,34.5+d,TAS,c,ZEMIN,c)
    for i in range(12): d=(11-i)*.75; g.kut(-17,17,-8 if i==0 else i*.27-.3,i*.27,-40.9-d,-34,DUZ,c,ZEMIN,c)
    y=3; g.kut(-18,18,y,y+17,-23.5,23.5,TAS,c,False,None,2); g.kut(-26.2,26.2,y+15.4,y+19.2,-31.2,31.2,BEZEME,c,ZEMIN,c); g.kut(-26.8,26.8,y+19.2,y+20.1,-31.8,31.8,DUZ,c,ZEMIN,c); g.kut(-18.5,18.5,y+20,y+25,-24,24,TAS,c,ZEMIN,GRI,4); g.kut(-19,19,y+25,y+25.7,-24.5,24.5,DUZ,c,ZEMIN,GRI)
    def s(x,z,r=.95): g.kut(x-r,x+r,y,y+15.5,z-r,z+r,DUZ,c,False)
    for i in range(8): [s(-23.8+6.8*i,z) for z in(-29.2,29.2)]
    for i in range(1,14): [s(x,-29.2+58.4*i/14) for x in(-24.2,24.2)]
    for i in(-1,0,1): g.kem(i*9,y,-23.5,-pi/2,5.6 if i==0 else 4,13 if i==0 else 11,CAM,GRI,yuv=0)
    for x0,x1 in((-15.6,-6.6),(6.6,15.6)): g.kut(x0,x1,y+2,y+13,-23.9,-23.5,BEZEME,c)
    g.sira((-18,-23.5),(-18,23.5),y+3,2.2,10,6.6,yuv=0); g.sira((18,23.5),(18,-23.5),y+3,2.2,10,6.6,yuv=0)
    g.pol([(-56,-190),(56,-190),(56,-43),(-56,-43)],-9,.15,TAS,c,ZEMIN,c)
    for b,h,P in IZ['anitkabir']:
        g.pol(P,0,8.4,TAS,c,ZEMIN,GRI); m=np.mean(P,0); Q=[tuple((np.array(p)-m)*1.02+m) for p in P]; g.pol(Q,8.4,9.8,BEZEME,c,ZEMIN,GRI); n=len(P); A=sum(a[0]*b[1]-b[0]*a[1] for a,b in zip(P,P[1:]+P[:1])); P2=P if A>0 else P[::-1]
        for a,b in zip(P2,P2[1:]+P2[:1]):
            if math.hypot(a[0]-b[0],a[1]-b[1])>14: g.sira(a,b,.3,2.9,7.2,4.4,m=DERIN,yuv=0)
    for x,z in((-49,-50),(49,-50),(-49,-182),(49,-182),(-14,-193),(14,-193)): g.kut(x-6,x+6,0,11.5,z-6,z+6,TAS,c,False); g.piramit([(x-6.8,z-6.8),(x+6.8,z-6.8),(x+6.8,z+6.8),(x-6.8,z+6.8)],11.5,5.4,KURSUN,GRI); g.dsira(x-6,x+6,z-6,z+6,.3,3,7,12,m=DERIN); g.boru((x,16.6,z),(x,19.4,z),.12,ALTIN)
    g.boru((0,0,-146),(0,33,-146),.28,DUZ,.12); g.ek([(0,28.4,-146),(0,28.4,-139.5),(0,32.6,-139.5),(0,32.6,-146)],[(1,0,0)],[(0,0),(6.5,0),(6.5,4.2),(0,4.2)],[0,1,2,0,2,3],DUZ,BAYRAK)
# ------------------------------------------------------------------ Mısır
def bir_piramit(g,x,z,r,h,k,uc=0,kap=None,dy=0):               # k basamak; kap: tepede kalan kaplamanın başladığı oran
    if dy:
        n=len(g.p); bir_piramit(g,x,z,r,h,k,uc,kap)
        for q in range(n,len(g.p)): g.p[q]=g.p[q]+V(0,dy,0)
        return
    rn=np.random.RandomState(int(r*10)); R=lambda t:r+(uc-r)*t
    if g.tam and k:
        for i in range(k):
            t0,t1=i/k,(i+1)/k
            if kap and t0>=kap: break
            q0,q1=R(t0)+rn.uniform(-.22,.12),R(t1); y0,y1=h*t0,h*t1; n=6 if q0>40 else 3; P=[(x+a*q0,z+b*q0) for a,b in((-1,-1),(1,-1),(1,1),(-1,1))]; u=0
            for a,b in zip(P,P[1:]+P[:1]): g.dort((a[0],y0-.2,a[1]),(b[0],y0-.2,b[1]),(b[0],y1,b[1]),(a[0],y1,a[1]),PIRA,uv=[(0,y0),(2*q0,y0),(2*q0,y1),(0,y1)],n=np.array((b[1]-a[1],0,a[0]-b[0])),toh=KUM)
            g.kapak(P,y1,PIRA,KUM)
        if not kap: return
        b0=kap
    else: b0=0
    ks=[(b0,min(kap or 1,1),0),(kap,1,.9)] if kap and not b0 else [(b0,1,.9 if kap else 0)]
    for t0,t1,e in ks:
        if t1<=t0: continue
        q0,q1=R(t0)+e,R(t1)+e*.6; y0,y1=h*t0,h*t1
        for a in range(4):
            C,S=round(math.cos(a*pi/2)),round(math.sin(a*pi/2)); f=lambda u,q,y:(x+C*q-S*u,y,z+S*q+C*u); m=DUZ if e else PIRA; g.dort(f(-q0,q0,y0),f(q0,q0,y0),f(q1,q1,y1),f(-q1,q1,y1),m,uv=[(-q0,y0),(q0,y0),(q1,y1),(-q1,y1)],n=np.array((C*h,r,S*h),float),toh=TRAV if e else KUM)
def piramit(g):
    bir_piramit(g,-165,208,115.2,138.5,96,5); bir_piramit(g,170,-146,107.7,136.4,92,.6,.78,10); bir_piramit(g,408.7,-533,52.3,61,44,2,None,11)
    for x,z,r,h in((-357,64,23.5,20),(-358,116,23.6,27),(-358,175,23.6,28),(368,-640,15.5,21),(408,-640,15.6,19),(452,-640,21,28)): bir_piramit(g,x,z,r,h,16,3,None,6 if z<0 else 0)
    X,Z=-478,-226; c=KUM; n0=len(g.p)                                          # Sfenks: doğuya bakar
    def lof(Q,n=14,m=PIRA): g.izgara([[(X+a,y+ry*math.sin(w)*(1 if math.sin(w)>0 else .4),Z+zz+rz*math.cos(w)) for w in(2*pi*i/n for i in range(n+1))] for a,y,zz,ry,rz in Q],[[(i*1.5,a) for i in range(n+1)] for a,*_ in Q],m,c)
    lof([(38,1,0,.1,.1),(37,2,0,6,6.5),(30,3,0,9,8.5),(10,3,0,9,7.6),(-8,3.5,0,9.6,7),(-14,4,0,9.2,6),(-17,4,0,7,4),(-18,4,0,.1,.1)]); [lof([(-12,1,s*5,.1,.1),(-13,1,s*5,3.4,2.2),(-30,1,s*5,3,2.1),(-33.5,1,s*5,2,1.7),(-34,1,s*5,.1,.1)],10) for s in(-1,1)]
    lof([(-7.5,14,0,.1,.1),(-8,14,0,5,4.9),(-11,14.4,0,6,5),(-14.4,14.2,0,5.6,3.4),(-15.8,14,0,4,2.5),(-16.1,14,0,.1,.1)],14); lof([(-6,9,0,.1,.1),(-6.5,9,0,5,4.4),(-14,9,0,5,3.6),(-14.6,9,0,.1,.1)],12)
    g.pol([(X-44,Z-22),(X+44,Z-22),(X+44,Z+22),(X-44,Z+22)],-7,-.2,PIRA,c,ZEMIN,KUM)
    for q in range(n0,len(g.p)): g.p[q]=g.p[q]+V(0,-38,0)
# ------------------------------------------------------------------ İtalya
def kolezyum(g):
    c=TRAV; A,B=94.2,78.; n=80; el=lambda t,d:((B-d)*math.sin(t),(A-d)*math.cos(t)); rn=np.random.RandomState(4)
    def goz(t0,t1,d,y0,y1,w,h,kal,sut=True,m=TAS,cc=c):              # bir kemer gözü: d kabuğun içerlekliği
        a=np.array(el(t0,d));b=np.array(el(t1,d)); L=np.linalg.norm(b-a); u=(b-a)/L; N=np.array([(b-a)[1],-(b-a)[0]])/L; N=N if N@a>0 else -N
        P=lambda s,y,i=0:(a[0]+u[0]*s-N[0]*i,y,a[1]+u[1]*s-N[1]*i); nn=np.array((N[0],0,N[1])); s0,s1=(L-w)/2,(L+w)/2; k=8 if g.tam else 4; r=w/2; ya=y0+h-r; K=[(L/2-r*math.cos(pi*i/k),ya+r*math.sin(pi*i/k)) for i in range(k+1)]
        for i,ne in((0,nn),(kal,-nn)) if g.tam else ((0,nn),):
            for p,q in((0,s0),(s1,L)): g.dort(P(p,y0,i),P(q,y0,i),P(q,y1,i),P(p,y1,i),m,uv=[(p,y0),(q,y0),(q,y1),(p,y1)],n=ne,toh=cc)
            Q=[];T=[];I=[]
            for j,(x,y) in enumerate(K): Q+=[P(x,y,i),P(x,y1,i)]; T+=[(x,y),(x,y1)]
            for j in range(k): I+=[(2*j,2*j+1,2*j+3),(2*j,2*j+3,2*j+2)]
            g.ek(Q,[ne],T,I,m,cc)
        for (x,y),(xx,yy) in zip([(s0,y0)]+K,K+[(s1,y0)]): g.dort(P(x,y),P(xx,yy),P(xx,yy,kal),P(x,y,kal),m,n=nn*0+np.array((u[0]*(L/2-(x+xx)/2),ya-(y+yy)/2+.01,u[1]*(L/2-(x+xx)/2))),toh=cc)
        if sut and g.tam: g.don(a[0]+N[0]*.1,a[1]+N[1]*.1,[(.62,y0),(.55,y1-1.6),(.8,y1-1.2),(.8,y1-.9)],DUZ,cc,8)
    def silme(t0,t1,d,y,h=.9,c2=.7):
        a,b=el(t0,d-c2),el(t1,d-c2); e,f=el(t1,d+2.6),el(t0,d+2.6); g.pol([a,b,e,f],y-h,y,DUZ,c)
    T=[2*pi*i/n for i in range(n+1)]; dis=[i for i in range(n) if 4<=i<35]    # ayakta kalan dış duvar: kuzey yarısı (31 göz)
    kat=[(0,10.5,4.2,7.05),(11.8,22.3,4.2,6.45),(23.6,33.9,4.2,6.4)]
    for i in dis:
        for y0,y1,w,h in kat: goz(T[i],T[i+1],0,y0,y1,w,h,2.7); silme(T[i],T[i+1],0,y1+1.3,1.3)
        a,b=el(T[i],0),el(T[i+1],0); e,f=el(T[i+1],2.4),el(T[i],2.4); g.pol([a,b,e,f],35.2,48,TAS,c,None,None,4); silme(T[i],T[i+1],0,48.6,.8)
        if i%2: m=(np.array(a)+b)/2; g.kem(m[0],40,m[1],math.atan2(m[1]/A**2,m[0]/B**2),1.5,2.2,DERIN,yuv=0)
        if g.tam: g.don(a[0],a[1],[(.55,35.2),(.5,47.2)],DUZ,c,6)
    for i,s in((3,1),(35,-1)):                                       # duvarın iki ucundaki tuğla destek
        for k in range(3): j=i-s*k; q=48-15*(k+1); g.pol([el(T[j],.2),el(T[j+1],.2),el(T[j+1],3),el(T[j],3)],0,max(q+7,9),DUZ,TUGLA)
    for i in range(n):                                               # iç halka: her yerde iki kat
        ic=i in dis; goz(T[i],T[i+1],7.5,0,10.8,3.9,6.6,2,not ic); goz(T[i],T[i+1],7.5,11.6,22,3.9,6.2,2,not ic); silme(T[i],T[i+1],7.5,11.6,.8,.4); silme(T[i],T[i+1],7.5,22.8+(0 if ic else rn.uniform(-.2,.6)),.8,.4)
    h=[(9.4,22.6),(16,22 ),(16.2,17.5),(25,13.5),(25.2,10.8),(36,7.6),(36.2,6.6),(46,5.2),(50.5,4.8)]; n2=n if g.tam else 40; P=[];Tt=[]   # oturma yerleri ve kalıntı duvarlar
    for d,y in h: r=np.random.RandomState(int(d*7)); P.append([(*(lambda e:(e[0],y,e[1]))(el(2*pi*(i%n2)/n2,d)),) for i in range(n2+1)]); Tt.append([(i*5.,d) for i in range(n2+1)])
    for a,b,ta,tb in zip(P,P[1:],Tt,Tt[1:]): g.izgara([a,b],[ta,tb],TAS,c)
    if g.tam:
        for i in range(n):
            if i%2: continue
            for d0,d1,y0,y1 in((9.5,16,22,23.6+rn.uniform(0,4)*(i in dis)),(16.3,25,13.4,17.4+rn.uniform(-1,.5)),(25.3,36,5.5,9.6+rn.uniform(-1.2,.6))):
                a,b=el(T[i],d0),el(T[i],d1); q=.5; tn=np.array([math.cos(T[i]),-math.sin(T[i])])*q; g.pol([tuple(np.array(a)-tn),tuple(np.array(a)+tn),tuple(np.array(b)+tn),tuple(np.array(b)-tn)],y0-3,y1,DUZ,TUGLA if i%4 else c)
    g.kapak([el(2*pi*i/n2,50.4)[::1] for i in range(n2)],.3,ZEMIN,KUM); g.don(0,0,[(1,-4.5)],DUZ,c)
    P=[[(el(2*pi*i/n2,50.4)[0],y,el(2*pi*i/n2,50.4)[1]) for i in range(n2+1)] for y in(.3,4.8)]; g.izgara(P,[[(i*3,y) for i in range(n2+1)] for y in(0,4.5)],TAS,TUGLA)
    for k in range(-5,6):                                            # arenanın altındaki koridor duvarları
        x=k*4.6; L=(A-52)*math.sqrt(max(0,1-(x/(B-50))**2)); g.kut(x-.55,x+.55,.2,3.9,-L,L-14 if L>20 else L,DUZ,TUGLA)
    a=[el(t,50.4) for t in np.linspace(-.72,.72,12)]; g.pol(a,4,4.7,DUZ,KUMT); g.don(0,0,[(1,0)],DUZ,c)
    Q=[[(x,y,z) for x,z in(el(2*pi*i/n2,d) for i in range(n2+1))] for d,y in((-5,-7),(-5,.12),(8,.12))]; [g.izgara([a,b],[[(i*7,0) for i in range(n2+1)],[(i*7,8) for i in range(n2+1)]],ZEMIN,GRI) for a,b in zip(Q,Q[1:])]
def pisa(g):
    c=MER; n0=len(g.p); g.don(0,0,[(10.2,-3),(10.2,.1),(9.6,.1)],TAS,c,32); st=len(g.p)
    def kat(y,h,r,dis,ns,ac=.72):
        g.don(0,0,[(r,y),(r,y+h)],TAS,c,40); g.don(0,0,[(dis+.15,y+h-.75),(dis+.35,y+h-.45),(dis+.35,y+h),(r,y+h)],DUZ,c,40); g.don(0,0,[(r,y),(dis+.25,y),(dis+.25,y+.35),(r,y+.35)][1:3],DUZ,c,40)
        w=2*pi*dis/ns
        if g.tam:
            for i in range(ns): a=2*pi*i/ns; g.don(math.cos(a)*dis,math.sin(a)*dis,[(.2,y+.35),(.17,y+h-2),(.32,y+h-1.7)],DUZ,c,6)
            for i in range(ns):                                      # sütunların üstündeki kemer şeridi
                a0=2*pi*i/ns; Q=[];T=[];I=[]; K=6
                for j in range(K+1): u=j/K; a=a0+2*pi/ns*u; yy=y+h-1.75+math.sin(pi*u)*.95; q=(math.cos(a)*(dis+.12),math.sin(a)*(dis+.12)); Q+=[(q[0],yy,q[1]),(q[0],y+h-.6,q[1])]; T+=[(u*w,yy-y),(u*w,h-.6)]
                for j in range(K): I+=[(2*j,2*j+1,2*j+3),(2*j,2*j+3,2*j+2)]
                g.ek(Q,[(math.cos(a0+pi/ns),0,math.sin(a0+pi/ns))],T,I,DUZ,c)
            g.csira(0,0,r,y+.3,1,2.6,8,m=DERIN)
        else: g.csira(0,0,dis,y+.35,w*.66,h-1.2,ns,m=DERIN,off=.02); g.don(0,0,[(dis-.05,y),(dis-.05,y+h)],DUZ,c,30)
    g.don(0,0,[(7.75,0),(7.75,10.4),(8.1,10.6),(8.1,11.2),(6.3,11.2)],TAS,c,40)
    for i in range(15):
        a=2*pi*i/15; g.don(math.cos(a)*7.8,math.sin(a)*7.8,[(.42,0),(.36,8),(.55,8.4)],DUZ,c,8)
    g.csira(0,0,7.75,1,2.5,9.1,15,a0=0,m=BEZEME,c=GRI)
    for i in range(6): kat(11.2+i*5.95,5.95,6.2,7.45,30)
    g.don(0,0,[(5,46.9),(5,54.3),(5.4,54.6),(5.4,55.4),(4.5,55.4),(4.5,54.8)],TAS,c,32); g.csira(0,0,5,47.6,1.7,5,8,m=DERIN); g.don(0,0,[(5.4,55.4),(5.4,56.3,KORK,CELIK)],DUZ,c,24)
    e=math.radians(3.97); s=(math.sin(pi),math.cos(pi)); sx,sz=0,-1                                   # güneye eğik; eksen ölçülerinde z kuzey
    for L in(g.p,g.n):
        for k in range(st,len(L)):
            q=L[k].copy(); y,z=q[:,1].copy(),q[:,2].copy(); q[:,1]=y*math.cos(e)+z*math.sin(e); q[:,2]=z*math.cos(e)-y*math.sin(e)
            if L is g.p: q[:,1]-=.0
            L[k]=q
    # katedral (x sol = batı) ve vaftizhane
    X=lambda E:-(E-2.6); Zk=37.4-6.4; W=lambda E0,E1,N0,N1,h:(*sorted((X(E0),X(E1))),0,h,N0-6.4,N1-6.4)
    def kol(E0,E1,N0,N1,h,ek,ca=4.5):
        a=W(E0,E1,N0,N1,h); g.kut(*a,TAS,c,False,None,2); g.cati(a[0],a[1],a[4],a[5],h,ca,KURSUN,GRI,ek,.4,BEZEME,c)
    kol(-119.5,-31,31.2,43.6,27,'x',6); a=W(-119.5,-31,21.4,53.4,15); g.kut(*a,TAS,c,KURSUN,GRI,2); kol(-69,-52,2.8,72,22,'z',5); a=W(-73.5,-47.5,6,69,13); g.kut(*a,TAS,c,KURSUN,GRI,2)
    a=W(-119.5,-31,21.4,53.4,15); [g.dsira(a[0],a[1],a[4],a[5],y,2,5.4,4.6,'134',m=BEZEME,c=GRI) for y in(1,8)]; q=X(-119.5)
    for j,(w,y) in enumerate(((30,8.6),(30,14),(11,18.4),(11,22.4))): [g.kem(q,y,Zk+(i-(int(w/2)-1)/2)*2,0,1.3,3.2,DERIN) for i in range(int(w/2))]
    [g.kem(q,.2,Zk+i*10,0,3.4,7,DERIN) for i in(-1,0,1)]; g.don(X(-31.5),Zk,[(6.4,0),(6.4,17),(6.7,17.4),(6.4,17.8),(0.2,24)],TAS,c,20)
    g.don(X(-60.5),Zk,[(9.2,26),(9.2,33),(9.6,33.3),(8.6,34)],TAS,c,24); g.csira(X(-60.5),Zk,9.2,27.5,1.1,4,16); g.kub(X(-60.5),33.8,Zk,8.7,11,KURSUN,GRI,24,8); g.alem(X(-60.5),44.6,Zk,3)
    bx,bz=X(-209),28-6.4; g.don(bx,bz,[(17.8,-3),(17.8,12),(18.3,12.4),(18.3,13),(17.4,13),(17.4,20),(17.9,20.4),(17.9,21),(16.6,21),(16.4,28)],TAS,c,48); g.csira(bx,bz,17.8,1.2,3.4,9.6,20,m=BEZEME,c=GRI); g.csira(bx,bz,17.4,13.6,1.4,4.6,60 if g.tam else 30,m=DERIN); g.csira(bx,bz,16.5,22.5,1.9,4,20); g.kub(bx,28,bz,16.4,18,KURSUN,TUGLA,40,10); g.don(bx,bz,[(4.2,44.4),(2.4,51),(2.7,51.2),(.2,53.6)],KURSUN,GRI,12)
    None
# ------------------------------------------------------------------ Hindistan
def tacmahal(g):
    c=BEYAZ; g.kut(-155,155,-9,.6,-68,62,TAS,KIZIL,ZEMIN,KIZIL); g.kut(-47.7,47.7,.5,6.3,-50.5,44.9,BEZEME,c,ZEMIN,MER,2); y=6.3; oz=-2.8; R=28.4; k=9.5
    P=[(-R+k,-R),(R-k,-R),(R,-R+k),(R,R-k),(R-k,R),(-R+k,R),(-R,R-k),(-R,-R+k)]; P=[(a,b+oz) for a,b in P]; g.pol(P,y,y+22.5,TAS,c,ZEMIN,c,3); g.pol([(a*1.006,(b-oz)*1.006+oz) for a,b in P],y+22.5,y+24,BEZEME,c,ZEMIN,c)
    for q in range(4):                                              # dört cephe: büyük kemer ve yanlarda iki katlı küçük kemerler
        a=q*pi/2; C,S=math.cos(a),math.sin(a); f=lambda u,d:(C*d-S*u,oz+S*d+C*u); w=9.6; A,B_=f(-w,R+.55),f(w,R+.55); E,F=f(w,R-3),f(-w,R-3); g.pol([A,B_,E,F],y,y+29.6,BEZEME,c); xx,zz=f(0,R+.55); g.kem(xx,y+.1,zz,a,12.6,21.2,DERIN,MER,siv=1,off=.12); g.kem(xx,y+.1,zz,a,4.4,9,CAM,siv=1,off=.2); g.kem(xx,y+11.6,zz,a,4,6,CAM,siv=1,off=.2)
        for u in(-w,w): xx,zz=f(u,R+.3); g.don(xx,zz,[(.62,y),(.55,y+31.4),(.9,y+31.6),(.1,y+34.6)],DUZ,c,8)
        for u in(-14.4,14.4):
            for yy in(.2,11.6): xx,zz=f(u,R); g.kem(xx,y+yy,zz,a,6,9.6,DERIN,MER,siv=1); g.kem(xx,y+yy,zz,a,2.6,5,CAM,siv=1,off=.18)
        b=a+pi/4; d=(R-k/2)*math.sqrt(2)
        for yy in(.2,11.6): g.kem(math.cos(b)*d,y+yy,oz+math.sin(b)*d,b,6.6,9.6,DERIN,MER,siv=1); g.kem(math.cos(b)*d,y+yy,oz+math.sin(b)*d,b,2.8,5,CAM,siv=1,off=.18)
        for e in(0,pi/2): m=(np.array(P[(2*q)%8])); 
        x0,z0=math.cos(b)*23.4,oz+math.sin(b)*23.4                  # köşe köşkleri
        g.don(x0,z0,[(5.4,y+24),(5.4,y+24.8),(5,y+24.8)],DUZ,c,8,d=pi/8)
        for i in range(8): t=b+pi/8+i*pi/4; g.don(x0+math.cos(t)*4.4,z0+math.sin(t)*4.4,[(.42,y+24.6),(.36,y+30)],DUZ,c,6)
        g.don(x0,z0,[(2.9,y+24.6),(2.9,y+30)],DERIN,MER,8); g.don(x0,z0,[(4.7,y+29.6),(4.7,y+31),(6,y+31.1),(4.6,y+31.9)],BEZEME,c,8,d=pi/8); sogan(g,x0,z0,y+31.9,4.3,6.6,c); g.alem(x0,y+38,z0,3)
    g.don(0,oz,[(14.6,y+23.5),(14.6,y+35.2),(15,y+35.4),(15,y+36.1),(14.2,y+36.3)],BEZEME,c,48); sogan(g,0,oz,y+36.2,14.2,22.6,c,56); g.don(0,oz,[(3,y+57.2),(3.6,y+58.2),(.6,y+60)],DUZ,c,20); g.alem(0,y+59,oz,9.5)
    for sx in(-1,1):
        for sz in(-1,1):
            x,z=sx*47.7,oz+sz*47.7; g.don(x,z,[(4.3,.5),(4.3,y),(2.9,y+.1)],DUZ,c,8,d=pi/8); r=2.85; Y0=y
            for yy in(y+11.3,y+22.4,y+33): g.don(x,z,[(r,Y0),(r*.93,yy-1.4),(r*1.45,yy-.3),(r*1.5,yy),(r*1.5,yy+.9,KORK,c),(r*1.42,yy+.9),(r*.86,yy)],TAS,c,20); Y0=yy; r*=.9
            [g.don(x+math.cos(i*pi/4)*1.75,z+math.sin(i*pi/4)*1.75,[(.2,Y0),(.18,Y0+3.4)],DUZ,c,5) for i in range(8)]; g.don(x,z,[(2,Y0+3.2),(2.7,Y0+3.5),(2,Y0+4)],DUZ,c,12); sogan(g,x,z,Y0+4,1.9,2.6,c,14); g.alem(x,Y0+6.4,z,1.8)
        X=sx*139                                                    # iki yandaki kırmızı taş yapılar
        g.kut(X-11.6,X+11.6,.5,14.8,-28,28,TAS,KIZIL,ZEMIN,KIZIL,2); i=-sx; a=0 if i>0 else pi; g.kut(*sorted((X+i*9,X+i*12.4)),.5,20,-8,8,BEZEME,KIZIL,ZEMIN,KIZIL)
        g.kem(X+i*12.4,.6,0,a,9.6,16,DERIN,KIZIL,siv=1); [g.kem(X+i*11.6,.6,z,a,8.4,11,DERIN,KIZIL,siv=1) for z in(-18.5,18.5)]
        for z,r in((0,6.6),(-18,5.4),(18,5.4)): g.don(X,z,[(r,14.7),(r,18.4),(r+.3,18.6)],BEZEME,KIZIL,24); sogan(g,X,z,18.6,r,r*1.45,c,28); g.alem(X,18.4+r*1.4,z,2.6)
        for z in(-28,28): [(g.don(xx,z,[(1.9,0),(1.9,17),(2.4,17.3),(2.4,17.8),(1.6,17.9),(1.5,20.4),(2.3,20.6),(1.6,21)],TAS,KIZIL,8),sogan(g,xx,z,21,1.6,2.2,c,12)) for xx in(X-11.6,X+11.6)]
def sogan(g,x,z,y,r,h,c,n=20):                                      # soğan kubbe
    pr=[(.97,0),(1.03,.08),(1.06,.17),(1.04,.28),(.96,.40),(.82,.53),(.63,.66),(.42,.78),(.22,.88),(.07,.95),(.0,1)]; n=g.N(n); P=[[(x+r*a*math.cos(w),y+h*b,z+r*a*math.sin(w)) for w in(2*pi*i/n for i in range(n+1))] for a,b in pr]; g.izgara(P,[[(2*pi*i/n*r,h*b) for i in range(n+1)] for a,b in pr],BEZEME if r>10 else DUZ,c)
# ------------------------------------------------------------------ New York, Dubai, Londra
def kisi(g,Q,n,m=BAKIR,c=0):                                          # heykel gövdesi: kesitler (y, x, z, rx, rz, kıvrım, kıvrım sayısı)
    n=g.N(n); P=[];T=[]
    for y,x,z,rx,rz,kv,kn in Q: P.append([(x+rx*math.cos(w)*(1+kv*math.sin(w*kn+y*.12)),y,z+rz*math.sin(w)*(1+kv*math.sin(w*kn+y*.12))) for w in(2*pi*i/n for i in range(n+1))]); T.append([(2*pi*i/n*rx,y) for i in range(n+1)])
    g.izgara(P,T,m,c)
def uzuv(g,Q,n=12,m=BAKIR,c=0):                                      # kol: (nokta, yarıçap) zinciri
    n=g.N(n); C=[V(*q[0]) for q in Q]; P=[];T=[]; L=0
    for i,(p,(_,r)) in enumerate(zip(C,Q)):
        f=C[min(i+1,len(C)-1)]-C[max(i-1,0)]; f/=np.linalg.norm(f); u=V(0,0,1) if abs(f[2])<.9 else V(0,1,0); x=np.cross(u,f); x/=np.linalg.norm(x); y=np.cross(f,x); P.append([p+(x*math.cos(w)+y*math.sin(w))*r for w in(2*pi*k/n for k in range(n+1))]); T.append([(k*r*.5,L) for k in range(n+1)]); L+=1
    g.izgara(P,T,m,c)
def ozgurluk(g):
    c=GRAN; P=IZ['ozgurluk'][0][2]; g.pol(P,-5,9.4,TAS,c,ZEMIN,BEYAZ,2); m=np.mean(P,0); g.pol([tuple((np.array(p)-m)*1.012+m) for p in P],9.4,10,DUZ,c,ZEMIN,BEYAZ)
    for i in range(6): r=20-i*.9; g.kut(-r,r,9.9+i*.7,10.6+i*.7,-r,r,DUZ,c,ZEMIN,c)
    for r0,r1,y0,y1 in((14,13.2,14,18),(13.2,9.6,18,20)): g.don(0,0,[(r0*1.414,y0),(r1*1.414,y1)],TAS,c,4,d=pi/4) if g.tam else g.kut(-r1,r1,y0,y1,-r1,r1,TAS,c)
    if not g.tam: pass
    def kes(r0,y0,r1,y1,m=TAS):
        for a in range(4): C,S=round(math.cos(a*pi/2)),round(math.sin(a*pi/2)); f=lambda u,q,y:(C*q-S*u,y,S*q+C*u); L=y1-y0; g.dort(f(-r0,r0,y0),f(r0,r0,y0),f(r1,r1,y1),f(-r1,r1,y1),m,uv=[(-r0,y0),(r0,y0),(r1,y1),(-r1,y1)],n=np.array((C*L,r0-r1,S*L),float),toh=c)
    kes(9.6,20,9,26); g.kut(-9.5,9.5,26,27,-9.5,9.5,DUZ,c); kes(8.7,27,7.7,39.6); g.kut(-8.4,8.4,39.6,41,-8.4,8.4,DUZ,c); kes(7.6,41,7.3,44.4); g.kut(-8.3,8.3,44.4,45.4,-8.3,8.3,DUZ,c); g.kut(-8.3,8.3,45.4,46.4,-8.3,8.3,KORK,c,False); kes(5.6,45,5.2,47)
    for a in range(4):
        q=a*pi/2; C,S=math.cos(q),math.sin(q)
        g.kem(C*8.25,29.4,S*8.25,q,8.2,8.6,DERIN,yuv=0,off=.25)
        for u in(-2.5,0,2.5) if g.tam else(): g.boru((C*8.6-S*u,29.4,S*8.6+C*u),(C*8.2-S*u,38,S*8.2+C*u),.5,TAS,.45)
        [g.kem(C*7.5-S*u,41.6,S*7.5+C*u,q,1.2,2,CAM,yuv=0,off=.12) for u in(-3.6,-1.2,1.2,3.6)]
    y=47; k=.05                                                      # heykel: 46 m. Öne bakar (+z); sağ kol (−x) meşaleyi kaldırır, sol kol (+x) levhayı tutar
    kisi(g,[(y,0,0,5.0,4.6,.02,9),(y+.8,0,0,5.1,4.7,k,13),(y+4,0,-.1,4.7,4.4,k*1.3,13),(y+9,.1,-.1,4.4,4.05,k*1.4,13),(y+14,.15,0,4.2,3.75,k*1.2,12),(y+18,.1,0,4.1,3.5,k,11),(y+21,0,.1,3.75,3.15,k*.9,10),(y+24,0,.2,3.7,3.1,k*.8,9),(y+26.5,0,.2,3.85,2.9,k*.6,8),(y+28.2,0,.1,3.4,2.4,k*.5,7),(y+29.4,0,0,2.1,1.7,.02,5),(y+30.2,0,.05,1.25,1.25,0,1),(y+31,0,.1,1.2,1.2,0,1)],48)
    kisi(g,[(y+23.5,1.9,.5,3.0,3.3,.09,9),(y+20,2.8,.9,2.7,3.2,.11,9),(y+15,3.4,.9,2.1,2.8,.13,8),(y+9,3.7,.5,1.4,2.2,.15,7),(y+5,3.8,.2,.5,1.2,.1,5)],24)             # sol kolun altından sarkan kumaş
    kisi(g,[(y+30.2,0,.3,.4,.4,0,1),(y+30.6,0,.45,1.15,1.35,0,1),(y+31.8,0,.35,1.55,1.85,0,1),(y+33.2,0,.2,1.7,1.95,0,1),(y+34.4,0,.05,1.6,1.8,0,1),(y+35.2,0,0,1.1,1.2,0,1),(y+35.6,0,0,.1,.1,0,1)],24); g.kut(-.22,.22,y+32.2,y+33.3,1.9,2.55,BAKIR,0); g.kut(-.5,.5,y+31.4,y+31.55,1.9,2.2,DUZ,KOYU) if g.tam else None
    for s in(-1,1): kisi(g,[(y+30.6,s*1.0,-.7,.8,1.1,.1,5),(y+33,s*1.45,-.5,.55,1.3,.1,5),(y+34.6,s*1.0,-.3,.5,1.1,.05,5)],12)
    g.don(0,.1,[(1.95,y+34),(2.25,y+34.1),(2.3,y+35),(2.05,y+35),(1.8,y+34.6)],BAKIR,0,24); g.csira(0,.1,2.27,y+34.25,.34,.5,9,.25,2.89,off=.03,yuv=0)
    for i in range(7): a=pi/2+(i-3)*.46; q=.42; d=V(math.cos(a)*math.cos(q),math.sin(q),math.sin(a)*math.cos(q)); d=V(math.cos(a),.62,math.sin(a)*.55); d/=np.linalg.norm(d); o=V(math.cos(a)*2.1,y+34.8,.1+math.sin(a)*2.1); g.boru(tuple(o),tuple(o+d*3.1),.24,BAKIR,.03,n=5)
    uzuv(g,[((-2.6,y+27.2,.1),2.0),((-3.9,y+28.7,.2),1.85),((-4.6,y+31.4,.3),1.5),((-4.8,y+34.6,.5),1.05),((-4.85,y+37.6,.7),.82),((-4.85,y+39.4,.8),.75),((-4.85,y+40.2,.85),.3)],16)
    kisi(g,[(y+27.5,-3.2,-.1,1.6,2.1,.09,7),(y+30,-4.5,-.1,1.75,2.0,.12,7),(y+31.8,-4.7,.1,1.6,1.7,.1,7)],16)
    x,z=-4.85,.85; g.don(x,z,[(.25,y+38.2),(.42,y+40),(.6,y+40.6),(1.5,y+41.4),(1.75,y+41.5),(1.75,y+42.3,KORK,BEYAZ),(.9,y+42.3),(.9,y+41.6)],BAKIR,0,14); g.don(x,z,[(.75,y+41.5),(1,y+42.8),(1.05,y+43.4),(.75,y+44.4),(.3,y+45.5),(.02,y+46.2)],ALTIN,1,12)
    uzuv(g,[((2.7,y+27,.1),1.7),((3.9,y+25,.3),1.6),((4.4,y+22.8,.9),1.35),((4.1,y+22.3,2.4),.95),((3.4,y+22.8,3.5),.62),((3.1,y+23.2,3.9),.3)],14)
    A=V(4.35,y+21.6,2.9); u=V(-.28,.9,.34); u/=np.linalg.norm(u); w=V(.42,-.2,.88); w/=np.linalg.norm(w); w-=u*(w@u); w/=np.linalg.norm(w); nn=np.cross(u,w); K=[A+w*a*2.05+u*b for a,b in((-1,0),(1,0),(1,7),(-1,7))]
    for sg in(-1,1): g.dort(*[p+nn*.3*sg for p in K],BAKIR,n=nn*sg)
    for a,b in zip(K,K[1:]+K[:1]): g.dort(a-nn*.3,b-nn*.3,b+nn*.3,a+nn*.3,BAKIR,n=(a+b)/2-sum(K)/4)
def empire(g):
    c=KUMT
    for b,h,P in IZ['empire']:
        if h>=320: continue
        g.pol(P,b if b>20 else 0,h,CEPHE,1,ZEMIN,GRI)
    g.pol([(-65,-28.5),(65,-28.5),(65,28.5),(-65,28.5)],-4,20,CEPHE,1,ZEMIN,GRI); g.kut(-20,20,310,320,-11.5,11.5,CEPHE,1,ZEMIN,GRI); g.kut(-14,14,320,326,-9,9,CEPHE,1,ZEMIN,GRI)
    g.don(0,0,[(6.6,326),(6.6,332),(5.4,333),(5.2,364),(5.9,364.4),(5.9,366),(5,367),(4.8,373),(3.6,378),(2.2,381)],CEPHE,2,16)
    for a in range(4): C,S=math.cos(a*pi/2+pi/4),math.sin(a*pi/2+pi/4); g.pol([(C*4-S*.5,S*4+C*.5),(C*8-S*.5,S*8+C*.5),(C*8+S*.5,S*8-C*.5),(C*4+S*.5,S*4-C*.5)],326,352,DUZ,CELIK)
    g.boru((0,380,0),(0,410,0),1.5,DUZ,1.0); g.boru((0,410,0),(0,443.2,0),.7,DUZ,.15)
    for y in(384,390,396,402): g.don(0,0,[(2.4,y),(2.4,y+1.4)],DUZ,CELIK,8)
def burj(g):
    for b,h,P in IZ['burj']:
        m=np.mean(P,0); g.pol(P,-6,h-6,CEPHE,3,ZEMIN,CELIK)
        if g.tam: g.pol([tuple((np.array(p)-m)*.965+m) for p in P],h-6.1,h-2,CEPHE,4,ZEMIN,CELIK)
    x,z=np.mean(IZ['burj'][-1][2],0); g.don(x,z,[(4.6,575),(4.6,700),(3.4,701),(3.4,752),(2.3,753),(2.3,790),(1.3,791),(1.1,812),(.25,828)],CEPHE,4,16)
def bigben(g):
    c=KUMT
    for b,h,P in IZ['bigben']:
        A=abs(sum(a[0]*q[1]-q[0]*a[1] for a,q in zip(P,P[1:]+P[:1])))/2; m=np.mean(P,0)
        if h<16: g.pol(P,-7,15.5,GOTIK,c,KURSUN,GRI,2); continue
        if abs(m[0]+.5)<10 and abs(m[1]-145)<11 or abs(m[0]-45.5)<14 and abs(m[1]+121)<14 or math.hypot(m[0]-5,m[1]+2)<6 and h>40 or A<14 or not g.tam and A<45: continue
        g.pol(P,max(b,0) or 0,min(h,25) if A>60 else h-3,GOTIK,c,ARDUVAZ,KOYU)
        if len(P)==4:
            L=[math.hypot(P[i][0]-P[(i+1)%4][0],P[i][1]-P[(i+1)%4][1]) for i in range(4)]; y=min(h,25) if A>60 else h-3
            if max(L)<1.7*min(L): g.piramit(P,y,max(3.5,min(L)*.8),ARDUVAZ,KOYU)
            else:                                                    # uzun kanatlara beşik çatı
                i=0 if L[0]<L[1] else 1; p=[V(q[0],y,q[1]) for q in P[i:]+P[:i]]; t=min(L)*.55; r0,r1=(p[0]+p[1])/2+V(0,t,0),(p[2]+p[3])/2+V(0,t,0)
                for a,b2,e,f in((p[1],p[2],r1,r0),(p[3],p[0],r0,r1)): n=np.cross(b2-a,f-a); n=n if n[1]>0 else -n; g.dort(a,b2,e,f,ARDUVAZ,n=n,toh=KOYU)
                for a,b2,e,s in((p[0],p[1],r0,r0-r1),(p[2],p[3],r1,r1-r0)): g.ek([a,b2,e],[s],[(0,0),(L[i],0),(L[i]/2,t)],[0,1,2],GOTIK,c)
    # Elizabeth Kulesi (Big Ben)
    X,Z=-.5,145.2; r=6.1; g.kut(X-r,X+r,-7,51,Z-r,Z+r,GOTIK,c,False,None,3)
    for sx in(-1,1):
        for sz in(-1,1): g.kut(X+sx*r-.8,X+sx*r+.8,-7,62.5,Z+sz*r-.8,Z+sz*r+.8,DUZ,c,False); g.piramit([(X+sx*r-.9,Z+sz*r-.9),(X+sx*r+.9,Z+sz*r-.9),(X+sx*r+.9,Z+sz*r+.9),(X+sx*r-.9,Z+sz*r+.9)],65,5,DUZ,c)
    for y in(9,17.5,26,34.5,43): g.kut(X-r-.35,X+r+.35,y,y+.6,Z-r-.35,Z+r+.35,DUZ,c)
    R=6.9; g.kut(X-R,X+R,50.4,62.6,Z-R,Z+R,BEZEME,KUMT,ZEMIN,GRI); g.kut(X-R-.5,X+R+.5,50.2,51,Z-R-.5,Z+R+.5,DUZ,c); g.kut(X-R-.5,X+R+.5,62,62.9,Z-R-.5,Z+R+.5,DUZ,ALTIN*0+c)
    for a in range(4):
        q=a*pi/2; C,S=math.cos(q),math.sin(q); n=40 if g.tam else 20; o=V(X+C*(R+.18),56.4,Z+S*(R+.18)); t=V(-S,0,C); g.ek([o]+[o+t*4*math.cos(2*pi*i/n)+V(0,4*math.sin(2*pi*i/n),0) for i in range(n)],[(C,0,S)],[(0,0)]+[(-math.cos(2*pi*i/n),math.sin(2*pi*i/n)) for i in range(n)],[(0,i+1,(i+1)%n+1) for i in range(n)],SAAT,0)
        [g.kem(X+C*5.6-S*u,65.5,Z+S*5.6+C*u,q,1.15,4,DERIN,siv=1) for u in(-4.2,-2.8,-1.4,0,1.4,2.8,4.2)]
    g.kut(X-6.4,X+6.4,62.8,65.4,Z-6.4,Z+6.4,GOTIK,c,ARDUVAZ,KOYU); g.kut(X-5.6,X+5.6,65,70,Z-5.6,Z+5.6,DUZ,c,False); s4=lambda r:[(X-r,Z-r),(X+r,Z-r),(X+r,Z+r),(X-r,Z+r)]
    def kes(r0,y0,r1,y1,m=ARDUVAZ,cc=KOYU):
        for a in range(4): C,S=round(math.cos(a*pi/2)),round(math.sin(a*pi/2)); f=lambda u,q,y:(X+C*q-S*u,y,Z+S*q+C*u); g.dort(f(-r0,r0,y0),f(r0,r0,y0),f(r1,r1,y1),f(-r1,r1,y1),m,uv=[(-r0,y0),(r0,y0),(r1,y1),(-r1,y1)],n=np.array((C*(y1-y0),r0-r1,S*(y1-y0)),float),toh=cc)
    kes(6.5,69.9,3.5,79); kes(3.7,79,3.7,79.5,ALTIN,0); kes(2.8,79.5,2.8,83.4,DUZ,c); [g.kem(X+math.cos(q*pi/2)*2.8,80,Z+math.sin(q*pi/2)*2.8,q*pi/2,3.6,3,DERIN,siv=1) for q in range(4)]; kes(3.4,83.4,.35,94.4); kes(3.5,83.2,3.5,83.6,ALTIN,0); g.alem(X,94,Z,4.6)
    # Victoria Kulesi
    X,Z=45.5,-121.; r=10.4; g.kut(X-r,X+r,-7,82,Z-r,Z+r,GOTIK,c,ZEMIN,GRI,3)
    for y,h in((20,17),(41,14),(58.5,16)): [g.kem(X+math.cos(q*pi/2)*r-math.sin(q*pi/2)*u,y,Z+math.sin(q*pi/2)*r+math.cos(q*pi/2)*u,q*pi/2,3.7,h,CAM,siv=1) for q in range(4) for u in(-5,0,5)]
    for y in(18,38.6,56.5,77): g.kut(X-r-.4,X+r+.4,y,y+.8,Z-r-.4,Z+r+.4,DUZ,c)
    for sx in(-1,1):
        for sz in(-1,1): g.don(X+sx*r,Z+sz*r,[(2.3,-7),(2.3,86),(2.7,86.3),(2.7,87.2),(2.1,87.4),(2,92),(.1,98.5)],GOTIK,c,8,d=pi/8)
    g.kut(X-r,X+r,82,83.6,Z-r,Z+r,KORK,c,False); kes(8.6,82,3,87); g.boru((X,86,Z),(X,120,Z),.3,DUZ,.15); g.kem(X+r,.2,Z,0,8,17,DERIN,siv=1); g.kem(X,.2,Z-r,-pi/2,8,17,DERIN,siv=1)
    X,Z=5,-2; g.don(X,Z,[(6.6,24),(6.6,45),(5.2,47),(4.2,58),(3.4,59),(3.2,68),(.3,91)],GOTIK,c,8,d=pi/8); g.csira(X,Z,6.1,30,2.2,12,8,siv=1,off=.02); g.alem(X,90,Z,3)
M={'ayasofya':ayasofya,'sultanahmet':sultanahmet,'suleymaniye':suleymaniye,'galata':galata,'kizkulesi':kizkulesi,'anitkabir':anitkabir,'piramit':piramit,'kolezyum':kolezyum,'pisa':pisa,'tacmahal':tacmahal,'ozgurluk':ozgurluk,'empire':empire,'burj':burj,'bigben':bigben}
def uret(ad):
    for ay in(2,0):
        g=Y(ay); M[ad](g); P,N,T,m,I=(np.concatenate(q) for q in(g.p,g.n,g.t,g.m,g.i)); boy=60 if ad!='piramit' else 90; ao=golge(P,N,I,m[:,0],boy,26 if ay>1 else 16)*.8+.2
        np.savez(O+f'{ad}_{ay}.npz',P=P,N=N,T=T,m=m,I=I,ao=ao); json.dump({'ust':round(float(P[:,1].max()),1),'R':round(float(np.hypot(P[:,0],P[:,2]).max()),1)},open(O+f'{ad}.json','w')); print(ad,ay,'ucgen',len(I),'kose',len(P),'ust',P[:,1].max().round(1),flush=True)
def paket():
    U=os.path.dirname(gemi.K)+'/u/'
    for a in(sys.argv[2].split(',') if len(sys.argv)>2 else M): yazbin(U+f'y_{a}.bin',[(a,json.load(open(O+a+'.json')),[dict(np.load(O+f'{a}_{y}.npz')) for y in(2,0)])])
if __name__=='__main__':
    os.makedirs(O,exist_ok=True)
    if sys.argv[1:2]==['paket']: paket()
    else: import bpy; [uret(a) for a in (sys.argv[1].split(',') if len(sys.argv)>1 else M)]
