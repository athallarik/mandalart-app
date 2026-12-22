import { describe, expect, it, test } from 'vitest'
import { dailyTally, rowsForDate } from '@/domain/sheet'
import { describeSheet, editableDates, isEditable, isOpenable, sheetScale, splitSides, stepOf } from './logModel'

test('editableDates: today and 6 days back, newest first', () => {
  const d = editableDates('2026-12-14')
  expect(d).toHaveLength(7)
  expect(d[0]).toBe('2026-12-14')
  expect(d[6]).toBe('2026-12-08')
})
test('isEditable rejects older than 6 days and the future', () => {
  expect(isEditable('2026-12-08', '2026-12-14')).toBe(true)
  expect(isEditable('2026-12-07', '2026-12-14')).toBe(false)
  expect(isEditable('2026-12-15', '2026-12-14')).toBe(false)
})

const act = (id, over = {}) => ({ id, type: 'boolean', createdOn: '2026-12-01', completedOn: null, removedOn: null, targetHistory: [], currentTarget: null, ...over })
const tree = { aspects: [
  { id: 'x', title: 'Skill', actions: [act('a'), act('m', { type: 'milestone', completedOn: '2026-12-10' }), act('n', { type: 'milestone' }), act('late', { createdOn: '2026-12-20' }), ...Array(4).fill(null)], removedActions: [act('r', { removedOn: '2026-12-11' })] },
  { id: null, title: null, actions: Array(8).fill(null), removedActions: [] },
] }
const logs = new Map([['a', new Map([['2026-12-14', { actionId: 'a', date: '2026-12-14', value: null, done: true }]])]])

test('rowsForDate groups by aspect, hides milestones finished earlier and actions not yet created', () => {
  const g = rowsForDate(tree, '2026-12-14')
  expect(g).toHaveLength(1)
  expect(g[0].title).toBe('Skill')
  expect(g[0].actions.map((a) => a.id)).toEqual(['a', 'n'])
})
test('rowsForDate on the completion day still shows the milestone', () => {
  expect(rowsForDate(tree, '2026-12-10')[0].actions.map((a) => a.id)).toEqual(['a', 'm', 'n'])
})
test('dailyTally counts achieved over shown actions', () => {
  expect(dailyTally(tree, logs, '2026-12-14')).toEqual({ achieved: 1, total: 1 })
})

test('isOpenable: any day from the period start to today', () => {
  expect(isOpenable('2026-11-20', '2026-12-14', '2026-11-20')).toBe(true)
  expect(isOpenable('2026-11-19', '2026-12-14', '2026-11-20')).toBe(false)
  expect(isOpenable('2026-12-15', '2026-12-14', '2026-11-20')).toBe(false)
  expect(isOpenable('ngawur', '2026-12-14', '2026-11-20')).toBe(false)
  expect(isOpenable(null, '2026-12-14', '2026-11-20')).toBe(false)
})

describe('stepOf', () => {
  it('adds single units to small targets and round shares to big ones', () => {
    expect([1, 3, 8, 12, 20, 45, 60, 100, 12500].map(stepOf)).toEqual([1, 1, 1, 1, 5, 10, 10, 20, 2000])
  })
  it('uses halves for fractional targets', () => {
    expect(stepOf(2.5)).toBe(0.5)
    expect(stepOf(0.5)).toBe(0.1)
  })
  it('survives a missing target', () => {
    expect(stepOf(null)).toBe(1)
  })
})

describe('splitSides', () => {
  const g = (...sizes) => sizes.map((n, i) => ({ id: i, actions: Array(n).fill({}) }))
  it('balances height and keeps the order', () => {
    const [a, b] = splitSides(g(3, 3, 2, 2, 1, 1, 1, 2))
    expect(a.map((x) => x.id)).toEqual([0, 1, 2])
    expect(b.map((x) => x.id)).toEqual([3, 4, 5, 6, 7])
  })
  it('continues a long aspect on the other side when whole aspects cannot balance', () => {
    const [a, b] = splitSides([{ id: 'x', actions: [1, 2, 3, 4, 5, 6, 7, 8] }, { id: 'y', actions: [9, 10, 11] }])
    expect(a).toEqual([{ id: 'x', actions: [1, 2, 3, 4, 5, 6] }])
    expect(b).toEqual([{ id: 'x', actions: [7, 8], continued: true }, { id: 'y', actions: [9, 10, 11] }])
  })
  it('keeps a small difference rather than cutting an aspect', () => {
    expect(splitSides(g(4, 2)).map((x) => x.map((y) => y.id))).toEqual([[0], [1]])
  })
  it('handles one aspect and none', () => {
    expect(splitSides(g(2)).map((x) => x.length)).toEqual([1, 0])
    expect(splitSides([])).toEqual([[], []])
  })
})

describe('sheetScale', () => {
  const sides = [[{ id: 'x', actions: Array(5).fill({}) }], [{ id: 'y', actions: Array(4).fill({}) }]]
  it('grows a short list on a large screen, up to a limit', () => {
    expect(sheetScale(sides, { width: 1960, height: 1100 })).toBe(1.6)
    expect(sheetScale(sides, { width: 1128, height: 1100 })).toBe(1.2)
  })
  it('never shrinks a long list or a small screen', () => {
    expect(sheetScale([[{ id: 'x', actions: Array(40).fill({}) }], []], { width: 1960, height: 900 })).toBe(1)
    expect(sheetScale(sides, { width: 600, height: 400 })).toBe(1)
    expect(sheetScale(sides, null)).toBe(1)
  })
})

describe('describeSheet', () => {
  const daily = (id) => ({ id, title: id, type: 'boolean', targetHistory: [], createdOn: '2026-12-01' })
  const weekly = { ...daily('lari'), schedules: [{ kind: 'weekly', times: 3, from: '2026-12-01' }] }
  const groups = [{ id: 'g', title: 'Kesehatan', actions: [daily('tidur'), daily('minum'), weekly] }]
  const done = (...ids) => new Map(ids.map((id) => [id, new Map([['2026-12-22', { done: true }]])]))
  it('leaves free-choice weekly actions out of what is still open', () => {
    const s = describeSheet(groups, done('tidur'), '2026-12-22')
    expect(s.tally).toEqual({ achieved: 1, total: 2 })
    expect(s.openTitles).toEqual(['minum'])
  })
})

describe('one-off actions', () => {
  const day = '2026-12-14'
  const groups = (completedOn) => [{ id: 'x', title: 'Skill', actions: [act('a'), act('m', { type: 'milestone', completedOn })] }]
  it('do not hold a sheet open while they are still ahead', () => {
    const s = describeSheet(groups(null), logs, day)
    expect(s.tally).toEqual({ achieved: 1, total: 1 })
    expect(s.openTitles).toEqual([])
  })
  it('count on the day they are finished', () => {
    expect(describeSheet(groups(day), logs, day).tally).toEqual({ achieved: 2, total: 2 })
  })
})
