/**
 * Moves every character on screen. All values are springs that continue from where they are, so
 * any reaction can be interrupted; the loop stops as soon as everyone is still.
 */
import { PUSH, advance, spring } from '@/features/mascot/physics'
import { SPECS } from './specs'

/* everyday reactions settle in under 300 ms */
const SPRINGS = {
  lean: [560, 40], bend: [300, 24], gx: [420, 36], gy: [420, 36], tilt: [460, 28], hop: [520, 30], sq: [420, 32],
  page: [260, 31], bloom: [300, 22], wave: [200, 26], tall: [300, 20],
}
const SETTLED = { x: 0.004, v: 0.06 }
const TAP = [420, 1.8, 90]
const TICKLE = [260, 1.4, 320]
const PAGE_MS = 420
const clamp = (v, max) => Math.max(-max, Math.min(max, v))

/** Where a face looks to see `point` (screen coordinates), as -1..1 on both axes. */
export function gazeTo(rect, spec, point) {
  if (!point) return { gx: 0, gy: 0 }
  const dx = point[0] - rect.left - rect.width * spec.faceX
  const dy = point[1] - rect.top - rect.height * spec.faceY
  const far = Math.hypot(dx, dy) || 1
  const pull = Math.min(1, far / Math.max(70, rect.height * 0.7))
  return { gx: (dx / far) * pull, gy: (dy / far) * pull }
}

const centre = (el) => {
  const r = el.getBoundingClientRect()
  return [r.left + r.width / 2, r.top + r.height / 2]
}

