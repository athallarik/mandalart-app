/** Dates in the domain are ISO calendar strings `YYYY-MM-DD`. */

/**
 * Calendar date "now" in the given IANA timezone.
 * @param {string} tz
 * @param {Date} [now]
 * @returns {string}
 */
export function todayInTz(tz, now = new Date()) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit',
  }).format(now)
}

/** @param {string} date @returns {Date} UTC midnight of that calendar date */
function toUtc(date) {
  const [y, m, d] = date.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d))
}

/** @param {Date} d */
function fromUtc(d) {
  return d.toISOString().slice(0, 10)
}

/** @param {string} date @param {number} n @returns {string} */
export function addDays(date, n) {
  const d = toUtc(date)
  d.setUTCDate(d.getUTCDate() + n)
  return fromUtc(d)
}

/** Whole days from `from` to `to` (to - from). */
export function daysBetween(from, to) {
  return Math.round((toUtc(to) - toUtc(from)) / 86_400_000)
}

/** Inclusive ascending list of dates; empty when from > to. */
export function daysInRange(from, to) {
  const out = []
  for (let d = from; d <= to; d = addDays(d, 1)) out.push(d)
  return out
}

export const maxDate = (a, b) => (a > b ? a : b)
export const minDate = (a, b) => (a < b ? a : b)

/** Monday = 0 … Sunday = 6. */
export const weekdayOf = (date) => (toUtc(date).getUTCDay() + 6) % 7

/** Monday of the week `date` falls in. */
export const weekStart = (date) => addDays(date, -weekdayOf(date))
