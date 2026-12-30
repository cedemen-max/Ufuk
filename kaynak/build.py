"""CinAir derleme: kaynak/src içindeki parçaları tek bir index.html'de birleştirir.
Site (GitHub Pages):   SITE=1 python3 kaynak/build.py index.html
Claude sayfası (web):  python3 kaynak/build.py kaynak/cikti/web/index.html kaynak/veri/earth2k.jpg web
"""
import base64,sys,os
K=os.path.dirname(os.path.abspath(__file__)); os.makedirs(K+'/cikti',exist_ok=True)
r=lambda p:open(p,encoding='utf8').read()
h=r(K+'/src/index.src.html')
import re as _re
def _ekran_css(css):
    """Ekran yönü kilidi için: @media kurallarını gövde dönmüşken (html.dondu) gövde boyutuna göre çalışan @container kopyalarıyla eşle."""
    out=[]; i=0
    while True:
        j=css.find('@media',i)
        if j<0: out.append(css[i:]); break
        out.append(css[i:j]); k=css.index('{',j); q=css[j+6:k].strip()
        d=1; m=k+1
        while d: d+=css[m]=='{'; d-=css[m]=='}'; m+=1
        ic=css[k+1:m-1]
        if 'prefers' in q: out.append(css[j:m]); i=m; continue
        kur=[]; n=0
        while n<len(ic):
            a2=ic.find('{',n)
            if a2<0: break
            b2=ic.index('}',a2); sel=ic[n:a2]; kur.append((sel,ic[a2:b2+1])); n=b2+1
        once=''.join(','.join(':where(html:not(.dondu)) '+x.strip() for x in sel.split(','))+g for sel,g in kur)
        out.append('@media'+q+'{'+once+'}@container ek '+q+'{'+ic+'}'); i=m
    return ''.join(out)
h=_re.sub(r'<style>(.*?)</style>',lambda m:'<style>'+_ekran_css(m.group(1))+'</style>',h,flags=_re.S)
import json
def ortak():
    A=r(K+'/src/app.js').split('\n'); ap=r(K+'/src/airport.js').split('\n'); i=next(k for k,l in enumerate(A) if l.startswith('async function elevTile')); j=next(k for k,l in enumerate(A) if l.startswith('const sampleT'))
    y=r(K+'/src/yer.js'); y=y[y.index('async function denizMaske('):y.index('function denizli(')].split('async function denizDuzelt(')[0]+"const q0=(a,b,n)=>a*n+b;\n"
    ge=r(K+'/src/gece.js'); ge=ge[:ge.index('function ozelKatman(')]
    P=r(K+'/src/yapi.js'); P=P[:P.index('const EYFEL=')]+P[P.index('function kopruSil('):]
    return r(K+'/src/mvt.js')+'\n'+'\n'.join(ap[4:6])+"\nconst clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), lerp=(a,b,t)=>a+(b-a)*t, wrap=a=>{ a=(a+Math.PI)%(2*Math.PI); return a<0?a+Math.PI:a-Math.PI; }, RE=6371000; const ELEV={on:true,cache:new Map(),order:[],maxZ:12}; let decCtx=null;\n"+next(l for l in A if l.startswith('const mercY='))+'\n'+'\n'.join(A[i:j+1]).replace('ELEV.order.length>320','ELEV.order.length>90')+'\n'+ge+P+y
