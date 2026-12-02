Saya mulai dari klon bersih dan menjalankan gerbang utama. Setelah itu saya periksa kartu satu per satu terhadap kode.

Hasilnya jauh lebih baik dari pemeriksaan sebelumnya, tetapi `status.json` menandai semua 52 kartu "selesai" padahal sekitar 13 kartu masih bercelah. Saya memeriksa commit `2fb7f9b` dari klon bersih. Playwright tidak bisa saya jalankan karena tidak ada browser di lingkungan saya, jadi 17 spesifikasi e2e dan tampilan visual belum saya verifikasi.

## Gerbang utama

| Pemeriksaan                       | Hasil                                                                                       |
| :-------------------------------- | :------------------------------------------------------------------------------------------ |
| `pnpm install --frozen-lockfile`  | Berhasil                                                                                    |
| `lint`                            | Lulus (0 galat, 7 peringatan `any`)                                                         |
| `typecheck`                       | **Lulus** (sebelumnya gagal)                                                                |
| `test`                            | **522 tes lulus di 121 berkas**                                                             |
| `depcheck` dan dependency-cruiser | Lulus (456 modul tanpa pelanggaran)                                                         |
| `build`                           | Berhasil; JS awal jauh di bawah anggaran, dan pustaka PDF serta ZIP tidak ada di chunk awal |

## Angka akseptasi yang saya uji langsung dari kode

Semuanya cocok dengan kartu:

- **Punggung buku:** 100 halaman putih 5,72008 mm, krem 6,35 mm, 20 halaman 1,524 mm.
- **Sampul 6×9 dengan 100 halaman:** 316,87 × 234,95 mm.
- **Gutter:** 9,5 / 12,7 / 15,9 / 19,1 / 22,2 mm pada batas-batas rentang.
- **Batch progresif 20 halaman:** 7 mudah, 8 sedang, 5 sulit. Seed unik dan deterministik.
- **Sudoku:** petunjuk 36 / 30 / 24.
- **Biaya dan royalti:** biaya cetak 2,20; royalti 2,594.
- **Slug:** `buku-labirin-mars-1-edisi`.
- **Penomoran:** `i, ii, 1…8, 9, 10`.
- **`hashDocument`:** 64 karakter.

## Kartu yang terbukti

Tes bernama ada dan lulus, serta angka cocok:

- F1-1 sampai F1-6
- F2-1 sampai F2-5, F2-10, F2-11
- F3-A2, A4 (menurut uji manual Anda), A5, A6
- F3-B3, B4, B6
- F4-1, F4-2, F4-3, F4-4, F4-5, F4-6, F4-7, F4-10, F4-11

Catatan: tes F1 belum memakai ID kartu di judul `describe`. Itu wajar karena aturannya baru.

## Kartu bercelah

Statusnya perlu diubah ke `sebagian`:

| Kartu                  | Bukti dari kode                                                                                                                                                                                             | Celah                                                                           |
| :--------------------- | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------ |
| **F3-R3**              | `UnsupportedPrimitiveError` tidak ada; `as unknown as` masih 3 kali di `registry.ts`; tes layout Word Search, Sudoku, dan Worksheet tidak ada; `repo-hygiene.test.ts` tidak ada                             | Hanya perbaikan typecheck yang selesai                                          |
| **Berkas sisa**        | `bun.lock`, `vite.config.ts.timestamp-*.mjs`, `docs/legacy-src/mazeGenerator.js` dan `.d.ts` masih ter-commit                                                                                               | Bagian dari R3/R1                                                               |
| **F2-9**               | Tidak ada aksi store `regeneratePuzzle`, `toggleSolution`, atau `addPuzzle`. Seed baru dihitung langsung di `FloatingToolbar.tsx` (sekitar baris 645)                                                       | Logika di komponen UI, tanpa tes aksi                                           |
| **F2-7**               | Hanya `layout.maze.test.ts`                                                                                                                                                                                 | Tiga jenis puzzle lain belum teruji                                             |
| **F2-8**               | PDF kini menggambar teks, rect, garis, path, ellipse, dan gambar (kemajuan nyata), tetapi tes `pdf.vector.test.ts` dan `parity.puzzle.test.ts` tidak ada, dan primitif tak dikenal masih dilewati diam-diam | Bukti vektor dan paritas puzzle belum eksplisit                                 |
| **F4-9**               | Fungsi `deriveSections` dan `computeSpreads` serta tesnya ada, tetapi **tidak ada tab Struktur di panel kiri**, dan keduanya tidak diekspor lewat `book/index.ts`                                           | UI belum dibuat                                                                 |
| **F4-8**               | Dialog dan `estimate.test.ts` ada                                                                                                                                                                           | Tes dialog (`toolkit.test.tsx`) tidak ada                                       |
| **F3-B1, F3-B5**       | Tes komponen dan geometri ada                                                                                                                                                                               | `toolbar.spec.ts` dan `group.spec.ts` (e2e) tidak ada                           |
| **F3-B2**              | `inspector.schema` dan `inspector.hierarchy` ada                                                                                                                                                            | `inspector.sync.test.tsx` tidak ada                                             |
| **F3-B7**              | Tes Shape, validasi, aset, cadangan, dan DPI ada (dpi bernama `image.dpi.test.ts`)                                                                                                                          | `image.history` dan `image.missing` tidak ada                                   |
| **F0-4**               | Tidak ada `scripts/acceptance.mjs`. Skrip `acceptance` di `package.json` hanya menjalankan beberapa tes dan e2e                                                                                             | Pemeriksa kartu otomatis belum ada, jadi `status.json` tidak diverifikasi mesin |
| **F1-7, F3-A1, F4-12** | Berkas e2e ada, tetapi saya tidak bisa menjalankannya                                                                                                                                                       | Perlu bukti dari Anda                                                           |
| **F2-6, F3-R1, F3-R2** | Kartu `F2-6a`, `F3-R1`, `F3-R2` tidak ada di `docs/tasks`, dan kartu `F2-6` yang lama masih ada. ADR-0011 (pnpm) tidak ada                                                                                  | Sinkronkan dokumen                                                              |

## Temuan lain

- `status.json` berisi 52 kartu bernilai "selesai". Ini yang paling perlu dikoreksi, karena melanggar janji "tidak ada klaim palsu".
- `check-bundle.mjs` hanya mengukur satu berkas (`index-*.js`, 9 KB gzip). Total JS awal sebenarnya sekitar 238 KB gzip (`main` ditambah `vendor`). Masih di bawah anggaran 500 KB, tetapi tes mengukur yang salah.
- Kode align dan distribute (`geometry/align.ts`, `store.align.test.ts`) ada di repo, padahal fitur itu ditunda sampai V2 matang. Tidak berbahaya, tetapi menambah beban pemeliharaan.
- Kunci i18n `share: 'Bagikan'` masih ada tanpa dipakai.
- Skrip `build` di root masih memakai `npm --prefix`, meski `check` sudah memakai pnpm.
- CI punya job `check` dan `e2e`, tetapi tidak ada job `acceptance`. Saya tidak bisa melihat hasil run-nya.

## Langkah berikutnya

1. Jalankan `pnpm e2e` lokal dan kirim hasilnya. Itu menutup 17 spesifikasi yang belum bisa saya periksa.
2. Ubah `status.json`: tandai ke `sebagian` kartu di tabel di atas.
3. Hapus berkas sisa dan salin kartu `F2-6a`, `F3-R1`, `F3-R2`.
4. Tutup celah yang tersisa. Saya bisa menuliskan satu kartu penutup dengan daftar di atas sebagai butir yang bisa diuji: tiga tes layout puzzle, aksi store puzzle, tes vektor PDF, galat primitif tak dikenal, tab Struktur, tes dialog Toolkit, tes riwayat gambar, serta skrip `acceptance` yang sebenarnya.
