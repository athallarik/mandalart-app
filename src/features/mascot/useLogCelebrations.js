import { useEffect, useMemo, useRef } from 'react'
import { isAchieved } from '@/domain/achievement'
import { isOptional } from '@/domain/schedule'
import { useMascot } from './mascotContext'
import { biggest, diffMoments, snapshot } from './moments'
import { hasFlag, setFlag } from './storage'

/**
 * Watches an open sheet and lets Tunas react to what was just achieved.
 * Nothing fires on first load or when switching days, apart from a hello after a break.
 * @param {{tree: object|null, groups: {id: string, title: string, actions: object[]}[], logsByAction: Map, date: string, today: string, growth: ReturnType<import('./growth').growthOf>, ready: boolean}} p
 */
export function useLogCelebrations({ tree, groups, logsByAction, date, today, growth, ready }) {
  const { celebrate } = useMascot()
  const snap = useMemo(() => {
    const byId = new Map(groups.flatMap((g) => g.actions).map((a) => [a.id, a]))
    return snapshot(groups,
      (id) => isAchieved(byId.get(id), logsByAction.get(id)?.get(date), date),
      (id) => isOptional(byId.get(id), date))
  }, [groups, logsByAction, date])
  const prev = useRef(null)

  useEffect(() => {
    if (!ready || !tree) return
    const key = `${tree.id}:${date}`
    const p = prev.current
    prev.current = { key, snap }
    if (!p || p.key !== key) {
      const hello = `comeback:${today}`
      if (date === today && growth.gap >= 2 && snap.done.size === 0 && !hasFlag(hello)) {
        setFlag(hello)
        celebrate('comeback')
      }
      return
    }

    const found = diffMoments(p.snap, snap)
    if (!found.length) return
    // the first thing achieved today keeps the streak going
    const first = `streak:${tree.id}:${today}`
    if (date === today && p.snap.done.size === 0 && !hasFlag(first)) {
      setFlag(first)
      found.push({ kind: 'streak' })
    }
    const m = biggest(found)
    celebrate(m.kind, { aspect: groups.find((g) => g.id === m.aspectId)?.title, n: Math.max(1, growth.streak) })
  }, [ready, tree, date, today, snap, growth, groups, celebrate])
}
