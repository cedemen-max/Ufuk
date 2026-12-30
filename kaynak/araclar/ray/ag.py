"""Ray ağı: OpenFreeMap karolarındaki ray çizgilerini tek bir çizgeye diker.
Birim: z14 karosunun 1/4096'sı (Hollanda'da yaklaşık 0,37 m). x doğuya, y güneye artar."""
import pickle, glob, os, collections, math
N = 4096
TUR = {'rail': 0, 'narrow_gauge': 0, 'subway': 1, 'light_rail': 1, 'monorail': 1, 'tram': 2}


def kirp(P, x0, y0):
    """çizgiyi karonun içine kırpar; karo kenarına değen uçlar tam kenarda biter"""
    C, L = [], []
    for a, b in zip(P, P[1:]):
        t0, t1 = 0., 1.; dx, dy = b[0]-a[0], b[1]-a[1]; ok = True
        for p, q in ((-dx, a[0]), (dx, N-a[0]), (-dy, a[1]), (dy, N-a[1])):
            if p == 0:
                if q < 0: ok = False
            elif p < 0: t0 = max(t0, q/p)
            else: t1 = min(t1, q/p)
        if not ok or t0 > t1 or (t0 == t1):
            if L: C.append(L); L = []
            continue
        u = (round(a[0]+dx*t0)+x0, round(a[1]+dy*t0)+y0); v = (round(a[0]+dx*t1)+x0, round(a[1]+dy*t1)+y0)
        if not L: L = [u]
        elif L[-1] != u: C.append(L); L = [u]
        if v != u: L.append(v)
        if t1 < 1: C.append(L); L = []
    if L: C.append(L)
    return [c for c in C if len(c) > 1]


def oku(kls):
    Z, P = [], []
    for f in sorted(glob.glob(kls+'/*.pkl')):
        x, y = map(int, os.path.basename(f)[:-4].split('_')); x0, y0 = x*N, y*N
        for p, g in pickle.load(open(f, 'rb')):
            s = p.get('subclass'); K = g['coordinates']; ty = g['type']
            if s == 'platform':
                if ty in ('Polygon', 'MultiPolygon'):
                    for r in ([K] if ty == 'Polygon' else K): P.append(([(a+x0, b+y0) for a, b in r[0]], p.get('brunnel') == 'tunnel', p.get('layer') or 0, (x0, y0)))
                continue
            if s not in TUR: continue
            br = {'bridge': 1, 'tunnel': 2}.get(p.get('brunnel'), 0); se = {None: 0, 'crossover': 1, 'siding': 2, 'yard': 3, 'spur': 3}.get(p.get('service'), 3)
            for L in ([K] if ty == 'LineString' else K if ty == 'MultiLineString' else []):
                for c in kirp(L, x0, y0): Z.append((c, (TUR[s], se, br, p.get('layer') or 0)))
    return Z, P


