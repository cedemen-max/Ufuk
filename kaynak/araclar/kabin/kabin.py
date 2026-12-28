"""CinAir yolcu kabini: Blender ile kendi tasarımımız, dışarıdan model ya da doku kullanılmaz.
Kullanım: ../../.bvenv/bin/python kabin.py dargovde|genisgovde [hizli]
Bir "bölme" (1,6 m: iki koltuk sırası, üç pencere, sol yarı) bir kez modellenip ışığı pişirilir; site onu kabin boyunca aynalayıp tekrarlar.
Doku 1 (baseColor): pencereden gelen gök ışığı. Doku 2 (emissive): kabin lambaları. Oyun ikisini saate göre karıştırır.
Eksen (l,u,f): l sol, u tabandan yukarı, f burna doğru; glTF: +x sol, +y yukarı, +z burun, taban y=0."""
import bpy, bmesh, math, json, os, sys, time, numpy as np, cv2, random
from PIL import Image, ImageDraw, ImageFont, ImageFilter
from mathutils import Vector
BURA=os.path.dirname(os.path.abspath(__file__)); KK=os.path.normpath(BURA+'/../..'); CIK=KK+'/modeller/kabin'
T={'dargovde':dict(R=1.9,uc=.77,kor=.27,kol=3,duvar='#e9e1d5',tavan='#f3eee6',koltuk='#6d655a',deri='#8a5c38',kabuk='#44413d',hali='#33373b',ahsap='#6b4226',
    goz=dict(k=[1.44,1.21,.53],c=[1.56,1.06,.74],d=[1.0,1.34,.44],kor=[0,1.60,-2.2])),
  'genisgovde':dict(tip='business',R=2.74,uc=.75,kx=.88,ic=3.05,poz=.56,puruz=.34,duvar='#e6ded2',tavan='#f2ebe0',koltuk='#8d8172',deri='#a8835c',kabuk='#a59a8a',hali='#4d453e',ahsap='#5e3b23',
    goz=dict(k=[2.12,1.18,.52],c=[2.38,1.06,.74],d=[1.21,1.42,.50],kor=[1.21,1.66,4.3,2.86])),
  'genisgovde_eko':dict(tip='ekonomi',R=2.74,uc=.75,kx=.88,ic=3.05,kay=-7,poz=.84,puruz=.34,duvar='#e6ded2',tavan='#f2ebe0',koltuk='#4c6663',deri='#86654b',kabuk='#555552',hali='#3a4246',ahsap='#6b4a30',
    goz=dict(k=[2.32,1.21,.53],c=[2.42,1.06,.74],d=[1.88,1.36,.44],kor=[1.315,1.62,-2.6])),
  'isjeti':dict(tip='salon',R=1.28,uc=.80,ic=1.62,kay=.62,poz=.62,puruz=.34,duvar='#e9e1d4',tavan='#f3ede3',deri='#cdb99a',kabuk='#b9a98f',hali='#a39581',ahsap='#5a3620',ortu='#5b2f2a',
    goz=dict(k=[.76,1.14,.62],c=[.90,1.04,.74],d=[.30,1.36,.22],kor=[.02,1.55,2.75,2.98,-2.6,2.8])),
  'dev':dict(tip='salon',tek=1,R=2.75,uc=.20,ic=3.75,kay=15,kat=3.02,poz=.62,puruz=.34,duvar='#e8dfd1',tavan='#f3ede3',deri='#b99d7a',kabuk='#b3a48d',hali='#6f6558',ahsap='#5a3620',ortu='#24483f',
    goz=dict(k=[2.12,1.14,.62],c=[2.27,1.04,.74],d=[1.45,1.42,.35],kor=[.10,1.62,2.35,3.04,-.55,2.5])),
  # dev uçağın alt katı: 3-4-3 ekonomi; iki uçta kapılı giriş ve üst kata çıkan merdiven. yol: boy, sol, basamak yüksekliği; cik: buraya varınca üst kata geçilir
  'dev_eko':dict(tip='ekonomi',yan3=1,merdiven=1,R=3.235,uc=.75,kx=1.375,ic=3.75,kay=22,ara=[-5,6],yakin=[0,1,2,5],poz=.80,puruz=.34,duvar='#e6ded2',tavan='#f2ebe0',koltuk='#59424c',deri='#a07a58',kabuk='#59544e',hali='#36383e',ahsap='#5a3620',
    goz=dict(k=[2.81,1.21,.53],c=[2.91,1.06,.74],d=[2.37,1.36,.44],kor=[1.315,1.62,2.4,0,-7,14.0],adim=3.6,yol=[[9.8,1.315,0],[10.8,0,0],[11.6,0,0],[14.0,0,1.60]],cik=13.7)),
  # business bölümleri: bz ve ust koltuk_b kullanır (sarmal kabuklu geniş koltuk). D bölme boyu, dolap bölmedeki dolap kapağı sayısı
  'dargovde_biz':dict(bz=1,D=2*1.6/3,dolap=1,R=1.9,uc=.77,kay=14,ara=[-2,4],poz=.80,puruz=.34,duvar='#e9e1d5',tavan='#f3eee6',koltuk='#4f6259',deri='#c2a47c',kabuk='#54493f',hali='#3b3833',ahsap='#6b4226',ortu='#a8522c',
    goz=dict(k=[1.36,1.22,.62],c=[1.54,1.06,.74],d=[.98,1.38,.50],kor=[0,1.60,-1.55,0,-1.8,3.9],adim=1.6)),
  'dev_biz':dict(tip='business',ust=1,R=2.75,uc=.20,ic=3.75,kay=0,kat=3.02,ara=[-6,7],poz=.62,puruz=.34,duvar='#e8dfd1',tavan='#f3ede3',koltuk='#c9bba3',deri='#41625f',kabuk='#bfb29c',hali='#4a4f52',ahsap='#83583a',ortu='#b5602c',
    goz=dict(k=[2.02,1.19,.60],c=[2.32,1.05,.74],d=[1.45,1.42,.46],kor=[1.21,1.62,-2.6,0,-9,10.4])),
  # süpersonik: dar ve uzun, iki yanda ikişer deri koltuk; pk pencere ölçeği, ara kabinin arka ve ön bölme numarası
  'supersonik':dict(tip='super',R=1.50,uc=.80,pk=.80,ara=[-7,12],ic=1.72,kay=-6.8,poz=.66,puruz=.34,duvar='#e4e4e2',tavan='#f1f1ee',koltuk='#d9d1c4',deri='#d9d1c4',kabuk='#232f40',hali='#27354a',ahsap='#1d2a3c',
    goz=dict(k=[.93,1.21,.53],c=[1.06,1.07,.74],d=[.55,1.36,.42],kor=[0,1.60,-5.4,0,-10.5,16.5])),
  # bölgesel turboprop: 2+2 kumaş koltuk, meşe ayrıntılar; koltuk pervane hizasında (kay)
  'turboprop':dict(tip='pervane',R=1.50,uc=.80,pk=.92,ara=[-7,4],ic=1.70,kay=6.4,poz=.80,puruz=.34,duvar='#ebe4d8',tavan='#f5f0e7',koltuk='#2f6b66',deri='#b98a5c',kabuk='#8b8478',hali='#5b534a',ahsap='#a9794a',
    goz=dict(k=[.93,1.21,.53],c=[1.05,1.07,.74],d=[.55,1.36,.42],kor=[0,1.60,-4.6,0,-10.5,5.6])),
  # helikopter: karşılıklı dört deri koltuk, önde açık kokpit; icy: gövde bu yükseklikten yukarıda gizlenmez (pervane)
  'helikopter':dict(tip='heli',R=1.0,uc=.72,ic=.86,icy=.98,kay=.5,poz=.62,puruz=.34,duvar='#e2dcd1',tavan='#f1ece2',deri='#8f5f42',kabuk='#3b3e41',hali='#4a4743',ahsap='#4a3022',
    goz=dict(k=[.56,1.17,-.50],c=[.70,1.08,-.36],d=[.16,1.30,-.66],kor=[0,1.29,-.80,0,-.80,1.05])),
  # deniz uçağı: ada havası; teak, hasır ve keten, iki yanda dörder tekli koltuk, önde açık kokpit
  'deniz':dict(tip='ada',R=1.0,uc=.72,ic=.90,kay=2.75,poz=.80,puruz=.34,duvar='#f0ece2',tavan='#f5f1e8',deri='#b98a5c',kabuk='#4a4f52',hali='#4a4743',ahsap='#96623a',
    goz=dict(k=[.58,1.17,-.86],c=[.72,1.07,-.70],d=[.22,1.32,-1.02],kor=[0,1.31,-2.55,0,-2.75,1.05])),
  # kargo: yük bölmesi; pu ve yuv lomboz yüksekliği ve yarıçapı, kor'un yanında adim (yürüme hızı) ve yol (boy, sol) yükün çevresinden dolaştırır
  'kargo':dict(tip='yuk',R=2.95,uc=1.75,ic=4.5,kay=7,kat=-.85,pu=1.55,pen=1.6,yuv=.24,ara=[-6,7],yakin=[-1,0,1,2,3,4,5,6],tekuc=1,poz=.62,puruz=.34,duvar='#b4bab2',tavan='#a3a79f',
    goz=dict(k=[2.50,1.62,.66],c=[2.66,1.59,.77],d=[1.70,1.68,.42],kor=[0,1.72,8.7,3.14159,-9.3,9.2],adim=5.5,yol=[[-9.4,.3],[-8.5,1.68],[5.5,1.68],[7.2,0]])),
  # küçük uçaklar: misafir arka koltukta. taban: kabin sıfırının uçaktaki yeri (yükseklik, boy); icz: gövdenin gizlendiği boy aralığı, burun ve kuyruk görünür kalır
  'egitim':dict(tip='egit',R=.78,uc=.72,ic=.80,taban=[-.80,.40],icz=[-.72,3.93],poz=.72,puruz=.34,duvar='#e8e4da',tavan='#f3f0e8',deri='#a8683f',kabuk='#3f454a',hali='#3a4148',ahsap='#7a4e2e',
    goz=dict(k=[.30,1.17,-.40],c=[.46,1.08,-.28],d=[.10,1.26,-.48],kor=[0,1.27,-.52,0,-.55,.55],adim=1.2)),
  # tandem: B ön uç, A arka uç, S pencere altı yüksekliği (arka, ön), H kaportanın tepesi, yay: kaporta yaylarının yeri
  'savas':dict(tip='tandem',R=.40,uc=.7,ic=.45,taban=[-.22,2.62],icz=[2.02,4.42],A=-.58,B=1.80,S=[.98,.70],H=[1.46,1.12],uca=.42,yay=[-.40,.70],on=.92,poz=.54,puruz=.34,duvar='#69727a',kabuk='#4c545b',deri='#6a6f6c',vurgu='#d9622b',hali='#24272a',
    goz=dict(k=[0,1.20,-.02],c=[0,1.17,.04],d=[-.05,1.24,-.10],kor=[0,1.29,-.12,0,-.16,.42],adim=.9,eg=-.16)),
  'planor':dict(tip='tandem',R=.37,uc=.6,ic=.42,taban=[-.64,1.42],icz=[.82,3.52],A=-.58,B=2.08,S=[.82,.62],H=[1.24,.90],uca=.40,yay=[-.46,.86],on=1.06,poz=.72,puruz=.34,duvar='#e6e4dc',kabuk='#d5d3ca',deri='#2f7f7a',vurgu='#ff7a1a',hali='#59615f',
    goz=dict(k=[0,1.03,-.02],c=[0,1.00,.04],d=[-.05,1.05,-.10],kor=[0,1.10,-.12,0,-.16,.52],adim=.9,eg=-.14)),
  'akrobasi':dict(tip='tandem',R=.33,uc=.7,ic=.40,taban=[-.38,-.44],icz=[-1.00,.42],A=-.54,B=.84,S=[.83,.85],H=None,uca=.86,yay=[],on=.52,poz=.34,puruz=.34,duvar='#7a5236',kabuk='#5f432b',deri='#8f5a36',vurgu='#e8402a',hali='#4a3626',
    goz=dict(k=[0,1.12,-.02],c=[.14,1.14,.08],d=[-.05,1.14,-.10],kor=[0,1.22,-.14,0,-.18,.12],adim=.7,eg=-.08))}
D=1.6; PEN=D/3; PU=1.02; KP=.8       # bölme boyu, pencere aralığı, pencere yüksekliği, koltuk aralığı
B=lambda p:(p[0],-p[2],p[1])
def lin(h): return [(int(h[i:i+2],16)/255)**2.2 for i in(1,3,5)]
MAT={}; NES=[]
def mat(ad,renk,doku=None,olc=1,kon=.12,isima=0,resim=None):
    if ad in MAT: return MAT[ad]
    m=bpy.data.materials.new(ad); m.use_nodes=True; n=m.node_tree; b=n.nodes['Principled BSDF']; c=lin(renk); b.inputs['Base Color'].default_value=(*c,1); b.inputs['Roughness'].default_value=.8; b.inputs['Specular IOR Level'].default_value=0
    N=lambda t,**k:[(lambda o:[setattr(o,a,v) for a,v in k.items()] and o or o)(n.nodes.new(t))][0]; L=n.links.new
    def ramp(f,a,z,p0=.3,p1=.7): r=N('ShaderNodeValToRGB'); e=r.color_ramp.elements; e[0].position=p0; e[1].position=p1; e[0].color=(*a,1); e[1].color=(*z,1); L(f,r.inputs['Fac']); return r.outputs['Color']
    if doku:
        tc=N('ShaderNodeTexCoord').outputs['Object']; mp=N('ShaderNodeMapping'); L(tc,mp.inputs['Vector']); k=lambda q:[min(1,x*q) for x in c]
        if doku=='kumas':   # dokuma: ince kareli iplik ve hafif leke
            w1=N('ShaderNodeTexNoise'); w1.inputs['Scale'].default_value=420*olc; w1.inputs['Detail'].default_value=1; L(tc,w1.inputs['Vector']); L(ramp(w1.outputs['Fac'],k(1-2.4*kon),k(1+2.4*kon),.35,.65),b.inputs['Base Color'])
        if doku=='deri':
            v=N('ShaderNodeTexVoronoi'); v.inputs['Scale'].default_value=260*olc; L(tc,v.inputs['Vector']); w=N('ShaderNodeTexNoise'); w.inputs['Scale'].default_value=7; w.inputs['Detail'].default_value=5; L(tc,w.inputs['Vector']); x=N('ShaderNodeMath',operation='MULTIPLY_ADD'); L(v.outputs['Distance'],x.inputs[0]); x.inputs[1].default_value=-.5; L(w.outputs['Fac'],x.inputs[2]); L(ramp(x.outputs[0],k(1-1.6*kon),k(1+1.4*kon),.0,.6),b.inputs['Base Color'])
        if doku[:5]=='ahsap':   # ahsapf: damar boyuna
            mp.inputs['Scale'].default_value=(9,.55,9) if doku=='ahsapf' else (9,9,.55); w=N('ShaderNodeTexNoise'); w.inputs['Scale'].default_value=2.2; w.inputs['Detail'].default_value=7; w.inputs['Distortion'].default_value=1.4; L(mp.outputs[0],w.inputs['Vector']); s=N('ShaderNodeTexNoise'); mp2=N('ShaderNodeMapping'); mp2.inputs['Scale'].default_value=(140,3,140) if doku=='ahsapf' else (140,140,3); L(tc,mp2.inputs['Vector']); L(mp2.outputs[0],s.inputs['Vector']); x=N('ShaderNodeMath',operation='MULTIPLY_ADD'); L(s.outputs['Fac'],x.inputs[0]); x.inputs[1].default_value=.35; L(w.outputs['Fac'],x.inputs[2]); L(ramp(x.outputs[0],k(.42),k(1.55),.45,.95),b.inputs['Base Color'])
        if doku=='hasir':   # örgü: iki tonlu ince dama, üstünde lif
            q=N('ShaderNodeTexChecker'); mp.inputs['Rotation'].default_value=(math.pi/4,math.pi/4,math.pi/4); q.inputs['Scale'].default_value=70*olc; L(mp.outputs[0],q.inputs['Vector']); q.inputs['Color1'].default_value=(*k(1.22),1); q.inputs['Color2'].default_value=(*k(.62),1); w=N('ShaderNodeTexNoise'); w.inputs['Scale'].default_value=9; L(tc,w.inputs['Vector']); x=N('ShaderNodeMix'); x.data_type='RGBA'; x.blend_type='MULTIPLY'; x.inputs['Factor'].default_value=1; L(q.outputs['Color'],x.inputs[6]); L(ramp(w.outputs['Fac'],(.78,.76,.72),(1.12,1.1,1.05)),x.inputs[7]); L(x.outputs[2],b.inputs['Base Color'])
        if doku=='sac':   # boyalı metal: hafif leke ve sürtünme izi
            w=N('ShaderNodeTexNoise'); w.inputs['Scale'].default_value=5*olc; w.inputs['Detail'].default_value=8; w.inputs['Roughness'].default_value=.68; L(tc,w.inputs['Vector']); L(ramp(w.outputs['Fac'],k(.88),k(1.08),.32,.68),b.inputs['Base Color'])
        if doku=='hali':
            w=N('ShaderNodeTexNoise'); w.inputs['Scale'].default_value=300; w.inputs['Detail'].default_value=2; L(tc,w.inputs['Vector']); L(ramp(w.outputs['Fac'],k(.55),k(1.5),.35,.65),b.inputs['Base Color'])
    if resim:
        im=bpy.data.images.load(resim); t=N('ShaderNodeTexImage'); t.image=im; u=N('ShaderNodeUVMap'); u.uv_map='resim'; L(u.outputs[0],t.inputs[0]); L(t.outputs['Color'],b.inputs['Base Color']); 
        if isima: L(t.outputs['Color'],b.inputs['Emission Color'])
    elif isima: b.inputs['Emission Color'].default_value=(*c,1)
    b.inputs['Emission Strength'].default_value=isima; m['isima']=isima; MAT[ad]=m; return m
def nes(V,F,m,yum=40,uv=None):
    me=bpy.data.meshes.new('n'); me.from_pydata([B(v) for v in V],[],[list(map(int,f)) for f in F]); me.update(); bm=bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-5); bm.to_mesh(me); bm.free()
    o=bpy.data.objects.new('n',me); bpy.context.collection.objects.link(o); me.materials.append(m); me.uv_layers.new(name='resim')
    if yum:
        for p in me.polygons: p.use_smooth=True
        me.set_sharp_from_angle(angle=math.radians(yum))
    NES.append(o); return o
def yama(P,m,ters=False,**k):   # (n,m,3) ızgara
    P=np.asarray(P,float); a,b=P.shape[:2]; F=[(i*b+j,i*b+j+1,(i+1)*b+j+1,(i+1)*b+j) for i in range(a-1) for j in range(b-1)]; return nes(P.reshape(-1,3),[f[::-1] for f in F] if ters else F,m,**k)
def yastik(w,h,d,r,n,m,f=None,yum=60,sil=()):   # yuvarlak köşeli kutu; f: köşe biçimlendirici (x,y,z yerel, -1..1 oranları)
    V=[];F=[];nx,ny,nz=n
    def eks(N,L):   # köşelerde sık, ortada seyrek bölme
        a=min(r/L*2,.98); return np.unique(np.r_[-1,-1+a,np.linspace(-1+a,1-a,max(2,N)),1-a,1].round(5)) if N>1 else np.array([-1,-1+a,1-a,1])
    X,Y,Z=eks(nx,w),eks(ny,h),eks(nz,d); hs=np.array([w,h,d])/2
    for ax in range(3):
        u,v=[(1,2),(2,0),(0,1)][ax]; A=[X,Y,Z]
        for s in(-1,1):
            if (ax,s) in sil: continue
            k=len(V); a,b=A[u],A[v]
            for q in a:
                for t in b: p=np.zeros(3); p[ax]=s; p[u]=q; p[v]=t; V.append(p)
            for i in range(len(a)-1):
                for j in range(len(b)-1): g=(k+i*len(b)+j,k+(i+1)*len(b)+j,k+(i+1)*len(b)+j+1,k+i*len(b)+j+1); F.append(g if s>0 else g[::-1])
    O=np.array(V); p=O*hs; c=np.clip(p,-(hs-r),hs-r); e=p-c; L=np.linalg.norm(e,axis=1,keepdims=True); p=c+e/np.maximum(L,1e-9)*np.minimum(L,r)*(L>0)
    # yüzeydeki noktalar r kadar dışarı itilir
    p=np.where(L>1e-9,c+e/np.maximum(L,1e-9)*r,p)
    if f: p=np.array([f(*q,*o) for q,o in zip(p,O)])
    return p,F
def koy(pF,m,yer,yum=60): p,F=pF; return nes(p+np.array(yer),F,m,yum)
def kutu(c,s,m,r=.006,f=None):
    if max(s)<.16 or r<.004:   # küçük parça: düz kutu
        V=[[x*s[0]/2,y*s[1]/2,z*s[2]/2] for x in(-1,1) for y in(-1,1) for z in(-1,1)]; V=[f(*v,*[2*a/b for a,b in zip(v,s)]) for v in V] if f else V; return nes(np.array(V)+np.array(c),[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)],m,30)
    return koy(yastik(*s,min(r,min(s)*.49),(1,1,1),m,f),m,c,50)
def boru(p0,p1,r,m,n=8):
    p0,p1=np.array(p0,float),np.array(p1,float); z=(p1-p0)/np.linalg.norm(p1-p0); x=np.cross(z,[.3,.9,.2]); x/=np.linalg.norm(x); y=np.cross(z,x); a=np.arange(n)*2*math.pi/n; C=np.cos(a)[:,None]*x+np.sin(a)[:,None]*y; V=np.r_[p0+C*r,p1+C*r]; return nes(V,[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)]+[tuple(range(n))[::-1],tuple(range(n,2*n))],m)
def levha(o,a,b,m):   # o sol üst, a sağa, b aşağı: resimli dörtgen
    o,a,b=map(np.array,(o,a,b)); x=nes([o,o+b,o+a+b,o+a],[(0,1,2,3)],m,0); u=x.data.uv_layers['resim'].data
    for l in x.data.loops: q=[(0,1),(0,0),(1,0),(1,1)][l.vertex_index]; u[l.index].uv=q
    return x
# ---------- resimler (hepsi burada çizilir) ----------
def yazi(px):
    for f in('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',):
        if os.path.exists(f): return ImageFont.truetype(f,px)
    return ImageFont.load_default(px)
def resimler():
    d='/tmp/kabin_r'; os.makedirs(d,exist_ok=True); W,H=512,300; Y,X=np.mgrid[0:H,0:W]
    g=np.stack([10+Y*.05,40+Y*.12,70+Y*.2],2).astype(np.uint8); i=Image.fromarray(g); q=ImageDraw.Draw(i)
    for k in range(9): q.line([(k*64,0),(k*64,H)],fill=(30,74,104)); q.line([(0,k*40),(W,k*40)],fill=(30,74,104))
    q.polygon([(0,190),(60,170),(130,196),(180,180),(230,215),(200,260),(110,300),(0,300)],fill=(52,92,70)); q.polygon([(300,60),(380,30),(512,44),(512,150),(430,170),(350,130)],fill=(52,92,70))
    P=[(95+t*330,225-t*140-math.sin(t*3.14)*55) for t in np.linspace(0,1,40)]; q.line(P,fill=(255,196,90),width=5); x,y=P[23]; q.polygon([(x+18,y-9),(x-12,y-10),(x-2,y+1),(x-8,y+17)],fill='white')
    q.rectangle((0,0,W,34),fill=(8,20,32)); [q.rounded_rectangle((14+k*70,10,70+k*70,24),5,fill=(60,100,126) if k else (255,196,90)) for k in range(3)]; i.save(d+'/ekran.png')
    t=Y[:,0]/H; g=np.stack([np.interp(t,[0,.45,.7],[38,232,255]),np.interp(t,[0,.45,.7],[58,150,206]),np.interp(t,[0,.45,.7],[104,112,150])],1); i=Image.fromarray(np.repeat(g[:,None],W,1).astype(np.uint8)); q=ImageDraw.Draw(i); q.ellipse((326,150,378,202),fill=(255,240,205)); rg=np.random.default_rng(4)   # ikinci ekran: gün batımında dağlar
    for k,(y0,c) in enumerate(((190,(150,96,104)),(222,(92,66,88)),(256,(40,40,62)))): x=np.linspace(0,W,60); y=y0+16*np.sin(x/61+k*2)+10*np.sin(x/23+k)+rg.uniform(-4,4,60); q.polygon([(0,H)]+list(zip(x,y))+[(W,H)],fill=c)
    i.save(d+'/ekran2.png')
    i=Image.new('RGB',(256,360),'#eef0ea'); q=ImageDraw.Draw(i); q.rectangle((0,0,256,70),fill='#14654a'); q.ellipse((108,15,148,55),fill='white'); [q.rounded_rectangle((22,92+k*64,234,142+k*64),6,outline='#14654a',width=3) for k in range(4)]; i.save(d+'/kart.png')
    i=Image.new('RGB',(512,128),'#d9d2c6'); q=ImageDraw.Draw(i); q.text((256,64),'CinAir',font=yazi(84),fill='#0f4f3a',anchor='mm'); i.save(d+'/ad.png')
    i=Image.new('RGB',(512,128),'#1d2a3c'); q=ImageDraw.Draw(i); q.text((256,64),'CinAir',font=yazi(84),fill='#d5dae0',anchor='mm'); i.save(d+'/ad2.png')
    i=Image.new('RGB',(512,128),'#b98a5c'); q=ImageDraw.Draw(i); q.text((256,64),'CinAir',font=yazi(84),fill='#5b3c20',anchor='mm'); i.save(d+'/ad3.png')
    i=Image.new('RGB',(W,H),'#0b1116'); q=ImageDraw.Draw(i); q.rectangle((70,14,442,286),fill=(46,116,176)); q.polygon([(70,150),(442,172),(442,286),(70,286)],fill=(120,82,48)); q.line([(70,150),(442,172)],fill='white',width=4)   # yapay ufuk, kendi çizimimiz
    [q.line([(256-(34 if k%2 else 62),160+k*24),(256+(34 if k%2 else 62),162+k*24)],fill='white',width=2) for k in(-4,-3,-2,-1,1,2,3,4)]; q.line([(186,162),(232,162),(244,176)],fill=(255,196,60),width=7); q.line([(326,162),(280,162),(268,176)],fill=(255,196,60),width=7)
    for x in(18,456): q.rectangle((x-8,14,x+46,286),fill=(22,32,40)); [q.line([(x+(34 if x<99 else -8),24+k*21),(x+46 if x<99 else x+4,24+k*21)],fill='white',width=2) for k in range(13)]; q.rectangle((x-8,138,x+46,170),fill=(0,0,0),outline='white',width=2); q.text((x+19,154),'128' if x<99 else '1500',font=yazi(20),fill=(120,240,150),anchor='mm')
    i.save(d+'/ufuk.png')
    # üçüncü ekran: 18 km'den dünyanın kavisi ve incecik hava tabakası
    r=np.hypot(X-300,(Y-1010)); h=r-800; c=np.zeros((H,W,3)); st=lambda x:np.interp(h,x[0],x[1]); c[...,0]=st(([-90,-8,0,4,16,46,110],[14,92,255,214,70,14,4])); c[...,1]=st(([-90,-8,0,4,16,46,110],[40,120,226,226,132,34,8])); c[...,2]=st(([-90,-8,0,4,16,46,110],[74,150,196,250,226,88,24]))
    c+=np.where(h<-4,1,0)[...,None]*(18*np.sin(X/37+Y/19)*np.sin(X/13-Y/29))[...,None]; i=Image.fromarray(np.clip(c,0,255).astype(np.uint8)); q=ImageDraw.Draw(i); [q.point((int(a),int(b)),fill=(200,210,230)) for a,b in zip(rg.uniform(0,W,70),rg.uniform(0,110,70))]; i.filter(ImageFilter.GaussianBlur(.6)).save(d+'/ekran3.png')
    return d
# ---------- parçalar ----------
def duvar_l(t,u): return math.sqrt(t['R']**2-(u-t['uc'])**2)
def pencere(t,f0,perde):
    m=mat('duvar',t['duvar'],'plastik'); c=mat('cerceve','#f4efe7','plastik'); N=48; a=np.linspace(0,2*math.pi,N,endpoint=False); se=lambda w,h,n:np.stack([np.sign(np.cos(a))*abs(np.cos(a))**(2/n)*w,np.sign(np.sin(a))*abs(np.sin(a))**(2/n)*h],1)
    U0,U1=.36,1.50; kare=np.stack([np.cos(a),np.sin(a)],1); kare/=np.maximum(abs(kare).max(1,keepdims=True),1e-9); hl=PEN/2; K=np.stack([kare[:,0]*hl,np.where(kare[:,1]>0,kare[:,1]*(U1-PU),kare[:,1]*(PU-U0))],1)
    # iç ağızdan duvara halkalar: (genişlik, yükseklik, üs, duvardan dışarı)
    pk=t.get('pk',1); H=[(.112,.166,3.2,.135),(.118,.172,3.2,.115),(.128,.186,3,.07),(.142,.205,2.9,.03),(.156,.223,2.8,.006),(.168,.238,2.8,-.004),(.182,.254,2.8,-.004),(.188,.260,2.8,.002)]; R=[]
    for w,h,n,dl in H: e=se(w*pk,h*pk,n); R.append([(duvar_l(t,PU+y)+dl,PU+y,f0+x) for x,y in e])
    son=se(.188*pk,.260*pk,2.8)
    for s in(.35,.7,1): e=son*(1-s)+K*s; R.append([(duvar_l(t,PU+y)+(.004 if s==1 else .002),PU+y,f0+x) for x,y in e])
    R=np.array(R); R=np.concatenate([R,R[:,:1]],1); yama(R[:8],c,yum=75,ters=True); yama(R[7:],m,yum=60,ters=True)
    # iç cam çerçevesi ve perde
    e=se(.120*pk,.174*pk,3.2); e2=se(.106*pk,.160*pk,3.2); yama(np.array([[(duvar_l(t,PU+y)+.118,PU+y,f0+x) for x,y in np.r_[q,q[:1]]] for q in(e2,e)]),mat('conta','#8d8a84'),yum=0,ters=True)
    if perde>0: y1=PU+.18; y0=y1-.36*perde; yama([[(duvar_l(t,PU)+.09,y,f0+x) for x in(-.135,.135)] for y in(y0,y1)],mat('perde','#d8cfc0','plastik'),ters=True,yum=0); kutu((duvar_l(t,PU)+.086,y0+.012,f0),(.008,.014,.09),c,.003)
def koltuk(t,l,f0,kose,ic,ekran=True):
    km=mat('koltuk',t['koltuk'],'kumas',kon=.16); dr=mat('deri',t['deri'],'deri'); kb=mat('kabuk',t['kabuk'],'plastik'); mt=mat('metal','#8f9294'); w=.445; eg=.21
    dik=lambda u:-(u-.42)*eg
    def otur(x,y,z,a,b,c): y+=.012*(1-a*a)*(1-c*c)*(b>0)-.016*max(0,(abs(a)-.75)/.25)*(b>0); y-=.03*max(0,c-.4)**1.5*(b>0); return(x,y,z)
    koy(yastik(w,.13,.47,.042,(5,1,5),km,otur,sil=((2,-1),)),km,(l,.415,f0+.255)); 
    def sirt(x,y,z,a,b,c):   # dik yastık: bel çıkıntısı, yanlarda kanat
        z+=(.018*math.exp(-((b+.45)/.35)**2)-.012*(1-a*a)+.022*abs(a)**3)*(c>0); u=.78+y; return(x*(1-.05*max(0,b)),y,z+dik(u))
    koy(yastik(w-.012,.62,.075,.034,(5,6,1),km,sirt,sil=((2,-1),(1,-1))),km,(l,.78,f0+.015))
    for sx in(-.075,.075): # dikiş olukları
        pass
    def bas(x,y,z,a,b,c): z+=(.045*abs(a)**2.6+.012*(b<0)*(1-a*a))*(1 if c>0 else .6); return(x*(1-.10*abs(b)**3),y,z+dik(1.13+y))
    koy(yastik(.40,.21,.07,.032,(6,3,1),dr,bas,sil=((2,-1),)),dr,(l,1.135,f0+.045))
    def bant(x,y,z,a,b,c): return(x,y,z+dik(.92+y)+.026*abs(a)**3)
    koy(yastik(w-.02,.022,.02,.006,(5,1,1),dr,bant,sil=((2,-1),)),dr,(l,.92,f0+.045))
    def arka(x,y,z,a,b,c): u=.80+y; return(x*(1-.10*max(0,b)**4),y,z+dik(u)-.012*(1-a*a)*(c<0))
    koy(yastik(w+.006,.90,.03,.014,(4,5,1),kb,arka,sil=((2,1),)),kb,(l,.80,f0-.042))
    n=np.array([0,eg,1])/math.hypot(1,eg); asagi=np.array([0,-1,eg])/math.hypot(1,eg); P=lambda u,dx,ge:np.array([l+dx,u,f0-.042+dik(u)-.017-ge])
    if ekran: kutu(P(1.015,0,.010),(.262,.172,.014),mat('ekcer','#111214'),.008,lambda x,y,z,a,b,c:(x,y,z-y*eg))
    else: kutu(P(1.09,0,.006),(.30,.16,.012),dr,.005,lambda x,y,z,a,b,c:(x,y,z-y*eg)); [kutu(P(1.09+q,0,.0125),(.27,.004,.002),mat('dikis2','#7c5a36'),.001) for q in(-.066,.066)]
    if ekran: levha(P(1.094,.119,.019),(-.238,0,0),asagi*.158,mat('ekran','#ffffff',resim=RES+'/ekran.png',isima=1.1))
    kutu(P(.76,0,.012),(.39,.26,.016),mat('tepsi','#77716a','plastik'),.012,lambda x,y,z,a,b,c:(x,y,z-y*eg)); kutu(P(.905,0,.018),(.05,.018,.014),mt,.004)
    kutu(P(.49,0,.016),(.38,.20,.02),mat('cep','#2f2c29','kumas'),.01,lambda x,y,z,a,b,c:(x,y,z-y*eg-.014*(1-a*a)*(b>.5))); levha(P(.655,.075+ic*.02,.004),(-.15,0,0),asagi*.12,mat('kart','#ffffff',resim=RES+'/kart.png'))
    for s in(-1,1): boru((l+s*.05,.345,f0+.08),(l+s*.05,.345,f0+.42),.011,mt,6)
    # kemer
    kc=mat('kemer','#23262a'); yama([[(l+x,.498+.010*(1-(x/.2)**2),f0+.20+.05*math.cos(x*8)+d) for d in(-.024,.024)] for x in np.linspace(-.2,.2,9)],kc,yum=80); kutu((l+.02,.513,f0+.255),(.052,.010,.05),mat('toka','#c6c9cb'),.004)
