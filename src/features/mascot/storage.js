/** Per-device mascot settings and "already celebrated" flags (localStorage, best effort). */
const KEY = 'mandalart.tunas'

function read() {
  try { return JSON.parse(localStorage.getItem(KEY) ?? '{}') ?? {} } catch { return {} }
}
function write(patch) {
  try { localStorage.setItem(KEY, JSON.stringify({ ...read(), ...patch })) } catch { /* storage unavailable */ }
}

/** How much moves: 'on' (everything), 'calm' (small, no confetti), 'off' (instant). */
export const MODES = ['on', 'calm', 'off']
export const getMode = () => (MODES.includes(read().mode) ? read().mode : 'on')
export const setMode = (mode) => write({ mode })

export const getLastLine = (kind) => read().lines?.[kind] ?? null
export const setLastLine = (kind, line) => write({ lines: { ...read().lines, [kind]: line } })

/** One-off flags such as "streak 7 celebrated for period X". */
export const hasFlag = (flag) => Boolean(read().flags?.[flag])
export function setFlag(flag) {
  const flags = read().flags ?? {}
  // keep the list short: drop the oldest when it grows
  const keys = Object.keys(flags)
  if (keys.length > 200) delete flags[keys[0]]
  write({ flags: { ...flags, [flag]: true } })
}
