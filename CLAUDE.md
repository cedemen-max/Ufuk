# CinAir – teknik devir belgesi (Claude Code için)

Bu belge, CinAir uçuş uygulamasını claude.ai sohbetlerinden Claude Code'a taşımak için yazıldı. Projenin ne olduğunu, nasıl derlenip yayınlandığını, kodun nerede ne yaptığını, bilinen tuzakları ve kuralları anlatır. Bir değişikliğe başlamadan önce bu belgeyi baştan sona oku.

## 1. Proje özeti

- **Ne:** Tarayıcıda çalışan bir dünya uçuş oyunu. Dünyadaki bütün havaalanları arasında 13 farklı uçak tipiyle uçuluyor. Altta bulutsuz, güncel uydu görüntüsü ve gerçek arazi var.
- **Ad:** CinAir. Eski adı "Ufuk"; depo ve klasör adları bu yüzden "Ufuk". Logo: çınar yaprağı (logo 1).
- **Canlı site:** https://cedemen-max.github.io/Ufuk/ (büyük U). GitHub Pages, `main` dalının kökünden yayınlanıyor.
- **Depo:** `cedemen-max/Ufuk` (herkese açık).
- **Hedef cihazlar:** Oyun asıl olarak iPhone'da (Safari) oynanıyor; yakında bilgisayardaki tarayıcılarda da (klavye ve fare) oynanacak. iPad ikinci planda. Proje sahibi yazılımcı değil; açıklamalar sade olmalı.
- **Ayrıca:** claude.ai üzerinde paylaşılmış bir "CinAir Dünya Uçuşu" sayfası var. Bu sayfa yalnızca claude.ai sohbetlerinden güncellenebiliyor. Claude Code bu sayfayı değiştiremez, sadece GitHub'daki siteyi günceller (bkz. §9).

## 2. Kullanıcıyla çalışma kuralları

- **Dil:** Kullanıcıyla Türkçe konuş. Yanıtların kısa olsun; çoğunlukla telefondan okunuyor. Sonuçta ne değiştiğini sade bir dille anlat, teknik ayrıntıya girme.
- **Dürüstlük:** Testler gerçek cihazda değil, başsız (headless) Chromium'da yapılıyor. Bunu her yanıtta açıkça söyle: "Gerçek bir iPhone'da deneyemedim." Kullanıcı ekran görüntüsüyle sorun bildirir.
- **Cihaz önceliği:** Önce iPhone (Safari), sonra bilgisayar. Her değişiklikte bellek ve hız düşünülmeli. iOS'ta bellek taşınca Safari sayfayı kapatıp "birçok kez sorun oluştu" der; bu iPad'de yaşandı, telefonun sınırı daha da sıkı (bkz. §7.1). Dokunmatik ve görünüm denemelerini iPhone boyutunda (ör. 390×844, piksel oranı 3) yap; masaüstünde klavye ve fareyle de dene.
- **Özgün tasarım kuralı (çok önemli):**
  - Kokpitler, paneller, panel yazıları, havayolu boyaları ve logolar CinAir'in kendi tasarımıdır.
  - Kullanıcının gönderdiği gerçek kokpit veya uygulama fotoğrafları yalnızca genel ilham içindir.
  - Gerçek panel çizimlerini, birebir düzenleri, üretici adlarını veya logolarını, havayolu markalarını kopyalama.
  - Yanıtta bunu baştan belirt: "kokpit bizim kendi tasarımımız".
- **Lisanslar:**
  - Uçak dış modelleri GPLv2'dir (FlightGear ve Flightradar24 kaynaklı). `u/KAYNAK.md` ve `u/LICENSE-GPL2.txt` korunmalı.
  - Harita kaynaklarının atıfları ekranda görünür. Atıf satırlarını silme.
- **Gizli bilgi:**
  - Depoya parola, token veya API anahtarı koyma.
  - Oyuncunun girdiği Google veya Cesium anahtarı yalnızca tarayıcıda kalır (localStorage `ufuk.tok`).
- **Yayın:**
  - Kullanıcı bir geliştirme isteyince kodu değiştir, testleri çalıştır ve siteyi yayınla (`kaynak/dagit.sh`). Kullanıcı bu akışa alışık.
  - Deneme sayfası açarsan (`deneme/` gibi) iş bitince sil.
  - Büyük ve geri dönüşü zor değişikliklerden önce sor.

## 3. Depo yapısı

```
/ (depo kökü = GitHub Pages sitesi)
├─ index.html              ← DERLEME ÇIKTISI (elle düzenleme! kaynak/src'den üretilir)
├─ manifest.webmanifest, ikon-*.png
├─ wrangler.jsonc          ← ara sunucunun Cloudflare ayarı (kökte kalmalı, §7.23)
├─ u/                      ← uçak modelleri (<id>.glb), kokpitler (k_<id>.glb), yolcu kabinleri (i_<id>.glb), uzay istasyonu (iss.glb), gemiler (gemiler.bin, g_<id>.bin), ünlü yapılar (y_<id>.bin), Hollanda'nın rayları (ray.bin), trenler ve vagon içleri (tren.bin, tren_ic.bin), rehberin yer listesi (rehber.json), KAYNAK.md, lisans
├─ README.md               ← kullanıcıya yönelik kısa tanıtım (Türkçe)
├─ CLAUDE.md               ← bu belge
└─ kaynak/
   ├─ build.py             ← tek HTML'e birleştirici
   ├─ yap.sh               ← derle (site + Claude sayfası)
   ├─ dagit.sh             ← derle + commit + push + Pages'i bekle
   ├─ package.json         ← cesium 1.147.0, yazı tipleri, gltf-transform, terser
   ├─ requirements.txt     ← playwright, pillow, numpy (+ bpy notu)
   ├─ src/                 ← BÜTÜN UYGULAMA KODU (aşağıda §6)
   ├─ veri/                ← air.b64 (havaalanları), geoid.b64, earth4k/2k.jpg, bm.jpg, airports.csv, runways.csv, waterNormalsSmall.jpg
   ├─ modeller/            ← ucak_meta.json (uçak ölçüleri/kamera), kokpit/k_<id>.json (kokpit meta), kabin/i_<id>.json (kabin meta)
   ├─ araclar/kabin/       ← Blender yolcu kabini üreticisi (kabin.py, kabin_paket.py, bak.py)
   ├─ araclar/kokpit/      ← Blender kokpit üreticisi (k3d_*.py, k3d_paket.sh, glb2json.py, olc_teker.py)
   ├─ araclar/gemi/        ← Blender gemi modeli üreticisi (gemi.py, §7.39)
   ├─ araclar/yapi/        ← Blender ünlü yapı üreticisi (yapi.py, iz.json, §7.40)
   ├─ araclar/ray/         ← ray ağı ve durak listesi üreticisi (ag.py, yaz.py, §7.42)
   ├─ araclar/tren/        ← Blender tren, vagon içi ve istasyon modelleri (tren.py, §7.42)
   ├─ araclar/rehber/      ← pencere rehberinin yer listesi üreticisi (yaz.py, irmak.txt)
   ├─ araclar/gokyuzu/     ← yıldız verisi üreticisi (yaz.py → veri/gok.json)
   ├─ araclar/ucak/        ← uçak dış modeli üreticisi (FlightGear/FR24 → GLB)
   ├─ sunucu/              ← uçak verisi ara sunucusu (Cloudflare Worker, §7.23)
   ├─ test/                ← Playwright test düzeneği (harness.py, mock.js) ve testler
   └─ cikti/               ← (git'e girmez) web derlemesi, işçi kodu
```

## 4. Kurulum

```bash
cd kaynak
npm ci || npm install               # cesium 1.147.0 (testlerde yerel), yazı tipleri, gltf-transform, terser
pip install -r requirements.txt
python3 -m playwright install chromium   # /usr/bin/google-chrome varsa onu kullanır
```

- **Test tarayıcısı:**
  - Testler Chromium'u SwiftShader (yazılım WebGL) ile açar.
  - Sahte bir HTTPS sunucusu harita karolarını, yazı tiplerini ve Cesium'u yerelden verir; internet gerekmez.
  - Sertifika ilk çalıştırmada `test/cert/` altında `openssl` ile kendiliğinden üretilir.
- **Kokpit üretimi (isteğe bağlı):**
  - Python 3.11 gerekir: `python3.11 -m venv .bvenv && .bvenv/bin/pip install bpy==4.2.0 opencv-python-headless pillow numpy`
  - Blender'ın kendisi gerekmez; `bpy` paketi yeter.

## 5. Derleme ve yayın

```bash
bash kaynak/yap.sh                       # index.html (site) + kaynak/cikti/web/index.html (Claude sayfası)
bash kaynak/dagit.sh "kısa açıklama"     # derler, commit, push; gh varsa Pages bitince "canli" yazar
```

- `build.py`, `src/index.src.html` içindeki yer tutucuları doldurur:

  | Yer tutucu | İçine giren |
  |---|---|
  | `/*AIR*/` | havaalanları |
  | `/*GEO*/` | geoid |
  | `/*EARTH*/` | gömülü dünya görüntüsü |
  | `/*CFG*/`, `/*LIVE*/` | ayar, canlı veri |
  | `/*PLANES*/` | uçak tanımları |
  | `/*LOGO*/` | logolar + uçak kartı küçük resimleri |
  | `/*BOYA*/` | boya.js + `modeller/ucak_meta.json` |
  | `/*MVT*/`, `/*AIRPORT*/` | vektör karo okuyucu, havaalanı geometrisi |
  | `/*SCENERY*/` | işçi kodu + harita/gece/yer/bina/yapı/manzara modülleri |
  | `/*APP*/` | ses.js + kokpit.js + radar.js + trafik.js + meydan.js + tur.js + inis.js + gorev.js + gemi.js + akrobasi.js + balon.js + acil.js + hava.js + ruzgar.js + telsiz.js + rehber.js + gercek.js + izle.js + kule.js + kulgor.js + gez.js + dzgeo.js + deniz.js + raygeo.js + trengpu.js + tren.js + unlu.js + kayitli.js + ustum.js + okul.js + okders.js + defter.js + dunya.js + hayalet.js + yakit.js + kaza.js + kabin.js + yolcu.js + efekt.js + gokyuzu.js + uzay.js + app.js (+ studyo.js) |
  | `/*KOKMETA*/` | yalnız `SITE=1` iken `modeller/kokpit/k_*.json` |
  | `/*KABMETA*/` | yalnız `SITE=1` iken `modeller/kabin/i_*.json` |

- Arka plan işçisi (`isci.js`), app/yer/gece/yapı modüllerinden kesitler alır (`ortak()`). O modüllerde fonksiyon adlarını değiştirirsen `build.py`'daki kesme noktalarını da güncelle: `async function elevTile`, `const sampleT`, `async function denizMaske(`, `function denizli(`, `function ozelKatman(`, `const EYFEL=`, `function kopruSil(`.
- **CSS dönüşümü:** `build.py`, her `@media(...)` kuralını iki kopyaya çevirir:
  - normal hali `:where(html:not(.dondu))` önekiyle;
  - aynısının `@container ek (...)` kopyası.

  Bu, ekran yönü kilidi içindir (§7.6). Yeni `@media` boyut sorguları yazmakta özgürsün; dönüşüm otomatik. `prefers-*` sorgularına dokunulmaz.
- **Yayın dalı:** Site `main` dalından yayınlanır. Claude Code bulut oturumu kendi dalında başlasa da `dagit.sh` değişikliği `main`'e rebase edip doğrudan `main`'e gönderir. Kullanıcıya PR açma veya birleştirme işi bırakma; kullanıcı yazılımcı değil.
- **Yayın tuzağı:** GitHub Pages bazen gönderilen işlemeyi değil bir öncekini yayınlar. `dagit.sh` sonunda `canli` yerine `Pages durumu: <eski kimlik> completed success` yazarsa site eski kalmıştır; `main`'e yeni bir değişiklik gidince düzelir.
- **Bulut oturumu ortamı:** Chrome `/usr/bin/google-chrome` hazır (testler onu kullanır), npm ve PyPI açık, `gh` kurulu. `playwright install` gerekmez; `pip install -r kaynak/requirements.txt` ve `cd kaynak && npm install` yeter.
- Site yaklaşık 5,1 MB tek HTML. Cesium jsDelivr CDN'den yüklenir (`cesium@1.147.0`); sürümü değiştirme, testler bu sürüme göre.
- **Kontrol:** Derleme deterministiktir. Bir değişiklik yapmadan `yap.sh` çalıştırınca `index.html` aynı kalmalı.

## 6. Mimari: modüller

Kodun hepsi düz JavaScript; modül sistemi yok, birleştirilip tek `<script>` olur. Adlar ve yorumlar Türkçe; bu üslubu sürdür.