def kolluk(t,l,f0):
    m=mat('kol','#3a3733','deri'); kb=mat('kabuk',t['kabuk'],'plastik'); koy(yastik(.048,.036,.40,.016,(1,1,3),m,lambda x,y,z,a,b,c:(x,y-.012*max(0,c)**3,z)),m,(l,.655,f0+.17)); kutu((l,.50,f0+.05),(.03,.28,.09),kb,.012)
def ayak(t,f0,A=(.52,1.52),l0=.30,l1=1.78):
    mt=mat('metal','#8f9294')
    for l in A: boru((l,.34,f0+.40),(l,.02,f0+.46),.016,mt); boru((l,.34,f0+.10),(l,.02,f0-.02),.016,mt); kutu((l,.012,f0+.2),(.05,.02,.56),mt,.005)
    for f in(.10,.40): boru((l0,.34,f0+f),(l1,.34,f0+f),.017,mt)
def yan(t):   # pencereler, alt panel, tavan dolabı ve ışık oluğu
    x=t.get('kx',0); ob=mat('dolap','#efe9df','plastik'); z=lambda n:np.linspace(0,D,n)
    for i in range(round(D/PEN)): pencere(t,PEN*(i+.5),0)
    yama([[(duvar_l(t,u)-.012*(u<.35),u,f) for u in(.0,.03,.10,.20,.33)] for f in z(3)],mat('alt','#8b8377','kumas',olc=.6),ters=True); yama([[(duvar_l(t,.345)-dl,u,f) for dl,u in((.012,.33),(.022,.338),(.022,.352),(-.004,.362))] for f in z(2)],mat('metal','#8f9294'),ters=True)
    for i in range(6): kutu((duvar_l(t,.12)-.012,.12,.2+i*.055),(.006,.09,.018),mat('izgara','#4a463f'),.002)
    # tavan dolabı: alt panel, kapak (hafif kavisli), üst oluk
    alt=[(duvar_l(t,1.50)+.004,1.50),(1.72+x,1.535),(1.66+x,1.565),(1.60+x,1.575),(1.20+x,1.595),(1.13+x,1.60)]; yama([[(l,u,f) for l,u in alt] for f in z(3)],ob,ters=True,yum=50)
    kap=[(1.13,1.60),(1.09,1.603),(1.045,1.62),(1.005,1.655),(.965,1.72),(.935,1.80),(.92,1.88),(.918,1.945),(.93,1.975),(.955,1.985)]
    for a in range(round(D/KP)): yama([[(l+x,u,f) for l,u in kap] for f in (a*KP+.003,a*KP+KP/2,a*KP+KP-.003)],ob,ters=True,yum=50); yama([[(l+x+.006,u+.002,f) for l,u in kap] for f in(a*KP-.02,a*KP+.02)],mat('aralik','#55504a'),ters=True); kutu((.968+x,1.705,a*KP+KP/2),(.02,.03,.14),mat('metal','#8f9294'),.007); levha((1.0+x,1.665,a*KP+.14),(0,0,-.10),(.028,-.032,0),mat('no','#d8d2c8'))
    yama([[(l+x,u,f) for l,u in((.955,1.985),(1.02,1.99),(1.05,2.02),(1.05,2.055),(1.0,2.07))] for f in z(2)],mat('oluk','#f5efe6'),ters=True); yama([[(l+x,u,f) for l,u in((1.035,1.992),(.975,1.9875))] for f in z(2)],mat('led','#ffd9a8',isima=3.2),yum=0)
def bolme(t):
    if t.get('tip')=='business': return bolme_b(t)
    if t.get('tip')=='ekonomi': return bolme_e(t)
    if t.get('tip')=='super': return bolme_h(t)
    if t.get('tip')=='pervane': return bolme_p(t)
    dv=mat('duvar',t['duvar'],'plastik'); tv=mat('tavan',t['tavan'],'plastik'); ob=mat('dolap','#efe9df','plastik'); z=lambda n:np.linspace(0,D,n)
    yan(t)
    # taban, süpürgelik, alt panel
    yama([[(l,0,f) for l in(0,.05,.21,.235,.26,1.2,1.74)] for f in z(3)],mat('hali',t['hali'],'hali'),yum=0,ters=True)
    yama([[(l,.0025,f) for l in(.232,.244)] for f in z(2)],mat('serit','#c39a55'),ters=True,yum=0)
    tav=[(1.0,2.07),(.94,2.062),(.90,2.07),(.80,2.10),(.62,2.128),(.42,2.142),(.40,2.150),(.2,2.155),(0,2.157)]; yama([[(l,u,f) for l,u in tav] for f in z(3)],tv,ters=True,yum=50)
    yama([[(l,2.1525-.006,f) for l in(.13,0)] for f in(.35,D-.35)],mat('tavisik','#fff0dc',isima=2.2),ters=True,yum=0)
    # yolcu servis paneli
    for a in range(round(D/KP)):
        f=a*KP+.52; psu=mat('psu','#cfc8bc','plastik'); kutu((1.40,1.578,f),(.36,.012,.22),psu,.005)
        for k in range(3-t.get('bz',0)): l=1.28+k*.12; boru((l,1.572,f+.05),(l,1.560,f+.05),.019,mat('ekcer','#111214'),14); boru((l,1.561,f+.05),(l,1.5595,f+.05),.013,mat('oku','#fff1da',isima=2.6),14); boru((l,1.572,f-.045),(l,1.553,f-.045),.022,mat('metal','#8f9294'),14); boru((l,1.554,f-.045),(l,1.5515,f-.045),.012,mat('ekcer','#111214'),12)
    if 'bz' in t: return sira_b(t)
    for a in range(round(D/KP)):
        f0=a*KP+.22; ayak(t,f0)
        for k in range(3): koltuk(t,.543+k*.495,f0,k,a)
        for k in range(4): kolluk(t,.295+k*.495,f0)
def uc(t):   # kabin sonu: ahşap bölme, geçit ve kapı; f=0 kabin tarafı, f>0 dışarı doğru. İki yan birden
    if 'merdiven' in t: return uc_m(t)
    if t.get('tip')=='super': return uc_h(t)
    if t.get('tip')=='pervane': return uc_p(t)
    if 'tip' in t: return uc_b(t)
    ah=mat('ahsap',t['ahsap'],'ahsap'); mt=mat('piring','#b98f52'); ob=mat('dolap','#efe9df','plastik'); dv=mat('duvar',t['duvar'],'plastik'); A=.36; P=[(A,0)]+[(duvar_l(t,u)+.02,u) for u in np.linspace(0,2.35,11)]+[(A,2.35)]
    for s in(1,-1):
        V=[(s*l,u,0) for l,u in P]; nes(V+[(s*A,2.10,0),(-s*A,2.10,0),(-s*A,2.35,0),(s*A,2.35,0)],[range(len(V))[::-1] if s>0 else range(len(V))]+([(13,14,15,16)] if s>0 else []),ah,0)
        kutu((s*A,1.03,.02),(.035,2.06,.07),mt,.006); kutu((s*1.09,.36,-.012),(1.30,.03,.018),mt,.004); kutu((s*1.09,1.50,-.012),(1.22,.018,.016),mt,.004)
        yama([[(s*A,u,f) for u in(0,1.03,2.2)] for f in(.03,.6,1.25)],dv,ters=s>0,yum=0)
        # deri kaplı orta pano ve aplik
        koy(yastik(1.02,.92,.03,.014,(4,4,1),0,lambda x,y,z,a,b,c:(x,y,z)),mat('deri2','#c7b79d','deri'),(s*1.08,.93,-.012)); 
        for k in range(1,4): kutu((s*(1.08-.51+k*.255),.93,-.028),(.006,.90,.004),mat('dikis','#8c7c63'),.001)
        boru((s*1.60,1.66,-.03),(s*1.60,1.78,-.03),.028,mat('aplik','#ffe2b8',isima=2.4),16); boru((s*1.60,1.64,-.03),(s*1.60,1.66,-.03),.032,mt,16)
    levha((.98+.32,1.18+.09,-.0295),(-.44,0,0),(0,-.11,0),mat('ad','#ffffff',resim=RES+'/ad.png')); kutu((-1.08,1.0,-.036),(.78,.46,.022),mat('ekcer','#111214'),.01); levha((-1.08+.37,1.215,-.049),(-.74,0,0),(0,-.43,0),mat('ekran','#ffffff',resim=RES+'/ekran.png',isima=1.1))
    yama([[(l,0,f) for l in(-A,0,A)] for f in(0,.6,1.25)],mat('hali',t['hali'],'hali'),ters=True,yum=0); yama([[(l,2.12,f) for l in(-A,0,A)] for f in(0,.6,1.25)],mat('tavan',t['tavan'],'plastik'),yum=0); yama([[(l,u,1.25) for l in(-A,0,A)] for u in(0,1,2.2)],dv,ters=True,yum=0)
    kutu((0,1.0,1.235),(.60,1.98,.03),mat('kapi','#b9b3a8','plastik'),.012); kutu((-.22,1.02,1.205),(.10,.03,.03),mt,.008); kutu((0,1.62,1.217),(.16,.10,.008),mat('ekcer','#111214'),.004); yama([[(l,2.11,f) for l in(-.12,.12)] for f in(.35,.95)],mat('tavisik','#fff0dc',isima=2.2),yum=0)
# ---------- business kabini: ortada iki, cam kenarında bir süit; iki koridor ----------
def yz(P,m,n,**k):   # ızgara; yüzü n yönüne çevrilir
    P=np.asarray(P,float); v=np.cross(P[0,-1]-P[0,0],P[-1,0]-P[0,0]); return yama(P,m,ters=float(np.dot(v,n))<0,**k)
def perdeduvar(P,U,kal,ic,dis,ust):   # plandaki (l,f) yolu boyunca ince duvar; U üst kenar yüksekliği
    P=np.array(P,float); g=np.gradient(P,axis=0); g/=np.linalg.norm(g,axis=1,keepdims=True); n=np.stack([g[:,1],-g[:,0]],1)*kal/2; U=np.broadcast_to(U,len(P)); h=(0,.12,.13,.6,1)
    for s,m in((1,ic),(-1,dis)): Q=P+n*s; yama([[(a,u*q,b) for q in h] for (a,b),u in zip(Q,U)],m,ters=s<0,yum=50)
    k=1.12; yz([[(a+c*k*s,u+dy,b+e*k*s) for s,dy in((-1,-.014),(-1,.004),(1,.004),(1,-.014))] for (a,b),(c,e),u in zip(P,n,U)],ust,(0,1,0),yum=30)
    for i in(0,-1): (a,b),(c,e)=P[i],n[i]*1.12; kutu((a,U[i]/2,b),(max(abs(c)*2,.012),U[i]+.006,max(abs(e)*2,.012)),ust,.002)
def yol(a,b,s,f1):   # b duvardaki uç, a koridor kenarı; arka duvar, yuvarlak köşe, koridor duvarı
    r=.17; k=[(a+s*(r-r*math.sin(q)),r-r*math.cos(q)) for q in np.linspace(0,math.pi/2,7)]; return [(b,0),((a+b)/2,0)]+k+[(a,.5),(a,.78),(a,f1)]
def suit(t,a,b,s,yatak):   # a koridor kenarı, b duvar ya da orta çizgi, s koridordan içeri yön
    kb=mat('kilif',t['kabuk'],'plastik'); ah=mat('ahsap',t['ahsap'],'ahsap'); pr=mat('piring','#94703c'); dr=mat('deri',t['deri'],'deri'); km=mat('koltuk',t['koltuk'],'kumas',kon=.16); ek=mat('ekcer','#111214'); mt=mat('metal','#8f9294')
    Y=yol(a,b,s,1.0); perdeduvar(Y,[1.24]*(len(Y)-3)+[1.24,1.19,1.10],.045,kb,kb,ah)
    kon=a+s*.145; g=.60; l=kon+s*(.115+.02+g/2)   # konsol ve oturma ekseni
    # koridor yüzünde ahşap kuşak ve numara
    kutu((a-s*.027,.30,.60),(.010,.46,.76),ah,.004); kutu((a-s*.034,.545,.60),(.008,.012,.76),pr,.002); levha((a-s*.0245,1.03,.36+(.05 if s>0 else -.05)),(0,0,-.10 if s>0 else .10),(0,-.05,0),mat('no','#d8d2c8'))
    # arka duvarın arkası: arkadaki yolcunun ekranı, rafı ve puf'u
    w=.92 if not yatak else .74; o=(a+s*.52) if not yatak else a+s*.47
    kutu((o,.985,-.030),(.64,.375,.018),ek,.008); levha((o+.30,1.155,-.0405),(-.60,0,0),(0,-.34,0),mat('ekran2','#ffffff',resim=RES+'/ekran2.png',isima=1.) if yatak else mat('ekran','#ffffff',resim=RES+'/ekran.png',isima=1.)); kutu((o,.735,-.085),(w,.026,.13),ah,.008); kutu((o,.718,-.150),(w,.010,.008),pr,.002)
    yz([[(x,u,-.026) for x in np.linspace(o-w/2,o+w/2,2)] for u in(.0,.72)],ah,(0,0,-1),yum=0)
    # ön yüz: deri başlık panosu ve okuma lambası
    for k in(-1,0,1): koy(yastik(.215,.36,.035,.015,(2,3,1),0,sil=((2,-1),)),dr,(l+k*.217,1.0,.036))
    kutu((l-s*.36,1.10,.045),(.05,.09,.03),pr,.006); boru((l-s*.36,1.12,.06),(l-s*.36,1.08,.12),.016,pr,10); boru((l-s*.36,1.08,.12),(l-s*.36,1.0775,.1235),.012,mat('oku','#fff1da',isima=2.6),10)
    # konsol: ahşap tabla, çekmece, abajur, bardak, kitap
    kutu((kon,.345,.52),(.225,.66,.86),kb,.012); kutu((kon,.690,.52),(.245,.026,.90),ah,.008); kutu((kon,.672,.52),(.238,.010,.892),pr,.002)
    x=kon+s*.114
    for u in(.22,.46): kutu((x,u,.68),(.008,.20,.42),ah,.003); kutu((x+s*.008,u+.06,.68),(.010,.010,.12),pr,.002)
    boru((kon,.703,.20),(kon,.712,.20),.050,pr,16); boru((kon,.712,.20),(kon,.86,.20),.007,pr,8); boru((kon,.83,.20),(kon,.985,.20),.060,mat('aplik','#ffe2b8',isima=2.0),18); boru((kon,.985,.20),(kon,.990,.20),.061,pr,18)
    kutu((kon-s*.02,.712,.66),(.13,.018,.19),mat('kitap','#24513f','kumas'),.003); kutu((kon-s*.02,.724,.66),(.115,.008,.175),mat('kagit','#eee7d8'),.002)
    boru((kon+s*.05,.703,.40),(kon+s*.05,.706,.40),.034,mt,14); boru((kon+s*.05,.706,.40),(kon+s*.05,.79,.40),.026,mat('bardak','#c9a26a'),14)
    if yatak:
        kutu((l,.20,.79),(g+.03,.36,1.46),kb,.02); yb=mat('carsaf','#f3eee4','kumas',kon=.05); yo=mat('yorgan','#c4b49b','kumas',kon=.07); vr=mat('ortu',t['ortu'] if 'ortu' in t else '#7a4a30','kumas',kon=.14)
        koy(yastik(g,.13,1.46,.045,(3,1,4),yb),yb,(l,.445,.79))
        rg=np.random.default_rng(5); fz=rg.uniform(0,6.3,6)
        def yrg(x,y,z,A,Bb,c): kv=(.010*math.sin(9*x+7*z+fz[0])+.009*math.sin(17*z-6*x+fz[1])+.006*math.sin(23*x+11*z+fz[2])); return(x*(1+.02*math.sin(8*z)),y+(kv+.022*(1-A*A))*(Bb>0)-.015*(abs(A)>.98)*(Bb>-1),z)
        koy(yastik(g+.05,.10,.98,.045,(9,1,14),yo,yrg),yo,(l,.535,1.04)); koy(yastik(g+.06,.05,.17,.022,(9,1,3),yb,lambda x,y,z,A,Bb,c:(x,y+.022*(1-A*A)*(Bb>0)+.006*math.sin(11*x+1),z)),yb,(l,.588,.60)); koy(yastik(g+.07,.035,.30,.015,(9,1,3),vr,lambda x,y,z,A,Bb,c:(x,y+(.022*(1-A*A)+.007*math.sin(10*x+z*9))*(Bb>0),z)),vr,(l,.603,1.32))
        def ys(e): return lambda x,y,z,A,Bb,c:(x*(1-.06*c*c),y*(1-.62*max(abs(A),abs(c))**4),z*(1-.05*A*A))
        def egik(v,aci): p,F=v; c,q=math.cos(aci),math.sin(aci); return np.stack([p[:,0],p[:,1]*c+p[:,2]*q,-p[:,1]*q+p[:,2]*c],1)@np.eye(3),F
        koy(egik(yastik(.50,.15,.36,.07,(6,1,5),yb,ys(1)),-.45),yb,(l,.585,.27)); koy(egik(yastik(.34,.12,.24,.055,(5,1,4),vr,ys(1)),-.75),vr,(l+.02,.665,.36))
    else:
        eg=.24; dik=lambda u:-(u-.45)*eg; f0=.33; kutu((l,.19,f0+.28),(g-.04,.32,.62),kb,.02)
        for k in range(3):   # oturma: dikişli dilimler
            koy(yastik(g-.02,.15,.196,.030,(5,1,2),dr,lambda x,y,z,A,Bb,c:(x,y+(.014*(1-A*A)-.012*abs(A)**6)*(Bb>0)-(.022*max(0,c)**2 if k==2 else 0),z)),dr,(l,.41,f0+.115+k*.192))
        for k in range(5):   # sırt: yatay dilimler, yanlara doğru saran
            u=.53+k*.128; koy(yastik(g-.03,.132,.11,.032,(6,1,1),dr,lambda x,y,z,A,Bb,c:(x*(1-.012*k),y,z+dik(u+y)+(.050*abs(A)**3-.012*(1-A*A))*(c>0)),sil=((2,-1),)),dr,(l,u,f0-.055))
        koy(yastik(.40,.20,.09,.040,(6,3,1),km,lambda x,y,z,A,Bb,c:(x*(1-.08*abs(Bb)**3),y,z+dik(1.13+y)+.045*abs(A)**2.4),sil=((2,-1),)),km,(l,1.13,f0-.005))
        for q in(-1,1): koy(yastik(.075,.05,.50,.022,(1,1,4),dr,lambda x,y,z,A,Bb,c:(x,y-.018*max(0,c)**3,z)),dr,(l+q*(g/2+.008),.635,f0+.24)); kutu((l+q*(g/2+.012),.46,f0+.22),(.045,.32,.48),kb,.014)
        def ayakl(x,y,z,A,Bb,c): return(x,y-(z+.18)*.62,z)
        koy(yastik(g-.06,.085,.36,.035,(4,1,3),dr,ayakl),dr,(l,.385,f0+.76))
        vr=mat('ortu',t.get('ortu','#7a4a30'),'kumas',kon=.14); Z=yastik(.36,.36,.13,.06,(5,5,1),vr,lambda x,y,z,A,Bb,c:(x*(1-.07*Bb*Bb),y*(1-.07*A*A),z*(1-.62*max(abs(A),abs(Bb))**4))); p,F=Z; ac=.42; p=np.stack([p[:,0],p[:,1]*math.cos(ac)+p[:,2]*math.sin(ac),-p[:,1]*math.sin(ac)+p[:,2]*math.cos(ac)],1); koy((p,F),vr,(l+s*.10,.66,f0+.13))
        # pencere rafı ve katlı battaniye
        x0=l+s*(g/2+.055); x1=b; kutu(((x0+x1)/2,.30,.80),(abs(x1-x0),.56,1.50),kb,.01); kutu(((x0+x1)/2,.592,.80),(abs(x1-x0)+.01,.024,1.52),ah,.008)
        # puf (öndeki süitin duvarına bitişik)
        koy(yastik(.60,.12,.40,.045,(5,1,4),dr,lambda x,y,z,A,Bb,c:(x,y+.014*(1-A*A)*(1-c*c)*(Bb>0),z)),dr,(l,.415,-.245)); kutu((l,.18,-.23),(.56,.34,.34),ah,.012); kutu((l,.355,-.23),(.565,.010,.345),pr,.002)
        yo=mat('yorgan','#c4b49b','kumas',kon=.07)
        for k in range(3): koy(yastik(.36,.038,.27,.017,(3,1,3),yo),yo,(l-.03,.497+k*.036,-.24))
def bolme_b(t):
    if 'ust' in t: return bolme_u(t)
    z=lambda n:np.linspace(0,D,n); yan(t); tv=mat('tavan',t['tavan'],'plastik'); pr=mat('piring','#94703c'); a0,a1=.93,1.49
    yama([[(l,0,f) for l in(0,.45,a0,.5*(a0+a1),a1,2.1,2.64)] for f in z(3)],mat('hali',t['hali'],'hali'),yum=0,ters=True)
    for l in(a0+.035,a1-.035): yama([[(l+q,.0025,f) for q in(-.005,.005)] for f in z(2)],mat('serit','#c39a55'),ters=True,yum=0)
    # tavan: yan kanat, ışık oluğu, yükseltilmiş orta pano ve yıldızlar
    x=t['kx']; yz([[(l,u,f) for l,u in((1.0+x,2.07),(1.72,2.062),(1.62,2.085),(1.42,2.165),(1.2,2.225),(1.06,2.245),(1.03,2.248),(1.02,2.262),(1.03,2.275),(1.10,2.285))] for f in z(3)],tv,(0,-1,0),yum=40)
    yz([[(l,u,f) for l,u in((1.10,2.285),(1.12,2.34),(1.08,2.385),(.98,2.41),(.80,2.425),(.4,2.44),(0,2.445))] for f in z(3)],mat('tavan2','#ece2d2','plastik'),(0,-1,0),yum=50); yz([[(l,u,f) for l in(1.045,1.095)] for f,u in((0,2.292),(D,2.292))],mat('led','#ffd9a8',isima=3.2),(0,1,0),yum=0)
    rg=np.random.default_rng(11)
    for k in range(16): l,f=rg.uniform(.05,.92),D*(k+rg.uniform(.2,.8))/16; r=.0045*rg.uniform(.7,1.5); yz([[(l+a*r,2.4445-(l/.98)**3*.034-.004,f+b*r) for a in(-1,1)] for b in(-1,1)],mat('yildiz','#fff4dd',isima=3),(0,-1,0),yum=0)
    # cam kenarı servis paneli
    kutu((2.12,1.545+.030,.50),(.30,.012,.20),mat('psu','#cfc8bc','plastik'),.005)
    for q in(-.07,.07): boru((2.12+q,1.570,.50),(2.12+q,1.558,.50),.020,pr,14); boru((2.12+q,1.559,.50),(2.12+q,1.5575,.50),.014,mat('oku','#fff1da',isima=2.6),12)
    suit(t,1.51,2.76,1,False); suit(t,.91,.0,-1,True)
    kb=mat('kilif',t['kabuk'],'plastik'); kutu((.014,.52,.8),(.028,1.04,D-.05),mat('ara','#c4b59e','kumas',kon=.08),.006); kutu((.014,1.044,.8),(.036,.012,D-.05),mat('ahsap',t['ahsap'],'ahsap'),.002)
# ---------- business koltuğu: sarmal kabuklu, geniş; dar gövdede 2+2, dev uçağın üst katında 1-2-1 ----------
def koltuk_b(t,l,f0,w,res='ekran',yas=1):
    dr=mat('deri',t['deri'],'deri',kon=.07); km=mat('koltuk',t['koltuk'],'kumas',kon=.14); kb=mat('kilif',t['kabuk'],'plastik'); ah=mat('ahsap',t['ahsap'],'ahsap'); pr=mat('piring','#94703c'); ek=mat('ekcer','#111214'); dk=mat('dikis','#8c7452'); eg=.22; dik=lambda u:-(u-.42)*eg
    kutu((l,.19,f0+.24),(w-.05,.30,.58),kb,.02); kutu((l,.335,f0+.24),(w-.045,.008,.585),pr,.002)
    koy(yastik(w,.15,.56,.052,(8,1,8),dr,lambda x,y,z,a,b,c:(x,y+(.018*(1-a*a)*(1-c*c)-.016*max(0,(abs(a)-.72)/.28))*(b>0)-.03*max(0,c-.35)**1.5*(b>0),z),sil=((2,-1),)),dr,(l,.415,f0+.29))
    koy(yastik(w-.012,.66,.10,.044,(10,8,1),dr,lambda x,y,z,a,b,c:(x*(1-.05*max(0,b)),y,z+dik(.79+y)+(.055*abs(a)**4-.012*(1-a*a)+.020*math.exp(-((b+.45)/.35)**2))*(c>0)),sil=((2,-1),(1,-1))),dr,(l,.79,f0+.01))
    for k in range(4): u=.575+k*.118; koy(yastik(w*.70,.108,.05,.022,(6,3,1),km,lambda x,y,z,a,b,c:(x,y,z+dik(u+y)+.030*abs(a)**4+.020*math.exp(-(((u+y-.79)/.33+.45)/.35)**2)),sil=((2,-1),)),km,(l,u,f0+.052))   # kumaş dilimler
    koy(yastik(w-.10,.21,.10,.045,(8,4,1),dr,lambda x,y,z,a,b,c:(x*(1-.10*abs(b)**3),y,z+dik(1.13+y)+(.060*abs(a)**2.6+.012*(b<0)*(1-a*a))*(1 if c>0 else .6)),sil=((2,-1),)),dr,(l,1.13,f0+.052))
    # kabuk: tek parça, yanlardan öne sarılır; üst kenarı ahşap
    gw=w+.13; sar=lambda a:.24*abs(a)**4.5
    koy(yastik(gw,1.10,.042,.019,(14,8,1),kb,lambda x,y,z,a,b,c:(x*(1-.05*max(0,b)**4),y,z+dik(.69+y)+sar(a)*(1-.25*max(0,b)))),kb,(l,.69,f0-.095))
    koy(yastik(gw*.955,.020,.052,.007,(14,1,1),ah,lambda x,y,z,a,b,c:(x,y,z+dik(1.245)+sar(a)*.75)),ah,(l,1.246,f0-.095))
    koy(yastik(gw*.985,.010,.050,.003,(14,1,1),pr,lambda x,y,z,a,b,c:(x,y,z+dik(.60)+sar(a)*.97)),pr,(l,.60,f0-.095))
    # kabuğun arkası: arkadaki yolcunun geniş ekranı, ahşap rafı, dergiliği
    n=np.array([0,-1,eg])/math.hypot(1,eg); P=lambda u,dx,g:np.array([l+dx,u,f0-.116+dik(u)-g]); eger=lambda x,y,z,a,b,c:(x,y,z-y*eg)
    kutu(P(1.01,0,.005),(.46,.285,.016),ek,.009,eger); levha(P(1.138,.215,.0145),(-.43,0,0),n*.262,mat(res,'#ffffff',resim=RES+'/'+res+'.png',isima=1.05))
    kutu(P(.815,0,.045),(w-.10,.022,.10),ah,.007); kutu(P(.802,0,.094),(w-.10,.007,.006),pr,.002)
    kutu(P(.47,0,.012),(w-.16,.21,.022),mat('cep','#2f2c29','deri'),.010,lambda x,y,z,a,b,c:(x,y,z-y*eg-.016*(1-a*a)*(b>.5))); levha(P(.655,.075,.006),(-.15,0,0),n*.12,mat('kart','#ffffff',resim=RES+'/kart.png'))
    # ayaklık, kemer, yastık
    koy(yastik(w-.07,.075,.32,.032,(5,1,4),dr,lambda x,y,z,a,b,c:(x,y-(z+.16)*.72,z)),dr,(l,.365,f0+.72))
    yama([[(l+x,.512+.014*(1-(x/.24)**2),f0+.24+.05*math.cos(x*7)+d) for d in(-.024,.024)] for x in np.linspace(-.24,.24,9)],mat('kemer','#23262a'),yum=80); kutu((l+.02,.532,f0+.292),(.052,.010,.05),pr,.004)
    if yas: vr=mat('ortu',t['ortu'],'kumas',kon=.14); don(yastik(.34,.30,.12,.055,(6,6,1),vr,lambda x,y,z,a,b,c:(x*(1-.07*b*b),y*(1-.07*a*a),z*(1-.62*max(abs(a),abs(b))**4))),vr,(l+yas*.07,.655,f0+.150),yas*10,-.34)
def kol_b(t,l,f0,gen,ah_=False):   # kolçak; ah_ geniş orta sehpa
    kb=mat('kilif',t['kabuk'],'plastik'); ah=mat('ahsap',t['ahsap'],'ahsap'); pr=mat('piring','#94703c'); dr=mat('deri',t['deri'],'deri',kon=.07)
    kutu((l,.36,f0+.22),(gen-.012,.56,.62),kb,.014); kutu((l,.645,f0+.22),(gen-.006,.008,.625),pr,.002)
    if not ah_: koy(yastik(gen,.045,.60,.018,(2,1,5),dr,lambda x,y,z,a,b,c:(x,y-.014*max(0,c)**3,z)),dr,(l,.668,f0+.21)); return
    kutu((l,.660,f0+.22),(gen,.022,.64),ah,.006); yb=mat('kilifkumas',t['koltuk'],'kumas',kon=.12); yv=lambda b,c:max(abs(b),abs(c),.01)/max((abs(b)**5+abs(c)**5)**.2,.01); koy(yastik(.030,.50,.44,.013,(1,9,9),yb,lambda x,y,z,a,b,c:(x,y*yv(b,c),z*yv(b,c)-.05*max(0,b))),yb,(l,.90,f0+.03))
    x=l-.045; boru((x,.671,f0+.42),(x,.674,f0+.42),.032,mat('metal','#8f9294'),14); boru((x,.674,f0+.42),(x,.755,f0+.42),.025,mat('bardak','#c9a26a'),14)
def sira_b(t):   # dar gövde: koridorun iki yanında ikişer koltuk
    kutu((duvar_l(t,.35)+.018,.35,D/2),(.03,.10,D),mat('metal','#8f9294'),0)   # duvar ek yerinden gök sızmasın
    f0=.32; w=.53
    for l,r,y in((.665,'ekran',-1),(1.395,'ekran2',1)): koltuk_b(t,l,f0,w,r,y)
    kol_b(t,.350,f0,.080); kol_b(t,1.030,f0,.175,True); kol_b(t,1.712,f0,.085)
    levha((.3085,.50,f0+.27),(0,0,-.10),(0,-.05,0),mat('no','#d8d2c8'))
def bolme_u(t):   # dev uçağın üst katı: ortada iki, cam kenarında bir koltuk; duvar boyunca dolaplı raf
    kabuk_d(t,0,D,(1,)); f0=.34; w=.57; a0,a1=.93,1.49; ah=mat('ahsap',t['ahsap'],'ahsap'); pr=mat('piring','#94703c'); kb=mat('kilif',t['kabuk'],'plastik'); mt=mat('metal','#8f9294')
    for l in(a0+.035,a1-.035): yama([[(l+q,.0025,f) for q in(-.005,.005)] for f in(0,D)],mat('serit','#c39a55'),ters=True,yum=0)
    koltuk_b(t,.555,f0,w,'ekran2',-1); koltuk_b(t,1.875,f0,w,'ekran',1)
    kol_b(t,.878,f0,.075); kol_b(t,1.552,f0,.075); kol_b(t,2.200,f0,.075)
    levha((1.5135,.50,f0+.27),(0,0,-.10),(0,-.05,0),mat('no','#d8d2c8'))
    def lamba_b(l,f):
        boru((l,.672,f),(l,.680,f),.045,pr,16); boru((l,.68,f),(l,.80,f),.006,pr,8); boru((l,.78,f),(l,.915,f),.052,mat('aplik','#ffe2b8',isima=2.0),18); boru((l,.915,f),(l,.920,f),.053,pr,18)
    # orta: alçak bölme ve ortak sehpa
    yb=mat('kilifkumas',t['koltuk'],'kumas',kon=.12); kutu((.012,.50,.56),(.024,1.00,.92),yb,.006); kutu((.012,1.005,.56),(.032,.014,.93),ah,.003)
    kutu((.140,.34,.60),(.215,.62,.98),kb,.014); kutu((.140,.660,.60),(.225,.022,1.00),ah,.006); kutu((.140,.645,.60),(.220,.008,.99),pr,.002); lamba_b(.13,.24)
    boru((.17,.671,.74),(.17,.674,.74),.032,mt,14); boru((.17,.674,.74),(.17,.755,.74),.025,mat('bardak','#c9a26a'),14); kutu((.13,.680,.95),(.13,.018,.18),mat('kitap','#7a3f22','kumas'),.003)
    # cam kenarı dolabı: kapaklı, raf hizasında
    x0,x1=2.245,2.60; kutu(((x0+x1)/2,.305,.80),(x1-x0,.58,D-.012),kb,.01)
    for f in(.40,1.20): kutu(((x0+x1)/2,.606,f),(x1-x0-.004,.024,.785),ah,.006); kutu((x0+.010,.621,f),(.012,.006,.16),pr,.002); kutu((x0-.003,.30,f),(.008,.46,.72),ah,.003)
    kutu((x0-.008,.545,.80),(.008,.008,D-.02),pr,.002)
    kutu((2.42,.628,1.28),(.17,.020,.23),mat('kitap2','#24513f','kumas'),.003)
    yo=mat('yorgan','#d8cbb4','kumas',kon=.07)
    for k in range(2): koy(yastik(.27,.040,.36,.018,(3,1,3),yo),yo,(2.42,.640+k*.038,.40))
