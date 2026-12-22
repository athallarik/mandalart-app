import { addDays, daysInRange, maxDate, weekStart } from './dates.js'
import { isAchieved } from './achievement.js'
import { currentSchedule, isScheduled } from './schedule.js'

const round2 = (n) => Math.round(n * 100) / 100

/** Friendly rounding step for a target. */
export function stepFor(target) {
  if (target < 10) return 0.5
  if (target < 20) return 1
  if (target <= 100) return 5
  return 10
}

/** ~+15%, rounded up to the step, clamped to [target + step, target * 1.25] — the minimum wins. */
export function suggestUp(target) {
  const s = stepFor(target)
  const up = Math.ceil(round2((target * 1.15) / s)) * s
  const max = Math.floor(round2((target * 1.25) / s)) * s
  const min = target + s
  return round2(Math.max(min, Math.min(up, max)))
}

/** ~-15%, rounded down to the step, at most target - step; null below 0.5. */
export function suggestDown(target) {
  const s = stepFor(target)
  const down = Math.min(Math.floor(round2((target * 0.85) / s)) * s, target - s)
  return down < 0.5 ? null : round2(down)
}

const UP_SHARE = 5 / 7
const DOWN_MISSES = 3

/**
 * What to judge an action by, depending on its schedule:
 * daily = the past 7 days; fixed days = its own days in the past 2 weeks (3 when at most twice a week);
 * X times a week = the past 2 full weeks (3 when at most twice a week) against the quota.
 * @returns {{start: string, share: number, missed: boolean}}
 */
function recentForm(action, ok, today) {
  const s = currentSchedule(action)
  if (s.kind === 'weekly') {
    const weeks = s.times >= 3 ? 2 : 3
    const monday = weekStart(today)
    const hitsIn = (w) => daysInRange(addDays(monday, -7 * w), addDays(monday, -7 * w + 6)).filter(ok).length
    const hits = Array.from({ length: weeks }, (_, i) => Math.min(s.times, hitsIn(i + 1))) // last week first
    const quiet = Math.ceil(DOWN_MISSES / s.times)
    return {
      start: addDays(monday, -7 * weeks),
      share: hits.reduce((a, b) => a + b, 0) / (weeks * s.times),
      missed: hits.slice(0, quiet).every((h) => h === 0),
    }
  }
  const window = s.kind === 'daily' ? 7 : s.days.length >= 3 ? 14 : 21
  const past = daysInRange(addDays(today, -window), addDays(today, -1)).filter((d) => isScheduled(action, d)).map(ok)
  return {
    start: addDays(today, -window),
    share: past.filter(Boolean).length / past.length,
    missed: past.slice(-DOWN_MISSES).every((h) => !h),
  }
}

/** First day of logs needed to judge any schedule. */
export const overloadLogsFrom = (today) => addDays(weekStart(today), -21)

/**
 * Suggestion from completed (past) days only.
 * @param {import('./achievement').Action} action
 * @param {Map<string, import('./achievement').Log>} logsByDate
 * @param {{today: string, lastTargetChangeOn: string|null, lastDismissedOn: string|null, hasPending: boolean}} ctx
 * @returns {{kind: 'up'|'down', from: number, to: number}|null}
 */
export function evaluateSuggestion(action, logsByDate, ctx) {
  const { today, lastTargetChangeOn, lastDismissedOn, hasPending } = ctx
  if (action.type !== 'numeric' || action.removedOn || hasPending) return null
  const form = recentForm(action, (d) => isAchieved(action, logsByDate.get(d), d), today)
  const lastScheduleChange = action.schedules?.length > 1 ? action.schedules.at(-1).from : null
  // everything judged must have happened under the current target and schedule
  if (maxDate(action.createdOn, lastScheduleChange ?? '') > form.start) return null
  if (lastTargetChangeOn && lastTargetChangeOn > form.start) return null
  if (lastDismissedOn && lastDismissedOn > form.start) return null

  const from = Number(action.currentTarget)
  if (form.share >= UP_SHARE) return { kind: 'up', from, to: suggestUp(from) }
  if (form.missed) {
    const to = suggestDown(from)
    return to == null ? null : { kind: 'down', from, to }
  }
  return null
}
