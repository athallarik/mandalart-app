import { toast } from 'sonner'
import { REMINDER_TIMES } from '@/domain/reminder'
import { Button } from '@/shared/ui/Button'
import { inputClass } from '@/shared/ui/Field'
import { Section } from '@/shared/ui/Section'
import { cn } from '@/shared/lib/cn'
import { useUpdateProfile } from '@/data/hooks'
import { useReminder } from './useReminder'

const BLOCKED = {
  unconfigured: 'Pengingat belum disiapkan di server. Langkahnya ada di README bagian Pengingat.',
  install: 'Di iPhone, pasang dulu web ini: buka di Safari, ketuk Share, lalu Add to Home Screen. Buka dari ikonnya, dan pengingat bisa dinyalakan di sini.',
  unsupported: 'Browser ini tidak mendukung notifikasi. Coba Chrome, Edge, atau pasang web ini di HP.',
  denied: 'Notifikasi untuk web ini diblokir. Izinkan lewat pengaturan HP atau browser, lalu buka lagi halaman ini.',
}

export function ReminderSetting({ profile }) {
  const r = useReminder()
  const update = useUpdateProfile()

  async function setTime(reminderTime) {
    try {
      await update.mutateAsync({ id: profile.id, reminderTime })
      toast.success(`Diingatkan tiap jam ${reminderTime}`)
    } catch { toast.error('Gagal menyimpan. Coba lagi.') }
  }

  return (
    <Section title="Pengingat harian" id="pengingat">
      {BLOCKED[r.support] ? <p className="text-sm text-muted">{BLOCKED[r.support]}</p> : (
        <div className="flex flex-col gap-4">
          <div className="flex items-center gap-4">
            <p className="min-w-0 flex-1 text-sm text-muted">Satu notifikasi sehari kalau lembarmu belum penuh. Kalau sudah penuh, nggak ada notifikasi.</p>
            <Switch label="Pengingat di perangkat ini" checked={r.on} disabled={r.busy || r.loading} onChange={(on) => (on ? r.enable() : r.disable())} />
          </div>
          {r.on && (
            <div className="flex flex-wrap items-end gap-3 border-t border-dashed border-rule pt-4">
              <label className="flex flex-col gap-1.5">
                <span className="label text-ink">Jam</span>
                <select className={cn(inputClass, 'w-32 tabular')} value={profile.reminderTime} disabled={update.isPending} onChange={(e) => setTime(e.target.value)}>
                  {REMINDER_TIMES.map((t) => <option key={t}>{t}</option>)}
                </select>
              </label>
              <Button variant="secondary" className="h-12" loading={r.busy} onClick={r.test}>Kirim tes</Button>
              <p className="basis-full text-[0.8125rem] text-muted">Jamnya berlaku untuk semua perangkatmu dan mengikuti zona waktu di Profil.</p>
            </div>
          )}
        </div>
      )}
    </Section>
  )
}

function Switch({ label, checked, onChange, disabled }) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={label} disabled={disabled} onClick={() => onChange(!checked)}
      className="grid h-11 w-14 shrink-0 place-items-center disabled:opacity-50">
      <span className={cn('flex h-7 w-12 items-center rounded-full p-0.5 transition-[background-color] duration-200', checked ? 'bg-done' : 'bg-rule-strong')}>
        <span className={cn('size-6 rounded-full bg-white shadow-[0_1px_2px_rgb(43_38_32/0.3)] transition-transform duration-200 ease-[var(--ease-out)]', checked && 'translate-x-5')} />
      </span>
    </button>
  )
}
