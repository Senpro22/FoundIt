// Cek data seed tanpa database. Jalankan: npm test
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { USERS, REPORTS, MATCHES, FOTO_SEED } = require('./seed');

// Sama dengan frontend/src/konstanta.ts, supaya filter katalog menemukan data seed.
const KATEGORI = ['Dompet & Kartu', 'Elektronik', 'Kunci', 'Tas', 'Pakaian', 'Dokumen', 'Lainnya'];
const LOKASI = [
  'SGLC',
  'ERIC',
  'Departemen Teknik Elektro dan Teknologi Informasi',
  'Departemen Teknik Arsitektur dan Perencanaan',
  'Departemen Teknik Geodesi',
  'Departemen Teknik Geologi',
  'Departemen Teknik Kimia',
  'Departemen Teknik Mesin dan Industri',
  'Departemen Teknik Nuklir dan Teknik Fisika',
  'Departemen Teknik Sipil dan Lingkungan',
  'Perpustakaan Fakultas Teknik',
  'Kantin Fakultas Teknik',
  'Area Parkir Fakultas Teknik',
  'Taman dan Area Terbuka Fakultas Teknik',
  'Masjid Fakultas Teknik',
  'Sekitar Tugu Fakultas Teknik',
  'Lainnya',
];

test('setiap laporan seed valid dan fotonya ada', () => {
  const akun = new Set(USERS.map((u) => u.key));
  for (const r of REPORTS) {
    assert.ok(akun.has(r.oleh), `${r.key}: akun ${r.oleh} tidak ada`);
    assert.ok(['hilang', 'ditemukan'].includes(r.tipe), r.key);
    assert.ok(KATEGORI.includes(r.kategori), `${r.key}: kategori ${r.kategori}`);
    assert.ok(LOKASI.includes(r.lokasi), `${r.key}: lokasi ${r.lokasi}`);
    assert.ok(['pending', 'disetujui', 'ditolak'].includes(r.status), r.key);
    assert.equal(r.status === 'ditolak', Boolean(r.alasan_tolak), `${r.key}: alasan_tolak wajib hanya untuk ditolak`);
    if (r.foto) assert.ok(fs.existsSync(path.join(FOTO_SEED, r.foto)), `${r.key}: foto ${r.foto} tidak ada`);
  }
  assert.equal(new Set(REPORTS.map((r) => r.key)).size, REPORTS.length, 'key laporan dobel');
  assert.ok(USERS.every((u) => u.email.endsWith('@foundit.test')), 'akun seed harus @foundit.test supaya bisa dibersihkan');
});

test('kecocokan seed memasangkan laporan hilang dan temuan yang disetujui', () => {
  const byKey = Object.fromEntries(REPORTS.map((r) => [r.key, r]));
  for (const m of MATCHES) {
    assert.equal(byKey[m.hilang]?.tipe, 'hilang', m.hilang);
    assert.equal(byKey[m.temuan]?.tipe, 'ditemukan', m.temuan);
    assert.equal(byKey[m.hilang].status, 'disetujui');
    assert.equal(byKey[m.temuan].status, 'disetujui');
    for (const s of [m.visual, m.teks, m.confidence]) assert.ok(s >= 0 && s <= 1, 'skor harus 0–1');
  }
});
