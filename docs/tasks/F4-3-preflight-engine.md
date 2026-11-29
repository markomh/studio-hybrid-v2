# F4-3 Mesin preflight (`core/preflight`)
**Tujuan:** Satu fungsi murni yang memeriksa dokumen terhadap aturan cetak KDP dan menghasilkan daftar masalah yang bisa ditindaklanjuti.
**Prasyarat:** F4-1, F2-11 (aturan puzzle), B7 (DPI gambar).
**Boleh disentuh:** `packages/core/src/preflight`, `packages/core/src/book/hash.ts`, tes.
**Dilarang:** pesan "lolos" yang tidak berasal dari hasil aturan; React atau DOM; efek samping.
**Isi:**
- `preflight(doc, options): PreflightResult` dengan `options = { target: 'kdp-interior' | 'kdp-cover', assets?: AssetMeta[] }` dan `PreflightResult = { issues: Issue[], summary: { errors, warnings, infos }, docHash, checkedAt }`.
- `Issue = { code, severity: 'error'|'warning'|'info', pageId?, elementId?, messageKey, params, fix? }`. `fix` adalah deskripsi aksi (`{ kind: 'moveIntoSafeZone' | 'removeElement', elementId }`), bukan fungsi.
- `hashDocument(doc)`: SHA-256 dari JSON kanonik (kunci terurut) dokumen; dua dokumen sama menghasilkan hash sama.
- Aturan (kode, tingkat):
  - `placeholder_text` (galat): elemen teks `placeholder: true` atau berisi teks bawaan palet.
  - `outside_trim` (galat): kotak elemen sepenuhnya di luar trim.
  - `outside_safe_zone` (galat untuk teks, peringatan untuk lainnya): kotak elemen menembus margin aman halaman (memakai `margins`).
  - `text_overflow` (galat): `layout` melaporkan teks melebihi kotaknya.
  - `bleed_needed` (peringatan): gambar atau bentuk menyentuh tepi trim (jarak < 0,5 mm) padahal bleed dokumen 0.
  - `empty_page` (peringatan): halaman peran `body` tanpa elemen.
  - `page_count_invalid` (galat): jumlah halaman di luar `[minPages, maxPages]` dari data KDP.
  - `image_low_dpi` (peringatan < 300 dpi, galat < 150 dpi) dari `effectiveDpi` (B7).
  - Aturan puzzle dari F2-11 dipanggil dari sini.
  - Target `kdp-cover`: `cover_barcode_zone_occupied` (peringatan), `cover_stale` (peringatan; lebar punggung tersimpan berbeda dari hitungan saat ini), `cover_outside_safe_zone` (peringatan).
- Semua pesan berupa kunci kamus plus parameter; tidak ada teks Indonesia di `core`.
**Kriteria penerimaan:**
- `preflight.rules.test.ts`: untuk **setiap kode aturan** ada satu fixture dokumen yang memicunya (dengan `pageId`, `elementId`, dan tingkat yang benar) dan satu yang tidak memicunya.
- `preflight.clean.test.ts`: dokumen bersih (fixture) menghasilkan `issues` kosong dan `summary` nol.
- `preflight.hash.test.ts`: hash sama untuk dokumen sama dengan urutan kunci berbeda; berbeda bila satu elemen digeser 0,01 mm; hasil `docHash` sama dengan `hashDocument(doc)`.
- Semua `messageKey` ada di kamus i18n (tes di `apps/web` yang membaca daftar kode dari `core`).
- Kinerja: dokumen 100 halaman berisi 20 elemen per halaman selesai < 500 ms di Node [ASUMSI] (tes dengan batas waktu).
- `core` tidak mengimpor React; tes diawali `describe('F4-3 …')`; `pnpm check` hijau.
**Di luar cakupan:** tampilan (F4-4), verifikasi berkas PDF (F4-5).
**Bukti:** keluaran tes dan tabel kode aturan beserta tingkatnya.
