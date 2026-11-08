# Kala Design System

## 1. Design Principles

Desain sistem Kala berakar pada misi inti aplikasi: menciptakan ruang aman yang privat dan eksklusif bagi pasangan. Setiap elemen desain bertujuan untuk memperkuat keintiman, kepercayaan, dan koneksi emosional.

1.  **Intimacy & Connection:**
    *   **Fokus:** Mendorong interaksi yang hangat, personal, dan bermakna antar pasangan.
    *   **Implementasi:** Penggunaan warna-warna lembut, tipografi yang ramah, dan animasi yang halus untuk menciptakan pengalaman yang menenangkan dan menyenangkan. Desain yang memfasilitasi berbagi emosi dan kenangan.
2.  **Security & Privacy First:**
    *   **Fokus:** Membangun kepercayaan melalui visual dan interaksi yang menekankan kerahasiaan dan perlindungan data.
    *   **Implementasi:** Indikator keamanan yang jelas (misalnya, ikon gembok untuk Hidden Vault), alur autentikasi yang tegas, dan penekanan pada kontrol pengguna atas data mereka.
3.  **Clarity & Simplicity (Minimalist):**
    *   **Fokus:** Antarmuka yang bersih, mudah dipahami, dan bebas dari gangguan.
    *   **Implementasi:** Tata letak yang teratur, penggunaan ruang putih yang efektif, ikonografi yang intuitif, dan minimnya elemen dekoratif yang tidak esensial. Setiap elemen memiliki tujuan yang jelas.
4.  **Empathy & Support:**
    *   **Fokus:** Desain yang mendukung ekspresi emosi dan memfasilitasi resolusi konflik dengan tenang.
    *   **Implementasi:** Fitur seperti Mood Meter dan Cool-Down Room dirancang untuk menjadi alat bantu, bukan penghakiman. Pesan sistem yang mendukung dan tidak menghakimi.
5.  **Seamless Interaction & Real-time Feedback:**
    *   **Fokus:** Pengalaman pengguna yang lancar dan responsif, terutama untuk pembaruan real-time.
    *   **Implementasi:** Animasi transisi yang mulus, indikator pemuatan yang jelas, dan pembaruan instan pada elemen seperti Love Tank atau notifikasi Hug Button untuk memperkuat rasa koneksi.
6.  **Consistency:**
    *   **Fokus:** Menjamin pengalaman yang kohesif dan dapat diprediksi di seluruh aplikasi.
    *   **Implementasi:** Penggunaan berulang dari palet warna, tipografi, ikonografi, dan pola interaksi yang sama di setiap fitur untuk mengurangi beban kognitif dan meningkatkan kemudahan penggunaan.

## 2. Visual Language

### 2.1. Color Palette

Palet warna Kala dirancang untuk menciptakan suasana yang tenang, hangat, dan aman, sejalan dengan prinsip inti aplikasi.

| Kategori      | Nama Variabel    | Hex Code   | Deskripsi                                                                 |
| :------------ | :--------------- | :--------- | :------------------------------------------------------------------------ |
| **Primer**    | `--color-primary`  | `#6B46C1`  | Warna utama aplikasi, digunakan untuk branding, tombol utama, dan aksen penting. |
| **Sekunder**  | `--color-secondary`| `#D4C9EC`  | Warna pelengkap, untuk latar belakang sekunder atau elemen pendukung.      |
| **Aksen**     | `--color-accent`   | `#FF7B9C`  | Warna cerah untuk penekanan interaktif (mis. Hug Button, indikator aktif). |
| **Netral**    | `--color-text`     | `#2D3748`  | Warna teks utama untuk keterbacaan tinggi.                                |
|               | `--color-text-light`| `#718096`  | Warna teks sekunder, label, atau placeholder.                             |
|               | `--color-background`| `#F7FAFC`  | Latar belakang aplikasi dan komponen utama.                               |
|               | `--color-surface`  | `#FFFFFF`  | Latar belakang elemen permukaan (kartu, modal).                           |
|               | `--color-border`   | `#E2E8F0`  | Garis batas, pemisah, atau stroke elemen.                                 |
| **Semantik**  | `--color-success`  | `#48BB78`  | Indikasi keberhasilan atau status positif.                                |
|               | `--color-warning`  | `#ECC94B`  | Indikasi peringatan atau perhatian.                                       |
|               | `--color-error`    | `#F56565`  | Indikasi kesalahan atau status negatif/darurat.                           |
|               | `--color-info`     | `#4299E1`  | Indikasi informasi atau notifikasi umum.                                  |

