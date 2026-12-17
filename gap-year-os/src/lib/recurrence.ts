import type { DateStr, Recurrence } from '../store/types'
import { WEEKDAY_SHORT, weekday } from './dates'

/** Is a fixed-schedule repeat on this day? (perWeek has no fixed days, so it is always "possible".) */
export function onSchedule(rec: Recurrence, date: DateStr): boolean {
  if (rec.kind === 'weekdays') return rec.days.includes(weekday(date))
  return true
}

/** Inside the start/end range? */
export function inRange(date: DateStr, start: DateStr, end?: DateStr): boolean {
  return date >= start && (!end || date <= end)
}

/** Human description: "Every day", "Mon, Wed, Fri", "3× a week". */
export function describeRecurrence(rec: Recurrence): string {
  if (rec.kind === 'daily') return 'Every day'
  if (rec.kind === 'perWeek') return `${rec.times}× a week`
  const days = [...rec.days].sort()
  if (days.length === 7) return 'Every day'
  if (days.join() === '1,2,3,4,5') return 'Weekdays'
  if (days.join() === '6,7') return 'Weekends'
  return days.map((d) => WEEKDAY_SHORT[d - 1]).join(', ')
}

/** Clean up a recurrence (valid days, sensible counts). */
export function normalizeRecurrence(rec: unknown): Recurrence {
  const r = rec as Partial<Recurrence> & { days?: unknown; times?: unknown }
  if (r && r.kind === 'weekdays' && Array.isArray(r.days)) {
    const days = [...new Set(r.days.map(Number).filter((d) => d >= 1 && d <= 7))].sort()
    return days.length ? { kind: 'weekdays', days } : { kind: 'daily' }
  }
  if (r && r.kind === 'perWeek') {
    const times = Math.min(7, Math.max(1, Math.round(Number(r.times) || 1)))
    return { kind: 'perWeek', times }
  }
  return { kind: 'daily' }
}
