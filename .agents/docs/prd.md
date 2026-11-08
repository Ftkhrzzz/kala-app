# Dokumen PRD: Kala

## 1. Pendahuluan

### 1.1. Nama Proyek
Kala

### 1.2. Deskripsi Proyek
Kala adalah aplikasi web progresif (PWA) privat dan aman yang dirancang eksklusif untuk pasangan. Aplikasi ini berfungsi sebagai ruang aman (safe space) digital yang memungkinkan pasangan untuk merawat keintiman, berbagi emosi secara transparan, mengelola kenangan bersama, serta menyelesaikan konflik dengan kepala dingin tanpa gangguan eksternal. Kala bertujuan untuk memperkuat ikatan emosional dan memfasilitasi komunikasi yang sehat dalam hubungan berkomitmen.

### 1.3. Tujuan Proyek
*   Menyediakan platform yang sangat privat dan aman bagi pasangan untuk berinteraksi.
*   Memfasilitasi penyimpanan dan pengelolaan kenangan berharga (foto/video) secara terorganisir.
*   Membantu pasangan memantau dan memahami suasana hati serta "love tank" satu sama lain secara real-time.
*   Menawarkan mekanisme cepat untuk menyampaikan kebutuhan emosional (misalnya, "butuh pelukan").
*   Menyediakan alat terstruktur untuk mediasi konflik dan pencatatan resolusi.
*   Mendorong aktivitas kencan dan perencanaan masa depan bersama.

### 1.4. Audiens Target
Pasangan yang berkomitmen (Suami-Istri, Tunangan, atau hubungan serius jangka panjang lainnya) yang mencari ruang digital eksklusif untuk memperkuat hubungan mereka.

### 1.5. Batasan Proyek (In-Scope MVP)
Fitur-fitur yang akan dikembangkan dalam fase Minimum Viable Product (MVP) meliputi:
*   Keamanan Akses: Login Passcode 6-digit & Kunci Teks.
*   Private Vault Foto/Video: Galeri dengan folder Publik & Hidden Vault khusus.
*   Unified Mood & Love Tank Meter: Indikator perhatian dan status emosi harian bersama.
*   Emergency Hug Button: Tombol darurat satu ketukan untuk mengirim sinyal butuh pelukan.
*   Cool-Down Room & Reconciliation Log: Ruang penyelesaian masalah dan arsip kesepakatan.
*   Interactive Date Wheel: Roda kencan acak kustom.
*   Time Capsule & Bucket List: Daftar keinginan dan rencana masa depan bersama.

### 1.6. Batasan Proyek (Out-of-Scope MVP)
Fitur-fitur yang tidak akan dikembangkan dalam fase MVP, namun dapat dipertimbangkan untuk pengembangan selanjutnya:
*   Integrasi kalender eksternal (Google Calendar, Outlook).
*   Fitur obrolan (chat) terintegrasi.
*   Notifikasi push yang dapat dikustomisasi secara mendalam (selain notifikasi real-time dasar).
*   Analisis data hubungan yang mendalam atau laporan tren.
*   Fitur gamifikasi atau poin hadiah.

## 2. Konteks Bisnis & Kebutuhan Pengguna

### 2.1. Latar Belakang & Permasalahan
Dalam era digital saat ini, pasangan seringkali kesulitan menemukan ruang privat dan eksklusif untuk merawat hubungan mereka. Media sosial dan aplikasi komunikasi umum seringkali terlalu publik, rentan terhadap gangguan, atau tidak dirancang khusus untuk dinamika intim pasangan. Kebutuhan akan "safe space" yang aman untuk berbagi emosi, menyimpan kenangan tanpa khawatir privasi, dan menyelesaikan konflik dengan kepala dingin sangat tinggi. Kurangnya alat yang terstruktur untuk mengelola aspek-emosional dan praktis dalam hubungan dapat menyebabkan kesalahpahaman, perasaan diabaikan, atau konflik yang tidak terselesaikan.

