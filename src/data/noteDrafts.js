/**
 * Notes that the server has not confirmed yet, kept on this device. A lost connection, a closed
 * app or a new day never costs text: it is shown again and sent when the app is next open.
 */
const KEY = 'mandalart.notes'

function read() {
  try { return JSON.parse(localStorage.getItem(KEY) ?? '{}') ?? {} } catch { return {} }
}
function write(all) {
  try { localStorage.setItem(KEY, JSON.stringify(all)) } catch { /* storage unavailable */ }
}

export function keepDraft(mandalartId, date, body) {
  write({ ...read(), [`${mandalartId}|${date}`]: { mandalartId, date, body, at: new Date().toISOString() } })
}

/** Forget a draft once that text is saved; text typed since then stays. */
export function clearDraft(mandalartId, date, body) {
  const all = read()
  const key = `${mandalartId}|${date}`
  if (all[key]?.body !== body) return
  delete all[key]
  write(all)
}

export const draftsOf = (mandalartId) => Object.values(read()).filter((d) => d.mandalartId === mandalartId)

export function dropDrafts() {
  try { localStorage.removeItem(KEY) } catch { /* storage unavailable */ }
}

/** Server notes with this device's unsent text on top; the most recent version of a day wins. */
export function withDrafts(mandalartId, notes) {
  let out = notes
  for (const { date, body, at } of draftsOf(mandalartId)) {
    const saved = notes.find((n) => n.date === date)
    if (saved && (saved.body === body || Date.parse(saved.at) > Date.parse(at))) clearDraft(mandalartId, date, body)
    else out = [...out.filter((n) => n.date !== date), { date, body }]
  }
  return out
}
