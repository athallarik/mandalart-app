export function StepGoal({ draft, setDraft, error }) {
  return (
    <div className="flex flex-col gap-3">
      <label htmlFor="goal" className="text-sm font-medium">Tujuan utama</label>
      <textarea
        id="goal"
        rows={3}
        maxLength={120}
        autoFocus
        value={draft.goal}
        onChange={(e) => setDraft((d) => ({ ...d, goal: e.target.value }))}
        placeholder="Contoh: Lulus dengan IPK ≥ 3,8 dan siap kerja sebagai ML engineer"
        aria-invalid={Boolean(error)}
        aria-describedby="goal-hint"
        className="w-full resize-none rounded-[var(--radius-panel)] border border-[#d9cdb9] bg-white p-4 display text-[1.375rem] leading-snug text-ink outline-none transition-[border-color] duration-150 placeholder:font-sans placeholder:text-base placeholder:font-normal placeholder:tracking-normal placeholder:text-muted/70 focus:border-kon focus:shadow-[0_0_0_3px_var(--kon-tint)] aria-[invalid=true]:border-danger md:text-[1.75rem]"
      />
      {error
        ? <p className="text-sm text-danger" role="alert">{error}</p>
        : <p id="goal-hint" className="text-sm text-muted">Satu kalimat yang jelas dan bisa dicek tercapai atau belum. Ini jadi pusat grid-mu.</p>}
    </div>
  )
}
