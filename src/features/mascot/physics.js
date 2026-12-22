/**
 * The springs that move the characters. They always continue from where they are, so any
 * reaction can be interrupted by the next one without a jump.
 */
const SETTLED = { x: 0.02, v: 0.4 }

export const spring = (stiff, damp) => ({ x: 0, v: 0, target: 0, stiff, damp })

/**
 * Move one spring forward by `dt` seconds. Returns true while it is still moving.
 * `settled` is how close counts as arrived; pass smaller numbers for values that are not pixels.
 */
export function advance(s, dt, settled = SETTLED) {
  const half = dt / 2
  for (let i = 0; i < 2; i++) {
    s.v += (-s.stiff * (s.x - s.target) - s.damp * s.v) * half
    s.x += s.v * half
  }
  if (Math.abs(s.x - s.target) < settled.x && Math.abs(s.v) < settled.v) {
    s.x = s.target
    s.v = 0
    return false
  }
  return true
}

/** How hard each moment pushes: [hop, squash, tilt]. Bigger achievement, bigger push. */
export const PUSH = {
  touch: [0, 1.1, 30],
  action: [460, 2.2, 150],
  comeback: [200, 1, 110],
  aspect: [640, 1.8, 110],
  streak: [560, 1.8, 120],
  'target-up': [760, -2.4, 60],
  sheet: [900, 2.6, 170],
}

/** Animation strength per mode: full, about a third, none. */
export const strengthOf = (mode, reduced) => (reduced || mode === 'off' ? 0 : mode === 'calm' ? 0.35 : 1)
