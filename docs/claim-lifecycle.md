# Siklus klaim FoundIt

- POST /api/claims: JWT wajib; klaim aktif ganda per akun/barang dan klaim baru setelah persetujuan ditolak 409. Penguncian row laporan menyelaraskan pengajuan dan persetujuan.
- GET /api/reports: ketersediaan tersedia/menunggu_pengambilan; barang yang sudah diserahkan dikeluarkan dari katalog aktif. GET /api/reports/mine tetap memuat riwayat dengan ketersediaan selesai.
- PATCH /api/admin/claims/:id/approve: satu klaim diterima, klaim menunggu lain ditolak dan diberi notifikasi. Default lokasi ULT SGLC lantai 2, masih dapat diubah petugas.
- PATCH /api/admin/claims/:id/handover: kode enam karakter hex untuk klaim baru, kode lama tetap berlaku; batas 10 percobaan gagal per 15 menit per admin/klaim pada satu proses backend.
- PATCH /api/matches/:id/dismiss: JWT pemilik laporan hilang; status ditolak tersimpan. Matching melewati barang yang sudah memiliki klaim diterima.
- Threshold default notifikasi 60%, tampilan 50%, label tinggi 80%. Kalibrasi final dikonfirmasi tim AI.
- Draft laporan dipulihkan sekali setelah login, menggunakan IndexedDB dan kunci per tab. Kedaluwarsa logis 30 menit; bukan penghapusan otomatis data browser yang ditinggalkan.
- Relasi logis: users 1:N claims, reports 1:N claims, matches 1:N claims (opsional), users 1:N notifications, claims 1:N notifications (opsional), users 1:N email_deliveries.

## Pengujian manual sebelum merge
1. Guest isi laporan lengkap termasuk foto, kirim, login, cek draft, kirim ulang.
2. Ajukan dua klaim aktif dengan akun sama: kedua ditolak 409. Ajukan dari akun lain, setujui satu, cek penolakan dan notifikasi lainnya.
3. Barang menunggu pengambilan tidak menerima klaim baru dan tidak menjadi kandidat matching. Serah terima dengan kode benar: barang hilang dari katalog/peta, riwayat tetap ada.
4. Kode salah ditolak, percobaan berulang dibatasi. Uji kode lama dan baru.
5. Tolak matching sebagai pemilik, reload, cek tidak muncul lagi; akun lain mendapat 404.
6. Uji email, notifikasi admin, build, dan tampilan mobile. Jangan menjalankan seed di database produksi.
