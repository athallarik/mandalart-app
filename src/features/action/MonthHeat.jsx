import { isAchieved } from '@/domain/achievement'
import { isOptional, isScheduled } from '@/domain/schedule'
import { formatShortDate } from '@/shared/lib/format'
import { cn } from '@/shared/lib/cn'

const monthName = new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric', timeZone: 'UTC' })
const iso = (d) => d.toISOString().slice(0, 10)
const DOW = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min']

/** The month of `end` as a calendar: sage when reached, light sage when partly done. onPick: a day is pointed at. */
export function MonthHeat({ action, logsByDate, end, today, picked, onPick }) {
  const [y, m] = end.split('-').map(Number)
  const first = new Date(Date.UTC(y, m - 1, 1))
  const days = new Date(Date.UTC(y, m, 0)).getUTCDate()
  const lead = (first.getUTCDay() + 6) % 7 // Monday first
  const cells = [
    ...Array.from({ length: lead }, () => null),
    ...Array.from({ length: days }, (_, i) => iso(new Date(Date.UTC(y, m - 1, i + 1)))),
  ]

  return (
    <div>
      <h2 className="mb-2 text-[1.125rem] font-bold capitalize">{monthName.format(first)}</h2>
      <div className="grid grid-cols-7 gap-1.5 text-center text-[0.8125rem] text-muted" aria-hidden>
        {DOW.map((d) => <span key={d}>{d}</span>)}
      </div>
      <ul className="mt-1.5 grid grid-cols-7 gap-1.5" aria-label="Kalender bulan ini">
        {cells.map((d, i) => {
          if (!d) return <li key={`x${i}`} aria-hidden />
          const off = !isScheduled(action, d) || (isOptional(action, d) && !isAchieved(action, logsByDate.get(d), d))
          const out = d < action.createdOn || d > today || (off && !logsByDate.get(d))
          const log = logsByDate.get(d)
          const ok = !out && isAchieved(action, log, d)
          const partial = !out && !ok && log && ((log.value != null && log.value > 0) || log.done)
          const state = out ? (off && d <= today && d >= action.createdOn ? 'bukan jadwal' : 'tidak dihitung') : ok ? 'tercapai' : partial ? 'sebagian' : 'tidak'
          return (
            <li key={d} title={`${formatShortDate(d)}: ${state}`} onPointerEnter={out ? undefined : (e) => onPick?.(d, e.currentTarget)} onPointerLeave={() => onPick?.(null)}
              className={cn('grid h-9 place-items-center lg:h-[2.625rem] rounded-[7px] text-[0.9375rem] tabular',
                out ? 'text-muted' : ok ? 'bg-level-4 text-white' : partial ? 'bg-level-2 text-ink' : 'bg-level-0 text-ink',
                (d === today || d === picked) && 'shadow-[0_0_0_2px_var(--paper),0_0_0_4px_var(--ink)]')}>
              {Number(d.slice(8))}
              <span className="sr-only">{formatShortDate(d)}: {state}</span>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
