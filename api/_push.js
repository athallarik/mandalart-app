// Shared by the reminder functions. Files starting with "_" are not routes on Vercel.
import { createClient } from '@supabase/supabase-js'
import * as webpush from 'web-push'

const REQUIRED = ['VITE_SUPABASE_URL', 'SUPABASE_SECRET_KEY', 'VITE_VAPID_PUBLIC_KEY', 'VAPID_PRIVATE_KEY', 'REMINDER_SECRET']

/** Names of missing environment variables (never their values). */
export const missingEnv = () => REQUIRED.filter((k) => !process.env[k])

export const adminClient = () => createClient(process.env.VITE_SUPABASE_URL, process.env.SUPABASE_SECRET_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
})

/** Send one message to several devices; devices that no longer exist are removed. Returns how many got it. */
export async function sendTo(db, subs, message) {
  webpush.setVapidDetails(process.env.VAPID_SUBJECT || 'https://mandalart-two.vercel.app', process.env.VITE_VAPID_PUBLIC_KEY, process.env.VAPID_PRIVATE_KEY)
  const payload = JSON.stringify({ url: '/catat', ...message })
  const results = await Promise.all(subs.map(async (s) => {
    try {
      await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload, { TTL: 3 * 3600, urgency: 'normal', timeout: 10_000 })
      return true
    } catch (e) {
      if (e.statusCode === 404 || e.statusCode === 410) await db.from('push_subscriptions').delete().eq('id', s.id)
      else console.error('push gagal', e.statusCode ?? e.message)
      return false
    }
  }))
  return results.filter(Boolean).length
}
