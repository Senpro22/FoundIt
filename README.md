<h1 align="center">FoundIt</h1>

<p align="center">
  <b>Lapor sekali, FoundIt yang mencarikan.</b><br />
  Platform <i>lost and found</i> berbasis AI untuk lingkungan Fakultas Teknik UGM.
</p>

<p align="center">
  <a href="http://20.220.75.150">Aplikasi demo</a> ·
  <a href="https://senpro22.github.io/FoundIt/">Dokumentasi (GitHub Pages)</a> ·
  <a href="docs/panduan.md">Panduan penggunaan</a> ·
  <a href="docs/api-contract.md">Kontrak API</a>
</p>

![Beranda FoundIt](docs/screenshots/beranda.jpg)

FoundIt memusatkan laporan barang hilang dan barang temuan di satu katalog. Setiap laporan yang disetujui petugas langsung dicocokkan oleh AI berdasarkan foto, deskripsi, lokasi, dan waktu. Pemilik mendapat notifikasi saat ada barang yang kemungkinan cocok, lalu mengajukan klaim yang diverifikasi petugas sampai barang diserahkan.

Project Senior Project TI, Departemen Teknik Elektro dan Teknologi Informasi, Fakultas Teknik, Universitas Gadjah Mada. Kelompok 22.

| Peran | Yang bisa dilakukan |
|---|---|
| Pengunjung | Melihat katalog dan detail barang, mengisi draft laporan |
| Pengguna (login) | Mengirim laporan hilang atau temuan, melihat kandidat kecocokan, mengajukan klaim, menerima notifikasi, melihat riwayat |
| Petugas (admin) | Memoderasi laporan, memverifikasi klaim, mengonfirmasi serah terima dengan kode, melihat statistik |

## Coba sekarang

