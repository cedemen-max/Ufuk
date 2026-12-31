/* Hollanda'nın canlı tren, metro ve tramvay saatleri. Kaynak OpenOV (gtfs.openov.nl, CC0); tarayıcıdan okunamaz (CORS izni yok) ve dosyalar büyüktür (iki GTFS-RT dosyası, ≈7 MB).
   Burada yalnız raylı seferlerden şu an yolda olan ya da bir saat içinde kalkacak olanlar ayıklanır. Kaynak dosyayı dakikada bir yeniler, daha sık sorulmaz. */
import HAT from './ray.json';
const Y = new TextDecoder();
class Oku {                                         // en küçük protobuf okuyucu
  constructor(b, o = 0, s = b.length) { this.b = b; this.o = o; this.s = s; }
  v() { let r = 0, m = 1, c; do { c = this.b[this.o++]; r += (c & 127) * m; m *= 128; } while (c & 128 && m < 2 ** 63); return r; }
  *alan() { while (this.o < this.s) { const k = this.v(), t = k & 7, n = Math.floor(k / 8); if (t === 0) yield [n, this.v()]; else if (t === 2) { const l = this.v(), a = this.o; this.o += l; yield [n, a, a + l]; } else if (t === 5) { this.o += 4; } else if (t === 1) { this.o += 8; } else throw new Error('protobuf'); } }
  alt(a, z) { return new Oku(this.b, a, z); }
  yazi(a, z) { return Y.decode(this.b.subarray(a, z)); }
}
/* {delay:1, time:2} → [zaman, gecikme]. Eksi gecikme 10 baytlık sayıdır, yalnız alt 32 biti okunur */
function saat(o, a, z) { const q = o.alt(a, z); let t = 0, g = 0; while (q.o < q.s) { const k = q.v(); if (k === 8) { let c, s = 0; g = 0; do { c = q.b[q.o++]; if (s < 35) g |= (c & 127) << s; s += 7; } while (c & 128); } else { const v = q.v(); if (k === 16) t = v; } } return [t, g]; }
/* bir dosyadaki seferler. hepsi: tren dosyası (yoksa yalnız HAT'taki hatlar) */
export function ayikla(b, simdi, hepsi, HATLAR = HAT) {
  const L = [], u = new Oku(b); let an = 0; const izin = new Set(); for (const op in HATLAR) for (const h of HATLAR[op]) izin.add(op + ':' + h);
  for (const [n, a, z] of u.alan()) {
    if (n === 1) { for (const [m, v] of u.alt(a, z).alan()) if (m === 3) an = v; continue; } if (n !== 2) continue;
    let id = '', ta = 0, tz = 0; const e = u.alt(a, z); for (const [m, x, y] of e.alan()) { if (m === 1) { id = u.yazi(x, y); if (!hepsi) { const p = id.split(':'); if (!izin.has(p[1] + ':' + p[2])) { ta = 0; tz = 0; break; } } } else if (m === 3) { ta = x; tz = y; } } if (!tz) continue;
    let sefer = '', rota = 0, hal = 0, no = '', yon = ''; const D = [];
    for (const [m, x, y] of u.alt(ta, tz).alan()) {
      if (m === 1) for (const [k, p, q] of u.alt(x, y).alan()) { if (k === 1) sefer = u.yazi(p, q); else if (k === 4) hal = p; else if (k === 5) rota = +u.yazi(p, q); else if (k === 1003) for (const [j, c, d] of u.alt(p, q).alan()) if (j === 2) no = u.yazi(c, d); }
      else if (m === 2) { let s = 0, g = 0, k = 0, at = 0, gc = 0, py = '', dy = ''; for (const [j, c, d] of u.alt(x, y).alan()) { if (j === 2) [g, gc] = saat(u, c, d); else if (j === 3) [k, gc] = saat(u, c, d); else if (j === 4) s = +u.yazi(c, d); else if (j === 5) at = c; else if (j === 1003) for (const [i, f, h] of u.alt(c, d).alan()) { if (i === 2) py = u.yazi(f, h); else if (i === 3) dy = u.yazi(f, h); } } if (at !== 1 && s && (g || k)) D.push([s, g || k, k || g, dy || py, gc]); }
      else if (m === 1003) for (const [k, p, q] of u.alt(x, y).alan()) if (k === 1) yon = u.yazi(p, q);
    }
    if (hal === 3 || D.length < 2) continue; for (let i = 1; i < D.length; i++) { if (D[i][1] < D[i - 1][2]) D[i][1] = D[i - 1][2]; if (D[i][2] < D[i][1]) D[i][2] = D[i][1]; }
    const t0 = D[0][2], t1 = D[D.length - 1][1]; if (t1 < simdi - 90 || t0 > simdi + 3600 || t1 - t0 > 86400) continue;
    let t = t0; const S = []; D.forEach(([s, g, k, p], i) => { S.push(s, i ? g - t : 0, k - g); t = k; if (!i) S[2] = 0; }); const pr = D.map(d => d[3]), gc = (D.find(d => d[2] >= simdi) || D[D.length - 1])[4]; L.push([sefer || id, rota, hepsi ? no : id.split(':').slice(1, 3).join(':') + (no ? ':' + no : ''), yon, t0, S, gc, ...(pr.some(p => p) ? [pr] : [])]);
  }
  return { an, L };
}
/* tek kapı nesnesinde çalışır: her dosyayı dakikada en çok bir kez alır, bütün oyunculara aynı yanıtı verir.
   Nesne 10 saniye boş kalınca bellekten silinir; bu yüzden son saatler, son sorma anı ve bekleme kalıcı saklanır. Yoksa her uyanışta yeniden sorulur ve kaynak 429 verir. */
