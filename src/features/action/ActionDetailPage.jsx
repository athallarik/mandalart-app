import { lazy, Suspense, useMemo, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router'
import { ChevronLeft } from 'lucide-react'
import { addDays, daysBetween, maxDate, minDate, weekStart } from '@/domain/dates'
import { currentSchedule, isOptional, isScheduled, scheduleLabel } from '@/domain/schedule'
import { consistency, isAchieved } from '@/domain/achievement'
import { rowsForDate, weekProgress } from '@/domain/sheet'
import { isPeriodOver } from '@/domain/summary'
import { targetOn } from '@/domain/targets'
import { bestWeekday } from '@/domain/upcoming'
import { allActions } from '@/data/mappers'
import { useActiveMandalart, useLogs, useMandalart, useSuggestions, useToday, useUpsertLog } from '@/data/hooks'
import { AccountMenu } from '@/app/AccountMenu'
import { formatDate, formatNumber, formatPct } from '@/shared/lib/format'
import { useMediaQuery } from '@/shared/lib/useMediaQuery'
import { Page } from '@/shared/ui/Page'
import { Segmented } from '@/shared/ui/Segmented'
import { Skeleton } from '@/shared/ui/Skeleton'
import { SheetRow } from '@/features/log/SheetRow'
import { TunasLine } from '@/features/log/TunasLine'
import { useSheetMascot } from '@/features/log/useSheetMascot'
import { Character } from '@/features/characters/Character'
import { dayLines, keepLines, leafLines, offerLines } from '@/features/characters/lines'
import { useAnswer } from '@/features/characters/useAnswer'
import { useMascot } from '@/features/mascot/mascotContext'
import { growthOf } from '@/features/mascot/growth'
import { buildChartSeries, targetGrowth } from './chartModel'
import { LeafChart } from './LeafChart'
import { dayText } from './leafChartModel'
import { MonthHeat } from './MonthHeat'
import { SuggestionCard } from './SuggestionCard'
import { EditActionDialog } from './EditActionDialog'
import './action.css'

// the charting library is only needed for the whole-period view
const StepChart = lazy(() => import('./StepChart').then((m) => ({ default: m.StepChart })))

export default function ActionDetailPage() {
  const { id } = useParams()
  const [params] = useSearchParams()
  const archivedId = params.get('m')
  const today = useToday()
  const wide = useMediaQuery('(min-width: 900px)')
  const active = useActiveMandalart()
  const archived = useMandalart(archivedId)
  const tree = archivedId ? archived.data : active.data
  const loading = archivedId ? archived.isLoading : active.isLoading
  const [range, setRange] = useState('recent')
  const [editing, setEditing] = useState(false)
  const [picked, setPicked] = useState(null)
  const [reaching, setReaching] = useState(false)
  const [beaming, setBeaming] = useState(false)
  const { moment, say, stage } = useMascot()

  const found = useMemo(() => {
    if (!tree) return null
    const action = allActions(tree).find((a) => a.id === id)
    const aspect = tree.aspects.find((a) => a.id === action?.aspectId)
    return action ? { action, aspect } : null
  }, [tree, id])

  const live = Boolean(tree) && !archivedId && tree.status === 'active' && !isPeriodOver(tree, today)
  const end = tree ? minDate(today, tree.periodEnd) : today
  const recent = tree ? maxDate(tree.periodStart, addDays(end, -29)) : null
  // whole weeks, so "3x seminggu" is judged on complete ones
  const logs = useLogs(tree, recent && maxDate(tree.periodStart, weekStart(recent)), end)
  const history = useLogs(tree, tree?.periodStart, end)
  const suggestions = useSuggestions(tree)
  const save = useUpsertLog(tree?.id)

  // today's sheet, so ticking the action here counts like ticking it in Catat
  const groups = useMemo(() => (live ? rowsForDate(tree, today) : []), [live, tree, today])
  const growth = useMemo(() => growthOf(live ? tree : null, history.data, today), [live, tree, history.data, today])
  // logging here still counts for the streak and the full sheet, so those moments are heard here too
  useSheetMascot({ tree, groups, logsByAction: logs.byAction, date: today, today, growth, ready: live && Boolean(logs.data && history.data) })

  if (loading) return <Page><Skeleton className="h-80" /></Page>
  if (!found) {
    return <Page title="Aksi tidak ditemukan"><Link to="/grid" className="font-medium text-kon underline underline-offset-4">Kembali ke Grid</Link></Page>
  }

  const { action, aspect } = found
  const numeric = action.type === 'numeric'
  const milestone = action.type === 'milestone'
  const readOnly = !live || Boolean(action.removedOn)
  const all = range === 'all'
  const byDate = (all ? history : logs).byAction.get(action.id) ?? new Map()
  const recentLogs = logs.byAction.get(action.id) ?? new Map()
  const pending = !readOnly && (suggestions.data ?? []).find((s) => s.action_id === action.id && s.resolved == null)
  const change = targetGrowth(action)
  const last = (n) => consistency(action, recentLogs, { from: addDays(end, 1 - n), to: end, today })
  const listed = !readOnly && groups.some((g) => g.actions.some((a) => a.id === action.id))
  const from = maxDate(tree.periodStart, addDays(end, wide ? -29 : -13))
  const series = buildChartSeries(action, byDate, all ? tree.periodStart : from, end).map((p) => {
    const log = byDate.get(p.date)
    const hit = isAchieved(action, log, p.date)
    return { ...p, actual: numeric ? p.actual : hit ? 1 : null, hit, off: !hit && (!isScheduled(action, p.date) || isOptional(action, p.date)) }
  })
  const unit = action.unit ?? ''
  const tomorrow = numeric && !readOnly ? targetOn(action.targetHistory, addDays(today, 1)) : null
  const next = tomorrow !== targetOn(action.targetHistory, today) ? tomorrow : null

  const known = leafLines({
    days: daysBetween(maxDate(tree.periodStart, action.createdOn), end) + 1, last7: milestone ? null : last(7), last30: milestone ? null : last(30),
    change, unit, bestDay: bestWeekday(action, history.byAction.get(action.id) ?? new Map(), { from: tree.periodStart, to: end }),
  })
  const goal = numeric ? targetOn(action.targetHistory, end) ?? action.currentTarget : null
  const offer = pending ? Number(pending.to_target) : null
  const day = series.find((p) => p.date === picked)
  const reached = isAchieved(action, recentLogs.get(today), today)

  function pick(date, target) {
    setPicked(date)
    stage?.look(date ? target : null, 0)
  }
  // a tap on a reached day is worth a word; an empty one is only read out
  function touchDay(d) {
    const said = dayLines(d)
    if (said) say(said[Number(d.date.slice(8)) % said.length], 'daun')
  }

  const facing = beaming || moment ? (moment?.face === 'wow' ? 'kaget' : 'senang')
    : day ? (day.hit ? (day.target != null && day.actual > day.target ? 'senang' : 'senyum') : 'penasaran') : pending ? 'penasaran' : 'senyum'
  const pose = { bend: day ? 3 : 0, lean: day || reaching ? 2 : 0, tall: reaching || (next != null && next > goal) ? 0.05 : 0 }
  const leaf = (className) => (
    <LeafHost className={className} face={facing} pose={pose} onRelease={() => { setBeaming(true); setTimeout(() => setBeaming(false), 900) }}
      lines={pending ? [...offerLines({ kind: pending.kind, from: formatNumber(goal), to: formatNumber(offer) }).slice(1), ...known] : known} />
  )

  const chart = !milestone && (
    <section aria-labelledby="chart">
      <div className="mb-5 flex items-center justify-between gap-3">
        <h2 id="chart" className="text-[1.125rem] font-bold leading-tight">{numeric ? 'Hasil dibanding target' : 'Hari yang tercapai'}</h2>
        {numeric && <Segmented label="Rentang" size="sm" value={range} onChange={(r) => { pick(null); setRange(r) }}
          options={[{ value: 'recent', label: wide ? '30 hari' : '14 hari' }, { value: 'all', label: 'Periode' }]} />}
      </div>
      {all ? (
        <div className="flex items-end gap-3">
          {leaf('action-leaf-beside')}
          <div className="min-w-0 flex-1"><Suspense fallback={<Skeleton className="h-64" />}><StepChart series={series} unit={action.unit} /></Suspense></div>
        </div>
      ) : (
        <LeafChart series={series} unit={unit} wide={wide} next={next} offer={offer} picked={picked} onPick={pick} onTouch={touchDay}>{leaf('action-leaf')}</LeafChart>
      )}
      <p className={day ? 'action-read font-semibold' : 'action-read text-muted'}>
        {day ? dayText(day, unit) : !numeric ? 'Tiap daun satu hari yang tercapai.'
          : `${all ? 'Garis' : 'Garis putus-putus'} itu target${next != null ? `, ${formatNumber(next)} ${unit} mulai besok` : ` ${formatNumber(goal)} ${unit}`}. ${all ? 'Titik penuh' : 'Daun gelap'} artinya tercapai.`}
      </p>
      <TunasLine who={null} className="action-say">
        {pending ? offerLines({ kind: pending.kind, from: formatNumber(goal), to: formatNumber(offer) })[0]
          : next != null ? `Mulai besok kita coba ${formatNumber(next)}.`
            : readOnly || !listed ? 'Tiap daun satu hari yang kamu catat.' : reached ? 'Hari ini tercapai.' : 'Siap kapan pun kamu mulai.'}
      </TunasLine>
    </section>
  )
  const facts = (
    <dl className="action-facts">
      {!milestone && <Fact label="Jadwal">{scheduleLabel(currentSchedule(action))}</Fact>}
      {numeric && <Fact label="Target">{formatNumber(goal)} {unit}{next != null && `, ${formatNumber(next)} mulai besok`}</Fact>}
      {change?.pct ? <Fact label="Sejak awal">{change.pct > 0 ? 'Naik' : 'Turun'} dari {formatNumber(change.from)} ke {formatNumber(change.to)} {unit}</Fact> : null}
      {!milestone && <Fact label="7 hari terakhir">{formatPct(last(7))}</Fact>}
      {!milestone && <Fact label="30 hari terakhir">{formatPct(last(30))}</Fact>}
      {milestone && <Fact label="Status">{action.completedOn ? `Selesai ${formatDate(action.completedOn)}` : 'Belum selesai'}</Fact>}
    </dl>
  )
  const month = !milestone && <section className="max-w-[25rem]"><MonthHeat action={action} logsByDate={recentLogs} end={end} today={today} picked={picked} onPick={pick} /></section>

  return (
    <main className="action-page mx-auto max-w-[90rem] px-[18px] pb-10 pt-[calc(6px+env(safe-area-inset-top))] md:px-8 lg:px-12 lg:pt-2.5">
      <div className="flex items-center justify-between gap-3">
        <Link to={archivedId ? `/arsip/${archivedId}` : '/grid'} className="-ml-1.5 inline-flex h-11 min-w-0 items-center gap-1 font-bold">
          <ChevronLeft className="size-5 flex-none" aria-hidden /><span className="truncate">{aspect?.title ?? 'Kembali'}</span>
        </Link>
        <span className="flex flex-none items-center gap-2">
          {!readOnly && <button type="button" onClick={() => setEditing(true)} className="pressable inline-flex h-11 items-center whitespace-nowrap font-bold underline underline-offset-4">Ubah aksi</button>}
          <span className="-mr-3 md:hidden"><AccountMenu /></span>
        </span>
      </div>

      <div className="action-columns">
        <div className="flex min-w-0 flex-col gap-[1.125rem]">
          <div>
            <h1 className="text-[1.875rem] font-bold leading-[1.08] text-balance [overflow-wrap:anywhere]">{action.title}</h1>
            {action.removedOn && <p className="mt-2 text-muted">Dihapus {formatDate(action.removedOn)}</p>}
          </div>
          {listed && (
            <ul className="sheet-compact on-surface"><SheetRow action={action} title="Hari ini" date={today} onLog={save} className="action-today"
              log={logs.byAction.get(action.id)?.get(today)} week={weekProgress(action, logs.byAction.get(action.id), today)} /></ul>
          )}
          {(wide || milestone) && facts}
          {wide && month}
        </div>
        {!milestone && (
          <div className="flex min-w-0 flex-col gap-5">
            {chart}
            {pending && <SuggestionCard suggestion={pending} action={action} today={today} onLook={setReaching} onKeep={() => say(keepLines(formatNumber(goal))[0], 'daun')} />}
            {!wide && facts}
            {!wide && month}
          </div>
        )}
      </div>

      {editing && <EditActionDialog action={action} today={today} onClose={() => setEditing(false)} />}
    </main>
  )
}

function Fact({ label, children }) {
  return <><dt className="text-muted">{label}</dt><dd className="font-semibold tabular">{children}</dd></>
}

/** The young leaf beside the chart: it watches the day being touched and knows how things grow. */
function LeafHost({ lines, ...props }) {
  const poke = useAnswer('daun', lines)
  return <Character who="daun" label="Daun muda. Ketuk untuk kalimat lain, tahan untuk melengkungkan" onPoke={poke} {...props} />
}
