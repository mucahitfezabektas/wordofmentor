# 🧩 WordMentor

**WordMentor**, React Native ve Expo kullanılarak geliştirilmiş, modern
arayüze ve zengin ses efektlerine sahip interaktif bir kelime bulmaca
oyunudur. Kullanıcıların kelime haznesini geliştirirken eğlenceli ve
akıcı bir deneyim sunmayı hedefler.

---

## ✨ Özellikler

- 🎯 **Gelişmiş Oyun Motoru:** Crossword (kare bulmaca) mantığında
  çalışan dinamik kelime doğrulama sistemi.
- 🔄 **İnteraktif Harf Tekerleği:** Akıcı animasyonlar ve haptik
  (titreşim) geri bildirimli harf seçim mekanizması.
- 🔊 **Ses ve Müzik Sistemi:** `expo-av` ile entegre edilmiş,
  ayarlanabilir arka plan müziği ve kullanıcı eylemlerine duyarlı ses
  efektleri.
- ⚡ **Global State Yönetimi:** **Zustand** ile yönetilen hızlı ve
  senkronize oyun durumu ve ayarlar.
- 💡 **İpucu Sistemleri:** Zorlandığınızda kullanabileceğiniz
  'Single', 'Target' ve 'Rocket' ipucu jokerleri.
- ☁️ **Firebase Entegrasyonu:** Kullanıcı ilerlemesinin bulutla
  senkronize edilmesi ve analitik takibi.

---

## 🛠️ Teknolojiler

- **Framework:** React Native (Expo SDK 50+)
- **Dil:** TypeScript
- **State Management:** Zustand
- **Navigation:** Expo Router
- **Animation:** React Native Animated API & Reanimated
- **Storage:** AsyncStorage & Firebase Firestore
- **Audio:** Expo AV

---

## 🚀 Kurulum

Projeyi yerel makinenizde çalıştırmak için:

### 1️⃣ Depoyu klonlayın

```bash
git clone https://github.com/mucahitfezabektas/wordofmentor.git
```

### 2️⃣ Proje dizinine gidin

```bash
cd wordofmentor
```

### 3️⃣ Bağımlılıkları yükleyin

```bash
npm install
```

### 4️⃣ Uygulamayı başlatın

```bash
npx expo start
```

---

## 📂 Proje Yapısı

    /app                → Sayfa yapıları ve Expo Router rotaları
    /src/components     → Tekrar kullanılabilir UI bileşenleri (LetterWheel, Grid vb.)
    /src/core           → Oyun mantığı, seviye verileri ve motor kuralları
    / src/store         → Zustand store tanımlamaları
    /assets             → Ses dosyaları, görseller ve yazı tipleri

---

## 🔐 Ortam Değişkenleri ve Firebase

Firebase yapılandırma dosyaları güvenlik nedeniyle GitHub'a yüklenmez.

`.gitignore` dosyasında aşağıdaki dosyalar engellenmiştir:

    google-services.json
    GoogleService-Info.plist

Yeni bir makinede (örneğin Mac'e geçişte):

1.  Firebase Console'a gir
2.  İlgili projeyi seç
3.  Android ve iOS config dosyalarını tekrar indir
4.  Proje içine uygun klasörlere ekle

---

## 🧹 Mac Geçişi Notları

- `.DS_Store` gibi macOS sistem dosyaları `.gitignore` ile
  engellenmiştir.
- Node sürümünü kontrol etmeyi unutma (`node -v`)
- Gerekirse `npx expo doctor` ile ortam doğrulaması yap.

---

## 📄 Lisans

Bu proje **MIT Lisansı** altında lisanslanmıştır.

---

## 👨‍💻 Geliştirici

**Mücahit Bektaş**

Kelime öğrenimini oyunlaştırarak daha eğlenceli ve sürdürülebilir hale
getirmeyi amaçlayan bir mobil deneyim.

---

⭐ Eğer projeyi beğendiysen yıldız bırakmayı unutma!
