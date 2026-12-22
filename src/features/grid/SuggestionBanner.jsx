import { Link } from 'react-router'
import { formatNumber } from '@/shared/lib/format'

/** Pending target suggestions, each pointing to its action page where it can be accepted. */
export function SuggestionBanner({ items }) {
  if (!items.length) return null
  return (
    <ul aria-label="Saran target" className="flex flex-col">
      {items.map(({ suggestion: s, action }) => (
        <li key={s.id} className="flex flex-wrap items-center gap-x-3">
          <span className="min-w-0"><b>{action.title}</b> {s.kind === 'up' ? 'siap naik ke' : 'bisa diringankan ke'} <span className="tabular">{formatNumber(Number(s.to_target))} {action.unit}</span>.</span>
          <Link to={`/aksi/${action.id}`} className="inline-flex h-11 items-center font-bold text-kon-hover underline underline-offset-4">Lihat saran</Link>
        </li>
      ))}
    </ul>
  )
}
