```markdown
# Project Manifest: Kala - Secure Couple's PWA

Dokumen ini menguraikan daftar tugas komprehensif untuk implementasi aplikasi web progresif (PWA) "Kala", mencakup fase setup, pengembangan backend, pengembangan frontend, hingga deployment.

## I. Project Setup & Infrastructure

### 1.1. Repository & Lingkungan Pengembangan
- [ ] Inisialisasi Git repository (misalnya, monorepo jika diperlukan, atau dua repo terpisah untuk frontend/backend jika tidak menggunakan Supabase Edge Functions secara ekstensif).
- [ ] Konfigurasi `.gitignore` yang sesuai.
- [ ] Instalasi Node.js dan Yarn/NPM.
- [ ] Konfigurasi editor/IDE (ESLint, Prettier).

### 1.2. Supabase Project Setup
- [ ] Buat proyek baru di Supabase.
- [ ] Catat API URL dan `anon` key.
- [ ] Konfigurasi pengaturan autentikasi awal (misalnya, nonaktifkan pendaftaran email/password jika hanya menggunakan metode kustom, atau aktifkan untuk pendaftaran awal).
- [ ] Aktifkan dan konfigurasi Supabase Realtime.

### 1.3. Vercel Project Setup
- [ ] Buat proyek baru di Vercel dan hubungkan dengan Git repository frontend.
- [ ] Konfigurasi variabel lingkungan Vercel (misalnya, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`).
- [ ] Atur domain kustom (jika ada).

### 1.4. Next.js Project Setup
- [ ] Inisialisasi proyek Next.js baru dengan TypeScript.
- [ ] Instalasi dependensi: `react`, `react-dom`, `next`, `supabase-js`, `next-pwa` (untuk PWA).
- [ ] Konfigurasi `next.config.js` untuk PWA (Service Worker, manifest.json).
- [ ] Konfigurasi `tailwind.config.js` dan `globals.css` untuk styling minimalis.

## II. Backend Development (Supabase)

### 2.1. Desain Skema Database (PostgreSQL)
- [ ] Tabel `profiles`:
    - [ ] `id` (UUID, FK ke `auth.users.id`)
    - [ ] `username` (teks unik)
    - [ ] `partner_id` (UUID, FK ke `profiles.id`, nullable)
    - [ ] `passcode_hash` (teks, untuk 6-digit passcode)
    - [ ] `text_key_hash` (teks, untuk kunci teks)
    - [ ] `invite_code` (teks unik, untuk pairing awal)
    - [ ] `created_at`
    - [ ] `updated_at`
- [ ] Tabel `couples`:
    - [ ] `id` (UUID, primary key)
    - [ ] `user1_id` (UUID, FK ke `profiles.id`)
    - [ ] `user2_id` (UUID, FK ke `profiles.id`)
    - [ ] `created_at`
    - [ ] `updated_at`
    - [ ] `active_cooldown_session_id` (UUID, FK ke `cool_down_sessions.id`, nullable)
- [ ] Tabel `vault_items`:
    - [ ] `id` (UUID, primary key)
    - [ ] `couple_id` (UUID, FK ke `couples.id`)
    - [ ] `uploader_id` (UUID, FK ke `profiles.id`)
    - [ ] `file_path` (teks, path di Supabase Storage)
    - [ ] `file_type` (teks, 'image'/'video')
    - [ ] `caption` (teks, nullable)
    - [ ] `is_hidden` (boolean, default false)
    - [ ] `created_at`
- [ ] Tabel `vault_folders`:
    - [ ] `id` (UUID, primary key)
    - [ ] `couple_id` (UUID, FK ke `couples.id`)
    - [ ] `name` (teks)
    - [ ] `is_hidden` (boolean, default false)
    - [ ] `created_at`
