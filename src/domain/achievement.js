import { addDays, daysBetween, daysInRange, maxDate, minDate, weekStart } from './dates.js'
import { isScheduled, scheduleOn, weekQuota } from './schedule.js'
import { targetOn } from './targets.js'

/**
 * @typedef {Object} Action
 * @property {string} id
 * @property {string} [aspectId]
 * @property {number} [position]
 * @property {string} [title]
 * @property {'numeric'|'boolean'|'milestone'} type
 * @property {string|null} [unit]
 * @property {number|null} [currentTarget]
 * @property {import('./targets').TargetEntry[]} targetHistory
 * @property {import('./schedule').ScheduleEntry[]} [schedules] empty means daily
 * @property {string} createdOn
 * @property {string|null} completedOn
 * @property {string|null} removedOn
 *
 * @typedef {{ actionId: string, date: string, value: number|null, done: boolean|null }} Log
 */

/**
 * @param {Action} action
 * @param {Log|undefined} log
 * @param {string} date
 */
export function isAchieved(action, log, date) {
  if (action.type === 'milestone') return Boolean(action.completedOn && action.completedOn <= date)
  if (!log) return false
  if (action.type === 'boolean') return log.done === true
  const target = targetOn(action.targetHistory, date)
  return target != null && log.value != null && Number(log.value) >= target
}

/**
 * Share of expected days achieved in [from, to]. Today counts only once achieved.
 * Actions that are not daily are judged by whole weeks: a "Monday" action has nothing to show
 * for on a Tuesday, and "3x a week" is measured against its weekly quota.
 * @param {Action} action
 * @param {Map<string, Log>} logsByDate
 * @param {{from: string, to: string, today: string}} opts
 * @returns {number|null}
 */
export function consistency(action, logsByDate, { from, to, today }) {
  if (action.type === 'milestone') return action.completedOn ? 1 : 0
  const allDaily = !action.schedules?.some((s) => s.kind !== 'daily')
  const start = maxDate(allDaily ? from : weekStart(from), action.createdOn)
  const end = minDate(minDate(to, action.removedOn ?? to), today)
  const ok = (d) => isAchieved(action, logsByDate.get(d), d)
  let counted = 0
  let hit = 0
  const quotas = new Map() // monday -> times
  for (const d of daysInRange(start, end)) {
    const s = scheduleOn(action, d)
    if (s.kind === 'weekly') {
      quotas.set(weekStart(d), s.times)
      continue
    }
    if (!isScheduled(action, d)) continue
    const done = ok(d)
    if (d === today && !done) continue
    counted++
    if (done) hit++
  }
  for (const [monday, times] of quotas) {
    const sunday = addDays(monday, 6)
    const quota = weekQuota(action, monday, times)
    const last = minDate(sunday, end)
    const got = Math.min(quota, daysInRange(maxDate(monday, start), last).filter(ok).length)
    // days that can still be used this week; only what is out of reach counts as missed
    const open = daysBetween(last, sunday) + (last === today && !ok(today) ? 1 : 0)
    counted += got + Math.max(0, quota - got - open)
    hit += got
  }
  return counted === 0 ? null : hit / counted
}

/** Mean of non-null values, or null. @param {(number|null)[]} values */
export function aggregate(values) {
  const v = values.filter((x) => x != null)
  return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null
}

/** @param {number|null} pct @returns {0|1|2|3|4} */
export function colorLevel(pct) {
  if (pct == null) return 0
  if (pct < 0.4) return 1
  if (pct < 0.7) return 2
  if (pct < 0.9) return 3
  return 4
}
