import { useEffect, useMemo, useRef } from 'react'
import { cn } from '@/shared/lib/cn'
import { formatShortDate } from '@/shared/lib/format'
import { periodWeeks } from './periodModel'

const DOW = ['Sen', '', 'Rab', '', 'Jum', '', 'Min']
const LEVEL_BG = ['bg-level-0', 'bg-level-1', 'bg-level-2', 'bg-level-3', 'bg-level-4']

/** Short periods get big, numbered cells; long ones a compact GitHub-style map. */
const BIG_UNTIL_WEEKS = 14

/**
 * The whole period as a contribution map. Every day up to today opens its sheet;
 * days still inside the edit window carry a dot.
 * @param {{days: ReturnType<import('./periodModel').periodDays>, start: string, end: string, today: string, selected: string, editable: Set<string>, noted: Map<string, string>, onSelect: (d: string) => void}} p
 */
export function PeriodHeatmap({ days, start, end, today, selected, editable, noted, onSelect }) {
  const { weeks, months } = useMemo(() => periodWeeks(start, end), [start, end])
  const byDate = useMemo(() => new Map(days.map((d) => [d.date, d])), [days])
  const big = weeks.length <= BIG_UNTIL_WEEKS
  const scroller = useRef(null)
  const todayRef = useRef(null)

  // phones: bring this week into view
  useEffect(() => {
    const box = scroller.current
    const cell = todayRef.current
    if (!box || !cell || box.scrollWidth <= box.clientWidth) return
    box.scrollLeft = Math.max(0, cell.offsetLeft - box.clientWidth / 2)
  }, [weeks.length])

  const cell = big ? 'size-9 md:size-10 rounded-[8px]' : 'size-[15px] md:size-[17px] rounded-[4px]'
  const gap = big ? 'gap-1.5' : 'gap-1'
  const monthStep = big ? 'w-9 md:w-10' : 'w-[15px] md:w-[17px]'

  return (
    <div ref={scroller} className="-mx-1 overflow-x-auto px-1 pb-2 pt-1">
      <div className="inline-flex gap-2">
        <div className={cn('flex flex-col pt-6', gap)} aria-hidden>
          {DOW.map((d, i) => (
            <span key={i} className={cn('flex items-center text-[0.625rem] text-muted', big ? 'h-9 md:h-10' : 'h-[15px] md:h-[17px]')}>{d}</span>
          ))}
        </div>
        <div>
          <div className={cn('relative flex h-6', gap)} aria-hidden>
            {weeks.map((_, w) => {
              const m = months.find((x) => x.week === w)
              return <span key={w} className={cn('shrink-0 overflow-visible whitespace-nowrap text-[0.6875rem] text-muted', monthStep)}>{m?.label ?? ''}</span>
            })}
          </div>
          <div role="group" aria-label="Peta periode" className={cn('flex', gap)}>
            {weeks.map((week, w) => (
              <div key={w} className={cn('flex flex-col', gap)}>
                {week.map((d, i) => {
                  if (!d) return <span key={i} className={cn(cell, 'shrink-0')} aria-hidden />
                  const day = byDate.get(d)
                  const canOpen = !day.future
                  const label = `Hari ke ${day.dayNo} · ${formatShortDate(d)}${day.future ? ' · belum tiba' : ` · ${day.achieved}/${day.total} tercapai`}${noted?.has(d) ? ' · ada catatan' : ''}`
                  const cls = cn(
                    cell, 'relative grid shrink-0 place-items-center text-[0.6875rem] font-semibold tabular transition-[box-shadow,transform] duration-150',
                    day.future ? 'shadow-[inset_0_0_0_1px_var(--rule)]' : LEVEL_BG[day.level],
                    !day.future && day.level >= 3 ? 'text-white' : 'text-muted',
                    d === selected ? 'outline outline-2 outline-offset-1 outline-ink' : d === today && 'outline outline-2 outline-offset-1 outline-kon',
                  )
                  const content = big ? Number(d.slice(8)) : null
                  const dot = editable.has(d) && d !== selected && d !== today && (
                    <span className="absolute -bottom-[5px] left-1/2 size-[3px] -translate-x-1/2 rounded-full bg-kon" aria-hidden />
                  )
                  return canOpen ? (
                    <button key={d} ref={d === today ? todayRef : undefined} type="button" title={label} aria-label={label}
                      aria-pressed={d === selected} onClick={() => onSelect(d)}
                      className={cn(cls, 'pressable cursor-pointer [@media(hover:hover)]:hover:outline [@media(hover:hover)]:hover:outline-2 [@media(hover:hover)]:hover:outline-offset-1 [@media(hover:hover)]:hover:outline-rule-strong')}>
                      {content}{dot}
                    </button>
                  ) : (
                    <span key={d} ref={d === today ? todayRef : undefined} title={label} aria-label={label} className={cls}>{content}</span>
                  )
                })}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

export function HeatLegend() {
  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-muted">
      <span className="flex items-center gap-1.5">
        Sedikit
        {LEVEL_BG.map((c) => <span key={c} className={cn('size-3 rounded-[3px]', c)} aria-hidden />)}
        Penuh
      </span>
      <span className="flex items-center gap-1.5"><span className="size-3 rounded-[3px] outline outline-2 outline-offset-1 outline-kon" aria-hidden />Hari ini</span>
      <span className="flex items-center gap-1.5"><span className="size-3 rounded-[3px] bg-level-2 outline outline-2 outline-offset-1 outline-ink" aria-hidden />Dibuka</span>
      <span className="flex items-center gap-1.5"><span className="size-3 rounded-[3px] shadow-[inset_0_0_0_1px_var(--rule)]" aria-hidden />Belum tiba</span>
      <span className="flex items-center gap-1.5"><span className="size-1 rounded-full bg-kon" aria-hidden />Bisa diubah (7 hari terakhir)</span>
      <span className="basis-full">Ketuk hari mana pun yang sudah lewat untuk melihat lembarnya.</span>
    </div>
  )
}
