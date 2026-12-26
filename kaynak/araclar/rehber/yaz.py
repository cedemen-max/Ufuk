"""Pencere rehberi verisi: u/rehber.json.  python3 yaz.py <çalışma klasörü>
Klasörde: github.com/nvkelso/natural-earth-vector geojson'dan ne_10m_{populated_places,geography_regions_elevation_points,geography_regions_points,
geography_regions_polys,geography_marine_polys,lakes,rivers_lake_centerlines}.json ve query.wikidata.org'dan wd_<ad>.json (sorgular aşağıda; kaynak dakikada bir istek ister).
Satır: [tür, enlem, boylam, önem, değer, Wikidata no, [tr,en,nl] ya da 0, şekil?]. Metinler burada yoktur, oyun Vikipedi'den alır (src/rehber.js).
  unesco: ?i wdt:P1435 wd:Q9259; wdt:P625 ?c; wikibase:sitelinks ?n  (n>=18)
  dag, yanardag, strato: ?i wdt:P31 wd:Q8502 | Q8072 | Q169358, wdt:P2044 ?e  (n>=20)
  asma, kablolu, kopru: köprüler; krater, manastir
  doga (n>=20): şelale Q34038, buzul Q35666, kanyon Q150784, geçit Q133056, millî park Q46169, Q1286517
Irmak adları irmak.txt'tedir (Natural Earth adı|İngilizce madde|Türkçe ad|Hollandaca ad)."""
import sys,os,json,re,glob,math
D=sys.argv[1]+'/'; KOK=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../..'); N={}
P=lambda f:[({k.lower():v for k,v in q['properties'].items()},q['geometry']) for q in json.load(open(D+f+'.json'))['features']]
Y={}   # qid -> [tür, enlem, boylam, önem, değer, şekil]
def kod(R): 
    o=[]; a=b=0
    for x,y in R: y,x=round(y/.05),round(x/.05); o+=[y-a,x-b]; a,b=y,x
    return o
def dp(P,e):
    if len(P)<3: return P
    (x1,y1),(x2,y2)=P[0],P[-1]; L=math.hypot(x2-x1,y2-y1) or 1e-9; en=0; k=0
    for i in range(1,len(P)-1):
        d=abs((x2-x1)*(y1-P[i][1])-(x1-P[i][0])*(y2-y1))/L if L>1e-6 else math.hypot(P[i][0]-x1,P[i][1]-y1)
        if d>en: en,k=d,i
    return dp(P[:k+1],e)[:-1]+dp(P[k:],e) if en>e else [P[0],P[-1]]
def halka(R,e):
    if len(R)<4: return R
    k=max(range(len(R)),key=lambda i:math.hypot(R[i][0]-R[0][0],R[i][1]-R[0][1])); return dp(R[:k+1],e)[:-1]+dp(R[k:],e)[:-1]
alan=lambda R:abs(sum(R[i-1][0]*R[i][1]-R[i][0]*R[i-1][1] for i in range(len(R))))/2
W={}
for f in sorted(glob.glob(D+'wd_*.json')):
    ad=os.path.basename(f)[3:-5]
    if ad=='stad': continue
    for q,v in json.load(open(f)).items():
        if v['c'].startswith('Point'): lo,la=map(float,re.findall(r'-?\d+\.?\d*',v['c'])[:2]); W.setdefault(q,(ad,la,lo,v.get('e'),v.get('t'))); N[q]=v['n']
dil=lambda p:[re.sub(r'\s*\([^)]*\)','',(p.get('name_'+l) or p.get('name_en') or p.get('name') or '')).strip() for l in('tr','en','nl')]
def ekle(q,t,la,lo,o,d=0,p=None,g=None,ek=0):
    if not q or q in Y or not -90<la<90: return
    if q in N: o=max(o if p else 0,26*math.log10(N[q]/2.2)+18)
    a=[bas(x) for x in dil(p)] if p else 0
    if a: a[0]=a[0].translate(str.maketrans('șțȘȚ','şţŞŢ'))
    if a and not all(a): return
    Y[q]=[t,round(la,3),round(lo,3),max(5,min(100,round(o+ek))),round(d or 0),int(q[1:]),a]+([g] if g else [])
