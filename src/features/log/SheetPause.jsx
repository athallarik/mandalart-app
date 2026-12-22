import { useEffect, useMemo, useRef, useSyncExternalStore } from 'react'
import { addDays } from '@/domain/dates'
import { targetOn } from '@/domain/targets'
import { Character } from '@/features/characters/Character'
import { SETS, cactusLines } from '@/features/characters/lines'
import { useAnswer } from '@/features/characters/useAnswer'
import { useMascot } from '@/features/mascot/mascotContext'
import { cn } from '@/shared/lib/cn'
import { dateParts, formatNumber, formatShortDate } from '@/shared/lib/format'
import { LEAF } from '@/shared/ui/leafShape'

const LEANING_BACK = { lean: -5 }
const DOZING = { lean: 3, ahead: true }

const GhostLeaf = () => (
  <span className="sheet-leaf" aria-hidden>
    <svg viewBox="0 0 88 56" width="88" height="56"><g className="sheet-flip"><g transform="translate(44 34)"><path d={LEAF} fill="none" stroke="var(--leaf-line)" strokeWidth="1.5" strokeDasharray="3 3" /></g></g></svg>
  </span>
)

const what = (action, date) => {
  if (action.type === 'milestone') return 'Sekali jadi'
  return action.type === 'numeric' ? `${formatNumber(targetOn(action.targetHistory, date) ?? action.currentTarget)} ${action.unit ?? ''}`.trim() : null
}

/** What a coming day holds: the leaves are only outlines, there is nothing to tick yet. */
function Preview({ date, today, actions, max, className }) {
  const shown = actions.slice(0, max)
  const day = date === addDays(today, 1) ? 'Besok, ' : date === addDays(today, 2) ? 'Lusa, ' : ''
  return (
    <section className={className} style={{ '--rows': shown.length }} aria-label={`${day}${dateParts(date).weekday}`}>
      <div className="catat-head"><h2>{day ? `${day}${dateParts(date).weekday}` : `${dateParts(date).weekday}, ${formatShortDate(date)}`}</h2><span className="tabular">{actions.length} aksi</span></div>
      <ul>
        {shown.map((a, i) => (
          <li key={a.id} className="sheet-row" data-side={i % 2 ? 'l' : 'r'}>
            <GhostLeaf />
            <span className="sheet-text"><span className="sheet-title font-medium">{a.title}</span>{what(a, date) && <span className="sheet-value">{what(a, date)}</span>}</span>
          </li>
        ))}
      </ul>
      {actions.length > max && <p className="catat-more text-muted">dan {actions.length - max} lagi</p>}
    </section>
  )
}

const BARS = ['9.5rem', '7rem', '10.5rem', '8rem', '8.75rem']

/** Where the sheet will be once it loads. */
const Waiting = () => (
  <section aria-hidden style={{ '--rows': BARS.length }}>
    <div className="catat-head"><i className="catat-bone" style={{ width: '5rem' }} /></div>
    <ul>
      {BARS.map((width, i) => (
        <li key={width} className="sheet-row" data-side={i % 2 ? 'l' : 'r'}>
          <GhostLeaf /><span className="sheet-text gap-2"><i className="catat-bone" style={{ width }} /><i className="catat-bone h-2" style={{ width: '4rem' }} /></span>
        </li>
      ))}
    </ul>
  </section>
)

/** The cactus on the ink line with its message; `left` fills the other side of the stem. */
function Pause({ title, line, left, right, action, face, shut, pose, label, poke }) {
  const { moment } = useMascot()
  const talking = moment?.who === 'kak'
  const tickle = useAnswer('kak', SETS.geli)
  return (
    <div className="catat-sides catat-pause">
      <div className="catat-side" data-left>{left}</div>
      <div className="catat-side">
        {right}
        <div className="catat-cactus">
          <h2>{title}</h2>
          <p aria-live="polite">{talking ? moment.text : line}</p>
          {action}
          <Character who="kak" className="catat-kak" face={face} shut={shut && !talking} pose={pose} label={label} onPoke={poke} onTickle={tickle} />
        </div>
      </div>
    </div>
  )
}

/** A day without anything scheduled. `ahead`: the next days that do have something. */
export function RestDay({ isToday, today, ahead }) {
  const [next, after] = ahead
  const tomorrow = next?.date === addDays(today, 1) ? next.actions.length : 0
  const poke = useAnswer('kak', useMemo(() => cactusLines('libur', { tomorrow }), [tomorrow]))
  return (
    <Pause title={isToday ? 'Nggak ada jadwal hari ini' : 'Nggak ada jadwal di hari itu'}
      line={isToday ? 'Santai dulu. Aksi berikutnya muncul sesuai jadwalnya.' : 'Hari libur. Beruntunnya tetap aman.'}
      face="senyum" shut pose={LEANING_BACK} label="Kaktus. Hari ini libur" poke={poke}
      left={next && <Preview {...next} today={today} max={6} />}
      right={after && <Preview {...after} today={today} max={3} className="catat-later" />} />
  )
}

function watchConnection(changed) {
  window.addEventListener('online', changed)
  window.addEventListener('offline', changed)
  return () => { window.removeEventListener('online', changed); window.removeEventListener('offline', changed) }
}

/** The sheet cannot be loaded. `trouble`: 'offline', 'trying' or 'back' (see useTrouble). */
export function SheetTrouble({ trouble, onRetry }) {
  const online = useSyncExternalStore(watchConnection, () => navigator.onLine)
  const { say } = useMascot()
  const poke = useAnswer('kak', useMemo(() => cactusLines('putus', { online }), [online]))
  const failed = useAnswer('kak', SETS.belum)
  const asked = useRef(false)
  // the answer to a retry that did not work out
  useEffect(() => {
    if (trouble !== 'offline' || !asked.current) return
    asked.current = false
    failed()
  }, [trouble, failed])
  useEffect(() => { if (trouble === 'back') say(SETS.nyambung[0], 'kak') }, [trouble, say])

  function retry() {
    // without a connection the request would only wait
    if (!online) return failed()
    asked.current = true
    onRetry()
  }
  const awake = trouble !== 'offline'
  return (
    <Pause title={trouble === 'back' ? 'Nyambung lagi' : 'Lembar ini belum bisa dimuat'}
      line={trouble === 'trying' ? 'Sebentar, dicoba lagi.' : online ? 'Ada gangguan waktu ambil data. Yang sudah tersimpan aman.' : 'Koneksinya lagi putus. Yang sudah tersimpan aman.'}
      face={{ offline: 'datar', trying: 'penasaran', back: 'senang' }[trouble]} shut={!awake} pose={awake ? undefined : DOZING} label="Kaktus. Menunggu koneksi" poke={poke}
      left={<Waiting />}
      action={<button type="button" onClick={retry} disabled={awake} className={cn('pressable mt-3.5 inline-flex h-11 items-center self-start rounded-full bg-kon px-5 font-bold text-on-kon', awake && 'bg-kon-hover')}>{awake ? 'Mencoba...' : 'Coba lagi'}</button>} />
  )
}
