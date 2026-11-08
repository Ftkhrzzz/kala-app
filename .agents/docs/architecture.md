```markdown
# Kala: Arsitektur Sistem

## 1. Ikhtisar Arsitektur Sistem

Arsitektur sistem Kala dirancang sebagai aplikasi web progresif (PWA) yang aman, privat, dan berkinerja tinggi, memanfaatkan pendekatan *serverless* dan *Backend-as-a-Service (BaaS)* untuk efisiensi pengembangan dan skalabilitas.

### Komponen Utama:

1.  **Klien (Frontend - PWA)**:
    *   Dibangun dengan **Next.js (React)**, menyediakan antarmuka pengguna yang responsif dan interaktif.
    *   Mengimplementasikan fitur PWA (Service Worker untuk *caching* aset, *manifest.json* untuk instalasi *home screen*) untuk pengalaman mirip aplikasi *native*.
    *   Menangani logika presentasi, manajemen *state* lokal, dan interaksi dengan *backend* melalui Supabase SDK.
    *   Mengelola implementasi *client-side* untuk Login Passcode 6-digit dan Kunci Teks.

2.  **Backend (BaaS - Supabase)**:
    *   Berfungsi sebagai inti *backend*, menyediakan berbagai layanan terkelola:
        *   **Database (PostgreSQL)**: Penyimpanan data relasional yang kokoh dan aman.
        *   **Authentication**: Manajemen pengguna, sesi, dan otorisasi berbasis JWT.
        *   **Realtime**: Fungsionalitas *real-time* berbasis WebSockets untuk pembaruan instan (misalnya, Love Tank, Emergency Hug).
        *   **Storage**: Penyimpanan objek yang kompatibel dengan S3 untuk foto dan video, dengan kebijakan keamanan RLS.
        *   **Edge Functions (Opsional/Masa Depan)**: Untuk logika *serverless* kustom yang lebih kompleks jika diperlukan di luar kemampuan database.
    *   Mengimplementasikan *Row Level Security (RLS)* secara ekstensif untuk memastikan privasi dan kontrol akses data yang ketat.

3.  **Deployment**:
    *   **Vercel**: Digunakan untuk *deployment* aplikasi Next.js, menyediakan *hosting* statis, SSR/SSG, CDN global, dan integrasi CI/CD yang mulus.
    *   **Supabase**: Mengelola *deployment* dan penskalaan *backend* secara otomatis.

### Alur Interaksi Sistem:

```mermaid
graph TD
    A[Pengguna 1 (PWA)] -- 1. Akses Aplikasi --> B(Vercel Hosting)
    B -- 2. Sajikan Frontend --> A
    A -- 3. Otentikasi (Passcode/Kunci Teks) --> C(Supabase Auth)
    C -- 4. Verifikasi & Beri JWT --> A
    A -- 5. Permintaan Data/Aksi (API) --> D(Supabase PostgREST API)
    D -- 6. Query/Mutasi Data --> E(Supabase PostgreSQL DB)
    E -- 7. Kembalikan Data (dengan RLS) --> D
    D -- 8. Kirim Respon --> A
    A -- 9. Unggah/Unduh Media --> F(Supabase Storage)
    F -- 10. Simpan/Ambil Objek (dengan RLS) --> A
    A -- 11. Subscribe Realtime Channel --> G(Supabase Realtime)
    G -- 12. Event Terjadi (e.g., Hug Button) --> E
    E -- 13. Trigger Realtime Event --> G
    G -- 14. Kirim Update Instan --> A
    G -- 14. Kirim Update Instan --> H[Pengguna 2 (PWA)]
    H -- 11. Subscribe Realtime Channel --> G
