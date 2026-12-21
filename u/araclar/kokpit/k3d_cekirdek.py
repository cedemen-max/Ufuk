"""CinAir kokpitleri: Blender ile kendi tasarımımız. Koordinat: pilot gözü (0,0,0), x sağ, y yukarı, z ileri (metre).
Çıktı glTF: uçak modeliyle aynı eksen (+x sol, +y yukarı, +z burun), uçak kökenine göre (göz konumu eklenir)."""
import bpy, bmesh, math, json, os, numpy as np
from mathutils import Vector, Matrix

E=[0,0,0]          # göz konumu (glTF, uçak kökenine göre)
OBJ=[]; NODES={}; MATS={}; META={}; DEKAL=[]

def G(c): return Vector((E[0]-c[0], E[1]+c[1], E[2]+c[2]))
def B(g): return Vector((g[0], -g[2], g[1]))
def BC(c): return B(G(c))
def DB(v): return Vector((-v[0], -v[2], v[1]))           # yön: kokpit → Blender
def nv(v): v=Vector(v); return v/(v.length or 1)
def add(a,b,k=1): return [a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k]
def rx(t): return [0,-math.cos(t),-math.sin(t)]           # geriye t kadar yatık yüzeyde aşağı

def sifirla():
    bpy.ops.wm.read_factory_settings(use_empty=True); OBJ.clear(); NODES.clear(); MATS.clear(); META.clear(); DEKAL.clear()

DESEN=[None]
def mat(renk, rough=.75, metal=0., ad=None, desen=None):
    if len(renk)==4: renk='#'+''.join(ch*2 for ch in renk[1:])
    desen=desen or DESEN[0]
    k=ad or f'{renk}_{rough}_{metal}_{desen}'
    if k in MATS: return MATS[k]
    m=bpy.data.materials.new(k); m.use_nodes=True; nt=m.node_tree; b=nt.nodes['Principled BSDF']
    c=[int(renk[i:i+2],16)/255 for i in (1,3,5)]; c=[x**2.2 for x in c]
    b.inputs['Base Color'].default_value=(*c,1); b.inputs['Roughness'].default_value=rough; b.inputs['Metallic'].default_value=metal
    if desen:   # yüzey dokusu: boya beneği, kumaş, post, halı
        olc,kon,koy,ack={'boya':(260,.6,.9,1.06),'kumas':(900,1.,.72,1.12),'post':(140,1.,.62,1.18),'hali':(700,1.,.7,1.15)}[desen]
        tc=nt.nodes.new('ShaderNodeTexCoord'); nz=nt.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value=olc; nz.inputs['Detail'].default_value=6 if desen=='post' else 2; nz.inputs['Roughness'].default_value=.7
        cr=nt.nodes.new('ShaderNodeValToRGB'); cr.color_ramp.elements[0].color=(*[x*koy for x in c],1); cr.color_ramp.elements[1].color=(*[min(1,x*ack) for x in c],1)
        cr.color_ramp.elements[0].position=.5-.25*kon; cr.color_ramp.elements[1].position=.5+.25*kon
        nt.links.new(tc.outputs['Object'],nz.inputs['Vector']); nt.links.new(nz.outputs['Fac'],cr.inputs['Fac']); nt.links.new(cr.outputs['Color'],b.inputs['Base Color'])
    MATS[k]=m; return m

def _bitir(o, renk, bevel, seg=2, rough=.75, metal=0., node=None, yumusak=True, desen=None):
    if bevel>0:
        md=o.modifiers.new('bv','BEVEL'); md.width=bevel; md.segments=seg; md.limit_method='ANGLE'; md.harden_normals=False
    o.data.materials.append(mat(renk,rough,metal,desen=desen))
    if yumusak:
        for p in o.data.polygons: p.use_smooth=True
        md=o.modifiers.new('ws','WEIGHTED_NORMAL'); md.keep_sharp=True
        try: o.data.set_sharp_from_angle(angle=math.radians(35))
        except Exception: pass
    (NODES.setdefault(node,[]) if node else OBJ).append(o); return o

def _cerceve(c0, ax, ay):
    X=DB(nv(ax)); Y=DB(nv(ay)); Y=(Y-X*X.dot(Y)).normalized(); Z=X.cross(Y)
    M=Matrix(((X.x,Y.x,Z.x,0),(X.y,Y.y,Z.y,0),(X.z,Y.z,Z.z,0),(0,0,0,1))); M.translation=BC(c0); return M

