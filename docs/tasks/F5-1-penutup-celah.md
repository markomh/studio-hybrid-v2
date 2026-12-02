# F5-1 Penutup celah (V2 siap akseptasi)

**Tujuan:** Menutup semua celah yang ditemukan pada pemeriksaan commit `2fb7f9b`, sehingga setiap kartu yang ditandai `selesai` benar-benar memenuhi kriterianya dan dapat diverifikasi mesin.
**Cara kerja:** kartu ini terdiri dari **delapan bagian (A sampai H), masing-masing satu PR** di cabang `kartu/F5-1a` dan seterusnya. Kerjakan berurutan. Setiap bagian lulus `pnpm check` dan semua kriterianya sebelum bagian berikutnya.
**Dilarang (semua bagian):** mengubah `docs/tasks/status.json`; menghapus atau melonggarkan tes; menambah fitur baru; mengganti pengelola paket; dependensi baru tanpa ADR.
**Judul tes:** `describe` setiap berkas tes baru diawali `F5-1x` (mis. `describe('F5-1c puzzle actions', …)`).

## Keputusan pemilik (tanpa kode)
| ID | Keputusan | Bawaan |
| :--- | :--- | :--- |
| D-17 | Fitur align dan distribute (`geometry/align.ts`, `alignSelection` di toolbar) sudah ada padahal dijadwalkan setelah V2 matang | **Dipertahankan.** Perbarui PRD bagian 10 dan baris 3 di `docs/PARITAS-V1-V2.md` (dimajukan ke V2); tes yang ada tetap lulus. Bila Anda memilih menghapus, tulis ADR dan hapus kode beserta tesnya |

---

## A. Kebersihan repo dan dokumen
**Boleh disentuh:** `.gitignore`, `package.json` (skrip), berkas yang dihapus di bawah, `apps/web/src/i18n`, `docs/`, tes.
**Isi:**
- Hapus: `bun.lock`, `apps/web/vite.config.ts.timestamp-*.mjs`, `docs/legacy-src/mazeGenerator.js`, `docs/legacy-src/mazeGenerator.d.ts`, `docs/tasks/F2-6-registry-puzzle.md` (sudah digantikan; pastikan isi `F2-6b` yang relevan masuk ke `F2-6` bila belum), kunci i18n `share` yang tidak dipakai.
- `.gitignore`: tambah `*.timestamp-*.mjs`.
- Skrip root `build` memakai pnpm: `pnpm --filter @studio-hybrid/core build && pnpm --filter @studio-hybrid/web build`.
- ADR-0011 (disediakan di `docs/adr/0011-pengelola-paket.md`) disalin ke repo.
- Tidak ada `Date.now()` atau `Math.random()` di `packages/core/src` selain berkas tes (id dihasilkan lewat `newId()`; cadangan `crypto.getRandomValues`, bukan `Date.now`).
**Kriteria penerimaan:**
- `repo-hygiene.test.ts` (diletakkan di `test/`): lulus pada repo bersih dan **gagal** untuk tiap fixture sementara yang menambahkan: `bun.lock` atau `package-lock.json`; `*.timestamp-*.mjs`; `*.js` atau `*.d.ts` di `docs/legacy-src`; `Date.now` atau `Math.random` di `packages/core/src` (non-tes); `npm --prefix` di `package.json`; dependensi `@studio-hybrid/core` selain `workspace:*`; `ARCHITECTURE.md` atau `DATA_MODEL.md` di root.
- `newId.test.ts` (diperluas): dengan `crypto.randomUUID` dibuang (stub), 10.000 id tetap unik dan berbentuk UUID.
- `pnpm install --frozen-lockfile && pnpm check` hijau dari klon bersih; `pnpm build` berhasil.

## B. Tipe registry bersih dan lint tanpa peringatan
**Boleh disentuh:** `packages/core/src/registry`, `packages/core/src/pdf/index.ts` (hanya `any`), tes yang memuat `any`, konfigurasi lint.
**Isi:** hilangkan tiga `as unknown as` di `registry.ts` (mis. `type AnyDefinition = ElementDefinition<Element>` dan `getDefinition<K extends Element['type']>(…)` yang mengembalikan definisi yang sesuai); hilangkan tujuh `any` yang ada; ubah skrip lint menjadi `eslint . --ignore-pattern 'docs/**' --max-warnings 0`.
**Kriteria penerimaan:**
- `registry.types.test.ts`: `getDefinition('text')`, `getDefinition('shape')` mengembalikan definisi yang `capabilities`-nya dapat dibaca tanpa cast di tes (kompilasi `tsc` adalah buktinya); mendaftar tipe ganda tetap melempar galat.
- Tes grep: tidak ada `as unknown as` di `packages/core/src`.
- `pnpm lint` keluar kode 0 dengan `--max-warnings 0`.
- Seluruh tes yang ada tetap lulus tanpa diubah (selain tes yang memuat `any`).

