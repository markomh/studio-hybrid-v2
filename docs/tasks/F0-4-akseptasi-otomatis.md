# F0-4 Akseptasi otomatis per kartu
**Tujuan:** "Kartu selesai" menjadi pernyataan yang bisa diperiksa mesin, bukan klaim agen.
**Prasyarat:** F3-R1 (gerbang hijau).
**Boleh disentuh:** `scripts/acceptance.mjs`, `package.json` (skrip `acceptance`), `.github/workflows/ci.yml`, `docs/tasks/status.json`, `AGENTS.md` (aturan judul tes), tes.
**Dilarang:** mengubah isi kartu; menandai kartu `selesai` di `status.json` tanpa bukti.
**Isi:**
- `docs/tasks/status.json`: `{ "F0-1": "selesai", "F2-7": "sebagian", ... }`. Nilai: `belum`, `sebagian`, `selesai`, `selesai-lama`. `selesai-lama` untuk kartu yang selesai sebelum aturan judul tes ada: berkas tes yang hilang atau tanpa ID kartu hanya **dilaporkan**, tidak menggagalkan.
- `scripts/acceptance.mjs`: membaca setiap `docs/tasks/F*.md`, mengambil bagian "Kriteria penerimaan", mengekstrak semua nama berkas bertanda kode yang berakhiran `.test.ts`, `.test.tsx`, atau `.spec.ts`; mencari berkas itu di `packages/` dan `apps/`; lalu mencetak matriks: kartu, status, berkas tes yang disebut, ada atau tidak.
- Aturan penamaan: judul `describe` tiap berkas tes kartu diawali ID kartu (mis. `describe('F2-7 layout puzzle', ...)`). Skrip memeriksa bahwa berkas yang disebut kartu memuat ID kartu itu.
- `pnpm acceptance` gagal (exit ≠ 0) bila ada kartu berstatus `selesai` yang berkas tesnya tidak ada atau tidak memuat ID kartu. Kartu berstatus `belum`, `sebagian`, atau `selesai-lama` hanya dilaporkan.
- Tambahkan job `acceptance` di CI; unggah matriks sebagai artefak.
- Tambahkan ke `AGENTS.md`: "Laporan agen wajib menyertakan checklist kriteria dengan bukti. Judul `describe` diawali ID kartu. Agen tidak boleh mengubah `status.json`; hanya pemilik repo."
**Kriteria penerimaan:**
- `acceptance.script.test.ts` (Vitest, fixture kartu dan repo kecil): kartu `selesai` dengan berkas tes ada dan ber-ID → lulus; berkas hilang → gagal dengan pesan yang menyebut kartu dan berkas; berkas ada tetapi tanpa ID kartu → gagal; kartu `belum` atau `selesai-lama` dengan berkas hilang → hanya dilaporkan.
- Menjalankan `pnpm acceptance` pada repo nyata mencetak matriks untuk seluruh kartu F0 sampai F4 tanpa galat parsing.
- Job CI `acceptance` hijau pada repo nyata dengan `status.json` awal yang hanya menandai kartu yang terbukti (lampirkan tautan run).
- `pnpm check` hijau.
**Di luar cakupan:** menjalankan tes e2e dari skrip.
**Bukti:** keluaran `pnpm acceptance` dan tautan run CI.
