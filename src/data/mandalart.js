import supabase from '@/shared/lib/supabase'
import { normalizeSchedule } from '@/domain/schedule'
import { toMandalartTree } from './mappers'

const TREE = '*, aspects(*, actions(*, target_history(target, effective_from)))'

async function one(query, tz) {
  const { data, error } = await query
  if (error) throw error
  return data ? toMandalartTree(data, tz) : null
}

export const fetchActiveMandalart = (tz) =>
  one(supabase.from('mandalarts').select(TREE).eq('status', 'active').maybeSingle(), tz)

export const fetchMandalart = (id, tz) =>
  one(supabase.from('mandalarts').select(TREE).eq('id', id).maybeSingle(), tz)

export async function fetchArchivedMandalarts() {
  const { data, error } = await supabase
    .from('mandalarts').select('id, goal, period_start, period_end, archived_at')
    .eq('status', 'archived').order('archived_at', { ascending: false })
  if (error) throw error
  return data.map((m) => ({ id: m.id, goal: m.goal, periodStart: m.period_start, periodEnd: m.period_end, archivedAt: m.archived_at }))
}

/**
 * Create a mandalart with its aspects and actions from a wizard draft.
 * @param {{goal: string, periodStart: string, periodEnd: string, aspects: {position: number, title: string, actions: {position: number, title: string, type: string, unit?: string, target?: number}[]}[]}} draft
 * @param {string} today effective date for initial targets
 */
export async function createMandalart(draft, today) {
  const { data, error } = await supabase.rpc('create_mandalart', {
    p: {
      goal: draft.goal.trim(),
      period_start: draft.periodStart,
      period_end: draft.periodEnd,
      today,
      aspects: draft.aspects
        .filter((a) => a.title?.trim())
        .map((a) => ({
          position: a.position,
          title: a.title.trim(),
          actions: (a.actions ?? []).filter((x) => x.title?.trim()).map((x) => ({
            position: x.position, title: x.title.trim(), type: x.type,
            unit: x.type === 'numeric' ? x.unit?.trim() || null : null,
            target: x.type === 'numeric' ? Number(x.target) : null,
            schedule: scheduleFor(x),
          })),
        })),
    },
  })
  if (error) throw error
  return data
}

const scheduleFor = (x) => (x.type === 'milestone' ? null : normalizeSchedule(x.schedule))

/** Insert or rename the aspect in a slot; returns its id. */
export async function saveAspect(mandalartId, position, title) {
  const { data, error } = await supabase.from('aspects')
    .upsert({ mandalart_id: mandalartId, position, title: title.trim() }, { onConflict: 'mandalart_id,position' })
    .select('id').single()
  if (error) throw error
  return data.id
}

export async function updateGoal(id, goal) {
  const { error } = await supabase.from('mandalarts').update({ goal: goal.trim() }).eq('id', id)
  if (error) throw error
}

/** Deletes the aspect with its actions and everything logged on them (foreign keys cascade). */
export async function removeAspect(id) {
  const { error } = await supabase.from('aspects').delete().eq('id', id)
  if (error) throw error
}

export async function createAction(aspectId, { position, title, type, unit, target, schedule }, today) {
  const { data, error } = await supabase.rpc('create_action', {
    p_aspect_id: aspectId, p_position: position, p_title: title.trim(), p_type: type,
    p_unit: unit?.trim() || null, p_target: type === 'numeric' ? Number(target) : null, p_effective_from: today,
    p_schedule: scheduleFor({ type, schedule }),
  })
  if (error) throw error
  return data
}

export async function updateAction(id, patch) {
  const row = {}
  if (patch.title !== undefined) row.title = patch.title.trim()
  if (patch.unit !== undefined) row.unit = patch.unit?.trim() || null
  if (patch.completed !== undefined) row.completed_at = patch.completed ? new Date().toISOString() : null
  const { error } = await supabase.from('actions').update(row).eq('id', id)
  if (error) throw error
}

export async function removeAction(id) {
  const { error } = await supabase.from('actions').update({ removed_at: new Date().toISOString() }).eq('id', id)
  if (error) throw error
}

export async function setTarget(actionId, target, reason, effectiveFrom) {
  const { error } = await supabase.rpc('set_target', {
    p_action_id: actionId, p_target: target, p_reason: reason, p_effective_from: effectiveFrom,
  })
  if (error) throw error
}

export async function setSchedule(actionId, schedule, from) {
  const { error } = await supabase.rpc('set_schedule', { p_action_id: actionId, p_schedule: normalizeSchedule(schedule), p_from: from })
  if (error) throw error
}

export async function archiveMandalart(id) {
  const { error } = await supabase.rpc('archive_mandalart', { p_id: id })
  if (error) throw error
}