### 2.2. Typography

Kala menggunakan font sans-serif yang bersih dan modern untuk memastikan keterbacaan yang optimal di berbagai perangkat dan ukuran layar.

*   **Font Family:** `Inter`, `sans-serif` (sebagai fallback).
*   **Font Weights:** `Regular (400)`, `Medium (500)`, `SemiBold (600)`.

| Kategori      | Nama Variabel    | Ukuran (px) | Berat      | Line Height | Penggunaan                                                                    |
| :------------ | :--------------- | :---------- | :--------- | :---------- | :---------------------------------------------------------------------------- |
| **Heading**   | `--font-h1`      | `32px`      | `SemiBold` | `1.2`       | Judul utama halaman atau bagian penting.                                      |
|               | `--font-h2`      | `24px`      | `SemiBold` | `1.3`       | Sub-judul, nama fitur utama.                                                  |
|               | `--font-h3`      | `20px`      | `Medium`   | `1.4`       | Judul kartu, modal, atau bagian kecil.                                        |
|               | `--font-h4`      | `18px`      | `Medium`   | `1.4`       | Judul elemen dalam komponen (mis. nama folder).                               |
| **Body**      | `--font-body`    | `16px`      | `Regular`  | `1.5`       | Teks paragraf standar, deskripsi.                                             |
|               | `--font-body-sm` | `14px`      | `Regular`  | `1.5`       | Teks sekunder, label input, item daftar.                                      |
|               | `--font-body-lg` | `18px`      | `Regular`  | `1.5`       | Teks penekanan, pesan penting.                                                |
| **Caption**   | `--font-caption` | `12px`      | `Regular`  | `1.6`       | Teks kecil, metadata, timestamp, helper text.                                 |
| **Button**    | `--font-button`  | `16px`      | `Medium`   | `1`         | Teks pada tombol aksi.                                                        |

### 2.3. Iconography

Ikonografi Kala menggunakan gaya garis (outline) yang konsisten untuk menjaga tampilan minimalis dan modern.

*   **Sumber:** Feather Icons atau set ikon kustom yang selaras.
*   **Gaya:** Outline, stroke weight konsisten (mis. 2px).
*   **Ukuran:**
    *   `--icon-sm`: `16px` (untuk ikon inline, kecil)
    *   `--icon-md`: `20px` (ukuran standar, navigasi)
    *   `--icon-lg`: `24px` (untuk ikon utama, tombol penting)
    *   `--icon-xl`: `32px` (untuk ikon penekanan, mis. Emergency Hug)
*   **Warna:** Umumnya `--color-text` atau `--color-primary` untuk ikon interaktif.

## 3. Spacing Scale

Sistem penskalaan spasi Kala didasarkan pada grid 8px untuk memastikan konsistensi dan harmoni visual di seluruh antarmuka.

| Variabel Spasi | Nilai (px) | Penggunaan                                                                    |
| :------------- | :--------- | :---------------------------------------------------------------------------- |
| `--spacing-xxs`| `4px`      | Spasi sangat kecil, antar elemen inline, padding internal kecil.              |
| `--spacing-xs` | `8px`      | Spasi kecil, padding elemen form, jarak antar ikon dan teks.                  |
| `--spacing-sm` | `12px`     | Spasi sedang-kecil, padding tombol, jarak antar item daftar.                  |
| `--spacing-md` | `16px`     | Spasi standar, padding kartu, jarak antar bagian dalam komponen.              |
| `--spacing-lg` | `24px`     | Spasi besar, jarak antar komponen utama, padding halaman.                     |
| `--spacing-xl` | `32px`     | Spasi sangat besar, jarak antar bagian besar di halaman.                      |
| `--spacing-xxl`| `48px`     | Spasi ekstra besar, pemisah bagian halaman yang signifikan.                   |
| `--spacing-xxxl`| `64px`    | Spasi maksimum, untuk tata letak yang sangat jarang atau hero section.         |

