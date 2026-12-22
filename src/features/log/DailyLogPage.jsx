import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, Navigate, useSearchParams } from 'react-router'
import { useQueryClient } from '@tanstack/react-query'
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react'
import { isPeriodOver } from '@/domain/summary'
import { addDays, minDate } from '@/domain/dates'
import { overloadLogsFrom } from '@/domain/overload'
import { rowsForDate, weekProgress } from '@/domain/sheet'
import { upcomingSheets } from '@/domain/upcoming'
import { dateParts } from '@/shared/lib/format'
import { useBox } from '@/shared/lib/useBox'
import { useMediaQuery } from '@/shared/lib/useMediaQuery'
import { Page } from '@/shared/ui/Page'
import { Skeleton } from '@/shared/ui/Skeleton'
import {
  useActiveMandalart, useLogs, useNotes, useProfile, useSuggestions, useSuggestionSync, useToday, useUpsertLog, useNoteSaver,
} from '@/data/hooks'
import { useNoteStatus } from '@/data/noteStatus'
import { useTrouble } from '@/data/useTrouble'
import { AccountMenu } from '@/app/AccountMenu'
import { Character } from '@/features/characters/Character'
import { calendarLines } from '@/features/characters/lines'
import { useAnswer } from '@/features/characters/useAnswer'
import { growthOf } from '@/features/mascot/growth'
import { useMascot } from '@/features/mascot/mascotContext'
import { TunasPot } from '@/features/mascot/TunasPot'
import { ReminderNudge } from '@/features/reminder/ReminderNudge'
import { Branch } from './Branch'
import { NoteField } from './NoteField'
import { PeriodMap } from './PeriodMap'
import { PeriodSheet } from './PeriodSheet'
import { RestDay, SheetTrouble } from './SheetPause'
import { SheetRow } from './SheetRow'
import { Stem } from './Stem'
import { TunasLine } from './TunasLine'
import { isEditable, isOpenable, sheetScale, splitSides } from './logModel'
import { dayNumber, periodDays } from './periodModel'
import { useSheetMascot } from './useSheetMascot'
import './sheet.css'