### 2.2. Solusi
Kala hadir sebagai solusi komprehensif untuk mengatasi permasalahan tersebut. Dengan fokus pada privasi, keamanan, dan fungsionalitas yang dirancang khusus untuk pasangan, Kala menyediakan:
*   **Ruang Aman:** Lingkungan digital yang sepenuhnya privat dan eksklusif, jauh dari mata publik.
*   **Konektivitas Emosional:** Alat untuk memantau dan merespons kebutuhan emosional pasangan secara real-time.
*   **Manajemen Kenangan:** Tempat terpusat untuk menyimpan dan mengenang momen-momen berharga.
*   **Resolusi Konflik:** Mekanisme terstruktur untuk menyelesaikan perbedaan dan mencatat kesepakatan.
*   **Perencanaan Bersama:** Fitur untuk merencanakan kencan dan tujuan masa depan, memperkaya hubungan.

### 2.3. User Personas

#### Persona 1: Aisha - The Nurturer
*   **Nama:** Aisha (32 tahun)
*   **Pekerjaan:** Marketing Manager
*   **Status Hubungan:** Menikah, 5 tahun
*   **Tujuan:**
    *   Ingin menjaga keintiman dan romansa dalam pernikahannya di tengah kesibukan.
    *   Suka menyimpan kenangan manis (foto, video) dan ingin memiliki tempat yang aman untuk itu.
    *   Berharap pasangannya lebih peka terhadap perasaannya dan kebutuhan emosionalnya.
    *   Mencari cara yang lembut untuk menyelesaikan perselisihan tanpa emosi berlebihan.
*   **Frustrasi:**
    *   Merasa sulit untuk mengekspresikan kebutuhan emosional secara langsung.
    *   Khawatir privasi saat berbagi momen pribadi di platform umum.
    *   Lupa detail kencan atau momen penting karena kesibukan.
*   **Bagaimana Kala Membantu:**
    *   Menggunakan "Mood & Love Tank Meter" untuk menunjukkan perasaannya.
    *   Menggunakan "Emergency Hug Button" saat merasa butuh perhatian.
    *   Menyimpan foto dan video di "Private Vault" dengan tenang.
    *   Memanfaatkan "Cool-Down Room" untuk berdiskusi setelah emosi mereda.

#### Persona 2: Bima - The Problem Solver
*   **Nama:** Bima (34 tahun)
*   **Pekerjaan:** Software Engineer
*   **Status Hubungan:** Menikah, 5 tahun
*   **Tujuan:**
    *   Ingin memastikan pasangannya merasa dicintai dan diperhatikan.
    *   Mencari cara yang efektif dan logis untuk menyelesaikan konflik.
    *   Ingin lebih proaktif dalam merencanakan kencan dan aktivitas bersama.
    *   Menghargai privasi dan keamanan data.
*   **Frustrasi:**
    *   Kadang tidak menyadari perubahan suasana hati pasangannya.
    *   Kesulitan memulai percakapan serius setelah pertengkaran.
    *   Kekurangan ide kencan atau aktivitas baru.
    *   Khawatir data pribadi mereka disalahgunakan di aplikasi lain.
*   **Bagaimana Kala Membantu:**
    *   Memantau "Mood & Love Tank Meter" pasangannya untuk lebih peka.
    *   Menggunakan "Cool-Down Room" untuk diskusi terstruktur dan "Reconciliation Log" untuk mencatat kesepakatan.
    *   Menggunakan "Interactive Date Wheel" untuk mendapatkan ide kencan.
    *   Melihat "Time Capsule & Bucket List" untuk merencanakan masa depan.

## 3. Fitur & Fungsionalitas

### 3.1. Fitur Utama (MVP)

#### 3.1.1. Keamanan Akses (Login Passcode 6-digit & Kunci Teks)
*   **Deskripsi:** Mekanisme otentikasi ganda untuk memastikan hanya pasangan yang berhak yang dapat mengakses aplikasi.
*   **Fungsionalitas:**
    *   Pengguna mendaftar dengan email/akun standar, lalu membuat Passcode 6-digit.
    *   Setelah Passcode, pengguna juga dapat mengatur Kunci Teks (frasa rahasia) sebagai lapisan keamanan tambahan atau pemulihan.
    *   Mekanisme pairing dilakukan saat pendaftaran awal melalui kode undangan unik (invite code) atau tautan khusus yang menghubungkan dua UUID akun di database Supabase, memastikan eksklusivitas koneksi antar dua akun saja.
    *   Opsi untuk mengaktifkan biometrik (sidik jari/face ID) jika didukung perangkat.

