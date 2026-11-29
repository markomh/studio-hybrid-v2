# ADR-0009: Kunci jawaban yang diturunkan (Derived Solutions)
**Status:** Diterima
**Konteks:** Di versi sebelumnya, solusi puzzle sering diduplikasi sebagai objek tersendiri dengan menyalin parameter dan seed. Ini menyebabkan inkonsistensi saat puzzle sumber diubah atau diacak ulang, serta melanggar prinsip Single Source of Truth (I-8).
**Keputusan:** 
1. `PuzzleElement` pada bagian solusi tidak menyalin `params` atau `seed`. Sebagai gantinya, memuat bidang referensi `mirrorOf: { pageId: string, elementId: string }`.
2. Mesin `layout` mengambil parameter dan seed langsung dari elemen puzzle sumber pada dokumen saat rendering, lalu memanggil fungsi tata letak puzzle dengan `showSolution = true` sesuai dimensi elemen target.
3. Jika puzzle sumber dihapus atau tidak ditemukan (`orphan`), `layout` tidak melempar galat dan menghasilkan penanda kosong; preflight mendeteksi dan melaporkan `solution_orphan`.
4. Aksi `generateSolutionsSection()` menyusun semua puzzle ber-`solutionKey` ke dalam halaman solusi dengan kisi 2×2 (maksimal 4 solusi per halaman) dengan `role: 'solutions'`.
5. Aksi ini bersifat idempoten (menimpa atau memperbarui bagian solusi yang sudah ada tanpa menggandakan halaman) dan seluruh perubahannya berada dalam satu entri Undo (`transaction`).
**Konsekuensi:** 
- Setiap perubahan pada puzzle sumber seketika tercermin pada halaman solusi tanpa aksi tambahan.
- Ukuran data dokumen tetap minimal dan bebas redundansi data.
