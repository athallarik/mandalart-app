import { describe, expect, it, test } from 'vitest'
import { dependentLoading, troubleOf } from './queryState'

test('loading while the profile (which gates the query) is still pending', () => {
  expect(dependentLoading({ isPending: true }, { isLoading: false })).toBe(true)
})
test('loading while the query itself loads', () => {
  expect(dependentLoading({ isPending: false }, { isLoading: true })).toBe(true)
})
test('not loading once both settled', () => {
  expect(dependentLoading({ isPending: false }, { isLoading: false })).toBe(false)
})

const q = (o) => ({ data: undefined, isError: false, fetchStatus: 'idle', errorUpdateCount: 0, ...o })

describe('troubleOf', () => {
  it('is nothing while loading for the first time, or once there is data', () => {
    expect(troubleOf(q({ fetchStatus: 'fetching' }))).toBeNull()
    expect(troubleOf(q({ data: [], isError: true, errorUpdateCount: 3 }))).toBeNull()
  })
  it('is offline when the request waits for a connection or has failed', () => {
    expect(troubleOf(q({ fetchStatus: 'paused' }))).toBe('offline')
    expect(troubleOf(q({ isError: true, errorUpdateCount: 1 }))).toBe('offline')
  })
  it('keeps the message on screen while trying again', () => {
    // react-query drops isError during a refetch that has no data yet
    expect(troubleOf(q({ fetchStatus: 'fetching', errorUpdateCount: 1 }))).toBe('trying')
  })
})