export function createStage() {
  let power = 1
  const cast = new Set()
  let frame = 0
  let clock = 0
  let side = 1
  let pointer = null
  let watched = null
  let watchTimer = 0

  const seen = () => [...cast].filter((c) => c.el.getBoundingClientRect().width > 0)

  function paint(c) {
    const { s, spec, parts, held } = c
    const wave = s.wave.x * power
    const sway = held && c.who === 'tun' ? Math.sin(clock * 5) * 2.5 * power : 0
    const flutter = wave && !spec.segments ? Math.sin(clock * 13) * 4 * wave : 0
    const hop = (Math.max(0, s.hop.x) / 100) * spec.box[3]
    parts.body.style.transform = `translateY(${-hop}px) rotate(${s.tilt.x + sway}deg) skewX(${-s.lean.x - flutter}deg) scale(${1 + s.sq.x * 0.5}, ${1 - s.sq.x + s.tall.x})`
    parts.face.style.transform = `translate(${s.gx.x * spec.travelX}px, ${s.gy.x * spec.travelY}px)`
    for (const el of parts.pupils) el.style.transform = `translate(${s.gx.x * 2.5}px, ${s.gy.x * 2.5}px)`
    parts.segments.forEach((el, i) => {
      el.style.transform = `rotate(${s.bend.x / spec.segments + (wave ? Math.sin(clock * 12 - i * 0.9) * 5 * wave : 0)}deg)`
    })
    if (parts.petals) parts.petals.style.transform = `rotate(${s.bloom.x * 36}deg) scale(${1 + s.bloom.x * 0.55})`
    if (parts.flap) {
      const x = Math.min(1, s.page.x)
      parts.flap.style.visibility = x > 0.02 ? 'visible' : 'hidden'
      parts.flap.style.transform = `translateY(${spec.page}px) skewX(${(1 - x) * -16}deg) scaleY(${x}) translateY(${-spec.page}px)`
    }
  }

  function run() {
    if (frame || !cast.size) return
    let last = performance.now()
    const step = (now) => {
      const dt = Math.min(0.032, Math.max(0, (now - last) / 1000))
      const still = power === 0
      last = now
      clock += dt
      let live = false
      for (const c of cast) {
        for (const [name, k] of Object.entries(c.s)) {
          // with motion off only the flower still opens, at once
          if (still) { k.x = name === 'bloom' ? k.target : 0; k.v = 0 } else if (advance(k, dt, SETTLED)) live = true
        }
        if (c.held && !still && (c.who === 'kal' || c.who === 'tun')) live = true
        paint(c)
      }
      frame = live ? requestAnimationFrame(step) : 0
    }
    frame = requestAnimationFrame(step)
  }

  /* everyone looks at what was touched last, otherwise at the mouse */
  function aim() {
    for (const c of cast) {
      const rect = c.el.getBoundingClientRect()
      if (!rect.width) continue
      const { s, pose, held, who } = c
      const { gx, gy } = pose.ahead ? { gx: 0, gy: 0 } : gazeTo(rect, c.spec, c.own ?? watched ?? pointer)
      s.gx.target = gx
      s.gy.target = gy
      s.lean.target = (gx * 2.2 + (pose.lean ?? 0)) * power
      s.tall.target = (pose.tall ?? 0) * power
      s.bend.target = held && who === 'daun'
        ? clamp(((held.x - held.from) / rect.height) * 105, 64) * Math.max(0.5, power)
        : ((who === 'daun' ? gx * 9 : 0) + (pose.bend ?? 0)) * power
    }
    run()
  }

  function push(c, [hop, sq, tilt], big) {
    if (!power) return
    for (const name of ['hop', 'sq', 'tilt']) {
      const [stiff, damp] = big ? [260, 13] : SPRINGS[name]
      Object.assign(c.s[name], { stiff, damp })
    }
    side = -side
    c.s.hop.v = Math.min(1100, Math.max(0, c.s.hop.v) + hop * power)
    c.s.sq.v += sq * power
    c.s.tilt.v += tilt * side * power
    run()
  }

  function endPage(c) {
    clearTimeout(c.pageTimer)
    const done = c.pageDone
    c.pageDone = null
    Object.assign(c.s.page, { x: 0, v: 0, target: 0 })
    paint(c)
    done?.()
  }

  return {
    /** 1 (everything), about a third (calm), or 0 (nothing moves). */
    setStrength(value) { power = value; aim() },
    /** Put a drawing on the stage; returns what can be done with this one character. */
    add(el, who, size) {
      const all = (name) => [...el.querySelectorAll(`[data-p=${name}]`)]
      const c = {
        el, who, spec: SPECS[who][size], held: null, own: null, pose: {}, pageDone: null, pageTimer: 0, ownTimer: 0,
        s: Object.fromEntries(Object.entries(SPRINGS).map(([name, [stiff, damp]]) => [name, spring(stiff, damp)])),
        parts: { body: all('body')[0], face: all('face')[0], lids: all('lids')[0], pupils: all('pupil'), segments: all('seg'), flap: all('flap')[0], petals: all('petals')[0] },
      }
      cast.add(c)
      return {
        remove() { cast.delete(c); clearTimeout(c.pageTimer); clearTimeout(c.ownTimer); if (!cast.size) { cancelAnimationFrame(frame); frame = 0 } },
        tap: () => push(c, TAP),
        tickle: () => push(c, TICKLE),
        /** Lean, stretch or bend until told otherwise. `ahead`: do not follow anything. */
        pose(next) { c.pose = next ?? {}; aim() },
        /** Finger down for a while: everyone enjoys that in their own way. */
        hold(on, x = 0) {
          c.held = on ? { from: x, x } : null
          if (who === 'daun') Object.assign(c.s.bend, on ? { stiff: 900, damp: 52 } : { stiff: 260, damp: 11 })
          c.s.bloom.target = on && who === 'kak' ? 1 : 0
          c.s.wave.target = on && who === 'kal' ? 1 : 0
          c.s.sq.target = on && who === 'tun' ? 0.08 : on && who === 'kak' ? -0.04 : 0
          aim()
        },
        drag(x) { if (c.held && who === 'daun') { c.held.x = x; aim() } },
        /** Turn the calendar page: forward tears it off, back lays it down again. */
        flip(forward, done) {
          if (c.pageDone) endPage(c)
          c.pageDone = done
          if (!power) return endPage(c)
          Object.assign(c.s.page, { x: forward ? 1 : 0, v: 0, target: forward ? 0 : 1 })
          paint(c)
          c.pageTimer = setTimeout(() => endPage(c), PAGE_MS)
          run()
        },
      }
    },
    /** A moment: Tunas reacts, or whoever is on the page without him. The others look his way. */
    react(kind) {
      if (!PUSH[kind]) return
      const big = kind !== 'touch' && kind !== 'action'
      const here = seen()
      const pots = here.filter((c) => c.who === 'tun')
      const lead = pots.length ? pots : here
      lead.forEach((c) => push(c, PUSH[kind], big))
      if (!big || !pots.length) return
      for (const c of here) if (c.who !== 'tun') { this.glance(c.who, pots[0].el); if (kind === 'sheet') push(c, TAP) }
    },
    /** One character (or everyone, with null) looks at an element for a moment. */
    glance(who, el, ms = 900) {
      for (const c of seen()) {
        if (!el || (who && c.who !== who) || el.contains(c.el)) continue
        c.own = centre(el)
        clearTimeout(c.ownTimer)
        c.ownTimer = setTimeout(() => { c.own = null; aim() }, ms)
      }
      aim()
    },
    /** Everyone looks at an element, or at a point [x, y]. With ms 0 until look(null). */
    look(target, ms = 900) {
      clearTimeout(watchTimer)
      watched = !target ? null : Array.isArray(target) ? target : centre(target)
      if (watched && ms) watchTimer = setTimeout(() => { watched = null; aim() }, ms)
      aim()
    },
    /** Follow the mouse and blink now and then. Returns the way to stop. */
    listen() {
      let move = 0
      let blink = 0
      const later = () => { if (!move) move = requestAnimationFrame(() => { move = 0; aim() }) }
      const onMove = (e) => { if (e.pointerType !== 'touch' && cast.size) { pointer = [e.clientX, e.clientY]; later() } }
      const onLeave = () => { pointer = null; if (cast.size) later() }
      const next = () => {
        blink = setTimeout(() => {
          const here = document.hidden || power !== 1 ? [] : seen()
          here[Math.floor(Math.random() * here.length)]?.parts.lids.animate?.([{ transform: 'scaleY(1)' }, { transform: 'scaleY(.08)' }, { transform: 'scaleY(1)' }], { duration: 150 })
          next()
        }, 2400 + Math.random() * 3600)
      }
      window.addEventListener('pointermove', onMove, { passive: true })
      document.documentElement.addEventListener('pointerleave', onLeave)
      next()
      return () => {
        clearTimeout(blink)
        clearTimeout(watchTimer)
        cancelAnimationFrame(move)
        cancelAnimationFrame(frame)
        frame = 0
        window.removeEventListener('pointermove', onMove)
        document.documentElement.removeEventListener('pointerleave', onLeave)
      }
    },
  }
}
