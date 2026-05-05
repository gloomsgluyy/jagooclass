# JagooClass — Analisis Lengkap Proyek
## Smart Classroom AI Assistant | TechnoFest 2026

> **Terakhir diperbarui:** 30 April 2026  
> **Tujuan dokumen ini:** Memberikan konteks lengkap kepada AI berikutnya agar langsung paham apa yang sedang di-develop, di mana posisinya, dan apa yang masih perlu dikerjakan.

---

## 1. Ringkasan Proyek

**JagooClass** adalah *Smart Classroom Digital Secretary* — sistem manajemen kelas berbasis AI yang menggabungkan **WhatsApp Bot** (via n8n workflows) dengan **Web Dashboard** (Next.js) untuk kelas **XI SIJA 2** di SMK.

### Tujuan Utama
- Mengurangi 70% waktu administratif guru/sekretaris kelas (presensi manual, pendataan tugas, reminder)
- Sentralisasi data kelas yang tadinya tercecer di WhatsApp
- Monitoring real-time via web dashboard
- Automasi notifikasi & reminder via WhatsApp

### Konteks Kompetisi
- **Event:** TechnoFest 2026 — Kategori SMK
- **Tema:** *"AI Agents Reimagining the Future of Learning"*
- **Deadline Video Pitch:** 14 Mei 2026
- **Final Demo + Penjurian:** 25-26 Mei 2026
- **Awarding:** 28 Mei 2026

### Target User
| User | Role |
|---|---|
| Guru / Wali Kelas (Bu Eska Rini Mursiti, S.Si) | Admin utama, kelola presensi, tugas, jadwal |
| Sekretaris Kelas | Input data kelas |
| Siswa (35 orang XI SIJA 2) | Terima notifikasi, cek tugas via WA |
| Orang Tua (opsional) | Terima eskalasi jika anak bermasalah |

---

## 2. Tech Stack

```
┌──────────────────┬──────────────────────────┬──────────────────────────────┐
│ Layer            │ Technology               │ Purpose                      │
├──────────────────┼──────────────────────────┼──────────────────────────────┤
│ Frontend         │ Next.js 16 + React 19    │ Web Dashboard                │
│ Styling          │ TailwindCSS v4           │ UI Styling                   │
│ Data Fetching    │ SWR                      │ Client-side caching + hooks  │
│ Charts           │ Recharts                 │ Data visualization           │
│ Icons            │ Lucide React             │ Icon system                  │
│ AI               │ Google Gemini (2.0 Flash)│ Chat assistant + laporan     │
│ Database         │ Supabase (PostgreSQL)    │ Data storage + realtime      │
│ Automation       │ n8n (self-hosted)        │ Workflow engine              │
│ Messaging        │ Twilio WhatsApp API      │ WhatsApp Bot                 │
│ Export           │ xlsx (SheetJS)           │ Export ke Excel              │
│ Date Utils       │ date-fns                 │ Date formatting              │
│ Language         │ TypeScript               │ Type safety                  │
└──────────────────┴──────────────────────────┴──────────────────────────────┘
```

### Environment Variables (`.env.local`)
```
NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
SUPABASE_SERVICE_ROLE_KEY=...
GEMINI_API_KEY=...
TWILIO_ACCOUNT_SID=...
TWILIO_AUTH_TOKEN=...
TWILIO_WHATSAPP_NUMBER=whatsapp:+14155238886
```

---

## 3. Arsitektur Sistem

```
📱 WhatsApp Group Chat (Kelas XI SIJA 2)
      │
      ▼
🤖 n8n Workflows (6 workflows)
      │
      ├── 01: Universal Agent (otak utama, deteksi intent)
      ├── 02: Task Deadline Reminder (daily 4PM)
      ├── 03: Weekly Schedule Alert (Monday 6AM)
      ├── 04: Auto Escalation Agent (deteksi pola alfa)
      ├── 05: Student WhatsApp Agent (bot privat murid)
      └── 06: Google Sheets Sync (daily 5PM backup)
      │
      ▼
📊 Supabase (PostgreSQL)
      │
      ▼
🌐 Next.js Dashboard (Web UI)
      ├── Dashboard Home (overview stats)
      ├── Presensi (attendance management)
      ├── Tugas (task management)
      ├── Jadwal (block schedule + events)
      ├── Laporan (reports + export)
      ├── AI Chat (Gemini assistant)
      └── WA Simulator (demo tanpa bot asli)
```

### Data Flow Utama
```
Guru kirim pesan WA: "Al Fito sakit, Lingga izin"
      ↓
n8n (01-universal-agent): parse → validate → insert DB
      ↓
Supabase: attendance table updated
      ↓
Dashboard: auto-refresh via SWR (30s interval) atau realtime
      ↓
n8n: reply konfirmasi ke WA group
```