def kutu(c0, ax, ay, w, h, d, renk, bevel=.004, seg=2, **k):
    """merkez c0; genişlik ax yönünde, yükseklik ay yönünde, derinlik dik yönde"""
    me=bpy.data.meshes.new('k'); bm=bmesh.new(); bmesh.ops.create_cube(bm,size=1); bmesh.ops.scale(bm,vec=(w,h,d),verts=bm.verts); bm.to_mesh(me); bm.free()
    o=bpy.data.objects.new('k',me); bpy.context.collection.objects.link(o); o.matrix_world=_cerceve(c0,ax,ay)
    return _bitir(o,renk,min(bevel,w*.45,h*.45,d*.45),seg,**k)

def yuzey(o0, a, b, w, h, kalin, renk, bevel=.006, **k):
    """sol üst köşe o0, a sağa, b aşağı; kalınlık yüzün arkasına doğru"""
    a=nv(a); b=nv(b); n=a.cross(b)   # kokpit uzayında: göze bakan yön için işaret önemli değil, kutu simetrik
    c=add(add(add(o0,a,w/2),b,h/2),list(n),-kalin/2*(1 if n.z>0 else -1)*-1)
    return kutu(c,a,b,w,h,kalin,renk,bevel,**k)

def dortgen(p, kalin, renk, bevel=.006, **k):
    """dört köşesi verilen (düzlemsel varsayılan) levha; köşeler saat yönünde ya da tersi"""
    me=bpy.data.meshes.new('d'); bm=bmesh.new(); vs=[bm.verts.new(BC(q)) for q in p]; bm.faces.new(vs); bm.normal_update()
    bm.faces.ensure_lookup_table(); f=bm.faces[0]; r=bmesh.ops.extrude_face_region(bm,geom=[f]); nvz=[e for e in r['geom'] if isinstance(e,bmesh.types.BMVert)]
    nr=f.normal.copy(); bmesh.ops.translate(bm,vec=-nr*kalin,verts=nvz); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(me); bm.free()
    o=bpy.data.objects.new('d',me); bpy.context.collection.objects.link(o); return _bitir(o,renk,bevel,**k)

def silindir(c0, eks, r, L, renk, n=16, bevel=.002, r2=None, **k):
    me=bpy.data.meshes.new('s'); bm=bmesh.new(); bmesh.ops.create_cone(bm,cap_ends=True,segments=n,radius1=r,radius2=r2 if r2 is not None else r,depth=L); bm.to_mesh(me); bm.free()
    o=bpy.data.objects.new('s',me); bpy.context.collection.objects.link(o)
    z=DB(nv(eks)); x=z.orthogonal().normalized(); y=z.cross(x); M=Matrix(((x.x,y.x,z.x,0),(x.y,y.y,z.y,0),(x.z,y.z,z.z,0),(0,0,0,1))); M.translation=BC(c0); o.matrix_world=M
    return _bitir(o,renk,min(bevel,r*.4,L*.4),2,**k)

def boru(p0, p1, r, renk, n=12, **k):
    d=[p1[i]-p0[i] for i in range(3)]; L=math.sqrt(sum(x*x for x in d)); c=[(p0[i]+p1[i])/2 for i in range(3)]
    return silindir(c,d,r,L,renk,n,bevel=r*.3,**k)

def kure(c0, r, renk, olcek=(1,1,1), **k):
    me=bpy.data.meshes.new('q'); bm=bmesh.new(); bmesh.ops.create_uvsphere(bm,u_segments=16,v_segments=10,radius=r); bm.to_mesh(me); bm.free()
    o=bpy.data.objects.new('q',me); bpy.context.collection.objects.link(o); M=Matrix.Translation(BC(c0)); o.matrix_world=M; o.scale=olcek
    return _bitir(o,renk,0,**k)

def direk(p0, p1, gen, derin, renk, bevel=.012, **k):
    """iki nokta arası kalın çerçeve; geniş yüzü göze bakar"""
    d=nv([p1[i]-p0[i] for i in range(3)]); m=nv([(p0[i]+p1[i])/2 for i in range(3)]); g=d.cross(m).normalized(); L=(Vector(p1)-Vector(p0)).length
    return kutu([(p0[i]+p1[i])/2 for i in range(3)], list(g), list(d), gen, L, derin, renk, bevel, **k)

def delik(hedef, c0, ax, ay, w, h, d, yuvarlak=False):
    """hedef nesneye (yüzey) dikdörtgen ya da yuvarlak oyuk aç"""
    if yuvarlak: kes=silindir(c0, list(Vector(ax).cross(Vector(ay))), w/2, d, '#000000', n=28, bevel=0)
    else: kes=kutu(c0, ax, ay, w, h, d, '#000000', bevel=0)
    (OBJ if kes in OBJ else None) and OBJ.remove(kes); kes.hide_render=True; kes.hide_viewport=True
    md=hedef.modifiers.new('del','BOOLEAN'); md.object=kes; md.operation='DIFFERENCE'; md.solver='EXACT'
    hedef.modifiers.move(len(hedef.modifiers)-1,0)
    return kes

