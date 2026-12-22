import { addDays, daysInRange, maxDate, weekStart, weekdayOf } from './dates.js'

/**
 * When an action is meant to be done.
 * - daily: every day (the default)
 * - days: only on the listed weekdays (Monday = 0)
 * - weekly: `times` a week, on whichever days suit
 * An action keeps its schedule history, so changing it never rewrites how older weeks were judged.
 *
 * @typedef {{kind: 'daily'} | {kind: 'days', days: number[]} | {kind: 'weekly', times: number}} Schedule
 * @typedef {Schedule & {from: string}} ScheduleEntry
 */

/** @type {Schedule} */
export const DAILY = { kind: 'daily' }
export const DAY_NAMES = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min']
const DAY_LONG = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu']

/** Schedule in effect on `date`. Before the first entry, the first entry applies. */
export function scheduleOn(action, date) {
  const h = action.schedules
  if (!h?.length) return DAILY
  let best = h[0]
  for (const e of h) if (e.from <= date && e.from >= best.from) best = e
  return best
}

/** Latest schedule. */
export const currentSchedule = (action) => action.schedules?.at(-1) ?? DAILY

/** Drop leftovers from the editor; "every weekday" and "7x" are simply daily. */
export function normalizeSchedule(s) {
  if (s?.kind === 'days') {
    const days = [...new Set(s.days ?? [])].sort((a, b) => a - b)
    return days.length === 7 ? { kind: 'daily' } : { kind: 'days', days }
  }
  if (s?.kind === 'weekly') return Number(s.times) >= 7 ? { kind: 'daily' } : { kind: 'weekly', times: Number(s.times) }
  return { kind: 'daily' }
}

export const sameSchedule = (a, b) => {
  const [x, y] = [normalizeSchedule(a), normalizeSchedule(b)]
  return x.kind === y.kind && x.times === y.times && String(x.days) === String(y.days)
}

/** "Tiap hari", "Sen, Rab, Jum", "Tiap Senin", "3x seminggu". */
export function scheduleLabel(s) {
  if (s?.kind === 'days') return s.days.length === 1 ? `Tiap ${DAY_LONG[s.days[0]]}` : s.days.map((d) => DAY_NAMES[d]).join(', ')
  if (s?.kind === 'weekly') return `${s.times}x seminggu`
  return 'Tiap hari'
}

/** Should the action appear on the sheet of `date`? */
export function isScheduled(action, date) {
  if (action.type === 'milestone') return true
  const s = scheduleOn(action, date)
  return s.kind !== 'days' || s.days.includes(weekdayOf(date))
}

/**
 * Nothing to finish on this particular day: "X times a week" may wait, and a one-off may take months.
 * They only ever add to the tally.
 */
export const isOptional = (action, date) => action.type === 'milestone' || scheduleOn(action, date).kind === 'weekly'

/**
 * Dates in [from, to] with nothing to do (every action is scheduled for other days).
 * They neither extend nor break a streak.
 * @returns {Set<string>}
 */
export function restDates(actions, from, to) {
  const habits = actions.filter((a) => a.type !== 'milestone')
  const out = new Set()
  if (!habits.some((a) => a.schedules?.some((s) => s.kind === 'days'))) return out
  for (const d of daysInRange(from, to)) {
    const alive = habits.filter((a) => a.createdOn <= d && !(a.removedOn && a.removedOn <= d))
    if (alive.length && !alive.some((a) => isScheduled(a, d))) out.add(d)
  }
  return out
}

/** Quota of a weekly action in the week of `monday`, capped by the days it existed. */
export function weekQuota(action, monday, times) {
  const first = maxDate(monday, action.createdOn)
  return Math.min(times, daysInRange(first, addDays(monday, 6)).length)
}

/** Changes apply from the start of the current week, so a week is always judged by one rule. */
export const scheduleChangeFrom = (today) => weekStart(today)
