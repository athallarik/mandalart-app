import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { AnimatePresence } from 'motion/react'
import { toast } from 'sonner'
import { isAchieved } from '@/domain/achievement'
import { targetOn } from '@/domain/targets'
import { formatNumber } from '@/shared/lib/format'
import { cn } from '@/shared/lib/cn'
import { NumberStepper } from '@/shared/ui/NumberStepper'
import { CheckToggle } from '@/shared/ui/CheckToggle'
import { Button } from '@/shared/ui/Button'
import { Dialog } from '@/shared/ui/Dialog'
import { Hanko } from '@/features/grid/Hanko'
import { useUpdateAction } from '@/data/hooks'

/** `week` = progress of an "X times a week" action (see weekProgress), else null. */
export function LogRow({ action, log, week, date, today, onLog, readOnly, hue }) {
  const achieved = isAchieved(action, log, date)
  const target = action.type === 'numeric' ? targetOn(action.targetHistory, date) : null
  const was = useRef(achieved)
  useEffect(() => {
    // a short tap of haptic feedback the moment a target is reached (phones that support it)
    if (achieved && !was.current) navigator.vibrate?.(12)
    was.current = achieved
  }, [achieved])

  return (
    <li data-hue={hue} className={cn(
      'flex flex-wrap items-center gap-x-3.5 gap-y-2 rounded-[10px] px-3 py-2.5 transition-[background-color] duration-300 md:px-4',
      achieved ? 'bg-done-tint' : 'bg-transparent',
    )}>
      <div className="flex min-w-0 flex-1 basis-32 items-center gap-3.5">
        <span className="grid size-7 shrink-0 place-items-center" aria-hidden>
          <AnimatePresence mode="popLayout" initial={false}>
            {achieved
              ? <Hanko key="h" size={28} />
              : <svg key="e" viewBox="0 0 28 28" width={28} height={28}><circle cx="14" cy="14" r="13" fill="none" stroke="var(--rule-strong)" strokeWidth="1.5" strokeDasharray="3 3" /></svg>}
          </AnimatePresence>
        </span>
        <div className="min-w-0">
          <Link to={`/aksi/${action.id}`} className="block font-semibold leading-snug hover:text-kon">{action.title}</Link>
          {action.type === 'numeric' && (
            <p className="tabular text-[0.8125rem] text-muted">Target {formatNumber(target)} {action.unit}</p>
          )}
          {action.type === 'boolean' && <p className="text-[0.8125rem] text-muted">Ya / tidak</p>}
          {action.type === 'milestone' && <p className="text-[0.8125rem] text-muted">Sekali jadi</p>}
          {week && (
            <p className={cn('mt-0.5 text-[0.8125rem] font-semibold tabular', week.met ? 'text-done' : 'text-kon')}>
              {week.done}/{week.times} minggu ini{week.met && ' · kuota beres'}
            </p>
          )}
        </div>
      </div>
      <div className="ml-auto">
        {action.type === 'numeric' && (
          <NumberStepper label={action.title} value={log?.value ?? null} unit={action.unit} disabled={readOnly}
            onChange={(value) => onLog(action.id, date, { value })} />
        )}
        {action.type === 'boolean' && (
          <CheckToggle label={action.title} checked={log?.done === true} disabled={readOnly}
            onChange={(done) => onLog(action.id, date, { done })} />
        )}
        {action.type === 'milestone' && <MilestoneControl action={action} date={date} today={today} readOnly={readOnly} />}
      </div>
    </li>
  )
}

function MilestoneControl({ action, readOnly }) {
  const update = useUpdateAction()
  const [open, setOpen] = useState(false)
  const done = Boolean(action.completedOn)

  async function set(completed) {
    try {
      await update.mutateAsync({ id: action.id, patch: { completed } })
      setOpen(false)
      if (completed) toast.success(`“${action.title}” selesai`, { action: { label: 'Batalkan', onClick: () => set(false) } })
    } catch {
      toast.error('Gagal menyimpan. Coba lagi.')
    }
  }

  if (done) return <Button variant="ghost" size="sm" disabled={readOnly} onClick={() => set(false)}>Batalkan selesai</Button>
  return (
    <>
      <Button variant="secondary" size="sm" disabled={readOnly} onClick={() => setOpen(true)}>Tandai selesai</Button>
      <Dialog open={open} onOpenChange={setOpen} title="Tandai selesai?" description={`“${action.title}” akan dihitung tercapai dan hilang dari daftar harian.`}
        footer={<><Button variant="ghost" onClick={() => setOpen(false)}>Belum</Button><Button loading={update.isPending} onClick={() => set(true)}>Ya, selesai</Button></>}>
        <p className="text-sm text-muted">Kalau keliru, kamu bisa membatalkannya dari halaman aksi.</p>
      </Dialog>
    </>
  )
}
