// Sekali jalan: membuat kunci notifikasi dan perintah jadwal Supabase.
//   npm run setup:reminder -- https://mandalart-two.vercel.app
// Hasilnya ditulis ke .reminder/ (tidak ikut git). Jangan bagikan isinya.
import { randomBytes } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import * as webpush from 'web-push'

const site = (process.argv[2] ?? 'https://mandalart-two.vercel.app').replace(/\/+$/, '')
if (!/^https:\/\/[\w.-]+$/.test(site)) { console.error('Alamat web harus seperti https://nama.vercel.app'); process.exit(1) }
if (existsSync('.reminder/vercel.env')) {
  console.error('.reminder/vercel.env sudah ada. Kunci baru akan memutus perangkat yang sudah terdaftar.\nHapus folder .reminder dulu kalau memang mau membuat ulang.')
  process.exit(1)
}

const vapid = webpush.generateVAPIDKeys()
const secret = randomBytes(32).toString('hex')
mkdirSync('.reminder', { recursive: true })
writeFileSync('.reminder/vercel.env', `VITE_VAPID_PUBLIC_KEY=${vapid.publicKey}
VAPID_PRIVATE_KEY=${vapid.privateKey}
VAPID_SUBJECT=${site}
REMINDER_SECRET=${secret}
`)
writeFileSync('.reminder/supabase-cron.sql', `-- Tempel di Supabase > SQL Editor, lalu Run. Memanggil web tiap 5 menit.
create extension if not exists pg_cron;
create extension if not exists pg_net;
select cron.schedule('mandalart-pengingat', '*/5 * * * *', $job$
  select net.http_post(
    url := '${site}/api/remind',
    headers := '{"Authorization": "Bearer ${secret}", "Content-Type": "application/json"}'::jsonb,
    body := '{}'::jsonb,
    timeout_milliseconds := 20000
  );
$job$);
`)

// so the reminder card also shows on the dev server
const line = `VITE_VAPID_PUBLIC_KEY=${vapid.publicKey}`
const local = existsSync('.env.local') ? readFileSync('.env.local', 'utf8') : ''
writeFileSync('.env.local', /^VITE_VAPID_PUBLIC_KEY=.*$/m.test(local)
  ? local.replace(/^VITE_VAPID_PUBLIC_KEY=.*$/m, line)
  : `${local.replace(/\s*$/, '')}\n${line}\n`)

console.log(`Selesai. Dua file dibuat di folder .reminder:
  1. vercel.env          -> Vercel > Settings > Environment Variables > Import .env
  2. supabase-cron.sql   -> Supabase > SQL Editor > Run
Tambahkan juga di Vercel: SUPABASE_SECRET_KEY (Supabase > Project Settings > API Keys > Secret keys).
Setelah itu Redeploy.`)
