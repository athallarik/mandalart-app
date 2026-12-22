import { useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Dialog } from '@/shared/ui/Dialog'
import { cn } from '@/shared/lib/cn'
import { Character } from '@/features/characters/Character'
import { rotate } from '@/features/characters/lines'
import { useMascot } from '@/features/mascot/mascotContext'
import { MiniMap } from './PeriodMap'
import { LEVEL_BG, dayLabel, monthCells, shiftMonth } from './periodModel'

const monthName = new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric', timeZone: 'UTC' })
const DOW = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min']

/**
 * Period map and a month calendar with finger-sized days; any past day opens.
 * The calendar stands on the sheet and says one of `lines`; it watches the day being touched.
 */
export function PeriodSheet({ days, start, end, today, selected, noted, stats, lines, line: first, onSelect, onClose }) {
  const { stage } = useMascot()
  const [line, setLine] = useState(first ?? lines[0])
  const watch = (e) => stage?.look(e.currentTarget, 1200)
  const [month, setMonth] = useState(selected.slice(0, 7))
  const byDate = new Map(days.map((d) => [d.date, d]))
  const arrow = 'pressable grid size-11 place-items-center rounded-full disabled:opacity-35'
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()} title={<><span className="sr-only">Peta periode. </span><span aria-live="polite">{line}</span></>} description={stats}
      above={<Character who="kal" size="small" date={selected} className="w-[79px]" label="Kalender. Ketuk untuk kalimat lain" onPoke={() => setLine(rotate(lines, line))} />}>
      <MiniMap days={days} start={start} end={end} selected={selected} />
      <div className="mt-3 flex items-center justify-between">
        <button type="button" className={arrow} aria-label="Bulan sebelumnya" disabled={month <= start.slice(0, 7)} onClick={() => setMonth(shiftMonth(month, -1))}><ChevronLeft className="size-5" aria-hidden /></button>
        <p className="font-bold" aria-live="polite">{monthName.format(new Date(`${month}-01T00:00:00Z`))}</p>
        <button type="button" className={arrow} aria-label="Bulan berikutnya" disabled={month >= today.slice(0, 7)} onClick={() => setMonth(shiftMonth(month, 1))}><ChevronRight className="size-5" aria-hidden /></button>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center text-[0.8125rem] text-muted" aria-hidden>{DOW.map((d) => <span key={d}>{d}</span>)}</div>
      <div className="mt-1 grid grid-cols-7 gap-1">
        {monthCells(month).map((d, i) => {
          if (!d) return <span key={`x${i}`} aria-hidden />
          const day = byDate.get(d)
          const open = day && !day.future
          return (
            <button key={d} type="button" disabled={!open} aria-pressed={d === selected} aria-label={open ? dayLabel(day, noted.has(d)) : undefined}
              onClick={() => onSelect(d)} onPointerEnter={open ? watch : undefined} onFocus={open ? watch : undefined}
              className={cn('relative h-11 rounded-[8px] tabular', open ? cn('pressable font-semibold', LEVEL_BG[day.level], day.level === 4 ? 'text-surface' : 'text-ink') : 'text-muted',
                d === selected && 'shadow-[0_0_0_2px_var(--surface),0_0_0_4px_var(--ink)]')}>
              {Number(d.slice(8))}
              {noted.has(d) && <span className="absolute bottom-1 left-1/2 size-1 -translate-x-1/2 rounded-full bg-current" aria-hidden />}
            </button>
          )
        })}
      </div>
      <p className="mt-3 text-[0.9375rem] text-muted">Satu lembar itu satu hari: makin gelap, makin penuh. Titik berarti ada jurnal. Tujuh hari terakhir masih bisa diubah, sisanya cuma bisa dilihat.</p>
    </Dialog>
  )
}
