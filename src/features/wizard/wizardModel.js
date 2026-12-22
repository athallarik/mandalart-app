import { addDays } from '@/domain/dates'
import { currentSchedule, normalizeSchedule } from '@/domain/schedule'

/**
 * @typedef {{title: string, type: 'numeric'|'boolean'|'milestone', unit?: string, target?: number|null, schedule?: import('@/domain/schedule').Schedule}} ActionDraft
 * @typedef {{title: string, actions: (ActionDraft|null)[]}} AspectDraft
 * @typedef {{goal: string, startDate: string, period: '3m'|'6m'|'1y'|'custom', customEnd: string, aspects: AspectDraft[]}} Draft
 */

export const TYPE_OPTIONS = [
  { value: 'numeric', label: 'Angka' },
  { value: 'boolean', label: 'Ya / tidak' },
  { value: 'milestone', label: 'Sekali jadi' },
]

export const PERIODS = [
  { value: '3m', label: '3 bulan' },
  { value: '6m', label: '6 bulan' },
  { value: '1y', label: '1 tahun' },
  { value: 'custom', label: 'Atur sendiri' },
]

/** @returns {Draft} */
export function emptyDraft(today) {
  return {
    goal: '',
    startDate: today,
    period: '1y',
    customEnd: '',
    aspects: Array.from({ length: 8 }, () => ({ title: '', actions: Array(8).fill(null) })),
  }
}

/** Last day of a period that starts on `start`. */
export function periodEnd(start, period, custom) {
  if (period === 'custom') return custom
  if (!/^\d{4}-\d{2}-\d{2}$/.test(start ?? '')) return ''
  const months = { '3m': 3, '6m': 6, '1y': 12 }[period]
  const [y, m, d] = start.split('-').map(Number)
  const target = new Date(Date.UTC(y, m - 1 + months, 1))
  const lastDay = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate()
  target.setUTCDate(Math.min(d, lastDay))
  return addDays(target.toISOString().slice(0, 10), -1)
}

/** @param {ActionDraft} a @returns {string|null} */
export function validateActionDraft(a) {
  if (!a?.title?.trim()) return null
  if (a.type === 'numeric' && !(Number(a.target) > 0)) return 'Isi target awal untuk aksi angka'
  if (a.type !== 'milestone' && a.schedule?.kind === 'days' && !a.schedule.days.length) return 'Pilih minimal satu hari'
  return null
}

/** @param {Draft} d */
export function validateDraft(d) {
  const errors = {}
  if (!d.goal.trim()) errors.goal = 'Tulis tujuan utamamu dulu'
  if (!d.startDate) errors.period = 'Pilih tanggal mulai'
  else if (d.period === 'custom' && (!d.customEnd || d.customEnd <= d.startDate)) {
    errors.period = 'Tanggal selesai harus setelah tanggal mulai'
  }
  const actions = {}
  d.aspects.forEach((asp, i) => {
    if (!asp.title.trim()) return
    asp.actions.forEach((a, j) => {
      const e = validateActionDraft(a)
      if (e) actions[`${i}:${j}`] = e
    })
  })
  if (Object.keys(actions).length) errors.actions = actions
  return errors
}

/** Draft -> payload for createMandalart(). Aspects without a title are dropped with their actions. */
export function draftToPayload(d) {
  return {
    goal: d.goal,
    periodStart: d.startDate,
    periodEnd: periodEnd(d.startDate, d.period, d.customEnd),
    aspects: d.aspects
      .map((a, position) => ({
        position,
        title: a.title,
        actions: a.actions
          .map((x, p) => (x?.title?.trim() ? { position: p, ...x } : null))
          .filter(Boolean),
      }))
      .filter((a) => a.title.trim()),
  }
}

/** Start a new period from an old tree: same structure, last targets become starting targets. */
export function treeToDraft(tree, today) {
  return {
    ...emptyDraft(today),
    goal: tree.goal,
    aspects: tree.aspects.map((a) => ({
      title: a.title ?? '',
      actions: a.actions.map((x) => (x
        ? { title: x.title, type: x.type, unit: x.unit ?? '', target: x.type === 'numeric' ? x.currentTarget : null, schedule: normalizeSchedule(currentSchedule(x)) }
        : null)),
    })),
  }
}
