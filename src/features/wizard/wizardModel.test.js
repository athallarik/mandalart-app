import { describe, expect, test } from 'vitest'
import { emptyDraft, periodEnd, treeToDraft, validateActionDraft, validateDraft } from './wizardModel'

describe('validateActionDraft', () => {
  test('numeric needs a starting target', () => {
    expect(validateActionDraft({ title: 'Belajar', type: 'numeric', unit: 'menit', target: null })).toBe('Isi target awal untuk aksi angka')
  })
  test('target 0 is not allowed', () => {
    expect(validateActionDraft({ title: 'Belajar', type: 'numeric', unit: 'menit', target: 0 })).toBe('Isi target awal untuk aksi angka')
  })
  test('boolean needs no target', () => {
    expect(validateActionDraft({ title: 'Tidur sebelum jam 12', type: 'boolean' })).toBeNull()
  })
  test('an empty title means the slot is skipped, not an error', () => {
    expect(validateActionDraft({ title: '  ', type: 'numeric', target: null })).toBeNull()
  })
})

describe('periodEnd', () => {
  test.each([['1y', '2027-12-13'], ['6m', '2027-06-13'], ['3m', '2027-03-13']])('%s from 2026-12-14', (p, end) => {
    expect(periodEnd('2026-12-14', p)).toBe(end)
  })
  test('month-end start clamps instead of overflowing', () => {
    expect(periodEnd('2026-11-30', '3m')).toBe('2027-02-27')
  })
  test('custom returns the given date', () => {
    expect(periodEnd('2026-12-14', 'custom', '2027-01-31')).toBe('2027-01-31')
  })
})

describe('validateDraft', () => {
  test('goal is required', () => {
    expect(validateDraft({ ...emptyDraft('2026-12-14'), goal: '' }).goal).toBe('Tulis tujuan utamamu dulu')
  })
  test('custom end before start is rejected', () => {
    const d = { ...emptyDraft('2026-12-14'), goal: 'x', period: 'custom', customEnd: '2026-12-01' }
    expect(validateDraft(d).period).toBe('Tanggal selesai harus setelah tanggal mulai')
  })
  test('a numeric action without target is reported with its slot', () => {
    const d = emptyDraft('2026-12-14')
    d.goal = 'x'
    d.aspects[2].title = 'Skill'
    d.aspects[2].actions[1] = { title: 'Belajar', type: 'numeric', unit: 'menit', target: null }
    expect(validateDraft(d).actions).toEqual({ '2:1': 'Isi target awal untuk aksi angka' })
  })
})

test('treeToDraft copies structure with the last targets as starting targets', () => {
  const tree = {
    goal: 'Lama',
    aspects: Array.from({ length: 8 }, (_, i) => i === 0
      ? { title: 'Skill', actions: [{ title: 'Belajar', type: 'numeric', unit: 'menit', currentTarget: 25 }, ...Array(7).fill(null)] }
      : { title: null, actions: Array(8).fill(null) }),
  }
  const d = treeToDraft(tree, '2027-12-14')
  expect(d.goal).toBe('Lama')
  expect(d.startDate).toBe('2027-12-14')
  expect(d.aspects[0]).toMatchObject({ title: 'Skill' })
  expect(d.aspects[0].actions[0]).toEqual({ title: 'Belajar', type: 'numeric', unit: 'menit', target: 25, schedule: { kind: 'daily' } })
  expect(d.aspects[1].actions).toEqual(Array(8).fill(null))
})

test('draftToPayload drops untitled aspects/actions and keeps slot positions', async () => {
  const { draftToPayload } = await import('./wizardModel')
  const d = emptyDraft('2026-12-14')
  d.goal = 'G'
  d.aspects[3].title = 'Skill'
  d.aspects[3].actions[5] = { title: 'Baca paper', type: 'boolean' }
  d.aspects[3].actions[6] = { title: ' ', type: 'boolean' }
  d.aspects[4].actions[0] = { title: 'yatim', type: 'boolean' }
  expect(draftToPayload(d)).toEqual({
    goal: 'G', periodStart: '2026-12-14', periodEnd: '2027-12-13',
    aspects: [{ position: 3, title: 'Skill', actions: [{ position: 5, title: 'Baca paper', type: 'boolean' }] }],
  })
})

test('periodEnd returns empty for a cleared start date instead of throwing', () => {
  expect(periodEnd('', '1y')).toBe('')
})
test('validateDraft requires a start date', () => {
  expect(validateDraft({ ...emptyDraft('2026-12-14'), goal: 'x', startDate: '' }).period).toBe('Pilih tanggal mulai')
})