## 4. Border Radius

Radius batas diterapkan secara konsisten untuk memberikan sentuhan lembut dan modern pada elemen antarmuka, sejalan dengan gaya minimalis.

| Variabel Radius | Nilai (px) | Penggunaan                                                                |
| :-------------- | :--------- | :------------------------------------------------------------------------ |
| `--radius-none` | `0px`      | Sudut tajam (jarang digunakan, hanya untuk kasus spesifik).               |
| `--radius-sm`   | `4px`      | Radius kecil, untuk elemen input, tombol kecil, atau ikon.                |
| `--radius-md`   | `8px`      | Radius standar, untuk kartu, tombol utama, atau kontainer.                |
| `--radius-lg`   | `12px`     | Radius besar, untuk modal, panel, atau elemen dengan penekanan visual.    |
| `--radius-full` | `9999px`   | Radius penuh, untuk elemen berbentuk pil (mis. tag, avatar lingkaran).    |

## 5. Standard Components

Berikut adalah spesifikasi desain untuk komponen standar yang akan digunakan di seluruh aplikasi Kala.

### 5.1. Buttons

Tombol adalah elemen interaktif utama. Mereka harus jelas, mudah diakses, dan memberikan umpan balik visual yang sesuai.

*   **Base Style:**
    *   `font-family`: `--font-button`
    *   `border-radius`: `--radius-sm`
    *   `padding`: `--spacing-sm` `spacing-md` (`12px 16px`)
    *   `cursor`: `pointer`
    *   `transition`: `all 0.2s ease-in-out`

#### 5.1.1. Primary Button

*   **Appearance:** Solid fill, warna primer.
*   **Default:**
    *   `background-color`: `--color-primary`
    *   `color`: `--color-surface`
    *   `border`: `none`
*   **Hover:** `background-color`: `--color-primary` (sedikit lebih gelap/terang)
*   **Active:** `background-color`: `--color-primary` (lebih gelap), `transform`: `scale(0.98)`
*   **Disabled:**
    *   `background-color`: `--color-border`
    *   `color`: `--color-text-light`
    *   `cursor`: `not-allowed`

#### 5.1.2. Secondary Button

*   **Appearance:** Outline, teks warna primer.
*   **Default:**
    *   `background-color`: `transparent`
    *   `color`: `--color-primary`
    *   `border`: `1px solid --color-primary`
*   **Hover:** `background-color`: `--color-secondary` (sangat ringan)
*   **Active:** `background-color`: `--color-secondary` (lebih gelap), `transform`: `scale(0.98)`
*   **Disabled:**
    *   `background-color`: `transparent`
    *   `color`: `--color-text-light`
    *   `border`: `1px solid --color-border`
    *   `cursor`: `not-allowed`

#### 5.1.3. Tertiary (Text) Button

*   **Appearance:** Hanya teks, tanpa latar belakang atau batas.
*   **Default:**
    *   `background-color`: `transparent`
    *   `color`: `--color-primary`
    *   `border`: `none`
    *   `padding`: `0`
*   **Hover:** `text-decoration`: `underline`
*   **Active:** `color`: `--color-primary` (lebih gelap)
*   **Disabled:** `color`: `--color-text-light`

#### 5.1.4. Icon Button

*   **Appearance:** Ikon saja, seringkali dalam bentuk lingkaran atau persegi.
*   **Default:**
    *   `background-color`: `transparent`
    *   `color`: `--color-text-light`
    *   `border`: `none`
    *   `padding`: `--spacing-xs`
    *   `border-radius`: `--radius-full` (untuk lingkaran) atau `--radius-sm`
*   **Hover:** `background-color`: `--color-secondary` (sangat ringan), `color`: `--color-primary`
*   **Active:** `background-color`: `--color-secondary` (lebih gelap), `color`: `--color-primary`
*   **Ukuran Ikon:** `--icon-md` atau `--icon-lg`

