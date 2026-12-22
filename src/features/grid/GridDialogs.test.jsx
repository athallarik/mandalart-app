import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, expect, test, vi } from 'vitest'

const save = vi.fn().mockResolvedValue()
const remove = vi.fn().mockResolvedValue()
const goal = vi.fn().mockResolvedValue()
vi.mock('@/data/hooks', () => ({
  useCreateAction: () => ({ mutateAsync: vi.fn() }),
  useSaveAspect: () => ({ mutateAsync: save }),
  useRemoveAspect: () => ({ mutateAsync: remove }),
  useUpdateGoal: () => ({ mutateAsync: goal }),
}))
const { AspectDialog, GoalDialog } = await import('./GridDialogs')

const aspect = { id: 'asp1', slot: 2, title: 'Kesehatan', actions: [{ action: {} }, { action: {} }, { action: null }] }
beforeEach(() => vi.clearAllMocks())

test('an aspect is only deleted after the warning that its history goes too', async () => {
  const onRemoved = vi.fn()
  render(<AspectDialog mandalartId="m1" slot={2} aspect={aspect} onClose={vi.fn()} onRemoved={onRemoved} />)
  fireEvent.click(screen.getByRole('button', { name: 'Hapus aspek' }))
  expect(remove).not.toHaveBeenCalled()
  expect(screen.getByText(/2 aksi.*hilang permanen/)).toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: 'Hapus permanen' }))
  await waitFor(() => expect(onRemoved).toHaveBeenCalled())
  expect(remove).toHaveBeenCalledWith('asp1')
})
test('cancelling the warning goes back to the name', () => {
  render(<AspectDialog mandalartId="m1" slot={2} aspect={aspect} onClose={vi.fn()} />)
  fireEvent.click(screen.getByRole('button', { name: 'Hapus aspek' }))
  fireEvent.click(screen.getByRole('button', { name: 'Batal' }))
  expect(screen.getByLabelText('Nama aspek')).toHaveValue('Kesehatan')
  expect(remove).not.toHaveBeenCalled()
})
test('a new aspect has nothing to delete', () => {
  render(<AspectDialog mandalartId="m1" slot={5} onClose={vi.fn()} />)
  expect(screen.queryByRole('button', { name: 'Hapus aspek' })).toBeNull()
})
test('the goal can be changed, but not emptied', async () => {
  const onClose = vi.fn()
  render(<GoalDialog tree={{ id: 'm1', goal: 'Lulus' }} onClose={onClose} />)
  const input = screen.getByLabelText('Tujuan utama')
  fireEvent.change(input, { target: { value: ' ' } })
  fireEvent.click(screen.getByRole('button', { name: 'Simpan' }))
  expect(goal).not.toHaveBeenCalled()
  fireEvent.change(input, { target: { value: 'Lulus IPK 3,9' } })
  fireEvent.click(screen.getByRole('button', { name: 'Simpan' }))
  await waitFor(() => expect(onClose).toHaveBeenCalled())
  expect(goal).toHaveBeenCalledWith({ id: 'm1', goal: 'Lulus IPK 3,9' })
})