---

## 4. Database Schema (11 Tabel)

### Tabel Utama

| Tabel | Fungsi | Record Count (seed) |
|---|---|---|
| `users` | Guru/admin login | 1 (Bu Eska Rini) |
| `students` | Data siswa | 35 siswa XI SIJA 2 |
| `attendance` | Presensi harian | ~630 records (18 hari × 35 siswa) |
| `block_config` | Konfigurasi rotasi blok | 1 config |
| `block_schedule_slots` | Jadwal per blok | ~20 slot (Block 1 + Block 2) |
| `schedules` | Event/kegiatan sekolah | 5 events |
| `tasks` | Tugas kelas | 5 tugas |
| `task_submissions` | Pengumpulan tugas | (belum di-seed) |
| `notification_logs` | Log notifikasi WA | (auto-generated) |
| `conversations` | AI memory chat | (auto-generated) |
| `agent_actions` | Audit trail AI agent | 3 demo actions |

### Sistem Block Schedule
Kelas XI SIJA 2 menggunakan **rotasi jadwal blok**:
- **Block 1 (Produktif):** Network Engineering, Web Dev, DevOps, FTTx, SysAdmin
- **Block 2 (Normatif):** MTK, BI, BIG, PJOK, Sejarah, dll
- **Rotasi:** Setiap 2 minggu berganti blok
- **Reference date:** 13 April 2026 (Senin, Block 1 mulai)
- **Perhitungan aktif:** Menggunakan `calculateActiveBlock()` di `lib/block-schedule.ts`

### Relasi Tabel
```
students ──┬── attendance (1:N, FK: student_id)
            └── task_submissions (1:N, FK: student_id)

tasks ──────── task_submissions (1:N, FK: task_id)

block_config ── block_schedule_slots (logical relation via class + block_number)
```

---

## 5. Struktur Kode Dashboard

```
dashboard/
├── app/
│   ├── layout.tsx              ← Root layout (sidebar + main content)
│   ├── page.tsx                ← Dashboard Home (overview, stats, chart)
│   ├── globals.css             ← TailwindCSS + CSS variables (design tokens)
│   │
│   ├── attendance/
│   │   └── page.tsx            ← Tabel presensi + filter + edit + CRUD
│   ├── tasks/
│   │   └── page.tsx            ← List tugas + create + submission tracking
│   ├── schedules/
│   │   └── page.tsx            ← Jadwal blok + event calendar
│   ├── reports/
│   │   └── page.tsx            ← Export laporan (Excel) + AI weekly report
│   ├── ai-chat/
│   │   └── page.tsx            ← Chat dengan Gemini AI assistant
│   ├── wa-simulator/
│   │   └── page.tsx            ← Simulator WhatsApp (demo tanpa bot asli)
│   │
│   └── api/                    ← API Routes (Next.js Route Handlers)
│       ├── attendance/route.ts ← GET/POST/PATCH/DELETE attendance
│       ├── tasks/route.ts      ← GET/POST tasks
│       ├── schedules/route.ts  ← GET/POST schedules
│       ├── reports/route.ts    ← GET report data
│       ├── dashboard/route.ts  ← GET dashboard stats
│       ├── block-schedule/route.ts ← GET today's block schedule
│       └── ai/
│           ├── chat/           ← POST AI chat messages (Gemini)
│           └── report/         ← POST generate AI weekly report
│
├── components/
│   ├── Sidebar.tsx             ← Navigasi sidebar (7 menu items)
│   ├── StatCard.tsx            ← Card statistik (reusable)
│   ├── AIAlertBanner.tsx       ← Banner alert AI (pola alfa, tugas overdue)
│   └── BrandMark.tsx           ← Logo + branding
│
├── lib/
│   ├── supabase.ts             ← Supabase client (browser + server)
│   ├── queries.ts              ← Semua query Supabase (CRUD functions)
│   ├── hooks.ts                ← SWR hooks (useDashboard, useAttendance, dll)
│   ├── block-schedule.ts       ← Logika perhitungan blok aktif
│   ├── gemini.ts               ← Gemini AI client (chat + weekly report)
│   └── utils.ts                ← Utility (formatDate, formatTime, cn, dll)
│
├── types/
│   └── index.ts                ← Semua TypeScript type definitions (245 lines)
│
└── public/
    └── (hanya SVG default Next.js, belum ada logo kustom)
```

---

## 6. Fitur yang Sudah Diimplementasi

### ✅ Dashboard Home (`/`)
- Stat cards: Hadir, Sakit/Izin, Tugas Aktif, Overdue
- Bar chart tren kehadiran 5 hari
- Jadwal hari ini (block-aware)
- Kegiatan mendatang
- Tugas terbaru + progress bar pengumpulan
- Quick action buttons
- AI Alert banner (pola alfa berturut-turut, low submission)
- Block indicator (Blok X, minggu Y)
- **Status:** Menggunakan DEMO DATA (hardcoded), sudah ada SWR hooks tapi belum terkoneksi

