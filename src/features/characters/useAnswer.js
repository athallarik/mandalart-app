import { useCallback, useRef } from 'react'
import { useMascot } from '@/features/mascot/mascotContext'
import { rotate } from './lines'

/**
 * Answer a tap: the next line of `lines`, spoken by `who`, while the others look that way.
 * Returns the line.
 */
export function useAnswer(who, lines) {
  const { say, stage } = useMascot()
  const last = useRef(null)
  return useCallback((e) => {
    last.current = rotate(lines, last.current)
    say(last.current, who)
    if (e?.currentTarget) stage?.glance(null, e.currentTarget)
    return last.current
  }, [say, stage, who, lines])
}
