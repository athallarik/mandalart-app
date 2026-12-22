import { Link } from 'react-router'
import { tallyOf, weekProgress } from '@/domain/sheet'
import { currentSchedule, scheduleLabel } from '@/domain/schedule'
import { formatDate } from '@/shared/lib/format'
import { SheetRow } from '@/features/log/SheetRow'
import { TunasLine } from '@/features/log/TunasLine'

/** The chosen aspect: log today's actions right here, or open one. */
export function AspectPanel({ aspect, todayIds, logsByAction, today, onLog, highlight, line, onRename, children }) {
  const actions = aspect ? aspect.actions.filter((c) => c.action) : []
  const { achieved, total } = tallyOf(actions.map((c) => c.action).filter((a) => todayIds.has(a.id)), logsByAction, today)
  return (
    <section className="aspect-panel sheet-compact on-surface" aria-label={aspect ? `Aspek ${aspect.title}` : 'Aspek'}>
      <div>
        {aspect && (
          <>
            <div className="flex items-baseline justify-between gap-3 px-3">
              <h2 className="min-w-0 text-[1.375rem] font-bold leading-tight [overflow-wrap:anywhere]">{aspect.title}</h2>
              <span className="whitespace-nowrap text-[0.9375rem] text-muted tabular">{total > 0 && `${achieved} dari ${total}`}</span>
            </div>
            <button type="button" onClick={() => onRename(aspect)} className="pressable mx-3 inline-flex h-11 items-center text-[0.9375rem] text-muted underline underline-offset-4 hover:text-ink">Ubah nama</button>
          </>
        )}
        {aspect && !actions.length && <p className="border-t border-rule px-3 py-4">Belum ada aksi di sini. Ketuk kotak bertanda tambah di grid.</p>}
        <ul>
          {actions.map((c) => {
            const a = c.action
            const listed = todayIds.has(a.id)
            return (
              <li key={a.id} className="border-t border-rule" data-action={a.id}>
                {listed ? (
                  <ul><SheetRow action={a} date={today} onLog={onLog} log={logsByAction.get(a.id)?.get(today)} week={weekProgress(a, logsByAction.get(a.id), today)} highlight={highlight === a.id} /></ul>
                ) : (
                  <p className="pb-1 pl-14 pr-3 pt-3"><span className="block font-semibold leading-tight">{a.title}</span>
                    <span className="text-[0.9375rem] text-muted">{a.completedOn ? `Selesai ${formatDate(a.completedOn)}` : `Bukan hari ini. ${scheduleLabel(currentSchedule(a))}`}</span></p>
                )}
                <div className="-mt-1.5 flex items-center justify-between gap-2 pl-14 pr-2.5 text-[0.9375rem]">
                  <span className="text-muted">{a.type === 'milestone' ? '' : c.pct == null ? 'Belum ada data' : `Konsisten ${Math.round(c.pct * 100)}% dalam 7 hari`}</span>
                  <Link to={`/aksi/${a.id}`} aria-label={`Detail ${a.title}`} className="inline-flex h-11 min-w-11 items-center justify-center font-bold underline underline-offset-4">Detail</Link>
                </div>
              </li>
            )
          })}
        </ul>
        <div className="border-t border-rule px-3 pt-3.5"><TunasLine>{line}</TunasLine></div>
        {children}
      </div>
    </section>
  )
}
