import { isAchieved } from './achievement.js'
import { addDays, daysInRange, maxDate, weekdayOf } from './dates.js'
import { rowsForDate } from './sheet.js'

/** How far ahead to look: a week shows every weekday once. */
const AHEAD = 7

/** The next `count` days after `date` that have actions, each with that day's list. */
export function upcomingSheets(tree, date, count) {
  const out = []
  for (let i = 1; i <= AHEAD && out.length < count; i++) {
    const d = addDays(date, i)
    if (d > tree.periodEnd) break
    const actions = rowsForDate(tree, d).flatMap((g) => g.actions)
    if (actions.length) out.push({ date: d, actions })
  }
  return out
}

/**
 * The weekday (Monday = 0) on which a daily action is reached most often in [from, to].
 * Null without three weeks of data, on a tie, or for actions that only run on chosen days.
 */
export function bestWeekday(action, logsByDate, { from, to }) {
  if (action.schedules?.some((s) => s.kind !== 'daily')) return null
  const days = daysInRange(maxDate(from, action.createdOn), to)
  if (days.length < 21) return null
  const share = Array.from({ length: 7 }, (_, w) => {
    const same = days.filter((d) => weekdayOf(d) === w)
    return same.filter((d) => isAchieved(action, logsByDate.get(d), d)).length / same.length
  })
  const best = Math.max(...share)
  return best > 0 && share.filter((s) => s === best).length === 1 ? share.indexOf(best) : null
}
