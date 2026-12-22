// @vitest-environment node
import { afterEach, beforeEach, expect, test, vi } from 'vitest'

const h = vi.hoisted(() => ({ tables: {}, sendNotification: vi.fn() }))
vi.mock('web-push', () => ({ setVapidDetails: vi.fn(), sendNotification: h.sendNotification }))
// just enough of the supabase-js query builder to run the handler's filters for real
vi.mock('@supabase/supabase-js', () => ({
  createClient: () => ({
    from(table) {
      const q = { filters: [], op: 'select' }
      const run = () => {
        const all = h.tables[table] ?? []
        const hit = all.filter((r) => q.filters.every((f) => f(r)))
        if (q.op === 'update') hit.forEach((r) => Object.assign(r, q.patch))
        if (q.op === 'delete') h.tables[table] = all.filter((r) => !hit.includes(r))
        return { data: q.single ? hit[0] ?? null : hit.map((r) => ({ ...r })), error: null }
      }
      const b = {
        select: () => b,
        update: (patch) => { q.op = 'update'; q.patch = patch; return b },
        delete: () => { q.op = 'delete'; return b },
        eq: (k, v) => { q.filters.push((r) => r[k] === v); return b },
        in: (k, v) => { q.filters.push((r) => v.includes(r[k])); return b },
        or: (s) => { const day = s.split('neq.')[1]; q.filters.push((r) => r.reminded_on == null || r.reminded_on !== day); return b },
        maybeSingle: () => { q.single = true; return b },
        then: (ok, no) => Promise.resolve(run()).then(ok, no),
      }
      return b
    },
  }),
}))

const { default: remind } = await import('./remind.js')

const call = async (auth = 'Bearer rahasia') => {
  const res = { status(c) { this.code = c; return this }, json(b) { this.body = b; return this } }
  await remind({ headers: { authorization: auth } }, res)
  return res
}
const action = (id, title) => ({ id, title, position: Number(id.at(-1)), type: 'boolean', schedule: [], created_at: '2026-12-01T00:00:00Z', target_history: [] })

beforeEach(() => {
  for (const [k, v] of Object.entries({ VITE_SUPABASE_URL: 'https://x', SUPABASE_SECRET_KEY: 'k', VITE_VAPID_PUBLIC_KEY: 'p', VAPID_PRIVATE_KEY: 'q', REMINDER_SECRET: 'rahasia' })) vi.stubEnv(k, v)
  vi.useFakeTimers({ now: new Date('2026-12-14T14:05:00Z'), toFake: ['Date'] }) // 21:05 WIB
  h.sendNotification.mockReset().mockResolvedValue({ statusCode: 201 })
  h.tables = {
    push_subscriptions: [{ id: 's1', user_id: 'u1', endpoint: 'https://push/1', p256dh: 'a', auth: 'b' }],
    profiles: [{ id: 'u1', timezone: 'Asia/Jakarta', reminder_time: '21:00:00', reminded_on: null }],
    mandalarts: [{ id: 'm', user_id: 'u1', goal: 'G', status: 'active', period_start: '2026-12-01', period_end: '2026-12-31', aspects: [{ id: 'x', position: 0, title: 'X', actions: [action('a0', 'Lari'), action('a1', 'Baca')] }] }],
    logs: [{ action_id: 'a0', user_id: 'u1', log_date: '2026-12-14', done: true, value: null }],
  }
})
afterEach(() => { vi.unstubAllEnvs(); vi.useRealTimers() })

test('rejects a wrong secret and names missing settings', async () => {
  expect((await call('Bearer salah')).code).toBe(401)
  vi.stubEnv('VAPID_PRIVATE_KEY', '')
  expect(await call()).toMatchObject({ code: 500, body: { missing: ['VAPID_PRIVATE_KEY'] } })
})

test('sends once at the chosen time, then stays quiet for the day', async () => {
  expect((await call()).body).toEqual({ due: 1, sent: 1 })
  expect(JSON.parse(h.sendNotification.mock.calls[0][1])).toEqual({ url: '/catat', title: 'Lembar hari ini 1/2', body: 'Masih ada: Baca.' })
  expect((await call()).body).toEqual({ due: 0, sent: 0 })
})

test('nothing is sent when the sheet is full', async () => {
  h.tables.logs.push({ action_id: 'a1', user_id: 'u1', log_date: '2026-12-14', done: true, value: null })
  expect((await call()).body).toEqual({ due: 1, sent: 0 })
})

test('a device that is gone is forgotten', async () => {
  h.sendNotification.mockRejectedValue(Object.assign(new Error('gone'), { statusCode: 410 }))
  expect((await call()).body).toEqual({ due: 1, sent: 0 })
  expect(h.tables.push_subscriptions).toEqual([])
})