#### 3.1.2. Private Vault Foto/Video (Public & Hidden Folder)
*   **Deskripsi:** Galeri pribadi dan aman untuk menyimpan kenangan visual pasangan.
*   **Fungsionalitas:**
    *   **Folder Publik:** Dapat diunggah dan dilihat oleh kedua pasangan. Ideal untuk kenangan bersama.
    *   **Hidden Vault:** Folder privat yang hanya dapat diakses oleh pemilik akun yang mengunggahnya, dilindungi oleh otentikasi ulang (misalnya, Passcode atau Kunci Teks terpisah). Ideal untuk menyimpan foto/video pribadi yang sangat sensitif.
    *   Mendukung unggahan foto dan video pendek.
    *   Penyimpanan dioptimalkan dengan kompresi ringan dan cloud storage (Supabase Storage) untuk efisiensi.
    *   Fitur pengorganisasian dasar (misalnya, tag, pencarian, sort by date).

#### 3.1.3. Unified Mood & Love Tank Meter
*   **Deskripsi:** Indikator visual bersama yang menunjukkan suasana hati dan "love tank" (tingkat perhatian/kasih sayang) masing-masing pasangan secara real-time.
*   **Fungsionalitas:**
    *   Setiap pasangan dapat memperbarui Mood (misalnya, senang, sedih, marah, netral) dan Love Tank mereka (skala 1-5 atau indikator visual).
    *   Perubahan akan langsung terlihat di perangkat pasangan secara real-time menggunakan Supabase Realtime / WebSockets.
    *   Tujuan untuk meningkatkan kesadaran emosional dan mendorong empati.

#### 3.1.4. Emergency Hug Button
*   **Deskripsi:** Tombol satu ketukan yang memungkinkan pengguna mengirim sinyal instan kepada pasangannya bahwa mereka membutuhkan dukungan emosional atau pelukan.
*   **Fungsionalitas:**
    *   Ketika ditekan, notifikasi real-time (in-app) akan muncul di perangkat pasangan, mungkin disertai ikon atau pesan singkat yang telah ditentukan (misalnya, "Aku butuh pelukan," "Aku merindukanmu").
    *   Tidak ada integrasi SMS/Email pihak ketiga untuk menjaga kesederhanaan dan kecepatan.

#### 3.1.5. Cool-Down Room & Reconciliation Log
*   **Deskripsi:** Ruang khusus untuk menyelesaikan konflik secara tenang dan mencatat kesepakatan yang dicapai.
*   **Fungsionalitas:**
    *   **Cool-Down Room:** Sebuah antarmuka di mana pasangan dapat menuliskan poin-poin masalah, perasaan, dan solusi yang diusulkan tanpa tekanan real-time. Ini adalah ruang bersama yang dapat diisi berdua.
    *   **Reconciliation Log:** Setelah diskusi (baik di dalam aplikasi atau secara langsung), pasangan dapat mencatat kesepakatan, kompromi, atau pelajaran yang dipetik dari konflik tersebut. Log ini bersifat permanen dan dapat diakses kembali sebagai referensi.
    *   Setiap entri log mencakup tanggal, topik, poin-poin utama, dan kesepakatan.

#### 3.1.6. Interactive Date Wheel (Roda Kencan Kustom)
*   **Deskripsi:** Fitur interaktif untuk membantu pasangan merencanakan kencan atau aktivitas bersama.
*   **Fungsionalitas:**
    *   Pasangan dapat menambahkan ide kencan atau aktivitas ke dalam roda kustom.
    *   Memutar roda secara acak untuk mendapatkan ide kencan spontan.
    *   Opsi untuk menandai ide yang sudah dilakukan atau favorit.

#### 3.1.7. Time Capsule & Bucket List
*   **Deskripsi:** Fitur untuk mencatat impian, tujuan, dan rencana masa depan bersama.
*   **Fungsionalitas:**
    *   **Bucket List:** Daftar keinginan dan tujuan yang ingin dicapai bersama (misalnya, liburan impian, belajar skill baru, membeli rumah). Dapat ditandai sebagai selesai.
    *   **Time Capsule:** Ruang untuk menulis surat, pesan, atau prediksi masa depan yang akan dibuka pada tanggal tertentu di masa mendatang.
    *   Kedua fitur ini bersifat shared space, dapat dilihat dan diisi berdua.

