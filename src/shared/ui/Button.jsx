import { cn } from '@/shared/lib/cn'
import { Loader2 } from 'lucide-react'

const variants = {
  primary: 'bg-kon text-on-kon hover:bg-kon-hover',
  signal: 'bg-shu text-on-shu hover:bg-shu-hover',
  secondary: 'bg-white text-ink border border-[#d9cdb9] hover:border-ink/50',
  ghost: 'text-ink hover:bg-sunk',
  quiet: 'text-muted hover:text-ink hover:bg-sunk',
  danger: 'bg-white text-danger border border-danger-rule hover:border-danger',
}
const sizes = {
  sm: 'h-11 md:h-9 px-3 text-sm gap-1.5',
  md: 'h-11 px-[1.125rem] text-[0.9375rem] gap-2',
  lg: 'h-12 px-5 text-[0.9375rem] gap-2',
  icon: 'h-11 w-11 justify-center',
}

export function Button({ variant = 'primary', size = 'md', loading = false, className, children, disabled, ...props }) {
  return (
    <button
      className={cn(
        'pressable inline-flex items-center justify-center rounded-full font-bold',
        'transition-[background-color,border-color,color,transform] duration-150 ease-[var(--ease-out)]',
        'disabled:opacity-50',
        variants[variant],
        sizes[size],
        className,
      )}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading && <Loader2 className="size-4 animate-spin" aria-hidden />}
      {children}
    </button>
  )
}
