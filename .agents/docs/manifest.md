# Project Manifest: Kala - Secure Couple's PWA

Dokumen ini menguraikan daftar tugas komprehensif untuk implementasi aplikasi web progresif (PWA) "Kala", mencakup fase setup, pengembangan backend, pengembangan frontend, hingga deployment.

## I. Project Setup & Infrastructure

### 1.1. Repository & Lingkungan Pengembangan
- [x] Inisialisasi Git repository (monorepo lokal Next.js + Supabase).
- [x] Konfigurasi `.gitignore` yang sesuai (mengabaikan build, cache, pwa generated scripts, env).
- [x] Instalasi Node.js dan NPM.
- [x] Konfigurasi editor/IDE (ESLint Next.js core web vitals).

### 1.2. Supabase Project Setup
- [ ] Buat proyek baru di Supabase. *(Menunggu akun pengguna)*
- [ ] Catat API URL dan `anon` key ke `.env.local`. *(Menunggu akun pengguna)*
- [x] Konfigurasi pengaturan autentikasi awal & trigger otomatis akun.
- [x] Aktifkan dan konfigurasi Supabase Realtime publication.

### 1.3. Vercel Project Setup
- [ ] Buat proyek baru di Vercel dan hubungkan dengan Git repository frontend.
- [ ] Konfigurasi variabel lingkungan Vercel (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`).
- [ ] Atur domain kustom (jika ada).

### 1.4. Next.js Project Setup
- [x] Inisialisasi proyek Next.js baru dengan TypeScript.
- [x] Instalasi dependensi: `react`, `react-dom`, `next`, `@supabase/supabase-js`, `@supabase/ssr`, `@ducanh2912/next-pwa`, `lucide-react`, `clsx`, `tailwind-merge`, `canvas-confetti`.
- [x] Konfigurasi `next.config.js` untuk PWA (Service Worker, manifest.json, offline fallback).
- [x] Konfigurasi `tailwind.config.ts`, `globals.css`, dan `variables.css` untuk styling minimalis intimate.

## II. Backend Development (Supabase)

### 2.1. Desain Skema Database (PostgreSQL)
- [x] Tabel `profiles`:
    - [x] `id` (UUID, FK ke `auth.users.id`)
    - [x] `username` (teks unik)
    - [x] `partner_id` (UUID, FK ke `profiles.id`, nullable)
    - [x] `passcode_hash` (teks, untuk 6-digit passcode)
    - [x] `text_key_hash` (teks, untuk kunci teks)
    - [x] `invite_code` (teks unik, untuk pairing awal)
    - [x] `created_at`
    - [x] `updated_at`
- [x] Tabel `couples`:
    - [x] `id` (UUID, primary key)
    - [x] `user1_id` (UUID, FK ke `profiles.id`)
    - [x] `user2_id` (UUID, FK ke `profiles.id`)
    - [x] `created_at`
    - [x] `updated_at`
    - [x] `active_cooldown_session_id` (UUID, FK ke `cool_down_sessions.id`, nullable)
- [x] Tabel `vault_items`:
    - [x] `id` (UUID, primary key)
    - [x] `couple_id` (UUID, FK ke `couples.id`)
    - [x] `uploader_id` (UUID, FK ke `profiles.id`)
    - [x] `file_path` (teks, path di Supabase Storage)
    - [x] `file_type` (teks, 'image'/'video')
    - [x] `caption` (teks, nullable)
    - [x] `is_hidden` (boolean, default false)
    - [x] `created_at`
- [x] Tabel `vault_folders`:
    - [x] `id` (UUID, primary key)
    - [x] `couple_id` (UUID, FK ke `couples.id`)
    - [x] `name` (teks)
    - [x] `is_hidden` (boolean, default false)
    - [x] `created_at`
- [x] Tabel `mood_entries`:
    - [x] `id` (UUID, primary key)
    - [x] `user_id` (UUID, FK ke `profiles.id`)
    - [x] `value` (integer, 1-5 misalnya)
    - [x] `note` (teks, nullable)
    - [x] `created_at` (tanggal unik per user per hari)
- [x] Tabel `love_tank_entries`:
    - [x] `id` (UUID, primary key)
    - [x] `user_id` (UUID, FK ke `profiles.id`)
    - [x] `value` (integer, 1-100)
    - [x] `note` (teks, nullable)
    - [x] `created_at` (tanggal unik per user per hari)
- [x] Tabel `cool_down_sessions`:
    - [x] `id` (UUID, primary key)
    - [x] `couple_id` (UUID, FK ke `couples.id`)
    - [x] `started_by_id` (UUID, FK ke `profiles.id`)
    - [x] `status` (enum: 'active', 'resolved', 'cancelled')
    - [x] `start_time`
    - [x] `end_time` (nullable)
    - [x] `initial_issue` (teks, nullable)
    - [x] `shared_notes` (teks, untuk ruang obrolan/teks bersama)
- [x] Tabel `reconciliation_logs`:
    - [x] `id` (UUID, primary key)
    - [x] `session_id` (UUID, FK ke `cool_down_sessions.id`)
    - [x] `couple_id` (UUID, FK ke `couples.id`)
    - [x] `agreement_text` (teks)
    - [x] `resolved_by_id` (UUID, FK ke `profiles.id`)
    - [x] `created_at`
- [x] Tabel `date_wheel_options`:
    - [x] `id` (UUID, primary key)
    - [x] `couple_id` (UUID, FK ke `couples.id`)
    - [x] `option_text` (teks)
    - [x] `is_active` (boolean, default true)
    - [x] `created_at`
- [x] Tabel `time_capsule_items`:
    - [x] `id` (UUID, primary key)
    - [x] `couple_id` (UUID, FK ke `couples.id`)
    - [x] `creator_id` (UUID, FK ke `profiles.id`)
    - [x] `title` (teks)
    - [x] `content` (teks)
    - [x] `reveal_date` (tanggal)
    - [x] `is_revealed` (boolean, default false)
    - [x] `created_at`
- [x] Tabel `bucket_list_items`:
    - [x] `id` (UUID, primary key)
    - [x] `couple_id` (UUID, FK ke `couples.id`)
    - [x] `creator_id` (UUID, FK ke `profiles.id`)
    - [x] `item_text` (teks)
    - [x] `is_completed` (boolean, default false)
    - [x] `completed_by_id` (UUID, FK ke `profiles.id`, nullable)
    - [x] `completed_at` (nullable)
    - [x] `created_at`

### 2.2. Supabase Auth & Keamanan (RLS)
- [x] Implementasi fungsi pendaftaran dan login pengguna.
- [x] Implementasi hashing untuk `passcode_hash` dan `text_key_hash` (SHA-256 via Web Crypto API).
- [x] Kebijakan Row Level Security (RLS) untuk semua tabel:
    - [x] `profiles`: Hanya pemilik atau partner yang dapat melihat/mengedit profil mereka.
    - [x] `couples`: Hanya anggota pasangan yang dapat melihat/mengedit.
    - [x] `vault_items`: Item `is_hidden=false` dapat dilihat berdua, `is_hidden=true` hanya oleh uploader.
    - [x] `vault_folders`: Terisolasi per couple dan hidden status.
    - [x] `mood_entries`: Akses per anggota pasangan.
    - [x] `love_tank_entries`: Akses per anggota pasangan.
    - [x] `cool_down_sessions`: Akses per anggota pasangan.
    - [x] `reconciliation_logs`: Hanya anggota pasangan yang dapat melihat.
    - [x] `date_wheel_options`: Hanya anggota pasangan yang dapat melihat/mengedit.
    - [x] `time_capsule_items`: Hanya anggota pasangan yang dapat melihat/mengedit.
    - [x] `bucket_list_items`: Hanya anggota pasangan yang dapat melihat/mengedit.
- [x] Trigger database untuk otomatis membuat `profile` setelah `auth.users` baru dibuat (`handle_new_user`).
- [x] Fungsi database untuk pairing pasangan menggunakan `invite_code` (`pair_with_partner`).

### 2.3. Supabase Storage
- [x] Script pembuatan bucket `public_vault` untuk foto/video yang dibagikan.
- [x] Script pembuatan bucket `hidden_vault` untuk foto/video pribadi.
- [x] Kebijakan RLS pada bucket `public_vault` dan `hidden_vault`.
- [x] Konfigurasi signed URLs untuk media vault tersembunyi.

### 2.4. Supabase Realtime
- [x] Aktifkan Realtime untuk tabel `mood_entries`, `love_tank_entries`, `cool_down_sessions`, dan `hug_requests`.
- [x] Konfigurasi channel Realtime berdasarkan `couple_id`.

## III. Frontend Development (Next.js)

### 3.1. Core UI/UX & Design System
- [x] Implementasi Tailwind CSS untuk styling.
- [x] Buat `manifest.json` untuk PWA (nama, ikon raster + svg, warna tema, standalone).
- [x] Buat komponen UI dasar (Button, Input, Modal, Card, Spinner, Toast).
- [x] Palet warna dan tipografi minimalis intim (`#6B46C1`, `#D4C9EC`, `#FF7B9C`).
- [x] Desain layout responsif untuk mobile dan desktop.

### 3.2. Authentication & Onboarding
- [x] Halaman Login/Pendaftaran (2 langkah pendaftaran).
- [x] Halaman `Setup Profile` & generate `invite_code`.
- [x] Halaman `Pairing Partner` untuk memasukkan atau membagikan `invite_code`.
- [x] Implementasi input 6-digit Passcode PIN pad dan Text Key.
- [x] Dukungan Mode Demo Lokal (tanpa setup eksternal).
- [x] Penanganan sesi pengguna dengan `supabase-js` client & AuthContext.

### 3.3. Private Vault Module
- [x] Halaman `Vault` dengan tab/toggle untuk `Public Folder` dan `Hidden Vault`.
- [x] Komponen `File Uploader` (foto/video) dengan pratinjau dan opsi `is_hidden`.
- [x] Tampilan galeri dengan thumbnail grid dan viewer fullscreen.
- [x] Fitur buat folder baru (`Create Folder`).
- [x] Implementasi akses aman untuk `Hidden Vault` (memerlukan Passcode/Text Key tambahan).

### 3.4. Unified Mood & Love Tank Meter Module
- [x] Komponen input `Mood` (5 emoji status perasaan).
- [x] Komponen input `Love Tank` (slider 1-100%).
- [x] Tampilan gabungan `Mood & Love Tank` harian kedua pasangan.
- [x] Grafik riwayat `Mood & Love Tank` 7 hari terakhir untuk melihat tren emosional.
- [x] Integrasi Realtime untuk pembaruan instan pada perangkat pasangan.

### 3.5. Emergency Hug Button Module
- [x] Tombol `Emergency Hug` yang jelas dan mudah diakses.
- [x] Logika untuk mengirim sinyal `hug_request` melalui Realtime.
- [x] Notifikasi visual / banner pelukan pada perangkat pasangan saat sinyal diterima.
- [x] Tombol respons "Peluk Balik" dengan efek selebrasi confetti.

### 3.6. Cool-Down Room & Reconciliation Log Module
- [x] Halaman `Cool-Down Room` yang dapat diakses oleh kedua pasangan.
- [x] Shared notes editor untuk menuliskan pikiran dan perasaan tanpa tekanan.
- [x] Fitur `Start/End Session`.
- [x] Halaman `Reconciliation Log` untuk melihat arsip kesepakatan yang dicatat.

### 3.7. Interactive Date Wheel Module
- [x] Halaman `Date Wheel` untuk mengelola opsi kencan.
- [x] Form untuk menambah dan menghapus opsi kencan.
- [x] UI roda berputar interaktif berbasis HTML5 Canvas API.
- [x] Tampilan modal hasil kencan yang terpilih secara acak.

### 3.8. Time Capsule & Bucket List Module
- [x] Halaman `Time Capsule`:
    - [x] Form untuk membuat entri (judul, pesan, tanggal pengungkapan).
    - [x] Tampilan entri terkunci dan terungkap.
- [x] Halaman `Bucket List`:
    - [x] Form untuk menambah impian bersama.
    - [x] Daftar item dengan checkbox `is_completed`.
    - [x] Filter item aktif dan selesai.

### 3.9. PWA Features
- [x] Konfigurasi `@ducanh2912/next-pwa` plugin.
- [x] Implementasi Service Worker caching dan halaman offline fallback (`/offline`).
- [x] Icon PWA lengkap (SVG, 192x192 PNG, 512x512 PNG).
- [x] Pengujian fungsionalitas offline.

## IV. Testing & Quality Assurance

### 4.1. Unit & Integrasi Testing
- [x] Unit tests untuk fungsi utilitas backend (hashing SHA-256, format tanggal Indo, timeAgo, tailwind class merge).
- [x] Mode mock lokal lengkap untuk uji interaktivitas frontend-backend tanpa Supabase.
- [ ] Pengujian RLS live setelah deployment ke Supabase production.

### 4.2. End-to-End Testing
- [ ] Pengujian alur pengguna lengkap pada browser ganda (pendaftaran, pairing, upload vault, interaksi real-time).
- [ ] Pengujian instalasi PWA di mobile (Android Chrome & iOS Safari).

### 4.3. Security & Performance
- [x] Zero ESLint warnings / errors (`npm run lint`).
- [x] Optimasi Next.js static page generation untuk semua 14 rute.

## V. Deployment & Monitoring

### 5.1. Deployment
- [ ] Deployment awal ke Vercel.
- [ ] Konfigurasi variabel lingkungan produksi di Vercel.
- [ ] Pastikan sertifikat SSL/HTTPS aktif.

### 5.2. Monitoring
- [ ] Konfigurasi logging Supabase untuk memantau aktivitas database dan autentikasi.
- [ ] Manfaatkan analitik Vercel untuk memantau performa frontend.
