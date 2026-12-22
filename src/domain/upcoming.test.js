import { describe, expect, it } from 'vitest'
import { bestWeekday, upcomingSheets } from './upcoming'

const action = (id, extra = {}) => ({ id, title: id, type: 'boolean', targetHistory: [], createdOn: '2026-11-01', completedOn: null, removedOn: null, ...extra })
const tree = (...actions) => ({ periodStart: '2026-11-01', periodEnd: '2026-12-31', aspects: [{ id: 'x', position: 0, title: 'X', actions }] })
const wedFri = { schedules: [{ kind: 'days', days: [2, 4], from: '2026-11-01' }] }

describe('upcomingSheets', () => {
  it('finds the next days that have something, skipping the empty ones', () => {
    // 2026-12-22 is a Tuesday
    expect(upcomingSheets(tree(action('a', wedFri)), '2026-12-22', 2).map((s) => [s.date, s.actions.length])).toEqual([['2026-12-23', 1], ['2026-12-25', 1]])
  })
  it('stops at the end of the period', () => {
    expect(upcomingSheets({ ...tree(action('a', wedFri)), periodEnd: '2026-12-23' }, '2026-12-22', 2)).toHaveLength(1)
    expect(upcomingSheets(tree(action('a', wedFri)), '2026-12-31', 2)).toEqual([])
  })
  it('is empty when nothing is scheduled at all', () => {
    expect(upcomingSheets(tree(null), '2026-12-22', 2)).toEqual([])
  })
})

describe('bestWeekday', () => {
  const logs = (dates) => new Map(dates.map((d) => [d, { done: true }]))
  const range = { from: '2026-11-30', to: '2026-12-20' } // three whole weeks
  it('is the day with the clear highest share', () => {
    expect(bestWeekday(action('a'), logs(['2026-12-01', '2026-12-08', '2026-12-15', '2026-12-02']), range)).toBe(1)
  })
  it('stays silent on a tie, on little data and for actions on chosen days', () => {
    expect(bestWeekday(action('a'), logs(['2026-12-01', '2026-12-08', '2026-12-02', '2026-12-09']), range)).toBeNull()
    expect(bestWeekday(action('a'), logs(['2026-12-15']), { from: '2026-12-10', to: '2026-12-20' })).toBeNull()
    expect(bestWeekday(action('a', wedFri), logs(['2026-12-02', '2026-12-09', '2026-12-16']), range)).toBeNull()
  })
})
