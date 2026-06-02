// ============================================================
// LAYANAN SOS
// ============================================================
function buildSOSMessage(payload, subject) {
    const waktu = new Date().toLocaleString('id-ID');
    const locationUrl = gpsKoordinat ? 'https://www.google.com/maps?q=' + gpsKoordinat : 'Tidak ada koordinat GPS tersedia';
    const locationSource = gpsSource ? gpsSource : 'Manual / Tidak Terdeteksi';
    const coordinatesText = gpsKoordinat || 'Tidak Tersedia';
    const mapsLinkText = gpsKoordinat ? locationUrl : 'Lokasi tidak dapat dibuka otomatis';

    let pesan = `🚨 *${subject}* 🚨\n====================================\n`;
    pesan += `⏰ *Waktu Darurat:* ${waktu} WIB\n`;
    pesan += `📡 *Sumber Lokasi:* ${locationSource}\n`;
    pesan += `📍 *Koordinat:* ${coordinatesText}\n`;
    pesan += `🔗 *Link Peta:* ${mapsLinkText}\n\n`;

    if (payload.namaPelapor) pesan += `👤 *Nama Pelapor:* ${payload.namaPelapor}\n`;
    if (payload.telepon) pesan += `📞 *Nomor Kontak:* ${payload.telepon}\n`;
    if (payload.alamatDeskripsi) pesan += `🏠 *Lokasi/Saran:* ${payload.alamatDeskripsi}\n`;
    if (payload.kondisiPasien) pesan += `🩺 *Kondisi Pasien:* ${payload.kondisiPasien}\n`;
    if (payload.jumlahPasien) pesan += `👥 *Jumlah Pasien:* ${payload.jumlahPasien}\n`;
    if (payload.koordinat) pesan += `🗺️ *Koordinat Terdeteksi:* ${payload.koordinat}\n`;

    pesan += `\n⚠️ *Mohon segera turunkan unit ambulans terdekat.*\n`;
    pesan += `📱 *Hubungi kembali jika ada perubahan kondisi / lokasi.*\n\n`;
    pesan += `Terima kasih.`;
    return pesan;
}

function openWhatsAppDirect(message) {
    const noreg = WHATSAPP_NOMOR_ADMIN;
    window.open('https://api.whatsapp.com/send?phone=' + noreg + '&text=' + encodeURIComponent(message), '_blank');
}

function kirimSOSCepat() {
    if (confirm("KIRIM EMERGENCY SOS SEKARANG?\nTindakan ini akan langsung mengarahkan Anda ke WhatsApp dengan koordinat darurat.")) {
        const payload = {
            namaPelapor: '',
            telepon: '',
            alamatDeskripsi: '',
            kondisiPasien: '',
            jumlahPasien: '',
            koordinat: gpsKoordinat || 'Tidak ada GPS (Manual)'
        };
        const pesan = buildSOSMessage(payload, 'DARURAT SOS CRITICAL - AMBULANGO');
        openWhatsAppDirect(pesan);
    }
}

function prosesSOSLengkap() {
    const nama = document.getElementById('sos-nama').value.trim();
    const telp = document.getElementById('sos-telepon').value.trim();
    const alamat = document.getElementById('sos-alamat').value.trim();
    if (!nama || !telp || !alamat) {
        showToast("Mohon isi Nama, Nomor Telepon, dan Keterangan Alamat agar kami dapat memproses panggilan SOS.", 'warning');
        return;
    }
    const payload = {
        namaPelapor: nama,
        telepon: telp,
        alamatDeskripsi: alamat,
        kondisiPasien: document.getElementById('sos-kondisi').value,
        jumlahPasien: document.getElementById('sos-jumlah').value,
        koordinat: gpsKoordinat || 'Tidak ada GPS (Manual)'
    };
    callBackend("kirimSOS", payload,
        r => {
            if (r.status === 'success') {
                window.open(r.waUrl, '_blank');
            } else {
                const pesan = buildSOSMessage(payload, 'DARURAT SOS LENGKAP - AMBULANGO');
                openWhatsAppDirect(pesan);
                showToast('Backend GAS tidak merespons. Laporan akan dibuka langsung melalui WhatsApp.', 'warning');
            }
        },
        e => {
            const pesan = buildSOSMessage(payload, 'DARURAT SOS LENGKAP - AMBULANGO');
            openWhatsAppDirect(pesan);
            showToast('Koneksi transmisi data gagal. Mengalihkan ke WhatsApp langsung.', 'danger');
        }
    );
}