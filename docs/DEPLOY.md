# Panduan Deployment Studio Hybrid

Studio Hybrid adalah aplikasi web statis (SPA) yang dapat di-deploy ke penyedia hosting statis mana pun.

## Prasyarat
- Node.js 20+
- pnpm 8+

## Langkah Build
1. Jalankan `pnpm install` di root repositori.
2. Bangun paket core: `pnpm --filter @studio-hybrid/core build`.
3. Bangun aplikasi web: `pnpm --filter @studio-hybrid/web build`.
   - Gunakan variabel lingkungan `VITE_BASE` jika aplikasi tidak berada di root domain (misal: `VITE_BASE=/studio/ pnpm build`).
4. Hasil build akan berada di `apps/web/dist`.

## Pengaturan Hosting

### 1. Vercel / Netlify
Unggah folder `apps/web/dist`. Aplikasi sudah menyertakan berkas `_headers` dan `_redirects` untuk konfigurasi otomatis:
- **SPA Routing**: Mengarahkan semua jalur ke `index.html`.
- **Keamanan**: CSP ketat, pencegahan sniffing tipe konten, dan kebijakan referrer.

### 2. Cloudflare Pages
1. Hubungkan repositori GitHub.
2. Build command: `pnpm build`.
3. Build output directory: `apps/web/dist`.
4. Berkas `_headers` dan `_redirects` akan diproses otomatis oleh Cloudflare.

### 3. Nginx / Apache
Pastikan server dikonfigurasi untuk melayani `index.html` untuk semua permintaan yang tidak ditemukan (SPA fallback).

**Contoh Nginx:**
```nginx
location / {
    try_files $uri $uri/ /index.html;
}
```

## Kebijakan Privasi & Keamanan
Studio Hybrid dirancang dengan prinsip **Local-First**:
- **Tanpa Server Data**: Semua proyek disimpan di IndexedDB peramban Anda.
- **Tanpa Panggilan Keluar**: Aplikasi tidak melakukan panggilan ke API eksternal (kecuali untuk memuat aset statis seperti font saat build atau aset lokal).
- **CSP Ketat**: Kebijakan Keamanan Konten (CSP) mencegah skrip jahat dan memastikan data tidak dikirim ke domain luar.
- **Audit**: Keamanan ini diverifikasi oleh pengujian otomatis `no-external-requests.spec.ts`.
