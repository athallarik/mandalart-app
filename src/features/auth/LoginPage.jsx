import { useRef, useState } from 'react'
import { Navigate } from 'react-router'
import { Eye, EyeOff } from 'lucide-react'
import supabase from '@/shared/lib/supabase'
import { useSession } from '@/shared/lib/session'
import { Mark } from '@/shared/ui/Mark'
import { InviteOnlyNotice } from './InviteOnlyNotice'
import { Cast } from './cast/Cast'
import { viewOf } from './cast/pose'
import { useCast } from './cast/useCast'
import { describeLoginError } from './loginErrors'
import './login.css'

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-[18px]" aria-hidden>
      <path fill="#4285F4" d="M22.6 12.2c0-.8-.1-1.5-.2-2.2H12v4.2h5.9a5 5 0 0 1-2.2 3.3v2.7h3.6c2.1-1.9 3.3-4.8 3.3-8z" />
      <path fill="#34A853" d="M12 23c3 0 5.5-1 7.3-2.7l-3.6-2.8c-1 .7-2.2 1.1-3.7 1.1-2.9 0-5.3-1.9-6.2-4.5H2.1v2.8A11 11 0 0 0 12 23z" />
      <path fill="#FBBC05" d="M5.8 14.1a6.6 6.6 0 0 1 0-4.2V7.1H2.1a11 11 0 0 0 0 9.8z" />
      <path fill="#EA4335" d="M12 5.4c1.6 0 3.1.6 4.2 1.7l3.2-3.2A11 11 0 0 0 2.1 7.1l3.7 2.8C6.7 7.3 9.1 5.4 12 5.4z" />
    </svg>
  )
}

const MODES = [{ value: 'password', label: 'Password' }, { value: 'link', label: 'Tautan email' }]

/* pressing a button must not take focus from the field, or the phone keyboard closes under the finger */
const keepFocus = (e) => e.preventDefault()