export default function DailyLogPage() {
  const today = useToday()
  const wide = useMediaQuery('(min-width: 900px)')
  // large screens: the calendar moves into a panel beside the plant
  const panel = useMediaQuery('(min-width: 1200px)')
  const [stage, stageBox] = useBox()
  const qc = useQueryClient()
  const { data: tree, isLoading, waiting } = useActiveMandalart()
  const cut = useTrouble(waiting)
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
  // the whole period so far: the map and the streak
  const history = useLogs(tree, start, tree ? minDate(today, tree.periodEnd) : null)
  const suggestions = useSuggestions(tree)
  useSuggestionSync(tree, logs.data ? logs.byAction : null, suggestions.data, today)
  const save = useUpsertLog(tree?.id)
  const notes = useNotes(tree?.id)
  const noteSaver = useNoteSaver(tree?.id, notes.dataUpdatedAt)
  const noteStatus = useNoteStatus(tree?.id, date)
  // older sheets come from the full history
  const source = readOnly ? history : logs

  const groups = useMemo(() => (tree ? rowsForDate(tree, date) : []), [tree, date])
  const sides = useMemo(() => (wide ? splitSides(groups) : [groups, []]), [wide, groups])
  const growth = useMemo(() => growthOf(tree, history.data, today), [tree, history.data, today])
  const days = useMemo(() => (tree ? periodDays(tree, history.byAction, today) : []), [tree, history.byAction, today])
  const tunas = useSheetMascot({ tree, groups, logsByAction: source.byAction, date, today, growth, readOnly, ready: Boolean(logs.data && history.data) })
  // null: closed; otherwise the line the calendar opens with
  const [map, setMap] = useState(null)
  const trouble = useTrouble(source)
  const { moment } = useMascot()
  const { day, weekday, month, year } = dateParts(date)
  const past = days.filter((d) => !d.future)
  const filled = past.filter((d) => d.achieved > 0).length
  const full = past.filter((d) => d.level === 4).length
  const dayNo = start ? dayNumber(start, date) : 0
  const left = days.length - past.length
  const lines = calendarLines({
    dayNo, left, filled, full, end: tree ? longDay(tree.periodEnd) : '', isToday: date === today, date: `${day} ${month}`,
    achieved: tunas.tally.achieved, total: tunas.tally.total,
  })
  const answer = useAnswer('kal', lines)
  const resting = !trouble && Boolean(source.data) && groups.length === 0 && tunas.hasActions
  const ahead = useMemo(() => (resting && date === today ? upcomingSheets(tree, today, 2) : []), [resting, tree, date, today])
  const content = useDaySlide(date)

  if (cut) {
    return (
      <main className="catat catat-cut">
        <header className="catat-top">
          <p className="numeral catat-date" aria-hidden>{day}</p>
          <h1 className="min-w-0 flex-1 pl-1 font-normal leading-tight"><span className="sr-only">Catat, {day} </span><span className="block text-[1.125rem] font-bold">{weekday}</span><span className="block text-[0.9375rem]">{month}</span></h1>
        </header>
        <div className="catat-stage"><Stem ratio={0} /><div className="catat-scroll"><div className="catat-content"><SheetTrouble trouble={cut} onRetry={() => qc.refetchQueries({ type: 'active' })} /></div></div></div>
      </main>
    )
  }
  if (isLoading) return <Page title="Catat"><Skeleton className="h-96" /></Page>
  if (!tree) return <Navigate to="/buat" replace />

  if (isPeriodOver(tree, today)) {
    return (
      <Page title="Catat" width="max-w-2xl">
        <div className="card p-5">
          <p className="font-bold">Periode sudah selesai</p>
          <p className="mt-1 text-muted">Mandalart ini berakhir dan tidak bisa dicatat lagi. Lihat ringkasannya lalu mulai periode baru.</p>
          <Link to="/grid" className="mt-3 inline-block font-semibold text-kon underline underline-offset-4">Lihat ringkasan</Link>
        </div>
      </Page>
    )
  }

  const stats = `${filled} hari mencatat, ${full} hari penuh, sisa ${left} hari.`
  const openMap = (e) => setMap(e?.line ?? lines[0])
  const talking = moment?.who === 'kal'
  // on a day off or without a connection the cactus takes over and the date is just a date
  const calendar = !resting && !trouble
  const kal = {
    who: 'kal', date, paper: 'var(--paper)',
    face: talking || (tunas.state === 'full' && date === today) ? 'senang' : readOnly ? 'penasaran' : 'senyum',
  }
  const dayButtons = (
    <>
      <IconButton label="Hari sebelumnya" icon={ChevronLeft} disabled={date <= start} onClick={() => setPicked(addDays(date, -1))} />
      <IconButton label="Hari berikutnya" icon={ChevronRight} disabled={date >= today} onClick={() => setPicked(addDays(date, 1))} />
      <IconButton label="Buka peta periode" icon={CalendarDays} onClick={openMap} />
    </>
  )
  const note = <NoteField key={`${date}:${Boolean(notes.data)}`} short={wide} card={panel} value={notes.byDate.get(date) ?? ''} readOnly={readOnly} loading={!notes.data} status={noteStatus}
    onChange={(body) => noteSaver.write(date, body)} onSave={(body) => noteSaver.send(date, body)} />
  const nudge = <ReminderNudge time={profile?.reminderTime ?? '21:00'} />
  const backToToday = date !== today && (
    <button type="button" className="pressable inline-flex h-11 items-center font-bold underline underline-offset-4" onClick={() => setPicked(null)}>Kembali ke hari ini</button>
  )
  const heading = (
    <>
      <h1 className="catat-weekday"><span className="sr-only">Catat, {day} </span>{weekday}</h1>
      <p aria-live="polite">{talking ? moment.text : `${month} ${year}`}</p>
      <div className="-ml-3 mt-1.5 flex">{dayButtons}</div>
    </>
  )
  const periodMap = <PeriodMap fit={panel} days={days} start={start} end={tree.periodEnd} selected={date} noted={notes.byDate} onSelect={setPicked} />
  let n = 0

  return (
    <main className="catat">
      {panel ? (
        <div className="catat-panel">
          {calendar ? (
            <div className="catat-kepala">
              <Character {...kal} className="catat-kal" label={`Kalender, ${day} ${month}. Ketuk untuk lihat periode`} onPoke={answer} />
              <div className="flex min-w-0 flex-1 flex-col pb-2.5">
                <h1 className="sr-only">Catat, {weekday} {day} {month} {year}</h1>
                <TunasLine who="kal" className="catat-kata">{`Hari ke-${dayNo} dari ${days.length}.`}</TunasLine>
                <div className="-ml-3 mt-2 flex">{dayButtons}</div>
              </div>
            </div>
          ) : (
            <div className="catat-kepala catat-kepala-polos">
              <p className="numeral catat-date" aria-hidden>{day}</p>
              <div className="min-w-0">{heading}</div>
            </div>
          )}
          {backToToday}
          {periodMap}
          {history.data && <p className="text-muted">{calendar ? '' : `Hari ke-${dayNo} dari ${days.length}. `}{stats}</p>}
          {nudge}
          {note}
        </div>
      ) : wide ? (
        <div className="catat-map">
          {calendar ? <Character {...kal} className="catat-kal" label={`Kalender, ${day} ${month}. Ketuk untuk lihat periode`} onPoke={answer} />
            : <p className="numeral catat-date" aria-hidden>{day}</p>}
          <div className="w-[9.5rem] flex-none">{heading}</div>
          {periodMap}
        </div>
      ) : (
        <header className="catat-top">
          {calendar ? (
            <Character {...kal} size="small" className="catat-kal" style={{ visibility: map ? 'hidden' : undefined }} label={`Kalender, tanggal ${day}. Buka peta periode`} onPoke={(e) => openMap({ line: answer(e) })} />
          ) : <p className="numeral catat-date" aria-hidden>{day}</p>}
          <h1 className="min-w-0 flex-1 pl-1 font-normal leading-tight">
            <span className="sr-only">Catat, {day} </span>
            <span className="block text-[1.125rem] font-bold">{weekday}</span>
            <span className="block text-[0.9375rem]">{month}</span>
          </h1>
          {dayButtons}
          <span className="md:hidden"><AccountMenu /></span>
        </header>
      )}

      <div className="catat-stage" style={{ '--plant': panel && groups.length ? sheetScale(sides, stageBox) : 1 }}>
        <Stem ratio={tunas.ratio} full={tunas.state === 'full'} />
        <div className="catat-scroll" key={date} ref={stage}>
          <div ref={content} className="catat-content">
            {!panel && backToToday && <div className="catat-indent lg:text-center">{backToToday}</div>}
            {trouble ? (
              <SheetTrouble trouble={trouble} onRetry={() => source.refetch()} />
            ) : !source.data ? <div className="catat-indent py-6"><Skeleton className="h-72" /></div> : groups.length === 0 ? (
              tunas.hasActions ? <RestDay isToday={date === today} today={today} ahead={ahead} /> : <EmptySheet />
            ) : (
              <div className="catat-sides">
                {sides.map((side, s) => (
                  <div key={s} className="catat-side" data-left={s === 0 || undefined}>
                    {side.map((g) => {
                      const { achieved, total } = tunas.aspects.find((a) => a.id === g.id)
                      const id = `g-${g.id}${g.continued ? '-2' : ''}`
                      return (
                        <section key={g.id} aria-labelledby={id} style={{ '--rows': g.actions.length }}>
                          <div className="catat-head catat-cabang">
                            <h2 id={id}>{g.title}{g.continued && ', lanjutan'}</h2>
                            {total > 0 && !g.continued && <span className="tabular">{achieved} dari {total}</span>}
                            <Branch achieved={achieved} total={total} />
                          </div>
                          <ul>
                            {g.actions.map((a) => (
                              <SheetRow key={a.id} action={a} side={n++ % 2 ? 'l' : 'r'} date={date} readOnly={readOnly} onLog={save}
                                log={source.byAction.get(a.id)?.get(date)} week={weekProgress(a, source.byAction.get(a.id), date)} />
                            ))}
                          </ul>
                        </section>
                      )
                    })}
                  </div>
                ))}
              </div>
            )}
            <div className="catat-indent flex flex-col gap-5 pt-6 empty:hidden">
              {!panel && nudge}
              {!wide && note}
            </div>
          </div>
        </div>
      </div>

      <div className="catat-bar">
        <TunasPot className="catat-pot" face={tunas.face} onPoke={tunas.poke} label={tunas.label} />
        <div className="catat-say flex min-w-0 items-center gap-3.5">
          {tunas.tally.total > 0 && <p className="numeral catat-count" aria-hidden>{tunas.tally.achieved}<span className="font-semibold text-muted">/{tunas.tally.total}</span></p>}
          {!panel && <TunasLine>{tunas.line}</TunasLine>}
        </div>
        {panel ? <TunasLine className="catat-note">{tunas.line}</TunasLine> : wide && <div className="catat-note">{note}</div>}
      </div>

      {map && <PeriodSheet line={map} lines={lines} days={days} start={start} end={tree.periodEnd} today={today} selected={date} noted={notes.byDate} stats={stats}
        onSelect={(d) => { setPicked(d); setMap(null) }} onClose={() => setMap(null)} />}
    </main>
  )
}

