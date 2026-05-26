Website Demo: https://photo-upscaler.vercel.app

# ⚡ PixelForge - Local Batch Neural Image Upscaler Studio

**PixelForge**, tarayıcınız üzerinde tamamen yerel (client-side) ve güvenli çalışan, yüksek kaliteli toplu görsel çözünürlük artırma (neural upscaling) ve piksel iyileştirme stüdyosudur. Dosyalarınızı hiçbir uzak sunucuya göndermeden, %100 gizlilik ve donanım hızlandırma ile cihazınızın gücünü kullanarak işler.

Uygulamanın bu gelişmiş sürümü **nakyoS** tarafından geliştirilmiştir.

---

## 🎨 Tasarım Felsefesi & Tema
PixelForge, endüstriyel standartta brutalist ve yüksek kontrastlı bir görsel kimliğe sahiptir (**Bold Typography & Monospace Accent**):
*   **Derin Siyah & Gri Tonları:** Göz yormayan, odağı tamamen fotoğrafların piksellerine ve detaylarına veren sinematik karanlık arayüz.
*   **Net ve Güçlü Tipografi:** "Inter" sans-serif başlık sistemi, teknik veriler ve donanım koordinatları için "JetBrains Mono" yazı ailesi.
*   **Fonksiyonel Animasyonlar:** Gelişen işlem çubukları, interaktif karşılaştırma sürgüsü ve akıcı geçiş efektleri ile donatılmış bütünleşik arayüz.

---

## 🚀 Öne Çıkan Özellikler

### 1. %100 Güvenli & Yerel Sandbox
*   Yüklediğiniz hiçbir fotoğraf internete aktarılmaz.
*   Tüm filtreleme, keskinleştirme ve ölçekleme algoritmaları WebGL shader'ları ve yerel HTML5 Canvas API'leri aracılığıyla doğrudan tarayıcınızın belleğinde çalışır.

### 2. Çoklu Dosya Kuyruğu (Batch Queue Coordinator)
*   Sürükle-bırak (Drag & Drop) veya dosya seçici ile aynı anda onlarca görseli sıraya ekleyin.
*   Özgün ve birebir dosya isimlendirme politikası aktiftir (**Mutual Filename Preservation**). Çıktılar orijinal kalıplarını bozmadan kaydedilir.
*   İşlemi tamamlanan görsel paketlerini tek bir tıkla toplu olarak **ZIP arşivi** şeklinde bilgisayarınıza indirebilirsiniz.

### 3. İnteraktif Bölünmüş Ekran Merceği (Diagnostic Split Workbench)
*   İşlemi tamamlanan her görsel için **öncesi/sonrası (Before/After)** karşılaştırma sürgüsünü kullanın.
*   Orijinal düşük çözünürlüklü görsel ile Neural UHD ölçekli çıktıyı yan yana mikro detaya kadar kaydırarak karşılaştırın.

### 4. Gelişmiş Filtre ve Kernel Özelleştirmeleri
*   **Preset Seçenekleri:** Full HD (2K), Ultra HD (4K), Extreme (8K) veya özel çarpan katsayıları (Custom Scale).
*   **Gürültü Giderme (Bilateral Denoise):** Kamera grenlerini ve sıkıştırma hatalarını temizler.
*   **Yüksek Dereceli Keskinleştirme (Lanczos Edge Kernels):** Kenarları yumuşatmadan pürüzsüz netlik sağlar.
*   **Mikro-Doku Ekleme (Micro-Texturing/Film Grain):** Yapay plastik görünümünü engellemek için sinematik doku ekler.
*   **HDR Boost:** Piksel kontrastını artırarak renkleri canlandırır.

### 5. Yerel Donanım ve İşlem Takipçisi (Pipeline Telemetry Monitor)
*   Uygulamanın alt kısmında yer alan terminal, CPU çekirdek etkinliğini ve anlık işlem çıktı dinamiklerini canlı simüle eder. Anlık donanım saniye megapiksel throughput limitlerini kontrol edebilirsiniz.

---

## 🛠️ Kurulum ve Çalıştırma

Geliştirici ortamında test etmek veya yerelde ayağa kaldırmak için aşağıdaki adımları uygulayabilirsiniz:

1.  **Bağımlılıkları Yükleyin:**
    ```bash
    npm install
    ```

2.  **Yerel Geliştirme Sunucusunu Başlatın (Port 3000):**
    ```bash
    npm run dev
    ```

3.  **Üretim Sürümü Derlemesi (Build):**
    ```bash
    npm run build
    ```

---

## ✒️ Geliştirici ve Katkıda Bulunanlar

Bu özel uygulama **nakyoS** tarafından özelleştirilmiş, tasarım ritmi güçlendirilmiş, ve piksellerin en saf haline ulaştırılması hedeflenmiştir. 

> *"Crafted with precision, designed for performance."* - **Created by nakyoS**
