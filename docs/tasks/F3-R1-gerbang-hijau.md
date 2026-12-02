# F3-R1 Gerbang hijau dan kebersihan repo

**Tujuan:** Menyediakan gerbang pembangunan yang higienis untuk perubahan fitur.

**Kriteria penerimaan:**

- `bun.lock` dan artefak timestamp Vite tidak terlacak.
- `pnpm check` hijau dari klon bersih.
- Build web berhasil.
- CI menjalankan lint, typecheck, test, depcheck, dan build.

**Bukti:** output `pnpm check`, build, dan run CI.
