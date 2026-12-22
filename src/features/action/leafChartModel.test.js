import { describe, expect, it } from 'vitest'
import { chartTop, dayText, leafChart } from './leafChartModel'

const day = (target, actual, i = 0) => ({ date: `2026-12-${String(i + 1).padStart(2, '0')}`, target, actual, hit: actual >= target, off: false })
const box = { width: 400, height: 170, left: 62 }

describe('chartTop', () => {
  it('leaves room above the highest value', () => {
    expect(chartTop([day(45, 50)])).toBeGreaterThan(50)
  })
  it('keeps one huge day from flattening the rest', () => {
    expect(chartTop([day(45, 45), day(45, 900)])).toBeLessThan(100)
  })
  it('works before anything is logged or targeted', () => {
    expect(chartTop([day(null, null)])).toBeGreaterThan(0)
  })
})

describe('leafChart', () => {
  it('draws a leaf at target height exactly on the target line', () => {
    const c = leafChart([day(45, 45)], box)
    expect(box.height - c.days[0].scale * (box.height - 14)).toBeCloseTo(c.targetY)
  })
  it('steps the line where the target changed', () => {
    const c = leafChart([day(36, 40, 0), day(36, 40, 1), day(45, 45, 2)], box)
    expect(c.line.match(/L/g)).toHaveLength(3)
  })
  it('has no target line for yes/no actions', () => {
    const c = leafChart([{ ...day(null, 1), hit: true }], box)
    expect(c.line).toBe('')
    expect(c.targetY).toBeNull()
  })
  it('always dates the last day', () => {
    const c = leafChart(Array.from({ length: 14 }, (_, i) => day(1, 1, i)), box)
    expect(c.days.at(-1).tick).toBe(true)
  })
  it('makes room for a target that is only suggested, without moving the line', () => {
    const c = leafChart([day(20, 20)], { ...box, offer: 40 })
    expect(c.offerY).toBeGreaterThan(14)
    expect(c.offerY).toBeLessThan(c.targetY)
    expect(leafChart([day(20, 20)], box).offerY).toBeNull()
  })
})

describe('dayText', () => {
  it('reads a day out, without judging an empty one', () => {
    expect(dayText(day(20, 24, 11), 'halaman')).toBe('12 Des: 24 dari 20 halaman')
    expect(dayText({ ...day(20, null), off: true }, 'halaman')).toBe('1 Des: bukan jadwal')
    expect(dayText(day(20, null), 'halaman')).toBe('1 Des: nggak dicatat')
    expect(dayText({ ...day(null, 1), hit: true }, null)).toBe('1 Des: tercapai')
  })
})
