import { todayInTz } from '../domain/dates.js'

const num = (v) => (v == null ? null : Number(v))
const dateIn = (ts, tz) => (ts ? todayInTz(tz, new Date(ts)) : null)

/** DB action row (optionally with nested target_history) -> domain Action. */
export function toAction(row, tz) {
  return {
    id: row.id,
    aspectId: row.aspect_id,
    position: row.position,
    title: row.title,
    type: row.type,
    unit: row.unit ?? null,
    currentTarget: num(row.current_target),
    targetHistory: (row.target_history ?? [])
      .map((h) => ({ target: Number(h.target), effectiveFrom: h.effective_from }))
      .sort((a, b) => a.effectiveFrom.localeCompare(b.effectiveFrom)),
    schedules: [...(row.schedule ?? [])].sort((a, b) => a.from.localeCompare(b.from)),
    createdOn: dateIn(row.created_at, tz),
    completedOn: dateIn(row.completed_at, tz),
    removedOn: dateIn(row.removed_at, tz),
  }
}

export function toLog(row) {
  return { actionId: row.action_id, date: row.log_date, value: num(row.value), done: row.done ?? null }
}

const emptyAspect = (position) => ({ id: null, position, title: null, actions: Array(8).fill(null), removedActions: [] })

/**
 * Nested mandalart row -> fixed 8x8 tree.
 * @returns {{id, goal, periodStart, periodEnd, status, archivedOn, aspects: {id, position, title, actions: (import('@/domain/achievement').Action|null)[], removedActions: import('@/domain/achievement').Action[]}[]}}
 */
export function toMandalartTree(row, tz) {
  const aspects = Array.from({ length: 8 }, (_, i) => emptyAspect(i))
  for (const a of row.aspects ?? []) {
    const slot = { id: a.id, position: a.position, title: a.title, actions: Array(8).fill(null), removedActions: [] }
    for (const r of a.actions ?? []) {
      const action = toAction(r, tz)
      if (action.removedOn) slot.removedActions.push(action)
      else slot.actions[action.position] = action
    }
    aspects[a.position] = slot
  }
  return {
    id: row.id,
    goal: row.goal,
    periodStart: row.period_start,
    periodEnd: row.period_end,
    status: row.status,
    archivedOn: dateIn(row.archived_at, tz),
    aspects,
  }
}

/** All actions in a tree (active and removed), for scoring and history. */
export function allActions(tree) {
  return tree.aspects.flatMap((a) => [...a.actions.filter(Boolean), ...a.removedActions])
}

/** Upsert payload for one action/day; the conflict key makes the last write win. */
export function buildLogUpsert(actionId, date, patch) {
  const row = { action_id: actionId, log_date: date }
  if ('value' in patch) row.value = patch.value
  if ('done' in patch) row.done = patch.done
  return { row, onConflict: 'action_id,log_date' }
}
