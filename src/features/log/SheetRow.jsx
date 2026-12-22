import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { Minus, Plus } from 'lucide-react'
import { toast } from 'sonner'
import { isAchieved } from '@/domain/achievement'
import { targetOn } from '@/domain/targets'
import { formatNumber } from '@/shared/lib/format'
import { cn } from '@/shared/lib/cn'
import { Leaf } from '@/shared/ui/Leaf'
import { Button } from '@/shared/ui/Button'
import { Dialog } from '@/shared/ui/Dialog'
import { Field, TextInput } from '@/shared/ui/Field'
import { useUpdateAction } from '@/data/hooks'
import { useMascot } from '@/features/mascot/mascotContext'
import { stepOf } from './logModel'
import './sheet.css'

const round2 = (n) => Math.round(n * 100) / 100

/**
 * One action on a sheet: a leaf on the stem. A tap on the leaf marks it as reached (a number
 * jumps to its target) and a second tap puts the earlier value back. Yes/no and one-off actions
 * take that tap anywhere on the row; for a number the rest of the row asks for the exact amount.
 * `week` = progress of an "X times a week" action (see weekProgress), else null.
 * `side` puts the leaf left or right of the stem on phones.
 */
export function SheetRow({ action, log, week, date, onLog, readOnly, side = 'r', title = action.title, highlight, className }) {
  const { touch } = useMascot()
  const numeric = action.type === 'numeric'
  const target = numeric ? (targetOn(action.targetHistory, date) ?? Number(action.currentTarget)) : null
  const value = numeric ? Number(log?.value ?? 0) : 0
  const achieved = isAchieved(action, log, date)
  const ratio = achieved ? 1 : numeric && target > 0 ? value / target : 0
  const [dialog, setDialog] = useState(null)
  const opener = useRef(null)
  const open = (e, kind) => { opener.current = e.currentTarget; setDialog(kind) }
  // hand focus back to the row once the dialog is gone
  const close = () => { setDialog(null); setTimeout(() => opener.current?.focus({ preventScroll: true }), 0) }
  // what the value was before the last tap, so a slip never loses a number
  const undo = useRef({ open: null, done: null })
  const was = useRef(achieved)
  useEffect(() => {
    // a short tap of haptic feedback the moment a target is reached (phones that support it)
    if (achieved && !was.current) navigator.vibrate?.(12)
    was.current = achieved
  }, [achieved])

  function toggle(e) {
    if (action.type === 'milestone') return open(e, 'milestone')
    touch(e.currentTarget)
    if (action.type === 'boolean') return onLog(action.id, date, { done: !achieved })
    if (achieved) {
      undo.current.done = value
      return onLog(action.id, date, { value: undo.current.open })
    }
    undo.current.open = log?.value ?? null
    onLog(action.id, date, { value: Math.max(target, undo.current.done ?? 0) })
  }
  function bump(e, by) {
    touch(e.currentTarget)
    undo.current = { open: null, done: null }
    onLog(action.id, date, { value: round2(Math.max(0, value + by)) })
  }

  const step = stepOf(target)
  const unit = action.unit ?? ''
  const status = numeric ? `${formatNumber(value)} dari ${formatNumber(target)} ${unit}`.trim()
    : achieved ? (action.type === 'milestone' ? 'Selesai' : 'Tercapai')
      : action.type === 'milestone' ? 'Sekali jadi' : 'Belum'

  return (
    <li className={cn('sheet-row', className)} data-side={side} data-hit={highlight || undefined}>
      <button type="button" className="sheet-tick" onClick={toggle} disabled={readOnly} data-leaf={(numeric && !readOnly) || undefined}
        aria-pressed={achieved} aria-label={`${title}, ${status}`} />
      <span className="sheet-leaf" aria-hidden>
        <svg viewBox="0 0 88 56" width="88" height="56">
          <g className="sheet-flip"><g transform="translate(44 34)"><Leaf ratio={ratio} fill={achieved ? 'var(--done-strong)' : 'var(--level-3)'} /></g></g>
          <g className="sheet-check"><path data-on={achieved || undefined} d="M-6 0l4 4 8-8" /></g>
        </svg>
      </span>
      <span className="sheet-text">
        <span className="sheet-title">{title}</span>
        {numeric && !readOnly ? (
          <button type="button" className="sheet-value sheet-edit tabular" onClick={(e) => open(e, 'amount')} aria-label={`Isi angka ${title}`}>
            <Rolling value={value} /> dari {formatNumber(target)} {unit}
          </button>
        ) : <span className="sheet-value tabular">{numeric ? <><b>{formatNumber(value)}</b> dari {formatNumber(target)} {unit}</> : status}</span>}
        {week && <span className="sheet-value tabular">Minggu ini {week.done} dari {week.times} kali</span>}
      </span>
      {numeric && !readOnly && (
        <span className="sheet-steps">
          <button type="button" className="round-btn pressable" style={{ visibility: value > 0 ? 'visible' : 'hidden' }} onClick={(e) => bump(e, -step)}
            aria-label={`Kurangi ${formatNumber(step)} ${unit}, ${title}`}><Minus className="size-5" aria-hidden /></button>
          <button type="button" className="round-btn round-btn-fill pressable" onClick={(e) => bump(e, step)}
            aria-label={`Tambah ${formatNumber(step)} ${unit}, ${title}`}><Plus className="size-5" aria-hidden /></button>
        </span>
      )}
      {dialog === 'amount' && <AmountDialog action={action} value={log?.value ?? null} target={target} onClose={close}
        onSave={(v) => { undo.current = { open: null, done: null }; onLog(action.id, date, { value: v }) }} />}
      {dialog === 'milestone' && <MilestoneDialog action={action} done={Boolean(action.completedOn)} onClose={close} />}
    </li>
  )
}

