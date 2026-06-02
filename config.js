// Konfigurasi Global AmbulanGo
// ============================================================

// GAS (Google Apps Script) — tidak wajib
const GAS_API_URL = "https://script.google.com/macros/s/___YOUR_DEPLOYMENT_ID___/exec";
const USE_GAS = false;

// ── Google Maps API Key (WAJIB) ──────────────────────────────────────────────────────────────
// Dapatkan dari: https://console.cloud.google.com/
// APIs yang diperlukan: Maps JavaScript, Distance Matrix, Directions, Geocoding, Places
const GOOGLE_MAPS_API_KEY = '___YOUR_GOOGLE_MAPS_API_KEY___';

// Faktor koreksi kecepatan ambulans (sirene + hak prioritas jalan)
// 1.3 = ambulans ~30% lebih cepat dari lalu lintas normal
const GOOGLE_MAPS_SPEED_FACTOR = 1.3;
// ─────────────────────────────────────────────────────────────────────────────────────────

var CONFIG = {
    SPREADSHEET_ID: "1b__1fRVDiv7aSH4QFXEtsnqeVdmfSPEJrJGRgpb4h2o",
    LOKASI_PANGKALAN: "Salatiga, Jawa Tengah, Indonesia",
    NOMOR_WA_ADMIN: "6281225044520",
    NOMOR_WA_SOS:   "6281225044520",
    MAKSIMAL_JARAK_KM:    500,
    RATE_LIMIT_PER_MENIT: 5,
    TARIF: {
        "Transportasi": { dasar: 150000, perKm: 13500 },
        "Jenazah":      { dasar: 250000, perKm: 13500 }
    },
    BIAYA_TUNGGU_PER_JAM:   10000,
    SURCHARGE_MALAM_PERSEN: 0.20,
    JAM_MALAM_MULAI:        22,
    JAM_MALAM_SELESAI:      5
};

const WHATSAPP_NOMOR_ADMIN = CONFIG.NOMOR_WA_ADMIN;
const WHATSAPP_NOMOR_SOS   = CONFIG.NOMOR_WA_SOS;