- [ ] Tabel `mood_entries`:
    - [ ] `id` (UUID, primary key)
    - [ ] `user_id` (UUID, FK ke `profiles.id`)
    - [ ] `value` (integer, 1-5 misalnya)
    - [ ] `note` (teks, nullable)
    - [ ] `created_at` (tanggal unik per user per hari)
- [ ] Tabel `love_tank_entries`:
    - [ ] `id` (UUID, primary key)
    - [ ] `user_id` (UUID, FK ke `profiles.id`)
    - [ ] `value` (integer, 1-100)
    - [ ] `note` (teks, nullable)
    - [ ] `created_at` (tanggal unik per user per hari)
- [ ] Tabel `cool_down_sessions`:
    - [ ] `id` (UUID, primary key)
    - [ ] `couple_id` (UUID, FK ke `couples.id`)
    - [ ] `started_by_id` (UUID, FK ke `profiles.id`)
    - [ ] `status` (enum: 'active', 'resolved', 'cancelled')
    - [ ] `start_time`
    - [ ] `end_time` (nullable)
    - [ ] `initial_issue` (teks, nullable)
    - [ ] `shared_notes` (teks, untuk ruang obrolan/teks bersama)
- [ ] Tabel `reconciliation_logs`:
    - [ ] `id` (UUID, primary key)
    - [ ] `session_id` (UUID, FK ke `cool_down_sessions.id`)
    - [ ] `couple_id` (UUID, FK ke `couples.id`)
    - [ ] `agreement_text` (teks)
    - [ ] `resolved_by_id` (UUID, FK ke `profiles.id`)
    - [ ] `created_at`
- [ ] Tabel `date_wheel_options`:
    - [ ] `id` (UUID, primary key)
    - [ ] `couple_id` (UUID, FK ke `couples.id`)
    - [ ] `option_text` (teks)
    - [ ] `is_active` (boolean, default true)
    - [ ] `created_at`
- [ ] Tabel `time_capsule_items`:
    - [ ] `id` (UUID, primary key)
    - [ ] `couple_id` (UUID, FK ke `couples.id`)
    - [ ] `creator_id` (UUID, FK ke `profiles.id`)
    - [ ] `title` (teks)
    - [ ] `content` (teks)
    - [ ] `reveal_date` (tanggal)
    - [ ] `is_revealed` (boolean, default false)
    - [ ] `created_at`
- [ ] Tabel `bucket_list_items`:
    - [ ] `id` (UUID, primary key)
    - [ ] `couple_id` (UUID, FK ke `couples.id`)
    - [ ] `creator_id` (UUID, FK ke `profiles.id`)
    - [ ] `item_text` (teks)
    - [ ] `is_completed` (boolean, default false)
    - [ ] `completed_by_id` (UUID, FK ke `profiles.id`, nullable)
    - [ ] `completed_at` (nullable)
    - [ ] `created_at`

### 2.2. Supabase Auth & Keamanan (RLS)
- [ ] Implementasi fungsi pendaftaran dan login pengguna.
- [ ] Implementasi hashing untuk `passcode_hash` dan `text_key_hash` (misalnya, `bcrypt` atau `argon2` di Edge Function jika diperlukan, atau `crypto` API browser dengan penanganan yang aman).
- [ ] Kebijakan Row Level Security (RLS) untuk semua tabel:
    - [ ] `profiles`: Hanya pemilik atau partner yang dapat melihat/mengedit profil mereka.
    - [ ] `couples`: Hanya anggota pasangan yang dapat melihat/mengedit.
    - [ ] `vault_items`:
        - [ ] Item `is_hidden=false` dapat dilihat oleh kedua pasangan.
        - [ ] Item `is_hidden=true` hanya dapat dilihat oleh `uploader_id`.
        - [ ] Hanya anggota pasangan yang dapat mengunggah/menghapus.
    - [ ] `vault_folders`: Mirip dengan `vault_items`.
    - [ ] `mood_entries`: Hanya pemilik yang dapat membuat/melihat, partner dapat melihat ringkasan.
    - [ ] `love_tank_entries`: Hanya pemilik yang dapat membuat/melihat, partner dapat melihat ringkasan.
    - [ ] `cool_down_sessions`: Hanya anggota pasangan yang dapat melihat/mengedit.
    - [ ] `reconciliation_logs`: Hanya anggota pasangan yang dapat melihat.
    - [ ] `date_wheel_options`: Hanya anggota pasangan yang dapat melihat/mengedit.
    - [ ] `time_capsule_items`: Hanya anggota pasangan yang dapat melihat/mengedit, dan hanya dapat melihat konten setelah `reveal_date`.
    - [ ] `bucket_list_items`: Hanya anggota pasangan yang dapat melihat/mengedit.