/** The logged number; it slides a little in the direction it changed. */
function Rolling({ value }) {
  const { strength } = useMascot()
  const el = useRef(null)
  const last = useRef(value)
  useEffect(() => {
    const up = value > last.current
    if (value !== last.current && strength()) {
      const now = new DOMMatrixReadOnly(getComputedStyle(el.current).transform).m42 || 0
      el.current.getAnimations?.().forEach((a) => a.cancel())
      el.current.animate?.([{ transform: `translateY(${Math.max(-9, Math.min(9, now + (up ? 6 : -6)))}px)` }, { transform: 'none' }],
        { duration: 190, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' })
    }
    last.current = value
  }, [value, strength])
  return <b ref={el} className="inline-block">{formatNumber(value)}</b>
}

/** For exact numbers: 37 minutes, 2.3 km. */
function AmountDialog({ action, value, target, onSave, onClose }) {
  const [text, setText] = useState(value == null ? '' : String(value))
  const save = (e) => {
    e?.preventDefault()
    const n = Number(text.replace(',', '.'))
    if (text !== '' && !Number.isFinite(n)) return
    onSave(text === '' ? null : round2(Math.max(0, n)))
    onClose()
  }
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()} title={action.title} description={`Target ${formatNumber(target)} ${action.unit ?? ''}`}
      footer={<><Link to={`/aksi/${action.id}`} className="mr-auto inline-flex h-11 items-center font-semibold underline underline-offset-4">Detail aksi</Link><Button onClick={save}>Simpan</Button></>}>
      <form onSubmit={save}>
        <Field label={`Tercatat${action.unit ? ` (${action.unit})` : ''}`} hint="Kosongkan untuk menghapus angkanya. Mau langsung penuh? Ketuk daunnya.">
          {({ id, describedBy }) => <TextInput id={id} autoFocus inputMode="decimal" autoComplete="off" enterKeyHint="done" className="tabular" value={text}
            onFocus={(e) => e.target.select()} onChange={(e) => setText(e.target.value.replace(/[^\d.,]/g, ''))} aria-describedby={describedBy} />}
        </Field>
      </form>
    </Dialog>
  )
}

function MilestoneDialog({ action, done, onClose }) {
  const update = useUpdateAction()
  async function set(completed) {
    try {
      await update.mutateAsync({ id: action.id, patch: { completed } })
      onClose()
    } catch {
      toast.error('Gagal menyimpan. Coba lagi.')
    }
  }
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()} title={done ? 'Batalkan selesai?' : 'Tandai selesai?'}
      description={done ? `“${action.title}” kembali ke daftar harian.` : `“${action.title}” dihitung tercapai dan besok hilang dari daftar harian.`}
      footer={<><Button variant="ghost" onClick={onClose}>Batal</Button><Button loading={update.isPending} onClick={() => set(!done)}>{done ? 'Batalkan selesai' : 'Tandai selesai'}</Button></>}>
      <p className="text-sm text-muted">Bisa diubah lagi kapan saja selama periode berjalan.</p>
    </Dialog>
  )
}
