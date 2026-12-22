// Dev-only: the real app pages with seeded query data (no Supabase), for visual review.
import { createRoot } from 'react-dom/client'
import { MemoryRouter } from 'react-router'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MotionConfig } from 'motion/react'
import '@/shared/styles/global.css'
import { AppRoutes } from '@/app/App'
import { SessionContext } from '@/shared/lib/session'
import { Toaster } from '@/shared/ui/Toaster'
import { MascotProvider } from '@/features/mascot/MascotProvider'
import { LabPanel } from './LabPanel'
import { addDays, maxDate, minDate, todayInTz, weekStart } from '@/domain/dates'
import { overloadLogsFrom } from '@/domain/overload'
import { logs as allLogs, restTree, sparseTree, suggestions, tree } from './fixtures'

const q = new URLSearchParams(location.search)
const path = q.get('path') ?? '/'
const fresh = q.get('fresh') // render wizard: no active mandalart
const tz = 'Asia/Jakarta'
const today = todayInTz(tz)
const uid = 'u1'
// ?rest=1: nothing scheduled today. ?empty=1: nothing logged today yet; ?gap=3: the last days were skipped
const gap = Number(q.get('gap') ?? 0)
const logs = allLogs.filter((l) => !((q.get('empty') || gap) && l.date === today) && !(gap && l.date > addDays(today, -1 - gap)))

const qc = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity, retry: false, queryFn: () => new Promise(() => {}) } } })
const shortTree = { ...tree, periodStart: addDays(today, -14), periodEnd: addDays(today, 16) }
const active = fresh ? null : q.get('short') ? shortTree : q.get('sparse') ? sparseTree : q.get('rest') ? restTree : tree
// ?cut=all: not even the profile and the Mandalart
const seed = q.get('cut') === 'all' ? () => {} : (key, data) => qc.setQueryData(key, data)
seed(['profile', uid], { id: uid, email: 'athallarik24ti@mahasiswa.pcr.ac.id', displayName: 'Arik', timezone: tz, reminderTime: '21:00' })
seed(['mandalart', 'active', tz], active)
const T = active ?? tree
const archived = { ...tree, id: 'old', status: 'archived', goal: 'Semester 4 tanpa nilai C', periodStart: '2026-06-01', periodEnd: '2026-11-19', archivedOn: '2026-11-19' }
qc.setQueryData(['mandalart', 'old', tz], archived)
qc.setQueryData(['mandalart', tree.id, tz], tree)
qc.setQueryData(['mandalart', 'archived'], [{ id: 'old', goal: archived.goal, periodStart: archived.periodStart, periodEnd: archived.periodEnd, archivedAt: '2026-11-19T10:00:00Z' }])
qc.setQueryData(['suggestions', tree.id], suggestions)
qc.setQueryData(['suggestions', 'old'], [])
const seedLogs = (id, from, to) => qc.setQueryData(['logs', id, from, to], logs.filter((l) => l.date >= from && l.date <= to))
// ?cut=1: the logs are not there and have to be fetched, which fails without Supabase
if (active && !q.get('cut')) {
  seedLogs(T.id, maxDate(T.periodStart, addDays(today, -59)), today)
  seedLogs(T.id, overloadLogsFrom(today), today)
  const end = minDate(today, T.periodEnd)
  seedLogs(T.id, maxDate(T.periodStart, weekStart(maxDate(T.periodStart, addDays(end, -29)))), end)
  seedLogs(T.id, T.periodStart, end)
}
const notes = [{ date: addDays(today, -1), body: 'Lari ketunda karena hujan, diganti push up.' }, { date: addDays(today, -12), body: 'Hari paling fokus minggu ini. HP ditaruh di luar kamar.' }]
qc.setQueryData(['notes', T.id], notes)
qc.setQueryData(['notes', 'old'], notes.map((n, i) => ({ ...n, date: `2026-11-1${i}` })))
qc.setQueryData(['push'], Boolean(q.get('push'))) // ?push=1: reminder already on
seedLogs('old', archived.periodStart, archived.periodEnd)

createRoot(document.getElementById('root')).render(
  <QueryClientProvider client={qc}>
    <SessionContext.Provider value={{ session: q.get('anon') ? null : { user: { id: uid } }, loading: false }}>
      <MotionConfig reducedMotion="user">
        <MascotProvider>
          <MemoryRouter initialEntries={[path]}><AppRoutes /></MemoryRouter>
          <Toaster />
          {q.get('panel') && <LabPanel tree={T} today={today} />}
        </MascotProvider>
      </MotionConfig>
    </SessionContext.Provider>
  </QueryClientProvider>,
)
