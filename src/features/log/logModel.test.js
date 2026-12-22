import { expect, test } from 'vitest'
import { dailyTally, rowsForDate } from '@/domain/sheet'
import { editableDates, isEditable, isOpenable } from './logModel'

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
  expect(dailyTally(tree, logs, '2026-12-14')).toEqual({ achieved: 1, total: 2 })
})

test('isOpenable: any day from the period start to today', () => {
  expect(isOpenable('2026-11-20', '2026-12-14', '2026-11-20')).toBe(true)
  expect(isOpenable('2026-11-19', '2026-12-14', '2026-11-20')).toBe(false)
  expect(isOpenable('2026-12-15', '2026-12-14', '2026-11-20')).toBe(false)
  expect(isOpenable('ngawur', '2026-12-14', '2026-11-20')).toBe(false)
  expect(isOpenable(null, '2026-12-14', '2026-11-20')).toBe(false)
})
