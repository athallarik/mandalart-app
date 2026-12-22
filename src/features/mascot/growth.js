import { addDays, daysInRange } from '@/domain/dates'
import { restDates } from '@/domain/schedule'
import { activeDates, streak as streakOf } from '@/domain/streak'
import { allActions } from '@/data/mappers'

/** The running streak, and how many days were skipped before today. */
export function growthOf(tree, logs, today) {
  if (!tree) return { streak: 0, gap: 0 }
  const actions = allActions(tree)
  const active = activeDates(logs ?? [], actions)
  const rest = restDates(actions, tree.periodStart, today)
  const before = [...active].filter((d) => d < today).sort().pop() ?? null
  return { streak: streakOf(active, today, rest), gap: gapBefore(before, today, rest) }
}

/** Days skipped between the last active day and today, rest days aside (0 when yesterday was active). */
export const gapBefore = (lastActiveBefore, today, rest = new Set()) => (lastActiveBefore
  ? daysInRange(addDays(lastActiveBefore, 1), addDays(today, -1)).filter((d) => !rest.has(d)).length
  : 0)
