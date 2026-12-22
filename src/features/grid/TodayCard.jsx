import { Link } from 'react-router'
import { ArrowRight } from 'lucide-react'
import { motion } from 'motion/react'
import { cn } from '@/shared/lib/cn'

/** Today's tally: big date-style numerals, one pill per action, the daily CTA. */
export function TodayCard({ model, streak, readOnly }) {
  const segments = model.aspects.flatMap((a) => a.actions
    .filter((c) => c.counted)
    .map((c) => ({ id: c.action.id, done: c.doneToday })))
  const done = segments.filter((s) => s.done).length
  const total = segments.length
  const all = total > 0 && done === total
  const left = total - done

  return (
    <section aria-label="Progres hari ini" className="card p-5 md:p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="label text-muted">Hari ini</p>
          <p className="mt-2 flex items-baseline gap-1">
            <span className={cn('numeral text-[4.5rem]', all ? 'text-done' : 'text-kon')}>{done}</span>
            <span className="numeral text-[1.875rem] text-muted">/ {total}</span>
          </p>
          <p className="mt-1 text-sm text-muted">{total === 0 ? 'nggak ada yang wajib hari ini' : all ? 'semua tercapai. Besok lanjut lagi.' : `aksi tercapai · ${left} lagi`}</p>
        </div>
        <div className="text-right">
          <p className="label text-muted">Beruntun</p>
          <p className="numeral mt-2 text-[2.5rem] text-done">{streak}</p>
          <p className="text-[0.8125rem] text-muted">hari</p>
        </div>
      </div>

      {total > 0 ? (
        <ol className="mt-5 grid gap-[3px]" style={{ gridTemplateColumns: `repeat(${Math.min(total, 32)}, minmax(0, 1fr))` }} aria-hidden>
          {segments.map((s, i) => (
            <li key={s.id} className="relative h-2.5 overflow-hidden rounded-full bg-rule">
              <motion.span className="absolute inset-0 origin-left rounded-full bg-done"
                initial={false} animate={{ scaleX: s.done ? 1 : 0 }}
                transition={{ type: 'spring', duration: 0.4, bounce: 0.1, delay: s.done ? i * 0.012 : 0 }} />
            </li>
          ))}
        </ol>
      ) : (
        !model.aspects.some((a) => a.actions.some((c) => c.action))
          && <p className="mt-3 text-sm text-muted">Belum ada aksi. Ketuk kotak kosong di grid untuk menambah.</p>
      )}

      {!all && !readOnly && total > 0 && (
        <Link to="/catat"
          className="pressable mt-5 flex h-12 items-center justify-between rounded-[var(--radius-control)] bg-kon px-4 font-bold text-on-kon transition-[background-color,transform] duration-150 hover:bg-kon-hover">
          Catat hari ini
          <ArrowRight className="size-5" strokeWidth={2.2} aria-hidden />
        </Link>
      )}
    </section>
  )
}