```

**Penjelasan Alur:**

1.  Pengguna mengakses aplikasi Kala melalui *browser* atau PWA yang terinstal.
2.  Vercel menyajikan aset *frontend* Next.js kepada pengguna.
3.  Pengguna mencoba *login* menggunakan Passcode 6-digit atau Kunci Teks. Logika verifikasi ini diimplementasikan di sisi klien dan divalidasi terhadap data pengguna yang disimpan di Supabase Auth atau tabel profil kustom.
4.  Supabase Auth memverifikasi kredensial dan mengeluarkan JSON Web Token (JWT) kepada klien.
5.  Dengan JWT, klien membuat permintaan data (misalnya, mengambil foto dari *vault*, memperbarui *mood*) ke Supabase melalui API PostgREST.
6.  Supabase PostgREST menerjemahkan permintaan menjadi *query* SQL ke PostgreSQL.
7.  PostgreSQL mengeksekusi *query*, menerapkan kebijakan Row Level Security (RLS) untuk memastikan pengguna hanya dapat mengakses data yang diizinkan.
8.  Hasil *query* dikembalikan melalui PostgREST ke klien.
9.  Untuk unggahan/unduhan media (foto/video), klien berinteraksi langsung dengan Supabase Storage.
10. Supabase Storage menerapkan kebijakan RLS untuk mengamankan akses ke objek media.
11. Klien berlangganan ke *realtime channels* Supabase untuk fitur-fitur yang membutuhkan pembaruan instan (misalnya, Love Tank, Emergency Hug).
12. Ketika salah satu pengguna melakukan aksi yang memicu pembaruan *real-time* (misalnya, menekan tombol pelukan), *event* ini dicatat di database.
13. Supabase Realtime mendeteksi perubahan di database (melalui *triggers* atau *replication*) dan memublikasikan *event* ke *channel* yang relevan.
14. Kedua perangkat pasangan yang berlangganan *channel* tersebut akan menerima pembaruan instan, memastikan sinkronisasi status *real-time*.

## 2. Struktur Folder Proyek

Struktur folder proyek Next.js berikut direkomendasikan untuk menjaga keteraturan, skalabilitas, dan kemudahan pemeliharaan:

```
kala/
├── public/                     # Aset statis yang dapat diakses publik (ikon, gambar, manifest PWA)
│   ├── icons/                  # Ikon aplikasi untuk PWA
│   ├── images/                 # Gambar statis umum
│   └── manifest.json           # Manifest aplikasi web untuk PWA
├── src/                        # Kode sumber utama aplikasi
│   ├── app/                    # Next.js App Router root
│   │   ├── (auth)/             # Grup rute untuk autentikasi (misalnya, login, register)
│   │   │   ├── login/
│   │   │   │   └── page.tsx
│   │   │   ├── register/
│   │   │   │   └── page.tsx
│   │   │   └── layout.tsx      # Layout khusus untuk halaman autentikasi
│   │   ├── (main)/             # Grup rute untuk fitur utama aplikasi
│   │   │   ├── vault/
│   │   │   │   └── page.tsx
│   │   │   ├── mood/
│   │   │   │   └── page.tsx
│   │   │   ├── hug/
│   │   │   │   └── page.tsx
│   │   │   ├── cool-down/
│   │   │   │   └── page.tsx
│   │   │   ├── date-wheel/
│   │   │   │   └── page.tsx
│   │   │   ├── time-capsule/
│   │   │   │   └── page.tsx
│   │   │   ├── settings/
│   │   │   │   └── page.tsx
│   │   │   ├── layout.tsx      # Layout utama aplikasi
│   │   │   └── page.tsx        # Halaman dashboard/home utama
│   │   ├── api/                # Rute API Next.js (jika diperlukan, misalnya untuk proxy Supabase Edge Functions)
│   │   │   └── [route].ts
│   │   ├── layout.tsx          # Layout root aplikasi (HTML, Body)
│   │   ├── global.css          # Gaya CSS global
│   │   └── not-found.tsx       # Halaman 404 kustom
│   ├── components/             # Komponen React yang dapat digunakan kembali
│   │   ├── ui/                 # Komponen UI generik (misalnya, Button, Input, Modal, Card)
│   │   │   ├── Button.tsx
│   │   │   ├── Modal.tsx
│   │   │   └── ...
│   │   ├── feature/            # Komponen spesifik fitur
│   │   │   ├── vault/
│   │   │   │   ├── VaultGallery.tsx
│   │   │   │   └── VaultUpload.tsx
│   │   │   ├── mood/
│   │   │   │   └── MoodMeter.tsx
│   │   │   └── ...
│   │   └── shared/             # Komponen yang digunakan di banyak fitur (misalnya, Navbar, Footer)
│   │       └── Navbar.tsx
│   ├── hooks/                  # Custom React Hooks
│   │   ├── useAuth.ts          # Hook untuk manajemen autentikasi
│   │   ├── useRealtime.ts      # Hook untuk berlangganan pembaruan real-time
│   │   └── ...
│   ├── lib/                    # Utilitas, konfigurasi, dan inisialisasi
│   │   ├── supabase.ts         # Inisialisasi klien Supabase
│   │   ├── utils.ts            # Fungsi utilitas umum
│   │   ├── constants.ts        # Konstanta aplikasi
│   │   └── types.ts            # Tipe TypeScript global
│   ├── services/               # Lapisan logika bisnis dan interaksi data (Supabase API calls)
│   │   ├── auth.ts             # Fungsi terkait autentikasi
│   │   ├── vault.ts            # Fungsi terkait vault
│   │   ├── mood.ts             # Fungsi terkait mood dan love tank
│   │   └── ...
│   ├── styles/                 # Konfigurasi gaya dan Tailwind CSS
│   │   ├── tailwind.css        # File utama Tailwind CSS
│   │   └── variables.css       # Variabel CSS kustom
│   └── types/                  # Tipe TypeScript spesifik untuk entitas/fitur
│       ├── auth.ts
│       ├── vault.ts
│       └── ...
├── .env.local                  # Variabel lingkungan lokal
├── next.config.js              # Konfigurasi Next.js
├── package.json                # Dependensi proyek dan skrip
├── postcss.config.js           # Konfigurasi PostCSS
├── README.md                   # Dokumentasi proyek
├── tailwind.config.ts          # Konfigurasi Tailwind CSS
├── tsconfig.json               # Konfigurasi TypeScript
└── pwa-config.js               # Konfigurasi Service Worker / PWA (jika menggunakan plugin atau kustom)
```

## 3. Skema Database / Entitas Utama

Basis data menggunakan PostgreSQL yang dikelola oleh Supabase. Skema dirancang untuk mendukung fitur utama dan keamanan data antar pasangan.

### Entitas Utama dan Relasi:

1.  **`auth.users`**:
    *   Tabel bawaan Supabase untuk manajemen pengguna.
    *   `id` (UUID): Primary Key, UUID unik untuk setiap pengguna.
    *   `email` (TEXT): Email pengguna.
    *   `created_at` (TIMESTAMPZ): Waktu pembuatan akun.
    *   `last_sign_in_at` (TIMESTAMPZ): Waktu *login* terakhir.
    *   ... (kolom bawaan Supabase lainnya)

2.  **`profiles`**:
    *   Melengkapi informasi pengguna dari `auth.users`.
    *   `id` (UUID): Primary Key, Foreign Key ke `auth.users.id`.
    *   `username` (TEXT): Nama pengguna yang ditampilkan.
    *   `avatar_url` (TEXT): URL avatar pengguna.
    *   `pair_id` (UUID): Foreign Key ke `pairs.id`, mengaitkan profil dengan pasangannya.
    *   `created_at` (TIMESTAMPZ): Waktu pembuatan profil.
    *   `passcode_hash` (TEXT): Hash dari passcode 6-digit (opsional, bisa juga disimpan di Supabase Auth `user_metadata`).
    *   `text_key_hash` (TEXT): Hash dari kunci teks (opsional, bisa juga disimpan di Supabase Auth `user_metadata`).

3.  **`pairs`**:
    *   Menghubungkan dua profil pengguna menjadi satu pasangan eksklusif.
    *   `id` (UUID): Primary Key.
    *   `invite_code` (TEXT): Kode unik untuk undangan pasangan.
    *   `created_at` (TIMESTAMPZ): Waktu pembuatan pasangan.

4.  **`vault_folders`**:
    *   Mengorganisir item *vault* (foto/video).
    *   `id` (UUID): Primary Key.
    *   `pair_id` (UUID): Foreign Key ke `pairs.id`.
    *   `name` (TEXT): Nama folder (misalnya, "Public", "Hidden").
    *   `type` (ENUM 'public', 'hidden'): Tipe folder untuk RLS.
    *   `created_at` (TIMESTAMPZ): Waktu pembuatan folder.

5.  **`vault_items`**:
    *   Menyimpan metadata untuk foto/video. File aktual disimpan di Supabase Storage.
    *   `id` (UUID): Primary Key.
    *   `folder_id` (UUID): Foreign Key ke `vault_folders.id`.
    *   `uploader_id` (UUID): Foreign Key ke `profiles.id` (siapa yang mengunggah).
    *   `file_url` (TEXT): URL ke file di Supabase Storage.
    *   `thumbnail_url` (TEXT): URL ke thumbnail (jika ada).
    *   `file_type` (ENUM 'image', 'video'): Tipe file.
    *   `description` (TEXT): Deskripsi item.
    *   `created_at` (TIMESTAMPZ): Waktu unggah.

6.  **`mood_entries`**:
    *   Mencatat suasana hati dan *love tank* harian.
    *   `id` (UUID): Primary Key.
    *   `profile_id` (UUID): Foreign Key ke `profiles.id` (siapa yang mengisi).
    *   `pair_id` (UUID): Foreign Key ke `pairs.id` (untuk kueri bersama).
    *   `entry_date` (DATE): Tanggal entri (unik per `profile_id` dan `entry_date`).
    *   `mood_score` (INTEGER): Skor suasana hati (misalnya, 1-5).
    *   `love_tank_score` (INTEGER): Skor *love tank* (misalnya, 1-100).
    *   `notes` (TEXT): Catatan opsional.
    *   `created_at` (TIMESTAMPZ): Waktu pembuatan entri.
    *   `updated_at` (TIMESTAMPZ): Waktu pembaruan entri.

7.  **`hug_requests`**:
    *   Log permintaan pelukan darurat.
    *   `id` (UUID): Primary Key.
    *   `requester_id` (UUID): Foreign Key ke `profiles.id` (siapa yang meminta).
    *   `pair_id` (UUID): Foreign Key ke `pairs.id`.
    *   `status` (ENUM 'pending', 'acknowledged', 'completed'): Status permintaan.
    *   `requested_at` (TIMESTAMPZ): Waktu permintaan.
    *   `acknowledged_at` (TIMESTAMPZ): Waktu diakui (oleh pasangan).
    *   `completed_at` (TIMESTAMPZ): Waktu diselesaikan.

8.  **`cool_down_sessions`**:
    *   Sesi utama untuk ruang penyelesaian masalah.
    *   `id` (UUID): Primary Key.
    *   `pair_id` (UUID): Foreign Key ke `pairs.id`.
    *   `initiator_id` (UUID): Foreign Key ke `profiles.id` (siapa yang memulai).
    *   `title` (TEXT): Judul sesi.
    *   `description` (TEXT): Deskripsi masalah.
    *   `status` (ENUM 'open', 'resolved', 'archived'): Status sesi.
    *   `started_at` (TIMESTAMPZ): Waktu mulai sesi.
    *   `resolved_at` (TIMESTAMPZ): Waktu penyelesaian.

9.  **`reconciliation_logs`**:
    *   Catatan kesepakatan dalam sesi *cool-down*.
    *   `id` (UUID): Primary Key.
    *   `session_id` (UUID): Foreign Key ke `cool_down_sessions.id`.
    *   `author_id` (UUID): Foreign Key ke `profiles.id` (siapa yang menulis).
    *   `content` (TEXT): Isi kesepakatan/resolusi.
    *   `created_at` (TIMESTAMPZ): Waktu pembuatan log.

10. **`date_wheel_options`**:
    *   Opsi kencan kustom untuk Roda Kencan.
    *   `id` (UUID): Primary Key.
    *   `pair_id` (UUID): Foreign Key ke `pairs.id`.
    *   `description` (TEXT): Ide kencan.
    *   `added_by` (UUID): Foreign Key ke `profiles.id`.
    *   `created_at` (TIMESTAMPZ): Waktu penambahan.

11. **`time_capsules`**:
    *   Entri kapsul waktu.
    *   `id` (UUID): Primary Key.
    *   `pair_id` (UUID): Foreign Key ke `pairs.id`.
    *   `author_id` (UUID): Foreign Key ke `profiles.id` (siapa yang menulis).
    *   `content` (TEXT): Isi kapsul waktu.
    *   `open_date` (DATE): Tanggal kapsul waktu dapat dibuka.
    *   `is_opened` (BOOLEAN): Status apakah sudah dibuka.
    *   `created_at` (TIMESTAMPZ): Waktu pembuatan.

12. **`bucket_list_items`**:
    *   Item daftar keinginan bersama.
    *   `id` (UUID): Primary Key.
    *   `pair_id` (UUID): Foreign Key ke `pairs.id`.
    *   `title` (TEXT): Judul item.
    *   `description` (TEXT): Deskripsi.
    *   `status` (ENUM 'todo', 'in_progress', 'done'): Status item.
    *   `added_by` (UUID): Foreign Key ke `profiles.id`.
    *   `created_at` (TIMESTAMPZ): Waktu penambahan.
    *   `completed_at` (TIMESTAMPZ): Waktu penyelesaian.

### Strategi Row Level Security (RLS):

*   **`profiles`**: Hanya pemilik profil (berdasarkan `auth.uid()`) yang dapat membaca dan memperbarui datanya sendiri.
*   **`pairs`**: Hanya pengguna yang merupakan bagian dari `pair_id` yang dapat membaca data pasangan.
*   **Data Bersama (Shared Space)**: `mood_entries`, `hug_requests`, `cool_down_sessions`, `reconciliation_logs`, `date_wheel_options`, `time_capsules`, `bucket_list_items`, dan `vault_folders` dengan `type = 'public'`: Akses (baca/tulis/perbarui) terbatas pada pengguna yang `profile_id` mereka terkait dengan `pair_id` yang sama.
*   **Data Privat (Hidden Vault)**: `vault_items` di dalam `vault_folders` dengan `type = 'hidden'`: Hanya `uploader_id` yang dapat mengakses (membaca/memperbarui/menghapus) item tersebut, bahkan jika mereka berada dalam `pair_id` yang sama. Ini memastikan privasi absolut untuk konten tersembunyi.
*   **Supabase Storage**: Kebijakan RLS akan diterapkan pada *bucket* penyimpanan untuk mencerminkan logika yang sama dengan tabel `vault_items` dan `vault_folders`.

## 4. Pemilihan Teknologi dan Penjelasan Teknis

### Frontend: Next.js (React)

*   **PWA Capabilities**: Next.js, dengan dukungan untuk Service Workers dan *manifest.json*, memungkinkan Kala berfungsi sebagai PWA. Ini memenuhi kebutuhan untuk pengalaman aplikasi *native* dengan kemampuan *offline caching* untuk antarmuka dan instalasi *home screen*, meskipun sinkronisasi data *real-time* tetap memerlukan koneksi internet.
*   **Performa & UX**: Next.js menyediakan fitur seperti *Server-Side Rendering (SSR)* dan *Static Site Generation (SSG)* yang dapat dioptimalkan untuk *initial page load* yang cepat dan pengalaman pengguna yang lancar. Meskipun aplikasi ini privat, performa yang baik sangat penting untuk menjaga keintiman dan responsivitas.
*   **Developer Experience (DX)**: Ekosistem React yang matang dan fitur Next.js seperti *file-system routing*, *API Routes*, dan *hot module replacement* mempercepat pengembangan dan menjaga *codebase* tetap terorganisir.
*   **Skalabilitas**: Arsitektur berbasis komponen React dan kemampuan Next.js untuk menangani aplikasi berskala besar memberikan fondasi yang kokoh untuk fitur-fitur masa depan.

### Backend: Supabase (Backend-as-a-Service)

*   **Rapid Development & MVP Focus**: Supabase menyediakan API instan (PostgREST), autentikasi, penyimpanan, dan kapabilitas *real-time* secara *out-of-the-box*. Ini sangat ideal untuk membangun MVP dengan cepat, memungkinkan tim untuk fokus pada fitur inti dan UX tanpa menghabiskan waktu pada *boilerplate* *backend*.
*   **PostgreSQL Native**: Supabase dibangun di atas PostgreSQL, memberikan keuntungan dari basis data relasional yang kuat, andal, dan fleksibel. Ini memungkinkan penggunaan fitur SQL canggih dan ekstensi jika diperlukan.
*   **Authentication & Security**: Supabase Auth menangani manajemen pengguna, sesi, dan JWT. Implementasi Passcode 6-digit dan Kunci Teks dapat diintegrasikan dengan *user_metadata* Supabase atau tabel profil kustom dengan *hashing* yang aman. RLS di PostgreSQL adalah fitur keamanan krusial untuk mengelola data bersama dan privat secara granular.
*   **Realtime Updates**: Fitur Supabase Realtime (WebSockets) adalah solusi sempurna untuk kebutuhan pembaruan instan (Emergency Hug, Mood & Love Tank), menghilangkan kompleksitas membangun dan memelihara server WebSocket kustom.
*   **Storage**: Supabase Storage menyediakan penyimpanan objek yang aman dan terukur untuk foto dan video, dengan kebijakan RLS yang dapat dikonfigurasi untuk mengontrol akses ke file media.
*   **Cost-Effective**: Tingkat gratis Supabase sangat memadai untuk pengembangan awal dan volume data moderat yang diperkirakan.

### Database: PostgreSQL (via Supabase)

*   **Integritas & Keandalan Data**: PostgreSQL dikenal dengan kepatuhan ACID, memastikan transaksi data yang aman dan konsisten. Ini sangat penting untuk aplikasi yang menangani data pribadi dan emosional pasangan.
*   **Row Level Security (RLS)**: Ini adalah alasan teknis utama di balik pemilihan PostgreSQL. RLS memungkinkan implementasi kontrol akses yang sangat granular langsung di tingkat baris database. Ini krusial untuk membedakan antara data yang dapat diakses oleh kedua pasangan (`shared space`) dan data yang hanya dapat diakses oleh pemilik akun (`hidden vault`), serta data pribadi lainnya.
*   **Fleksibilitas**: Mendukung tipe data kompleks, termasuk JSONB untuk skema yang lebih fleksibel, dan *extensibility* melalui berbagai ekstensi.
*   **Performa**: PostgreSQL adalah basis data berkinerja tinggi yang dapat diskalakan untuk menangani volume data dan *query* yang moderat hingga besar.

### Deployment: Vercel

*   **Optimasi Next.js**: Vercel adalah platform *deployment* yang dioptimalkan untuk Next.js, menawarkan *performance* dan *developer experience* terbaik untuk aplikasi yang dibangun dengan *framework* ini.
*   **Global CDN & Edge Network**: Memastikan aplikasi dimuat dengan cepat di mana pun pengguna berada, meningkatkan responsivitas PWA.
*   **Serverless Functions**: Mendukung *API Routes* Next.js sebagai *serverless functions*, yang dapat digunakan untuk logika *backend* ringan atau sebagai *proxy* ke Supabase jika diperlukan.
*   **CI/CD Otomatis**: Integrasi dengan Git (misalnya, GitHub) memungkinkan *deployment* otomatis setiap kali ada *commit* baru, mempercepat siklus pengembangan dan *deployment*.
*   **Cost-Effective**: Tingkat gratis Vercel sangat cocok untuk proyek awal dan volume lalu lintas yang moderat.

Kombinasi teknologi ini memberikan fondasi yang kuat untuk "Kala", menyeimbangkan kecepatan pengembangan, keamanan, skalabilitas, dan pengalaman pengguna yang optimal.
```