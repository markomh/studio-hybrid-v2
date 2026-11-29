# F4-2 Nomor halaman tampil di halaman
**Tujuan:** Nomor halaman tergambar otomatis di kanvas dan PDF dengan gaya dan sisi yang benar.
**Prasyarat:** F4-1.
**Boleh disentuh:** `packages/core/src/layout`, `packages/core/src/schema` (pengaturan opsional `meta.pageNumbers`), `apps/web/src/shell/inspector` (kartu Halaman), tes.
**Dilarang:** menyimpan nomor sebagai elemen di dokumen (selalu diturunkan); logika penomoran di renderer.
**Isi:**
- `layout` menambah primitif `text` bertanda `source: 'page-number'` untuk setiap halaman yang `numbering.style ≠ 'none'` dan labelnya tidak kosong. Posisi: sudut luar bawah (kanan pada recto, kiri pada verso), di dalam margin, `offsetMm` dari tepi trim bawah (bawaan 8 mm [ASUMSI]); font sans 9 pt, hitam.
- Pengaturan dokumen `meta.pageNumbers: { enabled: boolean, fontSizePt, offsetMm }` (aditif, bawaan aktif); migrasi bila skema berubah.
- Kartu Halaman di Inspector: gaya penomoran, mulai dari, sembunyikan di halaman pertama bagian.
- Nomor tidak bisa dipilih atau dipindah dan tidak mengubah daftar elemen.
**Kriteria penerimaan:**
- `pagenumber.layout.test.ts`: halaman recto menaruh nomor di kanan, verso di kiri; posisi dalam margin dan `offsetMm` dari trim bawah (±0,01 mm); `style: 'none'` tidak menghasilkan primitif; label romawi untuk front matter.
- `pagenumber.parity.test.ts`: posisi teks nomor di PDF berbeda ≤ 0,5 mm dari primitif `layout`.
- Menambah atau menghapus halaman memperbarui label semua halaman setelahnya pada `layout` berikutnya tanpa aksi lain (tes).
- Dokumen tidak memuat elemen nomor (`toEqual` dokumen sebelum dan sesudah render); hit test tidak mengenai nomor.
- Playwright: tambah dua halaman, ubah gaya front matter ke romawi; nomor di kanvas sesuai; PDF memuat label yang sama.
- Semua tes diawali `describe('F4-2 …')`; `pnpm check` hijau.
**Di luar cakupan:** daftar isi, kepala halaman.
**Bukti:** keluaran tes dan tangkapan layar recto dan verso.
