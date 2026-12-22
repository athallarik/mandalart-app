import { Check, Plus, TrendingDown, TrendingUp } from 'lucide-react'
import { cn } from '@/shared/lib/cn'
import { formatPct } from '@/shared/lib/format'
import { leafScale } from '@/shared/ui/leafShape'
import { TunasPot } from '@/features/mascot/TunasPot'
import './grid.css'

const PETAL = 'M3 0C12-13 30-13 43 0C30 13 12 13 3 0Z'
const tone = (pct) => (pct >= 0.8 ? 'var(--done-strong)' : pct >= 0.5 ? 'var(--done)' : 'var(--level-3)')

/** Where a cell sits in its 3x3 block (0..8, row by row); leaves point away from the middle. */
const place = (k) => {
  const row = Math.floor(k / 3)
  const col = k % 3
  return { row, col, angle: (Math.atan2(row - 1, col - 1) * 180) / Math.PI }
}

/** An aspect or action: its name, and a leaf that grows with its consistency. */
export function LeafCell({ k, title, pct, label, onClick, selected, doneToday, suggestion, status }) {
  const { row, col, angle } = place(k)
  const Trend = suggestion === 'down' ? TrendingDown : TrendingUp
  return (
    <button type="button" onClick={onClick} title={title} aria-label={label} aria-pressed={selected || undefined}
      className="cell pressable" data-row={row} data-col={col} data-on={selected || undefined}>
      <span className="cell-name">{title}</span>
      <span className="cell-pct tabular">{status ?? formatPct(pct)}</span>
      {(doneToday || suggestion) && (
        <span className="cell-marks" aria-hidden>
          {suggestion && <Trend className="size-3.5 text-kon" strokeWidth={2.6} />}
          {doneToday && <Check className="size-3.5 text-done-strong" strokeWidth={3.2} />}
        </span>
      )}
      <svg className="cell-leaf" viewBox="0 0 1 1" aria-hidden>
        <g style={{ transform: `rotate(${angle}deg) scale(var(--leaf, 1))` }}>
          <path d={PETAL} fill="var(--paper)" stroke="var(--leaf-line)" strokeWidth="1.2" />
          <g className="grow" style={{ transform: `scale(${leafScale(pct ?? 0)})` }}><path d={PETAL} fill={tone(pct ?? 0)} /></g>
        </g>
      </svg>
    </button>
  )
}

/** The middle of an aspect's block. */
export function HubCell({ title, pct, onClick }) {
  const body = <><span className="cell-name">{title}</span>{pct != null && <span className="cell-pct tabular">{formatPct(pct)}</span>}</>
  return onClick
    ? <button type="button" onClick={onClick} title={title} aria-label={`${title}, konsistensi ${formatPct(pct)}`} className="cell cell-hub pressable">{body}</button>
    : <div className="cell cell-hub" title={title}>{body}</div>
}

/** The goal: Tunas' pot, with the aspects growing around it. */
export function PotCell({ goal, face = 'happy', onPoke, label }) {
  return <div className="cell-pot"><TunasPot face={face} onPoke={onPoke} label={label ?? `Tujuan: ${goal}`} className="cell-pot-art" /></div>
}

export function EmptyCell({ label, onClick, quiet }) {
  if (!onClick || quiet) return <div className={cn('cell cell-empty', quiet && onClick && 'cell-quiet')} />
  return <button type="button" onClick={onClick} aria-label={label} className="cell cell-add pressable"><Plus className="size-[1.125rem]" aria-hidden /></button>
}
