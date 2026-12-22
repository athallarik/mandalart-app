import { describe, expect, it } from 'vitest'
import { pokeLine, pokeLines, stateOf, statusLine } from './status'

const base = { aspects: [], openTitles: ['a', 'b', 'c', 'd'], isToday: true, readOnly: false }
const line = (achieved, total, more) => statusLine({ ...base, tally: { achieved, total }, ...more })

describe('stateOf', () => {
  it('follows the sheet from empty to full', () => {
    expect([[0, 0], [0, 10], [1, 10], [7, 10], [10, 10]].map(([achieved, total]) => stateOf({ achieved, total })))
      .toEqual(['rest', 'idle', 'going', 'almost', 'full'])
  })
})

describe('statusLine', () => {
  it('names the only action left', () => {
    expect(line(9, 10, { openTitles: ['Journaling'] })).toBe('Tinggal satu: Journaling.')
  })
  it('points at an aspect that is one step away', () => {
    expect(line(3, 10, { aspects: [{ title: 'Kuliah', achieved: 1, total: 2 }] })).toBe('Kuliah tinggal 1 lagi.')
  })
  it('does not say "see you tomorrow" about an older sheet', () => {
    expect(line(10, 10, { isToday: false })).toBe('Lembar ini penuh.')
  })
  it('says when a sheet is locked', () => {
    expect(line(2, 10, { readOnly: true })).toBe('Sudah lewat 7 hari. Cuma bisa dilihat.')
  })
  it('sends someone without actions to the grid', () => {
    expect(line(0, 0, { hasActions: false })).toContain('Grid')
  })
})

it('pokeLine gives the streak and the closest aspect', () => {
  const aspects = [{ title: 'Skill', achieved: 0, total: 3 }, { title: 'Kuliah', achieved: 1, total: 2 }]
  expect(pokeLine({ tally: { achieved: 1, total: 5 }, aspects, streak: 12 })).toBe('Beruntun 12 hari. Kuliah tinggal 1 lagi.')
})

describe('pokeLines', () => {
  const p = { tally: { achieved: 8, total: 13 }, aspects: [{ title: 'Food', achieved: 1, total: 2 }], streak: 12 }
  it('opens with the streak and the aspect closest to done', () => {
    expect(pokeLines(p)[0]).toBe(pokeLine(p))
  })
  it('has four different answers for every state of the sheet', () => {
    for (const achieved of [0, 8, 13]) expect(new Set(pokeLines({ ...p, tally: { achieved, total: 13 } })).size).toBe(4)
  })
  it('never counts a streak of zero', () => {
    for (const achieved of [0, 8, 13]) expect(pokeLines({ ...p, streak: 0, tally: { achieved, total: 13 } }).join(' ')).not.toMatch(/Beruntun 0/)
  })
})
