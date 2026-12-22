import { beforeEach, expect, it, vi } from 'vitest'

const getUser = vi.fn()
vi.mock('@/shared/lib/supabase', () => ({ default: { auth: { getUser } } }))
const { fetchProfile } = await import('./profile')

beforeEach(() => vi.clearAllMocks())

it('reports a lost connection instead of pretending there is no account', async () => {
  // otherwise opening the app offline looks like a new user and starts the wizard
  getUser.mockResolvedValue({ data: { user: null }, error: Object.assign(new Error('Failed to fetch'), { name: 'AuthRetryableFetchError' }) })
  await expect(fetchProfile()).rejects.toThrow('Failed to fetch')
})
it('has no profile when signed out', async () => {
  getUser.mockResolvedValue({ data: { user: null }, error: Object.assign(new Error('Auth session missing!'), { name: 'AuthSessionMissingError' }) })
  await expect(fetchProfile()).resolves.toBeNull()
})
