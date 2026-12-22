import { act, renderHook } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { useTrouble } from './useTrouble'

const q = (o) => ({ data: undefined, isError: false, fetchStatus: 'idle', errorUpdateCount: 0, ...o })
const online = () => act(() => { window.dispatchEvent(new Event('online')) })

describe('useTrouble', () => {
  it('is quiet during a normal first load', () => {
    const { result } = renderHook((p) => useTrouble(p), { initialProps: q({ fetchStatus: 'fetching' }) })
    expect(result.current).toBeNull()
  })
  it('stays until the data is there, and knows when the connection came back', () => {
    const { result, rerender } = renderHook((p) => useTrouble(p), { initialProps: q({ fetchStatus: 'paused' }) })
    expect(result.current).toBe('offline')
    online()
    rerender(q({ fetchStatus: 'fetching' }))
    expect(result.current).toBe('back')
    rerender(q({ data: [], fetchStatus: 'idle' }))
    expect(result.current).toBeNull()
  })
  it('calls a retry a retry, and goes back to offline when that fails', () => {
    const { result, rerender } = renderHook((p) => useTrouble(p), { initialProps: q({ isError: true, errorUpdateCount: 1 }) })
    rerender(q({ fetchStatus: 'fetching', errorUpdateCount: 1 }))
    expect(result.current).toBe('trying')
    rerender(q({ isError: true, errorUpdateCount: 2 }))
    expect(result.current).toBe('offline')
  })
  it('does not remember old trouble for the next sheet', () => {
    const { result, rerender } = renderHook((p) => useTrouble(p), { initialProps: q({ fetchStatus: 'paused' }) })
    rerender(q({ data: [] }))
    rerender(q({ fetchStatus: 'fetching' }))
    expect(result.current).toBeNull()
  })
})
