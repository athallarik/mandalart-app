# Mandalart

Web untuk melacak perkembangan diri dengan metode **Mandalart**: 1 tujuan, 8 aspek, 64 aksi. Kamu mencatat progres harian, dan web menyarankan kapan target naik atau turun (*progressive overload*). Grid 9×9-nya diwarnai sesuai seberapa konsisten kamu.

- Desain & keputusan: `docs/superpowers/specs/2026-12-14-mandalart-design.md`
- Rencana pengerjaan: `docs/superpowers/plans/2026-12-14-mandalart.md`
- Arah visual: `docs/DESIGN.md` · konteks produk: `docs/PRODUCT.md`

Stack: Vite + React 19, Supabase (Postgres + Auth + RLS), Tailwind CSS v4, TanStack Query, Motion, Recharts, PWA.

---

## 1. Siapkan Supabase (sekali saja)

1. Buat project baru di [supabase.com](https://supabase.com) (free tier cukup).
2. Buka **SQL Editor**, lalu jalankan isi file ini **berurutan**:
   1. `supabase/migrations/0001_schema.sql`
   2. `supabase/migrations/0002_rls.sql`
   3. `supabase/migrations/0003_functions.sql`
   4. `supabase/migrations/0004_create_mandalart.sql`
   5. `supabase/migrations/0005_schedule_notes_reminder.sql`
3. **Authentication → Sign In / Providers**:
   - Matikan **Allow new users to sign up** (v1 tertutup, hanya untuk yang diundang).
   - Aktifkan **Email**.
   - Opsional: aktifkan **Google**. Isi Client ID dan Secret dari Google Cloud Console.
4. **Authentication → URL Configuration**: isi **Site URL** dengan `http://localhost:5173` dulu. Nanti tambahkan domain Vercel.
5. **Authentication → Users → Invite user**: undang email kamu sendiri (dan teman yang boleh pakai).
6. **Project Settings → API**: salin **Project URL** dan **anon public key**.

## 2. Jalankan di laptop

```bash
npm install
cp .env.example .env.local      # di Windows: copy .env.example .env.local
# isi VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY di .env.local
npm run dev
```

Buka http://localhost:5173, masukkan email yang diundang, lalu klik tautan di email.

Perintah lain:

| Perintah | Fungsi |
|---|---|
| `npm test` | Semua test (logika domain, data, komponen, dan SQL di Postgres in-memory) |
| `npm run lint` | ESLint |
| `npm run build` | Build produksi ke `dist/` |

### Cek keamanan data (RLS) di project asli

Undang 2 user test dan beri mereka password di dashboard Supabase. Buat `.env.test.local` berisi `TEST_A_EMAIL`, `TEST_A_PASSWORD`, `TEST_B_EMAIL`, dan `TEST_B_PASSWORD`, lalu jalankan:

```bash
node --env-file=.env.local --env-file=.env.test.local scripts/rls-check.mjs
```

Kalau keluar `RLS OK`, user B tidak bisa membaca atau mengubah data user A.

## 3. Deploy ke Vercel

1. Push repo ke GitHub, lalu **Import Project** di Vercel (preset: Vite).
2. Di **Environment Variables**, isi `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY`.
3. Deploy. `vercel.json` sudah mengarahkan semua halaman ke `index.html`.
4. Di Supabase **URL Configuration**, tambahkan domain Vercel (misal `https://mandalart.vercel.app`) ke **Site URL** dan **Redirect URLs**.
5. Kalau pakai Google login, tambahkan domain yang sama di **Authorized JavaScript origins** di Google Cloud Console.

Setelah dibuka di HP, pilih **Add to Home Screen**. Web akan terpasang seperti aplikasi.

> Catatan free tier: project Supabase gratis di-*pause* kalau 7 hari tidak ada aktivitas. Kalau kamu buka web ini tiap hari, aman.

## Pengingat harian (opsional)

Satu notifikasi sehari pada jam pilihanmu, hanya kalau lembar hari itu belum penuh. Alurnya: Supabase Cron memanggil `/api/remind` di Vercel tiap 5 menit, lalu fungsi itu mengirim notifikasi ke perangkat yang jamnya sudah tiba.

1. Jalankan `npm install`, lalu `npm run setup:reminder -- https://domain-kamu.vercel.app`. Dua file dibuat di folder `.reminder/` (tidak ikut git, jangan dibagikan).
2. **Vercel → Settings → Environment Variables**: import `.reminder/vercel.env`. Tambahkan juga `SUPABASE_SECRET_KEY` dari Supabase **Project Settings → API Keys → Secret keys**. Kunci ini bisa membaca semua data, jadi simpan sebagai *Secret* dan jangan pernah beri awalan `VITE_`.
3. **Redeploy**.
4. **Supabase → SQL Editor**: jalankan isi `.reminder/supabase-cron.sql`.
5. Buka web di HP. Di iPhone harus dari ikon Home Screen (iOS 16.4+). Lalu **Akun → Pengingat harian**, nyalakan, dan ketuk **Kirim tes**.

Mematikan jadwalnya: `select cron.unschedule('mandalart-pengingat');` di SQL Editor.

## 4. Membuka untuk umum (nanti, v2)

Arsitekturnya sudah multi-user. Yang perlu ditambah saat membuka pendaftaran:

- Nyalakan lagi **Allow new users to sign up**.
- Pasang SMTP sendiri (misal Resend), karena email bawaan Supabase dibatasi ketat.
- Verifikasi Google OAuth consent screen.
- Halaman kebijakan privasi dan proteksi spam pendaftaran (misal CAPTCHA di Supabase Auth).

## Struktur folder

```
src/
  main.jsx          titik masuk
  app/              App, daftar route, AppShell (header + tab bar HP)
  shared/
    ui/             komponen dasar: Button, Field, Dialog, NumberStepper, Page, Section, Mark, ...
    lib/            supabase, session, format, cn, queryClient
    styles/         tokens.css (palet Kalender Terakota) + global.css
  domain/           aturan inti (tercapai, konsistensi, streak, naik/turun target, ringkasan): fungsi murni + test
  data/             akses Supabase, mapper, hooks TanStack Query
  features/         satu folder per layar/fitur
    auth/  grid/  log/  action/  archive/  settings/  wizard/
    reminder/       pengingat harian: langganan notifikasi + pengaturannya
    mascot/         Tunas: maskot afirmasi (momen, kalimat acak, mode Aktif/Kalem/Mati)
  dev/              harness visual khusus dev (src/dev/app-harness.html), tidak ikut build
  test/             setup Vitest
api/                fungsi Vercel: remind.js (pengingat), push-test.js (tombol Kirim tes)
supabase/           migrasi SQL + test-nya
docs/               DESIGN.md, PRODUCT.md, spec & plan
scripts/            screenshot harness + cek RLS (khusus dev)
```

Harness dev: jalankan `npm run dev`, lalu buka `/src/dev/app-harness.html?path=/catat`.
Tambah `&tunas=sheet` (atau `action`, `aspect`, `streak`, `target-up`, `comeback`) untuk melihat Tunas, `&anon=1` untuk halaman Masuk, dan `&short=1` untuk periode pendek (peta dengan kotak besar).
