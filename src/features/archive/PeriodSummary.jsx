import { formatDate, formatNumber } from '@/shared/lib/format'
import { Section } from '@/shared/ui/Section'

const pct = (v) => `${Math.round(v * 100)}%`

/** Whole-period recap. `summary` comes from periodSummary(). */
export function PeriodSummary({ tree, summary, heading = 'Ringkasan periode' }) {
  const { bestAspect, worstAspect, topGrowth, daysLogged, longestStreak } = summary
  const end = tree.archivedOn && tree.archivedOn < tree.periodEnd ? tree.archivedOn : tree.periodEnd
  return (
    <Section title={heading} aside={<span className="text-xs font-semibold text-muted">{formatDate(tree.periodStart)} – {formatDate(end)}</span>}>
      <dl className="grid grid-cols-2 gap-x-4 gap-y-6">
        <Item label="Hari mencatat" value={daysLogged} unit="hari" />
        <Item label="Beruntun terpanjang" value={longestStreak} unit="hari" />
        {bestAspect && <Item label="Paling konsisten" text={bestAspect.title} note={pct(bestAspect.pct)} />}
        {worstAspect && <Item label="Perlu perhatian" text={worstAspect.title} note={pct(worstAspect.pct)} />}
      </dl>
      {topGrowth.length > 0 && (
        <div className="mt-8">
          <h3 className="label text-muted">Target yang paling naik</h3>
          <ul className="mt-2 divide-y divide-rule border-t border-rule">
            {topGrowth.map(({ action, pct: p }) => (
              <li key={action.id} className="flex items-baseline justify-between gap-3 py-3">
                <span className="min-w-0 truncate font-semibold">{action.title}</span>
                <span className="shrink-0 text-sm text-muted tabular">
                  {formatNumber(action.targetHistory[0].target)} → <span className="text-ink">{formatNumber(action.currentTarget)}</span> {action.unit}
                  <span className="numeral ml-2 text-[1rem] text-done">+{Math.round(p * 100)}%</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Section>
  )
}

function Item({ label, value, unit, text, note }) {
  return (
    <div className="rounded-[var(--radius-control)] bg-paper p-3">
      <dt className="label text-muted">{label}</dt>
      {text
        ? <dd className="mt-2 text-lg font-bold leading-tight">{text}</dd>
        : <dd className="mt-2 flex items-baseline gap-1"><span className="numeral text-[2.25rem]">{value}</span><span className="label text-muted">{unit}</span></dd>}
      {note && <dd className="numeral mt-1 text-[1.125rem] text-muted">{note}</dd>}
    </div>
  )
}
