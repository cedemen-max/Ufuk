# CinAir Dünya Uçuşu

Gerçek uydu görüntüsü üzerinde uçulan basit bir uçuş uygulaması. Yaklaşık 72.800 havaalanı, 13 uçak tipi. Oyuncu kendi havayolunu da kurabilir: ad, simge ya da yüklediği logo uçaklara boyanır. Tek sayfa, kurulum gerekmez.

Elle uçarken iniş takımı oyuncudadır: inmeden önce Teker düğmesiyle tekerlekleri aç, kalkıştan sonra kapat (klavyede G). Tekerlekler kapalı inen uçak gövdesinin üstünde kayar. Otopilot açıkken tekerlekleri o yönetir.

Görünüm düğmesinden kokpit (her uçak tipine Blender ile yaptığımız ayrı 3B kokpit ve canlı göstergeler), teker kamerası, pencere ve kuşbakışı seçilir. Uçak sesleri cihazda anında üretilir; ayarlardan kapatılabilir. Telefonda Kumanda ayarından ya da kolun yanındaki düğmeden eğimle uçulur.

Uçak listesinin sonunda Uluslararası Uzay İstasyonu (ISS) da var: güncel yörünge verisiyle o an gerçekte neredeyse orada görünür ve Dünya'nın çevresinde durmadan döner. Dışarıdan, kubbe penceresinden, kiriş kamerasından ya da kuşbakışı izlenir; karanlık yarıda şehir ışıkları yanar.

Ticari olmayan kişisel bir projedir.

## Kaynaklar

- Havaalanları ve pistler: [OurAirports](https://ourairports.com/data/) (kamu malı)
- Pist, taksi yolu ve park yeri çizimleri: © [OpenStreetMap](https://www.openstreetmap.org/copyright) katkıda bulunanları (ODbL), [OpenFreeMap](https://openfreemap.org) üzerinden
- 3B şehirler: © OpenStreetMap bina planları ve yükseklikleri, OpenFreeMap üzerinden. Yüksekliği yazılmamış binalar çevresine göre tahmin edilir, duvar renkleri ve pencereler temsilidir, çatı görüntüsü uydu fotoğrafıdır. Üçgenleme: [earcut](https://github.com/mapbox/earcut) (ISC)
- Gece şehir ışıkları: NASA Black Marble uydu verisi (EOX üzerinden) ve OpenStreetMap yol ağı. Işıkların şehirlere dağılımı gerçek, tek tek lambalar temsilidir.
- Uçak modelleri: [FlightGear](https://www.flightgear.org), [FGMEMBERS](https://github.com/FGMEMBERS) ve [Flightradar24 fr24-3d-models](https://github.com/Flightradar24/fr24-3d-models), GPLv2. Ayrıntı: [u/KAYNAK.md](u/KAYNAK.md)
- Bulutsuz uydu görüntüsü: [EOxCloudless 2025](https://cloudless.eox.at), EOX IT Services GmbH (contains modified Copernicus Sentinel data 2025), CC BY-NC-SA 4.0
- Yakın plan görüntü: Esri World Imagery (Esri, Vantor, Earthstar Geographics ve GIS User Community)
- Arazi yüksekliği: [AWS Terrain Tiles](https://registry.opendata.aws/terrain-tiles/)
- Yedek harita: NASA Blue Marble
- Uzay istasyonunun yörünge verisi: [CelesTrak](https://celestrak.org), yedekte [Where the ISS at?](https://wheretheiss.at). İstasyonun 3B modeli bizim çizimimizdir
- 3B motor: [CesiumJS](https://cesium.com/platform/cesiumjs/) (Apache 2.0)

Yerde uçak yalnızca pist, taksi yolu ve apron üstünde gider; havaalanı dışına çıkamaz, taksi yolunda hız en çok 70 km/sa olur.

Bütün uçakların 3B bir iç mekânı vardır: "Pencere" yolcu koltuğundan dışarıyı, "Kabin" içeriyi gösterir. Dar ve geniş gövdeli uçakta ekonomi ile business, çift katlı dev uçakta süit, business ve ekonomi (alt kat) arasında "Bölüm" tuşuyla geçilir. Küçük uçaklarda misafir pilotun arkasındaki koltukta oturur. Kabinler bizim çizimimizdir.

Görünüm menüsünde "Kokpit geniş" pilot koltuklarının arkasından bütün kokpiti gösterir. Kuşbakışında uçak düz simge yerine gerçek 3B modeliyle görünür. Kokpit panelleri, tavan paneli ve FMS tuş takımları bizim çizimimizdir; gece yazılar ışıklı yanar. Kokpitler kapalı kabindir: dışarısı yalnız camlardan görünür, güneş ışığı pencereden içeri düşer. Uydu görüntüsü uçuş başında rota boyunca önceden indirilir; keskin karo gelene dek altta bulutsuz mozaik görünür.

## Geliştirme

Oyunun kaynak kodu `kaynak/` klasöründedir: uygulama parçaları (`kaynak/src`), tek dosyaya birleştirme (`kaynak/build.py`), testler (`kaynak/test`), kokpit ve uçak modeli araçları (`kaynak/araclar`). Sitedeki `index.html` bu kaynaktan üretilir; elle düzenlenmez. Ayrıntılı teknik belge: [CLAUDE.md](CLAUDE.md).

Uçuş havadayken yarım kalırsa (sayfa kapanır ya da yenilenirse) ana ekrandaki "Uçuşa devam et" tuşu seni aynı yere götürür. Bilgisayarda ilk uçuşta klavye tuşları ekranda görünür; H ile yeniden açabilirsin.

Oynayan kişi adını yazar, şifre yoktur. Uçuşlar, dersler, seçilen uçak ve havayolu o ada kaydedilir; "Uçuş defteri" gidilen yerleri haritada çizgilerle gösterir. Kayıtlar yalnız o cihazda ve tarayıcıda durur.

**Pencere rehberi:** uçarken altından ve yanından geçilen dağları, gölleri, şehirleri ve ünlü yerleri Türkçe, İngilizce ya da Hollandaca anlatır; yazı ve ses ayrı ayrı kapatılabilir. Kısa metinler uçuş sırasında Vikipedi'den gelir ([CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/deed.tr)), yer listesi Natural Earth (kamu malı) ve Wikidata (CC0) verisindendir. Rehber kapalıyken istek gönderilmez.

**Gerçek uçuşlar:** şu an gerçekten havada olan bir uçağı listeden seçip ya da uçuş numarasıyla (ör. TK1952) bulup yolculuğunu olduğu yerden sürdürebilirsin. Otopilot açıkken uçak, gerçeğinin manevralarını yaklaşık 6 saniye geriden, iniş koşusu dahil izler. Uçak yerleri [adsb.lol](https://adsb.lol) gönüllü alıcı ağından ([ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/)), yedek olarak [AvioADSB](https://avioadsb.org) ağından (CC BY-NC 4.0), rotalar [Virtual Radar Server](https://github.com/vradarserver/standing-data) listesindendir (CC0). Uçak CinAir boyasıyla görünür; gerçek uçağa hiçbir etkisi yoktur.
