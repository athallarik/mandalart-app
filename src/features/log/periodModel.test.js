import { describe, expect, it, test } from 'vitest'
import { dayNumber, heatLevel, mapBands, monthCells, periodDays, periodWeeks, shiftMonth } from './periodModel'
import { editableDates, isEditable } from './logModel'

test('dayNumber counts the start date as day 1', () => {
  expect(dayNumber('2026-11-20', '2026-11-20')).toBe(1)
  expect(dayNumber('2026-11-20', '2026-12-15')).toBe(26)
})

test('editableDates never reaches before the period start', () => {
  expect(editableDates('2026-12-15', '2026-12-15')).toEqual(['2026-12-15'])
  expect(editableDates('2026-12-15', '2026-12-13')).toEqual(['2026-12-15', '2026-12-14', '2026-12-13'])
  expect(editableDates('2026-12-15', '2026-01-01')).toHaveLength(7)
})
test('isEditable rejects days before the period start', () => {
  expect(isEditable('2026-12-12', '2026-12-15', '2026-12-13')).toBe(false)
  expect(isEditable('2026-12-13', '2026-12-15', '2026-12-13')).toBe(true)
})

test('heatLevel maps the achieved share to five steps', () => {
  expect(heatLevel(0, 0)).toBe(0)
  expect(heatLevel(0, 10)).toBe(0)
  expect(heatLevel(2, 10)).toBe(1)
  expect(heatLevel(5, 10)).toBe(2)
  expect(heatLevel(9, 10)).toBe(3)
  expect(heatLevel(10, 10)).toBe(4)
})

test('periodWeeks starts on the Monday of the first week and blanks days outside the period', () => {
  // 2026-11-20 is a Friday, 2026-12-02 a Wednesday
  const { weeks, months } = periodWeeks('2026-11-20', '2026-12-02')
  expect(weeks).toHaveLength(3)
  expect(weeks[0].slice(0, 4)).toEqual([null, null, null, null])
  expect(weeks[0][4]).toBe('2026-11-20')
  expect(weeks[2][2]).toBe('2026-12-02')
  expect(weeks[2][3]).toBeNull()
  expect(months).toEqual([{ week: 0, label: 'Nov' }, { week: 2, label: 'Des' }])
})

test('periodWeeks drops a first month label that would run into the next', () => {
  expect(periodWeeks('2026-12-22', '2027-06-21').months.map((m) => m.label)).toEqual(['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun'])
})

test('mapBands keeps squares large enough by wrapping long periods', () => {
  expect(mapBands(27, 460)).toEqual({ bands: 1, perBand: 27, step: 17 })
  expect(mapBands(53, 460)).toEqual({ bands: 2, perBand: 27, step: 17 })
  expect(mapBands(5, 460).step).toBe(26)
})

const act = (id, over = {}) => ({ id, type: 'boolean', createdOn: '2026-12-01', completedOn: null, removedOn: null, targetHistory: [], currentTarget: null, ...over })
const tree = { periodStart: '2026-12-01', periodEnd: '2026-12-05', aspects: [{ id: 'x', title: 'Skill', actions: [act('a'), act('b'), ...Array(6).fill(null)], removedActions: [] }] }
const log = (id, date) => [date, { actionId: id, date, value: null, done: true }]
const logs = new Map([
  ['a', new Map([log('a', '2026-12-01'), log('a', '2026-12-02')])],
  ['b', new Map([log('b', '2026-12-01')])],
])

test('periodDays scores each past day and marks future ones', () => {
  const days = periodDays(tree, logs, '2026-12-03')
  expect(days.map((d) => d.dayNo)).toEqual([1, 2, 3, 4, 5])
  expect(days[0]).toMatchObject({ date: '2026-12-01', achieved: 2, total: 2, level: 4, future: false })
  expect(days[1]).toMatchObject({ achieved: 1, total: 2, level: 2 })
  expect(days[2]).toMatchObject({ achieved: 0, level: 0, future: false })
  expect(days[3]).toMatchObject({ future: true, level: 0 })
})

describe('month calendar', () => {
  it('starts on Monday', () => {
    const c = monthCells('2026-12') // 1 Dec 2026 is a Tuesday
    expect(c.slice(0, 2)).toEqual([null, '2026-12-01'])
    expect(c.at(-1)).toBe('2026-12-31')
  })
  it('moves across years', () => {
    expect(shiftMonth('2026-12', 1)).toBe('2027-01')
    expect(shiftMonth('2027-01', -1)).toBe('2026-12')
  })
})
