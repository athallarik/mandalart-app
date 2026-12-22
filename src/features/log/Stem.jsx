import { Bloom } from '@/features/mascot/TunasPot'

const H = 2000
const WAVE = `M7 ${H}${Array.from({ length: H / 40 }, (_, i) => `q${i % 2 ? 6 : -6} -20 0 -40`).join('')}`

const Wave = ({ color, width }) => (
  <svg width="14" height={H} viewBox={`0 0 14 ${H}`} aria-hidden><path d={WAVE} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" /></svg>
)

/**
 * The stem from the pot to the top of the sheet; it turns green from the bottom as the day fills.
 * Two opposite moves (mask down, drawing up) reveal it without stretching, using transforms only.
 */
export function Stem({ ratio, full }) {
  const hidden = (1 - Math.max(0.04, Math.min(1, ratio))) * 100
  return (
    <>
      <div className="stem" aria-hidden>
        <Wave color="var(--level-2)" width={4} />
        <div className="stem-mask grow" style={{ transform: `translateY(${hidden}%)` }}>
          <div className="stem-mask grow" style={{ transform: `translateY(${-hidden}%)` }}><Wave color="var(--done)" width={6} /></div>
        </div>
      </div>
      <svg className="stem-bloom" width="44" height="44" viewBox="-22 -22 44 44" aria-hidden><g transform="scale(1.25)"><Bloom open={full} /></g></svg>
    </>
  )
}
