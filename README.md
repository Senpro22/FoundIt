# FoundIt
Aplikasi untuk membantu pengguna melaporkan dan menemukan barang hilang atau barang temuan dengan bantuan AI

Kelompok 22
1. Ketua Kelompok: Sri Wahyuni Arista -23/521971/TK/57593
2. Anggota 1: Mayravivania Syahda Charisa - 24/538308/TK/59701
3. Anggota 2: Muhammad Farrel Al Ghazy - 24/540589/TK/60022

## Menjalankan Lapor Barang

Backend (butuh PostgreSQL jalan dan `backend/.env` terisi):

```
cd backend && npm install && npm run dev        # API di http://localhost:8000
```

Frontend (React + Vite):

```
cd frontend && npm install && npm run dev       # halaman di http://localhost:5173
```

Data contoh untuk demo (13 laporan bergambar + akun demo): `cd backend && node scripts/seed.js`. Detail di `backend/seed/README.md`.

Kalau API jalan di host/port lain, buat `frontend/.env` berisi `VITE_API_URL=http://host:port`.
Perintah lain di frontend: `npm test` (validasi form), `npm run build` (build produksi ke `dist/`).

## Dashboard Moderasi (admin/petugas keamanan)

Buka <http://localhost:5173/admin>. Halaman ini menampilkan statistik laporan dan
antrean moderasi: setujui laporan, atau tolak dengan alasan.

Endpoint yang dipakai:

| Method | Endpoint | Keterangan |
| --- | --- | --- |
| `GET` | `/api/admin/reports?status=&tipe=` | daftar laporan, bisa difilter |
| `GET` | `/api/admin/stats` | jumlah per status, tipe, dan kategori |
| `PATCH` | `/api/reports/:id/status` | body `{ status, alasan_tolak }`, status: `pending` \| `disetujui` \| `ditolak` |

Cek logika moderasi di backend: `cd backend && npm test`.

## Menjalankan AI service (Docker)

```bash
docker compose up --build
```

| Service | URL |
|---|---|
| ai-service (teks, confidence) | http://127.0.0.1:8001/docs |
| clip-services (skor visual) | http://127.0.0.1:8002/docs |

Kontrak API: `docs/api-contract.md`. Unduhan model CLIP pertama kali ±600 MB.

## Menjalankan semua layanan (Docker)

1. Salin `.env.example` menjadi `.env` di root, lalu isi `DB_PASSWORD` dan `JWT_SECRET` (file `.env` tidak ikut ter-commit).
2. Jalankan:

   docker compose up -d --build

| Layanan | Port |
|---|---|
| backend | 8000 |
| ai-service | 8001 |
| clip-services | 8002 |
| database (Postgres) | internal, tidak dibuka |

Tabel dibuat otomatis saat backend pertama kali menyala. Untuk menghentikan: `docker compose down` (jangan tambahkan `-v` jika ingin mempertahankan data).

## Panduan finalisasi FoundIt

Ruang lingkup: Fakultas Teknik UGM. Pengunjung dapat membuka katalog dan mengisi draft laporan; login diperlukan untuk mengirim laporan, mengajukan klaim, dan membuka riwayat pribadi. Petugas memoderasi laporan, memverifikasi klaim, dan mengonfirmasi serah terima.

### Menjalankan dan menguji

```bash
docker compose up -d --build
docker compose ps
docker compose logs --tail=80 backend
```

Akses web Docker di http://localhost (port 80). PostgreSQL berada di jaringan internal Compose. Backend 8000, AI teks/confidence 8001, CLIP 8002. Gunakan konfigurasi dari .env.example; jangan commit .env, JWT secret, atau kredensial SMTP. Email bersifat opsional dan dapat dibatasi dengan allowlist penerima untuk pengujian.

```bash
cd backend
npm ci
npm test
cd ../frontend
npm ci
npm test
npm run build
cd ..
```

Untuk memperbarui aplikasi setelah perubahan kode: `docker compose up -d --build backend web`. Jangan memakai `docker compose down -v` jika data harus dipertahankan. Seed hanya untuk database demo lokal karena mengganti data demo sebelumnya.

### Dokumentasi implementasi

- [Kontrak API](docs/api-contract.md)
- [Siklus klaim](docs/claim-lifecycle.md)
- [ERD logis, use case, dan arsitektur implementasi](docs/implementation-diagrams.md)
- [Checklist pengujian dan deployment](docs/release-checklist.md)
