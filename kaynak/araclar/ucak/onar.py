"""Ham modelden gelen kusurları hazır GLB'de düzeltir. Kullanım: python3 onar.py deniz turboprop
Yeniden çalıştırmak zararsız: düzeltilen dosyaya asset.extras.onarim yazılır. yap.py ile yeniden üretilen modelde hareketli.py'den sonra çalıştırılır.
deniz: kaplamadaki tescil yazısı, siyah üçgen ve eski işaret kalıntıları silinir. turboprop: sağ kanatta eksik iki kapak soldan aynalanır."""
import io,json,struct,sys,numpy as np
from PIL import Image
from hareketli import U,DT,NC
LEKE=[(1482,42,1518,69),(1496,163,1558,212),(148,426,214,476),(58,1472,244,1524),(1028,323,1090,347),(403,583,464,606)]   # 1600'lük ölçekte kutular
KAPAK=[(9.6,9.9),(11.75,12.0)]; KAY=.02   # sol kanattaki x aralıkları; sağ kanat modelde 2 cm dışarıda
def onar(ad):
    b=open(U+ad+'.glb','rb').read(); n=struct.unpack('<I',b[12:16])[0]; g=json.loads(b[20:20+n]); B=b[28+n:]; ek=g['asset'].setdefault('extras',{})
    if ek.get('onarim'): print(ad,'zaten onarılmış'); return
    P=[B[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']] for v in g['bufferViews']]
    if ad=='deniz':
        for i in g['images'][:2]:   # iki malzeme aynı kaplamayı kullanır
            im=Image.open(io.BytesIO(P[i['bufferView']])).convert('RGB'); a=np.array(im); s=a.shape[1]/1600
            for r in LEKE:
                x0,y0,x1,y1=[int(v*s) for v in r]; q=a[y0:y1,x0:x1]; k=np.concatenate([q[0],q[-1],q[:,0],q[:,-1]]); d=np.median(k,0); q[:]=d; print('  leke',r,d)
            o=io.BytesIO(); Image.fromarray(a).save(o,'JPEG',quality=92); P[i['bufferView']]=o.getvalue()
    if ad=='turboprop':
        for p in [p for nd in g['nodes'] if nd.get('name')=='govde' for p in g['meshes'][nd['mesh']]['primitives']]:
            def oku(k):
                a=g['accessors'][k]; v=g['bufferViews'][a['bufferView']]; t=np.dtype(DT[a['componentType']]); c=NC[a['type']]; st=v.get('byteStride',0) or t.itemsize*c; assert not a.get('byteOffset') and sum(q['bufferView']==a['bufferView'] for q in g['accessors'])==1
                return a,v,np.frombuffer(P[a['bufferView']],t).reshape(a['count'],st//t.itemsize).copy()
            A={s:oku(k) for s,k in p['attributes'].items()}; ia,iv,ix=oku(p['indices']); ix=ix.astype(int).reshape(-1,3); X=A['POSITION'][2][:,0][ix]
            m=np.any([(X>lo).all(1)&(X<hi).all(1) for lo,hi in KAPAK],0)
            if not m.any(): continue
            u,y=np.unique(ix[m],return_inverse=True); say=len(A['POSITION'][2]); ix=np.r_[ix,(y.reshape(-1,3)+say)[:,::-1]]; print('  aynalanan',m.sum(),'ucgen')
            for s,(a,v,q) in A.items():
                w=q[u].copy()
                if s=='POSITION': w[:,0]=-w[:,0]-KAY
                if s=='NORMAL': w[:,0]*=-1
                P[a['bufferView']]=np.r_[q,w].tobytes(); a['count']=len(q)+len(w)
            t='<u2' if say+len(u)<65535 else '<u4'; ia['componentType']=5123 if t=='<u2' else 5125; ia['count']=ix.size; P[ia['bufferView']]=ix.astype(t).tobytes()
    ek['onarim']=1; O=bytearray()
    for v,d in zip(g['bufferViews'],P): O+=b'\0'*(-len(O)%4); v['byteOffset']=len(O); v['byteLength']=len(d); O+=d
    O+=b'\0'*(-len(O)%4); g['buffers'][0]['byteLength']=len(O); js=json.dumps(g,separators=(',',':'),ensure_ascii=False).encode(); js+=b' '*(-len(js)%4)
    open(U+ad+'.glb','wb').write(struct.pack('<III',0x46546C67,2,28+len(js)+len(O))+struct.pack('<II',len(js),0x4E4F534A)+js+struct.pack('<II',len(O),0x4E4942)+bytes(O)); print(ad,len(b)//1024,'->',(28+len(js)+len(O))//1024,'KB')
if __name__=='__main__':
    for ad in sys.argv[1:]: onar(ad)