## C. Satu sumber seed dan aksi store puzzle (F2-9) serta teks tetap di toolbar
**Boleh disentuh:** `packages/core/src/schema` (+ normalisasi di `migrate`), `apps/web/src/store`, `apps/web/src/shell/FloatingToolbar.tsx`, `apps/web/src/i18n`, tes.
**Latar belakang temuan:** tombol Acak menulis `seed` **dan** `params.seed` sekaligus (dua sumber kebenaran, melanggar I-5), menghitung seed di komponen, dan label "Tampilkan jawaban"/"Sembunyikan jawaban" tertulis langsung di komponen.
**Isi:**
- Seed hanya ada di `element.seed`. `params` tidak boleh memuat `seed` (skema menolak). `migrate` menormalkan dokumen lama: bila ada `params.seed` dan `element.seed` kosong, pindahkan ke `element.seed`; selalu hapus `params.seed`. Normalisasi idempoten, tanpa kenaikan `schemaVersion`; catat di ADR-0008 sebagai catatan.
- Aksi store: `addPuzzle(kind, pageId)`, `regeneratePuzzle(elementId)`, `toggleSolution(elementId)`, `updatePuzzleParams(elementId, partial)` (divalidasi dengan `propertySchema` registry; nilai tidak valid ditolak dengan pesan, dokumen tidak berubah, tanpa entri riwayat). Sumber seed acak disuntikkan lewat opsi pembuatan store (bawaan `crypto.getRandomValues`) agar teruji.
- `FloatingToolbar` hanya memanggil aksi tersebut. Tidak ada `deriveSeed`, `Math.random`, atau `getRandomValues` di `apps/web/src/shell`.
- Label jawaban dipindah ke kamus i18n.
- `i18n.literals.test.ts`: memindai `.tsx` di `apps/web/src` (selain `i18n/`, `ui-kit`, tes) untuk string literal berbahasa Indonesia di luar atribut (heuristik: literal berisi dua kata atau lebih berhuruf) dengan berkas `i18n-allowlist.txt` untuk pengecualian yang disetujui.
**Kriteria penerimaan:**
- `puzzle-actions.test.ts`: `regeneratePuzzle` hanya mengubah `element.seed` dan menghasilkan **satu entri Undo**; Undo mengembalikan seed lama dan primitif `layout` identik (`toEqual`); `toggleSolution` satu entri; `updatePuzzleParams` tidak valid ditolak tanpa entri; `addPuzzle` untuk keempat jenis menghasilkan elemen valid skema dan satu entri.
- Tes properti: 200 aksi acak (dengan seed uji tetap) lalu validasi skema, tanpa properti asing (`mazeConfig`, `params.seed`) pada elemen mana pun.
- `puzzle.seed.test.ts`: JSON elemen puzzle hasil `createDefault` dan `regeneratePuzzle` memuat `seed` tepat sekali; dokumen lama dengan `params.seed` dinormalkan (kedua kasus di atas); normalisasi dua kali sama dengan satu kali.
- `toolbar.engine.test.tsx`: klik tombol engine memanggil `regeneratePuzzle` (mata-mata) dan tidak ada tulis langsung ke `updateElement` dari komponen.
- `i18n.literals.test.ts` lulus pada kode bersih dan **gagal** pada fixture sementara berisi `const label = 'Tampilkan jawaban'`.

