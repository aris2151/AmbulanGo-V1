// ui.js - Utilities dan callBackend
// ============================================================

function switchTab(nama, el) {
    document.querySelectorAll('.panel').forEach(p => p.classList.remove('active'));
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    const targetPanel = document.getElementById('panel-' + nama);
    if (targetPanel) targetPanel.classList.add('active');
    el.classList.add('active');
}

function setBackendStatus(message, level = 'info') {
    const el = document.getElementById('backendStatus');
    if (!el) return;
    el.classList.remove('hidden', 'error', 'ok', 'offline');
    if (level === 'error') el.classList.add('error');
    else if (level === 'ok') el.classList.add('ok');
    else if (level === 'offline') el.classList.add('offline');
    const prefix = level === 'ok' ? '✅' : level === 'offline' ? '⚠️' : level === 'error' ? '❌' : 'ℹ️';
    el.textContent = prefix + ' ' + message;
}

function formatRupiah(n) {
    return 'Rp ' + Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

function showToast(message, type = 'info', duration = 3200) {
    const toast = document.getElementById('toast');
    if (!toast) return;
    toast.textContent = message;
    toast.className = `toast show toast-${type}`;
    if (window._toastTimer) clearTimeout(window._toastTimer);
    window._toastTimer = setTimeout(() => toast.className = 'toast hidden', duration);
}

function setLoading(on) {
    const placeholder = document.getElementById('placeholder');
    const loading = document.getElementById('loading');
    const hasil = document.getElementById('panelHasil');
    const btn = document.getElementById('btnHitung');
    if (placeholder) placeholder.classList.toggle('hidden', on);
    if (loading) loading.classList.toggle('hidden', !on);
    if (hasil) hasil.classList.add('hidden');
    if (btn) btn.disabled = on;
}

async function callBackend(methodName, payload, successHandler, failureHandler) {
    if (methodName === 'hitungEstimasi') {
        try {
            setBackendStatus('Menghitung jarak...', 'info');
            const { distance, duration, source } = await getDrivingDistance(payload.asal, payload.tujuan);
            const isMalam = isNightTime();
            const petiMati = document.getElementById('petiMati')?.checked || false;
            const formalin = document.getElementById('formalin')?.checked || false;
            const biaya = calculateCost({
                jarakKm: distance,
                jenisLayanan: payload.jenisAmbulans,
                isPP: payload.isPP,
                waktuTungguJam: parseInt(payload.waktuTunggu) || 0,
                isMalam,
                petiMati,
                formalin
            });
            const result = {
                status: 'success',
                source,
                total: biaya.total,
                totalJarak: distance,
                durasi: duration,
                rincian: biaya.rincian,
                asalRiil: payload.asal,
                tujuanRiil: payload.tujuan
            };
            setBackendStatus(`Estimasi via ${source}`, source === 'google' ? 'ok' : 'offline');
            successHandler(result);
        } catch (err) {
            failureHandler(err.message);
        }
        return;
    }
    // Untuk SOS & Event, tetap panggil GAS jika ada
    if (typeof USE_GAS !== 'undefined' && !USE_GAS) {
        failureHandler('Mode offline');
        return;
    }
    if (typeof GAS_API_URL === 'undefined' || GAS_API_URL.includes('___YOUR_DEPLOYMENT_ID___')) {
        failureHandler('GAS_API_URL belum dikonfigurasi');
        return;
    }
    try {
        const response = await fetch(GAS_API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: methodName, data: payload })
        });
        const result = await response.json();
        if (result.status === 'success') successHandler(result);
        else failureHandler(result.message);
    } catch (err) {
        failureHandler(err.message);
    }
}