ISCI=r(K+'/src/isci.js').replace('/*ORTAK*/',ortak())
open(K+'/cikti/isci_tam.js','w').write(ISCI)
import os
img=sys.argv[2] if len(sys.argv)>2 else K+'/veri/earth4k.jpg'
for k,v in {'/*AIR*/':'' if len(sys.argv)>3 else r(K+'/veri/air.b64'),'/*GEO*/':r(K+'/veri/geoid.b64'),'/*EARTH*/':'data:image/jpeg;base64,'+base64.b64encode(open(img,'rb').read()).decode(),'/*CFG*/':'window.LOCAL_TILES=%s;'%('true' if len(sys.argv)>3 else 'false'),'/*LIVE*/':'' if os.environ.get('SITE') else r(K+'/src/live.txt'),'/*PLANES*/':r(K+'/src/planes.js'),'/*LOGO*/':r(K+'/src/logolar.js')+r(K+'/src/kucuk.js'),'/*BOYA*/':r(K+'/src/boya.js').replace('/*META*/{}',r(K+'/modeller/ucak_meta.json')),'/*MVT*/':r(K+'/src/mvt.js'),'/*AIRPORT*/':r(K+'/src/airport.js'),'/*SCENERY*/':'const ISCI_KOD='+json.dumps(ISCI,ensure_ascii=False).replace('</','<\\/')+';\n'+r(K+'/src/harita.js')+r(K+'/src/gece.js')+"const DALGA='data:image/jpeg;base64,"+base64.b64encode(open(K+'/veri/waterNormalsSmall.jpg','rb').read()).decode()+"';\n"+r(K+'/src/yer.js')+r(K+'/src/kulak.min.js')+r(K+'/src/bina.js')+r(K+'/src/yapi.js')+r(K+'/src/bina2.js')+r(K+'/src/scenery.js'),'/*APP*/':r(K+'/src/ses.js')+r(K+'/src/kokpit.js')+r(K+'/src/radar.js')+r(K+'/src/trafik.js')+r(K+'/src/meydan.js')+r(K+'/src/tur.js')+r(K+'/src/inis.js')+r(K+'/src/gorev.js')+r(K+'/src/gemi.js')+r(K+'/src/akrobasi.js')+r(K+'/src/balon.js')+r(K+'/src/acil.js')+r(K+'/src/hava.js')+r(K+'/src/ruzgar.js')+r(K+'/src/telsiz.js')+r(K+'/src/rehber.js')+r(K+'/src/gercek.js')+r(K+'/src/izle.js')+r(K+'/src/kule.js')+r(K+'/src/kulgor.js')+r(K+'/src/gez.js')+r(K+'/src/dzgeo.js')+r(K+'/src/deniz.js')+r(K+'/src/raygeo.js')+r(K+'/src/trengpu.js')+r(K+'/src/tren.js')+r(K+'/src/unlu.js')+r(K+'/src/kayitli.js')+r(K+'/src/ustum.js')+r(K+'/src/okul.js')+r(K+'/src/okders.js')+r(K+'/src/defter.js')+r(K+'/src/dunya.js')+r(K+'/src/hayalet.js')+r(K+'/src/yakit.js')+r(K+'/src/kaza.js')+r(K+'/src/kabin.js')+r(K+'/src/yolcu.js')+r(K+'/src/efekt.js')+r(K+'/src/gokyuzu.js').replace('/*GOK*/null',r(K+'/veri/gok.json'))+r(K+'/src/uzay.js')+"\nconst UZ_KUCUK='"+base64.b64encode(open(K+'/veri/iss_kucuk.webp','rb').read()).decode()+"';\n"+r(K+'/src/app.js').replace('/*STUDYO*/',r(K+'/src/studyo.js'),1)}.items():
    assert h.count(k)==1,k; h=h.replace(k,v)

import glob as _g
_km={os.path.basename(f)[2:-5]:json.load(open(f)) for f in sorted(_g.glob(K+'/modeller/kokpit/k_*.json'))} if os.environ.get('SITE') else {}
assert h.count('/*KOKMETA*/{}')==1; h=h.replace('/*KOKMETA*/{}',json.dumps(_km,separators=(',',':')))
_kb={os.path.basename(f)[2:-5]:json.load(open(f)) for f in sorted(_g.glob(K+'/modeller/kabin/i_*.json'))} if os.environ.get('SITE') else {}
assert h.count('/*KABMETA*/{}')==1; h=h.replace('/*KABMETA*/{}',json.dumps(_kb,separators=(',',':')))

if os.environ.get('SITE'):
    k='<link rel="stylesheet" href="https://fonts.googleapis'; assert h.count(k)==1
    h=h.replace(k,'<link rel="manifest" href="manifest.webmanifest"><link rel="icon" href="ikon-192.png"><link rel="apple-touch-icon" href="ikon-180.png"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="CinAir"><meta name="theme-color" content="#071a2b">'+k)
if len(sys.argv)>3:
    k='<script src="https://cdn.jsdelivr.net/npm/cesium@1.147.0/Build/Cesium/Cesium.js"'; assert h.count(k)==1; h=h.replace(k,'<script src="cesium-1.147.0.js"')
open(sys.argv[1],'w',encoding='utf8').write(h); print(len(h.encode())/1e6,'MB')
