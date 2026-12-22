import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { createStage, gazeTo } from './stage'

const box = { left: 100, top: 100, width: 60, height: 100, right: 160, bottom: 200 }
function drawing() {
  document.body.innerHTML = '<svg viewBox="0 0 60 100"><g data-p="body"><g data-p="face"><g data-p="lids"></g></g><g data-p="seg"></g><g data-p="flap"></g></g></svg>'
  const el = document.querySelector('svg')
  el.getBoundingClientRect = () => box
  return el
}
const moved = (el) => el.querySelector('[data-p=body]').style.transform
const run = (ms) => vi.advanceTimersByTime(ms)

beforeEach(() => { vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'requestAnimationFrame', 'cancelAnimationFrame', 'performance'] }) })
afterEach(() => { vi.useRealTimers(); document.body.innerHTML = '' })

describe('gazeTo', () => {
  const spec = { faceX: 0.5, faceY: 0.3 }
  test('looks towards a point, never further than the edge of the eye', () => {
    const far = gazeTo(box, spec, [1130, 130])
    expect(far.gx).toBeCloseTo(1)
    expect(far.gy).toBeCloseTo(0)
  })
  test('barely moves for something right in front of the face', () => {
    expect(Math.abs(gazeTo(box, spec, [133, 130]).gx)).toBeLessThan(0.1)
  })
  test('looks ahead when there is nothing to watch', () => {
    expect(gazeTo(box, spec, null)).toEqual({ gx: 0, gy: 0 })
  })
})

describe('the stage', () => {
  test('a tap moves the body and it comes to rest within 300 ms or so', () => {
    const stage = createStage()
    const el = drawing()
    const kal = stage.add(el, 'kal', 'large')
    kal.tap()
    run(60)
    expect(moved(el)).not.toMatch(/translateY\(-?0px\)/)
    run(600)
    expect(moved(el)).toMatch(/translateY\(-?0px\) rotate\(-?0deg\)/)
    expect(vi.getTimerCount()).toBe(0) // nothing keeps running
  })
  test('with motion off nothing moves, and a page turns at once', () => {
    const stage = createStage()
    stage.setStrength(0)
    const el = drawing()
    const kal = stage.add(el, 'kal', 'large')
    const done = vi.fn()
    kal.tap()
    kal.flip(true, done)
    run(40)
    expect(moved(el)).toMatch(/translateY\(-?0px\) rotate\(-?0deg\)/)
    expect(done).toHaveBeenCalledTimes(1)
  })
  test('turning another page finishes the one before, exactly once', () => {
    const stage = createStage()
    const kal = stage.add(drawing(), 'kal', 'large')
    const [first, second] = [vi.fn(), vi.fn()]
    kal.flip(true, first)
    run(50)
    kal.flip(false, second)
    expect(first).toHaveBeenCalledTimes(1)
    run(1000)
    expect(first).toHaveBeenCalledTimes(1)
    expect(second).toHaveBeenCalledTimes(1)
  })
  test('the young leaf bends with the finger and springs back when let go', () => {
    const stage = createStage()
    const el = drawing()
    const daun = stage.add(el, 'daun', 'large')
    const angle = () => Number(/-?[\d.]+/.exec(el.querySelector('[data-p=seg]').style.transform)?.[0] ?? 0)
    daun.hold(true, 0)
    daun.drag(40)
    run(400)
    expect(angle()).toBeGreaterThan(5)
    daun.hold(false)
    run(2500)
    expect(angle()).toBeCloseTo(0)
  })
  test('one that left the page is no longer moved', () => {
    const stage = createStage()
    const el = drawing()
    const tun = stage.add(el, 'tun', 'pot')
    tun.remove()
    stage.react('sheet')
    run(60)
    expect(moved(el)).toBe('')
  })
  test('a moment moves Tunas; on a page without him, whoever is there', () => {
    const stage = createStage()
    const el = drawing()
    stage.add(el, 'daun', 'large')
    stage.react('action')
    run(40)
    expect(moved(el)).not.toMatch(/translateY\(-?0px\)/)
  })
})
