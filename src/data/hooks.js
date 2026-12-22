import { useEffect, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useSession } from '@/shared/lib/session'
import { todayInTz } from '@/domain/dates'
import { allActions } from './mappers'
import { deleteAccount, fetchProfile, updateProfile } from './profile'
import {
  archiveMandalart, createAction, createMandalart, fetchActiveMandalart, fetchArchivedMandalarts,
  fetchMandalart, removeAction, saveAspect, setSchedule, setTarget, updateAction,
} from './mandalart'
import { fetchLogs, indexLogs, upsertLog } from './logs'
import { createLogSaver } from './logSaver'
import { fetchNotes, upsertNote } from './notes'
import { dependentLoading } from './queryState'
import { isPeriodOver } from '@/domain/summary'
import { dismissSuggestion, ensureSuggestions, fetchSuggestions } from './suggestions'

export function useProfile() {
  const { session } = useSession()
  return useQuery({ queryKey: ['profile', session?.user?.id], queryFn: fetchProfile, enabled: Boolean(session) })
}

export const useTimezone = () => useProfile().data?.timezone ?? 'Asia/Jakarta'

/** Today's date in the user's timezone; ticks over at midnight. */
export function useToday() {
  const tz = useTimezone()
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 60_000)
    return () => clearInterval(id)
  }, [])
  return todayInTz(tz, new Date(now))
}

export function useActiveMandalart() {
  const profile = useProfile()
  const tz = profile.data?.timezone
  const q = useQuery({
    queryKey: ['mandalart', 'active', tz],
    queryFn: () => fetchActiveMandalart(tz),
    enabled: Boolean(tz),
  })
  return { ...q, isLoading: dependentLoading(profile, q) }
}

export function useMandalart(id) {
  const profile = useProfile()
  const tz = profile.data?.timezone
  const q = useQuery({ queryKey: ['mandalart', id, tz], queryFn: () => fetchMandalart(id, tz), enabled: Boolean(tz && id) })
  return { ...q, isLoading: Boolean(id) && dependentLoading(profile, q) }
}

export function useArchivedMandalarts() {
  const { session } = useSession()
  return useQuery({ queryKey: ['mandalart', 'archived'], queryFn: fetchArchivedMandalarts, enabled: Boolean(session) })
}

const actionIdsOf = (tree) => (tree ? allActions(tree).map((a) => a.id) : [])

/** Logs of a tree in [from, to], returned raw and indexed. */
export function useLogs(tree, from, to) {
  const ids = actionIdsOf(tree)
  const q = useQuery({
    queryKey: ['logs', tree?.id, from, to],
    queryFn: () => fetchLogs(ids, from, to),
    enabled: Boolean(tree && from && to),
  })
  const byAction = useMemo(() => indexLogs(q.data ?? []), [q.data])
  return { ...q, byAction }
}

const savers = new WeakMap()
const SAVERS = {
  logs: { upsert: upsertLog, delay: 400 },
  notes: { upsert: upsertNote, delay: 800 },
}

/** One saver per QueryClient and kind, so pending writes outlive the page that scheduled them. */
function saverFor(qc, kind) {
  if (!savers.has(qc)) savers.set(qc, {})
  const own = savers.get(qc)
  if (!own[kind]) {
    const saver = createLogSaver({
      ...SAVERS[kind],
      onSaved: () => !saver.hasPending() && qc.invalidateQueries({ queryKey: [kind] }),
      onError: (e) => {
        console.error(e)
        toast.error('Catatan gagal disimpan. Cek koneksi lalu coba lagi.')
        qc.invalidateQueries({ queryKey: [kind] })
      },
    })
    const flush = () => saver.hasPending() && saver.flush()
    window.addEventListener('pagehide', flush)
    document.addEventListener('visibilitychange', () => document.visibilityState === 'hidden' && flush())
    own[kind] = saver
  }
  return own[kind]
}

/**
 * Optimistic, debounced (400 ms per action+day) log saving. Last write wins;
 * pending writes are flushed when the page unmounts or the app is hidden.
 * @returns {(actionId: string, date: string, patch: {value?: number|null, done?: boolean|null}) => void}
 */
