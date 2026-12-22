import { useId, useState } from 'react'
import { NotebookPen } from 'lucide-react'

const MAX = 2000

/**
 * One short reflection per day. Saves by itself, like the rest of the sheet.
 * The text lives here while typing (the query cache updates a tick late, which would drop
 * fast keystrokes), so remount it with a new `key` for another day.
 */
export function NoteCard({ value: initial, onChange, readOnly, loading }) {
  const id = useId()
  const [value, setValue] = useState(initial)
  return (
    <section className="card p-4 md:p-5">
      <label htmlFor={readOnly ? undefined : id} className="flex items-center gap-2.5 text-[1.0625rem] font-bold">
        <NotebookPen className="size-5 text-kon" strokeWidth={1.9} aria-hidden />Catatan harian
      </label>
      {readOnly ? (
        <p className="mt-2.5 whitespace-pre-wrap break-words text-[0.9375rem] leading-relaxed">
          {value || <span className="text-muted">Nggak ada catatan di hari itu.</span>}
        </p>
      ) : (
        <>
          <textarea id={id} value={value} maxLength={MAX} rows={3} disabled={loading} onChange={(e) => { setValue(e.target.value); onChange(e.target.value) }}
            placeholder="Apa yang berhasil? Kalau ada yang bolong, kenapa?"
            className="mt-3 block w-full resize-none rounded-[var(--radius-control)] border border-[#d9cdb9] bg-white px-3.5 py-3 text-base leading-relaxed outline-none transition-[border-color,box-shadow] duration-150 [field-sizing:content] placeholder:text-muted/70 hover:border-ink/40 focus:border-kon focus:shadow-[0_0_0_3px_var(--kon-tint)] disabled:opacity-50" />
          {value.length > MAX - 200 && <p className="mt-1.5 text-right text-xs text-muted tabular">{value.length}/{MAX}</p>}
        </>
      )}
    </section>
  )
}
