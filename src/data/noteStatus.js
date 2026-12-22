import { useSyncExternalStore } from 'react'

/** Where each note stands: 'dirty' (typed), 'saving', 'saved' or 'error'. Kept outside React, because saving outlives the page. */
const status = new Map()
const listeners = new Set()

export function setNoteStatus(mandalartId, date, value) {
  status.set(`${mandalartId}|${date}`, value)
  listeners.forEach((fn) => fn())
}

const subscribe = (fn) => { listeners.add(fn); return () => listeners.delete(fn) }

export const useNoteStatus = (mandalartId, date) => useSyncExternalStore(subscribe, () => status.get(`${mandalartId}|${date}`) ?? 'idle')