export function useUpsertLog(mandalartId) {
  const qc = useQueryClient()
  const saver = saverFor(qc, 'logs')
  useEffect(() => () => { saver.flush() }, [saver])

  return (actionId, date, patch) => {
    qc.cancelQueries({ queryKey: ['logs', mandalartId] })
    qc.setQueriesData({ queryKey: ['logs', mandalartId] }, (old) => {
      if (!old) return old
      const rest = old.filter((l) => !(l.actionId === actionId && l.date === date))
      const prev = old.find((l) => l.actionId === actionId && l.date === date)
      return [...rest, { actionId, date, value: null, done: null, ...prev, ...patch }]
    })
    saver.schedule(actionId, date, patch)
  }
}

/** Daily notes of a mandalart as a Map of date -> text. */
export function useNotes(mandalartId) {
  const q = useQuery({ queryKey: ['notes', mandalartId], queryFn: () => fetchNotes(mandalartId), enabled: Boolean(mandalartId) })
  const byDate = useMemo(() => new Map((q.data ?? []).filter((n) => n.body.trim()).map((n) => [n.date, n.body])), [q.data])
  return { ...q, byDate }
}

/** Optimistic, debounced note saving; same guarantees as useUpsertLog. */
export function useUpsertNote(mandalartId) {
  const qc = useQueryClient()
  const saver = saverFor(qc, 'notes')
  useEffect(() => () => { saver.flush() }, [saver])

  return (date, body) => {
    const key = ['notes', mandalartId]
    qc.cancelQueries({ queryKey: key })
    qc.setQueryData(key, (old) => [...(old ?? []).filter((n) => n.date !== date), { date, body }])
    saver.schedule(mandalartId, date, { body })
  }
}

export function useSuggestions(tree) {
  const ids = actionIdsOf(tree)
  return useQuery({ queryKey: ['suggestions', tree?.id], queryFn: () => fetchSuggestions(ids), enabled: Boolean(tree) })
}

/** Keeps suggestion rows in sync with logs (on open and after logging). */
export function useSuggestionSync(tree, logsByAction, suggestionRows, today) {
  const qc = useQueryClient()
  const tz = useTimezone()
  useEffect(() => {
    if (!tree || tree.status !== 'active' || !suggestionRows || isPeriodOver(tree, today)) return
    const t = setTimeout(async () => {
      try {
        if (await ensureSuggestions(tree, logsByAction, suggestionRows, { today, tz })) {
          qc.invalidateQueries({ queryKey: ['suggestions', tree.id] })
        }
      } catch (e) { console.error(e) }
    }, 800)
    return () => clearTimeout(t)
  }, [tree, logsByAction, suggestionRows, today, tz, qc])
}

function useInvalidatingMutation(mutationFn, keys = [['mandalart'], ['suggestions'], ['logs']]) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn,
    onSettled: () => Promise.all(keys.map((k) => qc.invalidateQueries({ queryKey: k }))),
  })
}

export const useCreateMandalart = () => useInvalidatingMutation(({ draft, today }) => createMandalart(draft, today))
export const useSaveAspect = () => useInvalidatingMutation(({ mandalartId, position, title }) => saveAspect(mandalartId, position, title))
export const useCreateAction = () => useInvalidatingMutation(({ aspectId, action, today }) => createAction(aspectId, action, today))
export const useUpdateAction = () => useInvalidatingMutation(({ id, patch }) => updateAction(id, patch))
export const useRemoveAction = () => useInvalidatingMutation((id) => removeAction(id))
export const useSetTarget = () => useInvalidatingMutation(({ actionId, target, reason, effectiveFrom }) => setTarget(actionId, target, reason, effectiveFrom))
export const useSetSchedule = () => useInvalidatingMutation(({ actionId, schedule, from }) => setSchedule(actionId, schedule, from))
export const useResolveSuggestion = () => useInvalidatingMutation((id) => dismissSuggestion(id), [['suggestions']])
export const useArchiveMandalart = () => useInvalidatingMutation((id) => archiveMandalart(id))
export const useUpdateProfile = () => useInvalidatingMutation(({ id, ...patch }) => updateProfile(id, patch), [['profile'], ['mandalart']])
export const useDeleteAccount = () => useMutation({ mutationFn: deleteAccount })
