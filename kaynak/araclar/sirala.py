"""GLB'lerde köşe özniteliklerini aynı sıraya koyar: python3 sirala.py ../../u/*.glb
Cesium gölgelendiriciyi öznitelik sırasına göre üretir; sıra farklıysa aynı gölgelendirici iki kez derlenir ve telefonda ilk açılış uzar. Yalnız JSON başlığı değişir."""
import json,struct,sys
SIRA=['POSITION','NORMAL','TANGENT','TEXCOORD_0']
for f in sys.argv[1:]:
    b=open(f,'rb').read(); n=struct.unpack('<I',b[12:16])[0]; g=json.loads(b[20:20+n]); d=0
    for m in g['meshes']:
        for p in m['primitives']:
            a=p['attributes']; s=sorted(a,key=lambda k:(SIRA.index(k) if k in SIRA else 9,k))
            if s!=list(a): p['attributes']={k:a[k] for k in s}; d+=1
    if d:
        j=json.dumps(g,separators=(',',':'),ensure_ascii=False).encode(); j+=b' '*(-len(j)%4); r=b[20+n:]
        open(f,'wb').write(struct.pack('<4sII',b'glTF',2,20+len(j)+len(r))+struct.pack('<I4s',len(j),b'JSON')+j+r); print(f,d)
