## Tech Stack Aktif

Project utama ada di `my-app` dan menggunakan stack berikut:

- Next.js `16.1.6` dengan App Router.
- React `19.2.3`.
- TypeScript `5`.
- Tailwind CSS `4` via `@tailwindcss/postcss`.
- shadcn/ui CLI `4.x`, style `radix-nova`, base `radix`, icon library `lucide`.
- Firebase `12.x` untuk Auth dan Firestore.
- Groq SDK `1.x` dan Groq OpenAI-compatible API untuk fitur AI.
- Motion stack: `motion/react` dan `framer-motion`.
- Markdown: `react-markdown` dan `remark-gfm`.
- Testing: Jest `30` untuk unit/component tests dan Playwright `1.58` untuk E2E.
- Package manager project: `npm` karena ada `package-lock.json`.

## Aturan Penting Next.js

Ini Next.js 16, jangan asumsi API lama. Sebelum edit fitur Next yang sensitif, cek kondisi project saat ini dan dokumentasi yang tersedia dari instalasi/dependency resmi.

Prinsip:
- Server Component default untuk konten statis.
- `"use client"` hanya untuk komponen yang butuh state, event handler, effect, browser API.
- Jangan jadikan semua section client component kalau tidak perlu.
- Jangan pakai dynamic import berlebihan untuk section utama, karena bisa bikin bagian bawah blank/placeholder lama.
- Karena `components.json` saat ini `rsc: false`, tetap cek pola file existing sebelum memindahkan komponen antara server/client.

## Component-First Workflow

Prioritas saat bikin/improve UI:

1. Cari component/block dulu dari registry:
   - shadcn/ui
   - Magic UI
   - ScrollXUI
   - Aceternity UI

2. Baru raw code untuk:
   - layout glue
   - spacing kecil
   - mapping data
   - penyesuaian responsive
   - integrasi content SkillPath A.I.

3. Hindari bikin komponen kompleks dari nol kalau sudah ada block/template yang cocok.

## Commands Registry

Cek konfigurasi project:
`npx shadcn@latest info --json`

Cari component:
`npx shadcn@latest search @shadcn -q "contact"`
`npx shadcn@latest search @scrollxui -q "contact"`
`npx shadcn@latest search @aceternity -q "card"`

Tambah component/block:
`npx shadcn@latest add button card badge field input textarea`
`npx shadcn@latest add @scrollxui/contact-sections/contact-with-pixelbackground`

Setelah add component:
- baca file yang ditambahkan
- cek import alias `@/`
- sesuaikan warna ke token project
- hapus demo text
- integrasikan dengan copy/data SkillPath A.I.
- pastikan `npm run lint` dan `npm run build` pass

