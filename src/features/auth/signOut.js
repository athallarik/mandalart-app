import supabase from '@/shared/lib/supabase'
import { unsubscribe } from '@/features/reminder/push'

/** Leave this device: stop its reminders first, while we may still edit them. */
export async function signOut() {
  try { await unsubscribe() } catch (e) { console.error(e) }
  await supabase.auth.signOut()
}
