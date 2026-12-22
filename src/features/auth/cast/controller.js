/**
 * Moves the four characters. Every value is a spring that continues from where it is, so
 * typing, switching fields or submitting halfway through a movement never makes it jump.
 */
import { advance, spring } from '@/features/mascot/physics'
import { BODY, CHARACTERS, pose } from './pose'

/* lean and rise were measured from the reference recording; the rest are tuned to match */
const SPRINGS = { lean: [560, 40], bend: [300, 24], gx: [420, 36], gy: [420, 36], tilt: [240, 15], hop: [420, 22], sq: [420, 18], rise: [504, 23] }
const SETTLED = { x: 0.004, v: 0.05 }
const BURIED = 4.4

/** Strength is 1 (everything), 0.4 (calm) or 0 (nothing moves). */
export function createCast() {
  let power = 1
  const strength = () => power
  const springs = {}
  for (const who of CHARACTERS) {
    springs[who] = Object.fromEntries(Object.entries(SPRINGS).map(([name, [stiff, damp]]) => [name, spring(stiff, damp)]))
  }
  let parts = null
  let frame = 0
  let timers = []

  const paint = () => {
    if (!parts) return
    for (const who of CHARACTERS) {
      const s = springs[who]
      const { body, face, pupils, segments } = parts[who]
      const b = BODY[who]
      body.style.transform = `translateY(${s.rise.x * 105 - Math.max(0, s.hop.x)}px) rotate(${s.tilt.x}deg) skewX(${-s.lean.x}deg) scale(${1 + s.sq.x * 0.5}, ${1 - s.sq.x})`
      face.style.transform = `translate(${s.gx.x * b.faceX}px, ${s.gy.x * b.faceY}px)`
      pupils.forEach((el) => { el.style.transform = `translate(${s.gx.x * 2.5}px, ${s.gy.x * 2.5}px)` })
      segments.forEach((el) => { el.style.transform = `rotate(${s.bend.x / b.segments}deg)` })
    }
  }

  const run = () => {
    if (frame || !parts) return
    let last = performance.now()
    const step = (now) => {
      const dt = Math.min(0.032, Math.max(0, (now - last) / 1000))
      last = now
      const still = strength() === 0
      let live = false
      for (const who of CHARACTERS) {
        for (const k of Object.values(springs[who])) {
          if (still) { k.x = 0; k.v = 0; k.target = 0 } else if (advance(k, dt, SETTLED)) live = true
        }
      }
      paint()
      frame = live ? requestAnimationFrame(step) : 0
    }
    frame = requestAnimationFrame(step)
  }

  const clear = () => { timers.forEach(clearTimeout); timers = [] }

  return {
    setStrength(value) { power = value },
    attach(svg) {
      parts = svg && Object.fromEntries(CHARACTERS.map((who) => {
        const root = svg.querySelector(`[data-who=${who}]`)
        const all = (name) => [...root.querySelectorAll(`[data-p=${name}]`)]
        return [who, { body: all('body')[0], face: all('face')[0], lids: all('lids')[0], pupils: all('pupil'), segments: all('seg') }]
      }))
      if (!svg) { cancelAnimationFrame(frame); frame = 0; clear() }
    },
    /** Grow up out of the ground, one after another. */
    enter() {
      clear()
      if (!strength()) return run()
      CHARACTERS.forEach((who, i) => {
        const rise = springs[who].rise
        Object.assign(rise, { x: BURIED, v: 0, target: BURIED })
        timers.push(setTimeout(() => { rise.target = 0; run() }, 40 + i * 80))
      })
      paint()
    },
    /** Settle towards the pose of a view. */
    aim(view, gaze) {
      const next = pose(view, gaze, strength() || 1)
      for (const who of CHARACTERS) for (const [name, value] of Object.entries(next[who])) springs[who][name].target = value
      run()
    },
    /** A one-off push: 'no' when a sign-in is refused, 'yes' when the link is on its way. */
    react(kind) {
      const k = strength()
      if (!k) return
      CHARACTERS.forEach((who, i) => {
        const side = i % 2 ? 1 : -1
        const push = kind === 'yes'
          ? { hop: [520, 380, 420, 460][i], sq: 2.2, tilt: -60 * side }
          : { hop: 260 - i * 20, sq: -2, gx: 22 * side }
        for (const [name, v] of Object.entries(push)) springs[who][name].v += v * k
      })
      run()
    },
    blink(who) {
      if (strength() !== 1) return
      parts?.[who].lids.animate?.([{ transform: 'scaleY(1)' }, { transform: 'scaleY(.08)' }, { transform: 'scaleY(1)' }], { duration: 150 })
    },
  }
}
