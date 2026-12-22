import { expect, test, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { NoteField } from './NoteField'

const base = { value: '', onChange: () => {}, onSave: () => {} }

test('no button while the note is empty and untouched', () => {
  render(<NoteField {...base} />)
  expect(screen.queryByRole('button')).toBeNull()
})

test('the button saves the text as it stands', () => {
  const onSave = vi.fn()
  render(<NoteField {...base} status="dirty" onSave={onSave} />)
  fireEvent.change(screen.getByLabelText('Catatan hari ini'), { target: { value: 'lancar' } })
  fireEvent.click(screen.getByRole('button', { name: 'Simpan' }))
  expect(onSave).toHaveBeenCalledWith('lancar')
})

test('a saved note says so and does nothing on tap', () => {
  const onSave = vi.fn()
  render(<NoteField {...base} value="lancar" status="saved" onSave={onSave} />)
  fireEvent.click(screen.getByRole('button', { name: 'Tersimpan' }))
  expect(onSave).not.toHaveBeenCalled()
})

test('a failed note offers a retry and says the text is safe', () => {
  render(<NoteField {...base} value="lancar" status="error" />)
  expect(screen.getByRole('button', { name: 'Coba lagi' })).toBeInTheDocument()
  expect(screen.getByRole('status')).toHaveTextContent('aman di perangkat ini')
})
