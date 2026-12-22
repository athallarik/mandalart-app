import { act, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { beforeEach, describe, expect, test, vi } from 'vitest'

const auth = { signInWithPassword: vi.fn(), signInWithOtp: vi.fn(), signInWithOAuth: vi.fn() }
vi.mock('@/shared/lib/supabase', () => ({ default: { auth } }))
vi.mock('@/shared/lib/session', () => ({ useSession: () => ({ session: null }) }))
const { default: LoginPage } = await import('./LoginPage')

const show = () => render(<MemoryRouter><LoginPage /></MemoryRouter>)
const email = () => screen.getByLabelText('Email')
const password = () => screen.getByLabelText('Password')
const type = (el, value) => fireEvent.change(el, { target: { value } })
const submit = (name = 'Masuk') => fireEvent.click(screen.getByRole('button', { name }))

beforeEach(() => {
  vi.clearAllMocks()
  vi.spyOn(console, 'error').mockImplementation(() => {})
  auth.signInWithPassword.mockResolvedValue({ error: null })
  auth.signInWithOtp.mockResolvedValue({ error: null })
  auth.signInWithOAuth.mockResolvedValue({ error: null })
})

describe('LoginPage', () => {
  test('the eye shows and hides the password without taking focus', () => {
    show()
    password().focus()
    type(password(), 'rahasia')
    expect(password()).toHaveAttribute('type', 'password')
    const eye = screen.getByRole('button', { name: 'Tampilkan password' })
    expect(fireEvent.mouseDown(eye)).toBe(false)
    fireEvent.click(eye)
    expect(password()).toHaveAttribute('type', 'text')
    expect(document.activeElement).toBe(password())
    fireEvent.click(screen.getByRole('button', { name: 'Sembunyikan password' }))
    expect(password()).toHaveAttribute('type', 'password')
  })

  test('asks for the missing field before calling the server', () => {
    show()
    submit()
    expect(screen.getByRole('alert')).toHaveTextContent('Isi email dulu.')
    type(email(), 'a@b.co')
    expect(screen.getByRole('alert')).toBeEmptyDOMElement()
    submit()
    expect(screen.getByRole('alert')).toHaveTextContent('Isi password dulu.')
    expect(auth.signInWithPassword).not.toHaveBeenCalled()
  })

  test('signs in with the trimmed email, and marks both fields when it is refused', async () => {
    auth.signInWithPassword.mockResolvedValue({ error: { code: 'invalid_credentials' } })
    show()
    type(email(), ' a@b.co ')
    type(password(), 'salah')
    submit()
    expect(await screen.findByText('Email atau password salah.')).toBeInTheDocument()
    expect(auth.signInWithPassword).toHaveBeenCalledWith({ email: 'a@b.co', password: 'salah' })
    expect(email()).toHaveAttribute('aria-invalid', 'true')
    expect(password()).toHaveAttribute('aria-invalid', 'true')
  })

  test('does not send twice while waiting', () => {
    auth.signInWithPassword.mockReturnValue(new Promise(() => {}))
    show()
    type(email(), 'a@b.co')
    type(password(), 'x')
    submit()
    fireEvent.submit(email().closest('form'))
    expect(auth.signInWithPassword).toHaveBeenCalledTimes(1)
    expect(screen.getByRole('button', { name: 'Sebentar...' })).toHaveAttribute('aria-busy', 'true')
  })

  test('the email link never creates accounts and confirms where it went', async () => {
    show()
    fireEvent.click(screen.getByRole('radio', { name: 'Tautan email' }))
    expect(screen.queryByLabelText('Password')).toBeNull()
    type(email(), 'a@b.co')
    submit('Kirim tautan masuk')
    expect(await screen.findByText('Cek email kamu')).toBeInTheDocument()
    expect(auth.signInWithOtp).toHaveBeenCalledWith({ email: 'a@b.co', options: { shouldCreateUser: false, emailRedirectTo: window.location.origin } })
    fireEvent.click(screen.getByRole('button', { name: 'Pakai email lain' }))
    expect(email()).toBeInTheDocument()
  })

  test('a field removed while focused does not stay "focused"', async () => {
    const { container } = show()
    const main = container.querySelector('main')
    act(() => password().focus())
    expect(main).toHaveAttribute('data-typing')
    fireEvent.click(screen.getByRole('radio', { name: 'Tautan email' }))
    expect(main).not.toHaveAttribute('data-typing')
    act(() => email().focus())
    type(email(), 'a@b.co')
    submit('Kirim tautan masuk')
    await screen.findByText('Cek email kamu')
    expect(main).not.toHaveAttribute('data-typing')
  })

  test('tells an uninvited email that the app is closed', async () => {
    auth.signInWithOtp.mockResolvedValue({ error: { message: 'Signups not allowed for otp' } })
    show()
    fireEvent.click(screen.getByRole('radio', { name: 'Tautan email' }))
    type(email(), 'tamu@b.co')
    submit('Kirim tautan masuk')
    expect(await screen.findByText('Web ini masih tertutup')).toBeInTheDocument()
  })

  test('Google sign-in is still there', () => {
    show()
    fireEvent.click(screen.getByRole('button', { name: 'Masuk dengan Google' }))
    expect(auth.signInWithOAuth).toHaveBeenCalledWith({ provider: 'google', options: { redirectTo: window.location.origin } })
  })
})
