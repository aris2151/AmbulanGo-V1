#!/usr/bin/env node
/**
 * Icon Resizer untuk AmbulanGo PWA
 * Mengubah gambar ambulans menjadi ukuran icon yang diperlukan
 * 
 * Cara pakai:
 * 1. Simpan gambar ambulans dengan nama: ambulance.png (atau nama lain)
 * 2. Jalankan: node resize-icon.js ambulance.png
 * 3. Icons akan tersimpan sebagai icon-192x192.png dan icon-512x512.png
 */

const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

// Ambil nama file dari argument
const inputFile = process.argv[2] || 'ambulance.png';

// Validasi file exists
if (!fs.existsSync(inputFile)) {
  console.error(`❌ File tidak ditemukan: ${inputFile}`);
  console.error('\nCaranya:');
  console.error('1. Simpan gambar ambulans ke folder proyek dengan nama: ambulance.png');
  console.error('2. Jalankan: node resize-icon.js ambulance.png');
  console.error('\nAtau gunakan nama file lain:');
  console.error('   node resize-icon.js nama-gambar-anda.png');
  process.exit(1);
}

async function resizeIcon() {
  try {
    console.log(`🚑 Mengubah ${inputFile} menjadi PWA icons...\n`);

    // Baca image
    const image = sharp(inputFile);
    
    // Dapatkan metadata untuk tahu dimensi asli
    const metadata = await image.metadata();
    console.log(`📸 Gambar asli: ${metadata.width}x${metadata.height} px`);

    // Resize ke 512x512
    console.log('Creating icon-512x512.png...');
    await sharp(inputFile)
      .resize(512, 512, {
        fit: 'cover',        // Potong jika perlu untuk memenuhi ukuran
        position: 'center'
      })
      .toFile('icon-512x512.png');
    console.log('✅ icon-512x512.png dibuat');

    // Resize ke 192x192
    console.log('Creating icon-192x192.png...');
    await sharp(inputFile)
      .resize(192, 192, {
        fit: 'cover',
        position: 'center'
      })
      .toFile('icon-192x192.png');
    console.log('✅ icon-192x192.png dibuat');

    console.log('\n✅ Semua icon berhasil dibuat!');
    console.log('📁 File tersimpan di folder root:\n');
    console.log('  - icon-192x192.png (untuk Android home screen)');
    console.log('  - icon-512x512.png (untuk splash screen)');
    console.log('\n🚀 Aplikasi PWA siap untuk diinstall di Android!');

  } catch (error) {
    console.error('❌ Error resizing icon:', error.message);
    console.error('\nPastikan:');
    console.error('1. File gambar ada di folder yang benar');
    console.error('2. Format gambar adalah PNG, JPG, atau WebP');
    console.error('3. Jalankan: npm install sharp');
    process.exit(1);
  }
}

// Run
resizeIcon();
