# Personal Command Center

**Personal Command Center** adalah aplikasi web produktivitas pribadi berbasis **Next.js (App Router) + TypeScript** yang dirancang untuk di-deploy langsung ke **Vercel**. Aplikasi ini menyatukan tiga modul inti dalam satu antarmuka responsif berdesain **Hybrid Liquid Glass + Soft Light Neumorphism** dengan **tema terang/gelap**, kartu responsif, bayangan pill yang mengikuti bentuk rounded, dan animasi bertahap yang lembut:

1. **Pelacak Keuangan Pribadi** — Pencatatan pemasukan, pengeluaran, tabungan, **Saldo Keseluruhan (lintas bulan)**, saldo & rasio tabungan **per bulan (`YYYY-MM`)**, filter cepat riwayat, dan estimasi sisa budget mingguan.
2. **Daily Activity Tracker** — Manajemen rutinitas & target harian **per tanggal (`YYYY-MM-DD`)** dengan progress bar animatif, filter kategori, durasi, dan checklist *optimistic UI*.
3. **Radar Tren Dunia** — Agregator berita RSS gratis (tanpa API berita berbayar) dalam 6 kategori (**Global & Wilayah**, **Kampus & Riset**, **Teknologi & Engineering**, **Big Tech & AI**, **Industri & Manufaktur**, **Saham**), filter geopolitik per kawasan, *round-robin source balancing*, dan ringkasan AI berbasis **Google Gemini 3.1 Flash-Lite**.

---

## Daftar Isi

