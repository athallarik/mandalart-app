import { useMemo, useState } from 'react'
import { Navigate } from 'react-router'
import { addDays, daysBetween, maxDate } from '@/domain/dates'
import { rowsForDate } from '@/domain/sheet'
import { isPeriodOver, periodSummary } from '@/domain/summary'
import { allActions } from '@/data/mappers'
import { useActiveMandalart, useLogs, useSuggestions, useSuggestionSync, useToday, useUpsertLog } from '@/data/hooks'
import { AccountMenu } from '@/app/AccountMenu'
import { formatDate } from '@/shared/lib/format'
import { useMediaQuery } from '@/shared/lib/useMediaQuery'
import { Button } from '@/shared/ui/Button'
import { Page } from '@/shared/ui/Page'
import { Skeleton } from '@/shared/ui/Skeleton'
import { PeriodSummary } from '@/features/archive/PeriodSummary'
import { ArchiveDialog } from '@/features/archive/ArchiveDialog'
import { useSheetMascot } from '@/features/log/useSheetMascot'
import { growthOf } from '@/features/mascot/growth'
import { AspectPanel } from './AspectPanel'
import { AddActionDialog, AspectDialog, GoalDialog } from './GridDialogs'
import { MandalartGrid } from './MandalartGrid'
import { SuggestionBanner } from './SuggestionBanner'
import { ZoomGrid } from './ZoomGrid'
import { buildGridModel } from './gridModel'
import { LOG_WINDOW_DAYS, leafLegend } from './layout'
import './grid.css'