### ✅ Halaman Presensi (`/attendance`)
- Tabel presensi per tanggal
- Filter: tanggal, status, search nama
- CRUD: tambah, edit, hapus presensi
- Badge warna per status (emerald/amber/sky/rose)
- **Status:** UI lengkap, API route tersedia

### ✅ Halaman Tugas (`/tasks`)
- List tugas dengan status badge
- Create task modal
- Detail tugas + daftar submission
- Progress bar pengumpulan
- **Status:** UI lengkap, API route tersedia

### ✅ Halaman Jadwal (`/schedules`)
- Tampilan jadwal blok (Block 1 & Block 2)
- Daftar kegiatan/event mendatang
- Create schedule form
- **Status:** UI lengkap, API route tersedia

### ✅ Halaman Laporan (`/reports`)
- Export ke Excel (xlsx library)
- Range picker (dari/sampai tanggal)
- AI Weekly Report generation (via Gemini)
- Preview tabel sebelum download
- **Status:** UI lengkap, API route tersedia

### ✅ AI Chat (`/ai-chat`)
- Chat interface dengan Gemini 2.0 Flash
- System prompt khusus wali kelas
- Konteks data kelas (siswa, presensi, tugas, jadwal)
- **Status:** UI lengkap, API route tersedia

### ✅ WA Simulator (`/wa-simulator`)
- Simulasi WhatsApp chat di browser
- Untuk demo tanpa perlu bot WA asli
- **Status:** UI lengkap

### ✅ n8n Workflows (6 workflow JSON)
| Workflow | File | Status |
|---|---|---|
| Universal Agent (otak utama) | `01-universal-agent.json` | ✅ JSON ready to import |
| Task Deadline Reminder | `02-task-deadline-reminder.json` | ✅ JSON ready to import |
| Weekly Schedule Alert | `03-weekly-schedule-alert.json` | ✅ JSON ready to import |
| Auto Escalation Agent | `04-auto-escalation-agent.json` | ✅ JSON ready to import |
| Student WhatsApp Agent | `05-student-whatsapp-agent.json` | ✅ JSON ready to import |
| Google Sheets Sync | `06-google-sheets-sync.json` | ✅ JSON ready to import |

### ✅ Database
- Schema SQL lengkap (11 tabel) — `database/schema.sql`
- Seed data real (35 siswa XI SIJA 2, jadwal blok, sample attendance) — `database/seed.sql`
- Data siswa diambil dari Excel asli (`absensikelas/Absensi XI SIJA 2 New.xlsx`)
- Jadwal blok diambil dari PDF asli (`jadwalkelas/XI SIJA 2-BLOK 1.pdf`, `BLOK 2.pdf`)

---

## 7. Status Koneksi Data

### ⚠️ PENTING: Dashboard Masih Pakai Demo Data

**Halaman utama (`page.tsx`)** saat ini menggunakan **hardcoded demo data** (baris 24-82), bukan data dari Supabase. Meskipun:
- ✅ SWR hooks sudah dibuat (`lib/hooks.ts`)
- ✅ Query functions sudah dibuat (`lib/queries.ts`)
- ✅ API routes sudah dibuat (`app/api/*`)
- ✅ Supabase client sudah dibuat (`lib/supabase.ts`)

**Yang perlu dilakukan:** Mengganti `useState(DEMO_DATA)` di `page.tsx` dengan hooks `useDashboard()` yang sudah ada.

Halaman lain (attendance, tasks, schedules, reports) **kemungkinan** sudah terkoneksi ke API/Supabase — perlu verifikasi individual.

---

## 8. Desain & UI

### Design System
- **Font:** System font stack (belum pakai Google Fonts kustom)
- **Color Palette:** Clean professional — slate/gray base dengan aksen:
  - Emerald (hadir/aktif/positif)
  - Amber (sakit/warning)
  - Sky (izin/info)
  - Rose (alfa/overdue/error)
  - Violet (jadwal)
- **CSS Variables:** Didefinisikan di `globals.css` — `--color-border`, `--color-text-primary`, `--color-surface-overlay`, dll
- **Style:** Clean, minimal, professional — mirip Linear/Notion
- **No emoji di UI** — menggunakan 2-letter abbreviation (CL, SP, UP, EX, MT, EV) untuk event type
- **Icons:** Lucide React (icon set)

### Layout
- Sidebar fixed kiri (collapsible, 260px / 68px)
- Main content area dengan max-width 1400px
- Responsive: sidebar hidden di mobile

