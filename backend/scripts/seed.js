// Isi database dengan data contoh untuk demo dan testing lokal.
// Jalankan dari folder backend: node scripts/seed.js
//
// Aman diulang: data seed lama (milik akun @foundit.test) dihapus dulu, data lain tidak disentuh.
// Akun dan password demo ada di seed/README.md.
require('dotenv').config();

const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
const { Op } = require('sequelize');

const sequelize = require('../config/database');
const User = require('../models/user');
const Report = require('../models/report');
const Match = require('../models/match');
const Claim = require('../models/claim');
const Notification = require('../models/notification');
const EmailDelivery = require('../models/emailDelivery');

const FOTO_SEED = path.resolve(__dirname, '../seed/foto');
const UPLOADS = path.resolve(__dirname, '../uploads');
const PASSWORD = 'foundit-demo-2026';

const USERS = [
  { key: 'petugas', nama: 'Petugas Kusnadi', email: 'petugas@foundit.test', role: 'admin' },
  { key: 'rina', nama: 'Rina Anggraini', email: 'rina@foundit.test', role: 'user' },
  { key: 'budi', nama: 'Budi Santoso', email: 'budi@foundit.test', role: 'user' },
];

// jam = berapa jam lalu kejadiannya.
const REPORTS = [
  { key: 'dompet-temuan', oleh: 'budi', tipe: 'ditemukan', kategori: 'Dompet & Kartu', lokasi: 'Perpustakaan Fakultas Teknik', jam: 2, foto: 'dompet.webp', status: 'disetujui',
    deskripsi: 'Dompet kulit coklat ditemukan di meja lantai 2 dekat stopkontak. Isi tidak dibuka.' },
  { key: 'dompet-rina', oleh: 'rina', tipe: 'hilang', kategori: 'Dompet & Kartu', lokasi: 'Perpustakaan Fakultas Teknik', jam: 3, foto: 'dompet-pemilik.webp', status: 'disetujui',
    deskripsi: 'Dompet kulit coklat, isi KTM atas nama Rina A. dan kartu e-money.' },
  { key: 'iphone-temuan', oleh: 'budi', tipe: 'ditemukan', kategori: 'Elektronik', lokasi: 'Kantin Fakultas Teknik', jam: 5, foto: 'iphone.webp', status: 'disetujui',
    deskripsi: 'iPhone 13 biru, casing bening, layar retak di pojok kanan atas.' },
  { key: 'payung', oleh: 'rina', tipe: 'hilang', kategori: 'Lainnya', lokasi: 'SGLC', jam: 26, foto: 'payung.webp', status: 'disetujui',
    deskripsi: 'Payung lipat hitam merek Fibrella, ada tali pengikat di gagangnya.' },
  { key: 'kunci-motor', oleh: 'budi', tipe: 'ditemukan', kategori: 'Kunci', lokasi: 'Masjid Fakultas Teknik', jam: 30, foto: 'kunci-motor.webp', status: 'disetujui',
    deskripsi: 'Kunci motor Honda dengan gantungan boneka beruang.' },
  { key: 'ktm', oleh: 'budi', tipe: 'ditemukan', kategori: 'Dokumen', lokasi: 'Perpustakaan Fakultas Teknik', jam: 70, foto: 'ktm.webp', status: 'disetujui',
    deskripsi: 'KTM atas nama Sari P., ditemukan di meja baca.' },
  { key: 'earbuds', oleh: 'budi', tipe: 'ditemukan', kategori: 'Elektronik', lokasi: 'Perpustakaan Fakultas Teknik', jam: 75, foto: 'earbuds.webp', status: 'disetujui',
    deskripsi: 'Earbuds putih dalam case, satu sisi ada stiker bintang.' },
  { key: 'totebag', oleh: 'rina', tipe: 'hilang', kategori: 'Tas', lokasi: 'SGLC', jam: 96, foto: 'totebag.webp', status: 'disetujui',
    deskripsi: 'Tote bag kanvas krem berisi buku Kalkulus dan binder biru.' },
  { key: 'jaket', oleh: 'budi', tipe: 'ditemukan', kategori: 'Pakaian', lokasi: 'Kantin Fakultas Teknik', jam: 140, foto: 'jaket.webp', status: 'disetujui',
    deskripsi: 'Jaket denim biru ukuran M, tertinggal di kursi kantin.' },
  { key: 'iphone-hilang', oleh: 'rina', tipe: 'hilang', kategori: 'Elektronik', lokasi: 'Kantin Fakultas Teknik', jam: 6, foto: null, status: 'pending',
    deskripsi: 'iPhone 13 biru, casing bening.' },
  { key: 'kunci-kos', oleh: 'budi', tipe: 'ditemukan', kategori: 'Kunci', lokasi: 'Perpustakaan Fakultas Teknik', jam: 8, foto: 'kunci-kos.webp', status: 'pending',
    deskripsi: 'Kunci kos dua buah dengan gantungan karet.' },
  { key: 'map', oleh: 'rina', tipe: 'hilang', kategori: 'Dokumen', lokasi: 'Masjid Fakultas Teknik', jam: 9, foto: 'map.webp', status: 'pending',
    deskripsi: 'Map biru berisi berkas KP.' },
  { key: 'tes', oleh: 'rina', tipe: 'hilang', kategori: 'Lainnya', lokasi: 'Kantin Fakultas Teknik', jam: 12, foto: null, status: 'ditolak',
    deskripsi: 'tes', alasan_tolak: 'Deskripsi terlalu singkat untuk dicocokkan.' },
];