def dugmeler(c0, ax, ay, n, ara, r, renk='#1a1d20', boy=.012):
    a=nv(ax); out=[]
    for i in range(n):
        c=add(c0,list(a),(i-(n-1)/2)*ara); nrm=list(Vector(ax).cross(Vector(ay)))
        out.append(silindir(c, nrm, r, boy, renk, n=14, bevel=.0015))
    return out

def anahtar(c0, n_yon, renk='#c9ced3'):   # küçük kollu şalter
    silindir(c0, n_yon, .006, .006, '#15181b', n=10, bevel=.001)
    boru(c0, add(c0,n_yon,.022), .0022, renk, n=8, rough=.35, metal=.8)

def isik_tus(c0, ax, ay, w, h, renk):
    kutu(c0, ax, ay, w, h, .008, renk, bevel=.0015, rough=.4)

def dekal(Y, o, a, b, w, h, kalk=.0015):
    """panel yüzü resmi: o sol üst köşe (kokpit), a sağa, b aşağı"""
    DEKAL.append((Y,[float(v) for v in o],[float(v) for v in a],[float(v) for v in b],w,h,kalk))

def ins(f, o, a, b, w, h, px=300, hz=8, r=None, cls=None):
    META.setdefault('ins',[]).append(dict(f=f,o=[round(x,4) for x in o],a=[round(x,4) for x in a],b=[round(x,4) for x in b],w=round(w,4),h=round(h,4),px=px,hz=hz,r=r,cls=cls))

# ---------- pişirme ve dışa aktarma ----------
def uygula(o):
    bpy.context.view_layer.objects.active=o; o.select_set(True)
    for m in list(o.modifiers):
        try: bpy.ops.object.modifier_apply(modifier=m.name)
        except Exception as e: o.modifiers.remove(m)
    o.select_set(False)

