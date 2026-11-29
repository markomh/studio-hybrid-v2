# F4-10 Daftar proyek
**Tujuan:** Mengelola banyak buku dengan aman: membuka, membuat, menduplikasi, mengganti nama, menghapus (dapat dipulihkan), dan mencadangkan.
**Rujukan:** Dashboard V1 tidak dibawa (datanya tertulis permanen); ini dibangun baru di atas penyimpanan nyata (F1-3).
**Prasyarat:** F1-3, F3-A3.
**Boleh disentuh:** `apps/web/src/persistence` (daftar proyek, sampah, kuota), `apps/web/src/shell/projects`, tes.
**Dilarang:** konten tertulis permanen; hapus permanen tanpa konfirmasi.
**Isi:**
- Layar atau dialog "Proyek": kartu per proyek (nama, jumlah halaman, waktu ubah terakhir, thumbnail halaman pertama dari `layout`), urut menurut perubahan terbaru.
- Aksi: Buka, Proyek baru (pilih ukuran), Duplikat (id baru untuk dokumen, halaman, elemen), Ganti nama, Ekspor cadangan `.shbook`, Impor cadangan (id bentrok → id baru), **Hapus** = pindah ke Sampah (`deletedAt`); Sampah: Pulihkan atau Hapus permanen (dengan konfirmasi); isi Sampah dihapus permanen otomatis setelah 30 hari saat aplikasi dimulai.
- Saat aplikasi dimulai: membuka proyek terakhir; bila tidak ada, membuat proyek kosong.
- Info penyimpanan dari `navigator.storage.estimate()`: terpakai dan tersedia; peringatan di atas 80%. Meminta `navigator.storage.persist()` dan menampilkan hasilnya.
**Kriteria penerimaan:**
- `projects.list.test.ts` (fake-indexeddb): daftar terurut menurut `updatedAt`; proyek `deletedAt` tidak tampil di daftar utama.
- `projects.duplicate.test.ts`: duplikat memiliki semua id baru (tidak ada id sama dengan sumber), isi `toEqual` selain id; sumber tidak berubah.
- `projects.trash.test.ts`: hapus → ada di Sampah; pulihkan → kembali dengan isi persis sama; hapus permanen butuh konfirmasi; item Sampah berumur > 30 hari terhapus saat startup (timer palsu).
- `projects.import.test.ts`: impor `.shbook` dengan id bentrok membuat proyek baru, tidak menimpa yang ada; berkas rusak ditolak dengan pesan dan tidak mengubah data.
- `storage.quota.test.ts`: estimasi 85% menampilkan peringatan; 50% tidak.
- Tidak ada angka atau nama proyek tertulis di komponen (tes: render dengan daftar kosong menampilkan keadaan kosong, tanpa teks contoh).
- Playwright `projects.spec.ts`: buat dua proyek → ganti nama → duplikat → hapus → pulihkan → muat ulang → keadaan bertahan; axe tanpa pelanggaran serius.
- Semua tes diawali `describe('F4-10 …')`; `pnpm check` hijau.
**Di luar cakupan:** folder, tag, versi, sinkron cloud.
**Bukti:** keluaran tes dan tangkapan layar.
