import { beforeEach, expect, test, vi } from 'vitest'
import { clearDraft, draftsOf, dropDrafts, keepDraft, withDrafts } from './noteDrafts'

beforeEach(() => localStorage.clear())

test('a draft stays until exactly that text is saved', () => {
  keepDraft('m1', '2026-12-22', 'lancar')
  keepDraft('m1', '2026-12-22', 'lancar sekali')
  clearDraft('m1', '2026-12-22', 'lancar')
  expect(draftsOf('m1')).toMatchObject([{ date: '2026-12-22', body: 'lancar sekali' }])
  clearDraft('m1', '2026-12-22', 'lancar sekali')
  expect(draftsOf('m1')).toEqual([])
})

test('drafts belong to one mandalart and one day', () => {
  keepDraft('m1', '2026-12-21', 'kemarin')
  keepDraft('m1', '2026-12-22', 'hari ini')
  keepDraft('m2', '2026-12-22', 'lain')
  expect(draftsOf('m1').map((d) => d.body)).toEqual(['kemarin', 'hari ini'])
})

test('withDrafts shows unsent text over what the server has', () => {
  keepDraft('m1', '2026-12-21', 'belum terkirim')
  const notes = withDrafts('m1', [{ date: '2026-12-21', body: 'lama', at: '2020-01-01T00:00:00Z' }, { date: '2026-12-20', body: 'x' }])
  expect(notes.find((n) => n.date === '2026-12-21').body).toBe('belum terkirim')
  expect(notes).toHaveLength(2)
})

test('a newer note from another device wins over an old draft', () => {
  keepDraft('m1', '2026-12-21', 'draf lama')
  const notes = withDrafts('m1', [{ date: '2026-12-21', body: 'dari HP', at: '2099-01-01T00:00:00Z' }])
  expect(notes).toEqual([{ date: '2026-12-21', body: 'dari HP', at: '2099-01-01T00:00:00Z' }])
  expect(draftsOf('m1')).toEqual([])
})

test('blocked storage never breaks typing, and drafts can be dropped', () => {
  keepDraft('m1', '2026-12-22', 'a')
  dropDrafts()
  expect(draftsOf('m1')).toEqual([])
  const set = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('full') })
  expect(() => keepDraft('m1', '2026-12-22', 'a')).not.toThrow()
  set.mockRestore()
})
