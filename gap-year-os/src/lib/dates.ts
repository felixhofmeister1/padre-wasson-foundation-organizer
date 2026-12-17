import { differenceInCalendarDays, format } from 'date-fns'
import type { DateStr } from '../store/types'

/**
 * Date helpers. Every day is stored as 'YYYY-MM-DD' text and turned into a
 * local Date only when we need to calculate or format.
 */

const pad = (n: number) => String(n).padStart(2, '0')

export function toDateStr(d: Date): DateStr {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export function parseDate(s: DateStr): Date {
  const [y, m, d] = s.split('-').map(Number)
  return new Date(y, (m || 1) - 1, d || 1)
}

export function today(): DateStr {
  return toDateStr(new Date())
}

export function isDateStr(s: unknown): s is DateStr {
  return typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(parseDate(s).getTime())
}

export function addDays(s: DateStr, n: number): DateStr {
  const d = parseDate(s)
  d.setDate(d.getDate() + n)
  return toDateStr(d)
}

/** Whole days from a to b (b - a). */
export function daysBetween(a: DateStr, b: DateStr): number {
  return differenceInCalendarDays(parseDate(b), parseDate(a))
}

/** ISO weekday: 1 = Monday ... 7 = Sunday. */
export function weekday(s: DateStr): number {
  const d = parseDate(s).getDay()
  return d === 0 ? 7 : d
}

/** Monday of the week containing s. */
export function startOfWeek(s: DateStr): DateStr {
  return addDays(s, 1 - weekday(s))
}

export function weekDays(s: DateStr): DateStr[] {
  const mon = startOfWeek(s)
  return Array.from({ length: 7 }, (_, i) => addDays(mon, i))
}

export function minDate(a: DateStr, b: DateStr): DateStr {
  return a < b ? a : b
}
export function maxDate(a: DateStr, b: DateStr): DateStr {
  return a > b ? a : b
}

export function fmt(s: DateStr, pattern: string): string {
  return format(parseDate(s), pattern)
}

/** "Today", "Tomorrow", "Yesterday", "Mon 3 Feb" (adds the year if it isn't this year). */
export function friendlyDate(s: DateStr, ref: DateStr = today()): string {
  const diff = daysBetween(ref, s)
  if (diff === 0) return 'Today'
  if (diff === 1) return 'Tomorrow'
  if (diff === -1) return 'Yesterday'
  const sameYear = s.slice(0, 4) === ref.slice(0, 4)
  return fmt(s, sameYear ? 'EEE d MMM' : 'd MMM yyyy')
}

/** "in 3d", "in 5w", "2d ago", "today". */
export function relativeDays(s: DateStr, ref: DateStr = today()): string {
  const diff = daysBetween(ref, s)
  if (diff === 0) return 'today'
  if (diff === 1) return 'tomorrow'
  if (diff === -1) return 'yesterday'
  const abs = Math.abs(diff)
  const label = abs >= 70 ? `${Math.round(abs / 30.4)}mo` : abs >= 21 ? `${Math.round(abs / 7)}w` : `${abs}d`
  return diff > 0 ? `in ${label}` : `${label} ago`
}

export const WEEKDAY_SHORT = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
export const WEEKDAY_LETTER = ['M', 'T', 'W', 'T', 'F', 'S', 'S']
