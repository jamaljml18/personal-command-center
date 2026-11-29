# Personal Command Center

**Personal Command Center** adalah aplikasi web produktivitas pribadi berbasis **Next.js (App Router) + TypeScript** yang dirancang untuk di-deploy langsung ke **Vercel**. Aplikasi ini menyatukan tiga modul inti dalam satu antarmuka responsif berdesain **Hybrid Liquid Glass + Soft Light Neumorphism** lengkap dengan susunan kartu simetris dan *micro-animations* halus:

1. **Pelacak Keuangan Pribadi** — Pencatatan pemasukan, pengeluaran, tabungan, **Saldo Keseluruhan (lintas bulan)**, saldo & rasio tabungan **per bulan (`YYYY-MM`)**, filter cepat riwayat, dan estimasi sisa budget mingguan.
2. **Daily Activity Tracker** — Manajemen rutinitas & target harian **per tanggal (`YYYY-MM-DD`)** dengan progress bar animatif, filter kategori, durasi, dan checklist *optimistic UI*.
3. **Radar Tren Dunia** — Agregator berita RSS gratis (tanpa API berita berbayar) across 4 kategori (**Global & Wilayah**, **Riset & Tech**, **Big Tech & Industri**, **Saham**), filter geopolitik per kawasan, *round-robin source balancing*, dan ringkasan AI berbasis **Google Gemini 3.1 Flash-Lite**.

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

Seluruh token visual didefinisikan di `app/globals.css` menggunakan **Tailwind CSS** tanpa library UI berat:

- **Kanvas & Luminous Ambient Orbs:** Latar belakang gradien off-white/ice-gray (`#f2f6fc` → `#dde6f3`) dengan tekstur dot-grid ultra-halus dan 3 ambient pastel orbs (`ambient-orb-blue`, `ambient-orb-indigo`, `ambient-orb-teal`) yang melayang lembut (`orbFloat` / `orbFloatReverse` 20–26 detik) sebagai sumber bias cahaya di belakang lapisan Liquid Glass.
- **Liquid Glass System (Optical Refraction):**
  - `.liquid-glass`, `.liquid-glass-interactive`, `.liquid-glass-nav`, `.liquid-glass-ai`: menerapkan `backdrop-filter: blur(26px–28px) saturate(195%–210%) brightness(1.03)`, *multi-layered inset specular rim* (pantulan putih terang di tepi atas-kiri dan bias lembut di tepi bawah), serta lapisan kilau kaca diagonal (`::before`) yang menguat halus saat di-hover.
  - Digunakan pada **Floating Pill Navbar**, 3 kartu ringkasan & daftar riwayat Keuangan, kartu progres & checklist Daily Activity, **Filter Dock**, kotak **AI Summary**, dan seluruh kartu artikel Radar Tren.
- **Soft Light Neumorphism (Elemen Tactile):**
  - `.neu-card`, `.neu-card-sm`, `.neu-btn`, `.neu-btn-primary`: permukaan raised ber-gradien lembut dengan dual-shadow dan efek tekan `scale(0.98)` untuk form quick-add, tombol aksi, dan tab.
  - `.neu-inset`, `.neu-input`, `.neu-tab-active`: efek cekung (*inset*) untuk input, track progress bar, dan status tab/chip aktif.
- **Tata Letak Kartu Rapi & Responsif (*Mobile-First*):**
  - **Radar Tren:** Grid simetris `auto-rows-fr` (**1 kolom** di mobile, **2 kolom** di tablet, **3 kolom** di desktop `xl`), setiap kartu memiliki tinggi seragam (`h-full min-h-[216px]`), judul ber-ritme konsisten (`min-h-[2.75rem]`), dan footer selalu rata di tepi bawah.
  - **Keuangan:** 4 kartu metrik Liquid Glass rata tinggi (`auto-rows-fr`, adaptif **1 / 2×2 / 4 kolom** untuk Saldo Keseluruhan, Saldo Bulan Ini, Pengeluaran Bulan Ini, dan Rasio Tabungan), serta kartu **Catat Transaksi Cepat** & **Riwayat Transaksi** sejajar sempurna tingginya di desktop (`lg:h-[516px]`) dengan scrollbar tipis transparan (`.custom-scrollbar`) sementara tetap mengalir natural di HP.
  - **Daily Activity:** Daftar checklist *compact scrollable* di desktop (`lg:max-h-[500px]`) dan natural di HP.
  - **Filter Chips Mobile:** Filter Wilayah, Filter Sumber Aktif, dan Filter Kategori Aktivitas menggunakan strip *horizontal swipe* bersih (`.no-scrollbar`) di mobile agar tidak memenuhi layar, lalu otomatis *wrap* rapi di layar `sm+`.
- **Micro-Animations:**
  - `animate-view-enter` (transisi pindah tab), `animate-card-in` (*staggered entrance*), `shimmer-skeleton` (kilau loading), `progress-sheen` (kilau progress bar), dan `animate-check-pop` (*spring pop* checkbox).
  - Mendukung `@media (prefers-reduced-motion: reduce)` untuk aksesibilitas.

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
- **Fetching Paralel & Fallback:** `GET /api/news?category=...&region=...&source=...` mengambil RSS feed secara paralel menggunakan `Promise.allSettled` (timeout 8 detik per sumber). Jika salah satu sumber gagal/timeout, sumber lain tetap tampil normal dengan informasi *graceful fallback*.
- **Round-Robin vs. Filter Sumber Aktif (*Deep View*):**
  - Saat mode **Semua Sumber**, server melakukan *round-robin interleaving* (hingga **12 top berita** untuk kategori ≥ 8 sumber, atau **10 top berita** untuk kategori lain) agar semua kampus, brand Big Tech, dan media tampil merata.
  - Saat user mengklik salah satu chip di **Filter Sumber Aktif** (misalnya `MIT News`, `NVIDIA`, `OpenAI`, `Al Jazeera`), server memuat langsung hingga **10 berita terbaru khusus dari sumber tersebut** tanpa menghilangkan daftar chip sumber lain di Glassmorphic Filter Dock.
