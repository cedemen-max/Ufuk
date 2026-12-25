"""Kabin GLB'sine hızlı bakış: python bak.py dargovde cikis.jpg [gok lamba]"""
import bpy,sys,math,numpy as np,cv2
from mathutils import Vector
id,cik=sys.argv[1:3]; G,La=[float(x) for x in(sys.argv[3:5] or (.6,.7))]; import os; K=os.path.normpath(os.path.dirname(os.path.abspath(__file__))+'/../..')
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=f'{K}/modeller/kabin/i_{id}.glb'); O={o.name.split('.')[0]:o for o in bpy.data.objects if o.type=='MESH'}; print({k:[tuple(round(x,2) for x in c) for c in(o.bound_box[0],o.bound_box[6])] for k,o in O.items()},[len(o.data.polygons) for o in O.values()])
for m in bpy.data.materials:
    n=m.node_tree; T=[x for x in n.nodes if x.type=='TEX_IMAGE']; out=n.nodes.new('ShaderNodeOutputMaterial'); out.is_active_output=True; e=n.nodes.new('ShaderNodeEmission'); g=[t for t in T if t.outputs[0].links and t.outputs[0].links[0].to_socket.name=='Base Color'][0]; l=[t for t in T if t!=g][0]
    a=n.nodes.new('ShaderNodeMix'); a.data_type='RGBA'; a.blend_type='ADD'; a.inputs['Factor'].default_value=1
    def kat(t,k): v=n.nodes.new('ShaderNodeVectorMath'); v.operation='SCALE'; v.inputs['Scale'].default_value=k; n.links.new(t.outputs[0],v.inputs[0]); return v.outputs[0]
    n.links.new(kat(g,G),a.inputs[6]); n.links.new(kat(l,La),a.inputs[7]); n.links.new(a.outputs[2],e.inputs[0]); n.links.new(e.outputs[0],out.inputs[0])
b=O['bolme']; u=O['uc']; b.rotation_mode=u.rotation_mode='XYZ'
if id=='dev': pass
elif id=='kargo':
  for i in range(-6,7):
      for s in(1,-1):
          if i==0 and s==1: continue
          k=bpy.data.objects.new('k',b.data); k.scale=(s,1,1); k.location=(0,-i*1.6,0); k.rotation_euler=b.rotation_euler; bpy.context.collection.objects.link(k)
elif id in('isjeti','helikopter','deniz','egitim','savas','planor','akrobasi'): k=bpy.data.objects.new('k',b.data); k.scale=(-1,1,1); k.rotation_euler=b.rotation_euler; bpy.context.collection.objects.link(k)
else:
  for i in range(-4,5):
      for s in(1,-1):
          if i==0 and s==1: continue
          k=bpy.data.objects.new('k',b.data); k.scale=(s,1,1); k.location=(0,-i*1.6,0); k.rotation_euler=b.rotation_euler; bpy.context.collection.objects.link(k)
  u.location=(0,-5*1.6,0); u2=bpy.data.objects.new('u2',u.data); bpy.context.collection.objects.link(u2); u2.rotation_euler=(u.rotation_euler[0],0,math.pi); u2.location=(0,4*1.6,0)