def pisir(ad, boyut=2048, ornek=20, cikis='/home/claude/out/kokpit'):
    os.makedirs(cikis,exist_ok=True)
    sahne=bpy.context.scene; sahne.render.engine='CYCLES'; sahne.cycles.device='CPU'; sahne.cycles.samples=ornek; sahne.cycles.use_denoising=False
    w=bpy.data.worlds.new('w'); sahne.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs['Color'].default_value=(1,1,1,1)
    tum=OBJ+[o for v in NODES.values() for o in v]
    for o in bpy.data.objects:
        if o.hide_render and o not in tum: o.hide_render=True
    for o in tum: uygula(o)
    # hareketli parçaları kendi düğümünde birleştir, durağanları tek nesnede
    def birlestir(lst, isim):
        bpy.ops.object.select_all(action='DESELECT')
        for o in lst: o.select_set(True)
        bpy.context.view_layer.objects.active=lst[0]
        if len(lst)>1: bpy.ops.object.join()
        o=bpy.context.view_layer.objects.active; o.name=isim; o.data.name=isim; return o
    ana=birlestir(OBJ,'kokpit'); parca={k:birlestir(v,k) for k,v in NODES.items()}
    for o in [ana]+list(parca.values()):
        bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active=o; bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
    hepsi=[ana]+list(parca.values())
    bpy.ops.object.select_all(action='DESELECT')
    for o in hepsi: o.select_set(True)
    bpy.context.view_layer.objects.active=ana; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=math.radians(60),island_margin=.003,area_weight=.6,correct_aspect=True,scale_to_bounds=False)
    bpy.ops.uv.pack_islands(margin=.002,rotate=True)
    bpy.ops.object.mode_set(mode='OBJECT')
    renk=bpy.data.images.new('renk',boyut,boyut); ao=bpy.data.images.new('ao',boyut,boyut)
    for m in bpy.data.materials:
        if not m.use_nodes: continue
        nd=m.node_tree.nodes; t=nd.new('ShaderNodeTexImage'); t.name='pis'; t.image=renk; nd.active=t
    if not (os.environ.get('PISMIS') and os.path.exists(f'{cikis}/{ad}.jpg')):   # pişmiş doku varsa yeniden pişirme
        sahne.render.bake.margin=6
        bpy.ops.object.bake(type='DIFFUSE',pass_filter={'COLOR'},use_clear=True)
        for m in bpy.data.materials:
            if m.use_nodes: m.node_tree.nodes['pis'].image=ao
        sahne.world.light_settings.distance=.35
        bpy.ops.object.bake(type='AO',use_clear=True)
        R=np.array(renk.pixels[:]).reshape(boyut,boyut,4); A=np.array(ao.pixels[:]).reshape(boyut,boyut,4)
        import cv2
        a=cv2.GaussianBlur(A[...,0].astype(np.float32),(0,0),1.4); a=np.clip(a*1.12,0,1)**1.15
        c=np.clip(R[...,:3],0,1)**(1/2.2)*(0.22+0.78*a[...,None])
        out=(np.clip(c,0,1)*255).astype(np.uint8)[::-1,:,::-1]
        cv2.imwrite(f'{cikis}/{ad}.jpg',out,[cv2.IMWRITE_JPEG_QUALITY,86])
    # dışa aktarma: tek malzeme, pişmiş doku
    tek=bpy.data.materials.new('kokpit_mat'); tek.use_nodes=True; b=tek.node_tree.nodes['Principled BSDF']; t=tek.node_tree.nodes.new('ShaderNodeTexImage')
    img=bpy.data.images.load(f'{cikis}/{ad}.jpg'); t.image=img; tek.node_tree.links.new(t.outputs['Color'],b.inputs['Base Color']); b.inputs['Roughness'].default_value=.8; b.inputs['Metallic'].default_value=0
    for o in hepsi:
        o.data.materials.clear(); o.data.materials.append(tek)
    if DEKAL:
        import k3d_doku as KD
        Cm,Em,uv,olc=KD.atlas_yap([d[0] for d in DEKAL],2048)
        Cm.save(f'{cikis}/{ad}_dk.jpg',quality=88); Em.save(f'{cikis}/{ad}_dke.jpg',quality=88)
        me=bpy.data.meshes.new('dekal'); bm=bmesh.new(); uvl=bm.loops.layers.uv.new('UVMap')
        for i,(Y,o0,a,b,w,h,kalk) in enumerate(DEKAL):
            av=Vector(a).normalized(); bv=Vector(b).normalized(); n=av.cross(bv); mrk=Vector(o0)+av*w/2+bv*h/2
            if n.dot(-mrk)<0: n=-n
            ks=[Vector(o0)+n*kalk, Vector(o0)+av*w+n*kalk, Vector(o0)+av*w+bv*h+n*kalk, Vector(o0)+bv*h+n*kalk]
            u0,v0,u1,v1=uv[i]; uvs=[(u0,1-v0),(u1,1-v0),(u1,1-v1),(u0,1-v1)]
            P=[BC(list(k)) for k in ks]; nb=(P[1]-P[0]).cross(P[2]-P[0]); goz=BC([0,0,0])-(P[0]+P[2])/2
            sira=[0,1,2,3] if nb.dot(goz)>=0 else [0,3,2,1]   # yüz göze baksın
            vs=[bm.verts.new(P[j]) for j in sira]; f=bm.faces.new(vs)
            for l,j in zip(f.loops,sira): l[uvl].uv=uvs[j]
        bm.to_mesh(me); bm.free(); od=bpy.data.objects.new('dekal',me); bpy.context.collection.objects.link(od)
        md=bpy.data.materials.new('dekal_mat'); md.use_nodes=True; nb=md.node_tree.nodes['Principled BSDF']
        t1=md.node_tree.nodes.new('ShaderNodeTexImage'); t1.image=bpy.data.images.load(f'{cikis}/{ad}_dk.jpg'); md.node_tree.links.new(t1.outputs['Color'],nb.inputs['Base Color'])
        t2=md.node_tree.nodes.new('ShaderNodeTexImage'); t2.image=bpy.data.images.load(f'{cikis}/{ad}_dke.jpg'); md.node_tree.links.new(t2.outputs['Color'],nb.inputs['Emission Color']); nb.inputs['Emission Strength'].default_value=1.
        nb.inputs['Roughness'].default_value=.65; od.data.materials.append(md); hepsi.append(od)
    # hareketli parçaların kökeni dönme noktası olsun
    for k,o in parca.items():
        piv=META['dugum'][k]['piv']; p=BC(piv); bpy.context.scene.cursor.location=p
        bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active=o; bpy.ops.object.transform_apply(location=False,rotation=True,scale=True); bpy.ops.object.origin_set(type='ORIGIN_CURSOR')
    bpy.ops.object.select_all(action='DESELECT')
    for o in hepsi: o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=f'{cikis}/{ad}.glb',export_format='GLB',use_selection=True,export_yup=True,export_apply=True,export_image_format='JPEG',export_jpeg_quality=86,export_normals=True,export_texcoords=True,export_materials='EXPORT')
    META['gozGltf']=[round(x,4) for x in E]
    for k in META.get('dugum',{}): META['dugum'][k]['gltf']=[round(x,4) for x in G(META['dugum'][k]['piv'])]
    json.dump(META,open(f'{cikis}/{ad}.json','w'),separators=(',',':'))
    tri=sum(len(o.data.polygons) for o in hepsi)
    return tri