# ---------- geniş gövdenin ekonomi bölümü: 2-4-2, iki koridor, ortada dolap ----------
def servis(l,u,f):   # okuma lambası ve hava memesi
    boru((l,u,f+.05),(l,u-.012,f+.05),.019,mat('ekcer','#111214'),12); boru((l,u-.011,f+.05),(l,u-.0125,f+.05),.013,mat('oku','#fff1da',isima=2.6),12); boru((l,u,f-.045),(l,u-.019,f-.045),.022,mat('metal','#8f9294'),12); boru((l,u-.018,f-.045),(l,u-.0205,f-.045),.012,mat('ekcer','#111214'),10)
TV3=lambda x:[(1.0+x,2.07),(2.28,2.11),(2.08,2.155),(1.80,2.19),(1.5,2.21),(1.25,2.215),(1.0,2.21),(.82,2.185),(.70,2.13),(.60,2.10)]   # geniş alt katın tavanı
def bolme_e(t):
    z=lambda n:np.linspace(0,D,n); yan(t); x=t['kx']; tv=mat('tavan',t['tavan'],'plastik'); ob=mat('dolap','#efe9df','plastik'); psu=mat('psu','#cfc8bc','plastik'); a0,a1=1.045,1.585
    yama([[(l,0,f) for l in(0,.5,a0,.5*(a0+a1),a1,2.1,duvar_l(t,0)+.005)] for f in z(3)],mat('hali',t['hali'],'hali'),yum=0,ters=True)
    for l in(a0+.03,a1-.03): yama([[(l+q,.0025,f) for q in(-.005,.005)] for f in z(2)],mat('serit','#c39a55'),ters=True,yum=0)
    yz([[(l,u,f) for l,u in TV3(x)] if 'yan3' in t else [(l,u,f) for l,u in((1.0+x,2.07),(1.72,2.062),(1.63,2.09),(1.48,2.165),(1.25,2.205),(1.0,2.21),(.82,2.185),(.70,2.13),(.60,2.10))] for f in z(3)],tv,(0,-1,0),yum=50)
    # orta dolap: alt panel, kavisli kapaklar, üstünde ışık oluğu
    yz([[(l,u,f) for l,u in((0,1.70),(.30,1.70),(.42,1.695))] for f in z(3)],ob,(0,-1,0),yum=40); kap=[(.42,1.695),(.48,1.70),(.545,1.725),(.60,1.775),(.63,1.84),(.638,1.91),(.63,1.975),(.605,2.01),(.585,2.015)]
    for a in(0,1): yz([[(l,u,f) for l,u in kap] for f in(a*KP+.003,a*KP+KP/2,a*KP+KP-.003)],ob,(1,-.3,0),yum=50); yz([[(l-.006,u+.003,f) for l,u in kap] for f in(a*KP-.02,a*KP+.02)],mat('aralik','#55504a'),(1,-.3,0)); kutu((.592,1.765,a*KP+KP/2),(.02,.03,.14),mat('metal','#8f9294'),.007); levha((.552,1.727,a*KP+.24),(0,0,-.10),(-.026,-.020,0),mat('no','#d8d2c8'))
    yz([[(l,u,f) for l,u in((.585,2.015),(.60,2.10))] for f in z(2)],mat('oluk','#f5efe6'),(1,0,0),yum=0); yz([[(l,2.018,f) for l in(.588,.622)] for f in z(2)],mat('led','#ffd9a8',isima=3.2),(0,1,0),yum=0)
    for a in(0,1):
        f=a*KP+.52; kutu((1.40+x-.06,1.578,f),(.36,.012,.22),psu,.005); kutu((.27,1.694,f),(.40,.012,.22),psu,.005)
        for l in((2.60,2.78,2.96) if 'yan3' in t else(2.10,2.34)): servis(l,1.572,f)
        for l in(.15,.39): servis(l,1.688,f)
        f0=a*KP+.22; ayak(t,f0,(.30,.80),.05,1.0); ayak(t,f0,(1.86,2.85) if 'yan3' in t else(1.86,2.36),1.63,3.09 if 'yan3' in t else 2.60)
        for k,l in enumerate((.275,.770,1.86,2.355)+((2.85,) if 'yan3' in t else())): koltuk(t,l,f0,k,a)
        for l in(.026,.5225,1.018,1.6125,2.1075,2.6025)+((3.0975,) if 'yan3' in t else()): kolluk(t,l,f0)
MG=1.9; BY,BH=.28,.19; BN=16   # giriş alanının boyu; basamak derinliği, yüksekliği, sayısı
def uc_m(t):   # dev uçağın alt katı: kapılı giriş alanı, ortada üst kata çıkan merdiven, iki yanda koridor geçidi
    ah=mat('ahsap',t['ahsap'],'ahsap'); pr=mat('piring','#94703c'); dv=mat('duvar',t['duvar'],'plastik'); tv=mat('tavan',t['tavan'],'plastik'); ob=mat('dolap','#efe9df','plastik'); mt=mat('metal','#8f9294'); ek=mat('ekcer','#111214'); hl=mat('hali',t['hali'],'hali'); tas=mat('tas','#8a7f70','sac'); led=mat('led','#ffd9a8',isima=3.2); x=t['kx']; Y=(0,0,-1); W=duvar_l(t,0); a0,a1=1.04,1.59; H=2.05; T0=2.215; n0=len(NES)
    # ön duvar (sonra MG kadar ileri alınır): merdiven ağzı ortada
    m0=.86; mh=2.10
    yz([[(l,u,0) for l in(-2.9,-1.4,0,1.4,2.9)] for u in(mh,T0+.02)],ah,Y,yum=0)
    for s in(1,-1):
        yz([[(s*l,u,0) for l in(m0,a0)] for u in(0,1,mh)],ah,Y,yum=0); yz([[(s*l,u,0) for l in(a0,a1)] for u in(H,mh)],ah,Y,yum=0); yz([[(s*(a1+(duvar_l(t,u)+.03-a1)*q),u,0) for q in(0,.5,1)] for u in np.linspace(0,mh,9)],ah,Y,yum=0)
        kutu((s*m0,mh/2,0),(.034,mh,.07),pr,.006)
        for l in(a0,a1): kutu((s*l,H/2,0),(.028,H,.06),pr,.005); yz([[(s*l,u,f) for u in(0,1,H)] for f in(.03,.6,1.2)],dv,(s*(1 if l==a0 else -1),0,0),yum=0)
        kutu((s*(a0+a1)/2,H,0),(a1-a0+.028,.028,.06),pr,.005); yz([[(s*l,0,f) for l in(a0,a1)] for f in(0,.6,1.25)],hl,(0,1,0),yum=0); yz([[(s*l,H,f) for l in(a0,a1)] for f in(0,.6,1.25)],tv,(0,-1,0),yum=0); yz([[(s*l,H-.006,f) for l in(a0+.2,a1-.2)] for f in(.35,.85)],mat('tavisik','#fff0dc',isima=2.2),(0,-1,0),yum=0)
        X=np.linspace(a0,a1,41); yz([[(s*l,u,1.0+.035*math.sin((l-a0)/(a1-a0)*math.pi*2*7)) for l in X] for u in(.01,1.0,H)],mat('kumasperde','#8c6f55','kumas',kon=.1),Y,yum=70)
        for k in range(4): koy(yastik(.30,.74,.03,.013,(2,3,1),0,sil=((2,1),)),mat('deri2','#c7b79d','deri'),(s*(1.84+k*.305),1.10,-.012))
        boru((s*2.30,1.62,-.03),(s*2.30,1.76,-.03),.030,mat('aplik','#ffe2b8',isima=2.0),16)
    kutu((0,mh,0),(2*m0+.034,.034,.07),pr,.006)
    # merdiven: halı basamak, pirinç burun, altında ışık
    P=[(0,.12)]
    for i in range(BN): P+=[((i+1)*BH,.12+i*BY),((i+1)*BH,.12+(i+1)*BY)]
    P[-1]=(P[-1][0],P[-1][1]+1.2); E=P[-1][1]; w=m0-.02; yz([[(l,0,f) for l in(-w,0,w)] for f in(-.01,.12)],tas,(0,1,0),yum=0); yz([[(l,u,f) for l in(-w,-.5,.5,w)] for u,f in P],mat('basamak','#6b4048','hali'),Y,yum=0)
    for i in range(BN): u,f=(i+1)*BH,.12+i*BY; kutu((0,u-.004,f-.010),(2*w,.014,.034),pr,.003); yz([[(l,u-.030,f-.004),(l,u-.018,f-.004)] for l in(-w+.05,w-.05)],led,Y,yum=0)
    ust=lambda f:mh+max(0,f-.05)*BH/BY; Fz=np.r_[0,.05,np.linspace(.12,.12+BN*BY,9),E]; ust2=lambda f:min(ust(f),ust(.12+BN*BY)); alt=lambda f:max(0,min(BN*BH,(f-.12)*BH/BY-.05))
    for s in(1,-1):
        yz([[(s*w,alt(f)+(ust2(f)-alt(f))*q,f) for f in Fz] for q in(0,.12,.40,1)],dv,(-s,0,0),yum=0); yz([[(s*(w-.006),alt(f)+d,f) for f in Fz[1:]] for d in(0,.30)],ah,(-s,0,0),yum=0)
        g=[(s*(w-.075),max(0,(f-.12)*BH/BY)+.96,f) for f in np.linspace(.02,.12+BN*BY,9)]; g=[(g[0][0],.02,.02)]+g; [boru(p,q,.021,pr,12) for p,q in zip(g,g[1:])]; [boru((s*(w-.075),max(0,(f-.12)*BH/BY)+.95,f),(s*(w+.01),max(0,(f-.12)*BH/BY)+.90,f),.009,pr,8) for f in(.9,2.0,3.1,4.2)]
        for f in(.75,1.87,2.99): u=(f-.12)*BH/BY+1.42; kutu((s*(w-.012),u,f),(.022,.20,.09),mat('aplik','#ffe2b8',isima=2.0),.006)
    yz([[(l,ust2(f),f) for l in(-w,0,w)] for f in Fz],tv,(0,-1,0),yum=30); yz([[(l,u,E) for l in(-w,0,w)] for u in(BN*BH,BN*BH+1.1,ust2(E))],ah,Y,yum=0); levha((.42,BN*BH+1.62,E-.012),(-.84,0,0),(0,-.21,0),mat('ad','#ffffff',resim=RES+'/ad.png',isima=.35)); boru((0,BN*BH,E-.35),(0,BN*BH+.42,E-.35),.13,mat('saksi','#24483f'),20)
    rg=np.random.default_rng(5); yp=mat('yaprak','#4c7a4b')
    for k in range(16): a=k*2.4; r=rg.uniform(.16,.34); h=rg.uniform(.35,.75); c=np.array([0,BN*BH+.40,E-.35]); u=np.array([math.cos(a)*r,h,math.sin(a)*r*.7]); v=np.array([-math.sin(a),0,math.cos(a)])*.045; yama([[c+u*q+v*math.sin(q*math.pi)*z-np.array([0,.25*q**3,0]) for z in(-1,0,1)] for q in(0,.35,.7,1)],yp,yum=60)
    levha((.18,mh+.105,-.006),(-.36,0,0),(0,-.085,0),mat('ad','#ffffff',resim=RES+'/ad.png')); tasi(n0,1,MG)
    # giriş alanı: taş zemin, düz tavan, iki yanda kapı
    yz([[(l,0,f) for l in np.linspace(-W-.005,W+.005,7)] for f in(0,MG/2,MG)],tas,(0,1,0),yum=0); [kutu((0,.002,f),(2*W,.006,.03),pr,.001) for f in(.02,)]
    C=[(0,2.21),(1.2,2.21),(2.45,2.205),(2.80,2.17),(duvar_l(t,2.03)+.01,2.03)]; 
    for s in(1,-1):
        yz([[(s*l,u,f) for l,u in C] for f in(0,MG/2,MG)],tv,(0,-1,0),yum=50); Q=lambda u,d,f:(s*(duvar_l(t,u)-d),u,f); U=np.linspace(0,2.05,12); yz([[Q(u,0,f) for f in(0,MG/2,MG)] for u in U],dv,(-s,0,0),yum=60)
        U=np.linspace(.02,1.92,12); f0,f1=.40,1.50; yz([[Q(u,.012,f) for f in(f0-.05,f1+.05)] for u in np.r_[0,U[1:-1],1.97]],mat('conta','#8d8a84'),(-s,0,0),yum=60); yz([[Q(u,d,f) for f,d in((f0,.012),(f0+.03,.045),(f1-.03,.045),(f1,.012))] for u in U],ob,(-s,0,0),yum=50)
        c=Q(1.38,.05,.95); kutu(c,(.02,.30,.22),mt,.008); kutu((c[0]-s*.008,1.38,.95),(.012,.25,.17),ek,.006); koy(yastik(.12,.34,.92,.03,(1,2,4),ob),ob,Q(.52,.09,.95)); kutu(Q(1.05,.085,.72),(.05,.05,.34),mat('kolk','#b8483a'),.012); kutu(Q(1.05,.055,.95),(.03,.10,.16),mt,.01)
        kutu(Q(2.0,.10,.95),(.03,.10,.26),mat('cikis','#2fae62',isima=1.1),.006); yz([[(Q(2.0,.119,0)[0],2.0+a,.95+b) for a in(-.012,.012)] for b in(-.07,.04)],mat('cikis2','#f4fff6',isima=1.4),(-s,0,0),yum=0)
        q=Q(2.0,.119,0)[0]; yz([[(q,2.0+a*z,.95+.04+.05*(1-a/.034)) for z in(-1,1)] for a in(.034,.001)],mat('cikis2','#f4fff6',isima=1.4),(-s,0,0),yum=0)
        # dolapların ahşap uç kapağı
        k1=[(1.72,1.533),(1.66,1.563),(1.60,1.573),(1.20,1.593),(1.13,1.597),(1.09,1.600),(1.045,1.617),(1.0,1.653),(.958,1.72),(.928,1.80),(.913,1.88),(.911,1.945),(.92,1.98),(.948,1.992),(1.0,2.02),(1.0,2.075)]; V3=[q for q in TV3(x) if q[0]>=1]; yz([[(s*l,u-.006,.003) for l,u in V3],[(s*l,2.235,.003) for l,u in V3]],ah,(0,0,1),yum=0); yz([[(s*(1.0+x),u,.003),(s*(duvar_l(t,1.95)+.06),u,.003)] for u in(2.0,2.235)],ah,(0,0,1),yum=0)
        yz([[Q(u,d,f) for f,d in((-.035,-.004),(-.03,.018),(.03,.018),(.035,-.004))] for u in np.linspace(0,1.56,14)],ob,(-s,0,0),yum=40); yz([[(s*(duvar_l(t,1.50)+.004),1.50,.003)]*2]+[[(s*(l+x),u,.003),(s*(duvar_l(t,u)+.01),u,.003)] for l,u in k1],ah,(0,0,1),yum=0)
        k2=[(.42,1.695),(.48,1.70),(.545,1.725),(.60,1.775),(.63,1.84),(.638,1.91),(.63,1.975),(.585,2.015),(.60,2.10),(.70,2.13),(.82,2.185),(1.0,2.21)]; yz([[(s*l,u,.003),(0,u,.003)] for l,u in k2],ah,(0,0,1),yum=0)
        for l in(.5,1.6,2.35): boru((s*l,2.2095,.95),(s*l,2.198,.95),.045,pr,18); boru((s*l,2.1985,.95),(s*l,2.1975,.95),.034,mat('oku','#fff1da',isima=2.6),16)
def uc_b(t):   # ön ve arka bölme: ahşap, ortada ışıklı ikram nişi, iki koridor geçidi perdeli
    ah=mat('ahsap',t['ahsap'],'ahsap'); pr=mat('piring','#94703c'); dv=mat('duvar',t['duvar'],'plastik'); EK=t['tip']=='ekonomi'; a0,a1=(1.04,1.59) if EK else (.93,1.49); H=2.05; Y=(0,0,-1); T0=2.56
    yz([[(l,u,0) for l in(-2.35,0,2.35)] for u in(H,T0)],ah,Y,yum=0)
    if EK:
        yz([[(l,u,0) for l in(-a0,0,a0)] for u in(0,1,H)],ah,Y,yum=0); kutu((0,1.36,-.018),(1.16,.68,.03),mat('ekcer','#111214'),.01); levha((.55,1.67,-.034),(-1.10,0,0),(0,-.62,0),mat('ekran','#ffffff',resim=RES+'/ekran.png',isima=1.)); kutu((0,.92,-.006),(1.9,.014,.018),pr,.003)
    else:
        n0,n1,u0,u1=-.66,.66,1.28,1.88
        for l0,l1,p,q in((-a0,a0,0,u0),(-a0,n0,u0,u1),(n1,a0,u0,u1),(-a0,a0,u1,H)): yz([[(l,u,0) for l in(l0,l1)] for u in(p,q)],ah,Y,yum=0)
        # niş: arkadan ışıklı, iki raf, şişe ve kadehler
        der=.30; bz=mat('nis','#e9d3ae',isima=.35); yz([[(l,u,der) for l in(n0,n1)] for u in(u0,u1)],bz,Y,yum=0)
        for l,n in((n0,1),(n1,-1)): yz([[(l,u,f) for f in(0,der)] for u in(u0,u1)],ah,(n,0,0),yum=0)
        for u,n in((u0,1),(u1,-1)): yz([[(l,u,f) for f in(0,der)] for l in(n0,n1)],ah,(0,n,0),yum=0)
        kutu((0,1.585,.17),(1.31,.014,.24),mat('raf','#d8c7a8'),.002); yz([[(l,u1-.004,f) for l in(n0+.05,n1-.05)] for f in(.03,.06)],mat('led','#ffd9a8',isima=3.2),(0,-1,0),yum=0)
        rg=np.random.default_rng(3); R=['#2c4a34','#6d3520','#c08a3e','#20303c','#8a6a3a']
        for r,ub in enumerate((u0,1.592)):
            for k in range(9):
                l=-.56+k*.14+rg.uniform(-.015,.015); f=.17+rg.uniform(-.04,.04)
                if (k+r)%3==2: boru((l,ub+.002,f),(l,ub+.006,f),.028,mat('bardak2','#cfd4d2'),12); boru((l,ub+.006,f),(l,ub+.075,f),.004,mat('bardak2','#cfd4d2'),6); boru((l,ub+.075,f),(l,ub+.15,f),.030,mat('bardak2','#cfd4d2'),12)
                else: c=mat('sise%d'%((k+r)%5),R[(k+r)%5]); boru((l,ub+.001,f),(l,ub+.15,f),.034,c,14); boru((l,ub+.15,f),(l,ub+.17,f),.024,c,12); boru((l,ub+.17,f),(l,ub+.225,f),.012,c,10); boru((l,ub+.215,f),(l,ub+.232,f),.014,pr,10)
        for l in(n0,n1): kutu((l,(u0+u1)/2,-.006),(.014,u1-u0+.028,.018),pr,.003)
        for u in(u0,u1): kutu((0,u,-.006),(n1-n0+.028,.014,.018),pr,.003)
    levha((.20,2.025,-.006),(-.40,0,0),(0,-.10,0),mat('ad','#ffffff',resim=RES+'/ad.png'))
    for s in(1,-1):
        us=np.linspace(0,H,9); yz([[(s*(a1+(duvar_l(t,u)+.03-a1)*q),u,0) for q in(0,1)] for u in us],ah,Y,yum=0)
        for l in(a0,a1): kutu((s*l,H/2,.0),(.028,H,.06),pr,.005); yz([[(s*l,u,f) for u in(0,1,H)] for f in(.03,.6,1.2)],dv,(s*(1 if l==a0 else -1),0,0),yum=0)
        kutu((s*(a0+a1)/2,H,.0),(a1-a0+.028,.028,.06),pr,.005); yz([[(s*l,0,f) for l in(a0,a1)] for f in(0,.6,1.25)],mat('hali',t['hali'],'hali'),(0,1,0),yum=0); yz([[(s*l,H,f) for l in(a0,a1)] for f in(0,.6,1.25)],mat('tavan',t['tavan'],'plastik'),(0,-1,0),yum=0); yz([[(s*l,H-.006,f) for l in(a0+.2,a1-.2)] for f in(.35,.85)],mat('tavisik','#fff0dc',isima=2.2),(0,-1,0),yum=0)
        # perde kıvrımları
        X=np.linspace(a0,a1,41); yz([[(s*l,u,1.0+.035*math.sin((l-a0)/(a1-a0)*math.pi*2*7)) for l in X] for u in(0.01,1.0,H)],mat('kumasperde','#8c6f55','kumas',kon=.1),Y,yum=70)
        # yan pano: deri kaplama ve aplik
        for k in range(3): koy(yastik(.30,.74,.03,.013,(2,3,1),0,sil=((2,1),)),mat('deri2','#c7b79d','deri'),(s*(1.72+.08*EK+k*.305),1.10,-.012))
        boru((s*2.02,1.62,-.03),(s*2.02,1.74,-.03),.028,mat('aplik','#ffe2b8',isima=2.0),16)
# ---------- iş jetinin özel salonu: önde karşılıklı dört berjer, arkada kanepe ve büfe. Tekrar yok; ön yarı yalnız aynalanır ----------
SL=3.2   # salon f=-SL..SL
def don(pF,m,c,yon,ac=0,yum=60):   # yerel (x,y,z; +z baktığı yön) parçayı yon derece döndürüp c'ye koy; ac: öne eğim
    p,F=pF; k,q=math.cos(ac),math.sin(ac); p=np.stack([p[:,0],p[:,1]*k-p[:,2]*q,p[:,1]*q+p[:,2]*k],1); a=math.radians(yon); k,q=math.cos(a),math.sin(a)
    return nes(np.stack([c[0]+p[:,0]*k+p[:,2]*q,c[1]+p[:,1],c[2]-p[:,0]*q+p[:,2]*k],1),F,m,yum)
def berjer(t,c,f,yon,dz=0):   # dz: dikişi yüzeye çıkarır
    dr=mat('deri',t['deri'],'deri',kon=.07); ah=mat('ahsap',t['ahsap'],'ahsap'); pr=mat('piring','#94703c'); eg=.26; g=.50
    P=lambda pF,m,x,u,z,ac=0: don(pF,m,(c+x*math.cos(math.radians(yon))+z*math.sin(math.radians(yon)),u,f-x*math.sin(math.radians(yon))+z*math.cos(math.radians(yon))),yon,ac)
    dik=lambda u:-(u-.45)*eg
    P(yastik(.46,.10,.46,.03,(3,1,3),dr),ah,0,.09,.04)
    P(yastik(.62,.22,.62,.06,(5,2,5),dr),dr,0,.25,.04)                                       # gövde
    P(yastik(g,.17,.56,.06,(8,1,8),dr,lambda x,y,z,A,Bb,c:(x,y+(.022*(1-A*A)*(1-c*c)-.010*abs(A)**6)*(Bb>0)-.02*max(0,c)**3,z)),dr,0,.425,.09)
    P(yastik(g-.01,.62,.15,.06,(8,9,1),dr,lambda x,y,z,A,Bb,c:(x*(1-.05*max(0,Bb)**2),y,z+dik(.80+y)+(.050*abs(A)**3+.020*math.exp(-((Bb+.35)/.3)**2)-.010*abs(math.sin(Bb*7.5))**.5*(1-A*A)*0)*(c>0))),dr,0,.80,-.215)
    P(yastik(g+.10,.72,.07,.032,(6,7,1),dr,lambda x,y,z,A,Bb,c:(x*(1-.10*max(0,Bb)**3),y,z+dik(.72+y)+.03*abs(A)**3)),dr,0,.72,-.315)
    P(yastik(.36,.20,.11,.05,(7,3,1),dr,lambda x,y,z,A,Bb,c:(x*(1-.07*abs(Bb)**3),y,z+dik(1.08+y)+.045*abs(A)**2.4)),dr,0,1.085,-.150)
    for u in(.66,.80,.94): P(yastik(g-.07,.007,.007,.003,(6,1,1),dr,lambda x,y,z,A,Bb,c:(x,y,z+dik(u+y)+.05*abs(A)**3)),mat('dikis','#8c7452'),0,u,-.138+dz)
    for s in(-1,1):
        P(yastik(.095,.36,.60,.042,(2,3,6),dr,lambda x,y,z,A,Bb,c:(x,y-.05*max(0,c)**2*(Bb>0),z)),dr,s*(g/2+.05),.45,.05); P(yastik(.070,.012,.34,.005,(1,1,3),dr),ah,s*(g/2+.05),.634,.02)
        P(yastik(.004,.012,.52,.0015,(1,1,1),dr),pr,s*(g/2+.099),.30,.05)
def yastikcik(t,c,yon,m,b=.36,ac=-.35): don(yastik(b,b,.13,.06,(6,6,1),m,lambda x,y,z,A,Bb,c:(x*(1-.07*Bb*Bb),y*(1-.07*A*A),z*(1-.62*max(abs(A),abs(Bb))**4))),m,c,yon,ac)
def kabuk_s(t,f0,f1,s):   # yan duvar, pencereler, raf, ışık oluğu, tavan; s: sol 1, sağ -1
    n0=len(NES); z=np.linspace(f0,f1,3); ah=mat('ahsap',t['ahsap'],'ahsap'); pr=mat('piring','#94703c'); dv=mat('duvar',t['duvar'],'plastik'); tv=mat('tavan',t['tavan'],'plastik'); L=f1-f0; fo=(f0+f1)/2
    for i in range(round(L/PEN)): pencere(t,f0+PEN*(i+.5),0)
    yama([[(duvar_l(t,1.50)+.015,1.495,f)]+[(duvar_l(t,u),u,f) for u in(1.58,1.66,1.70)] for f in z],dv,ters=True,yum=50)
    yama([[(duvar_l(t,u)-.010,u,f) for u in(0,.03,.12,.25,.37)]+[(duvar_l(t,.375)+.012,.375,f)] for f in z],mat('altderi',t['kabuk'],'deri',kon=.06),ters=True)
    for k in range(int(L/.8)+1): f=min(f0+k*.8,f1); yama([[(duvar_l(t,u)-.0125,u,f+q) for u in(0,.12,.25,.37)] for q in(-.004,.004)],mat('dikis','#8c7452'),ters=True,yum=0)
    kutu(((duvar_l(t,.60)+1.10)/2-.005,.60,fo),(duvar_l(t,.60)-1.09,.030,L),ah,.008); kutu((1.093,.582,fo),(.010,.008,L),pr,.002)   # pencere altı raf
    yz([[(l,u,f) for l,u in((duvar_l(t,1.70),1.70),(.86,1.715),(.80,1.722),(.785,1.735),(.80,1.750),(.86,1.752))] for f in z],tv,(-.3,-1,0),yum=60); kutu((.788,1.7355,fo),(.008,.006,L),pr,.002)
    yz([[(l,1.757,f) for l in(.81,.85)] for f in(f0,f1)],mat('led','#ffd9a8',isima=3.2),(0,1,0),yum=0)
    yz([[(l,u,f) for l,u in((.86,1.752),(.875,1.80),(.85,1.86),(.76,1.925),(.60,1.97),(.40,1.995),(.2,2.005),(0,2.008))] for f in z],tv,(0,-1,0),yum=60)
    for k in range(round(L/.8)): f=f0+.4+k*.8; boru((.44,1.996,f),(.44,1.982,f),.030,pr,16); boru((.44,1.983,f),(.44,1.9815,f),.021,mat('oku','#fff1da',isima=2.6),14)
    yama([[(l,0,f) for l in(0,.36,.72,1.03)] for f in z],mat('hali',t['hali'],'hali'),yum=0,ters=True); yama([[(l,.0025,f) for l in(.352,.360)] for f in(f0,f1)],mat('serit','#a98549'),ters=True,yum=0)
    if s<0:
        for o in NES[n0:]: o.data.transform(__import__('mathutils').Matrix.Scale(-1,4,(1,0,0))); o.data.flip_normals()
def bardak(l,u,f,uz=.10,m=None):
    m=m or mat('bardak2','#cfd4d2'); boru((l,u,f),(l,u+.004,f),.026,m,12); boru((l,u+.004,f),(l,u+uz*.55,f),.0035,m,6); boru((l,u+uz*.55,f),(l,u+uz*1.5,f),.022,m,12); boru((l,u+uz*.62,f),(l,u+uz*1.2,f),.0225,mat('icki','#d9a441'),12)
def lamba(l,u,f,k=1.):
    pr=mat('piring','#94703c'); boru((l,u,f),(l,u+.012,f),.045*k,pr,18); boru((l,u+.01,f),(l,u+.17*k,f),.007,pr,8); boru((l,u+.14*k,f),(l,u+.29*k,f),.062*k,mat('aplik','#ffe2b8',isima=2.0),20); boru((l,u+.29*k,f),(l,u+.295*k,f),.063*k,pr,20)
def salon_on(t):   # sol yarı; site sağa aynalar
    ah=mat('ahsap',t['ahsap'],'ahsap'); pr=mat('piring','#94703c'); kabuk_s(t,0,SL,1)
    berjer(t,.735,.46,0); berjer(t,.735,2.62,180)
    # açılır masa, üstünde servis
    kutu((.82,.700,1.54),(.62,.030,.62),ah,.010); kutu((.82,.6835,1.54),(.606,.010,.606),pr,.003); kutu((1.12,.35,1.54),(.05,.68,.34),ah,.008); kutu((.80,.66,1.54),(.50,.03,.06),pr,.006)
    lamba(1.03,.715,1.54,.72); boru((.72,.715,1.36),(.72,.719,1.36),.075,mat('porselen','#f4f0e8'),22); boru((.72,.719,1.36),(.72,.765,1.36),.034,mat('porselen','#f4f0e8'),18); boru((.72,.758,1.36),(.72,.7655,1.36),.029,mat('kahve','#3a2012'),16)
    kutu((.78,.722,1.70),(.20,.012,.15),mat('kitap','#24513f','kumas'),.003); kutu((.78,.7295,1.70),(.185,.004,.135),mat('kagit','#eee7d8'),.001); bardak(.62,.715,1.60)
    yastikcik(t,(.76,.66,2.42),180,mat('ortu',t['ortu'],'kumas',kon=.12),.32)
def bolme_s(t,f,yon,ad):   # uç duvarı: yon kabine bakan yön
    ah=mat('ahsap',t['ahsap'],'ahsap'); yz([[(l,u,f) for l in(-1.32,0,1.32)] for u in(0,1,2.06)],ah,(0,0,yon),yum=0)
def kanepe(t,s,dx,f0,f1):   # üç kişilik; s: sol 1, sağ -1; dx: duvara doğru kayma
    ah=mat('ahsap',t['ahsap'],'ahsap'); pr=mat('piring','#94703c'); dr=mat('deri',t['deri'],'deri',kon=.07); vr=mat('ortu',t['ortu'],'kumas',kon=.12); kr=mat('krem','#e4d8c3','kumas',kon=.07)
    X=lambda l:s*(l+dx); fo=(f0+f1)/2; w=(f1-f0-.24)/3; ot=lambda x,y,z,A,Bb,c:(x,y+(.024*(1-A*A)*(1-c*c)-.010*abs(A)**6)*(Bb>0)-.025*max(0,c)**3,z)
    kutu((X(.77),.07,fo),(.56,.12,f1-f0-.06),ah,.010); kutu((X(.488),.135,fo),(.010,.012,f1-f0-.06),pr,.003); kutu((X(.77),.235,fo),(.66,.21,f1-f0),dr,.05)
    for k in range(3):
        f=f0+.12+w*(k+.5); don(yastik(w-.008,.17,.62,.055,(8,1,7),dr,ot),dr,(X(.72),.415,f),-s*90); don(yastik(w-.012,.42,.17,.065,(8,6,1),dr,lambda x,y,z,A,Bb,c:(x,y,z+.03*(1-A*A)*(1-Bb*Bb)*(c>0))),dr,(X(1.00),.665,f),-s*90,-.20)
    for f in(f0+.06,f1-.06): don(yastik(.13,.42,.70,.055,(2,3,6),dr,lambda x,y,z,A,Bb,c:(x,y-.03*max(0,c)**2*(Bb>0),z)),dr,(X(.77),.40,f),-s*90)
    yastikcik(t,(X(.86),.665,f0+.34),-s*112,vr,.38); yastikcik(t,(X(.80),.64,f0+.56),-s*78,kr,.32); yastikcik(t,(X(.86),.665,f1-.33),-s*66,kr,.38); yastikcik(t,(X(.79),.63,f1-.52),-s*95,vr,.30)
    don(yastik(.44,.024,.54,.011,(6,1,9),kr,lambda x,y,z,A,Bb,c:(x,y+.005*math.sin(13*x+5*z)-.05*max(0,(z-.17)/.10)**2,z)),kr,(X(.68),.522,fo+.02),-s*90)
