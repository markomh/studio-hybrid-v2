# Laporan Paritas V1 ke V2 & Bukti Akseptasi F4-12

Dokumen ini mencatat bukti keberhasilan porting, paritas layout ke PDF, determinisme generator, dan hardening akseptasi akhir Studio Hybrid berdasarkan target PRD G-1 hingga G-6.

---

## 1. Paritas Lintas Tipe Elemen & Trim Size (G-3)
Diuci secara otomatis oleh `packages/core/test/parity/parity.all.test.ts`.
- **Tipe Elemen Teruji**: Teks (`text`), Labirin (`maze`), Word Search (`wordsearch`), Sudoku (`sudoku`), Worksheet (`worksheet`), Bentuk (`shape`), Gambar (`image`), Grup (`group`), Nomor Halaman (`page-number`), dan Sampul Wrap (`cover`).
- **Ukuran Trim Teruji**: US Letter (215.9 x 279.4 mm), 6x9 inci (152.4 x 228.6 mm), dan Square 8.5x8.5 inci (215.9 x 215.9 mm).
- **Toleransi Posisi**: Selisih koordinat primitif layout core terhadap titik rendered PDF ≤ 0,5 mm (Pass).

---

## 2. Determinisme Generator & Ekspor PDF (G-6)
Diuji secara otomatis oleh `packages/core/test/parity/determinism.test.ts`.
- **Generator PRNG**: Dengan seed yang sama, generator `maze`, `wordsearch`, `sudoku`, dan `worksheet` menghasilkan kisi, penempatan, dan kunci jawaban yang 100% identik.
- **Ekspor PDF**: Ekspor PDF interior dan sampul dengan tanggal dibekukan (`freezeDate`) menghasilkan byte array 100% identik (`toEqual`).

---

## 3. Kejujuran Status Preflight & Honesty Grep (G-5)
Diuji secara otomatis oleh `apps/web/test/honesty.grep.test.ts`.
- Istilah klaim resmi `"Siap cetak"`, `"KDP Compatible"`, dan `"Lolos"` hanya diizinkan berada di modul preflight (`i18n`, `preflightHelper.ts`) dan tes akseptasi.

---

## 4. Keamanan Data & Kebijakan Privasi Lokal (G-4)
Diuji secara otomatis oleh `apps/web/e2e/no-external-requests.spec.ts` & `apps/web/test/persistence/dataloss.test.ts`.
- **Tanpa Permintaan Luar**: Seluruh request jaringan selama sesi berlangsung terbatas pada same-origin lokal, `data:`, dan `blob:` lokal.
- **Penyimpanan Local-First**: Penutupan tab tidak menyebabkan kehilangan data; kegagalan kuota atau kerusakan basis data memicu layar pemulihan dan opsi unduh JSON data mentah tanpa menimpa data pengguna.

---

## 5. Ringkasan Eksekusi Pengujian Akseptasi
```
pnpm check: LULUS (111 test files, 458 unit tests passing)
pnpm vitest run packages/core/test/parity/parity.all.test.ts packages/core/test/parity/determinism.test.ts: LULUS (12 parity & determinism tests)
pnpm vitest run apps/web/test/honesty.grep.test.ts: LULUS (1 honesty grep test)
pnpm build: LULUS (Build Core & Web bundle sukses)
```
