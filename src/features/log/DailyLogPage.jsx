import { useMemo } from 'react'
import { Link, Navigate, useSearchParams } from 'react-router'
import { ArrowRight, ChevronLeft, ChevronRight, Lock } from 'lucide-react'
import { isPeriodOver } from '@/domain/summary'
import { addDays, daysBetween, minDate } from '@/domain/dates'
import { overloadLogsFrom } from '@/domain/overload'
import { dailyTally, rowsForDate, tallyOf, weekProgress } from '@/domain/sheet'
import { formatDate, formatShortDate, formatWeekday } from '@/shared/lib/format'
import { cn } from '@/shared/lib/cn'
import { Page } from '@/shared/ui/Page'
import { Button } from '@/shared/ui/Button'
import { Skeleton } from '@/shared/ui/Skeleton'
import {
  useActiveMandalart, useLogs, useNotes, useProfile, useSuggestions, useSuggestionSync, useToday, useUpsertLog, useUpsertNote,
} from '@/data/hooks'
import { growthOf } from '@/features/mascot/growth'
import { useLogCelebrations } from '@/features/mascot/useLogCelebrations'
import { TunasCard } from '@/features/mascot/TunasCard'
import { ReminderNudge } from '@/features/reminder/ReminderNudge'
import { LogRow } from './LogRow'
import { NoteCard } from './NoteCard'
import { HeatLegend, PeriodHeatmap } from './PeriodHeatmap'
import { editableDates, isEditable, isOpenable } from './logModel'
import { dayNumber, periodDays } from './periodModel'

const pad = (n) => String(n).padStart(2, '0')
const WORDS = ['Nol', 'Satu', 'Dua', 'Tiga', 'Empat', 'Lima', 'Enam', 'Tujuh', 'Delapan', 'Sembilan', 'Sepuluh']
const ago = (n) => (n === 0 ? 'hari ini' : n === 1 ? 'kemarin' : `${n} hari lalu`)

