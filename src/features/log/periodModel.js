import { addDays, daysBetween, weekStart } from '@/domain/dates'
import { dailyTally } from '@/domain/sheet'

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
