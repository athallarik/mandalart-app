/** What Tunas looks like and says between moments: always the state of the open sheet. */

/** @returns {'rest'|'idle'|'going'|'almost'|'full'} */
export function stateOf({ achieved, total }) {
  if (!total) return 'rest'
  if (!achieved) return 'idle'
  if (achieved >= total) return 'full'
  return achieved / total >= 0.7 ? 'almost' : 'going'
}

export const FACE = { rest: 'sleepy', idle: 'sleepy', going: 'smile', almost: 'happy', full: 'happy' }

/**
 * @param {{tally: {achieved: number, total: number}, aspects: {title: string, achieved: number, total: number}[], openTitles: string[], isToday: boolean, readOnly: boolean, hasActions: boolean}} p
 */
export function statusLine({ tally, aspects, openTitles, isToday, readOnly, hasActions = true }) {
  if (readOnly) return 'Sudah lewat 7 hari. Cuma bisa dilihat.'
  const state = stateOf(tally)
  if (state === 'rest') return hasActions ? 'Nggak ada yang wajib di hari ini.' : 'Belum ada aksi. Tambah satu dari Grid.'
  if (state === 'idle') return isToday ? 'Siap kapan pun kamu mulai.' : 'Masih bisa diisi sampai 7 hari.'
  if (state === 'full') return isToday ? 'Sudah penuh. Sampai besok.' : 'Lembar ini penuh.'
  if (openTitles.length === 1) return `Tinggal satu: ${openTitles[0]}.`
  if (state === 'almost') return `Tinggal ${openTitles.length} lagi.`
  const near = aspects.find((a) => a.achieved > 0 && a.total - a.achieved === 1)
  return near ? `${near.title} tinggal 1 lagi.` : 'Lanjut sedikit-sedikit.'
}

const nearest = (aspects) => aspects.filter((a) => a.achieved < a.total).sort((a, b) => (a.total - a.achieved) - (b.total - b.achieved))[0]

/** The answer when Tunas is tapped: the streak, and the aspect closest to done. */
export function pokeLine({ tally, aspects, streak }) {
  const run = streak > 0 ? `Beruntun ${streak} hari.` : 'Hari ini bisa jadi hari pertama.'
  if (stateOf(tally) === 'full') return `Penuh. ${run}`
  const open = nearest(aspects)
  return open ? `${run} ${open.title} tinggal ${open.total - open.achieved} lagi.` : run
}

/** Everything Tunas can answer to a tap, the most useful first. */
export function pokeLines({ tally, aspects, streak }) {
  const near = nearest(aspects)
  const more = {
    idle: ['Satu dulu juga cukup.', 'Pilih yang paling gampang.', 'Siap kapan pun kamu mulai.'],
    full: ['Semua daun tumbuh. Istirahat yang enak.', 'Lembar ini penuh.', 'Selesai. Sampai besok.'],
  }[stateOf(tally)] ?? [`${tally.achieved} dari ${tally.total}. Lanjut sedikit-sedikit.`, `${tally.achieved} daun sudah tumbuh.`, near ? `${near.title} paling dekat ke penuh.` : 'Pelan-pelan saja.']
  return [pokeLine({ tally, aspects, streak }), ...more]
}
