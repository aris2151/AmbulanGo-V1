# 🗺️ Setup Google Maps API - AmbulanGo

## ✅ Apa yang Berubah

Sistem telah dimigrasikan dari **OpenRouteService (ORS)** ke **Google Maps Distance Matrix API**, dengan keuntungan:

- ✅ **Jarak 100% akurat** — sesuai dengan Google Maps
- ✅ **Familiar bagi pengguna** — semua orang tahu Google Maps
- ✅ **Data jalan lebih lengkap** — coverage lebih baik di seluruh Indonesia
- ✅ **Hapus ambiguitas** — tidak ada lagi Haversine fallback yang membingungkan

## 🔑 Langkah 1: Buat Google Cloud Project

1. Buka [Google Cloud Console](https://console.cloud.google.com/)
2. Klik **"Pilih Proyek"** di bagian atas
3. Klik **"PROYEK BARU"** → Isi nama: `AmbulanGo` → Klik **Buat**
4. Tunggu proyek selesai dibuat (±1 menit)

## 📍 Langkah 2: Aktifkan API yang Diperlukan

Di Cloud Console:

1. Buka menu **"APIs & Services"** → **"Enabled APIs & Services"**
2. Klik **"+ ENABLE APIS AND SERVICES"**
3. Cari dan aktifkan ketiga API ini:
   - **Maps JavaScript API**
   - **Distance Matrix API**
   - **Geocoding API** (optional, untuk search alamat)

Untuk setiap API, klik daftar, lalu **"ENABLE"**

## 🔐 Langkah 3: Buat API Key

1. Di Cloud Console, buka **"APIs & Services"** → **"Credentials"**
2. Klik **"+ CREATE CREDENTIALS"** → Pilih **"API Key"**
3. Muncul modal "API key created" — **Copy** API key tersebut

## 🛡️ Langkah 4: Batasi API Key (Opsional tapi Recommended)

1. Di daftar Credentials, klik API key yang baru dibuat
2. Scroll ke **"Application restrictions"** → Pilih **"HTTP referrers"**
3. Klik **"Add an item"** → Masukkan domain Anda:
   ```
   https://yourdomain.com/*
   ```
4. Di **"API restrictions"** → Pilih **"Restrict key"**
5. Centang ketiga API: Distance Matrix, Directions, Geocoding
6. Klik **"SAVE"**

## ⚙️ Langkah 5: Update Config File

Buka file `config.js` di root folder AmbulanGo:

```javascript
// Ganti baris ini:
const GOOGLE_MAPS_API_KEY = "___YOUR_GOOGLE_MAPS_API_KEY___";

// Dengan API key Anda:
const GOOGLE_MAPS_API_KEY = "AIzaSyD_xxxxxxxxxxxxxxxxxxxxxxxxxx";
```

Simpan file!

## 🧪 Langkah 6: Test Aplikasi

1. Refresh halaman AmbulanGo di browser
2. Di halaman Reguler, geser pin A & B untuk ubah lokasi
3. **Lihat badge di peta:**
   - Jika sukses: `📏 X.X km  ⏱️ ~XX mnt  🗺️ Google Maps`
   - Jika gagal: `❌ Google Maps API Key belum dikonfigurasi`

## 💰 Biaya Google Maps API

**Gratis untuk:**

- 200 Distance Matrix request/hari (cukup untuk demo)
- 100 Directions request/hari

**Jika melebihi:** Google akan meminta kartu kredit, tapi masih dalam free tier ($200/bulan credit)

---

## 📋 Setup Checklist

- [ ] Buat Google Cloud Project baru
- [ ] Aktifkan 3 API (Maps JS, Distance Matrix, Geocoding)
- [ ] Buat API Key
- [ ] Batasi API Key ke domain Anda
- [ ] Copy API Key ke `config.js`
- [ ] Test di aplikasi dengan drag marker di peta

---

## ❓ FAQ

### P: Apa bedanya Google Maps vs ORS?

**J:** Google Maps lebih akurat & familiar, tapi ada kuota per hari. ORS unlimited tapi kalkulasi rute berbeda.

### P: Biaya per request berapa?

**J:** Distance Matrix: $0.005/request (200 request gratis/hari). Cukup untuk 4000+ request/bulan dengan tier gratis.

### P: Bagaimana jika melebihi kuota gratis?

**J:** Akanada notifikasi dari Google, dan API tetap berjalan tapi ada charge. Anda bisa set budget limit di Cloud Console.

### P: Bisa pakai API Key ORS lagi?

**J:** Tidak direkomendasikan. Code sudah fully migrated ke Google Maps. Jika ingin balik ke ORS, perlu refactor besar.

---

## 🆘 Troubleshooting

### Jarak tidak muncul ("Rute tidak ditemukan")

- Pastikan kedua marker sudah di lokasi valid
- Check console (F12 → Console) untuk error message
- Verifikasi API Key benar di config.js

### Error: "API Key belum dikonfigurasi"

- Copy-paste API Key ke config.js dengan benar
- Restart browser (Ctrl+F5 untuk hard refresh)

### Error: "Google Maps API Key invalid"

- Pastikan API Key aktif di Cloud Console
- Verifikasi Distance Matrix API sudah enabled
- Cek pembatasan referrer HTTP sesuai domain Anda

---

**Status Migrasi: ✅ SELESAI**
Tanggal: 2 Juni 2026