### 3.2. User Stories

#### Keamanan Akses
*   Sebagai pengguna baru, saya ingin mendaftar dan membuat passcode 6-digit, sehingga saya bisa mengamankan akun saya.
*   Sebagai pengguna, saya ingin menghubungkan akun saya dengan pasangan menggunakan kode undangan, sehingga kami memiliki ruang privat eksklusif.
*   Sebagai pengguna, saya ingin mengatur kunci teks sebagai cadangan, sehingga saya bisa memulihkan akses jika lupa passcode.

#### Private Vault Foto/Video
*   Sebagai pengguna, saya ingin mengunggah foto kenangan ke folder publik, sehingga pasangan saya juga bisa melihatnya.
*   Sebagai pengguna, saya ingin mengunggah foto pribadi ke Hidden Vault, sehingga hanya saya yang bisa mengaksesnya.
*   Sebagai pengguna, saya ingin melihat galeri foto/video dengan cepat, sehingga saya bisa bernostalgia dengan mudah.

#### Unified Mood & Love Tank Meter
*   Sebagai pengguna, saya ingin memperbarui Mood saya, sehingga pasangan saya tahu bagaimana perasaan saya.
*   Sebagai pengguna, saya ingin melihat Love Tank pasangan saya secara real-time, sehingga saya bisa lebih peka terhadap kebutuhannya.

#### Emergency Hug Button
*   Sebagai pengguna, saya ingin menekan tombol darurat pelukan, sehingga pasangan saya segera tahu saya butuh dukungan.
*   Sebagai pasangan, saya ingin menerima notifikasi instan saat pasangan saya menekan tombol pelukan, sehingga saya bisa merespons dengan cepat.

#### Cool-Down Room & Reconciliation Log
*   Sebagai pengguna, saya ingin menuliskan perasaan saya di Cool-Down Room setelah pertengkaran, sehingga saya bisa mengutarakan pikiran dengan tenang.
*   Sebagai pengguna, saya ingin mencatat kesepakatan dari diskusi di Reconciliation Log, sehingga kami memiliki referensi solusi konflik di masa depan.

#### Interactive Date Wheel
*   Sebagai pengguna, saya ingin menambahkan ide kencan ke roda kustom, sehingga kami punya banyak pilihan aktivitas.
*   Sebagai pengguna, saya ingin memutar roda kencan, sehingga kami bisa mendapatkan ide kencan yang spontan.

#### Time Capsule & Bucket List
*   Sebagai pengguna, saya ingin menambahkan impian kami ke Bucket List, sehingga kami punya tujuan bersama.
*   Sebagai pengguna, saya ingin menulis pesan untuk Time Capsule, sehingga kami bisa mengenang masa lalu di masa depan.

## 4. Desain & Antarmuka Pengguna (UX/UI)

### 4.1. Filosofi Desain
Kala akan mengadopsi gaya desain yang **Bersih & Sederhana (Minimalis)**. Fokus pada estetika yang menenangkan, navigasi yang intuitif, dan elemen visual yang tidak mengganggu, menciptakan pengalaman pengguna yang damai dan fokus.

### 4.2. Prinsip UX
*   **Keamanan & Privasi:** Desain akan secara eksplisit mengkomunikasikan fitur keamanan dan privasi data.
*   **Intuitif:** Antarmuka yang mudah dipahami dan digunakan oleh semua kalangan, bahkan yang tidak terlalu tech-savvy.
*   **Konektivitas Emosional:** Elemen desain yang mendorong empati dan komunikasi yang sehat.
*   **Fokus:** Menghindari elemen yang tidak perlu untuk menjaga fokus pada interaksi pasangan.
*   **Konsisten:** Penggunaan pola desain yang konsisten di seluruh aplikasi.

### 4.3. Alur Pengguna Utama (High-Level)
1.  **Pendaftaran & Pairing:**
    *   Registrasi akun (email/password).
    *   Pembuatan Passcode & Kunci Teks.
    *   Input kode undangan atau klik tautan khusus untuk pairing dengan pasangan.
    *   Verifikasi pairing.
2.  **Akses Aplikasi & Navigasi:**
    *   Login dengan Passcode.
    *   Halaman utama/dashboard menampilkan Mood & Love Tank Meter, akses cepat ke fitur utama.
    *   Navigasi bar/menu untuk berpindah antar fitur (Vault, Cool-Down Room, Date Wheel, dll.).
