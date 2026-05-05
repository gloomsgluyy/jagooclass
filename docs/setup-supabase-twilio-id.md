# Setup Supabase Auth + Twilio WhatsApp untuk JagooClass

Dokumen ini menjelaskan langkah agar JagooClass punya **user login web** dan **WhatsApp webhook real**.

> Penting: jangan commit `.env.local`. Secret Supabase dan Twilio hanya boleh ada di environment lokal/deployment.

Kalau kamu tidak ingin membayar WhatsApp Sender Twilio untuk demo grup WhatsApp native, gunakan WAHA di `docs/setup-waha.md`.

## 1. Siapkan Supabase

Masuk ke Supabase Dashboard, lalu buka:

`Project Settings` -> `API`

Ambil nilai berikut:

- `Project URL`
- `anon public` atau `publishable key`
- `service_role` / secret key

Buat file `.env.local` di root project:

```env
NEXT_PUBLIC_SUPABASE_URL=https://PROJECT_REF.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=ISI_ANON_ATAU_PUBLISHABLE_KEY
SUPABASE_SERVICE_ROLE_KEY=ISI_SECRET_SERVICE_ROLE_KEY

ADMIN_SETUP_TOKEN=buat-token-random-panjang

APP_PUBLIC_URL=http://localhost:3000

TWILIO_ACCOUNT_SID=ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
TWILIO_AUTH_TOKEN=isi-auth-token-twilio
TWILIO_WHATSAPP_FROM=whatsapp:+14155238886
TWILIO_CONVERSATIONS_SERVICE_SID=ISxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
SKIP_TWILIO_SIGNATURE_VALIDATION=true
```

Catatan:

- `NEXT_PUBLIC_SUPABASE_URL` dan `NEXT_PUBLIC_SUPABASE_ANON_KEY` dipakai untuk login browser.
- `SUPABASE_SERVICE_ROLE_KEY` dipakai server untuk membuat user, webhook, dan insert data.
- Jangan taruh `SUPABASE_SERVICE_ROLE_KEY` di frontend.
- Untuk project ini, URL Supabase dari Project ID adalah `https://lwbrmvbmttxyftjslzny.supabase.co`.

## 2. Buat Tabel Database

Di Supabase Dashboard:

`SQL Editor` -> `New query`

Copy semua isi file:

```text
supabase/schema.sql
```

Lalu klik `Run`.

Schema ini akan membuat tabel:

- `classes`
- `app_users`
- `students`
- `attendance`
- `tasks`
- `task_submissions`
- `schedules`
- `messages`
- `agent_actions`
- `notification_logs`

## 3. Buat User Web

User web dibuat lewat Supabase Auth dan tabel `app_users`.

Di PowerShell:

```powershell
$env:USER_EMAIL="eska@example.com"
$env:USER_PASSWORD="PasswordKuat123!"
$env:USER_FULL_NAME="Bu Eska Rini Mursiti"
$env:USER_ROLE="teacher"
npm run user:create
```

Role yang tersedia:

- `admin`
- `teacher`
- `secretary`
- `student`

Setelah berhasil, jalankan app:

```powershell
npm run dev
```

Buka:

```text
http://localhost:3000/login
```

Login dengan email dan password yang dibuat.

## 4. Import Data Siswa Real

Buat CSV data siswa dengan format:

```csv
full_name,nis,nisn,whatsapp_number,guardian_number
Nama Siswa 1,XI2-001,0000000001,whatsapp:+6281234567890,whatsapp:+6281234567891
```

Simpan misalnya sebagai:

```text
supabase/students-real.csv
```

Import:

```powershell
$env:STUDENTS_CSV="supabase\students-real.csv"
npm run students:import
```

Kenapa ini penting:

Webhook WhatsApp akan membaca pesan guru seperti:

```text
Al Fito sakit, Lingga izin, Rizky alfa
```

Lalu agent mencocokkan nama siswa dengan tabel `students`. Kalau nama belum ada di database, agent akan meminta validasi manual.

## 5. Setup Twilio WhatsApp Sandbox

Masuk ke Twilio Console, lalu buka:

`Messaging` -> `Try it out` -> `Send a WhatsApp message`

Aktifkan sandbox WhatsApp.

Di halaman sandbox, Twilio akan memberi instruksi seperti:

```text
join something-word
```

