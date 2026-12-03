// Pilihan yang sama dipakai form Lapor Barang dan filter Katalog.
export const KATEGORI = ['Dompet & Kartu', 'Elektronik', 'Kunci', 'Tas', 'Pakaian', 'Dokumen', 'Lainnya'];

// Ambang skor kecocokan (dalam persen). Angka final menunggu keputusan tim AI (FR 8);
// cukup ubah di sini, halaman Detail ikut menyesuaikan.
export const AMBANG_TAMPIL = 50; // di bawah ini tidak ditampilkan
export const AMBANG_SEDANG = 60; // dasar notifikasi, sama dengan HIGH_MATCH_THRESHOLD di backend
export const AMBANG_TINGGI = 80; // batas label "tinggi"

export const LOKASI = [
  'Perpustakaan Pusat',
  'Perpustakaan Fakultas Teknik',
  'Gedung Kuliah Umum',
  'Kantin Fakultas Teknik',
  'Masjid Kampus',
  'Lainnya',
];
