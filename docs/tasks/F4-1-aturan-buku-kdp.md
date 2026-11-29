# F4-1 Aturan buku dan data KDP (`core/book`)
**Tujuan:** Satu sumber untuk gutter, punggung buku, geometri sampul, dan penomoran halaman.
**Rujukan:** `docs/legacy-src/kdpCalculator.ts` dan `paginationEngine.ts` (tulis ulang, jangan salin).
**Prasyarat:** F3-A5 (`margins.ts`).
**Boleh disentuh:** `packages/core/src/book`, tes.
**Dilarang:** konstanta KDP di luar berkas data; React atau DOM.
**Isi:**
- `book/kdp-data.ts`: `{ source, verifiedOn, paper: { white: inPerPage, cream: inPerPage }, minSpineIn, gutterTable: [{fromPages, toPages, gutterMm}], minPages, maxPages, spineTextMinPages, bleedMm, barcodeZone: {widthMm, heightMm, fromRightMm, fromBottomMm}, coverSafeMm }`. Nilai awal dari V1 (tebal kertas 0,002252 dan 0,0025 in per halaman; minimum punggung 0,06 in; teks punggung mulai 79 halaman; bleed 3,175 mm). **Tandai tiap nilai yang belum diverifikasi dengan komentar `UNVERIFIED`.**
- `spineWidthMm(pageCount, paper)`, `gutterMm(pageCount)`, `coverGeometry(meta, pageCount)` → `{ trimWidthMm, trimHeightMm, spineWidthMm, wrapTrimWidthMm, totalWidthMm, totalHeightMm, backX, spineX, frontX, barcodeRect }`. Koordinat sampul: asal di pojok kiri-atas area trim sampul (bleed bernilai negatif), panel belakang `[0, trimW]`, punggung `[trimW, trimW+spine]`, panel depan setelahnya.
- `calculatePagination(doc)` → label per halaman (`{ index, side: 'recto'|'verso', label, style }`): halaman pertama recto; gaya per peran: `front_matter` romawi kecil, `body` arab mulai 1, `solutions` arab melanjutkan, `appendix` arab; `numbering.start` dan `suppressFirst` dihormati.
- `margins(doc, pageIndex)` memakai `gutterMm` dari jumlah halaman dokumen.
**Kriteria penerimaan:**
- `kdp.spine.test.ts`: 100 halaman putih → 5,720 mm (±0,001); 100 halaman krem → 6,350 mm; 20 halaman putih → minimum 1,524 mm (0,06 in).
- `kdp.cover.test.ts`: 6×9 in (152,4 × 228,6 mm), 100 halaman putih → `totalWidthMm` 316,87 mm (±0,01) dan `totalHeightMm` 234,95 mm; `backX`, `spineX`, `frontX` berurutan tanpa celah; `barcodeRect` berada di panel belakang kanan-bawah dalam batas trim.
- `kdp.gutter.test.ts`: tiap rentang pada `gutterTable` mengembalikan nilainya pada batas bawah dan atas; di luar `[minPages, maxPages]` melempar galat bertipe.
- `kdp.data.test.ts`: `source` dan `verifiedOn` (ISO) ada; tidak ada konstanta KDP bertulis (tes grep: angka `0.002252`, `0.0025`, `3.175` hanya muncul di `kdp-data.ts`).
- `pagination.test.ts`: 12 halaman dengan 2 front_matter, 8 body, 2 solutions → label `i, ii, 1–8, 9–10` (solusi melanjutkan); halaman 1 recto, halaman 2 verso; `suppressFirst` mengosongkan label halaman pertama bagian.
- `margins.test.ts` (diperluas): margin dalam berpindah sisi antara recto dan verso dan memakai gutter sesuai jumlah halaman.
- `core` tidak mengimpor React; semua tes diawali `describe('F4-1 …')`.
- `pnpm check` hijau.
**Di luar cakupan:** UI, ekspor, penomoran yang tampil di halaman (F4-2).
**Bukti:** keluaran tes dan daftar nilai `UNVERIFIED` yang harus dicek pemilik produk.
