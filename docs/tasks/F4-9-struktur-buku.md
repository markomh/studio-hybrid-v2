# F4-9 Panel Struktur buku (bagian dan spread)
**Tujuan:** Pengguna melihat dan mengatur struktur buku (awal, isi, kunci jawaban, lampiran) dan pasangan halaman kiri-kanan.
**Rujukan:** konsep Book Builder V1 (bagian dan tampilan spread).
**Prasyarat:** F4-1, F3-A6.
**Boleh disentuh:** `packages/core/src/book/structure.ts`, `apps/web/src/shell/left-panel` (tab Struktur), tes.
**Dilarang:** menyimpan bagian sebagai data baru di dokumen (bagian diturunkan dari peran halaman).
**Isi:**
- `deriveSections(doc)` mengelompokkan halaman berurutan menurut peran menjadi bagian dengan nama, gaya penomoran, rentang, dan label nomor (dari F4-1). `computeSpreads(pageCount)`: halaman 1 berdiri sendiri di kanan; sisanya berpasangan (2,3), (4,5)…; halaman terakhir genap berdiri sendiri di kiri.
- Tab Struktur: tampilan Bagian (bisa dilipat, menunjukkan jumlah halaman dan gaya nomor) dan tampilan Spread (pasangan kiri-kanan, hanya baca). Memindahkan halaman antar bagian dengan seret **dan** dengan menu "Pindahkan ke bagian…" mengubah `role` halaman lewat `updatePage` (satu entri Undo). Tombol "Tambah halaman ke bagian".
- Peringatan bila bagian kunci jawaban berada sebelum bagian isi.
**Kriteria penerimaan:**
- `structure.sections.test.ts`: urutan peran front_matter, body, body, solutions menghasilkan tiga bagian dengan rentang benar; bagian dengan peran sama tidak berurutan membentuk bagian terpisah; dokumen kosong menghasilkan daftar kosong.
- `structure.spreads.test.ts`: 1 halaman → [(1)]; 6 halaman → [(1), (2,3), (4,5), (6)]; 7 halaman → [(1), (2,3), (4,5), (6,7)].
- `structure.move.test.ts`: memindahkan halaman antar bagian mengubah `role` dan menghitung ulang label nomor; satu entri Undo; Undo mengembalikan dokumen `toEqual` semula.
- Playwright: pindahkan halaman dengan seret dan dengan menu keyboard; muat ulang; struktur bertahan; axe tanpa pelanggaran serius.
- Dokumen tidak memuat objek "bagian" (tes pada JSON dokumen).
- Semua tes diawali `describe('F4-9 …')`; `pnpm check` hijau.
**Di luar cakupan:** daftar isi otomatis, bab bertingkat.
**Bukti:** keluaran tes dan tangkapan layar kedua tampilan.
