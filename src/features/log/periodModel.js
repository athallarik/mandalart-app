import { addDays, daysBetween, weekStart, weekdayOf } from '@/domain/dates'
import { dailyTally } from '@/domain/sheet'
import { formatShortDate } from '@/shared/lib/format'

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des']

/** Day number within the period; the start date is day 1. */
export const dayNumber = (periodStart, date) => daysBetween(periodStart, date) + 1

/** Five steps from nothing achieved (0) to the whole sheet (4). */
export function heatLevel(achieved, total) {
  if (!total || !achieved) return 0
  const r = achieved / total
  if (r >= 1) return 4
  if (r >= 2 / 3) return 3
  if (r >= 1 / 3) return 2
  return 1
}

/**
 * Monday-first weeks covering [start, end]; days outside the period are null.
 * `months` marks the week where each month's label goes.
 */
export function periodWeeks(start, end) {
  const weeks = []
  const months = []
  let d = weekStart(start)
  let lastMonth = null
  while (d <= end) {
    const week = []
    for (let i = 0; i < 7; i++) {
      week.push(d >= start && d <= end ? d : null)
      d = addDays(d, 1)
    }
    const first = week.find(Boolean)
    const month = first && Number((week.find((x) => x && x.endsWith('-01')) ?? first).slice(5, 7))
    if (month && month !== lastMonth) {
      months.push({ week: weeks.length, label: MONTHS[month - 1] })
      lastMonth = month
    }
    weeks.push(week)
  }
  // a period that starts at the end of a month: its label would run into the next one
  if (months.length > 1 && months[1].week - months[0].week < 2) months.shift()
  return { weeks, months }
}

/** One entry per day of the period with its tally and heat level. */
export function periodDays(tree, logsByAction, today) {
  const out = []
  for (let d = tree.periodStart; d <= tree.periodEnd; d = addDays(d, 1)) {
    const future = d > today
    const { achieved, total } = future ? { achieved: 0, total: 0 } : dailyTally(tree, logsByAction, d)
    out.push({ date: d, dayNo: dayNumber(tree.periodStart, d), future, achieved, total, level: heatLevel(achieved, total) })
  }
  return out
}

/** Cut the weeks into bands that fit a width, with squares as large as fits. */
export function mapBands(weekCount, width, { min = 11, max = 26 } = {}) {
  const bands = Math.max(1, Math.ceil((weekCount * min) / width))
  const perBand = Math.ceil(weekCount / bands)
  return { bands, perBand, step: Math.min(max, Math.floor((width / perBand) * 10) / 10) }
}

const pad = (n) => String(n).padStart(2, '0')

/** "2026-12" moved by n months. */
export function shiftMonth(month, n) {
  const [y, m] = month.split('-').map(Number)
  const i = y * 12 + (m - 1) + n
  return `${Math.floor(i / 12)}-${pad((i % 12) + 1)}`
}

/** Days of a month for a Monday-first calendar; leading blanks are null. */
export function monthCells(month) {
  const [y, m] = month.split('-').map(Number)
  const lead = weekdayOf(`${month}-01`)
  const count = new Date(Date.UTC(y, m, 0)).getUTCDate()
  return [...Array(lead).fill(null), ...Array.from({ length: count }, (_, i) => `${month}-${pad(i + 1)}`)]
}

/** Full class names, so Tailwind finds them. */
export const LEVEL_BG = ['bg-level-0', 'bg-level-1', 'bg-level-2', 'bg-level-3', 'bg-level-4']

/** A day of the map in words. */
export const dayLabel = (day, noted) => `${formatShortDate(day.date)}, hari ke ${day.dayNo}, ${day.achieved} dari ${day.total} tercapai${noted ? ', ada catatan' : ''}`
