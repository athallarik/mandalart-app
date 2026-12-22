// @vitest-environment node
// Runs the real migrations against an in-memory Postgres (PGlite) with a minimal
// stand-in for Supabase's `auth` schema, then checks constraints, RPCs and RLS.
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { PGlite } from '@electric-sql/pglite'
import { beforeAll, describe, expect, test } from 'vitest'

const A = '00000000-0000-0000-0000-00000000000a'
const B = '00000000-0000-0000-0000-00000000000b'
let db

const authStub = `
  create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
  create schema auth;
  create table auth.users (id uuid primary key, email text);
  create function auth.uid() returns uuid language sql stable as
    $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  grant usage on schema auth to authenticated, anon;
  grant execute on function auth.uid() to authenticated, anon;
`

async function as(user, fn) {
  await db.exec(`set role authenticated; select set_config('request.jwt.claim.sub', '${user}', false);`)
  try { return await fn() } finally { await db.exec('reset role;') }
}
const q = (sql, params) => db.query(sql, params)

beforeAll(async () => {
  db = new PGlite()
  await db.exec(authStub)
  const dir = join(import.meta.dirname, 'migrations')
  for (const f of readdirSync(dir).sort()) await db.exec(readFileSync(join(dir, f), 'utf8'))
  await db.exec(`insert into auth.users (id) values ('${A}'), ('${B}');`)
})

async function makeTree(user) {
  return as(user, async () => {
    const m = (await q(`insert into mandalarts (goal, period_start, period_end) values ('Goal', '2026-12-14', '2027-12-13') returning id`)).rows[0].id
    const asp = (await q(`insert into aspects (mandalart_id, position, title) values ($1, 0, 'Skill') returning id`, [m])).rows[0].id
    const act = (await q(`select (create_action($1, 0, 'Belajar', 'numeric', 'menit', 10, '2026-12-14')).id as id`, [asp])).rows[0].id
    return { m, asp, act }
  })
}

describe('schema & rpc', () => {
  test('signup trigger creates a profile with the Jakarta timezone', async () => {
    const r = await q(`select timezone from profiles where id = $1`, [A])
    expect(r.rows[0].timezone).toBe('Asia/Jakarta')
  })

  test('create_action writes the initial target history', async () => {
    const { act } = await makeTree(A)
    const h = await q(`select target, reason, effective_from::text from target_history where action_id = $1`, [act])
    expect(h.rows).toEqual([{ target: '10', reason: 'initial', effective_from: '2026-12-14' }])
  })

  test('numeric action without a target is rejected', async () => {
    const { asp } = await as(A, async () => ({ asp: (await q(`select id from aspects limit 1`)).rows[0].id }))
    await expect(as(A, () => q(`select create_action($1, 1, 'x', 'numeric', 'menit', null, '2026-12-14')`, [asp]))).rejects.toThrow()
  })

  test('only one active mandalart per user', async () => {
    await expect(as(A, () => q(`insert into mandalarts (goal, period_start, period_end) values ('G2', '2026-12-14', '2027-12-13')`))).rejects.toThrow()
  })

  test('one log per action per day: upsert keeps the last value', async () => {
    const act = await as(A, async () => (await q(`select id from actions limit 1`)).rows[0].id)
    await as(A, async () => {
      for (const v of [5, 8, 12]) {
        await q(`insert into logs (action_id, log_date, value) values ($1, '2026-12-14', $2)
                 on conflict (action_id, log_date) do update set value = excluded.value`, [act, v])
      }
    })
    const r = await q(`select value from logs where action_id = $1`, [act])
    expect(r.rows).toEqual([{ value: '12' }])
  })

  test('set_target updates current target, history and resolves a pending suggestion', async () => {
    const act = await as(A, async () => (await q(`select id from actions limit 1`)).rows[0].id)
    await as(A, async () => {
      await q(`insert into suggestions (action_id, kind, from_target, to_target) values ($1, 'up', 10, 12)`, [act])
      await q(`select set_target($1, 12, 'suggest_up', '2026-12-15')`, [act])
    })
    expect((await q(`select current_target from actions where id = $1`, [act])).rows[0].current_target).toBe('12')
    expect((await q(`select count(*)::int as n from target_history where action_id = $1`, [act])).rows[0].n).toBe(2)
    expect((await q(`select resolved from suggestions where action_id = $1`, [act])).rows[0].resolved).toBe('accepted')
  })

  test('archive_mandalart frees the active slot', async () => {
    const m = await as(A, async () => (await q(`select id from mandalarts where status = 'active'`)).rows[0].id)
    await as(A, () => q(`select archive_mandalart($1)`, [m]))
    expect((await q(`select status from mandalarts where id = $1`, [m])).rows[0].status).toBe('archived')
  })
})

