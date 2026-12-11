# 🎬 Stickman 2.5D Automation (Blender-Free)

Tamamen **Blender'sız** çalışan, **2D HTML Canvas karakterler + 3D Three.js (Toon/Ink Outline) arka planlar** birleşimiyle viral 2.5D stickman/bean-head kısa videolar (Shorts/Reels/TikTok) üreten uçtan uca otomasyon hattı.

## Mimarisi

```text
script.txt + storyboard.json
   │
   ├── 1. TTS (Edge-TTS ücretsiz / ElevenLabs / Gemini TTS) ──► voice_raw.mp3
   ├── 2. FFmpeg Sessizlik Kırpma (tighten_voice.py)        ──► voice.wav
   ├── 3. Whisper Kelime Zamanlaması (timing.py)            ──► words.json
   ├── 4. Dinamik 1-2 Kelime Altyazı (captions.py)          ──► captions.ass
   ├── 5. Contact Sheet Ön İzleme (contact-sheet.mjs)       ──► contact_sheet.png
   ├── 6. Three.js + Playwright 2.5D Render                 ──► frames/*.png
   ├── 7. Hareket & Kural QA Testi (qa_motion.py)           ──► qa_report.json
   └── 8. SFX + Glow + Altyazı Final Kurgu (assemble.py)    ──► output/final.mp4
```

## Kurulum

### Gereksinimler
- **Node.js** 20+
- **Python** 3.10+
- **FFmpeg** (PATH'te erişilebilir)

### Adımlar
```bash
# 1. Node bağımlılıkları ve Playwright Chromium kurulumu
npm install
npx playwright install chromium

# 2. Python bağımlılıkları
pip install -r requirements.txt

# 3. Ortam değişkenlerini kopyala
copy .env.example .env
```

## Hızlı Başlangıç (Demo Projeyi Çalıştır)

Windows'ta tek tıkla:
```bat
RENDER.bat demo-ancient-jar
```

Veya adım adım CLI ile:
```bash
python tools/tts.py projects/demo-ancient-jar
python tools/tighten_voice.py projects/demo-ancient-jar
python tools/timing.py projects/demo-ancient-jar
python tools/captions.py projects/demo-ancient-jar
node engine/render/contact-sheet.mjs projects/demo-ancient-jar
node engine/render/render-frames.mjs projects/demo-ancient-jar
python tools/qa_motion.py projects/demo-ancient-jar
python tools/assemble.py projects/demo-ancient-jar
```

Yeni bir proje oluşturmak için:
```bash
python tools/new_project.py my-new-story
```

## GitHub Actions Otomasyonu
`.github/workflows/render-video.yml` dosyası sayesinde repoyu GitHub'a yükledikten sonra **Actions → Render 2.5D Stickman Video → Run workflow** diyerek videoyu doğrudan bulutta render edip `.mp4` çıktısını artifact olarak indirebilirsiniz.

## Temel Kurallar
Tüm videolar üretim öncesi [RULEBOOK.md](RULEBOOK.md) içindeki kurallara göre doğrulanır:
- Karelerin **%96+**'sında görsel hareket
- Karelerin **%83+**'ünde kesintisiz 3D kamera hareketi
- Saf beyaz (`#FFFFFF`) 2D karakter yüzleri (ışıklandırmadan etkilenmeyen)
- 0.3–0.8 sn aralığında değişen yüz ifadeleri & konuşma senkronlu ağız hareketi
- Kalın siyah konturlu (ink outline) gerçek 3D sahneler ve canlı arka planlar
