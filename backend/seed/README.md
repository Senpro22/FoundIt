# Data contoh (seed)

Mengisi database lokal dengan 13 laporan contoh, 3 akun demo, dan 2 hasil kecocokan,
supaya Beranda, Katalog, Detail, dan dashboard admin langsung ada isinya.

```
cd backend
node scripts/seed.js
```

Butuh PostgreSQL jalan dan `backend/.env` terisi (sama seperti menjalankan server).
Aman dijalankan berulang: hanya laporan milik akun `@foundit.test` yang dihapus lalu dibuat ulang.
Foto disalin ke `uploads/` dengan nama `seed-*.webp`.

## Akun demo

Semua akun memakai password `foundit-demo-2026`. Hanya untuk lokal, jangan dipakai di server sungguhan.

| Email | Peran | Dipakai untuk |
| --- | --- | --- |
| petugas@foundit.test | admin | Dashboard moderasi dan verifikasi klaim |
| rina@foundit.test | user | Pemilik laporan hilang (dompet, payung, tote bag, dst.) |
| budi@foundit.test | user | Penemu barang |

## Isi data

- 9 laporan disetujui, 3 menunggu moderasi, 1 ditolak
- Kecocokan: dompet Rina dengan dompet temuan (92%) dan dengan earbuds (61%)
- Foto ada di `seed/foto/`, hasil generate dari desain pen.dev