3.  **Interaksi Fitur Utama:**
    *   **Vault:** Unggah, lihat, atur foto/video; akses Hidden Vault dengan otentikasi ulang.
    *   **Mood & Love Tank:** Pilih status mood/level love tank; lihat status pasangan.
    *   **Hug Button:** Tekan tombol; notifikasi instan ke pasangan.
    *   **Cool-Down Room:** Tulis entri; baca entri pasangan; buat Reconciliation Log.
    *   **Date Wheel:** Tambah ide; putar roda; lihat hasil.
    *   **Time Capsule/Bucket List:** Tambah entri; lihat daftar; tandai selesai.

## 5. Persyaratan Non-Fungsional

### 5.1. Kinerja
*   **Responsivitas:** Aplikasi harus responsif dan cepat dimuat di berbagai perangkat (desktop, tablet, mobile) berkat PWA dan Next.js.
*   **Real-time:** Pembaruan data (Mood, Love Tank, Emergency Hug) harus terjadi secara instan (kurang dari 1 detik) melalui WebSockets.
*   **Kecepatan Unggah:** Unggahan media harus efisien, dengan indikator progres yang jelas.

### 5.2. Keamanan
*   **Enkripsi Data In-Transit:** Semua komunikasi antara klien dan server harus dienkripsi menggunakan HTTPS/SSL standar industri (disediakan oleh Vercel).
*   **Enkripsi Data At-Rest:** Data yang disimpan di database PostgreSQL dan Supabase Storage akan dilindungi oleh kebijakan keamanan basis data dan Private Bucket Storage, memastikan enkripsi penyimpanan yang kuat.
*   **Otentikasi:** Implementasi otentikasi yang kuat (Passcode 6-digit, Kunci Teks, opsional biometrik).
*   **Otorisasi:** Kontrol akses berbasis peran (hanya dua pengguna yang terhubung) untuk memastikan data hanya dapat diakses oleh pasangan yang sah.
*   **Vulnerability Management:** Rutin melakukan pembaruan dependensi dan praktik keamanan terbaik.

### 5.3. Skalabilitas
*   **Data Volume:** Sistem harus mampu menangani volume data moderat (ratusan foto dan beberapa video pendek berukuran sedang per pasangan) dengan pertumbuhan pengguna yang stabil. Supabase dan PostgreSQL dipilih untuk mendukung skalabilitas ini.
*   **Pengguna:** Arsitektur harus mendukung penambahan jumlah pasangan yang signifikan tanpa penurunan kinerja yang berarti.

### 5.4. Reliabilitas
*   **Uptime:** Target uptime server minimal 99.9%.
*   **Integritas Data:** Mekanisme backup dan recovery data yang teratur untuk mencegah kehilangan data.
*   **Penanganan Error:** Aplikasi harus dapat menangani error dengan elegan dan memberikan umpan balik yang informatif kepada pengguna.

### 5.5. Kompatibilitas
*   **Browser:** Kompatibel dengan browser modern utama (Chrome, Firefox, Safari, Edge) di desktop dan perangkat seluler.
*   **PWA:** Berfungsi sebagai PWA yang dapat diinstal di perangkat seluler dan desktop.

### 5.6. Aksesibilitas
*   Desain akan mempertimbangkan standar aksesibilitas dasar (misalnya, kontras warna yang memadai, ukuran font yang dapat dibaca, navigasi keyboard dasar).

### 5.7. Offline Capability
*   Sebagai PWA, aplikasi akan menggunakan Service Worker untuk caching aset antarmuka (UI) agar tetap responsif dan dapat diakses saat offline.
*   Namun, interaksi data real-time dan sinkronisasi data (Love Tank, Vault, dll.) memerlukan koneksi internet aktif.

### 5.8. Privasi Data
*   **Kepemilikan Data Pengguna:** Data yang diunggah dan dibuat sepenuhnya milik pengguna.
*   **Kerahasiaan:** Data tidak akan diperjualbelikan, dibagikan kepada pihak ketiga, atau digunakan untuk pelacakan/iklan. Kebijakan privasi yang jelas akan diimplementasikan.
*   **Anonimitas:** Data penggunaan (misalnya, metrik fitur) akan dianonimkan jika digunakan untuk analisis internal.

