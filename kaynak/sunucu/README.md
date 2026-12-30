# CinAir uçak ara sunucusu

Oyundaki canlı uçakların yerini [adsb.lol](https://adsb.lol)'dan alıp oyuna ileten küçük program. Cloudflare'in ücretsiz hesabında çalışır. Yalnız CinAir sitesine yanıt verir, kayıt tutmaz, anahtarı yalnız Cloudflare'de gizli değişkende durur.

Adresi `https://ufuk.edemen-claude.workers.dev`. Ayarı depo kökündeki `wrangler.jsonc`'dir. Cloudflare bu depoyu izler: `main` dalına her gönderimde program kendiliğinden yenilenir.

Hollanda'nın canlı tren, metro ve tramvay saatlerini de [OpenOV](https://gtfs.openov.nl)'dan (CC0) alıp küçülterek verir: `/v1/ray/nl` (`src/ray.js`). Kaynağa dakikada en çok bir kez sorar. Hangi hatların raylı olduğu `src/ray.json`'dadır; `kaynak/araclar/ray/yaz.py` üretir.
