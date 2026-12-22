import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useReducedMotion } from 'motion/react'
import { getMode } from '@/features/mascot/storage'
import { createCast } from './controller'
import { BODY, CHARACTERS } from './pose'

/* views in which everyone watches one element of the form, found by its data-watch */
const WATCH = { email: 'email', intip: 'email', pw: 'password', kirim: 'go', undang: 'message', sent: 'message' }

const narrow = () => window.matchMedia?.('(max-width: 899px)').matches ?? false

/** Ties the characters to the form: what they watch, how they react, when they blink. */
export function useCast({ view, emailLength, linkMode, formRef }) {
  const reduced = useReducedMotion()
  const [mode] = useState(getMode)
  const [calmed, setCalmed] = useState(false)
  const svgRef = useRef(null)
  const pointer = useRef(null)
  const state = useRef({})
  const [cast] = useState(createCast)

  const aim = useCallback(() => {
    const svg = svgRef.current
    if (!svg) return
    const box = svg.getBoundingClientRect()
    const scale = Math.min(box.width / 720, box.height / 500)
    if (!scale) return
    const { view: v, emailLength: typed, linkMode: link } = state.current
    const name = v === 'salah' ? (link ? 'email' : 'password') : WATCH[v]
    const el = name && formRef.current?.querySelector(`[data-watch=${name}]`)
    let target = v === 'diam' ? pointer.current : null
    if (el) {
      const r = el.getBoundingClientRect()
      // the email is followed as it is typed; the password is always one fixed spot, so its length stays private
      const x = name === 'email' ? Math.min(r.width, 24 + typed * 9) : name === 'password' ? r.width * 0.3 : r.width / 2
      target = [r.left + x, r.top + r.height / 2]
    }
    const left = box.left + box.width / 2 - 360 * scale
    const gaze = {}
    for (const who of CHARACTERS) {
      if (target) {
        const dx = target[0] - (left + BODY[who].x * scale)
        const dy = target[1] - (box.bottom - (500 - BODY[who].y) * scale)
        const far = Math.hypot(dx, dy) || 1
        const pull = Math.min(1, far / (170 * scale))
        gaze[who] = { gx: (dx / far) * pull, gy: (dy / far) * pull }
      } else {
        // on a phone there is no pointer: rest the eyes on the form below
        gaze[who] = { gx: 0, gy: v === 'diam' && narrow() ? 0.35 : 0 }
      }
    }
    cast.aim(v, gaze)
  }, [cast, formRef])

  useLayoutEffect(() => {
    cast.setStrength(reduced || mode === 'off' ? 0 : mode === 'calm' ? 0.4 : 1)
  }, [cast, reduced, mode])

  useLayoutEffect(() => {
    cast.attach(svgRef.current)
    cast.enter()
    return () => cast.attach(null)
  }, [cast])

  useEffect(() => {
    state.current = { view, emailLength, linkMode }
    aim()
  }, [view, emailLength, linkMode, aim])

  useEffect(() => {
    if (view === 'sent') cast.react('yes')
    if (view !== 'salah') return
    cast.react('no')
    const timer = setTimeout(() => setCalmed(true), 420)
    return () => { clearTimeout(timer); setCalmed(false) }
  }, [view, cast])

  useEffect(() => {
    let frame = 0
    const later = () => { if (!frame) frame = requestAnimationFrame(() => { frame = 0; aim() }) }
    const move = (e) => { if (e.pointerType !== 'touch') { pointer.current = [e.clientX, e.clientY]; later() } }
    const leave = () => { pointer.current = null; later() }
    window.addEventListener('pointermove', move, { passive: true })
    window.addEventListener('resize', later)
    document.documentElement.addEventListener('pointerleave', leave)
    const blinks = {}
    const blink = (who) => {
      blinks[who] = setTimeout(() => { if (!document.hidden) cast.blink(who); blink(who) }, 2200 + Math.random() * 3800)
    }
    CHARACTERS.forEach(blink)
    return () => {
      cancelAnimationFrame(frame)
      Object.values(blinks).forEach(clearTimeout)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('resize', later)
      document.documentElement.removeEventListener('pointerleave', leave)
    }
  }, [cast, aim])

  return { svgRef, startled: view === 'salah' && !calmed }
}
