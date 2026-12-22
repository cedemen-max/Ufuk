# Koltuktan bakış

Stadyum, kapalı arena, konser salonu, antik tiyatro ve festival alanında seçilen koltuktan görünen manzarayı 3B çizer. Kurulum gerekmez: `index.html` dosyasını aç.

- `mekan.js`: mekan ölçüleri, koltuklar, görüş ve puan hesabı (3B motordan bağımsız)
- `sahne.js`: tribün, sahne, seyirci ve ışıkların 3B kurulumu
- `uygulama.js`: arayüz, kamera, oturma planı, karşılaştırma
- `test.js`: `node koltuk/test.js`

Yeni mekan eklemek için `mekan.js` içindeki `MEKANLAR` listesine ölçülerini, `sahne.js` içindeki kabuk listesine binasını ekle. Mekanlar tipik ölçülerle çizilmiş örneklerdir, gerçek bir mekanın planı değildir.

3B motor: [three.js](https://threejs.org) r160 (MIT, `three.LICENSE.txt`).
