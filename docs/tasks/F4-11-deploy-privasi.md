# F4-11 Siap deploy dan janji privasi
**Tujuan:** Hasil build dapat dipasang di hosting statis mana pun, dan klaim "data tidak meninggalkan perangkat" terbukti oleh tes.
**Catatan:** hosting dan domain di luar cakupan; kartu ini hanya menyiapkan artefak dan bukti.
**Prasyarat:** F4-5, F4-10.
**Boleh disentuh:** `apps/web/vite.config.ts`, `apps/web/public/_headers`, `apps/web/public/_redirects`, `.github/workflows/build-artifact.yml`, `scripts/check-bundle.mjs`, `docs/DEPLOY.md`, tes.
**Dilarang:** pustaka analitik, font atau skrip dari CDN, panggilan jaringan ke luar asal.
**Isi:**
- `VITE_BASE` untuk alamat dasar; `pnpm build` menghasilkan `apps/web/dist` yang berdiri sendiri.
- `_headers`: CSP `default-src 'self'; img-src 'self' blob: data:; style-src 'self' 'unsafe-inline'; script-src 'self'; font-src 'self'; connect-src 'self'; worker-src 'self' blob:; frame-ancestors 'none'`, plus `X-Content-Type-Options: nosniff` dan `Referrer-Policy: no-referrer`. `_redirects` untuk fallback SPA. `docs/DEPLOY.md` menjelaskan pemasangan di beberapa jenis hosting statis.
- Pemecahan kode: pustaka PDF, ZIP, dan halaman `ui-kit` dimuat dinamis; anggaran: JS awal ≤ 500 KB gzip [ASUMSI].
- Workflow CI yang membangun dan mengunggah artefak `dist` (tanpa langkah deploy).
- Versi aplikasi (dari `package.json`) tampil di menu Bantuan atau Utilitas.
**Kriteria penerimaan:**
- `check-bundle.mjs` membaca `dist` dan gagal bila JS awal gzip melebihi anggaran atau bila pustaka PDF dan ZIP ada di chunk awal; dijalankan di CI.
- Playwright `no-external-requests.spec.ts`: sepanjang sesi penuh (buat proyek, tambah teks dan puzzle, unggah gambar, ekspor PDF, muat ulang) **semua permintaan jaringan bersasal sama** dengan halaman (`request.url()` berasal dari origin yang sama atau `blob:`/`data:`); tes gagal bila ada satu permintaan keluar.
- Playwright pada hasil `pnpm preview`: halaman dimuat, tidak ada galat konsol, tidak ada pelanggaran CSP yang dilaporkan.
- `headers.test.ts`: berkas `_headers` memuat semua direktif CSP di atas dan tidak memuat `unsafe-eval`.
- Build dengan `VITE_BASE=/studio/` memuat aset dari jalur itu (tes membaca `dist/index.html`).
- CI mengunggah artefak `dist`; tautan run dilampirkan.
- Semua tes diawali `describe('F4-11 …')`; `pnpm check` hijau.
**Di luar cakupan:** pemasangan ke hosting nyata, domain, PWA dan mode luring.
**Bukti:** keluaran tes, tautan run CI, laporan ukuran bundel.
