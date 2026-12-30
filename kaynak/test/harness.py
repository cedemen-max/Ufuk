import io,math,re,sys,os,mimetypes,json,time
from PIL import Image, ImageDraw
import numpy as np
from playwright.sync_api import sync_playwright
# Yollar: bu dosya kaynak/test içinde; site deponun kökünde (GitHub Pages), Claude sayfası kaynak/cikti/web içinde.
TEST=os.path.dirname(os.path.abspath(__file__)); K=os.path.dirname(TEST); DEPO=os.path.dirname(K); NM=K+'/node_modules/'
BM=Image.open(K+'/veri/bm.jpg').convert('RGB')
CES=NM+'cesium/Build/Cesium/'
H={'Access-Control-Allow-Origin':'*'}
def merc(z,x,y):
    n=2**z; la=lambda q:math.degrees(math.atan(math.sinh(math.pi*(1-2*q/n)))); return x/n*360-180,la(y+1),(x+1)/n*360-180,la(y)
def img(z,x,y,tint):
    w,s,e,n=merc(z,x,y); b=((w+180)/360*4096,(90-n)/180*2048,(e+180)/360*4096,(90-s)/180*2048)
    im=BM.transform((256,256),Image.EXTENT,b,Image.BILINEAR); d=ImageDraw.Draw(im)
    if z>7:
        rng=np.random.default_rng(z*7+x*31+y*17); 
        for _ in range(14):
            a,c=rng.integers(0,240,2); g=tuple(int(v) for v in rng.integers(60,150,3)); d.rectangle((a,c,a+int(rng.integers(10,60)),c+int(rng.integers(10,60))),fill=g if im.getpixel((int(a),int(c)))[2]<110 else None)
        d.rectangle((0,0,255,255),outline=tint); d.text((6,6),f'{z}',fill=tint)
    o=io.BytesIO(); im.save(o,'JPEG',quality=80); return o.getvalue()
def ter(z,x,y):
    w,s,e,n=merc(z,x,y); lo=np.radians(np.linspace(w,e,256)); la=np.radians(np.linspace(n,s,256)); LO,LA=np.meshgrid(lo,la)
    h=60+np.maximum(0,900*np.sin(LO*40)*np.sin(LA*60))
    if os.environ.get('DENIZ'):
        px=np.asarray(BM)[np.clip(((90-np.degrees(LA))/180*2048).astype(int),0,2047),np.clip(((np.degrees(LO)+180)/360*4096).astype(int),0,4095)].astype(int); h=np.where(px[...,2]>px[...,0]*1.25,0,h)
    v=h+32768; a=np.zeros((256,256,3),np.uint8); a[...,0]=v//256; a[...,1]=v%256; a[...,2]=(v%1)*256
    o=io.BytesIO(); Image.fromarray(a).save(o,'PNG'); return o.getvalue()