describe('create_mandalart', () => {
  const payload = (actions) => JSON.stringify({
    goal: 'Baru', period_start: '2027-01-01', period_end: '2027-12-31', today: '2027-01-01',
    aspects: [{ position: 2, title: 'Skill', actions }],
  })

  test('a failing action rolls back the whole mandalart', async () => {
    await as(B, async () => {
      await expect(q(`select create_mandalart($1::jsonb)`, [payload([
        { position: 0, title: 'Ok', type: 'boolean' },
        { position: 1, title: 'Tanpa target', type: 'numeric', unit: 'menit', target: null },
      ])])).rejects.toThrow()
      expect((await q(`select count(*)::int as n from mandalarts`)).rows[0].n).toBe(0)
    })
  })

  test('creates mandalart, aspects, actions and initial targets in one go', async () => {
    const id = await as(B, async () => (await q(`select create_mandalart($1::jsonb) as id`, [payload([
      { position: 0, title: 'Belajar', type: 'numeric', unit: 'menit', target: 15 },
      { position: 4, title: 'Baca', type: 'boolean' },
    ])])).rows[0].id)
    const r = await q(`select a.position, a.title, ac.position as ap, ac.current_target::text as t,
                         (select count(*)::int from target_history h where h.action_id = ac.id) as h
                       from aspects a join actions ac on ac.aspect_id = a.id where a.mandalart_id = $1 order by ac.position`, [id])
    expect(r.rows).toEqual([
      { position: 2, title: 'Skill', ap: 0, t: '15', h: 1 },
      { position: 2, title: 'Skill', ap: 4, t: null, h: 0 },
    ])
    expect((await q(`select user_id from mandalarts where id = $1`, [id])).rows[0].user_id).toBe(B)
  })
})

describe('row level security', () => {
  test("user B cannot read, change or attach to user A's data", async () => {
    const a = await makeTree(A)
    await as(B, async () => {
      expect((await q(`select * from mandalarts where id = $1`, [a.m])).rows).toHaveLength(0)
      expect((await q(`select * from actions where id = $1`, [a.act])).rows).toHaveLength(0)
      expect((await q(`update actions set title = 'hacked' where id = $1 returning id`, [a.act])).rows).toHaveLength(0)
      await expect(q(`insert into logs (action_id, log_date, value) values ($1, '2026-12-14', 1)`, [a.act])).rejects.toThrow()
      await expect(q(`insert into aspects (mandalart_id, position, title) values ($1, 1, 'x')`, [a.m])).rejects.toThrow()
      await expect(q(`select set_target($1, 99, 'manual', '2026-12-15')`, [a.act])).rejects.toThrow()
    })
    expect((await q(`select title from actions where id = $1`, [a.act])).rows[0].title).toBe('Belajar')
  })
})

describe('schedules', () => {
  const own = async () => as(A, async () => (await q(`select a.id, a.aspect_id from actions a where a.schedule = '[]' limit 1`)).rows[0])
  const read = async (id) => (await q(`select schedule from actions where id = $1`, [id])).rows[0].schedule

  test('the old create_action call without a schedule still works and means daily', async () => {
    expect((await own()).id).toBeTruthy()
  })
  test('create_action stores the schedule with its start date', async () => {
    const { aspect_id } = await own()
    const id = await as(A, async () => (await q(`select (create_action($1, 5, 'Gym', 'boolean', null, null, '2026-12-16', '{"kind":"weekly","times":3}')).id as id`, [aspect_id])).rows[0].id)
    expect(await read(id)).toEqual([{ kind: 'weekly', times: 3, from: '2026-12-16' }])
  })
  test('set_schedule appends, replaces within the same week, and drops a pending suggestion', async () => {
    const { id } = await own()
    await as(A, async () => {
      await q(`insert into suggestions (action_id, kind, from_target, to_target) values ($1, 'up', 10, 12)`, [id])
      await q(`select set_schedule($1, '{"kind":"days","days":[0]}', '2026-12-14')`, [id])
      await q(`select set_schedule($1, '{"kind":"weekly","times":2}', '2026-12-21')`, [id])
      await q(`select set_schedule($1, '{"kind":"daily"}', '2026-12-21')`, [id])
    })
    expect(await read(id)).toEqual([{ kind: 'days', days: [0], from: '2026-12-14' }, { kind: 'daily', from: '2026-12-21' }])
    expect((await q(`select resolved from suggestions where action_id = $1 order by created_at desc, resolved_at desc limit 1`, [id])).rows[0].resolved).toBe('dismissed')
  })
  test('nonsense schedules are rejected', async () => {
    const id = await as(A, async () => (await q(`select id from actions limit 1`)).rows[0].id)
    for (const bad of ['{"kind":"days","days":[]}', '{"kind":"days","days":[7]}', '{"kind":"weekly","times":0}', '{"kind":"weekly"}', '{"kind":"apa"}', '{}']) {
      await expect(as(A, () => q(`select set_schedule($1, $2::jsonb, '2026-12-21')`, [id, bad])), bad).rejects.toThrow()
    }
  })
  test('create_mandalart passes schedules through, null stays daily', async () => {
    await q(`update mandalarts set status = 'archived' where user_id = $1`, [B])
    const p = JSON.stringify({ goal: 'S', period_start: '2027-01-01', period_end: '2027-12-31', today: '2027-01-01', aspects: [{ position: 0, title: 'X', actions: [
      { position: 0, title: 'a', type: 'boolean', schedule: { kind: 'days', days: [0, 2] } },
      { position: 1, title: 'b', type: 'boolean', schedule: null },
      { position: 2, title: 'c', type: 'milestone', schedule: { kind: 'daily' } },
    ] }] })
    const id = await as(B, async () => (await q(`select create_mandalart($1::jsonb) as id`, [p])).rows[0].id)
    const r = await q(`select ac.schedule from actions ac join aspects a on a.id = ac.aspect_id where a.mandalart_id = $1 order by ac.position`, [id])
    expect(r.rows.map((x) => x.schedule)).toEqual([[{ kind: 'days', days: [0, 2], from: '2027-01-01' }], [], []])
  })
})