def salon_arka(t):   # iki yan birden: f=-SL..0 ve iki uç duvarı
    ah=mat('ahsap',t['ahsap'],'ahsap'); pr=mat('piring','#94703c'); dr=mat('deri',t['deri'],'deri',kon=.07); vr=mat('ortu',t['ortu'],'kumas',kon=.12); ek=mat('ekcer','#111214'); mr=mat('mermer','#e6e0d6'); kr=mat('krem','#e4d8c3','kumas',kon=.07)
    kabuk_s(t,-SL,0,1); kabuk_s(t,-SL,0,-1)
    kanepe(t,1,0,-2.86,-.52)
    # büfe: sağda ceviz dolap, mermer tabla
    g0,g1=-2.62,-.50; go=(g0+g1)/2; kutu((-.86,.40,go),(.44,.72,g1-g0),ah,.012); kutu((-.86,.785,go),(.48,.030,g1-g0+.05),mr,.008); kutu((-.86,.766,go),(.468,.008,g1-g0+.04),pr,.002); kutu((-.85,.03,go),(.40,.06,g1-g0-.06),ek,.004)
    for k in range(4):
        f=g0+(g1-g0)*(k+.5)/4; kutu((-.636,.42,f),(.012,.60,(g1-g0)/4-.02),ah,.004); kutu((-.624,.60,f+(.20 if k%2==0 else -.20)),(.012,.16,.012),pr,.003)
    U=.800; lamba(-.92,U,g0+.20,1.05); lamba(-.92,U,g1-.20,1.05)
    kv=mat('metal','#a8abac'); boru((-.80,U,-1.98),(-.80,U+.17,-1.98),.085,kv,26); boru((-.80,U+.17,-1.98),(-.80,U+.178,-1.98),.092,pr,26); boru((-.80,U+.165,-1.98),(-.80,U+.179,-1.98),.078,mat('buz','#dfe8ea'),22)
    boru((-.79,U+.16,-1.98),(-.745,U+.27,-1.955),.036,mat('sise','#27402c'),14); boru((-.745,U+.27,-1.955),(-.71,U+.355,-1.937),.017,mat('altin','#b8903f'),12)
    for f in(-1.74,-1.64,-1.69): bardak(-.70-.09*(f==-1.69),U,f,.11)
    boru((-.86,U,-1.30),(-.86,U+.16,-1.30),.045,mat('vazo','#efe9df'),20); rg=np.random.default_rng(6)
    for k in range(16):   # çiçekler
        a,b=rg.uniform(0,6.28),rg.uniform(.2,1); c=(-.86+.10*b*math.cos(a),U+.33-.09*b*b+rg.uniform(-.015,.015),-1.30+.11*b*math.sin(a)); boru((-.86,U+.15,-1.30),c,.0025,mat('sap','#4d6a3a'),5); m=mat('cicek','#f3e7dd') if k%3 else mat('cicek2','#c98a80'); r=rg.uniform(.050,.068); don(yastik(r,r*.8,r,r*.38,(2,2,2),m),m,c,rg.uniform(0,90))
    for k,(q,b) in enumerate((('#24513f',.24),('#6d3520',.22),('#d8c7a8',.19))): kutu((-.80,U+.012+k*.024,-.92),(.17,.022,b),mat('kit%d'%k,q,'kumas'),.003)
    # arka duvar: televizyon ve yatak odası kapısı
    bolme_s(t,-SL+.03,1,''); f=-SL+.03; kutu((.42,1.30,f+.020),(.98,.60,.035),ek,.010); levha((-.045,1.575,f+.0395),(.93,0,0),(0,-.55,0),mat('ekran2','#ffffff',resim=RES+'/ekran2.png',isima=1.))
    kutu((.42,.96,f+.012),(1.06,.012,.02),pr,.003); kutu((.42,1.64,f+.012),(1.06,.012,.02),pr,.003)
    for l in(-.86,-.24): kutu((l,.97,f+.012),(.026,1.94,.04),pr,.005)
    kutu((-.55,1.94,f+.012),(.646,.026,.04),pr,.005); kutu((-.55,.965,f+.008),(.59,1.92,.018),mat('kapi','#c9bba4','deri',kon=.05),.008)
    for u in(.5,.97,1.44): kutu((-.55,u,f+.0185),(.57,.006,.004),pr,.001)
    boru((-.31,.98,f+.02),(-.31,.98,f+.06),.010,pr,10); kutu((-.35,.98,f+.062),(.11,.018,.014),pr,.005)
    # ön duvar: kokpit geçidi kapısı, deri panolar, aplikler, ad
    f=SL-.03; bolme_s(t,f,-1,''); kutu((0,.95,f-.010),(.62,1.90,.02),mat('kapi','#c9bba4','deri',kon=.05),.008)
    for l in(-.325,.325): kutu((l,.96,f-.012),(.026,1.92,.045),pr,.005)
    kutu((0,1.915,f-.012),(.676,.026,.045),pr,.005); levha((.17,1.62,f-.0215),(-.34,0,0),(0,-.085,0),mat('ad','#ffffff',resim=RES+'/ad.png')); kutu((-.22,.98,f-.055),(.11,.018,.014),pr,.005); boru((-.26,.98,f-.02),(-.26,.98,f-.055),.010,pr,10)
    for s in(1,-1):
        for k in range(2): don(yastik(.31,.78,.03,.013,(3,4,1),dr),dr,(s*(.52+k*.32),1.05,f-.012),180)
        boru((s*.68,1.52,f-.035),(s*.68,1.66,f-.035),.030,mat('aplik','#ffe2b8',isima=2.0),18); boru((s*.68,1.50,f-.035),(s*.68,1.52,f-.035),.034,pr,18)
# ---------- çift katlı uçağın üst katında yataklı süit: arkada yatak odası, önde oturma bölümü; boydan boya tek oda ----------
def kabuk_d(t,f0,f1,yanlar=(1,-1)):
    ah=mat('ahsap',t['ahsap'],'ahsap'); pr=mat('piring','#94703c'); dv=mat('duvar',t['duvar'],'plastik'); tv=mat('tavan',t['tavan'],'plastik'); L=f1-f0; fo=(f0+f1)/2; z=np.linspace(f0-.004*(f1>.5),f1+.004*(f1<.5),3)   # iki yarı birazcık üst üste biner, aradan gök sızmaz
    for s in yanlar:
        n0=len(NES)
        for i in range(round(L/PEN)): pencere(t,f0+PEN*(i+.5),0)
        yama([[(duvar_l(t,1.47)+.005,1.47,f)]+[(duvar_l(t,u),u,f) for u in(1.50,1.64,1.78,1.90,2.02)] for f in z],dv,ters=True,yum=50); W=duvar_l(t,2.02)
        yama([[(duvar_l(t,u)-.010,u,f) for u in(0,.03,.12,.25,.37)]+[(duvar_l(t,.375)+.012,.375,f)] for f in z],mat('altderi',t['kabuk'],'deri',kon=.06),ters=True)
        for k in range(int(L/.8)+1): f=min(f0+k*.8,f1); yama([[(duvar_l(t,u)-.0125,u,f+q) for u in(0,.12,.25,.37)] for q in(-.004,.004)],mat('dikis','#8c7452'),ters=True,yum=0)
        w=duvar_l(t,.60); kutu((w-.07,.60,fo),(.16,.030,L),ah,.008); kutu((w-.151,.582,fo),(.010,.008,L),pr,.002)
        yz([[(l,u,f) for l,u in((W+.02,2.012),(W,2.02),(1.95,2.030),(1.90,2.037),(1.885,2.050),(1.90,2.065),(1.96,2.067))] for f in z],tv,(-.3,-1,0),yum=60); kutu((1.888,2.0505,fo),(.008,.006,L),pr,.002)
        kutu((duvar_l(t,1.488)+.001,1.488,fo),(.014,.030,L),pr,.002)   # duvar ek yerini örten çıta
        yz([[(l,2.072,f) for l in(1.91,1.95)] for f in(f0,f1)],mat('led','#ffd9a8',isima=3.2),(0,1,0),yum=0)
        yz([[(l,u,f) for l,u in((1.96,2.067),(1.975,2.12),(1.94,2.19),(1.82,2.255),(1.60,2.295),(1.2,2.318),(.6,2.325),(0,2.325))] for f in z],tv,(0,-1,0),yum=60)
        for k in range(round(L/.8)): f=f0+.4+k*.8; boru((1.05,2.320,f),(1.05,2.302,f),.032,pr,16); boru((1.05,2.303,f),(1.05,2.3015,f),.023,mat('oku','#fff1da',isima=2.6),14)
        yama([[(l,0,f) for l in(0,.9,1.8,2.79)] for f in z],mat('hali',t['hali'],'hali'),yum=0,ters=True)
        if s<0:
            for o in NES[n0:]: o.data.transform(__import__('mathutils').Matrix.Scale(-1,4,(1,0,0))); o.data.flip_normals()
    kutu((0,2.321,fo),(.07,.012,L),ah,.003) if len(yanlar)>1 else kutu((.0175,2.321,fo),(.035,.012,L+.002),ah,0)   # aynalanınca üst üste binmesin
def cicek(l,u,f,tohum=6,k=1.):
    boru((l,u,f),(l,u+.16*k,f),.045*k,mat('vazo','#efe9df'),18); rg=np.random.default_rng(tohum)
    for i in range(14):
        a,b=rg.uniform(0,6.28),rg.uniform(.2,1); c=(l+k*.10*b*math.cos(a),u+k*(.33-.09*b*b+rg.uniform(-.015,.015)),f+k*.11*b*math.sin(a)); boru((l,u+.15*k,f),c,.0025,mat('sap','#4d6a3a'),5); m=mat('cicek','#f3e7dd') if i%3 else mat('cicek2','#c98a80'); r=k*rg.uniform(.050,.068); don(yastik(r,r*.8,r,r*.38,(2,2,2),m),m,c,rg.uniform(0,90))
def dev_on(t):   # f=0..SL: solda karşılıklı berjerler, sağda kanepe, ön duvarda televizyon ve konsol
    ah=mat('ahsap',t['ahsap'],'ahsap'); pr=mat('piring','#94703c'); ek=mat('ekcer','#111214'); mr=mat('mermer','#e6e0d6'); dr=mat('deri',t['deri'],'deri',kon=.07); po=mat('porselen','#f4f0e8'); kabuk_d(t,0,SL)
    berjer(t,2.08,.46,0); berjer(t,2.08,2.62,180); kutu((2.18,.700,1.54),(.66,.030,.66),ah,.010); kutu((2.18,.6835,1.54),(.646,.010,.646),pr,.003); boru((2.18,.03,1.54),(2.18,.69,1.54),.035,pr,18); boru((2.18,0,1.54),(2.18,.025,1.54),.20,ah,28)
    lamba(2.40,.715,1.54,.72); boru((2.06,.715,1.36),(2.06,.719,1.36),.075,po,22); boru((2.06,.719,1.36),(2.06,.765,1.36),.034,po,18); boru((2.06,.758,1.36),(2.06,.7655,1.36),.029,mat('kahve','#3a2012'),16); kutu((2.12,.722,1.71),(.20,.012,.15),mat('kitap','#24513f','kumas'),.003); kutu((2.12,.7295,1.71),(.185,.004,.135),mat('kagit','#eee7d8'),.001); bardak(1.96,.715,1.62)
    yastikcik(t,(2.10,.66,2.42),180,mat('ortu',t['ortu'],'kumas',kon=.12),.32)
    kanepe(t,-1,1.42,.36,2.84)
    # sehpa: mermer tabla, pirinç ayak
    boru((-1.36,.385,1.60),(-1.36,.410,1.60),.34,mr,40); boru((-1.36,.372,1.60),(-1.36,.385,1.60),.325,pr,40); boru((-1.36,.03,1.60),(-1.36,.375,1.60),.040,pr,18); boru((-1.36,0,1.60),(-1.36,.03,1.60),.20,pr,30); cicek(-1.44,.410,1.70,9,.72); kutu((-1.26,.418,1.48),(.20,.016,.15),mat('kit0','#24513f','kumas'),.003); kutu((-1.26,.433,1.48),(.17,.014,.13),mat('kit2','#d8c7a8','kumas'),.003)
    # orta halı
    kutu((0,.004,1.6),(1.5,.008,2.5),mat('kilim','#a39683','hali'),.003); 
    for l in(-.70,.70): kutu((l,.0085,1.6),(.012,.002,2.36),mat('serit','#a98549'),.0005)
    for f in(.42,2.78): kutu((0,.0085,f),(1.412,.002,.012),mat('serit','#a98549'),.0005)
    # ön duvar
    f=SL-.03; yz([[(l,u,f) for l in(-2.80,0,2.80)] for u in(0,1.2,2.40)],ah,(0,0,-1),yum=0); kutu((0,1.45,f-.02),(1.42,.84,.035),ek,.010); levha((.685,1.845,f-.0395),(-1.37,0,0),(0,-.79,0),mat('ekran2','#ffffff',resim=RES+'/ekran2.png',isima=1.))
    for l in(-.80,.80): kutu((l,1.2,f-.008),(.012,2.26,.014),pr,.003)
    kutu((0,.36,f-.20),(1.70,.60,.38),ah,.012); kutu((0,.675,f-.205),(1.76,.030,.42),mr,.008); kutu((0,.656,f-.205),(1.74,.008,.41),pr,.002); kutu((0,.03,f-.19),(1.60,.06,.32),ek,.004)
    for k in range(4): kutu((-.63+k*.42,.36,f-.394),(.40,.52,.012),ah,.004); kutu((-.63+k*.42+(.14 if k%2==0 else -.14),.42,f-.404),(.012,.16,.012),pr,.003)
    lamba(-.66,.690,f-.20,1.0); lamba(.66,.690,f-.20,1.0); kv=mat('metal','#a8abac'); boru((.28,.690,f-.20),(.28,.85,f-.20),.080,kv,26); boru((.28,.85,f-.20),(.28,.858,f-.20),.087,pr,26); boru((.28,.846,f-.20),(.28,.859,f-.20),.074,mat('buz','#dfe8ea'),22); boru((.27,.84,f-.20),(.235,.94,f-.22),.034,mat('sise','#27402c'),14); boru((.235,.94,f-.22),(.21,1.02,f-.235),.016,mat('altin','#b8903f'),12); bardak(.08,.690,f-.24,.10); bardak(-.02,.690,f-.20,.10)
    for s in(1,-1):   # iki yanda kapı: solda gardırop, sağda giriş
        kutu((s*1.32,1.0,f-.010),(.72,1.98,.02),mat('kapi','#c9bba4','deri',kon=.05),.008); kutu((s*1.32,2.005,f-.012),(.776,.026,.045),pr,.005)
        for l in(-.375,.375): kutu((s*1.32+l,1.0,f-.012),(.026,2.0,.045),pr,.005)
        for u in(.52,1.0,1.48): kutu((s*1.32,u,f-.0215),(.70,.006,.004),pr,.001)
        kutu((s*1.05,1.02,f-.055),(.11,.018,.014),pr,.005); boru((s*1.02,1.02,f-.02),(s*1.02,1.02,f-.055),.010,pr,10)
    levha((-1.15,1.72,f-.0215),(-.34,0,0),(0,-.085,0),mat('ad','#ffffff',resim=RES+'/ad.png'))
def dev_arka(t):   # f=-SL..0: çift kişilik yatak, başlık, komodinler, çıtalı ara bölme
    ah=mat('ahsap',t['ahsap'],'ahsap'); pr=mat('piring','#94703c'); dr=mat('deri',t['deri'],'deri',kon=.07); vr=mat('ortu',t['ortu'],'kumas',kon=.12); kr=mat('krem','#e4d8c3','kumas',kon=.07); yb=mat('carsaf','#f3eee4','kumas',kon=.05); yo=mat('yorgan','#d9ccb6','kumas',kon=.06); mr=mat('mermer','#e6e0d6'); kabuk_d(t,-SL,0)
    kutu((0,.006,-1.55),(3.1,.012,2.55),mat('kilim','#a39683','hali'),.004)
    # yatak
    f0=-3.02; bo=2.06; fo=f0+bo/2; W=1.82; kutu((0,.06,fo),(W-.10,.10,bo-.10),mat('ekcer','#111214'),.004); koy(yastik(W+.10,.22,bo+.06,.05,(8,1,8),dr),dr,(0,.215,fo+.02)); kutu((0,.115,fo+.02),(W+.03,.014,bo),pr,.003); koy(yastik(W,.24,bo,.07,(8,1,8),yb),yb,(0,.42,fo))
    rg=np.random.default_rng(5); fz=rg.uniform(0,6.3,8)
    kv=lambda x,z:.011*math.sin(5*x+6*z+fz[0])+.009*math.sin(11*z-7*x+fz[1])+.007*math.sin(15*x+8*z+fz[2])+.005*math.sin(23*x-13*z+fz[3])
    koy(yastik(W+.10,.30,1.44,.07,(26,2,20),yo,lambda x,y,z,A,Bb,c:(x*(1+.012*math.sin(9*z+fz[4])*(abs(A)>.9)),y+(kv(x,z)+.030*(1-A*A))*(Bb>0),z+.012*math.sin(7*x+fz[5])*(c>.9))),yo,(0,.435,-1.64))
    koy(yastik(W+.12,.11,.26,.045,(26,1,4),yb,lambda x,y,z,A,Bb,c:(x,y+(kv(x,z-.56)+.030*(1-A*A))*(Bb>0),z+.010*math.sin(6*x+fz[6]))),yb,(0,.565,-2.20))
    koy(yastik(W+.15,.32,.46,.05,(26,2,7),vr,lambda x,y,z,A,Bb,c:(x,y+(kv(x,z+.34)+.030*(1-A*A))*(Bb>0)+.006*math.sin(38*z)*(Bb>0),z+.014*math.sin(5*x+fz[7]))),vr,(0,.462,-1.30))
    def ys(w,h,d,m,c,yon,ac): don(yastik(w,h,d,min(d,h)*.42,(8,6,1),m,lambda x,y,z,A,Bb,q:(x*(1-.06*Bb*Bb),y*(1-.07*A*A),z*(1-.60*max(abs(A),abs(Bb))**4))),m,c,yon,ac)
    for s in(1,-1): ys(.74,.50,.19,yb,(s*.45,.76,-2.86),0,-.30); ys(.66,.42,.18,kr,(s*.46,.71,-2.66),s*-3,-.45); ys(.42,.42,.15,vr,(s*.30,.71,-2.49),s*7,-.50)
    ys(.50,.28,.13,dr,(0,.655,-2.33),0,-.60)
    # arka duvar: ceviz, dikey deri başlık, üstünde gizli ışık
    f=-SL+.03; yz([[(l,u,f) for l in(-2.80,0,2.80)] for u in(0,1.2,2.40)],ah,(0,0,1),yum=0)
    for k in range(9): don(yastik(.312,1.02,.075,.030,(4,5,1),dr),dr,((k-4)*.316,.93,f+.036),0)
    kutu((0,1.455,f+.045),(2.90,.022,.085),ah,.006); kutu((0,1.443,f+.088),(2.88,.006,.004),pr,.001); yz([[(l,1.468,f+q) for l in(-1.40,1.40)] for q in(.03,.07)],mat('led','#ffd9a8',isima=3.2),(0,1,0),yum=0)
    for l in(-1.47,1.47): kutu((l,1.2,f+.008),(.012,2.3,.014),pr,.003)
    for k in range(3): boru((-.42+k*.42,1.88,f+.004),(-.42+k*.42,1.88,f+.016),.155-.03*(k!=1),pr,40); boru((-.42+k*.42,1.88,f+.015),(-.42+k*.42,1.88,f+.019),.143-.03*(k!=1),mat('tablo%d'%k,('#c9b48f','#2c5247','#a5785a')[k],'kumas'),40)
    for s in(1,-1):   # komodin
        kutu((s*1.26,.29,-2.93),(.50,.46,.42),ah,.012); kutu((s*1.26,.535,-2.93),(.54,.028,.46),mr,.008); kutu((s*1.26,.517,-2.93),(.52,.008,.45),pr,.002); kutu((s*1.26,.03,-2.93),(.42,.06,.36),mat('ekcer','#111214'),.004)
        for u in(.18,.39): kutu((s*1.26,u,-2.715),(.46,.19,.012),ah,.004); kutu((s*1.26,u+.055,-2.705),(.13,.010,.012),pr,.003)
        lamba(s*1.24,.549,-2.96,1.25)
    kutu((-1.36,.560,-2.82),(.13,.022,.18),mat('kit1','#6d3520','kumas'),.003); kutu((-1.36,.580,-2.82),(.11,.018,.16),mat('kit2','#d8c7a8','kumas'),.003); bardak(1.40,.549,-2.80,.085,None); cicek(1.09,.549,-2.80,4,.55)
    # yatak ucu bankı, tepsi
    koy(yastik(1.36,.13,.42,.050,(9,1,4),dr,lambda x,y,z,A,Bb,c:(x,y+.012*(1-A*A)*(1-c*c)*(Bb>0),z)),dr,(0,.41,-.66)); kutu((0,.335,-.66),(1.30,.030,.37),ah,.006)
    for l in(-.58,.58):
        for q in(-.13,.13): boru((l,0,-.66+q),(l,.325,-.66+q),.014,pr,10)
    kutu((.28,.492,-.66),(.42,.016,.28),ah,.005); kutu((.28,.5,-.66),(.40,.006,.26),mat('metal2','#b9a77e'),.002); po=mat('porselen','#f4f0e8'); boru((.20,.503,-.68),(.20,.560,-.68),.033,po,18); boru((.36,.503,-.64),(.36,.590,-.64),.045,po,20); boru((.36,.590,-.64),(.36,.605,-.64),.018,pr,12)
    # iki yanda duvar boyu alçak dolap
    for s in(1,-1):
        kutu((s*2.42,.31,-1.55),(.40,.54,1.90),ah,.010); kutu((s*2.42,.590,-1.55),(.43,.026,1.94),mr,.006); kutu((s*2.21,.572,-1.55),(.006,.008,1.92),pr,.002)
        for k in range(4): kutu((s*2.214,.30,-2.263+k*.475),(.012,.46,.455),ah,.004); kutu((s*2.204,.40,-2.263+k*.475),(.010,.012,.14),pr,.003)
    cicek(2.40,.603,-.86,12,.85); kutu((-2.40,.618,-1.0),(.18,.028,.25),mat('kit0','#24513f','kumas'),.003); kutu((-2.40,.643,-1.0),(.16,.022,.22),mat('kit2','#d8c7a8','kumas'),.003); ys(.30,.30,.12,kr,(-2.42,.75,-2.2),90,-.25)
    # çıtalı ara bölme: ortası geçit
    for s in(1,-1):
        kutu((s*1.99,.05,-.04),(1.36,.10,.09),ah,.006); kutu((s*1.32,1.16,-.04),(.05,2.30,.10),ah,.006); kutu((s*1.292,1.16,-.04),(.006,2.30,.05),pr,.002)
        for k in range(12): l=1.42+k*.105; h=min(2.30,.20+math.sqrt(max(0,2.75**2-(l+.03)**2))); h=min(h,2.29 if l<1.75 else 2.24 if l<1.88 else h); kutu((s*l,h/2,-.04),(.030,h,.075),ah,.003)
    kutu((0,2.305,-.04),(2.70,.05,.10),ah,.006)
def salon_yap(t,oz,by):   # iki parçayı kur, ışığı birlikte pişir
    TK='tek' in t; (dev_on if TK else salon_on)(t); a=birlestir(list(NES),'bolme'); (dev_arka if TK else salon_arka)(t); u=birlestir(list(NES),'uc'); print('ucgen',[sum(len(p.vertices)-2 for p in o.data.polygons) for o in(a,u)],flush=True)
    if not TK: k=bpy.data.objects.new('kop',a.data); k.scale=(-1,1,1); bpy.context.collection.objects.link(k)
    cam=[]; led=[]; n=round(SL/PEN)
    for s in(1,-1):
        for i in range(-n,n): cam.append(((s*(duvar_l(t,PU)+.15),PU+.01,PEN*(i+.5)),(-s,-.28,0),.22,.33,9))
        if TK:
            for i in range(-2,2): led.append(((s*1.93,2.11,i*1.6+.8),(-s*.6,.75,0),1.6,.05,9)); led.append(((s*2.55,.565,i*1.6+.8),(-s*.4,-1,0),1.6,.03,1.2))
            for i in range(-4,4): led.append(((s*1.05,2.29,i*.8+.4),(0,-1,0),.06,.06,4))
            led.append(((s*1.24,.88,-2.88),(0,-1,.2),.08,.08,1.6)); led.append(((s*1.24,1.16,-2.96),(0,.5,-1),.08,.08,1.2)); led.append(((s*.66,1.46,-3.12),(0,.9,.35),1.25,.03,3.5)); led.append(((s*.62,1.02,3.0),(0,-1,-.3),.06,.06,.9)); continue
        for i in range(-2,2): led.append(((s*.80,1.80,i*1.6+.8),(-s*.6,.75,0),1.6,.05,6)); led.append(((s*1.09,.565,i*1.6+.8),(-s*.4,-1,0),1.6,.03,.9))
        for i in range(-4,4): led.append(((s*.44,1.97,i*.8+.4),(0,-1,0),.06,.06,2.2))
        led.append(((s*1.0,.92,1.54),(-s*.5,-1,0),.06,.06,.8)); led.append(((s*.68,1.60,SL-.10),(0,-.2,-1),.06,.12,1.4))
    for f in() if TK else(-2.42,-.70): led.append(((-.84,1.10,f),(.6,-1,0),.08,.08,1.6)); led.append(((-.96,1.13,f),(-1,.3,0),.08,.08,.7))
    isiklar(GOK_,(.86,.93,1),cam); isiklar(LAM_,(1,.74,.48),led)
    for o in(a,u): o.cycles.shadow_terminator_offset=.15; o.cycles.shadow_terminator_geometry_offset=.2
    atlas(a,.0021); atlas(u,.0021); return a,u,pisir(a,by,oz),pisir(u,by,oz)
# ---------- pişirme ----------
# ---------- süpersonik kabin ----------
def koltuk_h(t,l,f0,ic):   # ince deri koltuk: yatay dikişli sırt, lacivert kabuk, arkasında geniş ekran
    dr=mat('deri',t['deri'],'deri',kon=.06); kb=mat('kabuk',t['kabuk'],'plastik'); gm=mat('gumus','#b9bfc6'); dk=mat('dikis','#8f8778'); tr=mat('turuncu','#b5602c','deri',kon=.06); w=.455; eg=.24
    dik=lambda u:-(u-.42)*eg
    def otur(x,y,z,a,b,c): return(x,y+.014*(1-a*a)*(1-c*c)*(b>0)-.018*max(0,(abs(a)-.72)/.28)*(b>0)-.035*max(0,c-.35)**1.5*(b>0),z)
    koy(yastik(w,.14,.50,.048,(6,1,6),dr,otur,sil=((2,-1),)),dr,(l,.41,f0+.265))
    def sirt(x,y,z,a,b,c): return(x*(1-.05*max(0,b)),y,z+(.022*math.exp(-((b+.45)/.35)**2)-.014*(1-a*a)+.034*abs(a)**3)*(c>0)+dik(.76+y))
    koy(yastik(w-.012,.60,.085,.036,(6,7,1),dr,sirt,sil=((2,-1),(1,-1))),dr,(l,.76,f0+.012))
    def bas(x,y,z,a,b,c): return(x*(1-.12*abs(b)**3),y,z+(.055*abs(a)**2.4+.010*(b<0)*(1-a*a))*(1 if c>0 else .6)+dik(1.145+y))
    koy(yastik(.385,.225,.075,.035,(7,3,1),dr,bas,sil=((2,-1),)),dr,(l,1.145,f0+.048))
    for u in(.60,.71,.82,.93): koy(yastik(w-.07,.006,.006,.0025,(6,1,1),dk,lambda x,y,z,a,b,c:(x,y,z+dik(u+y)+.034*abs(a)**3-.012*(1-a*a)+.022*math.exp(-(((u-.76)/.3+.45)/.35)**2))),dk,(l,u,f0+.055))
    koy(yastik(.30,.016,.012,.005,(5,1,1),tr,lambda x,y,z,a,b,c:(x,y,z+dik(1.02+y)+.03*abs(a)**3)),tr,(l,1.02,f0+.046))
    # kabuk: tek parça, yanlara sarılır
    def arka(x,y,z,a,b,c): u=.79+y; return(x*(1-.13*max(0,b)**4),y,z+dik(u)+.040*abs(a)**4-.010*(1-a*a)*(c<0))
    koy(yastik(w+.030,.94,.032,.015,(6,6,1),kb,arka,sil=((2,1),)),kb,(l,.79,f0-.050))
    n=np.array([0,-1,eg])/math.hypot(1,eg); P=lambda u,dx,ge:np.array([l+dx,u,f0-.050+dik(u)-.024-ge]); eger=lambda x,y,z,a,b,c:(x,y,z-y*eg)
    kutu(P(1.02,0,.006),(.330,.205,.012),mat('ekcer','#0d1016'),.006,eger); levha(P(1.113,.152,.0135),(-.304,0,0),n*.186,mat('ekran3' if ic else 'ekran','#ffffff',resim=RES+('/ekran3.png' if ic else '/ekran.png'),isima=1.05))
    kutu(P(.895,0,.010),(.36,.006,.014),gm,.002); kutu(P(.76,0,.008),(.37,.235,.014),mat('tepsi','#33425a','plastik'),.010,eger); kutu(P(.862,0,.017),(.06,.014,.010),gm,.003)
    kutu(P(.50,0,.012),(.36,.18,.02),mat('cep','#1a2433','deri'),.009,lambda x,y,z,a,b,c:(x,y,z-y*eg-.014*(1-a*a)*(b>.5))); levha(P(.655,.075-ic*.10,.004),(-.13,0,0),n*.11,mat('kart','#ffffff',resim=RES+'/kart.png'))
    kc=mat('kemer','#1b222d'); yama([[(l+x,.496+.012*(1-(x/.2)**2),f0+.21+.05*math.cos(x*8)+d) for d in(-.024,.024)] for x in np.linspace(-.2,.2,9)],kc,yum=80); kutu((l+.02,.513,f0+.265),(.052,.010,.05),gm,.004)
def kolluk_h(t,l,f0,gen):
    dr=mat('deri',t['deri'],'deri',kon=.06); kb=mat('kabuk',t['kabuk'],'plastik'); gm=mat('gumus','#b9bfc6')
    koy(yastik(gen,.034,.42,.015,(2,1,4),dr,lambda x,y,z,a,b,c:(x,y-.014*max(0,c)**3,z)),dr,(l,.655,f0+.18)); kutu((l,.632,f0+.18),(gen-.004,.008,.41),gm,.002); koy(yastik(gen-.012,.40,.36,.014,(1,2,2),kb,lambda x,y,z,a,b,c:(x,y,z-.07*max(0,-b)*(c>0))),kb,(l,.43,f0+.13))
def bolme_h(t):
    dv=mat('duvar',t['duvar'],'plastik'); tv=mat('tavan',t['tavan'],'plastik'); ob=mat('dolap','#ecebe7','plastik'); kb=mat('kabuk',t['kabuk'],'plastik'); gm=mat('gumus','#b9bfc6'); z=lambda n:np.linspace(0,D,n); ek=mat('ekcer','#0d1016'); led=mat('ledsoguk','#e4ecff',isima=3.0)
    for i in range(3): pencere(t,PEN*(i+.5),0)
    yama([[(duvar_l(t,u)-.012*(u<.35),u,f) for u in(.0,.03,.10,.20,.33)]+[(duvar_l(t,.345)-.018,.343,f),(duvar_l(t,.362)-.002,.362,f)] for f in z(3)],mat('alt','#34435a','kumas',olc=.6),ters=True)
    kutu((duvar_l(t,.372)-.004,.372,D/2),(.012,.014,D),gm,.003)
    for i in range(8): kutu((duvar_l(t,.12)-.012,.12,.2+i*.045),(.006,.08,.014),mat('izgara','#1b2432'),.002)
    # ince üst dolap: kapakları düz, altında ışıklı oluk
    alt=[(duvar_l(t,1.50)+.019,1.495),(1.25,1.522),(1.12,1.540),(.96,1.552),(.90,1.556)]; yama([[(l,u,f) for l,u in alt] for f in z(3)],ob,ters=True,yum=50)
    kap=[(.90,1.556),(.872,1.562),(.848,1.582),(.828,1.62),(.815,1.67),(.808,1.72),(.810,1.752),(.822,1.768)]
    for a in(0,1):
        yama([[(l,u,f) for l,u in kap] for f in(a*KP+.003,a*KP+KP/2,a*KP+KP-.003)],ob,ters=True,yum=50); yama([[(l+.006,u+.002,f) for l,u in kap] for f in(a*KP-.02,a*KP+.02)],mat('aralik','#4d535c'),ters=True); kutu((.8405,1.590,a*KP+KP/2),(.012,.012,.20),gm,.004); levha((.885,1.5585,a*KP+.14),(0,0,-.09),(.030,-.003,0),mat('no','#c9ccd2'))
    yama([[(l,u,f) for l,u in((.822,1.768),(.87,1.772),(.90,1.79),(.905,1.815),(.885,1.835),(.86,1.842))] for f in z(2)],ob,ters=True,yum=60); yama([[(l,u,f) for l,u in((.885,1.7785),(.838,1.7745))] for f in z(2)],led,yum=0)
    # tavan: tek kavis, içinde boydan boya iki ışık çizgisi
    yama([[(l,u,f) for l,u in((.86,1.842),(.80,1.893),(.70,1.937),(.56,1.970),(.42,1.988),(.335,1.995))] for f in z(3)],tv,ters=True,yum=60); yama([[(l,u,f) for l,u in((.335,1.995),(.332,2.006),(.308,2.006),(.305,1.997))] for f in z(2)],gm,ters=True,yum=0); yama([[(l,2.0045,f) for l in(.331,.309)] for f in z(2)],led,ters=True,yum=0); yama([[(l,u,f) for l,u in((.305,1.997),(.15,2.004),(0,2.006))] for f in z(3)],tv,ters=True,yum=60)
    # taban
    yama([[(l,0,f) for l in(0,.08,.20,.225,.6,1.0,1.29)] for f in z(3)],mat('hali',t['hali'],'hali'),yum=0,ters=True); yama([[(l,.0025,f) for l in(.212,.222)] for f in z(2)],mat('serit','#aab4c2',isima=.25),ters=True,yum=0)
    for a in(0,1):
        f=a*KP+.50; kutu((1.05,1.541,f),(.30,.010,.17),mat('psu','#c3c7cc','plastik'),.004)
        for k in range(2): l=.99+k*.12; boru((l,1.538,f+.035),(l,1.528,f+.035),.018,ek,14); boru((l,1.529,f+.035),(l,1.5275,f+.035),.012,mat('oku','#fff1da',isima=2.6),14); boru((l,1.538,f-.04),(l,1.522,f-.04),.020,gm,14); boru((l,1.523,f-.04),(l,1.5205,f-.04),.011,ek,12)
    for a in(0,1):
        f0=a*KP+.22
        for k,l in enumerate((.515,1.010)): koltuk_h(t,l,f0,(a+k)%2)
        for l,g in((.262,.050),(.7625,.056),(1.262,.040)): kolluk_h(t,l,f0,g)
        mt=mat('metal','#9aa1a9')
        for l in(.42,1.10): kutu((l,.17,f0+.20),(.035,.34,.07),mt,.006,lambda x,y,z,a,b,c:(x,y,z-.10*b)); kutu((l,.012,f0+.24),(.06,.02,.50),mt,.005)
