# Kala — Your Private Space, Together

> Aplikasi web progresif (PWA) privat dan aman eksklusif untuk pasangan.

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Next.js 14 (App Router) + TypeScript + Tailwind CSS |
| Backend | Supabase (PostgreSQL, Auth, Realtime, Storage) |
| Deployment | Vercel |
| PWA | @ducanh2912/next-pwa (Service Worker) |

## Fitur MVP

- 🔐 **Passcode 6-digit + Kunci Teks** — Autentikasi ganda, verifikasi SHA-256 client-side
- 🏛️ **Private Vault** — Galeri foto/video publik & Hidden Vault (RLS per uploader)
- 💞 **Mood & Love Tank Meter** — Status emosi real-time & grafik riwayat tren 7 hari
- 🤗 **Emergency Hug Button** — Satu ketukan, notifikasi instan ke pasangan
- 🛡️ **Cool-Down Room** — Ruang diskusi kolaboratif + Arsip Rekonsiliasi
- 🎡 **Interactive Date Wheel** — Roda kencan acak berbasis Canvas API
- 💌 **Time Capsule & Bucket List** — Segel pesan masa depan & daftar impian bersama
- 📱 **Progressive Web App (PWA)** — Offline fallback page, icon maskable, and Service Worker precaching

## Setup

### 1. Prasyarat
- Node.js ≥ 18
- Akun Supabase (free tier cukup untuk MVP)
- Akun Vercel

### 2. Clone & Install Dependencies

```bash
git clone <repo-url>
cd kala
npm install
```

### 3. Konfigurasi Supabase

1. Buat proyek baru di [supabase.com](https://supabase.com)
2. Buka **SQL Editor** → jalankan seluruh isi file `supabase/schema.sql`
3. Buat dua Storage Buckets:
   - `public_vault` (public)
   - `hidden_vault` (private — RLS aktif)
4. Aktifkan **Realtime** untuk tabel: `mood_entries`, `love_tank_entries`, `hug_requests`, `cool_down_sessions`

### 4. Environment Variables

Salin `.env.example` ke `.env.local` dan isi dengan kredensial Supabase:

```bash
cp .env.example .env.local
```

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```

### 5. Jalankan Development Server

```bash
npm run dev
```

### 6. Deploy ke Vercel

```bash
# Install Vercel CLI
npm i -g vercel

# Deploy
vercel --prod
```

Pastikan environment variables Supabase juga ditambahkan di dashboard Vercel.

## Struktur Folder

```
src/
├── app/                    # Next.js App Router pages
│   ├── login/              # Halaman masuk
│   ├── register/           # Halaman daftar (2 langkah)
│   ├── pair/               # Pairing pasangan via invite code
│   ├── vault/              # Private Vault (foto/video)
│   ├── hug/                # Emergency Hug Button
│   ├── cool-down/          # Cool-Down Room & Reconciliation Log
│   ├── date-wheel/         # Interactive Date Wheel (Canvas)
│   ├── capsule-bucket/     # Time Capsule & Bucket List
│   ├── settings/           # Profil & keamanan
│   └── layout.tsx          # Root layout
├── components/
│   ├── auth/               # PasscodeLock
│   ├── feature/            # MoodMeter, dll.
│   ├── shared/             # AppShell, TopBar, BottomNav
│   └── ui/                 # Button, Card, Input, Modal, Toast, Spinner
├── context/
│   └── AuthContext.tsx     # Global auth state + passcode unlock
├── lib/
│   ├── constants.ts        # Mood levels, nav items, app config
│   ├── utils.ts            # cn(), hashString(), formatDate(), timeAgo()
│   └── supabase/           # client.ts + server.ts
├── services/               # Supabase data access layer
│   ├── auth.ts
│   ├── mood.ts
│   ├── hug.ts
│   ├── vault.ts
│   ├── cooldown.ts
│   ├── dateWheel.ts
│   └── plans.ts
└── types/
    └── database.ts         # TypeScript types untuk semua tabel DB
supabase/
└── schema.sql              # Full DB schema + RLS policies + triggers
```

## Keamanan

- **SHA-256 hashing** client-side untuk passcode & kunci teks
- **Row Level Security (RLS)** PostgreSQL untuk seluruh tabel
- **Hidden Vault** hanya dapat diakses oleh `uploader_id` yang sesuai
- **Supabase Auth JWT** untuk seluruh permintaan API
- **Private Storage Bucket** + Signed URL untuk file hidden vault
- **Re-authentication** sebelum membuka Hidden Vault

