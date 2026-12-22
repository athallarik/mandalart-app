/**
 * What the calendar, the young leaf and the cactus say (Tunas' lines are in mascot/).
 * Every line is written beforehand; numbers come from the person's own data, and a line that
 * the data does not support is left out. Short, warm, and never about what was missed.
 */
import { fill } from '@/features/mascot/moments'
import { formatNumber, formatPct } from '@/shared/lib/format'

const WEEKDAYS = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu']

export const SETS = {
  baru: ['Baru {n} hari. Aku tunggu daun berikutnya.', 'Masih kecil. Semua mulai dari sini.', 'Daun-daun pertama. Bagus.', 'Seminggu lagi grafiknya mulai bercerita.'],
  biasa: ['Tiap daun satu hari yang kamu catat.', 'Sentuh satu hari, nanti kubacakan.', 'Pelan juga tetap tumbuh.', 'Aku lihat dari sini.'],
  lebih: ['Lebih dari target.', 'Hari ini daunnya tinggi.', 'Yang ini melebihi garis.', 'Tinggi, ya.'],
  pas: ['Pas di target.', 'Tercapai.', 'Sampai di garisnya.', 'Pas.'],
  naik: ['Kamu konsisten. Naik sedikit?', 'Dari {from} ke {to}. Pelan-pelan saja.', 'Belakangan ini jalan terus. Mau naik?', 'Kalau belum mau, tetap {from} juga bagus.'],
  turun: ['Ringankan sedikit biar tetap jalan?', 'Dari {from} ke {to}. Yang penting jalan.', 'Yang kecil juga dihitung.', 'Nanti bisa ditambah lagi kapan saja.'],
  tetap: ['Oke, tetap {from}. Itu juga bagus.', 'Santai. Nanti kutanya lagi.', 'Tetap {from}. Jalan terus.', 'Nggak apa-apa. Aku tetap di sini.'],
  libur: ['Hari ini boleh istirahat.', 'Nggak ada jadwal. Duduk dulu sini.', 'Istirahat juga bagian dari rencana.', 'Santai. Lembarnya nggak ke mana-mana.'],
  putus: ['Tenang, yang sudah tersimpan aman.', 'Koneksinya putus. Kita tunggu sebentar.', 'Aku jaga lembarnya sampai nyambung.', 'Yang sudah tersimpan nggak hilang.'],
  belum: ['Belum nyambung. Coba sebentar lagi.', 'Masih putus. Cek Wi-Fi atau data dulu.', 'Belum juga. Aku masih di sini.', 'Sinyalnya belum balik.'],
  nyambung: ['Nyambung lagi. Lembarnya datang.', 'Sudah balik. Aku bangun.', 'Koneksi kembali.', 'Nah, nyambung.'],
  geli: ['Haha, geli.', 'Eh, itu duri beneran.', 'Sudah, sudah. Geli.', 'Sekali lagi juga boleh.'],
}

/** The line after `last`, or the first one. */
export const rotate = (pool, last) => pool[(pool.indexOf(last) + 1) % pool.length]

const some = (lines) => lines.filter(Boolean)

/**
 * `left`: days after today. `filled` and `full`: days with something logged, and full sheets.
 * `achieved`, `total` and `date` belong to the open sheet.
 */
export function calendarLines({ dayNo, left, filled, full, end, isToday, date, achieved, total }) {
  if (!isToday) {
    return some([
      achieved > 0 && `Hari ke-${dayNo}. ${achieved} aksi tercapai.`,
      `Ini lembar ${date}. Masih kusimpan.`,
      `Ini hari ke-${dayNo}.`,
      achieved > 0 && `${date}, ${achieved} dari ${total} tercapai.`,
    ])
  }
  return some([
    left === 0 ? 'Hari terakhir. Sudah sejauh ini.' : left === 1 ? 'Besok hari terakhir.' : left <= 7 ? `Sisa ${left} hari. Sudah sejauh ini.` : `Hari ke-${dayNo}. Sisa ${left} hari.`,
    filled > 0 && `${filled} hari sudah kamu isi.`,
    full > 0 && `${full} lembar penuh sejauh ini.`,
    `Periodenya sampai ${end}.`,
  ])
}

export const bestDayLine = (weekday) => `Paling rajin hari ${WEEKDAYS[weekday]}.`

/** `days`: how long the action exists. `last7` and `last30`: consistency, 0 to 1 or null. */
export function leafLines({ days, last7, last30, change, unit, bestDay }) {
  if (days < 7) return SETS.baru.map((t) => fill(t, { n: days }))
  const facts = some([
    bestDay != null && bestDayLine(bestDay),
    last7 === 1 && '7 hari terakhir tercapai semua.',
    change?.pct > 0 && `Naik dari ${formatNumber(change.from)} ke ${formatNumber(change.to)} ${unit ?? ''}`.trim() + ' sejak awal.',
    last30 >= 0.5 && days >= 30 && `30 hari terakhir tercapai ${formatPct(last30)}.`,
  ])
  return facts.length ? facts : SETS.biasa
}

/** What to say about one day of the chart; null when there is nothing to celebrate. */
export function dayLines({ hit, actual, target }) {
  if (!hit) return null
  return target != null && actual > target ? SETS.lebih : SETS.pas
}

export const offerLines = ({ kind, from, to }) => SETS[kind === 'up' ? 'naik' : 'turun'].map((t) => fill(t, { from, to }))
export const keepLines = (from) => SETS.tetap.map((t) => fill(t, { from }))

/** `tomorrow`: how many actions tomorrow has. `online`: the trouble is not the connection. */
export function cactusLines(kind, { tomorrow = 0, online = false } = {}) {
  if (kind === 'putus' && online) return SETS.putus.filter((t) => !/koneksi|nyambung/i.test(t))
  return kind === 'libur' && tomorrow > 0 ? [SETS.libur[0], SETS.libur[1], `Besok ada ${tomorrow} aksi. Sekarang santai.`, SETS.libur[2]] : SETS[kind]
}