sc=bpy.context.scene; sc.render.engine='CYCLES'; sc.cycles.samples=8; sc.cycles.max_bounces=0; sc.view_settings.view_transform='Standard'; w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.35,.55,.9,1); sc.render.resolution_x=960; sc.render.resolution_y=600
c=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',c); bpy.context.collection.objects.link(co); sc.camera=co; c.clip_start=.02; im=[]
B=lambda p:Vector((p[0],-p[2],p[1]))
KT=lambda u,d,f,on:[((0,u,-.02),(0,u-.25,2),90),((0,u,-.02),(.9,u-.45,.45),90),((0,u+.10,-.45),(0,u-.30,1.2),84),((0,u,.10),(0,u-.5,-.6),90),((0,u+.15,on+.05),(0,u-.45,on+1.),84),((.9,u+.7,-.9),(0,u-.4,.5),60)]
KAM={'savas':KT(1.22,0,0,.92),'planor':KT(1.03,0,0,1.06),'akrobasi':KT(1.12,0,0,.40),'egitim':[((0,1.27,-.52),(0,1.05,2),90),((.30,1.17,-.40),(.8,.9,.15),90),((0,1.25,.35),(0,.9,-1),90),((.30,1.17,-.40),(0,.6,.7),84),((0,1.2,.3),(0,.75,1.5),84),((-.2,1.2,.3),(.7,.6,-.3),84)],'kargo':[((0,1.72,8.7),(0,1.35,0),84),((0,1.72,7.2),(0,1.7,12),84),((1.68,1.70,3.4),(1.75,1.2,-3),84),((2.57,1.6,.71),(2.95,1.53,.86),76),((1.68,1.70,-3.6),(.9,1.0,-1.2),84),((.3,1.72,-8.9),(0,1.7,-13),84)],'deniz':[((0,1.31,-2.55),(0,1.05,2),88),((.58,1.17,-.86),(1.0,.95,-.30),84),((0,1.29,.9),(0,1.0,-2),88),((0,1.25,-1.8),(.1,1.0,-3.1),80),((-.1,1.25,-.9),(.75,.6,-.2),84),((0,1.29,1.0),(0,.75,2.2),90)],'helikopter':[((0,1.29,-.80),(0,1.05,2),90),((.56,1.17,-.50),(1.1,.95,.12),84),((0,1.29,1.0),(0,.75,2.2),90),((0,1.25,1.0),(0,.8,-1),90),((.56,1.17,-.50),(.0,.9,.9),84),((-.2,1.2,-.2),(1.0,.45,.1),84)],'turboprop':[((0,1.58,-4.4),(0,1.2,2),80),((.93,1.21,.53),(.6,.95,1.4),84),((.93,1.2,.35),(1.4,1.0,.95),75),((0,1.5,5.2),(0,1.15,8),84),((0,1.45,1.9),(.85,.7,.7),75),((0,1.0,-.3),(1.0,1.7,1.2),80)],'supersonik':[((0,1.58,-5.6),(0,1.2,2),80),((.93,1.21,.53),(.6,.95,1.4),84),((.93,1.2,.35),(1.4,1.0,.95),75),((0,1.5,4.9),(0,1.15,8),84),((0,1.45,1.9),(.85,.7,.7),75),((0,1.0,-.3),(1.0,1.7,1.2),80)],'dev_eko':[((1.315,1.62,2.4),(1.0,1.45,9),80),((0,1.62,8.6),(0,1.55,12),84),((.2,1.62,9.2),(3.2,1.1,8.9),84),((0,1.62,9.4),(.4,1.2,2),84),((2.81,1.21,.53),(1.9,.95,1.4),84),((0,2.6,11.4),(0,3.2,15),80)],'dev':[((.10,1.62,2.35),(0,1.05,-2),84),((0,1.62,-.35),(0,.75,-2.6),84),((2.12,1.14,.62),(2.2,.85,2),80),((.3,1.5,-.3),(-1.6,.8,2.4),84),((-1.9,1.5,-1.0),(.8,.55,-2.4),80),((.2,1.5,.3),(0,1.1,3),84)],'isjeti':[((0,1.55,2.8),(.1,1.0,-1),84),((0,1.55,-2.7),(0,1.0,1),84),((.76,1.14,.42),(.9,.85,1.5),80),((-.15,1.45,-.2),(.9,.6,-1.7),80),((.2,1.45,-.1),(-.8,.85,-1.7),75),((-.3,1.4,1.5),(.9,.6,1.2),80)],'genisgovde_eko':[((1.315,1.62,-2.6),(1.25,1.3,2),84),((2.32,1.21,.53),(1.5,.95,1.4),84),((2.32,1.2,.35),(2.75,1.0,1.1),75),((0,1.5,4.6),(0,1.35,8),84),((1.315,1.6,1.9),(2.2,.75,.6),75),((1.315,1.6,2.1),(.3,.8,.7),75)],'genisgovde':[((1.21,1.58,-2.6),(1.05,1.2,2),84),((2.12,1.18,.52),(1.5,.95,1.4),84),((2.12,1.2,.45),(2.7,1.0,1.1),75),((0,1.7,5.2),(0,1.4,8),80),((1.25,1.6,.9),(.35,.6,.75),80),((1.21,1.5,1.7),(2.2,.6,.5),75)]}
for p,h,f in KAM.get(id) or[((0,1.62,-3.2),(0,1.2,2),80),((0,1.25,.35),(1.6,.85,1.3),75),((1.40,1.20,.18),(1.85,1.05,.62),70),((0,1.5,4.4),(0,1.15,8),75),((.75,1.35,1.55),(.95,.75,.6),70),((0,1.0,-.5),(1.3,1.75,1.2),75)]:
    co.location=B(p); co.rotation_euler=(B(h)-B(p)).to_track_quat('-Z','Y').to_euler(); c.angle=math.radians(f); sc.render.filepath='/tmp/kabin_r/o_'+id+'.png'; bpy.ops.render.render(write_still=True); im.append(cv2.imread('/tmp/kabin_r/o_'+id+'.png')[:,:,:3])
cv2.imwrite(cik,np.vstack([np.hstack(im[i:i+2]) for i in(0,2,4)]))
