import supabase from '@/shared/lib/supabase'

const KEY = import.meta.env.VITE_VAPID_PUBLIC_KEY

const isIos = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
const isInstalled = () => window.matchMedia?.('(display-mode: standalone)').matches || navigator.standalone === true

/**
 * What this device can do right now.
 * @returns {'unconfigured'|'install'|'unsupported'|'denied'|'ready'}
 */
export function pushSupport() {
  if (!KEY) return 'unconfigured'
  if (!('serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window)) {
    // iPhone only offers notifications to web apps opened from the Home Screen
    return isIos() && !isInstalled() ? 'install' : 'unsupported'
  }
  return Notification.permission === 'denied' ? 'denied' : 'ready'
}

export function keyToBytes(base64url) {
  const b64 = (base64url + '='.repeat((4 - (base64url.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/')
  return Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))
}

/** The service worker, or null when none is registered (the dev server has none). */
const worker = () => navigator.serviceWorker?.getRegistration()

/** Is this device subscribed, on both sides? */
export async function isSubscribed() {
  if (pushSupport() !== 'ready') return false
  const sub = await (await worker())?.pushManager.getSubscription()
  if (!sub) return false
  const { data, error } = await supabase.from('push_subscriptions').select('id').eq('endpoint', sub.endpoint).maybeSingle()
  if (error) throw error
  return Boolean(data)
}

export class PushError extends Error {
  constructor(reason) { super(reason); this.reason = reason }
}

/** Ask permission and register this device. Must run from a tap. */
export async function subscribe() {
  if (await Notification.requestPermission() !== 'granted') throw new PushError('denied')
  if (!(await worker())) throw new PushError('no-worker')
  const { pushManager } = await navigator.serviceWorker.ready
  const options = { userVisibleOnly: true, applicationServerKey: keyToBytes(KEY) }
  let sub
  try {
    sub = await pushManager.subscribe(options)
  } catch (e) {
    // left over from an older key: start clean
    const old = await pushManager.getSubscription()
    if (!old) throw e
    await old.unsubscribe()
    sub = await pushManager.subscribe(options)
  }
  const { endpoint, keys } = sub.toJSON()
  const { error } = await supabase.rpc('save_push_subscription', { p_endpoint: endpoint, p_p256dh: keys.p256dh, p_auth: keys.auth })
  if (error) throw error
}

export async function unsubscribe() {
  const sub = await (await worker())?.pushManager.getSubscription()
  if (!sub) return
  const { error } = await supabase.from('push_subscriptions').delete().eq('endpoint', sub.endpoint)
  if (error) throw error
  await sub.unsubscribe()
}

export async function sendTest() {
  const { data: { session } } = await supabase.auth.getSession()
  const res = await fetch('/api/push-test', { method: 'POST', headers: { Authorization: `Bearer ${session?.access_token}` } })
  const body = await res.json().catch(() => ({}))
  if (!res.ok) throw new PushError(body.missing ? 'server-unconfigured' : 'failed')
  if (!body.sent) throw new PushError('failed')
}