describe('deleting an aspect', () => {
  test('takes its actions, logs and targets along, and nobody else can do it', async () => {
    const { asp, act } = await as(B, async () => {
      const m = (await q(`select id from mandalarts where status = 'active'`)).rows[0].id
      const asp = (await q(`insert into aspects (mandalart_id, position, title) values ($1, 7, 'Sementara') returning id`, [m])).rows[0].id
      const act = (await q(`select (create_action($1, 0, 'Lari', 'numeric', 'km', 2, '2026-12-14')).id as id`, [asp])).rows[0].id
      await q(`insert into logs (action_id, log_date, value) values ($1, '2026-12-14', 2)`, [act])
      return { asp, act }
    })
    await as(A, () => q(`delete from aspects where id = $1`, [asp]))
    expect((await q(`select id from aspects where id = $1`, [asp])).rows).toHaveLength(1)
    await as(B, () => q(`delete from aspects where id = $1`, [asp]))
    for (const sql of [`select id from actions where id = $1`, `select id from logs where action_id = $1`, `select id from target_history where action_id = $1`]) {
      expect((await q(sql, [act])).rows).toHaveLength(0)
    }
  })
})

describe('notes and push subscriptions', () => {
  test('one note per day; private to its owner', async () => {
    const m = await as(A, async () => (await q(`select id from mandalarts where status = 'active'`)).rows[0].id)
    await as(A, async () => {
      for (const b of ['satu', 'dua']) {
        await q(`insert into daily_notes (mandalart_id, note_date, body) values ($1, '2026-12-14', $2)
                 on conflict (mandalart_id, note_date) do update set body = excluded.body`, [m, b])
      }
      expect((await q(`select body from daily_notes`)).rows).toEqual([{ body: 'dua' }])
    })
    await as(B, async () => {
      expect((await q(`select * from daily_notes`)).rows).toHaveLength(0)
      await expect(q(`insert into daily_notes (mandalart_id, note_date, body) values ($1, '2026-12-15', 'x')`, [m])).rejects.toThrow()
    })
  })
  test('a device moves to whoever subscribed last', async () => {
    const save = (u) => as(u, () => q(`select save_push_subscription('https://push.example/1', 'k', 'a')`))
    await save(A)
    await save(B)
    expect((await q(`select user_id from push_subscriptions`)).rows).toEqual([{ user_id: B }])
    await as(A, async () => expect((await q(`select * from push_subscriptions`)).rows).toHaveLength(0))
  })
  test('the sender role can read, mark as reminded and drop dead devices', async () => {
    await db.exec('set role service_role;')
    try {
      expect((await q(`select id from profiles`)).rows.length).toBeGreaterThan(1)
      await q(`select h.target from target_history h join actions a on a.id = h.action_id join aspects s on s.id = a.aspect_id join mandalarts m on m.id = s.mandalart_id`)
      await q(`select value from logs`)
      expect((await q(`update profiles set reminded_on = '2026-12-14' where id = $1 and reminded_on is distinct from '2026-12-14' returning id`, [A])).rows).toHaveLength(1)
      expect((await q(`delete from push_subscriptions returning id`)).rows).toHaveLength(1)
    } finally { await db.exec('reset role;') }
  })
})
