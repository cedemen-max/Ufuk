import csv,math,gzip,base64,re,collections
rw=collections.defaultdict(list)
for r in csv.DictReader(open('runways.csv')):
    if r['closed']=='1': continue
    f=lambda k:float(r[k]) if r[k] else None
    L=f('length_ft') or 0
    rw[r['airport_ident']].append((L,r['le_ident'],r['he_ident'],f('le_latitude_deg'),f('le_longitude_deg'),f('he_latitude_deg'),f('he_longitude_deg'),f('le_heading_degT'),r['surface']))
T={'large_airport':'L','medium_airport':'M','small_airport':'S','seaplane_base':'W','heliport':'H','balloonport':'B'}
order={k:i for i,k in enumerate('LMSWHB')}
out=[];st=collections.Counter()
def brg(a,b,c,d):
    a,b,c,d=map(math.radians,(a,b,c,d)); y=math.sin(d-b)*math.cos(c); x=math.cos(a)*math.sin(c)-math.sin(a)*math.cos(c)*math.cos(d-b)
    return math.degrees(math.atan2(y,x))%360
for a in csv.DictReader(open('airports.csv')):
    t=T.get(a['type'])
    if not t: continue
    la,lo=float(a['latitude_deg']),float(a['longitude_deg'])
    if abs(la)>90 or abs(lo)>180: continue
    el=round(float(a['elevation_ft'] or 0)*.3048)
    best=None
    for r in sorted(rw.get(a['ident'],[]),key=lambda r:-r[0]):
        L,le,he,a1,o1,a2,o2,h,sf=r
        if le.upper().startswith('H') and t!='H': continue
        m=re.match(r'(\d\d?)',le)
        if None not in(a1,o1,a2,o2) and (a1,o1)!=(a2,o2):
            hd=brg(a1,o1,a2,o2); best=(a1,o1,round(hd,1),round(L*.3048),le,he,sf);break
        hd=h if h is not None else (int(m.group(1))*10%360 if m else None)
        if hd is None or L<300: continue
        k=L*.3048/2/111195
        c=(a1,o1) if a1 is not None and o1 is not None else (la-k*math.cos(math.radians(hd)),lo-k*math.sin(math.radians(hd))/max(.05,math.cos(math.radians(la))))
        best=(c[0],c[1],round(hd,1),round(L*.3048),le,he,sf);break
    code=a['iata_code'] or ''
    icao=a['icao_code'] or a['gps_code'] or a['ident']
    cl=lambda s:s.replace('\t',' ').replace('\n',' ').strip()
    row=[t,code,icao,cl(a['name']),cl(a['municipality']),a['iso_country'],f'{la:.4f}',f'{lo:.4f}',str(el)]
    if best: row+=[str(round((best[0]-la)*1e5)),str(round((best[1]-lo)*1e5)),str(best[2]),str(best[3]),best[4],best[5],'s' if re.search(r'GR|TURF|DIRT|SAND|GVL|GRAV|EARTH|CLA|SOIL|WATER|SNOW|ICE|LAT|CORAL|UNK|^$',best[6].upper()) and not re.search(r'ASP|CON|BIT|PEM|MAC',best[6].upper()) else 'h']
    st[t]+=1; st['rwy']+=bool(best); out.append((order[t],a['scheduled_service']!='yes',a['iso_country'],icao,'\t'.join(row)))
out.sort()
raw='\n'.join(o[-1] for o in out).encode()
g=gzip.compress(raw,9); open('air.b64','w').write(base64.b64encode(g).decode())
print(st,len(out),len(raw),len(g),len(g)*4//3)
