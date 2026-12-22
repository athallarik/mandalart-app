import { Flower } from '@/features/characters/shapes'

/* drawn on a 320x36 box that is stretched to the width of its side */
const LIMB = 'M0 30C4 18 22 12 50 12C130 11 210 16 318 7C321 7 321 10 318 10C210 23 130 21 52 20C30 20 16 24 10 34Z'
const TWIGS = 'M110 19q8 2 16 9M196 18q9 2 18 10'
const LEAF = 'M0 0C5-10 18-13 28-6C20 6 8 7 0 0Z'
/** [how far along the limb, height, angle, colour] */
const LEAVES = [[40.6, 28, 20, 'var(--done)'], [58, 14, -32, 'var(--done)'], [66.9, 28, 18, 'var(--done-strong)'], [70, 16, 30, 'var(--done)'], [86, 11, -40, 'var(--done-strong)']]

const Wood = ({ color, className, style }) => (
  <svg className={className} style={style} viewBox="0 0 320 36" preserveAspectRatio="none">
    <path d={LIMB} fill={color} />
    <path d={TWIGS} fill="none" stroke={color} strokeWidth="3" strokeLinecap="round" />
  </svg>
)

/**
 * The limb an aspect grows on: it turns green from the stem as its actions are reached,
 * and carries leaves and a flower once all of them are. Decoration only, the count says it in words.
 */
export function Branch({ achieved, total }) {
  const ratio = total ? Math.min(1, achieved / total) : 0
  const full = ratio === 1
  return (
    <span className="dahan" data-full={full || undefined} aria-hidden>
      <Wood color="var(--level-2)" />
      <Wood color="var(--done)" className="dahan-isi" style={{ clipPath: `inset(0% ${Math.round((1 - ratio) * 100)}% 0% 0%)` }} />
      {LEAVES.map(([x, y, angle, color]) => (
        <svg key={x} className="dahan-daun" style={{ left: `${x}%`, top: y }} width="1" height="1">
          <g transform={`rotate(${angle})`}><path d={LEAF} fill={color} /></g>
        </svg>
      ))}
      <svg className="dahan-ujung" width="1" height="1">
        <circle r="4" fill="var(--level-2)" />
        <g transform="scale(0.8)"><g className="tn-bloom" data-on={full || undefined}><Flower /></g></g>
      </svg>
    </span>
  )
}
