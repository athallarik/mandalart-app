import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { ChevronLeft } from 'lucide-react'
import { minDate } from '@/domain/dates'
import { periodSummary } from '@/domain/summary'
import { useLogs, useMandalart, useNotes, useToday } from '@/data/hooks'
import { formatWeekday } from '@/shared/lib/format'
import { Section } from '@/shared/ui/Section'
import { useMediaQuery } from '@/shared/lib/useMediaQuery'
import { Page } from '@/shared/ui/Page'
import { Skeleton } from '@/shared/ui/Skeleton'
import { buildGridModel } from '@/features/grid/gridModel'
import { MandalartGrid } from '@/features/grid/MandalartGrid'
import { ZoomGrid } from '@/features/grid/ZoomGrid'
import { leafLegend } from '@/features/grid/layout'
import { PeriodSummary } from './PeriodSummary'

export default function ArchiveViewPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const today = useToday()
  const desktop = useMediaQuery('(min-width: 1400px)')
  const [zoomed, setZoomed] = useState(null)
  const { data: tree, isLoading } = useMandalart(id)
  const end = tree ? minDate(minDate(tree.periodEnd, tree.archivedOn ?? tree.periodEnd), today) : null
  const logs = useLogs(tree, tree?.periodStart, end)

  const notes = useNotes(id)

  const model = useMemo(() => tree && buildGridModel(tree, logs.byAction, { today: end, from: tree.periodStart, to: end }), [tree, logs.byAction, end])
  const summary = useMemo(() => tree && periodSummary(tree, logs.byAction, { ...tree, today }), [tree, logs.byAction, today])

  if (isLoading || logs.isLoading) return <Page width="max-w-[85rem]"><Skeleton className="h-96" /></Page>
  if (!tree) return <Page title="Arsip tidak ditemukan"><Link to="/arsip" className="font-medium text-kon underline underline-offset-4">Kembali ke Arsip</Link></Page>

  const handlers = { onAction: (cell) => navigate(`/aksi/${cell.action.id}?m=${tree.id}`), onAddAction: () => {}, onAddAspect: () => {} }

  return (
    <Page width="max-w-[85rem]">
      <Link to="/arsip" className="-ml-1.5 mb-3 inline-flex h-11 items-center gap-1 font-bold"><ChevronLeft className="size-5" aria-hidden />Arsip</Link>
      <p className="label text-muted">Arsip</p>
      <h1 className="display mb-8 mt-1.5 text-[2.25rem] text-balance md:text-[3rem]">{tree.goal}</h1>
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start">
        <div>
          {desktop ? <MandalartGrid model={model} readOnly {...handlers} /> : <ZoomGrid span="sepanjang periode" model={model} zoomed={zoomed} setZoomed={setZoomed} readOnly {...handlers} />}
          {desktop && <p className="mt-4 text-[0.9375rem] text-muted">{leafLegend('sepanjang periode')}</p>}
        </div>
        <div className="flex flex-col gap-4">
          <PeriodSummary tree={tree} summary={summary} />
          {notes.byDate.size > 0 && (
            <Section title="Jurnal harian" aside={<span className="text-xs font-semibold text-muted">{notes.byDate.size} hari</span>}>
              <ol className="-mt-2 max-h-[28rem] divide-y divide-rule overflow-y-auto" tabIndex={0} aria-label="Jurnal harian">
                {[...notes.byDate].sort(([a], [b]) => b.localeCompare(a)).map(([d, body]) => (
                  <li key={d} className="py-3">
                    <p className="label text-muted">{formatWeekday(d)}</p>
                    <p className="mt-1 whitespace-pre-wrap break-words text-[0.9375rem]">{body}</p>
                  </li>
                ))}
              </ol>
            </Section>
          )}
        </div>
      </div>
    </Page>
  )
}
