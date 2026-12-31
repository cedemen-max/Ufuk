/* CinAir uçak ara sunucusu (Cloudflare Worker).
   Oyun sayfası adsb.lol'u doğrudan okuyamaz (CORS izni yok); bu program sorar, yanıtı sadeleştirip oyuna verir.
   adsb.fi Cloudflare'den gelen isteği reddeder (403), bu yüzden adsb.lol (ODbL, atıf). Ücretsiz anahtarın (gizli LOL_ANAHTAR) hakkı 30 saniyede 20, dakikada 120, saatte 300, günde 1000 istektir; sınırı sık aşan anahtar iptal edilir.
   Bütün oyuncuların isteği tek kapıdan (Kapi) geçer; sayaç orada, payla birlikte tutulur ve hak bitince kaynağa sorulmaz.
   Yalnız oyunun sitesine ve yalnız dört tür soruya (bölge, tek uçak, uçuş kodu, Hollanda'nın trenleri) yanıt verir. Hiçbir şey kaydetmez, anahtarı depoda değil, Cloudflare gizli değişkenindedir. */
import { DurableObject } from 'cloudflare:workers';
import { RayKutu } from './ray.js';

const SITE = ['https://cedemen-max.github.io'], ARALIK = 1700, SAKLA = 2500, BEKLE = 4, GUN = 950, SAAT = 285;
const ALAN = ['hex', 'flight', 'r', 't', 'alt_baro', 'alt_geom', 'gs', 'track', 'true_heading', 'baro_rate', 'lat', 'lon', 'seen_pos', 'nav_qnh'];

/* oyunun yolu → adsb.lol yolu; tanınmayan yol null */
export function cevir(yol) {
  let m = /^\/v1\/hex\/([0-9a-f]{6})$/i.exec(yol); if (m) return '/v2/hex/' + m[1].toLowerCase();
  m = /^\/v1\/callsign\/([A-Z]{3}\d[A-Z0-9]{0,4})$/.exec(yol); if (m) return '/v2/callsign/' + m[1];
  m = /^\/v1\/point\/(-?\d{1,2}(?:\.\d{1,2})?)\/(-?\d{1,3}(?:\.\d{1,2})?)\/(\d{1,3})$/.exec(yol);
  if (!m || Math.abs(+m[1]) > 90 || Math.abs(+m[2]) > 180 || +m[3] < 1 || +m[3] > 250) return null;
  return `/v2/point/${+m[1]}/${+m[2]}/${+m[3]}`;
}

export class Kapi extends DurableObject {
  son = 0; dur = 0; sirada = 0; bellek = new Map();
  say = { g: 0, gn: 0, s: 0, sn: 0 };
  constructor(c, env) { super(c, env); c.blockConcurrencyWhile(async () => { this.say = await c.storage.get('say') || this.say; }); }
  /* bu saatte ve bugün (UTC) kalan istek; yuva: hakkın yenileneceği an */
  hak() { const n = Date.now(), g = Math.floor(n / 864e5), s = Math.floor(n / 36e5), y = this.say; if (y.g !== g) { y.g = g; y.gn = 0; } if (y.s !== s) { y.s = s; y.sn = 0; } const gk = GUN - y.gn, sk = SAAT - y.sn; return { gk, sk, yuva: gk <= 0 ? (g + 1) * 864e5 : sk <= 0 ? (s + 1) * 36e5 : 0 }; }
  /* canlı trenler: 'ray' adlı ayrı nesnede çalışır, uçakların hakkına dokunmaz */
  async ray() { return (this.rk ||= new RayKutu(this.env.RAY_KAYNAK, this.ctx.storage)).iste(); }
  async iste(yol) {
    const n = Date.now(); for (const [k, v] of this.bellek) if (v.t && n - v.t > SAKLA) this.bellek.delete(k);
    let e = this.bellek.get(yol);
    if (!e) {
      if (n < this.dur) return { kod: 503, bekle: Math.ceil((this.dur - n) / 1e3) };
      const h = this.hak(); if (h.yuva) return { kod: 503, bekle: Math.ceil((h.yuva - n) / 1e3), kaynak: 'hak' };
      if (this.sirada >= BEKLE) return { kod: 429, bekle: 3 };
      e = { t: 0 }; this.bellek.set(yol, e); e.is = this.sor(yol).then(s => { e.t = Date.now(); return s; }, () => { this.bellek.delete(yol); return { kod: 502, bekle: 5 }; });
    }
    const s = await e.is; return s.ac ? { ac: s.ac, kalan: this.hak().gk, saat: this.hak().sk, yas: Math.max(0, Date.now() - s.an) } : s;
  }
  async sor(yol) {
    this.sirada++; try {
      const n = Date.now(), sira = Math.max(n, this.son + ARALIK); this.son = sira; if (sira > n) await new Promise(r => setTimeout(r, sira - n));
      this.hak(); this.say.gn++; this.say.sn++; this.ctx.storage.put('say', this.say);
      const r = await fetch((this.env.KAYNAK || 'https://api.adsb.lol') + yol, { headers: { 'User-Agent': 'ucak-ara-sunucu/1.0', Accept: 'application/json', ...(this.env.LOL_ANAHTAR ? { 'x-api-key': this.env.LOL_ANAHTAR } : {}) }, signal: AbortSignal.timeout(6000) });
      if (r.status === 429 || r.status === 403) { this.dur = Date.now() + Math.min(600, Math.max(60, +r.headers.get('retry-after') || 0)) * 1e3; return { kod: 503, bekle: Math.ceil((this.dur - Date.now()) / 1e3), kaynak: r.status + ' kalan ' + r.headers.get('x-ratelimit-remaining') + ' sifirlanma ' + r.headers.get('x-ratelimit-reset') + ' ' + (await r.text()).slice(0, 160) }; }
      if (!r.ok) return { kod: 502, bekle: 5, kaynak: String(r.status) };
      const j = await r.json(); return { an: Date.now(), ac: (j.ac || []).slice(0, 400).map(a => Object.fromEntries(ALAN.filter(k => a[k] !== undefined).map(k => [k, a[k]]))) };
    } finally { this.sirada--; }
  }
}

export default {
  async fetch(istek, env) {
    const site = istek.headers.get('Origin'), u = new URL(istek.url);
    if (u.pathname === '/') return new Response('CinAir ara sunucusu çalışıyor. Uçak verisi: adsb.lol (ODbL). Tren verisi: OpenOV (CC0)', { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
    if (!SITE.includes(site)) return new Response('Yalnız CinAir için', { status: 403 });
    const b = { 'Access-Control-Allow-Origin': site, 'Access-Control-Expose-Headers': 'Retry-After', Vary: 'Origin', 'Cache-Control': 'no-store', 'Content-Type': 'application/json' };
    if (istek.method === 'GET' && u.pathname === '/v1/ray/nl') { const s = await env.KAPI.get(env.KAPI.idFromName('ray'), { locationHint: 'weur' }).ray(); return typeof s === 'string' ? new Response(s, { headers: b }) : new Response(JSON.stringify(s), { status: 503, headers: { ...b, 'Retry-After': String(s.bekle || 120) } }); }
    const yol = istek.method === 'GET' ? cevir(u.pathname) : null; if (!yol) return new Response('{}', { status: 400, headers: b });
    const s = await env.KAPI.get(env.KAPI.idFromName('tek'), { locationHint: 'weur' }).iste(yol);
    return s.ac ? new Response(JSON.stringify(s), { headers: b }) : new Response(JSON.stringify({ kaynak: s.kaynak }), { status: s.kod, headers: { ...b, 'Retry-After': String(s.bekle) } });
  }
};