### 5.2. Input Fields

Formulir input harus mudah dibaca, diisi, dan memberikan umpan balik yang jelas.

*   **Base Style:**
    *   `font-family`: `--font-body`
    *   `border-radius`: `--radius-sm`
    *   `padding`: `--spacing-sm`
    *   `border`: `1px solid --color-border`
    *   `background-color`: `--color-surface`
    *   `color`: `--color-text`
    *   `transition`: `border-color 0.2s ease-in-out, box-shadow 0.2s ease-in-out`

*   **Label:**
    *   `font-family`: `--font-body-sm`
    *   `color`: `--color-text-light`
    *   `margin-bottom`: `--spacing-xxs`

*   **Placeholder:** `color`: `--color-text-light` (opacity rendah)

*   **States:**
    *   **Focus:** `border-color`: `--color-primary`, `box-shadow`: `0 0 0 2px rgba(107, 70, 193, 0.2)`
    *   **Error:** `border-color`: `--color-error`, `box-shadow`: `0 0 0 2px rgba(245, 101, 101, 0.2)`
    *   **Disabled:**
        *   `background-color`: `--color-background`
        *   `color`: `--color-text-light`
        *   `border-color`: `--color-border`
        *   `cursor`: `not-allowed`

### 5.3. Cards

Kartu digunakan untuk mengelompokkan konten yang terkait secara visual.

*   **Appearance:**
    *   `background-color`: `--color-surface`
    *   `border-radius`: `--radius-md`
    *   `box-shadow`: `0 2px 8px rgba(0, 0, 0, 0.05)` (subtle shadow)
    *   `padding`: `--spacing-md` atau `--spacing-lg`
    *   `border`: `1px solid --color-border` (opsional, untuk penekanan)

*   **Content Structure:**
    *   **Header (opsional):** `font-h3` atau `font-h4`, `margin-bottom`: `--spacing-sm`
    *   **Body:** `font-body`
    *   **Footer (opsional):** `margin-top`: `--spacing-md`, sering berisi tombol atau tindakan sekunder.

### 5.4. Modals / Dialogs

Modal digunakan untuk interaksi yang memerlukan perhatian pengguna penuh, seperti konfirmasi atau input data.

*   **Overlay:**
    *   `background-color`: `rgba(0, 0, 0, 0.5)`
    *   `position`: `fixed`, `top: 0`, `left: 0`, `width: 100%`, `height: 100%`
    *   `display`: `flex`, `align-items`: `center`, `justify-content`: `center`
    *   `z-index`: `1000`
*   **Content Area:**
    *   `background-color`: `--color-surface`
    *   `border-radius`: `--radius-lg`
    *   `padding`: `--spacing-lg`
    *   `max-width`: `500px` (atau sesuai konten)
    *   `width`: `90%`
    *   `box-shadow`: `0 8px 24px rgba(0, 0, 0, 0.15)`
*   **Header:**
    *   `font-h2` atau `font-h3`
    *   `margin-bottom`: `--spacing-md`
    *   Seringkali dengan tombol tutup (ikon) di pojok kanan atas.
*   **Body:** `font-body`, `margin-bottom`: `--spacing-lg`
*   **Footer (Actions):**
    *   `display`: `flex`, `justify-content`: `flex-end` (atau `space-between`)
    *   `gap`: `--spacing-sm`
    *   Berisi tombol aksi (mis. Primary Button, Secondary Button).

### 5.5. Navigation

#### 5.5.1. Top Bar (Header)

*   **Appearance:**
    *   `background-color`: `--color-surface`
    *   `padding`: `--spacing-sm` `--spacing-md`
    *   `display`: `flex`, `align-items`: `center`, `justify-content`: `space-between`
    *   `box-shadow`: `0 1px 4px rgba(0, 0, 0, 0.05)` (subtle)
*   **Elements:**
    *   **App Title/Logo:** `font-h3` atau logo kustom.
    *   **User Avatar/Status:** Lingkaran kecil dengan inisial atau gambar profil.
    *   **Settings/Menu Icon:** `Icon Button` (`--icon-lg`).

