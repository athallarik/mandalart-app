/**
 * Debounced log writer that survives page changes: patches per action+day are
 * merged, sent once after `delay`, and can be flushed immediately (on unmount,
 * pagehide or tab hide) so a quick navigation never drops a write.
 */
export function createLogSaver({ upsert, delay = 400, onSend = () => {}, onSaved = () => {}, onError = () => {} }) {
  const pending = new Map() // key -> { actionId, date, patch, timer }

  async function send(key) {
    const item = pending.get(key)
    if (!item) return
    clearTimeout(item.timer)
    pending.delete(key)
    onSend(item)
    try {
      await upsert(item.actionId, item.date, item.patch)
      onSaved(item)
    } catch (e) {
      onError(e, item)
    }
  }

  return {
    schedule(actionId, date, patch) {
      const key = `${actionId}|${date}`
      const prev = pending.get(key)
      if (prev) clearTimeout(prev.timer)
      const item = { actionId, date, patch: { ...prev?.patch, ...patch } }
      item.timer = setTimeout(() => send(key), delay)
      pending.set(key, item)
    },
    flush: () => Promise.all([...pending.keys()].map(send)),
    hasPending: (actionId, date) => (actionId ? pending.has(`${actionId}|${date}`) : pending.size > 0),
  }
}