- [ ] Trigger database untuk otomatis membuat `profile` setelah `auth.users` baru dibuat.
- [ ] Fungsi database untuk pairing pasangan menggunakan `invite_code` dan memperbarui `partner_id` di `profiles` serta membuat entri di `couples`.

### 2.3. Supabase Storage
- [ ] Buat bucket `public_vault` untuk foto/video yang dibagikan.
- [ ] Buat bucket `hidden_vault` untuk foto/video pribadi.
- [ ] Terapkan kebijakan RLS pada bucket `public_vault` dan `hidden_vault` untuk memastikan akses hanya oleh anggota pasangan yang relevan.
- [ ] Konfigurasi kompresi gambar/video (jika Supabase mendukung, atau lakukan pre-processing di frontend).

### 2.4. Supabase Realtime
- [ ] Aktifkan Realtime untuk tabel `mood_entries`, `love_tank_entries`, `cool_down_sessions`, dan `couples` (untuk notifikasi Emergency Hug).
- [ ] Konfigurasi channel Realtime berdasarkan `couple_id` untuk memastikan pembaruan hanya dikirim ke pasangan yang relevan.

## III. Frontend Development (Next.js)

### 3.1. Core UI/UX & Design System
- [ ] Implementasi Tailwind CSS untuk styling.
- [ ] Buat `manifest.json` untuk PWA (nama, ikon, warna tema, tampilan).
- [ ] Buat komponen UI dasar (Button, Input, Modal, Card, Spinner).
- [ ] Tentukan palet warna dan tipografi minimalis.
- [ ] Desain layout responsif untuk berbagai ukuran layar.

### 3.2. Authentication & Onboarding
- [ ] Halaman Login/Pendaftaran (menggunakan email/password awal).
- [ ] Halaman `Setup Profile` untuk mengatur username dan generate `invite_code`.
- [ ] Halaman `Pairing Partner` untuk memasukkan `invite_code` atau membagikan `invite_code`.
- [ ] Implementasi input 6-digit Passcode dan Text Key.
- [ ] Logika untuk menyimpan dan memverifikasi Passcode/Text Key secara lokal (misalnya, di `localStorage` terenkripsi atau `IndexedDB`) dan membandingkan hash dengan yang di Supabase.
- [ ] Penanganan sesi pengguna dengan `supabase-js` client.

### 3.3. Private Vault Module
- [ ] Halaman `Vault` dengan tab/toggle untuk `Public Folder` dan `Hidden Vault`.
- [ ] Komponen `File Uploader` (foto/video) dengan pratinjau dan opsi `is_hidden`.
- [ ] Tampilan galeri dengan thumbnail grid.
- [ ] Fitur `Create/Rename/Delete Folder`.
- [ ] Viewer gambar/video dengan opsi caption dan pindah folder.
- [ ] Implementasi akses aman untuk `Hidden Vault` (memerlukan Passcode/Text Key tambahan).

### 3.4. Unified Mood & Love Tank Meter Module
- [ ] Komponen input `Mood` (misalnya, slider 1-5 atau emoji).
- [ ] Komponen input `Love Tank` (misalnya, slider 1-100).
- [ ] Tampilan gabungan `Mood & Love Tank` harian kedua pasangan.
- [ ] Grafik riwayat `Mood & Love Tank` untuk melihat tren.
- [ ] Integrasi Realtime untuk pembaruan instan pada perangkat pasangan.