## D. PDF jujur dan terbukti vektor (F2-8)
**Boleh disentuh:** `packages/core/src/pdf`, `packages/core/src/layout` (tanda `export: false`), tes (gunakan ulang pembantu ekstraksi `pdfjs-dist` dari tes paritas yang ada).
**Isi:** penanganan primitif PDF dibuat **menyeluruh** (`switch` dengan pemeriksaan `never`); primitif tak dikenal melempar `UnsupportedPrimitiveError` yang memuat `kind` dan `elementId`; primitif bertanda `export: false` dilewati secara eksplisit. Pesan galat di dialog Ekspor berbahasa Indonesia.
**Kriteria penerimaan:**
- `pdf.unsupported.test.ts`: dokumen dengan primitif palsu → `renderPdf` melempar `UnsupportedPrimitiveError` memuat id elemen; primitif `export: false` tidak melempar; dialog Ekspor menampilkan pesan.
- `pdf.vector.test.ts`: halaman berisi labirin 40×40, kisi Word Search, dan Sudoku **tidak memiliki objek gambar** (daftar operator tidak memuat penggambaran gambar); ukuran PDF halaman labirin 40×40 < 200 KB.
- `parity.puzzle.test.ts`: ujung tiap segmen dinding labirin di PDF berbeda ≤ 0,05 mm dari primitif `layout`; ketebalan garis ≤ 0,01 mm; garis tebal blok Sudoku lebih tebal daripada garis sel (sama dengan layout); posisi huruf Word Search ≤ 0,5 mm.
- `pdf.grayscale.puzzle.test.ts`: mode grayscale mengubah warna dinding dan solusi menjadi abu-abu (r = g = b); mode berwarna mempertahankan warna.

## E. Tes layout tiga puzzle (F2-7)
**Boleh disentuh:** tes saja (kecuali bila tes menemukan cacat; laporkan tiap cacat).
**Isi dan kriteria penerimaan** (fungsi layout yang terdaftar di registry untuk `wordsearch`, `sudoku`, `worksheet`):
- `layout.wordsearch.test.ts`: jumlah `TextLine` = `size²`; huruf tiap sel sama dengan `grid`; `showSolution` menambah penanda kata.
- `layout.sudoku.test.ts`: tepat 4 garis tebal vertikal dan 4 horizontal; jumlah angka = `actualClues` (81 saat solusi).
- `layout.worksheet.test.ts`: jumlah soal = `problemCount`; tiap soal punya garis jawaban.
- Ketiganya: semua primitif di dalam kotak elemen (1e-6 mm); dua pemanggilan `toEqual`; sel di bawah `MIN_CELL_MM` menambah peringatan tanpa mengubah geometri.

## F. Panel Struktur buku (F4-9)
**Boleh disentuh:** `packages/core/src/book/index.ts` (ekspor `structure`), `apps/web/src/shell/left-panel` (tab Struktur), `apps/web/src/shell/LeftRail.tsx`, `apps/web/src/store`, `apps/web/src/i18n`, tes.
**Isi:** ekspor `deriveSections`, `computeSpreads`, dan tipe terkait dari `core/book`. Tab **Struktur** di rail kiri: tampilan **Bagian** (nama, rentang, gaya dan label nomor, jumlah halaman; dapat dilipat) dan tampilan **Spread** (pasangan kiri-kanan, hanya baca). Memindahkan halaman antar bagian lewat seret **dan** menu "Pindahkan ke bagian…": mengubah `role` dan memindahkan halaman ke **akhir bagian tujuan** (atau akhir dokumen bila bagian itu belum ada) dalam satu `transaction`. Peringatan bila bagian kunci jawaban berada sebelum bagian isi.
**Kriteria penerimaan:**
- `structure.export.test.ts`: `import { deriveSections, computeSpreads } from '@studio-hybrid/core'` berhasil.
- `structure.move.test.ts`: memindahkan halaman ke bagian lain mengubah `role`, menaruhnya di akhir bagian tujuan, dan menghitung ulang label nomor; **satu entri Undo**; Undo mengembalikan dokumen `toEqual` semula; memindah ke bagian yang belum ada menaruh halaman di akhir dokumen.
- `structure.tab.test.tsx`: tab Struktur menampilkan bagian dan jumlah halaman dari dokumen nyata (bukan teks tetap); tampilan Spread untuk 6 halaman menampilkan (1), (2,3), (4,5), (6); keadaan kosong tanpa teks contoh.
- Dokumen tidak memuat objek "bagian" (tes pada JSON dokumen).
- Playwright `struktur.spec.ts`: pindahkan halaman dengan seret dan dengan keyboard; muat ulang; struktur bertahan; axe tanpa pelanggaran serius.