Kirim kode itu dari WhatsApp kamu ke nomor sandbox Twilio.

### Ambil kredensial Twilio

Buka Twilio Console lalu cari:

`Account Info` -> `Account SID`

Nilainya selalu diawali `AC...`.

Untuk `TWILIO_AUTH_TOKEN`:

1. Masuk ke Twilio Console.
2. Buka `Account Info`.
3. Klik reveal / show pada `Auth Token`.
4. Salin nilainya ke `.env.local`.

Untuk `TWILIO_WHATSAPP_FROM`:

- Kalau masih pakai sandbox, gunakan:

```env
TWILIO_WHATSAPP_FROM=whatsapp:+14155238886
```

- Kalau production, pakai WhatsApp sender resmi yang sudah terdaftar di Twilio Console. Nilai `From` harus sama persis dengan sender yang aktif, termasuk prefix `whatsapp:`.

Untuk `TWILIO_CONVERSATIONS_SERVICE_SID`:

- Dipakai kalau ingin mode "grup virtual" yang dikelola Twilio Conversations.
- Buka Twilio Console -> `Messaging` atau `Conversations` -> `Services`.
- Buat service baru misalnya `JagooClass XI SIJA 2`.
- Salin `Service SID` yang diawali `IS...`.

Untuk `SKIP_TWILIO_SIGNATURE_VALIDATION`:

- `true` hanya untuk lokal atau ngrok.
- `false` untuk production.
- Saat production, signature validation harus tetap aktif.

## 6. Expose Localhost dengan Ngrok

Install ngrok kalau belum ada.

Jalankan app:

```powershell
npm run dev
```

Di terminal lain:

```powershell
ngrok http 3000
```

Ngrok akan memberi URL seperti:

```text
https://abc-123.ngrok-free.app
```

Update `.env.local`:

```env
APP_PUBLIC_URL=https://abc-123.ngrok-free.app
SKIP_TWILIO_SIGNATURE_VALIDATION=true
```

Restart dev server setelah env berubah.

## 7. Pasang Webhook di Twilio

Di Twilio WhatsApp Sandbox settings, cari bagian:

```text
When a message comes in
```

Isi URL:

```text
https://abc-123.ngrok-free.app/api/twilio/whatsapp
```

Method:

```text
POST
```

Save.

Untuk mode direct WhatsApp 1:1, webhook-nya:

```text
https://abc-123.ngrok-free.app/api/twilio/whatsapp
```

Untuk mode zero-touch group virtual Twilio Conversations, buka:

`Conversations` -> `Services` -> pilih service JagooClass -> `Webhooks`

Aktifkan event message added, lalu arahkan webhook ke:

```text
https://abc-123.ngrok-free.app/api/twilio/conversations
```

Method:

```text
POST
```

Sekarang coba kirim WhatsApp ke sandbox:

```text
Al Fito sakit, Lingga izin, Rizky alfa
```

Jika nama siswa cocok dengan database, JagooClass akan:

1. Simpan pesan inbound ke tabel `messages`.
2. Jalankan agent parser.
3. Update tabel `attendance`.
4. Simpan log ke `agent_actions`.
5. Balas WhatsApp lewat TwiML.

## 8. Production Settings

Saat sudah deploy ke domain production, ubah env:

```env
APP_PUBLIC_URL=https://domain-kamu.com
SKIP_TWILIO_SIGNATURE_VALIDATION=false
```

Webhook Twilio production:

```text
https://domain-kamu.com/api/twilio/whatsapp
```

Wajib:

- Pakai HTTPS.
- `APP_PUBLIC_URL` harus sama persis dengan domain yang dipasang di Twilio.
- Jangan matikan signature validation di production.

## 9. Cek Koneksi

Health check Supabase:

```text
http://localhost:3000/api/health/supabase
```

Jika berhasil, response kira-kira:

```json
{
  "ok": true,
  "data": [
    {
      "id": "...",
      "name": "XI SIJA 2"
    }
  ]
}
```

## 10. Troubleshooting

### Login gagal

Cek:

- `.env.local` sudah benar.
- User sudah dibuat dengan `npm run user:create`.
- Email/password benar.
- Supabase Auth email confirmation tidak memblokir user.

### Webhook tidak terpanggil

Cek:

- Ngrok masih aktif.
- URL webhook Twilio benar.
- Method webhook `POST`.
- App masih jalan di port 3000.

### Twilio 403 Invalid Signature

Untuk lokal:

```env
SKIP_TWILIO_SIGNATURE_VALIDATION=true
```

Untuk production:

```env
SKIP_TWILIO_SIGNATURE_VALIDATION=false
APP_PUBLIC_URL=https://domain-yang-sama-dengan-webhook-twilio.com
```

### Agent tidak update presensi

Cek:

- Nama siswa sudah ada di tabel `students`.
- Penulisan nama di pesan WhatsApp cukup mirip dengan `full_name`.
- Pesan mengandung status: `sakit`, `izin`, atau `alfa`.

### Mode tanpa campur tangan manusia

Kalau targetnya tidak ada guru yang forward ulang pesan, jangan memakai pola "guru forward dari grup kelas". Ada beberapa opsi yang lebih benar:

| Opsi | Bisa otomatis? | Cocok production? | Catatan |
| --- | --- | --- | --- |
| Twilio WhatsApp 1:1 | Ya | Ya | Semua guru/siswa chat langsung ke nomor bot. Webhook langsung jalan. |
| Twilio Conversations virtual group | Ya | Ya | Twilio membuat ruang percakapan sendiri dengan peserta WhatsApp. Di project ini endpointnya `/api/twilio/conversations`. |
| Meta/WhatsApp Groups API | Terbatas | Terbatas | Perlu syarat bisnis tertentu, invite link, dan batasan peserta. Tidak sama dengan membaca grup WhatsApp lama yang sudah ada. |
| WhatsApp Web automation unofficial | Ya | Tidak direkomendasikan | Bisa membaca grup biasa, tapi rentan banned, rapuh, dan tidak aman untuk klaim production. |

Rekomendasi untuk JagooClass:

1. Pakai Twilio Conversations sebagai "Grup JagooClass".
2. Semua peserta join/opt-in sekali di awal.
3. Setelah itu pesan presensi, tugas, dan info kelas masuk ke webhook tanpa guru forward ulang.
4. Agent memproses otomatis, menyimpan ke Supabase, dan membalas ke percakapan.

Yang tidak bisa dijanjikan dengan Twilio biasa:

- Bot join ke grup WhatsApp kelas yang sudah ada.
- Bot membaca semua pesan dari grup WhatsApp native.
- Bot mengelola admin/member grup WhatsApp native lama.

Kalau butuh "rasa grup" tetapi tetap resmi, gunakan Twilio Conversations virtual group. Kalau harus membaca grup WhatsApp native yang sudah ada, itu masuk area unofficial dan tidak cocok disebut production-grade.

### Alur agent yang benar

Di project ini, agent production saat ini:

- membaca pesan WhatsApp inbound,
- mendeteksi intent,
- update presensi jika nama siswa cocok,
- mengirim reminder tugas otomatis jika data target tersedia,
- mencatat kasus confidence rendah dan meminta klarifikasi lewat chat,
- menyimpan semua jejak ke database.

Jadi mode production-nya bukan approval manual. Agent boleh otomatis, tetapi tetap meninggalkan audit log agar semua keputusan bisa dilacak.

## 11. Catatan Keamanan

Karena secret pernah dikirim lewat chat, setelah setup selesai sebaiknya:

1. Buka Supabase Dashboard.
2. Rotate/regenerate service role secret.
3. Update `.env.local` dan deployment env.
4. Jangan kirim secret lagi di chat.

## 12. Referensi Resmi

- Twilio WhatsApp quickstart: <https://www.twilio.com/docs/whatsapp/quickstart>
- Twilio Auth Token: <https://www.twilio.com/docs/iam/api/authtoken>
- Twilio webhook security: <https://www.twilio.com/docs/usage/webhooks/webhooks-security>
- Twilio WhatsApp best practices: <https://www.twilio.com/docs/whatsapp/best-practices-and-faqs>
- Twilio Conversations group texting: <https://www.twilio.com/docs/conversations/group-texting>
- Twilio Conversations limits: <https://www.twilio.com/docs/conversations/conversations-limits>
- Twilio WhatsApp sender rules: <https://help.twilio.com/articles/360017773294-Rules-and-Best-Practices-for-WhatsApp-Messaging-on-Twilio>
