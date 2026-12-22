import { describe, expect, test } from 'vitest'
import { consistency } from './achievement'
import { evaluateSuggestion } from './overload'
import { normalizeSchedule, restDates, sameSchedule, scheduleLabel, scheduleOn } from './schedule'
import { dailyTally, rowsForDate, weekProgress } from './sheet'
import { longestStreak, streak } from './streak'

// 2026-12-14 is a Monday
const act = (id, schedule, over = {}) => ({
  id, type: 'boolean', createdOn: '2026-11-02', completedOn: null, removedOn: null, targetHistory: [], currentTarget: null,
  schedules: schedule ? [{ ...schedule, from: '2026-11-02' }] : [], ...over,
})
const done = (id, dates, value = null) => new Map(dates.map((d) => [d, { actionId: id, date: d, value, done: value == null ? true : null }]))
const MON = { kind: 'days', days: [0] }
const MWF = { kind: 'days', days: [0, 2, 4] }
const X3 = { kind: 'weekly', times: 3 }

describe('labels and normalising', () => {
  test('labels', () => {
    expect([null, MON, MWF, X3].map(scheduleLabel)).toEqual(['Tiap hari', 'Tiap Senin', 'Sen, Rab, Jum', '3x seminggu'])
  })
  test('seven days and 7x are daily', () => {
    expect(normalizeSchedule({ kind: 'days', days: [6, 5, 4, 3, 2, 1, 0] })).toEqual({ kind: 'daily' })
    expect(normalizeSchedule({ kind: 'weekly', times: 7 })).toEqual({ kind: 'daily' })
    expect(sameSchedule({ kind: 'days', days: [4, 0] }, { kind: 'days', days: [0, 4], from: 'x' })).toBe(true)
  })
  test('history: each date uses the schedule of its time, older dates the first one', () => {
    const a = act('a', null, { schedules: [{ kind: 'daily', from: '2026-12-01' }, { ...X3, from: '2026-12-14' }] })
    expect(scheduleOn(a, '2026-11-01').kind).toBe('daily')
    expect(scheduleOn(a, '2026-12-13').kind).toBe('daily')
    expect(scheduleOn(a, '2026-12-14').kind).toBe('weekly')
  })
})

describe('consistency', () => {
  const week = (today) => ({ from: '2026-12-08', to: today, today })
  test('a Monday action done on Monday is 100%, not 1 of 7', () => {
    expect(consistency(act('a', MON), done('a', ['2026-12-07']), week('2026-12-13'))).toBe(1)
  })
  test('a Monday action still has last week to show on a Monday not yet logged', () => {
    expect(consistency(act('a', MON), done('a', ['2026-12-07']), week('2026-12-14'))).toBe(1)
  })
  test('3x a week: three done in a full week is 100%, a fourth adds nothing', () => {
    const o = { from: '2026-12-07', to: '2026-12-13', today: '2026-12-13' }
    expect(consistency(act('a', X3), done('a', ['2026-12-07', '2026-12-09', '2026-12-12']), o)).toBe(1)
    expect(consistency(act('a', X3), done('a', ['2026-12-07', '2026-12-09', '2026-12-11', '2026-12-12']), o)).toBe(1)
  })
  test('3x a week: one of three in a finished week is a third', () => {
    const o = { from: '2026-12-07', to: '2026-12-13', today: '2026-12-20' }
    expect(consistency(act('a', X3), done('a', ['2026-12-07']), o)).toBeCloseTo(1 / 3)
  })
  test('3x a week: the running week only counts misses that can no longer be made up', () => {
    const at = (today, dates) => consistency(act('a', X3), done('a', dates), { from: '2026-12-14', to: today, today })
    expect(at('2026-12-15', [])).toBeNull() // plenty of days left
    expect(at('2026-12-15', ['2026-12-14'])).toBe(1)
    expect(at('2026-12-19', ['2026-12-14'])).toBe(1) // Sat + Sun still open
    expect(at('2026-12-20', ['2026-12-14'])).toBeCloseTo(1 / 2) // one is lost for good
  })
  test('created on a Saturday: that week asks for at most two', () => {
    const a = act('a', X3, { createdOn: '2026-12-12' })
    expect(consistency(a, done('a', ['2026-12-12', '2026-12-13']), { from: '2026-12-07', to: '2026-12-13', today: '2026-12-20' })).toBe(1)
  })
})

