# Panduan Penggunaan dan Demo FoundIt

[Kembali ke halaman utama](index.md)

## Alamat demo

Aplikasi berjalan di VM Azure dan dapat diakses dari internet pada masa penilaian: **http://20.220.75.150**

## Akun demo

| Email | Peran |
|---|---|
| petugas@foundit.test | Admin / petugas keamanan |
| rina@foundit.test | Pengguna (pemilik barang) |
| budi@foundit.test | Pengguna (penemu barang) |

Password akun demo ada di [backend/seed/README.md](https://github.com/Senpro22/FoundIt/blob/main/backend/seed/README.md).

## Panduan penggunaan

**Pengguna**
1. Masuk atau daftar akun.
2. Klik **Lapor barang**, pilih tipe (hilang atau ditemukan), isi kategori, lokasi, waktu kejadian, deskripsi, dan unggah foto. Foto bersifat opsional untuk laporan barang hilang.
3. Tunggu laporan disetujui petugas. Setelah disetujui, laporan tampil di katalog dan langsung dicocokkan.
4. Buka halaman detail laporan untuk melihat kandidat kecocokan beserta persentasenya.
5. Untuk barang yang ditemukan, ajukan klaim kepemilikan dengan bukti.

**Petugas**
1. Masuk sebagai admin.
2. Buka dashboard moderasi, setujui atau tolak laporan yang masuk.
3. Verifikasi klaim kepemilikan dan konfirmasi serah terima barang.

## Panduan demo (sekitar 7 menit)

1. Buka alamat demo, tunjukkan Beranda dan Katalog.
2. Masuk sebagai penemu (`budi@foundit.test`), lapor barang **ditemukan** (dompet, Perpustakaan Pusat) dengan foto.
3. Masuk sebagai petugas, setujui laporan tersebut.
4. Masuk sebagai pemilik (`rina@foundit.test`), lapor barang **hilang** (dompet, lokasi sama) dengan foto yang berbeda latar.
5. Masuk sebagai petugas, setujui laporan pemilik. Sistem menghitung kecocokan.
6. Buka detail laporan pemilik: kandidat tampil terurut menurut skor gabungan, lengkap dengan persentase.

## Teknologi dan alasan pemilihan

| Komponen | Teknologi | Alasan |
|---|---|---|
| Frontend | React + Vite (TypeScript) | Pengembangan cepat, komponen dapat dipakai ulang |
| Backend | Node.js, Express, Sequelize | Sederhana untuk REST API dan akses database |
| Database | PostgreSQL | Relasional, cocok untuk laporan, kecocokan, dan klaim |
| AI teks | TF-IDF + cosine similarity (FastAPI) | Ringan, tanpa pelatihan, cepat di CPU |
| AI foto | CLIP ViT-B/32 (FastAPI) | Mengenali benda yang sama pada foto berbeda tanpa pelatihan tambahan |
| Container | Docker Compose | Seluruh layanan dapat dijalankan ulang dengan satu perintah |
| Web server | nginx | Satu pintu masuk (reverse proxy), menyajikan frontend |
| CI | GitHub Actions | Tes dan build image otomatis di setiap pull request |
| Hosting | Azure VM (Ubuntu 24.04, 2 vCPU, 4 GiB RAM) | IaaS, dapat diakses dari jarak jauh |

## Arsitektur dan deployment

```
Browser -> nginx (port 80) -> Backend (Express, :8000) -> PostgreSQL
                                   |-> AI Service (:8001)    TF-IDF dan rumus confidence
                                   |-> CLIP Service (:8002)  kemiripan foto
```

- Lima container berjalan dengan Docker Compose pada satu VM Azure.
- Hanya port 80 (web) dan 22 (SSH) yang dibuka pada firewall (NSG). Port 8000, 8001, dan 8002 hanya dapat diakses dari dalam VM.
- Data database, foto unggahan, dan cache model disimpan pada volume Docker.
- Rahasia (password database, kunci JWT) disimpan pada file `.env` dan tidak masuk repository.

## Pencocokan AI

- **Foto:** CLIP menghitung kemiripan visual dua foto.
- **Deskripsi:** TF-IDF dan cosine similarity, digabung dengan kecocokan kategori, lokasi, dan waktu.
- **Skor gabungan:** 0,6 x skor foto + 0,4 x skor teks. Jika salah satu laporan tidak punya foto, skor teks dikali 0,9.
- **Notifikasi:** dikirim untuk kecocokan dengan skor gabungan minimal 0,60 (dapat diatur).

**Evaluasi dan kalibrasi threshold CLIP** (54 benda, 2916 pasangan, pembagian data diulang 20 kali):

| Ukuran | Nilai |
|---|---|
| AUC semua pasangan | 0,984 |
| AUC cocok vs sejenis | 0,935 |
| Threshold rata-rata | 0,853 |
| Precision / recall | 0,75 / 0,73 |

Rekomendasi: skor foto >= 0,87 kandidat kuat; 0,83 sampai 0,87 kandidat mungkin. Rincian: [kalibrasi/hasil.md](https://github.com/Senpro22/FoundIt/blob/main/kalibrasi/hasil.md).

**Keterbatasan:** data evaluasi hanya 54 benda dengan foto dari satu orang; bobot gabungan foto dan teks belum dikalibrasi; TF-IDF tidak mengenali sinonim. Keputusan akhir tetap lewat verifikasi petugas.

## Menjalankan secara lokal

1. Salin `.env.example` menjadi `.env`, isi `DB_PASSWORD` dan `JWT_SECRET`.
2. Jalankan `docker compose up -d --build`.
3. Buka `http://localhost`.

Dokumentasi teknis lain: [kontrak API](api-contract.md), [diagram implementasi](implementation-diagrams.md), [siklus klaim](claim-lifecycle.md).