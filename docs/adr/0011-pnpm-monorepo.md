# ADR-0011: pnpm sebagai Toolchain Monorepo

**Status:** Diterima
**Tanggal:** 2026-11-30

## Konteks

Repositori berupa monorepo dengan workspace `packages/*` dan `apps/*`. Perintah gerbang harus deterministik dan mengunci versi dependensi.

## Keputusan

Gunakan pnpm dan `pnpm-lock.yaml` sebagai pengelola paket dan runner workspace. Gunakan `corepack pnpm` untuk skrip gerbang agar versi pnpm konsisten. Jangan menambahkan lockfile paket lain.

## Konsekuensi

- Instalasi wajar memakai `pnpm install --frozen-lockfile`.
- `bun.lock`, `package-lock.json`, dan lockfile paket lain tidak boleh terlacak.
- Skrip root memakai pnpm sebagai satu-satunya jalur gerbang.
