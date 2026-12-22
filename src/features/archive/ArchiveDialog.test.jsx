import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { beforeEach, expect, test, vi } from 'vitest'

const archive = vi.fn().mockResolvedValue()
vi.mock('@/data/hooks', () => ({ useArchiveMandalart: () => ({ mutateAsync: archive }) }))
const { ArchiveDialog } = await import('./ArchiveDialog')

const show = (props) => render(<MemoryRouter><ArchiveDialog tree={{ id: 'm1', goal: 'Lulus' }} onClose={vi.fn()} {...props} /></MemoryRouter>)
beforeEach(() => vi.clearAllMocks())

test('ending early says how many days are given up and that it cannot be undone', () => {
  show({ early: true, left: 332 })
  expect(screen.getByText(/masih 332 hari lagi/i)).toBeInTheDocument()
  expect(screen.getByText(/tidak bisa dibatalkan/i)).toBeInTheDocument()
})
test('ending early needs the word typed first', async () => {
  show({ early: true, left: 332 })
  const go = screen.getByRole('button', { name: 'Akhiri periode' })
  expect(go).toBeDisabled()
  fireEvent.change(screen.getByLabelText('Ketik AKHIRI untuk konfirmasi'), { target: { value: 'akhir' } })
  expect(go).toBeDisabled()
  fireEvent.change(screen.getByLabelText('Ketik AKHIRI untuk konfirmasi'), { target: { value: ' akhiri ' } })
  fireEvent.click(go)
  await waitFor(() => expect(archive).toHaveBeenCalledWith('m1'))
})
test('a period that is over is archived without that hurdle', async () => {
  show({})
  expect(screen.queryByLabelText(/Ketik/)).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: 'Arsipkan' }))
  await waitFor(() => expect(archive).toHaveBeenCalledWith('m1'))
})