export default function DailyLogPage() {
  const today = useToday()
  const { data: tree, isLoading } = useActiveMandalart()
  const { data: profile } = useProfile()
  // the open day lives in the URL, so Back from an action returns to the same sheet
  const [params, setParams] = useSearchParams()
  const picked = params.get('tgl')
  const setPicked = (d) => setParams(d && d !== today ? { tgl: d } : {}, { replace: true, preventScrollReset: true })
  const start = tree?.periodStart ?? null
  const date = start && isOpenable(picked, today, start) ? picked : today
  const readOnly = !isEditable(date, today, start)
  // the last few weeks: the editable days, this week's quotas, and what target suggestions need
  const logs = useLogs(tree, overloadLogsFrom(today), today)
  // the whole period so far: the map, streaks and Tunas' growth
  const history = useLogs(tree, start, tree ? minDate(today, tree.periodEnd) : null)
  const suggestions = useSuggestions(tree)
  useSuggestionSync(tree, logs.data ? logs.byAction : null, suggestions.data, today)
  const save = useUpsertLog(tree?.id)
  const notes = useNotes(tree?.id)
  const saveNote = useUpsertNote(tree?.id)
  // older sheets come from the full history
  const source = readOnly ? history : logs

  const groups = useMemo(() => (tree ? rowsForDate(tree, date) : []), [tree, date])
  const growth = useMemo(() => growthOf(tree, history.data, today), [tree, history.data, today])
  const days = useMemo(() => (tree ? periodDays(tree, history.byAction, today) : []), [tree, history.byAction, today])
  useLogCelebrations({ tree, groups, logsByAction: source.byAction, date, today, growth, ready: Boolean(logs.data && history.data) && !readOnly })

  if (isLoading) return <Page title="Catat"><Skeleton className="h-96" /></Page>
  if (!tree) return <Navigate to="/buat" replace />

  if (isPeriodOver(tree, today)) {
    return (
      <Page title="Catat" subtitle="Lembar harian" width="max-w-2xl">
        <div className="card p-5">
          <p className="font-bold">Periode sudah selesai</p>
          <p className="mt-1 text-muted">Mandalart ini berakhir dan tidak bisa dicatat lagi. Lihat ringkasannya lalu mulai periode baru.</p>
          <Link to="/grid" className="mt-3 inline-block font-semibold text-kon underline underline-offset-4">Lihat ringkasan</Link>
        </div>
      </Page>
    )
  }

  const editable = editableDates(today, start)
  const hasActions = tree.aspects.some((a) => a.actions.some(Boolean))
  const tally = dailyTally(tree, source.byAction, date)
  const todayTally = date === today ? tally : dailyTally(tree, logs.byAction, today)

  return (
    <Page title="Catat" subtitle="Lembar harian" width="max-w-[85rem]">
      <PeriodCard tree={tree} today={today} days={days} date={date} editable={editable} noted={notes.byDate} onSelect={setPicked} />

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_21rem] lg:gap-8">
        <div className="flex min-w-0 flex-col gap-4">
          <ReminderNudge time={profile?.reminderTime ?? '21:00'} />
          <div className="flex flex-wrap items-center gap-2.5">
            <Button variant="secondary" size="icon" aria-label="Hari sebelumnya" disabled={date <= start} onClick={() => setPicked(addDays(date, -1))}>
              <ChevronLeft className="size-5" aria-hidden />
            </Button>
            <div className="min-w-0 flex-1" aria-live="polite">
              <p className="label text-muted">Hari ke {dayNumber(start, date)} · {ago(daysBetween(date, today))}</p>
              <h2 className="mt-0.5 text-[1.375rem] font-bold capitalize tracking-[-0.01em]">{formatWeekday(date)}</h2>
            </div>
            <Button variant="secondary" size="icon" aria-label="Hari berikutnya" disabled={date === today} onClick={() => setPicked(addDays(date, 1))}>
              <ChevronRight className="size-5" aria-hidden />
            </Button>
            {date !== today && <Button variant="secondary" onClick={() => setPicked(null)}>Kembali ke hari ini</Button>}
          </div>

          {readOnly && (
            <p className="flex items-center gap-2.5 rounded-[var(--radius-panel)] bg-sunk px-4 py-3 text-sm">
              <Lock className="size-4 shrink-0 text-muted" strokeWidth={2} aria-hidden />
              <span><span className="font-bold">Hanya lihat.</span> <span className="text-muted">Lembar terkunci setelah 7 hari.</span></span>
            </p>
          )}

          {source.isError ? (
            <p className="card p-6 text-center text-muted">Gagal memuat lembar ini. <button type="button" className="font-semibold text-kon underline underline-offset-4" onClick={() => source.refetch()}>Coba lagi</button></p>
          ) : !source.data ? <Skeleton className="h-72" /> : groups.length === 0 ? (
            <p className="card p-6 text-center text-muted">{hasActions ? 'Nggak ada aksi yang dijadwalkan di hari ini.' : 'Belum ada aksi untuk dicatat. Tambahkan aksi dari grid Mandalart.'}</p>
          ) : (
            <div className="flex flex-col gap-4">
              {groups.map((g) => {
                const { achieved, total } = tallyOf(g.actions, source.byAction, date)
                const full = total > 0 && achieved === total
                return (
                  <section key={g.id} aria-labelledby={`g-${g.id}`} className="card p-2 md:p-3">
                    <h3 id={`g-${g.id}`} className="flex items-center gap-2.5 px-2 pb-1.5 pt-1.5">
                      <span className="numeral text-[1.375rem] text-kon" aria-hidden>{pad(g.slot + 1)}</span>
                      <span className="min-w-0 flex-1 truncate text-[1.0625rem] font-bold">{g.title}</span>
                      <span className={cn('numeral text-[1.125rem]', full ? 'text-done' : 'text-muted')}>{total > 0 && `${achieved}/${total}`}</span>
                    </h3>
                    <ul className="flex flex-col gap-1">
                      {g.actions.map((a) => (
                        <LogRow key={a.id} hue={g.slot} action={a} log={source.byAction.get(a.id)?.get(date)} week={weekProgress(a, source.byAction.get(a.id), date)}
                          date={date} today={today} onLog={save} readOnly={readOnly} />
                      ))}
                    </ul>
                  </section>
                )
              })}
            </div>
          )}
          <NoteCard key={`${date}:${Boolean(notes.data)}`} value={notes.byDate.get(date) ?? ''} readOnly={readOnly} loading={!notes.data} onChange={(body) => saveNote(date, body)} />
          <div className="h-20 lg:hidden" aria-hidden />
        </div>
        <aside className="hidden flex-col gap-4 lg:sticky lg:top-24 lg:flex lg:self-start">
          <SheetCard tally={tally} date={date} today={today} todayTally={todayTally} streak={growth.streak} onToday={() => setPicked(null)} />
          <TunasCard growth={growth} />
          <p className="card px-5 py-4 text-sm text-muted">Tersimpan otomatis tiap kali kamu mengubah angka. Lembar bisa diubah sampai 6 hari ke belakang, setelah itu hanya bisa dilihat.</p>
        </aside>
      </div>
      <TallyBar tally={tally} date={date} today={today} />
    </Page>
  )
}