| Dosya | Görevi |
|---|---|
| `index.src.html` | Arayüz iskeleti, bütün CSS, menüler, HUD, ayarlar, stüdyo |
| `app.js` | Çekirdek. Havaalanı verisi ve arama, arazi yüksekliği, Cesium kurulumu, görüntü katmanları, kalite ve çözünürlük, uçuş fiziği (`step`), otopilot (`pilot`), plan, kamera ve görünümler, HUD, dokunmatik kol ve gaz, eğim kumandası, ekran yönü kilidi, ekranı açık tutma, çökme koruması |
| `kokpit.js` | Kokpit görünümü. 3B Blender kokpit modeli yükleme ve hareketli parçalar; CSS 3B göstergeler (canlı canvas'lar); web derlemesinde CSS'ten kurulan yedek kokpit; kokpit gölgesi |
| `kabin.js` | 3B yolcu kabini: koltuktan pencere bakışı ve koridor görünümü (§7.9) |
| `radar.js` | Uçaktaki ekranlarda gerçek yağış radarı ve canlı uçak trafiği (§7.10) |
| `trafik.js` | Hava trafiği: radardaki gerçek uçaklar gökyüzünde (§7.11) |
| `meydan.js` | Canlı havaalanı: park eden uçaklar, yer araçları, kalkan ve inen uçaklar (§7.15) |
| `hava.js` | Hava durumu: bulut, yağmur, kar, sis, fırtına; gerçek hava verisi (§7.12) |
| `ruzgar.js` | Havanın uçuşa etkisi: rüzgâr, türbülans, iniş göstergesi, pas geçme (§7.13) |
| `telsiz.js` | Kule, kaptan ve kabin ekibi konuşmaları, altyazı (§7.14) |
| `rehber.js` | Pencere rehberi: geçilen yerleri üç dilde yazılı ve sesli anlatır (§7.20) |
| `gercek.js` | Gerçek uçuşlar: şu an havadaki bir uçağın yolculuğunu devralma (§7.21) |
| `izle.js` | Canlı izleme: devralınan uçağın gerçek manevralarını 15 saniye geriden izleme (§7.22) |
| `kule.js` | Kuleden canlı izleme: bir havaalanında o an inen, kalkan ve taksi yapan gerçek uçaklar (§7.25) |
| `kulgor.js` | Kule görevlisi: iniş ve kalkış iznini oyuncu verir (§7.37) |
| `gez.js` | İstediğin yere git: adı yazılan ya da haritada dokunulan yerin üstünde başlayan uçuş (§7.38) |
| `deniz.js`, `dzgeo.js` | Canlı deniz: gerçek gemiler, rotaları, gemiyi izleme; gemi modelleri ve boyası (§7.39) |
| `tren.js`, `raygeo.js`, `trengpu.js` | Canlı trenler: Hollanda'nın bütün trenleri, metroları ve tramvayları gerçek saatleriyle; ray ağı ve yol bulma; çizim (§7.42) |
| `unlu.js` | Ünlü yapılar: Ayasofya, Galata Kulesi, piramitler, Big Ben ve ötekiler (§7.40) |
| `kayitli.js` | Uçuşlarım: adıyla saklanan uçuş numaraları (§7.26) |
| `ustum.js` | Üstümden geçen uçak: telefonu gökyüzüne tutup hangi uçak olduğunu görme (§7.28) |
| `yolcu.js` | Yolcu olarak uçma: koltuk seçimi, uçağa binme, kemer ışığı, ikram (§7.27) |
| `tur.js` | Manzara turları: rehberli hazır geziler (§7.16) |
| `inis.js` | Zor inişler: zor havaalanlarına kısa yaklaşma denemeleri (§7.29) |
| `gorev.js` | Görevler: yangın söndürme, dağ kurtarma, yardım kolisi (§7.31) |
| `gemi.js` | Uçak gemisi: mancınıkla kalkış, halata iniş (§7.35) |
| `akrobasi.js` | Akrobasi gösterisi: dersler, renkli duman, yerden izleme (§7.36) |
| `balon.js` | Sıcak hava balonu: alev, yükseklikle değişen rüzgâr, tarlaya iniş (§7.41) |
| `acil.js` | Acil durumlar: arıza, kuş çarpması, hasta yolcu, kapanan havaalanı (§7.17) |
| `okul.js`, `okders.js` | Uçuş okulu: gerçekçi eğitim uçağı ve çalışan kokpiti; dersler, öğretmen, yer dersleri (§7.18) |
| `defter.js` | Oyuncular (şifresiz ad) ve uçuş defteri (§7.19) |
| `dunya.js` | Dünya turu: dünyayı etap etap dolaşma (§7.32) |
| `hayalet.js` | Hayalet uçuş: uçuşun kaydı, bağlantıyla gönderme, yanında uçan yarı saydam uçak (§7.24) |
| `yakit.js` | Yakıt: yükleme, tüketim, yakıt molası, yakıtın bitmesi (§7.33) |
| `kaza.js` | Kaza fiziği: teker kırılması, parçalanma, suya iniş, geri sarma (§7.34) |
| `efekt.js` | Motor izi, teker dumanı, gövde yansımasının renkleri (gün zamanı, güneş yönü, yerin rengi) |
| `gokyuzu.js` | Gerçek gece gökyüzü: yıldızlar, takımyıldızlar, gezegenler, ay, kutup ışığı (§7.30) |
| `uzay.js` | Uluslararası Uzay İstasyonu: gerçek zamanlı yörünge, sahne, görünümler, göstergeler (§7.8) |
| `boya.js` | Gerçek uçak GLB'lerini yükler; CustomShader ile CinAir boyası, sac çizgileri, kirlenme |
| `ses.js` | Motor, rüzgâr, teker, uyarı sesleri. Hepsi WebAudio ile anında sentezlenir, dosya yok |
| `yer.js` | Görüntü karolarını işçiye yönlendiren `denizli()` sarmalayıcısı, deniz maskesi |
| `isci.js`, `harita.js` | Arka plan işçileri: karo indirme ve çözme, arazi karoları, bina geometrisi |
| `gece.js` | Gece katmanları ve şehir ışıkları |
| `bina.js`, `bina2.js` | OpenFreeMap bina izlerinden 3B şehirler, kendi WebGL shader'ları |
| `yapi.js` | Simge yapılar (asma köprüler, Eyfel) |
| `mvt.js` | Mapbox Vector Tile okuyucu |
| `airport.js` | OSM/OpenFreeMap'ten pist, taksi yolu, park yeri geometrisi; taksi grafiği |
| `scenery.js` | Havaalanı zemini, pist kaplaması, ışıklar, gün zamanı |
| `studyo.js` | Havayolu stüdyosu: oyuncu kendi havayolu adını ve logosunu (yükleme dahil) oluşturur |
| `planes.js` | 13 uçak tipinin ölçüleri, performansı, yedek basit modelleri, silüetleri |
| `logolar.js`, `kucuk.js` | CinAir logosu; uçak kartı küçük resimleri (base64 webp) |
| `kulak.min.js` | earcut 3.0.2 (ISC), `kulak.js`'den terser ile küçültülmüş |
| `pack.py` | `veri/airports.csv` + `runways.csv` → `air.b64`. `cd kaynak/veri && python3 ../src/pack.py` |
| `icon.py` | Logo → `ikon-*.png` |

**Uçak kimlikleri:** `dargovde`, `genisgovde`, `dev` (A380 tarzı), `supersonik`, `isjeti`, `turboprop`, `kargo`, `savas`, `egitim`, `akrobasi` (çift kanatlı), `deniz`, `planor`, `helikopter`.

**Görünümler:**
- `VIEWS = ['Takip','Kokpit','Pencere','Kuşbakışı','Teker kamerası','Kokpit geniş','Kubbe','Kiriş kamerası','Kabin','Kule','Pist kenarı','Uçağın yanı','Yerden','Gemi','Kaptan köşkü','Sepet','Yanından','Koltuk','Makinist','İstasyon','Harita']`; menü sırası `VSIRA = [0,1,5,4,2,3]`. 6 ve 7 uzay istasyonunundur, 9–11 kulenindir; 12 yalnız akrobaside ("Yerden") ve gemide ("Köprüden") vardır; 13 ve 14 yalnız gemi izlerken, 15 yalnız balonda, 16–20 yalnız trende vardır; 8 yalnız kabini hazır uçaklarda menüye girer (`gorSira`).
- Kokpit 1 ve 5: 3B kokpit modeli + canlı gösterge katmanı.
- Kuşbakışı 3: gerçek 3B uçak modeli.

**Klavye:** oklar (kumanda), W/S (gaz), C, G (teker), B (bölüm), H (tuş listesi, `#ipucu`; fareli cihazda ilk uçuşta bir kez kendiliğinden çıkar), P, Boşluk, Enter, Escape (molayı açar ve kapatır). Ctrl, Cmd ve Alt'lı basışlar yok sayılır; kart açıkken uçuş tuşları çalışmaz.

**Uçuş akışı:**
- `startFlight(from,to,P,mode)` uçuşu başlatır; mode `park`, `pist` veya `hava`.
- Otopilot evreleri: `taksi > roll > climb > nav > final > stop`.
- `goHome()` ana ekrana döner.

## 7. Önemli teknik ayrıntılar ve tuzaklar

### 7.1 Bellek ve çözünürlük (iPad çökmesi)
- **Ölçek:**
  - `CesiumWidget` `useBrowserRecommendedResolution:false` ile kurulur; Cesium çizim ölçeğini ayrıca `devicePixelRatio` ile çarpar.
  - `KAL.s` gerçek piksel oranıdır. `olcek(n)` bunu `n/devicePixelRatio` olarak uygular.
  - Eskiden retina ekranda 4–6 kat piksel çiziliyordu ve iPad'de sayfa çöküyordu. `W.resolutionScale`'e doğrudan değer yazma, `olcek()` kullan.
- **Dinamik kalite:**
  - `kaliteTick` kare süresine göre çözünürlüğü 0.95…`KAL.en` arasında ayarlar. Bina yoğunluğu `BINA.r` ve SSE (`kaliteSse`, hıza göre) de değişir.
  - Kalite seçenekleri: `opt.q` 1 Akıcı, 2 Dengeli, 3 En yüksek.
- **Önbellek:** `tileCacheSize` dokunmatik telefonda 320, tablette 400, masaüstünde 700, Akıcı'da 300.
- **Çökme koruması (`COKTU`):**
  - Sayfa ekrandayken `localStorage 'ufuk.acik'` işareti konur; normal kapanışta silinir.
  - İşaret duruyorsa önceki açılış çökmüş demektir. O zaman kalite "Akıcı"ya düşer ve kullanıcıya bildirilir.
- **Kokpit ve kabin:** Dokunmatik cihazda kabine girince kokpit modeli bellekten çıkar (`kbKur` → `kModelSil`), kokpite dönünce yeniden kurulur; ≈60 MB doku kazandırır.
- **Donma tuzağı (Cesium çevre haritası):** `Model.fromGltfAsync` çevre haritasını kendiliğinden açar; uçak ilerledikçe durmadan yeniden hesaplanır ve telefonu dondurur. Her yeni modele `environmentMapOptions:CEVRESIZ` ver. Ortam ışığını `imageBasedLighting:isikKur()` ile kurulurken ver; sonradan verilirse gölgelendiriciler iki kez derlenir. `ambient` değerleri yerinde değiştirir. Yeni GLB'yi `python3 kaynak/araclar/sirala.py <dosya>` ile düzenle (öznitelik sırası aynı olsun, aynı gölgelendirici bir kez derlensin). Denetim: `t113.py`.
- **Görüntü durursa (`durdu`):** iOS çizim bağlamını geri alınca "Oyunu yenile" tuşlu kart çıkar.
- **Yarım kalan uçuş (`ucusYaz`, `ucusTick`, `devamEt`):** Havadayken 5 saniyede bir ve sayfa kapanırken `localStorage ufuk.ucus`'a yazılır. Ana ekranda "Uçuşa devam et" tuşu (`#devam`) çıkar; `startFlight(...,'hava',kayıt)` aynı yerden, en az 600 m yükseklikten sürdürür. İnince, uçuş bitirilince ve yeni uçuşta silinir; 3 günden eskisi gösterilmez. Uzay istasyonunda yoktur.
- **Duraklatma:** Elle uçarken sayfa arkada kalınca (`visibilitychange`) uçuş duraklar. `durTus` ortada "Devam et" tuşunu (`#bDevam`) gösterir; kola, gaza, otopilota ve uçuş tuşlarına dokunmak da `surdur()` ile sürdürür. Kullanıcı bunu bir kez "yön çalışmadı" diye bildirdi: donmuş uçuşta kol oynuyor, uçak dönmüyordu. Denetim: `t118.py`.
- **Ölçüm:** Bellek değişikliklerini başsız tarayıcıda WebGL doku sayacıyla ölç. iPad boyutunda açılış ≈230 MB doku olmalı; eskiden 790 MB'tı. Telefon boyutunda da ölç ve bundan aşağıda tut.

### 7.2 Uydu görüntüsü ve arazi
- **Katmanlar (alttan üste):**
  - Gömülü Blue Marble tek karo.
  - EOX `s2cloudless-2025` (z≤14). Hep açık, alttaki yedek; keskin karo gelene dek düz kahverengi yerine bulutsuz mozaik görünsün diye.
  - Esri World Imagery (en çok z17 telefonda, z18 tablet ve masaüstünde).
  - Gece katmanları `koyu` ve `city`.
- **Karışım:** `blend(agl)`: 3000–6400 m AGL arasında Esri'ye geçiş.
- **Karo işleme:**
  - Karolar `denizli()` ile işçiye gider (`isle(...,{t:'karo'})`): indirme, çözme, deniz maskesi.
  - En çok 26 eşzamanlı iş, iki işçiye `((x>>2)+(y>>2))&1` ile paylaştırılır.
  - Yeşil görünen koy suyu (`denizPix`, `M3`): yükseklik tam sıfır, renk koyu ve pürüzsüzse deniz sayılır.
  - Deniz maskesi arazi karosunu en çok 1,4 s bekler.
- **Dalga dokusu (`dalgaDoku`, yer.js):** Cesium bu dokuyu yinelenmez kurar; o zaman desen karesinin dışında kenar rengi uzar, denizde uzun çizgiler çıkar. Yineleme ve mipmap ayarını kaldırma. Denetim: `t146.py`.
- **Arazi:** AWS Terrarium karoları; `araziKur` (CustomHeightmapTerrainProvider), `elevTile` ve `elevGrid`.
- **Karo etekleri (`etekUzat`, yer.js):** Farklı ayrıntıdaki komşu arazi karoları dik dağlarda birbirine değmez; Cesium'un kısa etekleri yetmeyince aradan gökyüzü beyaz şerit gibi görünür. Etek 6 kat uzatılır; kaldırma.
- **Bozuk yükseklik (`yukDuz`):** Kaynağın verisinde sahte dikitler ve çukurlar vardır (Uraga'da 2347 m, Hong Kong'da 6431 m, Nagazaki'de 9010 m). Her karo çözülünce iki piksel içinde dört yana birden aşırı dik değişen yerler çevresine indirilir. Eşikler gerçek karolarda Alpler, Himalaya ve Yosemite ile denendi; zirveler korunur. Eşiği düşürme. Alçak denizdeki daha küçük dikitleri (New York'ta 104 m) baştaki ayrı kural siler: iki yanı hemen sıfıra inen, çevresi dümdüz ve yakınında çukur olan nokta. Çukur koşulunu kaldırma, yoksa gerçek sivri kayalar da silinir.
- **Önden yükleme (`onYukle(from,to)`):**
  - Uçuş başında iki havaalanının çevresini ve büyük daire rotasını tarayıcı önbelleğine düşük öncelikle önceden indirir.
  - 3 eşzamanlı istek, en çok 900 karo.

### 7.3 Uçak modelleri
- **Dosyalar:** `u/<id>.glb`, eksenler +z burun, +y yukarı, +x sol kanat. `modelMatrix` sütunları `(f, −r, u)`.
- **Ölçüler:** `modeller/ucak_meta.json` uzunluk, teker, kamera noktalarını taşır (`kam`, `tz`, `tx`, `eye`).
- **Önbellek tuzağı:** Cesium bir typed-array glTF'i önbellekte `basePath` ile ayırt eder. Her model benzersiz `basePath` almalı: uçak `'ucak/'+id+'/'`, kokpit `'kokpit/'+id+'/'`. Yoksa kokpit yerine uçağın kendisi yüklenir.
- **Üretim:** `araclar/ucak/yap.py`. Ham modeller depoda yok (FlightGear FGMEMBERS ve Flightradar24 fr24-3d-models, GPLv2); `CINAIR_MODEL` klasörüne indirilmeli. Liste `u/KAYNAK.md`'de.
- **Gövde yazısı:** `ucak_meta.json` `yazi` (arka, ön, yükseklik) pencere sırasına değmemeli; `ucaklar.py`'deki eşi de aynı olmalı.
- **Terminal ve hangar (`bina.js`, tür 6):** taksi yoluna yakın geniş binalar cam şeritli çizilir, 14 m üstü yükseklik kısaltılır.
- **Marka:** Havayolu işaretleri modellerden temizlendi; geri ekleme.

- **Uçuş efektleri (`efekt.js`):**
  - Motor izi (`izTick`): yalnız `EGZOZ` tablosundaki jetlerde, 7600–9000 m arasında belirir. Uçağa bağlı, kameraya dönük şerittir; dönüşte yaya bükülür. Yeni jet eklenirse egzoz yerini tabloya yaz.
  - Teker dumanı (`efDegme`, `dumanTick`): `step()` içindeki değme anında başlar, 22 bulutçuk, en çok 4 s.
  - İz ve duman "Akıcı" kalitede kapalıdır.
  - Yansıma (`yansimaTick`): boya gölgelendiricisine ufuk, tepe, güneş ve yer rengi verir. Yer rengi gömülü dünya görüntüsünden 0,7 s'de bir okunur.

- **Hareketli kanatlar (helikopter dışında bütün uçaklar):**
  - `araclar/ucak/hareketli.py <id>` hazır GLB'de parçaları kenar komşuluğuyla ayırır, `_ZONE.z`'ye parça numarası, `ucak_meta.json` içine `har` (sürücü, derece, kayma, menteşe) yazar. Yeniden çalıştırmak zararsızdır. Yeni uçak için `T` tablosuna satır ekle (`'deri'` satırı, ana kanada bağlı ince slat kabuğunu seçer); parçası ayrı olmayan modelde ayırma kuralı yazılmalıdır. `dev` böyledir: `bol()` kanadı arka kiriş (`SP`) ve fren kapağı (`TE`) çizgilerine göre ayırır; ön kenarda ve ray kapaklarında yalnız bazı köşeler oynar, yüzey kopmadan bükülür. `dev`in ham modelde ters duran ön kenar kabuğunu da dışa çevirir. `kargo`da kaplama tek parçadır: `kesim()` menteşe çizgilerinden (`KL`) keser, açılan yerlere iç duvar koyar ve GLB'ye `kesik` işareti yazar (ikinci çalıştırmada kesmez). `isjeti`nin ayrı spoyleri olmadığından fren kapağı yoktur. `turboprop`un kuyruğu da `kesim()` ile kesilir. Küçük uçaklar, `savas` ve `supersonik` bileşen kuralıyla (`T` içindeki `lambda a,c,n,m`: alt köşe, üst köşe, yön, üçgen sayısı) ayrılır. `kesim()` değişirse önce kesilmemiş modeli git geçmişinden geri koy. Özel sürücüler: `elevon` (`supersonik`), `flaperon` ve `stab` (`savas`), `planor`de kanattan dikine çıkan fren. `yap.py` ile model yeniden üretilirse bu araç da yeniden çalıştırılmalı. Ardından `onar.py deniz turboprop`: ham modelden gelen kusurları düzeltir (deniz uçağının eski tescil yazısı ve işaretleri, turboprobun sağdaki eksik kapakları).
  - **Teker kapakları:** `araclar/ucak/kapak.py <id>`, `hareketli.py`'den sonra bir kez çalıştırılır (ikinci kez reddeder; önce kapaksız modeli git geçmişinden geri koy, sonra ikisini sırayla çalıştır). `savas` ve `kargo`da modelin kendi kapakları döner; `turboprop`, `isjeti` ve `dev`de açık kalan yuvaya yeni kapak çizilir; `supersonik`te kapaklar kapalıdır, yalnız yüzeye indirilir. `dargovde` ve `genisgovde`de yuva görünmez, kapak gerekmez. Sürücü `kapak`/`kapakA` (`u_j.w`: 1 kapalı) yalnız `F.gp`'ye bağlıdır: ilk %24'te kapak açılır, teker %20'den sonra görünür (`place()`).
  - Döndürme `boya.js` `harVS` ile köşe gölgelendiricisinde yapılır; ek düğüm ve çizim çağrısı yoktur. `har` yoksa gölgelendirici değişmez.
  - Konumları `efekt.js` `kanatTick` hesaplar (`F.kn`); uçuş fiziğini etkilemez.

### 7.4 Kokpitler
- **Yapım:** `araclar/kokpit/` (Blender bpy) ile basit parçalardan, CinAir tasarımı.
- **Aileler (`k3d_aileler.py`):**
  - `yolcu`: dar ve geniş gövde, dev, kargo, turboprop, iş jeti, süpersonik.
  - `savas`, `ga` (eğitim, deniz), `kabarcik` (planör, çift kanatlı), `heli`.
  - Tip ayarları `k3d_yap.py`'daki `T` tablosunda.
- **Kapalı kabin:**
  - `kabuk()` (k3d_cekirdek.py) yan duvar, tavan, taban, arka bölme ve ön cam levhasını kurar.
  - Pencereler boolean ile oyulur. Dışarısı yalnız camlardan görünür; kullanıcı bunu özellikle istedi.
  - Kabuk dış yüzleri pişirmeden önce silinir (`kabuk_temizle`). Doku alanında küçültülürler (`kb_` malzemeleri).
- **Dokular:**
  - Cycles ile AO ve renk tek atlasa pişirilir: yolcu uçaklarında 2048, diğerlerinde 1024.
  - Panel yüzleri Pillow ile çizilir (`k3d_doku.py`) ve gece ışıyan ayrı bir atlasa konur.
  - Bake margin 16, UV pack margin .005. Daha küçüğü dikiş izi bırakıyordu.
- **Komutlar:**
  - Üret: `cd kaynak/araclar/kokpit && ../../.bvenv/bin/python k3d_yap.py dargovde,egitim`. Çıktı `modeller/kokpit/`. Yolcu uçağı ≈1,5–2 dk, küçükler ≈30 sn.
  - Yalnız panel yazısı değiştiyse `PISMIS=1` ile pişirmeyi atla (pişmiş jpg aynı klasörde olmalı).
  - Paketle: `bash k3d_paket.sh`. gltf-transform ile sıkıştırır, `u/`'ya ve `cikti/web/u/`'ya koyar. Sonra `yap.sh` (meta derlemeye girer).
- **Meta (`k_<id>.json`):**
  - Göz noktası (`gozGltf`), hareketli düğümlerin dönme noktaları (`dugum`), canlı gösterge yerleri (`ins`), teker kolu, bakış açısı (`bp`).
  - Geniş görünüm kamerası (`genis`, `genisBp`), koltuk engel kutuları (`engel`).
- **Çalışma anı (`kokpit.js`):**
  - `kModelKur` model yalnız kokpit görünümüne geçince yüklenir.
  - Gece ışıması `u_g` uniform'u ile, düğüm döndürme `kDon` ile yapılır.
  - CSS 3B gösterge katmanı perspektifle kameraya kilitlidir; canvas'lar karede 3'er sırayla çizilir.
  - `kOrtu`, geniş görünümde koltuk arkasında kalan göstergeyi gizler.
- **Gölge (`kGolge`):** Yalnız kokpitteyken ayrı, tek kademeli, yumuşak kenarlı bir `ShadowMap` açılır: 2048, dokunmatikte 1024, 4,5 m. Pencereden giren güneş ışığını verir.
- **Kokpit camı (`kCamKur`, `kCamTick`, `CAM_FS`):**
  - Kabini dıştan saran yarı saydam bir kutudur; kabuk önünü kapattığı için yalnız pencerelerden görünür. Ayrı cam geometrisi gerekmez.
  - Parıltı, toz, çizik ve gece ekran yansıması gölgelendiricide bakış yönüne göre çizilir. Doku kullanmaz.
  - Cesium model ekseni (burun, sol, yukarı) sırasındadır; glTF (sol, yukarı, burun) noktaları buna göre çevrilir.
  - "Akıcı" kalitede ve kokpiti açık `akrobasi`de kapalıdır.
- **Gece ışığı (`kLambaKur`, `kLambaTick`):** İki ekran lambası ve bir tavan lambası. Aile gücü `lamG`. Oyuncu `#bIsik` tuşuyla kısık, normal, parlak seçer (`opt.kisik`).
- **Canlı kamera (`kCanli`):** Hızlanma, dönüş ve sarsıntıya göre baş hareketi. Ayar: `opt.canli`. Cihazda "hareketi azalt" açıksa çalışmaz.
- **Web derlemesi:** Claude sayfasında 3B kokpit meta'sı yoktur; CSS yedek kokpiti kullanılır.

### 7.5 Yer kuralları
- **Taksi sınırı:** `zeminSinir` ile uçak yerde yalnız pist, taksi yolu, apron ve park yerinde kalır. Kenara gelince kayar ve hız keser.
- **Hız sınırı:** Taksi hızı pist dışında 70 km/sa.
- **Havaalanı dışı:** İnişten sonra havaalanı dışında taksi yapılamaz.
- Helikopter, deniz uçağı ve otopilot bu kuraldan muaftır.

- **Pist geometrisi (`runwaysFrom`, `airport.js`):** Harita pistleri hem çizgi hem alan olarak, karo sınırlarında kesik verir. Eksen çizgiden, genişlik alandan alınır; alanın yönü köşelerden değil uzun kenarlardan okunur (`pistAlani`). Alanın çevre çizgileri atılır, üst üste binen ya da yanına çizilmiş kopyalar elenir (`pistUst`, `pistYan`). Değiştirirsen `t107.py` çalıştır.

- **Yerde rota (`groundPlan`, `nearEdge`):** Otopilot yerde açılınca rota uçağın üstünde durduğu yoldan (pistteyse pist ekseninden) başlar. En yakın düğüme düz çizgi çekme, çimden geçer (Amsterdam'da 477 m geçiyordu). Değiştirirsen `t138.py rota` çalıştır.

- **Eğimli pistte elle kalkış (`F.hop`):** Yukarı eğimli pistte havalanır havalanmaz teker zemine değebilir. 12 m yükselene kadar bu iniş sayılmaz, gaz kesilmez.

- **Eğimli pistte iniş (`pilot`, evre `final`):** Pistin üstünde yükseklik, plandaki `pl.el`'e göre değil uçağın altındaki gerçek zemine (`F.gs`) göre ölçülür; süzülüşe pistin eğimi eklenir. Yoksa aşağı eğimli pistte (Frankfurt 25C) uçak teker koyamadan süzülüp pistin dışına iner. Pistin %40'ını (en az 700 m) havada geçen ya da pistin yanına düşen otopilot pas geçer. Test haritası düz olduğundan bunu yalnız `t120.py` yakalar.

- **Eğimli yerde duruş (`yerDurus`, `yerEgim`, app.js):** Uçak yerde pistin eğimine yatar, yoksa Lukla'da burun tekeri havada kalır. `F.pit` ve `F.roll` yüzeye göredir; eğim yalnız çizimde eklenir (`F.egp`, `F.egr`), fiziği etkilemez. Park eden ve hareketli öteki uçaklarla araçlar `mdEg` kullanır. `yerYuzey` (`F.yz`) uçağı hesaplanan piste değil ekranda çizilen yüzeye oturtur. Denetim: `t145.py`.

- **Kaba arazi karosu:** Hızlanırken ya da yavaş bağlantıda pistin altındaki karo kaba kalabilir; pist düzlüğü bu karolarda bir ızgara aralığı kadar genişletilir (`flatAt`in `ek`i), yoksa uçak piste gömülür. Havaalanı düzlüğü uçuş başladıktan sonra gelirse `duzYeni` yakındaki araziyi yeniler.

- **Havaalanı zemini (`apGround`, `flatAt`, `tesviye`, `scenery.js`):** Yükseklik verisi yeni havaalanlarından eskidir (İstanbul'da maden çukurları durur), bu yüzden pist, taksi yolu, apron ve çevresi düzlenir. `pistUydur` pist uçlarını araziye uydurur, kesişen pistleri aynı yükseklikte buluşturur, eğimi sınırlar. `apGround`, `ELEV.hazir`'ı bekler; beklemezse pist 0 m'ye, derin bir hendeğin dibine konur. Değiştirirsen `t110.py` çalıştır.

### 7.6 Dokunmatik, eğim, ekran yönü, ekranı açık tutma
- **Kol ve gaz:** `grab()` her öğede kendi `pointerId`'sini izler; kol ve gaz aynı anda kullanılabilir.
- **Çoklu dokunuş:**
  - iOS, ekranda başka parmak varken yeni dokunuşa `click` üretmez.
  - Bu yüzden bütün `button`'lar dokunuşun `pointerup`'ından tetiklenir (belge düzeyinde, capture).
  - Ardından gelen gerçek click yutulur; tuş iki kez çalışmaz. Yutma tuşa göre değil dokunulan yere göredir: pencere kapanınca click alttaki tuşa düşer.
  - Yeni tuşları normal `onclick` ile yaz, bu düzenek onları da kapsar.
- **Eğim kumandası (`EGIM`):**
  - `deviceorientation` kullanır; iOS'ta izin `DeviceOrientationEvent.requestPermission`.
  - Direksiyon gibi döndürme yatış verir (tam sapma ≈26°), öne-arkaya eğme yunuslama verir.
  - Kola dokunmak ortalar.
- **Ekran yönü kilidi (`EKR`):**
  - Safari web sayfasına yön kilidi vermez.
  - Eğim açıkken cihaz dönerse `<body>` ters yöne döndürülür (`html.dondu`, `rotate(R)`). Görüntü cihaza bağlı kalır.
  - Dokunuş koordinatları (`clientX/Y`) ve `getBoundingClientRect` gövdenin eksenine çevrilir.
  - Düzen gövde boyutuna göre `@container ek` ile çalışır.
  - Bilinen sınır: iOS önce kısa bir dönme animasyonu yapar.
- **Kısa sayılan sayfa (`ekBoy`, `ekOlc`):** Kullanıcının telefonu (951×669, saat ve pil sağdaki şeritte; o şerit normaldir) ana ekrandan açılınca sayfayı bazen 82 px kısa sayar, altta ya da üstte boş şerit kalır. Gövdeyi `100vh`'ye uzatma: denendi, tuşlar ekranın dışına taştı. Yalnız kayma sıfırlanır ve iOS'a `viewport-fit` değiştirilerek yeniden ölçtürülür (en çok iki kez). Ayarlar > Kaynaklar'ın sonundaki "Ekran: en × boy / 100vh, kayma" satırı teşhis içindir. Yalnız `navigator.standalone` iken çalışır; gerçek cihazda doğrulanmadı.
- **Ekranı açık tutma (`UYAN`):** Wake Lock API kullanılır; iOS 16.4+ Safari, ana ekran uygulamasında 18.4+.

### 7.7 Diğer
- **Ana ekran paneli:** Yan tutulan telefonda (en ≥560, boy ≤480) panel soldadır, sıkışık düzen kullanır. `evYan()` panelin kapladığı eni verir; CSS'teki `min(480px,60vw)` ile birlikte değiştir, yoksa dünya ortalanmaz.
- **Ayarlar:** `localStorage` anahtarları `ufuk.*`. Örnekler: `opt` (ayarlar), `plane`, `mode`, `renk`, `tok`, havayolu stüdyosu verisi.
- **Google 3B:** Kullanıcı anahtar girerse Google Photorealistic 3D Tiles kullanılabilir (`applyImg`); varsayılan kapalı.

### 7.8 Uzay istasyonu (`uzay.js`)
- **Yer:** `UCAKLAR` seçim listesindedir (`ISSP`), `PLANES`'te değildir. `F.uzay` doluyken `tick()` yalnız `uzTick()`'i çağırır; uçuş fiziği, kokpit, ses ve havaalanı kodu çalışmaz.
- **Konum:** `uzVeri()` güncel TLE'yi indirir (CelesTrak, olmazsa wheretheiss.at), `localStorage ufuk.tle`'de 6 saat saklar. Hiçbiri yoksa gömülü `UZ_TLE` (23 Aralık 2026) kullanılır; 3 günden eskiyse ekranda "yaklaşık" yazar. `sgp4Kur` SGP4'ün yakın yörünge halidir; satellite.js ile aynı sonucu verir. Gömülü veriyi ara sıra tazele.
- **Zaman:** ×1'de saat hep gerçek saattir. İleri sarınca ayrılır, ×1 seçilince şu ana döner. "Gün zamanı" ayarı burada geçmez.
- **Sahne (`uzSahne`):** Dünya aydınlatması, güneş, ay, yıldızlar açılır; şehir ışıkları yalnız karanlık yarıda görünür (`dayAlpha`/`nightAlpha`). `goHome()` → `uzBitir()` hepsini geri alır; yeni bir sahne ayarı eklersen orada da geri al.
- **Model:** `araclar/ucak/iss.py` üretir (`pip install trimesh embreex numpy`). CinAir'in kendi çizimidir, GPL değildir. Doku yoktur; malzemeleri `uzShader` çizer. `kanat0..7` ve `dis0/1` düğümleri güneşe döner. Kart resmi: `t106.py kart`.
- Claude sayfası derlemesinde yoktur (`LOCAL_TILES`).

### 7.9 Yolcu kabini (`kabin.js`)
- **Kapsam:** Kabini olan uçak `modeller/kabin/i_<id>.json` dosyası olandır; `dargovde` (ekonomi; öndeki 2+2 business bölümü `dargovde_biz`) ve `genisgovde` (business: ortada iki yataklı süit, cam kenarında birer koltuklu süit, iki koridor). Geniş gövdenin ikinci bölümü `genisgovde_eko`dur (ekonomi, 2-4-2). `isjeti` özel salondur (dört berjer, kanepe, büfe, televizyon). `dev` üst katta tek odalık süittir (arkada çift kişilik yatak, önde berjerler, kanepe, televizyon); üst kattaki 1-2-1 business `dev_biz`, alt katı `dev_eko`dur (3-4-3 ekonomi, iki uçta kapılı giriş ve merdiven). `supersonik` dar ve uzun 2+2 deri koltuklu kabindir. `turboprop` 2+2 kumaş koltukludur; cam kenarı koltuğu pervane hizasındadır (`kay`). `helikopter`de karşılıklı dört deri koltuk ve önde açık kokpit vardır. `deniz` teak, hasır ve ketenli ada kabinidir: iki yanda dörder tekli koltuk, önde açık kokpit. `kargo` yolcu değil yük bölmesidir: duvarda file koltuklar ve lombozlar, ortada bağlı yükler, önde kokpit merdiveni, arkada rampa. `egitim` dört kişilik küçük kabindir, misafir arka sırada oturur. `savas`, `planor` ve `akrobasi`de misafir pilotun arkasındaki ikinci koltuktadır. Artık bütün uçakların kabini vardır; model inmezse ya da meta yoksa eski CSS çerçevesi (`#cabin`) görünür.
- **Yapım:** `araclar/kabin/kabin.py <id> [hizli]` (bpy, CinAir'in kendi çizimi, GPL değil, dışarıdan doku yok). Kabinin 1,6 m'lik yarım bölmesi bir kez modellenir ve ışığı Cycles ile pişirilir. `hizli` ≈1,5 dk'da deneme çıktısı verir; `bak.py` onu oyunsuz gösterir. `doku` pişmiş ışığı `/tmp/kabin_r`'den alıp yalnız dokuyu yeniler (saniyeler sürer; önce tam üretim gerekir). Tam üretim ≈8 dk. Yeni uçak için `T` tablosuna satır ekle: `goz` göz yerlerini (`k` koltuk, `c` cam, `d` uzak, `kor` koridor x, y, z ve ilk bakış açısı), `kx` yan duvarın dışa kaymasını, `ic` gizlenecek gövde yarıçapını, `poz` parlaklığı verir. Business parçaları `suit`, `bolme_b`, `uc_b` içindedir.
- **Paket:** `kabin_paket.py <id>` bölmeyi `EXT_mesh_gpu_instancing` ile aynalayıp dizer; uzak bölmeler sadeleştirilmiştir. Kenarlar `--lock-border` ile kilitlidir; yoksa birleşimden gökyüzü sızar. Toplam ≈170–255 bin üçgen, 6 çizim. Çıktı `u/i_<id>.glb`. Sonra `yap.sh`.
- **Ek yerleri:** Tavanın duvara değen kenarı duvarın arkasına ≈15 mm binmeli; uç uca konursa yukarı bakınca gökyüzü ince çizgi olarak sızar (`ek_kapat.py` hazır modelde düzeltti, `kabin.py` de düzeldi).
- **İş jeti salonu:** tekrar eden bölme yoktur; `salon_on` (ön yarı, sağa aynalanır) ve `salon_arka` (tek parça, iki uç duvarı dahil) birlikte pişer, `meta.salon` paketleyiciye bunu söyler. Tam üretim ≈16 dk, toplam 58 bin üçgen, doku 2×2048. Kabin gerçek gövdeden geniştir; `ic` motor kaportasını da gizler. Koridorda yürüme sınırı `goz.kor`un 5. ve 6. sayısıdır.
- **Süpersonik ve turboprop kabini:** `koltuk_h`, `bolme_h`, `uc_h`; turboprop `bolme_p`, `uc_p`. Bölme sağa aynalandığı için koltuk arkasına yazı koyma, ters çıkar. Pencereler `pk` ile küçültülür (gölgelendiricide de `u_pk`); kabinin boyu `ara` ile verilir (arka ve ön bölme numarası, yoksa -6..7).
- **Helikopter kabini:** `heli_on` (sol yarı, aynalanır) ve `heli_orta` (tek parça). Gövde `hy(f,s)` yüzeyidir (f boy, s belden yukarı çevre); camlar `HCAM` tablosundadır. Yan camların yeri meta'ya (`camlar`) kendiliğinden yazılır ve güneş lekesi oradan hesaplanır. Tavan camını ya da ön camı değiştirirsen `kabin.js`'deki `KB_CAM.duz` ölçülerini de elle değiştir, yoksa leke yanlış yere düşer. `icy`: bu yükseklikten yukarısı gizlenmez, yoksa pervane kaybolur (`u_ou`, boya.js).
- **Deniz uçağı kabini:** `ada_on`, `ada_orta`; helikopterin gövde yüzeyini, pilot koltuğunu (`pilot_h`) ve panelini (`panel_h`) kullanır. `ada_cam()` arka duvarı (`HA`) ve cam tablosunu değiştirir. Helikopterin bu ortak parçalarını değiştirirsen ikisini de üret.
- **Küçük uçaklar:** `egit_on`, `egit_orta` helikopterin gövde yüzeyini `hayar()` ile daraltıp kısaltır (`HW`, `HK`); `pilot_h` ve `panel_h` ortak, `tasi()` ile küçültülür. Tandem uçaklar `tandem_on` (sol yarı, aynalanır) ve `tandem_orta` ile yapılır: üstü açık tekne ve kaporta yayları; cam çizilmez, gökyüzü doğrudan görünür. Ölçüler `T`'dedir: `A`/`B` uçlar, `S` kenar yüksekliği (arka, ön), `H` kaporta tepesi, `yay` yayların yeri, `on` öne sivrilmenin başladığı yer.
  - `taban` kabinin uçaktaki yerini doğrudan verir (yükseklik, boy). `icz` gövdenin yalnız bu boy aralığında gizlenmesini sağlar (`u_oz`, boya.js); yoksa burun ve kuyruk da kaybolur. `goz.eg` ilk bakışı aşağı eğer.
  - Güneş lekesi tandemde `KB_CAM.acik` ile hesaplanır: ışın kenarın üstünden geçiyor mu. Açık kabin zaten aydınlık olduğundan lekenin gücü düşüktür (`KB_FS`). `egitim`de `yarim` yan camın yerini verir.
- **Kargonun yük bölmesi:** `bolme_y` duvar bölmesidir (dizilir ve aynalanır), `uc_y` tek parçadır: yükler, merdiven, rampa (`tekuc`). `yakin` tam ayrıntılı bölmelerin listesidir. Yazılar yalnız `uc_y`'ye konur; duvar bölmesi aynalandığı için orada ters çıkar. `goz.yol` yürüyüşü yükün çevresinden dolaştırır (boy, sol çiftleri), `goz.adim` yürüme hızıdır (varsa yaklaştırma sınırı `zoom()`da .1'e iner, yoksa arkaya varılmaz); yükün yerini değiştirirsen `yol`u da değiştir. `buyutme()` yazılı yüzeylere sık, görünmeyenlere seyrek doku ayırır. Pencere yuvarlaktır (`yuv`), aralığı `pen`, yüksekliği `pu`.
- **Dev uçağın süiti:** `dev_on` ve `dev_arka` iki yanı birden çizer (`tek`), aynalanmaz. `kat` kabini üst kata kaldırır. Yastık ve örtü kumaşları aynı dalga işlevini (`kv`) kullanır; konumları değişirse alttaki kumaş üsttekinden taşmasın.
- **Business bölümleri (`koltuk_b`, `kol_b`):** `dargovde_biz` (`sira_b`, işaret `bz`) ve `dev_biz` (`bolme_u`, işaret `ust`) aynı sarmal kabuklu koltuğu kullanır. `dargovde_biz`de bölme boyu `D` iki pencereliktir (1,067 m) ve `dolap` 1'dir; `D` ve `KP` tipe göre baştan ayarlanır, bu yüzden sabit 1,6 yazma. `kay` pencere manzarasını belirler: kanat pencereyi kapatmasın.
- **Dev uçağın alt katı:** `bolme_e`nin geniş halidir (`yan3`: cam kenarında üçer koltuk, tavan `TV3`). Uç parça `uc_m`: giriş alanı (`MG` boyu), koridor geçitleri, ortada merdiven (`BY`, `BH`, `BN` basamak). `goz.yol`un üçüncü sayısı yürürken yükselmedir; `goz.cik`ten ileri gidince `kbBolum` kendiliğinden üst kata geçirir (`kbBolum(0)`, süit). Merdiven ölçüsünü değiştirirsen `yol`, `kor` ve `cik`i de değiştir.
- **Işık:** baseColor gök ışığı, emissive kabin lambasıdır; `kbTick` saate göre karıştırır. Güneş lekeleri gölgelendiricide hesaplanır: ışın pencereden geçiyor mu diye bakılır, koltukların gölgesi hesaba katılmaz.
- **Bölümler:** `KBBOL` tablosu uçağın bölümlerini sırasıyla verir ([dosya eki, tuştaki ad]); meta'sı olan birden çok bölüm varsa kabinde `#bBolum` tuşu (klavyede B) çıkar. `kbBolum` perdeyi (`#perde`) kapatır, sıradaki bölümü yükler, perdeyi açar; bellekte hep tek bölüm durur. Seçim `F.bolum`'dadır (sıra numarası), yeni uçuşta tablodaki ilk bölümden başlar (dar gövdede ekonomi, geniş gövdede business, devde süit). `kay` bölümü gövde boyunca kaydırır. Bölümün dosyası inmezse ilk bölüme dönülür. Modelin kimliği `kbId()`, meta'sı `kbM()`'dir; `F.P.id` ile okuma.
- **Bellek:** Model kabine girince indirilir, çıkınca silinir (`kbSil`).
- Kabindeyken uçağın gövdesi `u_ic` (boya.js) ile çizilmez, kanat ve motorlar kalır. Uzaklık `u_or` ile uçağın orta düzleminden ölçülür; `positionMC` düğüme göredir, onunla ölçülürse pervane de silinir.
- **Tuzak:** Cesium, kopyalı modelin sınır küresini kopya ölçeğini saymadan hesaplar. `kabin_paket.py` bu yüzden ölçeği düğüme yazar, kopyada yalnız ayna kalır; yoksa kabin bazı bakış açılarında hiç çizilmez.
- **Tuzak:** CustomShader'da parametre adı `fsInput` olmalı. Cesium hangi özniteliğin gerektiğini bu addan okur.

### 7.10 Gerçek radar (`radar.js`) ve teker kamerası
- **Yağış:** RainViewer (anahtarsız, kişisel kullanım; en çok z7, dakikada 100 istek). Uçağın çevresinden tek 512'lik görüntü alınır; `rdrRenk` kaynağın renklerini yeşil, sarı, kırmızı, mora çevirir. Radarı olmayan bölgede ekran boş kalır.
- **Trafik:** önce ara sunucu (§7.23, 60 sn arayla), o yoksa AvioADSB (`avioadsb.org/v1/point`, CC BY-NC 4.0, anahtarsız). Günlük hak ağ başına 100 istektir: 90 sn arayla sorulur (zaman ×5 ve üstünde 60, çevre boşsa 180; yeni uçuşta en az 12), arada uçaklar hız ve yönleriyle yürütülür, 429 gelince beklenir. Bu aralığı kısaltma. adsb.lol, adsb.fi ve OpenSky tarayıcıdan okunamıyor (CORS), airplanes.live anahtar istiyor. Uygulama ticari olursa bu iki kaynak değişmeli.
- Yağış yalnız ekran çizilirken istenir (`rdrIste`). Trafik, "Hava trafiği" ayarı açıkken uçuş boyunca her görünümde istenir (`trTick`). Kaynak gelmezse ekranda `RDR --`, `TRF --` yazar.
- **Kokpit:** `gND`, `gMFD`. Harita ekranı olmayan dört kokpite `REKRAN` tablosundan küçük ekran (`gRadar`) takılır; `egitim`de ekran kokpit modelinin içindedir.
- **Kabin ekranları:** Tek tuval (`kbeCiz`, 512×300) 4 sn'de bir `u_ekr` dokusuna yüklenir. Modeldeki ekran yüzeyleri `araclar/kabin/ekran_isaret.py` ile işaretlidir (doku koordinatı u>.505); `kabin_paket.py` yeniden çalışırsa bu da çalıştırılmalı. Aynalı bölmede yazı gölgelendiricide düzeltilir. Turboprop, planör ve çift kanatlı kabininde ekran yoktur.
- **Teker kamerası:** Ana tekerin arkasından öne bakar. Özel yerler `TKKAM` (app.js); yoksa `kam` noktasının teker ekseninin arkasındaki eşi kullanılır.

### 7.11 Hava trafiği (`trafik.js`)
- `RDR.trf`'deki gerçek uçaklar gökyüzünde uçar. 80 km içinde dörtten az gerçek uçak varsa ya da kaynak gelmezse `trOyun` sayıyı 6'ya (Akıcı'da 4) tamamlar (`RDR.oyun`). Oyun uçakları gerçeklerle karıştırılmaz: adları `CNR` ile başlar, yanında "oyun" yazar, radarda yeşil yuvarlaktır ve ayrı sayılır (`TRF 2+4`, `OYUN 6`). Ayar: `opt.trf` (2 adlarıyla, 1 adsız, 0 kapalı).
- En yakın 14 uçak ad ve ışıkla, 35 km içindeki en çok 8'i (Akıcı'da 4) modelle görünür. Uzaktaki model ekranda `TR_PX` boyda kalacak kadar büyütülür (en çok `TR_BUY` kat), yaklaşınca gerçek boyuna iner.
- Uçaklar gerçek zamanda yürür, zaman hızından etkilenmez. Yeni veri gelince `dx,dy,dh` farkı 6 sn'de erir, sıçrama olmaz. Oyuncunun uçağına çok yaklaşan, üstünden ya da altından geçirilir (`ya`). Yere 45 m'den yakın olan gösterilmez.
- Tip, ICAO kodundan `TR_TIP` ile seçilir; ilk uyan satır geçerlidir. Kuyruk renkleri rastgeledir, havayolu boyası ya da logosu koyma.
- Modeller: `node araclar/ucak/trafik.mjs` → `u/t_<id>.glb` (2–4,6 bin üçgen, dokusuz, hepsi 0,6 MB). Uçak modelleri değişirse yeniden çalıştır.

### 7.12 Hava durumu (`hava.js`)
- Ayar `opt.hava`: `'0'` kapalı (eski bulutsuz hal, aynen), `'gercek'` (varsayılan), ya da elle `bulutlu`, `yagmur`, `kar`, `sis`, `firtina` (`HV_TIP`). `hava.js` yalnız görüntü ve sestir; uçuşa etkisi `ruzgar.js`'dedir.
- **Gerçek hava:** Open-Meteo (`api.open-meteo.com`, anahtarsız, CC BY 4.0, yalnız ticari olmayan kullanım; günde 10.000 istek). 60 km'de ya da 15 dakikada bir sorulur. `hvCevir` yanıtı görünüme çevirir. Gelmezse gökyüzü açık kalır; kota dolunca (429) yarım saat sorulmaz. Bulut ortamının ortak adresinde kota çoğu zaman doludur, orada gerçek yanıt görülemeyebilir. Ticari olursa bu kaynak da değişmeli.
- **Bulut:** oyuncuyu izleyen, dünyaya sabit desenli 5 ince kat (Akıcı'da 3), tek çizim, 256'lık tek doku. Her kat, altındaki dilimi bakış yönünde iki yerden örnekler ve ayrıntı yükseklikle değişir; tek örneğe indirilirse yandan bakınca tarak çizgileri, ayrıntı sabit kalırsa dikey sütunlar çıkar. Aynı desen işlemcide de okunur (`hvYer`): uçak bulutun içindeyse görüntü beyazlar.
- **Sis, yağmur, kar:** tek ekran geçişi (`PostProcessStage`), gerekmedikçe kapalıdır. Derinliği ham okur: `czm_windowToEyeCoordinates` logaritmik derinliği kendi çevirir, `czm_readDepth` ile iki kez çevrilirse uçak da sise gömülür. Kokpit ve kabinde 45 m'den yakına uygulanmaz (`u_hiz.w`), içeri yağmaz.
- `HV.gok` ve `HV.isik` gökyüzünü soldurur, güneşi kısar (`nightTick`, `sunLight`, `kabin.js`). Kapatınca, ana ekranda ve uzayda `hvSil()` her şeyi bellekten siler.
- Sarsıntı (`hvSars`) yalnız çizilen duruşu oynatır; "canlı kamera" kapalıysa ya da cihazda "hareketi azalt" açıksa yoktur.

### 7.13 Havanın uçuşa etkisi (`ruzgar.js`)
- Ayar `opt.etki`: `'1'` gerçekçi (varsayılan), `'0'` kolay (hava yalnız görüntü). Hava "Kapalı" iken rüzgâr hiç yoktur.
- `RZ.v` (m/s) yerdeki rüzgâr, `RZ.y` geldiği yön, `RZ.tb` türbülans. Büyüklük uçağın kalkış hızının %20'siyle sınırlıdır; hiçbir uçak inemeyecek rüzgâr görmez. `rzGuc()` yükseklikle artırır.
- `rzSurukle` yalnız havada sürükler. Rota tutan her yer burnu `rzBas(iz)` ile rüzgâra çevirir; otopilota yeni rota kodu eklersen onu da kullan. Teker koymadan önce burun pist yönüne getirilir.
- Pist rüzgâra karşı seçilir (`rzPist`). Bunun için `rzOnden` iki havaalanının havasını tek istekte önceden alır.
- `ilsVeri` elle yaklaşırken eksen ve süzülüş sapmasını verir: ekranda `#ils`, kokpitte `gPFD` elmasları. "Pas geç" tuşu `#bSkip`'in son yaklaşmadaki halidir; otopilot tırmanıp yeniden yaklaşır (`F.pas`).

### 7.14 Konuşmalar (`telsiz.js`)
- Ayar `opt.tel`: `tr` (varsayılan), `en`, `'0'`. Cihazın kendi konuşma sesi okur (dosya yok, ağ isteği yok); o dilde ses yoksa, "Uçak sesleri" kapalıysa ya da zaman ×4'ten hızlıysa yalnız yazı (`#telsiz`) çıkar.
- Metinler `TEL_S`'dedir; iki dilde de aynı anahtarlar olmalı. `telSoyle(anahtar,{...})` kuyruğa koyar, kule öne geçer, süresi geçen söylenmez. Kabinde kule duyulmaz. `telSil()` ana ekranda ve uzayda her şeyi susturur.
- Metinler oyunun kendisinindir; gerçek havayolu ya da çağrı adı koyma. Belediye adıyla geçen havaalanlarının şehri `TEL_SEH`'dedir.

### 7.15 Canlı havaalanı (`meydan.js`)
- Ayar `opt.yer` (`'1'` açık, `'0'` kapalı). Oyuncu 9 km'ye ve 1900 m'nin altına gelince `mdKur`, uzaklaşınca `mdSil`. Hepsi oyunun kendi uçaklarıdır; kuyruklar rastgele renktir, logo koyma. Google 3B açıkken ve uzayda yoktur.
- **Yerleşim (`mdYerler`, metre cinsinden, çizimden bağımsız):** kapı noktaları terminal duvarına göre (`raw.bina`, `osmRaw` haritanın `building` katmanından alır), sonra çıkmaz taksi uçları, azsa apronlar. Binaya, piste, taksi yoluna ve oyuncunun yoluna girmez. Dolu park yeri `s.dolu`; taksi hesapları `bosYer(I)` kullanır, yeni taksi kodunda da onu kullan.
- **Çizim:** duranlar 700 m'lik kümelerde tek GLB'ye kaynatılır (`mdGlb`, küme başına uçak ve gölge). Uçaklar `t_<id>.glb`'dir; teker (`mdTakim`), araçlar (`MD_ARAC`) ve körük kodla çizilir. Arazi ayrıntılanınca küme zemine yeniden oturur (`q.dh`). En çok uçak: Akıcı 10, dokunmatik 34, masaüstü 48; hareketli 2, 4, 6.
- **Pist sırası (`mdSira`, `mdYurut`):** evreler `taksi > hiza > kos > tir` ve `yak > rule > cik > park`. Oyuncuya hep yol verilir; o pistteyse inen uçak pas geçer. Otopilot öndeki uçağa yanaşmaz, pist doluysa bekler (`mdTaksiHiz`). İnen uçak yalnız oyuncu pist başına varmadan pisti boşaltacaksa gönderilir; bekleme 60 saniyeyi geçmemeli.

### 7.16 Manzara turları (`tur.js`)
- Ana ekrandaki `#bTur` listeyi (`#turlar`) açar. `TURLAR` tablosu: uçak, yakındaki havaalanı (`hv`), hız, yol noktaları (enlem, boylam, deniz seviyesinden metre) ve duraklar (yer, yapı boyu, ad, Türkçe ve İngilizce rehber metni). `turYol` noktalardan yumuşak yol çizer.
- Yeni tur ya da yol değişikliğinden sonra `cd kaynak && node test/tur_yol.mjs [id]` çalıştır (gerçek arazi indirir): araziye yakınlık, dönüş sertliği ve metindeki "solda/sağda" sözleri denetlenir.
- `F.tur` doluyken otopilot `turPilot` ile yolu izler. Kumandayı alan oyuncu serbesttir; otopilot açılınca tur en yakın yerden sürer. Bitince inişe (`turIn`), serbest uçuşa ya da başka tura geçilir.
- Turda `opt.tod` ve `opt.hava` geçici değişir, eskisi `TUR.eski`'dedir. Bu yüzden ayarları `store.set('opt',opt)` ile değil `optYaz()` ile kaydet; yoksa turun havası oyuncunun ayarı olur.
- Kamera boştayken sıradaki durağa döner (`turYaw`, `turPit`). Turda park adları, uçak trafiği anonsu ve "uçuşa devam et" kaydı yoktur.
- Kapadokya'nın balonları kodla çizilir (`turBalon`), dosya yoktur.

### 7.17 Acil durumlar (`acil.js`)
- Ayar `opt.acil`: `'0'` kapalı (varsayılan), `'1'` açık. Uçuş başına en çok bir olay: `motor`, `kus` (yalnız kalkıştan sonra), `hasta` (yolcu taşıyan uçaklar), `kapali` (varışa yaklaşınca). `acilSec` olayı ve beklemeyi, `acilUygun` anını seçer. Turda ve uzayda yoktur. Puan, ceza, rütbe ekleme (kullanıcı kariyeri sonraya bıraktı).
- Olay başlayınca uçuş hemen önerilen havaalanına çevrilir (`acilYonel`, `F.to` değişir, rota `F.org`'dan çizilir), kart açılır: ben indireceğim, otopilot, başka havaalanı. `acilAday` pist boyu, zemin, yükseklik ve uzaklığa göre en çok üç yer bulur; yoksa olay başlamaz.
- Etkisi: çok motorluda hız ve tırmanma azalır, elle uçarken uçak duran motora çeker; `savas`ta güç kaybı. `ACIL_SUZ`'daki tek motorlular (`egitim`, `akrobasi`, `planor`) motorsuz süzülür: olay yalnız piste rahat yetişecekleri yerde çıkar (`acilPay`), otopilotu `suzPilot`'tur, pas geçilemez.
- Otopilot acil inişte çok yüksekse yaklaşma noktasında daire çizerek alçalır (`pilot`, `yuk`). Bu kodu, `ACIL_*` tablolarını ya da uçak performansını değiştirirsen `t122.py inis` ve `suz` çalıştır.

### 7.18 Uçuş okulu (`okul.js`, `okders.js`)
- Ana ekrandaki `#bOkul` listeyi (`#okulS`) açar: 25 uçuş dersi (`OKDERS`), 9 yer dersi (`OKTEORI`, ilk seçenek doğrudur, ekranda karışır), serbest okul uçuşu. Yalnız `egitim` uçağıyla. Biten ders `localStorage ufuk.okul`'da işaretlenir; puan, ceza, rütbe ekleme. "Gerçek eğitimin yerine geçmez" yazısını kaldırma.
- `F.ok` doluyken `step()` yalnız `okStep`'i çağırır: kaldırma, sürükleme, stall, trim, pedal, yakıt, elektrik, buzlanma. Oyunun kendi otopilotu, rüzgârı, konuşmaları ve acil durumları çalışmaz. Normal oyundaki eğitim uçağı eskisi gibidir.
- **Kokpit:** kumanda yerleri `k_egitim.json` içindeki `kon`dadır, adları ve açıklamaları `OKN`, kamera yerleri `OKB`. Yeni kumanda eklersen üçüne de yaz. Dokunuş `okDokun`; uzaktan dokununca önce o panele yaklaşılır. Göstergeler `oASI`… `KCIZ`'e eklenir; okul dışında aynı saatler normal uçuşu gösterir. Yalnız 3B kokpitle çalışır (Claude sayfasında yoktur).
- **Dersler:** her adım bir satırdır (alanlar `okders.js` başında). Uçulan her adımın `o`'su öğretmenin uçuşudur ("Öğretmen göstersin"); yeni adıma da yaz, `t123.py ders` onunla bütün dersleri uçurur. Metinde hız ve yükseklik değiştirirsen hedefi de değiştir.
- Okul havaalanı `OK_YER` (LTBU, Çorlu: düz çevre, uzun pist). Geri sarma saniyede bir kayıttır (`okKay`, `okSar`, 90 sn). Derste hava, saat ve birim geçici değişir; `okSil()` geri alır.
- Anlatım kartı (`#okul`) `okSigdir` ile altındaki tuşlara kadar uzar, sığmayan yazı kartın içinde kayar. Yeni tuş eklersen oradaki listeye yaz. iPhone'da Safari'nin çubukları yüzünden kalan alan 844 değil ≈659'dur; düzeni 393×659, 375×553, 734×343 ve 667×325'te de dene.
- `#hud`'a eklenen okul işaretleri (`okul`, `okucus`, `okdur`) `okSil`'de silinmeli; `okdur` kalırsa sonraki uçuşlarda kol ve gaz görünmez.
- `okStep` sabitlerini (`OKM`), `okTut`, `okInis`, `okSuz`'u değiştirirsen `t123.py ders` çalıştır (dörde bölüp aynı anda; `GERCEK=1` gerçek araziyle, ağ ister).

### 7.19 Oyuncular ve uçuş defteri (`defter.js`)
- Oynayan kişi adını yazar, şifre yoktur. İlk açılışta bir kez, birden çok oyuncu varsa her açılışta sorulur (`kisiSor`). `KISISEL` (app.js) anahtarları (defter, okul, yarım uçuş, uçak, renk, havayolu, son rota) oyuncuya ayrı yazılır: `ufuk.<kimlik>.<ad>`. İlk oyuncunun kimliği boştur, böylece eski kayıtlar onun olur. Ayarlar (`opt`) cihazındır, ortaktır. Kişiye özel yeni kayıt eklersen adını `KISISEL`'e yaz; `kisiSec` bellekteki kopyaları yeniler, orayı da güncelle.
- `defTick` uçak inip durunca bir satır yazar; yeniden havalanınca yeni uçuş sayılır. Okul ve uzay yazılmaz, bitirilen tur yazılır, havada bırakılan uçuş yazılmaz. En çok 2000 satır. Puan ve rütbe ekleme.
- Kayıtlar yalnız o tarayıcıdadır; cihazlar arasında taşınmaz.
- Testlerde `harness.py` "Deneme" adlı oyuncuyu kendiliğinden koyar; `window.OYUNCUSUZ=1` ilk açılışı dener.

### 7.20 Pencere rehberi (`rehber.js`)
- Ayarlar: `opt.reh` dil (`tr`, `en`, `nl`), `opt.rehG` kip (`3` yazı ve ses, `1` yazı, `2` ses, `0` kapalı). Uçuşta `#bRehber` tuşu aynı ayarları ve "Ne görüyorum?"u açar. "Uçak sesleri" ve "Konuşmalar" ayarlarından bağımsızdır. Turda, okulda, uzayda ve Claude sayfasında yoktur; inişte, acil durumda ve ana ekranda susar.
- **Yer listesi** `u/rehber.json` (≈7000 yer, 235 KB sıkışık) ilk gerektiğinde iner. `araclar/rehber/yaz.py` üretir (Natural Earth ve Wikidata). Satır biçimi `rehKur`'un üstündedir. Tür harfleri: `m` dağ, `s` şehir, `l` göl, `i` ada, `k` deniz ve körfez, `B` bölge, `R` ırmak, `u` Dünya Mirası, `y` yapı, `v` şelale, `b` geçit, `c` burun.
- **Metin** uçuş sırasında Vikipedi'den alınır, depoda durmaz: önce Wikidata'dan madde adları (50 yer tek istekte), sonra girişler (10 madde tek istekte). Aynı anda tek istek, arada en az 2,5 sn; hata olunca `retry-after` kadar beklenir. Bu sınırları gevşetme. Gelmezse ad, yükseklik ve nüfus söylenir. İstekte oyuncuya ait bilgi gönderme.
- Metin CC BY-SA 4.0'dır; karttaki "Vikipedi, CC BY-SA" bağlantısını kaldırma. `rehOzet` ayraç içlerini atar, cümleyi ortadan kesmez (Türkçede yüklem sondadır), kan ve savaş geçen cümleyi almaz (çocuklar da oynuyor).
- `rehBul` türe ve yüksekliğe göre görüş uzaklığı, önem ve yöne göre puan verir; bir yer uçuşta bir kez anlatılır, aralar en az 30 sn'dir. Kule konuşması rehberi keser, kaptan ve kabin anonsu onun bitmesini bekler.
- Testlerde rehber kapalıdır (`open_page(...,rehber=True)` açar).

### 7.21 Gerçek uçuşlar (`gercek.js`)
- Ana ekrandaki `#bGercek` (yan ekranda "Canlı") listeyi (`#gercekS`) açar: `GER_YER` bölgelerinden birinin 185 km çevresindeki uçaklar. Seçilen uçak o anki yerinden, yüksekliğinden ve hızıyla başlar (`startFlight(...,'hava',{canli,ger,...})`, yer `gerYer` ile yükleme sonunda yeniden hesaplanır); otopilot açıktır.
- **Uçaklar** ara sunucudan (§7.23), o yoksa AvioADSB'den gelir. AvioADSB'de radarla aynı günlük hakkı (100) kullanır: bir bölge 3 dakika saklanır, istekler arası en az 10,5 sn, 429 gelince `RDR.dur`'a kadar beklenir. Liste radara da verilir, uçuş başında ek istek olmaz. Kapsama Avrupa ve ABD'de iyi, İstanbul, Dubai ve Japonya'da zayıftır.
- **Rota** uçuş kodundan Virtual Radar Server'ın listesinde aranır (GitHub, CC0, her gün yenilenir). Kod dosyaları `<kod>-all.csv`, 10.000'den çok rotası olanlar `<kod>-<ilk rakam>.csv` (`GER.dos`). Liste bazen yanlıştır; `gerAyak` uçağın yerine ve yönüne uymayan rotayı eler, varışa 90 km'den yakın olanı göstermez.
- **Gerçek saat ve hava:** ekrandaki iki kutu (`opt.gerS`, `opt.gerH`, varsayılan açık). `gerOrtam` uçuş başında `opt.tod` ve `opt.hava`yı geçici değiştirir, oyuncunun ayarı turda olduğu gibi `TUR.eski`'de bekler. Kapalı kutuda oyuncunun kendi seçimi geçerlidir (o da gerçekse gündüz ve bulutsuz). İzlerken saat hep gerçek saattir (`F.ms0`).
- `F.ger` (`id`, `ad`, `h`): seyir yüksekliği gerçeğinden yukarı çıkmaz (`setPlan`), uçağın gerçeği gökyüzünde ayrıca çizilmez. Yarım kalan uçuşta saklanır.
- **Uçuş numarasıyla bulma (`gerAra`, `gerBul`):** `#gercekN`'ye bilet numarası (TK1952) ya da gökyüzü kodu (THY8RS) yazılır. İki harfli şirket kodu `GER_SIR`'den, orada yoksa Virtual Radar Server'ın `airlines.csv`'sinden üç harfliye çevrilir ve `callsign/` ile sorulur. Türk şirketleri çoğu uçağı numarasız kodla uçurur: bulunmazsa numaranın rotası listeden alınır, hat boyunca en çok 5 bölge sorgusuyla (250 deniz mili, yalnız ara sunucuyla) aynı şirketin o hattaki uçakları gösterilir. Hangisinin aranan sefer olduğu bilinemez, ekrandaki "olabilir" sözünü kaldırma. Rotası bilinmeyen, yerdeki ya da inmek üzere olan uçak devralınamaz.
- Uçak CinAir boyasıyla uçar; havayolu adı ve logosu ekleme, yalnız uçuş kodu yazar. Claude sayfasında yoktur.

### 7.22 Canlı izleme (`izle.js`)
- Gerçek uçuş devralınınca kendiliğinden başlar. `gzAcik()` iken `step()` yalnız `gzStep`'i çağırır: uçak, gerçeğinin bildirdiği noktalardan geçen eğrinin `gzGec()` (ara sunucuyla 6, yedek kaynakla 15 sn) önceki yerindedir. Fizik, rüzgâr ve acil durum yoktur; yatış ve yunuslama hareketten hesaplanır.
- Yeni nokta eğriyi değiştirince fark kaymaya (`GZ.x,y,h`) yazılır ve yavaşça kapanır, uçak sıçramaz. 8–12 km'den büyük farkta ekran kararıp gerçeğin yanında açılır (`gzAtla`).
- **Sorgu (`gzAra`):** ara sunucuyla düzde 20, dönüşte 9, son 60 km'de 5, son 8 km'de 4 sn (hak azsa uzar). Yedek kaynakla düzde 80, dönüş ve alçalmada 22–32, son 60 km'de 11 sn. Yanıttaki `X-RateLimit-Remaining` (`GER.hak`) inişe yetmeyecekse aralıklar uzar; 240 sn'yi geçecekse izleme biter. Kaynak en sık 10 sn'de bir sorulabilir; `gzGec()`'i sorgu aralığının altına indirme. İzlerken radarın trafiği de aynı sorgudan gelir (85 sn'de bir çevre sorgusu), ayrıca istek gitmez.
- Kumanda alınınca, zaman hızlanınca ya da "Varışa atla" ile durur ve istek gitmez. Otopilot yeniden açılınca 8 km içindeyse sürer; Zaman menüsündeki "Canlı" (`gzDon`) her yerden geri götürür.
- **İniş de canlıdır (kullanıcı istedi, otopilota geçirme):** piste 9 km kala `gzPist` gerçeğin yaklaştığı pist başını bulur (`F.ger.pist`, `setPlan` onu kullanır), izleme sürer. `gzInis` son kilometrelerde yüksekliği süzülüşe, yan sapmayı pist eksenine oturtur (yayınlanan yükseklik ±50 m oynar, ağırlık `GZ.w`), tekeri yumuşak koyar (`GZ.fl`); hız ve ilerleme hep gerçeğindir. `gzRule` iniş koşusunda gerçeğin hızını izler (`GZ.in`); gerçek uçak pistten çıkınca `gzCik` onun yoluna girer. Harita uçuş başında inmediyse havaalanının yalnız kayıttaki tek pisti bilinir (`eksik`); `apYenile` varışa 300 km kala yeniden ister. Yine gelmezse ya da gerçek uçak bilinmeyen yan piste iniyorsa (Newark 22L) `gzPistKur` pisti uçağın alçaldığı doğrudan kurar, otopilota geçilmez. Yükseklik düzeltmesinin basıncı uçağın kendi ayarından (`nav_qnh`) okunur, yoksa Open-Meteo'dan. Gerçek uçak pas geçerse izleme sürer. Son 4,5 km'de nokta gelmezse iniş aynı hızla tamamlanır; daha önce sinyal kaybolunca, hak bitince ya da uçak başka yere inince otopilot sürdürür.
- **Taksi de canlıdır (`gzTaksi`, `GZ.yr`, evre `taksi` ama `F.path` yok):** uçak, gerçeğinin geçtiği yoldan park yerine gider; ortalama sapma birkaç metredir. 14 sn geriden (yedek kaynakla 24) ve bilinen son noktayı aşmadan ilerler, yoksa dönüşlerde yoldan çıkar. Yerde bildirilen yön (`track`) eskidir, kullanma: yön noktalardan bulunur (`gzYerde`). Uzun sessizlikte aradaki yol haritadan doldurulur (`gzDoldur`); uçağımız gerçeğin çıkışını geçtiyse taksi yollarından yetişir (`gzYetis`). Gerçek uçak kapıda 20 sn durunca varış kartı açılır. 90 sn sinyal gelmezse, hak azalırsa (`gzAz`) ya da "Taksiyi atla" denince `gzPark` ile otopilot park eder. Yolda duran oyun uçaklarını `mdBosalt` kaldırır. Takside 8 sn'de bir sorulur.
- **Kalan süre:** izlerken `gzSure`: uçağın piste girmek için dolanacağı yol (iniş yönü `gzInYon` ile çevrede alçalan uçaklardan okunur) ve 25 gerçek inişten ayarlanan hız tablosu; bekleme turu önceden bilinemez. Otopilotta `kalanSure`, `pilot()`un hız kurallarını izler; orada hız kuralı değişirse burayı da değiştir.

### 7.23 Ara sunucu (`kaynak/sunucu`)
- **Durum (27 Aralık 2026): çalışıyor ve oyuna bağlı** (`radar.js`, `ARA`). Kaynak adsb.lol'un başvuruyla alınan ücretsiz anahtarıdır; adresi değişirse ya da yanıt 403/429 olursa oyun kendiliğinden AvioADSB'ye döner. adsb.fi Cloudflare'den gelen isteği reddeder. Bu engelleri başka adres ya da kılıkla dolanma.
- **Hak bütün oyuncularındır:** 30 saniyede 20, dakikada 120, saatte 300, günde 1000 istek; sınırı sık aşan anahtar iptal edilir. `Kapi` sayacı kalıcı tutar ve `GUN` 950, `SAAT` 285'te durur (503, `Retry-After`). `ARALIK` 1700 ms'dir, küçültme. Oyun kalanı `UCK.gk` ve `UCK.sk`'den okur, `gzAra` aralıkları ona göre uzatır: düzde 20, dönüş ve alçalmada 9, son 60 km'de 5 sn; radar 60 sn. Oyuncu artarsa bu değerler yetmez.
- Kullanıcının ücretsiz Cloudflare hesabındaki `ufuk` programı (`https://ufuk.edemen-claude.workers.dev`) adsb.lol'a sorar (ODbL, atıf), yanıtı sadeleştirip oyuna verir. Anahtar Cloudflare'de gizli `LOL_ANAHTAR` değişkenindedir, depoya yazılmaz. Yanıttaki `kalan` günlük, `saat` saatlik haktan kalan, `kaynak` hata yazısıdır. Uygulamadaki adsb.lol (ODbL 1.0) atfını (`#ksFi`) kaldırma: başvuruda söz verildi.
- Bütün oyuncular tek kapıdan (`Kapi`, Durable Object) geçer. Yalnız `SITE` listesindeki siteye ve şu yollara (`point`, `hex`, `callsign`, `ray/nl`) yanıt verir.
- Bütün uçak istekleri `uckIste` ile gider (`radar.js`). Ara sunucu üç kez susarsa 5 dakika AvioADSB'ye dönülür. Site ya da alan adı değişirse `SITE`'yi de değiştir.
- Yayın: Cloudflare'deki `ufuk` programı bu depoyu izler; `main`'e her gönderimde kökteki `wrangler.jsonc` ile kendiliğinden yenilenir. O dosyayı silme ya da taşıma: bulamazsa bütün siteyi yayınlar, ara sunucu durur. Yerel deneme: `cd kaynak/sunucu && npm i && npx wrangler dev`.
- Evde alıcı çalıştırıp AvioADSB üye anahtarı almak da bir yoldur (ayda 10.000). Anahtarı depoya koyma; hesap ya da adres çoğaltarak sınır aşma.

### 7.24 Hayalet uçuş (`hayalet.js`)
- Her normal uçuş (okul, tur, uzay ve Claude sayfası hariç) oyun saatiyle (`F.t`) kaydedilir. Uçak inip durunca `defYaz` → `hayBitir` kaydı seyreltip koda çevirir; son 20 kod oyuncuya ayrı `ufuk.hayalet`'tedir. Gönderme tuşu bitiş kartında, molada ve defterde seçili uçuştadır.
- Kod adresin `#h=` parçasındadır (en çok ≈1800 harf), sunucuya gitmez. İçinde oyuncunun adı, rota, uçak ve kuyruk rengi vardır. Biçimi değiştirirsen sürüm baytını artır ve eski bağlantıları okumayı sürdür. `hayCoz` dışarıdan gelen veriyi okur: denetimlerini gevşetme.
- Bağlantıyı açan aynı uçakla, hayaletin pistinden kalkar ve onun pistine iner (`hayPist`). Hayaletin saati koşu başlayınca başlar (`F.hayZ`), zaman hızı ve "Varışa atla" ikisini birlikte ilerletir. Havada başlayan kayıtta oyuncu da ilk noktadan başlar. Yarım kalan uçuşta hayalet de saklanır.
- Yakındaki hayalet gerçek yerinde değil, oyuncunun sağ önünde çizilir (`hayTick`); aynı rotada iki uçak üst üste binerdi. Modeli `t_<id>.glb`'dir, bu yüzden 13 uçağın da hafif modeli vardır.
- Yarış, puan, sıralama ekleme. Çok oyunculu değildir: iki oyuncu aynı anda çevrimiçi olmaz.

### 7.25 Kuleden izleme ve kapıdan canlı kalkış (`kule.js`, `izle.js`)
- **Giriş:** "Gerçek uçuşlar" ekranının "Kule ve kalkış" bölümü (`kulSekme`, `kulListe`). Tek çevre sorgusu (10 deniz mili) hem kuleyi hem rotası bilinen kalkacakları verir. `KUL_YER` hazır düğmelerdir: yerdeki uçakları alıcıların iyi gördüğü havaalanları. Arama kutusu (`kulBul`, `kulSecYer`) pisti olan her havaalanını açar; son üç arama `ufuk.kule`'dedir. Aramak sorgu harcamaz, seçmek bir sorgu harcar. Türkiye'de yerdeki uçaklar neredeyse hiç görünmüyor (İstanbul'da yalnız havadakiler).
- **Kule:** `F.uzay` ve `F.kule` birlikte doludur; `tick()` yalnız `kulTick`'i çağırır, uçuş kodu çalışmaz. `F.uzay`'a bakan yeni kod yazarsan kuleyi de düşün. Kamera kuleden (82 m), pist kenarından ya da uçağın yanından bakar; sürükleme `kulSur`, dokunup seçme `kulDokun`, kart `#kulK`.
- **Hareket:** uçaklar 26 sn geriden, bildirdikleri noktalardan geçen eğride yürür (`kulNokta`, `kulYer`, `kulYurut`); nokta eklenince sıçramaz, fark yavaşça kapanır (`kulKay`, `kulKapa`). Yerde burun yönü `true_heading`'dir (`kulYon`), `track` yanlıştır; geri itilirken yol burnun tersidir (`kulGeri`). Koşudaki uçak daha pistteyken "havada" bildirir, `kulKosu` düzeltir.
- **Sorgu hakkı:** kulede 15 sn'de bir, hak azaldıkça 20 ve 30 sn; günlük 60 ya da saatlik 25 kalınca durur, 20 dakikada bir "Hâlâ kulede misin?" sorulur, sayfa gizliyken istek gitmez. Bu sınırları gevşetme.
- **Çizim:** `t_<id>.glb` modelleri, tekerleri kodla çizilir ve `u_tk` ile gizlenir (`mdTekYap`). En çok 14, 24 ya da 40 uçak. Adı yazmayan park etmiş uçaklar oyunun süsüdür (`meydan.js`); gerçeğin yerine konmaz, gerçek gelince `mdBosalt` ile kalkar. Havayolu boyası ve logosu koyma.
- **Canlı kalkış (`kkBasla`, `gzKalkis`, `GZ.kk`):** uçuş kapıda ya da takside başlar (`startFlight(...,{yer,ger})`), uçak 14 sn geriden gerçeğinin yolunda taksi yapar, koşar, havalanır; 130 m'de `gzStep` sürdürür. Sorgu kapıda beklerken 28, takside 9, koşuda 5 sn'dir; aynı yanıt çevredeki gerçek uçakları da gösterir (`kulUcus`). Sinyal kesilince, hak azalınca ya da "Taksiyi atla" denince `kkBirak` ile otopilot yapar.

### 7.26 Uçuşlarım (`kayitli.js`)
- "Gerçek uçuşlar" ekranının ortadaki bölümü (`kulSekme('kayit')`). Oyuncu uçuş numarasını ve isterse bir ad yazar; arama sonucundaki "Uçuşlarıma ekle" tuşu da buraya getirir. En çok 20 kayıt, oyuncuya ayrı `ufuk.ucuslar`'dadır (`KISISEL`), sunucuya gitmez.
- Liste açılınca kaynağa sorulmaz; yalnız dokunulan uçuş `gerBul` ile aranır, sonuç 60 sn saklanır. Bütün listeyi kendiliğinden yenileme: sorgu hakkı ortaktır.
- Satırda son bakışın saati ve o andaki durum yazar (12 saat). Kesin bulunmayan uçuşta (`kesin` yok) "aynı hatta … uçak vardı" denir, kalan süre yazılmaz. Yerdeki uçağın havaalanı `kayYer` ile bulunur, "Kuleden bak" oraya götürür.

### 7.27 Yolcu olarak uçma (`yolcu.js`)
- Ana ekrandaki `#bYolcu` ve "Gerçek uçuşlar" ekranındaki "Yolcu ol" kutusu (`opt.gerY`) koltuk ekranını (`#koltukS`) açar; seçim `YLC.bek`'e konur, `startFlight` içindeki `yolKur` alır. Seçilen koltuk oyuncuya ayrı `ufuk.koltuk`'tadır, yarım kalan uçuşta da saklanır.
- `F.yol` doluyken kumanda hep otopilotta (ya da canlı izlemede) kalır: `setAuto(false)` çalışmaz, kumanda tuşları `#hud.yolcu` ile gizlidir, pas geçme ve acil durum yoktur. Moladan "Koltuk değiştir" ve "Pilot koltuğuna geç" (`yolPilot`) seçilir. Turda, okulda, uzayda yoktur.
- `YOL_PL` uçağın bölümlerini, koltuk dizilişini ve sıraların gövdedeki yerini (`z`) verir. Kabin modeli gövde boyunca kaydırılır (`F.yol.z`, `kbTaban`), böylece kanat pencerede doğru yerde görünür; sağ koltuk solun aynasıdır (`kbGoz`, `yan`). Yalnız cam kenarı seçilir. Tabloda olmayan uçakta koltuk sorulmaz, misafir koltuğuna oturulur. Dev uçağın süiti aynalanmadığından tek koltukludur.
- Yerden başlayan uçuşta koridordan yürüyüp oturulur (`yolYuru`, 6,4 sn; dokununca atlanır, "hareketi azalt" açıksa yoktur); uçak o sırada bekler, canlı kalkışta beklemez.
- `yolKemer` kemer ışığını yönetir: kalkış, alçalma ve türbülansta yanar, o sırada ikram kapalıdır. `yolTick` anonsları, gece kabin ışığını (`F.yol.l`, `kbTick`'te lamba çarpanı) ve okuma ışığını (`#bOkuma`) yürütür. İkram çizimleri koddur (`yolResim`), dosya yoktur; alkol ekleme (çocuklar da oynuyor).

### 7.28 Üstümden geçen uçak (`ustum.js`)
- "Gerçek uçuşlar" ekranındaki `#bUstum` açar (`#ustumS`). Konum ve hareket izni "Gökyüzüne bak" dokunuşunda istenir (iOS izni ancak dokunuşta sorar). İzin yoksa havaalanı yazılır; sensör yoksa gökyüzü sürüklenir.
- **Gizlilik:** oyuncunun yeri yalnız bellektedir. Kaynağa 0,1 dereceye yuvarlanmışı sorulur, yön ve uzaklık cihazda hesaplanır. Konumu saklama, tam halini gönderme.
- **Pusula (`ustOlay`, `ustDurus`):** iOS'ta `alpha` rastgele bir yönden sayar, `webkitCompassHeading` ile telefon dik değilken ayarlanır; Android'de `deviceorientationabsolute`. Manyetik sapma `ustSapma`'dadır. Kalan kaymayı oyuncu gökyüzünü sürükleyerek düzeltir (`UST.duz`).
- Uçaklar gecikmesizdir (`ustKonum`, `gzGec()` düşülmez). Sorgu 20 sn'de bir, hak azalınca 45; 4 dakikada ya da günlük 60, saatlik 25 kalınca durur. Bu sınırları gevşetme. Rota yalnız seçilen uçak için aranır.
- Telefonda bu ekran açıkken dünya çizilmez (`ustDunya`); kapanan her yol `ustKapat`'tan geçmelidir.

### 7.29 Zor inişler (`inis.js`)
- "Turlar ve zor inişler" ekranının ikinci sekmesi (`turSekme('zor')`). `ZORLAR` tablosu: havaalanı, pist yönü, uçak, hava, rüzgâr, süzülüş eğimi (`eg`), yol noktaları, son düzlük (`son`). Yeni iniş ya da yol değişikliğinden sonra `node test/zor_yol.mjs [id]` (gerçek arazi indirir) ve `t135.py inis` çalıştır.
- Uçuş tur gibi başlar (`startFlight(...,T)`), sonra `zorKur` varışı aynı havaalanı yapar. `F.zor` doluyken evre `nav` iken `zorPilot` yolu izler, son düzlükte oyunun kendi `final` evresi indirir; eğim `F.plan.egim`'dir. Süzülüşe .0524 yazan yeni kod eklersen onu kullan.
- Elle uçarken `#ils` göstergesi yolu gösterir (`zorIls`), gökyüzünde kapılar çizilir (`zorKapi`). Pas geçme, yoldan uzaklaşıp otopilotu açma ve moladaki tuş `zorSar` ile baştan başlatır.
- Hava ve saat `TUR.eski` ile geçici değişir. Acil durum, rehber, hayalet, defter ve yarım uçuş kaydı yoktur. Puan ve sıralama ekleme; kartta yalnız inişin yumuşaklığı, pist başından ve orta çizgiden uzaklık yazar.

### 7.30 Gece gökyüzü (`gokyuzu.js`)
- Yıldızlar (5,35 kadire kadar 2416) ve takımyıldız çizgileri `veri/gok.json`'dadır; `araclar/gokyuzu/yaz.py` d3-celestial'dan (BSD-3, atfı Ayarlar > Kaynaklar'da, kaldırma) üretir. Gezegenler ve ay `gokCisim`, dünyanın dönüşü `gokDon` ile hesaplanır (gerçeğe 0,1 dereceden yakın). Doku indirilmez, eski yıldız fotoğrafı uçuşta kullanılmaz.
- Hepsi tek `DrawCommand`'dır ve `scene.skyBox` yerine geçer; bu yüzden arazi, kabin ve kokpit önünü kapatır. Her köşenin türü `a_k.z`'dedir (0 yıldız, 1 çizgi, 2 samanyolu, 3 gezegen, 4 ay, 5 kutup ışığı, 6 ad). Çizgi ve adlar tamponun sonundadır, `opt.gok` `'2'` değilse çizilmez.
- Kabinde yukarı bakınca göz camın alt kısmına iner ve cama yaklaşır (`kbGoz`), yoksa küçük pencereden gökyüzü görünmez; gece bakış kendiliğinden biraz yukarıdadır (`KB.gc`).
- Saat (`gokMs`): "Şu an"da gerçek an; "Akşam" ve "Gece"de bugünün o yerdeki akşamı ve gece yarısı. "Gündüz"de ve kapalı havada (`HV.gok`) gökyüzü görünmez.
- Kutup ışığı oyunun canlandırmasıdır, gerçek uyarılara bağlı değildir; ekrandaki açıklamayı kaldırma. Manyetik enleme göre çıkar, "Akıcı"da yoktur. Ay 2,5 kat büyük çizilir.
- Güneş diski Cesium'unkidir, yalnız güneş alçakken açılır. `uzSahne` önce `gokBirak` çağırır: uzay kendi yıldız dokusunu kullanır.
- Rehber gök cisimlerini `gokBul` ile anlatır (`GOK_SOZ`, üç dilde); yolcu yalnız kendi penceresinin yanını duyar. Yeni metni üç dilde de yaz.

### 7.31 Görevler (`gorev.js`)
- "Turlar ve görevler" ekranının üçüncü sekmesi (`turSekme('gorev')`). `GOREVLER` tablosu: uçak, başlangıç, yol, hedefler (`hd`). Uçuş tur gibi başlar (`gorKur`), serbest uçuştur (`F.to` yok); otopilotu `gorPilot`'tur ve üç görevi de kendisi bitirir. Yolu olan görev kapalı turdur, iş bitene kadar döner. Yol değişirse `node test/gorev_yol.mjs` (gerçek arazi indirir) ve `t139.py oto` çalıştır.
- **Yangın:** `su` göl daireleridir. Deniz uçağı orada suya değince iniş sayılmaz, depo dolar (`gorSu`). **Kurtarma:** dağcının 50 m yakınında, 65 m'den alçakta ve yavaşken halat iner. **Koli:** paraşütle düşer. Düşeceği yer `gorDus` ile hesaplanır; elle uçarken sarı halkadır, isabet edecekse yeşile döner. Bırakma tuşu `#bGor`, klavyede F.
- Üstteki kart (`#gorevK`) hedefin yönünü ve yapılacak işi yazar (`gorHud`). İşaretler, ambulans, dağcı ve koliler kodla çizilir (`GOR_CIZ`); alev, duman ve su `gorAtes`'tedir. Hepsini `gorSil` siler.
- Başaramamak yoktur: ıskalayan yeniden dener. Puan ve sıralama ekleme. Acil durum, rehber, hayalet, defter ve yarım uçuş kaydı yoktur.
- `gorBos`: havada başlayan uçuşta arazi kabaca yüklüyken zemin yüzlerce metre yüksek görünebilir; o sırada yere değme sayılmaz (görev, tur ve zor inişte).

### 7.32 Dünya turu (`dunya.js`)
- "Turlar ve görevler" ekranının dördüncü sekmesi (`turSekme('dunya')`). Kayıt oyuncuya ayrı `ufuk.dunyatur`'dadır; cihazda en çok bir tur durur. Başlanmış turda ana ekranda `#dtDevam` tuşu çıkar (yarım kalan uçuş varsa önce o).
- Etap yalnız buradan başlayan uçuştur (`F.dt`, `dtKur`; yarım kalan uçuşta da saklanır). `defYaz` inince `dtInis`'i çağırır: nereye inildiyse tur oradan sürer, havaalanı dışı sayılmaz. `defYaz`'ın atladığı uçuşlar (okul, zor iniş, görev, uzay) etap olmaz.
- Tur, işaretli boylam toplamı (`w`) tam bir çevrim yapıp başlanan havaalanına dönülünce biter; gidip aynı yoldan dönmek bitirmez. Öneriler (`dtOneri`) seçilen yönde yakın, orta ve uzak şehirlerdir (`DT_YER`, Türkçe adları `DT_AD`), sona yaklaşınca başlangıç da önerilir. Puan, süre yarışı ve sıralama ekleme.

### 7.33 Yakıt (`yakit.js`)
- Ayar `opt.yak` (`'1'` gerçekçi, varsayılan; `'0'` sınırsız), yükleme `opt.yakD` (`oto`, `dolu` ya da yüzde), ana ekrandaki `#bYakit` tuşundan seçilir. `YAK` tablosu depo, seyir tüketimi ve süzülme oranıdır; yeni uçak eklenirse satırını yaz, yoksa o uçakta yakıt olmaz.
- `F.yk` yalnız normal uçuşta doludur. Yolculuk, tur, okul (kendi yakıtı var), zor iniş, görev, gerçek uçuş ve hayalet uçuşta boştur; her kullanımda `F.yk`'yi denetle.
- `yakGerek` yolun yakıtını hesaplar, `yakStep` yakar. İkisinin uyumu ve yedeğin kalması `t141.py yol` ile denetlenir; uçak performansı ya da otopilotun hız kuralları değişirse çalıştır.
- Menzil yetmiyorsa `yakRota` uçuşu ara havaalanına çevirir, asıl varış `F.yk.son`'dadır; varış kartındaki tuş oradan devam ettirir. Dünya turunda mola bir etap sayılır. Uygun yer yoksa o uçuşta yakıt kapanır ve söylenir.
- Yakıt azalınca acil durum kartı (`tip:'yakit'`) çıkar; `opt.acil` kapalı olsa da çalışır. Bitince motorlar durur: uçakta `suzPilot`, helikopterde `yakOto`.

### 7.34 Kaza fiziği (`kaza.js`)
- Ayar `opt.kaza` (`'1'` gerçekçi, varsayılan; `'2'` patlamasız; `'0'` eski kart). Yalnız elle uçarken olur; otopilot ve okul dışındadır. Binalara çarpma yoktur.
- Karar `kazaMi`'dedir (alçalma hızı, yatış, yamaç). Hafifinde teker kırılır (`F.kir`, `F.belly`), ağırında `F.kz` dolar: `step()` yalnız `kazaStep`'i, `place()` yalnız `kazaYer`'i çağırır. `F.kz`'yi yalnız `kazaSil` temizler; uçuşu değiştiren yeni kod da onu çağırmalı.
- Parçalar aynı GLB'nin üç kopyasıdır (geometri ortak, bellek az artar), yere sert yaklaşırken `kazaHazirla` ile önceden kurulur. Hangi bölgenin çizileceğini boya gölgelendiricisindeki `u_km`, `u_kb` belirler. Değme noktaları `kzBolge`'dedir.
- Geri sarma: saniyede bir kayıt (`KZ_AL`), süre çarpma anından geriye sayılır. `F`'ye uçuşu etkileyen yeni alan eklersen listeye yaz.
- **Patlama (`kzPatla`, `kzYan`; kullanıcı istedi):** karada, depoda yakıt varken (planörde yok), uçak parçalanınca ya da çok sert çarpınca. Alev, duman ve is koddur; enkaz 24 saniyede söner. Yaralı, kan ve ceza ekleme (çocuklar da oynuyor); karttaki "Kimseye bir şey olmadı" sözünü kaldırma.

### 7.35 Uçak gemisi (`gemi.js`)
- "Görevler" sekmesindedir (`gemListe`): gündüz ve gece. Uçak `savas`, yer Antalya Körfezi (`GM_YER`). Gemi, vinçler ve görevliler koddur, CinAir'in kendi tasarımıdır. Silah ve savaş ekleme (çocuklar da oynuyor).
- `F.gemi` geminin yeri, yönü ve sallanmasıdır; `gemSur` ilerletir, uçak güvertedeyken `gemYer` `step()`in yerine geçer (`ev`: bekle, firlat, tir, ruz, son, halat, kos, dur). `gemXZ` gemiye göre yer verir; güverte ve halat ölçüleri `GM_*` sabitleridir.
- Son yaklaşmada `gemYardim` kolu bırakan oyuncuyu süzülüşte tutar. Alçak, yandan ya da halatı kaçıran geliş pas geçer; gemiye çarpma yoktur, denize değince baştan başlatan kart çıkar.
- `gosVar()` gemi, akrobasi ve balon için ortaktır: acil, rehber, hayalet, defter, yakıt, kaza ve yarım uçuş kaydı bunlarda yoktur.

### 7.36 Akrobasi gösterisi (`akrobasi.js`)
- "Görevler" sekmesindedir (`akrListe`): dersler, gösteriyi izleme, serbest uçuş. Uçak `akrobasi`, yer Selçuk Efes (`AKR_YER`, LTFB).
- `step()` yalnız `akrStep`'i çağırır: duruş burun (`f`) ve tepe (`u`) vektörleridir, `F.hdg/pit/roll` onlardan türetilir. Takip kamerası `F.akr.kh`'ye bakar, yoksa taklada ters döner.
- `AKR_H` hareketlerin adım listesidir; öğretmen de oyuncu da aynı adımları uçar. Yeni hareketi buraya yaz, `t144.py` hepsini ikisiyle de dener. Hareket bitince kol bırakılana kadar o yönde sayılmaz (`kx`, `ky`); yere yaklaşınca uçak kendini toplar, kaza yoktur.
- Duman billboard'dur (Akıcı 220, telefon 460, masaüstü 760), çok yakında saydamlaşır. Puan ekleme.

### 7.37 Kule görevlisi (`kulgor.js`)
- "Görevler" sekmesinden (Antalya sakin, İstanbul yoğun) ya da "Kule ve kalkış" bölümünden seçilen her havaalanında açılır (`kgAc(kod,kip)`; `sakin`, `yogun`, `canli`). Kule sahnesinin üstünde çalışır: `F.kg` doluyken `kulTick`, `kgTick`'i yürütür; çizim, kamera ve seçme `kule.js`'nindir (`KUL.U`). Arayüz sınıfı `#hud.kgor`'dur (`.kg` kokpitindir).
- Tek pist kullanılır (`kgPist`): iki yönde de taksi yolu olan en uzun pist. Taksi yolları haritada yoksa görev kurulmaz ve söylenir.
- Evreler (`q.ev`): `gel > son > rule > cik > park`, `kapi > taksi > hiza > kos > tir`. Komutlar `kgTuslar` ve `kgEmir`'dedir; yeni komut eklersen `KG_EMIR` ve `KG_S`'ye iki dilde de yaz.
- Kaza olmaz: izinsiz ya da pist doluyken gelen pas geçer, yakın trafik varken kalkan bekler, havada yaklaşan iki uçaktan arkadaki yükselir (`kgYakin`). Puan, süre ve ceza ekleme.
- **Gerçek uçaklarla:** 40 deniz mili çevre dakikada bir sorulur (`kgCanli`; hak azalınca durur, sınırı gevşetme). Buraya gelen ve kalkmaya hazırlanan gerçek uçaklar gerçek yerlerinden bir kez devralınır, sonra oyuncunun sözüne uyar; ekrandaki "gerçek uçaklara etkisi yoktur" sözünü kaldırma. Boş kalınca oyunun uçakları (`CNR`) gelir.
- Hareket, taksi ya da sıklık değişirse `t147.py oyna` çalıştır (`GERCEK=1` gerçek haritalarla).

### 7.38 İstediğin yere git (`gez.js`)
- Ana ekrandaki `#bGez` arama kutusunu `field='gez'` ile açar: yer adı, koordinat, "Haritadan seç" (`GEZ.sec`), "Bulunduğum yer". Seçilen yer `GEZ.n`'dir, ana ekranda "Nereden"in yerine geçer (`gezBas()`); başka uçuş başlayınca `startFlight` siler. Yerden kalkış yoktur, uçuş hep havada başlar.
- Arama önce `u/rehber.json`, sonra Wikidata (CC0, ticari kullanıma da açık): yazma durunca iki istek, aynı anda tek arama, hata olunca `retry-after` kadar bekleme. Bu sınırları gevşetme. Konum kaydedilmez ve kaynağa yazılmaz. Son beş yer oyuncuya ayrı `ufuk.yerler`'dedir.
- `F.gez` doluyken ve varış yokken otopilot yeri solunda tutup döner (`gezPilot`), kamera yere bakar (`turYaw`). Molada en yakın uygun havaalanına iniş seçilir (`gezIn`). `F.from` en yakın havaalanıdır, yalnız rüzgâr ve kayıt için kullanılır. Uçak hızı ya da yatışı değişirse `t148.py don` çalıştır.

### 7.39 Canlı deniz (`deniz.js`, `dzgeo.js`)
- **Kaynak:** Open Waters AIS (`ais.openwaters.io`), tarayıcıdan doğrudan okunur, anahtar yoktur. Yalnız kişisel ve ticari olmayan kullanım ücretsizdir; uygulama ticari olursa ücretli plan ya da başka kaynak gerekir. Atıfları (Open Waters AIS, AISHub, ODbL 1.0; kart, liste ve Kaynaklar) kaldırma, veriyi ara sunucudan yeniden dağıtma.
- **Sorgu:** çevre 60 sn'de bir (yer çok değişince en az 15, boş denizde 120), yalnız alçakta; izlenen gemi 20 sn'de bir; geçtiği yol dokununca bir kez. IP başına dakikada 20 liste ve 12 yol hakkı vardır, kutu 100 derece kareyi geçemez, 429'da `retry-after` beklenir. Sayfa gizliyken ve duraklatılmışken istek gitmez. Bu sınırları gevşetme.
- **Kapsama:** yalnız kıyıdaki alıcıların gördüğü gemiler vardır; açık deniz ve Antalya çoğu zaman boştur. Gelecekteki rota yayımlanmaz: sarı çizgi geçtiği yoldur (küçük gemide 3, büyükte 24 saat), varış kaptanın yazdığıdır. Beş harfli liman kodu Wikidata'da aranır (P1937).
- **Oyunun tekneleri:** yakında üçten çok gerçek gemi yoksa eklenir, adları `CNR` ile başlar, yeşil yazılır; gerçeklerle karıştırma.
- **Hareket:** gemi son bildirdiği yön ve hızla en çok 300 sn (kısa gemide 150) yürütülür, yolu karaya çıkıyorsa kıyıda durur (`dzUlas`). Çevredekiler tek modeldir (`dzYap`: gövde, köpük, ışık; en çok 70, 170 ya da 380 gemi), hareketi köşe gölgelendiricisi yürütür; 70 sn'de bir ya da yer değişince yeniden kurulur, eskisi yenisi hazır olunca silinir. Su yüzeyi her yerde 0 değildir (Rotterdam limanı −5 m), yüksekliği `dzZem` verir.
- **Modeller:** `araclar/gemi/gemi.py` (bpy, CinAir'in kendi çizimi, GPL değil) 16 gemiyi üç ayrıntıda kurar ve gölgeyi köşelere pişirir. Üret: `cd araclar/gemi && ../../.bvenv/bin/python gemi.py [id,id]`, sonra `python gemi.py paket` (toplam ≈15 sn). Çıktı: `u/gemiler.bin` (çevredekiler, 340 KB) ve yalnız izlenen gemi için inen `u/g_<id>.bin`. Sıkıştırılmıştır, `DecompressionStream` ile açılır. Doku yoktur: malzemenin numarası köşededir, boyasını `DZ_FS` çizer; numaralar `gemi.py` ile `DZ_FS`'te aynı olmalı. `dzCiz` modeli geminin gerçek boy ve enine uydurur. Şirket rengi ve logosu koyma, askerî gemi silahsız sade gemi olarak çizilir.
- **Rota:** sarı çizgi kendiliğinden çıkmaz (kullanıcı istedi). Gemiye dokununca çıkar, yeniden dokununca kapanır; `dzSefer` yalnız son seferi bırakır, yoksa gidip gelen vapurda üst üste çizgiler olur.
- **Tuzak:** genel `F` uçuş nesnesidir; bir işlevde bildirmeden `F=` yazarsan uçuş bozulur.
- **İzleme:** "Gerçek uçuşlar" ekranının "Gemiler" bölümü ya da gemi kartındaki tuş (`dzBasla`). Helikopter geminin başında döner (`F.gez.gem`, `gezPilot`); gemi ayrı modeldir (`DNZ.T`) ve kameradan önce yürütülmelidir (`dzOnce`), yoksa görüntü titrer. Yarım uçuş kaydına yazılmaz.
- **Kıyı dalgası:** `yer.js` su gölgelendiricisinde, su maskesinin kıyı şeridinde (`elevGrid`) yürüyen köpüktür.

### 7.40 Ünlü yapılar (`unlu.js`)
- 14 yapı: Ayasofya, Sultanahmet, Süleymaniye, Galata, Kız Kulesi, Anıtkabir, Giza piramitleri, Kolezyum, Pisa, Tac Mahal, Özgürlük Heykeli, Empire State, Burj Khalifa, Big Ben. Eyfel ve köprüler `yapi.js`'dedir.
- **Tablolar:** `UNY` (app.js, `elevTile`'ın içinde kalmalı, işçi de kullanır): enlem, boylam, yön, zemin yüksekliği, altı düzlenecek daireler. `UNSIL` aynı yerdeki harita binalarını kaldırır. `UN_IS` gece ışığı ve görünme uzaklığı. `UN_AD` "İstediğin yere git" ekranındaki hazır liste. `UNY` sonra tanımlandığı için `unlu.js`'in üst düzeyinde kullanılamaz, `unKur` ilk karede okur.
- **Yükleme:** 14 km (piramitler 20) yaklaşınca `u/y_<id>.bin` iner; yakın ve uzak hal birlikte gelir, bellekte biri durur. Uzaklaşınca, "Binalar" kapanınca, uzayda ve ana ekranda silinir.
- **Modeller:** `araclar/yapi/yapi.py` (bpy, CinAir'in kendi çizimi, GPL değil; `gemi.py`'nin yardımcılarını kullanır). Üret: `cd kaynak && .bvenv/bin/python araclar/yapi/yapi.py [id,id]`, sonra `yapi.py paket [id,id]`; dörde bölüp aynı anda ≈1–2 dk. `iz.json` ayak izleri OpenStreetMap'tendir (ODbL). Doku yoktur: malzeme ve renk numarası köşededir, `UN_FS` çizer; numaralar iki dosyada aynı olmalı.
- Big Ben'in saati Londra'nın gerçek saatini gösterir (`unSaat`). Yeni yakın zaman binalarında (Burj Khalifa gibi) ticari kullanımda görüntü izni gerekebilir.

### 7.41 Sıcak hava balonu (`balon.js`)
- "Görevler" sekmesindedir (`balListe`): pilot uçursun ya da ben uçuracağım. Yer Kapadokya (`BAL_YER`), saat gün doğumundan hemen sonra (`opt.tod` `'safak'`, ayarlarda yoktur, `TUR.eski` ile geri gelir).
- `F.bal` doluyken `step()` yalnız `balStep`'i çağırır. `P` helikopterden türetilir ama `F.model` hiç gösterilmez; balon `BAL.m`'dir. `R.w` balonun sıcaklık fazlasıdır: alev artırır, zamanla ve "Hava boşalt" ile azalır, dikey hız onu geriden izler.
- Yatay hareket yalnız rüzgârdır: `BAL_RUZ` her yüksekliğin estiği yönü verir, alçakta da yön değişmelidir, yoksa tarlaya dönmek 20 dakika sürer. `balPlan` hem pilotun hem üstteki ipucunun aklıdır; önce manzara için yükselir (`R.gy`), sonra `BAL_TAR` tarlalarından birine, uzakta kaldıysa düz bir yere iner. Rüzgârı, tarlaları ya da fiziği değiştirirsen `GERCEK=1 t151.py ucus 0`, `1`, `2`, `3` çalıştır (aynı anda).
- Soldaki merdiven (`balMerdiven`) her yükseklikteki rüzgârı bakılan yöne göre gösterir; küçük haritadaki yeşil nokta şimdi alçalırsa ineceği yerdir.
- Kaza yoktur: sert değen balon seker, fazla eğimli yerde (`balIndi`) uçuş bitmez. Puan ekleme.
- Balonlar koddur (`balGeo`), doku yoktur; 63 numara metal, 60 kumaş gibi malzeme numaraları `BAL_FS`'tedir. Öteki balonlar (8, 16 ya da 24) aynı rüzgârla sürüklenir, oyuncuya sokulan yana kayar.

### 7.42 Canlı trenler (`tren.js`, `raygeo.js`, `trengpu.js`)
- **Giriş:** "Gerçek uçuşlar" ekranının "Trenler" bölümü (`kulSekme('ray')`, `rayListe`). `F.uzay` ve `F.ray` birlikte doludur; `tick()` yalnız `rayTick`'i çağırır. Şimdilik yalnız Hollanda vardır. Görünümler 16–20 (`RAY_G`), geçişler `rayGor`, seçim `raySec`.
- **Kaynak:** ara sunucunun `/v1/ray/nl` yolu (`sunucu/src/ray.js`), OpenOV'un canlı tarifesi (CC0). Dakikada birden sık sorma; gizliyken ve duraklatılmışken istek gitmez. Saat gelmezse trenler son bilinen saatleriyle yürür ve söylenir. Atıfları (OpenOV, OpenStreetMap) kaldırma. Cloudflare nesnesi 10 saniye boş kalınca belleğini yitirir; saatler ve son sorma anı bu yüzden kalıcı saklanır (`RayKutu`, `depo`), yoksa kaynak 429 verir. Denetim: `cd kaynak && node test/ray_kutu.mjs` → `sorunsuz 9`.
- **Yer hesaplanır:** trenler yerini yayımlamaz. İki durak arasındaki yer gerçek kalkış ve varış saatinden bulunur (`rayDurum`, `rayProfil`); ekrandaki "saatlerden hesaplanır" sözünü kaldırma. Yeni saat gelince fark `ds` yavaşça kapanır. Araya çok uzun süre yazılmışsa araç durakta bekler (`rayKalkis`).
- **Raylar:** `u/ray.bin` (OSM, ODbL; `araclar/ray/yaz.py`). `rgYol` iki durağın yolunu bulur, ilk ihtiyaçta hesaplanır (`RAY.sira`). `rgKalk` köprüleri yükseltir, `rgAcik` kısa tünelleri (gar çatısı altı) açık sayar. Birim ≈0,37 m, y güneye. Ağ ya da yol bulma değişirse `node test/ray_yol.mjs <ikililer.json>` çalıştır.
- **Zemin:** `RAY.duz` açıkken arazi, binalar ve raylar aynı yumuşatılmış yüksekliği kullanır (`rayGrid`, `rayYuk`), rayın geçtiği harita binaları kalkar (`rayBos`). Kapanınca hepsi yeniden kurulur (`rayBitir`).
- **Çevre:** `rayKur` 520–900 m yarıçapı tek ağa çizer (yaklaşık 260 m'de bir yenilenir): balast, ray, direk, peron, saçak, kemer (`rayKubbe`), bekleyenler. Tünel yerle aynı düzlemdedir, yalnız içindeyken çizilir; o sırada binalar ve yeryüzündeki setler gizlenir (`RAY.alt`, `TG.S.alt`). Yeraltı istasyonunun salonu `rayHol`'dur.
- **Modeller:** `araclar/tren/tren.py` (bpy, CinAir'in kendi çizimi, GPL değil). Üret: `cd kaynak && .bvenv/bin/python araclar/tren/tren.py [id,id]`, sonra `tren.py paket`. `s[0]` yakın, `s[1]` uzak haldir; karıştırılırsa yakında kaba model görünür. Doku yoktur: malzeme numaralarını `TG_FS` çizer, iki dosyada aynı olmalı. İşletici rengi ve logosu koyma; metro ve tramvayda hat rengi yalnız şerittir.
- **Uçarken:** Hollanda üstünde 2600 m'nin altında aynı trenler yerde görünür (`rayUcus`, ayar `opt.ray`), dokununca nereye gittiğini söyler.
- **Hata koruması:** `rayKare` hatayı yakalar (yakalanmazsa Cesium çizimi tümden durur, ekran donar). Yeni giriş yolu eklersen `t152.py`'deki düğmeyle giriş denemesine de ekle; doğrudan işlev çağıran test, haritanın donmasını kaçırmıştı.
- Claude sayfasında yoktur. Yeni ülke eklemek için ray ağı, durak listesi ve ara sunucuda saat kaynağı gerekir.

## 8. Testler

Testleri `kaynak/test` içinden çalıştır: `cd kaynak/test && python3 t28.py`. Her değişiklikten sonra en azından ilgili testleri, yayın öncesi aşağıdaki seti çalıştır.

| Test | Ne denetler | Beklenen |
|---|---|---|
| `t20.py` | 14 rota × park/pist, bütün uçak tipleriyle uçuş | `sorunsuz 28` |
| `t26.py` | Her uçak tipi, farklı havaalanları | `sorunsuz 40` |
| `t27.py` | Kalkış koşusu, pistte kalma | Satırlar `kosuda en fazla 18.5` civarı, hata yok |
| `t28.py` | Otopilot taksi>roll>climb>nav, elle iniş, otopilotla bitiş | `otopilot bitti true` |
| `t90.py` | Teker düğmesi, uçak tipine göre görünürlük | planörde gizli, jetlerde görünür |
| `t91.py` | Telefon, tablet ve yatay ekranda HUD ve görünümler | Hata yok |
| `t93.py <id,id>` | Kokpit ekran görüntüleri. `VIEWS='[(yaw,pitch,mod),...]' BEKLE=3000` | `m2.png` kolajı; gözle kontrol et |
| `t101.py` | Taksi sınırı | `enUzak=0.00m`, `tepeHiz=70` |
| `t102.py [gun\|gece]` | Harita kaynak yazısı ve alttaki tuşlar, 11 ekran boyutunda çakışmasın ve kesilmesin | `cakisma 0` |
| `t103.py <id,id> [ek]` | Kokpit camı, gece ışığı, canlı kamera; `s<ek>.png` kolajı | `cam True` (akrobasi `False`), dış görünümde `False`, `ok1..3 true` |
| `t104.py iz\|duman\|yansima [uçak]` | Uçuş efektleri; `e_<ad>_<uçak>.png` kolajı | iz: 5000 m `false`, 11000 m `true`, kokpit ve ana ekranda `false`; duman: `sonunda bulut 0`, akıcı `False` |
| `t105.py bak\|ucus\|elle` | Hareketli kanatlar; `bak` → `k_<uçak>.png` kolajı | ucus: kalkışta `flap 0.3`, seyirde `0`, inişte `flap 1 ... fren 1`; elle: sağa/sola ters işaretli |
| `t106.py akis\|bak\|ekran` | Uzay istasyonu; `bak` → `u_bak.png`, `ekran` → `u_e*.png` | akis: `canli saat True`, yer hızı ≈7,2 km/s, `ileri sarildi True`, `simdiye dondu True`, `ana ekran True`, `sonra ucus dargovde roll true true 0 Takip` |
| `t107.py [bak CYYT,VAID]` | Pist geometrisi; gerçek haritadan zor örnekler (`pist_ornek.json`) | `sorunsuz 10` |
| `t108.py akis\|bak [uçak]` | Teker kapakları; `bak` → `g_<uçak>.png` alttan kolaj | akis: `sorunsuz 7` |
| `t110.py` | Yükseklik verisi geç gelse de pistler araziye oturur; bozuk yükseklik noktası silinir; yeşil koy suyu | `sorunsuz 11` |
| `t109.py bolum dargovde\|genisgovde\|dev` | Bölüm tuşu (`bak genisgovde eko`, `bak dev biz` → o bölümün kolajı). `dev`de sıra Süit, Business, Ekonomi; `merdivenden cikinca` Süit olmalı | `koltukta` ikinci bölüm; son `sonraki`, `yeni ucus` ve `dosya gelmezse` ilk bölüm; `ayni anda tek model 1`, `tek bolumlu ucak` tuş gizli (`True`) |
| `t109.py akis\|bak [uçak]` | Yolcu kabini; `bak` → `i_<uçak>.png` kolajı | akis: koltuk ve koridor `[True, True, True, 0.03]`, `govde lambasi iceride False kanat ucu True` (helikopterde `False`), kargoda `yuruyus` boy 9.2→-9.3 giderken yan 0→1.68→0.3 civarı, takip `[False, False, True, 0.4]`, kabinsiz uçakta (test bir uçağın kaydını silerek taklit eder) menüde `False`, model gelmezse `[2, 'dargovde']`; `hata` yalnız bilerek yapılan `kabin 404` |
| `t111.py` | Klavye kısayolları, Esc, kokpitin bellekten çıkması, görüntü durunca yenileme tuşu | `sorunsuz 11` |
| `t112.py` | Uçuşa devam, yan tutulan telefonda ana ekran, klavye ipuçları; `d_*.png` | `sorunsuz 17` |
| `t113.py [id,id]` | Donma: bütün uçaklarda kokpit ve kabinde uçarken yeni çizim yüzeyi ve çevre haritası hesabı yok | `sorunsuz 26` |
| `t114.py akis\|bak [uçak]` | Radar ekranları ve öne bakan teker kamerası; `bak` → `rd_<uçak>.png` (`GERCEK=<klasör>` önceden indirilmiş gerçek veriyle) | akis: `sorunsuz 23` |
| `t115.py akis\|bak` | Hava trafiği; `bak` → `tr_bak.png` (`GERCEK=<a.json>` ile gerçek veri, `TOD=gece`) | akis: `sorunsuz 19` |
| `t116.py akis\|bak [gece]` | Hava durumu; `bak` → `hv_bak.png` / `hv_gece.png` kolajı | akis: `sorunsuz 16` |
| `t117.py ruzgar [id,id]\|akis\|bak` | Rüzgârda iniş (13 uçak, 4 yön), kolay/gerçekçi, pas geçme, konuşmalar; `bak` → `rz_bak.png`. `ruzgar`ı üç dört parçaya bölüp aynı anda çalıştır | ruzgar: `sorunsuz 52`, akis: `sorunsuz 24` |
| `t118.py` | Duraklayan uçuş: "Devam et" tuşu; kol, gaz, otopilot, tuş takımı ve eğimle sürdürme; `du_*.png` | `sorunsuz 11` |
| `t119.py kalkis\|inis\|akis` | Canlı havaalanı: pistte tek uçak, çarpışma yok, bekleme 60 sn'den az, ayar ve temizlik | `sorunsuz 12`, `12`, `14` |
| `t120.py [id,id]` | Eğimli pistte otopilot inişi (12 uçak, 6 eğim); üçe bölüp aynı anda çalıştır | `sorunsuz 72` |
| `t121.py akis\|bak <tur> [gun\|aksam\|gece]` | Manzara turları: 6 tur baştan sona, kumandayı alma, durak atlama, ayarların geri gelmesi; `bak` → `tr_<tur>.png` (`GERCEK=1` gerçek arazi ve binalarla, ağ ister) | akis: `sorunsuz 19` |
| `t122.py akis\|inis [id,id]\|suz [id,id]` | Acil durumlar: ayar, kart, elle uçuş, dil; 13 uçakta her olayda otopilot inişi; motorsuz süzülüş 8 yön ve rüzgârda. `inis` ve `suz`u uçaklara bölüp aynı anda çalıştır | akis `sorunsuz 17`, inis `47`, suz `48` |
| `t123.py ders [id,id]\|akis\|bak [en boy]` | Uçuş okulu. ders: öğretmen bütün dersleri uçurur; akis: dokunma, düğmeler, stall, geri sarma, ekran düzeni; `bak` → `ok_<en>.png` kolajı | ders toplam `sorunsuz 25`, akis `sorunsuz 43` |
| `t124.py` | Oyuncular ve uçuş defteri; `df_*.png` | `sorunsuz 27` |
| `t125.py akis\|bak\|rota [IST,AMS]` | Pencere rehberi: diller, kipler, ses, kapatma, bağlantısız durum; `bak` → `rh_bak.png`; `rota` bir uçuşta neyin nerede anlatıldığını yazar | akis: `sorunsuz 28` |
| `t126.py akis\|bak` | Gerçek uçuşu devralma: liste, yanlış rotayı eleme, başlangıç yeri, iniş, hak dolması, kalan süre; `bak` → `gr_bak.png` (`VERI=<a.json>` ile gerçek uçaklar, ağ ister) | akis: `sorunsuz 29` |
| `t127.py akis\|bak\|olc` | Canlı izleme: sapma, sorgu aralığı, hak bitmesi, canlı iniş, koşu ve taksi, pas geçme, kumandayı alma, Canlı'ya dönme; `olc` gerçek kayıtla (`VERI=<jsonl>`) sapmayı ölçer. `ARA=1` ara sunucu varmış gibi çalıştırır | akis: `sorunsuz 34`, `ARA=1` ile `36`. Uzun sürer, ikisini aynı anda çalıştır |
| `t128.py akis\|bak [uçak,uçak]` | Hayalet uçuş: kaydın sapması, bağlantı, çağrı kartı, yanında uçma, bozuk bağlantı; `bak` → `hy_bak.png` | akis: `sorunsuz 31` |
| `t129.py akis\|bak` | Uçuş numarasıyla bulma: bilet numarası, numarasız uçan şirket, yerde, inmek üzere, tanınmayan; `bak` → `no_bak.png` | akis: `sorunsuz 17` |
| `t130.py akis\|bak` | Gerçek uçuşta gerçek saat ve hava kutuları, ayarların geri gelmesi; `bak` → `gs_bak.png` | akis: `sorunsuz 13` |
| `t131.py kule\|kalkis\|ara\|bak` | Kule: liste, seçme, izleme, görünümler, hak bitmesi, temizlik; kapıdan canlı kalkış: taksi, koşu, tırmanış, sinyal kesilmesi, kumandayı alma; `bak` → `ku_bak.png` | kule: `sorunsuz 19`, kalkis: `sorunsuz 15`, ara: `sorunsuz 11` |
| `t132.py akis\|bak` | Uçuşlarım: ekleme, ad değiştirme, silme, arama, istek sayısı, kuleye ve uçağa geçiş; `bak` → `uc_bak.png` | akis: `sorunsuz 21` |
| `t133.py akis\|son\|bak [uçak] [gece]\|ekran` | Yolcu olarak uçma: koltuk, binme, kemer, anons, ikram, koltuk değiştirme; `son` kısa uçuş ve canlı uçuş; `bak` → `yl_<uçak>.png`, `ekran` → `yl_ekran1..3.png` | akis: `sorunsuz 27`, son: `sorunsuz 8` |
| `t134.py akis\|bak` | Üstümden geçen uçak: pusula ve eğim hesabı, izin yokken, yuvarlanan konum, seçme, süre dolması, binme; `bak` → `us_bak.png` | akis: `sorunsuz 25` |
| `t135.py akis\|inis [id,id]\|elle [id,id]\|bak` | Zor inişler: liste, kapılar, baştan alma, kart, ayarların geri gelmesi; `inis` otopilotla sekiz iniş (`GERCEK=1` gerçek arazi ve pistlerle, ağ ister), `elle` göstergeyi izleyen oyuncu; `bak` → `zi_bak.png` | akis `sorunsuz 19`, inis `8`, elle `4` |
| `t136.py akis\|bak [masa]` | Gece gökyüzü: yıldızların yeri, ayın evresi, kutup ışığı, rehber, bulut, gündüz ve uzay geçişi; `bak` → `gk_bak.png` | akis: `sorunsuz 22` |
| `t137.py` | Otopilottan çıkınca kol ve gaz görünür: her görünümde, okul, uzay, tur ve yolculuktan sonra | `sorunsuz 32` |
| `t138.py kalkis\|rota [AMS,GSP]` | Eğimli pistte elle kalkış, koşuda kumandayı alma, kısa sayılan sayfa; `rota` gerçek haritalarda taksi rotasının kaplamadan çıkmaması (ağ ister, ikişer havaalanına bölüp aynı anda çalıştır) | kalkis: `sorunsuz 16`; rota: her havaalanı `tamam` |
| `t139.py akis\|oto [yangin,kurtarma,koli]\|bak <id> [masa]` | Görevler: liste, su alma, bırakma, ıskalama, halat, kart, temizlik; `oto` otopilotla baştan sona (`GERCEK=1` gerçek araziyle, ağ ister, görevleri ayrı ayrı aynı anda çalıştır); `bak` → `go_<id>.png` | akis: `sorunsuz 26`, oto: görev başına `2` |
| `t140.py` | Dünya turu: başlama, öneriler, etap yazımı, kendi seçtiği yer, yarım etap, iki yön, tamamlama, oyuncu ayrımı; `dt_bak.png` | `sorunsuz 22` |
| `t141.py akis\|yol [id,id]\|bak` | Yakıt: yükleme, mola, gösterge, uyarı, bitme, süzülme, kayıt; `yol` otopilotla uzun yolda yakıtın yetmesi (uçaklara bölüp aynı anda çalıştır); `bak` → `yk_*.png` | akis: `sorunsuz 24`, yol: 13 uçak |
| `t142.py akis\|ucak [id,id]\|bak <uçak> [sert\|kanat]` | Kaza: teker kırılması, parçalanma, kanat değmesi, yamaç, suya iniş, patlama, geri sarma, ayar; `ucak` her uçakta sert çarpma; `bak` → `kz_<uçak>.png` | akis: `sorunsuz 24`, ucak: uçak başına `2` |
| `t143.py akis\|bak [gece] [masa]` | Uçak gemisi: mancınık, otopilot turu, dalgada iniş, halat kaçırma, pas geçme, denize değme, temizlik; `bak` → `gm_bak.png` | akis: `sorunsuz 35` |
| `t144.py akis\|gosteri\|bak [masa]` | Akrobasi: altı hareket öğretmen ve oyuncuyla, serbest uçuş, yere yaklaşma, duman, kart; `gosteri` baştan sona; `bak` → `ak_bak.png` | akis: `sorunsuz 41`, gosteri: `sorunsuz 10` |
| `t145.py akis\|bak [uçak]` | Eğimli yerde bütün tekerlerin yere değmesi (13 uçak), havalanınca düzelme, kaba karoda düz pist, karo etekleri; `bak` → `eg_bak.png` (gerçek Lukla, ağ ister) | akis: `sorunsuz 18` |
| `t146.py akis\|bak [ad]` | Deniz yüzeyi: dalgalar her yerde, çizgi yok; `bak` → `dz_<ad>.png` (altı yükseklik ve güneş yönü) | akis: `sorunsuz 5` |
| `t147.py akis\|oyna [AYT,IST] [sakin,yogun]\|bak` | Kule görevlisi: komutlar, izinsiz ve dolu pist, yaklaşan uçaklar, gerçek uçaklar, temizlik; `oyna` düzgün izin veren oyuncuyla 40 dakika (`GERCEK=1` gerçek haritalarla, ağ ister; `SN` saniye); `bak` → `kg_bak.png` | akis: `sorunsuz 32`, oyna: havaalanı ve kip başına bir |
| `t148.py akis\|don [id,id]\|bak` | İstediğin yere git: arama, istek sayısı, harita, dolanma, iniş, kayıt; `don` 13 uçakla yerin çevresinde dönme; `bak` → `gz_bak.png` (`GERCEK=1` gerçek araziyle, ağ ister) | akis: `sorunsuz 32`, don: uçak başına bir ve `hata yok` |
| `t149.py akis\|bak <yer> [gece] [masa]\|tip\|kosk\|kiyi <enlem,boylam> <yön>` | Canlı deniz: gelen gemiler, kart, yol, izleme, arama, hak dolması, oyun tekneleri, temizlik; `bak` → `dz_<yer>.png` (gerçek gemi ve arazi, ağ ister), `tip [i=0,1,2,3] [yw=açı] [gece]` 16 gemi çizimi (dörde bölüp aynı anda çalıştır), `kosk` kaptan köşkü, `kiyi` kıyı dalgası | akis: `sorunsuz 42` |
| `t150.py akis\|bak <id,id> [gece] [uz=2.4] [yon=30,-130]` | Ünlü yapılar: hazır liste, yaklaşınca yükleme, yakın ve uzak hal, düz zemin, gece ışığı, ayar, dosya gelmezse, Big Ben'in saati, temizlik; `bak` → `un_<id>.png` (`GERCEK=1` gerçek arazi ve şehirle, ağ ister) | akis: `sorunsuz 31` |
| `t151.py akis\|ucus [0,1,2,3]\|bak [masa]\|ekran` | Sıcak hava balonu: düğmeler, alev, rüzgâr, öteki balonlar, sert iniş, kart, temizlik; `ucus` pilotun baştan sona uçuşu (`GERCEK=1` gerçek araziyle, ağ ister); `bak` → `bl_bak.png`, `ekran` → `bl_ekran.png` | akis: `sorunsuz 30`, ucus: uçuş başına bir |
| `t152.py akis\|bak [süzgeç] [ist=Utrecht Centraal] [g=16,17] [gece] [masa]` | Canlı trenler: liste, arama, saate uyan hareket, rayda kalma, içine binme, istasyon, yeraltı, harita, saat gelmemesi, uçarken görünme, temizlik; `bak` → `ry_<ad>.png` (gerçek saatler, arazi ve şehir, ağ ister) | akis: `sorunsuz 34` |
| `t53.py` | Claude sayfası derlemesi, katı CSP altında | `[False, 'roll', True]`. Yalnız claude.ai ortamında çalışır: yerel Cesium dosyası, `havaalanlari.csv`, `u/*.json` ve `t/` karoları depoda yok. Claude Code'da bu testi atla |

- Testler sahte karolarla çalışır (`mock.js`, `harness.py`). Gerçek ağa çıkmaz.
- Başsız tarayıcı yavaştır; ekran görüntüsünde boş gösterge görürsen `BEKLE`'yi artır.
- Yeni özelliğe küçük bir test yaz. Örnek: dokunuş testleri CDP `Input.dispatchTouchEvent` ile çok parmak taklit edebilir. Bir parmağı bırakmak için `touchEnd` içinde yalnız o parmağı ver.

- **iPhone denemesi (GitHub'da):** `.github/workflows/iphone.yml`, oturum dalına bu dosya ya da `kaynak/test/ios/` değişikliği gidince çalışır; daldaki derlemeyi dener. `dene.py` iPhone simülatöründe Safari'yi, `webkit.py` Linux'ta Safari'nin motoru WebKit'i kullanır. Boş Mac bulunamazsa simülatör işi 15 dakikada iptal olur. Sonuç yazıları iş kaydındadır (`gh api repos/.../actions/jobs/<id>/logs`). WebKit'i ekransız (`HL=1`) çalıştır; ekranlı halde CSS perspektifi çizilmez, saatler kaymış görünür. Hiçbiri gerçek telefonun hızını ve belleğini göstermez.

## 9. Claude sayfası (claude.ai)

`python3 kaynak/build.py kaynak/cikti/web/index.html kaynak/veri/earth2k.jpg web` daha küçük bir derleme üretir. Bu derleme yerel Cesium dosyası, yerel havaalanı CSV'si ve JSON modeller kullanır. claude.ai'deki paylaşılan sayfa bu dosyayla güncellenir, ama yalnızca claude.ai sohbetinden. O sayfanın yanındaki dosyalar (`cesium-1.147.0.js`, `havaalanlari.csv`, `u/*.json`, `t/` karoları) depoda yok; Claude Code'da web derlemesi yalnız `index.html` üretir. Kullanıcı o sayfanın da güncellenmesini isterse bunu söyle.

## 10. Kullanıcının bugüne kadarki istekleri (hepsi yapıldı)

- Bütün havaalanları, çok sayıda uçak tipi, gerçek ve bulutsuz uydu görüntüsü; harita uçakla birlikte akar.
- Mini dünya haritasında yakınlaştırma; zaman hızı ×1, ×3, ×5, ×10 ve fazlası; A380 tarzı çift katlı uçak.
- Pist ışıkları, gece uçuşu, şehir ışıkları; uçak renk seçenekleri.
- Pistte kalma, hız kesip taksi; taksi yalnız havaalanı içinde.
- Gerçekçi uçak modelleri (çizgi film gibi olmasın). CinAir adı ve çınar logosu.
- Oyuncunun kendi havayolu adı ve logosu (yükleme dahil).
- 3B şehirler (bozulmadan), şehir üstündeki çizgilerin giderilmesi, akıcılık.
- Teker açma/kapama düğmesi (inişte ve kalkışta elle), uçak sesleri.
- Her uçağa ayrı ve gerçekçi kokpit (özgün stil), teker kamerası, eğimle kumanda.
- Kuşbakışında 3B uçak, kokpit geniş görünümü.
- Kapalı kokpit (dışarısı yalnız camdan), küçük uçak kokpitlerinin ayrıntılandırılması.
- Daha hızlı uydu görüntüsü; iPad çökmesinin giderilmesi.
- Eğim modunda ekranın dönmemesi; oyun açıkken ekranın kararmaması.
- Kol tutulurken ve eğim modundayken diğer tuşların çalışması.

## 11. Bilinen sınırlar ve açık fikirler

- Gerçek cihazda test edilemiyor. iPhone'daki bellek ve hız davranışını kullanıcıdan gelen ekran görüntüleriyle izle.
- Uydu karolarının hızı bağlantıya bağlı. Yüksek zaman hızında alçakta keskin karolar geç gelebilir; altta s2 mozaiği görünür.
- Ekran yönü kilidinde iOS'un kısa dönme animasyonu engellenemiyor.
- Wake Lock, pil tasarrufu modunda reddedilebilir.
