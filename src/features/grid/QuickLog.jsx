import { Link } from 'react-router'
import { isAchieved } from '@/domain/achievement'
import { targetOn } from '@/domain/targets'
import { formatNumber } from '@/shared/lib/format'
import { cn } from '@/shared/lib/cn'
import { rowsForDate, weekProgress } from '@/domain/sheet'

const MAX = 6

/** A glance at today's sheet: up to six actions, open ones first, each leading to Catat. */
export function QuickLog({ tree, logsByAction, today }) {
  const rows = rowsForDate(tree, today).flatMap((g) => g.actions).map((a) => {
    const log = logsByAction.get(a.id)?.get(today)
    const week = weekProgress(a, logsByAction.get(a.id), today)
    return { a, log, week, done: isAchieved(a, log, today) }
  })
  if (!rows.length) return null
  // what is still expected today, then free-choice ones, then what is finished
  const rank = (r) => (r.done || r.week?.met ? 2 : r.week ? 1 : 0)
  const shown = [...rows].sort((x, y) => rank(x) - rank(y)).slice(0, MAX)

  return (
    <section className="card px-5 pb-2 pt-1" aria-labelledby="quick-log">
      <div className="flex items-center justify-between py-3">
        <h2 id="quick-log" className="label text-ink">Catat cepat</h2>
        <Link to="/catat" className="text-[0.8125rem] font-semibold text-kon hover:text-ink">Semua aksi</Link>
      </div>
      <ul>
        {shown.map(({ a, log, week, done }) => {
          const sub = a.type === 'numeric' ? `Target ${formatNumber(targetOn(a.targetHistory, today))} ${a.unit ?? ''}` : a.type === 'boolean' ? 'Ya / tidak' : 'Sekali jadi'
          const value = a.type === 'numeric' ? (log?.value != null ? formatNumber(log.value) : '—')
            : a.type === 'boolean' ? (log?.done ? 'Ya' : '—') : (a.completedOn ? 'Ya' : '—')
          return (
            <li key={a.id} className="border-t border-rule">
              <Link to="/catat" className="group flex items-center gap-3 py-2.5">
                <span className={cn('size-3.5 shrink-0 rounded-full', done ? 'bg-done' : 'border-[1.5px] border-dashed border-muted')} aria-hidden />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold group-hover:text-kon">{a.title}</span>
                  <span className="block text-xs text-muted">{sub}{week && ` · ${week.done}/${week.times} minggu ini`}</span>
                </span>
                <span className={cn('grid h-10 min-w-14 place-items-center rounded-[var(--radius-control)] border border-rule px-2 text-[0.9375rem] font-bold tabular', done ? 'text-ink' : 'text-muted')}>
                  {value}
                  <span className="sr-only">{done ? ', tercapai' : ', belum'}</span>
                </span>
              </Link>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
