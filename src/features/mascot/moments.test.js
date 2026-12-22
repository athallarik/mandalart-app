import { describe, expect, it } from 'vitest'
import { MESSAGES, biggest, crossedMilestone, diffMoments, fill, leavesFor, pickMessage, snapshot } from './moments'

const groups = [
  { id: 'g1', title: 'Kesehatan', actions: [{ id: 'a' }, { id: 'b' }] },
  { id: 'g2', title: 'Skill', actions: [{ id: 'c' }] },
]
const snap = (...ids) => snapshot(groups, (id) => ids.includes(id))

describe('snapshot', () => {
  it('counts done actions and full aspects', () => {
    const s = snap('a', 'b')
    expect(s.done.size).toBe(2)
    expect(s.total).toBe(3)
    expect([...s.fullAspects]).toEqual(['g1'])
  })
})

describe('optional (x times a week) actions', () => {
  const s = (...ids) => snapshot(groups, (id) => ids.includes(id), (id) => id === 'c')
  it('do not keep the sheet or their aspect from being full', () => {
    expect(s('a', 'b')).toMatchObject({ total: 2 })
    expect(biggest(diffMoments(s('a'), s('a', 'b'))).kind).toBe('sheet')
  })
  it('do not celebrate a full sheet twice', () => {
    expect(diffMoments(s('a', 'b'), s('a', 'b', 'c')).map((m) => m.kind)).not.toContain('sheet')
  })
})

describe('diffMoments', () => {
  it('reports a plain action when one more is achieved', () => {
    expect(diffMoments(snap(), snap('a')).map((m) => m.kind)).toEqual(['action'])
  })
  it('reports an aspect that just became full', () => {
    expect(diffMoments(snap('a'), snap('a', 'b'))).toContainEqual({ kind: 'aspect', aspectId: 'g1' })
  })
  it('reports the full sheet when the last action is achieved', () => {
    const kinds = diffMoments(snap('a', 'b'), snap('a', 'b', 'c')).map((m) => m.kind)
    expect(kinds).toContain('sheet')
    expect(biggest(diffMoments(snap('a', 'b'), snap('a', 'b', 'c'))).kind).toBe('sheet')
  })
  it('stays quiet when something is unticked', () => {
    expect(diffMoments(snap('a', 'b'), snap('a'))).toEqual([])
  })
  it('stays quiet when nothing changed', () => {
    expect(diffMoments(snap('a'), snap('a'))).toEqual([])
  })
})

describe('streak helpers', () => {
  it('finds the milestone just crossed', () => {
    expect(crossedMilestone(2, 3)).toBe(3)
    expect(crossedMilestone(6, 7)).toBe(7)
    expect(crossedMilestone(7, 8)).toBeNull()
    expect(crossedMilestone(5, 5)).toBeNull()
  })
  it('grows one leaf per milestone, between 1 and 4', () => {
    expect(leavesFor(0)).toBe(1)
    expect(leavesFor(3)).toBe(2)
    expect(leavesFor(7)).toBe(3)
    expect(leavesFor(14)).toBe(4)
    expect(leavesFor(100)).toBe(4)
  })
})

describe('messages', () => {
  it('never repeats the last line', () => {
    const last = MESSAGES.action[0]
    for (let i = 0; i < 20; i++) expect(pickMessage('action', () => i / 20, last)).not.toBe(last)
  })
  it('has at least five lines for every moment', () => {
    for (const pool of Object.values(MESSAGES)) expect(pool.length).toBeGreaterThanOrEqual(5)
  })
  it('fills placeholders', () => {
    expect(fill('{n} hari, {aspect}', { n: 7, aspect: 'Kesehatan' })).toBe('7 hari, Kesehatan')
  })
})
