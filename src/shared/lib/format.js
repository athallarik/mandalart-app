const utc = (iso) => {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d))
}
const long = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
const short = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', timeZone: 'UTC' })
const weekday = new Intl.DateTimeFormat('id-ID', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' })
const num = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 })

export const formatDate = (iso) => long.format(utc(iso))
export const formatShortDate = (iso) => short.format(utc(iso))
export const formatWeekday = (iso) => weekday.format(utc(iso))
/** A 0..1 share as a percentage. */
export const formatPct = (v) => (v == null ? 'Belum ada data' : `${Math.round(v * 100)}%`)
export const formatNumber = (n) => (n == null ? '—' : num.format(n))

const part = (options) => new Intl.DateTimeFormat('id-ID', { ...options, timeZone: 'UTC' })
const dayName = part({ weekday: 'long' })
const monthName = part({ month: 'long' })

/** "2026-12-22" as the pieces of a calendar page. */
export const dateParts = (iso) => ({ day: Number(iso.slice(8)), weekday: dayName.format(utc(iso)), month: monthName.format(utc(iso)), year: iso.slice(0, 4) })
