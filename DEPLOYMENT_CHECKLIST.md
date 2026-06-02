# 📋 Deployment Checklist - AmbulanGo

## ✅ Pre-Deployment Verification

### 1. Configuration & API Keys
- [ ] **Google Maps API Key** - Dapatkan dari Google Cloud Console
  - Aktifkan Directions API
  - Setel restriksi API key (HTTP referrers)
  - Masukkan ke `config.js` atau simpan di localStorage via UI
  
- [ ] **Google Apps Script Backend** (Opsional tapi direkomendasikan)
  - Deploy `gas_proxy.gs` ke script.google.com
  - Set Script Properties: `GMAPS_API_KEY = <your_server_side_key>`
  - Deploy sebagai Web App (Execute as: Me, Access: Anyone)
  - Salin URL Web App ke `GAS_API_URL` di `config.js`

- [ ] **Spreadsheet Integration** (Opsional)
  - Buat Google Spreadsheet dengan ID: `1b__1fRVDiv7aSH4QFXEtsnqeVdmfSPEJrJGRgpb4h2o`
  - Buat sheet "Tabel_Tarif" jika ingin override tarif dinamis

### 2. Code Quality & Logic Verification
- [x] **Perbaikan Logika Penghitungan Tarif**
  - ✅ Tarif dasar (flagfall) diterapkan dengan benar
  - ✅ Tarif per kilometer dihitung dari jarak total
  - ✅ Surcharge malam (20%) dihitung dari subtotal (dasar + jarak)
  - ✅ Biaya tunggu, bariatrik ditambahkan dengan benar
  
- [x] **Sinkronisasi Tarif Config vs UI**
  - ✅ `config.js` TARIF sudah sinkron dengan tabel di `index.html`
  - Transportasi: Dasar Rp 150.000, per Km Rp 13.500
  - Emergency Basic: Dasar Rp 300.000, per Km Rp 20.000
  - Emergency Advance: Dasar Rp 600.000, per Km Rp 25.000
  - Jenazah: Dasar Rp 250.000, per Km Rp 13.500

- [x] **Sinkronisasi Jarak Google Maps**
  - ✅ Rute yang ditampilkan di iframe maps sesuai dengan alamat yang diinput
  - ✅ Jarak dihitung dari Google Directions API (jika tersedia)
  - ✅ Fallback ke estimasi lokal jika API tidak tersedia
  - ✅ Logging untuk debugging sinkronisasi

### 3. Testing Scenarios

#### Test 1: Layanan Reguler dengan Google Maps API
```
Lokasi Penjemputan: Monas, Jakarta
Tujuan: RS Cipto Mangunkusumo, Jakarta
Jenis: Emergency Basic
PP: Tidak
Waktu Tunggu: 0
Bariatrik: Tidak
```
**Expected Result:**
- Jarak akurat dari Google Maps (~5-10 km tergantung rute)
- Tarif: Rp 300.000 + (jarak × Rp 20.000)
- Rute terlihat jelas di peta

#### Test 2: Layanan PP dengan Waktu Tunggu
```
Lokasi Penjemputan: Stasiun Tugu, Yogyakarta
Tujuan: Bandara YIA
Jenis: Transportasi
PP: Ya
Waktu Tunggu: 2 jam
Bariatrik: Tidak
```
**Expected Result:**
- Jarak: base→penjemputan + antar + balik (jika PP)
- Tarif termasuk biaya tunggu 2 × Rp 10.000 = Rp 20.000
- Rute PP terlihat di peta

#### Test 3: Surcharge Malam Hari
```
Waktu: Jam 23:00 (malam)
Jarak: 20 km
Jenis: Emergency Advance
```
**Expected Result:**
- Subtotal: Rp 600.000 + (20 × Rp 25.000) = Rp 1.100.000
- Surcharge malam: 20% × Rp 1.100.000 = Rp 220.000
- Total: Rp 1.320.000

#### Test 4: Fallback Mode (Tanpa API Key)
```
Matikan API key atau set USE_GAS = false
Input alamat sembarang
```
**Expected Result:**
- Sistem tetap berfungsi dengan estimasi lokal
- Banner "Estimasi lokal aktif" muncul
- Tombol WhatsApp untuk konfirmasi admin

### 4. Deployment Steps

