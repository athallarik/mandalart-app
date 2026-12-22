import supabase from '@/shared/lib/supabase'

/** Every note of a mandalart (at most one per day). */
export async function fetchNotes(mandalartId) {
  const { data, error } = await supabase.from('daily_notes')
    .select('note_date, body, updated_at').eq('mandalart_id', mandalartId).order('note_date', { ascending: false })
  if (error) throw error
  return data.map((n) => ({ date: n.note_date, body: n.body, at: n.updated_at }))
}

export async function upsertNote(mandalartId, date, { body }) {
  const { error } = await supabase.from('daily_notes')
    .upsert({ mandalart_id: mandalartId, note_date: date, body }, { onConflict: 'mandalart_id,note_date' })
  if (error) throw error
}