### UI Screenshots
Terdapat beberapa mockup PNG di root folder:
- `jagooclass-dashboard-ui-polish-final.png`
- `jagooclass-mobile-ui-polish-fixed.png`
- `jagooclass-admin-workspace-redesign.png`
- dll

---

## 9. Hal yang Masih Perlu Dikerjakan

### 🔴 Prioritas Tinggi (Harus sebelum demo)
1. **Koneksi Supabase ke Dashboard Home** — ganti demo data dengan `useDashboard()` hook
2. **Verifikasi semua halaman terkoneksi ke Supabase** — cek attendance, tasks, schedules, reports
3. **Test end-to-end n8n → Supabase → Dashboard** — pastikan aliran data berjalan
4. **Setup Twilio WhatsApp Sandbox** — atau gunakan WA Simulator untuk demo
5. **Logo & Branding** — folder `public/` masih kosong (hanya SVG default Next.js)

### 🟡 Prioritas Sedang
6. **Authentication** — belum ada login/logout (sidebar sudah hardcode "Bu Eska Rini")
7. **Supabase Realtime** — hooks sudah ada tapi belum implementasi subscription
8. **Error handling & toast notifications** — perlu improvement
9. **Mobile responsive** — sidebar sudah hidden di mobile, tapi perlu mobile nav
10. **Loading states / skeleton** — beberapa halaman mungkin belum ada

### 🟢 Nice to Have
11. **PDF export** — saat ini hanya Excel (xlsx)
12. **Dark mode** — CSS variables sudah siap, tapi belum ada toggle
13. **Google Sheets real sync** — workflow JSON sudah ada, perlu setup credential
14. **Deploy ke Vercel** — untuk demo online

---

## 10. Panduan untuk AI Selanjutnya

### Cara Menjalankan Project
```bash
cd dashboard
npm install
cp .env.example .env.local
# Edit .env.local dengan credentials Supabase + Gemini
npm run dev
# Buka http://localhost:3000
```

### Konvensi Kode
- **TypeScript strict** — semua types di `types/index.ts`
- **Semua queries** di `lib/queries.ts` — jangan query Supabase langsung dari komponen
- **Semua hooks** di `lib/hooks.ts` — pakai SWR pattern
- **API routes** pakai Next.js App Router format (`route.ts`)
- **Styling** pakai TailwindCSS v4 + CSS variables
- **Utility** `cn()` untuk conditional classnames (di `lib/utils.ts`)

### Data Real yang Tersedia
- **35 siswa** XI SIJA 2 (nama, NISN, NIS dari Excel asli)
- **Jadwal blok** Block 1 (Produktif) & Block 2 (Normatif) dari PDF asli
- **Guru:** Bu Eska Rini (wali kelas), Pak Subari (Network), Pak Donianto (Web Dev), dll
- **Presensi** April 2026 (sebagian dari data Excel asli)

### File Penting yang Harus Dibaca
| File | Isi |
|---|---|
| `database/schema.sql` | Struktur 11 tabel |
| `database/seed.sql` | Data siswa + jadwal + sample data |
| `dashboard/types/index.ts` | Semua TypeScript types |
| `dashboard/lib/queries.ts` | Semua Supabase query functions |
| `dashboard/lib/hooks.ts` | SWR hooks untuk data fetching |
| `dashboard/lib/block-schedule.ts` | Logika perhitungan blok aktif |
| `dashboard/lib/gemini.ts` | AI chat + weekly report |
| `n8n-workflows/README.md` | Arsitektur 6 workflow |

### Jangan Lakukan
- ❌ Jangan ubah data siswa (sudah sesuai data real)
- ❌ Jangan hapus CSS variables di `globals.css` (design tokens)
- ❌ Jangan ganti icon library dari Lucide React
- ❌ Jangan ganti font ke emoji-based event labels (sudah di-redesign ke 2-letter abbreviation)

---

## 11. Riwayat Conversation Terkait

| Tanggal | Conversation | Apa yang dikerjakan |
|---|---|---|
| 26 April 2026 | `05a3cac9` | Implementasi utama: integrasi data real XI SIJA 2, block schedule, seed data, n8n workflows |
| 29 April 2026 | `e89b48db` | Setting logo asset |
| 30 April 2026 | (ini) | Analisis proyek untuk dokumentasi |

---

## 12. Scoring Kompetisi

```
Submission Quality = 
  (20%) Code quality
  (20%) Feature completeness
  (30%) Innovation & originality ← PALING BESAR
  (20%) Demo & presentation
  (10%) Documentation
```

**Kunci menang:** Semua 3 fitur inti bekerja sempurna + demo yang impresif + angle inovasi AI Agent yang unik.

---

*Dokumen ini dibuat secara otomatis oleh AI berdasarkan analisis lengkap semua file di proyek JagooClass.*
