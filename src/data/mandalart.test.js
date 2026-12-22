import { beforeEach, expect, it, vi } from 'vitest'

const calls = []
let error = null
const from = (table) => {
  const step = (name) => (...args) => { calls.push([table, name, ...args]); return { eq: step('eq'), then: (ok) => ok({ error }) } }
  return { update: step('update'), delete: step('delete') }
}
vi.mock('@/shared/lib/supabase', () => ({ default: { from } }))
const { removeAspect, updateGoal } = await import('./mandalart')

beforeEach(() => { calls.length = 0; error = null })

it('renames only the goal of one mandalart, trimmed', async () => {
  await updateGoal('m1', '  Lulus tepat waktu ')
  expect(calls).toEqual([['mandalarts', 'update', { goal: 'Lulus tepat waktu' }], ['mandalarts', 'eq', 'id', 'm1']])
})
it('removes exactly one aspect', async () => {
  await removeAspect('asp1')
  expect(calls).toEqual([['aspects', 'delete'], ['aspects', 'eq', 'id', 'asp1']])
})
it('passes a server error on', async () => {
  error = new Error('nope')
  await expect(removeAspect('asp1')).rejects.toThrow('nope')
  await expect(updateGoal('m1', 'x')).rejects.toThrow('nope')
})
