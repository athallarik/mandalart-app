import { isScheduled } from '@/domain/schedule'
import { countsOn } from '@/domain/sheet'
import { aggregate, colorLevel, consistency, isAchieved } from '@/domain/achievement'

const EMPTY = new Map()

/**
 * Everything the grid needs to paint, in slot order.
 * @param {*} tree from toMandalartTree
 * @param {Map<string, Map<string, import('@/domain/achievement').Log>>} logsByAction
 * @param {{today: string, from: string, to: string, pending?: Map<string, 'up'|'down'>}} opts
 */
export function buildGridModel(tree, logsByAction, { today, from, to, pending = new Map() }) {
  let done = 0
  let total = 0
  const aspects = tree.aspects.map((aspect, i) => {
    const actions = aspect.actions.map((action, slot) => {
      if (!action) return { slot, action: null, pct: null, level: 0, hasSuggestion: false, suggestionKind: null, doneToday: false }
      const logs = logsByAction.get(action.id) ?? EMPTY
      const pct = consistency(action, logs, { from, to, today })
      const doneToday = action.type === 'milestone'
        ? action.completedOn === today
        : isAchieved(action, logs.get(today), today)
      // is it part of today's sheet? (not a one-off finished earlier, not another day's action)
      const counted = !(action.type === 'milestone' && action.completedOn && action.completedOn !== today)
        && isScheduled(action, today) && countsOn(action, doneToday, today)
      if (counted) {
        total++
        if (doneToday) done++
      }
      const pendingMilestone = action.type === 'milestone' && !action.completedOn
      return { slot, action, pct, level: pendingMilestone ? 0 : colorLevel(pct), hasSuggestion: pending.has(action.id), suggestionKind: pending.get(action.id) ?? null, doneToday, counted }
    })
    const pct = aggregate(actions.map((a) => a.pct))
    return { slot: i, id: aspect.id, title: aspect.title, pct, level: colorLevel(pct), actions }
  })
  const pct = aggregate(aspects.map((a) => a.pct))
  return { goal: { title: tree.goal, pct, level: colorLevel(pct) }, aspects, today: { done, total } }
}
