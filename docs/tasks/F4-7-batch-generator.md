# F4-7 Batch Generator
**Tujuan:** Membuat puluhan hingga ratusan halaman puzzle sekaligus, deterministik dan satu kali Undo.
**Rujukan:** perilaku V1 (jumlah bawaan 50; jenis campuran; kurva progresif 35% mudah, 40% sedang, sisanya sulit).
**Prasyarat:** F2-9, F2-10, B2.
**Boleh disentuh:** `packages/core/src/puzzles/batch.ts`, `packages/core/src/registry` (preset kesulitan), `apps/web/src/shell/batch-dialog`, `apps/web/src/store`, tes.
**Dilarang:** menyimpan hasil generator di dokumen (hanya `params` dan `seed`); `Math.random`.
**Isi:**
- `planBatch(options): PlannedPage[]` fungsi murni. Opsi: `kind` (maze, wordsearch, sudoku, worksheet, mixed), `count` (1–200), `curve` (`progressive`, `easy`, `medium`, `hard`), `baseSeed`, `wordTheme` (Word Search), `titles` (judul "Labirin 12" di tiap halaman, opsional), `insertAt` (setelah halaman aktif atau di akhir).
- Kurva progresif: halaman ke-`i` mudah bila `i ≤ 0,35 × count`, sedang bila `i ≤ 0,75 × count`, selain itu sulit. Mode `mixed` bergilir maze → wordsearch → sudoku → (worksheet bila dipilih) berdasarkan indeks.
- Seed halaman ke-`i` = `deriveSeed(baseSeed, i)`; `baseSeed` bawaan acak dan ikut tersimpan di manifest dialog agar bisa diulang.
- Preset kesulitan di registry (`difficultyPreset(kind, level)`), nilai awal [ASUMSI]: maze mudah 8×10, sedang 14×18, sulit 20×26; Word Search 10, 14, 18; Sudoku easy/medium/hard. Preflight (F2-11) tetap memeriksa ukuran sel.
- Aksi store `applyBatch(plan)`: satu `transaction` membuat semua halaman (peran `body`). Dialog menampilkan pratinjau jumlah per tingkat sebelum menerapkan.
**Kriteria penerimaan:**
- `batch.plan.test.ts`: `count = 20` progresif → 7 mudah, 8 sedang, 5 sulit; `count = 1` valid; 0 dan 201 ditolak dengan galat bertipe.
- `batch.seed.test.ts`: `baseSeed` sama menghasilkan rencana identik (`toEqual`); semua seed dalam satu rencana unik; `baseSeed = 0` valid.
- `batch.mixed.test.ts`: urutan jenis bergilir sesuai indeks dan deterministik.
- `batch.apply.test.ts`: `applyBatch` dengan 50 halaman menambah tepat 50 halaman, **satu entri Undo**; Undo menghapus semuanya dan mengembalikan dokumen `toEqual` semula; selesai < 300 ms (pembuatan puzzle ditunda sampai layout, bukan saat apply).
- Dokumen setelah batch hanya memuat `params` dan `seed` (tes: tidak ada larik grid atau sel pada JSON dokumen).
- Playwright `batch.spec.ts`: buat 30 labirin progresif → thumbnail 30 halaman → Undo kembali → ekspor PDF 30 halaman; axe tanpa pelanggaran serius.
- Semua tes diawali `describe('F4-7 …')`; `pnpm check` hijau.
**Di luar cakupan:** tema kata kustom di batch, pembuatan AI.
**Bukti:** keluaran tes dan tangkapan layar dialog.
