import { toast } from 'sonner'
import { addDays } from '@/domain/dates'
import { formatNumber } from '@/shared/lib/format'
import { Button } from '@/shared/ui/Button'
import { useResolveSuggestion, useSetTarget } from '@/data/hooks'
import { useMascot } from '@/features/mascot/mascotContext'

/**
 * A target suggestion; the young leaf beside it gives the reason. Nothing changes unless the
 * person says yes. onLook(true/false): pointing at the yes button. onKeep: said no.
 */
export function SuggestionCard({ suggestion: s, action, today, onLook, onKeep }) {
  const setTarget = useSetTarget()
  const dismiss = useResolveSuggestion()
  const { celebrate } = useMascot()
  const up = s.kind === 'up'
  const to = Number(s.to_target)
  const amount = `${formatNumber(to)} ${action.unit ?? ''}`.trim()

  async function accept() {
    try {
      await setTarget.mutateAsync({ actionId: action.id, target: to, reason: up ? 'suggest_up' : 'suggest_down', effectiveFrom: addDays(today, 1) })
      if (up) celebrate('target-up', { target: amount })
      else toast.success(`Target jadi ${amount} mulai besok`)
    } catch { toast.error('Gagal mengubah target. Coba lagi.') }
  }
  async function later() {
    try { await dismiss.mutateAsync(s.id); onKeep?.() } catch { toast.error('Gagal menyimpan. Coba lagi.') }
  }

  return (
    <section className="action-offer" aria-label="Saran target">
      <p className="text-[1.0625rem] leading-snug">
        <b>{up ? `Naikkan target ke ${amount}?` : `Ringankan target ke ${amount}?`}</b><br />Berlaku mulai besok.
      </p>
      <div className="flex flex-wrap gap-2">
        <Button className="rounded-full" onClick={accept} loading={setTarget.isPending} onPointerEnter={() => onLook?.(true)} onPointerLeave={() => onLook?.(false)} onFocus={() => onLook?.(true)} onBlur={() => onLook?.(false)}>{up ? 'Naikkan' : 'Ringankan'} ke {formatNumber(to)}</Button>
        <Button variant="ghost" className="rounded-full" onClick={later} loading={dismiss.isPending}>Nanti saja</Button>
      </div>
    </section>
  )
}
