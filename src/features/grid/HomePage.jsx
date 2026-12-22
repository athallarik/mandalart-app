import { useMemo, useState } from 'react'
import { Navigate, useNavigate } from 'react-router'
import { addDays, maxDate } from '@/domain/dates'
import { allActions } from '@/data/mappers'
import { useActiveMandalart, useLogs, useSuggestions, useSuggestionSync, useToday } from '@/data/hooks'
import { useMediaQuery } from '@/shared/lib/useMediaQuery'
import { Page } from '@/shared/ui/Page'
import { Skeleton } from '@/shared/ui/Skeleton'
import { buildGridModel } from './gridModel'
import { LOG_WINDOW_DAYS } from './layout'
import { MandalartGrid } from './MandalartGrid'
import { MobileGrid } from './MobileGrid'
import { GridHeader } from './GridHeader'
import { SuggestionBanner } from './SuggestionBanner'
import { TodayCard } from './TodayCard'
import { QuickLog } from './QuickLog'
import { growthOf } from '@/features/mascot/growth'
import { TunasCard } from '@/features/mascot/TunasCard'
import { AddActionDialog, AspectSummaryDialog, AspectTitleDialog } from './GridDialogs'
import { isPeriodOver, periodSummary } from '@/domain/summary'
import { Button } from '@/shared/ui/Button'
import { PeriodSummary } from '@/features/archive/PeriodSummary'
import { ArchiveDialog } from '@/features/archive/ArchiveDialog'

export default function HomePage() {
  const today = useToday()
  const navigate = useNavigate()
  const desktop = useMediaQuery('(min-width: 768px)')
  const { data: tree, isLoading, isError, refetch } = useActiveMandalart()
  const from = tree ? maxDate(tree.periodStart, addDays(today, -(LOG_WINDOW_DAYS - 1))) : null
  const logs = useLogs(tree, from, today)
  const over = tree ? isPeriodOver(tree, today) : false
  const fullLogs = useLogs(over ? tree : null, tree?.periodStart, tree?.periodEnd)
  const suggestions = useSuggestions(tree)
  useSuggestionSync(tree, logs.data ? logs.byAction : null, suggestions.data, today)

  const [zoomed, setZoomed] = useState(null)
  const [dialog, setDialog] = useState(null)

  const pendingRows = useMemo(() => (suggestions.data ?? []).filter((s) => s.resolved == null), [suggestions.data])
  const model = useMemo(() => tree && buildGridModel(tree, logs.byAction, {
    today, from: addDays(today, -6), to: today,
    pending: new Map(pendingRows.map((s) => [s.action_id, s.kind])),
  }), [tree, logs.byAction, today, pendingRows])
  const growth = useMemo(() => growthOf(tree, logs.data, today), [tree, logs.data, today])

  const summary = over && fullLogs.data ? periodSummary(tree, fullLogs.byAction, { ...tree, today }) : null

  if (isLoading) return <Page><Skeleton className="mb-6 h-16 w-2/3" /><Skeleton className="aspect-square w-full max-w-3xl" /></Page>
  if (isError) return <Page title="Gagal memuat"><p className="text-muted">Periksa koneksi, lalu <button className="font-medium text-kon underline underline-offset-4" onClick={() => refetch()}>muat ulang</button>.</p></Page>
  if (!tree) return <Navigate to="/buat" replace />

  const actionsById = new Map(allActions(tree).map((a) => [a.id, a]))
  const banner = pendingRows.filter((s) => actionsById.has(s.action_id)).map((s) => ({ suggestion: s, action: actionsById.get(s.action_id) }))

  const handlers = {
    onAction: (cell) => navigate(`/aksi/${cell.action.id}`),
    onAspect: (aspect) => setDialog({ kind: 'aspect', aspect }),
    onAddAction: (aspect, slot) => setDialog({ kind: 'add-action', aspect, slot }),
    onAddAspect: (slot) => setDialog({ kind: 'aspect-title', slot }),
  }

  const grid = desktop
    ? <MandalartGrid model={model} readOnly={over} {...handlers} />
    : <MobileGrid model={model} zoomed={zoomed} setZoomed={setZoomed} readOnly={over} {...handlers} />

  return (
    <Page width="max-w-[85rem]">
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem] xl:grid-cols-[minmax(0,1fr)_22.5rem] lg:gap-10">
        <div className="flex min-w-0 flex-col gap-5 lg:col-start-1">
          <GridHeader tree={tree} today={today} />
          <div className="flex flex-col gap-4 lg:hidden">
            {over ? null : <TodayCard model={model} streak={growth.streak} />}
            {!over && <SuggestionBanner items={banner} />}
          </div>
          {over && (
            <div className="flex flex-col gap-4">
              <div className="flex flex-col gap-3 rounded-[var(--radius-panel)] border-2 border-kon bg-surface p-4 sm:flex-row sm:items-center">
                <p className="flex-1"><span className="font-bold">Periode ini sudah selesai.</span> <span className="text-muted">Lihat ringkasannya, lalu mulai Mandalart berikutnya.</span></p>
                <Button onClick={() => setDialog({ kind: 'archive' })}>Arsipkan & mulai baru</Button>
              </div>
              {summary && <PeriodSummary tree={tree} summary={summary} />}
            </div>
          )}
          {grid}
          <Legend />
        </div>
        <aside className="hidden flex-col gap-4 lg:sticky lg:top-24 lg:flex lg:self-start">
          {!over && <TodayCard model={model} streak={growth.streak} />}
          {!over && <QuickLog tree={tree} logsByAction={logs.byAction} today={today} />}
          {!over && <SuggestionBanner items={banner} />}
          <TunasCard growth={growth} />
          {!over && (
            <Button variant="quiet" size="sm" className="self-start" onClick={() => setDialog({ kind: 'archive', early: true })}>Akhiri periode lebih awal</Button>
          )}
        </aside>
      </div>
      {!over && (
        <div className="mt-10 flex justify-center lg:hidden">
          <Button variant="quiet" size="sm" onClick={() => setDialog({ kind: 'archive', early: true })}>Akhiri periode lebih awal</Button>
        </div>
      )}

      {dialog?.kind === 'archive' && <ArchiveDialog tree={tree} early={dialog.early} onClose={() => setDialog(null)} />}
      {dialog?.kind === 'add-action' && <AddActionDialog target={dialog} today={today} onClose={() => setDialog(null)} />}
      {dialog?.kind === 'aspect-title' && <AspectTitleDialog mandalartId={tree.id} slot={dialog.slot} initial={dialog.initial} onClose={() => setDialog(null)} />}
      {dialog?.kind === 'aspect' && (
        <AspectSummaryDialog aspect={dialog.aspect} onClose={() => setDialog(null)}
          onRename={() => setDialog({ kind: 'aspect-title', slot: dialog.aspect.slot, initial: dialog.aspect.title })} />
      )}
    </Page>
  )
}

function Legend() {
  return (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-muted">
      <span className="flex items-center gap-2">
        Konsistensi 7 hari
        <span className="flex gap-0.5" aria-hidden>{[1, 2, 3, 4].map((l) => <span key={l} data-level={l} className="dye size-3 rounded-[3px]" />)}</span>
        <span className="sr-only">: makin hijau makin konsisten</span>
      </span>
      <span className="flex items-center gap-2"><span className="size-3 rounded-[3px] shadow-[inset_0_0_0_2px_var(--done)]" aria-hidden />Tercapai hari ini</span>
    </div>
  )
}
