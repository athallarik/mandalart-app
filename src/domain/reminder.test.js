import { describe, expect, test } from 'vitest'
import { isDue, reminderMessage, REMINDER_TIMES } from './reminder'

describe('isDue', () => {
  const p = (over) => ({ timezone: 'Asia/Jakarta', reminder_time: '21:00:00', reminded_on: null, ...over })
  test('from the chosen time, in the user timezone, with some slack', () => {
    expect(isDue(p(), new Date('2026-12-14T13:59:00Z'))).toBe(false)
    expect(isDue(p(), new Date('2026-12-14T14:00:00Z'))).toBe(true)
    expect(isDue(p(), new Date('2026-12-14T14:40:00Z'))).toBe(true)
    expect(isDue(p(), new Date('2026-12-14T14:50:00Z'))).toBe(false)
  })
  test('once a day', () => {
    expect(isDue(p({ reminded_on: '2026-12-14' }), new Date('2026-12-14T14:05:00Z'))).toBe(false)
    expect(isDue(p({ reminded_on: '2026-12-13' }), new Date('2026-12-14T14:05:00Z'))).toBe(true)
  })
  test('choices run from 05:00 to 23:00', () => {
    expect([REMINDER_TIMES[0], REMINDER_TIMES.at(-1)]).toEqual(['05:00', '23:00'])
  })
})

describe('reminderMessage', () => {
  const act = (id, title, over = {}) => ({ id, title, type: 'boolean', createdOn: '2026-12-01', completedOn: null, removedOn: null, targetHistory: [], schedules: [], ...over })
  const tree = (actions) => ({ periodStart: '2026-12-01', periodEnd: '2026-12-31', aspects: [{ id: 'x', title: 'X', actions, removedActions: [] }] })
  const did = (...ids) => new Map(ids.map((id) => [id, new Map([['2026-12-14', { done: true }]])]))
  const abc = [act('a', 'Lari'), act('b', 'Baca'), act('c', 'Tidur'), act('d', 'Minum')]
  test('empty sheet names one action to start with', () => {
    expect(reminderMessage(tree(abc), new Map(), '2026-12-14')).toEqual({ title: 'Lembar hari ini masih kosong', body: 'Mulai dari satu dulu: Lari.' })
  })
  test('partly done lists what is left', () => {
    expect(reminderMessage(tree(abc), did('a'), '2026-12-14')).toEqual({ title: 'Lembar hari ini 1/4', body: 'Masih ada: Baca, Tidur +1 lagi.' })
  })
  test('silent when full, outside the period, or when only optional or one-off actions are open', () => {
    expect(reminderMessage(tree(abc), did('a', 'b', 'c', 'd'), '2026-12-14')).toBeNull()
    expect(reminderMessage(tree(abc), new Map(), '2027-01-01')).toBeNull()
    expect(reminderMessage(null, new Map(), '2026-12-14')).toBeNull()
    expect(reminderMessage(tree([act('g', 'Gym', { schedules: [{ kind: 'weekly', times: 3, from: '2026-12-01' }] })]), new Map(), '2026-12-14')).toBeNull()
    expect(reminderMessage(tree([act('m', 'Sertifikat', { type: 'milestone' })]), new Map(), '2026-12-14')).toBeNull()
  })
})