def uc_h(t):   # iki uçta da aynı: lacivert duvar, bir yanda geniş ekran, bir yanda ad ve hız çizgileri; ortada geçit ve kapı
    ah=mat('ahsap',t['ahsap'],'deri',kon=.05); gm=mat('gumus','#b9bfc6'); dv=mat('duvar',t['duvar'],'plastik'); ek=mat('ekcer','#0d1016'); A=.32; H=1.92; T0=2.16; Y=(0,0,-1); led=mat('ledsoguk','#e4ecff',isima=3.0)
    yz([[(l,u,0) for l in(-A,A)] for u in(H,T0)],ah,Y,yum=0)
    for s in(1,-1):
        us=np.linspace(0,T0,12); yz([[(s*(A+(math.sqrt(max(.02,1.53**2-(u-.8)**2))+.01-A)*q),u,0) for q in(0,.5,1)] for u in us],ah,Y,yum=0)
        kutu((s*A,H/2,.0),(.026,H,.06),gm,.005); yz([[(s*A,u,f) for u in(0,1,H)] for f in(.03,.6,1.25)],dv,(-s,0,0),yum=0); yz([[(s*(A+.020),u,-.004) for u in(.05,H-.05)],[(s*(A+.028),u,-.004) for u in(.05,H-.05)]],led,Y,yum=0)
    kutu((0,H,.0),(2*A+.026,.026,.06),gm,.005)
    # sol: dünya kavisi ekranı; sağ: ad ve hız çizgileri
    kutu((.82,1.27,-.014),(.80,.50,.026),ek,.009); levha((.82+.385,1.505,-.0285),(-.77,0,0),(0,-.47,0),mat('ekran3','#ffffff',resim=RES+'/ekran3.png',isima=1.05))
    levha((-.60,1.46,-.006),(-.50,0,0),(0,-.125,0),mat('ad2','#ffffff',resim=RES+'/ad2.png'))
    for k in range(5):   # incelen kavisli çizgiler
        x=np.linspace(0,1,15); u=lambda q:1.24-.045*k-.10*q**2.2*(1+.25*k); g=lambda q:.0065*(1-q)+.0012; yz([[(-(.40+(.92-.05*k)*q),u(q)+e*g(q),-.005) for q in x] for e in(-1,1)],gm if k else mat('turuncu','#b5602c','deri',kon=.06),Y,yum=0)
    for s in(1,-1): kutu((s*.86,.60,-.10),(.86,.026,.20),mat('raf','#d9dadb'),.006); kutu((s*.86,.31,-.06),(.80,.54,.11),mat('kabuk',t['kabuk'],'plastik'),.010); kutu((s*.86,.585,-.198),(.86,.006,.006),gm,.002)
    yama([[(l,0,f) for l in(-A,0,A)] for f in(0,.6,1.25)],mat('hali',t['hali'],'hali'),ters=True,yum=0); yz([[(l,H,f) for l in(-A,0,A)] for f in(0,.6,1.25)],mat('tavan',t['tavan'],'plastik'),(0,-1,0),yum=0); yz([[(l,u,1.25) for l in(-A,0,A)] for u in(0,1,H)],dv,Y,yum=0)
    kutu((0,.94,1.235),(.56,1.84,.03),mat('kapi','#c4c8cd','plastik'),.012); kutu((-.20,.98,1.205),(.10,.03,.03),gm,.008); kutu((0,1.56,1.217),(.14,.09,.008),ek,.004); yz([[(l,H-.006,f) for l in(-.10,.10)] for f in(.35,.95)],led,(0,-1,0),yum=0)
# ---------- bölgesel turboprop ----------
def bolme_p(t):
    dv=mat('duvar',t['duvar'],'plastik'); tv=mat('tavan',t['tavan'],'plastik'); ob=mat('dolap','#f1ebe0','plastik'); ah=mat('ahsap',t['ahsap'],'ahsap'); mt=mat('metal','#9a958c'); z=lambda n:np.linspace(0,D,n); ek=mat('ekcer','#111214'); led=mat('led','#ffd9a8',isima=3.2)
    for i in range(3): pencere(t,PEN*(i+.5),0)
    yama([[(duvar_l(t,u)-.012*(u<.35),u,f) for u in(.0,.03,.10,.20,.33)]+[(duvar_l(t,.345)-.018,.343,f),(duvar_l(t,.362)-.002,.362,f)] for f in z(3)],mat('alt','#8f8576','kumas',olc=.6),ters=True)
    kutu((duvar_l(t,.385)-.006,.385,D/2),(.018,.045,D),ah,.004)   # pencere altında meşe çıta
    for i in range(7): kutu((duvar_l(t,.12)-.012,.12,.2+i*.05),(.006,.08,.016),mat('izgara','#4a463f'),.002)
    # üst dolap: yuvarlak karınlı, altında meşe şerit
    alt=[(duvar_l(t,1.50)+.019,1.495),(1.25,1.520),(1.12,1.532),(.98,1.540)]; yama([[(l,u,f) for l,u in alt] for f in z(3)],ob,ters=True,yum=50); yama([[(l,u,f) for l,u in((.98,1.540),(.93,1.545),(.895,1.552))] for f in z(2)],ah,ters=True,yum=50)
    kap=[(.895,1.552),(.856,1.562),(.822,1.590),(.798,1.632),(.786,1.68),(.788,1.722),(.802,1.752),(.822,1.768)]
    for a in(0,1):
        yama([[(l,u,f) for l,u in kap] for f in(a*KP+.003,a*KP+KP/2,a*KP+KP-.003)],ob,ters=True,yum=60); yama([[(l+.006,u+.002,f) for l,u in kap] for f in(a*KP-.02,a*KP+.02)],mat('aralik','#6b6256'),ters=True); koy(yastik(.014,.030,.15,.006,(1,1,1),mt),mt,(.806,1.610,a*KP+KP/2)); levha((.93,1.5420,a*KP+.14),(0,0,-.09),(.028,-.003,0),mat('no','#efe6d6'))
    yama([[(l,u,f) for l,u in((.822,1.768),(.87,1.772),(.90,1.79),(.905,1.815),(.885,1.835),(.86,1.842))] for f in z(2)],ob,ters=True,yum=60); yama([[(l,u,f) for l,u in((.885,1.7785),(.838,1.7745))] for f in z(2)],led,yum=0)
    # tavan: tek kavis, yuvarlak lambalar
    yama([[(l,u,f) for l,u in((.86,1.842),(.80,1.893),(.70,1.937),(.56,1.970),(.42,1.988),(.25,2.001),(0,2.006))] for f in z(3)],tv,ters=True,yum=60)
    for f in(.4,1.2):   # yarım daire: aynayla tamamlanır
        a=np.linspace(-math.pi/2,math.pi/2,13); yz([[(max(0,r*math.cos(q)),u,f+r*math.sin(q)) for q in a] for r,u in((.125,2.003),(.118,1.990),(.095,1.988))],mt,(0,-1,0),yum=40); yz([[(max(0,r*math.cos(q)),1.9885-.010*(1-(r/.095)**2),f+r*math.sin(q)) for q in a] for r in(.095,.06,.001)],mat('tavisik','#fff0dc',isima=2.2),(0,-1,0),yum=60)
    # taban: koridorda iki açık şerit
    yama([[(l,0,f) for l in(0,.08,.20,.225,.6,1.0,1.29)] for f in z(3)],mat('hali',t['hali'],'hali'),yum=0,ters=True)
    for l,g in((.205,.008),(.165,.003)): yama([[(l+q,.0025,f) for q in(-g,g)] for f in z(2)],mat('serit','#c9a36a'),ters=True,yum=0)
    for a in(0,1):
        f=a*KP+.50; kutu((1.09,1.527,f),(.28,.010,.17),mat('psu','#d3cabc','plastik'),.004)
        for k in range(2): l=1.03+k*.12; boru((l,1.524,f+.035),(l,1.513,f+.035),.018,ek,14); boru((l,1.514,f+.035),(l,1.5125,f+.035),.012,mat('oku','#fff1da',isima=2.6),14); boru((l,1.524,f-.04),(l,1.507,f-.04),.020,mt,14); boru((l,1.508,f-.04),(l,1.5055,f-.04),.011,ek,12)
    for a in(0,1):
        f0=a*KP+.22; ayak(t,f0,(.42,1.10),.28,1.25)
        for k,l in enumerate((.512,1.010)): koltuk(t,l,f0,k,a,False)
        for l in(.262,.761,1.259): kolluk(t,l,f0)
def uc_p(t):   # iki uçta da aynı: meşe duvar, solda dergilik ve lamba, sağda ad ve hostes koltuğu; ortada perdeli geçit
    ah=mat('ahsap',t['ahsap'],'ahsap'); pr=mat('piring','#b98f52'); dv=mat('duvar',t['duvar'],'plastik'); ek=mat('ekcer','#111214'); dr=mat('deri',t['deri'],'deri'); A=.33; H=1.92; T0=2.16; Y=(0,0,-1)
    yz([[(l,u,0) for l in(-A,A)] for u in(H,T0)],ah,Y,yum=0)
    for s in(1,-1):
        us=np.linspace(0,T0,12); yz([[(s*(A+(math.sqrt(max(.02,1.53**2-(u-.8)**2))+.01-A)*q),u,0) for q in(0,.5,1)] for u in us],ah,Y,yum=0)
        kutu((s*A,H/2,.0),(.028,H,.06),pr,.005); yz([[(s*A,u,f) for u in(0,1,H)] for f in(.03,.6,1.25)],dv,(-s,0,0),yum=0)
        for u in(.62,1.52): kutu((s*.83,u,-.005),(.92,.012,.014),pr,.003)
        boru((s*1.17,1.33,-.035),(s*1.17,1.45,-.035),.028,mat('aplik','#ffe2b8',isima=2.2),16); boru((s*1.17,1.31,-.035),(s*1.17,1.33,-.035),.032,pr,16); kutu((s*1.17,1.32,-.015),(.02,.02,.04),pr,.003)
        # toplanmış perde
        X=np.linspace(0,1,17); yz([[(s*(A-.01-.13*q),u,.16+.022*math.sin(q*math.pi*2*4)) for q in X] for u in(.02,1.0,H-.02)],mat('kumasperde','#2f6b66','kumas',kon=.1),Y,yum=70)
    kutu((0,H,.0),(2*A+.028,.028,.06),pr,.005); boru((-A,H-.03,.16),(A,H-.03,.16),.010,pr,10)
    levha((-.52,1.44,-.006),(-.46,0,0),(0,-.115,0),mat('ad3','#ffffff',resim=RES+'/ad3.png'))
    # solda dergilik: üç sıra
    R=['#24513f','#c9743a','#e8dfcd','#31506b','#a33d33','#d9b45a']
    for k in range(3):
        u=.74+k*.235; kutu((.76,u+.045,-.055),(.60,.10,.012),ah,.004); kutu((.76,u-.005,-.032),(.60,.012,.055),ah,.003); kutu((.76,u+.098,-.056),(.60,.006,.014),pr,.002)
        for j in range(3): kutu((.57+j*.19,u+.105,-.030),(.155,.205,.010),mat('dergi%d'%((k*3+j)%6),R[(k*3+j)%6]),.003); kutu((.57+j*.19,u+.175,-.0360),(.11,.022,.002),mat('dergiust','#f4efe6'),.0005)
    # sağda katlanır hostes koltuğu
    koy(yastik(.40,.62,.07,.030,(4,5,1),dr),dr,(-.76,.92,-.045)); koy(yastik(.40,.09,.30,.035,(4,1,3),dr),dr,(-.76,.50,-.16))
    for q in(-.10,.10): kutu((-.76+q,.92,-.083),(.032,.60,.004),mat('kemer','#23262a'),.001)
    for s in(1,-1): kutu((s*.80,.28,-.012),(.92,.46,.018),mat('alt2','#8f8576','kumas',olc=.6),.005)
    yama([[(l,0,f) for l in(-A,0,A)] for f in(0,.6,1.25)],mat('hali',t['hali'],'hali'),ters=True,yum=0); yz([[(l,H,f) for l in(-A,0,A)] for f in(0,.6,1.25)],mat('tavan',t['tavan'],'plastik'),(0,-1,0),yum=0); yz([[(l,u,1.25) for l in(-A,0,A)] for u in(0,1,H)],dv,Y,yum=0)
    kutu((0,.94,1.235),(.56,1.84,.03),mat('kapi','#d8d0c2','plastik'),.012); kutu((-.20,.98,1.205),(.10,.03,.03),pr,.008); kutu((0,1.56,1.217),(.14,.09,.008),ek,.004); yz([[(l,H-.006,f) for l in(-.10,.10)] for f in(.35,.95)],mat('tavisik','#fff0dc',isima=2.2),(0,-1,0),yum=0)
# ---------- helikopter: burna doğru daralan tek gövde, büyük camlar; sol yarı aynalanır, ortadakiler tek parça ----------
_th=np.linspace(0,math.pi/2,4000)
def hayar(w=1.,k=0.,a=-1.15,o=2.86):   # gövde ölçüsü: w yarım genişlik, k boyuna kaydırma, a..o arka ve ön uç
    global HW,HK,HA,HO,HS,_yl; HW,HK,HA,HO=w,k,a,o; q=np.stack([w*np.cos(_th)**.588,.83*np.sin(_th)**.588],1); _yl=np.r_[0,np.cumsum(np.linalg.norm(np.diff(q,axis=0),axis=1))]; HS=float(_yl[-1])
hayar()
def hy(f,s,d=0):   # gövde yüzeyi: f boy, s belden yukarı çevre (m); d dışarı kayma
    f0=f; f=f+HK; W=HW*(1-.5*(max(0,f-1.3)/1.6)**2.2); T=1.55-.75*(max(0,f-1)/1.9)**1.7
    if s>=0: a=np.interp(s,_yl,_th); p=np.array([W*max(0,math.cos(a))**.588,.72+(T-.72)*math.sin(a)**.588,f0])
    else: q=-s/.72; p=np.array([W*(1-.05*q*q-.10*q**6),.72+s,f0])
    return p+hn(f0,s)*d if d else p
def hn(f,s):
    e=.004; s=min(max(s,.02),HS-.03) if s>=0 else s; a=hy(f+e,s)-hy(f-e,s); b=hy(f,s+e)-hy(f,s-e); n=np.cross(b,a); n/=np.linalg.norm(n)+1e-9; return n if np.dot(n,hy(f,s)-np.array([0,.72,f]))>0 else -n
def hic(o,cev=None):   # yüzü kabinin içine çevir; dönüş: çevrildi mi
    me=o.data; cev=cev if cev is not None else sum(p.area*p.normal.dot(Vector(B((0,.8,min(1.7,-p.center[1]))))-p.center) for p in me.polygons)<0
    if cev: me.flip_normals()
    return cev
def hyuz(f0,f1,s0,s1,m,nf=4,ns=5,d=0,yum=60): hic(yama([[hy(f,s,d) for s in np.linspace(s0,s1,ns)] for f in np.linspace(f0,f1,nf)],m,yum=yum))
HCAM=dict(arka=((-1.15,-.62,-.10,.76),(-.885,.33),.165,.27,3.4),kapi=((-.62,.62,-.10,.76),(0,.33),.53,.345,5),pilot=((.62,1.78,-.10,.76),(1.20,.33),.48,.345,5),tavan=((.62,1.78,.76,HS),(1.20,(.76+HS)/2+.02),.44,(HS-.76)/2-.105,5),on=((1.78,2.86,.02,HS),(2.31,(.02+HS)/2),.485,(HS-.02)/2-.042,7))
def hcam(ad,m,c):
    (f0,f1,s0,s1),(fc,sc),w,h,n=HCAM[ad]; N=96; a=np.linspace(0,2*math.pi,N,endpoint=False); se=lambda w,h:np.stack([np.sign(np.cos(a))*abs(np.cos(a))**(2/n)*w,np.sign(np.sin(a))*abs(np.sin(a))**(2/n)*h],1)
    k=np.stack([np.cos(a),np.sin(a)],1); k/=np.maximum(abs(k).max(1,keepdims=True),1e-9); y=.005; K=np.stack([np.where(k[:,0]>0,k[:,0]*(f1+y-fc),k[:,0]*(fc-f0+y)),np.where(k[:,1]>0,k[:,1]*(s1+(y if s1<HS-.01 else 0)-sc),k[:,1]*(sc-s0+y))],1)
    nk=lambda e,d:[hy(fc+x,min(sc+q,HS),d) for x,q in e]; R=[nk(se(w+x,h+x),d) for x,d in((-.030,.060),(-.026,.045),(-.014,.018),(-.004,.002),(.006,-.007),(.018,-.008),(.028,-.006),(.033,.001))]
    son=se(w+.033,h+.033)
    for q in(.5,1): R.append(nk(son*(1-q)+K*q,.002 if q<1 else .004))
    R=np.array(R); R=np.concatenate([R,R[:,:1]],1); hic(yama(R[:8],c,yum=75),hic(yama(R[7:],m,yum=60))); hic(yama([[*x,x[0]] for x in(nk(se(w-.040,h-.040),.052),nk(se(w-.026,h-.026),.052))],mat('conta','#1c1d1f'),yum=0))
def hserit(f0,f1,s0,s1,d,m,n=24):   # yüzeyi izleyen, kabarık ince bant
    B_=f1-f0<s1-s0; X=lambda i,q:(f0+(f1-f0)*q,s0+(s1-s0)*i/n) if B_ else (f0+(f1-f0)*i/n,s0+(s1-s0)*q); hic(yama([[hy(*X(i,q),dd) for q,dd in((0,.004),(0.02,-d*.7),(.12,-d),(.88,-d),(.98,-d*.7),(1,.004))] for i in range(n+1)],m,yum=50))
def heli_on(t):
    dv=mat('duvar',t['duvar'],'plastik'); tv=mat('tavan',t['tavan'],'plastik'); ko=mat('kabuk',t['kabuk'],'plastik'); cr=mat('cerceve','#d9d3c8','plastik'); ck=mat('cerceve2','#2e3134','plastik'); dr=mat('deri',t['deri'],'deri',kon=.07); pr=mat('piring','#94703c'); ah=mat('ahsap',t['ahsap'],'ahsap'); ek=mat('ekcer','#111214'); mt=mat('metal','#8f9294'); dk=mat('dikis','#d9b98c')
    hcam('arka',dv,cr); hcam('kapi',dv,cr); hcam('pilot',ko,ck); hcam('tavan',ko,ck); hcam('on',ko,ck)
    hyuz(-1.155,.625,.755,HS,tv,5,16); hyuz(1.775,HO,-.105,.025,ko,6,3); hyuz(-1.155,.625,-.72,-.095,dr,5,9); hyuz(.615,HO,-.72,-.095,ko,8,9)
    for f in(-.62,.62): hserit(f-.035,f+.035,-.70,HS,.014,ah if f<0 else ko,40)
    hserit(-1.14,.60,-.115,-.085,.016,ah); hserit(-1.14,.60,-.135,-.122,.006,pr)
    for k in range(6):   # kapı döşemesinde dikişli yastıklar
        f=-.50+k*.2; hserit(f-.0025,f+.0025,-.56,-.17,.003,dk,8)
    hserit(-.58,.58,.755,.80,.018,ah); hic(yama([[hy(f,s,-.021) for s in(.768,.787)] for f in np.linspace(-.56,.56,6)],mat('led','#ffd9a8',isima=3.2),yum=0))
    # kapı kolu, harita cebi, tutamak
    c=hy(.40,-.21,-.03); kutu(c,(.018,.050,.17),pr,.008); c=hy(.40,-.21,-.05); boru(c-[0,0,.06],c+[0,0,.055],.009,pr,12)
    c=hy(-.02,-.50,-.045); kutu(c,(.030,.20,.52),mat('cep','#74492f','deri',kon=.07),.010); kutu(c+[.004,.075,-.08],(.008,.17,.16),mat('harita1','#e9e2d0'),.002); kutu(c+[.006,.085,.10],(.006,.17,.13),mat('harita2','#24513f'),.002)
    a,b=hy(.62,.10,-.055),hy(.62,.50,-.055); boru(a,b,.012,dr,14); [boru(p,hy(.62,q,0),.010,pr,10) for p,q in((a,.10),(b,.50))]
    # tavan: okuma ışığı ve hava memesi
    for f in(-.55,.30):
        c,n=hy(f,1.10),hn(f,1.10); boru(c+n*.004,c-n*.012,.040,pr,20); boru(c-n*.012,c-n*.0135,.029,mat('oku','#fff1da',isima=2.6),18); c=hy(f+.12,1.10); n=hn(f+.12,1.10); boru(c+n*.004,c-n*.016,.026,mt,16); boru(c-n*.0155,c-n*.017,.014,ek,12)
    # taban, eşik
    yama([[(l,0,f) for l in(0,.4,hy(f,-.72)[0]+.01)] for f in np.linspace(HA,HO,12)],mat('hali',t['hali'],'hali'),yum=0,ters=True); kutu((.42,.006,.62),(.84,.012,.05),mt,.003)
    # arka duvar: deri kaplı, dikişli
    L=[hy(HA,s) for s in np.r_[np.linspace(-.72,-.02,8),np.linspace(0,HS,26)]]; yz([[(p[0]*q,p[1],HA) for q in(0,.5,1.01)] for p in L],dr,(0,0,1),yum=0)
    for l in(.18,.36,.54,.72,.90): kutu((l,.80,HA+.002),(.005,.98 if l<.85 else .72,.004),dk,.001)
    kutu((.45,1.335,HA+.012),(.92,.030,.024),ah,.005); kutu((.45,1.318,HA+.012),(.92,.006,.026),pr,.001)
    berjer(t,.53,-.66,0,.010); berjer(t,.53,.62,180,.010)
    # emniyet kemeri: çapraz ve bel
    kb=mat('kemer','#1f2225'); 
    for f,y in((-.66,1),(.62,-1)): koy(yastik(.47,.008,.045,.003,(12,1,1),kb,lambda x,y,z,A,Bb,c:(x,y+.022*(1-A*A)-.010*A**6,z)),kb,(.53,.518,f+y*.16)); kutu((.53,.546,f+y*.16),(.055,.012,.055),mt,.004)
    pilot_h(t)
def tasi(n0,sx,df):   # n0'dan sonra yapılan parçaları daralt ve boyuna kaydır
    for o in NES[n0:]:
        for v in o.data.vertices: v.co.x*=sx; v.co.y-=df
def kamlar(t):   # güneş lekesi için yan camlar: (orta z, yarım en, yarım boy, köşe üssü); tavan camı var mı
    if t['tip']=='tandem': return dict(acik=[t['R'],*t['S'],t['A'],t['B']])
    if t['tip']=='egit': egit_cam()
    if t['tip']=='ada' and 'sira0' not in HCAM: ada_cam()
    return dict(camlar=[[round(c[1][0],3),round(c[2]-.03,3),round(c[3]-.03,3),c[4]] for k,c in HCAM.items() if k not in('on','tavan')],tcam=int('tavan' in HCAM),**({'yarim':'%.3f'%(HW-.03)} if t['tip']=='egit' else {}))
def pilot_h(t):
    ek=mat('ekcer','#111214'); mt=mat('metal','#8f9294'); kd=mat('pilot','#55504a','deri',kon=.07); f=1.56; l=.46; ey=lambda u:-(u-.42)*.20
    kutu((l,.17,f),(.36,.30,.38),ek,.03); koy(yastik(.46,.13,.46,.045,(6,1,6),kd,lambda x,y,z,A,Bb,c:(x,y+(.014*(1-A*A)*(1-c*c)+.018*abs(A)**4)*(Bb>0),z)),kd,(l,.40,f)); koy(yastik(.46,.60,.11,.045,(7,7,1),kd,lambda x,y,z,A,Bb,c:(x*(1-.16*max(0,Bb)**2),y,z+ey(.74+y)+(.04*abs(A)**3)*(c>0))),kd,(l,.74,f-.25)); koy(yastik(.27,.17,.08,.035,(4,2,1),kd,lambda x,y,z,A,Bb,c:(x,y,z+ey(1.13+y))),kd,(l,1.13,f-.23)); [boru((l+q,1.0,f-.36),(l+q,1.10,f-.375),.008,mt,8) for q in(-.06,.06)]
    kutu((l,.74,f-.322),(.36,.42,.02),ek,.006,lambda x,y,z,A,Bb,c:(x,y,z+ey(.74+y)))
    boru((l,.02,f+.36),(l,.36,f+.34),.013,ek,12); boru((l,.36,f+.34),(l,.60,f+.24),.013,ek,12); koy(yastik(.045,.12,.050,.02,(1,2,1),ek),ek,(l,.64,f+.225)); boru((l-.27,.20,f-.05),(l-.27,.42,f+.22),.014,ek,12); boru((l-.27,.40,f+.20),(l-.27,.46,f+.27),.021,mat('tutamak','#26282b'),12)
    for q in(-.09,.09): kutu((l+q,.12,f+.66),(.07,.12,.02),mt,.005)
def kulaklik(c,yon):
    ek=mat('ekcer','#111214'); mt=mat('metal','#8f9294'); a=math.radians(yon); D3=lambda x,y,z:(c[0]+x*math.cos(a)+z*math.sin(a),c[1]+y,c[2]-x*math.sin(a)+z*math.cos(a)); q=np.linspace(0,math.pi,11); P=[(.078*math.cos(k),.060+.085*math.sin(k),0) for k in q]
    for i in range(10): boru(D3(*P[i]),D3(*P[i+1]),.0075,mat('bant2','#b27443','deri') if 1<i<8 else mt,8)
    for s in(1,-1): koy(yastik(.036,.085,.066,.016,(1,3,2),ek),ek,D3(s*.078,.045,0)); koy(yastik(.018,.075,.056,.008,(1,3,2),ek),mat('kulak','#24513f'),D3(s*.100,.045,0))
    boru(D3(.085,.02,.02),D3(.05,.004,.115),.003,mt,6); boru(D3(.055,.004,.105),D3(.040,.004,.128),.008,ek,8)
def heli_orta(t):
    ah=mat('ahsap',t['ahsap'],'ahsap'); pr=mat('piring','#94703c'); ek=mat('ekcer','#111214'); ko=mat('kabuk',t['kabuk'],'plastik'); mt=mat('metal','#8f9294'); dr=mat('deri',t['deri'],'deri',kon=.07); pn=mat('panel','#26292c','plastik')
    # arkada orta konsol: kulaklık, su şişeleri
    kutu((0,.27,-.70),(.27,.54,.62),ah,.012); kutu((0,.553,-.70),(.29,.026,.64),dr,.010); kutu((0,.535,-.70),(.278,.006,.626),pr,.001); kulaklik((0,.570,-.86),18)
    for q in(-.055,.055): boru((q,.566,-.50),(q,.574,-.50),.040,pr,20); boru((q,.560,-.50),(q,.70,-.50),.029,mat('su','#bcd3d6'),16); boru((q,.70,-.50),(q,.725,-.50),.014,mat('kapak','#24513f'),12); boru((q,.61,-.50),(q,.655,-.50),.0295,mat('etiket','#f4efe6'),16)
    levha((-.16,1.435,HA+.006),(.32,0,0),(0,-.080,0),mat('ad3','#ffffff',resim=RES+'/ad3.png'))
    panel_h(t)
    # tavan aydınlatması
    kutu((0,1.543,-.25),(.13,.014,1.10),pr,.004); kutu((0,1.5355,-.25),(.105,.006,1.07),mat('tavisik','#fff0dc',isima=2.2),.001)
def panel_h(t):
    ek=mat('ekcer','#111214'); ko=mat('kabuk',t['kabuk'],'plastik'); mt=mat('metal','#8f9294'); pn=mat('panel','#26292c','plastik')
    # önde: dar orta konsol, iki ön koltuk arasında tablet rafı
    kutu((0,.24,1.80),(.24,.48,.62),pn,.015); kutu((0,.484,1.80),(.21,.010,.58),ek,.003)
    rg=np.random.default_rng(3); R=['#d9b45a','#8fb7a2','#d8dcdf','#c9573f']
    for i in range(3):
        for j in range(8): kutu((-.066+i*.066,.4925,1.56+j*.066),(.042,.010,.038),mat('dg%d'%(k:=rg.integers(4)),R[k],isima=.35),.002)
    # gösterge paneli ve siperliği
    yp=lambda x,y,z,A,Bb,c:(x,y,z+.18*y); kutu((0,.655,2.14),(1.24,.36,.09),pn,.03,yp); koy(yastik(1.36,.045,.52,.020,(12,1,5),pn,lambda x,y,z,A,Bb,c:(x*(1-.36*max(0,c)),y-.045*A*A-.02*max(0,-c)**3,z)),pn,(0,.868,2.30)); kutu((0,.36,2.24),(.30,.44,.12),pn,.02)
    for k,(l,ad) in enumerate(((.42,'ufuk'),(.0,'ekran'),(-.42,'ufuk'))):
        z=lambda u:2.095+.18*(u-.655)-.002; kutu((l,.670,2.095),(.375,.255,.010),ek,.004,yp); levha((l+.170,.783,z(.783)-.008),(-.340,0,0),(0,-.215,.18*-.215),mat('ek_'+ad,'#ffffff',resim=RES+f'/{ad}.png',isima=.9))
        for q in range(5): kutu((l+.13-q*.065,.548,z(.548)-.004),(.030,.014,.010),mat('dg2','#d8dcdf',isima=.35),.002)
    yz([[(l,u,HO-.01) for l in(-.6,0,.6)] for u in(0,.45,.86)],ko,(0,0,-1),yum=0)
    boru((0,.888,2.36),(0,.92,2.36),.040,ek,18); boru((0,.92,2.36),(0,.965,2.36),.034,mat('pusula','#1b2f3a'),18)
    # orta direk, tavan kolları
    hic(yama([[(l,hy(f,HS)[1]-d,f) for l,d in((-.045,-.004),(-.036,.012),(0,.018),(.036,.012),(.045,-.004))] for f in np.linspace(.60,HO,20)],ko,yum=60))
    kutu((0,1.520,.98),(.20,.035,.42),pn,.012)
    for j in range(5):
        for i in(-1,0,1): kutu((i*.058,1.5000,.83+j*.075),(.030,.010,.030),mat('dg%d'%((i+j)%3),R[(i+j)%3],isima=.35),.002)
# ---------- deniz uçağı ----------
def ada_cam():   # dört sıra geniş cam; arka duvar -3.15
    global HA,HCAM; HA=-3.15; g=(.62+3.15)/4; HCAM={**{'sira%d'%i:((HA+g*i,HA+g*(i+1),-.10,.76),(HA+g*(i+.5),.33),.355,.315,4) for i in range(4)},'pilot':HCAM['pilot'],'on':HCAM['on']}
