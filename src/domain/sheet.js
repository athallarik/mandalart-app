import { isAchieved } from './achievement.js'
import { addDays, daysInRange, weekStart } from './dates.js'
import { isOptional, isScheduled, scheduleOn } from './schedule.js'

/** Aspects with the actions to log on `date`. */
export function rowsForDate(tree, date) {
  return tree.aspects
    .filter((a) => a.title)
    .map((a) => ({
      id: a.id,
      slot: a.position,
      title: a.title,
      actions: a.actions.filter((x) => x
        && x.createdOn <= date
        && isScheduled(x, date)
        && !(x.type === 'milestone' && x.completedOn && x.completedOn < date)),
    }))
    .filter((a) => a.actions.length)
}

/** Does the action count toward the day's total? Optional ones only once they are achieved. */
export const countsOn = (action, achieved, date) => achieved || !isOptional(action, date)

/** Tally of a list of actions on one day. */
export function tallyOf(actions, logsByAction, date) {
  let achieved = 0
  let total = 0
  for (const a of actions) {
    const ok = isAchieved(a, logsByAction.get(a.id)?.get(date), date)
    if (countsOn(a, ok, date)) total++
    if (ok) achieved++
  }
  return { achieved, total }
}

export const dailyTally = (tree, logsByAction, date) => tallyOf(rowsForDate(tree, date).flatMap((g) => g.actions), logsByAction, date)

/** For "X times a week": how many days were achieved in the week of `date`, up to and including it. */
export function weekProgress(action, logsByDate, date, { wholeWeek = false } = {}) {
  const s = scheduleOn(action, date)
  if (action.type === 'milestone' || s.kind !== 'weekly') return null
  const monday = weekStart(date)
  const done = daysInRange(monday, wholeWeek ? addDays(monday, 6) : date)
    .filter((d) => isAchieved(action, logsByDate?.get(d), d)).length
  return { done, times: s.times, met: done >= s.times }
}