const DOSYA = [['trainUpdates', true], ['tripUpdates', false]], ARA = 60e3, ESKI = 10 * 60e3;
export class RayKutu {
  e = null; ist = null; hz = ''; hzt = 0;
  constructor(kok, depo) { this.kok = kok || 'https://gtfs.openov.nl/gtfs-rt/'; this.depo = depo; }
  async ac() { if (this.e) return; const e = {}; for (const [ad] of DOSYA) e[ad] = await this.depo?.get('ray:' + ad) || { son: 0, dur: 0, t: 0, an: 0, L: null, lm: '', hata: '' }; this.e ||= e; }
  yaz(ad) { return this.depo?.put('ray:' + ad, this.e[ad]); }
  async al(ad, hepsi) {
    const q = this.e[ad]; q.son = Date.now(); await this.yaz(ad);
    try {
      const r = await fetch(this.kok + ad + '.pb', { headers: { 'User-Agent': 'ray-ara-sunucu/1.0', 'Accept-Encoding': 'gzip', ...(q.lm ? { 'If-Modified-Since': q.lm } : {}) }, signal: AbortSignal.timeout(15000) });
      if (r.status !== 304) {
        if (!r.ok) { const b = +r.headers.get('retry-after') || 0; await r.body?.cancel(); q.dur = Date.now() + Math.min(3600, Math.max(120, b)) * 1e3; throw new Error(String(r.status)); }
        const lm = r.headers.get('last-modified') || '', s = ayikla(new Uint8Array(await r.arrayBuffer()), Date.now() / 1e3, hepsi); q.lm = lm; q.L = s.L; q.an = s.an;
      }
      q.t = Date.now(); q.hata = '';
    } catch (h) { q.hata = String(h?.message || h).slice(0, 80); }
    await this.yaz(ad);
  }
  async iste() {
    await this.ac(); const n = Date.now(), gerek = DOSYA.filter(([ad]) => n - this.e[ad].son >= ARA && n >= this.e[ad].dur);
    if (gerek.length || this.ist) { this.ist ||= Promise.all(gerek.map(([ad, h]) => this.al(ad, h))).finally(() => { this.ist = null; this.hz = ''; }); await this.ist; }
    const [T, M] = DOSYA.map(([ad]) => this.e[ad]), taze = q => q.L && Date.now() - q.t < ESKI, hata = [T, M].map(q => q.hata).filter(Boolean).join(',');
    if (!taze(T) && !taze(M)) return { hata, bekle: Math.max(5, Math.ceil((Math.min(...[T, M].map(q => Math.max(q.dur, q.son + ARA))) - Date.now()) / 1e3)) };
    if (n - this.hzt > ARA) this.hz = ''; if (!this.hz) this.hzt = n; return this.hz ||= JSON.stringify({ an: Math.max(taze(T) ? T.an : 0, taze(M) ? M.an : 0), T: taze(T) ? T.L : [], M: taze(M) ? M.L : [], ...(hata ? { hata } : {}) });
  }
}
