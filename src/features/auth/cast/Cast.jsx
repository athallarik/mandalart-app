/**
 * The four characters on the sign-in page: a wall calendar with today's date, a young leaf,
 * a cactus and Tunas, in one scene so they can lean over each other.
 * Decorative only (aria-hidden); everything they show is also said in words by the form.
 */
import { Cactus, Pot, WallCalendar, YoungLeaf } from '@/features/characters/shapes'
import { faceOf } from './pose'

const month = new Intl.DateTimeFormat('id-ID', { month: 'long' })
const weekday = new Intl.DateTimeFormat('id-ID', { weekday: 'long' })

export function Cast({ view, startled, svgRef }) {
  const now = new Date()
  const face = (who) => faceOf(view, who, startled)
  return (
    <svg ref={svgRef} className="cast" viewBox="0 0 720 500" preserveAspectRatio="xMidYMax meet" aria-hidden="true" focusable="false">
      <g data-who="kal"><g transform="translate(285 500)"><g data-p="body"><WallCalendar layout="tall" face={face('kal')} day={now.getDate()} weekday={weekday.format(now)} month={month.format(now)} /></g></g></g>
      <g data-who="daun"><g transform="translate(446 500)"><g data-p="body"><YoungLeaf face={face('daun')} /></g></g></g>
      <g data-who="kak"><g transform="translate(590 500)"><g data-p="body"><Cactus face={face('kak')} shut={view === 'lihat'} spines="var(--level-1)" /></g></g></g>
      <g data-who="tun"><g transform="translate(130 500) scale(2.9)"><g data-p="body"><Pot face={face('tun')} sprout /></g></g></g>
    </svg>
  )
}
