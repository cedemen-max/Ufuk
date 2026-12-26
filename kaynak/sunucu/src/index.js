/* CinAir uçak ara sunucusu (Cloudflare Worker).
   Oyun sayfası adsb.lol'u doğrudan okuyamaz (CORS izni yok); bu program sorar, yanıtı sadeleştirip oyuna verir.
   adsb.fi Cloudflare'den gelen isteği reddeder (403), bu yüzden adsb.lol (ODbL, atıf). Hakkı anahtarsız adres başına günde 500, ücretsiz anahtarla 1000 (gizli LOL_ANAHTAR). Bütün oyuncuların isteği tek kapıdan (Kapi) geçer; sınır orada tutulur.
   Yalnız oyunun sitesine ve yalnız iki tür soruya yanıt verir. Hiçbir şey kaydetmez, anahtarı depoda değil, Cloudflare gizli değişkenindedir. */
import { DurableObject } from 'cloudflare:workers';

const SITE = ['https://cedemen-max.github.io'], ARALIK = 1100, SAKLA = 2500, BEKLE = 4;
const ALAN = ['hex', 'flight', 'r', 't', 'alt_baro', 'alt_geom', 'gs', 'track', 'baro_rate', 'lat', 'lon', 'seen_pos'];

/* oyunun yolu → adsb.lol yolu; tanınmayan yol null */
export function cevir(yol) {
  let m = /^\/v1\/hex\/([0-9a-f]{6})$/i.exec(yol); if (m) return '/v2/hex/' + m[1].toLowerCase();
  m = /^\/v1\/point\/(-?\d{1,2}(?:\.\d{1,2})?)\/(-?\d{1,3}(?:\.\d{1,2})?)\/(\d{1,3})$/.exec(yol);
  if (!m || Math.abs(+m[1]) > 90 || Math.abs(+m[2]) > 180 || +m[3] < 1 || +m[3] > 100) return null;
  return `/v2/point/${+m[1]}/${+m[2]}/${+m[3]}`;
}

export class Kapi extends DurableObject {
  son = 0; dur = 0; sirada = 0; bellek = new Map();
  async iste(yol) {
    const n = Date.now(); for (const [k, v] of this.bellek) if (v.t && n - v.t > SAKLA) this.bellek.delete(k);
    let e = this.bellek.get(yol);
    if (!e) {
      if (n < this.dur) return { kod: 503, bekle: Math.ceil((this.dur - n) / 1e3) };
      if (this.sirada >= BEKLE) return { kod: 429, bekle: 3 };
      e = { t: 0 }; this.bellek.set(yol, e); e.is = this.sor(yol).then(s => { e.t = Date.now(); return s; }, () => { this.bellek.delete(yol); return { kod: 502, bekle: 5 }; });
    }
    const s = await e.is; return s.ac ? { ac: s.ac, kalan: s.kalan, yas: Math.max(0, Date.now() - s.an) } : s;
  }
  async sor(yol) {
    this.sirada++; try {
      const n = Date.now(), sira = Math.max(n, this.son + ARALIK); this.son = sira; if (sira > n) await new Promise(r => setTimeout(r, sira - n));
      const r = await fetch((this.env.KAYNAK || 'https://api.adsb.lol') + yol, { headers: { 'User-Agent': 'ucak-ara-sunucu/1.0', Accept: 'application/json', ...(this.env.LOL_ANAHTAR ? { 'x-api-key': this.env.LOL_ANAHTAR } : {}) }, signal: AbortSignal.timeout(6000) });
      if (r.status === 429 || r.status === 403) { this.dur = Date.now() + Math.min(600, Math.max(30, +r.headers.get('retry-after') || 0)) * 1e3; return { kod: 503, bekle: Math.ceil((this.dur - Date.now()) / 1e3), kaynak: r.status + ' kalan ' + r.headers.get('x-ratelimit-remaining') + ' sifirlanma ' + r.headers.get('x-ratelimit-reset') + ' ' + (await r.text()).slice(0, 160) }; }
      if (!r.ok) return { kod: 502, bekle: 5, kaynak: String(r.status) };
      const j = await r.json(); return { an: Date.now(), kalan: r.headers.get('x-ratelimit-remaining'), ac: (j.ac || []).slice(0, 400).map(a => Object.fromEntries(ALAN.filter(k => a[k] !== undefined).map(k => [k, a[k]]))) };
    } finally { this.sirada--; }
  }
}

export default {
  async fetch(istek, env) {
    const site = istek.headers.get('Origin'), u = new URL(istek.url);
    if (u.pathname === '/') return new Response('CinAir ara sunucusu çalışıyor. Uçak verisi: adsb.lol (ODbL)', { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
    if (!SITE.includes(site)) return new Response('Yalnız CinAir için', { status: 403 });
    const b = { 'Access-Control-Allow-Origin': site, 'Access-Control-Expose-Headers': 'Retry-After', Vary: 'Origin', 'Cache-Control': 'no-store', 'Content-Type': 'application/json' };
    const yol = istek.method === 'GET' ? cevir(u.pathname) : null; if (!yol) return new Response('{}', { status: 400, headers: b });
    const s = await env.KAPI.get(env.KAPI.idFromName('tek'), { locationHint: 'weur' }).iste(yol);
    return s.ac ? new Response(JSON.stringify(s), { headers: b }) : new Response(JSON.stringify({ kaynak: s.kaynak }), { status: s.kod, headers: { ...b, 'Retry-After': String(s.bekle) } });
  }
};