#### Step 1: Setup Google Cloud Console
1. Buka [Google Cloud Console](https://console.cloud.google.com/)
2. Buat project baru atau pilih yang ada
3. Aktifkan **Directions API**
4. Buat Credentials → API Key
5. Setel Application restrictions: HTTP referrers
6. Setel API restrictions: Limit key to Directions API
7. Salin API key

#### Step 2: Configure Frontend
1. Edit `config.js`:
   ```javascript
   const GOOGLE_MAPS_API_KEY = 'AIzaSy...'; // Paste API key Anda
   const USE_GAS = true; // Jika menggunakan backend GAS
   const GAS_API_URL = 'https://script.google.com/...'; // URL Web App GAS
   ```

#### Step 3: Deploy Backend GAS (Opsional)
1. Buka [script.google.com](https://script.google.com/)
2. Buat project baru
3. Paste kode dari `gas_proxy.gs`
4. Project Settings → Script Properties:
   - Key: `GMAPS_API_KEY`
   - Value: `<your_server_side_api_key>`
5. Deploy → New deployment → Web app
   - Execute as: Me
   - Who has access: Anyone
6. Salin Web App URL

#### Step 4: Host Application
**Option A: GitHub Pages (Recommended for testing)**
```bash
# Push ke GitHub repository
git init
git add .
git commit -m "AmbulanGo deployment"
git push origin main

# Enable GitHub Pages di repository settings
```

**Option B: Netlify/Vercel**
- Drag & drop folder project
- Otomatis deploy

**Option C: Google Sites (Production)**
1. Buka Google Sites
2. Insert → Embed → Embed Code
3. Paste iframe code dari `codeTemplate` di index.html
4. Pastikan atribut `allow="geolocation"` ada

#### Step 5: Test Deployment
1. Buka aplikasi di browser (HTTPS required for GPS)
2. Izinkan akses GPS
3. Test semua fitur:
   - [ ] GPS detection
   - [ ] Route plotting
   - [ ] Cost calculation
   - [ ] WhatsApp integration
   - [ ] SOS emergency
   - [ ] Event standby form

### 5. Post-Deployment Monitoring

#### Critical Metrics to Monitor:
- **API Usage**: Monitor quota Google Maps API di Cloud Console
- **Error Logs**: Check browser console for errors
- **User Feedback**: Test dengan berbagai skenario nyata

#### Common Issues & Solutions:

**Issue**: GPS tidak berfungsi
- **Solution**: Pastikan HTTPS dan iframe punya `allow="geolocation"`

**Issue**: "API_KEY_INVALID" error
- **Solution**: Cek API key di Google Cloud Console, pastikan Directions API aktif

**Issue**: Rute tidak muncul di peta
- **Solution**: Cek format alamat, gunakan nama jalan yang spesifik

**Issue**: Estimasi jarak meleset jauh
- **Solution**: Pastikan menggunakan Google Maps API, bukan fallback lokal

### 6. Security Considerations

- [ ] **API Key Restrictions**: Setel HTTP referrer restrictions
- [ ] **Rate Limiting**: Backend GAS sudah ada `RATE_LIMIT_PER_MENIT`
- [ ] **Input Validation**: Semua input divalidasi sebelum diproses
- [ ] **HTTPS Only**: Wajibkan HTTPS untuk production

### 7. Performance Optimization

- [ ] **Lazy Loading**: Map iframe dimuat saat dibutuhkan
- [ ] **Caching**: Pertimbangkan caching untuk rute yang sering digunakan
- [ ] **Minification**: Minify CSS/JS untuk production
- [ ] **CDN**: Gunakan CDN for fonts dan libraries

### 8. Backup & Recovery

- [ ] **Backup Code**: Simpan semua file di Git repository
- [ ] **API Key Backup**: Simpan API key di password manager
- [ ] **Database Backup**: Jika menggunakan Spreadsheet, backup rutin

## 🚀 Ready to Deploy?

Jika semua checklist di atas sudah ✅, aplikasi siap di-deploy!

**Quick Deploy Command:**
```bash
# Untuk GitHub Pages
npm install -g gh-pages
gh-pages -d .
```

**Production URL:** `https://yourusername.github.io/AmbulanGo/`

---

**Last Updated:** 2026-05-28
**Version:** 1.0.0
**Status:** ✅ Ready for Deployment