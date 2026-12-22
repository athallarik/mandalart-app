import { dropDrafts } from './noteDrafts'
import supabase from '@/shared/lib/supabase'

export async function fetchProfile() {
  const { data: { user }, error: failed } = await supabase.auth.getUser()
  // no connection is not the same as no account
  if (failed?.name === 'AuthRetryableFetchError') throw failed
  if (!user) return null
  const { data, error } = await supabase.from('profiles').select('*').eq('id', user.id).maybeSingle()
  if (error) throw error
  return {
    id: user.id,
    email: user.email,
    displayName: data?.display_name ?? '',
    timezone: data?.timezone ?? 'Asia/Jakarta',
    reminderTime: (data?.reminder_time ?? '21:00').slice(0, 5),
  }
}

export async function updateProfile(id, { displayName, timezone, reminderTime }) {
  const patch = {}
  if (displayName !== undefined) patch.display_name = displayName
  if (timezone !== undefined) patch.timezone = timezone
  // clearing the mark lets a new time still fire today
  if (reminderTime !== undefined) Object.assign(patch, { reminder_time: reminderTime, reminded_on: null })
  const { error } = await supabase.from('profiles').update(patch).eq('id', id)
  if (error) throw error
}

export async function deleteAccount() {
  const { error } = await supabase.rpc('delete_account')
  if (error) throw error
  dropDrafts()
  await supabase.auth.signOut()
}
