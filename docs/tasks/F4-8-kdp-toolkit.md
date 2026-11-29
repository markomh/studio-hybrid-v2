# F4-8 KDP Toolkit (kalkulator)
**Tujuan:** Pengguna menghitung ukuran sampul, punggung, margin gutter, dan perkiraan royalti dengan angka yang jelas sumber dan tanggalnya.
**Rujukan:** perilaku V1 (spine, lebar sampul, validasi, royalti `harga × 0,60 − biaya cetak`, harga contoh 7,99).
**Prasyarat:** F4-1.
**Boleh disentuh:** `packages/core/src/book/estimate.ts`, `apps/web/src/shell/kdp-toolkit-dialog`, tes.
**Dilarang:** menampilkan perkiraan biaya atau royalti tanpa label "Perkiraan" dan tanggal data; panggilan jaringan.
**Isi:**
- `estimate.ts`: `printCostEstimateUsd(pageCount, paper, trim)` dan `royaltyEstimateUsd(listPriceUsd, printCost)` dengan rumus dan konstanta di `kdp-data.ts` (nilai awal dari V1: biaya `1,00 + halaman × 0,012`, royalti 60%), bertanda `UNVERIFIED` dan `verifiedOn`.
- Dialog (dibuka dari menu File atau Utilitas): masukan ukuran trim, jumlah halaman (bawaan dari dokumen), jenis kertas, harga jual. Keluaran: gutter, lebar punggung (mm dan inci), lebar dan tinggi sampul wrap (mm dan inci), validitas jumlah halaman, kelayakan teks punggung, perkiraan biaya cetak dan royalti.
- Tombol "Salin ukuran sampul" menyalin teks ringkas; tautan bantuan KDP dibuka di tab baru (tanpa permintaan otomatis dari aplikasi).
- Tanggal "Data KDP terakhir diperiksa: …" ditampilkan di dialog.
**Kriteria penerimaan:**
- `estimate.test.ts`: biaya cetak 100 halaman = `1,00 + 100 × 0,012 = 2,20`; royalti harga 7,99 dan biaya 2,20 = `7,99 × 0,6 − 2,20 = 2,594`; royalti negatif dijepit ke 0.
- `toolkit.test.tsx`: dialog menampilkan nilai yang sama dengan `spineWidthMm`, `coverGeometry`, dan `gutterMm` (F4-1) untuk 100 halaman putih 6×9 (5,72 mm; 316,87 × 234,95 mm); setiap angka biaya dan royalti berdampingan dengan teks "Perkiraan"; tanggal verifikasi tampil.
- Mengubah jumlah halaman melewati batas gutter memperbarui gutter sesuai tabel.
- Jumlah halaman di luar rentang menampilkan pesan, bukan angka.
- Tidak ada konstanta KDP atau rumus di komponen (tes grep).
- Playwright: buka dialog, ubah masukan, salin ukuran; axe tanpa pelanggaran serius.
- Semua tes diawali `describe('F4-8 …')`; `pnpm check` hijau.
**Di luar cakupan:** hardcover, mata uang selain USD, harga per marketplace.
**Bukti:** keluaran tes dan tangkapan layar.
