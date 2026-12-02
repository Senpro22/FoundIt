
# Kontrak API: FoundIt AI Matching Service

Base URL (lokal): `http://127.0.0.1:8001` (usulan; backend memakai 8000)
Dokumentasi interaktif: `/docs` (Swagger)

## Alur untuk Backend

1. Ambil dua laporan: satu `tipe = "hilang"`, satu `tipe = "ditemukan"`.
2. `text_score`: kirim `deskripsi` keduanya ke `/api/nlp/similarity`.
3. `visual_score`: hanya jika KEDUA laporan punya `foto_url`, ambil gambarnya
   lalu kirim ke `/api/cv/similarity`. Jika salah satu kosong, lewati langkah ini.
4. `confidence_score`: kirim skor ke `/api/match/confidence`.
   Jika tidak ada foto, jangan kirim `cv_score` (atau kirim `null`). Jangan kirim 0.
5. Simpan ke tabel `matches`.

| Hasil AI | Kolom di tabel `matches` |
|---|---|
| `/api/cv/similarity` -> `similarity` | `visual_score` |
| `/api/nlp/similarity` -> `similarity` | `text_score` |
| `/api/match/confidence` -> `confidence_score` | `confidence_score` |

## GET /health
Respons 200: `{"status": "ok"}`

## POST /api/nlp/similarity
Body JSON:
```json
{"text1": "dompet kulit hitam hilang di kantin", "text2": "ditemukan dompet hitam bahan kulit"}
```
Respons 200:
```json
{"similarity": 0.5031}
```
Catatan: teks kosong menghasilkan 0.0. Metode TF-IDF hanya mencocokkan kata yang
sama persis, jadi sinonim dan beda bahasa tidak terdeteksi.

## POST /api/cv/similarity
Body `multipart/form-data`: dua file gambar, field `image1` dan `image2`.
Respons 200:
```json
{"similarity": 0.4688}
```
Catatan: foto benda yang sama dengan latar berbeda bisa bernilai rendah.
File yang bukan gambar atau kosong: 400. Field hilang: 422.

## POST /api/match/confidence
Body JSON (`cv_score` opsional, nilai 0 sampai 1):
```json
{"cv_score": 0.8, "nlp_score": 0.6}
```
Respons 200:
```json
{"confidence_score": 0.72, "method": "cv+nlp"}
```
Tanpa foto:
```json
{"nlp_score": 0.8}
```
```json
{"confidence_score": 0.72, "method": "nlp_only"}
```

Aturan:
- Dengan `cv_score`: `0.6 * cv + 0.4 * nlp`.
- Tanpa `cv_score`: `nlp * 0.9` (penalti karena bukti lebih lemah, bisa diubah).
- Nilai di luar 0 sampai 1 ditolak dengan status 422.
- `nlp_score` wajib; jika hilang, status 422.

## Service CLIP (clip-services, port 8002)

### POST /api/clip/similarity
Body `multipart/form-data`: `image1`, `image2` (sama seperti ai-service).
Respons 200: `{"similarity": 0.8693}`
File bukan gambar: 400. Field hilang: 422.

Alur visual untuk Backend: jika kedua laporan punya foto, panggil endpoint ini
(bukan /api/cv/similarity, yang memakai hash dan kurang akurat), simpan ke `visual_score`.

## Threshold (hasil kalibrasi)

Berlaku untuk skor visual dari `/api/clip/similarity`. Detail: `kalibrasi/hasil.md`
(54 benda, 2916 pasangan).

| Skor visual | Arti |
|---|---|
| >= 0.87 | Kandidat kuat |
| 0.83 sampai 0.87 | Kandidat mungkin, perlu verifikasi pemilik |
| < 0.83 | Tidak ditampilkan |

Angka di atas hanya untuk skor visual. `confidence_score` gabungan belum
dikalibrasi. Usulan sementara untuk backend (perlu dicek ulang dengan data nyata):
notifikasi mulai 0.6, daftar kandidat mulai 0.4.

## Port
| Service | Port |
|---|---|
| backend | 8000 |
| ai-service | 8001 |
| clip-services | 8002 |

## Batasan yang diketahui
- /api/cv/similarity memakai hash (AUC sekitar 0.5); gunakan /api/clip/similarity untuk skor visual
- Skor lokasi, waktu, dan kategori tidak dihitung di AI service (dihitung backend, skala 0-100; bagi 100 sebelum dikirim ke /api/match/confidence).

## API Pelaporan Barang

### POST /api/reports

Base URL: `http://localhost:8000`

Autentikasi: Bearer Token (wajib).

Content-Type: `multipart/form-data`

| Field | Tipe Data | Wajib | Keterangan |
|---|---|---|---|
| tipe | String | Ya | `hilang` atau `ditemukan` |
| kategori | String | Ya | Kategori barang |
| lokasi | String | Ya | Gedung atau area kejadian |
| lokasi_detail | String | Kondisional | Detail lantai, ruangan, atau area sekitar |
| waktu_kejadian | String | Ya | Tanggal dan waktu kejadian |
| deskripsi | String | Ya | Deskripsi dan ciri-ciri barang |
| foto | File | Kondisional | Opsional untuk kehilangan, wajib untuk penemuan |

