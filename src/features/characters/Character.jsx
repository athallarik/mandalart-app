import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useMascot } from '@/features/mascot/mascotContext'
import { cn } from '@/shared/lib/cn'
import { dateParts } from '@/shared/lib/format'
import { SPECS } from './specs'
import { Cactus, Pot, SmallCalendar, WallCalendar, YoungLeaf } from './shapes'

const HOLD_MS = 260
const DRAG_PX = 5
const TICKLE = { taps: 4, within: 1400, laughs: 1500 }

/* what each one looks like while being held */
const HELD = { tun: { face: 'senyum', shut: true }, kal: { face: 'kaget' }, daun: { face: 'kaget' }, kak: { face: 'senang' } }

/**
 * One of the four: `tun` (today), `kal` (time), `daun` (growth), `kak` (rest and trouble).
 * With `onPoke` it is a button that answers; without, a picture.
 * - face: senyum, penasaran, senang, kaget, bingung or datar; `shut` closes the eyes
 * - pose: {lean, bend, tall, ahead}, held until it changes
 * - date (calendar): the page turns when it changes
 * - onTickle (cactus): four quick taps; onRelease: let go after holding
 */
export function Character({ who, size = 'large', face = 'senyum', shut = false, pose, date, paper, label, onPoke, onTickle, onRelease, className, style }) {
  const { stage } = useMascot()
  const svg = useRef(null)
  const actor = useRef(null)
  const press = useRef(null)
  const swallow = useRef(false)
  const taps = useRef([])
  const release = useRef(onRelease)
  const [held, setHeld] = useState(false)
  const [laughing, setLaughing] = useState(false)
  const { lean, bend, tall, ahead } = pose ?? {}
  const page = usePage(date, actor)

  useLayoutEffect(() => {
    if (!stage) return
    const a = stage.add(svg.current, who, size)
    actor.current = a
    return () => { a.remove(); actor.current = null }
  }, [stage, who, size])
  useEffect(() => { actor.current?.pose({ lean, bend, tall, ahead }) }, [stage, lean, bend, tall, ahead])
  useEffect(() => { release.current = onRelease })
  useEffect(() => {
    if (!laughing) return
    const timer = setTimeout(() => setLaughing(false), TICKLE.laughs)
    return () => clearTimeout(timer)
  }, [laughing])
  useEffect(() => () => press.current?.end(), [])

  function down(e) {
    if (e.button) return
    const from = e.clientX ?? 0
    let on = false
    const start = () => {
      clearTimeout(timer)
      on = true
      actor.current?.hold(true, from)
      setHeld(true)
    }
    const timer = setTimeout(start, HOLD_MS)
    const move = (ev) => {
      if (who === 'daun' && !on && Math.abs(ev.clientX - from) > DRAG_PX) start()
      actor.current?.drag(ev.clientX)
    }
    const end = () => {
      clearTimeout(timer)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', end)
      window.removeEventListener('pointercancel', end)
      press.current = null
      if (!on) return
      // the click that follows letting go is not a tap
      swallow.current = true
      setTimeout(() => { swallow.current = false }, 60)
      actor.current?.hold(false)
      setHeld(false)
      release.current?.()
    }
    press.current?.end()
    press.current = { end }
    window.addEventListener('pointermove', move, { passive: true })
    window.addEventListener('pointerup', end)
    window.addEventListener('pointercancel', end)
  }

  function click(e) {
    if (swallow.current) { swallow.current = false; return }
    const now = performance.now()
    taps.current = [...taps.current.filter((t) => now - t < TICKLE.within), now]
    if (onTickle && taps.current.length >= TICKLE.taps) {
      actor.current?.tickle()
      setLaughing(true)
      return onTickle()
    }
    actor.current?.tap()
    onPoke(e)
  }

  const look = held ? HELD[who] : laughing ? { face: 'senang', shut: true } : { face, shut }
  const [x, y, w, h] = SPECS[who][size].box
  const art = (
    <svg ref={svg} viewBox={`${x} ${y} ${w} ${h}`} preserveAspectRatio="xMidYMax meet" aria-hidden="true" focusable="false">
      <g data-p="body"><Body who={who} size={size} paper={paper} {...page} {...look} /></g>
    </svg>
  )
  const box = { className: cn('character', className), style: { aspectRatio: `${w} / ${h}`, ...style }, 'data-who': who }
  if (!onPoke) return <div {...box} role={label ? 'img' : undefined} aria-label={label}>{art}</div>
  return <button type="button" {...box} aria-label={label} onPointerDown={down} onClick={click} onContextMenu={(e) => e.preventDefault()}>{art}</button>
}

function Body({ who, size, ...p }) {
  if (who === 'kal') return size === 'small' ? <SmallCalendar {...p} /> : <WallCalendar {...p} />
  if (who === 'daun') return <YoungLeaf face={p.face} shut={p.shut} />
  if (who === 'kak') return <Cactus face={p.face} shut={p.shut} />
  return <Pot face={p.face} shut={p.shut} />
}

/** The number under the page that turns, and the one on it, for the date shown. */
function usePage(date, actor) {
  const [sheet, setSheet] = useState({ date, from: date })
  if (sheet.date !== date) setSheet({ date, from: sheet.date })
  const { from } = sheet
  const turning = from !== date
  useLayoutEffect(() => {
    if (!turning) return
    const done = () => setSheet((s) => (s.date === date ? { date, from: date } : s))
    if (actor.current) actor.current.flip(date > from, done)
    else done()
  }, [turning, date, from, actor])
  if (!date) return null
  const { weekday, month } = dateParts(date)
  const day = (d) => dateParts(d).day
  // forward: the old page is torn off the new one; back: the older page is laid on top
  const [under, over] = turning && date < from ? [from, date] : [date, from]
  return { day: day(under), turning: day(over), weekday, month }
}
