import { useMemo, useState } from 'react'
import { LogOut, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { signOut } from '@/features/auth/signOut'
import { Page } from '@/shared/ui/Page'
import { Section } from '@/shared/ui/Section'
import { Button } from '@/shared/ui/Button'
import { Dialog } from '@/shared/ui/Dialog'
import { Field, TextInput, inputClass } from '@/shared/ui/Field'
import { Skeleton } from '@/shared/ui/Skeleton'
import { useDeleteAccount, useProfile, useUpdateProfile } from '@/data/hooks'
import { Segmented } from '@/shared/ui/Segmented'
import { TunasPot } from '@/features/mascot/TunasPot'
import { ReminderSetting } from '@/features/reminder/ReminderSetting'
import { useMascot } from '@/features/mascot/mascotContext'

const ID_ZONES = ['Asia/Jakarta', 'Asia/Makassar', 'Asia/Jayapura']
const ZONE_LABEL = { 'Asia/Jakarta': 'WIB — Asia/Jakarta', 'Asia/Makassar': 'WITA — Asia/Makassar', 'Asia/Jayapura': 'WIT — Asia/Jayapura' }

function zones() {
  const all = typeof Intl.supportedValuesOf === 'function' ? Intl.supportedValuesOf('timeZone') : []
  return [...ID_ZONES, ...all.filter((z) => !ID_ZONES.includes(z))]
}

function ProfileForm({ profile }) {
  const update = useUpdateProfile()
  const [name, setName] = useState(profile.displayName)
  const [tz, setTz] = useState(profile.timezone)
  const options = useMemo(() => zones(), [])
  const dirty = name !== profile.displayName || tz !== profile.timezone

  async function save(e) {
    e.preventDefault()
    try {
      await update.mutateAsync({ id: profile.id, displayName: name.trim(), timezone: tz })
      toast.success('Pengaturan disimpan')
    } catch {
      toast.error('Gagal menyimpan. Coba lagi.')
    }
  }

  return (
    <Section title="Profil" as="div">
    <form onSubmit={save} className="flex flex-col gap-5">
      <p className="-mt-1 text-sm text-muted">Masuk sebagai <span className="font-semibold text-ink">{profile.email}</span></p>
      <Field label="Nama">
        {({ id }) => <TextInput id={id} value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />}
      </Field>
      <Field label="Zona waktu" hint="Menentukan kapan “hari ini” berganti.">
        {({ id, describedBy }) => (
          <select id={id} className={inputClass} value={tz} onChange={(e) => setTz(e.target.value)} aria-describedby={describedBy}>
            {options.map((z) => <option key={z} value={z}>{ZONE_LABEL[z] ?? z}</option>)}
          </select>
        )}
      </Field>
      <div className="flex justify-end">
        <Button type="submit" disabled={!dirty} loading={update.isPending}>Simpan</Button>
      </div>
    </form>
    </Section>
  )
}

function DangerZone() {
  const del = useDeleteAccount()
  const [open, setOpen] = useState(false)
  const [confirm, setConfirm] = useState('')

  async function run() {
    try { await del.mutateAsync() } catch { toast.error('Akun gagal dihapus. Coba lagi.') }
  }

  return (
    <Section className="flex flex-wrap items-center gap-3">
      <div className="min-w-60 flex-1">
        <h2 className="text-[1.0625rem] font-bold">Sesi & data</h2>
        <p className="mt-1 text-sm text-muted">Keluar dari perangkat ini, atau hapus semua datamu.</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" onClick={signOut}><LogOut className="size-4" strokeWidth={1.75} aria-hidden />Keluar</Button>
        <Button variant="danger" onClick={() => setOpen(true)}><Trash2 className="size-4" strokeWidth={1.75} aria-hidden />Hapus akun</Button>
      </div>
      <Dialog
        open={open}
        onOpenChange={(o) => { setOpen(o); setConfirm('') }}
        title="Hapus akun?"
        description="Semua Mandalart, catatan, dan arsip kamu akan hilang permanen. Ini tidak bisa dibatalkan."
        footer={<>
          <Button variant="ghost" onClick={() => setOpen(false)}>Batal</Button>
          <Button variant="danger" disabled={confirm !== 'HAPUS'} loading={del.isPending} onClick={run}>Hapus permanen</Button>
        </>}
      >
        <Field label="Ketik HAPUS untuk konfirmasi">
          {({ id }) => <TextInput id={id} value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="off" autoCapitalize="characters" />}
        </Field>
      </Dialog>
    </Section>
  )
}

const MASCOT_HINT = {
  on: 'Karakter bergerak tiap kamu mencapai sesuatu atau mengetuknya. Konfeti cuma saat lembar penuh.',
  calm: 'Geraknya kecil, tanpa konfeti.',
  off: 'Semua diam. Muka, daun, dan teksnya tetap ikut progresmu.'
}

function MascotSetting() {
  const { mode, setMode, celebrate } = useMascot()
  return (
    <Section title="Gerak karakter">
      <div className="flex flex-wrap items-center gap-4">
        <TunasPot face="happy" className="h-[53px] w-14" onPoke={() => celebrate('action')} label="Coba gerak karakter" />
        <div className="flex min-w-56 flex-1 flex-col gap-2">
          <Segmented label="Gerak karakter" value={mode} onChange={setMode} className="self-start"
            options={[{ value: 'on', label: 'Aktif' }, { value: 'calm', label: 'Kalem' }, { value: 'off', label: 'Mati' }]} />
          <p className="text-[0.8125rem] text-muted">{MASCOT_HINT[mode]} Disimpan di perangkat ini.</p>
        </div>
      </div>
    </Section>
  )
}

export default function SettingsPage() {
  const { data: profile, isLoading } = useProfile()
  return (
    <Page title="Akun" subtitle="Pengaturan" width="max-w-3xl">
      <div className="flex flex-col gap-5">
        {isLoading || !profile ? <Skeleton className="h-72" /> : <ProfileForm key={profile.id + profile.timezone} profile={profile} />}
        {profile && <ReminderSetting profile={profile} />}
        <MascotSetting />
        <DangerZone />
      </div>
    </Page>
  )
}