### Aturan Validasi

- Semua pelapor wajib login.
- Foto laporan kehilangan bersifat opsional.
- Foto laporan penemuan bersifat wajib.
- Deskripsi wajib diisi tanpa batas minimal karakter.
- Deskripsi tidak boleh kosong atau hanya berisi spasi.
- Detail lokasi bersifat opsional.
- Detail lokasi wajib diisi jika memilih lokasi `Lainnya`.
- Waktu kejadian harus valid dan tidak boleh melebihi waktu sekarang.
- Format foto yang didukung: JPG, JPEG, PNG, dan WEBP.
- Ukuran foto maksimal 5 MB.
- Laporan baru memiliki status `pending`.
- Laporan ditampilkan pada katalog setelah disetujui admin.

### Penyimpanan Lokasi

Lokasi utama dan detail lokasi disimpan secara terpisah.

Contoh:

```json
{
  "lokasi": "SGLC",
  "lokasi_detail": "Lantai 8, ruang kelas 8B2"
}
```

Field `lokasi` digunakan untuk pencocokan berdasarkan gedung atau area.

Field `lokasi_detail` digunakan untuk memberikan informasi lokasi yang lebih spesifik kepada pengguna.

Jika detail lokasi tidak diisi, nilai `lokasi_detail` disimpan sebagai `null`.

### Ketentuan Integrasi Frontend

- Tampilkan foto sebagai field opsional untuk laporan kehilangan.
- Tampilkan foto sebagai field wajib untuk laporan penemuan.
- Jika laporan kehilangan tidak memiliki foto, tampilkan imbauan untuk menjelaskan ciri-ciri barang secara rinci.
- Imbauan deskripsi rinci tidak menghalangi pengiriman laporan.
- Sediakan pilihan mengambil foto dari galeri atau kamera pada perangkat yang mendukung.
- Foto dari kamera tetap dikirim melalui field `foto`.
- Jika tidak ada foto, field `foto` tidak perlu dimasukkan ke FormData.
- Tampilkan dropdown gedung atau area kampus.
- Sediakan input detail lokasi untuk semua pilihan lokasi.
- Detail lokasi wajib diisi jika memilih `Lainnya`.
- Tampilkan pesan validasi dari backend.
- Berikan instruksi kepada penemu untuk menyerahkan barang kepada petugas.

### Status Respons

| Status | Keterangan |
|---|---|
| 201 Created | Laporan berhasil dibuat |
| 400 Bad Request | Data laporan atau foto tidak valid |
| 401 Unauthorized | Token autentikasi tidak tersedia atau tidak valid |
| 500 Internal Server Error | Laporan gagal disimpan |

### Matching Tanpa Foto

Jika salah satu laporan tidak memiliki foto:

- Pencocokan visual tidak dijalankan.
- `visual_score` disimpan sebagai `null`.
- Pencocokan dilakukan berdasarkan kategori, lokasi, waktu kejadian, dan deskripsi.
- Confidence score dihitung menggunakan metode text-only.
- Notifikasi kecocokan tetap dapat diberikan apabila confidence score mencapai threshold.

Detail lokasi tidak memengaruhi skor kesamaan lokasi pada implementasi matching saat ini.

## Notifikasi

### Notifikasi Kecocokan

Notifikasi diberikan kepada pelapor kehilangan apabila confidence score mencapai threshold yang ditentukan.

Threshold sementara: `0.60` atau 60%.

Notifikasi diberikan melalui dua mekanisme:

1. Notifikasi pada website.
2. Email ke alamat pengguna yang terdaftar.

Notifikasi website disimpan pada tabel `notifications` dan dapat ditampilkan melalui ikon lonceng pada frontend.

### Email Apresiasi

Email apresiasi diberikan kepada pelapor penemuan setelah laporan disetujui oleh admin.

Email apresiasi tidak bergantung pada hasil matching AI dan tidak ditampilkan sebagai notifikasi website.

### Endpoint Notifikasi Website

Seluruh endpoint notifikasi membutuhkan Bearer Token.

| Method | Endpoint | Keterangan |
|---|---|---|
| GET | /api/notifications | Mengambil daftar notifikasi pengguna |
| GET | /api/notifications/unread-count | Menghitung notifikasi yang belum dibaca |
| PATCH | /api/notifications/:id/read | Menandai satu notifikasi sebagai sudah dibaca |
| PATCH | /api/notifications/read-all | Menandai seluruh notifikasi sebagai sudah dibaca |

### Pencatatan Pengiriman Email

Riwayat pengiriman email disimpan pada tabel `email_deliveries`.

Jenis email:

- `high_match`: email kecocokan barang.
- `found_approved`: email apresiasi pelapor penemuan.

Status pengiriman:

- `pending`: menunggu pengiriman.
- `sending`: sedang dikirim.
- `sent`: email telah diterima oleh server SMTP.
- `failed`: pengiriman gagal.

Setiap kejadian pengiriman memiliki event key yang unik untuk mencegah pengiriman email berulang pada kejadian yang sama.

Kegagalan pengiriman email tidak membatalkan persetujuan laporan maupun hasil matching yang telah disimpan.