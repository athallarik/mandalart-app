import { isAchieved } from '@/domain/achievement'
import { addDays } from '@/domain/dates'
import { isOptional } from '@/domain/schedule'
import { tallyOf } from '@/domain/sheet'

export const EDIT_WINDOW = 7

/** Today plus the previous 6 days, newest first, never before the period start. */
export const editableDates = (today, periodStart = null) => Array.from({ length: EDIT_WINDOW }, (_, i) => addDays(today, -i))
  .filter((d) => !periodStart || d >= periodStart)

export const isEditable = (date, today, periodStart = null) => date <= today
  && date >= addDays(today, -(EDIT_WINDOW - 1))
  && (!periodStart || date >= periodStart)

/** Every past day of the period can be opened; older ones are read-only. */
export const isOpenable = (date, today, periodStart) => /^\d{4}-\d{2}-\d{2}$/.test(date ?? '') && date <= today && date >= periodStart

/** What one tap on "+" adds: whole units for small targets, a round share of bigger ones. */
export function stepOf(target) {
  const t = Number(target)
  if (!(t > 0)) return 1
  if (!Number.isInteger(t)) return t <= 1 ? 0.1 : 0.5
  if (t <= 12) return 1
  const raw = t / 4
  const tens = 10 ** Math.floor(Math.log10(raw))
  return [5, 2, 1].map((m) => m * tens).find((s) => s <= raw)
}

const HEAD = 76 // the aspect's name and its limb
const ROW = 58

const heightOf = (list) => list.reduce((n, g) => n + HEAD + g.actions.length * ROW, 0)
const gapOf = ([a, b]) => Math.abs(heightOf(a) - heightOf(b))

/**
 * Split aspects into two sides of about the same height, keeping their order. When whole
 * aspects cannot balance (one has most of the actions), the long one continues on the other side.
 */
export function splitSides(groups) {
  let best = [groups, []]
  for (let k = 1; k < groups.length; k++) {
    const pair = [groups.slice(0, k), groups.slice(k)]
    if (gapOf(pair) < gapOf(best)) best = pair
  }
  if (gapOf(best) <= 3 * ROW) return best
  groups.forEach((g, k) => {
    for (let cut = 2; cut <= g.actions.length - 2; cut++) {
      const pair = [
        [...groups.slice(0, k), { ...g, actions: g.actions.slice(0, cut) }],
        [{ ...g, actions: g.actions.slice(cut), continued: true }, ...groups.slice(k + 1)],
      ]
      if (gapOf(pair) < gapOf(best)) best = pair
    }
  })
  return best
}

/** How much larger the plant is drawn when a short list has room to spare. */
export function sheetScale(sides, box) {
  if (!box) return 1
  const tall = Math.max(...sides.map(heightOf), ROW)
  return Math.round(Math.max(1, Math.min(1.6, (box.width - 48) / 900, (box.height - 24) / tall)) * 100) / 100
}

/** Everything Tunas and the page need to know about an open sheet. */
export function describeSheet(groups, logsByAction, date) {
  const aspects = groups.map((g) => ({ id: g.id, title: g.title, ...tallyOf(g.actions, logsByAction, date) }))
  const openTitles = groups.flatMap((g) => g.actions)
    .filter((a) => !isOptional(a, date) && !isAchieved(a, logsByAction.get(a.id)?.get(date), date))
    .map((a) => a.title)
  const sum = (key) => aspects.reduce((n, a) => n + a[key], 0)
  return { aspects, openTitles, tally: { achieved: sum('achieved'), total: sum('total') } }
}
