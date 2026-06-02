// ============================================================
// LAYANAN EVENT SOSIAL
// ============================================================
let stepEventKini = 1;

function eventNextStep(target) {
    if (target === 2) {
        const nama = document.getElementById('ev-nama').value.trim();
        const org = document.getElementById('ev-org').value.trim();
        const telp = document.getElementById('ev-telp').value.trim();
        if (!nama || !org || !telp) {
            showToast('Mohon lengkapi Nama PIC, Organisasi, dan Nomor WhatsApp Anda.', 'warning');
            return;
        }
    }
    if (target === 3) {
        const eventName = document.getElementById('ev-event').value.trim();
        const tanggal = document.getElementById('ev-tanggal').value;
        const lokasi = document.getElementById('ev-lokasi').value.trim();
        if (!eventName || !tanggal || !lokasi) {
            showToast('Mohon lengkapi Nama Acara, Tanggal Pelaksanaan, dan Alamat Lokasi Acara.', 'warning');
            return;
        }
    }
    for (let i = 1; i <= 3; i++) {
        const stepPanel = document.getElementById('event-step-' + i);
        if (stepPanel) stepPanel.classList.toggle('hidden', i !== target);
        const indicator = document.getElementById('step-' + i);
        if (indicator) {
            if (i < target) indicator.className = 'step done';
            else if (i === target) indicator.className = 'step active';
            else indicator.className = 'step';
        }
    }
    stepEventKini = target;
}

function prosesEvent() {
    const extras = Array.from(document.querySelectorAll('.ev-extra:checked')).map(c => c.value);
    const payload = {
        namaPIC: document.getElementById('ev-nama').value.trim(),
        organisasi: document.getElementById('ev-org').value.trim(),
        telepon: document.getElementById('ev-telp').value.trim(),
        email: document.getElementById('ev-email').value.trim(),
        namaEvent: document.getElementById('ev-event').value.trim(),
        tanggalEvent: document.getElementById('ev-tanggal').value,
        lokasiEvent: document.getElementById('ev-lokasi').value.trim(),
        tipeVenue: document.getElementById('ev-venue').value,
        estimasiPeserta: document.getElementById('ev-peserta').value,
        jumlahPerawat: document.getElementById('ev-perawat').value,
        durasiEvent: document.getElementById('ev-durasi').value,
        kebutuhanTambahan: extras.join(', ') || 'Tidak Ada',
        catatan: document.getElementById('ev-catatan').value.trim()
    };
    callBackend("kirimPemesananEvent", payload,
        r => { if (r.status === 'success') window.open(r.waUrl, '_blank'); else showToast('Gagal mengirim permohonan event: ' + r.message, 'danger'); },
        e => {
            // Fallback: buka WhatsApp manual dengan ringkasan permintaan event
            const reason = 'Koneksi sistem event gagal: ' + e;
            const teks = buildEventMessage(payload, reason);
            if (typeof openWhatsAppDirect === 'function') openWhatsAppDirect(teks);
            else window.open('https://api.whatsapp.com/send?phone=' + WHATSAPP_NOMOR_ADMIN + '&text=' + encodeURIComponent(teks), '_blank');
            showToast('Koneksi sistem event gagal. Mengalihkan ke WhatsApp untuk mengirim permintaan secara manual.', 'danger');
        }
    );
}

function buildEventMessage(payload, reason) {
    let teks = "*PERMINTAAN STANDBY MEDIS - AMBULANGO*\n";
    teks += "⚠️ *Catatan Sistem:* " + reason + "\n\n";
    teks += "👤 *PIC:* " + payload.namaPIC + "\n";
    teks += "🏢 *Organisasi:* " + payload.organisasi + "\n";
    teks += "📞 *Kontak:* " + payload.telepon + "\n";
    teks += "📧 *Email:* " + (payload.email || '-') + "\n";
    teks += "🎪 *Nama Acara:* " + payload.namaEvent + "\n";
    teks += "📅 *Tanggal:* " + payload.tanggalEvent + "\n";
    teks += "📍 *Lokasi:* " + payload.lokasiEvent + "\n";
    teks += "👥 *Estimasi Peserta:* " + payload.estimasiPeserta + "\n";
    teks += "🩺 *Kebutuhan:* " + payload.kebutuhanTambahan + "\n\n";
    teks += "Mohon konfirmasi ketersediaan tim medis dan estimasi biaya jika diperlukan.";
    return teks;
}

function bindEventNavigation() {
    document.getElementById('eventNextBtn1')?.addEventListener('click', () => eventNextStep(2));
    document.getElementById('eventNextBtn2')?.addEventListener('click', () => eventNextStep(3));
    document.getElementById('eventBackBtn2')?.addEventListener('click', () => eventNextStep(1));
    document.getElementById('eventBackBtn3')?.addEventListener('click', () => eventNextStep(2));
    document.getElementById('eventSubmitBtn')?.addEventListener('click', prosesEvent);
}

document.addEventListener('DOMContentLoaded', bindEventNavigation);