| | |
|---|---|
| Aplikasi demo | <http://20.220.75.150> (Azure VM, selama masa penilaian) |
| Dokumentasi project | <https://senpro22.github.io/FoundIt/> |
| Akun demo | `petugas@foundit.test` (admin), `rina@foundit.test` (pemilik), `budi@foundit.test` (penemu). Password ada di [backend/seed/README.md](backend/seed/README.md) |
| Alur demo 7 menit | [docs/panduan.md](docs/panduan.md#panduan-demo-sekitar-7-menit) |

## Masalahnya

Kehilangan barang di kampus terus terjadi, tapi informasinya tersebar: papan pengumuman, autobase Twitter/X, grup WhatsApp angkatan, dan pos satpam tiap gedung yang tidak saling terhubung.

- Survei di Politeknik Negeri Jakarta: 79,5% mahasiswa pernah kehilangan barang di kampus, dan lebih dari 91% di antaranya kesulitan menemukan informasi barang temuan.
- ITS mencatat sekitar 700 laporan kehilangan (Jan sampai Sep 2024) yang masih dikelola lewat Google Form internal.
- UNESA mencatat 393 kasus (Agu 2023 sampai Agu 2025) dengan buku mutasi dan handy talkie.

Akibatnya penemu malas melapor, pemilik harus mencari manual ke banyak tempat, dan tidak ada verifikasi kepemilikan sehingga rawan klaim palsu.

## Fitur

| Fitur | Yang terjadi |
|---|---|
| Lapor barang | Pilih tipe (hilang atau ditemukan), kategori, gedung di Fakultas Teknik, waktu, deskripsi, dan foto. Foto opsional untuk barang hilang. Draft tetap tersimpan kalau harus login dulu |
| Moderasi | Laporan masuk antrean petugas. Laporan ditolak wajib diberi alasan, dan alasannya tampil di riwayat pelapor |
| Pencocokan AI | Setelah disetujui, laporan dibandingkan dengan laporan tipe lawannya. CLIP membandingkan foto, TF-IDF membandingkan deskripsi, ditambah kecocokan kategori, lokasi, dan waktu |
| Kandidat kecocokan | Halaman detail menampilkan kandidat terurut menurut skor, perbandingan foto berdampingan, dan alasan kenapa dianggap cocok. Pemilik bisa menolak kandidat yang salah |
| Notifikasi | Notifikasi di aplikasi (dan email opsional) saat ada kecocokan di atas 60% atau status klaim berubah |
| Katalog dan peta | Cari, filter tipe, kategori, lokasi, dan waktu. Tampilan daftar, grid, dan peta. Responsif di HP |
| Klaim kepemilikan | Pengguna mengajukan klaim dengan foto KTM, jawaban verifikasi, dan bukti tambahan. Bukti disimpan privat, bukan file publik |
| Serah terima | Klaim disetujui menghasilkan kode serah terima. Petugas mencocokkan kode saat barang diambil, lalu barang keluar dari katalog |

## Tampilan aplikasi

<table>
  <tr>
    <th width="50%">Katalog: cari dan filter barang</th>
    <th width="50%">Detail: kandidat kecocokan dari AI</th>
  </tr>
  <tr>
    <td><img src="docs/screenshots/katalog.jpg" alt="Halaman katalog FoundIt" /></td>
    <td><img src="docs/screenshots/detail-kecocokan.jpg" alt="Detail laporan dengan kandidat kecocokan 92% dan 61%" /></td>
  </tr>
  <tr>
    <th>Lapor barang hilang atau ditemukan</th>
    <th>Riwayat laporan dan klaim pengguna</th>
  </tr>
  <tr>
    <td><img src="docs/screenshots/lapor.jpg" alt="Form lapor barang" /></td>
    <td><img src="docs/screenshots/riwayat.jpg" alt="Riwayat laporan dengan status moderasi" /></td>
  </tr>
  <tr>
    <th>Petugas: dashboard moderasi</th>
    <th>Petugas: verifikasi klaim</th>
  </tr>
  <tr>
    <td><img src="docs/screenshots/admin.jpg" alt="Dashboard moderasi dengan statistik laporan" /></td>
    <td><img src="docs/screenshots/admin-klaim.jpg" alt="Daftar klaim menunggu verifikasi" /></td>
  </tr>
</table>

<p align="center">
  <img src="docs/screenshots/katalog-mobile.jpg" alt="Katalog di layar HP" width="280" /><br />
  <sub>Katalog di layar HP</sub>
</p>

## Cara kerja

```mermaid
flowchart LR
  B[Browser] --> W[nginx + React, port 80]
  W --> E[Express API, :8000]
  E --> D[(PostgreSQL)]
  E --> F[(Volume foto dan bukti klaim)]
  E --> A[AI teks dan confidence, :8001]
  E --> C[CLIP, :8002]
  E --> S[SMTP email, opsional]
```

### Satu laporan, dari lapor sampai serah terima

```mermaid
sequenceDiagram
  actor P as Pemilik
  actor T as Penemu
  actor A as Petugas
  participant S as FoundIt
  participant AI as AI service
  T->>S: Lapor barang ditemukan + foto
  A->>S: Setujui laporan
  P->>S: Lapor barang hilang
  A->>S: Setujui laporan
  S->>AI: Bandingkan foto (CLIP) dan teks (TF-IDF)
  AI-->>S: Skor gabungan
  S-->>P: Notifikasi kecocokan (skor >= 60%)
  P->>S: Ajukan klaim + KTM + jawaban verifikasi
  A->>S: Setujui klaim
  S-->>P: Kode serah terima
  P->>A: Ambil barang, tunjukkan kode
  A->>S: Konfirmasi serah terima
```

### Pencocokan AI

- **Foto:** CLIP ViT-B/32 menghitung kemiripan visual, tanpa pelatihan tambahan.
- **Teks:** TF-IDF dan cosine similarity, digabung dengan kecocokan kategori, lokasi, dan waktu.
- **Skor gabungan:** `0,6 x skor foto + 0,4 x skor teks`. Kalau salah satu laporan tidak punya foto, skor teks dikali 0,9.
- **Ambang:** tampil di kandidat mulai 50%, notifikasi mulai 60%, label "kecocokan tinggi" mulai 80%.

Kalibrasi threshold CLIP pada 54 benda (2.916 pasangan, pembagian data diulang 20 kali): AUC 0,984, precision 0,75, recall 0,73. Rincian di [kalibrasi/hasil.md](kalibrasi/hasil.md). Keputusan akhir tetap lewat verifikasi petugas.

## Menjalankan secara lokal

Butuh Docker Desktop. Unduhan model CLIP pertama kali sekitar 600 MB.

```bash
git clone https://github.com/Senpro22/FoundIt.git
cd FoundIt
cp .env.example .env          # isi DB_PASSWORD dan JWT_SECRET
docker compose up -d --build
```

Buka <http://localhost>. Tabel database dibuat otomatis saat backend pertama menyala. Untuk mengisi data contoh (13 laporan, 3 akun demo):

```bash
docker compose exec backend node scripts/seed.js
```

| Layanan | Alamat |
|---|---|
| Web (nginx + React) | <http://localhost> |
| Backend API | `127.0.0.1:8000` |
| AI teks dan confidence | <http://127.0.0.1:8001/docs> |
| CLIP | <http://127.0.0.1:8002/docs> |
| PostgreSQL | jaringan internal Compose, tidak dibuka |

Port 8000 sampai 8002 hanya terikat ke `127.0.0.1`. Berhenti dengan `docker compose down` (tanpa `-v` supaya data tetap ada).

<details>
<summary>Tanpa Docker (mode pengembangan)</summary>

```bash
cd backend && npm install && npm run dev     # API di http://localhost:8000, butuh PostgreSQL dan backend/.env
cd frontend && npm install && npm run dev    # halaman di http://localhost:5173
```

Kalau API berjalan di alamat lain, buat `frontend/.env` berisi `VITE_API_URL=http://host:port`.
</details>

### Pengujian

```bash
cd backend && npm ci && npm test
cd frontend && npm ci && npm test && npm run build
cd ai-service && pytest -v
cd clip-services && python -m pytest -v
```

Semua tes ini juga berjalan otomatis di GitHub Actions pada setiap pull request, ditambah pengecekan build image Docker.

## Teknologi

| Bagian | Teknologi | Alasan |
|---|---|---|
| Frontend | React, Vite, TypeScript | Cepat dikembangkan, komponen dipakai ulang |
| Backend | Node.js, Express, Sequelize, JWT | REST API sederhana dengan akses database yang rapi |
| Database | PostgreSQL | Relasional, cocok untuk laporan, kecocokan, dan klaim |
| AI teks | FastAPI, scikit-learn (TF-IDF) | Ringan, tanpa pelatihan, cepat di CPU |
| AI foto | FastAPI, CLIP ViT-B/32 | Mengenali benda yang sama pada foto berbeda |
| Infrastruktur | Docker Compose, nginx, Azure VM (Ubuntu 24.04) | Seluruh layanan jalan dengan satu perintah |
| CI | GitHub Actions | Tes dan build otomatis di setiap pull request |

## Struktur repo

```
FoundIt/
├── frontend/        React + Vite, disajikan nginx
├── backend/         Express API, model Sequelize, seed data demo
├── ai-service/      FastAPI: kemiripan teks dan skor confidence
├── clip-services/   FastAPI: kemiripan foto dengan CLIP
├── kalibrasi/       Notebook kalibrasi threshold CLIP
├── cv-poc/          Eksperimen awal: perceptual hash vs CLIP
├── docs/            Situs GitHub Pages, kontrak API, diagram, screenshot
└── docker-compose.yml
```

## Dokumentasi

- [Situs dokumentasi project](https://senpro22.github.io/FoundIt/): latar belakang, SDLC, use case, ERD, wireframe
- [Panduan penggunaan, demo, dan arsitektur deployment](docs/panduan.md)
- [Kontrak API](docs/api-contract.md)
- [Siklus klaim](docs/claim-lifecycle.md)
- [ERD logis, use case, dan arsitektur implementasi](docs/implementation-diagrams.md)

## Tim

| Anggota | NIM | Peran |
|---|---|---|
| Sri Wahyuni Arista (ketua) | 23/521971/TK/57593 | AI Engineer, Cloud Engineer |
| Mayravivania Syahda Charisa | 24/538308/TK/59701 | Project Manager, Software Engineer (Back-End) |
| Muhammad Farrel Al Ghazy | 24/540589/TK/60022 | UI/UX Designer, Software Engineer (Front-End) |
