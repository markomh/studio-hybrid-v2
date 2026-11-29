# F4-5 Dialog Ekspor (PDF interior dan bundel ZIP)
**Tujuan:** Mengekspor PDF siap unggah KDP dengan pemeriksaan hasil, tanpa membekukan antarmuka.
**Prasyarat:** F4-3, F4-4, F2-8, F4-2.
**Boleh disentuh:** `packages/core/src/pdf` (opsi, `verifyPdf`, progres), `packages/core/src/export` (manifest, bundel), `apps/web/src/shell/export-dialog`, tes.
**Dilarang:** tulisan "Lolos"/"100% KDP Compatible" yang tidak berasal dari hasil pemeriksaan; mengubah dokumen saat ekspor; jaringan.
**Isi:**
- Tombol **Ekspor** di header membuka dialog: pilih "PDF interior" atau "Bundel ZIP"; opsi: sertakan area bleed (bawaan mati [ASUMSI]), monokrom (grayscale).
- Gerbang preflight (P-2, P-3): jalankan preflight terbaru; bila ada galat, tombol utama nonaktif dan tersedia "Ekspor tetap (berisiko)" dengan kotak centang konfirmasi; peringatan tidak memblokir.
- Ekspor bertahap: `renderPdf(doc, { onProgress, signal })` menyerahkan kendali ke event loop antar halaman; indikator progres dan tombol Batal (`AbortSignal`). Pembatalan tidak menghasilkan berkas.
- `verifyPdf(bytes, doc, options)`: memeriksa jumlah halaman, ukuran tiap halaman (trim + bleed bila dipilih, ±0,05 mm), semua font **ter-embed**, dan melaporkan hasil sebagai daftar periksa di dialog. Kegagalan menampilkan galat `font_not_embedded` atau `page_size_mismatch`.
- Bundel ZIP (jszip): `interior.pdf`, `cover.pdf` (bila sampul ada), `manifest.json` (nama, jumlah halaman, ukuran trim, ringkasan preflight, versi aplikasi, waktu). Nama berkas dari nama proyek (huruf kecil, tanpa aksen, spasi menjadi `-`).
- Pustaka PDF dan ZIP dimuat dinamis saat ekspor (kode terpisah dari bundel awal).
- Hasil PDF deterministik: tanggal pembuatan dapat dibekukan lewat opsi (untuk tes).
**Kriteria penerimaan:**
- `export.gate.test.tsx`: tanpa galat → tombol utama aktif; ada galat → nonaktif, "Ekspor tetap" butuh kotak centang; peringatan saja → aktif.
- `export.progress.test.ts`: progres monoton naik dari 0 ke 1; `AbortSignal` yang dibatalkan di tengah menghentikan proses dan tidak mengembalikan berkas; antarmuka tetap menerima peristiwa (tes: tidak ada tugas sinkron > 100 ms pada dokumen 50 halaman) [ASUMSI].
- `verifyPdf.test.ts`: PDF benar lulus; PDF dengan jumlah halaman berbeda, ukuran salah, atau font tidak ter-embed gagal dengan kode yang tepat (fixture rusak dibuat dalam tes).
- `export.determinism.test.ts`: dua ekspor dokumen sama dengan tanggal dibekukan menghasilkan **byte identik**.
- `export.bundle.test.ts`: ZIP memuat `interior.pdf` dan `manifest.json`; manifest valid skema, `pageCount` sama dengan dokumen, ringkasan preflight sama dengan hasil nyata.
- `slug.test.ts`: "Buku Labirin Mars #1 — Édisi" → `buku-labirin-mars-1-edisi`.
- Dokumen 100 halaman diekspor < 20 detik di Node [ASUMSI].
- Playwright `export.spec.ts`: ekspor memicu unduhan; jumlah halaman PDF = jumlah halaman dokumen; tidak ada galat konsol; axe tanpa pelanggaran serius; keyboard dapat menjalankan seluruh alur.
- Tidak ada teks "Lolos Preflight" atau "KDP Compatible" di kode (tes grep).
- Semua tes diawali `describe('F4-5 …')`; `pnpm check` hijau.
**Di luar cakupan:** ekspor SVG/PNG, preset Etsy dan POD, konversi grayscale gambar (menyusul).
**Bukti:** keluaran tes, satu PDF hasil ekspor yang dilampirkan, tangkapan layar dialog.
