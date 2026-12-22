import { todayInTz } from './dates.js'
import { isAchieved } from './achievement.js'
import { countsOn, dailyTally, rowsForDate } from './sheet.js'

/** Half-hour choices from 05:00 to 23:00, so a reminder always lands on the day it is about. */
export const REMINDER_TIMES = Array.from({ length: 37 }, (_, i) => {
  const m = 300 + i * 30
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`
})

/** How late a reminder may still go out (scheduler hiccups). */
const GRACE_MIN = 45

const minutes = (hhmm) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5))

/**
 * Is it time to remind this user? At most once per local day.
 * @param {{timezone: string, reminder_time: string, reminded_on: string|null}} profile
 */
export function isDue(profile, now = new Date()) {
  const today = todayInTz(profile.timezone, now)
  if (profile.reminded_on === today) return false
  const local = new Intl.DateTimeFormat('en-GB', { timeZone: profile.timezone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(now)
  const late = minutes(local) - minutes(profile.reminder_time)
  return late >= 0 && late < GRACE_MIN
}

/** What the reminder says, or null when there is nothing left to nudge about. */
export function reminderMessage(tree, logsByAction, today) {
  if (!tree || today < tree.periodStart || today > tree.periodEnd) return null
  const { achieved, total } = dailyTally(tree, logsByAction, today)
  if (total === 0 || achieved >= total) return null
  const open = rowsForDate(tree, today).flatMap((g) => g.actions)
    .filter((a) => a.type !== 'milestone' && !isAchieved(a, logsByAction.get(a.id)?.get(today), today) && countsOn(a, false, today))
    .map((a) => a.title)
  if (!open.length) return null
  const rest = open.length > 2 ? ` +${open.length - 2} lagi` : ''
  return achieved === 0
    ? { title: 'Lembar hari ini masih kosong', body: `Mulai dari satu dulu: ${open[0]}.` }
    : { title: `Lembar hari ini ${achieved}/${total}`, body: `Masih ada: ${open.slice(0, 2).join(', ')}${rest}.` }
}
