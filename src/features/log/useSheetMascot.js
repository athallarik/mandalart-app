import { useMemo } from 'react'
import { useMascot } from '@/features/mascot/mascotContext'
import { useLogCelebrations } from '@/features/mascot/useLogCelebrations'
import { useAnswer } from '@/features/characters/useAnswer'
import { FACE, pokeLines, stateOf, statusLine } from '@/features/mascot/status'
import { describeSheet } from './logModel'

/** Ties an open sheet to Tunas: its tally, face, line and answer to a tap. */
export function useSheetMascot({ tree, groups, logsByAction, date, today, growth, readOnly = false, ready }) {
  const { moment } = useMascot()
  const sheet = useMemo(() => describeSheet(groups, logsByAction, date), [groups, logsByAction, date])
  useLogCelebrations({ tree, groups, logsByAction, date, today, growth, ready: ready && !readOnly })
  const poke = useAnswer('tun', useMemo(() => pokeLines({ ...sheet, streak: growth.streak }), [sheet, growth.streak]))
  const hasActions = Boolean(tree?.aspects.some((a) => a.actions.some(Boolean)))
  const { achieved, total } = sheet.tally
  return {
    ...sheet,
    hasActions,
    state: stateOf(sheet.tally),
    ratio: total ? achieved / total : 0,
    face: (moment?.who === 'tun' ? moment.face : null) ?? FACE[stateOf(sheet.tally)],
    line: statusLine({ ...sheet, isToday: date === today, readOnly, hasActions }),
    poke,
    label: `Tunas. ${achieved} dari ${total} tercapai. Ketuk untuk lihat status.`,
  }
}