export default function HomePage() {
  const today = useToday()
  const full = useMediaQuery('(min-width: 1200px)')
  const { data: tree, isLoading, isError, refetch } = useActiveMandalart()
  const from = tree ? maxDate(tree.periodStart, addDays(today, -(LOG_WINDOW_DAYS - 1))) : null
  const logs = useLogs(tree, from, today)
  const over = tree ? isPeriodOver(tree, today) : false
  // the whole period: the streak, and the recap once it is over
  const history = useLogs(tree, tree?.periodStart, tree ? (over ? tree.periodEnd : today) : null)
  const suggestions = useSuggestions(tree)
  useSuggestionSync(tree, logs.data ? logs.byAction : null, suggestions.data, today)
  const save = useUpsertLog(tree?.id)

  const [zoomed, setZoomed] = useState(null)
  const [picked, setPicked] = useState({ aspect: null, action: null })
  const [dialog, setDialog] = useState(null)

  const pendingRows = useMemo(() => (suggestions.data ?? []).filter((s) => s.resolved == null), [suggestions.data])
  const model = useMemo(() => tree && buildGridModel(tree, logs.byAction, {
    today, from: addDays(today, -6), to: today,
    pending: new Map(pendingRows.map((s) => [s.action_id, s.kind])),
  }), [tree, logs.byAction, today, pendingRows])
  const growth = useMemo(() => growthOf(tree, history.data, today), [tree, history.data, today])
  const groups = useMemo(() => (tree && !over ? rowsForDate(tree, today) : []), [tree, over, today])
  const tunas = useSheetMascot({ tree, groups, logsByAction: logs.byAction, date: today, today, growth, ready: Boolean(logs.data && history.data) && !over })
  const summary = over && history.data ? periodSummary(tree, history.byAction, { ...tree, today }) : null

  if (isLoading) return <Page><Skeleton className="mb-6 h-16 w-2/3" /><Skeleton className="aspect-square w-full max-w-3xl" /></Page>
  if (isError) return <Page title="Gagal memuat"><p className="text-muted">Periksa koneksi, lalu <button className="font-medium text-kon underline underline-offset-4" onClick={() => refetch()}>muat ulang</button>.</p></Page>
  if (!tree) return <Navigate to="/buat" replace />

  const actionsById = new Map(allActions(tree).map((a) => [a.id, a]))
  const banner = pendingRows.filter((s) => actionsById.has(s.action_id)).map((s) => ({ suggestion: s, action: actionsById.get(s.action_id) }))
  const slot = picked.aspect ?? model.aspects.findIndex((a) => a.title)
  const aspect = model.aspects[slot] ?? null
  const left = daysBetween(today, tree.periodEnd)

  const shared = {
    model, readOnly: over, selected: slot, selectedAction: picked.action,
    pot: { face: over ? 'smile' : tunas.face, onPoke: over ? undefined : tunas.poke, label: over ? undefined : tunas.label },
    onAspect: (a) => setPicked({ aspect: a.slot, action: null }),
    onAction: (cell, a) => {
      setPicked({ aspect: a.slot, action: cell.action.id })
      // on phones the row sits below the grid
      requestAnimationFrame(() => document.querySelector(`[data-action="${cell.action.id}"]`)?.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' }))
    },
    onAddAction: (a, s) => setDialog({ kind: 'add-action', aspect: a, slot: s }),
    onAddAspect: (s) => setDialog({ kind: 'aspect', slot: s }),
  }

  return (
    <main className="grid-page">
      <div className="min-w-0">
        <header className="grid-top">
          <div className="min-w-0 flex-1">
            <h1 className="text-[1.375rem] font-bold leading-[1.12] text-balance [overflow-wrap:anywhere] md:text-[1.625rem]">{tree.goal}</h1>
            <div className="flex flex-wrap items-center gap-x-4 text-[0.9375rem] text-muted">
              <p>{left >= 0 ? `${left} hari lagi, sampai ${formatDate(tree.periodEnd)}` : `Berakhir ${formatDate(tree.periodEnd)}`}</p>
              {!over && <button type="button" onClick={() => setDialog({ kind: 'goal' })} className="pressable inline-flex h-11 items-center underline underline-offset-4 hover:text-ink">Ubah tujuan</button>}
            </div>
          </div>
          <span className="md:hidden"><AccountMenu /></span>
        </header>
        <div className="px-3.5 pb-5 md:px-[18px]">
          {over && (
            <div className="mb-5 flex flex-col gap-4">
              <div className="card flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
                <p className="flex-1"><b>Periode ini sudah selesai.</b> Lihat ringkasannya, lalu mulai Mandalart berikutnya.</p>
                <Button onClick={() => setDialog({ kind: 'archive' })}>Arsipkan & mulai baru</Button>
              </div>
              {summary && <PeriodSummary tree={tree} summary={summary} />}
            </div>
          )}
          {!over && <div className="px-1"><SuggestionBanner items={banner} /></div>}
          {full ? <MandalartGrid {...shared} /> : <ZoomGrid {...shared} zoomed={zoomed} setZoomed={setZoomed} />}
        </div>
      </div>
      {!over && (
        <AspectPanel aspect={aspect} todayIds={new Set(groups.flatMap((g) => g.actions).map((a) => a.id))} logsByAction={logs.byAction} today={today} onLog={save}
          highlight={picked.action} line={tunas.line} onEdit={(a) => setDialog({ kind: 'aspect', slot: a.slot, aspect: a })}>
          {full && <p className="mx-3 mt-3 text-[0.9375rem] text-muted">{leafLegend('dalam 7 hari')}</p>}
          <section className="mx-3 mt-10 border-t-2 border-ink pt-4" aria-labelledby="akhiri">
            <h2 id="akhiri" className="font-bold">Akhiri periode lebih awal</h2>
            <p className="mb-3 mt-1 text-[0.9375rem] text-muted">Menghentikan seluruh Mandalart ini, bukan cuma satu aspek. Tidak bisa dibatalkan.</p>
            <Button variant="danger" onClick={() => setDialog({ kind: 'archive', early: true })}>Akhiri periode...</Button>
          </section>
        </AspectPanel>
      )}

      {dialog?.kind === 'archive' && <ArchiveDialog tree={tree} early={dialog.early} left={left} onClose={() => setDialog(null)} />}
      {dialog?.kind === 'add-action' && <AddActionDialog target={dialog} today={today} onClose={() => setDialog(null)} />}
      {dialog?.kind === 'aspect' && <AspectDialog mandalartId={tree.id} slot={dialog.slot} aspect={dialog.aspect} onClose={() => setDialog(null)}
        onRemoved={() => { setZoomed(null); setPicked({ aspect: null, action: null }) }} />}
      {dialog?.kind === 'goal' && <GoalDialog tree={tree} onClose={() => setDialog(null)} />}
    </main>
  )
}
