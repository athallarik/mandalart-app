import { Minus, Plus } from 'lucide-react'
import { DAILY, DAY_NAMES } from '@/domain/schedule'
import { cn } from '@/shared/lib/cn'
import { Segmented } from '@/shared/ui/Segmented'

const KINDS = [
  { value: 'daily', label: 'Tiap hari' },
  { value: 'days', label: 'Hari tertentu' },
  { value: 'weekly', label: 'Per minggu' },
]
const HINT = {
  daily: 'Muncul dan dihitung di lembar setiap hari.',
  days: 'Hanya muncul dan dihitung di hari yang dipilih.',
  weekly: 'Harinya bebas. Selalu muncul, tapi tidak wajib di hari tertentu.',
}
const START = { daily: DAILY, days: { kind: 'days', days: [0, 2, 4] }, weekly: { kind: 'weekly', times: 3 } }

/** When an action should be done. `value` is a Schedule. */
export function SchedulePicker({ value, onChange, note }) {
  const s = value ?? DAILY
  const toggle = (d) => onChange({ kind: 'days', days: s.days.includes(d) ? s.days.filter((x) => x !== d) : [...s.days, d].sort() })
  const round = 'pressable grid size-11 place-items-center text-muted hover:bg-sunk hover:text-ink disabled:opacity-40'

  return (
    <div className="flex flex-col gap-2">
      <p className="label text-ink" aria-hidden>Jadwal</p>
      <Segmented label="Jadwal" size="sm" value={s.kind} options={KINDS} onChange={(kind) => kind !== s.kind && onChange(START[kind])}
        className="w-full [&>button]:flex-1 [&>button]:px-2 sm:w-fit sm:[&>button]:flex-none sm:[&>button]:px-3.5" />
      {s.kind === 'days' && (
        <div role="group" aria-label="Pilih hari" className="grid max-w-sm grid-cols-7 gap-1.5">
          {DAY_NAMES.map((name, d) => {
            const on = s.days.includes(d)
            return (
              <button key={name} type="button" aria-pressed={on} onClick={() => toggle(d)}
                className={cn('pressable h-11 rounded-[var(--radius-control)] border text-[0.8125rem] font-semibold transition-[background-color,border-color,color] duration-150',
                  on ? 'border-kon bg-kon text-on-kon' : 'border-[#d9cdb9] bg-white text-muted hover:border-ink/50')}>
                {name}
              </button>
            )
          })}
        </div>
      )}
      {s.kind === 'weekly' && (
        <div className="flex items-center gap-3">
          <div className="flex items-center overflow-hidden rounded-[var(--radius-control)] border border-[#d9cdb9] bg-white">
            <button type="button" className={round} aria-label="Kurangi" disabled={s.times <= 1} onClick={() => onChange({ kind: 'weekly', times: s.times - 1 })}><Minus className="size-4" aria-hidden /></button>
            <output className="numeral w-9 text-center text-[1.375rem]" aria-live="polite">{s.times}</output>
            <button type="button" className={round} aria-label="Tambah" disabled={s.times >= 6} onClick={() => onChange({ kind: 'weekly', times: s.times + 1 })}><Plus className="size-4" aria-hidden /></button>
          </div>
          <span className="text-sm text-muted">kali seminggu</span>
        </div>
      )}
      <p className="text-[0.8125rem] text-muted">{HINT[s.kind]}{note ? ` ${note}` : ''}</p>
    </div>
  )
}
