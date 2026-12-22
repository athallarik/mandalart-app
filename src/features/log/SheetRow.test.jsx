import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { beforeEach, expect, test, vi } from 'vitest'

vi.mock('@/data/hooks', () => ({ useUpdateAction: () => ({ mutateAsync: vi.fn() }) }))
vi.mock('@/features/mascot/mascotContext', () => ({ useMascot: () => ({ touch: vi.fn(), strength: () => 0 }) }))
const { SheetRow } = await import('./SheetRow')

const date = '2026-12-14'
const onLog = vi.fn()
const base = { id: 'a', title: 'Latihan soal', createdOn: '2026-12-01', completedOn: null }
const numeric = { ...base, type: 'numeric', unit: 'soal', currentTarget: 3, targetHistory: [{ target: 3, effectiveFrom: '2026-12-01' }] }
const show = (action, log) => render(<MemoryRouter><ul><SheetRow action={action} log={log} date={date} onLog={onLog} /></ul></MemoryRouter>)

beforeEach(() => vi.clearAllMocks())

test('tapping the name of a number action asks for the number instead of filling it', () => {
  show(numeric)
  fireEvent.click(screen.getByRole('button', { name: 'Isi angka Latihan soal' }))
  expect(onLog).not.toHaveBeenCalled()
  const input = screen.getByLabelText('Tercatat (soal)')
  fireEvent.change(input, { target: { value: '2' } })
  fireEvent.click(screen.getByRole('button', { name: 'Simpan' }))
  expect(onLog).toHaveBeenCalledWith('a', date, { value: 2 })
})

test('the leaf of a number action still jumps to the target, and only covers the leaf', () => {
  show(numeric)
  const leaf = screen.getByRole('button', { name: /^Latihan soal, 0 dari 3 soal/ })
  expect(leaf).toHaveAttribute('data-leaf')
  fireEvent.click(leaf)
  expect(onLog).toHaveBeenCalledWith('a', date, { value: 3 })
})

test('a yes/no action is ticked from anywhere on its row', () => {
  show({ ...base, type: 'boolean', targetHistory: [] })
  const row = screen.getByRole('button', { name: 'Latihan soal, Belum' })
  expect(row).not.toHaveAttribute('data-leaf')
  fireEvent.click(row)
  expect(onLog).toHaveBeenCalledWith('a', date, { done: true })
})
