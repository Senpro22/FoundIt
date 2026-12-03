# Checklist release FoundIt

## Pengujian lokal

- [ ] Catat output npm test backend dan frontend terbaru.
- [ ] Catat output npm run build frontend.
- [ ] Verifikasi draft laporan dan foto setelah login.
- [ ] Verifikasi klaim ganda 409 dan persetujuan klaim bersaing.
- [ ] Verifikasi notifikasi admin/pengguna dan email keputusan.
- [ ] Verifikasi kode salah, pembatasan percobaan, kode benar, dan riwayat selesai.
- [ ] Verifikasi katalog/peta/matching setelah serah terima.
- [ ] Verifikasi penolakan matching oleh pemilik dan penolakan akses akun lain.
- [ ] Uji kamera dan tampilan mobile.

Catat tanggal, akun uji, input, hasil aktual, expected result, status pass/fail, dan bukti. Jangan menandai pass tanpa hasil aktual.

## Sebelum merge

- [ ] Konfirmasi lokasi ULT SGLC lantai 2 dan jam layanan dengan petugas/tim.
- [ ] Konfirmasi threshold AI dengan Sri.
- [ ] Review frontend dengan Farrel.
- [ ] Review git diff, file baru, dan pastikan tidak ada .env atau bukti pribadi.
- [ ] Siapkan akun demo dan data sintetis, bukan KTM asli.

## Deployment

- [ ] Konfigurasi secret unik dan SMTP production; jangan commit secret.
- [ ] Batasi akses port internal backend, AI, CLIP, dan database; publikasikan web melalui HTTPS.
- [ ] Verifikasi kapasitas VM, volume persisten, backup database dan upload.
- [ ] Uji health, login, upload, matching, email, klaim, dan serah terima di URL production.
- [ ] Jangan menjalankan seed demo pada database production yang berisi data nyata.
