# Diagram implementasi FoundIt

## ERD logis

Relasi berikut menggambarkan penggunaan ID pada model Sequelize. Tidak menyatakan seluruh foreign key telah ditegakkan oleh PostgreSQL. Kolom timestamp umum tidak ditampilkan.

```mermaid
erDiagram
 USERS ||--o{ REPORTS : melaporkan
 USERS ||--o{ CLAIMS : mengajukan
 REPORTS ||--o{ MATCHES : lost_report_id
 REPORTS ||--o{ MATCHES : found_report_id
 REPORTS ||--o{ CLAIMS : found_report_id
 MATCHES o|--o{ CLAIMS : match_id
 USERS ||--o{ NOTIFICATIONS : menerima
 REPORTS ||--o{ NOTIFICATIONS : report_id
 MATCHES o|--o{ NOTIFICATIONS : match_id
 CLAIMS o|--o{ NOTIFICATIONS : claim_id
 USERS ||--o{ EMAIL_DELIVERIES : menerima
 REPORTS ||--o{ EMAIL_DELIVERIES : report_id
 MATCHES o|--o{ EMAIL_DELIVERIES : match_id
 USERS { int id PK
 string nama
 string email
 string password_hash
 string role
 }
 REPORTS { int id PK
 int user_id
 string tipe
 string kategori
 string lokasi
 text lokasi_detail
 datetime waktu_kejadian
 text deskripsi
 string foto_url
 string status
 text alasan_tolak
 }
 MATCHES { int id PK
 int lost_report_id
 int found_report_id
 float visual_score
 float text_score
 float confidence_score
 string status
 }
 CLAIMS { int id PK
 int user_id
 int match_id
 int found_report_id
 string bukti_kepemilikan_url
 json bukti_tambahan
 text jawaban_verifikasi
 string access_token_hash
 string status
 text alasan_tolak
 string kode_serah_terima
 string lokasi_pengambilan
 datetime diserahkan_at
 }
 NOTIFICATIONS { int id PK
 int user_id
 int report_id
 int match_id
 int claim_id
 string event_key
 string type
 text message
 boolean is_read
 }
 EMAIL_DELIVERIES { int id PK
 string event_key
 int user_id
 int report_id
 int match_id
 string type
 string recipient
 string status
 datetime sent_at
 text error_message
 }
```

user_id pada laporan dan klaim lama dapat null. Ketersediaan barang dihitung dari klaim, bukan disimpan sebagai kolom baru.

## Use case (peta aktor dan fungsi)

```mermaid
flowchart LR
 G[Pengunjung] --> A((Lihat katalog dan detail))
 G --> B((Isi draft laporan))
 G --> C((Registrasi atau login))
 U[Pengguna login] --> A
 U --> D((Kirim laporan hilang atau temuan))
 U --> E((Lihat riwayat dan matching))
 U --> F((Tolak kecocokan milik sendiri))
 U --> H((Ajukan klaim dan lihat status))
 U --> I((Terima notifikasi))
 P[Petugas admin] --> J((Moderasi laporan))
 P --> K((Verifikasi klaim))
 P --> L((Konfirmasi serah terima))
 P --> M((Lihat statistik dan notifikasi))
 J --> N((Matching otomatis))
 N --> I
 K --> I
 L --> I
```

Diagram ini adalah peta use case berbasis Mermaid, bukan notasi UML formal.

## Arsitektur aplikasi

```mermaid
flowchart LR
 B[Browser pengguna dan admin] --> W[Nginx dan React Vite port 80]
 W --> E[Express API port 8000]
 E --> D[(PostgreSQL)]
 E --> F[(Volume foto publik dan bukti privat)]
 E --> A[AI teks dan confidence port 8001]
 E --> C[CLIP port 8002]
 E --> S[SMTP email]
 A --> E
 C --> E
```

Target deployment: Docker Compose pada Azure VM. HTTPS, konfigurasi firewall, resource VM, dan domain perlu diverifikasi pada deployment aktual. Bukti klaim tidak boleh dipublikasikan sebagai static files.
