import { useState } from 'react'
import { BellRing, X } from 'lucide-react'
import { Button } from '@/shared/ui/Button'
import { useReminder } from './useReminder'

const KEY = 'mandalart.reminder-nudge'
const seen = () => { try { return localStorage.getItem(KEY) === '1' } catch { return true } }

/** Offered once on Catat, on devices that can actually get the reminder. */
export function ReminderNudge({ time }) {
  const r = useReminder()
  const [hidden, setHidden] = useState(seen)
  if (hidden || r.support !== 'ready' || r.loading || r.on) return null

  const close = () => {
    try { localStorage.setItem(KEY, '1') } catch { /* storage unavailable */ }
    setHidden(true)
  }
  return (
    <section className="card relative flex flex-wrap items-center gap-x-4 gap-y-3 p-4 pr-12 md:px-5 md:pr-14" aria-label="Pengingat harian">
      <BellRing className="size-5 shrink-0 text-kon" strokeWidth={2} aria-hidden />
      <p className="min-w-48 flex-1 text-sm"><span className="font-bold">Mau diingatkan tiap jam {time}?</span> <span className="text-muted">Cuma kalau masih ada aksi yang belum tercapai. Jamnya bisa diganti di Akun.</span></p>
      <Button loading={r.busy} onClick={async () => { if (await r.enable()) close() }}>Nyalakan</Button>
      <button type="button" onClick={close} aria-label="Tutup" className="pressable absolute right-1.5 top-1.5 grid size-11 place-items-center rounded-[var(--radius-control)] text-muted hover:bg-sunk hover:text-ink"><X className="size-4" aria-hidden /></button>
    </section>
  )
}