// Skor 0–1 sesuai docs/api-contract.md.
const MATCHES = [
  { hilang: 'dompet-rina', temuan: 'dompet-temuan', visual: 0.91, teks: 0.86, confidence: 0.92 },
  { hilang: 'dompet-rina', temuan: 'earbuds', visual: 0.42, teks: 0.58, confidence: 0.61 },
];

async function seed() {
  if (process.env.NODE_ENV === 'production') throw new Error('Seed tidak boleh dijalankan di production.');

  await sequelize.authenticate();
  await sequelize.sync();

  const now = Date.now();
  const hash = await bcrypt.hash(PASSWORD, 12);

  const hasil = await sequelize.transaction(async (transaction) => {
    // Hapus data seed lama: hanya laporan milik akun seed beserta match/klaimnya.
    const lama = await User.findAll({ where: { email: USERS.map((u) => u.email) }, transaction });
    const lamaReports = await Report.findAll({ where: { user_id: lama.map((u) => u.id) }, attributes: ['id'], transaction });
    const idLama = lamaReports.map((r) => r.id);
    if (idLama.length) {
      await Notification.destroy({where: {report_id: idLama}, transaction});
      await EmailDelivery.destroy({where: {report_id: idLama}, transaction});
      await Match.destroy({ where: { [Op.or]: [{ lost_report_id: idLama }, { found_report_id: idLama }] }, transaction });
      await Claim.destroy({ where: { found_report_id: idLama }, transaction });
      await Report.destroy({ where: { id: idLama }, transaction });
    }

    const user = {};
    for (const u of USERS) {
      const [row] = await User.findOrCreate({ where: { email: u.email }, defaults: { nama: u.nama, password_hash: hash, role: u.role }, transaction });
      await row.update({ nama: u.nama, password_hash: hash, role: u.role }, { transaction });
      user[u.key] = row.id;
    }

    const report = {};
    for (const r of REPORTS) {
      const waktu = new Date(now - r.jam * 3600e3);
      const dilaporkan = new Date(Math.min(now, waktu.getTime() + 20 * 60e3));
      const row = await Report.create(
        {
          user_id: user[r.oleh],
          tipe: r.tipe,
          kategori: r.kategori,
          lokasi: r.lokasi,
          waktu_kejadian: waktu,
          deskripsi: r.deskripsi,
          foto_url: r.foto ? `/uploads/seed-${r.foto}` : null,
          status: r.status,
          alasan_tolak: r.alasan_tolak ?? null,
          createdAt: dilaporkan,
        },
        { transaction },
      );
      report[r.key] = row.id;
    }

    for (const m of MATCHES) {
      await Match.create(
        {
          lost_report_id: report[m.hilang],
          found_report_id: report[m.temuan],
          visual_score: m.visual,
          text_score: m.teks,
          confidence_score: m.confidence,
          status: 'pending',
        },
        { transaction },
      );
    }

    // updatedAt ikut createdAt supaya laporan tidak dianggap "baru disetujui, AI masih memproses".
    await sequelize.query('UPDATE reports SET "updatedAt" = "createdAt" WHERE id IN (:ids)', {
      replacements: { ids: Object.values(report) },
      transaction,
    });

    return { users: USERS.length, reports: REPORTS.length, matches: MATCHES.length };
  });

  // Foto disalin setelah database berhasil, ke folder uploads/ yang dilayani server.
  fs.mkdirSync(UPLOADS, { recursive: true });
  for (const f of new Set(REPORTS.map((r) => r.foto).filter(Boolean))) {
    fs.copyFileSync(path.join(FOTO_SEED, f), path.join(UPLOADS, `seed-${f}`));
  }

  return hasil;
}

module.exports = { USERS, REPORTS, MATCHES, FOTO_SEED };

if (require.main === module) {
  seed()
    .then((h) => {
      console.log(`Seed selesai: ${h.users} akun, ${h.reports} laporan, ${h.matches} kecocokan.`);
      console.log('Akun demo: lihat backend/seed/README.md');
    })
    .catch((err) => {
      console.error('Seed gagal:', err.message);
      process.exitCode = 1;
    })
    .finally(() => sequelize.close());
}
