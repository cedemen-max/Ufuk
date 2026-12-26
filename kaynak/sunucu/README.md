# CinAir uçak ara sunucusu

Oyundaki canlı uçakların yerini [adsb.fi](https://adsb.fi)'den alıp oyuna ileten küçük program. Cloudflare'in ücretsiz hesabında çalışır. Yalnız CinAir sitesine yanıt verir, kayıt tutmaz, gizli anahtar içermez.

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/cedemen-max/Ufuk/tree/main/kaynak/sunucu)

Kurulunca çıkan `https://cinair-ucak.<hesap>.workers.dev` adresi `kaynak/src/radar.js` içindeki `ARA` sabitine yazılır.
