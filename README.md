# JagooClass

JagooClass adalah demo **AI Agent Sekretaris Digital Kelas** untuk XI SIJA 2. Fokus demo bukan sekadar dashboard, tetapi alur agent yang menerima pesan WhatsApp, memahami intent, memperbarui data kelas, memberi early warning siswa, dan menyusun draft laporan wali kelas.

## Stack

- Next.js 16 App Router
- React 19
- TypeScript
- Tailwind CSS v4
- shadcn/ui `base-nova`
- Lucide React
- Recharts

## Jalankan

```bash
npm install
npm run dev
```

Buka `http://localhost:3000`.

Jika auth Supabase sudah dikonfigurasi, buka `http://localhost:3000/login`.

## Alur Demo

1. Buka tab `WA Simulator`.
2. Jalankan preset `Catat presensi campuran`.
3. Buka tab `AI Agent` untuk melihat jejak intent, confidence, dan siswa prioritas.
4. Buka tab `Laporan` untuk melihat draft rekomendasi mingguan.

Narasi utama untuk rubrik: JagooClass mengurangi beban administrasi kelas dengan agent yang dapat memahami pesan natural guru, menjaga data tetap rapi, dan memberi sinyal dini sebelum masalah siswa terlambat ditangani.

## Setup Production

Panduan Supabase Auth dan Twilio WhatsApp webhook ada di:

```text
docs/setup-supabase-twilio-id.md
```

Untuk demo WhatsApp native group tanpa Twilio Sender berbayar, pakai:

```text
docs/setup-waha.md
```

## Aturan Implementasi

- UI memakai komponen shadcn/ui terlebih dahulu.
- Raw code dibatasi untuk layout, state, data mapping, dan fungsi demo.
- Ikon memakai Lucide React.
- Tidak memakai emoji sebagai elemen UI.
- Data demo siswa hanya untuk simulasi pitch, bukan data produksi.
