# Urutan pengerjaan dan status (versi final)

Status resmi ada di `docs/tasks/status.json` (hanya pemilik repo yang mengubahnya setelah verifikasi; lihat `docs/PROSEDUR-VERIFIKASI.md`). Tabel ini hanya urutannya.

## Tahap 0 — Bereskan dasar (sebelum fitur baru)
| # | Kartu | Isi |
| :-: | :--- | :--- |
| 1 | F3-R1 | Gerbang hijau: pnpm, CI, berkas sisa, token dan i18n |
| 2 | F3-R3 | Typecheck toolbar, PDF tidak diam, tes layout puzzle, tipe registry |
| 3 | F0-4 | Akseptasi otomatis per kartu |
| 4 | F3-R2 | Spesifikasi e2e yang tertinggal |

## Tahap 1 — Terasa seperti editor
| # | Kartu | Isi |
| :-: | :--- | :--- |
| 5 | F3-B1 | Toolbar dari kapabilitas (selesaikan) |
| 6 | F3-B2 | Inspector dari `propertySchema` |
| 7 | F3-B3 | Seleksi dan kotak pembatas |
| 8 | F3-B4 | Ubah ukuran dan rotasi |

## Tahap 2 — Puzzle sampai PDF
| # | Kartu | Isi |
| :-: | :--- | :--- |
| 9 | F2-6b | Lengkapi registry puzzle (sisa kriteria) |
| 10 | F2-7 | Layout puzzle (tes tiga jenis tertinggal sudah di R3) |
| 11 | F2-8 | Render vektor puzzle di SVG dan PDF |
| 12 | F2-9 | Aksi store puzzle |
| 13 | F2-10 | Kunci jawaban turunan (ADR-0009 dulu) |
| 14 | F2-11 | Preflight puzzle |

## Tahap 3 — Penyempurnaan editor
| # | Kartu | Isi |
| :-: | :--- | :--- |
| 15 | F3-B5 | Snapping dan grup (5A, 5B) |
| 16 | F3-B6 | Panel Elemen dari registry dan Bingkai |
| 17 | F3-B7 | Shape dan unggah gambar |
| 18 | F2-12 | Uji kebocoran dan e2e semua puzzle |

## Tahap 4 — Publishing
| # | Kartu | Isi |
| :-: | :--- | :--- |
| 19 | F4-1 | Aturan buku dan data KDP |
| 20 | F4-2 | Nomor halaman |
| 21 | F4-3 | Mesin preflight |
| 22 | F4-4 | Preflight di antarmuka |
| 23 | F4-5 | Dialog Ekspor (PDF dan ZIP) |
| 24 | F4-9 | Panel Struktur buku |
| 25 | F4-6 | Sampul (ADR-0012 dulu) |
| 26 | F4-7 | Batch Generator |
| 27 | F4-8 | KDP Toolkit |
| 28 | F4-10 | Daftar proyek |
| 29 | F4-11 | Siap deploy dan janji privasi |

## Tahap 5 — Akseptasi
| # | Kartu | Isi |
| :-: | :--- | :--- |
| 30 | F4-12 | Pengerasan dan akseptasi akhir |
| 31 | (manusia) | `docs/UAT.md`: dua buku nyata, data KDP diverifikasi |

## Gerbang antar tahap
Tahap berikutnya tidak dimulai sebelum: semua kartu tahap berstatus `selesai`, `pnpm check`, `pnpm e2e`, dan `pnpm acceptance` hijau di CI, dan uji manual tahap lulus.

## Catatan
- `F2-6-registry-puzzle.md` (lama) dihapus; gunakan `F2-6a` dan `F2-6b`.
- Tahap 1 sengaja sebelum generator puzzle ditautkan ke PDF, agar aplikasi terasa seperti editor lebih cepat.
- Setelah tahap 5: peta jalan di PRD bagian 10 (template halaman, panel Layer, align/distribute, Calendar/Tracker/Planner, Etsy/POD, akun, AI).