## 6. Arsitektur & Teknologi

### 6.1. Tech Stack
*   **Frontend:** Next.js (React)
    *   Memungkinkan rendering sisi server (SSR) dan generasi situs statis (SSG) untuk kinerja optimal dan SEO (jika diperlukan di masa depan).
    *   Pengembangan PWA yang efisien.
*   **Backend:** Supabase (Backend-as-a-Service)
    *   Menyediakan API real-time, otentikasi, dan database secara terintegrasi.
    *   Mengurangi waktu pengembangan backend.
*   **Database:** PostgreSQL (dikelola oleh Supabase)
    *   Database relasional yang kuat, andal, dan skalabel.
    *   Mendukung kebijakan keamanan baris (Row Level Security/RLS) untuk kontrol akses data yang granular.
*   **Penyimpanan Media:** Supabase Storage (Private Buckets)
    *   Penyimpanan objek yang aman untuk foto dan video.
    *   Terintegrasi dengan RLS PostgreSQL untuk kontrol akses yang ketat.
*   **Deployment:** Vercel
    *   Platform deployment yang dioptimalkan untuk Next.js.
    *   Menyediakan CDN, SSL/HTTPS otomatis, dan deployment yang cepat.

### 6.2. Mekanisme Real-time
*   Aplikasi akan memanfaatkan fitur **Supabase Realtime** yang dibangun di atas WebSockets.
*   Ini memungkinkan pembaruan data instan di seluruh perangkat pasangan untuk fitur seperti Mood & Love Tank Meter dan Emergency Hug Button, tanpa perlu polling atau integrasi pihak ketiga yang kompleks.

### 6.3. Penyimpanan Data
*   **Data Struktural (metadata, log, daftar):** Disimpan di PostgreSQL.
*   **Data Media (foto, video):** Disimpan di Supabase Storage menggunakan **Private Buckets**. Akses ke bucket ini akan dikelola melalui kebijakan keamanan Supabase Storage dan RLS PostgreSQL, memastikan bahwa hanya pasangan yang terhubung yang dapat mengakses media mereka.

### 6.4. Mekanisme Pairing
*   Saat pendaftaran, pengguna akan menerima UUID unik.
*   Proses pairing melibatkan pembuatan kode undangan unik atau tautan khusus.
*   Ketika pasangan lain menggunakan kode/tautan tersebut, sistem akan menghubungkan kedua UUID di database Supabase, membentuk entitas "pasangan" yang eksklusif.
*   Semua data bersama akan terkait dengan ID pasangan ini, memastikan data hanya dapat diakses oleh kedua akun yang terhubung.

## 7. Metrik Keberhasilan (High-Level)

*   **Engagement Rate:** Persentase pasangan yang aktif menggunakan aplikasi setidaknya 3 kali seminggu.
*   **Retention Rate:** Persentase pasangan yang tetap aktif setelah 1 bulan, 3 bulan, dan 6 bulan.
*   **Feature Adoption:** Tingkat penggunaan fitur-fitur utama (misalnya, berapa sering Mood diperbarui, Vault diisi, Hug Button ditekan).
*   **Feedback Pengguna:** Umpan balik positif dari pengguna mengenai privasi, keamanan, dan dampak positif pada hubungan mereka.

## 8. Rencana Rilis (High-Level)

*   **Fase 1 (MVP):** Fokus pada implementasi semua fitur yang tercantum dalam "Batasan Proyek (In-Scope MVP)" dengan prioritas tertinggi pada keamanan dan fungsionalitas inti.
*   **Pengujian Internal:** Pengujian ekstensif oleh tim pengembang dan tim QA.
*   **Uji Beta Tertutup:** Rilis terbatas kepada sekelompok kecil pasangan untuk pengujian dan pengumpulan umpan balik.
*   **Rilis Publik:** Peluncuran aplikasi PWA secara luas setelah semua bug kritis teratasi dan umpan balik beta diintegrasikan.
*   **Iterasi Berkelanjutan:** Pengembangan fitur tambahan dan peningkatan berdasarkan umpan balik pengguna dan analisis metrik.

## 9. Lampiran

*   (Akan ditambahkan di kemudian hari: Wireframes, Mockups UI, Diagram Arsitektur Teknis Detail, dll.)