#### 5.5.2. Bottom Navigation (PWA)

*   **Appearance:**
    *   `background-color`: `--color-surface`
    *   `padding`: `--spacing-xs` `--spacing-sm`
    *   `display`: `flex`, `justify-content`: `space-around`
    *   `position`: `fixed`, `bottom: 0`, `left: 0`, `width: 100%`
    *   `box-shadow`: `0 -1px 4px rgba(0, 0, 0, 0.05)`
    *   `z-index`: `900`
*   **Nav Item:**
    *   `display`: `flex`, `flex-direction`: `column`, `align-items`: `center`, `gap`: `--spacing-xxs`
    *   `font-body-sm`
    *   **Icon:** `--icon-md`
    *   **Default:** `color`: `--color-text-light`
    *   **Active:** `color`: `--color-primary`, `font-weight`: `Medium`

### 5.6. Image/Video Gallery Items

Representasi visual untuk item di Private Vault.

*   **Grid Item:**
    *   `aspect-ratio`: `1 / 1` (persegi)
    *   `background-color`: `--color-background` (placeholder)
    *   `border-radius`: `--radius-sm`
    *   `overflow`: `hidden`
    *   `position`: `relative`
*   **Image/Video:**
    *   `width`: `100%`, `height`: `100%`
    *   `object-fit`: `cover`
*   **Overlay (opsional, untuk Hidden Vault):**
    *   `background-color`: `rgba(0, 0, 0, 0.6)`
    *   `position`: `absolute`, `top: 0`, `left: 0`, `width: 100%`, `height: 100%`
    *   `display`: `flex`, `align-items`: `center`, `justify-content`: `center`
    *   **Icon Gembok:** `--icon-lg`, `color`: `--color-surface`

### 5.7. Unified Mood & Love Tank Meter

Komponen interaktif untuk mencatat dan melihat status emosi/perhatian.

*   **Container:** `Card` style.
*   **Mood Meter:**
    *   Visual: Slider atau serangkaian ikon/emoji yang merepresentasikan suasana hati.
    *   Interaksi: Tap atau geser untuk memilih mood.
    *   Indikator: Warna atau ikon yang berubah sesuai pilihan.
*   **Love Tank Meter:**
    *   Visual: Progress bar horizontal atau lingkaran yang mengisi.
    *   Indikator: Angka persentase atau visual level (mis. cairan dalam tangki).
    *   Warna: Berubah dari `--color-error` (rendah) ke `--color-success` (penuh), dengan `--color-accent` sebagai titik tengah.
    *   Pembaruan: Real-time dari pasangan.
*   **Partner Status:** Jelas menunjukkan status pasangan di samping status pengguna.

### 5.8. Emergency Hug Button

Tombol darurat satu ketukan.

*   **Appearance:**
    *   Ukuran besar, menonjol.
    *   `background-color`: `--color-accent` (atau warna yang sangat kontras dan hangat).
    *   `color`: `--color-surface`
    *   `border-radius`: `--radius-full` (lingkaran) atau `--radius-lg`
    *   `font-h2` atau `font-h1` untuk teks "Hug" atau ikon hati besar (`--icon-xl`).
    *   `box-shadow`: `0 4px 12px rgba(255, 123, 156, 0.4)` (untuk efek "pop").
*   **Interaksi:** Animasi singkat saat ditekan (mis. `scale` kecil) dan umpan balik visual/haptik.

### 5.9. Cool-Down Room & Reconciliation Log

Ruang obrolan dan pencatatan untuk penyelesaian masalah.

*   **Chat Interface:**
    *   Mirip aplikasi perpesanan modern.
    *   **Pesan Pengguna:**
        *   `background-color`: `--color-primary` (lebih terang)
        *   `color`: `--color-surface`
        *   `border-radius`: `--radius-md` di 3 sisi, `--radius-sm` di sisi pengirim.
        *   `align-self`: `flex-end`
    *   **Pesan Pasangan:**
        *   `background-color`: `--color-secondary` (lebih terang)
        *   `color`: `--color-text`
        *   `border-radius`: `--radius-md` di 3 sisi, `--radius-sm` di sisi penerima.
        *   `align-self`: `flex-start`
    *   **Timestamp:** `--font-caption`, `color`: `--color-text-light`.
