import { describe, expect, test } from 'vitest'
import { SETS, bestDayLine, cactusLines, calendarLines, dayLines, leafLines, offerLines, rotate } from './lines'

const period = { dayNo: 33, left: 57, filled: 32, full: 6, end: '17 Februari', isToday: true, date: '22 Desember', achieved: 8, total: 13 }

describe('rotate', () => {
  test('starts at the first line and never repeats the last one', () => {
    expect(rotate(['a', 'b', 'c'], null)).toBe('a')
    expect(rotate(['a', 'b', 'c'], 'a')).toBe('b')
    expect(rotate(['a', 'b', 'c'], 'c')).toBe('a')
  })
  test('starts over when the last line belongs to another set', () => {
    expect(rotate(['a', 'b'], 'x')).toBe('a')
  })
})

describe('the calendar', () => {
  test('knows the day number and what is left', () => {
    expect(calendarLines(period)[0]).toBe('Hari ke-33. Sisa 57 hari.')
  })
  test('does not bring up that no sheet is full yet, or that nothing was filled in', () => {
    const lines = calendarLines({ ...period, full: 0, filled: 0 }).join(' ')
    expect(lines).not.toMatch(/\b0\b/)
  })
  test('says it when the last day is near, today or tomorrow', () => {
    expect(calendarLines({ ...period, left: 1 })[0]).toBe('Besok hari terakhir.')
    expect(calendarLines({ ...period, left: 0 })[0]).toBe('Hari terakhir. Sudah sejauh ini.')
  })
  test('talks about the open sheet when that is an older one', () => {
    expect(calendarLines({ ...period, isToday: false, dayNo: 20, date: '9 Desember' })[0]).toBe('Hari ke-20. 8 aksi tercapai.')
    expect(calendarLines({ ...period, isToday: false, achieved: 0, date: '9 Desember' }).join(' ')).not.toMatch(/\b0\b/)
  })
})

describe('the young leaf', () => {
  const facts = { days: 33, last7: 1, last30: 0.93, change: { from: 10, to: 20, pct: 1 }, unit: 'halaman', bestDay: 1 }
  test('only claims what the numbers show', () => {
    expect(leafLines(facts)).toEqual([
      'Paling rajin hari Selasa.', '7 hari terakhir tercapai semua.', 'Naik dari 10 ke 20 halaman sejak awal.', '30 hari terakhir tercapai 93%.',
    ])
    const weak = leafLines({ ...facts, last7: 0.4, last30: 0.2, change: null, bestDay: null })
    expect(weak.length).toBeGreaterThan(0)
    expect(weak.join(' ')).not.toMatch(/%|semua/)
  })
  test('is patient with a new action', () => {
    expect(leafLines({ ...facts, days: 3 })[0]).toBe('Baru 3 hari. Aku tunggu daun berikutnya.')
  })
  test('celebrates a reached day and stays quiet about an empty one', () => {
    expect(dayLines({ hit: true, actual: 24, target: 20 })).toBe(SETS.lebih)
    expect(dayLines({ hit: true, actual: 20, target: 20 })).toBe(SETS.pas)
    expect(dayLines({ hit: false, actual: 0, target: 20 })).toBeNull()
  })
  test('brings a suggestion up or down', () => {
    expect(offerLines({ kind: 'up', from: '20', to: '25' })[0]).toBe('Kamu konsisten. Naik sedikit?')
    expect(offerLines({ kind: 'down', from: '20', to: '15' }).join(' ')).not.toMatch(/naik/i)
  })
  test('names every weekday', () => {
    expect(bestDayLine(0)).toBe('Paling rajin hari Senin.')
    expect(bestDayLine(6)).toBe('Paling rajin hari Minggu.')
  })
})

describe('the cactus', () => {
  test('mentions tomorrow only when there is something tomorrow', () => {
    expect(cactusLines('libur', { tomorrow: 5 })).toContain('Besok ada 5 aksi. Sekarang santai.')
    expect(cactusLines('libur', { tomorrow: 0 }).join(' ')).not.toMatch(/Besok/)
  })
  test('does not blame the connection when that is fine', () => {
    expect(cactusLines('putus', { online: true }).join(' ')).not.toMatch(/koneksi/i)
    expect(cactusLines('putus', { online: true }).length).toBeGreaterThan(1)
  })
})

test('every set has at least four short lines that never blame', () => {
  for (const [name, set] of Object.entries(SETS)) {
    expect(set.length, name).toBeGreaterThanOrEqual(4)
    for (const line of set) {
      expect(line.length, line).toBeLessThanOrEqual(60)
      expect(line).not.toMatch(/gagal kamu|malas|bolong|terlewat|lupa/i)
    }
  }
})
