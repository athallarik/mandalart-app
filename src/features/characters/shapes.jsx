/**
 * The bodies, drawn with the feet at 0,0. `data-p` marks what the springs move.
 * The sign-in page puts all four in one scene; Character.jsx draws one at a time.
 */
import { Face } from './Face'

const HALF = 94
const PAGE = 47

/** Which page of the wall calendar holds what, counted from the floor. */
const LAYOUTS = {
  // sign-in: tall, so it can bend over the others
  tall: { pages: 8, number: 2, weekday: 1, face: 6, weekdayText: { y: 4, fontSize: 20, fontWeight: 600, fill: 'var(--ink-muted)' } },
  page: { pages: 6, number: 1, weekday: 0, face: 4, weekdayText: { y: -12, fontSize: 27, fontWeight: 700, fill: 'var(--ink)' } },
}

/** `turning`: the number on the page that is being turned. */
export function WallCalendar({ layout = 'page', i = 0, ...p }) {
  const { paper = 'var(--surface)', face, shut, day, turning, weekday, month } = p
  const l = LAYOUTS[layout]
  const top = i === l.pages - 1
  const number = { className: 'numeral', x: 0, y: 8, textAnchor: 'middle', fontSize: 136, fill: 'var(--ink)' }
  return (
    <>
      <path d={`M-${HALF} 3V-${PAGE}${top ? 'q0-10 10-10H84q10 0 10 10' : `V${-PAGE - 9}H${HALF}`}V3Z`} fill={paper} />
      {!top && <g transform={`translate(0 ${-PAGE})`}><g data-p="seg"><WallCalendar layout={layout} i={i + 1} {...p} /></g></g>}
      {top && (
        <>
          <path d={`M-${HALF} -18V-${PAGE}q0-10 10-10H84q10 0 10 10V-18Z`} fill="var(--ink)" />
          <circle cx="-52" cy="-38" r="6" fill="var(--level-2)" />
          <circle cx="52" cy="-38" r="6" fill="var(--level-2)" />
          <text x="0" y="-31" textAnchor="middle" fontSize="19" fontWeight="700" fill="var(--surface)">{month}</text>
        </>
      )}
      {i === l.face && <g transform="translate(0 -14)"><Face face={face} shut={shut} gap={10.5} scale={2.5} /></g>}
      {i === l.number && <text data-p="page" {...number}>{day}</text>}
      {i === l.number && turning != null && (
        <g data-p="flap" style={{ visibility: 'hidden' }}>
          <path d={`M-${HALF} 12V-92H${HALF}V12Z`} fill={paper} />
          <text {...number}>{turning}</text>
        </g>
      )}
      {i === l.weekday && <text x="0" textAnchor="middle" {...l.weekdayText}>{weekday}</text>}
    </>
  )
}

/** For 48 to 96 px: only the band, the eyes and the date. */
export function SmallCalendar({ paper = 'var(--surface)', face, shut, day, turning }) {
  const number = { className: 'numeral', x: 0, y: -5, textAnchor: 'middle', fontSize: 46, fill: 'var(--ink)' }
  return (
    <>
      <path d="M-31 1V-66q0-6 6-6H25q6 0 6 6V1Z" fill={paper} />
      <text data-p="page" {...number}>{day}</text>
      <g data-p="flap" style={{ visibility: 'hidden' }}>
        <path d="M-31 1V-40H31V1Z" fill={paper} />
        <text {...number}>{turning}</text>
      </g>
      <path d="M-31 -61V-66q0-6 6-6H25q6 0 6 6V-61Z" fill="var(--ink)" />
      <circle cx="-17" cy="-66.5" r="2.3" fill="var(--level-2)" />
      <circle cx="17" cy="-66.5" r="2.3" fill="var(--level-2)" />
      <g transform="translate(0 -51)"><Face face={face} shut={shut} gap={9} scale={1} /></g>
    </>
  )
}

const LEAF_PAGE = 44