export default function LoginPage() {
  const { session } = useSession()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [mode, setMode] = useState('password')
  const [show, setShow] = useState(false)
  const [focus, setFocus] = useState(null)
  const [status, setStatus] = useState(() => {
    // OAuth errors (e.g. an uninvited Google account) come back in the URL
    const params = new URLSearchParams(window.location.hash.slice(1) || window.location.search)
    const desc = params.get('error_description')
    return desc ? describeLoginError({ message: desc }) : { kind: 'idle' }
  })
  const formRef = useRef(null)
  const linkMode = mode === 'link'
  const view = viewOf({ status: status.kind, email, password, show: show && !linkMode, focus })
  const { svgRef, startled } = useCast({ view, emailLength: email.length, linkMode, formRef })

  if (session) return <Navigate to="/" replace />

  const sending = status.kind === 'sending'
  const failed = status.kind === 'error'

  /* typing again withdraws the last answer */
  const edit = (set) => (e) => {
    set(e.target.value)
    if (!sending) setStatus({ kind: 'idle' })
  }

  /* a field that is removed while focused never reports blur, so its focus is dropped here */
  function pickMode(next) {
    setMode(next)
    setShow(false)
    setFocus((f) => (f === 'password' ? null : f))
    if (!sending) setStatus({ kind: 'idle' })
  }

  async function signInPassword() {
    if (!password) return setStatus({ kind: 'error', message: 'Isi password dulu.' })
    setStatus({ kind: 'sending' })
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
    if (error) console.error(error)
    setStatus(error ? describeLoginError(error) : { kind: 'idle' })
  }

  async function submit(e) {
    e.preventDefault()
    if (sending) return
    if (!email.trim()) return setStatus({ kind: 'error', message: 'Isi email dulu.' })
    if (!linkMode) return signInPassword()
    setStatus({ kind: 'sending' })
    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: { shouldCreateUser: false, emailRedirectTo: window.location.origin },
    })
    if (error) console.error(error)
    else setFocus(null)
    setStatus(error ? describeLoginError(error) : { kind: 'sent' })
  }

  async function google() {
    const { error } = await supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: window.location.origin } })
    if (error) setStatus(describeLoginError(error))
  }

  const field = (name) => ({
    onFocus: () => setFocus(name),
    onBlur: () => setFocus(null),
    'aria-describedby': 'login-error',
    'aria-invalid': failed,
  })

  return (
    <main className="login" data-typing={focus ? '' : undefined}>
      <div className="login-left">
        <div className="login-stage">
          <div className="login-brand"><Mark size={30} /><span>Mandalart</span></div>
          <Cast view={view} startled={startled} svgRef={svgRef} />
        </div>
        <div className="login-band"><p>Satu tujuan, delapan arah, enam puluh empat langkah.</p></div>
      </div>

      <section className="login-panel" aria-label="Masuk" ref={formRef}>
        <div className="login-column">
          {status.kind === 'sent' ? (
            <div className="login-sent" role="status" data-watch="message">
              <h1>Cek email kamu</h1>
              <p>Tautan masuk sudah dikirim ke <b>{email}</b>. Buka dari perangkat ini.</p>
              <button type="button" className="login-link" onClick={() => setStatus({ kind: 'idle' })}>Pakai email lain</button>
            </div>
          ) : (
            <>
              <header className="login-head">
                <h1>Masuk</h1>
                <p>Lanjutkan lembar hari ini.</p>
              </header>
              <form onSubmit={submit} noValidate>
                <div className="login-tabs" role="radiogroup" aria-label="Cara masuk">
                  {MODES.map((m) => (
                    <button key={m.value} type="button" role="radio" aria-checked={mode === m.value}
                      onPointerDown={keepFocus} onMouseDown={keepFocus} onClick={() => pickMode(m.value)}>
                      {m.label}
                    </button>
                  ))}
                </div>
                <div className="login-field" data-bad={failed || undefined}>
                  <label htmlFor="login-email">Email</label>
                  <div className="login-line">
                    <input id="login-email" data-watch="email" type="email" inputMode="email" autoComplete="email" autoCapitalize="none"
                      spellCheck={false} placeholder="nama@email.com" value={email} onChange={edit(setEmail)} {...field('email')} />
                  </div>
                </div>
                {!linkMode && (
                  <div className="login-field" data-bad={failed || undefined}>
                    <label htmlFor="login-password">Password</label>
                    <div className="login-line">
                      <input id="login-password" data-watch="password" type={show ? 'text' : 'password'} autoComplete="current-password"
                        autoCapitalize="none" spellCheck={false} enterKeyHint="go" value={password} onChange={edit(setPassword)} {...field('password')} />
                      <button type="button" className="login-eye" onPointerDown={keepFocus} onMouseDown={keepFocus}
                        onClick={() => setShow((v) => !v)} aria-label={show ? 'Sembunyikan password' : 'Tampilkan password'}>
                        {show ? <Eye size={22} aria-hidden /> : <EyeOff size={22} aria-hidden />}
                      </button>
                    </div>
                  </div>
                )}
                <p id="login-error" className="login-error" role="alert">{failed ? status.message : null}</p>
                {status.kind === 'invite-only' && <InviteOnlyNotice email={email} />}
                <button type="submit" className="login-go pressable" data-watch="go" aria-busy={sending}
                  onPointerDown={keepFocus} onMouseDown={keepFocus}>
                  {sending ? 'Sebentar...' : linkMode ? 'Kirim tautan masuk' : 'Masuk'}
                </button>
                <div className="login-more">
                  <button type="button" className="login-google pressable" onClick={google}><GoogleIcon />Masuk dengan Google</button>
                  <p>{linkMode ? 'Tautannya dikirim ke email dan sekali pakai.' : 'Lupa password? Pakai tautan email.'} Belum punya akses? Minta undangan ke pemilik.</p>
                </div>
              </form>
            </>
          )}
        </div>
      </section>
    </main>
  )
}
