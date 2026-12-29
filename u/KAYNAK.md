# Uçak modelleri

Bu klasördeki `.glb` dosyaları aşağıdaki özgür modellerden türetildi ve GNU GPL sürüm 2 ile lisanslıdır (`LICENSE-GPL2.txt`). Değişiklikler (20 Aralık 2026): glTF 2.0'a çevrildi, iç mekân ve silah parçaları çıkarıldı, gerçek havayolu işaretleri silindi, iniş takımları eklendi, gölge ve boya bölgeleri işlendi. Hareketli yüzeyler (flap, kanatçık, dümen) `araclar/ucak/hareketli.py` ile işaretlendi (helikopter dışında bütün uçaklar); kargo kaplaması ve turboprop kuyruğu menteşe çizgilerinden kesildi; deniz uçağının kaplamasındaki eski yazı ve işaretler silindi, turboprobun sağ kanadındaki eksik kapaklar soldan aynalandı; dev ön kenar kabuğunun yüz yönü düzeltildi. Çeviri betikleri `araclar/` klasöründedir.

| Dosya | Kaynak |
| --- | --- |
| dargovde | Flightradar24/fr24-3d-models (a320), FGMEMBERS/A320-family |
| genisgovde | Flightradar24/fr24-3d-models (a333), FGMEMBERS/A330-300 |
| dev | Flightradar24/fr24-3d-models (a380), FGMEMBERS/A380-omega |
| supersonik | FGMEMBERS/Concorde |
| isjeti | Flightradar24/fr24-3d-models (citation), FGMEMBERS/Citation |
| turboprop | Flightradar24/fr24-3d-models (atr42), FGMEMBERS/ATR-42-500 |
| kargo | FGMEMBERS/C-17 |
| savas | NikolaiVChr/f16 |
| egitim | c172p-team/c172p |
| akrobasi | FGMEMBERS/pittss1c |
| deniz | FGMEMBERS/dhc6 |
| planor | Flightradar24/fr24-3d-models (ask21) |
| helikopter | Flightradar24/fr24-3d-models (heli), FGMEMBERS/ec135 |

## Kokpit modelleri

`k_*.glb` kokpitleri bu proje için Blender ile basit parçalardan sıfırdan yapıldı; tasarım CinAir’in kendisine aittir. Gölgeler Blender Cycles ile dokuya pişirildi. Üretim betikleri `araclar/kokpit/` klasöründedir.

`iss.glb` (uzay istasyonu) bu kaynaklardan gelmez: CinAir'in kendi çizimidir, `kaynak/araclar/ucak/iss.py` üretir.

`i_*.glb` (yolcu kabinleri) CinAir'in kendi çizimidir; `kaynak/araclar/kabin/` ile üretilir, dışarıdan model ya da doku içermez ve GPL kapsamında değildir.

`t_*.glb` (hava trafiğindeki uçaklar) aynı adlı `<id>.glb` modellerinin `kaynak/araclar/ucak/trafik.mjs` ile sadeleştirilmiş halidir; aynı kaynaklara ve GPLv2'ye tabidir.

`gemiler.bin` ve `g_*.bin` (gemiler) CinAir'in kendi çizimidir; `kaynak/araclar/gemi/gemi.py` üretir, dışarıdan model ya da doku içermez ve GPL kapsamında değildir.

`y_*.bin` (ünlü yapılar) CinAir'in kendi çizimidir; `kaynak/araclar/yapi/yapi.py` üretir, GPL kapsamında değildir. Bazı ayak izleri © OpenStreetMap katkıcıları (ODbL) verisinden ölçülmüştür.
