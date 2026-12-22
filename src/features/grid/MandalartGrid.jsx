import { EmptyCell, HubCell, LeafCell, PotCell } from './cells'
import { formatPct } from '@/shared/lib/format'
import { RING } from './layout'

const statusOf = ({ action }) => (action.type === 'milestone' ? (action.completedOn ? 'Selesai' : 'Sekali jadi') : undefined)

/** What a screen reader says for an action cell. */
const cellLabel = (c) => [c.action.title, statusOf(c) ?? `konsistensi ${formatPct(c.pct)}`, c.doneToday && 'hari ini sudah', c.hasSuggestion && 'ada saran target'].filter(Boolean).join(', ')

/** The goal with its aspects around it. */
export function CoreCells({ model, selected, onAspect, onAddAspect, readOnly, pot }) {
  return RING.map((slot, k) => {
    if (slot === -1) return <PotCell key="pot" goal={model.goal.title} {...pot} />
    const a = model.aspects[slot]
    return a.title
      ? <LeafCell key={slot} k={k} title={a.title} pct={a.pct} label={`${a.title}, konsistensi ${formatPct(a.pct)}`} selected={selected === slot} onClick={() => onAspect?.(a, k)} />
      : <EmptyCell key={slot} label="Tambah aspek" onClick={readOnly ? undefined : () => onAddAspect(slot)} />
  })
}

/** An aspect with its actions around it. `quiet` keeps the add buttons for the block in use. */
export function AspectCells({ aspect, selectedAction, onAspect, onAction, onAddAction, readOnly, quiet }) {
  return RING.map((slot, k) => {
    if (slot === -1) return <HubCell key="hub" title={aspect.title} pct={aspect.pct} onClick={onAspect && (() => onAspect(aspect))} />
    const c = aspect.actions[slot]
    return c.action
      ? <LeafCell key={slot} k={k} title={c.action.title} pct={c.action.type === 'milestone' ? (c.action.completedOn ? 1 : 0) : c.pct} status={statusOf(c)} label={cellLabel(c)} doneToday={c.doneToday}
          suggestion={c.suggestionKind} selected={selectedAction === c.action.id} onClick={() => onAction(c, aspect)} />
      : <EmptyCell key={slot} label={`Tambah aksi di ${aspect.title}`} quiet={quiet} onClick={readOnly ? undefined : () => onAddAction(aspect, slot)} />
  })
}

/**
 * The full 9x9 for wide screens.
 * Handlers: onAction(cell, aspect), onAspect(aspect), onAddAction(aspect, slot), onAddAspect(slot).
 */
export function MandalartGrid({ model, selected, selectedAction, pot, readOnly, onAction, onAspect, onAddAction, onAddAspect }) {
  return (
    <div className="grid81" role="group" aria-label="Grid Mandalart">
      {RING.map((slot) => {
        if (slot === -1) {
          return <div key="core" className="rosette" role="group" aria-label="Tujuan dan aspek"><CoreCells {...{ model, selected, onAspect, onAddAspect, readOnly, pot }} /></div>
        }
        const aspect = model.aspects[slot]
        if (!aspect.title) return <div key={slot} className="rosette" aria-hidden>{RING.map((s) => <EmptyCell key={s} />)}</div>
        const on = selected === slot
        return (
          <div key={slot} className="rosette" role="group" aria-label={`Aspek ${aspect.title}`} data-on={on || undefined}>
            <AspectCells {...{ aspect, selectedAction, onAspect, onAction, onAddAction, readOnly }} quiet={!on} />
          </div>
        )
      })}
    </div>
  )
}
