import { formatNumber, formatShortDate } from '@/shared/lib/format'

/** Geometry of the leaf chart: one leaf per day on a stem that grows out of the pot. */

const TOP = 14
/** A single huge day must not flatten all the others. */
const MAX_OVER_TARGET = 1.8

/** Value at the top of the chart. */
export function chartTop(series) {
  const targets = series.map((p) => p.target ?? 0)
  const values = series.map((p) => p.actual ?? 0)
  const target = Math.max(0, ...targets)
  const top = target ? Math.min(Math.max(target, ...values), target * MAX_OVER_TARGET) : Math.max(1, ...values)
  return top * 1.12
}

/**
 * @param {{date: string, target: number|null, actual: number|null, hit: boolean, off: boolean}[]} series
 * @param {{width: number, height: number, left: number, next?: number|null, offer?: number|null}} box
 *   `next` = a target that starts tomorrow, `offer` = one that is only suggested
 */
export function leafChart(series, { width, height, left, next = null, offer = null }) {
  const right = width - 8
  const gap = (right - left) / Math.max(1, series.length)
  const top = chartTop([...series, ...[next, offer].filter(Boolean).map((target) => ({ target, actual: null }))])
  const y = (v) => height - (Math.min(v, top) / top) * (height - TOP)
  const tall = height - TOP
  const w = Math.min(9, gap * 0.4)
  const shape = `M0 0C${-w * 1.3} ${-tall * 0.3} ${-w} ${-tall * 0.75} 0 ${-tall}C${w} ${-tall * 0.75} ${w * 1.3} ${-tall * 0.3} 0 0Z`

  const every = Math.ceil(series.length / 6)
  const days = series.map((p, i) => ({
    ...p,
    x: left + gap * (i + 0.5),
    from: left + gap * i,
    scale: Math.min(1, (p.actual ?? 0) / top),
    // count back from the last day, so today always has its date
    tick: (series.length - 1 - i) % every === 0,
  }))

  let line = ''
  let last = null
  days.forEach((d) => {
    if (d.target == null || d.target === last) return
    line += last == null ? `M${d.from} ${y(d.target)}` : `L${d.from} ${y(last)}L${d.from} ${y(d.target)}`
    last = d.target
  })
  if (last != null) line += `L${right} ${y(last)}`

  return { days, gap, shape, line, right, height, targetY: last == null ? null : y(last), nextY: next == null ? null : y(next), offerY: offer == null ? null : y(offer), stem: `M${left - 30} ${height}H${right}` }
}

/** One day in words. */
export function dayText(day, unit) {
  const said = day.actual == null || day.actual === 0 ? (day.off ? 'bukan jadwal' : 'nggak dicatat')
    : day.target != null ? `${formatNumber(day.actual)} dari ${formatNumber(day.target)} ${unit ?? ''}`.trim() : day.hit ? 'tercapai' : 'belum'
  return `${formatShortDate(day.date)}: ${said}`
}
