import { describe, expect, it } from 'vitest'
import { PUSH, advance, spring, strengthOf } from './physics'

const settle = (s) => { let ms = 0; while (advance(s, 1 / 60) && ms < 5000) ms += 1000 / 60; return ms }

describe('springs', () => {
  it('come back to rest', () => {
    const s = spring(520, 30)
    s.v = 270
    settle(s)
    expect(s).toMatchObject({ x: 0, v: 0 })
  })
  it('continue from where they are when pushed again', () => {
    const s = spring(520, 30)
    s.v = 270
    for (let i = 0; i < 3; i++) advance(s, 1 / 60)
    const before = s.x
    s.v += 270
    advance(s, 1 / 240)
    expect(before).toBeGreaterThan(0)
    expect(Math.abs(s.x - before)).toBeLessThan(3)
  })
})

describe('strength', () => {
  it('is full, about a third, or none', () => {
    expect(strengthOf('on', false)).toBe(1)
    expect(strengthOf('calm', false)).toBeCloseTo(0.35)
    expect(strengthOf('off', false)).toBe(0)
  })
  it('is none when the phone asks for less motion', () => {
    expect(strengthOf('on', true)).toBe(0)
  })
})

it('a full sheet jumps highest', () => {
  const hops = Object.entries(PUSH).sort((a, b) => b[1][0] - a[1][0])
  expect(hops[0][0]).toBe('sheet')
})
