function validateReport(body, file) {
  const {
    tipe,
    kategori,
    lokasi,
    lokasi_detail,
    waktu_kejadian,
    deskripsi,
  } = body || {};

  if (!['hilang', 'ditemukan'].includes(tipe)) {
    return 'Tipe laporan harus hilang atau ditemukan.';
  }

  if (typeof kategori !== 'string' || !kategori.trim()) {
    return 'Kategori barang wajib diisi.';
  }

  if (typeof lokasi !== 'string' || !lokasi.trim()) {
    return 'Lokasi kejadian wajib diisi.';
  }

  if (
    lokasi_detail != null &&
    typeof lokasi_detail !== 'string'
  ) {
    return 'Detail lokasi harus berupa teks.';
  }

  if (
    lokasi.trim() === 'Lainnya' &&
    !lokasi_detail?.trim()
  ) {
    return 'Detail lokasi wajib diisi jika memilih Lainnya.';
  }

  if (
    typeof waktu_kejadian !== 'string' ||
    !waktu_kejadian.trim() ||
    Number.isNaN(Date.parse(waktu_kejadian))
  ) {
    return 'Waktu kejadian wajib diisi dengan format yang valid.';
  }

  if (Date.parse(waktu_kejadian) > Date.now()) {
    return 'Waktu kejadian tidak boleh melebihi waktu sekarang.';
  }

  if (typeof deskripsi !== 'string' || !deskripsi.trim()) {
    return 'Deskripsi barang wajib diisi.';
  }

  if (tipe === 'ditemukan' && !file) {
    return 'Foto barang wajib diunggah untuk laporan penemuan.';
  }

  return null;
}

module.exports = {
  validateReport,
};