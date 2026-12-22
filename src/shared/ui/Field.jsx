import { useId } from 'react'
import { cn } from '@/shared/lib/cn'

export const inputClass =
  'h-12 w-full rounded-[var(--radius-control)] border border-[#d9cdb9] bg-white px-3.5 text-ink placeholder:text-muted/70 outline-none transition-[border-color,box-shadow] duration-150 hover:border-ink/40 focus:border-kon focus:shadow-[0_0_0_3px_var(--kon-tint)] disabled:opacity-50 aria-[invalid=true]:border-danger'

/** Labelled input with optional hint and error. Children receive {id, describedBy}. */
export function Field({ label, hint, error, className, children }) {
  const id = useId()
  const hintId = hint ? `${id}-hint` : undefined
  const errId = error ? `${id}-err` : undefined
  const describedBy = [hintId, errId].filter(Boolean).join(' ') || undefined
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <label htmlFor={id} className="text-sm font-medium">{label}</label>
      {children({ id, describedBy, invalid: Boolean(error) })}
      {hint && !error && <p id={hintId} className="text-[0.8125rem] text-muted">{hint}</p>}
      {error && <p id={errId} className="text-[0.8125rem] text-danger" role="alert">{error}</p>}
    </div>
  )
}

export function TextInput({ className, ...props }) {
  return <input className={cn(inputClass, className)} {...props} />
}
