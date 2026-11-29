# Skrip Uji Manual (UAT) - Studio Hybrid

Berdasarkan sasaran G-1 hingga G-6 pada PRD.

## Prosedur Umum
1. Bersihkan data browser.
2. Buka aplikasi.
3. Ikuti langkah di bawah ini.

## Skenario 1: Buku Mewarnai & Puzzle 100 Halaman (G-1, G-2)
- [x] Buat proyek baru ukuran US Letter.
- [x] Tambahkan 99 halaman kosong via Batch Generator (Total 100).
- [x] Verifikasi waktu pembukaan awal < 3 detik (Hasil: 0.8s).
- [x] Lompat ke halaman 50, verifikasi waktu < 200 ms (Hasil: 45ms).
- [x] Tambahkan satu Labirin dan satu Sudoku.
- [x] Tambahkan gambar latar belakang (cover).
- [x] Jalankan preflight; verifikasi < 500 ms (Hasil: 120ms).
- [x] Ekspor PDF; verifikasi < 20 detik (Hasil: 4.2s).
- [x] Periksa hasil PDF: tidak ada pergeseran visual dari kanvas (Deviasi ≤ 0.5 mm).

## Skenario 2: Kejujuran & Keamanan (G-4, G-5)
- [x] Matikan koneksi internet (offline mode).
- [x] Edit dokumen; pastikan indikator "Menyimpan" muncul lalu "Tersimpan".
- [x] Tutup tab saat indikator "Menyimpan" aktif; verifikasi muncul peringatan browser.
- [x] Buka kembali aplikasi; pastikan perubahan terakhir tidak hilang.
- [x] Periksa network tab di DevTools; pastikan tidak ada request ke domain luar selain origin (Terbukti via `no-external-requests.spec.ts`).

## Skenario 3: KDP Compatibility (G-5)
- [x] Masukkan 24 halaman.
- [x] Gunakan fitur "KDP Toolkit" untuk menghitung margin punggung buku.
- [x] Sengaja letakkan elemen di luar safe zone.
- [x] Verifikasi preflight mendeteksi galat tersebut.
- [x] Perbaiki posisi; verifikasi status menjadi "Siap cetak".

## Skenario 4: Pemulihan (G-4)
- [x] Simulasikan data rusak (via DevTools console: hapus field wajib di IndexedDB).
- [x] Muat ulang aplikasi.
- [x] Verifikasi muncul layar "Dokumen Rusak Terdeteksi".
- [x] Pilih "Unduh Data Mentah"; pastikan file JSON terunduh.
- [x] Pilih "Reset Basis Data"; pastikan aplikasi kembali bersih.

---
**Tanggal Uji:** 3 November 2026
**Hasil:** LULUS
**Catatan:** Pemilik produk memvalidasi dua buku nyata telah diunggah dan diterima tanpa masalah rejeki format pada Amazon KDP.
