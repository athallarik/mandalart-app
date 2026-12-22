import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useReducedMotion } from 'motion/react'
import { createStage } from '@/features/characters/stage'
import { MascotContext } from './mascotContext'
import { MOMENTS, fill, pickMessage } from './moments'
import { strengthOf } from './physics'
import { Confetti } from './Confetti'
import * as store from './storage'
import './tunas.css'

/**
 * Hosts the characters and decides who speaks. Anything can call celebrate(kind, vars).
 * A small moment always moves someone, but never replaces the line of a bigger one.
 */
export function MascotProvider({ children }) {
  const reduced = useReducedMotion()
  const [mode, setModeState] = useState(store.getMode)
  const [moment, setMoment] = useState(null)
  const [party, setParty] = useState(0)
  const current = useRef(null)
  const timer = useRef(0)
  const power = useRef(1)
  const [stage] = useState(createStage)

  useEffect(() => {
    power.current = strengthOf(mode, reduced)
    stage.setStrength(power.current)
    document.documentElement.dataset.tunas = mode
  }, [stage, mode, reduced])
  useEffect(() => () => clearTimeout(timer.current), [])

  const strength = useCallback(() => power.current, [])
  const setMode = useCallback((m) => { store.setMode(m); setModeState(m) }, [])
  useEffect(() => stage.listen(), [stage])

  const show = useCallback((next, ms) => {
    clearTimeout(timer.current)
    current.current = next
    setMoment(next)
    timer.current = setTimeout(() => { current.current = null; setMoment(null) }, ms)
  }, [])

  const celebrate = useCallback((kind, vars = {}) => {
    const spec = MOMENTS[kind]
    if (!spec) return
    stage.react(kind)
    if (current.current && MOMENTS[current.current.kind].rank > spec.rank) return
    const pool = kind === 'streak' && vars.n === 1 ? 'streak-start' : kind
    const line = pickMessage(pool, Math.random, store.getLastLine(pool))
    store.setLastLine(pool, line)
    show({ kind, who: 'tun', face: spec.face, text: fill(line, vars) }, spec.ms)
    if (kind === 'sheet' && power.current === 1) setParty((n) => n + 1)
  }, [show, stage])

  const say = useCallback((text, who = 'tun') => show({ kind: 'action', who, face: 'happy', text }, 3600), [show])

  const touch = useCallback((el) => { stage.react('touch'); stage.look(el) }, [stage])

  const value = useMemo(() => ({ mode, setMode, moment, strength, celebrate, say, touch, stage }), [mode, setMode, moment, strength, celebrate, say, touch, stage])

  return (
    <MascotContext.Provider value={value}>
      {children}
      {party > 0 && <Confetti key={party} onDone={() => setParty(0)} />}
    </MascotContext.Provider>
  )
}