### 3.5. Emergency Hug Button Module
- [ ] Tombol `Emergency Hug` yang jelas dan mudah diakses.
- [ ] Logika untuk mengirim sinyal `hug_request` melalui Realtime.
- [ ] Notifikasi visual/audio (jika diizinkan) pada perangkat pasangan saat sinyal diterima.
- [ ] Opsi untuk merespons sinyal (misalnya, "Hug Received" atau "Calling You").

### 3.6. Cool-Down Room & Reconciliation Log Module
- [ ] Halaman `Cool-Down Room` yang dapat diakses oleh kedua pasangan.
- [ ] Shared text editor/chat sederhana untuk menuliskan pikiran dan perasaan.
- [ ] Fitur `Start/End Session`.
- [ ] Integrasi Realtime untuk sinkronisasi teks secara instan.
- [ ] Halaman `Reconciliation Log` untuk melihat arsip kesepakatan yang dicatat.

### 3.7. Interactive Date Wheel Module
- [ ] Halaman `Date Wheel` untuk mengelola opsi kencan.
- [ ] Form untuk menambah/mengedit/menghapus opsi kencan.
- [ ] UI roda berputar interaktif.
- [ ] Tampilan hasil kencan yang dipilih secara acak.

### 3.8. Time Capsule & Bucket List Module
- [ ] Halaman `Time Capsule`:
    - [ ] Form untuk membuat entri (judul, konten, tanggal pengungkapan).
    - [ ] Tampilan entri yang belum terungkap dan sudah terungkap.
    - [ ] Notifikasi saat `reveal_date` tiba.
- [ ] Halaman `Bucket List`:
    - [ ] Form untuk menambah item.
    - [ ] Daftar item dengan checkbox `is_completed`.
    - [ ] Filter untuk melihat item yang selesai/belum selesai.

### 3.9. PWA Features
- [ ] Konfigurasi `next-pwa` plugin.
- [ ] Implementasi Service Worker untuk caching aset UI dan offline fallback.
- [ ] Pastikan aplikasi dapat diinstal ke layar beranda perangkat.
- [ ] Pengujian fungsionalitas offline (UI).

## IV. Testing & Quality Assurance

### 4.1. Unit & Integrasi Testing
- [ ] Unit tests untuk komponen React.
- [ ] Unit tests untuk fungsi utilitas backend (hashing, validasi).
- [ ] Integrasi tests untuk interaksi frontend-backend (API Supabase).
- [ ] Pengujian RLS secara menyeluruh untuk setiap tabel dan skenario akses.

### 4.2. End-to-End Testing
- [ ] Pengujian alur pengguna lengkap (pendaftaran, pairing, upload vault, interaksi real-time).
- [ ] Pengujian lintas browser dan perangkat (terutama sebagai PWA).

### 4.3. Security & Performance
- [ ] Audit keamanan RLS dan kebijakan penyimpanan.
- [ ] Pengujian performa aplikasi (kecepatan loading, responsivitas UI, latensi Realtime).
- [ ] Pengujian penanganan error dan validasi input.

## V. Deployment & Monitoring

### 5.1. Deployment
- [ ] Deployment awal ke Vercel.
- [ ] Konfigurasi variabel lingkungan produksi di Vercel.
- [ ] Konfigurasi domain kustom di Vercel.
- [ ] Pastikan sertifikat SSL/HTTPS aktif.

### 5.2. Monitoring
- [ ] Konfigurasi logging Supabase untuk memantau aktivitas database dan autentikasi.
- [ ] Manfaatkan analitik Vercel untuk memantau performa frontend.
- [ ] Siapkan mekanisme backup database Supabase.
- [ ] Rencanakan pembaruan dan pemeliharaan rutin.
```