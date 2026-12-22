import { useMemo } from 'react'
import { formatNumber } from '@/shared/lib/format'
import { dayText, leafChart } from './leafChartModel'

/**
 * Each day as a leaf against the target line, on the ground the young leaf stands on (`children`).
 * Pointing at a day, or the arrow keys, pick it; the page spells it out below.
 * `next`: a target that starts tomorrow. `offer`: one that is only suggested.
 */
export function LeafChart({ series, unit, wide, next, offer, picked, onPick, onTouch, children }) {
  const [width, height, left] = wide ? [880, 340, 96] : [354, 170, 70]
  const c = useMemo(() => leafChart(series, { width, height, left, next, offer }), [series, width, height, left, next, offer])
  const numeric = c.targetY != null
  const hits = series.filter((p) => p.hit).length
  const at = series.findIndex((p) => p.date === picked)
  const size = wide ? 13 : 14

  // the top of a leaf on screen, for the eyes to follow
  const pick = (date, svg) => {
    const leaf = svg.querySelector(`[data-day="${date}"] .grow`)?.getBoundingClientRect()
    onPick(date, leaf && [leaf.left + leaf.width / 2, leaf.top])
  }
  const keys = (e) => {
    if (e.key === 'Escape') return onPick(null)
    const by = { ArrowLeft: -1, ArrowRight: 1 }[e.key]
    if (!by) return
    e.preventDefault()
    pick(series[at < 0 ? series.length - 1 : Math.max(0, Math.min(series.length - 1, at + by))].date, e.currentTarget)
  }

  return (
    <div className="leaf-chart">
      <div className="leaf-chart-days" role="slider" tabIndex={0} onKeyDown={keys} onBlur={() => onPick(null)}
        aria-label={`Hari di grafik. ${series.length} hari terakhir, ${hits} tercapai`}
        aria-valuemin={1} aria-valuemax={series.length} aria-valuenow={at < 0 ? series.length : at + 1} aria-valuetext={at < 0 ? 'Belum ada hari yang dipilih' : dayText(series[at], unit)}>
        <svg viewBox={`0 0 ${width} ${height + 46}`} className="block w-full overflow-visible" aria-hidden onPointerLeave={() => onPick(null)}>
          <path d={c.stem} fill="none" stroke="var(--done)" strokeWidth="5" strokeLinecap="round" />
          {c.days.map((d) => (
            <g key={d.date} data-day={d.date} transform={`translate(${d.x} ${height})`}>
              <g transform="rotate(3)"><g className="grow" style={{ transform: `scaleY(${d.scale})` }}><path d={c.shape} fill={d.date === picked ? 'var(--ink)' : d.hit ? 'var(--done-strong)' : 'var(--level-3)'} /></g></g>
              {!d.actual && !d.off && <circle cy="-5" r="3.5" fill="var(--surface)" stroke="var(--ink-muted)" strokeWidth="1.5" />}
              {d.tick && <text y="24" textAnchor="middle" fontSize={size} fill="var(--ink-muted)">{Number(d.date.slice(8))}</text>}
              <rect x={-c.gap / 2} y={-height} width={c.gap} height={height + 30} fill="transparent"
                onPointerEnter={(e) => pick(d.date, e.currentTarget.ownerSVGElement)}
                onPointerDown={(e) => { pick(d.date, e.currentTarget.ownerSVGElement); onTouch(d) }} />
            </g>
          ))}
          {numeric && (
            <g pointerEvents="none">
              <path d={c.line} fill="none" stroke="var(--ink)" strokeWidth="1.8" strokeDasharray="5 4" />
              {c.nextY != null && <Coming y={c.nextY} right={c.right} size={size}>{formatNumber(next)} besok</Coming>}
              {c.offerY != null && <Coming y={c.offerY} right={c.right} size={size} dashed>{formatNumber(offer)}?</Coming>}
            </g>
          )}
        </svg>
      </div>
      {children}
    </div>
  )
}

const Coming = ({ y, right, size, dashed, children }) => (
  <>
    <path d={`M${right - 58} ${y}H${right}`} stroke="var(--kon)" strokeWidth="3" strokeLinecap="round" strokeDasharray={dashed ? '4 5' : undefined} />
    <text x={right} y={y - 7} textAnchor="end" fontSize={size + 1} fontWeight="700" fill="var(--kon-hover)">{children}</text>
  </>
)
