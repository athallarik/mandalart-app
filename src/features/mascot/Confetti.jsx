import { useEffect, useRef } from 'react'

const COLOR = ['var(--done)', 'var(--sun)', 'var(--kon)', 'var(--level-3)']
const PIECES = Array.from({ length: 28 }, (_, i) => i)
/** A fixed spread instead of Math.random, so the shower always covers the whole width. */
const spread = (i, step) => ((i * step) % 100) / 100

/** Paper bits and leaves for a full sheet. Never blocks a tap; any tap clears it. */
export function Confetti({ onDone }) {
  const box = useRef(null)
  const done = useRef(onDone)
  useEffect(() => { done.current = onDone }, [onDone])

  useEffect(() => {
    const { innerWidth: w, innerHeight: h } = window
    const runs = [...box.current.children].map((el, i) => {
      const x = spread(i, 47) * w
      const drift = (spread(i, 31) - 0.5) * 120
      return el.animate?.([
        { transform: `translate(${x}px, -24px) rotate(0deg)`, opacity: 1 },
        { opacity: 1, offset: 0.75 },
        { transform: `translate(${x + drift}px, ${h * (0.72 + spread(i, 13) * 0.25)}px) rotate(${360 + i * 40}deg)`, opacity: 0 },
      ], { duration: 1500 + spread(i, 29) * 700, delay: (i % 7) * 40, easing: 'cubic-bezier(.2,.6,.5,1)', fill: 'both' })
    }).filter(Boolean)
    const end = () => done.current()
    const timer = setTimeout(end, 2500)
    window.addEventListener('pointerdown', end, { once: true, capture: true })
    return () => {
      clearTimeout(timer)
      window.removeEventListener('pointerdown', end, { capture: true })
      runs.forEach((r) => r.cancel())
    }
  }, [])

  return (
    <div ref={box} className="pointer-events-none fixed inset-0 z-50 overflow-hidden" aria-hidden>
      {PIECES.map((i) => (
        <i key={i} className="absolute left-0 top-0 h-3 w-2 opacity-0" style={{ background: COLOR[i % 4], borderRadius: i % 3 ? 1 : '8px 0' }} />
      ))}
    </div>
  )
}
