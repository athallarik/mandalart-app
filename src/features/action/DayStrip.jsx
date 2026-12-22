import { isAchieved } from '@/domain/achievement'
import { isOptional, isScheduled } from '@/domain/schedule'
import { formatShortDate } from '@/shared/lib/format'
import { cn } from '@/shared/lib/cn'

/** Calendar strip for yes/no actions: one dyed square per day. */
export function DayStrip({ action, logsByDate, dates, today }) {
  return (
    <ul className="grid max-w-2xl grid-cols-7 gap-1.5 md:grid-cols-14" aria-label="Riwayat harian">
      {dates.map((d) => {
        const early = d < action.createdOn
        const ok = !early && isAchieved(action, logsByDate.get(d), d)
        const before = early || (!ok && (!isScheduled(action, d) || isOptional(action, d)))
        return (
          <li key={d} title={formatShortDate(d)}
            className={cn('aspect-square rounded-[var(--radius-cell)]', before ? 'opacity-30' : '', d === today && 'shadow-[0_0_0_2px_var(--kon)]')}
            style={{ backgroundColor: ok ? 'var(--level-4)' : 'var(--level-0)' }}>
            <span className="sr-only">{formatShortDate(d)}: {early ? 'belum ada' : before ? 'bukan jadwal' : ok ? 'tercapai' : 'tidak'}</span>
          </li>
        )
      })}
    </ul>
  )
}
