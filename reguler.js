// reguler.js - Real-time Ojek Online style Ambulance Cost Calculator
// Uses mapDistanceKm from map.js (set by draggable markers on Leaflet)
// ============================================================

function prosesHitung() {
    const asalEl = document.getElementById('asal');
    const tujuanEl = document.getElementById('tujuan');

    if (!asalEl) return;

    const asal = asalEl.value.trim();
    const tujuan = tujuanEl ? tujuanEl.value.trim() : '';
    const jenisAmbulans = document.getElementById('jenisAmbulans').value;
    const isPP = document.getElementById('isPP').checked;
    const waktuTunggu = parseInt(document.getElementById('waktuTunggu').value) || 0;
    const petiMati = document.getElementById('petiMati')?.checked || false;
    const formalin = document.getElementById('formalin')?.checked || false;

    // 1. Toggle visibility based on selected unit
    const transportOptions = document.getElementById('transportOptions');
    const waktuTungguContainer = document.getElementById('waktuTungguContainer');
    const jenazahOptions = document.getElementById('jenazahOptions');

    if (jenisAmbulans === 'Transportasi') {
        if (transportOptions) transportOptions.classList.remove('hidden');
        if (jenazahOptions) jenazahOptions.classList.add('hidden');
        if (isPP) {
            if (waktuTungguContainer) waktuTungguContainer.classList.remove('hidden');
        } else {
            if (waktuTungguContainer) waktuTungguContainer.classList.add('hidden');
            const wtSelect = document.getElementById('waktuTunggu');
            if (wtSelect) wtSelect.value = "0";
        }
    } else if (jenisAmbulans === 'Jenazah') {
        if (transportOptions) transportOptions.classList.add('hidden');
        if (waktuTungguContainer) waktuTungguContainer.classList.add('hidden');
        if (jenazahOptions) jenazahOptions.classList.remove('hidden');
        // Reset PP values when Jenazah is active
        document.getElementById('isPP').checked = false;
        const wtSelect = document.getElementById('waktuTunggu');
        if (wtSelect) wtSelect.value = "0";
    }

    // 2. Get distance from map markers (globally set by map.js)
    const jarak = (typeof mapDistanceKm !== 'undefined') ? mapDistanceKm : 0;

    const placeholder = document.getElementById('placeholder');
    const panelHasil = document.getElementById('panelHasil');

    // Show results as long as both locations have been set and distance > 0
    if (!asal || !tujuan || jarak <= 0) {
        if (placeholder) placeholder.classList.remove('hidden');
        if (panelHasil) panelHasil.classList.add('hidden');
        return;
    }

    if (placeholder) placeholder.classList.add('hidden');
    if (panelHasil) panelHasil.classList.remove('hidden');

    // 3. Use CONFIG tariffs based on unit type
    const conf = (typeof CONFIG !== 'undefined') ? CONFIG : {};
    const tarifLayanan = (conf.TARIF && conf.TARIF[jenisAmbulans]) 
        ? conf.TARIF[jenisAmbulans] 
        : { dasar: 150000, perKm: 13500 };

    const TARIF_DASAR = tarifLayanan.dasar;
    const PER_KM = tarifLayanan.perKm;

    // Tarif Jarak: 5 KM pertama sudah termasuk dalam tarif dasar
    let biayaJarak = 0;
    if (jarak > 5) {
        const kelebihan = jarak - 5;
        biayaJarak = kelebihan * PER_KM;
    }
    
    const subtotal = TARIF_DASAR + biayaJarak;

    // Pulang-Pergi & Waktu Tunggu
    let biayaPerjalanan = subtotal;
    let biayaTunggu = 0;
    if (jenisAmbulans === 'Transportasi') {
        if (isPP) {
            biayaPerjalanan = subtotal * 2;
            biayaTunggu = waktuTunggu * 10000;
        }
    }

    // Tambahan Jenazah
    let biayaJenazah = 0;
    if (jenisAmbulans === 'Jenazah') {
        if (petiMati) biayaJenazah += 1800000;
        if (formalin) biayaJenazah += 1800000;
    }

    // Estimasi Total Tarif
    const total = biayaPerjalanan + biayaTunggu + biayaJenazah;

    // 4. Update UI results
    const txtTotalEl = document.getElementById('txtTotal');
    const txtAsalRiilEl = document.getElementById('txtAsalRiil');
    const txtTujuanRiilEl = document.getElementById('txtTujuanRiil');
    const txtTotalJarakEl = document.getElementById('txtTotalJarak');
    const txtDurasiEl = document.getElementById('txtDurasi');
    const txtEstimationSourceEl = document.getElementById('txtEstimationSource');

    if (txtTotalEl) txtTotalEl.innerText = formatRupiah(total);
    if (txtAsalRiilEl) txtAsalRiilEl.innerText = asal;
    if (txtTujuanRiilEl) txtTujuanRiilEl.innerText = tujuan;
    if (txtTotalJarakEl) {
        if (jarak > 0.5) {
            txtTotalJarakEl.innerText = `${jarak} Km`;
        } else {
            txtTotalJarakEl.innerText = '⚠️ Konfigurasi API';
            txtTotalJarakEl.style.fontSize = '0.9rem';
        }
    }
    
    // Estimasi waktu
    let durasiMenit;
    let durasiText;
    const gmapsEta = (typeof mapDurationSec !== 'undefined') ? mapDurationSec : 0;
    const routeSrc = (typeof mapRouteSource !== 'undefined') ? mapRouteSource : 'haversine';

    if (gmapsEta > 0 && routeSrc === 'google-maps') {
        // ETA dari Google Maps sudah dikoreksi kecepatan ambulans ×1.3
        durasiMenit = Math.max(3, Math.round(gmapsEta / 60));
        const jam = Math.floor(durasiMenit / 60);
        const sisa = durasiMenit % 60;
        durasiText = jam > 0 ? `${jam} jam ${sisa} menit` : `${durasiMenit} menit`;
        if (txtDurasiEl) txtDurasiEl.innerText = durasiText;
        if (txtEstimationSourceEl) txtEstimationSourceEl.innerText = '🗺️ Google Maps (Jalan Raya)';
    } else {
        // Fallback: estimasi manual 40 km/h + buffer 5 menit
        durasiMenit = Math.max(5, Math.round((jarak / 40) * 60 + 5));
        const jam = Math.floor(durasiMenit / 60);
        const sisa = durasiMenit % 60;
        durasiText = jam > 0 ? `${jam} jam ${sisa} menit` : `${durasiMenit} menit`;
        if (txtDurasiEl) txtDurasiEl.innerText = durasiText;
        if (txtEstimationSourceEl) txtEstimationSourceEl.innerText = '📍 Estimasi Jarak';
    }

    // Breakdown details
    const cTarifDasarEl = document.getElementById('cTarifDasar');
    const cTarifJarakEl = document.getElementById('cTarifJarak');
    const cBiayaTungguEl = document.getElementById('cBiayaTunggu');

    if (cTarifDasarEl) cTarifDasarEl.innerText = formatRupiah(TARIF_DASAR);
    if (cTarifJarakEl) cTarifJarakEl.innerText = formatRupiah(biayaJarak);
    if (cBiayaTungguEl) cBiayaTungguEl.innerText = formatRupiah(biayaTunggu);

    // Jenazah extras rows
    const rowJenazahExtras = document.getElementById('rowJenazahExtras');
    if (biayaJenazah > 0) {
        const cBiayaJenazahEl = document.getElementById('cBiayaJenazah');
        if (cBiayaJenazahEl) cBiayaJenazahEl.innerText = formatRupiah(biayaJenazah);
        if (rowJenazahExtras) rowJenazahExtras.classList.remove('hidden');
    } else {
        if (rowJenazahExtras) rowJenazahExtras.classList.add('hidden');
    }

    // PP row
    const rowPP = document.getElementById('rowPP');
    if (isPP && jenisAmbulans === 'Transportasi') {
        const cBiayaPPEl = document.getElementById('cBiayaPP');
        if (cBiayaPPEl) cBiayaPPEl.innerText = formatRupiah(biayaPerjalanan - subtotal);
        if (rowPP) rowPP.classList.remove('hidden');
    } else {
        if (rowPP) rowPP.classList.add('hidden');
    }

    // 5. WhatsApp Integration Message
    const noreg = (typeof WHATSAPP_NOMOR_ADMIN !== 'undefined') ? WHATSAPP_NOMOR_ADMIN : "6281225044520";
    const extras = [];
    if (biayaTunggu > 0) extras.push('• Biaya Waktu Tunggu (' + waktuTunggu + ' Jam): ' + formatRupiah(biayaTunggu));
    if (jenisAmbulans === 'Jenazah') {
        if (petiMati) extras.push('• Peti Mati Eksklusif: Rp 1.800.000');
        if (formalin) extras.push('• Pengawetan Formalin Medis: Rp 1.800.000');
    }

    const sumberRute = routeSrc === 'google-maps' ? 'Rute Jalan Raya (Google Maps)' : 'Estimasi Jarak';
    let teks = "*ORDER AMBULANS INSTAN - AMBULANGO*\n===========================\n" +
        "*Unit Layanan:* " + jenisAmbulans + "\n" +
        "📍 *Penjemputan:* " + asal + "\n" +
        "🏥 *Tujuan:* " + tujuan + "\n" +
        "📏 *Jarak Perjalanan:* " + jarak + " Km (" + sumberRute + ")\n" +
        "⏱️ *Estimasi Waktu Ambulans:* " + durasiText + "\n" +
        "↩️ *Rute Pulang-Pergi (PP):* " + (isPP ? 'Ya' : 'Tidak') + "\n";
    if (isPP && waktuTunggu > 0) {
        teks += "⏳ *Waktu Tunggu:* " + waktuTunggu + " Jam\n";
    }
    if (extras.length) {
        teks += "\n*Biaya Tambahan:*\n" + extras.join("\n") + "\n";
    }
    teks += "💰 *ESTIMASI TOTAL TARIF: " + formatRupiah(total) + "*\n===========================\nMohon konfirmasi ketersediaan armada segera. Terima kasih!";

    const waBtn = document.getElementById('btnWA');
    if (waBtn) {
        waBtn.href = 'https://api.whatsapp.com/send?phone=' + noreg + '&text=' + encodeURIComponent(teks);
        waBtn.innerText = 'Pesan Ambulans via WhatsApp';
    }
}