function Stem({ i, face, shut }) {
  if (i === 3) {
    return (
      <>
        <path d="M0 0C-60-22-72-92 0-142C72-92 60-22 0 0Z" fill="var(--done)" />
        <path d="M0 0V-34M0-104V-128" stroke="var(--level-3)" strokeWidth="4" strokeLinecap="round" />
        <g transform="translate(0 -72)"><Face face={face} shut={shut} gap={8.5} scale={2.3} /></g>
      </>
    )
  }
  return (
    <>
      <path d={`M0 2V${-LEAF_PAGE}`} stroke="var(--done)" strokeWidth="10" strokeLinecap="round" />
      {i > 0 && <g transform={`translate(0 -20) scale(${i === 1 ? 1 : -1} 1)`}><path d="M0 0C6-15 22-21 41-12C33 7 14 10 0 0Z" fill="var(--level-3)" /></g>}
      <g transform={`translate(0 ${-LEAF_PAGE})`}><g data-p="seg"><Stem i={i + 1} face={face} shut={shut} /></g></g>
    </>
  )
}

export function YoungLeaf({ face, shut }) {
  return (
    <>
      <g transform="translate(0 -62)"><Stem i={0} face={face} shut={shut} /></g>
      <path d="M-38 -58H38L31 -6Q30 0 24 0H-24Q-30 0 -31 -6Z" fill="var(--ink-muted)" />
      <rect x="-44" y="-68" width="88" height="17" rx="6" fill="var(--ink-muted)" />
    </>
  )
}

const PETALS = [[0, -9], [8.6, -2.8], [5.3, 7.3], [-5.3, 7.3], [-8.6, -2.8]]

export function Flower() {
  return (
    <>
      <g data-p="petals" fill="var(--sun)">{PETALS.map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="7" />)}</g>
      <circle r="5" fill="var(--kon)" />
    </>
  )
}

const SPINES = [[-73, -60, -11, -3], [-76, -96, -11, -6], [-60, -134, -8, -8], [73, -60, 11, -3], [76, -96, 11, -6], [60, -134, 8, -8]]

export function Cactus({ face, shut, spines = 'var(--level-3)' }) {
  return (
    <>
      {SPINES.map(([x, y, dx, dy]) => <path key={`${x}${y}`} d={`M${x} ${y}l${dx} ${dy}`} stroke={spines} strokeWidth="3" strokeLinecap="round" />)}
      <path d="M-60 0C-92 -40-88 -168 0 -168S92 -40 60 0Z" fill="var(--level-4)" />
      <path d="M-32 -6C-52 -50-50 -118-22 -156M32 -6C52 -50 50 -118 22 -156M0 -10V-34M0 -128V-158" fill="none" stroke="var(--done)" strokeWidth="5" strokeLinecap="round" />
      <g transform="translate(6 -172) scale(1.9)"><Flower /></g>
      <g transform="translate(0 -88)"><Face face={face} gap={11} scale={2.3} light shut={shut} /></g>
    </>
  )
}

const SPROUT = 'M0 0C6-15 22-21 41-12C33 7 14 10 0 0Z'

/** The terracotta pot. On Catat the stem of the sheet grows out of it; elsewhere it may carry a sprout. */
export function Pot({ face, shut, sprout = false }) {
  return (
    <g transform="translate(-60 -147)">
      {sprout && (
        <>
          <path d="M60 96V64" stroke="var(--done)" strokeWidth="5" strokeLinecap="round" />
          <g transform="translate(60 80) scale(.62)"><path d={SPROUT} fill="var(--level-4)" /></g>
          <g transform="translate(60 67) scale(-.92 .92)"><path d={SPROUT} fill="var(--done)" /></g>
        </>
      )}
      <path d="M33 104H87L81 141Q80 147 74 147H46Q40 147 39 141Z" fill="var(--kon)" />
      <rect x="27" y="92" width="66" height="15" rx="5" fill="var(--kon)" />
      <path d="M34 107H86L85.3 111H34.7Z" fill="var(--ink)" fillOpacity=".22" />
      <g transform="translate(60 122)"><Face face={face} shut={shut} gap={10} scale={1} /></g>
    </g>
  )
}
