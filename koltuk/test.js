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
{ // Kadıköy: gerçek düzen
  const m = M.kur('kadikoy', null, 'futbol'), b = a => m.bolgeler.find(x => x.ad === a), T = m.bolgeler.filter(x => x.tribun);
  A.equal(T.length, 68); A(Math.abs(m.n - 47911) < 2500, 'kapasite ' + m.n);
  A.equal(M.siraNo(b('Maraton alt E'), 0), 23); A.equal(M.siraNo(b('Maraton üst E'), 28), 29); A.equal(M.siraBul(b('Maraton alt E'), 23), 0);
  A(b('Maraton alt A').x < 0 && b('Maraton alt I').x > 0 && b('Fenerium alt A').x > 0, 'harfler saat yönünde');
  for (const h of 'FGHNOP') A(b('Kuzey ' + h).misafir && b('Kuzey ' + h).z < 0, 'misafir Maraton ucunda');
  // Köşelerde koltuklar iç içe geçmemeli
  let en = 9; const say = {}; for (let i = 0; i < m.n; i++) { if (T[m.B[i]].cikma) continue; const k = Math.floor(m.X[i]) + ',' + Math.floor(m.Z[i]); (say[k] = say[k] || []).push(i); }
  for (const k in say) for (const i of say[k]) for (const j of say[k]) if (i < j) en = Math.min(en, Math.hypot(m.X[i] - m.X[j], m.Z[i] - m.Z[j])); A(en > .42, 'en yakın iki koltuk ' + en);
  console.log('kadıköy', m.n, 'en yakın', en.toFixed(2));
}
console.log('tamam');
