"""Hollanda ray ağı → u/ray.bin (canlı trenler, src/raygeo.js okur).

Raylar ve peronlar: OpenStreetMap (ODbL), oyunun kullandığı OpenFreeMap z14 karolarından. Duraklar ve hatlar: OpenOV tarifesi (CC0).
Çalıştırma (≈10 dk, ağ ister):  pip install mapbox-vector-tile && python3 araclar/ray/yaz.py <boş çalışma klasörü>
Durak ve hat numaraları tarifeyle değişebilir: "tanınmayan durak" artarsa (t152.py veri) yeniden üret.
Çıktı ayrıca sunucu/src/ray.json: ara sunucunun ayıklayacağı tramvay ve metro hatları."""
import sys, os, json, math, gzip, struct, collections, zipfile, csv, io, pickle, subprocess, time
import concurrent.futures as cf
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); sys.setrecursionlimit(20000)
import ag
KOK = os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))); N = 4096; B = 1 << 26
TARIFE = 'https://gtfs.openov.nl/gtfs-rt/gtfs-openov-nl.zip'
karo = lambda la, lo: ((lo+180)/360*16384, (1-math.asinh(math.tan(math.radians(la)))/math.pi)/2*16384)
RAYLI = {'0', '1', '2'}


def cek(u, f=None, m=60):
    for i in range(4):
        r = subprocess.run(['curl', '-s', '-f', '--compressed', '-A', 'ray-agi/1.0', '-m', str(m), u]+(['-o', f] if f else []), capture_output=True)
        if r.returncode == 0: return r.stdout
        time.sleep(2+3*i)
    raise RuntimeError('indirilemedi '+u)


def tarife(d):
    z = zipfile.ZipFile(d+'/g.zip'); R = lambda n: csv.DictReader(io.TextIOWrapper(z.open(n+'.txt'), 'utf-8-sig'))
    H = {r['route_id']: r for r in R('routes') if r['route_type'] in RAYLI and 'MLN' not in r['agency_id'] and 'OVCN' not in r['agency_id']}
    T = {t['trip_id']: t for t in R('trips') if t['route_id'] in H}; hat = collections.defaultdict(set)
    for t in T.values():
        p = t['realtime_trip_id'].split(':')
        if len(p) == 3 and p[0] != 'IFF': hat[p[0]].add(p[1])
    sh = {t['shape_id'].encode() for t in T.values() if t['shape_id']}; K = set(); S = {}
    with z.open('shapes.txt') as f:
        f.readline()
        for l in f:
            a = l.split(b',')
            if a[0] in sh: S.setdefault(a[0], []).append((int(a[1]), float(a[2]), float(a[3])))
    ic = lambda la, lo: 50.7 < la < 53.6 and 3.3 < lo < 7.25
    for v in S.values():
        v.sort()
        for a, b in zip(v, v[1:]):
            if ic(a[1], a[2]):
                k = max(1, int(math.dist(a[1:], b[1:])/.006))
                for i in range(k+1): K.add(tuple(map(int, karo(a[1]+(b[1]-a[1])*i/k, a[2]+(b[2]-a[2])*i/k))))
    need = {t.encode() for t in T}; us = set()
    with z.open('stop_times.txt') as f:
        f.readline()
        for l in f:
            a = l.split(b',', 3)
            if a[0] in need: us.add(a[2].decode())
    D = [s for s in R('stops') if s['stop_id'] in us and ic(float(s['stop_lat']), float(s['stop_lon']))]
    for s in D: K.add(tuple(map(int, karo(float(s['stop_lat']), float(s['stop_lon'])))))
    return H, D, K, {k: sorted(v) for k, v in hat.items()}


def karo_al(a):
    import mapbox_vector_tile as M
    d, u, (x, y) = a; f = f'{d}/k/{x}_{y}.pkl'
    if os.path.exists(f): return
    r = cek(u.format(z=14, x=x, y=y)); L = []
    if r:
        t = M.decode(r, default_options={'y_coord_down': True})
        L = [(g['properties'], g['geometry']) for g in t.get('transportation', {}).get('features', []) if g['properties'].get('class') in ('rail', 'transit') or g['properties'].get('subclass') == 'platform']
    pickle.dump(L, open(f, 'wb'))


