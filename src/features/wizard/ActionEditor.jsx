import { useId } from 'react'
import { Trash2 } from 'lucide-react'
import { Segmented } from '@/shared/ui/Segmented'
import { inputClass } from '@/shared/ui/Field'
import { cn } from '@/shared/lib/cn'
import { SchedulePicker } from './SchedulePicker'
import { TYPE_OPTIONS } from './wizardModel'

const UNITS = ['menit', 'jam', 'halaman', 'km', 'kali', 'soal']
const TYPE_HINT = {
  numeric: 'Dicatat dengan angka. Target bisa naik pelan-pelan.',
  boolean: 'Cukup dicentang kalau sudah dilakukan.',
  milestone: 'Dicentang sekali saat tercapai.',
}

/**
 * Edits one action draft. `lockType` disables changing the type (existing actions with logs).
 */
export function ActionEditor({ value, onChange, onRemove, error, lockType = false, showTarget = true }) {
  const id = useId()
  const set = (patch) => onChange({ ...value, ...patch })
  return (
    <div className="flex flex-col gap-3">
      <div className="flex gap-2">
        <label htmlFor={`${id}-t`} className="sr-only">Nama aksi</label>
        <input id={`${id}-t`} className={inputClass} value={value.title} maxLength={60} placeholder="mis. Belajar machine learning"
          onChange={(e) => set({ title: e.target.value })} autoFocus={!value.title} />
        {onRemove && (
          <button type="button" onClick={onRemove} aria-label="Hapus aksi ini" className="pressable grid size-11 shrink-0 place-items-center rounded-[var(--radius-control)] text-muted hover:bg-sunk hover:text-ink">
            <Trash2 className="size-4" strokeWidth={1.75} aria-hidden />
          </button>
        )}
      </div>
      {!lockType && (
        <div className="flex flex-col gap-1.5">
          <Segmented label="Tipe aksi" size="sm" value={value.type} options={TYPE_OPTIONS} onChange={(type) => set({ type })} className="w-fit" />
          <p className="text-sm text-muted">{TYPE_HINT[value.type]}</p>
        </div>
      )}
      {value.type === 'numeric' && showTarget && (
        <div className="grid grid-cols-2 gap-2">
          <div className="flex flex-col gap-1">
            <label htmlFor={`${id}-g`} className="text-sm font-medium">{(value.schedule?.kind ?? 'daily') === 'daily' ? 'Target per hari' : 'Target sekali jalan'}</label>
            <input id={`${id}-g`} type="number" inputMode="decimal" min={0} step="any" value={value.target ?? ''}
              onChange={(e) => set({ target: e.target.value === '' ? null : Number(e.target.value) })}
              aria-invalid={Boolean(error)} className={cn(inputClass, 'tabular')} />
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor={`${id}-u`} className="text-sm font-medium">Satuan</label>
            <input id={`${id}-u`} list={`${id}-ul`} value={value.unit ?? ''} maxLength={16} placeholder="menit"
              onChange={(e) => set({ unit: e.target.value })} className={inputClass} />
            <datalist id={`${id}-ul`}>{UNITS.map((u) => <option key={u} value={u} />)}</datalist>
          </div>
        </div>
      )}
      {value.type !== 'milestone' && <SchedulePicker value={value.schedule} onChange={(schedule) => set({ schedule })} />}
      {error && <p className="text-sm text-danger" role="alert">{error}</p>}
    </div>
  )
}
