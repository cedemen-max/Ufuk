// node koltuk/test.js
const M = require('./mekan.js'), A = require('assert');
for (const [t, v] of Object.entries(M.MEKANLAR)) for (const o in v.olaylar) {
  const t0 = Date.now(), m = M.kur(t, null, o); M.puanla(m);
  const [bad, r] = v.ilk[o], bi = m.bolgeler.findIndex(b => b.ad === bad); A(bi >= 0 && !m.bolgeler[bi].kapali, t + o + ' ilk koltuk');
  const i = M.bul(m, bi, r, M.satirSay(m.bolgeler[bi], r) >> 1), g = M.gorus(m, i, { dolu: () => true }), b = M.gorus(m, i);
  A(g.gorunen <= b.gorunen + 1e-9 && b.gorunen > .5 && g.uzak > 3);
  for (const k of ['X', 'Y', 'Z']) A(m[k].every(Number.isFinite));
  // Her koltuk sahneye dönük olmalı (localar yan bakar)
  const e = Math.max(...m.P), ort = m.P.reduce((a, b) => a + b) / m.n; A(e > 55 && e <= 100);
  console.log(t, o, 'koltuk', m.n, 'engel', m.engeller.length, 'puan', ort.toFixed(0) + '/' + e, bad, r + 1, 'uzak', g.uzak.toFixed(1), 'dik', g.dik.toFixed(0), 'boş', b.gorunen.toFixed(2), 'dolu', g.gorunen.toFixed(2), Date.now() - t0 + 'ms');
}
// Bilinen durumlar
const duvar = { x: 0, y: 1, z: 5, hx: 1, hy: 1, hz: .1, c: 1, s: 0 };
A(M.kutuKeser(duvar, [0, 1, 10], [0, 1, 0])); A(!M.kutuKeser(duvar, [0, 3, 10], [0, 3, 0])); A(!M.kutuKeser(duvar, [0, 1, 4], [0, 1, 0]));
A(M.kisiKeser([0, 5, 1.35, 1], [0, 1.2, 6], [0, 1.2, 0])); A(!M.kisiKeser([0, 5, 1.35, 1], [0, 1.5, 6], [0, 1.5, 0]));
// Ayağa kalkmak ve uzun boy görüşü kötüleştirmez
const f = M.kur('festival', null, 'konser'), i = M.bul(f, 1, 20, 15), d = () => true;
A(M.gorus(f, i, { boy: 2, dolu: d }).gorunen >= M.gorus(f, i, { boy: 1.5, dolu: d }).gorunen);
// Uç ayarlar
for (const [t, v] of Object.entries(M.MEKANLAR)) for (const u of ['min', 'max']) M.puanla(M.kur(t, Object.fromEntries(v.ayar.map(a => [a.k, a[u]])), Object.keys(v.olaylar)[0]));
console.log('tamam');