function PeriodCard({ tree, today, days, date, editable, noted, onSelect }) {
  const total = days.length
  const dayNo = dayNumber(tree.periodStart, today)
  const past = days.filter((d) => !d.future)
  const logged = past.filter((d) => d.achieved > 0).length
  const full = past.filter((d) => d.level === 4).length
  return (
    <section className="card flex flex-col gap-4 p-5 md:px-6" aria-label="Peta periode">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="label text-muted">Periode · {formatDate(tree.periodStart)} – {formatDate(tree.periodEnd)}</p>
          <p className="mt-1.5 flex items-baseline gap-2">
            <span className="font-semibold">Hari ke</span>
            <span className="numeral text-[2.25rem] text-kon">{dayNo}</span>
            <span className="numeral text-[1.25rem] text-rule-strong">/ {total}</span>
          </p>
        </div>
        <dl className="flex flex-wrap gap-x-6 gap-y-2 sm:text-right">
          <Stat label="Hari mencatat" value={logged} />
          <Stat label="Lembar penuh" value={full} tone="text-done-strong" />
          <Stat label="Sisa" value={Math.max(0, total - dayNo)} />
        </dl>
      </div>
      <PeriodHeatmap days={days} start={tree.periodStart} end={tree.periodEnd} today={today} selected={date}
        editable={new Set(editable)} noted={noted} onSelect={onSelect} />
      <HeatLegend />
    </section>
  )
}

function Stat({ label, value, tone }) {
  return (
    <div>
      <dt className="label text-muted">{label}</dt>
      <dd className={cn('numeral mt-1 text-[1.75rem]', tone)}>{value}</dd>
    </div>
  )
}

/** The open day's sheet: a wall-calendar page with the tally. */
function SheetCard({ tally, date, today, todayTally, streak, onToday }) {
  const left = tally.total - tally.achieved
  const all = tally.total > 0 && left === 0
  const isToday = date === today
  return (
    <section className="card overflow-hidden" aria-label="Lembar yang dibuka" role="status" aria-live="polite">
      <div className={cn('sheet-head', isToday && '!bg-kon !text-white')}>Lembar {formatShortDate(date)}</div>
      <div className="p-5">
        <p className="flex items-baseline gap-1.5">
          <span className="numeral text-[4.5rem] text-done">{tally.achieved}</span>
          <span className="numeral text-[1.875rem] text-rule-strong">/ {tally.total}</span>
        </p>
        <p className="mt-1 text-muted">
          {tally.total === 0 ? (isToday ? 'Nggak ada yang wajib hari ini.' : 'Nggak ada yang wajib di hari itu.')
            : all ? 'Lembar penuh. Mantap.'
              : isToday ? `aksi tercapai. ${left <= 10 ? WORDS[left] : left} lagi, lembar selesai.` : 'aksi tercapai di hari itu.'}
        </p>
        <Segments tally={tally} className="mt-4" />
        <div className="mt-4 flex justify-between border-t border-dashed border-rule pt-3.5">
          {isToday ? (
            <><span className="text-muted">Beruntun</span><span className="font-bold text-kon">{streak} hari</span></>
          ) : (
            <>
              <span className="text-muted">Hari ini</span>
              <button type="button" onClick={onToday} className="inline-flex items-center gap-1 font-bold text-kon hover:text-ink">
                {todayTally.achieved} / {todayTally.total}<ArrowRight className="size-4" aria-hidden />
              </button>
            </>
          )}
        </div>
      </div>
    </section>
  )
}

function Segments({ tally, className }) {
  const n = Math.min(tally.total, 32)
  if (!n) return null
  const filled = Math.round((tally.achieved / tally.total) * n)
  return (
    <div className={cn('flex gap-1', className)} aria-hidden>
      {Array.from({ length: n }, (_, i) => (
        <span key={i} className={cn('h-2.5 flex-1 rounded-full transition-[background-color] duration-300', i < filled ? 'bg-done' : 'bg-rule')} />
      ))}
    </div>
  )
}

/** Phones and tablets: a compact tally pinned above the tab bar. */
function TallyBar({ tally, date, today }) {
  const all = tally.total > 0 && tally.achieved === tally.total
  return (
    <div className="fixed inset-x-0 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-20 md:bottom-4 lg:hidden">
      <div className="mx-auto max-w-2xl px-4">
        <div className="card flex items-center gap-3 px-4 py-3 shadow-[var(--shadow-float)]">
          <span className="tabular text-[0.9375rem]">
            {date !== today && <span className="mr-1.5 text-muted">{formatShortDate(date)}:</span>}
            {all ? <span className="font-bold text-done">Lembar penuh</span> : <><span className="numeral text-[1.25rem] text-done">{tally.achieved}</span><span className="text-muted"> / {tally.total} tercapai</span></>}
          </span>
          <Segments tally={tally} className="ml-auto w-32" />
        </div>
      </div>
    </div>
  )
}
