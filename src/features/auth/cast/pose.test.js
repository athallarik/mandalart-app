import { describe, expect, test } from 'vitest'
import { CHARACTERS, faceOf, pose, viewOf } from './pose'

const form = { status: 'idle', email: '', password: '', show: false, focus: null }

describe('viewOf', () => {
  test('follows the field that has focus', () => {
    expect(viewOf(form)).toBe('diam')
    expect(viewOf({ ...form, focus: 'email' })).toBe('email')
    expect(viewOf({ ...form, focus: 'email', email: 'a@b.co' })).toBe('intip')
    expect(viewOf({ ...form, focus: 'password' })).toBe('pw')
  })
  test('a shown password makes everyone look away, but only when there is something to see', () => {
    expect(viewOf({ ...form, show: true, password: 'x' })).toBe('lihat')
    expect(viewOf({ ...form, show: true })).toBe('diam')
  })
  test('the result of a submit wins over the fields', () => {
    const typing = { ...form, focus: 'password', password: 'x', show: true }
    expect(viewOf({ ...typing, status: 'sending' })).toBe('kirim')
    expect(viewOf({ ...typing, status: 'error' })).toBe('salah')
    expect(viewOf({ ...typing, status: 'invite-only' })).toBe('undang')
    expect(viewOf({ ...typing, status: 'sent' })).toBe('sent')
  })
})

describe('pose', () => {
  const gaze = Object.fromEntries(CHARACTERS.map((k) => [k, { gx: 0.5, gy: 0.2 }]))
  test('looking away turns every face to the left, whatever it was watching', () => {
    const p = pose('lihat', gaze)
    for (const k of CHARACTERS) expect(p[k].gx).toBeLessThan(0)
  })
  test('the young leaf leans out of the way while the calendar peeks at the email', () => {
    const p = pose('intip', gaze)
    expect(p.kal.bend).toBeGreaterThan(30)
    expect(p.daun.gx).toBeLessThan(0)
  })
  test('calm mode moves the body less but keeps the same gaze', () => {
    const full = pose('pw', gaze)
    const calm = pose('pw', gaze, 0.4)
    expect(calm.kal.lean).toBeCloseTo(full.kal.lean * 0.4)
    expect(calm.kal.gx).toBe(full.kal.gx)
  })
  test('each view has a face', () => {
    expect(faceOf('pw', 'kal')).toBe('penasaran')
    expect(faceOf('intip', 'kal')).toBe('senyum')
    expect(faceOf('intip', 'daun')).toBe('penasaran')
    expect(faceOf('salah', 'tun')).toBe('bingung')
    expect(faceOf('salah', 'tun', true)).toBe('kaget')
    expect(faceOf('sent', 'kak')).toBe('senang')
  })
})
