// Mekan geometrisi ve görüş hesabı. Birim metre, y yukarı. THREE kullanmaz; Node'da da çalışır.
(function (kok) {
'use strict';
const PI = Math.PI;
const rast = i => { const v = Math.sin(i * 12.9898 + 4.137) * 43758.5453; return v - Math.floor(v); };

// ---- Bölge (blok) ----
// tip 'duz': ön kenarın ortası (x,z), dışa bakan normal (nx,nz), uzunluk L
// tip 'yay': merkez (x,z), ön kenar yarıçapı r, açılar a0..a1
// Seyirci hep normalin tersine, yani sahneye doğru oturur.
function bolge(o) {
  const b = Object.assign({ satir: 10, derin: .8, h0: 0, r1: .3, dr: 0, en: .5, koridor: 1.2, tur: 'koltuk', kay: 0, dudak: 0, kapali: false }, o);
  b.uz = d => b.tip === 'duz' ? b.L : (b.r + d) * (b.a1 - b.a0);
  b.nokta = (d, u) => {
    if (b.tip === 'duz') {
      const s = (u - .5) * b.L;
      return [b.x + b.nx * d - b.nz * s, b.z + b.nz * d + b.nx * s, b.nx, b.nz];
    }
    const a = b.a0 + (b.a1 - b.a0) * u, c = Math.cos(a), s = Math.sin(a);
    return [b.x + (b.r + d) * c, b.z + (b.r + d) * s, c, s];
  };
  b.yuk = i => b.h0 + i * b.r1 + i * (i - 1) / 2 * b.dr;
  return b;
}

// Köşeleri yuvarlatılmış dikdörtgen çanak; bir katı bloklara böler
function canak(a, b, r, d0, no, hedefEn, ort) {
  const cik = [], ekle = o => cik.push(bolge(Object.assign({}, ort, o, { ad: String(no++) })));
  const kenar = [
    [a, 0, 1, 0, 2 * (b - r)], [0, b, 0, 1, 2 * (a - r)],
    [-a, 0, -1, 0, 2 * (b - r)], [0, -b, 0, -1, 2 * (a - r)]];
  const kose = [[a - r, b - r, 0], [-(a - r), b - r, PI / 2], [-(a - r), -(b - r), PI], [a - r, -(b - r), 1.5 * PI]];
  for (let k = 0; k < 4; k++) {
    const [x, z, nx, nz, L] = kenar[k], n = Math.max(1, Math.round(L / hedefEn));
    for (let i = 0; i < n; i++) {
      const s = -L / 2 + (i + .5) * L / n;
      ekle({ tip: 'duz', x: x + nx * d0 - nz * s, z: z + nz * d0 + nx * s, nx, nz, L: L / n });
    }
    const [cx, cz, a0] = kose[k], orta = r + d0 + ort.satir * ort.derin / 2;
    const m = Math.max(1, Math.round(orta * PI / 2 / hedefEn));
    for (let i = 0; i < m; i++)
      ekle({ tip: 'yay', x: cx, z: cz, r: r + d0, a0: a0 + i * PI / 2 / m, a1: a0 + (i + 1) * PI / 2 / m });
  }
  return cik;
}
// Her uzaklıkta aynı sayıda nokta verir; halkalar birbirine bağlanabilir
function halka(a, b, r, d) {
  const p = [], R = r + d, n = 12;
  const kose = [[a - r, b - r, 0], [-(a - r), b - r, PI / 2], [-(a - r), -(b - r), PI], [a - r, -(b - r), 1.5 * PI]];
  for (const [cx, cz, a0] of kose) for (let i = 0; i <= n; i++) {
    const t = a0 + i / n * PI / 2; p.push([cx + R * Math.cos(t), cz + R * Math.sin(t)]);
  }
  // Düz kenarlara ara nokta
  const q = []; p.forEach((e, i) => { q.push(e); if (i % (n + 1) === n) { const s = p[(i + 1) % p.length]; for (let k = 1; k < 12; k++) q.push([e[0] + (s[0] - e[0]) * k / 12, e[1] + (s[1] - e[1]) * k / 12]); } });
  return q;
}
function yelpaze(cz, r, yarim, parca, adlar, ort) {
  const cik = [];
  for (let i = 0; i < parca; i++)
    cik.push(bolge(Object.assign({}, ort, { tip: 'yay', x: 0, z: cz, r, ad: adlar[i],
      a1: PI / 2 + yarim - i * 2 * yarim / parca, a0: PI / 2 + yarim - (i + 1) * 2 * yarim / parca })));
  return cik;
}
const kutuE = (x, y, z, hx, hy, hz, yaw, ne) => ({ x, y, z, hx, hy, hz, c: Math.cos(yaw || 0), s: Math.sin(yaw || 0), yaw: yaw || 0, ne });

// Sahne: ön kenarının ortası (x,z), f yönüne bakar
function sahneTanimi(x, z, fx, fz, w, d, h, ek) {
  const yaw = Math.atan2(fx, fz), c = Math.cos(yaw), s = Math.sin(yaw);
  const dun = (lx, lz) => [x + lx * c + lz * s, z - lx * s + lz * c];
  return Object.assign({ x, z, fx, fz, w, d, h, yaw, dun }, ek);
}
function sahneHedef(s) {
  const p = [];
  for (let i = 0; i < 7; i++) for (const lz of [-1.5, -s.d * .55]) for (const y of [.5, 1.1, 1.65]) {
    const [x, z] = s.dun((i / 6 - .5) * s.w * .8, lz); p.push([x, s.h + y, z]);
  }
  return p;
}
function sahneEngel(s) { // hoparlör kuleleri
  const [dx, dz] = s.dun(0, -s.d / 2), zemin = [kutuE(dx, s.h / 2, dz, s.w / 2, s.h / 2, s.d / 2, s.yaw, 'sahne kenarı')];
  return s.kule ? zemin.concat([-1, 1].map(k => { const [x, z] = s.dun(k * (s.w / 2 + 1.6), .4); return kutuE(x, s.kuleH / 2, z, .9, s.kuleH / 2, .9, s.yaw, 'hoparlör kulesi'); })) : zemin;
}
function alanHedef(w, d, y) {
  const p = [];
  for (let i = 0; i < 9; i++) for (let j = 0; j < 6; j++) p.push([(i / 8 - .5) * w * .96, y, (j / 5 - .5) * d * .94]);
  return p;
}

const say = (k, ad, min, max, adim, v, birim) => ({ k, ad, min, max, adim, v, birim });
// Stadyumda uç sahneli konser: saha içi bölümler, kapalı bloklar
function stadyumKonser(m) {
  const s = m.sahne = sahneTanimi(-30, 0, 1, 0, 34, 16, 2.2, { kule: true, kuleH: 15, cati: 15, ekran: [11, 7.5] });
  const z = (ad, x, zz, L, n) => bolge({ ad, kat: 'Saha içi', tip: 'duz', x, z: zz, nx: 1, nz: 0, L, satir: n, derin: 1, r1: 0, en: .75, koridor: .8, tur: 'ayakta' });
  m.bolgeler.push(z('Sahne önü', -27, 0, 38, 16), z('Saha A', -8, -16, 25, 24), z('Saha B', -8, 16, 25, 24), z('Saha C', 19, 0, 56, 26));
  m.kabin = [12, 0, 3, 3]; m.engeller.push(kutuE(12, 1.7, 0, 2.5, 1.7, 3, 0, 'ses-ışık kulesi'));
  for (const q of m.bolgeler) if (q.kat !== 'Saha içi') { const [x] = q.nokta(4, .5); if (x < -33) q.kapali = true; }
  sahneBagla(m, s);
}
function futbolBagla(m) { m.hedef = alanHedef(105, 68, .9); m.odak = [0, 0, 0]; m.on = null; m.hedefAd = 'Santraya uzaklık'; m.gorAd = 'Görünen saha'; }

// Fenerbahçe Şükrü Saracoğlu Stadı. Kaynaklı ölçüler ve tahminler: README.md
// Harita: üst doğu (Maraton), alt batı (Fenerium), sol Kuzey, sağ güney (Spor Toto). Harfler saat yönünde.
const KADIKOY = {
  mesafe: 7, alt: 23, ust: 29, derin: .8, ustGeri: 14,
  tribunler: [
    { ad: 'Maraton', nx: 0, nz: -1, blok: 9, en: 16.2 },
    { ad: 'Spor Toto', nx: 1, nz: 0, blok: 8, en: 13.2 },
    { ad: 'Fenerium', nx: 0, nz: 1, blok: 9, en: 16.2, not: { E: 'Fenerium alt E, VIP bölümüdür.', H: 'Fenerium alt H, Divan Kurulu üyelerine ayrılmıştır.' } },
    { ad: 'Kuzey', nx: -1, nz: 0, blok: 8, en: 13.2, misafir: 'FGHNOP' }],
  kule: [78, 61.5, 10], catiY: 33, makas: 12
};
function kadikoyKur(olay) {
  const Q = KADIKOY, a = 52.5 + Q.mesafe, b = 34 + Q.mesafe, yan = [], ust = [];
  const ortAlt = { satir: Q.alt, derin: Q.derin, h0: 1, r1: .2, dr: .011, dudak: .35, yan: true, tersNo: true };
  const h1 = 1 + 22 * .2 + 231 * .011, ortUst = { satir: Q.ust, derin: Q.derin, h0: h1 + 4.4, r1: .48, dr: .004, dudak: .6, cikma: true, yan: true, kay: 7 };
  for (const t of Q.tribunler) for (const kat of [0, 1]) for (let i = 0; i < t.blok; i++) {
    const s = (i - (t.blok - 1) / 2) * t.en, kale = t.blok === 8, harf = 'ABCDEFGHIJKLMNOP'[i + (kale && !kat ? 8 : 0)], d0 = kat ? Q.ustGeri : 0, u = t.nx ? a : b;
    const B = bolge(Object.assign({}, kat ? ortUst : ortAlt, { tip: 'duz', nx: t.nx, nz: t.nz, x: t.nx * (u + d0) - t.nz * s, z: t.nz * (u + d0) + t.nx * s, L: t.en,
      ad: kale ? `${t.ad} ${harf}` : `${t.ad} ${kat ? 'üst' : 'alt'} ${harf}`, kisa: harf, kat: `${t.ad} ${kat ? 'üst' : 'alt'}`, tribun: t.ad, misafir: !!(t.misafir && t.misafir.includes(harf)), not: !kat && t.not && t.not[harf] }));
    // Köşede iki tribünün alt katı çapraz bir çizgide buluşur; uç blokların ön sıraları kısalır
    if (!kat) B.sinir = d => { const lim = (t.nx ? b : a) + d - .4; return [Math.max(0, (-lim - s) / t.en + .5), Math.min(1, (lim - s) / t.en + .5)]; };
    (kat ? ust : yan).push(B);
  }
  const dis = Q.ustGeri + Q.ust * Q.derin, m = { cins: 'stadyum', ozel: 'kadikoy', plan: Q, canak: { a, b, r: 1, dis, altDis: Q.alt * Q.derin, altTepe: h1, tepe: ust[0].yuk(Q.ust - 1) }, saha: [105, 68], bolgeler: yan.concat(ust), engeller: [] };
  for (const x of [-1, 1]) for (const z of [-1, 1]) m.engeller.push(kutuE(x * Q.kule[0], 24, z * Q.kule[1], Q.kule[2] / 2, 24, Q.kule[2] / 2, 0, 'çatı kulesi'));
  m.yazilar = Q.tribunler.map(t => [t.ad, t.nx * (a + 44 + 9), t.nz * (b + 44 + 9), t.nx]);
  if (olay === 'futbol') futbolBagla(m); else stadyumKonser(m);
  return m;
}

const MEKANLAR = {
  kadikoy: { ad: 'Şükrü Saracoğlu Stadı', acik: true, olaylar: { futbol: 'Futbol', konser: 'Konser' }, ilk: { futbol: ['Maraton üst E', 5], konser: ['Spor Toto L', 14] }, ayar: [], kur: (p, olay) => kadikoyKur(olay) },
  stadyum: {
    ad: 'Örnek stadyum', acik: true, olaylar: { futbol: 'Futbol', konser: 'Konser' }, ilk: { futbol: ['211', 6], konser: ['103', 12] },
    ayar: [say('alt', 'Alt kat sıra', 8, 30, 1, 22, ''), say('ust', 'Üst kat sıra', 0, 30, 1, 24, ''), say('mesafe', 'Sahaya mesafe', 4, 20, 1, 8, ' m'), say('egim', 'Tribün dikliği', 70, 130, 5, 100, '%')],
    kur(p, olay) {
      const a = 52.5 + p.mesafe, b = 34 + p.mesafe, r = 14, e = p.egim / 100;
      const alt = canak(a, b, r, 0, 101, 15, { kat: 'Alt tribün', satir: p.alt, derin: .8, h0: 1.2, r1: .3 * e, dr: .006 * e, dudak: .35 });
      const altUst = alt[0].yuk(p.alt - 1), d1 = p.alt * .8 - 3;
      const ust = p.ust ? canak(a, b, r, d1, 201, 16, { kat: 'Üst tribün', satir: p.ust, derin: .8, h0: altUst + 4.6, r1: .46 * e, dr: .004 * e, dudak: .6, cikma: true, kay: 6 }) : [];
      const m = { cins: 'stadyum', canak: { a, b, r, dis: p.ust ? d1 + p.ust * .8 : p.alt * .8, altDis: p.alt * .8, tepe: p.ust ? ust[0].yuk(p.ust - 1) : altUst }, saha: [105, 68] };
      m.bolgeler = alt.concat(ust); m.engeller = [];
      if (olay === 'futbol') futbolBagla(m); else stadyumKonser(m);
      return m;
    }
  },
  arena: {
    ad: 'Kapalı arena', olaylar: { basketbol: 'Basketbol', konser: 'Konser', boks: 'Boks' }, ilk: { basketbol: ['104', 9], konser: ['102', 8], boks: ['203', 2] },
    ayar: [say('alt', 'Alt kat sıra', 6, 24, 1, 16, ''), say('ust', 'Üst kat sıra', 0, 22, 1, 14, ''), say('egim', 'Tribün dikliği', 70, 130, 5, 100, '%')],
    kur(p, olay) {
      const a = 23, b = 14, r = 8, e = p.egim / 100;
      const alt = canak(a, b, r, 0, 101, 11, { kat: 'Alt kat', satir: p.alt, derin: .82, h0: .9, r1: .3 * e, dr: .008 * e, dudak: .35 });
      const altUst = alt[0].yuk(p.alt - 1), d1 = p.alt * .82 - 2;
      const ust = p.ust ? canak(a, b, r, d1, 201, 13, { kat: 'Üst kat', satir: p.ust, derin: .82, h0: altUst + 4, r1: .48 * e, dr: .005 * e, dudak: .6, cikma: true, kay: 4 }) : [];
      const m = { cins: 'arena', canak: { a, b, r, dis: p.ust ? d1 + p.ust * .82 : p.alt * .82, altDis: p.alt * .82, tepe: p.ust ? ust[0].yuk(p.ust - 1) : altUst }, saha: [28, 15] };
      m.bolgeler = alt.concat(ust); m.engeller = [];
      const zemin = (ad, x, z, nx, nz, L, n, tur) => bolge({ ad, kat: 'Zemin', tip: 'duz', x, z, nx, nz, L, satir: n, derin: tur ? .9 : .95, r1: 0, en: tur ? .7 : .58, koridor: .8, tur: tur || 'koltuk' });
      if (olay === 'basketbol') {
        m.hedef = alanHedef(28, 15, .9); m.odak = [0, .5, 0]; m.on = null; m.hedefAd = 'Orta sahaya uzaklık'; m.gorAd = 'Görünen saha';
        m.bolgeler.push(zemin('Saha kenarı', 0, 9.6, 0, 1, 26, 3));
      } else if (olay === 'boks') {
        m.hedef = alanHedef(6.1, 6.1, 2.1); m.odak = [0, 2, 0]; m.on = null; m.hedefAd = 'Ringe uzaklık'; m.gorAd = 'Görünen ring'; m.engeller.push(kutuE(0, .6, 0, 3.4, .6, 3.4, 0, 'ring kenarı'));
        m.bolgeler.push(zemin('Ring D', 5.6, 0, 1, 0, 11, 14), zemin('Ring G', 0, 5.6, 0, 1, 18, 7), zemin('Ring B', -5.6, 0, -1, 0, 11, 14), zemin('Ring K', 0, -5.6, 0, -1, 18, 7));
      } else {
        const s = m.sahne = sahneTanimi(-11.5, 0, 1, 0, 17, 9.5, 1.7, { kule: false, cati: 11, ekran: [6.5, 4.2], asili: true });
        m.bolgeler.push(zemin('Sahne önü', -9, 0, 1, 0, 22, 11, 'ayakta'), zemin('Zemin A', 2.5, -6.2, 1, 0, 11.5, 14), zemin('Zemin B', 2.5, 6.2, 1, 0, 11.5, 14));
        for (const q of alt.concat(ust)) { const [x] = q.nokta(3, .5); if (x < -13) q.kapali = true; }
        m.kabin = [18.6, 0, 1.6, 2.5]; m.engeller.push(kutuE(18.6, .7, 0, 1.4, .7, 2.5, 0, 'ses masası'));
        sahneBagla(m, s);
      }
      return m;
    }
  },
  salon: {
    ad: 'Konser salonu', olaylar: { tiyatro: 'Tiyatro', orkestra: 'Orkestra' }, ilk: { tiyatro: ['Parter orta', 8], orkestra: ['1. balkon orta', 1] },
    ayar: [say('parter', 'Parter sıra', 12, 30, 1, 22, ''), say('balkon', 'Balkon sayısı', 0, 2, 1, 2, ''), say('egim', 'Parter eğimi', 0, 25, 1, 11, ' cm/sıra'), say('sahne', 'Sahne yüksekliği', 60, 150, 5, 100, ' cm')],
    kur(p, olay) {
      const cz = -15, w = 17, s = sahneTanimi(0, 0, 0, 1, w, 11, p.sahne / 100, { cerceve: 8.5 });
      const orta = { satir: p.parter, derin: .95, r1: p.egim / 100, dr: .002, en: .56, koridor: 1.3 };
      const uc = k => [k + ' sol', k + ' orta', k + ' sağ'];
      const m = { cins: 'salon', cz, arka: 19 + p.parter * .95 + 2, duvar: .66, engeller: [], sahne: s };
      m.bolgeler = yelpaze(cz, 19, .54, 3, uc('Parter'), Object.assign({ kat: 'Parter' }, orta));
      const pTop = m.bolgeler[0].yuk(p.parter - 1);
      m.tavan = Math.max(13, pTop + 9);
      const balkon = (n, h, sat, r1) => {
        const r = m.arka - sat * .9;
        m.bolgeler.push(...yelpaze(cz, r, .62, 3, uc(n + '. balkon'), { kat: n + '. balkon', satir: sat, derin: .9, h0: h, r1, dr: .004, en: .54, koridor: 1.1, dudak: .55, cikma: true, kay: n === 1 ? sat * .9 + 2.5 : sat * .9 + 11.5 }));
        m.tavan = Math.max(m.tavan, h + sat * r1 + 5);
      };
      if (p.balkon > 0) balkon(1, pTop + 3.4, 8, .36);
      if (p.balkon > 1) balkon(2, pTop + 3.4 + 4.3, 6, .5);
      if (p.balkon) for (const k of [-1, 1]) for (let i = 0; i < 3; i++) { // localar, yan duvar boyunca
        const f = m.duvar, wx = Math.sin(f) * k, wz = Math.cos(f), nx = Math.cos(f) * k, nz = -Math.sin(f), q = 20.5 + i * 3.8;
        m.bolgeler.push(bolge({ ad: 'Loca ' + (k < 0 ? 'S' : 'D') + (i + 1), kat: 'Localar', tip: 'duz', x: wx * q - nx * 2.1, z: cz + wz * q - nz * 2.1, nx, nz, L: 3.4, satir: 2, derin: .95, h0: 4.4, r1: .25, en: .6, koridor: .5, dudak: .55, cikma: true, kay: 3.5, yan: true }));
      }
      sahneBagla(m, s);
      return m;
    }
  },
  amfi: {
    ad: 'Antik tiyatro', acik: true, olaylar: { konser: 'Konser', tiyatro: 'Tiyatro' }, ilk: { konser: ['Alt 3', 10], tiyatro: ['Üst 2', 4] },
    ayar: [say('alt', 'Alt basamak', 8, 30, 1, 20, ''), say('ust', 'Üst basamak', 0, 26, 1, 18, ''), say('basamak', 'Basamak yüksekliği', 30, 55, 1, 41, ' cm')],
    kur(p, olay) {
      const e = p.basamak / 100, y = PI / 2 + .06, dz = m => m;
      const s = sahneTanimi(0, -3.5, 0, 1, 26, 7, 1.3, { harabe: true });
      const m = { cins: 'amfi', engeller: [], sahne: s };
      const ad = k => [1, 2, 3, 4, 5].map(i => k + ' ' + i);
      m.bolgeler = yelpaze(0, 11.5, y, 5, ad('Alt'), { kat: 'Alt oturma', satir: p.alt, derin: .75, h0: .6, r1: e, en: .55, koridor: .9, tas: true, yan: true });
      const r2 = 11.5 + p.alt * .75 + 2.4, h2 = .6 + (p.alt - 1) * e + 1.7;
      if (p.ust) m.bolgeler.push(...yelpaze(0, r2, y, 5, ad('Üst'), { kat: 'Üst oturma', satir: p.ust, derin: .75, h0: h2, r1: e * 1.04, en: .55, koridor: .9, tas: true, yan: true }));
      m.dis = p.ust ? r2 + p.ust * .75 : 11.5 + p.alt * .75; m.yarim = y; m.tepe = p.ust ? h2 + p.ust * e * 1.04 : h2;
      m.gecit = [11.5 + p.alt * .75, r2, h2 - 1.7];
      sahneBagla(m, s);
      return m;
    }
  },
  festival: {
    ad: 'Festival alanı', acik: true, olaylar: { konser: 'Ana sahne' }, ilk: { konser: ['Genel A', 10] },
    ayar: [say('sahne', 'Sahne yüksekliği', 100, 300, 10, 200, ' cm'), say('en', 'Sahne genişliği', 14, 34, 1, 24, ' m'), say('vip', 'VIP platform', 0, 300, 10, 120, ' cm')],
    kur(p) {
      const s = sahneTanimi(0, 0, 0, 1, p.en, 13, p.sahne / 100, { kule: true, kuleH: 12, cati: 12, ekran: [8, 5] });
      const m = { cins: 'festival', sahne: s, engeller: [] };
      const z = (ad, kat, x, zz, L, n, o) => bolge(Object.assign({ ad, kat, tip: 'duz', x, z: zz, nx: 0, nz: 1, L, satir: n, derin: .95, r1: 0, en: .75, koridor: .8, tur: 'ayakta' }, o));
      m.bolgeler = [
        z('Sahne önü', 'Ayakta', 0, 3, 30, 15, { derin: .85, en: .65 }),
        z('Genel A', 'Ayakta', -17.5, 20, 27, 34), z('Genel B', 'Ayakta', 17.5, 20, 27, 34),
        z('Genel C', 'Ayakta', 0, 56, 64, 24, { derin: 1.3, en: .95 }),
        z('Çim yamaç', 'Oturma', 0, 90, 76, 16, { derin: 1.7, en: 1.5, r1: .24, tur: 'cim' }),
        z('VIP sol', 'VIP', -40, 24, 13, 9, { h0: p.vip / 100, r1: .2, derin: 1, en: .65, tur: 'koltuk', yan: true }),
        z('VIP sağ', 'VIP', 40, 24, 13, 9, { h0: p.vip / 100, r1: .2, derin: 1, en: .65, tur: 'koltuk', yan: true })];
      m.kabin = [0, 38, 3, 2.5];
      m.engeller.push(kutuE(0, 2, 38, 3, 2, 2.5, 0, 'ses-ışık kulesi'), kutuE(-16, 4.5, 54, .7, 4.5, .7, 0, 'gecikme kulesi'), kutuE(16, 4.5, 54, .7, 4.5, .7, 0, 'gecikme kulesi'));
      sahneBagla(m, s);
      return m;
    }
  }
};
function sahneBagla(m, s) {
  m.engeller.push(...sahneEngel(s));
  m.hedef = sahneHedef(s); const [x, z] = s.dun(0, -2);
  m.odak = [x, s.h + 1.4, z]; m.on = [s.fx, s.fz]; m.hedefAd = 'Sahneye uzaklık'; m.gorAd = 'Görünen sahne';
}

// ---- Koltuk listesi ----
function kur(tur, ayar, olay) {
  const M = MEKANLAR[tur], p = {}; for (const a of M.ayar) p[a.k] = ayar && ayar[a.k] != null ? +ayar[a.k] : a.v;
  const m = M.kur(p, olay); m.tur = tur; m.olay = olay;
  const X = [], Y = [], Z = [], NX = [], NZ = [], B = [], S = [], K = []; let k = 0;
  m.bolgeler.forEach((b, bi) => {
    b.bas = X.length; b.satirBas = [];
    for (let i = 0; i < b.satir; i++) {
      const d = (i + .62) * b.derin, [u0, u1] = b.sinir ? b.sinir(d) : [0, 1], L = b.uz(d) * (u1 - u0), n = Math.max(1, Math.floor((L - b.koridor) / b.en));
      b.satirBas.push(X.length);
      for (let j = 0; j < n; j++) {
        k++;
        // Salonun solu, sahneye bakan seyircinin solundan numaralanır
        let u = .5 - (j - (n - 1) / 2) * b.en / L, dd = d;
        if (b.tur !== 'koltuk') { u += (rast(k * 3) - .5) * b.en * .5 / L; dd += (rast(k * 7) - .5) * b.derin * .5; }
        const [x, z, nx, nz] = b.nokta(dd, u0 + (u1 - u0) * u);
        X.push(x); Y.push(b.yuk(i)); Z.push(z); NX.push(nx); NZ.push(nz); B.push(bi); S.push(i); K.push(j);
      }
    }
    b.son = X.length;
    if (b.cikma) { // balkon dudağı alttakilerin ve ilk sıranın görüşünü keser
      const n = Math.max(1, Math.ceil(b.uz(0) / 4));
      for (let i = 0; i < n; i++) {
        const [x, z, nx, nz] = b.nokta(-.1, (i + .5) / n);
        m.engeller.push(kutuE(x, b.h0 + (b.dudak - .9) / 2, z, b.uz(0) / n / 2, (b.dudak + .9) / 2, .1, Math.atan2(nx, nz), 'balkon kenarı'));
      }
    }
  });
  const F = v => Float32Array.from(v);
  m.n = X.length; m.X = F(X); m.Y = F(Y); m.Z = F(Z); m.NX = F(NX); m.NZ = F(NZ);
  m.B = Uint16Array.from(B); m.S = Uint16Array.from(S); m.K = Uint16Array.from(K);
  m.boy = new Float32Array(m.n); for (let i = 0; i < m.n; i++) m.boy[i] = 1.58 + (rast(i + 11) + rast(i * 5 + 3)) * .15;
  return m;
}
// Sıra dizini <-> biletteki sıra numarası
const siraNo = (b, r) => b.tersNo ? b.satir - r : r + 1, siraBul = (b, no) => b.tersNo ? b.satir - no : no - 1;
const satirSay = (b, r) => (r + 1 < b.satir ? b.satirBas[r + 1] : b.son) - b.satirBas[r];
function bul(m, bi, r, j) {
  const b = m.bolgeler[bi]; r = Math.max(0, Math.min(b.satir - 1, r));
  return b.satirBas[r] + Math.max(0, Math.min(satirSay(b, r) - 1, j));
}

// ---- Görüş ----
// Baş tepesi ve göz, 1,75 m'lik kişiye göre; boyla orantılı
const VUCUT = { koltuk: { goz: 1.23, tepe: 1.35, omuz: 1.02 }, ayakta: { goz: 1.64, tepe: 1.75, omuz: 1.43 }, cim: { goz: .78, tepe: .9, omuz: .57 } };
function goz(m, i, boy, kalk) {
  const b = m.bolgeler[m.B[i]], v = VUCUT[kalk ? 'ayakta' : b.tur];
  return [m.X[i] - m.NX[i] * .1, m.Y[i] + v.goz * boy / 1.75, m.Z[i] - m.NZ[i] * .1];
}
function kutuKeser(e, g, h) {
  const ox = g[0] - e.x, oz = g[2] - e.z, dx = h[0] - g[0], dy = h[1] - g[1], dz = h[2] - g[2];
  const o = [ox * e.c - oz * e.s, g[1] - e.y, ox * e.s + oz * e.c], d = [dx * e.c - dz * e.s, dy, dx * e.s + dz * e.c], H = [e.hx, e.hy, e.hz];
  let a = 0, b = 1;
  for (let k = 0; k < 3; k++) {
    if (Math.abs(d[k]) < 1e-9) { if (Math.abs(o[k]) > H[k]) return false; continue; }
    let t1 = (-H[k] - o[k]) / d[k], t2 = (H[k] - o[k]) / d[k]; if (t1 > t2) { const t = t1; t1 = t2; t2 = t; }
    if (t1 > a) a = t1; if (t2 < b) b = t2; if (a > b) return false;
  }
  return true;
}
function kisiKeser(k, g, h) { // k: x, z, tepe, omuz
  const dx = h[0] - g[0], dz = h[2] - g[2], L2 = dx * dx + dz * dz, t = ((k[0] - g[0]) * dx + (k[1] - g[2]) * dz) / L2;
  if (t <= 0 || t >= 1) return false;
  const yan = Math.hypot(g[0] + dx * t - k[0], g[2] + dz * t - k[1]), y = g[1] + (h[1] - g[1]) * t;
  return (yan < .095 && y < k[2]) || (yan < .22 && y < k[3]);
}
// dolu(i): o koltukta biri var mı
function gorus(m, i, sec) {
  sec = sec || {}; const g = goz(m, i, sec.boy || 1.75, sec.kalk), kisi = [];
  if (sec.dolu) for (let j = 0; j < m.n; j++) {
    const dx = m.X[j] - g[0], dz = m.Z[j] - g[2]; if (j === i || dx * dx + dz * dz > 100 || !sec.dolu(j)) continue;
    const v = VUCUT[m.bolgeler[m.B[j]].tur], s = (sec.boyu ? sec.boyu(j) : m.boy[j]) / 1.75;
    kisi.push([m.X[j], m.Z[j], m.Y[j] + v.tepe * s, m.Y[j] + v.omuz * s]);
  }
  let yapi = 0, kala = 0; const neden = {};
  for (const h of m.hedef) {
    const e = m.engeller.find(e => kutuKeser(e, g, h));
    if (e) { yapi++; neden[e.ne] = 1; } else if (kisi.some(k => kisiKeser(k, g, h))) kala++;
  }
  const n = m.hedef.length;
  return Object.assign(olc(m, g), { yapi: yapi / n, kala: kala / n, gorunen: 1 - (yapi + kala) / n, neden: Object.keys(neden), goz: g });
}
function olc(m, g) {
  const dx = g[0] - m.odak[0], dy = g[1] - m.odak[1], dz = g[2] - m.odak[2], yatay = Math.hypot(dx, dz), uzak = Math.hypot(yatay, dy);
  return { uzak, yuksek: g[1], dik: Math.atan2(dy, yatay) * 180 / PI, aci: m.on ? Math.acos(Math.max(-1, Math.min(1, (dx * m.on[0] + dz * m.on[1]) / yatay))) * 180 / PI : null,
    yon: Math.atan2(Math.abs(dz), Math.abs(dx)) * 180 / PI, mm: 1.75 / uzak * 600 };
}
const kis = v => Math.max(0, Math.min(1, v));
// Puan: yakınlık %40, yön %30, yükseklik açısı %30; hepsi görünen oranla çarpılır
function puan(m, o, gorunen) {
  const saha = !m.on, a = saha ? (m.saha[0] > 50 ? 38 : 7) : 9, b = saha ? (m.saha[0] > 50 ? 150 : 65) : 120;
  const yakin = kis(1 - Math.log(o.uzak / a) / Math.log(b / a));
  const yon = saha ? .45 + .55 * kis(o.yon / 70) : kis(1.18 - o.aci / 85);
  const [e0, e1] = saha ? [12, 30] : [2, 22], dik = o.dik < e0 ? kis(.1 + .9 * (o.dik + 2) / (e0 + 2)) : o.dik > e1 ? kis(1 - (o.dik - e1) / 30) : 1;
  return Math.round(100 * gorunen * (.4 * yakin + .3 * yon + .3 * dik));
}
// Haritadaki renkler: yapı engelleri dahil, seyirciler hariç. Yakın koltuklar aynı örneği paylaşır.
function puanla(m) {
  const P = new Uint8Array(m.n), H = m.hedef.filter((_, i) => i % 4 === 0);
  m.bolgeler.forEach(b => {
    if (b.kapali) return;
    for (let r = 0; r < b.satir; r++) {
      const n = satirSay(b, r), s0 = b.satirBas[r];
      for (let j = 0; j < n; j += 5) {
        const i = s0 + Math.min(j + 2, n - 1), g = goz(m, i, 1.75); let v = 0;
        for (const h of H) if (!m.engeller.some(e => kutuKeser(e, g, h))) v++;
        const p = puan(m, olc(m, g), v / H.length);
        for (let q = j; q < Math.min(n, j + 5); q++) P[s0 + q] = p;
      }
    }
  });
  return m.P = P;
}
const api = { MEKANLAR, kur, bul, satirSay, siraNo, siraBul, goz, gorus, puan, puanla, halka, rast, VUCUT, kutuKeser, kisiKeser };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else kok.Mekan = api;
})(this);
