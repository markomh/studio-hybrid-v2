# F4-12 Pengerasan dan akseptasi akhir
**Tujuan:** Membuktikan ukuran keberhasilan G-1 sampai G-6 di PRD dengan tes otomatis dan skrip uji manual.
**Prasyarat:** seluruh kartu F4-1 sampai F4-11 berstatus `selesai`.
**Boleh disentuh:** `apps/web/e2e`, `packages/core/test/parity`, `playwright.config.ts`, `docs/UAT.md`, perbaikan cacat yang ditemukan tes (laporkan tiap cacat).
**Isi dan kriteria penerimaan:**
1. **Perjalanan lengkap (G-1, otomatis):** `journey.spec.ts` menjalankan enam langkah PRD (buat proyek, susun halaman, tambah puzzle dan teks, rapikan, periksa preflight sampai "Siap cetak", ekspor PDF dan ZIP) pada dokumen 24 halaman; lulus, dan waktu skrip tercatat.
2. **Paritas lintas tipe (G-3):** `parity.all.test.ts` untuk teks, labirin, Word Search, Sudoku, worksheet, bentuk, gambar, grup, nomor halaman, dan sampul pada tiga ukuran trim: posisi di PDF berbeda ≤ 0,5 mm dari primitif layout.
3. **Determinisme (G-6):** seluruh generator dengan seed sama menghasilkan hasil sama; ekspor dua kali (tanggal dibekukan) menghasilkan byte identik.
4. **Tidak ada kehilangan data (G-4):** tes menutup tab di tengah autosave, memuat ulang, dan membandingkan dokumen (`toEqual`); penyimpanan gagal menampilkan galat dan tidak menampilkan "Tersimpan"; kuota penuh (disimulasikan) menampilkan pesan jelas dan opsi ekspor cadangan; dokumen rusak di basis data menampilkan layar pemulihan yang menawarkan unduhan data mentah dan tidak menimpanya; IndexedDB tidak tersedia (mode privat) menampilkan peringatan bahwa data tidak akan tersimpan.
5. **Kejujuran status (G-5):** tes grep gagal bila kata "Lolos", "Siap cetak", atau "KDP Compatible" muncul di luar komponen status preflight dan hasil `verifyPdf`.
6. **Kinerja [ASUMSI]:** dokumen 100 halaman: pembukaan awal < 3 detik, perpindahan halaman < 200 ms, preflight < 500 ms, ekspor PDF < 20 detik; dicatat di laporan (tes berbatas waktu pada CI, ambang dilonggarkan ×2 untuk CI).
7. **Aksesibilitas:** axe tanpa pelanggaran tingkat serius atau kritis pada setiap layar (editor, Proyek, Ekspor, Toolkit, Batch, Sampul, Struktur); seluruh perjalanan di nomor 1 dapat diselesaikan hanya dengan keyboard.
8. **Peramban:** proyek Playwright Chromium, Firefox, dan WebKit menjalankan `journey.spec.ts` dan `no-external-requests.spec.ts`.
9. **UAT manual:** `docs/UAT.md` (lihat berkas) diisi pemilik produk: dua buku nyata diunggah ke KDP.
10. `pnpm check`, `pnpm e2e`, `pnpm acceptance`, dan CI hijau; semua kartu F0 sampai F4 berstatus `selesai` di `status.json` dan `docs/PARITAS-V1-V2.md` terisi bukti.
**Di luar cakupan:** fitur baru.
**Bukti:** laporan Playwright untuk tiga peramban, keluaran `pnpm acceptance`, `UAT.md` terisi.
