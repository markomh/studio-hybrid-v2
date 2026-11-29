# F4-4 Preflight di antarmuka
**Tujuan:** Pengguna melihat kesiapan cetak yang nyata, menuju ke tiap masalah, dan memperbaiki yang bisa diperbaiki.
**Prasyarat:** F4-3, B2, F3-A4.
**Boleh disentuh:** `apps/web/src/shell/footer`, `apps/web/src/shell/inspector` (kartu "Kesiapan cetak"), `apps/web/src/store` (status preflight di slice `ui`), `apps/web/src/i18n`, tes.
**Dilarang:** menampilkan "Siap cetak" tanpa hasil preflight untuk **versi dokumen saat ini**; mengubah dokumen di luar aksi store.
**Isi:**
- Status di footer: "Belum diperiksa" | "Memeriksa…" | "N galat, M peringatan" | "Siap cetak (diperiksa HH:mm)" | "Perlu diperiksa ulang" (hasil lama, `docHash` berbeda). Klik membuka kartu Kesiapan cetak di Inspector.
- Preflight otomatis dijalankan 1 detik setelah perubahan berhenti (debounce) dan atas permintaan ("Periksa sekarang").
- Kartu Kesiapan cetak: ringkasan, daftar masalah dikelompokkan per halaman, tingkat galat lebih dulu; klik masalah → pindah ke halaman dan memilih elemen; tombol "Perbaiki" untuk masalah yang punya `fix` (`moveIntoSafeZone`: geser elemen ke dalam margin terdekat; `removeElement`). Setiap perbaikan satu entri Undo dan memicu pemeriksaan ulang.
- Thumbnail halaman bermasalah di panel Halaman diberi penanda (ikon dan `aria-label`).
- Pesan memakai bahasa tindakan: "Teks ini terlalu dekat ke tepi. Geser 3 mm ke dalam." bukan istilah teknis.
**Kriteria penerimaan:**
- `preflight.status.test.tsx`: tiap keadaan menampilkan teks yang benar; **"Siap cetak" hanya bila `errors = 0` dan `docHash` hasil = hash dokumen saat ini**; setelah dokumen berubah satu elemen, status berubah menjadi "Perlu diperiksa ulang" sampai pemeriksaan ulang selesai.
- `preflight.fix.test.ts`: `moveIntoSafeZone` menempatkan elemen sepenuhnya di dalam margin (±0,01 mm) dengan satu entri Undo; Undo mengembalikan posisi semula; `removeElement` satu entri Undo.
- Klik masalah memilih elemen yang tepat dan menampilkan halamannya (tes komponen).
- Debounce: sepuluh perubahan beruntun dalam 500 ms memicu **satu** pemeriksaan (tes dengan timer palsu).
- Tidak ada teks "Lolos Preflight" atau "Siap cetak" di kode selain komponen status ini (tes grep).
- Playwright `preflight.spec.ts`: dokumen dengan teks placeholder → footer menampilkan galat → klik → perbaiki (hapus placeholder) → status berubah ke "Siap cetak" → ubah halaman → kembali "Perlu diperiksa ulang"; axe tanpa pelanggaran serius.
- Semua tes diawali `describe('F4-4 …')`; `pnpm check` hijau.
**Di luar cakupan:** ekspor (F4-5), perbaikan otomatis massal.
**Bukti:** keluaran tes dan tangkapan layar tiap keadaan status.
