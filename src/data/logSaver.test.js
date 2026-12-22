import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { createLogSaver } from './logSaver'

beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

test('debounces per action+day and sends the merged last patch once', async () => {
  const upsert = vi.fn().mockResolvedValue()
  const s = createLogSaver({ upsert, delay: 400 })
  s.schedule('a', '2026-12-14', { value: 5 })
  s.schedule('a', '2026-12-14', { value: 8 })
  s.schedule('a', '2026-12-14', { done: true })
  await vi.advanceTimersByTimeAsync(400)
  expect(upsert).toHaveBeenCalledTimes(1)
  expect(upsert).toHaveBeenCalledWith('a', '2026-12-14', { value: 8, done: true })
})

test('flush sends pending writes immediately (leaving the page must not lose them)', async () => {
  const upsert = vi.fn().mockResolvedValue()
  const s = createLogSaver({ upsert, delay: 400 })
  s.schedule('a', '2026-12-14', { value: 12 })
  s.schedule('b', '2026-12-14', { done: true })
  await s.flush()
  expect(upsert).toHaveBeenCalledTimes(2)
  await vi.advanceTimersByTimeAsync(1000)
  expect(upsert).toHaveBeenCalledTimes(2)
})

test('reports saved and failed writes', async () => {
  const onSaved = vi.fn()
  const onError = vi.fn()
  const upsert = vi.fn().mockResolvedValueOnce().mockRejectedValueOnce(new Error('offline'))
  const s = createLogSaver({ upsert, delay: 10, onSaved, onError })
  s.schedule('a', 'd', { value: 1 })
  s.schedule('b', 'd', { value: 2 })
  await s.flush()
  expect(onSaved).toHaveBeenCalledTimes(1)
  expect(onError).toHaveBeenCalledTimes(1)
})

test('hasPending tells whether writes are waiting', () => {
  const s = createLogSaver({ upsert: vi.fn().mockResolvedValue(), delay: 400 })
  expect(s.hasPending()).toBe(false)
  s.schedule('a', 'd', { value: 1 })
  expect(s.hasPending()).toBe(true)
  expect(s.hasPending('a', 'd')).toBe(true)
  expect(s.hasPending('a', 'e')).toBe(false)
})
