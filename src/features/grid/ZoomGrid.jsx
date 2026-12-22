import { useEffect, useRef } from 'react'
import { ChevronLeft } from 'lucide-react'
import { useMascot } from '@/features/mascot/mascotContext'
import { leafLegend } from './layout'
import { AspectCells, CoreCells } from './MandalartGrid'

/** Phones and tablets: the aspects first; tapping one opens its block from that cell. */
export function ZoomGrid({ model, zoomed, setZoomed, selected, selectedAction, pot, readOnly, onAction, onAspect, onAddAction, onAddAspect, span = 'dalam 7 hari' }) {
  const { strength } = useMascot()
  const block = useRef(null)
  const last = useRef(zoomed)
  const origin = useRef('50% 50%')
  const aspect = zoomed == null ? null : model.aspects[zoomed]

  useEffect(() => {
    if (last.current === zoomed) return
    const into = zoomed != null
    last.current = zoomed
    if (!strength()) return
    block.current.style.transformOrigin = origin.current
    block.current.animate?.([{ transform: `scale(${1 + (into ? -0.14 : 0.14) * strength()})`, opacity: 0 }, { transform: 'none', opacity: 1 }],
      { duration: 240, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' })
  }, [zoomed, strength])

  function open(a, k) {
    origin.current = `${(k % 3) * 50}% ${Math.floor(k / 3) * 50}%`
    setZoomed(a.slot)
    onAspect?.(a)
  }

  return (
    <div>
      <div ref={block} className="rosette rosette-zoom" role="group" aria-label={aspect ? `Aspek ${aspect.title}` : 'Tujuan dan aspek'}>
        {aspect
          ? <AspectCells {...{ aspect, selectedAction, onAction, onAddAction, readOnly }} />
          : <CoreCells {...{ model, selected, onAddAspect, readOnly, pot }} onAspect={open} />}
      </div>
      <div className="flex min-h-11 items-center px-1">
        {aspect
          ? <button type="button" onClick={() => setZoomed(null)} className="pressable -ml-1.5 inline-flex h-11 items-center gap-1 pr-3 font-bold"><ChevronLeft className="size-5" aria-hidden />Semua aspek</button>
          : <p className="py-2 text-[0.9375rem] leading-snug text-muted">{leafLegend(span)} Ketuk aspek untuk lihat aksinya.</p>}
      </div>
    </div>
  )
}
