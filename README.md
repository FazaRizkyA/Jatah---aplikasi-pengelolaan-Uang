# Jatah

Aplikasi Android untuk mencatat pengeluaran dan melihat berapa yang masih aman dibelanjakan hari ini. Nama "Jatah" masih sementara.

- Mencatat pengeluaran, pemasukan, dan transfer antar dompet
- Jatah aman harian dari sisa budget dibagi sisa hari, dengan tanggal mulai periode yang bisa mengikuti tanggal gajian
- Riwayat dengan pencarian dan filter, laporan per kategori, ekspor CSV
- Karakter pixel art yang tumbuh karena rajin mencatat
- Pengingat harian, kunci PIN atau sidik jari HP, tema gelap
- Cadangan dan pemulihan lewat berkas

Semua data disimpan di HP. Aplikasi tidak meminta izin internet.

## Susunan

| Bagian | Isi |
| --- | --- |
| `app/src/main/assets/logika.js` | Aturan hitung: jatah, periode, streak |
| `app/src/main/assets/data.js` | Skema dan semua SQL |
| `app/src/main/assets/app.js`, `app.css`, `gambar.js` | Layar, gaya, pixel art, ikon |
| `app/src/main/assets/kertas.webp` | Tekstur kertas, dibuat oleh `uji/buat-kertas.py` |
| `app/src/main/java/id/jatah/app/` | WebView, SQLite, pengingat, kunci, berkas |
| `uji/` | Uji logika dan uji layar |

Tampilannya HTML di dalam WebView, sedangkan penyimpanan dan fitur HP memakai Java bawaan Android tanpa pustaka tambahan.

## Tampilan

Uang, struk, dan lanskap karakter terbuat dari kertas; panel, tombol, dan navigasi dari kaca buram. Warna seluruh aplikasi mengikuti pecahan rupiah terbesar yang masih aman dibelanjakan. Animasi berkurang otomatis kalau pengguna mematikan animasi di HP.

## Membuat APK

**Android Studio:** buka folder ini, tunggu sinkronisasi, lalu Run. Berkas Gradle ini belum pernah dijalankan, jadi versinya mungkin perlu disesuaikan.

**Tanpa Android Studio (Ubuntu 24.04):** ini cara APK rilis dibuat.

```sh
sudo apt install openjdk-21-jdk-headless aapt apksigner zipalign dalvik-exchange android-sdk-platform-23
sh rakit.sh
```

`rakit.sh` butuh `kunci-uji.jks`, yang sengaja tidak ikut di repo. Kalau belum ada, buat dulu:

```sh
keytool -genkeypair -keystore kunci-uji.jks -storepass android -keypass android \
  -alias jatah -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=Jatah uji"
```

APK dengan kunci berbeda tidak bisa dipasang menimpa versi lama. Untuk Play Store, pakai kunci baru dengan kata sandi kuat.

## Menguji

```sh
npm install --no-save sql.js
node uji/uji-logika.js
SQLJS=$PWD/node_modules/sql.js python3 uji/uji-layar.py   # butuh Playwright dan Chromium
```

Uji layar berjalan di Chromium dengan jembatan Android tiruan. Bagian Java perlu dicoba di HP: kunci layar, pengingat, dan penyimpanan berkas.

## Lisensi pihak ketiga

Huruf Archivo memakai SIL Open Font License 1.1, lihat `app/src/main/assets/archivo-LICENSE.txt`.
