import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { MascotProvider } from '@/features/mascot/MascotProvider'
import { Character } from './Character'

const show = (ui) => render(ui, { wrapper: MascotProvider })
const face = () => document.querySelector('[data-face]').dataset
const wait = (ms) => act(() => { vi.advanceTimersByTime(ms) })

beforeEach(() => { vi.useFakeTimers({ shouldAdvanceTime: false }) })
afterEach(() => { vi.useRealTimers(); localStorage.clear() })

describe('Character', () => {
  test('is only a picture when it has nothing to say', () => {
    show(<Character who="daun" />)
    expect(screen.queryByRole('button')).toBeNull()
  })
  test('is a real button that answers a tap or the keyboard', () => {
    const onPoke = vi.fn()
    show(<Character who="kak" label="Kaktus" onPoke={onPoke} />)
    fireEvent.click(screen.getByRole('button', { name: 'Kaktus' }))
    expect(onPoke).toHaveBeenCalledTimes(1)
  })
  test('holding shows its own face and does not count as a tap', () => {
    const onPoke = vi.fn()
    show(<Character who="tun" size="pot" face="senyum" label="Tunas" onPoke={onPoke} />)
    const pot = screen.getByRole('button')
    fireEvent.pointerDown(pot)
    wait(300)
    expect(face().shut).toBe('true')
    act(() => { window.dispatchEvent(new Event('pointerup')) })
    fireEvent.click(pot)
    expect(face().shut).toBeUndefined()
    expect(onPoke).not.toHaveBeenCalled()
    wait(100)
    fireEvent.click(pot)
    expect(onPoke).toHaveBeenCalledTimes(1)
  })
  test('the cactus is ticklish when tapped four times quickly', () => {
    const onPoke = vi.fn()
    const onTickle = vi.fn()
    show(<Character who="kak" label="Kaktus" onPoke={onPoke} onTickle={onTickle} />)
    for (let i = 0; i < 4; i++) fireEvent.click(screen.getByRole('button'))
    expect(onPoke).toHaveBeenCalledTimes(3)
    expect(onTickle).toHaveBeenCalledTimes(1)
    expect(face().face).toBe('senang')
    wait(1600)
    expect(face().face).toBe('senyum')
  })
  test('the calendar ends up on the new date, forward and back, also when hurried', () => {
    const page = () => document.querySelector('[data-p=page]').textContent
    const { rerender } = show(<Character who="kal" date="2026-12-22" />)
    expect(page()).toBe('22')
    rerender(<Character who="kal" date="2026-12-21" />)
    wait(60)
    rerender(<Character who="kal" date="2026-12-20" />)
    wait(60)
    rerender(<Character who="kal" date="2026-12-22" />)
    wait(600)
    expect(page()).toBe('22')
    expect(document.querySelector('svg').textContent).toContain('Selasa')
  })
})
