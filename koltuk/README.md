# Koltuktan bakış

Stadyum, kapalı arena, konser salonu, antik tiyatro ve festival alanında seçilen koltuktan görünen manzarayı 3B çizer. Kurulum gerekmez: `index.html` dosyasını aç.

- `mekan.js`: mekan ölçüleri, koltuklar, görüş ve puan hesabı (3B motordan bağımsız)
- `sahne.js`: tribün, sahne, seyirci ve ışıkların 3B kurulumu
- `uygulama.js`: arayüz, kamera, oturma planı, karşılaştırma
- `test.js`: `node koltuk/test.js`

Yeni mekan eklemek için `mekan.js` içindeki `MEKANLAR` listesine ölçülerini, `sahne.js` içindeki kabuk listesine binasını ekle. Şükrü Saracoğlu dışındaki mekanlar tipik ölçülerle çizilmiş örneklerdir.

## Şükrü Saracoğlu Stadı

Kaynaklı bilgiler:

- Tribün yönleri, 68 blok, harflerin saat yönünde ilerlemesi, misafir blokları (Kuzey F, G, H, N, O, P), altta 23 (23. sıra saha kenarı) ve üstte 29 sıra, 47.911 koltuk: [tribunplan.com](https://tribunplan.com/fenerbahce/) (Kasım 2026). Site, kale arkası blok yerlerinin ve sıra sayılarının yayımlanmış bir plana dayanmadığını belirtir.
- Saha 105 × 68 m; çatı çerçevesi yaklaşık 156 × 123 m, 12 m yüksek, yaklaşık 100 m² tabanlı dört köşe kulesinde: arama sonuçlarından (Vikipedi, StadiumDB, xtratime forumu).

Tahminler: saha kenarına 7 m mesafe, basamak yükseklikleri, çatının yerden yüksekliği, koltuk ve cephe renkleri, loca bandı, skor ekranlarının yeri, konserde sahnenin Kuzey önünde olması. Model yaklaşık 46.300 koltuk verir; fark köşelerdedir. Açıklanan 64.000 kişilik genişletme modele dahil değildir. Ölçüler `mekan.js` içindeki `KADIKOY` nesnesindedir.

3B motor: [three.js](https://threejs.org) r160 (MIT, `three.LICENSE.txt`).