*   **Input Area:**
    *   `textarea` dengan `placeholder` "Tulis pesan Anda..."
    *   Tombol "Kirim" (`Icon Button` atau `Primary Button`).
*   **Reconciliation Log:**
    *   Bagian terpisah atau diintegrasikan sebagai "pesan khusus" di obrolan.
    *   Setiap entri log adalah `Card` dengan:
        *   Judul: `font-h4` (Ringkasan Masalah)
        *   Isi: `font-body` (Kesepakatan)
        *   Metadata: `font-caption` (Tanggal, Oleh siapa)
        *   Ikon: `Icon` (`--icon-md`) yang menunjukkan status (mis. `check-circle` untuk selesai).

### 5.10. Interactive Date Wheel (Roda Kencan Kustom)

Komponen visual dan interaktif untuk ide kencan.

*   **Visual:**
    *   Lingkaran besar yang terbagi menjadi beberapa segmen.
    *   Setiap segmen berisi ide kencan singkat (`font-body-sm`).
    *   Warna segmen: Variasi dari `--color-secondary` dan `--color-primary` untuk kontras.
*   **Interaksi:**
    *   Tombol "Putar Roda" (`Primary Button`).
    *   Animasi putaran yang halus.
    *   Hasil putaran ditampilkan dengan jelas setelah berhenti, mungkin dengan `Modal` atau `Toast`.
*   **Manajemen Ide:** Tombol "Tambah Ide" atau "Edit Ide" (`Secondary Button` atau `Icon Button`).

### 5.11. Time Capsule & Bucket List

Daftar item dengan status dan detail.

*   **List Item (Base):**
    *   `display`: `flex`, `align-items`: `center`, `justify-content`: `space-between`
    *   `padding`: `--spacing-sm` `--spacing-md`
    *   `border-bottom`: `1px solid --color-border` (untuk pemisah)
*   **Bucket List Item:**
    *   **Checkbox:** Standar, `color`: `--color-primary` saat dicentang.
    *   **Teks Item:** `font-body`, `text-decoration`: `line-through` saat selesai.
    *   **Aksi:** `Icon Button` (Edit, Hapus).
*   **Time Capsule Item:**
    *   **Teks Item:** `font-body`.
    *   **Tanggal Pembukaan:** `font-caption`, `color`: `--color-text-light`.
    *   **Status:** `Icon` gembok (`--icon-md`) untuk belum dibuka, `Icon` terbuka untuk sudah dibuka.
    *   **Aksi:** `Icon Button` (Lihat, Edit - jika belum terkunci).

### 5.12. Toast / Notifications

Pesan singkat, non-intrusif yang muncul dan menghilang secara otomatis.

*   **Appearance:**
    *   `background-color`: Tergantung jenis (mis. `--color-success` untuk sukses, `--color-info` untuk info).
    *   `color`: `--color-surface`
    *   `padding`: `--spacing-sm` `--spacing-md`
    *   `border-radius`: `--radius-sm`
    *   `position`: `fixed`, `top: 20px` atau `bottom: 20px`, `left: 50%`, `transform: translateX(-50%)`
    *   `z-index`: `1001`
    *   `box-shadow`: `0 2px 8px rgba(0, 0, 0, 0.1)`
*   **Teks:** `font-body-sm` atau `font-body`.
*   **Durasi:** Otomatis menghilang setelah 3-5 detik.

### 5.13. Loading States / Spinners

Indikator visual saat aplikasi sedang memproses atau memuat data.

*   **Appearance:**
    *   **Spinner:** Lingkaran berputar sederhana, `border-color`: `--color-primary` (transparan di satu sisi).
    *   **Ukuran:** `20px`, `32px`, `48px` (sesuai konteks).
    *   **Warna:** `--color-primary` atau `--color-text-light`.
*   **Penggunaan:**
    *   Di tengah halaman untuk pemuatan awal.
    *   Di dalam tombol saat aksi sedang diproses.
    *   Di dalam komponen saat data sedang diambil.