def karolar(d, K):
    """karoları indirir; ray karonun dışına çıkıyorsa komşuyu da ekler"""
    os.makedirs(d+'/k', exist_ok=True); u = json.loads(cek('https://tiles.openfreemap.org/planet'))['tiles'][0]; KK = set(K)
    x0, y0 = karo(53.6, 3.3); x1, y1 = karo(50.7, 7.25)
    for tur in range(6):
        with cf.ProcessPoolExecutor(8) as ex: list(ex.map(karo_al, [(d, u, k) for k in sorted(KK)], chunksize=4))
        Z, P = ag.oku(d+'/k'); E = ag.dik(Z); D = collections.Counter(p for L, t in E for p in (L[0], L[-1])); ek = set()
        for p in D:
            if D[p] == 1:
                x, y = p[0]//N, p[1]//N
                for a in ({x, x-1} if p[0] % N == 0 else {x}):
                    for b in ({y, y-1} if p[1] % N == 0 else {y}):
                        if (a, b) not in KK and x0 <= a <= x1 and y0 <= b <= y1: ek.add((a, b))
        print('tur', tur, 'karo', len(KK), 'eklenen', len(ek))
        if len(ek) < 60: break
        KK |= ek
    return E, P


def ters(E):
    """yanında koşut ray varsa hangi yöne giderken 'soldaki' (ters) ray olduğunu bulur: 1 a→b, 2 b→a (Hollanda'da trenler sağdan gider)"""
    iz = collections.defaultdict(list); G = 64; F = [0]*len(E)
    for i, (L, t) in enumerate(E):
        if t[1]: continue
        for a, b in zip(L, L[1:]):
            n = int(math.dist(a, b)//G)+1
            for k in {(int(a[0]+(b[0]-a[0])*j/n)//G, int(a[1]+(b[1]-a[1])*j/n)//G) for j in range(n+1)}: iz[k].append((i, a, b))
    for i, (L, t) in enumerate(E):
        if t[1]: continue
        sag = sol = nn = 0; top = sum(map(math.dist, L, L[1:])); hed = [top*(j+.5)/5 for j in range(5)]; s = 0; j = 0
        for a, b in zip(L, L[1:]):
            l = math.dist(a, b)
            while j < 5 and hed[j] <= s+l:
                u = (hed[j]-s)/(l or 1); x, y = a[0]+(b[0]-a[0])*u, a[1]+(b[1]-a[1])*u; dx, dy = (b[0]-a[0])/(l or 1), (b[1]-a[1])/(l or 1); r = q = 0
                for gx in range(int(x-20)//G, int(x+20)//G+1):
                    for gy in range(int(y-20)//G, int(y+20)//G+1):
                        for i2, c, d in iz.get((gx, gy), ()):
                            if i2 == i or E[i2][1][0] != t[0]: continue
                            ex, ey = d[0]-c[0], d[1]-c[1]; m = math.hypot(ex, ey) or 1
                            if abs(ex*dx+ey*dy)/m < .97: continue
                            w = ((x-c[0])*ex+(y-c[1])*ey)/m/m
                            if not -.05 <= w <= 1.05: continue
                            v = (c[0]+ex*w-x)*-dy+(c[1]+ey*w-y)*dx   # y güneye arttığından artı: sağ
                            if 5 < v < 18: r = 1
                            elif -18 < v < -5: q = 1
                sag += r; sol += q; nn += 1; j += 1
            s += l
        if nn and sag > sol and sag >= 3: F[i] = 1
        elif nn and sol > sag and sol >= 3: F[i] = 2
    return F


def yaz(d, H, D, K, hat, E, P):
    ge = {(x+a, y+b) for x, y in K for a in (-1, 0, 1) for b in (-1, 0, 1)}
    E = [(ag.sade(L), t) for L, t in E if tuple(c//N for c in L[len(L)//2]) in ge]; F = ters(E)
    uc = sorted({p for L, t in E for p in (L[0], L[-1])}, key=lambda p: (p[0]//8192, p[1]//512, p[0], p[1])); no = {p: i for i, p in enumerate(uc)}
    sir = sorted(range(len(E)), key=lambda i: no[E[i][0][0]]); o = bytearray()
    def V(v):
        while v > 127: o.append(v & 127 | 128); v >>= 7
        o.append(v)
    Z = lambda v: V(v*2 if v >= 0 else -v*2-1)
    V(len(uc)); x = y = 0
    for p in uc: Z(p[0]-x); Z(p[1]-y); x, y = p
    V(len(E)); V(sum(len(L) for L, t in E)); sa = 0
    for i in sir:
        L, t = E[i]; o.append(t[0] | t[1] << 2 | t[2] << 4 | F[i] << 6); o.append(max(-7, min(7, t[3]))+8); a, b = no[L[0]], no[L[-1]]; Z(a-sa); Z(b-a); sa = a; V(len(L)-2); x, y = L[0]
        for p in L[1:-1]: Z(p[0]-x); Z(p[1]-y); x, y = p
    # peronlar: karoya kırpılmış halkalar
    PP = []
    for r, tu, ly, (x0, y0) in P:
        if (x0//N, y0//N) not in ge: continue
        q = r[:-1] if r[0] == r[-1] else r
        for e, s, k in ((0, 1, x0), (0, -1, x0+N), (1, 1, y0), (1, -1, y0+N)):
            n = []
            for a, b in zip(q, q[1:]+q[:1]):
                A, C = (a[e]-k)*s >= 0, (b[e]-k)*s >= 0
                if A: n.append(a)
                if A != C: u = (k-a[e])/(b[e]-a[e]); n.append(tuple(round(a[j]+(b[j]-a[j])*u) for j in (0, 1)))
            q = n
            if len(q) < 3: break
        if len(q) < 3: continue
        q = ag.sade(q+q[:1], .8)[:-1]; al = abs(sum(a[0]*b[1]-b[0]*a[1] for a, b in zip(q, q[1:]+q[:1])))/2*.137
        if len(q) > 2 and al > 25: PP.append((q, tu, ly))
    V(len(PP)); PP.sort(key=lambda p: (p[0][0][0]//8192, p[0][0][1]))
    for q, tu, ly in PP:
        o.append(int(tu) << 2); V(len(q))
        for p in q: Z(p[0]-x); Z(p[1]-y); x, y = p
    ist, ino = [], {}; D.sort(key=lambda s: int(s['stop_id'])); S = {k: [] for k in 'isxyp'}; on = 0
    for s in D:
        k = s['parent_station'] or s['stop_name']
        if k not in ino: ino[k] = len(ist); ist.append(s['stop_name'])
        X, Y = karo(float(s['stop_lat']), float(s['stop_lon'])); S['i'].append(int(s['stop_id'])-on); on = int(s['stop_id']); S['s'].append(ino[k]); S['x'].append(round(X*N)); S['y'].append(round(Y*N)); S['p'].append(s['platform_code'])
    hl = [[int(r['route_id']), {'2': 0, '1': 1, '0': 2}[r['route_type']], r['agency_id'].replace('IFF:', ''), r['route_short_name'], r['route_color'], r['route_long_name']] for r in H.values()]
    J = json.dumps({'tarih': time.strftime('%Y-%m-%d'), 'ist': ist, 'durak': S, 'hat': hl}, ensure_ascii=False, separators=(',', ':')).encode()
    g = gzip.compress(struct.pack('<I', len(J))+J+bytes(o), 9, mtime=0); open(KOK+'/u/ray.bin', 'wb').write(g)
    json.dump(hat, open(KOK+'/kaynak/sunucu/src/ray.json', 'w'), ensure_ascii=False, separators=(',', ':'))
    print('kenar', len(E), 'dugum', len(uc), 'peron', len(PP), 'durak', len(D), 'istasyon', len(ist), 'hat', len(hl), 'ters', collections.Counter(F), 'json', len(J), 'ham', len(o), 'paket', len(g))


if __name__ == '__main__':
    d = sys.argv[1]; os.makedirs(d, exist_ok=True)
    if not os.path.exists(d+'/g.zip'): cek(TARIFE, d+'/g.zip', 900)
    H, D, K, hat = tarife(d); print('hat', len(H), 'durak', len(D), 'karo', len(K)); E, P = karolar(d, K); yaz(d, H, D, K, hat, E, P)
