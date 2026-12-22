import { useEffect, useMemo, useRef } from 'react'
import { cn } from '@/shared/lib/cn'
import { useBox } from '@/shared/lib/useBox'
import { LEVEL_BG, dayLabel, mapBands, periodWeeks } from './periodModel'

const STEP = 16
const LABEL = 20

/**
 * Desktop: the whole period as a contribution map, a click opens that day.
 * The small squares are a mouse shortcut; keyboard and touch use the calendar in PeriodSheet.
 * `fit` fills the width it gets: larger squares for short periods, more bands for long ones.
 */
export function PeriodMap({ days, start, end, selected, noted, onSelect, fit = false }) {
  const { weeks, months } = useMemo(() => periodWeeks(start, end), [start, end])
  const [outer, box] = useBox()
  const { bands, perBand, step } = fit ? mapBands(weeks.length, box?.width || 400) : { bands: 1, perBand: weeks.length, step: STEP }
  const band = LABEL + 7 * step
  const place = (week, day) => ({ left: (week % perBand) * step, top: Math.floor(week / perBand) * (band + 8) + LABEL + day * step, width: step - 3, height: step - 3 })
  const at = useMemo(() => new Map(weeks.flatMap((w, x) => w.map((d, y) => [d, [x, y]]))), [weeks])
  const scroller = useRef(null)
  const width = perBand * step
  const focus = ((at.get(selected)?.[0] ?? 0) % perBand) * step

  // periods longer than a year scroll: keep the open day in view
  useEffect(() => {
    const box = scroller.current
    if (box && box.scrollWidth > box.clientWidth) box.scrollLeft = Math.max(0, focus - box.clientWidth / 2)
  }, [focus, width])

  return (
    <div ref={outer} className="min-w-0">
      <div ref={scroller} className={cn('px-0.5', !fit && 'max-w-[850px] overflow-x-auto')} role="group" aria-label="Peta periode">
        <div className="period-map" style={{ width, height: bands * (band + 8) - 5 }}>
          {months.map((m) => {
            const { left, top } = place(m.week, 0)
            return <span key={m.week} className="absolute text-[0.75rem] leading-none text-muted" style={{ left, top: top - LABEL + 2 }} aria-hidden>{m.label}</span>
          })}
          {days.map((d) => {
            const style = place(...at.get(d.date))
            return d.future
              ? <i key={d.date} className="day bg-paper" style={style} aria-hidden />
              : <button key={d.date} type="button" tabIndex={-1} title={dayLabel(d, noted.has(d.date))} aria-label={dayLabel(d, noted.has(d.date))}
                  aria-pressed={d.date === selected} onClick={() => onSelect(d.date)} className={cn('day', LEVEL_BG[d.level])} style={style} />
          })}
        </div>
      </div>
    </div>
  )
}

const MINI = 6.7

/** The same map as one small picture, for the calendar sheet on phones. */
export function MiniMap({ days, start, end, selected }) {
  const { weeks } = useMemo(() => periodWeeks(start, end), [start, end])
  const at = useMemo(() => new Map(weeks.flatMap((w, x) => w.map((d, y) => [d, [x * MINI, y * MINI]]))), [weeks])
  const width = Math.max(26, weeks.length) * MINI
  return (
    <svg viewBox={`-1 -1 ${width + 1} ${7 * MINI + 1}`} className="block w-full" role="img" aria-label={`Peta ${days.length} hari periode ini`}>
      {days.map((d) => {
        const [x, y] = at.get(d.date)
        return <rect key={d.date} x={x} y={y} width="5.5" height="5.5" rx="1.2" fill={d.future ? 'var(--paper)' : `var(--level-${d.level})`}
          stroke={d.date === selected ? 'var(--ink)' : 'none'} strokeWidth="1.2" />
      })}
    </svg>
  )
}
