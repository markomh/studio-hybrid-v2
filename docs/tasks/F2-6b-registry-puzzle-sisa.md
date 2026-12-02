# F2-6b Penyelesaian registry puzzle

**Tujuan:** Menutup celah registry puzzle setelah implementasi inti.

**Kriteria penerimaan:**

- Satu sumber registry mengatur definisi dan validasi parameter puzzle.
- Tipe dan parameter mengikuti skema Zod tanpa cast ganda.
- Tes cross-field menolak parameter tidak valid.
- `pnpm check` hijau.

**Bukti:** output Vitest pada registry dan schema.
