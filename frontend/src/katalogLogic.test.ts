// Jalankan: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FILTER_AWAL, adaFilter, cocokLokasi, judulKartu, kelompokHari, lokasiLengkap, saring, terbaruDulu, waktuRelatif, waktuSingkat, type Laporan } from './katalogLogic.ts';

const now = new Date('2026-10-02T15:00').getTime();
const JAM = 60 * 60 * 1000;

const lap = (id: number, isi: Partial<Laporan>): Laporan => ({
  id,
  tipe: 'ditemukan',
  kategori: 'Dompet & Kartu',
  lokasi: 'Perpustakaan Pusat',
  waktu_kejadian: new Date(now - 2 * JAM).toISOString(),
  deskripsi: 'Dompet kulit cokelat model lipat.',
  foto_url: null,
  status: 'disetujui',
  createdAt: new Date(now - JAM).toISOString(),
  ...isi,
});

const data = [
  lap(1, {}),
  lap(2, { tipe: 'hilang', kategori: 'Elektronik', lokasi: 'Kantin Fakultas Teknik', deskripsi: 'Earphone TWS putih' }),
  lap(3, { kategori: 'Kunci', lokasi: 'Parkiran motor FT', deskripsi: 'Kunci motor gantungan biru', waktu_kejadian: new Date(now - 10 * 24 * JAM).toISOString() }),
];

const ids = (xs: Laporan[]) => xs.map((x) => x.id);

test('tanpa filter semua laporan tampil', () => {
  assert.deepEqual(ids(saring(data, FILTER_AWAL, now)), [1, 2, 3]);
  assert.equal(adaFilter(FILTER_AWAL), false);
});

test('filter tipe dan kategori', () => {
  assert.deepEqual(ids(saring(data, { ...FILTER_AWAL, tipe: 'hilang' }, now)), [2]);
  assert.deepEqual(ids(saring(data, { ...FILTER_AWAL, kategori: 'Kunci' }, now)), [3]);
});

test('lokasi "Lainnya" menangkap lokasi bebas di luar daftar', () => {
  assert.equal(cocokLokasi('Parkiran motor FT', 'Lainnya'), true);
  assert.equal(cocokLokasi('Perpustakaan Fakultas Teknik', 'Lainnya'), false);
  assert.equal(cocokLokasi('SGLC', 'Lainnya'), false);
  assert.equal(cocokLokasi('Lainnya', 'Lainnya'), true);
  assert.equal(cocokLokasi('Perpustakaan Pusat', 'Lainnya'), true);
  assert.deepEqual(ids(saring(data, { ...FILTER_AWAL, lokasi: 'Lainnya' }, now)), [1, 3]);
});

test('filter mendukung pilihan lokasi Fakultas Teknik', () => {
  const laporanFT = [
    lap(1, { lokasi: 'SGLC' }),
    lap(2, { lokasi: 'ERIC' }),
    lap(3, { lokasi: 'Departemen Teknik Elektro dan Teknologi Informasi' }),
    lap(4, { lokasi: 'Lainnya', lokasi_detail: 'Dekat pos satpam' }),
  ];

  assert.deepEqual(
    ids(saring(laporanFT, { ...FILTER_AWAL, lokasi: 'SGLC' }, now)),
    [1]
  );

  assert.deepEqual(
    ids(saring(laporanFT, { ...FILTER_AWAL, lokasi: 'ERIC' }, now)),
    [2]
  );

  assert.deepEqual(
    ids(saring(laporanFT, {
      ...FILTER_AWAL,
      lokasi: 'Departemen Teknik Elektro dan Teknologi Informasi',
    }, now)),
    [3]
  );

  assert.deepEqual(
    ids(saring(laporanFT, { ...FILTER_AWAL, lokasi: 'Lainnya' }, now)),
    [4]
  );
});

test('rentang waktu memakai waktu kejadian', () => {
  assert.deepEqual(ids(saring(data, { ...FILTER_AWAL, rentang: '7h' }, now)), [1, 2]);
  assert.deepEqual(ids(saring(data, { ...FILTER_AWAL, rentang: '30h' }, now)), [1, 2, 3]);
});

