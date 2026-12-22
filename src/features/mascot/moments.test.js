import { describe, expect, it } from 'vitest'
import { MESSAGES, MOMENTS, biggest, diffMoments, fill, pickMessage, snapshot } from './moments'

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

describe('messages', () => {
  it('never repeats the last line', () => {
    const last = MESSAGES.action[0]
    for (let i = 0; i < 20; i++) expect(pickMessage('action', () => i / 20, last)).not.toBe(last)
  })
  it('has a line for every moment, short enough for the phone bar', () => {
    for (const kind of Object.keys(MOMENTS)) expect(MESSAGES[kind].length).toBeGreaterThanOrEqual(3)
    for (const line of Object.values(MESSAGES).flat()) expect(line.length).toBeLessThanOrEqual(48)
  })
  it('fills placeholders', () => {
    expect(fill('{n} hari, {aspect}', { n: 7, aspect: 'Kesehatan' })).toBe('7 hari, Kesehatan')
  })
})
