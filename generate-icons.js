#!/usr/bin/env node
/**
 * Simple Icon Generator untuk AmbulanGo PWA
 * Generates 192x192 dan 512x512 PNG icons dari SVG
 * 
 * Cara pakai:
 * 1. Install dependency: npm install sharp
 * 2. Jalankan: node generate-icons.js
 * 3. Icons akan tersimpan di folder root
 */

const fs = require('fs');
const path = require('path');

// Cek apakah sharp tersedia
let sharp;
try {
  sharp = require('sharp');
} catch (e) {
  console.error('❌ Library "sharp" tidak ditemukan.');
  console.error('Silakan install dengan: npm install sharp');
  console.error('\nAlternatif lebih mudah:');
  console.error('1. Download icon dari: https://favicon.io/emoji-favicons/ambulance/');
  console.error('2. Atau gunakan: https://www.favicon-generator.org/');
  console.error('3. Upload gambar merah dengan ambulans emoji, download PNG 512x512');
  console.error('4. Rename jadi icon-512x512.png, copy ke folder proyek');
  console.error('5. Buat copy icon-192x192.png dengan resize 192x192');
  process.exit(1);
}

// SVG ambulans sederhana (logo petir + AG)
const ambulanceSVG = `
<svg width="512" height="512" viewBox="0 0 512 512" xmlns="http://www.w3.org/2000/svg">
  <!-- Background circle -->
  <circle cx="256" cy="256" r="256" fill="#E11D48"/>
  
  <!-- Ambulance emoji style -->
  <g transform="translate(150, 120) scale(2)">
    <!-- Ambulance body -->
    <path d="M 40 60 Q 40 50, 50 50 L 130 50 Q 140 50, 140 60 L 140 100 Q 140 110, 130 110 L 50 110 Q 40 110, 40 100 Z" 
          fill="white" stroke="#E11D48" stroke-width="2"/>
    
    <!-- Front cabin -->
    <circle cx="55" cy="90" r="8" fill="#333"/>
    <circle cx="55" cy="90" r="5" fill="white"/>
    
    <!-- Wheels -->
    <circle cx="65" cy="110" r="6" fill="#333"/>
    <circle cx="125" cy="110" r="6" fill="#333"/>
    
    <!-- Red cross symbol -->
    <g transform="translate(80, 70)">
      <rect x="-3" y="-15" width="6" height="30" fill="#E11D48"/>
      <rect x="-15" y="-3" width="30" height="6" fill="#E11D48"/>
    </g>
  </g>
  
  <!-- AG text (AmbulanGo) -->
  <text x="256" y="420" font-family="Arial, sans-serif" font-size="48" font-weight="bold" 
        text-anchor="middle" fill="white">AG</text>
</svg>
`;

async function generateIcons() {
  try {
    console.log('🚑 Generating AmbulanGo PWA icons...\n');

    // Konversi SVG ke buffer
    const svgBuffer = Buffer.from(ambulanceSVG);

    // Generate 512x512
    console.log('Creating icon-512x512.png...');
    await sharp(svgBuffer)
      .png()
      .resize(512, 512, {
        fit: 'contain',
        background: { r: 225, g: 29, b: 72, alpha: 1 }
      })
      .toFile('icon-512x512.png');
    console.log('✅ icon-512x512.png dibuat');

    // Generate 192x192
    console.log('Creating icon-192x192.png...');
    await sharp(svgBuffer)
      .png()
      .resize(192, 192, {
        fit: 'contain',
        background: { r: 225, g: 29, b: 72, alpha: 1 }
      })
      .toFile('icon-192x192.png');
    console.log('✅ icon-192x192.png dibuat');

    console.log('\n✅ Semua icon berhasil dibuat!');
    console.log('📁 File tersimpan di folder root:\n');
    console.log('  - icon-192x192.png (untuk Android home screen)');
    console.log('  - icon-512x512.png (untuk splash screen)');
    console.log('\n🚀 Aplikasi PWA siap untuk diinstall di Android!');

  } catch (error) {
    console.error('❌ Error generating icons:', error.message);
    process.exit(1);
  }
}

// Run
generateIcons();