1. [Arsitektur Aplikasi](#1-arsitektur-aplikasi)
2. [Sistem Desain & Animasi](#2-sistem-desain--animasi)
3. [Alur Interaksi Data](#3-alur-interaksi-data)
4. [Daftar Sumber Berita Radar Tren](#4-daftar-sumber-berita-radar-tren)
5. [Skema Database (Supabase PostgreSQL)](#5-skema-database-supabase-postgresql)
6. [Struktur Proyek & File Penting](#6-struktur-proyek--file-penting)
7. [Referensi Endpoint API](#7-referensi-endpoint-api)
8. [Panduan Kustomisasi Cepat](#8-panduan-kustomisasi-cepat)
9. [Menjalankan Lokal & Deploy ke Vercel](#9-menjalankan-lokal--deploy-ke-vercel)

Panduan tampilan: [Tema terang dan gelap](#tema-terang-dan-gelap) · [Ritme animasi](#ritme-animasi) · [Bayangan rounded pada filter](#bayangan-rounded-pada-filter).

---

## 1. Arsitektur Aplikasi

Aplikasi ini menggunakan arsitektur **Modular Monolith** di atas **Next.js App Router**:

- **Satu repositori & satu unit deploy:** Frontend UI (`app/page.tsx`, `components/*`) dan Backend API (`app/api/*`) hidup dalam satu proyek Next.js dan berbagi kontrak tipe TypeScript (`lib/types.ts`).
- **Terisolasi per modul:** Domain Keuangan, Daily Activity, dan Radar Tren dipisah bersih pada sisi komponen maupun API Route Handler.
- **Serverless + Managed Services di Production:**
  - Di **Vercel**, setiap Route Handler di `app/api/*` dieksekusi sebagai Serverless Function independen.
  - **Supabase (PostgreSQL)** mengelola persistensi data keuangan dan aktivitas.
  - **Google Gemini API (`gemini-3.1-flash-lite`)** dipanggil ketat di sisi server hanya untuk meringkas headline berita.
  - **RSS Feeds** diambil langsung oleh server menggunakan `rss-parser` dengan *in-flight timeout* dan caching Next.js (`revalidate = 1800`).

```mermaid
flowchart LR
  User["Browser / Client UI<br/>(React Client Components)"]

  subgraph NextApp["Next.js App Router — Modular Monolith (Vercel)"]
    MW["middleware.ts<br/>(PIN Gate + 24h Signed Cookie)"]
    UI["CommandCenter.tsx & /unlock<br/>Finance · Activity · NewsRadar"]
    API_Auth["/api/auth/login & /logout"]
    API_Fin["/api/transactions<br/>/api/transactions/[id]"]
    API_Act["/api/activities<br/>/api/activities/[id]"]
    API_News["/api/news<br/>(?category, ?region, ?source)<br/>revalidate: 1800s"]
    API_AI["/api/news/summarize"]
  end

  subgraph External["Layanan Eksternal (Server-Only Access)"]
    SB[("Supabase PostgreSQL<br/>transactions & daily_activities<br/>(RLS Enabled)")]
    RSS["Multi-Source RSS Feeds<br/>(Global, Kampus, Big Tech, Pasar)<br/>Promise.allSettled + Round-Robin"]
    Gemini["Google Gemini API<br/>(gemini-3.1-flash-lite)<br/>JSON Bullet Summary"]
  end

  User <--> MW
  MW <--> UI
  UI <-->|"POST PIN / Logout"| API_Auth
  UI <-->|"fetch JSON"| API_Fin
  UI <-->|"fetch JSON"| API_Act
  UI <-->|"fetch JSON"| API_News
  UI <-->|"POST headlines"| API_AI

  API_Fin <-->|"SUPABASE_SERVICE_ROLE_KEY"| SB
  API_Act <-->|"SUPABASE_SERVICE_ROLE_KEY"| SB
  API_News <-->|"rss-parser"| RSS
  API_AI <-->|"GEMINI_API_KEY"| Gemini
```

### Prinsip Keamanan

- **Zero Client Secret Exposure:** `SUPABASE_SERVICE_ROLE_KEY`, `GEMINI_API_KEY`, dan `APP_ACCESS_PIN` tidak pernah menggunakan prefix `NEXT_PUBLIC_` dan tidak pernah masuk ke bundle browser.
- **Kunci Akses PIN + Signed HttpOnly Cookie (24 Jam):** Saat `APP_ACCESS_PIN` diset di environment variable, `middleware.ts` otomatis mengunci seluruh halaman dan seluruh endpoint `/api/*`. Pengguna diarahkan ke Lock Screen Liquid Glass (`/unlock`) dan diberi cookie sesi `pcc_session` bertanda tangan HMAC-SHA256 (`HttpOnly`, `Secure`, `SameSite=Lax`) berlaku **1 hari (24 jam)**, serta tombol **Kunci (`Lock`)** di Navbar untuk logout kapan saja.
- **Database Guardrail (RLS):** Row Level Security diaktifkan pada semua tabel tanpa policy anon/publik. Akses baca/tulis hanya valid melalui `getSupabaseAdmin()` di sisi server (`lib/supabase.ts` juga memiliki proteksi runtime jika terpanggil di client).

---

## 2. Sistem Desain & Animasi

Gaya visual menggunakan **Liquid Glass + Soft Light Neumorphism**, Tailwind CSS, dan CSS native tanpa tambahan library animasi. Aturan tampilan berada di `app/globals.css`; latar dan sorotan interaktif dikelola oleh `components/GlassAtmosphere.tsx`.

- **Latar dan atmosfer:** gradien biru pucat (`#f3f6fc` → `#e1eaf5`), tiga ambient orbs biru/indigo/teal yang bergerak perlahan, serta garis halo transparan. Komponen atmosfer digunakan bersama oleh dashboard dan halaman PIN.
- **Liquid glass:** panel transparan dengan blur, saturasi, pantulan diagonal, tepi cahaya, dan bayangan berlapis. Kelas utamanya adalah `.liquid-glass`, `.liquid-glass-interactive`, `.liquid-glass-nav`, dan `.liquid-glass-ai`.
- **Sorotan mengikuti kursor:** kartu `.liquid-glass-interactive` memiliki pantulan radial yang mengikuti posisi pointer melalui `requestAnimationFrame` dan variabel `--glass-x` / `--glass-y`. Efek pointer berjalan pada perangkat dengan kemampuan hover dan pointer presisi, serta dinonaktifkan saat reduced motion aktif.
- **Neumorphism:** `.neu-card`, `.neu-card-sm`, `.neu-btn`, dan `.neu-btn-primary` memberi kedalaman pada formulir serta tombol. `.neu-inset`, `.neu-input`, dan `.neu-tab-active` membentuk permukaan cekung untuk input, track, dan pilihan aktif. Tombol utama memiliki kilau saat hover dan umpan balik saat ditekan.
- **Kategori Radar Tren:** enam kartu dalam grid dua kolom di ponsel dan tiga kolom pada layar menengah ke atas. Setiap kartu menampilkan ikon, judul tanpa pemotongan, fokus liputan, serta jumlah sumber yang dikonfigurasi. Kategori aktif ditandai warna biru, tanda centang, dan garis gradien; pilihan dibaca melalui `aria-pressed`.
- **Navigasi:** navbar kaca menempel saat scroll, dengan indikator aktif `.nav-indicator` yang bergeser selama 540 ms. Tata letak bertumpuk pada ponsel/tablet dan sejajar pada layar `lg+`.
- **Animasi:** menggunakan dua kurva gerak bersama, `--ease-fluid` untuk perlambatan gerakan dan `--ease-gentle` untuk perubahan cahaya/bayangan. Navbar dan kartu muncul bertahap, ikon kategori merespons pilihan dengan gerakan singkat, dan kilau progress diberi jeda agar tampil tenang. Rincian durasi ada pada tabel di bawah.
- **Responsif:** Radar Tren menggunakan grid 1/2/3 kolom. Empat kartu metrik Keuangan memakai 1/2/4 kolom; formulir dan riwayat sejajar pada desktop. Filter sumber, wilayah, dan aktivitas bisa digeser horizontal pada ponsel dan membungkus pada layar lebih lebar.
- **Aksesibilitas:** mendukung `prefers-reduced-motion`, indikator fokus keyboard, tautan **Langsung ke konten**, dan status navigasi `aria-current`. Efek hover mengangkat kartu dinonaktifkan pada perangkat tanpa hover. Browser tanpa `backdrop-filter` mendapat latar panel solid.

### Tema Terang dan Gelap

Dashboard dan halaman PIN mendukung dua pilihan tema: **terang** dan **gelap**. Keduanya memakai liquid glass dan neumorphism; dark mode menggunakan latar navy, kaca kebiruan, pantulan redup, dan bayangan yang lebih gelap. Warna teks, input, badge status, kartu kategori, filter pill, serta ringkasan AI ikut menyesuaikan.

**Cara menggunakan:**

1. Klik tombol **bulan** di sebelah **Kunci aplikasi** untuk mengaktifkan mode gelap.
2. Klik tombol **matahari** pada posisi yang sama untuk kembali ke mode terang. Tombol tersedia pada navbar ponsel maupun desktop, serta di pojok kanan atas halaman PIN.
3. Pilihan langsung berlaku untuk seluruh modul. Jika penyimpanan browser tersedia, pilihan tetap digunakan setelah refresh dan ketika mengunci atau membuka aplikasi kembali pada origin yang sama.

| Kondisi | Perilaku tema |
| :--- | :--- |
| Belum ada pilihan tersimpan | Mengikuti `prefers-color-scheme` perangkat, termasuk saat pengaturan sistem berubah |
| Pengguna memilih lewat tombol | Menyimpan `light` atau `dark` pada key `pcc-theme` di `localStorage`; pilihan manual mengesampingkan tema perangkat |
| Tema diubah pada tab browser lain | Diterapkan melalui event `storage` pada tab dengan origin yang sama |
| Penyimpanan browser diblokir | Tombol tetap berfungsi selama halaman aktif; pilihan tidak bertahan setelah reload |
| Preferensi dihapus atau nilainya tidak valid | Kembali mengikuti tema perangkat |

Untuk kembali mengikuti perangkat, hapus key `pcc-theme` melalui **DevTools → Application/Storage → Local Storage**, lalu muat ulang halaman. Tombol tema bergantian antara terang dan gelap; tidak menyediakan pilihan otomatis ketiga. Preferensi disimpan lokal di browser, sehingga tidak disinkronkan melalui akun atau antarperangkat.

**Implementasi:**

- `lib/theme.ts` menyediakan `resolveTheme`, `THEME_STORAGE_KEY`, dan `themeInitScript`.
- `app/layout.tsx` menjalankan skrip awal untuk menerapkan kelas `dark` sebelum tampilan halaman, lalu membungkus halaman dengan `ThemeProvider`. `suppressHydrationWarning` pada elemen HTML mengakomodasi kelas tema yang diterapkan sebelum hidrasi.
- `components/ThemeProvider.tsx` mengelola state, pilihan tersimpan, perubahan tema sistem, serta sinkronisasi antartab. `components/ThemeToggle.tsx` menyediakan tombol bulan/matahari dengan label aksesibel dan `aria-pressed`.
- `components/Navbar.tsx` menggunakan `NavbarActions` untuk menempatkan tombol tema berdampingan dengan tombol kunci pada kedua tata letak responsif.
- `tailwind.config.ts` memakai `darkMode: "class"`. Permukaan, pantulan, dan bayangan diatur melalui `html.dark` pada `app/globals.css`; warna komponen menggunakan varian `dark:`. `color-scheme` juga menyesuaikan kontrol native, termasuk input tanggal.
- Ikon bulan/matahari bertransisi mengikuti kelas tema; pengaturan reduced motion tetap berlaku.

Dark mode tidak memerlukan environment variable, endpoint API, atau perubahan skema database tambahan.

### Ritme Animasi

| Elemen | Kelas / keyframe | Durasi dan perilaku |
| :--- | :--- | :--- |
| Navbar | `.animate-nav-enter` / `navbarArrive` | 700 ms; memudar masuk dengan geser vertikal 6 px dari atas |
| Pergantian modul | `.animate-view-enter` / `viewEnter` | 480 ms; memudar masuk dengan geser 8 px |
| Kartu dan item daftar | `.animate-card-in` / `cardIn` | 600 ms; memudar masuk dengan geser 8 px |
| Kelompok konten | `.module-stack` | 620 ms; empat blok awal setelah heading diberi jeda 48/96/144/192 ms |
| Enam kartu kategori | `.radar-category.animate-card-in` | Jeda masuk bertambah 40 ms per kartu, dari 0 hingga 200 ms |
| Ikon kategori aktif | `iconSettle` | 420 ms; skala dan rotasi kecil yang kembali ke posisi semula |
| Indikator navbar | `.nav-indicator` | 540 ms; bergeser mengikuti pilihan modul |
| Hover kartu kaca | `.liquid-glass-interactive` | Transisi 420 ms; kartu terangkat 2 px |
| Tombol | `.neu-btn`, `.neu-btn-primary` | Transisi 280 ms; respons tekan dipercepat menjadi 120 ms |
| Kilau tombol utama | `.neu-btn-primary::after` | 1000 ms saat hover atau fokus keyboard |
| Loading | `.shimmer-skeleton` / `shimmerSlide` | Siklus 2 detik selama skeleton ditampilkan |
| Kilau progress | `.progress-sheen` / `progressGlint` | Siklus 7 detik; diam pada 65% awal siklus sebelum kilau melintas |
| Ambient orbs | `orbFloat`, `orbFloatReverse` | Siklus biru/indigo/teal 32/38/42 detik dengan gerakan kecil |

Animasi masuk memakai `animation-fill-mode: backwards` agar gaya awal berlaku selama jeda dan tidak menahan transformasi setelah selesai. Efek masuk menggunakan opacity dan translate, sementara kilau memakai transform serta opacity. Dengan `prefers-reduced-motion: reduce`, animasi dan transisi di dalam `.command-canvas` dinonaktifkan, termasuk navbar, ikon, skeleton, dan kilau progress.

### Bayangan Rounded pada Filter

Filter aktivitas, jenis transaksi pada riwayat Keuangan, wilayah, dan sumber berita memakai `.filter-chip-strip`. Wadah scroll memiliki padding vertikal `0.75rem` dan horizontal `0.625rem`, dengan margin negatif yang sepadan agar bayangan dan indikator fokus memiliki ruang tanpa menggeser posisi tombol.

Tombol filter menggunakan radius pill `9999px`. Bayangan luar pada keadaan normal/hover dibuat lebih rapat, sementara keadaan aktif/tertekan menggunakan bayangan inset yang lebih lembut. Pada ponsel, filter tetap bisa digeser horizontal; pembungkusan pada layar lebih lebar mengikuti tata letak masing-masing modul. Saat menyesuaikan styling, pertahankan ruang di dalam scrollport agar bayangan tidak terpotong menjadi tepi lurus.

---

## 3. Alur Interaksi Data

### A. Modul 1 — Pelacak Keuangan Pribadi (`/api/transactions`)

- **Cakupan Waktu:** Kombinasi **Keseluruhan (all-time)** + **Per Bulan (`YYYY-MM`)**. Server menjalankan query transaksi bulan berjalan dan query total lintas semua bulan secara paralel (`Promise.all`).
- **Perhitungan Server-Side:**
  - `overallBalance` & `overallSaving`: sisa saldo dan total tabungan keseluruhan lintas semua bulan.
  - `totalIncome`, `totalExpense`, `totalSaving`, `balance`: ringkasan khusus bulan yang dipilih.
  - `savingRatioPercent = round((totalSaving / totalIncome) * 100, 1)`
  - `weeklyBudgetRemaining = balance / sisa_minggu_bulan_ini`
- **Mutasi & Filter:** `POST /api/transactions` memvalidasi tipe (`income | expense | saving`), kategori, dan nominal bulat positif; `DELETE /api/transactions/[id]` menghapus item secara optimistic lalu menyinkronkan ulang ringkasan. UI dilengkapi filter cepat (`Semua`, `Keluar`, `Masuk`, `Tabung`).

### B. Modul 2 — Daily Activity Tracker (`/api/activities`)

- **Cakupan Waktu:** **Per hari (`YYYY-MM-DD`)** dengan navigasi *Hari Sebelumnya / Hari Ini / Hari Berikutnya* dan *date picker*.
- **Optimistic UI + Rollback:** Saat checkbox dicentang (`todo` ↔ `done`), status diubah (`todo → in_progress → done`), atau item dihapus, tampilan & progress bar langsung diperbarui seketika sambil mengirim `PATCH` / `DELETE` ke Supabase. Jika request gagal, state otomatis kembali ke kondisi sebelumnya.
- **Ringkasan Harian:** Menghitung `total`, `doneCount`, `completionPercent`, dan `totalDurationMinutes`.

### C. Modul 3 — Radar Tren Dunia (`/api/news` & `/api/news/summarize`)

- **Pengambilan paralel:** server mengambil feed dengan `Promise.allSettled` dan timeout 8 detik per sumber. Sumber yang gagal diakses, gagal diparsing, atau tidak menghasilkan artikel valid masuk ke `failedSources`; sumber lainnya tetap ditampilkan.
- **Mode Semua Sumber:** server mengambil hingga 2 artikel per sumber untuk kategori dengan ≥ 8 sumber, 3 artikel untuk 4–7 sumber, dan 6 artikel untuk kategori yang lebih kecil. Artikel digabung secara round-robin, judul duplikat dibuang, lalu hasil diurutkan berdasarkan tanggal publikasi terbaru.
- **Batas gabungan:** kategori dengan ≥ 8 sumber memakai `Math.max(12, sources.length)`; kategori lain dibatasi 10 artikel. Konfigurasi saat ini membatasi **Kampus & Riset hingga 22 artikel**, **Teknologi & Engineering hingga 15 artikel**, **Big Tech & AI hingga 18 artikel**, **Industri & Manufaktur hingga 14 artikel**, serta Global & Wilayah dan Saham hingga 10 artikel. Jumlah aktual dapat lebih sedikit jika ada sumber gagal, feed kosong, atau judul duplikat.
- **Perpindahan kategori:** respons pemuatan lama diabaikan ketika pengguna berganti pilihan, dan daftar sumber dikosongkan saat berpindah kategori/wilayah agar chip sebelumnya tidak tertinggal.
- **Filter sumber:** memilih satu chip mengambil hingga **10 artikel** dari sumber tersebut. Saat hasil terfilter dimuat, UI mempertahankan daftar chip sumber dari pemuatan mode Semua Sumber.
- **Cache:** pengambilan feed memakai `revalidate: 1800`. Respons API juga mengirim `s-maxage=1800, stale-while-revalidate=300`. Pembaruan berlangsung ketika ada permintaan dan cache direvalidasi; tidak ada jadwal polling otomatis di browser. Tombol refresh memuat API kembali, tetapi tidak memaksa penghapusan cache server/CDN.
- **Ringkasan AI:** UI mengirim headline yang sedang tampil; server hanya memproses **12 headline pertama**, termasuk saat mode gabungan Kampus & Riset berisi 22 artikel. Model utama `gemini-3.1-flash-lite` memiliki fallback `gemini-3.5-flash-lite` untuk kondisi error yang ditangani kode, termasuk `503`, `UNAVAILABLE`, dan `404`. Output berupa JSON berisi **3–5 poin Bahasa Indonesia**, dengan `maxOutputTokens: 512`. Hasil disimpan di memori UI menurut kategori, wilayah, dan sumber selama komponen tetap terpasang. Waktu respons bergantung pada layanan Gemini.

---

## 4. Daftar Sumber Berita Radar Tren

Konfigurasi sumber, URL feed, nama chip, dan metadata kategori berada di `lib/rss-sources.ts`. Jumlah berikut adalah sumber yang dikonfigurasi; sumber yang berhasil dimuat dikembalikan melalui `sourcesUsed`.

| Kategori | Key API | Jumlah sumber | Batas mode Semua Sumber |
| :--- | :--- | ---: | ---: |
| Global & Wilayah | `umum` | 3 per wilayah | 10 artikel |
| Kampus & Riset | `riset` | 22 (21 kampus) | 22 artikel |
| Teknologi & Engineering | `teknologi` | 15 | 15 artikel |
| Big Tech & AI | `bigtech` | 18 | 18 artikel |
| Industri & Manufaktur | `manufaktur` | 14 | 14 artikel |
| Saham | `saham` | 2 | 10 artikel |

### Global & Wilayah

| Wilayah (`region`) | Sumber |
| :--- | :--- |
| `semua` | BBC World, Antara News, Kompas |
| `timur_tengah` | BBC Middle East, Al Jazeera, Google News Timur Tengah |
| `china` | SCMP China, BBC Asia, Google News China |
| `amerika` | BBC US & Canada, NPR News, Google News Amerika |
| `eropa` | BBC Europe, Euronews, Google News Eropa |

**Kompas** menggunakan Google News dengan filter `site:kompas.com` dan rentang 7 hari terakhir. Penggantian ini dilakukan karena endpoint RSS sebelumnya mengembalikan HTTP 403 saat pengujian. Artikel dari feed perantara dapat menggunakan tautan Google News yang mengarah ke penerbit.

### Kampus & Riset — 21 kampus, 22 sumber

Filter mengikuti urutan tabel berikut, dengan **Semua Sumber** tetap di awal. Urutan merupakan kurasi editorial untuk memprioritaskan pengaruh luas dalam teknologi, computer science, AI, dan engineering; bukan peringkat resmi atau hasil perhitungan skor. Kekuatan tiap kampus berbeda menurut bidang dan periode penilaian. Konfigurasi urutan berada pada `RSS_SOURCES.riset`; UI mempertahankan urutan tersebut untuk sumber yang berhasil dimuat.

Label kampus disederhanakan menjadi **MIT**, **Stanford**, **Oxford**, dan **NUS Singapore**. Nama tampilan memakai properti `label` pada konfigurasi sumber; `name` tetap menjadi identitas untuk parameter API `source`, pencocokan cache, dan pengurutan.

| Kampus / kanal | Nama pada filter |
| :--- | :--- |
| Massachusetts Institute of Technology | MIT |
| Stanford University | Stanford |
| University of California, Berkeley (BAIR Blog) | UC Berkeley - BAIR |
| University of California, Berkeley (Berkeley Engineering) | UC Berkeley - Engineering |
| Carnegie Mellon University | Carnegie Mellon University |
| Tsinghua University | Tsinghua University |
| ETH Zurich | ETH Zurich |
| University of Illinois Urbana-Champaign | UIUC |
| Georgia Institute of Technology | Georgia Tech |
| California Institute of Technology | Caltech |
| National University of Singapore | NUS Singapore |
| Nanyang Technological University | NTU Singapore |
| University of Oxford | Oxford |
| KAIST | KAIST |
| Institute of Science Tokyo | Institute of Science Tokyo |
| King Abdullah University of Science and Technology | KAUST |
| Mohamed bin Zayed University of Artificial Intelligence | MBZUAI |
| Olin College of Engineering | Olin College of Engineering |
| Institut Teknologi Bandung | ITB |
| Institut Teknologi Sepuluh Nopember | ITS |
| Universitas Indonesia | UI |
| Universitas Gadjah Mada | UGM |

**Kanal tambahan:** UIUC memakai Google News dengan filter domain Grainger Engineering dan Illinois News; [BAIR Blog](https://bair.berkeley.edu/blog/) memakai RSS langsung; [Berkeley Engineering](https://engineering.berkeley.edu/news/), KAUST, dan MBZUAI memakai Google News dengan filter domain resmi serta rentang 30 hari terakhir. UC Berkeley memiliki dua kanal agar riset AI dan engineering dapat dipilih terpisah. BAIR menggunakan artikel yang tersedia di RSS, tanpa batas 30 hari tambahan.

Caltech, Olin, Carnegie Mellon, Georgia Tech, ETH Zurich, KAIST, Tsinghua, NTU Singapore, ITS, dan Institute of Science Tokyo juga memakai Google News dengan filter domain resmi dan rentang 30 hari terakhir. Stanford, Oxford, NUS, UI, ITB, dan UGM memakai kueri Google News sesuai konfigurasi. MIT News memakai RSS langsung bertopik AI.

### Teknologi & Engineering — 15 sumber

| Fokus | Sumber |
| :--- | :--- |
| Analisis teknologi dan engineering | MIT Tech Review, IEEE Spectrum, Ars Technica, Engineering.com |
| Strategi IT dan kepemimpinan bisnis | CIO Dive, MIT Sloan Management Review |
| Arsitektur software dan cloud-native | InfoQ, The New Stack |
| Elektronika dan semikonduktor | EE Times, Semiconductor Engineering |
| Ekosistem teknologi dan bisnis | Hacker News, Techmeme, TechCrunch, The Verge, CNBC Technology |

Semiconductor Engineering memakai Google News dengan filter domain `semiengineering.com` dan rentang 30 hari terakhir. Sumber lain pada kategori ini menggunakan feed langsung.

### Big Tech & AI — 18 sumber

| Fokus | Sumber |
| :--- | :--- |
| Perusahaan teknologi dan AI | NVIDIA, Apple, Google, OpenAI, Anthropic, Xiaomi, OPPO, Microsoft, Amazon Web Services, Meta, Samsung, IBM, ASML |
| Teknologi produksi, TPS, dan otomasi industri | Toyota, Bosch |
| Liputan AI enterprise dan analisis independen | VentureBeat AI, The Decoder |
| Model terbuka dan praktik pengembangan AI | Hugging Face Blog |

Tujuh sumber perusahaan awal memakai Google News bertopik per perusahaan dengan rentang 14 hari terakhir. Microsoft, AWS, Meta, The Decoder, dan Hugging Face menggunakan feed langsung. VentureBeat AI memakai Google News dengan filter `site:venturebeat.com` dan topik AI/enterprise/machine learning dalam 30 hari terakhir. Kanal perusahaan adalah sumber pengumuman resmi; liputan media memberi sudut pandang tambahan.

**Fokus lima sumber tambahan:**

| Sumber | Fokus dan pengambilan feed |
| :--- | :--- |
| Samsung | AI, chip, perangkat, dan pembaruan perusahaan melalui RSS langsung Samsung Global Newsroom |
| Toyota | TPS, kaizen, jidoka, lean manufacturing, robotika, dan AI melalui Google News; rentang 90 hari |
| Bosch | Industrial AI, Industry 4.0, manufaktur, otomasi, dan robotika melalui Google News; rentang 60 hari |
| IBM | AI, quantum computing, otomasi, dan chip melalui Google News dengan filter IBM Research/Newsroom; rentang 30 hari |
| ASML | EUV, litografi, semikonduktor, dan AI melalui Google News; rentang 30 hari |

Pencarian Toyota, Bosch, dan ASML memakai nama perusahaan serta kata kunci topik, sehingga mencakup media industri dan sumber perusahaan. Kata kunci `-jobs -careers` mengurangi hasil lowongan. Rentang Toyota/Bosch lebih panjang agar topik spesifik tetap memiliki liputan. Sebagai referensi konsep TPS, lihat [Toyota Production System](https://global.toyota/en/company/vision-and-philosophy/production-system/).

### Industri & Manufaktur — 14 sumber

| Fokus | Sumber |
| :--- | :--- |
| Industri global dan manajemen operasi | Manufacturing Dive, IndustryWeek, Manufacturing Digital, Manufacturing.net |
| Otomasi, kontrol, dan robotika | Automation World, Control Engineering, The Robot Report, IIoT World |
| Produksi, perakitan, dan kualitas | Modern Machine Shop, Assembly Magazine, Quality Magazine |
| Rantai pasok | Supply Chain Dive |
| Manufaktur Indonesia | Bisnis.com Manufaktur, CNBC Indonesia |

IndustryWeek, Manufacturing Digital, Automation World, Control Engineering, Manufacturing.net, Modern Machine Shop, Assembly Magazine, dan Quality Magazine memakai Google News dengan filter domain penerbit dan rentang 30 hari terakhir. Bisnis.com memakai domain `ekonomi.bisnis.com` dan kata kunci manufaktur/industri/pabrik; CNBC Indonesia memakai domain `cnbcindonesia.com` dengan tambahan kata kunci PMI, juga dalam 30 hari terakhir. Sumber industri lainnya menggunakan feed langsung.

### Dasar Kurasi Sumber

Pemilihan memprioritaskan relevansi keputusan bisnis dan pekerjaan teknis, fokus editorial yang jelas, sumber penerbit yang dapat diidentifikasi, serta feed yang dapat dimuat. Ini adalah kurasi kegunaan, bukan klaim peringkat popularitas atau jaminan bahwa setiap CEO membaca seluruh sumber tersebut.

- [CIO Dive](https://www.ciodive.com/about/) meliput strategi IT, infrastruktur, software, keamanan, dan data untuk pengambil keputusan.
- [InfoQ](https://www.infoq.com/about-infoq/) berfokus pada pengembangan software profesional, arsitektur, dan penyebaran pengetahuan praktis.
- [VentureBeat](https://venturebeat.com/about) menyediakan liputan AI untuk pengambil keputusan enterprise.
- [Automation World](https://www.automationworld.com/about-us) melayani engineer, project manager, dan eksekutif yang bekerja dengan otomasi industri.

Feed langsung dipakai jika berhasil dimuat. Untuk tambahan yang feed langsungnya gagal diakses saat pemeriksaan, konfigurasi menggunakan RSS Google News dengan filter domain penerbit. Ketersediaan tetap mengikuti layanan eksternal; `failedSources` melaporkan feed yang sedang gagal.

Empat kategori fokus di atas kini mencakup **69 sumber unik**: 22 kanal kampus/riset, 15 teknologi/engineering, 18 Big Tech/AI, dan 14 industri/manufaktur. Setiap sumber memiliki satu kategori utama.

### Saham

Yahoo Finance dan CNBC Markets menggunakan feed langsung.

---

## 5. Skema Database (Supabase PostgreSQL)

Didefinisikan di `supabase/schema.sql`:

1. **`public.transactions`**
   - `id` (`uuid`, PK, default `gen_random_uuid()`)
   - `type` (`text`, check `in ('income', 'expense', 'saving')`, not null)
   - `category` (`text`, not null)
   - `amount` (`integer`, check `> 0`, not null)
   - `note` (`text`, nullable)
   - `transaction_date` (`date`, default `current_date`, not null)
   - `created_at` (`timestamptz`, default `now()`, not null)
   - Index: `idx_transactions_date`, `idx_transactions_type`

2. **`public.daily_activities`**
   - `id` (`uuid`, PK, default `gen_random_uuid()`)
   - `title` (`text`, not null)
   - `category` (`text`, not null)
   - `activity_date` (`date`, default `current_date`, not null)
   - `duration_minutes` (`integer`, check `>= 0`, default `0`, not null)
   - `status` (`text`, check `in ('todo', 'in_progress', 'done')`, default `'todo'`, not null)
   - `note` (`text`, nullable)
   - `created_at` (`timestamptz`, default `now()`, not null)
   - Index: `idx_daily_activities_date`, `idx_daily_activities_status`

---

## 6. Struktur Proyek & File Penting

```text
jamal_app/
├── .env.example                        # Template environment variables
├── middleware.ts                       # Proteksi semua halaman & API dengan cookie sesi 24 jam
├── next.config.ts                      # Konfigurasi Next.js
├── tailwind.config.ts                  # Tailwind CSS v3, darkMode class, & font Plus Jakarta Sans
├── postcss.config.mjs                  # Plugin PostCSS (tailwindcss + autoprefixer)
├── package.json                        # Dependency & script (dev, build, start, typecheck)
├── supabase/
│   └── schema.sql                      # Migrasi SQL tabel transactions & daily_activities + RLS
├── lib/
│   ├── auth.ts                         # Web Crypto HMAC-SHA256 signer & verifier (24 jam)
│   ├── supabase.ts                     # Server-only Supabase admin client (singleton)
│   ├── rss-sources.ts                  # Seluruh sumber RSS, filter wilayah, dan metadata tab
│   ├── theme.ts                          # Resolver tema, key penyimpanan, & skrip tampilan awal
│   ├── types.ts                        # Definisi tipe TypeScript bersama (Frontend & API)
│   └── format.ts                       # Helper format Rupiah, tanggal lokal ID, durasi, waktu relatif
├── app/
│   ├── icon.svg                        # Favicon SVG menggunakan logo Command dari navbar
│   ├── layout.tsx                      # Root layout, inisialisasi tema, provider, & font Plus Jakarta Sans
│   ├── globals.css                     # Utility Liquid Glass, Neumorphism, & keyframes animasi
│   ├── page.tsx                        # Entry point halaman utama
│   ├── unlock/
│   │   └── page.tsx                    # Halaman Lock Screen Liquid Glass (verifikasi PIN)
│   └── api/
│       ├── auth/
│       │   ├── login/route.ts          # POST verifikasi APP_ACCESS_PIN & set cookie HttpOnly 24 jam
│       │   └── logout/route.ts         # POST hapus cookie sesi (kunci ulang aplikasi)
│       ├── transactions/
│       │   ├── route.ts                # GET (per bulan + summary) & POST transaksi
│       │   └── [id]/route.ts           # DELETE transaksi by UUID
│       ├── activities/
│       │   ├── route.ts                # GET (per tanggal + summary) & POST aktivitas
│       │   └── [id]/route.ts           # PATCH (status/durasi/catatan) & DELETE aktivitas
│       └── news/
│           ├── route.ts                # GET agregator RSS (filter region, round-robin, cache 1800s)
│           └── summarize/route.ts      # POST ringkasan berita via Gemini 3.1 Flash-Lite
└── components/
    ├── CommandCenter.tsx               # Shell dashboard, skip link, & view switcher
    ├── GlassAtmosphere.tsx             # Ambient orbs, halo, & sorotan kartu mengikuti pointer
    ├── ThemeProvider.tsx               # State tema, preferensi perangkat, & sinkronisasi penyimpanan
    ├── ThemeToggle.tsx                 # Tombol bulan/matahari di navbar dan halaman PIN
    ├── Navbar.tsx                      # Navbar responsif, indikator geser, tema, & tombol kunci
    ├── FinanceModule.tsx               # UI Pelacak Keuangan (glass cards, neu form, riwayat)
    ├── ActivityModule.tsx              # UI Daily Activity (date picker, progress bar, checklist)
    └── NewsRadarModule.tsx             # UI Radar Tren (6 kategori, filter wilayah/sumber, AI box, kartu berita)
```

---

## 7. Referensi Endpoint API

| Method | Endpoint | Query / Body | Output Utama |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/login` | `{ pin }` | `{ authenticated: true }` + cookie `pcc_session` (24 jam) |
| `POST` | `/api/auth/logout` | — | `{ loggedOut: true }` (hapus cookie sesi) |
| `GET` | `/api/transactions` | `?month=YYYY-MM` | `{ month, transactions, summary }` |
| `POST` | `/api/transactions` | `{ type, category, amount, note?, transaction_date? }` | `201 { transaction }` |
| `DELETE` | `/api/transactions/[id]` | Path param UUID | `{ deleted: true, id }` |
| `GET` | `/api/activities` | `?date=YYYY-MM-DD` | `{ date, activities, summary }` |
| `POST` | `/api/activities` | `{ title, category, activity_date?, duration_minutes?, status?, note? }` | `201 { activity }` |
| `PATCH` | `/api/activities/[id]` | `{ status?, duration_minutes?, note?, title?, category? }` | `{ activity }` |
| `DELETE` | `/api/activities/[id]` | Path param UUID | `{ deleted: true, id }` |
| `GET` | `/api/news` | `?category=umum\|riset\|teknologi\|bigtech\|manufaktur\|saham`, `?region=semua\|timur_tengah\|china\|amerika\|eropa`, `&source=<Nama Sumber>` | `{ category, region?, activeSource?, fetchedAt, items, sourcesUsed, failedSources }` |
| `POST` | `/api/news/summarize` | `{ category, items: [{ title, source?, snippet? }] }` | `{ category, summary: string[], generatedAt }` |

---

## 8. Panduan Kustomisasi Cepat

- **Menambah/Mengubah Sumber RSS atau Nama Tab:** Edit `RSS_SOURCES`, `UMUM_REGION_SOURCES`, dan `NEWS_CATEGORY_META` di `lib/rss-sources.ts`.
- **Menambah Kategori Transaksi atau Aktivitas:** Edit konstanta `TRANSACTION_CATEGORIES` dan `ACTIVITY_CATEGORIES` di `lib/types.ts`.
- **Menyesuaikan Gaya Visual / Kecepatan Animasi:** Edit `.liquid-glass*`, `.neu-*`, `.nav-indicator`, `.module-stack`, dan `@keyframes` di `app/globals.css`. Gunakan `--ease-fluid` dan `--ease-gentle` untuk menjaga karakter gerakan tetap konsisten.
- **Mengubah Jeda Masuk Kartu Kategori:** Atur `animationDelay` pada pemetaan `CATEGORY_TABS` di `components/NewsRadarModule.tsx`; jeda saat ini bertambah 40 ms per kartu.
- **Menyesuaikan Bayangan Filter:** Edit padding/margin `.filter-chip-strip` dan shadow tombol di `app/globals.css`. Wadah ini dipakai bersama oleh filter Aktivitas, Keuangan, dan Radar Tren.
- **Menambah Kategori Berita:** Selaraskan union `NewsCategory` di `lib/types.ts`, `RSS_SOURCES` dan `NEWS_CATEGORY_META` di `lib/rss-sources.ts`, `CATEGORY_TABS` di `components/NewsRadarModule.tsx`, serta pesan validasi kategori di `app/api/news/route.ts`. Perbarui juga tabel kategori pada README.
- **Menyesuaikan Dark Mode:** Atur permukaan `html.dark` di `app/globals.css` dan varian `dark:` pada komponen. Perilaku awal/persistensi berada di `lib/theme.ts` dan `components/ThemeProvider.tsx`.
- **Mengubah Atmosfer & Sorotan Pointer:** Edit `components/GlassAtmosphere.tsx`; warna, ukuran halo, dan pantulannya diatur di `app/globals.css`.
- **Mengubah Batas Berita:** Edit `perSourceLimit` dan `maxItems` di `app/api/news/route.ts`. Batas ringkasan AI diatur terpisah oleh `.slice(0, 12)` di `app/api/news/summarize/route.ts`.
- **Menggunakan Filter Sumber lewat API:** Nilai `source` harus sesuai nama pada konfigurasi, misalnya `/api/news?category=teknologi&source=IEEE%20Spectrum`. Pencocokan tidak membedakan huruf besar/kecil; nama yang tidak cocok kembali ke mode semua sumber.

---

## 9. Menjalankan Lokal & Deploy ke Vercel

### Menjalankan Lokal

1. **Install dependency:**
   ```bash
   npm install
   ```
2. **Jalankan migrasi Supabase:**
   Buka **Supabase Dashboard → SQL Editor**, lalu jalankan isi `supabase/schema.sql`.
3. **Atur environment variables:**
   Salin `.env.example` menjadi `.env.local`:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
   SUPABASE_SERVICE_ROLE_KEY=your-supabase-service-role-key
   GEMINI_API_KEY=your-gemini-api-key
   APP_ACCESS_PIN=your-secret-pin-or-password
   ```
4. **Jalankan development server:**
   ```bash
   npm run dev
   ```
   Akses aplikasi di `http://localhost:3000`.
5. **Verifikasi TypeScript & production build:**
   ```bash
   npm run typecheck
   npm run build
   ```

### Deploy ke Vercel

1. Push repositori ke GitHub / GitLab / Bitbucket.
2. Import proyek di **Vercel Dashboard** (Framework Preset: **Next.js**).
3. Tambahkan 4 Environment Variables di **Project Settings → Environment Variables**:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `GEMINI_API_KEY`
   - `APP_ACCESS_PIN` *(PIN/passcode rahasia Anda untuk mengunci aplikasi & API; sesi aktif 24 jam)*
4. Klik **Deploy**.

### Kendala yang Sering Ditemui

| Gejala | Penanganan |
| :--- | :--- |
| `Fallback aktif — tidak terjangkau sementara` | Periksa URL feed, status HTTP, timeout, dan apakah feed berisi artikel valid. Sumber lain tetap dimuat; fallback bukan jaminan tersedia feed pengganti untuk setiap penerbit. |
| Berita atau pesan fallback belum berubah setelah refresh | API/feed memiliki cache 30 menit, dengan stale-while-revalidate 5 menit pada respons CDN. Refresh UI tidak memaksa cache kedaluwarsa. |
| Kampus atau media belum muncul di chip sumber | Chip mode Semua Sumber berasal dari `sourcesUsed`. Feed yang gagal atau kosong tidak masuk daftar tersebut; periksa juga kategori dan wilayah yang dipilih. |
| Ringkasan tidak mencakup seluruh daftar gabungan | Server membatasi input ke 12 headline pertama. Pilih satu sumber untuk meringkas hingga 10 artikelnya. |
| Bayangan chip terlihat terpotong atau bersudut | Pastikan wadah memakai `.filter-chip-strip` dan padding scrollport tidak ditimpa. Periksa clipping pada elemen induk sebelum mengubah radius tombol. |
| Tema tidak bertahan setelah halaman dimuat ulang | Pastikan penyimpanan browser diizinkan. Jika `localStorage` diblokir, aplikasi hanya mempertahankan pilihan selama sesi halaman. Hapus key `pcc-theme` untuk kembali mengikuti tema perangkat. |
| Tema tidak mengikuti perubahan tema perangkat | Pilihan manual tersimpan mengesampingkan pengaturan sistem. Hapus key `pcc-theme`, lalu reload untuk mengikuti perangkat kembali. |
| Animasi tidak bergerak | Periksa pengaturan reduced motion pada perangkat/browser. Saat aktif, animasi dan transisi sengaja dinonaktifkan. |
| PowerShell memblokir `npm.ps1` | Gunakan `npm.cmd install`, `npm.cmd run dev`, `npm.cmd run typecheck`, atau `npm.cmd run build`. |
| Build gagal dengan `EPERM` pada `.next/trace` | Hentikan server development proyek ini sebelum menjalankan build, lalu coba kembali agar proses tidak memakai output `.next` bersamaan. |