def dik(Z):
    """karo kenarlarını birleştirir, makas uçlarını komşu raya bağlar; düğümden düğüme kenar listesi döner"""
    ata = {}
    def bul(a):
        while ata.get(a, a) != a: a = ata[a]
        return a
    ken = collections.defaultdict(list)
    for c, t in Z:
        for p in (c[0], c[-1]):
            if p[0] % N == 0: ken[('x', p[0], t[0])].append(p)
            if p[1] % N == 0: ken[('y', p[1], t[0])].append(p)
    for (e, k, _), L in ken.items():
        L = sorted(set(L), key=lambda p: p[1] if e == 'x' else p[0])
        for a, b in zip(L, L[1:]):
            if math.dist(a, b) <= 4.2:
                a, b = bul(a), bul(b)
                if a != b: ata[b] = a
    Z = [([bul(p) if i in (0, len(c)-1) else p for i, p in enumerate(c)], t) for c, t in Z]
    # uçları yakındaki çizgiye bağla (sadeleştirmede köşesi düşen makaslar)
    say = collections.Counter(p for c, t in Z for p in set(c)); iz = collections.defaultdict(list); G = 64
    for i, (c, t) in enumerate(Z):
        for j, (a, b) in enumerate(zip(c, c[1:])):
            for gx in range(min(a[0], b[0])//G, max(a[0], b[0])//G+1):
                for gy in range(min(a[1], b[1])//G, max(a[1], b[1])//G+1): iz[gx, gy].append((i, j))
    ekle = collections.defaultdict(list); n = 0
    for i, (c, t) in enumerate(Z):
        for p in (c[0], c[-1]):
            if say[p] > 1: continue
            m = t[0] == 1; en = (11.5 if m else 3.3, None); g = 12 if m else 4   # metro tünellerinde çizgiler 3-4 m kopuk olabiliyor
            for gx in ((p[0]-g)//G, (p[0]+g)//G):
                for gy in ((p[1]-g)//G, (p[1]+g)//G):
                    for i2, j in iz.get((gx, gy), ()):
                        if i2 == i or abs(Z[i2][1][3]-t[3]) > 2 or {Z[i2][1][0], t[0]} == {0, 2}: continue
                        a, b = Z[i2][0][j:j+2]; dx, dy = b[0]-a[0], b[1]-a[1]; l = dx*dx+dy*dy or 1; u = max(0, min(1, ((p[0]-a[0])*dx+(p[1]-a[1])*dy)/l)); d = math.hypot(a[0]+dx*u-p[0], a[1]+dy*u-p[1])
                        if d < en[0]: en = (d, (i2, j, u))
            if en[1]: ekle[en[1][0]].append((en[1][1], en[1][2], p)); n += 1
    for i, L in ekle.items():
        c, t = Z[i]; L.sort(); D = []; k = 0
        for j, a in enumerate(c):
            D.append(a)
            while k < len(L) and L[k][0] == j: D.append(L[k][2]); k += 1
        Z[i] = ([p for m, p in enumerate(D) if not m or p != D[m-1]], t)
    print('baglanan uc', n)
    say = collections.Counter(p for c, t in Z for p in set(c)); uc = {p for c, t in Z for p in (c[0], c[-1])}; K = []
    for c, t in Z:
        L = [c[0]]
        for p in c[1:]:
            L.append(p)
            if say[p] > 1 or p in uc: K.append((L, t)); L = [p]
        if len(L) > 1: K.append((L, t))
    # aynı kenarın iki kopyası
    g = {}; 
    for L, t in K:
        if len(L) < 2 or L[0] == L[-1] and len(L) < 4: continue
        a = tuple(L) if L[0] <= L[-1] else tuple(L[::-1]); g.setdefault(a, t)
    K = [(list(a), t) for a, t in g.items()]
    # derecesi iki olan ve özelliği aynı düğümlerde kenarları birleştir
    D = collections.defaultdict(list)
    for i, (L, t) in enumerate(K): D[L[0]].append(i); D[L[-1]].append(i)
    ol = [True]*len(K)
    for p in list(D):
        L = D[p]
        if len(L) != 2 or L[0] == L[1]: continue
        a, b = L
        if K[a][1] != K[b][1]: continue
        A, B = K[a][0], K[b][0]; A = A if A[-1] == p else A[::-1]; B = B if B[0] == p else B[::-1]
        if A[0] == B[-1]: continue
        K[a] = (A+B[1:], K[a][1]); ol[b] = False; q = B[-1]; D[q] = [a if x == b else x for x in D[q]]; D[p] = []
    K = [k for k, o in zip(K, ol) if o]
    # küçük kopuk parçaları at
    ata.clear(); boy = collections.Counter(); bl = lambda L: sum(map(math.dist, L, L[1:]))
    for L, t in K:
        a, b = bul(L[0]), bul(L[-1])
        if a != b: ata[b] = a
    for L, t in K: boy[bul(L[0])] += bl(L)
    print('parca', len(boy), 'km', [round(v*.37/1000) for k, v in boy.most_common(14)])
    return [(L, t) for L, t in K if boy[bul(L[0])] > 2500]


def sade(L, e=.45):
    if len(L) < 3: return L
    a, b = L[0], L[-1]; dx, dy = b[0]-a[0], b[1]-a[1]; l = math.hypot(dx, dy); m, k = 0, 0
    for i in range(1, len(L)-1):
        d = abs((L[i][0]-a[0])*dy-(L[i][1]-a[1])*dx)/l if l else math.dist(L[i], a)
        if d > m: m, k = d, i
    return [a, b] if m <= e else sade(L[:k+1], e)[:-1]+sade(L[k:], e)
