# Setup WAHA untuk JagooClass

WAHA dipakai kalau kamu ingin demo WhatsApp agentic tanpa membayar Twilio WhatsApp Sender.

> Catatan jujur: WAHA memakai sesi WhatsApp Web. Ini cocok untuk demo/lomba dan proof of concept, tetapi jangan dipresentasikan sebagai integrasi resmi WhatsApp production.

## 1. Isi Env App

Buka `.env.local`, lalu isi bagian ini:

```env
WHATSAPP_PROVIDER=waha

WAHA_API_URL=http://localhost:3001
WAHA_API_KEY=token-random-untuk-api-waha
WAHA_SESSION=default
WAHA_WEBHOOK_HMAC_KEY=token-random-untuk-webhook
WAHA_ALLOWED_CHAT_IDS=
```

Keterangan:

- `WAHA_API_KEY` dipakai app JagooClass saat mengirim pesan lewat WAHA.
- `WAHA_WEBHOOK_HMAC_KEY` dipakai untuk memastikan webhook benar-benar dari WAHA.
- `WAHA_ALLOWED_CHAT_IDS` boleh kosong saat demo awal. Setelah tahu ID grup, isi dengan ID grup agar bot hanya memproses grup itu.

## 2. Jalankan JagooClass

Terminal 1:

```powershell
npm run dev
```

JagooClass berjalan di:

```text
http://localhost:3000
```

## 3. Jalankan WAHA

Terminal 2:

```powershell
docker run --rm -it --name waha-jagooclass `
  -p 3001:3000 `
  -e WAHA_API_KEY=token-random-untuk-api-waha `
  -e WHATSAPP_HOOK_URL=http://host.docker.internal:3000/api/waha/webhook `
  -e WHATSAPP_HOOK_EVENTS=message `
  -e WHATSAPP_HOOK_HMAC_KEY=token-random-untuk-webhook `
  devlikeapro/waha
```

Samakan nilai:

- `WAHA_API_KEY` di Docker dengan `.env.local`.
- `WHATSAPP_HOOK_HMAC_KEY` di Docker dengan `WAHA_WEBHOOK_HMAC_KEY` di `.env.local`.

## 4. Login WhatsApp

1. Buka WAHA dashboard/API di:

```text
http://localhost:3001
```

2. Start session `default`.
3. Scan QR memakai WhatsApp.
4. Masukkan akun WhatsApp itu ke grup kelas.

Saran: gunakan nomor khusus demo, bukan nomor pribadi utama.

## 5. Test Agent di Grup

Kirim pesan di grup:

```text
Al Fito sakit, Lingga izin, Rizky alfa
```

Alur yang terjadi:

1. WAHA membaca pesan grup.
2. WAHA memanggil `POST /api/waha/webhook`.
3. JagooClass menyimpan pesan ke `messages`.
4. Agent memproses intent.
5. Presensi masuk ke tabel `attendance`.
6. Balasan dikirim lagi ke grup lewat WAHA.
7. Jejak keputusan masuk ke `agent_actions`.

## 6. Batasi Hanya Grup Kelas

Saat pertama kali testing, biarkan:

```env
WAHA_ALLOWED_CHAT_IDS=
```

Setelah pesan grup berhasil masuk, buka Supabase table `messages`, lalu lihat:

```text
raw_payload.payload.from
```

Kalau nilainya berakhiran `@g.us`, itulah ID grup. Masukkan ke `.env.local`:

```env
WAHA_ALLOWED_CHAT_IDS=120363xxxxxxxxxx@g.us
```

Restart `npm run dev` setelah env berubah.

## 7. Risiko

- Sesi bisa logout dan perlu scan QR ulang.
- WhatsApp bisa membatasi akun kalau dipakai spam.
- Jangan kirim broadcast besar-besaran.
- Untuk lomba, jelaskan sebagai "prototype agentic via WhatsApp Web gateway".

## 8. Referensi

- WAHA quick start: <https://waha.devlike.pro/docs/overview/quick-start/>
- WAHA webhooks: <https://waha.devlike.pro/docs/how-to/receive-messages/>
- WAHA groups: <https://waha.devlike.pro/docs/how-to/groups/>