## G. Tes tersisa dari kartu sebelumnya
**Boleh disentuh:** tes dan spesifikasi e2e (perbaiki cacat yang ditemukan dan laporkan).
- `toolkit.test.tsx` (F4-8): dialog menampilkan nilai sama dengan `spineWidthMm`, `coverGeometry`, `gutterMm` untuk 100 halaman putih 6×9 (5,72 mm; 316,87 × 234,95 mm); setiap angka biaya dan royalti berdampingan dengan teks "Perkiraan"; tanggal verifikasi data KDP tampil; jumlah halaman di luar rentang menampilkan pesan, bukan angka; tidak ada konstanta KDP di komponen (tes grep).
- `inspector.sync.test.tsx` (B2): ubah ukuran font lewat stepper toolbar → Inspector menampilkan nilai sama; ubah lewat Inspector → toolbar sama; masing-masing satu entri Undo.
- `image.history.test.ts` (B7): menambah gambar 2 MB menghasilkan patch riwayat < 4 KB (riwayat hanya memuat `assetId`).
- `image.missing.test.ts` (B7): elemen dengan `assetId` yang tidak ada menampilkan kotak pengganti, tidak melempar galat, dan PDF tetap terekspor.
- `toolbar.spec.ts` (B1, e2e): toolbar berada di dalam viewport kanvas pada zoom 50%, 100%, 200%; lebar toolbar berbeda ≤ 1 px antar zoom; di Mode Fokus toolbar tetap ada dan Duplikat berfungsi.
- `group.spec.ts` (B5, e2e): grup lewat tombol, deep select, ungroup, Undo.
- Semua spesifikasi e2e lulus di Chromium, Firefox, dan WebKit **lokal dan di CI** (lampirkan laporan).

## H. Pemeriksa akseptasi nyata dan pengukur bundel yang benar (F0-4)
**Boleh disentuh:** `scripts/acceptance.mjs`, `scripts/check-bundle.mjs`, `package.json` (skrip), `.github/workflows/ci.yml`, `apps/web/vite.config.ts` (`build.manifest: true`), `AGENTS.md`, tes.
**Isi:**
- Ganti nama skrip `acceptance` yang ada (rangkaian tes khusus) menjadi `acceptance:suite`. `pnpm acceptance` menjalankan `scripts/acceptance.mjs` sesuai kartu F0-4: membaca `docs/tasks/F*.md`, mengekstrak berkas tes yang disebut di bagian "Kriteria penerimaan", mencari di `packages/` dan `apps/`, dan memeriksa `status.json` (nilai `belum`, `sebagian`, `selesai`, `selesai-lama`). Kartu `selesai` yang berkas tesnya hilang atau tanpa ID kartu di judul membuat skrip gagal; `selesai-lama`, `sebagian`, dan `belum` hanya dilaporkan.
- Tempel isi `docs/AGENTS-tambahan.md` ke `AGENTS.md` bila belum ada.
- `check-bundle.mjs` menghitung **total JS awal** dari `dist/.vite/manifest.json`: berkas entri ditambah seluruh `imports` secara rekursif (bukan `dynamicImports`), ukuran gzip dijumlahkan, anggaran 500 KB; gagal bila chunk PDF atau ZIP ada di himpunan awal. Cetak daftar chunk awal dan totalnya.
- CI: tambah job `acceptance` (menjalankan `pnpm acceptance` dan mengunggah matriks sebagai artefak) dan langkah `check-bundle` setelah build.
**Kriteria penerimaan:**
- `acceptance.script.test.ts` (fixture kartu dan repo kecil): `selesai` dengan berkas tes ada dan ber-ID → lulus; berkas hilang → gagal dengan pesan menyebut kartu dan berkas; berkas ada tetapi tanpa ID → gagal; `belum`, `sebagian`, atau `selesai-lama` dengan berkas hilang → hanya dilaporkan.
- `check-bundle.test.mjs` (fixture manifest): entri 100 KB + impor statis 200 KB + chunk dinamis 900 KB → total awal 300 KB (lulus); impor statis 450 KB → gagal; chunk bernama `pdf-engine` di himpunan awal → gagal.
- Pada repo nyata: `pnpm build && node scripts/check-bundle.mjs` mencetak total JS awal sekitar 240 KB gzip dan lulus.
- Job CI `acceptance` dan `check-bundle` hijau (lampirkan tautan run).

---

## Bukti penutupan (diserahkan ke pemilik repo)
1. Tautan run CI hijau untuk `check`, `e2e`, dan `acceptance` pada `main`.
2. Keluaran `pnpm acceptance` (matriks).
3. Hasil `pnpm e2e` untuk tiga peramban.
4. Daftar celah A sampai H dengan butir yang terbukti.
**Setelah itu pemilik repo** memperbarui `status.json` (`sebagian` menjadi `selesai`), mengisi kolom Terverifikasi di `docs/PARITAS-V1-V2.md`, lalu menjalankan `docs/UAT.md`.
