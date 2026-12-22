import { CartesianGrid, ComposedChart, Line, ResponsiveContainer, Scatter, Tooltip, XAxis, YAxis } from 'recharts'
import { formatNumber, formatShortDate } from '@/shared/lib/format'

function Dot({ cx, cy, payload }) {
  if (payload.actual == null || cx == null) return null
  const hit = payload.target != null && payload.actual >= payload.target
  return <circle cx={cx} cy={cy} r={5} fill={hit ? 'var(--done)' : 'var(--surface)'} stroke="var(--done)" strokeWidth={2} />
}

function Tip({ active, payload, unit }) {
  if (!active || !payload?.length) return null
  const p = payload[0].payload
  return (
    <div className="rounded-[var(--radius-control)] border border-rule bg-surface px-3 py-2 text-sm shadow-[var(--shadow-card)]">
      <p className="font-medium">{formatShortDate(p.date)}</p>
      <p className="tabular text-muted">Target {formatNumber(p.target)} {unit}</p>
      <p className="tabular">{p.actual == null ? 'Tidak dicatat' : `Tercatat ${formatNumber(p.actual)} ${unit}`}</p>
    </div>
  )
}

/** Target as a stepped line, logged values as dots (filled = reached). */
export function StepChart({ series, unit }) {
  const ticks = series.length > 12 ? series.filter((_, i) => i % Math.ceil(series.length / 6) === 0).map((p) => p.date) : undefined
  return (
    <div className="h-64 w-full" role="img" aria-label={`Grafik target dan hasil harian dalam ${unit ?? ''}`}>
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={series} margin={{ top: 8, right: 8, bottom: 0, left: -12 }}>
          <CartesianGrid vertical={false} stroke="var(--rule)" />
          <XAxis dataKey="date" ticks={ticks} tickFormatter={formatShortDate} tick={{ fill: 'var(--ink-muted)', fontSize: 12 }} axisLine={false} tickLine={false} minTickGap={12} />
          <YAxis tick={{ fill: 'var(--ink-muted)', fontSize: 12 }} axisLine={false} tickLine={false} allowDecimals width={44} />
          <Tooltip content={<Tip unit={unit} />} cursor={{ stroke: 'var(--rule-strong)' }} isAnimationActive={false} />
          <Line type="stepAfter" dataKey="target" stroke="var(--kon)" strokeWidth={2.5} dot={false} isAnimationActive={false} />
          <Scatter dataKey="actual" shape={<Dot />} isAnimationActive={false} />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  )
}
