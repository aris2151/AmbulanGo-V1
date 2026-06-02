// calculator.js - Perhitungan biaya sesuai CONFIG global
// ============================================================

const ROAD_FACTOR = 1.3;  // faktor konversi haversine ke jalan raya (sesuai permintaan)
const BIAYA_PETI_MATI = 1800000; // Opsi Jenazah
const BIAYA_FORMALIN = 1800000;  // Opsi Jenazah

/**
 * Hitung total biaya berdasarkan parameter
 */
function calculateCost({ jarakKm, jenisLayanan, isPP, waktuTungguJam, isMalam, petiMati = false, formalin = false }) {
    // Ambil konfigurasi dari CONFIG atau fallback ke nilai standar
    const conf = (typeof CONFIG !== 'undefined') ? CONFIG : {};
    const tarifLayanan = (conf.TARIF && conf.TARIF[jenisLayanan]) ? conf.TARIF[jenisLayanan] : { dasar: 150000, perKm: 13500 };
    
    const dasarRate = tarifLayanan.dasar;
    const perKmRate = tarifLayanan.perKm;
    const biayaTungguPerJam = conf.BIAYA_TUNGGU_PER_JAM || 10000;
    const surchargeMalamPersen = conf.SURCHARGE_MALAM_PERSEN || 0.20;

    // Perhitungan Tarif Jarak (5 km pertama gratis / sudah termasuk tarif dasar)
    let biayaJarak = 0;
    if (jarakKm > 5) {
        const kelebihan = jarakKm - 5;
        biayaJarak = kelebihan * perKmRate;
    }
    
    // Subtotal perjalanan awal (satu arah)
    let subtotal = dasarRate + biayaJarak;

    // Biaya Surcharge Malam (dihitung dari subtotal perjalanan satu arah)
    let biayaMalam = 0;
    if (isMalam) {
        biayaMalam = Math.round(subtotal * surchargeMalamPersen);
    }

    // Biaya Perjalanan Pulang Pergi (PP)
    let setelahPP = subtotal;
    let biayaTunggu = 0;
    if (isPP && jenisLayanan === 'Transportasi') {
        setelahPP = subtotal * 2;
        biayaTunggu = waktuTungguJam * biayaTungguPerJam;
    }

    // Biaya Tambahan Jenazah (peti mati, formalin)
    let biayaJenazah = 0;
    if (jenisLayanan === 'Jenazah') {
        if (petiMati) biayaJenazah += BIAYA_PETI_MATI;
        if (formalin) biayaJenazah += BIAYA_FORMALIN;
    }

    // Total Biaya
    const total = setelahPP + biayaMalam + biayaTunggu + biayaJenazah;

    return {
        total,
        rincian: {
            tarifDasar: dasarRate,
            biayaJarak: Math.round(biayaJarak),
            biayaMalam,
            biayaTunggu,
            biayaJenazah
        }
    };
}

/**
 * Mendapatkan jarak tempuh (satu arah) dari origin ke destination
 * Prioritas: Google Directions API -> Haversine+road factor -> static table -> default 20km
 */
async function getDrivingDistance(origin, destination) {
    if (!origin || !destination) throw new Error("Alamat asal dan tujuan harus diisi");
    let distanceKm = null;
    let durationText = null;
    let source = "local";

    const directionsResult = await fetchGoogleDirections(origin, destination);
    if (directionsResult && directionsResult.distance_km) {
        distanceKm = directionsResult.distance_km;
        durationText = directionsResult.duration_text;
        source = "google";
    } else {
        const coords = await getCoordinatesFromAddress(origin, destination);
        if (coords.origin && coords.destination) {
            const haversine = haversineDistance(coords.origin, coords.destination);
            distanceKm = Math.max(1, Math.round(haversine * ROAD_FACTOR * 10) / 10);
            const avgSpeed = 35;
            const minutes = Math.max(5, Math.round((distanceKm / avgSpeed) * 60));
            durationText = formatDuration(minutes);
            source = "haversine";
        } else {
            distanceKm = getStaticDistance(origin, destination);
            if (!distanceKm) {
                distanceKm = 20; // default yang lebih realistis dari 5km
                console.warn("⚠️ Estimasi jarak kasar (20km) karena tidak ada data koordinat. Gunakan Google Maps API Key.");
            }
            durationText = "estimasi manual";
            source = "static";
        }
    }
    return { distance: distanceKm, duration: durationText, source };
}

