/**
 * Tunas' moments: when the mascot speaks, how loud, and what it says.
 * Pure helpers; the provider owns timing and storage.
 */

export const STREAK_MILESTONES = [3, 7, 14, 30, 60, 100]

/** How long "action" toasts stay quiet after one was shown. */
export const ACTION_COOLDOWN_MS = 10 * 60 * 1000

/** Biggest first: when one log change triggers several, only the biggest is shown. */
export const MOMENTS = {
  sheet: { rank: 6, label: 'Lembar penuh', motion: 'hop', face: 'wow', confetti: true, duration: 9000 },
  'target-up': { rank: 5, label: 'Naik target', motion: 'bob', face: 'wow', duration: 7000 },
  streak: { rank: 4, label: 'Daun baru', motion: 'grow', face: 'happy', duration: 7000 },
  aspect: { rank: 3, label: 'Aspek penuh', motion: 'hop', face: 'happy', duration: 4500 },
  comeback: { rank: 2, label: 'Selamat datang lagi', motion: 'bob', face: 'smile', duration: 4000 },
  action: { rank: 1, label: 'Tercatat', motion: 'nod', face: 'smile', duration: 3200 },
}

export const MESSAGES = {
  action: [
    'Satu beres. Lanjut pelan-pelan.',
    'Tercatat. Kamu nepatin janji ke diri sendiri.',
    'Kecil, tapi nambah.',
    'Satu kotak lagi terisi.',
    'Nah, gitu. Satu langkah nyata.',
    'Mantap. Yang penting jalan terus.',
    'Itu dia. Konsisten itu dibangun dari yang begini.',
  ],
  aspect: [
    '{aspect} penuh hari ini!',
    'Satu sisi lingkaranmu lengkap: {aspect}.',
    '{aspect} beres semua. Rapi.',
    'Semua aksi {aspect} tercapai. Gas.',
    '{aspect} hijau semua hari ini.',
    'Kerja bagus di {aspect}.',
  ],
  sheet: [
    'Lembar hari ini penuh. Ini hari yang kamu banggain nanti.',
    'Semua tercapai. Tidur nyenyak, juara.',
    'Penuh! Hari kayak gini yang bikin beda.',
    'Semua kotak terisi. Kamu versi terbaik hari ini.',
    'Lengkap. Simpan perasaan ini buat besok.',
    'Hari ini kamu menang telak.',
  ],
  streak: [
    '{n} hari berturut. Tunasmu nambah daun.',
    'Beruntun {n} hari. Kebiasaan mulai berakar.',
    '{n} hari nggak putus. Daun baru tumbuh.',
    '{n} hari! Akar kamu makin dalam.',
    'Udah {n} hari jalan. Ini bukan kebetulan lagi.',
  ],
  'target-up': [
    'Target naik ke {target}. Versi kamu yang kemarin kalah.',
    'Naik level. Pelan, tapi pasti.',
    'Target baru: {target}. Kamu siap.',
    'Naik ke {target}. Tunasmu mekar.',
    'Yang dulu berat, sekarang jadi standar.',
  ],
  comeback: [
    'Kamu balik. Itu bagian tersulitnya.',
    'Mulai lagi dari sini, nggak apa-apa.',
    'Senang lihat kamu lagi. Satu langkah dulu.',
    'Bolong itu biasa. Yang penting balik.',
    'Hari ini hitungan baru. Ayo.',
  ],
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

/** Leaves on the sprout: one per streak milestone reached (1 to 4). */
export function leavesFor(longest) {
  const reached = STREAK_MILESTONES.filter((m) => longest >= m).length
  return Math.max(1, Math.min(4, 1 + reached))
}

/** The highest milestone crossed when a streak goes from `before` to `after`, or null. */
export function crossedMilestone(before, after) {
  const hit = STREAK_MILESTONES.filter((m) => before < m && after >= m)
  return hit.length ? hit[hit.length - 1] : null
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
