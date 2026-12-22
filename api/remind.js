// Called every few minutes by Supabase Cron (see scripts/setup-reminder.mjs).
// Sends "your sheet is 4/12" to everyone whose reminder time has come.
import { timingSafeEqual } from 'node:crypto'
import { toLog, toMandalartTree } from '../src/data/mappers.js'
import { todayInTz } from '../src/domain/dates.js'
import { isDue, reminderMessage } from '../src/domain/reminder.js'
import { adminClient, missingEnv, sendTo } from './_push.js'

function authorized(req) {
  const given = Buffer.from(req.headers.authorization ?? '')
  const want = Buffer.from(`Bearer ${process.env.REMINDER_SECRET}`)
  return given.length === want.length && timingSafeEqual(given, want)
}

const must = ({ data, error }) => { if (error) throw error; return data }

async function remind(db, profile, subs, now) {
  const today = todayInTz(profile.timezone, now)
  // claim the day first, so two overlapping runs never send twice
  const claimed = must(await db.from('profiles').update({ reminded_on: today })
    .eq('id', profile.id).or(`reminded_on.is.null,reminded_on.neq.${today}`).select('id'))
  if (!claimed.length) return 0

  const row = must(await db.from('mandalarts')
    .select('*, aspects(*, actions(*, target_history(target, effective_from)))')
    .eq('user_id', profile.id).eq('status', 'active').maybeSingle())
  if (!row) return 0
  const logs = must(await db.from('logs').select('action_id, log_date, value, done').eq('user_id', profile.id).eq('log_date', today))
  const byAction = new Map(logs.map(toLog).map((l) => [l.actionId, new Map([[l.date, l]])]))
  const message = reminderMessage(toMandalartTree(row, profile.timezone), byAction, today)
  return message ? sendTo(db, subs, message) : 0
}

export default async function handler(req, res) {
  const missing = missingEnv()
  if (missing.length) return res.status(500).json({ error: 'Environment variable belum diisi', missing })
  if (!authorized(req)) return res.status(401).json({ error: 'unauthorized' })

  try {
    const db = adminClient()
    const now = new Date()
    const subs = must(await db.from('push_subscriptions').select('id, user_id, endpoint, p256dh, auth'))
    const users = [...new Set(subs.map((s) => s.user_id))]
    if (!users.length) return res.status(200).json({ due: 0, sent: 0 })
    const profiles = must(await db.from('profiles').select('id, timezone, reminder_time, reminded_on').in('id', users))
    const due = profiles.filter((p) => isDue(p, now))
    let sent = 0
    for (const p of due) {
      try {
        sent += await remind(db, p, subs.filter((s) => s.user_id === p.id), now)
      } catch (e) { console.error('pengingat gagal', e.message) } // one user's problem must not stop the rest
    }
    return res.status(200).json({ due: due.length, sent })
  } catch (e) {
    console.error(e)
    return res.status(500).json({ error: 'Gagal mengirim pengingat' })
  }
}