// --- Helper functions (geocoding, haversine, dll) ---
const geocodeCache = new Map();
async function geocodeAddress(address) {
    if (!address) return null;
    const key = address.trim().toLowerCase();
    if (geocodeCache.has(key)) return geocodeCache.get(key);

    // Cek jika alamat berupa format koordinat langsung (lat, lon)
    const coordMatch = address.match(/^\s*(-?\d+\.\d+)\s*,\s*(-?\d+\.\d+)\s*$/);
    if (coordMatch) {
        const coords = { lat: parseFloat(coordMatch[1]), lng: parseFloat(coordMatch[2]) };
        geocodeCache.set(key, coords);
        return coords;
    }

    try {
        const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(address)}&limit=1`;
        const resp = await fetch(url);
        const data = await resp.json();
        if (data && data[0]) {
            const coords = { lat: parseFloat(data[0].lat), lng: parseFloat(data[0].lon) };
            geocodeCache.set(key, coords);
            return coords;
        }
    } catch(e) { console.warn("Geocoding error", e); }
    geocodeCache.set(key, null);
    return null;
}

async function getCoordinatesFromAddress(origin, destination) {
    const [originCoord, destCoord] = await Promise.all([
        geocodeAddress(origin),
        geocodeAddress(destination)
    ]);
    return { origin: originCoord, destination: destCoord };
}

function haversineDistance(p1, p2) {
    const R = 6371;
    const toRad = deg => deg * Math.PI / 180;
    const dLat = toRad(p2.lat - p1.lat);
    const dLon = toRad(p2.lng - p1.lng);
    const a = Math.sin(dLat/2)**2 + Math.cos(toRad(p1.lat)) * Math.cos(toRad(p2.lat)) * Math.sin(dLon/2)**2;
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
}

function formatDuration(minutes) {
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    return h > 0 ? `${h} jam ${m} menit` : `${m} menit`;
}

// Tabel jarak statis (opsional)
const staticDistanceMap = new Map();
staticDistanceMap.set("salatiga-jakarta", 483);
staticDistanceMap.set("jakarta-bandung", 150);
staticDistanceMap.set("surabaya-malang", 95);
staticDistanceMap.set("yogyakarta-semarang", 120);
function getStaticDistance(origin, destination) {
    const normalize = s => s.trim().toLowerCase().replace(/[^a-z]/g, '');
    const key1 = `${normalize(origin)}-${normalize(destination)}`;
    const key2 = `${normalize(destination)}-${normalize(origin)}`;
    return staticDistanceMap.get(key1) || staticDistanceMap.get(key2) || null;
}

async function fetchGoogleDirections(origin, destination) {
    const key = (typeof GOOGLE_MAPS_API_KEY !== 'undefined') ? GOOGLE_MAPS_API_KEY : '';
    const hasKey = key && !key.includes('YOUR') && !key.includes('___');
    if (hasKey) {
        try {
            const url = `https://maps.googleapis.com/maps/api/directions/json?origin=${encodeURIComponent(origin)}&destination=${encodeURIComponent(destination)}&mode=driving&key=${key}`;
            const resp = await fetch(url);
            const data = await resp.json();
            if (data.status === 'OK' && data.routes[0]) {
                const leg = data.routes[0].legs[0];
                return {
                    distance_km: Math.round((leg.distance.value / 1000) * 10) / 10,
                    duration_text: leg.duration.text
                };
            }
        } catch(e) { console.warn(e); }
    }
    // Proxy GAS jika ada
    if (typeof GAS_API_URL !== 'undefined' && GAS_API_URL && !GAS_API_URL.includes('___YOUR_DEPLOYMENT_ID___')) {
        try {
            const resp = await fetch(GAS_API_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: 'directions', origin, destination })
            });
            const data = await resp.json();
            if (data.status === 'success' && data.distance_km) {
                return { distance_km: data.distance_km, duration_text: data.duration_text };
            }
        } catch(e) { console.warn(e); }
    }
    return null;
}

function isNightTime() {
    const jam = new Date().getHours();
    const mulai = (typeof CONFIG !== 'undefined' && CONFIG.JAM_MALAM_MULAI) ? CONFIG.JAM_MALAM_MULAI : 22;
    const selesai = (typeof CONFIG !== 'undefined' && CONFIG.JAM_MALAM_SELESAI) ? CONFIG.JAM_MALAM_SELESAI : 5;
    return (jam >= mulai || jam <= selesai);
}