def koltuk_a(t,l,f0):   # teak iskelet, hasır sırt, keten minder; f0 sırtın yeri
    hs=mat('hasir','#c79a5e','hasir'); kt=mat('keten','#e3d8c2','kumas',kon=.13); tq=mat('turkuaz','#2f8a8c','kumas',kon=.12); ah=mat('ahsap',t['ahsap'],'ahsap'); mt=mat('metal','#a9adae'); eg=.24; dik=lambda u:-(u-.42)*eg; Y=lambda u:f0+dik(u)
    koy(yastik(.50,.14,.50,.05,(7,1,7),kt,lambda x,y,z,a,b,c:(x,y+(.024*(1-a*a)*(1-c*c)-.012*abs(a)**6)*(b>0)-.022*max(0,c)**3,z)),kt,(l,.415,f0+.27)); kutu((l,.335,f0+.26),(.53,.035,.53),ah,.010); koy(yastik(.515,.012,.515,.005,(1,1,1),hs),hs,(l,.313,f0+.26))
    koy(yastik(.43,.46,.10,.045,(7,6,1),kt,lambda x,y,z,a,b,c:(x*(1-.05*max(0,b)),y,z+(.018*(1-a*a)*(1-b*b))*(c>0)+dik(.72+y))),kt,(l,.72,f0+.030))
    koy(yastik(.35,.17,.075,.034,(6,3,1),kt,lambda x,y,z,a,b,c:(x*(1-.08*abs(b)**3),y,z+.028*abs(a)**2.4*(c>0)+dik(1.10+y))),kt,(l,1.10,f0+.034))
    # sırt: hasır pano, yuvarlak teak çerçeve
    koy(yastik(.46,.85,.016,.007,(8,8,1),hs,lambda x,y,z,a,b,c:(x*(1-.10*max(0,b)**4),y-.12*max(0,b)**3*abs(a)**3,z+dik(.805+y)+.030*a*a)),hs,(l,.805,f0-.040))
    P=[(-.235,.36),(-.238,.62)]+[(-.236*math.cos(q)**(2/2.6),.93+.31*math.sin(q)**(2/2.6)) for q in np.linspace(0,math.pi/2,9)]; P[-1]=(0,1.24); P=P+[(-x,u) for x,u in P[-2::-1]]
    Q=[np.array([l+x,u,Y(u)-.040+.030*(x/.235)**2]) for x,u in P]; R=[]   # tek parça boru: eki yok
    for q in range(len(Q)): d=Q[min(q+1,len(Q)-1)]-Q[max(q-1,0)]; d/=np.linalg.norm(d); e=np.cross(d,(0,0,1.)); e/=np.linalg.norm(e); w=np.cross(e,d); R.append([Q[q]+.0165*(math.cos(v)*e+math.sin(v)*w) for v in np.linspace(0,2*math.pi,9)])
    disa(yama(R,ah,yum=60),(l,.80,f0-.04))
    for u in(.52,): boru((l-.236,u,Y(u)-.012),(l+.236,u,Y(u)-.012),.011,ah,8)
    # kolçak: teak çubuk ve hasır yan
    for s in(-1,1):
        x=l+s*.268; kutu((x,.635,f0+.20),(.045,.026,.46),ah,.010); boru((x,.33,f0+.38),(x,.63,f0+.40),.013,ah,8); boru((x,.33,f0+.02),(x,.63,f0-.01),.013,ah,8); kutu((x,.485,f0+.195),(.008,.27,.34),hs,.002)
    for q in(-.19,.19):
        for z in(.06,.44): boru((l+q,0,f0+z*1.05),(l+q,.325,f0+z),.013,mt,8)
        kutu((l+q,.010,f0+.27),(.05,.018,.50),mt,.004)
    koy(yastik(.51,.006,.042,.0025,(12,1,1),kt,lambda x,y,z,a,b,c:(x,y+.026*(1-a*a)-.012*a**6,z)),mat('kemer','#2b3438'),(l,.489,f0+.30)); kutu((l,.520,f0+.30),(.05,.012,.05),mt,.004)
    # sırt arkasında keten cep
    koy(yastik(.34,.19,.022,.010,(5,2,1),kt,lambda x,y,z,a,b,c:(x,y,z+dik(.58+y)-.012*(1-a*a)*(b>.3)*(c<0))),kt,(l,.58,f0-.058)); levha((l+.07,.735,Y(.735)-.056),(-.13,0,0),(0,-.11,.11*eg),mat('kart','#ffffff',resim=RES+'/kart.png'))
def disa(o,c):   # yüzü c noktasından dışarı çevir
    if sum(p.area*p.normal.dot(p.center-Vector(B(c))) for p in o.data.polygons)<0: o.data.flip_normals()
def hasirsapka(c,k=1.,ac=0,ser='#2f6b66'):
    hs=mat('hasir2','#dcb87a','hasir',olc=1.3); a=np.linspace(0,2*math.pi,25); q,w=math.cos(ac),math.sin(ac); R=lambda r,h:[(c[0]+r*k*math.cos(x),c[1]+(h*q+r*math.sin(x)*w)*k,c[2]+(r*math.sin(x)*q-h*w)*k) for x in a]
    w=-w   # ac: 90 derecede tepesi kabine (+f) bakar
    disa(yama([R(*p) for p in((.185,.012),(.15,.004),(.098,.006),(.092,.05),(.084,.092),(.06,.112),(.001,.116))],hs,yum=50),(c[0],c[1]-.25*k*q,c[2]-.25*k*abs(w))); disa(yama([R(.097,.010),R(.0935,.042)],mat('serit_'+ser,ser,'kumas'),yum=70),(c[0],c[1]-.02*q,c[2]-.02*abs(w)))
def ada_on(t):
    dv=mat('duvar',t['duvar'],'plastik'); tv=mat('tavan',t['tavan'],'kumas',olc=.7,kon=.03); ko=mat('kabuk',t['kabuk'],'plastik'); cr=mat('cerceve','#f7f3ea','plastik'); ck=mat('cerceve2','#383d40','plastik'); ah=mat('ahsap',t['ahsap'],'ahsap'); af=mat('ahsapf',t['ahsap'],'ahsapf'); hs=mat('hasir','#c79a5e','hasir'); ek=mat('ekcer','#111214'); pr=mat('piring','#b08d4e'); mt=mat('metal','#a9adae'); kt=mat('keten','#e3d8c2','kumas',kon=.13); g=(.62-HA)/4
    for i in range(4): hcam('sira%d'%i,dv,cr)
    hcam('pilot',ko,ck); hcam('on',ko,ck); hyuz(HA-.005,.625,.755,HS,tv,5,16); hyuz(.615,1.785,.755,HS,ko,8,16); hyuz(1.775,HO,-.105,.025,ko,6,3); hyuz(.615,HO,-.72,-.095,ko,8,9)
    # pencere altı: hasır pano, teak çıtalar
    hyuz(HA-.005,.625,-.72,-.095,dv,5,9)
    for i in range(4): f=HA+g*i; hyuz(f+.075,f+g-.075,-.56,-.17,hs,4,5,d=-.006); [hserit(f+.055,f+g-.055,a,b,.013,af,4) for a,b in((-.175,-.150),(-.585,-.560))]; [hserit(f+q,f+q+.025,-.585,-.15,.013,ah,6) for q in(.055,g-.080)]
    for i in range(5): f=HA+g*i; hserit(f-.026,f+.026,-.70,HS,.018,ah if i<4 else ko,40)
    hserit(HA,.60,-.125,-.085,.026,af); hserit(HA,.60,.755,.80,.022,af); hserit(HA,.60,-.72,-.655,.012,af)
    hic(yama([[hy(f,s,-.025) for s in(.768,.787)] for f in np.linspace(HA+.05,.56,10)],mat('led','#ffd9a8',isima=3.2),yum=0))
    # tavanda ince teak çıtalar; okuma ışığı ve hava memesi
    for s in(1.02,1.24): hserit(HA,.60,s-.008,s+.008,.007,af)
    for i in range(4):
        f=HA+g*(i+.5)-.05; c,n=hy(f,.91),hn(f,.91); boru(c+n*.004,c-n*.014,.034,pr,18); boru(c-n*.014,c-n*.0155,.024,mat('oku','#fff1da',isima=2.6),16); c,n=hy(f+.11,.91),hn(f+.11,.91); boru(c+n*.004,c-n*.016,.023,mt,14); boru(c-n*.0155,c-n*.017,.012,ek,10)
        koltuk_a(t,.60,HA+g*(i+.5)-.27)
    # teak döşeme: derzli tahtalar
    en=.108; x0=0
    while x0<.88:
        x1=min(x0+en,.89); yama([[(l,0,f) for l in(x0+(.002 if x0 else 0),x1-.002)] for f in(HA,.60)],af,yum=0,ters=True); x0+=en
    yama([[(l,-.003,f) for l in(0,.9)] for f in(HA,.62)],mat('derz','#2c211a'),yum=0,ters=True); yama([[(l,0,f) for l in(0,.4,hy(f,-.72)[0]+.01)] for f in np.linspace(.60,HO,8)],mat('hali',t['hali'],'hali'),yum=0,ters=True); kutu((.42,.006,.61),(.84,.014,.05),pr,.003)
    # arka duvar: teak, yanlarda hasır pano ve raf
    L=[hy(HA,s) for s in np.r_[np.linspace(-.72,-.02,8),np.linspace(0,HS,26)]]; yz([[(p[0]*q,p[1],HA) for q in(0,.5,1.01)] for p in L],dv,(0,0,1),yum=0)
    f=HA+.012; kutu((.335,.70,f),(.040,1.40,.028),ah,.006); kutu((.62,.42,f),(.46,.62,.010),hs,.003); [kutu((.62,u,f+.004),(.52,.026,.022),ah,.005) for u in(.095,.745)]; [kutu((x,.42,f+.004),(.026,.65,.022),ah,.005) for x in(.375,.865)]
    hasirsapka((.53,1.355,HA+.004),.66,math.pi/2)
    pilot_h(t)
def ada_orta(t):
    ah=mat('ahsap',t['ahsap'],'ahsap'); af=mat('ahsapf',t['ahsap'],'ahsapf'); hs=mat('hasir','#c79a5e','hasir'); pr=mat('piring','#b08d4e'); kt=mat('keten','#e3d8c2','kumas',kon=.13); panel_h(t); f=HA+.006
    kutu((0,.68,f),(.62,1.36,.018),ah,.006); kutu((0,.98,f+.012),(.44,.56,.008),hs,.003); kutu((0,.35,f+.012),(.44,.44,.008),hs,.003); [kutu((0,u,f+.014),(.50,.026,.016),ah,.004) for u in(.115,.585,.685,1.275)]; [kutu((x,.69,f+.014),(.026,1.17,.016),ah,.004) for x in(-.235,.235)]
    boru((.275,.66,f),(.275,.66,f+.05),.010,pr,10); kutu((.235,.66,f+.052),(.11,.018,.014),pr,.005); levha((-.15,1.475,f+.004),(.30,0,0),(0,-.075,0),mat('ad3','#ffffff',resim=RES+'/ad3.png'))
    # tavan ortasında uzun keten lamba, teak çerçeveli; tutunma halatı yerine pirinç boru
    for i in range(4): c=HA+(.62-HA)/4*(i+.5); kutu((0,1.541,c),(.17,.020,.62),af,.006); kutu((0,1.5300,c),(.125,.006,.57),mat('tavisik','#fff0dc',isima=2.),.001)
    # pilotların arkasında hasır sepet: havlular
    n=22; a=np.linspace(0,2*math.pi,n+1); c=(-.02,0,-2.94); R=lambda r,u:[(c[0]+r*math.cos(x),u,c[2]+r*.8*math.sin(x)) for x in a]; disa(yama([R(.135,.003),R(.150,.12),R(.160,.25),R(.166,.262),R(.160,.27),R(.152,.268)],hs,yum=60),(c[0],.14,c[2])); disa(yama([R(.151,.268),R(.140,.10)],hs,yum=60),(c[0],.14,c[2])); NES[-1].data.flip_normals()
    for k,(x,z,m) in enumerate(((-.075,-.03,'keten'),(.035,-.05,'turkuaz'),(-.02,.05,'keten'))): boru((c[0]+x,.06,c[2]+z),(c[0]+x*1.25,.36,c[2]+z*1.2),.045,mat(m,'#e3d8c2' if m=='keten' else '#2f8a8c','kumas',kon=.13),14)
