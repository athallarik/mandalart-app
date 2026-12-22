// Dev-only: drives Tunas and the open sheet by hand, next to the real pages (app-harness.html?panel=1).
import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { rowsForDate } from '@/domain/sheet'
import { targetOn } from '@/domain/targets'
import { isOptional } from '@/domain/schedule'
import { useMascot } from '@/features/mascot/mascotContext'
import { MOMENTS } from '@/features/mascot/moments'

const MODES = [['on', 'Aktif'], ['calm', 'Kalem'], ['off', 'Mati']]
const VARS = { aspect: 'Kesehatan', n: 13, target: '50 menit' }

export function LabPanel({ tree, today }) {
  const qc = useQueryClient()
  const { celebrate, mode, setMode } = useMascot()
  const [open, setOpen] = useState(true)
  const [pct, setPct] = useState(0)
  const [last, setLast] = useState('action')
  const due = rowsForDate(tree, today).flatMap((g) => g.actions).filter((a) => a.type !== 'milestone' && !isOptional(a, today))

  // sample data only: the harness never talks to Supabase
  const fill = (n) => qc.setQueriesData({ queryKey: ['logs', tree.id] }, (old) => old && [
    ...old.filter((l) => l.date !== today),
    ...due.slice(0, n).map((a) => ({ actionId: a.id, date: today, value: a.type === 'numeric' ? targetOn(a.targetHistory, today) : null, done: a.type === 'boolean' || null })),
  ])
  const play = (kind) => { setLast(kind); celebrate(kind, VARS) }
  const burst = () => { fill(0); for (let i = 1; i <= 5; i++) setTimeout(() => fill(i), 70 * i) }
  const btn = 'min-h-11 rounded border border-[#6e655a] bg-white px-2 text-sm font-semibold'

  return (
    <aside aria-label="Panel uji" className="fixed right-3 top-20 z-50 w-72 border-2 border-dashed border-[#6e655a] bg-white p-3 text-[#2b2620]">
      <button type="button" className="flex h-11 w-full items-center justify-between font-bold" onClick={() => setOpen(!open)} aria-expanded={open}>Panel uji <span>{open ? 'Tutup' : 'Buka'}</span></button>
      {open && (
        <div className="flex max-h-[70dvh] flex-col gap-2 overflow-y-auto">
          <div className="grid grid-cols-2 gap-2">
            {Object.entries(MOMENTS).map(([k, m]) => <button key={k} type="button" className={btn} onClick={() => play(k)}>{m.label}</button>)}
            <button type="button" className={btn} onClick={() => play(last)}>Ulangi</button>
            <button type="button" className={btn} onClick={burst}>5 centang cepat</button>
          </div>
          <label className="text-sm">Progres lembar: {pct}%
            <input type="range" min="0" max="100" value={pct} className="h-11 w-full" onChange={(e) => { const v = Number(e.target.value); setPct(v); fill(Math.round((v / 100) * due.length)) }} />
          </label>
          <div className="grid grid-cols-3 gap-2">
            {MODES.map(([m, label]) => <button key={m} type="button" className={`${btn} ${mode === m ? '!bg-[#2b2620] text-white' : ''}`} aria-pressed={mode === m} onClick={() => setMode(m)}>{label}</button>)}
          </div>
        </div>
      )}
    </aside>
  )
}
