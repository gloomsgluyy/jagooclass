# JagooClass Production Setup

## 1. Supabase

1. Create a Supabase project.
2. Copy the `supabase/schema.sql` contents into the SQL editor and run it.
3. Fill `.env.local` from `.env.example`.
4. Put your Supabase URL and service role key only in server-side env.

Required env for web login:

```bash
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-or-publishable-key
SUPABASE_SERVICE_ROLE_KEY=your-secret-or-service-role-key
ADMIN_SETUP_TOKEN=change-this-long-random-string
```

`SUPABASE_SERVICE_ROLE_KEY` alone is not enough. The app also needs the project URL and an anon/publishable key for browser sessions.

## 2. Create Users

Use the script:

```bash
USER_EMAIL=eskarini@example.com \
USER_PASSWORD=StrongPassword123! \
USER_FULL_NAME="Bu Eska Rini Mursiti" \
USER_ROLE=teacher \
npm run user:create
```

You can also change `USER_ROLE` to `admin`, `secretary`, or `student`.

After the user exists, open `/login` and sign in with that email/password.

## 3. Import Real Students

Prepare a CSV with this header:

```csv
full_name,nis,nisn,whatsapp_number,guardian_number
```

Then run:

```bash
STUDENTS_CSV=supabase/students-real.csv npm run students:import
```

## 4. Twilio WhatsApp Webhook

Kalau tidak ingin membayar WhatsApp Sender Twilio untuk demo, pakai WAHA:

`docs/setup-waha.md`

### Local testing

1. Run the app locally on port 3000.
2. Expose it with ngrok:

```bash
ngrok http 3000
```

3. Copy the public HTTPS URL from ngrok.
4. Set:

```bash
APP_PUBLIC_URL=https://xxxxx.ngrok-free.app
SKIP_TWILIO_SIGNATURE_VALIDATION=true
```

5. In Twilio Console, set the WhatsApp sandbox webhook to:

`https://xxxxx.ngrok-free.app/api/twilio/whatsapp`

### Zero-touch group mode

Kalau kamu mau mode grup yang sepenuhnya otomatis, pakai Twilio Conversations:

1. Buat `Conversations Service` di Twilio Console.
2. Tambahkan peserta WhatsApp yang diperlukan.
3. Pasang webhook event message added ke:

`https://xxxxx.ngrok-free.app/api/twilio/conversations`

Mode ini yang dipakai kalau kamu mau agent yang menangani percakapan tanpa guru forward ulang pesan.

### Production

1. Deploy the app to a public HTTPS domain.
2. Set `APP_PUBLIC_URL` to that production domain.
3. Set `SKIP_TWILIO_SIGNATURE_VALIDATION=false`.
4. Keep `TWILIO_AUTH_TOKEN` in server env only.

## 4. Webhook Payload

Twilio sends form-encoded fields such as:

- `From`
- `To`
- `Body`
- `MessageSid`

JagooClass stores the inbound message, runs the agent, logs the action, and returns TwiML `<Message>` as the reply.

Untuk Conversations, payload utamanya mirip, tetapi route-nya memakai:

`/api/twilio/conversations`