test('kata kunci tidak peka huruf besar dan semua kata harus ada', () => {
  assert.deepEqual(ids(saring(data, { ...FILTER_AWAL, kata: 'DOMPET cokelat' }, now)), [1]);
  assert.deepEqual(ids(saring(data, { ...FILTER_AWAL, kata: 'kantin' }, now)), [2]);
  assert.deepEqual(ids(saring(data, { ...FILTER_AWAL, kata: 'dompet hitam' }, now)), []);
  assert.equal(adaFilter({ ...FILTER_AWAL, kata: '  ' }), false);
});

test('judul kartu dari kalimat pertama deskripsi', () => {
  assert.equal(judulKartu({ deskripsi: 'Dompet cokelat. Isinya KTM.', kategori: 'Dompet & Kartu' }), 'Dompet cokelat');
  assert.equal(judulKartu({ deskripsi: '', kategori: 'Tas' }), 'Tas');
  assert.equal(judulKartu({ deskripsi: null, kategori: 'Tas' }), 'Tas');
  const panjang = judulKartu({ deskripsi: 'Tas ransel hitam merek lokal dengan gantungan kunci boneka beruang kecil di resleting depan', kategori: 'Tas' });
  assert.ok(panjang.length <= 61 && panjang.endsWith('…'));
});

test('waktu relatif', () => {
  assert.equal(waktuRelatif(new Date(now - 30 * 1000).toISOString(), now), 'Baru saja');
  assert.equal(waktuRelatif(new Date(now - 25 * 60 * 1000).toISOString(), now), '25 menit lalu');
  assert.equal(waktuRelatif(new Date(now - 5 * JAM).toISOString(), now), '5 jam lalu');
  assert.match(waktuRelatif(new Date('2026-10-01T09:30').toISOString(), now), /^Kemarin, 09.30$/);
  assert.match(waktuRelatif(new Date('2026-09-28T09:30').toISOString(), now), /^28 Sep, 09.30$/);
  assert.equal(waktuRelatif('bukan tanggal', now), '');
});

test('kelompok per hari kejadian, urutan dipertahankan', () => {
  const pada = (id: number, iso: string) => lap(id, { waktu_kejadian: new Date(iso).toISOString() });
  const daftar = [
    pada(1, '2026-10-02T09:12'),
    pada(2, '2026-10-02T00:00'),
    pada(3, '2026-10-01T23:59'),
    pada(4, '2026-09-26T10:00'),
    pada(5, '2026-09-25T23:00'),
    lap(6, { waktu_kejadian: 'bukan tanggal' }),
  ].sort(terbaruDulu);
  const k = kelompokHari(daftar, now);
  assert.deepEqual(k.map((x) => [x.judul, ids(x.isi)]), [
    ['Hari Ini', [1, 2]],
    ['Kemarin', [3]],
    ['Minggu Ini', [4]],
    ['Lebih Lama', [6, 5]],
  ]);
  assert.equal(kelompokHari([], now).length, 0);
});

test('waktu singkat: jam untuk hari ini dan kemarin, tanggal untuk yang lama', () => {
  assert.equal(waktuSingkat(new Date('2026-10-02T09:12').toISOString(), now), '09.12');
  assert.equal(waktuSingkat(new Date('2026-10-01T13:40').toISOString(), now), '13.40');
  assert.equal(waktuSingkat(new Date('2026-09-13T13:40').toISOString(), now), '13 Sep');
});

test('lokasiLengkap menggabungkan gedung dan detail', () => {
  assert.equal(lokasiLengkap({ lokasi: 'Perpustakaan Pusat' }), 'Perpustakaan Pusat');
  assert.equal(lokasiLengkap({ lokasi: 'Perpustakaan Pusat', lokasi_detail: ' Lantai 2 ' }), 'Perpustakaan Pusat, Lantai 2');
  assert.equal(lokasiLengkap({ lokasi: 'Lainnya', lokasi_detail: 'Parkiran timur' }), 'Parkiran timur');
});
