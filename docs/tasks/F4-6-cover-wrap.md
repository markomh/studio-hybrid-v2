# F4-6 Sampul (cover wrap) sebagai halaman yang dapat disunting
**Tujuan:** Sampul penuh (belakang, punggung, depan) yang disunting dengan editor yang sama dan diekspor sebagai PDF.
**Rujukan:** `docs/legacy-src` tidak memuat sampul; rujukan adalah ringkasan audit di F4-0.
**Prasyarat:** F4-1, B3, B4 (rotasi), F4-3, F4-5.
**Boleh disentuh:** `packages/core/src/schema` (+ migrasi ke `schemaVersion: 2`), `packages/core/src/book` (`adjustCoverForSpine`), `packages/core/src/preflight`, `packages/core/src/pdf`, `apps/web/src/shell` (tab Sampul), `docs/adr/0012-sampul.md`, tes.
**Langkah pertama:** tulis ADR-0012 (model sampul, migrasi v1→v2) dan minta persetujuan.
**Isi:**
- Skema: `Document.cover?: { page: Page, spineMm: number }`. `page.elements` memakai koordinat wrap dari `coverGeometry` (F4-1). Migrasi `schemaVersion 1 → 2` menambah `cover: undefined`; dokumen v1 tetap terbuka (tes migrasi dengan fixture).
- Tab **Sampul** di rail kiri: halaman sampul tampil di kanvas dengan ukuran wrap; garis bantu panel belakang, punggung, depan, area barcode, dan zona aman (dapat disembunyikan, tidak ikut ekspor).
- Tombol "Buat sampul": menaruh judul di panel depan, teks punggung (diputar 90°) bila halaman ≥ `spineTextMinPages` (bila kurang, tampilkan peringatan dan tidak membuat teks punggung), dan teks placeholder di panel belakang.
- Perubahan jumlah halaman mengubah lebar punggung. Preflight melaporkan `cover_stale`; aksi **"Sesuaikan sampul"** (`adjustCoverForSpine(doc)`) menggeser elemen yang pusatnya di panel depan sebesar selisih lebar punggung, dalam satu `transaction`, dan memperbarui `spineMm`.
- Ekspor `cover.pdf`: ukuran wrap + bleed, tanpa garis bantu; dimasukkan ke bundel ZIP (F4-5).
**Kriteria penerimaan:**
- `cover.migrate.test.ts`: dokumen `schemaVersion 1` bermigrasi ke 2 tanpa kehilangan data; dokumen v2 tervalidasi; dokumen rusak ditolak tanpa menimpa data.
- `cover.layout.test.ts`: ukuran halaman sampul sama dengan `coverGeometry` (±0,01 mm) untuk 6×9 dengan 100 dan 300 halaman; panel berurutan tanpa celah.
- `cover.adjust.test.ts`: menambah 100 halaman mengubah `spineMm`; `adjustCoverForSpine` menggeser tepat selisihnya hanya untuk elemen panel depan; elemen panel belakang tidak bergeser; satu entri Undo; idempoten (dua kali panggil = satu kali).
- `cover.preflight.test.ts`: elemen di zona barcode → `cover_barcode_zone_occupied`; spine berubah → `cover_stale`; setelah "Sesuaikan sampul" masalah hilang.
- `cover.spinetext.test.ts`: dokumen 50 halaman tidak membuat teks punggung dan menampilkan peringatan; 100 halaman membuatnya dengan rotasi 90° di dalam lebar punggung.
- `cover.pdf.test.ts`: ukuran PDF = wrap + bleed (±0,05 mm); posisi teks ≤ 0,5 mm dari `layout`; garis bantu tidak ada.
- Playwright `cover.spec.ts`: buat sampul → sunting judul → tambah 100 halaman → "Sesuaikan sampul" → ekspor; axe tanpa pelanggaran serius.
- Semua tes diawali `describe('F4-6 …')`; `pnpm check` hijau.
**Di luar cakupan:** hardcover, laminasi, template sampul, ISBN dan barcode otomatis.
**Bukti:** ADR-0012 yang disetujui, keluaran tes, `cover.pdf` contoh, tangkapan layar.
