# Fase 4 — Publishing (catatan bersama)

**Prasyarat fase:** gelombang B selesai, F2-8 (PDF vektor puzzle), F2-10 (solusi turunan), dan F2-11 (preflight puzzle).
**Tujuan fase:** dari dokumen di editor sampai berkas yang diunggah ke KDP, dengan kesiapan cetak yang **diperiksa mesin**, bukan diklaim.

## Hasil audit modul V1 (dasar kartu fase 4)
| Modul V1 | Temuan | Keputusan V2 |
| :--- | :--- | :--- |
| Cover wrap | Hanya formulir (judul, teks punggung) dengan pratinjau; bukan kanvas. Lebar wrap = bleed + trim + punggung + trim + bleed; punggung = `max(0,06 in, halaman × tebal kertas)`; tebal kertas putih 0,002252 in, krem 0,0025 in; bleed tertulis 3,2 mm; teks punggung disarankan hanya bila halaman ≥ 79 | **Bangun ulang sebagai halaman nyata yang dapat disunting** dengan editor yang sama (F4-6). Konstanta menjadi data berstempel sumber dan tanggal (F4-1). Bleed 3,175 mm |
| Batch Generator | Jumlah bawaan 50; jenis maze, wordsearch, sudoku, atau campuran; kurva kesulitan progresif (35% mudah, 40% sedang, sisanya sulit); seed `2000 + i × 43`; memanggil generator langsung | **Ambil perilaku**, ganti dengan seed turunan, parameter+seed saja disimpan (F4-7) |
| KDP Toolkit | Kalkulator spine, lebar cover, validasi, royalti (`harga × 0,60 − biaya cetak`) dengan harga contoh 7,99 | **Ambil sebagai fungsi murni dan tes**; royalti dan biaya berlabel "perkiraan" bertanggal (F4-8) |
| Download Center | Interior PDF, ZIP berisi SVG per halaman + kunci jawaban + manifest JSON, opsi grayscale; klaim "Lolos Preflight" tidak berdasar | **Ambil sebagai dialog Ekspor** dengan preflight nyata (F4-4, F4-5). ZIP berisi PDF + manifest; ekspor SVG menyusul |
| Dashboard | Isi tertulis permanen ("50 Mixed Activity Book", garis waktu statis); tanpa data proyek nyata | **Tidak dibawa.** Diganti daftar proyek nyata (F4-10) |
| Asset Library | Daftar emoji (`asset.emoji`); hasil cetak bergantung font sistem | **Tidak dibawa.** Clipart SVG bundel menunggu keputusan D-10 |
| Book Builder | Bagian (Front Matter romawi kecil, Body arab, Solutions), tampilan "sections" dan "spreads", peran halaman | **Ambil konsep** sebagai panel Struktur (F4-9), tanpa data bagian baru: bagian diturunkan dari peran halaman |
| Pagination engine | Penomoran otomatis per peran, recto/verso | **Ambil** (F4-1, F4-2) |

## Data KDP
Semua angka KDP (tebal kertas, gutter, jumlah halaman minimum dan maksimum, zona barcode, minimum teks punggung) berada di satu berkas data dengan `source` dan `verifiedOn`. **Nilai awal diambil dari V1 dan harus dicek ulang ke panduan KDP terbaru oleh pemilik produk sebelum rilis.** UI menampilkan tanggal pemeriksaan terakhir.

## Keputusan bersama [ASUMSI]
| ID | Keputusan |
| :--- | :--- |
| P-1 | Hanya target **KDP paperback interior dan sampul**. Etsy dan POD menunggu V2 matang (D-5) |
| P-2 | "Siap cetak" hanya muncul bila preflight dijalankan pada **versi dokumen saat ini** dan menghasilkan nol galat |
| P-3 | Galat preflight memblokir tombol Ekspor utama; pengguna dapat memilih "Ekspor tetap (berisiko)" setelah konfirmasi eksplisit |
| P-4 | Ekspor tidak memblokir antarmuka: dilakukan bertahap dengan indikator progres dan dapat dibatalkan |

## Urutan
F4-1 → F4-2 → F4-3 → F4-4 → F4-5 → F4-9 → F4-6 → F4-7 → F4-8 → F4-10 → F4-11 → F4-12.

## Selesai fase 4 bila
Pengguna membuat buku, memeriksa kesiapan cetak dengan hasil nyata, mengekspor PDF interior dan sampul serta bundel ZIP, menyimpan dan membuka kembali proyek dari daftar, dan seluruh perjalanan itu lulus uji ujung ke ujung (F4-12) tanpa permintaan jaringan ke luar.