KU=str.maketrans('Iİ','ıi'); bas=lambda a:' '.join(w[0]+w[1:].translate(KU).lower() for w in a.split()) if a.isupper() and len(a)>4 else a
sr=lambda p:84-6*float(p.get('scalerank') or 0)
for f in('geography_marine_polys','geography_regions_polys','lakes'):
    for p,g in P('ne_10m_'+f):
        q=p.get('wikidataid'); c=p.get('featurecla') or ''
        if c in('Continent','Dragons-be-here','ocean','reef','generic','river'): continue
        R=[r[0] for r in ([g['coordinates']] if g['type']=='Polygon' else g['coordinates'])]; R.sort(key=alan,reverse=True); r=[(x[0],x[1]) for x in R[0]]; A=alan(r); xs=[x for x,_ in r]; ys=[y for _,y in r]
        if max(xs)-min(xs)>300: continue
        t='k' if 'marine' in f else 'l' if f=='lakes' else 'i' if c.startswith('Island') else 'c' if c=='Pen/cape' and A<1 else 'B'
        cx,cy=sum(xs)/len(xs),sum(ys)/len(ys)
        if A<.03: ekle(q,t if t!='B' else 'b',cy,cx,sr(p),p=p)
        else:
            h=halka(r,.04 if A<.5 else .1 if A<10 else .25); ekle(q,t,cy,cx,sr(p),p=p,g=kod(h),ek=-6)
for f in('geography_regions_elevation_points','geography_regions_points'):
    for p,g in P('ne_10m_'+f):
        c=p['featurecla']; t={'mountain':'m','pass':'b','cape':'c','island':'i','island group':'i','waterfall':'v','plateau':'b','plain':'b','depression':'b','pole':'b'}.get(c)
        if t: lo,la=g['coordinates'][:2]; ekle(p.get('wikidataid'),t,la,lo,sr(p)+(8 if t=='m' and (p.get('elevation') or 0)>3500 else 0),p.get('elevation') if t=='m' else 0,p)
for q,(ad,la,lo,e,T) in W.items():
    if T in('Q4022',): continue
    t='m' if ad in('dag','yanardag','strato') else 'u' if ad=='unesco' else 'v' if T=='Q34038' else 'l' if T=='Q23397' else 'i' if T=='Q23442' else 'y'
    if t=='m' and e and e>8900: e=None
    ekle(q,t,la,lo,0,e if t=='m' else 0,ek=4 if t=='u' else 0)
for p,g in P('ne_10m_populated_places'):
    q=p.get('wikidataid'); lo,la=g['coordinates'][:2]
    if (p['pop_max'] or 0)>=250000 or p['featurecla'].startswith(('Admin-0','Historic')) or p['adm0_a3'] in('TUR','NLD','BEL') and (p['pop_max'] or 0)>=60000: ekle(q,'s',la,lo,45+24*math.log10(max(1,p['pop_max'] or 1)/2.5e5)+(10 if p['featurecla'].startswith('Admin-0') else 0),p['pop_max'],p)
# ırmaklar: Natural Earth çizgisi, adı Wikidata'daki İngilizce adla eşleşen
RV={}
for p,g in P('ne_10m_rivers_lake_centerlines'):
    n=(p.get('name_en') or p.get('name') or '').replace(' River','').strip().lower()
    if n: RV.setdefault(n,[]).extend([g['coordinates']] if g['type']=='LineString' else g['coordinates'] if g else [])
for ln in open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'irmak.txt')):
    ne,en,tr,nl=ln.strip().split('|'); L=RV.get(ne.lower())
    if not L: print('ırmak yok',ne); continue
    ad=re.sub(r' \(.*','',en); ad=('the ' if not ad.startswith(('Waal','Lek','Neder')) else '')+ad
    for k,l in enumerate(L):
        l=[(x[0],x[1]) for x in l]
        if sum(math.dist(l[i-1],l[i]) for i in range(1,len(l)))>.7: Y[ne+str(k)]=['R',round(l[0][1],3),round(l[0][0],3),62,0,en,[tr,ad,nl],kod(dp(l,.08))]
L=sorted(Y.values(),key=lambda v:-v[3]); f=KOK+'/u/rehber.json'; open(f,'w').write(json.dumps(L,ensure_ascii=False,separators=(',',':')))
from collections import Counter; print(os.path.getsize(f),len(L),Counter(v[0] for v in L),sum(v[6]==0 for v in L))
