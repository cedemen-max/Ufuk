# CinAir uçak ara sunucusu

Oyundaki canlı uçakların yerini [adsb.lol](https://adsb.lol)'dan alıp oyuna ileten küçük program. Cloudflare'in ücretsiz hesabında çalışır. Yalnız CinAir sitesine yanıt verir, kayıt tutmaz, anahtarı yalnız Cloudflare'de gizli değişkende durur.

Adresi `https://ufuk.edemen-claude.workers.dev`. Ayarı depo kökündeki `wrangler.jsonc`'dir. Cloudflare bu depoyu izler: `main` dalına her gönderimde program kendiliğinden yenilenir.