function IconButton({ label, icon: Icon, ...props }) {
  return <button type="button" aria-label={label} className="pressable grid size-11 flex-none place-items-center rounded-full disabled:opacity-35" {...props}><Icon className="size-[1.375rem]" aria-hidden /></button>
}

/** No actions at all yet. */
function EmptySheet() {
  return (
    <div className="catat-indent py-12 lg:text-center">
      <p className="text-[1.25rem] font-bold">Belum ada aksi hari ini</p>
      <p className="mb-4 mt-1">Tambah satu aksi kecil dulu dari Grid.</p>
      <Link to="/grid" className="pressable inline-flex h-11 items-center rounded-full bg-kon px-5 font-bold text-on-kon">Buka Grid</Link>
    </div>
  )
}

const longDay = (iso) => `${dateParts(iso).day} ${dateParts(iso).month}`

/** Slide the sheet in from the side of the day that was picked. */
function useDaySlide(date) {
  const { strength } = useMascot()
  const el = useRef(null)
  const last = useRef(date)
  useEffect(() => {
    const from = last.current
    last.current = date
    if (from === date || !strength()) return
    el.current?.animate?.([{ transform: `translateX(${(date > from ? 26 : -26) * strength()}px)`, opacity: 0.2 }, { transform: 'none', opacity: 1 }],
      { duration: 240, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' })
  }, [date, strength])
  return useCallback((node) => { el.current = node }, [])
}
