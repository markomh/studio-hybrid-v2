# ADR-0012: Model Sampul Penuh (Cover Wrap) dan Migrasi Skema v1 → v2
**Status:** Diterima
**Tanggal:** 2026-10-31

## Konteks
Kebutuhan penerbitan cetak mandiri (Amazon KDP, POD) mewajibkan sampul buku dicetak sebagai satu lembar utuh terbentang (*full cover wrap*) yang terdiri dari tiga panel berurutan:
1. Panel Belakang (*Back Cover*) di sisi kiri: `[0, trimWidthMm]`.
2. Panel Punggung (*Spine*) di bagian tengah: `[trimWidthMm, trimWidthMm + spineWidthMm]`.
3. Panel Depan (*Front Cover*) di sisi kanan: `[trimWidthMm + spineWidthMm, 2 * trimWidthMm + spineWidthMm]`.

Di samping itu:
- Terdapat zona barcode Amazon KDP di pojok kanan bawah panel belakang yang tidak boleh tertutup elemen penting.
- Lebar punggung buku bergantung pada jumlah halaman interior dan jenis kertas (`spineWidthMm(pageCount, paper)`). Perubahan jumlah halaman buku membuat lebar punggung berubah, sehingga elemen pada panel depan perlu disesuaikan (*adjustCoverForSpine*).
- Amazon KDP mensyaratkan teks pada punggung buku hanya diizinkan jika buku memiliki minimal 79 halaman (`spineTextMinPages = 79`). Di bawah 79 halaman, teks punggung tidak diizinkan.
- Versi skema dokumen saat ini (`schemaVersion: 1`) belum mendefinisikan bidang `cover`. Sesuai invarian I-7 dan ADR-0008, setiap perubahan bentuk data dokumen wajib melalui pembaruan versi skema (`schemaVersion: 2`) dengan fungsi migrasi dan pengujian ketat.

## Keputusan Arsitektur

### 1. Struktur Skema Data Dokumen v2
Memperbarui `DocumentSchema` menjadi `schemaVersion: 2`:
```typescript
export const CoverSchema = z.object({
  page: PageSchema,
  spineMm: z.number().positive(),
});
export type Cover = z.infer<typeof CoverSchema>;

export const DocumentSchema = z.object({
  schemaVersion: z.literal(2),
  id: z.string(),
  meta: DocumentMetaSchema,
  pages: z.array(PageSchema),
  cover: CoverSchema.optional(),
});
```
- Properti `cover` bersifat opsional (`cover?: { page: Page, spineMm: number }`).
- `cover.page` memiliki struktur `Page` standar yang memuat elemen-elemen (`elements: Element[]`) yang dapat disunting menggunakan mesin kanvas dan registry elemen yang sama (I-3).
- Koordinat elemen di dalam `cover.page` menggunakan koordinat absolut wrap (mm) yang bersesuaian dengan `coverGeometry`:
  - `x = 0` adalah tepi kiri trim panel belakang.
  - Sumbu horizontal mencakup rentang `0` sampai `2 * trimWidthMm + spineMm`.
  - Bleed ditangani pada lapisan ekspor PDF dan pemotongan visual.

### 2. Jalur Migrasi Bertahap (`schemaVersion: 1` → `2`)
Fungsi `migrate(doc: unknown): Document` di `packages/core/src/schema/migrate.ts`:
- Memeriksa `raw.schemaVersion`.
- Jika `raw.schemaVersion === 1`:
  - Validasi struktur dengan `DocumentSchemaV1`.
  - Tambahkan bidang `cover: undefined`.
  - Naikkan `schemaVersion: 2`.
  - Kembalikan dokumen hasil migrasi yang tervalidasi `DocumentSchemaV2`.
- Jika `raw.schemaVersion === 2`: validasi langsung dengan `DocumentSchemaV2`.
- Menolak dokumen rusak atau dokumen tanpa `schemaVersion` tanpa menimpa data yang ada.

### 3. Penyesuaian Punggung (`adjustCoverForSpine`)
Fungsi murni di `packages/core/src/book/cover.ts`:
```typescript
export function adjustCoverForSpine(doc: Document): Document
```
- Menghitung lebar punggung target saat ini: `newSpine = spineWidthMm(doc.pages.length, doc.meta.paper)`.
- Mengambil lebar punggung tersimpan: `oldSpine = doc.cover.spineMm`.
- Menghitung selisih: `delta = newSpine - oldSpine`.
- Bila `Math.abs(delta) < 0.0001`, kembalikan dokumen tanpa mutasi (idempoten).
- Titik batas panel depan lama: `frontThreshold = doc.meta.trim.widthMm + oldSpine`.
- Untuk setiap elemen di `doc.cover.page.elements`:
  - Hitung titik tengah horizontal: `centerX = el.x + el.w / 2`.
  - Jika `centerX >= frontThreshold`: elemen berada di panel depan, geser `x` sebesar `delta` (`el.x = Number((el.x + delta).toFixed(4))`).
  - Jika `centerX < doc.meta.trim.widthMm`: elemen berada di panel belakang, posisi tidak berubah.
  - Jika elemen berada di punggung (misal teks punggung): geser dan pusatkan kembali ke punggung baru.
- Perbarui `doc.cover.spineMm = newSpine`.
- Seluruh mutasi di store dijalankan dalam satu `transaction` (1 entri Undo).

### 4. Aturan Preflight Sampul
Menambahkan pemeriksaan pada fungsi `preflight(doc)` di `packages/core/src/preflight`:
1. `cover_stale` (Severity: warning):
   - Terpicu bila `doc.cover` ada dan `Math.abs(doc.cover.spineMm - spineWidthMm(doc.pages.length, doc.meta.paper)) > 0.01`.
   - Menyediakan fix otomatis: aksi "Sesuaikan sampul" (`adjustCoverForSpine`).
2. `cover_barcode_zone_occupied` (Severity: warning):
   - Terpicu bila ada elemen pada `doc.cover.page.elements` yang bertabrakan dengan `coverGeometry(...).barcodeRect`.

### 5. Tombol "Buat Sampul" dan Teks Punggung
- Membuat `doc.cover` baru jika belum ada:
  - Panel depan: Judul buku (`doc.meta.name`) berupa elemen teks.
  - Panel punggung: Jika `doc.pages.length >= kdpData.spineTextMinPages` (79 halaman), buat elemen teks judul yang diputar 90° (`rotation: 90`) dan dipusatkan pada punggung. Jika `< 79` halaman, jangan buat teks punggung dan tampilkan catatan informasi peringatan.
  - Panel belakang: Teks deskripsi/placeholder.

### 6. Ekspor PDF Sampul (`cover.pdf`)
- `renderCoverPdf(doc: Document): Promise<Uint8Array>` di `packages/core/src/pdf`:
  - Dimensi PDF = `wrapTrimWidth + 2 * bleed` × `trimHeight + 2 * bleed`.
  - Koordinat di-offset sebesar bleed saat merender elemen.
  - Garis bantu, zona barcode, dan panduan margin tidak ikut diekspor (hanya tampil di canvas editor).
  - Dimasukkan ke dalam bundel ZIP ekspor (F4-5) sebagai `cover.pdf`.

## Konsekuensi
- Dokumen v1 yang tersimpan di IndexedDB pengguna akan termigrasi secara transparan saat dimuat.
- Desain sampul tetap berpegang pada invarian WYSIWYG (I-1, I-6) dan local-first (I-8).
