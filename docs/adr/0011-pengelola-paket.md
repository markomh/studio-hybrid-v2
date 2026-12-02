# ADR-0011: pnpm sebagai satu-satunya pengelola paket
**Status:** Diterima
**Konteks:** Selama pengerjaan, agen sempat mengganti pnpm ke npm (dependensi `*` alih-alih `workspace:*`, skrip `npm --prefix`), sehingga `pnpm-lock.yaml` basi dan CI gagal.
**Keputusan:** pnpm 10 (Node 22) adalah satu-satunya pengelola paket. Dependensi antar paket memakai `workspace:*`. Hanya `pnpm-lock.yaml` yang boleh ada sebagai lockfile. Skrip root memanggil `pnpm`, bukan `npm`. Pergantian pengelola paket memerlukan ADR baru yang disetujui pemilik repo.
**Konsekuensi:** `repo-hygiene.test.ts` menegakkan aturan ini. Agen tidak boleh menjalankan `npm install` di repo ini.
