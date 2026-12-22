import { addDays } from './dates.js'

/**
 * Dates with any real activity: numeric value > 0, boolean done, or a milestone completion.
 * @param {import('./achievement').Log[]} logs
 * @param {import('./achievement').Action[]} actions
 * @returns {Set<string>}
 */
export function activeDates(logs, actions) {
  const out = new Set()
  for (const l of logs) {
    if ((l.value != null && Number(l.value) > 0) || l.done === true) out.add(l.date)
  }
  for (const a of actions) {
    if (a.type === 'milestone' && a.completedOn) out.add(a.completedOn)
  }
  return out
}

/**
 * Consecutive active days ending today, or ending yesterday when today has no activity yet.
 * Rest days (nothing scheduled) are skipped over.
 * @param {Set<string>} active
 * @param {string} today
 * @param {Set<string>} [rest]
 */
export function streak(active, today, rest = new Set()) {
  let d = active.has(today) ? today : addDays(today, -1)
  let n = 0
  while (active.has(d) || rest.has(d)) {
    if (active.has(d)) n++
    d = addDays(d, -1)
  }
  return n
}


/** Longest run of consecutive active days within [from, to]. */
export function longestStreak(active, from, to, rest = new Set()) {
  let best = 0
  let run = 0
  for (let d = from; d <= to; d = addDays(d, 1)) {
    if (active.has(d)) run++
    else if (!rest.has(d)) run = 0
    if (run > best) best = run
  }
  return best
}