- **Caching & Pembaruan Otomatis:** Respon `/api/news` di-cache oleh Next.js/Vercel selama **1800 detik (30 menit)** (`revalidate = 1800`, `s-maxage=1800`), sehingga berita otomatis segar mengikuti pembaruan sumber aslinya setiap 30 menit.
- **AI Summarizer (Gemini 3.1 Flash-Lite + Fallback):** Tombol **"Ringkas Hari Ini"** mengirim headline yang sedang tampil (hingga 12 berita) ke `POST /api/news/summarize`. Server memanggil `@google/genai` menggunakan **`gemini-3.1-flash-lite`** (~1–2 detik, `responseMimeType: "application/json"`, `maxOutputTokens: 512`) dengan otomatis fallback ke **`gemini-3.5-flash-lite`** jika server sedang padat (`503`), untuk menghasilkan **3–5 poin ringkasan Bahasa Indonesia yang padat dan objektif**. Hasilnya di-cache di memori UI per kunci `category:region:source` agar ringkasan AI selalu spesifik sesuai filter aktif.

---

## 4. Daftar Sumber Berita Radar Tren

| Tab UI | Key API (`category`) | Cakupan & Sumber RSS Aktif |
| :--- | :--- | :--- |
| **Global & Wilayah** | `umum` + `region` | **Semua Wilayah:** BBC World, Antara News, Kompas<br>**Timur Tengah (`timur_tengah`):** BBC Middle East, Al Jazeera, Google News Timur Tengah<br>**China (`china`):** SCMP China, BBC Asia, Google News China<br>**Amerika (`amerika`):** BBC US & Canada, NPR News, Google News Amerika<br>**Eropa (`eropa`):** BBC Europe, Euronews, Google News Eropa |
| **Riset & Tech** | `teknologi` | **Kampus Dunia & Indonesia:** MIT News, MIT Tech Review, Stanford News, Oxford News, NUS News, UI, ITB, UGM<br>**Media Tech:** Hacker News, TechCrunch, The Verge, Ars Technica |
| **Big Tech & Industri** | `manufaktur` | **Big Tech & AI:** NVIDIA, Apple, Google, OpenAI, Anthropic, Xiaomi, OPPO<br>**Industri & Otomasi:** Manufacturing Dive, Supply Chain Dive, The Robot Report, IIoT World |
| **Saham** | `saham` | Yahoo Finance, CNBC Markets |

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
├── tailwind.config.ts                  # Konfigurasi Tailwind CSS v3 & font Plus Jakarta Sans
├── postcss.config.mjs                  # Plugin PostCSS (tailwindcss + autoprefixer)
├── package.json                        # Dependency & script (dev, build, start, typecheck)
├── supabase/
│   └── schema.sql                      # Migrasi SQL tabel transactions & daily_activities + RLS
├── lib/
│   ├── auth.ts                         # Web Crypto HMAC-SHA256 signer & verifier (24 jam)
│   ├── supabase.ts                     # Server-only Supabase admin client (singleton)
│   ├── rss-sources.ts                  # Seluruh sumber RSS, filter wilayah, dan metadata tab
│   ├── types.ts                        # Definisi tipe TypeScript bersama (Frontend & API)
│   └── format.ts                       # Helper format Rupiah, tanggal lokal ID, durasi, waktu relatif
├── app/
│   ├── icon.svg                        # Favicon SVG menggunakan logo Command dari navbar
│   ├── layout.tsx                      # Root layout & Google Font Plus Jakarta Sans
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
    ├── CommandCenter.tsx               # Shell utama, ambient radial orbs, & view switcher
    ├── Navbar.tsx                      # Sticky frosted glass navbar (3 view)
    ├── FinanceModule.tsx               # UI Pelacak Keuangan (glass cards, neu form, riwayat)
    ├── ActivityModule.tsx              # UI Daily Activity (date picker, progress bar, checklist)
    └── NewsRadarModule.tsx             # UI Radar Tren (4 tab, filter wilayah, AI box, kartu berita)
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
| `GET` | `/api/news` | `?category=umum\|teknologi\|manufaktur\|saham`, `?region=semua\|timur_tengah\|china\|amerika\|eropa`, `&source=<Nama Sumber>` | `{ category, region?, activeSource?, fetchedAt, items, sourcesUsed, failedSources }` |
| `POST` | `/api/news/summarize` | `{ category, items: [{ title, source?, snippet? }] }` | `{ category, summary: string[], generatedAt }` |

---

## 8. Panduan Kustomisasi Cepat

- **Menambah/Mengubah Sumber RSS atau Nama Tab:** Edit `RSS_SOURCES`, `UMUM_REGION_SOURCES`, dan `NEWS_CATEGORY_META` di `lib/rss-sources.ts`.
- **Menambah Kategori Transaksi atau Aktivitas:** Edit konstanta `TRANSACTION_CATEGORIES` dan `ACTIVITY_CATEGORIES` di `lib/types.ts`.
- **Menyesuaikan Gaya Visual / Kecepatan Animasi:** Edit utility class `.liquid-glass*`, `.neu-*`, dan `@keyframes` di `app/globals.css`.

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
