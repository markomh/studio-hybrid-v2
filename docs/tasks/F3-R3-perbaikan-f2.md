# F3-R3 Perbaikan sisa F2 dan toolbar (gerbang hijau lanjutan)
**Tujuan:** `pnpm check` hijau lagi, PDF tidak lagi diam-diam menghilangkan puzzle, dan tes tiga layout puzzle yang tertinggal ada.
**Prasyarat:** F3-R1.
**Boleh disentuh:** `apps/web/src/shell/FloatingToolbar.tsx`, `packages/core/src/pdf`, `packages/core/src/registry/puzzles.ts`, `packages/core/src/schema/createDocument.ts`, tes, berkas sisa (lihat daftar).
**Dilarang:** mengubah perilaku di luar daftar; menghapus tes.
**Isi:**
1. **Typecheck toolbar:** impor tipe `Document` dari `core` (hapus pemakaian `Document` bawaan DOM); perbaiki panggilan fungsi dengan argumen kurang di sekitar baris 433; hilangkan tiga `any` di `toolbar.capability.test.tsx`.
2. **PDF tidak boleh diam:** setiap `LayoutPrimitive` yang tidak dikenali renderer PDF melempar `UnsupportedPrimitiveError` dengan nama primitif dan id elemen (tidak dilewati). Pengecualian: primitif yang secara eksplisit tidak digambar (diberi tanda `export: false`). Pesan galat berbahasa Indonesia di UI saat ekspor. Kartu F2-8 kemudian menambah dukungan garis, path, dan bentuk.
3. **Tes layout puzzle yang tertinggal (kriteria F2-7):**
   - Word Search: jumlah `TextLine` = `size²`; huruf tiap sel sama dengan `grid`; `showSolution` menambah penanda kata.
   - Sudoku: 4 garis tebal vertikal dan 4 horizontal; jumlah angka = `actualClues` (81 saat solusi).
   - Worksheet: jumlah soal = `problemCount`; setiap soal punya garis jawaban.
   - Semua: primitif berada di dalam kotak elemen (1e-6 mm); deterministik (`toEqual` dua pemanggilan); sel di bawah `MIN_CELL_MM` menambah peringatan tanpa mengubah geometri.
4. **Model tipe registry:** hilangkan `as unknown as PuzzleElement['type']`. Pilih satu: registry mendaftar kunci `puzzle:maze` dst. dengan tipe string literal yang benar, atau `type` definisi bertipe `string`. Pencarian definisi tetap lewat `params.kind`. Tidak ada cast ganda.
5. **Id:** `createDocument` memakai `newId()` (UUID), bukan `Date.now()`.
6. **Berkas sisa:** hapus `bun.lock`, `docs/legacy-src/mazeGenerator.js` dan `.d.ts`, `apps/web/vite.config.ts.timestamp-*.mjs`; tambahkan `*.timestamp-*.mjs` ke `.gitignore`.
7. **Tes kebersihan:** `repo-hygiene.test.ts` (dari F3-R1) diperluas: gagal bila ada `*.timestamp-*.mjs`, `bun.lock`, atau `Date.now` di `packages/core/src` dan `apps/web/src/store`.
**Kriteria penerimaan:**
- `pnpm check` hijau dari klon bersih (`pnpm install --frozen-lockfile` lebih dulu); `pnpm --filter @studio-hybrid/web build` berhasil; CI hijau.
- `pdf.unsupported.test.ts`: dokumen berisi primitif palsu yang tidak dikenal → `renderPdf` melempar `UnsupportedPrimitiveError` yang memuat id elemen; primitif bertanda `export: false` dilewati tanpa galat.
- `layout.wordsearch.test.ts`, `layout.sudoku.test.ts`, `layout.worksheet.test.ts` lulus dengan kriteria di atas; judul `describe` berawalan `F2-7`.
- Tidak ada `as unknown as` di `packages/core/src/registry` (tes grep).
- `repo-hygiene.test.ts` lulus dan **gagal** ketika fixture sementara menambahkan salah satu berkas terlarang.
**Di luar cakupan:** menggambar garis dan bentuk di PDF (F2-8), B1 selanjutnya.
**Bukti:** keluaran `pnpm check` dan tautan run CI.
