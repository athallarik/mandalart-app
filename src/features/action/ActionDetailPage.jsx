import { useMemo, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router'
import { ArrowLeft, Pencil } from 'lucide-react'
import { addDays, daysInRange, maxDate, minDate, weekStart } from '@/domain/dates'
import { currentSchedule, scheduleLabel } from '@/domain/schedule'
import { consistency } from '@/domain/achievement'
import { isPeriodOver } from '@/domain/summary'
import { allActions } from '@/data/mappers'
import { useActiveMandalart, useLogs, useMandalart, useSuggestions, useToday } from '@/data/hooks'
import { formatDate, formatNumber } from '@/shared/lib/format'
import { Page } from '@/shared/ui/Page'
import { Section } from '@/shared/ui/Section'
import { Button } from '@/shared/ui/Button'
import { Segmented } from '@/shared/ui/Segmented'
import { Skeleton } from '@/shared/ui/Skeleton'
import { buildChartSeries, targetGrowth } from './chartModel'
import { StepChart } from './StepChart'
import { DayStrip } from './DayStrip'
import { MonthHeat } from './MonthHeat'
import { SuggestionCard } from './SuggestionCard'
import { EditActionDialog } from './EditActionDialog'

const pct = (v) => (v == null ? '—' : `${Math.round(v * 100)}%`)
const TYPE_LABEL = { numeric: 'Angka', boolean: 'Ya / tidak', milestone: 'Sekali jadi' }

export default function ActionDetailPage() {
  const { id } = useParams()
  const [params] = useSearchParams()
  const archivedId = params.get('m')
  const today = useToday()
  const active = useActiveMandalart()
  const archived = useMandalart(archivedId)
  const tree = archivedId ? archived.data : active.data
  const loading = archivedId ? archived.isLoading : active.isLoading
  const [range, setRange] = useState('30')
  const [editing, setEditing] = useState(false)

  const found = useMemo(() => {
    if (!tree) return null
    const action = allActions(tree).find((a) => a.id === id)
    const aspect = tree.aspects.find((a) => a.id === action?.aspectId)
    return action ? { action, aspect } : null
  }, [tree, id])

  const end = tree ? minDate(today, tree.periodEnd) : today
  const from = tree ? (range === '30' ? maxDate(tree.periodStart, addDays(end, -29)) : tree.periodStart) : null
  // whole weeks, so "3x seminggu" is judged on complete ones
  const logs = useLogs(tree, from && maxDate(tree.periodStart, weekStart(from)), end)
  const suggestions = useSuggestions(tree)

  if (loading) return <Page><Skeleton className="h-80" /></Page>
  if (!found) {
    return <Page title="Aksi tidak ditemukan"><Link to="/grid" className="font-medium text-kon underline underline-offset-4">Kembali ke Mandalart</Link></Page>
  }

  const { action, aspect } = found
  const readOnly = Boolean(archivedId) || Boolean(action.removedOn) || tree.status !== 'active' || isPeriodOver(tree, today)
  const byDate = logs.byAction.get(action.id) ?? new Map()
  const pending = !readOnly && (suggestions.data ?? []).find((s) => s.action_id === action.id && s.resolved == null)
  const growth = targetGrowth(action)
  const c7 = consistency(action, byDate, { from: addDays(end, -6), to: end, today })
  const c30 = consistency(action, byDate, { from: addDays(end, -29), to: end, today })

  return (
    <Page width="max-w-[70rem]">
      <Link to={archivedId ? `/arsip/${archivedId}` : '/grid'} className="mb-3 inline-flex h-11 items-center gap-2 font-semibold text-muted transition-[color] duration-150 hover:text-ink">
        <ArrowLeft className="size-4" aria-hidden />
        {aspect && <span className="numeral text-[1rem] text-kon" aria-hidden>{String(aspect.position + 1).padStart(2, '0')}</span>}
        {aspect?.title ?? 'Kembali'}
      </Link>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <p className="label text-muted">
            Aksi · {TYPE_LABEL[action.type]}{action.type !== 'milestone' && <> · {scheduleLabel(currentSchedule(action))}</>}
            {action.type === 'numeric' && <> · target sekarang <span className="tabular text-ink">{formatNumber(action.currentTarget)} {action.unit}</span></>}
            {action.removedOn && <> · dihapus {formatDate(action.removedOn)}</>}
          </p>
          <h1 className="display mt-1.5 text-[2.25rem] text-balance md:text-[2.75rem]">{action.title}</h1>
        </div>
        {!readOnly && <Button variant="secondary" size="sm" onClick={() => setEditing(true)}><Pencil className="size-4" strokeWidth={1.75} aria-hidden />Ubah aksi</Button>}
      </div>

      {pending && <div className="mb-6"><SuggestionCard suggestion={pending} action={action} today={today} /></div>}

      {action.type === 'milestone' ? (
        <Section title="Status">
          <p className="display text-[2rem]">{action.completedOn ? `Selesai ${formatDate(action.completedOn)}` : 'Belum selesai'}</p>
          <p className="mt-2 text-muted">Tandai selesai dari halaman Catat saat sudah tercapai.</p>
        </Section>
      ) : (
        <>
          <dl className="mb-6 grid grid-cols-2 gap-4 sm:grid-cols-3">
            <Stat label="Konsistensi 7 hari" value={pct(c7)} tone="text-done" />
            <Stat label="Konsistensi 30 hari" value={pct(c30)} />
            {growth && (
              <Stat label="Target" value={`${formatNumber(growth.from)} → ${formatNumber(growth.to)}`}
                note={growth.pct ? `${growth.pct > 0 ? '+' : ''}${Math.round(growth.pct * 100)}% sejak awal` : 'belum berubah'} />
            )}
          </dl>
          <div className="grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(16rem,1fr)]">
          <Section title={action.type === 'numeric' ? 'Target vs catatan' : 'Riwayat'}
            aside={<Segmented label="Rentang" size="sm" value={range} onChange={setRange}
              options={[{ value: '30', label: '30 hari' }, { value: 'all', label: 'Periode' }]} />}>
            {action.type === 'numeric'
              ? (
                <>
                  <StepChart series={buildChartSeries(action, byDate, from, end)} unit={action.unit} />
                  <p className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted">
                    <span className="flex items-center gap-1.5"><span className="h-[3px] w-4 rounded-full bg-kon" aria-hidden />Target</span>
                    <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-done" aria-hidden />Tercapai</span>
                    <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-full border-2 border-done" aria-hidden />Di bawah target</span>
                  </p>
                </>
              )
              : <DayStrip action={action} logsByDate={byDate} today={today} dates={daysInRange(from, end)} />}
          </Section>
          <section className="card p-5 md:p-6"><MonthHeat action={action} logsByDate={byDate} end={end} today={today} /></section>
          </div>
        </>
      )}

      {editing && <EditActionDialog action={action} today={today} onClose={() => setEditing(false)} />}
    </Page>
  )
}

function Stat({ label, value, note, tone }) {
  return (
    <div className="card p-4 md:p-5">
      <dt className="label text-muted">{label}</dt>
      <dd className={`numeral mt-2.5 text-[2.5rem] md:text-[3.25rem] ${tone ?? ''}`}>{value}</dd>
      {note && <dd className="mt-1 text-[0.8125rem] text-muted">{note}</dd>}
    </div>
  )
}
