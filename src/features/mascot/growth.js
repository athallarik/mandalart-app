import { addDays, daysInRange } from '@/domain/dates'
import { restDates } from '@/domain/schedule'
import { activeDates, longestStreak, streak as streakOf } from '@/domain/streak'
import { allActions } from '@/data/mappers'
import { leavesFor } from './moments'

/** How grown Tunas is for a mandalart: leaves from the best streak, a flower once any target went up. */
export function growthOf(tree, logs, today) {
  if (!tree) return { leaves: 1, flower: false, streak: 0, longest: 0, gap: 0 }
  const actions = allActions(tree)
  const active = activeDates(logs ?? [], actions)
  const rest = restDates(actions, tree.periodStart, today)
  const longest = longestStreak(active, tree.periodStart, today, rest)
  const flower = actions.some((a) => a.type === 'numeric' && a.targetHistory.length && Number(a.currentTarget) > a.targetHistory[0].target)
  const before = [...active].filter((d) => d < today).sort().pop() ?? null
  return { leaves: leavesFor(longest), flower, streak: streakOf(active, today, rest), longest, gap: gapBefore(before, today, rest) }
}

/** Days skipped between the last active day and today, rest days aside (0 when yesterday was active). */
export const gapBefore = (lastActiveBefore, today, rest = new Set()) => (lastActiveBefore
  ? daysInRange(addDays(lastActiveBefore, 1), addDays(today, -1)).filter((d) => !rest.has(d)).length
  : 0)
