/**
 * Tunas' moments: when it says something, for how long, and what.
 * Pure helpers; the provider owns timing and storage.
 */

/** Highest rank wins when one change triggers several; `ms` is how long the line stays. */
export const MOMENTS = {
  sheet: { rank: 6, label: 'Lembar penuh', face: 'happy', ms: 4200 },
  'target-up': { rank: 5, label: 'Target naik', face: 'wow', ms: 3200 },
  streak: { rank: 4, label: 'Beruntun bertambah', face: 'happy', ms: 2600 },
  aspect: { rank: 3, label: 'Aspek penuh', face: 'happy', ms: 2200 },
  comeback: { rank: 2, label: 'Kembali setelah bolong', face: 'happy', ms: 4000 },
  action: { rank: 1, label: 'Satu aksi', face: 'happy', ms: 1100 },
}

/** Short, warm, and never about what was missed. */
export const MESSAGES = {
  action: ['Tercatat.', 'Nambah satu daun.', 'Satu lagi beres.', 'Sip.', 'Oke, masuk.'],
  aspect: ['{aspect} beres hari ini.', '{aspect} penuh. Rapi.', 'Semua di {aspect} tercapai.', '{aspect} aman hari ini.'],
  sheet: ['Semua beres. Lembar ini penuh.', 'Penuh. Hari ini selesai.', 'Semua daun tumbuh. Istirahat yang enak.', 'Lembar penuh. Simpan rasa ini buat besok.'],
  streak: ['Hari ke-{n} berturut-turut.', '{n} hari jalan terus.', 'Beruntun {n} hari sekarang.'],
  'streak-start': ['Hari pertama. Mulai dari sini.'],
  'target-up': ['Target baru: {target}. Pelan-pelan saja.', 'Naik ke {target} mulai besok.', '{target} mulai besok. Kamu siap.'],
  comeback: ['Senang ketemu lagi. Satu dulu juga cukup.', 'Halo lagi. Mulai dari yang paling gampang.', 'Kamu balik. Pilih satu, sisanya nyusul.'],
}

/** Fill {key} placeholders. */
export const fill = (text, vars = {}) => text.replace(/\{(\w+)\}/g, (_, k) => (vars[k] ?? '').toString())

/**
 * A random line for a moment, never the same as the last one shown for it.
 * @param {keyof MESSAGES} kind
 * @param {() => number} rand
 * @param {string|null} last
 */
export function pickMessage(kind, rand = Math.random, last = null) {
  const pool = MESSAGES[kind]
  const options = pool.length > 1 ? pool.filter((m) => m !== last) : pool
  return options[Math.floor(rand() * options.length) % options.length]
}

/**
 * Snapshot of a day's log state, for comparing before and after a change.
 * @param {{id: string, title: string, actions: {id: string}[]}[]} groups
 * @param {(actionId: string) => boolean} achieved
 * @param {(actionId: string) => boolean} [optional] optional actions only count once achieved
 */
export function snapshot(groups, achieved, optional = () => false) {
  const done = new Set()
  const fullAspects = new Set()
  let total = 0
  for (const g of groups) {
    const counted = g.actions.filter((a) => achieved(a.id) || !optional(a.id))
    const hit = counted.filter((a) => achieved(a.id))
    hit.forEach((a) => done.add(a.id))
    total += counted.length
    if (counted.length && hit.length === counted.length) fullAspects.add(g.id)
  }
  return { done, fullAspects, total }
}

/**
 * What changed between two snapshots of the same day, biggest moment first.
 * Only gains count: unticking never triggers anything.
 * @returns {{kind: string, aspectId?: string}[]}
 */
export function diffMoments(prev, next) {
  const out = []
  const gained = [...next.done].filter((id) => !prev.done.has(id))
  if (!gained.length) return out
  if (next.total > 0 && next.done.size === next.total && prev.done.size < prev.total) out.push({ kind: 'sheet' })
  for (const id of next.fullAspects) if (!prev.fullAspects.has(id)) out.push({ kind: 'aspect', aspectId: id })
  out.push({ kind: 'action' })
  return out
}

/** Pick the moment to show from several candidates. */
export const biggest = (moments) => moments.reduce((best, m) => (!best || MOMENTS[m.kind].rank > MOMENTS[best.kind].rank ? m : best), null)
