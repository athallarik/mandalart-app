// "Kirim tes" in Akun: sends a notification to the signed-in user's own devices.
import { adminClient, missingEnv, sendTo } from './_push.js'

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'method not allowed' })
  const missing = missingEnv()
  if (missing.length) return res.status(500).json({ error: 'Environment variable belum diisi', missing })

  try {
    const db = adminClient()
    const token = (req.headers.authorization ?? '').replace(/^Bearer /, '')
    const { data: { user } = {}, error } = token ? await db.auth.getUser(token) : {}
    if (error || !user) return res.status(401).json({ error: 'unauthorized' })

    const { data: subs, error: e2 } = await db.from('push_subscriptions').select('id, endpoint, p256dh, auth').eq('user_id', user.id)
    if (e2) throw e2
    const sent = await sendTo(db, subs, { title: 'Tes dari Mandalart', body: 'Pengingat di perangkat ini sudah jalan.' })
    return res.status(200).json({ sent })
  } catch (e) {
    console.error(e)
    return res.status(500).json({ error: 'Gagal mengirim tes' })
  }
}
