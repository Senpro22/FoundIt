# Kalibrasi threshold CLIP (ViT-B/32)

## Data
54 benda, masing-masing 2 foto dari sisi berbeda (foto tidak disertakan di repo).
2916 pasangan: 54 cocok, 2862 tidak cocok (180 di antaranya sejenis).
Pembagian per benda: 27 untuk mencari threshold, 27 untuk menguji; diulang 20 kali.

## Hasil (kelompok uji)
| Ukuran | Nilai |
|---|---|
| AUC semua pasangan | 0.984 |
| AUC cocok vs sejenis | 0.935 |
| AUC cocok vs beda jenis | 0.987 |
| Threshold (rata-rata 20 pembagian) | 0.853 (std 0.015, rentang 0.827-0.873) |
| Precision / recall (rata-rata) | 0.75 / 0.73 |

## Threshold pada seluruh data
| Threshold | Precision | Recall | Kandidat salah |
|---|---|---|---|
| 0.80 | 0.329 | 0.907 | 100 |
| 0.83 | 0.489 | 0.852 | 48 |
| 0.853 | 0.575 | 0.778 | 31 |
| 0.873 | 0.750 | 0.667 | 12 |

## Rekomendasi
- Skor >= 0.87: kandidat kuat
- 0.83 sampai 0.87: kandidat mungkin, perlu verifikasi pemilik
- < 0.83: tidak ditampilkan
- Tampilkan hanya beberapa kandidat teratas per laporan, keputusan akhir lewat verifikasi manusia.

## Keterbatasan
- Hanya 54 benda; 27 pasangan cocok per kelompok.
- Foto diambil satu orang, kondisi terkendali.
- Banyak jenis hanya punya 2-7 benda.
- Skenario nyata punya lebih banyak laporan, sehingga kandidat salah bertambah.
- Skor ini hanya visual; bobot gabungan dengan teks belum dikalibrasi.