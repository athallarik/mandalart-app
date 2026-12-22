import { cn } from '@/shared/lib/cn'

/** Radio-group segmented control on a sunken track. options: {value, label}[] */
export function Segmented({ label, value, options, onChange, className, size = 'md' }) {
  return (
    <div role="radiogroup" aria-label={label} className={cn('inline-flex flex-none gap-0.5 rounded-[10px] bg-sunk p-1', className)}>
      {options.map((o) => {
        const active = o.value === value
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(o.value)}
            className={cn(
              'pressable whitespace-nowrap rounded-[var(--radius-control)] text-sm transition-[background-color,color,box-shadow] duration-150',
              size === 'sm' ? 'h-11 px-3.5' : 'h-11 px-4',
              active ? 'bg-surface font-bold text-ink shadow-[0_1px_2px_rgb(43_38_32/0.12)]' : 'font-semibold text-muted hover:text-ink',
            )}
          >
            {o.label}
          </button>
        )
      })}
    </div>
  )
}
