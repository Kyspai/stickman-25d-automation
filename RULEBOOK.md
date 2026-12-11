# 2.5D Stickman Viral Production Rulebook (Blender-Free Edition)

Her video render edilmeden önce senaryo, storyboard ve render çıktıları bu kurallara göre denetlenir.

## 1. Hareket ve Tempo Hedefleri (Motion Targets)
1. **%96.6+ Hareketli Kare:** Videodaki ölü (tamamen hareketsiz) kare oranı %3.4'ü geçemez.
2. **%83.5+ Kamera Hareketi:** Kamera neredeyse hiçbir sahnede sabit durmaz (pan, dolly, orbit, push-in, crane, handheld micro-sway).
3. **Sıfır Sert Kesme (No Hard Cuts):** Sahneler arası geçişler kamera kaydırması (whip-pan), zoom veya 3D uzayda sürekli geçişle yapılır.
4. **Görsel Değişim Ritmi:** Ortalama her **2.1 saniyede** ana kompozisyon veya kamera açısı değişir.
5. **Yeni Aksiyon Ritmi:** Ortalama her **1.0 saniyede** ekranda yeni bir olay başlar (ifade değişimi, obje girişi, jest, parçacık).
6. **Anlatım Hızı:** Seslendirme ortalama **3.5–3.8 kelime/saniye** hızında akar; 150ms üzeri sessizlikler `tighten_voice.py` ile kırpılır.

## 2. Karakter Kuralları (2D HTML Canvas Cutouts)
7. **Saf Beyaz Yüz Kilidi:** Karakter yüzleri her sahnede saf beyaz (`#FFFFFF`) kalır; 3D sahne ışıkları karakterin yüzünü turuncuya/maviye boyamaz (`MeshBasicMaterial` / unlit billboard).
8. **Prosedürel Tutarlılık:** Karakterler AI görsel üreticiyle değil HTML Canvas koduyla çizilir; video boyunca yüz oranları değişmez.
9. **Hızlı İfade Değişimi:** Karakter yüz ifadesi her **0.3–0.8 saniyede** bir güncellenir (`neutral`, `grin`, `shock`, `angry`, `smug`, `worried`, `thinking`, `laugh`).
10. **Konuşma Senkronu:** Alıntı/diyalog anlarında ağız şekli ses seviyesine ve hecelere göre açılıp kapanır.
11. **Göz Takibi:** Karakterlerin gözleri aksiyon objesine veya kameraya doğru kayar (eye dart).
12. **Tepki Kalabalığı:** Karelerin en az **%25'inde 3 veya daha fazla karakter** ekranda bulunur; böylece anlatılan olaya tepki veren figürler görünür.
13. **Kelime-Eylem Eşleşmesi:** Anlatıcı bir eylem söylediğinde karakter tam o kelimenin milisaniyesinde o pozu (`pointing`, `holding`, `running`, `shrug`, `celebrate`, `facepalm`) alır.

## 3. 3D Dünya ve Stil Kuralları (Three.js Toon World)
14. **Yalnızca Karakterler 2D:** Arka plandaki her şey (evler, masalar, paralar, lambalar, sütunlar, antik küpler, araçlar) gerçek 3D mesh'tir.
15. **Kalın Siyah Kontur (Ink Outline):** Tüm 3D objeler, 2D karakterlerin çizgi kalınlığıyla eşleşen koyu siyah kontura (`inverted-hull` outline) sahiptir.
16. **Canlı Arka Plan:** Arka planda mutlaka sürekli hareket eden ikincil öğeler vardır (yüzen toz/parçacıklar, duman, bulutlar, dönen paralar, sallanan lambalar).
17. **Her İsim Görselleştirilir:** Senaryodaki her somut isim (küp, altın, ev, mektup, taç, saat vb.) 3D prop olarak sahnede belirir.
18. **Zemin Derinliği:** Sahne zeminleri perspektif hissini güçlendirmek için hafif ızgara, parke, taş veya gölge dokusu taşır.

## 4. Ses, Altyazı ve Ön İzleme (QA)
19. **Yoğun SFX:** Her 10 saniyede ortalama **6–8 ses efekti** (kamera geçişinde *whoosh*, obje girişinde *pop/chime*, aksiyonda *thud/squeak*) seslendirmenin altında (-14 dB) mikslenir.
20. **1–2 Kelimelik Vurucu Altyazı:** Whisper zamanlamasıyla üretilen kalın, konturlu, aktif kelimesi vurgulanan 1–2 kelimelik altyazılar ekranın alt-orta güvenli bölgesinde gösterilir.
21. **Contact Sheet Onayı:** Tam render öncesi tüm sahnelerin kilit kareleri tek bir ızgarada (`contact_sheet.png`) üretilerek boş çerçeve veya kadraj dışı yüzler kontrol edilir.
