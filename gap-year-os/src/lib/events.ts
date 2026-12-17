import type { DateStr, PlanEvent, Status } from '../store/types'
import { inRange, onSchedule } from './recurrence'

export const TYPE_LABEL: Record<PlanEvent['type'], string> = {
  event: 'Event',
  task: 'Task',
  deadline: 'Deadline',
  period: 'Period',
  recurring: 'Recurring',
}

/** Last day of an item (the start day if it has no end). */
export function lastDay(e: PlanEvent): DateStr {
  return e.end && e.end > e.start ? e.end : e.start
}

/** Does this item appear on `date`? */
export function occursOn(e: PlanEvent, date: DateStr): boolean {
  if (e.type === 'recurring') {
    if (!e.recurrence || !inRange(date, e.start, e.end)) return false
    if (e.recurrence.kind === 'perWeek') return false // shown per week, not per day
    return onSchedule(e.recurrence, date)
  }
  return date >= e.start && date <= lastDay(e)
}

/** Done / skipped / open on a given day (recurring items track each day separately). */
export function statusOn(e: PlanEvent, date: DateStr): Status {
  if (e.type === 'recurring') return e.occurrences?.[date] ?? 'open'
  return e.status
}

/** Past its date and not done: tasks and deadlines only (events and periods simply pass). */
export function isOverdue(e: PlanEvent, ref: DateStr): boolean {
  return (e.type === 'task' || e.type === 'deadline') && e.status === 'open' && lastDay(e) < ref
}

/** Sort by date, then time (items without a time come first, like "all day"). */
export function byDateTime(a: PlanEvent, b: PlanEvent): number {
  return a.start.localeCompare(b.start) || (a.time ?? '').localeCompare(b.time ?? '') || a.title.localeCompare(b.title)
}

/** Types that are placed on the timeline as single-day markers (diamonds). */
export function isMarker(e: PlanEvent): boolean {
  return e.type === 'deadline' || ((e.type === 'event' || e.type === 'task') && lastDay(e) === e.start)
}
