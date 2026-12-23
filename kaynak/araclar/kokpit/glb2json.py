"""GLB → tek dosya glTF (gömülü veri), Claude sayfası için"""
import json,struct,base64,sys
def cevir(a,b):
    d=open(a,'rb').read(); n=struct.unpack('<I',d[12:16])[0]; J=json.loads(d[20:20+n]); o=20+n; bl=struct.unpack('<I',d[o:o+4])[0]; B=d[o+8:o+8+bl]
    J['buffers'][0]['uri']='data:application/octet-stream;base64,'+base64.b64encode(B).decode(); open(b,'w').write(json.dumps(J,separators=(',',':')))
if __name__=='__main__': cevir(sys.argv[1],sys.argv[2])
