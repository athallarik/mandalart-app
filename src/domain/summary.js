import { aggregate, consistency } from './achievement.js'
import { minDate } from './dates.js'
import { restDates } from './schedule.js'
import { activeDates, longestStreak } from './streak.js'

export const isPeriodOver = (mandalart, today) => today > mandalart.periodEnd

const growthOf = (a) => {
  if (a.type !== 'numeric' || !a.targetHistory.length) return null
  const from = a.targetHistory[0].target
  return (Number(a.currentTarget) - from) / from
}

/**
 * Whole-period summary (spec §7.6, §8.2).
 * @param {{periodStart: string, periodEnd: string, archivedOn: string|null, today: string}} p
 */
export function periodSummary(tree, logsByAction, { periodStart, periodEnd, archivedOn, today }) {
  const to = minDate(minDate(periodEnd, archivedOn ?? periodEnd), today)
  const opts = { from: periodStart, to, today: to }
  const empty = new Map()

  const aspects = tree.aspects
    .filter((a) => a.title)
    .map((a) => {
      const acts = [...a.actions.filter(Boolean), ...a.removedActions]
      return { title: a.title, pct: aggregate(acts.map((x) => consistency(x, logsByAction.get(x.id) ?? empty, opts))) }
    })
    .filter((a) => a.pct != null)
    .sort((x, y) => y.pct - x.pct)

  const all = tree.aspects.flatMap((a) => [...a.actions.filter(Boolean), ...a.removedActions])
  const topGrowth = all
    .map((action) => ({ action, pct: growthOf(action) }))
    .filter((g) => g.pct > 0)
    .sort((x, y) => y.pct - x.pct)
    .slice(0, 3)

  const logs = [...logsByAction.values()].flatMap((m) => [...m.values()]).filter((l) => l.date >= periodStart && l.date <= to)
  const active = activeDates(logs, all.filter((a) => a.completedOn && a.completedOn <= to))

  return {
    bestAspect: aspects[0] ?? null,
    worstAspect: aspects.length > 1 ? aspects.at(-1) : null,
    topGrowth,
    daysLogged: active.size,
    longestStreak: longestStreak(active, periodStart, to, restDates(all, periodStart, to)),
  }
}