def ada_yap(t,oz,by):
    ada_cam(); ada_on(t); a=birlestir(list(NES),'bolme'); ada_orta(t); u=birlestir(list(NES),'uc'); print('ucgen',[sum(len(p.vertices)-2 for p in o.data.polygons) for o in(a,u)],flush=True); k=bpy.data.objects.new('kop',a.data); k.scale=(-1,1,1); bpy.context.collection.objects.link(k); g=(.62-HA)/4; cam=[]; led=[((0,1.515,HA+g*(i+.5)),(0,-1,0),.12,.55,5) for i in range(4)]
    for s in(1,-1):
        for ad in HCAM: _,(f,q),w,h,_=HCAM[ad]; c=hy(f,q,.10); n=hn(f,q); cam.append(((s*c[0],c[1],f),(-s*n[0],-n[1]-(.28 if n[1]<.5 else 0),-n[2]),2*w*.9,2*h*.9,64*4*w*h if ad!='on' else 70))
        led.append(((s*(hy(0,.777)[0]-.06),hy(0,.777)[1]-.015,(HA+.6)/2),(-s,-.2,0),3.6,.03,12))
        for i in range(4): p=hy(0,.91,-.035); led.append(((s*p[0],p[1],HA+g*(i+.5)-.05),(-s*.3,-1,0),.05,.05,1.3))
        led.append(((s*.42,.67,2.05),(0,.15,-1),.3,.2,.8))
    isiklar(GOK_,(.86,.93,1),cam); isiklar(LAM_,(1,.74,.48),led)
    for o in(a,u): o.cycles.shadow_terminator_offset=.15; o.cycles.shadow_terminator_geometry_offset=.2
    atlas(a,.0021); atlas(u,.004); return a,u,pisir(a,by,oz),pisir(u,by//2,oz)
def heli_yap(t,oz,by):
    heli_on(t); a=birlestir(list(NES),'bolme'); heli_orta(t); u=birlestir(list(NES),'uc'); print('ucgen',[sum(len(p.vertices)-2 for p in o.data.polygons) for o in(a,u)],flush=True); k=bpy.data.objects.new('kop',a.data); k.scale=(-1,1,1); bpy.context.collection.objects.link(k); cam=[]; led=[((0,1.520,-.25),(0,-1,0),.1,1.05,9)]
    for s in(1,-1):
        for ad,g in(('arka',11),('kapi',46),('pilot',40),('tavan',26),('on',70)): _,(f,q),w,h,_=HCAM[ad]; c=hy(f,q,.10); n=hn(f,q); cam.append(((s*c[0],c[1],f),(-s*n[0],-n[1]-(.28 if n[1]<.5 else 0),-n[2]),2*w*.9,2*h*.9,g))
        led.append(((s*(hy(0,.777)[0]-.05),hy(0,.777)[1]-.01,0),(-s,-.2,0),1.1,.03,4.5))
        for f in(-.55,.30): p=hy(f,1.10,-.03); led.append(((s*p[0],p[1],f),(0,-1,0),.05,.05,1.6))
        led.append(((s*.42,.67,2.05),(0,.15,-1),.3,.2,.8))
    isiklar(GOK_,(.86,.93,1),cam); isiklar(LAM_,(1,.74,.48),led)
    for o in(a,u): o.cycles.shadow_terminator_offset=.15; o.cycles.shadow_terminator_geometry_offset=.2
    atlas(a,.0021); atlas(u,.004); return a,u,pisir(a,by,oz),pisir(u,by//2,oz)
# ---------- kargo: yük bölmesi. Duvar bölmesi (sol yarı) dizilir; yükler, merdiven ve rampa tek parçadır ----------
YT=lambda t,u:math.acos((t['uc']-u)/t['R'])   # yükseklikten çevre açısı
def kp(t,a,d=0,f=0): return ((t['R']+d)*math.sin(a),t['uc']-(t['R']+d)*math.cos(a),f)
def ice(t,o):   # yüzü gövde eksenine çevir
    e=0
    for p in o.data.polygons: c=p.center; e+=p.area*p.normal.dot(Vector((0,c[1],t['uc']))-c)
    if e<0: o.data.flip_normals()
    return o
def kaburga(t,f,w,dep,m,a0=None,s=1,n=30):
    a0=YT(t,0) if a0 is None else a0; P=[(-.012,.05),(-.012,.018-dep),(-w/2,.012-dep),(-w/2,-dep),(w/2,-dep),(w/2,.012-dep),(.012,.018-dep),(.012,.05)]
    return ice(t,yama([[(lambda q:(s*q[0],q[1],q[2]))(kp(t,a,d,f+x)) for x,d in P] for a in np.linspace(a0,math.pi,n)],m,yum=30))
def arkaz(t,f0,f1,a0,a1,s=1): ice(t,yama([[(lambda q:(s*q[0],q[1],q[2]))(kp(t,a,.045,f)) for f in(f0,f1)] for a in np.linspace(a0,a1,max(3,int((a1-a0)*9)))],mat('arkaz','#4b504c'),yum=60))   # kapitonenin arkası: dikiş aralarından gökyüzü sızmasın
def kapitone(t,f0,f1,a0,a1,m,s=1,n=6):
    f0+=.006; f1-=.006; a0+=.003; a1-=.003
    x=np.array([-1,-.86,-.4,.4,.86,1]); P=[[(lambda q:(s*q[0],q[1],q[2]))(kp(t,(a0+a1)/2+(a1-a0)/2*j,.040-.085*(1-i**4)*(1-j**4)+.006*math.sin(9*j+f0*7)*(1-i*i),(f0+f1)/2+(f1-f0)/2*i)) for i in x] for j in x]; return ice(t,yama(P,m,yum=70))
def profil(t,P,f0,f1,m,s=1,yum=30): return ice(t,yama([[(s*l,u,f) for l,u in P] for f in(f0,f1)],m,yum=yum))
def bant(P,g,m,c):   # P boyunca ince kayış, g yarım genişlik yönü, c dıştan bakılacak iç nokta
    g=np.array(g); o=yama([[np.array(p)-g,np.array(p)+g] for p in P],m,yum=30); disa(o,c); return o
def file_koltuk(t,f):   # duvarda katlanır file koltuk
    ka=mat('kanvas','#c2592c','kumas',kon=.10); kk=mat('kemer','#23272b'); gm=mat('gumus','#b9bfc6')
    koy(yastik(.43,.028,.47,.012,(5,1,5),ka,lambda x,y,z,a,b,c:(x,y-.028*(1-a*a)-.010*(1-c*c),z)),ka,(2.41,.455,f))
    L=lambda u:2.625+.10*(u-.45)+.03*math.sin((u-.45)/.67*math.pi)
    for k in range(5): z=f-.19+k*.095; yz([[(L(u),u,z+q) for q in(-.021,.021)] for u in np.linspace(.45,1.12,7)],ka,(-1,0,0),yum=70)
    for u in(.58,.72,.86,1.0): yz([[(L(u)-.006,u+q,z) for z in(f-.225,f,f+.225)] for q in(-.021,.021)],ka,(-1,0,0),yum=0)
    for s in(-1,1): yz([[(2.60-.17*k,.50-.018*k+.012*(k==1),f+s*(.17-.055*k)+q) for q in(-.022,.022)] for k in(0,1,1.5)],kk,(0,1,0),yum=0)
    kutu((2.345,.478,f),(.055,.012,.075),gm,.003)
def bolme_y(t):
    kq=mat('kapitone','#a3a79f','kumas',kon=.05); kb=mat('kaburga','#87937c','sac'); sc=mat('sac','#6d7276','sac'); gm=mat('gumus','#b9bfc6'); sr=mat('sari','#d9a520','sac'); ek=mat('ekcer','#111214'); fo=mat('folyo','#c6c9c8','sac'); a0=YT(t,0); a1=YT(t,.42); aw=YT(t,PU); hh=.166; uL=np.linspace(aw+hh,math.pi,9)
    ice(t,yama([[kp(t,a,-.01,f) for f in(0,.8,D)] for a in(a0,a1)],mat('alt','#565d5b','sac'),yum=0))
    arkaz(t,0,.47,a0,math.pi); arkaz(t,1.13,D,a0,math.pi); arkaz(t,.46,1.14,a0,aw-hh+.01); arkaz(t,.46,1.14,aw+hh-.01,math.pi)
    for f0,f1 in((.085,.395),(1.205,D)):
        L=np.linspace(a1,math.pi,14); [kapitone(t,f0,f1,a,b,kq) for a,b in zip(L,L[1:])]
    kapitone(t,.455,1.145,a1,aw-hh,kq); [kapitone(t,.455,1.145,a,b,kq) for a,b in zip(uL,uL[1:])]
    kaburga(t,.043,.085,.15,kb); kaburga(t,.425,.055,.075,kb); kaburga(t,1.175,.055,.075,kb)
    # lomboz: yuvarlak, cıvatalı metal çerçeve
    r=t['yuv']; N=40; an=np.linspace(0,2*math.pi,N,endpoint=False); C=np.stack([np.cos(an),np.sin(an)],1); q=C/np.maximum(abs(C).max(1,keepdims=True),1e-9); K=np.stack([q[:,0]*.352,q[:,1]*.492],1); H=lambda k,d:[(duvar_l(t,PU+y)+d,PU+y,.8+x) for x,y in k]
    kap=lambda R:np.concatenate([np.array(R),np.array(R)[:,:1]],1)
    ice(t,yama(kap([H(C*(r-.004),.13),H(C*r,.10),H(C*(r+.012),.02),H(C*(r+.018),-.028),H(C*(r+.030),-.036),H(C*(r+.082),-.036),H(C*(r+.090),-.028),H(C*(r+.092),.012)]),gm,yum=35)); ice(t,yama(kap([H(C*(r+.092),.012),H((C*(r+.092)+K)/2,.0),H(K,.03)]),kq,yum=70)); ice(t,yama(kap([H(C*(r-.022),.118),H(C*(r+.004),.118)]),ek,yum=0))
    for k in range(10): y,x=[(r+.056)*g(k*math.pi/5+.3) for g in(math.sin,math.cos)]; l=duvar_l(t,PU+y)-.036; boru((l,PU+y,.8+x),(l-.008,PU+y,.8+x),.011,sc,6)
    # borular, hava kanalı, ışık oluğu
    for a,d,rr,ad,c in((1.86,-.185,.020,'sari','#d9a520'),(1.89,-.185,.014,'gumus','#b9bfc6'),(1.915,-.185,.014,'boru2','#7f8f97'),(1.945,-.185,.020,'boru3','#3f6d8a'),(1.98,-.185,.014,'gumus','#b9bfc6')): boru(kp(t,a,d,0),kp(t,a,d,D),rr,mat(ad,c,'sac' if ad=='sari' else None),8)
    P=[kp(t,a,-.158)[:2] for a in(1.84,1.90,1.95,2.0)]; profil(t,P,.0,.05,sc); boru(kp(t,2.62,-.30,0),kp(t,2.62,-.30,D),.125,fo,18); [boru(kp(t,2.62,-.30,f),kp(t,2.62,-.30,f+.03),.130,sc,18) for f in(.03,.83)]
    profil(t,[kp(t,a,d)[:2] for a,d in((2.185,-.12),(2.19,-.19),(2.215,-.195))],0,D,sc); profil(t,[kp(t,a,d)[:2] for a,d in((2.27,-.195),(2.295,-.19),(2.30,-.12))],0,D,sc); profil(t,[kp(t,a,-.188)[:2] for a in(2.215,2.27)],0,D,mat('led','#fff1da',isima=3.4),yum=0)
    T=t['uc']+t['R']; profil(t,[(0,T-.30),(.085,T-.30),(.085,T-.28),(.018,T-.27),(.018,T-.05)],0,D,sr)   # tavan rayı
    # taban: makaralı kanallar, kılavuz ray, kaymaz yol
    yama([[(l,0,f) for l in(0,.31,.53,.89,1.11,1.36,2.40)] for f in(0,D)],sc,yum=0,ters=True); ky=mat('kaymaz','#41474a','hali',olc=.6); yama([[(l,.004,f) for l in(1.37,2.22)] for f in(0,D)],ky,yum=0,ters=True); yama([[(l,.005,f) for l in(1.315,1.355)] for f in(0,D)],sr,yum=0,ters=True); kutu((1.9,.002,.0),(1.0,.005,.012),ek,.001)
    for l in(.42,1.0):
        yama([[(l+q,.003,f) for q in(-.10,.10)] for f in(0,D)],mat('kanal','#23272a'),yum=0,ters=True)
        for q in(-.108,.108): kutu((l+q,.020,D/2),(.014,.040,D),gm,.002)
        for k in range(6): boru((l-.092,.034,.13+k*D/6),(l+.092,.034,.13+k*D/6),.027,fo,10)
    yama([[(1.215,.0,f),(1.215,.085,f),(1.235,.095,f),(1.285,.095,f),(1.285,.0,f)] for f in(0,D)],gm,yum=30,ters=False); NES[-1].data.flip_normals() if sum(p.normal[2]*p.area for p in NES[-1].data.polygons)<0 else 0
    for f in(.4,1.2):   # bağlama halkaları
        a=np.linspace(0,2*math.pi,13); yama([[(.71,.004,f)]*13,[(.71+.062*math.cos(x),.004,f+.062*math.sin(x)) for x in a]],ek,yum=0,ters=True); NES[-1].data.flip_normals() if sum(p.normal[2] for p in NES[-1].data.polygons)<0 else 0
        o=yama([[(.71+(.042+.009*math.cos(y))*math.cos(x),.014+.009*math.sin(y),f+(.042+.009*math.cos(y))*math.sin(x)) for y in np.linspace(0,2*math.pi,6)] for x in a],gm,yum=60); NES[-1].data.flip_normals() if sum(p.normal.dot(p.center-Vector(B((.71,.014,f)))) for p in o.data.polygons if (p.center-Vector(B((.71,.014,f)))).length>.045)<0 else 0
    mt=mat('boru2','#7f8f97')
    for l,u in((2.20,.455),(2.63,.44),(2.70,1.13)): boru((l,u,0),(l,u,D),.017,gm,8)
    for f in(.02,.82): boru((2.21,.45,f),(2.30,.0,f),.014,mt,8); boru((2.63,.44,f),(2.70,1.13,f),.014,mt,8); kutu((2.80,1.13,f+.02),(.20,.03,.03),mt,.003)
    for k in range(3): file_koltuk(t,D/6+k*D/3)
def yuk_resim():
    d='/tmp/kabin_r'
    for ad,z,b,y in(('kargo1','#e7e4db','#14654a','#14654a'),('kargo2','#1c5a45','#e7e4db','#f1eee6')):
        i=Image.new('RGB',(1024,384),z); q=ImageDraw.Draw(i); [q.polygon([(700+k*92,384),(860+k*92,0),(912+k*92,0),(752+k*92,384)],fill=b if k<2 else '#c9743a') for k in range(3)]; q.text((44,120),'CinAir',font=yazi(150),fill=y,anchor='lm'); q.text((50,268),'KARGO',font=yazi(92),fill=y,anchor='lm'); q.text((50,350),'CNA 4%s  MAKS 6 800 KG'%('107' if ad=='kargo1' else '212'),font=yazi(30),fill=y,anchor='lm'); i.save(f'{d}/{ad}.png')
    i=Image.new('RGB',(300,220),'#e9dfc8'); q=ImageDraw.Draw(i); q.rectangle((6,6,293,213),outline='#23262a',width=6)
    for x in(62,122): q.polygon([(x,34),(x-24,76),(x-9,76),(x-9,140),(x+9,140),(x+9,76),(x+24,76)],fill='#23262a')
    q.polygon([(184,36),(256,36),(246,92),(224,104),(224,134),(248,142),(192,142),(216,134),(216,104),(194,92)],fill='#23262a'); q.text((150,182),'KIRILIR',font=yazi(40),fill='#a33026',anchor='mm'); i.save(d+'/sandik.png')
    i=Image.new('RGB',(64,1024),'#e2ad1e'); q=ImageDraw.Draw(i); [q.polygon([(0,y),(64,y-64),(64,y-14),(0,y+50)],fill='#17191b') for y in range(0,1200,100)]; i.save(d+'/tehlike.png'); i.rotate(90,expand=True).save(d+'/tehlike2.png')
    i=Image.new('RGB',(512,300),'#0b151b'); q=ImageDraw.Draw(i); q.text((20,24),'YÜK PLANI',font=yazi(24),fill='#e8c15a',anchor='lm'); q.rounded_rectangle((20,70,470,190),50,outline='#5f8ea3',width=4)
    for k,(x,w,c) in enumerate(((380,54,'#c9743a'),(312,60,'#3f9a78'),(182,122,'#5f8ea3'),(114,60,'#3f9a78'),(58,48,'#c9743a'))): q.rounded_rectangle((x,92,x+w,168),6,fill=c); q.text((x+w/2,130),str(k+1),font=yazi(26),fill='white',anchor='mm')
    [q.line([(24,220+k*22),(24+[300,210,260][k],220+k*22)],fill='#5fd08a',width=8) for k in range(3)]; q.text((486,264),'DENGE UYGUN',font=yazi(22),fill='#5fd08a',anchor='rm'); i.save(d+'/plan.png')
    i=Image.new('RGB',(768,128),'#22342e'); q=ImageDraw.Draw(i); q.text((384,64),'CinAir KARGO',font=yazi(84),fill='#efe9da',anchor='mm'); i.save(d+'/ad4.png')
def palet(f0,f1,w=1.09):
    kutu((0,.095,(f0+f1)/2),(2*w,.055,f1-f0),mat('palet','#9da2a5','sac'),.008); yama([[(l,.0055,f) for l in(-w-.04,w+.04)] for f in(f0-.03,f1+.03)],mat('golgeyer','#15181a'),yum=0,ters=True)
def ag(f0,f1,w,h,fs,ls,us,m):   # yükün üstünden geçen kayış ağı
    c=(0,h/2,(f0+f1)/2); e=.012; W,H=w+e,h+e; b=.13
    for f in fs: bant([(W,b,f),(W,H,f),(0,H+.004,f),(-W,H,f),(-W,b,f)],(0,0,.022),m,c)
    for l in ls: bant([(l,b,f0-e),(l,H+.003,f0-e),(l,H+.003,f1+e),(l,b,f1+e)],(.022,0,0),m,c)
    for u in us: bant([(W+.003,u,f0-e),(W+.003,u,f1+e),(-W-.003,u,f1+e),(-W-.003,u,f0-e),(W+.003,u,f0-e)],(0,.022,0),m,c)
def gergi(p,q,m): p,q=np.array(p,float),np.array(q,float); boru(p,q,.012,m,6); o=p+(q-p)*.35; kutu(o,(.05,.12,.06),mat('gumus','#b9bfc6'),.004)
def sandik(c,s,et=None):   # ahşap sandık: çıta çerçeve, isteğe bağlı etiket yönü
    ah=mat('ahsapf','#a98352','ahsapf'); ci=mat('ahsap','#8f6b40','ahsap'); x,y,z=np.array(s)/2; c=np.array(c,float); kutu(c,s,ah,.004); g=.075; d=.022
    for q in(-1,1):
        for w in(-1,1): kutu(c+(q*(x+d/2),w*(y-g/2),0),(d,g,2*z),ci,.003); kutu(c+(q*(x+d/2),0,w*(z-g/2)),(d,2*y-2*g,g),ci,.003); kutu(c+(0,w*(y-g/2),q*(z+d/2)),(2*x+2*d,g,d),ci,.003); kutu(c+(w*(x-g/2),0,q*(z+d/2)),(g,2*y-2*g,d),ci,.003)
        kutu(c+(q*(x-g/2),y+d/2,0),(g,d,2*z),ci,.003)
    if et:
        m=mat('sandikr','#ffffff',resim='/tmp/kabin_r/sandik.png')
        for q in(-1,1): levha(c+(q*(x+.004),.11,-q*-.15),(0,0,-q*.30),(0,-.22,0),m)
        levha(c+(-.15,.11,z+.004),(.30,0,0),(0,-.22,0),m)
def konteyner(f0,f1,renk,cer,res,h=2.10,w=1.05):
    b=mat('kon'+res,renk,'sac'); cr=mat('cer'+res,cer,'sac'); gm=mat('gumus','#b9bfc6'); ek=mat('ekcer','#111214'); c=(f0+f1)/2; L=f1-f0; u0=.125; H=u0+h; p=.075; palet(f0-.02,f1+.02)
    for s in(-1,1):
        for f in(f0+p/2,f1-p/2): kutu((s*(w-p/2),u0+h/2,f),(p,h,p),cr,.008)
        for u in(u0+p/2,H-p/2): kutu((s*(w-p/2),u,c),(p,p,L-.1),cr,.006); kutu((0,u,c+s*(L/2-p/2)),(2*w-.1,p,p),cr,.006)
        n=int((L-2*p)/.155); F=[];Z=[]
        for k in range(n): a=f0+p+(L-2*p)*k/n; g=(L-2*p)/n; F+=[a,a+.35*g,a+.5*g,a+.85*g]; Z+=[.012,.012,.036,.036]
        F.append(f1-p); Z.append(.012); yz([[(s*(w-z),u,f) for f,z in zip(F,Z)] for u in(u0+p-.02,H-p+.02)],b,(s,0,0),yum=20)
        k=min(1.62,L-.45); kutu((s*(w-.006),u0+h*.56,c),(.012,k*.40,k+.04),cr,.003); levha((s*(w+.003),u0+h*.56+k*.1875,c+s*k/2),(0,0,-s*k),(0,-k*.375,0),mat('res'+res,'#ffffff',resim=f'/tmp/kabin_r/{res}.png'))
        for f in(c-.42,c+.42): kutu((s*(w-.02),u0+.045,f),(.045,.062,.24),ek,.004)
        # uçlar: çift kanatlı kapı, kilit çubukları
        Y=c+s*(L/2-.012); yz([[(l,u,Y) for l in(-w+p-.02,w-p+.02)] for u in(u0+p-.02,H-p+.02)],b,(0,0,s),yum=0); kutu((0,u0+h/2,Y+s*.004),(.014,h-2*p,.012),ek,.002)
        for l in(-.62,-.22,.22,.62): boru((l,u0+p,Y+s*.030),(l,H-p,Y+s*.030),.013,gm,8); [kutu((l,u,Y+s*.02),(.07,.035,.03),cr,.003) for u in(.42,1.15,1.95)]
        for l in(-.22,.22): kutu((l*1.55,1.10,Y+s*.045),(.26,.026,.016),gm,.004)
        levha((-s*.86,1.98,Y+s*.004),(s*.20*1.6,0,0),(0,-.12,0),mat('sandikr','#ffffff',resim='/tmp/kabin_r/sandik.png')) if 0 else kutu((-s*.70,1.78,Y+s*.004),(.20,.13,.006),mat('plaka','#d8d5cb'),.002)
    yz([[(l,H-.006,f) for f in(f0+.05,f1-.05)] for l in(-w+.05,w-.05)],b,(0,1,0),yum=0); m=mat('kayis','#d08a24','kumas',kon=.08)
    for s in(-1,1): gergi((s*(w-.06),H-.12,f0-.004),(s*1.16,.06,f0-.24),m); gergi((s*(w-.06),H-.12,f1+.004),(s*1.16,.06,f1+.12),m)
def araba(fc):   # örtülü araba: kumaş altından seçilen genel bir kupe biçimi
    ku=mat('ortu','#7d2f2d','kumas',olc=.7,kon=.07); ls=mat('lastik','#1b1d1f'); palet(fc-2.16,fc+2.16); z=np.linspace(-2.02,2.02,72); K=[-2.02,-1.96,-1.80,-1.32,-.78,-.15,.28,.90,1.05,1.75,1.95,2.02]; h=np.interp(z,K,[.66,.88,.95,.97,1.37,1.45,1.39,.98,.94,.85,.78,.60]); wd=np.interp(z,K,[.70,.84,.90,.92,.92,.92,.92,.92,.92,.89,.82,.70]); g=np.array([.05,.2,.5,.2,.05]); g/=g.sum(); y=lambda a:np.convolve(np.pad(a,2,'edge'),g,'valid'); h,wd=y(h),y(wd); a=np.linspace(0,math.pi,39); P=[]
    for i,f in enumerate(z):
        kab=np.interp(f,[-1.3,-.75,.3,.95],[0,1,1,0]); r=[]
        for x in a:
            cx,sx=math.cos(x),math.sin(x); u=.36+(h[i]-.36)*abs(sx)**.50; l=wd[i]*math.copysign(abs(cx)**.40,cx); l*=1-kab*.34*max(0,(u-.93)/.50)**.7; e=max(0,1-(u-.36)/.42); l+=math.copysign(1,cx)*e*(.035+.022*math.sin(f*17+math.sin(f*5)*2)); u+=.008*math.sin(f*9+l*6)*(1-e); r.append((l,u+.02*e*math.sin(f*8.5),fc+f*(1+.012*e)))
        P.append(r)
    uc=lambda R,s:[[(l*q,.36+(u-.36)*w,f+s*.05*(1-w)) for l,u,f in R] for q,w in((.99,.8),(.98,.45),(.97,0))]; P=uc(P[0],-1)[::-1]+P+uc(P[-1],1); o=yama(P,ku,yum=80); disa(o,(0,.5,fc)); X=np.r_[0,np.cumsum(np.linalg.norm(np.diff(np.array(P)[:,19],axis=0),axis=1))]; Yv=np.r_[0,np.cumsum(np.linalg.norm(np.diff(np.array(P[38]),axis=0),axis=1))]
    N=lambda p:np.array(p)+np.array([p[0],(p[1]-.45)*.9,0])/max(.2,math.hypot(p[0],(p[1]-.45)*.9))*.012
    for f in(-1.55,-.35,1.40): i=3+int(np.argmin(abs(z-f))); q=yama([[N(p) for p in P[k][1:-1]] for k in(i,i+1)],mat('kayis','#d08a24','kumas',kon=.08),yum=80); disa(q,(0,.5,fc+f))   # örtüyü saran kayışlar
    for s in(1,-1): don(yastik(.13,.10,.17,.045,(3,3,3),ku),ku,(s*.93,1.0,fc+.62),0)   # örtü altındaki aynalar
    ky=lambda v:tuple(round(float(q),3) for q in v); H={ky(B(p)):(X[i],Yv[j]) for i,R in enumerate(P) for j,p in enumerate(R)}; ul=o.data.uv_layers['resim'].data
    for l in o.data.loops: v=o.data.vertices[l.vertex_index].co; e=H.get(ky(v)) or min(H.items(),key=lambda q:(Vector(q[0])-v).length)[1]; ul[l.index].uv=e
    for s in(1,-1):
        for f in(-1.28,1.30): boru((s*.55,.44,fc+f),(s*.78,.44,fc+f),.315,ls,22); boru((s*.785,.44,fc+f),(s*.79,.44,fc+f),.19,mat('jant','#8d9396'),18); m=mat('kayis','#d08a24','kumas',kon=.08); gergi((s*.80,.50,fc+f+.30*s*0+.30),(s*1.05,.13,fc+f+.62),m); gergi((s*.80,.50,fc+f-.30),(s*1.05,.13,fc+f-.62),m)
def varil(l,f,renk,u0=.125):
    m=mat('varil'+renk,renk,'sac'); a=np.linspace(0,2*math.pi,25); H=.88; R=[(.283,0),(.29,.012),(.283,.03),(.283,.28),(.292,.295),(.283,.31),(.283,.57),(.292,.585),(.283,.60),(.283,.85),(.291,.868),(.283,H),(.265,H),(.262,H-.018),(.001,H-.018)]; o=yama([[(l+r*math.cos(x),u0+u,f+r*math.sin(x)) for x in a] for r,u in R],m,yum=50); disa(o,(l,u0+.3,f)); boru((l+.13,u0+H-.02,f+.06),(l+.13,u0+H-.002,f+.06),.03,mat('gumus','#b9bfc6'),8)
def uc_y(t):
    yuk_resim(); kq=mat('kapitone','#a3a79f','kumas',kon=.05); kb=mat('kaburga','#87937c','sac'); sc=mat('sac','#6d7276','sac'); gm=mat('gumus','#b9bfc6'); sr=mat('sari','#d9a520','sac'); ek=mat('ekcer','#111214'); dv=mat('duvar','#b4bab2','sac'); rs=lambda ad,**k:mat('r_'+ad,'#ffffff',resim=f'/tmp/kabin_r/{ad}.png',**k); T=t['uc']+t['R']; W=lambda u:math.sqrt(max(0,(t['R']+.05)**2-(u-t['uc'])**2)); fr=YF0; fu=YF1
    # yükler, önden arkaya
    m=mat('ag','#3d4a3f','kumas'); palet(3.05,5.0); sandik((-.50,.60,4.45),(.98,.95,.98),1); sandik((.54,.50,4.42),(.92,.75,1.0),1); sandik((.50,.62,3.52),(1.0,.99,.80),1); sandik((-.52,.46,3.52),(.94,.66,.80),1); sandik((-.46,1.31,4.36),(.70,.46,.70),1); sandik((-.50,1.02,3.50),(.60,.44,.55),1)
    for s in(-1,1): gergi((s*.98,.95,4.94 if s>0 else 4.95),(s*1.16,.06,5.22),mat('kayis','#d08a24','kumas',kon=.08))
    for f in(4.15,4.75): bant([(1.03,.13,f),(1.03,.90,f),(.10,1.02,f),(-.06,1.56,f),(-.85,1.56,f),(-1.02,1.09,f),(-1.02,.13,f)],(0,0,.024),mat('kayis','#d08a24','kumas',kon=.08),(0,.6,f))
    konteyner(.62,2.88,'#dcd9cf','#8f959a','kargo1'); araba(-1.86); konteyner(-6.42,-4.22,'#1c5a45','#2a3330','kargo2')
    palet(-8.42,-6.72); [varil(l,f,c) for l,f,c in((.72,-7.08,'#2f5f86'),(.10,-7.08,'#2f5f86'),(-.72,-7.05,'#b34a2a'),(.72,-7.72,'#2f5f86'),(.10,-7.72,'#b34a2a'),(-.72,-7.70,'#b34a2a'))]; sandik((0,.52,-8.20),(1.9,.79,.36)); ag(-8.03,-6.77,1.03,1.01,(-7.72,-7.08),(-.72,.10,.72),(.42,.78),m)
    # ön bölme duvarı, kokpit merdiveni ve kapı
    us=np.r_[0,.4,.9,np.linspace(1.4,T+.049,18)]; yz([[(W(u)*q,u,fu) for q in np.linspace(-1,1,9)] for u in us],dv,(0,0,-1),yum=0); [kutu((l,2.1,fu-.02),(.05,4.1,.04),kb,.004) for l in(-2.35,-.72,.72,2.35)]; kutu((0,3.42,fu-.03),(5.1,.06,.05),kb,.004)
    n=5; sy=1.25
    for k in range(n): u=sy*(k+1)/n; f=fu-1.30+k*.22; kutu((0,u-.02,f+.12+(.10 if k==n-1 else 0)),(.98,.035,.25+(.22 if k==n-1 else 0)),mat('kaymaz','#41474a','hali',olc=.6),.004); kutu((0,u-.018,f-.004),(.98,.042,.018),sr,.003)
    for s in(-1,1):
        g=lambda k,h:(s*.50,sy*(k+1)/n+h,fu-1.30+k*.22); kutu((s*.50,.62,fu-.72),(.035,.16,1.32),gm,.006,lambda x,y,z,a,b,c:(x,y+z*.92,z)); boru(g(-.2,.92),g(4.0,.92),.019,sr,10); boru(g(4.0,.92),(s*.50,sy+.95,fu-.03),.019,sr,10); boru(g(-.2,.46),g(4.0,.46),.012,sr,8); [boru(g(k,-.03),g(k,.92),.015,sr,8) for k in(0,2,4)]; boru((s*.50,0,fu-1.36),g(-.2,.92),.019,sr,10)
    kutu((0,sy+.98,fu-.035),(.86,1.92,.05),mat('kapi','#8c9791','sac'),.02); [kutu((s*.47,sy+.98,fu-.03),(.07,2.04,.07),gm,.008) for s in(-1,1)]; kutu((0,sy+2.0,fu-.03),(1.01,.07,.07),gm,.008); boru((0,sy+1.42,fu-.065),(0,sy+1.42,fu-.055),.135,gm,24); boru((0,sy+1.42,fu-.070),(0,sy+1.42,fu-.064),.105,mat('kapicam','#ffd9a0',isima=1.8),24); kutu((-.30,sy+.95,fu-.08),(.14,.03,.03),gm,.008); levha((.72,3.74,fu-.012),(-1.44,0,0),(0,-.24,0),rs('ad4')); kutu((0,3.62,fu-.004),(1.52,.32,.012),gm,.004)
    # sol: yük sorumlusunun masası ve ekranları; sağ: dolaplar, yangın tüpü
    kutu((1.55,.98,fu-.24),(1.10,.04,.46),mat('masa','#3b4244','sac'),.010); [kutu((x,.49,fu-.40),(.05,.96,.05),gm,.006) for x in(1.06,2.04)]; kutu((1.55,1.56,fu-.05),(1.24,.52,.07),mat('masa','#3b4244','sac'),.015); levha((1.55+.58,1.77,fu-.088),(-.56,0,0),(0,-.33,0),rs('plan',isima=1.05)); levha((1.53,1.77,fu-.088),(-.56,0,0),(0,-.33,0),mat('r_ekran','#ffffff',resim='/tmp/kabin_r/ekran.png',isima=1.0)); [kutu((1.10+k*.10,1.37,fu-.09),(.055,.03,.012),mat('dug%d'%(k%3),('#c0c4bf','#d9a520','#a9372b')[k%3]),.002) for k in range(10)]; kutu((1.55,1.012,fu-.27),(.46,.02,.17),ek,.004); kutu((1.08,1.03,fu-.26),(.21,.05,.28),mat('dosya','#c2592c','plastik'),.004)
    boru((1.55,.04,fu-.82),(1.55,.46,fu-.82),.03,gm,10); boru((1.55,.01,fu-.82),(1.55,.04,fu-.82),.20,sc,18); boru((1.55,.46,fu-.82),(1.55,.52,fu-.82),.19,mat('kanvas','#c2592c','kumas',kon=.10),20)
    for k in range(3): x=-1.05-k*.45; kutu((x,.98,fu-.22),(.435,1.92,.42),mat('dolap','#7d8a84','sac'),.010); [kutu((x,1.66-j*.05,fu-.433),(.22,.012,.006),ek,.001) for j in range(4)]; kutu((x+.15,1.02,fu-.44),(.025,.14,.02),gm,.004); kutu((x,1.80,fu-.433),(.13,.06,.005),mat('plaka','#d8d5cb'),.001)
    kr=mat('kirmizi','#a9271d','sac'); boru((-.80,.62,fu-.12),(-.80,1.10,fu-.12),.075,kr,16); boru((-.80,1.10,fu-.12),(-.80,1.17,fu-.12),.03,ek,10); kutu((-.80,1.19,fu-.15),(.03,.03,.14),ek,.004); kutu((-.80,.82,fu-.12),(.17,.03,.17),gm,.004)
    # rampa: gövde sürer, taban yükselir
    LR=4.6; UR=2.95; eg=UR/LR; N=14; ry=lambda f:max(0,(fr-f)*eg); ks=mat('kaymaz','#41474a','hali',olc=.6)
    yz([[(W(ry(f))*q,ry(f),f) for q in np.linspace(-1,1,9)] for f in np.linspace(fr,fr-LR,N)],sc,(0,1,1),yum=0)
    for k in range(14): f=fr-.22-k*.31; kutu((0,ry(f)+.012,f),(3.5,.030,.05),gm,.004,lambda x,y,z,a,b,c:(x,y-z*eg,z))
    for l in(-2.02,2.02): levha((l+.11,ry(fr-.05)+.012,fr-.05),(-.22,0,0),(0,UR*.97,-LR*.97),rs('tehlike'))
    levha((2.2,.0075,fr+.24),(-4.4,0,0),(0,0,-.18),rs('tehlike2'))
    for s in(-1,1):
        F=np.linspace(fr,fr-LR,7)
        for f1,f0 in zip(F,F[1:]):
            arkaz(t,f0-.02,f1+.02,YT(t,ry(f1)),math.pi,s); aa=YT(t,ry(f0)+.30); L=np.linspace(aa,math.pi,10); [kapitone(t,f0+.04,f1-.04,a,b,kq,s) for a,b in zip(L,L[1:])]; kaburga(t,f1-.04,.085,.15,kb,YT(t,ry(f1)),s,22)
        ice(t,yama([[(lambda q:(s*q[0],q[1],q[2]))(kp(t,YT(t,ry(f))*(1-q)+YT(t,ry(f)+.36)*q,-.045,f)) for q in(0,1)] for f in np.linspace(fr,fr-LR,N)],sc,yum=60)); profil(t,[kp(t,a,-.188)[:2] for a in(2.215,2.27)],fr-2.6,fr,mat('led','#fff1da',isima=3.4),s,yum=0); profil(t,[kp(t,a,d)[:2] for a,d in((2.185,-.12),(2.19,-.19),(2.215,-.195))],fr-2.6,fr,sc,s); profil(t,[kp(t,a,d)[:2] for a,d in((2.27,-.195),(2.295,-.19),(2.30,-.12))],fr-2.6,fr,sc,s)
        kutu((s*2.05,3.55,fr-LR+.05),(.16,.10,.06),ek,.01); boru((s*2.05,3.55,fr-LR+.08),(s*2.05,3.55,fr-LR+.10),.036,mat('kirik','#ff3b22',isima=2.5),14)
        boru((s*2.28,ry(fr-1.0)+.05,fr-1.0),(s*2.62,2.95,fr-.55),.055,gm,12); boru((s*2.44,1.75,fr-.79),(s*2.62,2.95,fr-.55),.075,sc,12)
    us=np.linspace(UR-.02,T+.049,12); yz([[(W(u)*q,u,fr-LR) for q in np.linspace(-1,1,7)] for u in us],dv,(0,0,1),yum=0); kutu((0,3.9,fr-LR+.03),(1.5,.06,.05),kb,.004); levha((-.72,3.72,fr-LR+.012),(1.44,0,0),(0,-.24,0),rs('ad4'))
def yuk_yap(t,oz,by):
    global PU,YF0,YF1; PU=t['pu']; YF0,YF1=t['ara'][0]*D,t['ara'][1]*D; bolme_y(t); a=birlestir(list(NES),'bolme'); uc_y(t); u=birlestir(list(NES),'uc'); print('ucgen',[sum(len(p.vertices)-2 for p in o.data.polygons) for o in(a,u)],flush=True); led=[]; cam=[]
    for i in range(*t['ara']):
        for s in(1,-1):
            if i or s<0: k=bpy.data.objects.new('kop',a.data); k.scale=(s,1,1); k.location=(0,-i*D,0); bpy.context.collection.objects.link(k)
            q=kp(t,2.243,-.21); led.append(((s*q[0],q[1],i*D+D/2),(-s*.55,-.9,0),.05,D,16)); cam.append(((s*(duvar_l(t,PU)+.10),PU,i*D+.8),(-s,-.22,0),.42,.42,5)); cam.append(((s*q[0],q[1],i*D+D/2),(-s*.55,-.9,0),.05,D,4.5))   # gündüz bölmeye dolan yumuşak ışık
    for s in(1,-1): q=kp(t,2.243,-.21); led+=[((s*q[0],q[1],YF0-k),(-s*.55,-.9,0),.05,1.2,12) for k in(.65,1.9)]; cam+=[((s*q[0],q[1],YF0-k),(-s*.55,-.9,0),.05,1.2,3.4) for k in(.65,1.9)]
    led.append(((0,1.25+1.42,YF1-.09),(0,-.3,-1),.2,.2,3)); isiklar(GOK_,(.86,.93,1),cam); isiklar(LAM_,(1,.90,.74),led)
    for o in(a,u): o.cycles.shadow_terminator_offset=.15; o.cycles.shadow_terminator_geometry_offset=.2
    atlas(a,.0021,1.001); atlas(u,.0021,2); u.hide_render=True; Ra=pisir(a,by,oz); u.hide_render=False; return a,u,Ra,pisir(u,by,oz)
# ---------- eğitim uçağı: iki pilot koltuğunun arkasında iki kişilik koltuk; helikopterin gövde yüzeyi daraltılıp kısaltılır ----------
def egit_cam():
    global HCAM; hayar(.78,.92,-.95,1.94); g=.76*HS/1.3; HCAM=dict(arka=((-.95,-.02,-.10,.74),(-.47,.32),.36,.30,4),kapi=((-.02,.88,-.10,.74),(.44,.32),.36,.31,4.5),on=((.88,1.94,.02,HS),(1.40,(.02+HS)/2),.475,(HS-.02)/2-.042,7))
def egit_on(t):
    dv=mat('duvar',t['duvar'],'plastik'); tv=mat('tavan',t['tavan'],'kumas',olc=.7,kon=.03); ko=mat('kabuk',t['kabuk'],'plastik'); cr=mat('cerceve','#d9d5ca','plastik'); ck=mat('cerceve2','#2e3134','plastik'); dr=mat('deri',t['deri'],'deri',kon=.07); km=mat('kum','#54606b','kumas',kon=.12); mt=mat('metal','#8f9294'); ek=mat('ekcer','#111214'); dk=mat('dikis','#e6cfa8'); kz=mat('vurgu','#b8323f','kumas',kon=.08)
    hcam('arka',dv,cr); hcam('kapi',dv,cr); hcam('on',ko,ck); hyuz(-.955,.885,.735,HS,tv,5,14); hyuz(.875,HO,-.105,.025,ko,5,3); hyuz(-.955,.885,-.72,-.095,dv,5,9); hyuz(.875,HO,-.72,-.095,ko,6,9)
    for f in(-.02,.88): hserit(f-.03,f+.03,-.70,HS,.014,cr if f<0 else ko,36)
    for a,b in((-.88,-.08),(.05,.80)): hyuz(a,b,-.50,-.20,km,4,5,d=-.010); hserit(a-.02,b+.02,-.205,-.185,.012,dr,8); hserit(a-.02,b+.02,-.515,-.495,.012,dr,8); hserit(a-.02,b+.02,-.36,-.345,.014,kz,8)
    hserit(-.94,.86,-.115,-.085,.014,dr)
    c=hy(.62,-.15,-.03); kutu(c,(.018,.035,.13),mt,.006); a,b=hy(-.02,.14,-.05),hy(-.02,.46,-.05); boru(a,b,.011,dr,12); [boru(p,hy(-.02,q,0),.009,mt,8) for p,q in((a,.14),(b,.46))]
    for f in(-.45,): c,n=hy(f,HS*.80),hn(f,HS*.80); boru(c+n*.004,c-n*.012,.036,mt,18); boru(c-n*.012,c-n*.0135,.026,mat('oku','#fff1da',isima=2.6),16)
    yama([[(l,0,f) for l in(0,.35,hy(f,-.72)[0]+.01)] for f in np.linspace(HA,HO,10)],mat('hali',t['hali'],'hali'),yum=0,ters=True); kutu((.32,.006,.30),(.60,.012,.04),mt,.003)
    # arka duvar ve bagaj rafı
    L=[hy(HA,s) for s in np.r_[np.linspace(-.72,-.02,8),np.linspace(0,HS,24)]]; yz([[(p[0]*q,p[1],HA) for q in(0,.5,1.01)] for p in L],km,(0,0,1),yum=0); kutu((.36,.98,HA+.05),(.76,.022,.10),dv,.006); [boru((q,1.05,HA+.09),(q,.99,HA+.09),.006,mt,8) for q in(.10,.62)]; boru((0,1.05,HA+.09),(.70,1.05,HA+.09),.007,mt,8)
    # iki kişilik arka koltuk, sol yarı: yatay dikişli sırt, deri kenar
    eg=.20; di=lambda u:-(u-.42)*eg; l=.335; f0=-.70; e=.012
    koy(yastik(.63,.15,.50,.055,(8,1,7),km,lambda x,y,z,a,b,c:(x,y+(.026*(1-a*a)*(1-c*c)-.010*abs(a)**6)*(b>0)-.020*max(0,c)**3,z)),km,(l,.40,f0+.30)); kutu((l,.24,f0+.30),(.64,.20,.46),ko,.02)
    koy(yastik(.63,.60,.12,.05,(8,8,1),km,lambda x,y,z,a,b,c:(x,y,z+(.022*(1-a*a)-.010*abs(math.sin(b*7.5))**6)*(c>0)+di(.74+y))),km,(l,.74,f0+.02)); koy(yastik(.30,.18,.09,.04,(5,3,1),dr,lambda x,y,z,a,b,c:(x*(1-.08*abs(b)**3),y,z+di(1.14+y))),dr,(l,1.14,f0+.03)); [boru((l+q,1.0,f0-.10),(l+q,1.10,f0-.12),.007,mt,8) for q in(-.07,.07)]
    for s in(-1,1): koy(yastik(.05,.60,.135,.022,(1,7,1),dr,lambda x,y,z,a,b,c:(x,y,z+di(.74+y))),dr,(l+s*.285,.74,f0+.03))
    kb=mat('kemer','#1f2225'); koy(yastik(.56,.008,.045,.003,(12,1,1),kb,lambda x,y,z,a,b,c:(x,y+.024*(1-a*a)-.010*a**6,z)),kb,(l,.492,f0+.30)); kutu((l,.520,f0+.30),(.055,.012,.055),mt,.004)
    n0=len(NES); H=(HW,HK,HA,HO); hayar(); pilot_h(t); hayar(*H); tasi(n0,.76,-.92); l=.35; cz=lambda u:.283-(u-.74)*.20; koy(yastik(.29,.44,.018,.007,(2,4,1),km,lambda x,y,z,a,b,c:(x,y,z-.20*y)),km,(l,.74,cz(.74))); koy(yastik(.25,.17,.026,.011,(4,2,1),dr,lambda x,y,z,a,b,c:(x,y,z-.20*y-.010*(1-a*a)*(b>.3)*(c<0))),dr,(l,.63,cz(.63)-.014)); kutu((l+.03,.715,cz(.715)-.014),(.13,.10,.006),mat('harita1','#e9e2d0'),.002)
def egit_orta(t):
    dr=mat('deri',t['deri'],'deri',kon=.07); mt=mat('metal','#8f9294'); ek=mat('ekcer','#111214')
    n0=len(NES); H=(HW,HK,HA,HO); hayar(); panel_h(t); hayar(*H); tasi(n0,.78,-.92)
    # rafta kulaklık, harita çantası ve ad; ortada bardaklık
    koy(yastik(.27,.20,.09,.03,(3,2,1),dr),dr,(0,1.095,HA+.055)); kutu((0,1.10,HA+.104),(.05,.05,.010),mt,.004); boru((-.07,1.20,HA+.055),(.07,1.20,HA+.055),.010,dr,10); koy(yastik(.07,.30,.36,.025,(1,3,4),dr),dr,(0,.50,-.48))
    levha((-.13,1.40,HA+.006),(.26,0,0),(0,-.065,0),mat('ad3','#ffffff',resim=RES+'/ad3.png')); kutu((0,.12,-.05),(.16,.24,.30),mat('kabuk',t['kabuk'],'plastik'),.02); [boru((0,.235,z),(0,.243,z),.040,ek,18) for z in(-.11,.01)]; boru((0,.235,-.11),(0,.40,-.11),.030,mat('su','#bcd3d6'),14); boru((0,.40,-.11),(0,.425,-.11),.015,mat('kapak','#b8323f'),12)
    kutu((0,1.540,-.10),(.10,.014,.70),mt,.004); kutu((0,1.5320,-.10),(.075,.006,.66),mat('tavisik','#fff0dc',isima=2.2),.001)
def ikili(a,u): print('ucgen',[sum(len(p.vertices)-2 for p in o.data.polygons) for o in(a,u)],flush=True); k=bpy.data.objects.new('kop',a.data); k.scale=(-1,1,1); bpy.context.collection.objects.link(k)
def egit_yap(t,oz,by):
    egit_cam(); egit_on(t); a=birlestir(list(NES),'bolme'); egit_orta(t); u=birlestir(list(NES),'uc'); ikili(a,u); cam=[]; led=[((0,1.520,-.10),(0,-1,0),.08,.66,5)]
    for s in(1,-1):
        for ad,g in(('arka',22),('kapi',24),('on',46)): _,(f,q),w,h,_=HCAM[ad]; c=hy(f,q,.10); n=hn(f,q); cam.append(((s*c[0],c[1],f),(-s*n[0],-n[1]-(.28 if n[1]<.5 else 0),-n[2]),2*w*.9,2*h*.9,g))
        p=hy(-.45,HS*.80,-.03); led.append(((s*p[0],p[1],-.45),(0,-1,0),.05,.05,1.4)); led.append(((s*.33,.67,1.13),(0,.15,-1),.25,.2,.6))
    isiklar(GOK_,(.86,.93,1),cam); isiklar(LAM_,(1,.74,.48),led)
    for o in(a,u): o.cycles.shadow_terminator_offset=.15; o.cycles.shadow_terminator_geometry_offset=.2
    atlas(a,.0021); atlas(u,.004); return a,u,pisir(a,by,oz),pisir(u,by//2,oz)
# ---------- tandem koltuklar: savaş uçağı, planör ve çift kanatlı. Üstü açık tekne; kaporta yayları dışında gökyüzü boş kalır ----------
def tw(t,f):   # yarım genişlik; öne doğru sivrilir
    b=t['on']; return t['R']*(1-(1-t['uca'])*max(0,(f-b)/(t['B']-b))**2.2)
def ts(t,f): return float(np.interp(f,[t['A'],t['B']],t['S']))
def th(t,f): return float(np.interp(f,[t['A'],t['B']],t['H']))
def tkes(t,f): w,s=tw(t,f),ts(t,f); return [(0,0),(w*.55,0),(w*.80,.012),(w*.93,.07),(w*.985,.20),(w,.40),(w*.995,s-.10),(w*.965,s-.035)]
def hortum(P,r,m,n=10):   # P boyunca tek parça boru
    Q=[np.array(p,float) for p in P]; R=[]
    for q in range(len(Q)): d=Q[min(q+1,len(Q)-1)]-Q[max(q-1,0)]; d/=np.linalg.norm(d)+1e-9; e=np.cross(d,(.13,.21,1.) if abs(d[2])<.9 else (0,1.,0)); e/=np.linalg.norm(e); w=np.cross(e,d); R.append([Q[q]+r*(math.cos(v)*e+math.sin(v)*w) for v in np.linspace(0,2*math.pi,n+1)])
    o=yama(R,m,yum=60); c=(R[0][0]-Q[0]); (Vector(B(c)).dot(o.data.polygons[0].normal)<0 and o.data.flip_normals()); return o
def dugme(l,u,f,n,m,k,tohum): rg=np.random.default_rng(tohum); R=['#d9b45a','#8fb7a2','#d8dcdf','#c9573f']; [kutu((l+(i-(n-1)/2)*.034,u,f+(j-(m-1)/2)*.036),(.022,.009,.022),mat('dg%d'%(q:=int(rg.integers(4))),R[q],isima=.35),.002) for i in range(n) for j in range(m)]
def ekran(l,u,f,w,h,ad,eg=.2):   # kabine (-f) bakan ekran
    ek=mat('ekcer','#111214'); kutu((l,u,f+.010),(w+.030,h+.030,.018),ek,.004,lambda x,y,z,a,b,c:(x,y,z+eg*y)); levha((l+w/2,u+h/2,f+eg*h/2-.0015),(-w,0,0),(0,-h,-eg*h),mat('ek_'+ad,'#ffffff',resim=RES+f'/{ad}.png',isima=.9)); [kutu((l+(q-2)*w/5,u-h/2-.0075,f-eg*(h/2)-.002),(.018,.007,.008),mat('dg2','#d8dcdf',isima=.35),.001) for q in range(5)]
def kadran(l,u,f,r,k,eg=0):   # yuvarlak gösterge: pirinç çerçeve, fildişi ibre
    ek=mat('kad','#17191b'); pr=mat('piring','#a8813f'); ib=mat('ibre','#f3e9cf',isima=.5); boru((l,u,f+.012),(l,u,f-.006),r*1.16,pr,26); boru((l,u,f-.006),(l,u,f-.0072),r,ek,26)
    for q in range(10): a=math.radians(-130+q*29); boru((l+math.sin(a)*r*.76,u+math.cos(a)*r*.76,f-.0085),(l+math.sin(a)*r*.92,u+math.cos(a)*r*.92,f-.0085),.0012,ib,4)
    a=math.radians(k); boru((l,u,f-.010),(l+math.sin(a)*r*.72,u+math.cos(a)*r*.72,f-.010),.0018,ib,5); boru((l,u,f-.008),(l,u,f-.012),r*.12,pr,10)
def koltuk_t(t,f0,w,ust,tip):   # f0 sırtın yeri, w genişlik, ust sırtın tepesi
    dr=mat('deri',t['deri'],'deri' if tip!='planor' else 'kumas',kon=.07); ko=mat('kabuk',t['kabuk'],'sac',olc=1.5); vu=mat('vurgu',t['vurgu'],'kumas',kon=.08); mt=mat('metal','#8f9294'); eg=.34 if tip=='planor' else .22; ot=.30 if tip!='planor' else .20; di=lambda u:-(u-ot)*eg; bo=ust-ot-.12
    koy(yastik(w,.11,.44,.04,(7,1,7),dr,lambda x,y,z,a,b,c:(x,y+(.022*(1-a*a)*(1-c*c)-.010*abs(a)**6)*(b>0)-.018*max(0,c)**3,z)),dr,(0,ot,f0+.25)); kutu((0,ot-.10,f0+.24),(w*.94,.12,.40),ko,.015)
    koy(yastik(w,bo,.085,.036,(7,9,1),dr,lambda x,y,z,a,b,c:(x*(1-.10*max(0,b)**3),y,z+(.020*(1-a*a)-.012*abs(math.sin((b+1)*8))**8+.022*abs(a)**3)*(c>0)+di(ot+.08+bo/2+y))),dr,(0,ot+.08+bo/2,f0+.01))
    koy(yastik(w*1.02,bo+.10,.035,.015,(7,7,1),ko,lambda x,y,z,a,b,c:(x*(1-.12*max(0,b)**3),y,z+di(ot+.06+bo/2+y)+.016*a*a)),ko,(0,ot+.06+bo/2,f0-.055)); koy(yastik(w*.60,.15,.08,.034,(5,3,1),dr,lambda x,y,z,a,b,c:(x*(1-.10*abs(b)**3),y,z+.016*abs(a)**2*(c>0)+di(ust+y))),dr,(0,ust,f0+.005))
    for s in(-1,1):   # omuz ve bel kemeri
        P=[(s*.055,ust-.10,f0+di(ust-.10)+.092)]+[(s*(.060+.020*q),u,f0+di(u)+.092+.004*math.sin(q*3)) for q,u in enumerate(np.linspace(ust-.20,ot+.22,5))]+[(s*.10,ot+.085,f0+.12),(s*.075,ot+.088,f0+.20)]; bant(P,(.019,0,0),vu,(0,.6,f0-.3))
        bant([(s*w*.47,ot+.02,f0+.10),(s*w*.40,ot+.078,f0+.14),(s*.06,ot+.092,f0+.20)],(0,0,.019),vu,(0,-.2,f0+.2))
    boru((0,ot+.088,f0+.20),(0,ot+.104,f0+.20),.030,mt,18); return di
def tandem_on(t,id):
    dv=mat('duvar',t['duvar'],'sac' if id!='akrobasi' else 'deri',kon=.06); ko=mat('kabuk',t['kabuk'],'sac',olc=1.5); mt=mat('metal','#8f9294'); ek=mat('ekcer','#111214'); dr=mat('deri',t['deri'],'deri' if id!='planor' else 'kumas',kon=.07); vu=mat('vurgu',t['vurgu'],'kumas',kon=.08); pr=mat('piring','#a8813f'); F=np.linspace(t['A'],t['B'],26); con=mat('conta','#1c1d1f'); hl=mat('hali',t['hali'],'hali')
    o=yama([[(l,u,f) for l,u in tkes(t,f)[2:]] for f in F],dv,yum=50); disa(o,(9,.4,.5)); yama([[(l,0,f) for l in(0,tw(t,f)*.5,tw(t,f)*.82)] for f in F],hl,yum=0,ters=True)
    # pencere altı kenarı: yastıklı iç dudak, conta ve dış ray
    R=lambda f:[(tw(t,f)*.965,ts(t,f)-.050),(tw(t,f)*.930,ts(t,f)-.030),(tw(t,f)*.925,ts(t,f)-.006),(tw(t,f)*.950,ts(t,f)+.008),(tw(t,f)*.995,ts(t,f)+.010)]; P=yama([[(l,u,f) for l,u in R(f)] for f in F],dr if id=='akrobasi' else con,yum=70); disa(P,(9,.3,.5))
    D_=lambda f:[(tw(t,f)*.995,ts(t,f)+.010),(tw(t,f)+.012,ts(t,f)+.016),(tw(t,f)+.045,ts(t,f)+.012),(tw(t,f)+.075,ts(t,f)-.015),(tw(t,f)+.085,ts(t,f)-.10)]; P=yama([[(l,u,f) for l,u in D_(f)] for f in F],dr if id=='akrobasi' else ko,yum=60); disa(P,(0,.2,.5))
    # iki uç: arka bölme ve ön güverte
    a=t['A']; K=tkes(t,a); yz([[(l*q,u,a+.002) for q in(0,.5,1)] for l,u in K[1:]+[(K[-1][0],ts(t,a)+.01)]],dv,(0,0,1),yum=0); w=tw(t,a); yz([[(l,ts(t,a)+.012+(.05 if id!='akrobasi' else .10)*(1-(l/w)**2)*q,a-.14*(1-q)) for l in np.linspace(0,w+.05,6)] for q in(1,.5,0)],ko,(0,1,.2),yum=60); yz([[(l,u,a+.003) for l in(0,w*.9)] for u in(ts(t,a)-.05,ts(t,a)+.02)],ko,(0,0,1),yum=0)
    f1=t['on']+.62*(t['B']-t['on']); yz([[(q*(tw(t,f)+.01),ts(t,f)+.012+.05*(1-q*q)*(1-((f-f1)/(t['B']-f1))),f) for q in np.linspace(0,1,6)] for f in np.linspace(f1,t['B'],6)],mat('mat','#1d2022','sac'),(0,1,0),yum=60)
    b=t['B']-.012; K=tkes(t,b); yz([[(l*q,u,b) for q in(0,.5,1)] for l,u in K[1:]+[(K[-1][0],ts(t,b)+.004)]],dv,(0,0,-1),yum=0)
    # yan konsollar
    if id=='savas':
        for f0,f2 in((-.20,.44),(.88,1.30)): f=(f0+f2)/2; w=tw(t,f); kutu((w*.80,.46,f),(.16,.10,f2-f0),ko,.012); kutu((w*.80,.513,f),(.135,.008,f2-f0-.03),ek,.003); dugme(w*.80,.519,f+.06,3,7,.0,int(9+f0*10))
        boru((.315,.52,-.10),(.315,.60,-.08),.012,mt,10); koy(yastik(.040,.085,.075,.018,(1,2,2),ek),ek,(.315,.62,-.075))
        for f in(-.30,.12,.54,1.0): w=tw(t,f); s=ts(t,f); kutu((w*.985,(s+.30)/2,f),(.022,s-.36,.030),ko,.006); [boru((w*.985-.010,u,f),(w*.985-.014,u,f),.006,mt,8) for u in np.linspace(.34,s-.12,4)]
        w=tw(t,.30); kutu((w-.012,ts(t,.30)-.10,.30),(.010,.012,.80),vu,.002)
    elif id=='planor':
        for f0,f2 in((-.16,.44),(1.0,1.45)): f=(f0+f2)/2; w=tw(t,f); koy(yastik(.022,.17,f2-f0,.009,(1,3,6),dr),dr,(w*.985,.35,f)); kutu((w*.975,.44,f),(.024,.012,f2-f0+.02),ko,.004)
        w=tw(t,.10); boru((w-.05,.50,-.16),(w-.05,.50,.52),.008,mt,10); koy(yastik(.030,.030,.11,.013,(1,1,2),vu),mat('mavik','#2f62a8'),(w-.05,.50,.02)); boru((w-.05,.50,.52),(w,.50,.56),.007,mt,8); boru((w-.05,.50,-.16),(w,.50,-.20),.007,mt,8)
        w=tw(t,.30); boru((w+.004,ts(t,.30)-.09,.34),(w-.016,ts(t,.30)-.09,.34),.034,mt,20); boru((w-.016,ts(t,.30)-.09,.34),(w-.018,ts(t,.30)-.09,.34),.024,ek,16)
    else:
        for f in np.arange(t['A']+.12,t['B']-.05,.17): disa(yama([[(l-.007,u,f+q) for q in(-.003,.003)] for l,u in tkes(t,f)[3:]],mat('dikis','#e2c089'),yum=0),(9,.4,f))   # dikişli deri döşeme
        yz([[(tw(t,f)*.985-.006,u,f) for f in np.linspace(t['A']+.02,t['B']-.05,12)] for u in(.695,.715)],pr,(-1,0,0),yum=0); w=tw(t,.10); koy(yastik(.026,.20,.26,.010,(1,2,3),dr),mat('cep','#74492f','deri',kon=.07),(w-.022,.46,.12)); kutu((w-.024,.575,.10),(.006,.13,.16),mat('harita1','#e9e2d0'),.002)
    # kaporta yayları (sol yarı)
    for i,f in enumerate(t['yay']):
        w,s,h=tw(t,f)+.018,ts(t,f)+.005,th(t,f); g=.030 if i else .045; q=np.linspace(0,math.pi/2,16); m=ko if id=='savas' else mat('beyaz','#f0efe9','plastik')
        E=lambda d:[(w*math.cos(a)**.8-d*math.cos(a),s+(h-s)*math.sin(a)**.8-d*math.sin(a)) for a in q]; J=[(0,-g),(.014,-g*.8),(.018,0),(.014,g*.8),(0,g),(-.006,g),(-.006,-g)]
        o=yama([[(l,u,f+z-.10*(1-(u-s)/(h-s))*(i>0)) for l,u in E(d)] for d,z in J],m,yum=50); disa(o,(0,s+.1,f)); 
        if i: e0,e1=E(.004),E(.050); z=lambda u:f-.045-.10*(1-(u-s)/(h-s)); hortum([(*e0[8],z(e0[8][1])+.03)]+[(*e1[k],z(e1[k][1])) for k in(8,7,6,5,4)]+[(*e0[4],z(e0[4][1])+.03)],.0095,dr)   # tutamak
def tandem_orta(t,id):
    ko=mat('kabuk',t['kabuk'],'sac',olc=1.5); mt=mat('metal','#8f9294'); ek=mat('ekcer','#111214'); vu=mat('vurgu',t['vurgu'],'kumas',kon=.08); dr=mat('deri',t['deri'],'deri' if id!='planor' else 'kumas',kon=.07); pn=mat('panel','#26292c','sac'); R=t['R']; pr=mat('piring','#a8813f')
    gu=t['goz']['k'][1]; fo=t['on']-.08 if id!='akrobasi' else .40; uo=gu-(.12 if id!='akrobasi' else .16); koltuk_t(t,-.30,R*1.28,gu-.06,id); di=koltuk_t(t,fo,R*1.22,uo,id)
    def lovye(f,u): boru((0,.02,f),(0,.20,f-.02),.012,mt,10); boru((0,.20,f-.02),(0,u,f-.05),.011,ek,10); koy(yastik(.036,.11,.044,.016,(1,3,2),ek),ek,(0,u+.04,f-.055)); kutu((0,.05,f),(.10,.09,.10),mat('koruk','#202224','deri'),.02)
    if id=='savas':
        # ön koltuğun arkasında misafir ekranları
        f=fo-.285; kutu((0,.76,f+.045),(.56,.33,.07),pn,.015,lambda x,y,z,a,b,c:(x*(1-.10*max(0,-b)),y,z+.2*y)); koy(yastik(.60,.030,.13,.013,(9,1,2),pn,lambda x,y,z,a,b,c:(x*(1-.10*max(0,c)),y-.030*a*a,z)),pn,(0,.945,f+.03))
        ekran(.135,.80,f,.225,.150,'ufuk'); ekran(-.135,.80,f,.225,.150,'ekran'); levha((.075,.700,f-.024),(-.15,0,0),(0,-.0375,-.0075),mat('ad2','#ffffff',resim=RES+'/ad2.png',isima=.25)); [kadran(s*.20,.665,f-.026,.030,k) for s,k in((1,40),(-1,-70))]
        lovye(.20,.47); [kutu((s*.13,.14,fo-.18),(.09,.12,.02),mt,.005) for s in(1,-1)]
        # başlık: ön koltuğun üstüne asılı kask torbası; tutma halkaları
        for s in(1,-1): boru((s*.09,.335,.13),(s*.09,.40,.15),.007,mat('sari','#e3b22c'),8); boru((s*.09,.40,.15),(s*.02,.40,.15),.007,mat('sari','#e3b22c'),8)
        on=t['on']+.62*(t['B']-t['on']); f=on-.12; s=ts(t,on); kutu((0,s-.10,f+.05),(.50,.30,.06),pn,.015); ekran(.12,s-.09,f+.015,.20,.14,'ufuk',0); ekran(-.12,s-.09,f+.015,.20,.14,'ekran',0); koy(yastik(.60,.035,.26,.015,(9,1,3),pn,lambda x,y,z,a,b,c:(x*(1-.12*max(0,c)),y-.045*a*a,z)),mat('mat','#1d2022','sac'),(0,s+.075,f+.10)); lovye(fo+.48,.46)
        levha((.09,uo-.08,fo+di(uo-.08)-.096),(-.18,0,0),(0,-.045,0),mat('ad2','#ffffff',resim=RES+'/ad2.png',isima=.25))
    elif id=='planor':
        f=fo-.285; kutu((0,.62,f+.05),(.24,.26,.05),ko,.02,lambda x,y,z,a,b,c:(x*(1-.15*max(0,-b)),y,z+.25*y)); [kadran(l,u,f+.012+.25*(u-.62),.043,k) for l,u,k in((.058,.685,30),(-.058,.685,-60),(.058,.575,100),(-.058,.575,-10))]
        lovye(.22,.46); on=t['on']+.62*(t['B']-t['on']); f=on-.10; s=ts(t,on); kutu((0,s-.06,f+.05),(.30,.28,.05),pn,.02); [kadran(l,s+u,f+.018,.045,k) for l,u,k in((.075,.02,20),(-.075,.02,-40),(.075,-.10,80),(-.075,-.10,-90))]; koy(yastik(.40,.030,.20,.013,(8,1,3),pn,lambda x,y,z,a,b,c:(x*(1-.12*max(0,c)),y-.030*a*a,z)),mat('mat','#1d2022','sac'),(0,s+.095,f+.08)); boru((0,s+.10,f+.10),(0,s+.135,f+.10),.030,mat('pusula','#1b2f3a'),18); lovye(fo+.52,.44)
        # harita cebi, su şişesi, ad
        koy(yastik(.26,.17,.020,.009,(4,2,1),dr,lambda x,y,z,a,b,c:(x,y,z+di(.40+y))),dr,(0,.40,fo-.115)); boru((-R*.72,.05,.40),(-R*.72,.25,.38),.032,mat('su','#bcd3d6'),16); boru((-R*.72,.25,.38),(-R*.72,.28,.377),.016,vu,12); levha((.08,uo-.08,fo+di(uo-.08)-.096),(-.16,0,0),(0,-.04,0),mat('ad3','#ffffff',resim=RES+'/ad3.png'))
    else:
        ah=mat('ahsap','#7a4a26','ahsap'); cc=mat('camc','#8f7440')
        # misafirin ahşap panosu ve iki küçük rüzgârlık
        f=fo-.215; kutu((0,.68,f+.03),(.50,.20,.022),ah,.008); [kadran(l,.69,f+.017,r,k) for l,r,k in((0,.052,35),(.135,.040,-50),(-.135,.040,80))]; levha((.06,.612,f+.017),(-.12,0,0),(0,-.030,0),mat('ad3','#ffffff',resim=RES+'/ad3.png'))
        fr=t['B']-.08; kutu((0,.70,fr-.05),(.52,.22,.022),ah,.008); [kadran(l,.71,fr-.063,r,k) for l,r,k in((0,.056,-20),(.14,.042,60),(-.14,.042,-80))]; lovye(.17,.46); lovye(fo+.34,.44)
        for f,h,w in((t['B']-.02,.20,.27),(fo-.10,.15,.25)):
            s=ts(t,f)+.012; q=np.linspace(0,math.pi,17); P=[np.array([w*math.cos(a),s+h*math.sin(a)**.55,f-.20*math.sin(a)**.55*h/.2-.06*abs(math.cos(a))**2]) for a in q]; hortum(P,.0075,cc); boru(P[0],P[-1],.0075,cc,10)
        # deri başlık ve gözlük, ön koltuğun arkasında asılı
        fo=fo+di(uo-.13)-.035; kutu((.0,uo-.02,fo-.08),(.03,.03,.05),pr,.004); bl=mat('baslik','#5a3820','deri',kon=.09); koy(yastik(.16,.17,.07,.034,(6,6,2),bl,lambda x,y,z,a,b,c:(x*(1-.25*max(0,b)**2),y,z)),bl,(0,uo-.13,fo-.10)); [koy(yastik(.035,.12,.030,.012,(1,3,1),bl),bl,(s*.075,uo-.22,fo-.10)) for s in(1,-1)]
        for s in(1,-1): boru((s*.038,uo-.10,fo-.130),(s*.038,uo-.10,fo-.150),.034,pr,20); boru((s*.038,uo-.10,fo-.150),(s*.038,uo-.10,fo-.1515),.027,mat('gozluk','#6d8791'),18)
        kutu((0,uo-.10,fo-.128),(.17,.022,.010),ek,.002)
        s=ts(t,t['A']); koy(yastik(.30,.17,.10,.04,(6,3,1),dr),dr,(0,s+.13,t['A']-.03))
def tandem_yap(t,oz,by):
    tandem_on(t,id); a=birlestir(list(NES),'bolme'); tandem_orta(t,id); u=birlestir(list(NES),'uc'); ikili(a,u); m=(t['A']+t['B'])/2; L=t['B']-t['A']; cam=[((0,3.2,m),(0,-1,0),4,L+3,260)]+[((s*2.6,1.7,m),(-s,-.35,0),2,L+1,70) for s in(1,-1)]+[((0,1.8,t['B']+2.2),(0,-.3,-1),3,2,60),((0,1.8,t['A']-2.2),(0,-.3,1),3,2,45)]
    led=[((s*(tw(t,f)*.93-.012),ts(t,f)-.055,f),(-s,-1,0),.02,.35,1.8) for s in(1,-1) for f in(-.15,.30,t['on']+.15)]+[((0,ts(t,.1)-.02,t['on']-.42),(0,.15,-1),.3,.12,.5)]
    isiklar(GOK_,(.86,.93,1),cam); isiklar(LAM_,(1,.70,.42) if id!='savas' else (.72,.86,1),led)
    for o in(a,u): o.cycles.shadow_terminator_offset=.15; o.cycles.shadow_terminator_geometry_offset=.2
    atlas(a,.003); atlas(u,.003,1.6); return a,u,pisir(a,by//2,oz),pisir(u,by,oz)
def birlestir(L,ad):
    bpy.ops.object.select_all(action='DESELECT')
    for o in L: o.select_set(True)
    bpy.context.view_layer.objects.active=L[0]; bpy.ops.object.join(); o=bpy.context.view_layer.objects.active; o.name=o.data.name=ad; NES.clear(); return o
def atlas(o,marj,buyut=1):   # buyut: resimli yüzeylere (yazı, etiket) kaç kat sık doku
    u=o.data.uv_layers.new(name='pis'); o.data.uv_layers.active=u; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active=o; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(72),island_margin=.0,area_weight=.4,correct_aspect=True); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.average_islands_scale(); (buyut!=1 and buyutme(o,buyut)); bpy.ops.uv.pack_islands(margin=marj,rotate=True,margin_method='ADD',shape_method='AABB'); bpy.ops.object.mode_set(mode='OBJECT')
def buyutme(o,k):   # yazılara k kat sık, görünmeyen arkalara seyrek doku; tek parça açılan örtünün yerleşimi 'resim' katmanından gelir
    bpy.ops.object.mode_set(mode='OBJECT'); me=o.data; u=me.uv_layers.active.data; rs=me.uv_layers['resim'].data; K=[k if any(n.type=='TEX_IMAGE' and n.name!='pis' for n in m.node_tree.nodes) else {'arkaz':.2,'golgeyer':.12,'palet':.4,'alt':.6}.get(m.name,1) for m in me.materials]; ort=[m.name=='ortu' for m in me.materials]
    al=lambda L:abs(sum(L[a][0]*L[a-1][1]-L[a-1][0]*L[a][1] for a in range(len(L))))/2; P=[p for p in me.polygons if K[p.material_index]==1 and not ort[p.material_index]]; g=math.sqrt(sum(al([tuple(u[l].uv) for l in p.loop_indices]) for p in P)/sum(p.area for p in P))
    for p in me.polygons:
        for l in p.loop_indices:
            if ort[p.material_index]: u[l].uv=rs[l].uv*g*1.2
            elif K[p.material_index]!=1: u[l].uv*=K[p.material_index]
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT')
def isiklar(grup,renk,L):
    for (c,yon,w,h,g) in L:
        d=bpy.data.lights.new('i','AREA'); d.shape='RECTANGLE'; d.size=w; d.size_y=h; d.energy=g; d.color=renk; o=bpy.data.objects.new('i',d); o.location=B(c); o.rotation_euler=Vector(B(yon)).to_track_quat('-Z','Y').to_euler(); bpy.context.collection.objects.link(o); grup.append(o)
def temizle(a):   # ışık haritasındaki gürültüyü Blender'ın yapay zekâ gürültü gidericisiyle al
    sc=bpy.context.scene; h,w=a.shape[:2]; im=bpy.data.images.new('tz',w,h,float_buffer=True); a=cv2.medianBlur(a,3); im.pixels=np.dstack([a[::-1],np.ones((h,w),np.float32)]).ravel(); im.filepath_raw=f'/tmp/kabin_r/tz_{id}.exr'; im.file_format='OPEN_EXR'; im.save(); im2=bpy.data.images.load(f'/tmp/kabin_r/tz_{id}.exr')
    sc.use_nodes=True; n=sc.node_tree; n.nodes.clear(); x=n.nodes.new('CompositorNodeImage'); x.image=im2; y=n.nodes.new('CompositorNodeDenoise'); z=n.nodes.new('CompositorNodeOutputFile'); z.base_path='/tmp/kabin_r'; z.file_slots[0].path='tzc_'+id+'_'; z.format.file_format='OPEN_EXR'; z.format.color_depth='32'; c=n.nodes.new('CompositorNodeComposite'); n.links.new(x.outputs[0],y.inputs[0]); n.links.new(y.outputs[0],z.inputs[0]); n.links.new(y.outputs[0],c.inputs[0])
    sc.render.resolution_x=w; sc.render.resolution_y=h; sc.render.resolution_percentage=100; bpy.ops.render.render(); q=bpy.data.images.load('/tmp/kabin_r/tzc_%s_%04d.exr'%(id,sc.frame_current)); r=np.array(q.pixels[:],np.float32).reshape(h,w,4)[::-1,:,:3]; [bpy.data.images.remove(k) for k in(im,im2,q)]; sc.use_nodes=False; return np.maximum(r,0)
def pisir(o,boy,ornek):
    sc=bpy.context.scene; im={k:bpy.data.images.new(o.name+k,boy,boy,float_buffer=True) for k in('renk','isima','gok','lamba')}; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active=o; o.data.uv_layers.active=o.data.uv_layers['pis']; sc.render.bake.margin=12; sc.render.bake.margin_type='EXTEND'; sc.render.bake.use_clear=True; R={}
    def yap(k,tip,ps,n):
        sc.cycles.samples=n
        for m in bpy.data.materials:
            if not m.use_nodes: continue
            nd=m.node_tree.nodes; t=nd.get('pis') or nd.new('ShaderNodeTexImage'); t.name='pis'; t.image=im[k]; nd.active=t
        t0=time.time(); bpy.ops.object.bake(type=tip,pass_filter=ps) if ps else bpy.ops.object.bake(type=tip); R[k]=np.array(im[k].pixels[:],np.float32).reshape(boy,boy,4)[::-1,:,:3]; print('  ',o.name,k,'%.0fs'%(time.time()-t0),flush=True)
    yap('renk','DIFFUSE',{'COLOR'},4); yap('isima','EMIT',None,1)
    def guc(v):
        for m in MAT.values(): m.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value=m['isima']*v
    for g,k in((GOK,'gok'),(LAM,'lamba')):
        for a in GOK+LAM: a.hide_render=a not in g
        guc(k=='lamba'); yap(k,'DIFFUSE',{'DIRECT','INDIRECT'},ornek)
    guc(1); R['gok']=temizle(R['gok']); R['lamba']=temizle(R['lamba']); return R
def ada(o,R,pz=.16):   # her UV adasını ayrı ele al: pütürü ada içinde yumuşat, kenar pikselini adanın içinden doldur (yoksa birleşim yerlerinde çizgi kalır)
    boy=R['renk'].shape[0]; me=o.data; uv=np.zeros(len(me.loops)*2,np.float32); me.uv_layers['pis'].data.foreach_get('uv',uv); uv=uv.reshape(-1,2)*boy; uv[:,1]=boy-uv[:,1]; bas=np.zeros((boy,boy),np.uint8)
    for p in me.polygons: cv2.fillConvexPoly(bas,np.round((uv[p.loop_start:p.loop_start+p.loop_total]-.5)*16).astype(np.int32),255,cv2.LINE_8,4)
    ic=(cv2.distanceTransform(bas,cv2.DIST_L2,5)>1.6)|((bas>0)&(cv2.dilate((cv2.distanceTransform(bas,cv2.DIST_L2,5)>1.6).astype(np.uint8),np.ones((9,9)))==0)); w=ic.astype(np.float32)
    for k in('gok','lamba'):
        L=np.log(R[k]+1e-3)
        for _ in range(3 if pz<.2 else 5):   # ada dışını sayma, büyük ışık farkını koru
            m=cv2.GaussianBlur(L*w[...,None],(0,0),2.4)/np.maximum(cv2.GaussianBlur(w,(0,0),2.4),1e-4)[...,None]; f=np.exp(-(np.abs(m-L).max(2)/pz)**2)[...,None]*w[...,None]; L=L+(m-L)*f
        R[k]=np.maximum(np.exp(L)-1e-3,0)
    _,lb=cv2.distanceTransformWithLabels((~ic).astype(np.uint8),cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL); y,x=np.nonzero(ic); Y=np.zeros(lb.max()+1,int); X=Y.copy(); Y[lb[y,x]]=y; X[lb[y,x]]=x
    for k in R: R[k]=R[k][Y[lb],X[lb]]
    return R
def kaydet(R,ad,s1,s2):
    ton=lambda x:np.clip(1-np.exp(-x*1.15),0,1)**(1.12/2.2)   # yumuşak parlak uç
    a=ton(R['renk']*R['gok']*s1); b=ton(R['renk']*R['lamba']*s2+R['isima']*.9)
    for x,k in((a,'g'),(b,'l')): cv2.imwrite(f'{CIK}/{ad}_{k}.jpg',(x[...,::-1]*255+np.random.default_rng(1).uniform(0,1,x.shape)).clip(0,255).astype(np.uint8),[cv2.IMWRITE_JPEG_QUALITY,87])
def cikti(id,L):
    for o,ad in L:
        m=bpy.data.materials.new(ad); m.use_nodes=True; n=m.node_tree; b=n.nodes['Principled BSDF']; b.inputs['Roughness'].default_value=.8; b.inputs['Metallic'].default_value=0
        for k,g in(('g','Base Color'),('l','Emission Color')): t=n.nodes.new('ShaderNodeTexImage'); t.image=bpy.data.images.load(f'{CIK}/{ad}_{k}.jpg'); n.links.new(t.outputs['Color'],b.inputs[g])
        b.inputs['Emission Strength'].default_value=1.; o.data.materials.clear(); o.data.materials.append(m)
        for p in o.data.polygons: p.material_index=0
        o.data.uv_layers.remove(o.data.uv_layers['resim'])
    bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o,_ in L]; bpy.ops.export_scene.gltf(filepath=f'{CIK}/i_{id}.glb',export_format='GLB',use_selection=True,export_yup=True,export_image_format='JPEG',export_jpeg_quality=87,export_normals=True,export_texcoords=True)
if __name__=='__main__':
    id=sys.argv[1]; hizli='hizli' in sys.argv; t=T[id]; t0=time.time(); HAM='/tmp/kabin_r/ham_'+id+'.npz'; D=t.get('D',D); KP=D/t.get('dolap',2)
    if 'doku' in sys.argv:   # pişmişi yeniden kullan, yalnız dokuyu düzenle ve paketle
        bpy.ops.wm.open_mainfile(filepath='/tmp/kabin_r/k_'+id+'.blend'); a,u=bpy.data.objects['bolme'],bpy.data.objects['uc']; h=np.load(HAM); Ra,Ru=[{k[2:]:h[k] for k in h.files if k[0]==q} for q in 'au']
    else:
        bpy.ops.wm.read_factory_settings(use_empty=True); RES=resimler(); sc=bpy.context.scene; sc.render.engine='CYCLES'; sc.cycles.device='CPU'; sc.cycles.max_bounces=6; sc.cycles.use_adaptive_sampling=False; w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(0,0,0,1)
        oz=16 if hizli else 28; by=1024 if hizli else 2048; GOK=GOK_=[]; LAM=LAM_=[]
        if t.get('tip')=='salon': a,u,Ra,Ru=salon_yap(t,oz,by)
        elif t.get('tip')=='heli': a,u,Ra,Ru=heli_yap(t,oz,by)
        elif t.get('tip')=='ada': a,u,Ra,Ru=ada_yap(t,oz,by)
        elif t.get('tip')=='egit': a,u,Ra,Ru=egit_yap(t,oz,by)
        elif t.get('tip')=='tandem': a,u,Ra,Ru=tandem_yap(t,oz,by)
        elif t.get('tip')=='yuk': a,u,Ra,Ru=yuk_yap(t,oz,by)
        else:
            bolme(t); a=birlestir(list(NES),'bolme'); uc(t); u=birlestir(list(NES),'uc'); print('ucgen',[sum(len(p.vertices)-2 for p in o.data.polygons) for o in(a,u)],flush=True)
            PV=t.get('tip')=='pervane'; SU=PV or t.get('tip')=='super'; pk=t.get('pk',1); BZ=t.get('tip')=='business'; EK=t.get('tip')=='ekonomi'; N=2; KOP=[]
            for i in range(-N,N+1):
                for s in(1,-1):
                    if i==0 and s==1: continue
                    k=bpy.data.objects.new('kop',a.data); k.scale=(s,1,1); k.location=(0,-i*D,0); bpy.context.collection.objects.link(k); KOP.append(k)
            cam=[];led=[]
            for i in range(-N,N+1):
                for s in(1,-1):
                    for k in range(round(D/PEN)): cam.append(((s*(duvar_l(t,PU)+.15),PU+.01,i*D+PEN*(k+.5)),(-s,-.28,0),.22*pk,.33*pk,9))
                    if SU: led.append(((s*.862,1.815,i*D+D/2),(-s*.6,.8,0),D,.04,5.)); led.append(((s*1.20,1.50,i*D+D/2),(s*.25,-1,0),D,.03,2.2)); led.append(((s*.32,1.985,i*D+D/2),(0,-1,0),D,.03,6.*(not PV)+1e-4)); [led.append(((0,1.975,i*D+q),(0,-1,0),.14,.14,1.7)) for q in(.4,1.2) if PV and s>0]; continue
                    if 'ust' in t: led.append(((s*1.93,2.09,i*D+D/2),(-s*.75,.65,0),D,.04,7.)); led.append(((s*1.05,2.29,i*D+.8),(0,-1,0),.5,D*.7,5.)); led.append(((s*.13,.93,i*D+.24),(0,-1,0),.08,.08,1.6)); led.append(((s*2.0,2.0,i*D+D/2),(-.2*s,-1,0),.2,D*.6,2.)); continue
                    x=t.get('kx',0); led.append(((s*(1.02+x),2.02,i*D+D/2),(-s*.5,.85,0),D,.05,5.5)); led.append(((s*(1.70+x),1.52,i*D+D/2),(s*.25,-1,0),D,.04,3.2)); led.append(((s*(.965+x),1.60,i*D+D/2),(-s*.35,-1,0),D,.04,2.2))
                    if BZ: led.append(((s*1.06,2.30,i*D+D/2),(-s*.75,.6,0),D,.04,6.5)); led.append(((s*2.12,1.55,i*D+.5),(0,-1,0),.05,.05,1.6)); led.append(((s*.40,2.41,i*D+D/2),(0,-1,0),.3,D*.6,3.))
                    if EK: led.append(((s*.63,2.05,i*D+D/2),(s*.8,.55,0),D,.04,6.)); led.append(((s*1.315,2.18,i*D+D/2),(0,-1,0),.2,D*.6,3.)); led.append(((s*.30,1.66,i*D+D/2),(0,-1,0),.3,D*.5,1.2))
                if not(BZ or EK or SU): led.append(((0,2.14,i*D+D/2),(0,-1,0),.24,D*.55,9))
            isiklar(GOK,(.86,.93,1),cam); isiklar(LAM,(1,.74,.48),led)
            for o in(a,u): o.cycles.shadow_terminator_offset=.15; o.cycles.shadow_terminator_geometry_offset=.2   # az köşeli yuvarlak yüzeylerde pütürlü gölgeyi önler
            atlas(a,.0021); atlas(u,.004,2 if 'merdiven' in t else 1); oz=16 if hizli else 28; by=1024 if hizli else 2048
            u.hide_render=True; Ra=pisir(a,by,oz); u.hide_render=False
            # uç parça: kabinin burun tarafına konur; bölmeler geride kalır
            for i,k in enumerate([a]+KOP): k.location=(k.location[0],k.location[1]+(N+1)*D,0)
            for l in GOK+LAM: l.location=(l.location[0],l.location[1]+(N+1)*D,l.location[2])
            isiklar(LAM,(1,.74,.48),[((0,2.19,.95),(0,-1,0),3.6,.9,16)]+[((q*1.31,2.0,MG+.6),(0,-1,0),.2,.5,5) for q in(1,-1)]+[((0,(i+1)*BH+1.75,MG+.12+i*BY),(0,-1,.25),1.3,.9,11) for i in(1,5,9,13)]+[((0,BN*BH+1.95,MG+.12+BN*BY+.6),(0,-1,0),1,.7,9)] if 'merdiven' in t else [((q*1.21,2.0,.6),(0,-1,0),.2,.5,6) for q in(1,-1)]+[((q*2.02,1.68,-.10),(0,0,-1),.05,.1,1.5) for q in(1,-1)]+[((0,1.86,.10),(0,-1,.4),1.1,.04,2.5)] if BZ or EK else [((0,1.90,.65),(0,-1,0),.2,.6,5)]+[((q*.86,1.90,-.35),(0,-1,.5),.7,.05,2.2) for q in(1,-1)] if SU else [((0,2.08,.65),(0,-1,0),.24,.6,9),((1.6,1.72,-.10),(0,0,-1),.05,.1,1.5),((-1.6,1.72,-.10),(0,0,-1),.05,.1,1.5)]); Ru=pisir(u,by if 'merdiven' in t else by//2,oz)
        a.location=(0,0,0); np.savez_compressed(HAM,**{'a_'+k:v for k,v in Ra.items()},**{'u_'+k:v for k,v in Ru.items()})
        bpy.ops.wm.save_as_mainfile(filepath='/tmp/kabin_r/k_'+id+'.blend')
    pu=t.get('puruz',.16); Ra,Ru=ada(a,Ra,pu),ada(u,Ru,pu); md=lambda k:float(np.percentile((Ra['renk']*Ra[k]).mean(2)[Ra['renk'].mean(2)>.35],60)); pz=t.get('poz',1); s1,s2=.42*pz/md('gok'),.30*pz/md('lamba'); print('olcek',s1,s2)
    kaydet(Ra,'bolme_'+id,s1,s2); kaydet(Ru,'uc_'+id,s1,s2)
    cikti(id,[(a,'bolme_'+id),(u,'uc_'+id)]); json.dump(dict(D=D,pen=t.get('pen',PEN),pu=t.get('pu',PU),R=t['R'],uc=t['uc'],goz=t['goz'],**{k:t[k] for k in('ic','icy','kay','pk','ara') if k in t},**({'salon':SL} if t.get('tip') in('salon','heli','ada','egit','tandem') else {}),**(kamlar(t) if t.get('tip') in('heli','ada','egit','tandem') else {}),**{k:t[k] for k in('kat','tek','yuv','yakin','tekuc','taban','icz') if k in t}),open(f'{CIK}/i_{id}.json','w')); print('sure %.0f'%(time.time()-t0),os.path.getsize(f'{CIK}/i_{id}.glb')//1024,'KB'); sys.stdout.flush(); os._exit(0)   # bpy kapanışta bazen çöküyor
