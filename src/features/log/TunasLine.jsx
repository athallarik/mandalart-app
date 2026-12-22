import { useMascot } from '@/features/mascot/mascotContext'
import { cn } from '@/shared/lib/cn'

/**
 * Where a character speaks: its line of the moment, otherwise `children`.
 * `who` null: this page has one line for everyone.
 */
export function TunasLine({ who = 'tun', children, className }) {
  const { moment } = useMascot()
  const line = (moment && (!who || moment.who === who) ? moment.text : null) ?? children
  return <p className={cn('tunas-line', className)} aria-live="polite">{typeof line === 'string' ? keepDay(line) : line}</p>
}

/* "ke-33" must not break after its hyphen */
const keepDay = (line) => line.replace(/ke-(?=\d)/g, 'ke\u2011')