describe('daily sheet', () => {
  const tree = { aspects: [{ id: 'x', position: 0, title: 'X', removedActions: [], actions: [act('daily'), act('mon', MON), act('gym', X3), ...Array(5).fill(null)] }] }
  test('fixed-day actions only show on their days', () => {
    expect(rowsForDate(tree, '2026-12-14')[0].actions.map((a) => a.id)).toEqual(['daily', 'mon', 'gym'])
    expect(rowsForDate(tree, '2026-12-15')[0].actions.map((a) => a.id)).toEqual(['daily', 'gym'])
  })
  test('an open "3x a week" never keeps the sheet from being full, and counts once done', () => {
    const logs = new Map([['daily', done('daily', ['2026-12-15'])]])
    expect(dailyTally(tree, logs, '2026-12-15')).toEqual({ achieved: 1, total: 1 })
    logs.set('gym', done('gym', ['2026-12-15']))
    expect(dailyTally(tree, logs, '2026-12-15')).toEqual({ achieved: 2, total: 2 })
  })
  test('weekProgress counts from Monday', () => {
    const gym = tree.aspects[0].actions[2]
    expect(weekProgress(gym, done('gym', ['2026-12-13', '2026-12-14', '2026-12-16']), '2026-12-16')).toEqual({ done: 2, times: 3, met: false })
    expect(weekProgress(tree.aspects[0].actions[0], new Map(), '2026-12-16')).toBeNull()
  })
})

describe('streaks and rest days', () => {
  test('days with nothing scheduled do not break a streak', () => {
    const rest = restDates([act('a', MWF)], '2026-12-07', '2026-12-14')
    expect([...rest]).toEqual(['2026-12-08', '2026-12-10', '2026-12-12', '2026-12-13'])
    const active = new Set(['2026-12-07', '2026-12-09', '2026-12-11'])
    expect(streak(active, '2026-12-14', rest)).toBe(3)
    expect(longestStreak(active, '2026-12-07', '2026-12-14', rest)).toBe(3)
  })
  test('a missed scheduled day still breaks it', () => {
    const rest = restDates([act('a', MWF)], '2026-12-07', '2026-12-14')
    expect(streak(new Set(['2026-12-07', '2026-12-11']), '2026-12-14', rest)).toBe(1)
  })
  test('daily and weekly actions leave no rest days', () => {
    expect(restDates([act('a', MWF), act('b', X3)], '2026-12-07', '2026-12-14').size).toBe(0)
  })
})

describe('target suggestions follow the schedule', () => {
  const num = (s, over = {}) => act('a', s, { type: 'numeric', currentTarget: 10, targetHistory: [{ target: 10, effectiveFrom: '2026-11-02' }], ...over })
  const ctx = { today: '2026-12-14', lastTargetChangeOn: '2026-11-02', lastDismissedOn: null, hasPending: false }
  test('gym 3x a week, always there: go up, not down', () => {
    const l = done('a', ['2026-11-30', '2026-12-02', '2026-12-04', '2026-12-07', '2026-12-08', '2026-12-10'], 10)
    expect(evaluateSuggestion(num(X3), l, ctx)).toEqual({ kind: 'up', from: 10, to: 12 })
  })
  test('gym 3x a week, a whole week skipped: go down', () => {
    expect(evaluateSuggestion(num(X3), done('a', ['2026-11-30', '2026-12-02', '2026-12-04'], 10), ctx)).toMatchObject({ kind: 'down' })
  })
  test('Mon/Wed/Fri judged on those days only', () => {
    const l = done('a', ['2026-11-30', '2026-12-02', '2026-12-04', '2026-12-07', '2026-12-09'], 10)
    expect(evaluateSuggestion(num(MWF), l, ctx)).toMatchObject({ kind: 'up' })
  })
  test('a schedule changed this week waits for new data', () => {
    const a = num(null, { schedules: [{ kind: 'daily', from: '2026-11-02' }, { ...X3, from: '2026-12-14' }] })
    expect(evaluateSuggestion(a, new Map(), ctx)).toBeNull()
  })
})
