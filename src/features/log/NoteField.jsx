import { useId, useState } from 'react'
import { Check } from 'lucide-react'
import { cn } from '@/shared/lib/cn'

const MAX = 2000

/**
 * One short reflection per day. Saves by itself after a pause; the button saves at once and
 * shows where the text stands (`status`, see noteStatus).
 * The text lives here while typing (the query cache updates a tick late, which would drop
 * fast keystrokes), so remount it with a new `key` for another day.
 * `card`: a card in the side panel.
 */
export function NoteField({ value: initial, status = 'idle', onChange, onSave, readOnly, loading, short, card }) {
  const id = useId()
  const [value, setValue] = useState(initial)
  if (readOnly) {
    return (
      <div className={cn(card && 'note-card')}>
        <p className="font-bold">Catatan</p>
        <p className={cn('mt-1 whitespace-pre-wrap break-words', card ? 'min-h-0 overflow-y-auto' : short && 'max-h-12 overflow-y-auto')}>{value || <span className="text-muted">Nggak ada catatan di hari itu.</span>}</p>
      </div>
    )
  }
  return (
    <div className={cn(card && 'note-card')}>
      <div className="flex items-center justify-between gap-3">
        <label htmlFor={id} className="font-bold">Catatan hari ini</label>
        {(value || status !== 'idle') && <SaveButton status={status} onClick={() => onSave(value)} />}
      </div>
      <textarea id={id} value={value} maxLength={MAX} rows={short ? 1 : 2} disabled={loading} placeholder="Opsional, satu kalimat juga cukup"
        onChange={(e) => { setValue(e.target.value); onChange(e.target.value) }}
        className={cn('block w-full resize-none bg-transparent outline-none placeholder:text-muted', card ? ''
          : ['border-b border-[var(--leaf-line)] py-2 leading-snug [field-sizing:content] focus:border-ink focus:shadow-[0_1px_0_var(--ink)]', short ? 'max-h-[4.25rem]' : 'min-h-16'])} />
      {value.length > MAX - 200 && <p className="mt-1 text-right text-sm text-muted tabular">{value.length}/{MAX}</p>}
      {status === 'error' && <p role="status" className="mt-1 text-sm">Belum terkirim. Teksnya aman di perangkat ini.</p>}
    </div>
  )
}

const LABEL = { idle: 'Tersimpan', saved: 'Tersimpan', saving: 'Menyimpan...', dirty: 'Simpan', error: 'Coba lagi' }

/** 44px to tap, without making the title row taller. */
function SaveButton({ status, onClick }) {
  const active = status === 'dirty' || status === 'error'
  const saved = status === 'idle' || status === 'saved'
  return (
    <button type="button" onClick={active ? onClick : undefined} aria-disabled={!active || undefined}
      className={cn('-my-2.5 inline-flex h-11 flex-none items-center gap-1 text-[0.9375rem]', active ? 'pressable font-bold text-kon underline underline-offset-4' : 'cursor-default text-muted')}>
      {saved && <Check className="size-4 text-done" aria-hidden />}{LABEL[status]}
    </button>
  )
}
