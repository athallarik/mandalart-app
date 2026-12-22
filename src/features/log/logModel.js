import { addDays } from '@/domain/dates'

export const EDIT_WINDOW = 7

/** Today plus the previous 6 days, newest first, never before the period start. */
export const editableDates = (today, periodStart = null) => Array.from({ length: EDIT_WINDOW }, (_, i) => addDays(today, -i))
  .filter((d) => !periodStart || d >= periodStart)

export const isEditable = (date, today, periodStart = null) => date <= today
  && date >= addDays(today, -(EDIT_WINDOW - 1))
  && (!periodStart || date >= periodStart)

/** Every past day of the period can be opened; older ones are read-only. */
export const isOpenable = (date, today, periodStart) => /^\d{4}-\d{2}-\d{2}$/.test(date ?? '') && date <= today && date >= periodStart