def sehir(z,x,y):
    import random,struct
    R=random.Random(z*7+x*31+y*17)
    def vi(n):
        o=b''
        while True:
            b=n&127; n>>=7
            if n: o+=bytes([b|128])
            else: return o+bytes([b])
    ld=lambda f,b: vi(f<<3|2)+vi(len(b))+b
    zz=lambda v:(v<<1)^(v>>31)
    def geom(rings):
        g=[]; cx=cy=0
        for r in rings:
            g+=[9,zz(r[0][0]-cx),zz(r[0][1]-cy),((len(r)-1)<<3)|2]; cx,cy=r[0]
            for p in r[1:]: g+=[zz(p[0]-cx),zz(p[1]-cy)]; cx,cy=p
            g.append(15)
        return b''.join(vi(v&0xffffffff) for v in g)
    feats=[]; vals=[]; 
    def V(v):
        if v not in vals: vals.append(v)
        return vals.index(v)
    by={}
    for i in range(0,4096,105):
        for j in range(0,4096,105):
            if i%840>735 or j%630>525 or R.random()<.12: continue
            w,h=R.randint(45,92),R.randint(45,92); r=[(i,j),(i+w,j),(i+w,j+h),(i,j+h)]
            hh=R.choice([5,5,5,5,8,12,15,18]); c=None
            cen=abs(i-2048)+abs(j-2048)
            if cen<700: hh=R.choice([40,60,90,140,210,30]); 
            if R.random()<.1: r=[(i,j),(i+w,j),(i+w,j+h//2),(i+w//2,j+h//2),(i+w//2,j+h),(i,j+h)]
            by.setdefault((hh,c),[]).append(r)
    rb=[]
    for (hh,c),rs in by.items():
        tags=b''.join(vi(v) for v in [0,V(hh),1,V(0)]); rb.append(ld(2,vi(2<<3|2)+vi(len(tags))+tags+vi(3<<3)+vi(3)+ld(4,geom(rs))))
    lay=ld(1,b'building')+b''.join(rb)+ld(3,b'render_height')+ld(3,b'render_min_height')+b''.join(ld(4,vi(5<<3)+vi(v)) for v in vals)+vi(5<<3)+vi(4096)+vi(15<<3)+vi(2)
    return ld(3,lay)
cnt={}; EV=['']
GERCEK={'uc':None,'rota':{},'istek':[],'dosya':[],'ag':False}   # gerçek uçuşlar (t126): uydurma uçaklar ve rotalar; ag=True ise rota listesi gerçek ağdan
def ger_rota(u):
    f=u.split('/')[-1][:-4]; GERCEK['dosya'].append(f)
    if GERCEK['ag']:
        import urllib.request
        try: return urllib.request.urlopen(u,timeout=20).read()
        except Exception: return None
    k,d=f.split('-'); L=[(c,r) for c,r in GERCEK['rota'].items() if c.startswith(k) and (d=='all' or c[3]==d)]
    return ('\ufeffCallsign,Code,Number,AirlineCode,AirportCodes\n'+''.join(f'{c},{k},{c[3:]},{k},{r}\n' for c,r in L)).encode() if L and not (k=='BUY' and d=='all') else None
AIS={'L':None,'istek':[],'kod':200,'ag':False}   # canlı deniz (t149): uydurma gemiler; L dört elemanlı kutudan özellik listesi döndüren işlevdir. ag=True ise gerçek kaynak
def ais(yol):
    from urllib.parse import urlparse,parse_qs
    AIS['istek'].append(yol)
    if AIS['ag']:
        import subprocess; r=subprocess.run(['curl','-sfL','--compressed','-m','20','https://ais.openwaters.io'+yol],capture_output=True); return r.stdout or None
    u=urlparse(yol); q={k:v[0] for k,v in parse_qs(u.query).items()}; L=AIS['L']() if AIS['L'] else []; p=u.path.split('/')[3:]
    if len(p)>1 and p[-1]=='track': f=[x for x in L if str(x['id'])==p[0]]; c=f[0]['geometry']['coordinates'] if f else [0,0]; return json.dumps({'type':'Feature','geometry':{'type':'LineString','coordinates':[[c[0]-.002*(30-i),c[1]-.0005*(30-i)] for i in range(31)]},'properties':{}}).encode()
    if len(p)>1: return json.dumps(next((x for x in L if str(x['id'])==p[1]),{'properties':{}})).encode()
    if 'mmsi' in q: L=[x for x in L if str(x['id'])==q['mmsi']]
    if 'q' in q: L=[x for x in L if x['properties']['name'].startswith(q['q'])]
    if 'bbox' in q: b=list(map(float,q['bbox'].split(','))); L=[x for x in L if b[0]<=x['geometry']['coordinates'][1]<=b[2] and b[1]<=x['geometry']['coordinates'][0]<=b[3]]
    return json.dumps({'type':'FeatureCollection','features':L}).encode()
RAYV={'j':None,'istek':[]}   # canlı trenler (t152): ara sunucunun yanıtını döndüren işlev
VIKI={'kapali':False,'istek':[]}; VORN=json.load(open(TEST+'/rehber_ornek.json')) if os.path.exists(TEST+'/rehber_ornek.json') else {'w':{},'e':{}}   # gerçek yanıtlardan örnek (CC BY-SA 4.0), kalanı uydurma
def viki(u):
    from urllib.parse import urlparse,parse_qs
    if VIKI['kapali']: return None
    q={k:v[0] for k,v in parse_qs(urlparse(u).query).items()}; VIKI['istek'].append((u.split('/')[2],q)); d=lambda x:json.dumps(x).encode()
    if 'wikidata' in u:
        if 'srsearch' in q:
            if 'hata' in q['srsearch']: return None
            if 'P1937' in q['srsearch']: return d({'query':{'search':[{'title':'Q901'}]}})
            return d({'query':{'search':[{'title':t} for t in (('Q901','Q902','Q903') if 'cebeci' in q['srsearch'].lower() else ())]}})
        if 'claims' in q.get('props',''): return d({'entities':{i:{'id':i,'labels':{'tr':{'value':a}},'descriptions':{'tr':{'value':b}},'claims':{'P625':[{'mainsnak':{'datavalue':{'value':{'latitude':y,'longitude':x,'globe':'http://www.wikidata.org/entity/Q2'}}}}]}} for i,a,b,y,x in (('Q901','Cebeci Stadı','Ankara içinde stadyum',39.93,32.87),('Q902','Cebeci','Kandıra, Kocaeli, Türkiye\'de mahalle',41.19,30.26),('Q903','Cebeci <b>','Kastamonu Merkez, köy',41.19,34.04))}})
        if 'ids' in q: return d({'entities':{i:VORN['w'].get(i,{'id':i,'sitelinks':{l+'wiki':{'title':f'{i} {l}'} for l in('tr','en','nl')}}) for i in q['ids'].split('|')}})
        return d({'entities':{'Q%d'%(9e8+n):{'id':'Q%d'%(9e8+n),'sitelinks':{l+'wiki':{'title':t} for l in('tr','en','nl')}} for n,t in enumerate(q['titles'].split('|'))}})
    l=u.split('/')[2][:2]; return d({'query':{'redirects':VORN['e'].get(l,{}).get('redirects',[]),'pages':[{'title':t,'extract':VORN['e'].get(l,{}).get('p',{}).get(t) or f'{t} (test) is bir deneme yeridir. İkinci cümle burada durur.'} for t in q['titles'].split('|')]}})
import http.server,ssl,threading,functools
ter=functools.lru_cache(600)(ter); img=functools.lru_cache(3000)(img)
class S(http.server.BaseHTTPRequestHandler):
    protocol_version='HTTP/1.1'
    def log_message(s,*a): pass
    def do_GET(s):
        u='https://'+s.headers['Host']+s.path; k=re.sub(r'[\d]+','#',u.split('?')[0]); k=re.sub(r'Workers/.*','Workers/*',k); cnt[k]=cnt.get(k,0)+1; body=None; t='image/jpeg'
        if 'demo.test' in u:
            p=K+'/cikti/web/'+(s.path.split('?')[0].lstrip('/') or 'index.html')
            if os.path.exists(p): body=open(p,'rb').read(); t=mimetypes.guess_type(p)[0]
        elif 'site.test' in u:
            p=DEPO+'/'+(s.path.split('?')[0].replace('/ufuk/','') or 'index.html')
            if os.path.exists(p): body=open(p,'rb').read(); t=mimetypes.guess_type(p)[0] or 'text/plain'
        elif 'sc.test' in u: body=open(K+'/cikti/sc/standalone.html','rb').read() if os.path.exists(K+'/cikti/sc/standalone.html') else None; t='text/html'
        elif 'airlines.csv' in u: body='Code,Name,ICAO,IATA,PositioningFlightPattern,CharterFlightPattern\r\nDEN,Deneme,DEN,D9,,\r\nDEX,Eski,,D9,,\r\nBUY,Buyuk,BUY,B9,9\\d\\d,\r\n'.encode(); t='text/plain'
        elif 'vradarserver' in u: body=ger_rota(u); t='text/plain'
        elif '/v1/ray/nl' in u: RAYV['istek'].append(u); t='application/json'; body=(json.dumps(RAYV['j']()) if callable(RAYV['j']) else None); body=body and body.encode()
        elif 'ara.test' in u and GERCEK.get('arabozuk'): GERCEK['istek'].append(u); body=None
        elif ('avioadsb.org' in u or 'ara.test' in u) and GERCEK['uc'] is not None:
            GERCEK['istek'].append(u); t='application/json'
            if GERCEK['uc']=='hak': s.send_response(429); s.send_header('Access-Control-Allow-Origin','*'); s.send_header('Access-Control-Expose-Headers','Retry-After'); s.send_header('Retry-After','600'); s.send_header('Content-Length','0'); s.end_headers(); return
            uc=GERCEK['uc']; uc=uc() if callable(uc) else uc; ck=s.path.split('/callsign/'); uc=[a for a in uc if (a.get('flight') or '').strip()==ck[1]] if len(ck)>1 else uc; body=json.dumps({'ac':uc() if callable(uc) else uc}).encode()
        elif 'raw.githubusercontent.com' in u: p=K+'/veri/'+{'airports.csv':'airports.csv','runways.csv':'runways.csv','earth-blue-marble.jpg':'bm.jpg'}[u.split('/')[-1]]; body=open(p,'rb').read(); t='image/jpeg' if p.endswith('jpg') else 'text/plain'
        elif 'npm/cesium@' in u:
            p=CES+u.split('Build/Cesium/')[1].split('?')[0]
            if os.path.exists(p): body=open(p,'rb').read(); t=mimetypes.guess_type(p)[0] or 'application/octet-stream'
        elif 'openfreemap' in u:
            m=re.search(r'/(\d+)/(\d+)/(\d+)\.pbf',u); t='application/json'; body=(sehir(*map(int,m.groups())) if m else b'{"tiles":["https://tiles.openfreemap.org/p/{z}/{x}/{y}.pbf"]}') if (not m or int(m.group(1))==14) else None
        elif 'fonts.googleapis.com' in u:
            t='text/css'; o=''
            for fam,wt,st in [('Barlow',400,'normal'),('Barlow',500,'normal'),('Barlow',600,'normal'),('Barlow',700,'normal'),('Marcellus',400,'normal'),('Unbounded',700,'normal'),('Kanit',700,'italic'),('Comfortaa',700,'normal'),('Pacifico',400,'normal')]:
                for sub,ur in [('latin-ext','U+0100-02BA,U+1E00-1E9F,U+20A0-20C0'),('latin','U+0000-00FF,U+0131,U+0152-0153,U+2000-206F')]: o+=f"@font-face{{font-family:'{fam}';font-style:{st};font-weight:{wt};src:url(https://fonts.gstatic.com/{fam.lower()}-{sub}-{wt}-{st}.woff2) format('woff2');unicode-range:{ur}}}"
            body=o.encode()
        elif 'fonts.gstatic.com' in u:
            f=s.path.lstrip('/'); p=NM+'@fontsource/'+f.split('-')[0]+'/files/'+f; t='font/woff2'
            if os.path.exists(p): body=open(p,'rb').read()
        elif 'api.rainviewer.com' in u: t='application/json'; body=json.dumps({'host':'https://tilecache.rainviewer.com','radar':{'past':[{'time':int(time.time())-420,'path':'/v2/radar/test'}]}}).encode()
        elif 'tilecache.rainviewer.com' in u:   # sahte yağış: kuzeydoğuda (sağ üst) yeşil > sarı > kırmızı çekirdekli bulut
            t='image/png'; q=Image.new('RGBA',(512,512)); dr=ImageDraw.Draw(q)
            for r,c in((70,(222,208,151,190)),(58,(0,136,191,255)),(38,(255,197,0,255)),(20,(217,27,0,255))): dr.ellipse((330-r*1.5,190-r,330+r*1.5,190+r),fill=c)
            o=io.BytesIO(); q.save(o,'PNG'); body=o.getvalue()
        elif 'api.open-meteo.com' in u: t='application/json'; body=json.dumps({'current':{'temperature_2m':7.4,'rain':1.2,'showers':0,'snowfall':0,'weather_code':63,'cloud_cover':92,'cloud_cover_low':85,'cloud_cover_mid':60,'cloud_cover_high':20,'visibility':6000,'wind_speed_10m':24,'wind_direction_10m':210}}).encode()
        elif 'ais.openwaters.io' in u:
            t='application/json'
            if AIS['kod']!=200: AIS['istek'].append(s.path); s.send_response(AIS['kod']); s.send_header('Access-Control-Allow-Origin','*'); s.send_header('Access-Control-Expose-Headers','Retry-After'); s.send_header('Retry-After','90'); s.send_header('Content-Length','0'); s.end_headers(); return
            body=ais(s.path)
        elif 'wikidata.org' in u or 'wikipedia.org' in u: body=viki(u); t='application/json'
        elif 'avioadsb.org' in u:
            la,lo=map(float,s.path.split('/')[3:5]); t='application/json'; body=json.dumps({'ac':[{'flight':'TST%d  '%i,'lat':la+.12*math.cos(i*1.05)*(1+i*.35),'lon':lo+.15*math.sin(i*1.05)*(1+i*.35),'alt_baro':3000+i*3500,'gs':420,'track':i*50%360,'baro_rate':(i%3-1)*1200,'seen_pos':1} for i in range(9)]+[{'flight':'YER','lat':la,'lon':lo,'alt_baro':'ground'}]}).encode()
        elif 'blackmarble' in u and os.environ.get('ISIK'):   # sahte şehir ışıkları
            z,y,x=map(int,re.search(r'/g/(\d+)/(\d+)/(\d+)\.jpg',u).groups()); q=Image.new('RGB',(256,256),(6,8,20)); dr=ImageDraw.Draw(q); rn=np.random.default_rng(z*7+x*31+y*17); im0=BM.transform((256,256),Image.EXTENT,(x/2**z*4096,(90-merc(z,x,y)[3])/180*2048,(x+1)/2**z*4096,(90-merc(z,x,y)[1])/180*2048))
            for _ in range(160):
                a,c=map(int,rn.integers(0,250,2)); p0=im0.getpixel((a,c)); r=float(rn.random())**6*5
                if p0[2]<p0[0]*1.25: dr.ellipse((a-r,c-r,a+r,c+r),fill=(255,214,140))
            o=io.BytesIO(); q.save(o,'JPEG',quality=88); body=o.getvalue()
        elif m:=re.search(r'/g/(\d+)/(\d+)/(\d+)\.jpg',u): z,y,x=map(int,m.groups()); body=img(z,x,y,(255,255,255))
        elif m:=re.search(r'World_Imagery/MapServer/tile/(\d+)/(\d+)/(\d+)',u): z,y,x=map(int,m.groups()); body=img(z,x,y,(255,230,0))
        elif m:=re.search(r'terrarium/(\d+)/(\d+)/(\d+)',u): z,x,y=map(int,m.groups()); body=ter(z,x,y); t='image/png'
        s.send_response(200 if body else 404); body=body or b''; s.send_header('Content-Type',t); s.send_header('Content-Length',str(len(body))); s.send_header('Access-Control-Allow-Origin','*'); ('demo.test' in u and body) and s.send_header('Content-Security-Policy',"default-src 'none'; script-src 'self' 'unsafe-inline' "+EV[0]+" blob: https://cdn.jsdelivr.net/npm/; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com data:; img-src 'self' data: blob:; connect-src 'self' blob: https://fonts.googleapis.com https://fonts.gstatic.com; worker-src 'self' blob:"); s.end_headers()
        try: s.wfile.write(body)
        except Exception: pass
class T(http.server.ThreadingHTTPServer):
    daemon_threads=True
    def handle_error(s,*a): pass
def _sertifika():   # sahte sunucular için yerel, kendinden imzalı sertifika (Chrome --ignore-certificate-errors ile açılır)
    if os.path.exists(TEST+'/cert/c.pem'): return
    os.makedirs(TEST+'/cert',exist_ok=True); import subprocess
    subprocess.run(['openssl','req','-x509','-newkey','rsa:2048','-nodes','-days','3650','-subj','/CN=test','-keyout',TEST+'/cert/k.pem','-out',TEST+'/cert/c.pem'],check=True,capture_output=True)
_s=T(('127.0.0.1',0),S); _c=ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER); _sertifika(); _c.load_cert_chain(TEST+'/cert/c.pem',TEST+'/cert/k.pem'); _s.socket=_c.wrap_socket(_s.socket,server_side=True); PORT=_s.server_address[1]
threading.Thread(target=_s.serve_forever,daemon=True).start()
def open_page(p,w=390,h=844,block=False,url='https://site.test/ufuk/',dpr=1,touch=False,init=None,rehber=False):
    hosts=(['tiles.openfreemap.org'] if os.environ.get('SEHIR') else [])+['fonts.googleapis.com','fonts.gstatic.com','cdn.jsdelivr.net','demo.test','sc.test','site.test','raw.githubusercontent.com','api.rainviewer.com','tilecache.rainviewer.com','avioadsb.org','ara.test','api.open-meteo.com','ais.openwaters.io','www.wikidata.org','tr.wikipedia.org','en.wikipedia.org','nl.wikipedia.org']+([] if block else ['tiles.maps.eox.at','services.arcgisonline.com','s3.amazonaws.com'])
    rules=','.join(f'MAP {q}:443 127.0.0.1:{PORT}' for q in hosts)+',MAP * ~NOTFOUND , EXCLUDE 127.0.0.1'
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome' if os.path.exists('/usr/bin/google-chrome') else None,args=['--no-proxy-server','--ignore-certificate-errors','--host-resolver-rules='+rules,'--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    g=b.new_context(viewport={'width':w,'height':h},device_scale_factor=dpr,has_touch=touch,is_mobile=touch).new_page()
    g.on('pageerror',lambda e:print('PAGEERR',str(e)[:400])); g.on('console',lambda m:print('CON',m.type,m.text[:300]) if m.type in('error',) and 'ERR_' not in m.text and 'Content Security' not in m.text else None)
    if init: g.add_init_script(init)
    g.add_init_script("if(window.ARA_SUNUCU===undefined)window.ARA_SUNUCU=''")   # ara sunucu yalnız isteyen testte
    g.add_init_script("if(!window.OYUNCUSUZ&&!localStorage.getItem('ufuk.oyuncular'))localStorage.setItem('ufuk.oyuncular','[{\"id\":\"\",\"ad\":\"Deneme\"}]')")   # ad sorusu testleri kapatmasın
    g.goto(url)
    import time as _t; t0=_t.time()
    while _t.time()-t0<90:
        if g.evaluate('()=>{try{return ready||/^Uç$|açılamadı|yüklenemedi/.test(document.getElementById("fly").textContent)}catch(e){return false}}'): break
        g.wait_for_timeout(300)
    if not rehber: g.evaluate("()=>{try{opt.rehG='0'}catch(e){}}")   # rehber öbür testlere karışmasın
    return b,g
